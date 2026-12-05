import { useState } from 'react';
import { CheckCircle2, Play, RotateCcw, ShieldCheck, Terminal, XCircle } from 'lucide-react';
import {
  OFFICIAL_TEST_CASES,
  runBinarySearchTestsInWorker,
  STARTER_CODE
} from '../utils/codeSandbox.js';

export function CodeLabTab() {
  const [code, setCode] = useState(STARTER_CODE);
  const [isRunning, setIsRunning] = useState(false);
  const [runOutcome, setRunOutcome] = useState(null);

  async function handleRunTests() {
    if (isRunning) return;
    setIsRunning(true);
    try {
      const outcome = await runBinarySearchTestsInWorker(code, { timeoutMs: 1000 });
      setRunOutcome(outcome);
    } finally {
      setIsRunning(false);
    }
  }

  function handleReset() {
    setCode(STARTER_CODE);
    setRunOutcome(null);
  }

  const passedCount = runOutcome?.results?.filter((r) => r.passed).length || 0;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2" aria-label="Code Lab Split IDE">
      {/* Left Pane: Monospace Editor */}
      <section
        className="theme-stage-card flex flex-col overflow-hidden"
        aria-label="Sandboxed Binary Search Editor"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Terminal className="h-4 w-4 text-white" aria-hidden="true" />
            <h2
              className="rounded-md px-2.5 py-0.5 font-mono text-xs font-bold"
              style={{ backgroundColor: 'var(--accent-bg)', color: 'var(--accent-text)' }}
            >
              binarySearch.js
            </h2>
          </div>

          <span className="rounded-full border border-white/25 bg-white/10 px-3 py-0.5 font-mono text-[11px] text-white">
            O(log n) / O(1)
          </span>
        </div>

        <div className="flex flex-1 flex-col p-4 sm:p-5">
          <label htmlFor="codelab-editor" className="sr-only">
            Binary Search JavaScript editor
          </label>
          <textarea
            id="codelab-editor"
            rows={15}
            spellCheck={false}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            aria-label="Binary Search JavaScript editor"
            className="w-full flex-1 resize-y rounded-2xl border border-white/20 p-4 font-mono text-xs leading-relaxed text-slate-100 focus:outline-none sm:text-sm"
            style={{ backgroundColor: 'var(--bg-stage-inner)' }}
          />

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={handleReset}
              disabled={isRunning}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:border-white disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </button>

            <button
              type="button"
              onClick={handleRunTests}
              disabled={isRunning}
              className="theme-btn inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-bold disabled:opacity-50"
              style={{ backgroundColor: 'var(--accent-bg)', color: 'var(--accent-text)' }}
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              {isRunning ? 'Running...' : 'Run Tests'}
            </button>
          </div>
        </div>
      </section>

      {/* Right Pane: Isolated Worker Status + 6-Row Test Matrix */}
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
              ? `${passedCount} / ${OFFICIAL_TEST_CASES.length} Passed`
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
                <th className="px-3 py-2 font-semibold">Case</th>
                <th className="px-3 py-2 font-semibold">Input</th>
                <th className="px-3 py-2 font-semibold">Exp</th>
                <th className="px-3 py-2 font-semibold">Act</th>
                <th className="px-3 py-2 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {OFFICIAL_TEST_CASES.map((tc) => {
                const result = runOutcome?.results?.find((r) => r.id === tc.id);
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
                    <td className="px-3 py-2.5 font-bold">#{tc.id}</td>
                    <td className="max-w-[180px] truncate px-3 py-2.5">
                      [{tc.arr.join(',')}], {tc.target}
                    </td>
                    <td className="px-3 py-2.5 font-bold">{tc.expected}</td>
                    <td className="px-3 py-2.5 font-bold">
                      {result ? String(result.actual) : '-'}
                    </td>
                    <td className="px-3 py-2.5">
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
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
