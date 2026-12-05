import { memo } from 'react';
import { Languages, Play, Sliders, Square, Volume2, VolumeX } from 'lucide-react';
import { SPEECH_RATES, VOICE_LANGUAGES } from '../hooks/useVoiceTutor.js';

export const VoiceTutorBar = memo(function VoiceTutorBar({ voiceTutor }) {
  if (!voiceTutor?.isSupported) {
    return (
      <section
        aria-label="AI Voice Tutor Status"
        className="theme-card-subtle p-4 text-xs text-[var(--text-muted)]"
      >
        <div className="flex items-center gap-2 font-bold uppercase tracking-wide text-[var(--text-primary)]">
          <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
          <span>AI Voice Tutor</span>
        </div>
        <p className="mt-1.5 leading-relaxed">
          Speech synthesis is unavailable in this browser environment. All Socratic tutoring, 3D
          animations, and visual traces remain active.
        </p>
      </section>
    );
  }

  const {
    language,
    setLanguage,
    voices,
    selectedVoiceURI,
    setSelectedVoiceURI,
    speechRate,
    setSpeechRate,
    autoSpeak,
    setAutoSpeak,
    isSpeaking,
    stop,
    previewVoice
  } = voiceTutor;

  return (
    <section
      aria-label="AI Voice Tutor Controls"
      className="theme-card-subtle p-4 sm:p-5"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[var(--text-primary)]">
          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
          AI Voice Tutor
        </span>

        <div className="flex items-center gap-2">
          {isSpeaking && (
            <div className="inline-flex items-center gap-2">
              <span
                className="inline-flex h-4 items-end gap-0.5"
                aria-label="AI speaking"
                role="status"
              >
                <span
                  className="voice-eq-bar h-3.5 w-1 rounded-full"
                  style={{ backgroundColor: 'var(--accent-bg)', animationDelay: '0ms' }}
                />
                <span
                  className="voice-eq-bar h-3.5 w-1 rounded-full"
                  style={{ backgroundColor: 'var(--accent-bg)', animationDelay: '160ms' }}
                />
                <span
                  className="voice-eq-bar h-3.5 w-1 rounded-full"
                  style={{ backgroundColor: 'var(--accent-bg)', animationDelay: '320ms' }}
                />
              </span>
              <button
                type="button"
                onClick={stop}
                aria-label="Stop speaking"
                className="inline-flex items-center gap-1 rounded-full border border-[var(--border-color)] px-2.5 py-0.5 text-[11px] font-bold"
                style={{ backgroundColor: 'var(--badge-coral-bg)', color: 'var(--badge-coral-text)' }}
              >
                <Square className="h-2.5 w-2.5" aria-hidden="true" />
                Stop
              </button>
            </div>
          )}

          <button
            type="button"
            role="switch"
            aria-checked={autoSpeak}
            aria-label="Auto-Explain"
            onClick={() => setAutoSpeak(!autoSpeak)}
            className="inline-flex items-center gap-1 rounded-full border border-[var(--border-color)] px-2.5 py-0.5 text-[11px] font-bold transition-colors"
            style={
              autoSpeak
                ? { backgroundColor: 'var(--accent-bg)', color: 'var(--accent-text)' }
                : { backgroundColor: 'var(--bg-card)', color: 'var(--text-muted)' }
            }
          >
            {autoSpeak ? (
              <Volume2 className="h-3 w-3" aria-hidden="true" />
            ) : (
              <VolumeX className="h-3 w-3" aria-hidden="true" />
            )}
            <span>Auto-Explain {autoSpeak ? 'ON' : 'OFF'}</span>
          </button>
        </div>
      </div>

      <div className="space-y-2.5 text-xs">
        {/* Language Dropdown */}
        <label className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] px-3 py-2">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-muted)]">
            <Languages className="h-3.5 w-3.5" aria-hidden="true" />
            Language
          </span>
          <select
            aria-label="Voice language"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="max-w-[165px] bg-transparent font-semibold text-[var(--text-primary)] focus:outline-none"
          >
            {VOICE_LANGUAGES.map((langOption) => (
              <option key={langOption.id} value={langOption.id} className="bg-white text-[#191A23]">
                {langOption.label}
              </option>
            ))}
          </select>
        </label>

        {/* Voice Selector + Test Play Button */}
        <div className="flex items-center gap-2">
          <label className="flex min-w-0 flex-1 items-center justify-between gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] px-3 py-2">
            <span className="inline-flex shrink-0 items-center gap-1.5 font-semibold text-[var(--text-muted)]">
              <Sliders className="h-3.5 w-3.5" aria-hidden="true" />
              Voice
            </span>
            <select
              aria-label="Voice selector"
              value={selectedVoiceURI}
              onChange={(e) => setSelectedVoiceURI(e.target.value)}
              className="min-w-0 max-w-[140px] truncate bg-transparent font-semibold text-[var(--text-primary)] focus:outline-none"
            >
              {voices.length === 0 ? (
                <option value="">System Default</option>
              ) : (
                voices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI} className="bg-white text-[#191A23]">
                    {v.name} ({v.lang})
                  </option>
                ))
              )}
            </select>
          </label>

          <button
            type="button"
            onClick={previewVoice}
            aria-label="Test voice"
            className="theme-btn inline-flex shrink-0 items-center gap-1 rounded-xl bg-[var(--bg-card)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)]"
          >
            <Play className="h-3 w-3" aria-hidden="true" />
            Test
          </button>
        </div>

        {/* Speed Pill Toggle */}
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] px-3 py-1.5">
          <span className="font-semibold text-[var(--text-muted)]">Speed</span>
          <div className="inline-flex items-center gap-1" role="group" aria-label="Speech speed">
            {SPEECH_RATES.map((rate) => {
              const isSelected = speechRate === rate;
              return (
                <button
                  key={rate}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSpeechRate(rate)}
                  className="rounded-full px-2 py-0.5 font-mono text-[11px] font-bold transition-colors"
                  style={
                    isSelected
                      ? { backgroundColor: 'var(--accent-bg)', color: 'var(--accent-text)' }
                      : { color: 'var(--text-muted)' }
                  }
                >
                  {rate.toFixed(rate === 1 ? 1 : 2).replace(/0$/, '')}x
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
});
