import React, { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../utils/lenisGsap';

export default function VantaBackdrop() {
  const containerRef = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setReady(true);
      return;
    }

    let vantaInstance = null;
    let cancelled = false;

    async function mountVanta() {
      try {
        const THREE = await import('three');
        if (typeof window !== 'undefined') {
          window.THREE = THREE;
        }
        const mod = await import('vanta/dist/vanta.net.min');
        const NET = mod.default || mod;
        if (cancelled || !containerRef.current || typeof NET !== 'function') return;

        vantaInstance = NET({
          el: containerRef.current,
          THREE,
          mouseControls: true,
          touchControls: true,
          gyroControls: false,
          minHeight: 200,
          minWidth: 200,
          scale: 1.0,
          scaleMobile: 1.0,
          color: 0x00f0ff,
          backgroundColor: 0x080b10,
          points: 9.0,
          maxDistance: 21.0,
          spacing: 17.0
        });
        setReady(true);
      } catch {
        setReady(true);
      }
    }

    mountVanta();

    return () => {
      cancelled = true;
      if (vantaInstance && typeof vantaInstance.destroy === 'function') {
        vantaInstance.destroy();
      }
    };
  }, []);

  return (
    <div
      className={`pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-700 ${
        ready ? 'opacity-100' : 'opacity-0'
      }`}
      aria-hidden="true"
    >
      <div
        className="absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            'radial-gradient(circle at 78% 24%, rgba(255, 176, 0, 0.14), transparent 42%), radial-gradient(circle at 22% 36%, rgba(0, 240, 255, 0.12), transparent 48%)'
        }}
      />
      <div ref={containerRef} className="vanta-parallax-layer absolute inset-0 h-full w-full" />
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(8,11,16,0.18) 0%, rgba(8,11,16,0.38) 55%, rgba(8,11,16,0.92) 86%, #080B10 100%)'
        }}
      />
    </div>
  );
}
