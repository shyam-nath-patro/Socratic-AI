import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { gsap, ScrollTrigger, prefersReducedMotion } from '../utils/lenisGsap';
import { PRACTICE_ARRAY } from '../utils/constants';

const ITERATIONS = [
  {
    step: 1,
    low: 0,
    high: 8,
    mid: 4,
    val: 23,
    note: 'Iteration 1: mid = floor((0 + 8) / 2) = 4 → array[4] = 23. Since 31 > 23, discard indices 0..4 and update low = 5.'
  },
  {
    step: 2,
    low: 5,
    high: 8,
    mid: 6,
    val: 38,
    note: 'Iteration 2: mid = floor((5 + 8) / 2) = 6 → array[6] = 38. Since 31 < 38, discard indices 6..8 and update high = 5.'
  },
  {
    step: 3,
    low: 5,
    high: 5,
    mid: 5,
    val: 31,
    note: 'Iteration 3: mid = floor((5 + 5) / 2) = 5 → array[5] = 31. Target 31 locked at index 5 after 3 inspections!'
  }
];

export default function ScrollStoryChapters({ onEnterTutor }) {
  const wrapperRef = useRef(null);
  const [scrubStep, setScrubStep] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      const heroContent = document.querySelector('.hero-parallax-content');
      const vantaLayer = document.querySelector('.vanta-parallax-layer');
      if (heroContent) {
        gsap.to(heroContent, {
          y: -60,
          opacity: 0.25,
          ease: 'none',
          scrollTrigger: {
            trigger: '#chapter-1-indexing',
            start: 'top bottom',
            end: 'top center',
            scrub: true
          }
        });
      }
      if (vantaLayer) {
        gsap.to(vantaLayer, {
          scale: 1.08,
          ease: 'none',
          scrollTrigger: {
            trigger: '#chapter-1-indexing',
            start: 'top bottom',
            end: 'bottom top',
            scrub: true
          }
        });
      }

      gsap.fromTo(
        '.ch1-index-node',
        { x: 56, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.6,
          stagger: 0.06,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '#chapter-1-indexing',
            start: 'top 76%',
            toggleActions: 'play none none reverse'
          }
        }
      );

      gsap.fromTo(
        '.ch1-baseline',
        { scaleX: 0 },
        {
          scaleX: 1,
          duration: 0.9,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '#chapter-1-indexing',
            start: 'top 76%',
            toggleActions: 'play none none reverse'
          }
        }
      );

      ScrollTrigger.create({
        trigger: '#chapter-2-bisect-pin',
        start: 'top top+=72',
        end: '+=1100',
        pin: true,
        scrub: 1,
        onUpdate: (self) => {
          const p = self.progress;
          if (p < 0.34) setScrubStep(0);
          else if (p < 0.68) setScrubStep(1);
          else setScrubStep(2);
        }
      });

      gsap.fromTo(
        '.ch3-left-panel',
        { x: -72, opacity: 0, skewX: 2.5 },
        {
          x: 0,
          opacity: 1,
          skewX: 0,
          duration: 0.75,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '#chapter-3-rules',
            start: 'top 78%',
            toggleActions: 'play none none reverse'
          }
        }
      );

      gsap.fromTo(
        '.ch3-right-panel',
        { x: 72, opacity: 0, skewX: -2.5 },
        {
          x: 0,
          opacity: 1,
          skewX: 0,
          duration: 0.75,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '#chapter-3-rules',
            start: 'top 78%',
            toggleActions: 'play none none reverse'
          }
        }
      );
    }, wrapperRef);

    return () => ctx.revert();
  }, []);

  const currentIter = ITERATIONS[scrubStep];

  return (
    <div ref={wrapperRef} id="bisection-story" className="bg-[#080B10]">
      <section
        id="chapter-1-indexing"
        className="mx-auto max-w-6xl px-4 py-24 sm:px-6"
      >
        <div className="mb-3 font-mono text-xs uppercase tracking-[0.22em] text-[#00F0FF]">
          Chapter 01 • Sorted Foundation
        </div>
        <h2 className="font-display text-3xl font-bold text-[#F5F8FF] sm:text-4xl">
          Ascending Order Unlocks Half-Space Elimination
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#9AA8C4] sm:text-base">
          Binary Search starts from zero-based indices on a distinct, ascending array. Because every
          element to the left of <span className="font-mono text-[#00F0FF]">mid</span> is smaller
          and every element to the right is larger, one comparison eliminates half the range.
        </p>

        <div className="relative mt-10 rounded-2xl border border-white/10 bg-[#0E141F]/80 p-6">
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-9">
            {PRACTICE_ARRAY.map((val, idx) => (
              <div
                key={idx}
                className="ch1-index-node flex flex-col items-center rounded-xl border border-white/10 bg-[#141C2B] py-3"
              >
                <span className="font-mono text-[11px] text-[#00F0FF]">idx {idx}</span>
                <span className="mt-1 font-mono text-xl font-bold text-[#F5F8FF]">{val}</span>
              </div>
            ))}
          </div>
          <div className="ch1-baseline mt-5 h-[2px] w-full origin-left bg-gradient-to-r from-[#00F0FF] via-[#00F0FF]/50 to-[#FFB000]" />
          <div className="mt-3 flex flex-wrap justify-between gap-2 font-mono text-xs text-[#9AA8C4]">
            <span>low = 0 (first index)</span>
            <span className="text-[#00F0FF]">mid = floor((low + high) / 2)</span>
            <span>high = 8 (last index)</span>
          </div>
        </div>
      </section>

      <section
        id="chapter-2-bisect-pin"
        className="mx-auto max-w-6xl px-4 py-16 sm:px-6"
      >
        <div className="rounded-3xl border border-[#00F0FF]/25 bg-[#0E141F]/95 p-6 sm:p-10 cyan-glow">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="font-mono text-xs uppercase tracking-[0.22em] text-[#FFB000]">
                Chapter 02 • Scroll-Scrubbed Bisection
              </span>
              <h2 className="mt-1 font-display text-2xl font-bold text-[#F5F8FF] sm:text-3xl">
                Watch the Search Window Collapse in Three Splits
              </h2>
            </div>

            <div className="flex items-center gap-2">
              {ITERATIONS.map((it, idx) => (
                <button
                  key={it.step}
                  type="button"
                  onClick={() => setScrubStep(idx)}
                  className={`rounded-lg px-3 py-1.5 font-mono text-xs font-semibold transition ${
                    scrubStep === idx
                      ? 'bg-[#00F0FF] text-[#080B10]'
                      : 'border border-white/10 bg-[#141C2B] text-[#9AA8C4] hover:text-[#F5F8FF]'
                  }`}
                >
                  Iter {it.step}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 grid grid-cols-3 gap-2.5 sm:grid-cols-9">
            {PRACTICE_ARRAY.map((val, idx) => {
              const inWindow = idx >= currentIter.low && idx <= currentIter.high;
              const isMid = idx === currentIter.mid;
              const isDiscarded = !inWindow;

              return (
                <div
                  key={idx}
                  className={`relative flex flex-col items-center rounded-xl border px-2 py-4 transition-all duration-300 ${
                    isMid
                      ? 'scale-[1.04] border-[#00F0FF] bg-[#00F0FF]/18 text-[#00F0FF] cyan-glow'
                      : isDiscarded
                        ? 'border-[#FFB000]/20 bg-[#080B10]/70 text-[#FFB000]/45 line-through'
                        : 'border-white/20 bg-[#141C2B] text-[#F5F8FF]'
                  }`}
                >
                  <span className="font-mono text-[10px] opacity-80">i={idx}</span>
                  <span className="mt-1 font-mono text-xl font-bold">{val}</span>
                  <div className="mt-2 flex min-h-[16px] gap-1 font-mono text-[9px] font-bold uppercase">
                    {idx === currentIter.low && (
                      <span className="rounded bg-[#00F0FF]/20 px-1 text-[#00F0FF]">LOW</span>
                    )}
                    {isMid && (
                      <span className="rounded bg-[#00F0FF] px-1 text-[#080B10]">MID</span>
                    )}
                    {idx === currentIter.high && (
                      <span className="rounded bg-[#FFB000]/20 px-1 text-[#FFB000]">HIGH</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex flex-col justify-between gap-4 rounded-xl border border-white/10 bg-[#080B10]/80 p-4 sm:flex-row sm:items-center">
            <p className="font-mono text-xs leading-relaxed text-[#F5F8FF] sm:text-sm">
              {currentIter.note}
            </p>
            <div className="shrink-0 font-mono text-xs text-[#9AA8C4]">
              Scroll down to step 1 → 2 → 3
            </div>
          </div>
        </div>
      </section>

      <section
        id="chapter-3-rules"
        className="mx-auto max-w-6xl px-4 py-24 sm:px-6"
      >
        <div className="grid gap-6 md:grid-cols-2">
          <div className="ch3-left-panel rounded-2xl border border-[#00F0FF]/30 bg-[#0E141F] p-7">
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#00F0FF]">
              Efficiency Profile
            </span>
            <h3 className="mt-2 font-display text-2xl font-bold text-[#F5F8FF]">
              O(log n) Time • O(1) Iterative Space
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-[#9AA8C4]">
              Each comparison eliminates roughly half of the remaining search range without
              allocating extra arrays—requiring only constant boundary pointers{' '}
              <span className="font-mono text-[#00F0FF]">low</span>,{' '}
              <span className="font-mono text-[#00F0FF]">high</span>, and{' '}
              <span className="font-mono text-[#00F0FF]">mid</span>.
            </p>
          </div>

          <div className="ch3-right-panel rounded-2xl border border-[#FFB000]/30 bg-[#0E141F] p-7">
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#FFB000]">
              Termination Contract
            </span>
            <h3 className="mt-2 font-display text-2xl font-bold text-[#F5F8FF]">
              Repeat While low &lt;= high
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-[#9AA8C4]">
              The loop stops immediately when{' '}
              <span className="font-mono text-[#00F0FF]">array[mid] == target</span>. If the
              boundaries cross (<span className="font-mono text-[#FFB000]">low &gt; high</span>),
              the remaining search space is empty and the target is not present.
            </p>
          </div>
        </div>

        <div className="mt-10 flex justify-center">
          <button
            type="button"
            onClick={onEnterTutor}
            className="flex items-center gap-2 rounded-xl bg-[#00F0FF] px-6 py-3.5 text-sm font-bold text-[#080B10] transition hover:brightness-110 cyan-glow"
          >
            <span>Ready? Prove Your Trace in Socratic AI</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  );
}
