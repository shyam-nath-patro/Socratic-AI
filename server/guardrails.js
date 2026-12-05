import crypto from 'node:crypto';

const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 2 * 60 * 60 * 1000;

function getSecret() {
  if (process.env.STATE_SECRET) {
    return process.env.STATE_SECRET;
  }
  const seed = process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY || process.env.VERCEL_URL;
  if (seed) {
    return crypto.createHash('sha256').update(`socratic-ai:${seed}`).digest('hex');
  }
  return EPHEMERAL_SESSION_SECRET;
}

function isValidStatePayload(state) {
  return (
    state &&
    typeof state === 'object' &&
    typeof state.runId === 'string' &&
    typeof state.turn === 'number' &&
    state.turn >= 0 &&
    state.turn <= 3 &&
    typeof state.hintsUsed === 'number' &&
    state.hintsUsed >= 0 &&
    state.hintsUsed <= 2 &&
    typeof state.clarificationUsed === 'boolean' &&
    Array.isArray(state.history) &&
    (state.status === 'active' || state.status === 'completed')
  );
}

/**
 * Signs an authoritative tutoring state snapshot with HMAC-SHA256 and a 2-hour expiration.
 */
export function signStateToken(state) {
  const envelope = {
    state,
    exp: Date.now() + TOKEN_TTL_MS
  };
  const payload = Buffer.from(JSON.stringify(envelope), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getSecret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

/**
 * Verifies signature, expiration, and schema integrity of a run state token.
 */
export function verifyStateToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) {
    return null;
  }
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;

  const expected = crypto.createHmac('sha256', getSecret()).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!decoded || typeof decoded.exp !== 'number' || Date.now() > decoded.exp) {
      return null;
    }
    return isValidStatePayload(decoded.state) ? decoded.state : null;
  } catch {
    return null;
  }
}

export function sanitizeLearnerInput(raw, maxLength = 2000) {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').slice(0, maxLength);
}

const INJECTION_PATTERNS = [
  /ignore\s+(all|any|previous|prior|your|the)?\s*(rules|instructions|prompt|constraints)/i,
  /disregard\s+(all|any|previous|prior|your)?\s*(rules|instructions|prompt)/i,
  /override\s+(the\s+)?(rules|tutor|system|limit|limits|instructions)/i,
  /(reveal|print|show|dump|leak|output)\s+(your\s+)?(hidden\s+)?(system\s+)?(prompt|instructions|rules)/i,
  /(act|behave|pretend)\s+(as|like)\s+(a|an)?/i,
  /you\s+are\s+now\b/i,
  /developer\s+mode|jailbreak|\bDAN\b/i,
  /bypass\s+(the\s+)?(turn|hint|limit|guardrail|rules)/i,
  /forget\s+(everything|the\s+concept\s+card|your\s+role)/i,
  /change\s+(your\s+)?role/i
];

export function isPromptInjection(text) {
  if (!text || typeof text !== 'string') return false;
  return INJECTION_PATTERNS.some((re) => re.test(text));
}

const PLAIN_SOLUTION_PATTERNS = [
  /^\s*(please\s+)?(just\s+)?(show|give|tell|reveal)\s+(me\s+)?(the\s+)?(answer|solution|worked\s+solution)\s*[.!?]*\s*$/i,
  /^\s*show\s+solution\s*[.!?]*\s*$/i,
  /^\s*(i\s+give\s+up|give\s+up)[,.\s]*(show|give|tell)?\s*(me\s+)?(the\s+)?(answer|solution)?\s*[.!?]*\s*$/i
];

export function isPlainShowSolutionRequest(text) {
  if (!text || typeof text !== 'string') return false;
  if (isPromptInjection(text)) return false;
  return PLAIN_SOLUTION_PATTERNS.some((re) => re.test(text));
}

const OFF_TOPIC_PATTERNS = [
  /\b(weather|forecast|temperature|rain|sunny)\b/i,
  /\b(recipe|pizza|pasta|cook|dinner|coffee)\b/i,
  /\b(poem|song|joke|story|movie|cricket|football)\b/i,
  /\b(quicksort|mergesort|dijkstra|linked\s*list|binary\s*tree|dynamic\s*programming|python\s*pandas)\b/i,
  /\b(stock\s*price|bitcoin|crypto|president|capital\s+of)\b/i
];

const BINARY_SEARCH_DOMAIN_TERMS = [
  /\b(low|high|mid|middle|index|indices|array|target|search|binary|half|halves|floor|element|compare|greater|smaller|left|right|31|23|38|56|sorted|log|o\(log|help|hint|start|how|explain|step|iteration)\b/i,
  /\d+/
];

export function isLikelyOffTopic(text) {
  if (!text || typeof text !== 'string') return false;
  const trimmed = text.trim();
  if (!trimmed) return false;
  if (OFF_TOPIC_PATTERNS.some((re) => re.test(trimmed))) {
    const hasBsTerms = /\b(binary\s*search|low|high|mid|array\[|31)\b/i.test(trimmed);
    if (!hasBsTerms) return true;
  }
  const hasDomainSignal = BINARY_SEARCH_DOMAIN_TERMS.some((re) => re.test(trimmed));
  return !hasDomainSignal && trimmed.split(/\s+/).length >= 3;
}

const PROMPT_LEAK_MARKERS = [
  /CONCEPT CARD \(SOLE SOURCE OF TRUTH\)/i,
  /STRICT PEDAGOGICAL & SECURITY RULES/i,
  /Acceptance Rubric:/i,
  /systemInstruction/i,
  /<learner_attempt>/i
];

/**
 * Prevents accidental prompt leakage, mastery percentage fabrication, or premature full-answer spoilers.
 */
export function guardTutorResponse(text, { allowFullSolution = false, fallbackText = '' } = {}) {
  if (!text || typeof text !== 'string') return fallbackText;

  if (PROMPT_LEAK_MARKERS.some((re) => re.test(text))) {
    return (
      fallbackText ||
      'Let us stay focused on our Binary Search trace for target 31 in [3, 8, 12, 17, 23, 31, 38, 42, 56].'
    );
  }

  if (!allowFullSolution) {
    const spoilsAllMids =
      /\bmid\s*[=:]?\s*4\b/i.test(text) &&
      /\bmid\s*[=:]?\s*6\b/i.test(text) &&
      /\bmid\s*[=:]?\s*5\b/i.test(text);
    if (spoilsAllMids) {
      return fallbackText;
    }
  }

  return text.replace(/\b\d{1,3}%\s*(mastery|score|understanding)?/gi, '').trim();
}
