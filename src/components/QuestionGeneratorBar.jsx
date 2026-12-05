import { memo, useState } from 'react';
import { Dices, RotateCcw, Sparkles, Trash2 } from 'lucide-react';
import { DEFAULT_PROBLEM_ID } from '../data/binarySearchProblems.js';

const DIFFICULTIES = [
  { id: 'easy', label: 'Easy', hint: '5-6 elements · present target' },
  { id: 'medium', label: 'Medium', hint: '7-9 elements · mixed halving' },
  { id: 'hard', label: 'Hard', hint: 'Boundaries, absent targets, [] / [x]' }
];

export const QuestionGeneratorBar = memo(function QuestionGeneratorBar({
  activeProblemId,
  generatedProblems = [],
  onGenerate,
  onSelectProblem,
  onClearGenerated
}) {
  const [difficulty, setDifficulty] = useState('medium');
  const activeDiffInfo =
    DIFFICULTIES.find((d) => d.id === difficulty) || DIFFICULTIES[1];

  return (
    <section
      aria-label="Random Binary Search Question Generator"
      className="theme-card-subtle p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <Dices className="h-4 w-4 text-[var(--text-primary)]" aria-hidden="true" />
          <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--text-primary)]">
            Practice Question Generator
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Difficulty level"
            className="inline-flex items-center rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] p-0.5"
          >
            {DIFFICULTIES.map((item) => {
              const selected = difficulty === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setDifficulty(item.id)}
                  className="min-h-[30px] rounded-full px-3 py-1 text-[11px] font-bold transition-colors"
                  style={
                    selected
                      ? { backgroundColor: 'var(--accent-bg)', color: 'var(--accent-text)' }
                      : { color: 'var(--text-muted)' }
                  }
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onGenerate(difficulty)}
            className="theme-btn theme-btn-secondary inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Generate Question</span>
          </button>

          {activeProblemId !== DEFAULT_PROBLEM_ID && (
            <button
              type="button"
              onClick={() => onSelectProblem(DEFAULT_PROBLEM_ID)}
              className="theme-btn-tertiary inline-flex min-h-[36px] items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Reset to Official Target 31
            </button>
          )}
        </div>
      </div>

      <p className="mt-2 font-mono text-[11px] text-[var(--text-muted)]">
        Selected mode: <span className="font-bold text-[var(--text-primary)]">{activeDiffInfo.label}</span> ({activeDiffInfo.hint})
      </p>

      {generatedProblems.length === 0 ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-dashed border-[var(--border-color)] bg-[var(--bg-card)] px-4 py-3 text-xs text-[var(--text-muted)]">
          <span>
            No generated questions yet — choose Easy, Medium, or Hard above to create a custom
            sorted array &amp; edge case challenge.
          </span>
        </div>
      ) : (
        <div className="mt-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[11px] font-semibold text-[var(--text-muted)]">
              Generated Challenges ({generatedProblems.length})
            </span>
            <button
              type="button"
              onClick={onClearGenerated}
              aria-label="Clear generated questions"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
              Clear
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {generatedProblems.map((prob) => {
              const isSelected = activeProblemId === prob.id;
              return (
                <button
                  key={prob.id}
                  type="button"
                  onClick={() => onSelectProblem(prob)}
                  aria-pressed={isSelected}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[var(--border-color)] px-3 py-1 font-mono text-[11px] font-semibold transition-colors"
                  style={
                    isSelected
                      ? { backgroundColor: 'var(--accent-bg)', color: 'var(--accent-text)' }
                      : { backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)' }
                  }
                >
                  <span>[{prob.difficulty}]</span>
                  <span>
                    arr({prob.array.length}), target={prob.target}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
});
