import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Crosshair,
  Gamepad2,
  Minimize2,
  RotateCcw,
  Shield,
  Skull,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { playSoundEffect } from '../storage';
import { AppLanguage } from '../types';

interface KillermanGameProps {
  lang?: AppLanguage;
  soundEnabled?: boolean;
  gameReward?: number;
  isFullscreen?: boolean;
  isLandscapeRotated?: boolean;
  onExitFullscreen?: () => void;
  onWinGame: (gameName: string) => void;
}

type WeaponId = 'rifle' | 'pistol';
type MatchStatus = 'ready' | 'playing' | 'won' | 'lost';

interface WeaponSpec {
  id: WeaponId;
  name: string;
  magSize: number;
  reserveMax: number;
  damage: number;
  fireInterval: number; // seconds
  reloadTime: number; // seconds
  recoilKick: number;
  spread: number;
  auto: boolean;
}

const WEAPONS: Record<WeaponId, WeaponSpec> = {
  rifle: {
    id: 'rifle',
    name: 'AK-47',
    magSize: 30,
    reserveMax: 90,
    damage: 36,
    fireInterval: 0.115,
    reloadTime: 1.45,
    recoilKick: 0.045,
    spread: 0.014,
    auto: true,
  },
  pistol: {
    id: 'pistol',
    name: 'USP-S',
    magSize: 12,
    reserveMax: 48,
    damage: 45,
    fireInterval: 0.24,
    reloadTime: 1.1,
    recoilKick: 0.032,
    spread: 0.008,
    auto: false,
  },
};

interface AabbObstacle {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
}

interface BotState {
  id: number;
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  muzzleFlash: THREE.Mesh;
  hp: number;
  maxHp: number;
  alive: boolean;
  dyingTimer: number;
  speed: number;
  shootCooldown: number;
  strafeDir: number;
  strafeTimer: number;
  walkPhase: number;
  hitFlashTimer: number;
  losTimer: number;
  hasLOS: boolean;
}

interface TracerBeam {
  mesh: THREE.Mesh;
  ttl: number;
}

interface ImpactParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  ttl: number;
}

interface KillFeedEntry {
  id: number;
  text: string;
  headshot: boolean;
}

interface RadarBlip {
  x: number; // normalized -1..1 relative to player forward/right
  y: number;
}

interface HudState {
  status: MatchStatus;
  hp: number;
  armor: number;
  weapon: WeaponId;
  ammo: Record<WeaponId, { mag: number; reserve: number }>;
  reloading: boolean;
  kills: number;
  headshots: number;
  enemiesAlive: number;
  totalEnemies: number;
  roundTime: number;
  hitMarker: 'none' | 'body' | 'head';
  damageFlash: number;
  pointerLocked: boolean;
  killFeed: KillFeedEntry[];
  radarBlips: RadarBlip[];
  wins: number;
  losses: number;
}

// Pre-allocated scratch math helpers (zero per-frame GC allocations)
const _vecForward = new THREE.Vector3();
const _vecRight = new THREE.Vector3();
const _vecDir = new THREE.Vector3();
const _vecTarget = new THREE.Vector3();
const _vecStart = new THREE.Vector3();
const _vecUp = new THREE.Vector3(0, 1, 0);
const _rayOrigin = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _eulerCam = new THREE.Euler(0, 0, 0, 'YXZ');

const ARENA_HALF = 26;
const PLAYER_EYE_HEIGHT = 1.68;
const PLAYER_CROUCH_HEIGHT = 1.15;
const PLAYER_RADIUS = 0.55;
const ENEMIES_PER_ROUND = 5;

let fpsAudioCtx: AudioContext | null = null;
let cachedNoiseBuffer: AudioBuffer | null = null;

function getGunNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (cachedNoiseBuffer && cachedNoiseBuffer.sampleRate === ctx.sampleRate) {
    return cachedNoiseBuffer;
  }
  const dur = 0.14;
  const bufSize = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufSize; i += 1) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.32));
  }
  cachedNoiseBuffer = buffer;
  return buffer;
}

function playFpsSound(kind: 'rifle' | 'pistol' | 'hit' | 'headshot' | 'reload' | 'hurt', enabled: boolean) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!fpsAudioCtx) {
      fpsAudioCtx = new AudioCtx();
    }
    if (fpsAudioCtx.state === 'suspended') {
      void fpsAudioCtx.resume();
    }
    const ctx = fpsAudioCtx;
    const now = ctx.currentTime;

    if (kind === 'rifle' || kind === 'pistol') {
      const dur = kind === 'rifle' ? 0.11 : 0.08;
      const noise = ctx.createBufferSource();
      noise.buffer = getGunNoiseBuffer(ctx);

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(kind === 'rifle' ? 1100 : 1700, now);
      filter.Q.value = 0.9;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(kind === 'rifle' ? 0.24 : 0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + dur);

      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(kind === 'rifle' ? 150 : 210, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.06);
      oscGain.gain.setValueAtTime(0.18, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      osc.connect(oscGain);
      oscGain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.07);
      return;
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    if (kind === 'headshot') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1480, now);
      osc.frequency.exponentialRampToValueAtTime(1920, now + 0.06);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.13);
    } else if (kind === 'hit') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.045);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.055);
    } else if (kind === 'reload') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.setValueAtTime(520, now + 0.08);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (kind === 'hurt') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(135, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.09);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.11);
    }
  } catch {
    // Ignore audio context blocks
  }
}

function createProceduralSandTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#c8b08a';
  ctx.fillRect(0, 0, 512, 512);

  // Grit speckle
  for (let i = 0; i < 4200; i += 1) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = Math.random() > 0.5 ? 'rgba(255,245,225,0.16)' : 'rgba(90,72,48,0.16)';
    ctx.fillStyle = v;
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle paved slab grid
  ctx.strokeStyle = 'rgba(84,68,46,0.22)';
  ctx.lineWidth = 3;
  for (let g = 0; g <= 512; g += 128) {
    ctx.beginPath();
    ctx.moveTo(g, 0);
    ctx.lineTo(g, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, g);
    ctx.lineTo(512, g);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createProceduralWallTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#b99f77';
  ctx.fillRect(0, 0, 512, 512);

  // Masonry blocks
  ctx.strokeStyle = 'rgba(72,58,40,0.32)';
  ctx.lineWidth = 3;
  const rows = 8;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r += 1) {
    const y = r * rowH;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
    const offset = r % 2 === 0 ? 0 : 64;
    for (let x = offset; x < 512; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + rowH);
      ctx.stroke();
    }
  }

  // Subtle weathering gradient near bottom
  const grad = ctx.createLinearGradient(0, 340, 0, 512);
  grad.addColorStop(0, 'rgba(60,48,32,0)');
  grad.addColorStop(1, 'rgba(60,48,32,0.28)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 340, 512, 172);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createProceduralCrateTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#8b663f';
  ctx.fillRect(0, 0, 256, 256);

  // Planks
  ctx.strokeStyle = '#4e371f';
  ctx.lineWidth = 4;
  for (let y = 32; y < 256; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  // Outer frame + diagonal brace
  ctx.lineWidth = 18;
  ctx.strokeStyle = '#6f5030';
  ctx.strokeRect(9, 9, 238, 238);
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(16, 16);
  ctx.lineTo(240, 240);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createProceduralContainerTexture(
  baseHex: string,
  stripeHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Vertical corrugation ribs
  for (let x = 0; x < 256; x += 16) {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(x, 0, 6, 256);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(x + 6, 0, 3, 256);
  }

  ctx.fillStyle = stripeHex;
  ctx.fillRect(0, 18, 256, 14);
  ctx.fillRect(0, 224, 256, 14);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function buildFirstPersonRifle(): { group: THREE.Group; muzzleFlash: THREE.Mesh } {
  const group = new THREE.Group();

  const darkSteel = new THREE.MeshStandardMaterial({
    color: 0x22252a,
    roughness: 0.3,
    metalness: 0.85,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x734423,
    roughness: 0.72,
    metalness: 0.06,
  });
  const polymerMat = new THREE.MeshStandardMaterial({
    color: 0x16171a,
    roughness: 0.8,
    metalness: 0.12,
  });
  const gloveMat = new THREE.MeshStandardMaterial({
    color: 0x2c2f36,
    roughness: 0.88,
    metalness: 0.04,
  });

  // Main receiver
  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.08, 0.34), darkSteel);
  group.add(receiver);

  // Wooden stock
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.075, 0.24), woodMat);
  stock.position.set(0, -0.025, 0.26);
  stock.rotation.x = 0.12;
  group.add(stock);

  // Handguard (wood)
  const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.064, 0.22), woodMat);
  handguard.position.set(0, -0.004, -0.26);
  group.add(handguard);

  // Barrel & gas tube
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 10), darkSteel);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.01, -0.44);
  group.add(barrel);

  const gasTube = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.22, 8), darkSteel);
  gasTube.rotation.x = Math.PI / 2;
  gasTube.position.set(0, 0.032, -0.26);
  group.add(gasTube);

  // Front sight post
  const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.042, 0.018), darkSteel);
  frontSight.position.set(0, 0.035, -0.58);
  group.add(frontSight);

  // Curved Magazine
  const mag = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.19, 0.068), polymerMat);
  mag.position.set(0, -0.12, -0.06);
  mag.rotation.x = 0.25;
  group.add(mag);

  // Pistol grip
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.05), polymerMat);
  grip.position.set(0, -0.09, 0.1);
  grip.rotation.x = -0.28;
  group.add(grip);

  // Tactical gloved hands
  const triggerHand = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.075, 0.09), gloveMat);
  triggerHand.position.set(0.008, -0.075, 0.12);
  group.add(triggerHand);

  const supportHand = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.068, 0.11), gloveMat);
  supportHand.position.set(-0.012, -0.042, -0.24);
  group.add(supportHand);

  // Muzzle flash star
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xffc145,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
  });
  const muzzleFlash = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), flashMat);
  muzzleFlash.scale.set(1.2, 1.2, 2.2);
  muzzleFlash.position.set(0, 0.012, -0.68);
  muzzleFlash.visible = false;
  group.add(muzzleFlash);

  return { group, muzzleFlash };
}

function buildFirstPersonPistol(): { group: THREE.Group; muzzleFlash: THREE.Mesh } {
  const group = new THREE.Group();
  const slideMat = new THREE.MeshStandardMaterial({
    color: 0x262930,
    roughness: 0.25,
    metalness: 0.88,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x15171a,
    roughness: 0.78,
    metalness: 0.14,
  });
  const suppressorMat = new THREE.MeshStandardMaterial({
    color: 0x1d2024,
    roughness: 0.42,
    metalness: 0.75,
  });
  const gloveMat = new THREE.MeshStandardMaterial({
    color: 0x2c2f36,
    roughness: 0.88,
    metalness: 0.04,
  });

  const slide = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.046, 0.22), slideMat);
  group.add(slide);

  const lower = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.025, 0.19), frameMat);
  lower.position.set(0, -0.026, 0.01);
  group.add(lower);

  const suppressor = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.18, 12), suppressorMat);
  suppressor.rotation.x = Math.PI / 2;
  suppressor.position.set(0, 0.002, -0.19);
  group.add(suppressor);

  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.115, 0.052), frameMat);
  grip.position.set(0, -0.08, 0.072);
  grip.rotation.x = -0.22;
  group.add(grip);

  const hand = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.085, 0.095), gloveMat);
  hand.position.set(0, -0.075, 0.075);
  group.add(hand);

  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xffd26a,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });
  const muzzleFlash = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), flashMat);
  muzzleFlash.position.set(0, 0.005, -0.31);
  muzzleFlash.visible = false;
  group.add(muzzleFlash);

  return { group, muzzleFlash };
}

interface SharedBotAssets {
  legGeo: THREE.BoxGeometry;
  torsoGeo: THREE.BoxGeometry;
  chestRigGeo: THREE.BoxGeometry;
  armGeo: THREE.BoxGeometry;
  headGeo: THREE.BoxGeometry;
  visorGeo: THREE.BoxGeometry;
  rifleGeo: THREE.BoxGeometry;
  flashGeo: THREE.OctahedronGeometry;
  trousersMat: THREE.MeshStandardMaterial;
  vestMat: THREE.MeshStandardMaterial;
  strapMat: THREE.MeshStandardMaterial;
  hoodMat: THREE.MeshStandardMaterial;
  visorMat: THREE.MeshStandardMaterial;
  gunMat: THREE.MeshStandardMaterial;
  flashMat: THREE.MeshBasicMaterial;
}

function createSharedBotAssets(): SharedBotAssets {
  return {
    legGeo: new THREE.BoxGeometry(0.22, 0.82, 0.24),
    torsoGeo: new THREE.BoxGeometry(0.54, 0.68, 0.32),
    chestRigGeo: new THREE.BoxGeometry(0.57, 0.34, 0.36),
    armGeo: new THREE.BoxGeometry(0.16, 0.56, 0.18),
    headGeo: new THREE.BoxGeometry(0.32, 0.34, 0.32),
    visorGeo: new THREE.BoxGeometry(0.26, 0.1, 0.06),
    rifleGeo: new THREE.BoxGeometry(0.08, 0.1, 0.66),
    flashGeo: new THREE.OctahedronGeometry(0.11, 0),
    trousersMat: new THREE.MeshStandardMaterial({ color: 0x3b352c, roughness: 0.85, metalness: 0.05 }),
    vestMat: new THREE.MeshStandardMaterial({ color: 0x2b3629, roughness: 0.78, metalness: 0.12 }),
    strapMat: new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.6, metalness: 0.3 }),
    hoodMat: new THREE.MeshStandardMaterial({ color: 0x202226, roughness: 0.88, metalness: 0.04 }),
    visorMat: new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.2, metalness: 0.65 }),
    gunMat: new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.32, metalness: 0.85 }),
    flashMat: new THREE.MeshBasicMaterial({ color: 0xffb732, transparent: true, opacity: 0.9 }),
  };
}

function buildEnemyBot(id: number, assets: SharedBotAssets): BotState {
  const group = new THREE.Group();

  const tagMesh = (mesh: THREE.Mesh, isHead = false, castsShadow = false) => {
    mesh.castShadow = castsShadow;
    mesh.receiveShadow = false;
    mesh.userData.enemyId = id;
    mesh.userData.isHead = isHead;
  };

  // Boots + Legs (bottom-center pivot at y=0)
  const leftLeg = new THREE.Mesh(assets.legGeo, assets.trousersMat);
  leftLeg.position.set(-0.15, 0.41, 0);
  tagMesh(leftLeg, false, true);
  group.add(leftLeg);

  const rightLeg = new THREE.Mesh(assets.legGeo, assets.trousersMat);
  rightLeg.position.set(0.15, 0.41, 0);
  tagMesh(rightLeg, false, true);
  group.add(rightLeg);

  // Tactical Torso & Chest Rig
  const torso = new THREE.Mesh(assets.torsoGeo, assets.vestMat);
  torso.position.set(0, 1.16, 0);
  tagMesh(torso, false, true);
  group.add(torso);

  const chestRig = new THREE.Mesh(assets.chestRigGeo, assets.strapMat);
  chestRig.position.set(0, 1.15, 0.01);
  tagMesh(chestRig);
  group.add(chestRig);

  // Shoulders / Arms
  const leftArm = new THREE.Mesh(assets.armGeo, assets.vestMat);
  leftArm.position.set(-0.35, 1.18, 0.14);
  leftArm.rotation.x = -0.75;
  tagMesh(leftArm);
  group.add(leftArm);

  const rightArm = new THREE.Mesh(assets.armGeo, assets.vestMat);
  rightArm.position.set(0.32, 1.18, 0.18);
  rightArm.rotation.x = -1.05;
  tagMesh(rightArm);
  group.add(rightArm);

  // Head + Tactical Visor (Headshot Hitbox!)
  const head = new THREE.Mesh(assets.headGeo, assets.hoodMat);
  head.position.set(0, 1.69, 0);
  tagMesh(head, true);
  group.add(head);

  const visor = new THREE.Mesh(assets.visorGeo, assets.visorMat);
  visor.position.set(0, 1.71, 0.15);
  tagMesh(visor, true);
  group.add(visor);

  // Enemy Carbine
  const rifle = new THREE.Mesh(assets.rifleGeo, assets.gunMat);
  rifle.position.set(0.22, 1.24, 0.42);
  tagMesh(rifle);
  group.add(rifle);

  const muzzleFlash = new THREE.Mesh(assets.flashGeo, assets.flashMat);
  muzzleFlash.position.set(0.22, 1.26, 0.78);
  muzzleFlash.visible = false;
  group.add(muzzleFlash);

  return {
    id,
    group,
    leftLeg,
    rightLeg,
    muzzleFlash,
    hp: 100,
    maxHp: 100,
    alive: true,
    dyingTimer: 0,
    speed: 3.1 + (id % 3) * 0.45,
    shootCooldown: 0.9 + Math.random() * 1.1,
    strafeDir: id % 2 === 0 ? 1 : -1,
    strafeTimer: 1.5 + Math.random() * 1.5,
    walkPhase: Math.random() * Math.PI * 2,
    hitFlashTimer: 0,
    losTimer: (id % 5) * 0.025,
    hasLOS: false,
  };
}

function resolveCircleAabb(
  x: number,
  z: number,
  radius: number,
  obstacles: AabbObstacle[],
  arenaHalf: number
): { x: number; z: number } {
  let nx = THREE.MathUtils.clamp(x, -arenaHalf + radius, arenaHalf - radius);
  let nz = THREE.MathUtils.clamp(z, -arenaHalf + radius, arenaHalf - radius);

  for (const box of obstacles) {
    const closestX = THREE.MathUtils.clamp(nx, box.minX, box.maxX);
    const closestZ = THREE.MathUtils.clamp(nz, box.minZ, box.maxZ);
    const dx = nx - closestX;
    const dz = nz - closestZ;
    const distSq = dx * dx + dz * dz;
    if (distSq < radius * radius) {
      if (distSq > 0.00001) {
        const dist = Math.sqrt(distSq);
        const push = radius - dist;
        nx += (dx / dist) * push;
        nz += (dz / dist) * push;
      } else {
        // Inside AABB center fallback push out along shallowest axis
        const penLeft = Math.abs(nx - box.minX);
        const penRight = Math.abs(box.maxX - nx);
        const penTop = Math.abs(nz - box.minZ);
        const penBot = Math.abs(box.maxZ - nz);
        const minPen = Math.min(penLeft, penRight, penTop, penBot);
        if (minPen === penLeft) nx = box.minX - radius;
        else if (minPen === penRight) nx = box.maxX + radius;
        else if (minPen === penTop) nz = box.minZ - radius;
        else nz = box.maxZ + radius;
      }
    }
  }
  return { x: nx, z: nz };
}

export function KillermanGame({
  lang = 'ar',
  soundEnabled = true,
  gameReward = 5,
  isFullscreen = false,
  isLandscapeRotated = false,
  onExitFullscreen,
  onWinGame,
}: KillermanGameProps) {
  const isEn = lang === 'en';
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [localSound, setLocalSound] = useState(soundEnabled);
  const [showTouchControls, setShowTouchControls] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      'ontouchstart' in window ||
      (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0) ||
      Boolean(window.matchMedia?.('(pointer: coarse)').matches)
    );
  });

  useEffect(() => {
    setLocalSound(soundEnabled);
  }, [soundEnabled]);

  const soundRef = useRef(localSound);
  soundRef.current = localSound;
  const onWinRef = useRef(onWinGame);
  onWinRef.current = onWinGame;
  const isEnRef = useRef(isEn);
  isEnRef.current = isEn;
  const landscapeRef = useRef(isLandscapeRotated);
  landscapeRef.current = isLandscapeRotated;

  const [hud, setHud] = useState<HudState>({
    status: 'ready',
    hp: 100,
    armor: 50,
    weapon: 'rifle',
    ammo: {
      rifle: { mag: 30, reserve: 90 },
      pistol: { mag: 12, reserve: 48 },
    },
    reloading: false,
    kills: 0,
    headshots: 0,
    enemiesAlive: ENEMIES_PER_ROUND,
    totalEnemies: ENEMIES_PER_ROUND,
    roundTime: 0,
    hitMarker: 'none',
    damageFlash: 0,
    pointerLocked: false,
    killFeed: [],
    radarBlips: [],
    wins: 0,
    losses: 0,
  });

  // Mutable engine control refs so Three.js loop never restarts on HUD updates
  const engineRef = useRef<{
    status: MatchStatus;
    hp: number;
    armor: number;
    weapon: WeaponId;
    ammo: Record<WeaponId, { mag: number; reserve: number }>;
    reloadingTimer: number;
    fireCooldown: number;
    isFiring: boolean;
    recoilPitch: number;
    recoilKick: number;
    yaw: number;
    pitch: number;
    pos: THREE.Vector3;
    velY: number;
    onGround: boolean;
    crouching: boolean;
    walkPhase: number;
    kills: number;
    headshots: number;
    roundTime: number;
    hitMarkerTimer: number;
    hitMarkerKind: 'none' | 'body' | 'head';
    damageFlash: number;
    muzzleLightTimer: number;
    wins: number;
    losses: number;
    killFeed: KillFeedEntry[];
    nextFeedId: number;
    keys: Record<string, boolean>;
    joyMove: { x: number; y: number };
    pointerLocked: boolean;
    hudSyncTimer: number;
    startRoundFn?: () => void;
    switchWeaponFn?: (w: WeaponId) => void;
    reloadFn?: () => void;
    triggerShootFn?: () => void;
  }>({
    status: 'ready',
    hp: 100,
    armor: 50,
    weapon: 'rifle',
    ammo: {
      rifle: { mag: 30, reserve: 90 },
      pistol: { mag: 12, reserve: 48 },
    },
    reloadingTimer: 0,
    fireCooldown: 0,
    isFiring: false,
    recoilPitch: 0,
    recoilKick: 0,
    yaw: 0,
    pitch: 0,
    pos: new THREE.Vector3(0, PLAYER_EYE_HEIGHT, 19),
    velY: 0,
    onGround: true,
    crouching: false,
    walkPhase: 0,
    kills: 0,
    headshots: 0,
    roundTime: 0,
    hitMarkerTimer: 0,
    hitMarkerKind: 'none',
    damageFlash: 0,
    muzzleLightTimer: 0,
    wins: 0,
    losses: 0,
    killFeed: [],
    nextFeedId: 1,
    keys: {},
    joyMove: { x: 0, y: 0 },
    pointerLocked: false,
    hudSyncTimer: 0,
  });

  // Touch joystick & touch look tracking
  const joyRef = useRef<{ activeId: number | null; startX: number; startY: number }>({
    activeId: null,
    startX: 0,
    startY: 0,
  });
  const joyKnobElRef = useRef<HTMLDivElement | null>(null);
  const aimTouchRef = useRef<{ activeId: number | null; lastX: number; lastY: number }>({
    activeId: null,
    lastX: 0,
    lastY: 0,
  });

  const startRound = useCallback(() => {
    engineRef.current.startRoundFn?.();
  }, []);

  const switchWeapon = useCallback((w: WeaponId) => {
    engineRef.current.switchWeaponFn?.(w);
  }, []);

  const triggerReload = useCallback(() => {
    engineRef.current.reloadFn?.();
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL via renderer string
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2') || probe.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const isCoarseMobile =
      'ontouchstart' in window ||
      (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0) ||
      Boolean(window.matchMedia?.('(pointer: coarse)').matches);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl && !isCoarseMobile,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(
        isEnRef.current
          ? '3D WebGL is unavailable on this device.'
          : 'تعذر تشغيل محرك الرسوميات ثلاثي الأبعاد (WebGL) على هذا الجهاز.'
      );
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    // Cap pixel ratio sharply on mobile GPUs to keep 60fps smooth in fullscreen
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, isCoarseMobile ? 1.25 : 1.75)
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = isCoarseMobile ? THREE.BasicShadowMap : THREE.PCFShadowMap;

    const initW = Math.max(300, container.clientWidth);
    const initH = Math.max(240, container.clientHeight);
    let lastRenderW = initW;
    let lastRenderH = initH;
    renderer.setSize(initW, initH);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    const onContextRestored = () => {
      setWebglError(null);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    const horizonHex = 0xd6cab6;
    scene.background = new THREE.Color(horizonHex);
    scene.fog = new THREE.FogExp2(horizonHex, 0.013);

    const camera = new THREE.PerspectiveCamera(72, initW / initH, 0.08, 220);
    camera.rotation.order = 'YXZ';
    scene.add(camera);

    // Studio Environment Reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // Three-point warm/cool desert daylight lighting
    const hemiLight = new THREE.HemisphereLight(0xc2e2ff, 0x876c48, 0.85);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff1d6, 1.85);
    sunLight.position.set(22, 34, 16);
    sunLight.castShadow = !isSoftwareGl;
    const shadowSize = isCoarseMobile ? 512 : 1024;
    sunLight.shadow.mapSize.set(shadowSize, shadowSize);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 90;
    sunLight.shadow.camera.left = -32;
    sunLight.shadow.camera.right = 32;
    sunLight.shadow.camera.top = 32;
    sunLight.shadow.camera.bottom = -32;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0xa3c9ff, 0.45);
    rimLight.position.set(-20, 12, -24);
    scene.add(rimLight);

    // Track disposable textures/geometries/materials
    const disposables: Array<{ dispose: () => void }> = [envTex];
    const maxAniso = isCoarseMobile ? Math.min(4, renderer.capabilities.getMaxAnisotropy()) : renderer.capabilities.getMaxAnisotropy();

    const sandTex = createProceduralSandTexture(maxAniso);
    const wallTex = createProceduralWallTexture(maxAniso);
    const crateTex = createProceduralCrateTexture(maxAniso);
    const greenContainerTex = createProceduralContainerTexture('#3b4f3a', '#d4a33b', maxAniso);
    const rustContainerTex = createProceduralContainerTexture('#6b3b2e', '#d6d3cb', maxAniso);
    disposables.push(sandTex, wallTex, crateTex, greenContainerTex, rustContainerTex);

    // Extended Desert Ground & Courtyard Floor (no empty void edge)
    const outerDesertMat = new THREE.MeshStandardMaterial({
      color: 0xc5af8b,
      roughness: 0.95,
      metalness: 0.0,
    });
    const outerDesert = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), outerDesertMat);
    outerDesert.rotation.x = -Math.PI / 2;
    outerDesert.position.y = -0.02;
    outerDesert.receiveShadow = true;
    scene.add(outerDesert);

    const courtyardMat = new THREE.MeshStandardMaterial({
      map: sandTex,
      roughness: 0.88,
      metalness: 0.02,
    });
    const courtyard = new THREE.Mesh(new THREE.PlaneGeometry(ARENA_HALF * 2, ARENA_HALF * 2), courtyardMat);
    courtyard.rotation.x = -Math.PI / 2;
    courtyard.receiveShadow = true;
    scene.add(courtyard);
    disposables.push(outerDesert.geometry, outerDesertMat, courtyard.geometry, courtyardMat);

    // Distant sandstone mesas around outer horizon
    const mesaMat = new THREE.MeshStandardMaterial({
      color: 0xb1946d,
      roughness: 0.92,
      metalness: 0.0,
    });
    disposables.push(mesaMat);
    for (let i = 0; i < 14; i += 1) {
      const ang = (i / 14) * Math.PI * 2;
      const dist = 54 + (i % 3) * 14;
      const w = 14 + (i % 4) * 6;
      const h = 8 + (i % 5) * 4;
      const mesaGeo = new THREE.BoxGeometry(w, h, 10 + (i % 3) * 5);
      const mesa = new THREE.Mesh(mesaGeo, mesaMat);
      mesa.position.set(Math.cos(ang) * dist, h / 2 - 0.1, Math.sin(ang) * dist);
      mesa.rotation.y = ang + 0.4;
      scene.add(mesa);
      disposables.push(mesaGeo);
    }

    // Perimeter Compound Walls & Tactical Cover AABBs
    const obstacles: AabbObstacle[] = [];
    const shootableWorldMeshes: THREE.Object3D[] = [courtyard];

    const wallMat = new THREE.MeshStandardMaterial({
      map: wallTex,
      roughness: 0.86,
      metalness: 0.04,
    });
    const crateMat = new THREE.MeshStandardMaterial({
      map: crateTex,
      roughness: 0.84,
      metalness: 0.05,
    });
    const greenContMat = new THREE.MeshStandardMaterial({
      map: greenContainerTex,
      roughness: 0.42,
      metalness: 0.65,
    });
    const rustContMat = new THREE.MeshStandardMaterial({
      map: rustContainerTex,
      roughness: 0.46,
      metalness: 0.6,
    });
    disposables.push(wallMat, crateMat, greenContMat, rustContMat);

    const addBoxObstacle = (
      x: number,
      z: number,
      w: number,
      h: number,
      d: number,
      mat: THREE.Material
    ) => {
      const geo = new THREE.BoxGeometry(w, h, d);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, h / 2, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
      shootableWorldMeshes.push(mesh);
      disposables.push(geo);
      obstacles.push({
        minX: x - w / 2,
        maxX: x + w / 2,
        minZ: z - d / 2,
        maxZ: z + d / 2,
        height: h,
      });
    };

    // Compound perimeter walls (slightly open top for sky light)
    addBoxObstacle(0, -ARENA_HALF - 0.5, ARENA_HALF * 2 + 2, 5.2, 1, wallMat);
    addBoxObstacle(0, ARENA_HALF + 0.5, ARENA_HALF * 2 + 2, 5.2, 1, wallMat);
    addBoxObstacle(-ARENA_HALF - 0.5, 0, 1, 5.2, ARENA_HALF * 2, wallMat);
    addBoxObstacle(ARENA_HALF + 0.5, 0, 1, 5.2, ARENA_HALF * 2, wallMat);

    // Tactical Counter-Strike style Mid, A-Long & B-Site Containers & Crates
    // Center Mid Double-Stack Crates
    addBoxObstacle(0, 0, 3.2, 2.2, 3.2, crateMat);
    addBoxObstacle(0.4, 0, 1.8, 3.8, 1.8, crateMat);

    // Left Lane Containers & Sandstone Archway Pillars
    addBoxObstacle(-10.5, -5.5, 3.0, 3.0, 7.2, greenContMat);
    addBoxObstacle(-12.5, 7.5, 5.5, 2.8, 2.8, wallMat);
    addBoxObstacle(-18.5, -12, 2.6, 2.1, 2.6, crateMat);
    addBoxObstacle(-6.5, 11.5, 2.4, 2.1, 2.4, crateMat);

    // Right Lane Containers & Sandstone Cover
    addBoxObstacle(11, 4.5, 3.0, 3.0, 7.2, rustContMat);
    addBoxObstacle(12, -8.5, 5.8, 2.9, 2.6, wallMat);
    addBoxObstacle(18.5, 12.5, 2.6, 2.1, 2.6, crateMat);
    addBoxObstacle(6.5, -13, 2.4, 2.1, 2.4, crateMat);

    // Spawn Protection Walls (CT Start & T Spawn Backline)
    addBoxObstacle(-4.5, 14.5, 3.4, 2.3, 1.4, wallMat);
    addBoxObstacle(4.5, 14.5, 3.4, 2.3, 1.4, wallMat);
    addBoxObstacle(-5.5, -16, 4.0, 2.6, 1.6, wallMat);
    addBoxObstacle(5.5, -16, 4.0, 2.6, 1.6, wallMat);

    // Viewmodel Weapons mounted to Camera
    const weaponRig = new THREE.Group();
    camera.add(weaponRig);

    const rifleVm = buildFirstPersonRifle();
    rifleVm.group.position.set(0.24, -0.22, -0.34);
    weaponRig.add(rifleVm.group);

    const pistolVm = buildFirstPersonPistol();
    pistolVm.group.position.set(0.23, -0.21, -0.36);
    pistolVm.group.visible = false;
    weaponRig.add(pistolVm.group);

    const muzzleLight = new THREE.PointLight(0xffb547, 0, 8, 2);
    muzzleLight.position.set(0.24, -0.15, -0.85);
    camera.add(muzzleLight);

    // Enemy Bots
    const spawnPoints: Array<[number, number]> = [
      [-15, -19],
      [15, -19],
      [0, -21],
      [-16, -2],
      [16, -2],
      [-8, -9],
      [9, -11],
    ];

    const botAssets = createSharedBotAssets();
    disposables.push(
      botAssets.legGeo,
      botAssets.torsoGeo,
      botAssets.chestRigGeo,
      botAssets.armGeo,
      botAssets.headGeo,
      botAssets.visorGeo,
      botAssets.rifleGeo,
      botAssets.flashGeo,
      botAssets.trousersMat,
      botAssets.vestMat,
      botAssets.strapMat,
      botAssets.hoodMat,
      botAssets.visorMat,
      botAssets.gunMat,
      botAssets.flashMat
    );

    // Pre-allocated pooled tracers & impact particles (zero runtime geometry/material allocs)
    const unitTracerGeo = new THREE.CylinderGeometry(0.015, 0.015, 1, 5);
    unitTracerGeo.rotateX(Math.PI / 2);
    const playerTracerMat = new THREE.MeshBasicMaterial({ color: 0xffe28a, transparent: true, opacity: 0.78 });
    const botTracerMat = new THREE.MeshBasicMaterial({ color: 0xff6b4a, transparent: true, opacity: 0.78 });
    const particleGeo = new THREE.BoxGeometry(0.07, 0.07, 0.07);
    const particleSandMat = new THREE.MeshBasicMaterial({ color: 0xd4be98 });
    const particleBloodMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const particleGoldMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    disposables.push(
      unitTracerGeo,
      playerTracerMat,
      botTracerMat,
      particleGeo,
      particleSandMat,
      particleBloodMat,
      particleGoldMat
    );

    let bots: BotState[] = [];
    const tracerPool: TracerBeam[] = Array.from({ length: 16 }, () => {
      const mesh = new THREE.Mesh(unitTracerGeo, playerTracerMat);
      mesh.visible = false;
      mesh.frustumCulled = false;
      scene.add(mesh);
      return { mesh, ttl: 0 };
    });
    let tracerCursor = 0;

    const particlePool: ImpactParticle[] = Array.from({ length: 28 }, () => {
      const mesh = new THREE.Mesh(particleGeo, particleSandMat);
      mesh.visible = false;
      mesh.frustumCulled = false;
      scene.add(mesh);
      return { mesh, vel: new THREE.Vector3(), ttl: 0 };
    });
    let particleCursor = 0;

    const clearTransientEffects = () => {
      for (const t of tracerPool) {
        t.ttl = 0;
        t.mesh.visible = false;
      }
      for (const p of particlePool) {
        p.ttl = 0;
        p.mesh.visible = false;
      }
    };

    const spawnBots = () => {
      for (const b of bots) {
        scene.remove(b.group);
      }
      bots = [];
      const chosenSpawns = [...spawnPoints].sort(() => Math.random() - 0.5).slice(0, ENEMIES_PER_ROUND);
      for (let i = 0; i < chosenSpawns.length; i += 1) {
        const bot = buildEnemyBot(i + 1, botAssets);
        bot.group.position.set(chosenSpawns[i][0], 0, chosenSpawns[i][1]);
        scene.add(bot.group);
        bots.push(bot);
      }
    };

    const spawnTracer = (start: THREE.Vector3, end: THREE.Vector3, isEnemy: boolean) => {
      const dist = start.distanceTo(end);
      if (dist < 0.2) return;
      const slot = tracerPool[tracerCursor];
      tracerCursor = (tracerCursor + 1) % tracerPool.length;
      slot.mesh.material = isEnemy ? botTracerMat : playerTracerMat;
      slot.mesh.position.copy(start).lerp(end, 0.5);
      slot.mesh.scale.set(1, 1, dist);
      slot.mesh.lookAt(end);
      slot.mesh.visible = true;
      slot.ttl = 0.065;
    };

    const spawnImpactBurst = (point: THREE.Vector3, kind: 'sand' | 'blood' | 'gold', count = 4) => {
      const mat =
        kind === 'gold' ? particleGoldMat : kind === 'blood' ? particleBloodMat : particleSandMat;
      for (let i = 0; i < count; i += 1) {
        const slot = particlePool[particleCursor];
        particleCursor = (particleCursor + 1) % particlePool.length;
        slot.mesh.material = mat;
        slot.mesh.position.copy(point);
        slot.mesh.visible = true;
        slot.vel.set(
          (Math.random() - 0.5) * 4.2,
          1.2 + Math.random() * 2.8,
          (Math.random() - 0.5) * 4.2
        );
        slot.ttl = 0.24 + Math.random() * 0.14;
      }
    };

    const syncHudNow = () => {
      const eng = engineRef.current;
      const aliveList = bots.filter((b) => b.alive);
      const cosY = Math.cos(eng.yaw);
      const sinY = Math.sin(eng.yaw);
      const radarBlips: RadarBlip[] = aliveList.map((b) => {
        const dx = b.group.position.x - eng.pos.x;
        const dz = b.group.position.z - eng.pos.z;
        // Rotate relative to player facing direction
        const rx = (dx * cosY - dz * sinY) / 28;
        const ry = (dx * sinY + dz * cosY) / 28;
        const mag = Math.hypot(rx, ry);
        const clamped = mag > 0.92 ? 0.92 / mag : 1;
        return { x: rx * clamped, y: ry * clamped };
      });

      setHud({
        status: eng.status,
        hp: Math.max(0, Math.round(eng.hp)),
        armor: Math.max(0, Math.round(eng.armor)),
        weapon: eng.weapon,
        ammo: {
          rifle: { ...eng.ammo.rifle },
          pistol: { ...eng.ammo.pistol },
        },
        reloading: eng.reloadingTimer > 0,
        kills: eng.kills,
        headshots: eng.headshots,
        enemiesAlive: aliveList.length,
        totalEnemies: ENEMIES_PER_ROUND,
        roundTime: eng.roundTime,
        hitMarker: eng.hitMarkerTimer > 0 ? eng.hitMarkerKind : 'none',
        damageFlash: eng.damageFlash,
        pointerLocked: eng.pointerLocked,
        killFeed: [...eng.killFeed],
        radarBlips,
        wins: eng.wins,
        losses: eng.losses,
      });
    };

    const beginRound = () => {
      const eng = engineRef.current;
      clearTransientEffects();
      spawnBots();
      eng.status = 'playing';
      eng.hp = 100;
      eng.armor = 50;
      eng.weapon = 'rifle';
      eng.ammo = {
        rifle: { mag: WEAPONS.rifle.magSize, reserve: WEAPONS.rifle.reserveMax },
        pistol: { mag: WEAPONS.pistol.magSize, reserve: WEAPONS.pistol.reserveMax },
      };
      eng.reloadingTimer = 0;
      eng.fireCooldown = 0;
      eng.isFiring = false;
      eng.recoilPitch = 0;
      eng.recoilKick = 0;
      eng.yaw = 0;
      eng.pitch = 0;
      eng.pos.set(0, PLAYER_EYE_HEIGHT, 20);
      eng.velY = 0;
      eng.onGround = true;
      eng.crouching = false;
      eng.kills = 0;
      eng.headshots = 0;
      eng.roundTime = 0;
      eng.damageFlash = 0;
      eng.hitMarkerTimer = 0;
      eng.killFeed = [];
      rifleVm.group.visible = true;
      pistolVm.group.visible = false;
      playSoundEffect('tap', soundRef.current);
      syncHudNow();
    };

    const switchWeaponFn = (nextW: WeaponId) => {
      const eng = engineRef.current;
      if (eng.status !== 'playing' || eng.weapon === nextW) return;
      eng.weapon = nextW;
      eng.reloadingTimer = 0;
      eng.fireCooldown = 0.18;
      rifleVm.group.visible = nextW === 'rifle';
      pistolVm.group.visible = nextW === 'pistol';
      playSoundEffect('tap', soundRef.current);
      syncHudNow();
    };

    const startReloadFn = () => {
      const eng = engineRef.current;
      if (eng.status !== 'playing' || eng.reloadingTimer > 0) return;
      const spec = WEAPONS[eng.weapon];
      const slot = eng.ammo[eng.weapon];
      if (slot.mag >= spec.magSize || slot.reserve <= 0) return;
      eng.reloadingTimer = spec.reloadTime;
      eng.isFiring = false;
      playFpsSound('reload', soundRef.current);
      syncHudNow();
    };

    const raycaster = new THREE.Raycaster();

    const fireShot = () => {
      const eng = engineRef.current;
      if (eng.status !== 'playing' || eng.reloadingTimer > 0 || eng.fireCooldown > 0) return;

      const spec = WEAPONS[eng.weapon];
      const slot = eng.ammo[eng.weapon];
      if (slot.mag <= 0) {
        startReloadFn();
        return;
      }

      slot.mag -= 1;
      eng.fireCooldown = spec.fireInterval;
      eng.recoilKick = Math.min(0.14, eng.recoilKick + spec.recoilKick);
      eng.recoilPitch = Math.min(0.14, eng.recoilPitch + (eng.weapon === 'rifle' ? 0.022 : 0.018));
      eng.muzzleLightTimer = 0.045;

      const activeVm = eng.weapon === 'rifle' ? rifleVm : pistolVm;
      activeVm.muzzleFlash.visible = true;
      activeVm.muzzleFlash.rotation.z = Math.random() * Math.PI * 2;
      muzzleLight.intensity = 2.6;

      playFpsSound(eng.weapon, soundRef.current);

      // Compute ray from camera center + tiny recoil spread
      const moveLen = Math.hypot(
        (eng.keys['KeyD'] || eng.keys['ArrowRight'] ? 1 : 0) -
          (eng.keys['KeyA'] || eng.keys['ArrowLeft'] ? 1 : 0),
        (eng.keys['KeyW'] || eng.keys['ArrowUp'] ? 1 : 0) -
          (eng.keys['KeyS'] || eng.keys['ArrowDown'] ? 1 : 0)
      );
      const dynamicSpread = spec.spread + (moveLen > 0 ? 0.012 : 0) + (eng.crouching ? -0.004 : 0);

      _eulerCam.set(
        eng.pitch + eng.recoilPitch + (Math.random() - 0.5) * dynamicSpread,
        eng.yaw + (Math.random() - 0.5) * dynamicSpread,
        0,
        'YXZ'
      );
      _rayOrigin.copy(camera.position);
      _rayDir.set(0, 0, -1).applyEuler(_eulerCam).normalize();
      raycaster.set(_rayOrigin, _rayDir);
      raycaster.far = 120;

      // Collect alive enemy meshes + world cover
      const enemyTargets: THREE.Object3D[] = [];
      for (const b of bots) {
        if (b.alive) enemyTargets.push(b.group);
      }

      const worldHits = raycaster.intersectObjects(shootableWorldMeshes, false);
      const enemyHits = raycaster.intersectObjects(enemyTargets, true);

      const worldDist = worldHits.length > 0 ? worldHits[0].distance : Infinity;
      const enemyHit = enemyHits.find((h) => h.distance < worldDist);

      // Tracer origin near muzzle in world space
      _vecStart.set(0.18, -0.12, -0.65).applyEuler(_eulerCam).add(camera.position);

      if (enemyHit) {
        const enemyId = enemyHit.object.userData.enemyId as number | undefined;
        const isHead = Boolean(enemyHit.object.userData.isHead);
        const bot = bots.find((b) => b.id === enemyId && b.alive);
        spawnTracer(_vecStart, enemyHit.point, false);
        spawnImpactBurst(enemyHit.point, isHead ? 'gold' : 'blood', isHead ? 6 : 4);

        if (bot) {
          const dmg = isHead ? spec.damage * 3 : spec.damage;
          bot.hp -= dmg;
          bot.hitFlashTimer = 0.08;
          eng.hitMarkerKind = isHead ? 'head' : 'body';
          eng.hitMarkerTimer = 0.14;
          playFpsSound(isHead ? 'headshot' : 'hit', soundRef.current);

          if (bot.hp <= 0) {
            bot.alive = false;
            bot.dyingTimer = 0.45;
            bot.muzzleFlash.visible = false;
            eng.kills += 1;
            if (isHead) eng.headshots += 1;
            const feedLabel = isEnRef.current
              ? `YOU [${spec.name}] Hostile #${bot.id}`
              : `أنت [${spec.name}] ← خصم #${bot.id}`;
            eng.killFeed = [
              { id: eng.nextFeedId++, text: feedLabel, headshot: isHead },
              ...eng.killFeed,
            ].slice(0, 4);

            // Check round win!
            if (bots.every((b) => !b.alive)) {
              eng.status = 'won';
              eng.wins += 1;
              eng.isFiring = false;
              if (document.pointerLockElement === renderer.domElement) {
                document.exitPointerLock?.();
              }
              onWinRef.current(isEnRef.current ? 'Killerman (3D FPS)' : 'لعبة Killerman (3D)');
              syncHudNow();
              return;
            }
          }
        }
      } else if (worldHits.length > 0) {
        spawnTracer(_vecStart, worldHits[0].point, false);
        spawnImpactBurst(worldHits[0].point, 'sand', 3);
      } else {
        _vecTarget.copy(_rayOrigin).addScaledVector(_rayDir, 60);
        spawnTracer(_vecStart, _vecTarget, false);
      }

      if (slot.mag === 0 && slot.reserve > 0) {
        startReloadFn();
      } else {
        eng.hudSyncTimer = 0.09; // Let next HUD tick reflect ammo immediately without double-rendering mid-frame
      }
    };

    engineRef.current.startRoundFn = beginRound;
    engineRef.current.switchWeaponFn = switchWeaponFn;
    engineRef.current.reloadFn = startReloadFn;
    engineRef.current.triggerShootFn = fireShot;

    spawnBots();
    syncHudNow();

    // Pointer lock & mouse controls
    const onPointerLockChange = () => {
      engineRef.current.pointerLocked = document.pointerLockElement === renderer.domElement;
      syncHudNow();
    };

    let mouseDragging = false;
    let lastMouseX = 0;
    let lastMouseY = 0;

    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 0 || engineRef.current.status !== 'playing') return;
      if (document.pointerLockElement !== renderer.domElement) {
        try {
          renderer.domElement.requestPointerLock?.();
        } catch {
          // Fallback to drag-aim if pointer lock is blocked
        }
      }
      mouseDragging = true;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
      engineRef.current.isFiring = true;
      fireShot();
    };

    const onMouseUp = () => {
      mouseDragging = false;
      engineRef.current.isFiring = false;
    };

    const onMouseMove = (e: MouseEvent) => {
      const eng = engineRef.current;
      if (eng.status !== 'playing') return;
      if (eng.pointerLocked) {
        eng.yaw -= e.movementX * 0.0022;
        eng.pitch = THREE.MathUtils.clamp(eng.pitch - e.movementY * 0.0022, -1.35, 1.35);
      } else if (mouseDragging) {
        const dx = e.clientX - lastMouseX;
        const dy = e.clientY - lastMouseY;
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
        eng.yaw -= dx * 0.004;
        eng.pitch = THREE.MathUtils.clamp(eng.pitch - dy * 0.004, -1.35, 1.35);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const eng = engineRef.current;
      eng.keys[e.code] = true;
      if (eng.status !== 'playing') return;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      if (e.code === 'Space' && eng.onGround) {
        eng.velY = 6.4;
        eng.onGround = false;
      } else if (e.code === 'KeyR') {
        startReloadFn();
      } else if (e.code === 'Digit1') {
        switchWeaponFn('rifle');
      } else if (e.code === 'Digit2') {
        switchWeaponFn('pistol');
      } else if (e.code === 'ControlLeft' || e.code === 'KeyC') {
        eng.crouching = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      engineRef.current.keys[e.code] = false;
      if (e.code === 'ControlLeft' || e.code === 'KeyC') {
        engineRef.current.crouching = false;
      }
    };

    document.addEventListener('pointerlockchange', onPointerLockChange);
    renderer.domElement.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // ResizeObserver handles inline, fullscreen, and landscape-rotated dimensions automatically
    const handleResize = () => {
      const w = Math.max(240, container.clientWidth);
      const h = Math.max(200, container.clientHeight);
      if (w === lastRenderW && h === lastRenderH) return;
      lastRenderW = w;
      lastRenderH = h;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObs = new ResizeObserver(handleResize);
    resizeObs.observe(container);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Ultra-fast analytic 2D ray-vs-AABB line-of-sight check (zero Three.js Raycaster overhead)
    const checkBotLineOfSight = (botPos: THREE.Vector3, playerPos: THREE.Vector3): boolean => {
      const x0 = botPos.x;
      const z0 = botPos.z;
      const dx = playerPos.x - x0;
      const dz = playerPos.z - z0;
      const distSq = dx * dx + dz * dz;
      if (distSq > 34 * 34) return false;
      const eyeY = 1.45;

      for (let i = 0; i < obstacles.length; i += 1) {
        const box = obstacles[i];
        if (box.height < eyeY) continue;
        let tMin = 0;
        let tMax = 1;

        if (Math.abs(dx) < 1e-6) {
          if (x0 < box.minX || x0 > box.maxX) continue;
        } else {
          const invDx = 1 / dx;
          let t1 = (box.minX - x0) * invDx;
          let t2 = (box.maxX - x0) * invDx;
          if (t1 > t2) {
            const tmp = t1;
            t1 = t2;
            t2 = tmp;
          }
          tMin = Math.max(tMin, t1);
          tMax = Math.min(tMax, t2);
          if (tMin > tMax) continue;
        }

        if (Math.abs(dz) < 1e-6) {
          if (z0 < box.minZ || z0 > box.maxZ) continue;
        } else {
          const invDz = 1 / dz;
          let t1 = (box.minZ - z0) * invDz;
          let t2 = (box.maxZ - z0) * invDz;
          if (t1 > t2) {
            const tmp = t1;
            t1 = t2;
            t2 = tmp;
          }
          tMin = Math.max(tMin, t1);
          tMax = Math.min(tMax, t2);
          if (tMin > tMax) continue;
        }

        if (tMax >= 0 && tMin <= 1) {
          return false;
        }
      }
      return true;
    };

    // Main loop (clock-driven delta + software-WebGL afterDraw pacing)
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const eng = engineRef.current;

      // Camera preview orbit when waiting to start
      if (eng.status === 'ready') {
        const t = clock.elapsedTime * 0.25;
        camera.position.set(Math.sin(t) * 18, 6.2, Math.cos(t) * 18);
        camera.lookAt(0, 1.4, 0);
        weaponRig.visible = false;
      } else {
        weaponRig.visible = true;
      }

      if (eng.status === 'playing') {
        eng.roundTime += dt;

        // Reload timer
        if (eng.reloadingTimer > 0) {
          eng.reloadingTimer -= dt;
          if (eng.reloadingTimer <= 0) {
            eng.reloadingTimer = 0;
            const spec = WEAPONS[eng.weapon];
            const slot = eng.ammo[eng.weapon];
            const needed = spec.magSize - slot.mag;
            const load = Math.min(needed, slot.reserve);
            slot.mag += load;
            slot.reserve -= load;
            syncHudNow();
          }
        }

        // Fire cooldown & automatic rifle fire
        if (eng.fireCooldown > 0) eng.fireCooldown -= dt;
        if (eng.isFiring && WEAPONS[eng.weapon].auto && eng.fireCooldown <= 0 && eng.reloadingTimer <= 0) {
          fireShot();
        }

        // Muzzle flash fade
        if (eng.muzzleLightTimer > 0) {
          eng.muzzleLightTimer -= dt;
          if (eng.muzzleLightTimer <= 0) {
            rifleVm.muzzleFlash.visible = false;
            pistolVm.muzzleFlash.visible = false;
            muzzleLight.intensity = 0;
          }
        }

        // Recoil spring recovery
        eng.recoilPitch = THREE.MathUtils.damp(eng.recoilPitch, 0, 12, dt);
        eng.recoilKick = THREE.MathUtils.damp(eng.recoilKick, 0, 14, dt);
        if (eng.hitMarkerTimer > 0) eng.hitMarkerTimer -= dt;
        if (eng.damageFlash > 0) eng.damageFlash = Math.max(0, eng.damageFlash - dt * 2.2);

        // Player Movement (Keyboard WASD + Mobile Joystick)
        let inputX =
          (eng.keys['KeyD'] || eng.keys['ArrowRight'] ? 1 : 0) -
          (eng.keys['KeyA'] || eng.keys['ArrowLeft'] ? 1 : 0) +
          eng.joyMove.x;
        let inputZ =
          (eng.keys['KeyW'] || eng.keys['ArrowUp'] ? 1 : 0) -
          (eng.keys['KeyS'] || eng.keys['ArrowDown'] ? 1 : 0) +
          eng.joyMove.y;

        const inputLen = Math.hypot(inputX, inputZ);
        if (inputLen > 1) {
          inputX /= inputLen;
          inputZ /= inputLen;
        }

        const speed = (eng.crouching || eng.keys['ShiftLeft'] ? 3.8 : 6.8) * (eng.weapon === 'pistol' ? 1.07 : 1);
        _vecForward.set(-Math.sin(eng.yaw), 0, -Math.cos(eng.yaw));
        _vecRight.crossVectors(_vecForward, _vecUp).normalize();

        const nextX = eng.pos.x + (_vecForward.x * inputZ + _vecRight.x * inputX) * speed * dt;
        const nextZ = eng.pos.z + (_vecForward.z * inputZ + _vecRight.z * inputX) * speed * dt;
        const resolved = resolveCircleAabb(nextX, nextZ, PLAYER_RADIUS, obstacles, ARENA_HALF);
        eng.pos.x = resolved.x;
        eng.pos.z = resolved.z;

        // Vertical jump / crouch smoothing
        const targetEye = eng.crouching ? PLAYER_CROUCH_HEIGHT : PLAYER_EYE_HEIGHT;
        if (!eng.onGround) {
          eng.velY -= 18 * dt;
          eng.pos.y += eng.velY * dt;
          if (eng.pos.y <= targetEye) {
            eng.pos.y = targetEye;
            eng.velY = 0;
            eng.onGround = true;
          }
        } else {
          eng.pos.y = THREE.MathUtils.damp(eng.pos.y, targetEye, 14, dt);
        }

        // Camera position & rotation
        camera.position.copy(eng.pos);
        camera.rotation.set(
          THREE.MathUtils.clamp(eng.pitch + eng.recoilPitch, -1.4, 1.4),
          eng.yaw,
          0,
          'YXZ'
        );

        // Viewmodel bobbing, recoil kick & reload animation
        if (inputLen > 0.1 && eng.onGround) {
          eng.walkPhase += dt * (eng.crouching ? 6.5 : 10.5);
        } else {
          eng.walkPhase = THREE.MathUtils.damp(eng.walkPhase, 0, 8, dt);
        }
        const bobX = Math.cos(eng.walkPhase) * (inputLen > 0.1 ? 0.01 : 0);
        const bobY = Math.abs(Math.sin(eng.walkPhase)) * (inputLen > 0.1 ? 0.012 : 0);
        const reloadTilt = eng.reloadingTimer > 0 ? -0.45 : 0;
        weaponRig.position.set(bobX, -bobY + (eng.reloadingTimer > 0 ? -0.09 : 0), eng.recoilKick);
        weaponRig.rotation.x = THREE.MathUtils.damp(
          weaponRig.rotation.x,
          reloadTilt + eng.recoilKick * 2.2,
          14,
          dt
        );

        // Update Enemy Bots AI
        for (const bot of bots) {
          if (!bot.alive) {
            if (bot.dyingTimer > 0) {
              bot.dyingTimer = Math.max(0, bot.dyingTimer - dt);
              bot.group.rotation.x = THREE.MathUtils.lerp(
                -Math.PI / 2,
                0,
                bot.dyingTimer / 0.45
              );
              bot.group.position.y = (1 - bot.dyingTimer / 0.45) * 0.15;
            }
            continue;
          }

          if (bot.hitFlashTimer > 0) {
            bot.hitFlashTimer -= dt;
          } else {
            bot.muzzleFlash.visible = false;
          }

          const dx = eng.pos.x - bot.group.position.x;
          const dz = eng.pos.z - bot.group.position.z;
          const distToPlayer = Math.hypot(dx, dz);
          const dirX = distToPlayer > 0.01 ? dx / distToPlayer : 0;
          const dirZ = distToPlayer > 0.01 ? dz / distToPlayer : 1;

          // Face player smoothly
          const targetYaw = Math.atan2(dirX, dirZ);
          bot.group.rotation.y = targetYaw;

          bot.losTimer -= dt;
          if (bot.losTimer <= 0) {
            bot.losTimer = 0.12;
            bot.hasLOS = checkBotLineOfSight(bot.group.position, eng.pos);
          }
          const hasLOS = bot.hasLOS;

          // Tactical movement: approach if far, strafe if in combat range
          bot.strafeTimer -= dt;
          if (bot.strafeTimer <= 0) {
            bot.strafeDir *= -1;
            bot.strafeTimer = 1.4 + Math.random() * 1.6;
          }

          let moveX = 0;
          let moveZ = 0;
          if (!hasLOS || distToPlayer > 13.5) {
            moveX += dirX;
            moveZ += dirZ;
          } else if (distToPlayer < 6.5) {
            moveX -= dirX * 0.6;
            moveZ -= dirZ * 0.6;
          }
          // Strafe perpendicular
          moveX += -dirZ * bot.strafeDir * 0.75;
          moveZ += dirX * bot.strafeDir * 0.75;

          const mLen = Math.hypot(moveX, moveZ);
          if (mLen > 0.05) {
            moveX /= mLen;
            moveZ /= mLen;
            const res = resolveCircleAabb(
              bot.group.position.x + moveX * bot.speed * dt,
              bot.group.position.z + moveZ * bot.speed * dt,
              0.55,
              obstacles,
              ARENA_HALF
            );
            bot.group.position.x = res.x;
            bot.group.position.z = res.z;
            bot.walkPhase += dt * 9;
            bot.leftLeg.rotation.x = Math.sin(bot.walkPhase) * 0.45;
            bot.rightLeg.rotation.x = -Math.sin(bot.walkPhase) * 0.45;
          }

          // Shoot at player when LOS is clear
          bot.shootCooldown -= dt;
          if (hasLOS && bot.shootCooldown <= 0) {
            bot.shootCooldown = 0.85 + Math.random() * 0.9;
            bot.muzzleFlash.visible = true;
            bot.hitFlashTimer = 0.06;

            _vecStart.set(bot.group.position.x, 1.32, bot.group.position.z);
            const hitChance = distToPlayer < 10 ? 0.55 : distToPlayer < 20 ? 0.35 : 0.18;
            if (Math.random() < hitChance) {
              _vecTarget.set(eng.pos.x, eng.pos.y - 0.25, eng.pos.z);
              spawnTracer(_vecStart, _vecTarget, true);
              const rawDmg = 8 + Math.floor(Math.random() * 6);
              if (eng.armor > 0) {
                const absorbed = Math.min(eng.armor, Math.ceil(rawDmg * 0.45));
                eng.armor -= absorbed;
                eng.hp -= rawDmg - absorbed;
              } else {
                eng.hp -= rawDmg;
              }
              eng.damageFlash = 0.75;
              playFpsSound('hurt', soundRef.current);

              if (eng.hp <= 0) {
                eng.hp = 0;
                eng.status = 'lost';
                eng.losses += 1;
                eng.isFiring = false;
                if (document.pointerLockElement === renderer.domElement) {
                  document.exitPointerLock?.();
                }
                playSoundEffect('penalty', soundRef.current);
                syncHudNow();
              }
            } else {
              // Near-miss tracer
              _vecTarget.set(
                eng.pos.x + (Math.random() - 0.5) * 2.2,
                eng.pos.y + (Math.random() - 0.5) * 1.1,
                eng.pos.z + (Math.random() - 0.5) * 2.2
              );
              spawnTracer(_vecStart, _vecTarget, true);
            }
          }
        }

        eng.hudSyncTimer += dt;
        if (eng.hudSyncTimer >= 0.1) {
          eng.hudSyncTimer = 0;
          syncHudNow();
        }
      }

      // Animate pooled tracers & dust particles (zero allocations)
      for (let i = 0; i < tracerPool.length; i += 1) {
        const t = tracerPool[i];
        if (t.ttl > 0) {
          t.ttl -= dt;
          if (t.ttl <= 0) {
            t.ttl = 0;
            t.mesh.visible = false;
          }
        }
      }
      for (let i = 0; i < particlePool.length; i += 1) {
        const p = particlePool[i];
        if (p.ttl > 0) {
          p.ttl -= dt;
          p.vel.y -= 12 * dt;
          p.mesh.position.addScaledVector(p.vel, dt);
          if (p.ttl <= 0) {
            p.ttl = 0;
            p.mesh.visible = false;
          }
        }
      }

      renderer.render(scene, camera);
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObs.disconnect();
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      renderer.domElement.removeEventListener('mousedown', onMouseDown);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      if (document.pointerLockElement === renderer.domElement) {
        document.exitPointerLock?.();
      }
      clearTransientEffects();
      for (const item of disposables) {
        item.dispose();
      }
      renderer.dispose();
    };
  }, []);

  // Touch Virtual Joystick Handlers (account for landscape CSS rotation when portrait viewport)
  const mapTouchDelta = (dx: number, dy: number) => {
    if (landscapeRef.current) {
      return { x: dy, y: -dx };
    }
    return { x: dx, y: dy };
  };

  const setKnobTransform = (x: number, y: number) => {
    if (joyKnobElRef.current) {
      joyKnobElRef.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    }
  };

  const handleJoyStart = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const touch = e.changedTouches[0];
    if (!touch) return;
    joyRef.current = {
      activeId: touch.identifier,
      startX: touch.clientX,
      startY: touch.clientY,
    };
    setKnobTransform(0, 0);
  };

  const handleJoyMove = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (joyRef.current.activeId === null) return;
    const touch = Array.from(e.changedTouches).find((t) => t.identifier === joyRef.current.activeId);
    if (!touch) return;
    const mapped = mapTouchDelta(
      touch.clientX - joyRef.current.startX,
      touch.clientY - joyRef.current.startY
    );
    const maxR = 32;
    const dist = Math.hypot(mapped.x, mapped.y);
    const clampedX = dist > maxR ? (mapped.x / dist) * maxR : mapped.x;
    const clampedY = dist > maxR ? (mapped.y / dist) * maxR : mapped.y;
    setKnobTransform(clampedX, clampedY);
    engineRef.current.joyMove = {
      x: clampedX / maxR,
      y: -clampedY / maxR,
    };
  };

  const handleJoyEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const ended = Array.from(e.changedTouches).some((t) => t.identifier === joyRef.current.activeId);
    if (ended) {
      joyRef.current.activeId = null;
      setKnobTransform(0, 0);
      engineRef.current.joyMove = { x: 0, y: 0 };
    }
  };

  const handleAimTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (engineRef.current.status !== 'playing') return;
    const touch = e.changedTouches[0];
    if (!touch) return;
    aimTouchRef.current = {
      activeId: touch.identifier,
      lastX: touch.clientX,
      lastY: touch.clientY,
    };
  };

  const handleAimTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (engineRef.current.status !== 'playing' || aimTouchRef.current.activeId === null) return;
    const touch = Array.from(e.changedTouches).find(
      (t) => t.identifier === aimTouchRef.current.activeId
    );
    if (!touch) return;
    const mapped = mapTouchDelta(
      touch.clientX - aimTouchRef.current.lastX,
      touch.clientY - aimTouchRef.current.lastY
    );
    aimTouchRef.current.lastX = touch.clientX;
    aimTouchRef.current.lastY = touch.clientY;
    engineRef.current.yaw -= mapped.x * 0.0055;
    engineRef.current.pitch = THREE.MathUtils.clamp(
      engineRef.current.pitch - mapped.y * 0.0045,
      -1.35,
      1.35
    );
  };

  const handleAimTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const ended = Array.from(e.changedTouches).some(
      (t) => t.identifier === aimTouchRef.current.activeId
    );
    if (ended) {
      aimTouchRef.current.activeId = null;
    }
  };

  const activeAmmo = hud.ammo[hud.weapon];

  return (
    <div
      dir="ltr"
      onTouchStart={() => {
        if (!showTouchControls) setShowTouchControls(true);
      }}
      className={
        isFullscreen
          ? 'relative flex-1 w-full h-full min-h-0 overflow-hidden bg-zinc-950 select-none'
          : 'relative w-full h-[310px] sm:h-[420px] rounded-xl overflow-hidden border border-zinc-200 dark:border-[#262626] bg-zinc-950 select-none'
      }
    >
      {/* Dedicated Empty WebGL Mount Container */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Damage Flash Vignette */}
      {hud.damageFlash > 0.02 && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            boxShadow: `inset 0 0 90px rgba(220, 38, 38, ${Math.min(0.75, hud.damageFlash)})`,
          }}
        />
      )}

      {/* WebGL Error Fallback */}
      {webglError && (
        <div className="absolute inset-0 z-30 flex items-center justify-center p-6 bg-zinc-950 text-center text-white">
          <div className="max-w-sm space-y-2">
            <p className="text-base font-bold">Killerman 3D</p>
            <p className="text-xs text-zinc-400">{webglError}</p>
          </div>
        </div>
      )}

      {/* === LIVE TACTICAL HUD (Solid/Translucent without backdrop-blur over WebGL) === */}
      {hud.status === 'playing' && (
        <>
          {/* Right-side touch-aim pad (underneath buttons) */}
          {showTouchControls && (
            <div
              onTouchStart={handleAimTouchStart}
              onTouchMove={handleAimTouchMove}
              onTouchEnd={handleAimTouchEnd}
              onTouchCancel={handleAimTouchEnd}
              className="absolute inset-y-0 right-0 w-1/2 z-10 touch-none"
            />
          )}

          {/* Top Bar HUD: Radar + Match Score + Exit/Sound */}
          <div className="absolute top-2.5 inset-x-2.5 z-20 flex items-start justify-between gap-2 pointer-events-none">
            {/* Compact CS Radar */}
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-black/75 border border-white/20 relative overflow-hidden shrink-0">
              <div className="absolute inset-x-0 top-1/2 h-px bg-white/15" />
              <div className="absolute inset-y-0 left-1/2 w-px bg-white/15" />
              {/* Player center triangle */}
              <div className="w-2 h-2 rounded-full bg-emerald-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
              {hud.radarBlips.map((b, idx) => (
                <div
                  key={idx}
                  className="w-1.5 h-1.5 rounded-full bg-red-500 absolute -translate-x-1/2 -translate-y-1/2"
                  style={{
                    left: `${50 + b.x * 42}%`,
                    top: `${50 + b.y * 42}%`,
                  }}
                />
              ))}
            </div>

            {/* Center Enemies & Timer */}
            <div className="px-3 py-1.5 rounded-lg bg-black/75 border border-white/15 text-white flex items-center gap-3 text-xs font-mono-num">
              <span className="inline-flex items-center gap-1 font-bold text-red-400">
                <Skull className="w-3.5 h-3.5" />
                {hud.enemiesAlive}/{hud.totalEnemies}
              </span>
              <span className="text-white/30">|</span>
              <span>{hud.roundTime.toFixed(0)}s</span>
              <span className="text-white/30">|</span>
              <span className="text-amber-400">
                {isEn ? `K:${hud.kills}` : `قتلى:${hud.kills}`}
              </span>
            </div>

            {/* Controls Toggle, Sound & Exit Fullscreen */}
            <div className="flex items-center gap-1.5 pointer-events-auto">
              <button
                type="button"
                onClick={() => setShowTouchControls((v) => !v)}
                className={`w-9 h-9 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                  showTouchControls
                    ? 'bg-white text-black border-white'
                    : 'bg-black/75 border-white/20 text-white hover:bg-black'
                }`}
                aria-pressed={showTouchControls}
                aria-label={isEn ? 'Toggle on-screen controls' : 'إظهار/إخفاء أزرار التحكم'}
              >
                <Gamepad2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setLocalSound((s) => !s)}
                className="w-9 h-9 rounded-lg bg-black/75 border border-white/20 text-white hover:bg-black flex items-center justify-center cursor-pointer"
                aria-label={isEn ? 'Toggle sound' : 'تبديل الصوت'}
              >
                {localSound ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              {isFullscreen && onExitFullscreen && (
                <button
                  type="button"
                  onClick={onExitFullscreen}
                  className="h-9 px-2.5 rounded-lg bg-black/75 border border-white/20 text-white hover:bg-black text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{isEn ? 'Exit' : 'خروج'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Kill Feed Top Right Below Controls */}
          {hud.killFeed.length > 0 && (
            <div className="absolute top-14 right-2.5 z-20 flex flex-col items-end gap-1 pointer-events-none">
              {hud.killFeed.map((k) => (
                <div
                  key={k.id}
                  className="px-2 py-0.5 rounded bg-black/75 border border-white/15 text-[11px] font-mono-num text-white"
                >
                  {k.headshot ? '★ HS ' : ''}
                  {k.text}
                </div>
              ))}
            </div>
          )}

          {/* Center Dynamic CS Crosshair + Hitmarker */}
          <div className="absolute inset-0 z-10 pointer-events-none flex items-center justify-center">
            <div className="relative w-8 h-8 flex items-center justify-center">
              <span className="w-1 h-1 rounded-full bg-emerald-400" />
              <span className="absolute top-0.5 w-0.5 h-2 bg-emerald-400" />
              <span className="absolute bottom-0.5 w-0.5 h-2 bg-emerald-400" />
              <span className="absolute left-0.5 h-0.5 w-2 bg-emerald-400" />
              <span className="absolute right-0.5 h-0.5 w-2 bg-emerald-400" />
              {hud.hitMarker !== 'none' && (
                <div
                  className={`absolute inset-0 flex items-center justify-center font-extrabold text-lg ${
                    hud.hitMarker === 'head' ? 'text-amber-400' : 'text-red-500'
                  }`}
                >
                  ✕
                </div>
              )}
            </div>
          </div>

          {/* Bottom Bar HUD: HP/Armor + Weapon/Ammo */}
          <div className="absolute bottom-2.5 inset-x-2.5 z-20 flex items-end justify-between gap-2 pointer-events-none">
            {/* HP & Armor */}
            <div className="px-3 py-1.5 rounded-lg bg-black/75 border border-white/15 text-white flex items-center gap-3 font-mono-num text-xs sm:text-sm pointer-events-auto">
              <span className={hud.hp <= 30 ? 'text-red-400 font-bold' : 'text-emerald-400 font-bold'}>
                + {hud.hp}
              </span>
              <span className="inline-flex items-center gap-1 text-sky-300">
                <Shield className="w-3.5 h-3.5" />
                {hud.armor}
              </span>
            </div>

            {/* Desktop Controls Hint (hidden when touch controls are displayed) */}
            {!showTouchControls && (
              <p className="hidden lg:block px-2.5 py-1 rounded bg-black/65 text-[11px] text-zinc-300">
                {hud.pointerLocked
                  ? isEn
                    ? 'WASD Move · Click Shoot · R Reload · 1/2 Weapon · Esc Unlock'
                    : 'WASD حركة · كليك إطلاق · R تعمير · 1/2 سلاح · Esc فك الماوس'
                  : isEn
                  ? 'Click arena to lock mouse aim'
                  : 'اضغط داخل الساحة لتثبيت التصويب بالماوس'}
              </p>
            )}

            {/* Weapon Switcher & Ammo */}
            <div className="px-3 py-1.5 rounded-lg bg-black/75 border border-white/15 text-white flex items-center gap-2 font-mono-num text-xs sm:text-sm pointer-events-auto">
              <button
                type="button"
                onClick={() => switchWeapon(hud.weapon === 'rifle' ? 'pistol' : 'rifle')}
                className="px-2 py-0.5 rounded bg-white/15 hover:bg-white/25 text-[11px] font-bold cursor-pointer"
              >
                {WEAPONS[hud.weapon].name}
              </button>
              <span className={activeAmmo.mag === 0 ? 'text-red-400 font-bold' : 'font-bold'}>
                {hud.reloading
                  ? isEn
                    ? 'RELOAD'
                    : 'تعمير...'
                  : `${activeAmmo.mag} / ${activeAmmo.reserve}`}
              </span>
              <button
                type="button"
                onClick={triggerReload}
                className="px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/25 text-[11px] cursor-pointer"
                aria-label="Reload"
              >
                R
              </button>
            </div>
          </div>

          {/* On-Screen Touch Controls Inside Arena (visible in both portrait & fullscreen landscape) */}
          {showTouchControls && (
            <>
              <div className="absolute bottom-13 left-3 z-20">
                <div
                  onTouchStart={handleJoyStart}
                  onTouchMove={handleJoyMove}
                  onTouchEnd={handleJoyEnd}
                  onTouchCancel={handleJoyEnd}
                  className="w-22 h-22 sm:w-24 sm:h-24 rounded-full bg-black/45 border border-white/25 flex items-center justify-center touch-none"
                >
                  <div
                    ref={joyKnobElRef}
                    className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/75 will-change-transform"
                  />
                </div>
              </div>

              <div className="absolute bottom-13 right-3 z-20 flex flex-col items-end gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      if (engineRef.current.onGround) {
                        engineRef.current.velY = 6.4;
                        engineRef.current.onGround = false;
                      }
                    }}
                    onTouchStart={(e) => {
                      e.stopPropagation();
                      if (engineRef.current.onGround) {
                        engineRef.current.velY = 6.4;
                        engineRef.current.onGround = false;
                      }
                    }}
                    className="h-10 px-3 rounded-lg bg-black/65 border border-white/25 text-white text-xs font-bold active:bg-white active:text-black cursor-pointer touch-none"
                  >
                    {isEn ? 'JUMP' : 'قفز'}
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      triggerReload();
                    }}
                    onTouchStart={(e) => {
                      e.stopPropagation();
                      triggerReload();
                    }}
                    className="h-10 px-3 rounded-lg bg-black/65 border border-white/25 text-white text-xs font-bold active:bg-white active:text-black cursor-pointer touch-none"
                  >
                    {isEn ? 'RELOAD' : 'تعمير'}
                  </button>
                </div>

                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.stopPropagation();
                    engineRef.current.isFiring = true;
                    engineRef.current.triggerShootFn?.();
                  }}
                  onMouseUp={(e) => {
                    e.stopPropagation();
                    engineRef.current.isFiring = false;
                  }}
                  onMouseLeave={() => {
                    engineRef.current.isFiring = false;
                  }}
                  onTouchStart={(e) => {
                    e.stopPropagation();
                    engineRef.current.isFiring = true;
                    engineRef.current.triggerShootFn?.();
                  }}
                  onTouchEnd={(e) => {
                    e.stopPropagation();
                    engineRef.current.isFiring = false;
                  }}
                  onTouchCancel={(e) => {
                    e.stopPropagation();
                    engineRef.current.isFiring = false;
                  }}
                  className="w-16 h-16 rounded-full bg-red-600/85 border-2 border-white/70 text-white flex items-center justify-center active:scale-95 shadow-lg cursor-pointer touch-none"
                  aria-label="Fire"
                >
                  <Crosshair className="w-7 h-7" />
                </button>
              </div>
            </>
          )}
        </>
      )}

      {/* === START / VICTORY / DEFEAT OVERLAY === */}
      {hud.status !== 'playing' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-black/75">
          <div className="max-w-sm w-full rounded-2xl bg-zinc-900 border border-white/15 p-5 sm:p-6 text-center space-y-4 text-white">
            {hud.status === 'won' ? (
              <>
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 mx-auto flex items-center justify-center">
                  <Trophy className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-lg font-extrabold text-emerald-400">
                    {isEn ? 'Counter-Terrorists Win!' : 'فزت في الجولة!'}
                  </h3>
                  <p className="text-xs text-zinc-300 font-mono-num">
                    {isEn
                      ? `+${gameReward} U · ${hud.kills} Kills (${hud.headshots} HS) · ${hud.roundTime.toFixed(1)}s`
                      : `تم إضافة +${gameReward} U · ${hud.kills} قتلى (${hud.headshots} هيدشوت)`}
                  </p>
                </div>
              </>
            ) : hud.status === 'lost' ? (
              <>
                <div className="w-12 h-12 rounded-2xl bg-red-500/20 text-red-400 mx-auto flex items-center justify-center">
                  <Skull className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-lg font-extrabold text-red-400">
                    {isEn ? 'Eliminated!' : 'تم القضاء عليك!'}
                  </h3>
                  <p className="text-xs text-zinc-300 font-mono-num">
                    {isEn
                      ? `Kills: ${hud.kills}/${hud.totalEnemies}`
                      : `القضاء على: ${hud.kills} من ${hud.totalEnemies}`}
                  </p>
                </div>
              </>
            ) : (
              <>
                <div className="w-12 h-12 rounded-2xl bg-white text-black mx-auto flex items-center justify-center">
                  <Crosshair className="w-6 h-6" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-lg sm:text-xl font-extrabold">KILLERMAN 3D</h3>
                  <p className="text-xs text-zinc-300 leading-relaxed">
                    {isEn
                      ? `3D First-Person Tactical Shooter. Eliminate all ${ENEMIES_PER_ROUND} hostiles to win +${gameReward} U.`
                      : `لعبة تصويب ثلاثية الأبعاد منظور أول. اقضِ على جميع الأعداء (${ENEMIES_PER_ROUND}) لتربح +${gameReward} U.`}
                  </p>
                </div>
              </>
            )}

            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={startRound}
                className="min-h-[44px] px-6 py-2.5 rounded-xl bg-white text-black font-bold text-sm hover:bg-zinc-200 transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                {hud.status === 'ready' ? (
                  <>
                    <Crosshair className="w-4 h-4" />
                    <span>{isEn ? 'Start Mission' : 'ابدأ المهمة'}</span>
                  </>
                ) : (
                  <>
                    <RotateCcw className="w-4 h-4" />
                    <span>{isEn ? 'Play Again' : 'جولة جديدة'}</span>
                  </>
                )}
              </button>

              {isFullscreen && onExitFullscreen && (
                <button
                  type="button"
                  onClick={onExitFullscreen}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-zinc-800 border border-white/15 text-white text-xs font-bold hover:bg-zinc-700 cursor-pointer"
                >
                  {isEn ? 'Exit' : 'خروج'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
