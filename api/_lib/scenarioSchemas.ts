import { z } from 'zod';

/**
 * Valid simulation input variables across WhatIf domains.
 */
export const DOMAIN_VARIABLE_MAP: Record<string, readonly string[]> = {
  business_supply: [
    'productPrice',
    'customerDemand',
    'productionCapacity',
    'productionCostPerUnit',
    'initialInventory',
  ],
  personal_finance: [
    'startingCash',
    'monthlyIncome',
    'monthlyExpenses',
    'savingsRatePercent',
    'investmentContributions',
    'expectedAnnualReturnPercent',
  ],
  saas_metrics: [
    'startingCustomers',
    'newCustomers',
    'customerChurnRatePercent',
    'arpu',
    'operatingExpenses',
    'cac',
  ],
  cloud_infrastructure: [
    'currentCapacity',
    'incomingWorkload',
    'resourceConsumptionPerWorkload',
    'costPerCapacityUnit',
    'reserveCapacityRatioPercent',
    'workloadGrowthRatePercent',
  ],
};

export const WHATIF_VARIABLE_IDS = [
  'productPrice',
  'customerDemand',
  'productionCapacity',
  'productionCostPerUnit',
  'initialInventory',
] as const;

export type WhatIfVariableId = (typeof WHATIF_VARIABLE_IDS)[number];
export const WHATIF_VARIABLE_ID_SET = new Set<string>(WHATIF_VARIABLE_IDS);

export const ALL_SIMULATION_VARIABLE_IDS = [
  ...DOMAIN_VARIABLE_MAP.business_supply,
  ...DOMAIN_VARIABLE_MAP.personal_finance,
  ...DOMAIN_VARIABLE_MAP.saas_metrics,
  ...DOMAIN_VARIABLE_MAP.cloud_infrastructure,
] as const;

export const ALL_SIMULATION_VARIABLE_ID_SET = new Set<string>(ALL_SIMULATION_VARIABLE_IDS);

/**
 * Valid time shock targets.
 */
export const SHOCK_TARGET_IDS = [
  'customerDemand',
  'productionCapacity',
  'productPrice',
  'productionCostPerUnit',
] as const;

export type ShockTargetId = (typeof SHOCK_TARGET_IDS)[number];
export const SHOCK_TARGET_ID_SET = new Set<string>(SHOCK_TARGET_IDS);

/**
 * Schema for an individual static variable change proposal.
 */
export const StaticVariableChangeSchema = z.object({
  variable_id: z.string().refine((val) => ALL_SIMULATION_VARIABLE_ID_SET.has(val), {
    message: `Invalid variable_id. Allowed variables are: ${ALL_SIMULATION_VARIABLE_IDS.join(', ')}`,
  }),
  operation: z.enum(['set_absolute', 'percentage_delta', 'value_delta']),
  value: z.number().refine((v) => Number.isFinite(v), {
    message: 'value must be a finite number',
  }),
}).strict();

export type StaticVariableChange = z.infer<typeof StaticVariableChangeSchema>;

/**
 * Schema for a scheduled time shock in time-based simulations.
 */
export const ScenarioTimeShockSchema = z.object({
  periodIndex: z.number().int().min(0, 'periodIndex must be a non-negative integer'),
  durationPeriods: z.number().int().min(1, 'durationPeriods must be at least 1').default(1),
  target: z.string().refine((val) => SHOCK_TARGET_ID_SET.has(val), {
    message: `Invalid shock target. Allowed targets are: ${SHOCK_TARGET_IDS.join(', ')}`,
  }),
  type: z.enum(['override', 'multiplier', 'delta']),
  value: z.number().refine((v) => Number.isFinite(v), 'value must be a finite number'),
  label: z.string().min(1, 'label is required'),
  description: z.string().default(''),
}).strict();

export type ScenarioTimeShock = z.infer<typeof ScenarioTimeShockSchema>;

/**
 * Schema for time simulation adjustments.
 */
export const ScenarioTimeConfigSchema = z.object({
  duration: z.number().int().min(1).max(120).optional(),
  timeStep: z.enum(['day', 'week', 'month']).optional(),
  demandGrowthRatePercent: z.number().refine((v) => Number.isFinite(v), 'growth rate must be a finite number').optional(),
  capacityGrowthRatePercent: z.number().refine((v) => Number.isFinite(v), 'growth rate must be a finite number').optional(),
  holdingCostPerUnit: z.number().refine((v) => Number.isFinite(v) && v >= 0, 'holding cost must be non-negative').optional(),
  shocks: z.array(ScenarioTimeShockSchema).optional(),
}).strict();

export type ScenarioTimeConfig = z.infer<typeof ScenarioTimeConfigSchema>;

/**
 * Complete structured proposal schema produced by Gemini for WhatIf.
 */
export const ScenarioProposalSchema = z.object({
  targetDomain: z.enum(['static', 'time_series', 'both']),
  summary: z.string().min(1, 'summary cannot be empty'),
  explanation: z.string().default(''),
  staticChanges: z.array(StaticVariableChangeSchema).refine((changes) => {
    const ids = changes.map((c) => c.variable_id);
    return new Set(ids).size === ids.length;
  }, {
    message: 'Duplicate variable_id entries are not allowed in staticChanges array',
  }).default([]),
  timeSimulation: ScenarioTimeConfigSchema.optional(),
  assumptions: z.array(z.string()).default([]),
  clarification_needed: z.boolean(),
  clarification_question: z.string().default(''),
}).strict();

export type ScenarioProposal = z.infer<typeof ScenarioProposalSchema>;

/**
 * Client request schema for /api/interpret-scenario
 */
export const InterpretScenarioRequestSchema = z.object({
  model: z.string().min(1).optional(),
  prompt: z.string().min(1, 'prompt is required').max(1500, 'prompt cannot exceed 1500 characters'),
  domainId: z.enum(['business_supply', 'personal_finance', 'saas_metrics', 'cloud_infrastructure']).optional(),
  currentInputs: z.record(z.string(), z.number()).optional(),
}).strict();

export type InterpretScenarioRequest = z.infer<typeof InterpretScenarioRequestSchema>;
