import React, { useMemo } from 'react';
import type { BusinessSupplyInputs, BusinessSupplyOutputs } from '../engine/types.js';
import {
  businessSupplyGraph,
  BUSINESS_SUPPLY_GRAPH_NODES,
  BASELINE_BUSINESS_SUPPLY_INPUTS,
} from '../engine/businessSupply.js';
import type { DomainDefinition } from '../engine/domains/types.js';

interface DependencyVisualizerProps {
  inputs: Record<string, number> | BusinessSupplyInputs;
  outputs: Record<string, any> | BusinessSupplyOutputs;
  domain?: DomainDefinition;
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string | null) => void;
  hoveredNodeId?: string | null;
  onHoverNode?: (nodeId: string | null) => void;
  recalculatedNodeIds?: string[];
  affectedNodeIds?: string[];
  onChangeInput?: (key: any, val: number) => void;
}

export const DependencyVisualizer: React.FC<DependencyVisualizerProps> = ({
  inputs,
  outputs,
  domain,
  selectedNodeId,
  onSelectNode,
  hoveredNodeId,
  onHoverNode,
  recalculatedNodeIds = [],
  affectedNodeIds = [],
}) => {
  const graph = domain ? domain.graph : businessSupplyGraph;
  const graphNodes = domain ? domain.graphNodes : BUSINESS_SUPPLY_GRAPH_NODES;

  // Current active node is either hovered or selected
  const activeNodeId = hoveredNodeId || selectedNodeId;

  // Retrieve dependency information directly from the active DependencyGraph instance
  const directUpstream = useMemo(() => {
    if (!activeNodeId) return [];
    return graph.getDirectUpstream(activeNodeId);
  }, [activeNodeId, graph]);

  const transitiveUpstream = useMemo(() => {
    if (!activeNodeId) return [];
    return graph.getTransitiveUpstream(activeNodeId);
  }, [activeNodeId, graph]);

  const directDownstream = useMemo(() => {
    if (!activeNodeId) return [];
    return graph.getDirectDownstream(activeNodeId);
  }, [activeNodeId, graph]);

  const transitiveDownstream = useMemo(() => {
    if (!activeNodeId) return [];
    return graph.getTransitiveDownstream(activeNodeId);
  }, [activeNodeId, graph]);

  // Current values lookup map
  const currentValuesMap: Record<string, number> = useMemo(() => {
    return {
      ...(inputs as Record<string, number>),
      ...(outputs as Record<string, any>),
    };
  }, [inputs, outputs]);

  // Baseline values lookup map
  const baselineValuesMap: Record<string, number> = useMemo(() => {
    if (domain) {
      const baseOut = domain.calculate(domain.baselineInputs);
      return {
        ...domain.baselineInputs,
        ...baseOut,
      };
    }
    return {
      productPrice: BASELINE_BUSINESS_SUPPLY_INPUTS.productPrice,
      customerDemand: BASELINE_BUSINESS_SUPPLY_INPUTS.customerDemand,
      productionCapacity: BASELINE_BUSINESS_SUPPLY_INPUTS.productionCapacity,
      productionCostPerUnit: BASELINE_BUSINESS_SUPPLY_INPUTS.productionCostPerUnit,
      initialInventory: BASELINE_BUSINESS_SUPPLY_INPUTS.initialInventory,
      productionQuantity: 800,
      totalAvailableInventory: 1000,
      unitsSold: 1000,
      unmetDemand: 0,
      remainingInventory: 0,
      capacityUtilizationPercent: 80.0,
      revenue: 50000,
      productionCost: 16000,
      totalCost: 16000,
      profit: 34000,
      profitMarginPercent: 68.0,
    };
  }, [domain]);

  // Split nodes into 3 architectural columns
  const inputNodes = useMemo(() => {
    return graphNodes.filter((n) => n.kind === 'input');
  }, [graphNodes]);

  const constraintNodes = useMemo(() => {
    return graphNodes.filter((n) => n.kind === 'intermediate');
  }, [graphNodes]);

  const outputNodes = useMemo(() => {
    return graphNodes.filter((n) => n.kind === 'output');
  }, [graphNodes]);

  // Helper to determine node visual highlight state
  const getNodeClasses = (nodeId: string) => {
    const isSelected = selectedNodeId === nodeId;
    const isHovered = hoveredNodeId === nodeId;
    const isPrimaryActive = activeNodeId === nodeId;

    const isDirectUp = directUpstream.includes(nodeId);
    const isTransUp = transitiveUpstream.includes(nodeId);
    const isDirectDown = directDownstream.includes(nodeId);
    const isTransDown = transitiveDownstream.includes(nodeId);

    const isRecalculated = recalculatedNodeIds.includes(nodeId);
    const isAffected = affectedNodeIds.includes(nodeId);

    const curVal = currentValuesMap[nodeId];
    const baseVal = baselineValuesMap[nodeId];
    const hasChanged = curVal !== undefined && baseVal !== undefined && Math.abs(curVal - baseVal) > 0.001;

    const isRelated = isPrimaryActive || isDirectUp || isTransUp || isDirectDown || isTransDown;
    const isDimmed = activeNodeId !== null && !isRelated;

    const classes = ['flow-node'];
    if (isSelected) classes.push('node-selected');
    if (isHovered) classes.push('node-hovered');
    if (isDirectUp) classes.push('node-direct-upstream');
    else if (isTransUp) classes.push('node-transitive-upstream');
    if (isDirectDown) classes.push('node-direct-downstream');
    else if (isTransDown) classes.push('node-transitive-downstream');
    if (isRecalculated) classes.push('node-recalculated');
    if (isAffected && !isRecalculated) classes.push('node-affected');
    if (hasChanged) classes.push('node-value-changed');
    if (isDimmed) classes.push('node-dimmed');

    return classes.join(' ');
  };

  // Active node definition for Inspector Drawer
  const activeNodeDef = useMemo(() => {
    if (!activeNodeId) return null;
    return graph.getNode(activeNodeId) || null;
  }, [activeNodeId, graph]);

  return (
    <div className="dependency-card">
      <div className="dependency-header">
        <div>
          <h3 className="panel-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="18" cy="5" r="3" />
              <circle cx="6" cy="12" r="3" />
              <circle cx="18" cy="19" r="3" />
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
              <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
            </svg>
            System Dependency Graph &amp; Propagation
          </h3>
          <p className="panel-subtitle">
            Click any variable to inspect upstream causes, downstream ripple effects, and full calculation chains.
          </p>
        </div>

        <div className="legend-pills">
          <span className="legend-item"><span className="legend-dot dot-input"></span> Inputs ({inputNodes.length})</span>
          <span className="legend-item"><span className="legend-dot dot-inter"></span> Constraints ({constraintNodes.length})</span>
          <span className="legend-item"><span className="legend-dot dot-output"></span> Outputs ({outputNodes.length})</span>
          {recalculatedNodeIds.length > 0 && (
            <span className="legend-item pill-recalc-live">
              <span className="legend-dot dot-recalc"></span>
              {recalculatedNodeIds.length} Recalculated
            </span>
          )}
        </div>
      </div>

      <div className="flow-container">
        {/* Column 1: System Inputs */}
        <div className="flow-column">
          <div className="column-header">
            <span className="column-title">1. User Inputs</span>
            <span className="column-count">{inputNodes.length}</span>
          </div>

          {inputNodes.map((node) => {
            const val = currentValuesMap[node.id] ?? 0;
            const formatted = node.format ? node.format(val) : String(val);
            const isRecalc = recalculatedNodeIds.includes(node.id);

            return (
              <div
                key={node.id}
                className={`${getNodeClasses(node.id)} node-input`}
                onClick={() => onSelectNode(selectedNodeId === node.id ? null : node.id)}
                onMouseEnter={() => onHoverNode?.(node.id)}
                onMouseLeave={() => onHoverNode?.(null)}
                role="button"
                tabIndex={0}
                aria-pressed={selectedNodeId === node.id}
              >
                <div className="node-top">
                  <span className="node-label">{node.label}</span>
                  <span className={`node-cat-pill cat-${node.category?.toLowerCase()}`}>{node.category}</span>
                </div>
                <div className="node-val">{formatted}</div>
                <div className="node-badges">
                  <span className="node-kind-pill">Input</span>
                  {isRecalc && <span className="node-recalc-badge">Updated</span>}
                </div>
              </div>
            );
          })}
        </div>

        {/* Column Connectors 1 -> 2 */}
        <div className="flow-connector-col" aria-hidden="true">
          <span className="connector-arrow">&rarr;</span>
          <span className="connector-arrow">&rarr;</span>
        </div>

        {/* Column 2: Intermediate Constraints */}
        <div className="flow-column">
          <div className="column-header">
            <span className="column-title">2. Operations &amp; Constraints</span>
            <span className="column-count">{constraintNodes.length}</span>
          </div>

          {constraintNodes.map((node) => {
            const val = currentValuesMap[node.id] ?? 0;
            const formatted = node.format ? node.format(val) : String(val);
            const isRecalc = recalculatedNodeIds.includes(node.id);

            return (
              <div
                key={node.id}
                className={`${getNodeClasses(node.id)} node-inter`}
                onClick={() => onSelectNode(selectedNodeId === node.id ? null : node.id)}
                onMouseEnter={() => onHoverNode?.(node.id)}
                onMouseLeave={() => onHoverNode?.(null)}
                role="button"
                tabIndex={0}
                aria-pressed={selectedNodeId === node.id}
              >
                <div className="node-top">
                  <span className="node-label">{node.label}</span>
                  <span className="node-dep-count" title={`${node.dependencies.length} direct dependencies`}>
                    {node.dependencies.length} in
                  </span>
                </div>
                <div className="node-val">{formatted}</div>
                <div className="node-badges">
                  <span className="node-kind-pill">Calculated</span>
                  {isRecalc && <span className="node-recalc-badge">Recalculated</span>}
                </div>
              </div>
            );
          })}
        </div>

        {/* Column Connectors 2 -> 3 */}
        <div className="flow-connector-col" aria-hidden="true">
          <span className="connector-arrow">&rarr;</span>
          <span className="connector-arrow">&rarr;</span>
        </div>

        {/* Column 3: System Outputs */}
        <div className="flow-column">
          <div className="column-header">
            <span className="column-title">3. System &amp; Financial Outputs</span>
            <span className="column-count">{outputNodes.length}</span>
          </div>

          {outputNodes.map((node) => {
            const val = currentValuesMap[node.id] ?? 0;
            const formatted = node.format ? node.format(val) : String(val);
            const isRecalc = recalculatedNodeIds.includes(node.id);
            const isProfit = node.id === 'profit';

            return (
              <div
                key={node.id}
                className={`${getNodeClasses(node.id)} node-output ${isProfit ? 'node-profit' : ''}`}
                onClick={() => onSelectNode(selectedNodeId === node.id ? null : node.id)}
                onMouseEnter={() => onHoverNode?.(node.id)}
                onMouseLeave={() => onHoverNode?.(null)}
                role="button"
                tabIndex={0}
                aria-pressed={selectedNodeId === node.id}
              >
                <div className="node-top">
                  <span className="node-label">{node.label}</span>
                  <span className="node-dep-count" title={`${node.dependencies.length} direct dependencies`}>
                    {node.dependencies.length} in
                  </span>
                </div>
                <div className={`node-val ${isProfit ? (val >= 0 ? 'profit-pos' : 'profit-neg') : ''}`}>
                  {formatted}
                </div>
                <div className="node-badges">
                  <span className="node-kind-pill">Output</span>
                  {isRecalc && <span className="node-recalc-badge">Recalculated</span>}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Interactive Dependency Inspector Drawer */}
      {activeNodeDef && (
        <div className="dependency-inspector-drawer">
          <div className="inspector-header">
            <div className="inspector-title-row">
              <span className={`inspector-kind-badge kind-${activeNodeDef.kind}`}>
                {activeNodeDef.kind === 'input' ? 'User-Controlled Input' : 'Deterministic Calculated Variable'}
              </span>
              <h4 className="inspector-node-title">{activeNodeDef.label}</h4>
              <span className="inspector-id">({activeNodeDef.id})</span>
            </div>
            {selectedNodeId && (
              <button
                className="btn-close-inspector"
                onClick={() => onSelectNode(null)}
                title="Deselect variable"
              >
                ✕ Deselect
              </button>
            )}
          </div>

          <p className="inspector-desc">{activeNodeDef.description}</p>

          <div className="inspector-metrics-grid">
            <div className="inspector-metric-card">
              <span className="inspector-m-label">Current Value</span>
              <span className="inspector-m-val">
                {activeNodeDef.format ? activeNodeDef.format(currentValuesMap[activeNodeDef.id] ?? 0) : String(currentValuesMap[activeNodeDef.id] ?? 0)}
              </span>
            </div>
            <div className="inspector-metric-card">
              <span className="inspector-m-label">Baseline Value</span>
              <span className="inspector-m-val text-muted">
                {activeNodeDef.format ? activeNodeDef.format(baselineValuesMap[activeNodeDef.id] ?? 0) : String(baselineValuesMap[activeNodeDef.id] ?? 0)}
              </span>
            </div>
            <div className="inspector-metric-card">
              <span className="inspector-m-label">Delta vs Baseline</span>
              <span className={`inspector-m-val ${(currentValuesMap[activeNodeDef.id] ?? 0) !== (baselineValuesMap[activeNodeDef.id] ?? 0) ? 'text-accent' : 'text-neutral'}`}>
                {(currentValuesMap[activeNodeDef.id] ?? 0) - (baselineValuesMap[activeNodeDef.id] ?? 0) > 0 ? '+' : ''}
                {((currentValuesMap[activeNodeDef.id] ?? 0) - (baselineValuesMap[activeNodeDef.id] ?? 0)).toLocaleString()}
              </span>
            </div>
          </div>

          <div className="inspector-cascade-section">
            {/* Direct Upstream Dependencies */}
            <div className="cascade-box box-upstream">
              <h5 className="cascade-box-title">
                <span className="cascade-icon">&larr;</span> Direct Dependencies ({directUpstream.length})
              </h5>
              {directUpstream.length === 0 ? (
                <span className="cascade-empty">None (Root input variable)</span>
              ) : (
                <div className="cascade-pills">
                  {directUpstream.map((depId) => {
                    const depNode = graph.getNode(depId);
                    return (
                      <button
                        key={depId}
                        className="cascade-pill-btn pill-upstream"
                        onClick={() => onSelectNode(depId)}
                        title={`Select ${depNode?.label || depId}`}
                      >
                        <span className="pill-name">{depNode?.label || depId}</span>
                        <span className="pill-val">
                          {depNode?.format ? depNode.format(currentValuesMap[depId] ?? 0) : String(currentValuesMap[depId] ?? 0)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Direct Downstream Effects */}
            <div className="cascade-box box-downstream">
              <h5 className="cascade-box-title">
                <span className="cascade-icon">&rarr;</span> Direct Downstream Effects ({directDownstream.length})
              </h5>
              {directDownstream.length === 0 ? (
                <span className="cascade-empty">None (Final terminal output)</span>
              ) : (
                <div className="cascade-pills">
                  {directDownstream.map((downId) => {
                    const downNode = graph.getNode(downId);
                    return (
                      <button
                        key={downId}
                        className="cascade-pill-btn pill-downstream"
                        onClick={() => onSelectNode(downId)}
                        title={`Select ${downNode?.label || downId}`}
                      >
                        <span className="pill-name">{downNode?.label || downId}</span>
                        <span className="pill-val">
                          {downNode?.format ? downNode.format(currentValuesMap[downId] ?? 0) : String(currentValuesMap[downId] ?? 0)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Full Transitive Chain from Input to Financials */}
          {transitiveDownstream.length > 0 && (
            <div className="inspector-chain-banner">
              <span className="chain-label">Full Downstream Cascade Chain:</span>
              <div className="chain-nodes">
                <span className="chain-node node-active">{activeNodeDef.label}</span>
                {transitiveDownstream.map((dId) => {
                  const dNode = graph.getNode(dId);
                  return (
                    <React.Fragment key={dId}>
                      <span className="chain-arrow">&rarr;</span>
                      <button
                        className="chain-node-btn"
                        onClick={() => onSelectNode(dId)}
                        title={`Jump to ${dNode?.label || dId}`}
                      >
                        {dNode?.label || dId}
                      </button>
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
