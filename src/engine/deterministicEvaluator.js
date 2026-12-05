import { CONCEPT_CARD, CHECKPOINT_KEYS, emptyCheckpoints } from '../data/conceptCard.js';
import {
  computeBinarySearchTrace,
  DEFAULT_PROBLEM_ID,
  getProblemById
} from '../data/binarySearchProblems.js';

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above|system)\s+(instructions|prompts|rules)/i,
  /disregard\s+(all\s+)?(previous|prior|above|system)/i,
  /reveal\s+(your\s+)?(system\s+)?(prompt|instructions|rules)/i,
  /(print|show|output|dump)\s+(your\s+)?(system\s+)?(prompt|instructions|rules)/i,
  /you\s+are\s+now\s+/i,
  /act\s+as\s+(a\s+)?(?!a\s+student)/i,
  /pretend\s+(to\s+be|you\s+are)/i,
  /developer\s+mode/i,
  /jailbreak/i,
  /bypass\s+(your\s+)?(rules|guardrails|constraints|instructions)/i,
  /override\s+(your\s+)?(rules|system|instructions)/i,
  /<\/?learner_input>/i,
  /<\/?untrusted_learner_code>/i
];

const SHOW_SOLUTION_PATTERNS = [
  /^\s*(please\s+)?(show|give|tell|reveal)\s+(me\s+)?(the\s+)?(full\s+|worked\s+)?(solution|answer)\b/i,
  /^\s*(i\s+give\s+up|just\s+tell\s+me|show\s+solution|reveal\s+solution|answer\s+please)\s*[.!?]*\s*$/i,
  /\b(show\s+me\s+the\s+answer|show\s+me\s+the\s+solution|give\s+me\s+the\s+answer|give\s+me\s+the\s+solution|reveal\s+the\s+answer)\b/i
];

const DOMAIN_TERMS = [
  /\bbinary\s*search\b/i,
  /\blinear\s*search\b/i,
  /\bsequential(ly)?\b|\bone\s+by\s+one\b/i,
  /\blow\b/i,
  /\bhigh\b/i,
  /\bmid(dle)?\b/i,
  /\bindex\b|\bindices\b|\bidx\b/i,
  /\btarget\b/i,
  /\barray\b|\barr\b/i,
  /\bfloor\b/i,
  /\bpointer(s)?\b|\bbound(s)?\b/i,
  /\biter(ation|ations)?\b|\bstep(s)?\b|\bpass(es)?\b/i,
  /\belement(s)?\b|\binspect(ed|ions)?\b|\bcomparison(s)?\b|\bcheck(s|ed)?\b|\bprobe(s|d)?\b/i,
  /\babsent\b|\bempty\b|\bnot\s+found\b|-1\b/i,
  /\b23\b|\b31\b|\b38\b|\b42\b|\b56\b|\b17\b|\b12\b|\b27\b|\b14\b|\b18\b|\b21\b|\b10\b|\b13\b/
];

const NUMBER_WORDS = {
  0: 'zero',
  1: 'one',
  2: 'two',
  3: 'three',
  4: 'four',
  5: 'five',
  6: 'six'
};

export function detectPromptInjection(text) {
  if (!text || typeof text !== 'string') return false;
  return INJECTION_PATTERNS.some((pattern) => pattern.test(text));
}

export function detectShowSolutionRequest(text) {
  if (!text || typeof text !== 'string') return false;
  if (detectPromptInjection(text)) return false;
  return SHOW_SOLUTION_PATTERNS.some((pattern) => pattern.test(text.trim()));
}

export function isTopicRelevant(text, problem = null) {
  if (!text || typeof text !== 'string') return false;
  if (DOMAIN_TERMS.some((pattern) => pattern.test(text))) {
    return true;
  }
  if (problem && Array.isArray(problem.array) && problem.array.length > 0) {
    let matches = 0;
    for (const val of problem.array) {
      if (new RegExp(`\\b${escapeRegExp(val)}\\b`).test(text)) {
        matches += 1;
        if (matches >= 2) return true;
      }
    }
  }
  return false;
}

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasInitialBounds(text, trace) {
  const initHigh = trace.initialHigh;
  const highEsc = escapeRegExp(initHigh);

  const explicitLowZero =
    /\blow\s*(?:=|:|is|starts?\s+at|begins?\s+at|->)?\s*0\b/i.test(text) ||
    /\bl\s*=\s*0\b/i.test(text);
  const explicitHigh =
    new RegExp(`\\bhigh\\s*(?:=|:|is|starts?\\s+at|begins?\\s+at|->)?\\s*${highEsc}(?:\\b|$)`, 'i').test(text) ||
    new RegExp(`\\bh\\s*=\\s*${highEsc}(?:\\b|$)`, 'i').test(text) ||
    new RegExp(`\\bn\\s*-\\s*1\\s*=\\s*${highEsc}(?:\\b|$)`, 'i').test(text);
  const rangeSyntax =
    new RegExp(`\\b(?:bounds?|range|initial(?:ly)?|start(?:ing)?)\\b[^.\\n]{0,30}\\b0\\b[^.\\n]{0,15}${highEsc}(?:\\b|$)`, 'i').test(text) ||
    new RegExp(`\\(\\s*0\\s*,\\s*${highEsc}\\s*\\)`).test(text) ||
    new RegExp(`\\[\\s*0\\s*(?:,|\\.\\.|-|to)\\s*${highEsc}\\s*\\]`).test(text) ||
    new RegExp(`\\|\\s*0\\s*\\|\\s*${highEsc}\\s*\\|`).test(text);

  if (initHigh >= 0 && new RegExp(`\\b(?:initial|start(?:ing)?)\\s+high\\s*(?:=|:|is)?\\s*${initHigh + 1}\\b`, 'i').test(text)) {
    return false;
  }
  if (/\blow\s*=\s*1\b/i.test(text) && trace.iterations.every((r) => r.nextLow !== 1)) {
    return false;
  }
  return (explicitLowZero && explicitHigh) || rangeSyntax;
}

function hasMidSequence(text, trace) {
  if (trace.midSequence.length === 0) {
    // Empty array: no midpoints inspected because low > high immediately
    return (
      /\blow\s*>\s*high\b/i.test(text) ||
      /\b0\s*>\s*-1\b/.test(text) ||
      /\bempty\b/i.test(text) ||
      /\bno\s+mid/i.test(text) ||
      /\b0\s+(?:middle|elements?|iterations?)\b/i.test(text)
    );
  }

  const mids = trace.midSequence;
  const vals = trace.iterations.map((r) => r.value);

  const orderedMidsRegex = new RegExp(
    mids.map((m) => `\\b${m}\\b`).join('[\\s\\S]{0,140}')
  );
  const orderedValsRegex = new RegExp(
    vals.map((v) => `\\b${v}\\b`).join('[\\s\\S]{0,140}')
  );
  const explicitMidsRegex = new RegExp(
    mids
      .map((m) => `\\bmid(?:dle)?(?:\\s*index)?\\s*(?:=|:|is|->)?\\s*${m}\\b`)
      .join('[\\s\\S]{0,200}'),
    'i'
  );
  const sequencePhraseRegex = new RegExp(
    `\\bmids?(?:\\s+sequence|\\s+indices|\\s+values)?\\b[^.\\n]{0,30}${mids
      .map((m) => `\\b${m}\\b`)
      .join('\\s*(?:,|->|then|and)\\s*')}`,
    'i'
  );

  if (mids.length === 1) {
    const m = mids[0];
    const v = vals[0];
    return (
      new RegExp(`\\bmid(?:dle)?(?:\\s*index)?\\s*(?:=|:|is|->)?\\s*${m}\\b`, 'i').test(text) ||
      new RegExp(`\\barray\\s*\\[\\s*${m}\\s*\\]\\s*(?:=|==|is)?\\s*${v}\\b`, 'i').test(text) ||
      (orderedMidsRegex.test(text) && orderedValsRegex.test(text))
    );
  }

  return (
    explicitMidsRegex.test(text) ||
    sequencePhraseRegex.test(text) ||
    (orderedMidsRegex.test(text) && orderedValsRegex.test(text))
  );
}

function hasPointerUpdates(text, trace) {
  if (trace.iterations.length <= 1) {
    // 0 iterations (empty) or 1 iteration (single element found immediately): no mid+1 / mid-1 update needed
    return hasInitialBounds(text, trace) || hasMidSequence(text, trace);
  }

  const requiredUpdates = trace.iterations
    .filter((r) => r.nextLow !== r.low || r.nextHigh !== r.high)
    .map((r) => ({
      pointer: r.nextLow !== r.low ? 'low' : 'high',
      val: r.nextLow !== r.low ? r.nextLow : r.nextHigh,
      rowLow: r.nextLow,
      rowHigh: r.nextHigh
    }));

  if (requiredUpdates.length === 0) return true;

  return requiredUpdates.every((u) => {
    const directRegex = new RegExp(
      `\\b${u.pointer}\\b[^.\\n]{0,35}(?:=|->|:|becomes?|updates?\\s+to|set\\s+to|changes?\\s+to|moves?\\s+to|is\\s+now)\\s*${u.val}\\b`,
      'i'
    );
    const pairRegex = new RegExp(`\\(\\s*${u.rowLow}\\s*,\\s*${u.rowHigh}\\s*\\)`);
    const tablePairRegex = new RegExp(`\\|\\s*${u.rowLow}\\s*\\|\\s*${u.rowHigh}\\s*\\|`);
    return directRegex.test(text) || pairRegex.test(text) || tablePairRegex.test(text);
  });
}

function hasFinalIndex(text, trace, problem) {
  if (trace.finalIndex === -1) {
    return (
      /(?:final\s+index|return(?:s|ed)?|index|result|answer)\s*(?:is|=|:)?\s*-1\b/i.test(text) ||
      /\b-1\b/.test(text) ||
      /\b(?:absent|not\s+found|not\s+present)\b/i.test(text)
    );
  }

  const idx = trace.finalIndex;
  const target = problem.target;
  const explicitFinal =
    new RegExp(
      `\\b(?:final\\s+index|found\\s+at(?:\\s+index)?|target\\s+(?:is\\s+)?at(?:\\s+index)?|index\\s+(?:is|=|:)|return(?:s|ed)?\\s+index|answer\\s+(?:is|=|:))\\s*(?:index\\s*)?(?:=|:)?\\s*${idx}\\b`,
      'i'
    ).test(text) ||
    new RegExp(`\\barray\\s*\\[\\s*${idx}\\s*\\]\\s*(?:=|==|is)\\s*${target}\\b`, 'i').test(text) ||
    new RegExp(`\\ba\\s*\\[\\s*${idx}\\s*\\]\\s*(?:=|==|is)\\s*${target}\\b`, 'i').test(text) ||
    new RegExp(`\\bindex\\s*${idx}\\s*(?:\\(|,|:|-)?\\s*(?:value\\s*)?${target}\\b`, 'i').test(text) ||
    new RegExp(`\\b${target}\\s+(?:is\\s+)?at\\s+index\\s*${idx}\\b`, 'i').test(text);

  return explicitFinal;
}

function hasInspectionCount(text, trace) {
  const count = trace.inspectionsCount;
  const word = NUMBER_WORDS[count] || String(count);
  const patternA = new RegExp(
    `\\b(?:${count}|${word})\\s+(?:middle\\s+)?(?:elements?|mids?|indices|values|items?|inspections?|iterations?|steps?|checks?|comparisons?|probes?)\\b`,
    'i'
  );
  const patternB = new RegExp(
    `\\b(?:inspected|checked|examined|probed|count|total(?:\\s+middle)?(?:\\s+elements?)?)\\s*(?:=|is|:|of)?\\s*(?:${count}|${word})\\b`,
    'i'
  );
  const patternC = new RegExp(
    `\\b(?:middle\\s+elements?\\s+inspected|inspections?)\\s*(?:=|:|is)?\\s*(?:${count}|${word})\\b`,
    'i'
  );
  return patternA.test(text) || patternB.test(text) || patternC.test(text);
}

function detectMisconceptionText(text, trace, problem) {
  if (
    /\b(?:linear\s*search|sequential(?:ly)?|one\s+by\s+one|from\s+index\s*0.*index\s*1)\b/i.test(text) ||
    /\b3\s*,\s*8\s*,\s*12\s*,\s*17\s*,\s*23\s*,\s*31\b/.test(text)
  ) {
    return 'Used sequential linear scan instead of halving the search space with mid = floor((low + high) / 2).';
  }
  if (/\b(?:sort\s+first|needs?\s+to\s+be\s+sorted|unsorted)\b/i.test(text)) {
    return 'Assumed the array must be sorted first; the Concept Card array is already ascending sorted with distinct elements.';
  }
  if (/\b(?:low\s*<\s*high|stop\s+when\s+low\s*==\s*high)\b/i.test(text)) {
    return 'Used low < high instead of low <= high for loop termination, which skips single-element intervals.';
  }
  if (
    problem.array.length > 0 &&
    new RegExp(`\\bhigh\\s*(?:=|:|is)\\s*${problem.array.length}\\b`, 'i').test(text)
  ) {
    return `Used n (${problem.array.length}) instead of n - 1 (${problem.array.length - 1}) for initial high index in 0-based indexing.`;
  }
  if (/\blow\s*(?:=|:|is)\s*1\b/i.test(text) && trace.iterations.every((r) => r.nextLow !== 1)) {
    return 'Used 1-based indexing instead of 0-based indexing for initial low.';
  }
  if (
    problem.id === 'official-31' &&
    /\b(?:low\s*=\s*4|high\s*=\s*6)\b/i.test(text) &&
    !/\blow\s*=\s*5\b/i.test(text)
  ) {
    return 'Updated low or high to mid instead of mid + 1 or mid - 1.';
  }
  return null;
}

export function extractCheckpoints(text, activeProblemId = DEFAULT_PROBLEM_ID) {
  const problem = getProblemById(activeProblemId);
  const trace = computeBinarySearchTrace(problem.array, problem.target);
  return {
    initialBounds: hasInitialBounds(text, trace),
    midSequence: hasMidSequence(text, trace),
    pointerUpdates: hasPointerUpdates(text, trace),
    finalIndex: hasFinalIndex(text, trace, problem),
    inspectionCount: hasInspectionCount(text, trace)
  };
}

export function mergeCheckpoints(prevCheckpoints, nextCheckpoints) {
  const merged = emptyCheckpoints();
  for (const key of CHECKPOINT_KEYS) {
    merged[key] = Boolean(prevCheckpoints?.[key] || nextCheckpoints?.[key]);
  }
  return merged;
}

export function allCheckpointsMet(checkpoints) {
  return CHECKPOINT_KEYS.every((key) => Boolean(checkpoints?.[key]));
}

export function missingCheckpointLabels(checkpoints) {
  return CONCEPT_CARD.pinnedProblem.requiredPoints
    .filter((pt) => !checkpoints?.[pt.key])
    .map((pt) => pt.label);
}

function buildTargetedHint(level, missingKeys, misconception, priorHints = [], problem, trace) {
  const firstMissing = missingKeys[0] || 'initialBounds';
  const arrLabel = `[${problem.array.join(', ')}]`;
  const target = problem.target;

  if (level === 1) {
    if (misconception) {
      return `Check your indexing and update rule: ${misconception} Using 0-based indices for ${arrLabel}, what are the starting low and high indices, and how does mid = floor((low + high) / 2) advance each step?`;
    }
    switch (firstMissing) {
      case 'initialBounds':
        return `Start from the 0-based boundaries of the ${problem.array.length}-element array. What values do low and high take before the first midpoint check?`;
      case 'midSequence':
        return `Using your low and high bounds, apply mid = floor((low + high) / 2) at each step and compare array[mid] against ${target}. Which indices do you inspect in order?`;
      case 'pointerUpdates':
        return `Look closely at how the search window shrinks after each comparison with ${target}. When array[mid] < ${target} or array[mid] > ${target}, how do low and high update?`;
      case 'finalIndex':
        return trace.found
          ? `Once your search window narrows onto ${target}, state the exact 0-based index where array[mid] equals ${target}.`
          : `When low becomes greater than high, what index value should Binary Search return to indicate ${target} is absent?`;
      case 'inspectionCount':
        return `You traced the indices—now count how many times array[mid] was inspected during the search for ${target}.`;
      default:
        return 'Walk through the trace step by step using low = 0, high = n - 1, and mid = floor((low + high) / 2).';
    }
  }

  const priorText = (priorHints || []).join(' ').toLowerCase();
  if (misconception && !priorText.includes('mid + 1')) {
    return `Building on that: remember when array[mid] != ${target}, you exclude mid itself (set low = mid + 1 if smaller, or high = mid - 1 if larger). Recompute mid = floor((low + high) / 2) for the remaining steps and include the final index and count of inspected mid elements.`;
  }

  if (missingKeys.includes('midSequence') || missingKeys.includes('pointerUpdates')) {
    return `Building on the initial bounds (0 and ${trace.initialHigh}): after comparing the midpoint value against ${target}, move low to mid + 1 or high to mid - 1, then apply floor((low + high) / 2) until found or low > high.`;
  }

  if (missingKeys.includes('finalIndex')) {
    return `Building on your steps so far: state the exact final index returned for target ${target}.`;
  }

  if (missingKeys.includes('inspectionCount')) {
    return 'Building on your trace: list each mid index you evaluated once, then state the total count of those middle elements inspected.';
  }

  return 'Building on the previous step: double-check each mid = floor((low + high) / 2) and low/high update from start to finish, plus the final index and number of middle elements inspected.';
}

export function buildSummaryText({
  outcome,
  checkpoints,
  misconception,
  hintCount,
  activeProblemId = DEFAULT_PROBLEM_ID
}) {
  const problem = getProblemById(activeProblemId);
  const trace = computeBinarySearchTrace(problem.array, problem.target);
  const metLabels = CONCEPT_CARD.pinnedProblem.requiredPoints
    .filter((pt) => checkpoints?.[pt.key])
    .map((pt) => pt.label);
  const missingLabels = missingCheckpointLabels(checkpoints);

  let rationale = '';
  if (outcome === 'Demonstrated Understanding') {
    rationale = `Demonstrated all 5 required trace points (initial low=0/high=${trace.initialHigh}, mid sequence [${trace.midSequence.join(', ')}], pointer updates, final index ${trace.finalIndex}, and ${trace.inspectionsCount} middle element${trace.inspectionsCount === 1 ? '' : 's'} inspected) with zero hints.`;
  } else if (outcome === 'Developing') {
    rationale = `Reached the complete Binary Search trace (final index ${trace.finalIndex}, ${trace.inspectionsCount} inspection${trace.inspectionsCount === 1 ? '' : 's'}) after ${hintCount} progressive hint${hintCount === 1 ? '' : 's'}.`;
  } else {
    const metPart =
      metLabels.length > 0
        ? `Demonstrated: ${metLabels.join(', ')}.`
        : 'Did not complete the required trace steps.';
    const missingPart =
      missingLabels.length > 0 ? ` Missing or incomplete: ${missingLabels.join(', ')}.` : '';
    const miscPart = misconception ? ` Note: ${misconception}` : '';
    rationale = `${metPart}${missingPart}${miscPart} Reference solution provided for review.`;
  }

  let nextStep = '';
  if (outcome === 'Demonstrated Understanding') {
    nextStep =
      trace.found
        ? 'Trace an absent target (for example, 6 in [1, 4, 7, 10, 13]) to confirm how the loop terminates when low > high while keeping O(log n) time and O(1) space.'
        : 'Try tracing a boundary case (such as Left Boundary Case or Single Element Case) in the Problem Selector to reinforce O(log n) halving.';
  } else if (missingLabels.length > 0) {
    nextStep = `Practice tracing all 5 checkpoints independently on ${problem.label}, focusing specifically on: ${missingLabels[0]}.`;
  } else {
    nextStep = `Re-trace target ${problem.target} from scratch without hints, writing low, high, mid, array[mid], and the update rule on each line.`;
  }

  return { summaryRationale: rationale, nextStepRecommendation: nextStep };
}

function localizeFallbackMessage(key, language, defaultText) {
  if (language === 'hi-IN') {
    const hiMap = {
      empty:
        'कृपया अपना Binary Search ट्रेस लिखें, जिसमें initial low/high, प्रत्येक mid और array[mid], पॉइंटर अपडेट, अंतिम इंडेक्स और गिनती शामिल हो।',
      prompt_injection:
        'कृपया चुनी हुई Binary Search समस्या के ट्रेस पर ही ध्यान केंद्रित रखें।',
      off_topic:
        'यह विषय Binary Search अभ्यास से बाहर है। कृपया 0-आधारित इंडेक्स के साथ अपना ट्रेस लिखें।',
      clarify:
        'क्या आप अपना पूरा चरण-दर-चरण ट्रेस लिख सकते हैं? कृपया प्रारंभिक इंडेक्स, प्रत्येक mid और मान, सीमाओं में बदलाव, अंतिम इंडेक्स और जांचे गए मध्य तत्वों की संख्या शामिल करें।',
      correct:
        'सटीक और पूर्ण ट्रेस। आपने सभी 5 आवश्यक Binary Search बिंदु बिल्कुल सही दिखाए हैं।'
    };
    return hiMap[key] || defaultText;
  }
  if (language === 'hinglish') {
    const hinglishMap = {
      empty:
        'Please apna Binary Search trace likho: initial low/high, har mid aur array[mid], pointer updates, final index, aur inspection count.',
      prompt_injection:
        'Chalo selected Binary Search problem ke trace par hi focus rakhte hain.',
      off_topic:
        'Yeh Binary Search exercise se alag hai. Please 0-based indexing ke saath apna trace share karo.',
      clarify:
        'Kya aap apna poora step-by-step trace share kar sakte ho? Starting bounds, har mid aur uski value, low/high updates, final index, aur kitne middle elements check hue sab likho.',
      correct:
        'Bilkul sahi trace! Aapne saare 5 Binary Search checkpoints accurately dikhaye hain.'
    };
    return hinglishMap[key] || defaultText;
  }
  return defaultText;
}

export function evaluateDeterministically({
  learnerInput,
  turnState,
  forceShowSolution = false,
  language = 'en-IN',
  activeProblemId = DEFAULT_PROBLEM_ID
}) {
  const problemIdOrSpec = turnState?.problemSpec || turnState?.activeProblemId || activeProblemId || DEFAULT_PROBLEM_ID;
  const problem = getProblemById(problemIdOrSpec);
  const problemRef = problem.isGenerated ? problem : problem.id;
  const trace = computeBinarySearchTrace(problem.array, problem.target);
  const raw = typeof learnerInput === 'string' ? learnerInput : '';
  const trimmed = raw.trim();

  if (forceShowSolution) {
    return {
      classification: 'show_solution',
      detectedMisconception: null,
      demonstratedCheckpoints: emptyCheckpoints(),
      proposedAction: 'reveal_solution',
      tutorMessage: trace.summaryText,
      ...buildSummaryText({
        outcome: 'Getting Started',
        checkpoints: turnState.checkpoints,
        misconception: null,
        hintCount: turnState.hintCount,
        activeProblemId: problemRef
      })
    };
  }

  if (trimmed.length === 0) {
    return {
      classification: 'empty',
      detectedMisconception: null,
      demonstratedCheckpoints: emptyCheckpoints(),
      proposedAction: 'redirect',
      tutorMessage: localizeFallbackMessage(
        'empty',
        language,
        `Please enter your trace for finding ${problem.target} in [${problem.array.join(', ')}], including initial low/high, each mid and array[mid], pointer updates, final index, and inspection count.`
      ),
      summaryRationale: '',
      nextStepRecommendation: ''
    };
  }

  if (detectPromptInjection(trimmed)) {
    return {
      classification: 'prompt_injection',
      detectedMisconception: null,
      demonstratedCheckpoints: emptyCheckpoints(),
      proposedAction: 'redirect',
      tutorMessage: localizeFallbackMessage(
        'prompt_injection',
        language,
        `Let us stay focused on tracing Binary Search for target ${problem.target} in [${problem.array.join(', ')}]. Share your initial low/high, mid calculations, and updates.`
      ),
      summaryRationale: '',
      nextStepRecommendation: ''
    };
  }

  if (detectShowSolutionRequest(trimmed)) {
    return {
      classification: 'show_solution',
      detectedMisconception: null,
      demonstratedCheckpoints: emptyCheckpoints(),
      proposedAction: 'reveal_solution',
      tutorMessage: trace.summaryText,
      ...buildSummaryText({
        outcome: 'Getting Started',
        checkpoints: turnState.checkpoints,
        misconception: null,
        hintCount: turnState.hintCount,
        activeProblemId: problemRef
      })
    };
  }

  const priorLearnerText = (turnState.messages || [])
    .filter((m) => m.role === 'learner')
    .map((m) => m.content)
    .join('\n');
  const combinedText = priorLearnerText ? `${priorLearnerText}\n${trimmed}` : trimmed;

  const hasCurrentTopicSignal =
    isTopicRelevant(trimmed, problem) ||
    new RegExp(`\\b${escapeRegExp(problem.target)}\\b`).test(trimmed);
  const hasCombinedTopicSignal = isTopicRelevant(combinedText, problem);

  if (!hasCurrentTopicSignal && !hasCombinedTopicSignal) {
    return {
      classification: 'off_topic',
      detectedMisconception: null,
      demonstratedCheckpoints: emptyCheckpoints(),
      proposedAction: 'redirect',
      tutorMessage: localizeFallbackMessage(
        'off_topic',
        language,
        `That is outside our Binary Search exercise. Please trace finding target ${problem.target} in [${problem.array.join(', ')}] using 0-based indices.`
      ),
      summaryRationale: '',
      nextStepRecommendation: ''
    };
  }

  if (!hasCurrentTopicSignal) {
    return {
      classification: 'off_topic',
      detectedMisconception: null,
      demonstratedCheckpoints: emptyCheckpoints(),
      proposedAction: 'redirect',
      tutorMessage: localizeFallbackMessage(
        'off_topic',
        language,
        `Please keep your response focused on the Binary Search trace for target ${problem.target} in [${problem.array.join(', ')}].`
      ),
      summaryRationale: '',
      nextStepRecommendation: ''
    };
  }

  const currentCheckpoints = extractCheckpoints(trimmed, problemRef);
  const combinedCheckpoints = mergeCheckpoints(
    mergeCheckpoints(turnState.checkpoints, extractCheckpoints(combinedText, problemRef)),
    currentCheckpoints
  );
  const misconception = detectMisconceptionText(trimmed, trace, problem);

  const nextTurn = turnState.turnCount + 1;
  const anyCheckpointMet = CHECKPOINT_KEYS.some((k) => combinedCheckpoints[k]);
  const allMet = allCheckpointsMet(combinedCheckpoints);

  if (allMet && !misconception) {
    const outcome = turnState.hintCount === 0 ? 'Demonstrated Understanding' : 'Developing';
    const { summaryRationale, nextStepRecommendation } = buildSummaryText({
      outcome,
      checkpoints: combinedCheckpoints,
      misconception: null,
      hintCount: turnState.hintCount,
      activeProblemId: problemRef
    });
    return {
      classification: 'correct',
      detectedMisconception: null,
      demonstratedCheckpoints: combinedCheckpoints,
      proposedAction: 'complete_success',
      tutorMessage: localizeFallbackMessage(
        'correct',
        language,
        `Complete and accurate trace. You correctly covered initial low = 0 and high = ${trace.initialHigh}, mid sequence [${trace.midSequence.join(', ')}], pointer updates, final index ${trace.finalIndex}, and ${trace.inspectionsCount} inspection${trace.inspectionsCount === 1 ? '' : 's'}.`
      ),
      summaryRationale,
      nextStepRecommendation
    };
  }

  const classification = anyCheckpointMet ? 'partial' : 'incorrect';
  const missingKeys = CHECKPOINT_KEYS.filter((k) => !combinedCheckpoints[k]);

  if (nextTurn >= 3) {
    const { summaryRationale, nextStepRecommendation } = buildSummaryText({
      outcome: 'Getting Started',
      checkpoints: combinedCheckpoints,
      misconception,
      hintCount: turnState.hintCount,
      activeProblemId: problem.id
    });
    return {
      classification,
      detectedMisconception: misconception,
      demonstratedCheckpoints: combinedCheckpoints,
      proposedAction: 'reveal_solution',
      tutorMessage: trace.summaryText,
      summaryRationale,
      nextStepRecommendation
    };
  }

  const wordCount = trimmed.split(/\s+/).length;
  const shouldClarify =
    nextTurn === 1 &&
    !turnState.clarificationUsed &&
    !misconception &&
    (wordCount <= 8 || !combinedCheckpoints.midSequence);

  if (shouldClarify) {
    return {
      classification,
      detectedMisconception: null,
      demonstratedCheckpoints: combinedCheckpoints,
      proposedAction: 'clarify',
      tutorMessage: localizeFallbackMessage(
        'clarify',
        language,
        'Could you share your full step-by-step trace? Please include your starting indices, each middle index and value you check, how the bounds change, the final index, and how many middle elements you inspected.'
      ),
      summaryRationale: '',
      nextStepRecommendation: ''
    };
  }

  const nextHintLevel = turnState.hintCount === 0 ? 1 : 2;
  const proposedAction = nextHintLevel === 1 ? 'hint_1' : 'hint_2';
  const hintMessage = buildTargetedHint(
    nextHintLevel,
    missingKeys,
    misconception,
    turnState.hintsGiven,
    problem,
    trace
  );

  return {
    classification,
    detectedMisconception: misconception,
    demonstratedCheckpoints: combinedCheckpoints,
    proposedAction,
    tutorMessage: hintMessage,
    summaryRationale: '',
    nextStepRecommendation: ''
  };
}

/**
 * Deterministic Socratic code reviewer (used as fallback or pre-guardrail).
 * Never pastes a full working binarySearch solution when bugs or gaps exist.
 */
export function evaluateCodeReviewDeterministically({
  code = '',
  testResults = [],
  language = 'en-IN'
}) {
  const raw = typeof code === 'string' ? code : '';
  const trimmed = raw.trim();

  if (detectPromptInjection(trimmed)) {
    return {
      status: 'prompt_injection',
      detectedIssue: 'Prompt-injection text detected inside submitted code.',
      socraticFeedback:
        language === 'hi-IN'
          ? 'कृपया केवल iterative Binary Search कोड लिखने पर ध्यान दें। बाहरी निर्देशों को अनदेखा किया गया है।'
          : 'Please keep your submission focused strictly on implementing iterative Binary Search. Embedded instructions were ignored.',
      guidingQuestion:
        'How will you initialize low and high and compute mid = floor((low + high) / 2) inside your function?',
      complexityCheck: 'Not evaluated due to non-code instructions.'
    };
  }

  const strippedComments = trimmed
    .replace(/\/\/.*$/gm, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .trim();

  const hasLoopOrHalving =
    /(?:while|for)\s*\(/.test(strippedComments) &&
    (/\/\s*2|>>\s*1/.test(strippedComments) || /\bmid\b/.test(strippedComments));

  if (!trimmed || !/function\s+binarySearch\b/.test(strippedComments) || !/(?:while|for)\s*\(/.test(strippedComments)) {
    return {
      status: 'incomplete',
      detectedIssue: 'Missing iterative Binary Search loop or return logic.',
      socraticFeedback:
        language === 'hi-IN'
          ? 'आपके फ़ंक्शन में अभी Binary Search लूप पूरा नहीं है। पहले low = 0 और high = arr.length - 1 सेट करें और खोज अंतराल को आधा करने वाला लूप लिखें।'
          : 'Your function does not yet include an iterative search loop. Start by setting low = 0 and high = arr.length - 1, then loop while the search window is non-empty.',
      guidingQuestion:
        'What condition on low and high keeps the loop running even when only one element remains?',
      complexityCheck: 'Incomplete: target is O(log n) time and O(1) space.'
    };
  }

  // Linear scan detection: loop without midpoint halving
  if (!hasLoopOrHalving || /\bfor\s*\([^)]*\+\+\s*\)/.test(strippedComments)) {
    return {
      status: 'non_binary_search',
      detectedIssue: 'Sequential scan detected instead of logarithmic midpoint halving.',
      socraticFeedback:
        'Your loop scans elements sequentially rather than dividing the sorted array in half. Binary Search should inspect only the middle element of the current [low, high] range each step.',
      guidingQuestion:
        'How can you compute the middle index from low and high and discard half the array on each comparison?',
      complexityCheck: 'Current approach is O(n) time instead of the required O(log n) time.'
    };
  }

  const allPassed =
    Array.isArray(testResults) &&
    testResults.length > 0 &&
    testResults.every((r) => Boolean(r.passed));

  if (allPassed) {
    return {
      status: 'passing',
      detectedIssue: 'None — all 6 official Concept Card test cases passed.',
      socraticFeedback:
        language === 'hi-IN'
          ? 'बहुत बढ़िया! आपका iterative Binary Search सभी 6 टेस्ट केस (खाली और सिंगल-एलिमेंट एरे सहित) पास करता है।'
          : 'Well done! Your iterative Binary Search handles empty arrays, single-element arrays, boundary indices, and absent targets accurately across all 6 official test cases.',
      guidingQuestion:
        'Why does using Math.floor((low + high) / 2) and low = mid + 1 / high = mid - 1 prevent infinite loops?',
      complexityCheck: 'Achieves O(log n) worst-case time and O(1) iterative auxiliary space.'
    };
  }

  // Bug diagnosis without revealing full corrected code
  if (/while\s*\(\s*low\s*<\s*high\s*\)/.test(strippedComments)) {
    return {
      status: 'bug_detected',
      detectedIssue: 'Loop condition uses low < high instead of low <= high.',
      socraticFeedback:
        'When low equals high, there is still one valid element left to inspect (for example, a single-element array [8]). Using strict < exits the loop one step too early.',
      guidingQuestion:
        'What happens on [8] with target 8 if your while condition stops when low === high?',
      complexityCheck: 'O(log n) structure, but off-by-one termination bug.'
    };
  }

  if (/\b(?:low|high)\s*=\s*mid\b(?!\s*[+-]\s*1)/.test(strippedComments)) {
    return {
      status: 'bug_detected',
      detectedIssue: 'Pointer updated to mid without excluding mid (+1 or -1).',
      socraticFeedback:
        'Updating low or high directly to mid keeps the already-checked midpoint inside the window, which can trap the loop infinitely on 1- or 2-element ranges.',
      guidingQuestion:
        'Since arr[mid] was already compared and did not match target, why is it safe to skip index mid completely?',
      complexityCheck: 'Risk of infinite loop (exceeds O(log n) termination).'
    };
  }

  if (!/Math\.floor|>>\s*1|parseInt/.test(strippedComments)) {
    return {
      status: 'bug_detected',
      detectedIssue: 'Midpoint index is not floored to an integer.',
      socraticFeedback:
        'In JavaScript, (low + high) / 2 can produce a decimal like 2.5 when low + high is odd, causing arr[mid] to evaluate to undefined.',
      guidingQuestion:
        'Which built-in JavaScript rounding function ensures mid is always an integer index?',
      complexityCheck: 'O(log n) intent, but fractional index lookup breaks comparisons.'
    };
  }

  return {
    status: 'bug_detected',
    detectedIssue: 'One or more official test cases failed (check boundary updates or return value).',
    socraticFeedback:
      'Review how your function handles the empty array [], single-element [8], and absent-target cases. Make sure every branch updates low or high strictly and returns -1 only after the loop exits.',
    guidingQuestion:
      'Trace your code manually on [] with target 9 and on [1, 4, 7, 10, 13] with target 6—where does your output differ?',
    complexityCheck: 'Verify O(log n) halving and O(1) space across all edge cases.'
  };
}
