import { computeBinarySearchTrace, getProblemById } from './binarySearchProblems.js';

const defaultProblem = getProblemById('official-31');
const defaultTrace = computeBinarySearchTrace(defaultProblem.array, defaultProblem.target);

export const CONCEPT_CARD = Object.freeze({
  topic: 'Binary Search',
  preconditions: 'Ascending sorted array with distinct elements, 0-based indexing',
  algorithmSteps: [
    'Initialize low = 0 and high = n - 1.',
    'Compute mid = floor((low + high) / 2).',
    'Compare array[mid] to target: if equal, target is found; if array[mid] < target, set low = mid + 1; if array[mid] > target, set high = mid - 1.',
    'Repeat while low <= high; if low > high, target is absent.',
    'Complexity: O(log n) time, O(1) iterative auxiliary space.'
  ],
  complexity: {
    time: 'O(log n)',
    space: 'O(1)'
  },
  pinnedProblem: {
    array: defaultProblem.array,
    target: defaultProblem.target,
    requiredPoints: [
      { key: 'initialBounds', label: 'Initial low and high' },
      { key: 'midSequence', label: 'mid and array[mid] per iteration' },
      { key: 'pointerUpdates', label: 'low and high updates' },
      { key: 'finalIndex', label: 'Final index' },
      { key: 'inspectionCount', label: 'Count of middle elements inspected' }
    ]
  },
  referenceSolution: {
    iterations: defaultTrace.iterations,
    midSequence: defaultTrace.midSequence,
    finalIndex: defaultTrace.finalIndex,
    inspectionCount: defaultTrace.inspectionsCount,
    summaryText: defaultTrace.summaryText
  }
});

export const CHECKPOINT_KEYS = [
  'initialBounds',
  'midSequence',
  'pointerUpdates',
  'finalIndex',
  'inspectionCount'
];

export function emptyCheckpoints() {
  return {
    initialBounds: false,
    midSequence: false,
    pointerUpdates: false,
    finalIndex: false,
    inspectionCount: false
  };
}
