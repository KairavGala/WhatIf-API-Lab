/**
 * WhatIf Dependency Graph Engine - Core Types
 * Reusable, typed graph definitions for deterministic system simulation.
 */

export type NodeId = string;

export type NodeKind = 'input' | 'intermediate' | 'output';

export interface GraphNodeDefinition<T = number> {
  /** Unique identifier for the node */
  id: NodeId;
  /** Human-readable display label */
  label: string;
  /** Node classification in the graph */
  kind: NodeKind;
  /** Domain classification (e.g. Commercial, Operations, Finance) */
  category?: 'Commercial' | 'Operations' | 'Finance' | string;
  /** Detailed explanation of the node's operational meaning */
  description?: string;
  /** Unit of measurement */
  unit?: string;
  /** Formatting prefixes (e.g. '$') */
  unitPrefix?: string;
  /** Formatting suffixes (e.g. ' units', '%') */
  unitSuffix?: string;
  /** Default or baseline numerical value (primary for input nodes) */
  defaultValue?: T;
  /** Direct upstream node IDs this node depends upon */
  dependencies: NodeId[];
  /** Deterministic calculation function for calculated nodes */
  calculate?: (deps: Record<NodeId, T>, allValues: Record<NodeId, T>) => T;
  /** Custom formatter function */
  format?: (value: T) => string;
}

export interface GraphEdge {
  /** Upstream source node ID */
  from: NodeId;
  /** Downstream target node ID */
  to: NodeId;
}

export interface GraphEvaluationResult<T = number> {
  /** Complete map of all node values after evaluation */
  values: Record<NodeId, T>;
  /** Exact sequence of nodes evaluated */
  calculationOrder: NodeId[];
  /** Deterministic arithmetic proof strings for calculated nodes */
  proofs: Record<NodeId, string>;
}

export interface GraphPropagationResult<T = number> {
  /** Resulting map of all node values */
  values: Record<NodeId, T>;
  /** All node IDs that were affected (input changes + descendants) */
  affectedNodeIds: NodeId[];
  /** Node IDs that were actually recomputed */
  recalculatedNodeIds: NodeId[];
  /** Sequence in which affected calculated nodes were recomputed */
  calculationOrder: NodeId[];
  /** Updated arithmetic proofs for recomputed nodes */
  proofs: Record<NodeId, string>;
}
