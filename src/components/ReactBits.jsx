import React, { useEffect, useRef, useState } from 'react';
import { gsap } from '../utils/lenisGsap';

export function SplitText({ text, className = '', delay = 0.25 }) {
  const containerRef = useRef(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const chars = el.querySelectorAll('.rb-char');
    const ctx = gsap.context(() => {
      gsap.fromTo(
        chars,
        { y: 28, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.65,
          stagger: 0.025,
          delay,
          ease: 'power3.out'
        }
      );
    }, containerRef);
    return () => ctx.revert();
  }, [text, delay]);

  return (
    <span ref={containerRef} className={`inline-block ${className}`} aria-label={text}>
      {text.split('').map((char, idx) => (
        <span
          key={`${char}-${idx}`}
          className="rb-char inline-block will-change-transform"
          aria-hidden="true"
        >
          {char === ' ' ? '\u00A0' : char}
        </span>
      ))}
    </span>
  );
}

const GLYPHS = '01[]midlowhigh<>/*';
export function DecryptedText({ text, className = '', speed = 28 }) {
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    let frame = 0;
    const totalFrames = text.length + 8;
    const id = setInterval(() => {
      frame += 1;
      const revealed = Math.floor((frame / totalFrames) * text.length);
      const next = text
        .split('')
        .map((ch, idx) => {
          if (ch === ' ') return ' ';
          if (idx <= revealed) return ch;
          return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        })
        .join('');
      setDisplay(next);
      if (frame >= totalFrames) {
        setDisplay(text);
        clearInterval(id);
      }
    }, speed);
    return () => clearInterval(id);
  }, [text, speed]);

  return <span className={className}>{display}</span>;
}

export function Magnet({ children, className = '', strength = 0.22 }) {
  const ref = useRef(null);

  const onMove = (e) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
    el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
  };

  const onLeave = () => {
    if (ref.current) {
      ref.current.style.transform = 'translate3d(0, 0, 0)';
    }
  };

  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className={`inline-block transition-transform duration-200 ease-out will-change-transform ${className}`}
    >
      {children}
    </div>
  );
}

export function SpotlightCard({ children, className = '', accent = 'cyan' }) {
  const cardRef = useRef(null);
  const [pos, setPos] = useState({ x: 50, y: 50, active: false });

  const handleMove = (e) => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPos({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
      active: true
    });
  };

  const color = accent === 'amber' ? 'rgba(255, 176, 0, 0.14)' : 'rgba(0, 240, 255, 0.14)';

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMove}
      onMouseLeave={() => setPos((p) => ({ ...p, active: false }))}
      className={`relative overflow-hidden rounded-2xl border border-white/10 bg-[#0E141F]/90 ${className}`}
    >
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: pos.active ? 1 : 0,
          background: `radial-gradient(420px circle at ${pos.x}% ${pos.y}%, ${color}, transparent 70%)`
        }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}
