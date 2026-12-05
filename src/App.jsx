import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { initSmoothScroll, ScrollTrigger } from './utils/lenisGsap';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import TutorWorkspace from './components/TutorWorkspace';

const ScrollStoryChapters = lazy(() => import('./components/ScrollStoryChapters'));
const StudentLab = lazy(() => import('./components/StudentLab'));
const CodeSandbox = lazy(() => import('./components/CodeSandbox'));
const JudgeDrawer = lazy(() => import('./components/JudgeDrawer'));
const ConceptModal = lazy(() => import('./components/ConceptModal'));

export default function App() {
  const [activeSection, setActiveSection] = useState('home');
  const [runState, setRunState] = useState(null);
  const [stateToken, setStateToken] = useState(null);
  const stateTokenRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [judgeOpen, setJudgeOpen] = useState(false);
  const [conceptOpen, setConceptOpen] = useState(false);
  const [lenisHandle, setLenisHandle] = useState(null);

  const startNewRun = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/run/start', { method: 'POST' });
      const data = await res.json();
      setRunState(data.state);
      setStateToken(data.stateToken);
      stateTokenRef.current = data.stateToken;
      return data.stateToken;
    } catch {
      setErrorMsg('Unable to reach tutoring backend. Ensure the server is running.');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    startNewRun();
    const smooth = initSmoothScroll();
    setLenisHandle(smooth);
    return () => {
      if (smooth) smooth.destroy();
    };
  }, [startNewRun]);

  useEffect(() => {
    const id = setTimeout(() => ScrollTrigger.refresh(), 120);
    return () => clearTimeout(id);
  }, [activeSection, runState?.status]);

  const scrollToId = (id) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (lenisHandle?.lenis) {
      lenisHandle.lenis.scrollTo(el, { offset: -72 });
    } else {
      el.scrollIntoView({ behavior: 'auto', block: 'start' });
    }
  };

  const handleNavigate = (section) => {
    setActiveSection(section);
    const map = {
      home: 'hero-section',
      tutor: 'tutor-workspace',
      lab: 'student-lab',
      sandbox: 'code-sandbox'
    };
    setTimeout(() => scrollToId(map[section]), 40);
  };

  const submitTurn = async (inputText, action = 'submit') => {
    setLoading(true);
    setErrorMsg(null);
    try {
      let token = stateTokenRef.current || stateToken;
      if (!token) {
        token = await startNewRun();
      }
      if (!token) return;

      const res = await fetch('/api/run/turn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stateToken: token, input: inputText, action })
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Turn rejected by server guardrails.');
        if (data.state && data.stateToken) {
          setRunState(data.state);
          setStateToken(data.stateToken);
          stateTokenRef.current = data.stateToken;
        }
        return;
      }
      setRunState(data.state);
      setStateToken(data.stateToken);
      stateTokenRef.current = data.stateToken;
    } catch {
      setErrorMsg('Network error submitting your turn.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080B10] text-[#F5F8FF]">
      <a
        href="#tutor-workspace"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[#00F0FF] focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-[#080B10]"
      >
        Skip to Tutor Workspace
      </a>

      <Navbar
        activeSection={activeSection}
        onNavigate={handleNavigate}
        onStartNewRun={async () => {
          await startNewRun();
          handleNavigate('tutor');
        }}
        onOpenJudgeDrawer={() => setJudgeOpen(true)}
        onOpenConceptModal={() => setConceptOpen(true)}
        runState={runState}
      />

      <main>
        <HeroSection
          onEnterTutor={() => handleNavigate('tutor')}
          onScrollStory={() => scrollToId('bisection-story')}
        />

        <div className="border-t border-white/10 bg-[#080B10]">
          <TutorWorkspace
            runState={runState}
            loading={loading}
            errorMsg={errorMsg}
            onSubmitTurn={(txt) => submitTurn(txt, 'submit')}
            onShowSolution={() => submitTurn('Show me the answer', 'show_solution')}
            onStartNewRun={startNewRun}
          />
        </div>

        <Suspense fallback={<div className="py-12 text-center font-mono text-xs text-[#9AA8C4]">Loading interactive modules...</div>}>
          <div className="border-t border-white/10 bg-[#080B10]">
            <ScrollStoryChapters onEnterTutor={() => handleNavigate('tutor')} />
          </div>

          <div className="border-t border-white/10 bg-[#080B10]">
            <StudentLab />
          </div>

          <div className="border-t border-white/10 bg-[#080B10]">
            <CodeSandbox />
          </div>
        </Suspense>
      </main>

      <footer className="border-t border-white/10 bg-[#080B10] py-8 text-center font-mono text-xs text-[#9AA8C4]">
        Socratic AI • Bisect the doubt. Find the truth. • Grounded in the Binary Search Concept Card • Zero Personal Data Stored
      </footer>

      <Suspense fallback={null}>
        {judgeOpen && <JudgeDrawer open={judgeOpen} onClose={() => setJudgeOpen(false)} runState={runState} />}
        {conceptOpen && <ConceptModal open={conceptOpen} onClose={() => setConceptOpen(false)} />}
      </Suspense>
    </div>
  );
}
