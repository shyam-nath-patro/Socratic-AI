import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, HelpCircle, XCircle } from 'lucide-react';
import { gsap, prefersReducedMotion } from '../utils/lenisGsap';
import { SpotlightCard } from './ReactBits';

const LAB_TRAPS = [
  {
    id: 'sorted',
    title: 'Trap 1: Unsorted Input Array',
    question: 'Can Binary Search run reliably on [31, 8, 56, 12, 23] without sorting first?',
    options: ['Yes, mid comparison still works', 'No, input must be sorted in ascending order'],
    correctIndex: 1,
    explanation:
      'Concept Card rule: The input must be sorted in ascending order so discarding one half never drops the target.'
  },
  {
    id: 'floor',
    title: 'Trap 2: Middle Index Calculation',
    question: 'When low = 5 and high = 8, what is mid = floor((low + high) / 2)?',
    options: ['6', '7'],
    correctIndex: 0,
    explanation:
      'floor((5 + 8) / 2) = floor(6.5) = 6. Integer floor prevents fractional indices.'
  },
  {
    id: 'update',
    title: 'Trap 3: Boundary Update Direction',
    question: 'If array[mid] < target, how does the search window narrow?',
    options: ['Update high = mid - 1', 'Update low = mid + 1'],
    correctIndex: 1,
    explanation:
      'When array[mid] is smaller than target, the target must lie in the right half, so low = mid + 1.'
  },
  {
    id: 'terminate',
    title: 'Trap 4: Absent Target Termination',
    question: 'When does Binary Search stop and conclude the target is not present?',
    options: ['When low > high', 'When low == high'],
    correctIndex: 0,
    explanation:
      'Binary Search repeats while low <= high. Notice at low == high one element remains; only when low > high is the target absent.'
  }
];

export default function StudentLab() {
  const labRef = useRef(null);
  const [answers, setAnswers] = useState({});

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.lab-wave-card',
        { y: 36, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.6,
          stagger: 0.12,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: labRef.current,
            start: 'top 80%',
            toggleActions: 'play none none reverse'
          }
        }
      );
    }, labRef);
    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={labRef}
      id="student-lab"
      aria-labelledby="student-lab-heading"
      className="mx-auto max-w-6xl px-4 py-14 sm:px-6"
    >
      <div className="mb-8">
        <span className="font-mono text-xs uppercase tracking-[0.22em] text-[#FFB000]">
          Student Discovery &amp; Practice Lab
        </span>
        <h2 id="student-lab-heading" className="mt-1 font-display text-3xl font-bold text-[#F5F8FF]">
          Spot Classic Binary Search Misconceptions
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-[#9AA8C4]">
          Every self-check card below is grounded strictly in the Concept Card. Test your intuition
          before or after your Socratic AI run.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {LAB_TRAPS.map((trap, i) => {
          const picked = answers[trap.id];
          const isAnswered = typeof picked === 'number';
          const isRight = picked === trap.correctIndex;

          return (
            <SpotlightCard
              key={trap.id}
              accent={i % 2 === 0 ? 'cyan' : 'amber'}
              className="lab-wave-card p-6"
            >
              <div className="flex items-center gap-2 font-mono text-xs text-[#00F0FF]">
                <HelpCircle className="h-4 w-4 text-[#FFB000]" aria-hidden="true" />
                <span>{trap.title}</span>
              </div>
              <p className="mt-2.5 text-sm font-medium text-[#F5F8FF]">{trap.question}</p>

              <div className="mt-4 space-y-2">
                {trap.options.map((opt, idx) => {
                  const selected = picked === idx;
                  return (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setAnswers((prev) => ({ ...prev, [trap.id]: idx }))}
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#00F0FF] ${
                        selected
                          ? idx === trap.correctIndex
                            ? 'border-[#00F0FF] bg-[#00F0FF]/15 text-[#00F0FF]'
                            : 'border-[#FFB000] bg-[#FFB000]/15 text-[#FFB000]'
                          : 'border-white/10 bg-[#141C2B] text-[#9AA8C4] hover:border-white/25 hover:text-[#F5F8FF]'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {isAnswered && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`mt-4 flex items-start gap-2 rounded-xl border p-3 text-xs leading-relaxed ${
                    isRight
                      ? 'border-[#00F0FF]/40 bg-[#00F0FF]/10 text-[#F5F8FF]'
                      : 'border-[#FFB000]/40 bg-[#FFB000]/10 text-[#F5F8FF]'
                  }`}
                >
                  {isRight ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#00F0FF]" aria-hidden="true" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FFB000]" aria-hidden="true" />
                  )}
                  <span>{trap.explanation}</span>
                </div>
              )}
            </SpotlightCard>
          );
        })}
      </div>
    </section>
  );
}
