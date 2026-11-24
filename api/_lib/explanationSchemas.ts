/**
 * WhatIf AI Explanation Engine - Schemas & Interfaces
 *
 * Milestone M7: Evidence-grounded simulation intelligence and analytical explanations.
 * Defines strict Zod schemas for user queries, simulation context packages, and structured Gemini outputs.
 */

import { z } from 'zod';

export const ExplanationContextTypeEnum = z.enum([
  'static_simulation',
  'time_simulation',
  'scenario_comparison',
  'analytics',
]);

export type ExplanationContextType = z.infer<typeof ExplanationContextTypeEnum>;

/**
 * Validated numerical grounding fact.
 */
export const FactualGroundingItemSchema = z.object({
  metricOrVariable: z.string().min(1),
  value: z.union([z.string(), z.number()]),
  role: z.string().min(1),
}).strict();

export type FactualGroundingItem = z.infer<typeof FactualGroundingItemSchema>;

/**
 * Structured analytical insight with severity.
 */
export const ExplanationInsightItemSchema = z.object({
  title: z.string().min(1),
  observation: z.string().min(1),
  severity: z.enum(['info', 'warning', 'critical']),
}).strict();

export type ExplanationInsightItem = z.infer<typeof ExplanationInsightItemSchema>;

/**
 * Suggested hypothetical experiment with an actionable M6 prompt.
 */
export const ExplanationRecommendationSchema = z.object({
  title: z.string().min(1),
  hypothesis: z.string().min(1),
  suggestedPrompt: z.string().min(1),
  category: z.enum([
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
  ]),
}).strict();

export type ExplanationRecommendation = z.infer<typeof ExplanationRecommendationSchema>;

/**
 * Complete structured explanation response from Gemini.
 */
export const ExplanationResponseSchema = z.object({
  directAnswer: z.string().min(1, 'directAnswer cannot be empty'),
  executiveSummary: z.string().min(1, 'executiveSummary cannot be empty'),
  factualGrounding: z.array(FactualGroundingItemSchema).default([]),
  causalChain: z.array(z.string()).default([]),
  insights: z.array(ExplanationInsightItemSchema).default([]),
  recommendations: z.array(ExplanationRecommendationSchema).default([]),
}).strict();

export type ExplanationResponse = z.infer<typeof ExplanationResponseSchema>;

/**
 * Context data sent from the client to ground the explanation.
 */
export const ExplanationContextDataSchema = z.object({
  activePeriodLabel: z.string().optional(),
  currentInputs: z.record(z.string(), z.number()).optional(),
  currentOutputs: z.record(z.string(), z.number()).optional(),
  baselineOutputs: z.record(z.string(), z.number()).optional(),
  changedInputs: z.array(z.object({
    variableId: z.string(),
    from: z.number(),
    to: z.number(),
    delta: z.number(),
  })).optional(),
  calculationProof: z.array(z.string()).optional(),
  events: z.array(z.object({
    title: z.string(),
    description: z.string(),
    severity: z.string(),
  })).optional(),
  comparisonScenarios: z.array(z.object({
    id: z.string(),
    name: z.string(),
    keyOutputs: z.record(z.string(), z.number()),
  })).optional(),
  comparisonTakeaways: z.array(z.string()).optional(),
  analyticsInsights: z.array(z.object({
    title: z.string(),
    description: z.string(),
    severity: z.string(),
  })).optional(),
}).passthrough();

export type ExplanationContextData = z.infer<typeof ExplanationContextDataSchema>;

/**
 * Client request schema for /api/explain-simulation
 */
export const ExplainSimulationRequestSchema = z.object({
  question: z.string().min(1, 'question is required').max(1000, 'question cannot exceed 1000 characters'),
  contextType: ExplanationContextTypeEnum,
  contextData: ExplanationContextDataSchema,
  domainId: z.enum(['business_supply', 'personal_finance', 'saas_metrics', 'cloud_infrastructure']).optional(),
  model: z.string().optional(),
}).strict();

export type ExplainSimulationRequest = z.infer<typeof ExplainSimulationRequestSchema>;
