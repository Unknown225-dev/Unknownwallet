import React, { useEffect, useRef, useState } from 'react';
import { AppLanguage } from '../types';

interface Coin3DProps {
  size?: number;
  interactiveHint?: boolean;
  autoSpin?: boolean;
  lang?: AppLanguage;
}

export function Coin3D({
  size = 164,
  interactiveHint = true,
  autoSpin = true,
  lang = 'ar',
}: Coin3DProps) {
  const [rotation, setRotation] = useState({ x: 6, y: 20 });
  const isDraggingRef = useRef(false);
  const lastPointerRef = useRef({ x: 0, y: 0 });
  const velocityRef = useRef({ vx: autoSpin ? 0.42 : 0, vy: 0 });
  const rotationRef = useRef({ x: 6, y: 20 });
  const autoSpinRef = useRef(autoSpin);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    autoSpinRef.current = autoSpin;
    if (!autoSpin && !isDraggingRef.current) {
      velocityRef.current.vx = 0;
    }
  }, [autoSpin]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const tick = () => {
      if (!isDraggingRef.current && !prefersReduced) {
        const targetVx = autoSpinRef.current ? 0.42 : 0;
        velocityRef.current.vx = velocityRef.current.vx * 0.96 + targetVx * 0.04;
        velocityRef.current.vy = velocityRef.current.vy * 0.92;

        if (Math.abs(velocityRef.current.vx) > 0.005 || Math.abs(velocityRef.current.vy) > 0.005) {
          rotationRef.current.y += velocityRef.current.vx;
          rotationRef.current.x = Math.max(
            -24,
            Math.min(24, rotationRef.current.x * 0.96 + 6 * 0.04 + velocityRef.current.vy)
          );
          setRotation({ ...rotationRef.current });
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    isDraggingRef.current = true;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - lastPointerRef.current.x;
    const dy = e.clientY - lastPointerRef.current.y;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };

    velocityRef.current.vx = dx * 0.45;
    velocityRef.current.vy = -dy * 0.2;

    rotationRef.current.y += dx * 0.85;
    rotationRef.current.x = Math.max(-28, Math.min(28, rotationRef.current.x - dy * 0.45));
    setRotation({ ...rotationRef.current });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    isDraggingRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleQuickSpin = () => {
    velocityRef.current.vx = 12;
  };

  const rimSlices = [-5, -3.5, -2, -0.5, 0.5, 2, 3.5, 5];

  return (
    <div className="flex flex-col items-center gap-3 select-none">
      <div
        className="coin-scene cursor-grab active:cursor-grabbing touch-none"
        style={{ width: size, height: size }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={handleQuickSpin}
        role="img"
        aria-label={lang === 'en' ? 'Interactive 3D U Coin' : 'عملة U ثلاثية الأبعاد تفاعلية'}
      >
        <div
          className="coin-body relative w-full h-full"
          style={{
            transform: `rotateX(${rotation.x}deg) rotateY(${rotation.y}deg)`,
          }}
        >
          {rimSlices.map((zOffset) => (
            <div
              key={zOffset}
              aria-hidden="true"
              className="absolute inset-0 rounded-full border border-zinc-500/60"
              style={{
                transform: `translateZ(${zOffset}px)`,
                background:
                  'linear-gradient(135deg, #3f3f46 0%, #18181b 50%, #52525b 100%)',
              }}
            />
          ))}

          {/* Front Face: Bold U Currency Emblem */}
          <div
            className="coin-face absolute inset-0 rounded-full flex items-center justify-center overflow-hidden border-2 border-zinc-800 dark:border-white/85 shadow-[0_10px_28px_rgba(0,0,0,0.22)] dark:shadow-[0_0_32px_rgba(255,255,255,0.12)]"
            style={{
              transform: 'translateZ(6px)',
              background:
                'radial-gradient(circle at 30% 25%, #3f3f46 0%, #141414 48%, #050505 100%)',
            }}
          >
            <div className="absolute inset-2.5 rounded-full border border-white/25 pointer-events-none" />
            <div className="absolute inset-4 rounded-full border border-dashed border-white/15 pointer-events-none" />
            <div
              className="absolute -inset-6 pointer-events-none opacity-25"
              style={{
                background:
                  'linear-gradient(120deg, transparent 35%, rgba(255,255,255,0.85) 50%, transparent 65%)',
              }}
            />
            <div className="relative flex flex-col items-center justify-center">
              <span
                className="font-mono-num font-bold text-white leading-none tracking-tight drop-shadow-[0_2px_10px_rgba(255,255,255,0.35)]"
                style={{ fontSize: size * 0.44 }}
              >
                U
              </span>
            </div>
          </div>

          {/* Back Face: ·‿· Emblem */}
          <div
            className="coin-face absolute inset-0 rounded-full flex items-center justify-center overflow-hidden border-2 border-zinc-800 dark:border-white/80 shadow-[0_10px_28px_rgba(0,0,0,0.22)] dark:shadow-[0_0_32px_rgba(255,255,255,0.12)]"
            style={{
              transform: 'rotateY(180deg) translateZ(6px)',
              background:
                'radial-gradient(circle at 70% 25%, #27272a 0%, #0e0e0e 52%, #000000 100%)',
            }}
          >
            <div className="absolute inset-2.5 rounded-full border border-white/25 pointer-events-none" />
            <div className="relative flex flex-col items-center justify-center gap-1" dir="ltr">
              <span
                className="font-mono-num font-bold text-white leading-none tracking-tighter"
                style={{ fontSize: size * 0.25 }}
              >
                ·‿·
              </span>
              <span className="font-pixel text-[9px] text-zinc-400 tracking-widest uppercase">
                unknown
              </span>
            </div>
          </div>
        </div>
      </div>

      {interactiveHint && (
        <button
          type="button"
          onClick={handleQuickSpin}
          className="text-xs text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white transition-colors cursor-pointer"
        >
          {lang === 'en'
            ? 'Drag to rotate coin · Tap for quick spin'
            : 'اسحب لتدوير العملة · اضغط للدوران السريع'}
        </button>
      )}
    </div>
  );
}
