import React, { useCallback, useEffect, useState } from 'react';
import { initSmoothScroll, ScrollTrigger } from './utils/lenisGsap';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import ScrollStoryChapters from './components/ScrollStoryChapters';
import TutorWorkspace from './components/TutorWorkspace';
import StudentLab from './components/StudentLab';
import CodeSandbox from './components/CodeSandbox';
import JudgeDrawer from './components/JudgeDrawer';
import ConceptModal from './components/ConceptModal';

export default function App() {
  const [activeSection, setActiveSection] = useState('home');
  const [runState, setRunState] = useState(null);
  const [stateToken, setStateToken] = useState(null);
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
    } catch {
      setErrorMsg('Unable to reach tutoring backend. Ensure the server is running.');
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
      el.scrollIntoView({ behavior: 'smooth' });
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
    setTimeout(() => scrollToId(map[section]), 50);
  };

  const submitTurn = async (inputText, action = 'submit') => {
    if (!stateToken) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/run/turn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stateToken, input: inputText, action })
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Turn rejected by server guardrails.');
        if (data.state && data.stateToken) {
          setRunState(data.state);
          setStateToken(data.stateToken);
        }
        return;
      }
      setRunState(data.state);
      setStateToken(data.stateToken);
    } catch {
      setErrorMsg('Network error submitting your turn.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080B10] text-[#F5F8FF]">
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

        <ScrollStoryChapters onEnterTutor={() => handleNavigate('tutor')} />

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

        <div className="border-t border-white/10 bg-[#080B10]">
          <StudentLab />
        </div>

        <div className="border-t border-white/10 bg-[#080B10]">
          <CodeSandbox />
        </div>
      </main>

      <footer className="border-t border-white/10 bg-[#080B10] py-8 text-center font-mono text-xs text-[#9AA8C4]">
        Socratic AI • Bisect the doubt. Find the truth. • Grounded in the Binary Search Concept Card • Zero Personal Data Stored
      </footer>

      <JudgeDrawer open={judgeOpen} onClose={() => setJudgeOpen(false)} runState={runState} />
      <ConceptModal open={conceptOpen} onClose={() => setConceptOpen(false)} />
    </div>
  );
}
