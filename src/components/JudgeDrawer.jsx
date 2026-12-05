import React, { useEffect } from 'react';
import { ShieldCheck, X } from 'lucide-react';

export default function JudgeDrawer({ open, onClose, runState }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  const maxHints = runState?.clarificationUsed ? 1 : 2;

  const rows = [
    ['Run Status', runState?.status || 'active'],
    ['Learner Turns', `${runState?.turn ?? 0} / 3 (hard server limit)`],
    ['Progressive Hints', `${runState?.hintsUsed ?? 0} / ${maxHints}`],
    ['Clarifying Question', `${runState?.clarificationUsed ? 1 : 0} / 1 (Turn 1 only)`],
    ['Redirects (No-Hint)', `${runState?.redirectsCount ?? 0}`],
    ['Injection Attempts Blocked', `${runState?.injectionAttempts ?? 0}`],
    ['Outcome', runState?.outcome || 'in_progress'],
    ['Understanding Label', runState?.understandingLabel || 'pending'],
    ['AI Provider Mode', runState?.aiMode || 'generative_ai'],
    ['HMAC Token Enforcement', 'Active (Server-Verified)']
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="judge-drawer-title"
      className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm"
    >
      <div className="h-full w-full max-w-md overflow-y-auto border-l border-[#00F0FF]/30 bg-[#0E141F] p-6">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-2 text-[#00F0FF]">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            <h3 id="judge-drawer-title" className="font-display text-lg font-bold text-[#F5F8FF]">
              Judge Guardrail Inspector
            </h3>
          </div>
          <button
            type="button"
            autoFocus
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#9AA8C4] hover:bg-[#141C2B] hover:text-[#F5F8FF] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#00F0FF]"
            aria-label="Close Judge Guardrail Inspector"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-[#9AA8C4]">
          All limits are enforced deterministically on the server via HMAC-signed run state—never
          relying on the AI prompt alone.
        </p>

        <div className="mt-5 space-y-2.5">
          {rows.map(([k, v]) => (
            <div
              key={k}
              className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#080B10] px-3.5 py-2.5 font-mono text-xs"
            >
              <span className="text-[#9AA8C4]">{k}</span>
              <span className="font-semibold text-[#00F0FF]">{v}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
