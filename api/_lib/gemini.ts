/**
 * Native REST Client for Google Gemini API.
 * Uses standard fetch with explicit timeouts, headers authentication,
 * and strict error categorization.
 */

import { getConfig, sanitizeLogOutput } from './config.js';
import { AppError } from './errors.js';

export interface GeminiModelInfo {
  name: string;
  version: string;
  displayName: string;
  description: string;
  inputTokenLimit?: number;
  outputTokenLimit?: number;
  supportedGenerationMethods?: string[];
}

export interface GenerationResult {
  text: string;
  rawResponse: unknown;
  model: string;
  durationMs: number;
}

/**
 * Standard structured output schema for Gemini responseSchema.
 * Kept intentionally simple and compatible with Gemini's OpenAPI subset.
 */
export const GEMINI_PROPOSAL_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    summary: {
      type: 'STRING',
      description: 'Concise summary of the proposed changes',
    },
    changes: {
      type: 'ARRAY',
      description: 'List of proposed variable changes',
      items: {
        type: 'OBJECT',
        properties: {
          variable_id: {
            type: 'STRING',
            description: 'Identifier of the variable to change (e.g. product_price, marketing_budget)',
          },
          value: {
            type: 'NUMBER',
            description: 'New numeric value for the variable',
          },
        },
        required: ['variable_id', 'value'],
      },
    },
    assumptions: {
      type: 'ARRAY',
      description: 'Assumptions made when interpreting the request',
      items: {
        type: 'STRING',
      },
    },
    clarification_needed: {
      type: 'BOOLEAN',
      description: 'Whether further clarification from the user is required',
    },
    clarification_question: {
      type: 'STRING',
      description: 'Clarification question to present to user if clarification_needed is true, or empty string',
    },
  },
  required: ['summary', 'changes', 'assumptions', 'clarification_needed', 'clarification_question'],
};

/**
 * Maps upstream HTTP statuses and errors to standardized AppError.
 */
export function mapUpstreamError(status: number, responseText: string, secret?: string | null): AppError {
  const sanitized = sanitizeLogOutput(responseText, secret);
  let parsedMessage = sanitized;
  try {
    const json = JSON.parse(responseText);
    if (json.error?.message) {
      parsedMessage = sanitizeLogOutput(json.error.message, secret);
    }
  } catch {
    // Keep raw sanitized text if not JSON
  }

  if (status === 400) {
    return new AppError('MODEL_ERROR', `Gemini API rejected request: ${parsedMessage}`, 400, status);
  }
  if (status === 401 || status === 403) {
    return new AppError('AUTHENTICATION_ERROR', 'Gemini API authentication failed. Check your API key.', 401, status);
  }
  if (status === 404) {
    return new AppError('MODEL_ERROR', `Gemini model not found: ${parsedMessage}`, 400, status);
  }
  if (status === 429) {
    return new AppError('RATE_LIMIT_ERROR', `Gemini API rate limit exceeded: ${parsedMessage}`, 429, status);
  }
  if (status === 503) {
    return new AppError('PROVIDER_UNAVAILABLE', `Gemini API temporarily unavailable: ${parsedMessage}`, 503, status);
  }
  if (status === 504) {
    return new AppError('PROVIDER_TIMEOUT', `Gemini upstream timeout: ${parsedMessage}`, 504, status);
  }

  return new AppError(
    'INVALID_PROVIDER_RESPONSE',
    `Gemini API returned error ${status}: ${parsedMessage}`,
    502,
    status
  );
}

/**
 * List available models using native REST.
 */
export async function listGeminiModels(clientSignal?: AbortSignal): Promise<{ models: GeminiModelInfo[]; durationMs: number }> {
  const config = getConfig();
  if (!config.geminiApiKey) {
    throw new AppError('CONFIGURATION_ERROR', 'GEMINI_API_KEY is not configured on the server.', 500);
  }

  const url = `${config.geminiBaseUrl}/models`;
  const startTime = Date.now();

  const timeoutSignal = AbortSignal.timeout(config.upstreamTimeoutMs);
  const combinedSignal = clientSignal ? AbortSignal.any([clientSignal, timeoutSignal]) : timeoutSignal;

  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        'x-goog-api-key': config.geminiApiKey,
        'Accept': 'application/json',
      },
      signal: combinedSignal,
    });

    const durationMs = Date.now() - startTime;

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw mapUpstreamError(res.status, errText, config.geminiApiKey);
    }

    const data = await res.json() as { models?: GeminiModelInfo[] };
    return {
      models: data.models || [],
      durationMs,
    };
  } catch (err: unknown) {
    if (err instanceof AppError) throw err;
    if ((err as Error)?.name === 'TimeoutError') {
      throw new AppError('PROVIDER_TIMEOUT', `Gemini API model listing timed out after ${config.upstreamTimeoutMs}ms`, 504);
    }
    if ((err as Error)?.name === 'AbortError') {
      throw new AppError('INTERNAL_ERROR', 'Request aborted by client', 499);
    }
    throw new AppError('PROVIDER_UNAVAILABLE', `Network error contacting Gemini API: ${(err as Error)?.message}`, 503);
  }
}

/**
 * Generates plain text using native REST.
 */
export async function generateText(
  model: string,
  prompt: string,
  clientSignal?: AbortSignal
): Promise<GenerationResult> {
  const config = getConfig();
  if (!config.geminiApiKey) {
    throw new AppError('CONFIGURATION_ERROR', 'GEMINI_API_KEY is not configured on the server.', 500);
  }

  const cleanModel = model.replace(/^models\//, '');
  const url = `${config.geminiBaseUrl}/models/${encodeURIComponent(cleanModel)}:generateContent`;
  const startTime = Date.now();

  const payload = {
    contents: [
      {
        parts: [{ text: prompt }],
      },
    ],
  };

  const timeoutSignal = AbortSignal.timeout(config.upstreamTimeoutMs);
  const combinedSignal = clientSignal ? AbortSignal.any([clientSignal, timeoutSignal]) : timeoutSignal;

  try {
    let res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': config.geminiApiKey,
      },
      body: JSON.stringify(payload),
      signal: combinedSignal,
    });

    if ((res.status === 503 || res.status === 429) && !combinedSignal.aborted) {
      // Retry once after 600ms on transient upstream capacity spike
      await new Promise((resolve) => setTimeout(resolve, 600));
      res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': config.geminiApiKey,
        },
        body: JSON.stringify(payload),
        signal: combinedSignal,
      });
    }

    const durationMs = Date.now() - startTime;

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw mapUpstreamError(res.status, errText, config.geminiApiKey);
    }

    const data = await res.json() as {
      candidates?: Array<{
        content?: {
          parts?: Array<{ text?: string }>;
        };
      }>;
    };

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    return {
      text,
      rawResponse: data,
      model: cleanModel,
      durationMs,
    };
  } catch (err: unknown) {
    if (err instanceof AppError) throw err;
    if ((err as Error)?.name === 'TimeoutError') {
      throw new AppError('PROVIDER_TIMEOUT', `Gemini generateContent timed out after ${config.upstreamTimeoutMs}ms`, 504);
    }
    if ((err as Error)?.name === 'AbortError') {
      throw new AppError('INTERNAL_ERROR', 'Request aborted by client', 499);
    }
    throw new AppError('PROVIDER_UNAVAILABLE', `Network error generating content: ${(err as Error)?.message}`, 503);
  }
}

/**
 * Generates structured JSON proposal using Gemini's responseSchema.
 */
export async function generateStructuredProposal(
  model: string,
  userPrompt: string,
  clientSignal?: AbortSignal
): Promise<{ rawJson: string; parsedJson: unknown; durationMs: number }> {
  const config = getConfig();
  if (!config.geminiApiKey) {
    throw new AppError('CONFIGURATION_ERROR', 'GEMINI_API_KEY is not configured on the server.', 500);
  }

  const cleanModel = model.replace(/^models\//, '');
  const url = `${config.geminiBaseUrl}/models/${encodeURIComponent(cleanModel)}:generateContent`;
  const startTime = Date.now();

  const systemInstruction = `You are a simulation parameter interpreter for WhatIf.
Interpret the user's scenario change request into variable modifications.
Allowed variables are:
- 'product_price': numeric price of the product
- 'marketing_budget': numeric marketing spend budget

Rules:
1. Extract variable changes accurately into the 'changes' array.
2. If the user does not specify a change for a variable, do NOT include it.
3. Every value must be a non-negative finite number.
4. If the request is ambiguous, set 'clarification_needed' to true and formulate 'clarification_question'.
5. Always return strict JSON matching the schema.`;

  const payload = {
    contents: [
      {
        parts: [{ text: userPrompt }],
      },
    ],
    systemInstruction: {
      parts: [{ text: systemInstruction }],
    },
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: GEMINI_PROPOSAL_RESPONSE_SCHEMA,
    },
  };

  const timeoutSignal = AbortSignal.timeout(config.upstreamTimeoutMs);
  const combinedSignal = clientSignal ? AbortSignal.any([clientSignal, timeoutSignal]) : timeoutSignal;

  try {
    let res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': config.geminiApiKey,
      },
      body: JSON.stringify(payload),
      signal: combinedSignal,
    });

    if ((res.status === 503 || res.status === 429) && !combinedSignal.aborted) {
      // Retry once after 600ms on transient upstream capacity spike
      await new Promise((resolve) => setTimeout(resolve, 600));
      res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': config.geminiApiKey,
        },
        body: JSON.stringify(payload),
        signal: combinedSignal,
      });
    }

    const durationMs = Date.now() - startTime;

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw mapUpstreamError(res.status, errText, config.geminiApiKey);
    }

    const data = await res.json() as {
      candidates?: Array<{
        content?: {
          parts?: Array<{ text?: string }>;
        };
      }>;
    };

    const rawJson = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    if (!rawJson.trim()) {
      throw new AppError('INVALID_PROVIDER_RESPONSE', 'Gemini returned empty structured output', 502);
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawJson);
    } catch (parseErr) {
      throw new AppError(
        'INVALID_PROVIDER_RESPONSE',
        `Gemini returned malformed JSON: ${(parseErr as Error)?.message}`,
        502
      );
    }

    return { rawJson, parsedJson, durationMs };
  } catch (err: unknown) {
    if (err instanceof AppError) throw err;
    if ((err as Error)?.name === 'TimeoutError') {
      throw new AppError('PROVIDER_TIMEOUT', `Gemini structured generation timed out after ${config.upstreamTimeoutMs}ms`, 504);
    }
    if ((err as Error)?.name === 'AbortError') {
      throw new AppError('INTERNAL_ERROR', 'Request aborted by client', 499);
    }
    throw new AppError('PROVIDER_UNAVAILABLE', `Network error during structured generation: ${(err as Error)?.message}`, 503);
  }
}


/**
 * Gemini response schema for WhatIf Scenario interpretation.
 */
export const GEMINI_SCENARIO_PROPOSAL_SCHEMA = {
  type: 'OBJECT',
  properties: {
    targetDomain: {
      type: 'STRING',
      enum: ['static', 'time_series', 'both'],
      description: 'Whether request targets static workspace, time simulation, or both',
    },
    summary: {
      type: 'STRING',
      description: 'Concise executive summary of proposed modifications',
    },
    explanation: {
      type: 'STRING',
      description: 'Detailed explanation of the reasoning and economic logic',
    },
    staticChanges: {
      type: 'ARRAY',
      description: 'Proposed changes to input variables',
      items: {
        type: 'OBJECT',
        properties: {
          variable_id: {
            type: 'STRING',
            enum: [
              'productPrice',
              'customerDemand',
              'productionCapacity',
              'productionCostPerUnit',
              'initialInventory',
              'startingCash',
              'monthlyIncome',
              'monthlyExpenses',
              'savingsRatePercent',
              'investmentContributions',
              'expectedAnnualReturnPercent',
              'startingCustomers',
              'newCustomers',
              'customerChurnRatePercent',
              'arpu',
              'operatingExpenses',
              'cac',
              'currentCapacity',
              'incomingWorkload',
              'resourceConsumptionPerWorkload',
              'costPerCapacityUnit',
              'reserveCapacityRatioPercent',
              'workloadGrowthRatePercent',
            ],
            description: 'Exact variable identifier',
          },
          operation: {
            type: 'STRING',
            enum: ['set_absolute', 'percentage_delta', 'value_delta'],
            description: 'How the change should be applied',
          },
          value: {
            type: 'NUMBER',
            description: 'Numeric magnitude of the change',
          },
        },
        required: ['variable_id', 'operation', 'value'],
      },
    },
    timeSimulation: {
      type: 'OBJECT',
      properties: {
        duration: { type: 'INTEGER', description: 'Number of periods (e.g. 12)' },
        timeStep: { type: 'STRING', enum: ['day', 'week', 'month'] },
        demandGrowthRatePercent: { type: 'NUMBER', description: 'Demand growth % per period' },
        capacityGrowthRatePercent: { type: 'NUMBER', description: 'Capacity growth % per period' },
        holdingCostPerUnit: { type: 'NUMBER', description: 'Holding cost per unit' },
        shocks: {
          type: 'ARRAY',
          items: {
            type: 'OBJECT',
            properties: {
              periodIndex: { type: 'INTEGER', description: '0-based period index where shock begins' },
              durationPeriods: { type: 'INTEGER', description: 'Number of periods shock lasts' },
              target: {
                type: 'STRING',
                enum: ['customerDemand', 'productionCapacity', 'productPrice', 'productionCostPerUnit'],
              },
              type: { type: 'STRING', enum: ['override', 'multiplier', 'delta'] },
              value: { type: 'NUMBER' },
              label: { type: 'STRING' },
              description: { type: 'STRING' },
            },
            required: ['periodIndex', 'durationPeriods', 'target', 'type', 'value', 'label', 'description'],
          },
        },
      },
    },
    assumptions: {
      type: 'ARRAY',
      items: { type: 'STRING' },
    },
    clarification_needed: {
      type: 'BOOLEAN',
    },
    clarification_question: {
      type: 'STRING',
    },
  },
  required: [
    'targetDomain',
    'summary',
    'explanation',
    'staticChanges',
    'assumptions',
    'clarification_needed',
    'clarification_question',
  ],
};

/**
 * Generates structured scenario proposal for WhatIf simulations using Gemini.
 */
export async function generateStructuredScenarioProposal(
  model: string,
  userPrompt: string,
  currentInputsContext?: Record<string, number>,
  clientSignal?: AbortSignal,
  domainId: string = 'business_supply'
): Promise<{ rawJson: string; parsedJson: unknown; durationMs: number }> {
  const config = getConfig();
  if (!config.geminiApiKey) {
    throw new AppError('CONFIGURATION_ERROR', 'GEMINI_API_KEY is not configured on the server.', 500);
  }

  const cleanModel = model.replace(/^models\//, '');
  const url = `${config.geminiBaseUrl}/models/${encodeURIComponent(cleanModel)}:generateContent`;
  const startTime = Date.now();

  const contextStr = currentInputsContext
    ? `\nCurrent simulation inputs:\n${JSON.stringify(currentInputsContext, null, 2)}`
    : '';

  const domainDescriptions: Record<string, string> = {
    business_supply: `Supported Domain: Business & Supply Chain
Allowed simulation variables:
- 'productPrice': Unit selling price charged to customers in USD ($)
- 'customerDemand': Market customer demand in units
- 'productionCapacity': Maximum factory production throughput capacity in units
- 'productionCostPerUnit': Direct variable manufacturing cost per unit in USD ($)
- 'initialInventory': Warehouse inventory on hand at period start in units`,
    personal_finance: `Supported Domain: Personal Finance & Wealth
Allowed simulation variables:
- 'startingCash': Liquid cash reserves on hand in USD ($)
- 'monthlyIncome': Net monthly take-home income in USD ($)
- 'monthlyExpenses': Monthly fixed & variable living expenses in USD ($)
- 'savingsRatePercent': Percent of cash surplus directed to liquid emergency savings (%)
- 'investmentContributions': Monthly discretionary market investment contributions in USD ($)
- 'expectedAnnualReturnPercent': Expected annualized investment return yield (%)`,
    saas_metrics: `Supported Domain: SaaS Subscription Economics
Allowed simulation variables:
- 'startingCustomers': Active paying subscriber accounts at start
- 'newCustomers': Gross new customer accounts added per month
- 'customerChurnRatePercent': Monthly customer cancellation churn rate (%)
- 'arpu': Average Monthly Revenue Per User ($)
- 'operatingExpenses': Fixed engineering, support and admin OpEx ($)
- 'cac': Blended Customer Acquisition Cost ($)`,
    cloud_infrastructure: `Supported Domain: Cloud Infrastructure & Capacity
Allowed simulation variables:
- 'currentCapacity': Provisioned compute nodes or vCPU fleet
- 'incomingWorkload': Customer request throughput volume (req/s)
- 'resourceConsumptionPerWorkload': Compute nodes needed per request unit
- 'costPerCapacityUnit': Monthly cloud hosting price per node ($)
- 'reserveCapacityRatioPercent': Target safety buffer headroom ratio (%)
- 'workloadGrowthRatePercent': Monthly request traffic growth rate (%)`,
  };

  const domainSection = domainDescriptions[domainId] || domainDescriptions.business_supply;

  const systemInstruction = `You are the scenario parameter interpreter for WhatIf, an interactive system simulation platform.
Your task is to interpret the user's hypothetical scenario into exact, structured simulation modifications.

${domainSection}

Allowed operations for variables:
- 'set_absolute': set the variable to an exact target number (e.g. 'increase price to 600' -> value: 600)
- 'percentage_delta': relative percentage change (e.g. 'increase demand by 20%' -> value: 20; 'reduce capacity by 30%' -> value: -30)
- 'value_delta': relative absolute change (e.g. 'increase price by 10' -> value: 10; 'cut costs by 5' -> value: -5)

Time Simulation Parameters (if user requests time-based evolution, growth, or multi-period assumptions):
- 'duration': integer number of periods (e.g. 12)
- 'timeStep': 'day' | 'week' | 'month'
- 'demandGrowthRatePercent': compound demand growth rate % per period (e.g. 5 for +5%/period)
- 'capacityGrowthRatePercent': compound capacity growth rate % per period
- 'holdingCostPerUnit': warehousing inventory holding cost per unsold unit
- 'shocks': scheduled temporary shocks/events:
  - 'periodIndex': 0-based period index when shock starts (e.g., 'month 3' is index 2, 'weeks 8-11' starts at index 7)
  - 'durationPeriods': number of consecutive periods the shock lasts (e.g., 'during months 3 and 4' is durationPeriods: 2)
  - 'target': 'customerDemand' | 'productionCapacity' | 'productPrice' | 'productionCostPerUnit'
  - 'type': 'override' (sets exact value) | 'multiplier' (e.g. 0.5 for -50%) | 'delta'
  - 'value': numeric value
  - 'label': short title for the shock
  - 'description': description of the shock

Rules:
1. NEVER invent variable identifiers outside the allowed list.
2. If the user request is ambiguous, set clarification_needed: true and formulate clarification_question.
3. If user requests static changes only, targetDomain is 'static'. If user requests multi-period/time/growth, targetDomain is 'time_series' or 'both'.
4. List all explicit assumptions made in the assumptions array.
5. Provide a clear, professional summary and explanation.
${contextStr}`;

  const payload = {
    contents: [
      {
        parts: [{ text: userPrompt }],
      },
    ],
    systemInstruction: {
      parts: [{ text: systemInstruction }],
    },
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: GEMINI_SCENARIO_PROPOSAL_SCHEMA,
    },
  };

  const timeoutSignal = AbortSignal.timeout(config.upstreamTimeoutMs);
  const combinedSignal = clientSignal ? AbortSignal.any([clientSignal, timeoutSignal]) : timeoutSignal;

  try {
    let res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': config.geminiApiKey,
      },
      body: JSON.stringify(payload),
      signal: combinedSignal,
    });

    if ((res.status === 503 || res.status === 429) && !combinedSignal.aborted) {
      // Retry once after 600ms on transient upstream capacity spike
      await new Promise((resolve) => setTimeout(resolve, 600));
      res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': config.geminiApiKey,
        },
        body: JSON.stringify(payload),
        signal: combinedSignal,
      });
    }

    const durationMs = Date.now() - startTime;

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw mapUpstreamError(res.status, errText, config.geminiApiKey);
    }

    const data = await res.json() as {
      candidates?: Array<{
        content?: {
          parts?: Array<{ text?: string }>;
        };
      }>;
    };

    const rawJson = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    if (!rawJson.trim()) {
      throw new AppError('INVALID_PROVIDER_RESPONSE', 'Gemini returned empty structured output', 502);
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawJson);
    } catch (parseErr) {
      throw new AppError(
        'INVALID_PROVIDER_RESPONSE',
        `Gemini returned malformed JSON: ${(parseErr as Error)?.message}`,
        502
      );
    }

    return { rawJson, parsedJson, durationMs };
  } catch (err: unknown) {
    if (err instanceof AppError) throw err;
    if ((err as Error)?.name === 'TimeoutError') {
      throw new AppError('PROVIDER_TIMEOUT', `Gemini structured generation timed out after ${config.upstreamTimeoutMs}ms`, 504);
    }
    if ((err as Error)?.name === 'AbortError') {
      throw new AppError('INTERNAL_ERROR', 'Request aborted by client', 499);
    }
    throw new AppError('PROVIDER_UNAVAILABLE', `Network error during structured generation: ${(err as Error)?.message}`, 503);
  }
}


/**
 * Gemini response schema for WhatIf Simulation Explanations.
 */
export const GEMINI_EXPLANATION_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    directAnswer: {
      type: 'STRING',
      description: 'Clear and direct answer addressing the user\'s analytical question',
    },
    executiveSummary: {
      type: 'STRING',
      description: 'High-level 1-2 sentence executive summary of the finding',
    },
    factualGrounding: {
      type: 'ARRAY',
      description: 'Concrete numerical facts, actual variable values, and formulas from the simulation',
      items: {
        type: 'OBJECT',
        properties: {
          metricOrVariable: { type: 'STRING' },
          value: { type: 'STRING' },
          role: { type: 'STRING' },
        },
        required: ['metricOrVariable', 'value', 'role'],
      },
    },
    causalChain: {
      type: 'ARRAY',
      description: 'Topological sequence of cause-and-effect steps through the system graph',
      items: { type: 'STRING' },
    },
    insights: {
      type: 'ARRAY',
      description: 'Key analytical takeaways and bottleneck observations',
      items: {
        type: 'OBJECT',
        properties: {
          title: { type: 'STRING' },
          observation: { type: 'STRING' },
          severity: { type: 'STRING', enum: ['info', 'warning', 'critical'] },
        },
        required: ['title', 'observation', 'severity'],
      },
    },
    recommendations: {
      type: 'ARRAY',
      description: 'Hypothetical experiments the user could run in WhatIf',
      items: {
        type: 'OBJECT',
        properties: {
          title: { type: 'STRING' },
          hypothesis: { type: 'STRING' },
          suggestedPrompt: { type: 'STRING' },
          category: {
            type: 'STRING',
            enum: [
              'pricing',
              'capacity',
              'inventory',
              'cost',
              'growth',
              'savings',
              'investment',
              'retention',
              'infrastructure',
              'efficiency',
              'general',
            ],
          },
        },
        required: ['title', 'hypothesis', 'suggestedPrompt', 'category'],
      },
    },
  },
  required: [
    'directAnswer',
    'executiveSummary',
    'factualGrounding',
    'causalChain',
    'insights',
    'recommendations',
  ],
};

/**
 * Generates structured analytical explanation grounded in verified simulation facts.
 */
export async function generateSimulationExplanation(
  model: string,
  userQuestion: string,
  contextType: string,
  contextData: unknown,
  clientSignal?: AbortSignal,
  domainId: string = 'business_supply'
): Promise<{ rawJson: string; parsedJson: unknown; durationMs: number }> {
  const config = getConfig();
  if (!config.geminiApiKey) {
    throw new AppError('CONFIGURATION_ERROR', 'GEMINI_API_KEY is not configured on the server.', 500);
  }

  const cleanModel = model.replace(/^models\//, '');
  const url = `${config.geminiBaseUrl}/models/${encodeURIComponent(cleanModel)}:generateContent`;
  const startTime = Date.now();

  const systemInstruction = `You are the Analytical Intelligence & Explanation Assistant for WhatIf, an interactive system simulation platform.
Your purpose is to explain actual simulation results, diagnose why outcomes changed, identify operational bottlenecks, and suggest hypothetical exploratory experiments.

Simulation Domain: ${domainId}

STRICT PRINCIPLES & CONSTRAINTS:
1. Gemini explains; deterministic TypeScript calculates. You MUST NEVER calculate, hallucinate, or fabricate numbers.
2. Ground every single claim in the provided simulation context, exact variable values, and arithmetic proofs.
3. Reference actual variable names and exact numbers from the context (e.g. "Customer Demand is 1,200 units, while Production Capacity is capped at 1,000 units").
4. Distinguish facts from hypotheses. Always use words like "could", "might", or "a potential experiment" when discussing future outcomes.
5. Identify the exact causal chain of events (how input changes cascaded through intermediate dependencies to the final outputs).
6. When proposing recommendations, formulate concrete natural language prompts that can be run through the WhatIf scenario assistant.

Context Type: ${contextType}
Verified Simulation Facts & Traces:
${JSON.stringify(contextData, null, 2)}`;

  const payload = {
    contents: [
      {
        parts: [{ text: userQuestion }],
      },
    ],
    systemInstruction: {
      parts: [{ text: systemInstruction }],
    },
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: GEMINI_EXPLANATION_RESPONSE_SCHEMA,
    },
  };

  const timeoutSignal = AbortSignal.timeout(config.upstreamTimeoutMs);
  const combinedSignal = clientSignal ? AbortSignal.any([clientSignal, timeoutSignal]) : timeoutSignal;

  try {
    let res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': config.geminiApiKey,
      },
      body: JSON.stringify(payload),
      signal: combinedSignal,
    });

    if ((res.status === 503 || res.status === 429) && !combinedSignal.aborted) {
      // Retry once after 600ms on transient upstream capacity spike
      await new Promise((resolve) => setTimeout(resolve, 600));
      res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': config.geminiApiKey,
        },
        body: JSON.stringify(payload),
        signal: combinedSignal,
      });
    }

    const durationMs = Date.now() - startTime;

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw mapUpstreamError(res.status, errText, config.geminiApiKey);
    }

    const data = await res.json() as {
      candidates?: Array<{
        content?: {
          parts?: Array<{ text?: string }>;
        };
      }>;
    };

    const rawJson = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    if (!rawJson.trim()) {
      throw new AppError('INVALID_PROVIDER_RESPONSE', 'Gemini returned empty structured output', 502);
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawJson);
    } catch (parseErr) {
      throw new AppError(
        'INVALID_PROVIDER_RESPONSE',
        `Gemini returned malformed JSON: ${(parseErr as Error)?.message}`,
        502
      );
    }

    return { rawJson, parsedJson, durationMs };
  } catch (err: unknown) {
    if (err instanceof AppError) throw err;
    if ((err as Error)?.name === 'TimeoutError') {
      throw new AppError('PROVIDER_TIMEOUT', `Gemini explanation timed out after ${config.upstreamTimeoutMs}ms`, 504);
    }
    if ((err as Error)?.name === 'AbortError') {
      throw new AppError('INTERNAL_ERROR', 'Request aborted by client', 499);
    }
    throw new AppError('PROVIDER_UNAVAILABLE', `Network error during explanation generation: ${(err as Error)?.message}`, 503);
  }
}
