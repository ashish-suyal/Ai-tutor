import {
  evaluateDeterministically,
  evaluateCodeReviewDeterministically
} from '../engine/deterministicEvaluator.js';
import { DEFAULT_PROBLEM_ID } from '../data/binarySearchProblems.js';

export async function requestTutorEvaluation({
  learnerInput,
  turnState,
  forceShowSolution = false,
  language = 'en',
  activeProblemId = turnState?.activeProblemId || DEFAULT_PROBLEM_ID
}) {
  try {
    const response = await fetch('/api/tutor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        learnerInput,
        language,
        activeProblemId,
        turnState: {
          activeProblemId,
          turnCount: turnState.turnCount,
          hintCount: turnState.hintCount,
          clarificationUsed: turnState.clarificationUsed,
          checkpoints: turnState.checkpoints,
          hintsGiven: turnState.hintsGiven,
          messages: turnState.messages.map((m) => ({
            role: m.role,
            content: m.content,
            action: m.action,
            turnNumber: m.turnNumber
          }))
        },
        forceShowSolution
      })
    });

    if (!response.ok) {
      throw new Error(`Server returned ${response.status}`);
    }

    const data = await response.json();
    const fallbackUsed = Boolean(data?.fallbackUsed);
    const modelUsed =
      data?.modelUsed || (fallbackUsed ? 'fallback' : 'gemini-4-hydrogen');

    return {
      aiResponse: data,
      fallbackUsed,
      modelUsed
    };
  } catch {
    const fallback = evaluateDeterministically({
      learnerInput,
      turnState: {
        ...turnState,
        activeProblemId
      },
      forceShowSolution
    });
    return {
      aiResponse: fallback,
      fallbackUsed: true,
      modelUsed: 'fallback'
    };
  }
}

export async function requestCodeReview({
  code,
  testResults = [],
  activeProblemId = DEFAULT_PROBLEM_ID,
  language = 'en'
}) {
  try {
    const response = await fetch('/api/tutor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'code_review',
        code,
        testResults,
        activeProblemId,
        language
      })
    });

    if (!response.ok) {
      throw new Error(`Server returned ${response.status}`);
    }

    const data = await response.json();
    const fallbackUsed = Boolean(data?.fallbackUsed);
    const modelUsed =
      data?.modelUsed || (fallbackUsed ? 'fallback' : 'gemini-4-hydrogen');

    return {
      review: data,
      fallbackUsed,
      modelUsed
    };
  } catch {
    const fallback = evaluateCodeReviewDeterministically({
      code,
      testResults,
      language
    });
    return {
      review: fallback,
      fallbackUsed: true,
      modelUsed: 'fallback'
    };
  }
}
