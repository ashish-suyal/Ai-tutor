import { memo } from 'react';
import {
  Award,
  BarChart3,
  ChevronRight,
  Cpu,
  Play,
  Table2,
  Volume2,
  X
} from 'lucide-react';

export const JUDGE_DEMO_STEPS = [
  {
    id: 'problem',
    step: 1,
    title: 'Problem Solving & 3D Array',
    summary:
      'Inspect the pinned ascending sorted array [3..56] (or generate Easy/Medium/Hard challenges) with 0-based indices.',
    ctaLabel: 'Focus Problem Stage',
    icon: Cpu
  },
  {
    id: 'ai_tutor',
    step: 2,
    title: 'Socratic AI Tutoring (With Guardrail X-Ray)',
    summary:
      'Submit a partial trace with a misconception—watch SocraticStep refuse to spoil the answer and issue a targeted Hint 1.',
    ctaLabel: 'Run Sample Misconception Turn',
    icon: Award
  },
  {
    id: 'voice',
    step: 3,
    title: '3D Robot & Multi-Language Voice Tutor',
    summary:
      'Notice the 3D humanoid companion animate and trigger the Web Speech voice explainer in EN, HI, or Hinglish.',
    ctaLabel: 'Trigger Voice Explainer',
    icon: Volume2
  },
  {
    id: 'trace_eval',
    step: 4,
    title: '5-Checkpoint Trace Evaluation & Replay',
    summary:
      'Submit the full 3-iteration trace to unlock all 5 checkpoints, Understanding Summary, and interactive 3D Step Replay.',
    ctaLabel: 'Verify Full Trace & Unlock Replay',
    icon: Table2
  },
  {
    id: 'analytics',
    step: 5,
    title: 'Learning Analytics & Why We Are Different',
    summary:
      'Review real-time Accuracy %, Questions Solved, Streak, and the AI Transparency flow inside Run History.',
    ctaLabel: 'Open Learning Analytics',
    icon: BarChart3
  }
];

export const JudgeDemoBar = memo(function JudgeDemoBar({
  isOpen,
  stepIndex,
  onStepChange,
  onExecuteStep,
  onClose,
  isBusy
}) {
  if (!isOpen) return null;

  const safeIdx = Math.max(0, Math.min(JUDGE_DEMO_STEPS.length - 1, stepIndex));
  const current = JUDGE_DEMO_STEPS[safeIdx];
  const Icon = current.icon;
  const isLast = safeIdx === JUDGE_DEMO_STEPS.length - 1;

  return (
    <section
      aria-label="One-Minute Hackathon Judge Demo Flow"
      className="theme-stage-card animate-fade-slide-up p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/25"
            style={{ backgroundColor: 'var(--accent-bg)', color: 'var(--accent-text)' }}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="rounded px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider"
                style={{ backgroundColor: 'var(--accent-bg)', color: 'var(--accent-text)' }}
              >
                1-Min Judge Demo · {current.step}/5
              </span>
              <span className="font-mono text-[11px] text-slate-300">
                Interactive Showcase Mode
              </span>
            </div>
            <h2 className="mt-1 text-sm font-bold text-white sm:text-base">
              {current.title}
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-300">
              {current.summary}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Exit judge demo"
          className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full border border-white/25 bg-white/10 text-white hover:border-white"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Stepper track */}
      <div className="mt-3 grid grid-cols-5 gap-1.5" role="tablist" aria-label="Judge demo steps">
        {JUDGE_DEMO_STEPS.map((step, idx) => (
          <button
            key={step.id}
            type="button"
            role="tab"
            aria-selected={idx === safeIdx}
            onClick={() => onStepChange(idx)}
            className="rounded-lg border px-2 py-1.5 text-left font-mono text-[10px] font-bold transition-colors"
            style={
              idx === safeIdx
                ? {
                    backgroundColor: 'var(--accent-bg)',
                    color: 'var(--accent-text)',
                    borderColor: 'var(--accent-bg)'
                  }
                : {
                    backgroundColor: 'rgba(255,255,255,0.06)',
                    color: '#CBD5E1',
                    borderColor: 'rgba(255,255,255,0.18)'
                  }
            }
          >
            {step.step}. {step.id === 'problem' ? 'Problem' : step.id === 'ai_tutor' ? 'Tutor' : step.id === 'voice' ? 'Voice' : step.id === 'trace_eval' ? 'Trace' : 'Stats'}
          </button>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-3">
        <button
          type="button"
          disabled={isBusy}
          onClick={() => onExecuteStep(current.id)}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-opacity disabled:opacity-50"
          style={{ backgroundColor: 'var(--accent-bg)', color: 'var(--accent-text)' }}
        >
          <Play className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isBusy ? 'Running Demo Action...' : current.ctaLabel}</span>
        </button>

        <div className="flex items-center gap-2">
          {!isLast ? (
            <button
              type="button"
              onClick={() => onStepChange(safeIdx + 1)}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:border-white"
            >
              <span>Next Pillar</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:border-white"
            >
              Finish Judge Tour
            </button>
          )}
        </div>
      </div>
    </section>
  );
});
