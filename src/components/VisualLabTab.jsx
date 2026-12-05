import { memo, useState } from 'react';
import { ChevronLeft, ChevronRight, Lock, RotateCcw, Sliders, Zap } from 'lucide-react';
import { ArrayStage3D } from './ArrayStage3D.jsx';
import { BinarySearchGraphs } from './BinarySearchGraphs.jsx';
import { DEFAULT_PROBLEM_ID } from '../data/binarySearchProblems.js';

const GENERIC_INDICES = Array.from({ length: 9 }, (_, i) => i);

const ABSENT_ARRAY = [1, 4, 7, 10, 13];
const ABSENT_TARGET = 6;
const ABSENT_STEPS = [
  {
    label: 'Init',
    low: 0,
    high: 4,
    mid: null,
    summary: 'Initialize low = 0, high = 4 for target 6 in [1, 4, 7, 10, 13].'
  },
  {
    label: 'Iter 1',
    low: 0,
    high: 4,
    mid: 2,
    summary: 'mid = floor((0 + 4) / 2) = 2, arr[2] = 7 > 6 -> set high = 1.'
  },
  {
    label: 'Iter 2',
    low: 0,
    high: 1,
    mid: 0,
    summary: 'mid = floor((0 + 1) / 2) = 0, arr[0] = 1 < 6 -> set low = 1.'
  },
  {
    label: 'Iter 3',
    low: 1,
    high: 1,
    mid: 1,
    summary: 'mid = floor((1 + 1) / 2) = 1, arr[1] = 4 < 6 -> set low = 2.'
  },
  {
    label: 'Terminated',
    low: 2,
    high: 1,
    mid: null,
    summary: 'low (2) > high (1): loop exits, target 6 is absent, return -1.'
  }
];

export const VisualLabTab = memo(function VisualLabTab({
  isCompleted,
  replayStep,
  onReplayStepChange,
  checkpoints,
  lang,
  activeProblemId = DEFAULT_PROBLEM_ID,
  problemSpec = null,
  generatedProblems = [],
  onSelectProblem
}) {
  const [rotX, setRotX] = useState(12);
  const [rotY, setRotY] = useState(-8);
  const [elevation, setElevation] = useState(24);
  const [sandboxLow, setSandboxLow] = useState(0);
  const [sandboxHigh, setSandboxHigh] = useState(8);
  const [raceN, setRaceN] = useState(9);
  const [absentStep, setAbsentStep] = useState(0);

  const isTerminated = sandboxLow > sandboxHigh;
  const computedMid = isTerminated ? null : Math.floor((sandboxLow + sandboxHigh) / 2);
  const worstCaseBinary = Math.floor(Math.log2(raceN)) + 1;
  const activeAbsent = ABSENT_STEPS[absentStep] || ABSENT_STEPS[0];

  function handleResetView() {
    setRotX(12);
    setRotY(-8);
    setElevation(24);
  }

  return (
    <div className="space-y-6">
      {/* 1. Interactive 3D Perspective & Mid Formula Sandbox */}
      <section className="theme-card p-5 sm:p-6" aria-label="3D Perspective and Mid Formula Sandbox">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] pb-3">
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-[var(--text-primary)]" aria-hidden="true" />
            <h2
              className="rounded-md px-2.5 py-0.5 text-sm font-bold"
              style={{ backgroundColor: 'var(--accent-bg)', color: 'var(--accent-text)' }}
            >
              3D Visual Lab & Midpoint Sandbox
            </h2>
          </div>

          <button
            type="button"
            onClick={handleResetView}
            className="theme-btn inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-card)] px-3 py-1 text-xs font-semibold text-[var(--text-primary)]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset View
          </button>
        </div>

        <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <label className="flex flex-col gap-1 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-subtle)] p-3 text-xs">
            <span className="font-semibold text-[var(--text-primary)]">
              Rotate X: <span className="font-mono">{rotX}deg</span>
            </span>
            <input
              type="range"
              min={-25}
              max={25}
              value={rotX}
              onChange={(e) => setRotX(Number(e.target.value))}
              aria-label="Rotate X"
            />
          </label>

          <label className="flex flex-col gap-1 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-subtle)] p-3 text-xs">
            <span className="font-semibold text-[var(--text-primary)]">
              Rotate Y: <span className="font-mono">{rotY}deg</span>
            </span>
            <input
              type="range"
              min={-25}
              max={25}
              value={rotY}
              onChange={(e) => setRotY(Number(e.target.value))}
              aria-label="Rotate Y"
            />
          </label>

          <label className="flex flex-col gap-1 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-subtle)] p-3 text-xs">
            <span className="font-semibold text-[var(--text-primary)]">
              Depth Elevation: <span className="font-mono">{elevation}px</span>
            </span>
            <input
              type="range"
              min={0}
              max={36}
              value={elevation}
              onChange={(e) => setElevation(Number(e.target.value))}
              aria-label="Depth Elevation"
            />
          </label>

          <label className="flex flex-col gap-1 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-subtle)] p-3 text-xs">
            <span className="font-semibold text-[var(--text-primary)]">
              Sandbox low: <span className="font-mono">{sandboxLow}</span>
            </span>
            <input
              type="range"
              min={0}
              max={8}
              value={sandboxLow}
              onChange={(e) => setSandboxLow(Number(e.target.value))}
              aria-label="Sandbox low index"
            />
          </label>

          <label className="flex flex-col gap-1 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-subtle)] p-3 text-xs">
            <span className="font-semibold text-[var(--text-primary)]">
              Sandbox high: <span className="font-mono">{sandboxHigh}</span>
            </span>
            <input
              type="range"
              min={0}
              max={8}
              value={sandboxHigh}
              onChange={(e) => setSandboxHigh(Number(e.target.value))}
              aria-label="Sandbox high index"
            />
          </label>
        </div>

        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-subtle)] px-4 py-2.5 font-mono text-xs text-[var(--text-primary)]">
          <span>
            {isTerminated
              ? `low (${sandboxLow}) > high (${sandboxHigh}) -> Loop terminates (target absent)`
              : `mid = floor((${sandboxLow} + ${sandboxHigh}) / 2) = ${computedMid}`}
          </span>
          <span className="text-[var(--text-muted)]">Generic placeholder array A[0..8]</span>
        </div>

        <div
          className="stage-3d-perspective overflow-x-auto rounded-2xl border border-[var(--border-color)] px-4 pb-6 pt-10"
          style={{ backgroundColor: 'var(--bg-stage)' }}
        >
          <div
            className="stage-3d-tilt grid min-w-[480px] grid-cols-9 gap-2.5 sm:min-w-0"
            style={{
              transform: `rotateX(${rotX}deg) rotateY(${rotY}deg)`
            }}
          >
            {GENERIC_INDICES.map((idx) => {
              const inWindow = !isTerminated && idx >= sandboxLow && idx <= sandboxHigh;
              const isMid = computedMid === idx;
              const isLow = sandboxLow === idx;
              const isHigh = sandboxHigh === idx;

              return (
                <div key={idx} className="relative flex flex-col items-center gap-2">
                  {(isLow || isMid || isHigh) && (
                    <div className="absolute -top-6 left-1/2 z-20 flex -translate-x-1/2 gap-0.5">
                      {isLow && (
                        <span className="rounded-full border border-[#191A23] bg-white px-1.5 py-0.5 font-mono text-[8px] font-bold text-[#191A23]">
                          L
                        </span>
                      )}
                      {isMid && (
                        <span
                          className="rounded-full border border-[#191A23] px-1.5 py-0.5 font-mono text-[8px] font-bold"
                          style={{ backgroundColor: 'var(--accent-bg)', color: 'var(--accent-text)' }}
                        >
                          M
                        </span>
                      )}
                      {isHigh && (
                        <span className="rounded-full border border-[#191A23] bg-white px-1.5 py-0.5 font-mono text-[8px] font-bold text-[#191A23]">
                          H
                        </span>
                      )}
                    </div>
                  )}

                  <div
                    className="tile-3d-wrap w-full"
                    style={{
                      transform: isMid
                        ? `translateZ(${elevation}px)`
                        : !inWindow
                          ? 'translateZ(-20px) scale(0.9)'
                          : 'translateZ(0px)',
                      opacity: inWindow ? 1 : 0.3
                    }}
                  >
                    <div
                      className="tile-3d-face flex h-12 w-full items-center justify-center font-mono text-xs font-semibold"
                      style={
                        isMid
                          ? { backgroundColor: 'var(--tile-active-bg)', color: 'var(--tile-active-text)' }
                          : { backgroundColor: 'var(--tile-bg)', color: 'var(--tile-text)' }
                      }
                    >
                      A[{idx}]
                    </div>
                    <div
                      className="tile-3d-lip"
                      style={{
                        backgroundColor: isMid ? 'var(--tile-active-lip)' : 'var(--tile-lip)'
                      }}
                    />
                  </div>

                  <span className="font-mono text-[10px]" style={{ color: 'var(--stage-muted)' }}>
                    idx {idx}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Interactive Binary Search Graphs */}
      <BinarySearchGraphs
        isCompleted={isCompleted}
        replayStep={replayStep}
        activeProblemId={activeProblemId}
        problemSpec={problemSpec}
      />

      {/* 2. Target 31 3D Replay & Linear vs Binary Search Race (Post-Run Only) */}
      {!isCompleted ? (
        <section
          aria-label="Target 31 Replay Locked"
          className="theme-card-subtle flex items-center gap-3 p-5 text-sm text-[var(--text-primary)]"
        >
          <Lock className="h-5 w-5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
          <p>
            Complete or reveal your current Tutor run to unlock the 3D step replay and Linear vs.
            Binary Search race for Target 31.
          </p>
        </section>
      ) : (
        <div className="space-y-6">
          <ArrayStage3D
            isCompleted={isCompleted}
            stepIndex={replayStep}
            onStepChange={onReplayStepChange}
            checkpoints={checkpoints}
            lang={lang}
            activeProblemId={activeProblemId}
            problemSpec={problemSpec}
            generatedProblems={generatedProblems}
            onSelectProblem={onSelectProblem}
          />

          <section
            className="theme-card p-5 sm:p-6"
            aria-label="Linear vs Binary Search Race"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] pb-3">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-[var(--text-primary)]" aria-hidden="true" />
                <h3
                  className="rounded-md px-2.5 py-0.5 text-sm font-bold"
                  style={{ backgroundColor: 'var(--accent-bg)', color: 'var(--accent-text)' }}
                >
                  Linear vs. Binary Search Race
                </h3>
              </div>
              <span className="font-mono text-xs text-[var(--text-muted)]">
                Pinned target 31: 6 vs 3 checks
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-subtle)] p-4">
                <div className="text-xs font-bold uppercase text-[var(--text-muted)]">
                  Linear Search · O(n)
                </div>
                <div className="mt-1 font-mono text-lg font-bold text-[var(--text-primary)]">
                  6 checks on Target 31
                </div>
                <p className="mt-1 font-mono text-xs text-[var(--text-muted)]">
                  Indices checked: 0, 1, 2, 3, 4, 5
                </p>
              </div>

              <div
                className="rounded-2xl border border-[var(--border-color)] p-4"
                style={{ backgroundColor: 'var(--badge-verified-bg)', color: 'var(--badge-verified-text)' }}
              >
                <div className="text-xs font-bold uppercase">
                  Binary Search · O(log n)
                </div>
                <div className="mt-1 font-mono text-lg font-bold">
                  3 checks on Target 31
                </div>
                <p className="mt-1 font-mono text-xs">
                  Indices checked: 4, 6, 5
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-subtle)] p-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[var(--text-primary)]">
                  Scale Array Size (n):{' '}
                  <span className="font-mono font-bold">{raceN.toLocaleString()}</span>
                </span>
                <span className="font-mono text-[var(--text-muted)]">
                  Worst-case steps: n vs floor(log2(n)) + 1
                </span>
              </div>

              <input
                type="range"
                min={9}
                max={1000000}
                step={1}
                value={raceN}
                onChange={(e) => setRaceN(Number(e.target.value))}
                aria-label="Scale array size n"
                className="w-full"
              />

              <div className="mt-3 grid grid-cols-2 gap-3 font-mono text-xs">
                <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-2.5">
                  <span className="block text-[10px] uppercase text-[var(--text-muted)]">
                    Linear Worst-Case
                  </span>
                  <span className="text-sm font-bold text-[var(--text-primary)]">
                    {raceN.toLocaleString()} checks
                  </span>
                </div>
                <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-2.5">
                  <span className="block text-[10px] uppercase text-[var(--text-muted)]">
                    Binary Worst-Case
                  </span>
                  <span className="text-sm font-bold text-[var(--text-primary)]">
                    {worstCaseBinary} checks
                  </span>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* 3. Absent Target (low > high) Extension Visualizer */}
      <section
        id="absent-target-visualizer"
        aria-label="Absent Target Extension Visualizer"
        className="theme-card p-5 sm:p-6"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] pb-3">
          <h3
            className="rounded-md px-2.5 py-0.5 text-sm font-bold"
            style={{ backgroundColor: 'var(--accent-bg)', color: 'var(--accent-text)' }}
          >
            Absent Target Visualizer (low &gt; high)
          </h3>
          <span className="rounded-full border border-[var(--border-color)] bg-[var(--bg-subtle)] px-3 py-0.5 font-mono text-xs font-semibold text-[var(--text-primary)]">
            [1, 4, 7, 10, 13], Target: {ABSENT_TARGET}
          </span>
        </div>

        <div className="mb-4 grid grid-cols-5 gap-2.5 pt-6">
          {ABSENT_ARRAY.map((val, idx) => {
            const isEliminated = idx < activeAbsent.low || idx > activeAbsent.high;
            const isMid = activeAbsent.mid === idx;
            const isLow = activeAbsent.low === idx;
            const isHigh = activeAbsent.high === idx;

            return (
              <div key={idx} className="relative flex flex-col items-center gap-1.5">
                {(isLow || isMid || isHigh) && (
                  <div className="absolute -top-6 left-1/2 flex -translate-x-1/2 gap-0.5 font-mono text-[9px] font-bold">
                    {isLow && (
                      <span className="rounded-full border border-[#191A23] bg-white px-1.5 py-0.5 text-[#191A23]">
                        L
                      </span>
                    )}
                    {isMid && (
                      <span
                        className="rounded-full border border-[#191A23] px-1.5 py-0.5"
                        style={{ backgroundColor: 'var(--accent-bg)', color: 'var(--accent-text)' }}
                      >
                        M
                      </span>
                    )}
                    {isHigh && (
                      <span className="rounded-full border border-[#191A23] bg-white px-1.5 py-0.5 text-[#191A23]">
                        H
                      </span>
                    )}
                  </div>
                )}

                <div
                  className="flex h-11 w-full items-center justify-center rounded-xl border border-[var(--border-color)] font-mono text-sm font-semibold transition-opacity"
                  style={
                    isMid
                      ? { backgroundColor: 'var(--accent-bg)', color: 'var(--accent-text)' }
                      : {
                          backgroundColor: 'var(--bg-card)',
                          color: 'var(--text-primary)',
                          opacity: isEliminated ? 0.3 : 1
                        }
                  }
                >
                  {val}
                </div>
                <span className="font-mono text-[10px] text-[var(--text-muted)]">idx {idx}</span>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-subtle)] p-3">
          <span className="font-mono text-xs text-[var(--text-primary)]">
            {activeAbsent.label}: {activeAbsent.summary}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAbsentStep((s) => Math.max(0, s - 1))}
              disabled={absentStep === 0}
              aria-label="Previous absent target step"
              className="theme-btn rounded-full bg-[var(--bg-card)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
              {absentStep + 1} / {ABSENT_STEPS.length}
            </span>
            <button
              type="button"
              onClick={() => setAbsentStep((s) => Math.min(ABSENT_STEPS.length - 1, s + 1))}
              disabled={absentStep === ABSENT_STEPS.length - 1}
              aria-label="Next absent target step"
              className="theme-btn rounded-full bg-[var(--bg-card)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] disabled:opacity-40"
            >
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
});
