import React, { memo } from 'react';
import { PRACTICE_ARRAY } from '../utils/constants';

function ArrayPointerVisualizer({ visualTrace }) {
  const low = typeof visualTrace?.low === 'number' ? visualTrace.low : 0;
  const high = typeof visualTrace?.high === 'number' ? visualTrace.high : 8;
  const mid = typeof visualTrace?.mid === 'number' ? visualTrace.mid : null;

  return (
    <div className="rounded-2xl border border-white/10 bg-[#0E141F] p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono text-xs">
          <span className="text-[#9AA8C4]">LIVE SEARCH WINDOW:</span>
          <span className="rounded bg-[#00F0FF]/15 px-2 py-0.5 text-[#00F0FF]">
            low = {low}
          </span>
          <span className="rounded bg-[#FFB000]/15 px-2 py-0.5 text-[#FFB000]">
            high = {high}
          </span>
          {mid !== null && (
            <span className="rounded bg-white/10 px-2 py-0.5 text-[#F5F8FF]">
              mid = {mid}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 font-mono text-[11px] text-[#9AA8C4]">
          <span className="flex items-center gap-1">
            <span className="inline-block h-2 w-2 rounded-full bg-[#00F0FF]" aria-hidden="true" /> Active / Mid
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-2 w-2 rounded-full bg-[#FFB000]" aria-hidden="true" /> Eliminated
          </span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-9">
        {PRACTICE_ARRAY.map((val, idx) => {
          const inRange = idx >= low && idx <= high;
          const isMid = mid === idx;
          return (
            <div
              key={idx}
              className={`flex flex-col items-center rounded-xl border px-2 py-2.5 transition-all duration-300 ${
                isMid
                  ? 'border-[#00F0FF] bg-[#00F0FF]/15 text-[#00F0FF] cyan-glow'
                  : inRange
                    ? 'border-white/15 bg-[#141C2B] text-[#F5F8FF]'
                    : 'border-[#FFB000]/20 bg-[#080B10]/70 text-[#FFB000]/45 line-through'
              }`}
            >
              <span className="font-mono text-[10px] opacity-75">[{idx}]</span>
              <span className="font-mono text-base font-bold">{val}</span>
              <div className="mt-1 flex min-h-[14px] gap-1 font-mono text-[9px] font-bold">
                {idx === low && <span className="text-[#00F0FF]">L</span>}
                {isMid && <span className="text-[#00F0FF]">M</span>}
                {idx === high && <span className="text-[#FFB000]">H</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default memo(ArrayPointerVisualizer);
