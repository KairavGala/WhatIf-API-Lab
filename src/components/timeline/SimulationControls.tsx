import React from 'react';
import type { TimeStepUnit } from '../../engine/timeline/types.js';

interface SimulationControlsProps {
  isRunning: boolean;
  onTogglePlay: () => void;
  onStepForward: () => void;
  onStepBackward: () => void;
  onRestart: () => void;
  playbackSpeed: number;
  onChangeSpeed: (speed: number) => void;
  currentPeriodIndex: number;
  totalPeriods: number;
  onScrub: (index: number) => void;
  timeStep: TimeStepUnit;
  onChangeTimeStep: (step: TimeStepUnit) => void;
  duration: number;
  onChangeDuration: (dur: number) => void;
  demandGrowthRate: number;
  onChangeDemandGrowth: (rate: number) => void;
  holdingCost: number;
  onChangeHoldingCost: (cost: number) => void;
}

export const SimulationControls: React.FC<SimulationControlsProps> = ({
  isRunning,
  onTogglePlay,
  onStepForward,
  onStepBackward,
  onRestart,
  playbackSpeed,
  onChangeSpeed,
  currentPeriodIndex,
  totalPeriods,
  onScrub,
  timeStep,
  onChangeTimeStep,
  duration,
  onChangeDuration,
  demandGrowthRate,
  onChangeDemandGrowth,
  holdingCost,
  onChangeHoldingCost,
}) => {
  const isAtEnd = currentPeriodIndex >= totalPeriods - 1;
  const isAtStart = currentPeriodIndex <= 0;

  const getStatusBadge = () => {
    if (isRunning) return { label: 'RUNNING', className: 'status-pill running' };
    if (isAtEnd) return { label: 'COMPLETED', className: 'status-pill completed' };
    if (currentPeriodIndex > 0) return { label: 'PAUSED', className: 'status-pill paused' };
    return { label: 'READY', className: 'status-pill ready' };
  };

  const status = getStatusBadge();

  return (
    <div className="simulation-controls-panel">
      {/* Top playback bar */}
      <div className="playback-bar">
        <div className="playback-buttons">
          {/* Restart */}
          <button
            className="ctrl-btn btn-restart"
            onClick={onRestart}
            title="Restart simulation from Period 0"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
              <path d="M3 3v5h5" />
            </svg>
            <span>Restart</span>
          </button>

          {/* Step Backward */}
          <button
            className="ctrl-btn btn-step"
            onClick={onStepBackward}
            disabled={isAtStart || isRunning}
            title="Step backward one period"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="19 20 9 12 19 4 19 20" />
              <line x1="5" y1="19" x2="5" y2="5" />
            </svg>
          </button>

          {/* Play / Pause */}
          <button
            className={`ctrl-btn btn-play-main ${isRunning ? 'active-playing' : ''}`}
            onClick={onTogglePlay}
            title={isRunning ? 'Pause time evolution' : 'Run deterministic playback'}
          >
            {isRunning ? (
              <>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <rect x="6" y="4" width="4" height="16" rx="1" />
                  <rect x="14" y="4" width="4" height="16" rx="1" />
                </svg>
                <span>Pause</span>
              </>
            ) : (
              <>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <polygon points="5 3 19 12 5 21 5 3" />
                </svg>
                <span>{isAtEnd ? 'Replay' : 'Run'}</span>
              </>
            )}
          </button>

          {/* Step Forward */}
          <button
            className="ctrl-btn btn-step"
            onClick={onStepForward}
            disabled={isAtEnd || isRunning}
            title="Step forward one period"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="5 4 15 12 5 20 5 4" />
              <line x1="19" y1="5" x2="19" y2="19" />
            </svg>
          </button>
        </div>

        {/* Speed presets */}
        <div className="speed-selector-group">
          <span className="ctrl-label">Speed:</span>
          {[0.5, 1, 2, 4].map((s) => (
            <button
              key={s}
              className={`speed-pill ${playbackSpeed === s ? 'active' : ''}`}
              onClick={() => onChangeSpeed(s)}
            >
              {s}x
            </button>
          ))}
        </div>

        {/* Period state status pill */}
        <div className="playback-status-group">
          <span className={status.className}>{status.label}</span>
          <span className="current-period-text">
            Period <strong>{currentPeriodIndex + 1}</strong> of {totalPeriods}
          </span>
        </div>
      </div>

      {/* Timeline Scrubber */}
      <div className="timeline-scrubber-section">
        <div className="scrubber-track-container">
          <input
            type="range"
            min={0}
            max={totalPeriods - 1}
            value={currentPeriodIndex}
            onChange={(e) => onScrub(parseInt(e.target.value, 10))}
            className="timeline-slider"
            aria-label="Timeline Scrubber"
          />
          <div className="scrubber-ticks">
            {Array.from({ length: totalPeriods }).map((_, i) => (
              <span
                key={i}
                className={`scrubber-tick ${i === currentPeriodIndex ? 'active' : ''} ${i % (totalPeriods > 16 ? 4 : 2) === 0 ? 'labeled' : ''}`}
                onClick={() => onScrub(i)}
              >
                {i % (totalPeriods > 16 ? 4 : 2) === 0 ? i + 1 : ''}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Evolution Parameters Bar */}
      <div className="evolution-parameters-bar">
        {/* Time Step */}
        <div className="param-item">
          <label className="param-label">Step Unit</label>
          <div className="param-button-row">
            {(['day', 'week', 'month'] as TimeStepUnit[]).map((st) => (
              <button
                key={st}
                className={`param-btn ${timeStep === st ? 'active' : ''}`}
                onClick={() => onChangeTimeStep(st)}
              >
                {st.charAt(0).toUpperCase() + st.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Duration */}
        <div className="param-item">
          <label className="param-label">Duration</label>
          <div className="param-button-row">
            {[6, 12, 24, 36].map((d) => (
              <button
                key={d}
                className={`param-btn ${duration === d ? 'active' : ''}`}
                onClick={() => onChangeDuration(d)}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        {/* Demand Growth % */}
        <div className="param-item">
          <div className="param-label-row">
            <label className="param-label">Demand Growth</label>
            <span className="param-val-badge">
              {demandGrowthRate >= 0 ? '+' : ''}{demandGrowthRate.toFixed(1)}%/period
            </span>
          </div>
          <input
            type="range"
            min={-5}
            max={10}
            step={0.5}
            value={demandGrowthRate}
            onChange={(e) => onChangeDemandGrowth(parseFloat(e.target.value))}
            className="param-range-slider"
          />
        </div>

        {/* Holding Cost */}
        <div className="param-item">
          <div className="param-label-row">
            <label className="param-label">Holding Cost</label>
            <span className="param-val-badge">${holdingCost.toFixed(2)}/unit</span>
          </div>
          <input
            type="range"
            min={0}
            max={5}
            step={0.25}
            value={holdingCost}
            onChange={(e) => onChangeHoldingCost(parseFloat(e.target.value))}
            className="param-range-slider"
          />
        </div>
      </div>
    </div>
  );
};
