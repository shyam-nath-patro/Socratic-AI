import React, { memo, useEffect, useRef } from 'react';
import { ArrowDown, ArrowRight, Sparkles } from 'lucide-react';
import { gsap } from '../utils/lenisGsap';
import { PRACTICE_ARRAY, PRACTICE_TARGET } from '../utils/constants';
import { DecryptedText, Magnet, SplitText } from './ReactBits';
import VantaBackdrop from './VantaBackdrop';

function HeroSection({ onEnterTutor, onScrollStory }) {
  const heroRef = useRef(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      tl.fromTo(
        '.hero-bisect-line',
        { scaleX: 0, opacity: 1 },
        { scaleX: 1, duration: 0.42 }
      )
        .to('.hero-bisect-line', {
          opacity: 0,
          scaleY: 8,
          duration: 0.35
        })
        .fromTo(
          '.hero-fade-up',
          { y: 24, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.55, stagger: 0.08 },
          '-=0.45'
        )
        .fromTo(
          '.hero-array-cell',
          { y: 18, opacity: 0, scale: 0.92 },
          { y: 0, opacity: 1, scale: 1, duration: 0.42, stagger: 0.045 },
          '-=0.42'
        );
    }, heroRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={heroRef}
      id="hero-section"
      className="relative flex min-h-[78vh] flex-col justify-center overflow-hidden bg-[#080B10] px-4 pb-16 pt-12 sm:px-6"
    >
      <VantaBackdrop />

      <div
        className="hero-bisect-line pointer-events-none absolute left-0 right-0 top-1/2 z-20 h-[2px] origin-center bg-gradient-to-r from-transparent via-[#00F0FF] to-transparent"
        aria-hidden="true"
      />

      <div className="hero-parallax-content relative z-10 mx-auto w-full max-w-6xl">
        <div className="hero-fade-up mb-5 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.22em] text-[#00F0FF]">
          <Sparkles className="h-3.5 w-3.5 text-[#FFB000]" aria-hidden="true" />
          <DecryptedText text="Socratic AI • Binary Search Companion • Zero Spoilers" />
        </div>

        <h1 className="max-w-4xl font-display text-3xl font-bold tracking-tight text-[#F5F8FF] sm:text-4xl lg:text-5xl xl:text-6xl">
          <SplitText text="Bisect the doubt. Find the truth." delay={0.18} />
        </h1>

        <p className="hero-fade-up mt-6 max-w-2xl text-base leading-relaxed text-[#9AA8C4] sm:text-lg">
          An AI tutor that refuses to spoil the answer. Spot the midpoint{' '}
          <span className="font-mono text-[#00F0FF]">mid</span>, halve the sorted search space,
          and master <span className="font-mono text-[#FFB000]">O(log n)</span> reasoning through
          strict 3-turn Socratic guidance.
        </p>

        <div className="hero-fade-up mt-8 flex flex-wrap items-center gap-4">
          <Magnet>
            <button
              type="button"
              onClick={onEnterTutor}
              className="group flex items-center gap-2.5 rounded-xl bg-[#00F0FF] px-6 py-3.5 text-sm font-bold text-[#080B10] transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#F5F8FF] cyan-glow"
            >
              <span>Enter Tutor Workspace</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </button>
          </Magnet>

          <button
            type="button"
            onClick={onScrollStory}
            className="flex items-center gap-2 rounded-xl border border-white/15 bg-[#0E141F]/60 px-5 py-3.5 text-sm font-medium text-[#F5F8FF] backdrop-blur-md transition hover:border-[#FFB000]/60 hover:text-[#FFB000] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFB000]"
          >
            <span>Scroll the Bisection Story</span>
            <ArrowDown className="h-4 w-4 text-[#FFB000]" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-12">
          <div className="hero-fade-up mb-3 flex flex-wrap items-center gap-4 font-mono text-xs text-[#9AA8C4]">
            <span>PRACTICE ARRAY [0..8]</span>
            <span className="text-[#00F0FF]">TARGET = {PRACTICE_TARGET}</span>
            <span className="text-[#FFB000]">MID = FLOOR((LOW + HIGH) / 2)</span>
          </div>

          <div className="grid max-w-3xl grid-cols-3 gap-2 sm:grid-cols-9 sm:gap-2.5">
            {PRACTICE_ARRAY.map((val, idx) => {
              const isFirstMid = idx === 4;
              const isTarget = val === PRACTICE_TARGET;
              return (
                <div
                  key={idx}
                  className={`hero-array-cell flex flex-col items-center rounded-xl border px-2 py-3 backdrop-blur-sm ${
                    isFirstMid
                      ? 'border-[#00F0FF] bg-[#00F0FF]/12 text-[#00F0FF] cyan-glow'
                      : isTarget
                        ? 'border-[#FFB000]/70 bg-[#FFB000]/10 text-[#FFB000]'
                        : 'border-white/10 bg-[#0E141F]/65 text-[#F5F8FF]'
                  }`}
                >
                  <span className="font-mono text-[10px] text-[#9AA8C4]">i={idx}</span>
                  <span className="mt-1 font-mono text-lg font-bold">{val}</span>
                  {isFirstMid && (
                    <span className="mt-1 font-mono text-[9px] uppercase tracking-wider text-[#00F0FF]">
                      mid₁
                    </span>
                  )}
                  {isTarget && (
                    <span className="mt-1 font-mono text-[9px] uppercase tracking-wider text-[#FFB000]">
                      target
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

export default memo(HeroSection);
