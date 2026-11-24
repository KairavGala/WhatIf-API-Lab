/**
 * WhatIf Domain 2: Personal Finance & Cash Flow
 *
 * Simulates personal budgeting, emergency reserves, savings allocation,
 * investment market compound growth, and net worth trajectory.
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

export interface PersonalFinanceInputs {
  startingCash: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  savingsRatePercent: number;
  investmentContributions: number;
  expectedAnnualReturnPercent: number;
}

export interface PersonalFinanceOutputs {
  grossCashSurplus: number;
  savingsAllocated: number;
  monthlyNetCashFlow: number;
  endingCashBalance: number;
  monthlyInvestmentGains: number;
  investmentBalance: number;
  totalNetWorth: number;
  savingsRatioPercent: number;
  cashRunwayMonths: number;
  calculationProof: string[];
}

export const BASELINE_PERSONAL_FINANCE_INPUTS: Readonly<PersonalFinanceInputs> = Object.freeze({
  startingCash: 10000,
  monthlyIncome: 6000,
  monthlyExpenses: 3800,
  savingsRatePercent: 20,
  investmentContributions: 1000,
  expectedAnnualReturnPercent: 7.0,
});

export const PERSONAL_FINANCE_INPUTS_META: Record<keyof PersonalFinanceInputs, InputVariableMeta> = {
  startingCash: {
    id: 'startingCash' as any,
    label: 'Starting Cash',
    category: 'Finance',
    description: 'Liquid cash reserves available in checking/savings accounts at start of period.',
    unit: 'USD',
    unitPrefix: '$',
    unitSuffix: '',
    min: 0,
    max: 200000,
    step: 500,
    baseline: 10000,
    format: (v: number) => `$${Math.round(v).toLocaleString()}`,
  },
  monthlyIncome: {
    id: 'monthlyIncome' as any,
    label: 'Monthly Net Income',
    category: 'Commercial',
    description: 'Predictable monthly take-home salary and earnings after taxes.',
    unit: 'USD',
    unitPrefix: '$',
    unitSuffix: '',
    min: 500,
    max: 50000,
    step: 100,
    baseline: 6000,
    format: (v: number) => `$${Math.round(v).toLocaleString()}`,
  },
  monthlyExpenses: {
    id: 'monthlyExpenses' as any,
    label: 'Monthly Living Expenses',
    category: 'Operations',
    description: 'Rent/mortgage, groceries, utilities, debt servicing, and lifestyle expenses.',
    unit: 'USD',
    unitPrefix: '$',
    unitSuffix: '',
    min: 200,
    max: 40000,
    step: 50,
    baseline: 3800,
    format: (v: number) => `$${Math.round(v).toLocaleString()}`,
  },
  savingsRatePercent: {
    id: 'savingsRatePercent' as any,
    label: 'Emergency Savings Rate',
    category: 'Finance',
    description: 'Percentage of surplus cash directed to liquid high-yield emergency reserves.',
    unit: '%',
    unitPrefix: '',
    unitSuffix: '%',
    min: 0,
    max: 100,
    step: 1,
    baseline: 20,
    format: (v: number) => `${Number(v ?? 0).toFixed(0)}%`,
  },
  investmentContributions: {
    id: 'investmentContributions' as any,
    label: 'Monthly Investment',
    category: 'Finance',
    description: 'Monthly capital contributed to diversified market index funds and equities.',
    unit: 'USD',
    unitPrefix: '$',
    unitSuffix: '',
    min: 0,
    max: 25000,
    step: 50,
    baseline: 1000,
    format: (v: number) => `$${Math.round(v).toLocaleString()}`,
  },
  expectedAnnualReturnPercent: {
    id: 'expectedAnnualReturnPercent' as any,
    label: 'Expected Market Return',
    category: 'Finance',
    description: 'Expected annualized long-term compound market investment return.',
    unit: '%',
    unitPrefix: '',
    unitSuffix: '%',
    min: 0,
    max: 25,
    step: 0.5,
    baseline: 7.0,
    format: (v: number) => `${Number(v ?? 0).toFixed(1)}%`,
  },
};

export const PERSONAL_FINANCE_OUTPUTS_META: Record<string, OutputMetricMeta> = {
  totalNetWorth: {
    id: 'totalNetWorth',
    label: 'Total Net Worth',
    description: 'Combined value of liquid cash reserves and market investment assets.',
    unit: 'USD',
    unitPrefix: '$',
    unitSuffix: '',
    format: (v: number) => `$${Math.round(v).toLocaleString()}`,
    higherIsBetter: true,
  },
  monthlyNetCashFlow: {
    id: 'monthlyNetCashFlow',
    label: 'Net Cash Flow',
    description: 'Unallocated discretionary cash remaining after expenses, emergency savings, and investments.',
    unit: 'USD',
    unitPrefix: '$',
    unitSuffix: '',
    format: (v: number) => `${v < 0 ? '-' : ''}$${Math.abs(Math.round(v)).toLocaleString()}`,
    higherIsBetter: true,
  },
  endingCashBalance: {
    id: 'endingCashBalance',
    label: 'Ending Cash Balance',
    description: 'Liquid cash reserves on hand at the end of the operating period.',
    unit: 'USD',
    unitPrefix: '$',
    unitSuffix: '',
    format: (v: number) => `$${Math.round(v).toLocaleString()}`,
    higherIsBetter: true,
  },
  savingsRatioPercent: {
    id: 'savingsRatioPercent',
    label: 'Total Savings Ratio',
    description: 'Portion of total monthly income directed toward wealth accumulation (savings + investments).',
    unit: '%',
    unitPrefix: '',
    unitSuffix: '%',
    format: (v: number) => `${Number(v ?? 0).toFixed(1)}%`,
    higherIsBetter: true,
  },
  grossCashSurplus: {
    id: 'grossCashSurplus',
    label: 'Gross Cash Surplus',
    description: 'Monthly take-home income minus monthly living expenses.',
    unit: 'USD',
    unitPrefix: '$',
    unitSuffix: '',
    format: (v: number) => `${v < 0 ? '-' : ''}$${Math.abs(Math.round(v)).toLocaleString()}`,
    higherIsBetter: true,
  },
  savingsAllocated: {
    id: 'savingsAllocated',
    label: 'Cash Savings Allocated',
    description: 'Monthly cash allocated to liquid emergency savings.',
    unit: 'USD',
    unitPrefix: '$',
    unitSuffix: '',
    format: (v: number) => `$${Math.round(v).toLocaleString()}`,
    higherIsBetter: true,
  },
  monthlyInvestmentGains: {
    id: 'monthlyInvestmentGains',
    label: 'Monthly Investment Gains',
    description: 'Estimated investment return earned over the monthly period.',
    unit: 'USD',
    unitPrefix: '$',
    unitSuffix: '',
    format: (v: number) => `$${Math.round(v).toLocaleString()}`,
    higherIsBetter: true,
  },
  investmentBalance: {
    id: 'investmentBalance',
    label: 'Investment Balance',
    description: 'Total invested market portfolio balance including new monthly yield.',
    unit: 'USD',
    unitPrefix: '$',
    unitSuffix: '',
    format: (v: number) => `$${Math.round(v).toLocaleString()}`,
    higherIsBetter: true,
  },
  cashRunwayMonths: {
    id: 'cashRunwayMonths',
    label: 'Emergency Cash Runway',
    description: 'Number of months ending cash reserves could sustain current living expenses with zero income.',
    unit: 'mo',
    unitPrefix: '',
    unitSuffix: ' mo',
    format: (v: number) => `${Number(v ?? 0).toFixed(1)} mo`,
    higherIsBetter: true,
  },
};

export const PERSONAL_FINANCE_GRAPH_NODES: GraphNodeDefinition[] = [
  // 1. Input Nodes
  {
    id: 'startingCash',
    label: 'Starting Cash',
    kind: 'input',
    category: 'Finance',
    description: 'Initial liquid cash balance on hand.',
    unit: 'USD',
    unitPrefix: '$',
    defaultValue: 10000,
    dependencies: [],
    format: (v) => `$${Math.round(v).toLocaleString()}`,
  },
  {
    id: 'monthlyIncome',
    label: 'Monthly Income',
    kind: 'input',
    category: 'Commercial',
    description: 'Net monthly take-home salary and revenue.',
    unit: 'USD',
    unitPrefix: '$',
    defaultValue: 6000,
    dependencies: [],
    format: (v) => `$${Math.round(v).toLocaleString()}`,
  },
  {
    id: 'monthlyExpenses',
    label: 'Monthly Expenses',
    kind: 'input',
    category: 'Operations',
    description: 'Fixed and variable living expenses.',
    unit: 'USD',
    unitPrefix: '$',
    defaultValue: 3800,
    dependencies: [],
    format: (v) => `$${Math.round(v).toLocaleString()}`,
  },
  {
    id: 'savingsRatePercent',
    label: 'Savings Rate',
    kind: 'input',
    category: 'Finance',
    description: 'Target percent of surplus directed to liquid emergency reserves.',
    unit: '%',
    defaultValue: 20,
    dependencies: [],
    format: (v) => `${Number(v ?? 0).toFixed(0)}%`,
  },
  {
    id: 'investmentContributions',
    label: 'Monthly Investment',
    kind: 'input',
    category: 'Finance',
    description: 'Discretionary monthly contribution to market investments.',
    unit: 'USD',
    unitPrefix: '$',
    defaultValue: 1000,
    dependencies: [],
    format: (v) => `$${Math.round(v).toLocaleString()}`,
  },
  {
    id: 'expectedAnnualReturnPercent',
    label: 'Annual Return',
    kind: 'input',
    category: 'Finance',
    description: 'Expected annualized investment market compound yield.',
    unit: '%',
    defaultValue: 7.0,
    dependencies: [],
    format: (v) => `${Number(v ?? 0).toFixed(1)}%`,
  },

  // 2. Intermediate Nodes
  {
    id: 'grossCashSurplus',
    label: 'Gross Cash Surplus',
    kind: 'intermediate',
    category: 'Finance',
    description: 'Net monthly earnings minus living expenses.',
    unit: 'USD',
    dependencies: ['monthlyIncome', 'monthlyExpenses'],
    calculate: (deps) => deps.monthlyIncome - deps.monthlyExpenses,
    format: (v) => `${v < 0 ? '-' : ''}$${Math.abs(Math.round(v)).toLocaleString()}`,
  },
  {
    id: 'savingsAllocated',
    label: 'Savings Allocated',
    kind: 'intermediate',
    category: 'Finance',
    description: 'Cash directed into savings reserves from positive surplus.',
    unit: 'USD',
    dependencies: ['grossCashSurplus', 'savingsRatePercent'],
    calculate: (deps) => {
      if (deps.grossCashSurplus <= 0) return 0;
      return Math.round(deps.grossCashSurplus * (deps.savingsRatePercent / 100) * 100) / 100;
    },
    format: (v) => `$${Math.round(v).toLocaleString()}`,
  },
  {
    id: 'monthlyNetCashFlow',
    label: 'Net Cash Flow',
    kind: 'output',
    category: 'Finance',
    description: 'Monthly cash surplus after emergency savings and investment contributions.',
    unit: 'USD',
    dependencies: ['grossCashSurplus', 'savingsAllocated', 'investmentContributions'],
    calculate: (deps) => {
      return Math.round((deps.grossCashSurplus - deps.savingsAllocated - deps.investmentContributions) * 100) / 100;
    },
    format: (v) => `${v < 0 ? '-' : ''}$${Math.abs(Math.round(v)).toLocaleString()}`,
  },
  {
    id: 'endingCashBalance',
    label: 'Ending Cash Balance',
    kind: 'output',
    category: 'Finance',
    description: 'Liquid cash reserves remaining at the end of the period.',
    unit: 'USD',
    dependencies: ['startingCash', 'monthlyNetCashFlow', 'savingsAllocated'],
    calculate: (deps) => {
      return Math.max(0, Math.round((deps.startingCash + deps.monthlyNetCashFlow + deps.savingsAllocated) * 100) / 100);
    },
    format: (v) => `$${Math.round(v).toLocaleString()}`,
  },
  {
    id: 'monthlyInvestmentGains',
    label: 'Investment Gains',
    kind: 'intermediate',
    category: 'Finance',
    description: 'Estimated investment growth earned during the monthly period.',
    unit: 'USD',
    dependencies: ['investmentContributions', 'expectedAnnualReturnPercent'],
    calculate: (deps) => {
      const monthlyRate = deps.expectedAnnualReturnPercent / 100 / 12;
      return Math.round(deps.investmentContributions * monthlyRate * 100) / 100;
    },
    format: (v) => `$${Math.round(v).toLocaleString()}`,
  },
  {
    id: 'investmentBalance',
    label: 'Investment Balance',
    kind: 'output',
    category: 'Finance',
    description: 'Period investment portfolio total including monthly additions and yield.',
    unit: 'USD',
    dependencies: ['investmentContributions', 'monthlyInvestmentGains'],
    calculate: (deps) => {
      return Math.round((deps.investmentContributions + deps.monthlyInvestmentGains) * 100) / 100;
    },
    format: (v) => `$${Math.round(v).toLocaleString()}`,
  },
  {
    id: 'totalNetWorth',
    label: 'Total Net Worth',
    kind: 'output',
    category: 'Finance',
    description: 'Combined ending cash reserves and market investment balance.',
    unit: 'USD',
    dependencies: ['endingCashBalance', 'investmentBalance'],
    calculate: (deps) => {
      return Math.round((deps.endingCashBalance + deps.investmentBalance) * 100) / 100;
    },
    format: (v) => `$${Math.round(v).toLocaleString()}`,
  },
  {
    id: 'savingsRatioPercent',
    label: 'Total Savings Ratio',
    kind: 'output',
    category: 'Finance',
    description: 'Proportion of monthly income devoted to savings and investments combined.',
    unit: '%',
    dependencies: ['savingsAllocated', 'investmentContributions', 'monthlyIncome'],
    calculate: (deps) => {
      if (deps.monthlyIncome <= 0) return 0;
      const totalSaved = deps.savingsAllocated + deps.investmentContributions;
      return Math.min(100, Math.round(((totalSaved / deps.monthlyIncome) * 100) * 10) / 10);
    },
    format: (v) => `${Number(v ?? 0).toFixed(1)}%`,
  },
  {
    id: 'cashRunwayMonths',
    label: 'Cash Runway',
    kind: 'output',
    category: 'Finance',
    description: 'Months of living expenses covered by liquid ending cash reserves.',
    unit: 'months',
    dependencies: ['endingCashBalance', 'monthlyExpenses'],
    calculate: (deps) => {
      if (deps.monthlyExpenses <= 0) return 999;
      return Math.round((deps.endingCashBalance / deps.monthlyExpenses) * 10) / 10;
    },
    format: (v) => `${Number(v ?? 0).toFixed(1)} mo`,
  },
];

export const personalFinanceGraph = new DependencyGraph(PERSONAL_FINANCE_GRAPH_NODES);

export function validatePersonalFinanceInputs(inputs: Partial<PersonalFinanceInputs>): PersonalFinanceInputs {
  const fields: Array<keyof PersonalFinanceInputs> = [
    'startingCash',
    'monthlyIncome',
    'monthlyExpenses',
    'savingsRatePercent',
    'investmentContributions',
    'expectedAnnualReturnPercent',
  ];

  for (const field of fields) {
    if (inputs[field] === undefined || inputs[field] === null) {
      throw new Error(`Missing required personal finance variable: "${field}"`);
    }
    const val = inputs[field] as number;
    if (typeof val !== 'number' || Number.isNaN(val) || !Number.isFinite(val)) {
      throw new Error(`Personal finance variable "${field}" must be a finite number`);
    }
  }

  const startingCash = Math.max(0, Math.min(200000, Number(inputs.startingCash)));
  const monthlyIncome = Math.max(0, Math.min(50000, Number(inputs.monthlyIncome)));
  const monthlyExpenses = Math.max(0, Math.min(40000, Number(inputs.monthlyExpenses)));
  const savingsRatePercent = Math.max(0, Math.min(100, Number(inputs.savingsRatePercent)));
  const investmentContributions = Math.max(0, Math.min(25000, Number(inputs.investmentContributions)));
  const expectedAnnualReturnPercent = Math.max(0, Math.min(30, Number(inputs.expectedAnnualReturnPercent)));

  return {
    startingCash,
    monthlyIncome,
    monthlyExpenses,
    savingsRatePercent,
    investmentContributions,
    expectedAnnualReturnPercent,
  };
}

export function calculatePersonalFinance(rawInputs: PersonalFinanceInputs): PersonalFinanceOutputs {
  const inputs = validatePersonalFinanceInputs(rawInputs);

  const grossCashSurplus = inputs.monthlyIncome - inputs.monthlyExpenses;
  const savingsAllocated = grossCashSurplus > 0
    ? Math.round(grossCashSurplus * (inputs.savingsRatePercent / 100) * 100) / 100
    : 0;

  const monthlyNetCashFlow = Math.round((grossCashSurplus - savingsAllocated - inputs.investmentContributions) * 100) / 100;
  const endingCashBalance = Math.max(0, Math.round((inputs.startingCash + monthlyNetCashFlow + savingsAllocated) * 100) / 100);

  const monthlyReturnRate = inputs.expectedAnnualReturnPercent / 100 / 12;
  const monthlyInvestmentGains = Math.round(inputs.investmentContributions * monthlyReturnRate * 100) / 100;
  const investmentBalance = Math.round((inputs.investmentContributions + monthlyInvestmentGains) * 100) / 100;

  const totalNetWorth = Math.round((endingCashBalance + investmentBalance) * 100) / 100;
  const totalSaved = savingsAllocated + inputs.investmentContributions;
  const savingsRatioPercent = inputs.monthlyIncome > 0
    ? Math.min(100, Math.round(((totalSaved / inputs.monthlyIncome) * 100) * 10) / 10)
    : 0;

  const cashRunwayMonths = inputs.monthlyExpenses > 0
    ? Math.round((endingCashBalance / inputs.monthlyExpenses) * 10) / 10
    : 999;

  const calculationProof: string[] = [
    `1. Gross Cash Surplus = Monthly Income ($${inputs.monthlyIncome.toLocaleString()}) - Monthly Expenses ($${inputs.monthlyExpenses.toLocaleString()}) = $${grossCashSurplus.toLocaleString()}`,
    `2. Emergency Savings Allocated = $${grossCashSurplus.toLocaleString()} × ${inputs.savingsRatePercent}% = $${savingsAllocated.toLocaleString()}`,
    `3. Monthly Net Cash Flow = Surplus ($${grossCashSurplus.toLocaleString()}) - Savings ($${savingsAllocated.toLocaleString()}) - Investment ($${inputs.investmentContributions.toLocaleString()}) = $${monthlyNetCashFlow.toLocaleString()}`,
    `4. Ending Cash Balance = Starting Cash ($${inputs.startingCash.toLocaleString()}) + Net Cash ($${monthlyNetCashFlow.toLocaleString()}) + Savings ($${savingsAllocated.toLocaleString()}) = $${endingCashBalance.toLocaleString()}`,
    `5. Monthly Investment Yield = Monthly Contrib ($${inputs.investmentContributions.toLocaleString()}) × (${inputs.expectedAnnualReturnPercent}% / 12) = $${monthlyInvestmentGains.toLocaleString()}`,
    `6. Investment Balance = $${investmentBalance.toLocaleString()}`,
    `7. Total Net Worth = Cash ($${endingCashBalance.toLocaleString()}) + Investment ($${investmentBalance.toLocaleString()}) = $${totalNetWorth.toLocaleString()}`,
    `8. Total Savings Ratio = ($${totalSaved.toLocaleString()} / $${inputs.monthlyIncome.toLocaleString()}) = ${savingsRatioPercent.toFixed(1)}%`,
    `9. Cash Runway = $${endingCashBalance.toLocaleString()} / $${inputs.monthlyExpenses.toLocaleString()}/mo = ${cashRunwayMonths.toFixed(1)} months`,
  ];

  return {
    grossCashSurplus,
    savingsAllocated,
    monthlyNetCashFlow,
    endingCashBalance,
    monthlyInvestmentGains,
    investmentBalance,
    totalNetWorth,
    savingsRatioPercent,
    cashRunwayMonths,
    calculationProof,
  };
}

export function computePersonalFinanceDiff(
  current: Record<string, any>,
  baseline: Record<string, any>
): Record<string, OutputDiff> {
  const result: Record<string, OutputDiff> = {};
  for (const key of Object.keys(PERSONAL_FINANCE_OUTPUTS_META)) {
    const curVal = Number(current[key] ?? 0);
    const baseVal = Number(baseline[key] ?? 0);
    const delta = Math.round((curVal - baseVal) * 100) / 100;
    let deltaPercent: number | null = null;
    if (baseVal !== 0) {
      deltaPercent = Math.round(((delta / Math.abs(baseVal)) * 100) * 10) / 10;
    }
    const direction: 'increased' | 'decreased' | 'unchanged' =
      delta > 0.001 ? 'increased' : delta < -0.001 ? 'decreased' : 'unchanged';
    const higherIsBetter = PERSONAL_FINANCE_OUTPUTS_META[key]?.higherIsBetter ?? true;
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

export const PERSONAL_FINANCE_PRESETS: PresetScenario[] = [
  {
    id: 'balanced_wealth',
    title: 'Balanced Wealth Accumulator',
    name: 'Balanced Wealth Accumulator',
    summary: 'Steady 20% emergency savings with $1,000/mo diversified index fund contributions.',
    description: 'Steady 20% emergency savings with $1,000/mo diversified index fund contributions.',
    category: 'Balanced',
    badge: 'Baseline',
    inputs: { ...BASELINE_PERSONAL_FINANCE_INPUTS },
  },
  {
    id: 'aggressive_fire',
    title: 'Aggressive FIRE Strategy',
    name: 'Aggressive FIRE Strategy',
    summary: 'High income with lean expenses, maximizing market compounding at $3,500/mo.',
    description: 'High income with lean expenses, maximizing market compounding at $3,500/mo.',
    category: 'Growth',
    badge: 'High Yield',
    inputs: {
      startingCash: 25000,
      monthlyIncome: 8500,
      monthlyExpenses: 3000,
      savingsRatePercent: 10,
      investmentContributions: 3500,
      expectedAnnualReturnPercent: 8.5,
    },
  },
  {
    id: 'austerity_rebuild',
    title: 'Austerity & Emergency Rebuild',
    name: 'Austerity & Emergency Rebuild',
    summary: 'Prioritize building 6-month cash reserve while pausing aggressive investing.',
    description: 'Prioritize building 6-month cash reserve while pausing aggressive investing.',
    category: 'Defense',
    badge: 'Conservative',
    inputs: {
      startingCash: 3500,
      monthlyIncome: 4500,
      monthlyExpenses: 3200,
      savingsRatePercent: 70,
      investmentContributions: 150,
      expectedAnnualReturnPercent: 5.0,
    },
  },
  {
    id: 'lifestyle_creep',
    title: 'High Income, High Burn',
    name: 'High Income, High Burn',
    summary: 'Substantial earnings eroded by heavy expenses, resulting in slim runway.',
    description: 'Substantial earnings eroded by heavy expenses, resulting in slim runway.',
    category: 'Stress Test',
    badge: 'High Risk',
    inputs: {
      startingCash: 12000,
      monthlyIncome: 14000,
      monthlyExpenses: 12500,
      savingsRatePercent: 10,
      investmentContributions: 800,
      expectedAnnualReturnPercent: 7.0,
    },
  },
];

export function generatePersonalFinanceInsights(
  _inputs: Record<string, number>,
  outputs: Record<string, any>,
  _baselineInputs: Record<string, number>,
  _baselineOutputs: Record<string, any>
): AnalyticalInsight[] {
  const insights: AnalyticalInsight[] = [];

  // 1. Cash runway warning
  const runway = Number(outputs.cashRunwayMonths ?? 0);
  if (runway < 3) {
    insights.push({
      id: 'pf_runway_critical',
      type: 'bottleneck',
      category: 'Finance',
      severity: 'critical',
      title: 'Critical Emergency Runway (< 3 Months)',
      description: `Current liquid cash ($${Math.round(outputs.endingCashBalance).toLocaleString()}) covers only ${runway.toFixed(1)} months of expenses. Recommended standard is at least 3-6 months.`,
      recommendation: 'Increase emergency savings rate or temporarily trim discretionary spending.',
      impactedMetrics: ['cashRunwayMonths', 'endingCashBalance'],
    });
  } else if (runway >= 6) {
    insights.push({
      id: 'pf_runway_healthy',
      type: 'achievement',
      category: 'Finance',
      severity: 'positive',
      title: 'Strong Emergency Cushion',
      description: `With ${runway.toFixed(1)} months of living expense coverage, emergency liquidity is thoroughly secure.`,
      recommendation: 'Consider channeling surplus above 6 months directly into higher-yielding growth assets.',
      impactedMetrics: ['cashRunwayMonths'],
    });
  }

  // 2. Net cash flow deficit
  const netCashFlow = Number(outputs.monthlyNetCashFlow ?? 0);
  if (netCashFlow < 0) {
    insights.push({
      id: 'pf_cash_deficit',
      type: 'bottleneck',
      category: 'Finance',
      severity: 'warning',
      title: 'Monthly Cash Flow Deficit',
      description: `Living expenses plus investments exceed income by $${Math.abs(Math.round(netCashFlow)).toLocaleString()}/month, drawing down liquid reserves.`,
      recommendation: 'Reduce discretionary investments or scale back monthly expenditures to restore positive cash flow.',
      impactedMetrics: ['monthlyNetCashFlow', 'endingCashBalance'],
    });
  }

  // 3. High savings rate achievement
  const savingsRatio = Number(outputs.savingsRatioPercent ?? 0);
  if (savingsRatio >= 35) {
    insights.push({
      id: 'pf_high_savings_rate',
      type: 'achievement',
      category: 'Finance',
      severity: 'positive',
      title: 'Elite Savings Velocity (>35%)',
      description: `Allocating ${savingsRatio.toFixed(1)}% of gross monthly income towards savings and investments accelerates financial independence.`,
      recommendation: 'Maintain systematic investment schedule into low-cost market index funds.',
      impactedMetrics: ['savingsRatioPercent', 'totalNetWorth'],
    });
  }

  return insights;
}

export function runPersonalFinanceTimeSimulation(config: SimulationRunConfig): TimeSimulationResult {
  const duration = config.duration ?? 12;
  const inputs = (config.initialInputs as any) || BASELINE_PERSONAL_FINANCE_INPUTS;

  let currentCash = inputs.startingCash ?? 10000;
  let currentPortfolio = 0;
  const periods: PeriodState[] = [];

  let totalIncome = 0;
  let totalExpenses = 0;
  let totalGains = 0;

  for (let t = 0; t < duration; t++) {
    const periodLabel = `Month ${t + 1}`;
    const monthlyIncome = inputs.monthlyIncome ?? 6000;
    const monthlyExpenses = inputs.monthlyExpenses ?? 3800;
    const savingsRate = inputs.savingsRatePercent ?? 20;
    const investmentContrib = inputs.investmentContributions ?? 1000;
    const annualReturn = inputs.expectedAnnualReturnPercent ?? 7.0;

    const surplus = monthlyIncome - monthlyExpenses;
    const savings = surplus > 0 ? surplus * (savingsRate / 100) : 0;
    const netCash = surplus - savings - investmentContrib;

    // Portfolio compounding: prior portfolio yield + new contribution
    const monthlyYieldRate = annualReturn / 100 / 12;
    const portfolioYield = currentPortfolio * monthlyYieldRate;
    currentPortfolio = currentPortfolio + portfolioYield + investmentContrib;

    // Cash accumulation
    currentCash = Math.max(0, currentCash + netCash + savings);

    totalIncome += monthlyIncome;
    totalExpenses += monthlyExpenses;
    totalGains += portfolioYield;

    const netWorth = currentCash + currentPortfolio;
    const runway = monthlyExpenses > 0 ? currentCash / monthlyExpenses : 999;

    const events: PeriodEvent[] = [];
    if (runway < 3) {
      events.push({
        type: 'loss',
        title: 'Low Cash Cushion',
        description: `Runway dropped to ${runway.toFixed(1)} months`,
        severity: 'warning',
      });
    }

    periods.push({
      periodIndex: t,
      periodLabel,
      inputs: inputs as any,
      startingInventory: currentCash,
      productionQuantity: investmentContrib,
      totalAvailableSupply: currentCash + currentPortfolio,
      customerDemand: monthlyExpenses,
      unitsSold: monthlyIncome,
      remainingInventory: currentCash,
      unmetDemand: netCash < 0 ? Math.abs(netCash) : 0,
      capacityUtilizationPercent: Math.min(100, Math.round(((monthlyExpenses / monthlyIncome) * 100) * 10) / 10),
      periodRevenue: monthlyIncome,
      periodProductionCost: monthlyExpenses,
      periodHoldingCost: 0,
      periodTotalCost: monthlyExpenses,
      periodProfit: netCash,
      periodProfitMarginPercent: Math.round(((surplus / monthlyIncome) * 100) * 10) / 10,
      periodMarginPercent: Math.round(((surplus / monthlyIncome) * 100) * 10) / 10,
      cumulativeRevenue: totalIncome,
      cumulativeCost: totalExpenses,
      cumulativeTotalCost: totalExpenses,
      cumulativeProfit: netWorth,
      cumulativeUnitsSold: currentPortfolio,
      cumulativeUnmetDemand: 0,
      events,
      isStockout: runway < 2,
      isBottleneck: netCash < 0,
    });
  }

  const summary: TimeSimulationSummary = {
    totalPeriods: duration,
    timeStep: 'month',
    totalRevenue: totalIncome,
    totalCost: totalExpenses,
    totalProfit: currentCash + currentPortfolio,
    overallMarginPercent: Math.round((((totalIncome - totalExpenses) / totalIncome) * 100) * 10) / 10,
    totalUnitsSold: Math.round(currentPortfolio),
    totalUnmetDemand: 0,
    endingInventory: Math.round(currentCash),
    peakProfitPeriod: duration - 1,
    lowestProfitPeriod: 0,
    stockoutPeriodsCount: periods.filter((p) => p.isStockout).length,
    bottleneckPeriodsCount: periods.filter((p) => p.isBottleneck).length,
    averageUtilizationPercent: Math.round(periods.reduce((a, b) => a + b.capacityUtilizationPercent, 0) / duration),
    profitablePeriodsCount: periods.filter((p) => p.periodProfit >= 0).length,
  };

  return {
    config,
    periods,
    summary,
  };
}

export const personalFinanceDomain: DomainDefinition = {
  id: 'personal_finance',
  name: 'Personal Finance & Wealth',
  shortName: 'Personal Finance',
  tagline: 'Cash flow balance, savings reserves, investment compounding & net worth',
  description: 'Model household income, living expenses, emergency runway, systematic investing, and long-term asset growth.',
  category: 'Finance',
  icon: 'wallet',
  accentColor: '#10b981',
  inputsMeta: PERSONAL_FINANCE_INPUTS_META as any,
  outputsMeta: PERSONAL_FINANCE_OUTPUTS_META,
  baselineInputs: { ...BASELINE_PERSONAL_FINANCE_INPUTS },
  presets: PERSONAL_FINANCE_PRESETS,
  graph: personalFinanceGraph,
  graphNodes: PERSONAL_FINANCE_GRAPH_NODES,
  heroMetricId: 'totalNetWorth',
  secondaryMetricIds: ['monthlyNetCashFlow', 'endingCashBalance', 'savingsRatioPercent'],
  calculate: (inputs) => calculatePersonalFinance(inputs as unknown as PersonalFinanceInputs),
  validateInputs: (inputs) => validatePersonalFinanceInputs(inputs as unknown as Partial<PersonalFinanceInputs>) as any,
  computeDiff: (curr, base) => computePersonalFinanceDiff(curr, base),
  generateInsights: (inp, out, baseInp, baseOut) =>
    generatePersonalFinanceInsights(inp, out, baseInp, baseOut),
  timeSimulation: {
    defaultTimeStep: 'month',
    supportedTimeSteps: ['month'],
    defaultDuration: 12,
    presets: [
      {
        id: 'pf_12m_growth',
        title: '1-Year Wealth Accumulation',
        subtitle: '12-Month Horizon',
        description: 'Observe monthly net worth expansion across a 12-month timeline.',
        badge: '12 Months',
        config: {
          duration: 12,
          timeStep: 'month',
          initialInputs: { ...BASELINE_PERSONAL_FINANCE_INPUTS } as any,
          demandGrowthRatePercent: 0,
        },
      },
      {
        id: 'pf_36m_compounding',
        title: '3-Year Compound Growth',
        subtitle: '36-Month Horizon',
        description: 'Track exponential compounding of market portfolio additions over 3 years.',
        badge: '36 Months',
        config: {
          duration: 36,
          timeStep: 'month',
          initialInputs: { ...BASELINE_PERSONAL_FINANCE_INPUTS } as any,
          demandGrowthRatePercent: 0,
        },
      },
    ],
    runSimulation: (config) => runPersonalFinanceTimeSimulation(config),
  },
};
