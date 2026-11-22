import { useState, useEffect } from 'react';

interface HealthData {
  ok: boolean;
  service: string;
  runtime: { nodeVersion: string; platform: string };
  gemini: { configured: boolean; baseUrl: string };
  timeouts: { upstreamTimeoutMs: number; backendTimeoutMs: number; frontendTimeoutMs: number };
}

export default function App() {
  // Health State
  const [health, setHealth] = useState<HealthData | null>(null);
  const [healthStatus, setHealthStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [healthError, setHealthError] = useState<string>('');

  // Models State
  const [models, setModels] = useState<unknown>(null);
  const [modelsStatus, setModelsStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [modelsError, setModelsError] = useState<string>('');

  // AI Test State
  const [selectedModel, setSelectedModel] = useState<string>('gemini-3.5-flash-lite');
  const [aiTestPrompt, setAiTestPrompt] = useState<string>('Hello! Respond with: WhatIf M0 connection verified.');
  const [aiTestResult, setAiTestResult] = useState<unknown>(null);
  const [aiTestStatus, setAiTestStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [aiTestError, setAiTestError] = useState<string>('');

  // Interpret Test State
  const [interpretPrompt, setInterpretPrompt] = useState<string>(
    'Increase the product price to 600 and increase the marketing budget to 20000.'
  );
  const [interpretResult, setInterpretResult] = useState<unknown>(null);
  const [interpretStatus, setInterpretStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [interpretError, setInterpretError] = useState<string>('');

  // Simulation Test State
  const [simulationResult, setSimulationResult] = useState<unknown>(null);
  const [simulationStatus, setSimulationStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [simulationError, setSimulationError] = useState<string>('');

  const fetchHealth = async () => {
    setHealthStatus('loading');
    setHealthError('');
    try {
      const res = await fetch('/api/health');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || `HTTP ${res.status}`);
      setHealth(data);
      setHealthStatus('success');
    } catch (err: unknown) {
      setHealthStatus('error');
      setHealthError((err as Error).message);
    }
  };

  const fetchModels = async () => {
    setModelsStatus('loading');
    setModelsError('');
    try {
      const res = await fetch('/api/models');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || `HTTP ${res.status}`);
      setModels(data);
      setModelsStatus('success');
    } catch (err: unknown) {
      setModelsStatus('error');
      setModelsError((err as Error).message);
    }
  };

  const runAiTest = async () => {
    setAiTestStatus('loading');
    setAiTestError('');
    try {
      const res = await fetch('/api/ai-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: selectedModel, prompt: aiTestPrompt }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || `HTTP ${res.status}`);
      setAiTestResult(data);
      setAiTestStatus('success');
    } catch (err: unknown) {
      setAiTestStatus('error');
      setAiTestError((err as Error).message);
    }
  };

  const runInterpretTest = async () => {
    setInterpretStatus('loading');
    setInterpretError('');
    try {
      const res = await fetch('/api/interpret-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: selectedModel, prompt: interpretPrompt }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || `HTTP ${res.status}`);
      setInterpretResult(data);
      setInterpretStatus('success');
    } catch (err: unknown) {
      setInterpretStatus('error');
      setInterpretError((err as Error).message);
    }
  };

  const runSimulationTest = async (proposalPayload?: unknown) => {
    setSimulationStatus('loading');
    setSimulationError('');
    try {
      const bodyPayload = proposalPayload
        ? { proposal: proposalPayload }
        : { directChanges: [{ variable_id: 'product_price', value: 600 }] };

      const res = await fetch('/api/simulation-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || `HTTP ${res.status}`);
      setSimulationResult(data);
      setSimulationStatus('success');
    } catch (err: unknown) {
      setSimulationStatus('error');
      setSimulationError((err as Error).message);
    }
  };

  useEffect(() => {
    fetchHealth();
  }, []);

  return (
    <div className="container">
      <header>
        <h1>
          WhatIf <span className="badge-m0">M0 Lab</span>
        </h1>
        <p className="tagline">&ldquo;Change one thing. See what happens to everything else.&rdquo;</p>
      </header>

      <div className="philosophy-banner">
        <strong>Deterministic Simulation Principle:</strong> The simulation engine calculates. AI interprets, assists,
        and explains. AI must never become the source of truth for numerical simulation results.
      </div>

      <div className="grid">
        {/* Panel 1: Backend Health */}
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">1. Backend Health &amp; Configuration</h2>
            <button className="btn" onClick={fetchHealth} disabled={healthStatus === 'loading'}>
              {healthStatus === 'loading' ? 'Checking...' : 'Check Health'}
            </button>
          </div>
          <div className="meta-row">
            <span>Status: <strong className={`status-tag status-${healthStatus}`}>{healthStatus}</strong></span>
            {health && (
              <>
                <span>Node: <strong>{health.runtime.nodeVersion}</strong></span>
                <span>
                  API Key Configured:{' '}
                  <strong className={`status-tag status-${health.gemini.configured ? 'success' : 'error'}`}>
                    {health.gemini.configured ? 'YES (configured)' : 'NO (missing in .env.local)'}
                  </strong>
                </span>
              </>
            )}
          </div>
          {healthError && <p className="status-tag status-error">{healthError}</p>}
          {health && <pre>{JSON.stringify(health, null, 2)}</pre>}
        </section>

        {/* Panel 2: Model Discovery */}
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">2. Gemini Model Discovery</h2>
            <button className="btn" onClick={fetchModels} disabled={modelsStatus === 'loading'}>
              {modelsStatus === 'loading' ? 'Querying...' : 'List Models'}
            </button>
          </div>
          <div className="meta-row">
            <span>Status: <strong className={`status-tag status-${modelsStatus}`}>{modelsStatus}</strong></span>
          </div>
          {modelsError && <p className="status-tag status-error">{modelsError}</p>}
          {models ? <pre>{JSON.stringify(models, null, 2)}</pre> : <p style={{ color: 'var(--text-muted)' }}>Click &quot;List Models&quot; to discover available models from Gemini REST API.</p>}
        </section>

        {/* Panel 3: Real Generation Test */}
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">3. Actual AI Generation Test</h2>
            <button className="btn" onClick={runAiTest} disabled={aiTestStatus === 'loading'}>
              {aiTestStatus === 'loading' ? 'Generating...' : 'Run Generation Test'}
            </button>
          </div>
          <div className="form-group">
            <label>Model Identifier</label>
            <input
              type="text"
              className="input-text"
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>Prompt</label>
            <input
              type="text"
              className="input-text"
              value={aiTestPrompt}
              onChange={(e) => setAiTestPrompt(e.target.value)}
            />
          </div>
          <div className="meta-row">
            <span>Status: <strong className={`status-tag status-${aiTestStatus}`}>{aiTestStatus}</strong></span>
          </div>
          {aiTestError && <p className="status-tag status-error">{aiTestError}</p>}
          {aiTestResult ? <pre>{JSON.stringify(aiTestResult, null, 2)}</pre> : null}
        </section>

        {/* Panel 4: Structured Interpretation Test */}
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">4. Structured Scenario Interpretation &amp; Validation</h2>
            <button className="btn" onClick={runInterpretTest} disabled={interpretStatus === 'loading'}>
              {interpretStatus === 'loading' ? 'Interpreting...' : 'Run Interpretation Test'}
            </button>
          </div>
          <div className="form-group">
            <label>User Request (Natural Language)</label>
            <textarea
              className="input-textarea"
              value={interpretPrompt}
              onChange={(e) => setInterpretPrompt(e.target.value)}
            />
          </div>
          <div className="meta-row">
            <span>Status: <strong className={`status-tag status-${interpretStatus}`}>{interpretStatus}</strong></span>
          </div>
          {interpretError && <p className="status-tag status-error">{interpretError}</p>}
          {interpretResult ? (
            <>
              <pre>{JSON.stringify(interpretResult, null, 2)}</pre>
              {/* @ts-expect-error dynamic response check */}
              {interpretResult?.proposal && (
                <div style={{ marginTop: '12px' }}>
                  <button
                    className="btn"
                    style={{ background: 'var(--success)' }}
                    // @ts-expect-error dynamic proposal pass
                    onClick={() => runSimulationTest(interpretResult.proposal)}
                  >
                    Pass Validated Proposal to Deterministic Simulation Engine &rarr;
                  </button>
                </div>
              )}
            </>
          ) : null}
        </section>

        {/* Panel 5: Deterministic Simulation Engine */}
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">5. Deterministic Simulation Handoff</h2>
            <button className="btn" onClick={() => runSimulationTest()} disabled={simulationStatus === 'loading'}>
              {simulationStatus === 'loading' ? 'Calculating...' : 'Run Baseline Simulation Test'}
            </button>
          </div>
          <div className="meta-row">
            <span>Status: <strong className={`status-tag status-${simulationStatus}`}>{simulationStatus}</strong></span>
          </div>
          {simulationError && <p className="status-tag status-error">{simulationError}</p>}
          {simulationResult ? <pre>{JSON.stringify(simulationResult, null, 2)}</pre> : null}
        </section>
      </div>
    </div>
  );
}
