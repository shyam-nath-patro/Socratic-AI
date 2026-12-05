import 'dotenv/config';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { CONCEPT_CARD } from './conceptCard.js';
import { processLearnerTurn, startNewRun } from './tutorEngine.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.resolve(__dirname, '..', 'dist');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = Number(process.env.RATE_LIMIT_MAX || 45);
const ipBuckets = new Map();

export function resetRateLimiter() {
  ipBuckets.clear();
}

function rateLimitApi(req, res, next) {
  const now = Date.now();
  if (ipBuckets.size > 1000) {
    ipBuckets.clear();
  }
  const key = req.ip || 'unknown';
  const entry = ipBuckets.get(key);
  if (!entry || now > entry.resetAt) {
    ipBuckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return next();
  }
  entry.count += 1;
  if (entry.count > RATE_MAX_REQUESTS) {
    return res.status(429).json({ error: 'Too many requests. Please pause briefly and try again.' });
  }
  return next();
}

function isAllowedOrigin(origin) {
  if (!origin) return true;
  if (process.env.ALLOWED_ORIGIN && origin === process.env.ALLOWED_ORIGIN) return true;
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) return true;
  if (/^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin)) return true;
  return false;
}

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline' blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; worker-src 'self' blob:; img-src 'self' data:; connect-src 'self';"
  );
  next();
});

app.use(
  cors({
    origin(origin, callback) {
      callback(null, isAllowedOrigin(origin));
    }
  })
);
app.use(express.json({ limit: '16kb' }));

app.get('/api/health', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const aiConfigured = Boolean(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY);
  res.json({
    ok: true,
    aiConfigured,
    provider: process.env.GEMINI_API_KEY
      ? `Gemini (${process.env.GEMINI_MODEL || 'gemini-2.5-flash-lite'})`
      : process.env.OPENAI_API_KEY
        ? `OpenAI-Compatible (${process.env.OPENAI_MODEL || 'gpt-4o-mini'})`
        : 'Fallback-Only (No API Key Configured)'
  });
});

app.get('/api/concept-card', (_req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.json(CONCEPT_CARD);
});

app.post('/api/run/start', rateLimitApi, (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const { state, stateToken } = startNewRun();
  res.json({ state, stateToken });
});

app.post('/api/run/turn', rateLimitApi, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (!req.body || typeof req.body !== 'object') {
      return res.status(400).json({ error: 'Invalid JSON request body.' });
    }
    const { stateToken, input, action } = req.body;
    const safeAction = action === 'show_solution' ? 'show_solution' : 'submit';

    const result = await processLearnerTurn({
      stateToken,
      input: typeof input === 'string' ? input : '',
      action: safeAction
    });

    if (result.error) {
      return res.status(result.statusCode || 400).json({
        error: result.message,
        state: result.state,
        stateToken: result.stateToken
      });
    }
    return res.json({ state: result.state, stateToken: result.stateToken });
  } catch (err) {
    console.error('Tutor turn error:', err?.message || err);
    return res.status(500).json({ error: 'Unexpected tutoring engine error.' });
  }
});

if (fs.existsSync(distDir)) {
  app.use(express.static(distDir, { maxAge: '1d' }));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

export default app;
