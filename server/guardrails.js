import crypto from 'node:crypto';

const DEFAULT_DEV_SECRET = 'binary-search-companion-dev-secret-key';

function getSecret() {
  return process.env.STATE_SECRET || DEFAULT_DEV_SECRET;
}

export function signStateToken(state) {
  const payload = Buffer.from(JSON.stringify(state), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getSecret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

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
    return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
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
