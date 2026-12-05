import { describe, expect, it } from 'vitest';
import { filterVoicesForLanguage, sanitizeForSpeech } from '../src/hooks/useVoiceTutor.js';

describe('useVoiceTutor speech sanitizer and voice filtering', () => {
  it('sanitizes markdown and algorithm symbols for natural TTS pronunciation', () => {
    const raw =
      '**Step 1:** Check `array[mid]` when `low <= high`. Time is O(log n) and space is O(1) -> found.';
    const cleaned = sanitizeForSpeech(raw);

    expect(cleaned).not.toContain('**');
    expect(cleaned).not.toContain('`');
    expect(cleaned).toContain('array at index mid');
    expect(cleaned).toContain('less than or equal to');
    expect(cleaned).toContain('big O of log n');
    expect(cleaned).toContain('big O of 1');
    expect(cleaned).toContain('then found');
  });

  it('filters voices dynamically per language and falls back to all voices when needed', () => {
    const mockVoices = [
      { name: 'Rishi', lang: 'en-IN', voiceURI: 'rishi' },
      { name: 'Lekha', lang: 'hi-IN', voiceURI: 'lekha' },
      { name: 'Samantha', lang: 'en-US', voiceURI: 'samantha' }
    ];

    expect(filterVoicesForLanguage(mockVoices, 'hi-IN').map((v) => v.voiceURI)).toEqual(['lekha']);
    expect(filterVoicesForLanguage(mockVoices, 'hinglish').map((v) => v.voiceURI)).toEqual([
      'rishi',
      'lekha'
    ]);
    expect(filterVoicesForLanguage(mockVoices, 'en-US').map((v) => v.voiceURI)).toEqual([
      'samantha'
    ]);

    // Fallback to all available voices when target locale pack is missing
    const limitedVoices = [{ name: 'Samantha', lang: 'en-US', voiceURI: 'samantha' }];
    expect(filterVoicesForLanguage(limitedVoices, 'hi-IN')).toEqual(limitedVoices);
  });
});
