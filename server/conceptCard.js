export const CONCEPT_CARD = {
  title: 'Concept Card — Binary Search',
  learningObjective:
    'By the end of the learning interaction, the learner should be able to explain how Binary Search works on a sorted array, trace the changes to its search boundaries, and identify the position of a target element.',
  algorithmSteps: [
    'Initialise low to the first index (0) and high to the last index (n - 1).',
    'Calculate the middle index: mid = floor((low + high) / 2).',
    'Compare array[mid] with target: if equal, target is found.',
    'If array[mid] < target, continue searching the right half by updating low = mid + 1.',
    'If array[mid] > target, continue searching the left half by updating high = mid - 1.',
    'Repeat while low <= high.',
    'If low > high, the target is not present.'
  ],
  importantPoints: [
    'The input must be sorted in ascending order.',
    'Array indexing starts from zero.',
    'Each iteration eliminates approximately half of the remaining search range.',
    'Time complexity: O(log n).',
    'Auxiliary space for the iterative approach: O(1).',
    'Assumes all array elements are distinct.'
  ],
  practiceProblem: {
    array: [3, 8, 12, 17, 23, 31, 38, 42, 56],
    target: 31,
    requirements: [
      'The initial values of low and high.',
      'The mid index and corresponding array element in every iteration.',
      'How low or high changes after each comparison.',
      'The final index at which the target is found.',
      'The number of middle elements inspected.'
    ]
  },
  referenceAnswer: {
    iterations: [
      {
        iteration: 1,
        low: 0,
        high: 8,
        mid: 4,
        arrayMid: 23,
        decision: '31 is greater than 23. Update low = mid + 1 = 5.'
      },
      {
        iteration: 2,
        low: 5,
        high: 8,
        mid: 6,
        arrayMid: 38,
        decision: '31 is smaller than 38. Update high = mid - 1 = 5.'
      },
      {
        iteration: 3,
        low: 5,
        high: 5,
        mid: 5,
        arrayMid: 31,
        decision: 'Target found at index 5.'
      }
    ],
    finalIndex: 5,
    inspectedCount: 3,
    conciseExplanation:
      'Start with low = 0 and high = 8. Iteration 1: mid = floor((0 + 8)/2) = 4, array[4] = 23. Since 31 > 23, discard the left half and set low = 5. Iteration 2: mid = floor((5 + 8)/2) = 6, array[6] = 38. Since 31 < 38, discard the right half and set high = 5. Iteration 3: mid = floor((5 + 5)/2) = 5, array[5] = 31. Target 31 is found at index 5 after inspecting 3 middle elements (indices 4, 6, 5).'
  },
  hintProgression: {
    hint1:
      'Start at the full array with low = 0 and high = 8. Using mid = floor((low + high) / 2), what is the first middle index, what value sits there, and how does it compare to 31?',
    hint2:
      'From mid = 4 (value 23), target 31 is larger—so discard the left half by updating low = mid + 1 = 5 (keeping high = 8). Now compute the next mid index, compare its value with 31, and show how low or high updates until 31 is found.'
  },
  codingTestCases: [
    { array: [3, 8, 12, 17, 23, 31, 38, 42, 56], target: 31, expected: 5 },
    { array: [2, 5, 9, 14, 18, 21, 27], target: 2, expected: 0 },
    { array: [2, 5, 9, 14, 18, 21, 27], target: 27, expected: 6 },
    { array: [1, 4, 7, 10, 13], target: 6, expected: -1 },
    { array: [], target: 9, expected: -1 },
    { array: [8], target: 8, expected: 0 }
  ]
};
