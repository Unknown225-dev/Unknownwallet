import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Minimize2,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Zap,
} from 'lucide-react';
import { GAME_WIN_REWARD, playSoundEffect } from '../storage';
import { AppLanguage } from '../types';

interface StickmanFightGameProps {
  lang?: AppLanguage;
  soundEnabled?: boolean;
  gameReward?: number;
  isFullscreen?: boolean;
  onExitFullscreen?: () => void;
  onWinGame: (gameName: string) => void;
}

type FightPhase = 'TITLE_MENU' | 'PLAYING' | 'GAME_OVER';
type FighterAction =
  | 'idle'
  | 'walk'
  | 'jump'
  | 'block'
  | 'punch'
  | 'kick'
  | 'special'
  | 'hurt'
  | 'ko'
  | 'win';

interface Fighter {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  energy: number;
  action: FighterAction;
  actionTimer: number;
  actionDuration: number;
  hasHitCurrentSwing: boolean;
  cooldown: number;
  comboCount: number;
}

interface FloatingEffect {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

const ARENA_WIDTH = 760;
const ARENA_HEIGHT = 400;
const GROUND_Y = 304;
const GRAVITY = 1550;
const PLAYER_SPEED = 275;
const CPU_SPEED = 225;
const JUMP_VELOCITY = -565;
const ROUND_SECONDS = 60;

function createFighter(x: number, facing: 1 | -1): Fighter {
  return {
    x,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    facing,
    hp: 100,
    maxHp: 100,
    energy: 35,
    action: 'idle',
    actionTimer: 0,
    actionDuration: 0,
    hasHitCurrentSwing: false,
    cooldown: 0,
    comboCount: 0,
  };
}

function drawLimb(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number
) {
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawStickman(
  ctx: CanvasRenderingContext2D,
  f: Fighter,
  timeSec: number,
  colors: {
    body: string;
    accent: string;
    shield: string;
    glow: string;
  }
) {
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.facing, 1);

  const progress =
    f.actionDuration > 0
      ? Math.min(1, Math.max(0, f.actionTimer / f.actionDuration))
      : 0;

  // Shadow on ground
  const heightAboveGround = Math.max(0, GROUND_Y - f.y);
  const shadowScale = Math.max(0.45, 1 - heightAboveGround / 220);
  ctx.save();
  ctx.scale(1 / f.facing, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(
    0,
    GROUND_Y - f.y + 4,
    24 * shadowScale,
    6 * shadowScale,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.restore();

  // Special full energy aura
  if (f.energy >= 100 && f.action !== 'ko') {
    ctx.save();
    ctx.strokeStyle = colors.glow;
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = 0.45 + 0.25 * Math.sin(timeSec * 8);
    ctx.beginPath();
    ctx.ellipse(0, -44, 28, 50, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // KO fallen pose
  if (f.action === 'ko') {
    ctx.translate(0, -10);
    ctx.rotate(-Math.PI / 2.15);
  } else if (f.action === 'hurt') {
    ctx.rotate(-0.24);
  }

  const breathe = f.action === 'idle' ? Math.sin(timeSec * 5.2) * 2.2 : 0;
  const walkSwing = f.action === 'walk' ? Math.sin(timeSec * 14) : 0;
  const isCrouching = f.action === 'block';

  const hipX = 0;
  const hipY = isCrouching ? -30 : -38 + breathe * 0.4;
  const shoulderX = isCrouching ? 4 : f.action === 'special' ? 10 : 3;
  const shoulderY = isCrouching ? -58 : -68 + breathe;
  const headX = shoulderX + (f.action === 'hurt' ? -4 : 2);
  const headY = shoulderY - 14;

  // Legs
  ctx.strokeStyle = colors.body;
  let frontFootX = 14 + walkSwing * 14;
  let frontFootY = 0;
  let frontKneeX = 9 + walkSwing * 8;
  let frontKneeY = -19;

  let backFootX = -14 - walkSwing * 14;
  let backFootY = 0;
  let backKneeX = -8 - walkSwing * 8;
  let backKneeY = -19;

  if (f.y < GROUND_Y - 4 && f.action !== 'kick') {
    frontFootX = 12;
    frontFootY = -8;
    frontKneeX = 16;
    frontKneeY = -22;
    backFootX = -14;
    backFootY = -5;
    backKneeX = -10;
    backKneeY = -20;
  } else if (f.action === 'kick') {
    const ext = Math.sin(progress * Math.PI);
    frontKneeX = 24 * ext + 8;
    frontKneeY = -36 - 8 * ext;
    frontFootX = 52 * ext + 12;
    frontFootY = -40 - 10 * ext;
    backFootX = -12;
    backFootY = 0;
  } else if (isCrouching) {
    frontFootX = 16;
    frontKneeX = 14;
    frontKneeY = -16;
    backFootX = -15;
    backKneeX = -10;
    backKneeY = -16;
  }

  drawLimb(ctx, hipX, hipY, backKneeX, backKneeY, 5.5);
  drawLimb(ctx, backKneeX, backKneeY, backFootX, backFootY, 5);
  drawLimb(ctx, hipX, hipY, frontKneeX, frontKneeY, 5.5);
  drawLimb(ctx, frontKneeX, frontKneeY, frontFootX, frontFootY, 5);

  // Torso
  drawLimb(ctx, hipX, hipY, shoulderX, shoulderY, 6.5);

  // Arms
  let frontElbowX = shoulderX + 14;
  let frontElbowY = shoulderY + 10;
  let frontHandX = shoulderX + 24;
  let frontHandY = shoulderY + 2;

  let backElbowX = shoulderX - 10;
  let backElbowY = shoulderY + 12;
  let backHandX = shoulderX + 8;
  let backHandY = shoulderY + 6;

  if (f.action === 'punch') {
    const ext = Math.sin(progress * Math.PI);
    frontElbowX = shoulderX + 24 * ext + 6;
    frontElbowY = shoulderY + 2;
    frontHandX = shoulderX + 48 * ext + 10;
    frontHandY = shoulderY - 1;
    backElbowX = shoulderX - 10;
    backHandX = shoulderX + 4;
  } else if (f.action === 'special') {
    const ext = Math.sin(progress * Math.PI);
    frontElbowX = shoulderX + 22 * ext + 8;
    frontElbowY = shoulderY - 10 * ext;
    frontHandX = shoulderX + 44 * ext + 12;
    frontHandY = shoulderY - 26 * ext;
  } else if (f.action === 'block') {
    frontElbowX = shoulderX + 16;
    frontElbowY = shoulderY + 6;
    frontHandX = shoulderX + 14;
    frontHandY = shoulderY - 12;
    backElbowX = shoulderX + 8;
    backElbowY = shoulderY + 10;
    backHandX = shoulderX + 12;
    backHandY = shoulderY - 8;
  } else if (f.action === 'win') {
    const wave = Math.sin(timeSec * 8) * 5;
    frontElbowX = shoulderX + 12;
    frontElbowY = shoulderY - 16;
    frontHandX = shoulderX + 16;
    frontHandY = shoulderY - 34 + wave;
  } else if (f.action === 'walk') {
    frontHandX = shoulderX + 18 - walkSwing * 8;
    backHandX = shoulderX - 8 + walkSwing * 8;
  }

  drawLimb(ctx, shoulderX, shoulderY, backElbowX, backElbowY, 4.5);
  drawLimb(ctx, backElbowX, backElbowY, backHandX, backHandY, 4.5);
  drawLimb(ctx, shoulderX, shoulderY, frontElbowX, frontElbowY, 5);
  drawLimb(ctx, frontElbowX, frontElbowY, frontHandX, frontHandY, 5);

  // Strike trail highlight
  if (
    (f.action === 'punch' || f.action === 'special') &&
    progress > 0.15 &&
    progress < 0.75
  ) {
    ctx.fillStyle = colors.accent;
    ctx.beginPath();
    ctx.arc(frontHandX, frontHandY, f.action === 'special' ? 8 : 5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (f.action === 'kick' && progress > 0.15 && progress < 0.75) {
    ctx.fillStyle = colors.accent;
    ctx.beginPath();
    ctx.arc(frontFootX, frontFootY, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head
  ctx.fillStyle = colors.body;
  ctx.beginPath();
  ctx.arc(headX, headY, 12.5, 0, Math.PI * 2);
  ctx.fill();

  // Headband + trailing ribbon
  ctx.strokeStyle = colors.accent;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(headX - 12, headY - 4);
  ctx.lineTo(headX + 12, headY - 4);
  ctx.stroke();

  const ribbonWave = Math.sin(timeSec * 10 + f.x * 0.04) * 4;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(headX - 12, headY - 4);
  ctx.quadraticCurveTo(headX - 22, headY - 7 + ribbonWave, headX - 28, headY + 2 + ribbonWave);
  ctx.stroke();

  // Guard Shield Arc when blocking
  if (f.action === 'block') {
    ctx.strokeStyle = colors.shield;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(shoulderX + 12, shoulderY + 6, 30, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();
  }

  ctx.restore();
}

export function StickmanFightGame({
  lang = 'ar',
  soundEnabled = true,
  gameReward = GAME_WIN_REWARD,
  isFullscreen = false,
  onExitFullscreen,
  onWinGame,
}: StickmanFightGameProps) {
  const isEn = lang === 'en';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [phase, setPhase] = useState<FightPhase>('TITLE_MENU');
  const [hud, setHud] = useState({
    playerHp: 100,
    cpuHp: 100,
    playerEnergy: 35,
    timeLeft: ROUND_SECONDS,
    playerCombo: 0,
  });
  const [stats, setStats] = useState({ wins: 0, losses: 0 });
  const [winner, setWinner] = useState<'player' | 'cpu' | 'draw' | null>(null);
  const [summary, setSummary] = useState({ damageDealt: 0, maxCombo: 0, durationSec: 0 });

  const phaseRef = useRef<FightPhase>('TITLE_MENU');
  const soundEnabledRef = useRef(soundEnabled);
  const onWinGameRef = useRef(onWinGame);
  const isEnRef = useRef(isEn);

  soundEnabledRef.current = soundEnabled;
  onWinGameRef.current = onWinGame;
  isEnRef.current = isEn;

  const inputRef = useRef({
    left: false,
    right: false,
    up: false,
    block: false,
  });

  const gameRef = useRef<{
    player: Fighter;
    cpu: Fighter;
    effects: FloatingEffect[];
    particles: SparkParticle[];
    timeLeft: number;
    shakeTimer: number;
    aiThinkTimer: number;
    aiMoveDir: -1 | 0 | 1;
    damageDealt: number;
    maxCombo: number;
    elapsedSec: number;
  }>({
    player: createFighter(195, 1),
    cpu: createFighter(565, -1),
    effects: [],
    particles: [],
    timeLeft: ROUND_SECONDS,
    shakeTimer: 0,
    aiThinkTimer: 0,
    aiMoveDir: 0,
    damageDealt: 0,
    maxCombo: 0,
    elapsedSec: 0,
  });

  const spawnHitEffects = (
    x: number,
    y: number,
    text: string,
    color: string,
    count = 8
  ) => {
    const g = gameRef.current;
    g.effects.push({
      x,
      y,
      vy: -42,
      text,
      color,
      life: 0.75,
      maxLife: 0.75,
    });
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const speed = 90 + Math.random() * 140;
      g.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        size: 2.5 + Math.random() * 2.5,
        color,
        life: 0.36,
        maxLife: 0.36,
      });
    }
  };

  const triggerAttack = useCallback((who: 'player' | 'cpu', move: 'punch' | 'kick' | 'special') => {
    if (phaseRef.current !== 'PLAYING') return;
    const f = who === 'player' ? gameRef.current.player : gameRef.current.cpu;
    if (
      f.cooldown > 0 ||
      f.action === 'hurt' ||
      f.action === 'ko' ||
      f.action === 'win'
    ) {
      return;
    }

    if (move === 'special') {
      if (f.energy < 100) return;
      f.energy = 0;
      f.action = 'special';
      f.actionTimer = 0;
      f.actionDuration = 0.38;
      f.cooldown = 0.44;
      f.vx = f.facing * 360;
      f.vy = -210;
    } else if (move === 'kick') {
      f.action = 'kick';
      f.actionTimer = 0;
      f.actionDuration = 0.34;
      f.cooldown = 0.4;
    } else {
      f.action = 'punch';
      f.actionTimer = 0;
      f.actionDuration = 0.24;
      f.cooldown = 0.28;
    }
    f.hasHitCurrentSwing = false;
    if (who === 'player') {
      playSoundEffect('tap', soundEnabledRef.current);
    }
  }, []);

  const triggerJump = useCallback(() => {
    if (phaseRef.current !== 'PLAYING') return;
    const p = gameRef.current.player;
    if (p.y >= GROUND_Y - 1 && p.action !== 'hurt' && p.action !== 'ko') {
      p.vy = JUMP_VELOCITY;
      p.action = 'jump';
      playSoundEffect('tap', soundEnabledRef.current);
    }
  }, []);

  const startFight = useCallback(() => {
    playSoundEffect('tap', soundEnabledRef.current);
    gameRef.current = {
      player: createFighter(195, 1),
      cpu: createFighter(565, -1),
      effects: [],
      particles: [],
      timeLeft: ROUND_SECONDS,
      shakeTimer: 0,
      aiThinkTimer: 0.2,
      aiMoveDir: 0,
      damageDealt: 0,
      maxCombo: 0,
      elapsedSec: 0,
    };
    inputRef.current = { left: false, right: false, up: false, block: false };
    setWinner(null);
    setHud({
      playerHp: 100,
      cpuHp: 100,
      playerEnergy: 35,
      timeLeft: ROUND_SECONDS,
      playerCombo: 0,
    });
    phaseRef.current = 'PLAYING';
    setPhase('PLAYING');
  }, []);

  // Keyboard Controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (phaseRef.current !== 'PLAYING') return;
      const key = e.key.toLowerCase();

      if (key === 'arrowleft' || key === 'a') {
        inputRef.current.left = true;
      } else if (key === 'arrowright' || key === 'd') {
        inputRef.current.right = true;
      } else if (key === 'arrowup' || key === 'w' || e.code === 'Space') {
        if (e.code === 'Space' || key === 'arrowup') {
          e.preventDefault();
        }
        if (!e.repeat) triggerJump();
      } else if (key === 'l' || key === 'c' || key === 'arrowdown' || key === 's') {
        if (key === 'arrowdown') e.preventDefault();
        inputRef.current.block = true;
      } else if (key === 'j' || key === 'z') {
        if (!e.repeat) triggerAttack('player', 'punch');
      } else if (key === 'k' || key === 'x') {
        if (!e.repeat) triggerAttack('player', 'kick');
      } else if (key === 'u' || key === 'shift') {
        if (!e.repeat) triggerAttack('player', 'special');
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === 'arrowleft' || key === 'a') {
        inputRef.current.left = false;
      } else if (key === 'arrowright' || key === 'd') {
        inputRef.current.right = false;
      } else if (key === 'l' || key === 'c' || key === 'arrowdown' || key === 's') {
        inputRef.current.block = false;
      }
    };

    const clearInputs = () => {
      inputRef.current = { left: false, right: false, up: false, block: false };
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', clearInputs);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', clearInputs);
    };
  }, [triggerAttack, triggerJump]);

  // Main 60fps Game & Canvas Render Loop
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let hudSyncAccum = 0;
    let isDarkCached = document.documentElement.classList.contains('dark');
    const themeObserver = new MutationObserver(() => {
      isDarkCached = document.documentElement.classList.contains('dark');
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    let cachedCanvas: HTMLCanvasElement | null = canvasRef.current;
    let cachedCtx: CanvasRenderingContext2D | null =
      cachedCanvas?.getContext('2d', { alpha: false }) ?? null;

    const finishRound = (result: 'player' | 'cpu' | 'draw') => {
      if (phaseRef.current !== 'PLAYING') return;
      phaseRef.current = 'GAME_OVER';
      setPhase('GAME_OVER');
      setWinner(result);

      const g = gameRef.current;
      if (result === 'player') {
        g.player.action = 'win';
        g.cpu.action = 'ko';
        setStats((s) => ({ ...s, wins: s.wins + 1 }));
        onWinGameRef.current(
          isEnRef.current ? 'Stickman Fight' : 'لعبة قتال ستيك مان'
        );
      } else if (result === 'cpu') {
        g.cpu.action = 'win';
        g.player.action = 'ko';
        playSoundEffect('penalty', soundEnabledRef.current);
        setStats((s) => ({ ...s, losses: s.losses + 1 }));
      } else {
        playSoundEffect('tap', soundEnabledRef.current);
      }

      setSummary({
        damageDealt: g.damageDealt,
        maxCombo: g.maxCombo,
        durationSec: Math.max(1, Math.round(g.elapsedSec)),
      });
      setHud({
        playerHp: Math.max(0, Math.round(g.player.hp)),
        cpuHp: Math.max(0, Math.round(g.cpu.hp)),
        playerEnergy: Math.round(g.player.energy),
        timeLeft: Math.max(0, Math.ceil(g.timeLeft)),
        playerCombo: g.player.comboCount,
      });
    };

    const resolveStrike = (
      attacker: Fighter,
      defender: Fighter,
      attackerSide: 'player' | 'cpu'
    ) => {
      if (attacker.hasHitCurrentSwing) return;
      const isStrike =
        attacker.action === 'punch' ||
        attacker.action === 'kick' ||
        attacker.action === 'special';
      if (!isStrike || attacker.actionDuration <= 0) return;

      const progress = attacker.actionTimer / attacker.actionDuration;
      if (progress < 0.25 || progress > 0.72) return;

      const reach =
        attacker.action === 'special'
          ? 94
          : attacker.action === 'kick'
          ? 78
          : 66;
      const dx = (defender.x - attacker.x) * attacker.facing;
      const dy = Math.abs(defender.y - attacker.y);

      if (dx >= -12 && dx <= reach && dy < 72) {
        attacker.hasHitCurrentSwing = true;

        const baseDmg =
          attacker.action === 'special' ? 28 : attacker.action === 'kick' ? 16 : 10;
        const isBlocked =
          defender.action === 'block' && defender.facing !== attacker.facing;
        const finalDmg = isBlocked ? Math.max(2, Math.round(baseDmg * 0.22)) : baseDmg;

        defender.hp = Math.max(0, defender.hp - finalDmg);
        attacker.energy = Math.min(100, attacker.energy + (isBlocked ? 8 : 22));
        defender.energy = Math.min(100, defender.energy + 12);

        if (isBlocked) {
          defender.vx = attacker.facing * 95;
          spawnHitEffects(
            defender.x - attacker.facing * 12,
            defender.y - 54,
            isEnRef.current ? 'BLOCK' : 'صد!',
            '#38bdf8',
            6
          );
          playSoundEffect('tap', soundEnabledRef.current);
        } else {
          defender.action = 'hurt';
          defender.actionTimer = 0;
          defender.actionDuration = attacker.action === 'special' ? 0.34 : 0.22;
          defender.vx =
            attacker.facing * (attacker.action === 'special' ? 280 : 185);
          if (attacker.action === 'special') {
            defender.vy = -210;
          }
          defender.comboCount = 0;
          attacker.comboCount += 1;

          if (attackerSide === 'player') {
            gameRef.current.damageDealt += finalDmg;
            if (attacker.comboCount > gameRef.current.maxCombo) {
              gameRef.current.maxCombo = attacker.comboCount;
            }
          }

          gameRef.current.shakeTimer = attacker.action === 'special' ? 0.22 : 0.1;
          spawnHitEffects(
            defender.x,
            defender.y - 56,
            attacker.action === 'special' ? `-${finalDmg}!` : `-${finalDmg}`,
            attackerSide === 'player' ? '#10b981' : '#ef4444',
            attacker.action === 'special' ? 14 : 8
          );
          if (attackerSide === 'cpu') {
            playSoundEffect('penalty', soundEnabledRef.current);
          } else {
            playSoundEffect('task', soundEnabledRef.current);
          }
        }
      }
    };

    const updateFighterPhysics = (
      f: Fighter,
      dt: number,
      desiredVx: number,
      wantsBlock: boolean
    ) => {
      if (f.cooldown > 0) f.cooldown = Math.max(0, f.cooldown - dt);

      const isBusy =
        f.action === 'punch' ||
        f.action === 'kick' ||
        f.action === 'special' ||
        f.action === 'hurt' ||
        f.action === 'ko' ||
        f.action === 'win';

      if (isBusy) {
        f.actionTimer += dt;
        if (
          f.action !== 'ko' &&
          f.action !== 'win' &&
          f.actionTimer >= f.actionDuration
        ) {
          f.action = f.y < GROUND_Y - 1 ? 'jump' : 'idle';
          f.actionTimer = 0;
          f.actionDuration = 0;
        }
      } else {
        if (wantsBlock && f.y >= GROUND_Y - 1) {
          f.action = 'block';
          f.vx = 0;
        } else {
          f.vx = desiredVx;
          if (f.y < GROUND_Y - 1) {
            f.action = 'jump';
          } else if (Math.abs(desiredVx) > 10) {
            f.action = 'walk';
          } else {
            f.action = 'idle';
          }
        }
      }

      if (f.action === 'hurt' || f.action === 'special') {
        f.vx *= Math.pow(0.06, dt);
      }

      f.x += f.vx * dt;
      f.vy += GRAVITY * dt;
      f.y += f.vy * dt;

      if (f.y >= GROUND_Y) {
        f.y = GROUND_Y;
        f.vy = 0;
      }

      f.x = Math.max(48, Math.min(ARENA_WIDTH - 48, f.x));
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const timeSec = now / 1000;
      const g = gameRef.current;

      if (phaseRef.current === 'PLAYING') {
        g.elapsedSec += dt;
        g.timeLeft = Math.max(0, g.timeLeft - dt);
        if (g.shakeTimer > 0) g.shakeTimer = Math.max(0, g.shakeTimer - dt);

        if (g.player.action !== 'hurt' && g.player.action !== 'special') {
          g.player.facing = g.cpu.x >= g.player.x ? 1 : -1;
        }
        if (g.cpu.action !== 'hurt' && g.cpu.action !== 'special') {
          g.cpu.facing = g.player.x >= g.cpu.x ? 1 : -1;
        }

        const inp = inputRef.current;
        let playerVx = 0;
        if (inp.left && !inp.right) playerVx = -PLAYER_SPEED;
        if (inp.right && !inp.left) playerVx = PLAYER_SPEED;
        updateFighterPhysics(g.player, dt, playerVx, inp.block);

        // CPU AI Decision
        g.aiThinkTimer -= dt;
        const dist = Math.abs(g.player.x - g.cpu.x);
        const dirToPlayer: -1 | 1 = g.player.x >= g.cpu.x ? 1 : -1;
        let cpuBlock = false;

        if (g.aiThinkTimer <= 0) {
          g.aiThinkTimer = 0.14 + Math.random() * 0.16;
          if (dist > 82) {
            g.aiMoveDir = dirToPlayer;
          } else if (dist < 42 && Math.random() < 0.35) {
            g.aiMoveDir = dirToPlayer === 1 ? -1 : 1;
          } else {
            g.aiMoveDir = 0;
          }

          const playerAttacking =
            g.player.action === 'punch' ||
            g.player.action === 'kick' ||
            g.player.action === 'special';

          if (dist < 88 && playerAttacking && Math.random() < 0.35) {
            cpuBlock = true;
          } else if (dist <= 78 && g.cpu.cooldown <= 0) {
            const roll = Math.random();
            if (g.cpu.energy >= 100 && roll < 0.45) {
              triggerAttack('cpu', 'special');
            } else if (roll < 0.42) {
              triggerAttack('cpu', 'punch');
            } else if (roll < 0.72) {
              triggerAttack('cpu', 'kick');
            }
          } else if (dist > 140 && Math.random() < 0.08 && g.cpu.y >= GROUND_Y - 1) {
            g.cpu.vy = JUMP_VELOCITY;
          }
        }

        updateFighterPhysics(g.cpu, dt, g.aiMoveDir * CPU_SPEED, cpuBlock);

        const sep = g.cpu.x - g.player.x;
        if (Math.abs(sep) < 34 && Math.abs(g.player.y - g.cpu.y) < 55) {
          const push = (34 - Math.abs(sep)) * 0.5;
          if (sep >= 0) {
            g.player.x = Math.max(48, g.player.x - push);
            g.cpu.x = Math.min(ARENA_WIDTH - 48, g.cpu.x + push);
          } else {
            g.player.x = Math.min(ARENA_WIDTH - 48, g.player.x + push);
            g.cpu.x = Math.max(48, g.cpu.x - push);
          }
        }

        resolveStrike(g.player, g.cpu, 'player');
        resolveStrike(g.cpu, g.player, 'cpu');

        g.player.energy = Math.min(100, g.player.energy + dt * 5);
        g.cpu.energy = Math.min(100, g.cpu.energy + dt * 4.5);

        if (g.cpu.hp <= 0) {
          finishRound('player');
        } else if (g.player.hp <= 0) {
          finishRound('cpu');
        } else if (g.timeLeft <= 0) {
          if (g.player.hp > g.cpu.hp) finishRound('player');
          else if (g.cpu.hp > g.player.hp) finishRound('cpu');
          else finishRound('draw');
        }

        hudSyncAccum += dt;
        if (hudSyncAccum >= 0.08) {
          hudSyncAccum = 0;
          setHud({
            playerHp: Math.max(0, Math.round(g.player.hp)),
            cpuHp: Math.max(0, Math.round(g.cpu.hp)),
            playerEnergy: Math.round(g.player.energy),
            timeLeft: Math.max(0, Math.ceil(g.timeLeft)),
            playerCombo: g.player.comboCount,
          });
        }
      }

      // In-place particle & floating effect updates (zero per-frame array allocations)
      let writeEf = 0;
      for (let i = 0; i < g.effects.length; i += 1) {
        const ef = g.effects[i];
        ef.life -= dt;
        ef.y += ef.vy * dt;
        if (ef.life > 0) {
          g.effects[writeEf++] = ef;
        }
      }
      g.effects.length = writeEf;

      let writePt = 0;
      for (let i = 0; i < g.particles.length; i += 1) {
        const pt = g.particles[i];
        pt.life -= dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 400 * dt;
        if (pt.life > 0) {
          g.particles[writePt++] = pt;
        }
      }
      g.particles.length = writePt;

      if (canvasRef.current !== cachedCanvas) {
        cachedCanvas = canvasRef.current;
        cachedCtx = cachedCanvas?.getContext('2d', { alpha: false }) ?? null;
      }
      const ctx = cachedCtx;
      if (cachedCanvas && ctx) {
        const isDark = isDarkCached;
        ctx.save();

        if (g.shakeTimer > 0) {
          const mag = 5 * (g.shakeTimer / 0.22);
          ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
        }

        // Arena Backdrop
        ctx.fillStyle = isDark ? '#0f0f10' : '#fafafa';
        ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

        // Subtle Grid Lines
        ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.05)';
        ctx.lineWidth = 1;
        for (let gx = 40; gx < ARENA_WIDTH; gx += 48) {
          ctx.beginPath();
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, GROUND_Y);
          ctx.stroke();
        }
        for (let gy = 56; gy < GROUND_Y; gy += 48) {
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.lineTo(ARENA_WIDTH, gy);
          ctx.stroke();
        }

        // Arena Floor (includes extra space at bottom where on-screen controls sit)
        ctx.fillStyle = isDark ? '#161618' : '#e4e4e7';
        ctx.fillRect(0, GROUND_Y, ARENA_WIDTH, ARENA_HEIGHT - GROUND_Y);
        ctx.strokeStyle = isDark ? '#3f3f46' : '#a1a1aa';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, GROUND_Y);
        ctx.lineTo(ARENA_WIDTH, GROUND_Y);
        ctx.stroke();

        // Draw Fighters
        const fighterStroke = isDark ? '#fafafa' : '#18181b';
        drawStickman(ctx, g.cpu, timeSec, {
          body: fighterStroke,
          accent: '#ef4444',
          shield: '#f87171',
          glow: '#ef4444',
        });
        drawStickman(ctx, g.player, timeSec, {
          body: fighterStroke,
          accent: '#10b981',
          shield: '#38bdf8',
          glow: '#10b981',
        });

        // Draw Spark Particles
        for (const pt of g.particles) {
          ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Draw Floating Damage / Block Callouts
        if (g.effects.length > 0) {
          ctx.font = 'bold 16px "IBM Plex Mono", monospace';
          ctx.textAlign = 'center';
          for (const ef of g.effects) {
            ctx.globalAlpha = Math.max(0, ef.life / ef.maxLife);
            ctx.fillStyle = ef.color;
            ctx.fillText(ef.text, ef.x, ef.y);
          }
          ctx.globalAlpha = 1;
        }

        ctx.restore();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      themeObserver.disconnect();
    };
  }, [triggerAttack]);

  const holdButtonProps = (field: 'left' | 'right' | 'block') => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      inputRef.current[field] = true;
    },
    onPointerUp: () => {
      inputRef.current[field] = false;
    },
    onPointerLeave: () => {
      inputRef.current[field] = false;
    },
    onPointerCancel: () => {
      inputRef.current[field] = false;
    },
  });

  return (
    <div
      className={
        isFullscreen
          ? 'w-full h-full flex-1 flex flex-col min-h-0'
          : 'w-full min-w-0 space-y-2'
      }
    >
      {/* Unified Arena Container (HUD + Canvas + In-Game Touch Controls all inside!) */}
      <div
        className={`relative w-full overflow-hidden bg-[#fafafa] dark:bg-[#0f0f10] select-none ${
          isFullscreen
            ? 'h-full flex-1 rounded-none border-0'
            : 'h-[245px] sm:h-[340px] rounded-2xl border border-zinc-200 dark:border-[#262626]'
        }`}
      >
        {/* Canvas Layer */}
        <canvas
          ref={canvasRef}
          width={ARENA_WIDTH}
          height={ARENA_HEIGHT}
          className="w-full h-full block object-contain"
        />

        {/* In-Arena Top HUD */}
        <div
          dir="ltr"
          className="absolute top-0 inset-x-0 z-20 px-2 py-1.5 sm:px-5 sm:py-3 pointer-events-none flex items-start justify-between gap-1.5 sm:gap-4"
        >
          {/* Player Health & Energy */}
          <div className="flex-1 min-w-0 max-w-[230px] bg-white/92 dark:bg-zinc-900/90 border border-zinc-200/80 dark:border-white/15 rounded-xl px-2 py-1 sm:px-2.5 sm:py-1.5 space-y-1">
            <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-bold">
              <span className="text-emerald-600 dark:text-emerald-400">
                {isEn ? 'You' : 'أنت'}
              </span>
              <span className="font-mono-num text-zinc-800 dark:text-zinc-200">
                {hud.playerHp}/100
              </span>
            </div>
            <div className="h-1.5 sm:h-2 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all duration-100"
                style={{ width: `${hud.playerHp}%` }}
              />
            </div>
            <div className="flex items-center gap-1.5">
              <div className="flex-1 h-1 sm:h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                <div
                  className={`h-full transition-all duration-100 ${
                    hud.playerEnergy >= 100 ? 'bg-amber-400' : 'bg-sky-500'
                  }`}
                  style={{ width: `${hud.playerEnergy}%` }}
                />
              </div>
              <span className="text-[9px] sm:text-[10px] font-mono-num font-bold text-zinc-600 dark:text-zinc-300">
                {hud.playerEnergy}%
              </span>
            </div>
          </div>

          {/* Center Timer + Exit Fullscreen (when fullscreen) */}
          <div className="flex flex-col items-center gap-1 shrink-0">
            <div className="bg-white/92 dark:bg-zinc-900/90 border border-zinc-200/80 dark:border-white/15 rounded-xl px-2 sm:px-3 py-0.5 sm:py-1 text-center">
              <div className="text-sm sm:text-lg font-mono-num font-extrabold text-zinc-950 dark:text-white leading-tight">
                {hud.timeLeft}
              </div>
              <div className="text-[9px] sm:text-[10px] text-zinc-500 dark:text-zinc-400 font-mono-num leading-none pb-0.5">
                {isEn ? `W ${stats.wins} · L ${stats.losses}` : `${stats.wins} ف · ${stats.losses} خ`}
              </div>
            </div>

            {isFullscreen && onExitFullscreen && (
              <button
                type="button"
                onClick={onExitFullscreen}
                className="pointer-events-auto min-h-[30px] px-2.5 py-1 rounded-lg bg-zinc-950/90 text-white dark:bg-white/95 dark:text-black text-[11px] font-bold inline-flex items-center gap-1.5 shadow-sm hover:opacity-90 cursor-pointer"
                aria-label={isEn ? 'Exit fullscreen' : 'خروج من ملء الشاشة'}
              >
                <Minimize2 className="w-3.5 h-3.5" />
                <span>{isEn ? 'Exit' : 'خروج'}</span>
              </button>
            )}
          </div>

          {/* CPU Health */}
          <div className="flex-1 min-w-0 max-w-[230px] bg-white/92 dark:bg-zinc-900/90 border border-zinc-200/80 dark:border-white/15 rounded-xl px-2 py-1 sm:px-2.5 sm:py-1.5 space-y-1">
            <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-bold">
              <span className="font-mono-num text-zinc-800 dark:text-zinc-200">
                {hud.cpuHp}/100
              </span>
              <span className="text-red-600 dark:text-red-400">
                {isEn ? 'CPU' : 'الحاسوب'}
              </span>
            </div>
            <div className="h-1.5 sm:h-2 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden flex justify-end">
              <div
                className="h-full bg-red-500 transition-all duration-100"
                style={{ width: `${hud.cpuHp}%` }}
              />
            </div>
            <div className="text-right text-[9px] sm:text-[10px] font-mono-num text-zinc-600 dark:text-zinc-300 truncate">
              {hud.playerCombo >= 2
                ? isEn
                  ? `${hud.playerCombo}x Combo`
                  : `كومبو ${hud.playerCombo}x`
                : isEn
                ? 'Stickman Arena'
                : 'حلبة القتال'}
            </div>
          </div>
        </div>

        {/* In-Arena On-Screen Controls (Inside Bottom Corners of the Game) */}
        {phase === 'PLAYING' && (
          <div
            dir="ltr"
            className={`absolute bottom-0 inset-x-0 z-20 flex items-end justify-between gap-1.5 pointer-events-none touch-none select-none ${
              isFullscreen ? 'px-3.5 pt-3 pb-4 sm:px-5 sm:pb-5' : 'p-2 sm:p-3.5'
            }`}
          >
            {/* Movement Pad (Bottom Left inside arena) */}
            <div className="flex items-center gap-1 sm:gap-2 pointer-events-auto shrink-0">
              <button
                type="button"
                {...holdButtonProps('left')}
                className={`${
                  isFullscreen ? 'w-11 h-11 sm:w-12 sm:h-12' : 'w-8 h-9 sm:w-11 sm:h-11'
                } rounded-xl bg-zinc-900/85 dark:bg-zinc-800/85 border border-white/25 text-white active:scale-95 active:bg-zinc-900 dark:active:bg-zinc-700 flex items-center justify-center cursor-pointer touch-none`}
                aria-label={isEn ? 'Move Left' : 'تحرك لليسار'}
              >
                <ArrowLeft className={isFullscreen ? 'w-5 h-5' : 'w-4 h-4 sm:w-5 sm:h-5'} />
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  triggerJump();
                }}
                className={`${
                  isFullscreen ? 'w-11 h-11 sm:w-12 sm:h-12' : 'w-8 h-9 sm:w-11 sm:h-11'
                } rounded-xl bg-zinc-900/85 dark:bg-zinc-800/85 border border-white/25 text-white active:scale-95 active:bg-zinc-900 dark:active:bg-zinc-700 flex items-center justify-center cursor-pointer touch-none`}
                aria-label={isEn ? 'Jump' : 'قفز'}
              >
                <ArrowUp className={isFullscreen ? 'w-5 h-5' : 'w-4 h-4 sm:w-5 sm:h-5'} />
              </button>
              <button
                type="button"
                {...holdButtonProps('right')}
                className={`${
                  isFullscreen ? 'w-11 h-11 sm:w-12 sm:h-12' : 'w-8 h-9 sm:w-11 sm:h-11'
                } rounded-xl bg-zinc-900/85 dark:bg-zinc-800/85 border border-white/25 text-white active:scale-95 active:bg-zinc-900 dark:active:bg-zinc-700 flex items-center justify-center cursor-pointer touch-none`}
                aria-label={isEn ? 'Move Right' : 'تحرك لليمين'}
              >
                <ArrowRight className={isFullscreen ? 'w-5 h-5' : 'w-4 h-4 sm:w-5 sm:h-5'} />
              </button>
            </div>

            {/* Combat Actions (Bottom Right inside arena) */}
            <div className="flex items-center gap-1 sm:gap-2 pointer-events-auto shrink-0">
              <button
                type="button"
                {...holdButtonProps('block')}
                className={`${
                  isFullscreen
                    ? 'min-h-[44px] sm:min-h-[48px] px-3 sm:px-3.5 text-xs'
                    : 'min-h-[36px] sm:min-h-[44px] px-2 sm:px-3 text-[10px] sm:text-xs'
                } rounded-xl bg-zinc-900/85 dark:bg-zinc-800/85 border border-sky-400/50 text-white font-bold inline-flex items-center gap-1 active:scale-95 cursor-pointer touch-none`}
                aria-label={isEn ? 'Block' : 'دفاع'}
              >
                <Shield className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span className={isFullscreen ? 'inline' : 'hidden sm:inline'}>
                  {isEn ? 'Block' : 'دفاع'}
                </span>
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  triggerAttack('player', 'punch');
                }}
                className={`${
                  isFullscreen
                    ? 'min-h-[44px] sm:min-h-[48px] px-3.5 sm:px-4 text-xs'
                    : 'min-h-[36px] sm:min-h-[44px] px-2 sm:px-3.5 text-[10px] sm:text-xs'
                } rounded-xl bg-emerald-600/90 hover:bg-emerald-500 text-white border border-emerald-300/40 font-bold active:scale-95 transition-transform cursor-pointer touch-none`}
              >
                {isEn ? 'Punch' : 'لكمة'}
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  triggerAttack('player', 'kick');
                }}
                className={`${
                  isFullscreen
                    ? 'min-h-[44px] sm:min-h-[48px] px-3.5 sm:px-4 text-xs'
                    : 'min-h-[36px] sm:min-h-[44px] px-2 sm:px-3.5 text-[10px] sm:text-xs'
                } rounded-xl bg-zinc-950/85 dark:bg-white/90 text-white dark:text-black border border-white/25 font-bold active:scale-95 transition-transform cursor-pointer touch-none`}
              >
                {isEn ? 'Kick' : 'ركلة'}
              </button>
              <button
                type="button"
                disabled={hud.playerEnergy < 100}
                onPointerDown={(e) => {
                  e.preventDefault();
                  triggerAttack('player', 'special');
                }}
                className={`${
                  isFullscreen
                    ? 'min-h-[44px] sm:min-h-[48px] px-3 sm:px-3.5 text-xs'
                    : 'min-h-[36px] sm:min-h-[44px] px-2 sm:px-3 text-[10px] sm:text-xs'
                } rounded-xl font-bold inline-flex items-center gap-1 transition-all touch-none ${
                  hud.playerEnergy >= 100
                    ? 'bg-amber-400 text-black border border-amber-200 active:scale-95 cursor-pointer'
                    : 'bg-zinc-800/45 text-zinc-400 border border-white/10 cursor-not-allowed'
                }`}
                aria-label={isEn ? 'Special' : 'ضربة خاصة'}
              >
                <Zap className="w-3.5 h-3.5 shrink-0" />
                <span className={isFullscreen ? 'inline' : 'hidden sm:inline'}>
                  {isEn ? 'Special' : 'خاصة'}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Title Overlay */}
        {phase === 'TITLE_MENU' && (
          <div className="absolute inset-0 z-30 bg-white/92 dark:bg-black/88 flex flex-col items-center justify-center text-center p-4 gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-zinc-950 text-white dark:bg-white dark:text-black flex items-center justify-center">
              <Swords className="w-5 h-5" />
            </div>
            <div className="space-y-1 max-w-md">
              <h3 className="text-base sm:text-xl font-extrabold text-zinc-950 dark:text-white">
                {isEn ? 'Stickman Fight' : 'قتال ستيك مان'}
              </h3>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300">
                {isEn
                  ? `Defeat the rival stickman to earn +${gameReward} U.`
                  : `اهزم مقاتل الحاسوب لتربح +${gameReward} U.`}
              </p>
            </div>
            <button
              type="button"
              onClick={startFight}
              className="min-h-[44px] px-7 py-2.5 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black font-bold text-sm hover:opacity-90 transition-opacity cursor-pointer"
            >
              {isEn ? 'Start Fight' : 'ابدأ القتال'}
            </button>
          </div>
        )}

        {/* Game Over Overlay */}
        {phase === 'GAME_OVER' && (
          <div className="absolute inset-0 z-30 bg-white/92 dark:bg-black/88 flex flex-col items-center justify-center text-center p-4 gap-3">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center ${
                winner === 'player'
                  ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                  : winner === 'cpu'
                  ? 'bg-red-500/20 text-red-600 dark:text-red-400'
                  : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200'
              }`}
            >
              {winner === 'player' ? (
                <Trophy className="w-5 h-5" />
              ) : (
                <Sparkles className="w-5 h-5" />
              )}
            </div>

            <div className="space-y-1">
              <h3
                className={`text-base sm:text-xl font-extrabold ${
                  winner === 'player'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : winner === 'cpu'
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-zinc-900 dark:text-white'
                }`}
              >
                {winner === 'player'
                  ? isEn
                    ? `Knockout Victory! +${gameReward} U`
                    : `فوز بالضربة القاضية! +${gameReward} U`
                  : winner === 'cpu'
                  ? isEn
                    ? 'Defeated — Try Again'
                    : 'خسرت الجولة — حاول مجدداً'
                  : isEn
                  ? 'Time Up — Draw'
                  : 'انتهى الوقت — تعادل'}
              </h3>
              <p className="text-xs text-zinc-600 dark:text-zinc-300 font-mono-num">
                {isEn
                  ? `Damage ${summary.damageDealt} · Max Combo ${summary.maxCombo}x · ${summary.durationSec}s`
                  : `الضرر ${summary.damageDealt} · أقصى كومبو ${summary.maxCombo}x · ${summary.durationSec} ث`}
              </p>
            </div>

            <button
              type="button"
              onClick={startFight}
              className="min-h-[44px] px-6 py-2.5 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black font-bold text-sm inline-flex items-center gap-2 hover:opacity-90 transition-opacity cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{isEn ? 'Play Again' : 'العب مجدداً'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Subtle desktop keyboard shortcut tip outside fullscreen */}
      {!isFullscreen && (
        <p className="hidden sm:block text-[11px] text-center text-zinc-500 dark:text-zinc-400">
          {isEn
            ? 'Keyboard: A/D or Arrows move · W/Space jump · S/L block · J Punch · K Kick · U Special'
            : 'لوحة المفاتيح: الأسهم أو A/D حركة · مسافة/W قفز · S/L دفاع · J لكمة · K ركلة · U خاصة'}
        </p>
      )}
    </div>
  );
}
