import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Play, Shield, XCircle } from 'lucide-react';
import { gsap, prefersReducedMotion } from '../utils/lenisGsap';

const TEST_CASES = [
  { array: [3, 8, 12, 17, 23, 31, 38, 42, 56], target: 31, expected: 5 },
  { array: [2, 5, 9, 14, 18, 21, 27], target: 2, expected: 0 },
  { array: [2, 5, 9, 14, 18, 21, 27], target: 27, expected: 6 },
  { array: [1, 4, 7, 10, 13], target: 6, expected: -1 },
  { array: [], target: 9, expected: -1 },
  { array: [8], target: 8, expected: 0 }
];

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

function runInIsolatedWorker(userCode, cases) {
  return new Promise((resolve) => {
    const workerSource = `
      self.fetch = undefined;
      self.XMLHttpRequest = undefined;
      self.WebSocket = undefined;
      self.importScripts = undefined;
      self.onmessage = function(e) {
        try {
          const fn = new Function(e.data.code + '; return typeof binarySearch === "function" ? binarySearch : null;')();
          if (!fn) {
            self.postMessage({ error: 'Define function binarySearch(arr, target)' });
            return;
          }
          const results = e.data.cases.map((tc) => {
            const actual = fn([...tc.array], tc.target);
            return { ...tc, actual, passed: actual === tc.expected };
          });
          self.postMessage({ results });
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
      resolve({ error: err.message || 'Sandbox execution failed.' });
    };

    worker.postMessage({ code: userCode, cases });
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
    const out = await runInIsolatedWorker(code, TEST_CASES);
    if (out.error) {
      setExecError(out.error);
      setResults(null);
    } else {
      setResults(out.results);
    }
    setRunning(false);
  };

  return (
    <section ref={boxRef} id="code-sandbox" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono text-xs uppercase tracking-[0.22em] text-[#00F0FF]">
            Stretch Extension • Isolated Web Worker Sandbox
          </span>
          <h2 className="mt-1 font-display text-3xl font-bold text-[#F5F8FF]">
            Test Your Binary Search Implementation
          </h2>
          <p className="mt-2 flex items-center gap-2 text-xs text-[#9AA8C4]">
            <Shield className="h-4 w-4 text-[#00F0FF]" />
            Runs inside a browser-isolated Web Worker (250ms watchdog, zero network/DOM/server access).
          </p>
        </div>

        <button
          type="button"
          onClick={handleRun}
          disabled={running}
          className="flex items-center gap-2 rounded-xl bg-[#00F0FF] px-5 py-2.5 text-sm font-bold text-[#080B10] transition hover:brightness-110"
        >
          <Play className="h-4 w-4" />
          <span>{running ? 'Running...' : 'Run 6 Concept Card Tests'}</span>
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-[#0E141F] p-4">
          <div className="mb-2 font-mono text-xs text-[#9AA8C4]">binarySearch.js</div>
          <textarea
            rows={15}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            spellCheck={false}
            className="w-full rounded-xl border border-white/10 bg-[#080B10] p-4 font-mono text-xs leading-relaxed text-[#F5F8FF] focus:border-[#00F0FF] focus:outline-none"
          />
          {execError && (
            <div className="mt-3 rounded-lg border border-[#FFB000]/50 bg-[#FFB000]/10 p-3 font-mono text-xs text-[#FFB000]">
              {execError}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0E141F] p-4">
          <div className="mb-3 font-mono text-xs text-[#9AA8C4]">
            Concept Card Test Cases ({results ? `${results.filter((r) => r.passed).length}/6 passed` : '6 cases'})
          </div>
          <div className="space-y-2.5">
            {(results || TEST_CASES).map((tc, idx) => (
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
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#00F0FF]" />
                  ) : (
                    <XCircle className="h-4 w-4 shrink-0 text-[#FFB000]" />
                  ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
