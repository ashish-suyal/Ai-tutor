import { useEffect, useRef, useState } from 'react';
import { BookOpen, MoveHorizontal, Sparkles } from 'lucide-react';

const SENSITIVITY_SCALE = {
  Low: 0.45,
  Med: 0.75,
  High: 1.0
};

export function deriveRobotState({ runState, isSubmitting, isSpeaking }) {
  if (isSubmitting) return 'thinking';
  if (isSpeaking) return 'speaking';
  if (
    runState.status === 'completed' &&
    (runState.outcome === 'Demonstrated Understanding' || runState.outcome === 'Developing')
  ) {
    return 'celebrate';
  }
  const lastTutor = [...(runState.messages || [])]
    .reverse()
    .find((m) => m.role === 'tutor');
  if (!lastTutor) return 'idle';
  if (lastTutor.hasMisconception) return 'misconception';
  if (lastTutor.action === 'hint_1' || lastTutor.action === 'hint_2') return 'hint';
  return 'idle';
}

function getConceptualExplanation(language) {
  if (language === 'hi-IN') {
    return 'बाइनरी सर्च एक सॉर्टेड एरे में काम करता है। सबसे पहले low बराबर 0 और high बराबर n माइनस 1 रखें। फिर mid बराबर floor((low + high) / 2) निकालें और array at index mid की तुलना target से करें। यदि वह छोटा है तो low को mid + 1 करें, यदि बड़ा है तो high को mid - 1 करें। इसकी समय जटिलता big O of log n है।';
  }
  if (language === 'hinglish') {
    return 'Binary Search ek ascending sorted array par kaam karta hai. Pehle low = 0 aur high = n - 1 set karo. Har step mein mid = floor((low + high) / 2) nikalo aur array at index mid ko target se compare karo. Chhota ho toh low = mid + 1, bada ho toh high = mid - 1. Time complexity big O of log n aur space big O of 1 hoti hai.';
  }
  return 'Binary Search works on an ascending sorted array with distinct elements. Start with low equal to 0 and high equal to n minus 1. Compute mid equal to floor of low plus high divided by 2, then compare array at index mid to target. If smaller, set low to mid plus 1; if larger, set high to mid minus 1. Repeat while low is less than or equal to high, running in big O of log n time and big O of 1 space.';
}

export function RobotTutor3D({ runState, isSubmitting, voiceTutor }) {
  const [isMoving, setIsMoving] = useState(false);
  const [isDancing, setIsDancing] = useState(false);
  const [autoCelebrateDance, setAutoCelebrateDance] = useState(false);
  const [sensitivity, setSensitivity] = useState('High');

  const stageRef = useRef(null);
  const sensitivityRef = useRef(SENSITIVITY_SCALE.High);

  const isSpeaking = Boolean(voiceTutor?.isSpeaking);
  const robotState = deriveRobotState({ runState, isSubmitting, isSpeaking });
  const activeDance = isDancing || autoCelebrateDance;

  useEffect(() => {
    sensitivityRef.current = SENSITIVITY_SCALE[sensitivity] || 1.0;
  }, [sensitivity]);

  useEffect(() => {
    if (
      runState.status === 'completed' &&
      (runState.outcome === 'Demonstrated Understanding' || runState.outcome === 'Developing')
    ) {
      setAutoCelebrateDance(true);
      const timer = window.setTimeout(() => setAutoCelebrateDance(false), 2600);
      return () => window.clearTimeout(timer);
    }
    setAutoCelebrateDance(false);
    return undefined;
  }, [runState.status, runState.outcome]);

  // High-sensitivity 60fps rAF lerp tracking via CSS variables (zero React re-renders)
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return undefined;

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

      const s = sensitivityRef.current;
      const ry = (current.x * 22 * s).toFixed(2);
      const rx = (-current.y * 14 * s).toFixed(2);
      const px = (current.x * 8 * s).toFixed(2);
      const py = (current.y * 5 * s).toFixed(2);
      const torsoY = (current.x * 7 * s).toFixed(2);
      const antY = (current.x * 10 * s).toFixed(2);

      el.style.setProperty('--rx', `${rx}deg`);
      el.style.setProperty('--ry', `${ry}deg`);
      el.style.setProperty('--px', `${px}px`);
      el.style.setProperty('--py', `${py}px`);
      el.style.setProperty('--torso-ry', `${torsoY}deg`);
      el.style.setProperty('--ant-ry', `${antY}deg`);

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
      if (!rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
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
  }, []);

  function handleExplainConcept() {
    if (!voiceTutor?.isSupported) return;
    const text = getConceptualExplanation(voiceTutor.language);
    voiceTutor.speak(text, 'robot-concept');
  }

  let coreColor = 'var(--robot-visor)';
  if (robotState === 'hint') coreColor = '#F59E0B';
  else if (robotState === 'misconception') coreColor = '#F43F5E';
  else if (robotState === 'celebrate') coreColor = '#10B981';

  const statusLabel = activeDance
    ? 'dancing'
    : isMoving
      ? 'patrolling'
      : robotState;

  return (
    <section
      ref={stageRef}
      aria-label="3D Animated Robot Tutor Stage"
      data-testid="robot-tutor-stage"
      data-robot-state={statusLabel}
      className="theme-card overflow-hidden p-4 sm:p-5"
      style={{
        '--rx': '0deg',
        '--ry': '0deg',
        '--px': '0px',
        '--py': '0px',
        '--torso-ry': '0deg',
        '--ant-ry': '0deg'
      }}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span
          className="rounded-md px-2.5 py-0.5 text-xs font-bold"
          style={{ backgroundColor: 'var(--accent-bg)', color: 'var(--accent-text)' }}
        >
          3D AI Companion
        </span>

        <div className="flex items-center gap-1.5">
          <div
            role="group"
            aria-label="Robot tracking sensitivity"
            className="inline-flex items-center rounded-full border border-[var(--border-color)] bg-[var(--bg-subtle)] p-0.5"
          >
            {['Low', 'Med', 'High'].map((level) => (
              <button
                key={level}
                type="button"
                aria-pressed={sensitivity === level}
                onClick={() => setSensitivity(level)}
                className="rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold transition-colors"
                style={
                  sensitivity === level
                    ? { backgroundColor: 'var(--accent-bg)', color: 'var(--accent-text)' }
                    : { color: 'var(--text-muted)' }
                }
              >
                {level}
              </button>
            ))}
          </div>

          <span className="rounded-full border border-[var(--border-color)] bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--text-primary)]">
            {statusLabel}
          </span>
        </div>
      </div>

      {/* Pure CSS 3D Robot Stage */}
      <div className="robot-stage-3d relative flex h-52 items-center justify-center overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-subtle)]">
        <div
          className={`robot-preserve-3d relative flex flex-col items-center ${
            isMoving ? 'robot-patrol' : 'robot-float'
          }`}
        >
          <div
            className={`robot-preserve-3d flex flex-col items-center ${
              activeDance ? 'robot-dance-body' : ''
            }`}
          >
            {/* Antenna (trails slightly with --ant-ry) */}
            <div
              className="flex flex-col items-center"
              style={{ transform: 'rotateY(var(--ant-ry))' }}
            >
              <span
                className="h-2.5 w-2.5 rounded-full border border-[var(--robot-body-border)]"
                style={{
                  backgroundColor: coreColor,
                  boxShadow: `0 0 8px ${coreColor}`
                }}
              />
              <span className="h-2.5 w-1 bg-[var(--robot-limb)]" />
            </div>

            {/* 3D Head Cube (Mouse Tracking via --rx/--ry) */}
            <div
              className={`robot-preserve-3d relative flex h-16 w-20 flex-col items-center justify-center rounded-2xl border-2 ${
                robotState === 'misconception' ? 'robot-head-shake' : ''
              }`}
              style={{
                backgroundColor: 'var(--robot-body)',
                borderColor: 'var(--robot-body-border)',
                transform: 'rotateX(var(--rx)) rotateY(var(--ry)) translateZ(14px)',
                boxShadow: '0 4px 0 rgba(15, 23, 42, 0.35)'
              }}
            >
              {/* Visor */}
              <div
                className="flex h-10 w-16 flex-col items-center justify-center gap-1.5 rounded-xl bg-[#0B1120] px-2"
                style={{ border: '1px solid var(--robot-visor)' }}
              >
                {/* Shifting Eyes / Pupils via --px / --py */}
                <div
                  className="flex w-full items-center justify-around"
                  style={{ transform: 'translate3d(var(--px), var(--py), 0)' }}
                >
                  <span
                    className="robot-eye-blink h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: 'var(--robot-visor)' }}
                  />
                  <span
                    className="robot-eye-blink h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: 'var(--robot-visor)' }}
                  />
                </div>

                {/* Equalizer Mouth */}
                <div className="flex h-2.5 items-end justify-center gap-0.5">
                  {isSpeaking ? (
                    [0, 120, 240, 80].map((delay, idx) => (
                      <span
                        key={idx}
                        className="voice-eq-bar h-2.5 w-1 rounded-full"
                        style={{
                          backgroundColor: 'var(--robot-visor)',
                          animationDelay: `${delay}ms`
                        }}
                      />
                    ))
                  ) : (
                    <span
                      className="h-0.5 w-6 rounded-full"
                      style={{ backgroundColor: 'var(--robot-visor)' }}
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Neck */}
            <div className="h-1.5 w-5 bg-[var(--robot-limb)]" />

            {/* Torso + Articulated Left/Right Arms (leans subtly via --torso-ry) */}
            <div
              className="robot-preserve-3d relative flex items-start justify-center"
              style={{ transform: 'rotateY(var(--torso-ry))' }}
            >
              <div
                className={`mr-1.5 mt-1 h-12 w-3 rounded-full border border-[var(--robot-body-border)] ${
                  activeDance ? 'robot-dance-arm-l' : ''
                }`}
                style={{
                  backgroundColor: 'var(--robot-limb)',
                  transform: !activeDance && robotState === 'idle' ? 'rotateZ(8deg)' : undefined
                }}
              />

              <div
                className="flex h-16 w-16 flex-col items-center justify-center rounded-2xl border-2"
                style={{
                  backgroundColor: 'var(--robot-body)',
                  borderColor: 'var(--robot-body-border)',
                  transform: 'translateZ(8px)',
                  boxShadow: '0 4px 0 rgba(15, 23, 42, 0.35)'
                }}
              >
                <span
                  className="h-5 w-5 rounded-full border border-white/30"
                  style={{
                    backgroundColor: coreColor,
                    boxShadow: `0 0 12px ${coreColor}`
                  }}
                />
                <span className="mt-1.5 h-1 w-8 rounded-full bg-slate-500/40" />
              </div>

              <div
                className={`ml-1.5 mt-1 h-12 w-3 rounded-full border border-[var(--robot-body-border)] ${
                  activeDance
                    ? 'robot-dance-arm-r'
                    : isSpeaking
                      ? 'robot-speak-arm-r'
                      : ''
                }`}
                style={{
                  backgroundColor: 'var(--robot-limb)',
                  transformOrigin: 'top center',
                  transform:
                    !activeDance && !isSpeaking && robotState === 'hint'
                      ? 'rotateZ(-125deg)'
                      : !activeDance && !isSpeaking
                        ? 'rotateZ(-8deg)'
                        : undefined
                }}
              />
            </div>

            {/* Articulated Legs */}
            <div className="robot-preserve-3d mt-0.5 flex items-start justify-center gap-3">
              <div
                className={`h-8 w-3.5 rounded-b-lg border border-[var(--robot-body-border)] ${
                  isMoving ? 'robot-walk-l' : ''
                }`}
                style={{ backgroundColor: 'var(--robot-limb)' }}
              />
              <div
                className={`h-8 w-3.5 rounded-b-lg border border-[var(--robot-body-border)] ${
                  isMoving ? 'robot-walk-r' : ''
                }`}
                style={{ backgroundColor: 'var(--robot-limb)' }}
              />
            </div>
          </div>

          <div className="mt-2 h-2.5 w-20 rounded-full bg-slate-900/25 blur-[2px]" />
        </div>
      </div>

      {/* Interactive Robot Controls */}
      <div className="mt-3 grid grid-cols-3 gap-2">
        <button
          type="button"
          aria-pressed={isMoving}
          onClick={() => setIsMoving((v) => !v)}
          className="theme-btn inline-flex items-center justify-center gap-1 rounded-xl px-2.5 py-2 text-xs font-semibold transition-colors"
          style={
            isMoving
              ? { backgroundColor: 'var(--accent-bg)', color: 'var(--accent-text)' }
              : { backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)' }
          }
        >
          <MoveHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Move</span>
        </button>

        <button
          type="button"
          aria-pressed={isDancing}
          onClick={() => setIsDancing((v) => !v)}
          className="theme-btn inline-flex items-center justify-center gap-1 rounded-xl px-2.5 py-2 text-xs font-semibold transition-colors"
          style={
            isDancing
              ? { backgroundColor: 'var(--accent-bg)', color: 'var(--accent-text)' }
              : { backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)' }
          }
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Dance</span>
        </button>

        <button
          type="button"
          onClick={handleExplainConcept}
          disabled={!voiceTutor?.isSupported}
          title={
            voiceTutor?.isSupported
              ? 'Explain Binary Search concepts aloud'
              : 'Speech synthesis unavailable'
          }
          className="theme-btn inline-flex items-center justify-center gap-1 rounded-xl bg-[var(--bg-card)] px-2.5 py-2 text-xs font-semibold text-[var(--text-primary)] disabled:opacity-45"
        >
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Explain</span>
        </button>
      </div>
    </section>
  );
}
