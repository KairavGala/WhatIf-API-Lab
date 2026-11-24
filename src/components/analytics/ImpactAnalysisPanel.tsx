import React from 'react';
import type { ImpactAnalysisReport } from '../../engine/analytics/types.js';
import { InputOutputImpactChart } from '../charts/InputOutputImpactChart.js';

interface ImpactAnalysisPanelProps {
  report: ImpactAnalysisReport;
  onSelectNode?: (nodeId: string | null) => void;
}

export const ImpactAnalysisPanel: React.FC<ImpactAnalysisPanelProps> = ({
  report,
  onSelectNode,
}) => {
  const isModified = report.changedInputs.length > 0;

  return (
    <div className="impact-analysis-panel">
      {/* Top Impact KPI Cards */}
      <div className="impact-kpi-grid">
        <div className="impact-kpi-card">
          <span className="impact-kpi-label">Modified Inputs</span>
          <span className="impact-kpi-val text-accent">
            {report.changedInputs.length} <span className="val-sub">/ 5</span>
          </span>
          <span className="impact-kpi-hint">{report.unaffectedInputs.length} inputs remain at baseline</span>
        </div>

        <div className="impact-kpi-card">
          <span className="impact-kpi-label">Affected Outputs</span>
          <span className="impact-kpi-val text-main">
            {report.affectedOutputs.length} <span className="val-sub">/ 11</span>
          </span>
          <span className="impact-kpi-hint">{report.unaffectedOutputs.length} metrics unaffected</span>
        </div>

        <div className="impact-kpi-card">
          <span className="impact-kpi-label">Net Profit Impact</span>
          <span
            className={`impact-kpi-val ${
              report.netProfitDelta > 0
                ? 'text-success'
                : report.netProfitDelta < 0
                ? 'text-danger'
                : 'text-neutral'
            }`}
          >
            {report.netProfitDelta > 0 ? '+' : ''}${Math.round(report.netProfitDelta).toLocaleString()}
          </span>
          <span className="impact-kpi-hint">
            {report.netProfitDeltaPercent !== null
              ? `${report.netProfitDeltaPercent > 0 ? '+' : ''}${report.netProfitDeltaPercent}% shift`
              : '0% shift'}
          </span>
        </div>

        <div className="impact-kpi-card">
          <span className="impact-kpi-label">Primary Driver</span>
          <span className="impact-kpi-val text-accent" style={{ fontSize: '1.05rem' }}>
            {report.changedInputs[0]?.label || 'None (Baseline)'}
          </span>
          <span className="impact-kpi-hint">
            {report.changedInputs[0]?.deltaPercent !== null
              ? `${report.changedInputs[0].deltaPercent > 0 ? '+' : ''}${report.changedInputs[0].deltaPercent}% adjustment`
              : 'At baseline values'}
          </span>
        </div>
      </div>

      {/* Visual Divergence Chart */}
      <InputOutputImpactChart report={report} />

      {/* Detailed Attribution Breakdown Tables */}
      <div className="impact-tables-container">
        {/* Table 1: Input Causes */}
        <div className="impact-table-card">
          <h4 className="table-card-title">
            <span>Input Variable Displacements</span>
            <span className="table-count-tag">{report.changedInputs.length} changed</span>
          </h4>

          {report.changedInputs.length === 0 ? (
            <p className="table-empty-msg">All input variables are currently at baseline values.</p>
          ) : (
            <div className="table-wrapper">
              <table className="analytics-table">
                <thead>
                  <tr>
                    <th>Variable</th>
                    <th>Baseline</th>
                    <th>Current</th>
                    <th>Delta</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {report.changedInputs.map((item) => (
                    <tr key={item.id} className="row-changed">
                      <td className="font-semibold text-main">{item.label}</td>
                      <td className="text-muted">{item.format(item.baselineValue)}</td>
                      <td className="font-bold text-accent">{item.format(item.currentValue)}</td>
                      <td>
                        <span className={`delta-chip ${item.delta > 0 ? 'chip-pos' : 'chip-neg'}`}>
                          {item.delta > 0 ? '+' : ''}{item.deltaPercent}%
                        </span>
                      </td>
                      <td>
                        <button
                          className="btn-table-action"
                          onClick={() => onSelectNode?.(item.id)}
                          title="Inspect in Dependency Graph"
                        >
                          Trace &rarr;
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Unaffected Inputs Pill List */}
          {report.unaffectedInputs.length > 0 && (
            <div className="unaffected-section">
              <span className="unaffected-title">Unaffected Inputs ({report.unaffectedInputs.length}):</span>
              <div className="unaffected-pills">
                {report.unaffectedInputs.map((item) => (
                  <span key={item.id} className="unaffected-pill" onClick={() => onSelectNode?.(item.id)}>
                    {item.label} ({item.format(item.currentValue)})
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Table 2: Output Impacts */}
        <div className="impact-table-card">
          <h4 className="table-card-title">
            <span>Output Metric Responses</span>
            <span className="table-count-tag">{report.affectedOutputs.length} affected</span>
          </h4>

          {!isModified ? (
            <p className="table-empty-msg">Outputs match baseline standard equilibrium.</p>
          ) : (
            <div className="table-wrapper">
              <table className="analytics-table">
                <thead>
                  <tr>
                    <th>Metric</th>
                    <th>Baseline</th>
                    <th>Current</th>
                    <th>Shift</th>
                    <th>Inspect Upstream</th>
                  </tr>
                </thead>
                <tbody>
                  {report.affectedOutputs.map((item) => (
                    <tr key={item.id}>
                      <td className="font-semibold text-main">{item.label}</td>
                      <td className="text-muted">{item.format(item.baselineValue)}</td>
                      <td className="font-bold">{item.format(item.currentValue)}</td>
                      <td>
                        <span
                          className={`delta-chip ${
                            item.isBeneficial === true
                              ? 'chip-beneficial'
                              : item.isBeneficial === false
                              ? 'chip-adverse'
                              : 'chip-neutral'
                          }`}
                        >
                          {item.delta > 0 ? '+' : ''}{item.deltaPercent}%
                        </span>
                      </td>
                      <td>
                        <button
                          className="btn-table-action"
                          onClick={() => onSelectNode?.(item.id)}
                          title="Select output and trace direct dependencies"
                        >
                          Upstream &larr;
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Unaffected Outputs */}
          {report.unaffectedOutputs.length > 0 && (
            <div className="unaffected-section">
              <span className="unaffected-title">Unaffected Outputs ({report.unaffectedOutputs.length}):</span>
              <div className="unaffected-pills">
                {report.unaffectedOutputs.map((item) => (
                  <span key={item.id} className="unaffected-pill" onClick={() => onSelectNode?.(item.id)}>
                    {item.label}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
