import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Play, Shield, XCircle } from 'lucide-react';
import { gsap, prefersReducedMotion } from '../utils/lenisGsap';
import { SANDBOX_TEST_CASES } from '../utils/constants';

const STARTER_CODE = `function binarySearch(arr, target) {
  let low = 0;
  let high = arr.length - 1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (arr[mid] === target) return mid;
    if (arr[mid] < target) {
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return -1;
}`;

const FORBIDDEN_SANDBOX_PATTERN =
  /\b(eval|Function|fetch|XMLHttpRequest|WebSocket|importScripts|indexedDB|caches|localStorage|sessionStorage|document|window|globalThis|process|require|postMessage)\b|import\s*\(/;

function runInIsolatedWorker(userCode, cases) {
  return new Promise((resolve) => {
    if (typeof userCode !== 'string' || userCode.length > 5000) {
      resolve({ error: 'Submission exceeds 5000-character sandbox limit.' });
      return;
    }
    if (FORBIDDEN_SANDBOX_PATTERN.test(userCode)) {
      resolve({ error: 'Blocked by sandbox security policy: restricted global or network API referenced.' });
      return;
    }

    const workerSource = `
      'use strict';
      ['fetch', 'XMLHttpRequest', 'WebSocket', 'importScripts', 'indexedDB', 'caches'].forEach(function(api) {
        try {
          Object.defineProperty(self, api, { value: undefined, configurable: false });
        } catch (e) {
          try { self[api] = undefined; } catch (e2) {}
        }
      });
      ${userCode}
      self.onmessage = function(e) {
        try {
          if (typeof binarySearch !== 'function') {
            self.postMessage({ error: 'Define function binarySearch(arr, target)' });
            return;
          }
          const results = e.data.cases.map(function(tc) {
            const actual = binarySearch(tc.array.slice(), tc.target);
            return {
              array: tc.array,
              target: tc.target,
              expected: tc.expected,
              actual: actual,
              passed: actual === tc.expected
            };
          });
          self.postMessage({ results: results });
        } catch (err) {
          self.postMessage({ error: err && err.message ? err.message : 'Execution error' });
        }
      };
    `;

    const blob = new Blob([workerSource], { type: 'application/javascript' });
    const url = URL.createObjectURL(blob);
    const worker = new Worker(url);

    const timer = setTimeout(() => {
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve({ error: 'Execution timed out after 250ms (infinite loop protection).' });
    }, 250);

    worker.onmessage = (ev) => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve(ev.data);
    };

    worker.onerror = (err) => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve({ error: err.message || 'Sandbox syntax or execution error.' });
    };

    worker.postMessage({ cases });
  });
}

export default function CodeSandbox() {
  const boxRef = useRef(null);
  const [code, setCode] = useState(STARTER_CODE);
  const [results, setResults] = useState(null);
  const [execError, setExecError] = useState(null);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion() || !results) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.sandbox-row',
        { x: -18, opacity: 0 },
        { x: 0, opacity: 1, duration: 0.35, stagger: 0.07, ease: 'power2.out' }
      );
    }, boxRef);
    return () => ctx.revert();
  }, [results]);

  const handleRun = async () => {
    setRunning(true);
    setExecError(null);
    const out = await runInIsolatedWorker(code, SANDBOX_TEST_CASES);
    if (out.error) {
      setExecError(out.error);
      setResults(null);
    } else {
      setResults(out.results);
    }
    setRunning(false);
  };

  return (
    <section
      ref={boxRef}
      id="code-sandbox"
      aria-labelledby="sandbox-heading"
      className="mx-auto max-w-6xl px-4 py-14 sm:px-6"
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono text-xs uppercase tracking-[0.22em] text-[#00F0FF]">
            Stretch Extension • Isolated Web Worker Sandbox
          </span>
          <h2 id="sandbox-heading" className="mt-1 font-display text-3xl font-bold text-[#F5F8FF]">
            Test Your Binary Search Implementation
          </h2>
          <p className="mt-2 flex items-center gap-2 text-xs text-[#9AA8C4]">
            <Shield className="h-4 w-4 text-[#00F0FF]" aria-hidden="true" />
            Runs inside a browser-isolated Web Worker (250ms watchdog, zero network/DOM/server access).
          </p>
        </div>

        <button
          type="button"
          onClick={handleRun}
          disabled={running}
          className="flex items-center gap-2 rounded-xl bg-[#00F0FF] px-5 py-2.5 text-sm font-bold text-[#080B10] transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#F5F8FF]"
        >
          <Play className="h-4 w-4" aria-hidden="true" />
          <span>{running ? 'Running...' : 'Run 6 Concept Card Tests'}</span>
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-[#0E141F] p-4">
          <label htmlFor="sandbox-editor" className="mb-2 block font-mono text-xs text-[#9AA8C4]">
            binarySearch.js
          </label>
          <textarea
            id="sandbox-editor"
            rows={15}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            spellCheck={false}
            className="w-full rounded-xl border border-white/10 bg-[#080B10] p-4 font-mono text-xs leading-relaxed text-[#F5F8FF] focus:border-[#00F0FF] focus:outline-none"
          />
          {execError && (
            <div role="alert" className="mt-3 rounded-lg border border-[#FFB000]/50 bg-[#FFB000]/10 p-3 font-mono text-xs text-[#FFB000]">
              {execError}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0E141F] p-4" aria-live="polite">
          <div className="mb-3 font-mono text-xs text-[#9AA8C4]">
            Concept Card Test Cases ({results ? `${results.filter((r) => r.passed).length}/6 passed` : '6 cases'})
          </div>
          <div className="space-y-2.5">
            {(results || SANDBOX_TEST_CASES).map((tc, idx) => (
              <div
                key={idx}
                className={`sandbox-row flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3 font-mono text-xs ${
                  results
                    ? tc.passed
                      ? 'border-[#00F0FF]/40 bg-[#00F0FF]/10 text-[#F5F8FF]'
                      : 'border-[#FFB000]/50 bg-[#FFB000]/10 text-[#FFB000]'
                    : 'border-white/10 bg-[#141C2B] text-[#9AA8C4]'
                }`}
              >
                <div className="truncate">
                  <div>arr: [{tc.array.join(', ')}]</div>
                  <div className="text-[11px] opacity-80">
                    target: {tc.target} • expected: {tc.expected}
                    {results ? ` • got: ${String(tc.actual)}` : ''}
                  </div>
                </div>
                {results &&
                  (tc.passed ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#00F0FF]" aria-label="Passed" />
                  ) : (
                    <XCircle className="h-4 w-4 shrink-0 text-[#FFB000]" aria-label="Failed" />
                  ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
