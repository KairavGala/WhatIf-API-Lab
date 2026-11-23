/**
 * Deterministic Simulation Engine for WhatIf M0.
 *
 * CORE RULE:
 * The simulation engine calculates. AI interprets, assists, and explains.
 * AI must never become the source of truth for numerical simulation results.
 */

import type { ProposedChange, InterpretProposal } from './schemas.js';
import { AppError } from './errors.js';

/**
 * Variables actively supported and simulated by the M0 deterministic engine.
 * Any proposed variable outside this set must be explicitly rejected.
 */
export const SIMULATABLE_VARIABLE_IDS = ['product_price'] as const;
export type SimulatableVariableId = (typeof SIMULATABLE_VARIABLE_IDS)[number];
export const SIMULATABLE_VARIABLE_ID_SET = new Set<string>(SIMULATABLE_VARIABLE_IDS);

export interface SimulationState {
  product_price: number;
  units_sold: number;
  revenue: number;
}

export const INITIAL_SIMULATION_STATE: Readonly<SimulationState> = Object.freeze({
  product_price: 500,
  units_sold: 100,
  revenue: 50000,
});

/**
 * Pure calculation function.
 * Calculates revenue deterministically from price and units.
 */
export function calculateRevenue(price: number, units: number): number {
  if (!Number.isFinite(price) || price < 0) {
    throw new Error(`Invalid price: ${price}. Must be a finite, non-negative number.`);
  }
  if (!Number.isFinite(units) || units < 0) {
    throw new Error(`Invalid units: ${units}. Must be a finite, non-negative number.`);
  }
  return Math.round(price * units * 100) / 100;
}

export interface SimulationResult {
  previousState: SimulationState;
  appliedChanges: ProposedChange[];
  nextState: SimulationState;
  calculationProof: string;
}

/**
 * Applies validated changes to a simulation state and recalculates outcomes.
 */
export function applyChangesToSimulation(
  currentState: SimulationState = INITIAL_SIMULATION_STATE,
  changes: ProposedChange[]
): SimulationResult {
  // Explicit capability validation: Reject the ENTIRE proposal if even one variable is unsupported
  for (const change of changes) {
    if (!SIMULATABLE_VARIABLE_ID_SET.has(change.variable_id)) {
      throw new AppError(
        'UNSUPPORTED_VARIABLE',
        `Variable '${change.variable_id}' is not supported by the M0 deterministic simulation engine. Supported variables: ${SIMULATABLE_VARIABLE_IDS.join(', ')}.`,
        422,
        undefined,
        {
          unsupportedVariable: change.variable_id,
          supportedVariables: SIMULATABLE_VARIABLE_IDS,
        }
      );
    }
  }

  let nextPrice = currentState.product_price;
  let nextUnits = currentState.units_sold;

  for (const change of changes) {
    if (change.variable_id === 'product_price') {
      nextPrice = change.value;
    }
  }

  const nextRevenue = calculateRevenue(nextPrice, nextUnits);

  return {
    previousState: { ...currentState },
    appliedChanges: changes,
    nextState: {
      product_price: nextPrice,
      units_sold: nextUnits,
      revenue: nextRevenue,
    },
    calculationProof: `Deterministic calculation: ${nextPrice} × ${nextUnits} = ${nextRevenue}`,
  };
}

/**
 * Handoff helper: Takes a validated InterpretProposal and routes it into the deterministic engine.
 */
export function applyProposal(
  proposal: InterpretProposal,
  currentState: SimulationState = INITIAL_SIMULATION_STATE
): SimulationResult {
  return applyChangesToSimulation(currentState, proposal.changes);
}
