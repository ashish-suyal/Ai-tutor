import { memo, useMemo, useState } from 'react';
import { Activity, GitBranch, Lock } from 'lucide-react';
import {
  DEFAULT_PROBLEM_ID,
  computeBinarySearchTrace,
  getProblemById
} from '../data/binarySearchProblems.js';

const SAMPLE_NS = [9, 32, 128, 512, 2048, 5000, 10000];

export const BinarySearchGraphs = memo(function BinarySearchGraphs({
  isCompleted,
  replayStep = 0,
  activeProblemId = DEFAULT_PROBLEM_ID,
  problemSpec = null
}) {
  const problemRef = problemSpec || activeProblemId;
  const problem = useMemo(() => getProblemById(problemRef), [problemRef]);
  const trace = useMemo(
    () => computeBinarySearchTrace(problem.array, problem.target),
    [problem]
  );
  const executionNodes = trace.iterations.map((iter) => ({
    id: `iter-${iter.iteration}`,
    stepIndex: iter.iteration,
    title: `Iter ${iter.iteration}: [${iter.low}..${iter.high}]`,
    detail: `mid=${iter.mid} (${iter.midValue}) — ${iter.comparison} -> ${iter.update}`
  }));
  if (!trace.found) {
    executionNodes.push({
      id: 'terminated',
      stepIndex: trace.iterations.length + (problem.array.length === 0 ? 0 : 1),
      title: `Terminated: [${trace.finalLow}..${trace.finalHigh}]`,
      detail: `low (${trace.finalLow}) > high (${trace.finalHigh}) -> return -1`
    });
  }
  const [nValue, setNValue] = useState(9);
  const [hoveredN, setHoveredN] = useState(null);

  const activeN = hoveredN ?? nValue;
  const binaryWorst = Math.floor(Math.log2(activeN)) + 1;
  const linearWorst = activeN;

  // SVG Complexity Plot geometry
  const plotW = 420;
  const plotH = 170;
  const padL = 38;
  const padR = 16;
  const padT = 16;
  const padB = 26;
  const innerW = plotW - padL - padR;
  const innerH = plotH - padT - padB;

  const toX = (n) => padL + (Math.log10(n) / Math.log10(10000)) * innerW;
  const toYLinear = (steps) => padT + innerH - (Math.log10(steps + 1) / Math.log10(10001)) * innerH;
  const toYBinary = (steps) => padT + innerH - (Math.log10(steps + 1) / Math.log10(10001)) * innerH;

  const linearPoints = SAMPLE_NS.map((n) => `${toX(n).toFixed(1)},${toYLinear(n).toFixed(1)}`).join(' ');
  const binaryPoints = SAMPLE_NS.map((n) => {
    const b = Math.floor(Math.log2(n)) + 1;
    return `${toX(n).toFixed(1)},${toYBinary(b).toFixed(1)}`;
  }).join(' ');

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2" aria-label="Binary Search Interactive Graphs">
      {/* Graph 1: Time Complexity O(log n) vs O(n) */}
      <section className="theme-card p-5" aria-label="Time Complexity Comparison Graph">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] pb-2.5">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-[var(--text-primary)]" aria-hidden="true" />
            <h3
              className="rounded-md px-2 py-0.5 text-xs font-bold"
              style={{ backgroundColor: 'var(--accent-bg)', color: 'var(--accent-text)' }}
            >
              Time Complexity: O(log n) vs O(n)
            </h3>
          </div>
          <span className="font-mono text-[11px] font-semibold text-[var(--text-muted)]">
            n = {problem.array.length}: {trace.inspectionsCount} binary vs {problem.array.length} max linear
          </span>
        </div>

        <svg
          viewBox={`0 0 ${plotW} ${plotH}`}
          className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)]"
          role="img"
          aria-label="Log-scale comparison plot of Binary Search versus Linear Search steps"
        >
          {/* Axes */}
          <line x1={padL} y1={padT} x2={padL} y2={plotH - padB} stroke="currentColor" strokeOpacity="0.3" />
          <line x1={padL} y1={plotH - padB} x2={plotW - padR} y2={plotH - padB} stroke="currentColor" strokeOpacity="0.3" />

          {/* Linear O(n) polyline */}
          <polyline
            fill="none"
            stroke="#F43F5E"
            strokeWidth="2.2"
            strokeDasharray="4 3"
            points={linearPoints}
          />

          {/* Binary O(log n) polyline */}
          <polyline
            fill="none"
            stroke="var(--accent-bg)"
            strokeWidth="2.8"
            points={binaryPoints}
          />

          {/* Interactive Sample Points */}
          {SAMPLE_NS.map((n) => {
            const x = toX(n);
            const yLin = toYLinear(n);
            const b = Math.floor(Math.log2(n)) + 1;
            const yBin = toYBinary(b);
            const isSelected = activeN === n;

            return (
              <g
                key={n}
                onMouseEnter={() => setHoveredN(n)}
                onMouseLeave={() => setHoveredN(null)}
                className="cursor-pointer"
              >
                <circle
                  cx={x}
                  cy={yLin}
                  r={isSelected ? 4.5 : 3}
                  fill="#F43F5E"
                />
                <circle
                  cx={x}
                  cy={yBin}
                  r={isSelected ? 5 : 3.5}
                  fill="var(--accent-bg)"
                  stroke="#191A23"
                  strokeWidth="1"
                />
              </g>
            );
          })}

          <text x={padL + 4} y={padT + 10} fontSize="9" fill="#F43F5E" fontFamily="JetBrains Mono">
            Linear O(n)
          </text>
          <text x={padL + 4} y={plotH - padB - 8} fontSize="9" fill="currentColor" fontFamily="JetBrains Mono">
            Binary O(log n)
          </text>
        </svg>

        <div className="mt-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
            <span className="font-semibold text-[var(--text-primary)]">
              n = {activeN.toLocaleString()}
            </span>
            <span className="text-[var(--text-muted)]">
              Binary: <strong className="text-[var(--text-primary)]">{binaryWorst}</strong> · Linear:{' '}
              <strong className="text-[var(--text-primary)]">{linearWorst.toLocaleString()}</strong>
            </span>
          </div>

          <input
            type="range"
            min={9}
            max={10000}
            step={1}
            value={nValue}
            onChange={(e) => {
              setHoveredN(null);
              setNValue(Number(e.target.value));
            }}
            aria-label="Complexity graph input size n"
            className="w-full"
          />
        </div>
      </section>

      {/* Graph 2: Halving & Decision-Path Graph */}
      <section className="theme-card p-5" aria-label="Binary Search Halving and Decision-Path Graph">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] pb-2.5">
          <div className="flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-[var(--text-primary)]" aria-hidden="true" />
            <h3
              className="rounded-md px-2 py-0.5 text-xs font-bold"
              style={{ backgroundColor: 'var(--accent-bg)', color: 'var(--accent-text)' }}
            >
              Halving &amp; Decision-Path Graph
            </h3>
          </div>
          {!isCompleted && (
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--text-muted)]">
              <Lock className="h-3 w-3" aria-hidden="true" />
              Conceptual Mode
            </span>
          )}
        </div>

        {!isCompleted ? (
          <div className="space-y-3">
            <svg
              viewBox="0 0 420 150"
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-subtle)]"
              role="img"
              aria-label="Generic Binary Search halving curve from n down to 1"
            >
              {[
                { label: 'n', x: 55, w: 72 },
                { label: 'n / 2', x: 155, w: 66 },
                { label: 'n / 4', x: 255, w: 60 },
                { label: '1', x: 355, w: 46 }
              ].map((node, idx, arr) => (
                <g key={node.label}>
                  {idx < arr.length - 1 && (
                    <line
                      x1={node.x + node.w / 2}
                      y1={75}
                      x2={arr[idx + 1].x - arr[idx + 1].w / 2}
                      y2={75}
                      stroke="currentColor"
                      strokeOpacity="0.45"
                      strokeWidth="2"
                    />
                  )}
                  <rect
                    x={node.x - node.w / 2}
                    y={53}
                    width={node.w}
                    height={44}
                    rx={12}
                    fill="var(--bg-card)"
                    stroke="var(--border-color)"
                    strokeWidth="1.5"
                  />
                  <text
                    x={node.x}
                    y={79}
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="700"
                    fontFamily="JetBrains Mono"
                    fill="currentColor"
                  >
                    {node.label}
                  </text>
                </g>
              ))}
            </svg>
            <p className="text-xs text-[var(--text-muted)]">
              Each comparison discards half of the remaining interval. Complete your Tutor run to
              unlock the Target {problem.target} execution path.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5" aria-label={`Target ${problem.target} Execution Graph`}>
            {executionNodes.map((node, idx) => {
              const isHighlighted = replayStep === node.stepIndex;
              return (
                <div key={node.id} className="flex flex-col items-stretch">
                  <div
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-color)] px-3.5 py-2.5 font-mono text-xs transition-colors"
                    style={
                      isHighlighted
                        ? { backgroundColor: 'var(--accent-bg)', color: 'var(--accent-text)' }
                        : { backgroundColor: 'var(--bg-subtle)', color: 'var(--text-primary)' }
                    }
                  >
                    <span className="font-bold">{node.title}</span>
                    <span>{node.detail}</span>
                  </div>
                  {idx < executionNodes.length - 1 && (
                    <div className="mx-auto h-3 w-0.5 bg-[var(--border-color)]" aria-hidden="true" />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
});
