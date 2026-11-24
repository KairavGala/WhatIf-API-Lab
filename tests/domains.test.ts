import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  getAllDomains,
  getDomain,
  isValidDomainId,
  DEFAULT_DOMAIN_ID,
  businessSupplyDomain,
  personalFinanceDomain,
  saasMetricsDomain,
  cloudInfrastructureDomain,
} from '../src/engine/domains/index.js';
import {
  createScenario,
  resetScenariosStorage,
  compareScenarios,
} from '../src/engine/scenarios/index.js';
import { resolveAndValidateProposal } from '../src/engine/ai/proposalValidator.js';
import type { ScenarioProposal } from '../api/_lib/scenarioSchemas.js';

describe('WhatIf Milestone M8: Multi-Domain Simulation Platform', () => {
  beforeEach(() => {
    resetScenariosStorage();
  });

  describe('Domain Registry & Metadata Discovery', () => {
    test('registers all 4 core simulation domains', () => {
      const domains = getAllDomains();
      assert.equal(domains.length, 4);

      const ids = domains.map((d) => d.id);
      assert.ok(ids.includes('business_supply'));
      assert.ok(ids.includes('personal_finance'));
      assert.ok(ids.includes('saas_metrics'));
      assert.ok(ids.includes('cloud_infrastructure'));
    });

    test('retrieves domains by ID with fallback support', () => {
      assert.equal(getDomain('business_supply').name, 'Business & Supply Chain');
      assert.equal(getDomain('personal_finance').name, 'Personal Finance & Wealth');
      assert.equal(getDomain('saas_metrics').name, 'SaaS Subscription Economics');
      assert.equal(getDomain('cloud_infrastructure').name, 'Cloud Infrastructure & Capacity');

      // Valid domain IDs
      assert.equal(isValidDomainId('business_supply'), true);
      assert.equal(isValidDomainId('personal_finance'), true);
      assert.equal(isValidDomainId('saas_metrics'), true);
      assert.equal(isValidDomainId('cloud_infrastructure'), true);
      assert.equal(isValidDomainId('non_existent_domain'), false);
    });

    test('default domain is business_supply for backwards compatibility', () => {
      assert.equal(DEFAULT_DOMAIN_ID, 'business_supply');
      assert.equal(getDomain('non_existent_domain' as any).id, 'business_supply');
    });
  });

  describe('Domain A: Personal Finance & Cash Flow Engine', () => {
    test('calculates personal finance outputs deterministically', () => {
      const inputs = {
        startingCash: 10000,
        monthlyIncome: 6000,
        monthlyExpenses: 3800,
        savingsRatePercent: 20,
        investmentContributions: 1000,
        expectedAnnualReturnPercent: 7.0,
      };

      const outputs = personalFinanceDomain.calculate(inputs);

      // Surplus: 6000 - 3800 = 2200
      assert.equal(outputs.grossCashSurplus, 2200);
      // Savings allocated: 2200 * 20% = 440
      assert.equal(outputs.savingsAllocated, 440);
      // Net cash flow: 2200 - 440 - 1000 = 760
      assert.equal(outputs.monthlyNetCashFlow, 760);
      // Ending cash: 10000 + 760 + 440 = 11200
      assert.equal(outputs.endingCashBalance, 11200);
      // Monthly investment gains: 1000 * (7% / 12) = 5.83
      assert.equal(outputs.monthlyInvestmentGains, 5.83);
      // Investment balance: 1000 + 5.83 = 1005.83
      assert.equal(outputs.investmentBalance, 1005.83);
      // Total net worth: 11200 + 1005.83 = 12205.83
      assert.equal(outputs.totalNetWorth, 12205.83);
      // Runway: 11200 / 3800 = ~2.9 months
      assert.equal(outputs.cashRunwayMonths, 2.9);
      // Savings ratio: (440 + 1000) / 6000 = 24.0%
      assert.equal(outputs.savingsRatioPercent, 24.0);
      // Proof log is present
      assert.ok(outputs.calculationProof.length >= 8);
    });

    test('validates personal finance inputs bounds', () => {
      assert.throws(() => {
        personalFinanceDomain.validateInputs({
          startingCash: -500,
        } as any);
      }, /Missing required personal finance variable/);

      const clamped = personalFinanceDomain.validateInputs({
        startingCash: 300000, // exceeds max 200000
        monthlyIncome: 6000,
        monthlyExpenses: 3800,
        savingsRatePercent: 20,
        investmentContributions: 1000,
        expectedAnnualReturnPercent: 7.0,
      });
      assert.equal(clamped.startingCash, 200000);
    });

    test('executes multi-period personal finance time simulation', () => {
      const result = personalFinanceDomain.timeSimulation.runSimulation({
        duration: 12,
        timeStep: 'month',
        initialInputs: personalFinanceDomain.baselineInputs as any,
        demandGrowthRatePercent: 0,
      });

      assert.equal(result.periods.length, 12);
      assert.equal(result.summary.totalPeriods, 12);
      // Portfolio compounds over time
      const finalPeriod = result.periods[11];
      assert.ok(finalPeriod.cumulativeProfit > personalFinanceDomain.baselineInputs.startingCash);
    });
  });

  describe('Domain B: SaaS Subscription Economics Engine', () => {
    test('calculates SaaS metrics outputs deterministically', () => {
      const inputs = {
        startingCustomers: 1000,
        newCustomers: 120,
        customerChurnRatePercent: 3.0,
        arpu: 65,
        operatingExpenses: 35000,
        cac: 200,
      };

      const outputs = saasMetricsDomain.calculate(inputs);

      // Churned: 1000 * 3% = 30
      assert.equal(outputs.churnedCustomers, 30);
      // Net growth: 120 - 30 = 90
      assert.equal(outputs.netCustomerGrowth, 90);
      // Ending: 1000 + 90 = 1090
      assert.equal(outputs.endingCustomers, 1090);
      // MRR: 1090 * 65 = 70850
      assert.equal(outputs.mrr, 70850);
      // ARR: 70850 * 12 = 850200
      assert.equal(outputs.arr, 850200);
      // CAC spend: 120 * 200 = 24000
      assert.equal(outputs.cacSpending, 24000);
      // Total costs: 35000 + 24000 = 59000
      assert.equal(outputs.totalCosts, 59000);
      // Operating profit: 70850 - 59000 = 11850
      assert.equal(outputs.operatingProfit, 11850);
      // Operating margin: (11850 / 70850) * 100 = 16.7%
      assert.equal(outputs.operatingMarginPercent, 16.7);
      // LTV: 65 / 0.03 = ~2166.67
      assert.equal(outputs.ltv, 2166.67);
      // LTV:CAC: 2166.67 / 200 = ~10.8x
      assert.equal(outputs.ltvToCacRatio, 10.8);
    });

    test('handles SaaS contraction and leaky bucket detection', () => {
      const churnScenario = {
        startingCustomers: 1000,
        newCustomers: 20,
        customerChurnRatePercent: 8.0, // Churn 80 > New 20
        arpu: 50,
        operatingExpenses: 40000,
        cac: 300,
      };

      const outputs = saasMetricsDomain.calculate(churnScenario);
      assert.equal(outputs.churnedCustomers, 80);
      assert.equal(outputs.netCustomerGrowth, -60);
      assert.equal(outputs.endingCustomers, 940);

      const insights = saasMetricsDomain.generateInsights(
        churnScenario,
        outputs,
        saasMetricsDomain.baselineInputs,
        saasMetricsDomain.calculate(saasMetricsDomain.baselineInputs)
      );

      assert.ok(insights.some((i) => i.id === 'saas_net_contraction'));
      assert.ok(insights.some((i) => i.id === 'saas_churn_elevated'));
    });
  });

  describe('Domain C: Cloud Infrastructure & Capacity Engine', () => {
    test('calculates cloud infrastructure outputs deterministically', () => {
      const inputs = {
        currentCapacity: 1200,
        incomingWorkload: 900,
        resourceConsumptionPerWorkload: 1.0,
        costPerCapacityUnit: 45,
        reserveCapacityRatioPercent: 15.0,
        workloadGrowthRatePercent: 5.0,
      };

      const outputs = cloudInfrastructureDomain.calculate(inputs);

      // Effective workload: 900 * 1.05 = 945
      // Required capacity: 945 * 1.0 = 945
      assert.equal(outputs.requiredCapacity, 945);
      // Reserve: 945 * 15% = 141.8
      assert.equal(outputs.targetReserveCapacity, 141.8);
      // Total demand: 945 + 141.8 = 1086.8
      assert.equal(outputs.totalDemandCapacity, 1086.8);
      // Utilization: (945 / 1200) * 100 = 78.8%
      assert.equal(outputs.utilizationPercent, 78.8);
      // Headroom: 1200 - 945 = 255
      assert.equal(outputs.capacityHeadroom, 255);
      // Shortfall: 0
      assert.equal(outputs.capacityShortfall, 0);
      assert.equal(outputs.unservedWorkload, 0);
      // Cost: 1200 * 45 = 54000
      assert.equal(outputs.infrastructureCost, 54000);
    });

    test('detects capacity deficit and dropped requests on overload', () => {
      const overloadInputs = {
        currentCapacity: 1000,
        incomingWorkload: 1500, // Exceeds capacity
        resourceConsumptionPerWorkload: 1.0,
        costPerCapacityUnit: 50,
        reserveCapacityRatioPercent: 10.0,
        workloadGrowthRatePercent: 0,
      };

      const outputs = cloudInfrastructureDomain.calculate(overloadInputs);
      assert.equal(outputs.capacityShortfall, 500);
      assert.equal(outputs.unservedWorkload, 500);
      assert.equal(outputs.capacityHeadroom, 0);
      assert.equal(outputs.utilizationPercent, 150);

      const insights = cloudInfrastructureDomain.generateInsights(
        overloadInputs,
        outputs,
        cloudInfrastructureDomain.baselineInputs,
        cloudInfrastructureDomain.calculate(cloudInfrastructureDomain.baselineInputs)
      );

      assert.ok(insights.some((i) => i.id === 'cloud_capacity_shortfall'));
    });
  });

  describe('Domain Scenario Isolation & Multi-Scenario Comparison', () => {
    test('strictly rejects comparing scenarios from different domains', () => {
      const s1 = createScenario('Supply Base', '', businessSupplyDomain.baselineInputs, 'Strategy', '#38bdf8', 'business_supply');
      const s2 = createScenario('Finance Plan', '', personalFinanceDomain.baselineInputs, 'Finance', '#10b981', 'personal_finance');

      assert.throws(() => {
        compareScenarios([s1, s2]);
      }, /Cannot compare scenarios across different domains: "business_supply" vs "personal_finance"/);
    });

    test('successfully compares scenarios within the SaaS domain', () => {
      const s1 = createScenario('SaaS High Growth', '', saasMetricsDomain.presets[1].inputs, 'Growth', '#8b5cf6', 'saas_metrics');
      const s2 = createScenario('SaaS Enterprise', '', saasMetricsDomain.presets[3].inputs, 'Enterprise', '#06b6d4', 'saas_metrics');

      const result = compareScenarios([s1, s2]);
      assert.equal(result.targets.length, 2);
      assert.equal(result.inputRows.length, 6);
      assert.ok(result.outputRows.length >= 8);
      assert.ok(result.takeaways.length >= 1);
    });

    test('successfully compares scenarios within Cloud Infrastructure domain', () => {
      const s1 = createScenario('Cloud Baseline', '', cloudInfrastructureDomain.presets[0].inputs, 'Balanced', '#0ea5e9', 'cloud_infrastructure');
      const s2 = createScenario('Cloud Right-Sized', '', cloudInfrastructureDomain.presets[3].inputs, 'FinOps', '#10b981', 'cloud_infrastructure');

      const result = compareScenarios([s1, s2]);
      assert.equal(result.targets.length, 2);
      assert.equal(result.inputRows.length, 6);
      assert.ok(result.outputRows.length >= 8);
    });
  });

  describe('AI Multi-Domain Proposal Validation', () => {
    test('resolves personal finance variable proposals deterministically', () => {
      const proposal: ScenarioProposal = {
        targetDomain: 'static',
        summary: 'Increase monthly savings rate to 35%',
        explanation: 'Boosting emergency cash build-up',
        staticChanges: [
          {
            variable_id: 'savingsRatePercent',
            operation: 'set_absolute',
            value: 35,
          },
        ],
        assumptions: [],
        clarification_needed: false,
        clarification_question: '',
      };

      const resolution = resolveAndValidateProposal(
        proposal,
        personalFinanceDomain.baselineInputs,
        undefined,
        'personal_finance'
      );

      assert.equal(resolution.isValid, true);
      assert.equal((resolution.staticResolution?.resolvedInputs as Record<string, number>).savingsRatePercent, 35);
      assert.equal(resolution.staticResolution?.diffs[0].variableId, 'savingsRatePercent');
    });

    test('rejects variables outside the active domain model', () => {
      const invalidProposal: ScenarioProposal = {
        targetDomain: 'static',
        summary: 'Change price in personal finance domain',
        explanation: 'Invalid cross-domain variable',
        staticChanges: [
          {
            variable_id: 'productPrice', // From business_supply, invalid in personal_finance
            operation: 'set_absolute',
            value: 100,
          },
        ],
        assumptions: [],
        clarification_needed: false,
        clarification_question: '',
      };

      const resolution = resolveAndValidateProposal(
        invalidProposal,
        personalFinanceDomain.baselineInputs,
        undefined,
        'personal_finance'
      );

      assert.equal(resolution.isValid, false);
      assert.ok(resolution.validationErrors[0].includes('Unknown simulation variable: "productPrice"'));
    });
  });
});
