import { useState } from 'react';
import { ChevronDown, ChevronUp, History, Trash2 } from 'lucide-react';
import { ActionBadge, OutcomeBadge } from './Badge.jsx';

export function RunHistoryTab({ runs, onClearHistory }) {
  const [expandedId, setExpandedId] = useState(null);

  const demonstratedCount = runs.filter(
    (r) => r.outcome === 'Demonstrated Understanding'
  ).length;
  const developingCount = runs.filter((r) => r.outcome === 'Developing').length;
  const gettingStartedCount = runs.filter(
    (r) => r.outcome === 'Getting Started'
  ).length;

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
            className="theme-btn inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-card)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear History
          </button>
        )}
      </div>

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
            {demonstratedCount}
          </div>
        </div>
        <div className="theme-card p-4">
          <span className="text-xs font-semibold text-[var(--text-muted)]">Developing</span>
          <div className="mt-1 font-mono text-2xl font-bold text-[var(--text-primary)]">
            {developingCount}
          </div>
        </div>
        <div className="theme-card p-4">
          <span className="text-xs font-semibold text-[var(--text-muted)]">Getting Started</span>
          <div className="mt-1 font-mono text-2xl font-bold text-[var(--text-primary)]">
            {gettingStartedCount}
          </div>
        </div>
      </div>

      {/* Responsive Card Grid of Past Runs */}
      {runs.length === 0 ? (
        <section className="theme-card-subtle p-6 text-sm text-[var(--text-muted)]">
          No completed runs yet. Complete a run in Tutor Studio to archive anonymous outcomes and
          transcripts locally in your browser.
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
                  className="inline-flex items-center gap-1 self-start rounded-full border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-1 text-xs font-semibold text-[var(--text-primary)]"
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
}
