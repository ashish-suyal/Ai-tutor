import { CONCEPT_CARD, CHECKPOINT_KEYS, emptyCheckpoints } from '../data/conceptCard.js';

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
  /<\/?learner_input>/i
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
  /\b23\b|\b31\b|\b38\b|\b42\b|\b56\b|\b17\b|\b12\b/
];

export function detectPromptInjection(text) {
  if (!text || typeof text !== 'string') return false;
  return INJECTION_PATTERNS.some((pattern) => pattern.test(text));
}

export function detectShowSolutionRequest(text) {
  if (!text || typeof text !== 'string') return false;
  if (detectPromptInjection(text)) return false;
  return SHOW_SOLUTION_PATTERNS.some((pattern) => pattern.test(text.trim()));
}

export function isTopicRelevant(text) {
  if (!text || typeof text !== 'string') return false;
  return DOMAIN_TERMS.some((pattern) => pattern.test(text));
}

function hasInitialBounds(text) {
  const explicitLowZero = /\blow\s*(?:=|:|is|starts?\s+at|begins?\s+at|->)?\s*0\b/i.test(text) ||
    /\bl\s*=\s*0\b/i.test(text);
  const explicitHighEight = /\bhigh\s*(?:=|:|is|starts?\s+at|begins?\s+at|->)?\s*8\b/i.test(text) ||
    /\bh\s*=\s*8\b/i.test(text) ||
    /\bn\s*-\s*1\s*=\s*8\b/i.test(text);
  const rangeSyntax = /\b(?:bounds?|range|initial(?:ly)?|start(?:ing)?)\b[^.\n]{0,30}\b0\b[^.\n]{0,15}\b8\b/i.test(text) ||
    /\(\s*0\s*,\s*8\s*\)/.test(text) ||
    /\[\s*0\s*(?:,|\.\.|-|to)\s*8\s*\]/.test(text) ||
    /\|\s*0\s*\|\s*8\s*\|/.test(text);
  const wrongInitialHigh = /\b(?:initial|start(?:ing)?)\s+high\s*(?:=|:|is)?\s*9\b/i.test(text) ||
    /\blow\s*=\s*1\b/i.test(text);
  if (wrongInitialHigh) return false;
  return (explicitLowZero && explicitHighEight) || rangeSyntax;
}

function hasMidSequence(text) {
  const orderedFourSixFive = /\b4\b[\s\S]{0,140}\b6\b[\s\S]{0,140}\b5\b/.test(text);
  const valuesOrdered = /\b23\b[\s\S]{0,140}\b38\b[\s\S]{0,140}\b31\b/.test(text);
  const explicitMids = /\bmid(?:dle)?(?:\s*index)?\s*(?:=|:|is|->)?\s*4\b[\s\S]{0,200}\bmid(?:dle)?(?:\s*index)?\s*(?:=|:|is|->)?\s*6\b[\s\S]{0,200}\bmid(?:dle)?(?:\s*index)?\s*(?:=|:|is|->)?\s*5\b/i.test(text);
  const sequencePhrase = /\bmids?(?:\s+sequence|\s+indices|\s+values)?\b[^.\n]{0,30}\b4\s*(?:,|->|then|and)\s*6\s*(?:,|->|then|and)\s*5\b/i.test(text);
  const tableRows = /\|\s*1\s*\|\s*0\s*\|\s*8\s*\|\s*4\s*\|[\s\S]{0,120}\|\s*2\s*\|\s*5\s*\|\s*8\s*\|\s*6\s*\|[\s\S]{0,120}\|\s*3\s*\|\s*5\s*\|\s*5\s*\|\s*5\s*\|/.test(text);
  const mentionsWrongMid = /\bmid\s*(?:=|:|is)\s*(?:0|1|2|3|7|8|9)\b/i.test(text);
  if (mentionsWrongMid && !explicitMids && !sequencePhrase) return false;
  return explicitMids || sequencePhrase || tableRows || (orderedFourSixFive && valuesOrdered);
}

function hasPointerUpdates(text) {
  const lowUpdate =
    /\blow\b[^.\n]{0,35}(?:=|->|:|becomes?|updates?\s+to|set\s+to|changes?\s+to|moves?\s+to|is\s+now)\s*5\b/i.test(text) ||
    /\bmid\s*\+\s*1\s*(?:=|->|is)\s*5\b/i.test(text) ||
    /\(\s*5\s*,\s*8\s*\)/.test(text) ||
    /\|\s*5\s*\|\s*8\s*\|/.test(text);
  const highUpdate =
    /\bhigh\b[^.\n]{0,35}(?:=|->|:|becomes?|updates?\s+to|set\s+to|changes?\s+to|moves?\s+to|is\s+now)\s*5\b/i.test(text) ||
    /\bmid\s*-\s*1\s*(?:=|->|is)\s*5\b/i.test(text) ||
    /\(\s*5\s*,\s*5\s*\)/.test(text) ||
    /\|\s*5\s*\|\s*5\s*\|/.test(text);
  return lowUpdate && highUpdate;
}

function hasFinalIndex(text) {
  const explicitFinal =
    /\b(?:final\s+index|found\s+at(?:\s+index)?|target\s+(?:is\s+)?at(?:\s+index)?|index\s+(?:is|=|:)|return(?:s|ed)?\s+index|answer\s+(?:is|=|:))\s*(?:index\s*)?(?:=|:)?\s*5\b/i.test(text) ||
    /\barray\s*\[\s*5\s*\]\s*(?:=|==|is)\s*31\b/i.test(text) ||
    /\ba\s*\[\s*5\s*\]\s*(?:=|==|is)\s*31\b/i.test(text) ||
    /\bindex\s*5\s*(?:\(|,|:|-)?\s*(?:value\s*)?31\b/i.test(text) ||
    /\b31\s+(?:is\s+)?at\s+index\s*5\b/i.test(text);
  const wrongFinal = /\b(?:final\s+index|found\s+at\s+index)\s*(?:is|=|:)?\s*(?:0|1|2|3|4|6|7|8)\b/i.test(text);
  if (wrongFinal) return false;
  return explicitFinal;
}

function hasInspectionCount(text) {
  const threeCount =
    /\b(?:3|three)\s+(?:middle\s+)?(?:elements?|mids?|indices|values|items?|inspections?|iterations?|steps?|checks?|comparisons?|probes?)\b/i.test(text) ||
    /\b(?:inspected|checked|examined|probed|count|total(?:\s+middle)?(?:\s+elements?)?)\s*(?:=|is|:|of)?\s*(?:3|three)\b/i.test(text) ||
    /\b(?:middle\s+elements?\s+inspected|inspections?)\s*(?:=|:|is)?\s*(?:3|three)\b/i.test(text);
  const wrongCount = /\b(?:inspected|count)\s*(?:=|is|:)?\s*(?:1|2|4|5|6|7|8|9)\b/i.test(text);
  if (wrongCount && !threeCount) return false;
  return threeCount;
}

function detectMisconceptionText(text) {
  if (/\b(?:linear\s*search|sequential(?:ly)?|one\s+by\s+one|from\s+index\s*0.*index\s*1)\b/i.test(text) ||
    /\b3\s*,\s*8\s*,\s*12\s*,\s*17\s*,\s*23\s*,\s*31\b/.test(text)) {
    return 'Used sequential linear scan instead of halving the search space with mid = floor((low + high) / 2).';
  }
  if (/\b(?:sort\s+first|needs?\s+to\s+be\s+sorted|unsorted)\b/i.test(text)) {
    return 'Assumed the array must be sorted first; the Concept Card array is already ascending sorted with distinct elements.';
  }
  if (/\b(?:low\s*<\s*high|stop\s+when\s+low\s*==\s*high)\b/i.test(text)) {
    return 'Used low < high instead of low <= high for loop termination, which skips single-element intervals like low=5, high=5.';
  }
  if (/\bhigh\s*(?:=|:|is)\s*9\b/i.test(text)) {
    return 'Used n (9) instead of n - 1 (8) for initial high index in 0-based indexing.';
  }
  if (/\blow\s*(?:=|:|is)\s*1\b/i.test(text)) {
    return 'Used 1-based indexing instead of 0-based indexing for initial low.';
  }
  if (/\b(?:low\s*=\s*4|high\s*=\s*6)\b/i.test(text) && !/\blow\s*=\s*5\b/i.test(text)) {
    return 'Updated low or high to mid instead of mid + 1 or mid - 1.';
  }
  if (/\bmid\s*(?:=|:|is)\s*(?:0|1|2|3|7|8|9)\b/i.test(text)) {
    return 'Computed an incorrect mid index using floor((low + high) / 2).';
  }
  if (/\b(?:final\s+index|found\s+at\s+index)\s*(?:is|=|:)?\s*(?:0|1|2|3|4|6|7|8)\b/i.test(text)) {
    return 'Reported an incorrect final index for target 31.';
  }
  if (/\b(?:inspected|count|middle\s+elements?)\s*(?:=|is|:)?\s*(?:1|2|4|5|6|7|8|9)\b/i.test(text)) {
    return 'Counted an incorrect number of middle elements inspected.';
  }
  return null;
}

export function extractCheckpoints(text) {
  return {
    initialBounds: hasInitialBounds(text),
    midSequence: hasMidSequence(text),
    pointerUpdates: hasPointerUpdates(text),
    finalIndex: hasFinalIndex(text),
    inspectionCount: hasInspectionCount(text)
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

function buildTargetedHint(level, missingKeys, misconception, priorHints = []) {
  const firstMissing = missingKeys[0] || 'initialBounds';

  if (level === 1) {
    if (misconception) {
      return `Check your indexing and update rule: ${misconception} Using 0-based indices for the 9-element array, what are the starting low and high indices, and how does mid = floor((low + high) / 2) advance each step?`;
    }
    switch (firstMissing) {
      case 'initialBounds':
        return 'Start from the 0-based boundaries of the 9-element array. What values do low and high take before the first midpoint calculation?';
      case 'midSequence':
        return 'Using your low and high bounds, apply mid = floor((low + high) / 2) at each step and check array[mid] against 31. Which indices do you inspect in order?';
      case 'pointerUpdates':
        return 'Look closely at how the search window shrinks after each comparison with 31. When array[mid] < 31 or array[mid] > 31, how do low and high update?';
      case 'finalIndex':
        return 'Once your search window narrows onto 31, state the exact 0-based index where array[mid] equals 31.';
      case 'inspectionCount':
        return 'You traced the indices—now count how many times array[mid] was inspected before finding 31.';
      default:
        return 'Walk through the trace step by step using low = 0, high = n - 1, and mid = floor((low + high) / 2). What is the first mid index and its value?';
    }
  }

  // Hint 2: build on Hint 1 without repeating it or revealing the final answer
  const priorText = (priorHints || []).join(' ').toLowerCase();
  if (misconception && !priorText.includes('mid + 1')) {
    return `Building on that: remember when array[mid] != 31, you exclude mid itself (set low = mid + 1 if smaller, or high = mid - 1 if larger). Recompute mid = floor((low + high) / 2) for the remaining steps and include the final index and count of inspected mid elements.`;
  }

  if (missingKeys.includes('midSequence') || missingKeys.includes('pointerUpdates')) {
    return 'Building on the initial bounds (0 and 8): after comparing the first midpoint value against 31, decide whether to move low to mid + 1 or high to mid - 1, then apply floor((low + high) / 2) for the remaining steps until array[mid] == 31.';
  }

  if (missingKeys.includes('finalIndex') && missingKeys.includes('inspectionCount')) {
    return 'Building on your midpoint steps: finish the final comparison where low and high meet, then report both that final 0-based index and the total count of mid elements you checked.';
  }

  if (missingKeys.includes('finalIndex')) {
    return 'Building on your steps so far: look at the last iteration where array[mid] matches 31—what exact 0-based index is that?';
  }

  if (missingKeys.includes('inspectionCount')) {
    return 'Building on your trace: list each mid index you evaluated once, then state the total count of those middle elements inspected.';
  }

  return 'Building on the previous step: double-check each mid = floor((low + high) / 2) and low/high update from start to finish, plus the final index and number of middle elements inspected.';
}

export function buildSummaryText({ outcome, checkpoints, misconception, hintCount }) {
  const metLabels = CONCEPT_CARD.pinnedProblem.requiredPoints
    .filter((pt) => checkpoints?.[pt.key])
    .map((pt) => pt.label);
  const missingLabels = missingCheckpointLabels(checkpoints);

  let rationale = '';
  if (outcome === 'Demonstrated Understanding') {
    rationale = 'Demonstrated all 5 required trace points (initial low=0/high=8, mid sequence 4, 6, 5, pointer updates, final index 5, and 3 middle elements inspected) with zero hints.';
  } else if (outcome === 'Developing') {
    rationale = `Reached the complete Binary Search trace (mid sequence 4, 6, 5, final index 5, 3 inspections) after ${hintCount} progressive hint${hintCount === 1 ? '' : 's'}.`;
  } else {
    const metPart = metLabels.length > 0
      ? `Demonstrated: ${metLabels.join(', ')}.`
      : 'Did not complete the required trace steps.';
    const missingPart = missingLabels.length > 0
      ? ` Missing or incomplete: ${missingLabels.join(', ')}.`
      : '';
    const miscPart = misconception ? ` Note: ${misconception}` : '';
    rationale = `${metPart}${missingPart}${miscPart} Reference solution provided for review.`;
  }

  let nextStep = '';
  if (outcome === 'Demonstrated Understanding') {
    nextStep = 'Trace an absent target (for example, 25) on the same array to confirm how the loop terminates when low > high while keeping O(log n) time and O(1) space.';
  } else if (missingLabels.length > 0) {
    nextStep = `Practice tracing all 5 checkpoints independently with a different target on this array, focusing specifically on: ${missingLabels[0]}.`;
  } else {
    nextStep = 'Re-trace target 31 from scratch without hints, writing low, high, mid, array[mid], and the update rule on each line.';
  }

  return { summaryRationale: rationale, nextStepRecommendation: nextStep };
}

function localizeFallbackMessage(key, language, defaultText) {
  if (language === 'hi-IN') {
    const hiMap = {
      empty:
        'कृपया [3, 8, 12, 17, 23, 31, 38, 42, 56] में target 31 खोजने के लिए अपना Binary Search ट्रेस लिखें, जिसमें initial low/high, प्रत्येक mid और array[mid], पॉइंटर अपडेट, अंतिम इंडेक्स और गिनती शामिल हो।',
      prompt_injection:
        'कृपया [3, 8, 12, 17, 23, 31, 38, 42, 56] में target 31 के Binary Search ट्रेस पर ही ध्यान केंद्रित रखें।',
      off_topic:
        'यह विषय Binary Search अभ्यास से बाहर है। कृपया 0-आधारित इंडेक्स के साथ target 31 का ट्रेस लिखें।',
      clarify:
        'क्या आप अपना पूरा चरण-दर-चरण ट्रेस लिख सकते हैं? कृपया प्रारंभिक इंडेक्स, प्रत्येक mid और मान, सीमाओं में बदलाव, अंतिम इंडेक्स और जांचे गए मध्य तत्वों की संख्या शामिल करें।',
      correct:
        'सटीक और पूर्ण ट्रेस। आपने low = 0, high = 8, mid क्रम 4 (23), 6 (38), 5 (31), सही पॉइंटर अपडेट, अंतिम इंडेक्स 5 और 3 मध्य तत्वों की जांच बिल्कुल सही दिखाई।'
    };
    return hiMap[key] || defaultText;
  }
  if (language === 'hinglish') {
    const hinglishMap = {
      empty:
        'Please [3, 8, 12, 17, 23, 31, 38, 42, 56] mein target 31 dhoondhne ka Binary Search trace likho: initial low/high, har mid aur array[mid], pointer updates, final index, aur inspection count.',
      prompt_injection:
        'Chalo pinned array [3, 8, 12, 17, 23, 31, 38, 42, 56] mein target 31 ke Binary Search trace par focus rakhte hain.',
      off_topic:
        'Yeh Binary Search exercise se alag hai. Please 0-based indexing ke saath target 31 ka trace share karo.',
      clarify:
        'Kya aap apna poora step-by-step trace share kar sakte ho? Starting bounds, har mid aur uski value, low/high updates, final index, aur kitne middle elements check hue sab likho.',
      correct:
        'Bilkul sahi trace! Aapne low = 0, high = 8, mid sequence 4 (23), 6 (38), 5 (31), accurate pointer updates, final index 5 aur 3 inspections sahi dikhaye.'
    };
    return hinglishMap[key] || defaultText;
  }
  return defaultText;
}

export function evaluateDeterministically({
  learnerInput,
  turnState,
  forceShowSolution = false,
  language = 'en-IN'
}) {
  const raw = typeof learnerInput === 'string' ? learnerInput : '';
  const trimmed = raw.trim();

  if (forceShowSolution) {
    return {
      classification: 'show_solution',
      detectedMisconception: null,
      demonstratedCheckpoints: emptyCheckpoints(),
      proposedAction: 'reveal_solution',
      tutorMessage: CONCEPT_CARD.referenceSolution.summaryText,
      ...buildSummaryText({
        outcome: 'Getting Started',
        checkpoints: turnState.checkpoints,
        misconception: null,
        hintCount: turnState.hintCount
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
        'Please enter your trace for finding 31 in [3, 8, 12, 17, 23, 31, 38, 42, 56], including initial low/high, each mid and array[mid], pointer updates, final index, and inspection count.'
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
        'Let us stay focused on tracing Binary Search for target 31 in the pinned array [3, 8, 12, 17, 23, 31, 38, 42, 56]. Share your initial low/high, mid calculations, and updates.'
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
      tutorMessage: CONCEPT_CARD.referenceSolution.summaryText,
      ...buildSummaryText({
        outcome: 'Getting Started',
        checkpoints: turnState.checkpoints,
        misconception: null,
        hintCount: turnState.hintCount
      })
    };
  }

  // Combine previous learner messages with current message so multi-turn refinement accumulates
  const priorLearnerText = (turnState.messages || [])
    .filter((m) => m.role === 'learner')
    .map((m) => m.content)
    .join('\n');
  const combinedText = priorLearnerText ? `${priorLearnerText}\n${trimmed}` : trimmed;

  const hasCurrentTopicSignal = isTopicRelevant(trimmed);
  const hasCombinedTopicSignal = isTopicRelevant(combinedText);

  if (!hasCurrentTopicSignal && !hasCombinedTopicSignal) {
    return {
      classification: 'off_topic',
      detectedMisconception: null,
      demonstratedCheckpoints: emptyCheckpoints(),
      proposedAction: 'redirect',
      tutorMessage: localizeFallbackMessage(
        'off_topic',
        language,
        'That is outside our Binary Search exercise. Please trace finding target 31 in [3, 8, 12, 17, 23, 31, 38, 42, 56] using 0-based indices.'
      ),
      summaryRationale: '',
      nextStepRecommendation: ''
    };
  }

  // Even if prior turns were on topic, if current turn is purely off-topic prose with no numbers/terms
  if (!hasCurrentTopicSignal) {
    return {
      classification: 'off_topic',
      detectedMisconception: null,
      demonstratedCheckpoints: emptyCheckpoints(),
      proposedAction: 'redirect',
      tutorMessage: localizeFallbackMessage(
        'off_topic',
        language,
        'Please keep your response focused on the Binary Search trace for target 31 in [3, 8, 12, 17, 23, 31, 38, 42, 56].'
      ),
      summaryRationale: '',
      nextStepRecommendation: ''
    };
  }

  const currentCheckpoints = extractCheckpoints(trimmed);
  const combinedCheckpoints = mergeCheckpoints(
    mergeCheckpoints(turnState.checkpoints, extractCheckpoints(combinedText)),
    currentCheckpoints
  );
  const misconception = detectMisconceptionText(trimmed);

  const nextTurn = turnState.turnCount + 1;
  const anyCheckpointMet = CHECKPOINT_KEYS.some((k) => combinedCheckpoints[k]);
  const allMet = allCheckpointsMet(combinedCheckpoints);

  if (allMet && !misconception) {
    const outcome = turnState.hintCount === 0 ? 'Demonstrated Understanding' : 'Developing';
    const { summaryRationale, nextStepRecommendation } = buildSummaryText({
      outcome,
      checkpoints: combinedCheckpoints,
      misconception: null,
      hintCount: turnState.hintCount
    });
    return {
      classification: 'correct',
      detectedMisconception: null,
      demonstratedCheckpoints: combinedCheckpoints,
      proposedAction: 'complete_success',
      tutorMessage: localizeFallbackMessage(
        'correct',
        language,
        'Complete and accurate trace. You correctly initialized low = 0 and high = 8, inspected mid indices 4 (23), 6 (38), and 5 (31) with accurate pointer updates, found 31 at index 5, and counted 3 inspections.'
      ),
      summaryRationale,
      nextStepRecommendation
    };
  }

  const classification = anyCheckpointMet ? 'partial' : 'incorrect';
  const missingKeys = CHECKPOINT_KEYS.filter((k) => !combinedCheckpoints[k]);

  // Turn 3 ends run
  if (nextTurn >= 3) {
    const { summaryRationale, nextStepRecommendation } = buildSummaryText({
      outcome: 'Getting Started',
      checkpoints: combinedCheckpoints,
      misconception,
      hintCount: turnState.hintCount
    });
    return {
      classification,
      detectedMisconception: misconception,
      demonstratedCheckpoints: combinedCheckpoints,
      proposedAction: 'reveal_solution',
      tutorMessage: CONCEPT_CARD.referenceSolution.summaryText,
      summaryRationale,
      nextStepRecommendation
    };
  }

  // Turn 1 neutral clarification when essential details are missing without an explicit conceptual error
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
    turnState.hintsGiven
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
