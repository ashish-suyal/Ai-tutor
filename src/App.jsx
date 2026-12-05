import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Bot,
  Box,
  ChevronDown,
  ChevronUp,
  Code2,
  Compass,
  Dices,
  History,
  MessageSquare,
  Play
} from 'lucide-react';
import {
  DEFAULT_PROBLEM_ID,
  generateBinarySearchProblem,
  getProblemById
} from './data/binarySearchProblems.js';
import { applyTutorTurn, createInitialRunState } from './engine/tutorStateMachine.js';
import { useVoiceTutor } from './hooks/useVoiceTutor.js';
import { requestTutorEvaluation } from './services/tutorClient.js';
import {
  clearCompletedRuns,
  clearGeneratedProblems,
  loadCompletedRuns,
  loadGeneratedProblems,
  loadOnboardingDismissed,
  loadSelectedThemePreference,
  resolveEffectiveTheme,
  saveCompletedRun,
  saveGeneratedProblem,
  saveOnboardingDismissed,
  saveSelectedTheme,
  THEMES
} from './utils/storage.js';
import { ArrayStage3D } from './components/ArrayStage3D.jsx';
import { BinarySearchGraphs } from './components/BinarySearchGraphs.jsx';
import { CodeLabTab } from './components/CodeLabTab.jsx';
import { ConceptTab } from './components/ConceptTab.jsx';
import { JudgeDemoBar } from './components/JudgeDemoBar.jsx';
import { OnboardingGuide } from './components/OnboardingGuide.jsx';
import { QuestionGeneratorBar } from './components/QuestionGeneratorBar.jsx';
import { RobotTutor3D } from './components/RobotTutor3D.jsx';
import { RunHistoryTab } from './components/RunHistoryTab.jsx';
import { TutorRightRail } from './components/TutorRightRail.jsx';
import { TutorSession } from './components/TutorSession.jsx';
import { VisualLabTab } from './components/VisualLabTab.jsx';
import { VoiceTutorBar } from './components/VoiceTutorBar.jsx';

const Background3D = lazy(() =>
  import('./components/Background3D.jsx').then((m) => ({ default: m.Background3D }))
);
const RoamingMiniBot = lazy(() =>
  import('./components/RoamingMiniBot.jsx').then((m) => ({ default: m.RoamingMiniBot }))
);

const NAV_TABS = [
  { id: 'tutor', label: 'Tutor Studio', icon: MessageSquare },
  { id: 'visual-lab', label: '3D Visual Lab', icon: Box },
  { id: 'concept', label: 'Concept Card', icon: BookOpen },
  { id: 'code', label: 'Code Lab', icon: Code2 },
  { id: 'history', label: 'Run History', icon: History }
];

export function App() {
  const [activeTab, setActiveTab] = useState('tutor');
  const [themePreference, setThemePreference] = useState(() => loadSelectedThemePreference());
  const [systemTick, setSystemTick] = useState(0);
  const effectiveTheme = resolveEffectiveTheme(themePreference);

  const voiceTutor = useVoiceTutor();
  const uiLang = voiceTutor.language === 'hi-IN' ? 'hi' : 'en';
  const [inspectAI, setInspectAI] = useState(false);
  const [showGraphs, setShowGraphs] = useState(false);
  const [showGenerator, setShowGenerator] = useState(false);
  const [isMobileDockOpen, setIsMobileDockOpen] = useState(true);

  const [showOnboarding, setShowOnboarding] = useState(() => !loadOnboardingDismissed());
  const [onboardingStep, setOnboardingStep] = useState(0);

  const [showJudgeDemo, setShowJudgeDemo] = useState(false);
  const [judgeDemoStep, setJudgeDemoStep] = useState(0);

  const [activeProblemId, setActiveProblemId] = useState(DEFAULT_PROBLEM_ID);
  const [problemSpec, setProblemSpec] = useState(null);
  const [generatedProblems, setGeneratedProblems] = useState(() => loadGeneratedProblems());

  const [runState, setRunState] = useState(() => createInitialRunState(DEFAULT_PROBLEM_ID));
  const [inputValue, setInputValue] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serviceNotice, setServiceNotice] = useState(null);
  const [replayStep, setReplayStep] = useState(0);
  const [completedRuns, setCompletedRuns] = useState(() => loadCompletedRuns());

  const handleComposerLangChange = useCallback(
    (code) => {
      voiceTutor.setLanguage(code === 'hi' ? 'hi-IN' : 'en-IN');
    },
    [voiceTutor]
  );

  // Persist theme preference & sync OS dark/light preference listener
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', effectiveTheme);
    saveSelectedTheme(themePreference);
  }, [themePreference, effectiveTheme, systemTick]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return undefined;
    }
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onSystemChange = () => setSystemTick((t) => t + 1);
    mq.addEventListener?.('change', onSystemChange);
    return () => mq.removeEventListener?.('change', onSystemChange);
  }, []);

  async function processTurn({
    forceShowSolution = false,
    overrideText = null,
    targetState = runState
  } = {}) {
    if (isSubmitting || targetState.status === 'completed' || targetState.turnCount >= 3) {
      return;
    }

    const submittedText = forceShowSolution
      ? ''
      : typeof overrideText === 'string'
        ? overrideText
        : inputValue;
    setIsSubmitting(true);

    try {
      const { aiResponse, fallbackUsed, modelUsed, serviceNotice: nextNotice } =
        await requestTutorEvaluation({
          learnerInput: submittedText,
          turnState: targetState,
          forceShowSolution,
          language: voiceTutor.language,
          activeProblemId: targetState.activeProblemId,
          problemSpec: targetState.problemSpec
        });

      setServiceNotice(nextNotice || null);

      const nextState = applyTutorTurn(targetState, {
        learnerInput: submittedText,
        aiResponse,
        forceShowSolution,
        fallbackUsed,
        modelUsed
      });

      setRunState(nextState);
      if (!forceShowSolution && typeof overrideText !== 'string') {
        setInputValue('');
      }
      if (nextState.status === 'completed') {
        const updatedRuns = saveCompletedRun(nextState);
        setCompletedRuns(updatedRuns);
        setReplayStep(0);
      }

      if (voiceTutor.autoSpeak) {
        const lastTutorMsg = [...(nextState.messages || [])]
          .reverse()
          .find((m) => m.role === 'tutor');
        if (lastTutorMsg) {
          const spoken =
            nextState.status === 'completed'
              ? `${lastTutorMsg.content} ${nextState.summaryRationale} ${nextState.nextStepRecommendation}`
              : lastTutorMsg.content;
          voiceTutor.speak(spoken, lastTutorMsg.id);
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  const handleOpenAbsentLab = useCallback(() => {
    setActiveTab('visual-lab');
    requestAnimationFrame(() => {
      document.getElementById('absent-target-visualizer')?.scrollIntoView?.({
        behavior: 'smooth',
        block: 'start'
      });
    });
  }, []);

  const handleSelectProblem = useCallback(
    (nextProblemOrId) => {
      voiceTutor.stop();
      setServiceNotice(null);
      const resolved = getProblemById(nextProblemOrId);
      setActiveProblemId(resolved.id);
      setProblemSpec(resolved.isGenerated ? resolved : null);
      setRunState(createInitialRunState(resolved.isGenerated ? resolved : resolved.id));
      setInputValue('');
      setReplayStep(0);
    },
    [voiceTutor]
  );

  const handleGenerateProblem = useCallback(
    (difficulty) => {
      const generated = generateBinarySearchProblem(difficulty);
      const updated = saveGeneratedProblem(generated);
      setGeneratedProblems(updated);
      handleSelectProblem(generated);
    },
    [handleSelectProblem]
  );

  const handleClearGenerated = useCallback(() => {
    setGeneratedProblems(clearGeneratedProblems());
    if (problemSpec) {
      handleSelectProblem(DEFAULT_PROBLEM_ID);
    }
  }, [problemSpec, handleSelectProblem]);

  const handleStartNewRun = useCallback(() => {
    voiceTutor.stop();
    setServiceNotice(null);
    setRunState(createInitialRunState(problemSpec || activeProblemId));
    setInputValue('');
    setReplayStep(0);
  }, [voiceTutor, problemSpec, activeProblemId]);

  const handleClearHistory = useCallback(() => {
    setCompletedRuns(clearCompletedRuns());
  }, []);

  const handleDismissOnboarding = useCallback(() => {
    setShowOnboarding(false);
    saveOnboardingDismissed(true);
  }, []);

  const handleReplayOnboarding = useCallback(() => {
    setOnboardingStep(0);
    setShowOnboarding(true);
  }, []);

  async function handleExecuteJudgeDemoStep(stepId) {
    if (stepId === 'problem') {
      setActiveTab('tutor');
      handleSelectProblem(DEFAULT_PROBLEM_ID);
      return;
    }

    if (stepId === 'ai_tutor') {
      setActiveTab('tutor');
      setInspectAI(true);
      const freshState = createInitialRunState(DEFAULT_PROBLEM_ID);
      setActiveProblemId(DEFAULT_PROBLEM_ID);
      setProblemSpec(null);
      setRunState(freshState);
      const demoAttempt = 'Start at low = 0, high = 8. Mid = 4 (array[4] = 23). Found target.';
      await processTurn({ overrideText: demoAttempt, targetState: freshState });
      return;
    }

    if (stepId === 'voice') {
      setActiveTab('tutor');
      voiceTutor.setAutoSpeak(true);
      if (voiceTutor.isSupported) {
        voiceTutor.speak(
          'Binary Search starts with low = 0 and high = 8. Each step halves the sorted array around mid.',
          'judge-demo-voice'
        );
      } else {
        setServiceNotice({
          type: 'network',
          message:
            'Browser speech synthesis is unavailable in this environment; visual robot mouth/chest equalizer animations remain active.'
        });
      }
      return;
    }

    if (stepId === 'trace_eval') {
      setActiveTab('tutor');
      const freshState = createInitialRunState(DEFAULT_PROBLEM_ID);
      setActiveProblemId(DEFAULT_PROBLEM_ID);
      setProblemSpec(null);
      setRunState(freshState);
      const fullTrace =
        'Initial bounds: low = 0, high = 8. Iteration 1: mid = 4, array[4] = 23 < 31 so low = 5. Iteration 2: mid = 6, array[6] = 38 > 31 so high = 5. Iteration 3: mid = 5, array[5] = 31. Target found at final index 5 after 3 middle elements inspected.';
      await processTurn({ overrideText: fullTrace, targetState: freshState });
      return;
    }

    if (stepId === 'analytics') {
      setActiveTab('history');
    }
  }

  return (
    <div className="relative min-h-screen overflow-x-clip bg-transparent text-[var(--text-primary)]">
      {/* Unified 60fps Theme-Reactive 3D Canvas Background (Lazy Loaded) */}
      <Suspense fallback={null}>
        <Background3D activeTheme={effectiveTheme} />
      </Suspense>

      {/* Top Navigation Bar */}
      <header
        className="sticky top-0 z-30 min-h-16 border-b border-[var(--border-color)] backdrop-blur-md transition-colors duration-300"
        style={{ backgroundColor: 'var(--bg-navbar)' }}
      >
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-3 py-2.5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="relative h-7 w-7 shrink-0" aria-hidden="true">
                <div
                  className="absolute inset-0 translate-x-0.5 translate-y-0.5 rotate-6 rounded-md border border-[var(--border-color)]"
                  style={{ backgroundColor: 'var(--accent-bg)' }}
                />
                <div className="relative flex h-full w-full -rotate-6 items-center justify-center rounded-md border border-[var(--border-color)] bg-[#191A23]">
                  <span
                    className="h-2.5 w-2.5 rotate-45 rounded-[2px]"
                    style={{ backgroundColor: 'var(--accent-bg)' }}
                  />
                </div>
              </div>
              <span className="font-heading text-base font-bold tracking-tight text-[var(--text-primary)]">
                SocraticStep
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handleReplayOnboarding}
                aria-label="Open onboarding guide"
                className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
              >
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Guide</span>
              </button>

              <button
                type="button"
                aria-pressed={showJudgeDemo}
                onClick={() => {
                  setJudgeDemoStep(0);
                  setShowJudgeDemo((prev) => !prev);
                }}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--border-color)] px-2.5 py-1 text-[11px] font-bold transition-colors"
                style={
                  showJudgeDemo
                    ? { backgroundColor: 'var(--accent-bg)', color: 'var(--accent-text)' }
                    : { backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)' }
                }
              >
                <Play className="h-3 w-3" aria-hidden="true" />
                <span>1-Min Judge Demo</span>
              </button>

              <div
                role="group"
                aria-label="Theme Switcher"
                className="inline-flex items-center rounded-full border border-[var(--border-color)] bg-[var(--bg-subtle)] p-0.5"
              >
                {THEMES.map((item) => {
                  const isSelected = themePreference === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={isSelected}
                      title={`${item.label} (${item.mode})`}
                      onClick={() => setThemePreference(item.id)}
                      className="min-h-[30px] rounded-full px-2 py-1 text-[11px] font-semibold transition-colors sm:px-2.5"
                      style={
                        isSelected
                          ? { backgroundColor: 'var(--cta-bg)', color: 'var(--cta-text)' }
                          : { color: 'var(--text-muted)' }
                      }
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Scrollable Touch-Friendly Workspace Tabs */}
          <nav
            role="tablist"
            aria-label="Workspace navigation"
            className="no-scrollbar flex items-center gap-1 overflow-x-auto pb-0.5"
          >
            {NAV_TABS.map((tab) => {
              const Icon = tab.icon;
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(tab.id)}
                  className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors"
                  style={
                    isSelected
                      ? {
                          backgroundColor: 'var(--accent-bg)',
                          color: 'var(--accent-text)',
                          border: '1.5px solid var(--border-color)'
                        }
                      : {
                          color: 'var(--text-primary)',
                          border: '1.5px solid transparent'
                        }
                  }
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{tab.label}</span>
                  {tab.id === 'history' && completedRuns.length > 0 && (
                    <span
                      aria-hidden="true"
                      className="rounded-full bg-[#191A23] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white"
                    >
                      {completedRuns.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Split-Screen Workspace: Left 3D Robot Dock + Right Main Website */}
      <main className="relative z-10 mx-auto max-w-7xl px-3 py-5 sm:px-6 sm:py-6">
        <div className="mb-5 space-y-4">
          <JudgeDemoBar
            isOpen={showJudgeDemo}
            stepIndex={judgeDemoStep}
            onStepChange={setJudgeDemoStep}
            onExecuteStep={handleExecuteJudgeDemoStep}
            onClose={() => setShowJudgeDemo(false)}
            isBusy={isSubmitting}
          />

          <OnboardingGuide
            isOpen={showOnboarding && !showJudgeDemo}
            stepIndex={onboardingStep}
            onStepChange={setOnboardingStep}
            onDismiss={handleDismissOnboarding}
          />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Sticky Dock (Robot 3D + Voice Controls) */}
          <aside className="lg:col-span-4" aria-label="3D Robot Tutor and Voice Dock">
            <div className="mb-3 lg:hidden">
              <button
                type="button"
                aria-expanded={isMobileDockOpen}
                onClick={() => setIsMobileDockOpen((v) => !v)}
                className="theme-btn flex min-h-[40px] w-full items-center justify-between rounded-2xl bg-[var(--bg-card)] px-4 py-2.5 text-xs font-bold text-[var(--text-primary)]"
              >
                <span className="inline-flex items-center gap-2">
                  <Bot className="h-4 w-4" aria-hidden="true" />
                  3D Robot Tutor &amp; Voice Controls
                </span>
                {isMobileDockOpen ? (
                  <ChevronUp className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>

            <div
              className={`${
                isMobileDockOpen ? 'block' : 'hidden'
              } space-y-4 lg:sticky lg:top-28 lg:block`}
            >
              <RobotTutor3D
                runState={runState}
                isSubmitting={isSubmitting}
                voiceTutor={voiceTutor}
              />
              <VoiceTutorBar voiceTutor={voiceTutor} />
            </div>
          </aside>

          {/* Right Column: Main Multi-Tab SocraticStep Website */}
          <div className="min-w-0 lg:col-span-8">
            {activeTab === 'tutor' && (
              <div className="space-y-5">
                <ArrayStage3D
                  isCompleted={runState.status === 'completed'}
                  stepIndex={replayStep}
                  onStepChange={setReplayStep}
                  lang={uiLang}
                  activeProblemId={activeProblemId}
                  problemSpec={problemSpec}
                  generatedProblems={generatedProblems}
                  onSelectProblem={handleSelectProblem}
                />

                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    aria-pressed={showGenerator}
                    onClick={() => setShowGenerator((v) => !v)}
                    className="theme-btn theme-btn-secondary inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold"
                  >
                    <Dices className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{showGenerator ? 'Hide Generator' : 'Random Question Generator'}</span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={showGraphs}
                    onClick={() => setShowGraphs((v) => !v)}
                    className="theme-btn theme-btn-secondary inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold"
                  >
                    <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{showGraphs ? 'Hide Graphs' : 'Show Graphs'}</span>
                  </button>
                </div>

                {showGenerator && (
                  <QuestionGeneratorBar
                    activeProblemId={activeProblemId}
                    generatedProblems={generatedProblems}
                    onGenerate={handleGenerateProblem}
                    onSelectProblem={handleSelectProblem}
                    onClearGenerated={handleClearGenerated}
                  />
                )}

                {showGraphs && (
                  <BinarySearchGraphs
                    isCompleted={runState.status === 'completed'}
                    replayStep={replayStep}
                    activeProblemId={activeProblemId}
                    problemSpec={problemSpec}
                  />
                )}

                <TutorSession
                  runState={runState}
                  inputValue={inputValue}
                  onInputChange={setInputValue}
                  onSubmitTurn={(overrideText) =>
                    processTurn({ forceShowSolution: false, overrideText })
                  }
                  onShowSolution={() => processTurn({ forceShowSolution: true })}
                  isSubmitting={isSubmitting}
                  lang={uiLang}
                  onLanguageChange={handleComposerLangChange}
                  inspectAI={inspectAI}
                  voiceTutor={voiceTutor}
                  activeProblemId={activeProblemId}
                  problemSpec={problemSpec}
                  serviceNotice={serviceNotice}
                  onDismissNotice={() => setServiceNotice(null)}
                />

                <TutorRightRail
                  runState={runState}
                  onStartNewRun={handleStartNewRun}
                  onOpenAbsentLab={handleOpenAbsentLab}
                  inspectAI={inspectAI}
                  onToggleInspectAI={() => setInspectAI((prev) => !prev)}
                  lang={uiLang}
                  voiceTutor={voiceTutor}
                />
              </div>
            )}

            {activeTab === 'visual-lab' && (
              <VisualLabTab
                isCompleted={runState.status === 'completed'}
                replayStep={replayStep}
                onReplayStepChange={setReplayStep}
                checkpoints={runState.checkpoints}
                lang={uiLang}
                activeProblemId={activeProblemId}
                problemSpec={problemSpec}
                generatedProblems={generatedProblems}
                onSelectProblem={handleSelectProblem}
              />
            )}

            {activeTab === 'concept' && (
              <ConceptTab checkpoints={runState.checkpoints} voiceTutor={voiceTutor} />
            )}

            {activeTab === 'code' && (
              <CodeLabTab
                activeProblemId={activeProblemId}
                problemSpec={problemSpec}
                generatedProblems={generatedProblems}
                onSelectProblem={handleSelectProblem}
                lang={uiLang}
                voiceTutor={voiceTutor}
              />
            )}

            {activeTab === 'history' && (
              <RunHistoryTab
                runs={completedRuns}
                onClearHistory={handleClearHistory}
                onGoToTutor={() => setActiveTab('tutor')}
              />
            )}
          </div>
        </div>
      </main>

      <Suspense fallback={null}>
        <RoamingMiniBot />
      </Suspense>
    </div>
  );
}

export default App;
