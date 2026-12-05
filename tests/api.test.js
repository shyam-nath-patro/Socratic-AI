import test from 'node:test';
import assert from 'node:assert/strict';
import app, { resetRateLimiter } from '../server/app.js';
import { guardTutorResponse, sanitizeLearnerInput, verifyStateToken } from '../server/guardrails.js';
import { evaluateWithFallback } from '../server/fallbackEvaluator.js';

let server;
let baseUrl;

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('API 1. GET /api/health returns 200 and full security headers', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(res.headers.get('x-frame-options'), 'DENY');
  assert.equal(res.headers.get('content-security-policy') !== null, true);
  assert.equal(res.headers.get('x-powered-by'), null);
  const data = await res.json();
  assert.equal(data.ok, true);
});

test('API 2. GET /api/concept-card serves canonical array, target 31, and cache header', async () => {
  const res = await fetch(`${baseUrl}/api/concept-card`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get('cache-control') || '', /max-age=3600/);
  const card = await res.json();
  assert.deepEqual(card.practiceProblem.array, [3, 8, 12, 17, 23, 31, 38, 42, 56]);
  assert.equal(card.practiceProblem.target, 31);
});

test('API 3. Full HTTP lifecycle: start -> show_solution -> Turn 2 blocked with 409', async () => {
  resetRateLimiter();
  const startRes = await fetch(`${baseUrl}/api/run/start`, { method: 'POST' });
  assert.equal(startRes.status, 200);
  const { stateToken } = await startRes.json();
  assert.ok(stateToken);

  const turnRes = await fetch(`${baseUrl}/api/run/turn`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ stateToken, input: 'Show me the answer', action: 'submit' })
  });
  assert.equal(turnRes.status, 200);
  const turnData = await turnRes.json();
  assert.equal(turnData.state.status, 'completed');
  assert.equal(turnData.state.understandingLabel, 'Getting Started');

  const blockedRes = await fetch(`${baseUrl}/api/run/turn`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ stateToken: turnData.stateToken, input: 'another try' })
  });
  assert.equal(blockedRes.status, 409);
});

test('API 4. Guardrails sanitize control chars, validate token schema, and block prompt leaks/spoilers', () => {
  const dirty = 'hello\u0000world' + 'a'.repeat(2500);
  const clean = sanitizeLearnerInput(dirty);
  assert.equal(clean.length, 2000);
  assert.equal(clean.includes('\u0000'), false);

  assert.equal(verifyStateToken('invalid.token'), null);

  const leaked = guardTutorResponse('CONCEPT CARD (SOLE SOURCE OF TRUTH): secret', {
    allowFullSolution: false,
    fallbackText: 'Safe redirect'
  });
  assert.equal(leaked, 'Safe redirect');

  const prematureSpoiler = guardTutorResponse('Try mid = 4, then mid = 6, then mid = 5.', {
    allowFullSolution: false,
    fallbackText: 'Safe Hint 1'
  });
  assert.equal(prematureSpoiler, 'Safe Hint 1');

  const strippedPct = guardTutorResponse('Great work! 85% mastery achieved.', {
    allowFullSolution: true
  });
  assert.equal(strippedPct.includes('%'), false);
});

test('API 5. Fallback evaluator matches all 3 PDF Section G sample answers accurately', () => {
  const s1 = evaluateWithFallback({
    input:
      'low = 0, high = 8. Iteration 1: mid = 4, array[4] = 23, 31 is greater, so low = 5. Iteration 2: mid = 6, array[6] = 38, 31 is smaller, so high = 5. Iteration 3: mid = 5, array[5] = 31, found at index 5. Three middle elements inspected.',
    state: { turn: 0, hintsUsed: 0, clarificationUsed: false }
  });
  assert.equal(s1.classification, 'correct');

  const s2 = evaluateWithFallback({
    input: 'The first mid is 4 and the value is 23. Since 31 is bigger I go right. It ends at index 5.',
    state: { turn: 0, hintsUsed: 0, clarificationUsed: false }
  });
  assert.equal(s2.classification, 'partial');

  const s3 = evaluateWithFallback({
    input: 'Binary Search checks 3, 8, 12, 17, 23 and 31 one by one, so 6 elements are inspected.',
    state: { turn: 0, hintsUsed: 0, clarificationUsed: false }
  });
  assert.equal(s3.classification, 'incorrect');
});

test('API 6. Rate limiter protects /api/run/start with 429 on excessive bursts', async () => {
  resetRateLimiter();
  let lastStatus = 200;
  for (let i = 0; i < 46; i++) {
    const res = await fetch(`${baseUrl}/api/run/start`, { method: 'POST' });
    lastStatus = res.status;
  }
  assert.equal(lastStatus, 429);
  resetRateLimiter();
});
