const STORAGE_KEY = 'socraticstep_completed_runs_v1';
const THEME_STORAGE_KEY = 'socraticstep_theme_v1';
const ONBOARDING_STORAGE_KEY = 'socraticstep_onboarding_dismissed_v1';
const GENERATED_PROBLEMS_KEY = 'socraticstep_generated_problems_v1';
const MAX_STORED_RUNS = 20;
const MAX_GENERATED_PROBLEMS = 8;

export const THEMES = [
  { id: 'positivus', label: 'Positivus 3D', mode: 'Light' },
  { id: 'obsidian', label: 'Obsidian 3D', mode: 'Dark' },
  { id: 'study', label: 'Warm Study', mode: 'Light' },
  { id: 'system', label: 'System', mode: 'Auto' }
];

export const VALID_THEME_PREFS = new Set(THEMES.map((t) => t.id));
export const VALID_THEME_IDS = new Set(['positivus', 'obsidian', 'study']);
export const DEFAULT_THEME = 'positivus';

export function detectSystemTheme() {
  try {
    if (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: dark)')?.matches
    ) {
      return 'obsidian';
    }
  } catch {
    // ignore media query errors
  }
  return 'positivus';
}

export function resolveEffectiveTheme(preference) {
  if (preference === 'system') {
    return detectSystemTheme();
  }
  if (VALID_THEME_IDS.has(preference)) {
    return preference;
  }
  return DEFAULT_THEME;
}

export function loadSelectedThemePreference() {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved && VALID_THEME_PREFS.has(saved)) {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return detectSystemTheme() === 'obsidian' ? 'system' : DEFAULT_THEME;
}

export function loadSelectedTheme() {
  return resolveEffectiveTheme(loadSelectedThemePreference());
}

export function saveSelectedTheme(themePref) {
  const safePref = VALID_THEME_PREFS.has(themePref) ? themePref : DEFAULT_THEME;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, safePref);
  } catch {
    // ignore storage errors
  }
  return safePref;
}

export function loadOnboardingDismissed() {
  try {
    return window.localStorage.getItem(ONBOARDING_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveOnboardingDismissed(dismissed) {
  try {
    window.localStorage.setItem(ONBOARDING_STORAGE_KEY, dismissed ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
  return Boolean(dismissed);
}

export function loadGeneratedProblems() {
  try {
    const raw = window.localStorage.getItem(GENERATED_PROBLEMS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveGeneratedProblem(problem) {
  if (!problem || !Array.isArray(problem.array)) return loadGeneratedProblems();
  try {
    const existing = loadGeneratedProblems();
    const filtered = existing.filter((p) => p.id !== problem.id);
    const updated = [problem, ...filtered].slice(0, MAX_GENERATED_PROBLEMS);
    window.localStorage.setItem(GENERATED_PROBLEMS_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return loadGeneratedProblems();
  }
}

export function clearGeneratedProblems() {
  try {
    window.localStorage.removeItem(GENERATED_PROBLEMS_KEY);
  } catch {
    // ignore storage errors
  }
  return [];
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
    activeProblemId: runState.activeProblemId || 'official-31',
    problemLabel: runState.problemSpec?.label || null,
    difficulty: runState.problemSpec?.difficulty || null,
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

export function computeLearningProgress(runs = []) {
  const list = Array.isArray(runs) ? runs : [];
  const runsCount = list.length;
  const questionsSolved = list.filter(
    (r) => r.outcome === 'Demonstrated Understanding'
  ).length;
  const developingCount = list.filter((r) => r.outcome === 'Developing').length;
  const gettingStartedCount = list.filter((r) => r.outcome === 'Getting Started').length;
  const totalHintsUsed = list.reduce((sum, r) => sum + (Number(r.hintCount) || 0), 0);
  const checkpointsCompleted = list.reduce(
    (sum, r) => sum + (Number(r.checkpointsMetCount) || 0),
    0
  );
  const totalCheckpointsPossible = runsCount * 5;
  const accuracyPercent =
    totalCheckpointsPossible > 0
      ? Math.round((checkpointsCompleted / totalCheckpointsPossible) * 100)
      : 0;

  let learningStreak = 0;
  for (const run of list) {
    if (
      run.outcome === 'Demonstrated Understanding' ||
      run.outcome === 'Developing'
    ) {
      learningStreak += 1;
    } else {
      break;
    }
  }

  return {
    runsCount,
    questionsSolved,
    developingCount,
    gettingStartedCount,
    totalHintsUsed,
    checkpointsCompleted,
    totalCheckpointsPossible,
    accuracyPercent,
    learningStreak
  };
}
