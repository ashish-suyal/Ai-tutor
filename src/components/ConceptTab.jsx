import { memo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  Award,
  CheckCircle2,
  Circle,
  Clock,
  Cpu,
  Layers,
  Lightbulb,
  Minus,
  Plus,
  ShieldCheck,
  Sparkles,
  Square,
  Target,
  Volume2
} from 'lucide-react';
import { CONCEPT_CARD } from '../data/conceptCard.js';

export const ConceptTab = memo(function ConceptTab({ checkpoints, voiceTutor = null }) {
  const [openIndex, setOpenIndex] = useState(0);
  const { array, target, requiredPoints } = CONCEPT_CARD.pinnedProblem;

  const bentoCards = [
    {
      icon: Target,
      label: 'Learning Objective',
      value: 'Trace Binary Search step-by-step without guessing'
    },
    {
      icon: Clock,
      label: 'Time Complexity',
      value: CONCEPT_CARD.complexity.time
    },
    {
      icon: Cpu,
      label: 'Auxiliary Space',
      value: `${CONCEPT_CARD.complexity.space} (iterative)`
    },
    {
      icon: Layers,
      label: 'Core Prerequisites',
      value: CONCEPT_CARD.preconditions
    }
  ];

  const accordionRows = [
    {
      num: '01',
      title: 'How Binary Search Works',
      spokenText: `${CONCEPT_CARD.algorithmSteps[0]} ${CONCEPT_CARD.algorithmSteps[1]}`,
      content: (
        <div className="space-y-2 text-sm text-[var(--text-primary)]">
          <p>{CONCEPT_CARD.algorithmSteps[0]}</p>
          <p>{CONCEPT_CARD.algorithmSteps[1]}</p>
        </div>
      )
    },
    {
      num: '02',
      title: 'Pointer Update Rules',
      spokenText: `${CONCEPT_CARD.algorithmSteps[2]} Excluding mid itself plus 1 or minus 1 guarantees the search interval shrinks every iteration.`,
      content: (
        <div className="space-y-2 text-sm text-[var(--text-primary)]">
          <p>{CONCEPT_CARD.algorithmSteps[2]}</p>
          <p className="text-xs text-[var(--text-muted)]">
            Excluding mid itself (+1 or -1) guarantees the search interval shrinks every iteration.
          </p>
        </div>
      )
    },
    {
      num: '03',
      title: 'Termination Condition',
      spokenText: `${CONCEPT_CARD.algorithmSteps[3]} ${CONCEPT_CARD.algorithmSteps[4]}`,
      content: (
        <div className="space-y-2 text-sm text-[var(--text-primary)]">
          <p>{CONCEPT_CARD.algorithmSteps[3]}</p>
          <p className="font-mono text-xs">{CONCEPT_CARD.algorithmSteps[4]}</p>
        </div>
      )
    },
    {
      num: '04',
      title: 'Five Evaluation Checkpoints',
      spokenText: `Pinned practice problem: array ${array.join(', ')}, target ${target}. Required checkpoints: ${requiredPoints.map((pt) => pt.label).join(', ')}.`,
      content: (
        <div className="space-y-3 text-sm text-[var(--text-primary)]">
          <p>
            Pinned Practice Problem:{' '}
            <code className="rounded border border-[var(--border-color)] bg-[var(--bg-card)] px-1.5 py-0.5 font-mono text-xs">
              [{array.join(', ')}]
            </code>{' '}
            (indices <code className="font-mono text-xs">0–8</code>), Target:{' '}
            <code className="rounded border border-[var(--border-color)] bg-[var(--bg-card)] px-1.5 py-0.5 font-mono text-xs font-bold">
              {target}
            </code>
          </p>
          <ul className="space-y-1.5">
            {requiredPoints.map((pt, idx) => {
              const met = Boolean(checkpoints?.[pt.key]);
              return (
                <li
                  key={pt.key}
                  className="flex items-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] px-3 py-2 text-xs font-medium text-[var(--text-primary)]"
                >
                  {met ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <Circle className="h-4 w-4 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                  )}
                  <span>
                    {idx + 1}. {pt.label}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      {/* Top 4-Card Bento Strip */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4" aria-label="Concept Bento Strip">
        {bentoCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="theme-card-subtle flex flex-col gap-2 p-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">
                <Icon className="h-3.5 w-3.5 text-[var(--text-primary)]" aria-hidden="true" />
                <span>{card.label}</span>
              </div>
              <p className="font-mono text-xs font-semibold leading-relaxed text-[var(--text-primary)]">
                {card.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Numbered Expandable Accordions */}
      <div className="space-y-3.5">
        <div className="flex flex-wrap items-center gap-3">
          <h2
            className="rounded-md px-2.5 py-0.5 text-base font-bold"
            style={{ backgroundColor: 'var(--accent-bg)', color: 'var(--accent-text)' }}
          >
            Concept Card: Binary Search
          </h2>
          <span className="text-xs text-[var(--text-muted)]">
            Single source of truth for all tutoring and evaluation
          </span>
        </div>

        {accordionRows.map((row, idx) => {
          const isOpen = openIndex === idx;
          return (
            <section
              key={row.num}
              className="theme-card overflow-hidden transition-colors duration-200"
              style={{
                backgroundColor: isOpen ? 'var(--badge-verified-bg)' : 'var(--bg-subtle)'
              }}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left sm:px-6 sm:py-5"
              >
                <div className="flex items-center gap-4">
                  <span
                    className="font-mono text-2xl font-bold sm:text-3xl"
                    style={{ color: isOpen ? 'var(--badge-verified-text)' : 'var(--text-primary)' }}
                  >
                    {row.num}
                  </span>
                  <span
                    className="text-sm font-bold sm:text-base"
                    style={{ color: isOpen ? 'var(--badge-verified-text)' : 'var(--text-primary)' }}
                  >
                    {row.title}
                  </span>
                </div>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-primary)]">
                  {isOpen ? (
                    <Minus className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  )}
                </span>
              </button>

              {isOpen && (
                <div className="border-t border-[var(--border-color)] px-5 py-4 sm:px-6">
                  {voiceTutor?.isSupported && (
                    <div className="mb-3 flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          const itemId = `concept-${row.num}`;
                          if (voiceTutor.isSpeaking && voiceTutor.speakingId === itemId) {
                            voiceTutor.stop();
                          } else {
                            voiceTutor.speak(`${row.title}. ${row.spokenText}`, itemId);
                          }
                        }}
                        aria-label={
                          voiceTutor.isSpeaking && voiceTutor.speakingId === `concept-${row.num}`
                            ? `Stop ${row.title}`
                            : `Listen to ${row.title}`
                        }
                        className="inline-flex items-center gap-1 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] px-3 py-1 text-xs font-semibold text-[var(--text-primary)]"
                      >
                        {voiceTutor.isSpeaking &&
                        voiceTutor.speakingId === `concept-${row.num}` ? (
                          <>
                            <Square className="h-2.5 w-2.5" aria-hidden="true" />
                            Stop
                          </>
                        ) : (
                          <>
                            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Listen
                          </>
                        )}
                      </button>
                    </div>
                  )}
                  {row.content}
                </div>
              )}
            </section>
          );
        })}
      </div>
      {/* Intuition & Common Mistakes Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="theme-card p-5" aria-label="Binary Search Intuition">
          <div className="mb-3 flex items-center gap-2 border-b border-[var(--border-color)] pb-2.5">
            <Lightbulb className="h-4 w-4 text-[var(--text-primary)]" aria-hidden="true" />
            <h3
              className="rounded-md px-2 py-0.5 text-xs font-bold"
              style={{ backgroundColor: 'var(--accent-bg)', color: 'var(--accent-text)' }}
            >
              Binary Search Intuition &amp; Complexity
            </h3>
          </div>
          <p className="text-xs leading-relaxed text-[var(--text-primary)]">
            Think of opening a sorted 1,000-page dictionary in the middle: knowing whether your
            word comes before or after lets you throw away <strong>500 pages in one check</strong>.
            Repeating that halving cuts <code className="font-mono">n</code> to{' '}
            <code className="font-mono">n/2</code>, <code className="font-mono">n/4</code>, down to{' '}
            <code className="font-mono">1</code> in at most{' '}
            <code className="font-mono font-bold">floor(log2(n)) + 1</code> comparisons (
            <code className="font-mono">O(log n)</code> time, <code className="font-mono">O(1)</code>{' '}
            auxiliary space).
          </p>
        </section>

        <section className="theme-card p-5" aria-label="Common Binary Search Mistakes">
          <div className="mb-3 flex items-center gap-2 border-b border-[var(--border-color)] pb-2.5">
            <AlertTriangle className="h-4 w-4 text-[var(--text-primary)]" aria-hidden="true" />
            <h3
              className="rounded-md px-2 py-0.5 text-xs font-bold"
              style={{ backgroundColor: 'var(--badge-coral-bg)', color: 'var(--badge-coral-text)' }}
            >
              Common Mistakes to Avoid
            </h3>
          </div>
          <ul className="space-y-1.5 text-xs text-[var(--text-primary)]">
            <li>
              <code className="font-mono font-bold">while (low &lt; high)</code> — misses 1-element
              windows; always use <code className="font-mono">low &lt;= high</code>.
            </li>
            <li>
              <code className="font-mono font-bold">low = mid</code> or{' '}
              <code className="font-mono font-bold">high = mid</code> — risks infinite loops;
              exclude checked <code className="font-mono">mid</code> with{' '}
              <code className="font-mono">+1 / -1</code>.
            </li>
            <li>
              <code className="font-mono font-bold">(low + high) / 2</code> without flooring — causes{' '}
              <code className="font-mono">array[2.5] === undefined</code> in JavaScript.
            </li>
            <li>
              Starting <code className="font-mono font-bold">high = n</code> — off-by-one out of
              bounds; arrays are 0-indexed from <code className="font-mono">0</code> to{' '}
              <code className="font-mono">n - 1</code>.
            </li>
          </ul>
        </section>
      </div>

      {/* AI Transparency Visual Flow */}
      <section className="theme-card p-5" aria-label="AI Transparency Guided Pipeline">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] pb-2.5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[var(--text-primary)]" aria-hidden="true" />
            <h3
              className="rounded-md px-2 py-0.5 text-xs font-bold"
              style={{ backgroundColor: 'var(--accent-bg)', color: 'var(--accent-text)' }}
            >
              AI Transparency: Guided Learning Pipeline
            </h3>
          </div>
          <span className="font-mono text-[11px] text-[var(--text-muted)]">
            No spoiler policy enforced in code
          </span>
        </div>

        <div className="flex flex-col items-stretch gap-2 lg:flex-row lg:items-center">
          {[
            'Student Answer',
            'AI Evaluation',
            'Hint Generation',
            'Socratic Feedback',
            'Progress Tracking'
          ].map((stage, idx, arr) => (
            <div key={stage} className="flex flex-1 flex-col items-center gap-1.5 lg:flex-row">
              <div className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2.5 text-center font-mono text-xs font-bold text-[var(--text-primary)]">
                {stage}
              </div>
              {idx < arr.length - 1 && (
                <>
                  <ArrowDown className="h-4 w-4 shrink-0 text-[var(--text-muted)] lg:hidden" aria-hidden="true" />
                  <ArrowRight className="hidden h-4 w-4 shrink-0 text-[var(--text-muted)] lg:block" aria-hidden="true" />
                </>
              )}
            </div>
          ))}
        </div>

        <p className="mt-3 text-xs leading-relaxed text-[var(--text-muted)]">
          Unlike open-ended chatbots that hand over solutions immediately, our deterministic state
          machine intercepts every AI output to verify zero spoiler leakage and cap progressive hints
          at 2 turns—building genuine algorithmic reasoning.
        </p>
      </section>

      {/* Why SocraticStep is Different Comparison */}
      <section className="theme-card p-5" aria-label="Why SocraticStep is Different">
        <div className="mb-3 flex items-center gap-2 border-b border-[var(--border-color)] pb-2.5">
          <Award className="h-4 w-4 text-[var(--text-primary)]" aria-hidden="true" />
          <h3
            className="rounded-md px-2 py-0.5 text-xs font-bold"
            style={{ backgroundColor: 'var(--accent-bg)', color: 'var(--accent-text)' }}
          >
            Why SocraticStep is Different
          </h3>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-[var(--border-color)]">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-color)] bg-[var(--bg-subtle)]">
                <th className="px-3.5 py-2.5 font-bold text-[var(--text-primary)]">Dimension</th>
                <th className="px-3.5 py-2.5 font-bold text-[var(--text-muted)]">
                  Traditional AI Chatbots
                </th>
                <th className="px-3.5 py-2.5 font-bold text-[var(--text-primary)]">
                  <span className="inline-flex items-center gap-1">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    SocraticStep Companion
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-color)]">
              {[
                [
                  'Pedagogy',
                  'Dumps full answer immediately on request',
                  'Guided reasoning: refuses spoilers & teaches step-by-step'
                ],
                [
                  'Hints Control',
                  'Unlimited hand-holding without structure',
                  'Controlled hints: max 2 progressive hints across 3 turns'
                ],
                [
                  'Validation',
                  'Prone to LLM hallucinated trace math',
                  'Deterministic step validation across 5 trace checkpoints'
                ],
                [
                  'Analytics',
                  'Unmeasured chat scrollback',
                  'Real-time Accuracy %, Streak, Checkpoints & Study Receipt'
                ],
                [
                  'Engagement',
                  'Passive text reading',
                  'Active learning: 3D tiles, trace tables, voice & code sandbox'
                ]
              ].map(([dim, trad, socratic]) => (
                <tr key={dim} className="bg-[var(--bg-card)]">
                  <td className="px-3.5 py-2 font-mono font-bold text-[var(--text-primary)]">
                    {dim}
                  </td>
                  <td className="px-3.5 py-2 text-[var(--text-muted)]">{trad}</td>
                  <td className="px-3.5 py-2 font-semibold text-[var(--text-primary)]">
                    {socratic}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
});
