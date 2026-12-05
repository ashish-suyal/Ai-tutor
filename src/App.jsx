import { useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Bot,
  Box,
  ChevronDown,
  ChevronUp,
  Code2,
  History,
  MessageSquare
} from 'lucide-react';
import { DEFAULT_PROBLEM_ID } from './data/binarySearchProblems.js';
import { applyTutorTurn, createInitialRunState } from './engine/tutorStateMachine.js';
import { useVoiceTutor } from './hooks/useVoiceTutor.js';
import { requestTutorEvaluation } from './services/tutorClient.js';
import {
  clearCompletedRuns,
  loadCompletedRuns,
  loadSelectedTheme,
  saveCompletedRun,
  saveSelectedTheme,
  THEMES
} from './utils/storage.js';
import { ArrayStage3D } from './components/ArrayStage3D.jsx';
import { Background3D } from './components/Background3D.jsx';
import { BinarySearchGraphs } from './components/BinarySearchGraphs.jsx';
import { CodeLabTab } from './components/CodeLabTab.jsx';
import { ConceptTab } from './components/ConceptTab.jsx';
import { RobotTutor3D } from './components/RobotTutor3D.jsx';
import { RoamingMiniBot } from './components/RoamingMiniBot.jsx';
import { RunHistoryTab } from './components/RunHistoryTab.jsx';
import { TutorRightRail } from './components/TutorRightRail.jsx';
import { TutorSession } from './components/TutorSession.jsx';
import { VisualLabTab } from './components/VisualLabTab.jsx';
import { VoiceTutorBar } from './components/VoiceTutorBar.jsx';

const NAV_TABS = [
  { id: 'tutor', label: 'Tutor Studio', icon: MessageSquare },
  { id: 'visual-lab', label: '3D Visual Lab', icon: Box },
  { id: 'concept', label: 'Concept Card', icon: BookOpen },
  { id: 'code', label: 'Code Lab', icon: Code2 },
  { id: 'history', label: 'Run History', icon: History }
];

export function App() {
  const [activeTab, setActiveTab] = useState('tutor');
  const [theme, setTheme] = useState(() => loadSelectedTheme());
  const voiceTutor = useVoiceTutor();
  const uiLang = voiceTutor.language === 'hi-IN' ? 'hi' : 'en';
  const [inspectAI, setInspectAI] = useState(false);
  const [showGraphs, setShowGraphs] = useState(false);
  const [isMobileDockOpen, setIsMobileDockOpen] = useState(true);
  const [activeProblemId, setActiveProblemId] = useState(DEFAULT_PROBLEM_ID);
  const [runState, setRunState] = useState(() => createInitialRunState(DEFAULT_PROBLEM_ID));
  const [inputValue, setInputValue] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [replayStep, setReplayStep] = useState(0);
  const [completedRuns, setCompletedRuns] = useState(() => loadCompletedRuns());

  function handleComposerLangChange(code) {
    voiceTutor.setLanguage(code === 'hi' ? 'hi-IN' : 'en-IN');
  }

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    saveSelectedTheme(theme);
  }, [theme]);

  async function processTurn({ forceShowSolution = false, overrideText = null } = {}) {
    if (isSubmitting || runState.status === 'completed' || runState.turnCount >= 3) {
      return;
    }

    const submittedText = forceShowSolution
      ? ''
      : typeof overrideText === 'string'
        ? overrideText
        : inputValue;
    setIsSubmitting(true);

    try {
      const { aiResponse, fallbackUsed, modelUsed } = await requestTutorEvaluation({
        learnerInput: submittedText,
        turnState: runState,
        forceShowSolution,
        language: voiceTutor.language,
        activeProblemId
      });

      const nextState = applyTutorTurn(runState, {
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

  function handleOpenAbsentLab() {
    setActiveTab('visual-lab');
    requestAnimationFrame(() => {
      document.getElementById('absent-target-visualizer')?.scrollIntoView?.({
        behavior: 'smooth',
        block: 'start'
      });
    });
  }

  function handleSelectProblem(nextProblemId) {
    voiceTutor.stop();
    setActiveProblemId(nextProblemId);
    setRunState(createInitialRunState(nextProblemId));
    setInputValue('');
    setReplayStep(0);
  }

  function handleStartNewRun() {
    voiceTutor.stop();
    setRunState(createInitialRunState(activeProblemId));
    setInputValue('');
    setReplayStep(0);
  }

  function handleClearHistory() {
    setCompletedRuns(clearCompletedRuns());
  }

  return (
    <div className="relative min-h-screen bg-transparent text-[var(--text-primary)]">
      {/* Unified 60fps Theme-Reactive 3D Canvas Background */}
      <Background3D activeTheme={theme} />

      {/* 64px Top Navigation Bar */}
      <header
        className="sticky top-0 z-30 min-h-16 border-b border-[var(--border-color)] backdrop-blur-md transition-colors duration-300"
        style={{ backgroundColor: 'var(--bg-navbar)' }}
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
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

          <nav
            role="tablist"
            aria-label="Workspace navigation"
            className="flex flex-wrap items-center gap-1"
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
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors"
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

          <div
            role="group"
            aria-label="Theme Switcher"
            className="inline-flex items-center rounded-full border border-[var(--border-color)] bg-[var(--bg-subtle)] p-0.5"
          >
            {THEMES.map((item) => {
              const isSelected = theme === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setTheme(item.id)}
                  className="rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors"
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
      </header>

      {/* Split-Screen Workspace: Left 3D Robot Dock + Right Main Website */}
      <main className="relative z-10 mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Sticky Dock (Robot 3D + Voice Controls) */}
          <aside className="lg:col-span-4" aria-label="3D Robot Tutor and Voice Dock">
            <div className="mb-3 lg:hidden">
              <button
                type="button"
                aria-expanded={isMobileDockOpen}
                onClick={() => setIsMobileDockOpen((v) => !v)}
                className="theme-btn flex w-full items-center justify-between rounded-2xl bg-[var(--bg-card)] px-4 py-2.5 text-xs font-bold text-[var(--text-primary)]"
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
              } space-y-4 lg:sticky lg:top-20 lg:block`}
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
          <div className="lg:col-span-8">
            {activeTab === 'tutor' && (
              <div className="space-y-5">
                <ArrayStage3D
                  isCompleted={runState.status === 'completed'}
                  stepIndex={replayStep}
                  onStepChange={setReplayStep}
                  checkpoints={runState.checkpoints}
                  lang={uiLang}
                  activeProblemId={activeProblemId}
                  onSelectProblem={handleSelectProblem}
                />

                <div className="flex justify-end">
                  <button
                    type="button"
                    aria-pressed={showGraphs}
                    onClick={() => setShowGraphs((v) => !v)}
                    className="theme-btn inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-card)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
                  >
                    <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{showGraphs ? 'Hide Graphs' : 'Show Graphs'}</span>
                  </button>
                </div>

                {showGraphs && (
                  <BinarySearchGraphs
                    isCompleted={runState.status === 'completed'}
                    replayStep={replayStep}
                    activeProblemId={activeProblemId}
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
                onSelectProblem={handleSelectProblem}
              />
            )}

            {activeTab === 'concept' && (
              <ConceptTab checkpoints={runState.checkpoints} voiceTutor={voiceTutor} />
            )}

            {activeTab === 'code' && (
              <CodeLabTab
                activeProblemId={activeProblemId}
                onSelectProblem={handleSelectProblem}
                lang={uiLang}
                voiceTutor={voiceTutor}
              />
            )}

            {activeTab === 'history' && (
              <RunHistoryTab runs={completedRuns} onClearHistory={handleClearHistory} />
            )}
          </div>
        </div>
      </main>

      <RoamingMiniBot />
    </div>
  );
}

export default App;
