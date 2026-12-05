import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import {
  computeBinarySearchTrace,
  generateBinarySearchProblem,
  getProblemById
} from '../src/data/binarySearchProblems.js';
import { evaluateDeterministically } from '../src/engine/deterministicEvaluator.js';
import { createInitialRunState } from '../src/engine/tutorStateMachine.js';
import { requestTutorEvaluation } from '../src/services/tutorClient.js';
import {
  computeLearningProgress,
  resolveEffectiveTheme,
  saveSelectedTheme
} from '../src/utils/storage.js';
import App from '../src/App.jsx';

describe('Random Question Generator & Generated Problem Evaluation', () => {
  it('generates sorted distinct arrays across Easy, Medium, and Hard with valid traces', () => {
    for (const diff of ['easy', 'medium', 'hard']) {
      for (let i = 0; i < 6; i += 1) {
        const prob = generateBinarySearchProblem(diff);
        expect(prob.isGenerated).toBe(true);
        for (let k = 1; k < prob.array.length; k += 1) {
          expect(prob.array[k]).toBeGreaterThan(prob.array[k - 1]);
        }
        const trace = computeBinarySearchTrace(prob.array, prob.target);
        expect(trace.finalIndex).toBe(prob.expectedIndex);
        expect(getProblemById(prob).id).toBe(prob.id);
      }
    }
  });

  it('evaluates learner traces deterministically on custom generated problems', () => {
    const custom = getProblemById({
      id: 'gen-custom-test',
      label: 'Custom Generated',
      difficulty: 'Easy',
      array: [4, 11, 19, 27, 35],
      target: 27
    });
    const trace = computeBinarySearchTrace(custom.array, custom.target);
    const state = createInitialRunState(custom);
    const fullText =
      'Initial low = 0, high = 4. Iteration 1: mid = 2, array[2] = 19 < 27 so low = 3. Iteration 2: mid = 3, array[3] = 27. Target found at final index 3 after 2 middle elements inspected.';

    const evalRes = evaluateDeterministically({
      learnerInput: fullText,
      turnState: state,
      activeProblemId: custom
    });
    expect(trace.finalIndex).toBe(3);
    expect(evalRes.classification).toBe('correct');
    expect(evalRes.proposedAction).toBe('complete_success');
  });
});

describe('Progress Analytics & System Theme Resolution', () => {
  const originalMatchMedia = window.matchMedia;

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
    vi.restoreAllMocks();
  });

  it('computes accuracy %, questions solved, hints used, streak, and checkpoints completed', () => {
    const runs = [
      { outcome: 'Demonstrated Understanding', hintCount: 0, checkpointsMetCount: 5 },
      { outcome: 'Developing', hintCount: 1, checkpointsMetCount: 5 },
      { outcome: 'Getting Started', hintCount: 2, checkpointsMetCount: 2 }
    ];
    const stats = computeLearningProgress(runs);
    expect(stats.runsCount).toBe(3);
    expect(stats.questionsSolved).toBe(1);
    expect(stats.totalHintsUsed).toBe(3);
    expect(stats.checkpointsCompleted).toBe(12);
    expect(stats.totalCheckpointsPossible).toBe(15);
    expect(stats.accuracyPercent).toBe(80);
    expect(stats.learningStreak).toBe(2);
  });

  it('resolves system theme preference via prefers-color-scheme and persists preference', () => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() });
    expect(resolveEffectiveTheme('system')).toBe('obsidian');
    saveSelectedTheme('system');
    expect(window.localStorage.getItem('socraticstep_theme_v1')).toBe('system');

    window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() });
    expect(resolveEffectiveTheme('system')).toBe('positivus');
  });
});

describe('Resilient Network Error & Empty Payload Handling', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns clear serviceNotice when API times out or returns malformed JSON', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new DOMException('Aborted', 'AbortError'));
    const timeoutRes = await requestTutorEvaluation({
      learnerInput: 'low = 0, high = 8',
      turnState: createInitialRunState()
    });
    expect(timeoutRes.fallbackUsed).toBe(true);
    expect(timeoutRes.serviceNotice?.type).toBe('timeout');
    expect(timeoutRes.serviceNotice?.message).toMatch(/timed out/i);

    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({})
    });
    const malformedRes = await requestTutorEvaluation({
      learnerInput: 'low = 0, high = 8',
      turnState: createInitialRunState()
    });
    expect(malformedRes.fallbackUsed).toBe(true);
    expect(malformedRes.serviceNotice?.type).toBe('invalid_payload');
  });
});

describe('Onboarding, Judge Demo, Question Generator, Education & Analytics UI', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.setAttribute('data-theme', 'positivus');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders 6-step onboarding, supports dismiss & replay, 1-min Judge Demo, generator, educational cards, and analytics with zero emojis', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
    const { container } = render(<App />);

    // 6-step Onboarding starts visible and dismissible
    expect(screen.getByText(/Step 1: Understand the problem\./i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next Step' }));
    expect(screen.getByText(/Step 2: Analyze the array\./i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss guide' }));
    expect(screen.queryByText(/Step 2: Analyze the array\./i)).not.toBeInTheDocument();

    // Replay Guide button restores Step 1
    fireEvent.click(screen.getByRole('button', { name: 'Open onboarding guide' }));
    expect(screen.getByText(/Step 1: Understand the problem\./i)).toBeInTheDocument();

    // Random Question Generator empty state & generation
    fireEvent.click(screen.getByRole('button', { name: /Random Question Generator/i }));
    expect(screen.getByText(/No generated questions yet/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Hard' }));
    fireEvent.click(screen.getByRole('button', { name: 'Generate Question' }));
    expect(screen.getByText(/Generated Challenges \(1\)/i)).toBeInTheDocument();

    // 1-Minute Judge Demo interactive flow (through trace evaluation + analytics)
    fireEvent.click(screen.getByRole('button', { name: /1-Min Judge Demo/i }));
    expect(screen.getByText(/1-Min Judge Demo · 1\/5/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next Pillar' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next Pillar' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next Pillar' }));
    fireEvent.click(screen.getByRole('button', { name: /Verify Full Trace & Unlock Replay/i }));

    await waitFor(() => {
      expect(screen.getByText('Understanding Summary')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Next Pillar' }));
    fireEvent.click(screen.getByRole('button', { name: /Open Learning Analytics/i }));
    expect(screen.getByText('Accuracy %')).toBeInTheDocument();
    expect(screen.getByText('Questions Solved')).toBeInTheDocument();
    expect(screen.getByText('Learning Streak')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Exit judge demo' }));

    // Educational & AI Transparency & Comparison in Concept Card tab
    fireEvent.click(screen.getByRole('tab', { name: 'Concept Card' }));
    expect(screen.getByText(/AI Transparency: Guided Learning Pipeline/i)).toBeInTheDocument();
    expect(screen.getByText('Why SocraticStep is Different')).toBeInTheDocument();
    expect(screen.getByText(/Common Mistakes to Avoid/i)).toBeInTheDocument();

    // Zero emojis across entire DOM
    expect(container.textContent).not.toMatch(/[\u{1F300}-\u{1FAFF}]/u);
  });
});
