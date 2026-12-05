import React, { useEffect } from 'react';
import { BookOpen, X } from 'lucide-react';

export default function ConceptModal({ open, onClose }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="concept-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
    >
      <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#00F0FF]/35 bg-[#0E141F] p-6">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-2 text-[#00F0FF]">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
            <h3 id="concept-modal-title" className="font-display text-lg font-bold text-[#F5F8FF]">
              Concept Card — Binary Search
            </h3>
          </div>
          <button
            type="button"
            autoFocus
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#9AA8C4] hover:bg-[#141C2B] hover:text-[#F5F8FF] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#00F0FF]"
            aria-label="Close Concept Card modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-sm text-[#9AA8C4]">
          <div>
            <h4 className="font-mono text-xs uppercase tracking-wider text-[#00F0FF]">
              How It Works (Ascending Sorted Array)
            </h4>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-[#F5F8FF]">
              <li>Initialise <code>low = 0</code> and <code>high = n - 1</code>.</li>
              <li>Calculate middle index: <code>mid = floor((low + high) / 2)</code>.</li>
              <li>If <code>array[mid] == target</code>, target is found.</li>
              <li>If <code>array[mid] &lt; target</code>, search right half: <code>low = mid + 1</code>.</li>
              <li>If <code>array[mid] &gt; target</code>, search left half: <code>high = mid - 1</code>.</li>
              <li>Repeat while <code>low &lt;= high</code>; if <code>low &gt; high</code>, not present.</li>
            </ol>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#080B10] p-4">
            <h4 className="font-mono text-xs uppercase tracking-wider text-[#FFB000]">
              Important Points
            </h4>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[#9AA8C4]">
              <li>Input must be sorted in ascending order; array indexing starts from 0.</li>
              <li>Each iteration eliminates approximately half of the remaining search range.</li>
              <li>Time complexity: <code>O(log n)</code>; iterative auxiliary space: <code>O(1)</code>.</li>
              <li>Assumes distinct array elements.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
