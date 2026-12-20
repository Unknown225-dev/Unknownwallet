import React, { useEffect, useRef, useState } from 'react';
import { AppLanguage } from '../types';

interface Coin3DProps {
  size?: number;
  interactiveHint?: boolean;
  autoSpin?: boolean;
  lang?: AppLanguage;
}

const BANKNOTE_IMAGE_SRC = '/assets/aistudio/1797103962521_ba19a050.jpg';

export function Banknote3D({
  size = 164,
  interactiveHint = true,
  autoSpin = true,
  lang = 'ar',
}: Coin3DProps) {
  const [rotation, setRotation] = useState({ x: 7, y: -16 });
  const [imgError, setImgError] = useState(false);
  const isDraggingRef = useRef(false);
  const lastPointerRef = useRef({ x: 0, y: 0 });
  const velocityRef = useRef({ vx: autoSpin ? 0.36 : 0, vy: 0 });
  const rotationRef = useRef({ x: 7, y: -16 });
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
        const targetVx = autoSpinRef.current ? 0.36 : 0;
        velocityRef.current.vx = velocityRef.current.vx * 0.96 + targetVx * 0.04;
        velocityRef.current.vy = velocityRef.current.vy * 0.92;

        if (
          Math.abs(velocityRef.current.vx) > 0.005 ||
          Math.abs(velocityRef.current.vy) > 0.005
        ) {
          rotationRef.current.y += velocityRef.current.vx;
          const gentleTilt =
            7 + Math.sin((rotationRef.current.y * Math.PI) / 180) * 3.5;
          rotationRef.current.x = Math.max(
            -26,
            Math.min(
              26,
              rotationRef.current.x * 0.96 +
                gentleTilt * 0.04 +
                velocityRef.current.vy
            )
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
    rotationRef.current.x = Math.max(
      -30,
      Math.min(30, rotationRef.current.x - dy * 0.45)
    );
    setRotation({ ...rotationRef.current });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    isDraggingRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleQuickSpin = () => {
    velocityRef.current.vx = 11.5;
  };

  const billWidth = Math.max(220, Math.round(size * 1.76));
  const billHeight = Math.round(billWidth / 2.32);

  // Subtle paper thickness slices so edge-on views look tangible
  const paperSlices = [-2.2, -1.1, 0, 1.1, 2.2];

  // Dynamic lighting calculations driven by Y angle
  const radY = (rotation.y * Math.PI) / 180;
  const cosY = Math.cos(radY);
  const sinY = Math.sin(radY);
  const frontShade = Math.max(0, 1 - Math.max(0, cosY)) * 0.26;
  const backShade = Math.max(0, 1 - Math.max(0, -cosY)) * 0.26;
  const sheenOffset = 50 + sinY * 45;
  const shadowScaleX = Math.max(0.28, Math.abs(cosY) * 0.92 + 0.14);

  return (
    <div className="flex flex-col items-center gap-3 select-none w-full max-w-full">
      <div
        className="coin-scene cursor-grab active:cursor-grabbing touch-none flex items-center justify-center max-w-full"
        style={{
          width: `min(100%, ${billWidth}px)`,
          height: billHeight + 16,
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={handleQuickSpin}
        role="img"
        aria-label={
          lang === 'en'
            ? 'Interactive 3D 100 Uollars Banknote'
            : 'ورقة ١٠٠ uollar نقدية ثلاثية الأبعاد تفاعلية'
        }
      >
        <div
          className="coin-body relative"
          style={{
            width: billWidth,
            maxWidth: '100%',
            height: billHeight,
            transform: `rotateX(${rotation.x}deg) rotateY(${rotation.y}deg)`,
          }}
        >
          {/* Paper Thickness Stack */}
          {paperSlices.map((zOffset) => (
            <div
              key={zOffset}
              aria-hidden="true"
              className="absolute inset-0 rounded-[8px] border border-[#b9b29b]/80 dark:border-zinc-500/70"
              style={{
                transform: `translateZ(${zOffset}px)`,
                background:
                  'linear-gradient(135deg, #e7e2cf 0%, #cfc7ae 50%, #e4decb 100%)',
              }}
            />
          ))}

          {/* Front Face: Official 100 Uollars Banknote */}
          <div
            className="coin-face absolute inset-0 rounded-[8px] overflow-hidden border border-[#9d9680] dark:border-zinc-400/50 bg-[#ece8d9] shadow-[0_14px_30px_rgba(0,0,0,0.22)] dark:shadow-[0_12px_34px_rgba(0,0,0,0.65)]"
            style={{
              transform: 'translateZ(3px)',
            }}
          >
            {!imgError ? (
              <img
                src={BANKNOTE_IMAGE_SRC}
                alt={
                  lang === 'en'
                    ? '100 Uollars Banknote — United States of Egypt'
                    : 'ورقة ١٠٠ uollar النقدية'
                }
                draggable={false}
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full object-cover select-none pointer-events-none"
              />
            ) : (
              <div
                className="w-full h-full flex flex-col items-center justify-between p-2.5 bg-[#ebe7d5] text-[#1c261f]"
                dir="ltr"
              >
                <div className="w-full flex items-center justify-between text-[11px] font-bold tracking-wider">
                  <span className="font-mono-num">100</span>
                  <span className="text-[9px] uppercase tracking-widest">
                    United States of Egypt
                  </span>
                  <span className="font-mono-num">100</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono-num text-xl font-bold">·‿·</span>
                  <span className="font-mono-num text-2xl font-extrabold text-[#225d3e]">
                    100
                  </span>
                </div>
                <div className="w-full flex items-center justify-between text-[10px] font-bold tracking-wider">
                  <span className="font-mono-num">100</span>
                  <span className="text-[8px] uppercase tracking-widest">
                    One Hundred Uollars
                  </span>
                  <span className="font-mono-num">100</span>
                </div>
              </div>
            )}

            {/* Dynamic Specular Sheen & Directional Shading */}
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none"
              style={{
                background: `linear-gradient(112deg, transparent ${sheenOffset - 22}%, rgba(255,255,255,0.24) ${sheenOffset}%, transparent ${sheenOffset + 22}%)`,
              }}
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none bg-black transition-opacity duration-75"
              style={{ opacity: frontShade }}
            />
          </div>

          {/* Back Face: Matching Engraved 100 Uollars Reverse */}
          <div
            className="coin-face absolute inset-0 rounded-[8px] overflow-hidden border border-[#9d9680] dark:border-zinc-400/50 bg-[#eae6d3] text-[#1d2720] shadow-[0_14px_30px_rgba(0,0,0,0.22)] dark:shadow-[0_12px_34px_rgba(0,0,0,0.65)]"
            style={{
              transform: 'rotateY(180deg) translateZ(3px)',
            }}
            dir="ltr"
          >
            {/* Outer & Inner Engraved Frame */}
            <div className="absolute inset-[5px] rounded-[4px] border-2 border-[#233227]" />
            <div className="absolute inset-[9px] rounded-[2px] border border-[#2d6a4f]/70" />

            {/* Subtle Vintage Guilloché Texture */}
            <div
              aria-hidden="true"
              className="absolute inset-[10px] opacity-[0.09] pointer-events-none"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(45deg, #1d2720 0px, #1d2720 1px, transparent 1px, transparent 5px), repeating-linear-gradient(-45deg, #2d6a4f 0px, #2d6a4f 1px, transparent 1px, transparent 5px)',
              }}
            />

            {/* Corner Denominations */}
            <span className="absolute top-[7px] left-[10px] font-mono-num text-[11px] font-extrabold leading-none tracking-tighter text-[#1d2720]">
              100
            </span>
            <span className="absolute top-[7px] right-[10px] font-mono-num text-[11px] font-extrabold leading-none tracking-tighter text-[#1d2720]">
              100
            </span>
            <span className="absolute bottom-[7px] left-[10px] font-mono-num text-[11px] font-extrabold leading-none tracking-tighter text-[#225d3e]">
              100
            </span>
            <span className="absolute bottom-[7px] right-[10px] font-mono-num text-[11px] font-extrabold leading-none tracking-tighter text-[#225d3e]">
              100
            </span>

            {/* Center Engraved Reverse Seal */}
            <div className="relative h-full w-full flex flex-col items-center justify-center px-7 py-3 text-center">
              <span className="text-[7px] sm:text-[8px] font-extrabold tracking-[0.18em] uppercase text-[#1d2720]/85">
                THE UNITED STATES OF EGYPT
              </span>

              <div className="my-1 flex items-center justify-center gap-3">
                <div className="h-[1px] w-7 bg-[#233227]/45" />
                <div className="w-11 h-11 rounded-full border-2 border-[#233227] bg-[#e2dec9] flex flex-col items-center justify-center shadow-inner">
                  <span className="font-mono-num text-sm font-extrabold leading-none text-[#1d2720]">
                    ·‿·
                  </span>
                  <span className="font-pixel text-[6px] tracking-widest uppercase text-[#225d3e] mt-0.5">
                    uwallet
                  </span>
                </div>
                <div className="h-[1px] w-7 bg-[#233227]/45" />
              </div>

              <span className="text-[8px] sm:text-[9px] font-extrabold tracking-[0.14em] uppercase text-[#225d3e]">
                ONE HUNDRED UOLLARS
              </span>
            </div>

            {/* Dynamic Specular Sheen & Directional Shading */}
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none"
              style={{
                background: `linear-gradient(112deg, transparent ${100 - sheenOffset - 22}%, rgba(255,255,255,0.22) ${100 - sheenOffset}%, transparent ${100 - sheenOffset + 22}%)`,
              }}
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none bg-black transition-opacity duration-75"
              style={{ opacity: backShade }}
            />
          </div>
        </div>
      </div>

      {/* Grounded Dynamic 3D Floor Shadow */}
      <div
        aria-hidden="true"
        className="h-2.5 rounded-full bg-black/20 dark:bg-black/70 blur-[5px] -mt-2 transition-transform duration-75"
        style={{
          width: Math.round(billWidth * 0.78),
          transform: `scaleX(${shadowScaleX})`,
        }}
      />

      {interactiveHint && (
        <button
          type="button"
          onClick={handleQuickSpin}
          className="text-xs text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white transition-colors cursor-pointer"
        >
          {lang === 'en'
            ? 'Drag to rotate banknote · Tap for quick spin'
            : 'اسحب لتدوير الورقة النقدية · اضغط للدوران السريع'}
        </button>
      )}
    </div>
  );
}

export { Banknote3D as Coin3D };
