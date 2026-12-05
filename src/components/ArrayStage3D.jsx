import { useEffect, useRef, useState } from 'react';
import {
  Box,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ListChecks,
  Pause,
  Play
} from 'lucide-react';
import { CONCEPT_CARD } from '../data/conceptCard.js';
import {
  BINARY_SEARCH_PROBLEMS,
  DEFAULT_PROBLEM_ID,
  computeBinarySearchTrace,
  getProblemById
} from '../data/binarySearchProblems.js';
import { UI_COPY } from '../data/i18n.js';

export function buildReplaySteps(problemId = DEFAULT_PROBLEM_ID) {
  const problem = getProblemById(problemId);
  const trace = computeBinarySearchTrace(problem.array, problem.target);
  if (problem.array.length === 0) {
    return [
      {
        id: 'init',
        label: 'Init',
        low: 0,
        high: -1,
        mid: null,
        summary: `Empty array []: low = 0 > high = -1 -> loop terminates immediately, return -1.`
      }
    ];
  }

  const steps = [
    {
      id: 'init',
      label: 'Init',
      low: 0,
      high: problem.array.length - 1,
      mid: null,
      summary: `Initialize low = 0, high = ${problem.array.length - 1} across ${problem.array.length} ${problem.array.length === 1 ? 'element' : 'elements'}.`
    },
    ...trace.iterations.map((iter) => ({
      id: `iter-${iter.iteration}`,
      label: `Iter ${iter.iteration}`,
      low: iter.low,
      high: iter.high,
      mid: iter.mid,
      midValue: iter.midValue,
      summary: `low=${iter.low}, high=${iter.high}, mid=${iter.mid} -> array[${iter.mid}]=${iter.midValue} (${iter.comparison}; ${iter.update})`
    }))
  ];

  if (!trace.found) {
    steps.push({
      id: 'terminated',
      label: 'End',
      low: trace.finalLow,
      high: trace.finalHigh,
      mid: null,
      summary: `low=${trace.finalLow} > high=${trace.finalHigh}: target ${problem.target} is absent, return -1.`
    });
  }

  return steps;
}

export const REPLAY_STEPS = buildReplaySteps(DEFAULT_PROBLEM_ID);

export function ArrayStage3D({
  isCompleted,
  stepIndex,
  onStepChange,
  checkpoints,
  lang = 'en',
  activeProblemId = DEFAULT_PROBLEM_ID,
  onSelectProblem
}) {
  const copy = (UI_COPY[lang] || UI_COPY.en).stage;
  const [showRequirements, setShowRequirements] = useState(false);
  const [is3DMode, setIs3DMode] = useState(() => {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return true;
  });
  const tiltRef = useRef(null);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const problem = getProblemById(activeProblemId);
  const replaySteps = buildReplaySteps(problem.id);
  const { array, target } = problem;
  const { requiredPoints } = CONCEPT_CARD.pinnedProblem;
  const activeStep = isCompleted ? replaySteps[stepIndex] || replaySteps[0] : null;

  useEffect(() => {
    if (!isCompleted) {
      setIsAutoPlaying(false);
    }
  }, [isCompleted]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return undefined;
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (e) => {
      if (e.matches) {
        setIs3DMode(false);
      }
    };
    mq.addEventListener?.('change', handleChange);
    return () => mq.removeEventListener?.('change', handleChange);
  }, []);

  useEffect(() => {
    if (!isCompleted || !isAutoPlaying) return undefined;
    const timer = window.setInterval(() => {
      onStepChange((prev) => {
        if (prev >= replaySteps.length - 1) {
          setIsAutoPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1350);
    return () => window.clearInterval(timer);
  }, [isCompleted, isAutoPlaying, onStepChange, replaySteps.length]);

  // 60fps global cursor parallax (±9deg) via rAF lerp + CSS vars
  useEffect(() => {
    const el = tiltRef.current;
    if (!el) return undefined;

    if (!is3DMode) {
      el.style.setProperty('--stage-rx', '0deg');
      el.style.setProperty('--stage-ry', '0deg');
      return undefined;
    }

    const reduceMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) return undefined;

    const target = { x: 0, y: 0 };
    const current = { x: 0, y: 0 };
    let rafId = null;

    function tick() {
      current.x += (target.x - current.x) * 0.14;
      current.y += (target.y - current.y) * 0.14;

      el.style.setProperty('--stage-ry', `${(current.x * 9).toFixed(2)}deg`);
      el.style.setProperty('--stage-rx', `${(-current.y * 9).toFixed(2)}deg`);

      if (
        Math.abs(target.x - current.x) > 0.001 ||
        Math.abs(target.y - current.y) > 0.001
      ) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    }

    function ensureLoop() {
      if (!rafId) rafId = window.requestAnimationFrame(tick);
    }

    function handleMouseMove(e) {
      const w = window.innerWidth || 1280;
      const h = window.innerHeight || 720;
      target.x = Math.max(-1, Math.min(1, (e.clientX / w - 0.5) * 2));
      target.y = Math.max(-1, Math.min(1, (e.clientY / h - 0.5) * 2));
      ensureLoop();
    }

    function handleReset() {
      target.x = 0;
      target.y = 0;
      ensureLoop();
    }

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    document.addEventListener('mouseleave', handleReset);
    window.addEventListener('blur', handleReset);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleReset);
      window.removeEventListener('blur', handleReset);
    };
  }, [is3DMode]);

  function handleToggle3DMode() {
    setIs3DMode((prev) => !prev);
  }

  function handleToggleAutoPlay() {
    if (!isCompleted) return;
    if (isAutoPlaying) {
      setIsAutoPlaying(false);
      return;
    }
    if (stepIndex >= replaySteps.length - 1) {
      onStepChange(0);
    }
    setIsAutoPlaying(true);
  }

  function handleManualStep(nextIdx) {
    setIsAutoPlaying(false);
    onStepChange(nextIdx);
  }

  return (
    <section
      aria-label="Pinned Binary Search 3D Array Stage"
      className="theme-stage-card p-5"
    >
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className="rounded-md px-2.5 py-0.5 text-xs font-bold"
            style={{ backgroundColor: 'var(--accent-bg)', color: 'var(--accent-text)' }}
          >
            {copy.practiceProblem}
          </span>
          <span className="rounded-full bg-white px-3 py-0.5 font-mono text-xs font-semibold text-[#191A23]">
            {copy.target}: {target}
          </span>
          {onSelectProblem && (
            <select
              aria-label="Select Binary Search problem"
              value={problem.id}
              onChange={(e) => onSelectProblem(e.target.value)}
              className="rounded-full border border-white/25 bg-white/10 px-3 py-1 font-mono text-xs font-semibold text-white transition-colors hover:border-white focus:outline-none"
            >
              {BINARY_SEARCH_PROBLEMS.map((p) => (
                <option key={p.id} value={p.id} className="bg-[#191A23] text-white">
                  {p.id === DEFAULT_PROBLEM_ID ? `${p.label} [Official]` : p.label}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleToggle3DMode}
            aria-pressed={is3DMode}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-medium text-white transition-colors hover:border-white"
          >
            <Box className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{is3DMode ? copy.perspective3D : copy.flat2D}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowRequirements((prev) => !prev)}
            aria-expanded={showRequirements}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-medium text-white transition-colors hover:border-white"
          >
            <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{copy.requiredPointsBtn}</span>
            {showRequirements ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {showRequirements && (
        <div className="mb-4 rounded-2xl border border-white/15 bg-white/5 p-3.5">
          <p className="mb-2 text-xs font-semibold text-white">
            {copy.requiredPointsHeading}
          </p>
          <ol className="grid grid-cols-1 gap-1.5 text-xs text-slate-200 sm:grid-cols-2">
            {requiredPoints.map((pt, idx) => (
              <li key={pt.key} className="flex items-center gap-1.5">
                <span className="font-mono text-[11px] font-bold text-white">
                  {idx + 1}.
                </span>
                <span className={checkpoints?.[pt.key] ? 'font-semibold underline' : ''}>
                  {pt.label}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* 3D Transforms Playground Stage */}
      <div
        className={`${is3DMode ? 'stage-3d-perspective stage-3d-active' : ''} overflow-x-auto rounded-2xl border border-white/15 px-2.5 pb-4 pt-8 sm:px-4`}
        style={{ backgroundColor: 'var(--bg-stage-inner)' }}
      >
        <div
          ref={tiltRef}
          className={`stage-3d-tilt grid gap-1.5 sm:gap-2 ${array.length > 5 ? 'min-w-[460px] sm:min-w-0' : ''}`}
          style={{
            gridTemplateColumns: `repeat(${Math.max(array.length, 1)}, minmax(0, 1fr))`,
            '--stage-rx': '0deg',
            '--stage-ry': '0deg',
            transform: is3DMode
              ? 'rotateX(var(--stage-rx)) rotateY(var(--stage-ry))'
              : 'none'
          }}
          role="group"
          aria-label="3D Binary Search array tiles with 0-based indices"
        >
          {array.length === 0 ? (
            <div className="flex h-16 items-center justify-center rounded-xl border border-dashed border-white/25 bg-white/5 px-4 text-center font-mono text-xs text-slate-300">
              Empty array [] — low = 0, high = -1 (loop does not execute; returns -1)
            </div>
          ) : (
            array.map((value, idx) => {
            const isEliminated = activeStep
              ? idx < activeStep.low || idx > activeStep.high
              : false;
            const isLow = activeStep ? idx === activeStep.low : false;
            const isHigh = activeStep ? idx === activeStep.high : false;
            const isMid = activeStep && activeStep.mid !== null ? idx === activeStep.mid : false;
            const isFound = Boolean(isMid && activeStep?.midValue === target);

            let stateClass = '';
            let faceStyle = {
              backgroundColor: 'var(--tile-bg)',
              color: 'var(--tile-text)'
            };
            let lipStyle = {
              backgroundColor: 'var(--tile-lip)'
            };

            if (isFound || isMid) {
              stateClass = is3DMode ? (isFound ? 'tile-3d-found' : 'tile-3d-mid') : '';
              faceStyle = {
                backgroundColor: 'var(--tile-active-bg)',
                color: 'var(--tile-active-text)',
                fontWeight: 700
              };
              lipStyle = {
                backgroundColor: 'var(--tile-active-lip)'
              };
            } else if (isEliminated) {
              stateClass = is3DMode ? 'tile-3d-eliminated' : 'opacity-30';
            }

            const pointerBadges = [];
            if (isLow) pointerBadges.push({ label: 'LOW', active: false });
            if (isMid) pointerBadges.push({ label: 'MID', active: true });
            if (isHigh) pointerBadges.push({ label: 'HIGH', active: false });

            return (
              <div key={idx} className="relative flex flex-col items-center gap-2">
                {pointerBadges.length > 0 && (
                  <div
                    className="absolute -top-6 left-1/2 z-20 flex -translate-x-1/2 items-center gap-0.5"
                    aria-hidden="true"
                  >
                    {pointerBadges.map((b) => (
                      <span
                        key={b.label}
                        className="rounded-full border border-[#191A23] px-1.5 py-0.5 font-mono text-[8px] font-bold leading-none sm:text-[9px]"
                        style={{
                          backgroundColor: b.active ? 'var(--accent-bg)' : '#FFFFFF',
                          color: b.active ? 'var(--accent-text)' : '#191A23'
                        }}
                      >
                        {b.label}
                      </span>
                    ))}
                  </div>
                )}

                <div
                  className={`tile-3d-wrap w-full ${stateClass}`}
                  aria-label={`Index ${idx}, value ${value}${
                    pointerBadges.length
                      ? `, pointers ${pointerBadges.map((p) => p.label).join(' ')}`
                      : ''
                  }`}
                >
                  <div
                    className="tile-3d-face flex h-11 w-full items-center justify-center font-mono text-xs sm:h-12 sm:text-sm"
                    style={faceStyle}
                  >
                    <span>{value}</span>
                    {isFound && (
                      <span
                        className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full border border-[#191A23] bg-[#191A23] text-[#B9FF66]"
                        aria-label="Verified target"
                      >
                        <Check className="h-2.5 w-2.5" aria-hidden="true" />
                      </span>
                    )}
                  </div>
                  {is3DMode && (
                    <div className="tile-3d-lip" style={lipStyle} aria-hidden="true" />
                  )}
                </div>

                <span
                  className="font-mono text-[10px] font-medium"
                  style={{ color: 'var(--stage-muted)' }}
                  aria-hidden="true"
                >
                  idx {idx}
                </span>
              </div>
            );
          })
          )}
        </div>
      </div>

      {/* Post-Run 3D Step Replay */}
      {isCompleted && activeStep && (
        <div className="mt-4 flex flex-col gap-3 border-t border-white/15 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              {copy.replayTitle}
            </span>
            <span className="font-mono text-xs text-slate-300">{activeStep.summary}</span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleManualStep(Math.max(0, stepIndex - 1))}
                disabled={stepIndex === 0}
                aria-label="Previous replay step"
                className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-medium text-white hover:border-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                {copy.prev}
              </button>

              <button
                type="button"
                onClick={handleToggleAutoPlay}
                aria-label={isAutoPlaying ? 'Pause Auto Play' : 'Start Auto Play'}
                className="inline-flex items-center gap-1 rounded-full border border-[#191A23] px-3 py-1 text-xs font-semibold"
                style={{ backgroundColor: 'var(--accent-bg)', color: 'var(--accent-text)' }}
              >
                {isAutoPlaying ? (
                  <>
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    {copy.pause}
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    {copy.autoPlay}
                  </>
                )}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Replay step selector">
              {replaySteps.map((step, idx) => (
                <button
                  key={step.id}
                  type="button"
                  role="tab"
                  aria-selected={stepIndex === idx}
                  onClick={() => handleManualStep(idx)}
                  className="rounded-full px-3 py-1 font-mono text-xs font-semibold transition-colors"
                  style={
                    stepIndex === idx
                      ? { backgroundColor: 'var(--accent-bg)', color: 'var(--accent-text)' }
                      : {
                          border: '1px solid rgba(255,255,255,0.2)',
                          backgroundColor: 'rgba(255,255,255,0.05)',
                          color: '#CBD5E1'
                        }
                  }
                >
                  {step.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => handleManualStep(Math.min(replaySteps.length - 1, stepIndex + 1))}
              disabled={stepIndex === replaySteps.length - 1}
              aria-label="Next replay step"
              className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-medium text-white hover:border-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              {copy.next}
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
