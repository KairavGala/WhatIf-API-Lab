/**
 * WhatIf AI Proposal Resolver & Deterministic Validator
 *
 * Milestone M6:
 * - Deterministically resolves relative percentage and delta proposals into absolute inputs.
 * - Validates proposals against operational boundary constraints.
 * - Identifies downstream affected nodes using the dependency graph.
 * - Calculates before/after output previews without mutating any active state.
 */

import type { BusinessSupplyInputs, BusinessSupplyOutputs } from '../types.js';
import {
  DEFAULT_SIMULATION_CONFIG,
  validateSimulationConfig,
  type SimulationRunConfig,
  type TimeShock,
} from '../timeline/index.js';
import type { ScenarioProposal } from '../../../api/_lib/scenarioSchemas.js';
import { getDomain } from '../domains/index.js';
import type { DomainId } from '../domains/types.js';

export interface StaticDiffItem {
  variableId: string;
  label: string;
  currentValue: number;
  proposedValue: number;
  delta: number;
  deltaPercent: number | null;
  operation: string;
  affectedMetrics: Array<{
    id: string;
    label: string;
  }>;
}

export interface ProposalResolutionResult {
  isValid: boolean;
  domainId: DomainId;
  proposal: ScenarioProposal;
  staticResolution?: {
    resolvedInputs: Record<string, number> | BusinessSupplyInputs;
    diffs: StaticDiffItem[];
    previewOutputs: Record<string, any> | BusinessSupplyOutputs;
  };
  timeResolution?: {
    resolvedConfig: SimulationRunConfig;
    summaryNotes: string[];
  };
  validationErrors: string[];
  clarificationRequired: boolean;
  clarificationQuestion?: string;
}

/**
 * Deterministically resolves and validates an AI-generated scenario proposal against current state.
 */
export function resolveAndValidateProposal(
  proposal: ScenarioProposal,
  currentInputs: Record<string, number> | BusinessSupplyInputs,
  currentTimeConfig?: SimulationRunConfig,
  domainId: DomainId = 'business_supply'
): ProposalResolutionResult {
  const errors: string[] = [];
  const domain = getDomain(domainId);

  // 1. Clarification Check
  const clarificationRequired = Boolean(proposal.clarification_needed);
  const clarificationQuestion = proposal.clarification_question || undefined;

  // 2. Static Input Resolution
  let staticResolution: ProposalResolutionResult['staticResolution'] = undefined;

  if (proposal.staticChanges && proposal.staticChanges.length > 0) {
    const nextInputs: Record<string, number> = { ...(currentInputs as Record<string, number>) };
    const diffs: StaticDiffItem[] = [];

    for (const change of proposal.staticChanges) {
      const varId = change.variable_id;
      const meta = domain.inputsMeta[varId];

      if (!meta) {
        errors.push(`Unknown simulation variable: "${change.variable_id}" for domain "${domain.name}"`);
        continue;
      }

      const currVal = (currentInputs as Record<string, number>)[varId] ?? meta.baseline;
      let resolvedVal = currVal;

      if (change.operation === 'set_absolute') {
        resolvedVal = change.value;
      } else if (change.operation === 'percentage_delta') {
        resolvedVal = Math.round(currVal * (1 + change.value / 100) * 100) / 100;
      } else if (change.operation === 'value_delta') {
        resolvedVal = Math.round((currVal + change.value) * 100) / 100;
      } else {
        errors.push(`Unsupported operation "${change.operation}" for variable "${varId}"`);
        continue;
      }

      // Operational range validation
      if (resolvedVal < meta.min) {
        errors.push(`Proposed value for ${meta.label} (${resolvedVal}) is below minimum allowed (${meta.min})`);
      } else if (resolvedVal > meta.max) {
        errors.push(`Proposed value for ${meta.label} (${resolvedVal}) exceeds maximum allowed (${meta.max})`);
      }

      const delta = Math.round((resolvedVal - currVal) * 100) / 100;
      const deltaPercent = currVal !== 0 ? Math.round(((delta / currVal) * 100) * 10) / 10 : null;

      // Identify downstream affected nodes via dependency graph
      const dependentIds = domain.graph.getTransitiveDownstream(varId);
      const affectedMetrics = dependentIds
        .map((id) => {
          const outMeta = domain.outputsMeta[id];
          return outMeta ? { id, label: outMeta.label } : null;
        })
        .filter((item): item is { id: string; label: string } => item !== null);

      nextInputs[varId] = resolvedVal;

      diffs.push({
        variableId: varId,
        label: meta.label,
        currentValue: currVal,
        proposedValue: resolvedVal,
        delta,
        deltaPercent,
        operation: change.operation,
        affectedMetrics,
      });
    }

    if (errors.length === 0) {
      try {
        const previewOutputs = domain.calculate(nextInputs);
        staticResolution = {
          resolvedInputs: nextInputs as any,
          diffs,
          previewOutputs,
        };
      } catch (err: unknown) {
        errors.push(`Calculation engine error: ${(err as Error)?.message || 'Failed to compute outputs'}`);
      }
    }
  }

  // 3. Time Simulation Resolution
  let timeResolution: ProposalResolutionResult['timeResolution'] = undefined;

  if (proposal.timeSimulation) {
    const baseConfig = currentTimeConfig || DEFAULT_SIMULATION_CONFIG;
    const timeNotes: string[] = [];

    const nextDuration = proposal.timeSimulation.duration ?? baseConfig.duration;
    const nextTimeStep = proposal.timeSimulation.timeStep ?? baseConfig.timeStep;
    const nextDemandGrowth = proposal.timeSimulation.demandGrowthRatePercent ?? baseConfig.demandGrowthRatePercent;
    const nextCapacityGrowth = proposal.timeSimulation.capacityGrowthRatePercent ?? baseConfig.capacityGrowthRatePercent ?? 0;
    const nextHoldingCost = proposal.timeSimulation.holdingCostPerUnit ?? baseConfig.holdingCostPerUnit ?? 0;

    if (proposal.timeSimulation.duration !== undefined) {
      timeNotes.push(`Duration: ${nextDuration} ${nextTimeStep}s`);
    }
    if (proposal.timeSimulation.demandGrowthRatePercent !== undefined) {
      timeNotes.push(`Demand growth: ${nextDemandGrowth >= 0 ? '+' : ''}${nextDemandGrowth}% per ${nextTimeStep}`);
    }
    if (proposal.timeSimulation.capacityGrowthRatePercent !== undefined) {
      timeNotes.push(`Capacity growth: ${nextCapacityGrowth >= 0 ? '+' : ''}${nextCapacityGrowth}% per ${nextTimeStep}`);
    }

    // Map shocks
    const shocks: TimeShock[] = (proposal.timeSimulation.shocks || []).map((s, idx) => {
      timeNotes.push(`Shock: ${s.label} starting at period ${s.periodIndex + 1} for ${s.durationPeriods} period(s)`);
      return {
        id: `ai-shock-${Date.now()}-${idx}`,
        periodIndex: s.periodIndex,
        durationPeriods: s.durationPeriods,
        target: s.target as TimeShock['target'],
        type: s.type,
        value: s.value,
        label: s.label,
        description: s.description || '',
      };
    });

    const candidateConfig: SimulationRunConfig = {
      duration: nextDuration,
      timeStep: nextTimeStep,
      initialInputs: staticResolution ? staticResolution.resolvedInputs : { ...currentInputs },
      demandGrowthRatePercent: nextDemandGrowth,
      capacityGrowthRatePercent: nextCapacityGrowth,
      holdingCostPerUnit: nextHoldingCost,
      productionPolicy: baseConfig.productionPolicy,
      shocks: shocks.length > 0 ? shocks : baseConfig.shocks,
    };

    try {
      const validatedConfig = validateSimulationConfig(candidateConfig);
      timeResolution = {
        resolvedConfig: validatedConfig,
        summaryNotes: timeNotes,
      };
    } catch (err: unknown) {
      errors.push(`Time simulation configuration error: ${(err as Error)?.message}`);
    }
  }

  const isValid = errors.length === 0;

  return {
    isValid,
    domainId,
    proposal,
    staticResolution,
    timeResolution,
    validationErrors: errors,
    clarificationRequired,
    clarificationQuestion,
  };
}
