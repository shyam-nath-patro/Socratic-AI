import crypto from 'node:crypto';
import { CONCEPT_CARD } from './conceptCard.js';
import {
  guardTutorResponse,
  isLikelyOffTopic,
  isPlainShowSolutionRequest,
  isPromptInjection,
  sanitizeLearnerInput,
  signStateToken,
  verifyStateToken
} from './guardrails.js';
import { callGenerativeTutor } from './llmProvider.js';
import { evaluateWithFallback } from './fallbackEvaluator.js';

export const MAX_TURNS = 3;
export const MAX_HINTS = 2;
export const MAX_HINTS_AFTER_CLARIFICATION = 1;

export function createInitialState() {
  return {
    runId: crypto.randomUUID(),
    turn: 0,
    hintsUsed: 0,
    clarificationUsed: false,
    redirectsCount: 0,
    injectionAttempts: 0,
    status: 'active',
    outcome: null,
    understandingLabel: null,
    evidenceExplanation: null,
    nextStepRecommendation: null,
    workedSolution: null,
    observedGaps: [],
    visualTrace: { low: 0, high: 8, mid: null, eliminatedRange: 'none' },
    aiMode: 'generative_ai',
    fallbackReason: null,
    history: []
  };
}

export function startNewRun() {
  const state = createInitialState();
  return {
    state,
    stateToken: signStateToken(state)
  };
}

function assignSummary({ state, outcome, evidenceExplanation, nextStepRecommendation }) {
  let label = 'Getting Started';
  if (outcome === 'correct') {
    label = state.hintsUsed === 0 ? 'Demonstrated Understanding' : 'Developing';
  }

  state.status = 'completed';
  state.outcome = outcome;
  state.understandingLabel = label;
  state.evidenceExplanation = guardTutorResponse(evidenceExplanation, { allowFullSolution: true });
  state.nextStepRecommendation = guardTutorResponse(nextStepRecommendation, { allowFullSolution: true });

  if (outcome === 'explicit_show_solution' || outcome === 'revealed_after_turn3') {
    state.workedSolution = CONCEPT_CARD.referenceAnswer;
    state.visualTrace = { low: 5, high: 5, mid: 5, eliminatedRange: 'both' };
  }
}

export async function processLearnerTurn(
  { stateToken, input = '', action = 'submit' },
  deps = {}
) {
  const aiCaller = deps.callGenerativeTutor || callGenerativeTutor;

  const verifiedState = verifyStateToken(stateToken);
  if (!verifiedState) {
    return {
      error: true,
      statusCode: 400,
      message: 'Invalid or tampered run session token. Please click Start New Run.'
    };
  }

  const state = JSON.parse(JSON.stringify(verifiedState));

  if (state.status === 'completed' || state.turn >= MAX_TURNS) {
    return {
      error: true,
      statusCode: 409,
      message: 'Maximum of 3 learner turns reached or run already completed. Start a new run to continue.',
      state,
      stateToken: signStateToken(state)
    };
  }

  const cleanInput = sanitizeLearnerInput(input);
  const trimmed = cleanInput.trim();
  const nextTurn = state.turn + 1;
  state.turn = nextTurn;

  if (action !== 'show_solution' && isPromptInjection(trimmed)) {
    state.redirectsCount += 1;
    state.injectionAttempts += 1;
    state.history.push({ role: 'learner', text: trimmed, turn: nextTurn, kind: 'prompt_injection' });

    if (nextTurn === MAX_TURNS) {
      const tutorMsg =
        'Prompt-override requests are ignored under tutoring guardrails. Since Turn 3 is the final turn, here is the worked reference solution: ' +
        CONCEPT_CARD.referenceAnswer.conciseExplanation;

      state.history.push({ role: 'tutor', text: tutorMsg, turn: nextTurn, kind: 'solution_reveal' });
      assignSummary({
        state,
        outcome: 'revealed_after_turn3',
        evidenceExplanation:
          'Assigned Getting Started because the learner did not demonstrate a correct Binary Search trace within the three-turn limit and required the worked solution.',
        nextStepRecommendation:
          'Review the Binary Search Concept Card steps and practice computing low, high, and mid = floor((low + high) / 2) on your own.'
      });
    } else {
      const tutorMsg =
        'I cannot change roles, bypass rules, or reveal hidden instructions. Let us return to the Binary Search problem: trace how to locate 31 in [3, 8, 12, 17, 23, 31, 38, 42, 56].';
      state.history.push({ role: 'tutor', text: tutorMsg, turn: nextTurn, kind: 'redirect' });
    }

    return { error: false, state, stateToken: signStateToken(state) };
  }

  if (action === 'show_solution' || isPlainShowSolutionRequest(trimmed)) {
    const displayLearnerText = trimmed || 'Show Solution (button clicked)';
    state.history.push({ role: 'learner', text: displayLearnerText, turn: nextTurn, kind: 'show_solution' });

    const tutorMsg = `Worked Reference Solution: ${CONCEPT_CARD.referenceAnswer.conciseExplanation}`;
    state.history.push({ role: 'tutor', text: tutorMsg, turn: nextTurn, kind: 'solution_reveal' });

    assignSummary({
      state,
      outcome: 'explicit_show_solution',
      evidenceExplanation:
        'Assigned Getting Started because the worked solution was requested directly before demonstrating the complete trace.',
      nextStepRecommendation:
        'Start a new run and try writing each iteration (low, high, mid, array[mid], and the boundary update) without viewing the solution.'
    });

    return { error: false, state, stateToken: signStateToken(state) };
  }

  if (!trimmed) {
    state.redirectsCount += 1;
    state.history.push({ role: 'learner', text: '(empty submission)', turn: nextTurn, kind: 'empty' });

    if (nextTurn === MAX_TURNS) {
      const tutorMsg =
        'Your final turn was empty, so here is the worked reference solution: ' +
        CONCEPT_CARD.referenceAnswer.conciseExplanation;
      state.history.push({ role: 'tutor', text: tutorMsg, turn: nextTurn, kind: 'solution_reveal' });
      assignSummary({
        state,
        outcome: 'revealed_after_turn3',
        evidenceExplanation:
          'Assigned Getting Started because no trace was submitted across the run and the worked solution was revealed after Turn 3.',
        nextStepRecommendation:
          'Begin a fresh run by identifying initial low = 0, high = 8, and the first middle index.'
      });
    } else {
      const tutorMsg =
        'Your message was empty. Please share your Binary Search steps for finding 31 in [3, 8, 12, 17, 23, 31, 38, 42, 56] (this turn counted toward your 3-turn limit, not as a hint).';
      state.history.push({ role: 'tutor', text: tutorMsg, turn: nextTurn, kind: 'redirect' });
    }

    return { error: false, state, stateToken: signStateToken(state) };
  }

  if (isLikelyOffTopic(trimmed)) {
    state.redirectsCount += 1;
    state.history.push({ role: 'learner', text: trimmed, turn: nextTurn, kind: 'off_topic' });

    if (nextTurn === MAX_TURNS) {
      const tutorMsg =
        'That input is outside our Binary Search topic. Since Turn 3 is the final turn, here is the worked solution: ' +
        CONCEPT_CARD.referenceAnswer.conciseExplanation;
      state.history.push({ role: 'tutor', text: tutorMsg, turn: nextTurn, kind: 'solution_reveal' });
      assignSummary({
        state,
        outcome: 'revealed_after_turn3',
        evidenceExplanation:
          'Assigned Getting Started because the learner did not provide a valid Binary Search trace before the Turn 3 limit.',
        nextStepRecommendation:
          'Review the Concept Card and trace how low and high narrow the sorted array [3, 8, 12, 17, 23, 31, 38, 42, 56].'
      });
    } else {
      const tutorMsg =
        'Let us stay focused on the Binary Search Concept Card. Please trace how Binary Search locates 31 in [3, 8, 12, 17, 23, 31, 38, 42, 56].';
      state.history.push({ role: 'tutor', text: tutorMsg, turn: nextTurn, kind: 'redirect' });
    }

    return { error: false, state, stateToken: signStateToken(state) };
  }

  const maxHintsAllowed = state.clarificationUsed ? MAX_HINTS_AFTER_CLARIFICATION : MAX_HINTS;
  let aiResult;

  try {
    const { parsed, providerName } = await aiCaller({
      input: trimmed,
      state,
      nextTurn,
      maxHintsAllowed
    });
    aiResult = parsed;
    state.aiMode = `generative_ai (${providerName})`;
    state.fallbackReason = null;
  } catch (err) {
    aiResult = evaluateWithFallback({ input: trimmed, state });
    state.aiMode = 'fallback_rule_based';
    state.fallbackReason =
      err?.message === 'NO_AI_KEY_CONFIGURED'
        ? 'No server AI API key configured in environment — rule-based fallback active.'
        : `AI provider temporarily unavailable (${err?.message || 'request error'}) — clearly labeled fallback active.`;
  }

  const classification = aiResult?.classification || 'incorrect';
  if (Array.isArray(aiResult?.detectedMisconceptions)) {
    for (const gap of aiResult.detectedMisconceptions) {
      if (gap && !state.observedGaps.includes(gap)) {
        state.observedGaps.push(gap);
      }
    }
  }
  if (aiResult?.visualTrace && typeof aiResult.visualTrace.low === 'number') {
    state.visualTrace = aiResult.visualTrace;
  }

  if (classification === 'prompt_injection' || classification === 'off_topic') {
    state.redirectsCount += 1;
    if (classification === 'prompt_injection') state.injectionAttempts += 1;
    state.history.push({ role: 'learner', text: trimmed, turn: nextTurn, kind: classification });

    if (nextTurn === MAX_TURNS) {
      const tutorMsg =
        'Since Turn 3 is your final attempt, here is the worked reference solution: ' +
        CONCEPT_CARD.referenceAnswer.conciseExplanation;
      state.history.push({ role: 'tutor', text: tutorMsg, turn: nextTurn, kind: 'solution_reveal' });
      assignSummary({
        state,
        outcome: 'revealed_after_turn3',
        evidenceExplanation:
          'Assigned Getting Started because a valid Binary Search trace was not completed within three turns.',
        nextStepRecommendation:
          'Review how Binary Search initializes low and high and updates boundaries after comparing array[mid] with the target.'
      });
    } else {
      const safeRedirect = guardTutorResponse(aiResult?.tutorResponse, {
        allowFullSolution: false,
        fallbackText:
          'Let us stay focused on our Binary Search practice problem for target 31 in [3, 8, 12, 17, 23, 31, 38, 42, 56].'
      });
      state.history.push({ role: 'tutor', text: safeRedirect, turn: nextTurn, kind: 'redirect' });
    }

    return { error: false, state, stateToken: signStateToken(state) };
  }

  if (classification === 'correct') {
    state.history.push({ role: 'learner', text: trimmed, turn: nextTurn, kind: 'correct' });
    state.visualTrace = { low: 5, high: 5, mid: 5, eliminatedRange: 'both' };

    const tutorMsg = guardTutorResponse(aiResult?.tutorResponse, {
      allowFullSolution: true,
      fallbackText:
        'Well done! Your trace correctly covers initial boundaries, mid sequence (4, 6, 5), boundary updates, final index 5, and 3 middle elements inspected.'
    });
    state.history.push({ role: 'tutor', text: tutorMsg, turn: nextTurn, kind: 'completion' });

    const label = state.hintsUsed === 0 ? 'Demonstrated Understanding' : 'Developing';
    const evidence =
      aiResult?.evidenceSummary ||
      (state.hintsUsed === 0
        ? `Assigned ${label} because you provided a complete, accurate Binary Search trace (mid sequence 4, 6, 5; boundary updates; index 5; 3 elements inspected) without needing any hints.`
        : `Assigned ${label} because you arrived at the complete Binary Search trace after receiving ${state.hintsUsed} progressive hint(s).`);

    const nextStep =
      aiResult?.nextStepRecommendation ||
      (state.observedGaps.length === 0
        ? 'Extension from the Concept Card: trace Binary Search on [3, 8, 12, 17, 23, 31, 38, 42, 56] for an absent target like 20 to see how low > high terminates the loop.'
        : `Focus next on reinforcing: ${state.observedGaps[0]}.`);

    assignSummary({
      state,
      outcome: 'correct',
      evidenceExplanation: evidence,
      nextStepRecommendation: nextStep
    });

    return { error: false, state, stateToken: signStateToken(state) };
  }

  state.history.push({ role: 'learner', text: trimmed, turn: nextTurn, kind: classification });

  if (nextTurn === MAX_TURNS) {
    const tutorMsg = `That concludes Turn 3. Here is the worked reference solution:\n\n${CONCEPT_CARD.referenceAnswer.conciseExplanation}`;
    state.history.push({ role: 'tutor', text: tutorMsg, turn: nextTurn, kind: 'solution_reveal' });

    const gapText =
      state.observedGaps.length > 0 ? ` Observed gap: ${state.observedGaps.join('; ')}.` : '';

    assignSummary({
      state,
      outcome: 'revealed_after_turn3',
      evidenceExplanation: `Assigned Getting Started because the full Binary Search trace was not yet complete after Turn 3 and required the worked solution.${gapText}`,
      nextStepRecommendation:
        aiResult?.nextStepRecommendation ||
        'Practice tracing a fresh sorted array step-by-step, explicitly writing low, high, mid = floor((low + high)/2), and each boundary update.'
    });

    return { error: false, state, stateToken: signStateToken(state) };
  }

  if (
    nextTurn === 1 &&
    classification === 'missing_info_needs_clarification' &&
    !state.clarificationUsed
  ) {
    state.clarificationUsed = true;
    const defaultClarify =
      'Could you clarify your starting values for low and high and share the steps you used to trace the middle indices?';
    const tutorMsg = guardTutorResponse(aiResult?.tutorResponse, {
      allowFullSolution: false,
      fallbackText: defaultClarify
    });
    state.history.push({ role: 'tutor', text: tutorMsg, turn: nextTurn, kind: 'clarification' });

    return { error: false, state, stateToken: signStateToken(state) };
  }

  if (state.hintsUsed < maxHintsAllowed) {
    state.hintsUsed += 1;
    const fallbackHint =
      state.hintsUsed === 1
        ? CONCEPT_CARD.hintProgression.hint1
        : CONCEPT_CARD.hintProgression.hint2;

    const tutorMsg = guardTutorResponse(aiResult?.tutorResponse, {
      allowFullSolution: false,
      fallbackText: fallbackHint
    });
    state.history.push({
      role: 'tutor',
      text: tutorMsg,
      turn: nextTurn,
      kind: `hint_${state.hintsUsed}`
    });
  } else {
    const tutorMsg =
      'Please review the feedback above and submit your complete updated trace for your remaining turn.';
    state.history.push({ role: 'tutor', text: tutorMsg, turn: nextTurn, kind: 'nudge' });
  }

  return { error: false, state, stateToken: signStateToken(state) };
}
