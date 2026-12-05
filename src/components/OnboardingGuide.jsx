import { memo, useEffect } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Lightbulb,
  Send,
  Table2,
  X
} from 'lucide-react';

export const ONBOARDING_STEPS = [
  {
    step: 1,
    title: 'Understand the problem.',
    detail:
      'Read the sorted array and target value. Keep 0-based indexing (0 to n - 1) and never assume linear scanning.',
    icon: BookOpen
  },
  {
    step: 2,
    title: 'Analyze the array.',
    detail:
      'Inspect the 3D array stage above. Notice indices run 0 to n - 1 and compute mid = floor((low + high) / 2).',
    icon: Compass
  },
  {
    step: 3,
    title: 'Fill the trace table.',
    detail:
      'Use Write Prose with Quick Notation chips or switch to Fill Trace Table to record low, high, mid, array[mid], and updates.',
    icon: Table2
  },
  {
    step: 4,
    title: 'Use Socratic hints.',
    detail:
      'Instead of giving away answers, your tutor provides up to 2 targeted Socratic hints when a step is missing or off-track.',
    icon: Lightbulb
  },
  {
    step: 5,
    title: 'Submit answer.',
    detail:
      'Press Submit Attempt (or Ctrl+Enter). You have up to 3 guided turns to demonstrate all 5 reasoning checkpoints.',
    icon: Send
  },
  {
    step: 6,
    title: 'Review feedback.',
    detail:
      'Inspect your Understanding Summary, 3D Step Replay, Guardrail X-Ray, and Run History analytics to track growth.',
    icon: CheckCircle2
  }
];

export const OnboardingGuide = memo(function OnboardingGuide({
  isOpen,
  stepIndex,
  onStepChange,
  onDismiss
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        onDismiss();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onDismiss]);

  if (!isOpen) return null;

  const safeIdx = Math.max(0, Math.min(ONBOARDING_STEPS.length - 1, stepIndex));
  const current = ONBOARDING_STEPS[safeIdx];
  const Icon = current.icon;
  const isLast = safeIdx === ONBOARDING_STEPS.length - 1;

  return (
    <section
      aria-label="First-Time User Onboarding Walkthrough"
      className="theme-card animate-fade-slide-up p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-color)]"
            style={{ backgroundColor: 'var(--accent-bg)', color: 'var(--accent-text)' }}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Quick Guide · Step {current.step} of {ONBOARDING_STEPS.length}
              </span>
              <div className="flex items-center gap-1" role="tablist" aria-label="Walkthrough steps">
                {ONBOARDING_STEPS.map((item, idx) => (
                  <button
                    key={item.step}
                    type="button"
                    role="tab"
                    aria-selected={idx === safeIdx}
                    aria-label={`Step ${item.step}: ${item.title}`}
                    onClick={() => onStepChange(idx)}
                    className="h-2 rounded-full transition-all"
                    style={{
                      width: idx === safeIdx ? '20px' : '8px',
                      backgroundColor:
                        idx === safeIdx ? 'var(--accent-bg)' : 'var(--border-color)',
                      opacity: idx === safeIdx ? 1 : 0.3
                    }}
                  />
                ))}
              </div>
            </div>
            <h2 className="mt-1 text-sm font-bold text-[var(--text-primary)] sm:text-base">
              Step {current.step}: {current.title}
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-muted)]">
              {current.detail}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss guide"
          className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full border border-[var(--border-color)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:opacity-80"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-color)] pt-3">
        <button
          type="button"
          onClick={onDismiss}
          className="text-xs font-semibold text-[var(--text-muted)] underline-offset-2 hover:text-[var(--text-primary)] hover:underline"
        >
          Skip Walkthrough
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onStepChange(Math.max(0, safeIdx - 1))}
            disabled={safeIdx === 0}
            className="theme-btn theme-btn-secondary inline-flex min-h-[36px] items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold disabled:opacity-45"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Previous
          </button>
          <button
            type="button"
            onClick={() => {
              if (isLast) {
                onDismiss();
              } else {
                onStepChange(safeIdx + 1);
              }
            }}
            className="theme-btn theme-btn-cta inline-flex min-h-[36px] items-center gap-1 rounded-xl px-3.5 py-1.5 text-xs font-bold"
          >
            <span>{isLast ? 'Start Tracing' : 'Next Step'}</span>
            {isLast ? (
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </section>
  );
});
