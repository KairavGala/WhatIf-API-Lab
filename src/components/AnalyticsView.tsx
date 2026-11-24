import React, { useState, useMemo } from 'react';
import type { BusinessSupplyInputs, BusinessSupplyOutputs } from '../engine/types.js';
import { BASELINE_BUSINESS_SUPPLY_INPUTS } from '../engine/businessSupply.js';
import {
  generateImpactAnalysis,
  generateAnalyticalInsights,
} from '../engine/analytics/index.js';
import { ComparisonBarChart } from './charts/ComparisonBarChart.js';
import { BreakdownChart } from './charts/BreakdownChart.js';
import { ImpactAnalysisPanel } from './analytics/ImpactAnalysisPanel.js';
import { SensitivityAnalysisPanel } from './analytics/SensitivityAnalysisPanel.js';
import { InsightsPanel } from './analytics/InsightsPanel.js';

interface AnalyticsViewProps {
  inputs: BusinessSupplyInputs;
  outputs: BusinessSupplyOutputs;
  baselineOutputs: BusinessSupplyOutputs;
  onSelectNode?: (nodeId: string | null) => void;
  onSwitchToSimulation?: () => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  inputs,
  outputs,
  baselineOutputs,
  onSelectNode,
  onSwitchToSimulation,
}) => {
  const [activeTab, setActiveTab] = useState<'charts' | 'impact' | 'sensitivity'>('charts');

  // Compute impact analysis report deterministically
  const impactReport = useMemo(() => {
    return generateImpactAnalysis(
      inputs,
      BASELINE_BUSINESS_SUPPLY_INPUTS,
      outputs,
      baselineOutputs
    );
  }, [inputs, outputs, baselineOutputs]);

  // Compute verified analytical insights
  const insights = useMemo(() => {
    return generateAnalyticalInsights(
      inputs,
      outputs,
      BASELINE_BUSINESS_SUPPLY_INPUTS,
      baselineOutputs
    );
  }, [inputs, outputs, baselineOutputs]);

  return (
    <div className="analytics-view-container">
      {/* Analytics Sub-Header & Navigation Tabs */}
      <div className="analytics-view-header">
        <div className="analytics-header-titles">
          <h2 className="analytics-page-title">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="20" x2="18" y2="10" />
              <line x1="12" y1="20" x2="12" y2="4" />
              <line x1="6" y1="20" x2="6" y2="14" />
            </svg>
            Advanced Visualisation &amp; Simulation Analytics
          </h2>
          <p className="analytics-page-subtitle">
            Deterministic charts, impact attribution, sensitivity sweeps, and diagnostic observations.
          </p>
        </div>

        <div className="analytics-tabs-group">
          <button
            className={`analytics-tab-btn ${activeTab === 'charts' ? 'active' : ''}`}
            onClick={() => setActiveTab('charts')}
          >
            📊 Financial &amp; Volume Charts
          </button>
          <button
            className={`analytics-tab-btn ${activeTab === 'impact' ? 'active' : ''}`}
            onClick={() => setActiveTab('impact')}
          >
            🎯 Impact &amp; Attribution ({impactReport.changedInputs.length})
          </button>
          <button
            className={`analytics-tab-btn ${activeTab === 'sensitivity' ? 'active' : ''}`}
            onClick={() => setActiveTab('sensitivity')}
          >
            📈 Sensitivity Sweeps
          </button>
        </div>
      </div>

      {/* Tab 1: Financial & Volume Charts */}
      {activeTab === 'charts' && (
        <div className="analytics-tab-content">
          <div className="charts-split-grid">
            <ComparisonBarChart
              currentOutputs={outputs}
              baselineOutputs={baselineOutputs}
            />
            <BreakdownChart
              inputs={inputs}
              outputs={outputs}
            />
          </div>

          <InsightsPanel
            insights={insights}
            onSelectNode={(nodeId) => {
              onSelectNode?.(nodeId);
              onSwitchToSimulation?.();
            }}
          />
        </div>
      )}

      {/* Tab 2: Impact Analysis & Upstream Attribution */}
      {activeTab === 'impact' && (
        <div className="analytics-tab-content">
          <ImpactAnalysisPanel
            report={impactReport}
            onSelectNode={(nodeId) => {
              onSelectNode?.(nodeId);
              onSwitchToSimulation?.();
            }}
          />

          <InsightsPanel
            insights={insights}
            onSelectNode={(nodeId) => {
              onSelectNode?.(nodeId);
              onSwitchToSimulation?.();
            }}
          />
        </div>
      )}

      {/* Tab 3: Sensitivity Analysis */}
      {activeTab === 'sensitivity' && (
        <div className="analytics-tab-content">
          <SensitivityAnalysisPanel inputs={inputs} />
        </div>
      )}
    </div>
  );
};
