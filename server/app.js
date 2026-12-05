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

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

app.use(cors());
app.use(express.json({ limit: '16kb' }));

app.get('/api/health', (_req, res) => {
  const aiConfigured = Boolean(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY);
  res.json({
    ok: true,
    aiConfigured,
    provider: process.env.GEMINI_API_KEY
      ? `Gemini (${process.env.GEMINI_MODEL || 'gemini-3.8-flash'})`
      : process.env.OPENAI_API_KEY
        ? `OpenAI-Compatible (${process.env.OPENAI_MODEL || 'gpt-4o-mini'})`
        : 'Fallback-Only (No API Key Configured)'
  });
});

app.get('/api/concept-card', (_req, res) => {
  res.json(CONCEPT_CARD);
});

app.post('/api/run/start', (_req, res) => {
  const { state, stateToken } = startNewRun();
  res.json({ state, stateToken });
});

app.post('/api/run/turn', async (req, res) => {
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
  } catch {
    return res.status(500).json({ error: 'Unexpected tutoring engine error.' });
  }
});

if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

export default app;
