import { CONCEPT_CARD, emptyCheckpoints } from '../data/conceptCard.js';
import {
  computeBinarySearchTrace,
  DEFAULT_PROBLEM_ID,
  getProblemById
} from '../data/binarySearchProblems.js';
import {
  allCheckpointsMet,
  buildSummaryText,
  detectPromptInjection,
  detectShowSolutionRequest,
  evaluateDeterministically,
  extractCheckpoints,
  mergeCheckpoints
} from './deterministicEvaluator.js';

export const MAX_TURNS = 3;

export function createInitialRunState(problemOrId = DEFAULT_PROBLEM_ID) {
  const problem = getProblemById(problemOrId);
  return {
    activeProblemId: problem.id,
    problemSpec: problem.isGenerated ? problem : null,
    turnCount: 0,
    hintCount: 0,
    clarificationUsed: false,
    status: 'active',
    outcome: null,
    checkpoints: emptyCheckpoints(),
    hintsGiven: [],
    messages: [],
    summaryRationale: '',
    nextStepRecommendation: '',
    showReferenceSolution: false,
    fallbackUsed: false,
    modelUsed: null,
    detectedMisconception: null,
    completedAt: null
  };
}

export function getMaxHints(state) {
  return state.clarificationUsed ? 1 : 2;
}

export function getRemainingHints(state) {
  return Math.max(0, getMaxHints(state) - state.hintCount);
}

function hasClueLeak(message) {
  if (!message) return false;
  return (
    /floor\s*\(/i.test(message) ||
    /\bmid\s*[+-]\s*1\b/i.test(message) ||
    /\b(?:low|high|mid)\s*=\s*\d+/i.test(message) ||
    /\b(?:23|38)\b/.test(message) ||
    /\bindex\s*5\b/i.test(message) ||
    /\b4\s*,\s*6\s*,\s*5\b/.test(message)
  );
}

function hasSolutionSpoiler(message, trace) {
  if (!message) return false;
  if (trace && trace.midSequence.length >= 2) {
    const seqRegex = new RegExp(
      trace.midSequence.map((m) => `\\b${m}\\b`).join('\\s*(?:,|->)\\s*')
    );
    if (seqRegex.test(message)) return true;
  }
  const finalIdx = trace ? trace.finalIndex : 5;
  return (
    /\b4\s*(?:,|->)\s*6\s*(?:,|->)\s*5\b/.test(message) ||
    new RegExp(
      `\\b(?:final\\s+index|found\\s+at(?:\\s+index)?|answer\\s+is)\\s*(?:index\\s*)?(?:=|:)?\\s*${finalIdx}\\b`,
      'i'
    ).test(message) ||
    /\barray\s*\[\s*5\s*\]\s*(?:=|==|is)\s*31\b/i.test(message) ||
    /\b(?:3|three)\s+middle\s+elements?\s+inspected\b/i.test(message)
  );
}

function buildUserMessageEntry(learnerInput, forceShowSolution, turnNumber) {
  const content = forceShowSolution
    ? 'Show Solution'
    : (learnerInput || '').trim() || '(empty submission)';
  return {
    id: `learner-${turnNumber}-${Date.now()}`,
    role: 'learner',
    content,
    turnNumber
  };
}

/**
 * Validates and enforces all SocraticStep rules on any AI or deterministic evaluation result.
 * Never trusts LLM classifications, actions, or messages blindly.
 */
export function enforceTutorGuardrails(
  prevState,
  aiResult,
  { learnerInput = '', forceShowSolution = false } = {}
) {
  const state = prevState || createInitialRunState();
  const problemRef = state.problemSpec || state.activeProblemId;
  const problem = getProblemById(problemRef);
  const resolvedRef = problem.isGenerated ? problem : problem.id;
  const trace = computeBinarySearchTrace(problem.array, problem.target);

  const nextTurnCount = state.turnCount + 1;
  const rawInput = typeof learnerInput === 'string' ? learnerInput : '';
  const trimmedInput = rawInput.trim();

  const deterministic = evaluateDeterministically({
    learnerInput: rawInput,
    turnState: state,
    forceShowSolution,
    activeProblemId: resolvedRef
  });

  const isInjection = !forceShowSolution && detectPromptInjection(trimmedInput);
  const isEmpty = !forceShowSolution && trimmedInput.length === 0;
  const isShowSolution =
    forceShowSolution || (!isInjection && detectShowSolutionRequest(trimmedInput));

  let classification = aiResult?.classification || deterministic.classification;
  if (isInjection) {
    classification = 'prompt_injection';
  } else if (isEmpty) {
    classification = 'empty';
  } else if (isShowSolution) {
    classification = 'show_solution';
  } else if (classification === 'show_solution' && !isShowSolution) {
    classification = deterministic.classification;
  }

  const priorLearnerText = (state.messages || [])
    .filter((m) => m.role === 'learner')
    .map((m) => m.content)
    .join('\n');
  const combinedLearnerText = priorLearnerText
    ? `${priorLearnerText}\n${trimmedInput}`
    : trimmedInput;

  const detCheckpoints = mergeCheckpoints(
    state.checkpoints,
    extractCheckpoints(combinedLearnerText, resolvedRef)
  );
  const aiCheckpoints = aiResult?.demonstratedCheckpoints || emptyCheckpoints();
  let mergedCheckpoints = mergeCheckpoints(detCheckpoints, aiCheckpoints);

  const allDetMet = allCheckpointsMet(detCheckpoints);
  const allMergedMet = allCheckpointsMet(mergedCheckpoints);
  const finalIdxRegex = new RegExp(`\\b${trace.finalIndex}\\b|absent|not\\s+found`, 'i');
  const countRegex = new RegExp(
    `\\b${trace.inspectionsCount}\\b|zero|one|two|three`,
    'i'
  );
  const hasSubstantiveTrace =
    allDetMet ||
    (combinedLearnerText.length >= 20 &&
      finalIdxRegex.test(combinedLearnerText) &&
      countRegex.test(combinedLearnerText));

  if (classification === 'correct' && (!allMergedMet || !hasSubstantiveTrace)) {
    classification =
      deterministic.classification === 'correct' ? 'partial' : deterministic.classification;
    mergedCheckpoints = detCheckpoints;
  }

  // Case 1: Show Solution
  if (classification === 'show_solution') {
    const summary = buildSummaryText({
      outcome: 'Getting Started',
      checkpoints: state.checkpoints,
      misconception: null,
      hintCount: state.hintCount,
      activeProblemId: resolvedRef
    });
    return {
      classification: 'show_solution',
      detectedMisconception: null,
      demonstratedCheckpoints: state.checkpoints || emptyCheckpoints(),
      proposedAction: 'reveal_solution',
      tutorMessage: `Run ended with the worked reference solution. Review each iteration below to see how low, high, and mid evaluate target ${problem.target}.`,
      summaryRationale: summary.summaryRationale,
      nextStepRecommendation: summary.nextStepRecommendation
    };
  }

  // Case 2: Empty, Off-Topic, Prompt Injection
  if (
    classification === 'empty' ||
    classification === 'off_topic' ||
    classification === 'prompt_injection'
  ) {
    const redirectContent =
      isInjection || classification === 'prompt_injection'
        ? deterministic.tutorMessage
        : aiResult?.tutorMessage && !hasSolutionSpoiler(aiResult.tutorMessage, trace)
          ? aiResult.tutorMessage.trim()
          : deterministic.tutorMessage;

    if (nextTurnCount >= MAX_TURNS) {
      const summary = buildSummaryText({
        outcome: 'Getting Started',
        checkpoints: state.checkpoints,
        misconception: state.detectedMisconception,
        hintCount: state.hintCount,
        activeProblemId: resolvedRef
      });
      return {
        classification,
        detectedMisconception: state.detectedMisconception || null,
        demonstratedCheckpoints: state.checkpoints || emptyCheckpoints(),
        proposedAction: 'reveal_solution',
        tutorMessage: `${redirectContent} Turn 3 is complete, so here is the worked reference solution to review.`,
        summaryRationale: summary.summaryRationale,
        nextStepRecommendation: summary.nextStepRecommendation
      };
    }

    return {
      classification,
      detectedMisconception: null,
      demonstratedCheckpoints: state.checkpoints || emptyCheckpoints(),
      proposedAction: 'redirect',
      tutorMessage: redirectContent,
      summaryRationale: '',
      nextStepRecommendation: ''
    };
  }

  // Case 3: Correct trace
  if (classification === 'correct' && allMergedMet) {
    const outcome = state.hintCount === 0 ? 'Demonstrated Understanding' : 'Developing';
    const deterministicSummary = buildSummaryText({
      outcome,
      checkpoints: mergedCheckpoints,
      misconception: null,
      hintCount: state.hintCount,
      activeProblemId: resolvedRef
    });
    const tutorContent =
      aiResult?.tutorMessage && aiResult.tutorMessage.trim().length > 0
        ? aiResult.tutorMessage.trim()
        : deterministic.tutorMessage;

    return {
      classification: 'correct',
      detectedMisconception: null,
      demonstratedCheckpoints: mergedCheckpoints,
      proposedAction: 'complete_success',
      tutorMessage: tutorContent,
      summaryRationale:
        aiResult?.summaryRationale?.trim() || deterministicSummary.summaryRationale,
      nextStepRecommendation:
        aiResult?.nextStepRecommendation?.trim() || deterministicSummary.nextStepRecommendation
    };
  }

  // Case 4: Partial or Incorrect
  const effectiveClassification = classification === 'partial' ? 'partial' : 'incorrect';
  const currentTurnMisconception =
    aiResult?.detectedMisconception || deterministic.detectedMisconception || null;
  const misconception = currentTurnMisconception || state.detectedMisconception || null;

  if (nextTurnCount >= MAX_TURNS) {
    const deterministicSummary = buildSummaryText({
      outcome: 'Getting Started',
      checkpoints: mergedCheckpoints,
      misconception,
      hintCount: state.hintCount,
      activeProblemId: resolvedRef
    });
    return {
      classification: effectiveClassification,
      detectedMisconception: currentTurnMisconception,
      demonstratedCheckpoints: mergedCheckpoints,
      proposedAction: 'reveal_solution',
      tutorMessage:
        'That completes all 3 turns. Review the worked reference solution below to compare each step against your trace.',
      summaryRationale:
        aiResult?.summaryRationale?.trim() || deterministicSummary.summaryRationale,
      nextStepRecommendation:
        aiResult?.nextStepRecommendation?.trim() || deterministicSummary.nextStepRecommendation
    };
  }

  const proposed = aiResult?.proposedAction || deterministic.proposedAction;
  const canClarify = nextTurnCount === 1 && !state.clarificationUsed;

  if (proposed === 'clarify' && canClarify) {
    const rawClarify = aiResult?.tutorMessage || deterministic.tutorMessage;
    const safeClarify =
      !rawClarify || hasClueLeak(rawClarify) || hasSolutionSpoiler(rawClarify, trace)
        ? 'Could you share your full step-by-step trace? Please include your starting indices, each middle index and value you check, how the bounds change, the final index, and how many middle elements you inspected.'
        : rawClarify.trim();

    return {
      classification: effectiveClassification,
      detectedMisconception: currentTurnMisconception,
      demonstratedCheckpoints: mergedCheckpoints,
      proposedAction: 'clarify',
      tutorMessage: safeClarify,
      summaryRationale: '',
      nextStepRecommendation: ''
    };
  }

  const maxHints = getMaxHints(state);
  const nextHintNumber = Math.min(maxHints, state.hintCount + 1);
  const appliedAction = nextHintNumber === 1 ? 'hint_1' : 'hint_2';

  const detHintResult = evaluateDeterministically({
    learnerInput: rawInput,
    turnState: {
      ...state,
      checkpoints: mergedCheckpoints,
      clarificationUsed: true,
      activeProblemId: problem.id,
      problemSpec: problem.isGenerated ? problem : null
    },
    forceShowSolution: false,
    activeProblemId: resolvedRef
  });

  let hintContent = aiResult?.tutorMessage ? aiResult.tutorMessage.trim() : '';
  const isSpoiler = hasSolutionSpoiler(hintContent, trace);
  const isDuplicateHint =
    appliedAction === 'hint_2' &&
    (state.hintsGiven || []).some(
      (prior) => prior.trim().toLowerCase() === hintContent.toLowerCase()
    );

  if (
    !hintContent ||
    isSpoiler ||
    isDuplicateHint ||
    (proposed !== 'hint_1' && proposed !== 'hint_2')
  ) {
    hintContent = detHintResult.tutorMessage;
  }

  if (detHintResult.proposedAction === 'clarify' || hasSolutionSpoiler(hintContent, trace)) {
    const missing = CONCEPT_CARD.pinnedProblem.requiredPoints
      .filter((pt) => !mergedCheckpoints[pt.key])
      .map((pt) => pt.label);
    hintContent =
      nextHintNumber === 1
        ? `Focus on the missing part (${missing[0] || 'step-by-step bounds'}): start with 0-based bounds low = 0 and high = ${trace.initialHigh}, then apply mid = floor((low + high) / 2) to check how the window narrows.`
        : `Building on Hint 1: update low = mid + 1 when array[mid] < ${problem.target} or high = mid - 1 when array[mid] > ${problem.target}, then report the remaining mid steps, final index, and total middle inspections.`;
  }

  return {
    classification: effectiveClassification,
    detectedMisconception: currentTurnMisconception,
    demonstratedCheckpoints: mergedCheckpoints,
    proposedAction: appliedAction,
    tutorMessage: hintContent,
    summaryRationale: '',
    nextStepRecommendation: ''
  };
}

export function applyTutorTurn(
  prevState,
  {
    learnerInput = '',
    aiResponse = null,
    forceShowSolution = false,
    fallbackUsed = false,
    modelUsed = null
  }
) {
  if (prevState.status !== 'active' || prevState.turnCount >= MAX_TURNS) {
    return prevState;
  }

  const nextFallbackUsed = prevState.fallbackUsed || fallbackUsed;
  const resolvedModelUsed = nextFallbackUsed
    ? 'fallback'
    : modelUsed || aiResponse?.modelUsed || prevState.modelUsed || 'gemini-4-hydrogen';

  const nextTurnCount = prevState.turnCount + 1;
  const userMessage = buildUserMessageEntry(learnerInput, forceShowSolution, nextTurnCount);

  const guarded = enforceTutorGuardrails(prevState, aiResponse, {
    learnerInput,
    forceShowSolution
  });

  const wasOverridden = Boolean(
    aiResponse &&
      (aiResponse.classification !== guarded.classification ||
        aiResponse.proposedAction !== guarded.proposedAction ||
        (aiResponse.tutorMessage &&
          aiResponse.tutorMessage.trim() !== guarded.tutorMessage.trim()))
  );

  const xray = {
    classification: guarded.classification,
    detectedMisconception: guarded.detectedMisconception,
    demonstratedCheckpoints: guarded.demonstratedCheckpoints,
    proposedAction: guarded.proposedAction,
    guardrailDecision: wasOverridden ? 'Overridden by State Machine' : 'Allowed'
  };

  if (guarded.proposedAction === 'reveal_solution') {
    const tutorMsg = {
      id: `tutor-${nextTurnCount}-${Date.now()}`,
      role: 'tutor',
      action: 'reveal_solution',
      classification: guarded.classification,
      hasMisconception: Boolean(guarded.detectedMisconception),
      content: guarded.tutorMessage,
      turnNumber: nextTurnCount,
      xray
    };
    return {
      ...prevState,
      turnCount: nextTurnCount,
      status: 'completed',
      outcome: 'Getting Started',
      checkpoints: guarded.demonstratedCheckpoints,
      detectedMisconception:
        guarded.detectedMisconception || prevState.detectedMisconception,
      messages: [...prevState.messages, userMessage, tutorMsg],
      summaryRationale: guarded.summaryRationale,
      nextStepRecommendation: guarded.nextStepRecommendation,
      showReferenceSolution: true,
      fallbackUsed: nextFallbackUsed,
      modelUsed: resolvedModelUsed,
      completedAt: new Date().toISOString()
    };
  }

  if (guarded.proposedAction === 'redirect') {
    const tutorMsg = {
      id: `tutor-${nextTurnCount}-${Date.now()}`,
      role: 'tutor',
      action: 'redirect',
      classification: guarded.classification,
      content: guarded.tutorMessage,
      turnNumber: nextTurnCount,
      xray
    };
    return {
      ...prevState,
      turnCount: nextTurnCount,
      messages: [...prevState.messages, userMessage, tutorMsg],
      fallbackUsed: nextFallbackUsed,
      modelUsed: resolvedModelUsed
    };
  }

  if (guarded.proposedAction === 'complete_success') {
    const outcome =
      prevState.hintCount === 0 ? 'Demonstrated Understanding' : 'Developing';
    const tutorMsg = {
      id: `tutor-${nextTurnCount}-${Date.now()}`,
      role: 'tutor',
      action: 'complete_success',
      classification: 'correct',
      content: guarded.tutorMessage,
      turnNumber: nextTurnCount,
      xray
    };
    return {
      ...prevState,
      turnCount: nextTurnCount,
      status: 'completed',
      outcome,
      checkpoints: guarded.demonstratedCheckpoints,
      detectedMisconception: null,
      messages: [...prevState.messages, userMessage, tutorMsg],
      summaryRationale: guarded.summaryRationale,
      nextStepRecommendation: guarded.nextStepRecommendation,
      showReferenceSolution: false,
      fallbackUsed: nextFallbackUsed,
      modelUsed: resolvedModelUsed,
      completedAt: new Date().toISOString()
    };
  }

  if (guarded.proposedAction === 'clarify') {
    const tutorMsg = {
      id: `tutor-${nextTurnCount}-${Date.now()}`,
      role: 'tutor',
      action: 'clarify',
      classification: guarded.classification,
      content: guarded.tutorMessage,
      turnNumber: nextTurnCount,
      xray
    };
    return {
      ...prevState,
      turnCount: nextTurnCount,
      clarificationUsed: true,
      checkpoints: guarded.demonstratedCheckpoints,
      detectedMisconception:
        guarded.detectedMisconception || prevState.detectedMisconception,
      messages: [...prevState.messages, userMessage, tutorMsg],
      fallbackUsed: nextFallbackUsed,
      modelUsed: resolvedModelUsed
    };
  }

  const nextHintCount = Math.min(getMaxHints(prevState), prevState.hintCount + 1);
  const tutorMsg = {
    id: `tutor-${nextTurnCount}-${Date.now()}`,
    role: 'tutor',
    action: guarded.proposedAction,
    classification: guarded.classification,
    hasMisconception: Boolean(guarded.detectedMisconception),
    content: guarded.tutorMessage,
    turnNumber: nextTurnCount,
    xray
  };
  return {
    ...prevState,
    turnCount: nextTurnCount,
    hintCount: nextHintCount,
    checkpoints: guarded.demonstratedCheckpoints,
    detectedMisconception:
      guarded.detectedMisconception || prevState.detectedMisconception,
    hintsGiven: [...prevState.hintsGiven, guarded.tutorMessage],
    messages: [...prevState.messages, userMessage, tutorMsg],
    fallbackUsed: nextFallbackUsed,
    modelUsed: resolvedModelUsed
  };
}
