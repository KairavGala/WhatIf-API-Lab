/**
 * WhatIf Domain 4: Cloud Infrastructure & Capacity Planning
 *
 * Models cloud computing fleets, workload spikes, container capacity constraints,
 * utilization saturation, headroom buffers, unserved traffic, and FinOps costs.
 */

import type { DomainDefinition } from '../types.js';
import type {
  InputVariableMeta,
  OutputMetricMeta,
  OutputDiff,
  PresetScenario,
} from '../../types.js';
import { DependencyGraph, type GraphNodeDefinition } from '../../graph/index.js';
import type { AnalyticalInsight } from '../../analytics/types.js';
import type {
  SimulationRunConfig,
  TimeSimulationResult,
  PeriodState,
  PeriodEvent,
  TimeSimulationSummary,
} from '../../timeline/types.js';

export interface CloudInfrastructureInputs {
  currentCapacity: number;
  incomingWorkload: number;
  resourceConsumptionPerWorkload: number;
  costPerCapacityUnit: number;
  reserveCapacityRatioPercent: number;
  workloadGrowthRatePercent: number;
}

export interface CloudInfrastructureOutputs {
  requiredCapacity: number;
  targetReserveCapacity: number;
  totalDemandCapacity: number;
  utilizationPercent: number;
  capacityHeadroom: number;
  capacityShortfall: number;
  unservedWorkload: number;
  infrastructureCost: number;
  costPerServedWorkload: number;
  calculationProof: string[];
}

export const BASELINE_CLOUD_INFRASTRUCTURE_INPUTS: Readonly<CloudInfrastructureInputs> = Object.freeze({
  currentCapacity: 1200,
  incomingWorkload: 900,
  resourceConsumptionPerWorkload: 1.0,
  costPerCapacityUnit: 45,
  reserveCapacityRatioPercent: 15.0,
  workloadGrowthRatePercent: 5.0,
});

export const CLOUD_INFRASTRUCTURE_INPUTS_META: Record<keyof CloudInfrastructureInputs, InputVariableMeta> = {
  currentCapacity: {
    id: 'currentCapacity' as any,
    label: 'Provisioned Capacity Fleet',
    category: 'Operations',
    description: 'Active provisioned cloud compute capacity units (nodes or vCPUs).',
    unit: 'nodes',
    unitPrefix: '',
    unitSuffix: ' nodes',
    min: 10,
    max: 50000,
    step: 50,
    baseline: 1200,
    format: (v: number) => `${Math.round(v).toLocaleString()} nodes`,
  },
  incomingWorkload: {
    id: 'incomingWorkload' as any,
    label: 'Incoming Workload Demand',
    category: 'Commercial',
    description: 'Incoming customer request volume or concurrent execution jobs.',
    unit: 'req/s',
    unitPrefix: '',
    unitSuffix: ' req/s',
    min: 10,
    max: 50000,
    step: 25,
    baseline: 900,
    format: (v: number) => `${Math.round(v).toLocaleString()} req/s`,
  },
  resourceConsumptionPerWorkload: {
    id: 'resourceConsumptionPerWorkload' as any,
    label: 'Resource Unit Consumption',
    category: 'Operations',
    description: 'Compute nodes or vCPU required to execute one unit of incoming workload.',
    unit: 'units',
    unitPrefix: '',
    unitSuffix: '',
    min: 0.1,
    max: 10.0,
    step: 0.1,
    baseline: 1.0,
    format: (v: number) => `${Number(v ?? 0).toFixed(2)}x`,
  },
  costPerCapacityUnit: {
    id: 'costPerCapacityUnit' as any,
    label: 'Cost Per Node / vCPU',
    category: 'Finance',
    description: 'Monthly cloud hosting expenditure per provisioned compute unit.',
    unit: 'USD',
    unitPrefix: '$',
    unitSuffix: '/mo',
    min: 5,
    max: 500,
    step: 1,
    baseline: 45,
    format: (v: number) => `$${Math.round(v).toLocaleString()}/mo`,
  },
  reserveCapacityRatioPercent: {
    id: 'reserveCapacityRatioPercent' as any,
    label: 'Reserve Buffer Ratio',
    category: 'Operations',
    description: 'Mandatory safety reserve margin to absorb traffic variance and node failures.',
    unit: '%',
    unitPrefix: '',
    unitSuffix: '%',
    min: 0,
    max: 50,
    step: 1,
    baseline: 15.0,
    format: (v: number) => `${Number(v ?? 0).toFixed(0)}%`,
  },
  workloadGrowthRatePercent: {
    id: 'workloadGrowthRatePercent' as any,
    label: 'Monthly Growth Rate',
    category: 'Commercial',
    description: 'Projected monthly expansion rate in customer traffic demand.',
    unit: '%',
    unitPrefix: '',
    unitSuffix: '%',
    min: -20,
    max: 100,
    step: 1,
    baseline: 5.0,
    format: (v: number) => `${Number(v ?? 0).toFixed(1)}%`,
  },
};

export const CLOUD_INFRASTRUCTURE_OUTPUTS_META: Record<string, OutputMetricMeta> = {
  utilizationPercent: {
    id: 'utilizationPercent',
    label: 'Cluster Utilization',
    description: 'Percentage of total provisioned compute fleet actively serving workload.',
    unit: '%',
    unitPrefix: '',
    unitSuffix: '%',
    format: (v: number) => `${Number(v ?? 0).toFixed(1)}%`,
    higherIsBetter: true,
  },
  infrastructureCost: {
    id: 'infrastructureCost',
    label: 'Monthly Cloud Infrastructure Cost',
    description: 'Total monthly cloud bill for provisioned cluster fleet.',
    unit: 'USD',
    unitPrefix: '$',
    unitSuffix: '',
    format: (v: number) => `$${Math.round(v).toLocaleString()}`,
    higherIsBetter: false,
  },
  capacityHeadroom: {
    id: 'capacityHeadroom',
    label: 'Available Headroom Buffer',
    description: 'Unallocated compute capacity available for sudden unexpected traffic surges.',
    unit: 'nodes',
    unitPrefix: '',
    unitSuffix: ' nodes',
    format: (v: number) => `${Math.round(v).toLocaleString()} nodes`,
    higherIsBetter: true,
  },
  capacityShortfall: {
    id: 'capacityShortfall',
    label: 'Capacity Shortfall Deficit',
    description: 'Unmet compute resource deficit resulting in throttled or dropped traffic.',
    unit: 'nodes',
    unitPrefix: '',
    unitSuffix: ' nodes',
    format: (v: number) => `${Math.round(v).toLocaleString()} nodes`,
    higherIsBetter: false,
  },
  requiredCapacity: {
    id: 'requiredCapacity',
    label: 'Active Required Capacity',
    description: 'Compute capacity strictly needed to execute current workload demand with growth.',
    unit: 'nodes',
    unitPrefix: '',
    unitSuffix: ' nodes',
    format: (v: number) => `${Math.round(v).toLocaleString()} nodes`,
    higherIsBetter: false,
  },
  targetReserveCapacity: {
    id: 'targetReserveCapacity',
    label: 'Recommended Safety Reserve',
    description: 'Safety headroom buffer required to comply with reliability policies.',
    unit: 'nodes',
    unitPrefix: '',
    unitSuffix: ' nodes',
    format: (v: number) => `${Math.round(v).toLocaleString()} nodes`,
    higherIsBetter: false,
  },
  totalDemandCapacity: {
    id: 'totalDemandCapacity',
    label: 'Total Desired Capacity',
    description: 'Active required capacity plus recommended safety reserve.',
    unit: 'nodes',
    unitPrefix: '',
    unitSuffix: ' nodes',
    format: (v: number) => `${Math.round(v).toLocaleString()} nodes`,
    higherIsBetter: false,
  },
  unservedWorkload: {
    id: 'unservedWorkload',
    label: 'Unserved / Dropped Workload',
    description: 'Incoming customer requests that fail or get dropped due to insufficient capacity.',
    unit: 'req/s',
    unitPrefix: '',
    unitSuffix: ' req/s',
    format: (v: number) => `${Math.round(v).toLocaleString()} req/s`,
    higherIsBetter: false,
  },
  costPerServedWorkload: {
    id: 'costPerServedWorkload',
    label: 'Unit Serving Cost',
    description: 'Infrastructure hosting cost divided by successfully executed workload units.',
    unit: 'USD',
    unitPrefix: '$',
    unitSuffix: '',
    format: (v: number) => `$${Number(v ?? 0).toFixed(2)}`,
    higherIsBetter: false,
  },
};

export const CLOUD_INFRASTRUCTURE_GRAPH_NODES: GraphNodeDefinition[] = [
  // 1. Input Nodes
  {
    id: 'currentCapacity',
    label: 'Current Capacity',
    kind: 'input',
    category: 'Operations',
    description: 'Total active provisioned node capacity.',
    unit: 'nodes',
    defaultValue: 1200,
    dependencies: [],
    format: (v) => `${Math.round(v).toLocaleString()} nodes`,
  },
  {
    id: 'incomingWorkload',
    label: 'Incoming Workload',
    kind: 'input',
    category: 'Commercial',
    description: 'Current incoming traffic volume.',
    unit: 'req/s',
    defaultValue: 900,
    dependencies: [],
    format: (v) => `${Math.round(v).toLocaleString()} req/s`,
  },
  {
    id: 'resourceConsumptionPerWorkload',
    label: 'Consumption Factor',
    kind: 'input',
    category: 'Operations',
    description: 'Compute units per unit workload.',
    unit: 'units',
    defaultValue: 1.0,
    dependencies: [],
    format: (v) => `${Number(v ?? 0).toFixed(2)}x`,
  },
  {
    id: 'costPerCapacityUnit',
    label: 'Unit Cost',
    kind: 'input',
    category: 'Finance',
    description: 'Hosting price per provisioned node unit.',
    unit: 'USD',
    unitPrefix: '$',
    defaultValue: 45,
    dependencies: [],
    format: (v) => `$${Math.round(v).toLocaleString()}`,
  },
  {
    id: 'reserveCapacityRatioPercent',
    label: 'Reserve Target',
    kind: 'input',
    category: 'Operations',
    description: 'Target safety buffer margin ratio.',
    unit: '%',
    defaultValue: 15.0,
    dependencies: [],
    format: (v) => `${Number(v ?? 0).toFixed(0)}%`,
  },
  {
    id: 'workloadGrowthRatePercent',
    label: 'Workload Growth',
    kind: 'input',
    category: 'Commercial',
    description: 'Monthly customer traffic expansion rate.',
    unit: '%',
    defaultValue: 5.0,
    dependencies: [],
    format: (v) => `${Number(v ?? 0).toFixed(1)}%`,
  },

  // 2. Intermediate Nodes
  {
    id: 'requiredCapacity',
    label: 'Required Capacity',
    kind: 'intermediate',
    category: 'Operations',
    description: 'Active nodes required to process workload with anticipated growth.',
    unit: 'nodes',
    dependencies: ['incomingWorkload', 'resourceConsumptionPerWorkload', 'workloadGrowthRatePercent'],
    calculate: (deps) => {
      const growthFactor = 1 + deps.workloadGrowthRatePercent / 100;
      return Math.round(deps.incomingWorkload * growthFactor * deps.resourceConsumptionPerWorkload * 10) / 10;
    },
    format: (v) => `${Math.round(v).toLocaleString()} nodes`,
  },
  {
    id: 'targetReserveCapacity',
    label: 'Target Reserve',
    kind: 'intermediate',
    category: 'Operations',
    description: 'Safety buffer nodes needed to satisfy reserve target ratio.',
    unit: 'nodes',
    dependencies: ['requiredCapacity', 'reserveCapacityRatioPercent'],
    calculate: (deps) => {
      return Math.round(deps.requiredCapacity * (deps.reserveCapacityRatioPercent / 100) * 10) / 10;
    },
    format: (v) => `${Math.round(v).toLocaleString()} nodes`,
  },
  {
    id: 'totalDemandCapacity',
    label: 'Total Desired Fleet',
    kind: 'intermediate',
    category: 'Operations',
    description: 'Required capacity plus target safety reserve.',
    unit: 'nodes',
    dependencies: ['requiredCapacity', 'targetReserveCapacity'],
    calculate: (deps) => Math.round((deps.requiredCapacity + deps.targetReserveCapacity) * 10) / 10,
    format: (v) => `${Math.round(v).toLocaleString()} nodes`,
  },

  // 3. Output Nodes
  {
    id: 'utilizationPercent',
    label: 'Cluster Utilization',
    kind: 'output',
    category: 'Operations',
    description: 'Active workload utilization of provisioned capacity.',
    unit: '%',
    dependencies: ['requiredCapacity', 'currentCapacity'],
    calculate: (deps) => {
      if (deps.currentCapacity <= 0) return 100;
      return Math.round(((deps.requiredCapacity / deps.currentCapacity) * 100) * 10) / 10;
    },
    format: (v) => `${Number(v ?? 0).toFixed(1)}%`,
  },
  {
    id: 'capacityHeadroom',
    label: 'Capacity Headroom',
    kind: 'output',
    category: 'Operations',
    description: 'Spare capacity nodes remaining above required workload.',
    unit: 'nodes',
    dependencies: ['currentCapacity', 'requiredCapacity'],
    calculate: (deps) => Math.max(0, Math.round((deps.currentCapacity - deps.requiredCapacity) * 10) / 10),
    format: (v) => `${Math.round(v).toLocaleString()} nodes`,
  },
  {
    id: 'capacityShortfall',
    label: 'Capacity Shortfall',
    kind: 'output',
    category: 'Operations',
    description: 'Deficit capacity where workload exceeds provisioned fleet.',
    unit: 'nodes',
    dependencies: ['currentCapacity', 'requiredCapacity'],
    calculate: (deps) => Math.max(0, Math.round((deps.requiredCapacity - deps.currentCapacity) * 10) / 10),
    format: (v) => `${Math.round(v).toLocaleString()} nodes`,
  },
  {
    id: 'unservedWorkload',
    label: 'Unserved Workload',
    kind: 'output',
    category: 'Commercial',
    description: 'Customer requests unable to be fulfilled due to capacity saturation.',
    unit: 'req/s',
    dependencies: ['capacityShortfall', 'resourceConsumptionPerWorkload'],
    calculate: (deps) => {
      if (deps.resourceConsumptionPerWorkload <= 0) return 0;
      return Math.round((deps.capacityShortfall / deps.resourceConsumptionPerWorkload) * 10) / 10;
    },
    format: (v) => `${Math.round(v).toLocaleString()} req/s`,
  },
  {
    id: 'infrastructureCost',
    label: 'Infrastructure Cost',
    kind: 'output',
    category: 'Finance',
    description: 'Total monthly cloud hosting bill.',
    unit: 'USD',
    dependencies: ['currentCapacity', 'costPerCapacityUnit'],
    calculate: (deps) => Math.round(deps.currentCapacity * deps.costPerCapacityUnit * 100) / 100,
    format: (v) => `$${Math.round(v).toLocaleString()}`,
  },
  {
    id: 'costPerServedWorkload',
    label: 'Cost Per Workload',
    kind: 'output',
    category: 'Finance',
    description: 'Cost efficiency per served customer request.',
    unit: 'USD',
    dependencies: ['infrastructureCost', 'incomingWorkload', 'unservedWorkload'],
    calculate: (deps) => {
      const served = Math.max(0, deps.incomingWorkload - deps.unservedWorkload);
      if (served <= 0) return 0;
      return Math.round((deps.infrastructureCost / served) * 100) / 100;
    },
    format: (v) => `$${Number(v ?? 0).toFixed(2)}`,
  },
];

export const cloudInfrastructureGraph = new DependencyGraph(CLOUD_INFRASTRUCTURE_GRAPH_NODES);

export function validateCloudInfrastructureInputs(inputs: Partial<CloudInfrastructureInputs>): CloudInfrastructureInputs {
  const fields: Array<keyof CloudInfrastructureInputs> = [
    'currentCapacity',
    'incomingWorkload',
    'resourceConsumptionPerWorkload',
    'costPerCapacityUnit',
    'reserveCapacityRatioPercent',
    'workloadGrowthRatePercent',
  ];

  for (const field of fields) {
    if (inputs[field] === undefined || inputs[field] === null) {
      throw new Error(`Missing required cloud infrastructure variable: "${field}"`);
    }
    const val = inputs[field] as number;
    if (typeof val !== 'number' || Number.isNaN(val) || !Number.isFinite(val)) {
      throw new Error(`Cloud infrastructure variable "${field}" must be a finite number`);
    }
  }

  const currentCapacity = Math.max(1, Math.min(100000, Number(inputs.currentCapacity)));
  const incomingWorkload = Math.max(0, Math.min(100000, Number(inputs.incomingWorkload)));
  const resourceConsumptionPerWorkload = Math.max(0.01, Math.min(50, Number(inputs.resourceConsumptionPerWorkload)));
  const costPerCapacityUnit = Math.max(0.1, Math.min(5000, Number(inputs.costPerCapacityUnit)));
  const reserveCapacityRatioPercent = Math.max(0, Math.min(100, Number(inputs.reserveCapacityRatioPercent)));
  const workloadGrowthRatePercent = Math.max(-50, Math.min(200, Number(inputs.workloadGrowthRatePercent)));

  return {
    currentCapacity,
    incomingWorkload,
    resourceConsumptionPerWorkload,
    costPerCapacityUnit,
    reserveCapacityRatioPercent,
    workloadGrowthRatePercent,
  };
}

export function calculateCloudInfrastructure(rawInputs: CloudInfrastructureInputs): CloudInfrastructureOutputs {
  const inputs = validateCloudInfrastructureInputs(rawInputs);

  const growthFactor = 1 + inputs.workloadGrowthRatePercent / 100;
  const effectiveWorkload = inputs.incomingWorkload * growthFactor;
  const requiredCapacity = Math.round(effectiveWorkload * inputs.resourceConsumptionPerWorkload * 10) / 10;
  const targetReserveCapacity = Math.round(requiredCapacity * (inputs.reserveCapacityRatioPercent / 100) * 10) / 10;
  const totalDemandCapacity = Math.round((requiredCapacity + targetReserveCapacity) * 10) / 10;

  const utilizationPercent = inputs.currentCapacity > 0
    ? Math.round(((requiredCapacity / inputs.currentCapacity) * 100) * 10) / 10
    : 100;

  const capacityHeadroom = Math.max(0, Math.round((inputs.currentCapacity - requiredCapacity) * 10) / 10);
  const capacityShortfall = Math.max(0, Math.round((requiredCapacity - inputs.currentCapacity) * 10) / 10);

  const unservedWorkload = inputs.resourceConsumptionPerWorkload > 0
    ? Math.round((capacityShortfall / inputs.resourceConsumptionPerWorkload) * 10) / 10
    : 0;

  const infrastructureCost = Math.round(inputs.currentCapacity * inputs.costPerCapacityUnit * 100) / 100;
  const servedWorkload = Math.max(0, inputs.incomingWorkload - unservedWorkload);
  const costPerServedWorkload = servedWorkload > 0
    ? Math.round((infrastructureCost / servedWorkload) * 100) / 100
    : 0;

  const calculationProof: string[] = [
    `1. Effective Workload with Growth = ${inputs.incomingWorkload.toLocaleString()} req/s × (1 + ${inputs.workloadGrowthRatePercent}%) = ${effectiveWorkload.toFixed(1)} req/s`,
    `2. Required Capacity = ${effectiveWorkload.toFixed(1)} req/s × ${inputs.resourceConsumptionPerWorkload} nodes/req = ${requiredCapacity.toLocaleString()} nodes`,
    `3. Target Safety Reserve = ${requiredCapacity.toLocaleString()} nodes × ${inputs.reserveCapacityRatioPercent}% = ${targetReserveCapacity.toLocaleString()} nodes`,
    `4. Total Desired Capacity = Required (${requiredCapacity.toLocaleString()}) + Reserve (${targetReserveCapacity.toLocaleString()}) = ${totalDemandCapacity.toLocaleString()} nodes`,
    `5. Cluster Utilization = (${requiredCapacity.toLocaleString()} / ${inputs.currentCapacity.toLocaleString()} nodes) = ${utilizationPercent.toFixed(1)}%`,
    `6. Capacity Headroom = Current (${inputs.currentCapacity.toLocaleString()}) - Required (${requiredCapacity.toLocaleString()}) = ${capacityHeadroom.toLocaleString()} nodes`,
    `7. Capacity Shortfall = max(0, Required - Current) = ${capacityShortfall.toLocaleString()} nodes`,
    `8. Unserved Workload = ${capacityShortfall.toLocaleString()} nodes / ${inputs.resourceConsumptionPerWorkload} = ${unservedWorkload.toLocaleString()} req/s`,
    `9. Infrastructure Cost = ${inputs.currentCapacity.toLocaleString()} nodes × $${inputs.costPerCapacityUnit.toLocaleString()}/node = $${infrastructureCost.toLocaleString()}`,
    `10. Cost Per Served Workload = $${infrastructureCost.toLocaleString()} / ${servedWorkload.toLocaleString()} req/s = $${costPerServedWorkload.toFixed(2)}`,
  ];

  return {
    requiredCapacity,
    targetReserveCapacity,
    totalDemandCapacity,
    utilizationPercent,
    capacityHeadroom,
    capacityShortfall,
    unservedWorkload,
    infrastructureCost,
    costPerServedWorkload,
    calculationProof,
  };
}

export function computeCloudInfrastructureDiff(
  current: Record<string, any>,
  baseline: Record<string, any>
): Record<string, OutputDiff> {
  const result: Record<string, OutputDiff> = {};
  for (const key of Object.keys(CLOUD_INFRASTRUCTURE_OUTPUTS_META)) {
    const curVal = Number(current[key] ?? 0);
    const baseVal = Number(baseline[key] ?? 0);
    const delta = Math.round((curVal - baseVal) * 100) / 100;
    let deltaPercent: number | null = null;
    if (baseVal !== 0) {
      deltaPercent = Math.round(((delta / Math.abs(baseVal)) * 100) * 10) / 10;
    }
    const direction: 'increased' | 'decreased' | 'unchanged' =
      delta > 0.001 ? 'increased' : delta < -0.001 ? 'decreased' : 'unchanged';
    const higherIsBetter = CLOUD_INFRASTRUCTURE_OUTPUTS_META[key]?.higherIsBetter ?? true;
    let isBeneficial: boolean | null = null;
    if (direction === 'increased') {
      isBeneficial = higherIsBetter;
    } else if (direction === 'decreased') {
      isBeneficial = !higherIsBetter;
    }
    result[key] = {
      current: curVal,
      baseline: baseVal,
      delta,
      deltaPercent,
      direction,
      isBeneficial,
    };
  }
  return result;
}

export const CLOUD_INFRASTRUCTURE_PRESETS: PresetScenario[] = [
  {
    id: 'balanced_fleet',
    title: 'Production Balanced Baseline',
    name: 'Production Balanced Baseline',
    summary: '1,200 nodes handling 900 req/s with 15% reserve buffer at 78.8% utilization.',
    description: '1,200 nodes handling 900 req/s with 15% reserve buffer at 78.8% utilization.',
    category: 'Balanced',
    badge: 'Baseline',
    inputs: { ...BASELINE_CLOUD_INFRASTRUCTURE_INPUTS },
  },
  {
    id: 'black_friday_spike',
    title: 'Traffic Spike / Deficit Alert',
    name: 'Traffic Spike / Deficit Alert',
    summary: 'Massive surge to 2,400 req/s overwhelming 1,800 nodes, triggering shortfall and dropped requests.',
    description: 'Massive surge to 2,400 req/s overwhelming 1,800 nodes, triggering shortfall and dropped requests.',
    category: 'Stress Test',
    badge: 'Capacity Deficit',
    inputs: {
      currentCapacity: 1800,
      incomingWorkload: 2400,
      resourceConsumptionPerWorkload: 1.0,
      costPerCapacityUnit: 45,
      reserveCapacityRatioPercent: 20.0,
      workloadGrowthRatePercent: 15.0,
    },
  },
  {
    id: 'wasteful_overprovisioned',
    title: 'Over-Provisioned FinOps Waste',
    name: 'Over-Provisioned FinOps Waste',
    summary: '3,500 nodes idling at only 23% utilization, producing high unnecessary hosting bills.',
    description: '3,500 nodes idling at only 23% utilization, producing high unnecessary hosting bills.',
    category: 'Stress Test',
    badge: 'Low Efficiency',
    inputs: {
      currentCapacity: 3500,
      incomingWorkload: 800,
      resourceConsumptionPerWorkload: 1.0,
      costPerCapacityUnit: 55,
      reserveCapacityRatioPercent: 30.0,
      workloadGrowthRatePercent: 2.0,
    },
  },
  {
    id: 'finops_lean_autoscale',
    title: 'Lean Autoscale & Right-Sized',
    name: 'Lean Autoscale & Right-Sized',
    summary: 'Right-sized 1,050 nodes with optimized 0.85x microservice efficiency at 82% utilization.',
    description: 'Right-sized 1,050 nodes with optimized 0.85x microservice efficiency at 82% utilization.',
    category: 'Optimized',
    badge: 'High Efficiency',
    inputs: {
      currentCapacity: 1050,
      incomingWorkload: 950,
      resourceConsumptionPerWorkload: 0.85,
      costPerCapacityUnit: 38,
      reserveCapacityRatioPercent: 10.0,
      workloadGrowthRatePercent: 3.0,
    },
  },
];

export function generateCloudInfrastructureInsights(
  inputs: Record<string, number>,
  outputs: Record<string, any>,
  _baselineInputs: Record<string, number>,
  _baselineOutputs: Record<string, any>
): AnalyticalInsight[] {
  const insights: AnalyticalInsight[] = [];

  // 1. Capacity Shortfall / Outage
  const shortfall = Number(outputs.capacityShortfall ?? 0);
  if (shortfall > 0) {
    insights.push({
      id: 'cloud_capacity_shortfall',
      type: 'bottleneck',
      category: 'Operations',
      severity: 'critical',
      title: 'Cluster Outage / Capacity Deficit',
      description: `Required capacity (${Math.round(outputs.requiredCapacity).toLocaleString()} nodes) exceeds fleet limit (${Math.round(inputs.currentCapacity).toLocaleString()} nodes). ${Math.round(outputs.unservedWorkload).toLocaleString()} req/s are failing or dropped!`,
      recommendation: `Scale cluster fleet up by at least ${Math.round(shortfall).toLocaleString()} nodes immediately to prevent customer downtime.`,
      impactedMetrics: ['capacityShortfall', 'unservedWorkload', 'utilizationPercent'],
    });
  }

  // 2. Under-utilization FinOps waste
  const util = Number(outputs.utilizationPercent ?? 0);
  if (util < 45.0) {
    insights.push({
      id: 'cloud_finops_underutilized',
      type: 'bottleneck',
      category: 'Finance',
      severity: 'warning',
      title: 'Low Cluster Utilization (<45%)',
      description: `Running at only ${util.toFixed(1)}% utilization leaves ${Math.round(outputs.capacityHeadroom).toLocaleString()} idle nodes costing $${Math.round(Number(outputs.capacityHeadroom) * inputs.costPerCapacityUnit).toLocaleString()}/month in excess spend.`,
      recommendation: 'Implement cluster auto-scaling or down-provision excess nodes to optimize cloud expenditure.',
      impactedMetrics: ['utilizationPercent', 'capacityHeadroom', 'infrastructureCost'],
    });
  } else if (util >= 70.0 && util <= 85.0 && shortfall === 0) {
    insights.push({
      id: 'cloud_optimal_envelope',
      type: 'achievement',
      category: 'Operations',
      severity: 'positive',
      title: 'Optimal Reliability Envelope (70-85%)',
      description: `Cluster utilization of ${util.toFixed(1)}% strikes the ideal balance between high cost efficiency and sufficient safety headroom.`,
      recommendation: 'Maintain continuous workload monitoring and baseline auto-scale triggers.',
      impactedMetrics: ['utilizationPercent', 'capacityHeadroom'],
    });
  }

  return insights;
}

export function runCloudInfrastructureTimeSimulation(config: SimulationRunConfig): TimeSimulationResult {
  const duration = config.duration ?? 12;
  const inputs = (config.initialInputs as any) || BASELINE_CLOUD_INFRASTRUCTURE_INPUTS;

  let currentWorkload = inputs.incomingWorkload ?? 900;
  const currentCapacity = inputs.currentCapacity ?? 1200;
  const periods: PeriodState[] = [];

  let cumulativeCost = 0;
  let cumulativeServed = 0;
  let cumulativeDropped = 0;

  for (let t = 0; t < duration; t++) {
    const periodLabel = `Month ${t + 1}`;
    const monthlyGrowth = inputs.workloadGrowthRatePercent ?? 5.0;
    const consumption = inputs.resourceConsumptionPerWorkload ?? 1.0;
    const unitCost = inputs.costPerCapacityUnit ?? 45;

    // Workload compounds over time
    if (t > 0) {
      currentWorkload = Math.round(currentWorkload * (1 + monthlyGrowth / 100));
    }

    const requiredNodes = currentWorkload * consumption;
    const shortfall = Math.max(0, requiredNodes - currentCapacity);
    const headroom = Math.max(0, currentCapacity - requiredNodes);
    const droppedWorkload = consumption > 0 ? shortfall / consumption : 0;
    const servedWorkload = Math.max(0, currentWorkload - droppedWorkload);
    const monthlyCost = currentCapacity * unitCost;
    const util = (requiredNodes / currentCapacity) * 100;

    cumulativeCost += monthlyCost;
    cumulativeServed += servedWorkload;
    cumulativeDropped += droppedWorkload;

    const events: PeriodEvent[] = [];
    if (shortfall > 0) {
      events.push({
        type: 'bottleneck',
        title: 'Compute Shortfall',
        description: `Deficit of ${Math.round(shortfall)} nodes, dropped ${Math.round(droppedWorkload)} req/s`,
        severity: 'critical',
      });
    }

    periods.push({
      periodIndex: t,
      periodLabel,
      inputs: inputs as any,
      startingInventory: currentCapacity,
      productionQuantity: Math.round(requiredNodes),
      totalAvailableSupply: currentCapacity,
      customerDemand: currentWorkload,
      unitsSold: Math.round(servedWorkload),
      remainingInventory: Math.round(headroom),
      unmetDemand: Math.round(droppedWorkload),
      capacityUtilizationPercent: Math.min(100, Math.round(util * 10) / 10),
      periodRevenue: Math.round(servedWorkload * 10),
      periodProductionCost: monthlyCost,
      periodHoldingCost: 0,
      periodTotalCost: monthlyCost,
      periodProfit: -monthlyCost,
      periodProfitMarginPercent: 0,
      periodMarginPercent: 0,
      cumulativeRevenue: Math.round(cumulativeServed * 10),
      cumulativeCost: cumulativeCost,
      cumulativeTotalCost: cumulativeCost,
      cumulativeProfit: -cumulativeCost,
      cumulativeUnitsSold: Math.round(cumulativeServed),
      cumulativeUnmetDemand: Math.round(cumulativeDropped),
      events,
      isStockout: shortfall > 0,
      isBottleneck: util >= 95,
    });
  }

  const summary: TimeSimulationSummary = {
    totalPeriods: duration,
    timeStep: 'month',
    totalRevenue: Math.round(cumulativeServed * 10),
    totalCost: cumulativeCost,
    totalProfit: -cumulativeCost,
    overallMarginPercent: 0,
    totalUnitsSold: Math.round(cumulativeServed),
    totalUnmetDemand: Math.round(cumulativeDropped),
    endingInventory: currentCapacity,
    peakProfitPeriod: 0,
    lowestProfitPeriod: duration - 1,
    stockoutPeriodsCount: periods.filter((p) => p.isStockout).length,
    bottleneckPeriodsCount: periods.filter((p) => p.isBottleneck).length,
    averageUtilizationPercent: Math.round(periods.reduce((a, b) => a + b.capacityUtilizationPercent, 0) / duration),
    profitablePeriodsCount: 0,
  };

  return {
    config,
    periods,
    summary,
  };
}

export const cloudInfrastructureDomain: DomainDefinition = {
  id: 'cloud_infrastructure',
  name: 'Cloud Infrastructure & Capacity',
  shortName: 'Cloud Capacity',
  tagline: 'Compute nodes, request throughput, utilization saturation & FinOps cost',
  description: 'Simulate cloud compute clusters, autoscaling limits, workload headroom, capacity shortfalls, and monthly infrastructure budgets.',
  category: 'Technology',
  icon: 'server',
  accentColor: '#0ea5e9',
  inputsMeta: CLOUD_INFRASTRUCTURE_INPUTS_META as any,
  outputsMeta: CLOUD_INFRASTRUCTURE_OUTPUTS_META,
  baselineInputs: { ...BASELINE_CLOUD_INFRASTRUCTURE_INPUTS },
  presets: CLOUD_INFRASTRUCTURE_PRESETS,
  graph: cloudInfrastructureGraph,
  graphNodes: CLOUD_INFRASTRUCTURE_GRAPH_NODES,
  heroMetricId: 'utilizationPercent',
  secondaryMetricIds: ['infrastructureCost', 'capacityHeadroom', 'capacityShortfall'],
  calculate: (inputs) => calculateCloudInfrastructure(inputs as unknown as CloudInfrastructureInputs),
  validateInputs: (inputs) => validateCloudInfrastructureInputs(inputs as unknown as Partial<CloudInfrastructureInputs>) as any,
  computeDiff: (curr, base) => computeCloudInfrastructureDiff(curr, base),
  generateInsights: (inp, out, baseInp, baseOut) =>
    generateCloudInfrastructureInsights(inp, out, baseInp, baseOut),
  timeSimulation: {
    defaultTimeStep: 'month',
    supportedTimeSteps: ['month'],
    defaultDuration: 12,
    presets: [
      {
        id: 'cloud_12m_growth',
        title: '12-Month Traffic Compounding',
        subtitle: '12-Month Horizon',
        description: 'Simulate steady traffic expansion against fixed cluster capacity to identify saturation threshold.',
        badge: '12 Months',
        config: {
          duration: 12,
          timeStep: 'month',
          initialInputs: { ...BASELINE_CLOUD_INFRASTRUCTURE_INPUTS } as any,
          demandGrowthRatePercent: 0,
        },
      },
      {
        id: 'cloud_24m_scale',
        title: '2-Year Infrastructure Scaling',
        subtitle: '24-Month Horizon',
        description: 'Analyze capacity bottlenecks and infrastructure spend across a 24-month timeline.',
        badge: '24 Months',
        config: {
          duration: 24,
          timeStep: 'month',
          initialInputs: { ...BASELINE_CLOUD_INFRASTRUCTURE_INPUTS } as any,
          demandGrowthRatePercent: 0,
        },
      },
    ],
    runSimulation: (config) => runCloudInfrastructureTimeSimulation(config),
  },
};
