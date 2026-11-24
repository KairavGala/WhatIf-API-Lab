import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import type { BusinessSupplyInputs } from '../../engine/types.js';
import {
  runTimeSimulation,
  getPeriodTransition,
  DEFAULT_SIMULATION_CONFIG,
  TIME_SIMULATION_PRESETS,
  type SimulationRunConfig,
  type TimeStepUnit,
  type TimeSimulationResult,
} from '../../engine/timeline/index.js';
import { SimulationControls } from './SimulationControls.js';
import { TimeSeriesCharts } from './TimeSeriesCharts.js';
import { HistoricalInspector } from './HistoricalInspector.js';
import { AiScenarioAssistant } from '../ai/AiScenarioAssistant.js';
import { calculateBusinessSupply } from '../../engine/businessSupply.js';

interface TimeSimulationViewProps {
  activeWorkspaceInputs: BusinessSupplyInputs;
  onSwitchToWorkspace: () => void;
  externalTimeConfig?: SimulationRunConfig | null;
}

export const TimeSimulationView: React.FC<TimeSimulationViewProps> = ({
  activeWorkspaceInputs,
  onSwitchToWorkspace,
  externalTimeConfig,
}) => {
  // Simulation Configuration State
  const [config, setConfig] = useState<SimulationRunConfig>(() => {
    return externalTimeConfig || {
      ...DEFAULT_SIMULATION_CONFIG,
      initialInputs: { ...activeWorkspaceInputs },
    };
  });

  useEffect(() => {
    if (externalTimeConfig) {
      setConfig(externalTimeConfig);
      setCurrentPeriodIndex(0);
    }
  }, [externalTimeConfig]);

  const [activePresetId, setActivePresetId] = useState<string | null>(null);

  // Playback State
  const [currentPeriodIndex, setCurrentPeriodIndex] = useState<number>(0);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1); // 1x = 400ms

  // Run deterministic simulation whenever config changes
  const simulationResult: TimeSimulationResult = useMemo(() => {
    return runTimeSimulation(config);
  }, [config]);

  // Keep a ref of current index and length to prevent race conditions during interval playback
  const currentIndexRef = useRef(currentPeriodIndex);
  currentIndexRef.current = currentPeriodIndex;

  const totalPeriods = simulationResult.periods.length;
  const totalPeriodsRef = useRef(totalPeriods);
  totalPeriodsRef.current = totalPeriods;

  const isRunningRef = useRef(isRunning);
  isRunningRef.current = isRunning;

  // Interval timer ref
  const playbackTimerRef = useRef<number | null>(null);

  const stopPlayback = useCallback(() => {
    if (playbackTimerRef.current !== null) {
      window.clearInterval(playbackTimerRef.current);
      playbackTimerRef.current = null;
    }
    setIsRunning(false);
  }, []);

  const handleStepForward = useCallback(() => {
    setCurrentPeriodIndex((prev) => {
      if (prev < totalPeriodsRef.current - 1) {
        return prev + 1;
      }
      return prev;
    });
  }, []);

  const handleStepBackward = useCallback(() => {
    setCurrentPeriodIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const handleRestart = useCallback(() => {
    stopPlayback();
    setCurrentPeriodIndex(0);
  }, [stopPlayback]);

  const handleTogglePlay = useCallback(() => {
    if (isRunning) {
      stopPlayback();
    } else {
      // If we are at the end, restart from 0
      if (currentIndexRef.current >= totalPeriodsRef.current - 1) {
        setCurrentPeriodIndex(0);
      }
      setIsRunning(true);
    }
  }, [isRunning, stopPlayback]);

  // Handle running playback tick
  useEffect(() => {
    if (isRunning) {
      const intervalMs = Math.max(60, Math.round(400 / playbackSpeed));
      playbackTimerRef.current = window.setInterval(() => {
        if (currentIndexRef.current >= totalPeriodsRef.current - 1) {
          stopPlayback();
        } else {
          setCurrentPeriodIndex((prev) => prev + 1);
        }
      }, intervalMs);
    } else {
      if (playbackTimerRef.current !== null) {
        window.clearInterval(playbackTimerRef.current);
        playbackTimerRef.current = null;
      }
    }

    return () => {
      if (playbackTimerRef.current !== null) {
        window.clearInterval(playbackTimerRef.current);
        playbackTimerRef.current = null;
      }
    };
  }, [isRunning, playbackSpeed, stopPlayback]);

  // Handle configuration changes
  const handleDurationChange = useCallback((duration: number) => {
    setConfig((prev) => ({ ...prev, duration }));
    setActivePresetId(null);
    setCurrentPeriodIndex((prev) => Math.min(prev, duration - 1));
  }, []);

  const handleTimeStepChange = useCallback((timeStep: TimeStepUnit) => {
    setConfig((prev) => ({ ...prev, timeStep }));
    setActivePresetId(null);
  }, []);

  const handleDemandGrowthChange = useCallback((demandGrowthRatePercent: number) => {
    setConfig((prev) => ({ ...prev, demandGrowthRatePercent }));
    setActivePresetId(null);
  }, []);

  const handleHoldingCostChange = useCallback((holdingCostPerUnit: number) => {
    setConfig((prev) => ({ ...prev, holdingCostPerUnit }));
    setActivePresetId(null);
  }, []);

  // Presets
  const handleSelectPreset = useCallback((presetId: string) => {
    const preset = TIME_SIMULATION_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;

    stopPlayback();
    setConfig({ ...preset.config });
    setActivePresetId(presetId);
    setCurrentPeriodIndex(0);
  }, [stopPlayback]);

  // Sync initial inputs from active workspace
  const handleSyncWithActiveWorkspace = useCallback(() => {
    stopPlayback();
    setConfig((prev) => ({
      ...prev,
      initialInputs: { ...activeWorkspaceInputs },
    }));
    setActivePresetId(null);
    setCurrentPeriodIndex(0);
  }, [activeWorkspaceInputs, stopPlayback]);

  const currentPeriod = simulationResult.periods[currentPeriodIndex] || simulationResult.periods[0];
  const transition = getPeriodTransition(simulationResult.periods, currentPeriodIndex);
  const summary = simulationResult.summary;

  return (
    <div className="time-simulation-view">
      {/* Top Banner / Preset Bar */}
      <div className="timeline-top-bar">
        <div className="timeline-title-area">
          <div className="title-row">
            <h2 className="timeline-title">Time-Based Simulation</h2>
            <span className="badge-m5">M5 Dynamic Engine</span>
          </div>
          <p className="timeline-desc">
            Observe multi-period dynamic evolution where period <em>t</em> transitions strictly from period <em>t-1</em>'s ending state.
          </p>
        </div>

        <div className="timeline-actions">
          <button
            className="btn-sync-active"
            onClick={handleSyncWithActiveWorkspace}
            title="Update simulation initial conditions with current active workspace inputs"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M21 2v6h-6" />
              <path d="M3 12a9 9 0 0 1 15-6.7L21 8" />
              <path d="M3 22v-6h6" />
              <path d="M21 12a9 9 0 0 1-15 6.7L3 16" />
            </svg>
            Sync from Workspace
          </button>
          <button
            className="btn-back-workspace"
            onClick={onSwitchToWorkspace}
          >
            &larr; Static Simulation
          </button>
        </div>
      </div>

      {/* AI Scenario Assistant (Time Simulation Mode) */}
      <AiScenarioAssistant
        currentInputs={config.initialInputs}
        currentOutputs={calculateBusinessSupply(config.initialInputs as any)}
        currentTimeConfig={config}
        onApplyStaticInputs={(newInputs) => {
          stopPlayback();
          setConfig((prev) => ({ ...prev, initialInputs: { ...newInputs } }));
          setCurrentPeriodIndex(0);
        }}
        onApplyTimeConfig={(newConfig) => {
          stopPlayback();
          setConfig(newConfig);
          setCurrentPeriodIndex(0);
        }}
        isTimeMode={true}
      />

      {/* Preset Chips */}
      <div className="dynamic-presets-bar">
        <span className="presets-label">Dynamic Presets:</span>
        <div className="presets-chips-row">
          {TIME_SIMULATION_PRESETS.map((p) => (
            <button
              key={p.id}
              className={`preset-chip ${activePresetId === p.id ? 'active' : ''}`}
              onClick={() => handleSelectPreset(p.id)}
              title={p.description}
            >
              <span className="preset-chip-title">{p.title}</span>
              <span className="preset-chip-badge">{p.badge}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Cumulative Multi-Period Summary Scoreboard */}
      <div className="timeline-summary-scoreboard">
        <div className="summary-score-item">
          <span className="score-label">Total Cumulative Profit</span>
          <span className={`score-val ${summary.totalProfit >= 0 ? 'text-emerald' : 'text-rose'}`}>
            {summary.totalProfit >= 0 ? '$' : '-$'}{Math.abs(Math.round(summary.totalProfit)).toLocaleString()}
          </span>
          <span className="score-sub">{summary.overallMarginPercent}% overall margin</span>
        </div>

        <div className="summary-score-item">
          <span className="score-label">Total Revenue</span>
          <span className="score-val text-emerald">
            ${Math.round(summary.totalRevenue).toLocaleString()}
          </span>
          <span className="score-sub">{summary.totalPeriods} {summary.timeStep}s simulated</span>
        </div>

        <div className="summary-score-item">
          <span className="score-label">Total Volume Sold</span>
          <span className="score-val text-cyan">
            {summary.totalUnitsSold.toLocaleString()} units
          </span>
          <span className="score-sub">Avg Util: {summary.averageUtilizationPercent}%</span>
        </div>

        <div className="summary-score-item">
          <span className="score-label">Ending Stock</span>
          <span className="score-val text-purple">
            {summary.endingInventory.toLocaleString()} units
          </span>
          <span className="score-sub">Conserved inventory</span>
        </div>

        <div className="summary-score-item">
          <span className="score-label">Unmet Lost Demand</span>
          <span className={`score-val ${summary.totalUnmetDemand > 0 ? 'text-rose' : 'text-slate'}`}>
            {summary.totalUnmetDemand.toLocaleString()} units
          </span>
          <span className="score-sub">
            {summary.stockoutPeriodsCount} stockout period{summary.stockoutPeriodsCount === 1 ? '' : 's'}
          </span>
        </div>
      </div>

      {/* Playback & Evolution Controls */}
      <SimulationControls
        isRunning={isRunning}
        onTogglePlay={handleTogglePlay}
        onStepForward={handleStepForward}
        onStepBackward={handleStepBackward}
        onRestart={handleRestart}
        playbackSpeed={playbackSpeed}
        onChangeSpeed={setPlaybackSpeed}
        currentPeriodIndex={currentPeriodIndex}
        totalPeriods={totalPeriods}
        onScrub={setCurrentPeriodIndex}
        timeStep={config.timeStep}
        onChangeTimeStep={handleTimeStepChange}
        duration={config.duration}
        onChangeDuration={handleDurationChange}
        demandGrowthRate={config.demandGrowthRatePercent}
        onChangeDemandGrowth={handleDemandGrowthChange}
        holdingCost={config.holdingCostPerUnit ?? 0}
        onChangeHoldingCost={handleHoldingCostChange}
      />

      {/* Main Content Layout: Charts on top, Historical Inspector below */}
      <div className="timeline-content-layout">
        <TimeSeriesCharts
          periods={simulationResult.periods}
          currentPeriodIndex={currentPeriodIndex}
          onSelectPeriod={setCurrentPeriodIndex}
          timeStep={config.timeStep}
        />

        <HistoricalInspector
          currentPeriod={currentPeriod}
          transition={transition}
          totalPeriods={totalPeriods}
          onStepForward={handleStepForward}
          onStepBackward={handleStepBackward}
        />
      </div>
    </div>
  );
};
