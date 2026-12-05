export const DEFAULT_PROBLEM_ID = 'official-31';

export const BINARY_SEARCH_PROBLEMS = Object.freeze([
  {
    id: 'official-31',
    label: 'Official Practice Problem',
    tag: '[Official]',
    isOfficial: true,
    array: [3, 8, 12, 17, 23, 31, 38, 42, 56],
    target: 31,
    expectedIndex: 5
  },
  {
    id: 'left-boundary',
    label: 'Left Boundary Case',
    tag: '',
    isOfficial: false,
    array: [2, 5, 9, 14, 18, 21, 27],
    target: 2,
    expectedIndex: 0
  },
  {
    id: 'right-boundary',
    label: 'Right Boundary Case',
    tag: '',
    isOfficial: false,
    array: [2, 5, 9, 14, 18, 21, 27],
    target: 27,
    expectedIndex: 6
  },
  {
    id: 'absent-target',
    label: 'Absent Target (low > high)',
    tag: '',
    isOfficial: false,
    array: [1, 4, 7, 10, 13],
    target: 6,
    expectedIndex: -1
  },
  {
    id: 'empty-array',
    label: 'Empty Array Edge Case',
    tag: '',
    isOfficial: false,
    array: [],
    target: 9,
    expectedIndex: -1
  },
  {
    id: 'single-element',
    label: 'Single Element Case',
    tag: '',
    isOfficial: false,
    array: [8],
    target: 8,
    expectedIndex: 0
  }
]);

export function getProblemById(problemId) {
  return (
    BINARY_SEARCH_PROBLEMS.find((p) => p.id === problemId) ||
    BINARY_SEARCH_PROBLEMS[0]
  );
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
