import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Volume2 } from 'lucide-react';
import { AppLanguage } from '../types';

export const FIGURE_67_AUDIO_SRC = '/assets/aistudio/67_SQlv2Xv_c54e3df2.mp3';

interface Figure67ThreeDProps {
  size?: number;
  lang?: AppLanguage;
  soundEnabled?: boolean;
  showHint?: boolean;
  allowAction?: boolean;
  onTrigger?: () => void;
  className?: string;
}

function createDigitBadgeTexture(digit: '6' | '7'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 512, 512);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 370px "Arial Black", "Impact", system-ui, sans-serif';
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;

    // Subtle soft drop shadow for 3D legibility
    ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 8;

    ctx.lineWidth = 48;
    ctx.strokeStyle = '#09090b';
    ctx.strokeText(digit, 256, 268);

    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(digit, 256, 268);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 122);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.38)');
    grad.addColorStop(0.5, 'rgba(0, 0, 0, 0.16)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildCartoonHand(
  side: -1 | 1,
  handMat: THREE.Material
): THREE.Group {
  const hand = new THREE.Group();

  // Palm base (palms facing upward/slightly forward)
  const palmGeo = new THREE.SphereGeometry(0.28, 22, 18);
  const palm = new THREE.Mesh(palmGeo, handMat);
  palm.scale.set(1.15, 0.68, 0.88);
  hand.add(palm);

  // Inner wrist cuff
  const wristGeo = new THREE.SphereGeometry(0.18, 16, 14);
  const wrist = new THREE.Mesh(wristGeo, handMat);
  wrist.position.set(-side * 0.16, 0.05, -0.06);
  wrist.scale.set(1.0, 0.72, 0.85);
  hand.add(wrist);

  // Outward thumb (pointing out left/right like shrug emoji)
  const thumbGeo = new THREE.CapsuleGeometry(0.072, 0.23, 8, 14);
  const thumb = new THREE.Mesh(thumbGeo, handMat);
  thumb.position.set(side * 0.31, 0.06, 0.05);
  thumb.rotation.z = side * -1.35;
  thumb.rotation.y = side * -0.18;
  hand.add(thumb);

  // 4 splayed fingers pointing down-forward
  const fingerSpecs = [
    { x: side * 0.19, y: -0.17, z: 0.14, len: 0.24, rz: side * 0.42, rx: 0.45 },
    { x: side * 0.06, y: -0.22, z: 0.17, len: 0.28, rz: side * 0.16, rx: 0.5 },
    { x: -side * 0.08, y: -0.22, z: 0.15, len: 0.26, rz: -side * 0.12, rx: 0.48 },
    { x: -side * 0.2, y: -0.17, z: 0.1, len: 0.21, rz: -side * 0.36, rx: 0.42 },
  ];

  for (const spec of fingerSpecs) {
    const fGeo = new THREE.CapsuleGeometry(0.062, spec.len, 8, 12);
    const finger = new THREE.Mesh(fGeo, handMat);
    finger.position.set(spec.x, spec.y, spec.z);
    finger.rotation.z = spec.rz;
    finger.rotation.x = spec.rx;
    hand.add(finger);
  }

  return hand;
}

export function Figure67ThreeD({
  size = 180,
  lang = 'ar',
  soundEnabled = true,
  showHint = true,
  allowAction = true,
  onTrigger,
  className = '',
}: Figure67ThreeDProps) {
  const isEn = lang === 'en';
  const mountRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const soundEnabledRef = useRef(soundEnabled);
  const allowActionRef = useRef(allowAction);
  const onTriggerRef = useRef(onTrigger);
  const triggerAnimFnRef = useRef<(() => void) | null>(null);

  const [isAnimating, setIsAnimating] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    allowActionRef.current = allowAction;
  }, [allowAction]);

  useEffect(() => {
    onTriggerRef.current = onTrigger;
  }, [onTrigger]);

  useEffect(() => {
    const audio = new Audio(FIGURE_67_AUDIO_SRC);
    audio.preload = 'auto';
    audioRef.current = audio;
    return () => {
      audio.pause();
      audioRef.current = null;
    };
  }, []);

  const playSixSevenAudio = () => {
    if (!soundEnabledRef.current) return;
    try {
      const audio = audioRef.current ?? new Audio(FIGURE_67_AUDIO_SRC);
      audioRef.current = audio;
      audio.currentTime = 0;
      void audio.play().catch(() => undefined);
    } catch {
      // Ignore autoplay errors
    }
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    let pmrem: THREE.PMREMGenerator | null = null;
    let envRT: THREE.WebGLRenderTarget | null = null;
    let envScene: THREE.Scene | null = null;
    let rafId = 0;
    let disposed = false;

    const disposableGeometries: THREE.BufferGeometry[] = [];
    const disposableMaterials: THREE.Material[] = [];
    const disposableTextures: THREE.Texture[] = [];

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const glRendererStr = dbg
      ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) ?? '')
      : '';
    const isSoftwareGl = /SwiftShader|llvmpipe|Microsoft Basic Render Driver/i.test(
      glRendererStr
    );

    const width = container.clientWidth || size;
    const height = container.clientHeight || size;

    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setClearColor(0x000000, 0);

    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    pmrem = new THREE.PMREMGenerator(renderer);
    envScene = new RoomEnvironment();
    envRT = pmrem.fromScene(envScene, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.65;

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.set(0, 0.06, 6.2);
    camera.lookAt(0, -0.02, 0);

    // Three-point studio lighting
    const hemi = new THREE.HemisphereLight('#eef8ff', '#162840', 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#ffffff', 1.85);
    keyLight.position.set(-2.8, 3.8, 4.6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#7dd3fc', 0.85);
    rimLight.position.set(3.1, 1.4, -2.5);
    scene.add(rimLight);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // Materials
    const blueBodyMat = new THREE.MeshPhysicalMaterial({
      color: '#008eff',
      roughness: 0.17,
      metalness: 0.03,
      clearcoat: 0.94,
      clearcoatRoughness: 0.11,
      sheen: 0.2,
      sheenColor: new THREE.Color('#67e8f9'),
    });
    const scleraMat = new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      roughness: 0.14,
      metalness: 0.0,
      clearcoat: 0.85,
      clearcoatRoughness: 0.1,
    });
    const pupilMat = new THREE.MeshStandardMaterial({
      color: '#111827',
      roughness: 0.22,
      metalness: 0.05,
    });
    const catchlightMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
    });
    const browMouthMat = new THREE.MeshStandardMaterial({
      color: '#072a4f',
      roughness: 0.34,
      metalness: 0.05,
    });
    const handMat = new THREE.MeshPhysicalMaterial({
      color: '#f4f7fb',
      roughness: 0.42,
      metalness: 0.02,
      clearcoat: 0.3,
      clearcoatRoughness: 0.35,
    });
    disposableMaterials.push(
      blueBodyMat,
      scleraMat,
      pupilMat,
      catchlightMat,
      browMouthMat,
      handMat
    );

    // Character Head Group
    const headGroup = new THREE.Group();
    rootGroup.add(headGroup);

    const bodyGeo = new THREE.SphereGeometry(0.92, 48, 36);
    disposableGeometries.push(bodyGeo);
    const bodyMesh = new THREE.Mesh(bodyGeo, blueBodyMat);
    headGroup.add(bodyMesh);

    // Eyes (left & right)
    const eyeGeo = new THREE.SphereGeometry(0.29, 28, 22);
    const pupilGeo = new THREE.SphereGeometry(0.115, 22, 18);
    const catchGeo = new THREE.SphereGeometry(0.038, 14, 12);
    disposableGeometries.push(eyeGeo, pupilGeo, catchGeo);

    const leftEyeGroup = new THREE.Group();
    leftEyeGroup.position.set(-0.29, 0.14, 0.77);
    leftEyeGroup.rotation.y = -0.18;
    const leftSclera = new THREE.Mesh(eyeGeo, scleraMat);
    leftSclera.scale.set(0.9, 1.14, 0.42);
    const leftPupil = new THREE.Mesh(pupilGeo, pupilMat);
    leftPupil.position.set(0.045, 0.02, 0.11);
    leftPupil.scale.set(0.95, 1.0, 0.45);
    const leftCatch = new THREE.Mesh(catchGeo, catchlightMat);
    leftCatch.position.set(0.075, 0.065, 0.155);
    leftEyeGroup.add(leftSclera, leftPupil, leftCatch);
    headGroup.add(leftEyeGroup);

    const rightEyeGroup = new THREE.Group();
    rightEyeGroup.position.set(0.29, 0.14, 0.77);
    rightEyeGroup.rotation.y = 0.18;
    const rightSclera = new THREE.Mesh(eyeGeo, scleraMat);
    rightSclera.scale.set(0.9, 1.14, 0.42);
    const rightPupil = new THREE.Mesh(pupilGeo, pupilMat);
    rightPupil.position.set(0.04, 0.025, 0.11);
    rightPupil.scale.set(0.95, 1.0, 0.45);
    const rightCatch = new THREE.Mesh(catchGeo, catchlightMat);
    rightCatch.position.set(0.07, 0.07, 0.155);
    rightEyeGroup.add(rightSclera, rightPupil, rightCatch);
    headGroup.add(rightEyeGroup);

    // Floating tilted eyebrows (matching reference)
    const browGeo = new THREE.BoxGeometry(0.32, 0.065, 0.06);
    disposableGeometries.push(browGeo);
    const leftBrow = new THREE.Mesh(browGeo, browMouthMat);
    leftBrow.position.set(-0.32, 1.05, 0.25);
    leftBrow.rotation.z = 0.24;
    const rightBrow = new THREE.Mesh(browGeo, browMouthMat);
    rightBrow.position.set(0.32, 1.05, 0.25);
    rightBrow.rotation.z = -0.24;
    headGroup.add(leftBrow, rightBrow);

    // Curved puzzled mouth
    const mouthCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.08, -0.26, 0.86),
      new THREE.Vector3(0.2, -0.18, 0.87),
      new THREE.Vector3(0.31, -0.22, 0.83),
    ]);
    const mouthGeo = new THREE.TubeGeometry(mouthCurve, 20, 0.026, 10, false);
    disposableGeometries.push(mouthGeo);
    const mouthMesh = new THREE.Mesh(mouthGeo, browMouthMat);
    headGroup.add(mouthMesh);

    // Left & Right 3D Cartoon Hands
    const leftHand = buildCartoonHand(-1, handMat);
    const leftHandBase = new THREE.Vector3(-1.05, -0.62, 0.22);
    leftHand.position.copy(leftHandBase);
    leftHand.rotation.set(0.08, 0.16, 0.18);
    rootGroup.add(leftHand);

    const rightHand = buildCartoonHand(1, handMat);
    const rightHandBase = new THREE.Vector3(1.05, -0.62, 0.22);
    rightHand.position.copy(rightHandBase);
    rightHand.rotation.set(0.08, -0.16, -0.18);
    rootGroup.add(rightHand);

    leftHand.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        disposableGeometries.push((obj as THREE.Mesh).geometry);
      }
    });
    rightHand.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        disposableGeometries.push((obj as THREE.Mesh).geometry);
      }
    });

    // Floating "6" and "7" Badges
    const tex6 = createDigitBadgeTexture('6');
    const tex7 = createDigitBadgeTexture('7');
    disposableTextures.push(tex6, tex7);

    const badgeGeo = new THREE.PlaneGeometry(0.84, 0.84);
    disposableGeometries.push(badgeGeo);

    const mat6 = new THREE.MeshBasicMaterial({
      map: tex6,
      transparent: true,
      alphaTest: 0.08,
      side: THREE.DoubleSide,
    });
    const mat7 = new THREE.MeshBasicMaterial({
      map: tex7,
      transparent: true,
      alphaTest: 0.08,
      side: THREE.DoubleSide,
    });
    disposableMaterials.push(mat6, mat7);

    const badge6Base = new THREE.Vector3(-1.14, 0.02, 0.26);
    const badge6 = new THREE.Mesh(badgeGeo, mat6);
    badge6.position.copy(badge6Base);
    rootGroup.add(badge6);

    const badge7Base = new THREE.Vector3(1.14, 0.02, 0.26);
    const badge7 = new THREE.Mesh(badgeGeo, mat7);
    badge7.position.copy(badge7Base);
    rootGroup.add(badge7);

    // Contact shadow plane on floor
    const shadowTex = createContactShadowTexture();
    disposableTextures.push(shadowTex);
    const shadowGeo = new THREE.PlaneGeometry(2.6, 1.35);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    });
    disposableGeometries.push(shadowGeo);
    disposableMaterials.push(shadowMat);

    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(0, -1.03, 0);
    scene.add(shadowPlane);

    // Interaction & animation state (kept outside RAF allocations)
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animTimer = 0;
    const ANIM_DURATION = 1.38;
    let yaw = 0;
    let pitch = 0.05;
    let isDragging = false;
    let downX = 0;
    let downY = 0;
    let lastX = 0;
    let lastY = 0;
    let totalDragDist = 0;
    let idleClock = 0;
    let lastTime = performance.now();

    const triggerSixSeven = () => {
      if (!allowActionRef.current) return;
      animTimer = ANIM_DURATION;
      setIsAnimating(true);
      playSixSevenAudio();
      onTriggerRef.current?.();
    };
    triggerAnimFnRef.current = triggerSixSeven;

    const canvas = renderer.domElement;

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      downX = e.clientX;
      downY = e.clientY;
      lastX = e.clientX;
      lastY = e.clientY;
      totalDragDist = 0;
      canvas.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      totalDragDist = Math.max(
        totalDragDist,
        Math.hypot(e.clientX - downX, e.clientY - downY)
      );
      yaw += dx * 0.012;
      pitch = Math.max(-0.48, Math.min(0.48, pitch + dy * 0.008));
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      if (canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
      if (totalDragDist < 8) {
        triggerSixSeven();
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      if (!renderer || disposed) return;
      for (const entry of entries) {
        const w = Math.max(80, Math.floor(entry.contentRect.width));
        const h = Math.max(80, Math.floor(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      }
    });
    resizeObserver.observe(container);

    const animate = (now: number) => {
      if (disposed || !renderer) return;
      rafId = requestAnimationFrame(animate);

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      idleClock += dt;

      if (!isDragging) {
        // Gentle elastic spring back to front-facing angle
        const damp = 1 - Math.exp(-3.4 * dt);
        yaw += (0 - yaw) * damp;
        pitch += (0.04 - pitch) * damp;
      }

      rootGroup.rotation.y = yaw;
      rootGroup.rotation.x = pitch;

      if (animTimer > 0) {
        animTimer = Math.max(0, animTimer - dt);
        if (animTimer === 0) {
          setIsAnimating(false);
        }

        const progress = 1 - animTimer / ANIM_DURATION;
        const envelope = Math.sin(progress * Math.PI);
        // Classic alternating "6-7" juggling hand pumps (~3 cycles)
        const wave = Math.sin(progress * Math.PI * 5.5) * envelope;
        const absBeat = Math.abs(wave);

        const leftDeltaY = wave * 0.34;
        const rightDeltaY = -wave * 0.34;

        leftHand.position.set(
          leftHandBase.x - Math.max(0, wave) * 0.06,
          leftHandBase.y + leftDeltaY,
          leftHandBase.z + Math.max(0, wave) * 0.1
        );
        leftHand.rotation.set(0.08 - wave * 0.25, 0.16, 0.18 + wave * 0.22);

        rightHand.position.set(
          rightHandBase.x + Math.max(0, -wave) * 0.06,
          rightHandBase.y + rightDeltaY,
          rightHandBase.z + Math.max(0, -wave) * 0.1
        );
        rightHand.rotation.set(0.08 + wave * 0.25, -0.16, -0.18 + wave * 0.22);

        // "6" and "7" numbers follow their respective hands with playful pop
        badge6.position.set(
          badge6Base.x - Math.max(0, wave) * 0.05,
          badge6Base.y + leftDeltaY * 1.12,
          badge6Base.z + 0.06
        );
        const s6 = 1 + Math.max(0, wave) * 0.24;
        badge6.scale.set(s6, s6, 1);
        badge6.rotation.z = wave * 0.1;

        badge7.position.set(
          badge7Base.x + Math.max(0, -wave) * 0.05,
          badge7Base.y + rightDeltaY * 1.12,
          badge7Base.z + 0.06
        );
        const s7 = 1 + Math.max(0, -wave) * 0.24;
        badge7.scale.set(s7, s7, 1);
        badge7.rotation.z = wave * 0.1;

        // Expressive head tilt & brow bounce
        headGroup.rotation.z = -wave * 0.13;
        headGroup.position.y = absBeat * 0.07;
        leftBrow.position.y = 1.05 + envelope * 0.08 + Math.max(0, wave) * 0.04;
        rightBrow.position.y = 1.05 + envelope * 0.08 + Math.max(0, -wave) * 0.04;

        const squash = 1 + absBeat * 0.035;
        bodyMesh.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
      } else {
        // Subtle idle float when hardware-accelerated and reduced motion is off
        const idleY =
          !prefersReduced && !isSoftwareGl ? Math.sin(idleClock * 2.1) * 0.03 : 0;
        const idleHand =
          !prefersReduced && !isSoftwareGl ? Math.sin(idleClock * 2.1 - 0.6) * 0.025 : 0;

        headGroup.rotation.z = 0;
        headGroup.position.y = idleY;
        bodyMesh.scale.set(1, 1, 1);

        leftBrow.position.y = 1.05;
        rightBrow.position.y = 1.05;

        leftHand.position.set(leftHandBase.x, leftHandBase.y + idleHand, leftHandBase.z);
        leftHand.rotation.set(0.08, 0.16, 0.18);

        rightHand.position.set(rightHandBase.x, rightHandBase.y - idleHand, rightHandBase.z);
        rightHand.rotation.set(0.08, -0.16, -0.18);

        badge6.position.set(badge6Base.x, badge6Base.y + idleHand * 1.1, badge6Base.z);
        badge6.scale.set(1, 1, 1);
        badge6.rotation.z = 0;

        badge7.position.set(badge7Base.x, badge7Base.y - idleHand * 1.1, badge7Base.z);
        badge7.scale.set(1, 1, 1);
        badge7.rotation.z = 0;
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      triggerAnimFnRef.current = null;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);

      for (const g of disposableGeometries) g.dispose();
      for (const m of disposableMaterials) m.dispose();
      for (const t of disposableTextures) t.dispose();

      envRT?.dispose();
      pmrem?.dispose();
      if (renderer) {
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      }
    };
  }, [size]);

  return (
    <div className={`inline-flex flex-col items-center gap-1.5 select-none ${className}`}>
      <div
        role="button"
        tabIndex={0}
        aria-label={
          isEn
            ? '3D 67 character — click or press Enter for 67 motion'
            : 'مجسم 67 ثلاثي الأبعاد — اضغط لتشغيل حركة 67'
        }
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            triggerAnimFnRef.current?.();
          }
        }}
        onClick={() => {
          if (webglFailed && allowActionRef.current) {
            setIsAnimating(true);
            playSixSevenAudio();
            onTriggerRef.current?.();
            window.setTimeout(() => setIsAnimating(false), 1200);
          }
        }}
        style={{ width: size, height: Math.round(size * 0.86) }}
        className={`relative rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
          allowAction ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'
        }`}
      >
        {!webglFailed ? (
          <div ref={mountRef} className="w-full h-full" />
        ) : (
          <img
            src="/assets/aistudio/d183207edbf477d3a371ca7f57a3ca9f_9b916041.jpg"
            alt="67 3D character"
            className={`w-full h-full object-contain transition-transform duration-300 ${
              isAnimating ? 'scale-105 -rotate-3' : ''
            }`}
          />
        )}
      </div>

      {showHint && allowAction && (
        <button
          type="button"
          onClick={() => triggerAnimFnRef.current?.()}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800/60 text-[11px] font-bold text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/50 transition-colors cursor-pointer"
        >
          <Volume2 className={`w-3.5 h-3.5 ${isAnimating ? 'animate-pulse' : ''}`} />
          <span>{isEn ? 'Tap for 67!' : 'اضغط لحركة 67!'}</span>
        </button>
      )}
    </div>
  );
}
