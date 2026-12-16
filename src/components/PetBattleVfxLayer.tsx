import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CardSide } from '../types/game';
import { PetBattleEffectKind, PetDefinition, getPetById } from '../data/cosmetics';
import { PET_ARTWORK_MAP, PetAvatar, PetVisualState } from './PetAvatar';
import { sound } from '../utils/sound';

/**
 * Network-ready cosmetic battle event emitted whenever a player taps their rare pet.
 * Purely visual (zero impact on card stats, HP, or match outcome).
 */
export interface PetBattleActionEvent {
  id: string;
  petId: string;
  faction: CardSide;
  effectKind: PetBattleEffectKind;
  issuedBy: 'player1' | 'player2';
  timestamp: number;
}

interface UsePetBattleControllerOptions {
  equippedPetId: string | null;
  onEmitNetworkPetEvent?: (event: PetBattleActionEvent) => void;
}

const PET_COOLDOWN_MS = 3000;

export function usePetBattleController({
  equippedPetId,
  onEmitNetworkPetEvent,
}: UsePetBattleControllerOptions) {
  const pet = getPetById(equippedPetId);
  const [visualState, setVisualState] = useState<PetVisualState>('idle');
  const [activeEffect, setActiveEffect] = useState<PetBattleActionEvent | null>(null);
  const [cooldownUntil, setCooldownUntil] = useState<number>(0);
  const [callout, setCallout] = useState<string | null>(null);
  const timerRef = useRef<number[]>([]);
  const originRef = useRef<HTMLButtonElement | null>(null);

  const clearTimers = useCallback(() => {
    timerRef.current.forEach((id) => window.clearTimeout(id));
    timerRef.current = [];
  }, []);

  useEffect(() => {
    return clearTimers;
  }, [clearTimers]);

  const schedule = useCallback((fn: () => void, delay: number) => {
    const id = window.setTimeout(fn, delay);
    timerRef.current.push(id);
  }, []);

  const clearActiveEffect = useCallback(() => {
    setActiveEffect(null);
  }, []);

  const triggerPetTap = useCallback(() => {
    if (!pet) return;
    const now = Date.now();
    if (now < cooldownUntil) {
      sound.playUiClick();
      setVisualState('happy');
      schedule(() => setVisualState('idle'), 300);
      return;
    }

    const event: PetBattleActionEvent = {
      id: `pet-vfx-${now}-${Math.random().toString(36).slice(2, 6)}`,
      petId: pet.id,
      faction: pet.side,
      effectKind: pet.battleEffectKind,
      issuedBy: 'player1',
      timestamp: now,
    };

    onEmitNetworkPetEvent?.(event);

    if (pet.rarity === 'common' || pet.battleEffectKind === 'none') {
      sound.playPetInteract(pet.side);
      setVisualState('happy');
      setCallout(pet.name);
      setCooldownUntil(now + 1000);
      schedule(() => setVisualState('idle'), 480);
      schedule(() => setCallout(null), 1100);
      return;
    }

    setCooldownUntil(now + PET_COOLDOWN_MS);
    setVisualState('attack');
    setActiveEffect(event);

    if (pet.battleEffectKind === 'dark_fireball') {
      sound.playPetFireball();
      schedule(() => setVisualState('idle'), 760);
      schedule(() => setActiveEffect((cur) => (cur?.id === event.id ? null : cur)), 3100);
    } else if (pet.battleEffectKind === 'cyber_flyby') {
      sound.playPetDroneFlyby();
      schedule(() => setVisualState('idle'), 950);
      schedule(() => setActiveEffect((cur) => (cur?.id === event.id ? null : cur)), 1750);
    } else if (pet.battleEffectKind === 'heli_salvo') {
      sound.playPetHeliSalvo();
      schedule(() => setVisualState('idle'), 850);
      schedule(() => setActiveEffect((cur) => (cur?.id === event.id ? null : cur)), 3250);
    }
  }, [pet, cooldownUntil, onEmitNetworkPetEvent, schedule]);

  return {
    pet,
    visualState,
    activeEffect,
    callout,
    originRef,
    triggerPetTap,
    clearActiveEffect,
  };
}

interface PetBattleCompanionButtonProps {
  pet: PetDefinition | undefined;
  visualState: PetVisualState;
  callout: string | null;
  onClick: () => void;
  buttonRef?: React.RefObject<HTMLButtonElement | null>;
  className?: string;
}

/**
 * Background-free transparent cutout companion docked directly above the "В бой" button.
 */
export const PetBattleCompanionButton: React.FC<PetBattleCompanionButtonProps> = ({
  pet,
  visualState,
  callout,
  onClick,
  buttonRef,
  className = '',
}) => {
  if (!pet) return null;

  return (
    <div className={`relative flex flex-col items-center justify-end pointer-events-auto select-none ${className}`}>
      {callout && (
        <div className="pointer-events-none absolute right-full mr-2 top-1/2 -translate-y-1/2 z-40 px-2 py-0.5 rounded-[3px] bg-[#0a111a]/92 border border-[#7fd0ea]/65 text-[10px] font-display uppercase tracking-[0.06em] text-[#eef6fc] shadow-[0_4px_12px_rgba(0,0,0,0.85)] whitespace-nowrap">
          {callout}
        </div>
      )}
      <button
        ref={buttonRef}
        type="button"
        onClick={onClick}
        title={`${pet.name} — ${pet.battleEffectLabel} (нажмите)`}
        aria-label={`Активировать питомца ${pet.name}`}
        className="group relative bg-transparent border-0 p-0 shadow-none outline-none cursor-pointer transition-transform duration-150 hover:scale-110 active:scale-90 focus-visible:outline-none"
      >
        <PetAvatar
          petId={pet.id}
          size="battle"
          visualState={visualState}
          hideAmbientOrb
        />
      </button>
    </div>
  );
};

interface TargetRect {
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
}

interface CanvasParticle {
  kind: 'fire' | 'smoke' | 'spark' | 'ash' | 'debris' | 'ion' | 'dust';
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  endSize: number;
  age: number;
  maxAge: number;
  seed: number;
  rot: number;
  vRot: number;
  colorHot?: string;
  colorMid?: string;
  colorCool?: string;
  alpha: number;
  gravity: number;
  drag: number;
}

interface CraterCrack {
  pts: Array<{ x: number; y: number }>;
  width: number;
}

interface SlagEmber {
  x: number;
  y: number;
  r: number;
  phase: number;
}

interface ProceduralCrater {
  x: number;
  y: number;
  radius: number;
  aspectY: number;
  rot: number;
  createdAt: number;
  fadeStart: number;
  endAt: number;
  outerRim: Array<{ x: number; y: number }>;
  innerCavity: Array<{ x: number; y: number }>;
  tornFlaps: Array<{ pts: Array<{ x: number; y: number }> }>;
  sootSpecks: Array<{ x: number; y: number; r: number; a: number }>;
  cracks: CraterCrack[];
  slag: SlagEmber[];
  smokeCooldown: number;
}

interface FlightRocket {
  sx: number;
  sy: number;
  cx: number;
  cy: number;
  tx: number;
  ty: number;
  launchAt: number;
  hitAt: number;
  hitTriggered: boolean;
  smokeCooldown: number;
}

function seededRand(seed: number): () => number {
  let s = seed | 0 || 1337;
  return () => {
    s = (s * 1664525 + 1013904223) | 0;
    return ((s >>> 0) % 100000) / 100000;
  };
}

function collectEnemyTargets(vw: number, vh: number): TargetRect[] {
  const primaryNodes = Array.from(
    document.querySelectorAll<HTMLElement>('[data-pet-enemy-card="true"]')
  );
  const fallbackNodes =
    primaryNodes.length > 0
      ? primaryNodes
      : Array.from(document.querySelectorAll<HTMLElement>('[data-pet-enemy-hand="true"]'));

  const validRects: TargetRect[] = [];
  for (const el of fallbackNodes) {
    const r = el.getBoundingClientRect();
    if (r.width >= 24 && r.height >= 24 && r.bottom > 4 && r.top < vh * 0.72) {
      validRects.push({
        x: r.left,
        y: r.top,
        w: r.width,
        h: r.height,
        cx: r.left + r.width * 0.5,
        cy: r.top + r.height * 0.52,
      });
    }
  }

  if (validRects.length > 0) {
    return validRects;
  }

  // Fallback enemy card strip coordinates
  const cardW = Math.min(110, vw * 0.16);
  const cardH = cardW * 1.4;
  return [-1, 0, 1].map((offset) => {
    const cx = vw * 0.5 + offset * (cardW + 14);
    const cy = vh * 0.25;
    return {
      x: cx - cardW * 0.5,
      y: cy - cardH * 0.5,
      w: cardW,
      h: cardH,
      cx,
      cy,
    };
  });
}

function createProceduralCrater(
  x: number,
  y: number,
  baseRadius: number,
  createdAt: number,
  seed: number
): ProceduralCrater {
  const rand = seededRand(seed);
  const aspectY = 0.68 + rand() * 0.12;
  const rot = (rand() - 0.5) * 0.6;

  // 32-vertex multi-octave organic jagged outer crater rim (never a regular polygon)
  const outerCount = 32;
  const outerRim: Array<{ x: number; y: number }> = [];
  const p1 = rand() * Math.PI * 2;
  const p2 = rand() * Math.PI * 2;
  for (let i = 0; i < outerCount; i++) {
    const a = (i / outerCount) * Math.PI * 2;
    const harmonic =
      0.16 * Math.sin(a * 3 + p1) +
      0.11 * Math.cos(a * 5 + p2) +
      0.08 * Math.sin(a * 9 + p1 * 1.7);
    const jitter = (rand() - 0.5) * 0.22;
    const r = baseRadius * (0.9 + harmonic + jitter);
    outerRim.push({
      x: Math.cos(a) * r,
      y: Math.sin(a) * r * aspectY,
    });
  }

  // 28-vertex deep sunken penetration cavity inside the crater
  const innerCount = 28;
  const innerCavity: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < innerCount; i++) {
    const a = (i / innerCount) * Math.PI * 2;
    const harmonic = 0.14 * Math.sin(a * 4 + p2) + 0.09 * Math.cos(a * 7 + p1);
    const jitter = (rand() - 0.5) * 0.18;
    const r = baseRadius * (0.56 + harmonic + jitter);
    innerCavity.push({
      x: Math.cos(a) * r + baseRadius * 0.04,
      y: Math.sin(a) * r * aspectY + baseRadius * 0.06,
    });
  }

  // Curled torn metal / table-edge shards clinging around crater rim
  const tornFlaps: Array<{ pts: Array<{ x: number; y: number }> }> = [];
  const flapCount = 5 + Math.floor(rand() * 3);
  for (let i = 0; i < flapCount; i++) {
    const idx = Math.floor(rand() * outerCount);
    const basePt = outerRim[idx];
    const angle = Math.atan2(basePt.y / aspectY, basePt.x);
    const len = baseRadius * (0.28 + rand() * 0.28);
    const sideAngle = angle + (rand() - 0.5) * 0.55;
    tornFlaps.push({
      pts: [
        { x: basePt.x * 0.84, y: basePt.y * 0.84 },
        {
          x: basePt.x + Math.cos(sideAngle) * len,
          y: basePt.y + Math.sin(sideAngle) * len * aspectY - len * 0.18,
        },
        {
          x: outerRim[(idx + 1) % outerCount].x * 0.94,
          y: outerRim[(idx + 1) % outerCount].y * 0.94,
        },
      ],
    });
  }

  // 16 fine blast carbon soot & splinter flecks sprayed radially outward
  const sootSpecks: Array<{ x: number; y: number; r: number; a: number }> = [];
  for (let i = 0; i < 18; i++) {
    const a = rand() * Math.PI * 2;
    const dist = baseRadius * (1.05 + rand() * 1.45);
    sootSpecks.push({
      x: Math.cos(a) * dist,
      y: Math.sin(a) * dist * aspectY,
      r: 0.9 + rand() * 2.4,
      a: 0.35 + rand() * 0.45,
    });
  }

  // 9-12 jagged radial fracture cracks radiating from crater perimeter
  const cracks: CraterCrack[] = [];
  const crackCount = 9 + Math.floor(rand() * 4);
  for (let i = 0; i < crackCount; i++) {
    const baseAngle = (i / crackCount) * Math.PI * 2 + (rand() - 0.5) * 0.42;
    const segs = 3 + Math.floor(rand() * 3);
    const pts: Array<{ x: number; y: number }> = [];
    let dist = baseRadius * 0.86;
    let curA = baseAngle;
    pts.push({
      x: Math.cos(curA) * dist,
      y: Math.sin(curA) * dist * aspectY,
    });
    for (let s = 0; s < segs; s++) {
      dist += baseRadius * (0.28 + rand() * 0.42);
      curA += (rand() - 0.5) * 0.42;
      pts.push({
        x: Math.cos(curA) * dist,
        y: Math.sin(curA) * dist * aspectY,
      });
    }
    cracks.push({
      pts,
      width: 1.0 + rand() * 1.3,
    });
  }

  // Cooling hot slag specks nestled inside deep cavity
  const slag: SlagEmber[] = [];
  for (let i = 0; i < 4; i++) {
    const a = rand() * Math.PI * 2;
    const d = baseRadius * (0.1 + rand() * 0.34);
    slag.push({
      x: Math.cos(a) * d,
      y: Math.sin(a) * d * aspectY,
      r: 1.4 + rand() * 2.1,
      phase: rand() * Math.PI * 2,
    });
  }

  return {
    x,
    y,
    radius: baseRadius,
    aspectY,
    rot,
    createdAt,
    fadeStart: createdAt + 2.05,
    endAt: createdAt + 2.75,
    outerRim,
    innerCavity,
    tornFlaps,
    sootSpecks,
    cracks,
    slag,
    smokeCooldown: 0.06,
  };
}

function traceClosedPts(ctx: CanvasRenderingContext2D, pts: Array<{ x: number; y: number }>) {
  if (pts.length === 0) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.closePath();
}

function drawProceduralCrater(
  ctx: CanvasRenderingContext2D,
  crater: ProceduralCrater,
  elapsed: number
) {
  if (elapsed < crater.createdAt || elapsed > crater.endAt) return;
  const fadeAlpha =
    elapsed <= crater.fadeStart
      ? 1
      : Math.max(0, 1 - (elapsed - crater.fadeStart) / (crater.endAt - crater.fadeStart));
  const age = elapsed - crater.createdAt;

  ctx.save();
  ctx.translate(crater.x, crater.y);
  ctx.rotate(crater.rot);
  ctx.globalAlpha = fadeAlpha;

  // 1. Wide multi-stop outer carbon scorch & blast stain on table
  ctx.save();
  ctx.scale(1, crater.aspectY);
  const sootGrad = ctx.createRadialGradient(0, 0, crater.radius * 0.45, 0, 0, crater.radius * 2.35);
  sootGrad.addColorStop(0, 'rgba(3, 4, 6, 0.92)');
  sootGrad.addColorStop(0.45, 'rgba(12, 10, 9, 0.72)');
  sootGrad.addColorStop(0.75, 'rgba(22, 18, 15, 0.34)');
  sootGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = sootGrad;
  ctx.beginPath();
  ctx.arc(0, 0, crater.radius * 2.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Soot & char flecks sprayed outward
  for (const sp of crater.sootSpecks) {
    ctx.fillStyle = `rgba(10, 8, 7, ${sp.a})`;
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Jagged stress-fracture hairline cracks radiating out from the hole
  for (const crack of crater.cracks) {
    ctx.beginPath();
    crack.pts.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.strokeStyle = 'rgba(4, 5, 7, 0.9)';
    ctx.lineWidth = crack.width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Subtle specular crack rim
    ctx.strokeStyle = 'rgba(148, 122, 98, 0.25)';
    ctx.lineWidth = Math.max(0.6, crack.width * 0.45);
    ctx.stroke();
  }

  // 3. Torn 3D rim base & raised illuminated splinter bevel
  traceClosedPts(ctx, crater.outerRim);
  const rimGrad = ctx.createLinearGradient(
    -crater.radius,
    -crater.radius * crater.aspectY,
    crater.radius,
    crater.radius * crater.aspectY
  );
  rimGrad.addColorStop(0, '#090b0f');
  rimGrad.addColorStop(0.48, '#29211b');
  rimGrad.addColorStop(1, '#5c4634');
  ctx.fillStyle = rimGrad;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = 'rgba(138, 110, 86, 0.58)';
  ctx.stroke();

  // 4. Deep sunken inner penetration cavity (pitch-black center)
  traceClosedPts(ctx, crater.innerCavity);
  const holeGrad = ctx.createRadialGradient(
    crater.radius * 0.06,
    crater.radius * 0.06,
    crater.radius * 0.05,
    0,
    0,
    crater.radius * 0.65
  );
  holeGrad.addColorStop(0, '#010102');
  holeGrad.addColorStop(0.65, '#050609');
  holeGrad.addColorStop(1, '#181412');
  ctx.fillStyle = holeGrad;
  ctx.fill();
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.95)';
  ctx.stroke();

  // 5. Curled torn metal/wood shards pushed up around the crater edge
  for (const flap of crater.tornFlaps) {
    traceClosedPts(ctx, flap.pts);
    ctx.fillStyle = '#332820';
    ctx.fill();
    ctx.lineWidth = 0.9;
    ctx.strokeStyle = 'rgba(165, 134, 108, 0.48)';
    ctx.stroke();
  }

  // 6. Cooling glowing slag specks deep in the blast hole
  const slagHeat = Math.max(0, 1 - age / 1.85);
  if (slagHeat > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const sl of crater.slag) {
      const flicker = 0.65 + 0.35 * Math.sin(age * 16 + sl.phase);
      const a = slagHeat * flicker * 0.85 * fadeAlpha;
      const g = ctx.createRadialGradient(sl.x, sl.y, 0, sl.x, sl.y, sl.r * 2.8);
      g.addColorStop(0, `rgba(254, 240, 138, ${a})`);
      g.addColorStop(0.45, `rgba(249, 115, 22, ${a * 0.85})`);
      g.addColorStop(1, 'rgba(185, 28, 28, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sl.x, sl.y, sl.r * 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();
}

interface PetBattleCanvasVfxProps {
  activeEffect: PetBattleActionEvent | null;
  originRef: React.RefObject<HTMLButtonElement | null>;
  onTriggerCardBounce?: () => void;
  onTriggerEnemyBurn?: () => void;
  onTriggerEnemyShake?: () => void;
  onCompleteEffect?: () => void;
}

/**
 * Full-viewport 60fps HTML5 Canvas Particle, Fire Simulation, Crater & Drone Flyby Engine.
 */
export const PetBattleCanvasVfx: React.FC<PetBattleCanvasVfxProps> = ({
  activeEffect,
  originRef,
  onTriggerCardBounce,
  onTriggerEnemyBurn,
  onTriggerEnemyShake,
  onCompleteEffect,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const callbacksRef = useRef({
    onTriggerCardBounce,
    onTriggerEnemyBurn,
    onTriggerEnemyShake,
    onCompleteEffect,
  });
  callbacksRef.current = {
    onTriggerCardBounce,
    onTriggerEnemyBurn,
    onTriggerEnemyShake,
    onCompleteEffect,
  };

  useEffect(() => {
    if (!activeEffect) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let vw = window.innerWidth;
    let vh = window.innerHeight;

    const syncCanvasSize = () => {
      vw = window.innerWidth;
      vh = window.innerHeight;
      canvas.width = Math.floor(vw * dpr);
      canvas.height = Math.floor(vh * dpr);
      canvas.style.width = `${vw}px`;
      canvas.style.height = `${vh}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    syncCanvasSize();
    window.addEventListener('resize', syncCanvasSize);

    // Determine exact launch coordinate from floating pet above "В бой"
    const originRect = originRef.current?.getBoundingClientRect();
    const ox = originRect ? originRect.left + originRect.width * 0.5 : vw * 0.84;
    const oy = originRect ? originRect.top + originRect.height * 0.42 : vh * 0.64;

    const targets = collectEnemyTargets(vw, vh);
    const impactCenterX =
      targets.reduce((sum, t) => sum + t.cx, 0) / Math.max(1, targets.length);
    const impactCenterY =
      targets.reduce((sum, t) => sum + t.cy, 0) / Math.max(1, targets.length);

    const particles: CanvasParticle[] = [];
    const craters: ProceduralCrater[] = [];

    // Preload drone sprite if cyber_flyby
    let droneImg: HTMLImageElement | null = null;
    if (activeEffect.effectKind === 'cyber_flyby') {
      droneImg = new Image();
      droneImg.src = PET_ARTWORK_MAP[activeEffect.petId] ?? '';
    }

    // Build micro-rocket salvo schedule for heli_salvo
    const rockets: FlightRocket[] = [];
    if (activeEffect.effectKind === 'heli_salvo') {
      const salvoCount = 6;
      for (let i = 0; i < salvoCount; i++) {
        const tgt = targets[i % targets.length];
        const spreadX = ((i % 3) - 1) * (tgt.w * 0.24) + (Math.random() - 0.5) * 18;
        const spreadY = (i % 2 === 0 ? 0.34 : -0.14) * tgt.h + (Math.random() - 0.5) * 14;
        const tx = Math.max(36, Math.min(vw - 36, tgt.cx + spreadX));
        const ty = Math.max(42, Math.min(vh * 0.62, tgt.cy + spreadY));
        const launchAt = i * 0.088;
        const flightDur = 0.36;
        rockets.push({
          sx: ox,
          sy: oy,
          cx: (ox + tx) * 0.5 + (Math.random() - 0.5) * 70,
          cy: Math.min(oy, ty) - 45 - Math.random() * 40,
          tx,
          ty,
          launchAt,
          hitAt: launchAt + flightDur,
          hitTriggered: false,
          smokeCooldown: 0,
        });
      }
    }

    const totalDuration =
      activeEffect.effectKind === 'cyber_flyby'
        ? 1.65
        : activeEffect.effectKind === 'dark_fireball'
        ? 3.05
        : 3.18;

    let fireballHitDone = false;
    let droneBounceDone = false;
    let fireEmitAccum = 0;
    let trailEmitAccum = 0;
    let droneParticleAccum = 0;
    let startTime = performance.now();
    let prevTime = startTime;
    let rafId = 0;

    const spawnFirePlume = (x: number, y: number, scale = 1) => {
      particles.push({
        kind: 'fire',
        x: x + (Math.random() - 0.5) * 16 * scale,
        y: y + (Math.random() - 0.5) * 10 * scale,
        vx: (Math.random() - 0.5) * 34 * scale,
        vy: -(75 + Math.random() * 95) * scale,
        size: (14 + Math.random() * 14) * scale,
        endSize: (3 + Math.random() * 4) * scale,
        age: 0,
        maxAge: 0.42 + Math.random() * 0.32,
        seed: Math.random() * 100,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 3,
        alpha: 0.9,
        gravity: -40,
        drag: 0.6,
      });

      if (Math.random() < 0.55) {
        particles.push({
          kind: 'smoke',
          x: x + (Math.random() - 0.5) * 18 * scale,
          y: y - (14 + Math.random() * 18) * scale,
          vx: (Math.random() - 0.5) * 28,
          vy: -(48 + Math.random() * 50),
          size: (12 + Math.random() * 10) * scale,
          endSize: (34 + Math.random() * 18) * scale,
          age: 0,
          maxAge: 0.85 + Math.random() * 0.55,
          seed: Math.random() * 100,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 1.6,
          alpha: 0.34,
          gravity: -18,
          drag: 0.9,
        });
      }

      if (Math.random() < 0.72) {
        particles.push({
          kind: 'ash',
          x: x + (Math.random() - 0.5) * 22 * scale,
          y: y + (Math.random() - 0.5) * 14 * scale,
          vx: (Math.random() - 0.5) * 65,
          vy: -(110 + Math.random() * 130),
          size: 1.5 + Math.random() * 2.2,
          endSize: 0.6,
          age: 0,
          maxAge: 0.65 + Math.random() * 0.65,
          seed: Math.random() * 100,
          rot: 0,
          vRot: 0,
          alpha: 1,
          gravity: -25,
          drag: 1.1,
        });
      }
    };

    const spawnExplosionBurst = (x: number, y: number, strength = 1) => {
      // Fast ballistic shrapnel spark streaks
      const sparkCount = Math.round(20 * strength);
      for (let i = 0; i < sparkCount; i++) {
        const a = Math.random() * Math.PI * 2;
        const speed = (160 + Math.random() * 340) * strength;
        particles.push({
          kind: 'spark',
          x,
          y,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed * 0.78 - 60 * strength,
          size: 2.2 * strength,
          endSize: 0.8,
          age: 0,
          maxAge: 0.28 + Math.random() * 0.28,
          seed: Math.random() * 10,
          rot: 0,
          vRot: 0,
          alpha: 1,
          gravity: 360,
          drag: 2.1,
        });
      }

      // Flying dark table/armor splinters
      const debrisCount = Math.round(9 * strength);
      for (let i = 0; i < debrisCount; i++) {
        const a = Math.random() * Math.PI * 2;
        const speed = (95 + Math.random() * 210) * strength;
        particles.push({
          kind: 'debris',
          x,
          y,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed * 0.7 - 95 * strength,
          size: (3 + Math.random() * 3.5) * strength,
          endSize: 2,
          age: 0,
          maxAge: 0.45 + Math.random() * 0.35,
          seed: Math.random() * 10,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 16,
          alpha: 0.95,
          gravity: 480,
          drag: 1.4,
        });
      }

      // Blast dust & fireball flash puff
      for (let i = 0; i < 6; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 40 + Math.random() * 85;
        particles.push({
          kind: 'fire',
          x: x + (Math.random() - 0.5) * 12,
          y: y + (Math.random() - 0.5) * 8,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp * 0.6 - 45,
          size: 16 * strength,
          endSize: 4,
          age: 0,
          maxAge: 0.28 + Math.random() * 0.18,
          seed: Math.random() * 10,
          rot: 0,
          vRot: 0,
          alpha: 0.95,
          gravity: -20,
          drag: 1.8,
        });
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;
      const elapsed = (now - startTime) / 1000;

      ctx.clearRect(0, 0, vw, vh);

      // ================================================================
      // 1. DEMON FIREBALL: Arc -> Strike Cards -> Continuous Fire & Scorch
      // ================================================================
      if (activeEffect.effectKind === 'dark_fireball') {
        const flightDur = 0.46;

        if (elapsed < flightDur) {
          const p = Math.min(1, elapsed / flightDur);
          const ease = 1 - Math.pow(1 - p, 2);
          const arcLift = Math.sin(p * Math.PI) * -Math.min(100, vh * 0.13);
          const fx = ox + (impactCenterX - ox) * ease;
          const fy = oy + (impactCenterY - oy) * ease + arcLift;

          trailEmitAccum += dt;
          while (trailEmitAccum >= 0.014) {
            trailEmitAccum -= 0.014;
            spawnFirePlume(fx, fy, 0.85);
            particles.push({
              kind: 'spark',
              x: fx + (Math.random() - 0.5) * 10,
              y: fy + (Math.random() - 0.5) * 10,
              vx: (Math.random() - 0.5) * 90 - (impactCenterX - ox) * 0.25,
              vy: (Math.random() - 0.5) * 90 - (impactCenterY - oy) * 0.25,
              size: 2.2,
              endSize: 0.6,
              age: 0,
              maxAge: 0.35 + Math.random() * 0.2,
              seed: Math.random(),
              rot: 0,
              vRot: 0,
              alpha: 1,
              gravity: 120,
              drag: 1.5,
            });
          }

          // Render molten plasma fireball head
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const corona = ctx.createRadialGradient(fx, fy, 4, fx, fy, 42);
          corona.addColorStop(0, 'rgba(255, 252, 224, 1)');
          corona.addColorStop(0.28, 'rgba(253, 224, 71, 0.95)');
          corona.addColorStop(0.58, 'rgba(249, 115, 22, 0.78)');
          corona.addColorStop(0.85, 'rgba(185, 28, 28, 0.32)');
          corona.addColorStop(1, 'rgba(127, 29, 29, 0)');
          ctx.fillStyle = corona;
          ctx.beginPath();
          ctx.arc(fx, fy, 42, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          if (!fireballHitDone) {
            fireballHitDone = true;
            callbacksRef.current.onTriggerEnemyBurn?.();
            callbacksRef.current.onTriggerEnemyShake?.();
            for (const tgt of targets) {
              spawnExplosionBurst(tgt.cx, tgt.cy, 1.05);
            }
          }

          // Continuous realistic fire engulfing every struck enemy card
          const fireDuration = 2.45;
          const postHit = elapsed - flightDur;
          if (postHit < fireDuration - 0.35) {
            const intensity =
              postHit < 0.25
                ? 1.25
                : Math.max(0.22, 1 - (postHit - 0.25) / (fireDuration - 0.45));

            // Glowing heat bed beneath burning cards
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            for (const tgt of targets) {
              const bed = ctx.createRadialGradient(
                tgt.cx,
                tgt.cy + tgt.h * 0.2,
                tgt.w * 0.08,
                tgt.cx,
                tgt.cy + tgt.h * 0.14,
                tgt.w * 0.95
              );
              bed.addColorStop(0, `rgba(251, 146, 60, ${0.42 * intensity})`);
              bed.addColorStop(0.55, `rgba(220, 38, 38, ${0.24 * intensity})`);
              bed.addColorStop(1, 'rgba(0, 0, 0, 0)');
              ctx.fillStyle = bed;
              ctx.beginPath();
              ctx.ellipse(tgt.cx, tgt.cy + tgt.h * 0.16, tgt.w * 0.95, tgt.h * 0.65, 0, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();

            fireEmitAccum += dt;
            const emitInterval = 0.028;
            while (fireEmitAccum >= emitInterval) {
              fireEmitAccum -= emitInterval;
              for (const tgt of targets) {
                const px = tgt.x + tgt.w * (0.15 + Math.random() * 0.7);
                const py = tgt.y + tgt.h * (0.28 + Math.random() * 0.56);
                spawnFirePlume(px, py, 0.78 * intensity + 0.25);
              }
            }
          }
        }
      }

      // ================================================================
      // 2. ATTACK HELICOPTER SALVO: Rockets -> 32-Vertex 3D Craters & Smoke
      // ================================================================
      if (activeEffect.effectKind === 'heli_salvo') {
        for (let rIdx = 0; rIdx < rockets.length; rIdx++) {
          const r = rockets[rIdx];
          if (elapsed >= r.launchAt && elapsed < r.hitAt) {
            const p = (elapsed - r.launchAt) / (r.hitAt - r.launchAt);
            const inv = 1 - p;
            const px = inv * inv * r.sx + 2 * inv * p * r.cx + p * p * r.tx;
            const py = inv * inv * r.sy + 2 * inv * p * r.cy + p * p * r.ty;
            const dxdt = 2 * inv * (r.cx - r.sx) + 2 * p * (r.tx - r.cx);
            const dydt = 2 * inv * (r.cy - r.sy) + 2 * p * (r.ty - r.cy);
            const angle = Math.atan2(dydt, dxdt);

            r.smokeCooldown -= dt;
            if (r.smokeCooldown <= 0) {
              r.smokeCooldown = 0.015;
              particles.push({
                kind: 'smoke',
                x: px - Math.cos(angle) * 10,
                y: py - Math.sin(angle) * 10,
                vx: (Math.random() - 0.5) * 18,
                vy: -16 - Math.random() * 20,
                size: 5,
                endSize: 16,
                age: 0,
                maxAge: 0.45,
                seed: Math.random(),
                rot: Math.random() * Math.PI,
                vRot: (Math.random() - 0.5) * 2,
                alpha: 0.42,
                gravity: -8,
                drag: 1.5,
              });
            }

            // Draw oriented tactical micro-rocket + bright thruster cone
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(angle);
            ctx.globalCompositeOperation = 'lighter';
            const jet = ctx.createLinearGradient(-22, 0, -4, 0);
            jet.addColorStop(0, 'rgba(249, 115, 22, 0)');
            jet.addColorStop(0.55, 'rgba(251, 191, 36, 0.9)');
            jet.addColorStop(1, 'rgba(255, 255, 224, 1)');
            ctx.fillStyle = jet;
            ctx.beginPath();
            ctx.moveTo(-22, 0);
            ctx.lineTo(-4, -3.4);
            ctx.lineTo(-4, 3.4);
            ctx.closePath();
            ctx.fill();

            ctx.globalCompositeOperation = 'source-over';
            ctx.fillStyle = '#cbd5e1';
            ctx.beginPath();
            ctx.roundRect(-5, -2, 13, 4, 2);
            ctx.fill();
            ctx.fillStyle = '#f97316';
            ctx.fillRect(4, -2, 4, 4);
            ctx.restore();
          } else if (elapsed >= r.hitAt && !r.hitTriggered) {
            r.hitTriggered = true;
            if (rIdx === 0 || rIdx === 3) {
              callbacksRef.current.onTriggerEnemyShake?.();
            }
            spawnExplosionBurst(r.tx, r.ty, 0.92);
            craters.push(
              createProceduralCrater(
                r.tx,
                r.ty,
                22 + Math.random() * 8,
                elapsed,
                Math.floor(activeEffect.timestamp + rIdx * 9973)
              )
            );
          }
        }

        // Draw craters & emit curling smoke wisps from each shell hole
        for (const crater of craters) {
          drawProceduralCrater(ctx, crater, elapsed);
          if (elapsed < crater.fadeStart) {
            crater.smokeCooldown -= dt;
            if (crater.smokeCooldown <= 0) {
              crater.smokeCooldown = 0.085 + Math.random() * 0.06;
              particles.push({
                kind: 'smoke',
                x: crater.x + (Math.random() - 0.5) * crater.radius * 0.55,
                y: crater.y + (Math.random() - 0.5) * crater.radius * 0.25,
                vx: (Math.random() - 0.5) * 14,
                vy: -(34 + Math.random() * 28),
                size: 7 + Math.random() * 5,
                endSize: 24 + Math.random() * 12,
                age: 0,
                maxAge: 0.9 + Math.random() * 0.45,
                seed: Math.random() * 10,
                rot: Math.random() * Math.PI,
                vRot: (Math.random() - 0.5) * 1.4,
                alpha: 0.26,
                gravity: -10,
                drag: 1.0,
              });
            }
          }
        }
      }

      // ================================================================
      // 3. CYBER STRIKE DRONE FLYBY: Sonic Shockwave + Ion Trail + Banked Glide
      // ================================================================
      if (activeEffect.effectKind === 'cyber_flyby') {
        const flightDur = 1.42;
        if (elapsed <= flightDur) {
          const rawP = Math.min(1, elapsed / flightDur);
          // Smooth S-curve across table
          const p =
            rawP < 0.5
              ? 2 * rawP * rawP
              : 1 - Math.pow(-2 * rawP + 2, 2) / 2;
          const dx = -vw * 0.14 + vw * 1.28 * p;
          const dy = vh * 0.47 - Math.sin(p * Math.PI) * Math.min(48, vh * 0.065);
          const nextP = Math.min(1, p + 0.02);
          const nextY = vh * 0.47 - Math.sin(nextP * Math.PI) * Math.min(48, vh * 0.065);
          const bankAngle = Math.atan2(nextY - dy, vw * 1.28 * 0.02) * 0.65;
          const spriteScale = 1 + 0.18 * Math.sin(p * Math.PI);

          if (!droneBounceDone && elapsed >= 0.34) {
            droneBounceDone = true;
            callbacksRef.current.onTriggerCardBounce?.();
          }

          // Emit glowing cyan/emerald ion wake particles
          droneParticleAccum += dt;
          while (droneParticleAccum >= 0.015) {
            droneParticleAccum -= 0.015;
            particles.push({
              kind: 'ion',
              x: dx - 28,
              y: dy + (Math.random() - 0.5) * 18,
              vx: -120 - Math.random() * 80,
              vy: (Math.random() - 0.5) * 28,
              size: 7 + Math.random() * 5,
              endSize: 1,
              age: 0,
              maxAge: 0.36 + Math.random() * 0.18,
              seed: Math.random(),
              rot: 0,
              vRot: 0,
              alpha: 0.9,
              gravity: 0,
              drag: 1.6,
            });
          }

          // Soft elliptical shadow cast onto the table below the drone
          ctx.save();
          ctx.fillStyle = 'rgba(2, 6, 12, 0.44)';
          ctx.beginPath();
          ctx.ellipse(dx, dy + 44 * spriteScale, 40 * spriteScale, 11 * spriteScale, 0, 0, Math.PI * 2);
          ctx.fill();

          // Render crisp transparent drone cutout centered & banked
          if (droneImg && droneImg.complete && droneImg.naturalWidth > 0) {
            const drawSize = (vw < 640 ? 96 : 122) * spriteScale;
            ctx.globalCompositeOperation = 'source-over';
            ctx.translate(dx, dy);
            ctx.rotate(bankAngle);
            ctx.shadowColor = 'rgba(52, 211, 153, 0.65)';
            ctx.shadowBlur = 16;
            ctx.drawImage(droneImg, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
          }
          ctx.restore();
        }
      }

      // ================================================================
      // UPDATE & RENDER PARTICLES (SMOKE FIRST, THEN DEBRIS, THEN ADDITIVE FIRE/SPARKS)
      // ================================================================
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.age += dt;
        if (pt.age >= pt.maxAge) {
          particles.splice(i, 1);
          continue;
        }
        const damp = Math.exp(-pt.drag * dt);
        pt.vx *= damp;
        pt.vy = pt.vy * damp + pt.gravity * dt;
        if (pt.kind === 'fire' || pt.kind === 'smoke' || pt.kind === 'ash') {
          pt.vx += Math.sin(pt.age * 11 + pt.seed) * 42 * dt;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.rot += pt.vRot * dt;
      }

      // Pass A: Smoke & Debris (source-over)
      for (const pt of particles) {
        const p = pt.age / pt.maxAge;
        const radius = pt.size + (pt.endSize - pt.size) * p;
        if (pt.kind === 'smoke') {
          const a = pt.alpha * Math.sin(Math.min(1, p * 4) * Math.PI * 0.5) * (1 - p);
          if (a <= 0.01) continue;
          const g = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, radius);
          g.addColorStop(0, `rgba(42, 38, 36, ${a})`);
          g.addColorStop(0.55, `rgba(26, 24, 24, ${a * 0.65})`);
          g.addColorStop(1, 'rgba(15, 14, 14, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
          ctx.fill();
        } else if (pt.kind === 'debris') {
          const a = pt.alpha * (1 - p * p);
          ctx.save();
          ctx.translate(pt.x, pt.y);
          ctx.rotate(pt.rot);
          ctx.fillStyle = `rgba(38, 30, 24, ${a})`;
          ctx.strokeStyle = `rgba(120, 95, 75, ${a * 0.7})`;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(-radius, -radius * 0.45);
          ctx.lineTo(radius * 0.9, -radius * 0.25);
          ctx.lineTo(radius * 0.4, radius * 0.6);
          ctx.lineTo(-radius * 0.7, radius * 0.3);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }

      // Pass B: Additive Volumetric Fire, Embers, Shrapnel Sparks & Ion Trail
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const pt of particles) {
        const p = pt.age / pt.maxAge;
        const radius = Math.max(0.5, pt.size + (pt.endSize - pt.size) * p);
        if (pt.kind === 'fire') {
          const a = pt.alpha * (p < 0.2 ? p / 0.2 : 1 - (p - 0.2) / 0.8);
          if (a <= 0.01) continue;
          const g = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, radius);
          if (p < 0.32) {
            g.addColorStop(0, `rgba(255, 251, 219, ${a})`);
            g.addColorStop(0.42, `rgba(253, 224, 71, ${a * 0.85})`);
            g.addColorStop(0.8, `rgba(249, 115, 22, ${a * 0.4})`);
          } else if (p < 0.68) {
            g.addColorStop(0, `rgba(253, 186, 116, ${a * 0.9})`);
            g.addColorStop(0.48, `rgba(234, 88, 12, ${a * 0.72})`);
            g.addColorStop(0.85, `rgba(185, 28, 28, ${a * 0.3})`);
          } else {
            g.addColorStop(0, `rgba(239, 68, 68, ${a * 0.7})`);
            g.addColorStop(0.65, `rgba(127, 29, 29, ${a * 0.35})`);
          }
          g.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
          ctx.fill();
        } else if (pt.kind === 'spark') {
          const a = pt.alpha * (1 - p);
          ctx.strokeStyle = `rgba(254, 240, 138, ${a})`;
          ctx.lineWidth = radius;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(pt.x, pt.y);
          ctx.lineTo(pt.x - pt.vx * 0.026, pt.y - pt.vy * 0.026);
          ctx.stroke();
        } else if (pt.kind === 'ash') {
          const a = pt.alpha * (1 - p);
          ctx.fillStyle = p < 0.4 ? `rgba(254, 240, 138, ${a})` : `rgba(249, 115, 22, ${a})`;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
          ctx.fill();
        } else if (pt.kind === 'ion') {
          const a = pt.alpha * (1 - p);
          const g = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, radius);
          g.addColorStop(0, `rgba(209, 250, 229, ${a})`);
          g.addColorStop(0.5, `rgba(52, 211, 153, ${a * 0.75})`);
          g.addColorStop(1, 'rgba(16, 185, 129, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      if (elapsed < totalDuration || particles.length > 0 || craters.length > 0 && elapsed < totalDuration + 0.1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, vw, vh);
        callbacksRef.current.onCompleteEffect?.();
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', syncCanvasSize);
      ctx.clearRect(0, 0, vw, vh);
    };
  }, [activeEffect, originRef]);

  if (!activeEffect) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[55]"
    />
  );
};
