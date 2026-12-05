import { useState } from 'react';
import { CheckCircle2, Circle, Clock, Cpu, Layers, Minus, Plus, Square, Target, Volume2 } from 'lucide-react';
import { CONCEPT_CARD } from '../data/conceptCard.js';

export function ConceptTab({ checkpoints, voiceTutor = null }) {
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
    </div>
  );
}
