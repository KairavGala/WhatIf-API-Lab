import { useState, useMemo, useEffect, useCallback } from 'react';
import type { BusinessSupplyInputs, BusinessSupplyOutputs, PresetScenario } from './engine/types.js';
import {
  propagateBusinessSupply,
} from './engine/businessSupply.js';
import {
  loadScenarios,
  createScenario,
} from './engine/scenarios/storage.js';
import type { SavedScenario } from './engine/scenarios/types.js';
import { Navbar, type ActiveAppView } from './components/Navbar.js';
import { PresetBar } from './components/PresetBar.js';
import { KpiGrid } from './components/KpiGrid.js';
import { InputControls } from './components/InputControls.js';
import { DependencyVisualizer } from './components/DependencyVisualizer.js';
import { SystemOverview } from './components/SystemOverview.js';
import { AnalyticsView } from './components/AnalyticsView.js';
import { ScenarioHubView } from './components/scenarios/ScenarioHubView.js';
import { ComparisonView } from './components/comparison/ComparisonView.js';
import { SaveScenarioModal } from './components/scenarios/SaveScenarioModal.js';
import { ImportModal } from './components/scenarios/ImportModal.js';
import { TimeSimulationView } from './components/timeline/TimeSimulationView.js';
import { AiScenarioAssistant } from './components/ai/AiScenarioAssistant.js';
import { ContextualAssistantDrawer } from './components/ai/ContextualAssistantDrawer.js';
import {
  buildStaticSimulationContext,
  buildTimeSimulationContext,
  buildScenarioComparisonContext,
  buildAnalyticsContext,
} from './engine/ai/contextBuilder.js';
import { DEFAULT_SIMULATION_CONFIG } from './engine/timeline/index.js';
import { compareScenarios } from './engine/scenarios/comparison.js';
import type { SimulationRunConfig } from './engine/timeline/types.js';
import { M0LabView } from './components/M0LabView.js';
import { getDomain, DEFAULT_DOMAIN_ID, type DomainId } from './engine/domains/index.js';
import { DomainSelectorModal } from './components/domains/DomainSelectorModal.js';
import { OnboardingModal, hasCompletedOnboarding } from './components/onboarding/OnboardingModal.js';
import { WorkspaceGuideBanner } from './components/onboarding/WorkspaceGuideBanner.js';
import { ViewHeader } from './components/ViewHeader.js';

export default function App() {
  const [activeView, setActiveView] = useState<ActiveAppView>('workspace');
  const [activeDomainId, setActiveDomainId] = useState<DomainId>(DEFAULT_DOMAIN_ID);
  const activeDomain = useMemo(() => getDomain(activeDomainId), [activeDomainId]);
  const [isDomainSelectorOpen, setIsDomainSelectorOpen] = useState(false);
  const [isOnboardingOpen, setIsOnboardingOpen] = useState<boolean>(() => !hasCompletedOnboarding());

  const [inputs, setInputs] = useState<Record<string, number>>(() => ({
    ...activeDomain.baselineInputs,
  }));

  // Saved scenarios state & comparison selection
  const [scenarios, setScenarios] = useState<SavedScenario[]>(() => loadScenarios());
  const [selectedComparisonIds, setSelectedComparisonIds] = useState<string[]>(() => {
    const loaded = loadScenarios(DEFAULT_DOMAIN_ID);
    return loaded.slice(0, 3).map((s) => s.id);
  });
  const [loadedScenarioName, setLoadedScenarioName] = useState<string | null>('Standard Equilibrium');

  // Filtered scenarios for active domain
  const domainScenarios = useMemo(() => {
    return scenarios.filter((s) => (s.domainId || 'business_supply') === activeDomainId);
  }, [scenarios, activeDomainId]);

  // Modal dialog & Assistant drawer states
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  const [pendingTimeConfig, setPendingTimeConfig] = useState<SimulationRunConfig | null>(null);

  // Graph state: active selection & live propagation tracking
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [recalculatedNodeIds, setRecalculatedNodeIds] = useState<string[]>([]);
  const [affectedNodeIds, setAffectedNodeIds] = useState<string[]>([]);

  // Simulation outputs
  const [outputs, setOutputs] = useState<Record<string, any>>(() =>
    activeDomain.calculate(activeDomain.baselineInputs)
  );

  // Baseline outputs for comparison
  const baselineOutputs = useMemo(
    () => activeDomain.calculate(activeDomain.baselineInputs),
    [activeDomain]
  );

  // Live differential against baseline
  const diff = useMemo(
    () => activeDomain.computeDiff(outputs, baselineOutputs),
    [outputs, baselineOutputs, activeDomain]
  );

  // Check if current inputs differ from baseline
  const isModified = useMemo(() => {
    const base = activeDomain.baselineInputs;
    return Object.keys(base).some((k) => inputs[k] !== base[k]);
  }, [inputs, activeDomain]);

  // Compute active simulation context for M7 Contextual Assistant
  const activeAssistantContext = useMemo(() => {
    if (activeView === 'timeline') {
      const timeResult = activeDomain.timeSimulation.runSimulation({
        ...DEFAULT_SIMULATION_CONFIG,
        initialInputs: inputs as any,
      });
      return buildTimeSimulationContext(timeResult, 0);
    }
    if (activeView === 'comparison' && selectedComparisonIds.length >= 2) {
      const compared = domainScenarios.filter((s) => selectedComparisonIds.includes(s.id));
      if (compared.length >= 2 && compared.length <= 4) {
        const compResult = compareScenarios(compared);
        return buildScenarioComparisonContext(compared, compResult);
      }
    }
    if (activeView === 'analytics') {
      const insights = activeDomain.generateInsights(
        inputs,
        outputs,
        activeDomain.baselineInputs,
        baselineOutputs
      );
      return buildAnalyticsContext(inputs as any, outputs as any, baselineOutputs as any, insights);
    }

    return buildStaticSimulationContext(
      inputs as any,
      outputs as any,
      activeDomain.baselineInputs as any,
      baselineOutputs as any
    );
  }, [activeView, inputs, outputs, baselineOutputs, selectedComparisonIds, domainScenarios, activeDomain]);

  // Refresh scenarios list from persistence
  const refreshScenarios = useCallback(() => {
    const updated = loadScenarios();
    setScenarios(updated);
  }, []);

  // Domain selection handler
  const handleSelectDomain = useCallback((newDomainId: DomainId) => {
    setActiveDomainId(newDomainId);
    const newDomain = getDomain(newDomainId);
    const nextInputs = { ...newDomain.baselineInputs };
    setInputs(nextInputs);
    setOutputs(newDomain.calculate(nextInputs));
    setLoadedScenarioName(null);
    setSelectedNodeId(null);
    setRecalculatedNodeIds([]);
    setAffectedNodeIds([]);
    const activeDomainSaved = loadScenarios(newDomainId);
    setScenarios(loadScenarios());
    setSelectedComparisonIds(activeDomainSaved.slice(0, 3).map((s) => s.id));
  }, []);

  // Reset all to baseline
  const handleReset = useCallback(() => {
    const nextInputs = { ...activeDomain.baselineInputs };
    setInputs(nextInputs);
    setOutputs(activeDomain.calculate(nextInputs));
    setLoadedScenarioName(activeDomain.id === 'business_supply' ? 'Standard Equilibrium' : 'Baseline Preset');
    setRecalculatedNodeIds([]);
    setAffectedNodeIds([]);
  }, [activeDomain]);

  // Live topological propagation when a single input variable changes
  const handleInputChange = useCallback(
    (key: any, val: number) => {
      setInputs((prevInputs) => {
        const nextInputs = {
          ...prevInputs,
          [key]: val,
        };

        if (activeDomain.id === 'business_supply') {
          try {
            const { outputs: nextOutputs, propagation } = propagateBusinessSupply(
              [key as keyof BusinessSupplyInputs],
              outputs as BusinessSupplyOutputs,
              nextInputs as unknown as BusinessSupplyInputs
            );
            setOutputs(nextOutputs);
            setRecalculatedNodeIds(propagation.recalculatedNodeIds);
            setAffectedNodeIds(propagation.affectedNodeIds);
            return nextInputs;
          } catch {
            // fallback
          }
        }

        const nextOutputs = activeDomain.calculate(nextInputs);
        const downstream = activeDomain.graph.getTransitiveDownstream(key);
        setOutputs(nextOutputs);
        setRecalculatedNodeIds([key]);
        setAffectedNodeIds(downstream);
        return nextInputs;
      });
    },
    [outputs, activeDomain]
  );

  // Preset selection
  const handleSelectScenarioPreset = useCallback((scenario: PresetScenario) => {
    const scenarioInputs = { ...scenario.inputs };
    setInputs(scenarioInputs);
    setOutputs(activeDomain.calculate(scenarioInputs));
    setLoadedScenarioName(scenario.name || scenario.title);
    setRecalculatedNodeIds([]);
    setAffectedNodeIds([]);
  }, [activeDomain]);

  // Load a saved scenario into active simulation workspace (independent snapshot)
  const handleLoadSavedScenario = useCallback((scenario: SavedScenario) => {
    const sDomainId = scenario.domainId || 'business_supply';
    if (sDomainId !== activeDomainId) {
      setActiveDomainId(sDomainId);
    }
    const targetDomain = getDomain(sDomainId);
    const scenarioInputs = { ...scenario.inputs };
    setInputs(scenarioInputs);
    setOutputs(targetDomain.calculate(scenarioInputs));
    setLoadedScenarioName(scenario.name);
    setRecalculatedNodeIds([]);
    setAffectedNodeIds([]);
    setActiveView('workspace');
  }, [activeDomainId]);

  // Save active simulation state as new scenario snapshot
  const handleSaveScenario = useCallback(
    (name: string, description: string, category: string, color: string) => {
      createScenario(name, description, inputs, category, color, activeDomainId);
      refreshScenarios();
      setLoadedScenarioName(name);
    },
    [inputs, activeDomainId, refreshScenarios]
  );

  // Toggle scenario selection for multi-scenario comparison
  const handleToggleComparisonId = useCallback((id: string) => {
    setSelectedComparisonIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 4) {
        return prev;
      }
      return [...prev, id];
    });
  }, []);

  // Keyboard shortcut listener (Alt+R to reset, Esc to reset or clear selection)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && (e.key === 'r' || e.key === 'R')) {
        e.preventDefault();
        handleReset();
      } else if (e.key === 'Escape') {
        if (isSaveModalOpen) {
          setIsSaveModalOpen(false);
        } else if (isImportModalOpen) {
          setIsImportModalOpen(false);
        } else if (selectedNodeId) {
          setSelectedNodeId(null);
        } else if (isModified) {
          e.preventDefault();
          handleReset();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleReset, isModified, selectedNodeId, isSaveModalOpen, isImportModalOpen]);

  return (
    <div className="whatif-app">
      <Navbar
        onReset={handleReset}
        isModified={isModified}
        activeView={activeView}
        setActiveView={setActiveView}
        activeDomain={activeDomain}
        onOpenDomainSelector={() => setIsDomainSelectorOpen(true)}
        onOpenSaveModal={() => setIsSaveModalOpen(true)}
        onToggleAssistant={() => setIsAssistantOpen((prev) => !prev)}
        onOpenTour={() => setIsOnboardingOpen(true)}
        comparisonCount={selectedComparisonIds.length}
        activeScenarioName={loadedScenarioName}
      />

      <main className="main-content">
        <ViewHeader
          view={activeView}
          domain={activeDomain}
          loadedScenarioName={loadedScenarioName}
          isModified={isModified}
          onOpenDomainSelector={() => setIsDomainSelectorOpen(true)}
          onOpenSaveModal={() => setIsSaveModalOpen(true)}
          onOpenTour={() => setIsOnboardingOpen(true)}
          onReset={handleReset}
        />

        {/* VIEW 1: Simulation Workspace */}
        {activeView === 'workspace' && (
          <div className="workspace-container">
            <WorkspaceGuideBanner
              domain={activeDomain}
              onOpenTour={() => setIsOnboardingOpen(true)}
            />

            {/* AI Scenario Assistant */}
            <AiScenarioAssistant
              currentInputs={inputs as any}
              currentOutputs={outputs as any}
              domainId={activeDomainId}
              onApplyStaticInputs={(newInputs) => {
                setInputs(newInputs);
                setOutputs(activeDomain.calculate(newInputs));
                setLoadedScenarioName('AI Proposed Scenario');
                setRecalculatedNodeIds([]);
                setAffectedNodeIds([]);
              }}
              onApplyTimeConfig={(newConfig) => {
                setPendingTimeConfig(newConfig);
                setActiveView('timeline');
              }}
            />

            {/* Quick exploratory presets */}
            <PresetBar currentInputs={inputs} domain={activeDomain} onSelectScenario={handleSelectScenarioPreset} />

            {/* Live KPI Cards */}
            <KpiGrid
              outputs={outputs}
              diff={diff}
              domain={activeDomain}
              recalculatedNodeIds={recalculatedNodeIds}
              selectedNodeId={selectedNodeId}
              onSelectNode={setSelectedNodeId}
            />

            {/* Main Interactive Dual Layout */}
            <div className="workspace-split">
              <div className="split-left">
                <InputControls
                  inputs={inputs}
                  domain={activeDomain}
                  onChangeInput={handleInputChange}
                  onHoverVariable={(k) => setHoveredNodeId(k)}
                  hoveredVariable={hoveredNodeId}
                  selectedVariable={selectedNodeId}
                  onSelectVariable={setSelectedNodeId}
                />
              </div>

              <div className="split-right">
                <DependencyVisualizer
                  inputs={inputs}
                  outputs={outputs}
                  domain={activeDomain}
                  selectedNodeId={selectedNodeId}
                  onSelectNode={setSelectedNodeId}
                  hoveredNodeId={hoveredNodeId}
                  onHoverNode={setHoveredNodeId}
                  recalculatedNodeIds={recalculatedNodeIds}
                  affectedNodeIds={affectedNodeIds}
                  onChangeInput={handleInputChange}
                />
              </div>
            </div>

            {/* Systems Overview & Proof Log */}
            <SystemOverview inputs={inputs} outputs={outputs} domain={activeDomain} />
          </div>
        )}

        {/* VIEW 2: Time-Based Simulation & Dynamic Evolution */}
        {activeView === 'timeline' && (
          <TimeSimulationView
            activeWorkspaceInputs={inputs as any}
            onSwitchToWorkspace={() => setActiveView('workspace')}
            externalTimeConfig={pendingTimeConfig}
          />
        )}

        {/* VIEW 3: Scenario Hub */}
        {activeView === 'scenarios' && (
          <ScenarioHubView
            scenarios={domainScenarios}
            selectedComparisonIds={selectedComparisonIds}
            onToggleComparisonId={handleToggleComparisonId}
            onLoadScenario={handleLoadSavedScenario}
            onRefreshScenarios={refreshScenarios}
            onOpenSaveModal={() => setIsSaveModalOpen(true)}
            onOpenImportModal={() => setIsImportModalOpen(true)}
            onSwitchToComparison={() => setActiveView('comparison')}
          />
        )}

        {/* VIEW 3: Side-by-Side Comparison Workspace */}
        {activeView === 'comparison' && (
          <ComparisonView
            allScenarios={domainScenarios}
            selectedScenarioIds={selectedComparisonIds}
            onToggleScenarioId={handleToggleComparisonId}
            onLoadScenario={handleLoadSavedScenario}
            onSwitchToHub={() => setActiveView('scenarios')}
          />
        )}

        {/* VIEW 4: Advanced Visualisation & Analytics */}
        {activeView === 'analytics' && (
          <div className="analytics-container">
            <PresetBar currentInputs={inputs} domain={activeDomain} onSelectScenario={handleSelectScenarioPreset} />

            <AnalyticsView
              inputs={inputs as any}
              outputs={outputs as any}
              baselineOutputs={baselineOutputs as any}
              onSelectNode={(nodeId) => setSelectedNodeId(nodeId)}
              onSwitchToSimulation={() => setActiveView('workspace')}
            />
          </div>
        )}

        {/* VIEW 5: Preserved M0 Diagnostic Lab */}
        {activeView === 'm0-lab' && (
          <div className="lab-container">
            <M0LabView />
          </div>
        )}
      </main>

      {/* Save Scenario Modal Dialog */}
      {isSaveModalOpen && (
        <SaveScenarioModal
          currentInputs={inputs as any}
          onSave={handleSaveScenario}
          onClose={() => setIsSaveModalOpen(false)}
        />
      )}

      {/* Import Scenarios Modal Dialog */}
      {isImportModalOpen && (
        <ImportModal
          onSuccess={(imported) => {
            refreshScenarios();
            if (imported.length > 0) {
              handleLoadSavedScenario(imported[0]);
            }
          }}
          onClose={() => setIsImportModalOpen(false)}
        />
      )}

      {/* Domain Selection Modal Dialog */}
      <DomainSelectorModal
        isOpen={isDomainSelectorOpen}
        activeDomainId={activeDomainId}
        onSelectDomain={handleSelectDomain}
        onClose={() => setIsDomainSelectorOpen(false)}
      />

      {/* Contextual Simulation Intelligence Assistant Drawer */}
      <ContextualAssistantDrawer
        isOpen={isAssistantOpen}
        onClose={() => setIsAssistantOpen(false)}
        activeContext={activeAssistantContext}
        onTriggerRecommendation={(_prompt) => {
          setActiveView('workspace');
        }}
      />

      {/* Interactive Onboarding Tour Modal */}
      <OnboardingModal
        isOpen={isOnboardingOpen}
        activeDomainId={activeDomainId}
        onSelectDomain={handleSelectDomain}
        onClose={() => setIsOnboardingOpen(false)}
      />

      <footer className="whatif-footer">
        <div className="footer-content">
          <span>
            <strong>WhatIf</strong> &mdash; Multi-Domain System Simulation Platform &bull; M8 Multi-Domain Architecture
          </span>
          <span className="footer-meta">
            Operations &bull; Finance &bull; SaaS Economics &bull; Cloud Infrastructure &bull; Zero AI Hallucination
          </span>
        </div>
      </footer>
    </div>
  );
}
