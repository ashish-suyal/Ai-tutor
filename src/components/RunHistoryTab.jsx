import { memo, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Flame,
  History,
  Lightbulb,
  Target,
  Trash2
} from 'lucide-react';
import { computeLearningProgress } from '../utils/storage.js';
import { ActionBadge, OutcomeBadge } from './Badge.jsx';

export const RunHistoryTab = memo(function RunHistoryTab({ runs, onClearHistory, onGoToTutor = null }) {
  const [expandedId, setExpandedId] = useState(null);
  const progress = useMemo(() => computeLearningProgress(runs), [runs]);

  return (
    <div className="space-y-6" aria-label="Run History Dashboard">
      {/* Top KPI Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-[var(--text-primary)]" aria-hidden="true" />
          <h2
            className="rounded-md px-2.5 py-0.5 text-base font-bold"
            style={{ backgroundColor: 'var(--accent-bg)', color: 'var(--accent-text)' }}
          >
            Anonymous Run History
          </h2>
        </div>

        {runs.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            aria-label="Clear History"
            className="theme-btn theme-btn-secondary inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear History
          </button>
        )}
      </div>

      {/* Aggregate Learning Progress Cards */}
      <section aria-label="Learning Progress Analytics" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <div className="theme-card p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
            <span>Accuracy %</span>
            <Target className="h-3.5 w-3.5 text-[var(--text-primary)]" aria-hidden="true" />
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-[var(--text-primary)]">
            {progress.accuracyPercent}%
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
            <div
              className="progress-bar-fill h-full rounded-full"
              style={{
                width: `${progress.accuracyPercent}%`,
                backgroundColor: 'var(--accent-bg)'
              }}
            />
          </div>
        </div>

        <div className="theme-card p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
            <span>Questions Solved</span>
            <Award className="h-3.5 w-3.5 text-[var(--text-primary)]" aria-hidden="true" />
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-[var(--text-primary)]">
            {progress.questionsSolved}
          </div>
          <span className="mt-1 block font-mono text-[11px] text-[var(--text-muted)]">
            Zero-hint mastery runs
          </span>
        </div>

        <div className="theme-card p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
            <span>Hints Used</span>
            <Lightbulb className="h-3.5 w-3.5 text-[var(--text-primary)]" aria-hidden="true" />
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-[var(--text-primary)]">
            {progress.totalHintsUsed}
          </div>
          <span className="mt-1 block font-mono text-[11px] text-[var(--text-muted)]">
            Across {progress.runsCount} runs
          </span>
        </div>

        <div className="theme-card p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
            <span>Learning Streak</span>
            <Flame className="h-3.5 w-3.5 text-[var(--text-primary)]" aria-hidden="true" />
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-[var(--text-primary)]">
            {progress.learningStreak}
          </div>
          <span className="mt-1 block font-mono text-[11px] text-[var(--text-muted)]">
            Consecutive active solves
          </span>
        </div>

        <div className="theme-card col-span-2 p-4 sm:col-span-1">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
            <span>Checkpoints</span>
            <CheckCircle2 className="h-3.5 w-3.5 text-[var(--text-primary)]" aria-hidden="true" />
          </div>
          <div className="mt-1 font-mono text-xl font-bold text-[var(--text-primary)]">
            {progress.checkpointsCompleted} / {progress.totalCheckpointsPossible || 5}
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
            <div
              className="progress-bar-fill h-full rounded-full"
              style={{
                width: `${progress.accuracyPercent}%`,
                backgroundColor: 'var(--accent-bg)'
              }}
            />
          </div>
        </div>
      </section>

      {/* Run Outcome Distribution Strip */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        <div className="theme-card-subtle p-4">
          <span className="text-xs font-semibold text-[var(--text-muted)]">Total Runs</span>
          <div className="mt-1 font-mono text-2xl font-bold text-[var(--text-primary)]">
            {runs.length}
          </div>
        </div>
        <div className="theme-card p-4">
          <span className="text-xs font-semibold text-[var(--text-muted)]">
            Demonstrated Understanding
          </span>
          <div className="mt-1 font-mono text-2xl font-bold text-[var(--text-primary)]">
            {progress.questionsSolved}
          </div>
        </div>
        <div className="theme-card p-4">
          <span className="text-xs font-semibold text-[var(--text-muted)]">Developing</span>
          <div className="mt-1 font-mono text-2xl font-bold text-[var(--text-primary)]">
            {progress.developingCount}
          </div>
        </div>
        <div className="theme-card p-4">
          <span className="text-xs font-semibold text-[var(--text-muted)]">Getting Started</span>
          <div className="mt-1 font-mono text-2xl font-bold text-[var(--text-primary)]">
            {progress.gettingStartedCount}
          </div>
        </div>
      </div>

      {/* Responsive Card Grid of Past Runs or Rich Empty State */}
      {runs.length === 0 ? (
        <section
          aria-label="No progress yet"
          className="theme-card-subtle flex flex-col items-start gap-3 p-6 text-sm text-[var(--text-muted)] sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <h3 className="font-bold text-[var(--text-primary)]">No progress recorded yet</h3>
            <p className="mt-1 text-xs leading-relaxed">
              Complete your first Binary Search trace in Tutor Studio to unlock real-time Accuracy
              %, Learning Streak, checkpoint progress bars, and inspectable transcripts.
            </p>
          </div>
          {onGoToTutor && (
            <button
              type="button"
              onClick={onGoToTutor}
              className="theme-btn theme-btn-cta inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
            >
              <span>Start Tracing Now</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {runs.map((run) => {
            const isExpanded = expandedId === run.id;
            const messages = run.messages || [];

            return (
              <article key={run.id} className="theme-card flex flex-col gap-3 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <OutcomeBadge outcome={run.outcome} />
                  <span className="font-mono text-xs text-[var(--text-muted)]">
                    {new Date(run.completedAt).toLocaleString([], {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </span>
                </div>

                {run.problemLabel && (
                  <div className="font-mono text-[11px] font-semibold text-[var(--text-primary)]">
                    {run.problemLabel}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-[var(--text-primary)]">
                  <span>Turns: {run.turnCount}/3</span>
                  <span>Hints: {run.hintCount}</span>
                  <span>Points: {run.checkpointsMetCount}/5</span>
                </div>

                {run.summaryRationale && (
                  <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                    {run.summaryRationale}
                  </p>
                )}

                <button
                  type="button"
                  aria-expanded={isExpanded}
                  onClick={() => setExpandedId(isExpanded ? null : run.id)}
                  className="inline-flex min-h-[36px] items-center gap-1 self-start rounded-full border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-1 text-xs font-semibold text-[var(--text-primary)]"
                >
                  <span>{isExpanded ? 'Hide Transcript' : `View Transcript (${messages.length})`}</span>
                  {isExpanded ? (
                    <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>

                {isExpanded && (
                  <div className="space-y-2 border-t border-[var(--border-color)] pt-3">
                    {messages.length === 0 ? (
                      <p className="text-xs text-[var(--text-muted)]">Transcript unavailable.</p>
                    ) : (
                      messages.map((m) => (
                        <div
                          key={m.id}
                          className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] p-2.5 text-xs text-[var(--text-primary)]"
                        >
                          <div className="mb-1 flex items-center justify-between gap-2">
                            <span className="font-bold text-[var(--text-muted)]">
                              {m.role === 'learner' ? `Student · Turn ${m.turnNumber}` : `Tutor · Turn ${m.turnNumber}`}
                            </span>
                            {m.role !== 'learner' && m.action && (
                              <ActionBadge action={m.action} hasMisconception={m.hasMisconception} />
                            )}
                          </div>
                          <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
});
