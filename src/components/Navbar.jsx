import React from 'react';
import { BookOpen, Code2, FlaskConical, Home, RotateCcw, ShieldCheck, Terminal } from 'lucide-react';

export default function Navbar({
  activeSection,
  onNavigate,
  onStartNewRun,
  onOpenJudgeDrawer,
  onOpenConceptModal,
  runState
}) {
  const navItems = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'tutor', label: 'Tutor Workspace', icon: Terminal },
    { id: 'lab', label: 'Student Lab', icon: FlaskConical },
    { id: 'sandbox', label: 'Code Sandbox', icon: Code2 }
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#080B10]/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2.5 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#00F0FF]"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#00F0FF]/40 bg-[#0E141F] font-mono text-sm font-bold text-[#00F0FF] cyan-glow">
            [m]
          </div>
          <div>
            <span className="block font-display text-sm font-bold tracking-tight text-[#F5F8FF] sm:text-base">
              Socratic AI
            </span>
            <span className="block font-mono text-[10px] tracking-wider text-[#9AA8C4]">
              Bisect the doubt. Find the truth.
            </span>
          </div>
        </button>

        <nav className="flex flex-wrap items-center gap-1 sm:gap-1.5" aria-label="Primary Navigation">
          {navItems.map(({ id, label, icon: Icon }) => {
            const active = activeSection === id;
            return (
              <button
                key={id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => onNavigate(id)}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#00F0FF] sm:px-3 sm:text-sm ${
                  active
                    ? 'border border-[#00F0FF]/50 bg-[#00F0FF]/12 text-[#00F0FF]'
                    : 'text-[#9AA8C4] hover:bg-[#141C2B] hover:text-[#F5F8FF]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenConceptModal}
            className="hidden items-center gap-1.5 rounded-lg border border-white/10 bg-[#0E141F] px-2.5 py-1.5 text-xs font-medium text-[#9AA8C4] transition hover:border-[#00F0FF]/40 hover:text-[#F5F8FF] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#00F0FF] md:flex"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#00F0FF]" aria-hidden="true" />
            <span>Concept Card</span>
          </button>

          <button
            type="button"
            onClick={onOpenJudgeDrawer}
            aria-label="Open Guardrail Inspector"
            className="flex items-center gap-1.5 rounded-lg border border-[#FFB000]/35 bg-[#FFB000]/10 px-2.5 py-1.5 text-xs font-medium text-[#FFB000] transition hover:bg-[#FFB000]/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFB000]"
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Guardrails</span>
            <span className="font-mono text-[11px]">
              {runState ? `${runState.turn}/3` : '0/3'}
            </span>
          </button>

          <button
            type="button"
            onClick={onStartNewRun}
            className="flex items-center gap-1.5 rounded-lg border border-[#00F0FF]/50 bg-[#00F0FF]/15 px-3 py-1.5 text-xs font-semibold text-[#00F0FF] transition hover:bg-[#00F0FF]/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#00F0FF]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Start New Run</span>
          </button>
        </div>
      </div>
    </header>
  );
}
