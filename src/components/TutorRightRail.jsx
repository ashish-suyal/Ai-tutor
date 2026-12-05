import { memo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Box,
  Check,
  CheckCircle2,
  Circle,
  ClipboardCopy,
  Cpu,
  RotateCcw,
  ScanSearch,
  Shield,
  ShieldAlert,
  Square,
  Volume2
} from 'lucide-react';
import { CONCEPT_CARD } from '../data/conceptCard.js';
import {
  DEFAULT_PROBLEM_ID,
  computeBinarySearchTrace,
  getProblemById
} from '../data/binarySearchProblems.js';
import { UI_COPY } from '../data/i18n.js';
import { getMaxHints } from '../engine/tutorStateMachine.js';
import { OutcomeBadge } from './Badge.jsx';

function ActiveEngineBadge({ runState }) {
  if (runState.fallbackUsed || runState.modelUsed === 'fallback') {
    return (
      <span
        role="status"
        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-color)] px-2.5 py-0.5 text-xs font-semibold"
        style={{ backgroundColor: 'var(--badge-hint-bg)', color: 'var(--badge-hint-text)' }}
      >
        <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
        Fallback Evaluator Active
      </span>
    );
  }

  if (runState.modelUsed === 'gemini-3.8-flash') {
    return (
      <span
        role="status"
        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-color)] px-2.5 py-0.5 text-xs font-semibold"
        style={{ backgroundColor: 'var(--badge-hint-bg)', color: 'var(--badge-hint-text)' }}
      >
        <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
        Gemini 3.8 Flash
      </span>
    );
  }

  return (
    <span
      role="status"
      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-color)] px-2.5 py-0.5 text-xs font-semibold"
      style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-primary)' }}
    >
      <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
      Gemini 4 Hydrogen
    </span>
  );
}

function buildStudyReceiptMarkdown(runState) {
  const problem = getProblemById(
    runState.problemSpec || runState.activeProblemId || DEFAULT_PROBLEM_ID
  );
  const trace = computeBinarySearchTrace(problem.array, problem.target);
  const rows = trace.iterations.map(
    (r) =>
      `| ${r.iteration} | ${r.low} | ${r.high} | ${r.mid} | ${r.midValue} | ${r.comparison} -> ${r.update} |`
  );
  return [
    '# SocraticStep Study Receipt — Binary Search',
    '',
    `- **Outcome:** ${runState.outcome}`,
    `- **Turns Used:** ${runState.turnCount} / 3`,
    `- **Hints Used:** ${runState.hintCount}`,
    `- **Rationale:** ${runState.summaryRationale}`,
    `- **Next Step:** ${runState.nextStepRecommendation}`,
    '',
    `## Worked Reference Trace ([${problem.array.join(', ')}], Target = ${problem.target})`,
    '| Iteration | Low | High | Mid | Array[Mid] | Decision |',
    '| --- | --- | --- | --- | --- | --- |',
    ...(rows.length > 0 ? rows : ['| 0 | 0 | -1 | — | — | Empty array -> return -1 |']),
    '',
    `Target element: ${problem.target} | Found at index: ${trace.found ? trace.finalIndex : -1} | Middle elements inspected: ${trace.inspectionsCount} | Search successful: ${trace.found ? 'Yes' : 'No'}`
  ].join('\n');
}

export const TutorRightRail = memo(function TutorRightRail({
  runState,
  onStartNewRun,
  onOpenAbsentLab,
  inspectAI = false,
  onToggleInspectAI,
  lang = 'en',
  voiceTutor = null
}) {
  const [copied, setCopied] = useState(false);
  const maxHints = getMaxHints(runState);
  const telemetryCopy = (UI_COPY[lang] || UI_COPY.en).telemetry;
  const summaryCopy = (UI_COPY[lang] || UI_COPY.en).summary;
  const completedCheckpointsCount = CONCEPT_CARD.pinnedProblem.requiredPoints.filter((pt) =>
    Boolean(runState.checkpoints?.[pt.key])
  ).length;
  const checkpointPercent = Math.round((completedCheckpointsCount / 5) * 100);

  async function handleCopyReceipt() {
    const markdown = buildStudyReceiptMarkdown(runState);
    try {
      await navigator.clipboard?.writeText(markdown);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors in restricted environments
    }
  }

  return (
    <section className="space-y-4" aria-label="Live Telemetry and Understanding Panel">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* 1. Live Guardrail Telemetry Card */}
        <section className="theme-card-subtle p-4 sm:p-5" aria-label="Live Guardrail Telemetry">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[var(--text-primary)]">
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            Live Guardrails
          </span>
          <ActiveEngineBadge runState={runState} />
        </div>

        <div className="grid grid-cols-3 gap-2 font-mono text-xs">
          <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-2.5 text-center">
            <span className="block text-[10px] uppercase text-[var(--text-muted)]">
              {telemetryCopy.turn}
            </span>
            <span className="mt-0.5 block text-sm font-bold text-[var(--text-primary)]">
              {runState.turnCount} / 3
            </span>
          </div>
          <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-2.5 text-center">
            <span className="block text-[10px] uppercase text-[var(--text-muted)]">
              {telemetryCopy.hints}
            </span>
            <span className="mt-0.5 block text-sm font-bold text-[var(--text-primary)]">
              {runState.hintCount} / {maxHints}
            </span>
          </div>
          <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-2.5 text-center">
            <span className="block text-[10px] uppercase text-[var(--text-muted)]">
              Clarify
            </span>
            <span className="mt-0.5 block text-xs font-bold text-[var(--text-primary)]">
              {runState.clarificationUsed ? telemetryCopy.used : telemetryCopy.ready}
            </span>
          </div>
        </div>

        {onToggleInspectAI && (
          <div className="mt-3 flex items-center justify-between rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] px-3 py-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
              <ScanSearch className="h-3.5 w-3.5" aria-hidden="true" />
              Inspect AI
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={inspectAI}
              aria-label="Inspect AI"
              onClick={onToggleInspectAI}
              className="rounded-full border border-[var(--border-color)] px-2.5 py-0.5 font-mono text-[11px] font-bold transition-colors"
              style={
                inspectAI
                  ? { backgroundColor: 'var(--accent-bg)', color: 'var(--accent-text)' }
                  : { backgroundColor: 'var(--bg-subtle)', color: 'var(--text-muted)' }
              }
            >
              {inspectAI ? 'ON' : 'OFF'}
            </button>
          </div>
        )}
      </section>

      {/* 2. 5-Checkpoint Progress Card */}
      <section className="theme-card p-4 sm:p-5" aria-label="5-Checkpoint Progress">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">
            5-Checkpoint Progress
          </h2>
          <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
            {completedCheckpointsCount} / 5 ({checkpointPercent}%)
          </span>
        </div>

        {/* Animated Checkpoint Progress Bar */}
        <div
          className="mb-3 h-2 w-full overflow-hidden rounded-full border border-[var(--border-color)] bg-[var(--bg-subtle)]"
          role="progressbar"
          aria-valuenow={checkpointPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="5-Checkpoint completion progress"
        >
          <div
            className="progress-bar-fill h-full rounded-full"
            style={{
              width: `${checkpointPercent}%`,
              backgroundColor: 'var(--accent-bg)'
            }}
          />
        </div>

        <ul className="space-y-2">
          {CONCEPT_CARD.pinnedProblem.requiredPoints.map((pt) => {
            const met = Boolean(runState.checkpoints?.[pt.key]);
            return (
              <li
                key={pt.key}
                className="flex items-center gap-2.5 rounded-xl border border-[var(--border-color)] px-3 py-2 text-xs font-medium"
                style={{
                  backgroundColor: met ? 'var(--badge-verified-bg)' : 'var(--bg-subtle)',
                  color: met ? 'var(--badge-verified-text)' : 'var(--text-primary)'
                }}
              >
                {met ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Circle className="h-4 w-4 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                )}
                <span>{pt.label}</span>
              </li>
            );
          })}
        </ul>

        {runState.hintCount === 0 && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-dashed border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 text-[11px] font-medium text-[var(--text-muted)]">
            <Award className="h-3.5 w-3.5 shrink-0 text-[var(--text-primary)]" aria-hidden="true" />
            <span>No hints used yet — stay on track for Demonstrated Understanding.</span>
          </div>
        )}

        {runState.detectedMisconception && (
          <div
            role="status"
            className="mt-3 flex items-start gap-2 rounded-xl border border-[var(--border-color)] p-3 text-xs font-semibold"
            style={{
              backgroundColor: 'var(--badge-coral-bg)',
              color: 'var(--badge-coral-text)'
            }}
          >
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              Detected Misconception: {runState.detectedMisconception}
            </span>
          </div>
        )}
      </section>
      </div>

      {/* 3. Understanding Summary Card (appears on completion) */}
      {runState.status === 'completed' && (
        <section
          className="theme-card animate-success-pop p-4 sm:p-5"
          aria-label="Understanding Summary"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] pb-3">
            <div className="flex items-center gap-2">
              <h2
                className="rounded-md px-2 py-0.5 text-xs font-bold"
                style={{ backgroundColor: 'var(--accent-bg)', color: 'var(--accent-text)' }}
              >
                {summaryCopy.heading}
              </h2>
              {voiceTutor?.isSupported && (
                <button
                  type="button"
                  onClick={() => {
                    if (
                      voiceTutor.isSpeaking &&
                      voiceTutor.speakingId === 'understanding-summary'
                    ) {
                      voiceTutor.stop();
                    } else {
                      voiceTutor.speak(
                        `${runState.outcome}. ${runState.summaryRationale}. ${runState.nextStepRecommendation}`,
                        'understanding-summary'
                      );
                    }
                  }}
                  aria-label={
                    voiceTutor.isSpeaking &&
                    voiceTutor.speakingId === 'understanding-summary'
                      ? 'Stop summary audio'
                      : 'Listen to Understanding Summary'
                  }
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--border-color)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text-primary)]"
                >
                  {voiceTutor.isSpeaking &&
                  voiceTutor.speakingId === 'understanding-summary' ? (
                    <>
                      <Square className="h-2.5 w-2.5" aria-hidden="true" />
                      Stop
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-3 w-3" aria-hidden="true" />
                      Listen
                    </>
                  )}
                </button>
              )}
            </div>
            <OutcomeBadge outcome={runState.outcome} />
          </div>

          <div className="mt-3 space-y-3 text-xs">
            <div>
              <h3 className="font-bold uppercase tracking-wide text-[var(--text-muted)]">
                {summaryCopy.rationale}
              </h3>
              <p className="mt-1 leading-relaxed text-[var(--text-primary)]">
                {runState.summaryRationale}
              </p>
            </div>

            <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] p-3">
              <h3 className="flex items-center gap-1 font-bold uppercase tracking-wide text-[var(--text-primary)]">
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                {summaryCopy.nextStep}
              </h3>
              <p className="mt-1 leading-relaxed text-[var(--text-primary)]">
                {runState.nextStepRecommendation}
              </p>

              {runState.outcome === 'Demonstrated Understanding' && onOpenAbsentLab && (
                <button
                  type="button"
                  onClick={onOpenAbsentLab}
                  className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] px-3 py-1 text-[11px] font-bold text-[var(--text-primary)] hover:opacity-85"
                >
                  <Box className="h-3 w-3" aria-hidden="true" />
                  Trace Absent Target in 3D Lab
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleCopyReceipt}
              className="theme-btn inline-flex w-full items-center justify-center gap-1.5 rounded-2xl bg-[var(--bg-card)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Copied Study Receipt
                </>
              ) : (
                <>
                  <ClipboardCopy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy Study Receipt
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onStartNewRun}
              className="theme-btn inline-flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold"
              style={{ backgroundColor: 'var(--accent-bg)', color: 'var(--accent-text)' }}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              {summaryCopy.startNewRun}
            </button>
          </div>
        </section>
      )}
    </section>
  );
});
