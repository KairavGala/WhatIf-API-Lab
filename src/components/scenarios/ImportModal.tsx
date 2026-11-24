import React, { useState } from 'react';
import { importScenariosJson } from '../../engine/scenarios/storage.js';
import type { SavedScenario } from '../../engine/scenarios/types.js';

interface ImportModalProps {
  onSuccess: (imported: SavedScenario[]) => void;
  onClose: () => void;
}

export const ImportModal: React.FC<ImportModalProps> = ({ onSuccess, onClose }) => {
  const [jsonText, setJsonText] = useState('');
  const [errors, setErrors] = useState<string[]>([]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        setJsonText(content);
        setErrors([]);
      }
    };
    reader.readAsText(file);
  };

  const handleImport = () => {
    if (!jsonText.trim()) {
      setErrors(['Please paste JSON or upload a scenario file.']);
      return;
    }

    const result = importScenariosJson(jsonText);
    if (result.errors.length > 0 && result.imported.length === 0) {
      setErrors(result.errors);
      return;
    }

    onSuccess(result.imported);
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            Import Scenario Data (JSON)
          </h3>
          <button className="btn-close-modal" onClick={onClose} aria-label="Close modal">
            &times;
          </button>
        </div>

        <div className="modal-form">
          {errors.length > 0 && (
            <div className="modal-error-banner">
              <strong>Import Validation Errors:</strong>
              <ul>
                {errors.map((err, idx) => (
                  <li key={idx}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="form-group">
            <label>Upload .json scenario file</label>
            <input
              type="file"
              accept=".json,application/json"
              className="file-input-styled"
              onChange={handleFileUpload}
            />
          </div>

          <div className="form-group">
            <label htmlFor="json-paste">Or paste scenario JSON directly</label>
            <textarea
              id="json-paste"
              className="input-textarea font-mono"
              placeholder='{"version": 1, "scenarios": [...]}'
              value={jsonText}
              onChange={(e) => {
                setJsonText(e.target.value);
                if (errors.length > 0) setErrors([]);
              }}
              rows={8}
            />
          </div>

          <div className="modal-actions">
            <button type="button" className="btn-cancel" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="btn-primary" onClick={handleImport}>
              Validate &amp; Import Scenarios
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
