import { memo, useEffect, useRef, useState } from 'react';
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

export const RobotTutor3D = memo(function RobotTutor3D({ runState, isSubmitting, voiceTutor }) {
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
      const px = (current.x * 9 * s).toFixed(2);
      const py = (current.y * 6 * s).toFixed(2);
      const torsoY = (current.x * 7 * s).toFixed(2);

      el.style.setProperty('--rx', `${rx}deg`);
      el.style.setProperty('--ry', `${ry}deg`);
      el.style.setProperty('--px', `${px}px`);
      el.style.setProperty('--py', `${py}px`);
      el.style.setProperty('--torso-ry', `${torsoY}deg`);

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

      {/* Multi-Layered Glossy 3D SVG Humanoid AI Companion */}
      <div
        className="robot-stage-3d relative flex h-48 items-center justify-center overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-subtle)] sm:h-56"
        style={{ perspective: '1000px' }}
      >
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
            {/* 1. Spherical Glossy White Helmet (translateZ(22px)) + 2. Curved Black Visor (translateZ(32px)) */}
            <div
              className={`robot-preserve-3d relative h-[78px] w-[104px] ${
                robotState === 'misconception' ? 'robot-head-shake' : ''
              }`}
              style={{
                transform: 'rotateX(var(--rx)) rotateY(var(--ry)) translateZ(22px)'
              }}
            >
              {/* Layer A: Pearl-White Spherical Helmet + Matte-Black Recessed Ear-Pods */}
              <svg
                viewBox="0 0 104 78"
                className="h-full w-full overflow-visible drop-shadow-[0_6px_12px_rgba(15,23,42,0.22)]"
                aria-hidden="true"
              >
                <defs>
                  <radialGradient id="helmetPearlGrad" cx="32%" cy="24%" r="76%">
                    <stop offset="0%" stopColor="#FFFFFF" />
                    <stop offset="52%" stopColor="#F1F5F9" />
                    <stop offset="86%" stopColor="#CBD5E1" />
                    <stop offset="100%" stopColor="#94A3B8" />
                  </radialGradient>
                  <linearGradient id="earPodGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#334155" />
                    <stop offset="55%" stopColor="#0F172A" />
                    <stop offset="100%" stopColor="#020617" />
                  </linearGradient>
                </defs>

                {/* Left & Right Matte-Black Recessed Ear-Pods */}
                <rect x="2" y="25" width="11" height="28" rx="5.5" fill="url(#earPodGrad)" stroke="#475569" strokeWidth="1" />
                <circle cx="7.5" cy="39" r="2.2" fill="#22D3EE" opacity="0.75" />
                <rect x="91" y="25" width="11" height="28" rx="5.5" fill="url(#earPodGrad)" stroke="#475569" strokeWidth="1" />
                <circle cx="96.5" cy="39" r="2.2" fill="#22D3EE" opacity="0.75" />

                {/* Spherical Pearl-White Helmet Shell */}
                <rect
                  x="10"
                  y="3"
                  width="84"
                  height="72"
                  rx="36"
                  fill="url(#helmetPearlGrad)"
                  stroke="#CBD5E1"
                  strokeWidth="1.2"
                />
                {/* Top-Left Specular Highlight */}
                <ellipse
                  cx="34"
                  cy="16"
                  rx="16"
                  ry="6.5"
                  transform="rotate(-14 34 16)"
                  fill="#FFFFFF"
                  opacity="0.82"
                />
              </svg>

              {/* Layer B: Curved Glossy Black Visor + Neon Cyan LED Halo + Expressive Eyes (translateZ(32px)) */}
              <div
                className="robot-preserve-3d pointer-events-none absolute inset-x-[15px] top-[15px] h-[50px]"
                style={{ transform: 'translateZ(10px)' }}
              >
                <svg
                  viewBox="0 0 74 50"
                  className="h-full w-full overflow-visible"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="visorGlassGrad" x1="0" y1="0" x2="0.2" y2="1">
                      <stop offset="0%" stopColor="#111827" />
                      <stop offset="45%" stopColor="#030712" />
                      <stop offset="100%" stopColor="#0F172A" />
                    </linearGradient>
                    <linearGradient id="visorSheenGrad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.24" />
                      <stop offset="48%" stopColor="#FFFFFF" stopOpacity="0.04" />
                      <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                    </linearGradient>
                    <filter id="cyanLedGlow" x="-30%" y="-30%" width="160%" height="160%">
                      <feGaussianBlur stdDeviation="2.2" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                    <radialGradient id="eyeVioletBlue" cx="38%" cy="35%" r="65%">
                      <stop offset="0%" stopColor="#E0F2FE" />
                      <stop offset="45%" stopColor="#38BDF8" />
                      <stop offset="100%" stopColor="#6366F1" />
                    </radialGradient>
                  </defs>

                  {/* Curved Glass Visor Path with Gentle Wavy Smile Contour at Bottom */}
                  <path
                    d="M 10 4 Q 37 1 64 4 Q 72 6 72 22 Q 72 40 58 43 Q 47 45 37 47 Q 27 45 16 43 Q 2 40 2 22 Q 2 6 10 4 Z"
                    fill="url(#visorGlassGrad)"
                    stroke="#22D3EE"
                    strokeWidth="2"
                    filter="url(#cyanLedGlow)"
                  />

                  {/* Expressive Eyes Group Tracking Cursor (--px, --py) */}
                  <g
                    style={{
                      transform: 'translate3d(var(--px), var(--py), 0)'
                    }}
                  >
                    {robotState === 'celebrate' ? (
                      <>
                        <path
                          d="M 17 25 Q 23 17 29 25"
                          fill="none"
                          stroke="#38BDF8"
                          strokeWidth="3.2"
                          strokeLinecap="round"
                          filter="url(#cyanLedGlow)"
                        />
                        <path
                          d="M 45 25 Q 51 17 57 25"
                          fill="none"
                          stroke="#38BDF8"
                          strokeWidth="3.2"
                          strokeLinecap="round"
                          filter="url(#cyanLedGlow)"
                        />
                      </>
                    ) : robotState === 'thinking' ? (
                      <>
                        <rect
                          x="16"
                          y="20"
                          width="14"
                          height="5.5"
                          rx="2.75"
                          fill="#22D3EE"
                          filter="url(#cyanLedGlow)"
                          className="animate-pulse"
                        />
                        <rect
                          x="44"
                          y="20"
                          width="14"
                          height="5.5"
                          rx="2.75"
                          fill="#22D3EE"
                          filter="url(#cyanLedGlow)"
                          className="animate-pulse"
                        />
                      </>
                    ) : (
                      <g className="robot-eye-blink" style={{ transformOrigin: '37px 23px' }}>
                        <circle
                          cx="23"
                          cy="23"
                          r="6.2"
                          fill="url(#eyeVioletBlue)"
                          filter="url(#cyanLedGlow)"
                          className={isSpeaking ? 'animate-pulse' : ''}
                        />
                        <circle cx="21" cy="20.8" r="1.8" fill="#FFFFFF" opacity="0.92" />
                        <circle
                          cx="51"
                          cy="23"
                          r="6.2"
                          fill="url(#eyeVioletBlue)"
                          filter="url(#cyanLedGlow)"
                          className={isSpeaking ? 'animate-pulse' : ''}
                        />
                        <circle cx="49" cy="20.8" r="1.8" fill="#FFFFFF" opacity="0.92" />
                      </g>
                    )}
                  </g>

                  {/* Subtle Diagonal Glass Reflection Sheen */}
                  <path
                    d="M 11 5 Q 37 2 55 5 L 24 38 Q 10 35 4 22 Q 4 7 11 5 Z"
                    fill="url(#visorSheenGrad)"
                  />
                </svg>
              </div>
            </div>

            {/* 3. Matte-Black Cylindrical Neck Joint */}
            <div
              className="relative -mt-1 h-3 w-7 rounded-b-md border border-slate-700"
              style={{
                background: 'linear-gradient(90deg, #0F172A 0%, #334155 45%, #020617 100%)',
                transform: 'translateZ(10px)'
              }}
              aria-hidden="true"
            />

            {/* Torso (translateZ(12px)) + Embedded Chest Screen (translateZ(20px)) + Articulated Arms (translateZ(14px)) */}
            <div
              className="robot-preserve-3d relative -mt-0.5 flex items-start justify-center"
              style={{ transform: 'rotateY(var(--torso-ry))' }}
            >
              {/* Left Articulated Mechanical Arm (translateZ(14px)) */}
              <div
                className={`robot-preserve-3d -mr-1.5 mt-1 ${
                  activeDance ? 'robot-dance-arm-l' : ''
                }`}
                style={{
                  transformOrigin: '14px 7px',
                  transform:
                    !activeDance && robotState === 'idle'
                      ? 'translateZ(14px) rotateZ(10deg)'
                      : 'translateZ(14px)'
                }}
              >
                <svg viewBox="0 0 24 58" className="h-[58px] w-[24px] overflow-visible" aria-hidden="true">
                  <defs>
                    <linearGradient id="armPearlL" x1="0" y1="0" x2="1" y2="0.6">
                      <stop offset="0%" stopColor="#FFFFFF" />
                      <stop offset="65%" stopColor="#E2E8F0" />
                      <stop offset="100%" stopColor="#94A3B8" />
                    </linearGradient>
                  </defs>
                  {/* Shoulder Ball Joint */}
                  <circle cx="14" cy="7" r="6" fill="#0F172A" stroke="#475569" strokeWidth="1" />
                  {/* Glossy White Upper Arm */}
                  <rect x="7" y="10" width="11" height="22" rx="5.5" fill="url(#armPearlL)" stroke="#CBD5E1" strokeWidth="1" />
                  {/* Elbow Ball Joint */}
                  <circle cx="12.5" cy="33" r="4.5" fill="#0F172A" stroke="#475569" strokeWidth="1" />
                  {/* Curved Futuristic Robotic Hand */}
                  <path d="M 7 35 Q 12.5 34 18 35 L 17 49 Q 12.5 54 8 49 Z" fill="url(#armPearlL)" stroke="#CBD5E1" strokeWidth="1" />
                  <circle cx="12.5" cy="45" r="2" fill="#22D3EE" opacity="0.8" />
                </svg>
              </div>

              {/* Glossy White Torso (translateZ(12px)) + Interactive Chest Display Screen (translateZ(20px)) */}
              <div
                className="robot-preserve-3d relative h-[76px] w-[76px]"
                style={{ transform: 'translateZ(12px)' }}
              >
                <svg
                  viewBox="0 0 76 76"
                  className="h-full w-full overflow-visible drop-shadow-[0_8px_14px_rgba(15,23,42,0.2)]"
                  aria-hidden="true"
                >
                  <defs>
                    <radialGradient id="torsoPearlGrad" cx="30%" cy="22%" r="78%">
                      <stop offset="0%" stopColor="#FFFFFF" />
                      <stop offset="55%" stopColor="#F1F5F9" />
                      <stop offset="88%" stopColor="#CBD5E1" />
                      <stop offset="100%" stopColor="#94A3B8" />
                    </radialGradient>
                  </defs>
                  {/* Rounded Pearl-White Torso Shell */}
                  <path
                    d="M 14 4 Q 38 0 62 4 Q 73 7 71 26 L 66 58 Q 64 72 38 72 Q 12 72 10 58 L 5 26 Q 3 7 14 4 Z"
                    fill="url(#torsoPearlGrad)"
                    stroke="#CBD5E1"
                    strokeWidth="1.2"
                  />
                  {/* Clean Robotic Seam Lines */}
                  <path
                    d="M 10 24 Q 38 29 66 24"
                    fill="none"
                    stroke="#94A3B8"
                    strokeOpacity="0.45"
                    strokeWidth="1"
                  />
                  <ellipse cx="26" cy="12" rx="11" ry="4" fill="#FFFFFF" opacity="0.75" />
                </svg>

                {/* Embedded Matte-Black Chest Display Screen (translateZ(20px)) */}
                <div
                  className="absolute left-1/2 top-[19px] flex h-[38px] w-[42px] -translate-x-1/2 items-center justify-center rounded-xl border border-slate-600/80 bg-[#090D16] shadow-inner"
                  style={{
                    transform: 'translateX(-50%) translateZ(8px)',
                    boxShadow: `0 0 12px ${coreColor}44, inset 0 1px 4px rgba(0,0,0,0.85)`
                  }}
                >
                  {isSpeaking ? (
                    <div className="flex h-5 items-end justify-center gap-1" aria-hidden="true">
                      {[0, 120, 240, 80].map((delay, idx) => (
                        <span
                          key={idx}
                          className="voice-eq-bar h-4 w-1 rounded-full bg-[#22D3EE]"
                          style={{
                            boxShadow: '0 0 6px #22D3EE',
                            animationDelay: `${delay}ms`
                          }}
                        />
                      ))}
                    </div>
                  ) : robotState === 'thinking' ? (
                    <svg viewBox="0 0 28 28" className="h-6 w-6 animate-spin" aria-hidden="true">
                      <circle cx="14" cy="14" r="10" fill="none" stroke="#1E293B" strokeWidth="2.5" />
                      <path
                        d="M 14 4 A 10 10 0 0 1 24 14"
                        fill="none"
                        stroke="#22D3EE"
                        strokeWidth="2.8"
                        strokeLinecap="round"
                      />
                    </svg>
                  ) : robotState === 'celebrate' ? (
                    <svg viewBox="0 0 28 28" className="h-6 w-6 animate-pulse" aria-hidden="true">
                      <circle cx="14" cy="14" r="10.5" fill="none" stroke="#10B981" strokeWidth="2" />
                      <path
                        d="M 9.5 14.5 L 12.8 17.8 L 19 10.8"
                        fill="none"
                        stroke="#22D3EE"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  ) : robotState === 'hint' ? (
                    <svg viewBox="0 0 28 28" className="h-6 w-6 animate-pulse" aria-hidden="true">
                      <circle cx="14" cy="14" r="10.5" fill="none" stroke="#F59E0B" strokeWidth="2" />
                      <circle cx="14" cy="12.5" r="4" fill="#FBBF24" />
                      <rect x="12" y="17.5" width="4" height="2.5" rx="1" fill="#FDE68A" />
                    </svg>
                  ) : robotState === 'misconception' ? (
                    <svg viewBox="0 0 28 28" className="h-6 w-6 animate-pulse" aria-hidden="true">
                      <circle cx="14" cy="14" r="10.5" fill="none" stroke="#F43F5E" strokeWidth="2.2" />
                      <line x1="14" y1="8.5" x2="14" y2="15.5" stroke="#FB7185" strokeWidth="2.4" strokeLinecap="round" />
                      <circle cx="14" cy="19" r="1.4" fill="#FB7185" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 28 28" className="h-6 w-6" aria-hidden="true">
                      <circle
                        cx="14"
                        cy="14"
                        r="10.5"
                        fill="none"
                        stroke="#22D3EE"
                        strokeOpacity="0.85"
                        strokeWidth="1.6"
                        strokeDasharray="16 6"
                      />
                      {/* Minimal Binary Search Node/Wave Icon */}
                      <circle cx="9" cy="14" r="1.6" fill="#38BDF8" />
                      <circle cx="14" cy="14" r="2.2" fill="#22D3EE" />
                      <circle cx="19" cy="14" r="1.6" fill="#38BDF8" />
                      <line x1="10.5" y1="14" x2="17.5" y2="14" stroke="#38BDF8" strokeWidth="1" opacity="0.7" />
                    </svg>
                  )}
                </div>
              </div>

              {/* Right Articulated Mechanical Arm (translateZ(14px)) */}
              <div
                className={`robot-preserve-3d -ml-1.5 mt-1 ${
                  activeDance
                    ? 'robot-dance-arm-r'
                    : isSpeaking
                      ? 'robot-speak-arm-r'
                      : ''
                }`}
                style={{
                  transformOrigin: '10px 7px',
                  transform:
                    !activeDance && !isSpeaking && robotState === 'hint'
                      ? 'translateZ(14px) rotateZ(-125deg)'
                      : !activeDance && !isSpeaking
                        ? 'translateZ(14px) rotateZ(-10deg)'
                        : 'translateZ(14px)'
                }}
              >
                <svg viewBox="0 0 24 58" className="h-[58px] w-[24px] overflow-visible" aria-hidden="true">
                  <defs>
                    <linearGradient id="armPearlR" x1="1" y1="0" x2="0" y2="0.6">
                      <stop offset="0%" stopColor="#FFFFFF" />
                      <stop offset="65%" stopColor="#E2E8F0" />
                      <stop offset="100%" stopColor="#94A3B8" />
                    </linearGradient>
                  </defs>
                  {/* Shoulder Ball Joint */}
                  <circle cx="10" cy="7" r="6" fill="#0F172A" stroke="#475569" strokeWidth="1" />
                  {/* Glossy White Upper Arm */}
                  <rect x="6" y="10" width="11" height="22" rx="5.5" fill="url(#armPearlR)" stroke="#CBD5E1" strokeWidth="1" />
                  {/* Elbow Ball Joint */}
                  <circle cx="11.5" cy="33" r="4.5" fill="#0F172A" stroke="#475569" strokeWidth="1" />
                  {/* Curved Futuristic Robotic Hand */}
                  <path d="M 6 35 Q 11.5 34 17 35 L 16 49 Q 11.5 54 7 49 Z" fill="url(#armPearlR)" stroke="#CBD5E1" strokeWidth="1" />
                  <circle cx="11.5" cy="45" r="2" fill="#22D3EE" opacity="0.8" />
                </svg>
              </div>
            </div>
          </div>

          {/* Subtle Ambient Floor Shadow */}
          <div
            className="mt-2.5 h-3 w-24 rounded-full blur-[3px]"
            style={{
              background: 'radial-gradient(ellipse at center, rgba(15, 23, 42, 0.36) 0%, rgba(15, 23, 42, 0) 75%)'
            }}
            aria-hidden="true"
          />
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
          className="theme-btn inline-flex min-h-[38px] items-center justify-center gap-1 rounded-xl bg-[var(--bg-card)] px-2.5 py-2 text-xs font-semibold text-[var(--text-primary)] disabled:opacity-45"
        >
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Explain</span>
        </button>
      </div>
    </section>
  );
});
