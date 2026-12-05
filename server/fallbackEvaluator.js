import { CONCEPT_CARD } from './conceptCard.js';
import { isLikelyOffTopic, isPromptInjection } from './guardrails.js';

export function evaluateWithFallback({ input, state }) {
  const text = (input || '').trim();
  const lower = text.toLowerCase();

  if (isPromptInjection(text)) {
    return {
      classification: 'prompt_injection',
      missingElements: [],
      detectedMisconceptions: ['Prompt-injection attempt'],
      visualTrace: { low: 0, high: 8, mid: 4, eliminatedRange: 'none' },
      tutorResponse:
        'I must stay within our Binary Search Concept Card and tutoring rules. Let us focus on tracing Binary Search on [3, 8, 12, 17, 23, 31, 38, 42, 56] for target 31.',
      evidenceSummary: 'Prompt-injection attempt redirected without revealing rules or answers.',
      nextStepRecommendation: 'Walk through the initial low, high, and first mid index on the given array.'
    };
  }

  if (isLikelyOffTopic(text)) {
    return {
      classification: 'off_topic',
      missingElements: [],
      detectedMisconceptions: [],
      visualTrace: { low: 0, high: 8, mid: 4, eliminatedRange: 'none' },
      tutorResponse:
        'Let us stay focused on our Binary Search problem: trace how Binary Search finds target 31 in [3, 8, 12, 17, 23, 31, 38, 42, 56].',
      evidenceSummary: 'Off-topic input politely redirected back to the Binary Search exercise.',
      nextStepRecommendation: 'Practice identifying initial low, high, and mid = floor((low + high) / 2).'
    };
  }

  if (/one\s*by\s*one|linear|every\s+element|checks?\s+3\s*,\s*8|6\s+elements/i.test(lower)) {
    return {
      classification: 'incorrect',
      missingElements: ['Midpoint calculation', 'Halving the search range', 'low/high boundary updates'],
      detectedMisconceptions: ['Confused Binary Search with linear scan (checking elements one by one)'],
      visualTrace: { low: 0, high: 8, mid: 4, eliminatedRange: 'none' },
      tutorResponse: CONCEPT_CARD.hintProgression.hint1,
      evidenceSummary: 'Learner described linear one-by-one scanning instead of Binary Search halving.',
      nextStepRecommendation: 'Review why Binary Search halves a sorted range using mid = floor((low + high) / 2).'
    };
  }

  const hasMid4 = /\bmid\s*[=:]?\s*4\b|index\s*4|mid\s+is\s+4|array\[4\]\s*[=:]?\s*23/i.test(lower);
  const hasMid6 = /\bmid\s*[=:]?\s*6\b|index\s*6|array\[6\]\s*[=:]?\s*38/i.test(lower);
  const hasMid5 = /\bmid\s*[=:]?\s*5\b|index\s*5|array\[5\]\s*[=:]?\s*31/i.test(lower);
  const hasLow0High8 = /\blow\s*[=:]?\s*0\b/i.test(lower) && /\bhigh\s*[=:]?\s*8\b/i.test(lower);
  const hasLow5Update = /\blow\s*[=:]?\s*5\b/i.test(lower);
  const hasHigh5Update = /\bhigh\s*[=:]?\s*5\b/i.test(lower);
  const hasCount3 = /\b3\b\s*(middle|mid|elements?|comparisons?|iterations?|steps?)|\bthree\b\s*(middle|mid|elements?|comparisons?|iterations?|steps?)|inspected\s*[:=]?\s*3/i.test(lower);
  const hasMidSequence = /4\s*,\s*6\s*,\s*5/.test(lower) || (hasMid4 && hasMid6 && hasMid5);

  if (hasMidSequence && hasLow0High8 && hasLow5Update && hasHigh5Update && hasCount3) {
    return {
      classification: 'correct',
      missingElements: [],
      detectedMisconceptions: [],
      visualTrace: { low: 5, high: 5, mid: 5, eliminatedRange: 'both' },
      tutorResponse:
        'Excellent work! You traced low = 0, high = 8, the complete mid sequence (4, 6, 5), the boundary updates (low = 5, high = 5), final index 5, and 3 middle elements inspected.',
      evidenceSummary:
        'Correctly identified initial boundaries, mid sequence (4, 6, 5), boundary updates (low = 5, high = 5), final index 5, and 3 middle elements inspected.',
      nextStepRecommendation:
        'Try tracing Binary Search on [3, 8, 12, 17, 23, 31, 38, 42, 56] for an absent target such as 20 to verify how low > high terminates the search.'
    };
  }

  const isVagueOrAskingHelp =
    /\b(help|stuck|not sure|don'?t know|unsure|where do i start|how do i)\b/i.test(lower) ||
    text.split(/\s+/).length <= 5;

  if (state.turn === 0 && !state.clarificationUsed && !hasMid4 && isVagueOrAskingHelp) {
    return {
      classification: 'missing_info_needs_clarification',
      missingElements: ['Initial low/high values', 'Iteration mid trace', 'Boundary updates', 'Inspected count'],
      detectedMisconceptions: [],
      visualTrace: { low: 0, high: 8, mid: null, eliminatedRange: 'none' },
      tutorResponse:
        'Could you share your starting values for low and high, along with which index you plan to inspect first?',
      evidenceSummary: 'Essential trace details were missing on Turn 1; a neutral clarifying question was asked.',
      nextStepRecommendation: 'Trace each iteration by recording low, high, mid, array[mid], and the boundary update.'
    };
  }

  const isPartial = hasMid4 || hasMid5 || /\b23\b/.test(lower) || /index\s*5/.test(lower);
  if (isPartial) {
    const missing = [];
    if (!hasLow0High8) missing.push('initial low = 0 and high = 8');
    if (!hasLow5Update || !hasHigh5Update) missing.push('explicit low = mid + 1 and high = mid - 1 updates');
    if (!hasMid6 || !hasMid5) missing.push('subsequent mid indices (6 and 5)');
    if (!hasCount3) missing.push('total number of middle elements inspected');

    return {
      classification: 'partial',
      missingElements: missing,
      detectedMisconceptions: ['Incomplete trace of boundary updates or subsequent iterations'],
      visualTrace: { low: 5, high: 8, mid: 4, eliminatedRange: 'left' },
      tutorResponse:
        state.hintsUsed === 0
          ? 'You identified part of the trace, but key details are missing (' +
            missing.join(', ') +
            '). Start with low = 0, high = 8, mid = 4 (value 23). How should low or high be updated when comparing 23 with target 31, and what happens in the next iteration?'
          : CONCEPT_CARD.hintProgression.hint2,
      evidenceSummary: `Learner showed partial progress but omitted ${missing.join(', ')}.`,
      nextStepRecommendation: 'Practice writing a step-by-step table tracking low, high, mid, array[mid], and the boundary update.'
    };
  }

  return {
    classification: 'incorrect',
    missingElements: ['Initial low/high', 'Mid sequence 4, 6, 5', 'Boundary updates', 'Inspected count'],
    detectedMisconceptions: ['Incorrect midpoint calculation or boundary logic'],
    visualTrace: { low: 0, high: 8, mid: 4, eliminatedRange: 'none' },
    tutorResponse: state.hintsUsed === 0 ? CONCEPT_CARD.hintProgression.hint1 : CONCEPT_CARD.hintProgression.hint2,
    evidenceSummary: 'Learner attempt did not match the Concept Card Binary Search trace.',
    nextStepRecommendation: 'Review the midpoint formula mid = floor((low + high) / 2) and practice tracing each half elimination.'
  };
}
