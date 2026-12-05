# Socratic AI — Bisect the doubt. Find the truth.

An AI-powered Interactive Socratic Tutor for **Binary Search**, built strictly around the supplied Concept Card and prescribed three-turn tutoring flow.

## Project Description (129 words)
Socratic AI ("Bisect the doubt. Find the truth.") is a Socratic AI Learning Companion for Binary Search built on a strict Concept Card and server-enforced state machine. Instead of giving answers away, a Generative AI tutor evaluates learner traces across a hard three-turn limit, issuing at most one neutral clarifying question and two progressive hints tailored to specific misconceptions like linear scanning or missing boundary updates. Every message—including off-topic, empty, and prompt-injection attempts—consumes a turn under deterministic server-side HMAC-signed guardrails while keeping API keys strictly server-side. At run completion, the app assigns an evidence-based understanding label (Demonstrated Understanding, Developing, or Getting Started) with a targeted next-step recommendation. Built with React, GSAP ScrollTrigger, Lenis, Vanta.js, and an isolated Web Worker coding sandbox, it blends tactile visual bisection with rigorous pedagogical control.

## Technology Stack
- **Frontend:** React 18, Vite, Tailwind CSS, Lenis, GSAP + ScrollTrigger, Vanta.js (`NET`) + Three.js
- **Backend / Proxy:** Node.js + Express (`server/app.js`) with Vercel serverless bridge (`api/index.js`)
- **Generative AI Integration:** Server-side Gemini API (`GEMINI_API_KEY`) or OpenAI-compatible API (`OPENAI_API_KEY`) with structured JSON evaluation and clearly labeled fallback on provider failure
- **Security:** API keys strictly in server `.env`, HMAC-SHA256 tamper-proof run tokens, prompt-injection & off-topic guardrails, isolated browser Web Worker sandbox for optional code testing
