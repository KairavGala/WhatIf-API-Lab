import React, { useState, useMemo } from 'react';
import type { BusinessSupplyInputs } from '../../engine/types.js';
import { INPUT_VARIABLES_META } from '../../engine/businessSupply.js';
import { calculateSensitivity } from '../../engine/analytics/sensitivity.js';
import { SensitivityLineChart } from '../charts/SensitivityLineChart.js';

interface SensitivityAnalysisPanelProps {
  inputs: BusinessSupplyInputs;
}

export const SensitivityAnalysisPanel: React.FC<SensitivityAnalysisPanelProps> = ({ inputs }) => {
  const [targetVariable, setTargetVariable] = useState<keyof BusinessSupplyInputs>('productPrice');
  const [selectedMetric, setSelectedMetric] = useState<'profit' | 'revenue' | 'unitsSold'>('profit');

  const variableOptions = Object.values(INPUT_VARIABLES_META);

  // Pure deterministic sweep without mutating active inputs
  const sensitivityResult = useMemo(() => {
    return calculateSensitivity(inputs, targetVariable, 11);
  }, [inputs, targetVariable]);

  const activeProfit = useMemo(() => {
    const cur = sensitivityResult.points.find((p) => p.isCurrent);
    return cur ? cur.outputs.profit : 0;
  }, [sensitivityResult]);

  return (
    <div className="sensitivity-panel">
      {/* Control Bar */}
      <div className="sensitivity-control-bar">
        <div className="control-left">
          <label htmlFor="sensitivity-var-select" className="control-label">
            Sweep Target Input Variable:
          </label>
          <select
            id="sensitivity-var-select"
            className="sensitivity-select"
            value={targetVariable}
            onChange={(e) => setTargetVariable(e.target.value as keyof BusinessSupplyInputs)}
          >
            {variableOptions.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label} ({opt.format((inputs as unknown as Record<string, number>)[opt.id])} active &bull; range {opt.min}&ndash;{opt.max})
              </option>
            ))}
          </select>
        </div>

        <div className="hypothetical-badge">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="16" x2="12" y2="12" />
            <line x1="12" y1="8" x2="12.01" y2="8" />
          </svg>
          Hypothetical Sweep &bull; Active Simulation Unmodified
        </div>
      </div>

      {/* Interactive Line Chart */}
      <SensitivityLineChart
        sensitivity={sensitivityResult}
        selectedMetric={selectedMetric}
        onChangeMetric={setSelectedMetric}
      />

      {/* Sensitivity Table */}
      <div className="sensitivity-table-card">
        <div className="table-header-row">
          <h4 className="table-card-title">
            <span>Discrete Sensitivity Matrix ({sensitivityResult.points.length} points)</span>
          </h4>
          <span className="table-subtitle">
            Values computed across {sensitivityResult.targetLabel} ({sensitivityResult.min} to {sensitivityResult.max})
          </span>
        </div>

        <div className="table-wrapper">
          <table className="analytics-table">
            <thead>
              <tr>
                <th>{sensitivityResult.targetLabel}</th>
                <th>Units Sold</th>
                <th>Gross Revenue</th>
                <th>Total Cost</th>
                <th>Net Profit</th>
                <th>Profit Margin</th>
                <th>Util %</th>
                <th>Profit Delta vs Active</th>
              </tr>
            </thead>
            <tbody>
              {sensitivityResult.points.map((pt, idx) => {
                const profitDelta = pt.outputs.profit - activeProfit;
                const isCurrent = pt.isCurrent;
                const isBaseline = pt.isBaseline;

                let rowClass = '';
                if (isCurrent) rowClass = 'row-active-point';
                else if (isBaseline) rowClass = 'row-baseline-point';

                return (
                  <tr key={idx} className={rowClass}>
                    <td className="font-bold">
                      {sensitivityResult.targetVariable.includes('Price') || sensitivityResult.targetVariable.includes('Cost')
                        ? `$${pt.inputValue.toFixed(2)}`
                        : `${pt.inputValue.toLocaleString()} u`}
                      {isCurrent && <span className="table-tag-active">Active</span>}
                      {isBaseline && !isCurrent && <span className="table-tag-base">Base</span>}
                    </td>
                    <td>{Number(pt.outputs?.unitsSold ?? 0).toLocaleString()} u</td>
                    <td className="text-accent">${Math.round(pt.outputs?.revenue ?? 0).toLocaleString()}</td>
                    <td className="text-danger">${Math.round(pt.outputs?.totalCost ?? 0).toLocaleString()}</td>
                    <td className={`font-bold ${(pt.outputs?.profit ?? 0) >= 0 ? 'text-success' : 'text-danger'}`}>
                      ${Math.round(pt.outputs?.profit ?? 0).toLocaleString()}
                    </td>
                    <td>{Number(pt.outputs?.profitMarginPercent ?? 0).toFixed(1)}%</td>
                    <td>{Number(pt.outputs?.capacityUtilizationPercent ?? 0).toFixed(1)}%</td>
                    <td>
                      <span className={`delta-chip ${profitDelta > 0 ? 'chip-pos' : profitDelta < 0 ? 'chip-neg' : 'chip-neutral'}`}>
                        {profitDelta > 0 ? '+' : ''}${Math.round(profitDelta).toLocaleString()}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
