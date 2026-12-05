import { useCallback, useEffect, useMemo, useState } from 'react';

const VOICE_PREFS_KEY = 'socraticstep_voice_prefs_v1';

export const VOICE_LANGUAGES = [
  { id: 'en-IN', label: 'English (India)', ttsLang: 'en-IN' },
  { id: 'en-US', label: 'English (US)', ttsLang: 'en-US' },
  { id: 'hi-IN', label: 'Hindi', ttsLang: 'hi-IN' },
  { id: 'hinglish', label: 'Hinglish', ttsLang: 'en-IN' }
];

export const SPEECH_RATES = [0.85, 1.0, 1.2];

const VALID_LANGS = new Set(VOICE_LANGUAGES.map((l) => l.id));

function loadVoicePrefs() {
  try {
    const raw = window.localStorage.getItem(VOICE_PREFS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveVoicePrefs(prefs) {
  try {
    window.localStorage.setItem(VOICE_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}

export function sanitizeForSpeech(text) {
  if (!text || typeof text !== 'string') return '';
  return text
    .replace(/\*\*/g, '')
    .replace(/`/g, '')
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/\barray\s*\[\s*([^\]]+)\s*\]/gi, 'array at index $1')
    .replace(/\barr\s*\[\s*([^\]]+)\s*\]/gi, 'array at index $1')
    .replace(/\bO\s*\(\s*log\s*n\s*\)/gi, 'big O of log n')
    .replace(/\bO\s*\(\s*1\s*\)/gi, 'big O of 1')
    .replace(/\bO\s*\(\s*n\s*\)/gi, 'big O of n')
    .replace(/<=/g, ' less than or equal to ')
    .replace(/>=/g, ' greater than or equal to ')
    .replace(/->|→/g, ' then ')
    .replace(/</g, ' less than ')
    .replace(/>/g, ' greater than ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function filterVoicesForLanguage(voices, language) {
  if (!Array.isArray(voices) || voices.length === 0) return [];
  const norm = (lang) => String(lang || '').replace('_', '-').toLowerCase();

  let filtered = [];
  if (language === 'hinglish') {
    filtered = voices.filter((v) => {
      const l = norm(v.lang);
      return l.startsWith('en-in') || l.startsWith('hi-in') || l === 'hi';
    });
  } else if (language === 'hi-IN') {
    filtered = voices.filter((v) => {
      const l = norm(v.lang);
      return l.startsWith('hi-in') || l === 'hi';
    });
  } else if (language === 'en-IN') {
    filtered = voices.filter((v) => norm(v.lang).startsWith('en-in'));
    if (filtered.length === 0) {
      filtered = voices.filter((v) => norm(v.lang).startsWith('en'));
    }
  } else {
    filtered = voices.filter((v) => norm(v.lang).startsWith('en-us'));
    if (filtered.length === 0) {
      filtered = voices.filter((v) => norm(v.lang).startsWith('en'));
    }
  }

  return filtered.length > 0 ? filtered : voices;
}

export function useVoiceTutor() {
  const isSupported =
    typeof window !== 'undefined' &&
    Boolean(window.speechSynthesis) &&
    typeof SpeechSynthesisUtterance !== 'undefined';

  const initialPrefs = useMemo(() => loadVoicePrefs(), []);

  const [language, setLanguageState] = useState(() =>
    VALID_LANGS.has(initialPrefs.language) ? initialPrefs.language : 'en-IN'
  );
  const [selectedVoiceURI, setSelectedVoiceURI] = useState(
    () => initialPrefs.selectedVoiceURI || ''
  );
  const [speechRate, setSpeechRate] = useState(() =>
    SPEECH_RATES.includes(initialPrefs.speechRate) ? initialPrefs.speechRate : 1.0
  );
  const [autoSpeak, setAutoSpeak] = useState(() => Boolean(initialPrefs.autoSpeak));
  const [voices, setVoices] = useState([]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakingId, setSpeakingId] = useState(null);

  useEffect(() => {
    saveVoicePrefs({
      language,
      selectedVoiceURI,
      speechRate,
      autoSpeak
    });
  }, [language, selectedVoiceURI, speechRate, autoSpeak]);

  useEffect(() => {
    if (!isSupported) return undefined;

    const loadVoices = () => {
      try {
        const list = window.speechSynthesis.getVoices() || [];
        setVoices(list);
      } catch {
        setVoices([]);
      }
    };

    loadVoices();
    const synth = window.speechSynthesis;
    if (typeof synth.addEventListener === 'function') {
      synth.addEventListener('voiceschanged', loadVoices);
    } else {
      synth.onvoiceschanged = loadVoices;
    }

    return () => {
      if (typeof synth.removeEventListener === 'function') {
        synth.removeEventListener('voiceschanged', loadVoices);
      } else if (synth.onvoiceschanged === loadVoices) {
        synth.onvoiceschanged = null;
      }
      try {
        synth.cancel();
      } catch {
        // ignore cancel error
      }
    };
  }, [isSupported]);

  const filteredVoices = useMemo(
    () => filterVoicesForLanguage(voices, language),
    [voices, language]
  );

  useEffect(() => {
    if (filteredVoices.length === 0) return;
    const stillValid = filteredVoices.some((v) => v.voiceURI === selectedVoiceURI);
    if (!stillValid) {
      setSelectedVoiceURI(filteredVoices[0].voiceURI);
    }
  }, [filteredVoices, selectedVoiceURI]);

  const stop = useCallback(() => {
    if (!isSupported) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore cancel error
    }
    setIsSpeaking(false);
    setSpeakingId(null);
  }, [isSupported]);

  const speak = useCallback(
    (text, id = 'default') => {
      if (!isSupported) return;
      const cleaned = sanitizeForSpeech(text);
      if (!cleaned) return;

      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(cleaned);
        const matchedVoice =
          filteredVoices.find((v) => v.voiceURI === selectedVoiceURI) || filteredVoices[0];

        if (matchedVoice) {
          utterance.voice = matchedVoice;
          utterance.lang = matchedVoice.lang;
        } else {
          const langMeta = VOICE_LANGUAGES.find((l) => l.id === language);
          utterance.lang = langMeta?.ttsLang || 'en-IN';
        }

        utterance.rate = speechRate;

        utterance.onstart = () => {
          setIsSpeaking(true);
          setSpeakingId(id);
        };
        utterance.onend = () => {
          setIsSpeaking(false);
          setSpeakingId(null);
        };
        utterance.onerror = () => {
          setIsSpeaking(false);
          setSpeakingId(null);
        };

        setIsSpeaking(true);
        setSpeakingId(id);
        window.speechSynthesis.speak(utterance);
      } catch {
        setIsSpeaking(false);
        setSpeakingId(null);
      }
    },
    [isSupported, filteredVoices, selectedVoiceURI, language, speechRate]
  );

  const previewVoice = useCallback(() => {
    const sample =
      language === 'hi-IN'
        ? 'नमस्ते, मैं आपका बाइनरी सर्च ट्यूटर हूँ।'
        : language === 'hinglish'
          ? 'Hi! Main aapka Binary Search Socratic tutor hoon.'
          : 'Hello! I am your Binary Search Socratic tutor.';
    speak(sample, 'preview');
  }, [language, speak]);

  const setLanguage = useCallback((nextLang) => {
    if (VALID_LANGS.has(nextLang)) {
      setLanguageState(nextLang);
    }
  }, []);

  return {
    isSupported,
    language,
    setLanguage,
    voices: filteredVoices,
    selectedVoiceURI,
    setSelectedVoiceURI,
    speechRate,
    setSpeechRate,
    autoSpeak,
    setAutoSpeak,
    isSpeaking,
    speakingId,
    speak,
    stop,
    previewVoice
  };
}
