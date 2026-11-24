/**
 * WhatIf Multi-Domain Simulation Platform - Types & Interfaces
 *
 * Milestone M8: Reusable Domain Architecture
 * Allows pluggable simulation domains sharing the same DAG engine,
 * analytics, scenario management, time evolution, and AI intelligence.
 */

import type {
  InputVariableMeta,
  OutputMetricMeta,
  OutputDiff,
  PresetScenario,
} from '../types.js';
import type { DependencyGraph, GraphNodeDefinition } from '../graph/index.js';
import type { AnalyticalInsight } from '../analytics/types.js';
import type {
  TimeSimulationPreset,
  TimeStepUnit,
  SimulationRunConfig,
  TimeSimulationResult,
} from '../timeline/types.js';

export type DomainId =
  | 'business_supply'
  | 'personal_finance'
  | 'saas_metrics'
  | 'cloud_infrastructure';

export interface DomainMeta {
  id: DomainId;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  category: 'Operations' | 'Finance' | 'Commercial' | 'Technology';
  icon: string;
  accentColor: string;
}

export interface DomainDefinition extends DomainMeta {
  /** Metadata and constraints for all user-controllable input variables */
  inputsMeta: Record<string, InputVariableMeta>;
  /** Metadata and display formatting for all computed output metrics */
  outputsMeta: Record<string, OutputMetricMeta>;
  /** Default baseline input values */
  baselineInputs: Record<string, number>;
  /** Pre-configured exploratory scenario presets */
  presets: PresetScenario[];
  /** Underlying Topological Dependency Graph */
  graph: DependencyGraph;
  /** Full graph node definitions */
  graphNodes: GraphNodeDefinition[];
  /** Primary hero KPI metric id */
  heroMetricId: string;
  /** Secondary KPI metric ids (for the 4-card grid) */
  secondaryMetricIds: string[];

  /**
   * Pure deterministic calculation function.
   * Produces output metrics and step-by-step arithmetic proofs.
   */
  calculate: (inputs: Record<string, number>) => Record<string, any>;

  /**
   * Validates input values against domain-specific ranges and mathematical bounds.
   */
  validateInputs: (inputs: Record<string, any>) => Record<string, number>;

  /**
   * Computes differential deltas against baseline outputs.
   */
  computeDiff: (current: Record<string, any>, baseline: Record<string, any>) => Record<string, OutputDiff>;

  /**
   * Generates domain-specific analytical rules, bottlenecks, and warnings.
   */
  generateInsights: (
    inputs: Record<string, number>,
    outputs: Record<string, any>,
    baselineInputs: Record<string, number>,
    baselineOutputs: Record<string, any>
  ) => AnalyticalInsight[];

  /**
   * Time simulation configuration and presets.
   */
  timeSimulation: {
    defaultTimeStep: TimeStepUnit;
    supportedTimeSteps: TimeStepUnit[];
    defaultDuration: number;
    presets: TimeSimulationPreset[];
    runSimulation: (config: SimulationRunConfig) => TimeSimulationResult;
  };
}
