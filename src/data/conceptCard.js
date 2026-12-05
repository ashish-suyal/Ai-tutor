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
    array: [3, 8, 12, 17, 23, 31, 38, 42, 56],
    target: 31,
    requiredPoints: [
      { key: 'initialBounds', label: 'Initial low and high' },
      { key: 'midSequence', label: 'mid and array[mid] per iteration' },
      { key: 'pointerUpdates', label: 'low and high updates' },
      { key: 'finalIndex', label: 'Final index' },
      { key: 'inspectionCount', label: 'Count of middle elements inspected' }
    ]
  },
  referenceSolution: {
    iterations: [
      {
        iteration: 1,
        low: 0,
        high: 8,
        mid: 4,
        midValue: 23,
        comparison: '23 < 31',
        update: 'low = 5',
        nextLow: 5,
        nextHigh: 8
      },
      {
        iteration: 2,
        low: 5,
        high: 8,
        mid: 6,
        midValue: 38,
        comparison: '38 > 31',
        update: 'high = 5',
        nextLow: 5,
        nextHigh: 5
      },
      {
        iteration: 3,
        low: 5,
        high: 5,
        mid: 5,
        midValue: 31,
        comparison: '31 == 31',
        update: 'Found at index 5',
        nextLow: 5,
        nextHigh: 5
      }
    ],
    midSequence: [4, 6, 5],
    finalIndex: 5,
    inspectionCount: 3,
    summaryText: [
      'Iteration 1: low = 0, high = 8 -> mid = floor((0 + 8) / 2) = 4, array[4] = 23. Since 23 < 31, set low = 5.',
      'Iteration 2: low = 5, high = 8 -> mid = floor((5 + 8) / 2) = 6, array[6] = 38. Since 38 > 31, set high = 5.',
      'Iteration 3: low = 5, high = 5 -> mid = floor((5 + 5) / 2) = 5, array[5] = 31. Match found at index 5.',
      'Total middle elements inspected: 3 (indices 4, 6, 5).'
    ].join('\n')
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
