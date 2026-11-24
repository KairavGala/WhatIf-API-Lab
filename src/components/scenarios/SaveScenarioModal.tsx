import React, { useState } from 'react';
import type { BusinessSupplyInputs } from '../../engine/types.js';
import { SCENARIO_PALETTE } from '../../engine/scenarios/storage.js';

interface SaveScenarioModalProps {
  currentInputs: BusinessSupplyInputs;
  onSave: (name: string, description: string, category: string, color: string) => void;
  onClose: () => void;
}

export const SaveScenarioModal: React.FC<SaveScenarioModalProps> = ({
  currentInputs,
  onSave,
  onClose,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Strategy');
  const [selectedColor, setSelectedColor] = useState(SCENARIO_PALETTE[1]);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please provide a name for this scenario.');
      return;
    }
    onSave(name.trim(), description.trim(), category, selectedColor);
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
              <polyline points="17 21 17 13 7 13 7 21" />
              <polyline points="7 3 7 8 15 8" />
            </svg>
            Save Simulation as Scenario
          </h3>
          <button className="btn-close-modal" onClick={onClose} aria-label="Close modal">
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          {error && <div className="modal-error-banner">{error}</div>}

          <div className="form-group">
            <label htmlFor="scenario-name">Scenario Name *</label>
            <input
              id="scenario-name"
              type="text"
              className="input-text"
              placeholder="e.g. Q4 High Price &amp; Lean Capacity"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              autoFocus
            />
          </div>

          <div className="form-group">
            <label htmlFor="scenario-desc">Operational Rationale / Description</label>
            <textarea
              id="scenario-desc"
              className="input-textarea"
              placeholder="Describe the hypothesis or operating assumptions behind this scenario..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
            />
          </div>

          <div className="form-row-split">
            <div className="form-group">
              <label htmlFor="scenario-cat">Category</label>
              <select
                id="scenario-cat"
                className="input-text select-styled"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="Strategy">Strategy</option>
                <option value="Exploration">Exploration</option>
                <option value="Stress Test">Stress Test</option>
                <option value="Forecast">Forecast</option>
                <option value="Archived">Archived</option>
              </select>
            </div>

            <div className="form-group">
              <label>Accent Color</label>
              <div className="color-picker-row">
                {SCENARIO_PALETTE.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`color-swatch-btn ${selectedColor === c ? 'active' : ''}`}
                    style={{ background: c }}
                    onClick={() => setSelectedColor(c)}
                    aria-label={`Color ${c}`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Snapshot Preview Box */}
          <div className="snapshot-preview-box">
            <span className="snapshot-box-title">Snapshot Input Settings:</span>
            <div className="snapshot-tags-grid">
              <span className="snap-tag">Price: <strong>${currentInputs.productPrice}</strong></span>
              <span className="snap-tag">Demand: <strong>{currentInputs.customerDemand.toLocaleString()} u</strong></span>
              <span className="snap-tag">Capacity: <strong>{currentInputs.productionCapacity.toLocaleString()} u</strong></span>
              <span className="snap-tag">Unit Cost: <strong>${currentInputs.productionCostPerUnit}/u</strong></span>
              <span className="snap-tag">Inventory: <strong>{currentInputs.initialInventory.toLocaleString()} u</strong></span>
            </div>
            <p className="snapshot-note">This creates an independent saved snapshot. Future simulation edits will not modify this scenario.</p>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn-cancel" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save Scenario Snapshot
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
