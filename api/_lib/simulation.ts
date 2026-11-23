/**
 * Deterministic Simulation Engine for WhatIf M0.
 *
 * CORE RULE:
 * The simulation engine calculates. AI interprets, assists, and explains.
 * AI must never become the source of truth for numerical simulation results.
 */

import type { ProposedChange, InterpretProposal } from './schemas.js';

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
  let nextPrice = currentState.product_price;
  let nextUnits = currentState.units_sold;

  for (const change of changes) {
    if (change.variable_id === 'product_price') {
      nextPrice = change.value;
    }
    // marketing_budget could influence units in future models,
    // but in M0 we demonstrate price changing revenue directly.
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
