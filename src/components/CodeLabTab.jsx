import { memo, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Square,
  Terminal,
  Volume2,
  XCircle
} from 'lucide-react';
import {
  BINARY_SEARCH_PROBLEMS,
  DEFAULT_PROBLEM_ID,
  getProblemById
} from '../data/binarySearchProblems.js';
import { requestCodeReview } from '../services/tutorClient.js';
import {
  OFFICIAL_TEST_CASES,
  runBinarySearchTestsInWorker,
  STARTER_CODE
} from '../utils/codeSandbox.js';

export const CodeLabTab = memo(function CodeLabTab({
  activeProblemId = DEFAULT_PROBLEM_ID,
  problemSpec = null,
  generatedProblems = [],
  onSelectProblem,
  lang = 'en',
  voiceTutor = null
}) {
  const [code, setCode] = useState(STARTER_CODE);
  const [isRunning, setIsRunning] = useState(false);
  const [runOutcome, setRunOutcome] = useState(null);
  const [isReviewing, setIsReviewing] = useState(false);
  const [codeReview, setCodeReview] = useState(null);
  const [reviewMeta, setReviewMeta] = useState({ fallbackUsed: false, modelUsed: 'gemini-4-hydrogen' });

  const editorRef = useRef(null);
  const gutterRef = useRef(null);

  const activeProblem = useMemo(
    () => getProblemById(problemSpec || activeProblemId),
    [problemSpec, activeProblemId]
  );
  const matchedOfficial = OFFICIAL_TEST_CASES.find(
    (tc) => tc.target === activeProblem.target && tc.arr.length === activeProblem.array.length
  );
  const selectedTestCase = matchedOfficial || {
    id: activeProblem.id,
    arr: activeProblem.array,
    target: activeProblem.target,
    expected: activeProblem.expectedIndex
  };

  const lineCount = Math.max(15, code.split('\n').length);
  const lineNumbers = Array.from({ length: lineCount }, (_, i) => i + 1);

  async function handleRunAllTests() {
    if (isRunning) return;
    setIsRunning(true);
    try {
      const outcome = await runBinarySearchTestsInWorker(code, {
        timeoutMs: 1000,
        tests: OFFICIAL_TEST_CASES
      });
      setRunOutcome(outcome);
    } finally {
      setIsRunning(false);
    }
  }

  async function handleRunSelectedCase() {
    if (isRunning) return;
    setIsRunning(true);
    try {
      const outcome = await runBinarySearchTestsInWorker(code, {
        timeoutMs: 1000,
        tests: [selectedTestCase]
      });
      setRunOutcome(outcome);
    } finally {
      setIsRunning(false);
    }
  }

  async function handleGetCodeReview() {
    if (isReviewing) return;
    setIsReviewing(true);
    try {
      const { review, fallbackUsed, modelUsed } = await requestCodeReview({
        code,
        testResults: runOutcome?.results || [],
        activeProblemId: activeProblem.id,
        problemSpec: activeProblem.isGenerated ? activeProblem : null,
        language: lang
      });
      setCodeReview(review);
      setReviewMeta({ fallbackUsed, modelUsed });
    } finally {
      setIsReviewing(false);
    }
  }

  function handleReset() {
    setCode(STARTER_CODE);
    setRunOutcome(null);
    setCodeReview(null);
  }

  function handleEditorScroll() {
    if (gutterRef.current && editorRef.current) {
      gutterRef.current.scrollTop = editorRef.current.scrollTop;
    }
  }

  function handleEditorKeyDown(e) {
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const next = `${code.slice(0, start)}  ${code.slice(end)}`;
      setCode(next);
      window.requestAnimationFrame(() => {
        if (editorRef.current) {
          editorRef.current.selectionStart = start + 2;
          editorRef.current.selectionEnd = start + 2;
        }
      });
    }
  }

  const passedCount = runOutcome?.results?.filter((r) => r.passed).length || 0;
  const totalEvaluated = runOutcome?.results?.length || 0;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2" aria-label="Code Lab Split IDE">
      {/* Left Pane: Monospace Editor */}
      <section
        className="theme-stage-card flex flex-col overflow-hidden"
        aria-label="Sandboxed Binary Search Editor"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <Terminal className="h-4 w-4 text-white" aria-hidden="true" />
            <h2
              className="rounded-md px-2.5 py-0.5 font-mono text-xs font-bold"
              style={{ backgroundColor: 'var(--accent-bg)', color: 'var(--accent-text)' }}
            >
              binarySearch.js
            </h2>
            {onSelectProblem && (
              <select
                aria-label="Select Binary Search problem in Code Lab"
                value={activeProblem.id}
                onChange={(e) => {
                  const chosenGen = generatedProblems.find((g) => g.id === e.target.value);
                  onSelectProblem(chosenGen || e.target.value);
                }}
                className="min-h-[34px] max-w-full rounded-full border border-white/25 bg-white/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-white focus:outline-none"
              >
                {BINARY_SEARCH_PROBLEMS.map((p) => (
                  <option key={p.id} value={p.id} className="bg-[#191A23] text-white">
                    {p.id === DEFAULT_PROBLEM_ID ? `${p.label} [Official]` : p.label}
                  </option>
                ))}
                {generatedProblems.map((g) => (
                  <option key={g.id} value={g.id} className="bg-[#191A23] text-white">
                    {g.label}
                  </option>
                ))}
              </select>
            )}
          </div>

          <span className="rounded-full border border-white/25 bg-white/10 px-3 py-0.5 font-mono text-[11px] text-white">
            O(log n) / O(1)
          </span>
        </div>

        <div className="flex flex-1 flex-col p-4 sm:p-5">
          <label htmlFor="codelab-editor" className="sr-only">
            Binary Search JavaScript editor
          </label>
          <div
            className="flex flex-1 overflow-hidden rounded-2xl border border-white/20"
            style={{ backgroundColor: 'var(--bg-stage-inner)' }}
          >
            <div
              ref={gutterRef}
              aria-hidden="true"
              className="select-none overflow-hidden border-r border-white/10 bg-black/20 px-2.5 py-4 text-right font-mono text-xs leading-relaxed text-slate-400 sm:text-sm"
            >
              {lineNumbers.map((num) => (
                <div key={num}>{num}</div>
              ))}
            </div>
            <textarea
              ref={editorRef}
              id="codelab-editor"
              rows={15}
              spellCheck={false}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onScroll={handleEditorScroll}
              onKeyDown={handleEditorKeyDown}
              aria-label="Binary Search JavaScript editor"
              className="w-full flex-1 resize-y bg-transparent p-4 font-mono text-xs leading-relaxed text-slate-100 focus:outline-none sm:text-sm"
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleReset}
              disabled={isRunning || isReviewing}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:border-white disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset Starter Code
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleRunSelectedCase}
                disabled={isRunning}
                className="inline-flex items-center gap-1.5 rounded-2xl border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-bold text-white hover:border-white disabled:opacity-50"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                Run Selected Case
              </button>

              <button
                type="button"
                onClick={handleRunAllTests}
                disabled={isRunning}
                className="theme-btn inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-bold disabled:opacity-50"
                style={{ backgroundColor: 'var(--accent-bg)', color: 'var(--accent-text)' }}
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                {isRunning ? 'Running...' : 'Run All 6 Tests'}
              </button>

              <button
                type="button"
                onClick={handleGetCodeReview}
                disabled={isReviewing}
                className="inline-flex items-center gap-1.5 rounded-2xl border border-white/30 bg-white/15 px-3.5 py-2 text-xs font-bold text-white hover:border-white disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {isReviewing ? 'Reviewing...' : 'Get Socratic AI Feedback'}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Right Pane: Isolated Worker Status + 6-Row Test Matrix + Socratic Feedback */}
      <div className="flex flex-col gap-5">
        <section
          aria-label="Official Binary Search Test Matrix"
          className="theme-card flex flex-col p-5 sm:p-6"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] pb-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[var(--text-primary)]" aria-hidden="true" />
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                6 Official Test Cases
              </h3>
            </div>
            <span className="rounded-full border border-[var(--border-color)] bg-[var(--bg-subtle)] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--text-primary)]">
              {runOutcome?.ok
                ? `${passedCount} / ${totalEvaluated} Passed`
                : 'Web Worker · 1000ms limit'}
            </span>
          </div>

          <p className="mb-3 font-mono text-[11px] text-[var(--text-muted)]">
            Isolated sandbox: shadowed fetch, XMLHttpRequest, importScripts, localStorage.
          </p>

          {runOutcome && !runOutcome.ok && (
            <div
              role="alert"
              className="mb-3 rounded-2xl border border-[var(--border-color)] p-3 font-mono text-xs font-semibold"
              style={{ backgroundColor: 'var(--badge-coral-bg)', color: 'var(--badge-coral-text)' }}
            >
              {runOutcome.error}
            </div>
          )}

          <div className="overflow-x-auto rounded-2xl border border-[var(--border-color)]">
            <table className="w-full border-collapse text-left font-mono text-xs">
              <thead>
                <tr className="border-b border-[var(--border-color)] bg-[var(--bg-subtle)] text-[var(--text-muted)]">
                  <th className="px-2.5 py-2 font-semibold">Case</th>
                  <th className="px-2.5 py-2 font-semibold">Input</th>
                  <th className="px-2.5 py-2 font-semibold">Target</th>
                  <th className="px-2.5 py-2 font-semibold">Expected</th>
                  <th className="px-2.5 py-2 font-semibold">Actual</th>
                  <th className="px-2.5 py-2 font-semibold">Status</th>
                  <th className="px-2.5 py-2 font-semibold">Runtime ms</th>
                </tr>
              </thead>
              <tbody>
                {OFFICIAL_TEST_CASES.map((tc) => {
                  const result = runOutcome?.results?.find((r) => r.id === tc.id);
                  const isSelected = tc.id === selectedTestCase.id;
                  const rowStyle = result
                    ? result.passed
                      ? { backgroundColor: 'var(--badge-verified-bg)', color: 'var(--badge-verified-text)' }
                      : { backgroundColor: 'var(--badge-coral-bg)', color: 'var(--badge-coral-text)' }
                    : { backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)' };

                  return (
                    <tr
                      key={tc.id}
                      className="border-b border-[var(--border-subtle)] last:border-b-0"
                      style={rowStyle}
                    >
                      <td className="px-2.5 py-2.5 font-bold">
                        #{tc.id}
                        {isSelected ? ' *' : ''}
                      </td>
                      <td className="max-w-[150px] truncate px-2.5 py-2.5">
                        [{tc.arr.join(',')}]
                      </td>
                      <td className="px-2.5 py-2.5 font-bold">{tc.target}</td>
                      <td className="px-2.5 py-2.5 font-bold">{tc.expected}</td>
                      <td className="px-2.5 py-2.5 font-bold">
                        {result ? String(result.actual) : '-'}
                      </td>
                      <td className="px-2.5 py-2.5">
                        {result ? (
                          <span className="inline-flex items-center gap-1 font-bold">
                            {result.passed ? (
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            {result.passed ? 'PASS' : 'FAIL'}
                          </span>
                        ) : (
                          <span className="text-[var(--text-muted)]">Ready</span>
                        )}
                      </td>
                      <td className="px-2.5 py-2.5">
                        {result && typeof result.runtimeMs === 'number'
                          ? `${result.runtimeMs.toFixed(2)} ms`
                          : '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Socratic AI Code Feedback Card */}
        {(codeReview || isReviewing) && (
          <section
            aria-label="Socratic AI Code Feedback"
            className="theme-card flex flex-col gap-3 p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[var(--text-primary)]" aria-hidden="true" />
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  Socratic AI Code Feedback
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {codeReview && voiceTutor?.isSupported && (
                  <button
                    type="button"
                    onClick={() => {
                      const spokenId = 'code-review-feedback';
                      if (voiceTutor.isSpeaking && voiceTutor.speakingId === spokenId) {
                        voiceTutor.stop();
                      } else {
                        voiceTutor.speak(
                          `${codeReview.socraticFeedback} ${codeReview.guidingQuestion}`,
                          spokenId
                        );
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--border-color)] bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--text-primary)]"
                  >
                    {voiceTutor.isSpeaking && voiceTutor.speakingId === 'code-review-feedback' ? (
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
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-color)] bg-[var(--bg-subtle)] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--text-primary)]">
                  {reviewMeta.fallbackUsed || reviewMeta.modelUsed === 'fallback' ? (
                    <>
                      <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                      Fallback
                    </>
                  ) : (
                    <>
                      <Cpu className="h-3 w-3" aria-hidden="true" />
                      {reviewMeta.modelUsed}
                    </>
                  )}
                </span>
              </div>
            </div>

            {isReviewing ? (
              <p className="font-mono text-xs text-[var(--text-muted)]">
                Inspecting your implementation for loop bounds, midpoint math, and complexity...
              </p>
            ) : (
              codeReview && (
                <div className="space-y-2.5 text-xs text-[var(--text-primary)]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="rounded-full border border-[var(--border-color)] px-2.5 py-0.5 font-bold"
                      style={{
                        backgroundColor:
                          codeReview.status === 'passing'
                            ? 'var(--badge-verified-bg)'
                            : codeReview.status === 'incomplete'
                              ? 'var(--badge-hint-bg)'
                              : 'var(--badge-coral-bg)',
                        color:
                          codeReview.status === 'passing'
                            ? 'var(--badge-verified-text)'
                            : codeReview.status === 'incomplete'
                              ? 'var(--badge-hint-text)'
                              : 'var(--badge-coral-text)'
                      }}
                    >
                      {codeReview.status === 'passing'
                        ? 'Passing'
                        : codeReview.status === 'bug_detected'
                          ? 'Bug Detected'
                          : codeReview.status === 'non_binary_search'
                            ? 'Non-Binary Search'
                            : 'Incomplete'}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                      {codeReview.complexityCheck}
                    </span>
                  </div>

                  {codeReview.detectedIssue && (
                    <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-2 font-mono text-[11px]">
                      <span className="font-bold">Observed:</span> {codeReview.detectedIssue}
                    </div>
                  )}

                  <p className="text-sm leading-relaxed">{codeReview.socraticFeedback}</p>

                  <div
                    className="rounded-xl border border-[var(--border-color)] px-3 py-2.5 text-xs font-semibold"
                    style={{ backgroundColor: 'var(--accent-bg)', color: 'var(--accent-text)' }}
                  >
                    Guiding Question: {codeReview.guidingQuestion}
                  </div>
                </div>
              )
            )}
          </section>
        )}
      </div>
    </div>
  );
});
