const STORAGE_KEY = 'socraticstep_completed_runs_v1';
const THEME_STORAGE_KEY = 'socraticstep_theme_v1';
const MAX_STORED_RUNS = 20;

export const THEMES = [
  { id: 'positivus', label: 'Positivus 3D' },
  { id: 'obsidian', label: 'Obsidian 3D' },
  { id: 'study', label: 'Warm Study' }
];

export const VALID_THEME_IDS = new Set(THEMES.map((t) => t.id));
export const DEFAULT_THEME = 'positivus';

export function loadSelectedTheme() {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved && VALID_THEME_IDS.has(saved)) {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_THEME;
}

export function saveSelectedTheme(themeId) {
  const safeTheme = VALID_THEME_IDS.has(themeId) ? themeId : DEFAULT_THEME;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, safeTheme);
  } catch {
    // ignore storage errors
  }
  return safeTheme;
}

export function loadCompletedRuns() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCompletedRun(runState) {
  if (!runState || runState.status !== 'completed') return loadCompletedRuns();

  const checkpointsMetCount = Object.values(runState.checkpoints || {}).filter(Boolean).length;
  const entry = {
    id: `run-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    completedAt: runState.completedAt || new Date().toISOString(),
    outcome: runState.outcome,
    turnCount: runState.turnCount,
    hintCount: runState.hintCount,
    clarificationUsed: Boolean(runState.clarificationUsed),
    checkpointsMetCount,
    fallbackUsed: Boolean(runState.fallbackUsed),
    modelUsed: runState.modelUsed || 'gemini-4-hydrogen',
    detectedMisconception: runState.detectedMisconception || null,
    summaryRationale: runState.summaryRationale || '',
    nextStepRecommendation: runState.nextStepRecommendation || '',
    showReferenceSolution: Boolean(runState.showReferenceSolution),
    messages: (runState.messages || []).map((m) => ({
      id: m.id,
      role: m.role,
      action: m.action || null,
      content: m.content,
      turnNumber: m.turnNumber,
      hasMisconception: Boolean(m.hasMisconception)
    }))
  };

  try {
    const existing = loadCompletedRuns();
    const updated = [entry, ...existing].slice(0, MAX_STORED_RUNS);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return loadCompletedRuns();
  }
}

export function clearCompletedRuns() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
  return [];
}
