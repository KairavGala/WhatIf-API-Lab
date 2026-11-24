/**
 * WhatIf Scenario Persistence & Storage Engine
 * Handles schema-validated local storage persistence, memory fallback, and JSON export/import.
 */

import type { BusinessSupplyInputs } from '../types.js';
import { BASELINE_BUSINESS_SUPPLY_INPUTS } from '../businessSupply.js';
import { PRESET_SCENARIOS } from '../scenarios.js';
import type { SavedScenario, ScenarioExportEnvelope } from './types.js';
import { getDomain, isValidDomainId } from '../domains/index.js';
import type { DomainId } from '../domains/types.js';

export const SCENARIO_STORAGE_KEY = 'whatif_scenarios_v1';
export const CURRENT_SCHEMA_VERSION = 1;

export const SCENARIO_PALETTE = [
  '#38bdf8', // Cyan
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#a855f7', // Purple
  '#ef4444', // Rose
  '#06b6d4', // Teal
  '#ec4899', // Pink
  '#84cc16', // Lime
];

/**
 * In-memory fallback cache for environments where window.localStorage is not accessible (e.g. Node tests).
 */
let inMemoryStorage: string | null = null;

function getRawStorage(): string | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(SCENARIO_STORAGE_KEY);
    }
  } catch {
    // Fall back to memory
  }
  return inMemoryStorage;
}

function setRawStorage(value: string): boolean {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(SCENARIO_STORAGE_KEY, value);
    }
    inMemoryStorage = value;
    return true;
  } catch (err: unknown) {
    inMemoryStorage = value;
    if (err instanceof Error && (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED')) {
      console.warn('Storage quota exceeded. Falling back to in-memory caching.', err);
    }
    return false;
  }
}

/**
 * Generates initial starter scenarios seeded from presets.
 */
export function getDefaultStarterScenarios(domainId: DomainId = 'business_supply'): SavedScenario[] {
  const now = new Date().toISOString();
  if (domainId === 'business_supply') {
    return PRESET_SCENARIOS.map((preset, idx) => ({
      id: preset.id === 'baseline' ? 'baseline' : `scenario-preset-${preset.id}`,
      name: preset.title,
      description: preset.summary,
      category:
        preset.id === 'baseline'
          ? 'Equilibrium'
          : preset.id === 'supply_crunch' || preset.id === 'cost_inflation'
          ? 'Stress Test'
          : 'Strategy',
      domainId: 'business_supply',
      isBaseline: preset.id === 'baseline',
      isFavorite: preset.id === 'baseline',
      createdAt: now,
      updatedAt: now,
      inputs: { ...preset.inputs },
      color: SCENARIO_PALETTE[idx % SCENARIO_PALETTE.length],
    }));
  }

  const domain = getDomain(domainId);
  return domain.presets.map((preset, idx) => ({
    id: idx === 0 ? `${domainId}-baseline` : `scenario-${domainId}-${preset.id}`,
    name: preset.name || preset.title,
    description: preset.description || preset.summary,
    category: preset.category || 'Strategy',
    domainId,
    isBaseline: idx === 0,
    isFavorite: idx === 0,
    createdAt: now,
    updatedAt: now,
    inputs: { ...preset.inputs },
    color: SCENARIO_PALETTE[idx % SCENARIO_PALETTE.length],
  }));
}

/**
 * Validates whether an object conforms to SavedScenario structure.
 */
export function validateSavedScenario(candidate: unknown): SavedScenario {
  if (!candidate || typeof candidate !== 'object') {
    throw new Error('Scenario must be an object');
  }

  const c = candidate as Partial<SavedScenario>;

  if (typeof c.id !== 'string' || c.id.trim() === '') {
    throw new Error('Scenario is missing a valid id');
  }
  if (typeof c.name !== 'string' || c.name.trim() === '') {
    throw new Error('Scenario is missing a valid name');
  }
  if (typeof c.description !== 'string') {
    c.description = '';
  }
  if (typeof c.category !== 'string') {
    c.category = 'General';
  }
  if (typeof c.color !== 'string') {
    c.color = SCENARIO_PALETTE[0];
  }

  const domainId: DomainId = c.domainId && isValidDomainId(c.domainId) ? c.domainId : 'business_supply';
  c.domainId = domainId;

  c.isBaseline = Boolean(c.isBaseline);
  c.isFavorite = Boolean(c.isFavorite);
  c.createdAt = typeof c.createdAt === 'string' ? c.createdAt : new Date().toISOString();
  c.updatedAt = typeof c.updatedAt === 'string' ? c.updatedAt : new Date().toISOString();

  // Validate inputs for the active domain
  const domain = getDomain(domainId);
  c.inputs = domain.validateInputs(c.inputs as any);

  return c as SavedScenario;
}

/**
 * Loads scenarios from persistence.
 * If domainId is provided, returns scenarios filtered to that domain (seeding if empty).
 * If omitted, loads all scenarios across all domains.
 */
export function loadScenarios(domainId?: DomainId): SavedScenario[] {
  const raw = getRawStorage();
  if (!raw) {
    const defaults = getDefaultStarterScenarios(domainId || 'business_supply');
    saveScenarios(defaults);
    return defaults;
  }

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) && (!parsed || !Array.isArray(parsed.scenarios))) {
      throw new Error('Stored scenario data is not an array or envelope');
    }

    const items = Array.isArray(parsed) ? parsed : parsed.scenarios;
    const validated: SavedScenario[] = [];

    for (const item of items) {
      try {
        validated.push(validateSavedScenario(item));
      } catch {
        // Skip invalid items
      }
    }

    // Domain-filtered retrieval
    if (domainId) {
      const filtered = validated.filter((s) => (s.domainId || 'business_supply') === domainId);
      if (filtered.length === 0) {
        const starters = getDefaultStarterScenarios(domainId);
        validated.push(...starters);
        saveScenarios(validated);
        return starters;
      }
      return filtered;
    }

    // Ensure business_supply baseline scenario is always present for legacy
    const hasBaseline = validated.some((s) => s.isBaseline && (s.domainId || 'business_supply') === 'business_supply');
    if (!hasBaseline) {
      const now = new Date().toISOString();
      validated.unshift({
        id: 'baseline',
        name: 'Standard Equilibrium',
        description: 'Healthy operational baseline with balanced supply and demand.',
        category: 'Equilibrium',
        domainId: 'business_supply',
        isBaseline: true,
        isFavorite: true,
        createdAt: now,
        updatedAt: now,
        inputs: { ...BASELINE_BUSINESS_SUPPLY_INPUTS },
        color: SCENARIO_PALETTE[0],
      });
      saveScenarios(validated);
    }

    return validated;
  } catch (parseError) {
    // On corrupt JSON, preserve raw data in backup without destroying existing storage
    try {
      if (typeof window !== 'undefined' && window.localStorage && raw) {
        window.localStorage.setItem('whatif_scenarios_corrupted_backup', raw);
      }
    } catch {
      // ignore
    }
    console.error('Failed to parse scenario storage. Preserving raw data in backup and returning starters in-memory.', parseError);
    return getDefaultStarterScenarios(domainId || 'business_supply');
  }
}

/**
 * Saves scenario array to persistence.
 */
export function saveScenarios(scenarios: SavedScenario[]): boolean {
  try {
    const validated = scenarios.map((s) => validateSavedScenario(s));
    return setRawStorage(JSON.stringify(validated));
  } catch {
    return false;
  }
}

/**
 * Creates and persists a new scenario from input snapshot.
 */
export function createScenario(
  name: string,
  description: string,
  inputs: Record<string, number> | BusinessSupplyInputs,
  category = 'Exploration',
  color?: string,
  domainId: DomainId = 'business_supply'
): SavedScenario {
  const cleanName = name.trim() || 'Untitled Scenario';
  const domain = getDomain(domainId);
  const validatedInputs = domain.validateInputs(inputs as any);
  const scenarios = loadScenarios(); // load all

  const id = `scenario-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const now = new Date().toISOString();
  const pickedColor = color || SCENARIO_PALETTE[scenarios.length % SCENARIO_PALETTE.length];

  const newScenario: SavedScenario = {
    id,
    name: cleanName,
    description: description.trim(),
    category: category.trim() || 'Exploration',
    domainId,
    isBaseline: false,
    isFavorite: false,
    createdAt: now,
    updatedAt: now,
    inputs: { ...validatedInputs },
    color: pickedColor,
  };

  scenarios.push(newScenario);
  saveScenarios(scenarios);
  return newScenario;
}

/**
 * Duplicates an existing scenario.
 */
export function duplicateScenario(scenarioId: string): SavedScenario {
  const scenarios = loadScenarios();
  const target = scenarios.find((s) => s.id === scenarioId);
  if (!target) {
    throw new Error(`Scenario not found: ${scenarioId}`);
  }

  const id = `scenario-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const now = new Date().toISOString();
  const nextColor = SCENARIO_PALETTE[(scenarios.length + 1) % SCENARIO_PALETTE.length];

  const copy: SavedScenario = {
    ...target,
    id,
    name: `[Copy] ${target.name}`,
    domainId: target.domainId || 'business_supply',
    isBaseline: false,
    createdAt: now,
    updatedAt: now,
    inputs: { ...target.inputs },
    color: nextColor,
  };

  scenarios.push(copy);
  saveScenarios(scenarios);
  return copy;
}

/**
 * Updates an existing scenario. (Baseline cannot have isBaseline disabled).
 */
export function updateScenario(
  scenarioId: string,
  updates: Partial<Omit<SavedScenario, 'id' | 'createdAt'>>
): SavedScenario {
  const scenarios = loadScenarios();
  const idx = scenarios.findIndex((s) => s.id === scenarioId);
  if (idx === -1) {
    throw new Error(`Scenario not found: ${scenarioId}`);
  }

  const current = scenarios[idx];
  const domainId = current.domainId || 'business_supply';
  const domain = getDomain(domainId);

  const updated: SavedScenario = {
    ...current,
    ...updates,
    id: current.id,
    createdAt: current.createdAt,
    updatedAt: new Date().toISOString(),
    isBaseline: current.isBaseline ? true : Boolean(updates.isBaseline),
  };

  if (updates.inputs) {
    updated.inputs = domain.validateInputs(updates.inputs as any);
  }

  scenarios[idx] = validateSavedScenario(updated);
  saveScenarios(scenarios);
  return scenarios[idx];
}

/**
 * Deletes a scenario. Baseline scenario is protected from deletion.
 */
export function deleteScenario(scenarioId: string): boolean {
  const scenarios = loadScenarios();
  const target = scenarios.find((s) => s.id === scenarioId);
  if (!target) return false;
  if (target.isBaseline) {
    throw new Error('The original baseline scenario is protected and cannot be deleted.');
  }

  const filtered = scenarios.filter((s) => s.id !== scenarioId);
  saveScenarios(filtered);
  return true;
}

/**
 * Toggles the favorite status of a scenario.
 */
export function toggleFavorite(scenarioId: string): boolean {
  const scenarios = loadScenarios();
  const target = scenarios.find((s) => s.id === scenarioId);
  if (!target) return false;

  target.isFavorite = !target.isFavorite;
  target.updatedAt = new Date().toISOString();
  saveScenarios(scenarios);
  return target.isFavorite;
}

/**
 * Exports scenario data as formatted JSON.
 */
export function exportScenariosJson(scenarioIds?: string[], domainId?: DomainId): string {
  const all = loadScenarios();
  let selected = scenarioIds && scenarioIds.length > 0
    ? all.filter((s) => scenarioIds.includes(s.id))
    : all;

  if (domainId) {
    selected = selected.filter((s) => (s.domainId || 'business_supply') === domainId);
  }

  const activeDomain = getDomain(domainId || 'business_supply');

  const envelope: ScenarioExportEnvelope = {
    version: CURRENT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    app: 'WhatIf',
    domainId: activeDomain.id,
    domain: activeDomain.id === 'business_supply' ? 'Business & Supply' : activeDomain.name,
    scenarios: selected,
  };

  return JSON.stringify(envelope, null, 2);
}

/**
 * Imports scenarios from a JSON string, validating schema and input boundaries.
 */
export function importScenariosJson(jsonString: string, targetDomainId?: DomainId): {
  imported: SavedScenario[];
  errors: string[];
} {
  const errors: string[] = [];
  const imported: SavedScenario[] = [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonString);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { imported: [], errors: [`Invalid JSON syntax: ${msg}`] };
  }

  let candidates: unknown[] = [];
  if (Array.isArray(parsed)) {
    candidates = parsed;
  } else if (parsed && typeof parsed === 'object' && Array.isArray((parsed as Record<string, unknown>).scenarios)) {
    candidates = (parsed as Record<string, unknown>).scenarios as unknown[];
  } else if (parsed && typeof parsed === 'object') {
    candidates = [parsed];
  } else {
    return { imported: [], errors: ['JSON does not contain a scenario or list of scenarios.'] };
  }

  const existing = loadScenarios();
  const existingIds = new Set(existing.map((s) => s.id));
  const now = new Date().toISOString();

  for (let i = 0; i < candidates.length; i++) {
    try {
      const candidateObj = candidates[i] as Record<string, any>;
      if (candidateObj && typeof candidateObj === 'object' && !candidateObj.domainId && (parsed as any)?.domainId) {
        candidateObj.domainId = (parsed as any).domainId;
      }
      const valid = validateSavedScenario(candidates[i]);

      if (targetDomainId && valid.domainId !== targetDomainId) {
        throw new Error(
          `Cross-domain import rejected: Scenario "${valid.name}" belongs to domain "${valid.domainId}", not target domain "${targetDomainId}"`
        );
      }

      // If ID collides, assign fresh unique ID unless it's baseline
      let finalId = valid.id;
      if (existingIds.has(finalId) && !valid.isBaseline) {
        finalId = `scenario-imported-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      }

      const cleanScenario: SavedScenario = {
        ...valid,
        id: finalId,
        isBaseline: false, // Imported scenarios cannot overwrite core baseline
        updatedAt: now,
      };

      existing.push(cleanScenario);
      existingIds.add(finalId);
      imported.push(cleanScenario);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`Item ${i + 1}: ${msg}`);
    }
  }

  if (imported.length > 0) {
    saveScenarios(existing);
  }

  return { imported, errors };
}

/**
 * Resets storage back to default starter presets (useful for tests and full resets).
 */
export function resetScenariosStorage(): SavedScenario[] {
  const defaults = getDefaultStarterScenarios();
  saveScenarios(defaults);
  return defaults;
}
