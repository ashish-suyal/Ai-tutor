import {
  evaluateDeterministically,
  evaluateCodeReviewDeterministically
} from '../engine/deterministicEvaluator.js';
import { DEFAULT_PROBLEM_ID, getProblemById } from '../data/binarySearchProblems.js';

const REQUEST_TIMEOUT_MS = 12000;

function buildFallbackNotice(reason) {
  switch (reason) {
    case 'missing_api_key':
      return {
        type: 'missing_api_key',
        message:
          'Server Gemini API key is not configured — running seamlessly on the verified deterministic Socratic engine.'
      };
    case 'timeout':
      return {
        type: 'timeout',
        message:
          'The live AI request timed out after 12s — switched smoothly to deterministic Socratic evaluation so your trace progress stays intact.'
      };
    case 'invalid_payload':
      return {
        type: 'invalid_payload',
        message:
          'Received an incomplete AI response — verified deterministic Socratic guardrails handled your turn.'
      };
    default:
      return {
        type: 'network',
        message:
          'Live AI service is temporarily unreachable — switched seamlessly to the offline deterministic Socratic engine.'
      };
  }
}

async function postJsonWithTimeout(url, bodyObj) {
  const hasAbort = typeof AbortController !== 'undefined';
  const controller = hasAbort ? new AbortController() : null;
  const timerId =
    hasAbort && typeof window !== 'undefined'
      ? window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
      : null;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bodyObj),
      ...(controller ? { signal: controller.signal } : {})
    });
    return response;
  } finally {
    if (timerId !== null) {
      window.clearTimeout(timerId);
    }
  }
}

export async function requestTutorEvaluation({
  learnerInput,
  turnState,
  forceShowSolution = false,
  language = 'en',
  activeProblemId = turnState?.activeProblemId || DEFAULT_PROBLEM_ID,
  problemSpec = turnState?.problemSpec || null
}) {
  const problem = getProblemById(problemSpec || activeProblemId);
  const resolvedRef = problem.isGenerated ? problem : problem.id;

  try {
    const response = await postJsonWithTimeout('/api/tutor', {
      learnerInput,
      language,
      activeProblemId: problem.id,
      ...(problem.isGenerated ? { problemSpec: problem } : {}),
      turnState: {
        activeProblemId: problem.id,
        ...(problem.isGenerated ? { problemSpec: problem } : {}),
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
    });

    if (!response.ok) {
      const err = new Error(`Server returned ${response.status}`);
      err.reason = response.status === 401 || response.status === 403 ? 'missing_api_key' : 'network';
      throw err;
    }

    const data = await response.json();
    if (!data || typeof data !== 'object' || (!data.tutorMessage && !data.classification)) {
      const err = new Error('Empty or malformed JSON payload');
      err.reason = 'invalid_payload';
      throw err;
    }

    const fallbackUsed = Boolean(data?.fallbackUsed);
    const modelUsed =
      data?.modelUsed || (fallbackUsed ? 'fallback' : 'gemini-4-hydrogen');

    const serviceNotice =
      fallbackUsed && data?.fallbackReason
        ? buildFallbackNotice(data.fallbackReason)
        : null;

    return {
      aiResponse: data,
      fallbackUsed,
      modelUsed,
      serviceNotice
    };
  } catch (err) {
    const reason =
      err?.name === 'AbortError'
        ? 'timeout'
        : err?.reason || 'network';

    const fallback = evaluateDeterministically({
      learnerInput,
      turnState: {
        ...turnState,
        activeProblemId: problem.id,
        problemSpec: problem.isGenerated ? problem : null
      },
      forceShowSolution,
      activeProblemId: resolvedRef
    });
    return {
      aiResponse: fallback,
      fallbackUsed: true,
      modelUsed: 'fallback',
      serviceNotice: buildFallbackNotice(reason)
    };
  }
}

export async function requestCodeReview({
  code,
  testResults = [],
  activeProblemId = DEFAULT_PROBLEM_ID,
  problemSpec = null,
  language = 'en'
}) {
  const problem = getProblemById(problemSpec || activeProblemId);

  try {
    const response = await postJsonWithTimeout('/api/tutor', {
      mode: 'code_review',
      code,
      testResults,
      activeProblemId: problem.id,
      ...(problem.isGenerated ? { problemSpec: problem } : {}),
      language
    });

    if (!response.ok) {
      throw new Error(`Server returned ${response.status}`);
    }

    const data = await response.json();
    if (!data || typeof data !== 'object' || !data.socraticFeedback) {
      const err = new Error('Malformed code review response');
      err.reason = 'invalid_payload';
      throw err;
    }

    const fallbackUsed = Boolean(data?.fallbackUsed);
    const modelUsed =
      data?.modelUsed || (fallbackUsed ? 'fallback' : 'gemini-4-hydrogen');

    return {
      review: data,
      fallbackUsed,
      modelUsed,
      serviceNotice: null
    };
  } catch (err) {
    const reason =
      err?.name === 'AbortError'
        ? 'timeout'
        : err?.reason || 'network';
    const fallback = evaluateCodeReviewDeterministically({
      code,
      testResults,
      language
    });
    return {
      review: fallback,
      fallbackUsed: true,
      modelUsed: 'fallback',
      serviceNotice: buildFallbackNotice(reason)
    };
  }
}
