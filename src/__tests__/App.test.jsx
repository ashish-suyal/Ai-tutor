import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from '../App.jsx';

describe('SocraticStep 5-Tab + 3-Theme UI', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.setAttribute('data-theme', 'positivus');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders 5 tabs, 3-theme switcher, asymmetric Tutor Studio, and zero emojis', () => {
    const { container } = render(<App />);

    expect(screen.getByText('SocraticStep')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Tutor Studio' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: '3D Visual Lab' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Concept Card' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Code Lab' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Run History' })).toBeInTheDocument();

    // Right rail telemetry + checkpoints
    expect(screen.getByText('Live Guardrails')).toBeInTheDocument();
    expect(screen.getByText('0 / 3')).toBeInTheDocument();
    expect(screen.getByText('0 / 2')).toBeInTheDocument();
    expect(screen.getByText('Gemini 4 Hydrogen')).toBeInTheDocument();
    expect(screen.getByText('5-Checkpoint Progress')).toBeInTheDocument();

    // Theme switcher persistence
    expect(document.documentElement.getAttribute('data-theme')).toBe('positivus');
    fireEvent.click(screen.getByRole('button', { name: 'Obsidian 3D' }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('obsidian');
    expect(window.localStorage.getItem('socraticstep_theme_v1')).toBe('obsidian');

    fireEvent.click(screen.getByRole('button', { name: 'Warm Study' }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('study');

    // Tab 2: 3D Visual Lab (locked replay + mid sandbox)
    fireEvent.click(screen.getByRole('tab', { name: '3D Visual Lab' }));
    expect(screen.getByText('3D Visual Lab & Midpoint Sandbox')).toBeInTheDocument();
    expect(
      screen.getByText(/Complete or reveal your current Tutor run to unlock the 3D step replay/i)
    ).toBeInTheDocument();

    // Tab 3: Concept Card Bento + Accordion
    fireEvent.click(screen.getByRole('tab', { name: 'Concept Card' }));
    expect(screen.getByText('Learning Objective')).toBeInTheDocument();
    expect(screen.getByText('01')).toBeInTheDocument();
    expect(screen.getByText('04')).toBeInTheDocument();

    // Tab 4: Code Lab 50/50 split + 6 official test cases
    fireEvent.click(screen.getByRole('tab', { name: 'Code Lab' }));
    expect(screen.getByText('binarySearch.js')).toBeInTheDocument();
    expect(screen.getByText('6 Official Test Cases')).toBeInTheDocument();
    expect(screen.getByText('#6')).toBeInTheDocument();

    // Tab 5: Run History KPI strip
    fireEvent.click(screen.getByRole('tab', { name: 'Run History' }));
    expect(screen.getByText('Anonymous Run History')).toBeInTheDocument();
    expect(screen.getByText('Total Runs')).toBeInTheDocument();

    // Zero emojis in rendered DOM
    expect(container.textContent).not.toMatch(/[\u{1F300}-\u{1FAFF}]/u);
  });

  it('keeps Submit Attempt enabled on blank input and supports Quick Notation + Judge Presets', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        classification: 'empty',
        detectedMisconception: null,
        demonstratedCheckpoints: {
          initialBounds: false,
          midSequence: false,
          pointerUpdates: false,
          finalIndex: false,
          inspectionCount: false
        },
        proposedAction: 'redirect',
        tutorMessage: 'Please enter your Binary Search trace.',
        summaryRationale: '',
        nextStepRecommendation: '',
        fallbackUsed: true,
        modelUsed: 'fallback'
      })
    });

    render(<App />);
    const submitBtn = screen.getByRole('button', { name: /Submit Attempt/i });
    expect(submitBtn).toBeEnabled();
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText('1 / 3')).toBeInTheDocument();
    });
    expect(screen.getByText('Fallback Evaluator Active')).toBeInTheDocument();
  });

  it('shows Worked Solution table + Final Result block in chat, unlocks Visual Lab replay, and archives transcript in Run History', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        classification: 'show_solution',
        detectedMisconception: null,
        demonstratedCheckpoints: {
          initialBounds: false,
          midSequence: false,
          pointerUpdates: false,
          finalIndex: false,
          inspectionCount: false
        },
        proposedAction: 'reveal_solution',
        tutorMessage: 'Run ended with the worked reference solution.',
        summaryRationale: 'Show solution selected.',
        nextStepRecommendation: 'Practice tracing without hints.',
        fallbackUsed: true,
        modelUsed: 'fallback'
      })
    });

    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Show Solution/i }));

    await waitFor(() => {
      expect(screen.getByText('Understanding Summary')).toBeInTheDocument();
    });

    expect(screen.getByText('Worked Reference Solution')).toBeInTheDocument();
    expect(screen.getByText('Target element')).toBeInTheDocument();
    expect(screen.getByText('Found at index')).toBeInTheDocument();
    expect(screen.getByText('Middle elements inspected')).toBeInTheDocument();
    expect(screen.getByText('Search successful')).toBeInTheDocument();
    expect(screen.getByText('3D Step Replay')).toBeInTheDocument();

    // 3D Visual Lab unlocks replay + Linear vs Binary Race + Absent Target Visualizer
    fireEvent.click(screen.getByRole('tab', { name: '3D Visual Lab' }));
    expect(screen.getByText('3D Step Replay')).toBeInTheDocument();
    expect(screen.getByText('Linear vs. Binary Search Race')).toBeInTheDocument();
    expect(screen.getByText('Absent Target Visualizer (low > high)')).toBeInTheDocument();

    // Run History shows archived run + expandable transcript
    fireEvent.click(screen.getByRole('tab', { name: 'Run History' }));
    expect(screen.getByRole('button', { name: /View Transcript/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /View Transcript/i }));
    expect(screen.getByText('Student · Turn 1')).toBeInTheDocument();

    // Return to Tutor Studio and Start New Run
    fireEvent.click(screen.getByRole('tab', { name: 'Tutor Studio' }));
    fireEvent.click(screen.getByRole('button', { name: /Start New Run/i }));
    expect(screen.getByLabelText('Your Binary Search trace')).toBeInTheDocument();
    expect(screen.getByText('0 / 3')).toBeInTheDocument();
  });

  it('supports Inspect AI Guardrail X-Ray drawer, Fill Trace Table mode, Copy Study Receipt, and Absent Lab shortcut', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        classification: 'correct',
        detectedMisconception: null,
        demonstratedCheckpoints: {
          initialBounds: true,
          midSequence: true,
          pointerUpdates: true,
          finalIndex: true,
          inspectionCount: true
        },
        proposedAction: 'complete_success',
        tutorMessage: 'Accurate trace.',
        summaryRationale: 'All 5 checkpoints met with 0 hints.',
        nextStepRecommendation: 'Trace an absent target like 6.',
        fallbackUsed: false,
        modelUsed: 'gemini-4-hydrogen'
      })
    });

    render(<App />);

    // Enable Inspect AI X-Ray toggle
    fireEvent.click(screen.getByRole('switch', { name: 'Inspect AI' }));
    expect(screen.getByRole('switch', { name: 'Inspect AI' })).toHaveAttribute('aria-checked', 'true');

    // Switch composer to Fill Trace Table mode and fill all 3 rows
    fireEvent.click(screen.getByRole('button', { name: 'Fill Trace Table' }));
    fireEvent.change(screen.getByLabelText('Iteration 1 low'), { target: { value: '0' } });
    fireEvent.change(screen.getByLabelText('Iteration 1 high'), { target: { value: '8' } });
    fireEvent.change(screen.getByLabelText('Iteration 1 mid'), { target: { value: '4' } });
    fireEvent.change(screen.getByLabelText('Iteration 1 array[mid]'), { target: { value: '23' } });
    fireEvent.change(screen.getByLabelText('Iteration 1 update'), { target: { value: 'low = 5' } });

    fireEvent.change(screen.getByLabelText('Iteration 2 low'), { target: { value: '5' } });
    fireEvent.change(screen.getByLabelText('Iteration 2 high'), { target: { value: '8' } });
    fireEvent.change(screen.getByLabelText('Iteration 2 mid'), { target: { value: '6' } });
    fireEvent.change(screen.getByLabelText('Iteration 2 array[mid]'), { target: { value: '38' } });
    fireEvent.change(screen.getByLabelText('Iteration 2 update'), { target: { value: 'high = 5' } });

    fireEvent.change(screen.getByLabelText('Iteration 3 low'), { target: { value: '5' } });
    fireEvent.change(screen.getByLabelText('Iteration 3 high'), { target: { value: '5' } });
    fireEvent.change(screen.getByLabelText('Iteration 3 mid'), { target: { value: '5' } });
    fireEvent.change(screen.getByLabelText('Iteration 3 array[mid]'), { target: { value: '31' } });
    fireEvent.change(screen.getByLabelText('Iteration 3 update'), { target: { value: 'found' } });

    fireEvent.change(screen.getByLabelText(/Final index/i), { target: { value: '5' } });
    fireEvent.change(screen.getByLabelText(/Middle elements inspected/i), { target: { value: '3' } });

    fireEvent.click(screen.getByRole('button', { name: /Submit Attempt/i }));

    await waitFor(() => {
      expect(screen.getByText('Understanding Summary')).toBeInTheDocument();
    });

    expect(screen.getByText(/Guardrail X-Ray · Allowed/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Copy Study Receipt/i })).toBeInTheDocument();

    // Shortcut to Absent Target Visualizer in 3D Visual Lab
    fireEvent.click(screen.getByRole('button', { name: /Trace Absent Target in 3D Lab/i }));
    expect(screen.getByText('Absent Target Visualizer (low > high)')).toBeInTheDocument();
  });

  it('switches between EN and HI and forwards selected language to /api/tutor', async () => {
    const mockFetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        classification: 'partial',
        detectedMisconception: null,
        demonstratedCheckpoints: {
          initialBounds: true,
          midSequence: false,
          pointerUpdates: false,
          finalIndex: false,
          inspectionCount: false
        },
        proposedAction: 'hint_1',
        tutorMessage: 'पहला mid निकालें।',
        summaryRationale: '',
        nextStepRecommendation: '',
        fallbackUsed: false,
        modelUsed: 'gemini-4-hydrogen'
      })
    });

    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'hi' }));

    expect(screen.getByText('अभ्यास समस्या')).toBeInTheDocument();
    expect(screen.getByText('प्रयास सबमिट करें')).toBeInTheDocument();

    const textarea = screen.getByLabelText('Your Binary Search trace');
    fireEvent.change(textarea, { target: { value: 'low = 0, high = 8' } });
    fireEvent.click(screen.getByRole('button', { name: /प्रयास सबमिट करें/i }));

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledTimes(1);
    });
    const payload = JSON.parse(mockFetch.mock.calls[0][1].body);
    expect(payload.language).toBe('hi-IN');
  });

  it('renders interactive Left-Side 3D Robot Tutor and Binary Search Graphs with non-spoiler guard', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        classification: 'show_solution',
        detectedMisconception: null,
        demonstratedCheckpoints: {
          initialBounds: false,
          midSequence: false,
          pointerUpdates: false,
          finalIndex: false,
          inspectionCount: false
        },
        proposedAction: 'reveal_solution',
        tutorMessage: 'Reference solution revealed.',
        summaryRationale: 'Show solution selected.',
        nextStepRecommendation: 'Practice tracing without hints.',
        fallbackUsed: true,
        modelUsed: 'fallback'
      })
    });

    render(<App />);

    // Robot stage controls
    const robotStage = screen.getByTestId('robot-tutor-stage');
    expect(robotStage).toHaveAttribute('data-robot-state', 'idle');

    fireEvent.click(screen.getByRole('button', { name: 'Move' }));
    expect(robotStage).toHaveAttribute('data-robot-state', 'patrolling');

    fireEvent.click(screen.getByRole('button', { name: 'Dance' }));
    expect(robotStage).toHaveAttribute('data-robot-state', 'dancing');

    // Show Graphs toggle in Tutor Studio (non-spoiler conceptual mode before completion)
    fireEvent.click(screen.getByRole('button', { name: /Show Graphs/i }));
    expect(screen.getByText('Time Complexity: O(log n) vs O(n)')).toBeInTheDocument();
    expect(screen.getByText('Conceptual Mode')).toBeInTheDocument();

    // Completing run unlocks Target 31 Execution Graph
    fireEvent.click(screen.getByRole('button', { name: /Show Solution/i }));
    await waitFor(() => {
      expect(screen.getByLabelText('Target 31 Execution Graph')).toBeInTheDocument();
    });
  });
});
