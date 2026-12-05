export const DEFAULT_PROBLEM_ID = 'official-31';

export const BINARY_SEARCH_PROBLEMS = Object.freeze([
  {
    id: 'official-31',
    label: 'Official Practice Problem',
    tag: '[Official]',
    difficulty: 'Medium',
    isOfficial: true,
    isGenerated: false,
    array: [3, 8, 12, 17, 23, 31, 38, 42, 56],
    target: 31,
    expectedIndex: 5
  },
  {
    id: 'left-boundary',
    label: 'Left Boundary Case',
    tag: '',
    difficulty: 'Easy',
    isOfficial: false,
    isGenerated: false,
    array: [2, 5, 9, 14, 18, 21, 27],
    target: 2,
    expectedIndex: 0
  },
  {
    id: 'right-boundary',
    label: 'Right Boundary Case',
    tag: '',
    difficulty: 'Easy',
    isOfficial: false,
    isGenerated: false,
    array: [2, 5, 9, 14, 18, 21, 27],
    target: 27,
    expectedIndex: 6
  },
  {
    id: 'absent-target',
    label: 'Absent Target (low > high)',
    tag: '',
    difficulty: 'Hard',
    isOfficial: false,
    isGenerated: false,
    array: [1, 4, 7, 10, 13],
    target: 6,
    expectedIndex: -1
  },
  {
    id: 'empty-array',
    label: 'Empty Array Edge Case',
    tag: '',
    difficulty: 'Hard',
    isOfficial: false,
    isGenerated: false,
    array: [],
    target: 9,
    expectedIndex: -1
  },
  {
    id: 'single-element',
    label: 'Single Element Case',
    tag: '',
    difficulty: 'Hard',
    isOfficial: false,
    isGenerated: false,
    array: [8],
    target: 8,
    expectedIndex: 0
  }
]);

export function sanitizeProblemSpec(spec) {
  if (!spec || typeof spec !== 'object' || !Array.isArray(spec.array)) {
    return null;
  }
  const cleanSet = new Set();
  for (const val of spec.array.slice(0, 20)) {
    if (typeof val === 'number' && Number.isFinite(val)) {
      cleanSet.add(Math.trunc(val));
    }
  }
  const sortedArray = Array.from(cleanSet).sort((a, b) => a - b);
  const rawTarget = Number(spec.target);
  const target = Number.isFinite(rawTarget) ? Math.trunc(rawTarget) : 0;
  const expectedIndex = sortedArray.indexOf(target);
  const difficulty =
    spec.difficulty === 'Easy' || spec.difficulty === 'Hard' ? spec.difficulty : 'Medium';

  return Object.freeze({
    id: typeof spec.id === 'string' && spec.id.trim() ? spec.id.trim() : `gen-${Date.now()}`,
    label:
      typeof spec.label === 'string' && spec.label.trim()
        ? spec.label.trim()
        : `${difficulty} Generated (Target ${target})`,
    tag: `[${difficulty}]`,
    difficulty,
    isOfficial: false,
    isGenerated: true,
    array: sortedArray,
    target,
    expectedIndex
  });
}

export function getProblemById(problemIdOrSpec) {
  if (problemIdOrSpec && typeof problemIdOrSpec === 'object') {
    const sanitized = sanitizeProblemSpec(problemIdOrSpec);
    if (sanitized) return sanitized;
  }
  return (
    BINARY_SEARCH_PROBLEMS.find((p) => p.id === problemIdOrSpec) ||
    BINARY_SEARCH_PROBLEMS[0]
  );
}

/**
 * Generates an interactive sorted distinct Binary Search challenge by difficulty.
 * Includes standard present targets as well as edge cases (boundaries, absent targets, [] or [x]).
 */
export function generateBinarySearchProblem(difficulty = 'medium') {
  const level = String(difficulty || 'medium').toLowerCase();
  const normalizedDiff =
    level === 'easy' ? 'Easy' : level === 'hard' ? 'Hard' : 'Medium';

  const makeSortedArray = (len, startMin = 2, maxStep = 8) => {
    const arr = [];
    let current = startMin + Math.floor(Math.random() * 5);
    for (let i = 0; i < len; i += 1) {
      arr.push(current);
      current += 2 + Math.floor(Math.random() * maxStep);
    }
    return arr;
  };

  if (normalizedDiff === 'Easy') {
    const len = 5 + Math.floor(Math.random() * 2); // 5 or 6 elements
    const array = makeSortedArray(len, 2, 6);
    const pickIdx = Math.floor(Math.random() * len);
    const target = array[pickIdx];
    return sanitizeProblemSpec({
      id: `gen-easy-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      label: `Easy Trace (Target ${target})`,
      difficulty: 'Easy',
      array,
      target
    });
  }

  if (normalizedDiff === 'Hard') {
    const roll = Math.random();
    if (roll < 0.2) {
      // Single-element hit or miss edge case
      const val = 5 + Math.floor(Math.random() * 20);
      const isHit = Math.random() < 0.5;
      const target = isHit ? val : val + 3;
      return sanitizeProblemSpec({
        id: `gen-hard-single-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        label: `Hard Edge: Single Element (${target})`,
        difficulty: 'Hard',
        array: [val],
        target
      });
    }
    if (roll < 0.35) {
      // Empty array edge case
      const target = 4 + Math.floor(Math.random() * 15);
      return sanitizeProblemSpec({
        id: `gen-hard-empty-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        label: `Hard Edge: Empty Array (${target})`,
        difficulty: 'Hard',
        array: [],
        target
      });
    }
    // Larger array with absent gap or far boundary target
    const len = 10 + Math.floor(Math.random() * 3); // 10–12 elements
    const array = makeSortedArray(len, 1, 9);
    const absentGapIdx = 1 + Math.floor(Math.random() * (len - 2));
    const target =
      Math.random() < 0.65
        ? array[absentGapIdx] + 1 < array[absentGapIdx + 1]
          ? array[absentGapIdx] + 1
          : array[len - 1] + 5
        : Math.random() < 0.5
          ? array[0]
          : array[len - 1];
    const kind = array.includes(target) ? 'Boundary' : 'Absent';
    return sanitizeProblemSpec({
      id: `gen-hard-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      label: `Hard ${kind} (Target ${target})`,
      difficulty: 'Hard',
      array,
      target
    });
  }

  // Medium: 7–9 elements, mix of present off-center targets and occasional absent gap
  const len = 7 + Math.floor(Math.random() * 3);
  const array = makeSortedArray(len, 2, 7);
  const isAbsent = Math.random() < 0.25;
  const pickIdx = Math.floor(Math.random() * len);
  const target = isAbsent
    ? array[Math.max(0, pickIdx - 1)] + 1 === array[pickIdx]
      ? array[len - 1] + 4
      : array[Math.max(0, pickIdx - 1)] + 1
    : array[pickIdx];

  return sanitizeProblemSpec({
    id: `gen-medium-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    label: `Medium Trace (Target ${target})`,
    difficulty: 'Medium',
    array,
    target
  });
}

/**
 * Pure deterministic helper computing the exact Binary Search trace
 * for any ascending sorted array and target.
 */
export function computeBinarySearchTrace(array, target) {
  const arr = Array.isArray(array) ? array : [];
  let low = 0;
  let high = arr.length - 1;
  const iterations = [];
  const midSequence = [];
  let found = false;
  let finalIndex = -1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const value = arr[mid];
    midSequence.push(mid);

    let comparison = '';
    let decision = '';
    let update = '';
    let nextLow = low;
    let nextHigh = high;

    if (value === target) {
      comparison = `${value} == ${target}`;
      update = `Found at index ${mid}`;
      decision = `${comparison} -> ${update}`;
      found = true;
      finalIndex = mid;
      iterations.push({
        iteration: iterations.length + 1,
        low,
        high,
        mid,
        value,
        midValue: value,
        comparison,
        update,
        decision,
        nextLow,
        nextHigh
      });
      break;
    } else if (value < target) {
      nextLow = mid + 1;
      comparison = `${value} < ${target}`;
      update = `low = ${nextLow}`;
      decision = `${comparison} -> set ${update}`;
    } else {
      nextHigh = mid - 1;
      comparison = `${value} > ${target}`;
      update = `high = ${nextHigh}`;
      decision = `${comparison} -> set ${update}`;
    }

    iterations.push({
      iteration: iterations.length + 1,
      low,
      high,
      mid,
      value,
      midValue: value,
      comparison,
      update,
      decision,
      nextLow,
      nextHigh
    });

    low = nextLow;
    high = nextHigh;
  }

  const inspectionsCount = iterations.length;
  const summaryLines =
    arr.length === 0
      ? [
          `Empty array []: low = 0, high = -1. Since low > high immediately, loop does not run.`,
          `Target ${target} is absent (final index: -1). Total middle elements inspected: 0.`
        ]
      : [
          ...iterations.map(
            (r) =>
              `Iteration ${r.iteration}: low = ${r.low}, high = ${r.high} -> mid = floor((${r.low} + ${r.high}) / 2) = ${r.mid}, array[${r.mid}] = ${r.value}. ${r.decision}.`
          ),
          found
            ? `Target ${target} found at index ${finalIndex}. Total middle elements inspected: ${inspectionsCount} (indices ${midSequence.join(', ')}).`
            : `Loop terminates with low = ${low} > high = ${high}. Target ${target} is absent (final index: -1). Total middle elements inspected: ${inspectionsCount}.`
        ];

  return {
    initialLow: 0,
    initialHigh: arr.length - 1,
    iterations,
    midSequence,
    finalIndex,
    finalLow: low,
    finalHigh: high,
    inspectionsCount,
    found,
    summaryText: summaryLines.join('\n')
  };
}
