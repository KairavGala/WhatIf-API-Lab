import React, { useState, useMemo } from 'react';
import type { SavedScenario } from '../../engine/scenarios/types.js';
import {
  duplicateScenario,
  deleteScenario,
  toggleFavorite,
  exportScenariosJson,
  updateScenario,
  resetScenariosStorage,
} from '../../engine/scenarios/storage.js';
import { calculateBusinessSupply } from '../../engine/businessSupply.js';
import { getDomain } from '../../engine/domains/registry.js';

interface ScenarioHubViewProps {
  scenarios: SavedScenario[];
  selectedComparisonIds: string[];
  onToggleComparisonId: (id: string) => void;
  onLoadScenario: (scenario: SavedScenario) => void;
  onRefreshScenarios: () => void;
  onOpenSaveModal: () => void;
  onOpenImportModal: () => void;
  onSwitchToComparison: () => void;
}

export const ScenarioHubView: React.FC<ScenarioHubViewProps> = ({
  scenarios,
  selectedComparisonIds,
  onToggleComparisonId,
  onLoadScenario,
  onRefreshScenarios,
  onOpenSaveModal,
  onOpenImportModal,
  onSwitchToComparison,
}) => {
  const [filterCategory, setFilterCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState<string>('');

  const handleStartEdit = (scenario: SavedScenario) => {
    setEditingId(scenario.id);
    setEditName(scenario.name);
  };

  const handleSaveEdit = (scenarioId: string) => {
    if (editName.trim()) {
      updateScenario(scenarioId, { name: editName.trim() });
      onRefreshScenarios();
      setEditingId(null);
    } else {
      setEditingId(null);
    }
  };

  // Extract unique categories
  const categories = useMemo(() => {
    const set = new Set<string>();
    scenarios.forEach((s) => set.add(s.category));
    return ['All', 'Favorites', ...Array.from(set).sort()];
  }, [scenarios]);

  // Filtered scenarios
  const filteredScenarios = useMemo(() => {
    return scenarios.filter((s) => {
      if (filterCategory === 'Favorites' && !s.isFavorite) return false;
      if (filterCategory !== 'All' && filterCategory !== 'Favorites' && s.category !== filterCategory) return false;
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        return s.name.toLowerCase().includes(q) || s.description.toLowerCase().includes(q);
      }
      return true;
    });
  }, [scenarios, filterCategory, searchQuery]);

  const handleDuplicate = (id: string) => {
    duplicateScenario(id);
    onRefreshScenarios();
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Are you sure you want to delete this scenario snapshot?')) {
      try {
        deleteScenario(id);
        onRefreshScenarios();
      } catch (err: unknown) {
        alert(err instanceof Error ? err.message : String(err));
      }
    }
  };

  const handleToggleFav = (id: string) => {
    toggleFavorite(id);
    onRefreshScenarios();
  };

  const handleExportAll = () => {
    const jsonStr = exportScenariosJson();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `whatif-scenarios-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="scenario-hub-container">
      {/* Top Header & Actions */}
      <div className="scenario-hub-header">
        <div>
          <h2 className="scenario-hub-title">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
            </svg>
            Simulation Scenarios &amp; Snapshots Hub
          </h2>
          <p className="scenario-hub-subtitle">
            Create, duplicate, organise, and select up to 4 scenarios for side-by-side comparative analysis.
          </p>
        </div>

        <div className="scenario-hub-actions">
          <button className="btn-secondary" onClick={onOpenImportModal} title="Import JSON scenarios">
            📥 Import JSON
          </button>
          <button className="btn-secondary" onClick={handleExportAll} title="Export all scenarios as JSON">
            📤 Export All
          </button>
          <button className="btn-primary" onClick={onOpenSaveModal} title="Save current workspace as a new scenario snapshot">
            + Save Current Simulation
          </button>
        </div>
      </div>

      {/* Filter Bar & Comparison Trigger */}
      <div className="scenario-filter-bar">
        <div className="category-pills-row">
          {categories.map((cat) => (
            <button
              key={cat}
              className={`cat-filter-btn ${filterCategory === cat ? 'active' : ''}`}
              onClick={() => setFilterCategory(cat)}
            >
              {cat === 'Favorites' ? '⭐ Favorites' : cat}
            </button>
          ))}
        </div>

        <div className="search-and-compare-controls">
          <input
            type="text"
            className="search-input-box"
            placeholder="Search scenarios by name or notes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />

          {selectedComparisonIds.length >= 2 ? (
            <button
              className="btn-launch-comparison"
              onClick={onSwitchToComparison}
            >
              Compare Selected ({selectedComparisonIds.length}/4) &rarr;
            </button>
          ) : (
            <span className="comparison-hint-tag">
              Select {2 - selectedComparisonIds.length} more to compare
            </span>
          )}
        </div>
      </div>

      {/* Scenarios Grid */}
      {filteredScenarios.length === 0 ? (
        <div className="empty-scenarios-box">
          <div className="empty-icon">📁</div>
          <h3 className="empty-title">No Scenarios Found</h3>
          <p className="empty-desc">
            {searchQuery || filterCategory !== 'All'
              ? 'No scenarios matched your search or category filter.'
              : 'There are no saved scenarios for this domain yet. Save your current simulation parameters or restore starter presets.'}
          </p>
          <div className="empty-actions-row">
            <button className="btn-empty-action" onClick={onOpenSaveModal}>
              + Save Current Parameters
            </button>
            <button
              className="btn-empty-action secondary"
              onClick={() => {
                const confirmed = window.confirm(
                  'Restore starter scenarios?\n\n' +
                  'Warning: This will reset scenario storage to factory default presets and remove custom snapshots.'
                );
                if (confirmed) {
                  resetScenariosStorage();
                  onRefreshScenarios();
                }
              }}
            >
              ↺ Restore Starter Presets
            </button>
          </div>
        </div>
      ) : (
        <div className="scenarios-card-grid">
          {filteredScenarios.map((scenario) => {
          // Pre-calculate deterministic outputs for preview badge
          const domainDef = getDomain(scenario.domainId || 'business_supply');
          const previewOutputs: Record<string, any> = domainDef
            ? domainDef.calculate(scenario.inputs as any)
            : calculateBusinessSupply(scenario.inputs as any);
          const isSelectedForCompare = selectedComparisonIds.includes(scenario.id);
          const isBs = !scenario.domainId || scenario.domainId === 'business_supply';

          return (
            <div
              key={scenario.id}
              className={`scenario-card ${isSelectedForCompare ? 'is-selected-compare' : ''}`}
            >
              {/* Card Color Accent Header */}
              <div className="scenario-card-top-bar" style={{ background: scenario.color }} />

              <div className="scenario-card-body">
                <div className="scenario-title-area">
                  <div className="title-left">
                    {editingId === scenario.id ? (
                      <input
                        type="text"
                        className="search-input-box"
                        style={{ width: '180px', padding: '2px 6px' }}
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        onBlur={() => handleSaveEdit(scenario.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSaveEdit(scenario.id);
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        autoFocus
                      />
                    ) : (
                      <span className="scenario-name-heading">{scenario.name}</span>
                    )}
                    <span className="scenario-category-badge">{scenario.category}</span>
                    {scenario.isBaseline && <span className="scenario-baseline-pill">Baseline</span>}
                  </div>

                  <button
                    className={`btn-fav-star ${scenario.isFavorite ? 'active' : ''}`}
                    onClick={() => handleToggleFav(scenario.id)}
                    title={scenario.isFavorite ? 'Remove favorite' : 'Mark favorite'}
                    aria-label="Toggle favorite"
                  >
                    {scenario.isFavorite ? '★' : '☆'}
                  </button>
                </div>

                <p className="scenario-card-desc">
                  {scenario.description || 'No specific rationale recorded.'}
                </p>

                {/* Key Inputs Snapshot Strip */}
                <div className="scenario-inputs-strip">
                  {isBs && 'productPrice' in scenario.inputs ? (
                    <>
                      <span className="strip-item">Price: <strong>${(scenario.inputs as any).productPrice}</strong></span>
                      <span className="strip-item">Demand: <strong>{Number((scenario.inputs as any).customerDemand).toLocaleString()} u</strong></span>
                      <span className="strip-item">Capacity: <strong>{Number((scenario.inputs as any).productionCapacity).toLocaleString()} u</strong></span>
                      <span className="strip-item">Cost: <strong>${(scenario.inputs as any).productionCostPerUnit}/u</strong></span>
                    </>
                  ) : (
                    Object.entries(scenario.inputs).slice(0, 4).map(([k, v]) => (
                      <span key={k} className="strip-item">
                        {k}: <strong>{typeof v === 'number' ? v.toLocaleString() : v}</strong>
                      </span>
                    ))
                  )}
                </div>

                {/* Calculated Outputs Badge Preview */}
                <div className="scenario-outputs-preview">
                  {domainDef ? (
                    <>
                      <div className="preview-stat">
                        <span className="stat-label">{domainDef.outputsMeta[domainDef.heroMetricId]?.label || 'Hero'}</span>
                        <span className="stat-val text-success">
                          {domainDef.outputsMeta[domainDef.heroMetricId]?.format(previewOutputs[domainDef.heroMetricId] ?? 0)}
                        </span>
                      </div>
                      {domainDef.secondaryMetricIds.slice(0, 2).map((secId) => (
                        <div key={secId} className="preview-stat">
                          <span className="stat-label">{domainDef.outputsMeta[secId]?.label || secId}</span>
                          <span className="stat-val text-accent">
                            {domainDef.outputsMeta[secId]?.format(previewOutputs[secId] ?? 0)}
                          </span>
                        </div>
                      ))}
                    </>
                  ) : (
                    <div className="preview-stat">
                      <span className="stat-label">Net Profit</span>
                      <span className="stat-val text-success">${Math.round(previewOutputs.profit ?? 0).toLocaleString()}</span>
                    </div>
                  )}
                </div>

                {/* Card Actions Footer */}
                <div className="scenario-card-footer">
                  <label className="checkbox-compare-label">
                    <input
                      type="checkbox"
                      checked={isSelectedForCompare}
                      onChange={() => onToggleComparisonId(scenario.id)}
                      disabled={!isSelectedForCompare && selectedComparisonIds.length >= 4}
                    />
                    <span>Compare</span>
                  </label>

                  <div className="card-btn-cluster">
                    <button
                      className="btn-card-action"
                      onClick={() => handleDuplicate(scenario.id)}
                      title="Duplicate scenario"
                    >
                      Duplicate
                    </button>
                    {!scenario.isBaseline && (
                      <button
                        className="btn-card-action"
                        onClick={() => handleStartEdit(scenario)}
                        title="Rename scenario"
                      >
                        Rename
                      </button>
                    )}
                    {!scenario.isBaseline && (
                      <button
                        className="btn-card-action btn-danger-action"
                        onClick={() => handleDelete(scenario.id)}
                        title="Delete scenario"
                      >
                        Delete
                      </button>
                    )}
                    <button
                      className="btn-card-load"
                      onClick={() => onLoadScenario(scenario)}
                      title="Load these inputs into active workspace without altering saved record"
                    >
                      Load into Workspace &rarr;
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        </div>
      )}
    </div>
  );
};
