import { z } from 'zod';

/**
 * Allowed variable identifiers for the M0 simulation domain.
 */
export const ALLOWED_VARIABLE_IDS = ['product_price', 'marketing_budget'] as const;
export type AllowedVariableId = (typeof ALLOWED_VARIABLE_IDS)[number];

export const ALLOWED_VARIABLE_ID_SET = new Set<string>(ALLOWED_VARIABLE_IDS);

/**
 * Individual proposed change to a simulation variable.
 * Must be a finite, positive number and an allowed variable ID.
 */
export const ProposedChangeSchema = z.object({
  variable_id: z.string().refine((val) => ALLOWED_VARIABLE_ID_SET.has(val), {
    message: `Invalid variable_id. Allowed variables are: ${ALLOWED_VARIABLE_IDS.join(', ')}`,
  }),
  value: z.number({
    required_error: 'value is required',
    invalid_type_error: 'value must be a number',
  }).refine((v) => Number.isFinite(v) && v >= 0, {
    message: 'value must be a finite, non-negative number',
  }),
}).strict();

export type ProposedChange = z.infer<typeof ProposedChangeSchema>;

/**
 * Schema for Gemini's structured proposal response.
 * Strictly enforced on the server after receiving upstream JSON.
 */
export const InterpretProposalSchema = z.object({
  summary: z.string().min(1, 'summary cannot be empty'),
  changes: z.array(ProposedChangeSchema).refine((changes) => {
    const ids = changes.map((c) => c.variable_id);
    return new Set(ids).size === ids.length;
  }, {
    message: 'Duplicate variable_id entries are not allowed in changes array',
  }),
  assumptions: z.array(z.string()),
  clarification_needed: z.boolean(),
  clarification_question: z.string(),
}).strict();

export type InterpretProposal = z.infer<typeof InterpretProposalSchema>;

/**
 * Client request schema for /api/ai-test
 */
export const AiTestRequestSchema = z.object({
  model: z.string().min(1).optional(),
  prompt: z.string().min(1).max(500).optional(),
}).strict();

/**
 * Client request schema for /api/interpret-test
 */
export const InterpretRequestSchema = z.object({
  model: z.string().min(1).optional(),
  prompt: z.string().min(1, 'prompt is required').max(1000, 'prompt cannot exceed 1000 characters'),
}).strict();

/**
 * Client request schema for /api/simulation-test
 */
export const SimulationTestRequestSchema = z.object({
  baseState: z.object({
    price: z.number().refine((v) => Number.isFinite(v) && v >= 0, 'price must be non-negative finite number'),
    units: z.number().refine((v) => Number.isFinite(v) && v >= 0, 'units must be non-negative finite number'),
  }).strict().optional(),
  proposal: InterpretProposalSchema.optional(),
  directChanges: z.array(ProposedChangeSchema).optional(),
}).strict();
