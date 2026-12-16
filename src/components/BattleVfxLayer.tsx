import React from 'react';
import { CardDefinition, CardSide } from '../types/game';
import { useGameSettings } from '../utils/settings';

export type VfxArchetype =
  | 'sniper_tracer'
  | 'lightning'
  | 'toxic'
  | 'artillery'
  | 'shield_dome'
  | 'holy_purge'
  | 'arcane_ritual'
  | 'melee_strike';

export type EffectTheme = 'fire' | 'emerald' | 'arcane' | 'toxic' | 'sky' | 'crimson';

export type ImpactTone =
  | 'bullet'
  | 'cannon'
  | 'blast'
  | 'slash'
  | 'toxic'
  | 'lightning'
  | 'holy'
  | 'arcane'
  | 'none';

export interface VfxPoint {
  x: number;
  y: number;
}

export interface VfxBox {
  x: number;
  y: number;
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface ActiveVfxData {
  id: string;
  cardId: string;
  archetype: VfxArchetype;
  theme: EffectTheme;
  sourcePoint: VfxPoint;
  sourceBox?: VfxBox;
  targetPoints: VfxPoint[];
  targetBoxes?: VfxBox[];
  centerPoint: VfxPoint;
  enemyZoneBox?: VfxBox;
  allyZoneBox?: VfxBox;
  sourceOwner?: 'player1' | 'player2';
  targetSide?: 'top' | 'bottom';
  containerWidth: number;
  containerHeight: number;
  speedFactor?: number;
}

export const VFX_THEME_PALETTE: Record<
  EffectTheme,
  { primary: string; secondary: string; core: string; glow: string }
> = {
  fire: {
    primary: '#f97316',
    secondary: '#ef4444',
    core: '#fef08a',
    glow: 'rgba(249, 115, 22, 0.5)',
  },
  emerald: {
    primary: '#10b981',
    secondary: '#34d399',
    core: '#d1fae5',
    glow: 'rgba(16, 185, 129, 0.45)',
  },
  arcane: {
    primary: '#a855f7',
    secondary: '#ec4899',
    core: '#f3e8ff',
    glow: 'rgba(168, 85, 247, 0.5)',
  },
  toxic: {
    primary: '#84cc16',
    secondary: '#22c55e',
    core: '#ecfccb',
    glow: 'rgba(132, 204, 22, 0.48)',
  },
  sky: {
    primary: '#38bdf8',
    secondary: '#06b6d4',
    core: '#e0f2fe',
    glow: 'rgba(56, 189, 248, 0.5)',
  },
  crimson: {
    primary: '#ef4444',
    secondary: '#f43f5e',
    core: '#fecdd3',
    glow: 'rgba(239, 68, 68, 0.5)',
  },
};

export function getVfxArchetypeForCard(card: CardDefinition): VfxArchetype {
  switch (card.id) {
    case 'sniper':
    case 'exo_squad':
    case 'pickup_truck':
    case 'army':
    case 'policeman':
    case 'tank':
    case 'war_robots':
    case 'drone_squad':
    case 'reserves':
    case 'astral_hunter':
    case 'orbital_knight':
    case 'shuttle_dreadnought':
    case 'cyber_commander':
    case 'mechanical_scarab':
    case 'steel_arachnid':
    case 'heavy_automaton':
    case 'plasma_turret':
    case 'scanner_hunter':
    case 'phase_scout':
    case 'giant_hunter':
    case 'combat_drones':
    case 'sapper_drone':
    case 'stealth_probe':
      return 'sniper_tracer';
    case 'abnormal_lightning':
    case 'ball_lightning':
    case 'energy_storm':
    case 'jammer':
    case 'synthetic_infiltrator':
    case 'neuro_jammer':
    case 'magnetic_anomaly':
    case 'gravity_pulse':
    case 'cascade_breach':
      return 'lightning';
    case 'plague':
    case 'terrible_disease':
    case 'parasite':
      return 'toxic';
    case 'artillery':
    case 'seer':
    case 'artillerist':
    case 'jet_aviation':
    case 'heli_aviation':
    case 'natural_disaster':
    case 'dark_sapper':
    case 'flashbang':
    case 'siege_drone':
    case 'orbital_laser':
      return 'artillery';
    case 'engineer':
    case 'scientist':
    case 'progressive_science':
    case 'evacuation':
    case 'call_reserves':
    case 'cold_calculation':
    case 'medic':
    case 'recovery_core':
    case 'drop_beacon':
    case 'spatial_shift':
    case 'quantum_constructor':
    case 'emp_storm':
      return 'shield_dome';
    case 'priest':
    case 'prayer':
    case 'battle_church':
      return 'holy_purge';
    case 'old_wizard':
    case 'necromancer':
    case 'conjurer':
    case 'demon':
    case 'ghost':
    case 'evil_spirit':
    case 'witch':
    case 'dark_veil':
    case 'hypnosis':
    case 'great_terror':
      return 'arcane_ritual';
    default:
      return 'melee_strike';
  }
}

export function getImpactToneForCard(card: CardDefinition): ImpactTone {
  switch (card.id) {
    case 'policeman':
    case 'army':
    case 'reserves':
    case 'pickup_truck':
    case 'sniper':
    case 'exo_squad':
    case 'mechanical_scarab':
    case 'steel_arachnid':
    case 'scanner_hunter':
    case 'phase_scout':
    case 'combat_drones':
    case 'sapper_drone':
    case 'stealth_probe':
      return 'bullet';
    case 'tank':
    case 'war_robots':
    case 'orbital_knight':
    case 'shuttle_dreadnought':
    case 'heavy_automaton':
    case 'plasma_turret':
    case 'giant_hunter':
    case 'cyber_commander':
      return 'cannon';
    case 'jet_aviation':
    case 'heli_aviation':
    case 'artillery':
    case 'seer':
    case 'artillerist':
    case 'drone_squad':
    case 'dark_sapper':
    case 'natural_disaster':
    case 'flashbang':
    case 'siege_drone':
    case 'orbital_laser':
      return 'blast';
    case 'vampire':
    case 'demon':
    case 'rabid_dogs':
    case 'gargoyle':
    case 'zombie':
    case 'imp':
    case 'evil_spirit':
    case 'ghost':
    case 'stone_golem':
      return 'slash';
    case 'plague':
    case 'terrible_disease':
    case 'parasite':
      return 'toxic';
    case 'abnormal_lightning':
    case 'ball_lightning':
    case 'energy_storm':
    case 'jammer':
    case 'synthetic_infiltrator':
    case 'neuro_jammer':
    case 'magnetic_anomaly':
    case 'gravity_pulse':
    case 'cascade_breach':
      return 'lightning';
    case 'priest':
    case 'battle_church':
    case 'prayer':
      return 'holy';
    case 'old_wizard':
    case 'hypnosis':
    case 'great_terror':
    case 'astral_hunter':
      return 'arcane';
    default:
      return 'none';
  }
}

export function isHeavyShakeCard(card: CardDefinition): boolean {
  return (
    card.id === 'artillery' ||
    card.id === 'seer' ||
    card.id === 'artillerist' ||
    card.id === 'jet_aviation' ||
    card.id === 'heli_aviation' ||
    card.id === 'tank' ||
    card.id === 'natural_disaster' ||
    card.id === 'demon' ||
    card.id === 'war_robots' ||
    card.id === 'stone_golem' ||
    card.id === 'plague' ||
    card.id === 'abnormal_lightning' ||
    card.id === 'energy_storm' ||
    card.id === 'great_terror' ||
    card.id === 'flashbang' ||
    card.id === 'dark_sapper' ||
    card.id === 'orbital_laser' ||
    card.id === 'orbital_knight' ||
    card.id === 'shuttle_dreadnought' ||
    card.id === 'siege_drone' ||
    card.id === 'gravity_pulse' ||
    card.id === 'giant_hunter'
  );
}

/**
 * Generates a jagged electric bolt path between two points.
 */
function buildLightningPath(from: VfxPoint, to: VfxPoint, seed: number): string {
  const segments = 7;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy) || 1;
  const nx = -dy / dist;
  const ny = dx / dist;
  const pts: string[] = [`M ${from.x.toFixed(1)} ${from.y.toFixed(1)}`];

  for (let i = 1; i < segments; i++) {
    const t = i / segments;
    const jitterDir = (i + seed) % 2 === 0 ? 1 : -1;
    const jitterAmp = (13 + ((i * 7 + seed * 11) % 18)) * jitterDir;
    const px = from.x + dx * t + nx * jitterAmp;
    const py = from.y + dy * t + ny * jitterAmp;
    pts.push(`L ${px.toFixed(1)} ${py.toFixed(1)}`);
  }
  pts.push(`L ${to.x.toFixed(1)} ${to.y.toFixed(1)}`);
  return pts.join(' ');
}

function resolveBox(
  point: VfxPoint,
  boxes: VfxBox[] | undefined,
  idx: number,
  fallbackW = 92,
  fallbackH = 128
): VfxBox {
  const box = boxes?.[idx];
  if (box) return box;
  return {
    x: point.x,
    y: point.y,
    left: point.x - fallbackW / 2,
    top: point.y - fallbackH / 2,
    width: fallbackW,
    height: fallbackH,
  };
}

interface BulletShotProps {
  from: VfxPoint;
  to: VfxPoint;
  delayMs: number;
  flightMs: number;
  speedFactor: number;
  kind: 'pistol' | 'rifle' | 'mg' | 'sniper';
  colorPrimary: string;
  colorCore: string;
  offsetPerp?: number;
}

const FlyingBullet: React.FC<BulletShotProps> = ({
  from,
  to,
  delayMs,
  flightMs,
  speedFactor,
  kind,
  colorPrimary,
  colorCore,
  offsetPerp = 0,
}) => {
  const rawDx = to.x - from.x;
  const rawDy = to.y - from.y;
  const dist = Math.hypot(rawDx, rawDy) || 1;
  const nx = -rawDy / dist;
  const ny = rawDx / dist;

  const sx = from.x + nx * offsetPerp * 0.55;
  const sy = from.y + ny * offsetPerp * 0.55;
  const tx = to.x + nx * offsetPerp;
  const ty = to.y + ny * offsetPerp;
  const dx = tx - sx;
  const dy = ty - sy;
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;

  const impactDelay = (delayMs + Math.round(flightMs * 0.84)) * speedFactor;
  const muzzleDelay = delayMs * speedFactor;
  const length = kind === 'sniper' ? 28 : kind === 'rifle' ? 22 : kind === 'mg' ? 19 : 16;
  const tailLen = kind === 'sniper' ? 42 : kind === 'mg' ? 30 : 24;

  return (
    <g>
      {/* Muzzle Flash Star at Gun Barrel */}
      <g
        transform={`translate(${sx}, ${sy}) rotate(${angleDeg})`}
        style={{ animationDelay: `${muzzleDelay}ms` }}
        className="animate-vfx-muzzle"
      >
        <polygon
          points="0,-5 16,0 0,5 5,0"
          fill={colorCore}
          opacity="0.95"
        />
        <circle cx="3" cy="0" r="6" fill={colorPrimary} opacity="0.65" />
      </g>

      {/* Actual Traveling Bullet Projectile */}
      <g transform={`translate(${sx}, ${sy})`}>
        <g
          style={
            {
              '--proj-dx': `${dx.toFixed(1)}px`,
              '--proj-dy': `${dy.toFixed(1)}px`,
              '--proj-dur': `${flightMs}ms`,
              animationDelay: `${muzzleDelay}ms`,
            } as React.CSSProperties
          }
          className="animate-vfx-projectile"
        >
          <g transform={`rotate(${angleDeg})`}>
            {/* Aerodynamic Hot Wake */}
            <line
              x1={-tailLen}
              y1="0"
              x2="-2"
              y2="0"
              stroke={colorPrimary}
              strokeWidth={kind === 'sniper' ? '3.5' : '2.4'}
              strokeLinecap="round"
              opacity="0.72"
            />
            <line
              x1={-tailLen * 0.65}
              y1="0"
              x2="0"
              y2="0"
              stroke={colorCore}
              strokeWidth="1.4"
              strokeLinecap="round"
              opacity="0.95"
            />
            {/* Metallic Bullet Slug */}
            <path
              d={`M -${Math.round(length * 0.55)} -2.6 L ${Math.round(length * 0.12)} -2.4 Q ${Math.round(
                length * 0.52
              )} 0 ${Math.round(length * 0.12)} 2.4 L -${Math.round(length * 0.55)} 2.6 Z`}
              fill="#fbbf24"
              stroke="#fef3c7"
              strokeWidth="0.9"
            />
            <circle cx={Math.round(length * 0.2)} cy="0" r="2.2" fill="#ffffff" />
          </g>
        </g>
      </g>

      {/* Impact Sparks & Bullet Entry Flash on Target */}
      <g transform={`translate(${tx}, ${ty})`}>
        <g
          style={{ animationDelay: `${impactDelay}ms` }}
          className="animate-vfx-delayed-impact"
        >
          <circle cx="0" cy="0" r={kind === 'sniper' ? 18 : 12} fill={colorPrimary} opacity="0.55" />
          <circle cx="0" cy="0" r={kind === 'sniper' ? 8 : 5} fill="#ffffff" opacity="0.95" />
          {/* Ricochet / Armor Sparks */}
          <line x1="-14" y1="-10" x2="-4" y2="-3" stroke="#fef08a" strokeWidth="2" strokeLinecap="round" />
          <line x1="15" y1="-11" x2="5" y2="-4" stroke="#fbbf24" strokeWidth="2" strokeLinecap="round" />
          <line x1="-12" y1="12" x2="-3" y2="4" stroke="#fb923c" strokeWidth="2" strokeLinecap="round" />
          <line x1="13" y1="13" x2="4" y2="4" stroke="#fef08a" strokeWidth="2" strokeLinecap="round" />
          {kind === 'sniper' && (
            <>
              <circle cx="0" cy="0" r="26" fill="none" stroke={colorCore} strokeWidth="2" strokeDasharray="5 4" />
              <line x1="-34" y1="0" x2="-15" y2="0" stroke={colorCore} strokeWidth="2" />
              <line x1="15" y1="0" x2="34" y2="0" stroke={colorCore} strokeWidth="2" />
              <line x1="0" y1="-34" x2="0" y2="-15" stroke={colorCore} strokeWidth="2" />
              <line x1="0" y1="15" x2="0" y2="34" stroke={colorCore} strokeWidth="2" />
            </>
          )}
        </g>
      </g>
    </g>
  );
};

interface CannonShellProps {
  from: VfxPoint;
  to: VfxPoint;
  delayMs: number;
  flightMs: number;
  speedFactor: number;
  kind: 'tank' | 'mech';
  offsetPerp?: number;
}

const FlyingCannonShell: React.FC<CannonShellProps> = ({
  from,
  to,
  delayMs,
  flightMs,
  speedFactor,
  kind,
  offsetPerp = 0,
}) => {
  const rawDx = to.x - from.x;
  const rawDy = to.y - from.y;
  const dist = Math.hypot(rawDx, rawDy) || 1;
  const nx = -rawDy / dist;
  const ny = rawDx / dist;

  const sx = from.x + nx * offsetPerp * 0.6;
  const sy = from.y + ny * offsetPerp * 0.6;
  const tx = to.x + nx * offsetPerp * 0.4;
  const ty = to.y + ny * offsetPerp * 0.4;
  const dx = tx - sx;
  const dy = ty - sy;
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  const isMech = kind === 'mech';
  const primary = isMech ? '#38bdf8' : '#f97316';
  const core = isMech ? '#e0f2fe' : '#fef08a';
  const launchDelay = delayMs * speedFactor;
  const impactDelay = (delayMs + Math.round(flightMs * 0.85)) * speedFactor;

  return (
    <g>
      {/* Heavy Barrel Blast Cone */}
      <g
        transform={`translate(${sx}, ${sy}) rotate(${angleDeg})`}
        style={{ animationDelay: `${launchDelay}ms` }}
        className="animate-vfx-muzzle"
      >
        <polygon points="0,-12 34,0 0,12 10,0" fill={primary} opacity="0.88" />
        <polygon points="0,-6 20,0 0,6" fill="#ffffff" opacity="0.95" />
        <circle cx="0" cy="0" r="14" fill={primary} opacity="0.45" />
      </g>

      {/* Large Armored Cannon Shell (Visibly heavier caliber than handgun/rifle bullets) */}
      <g transform={`translate(${sx}, ${sy})`}>
        <g
          style={
            {
              '--proj-dx': `${dx.toFixed(1)}px`,
              '--proj-dy': `${dy.toFixed(1)}px`,
              '--proj-dur': `${flightMs}ms`,
              animationDelay: `${launchDelay}ms`,
            } as React.CSSProperties
          }
          className="animate-vfx-projectile"
        >
          <g transform={`rotate(${angleDeg})`}>
            {/* Thick Exhaust Plume & Shock Rings */}
            <line
              x1="-56"
              y1="0"
              x2="-8"
              y2="0"
              stroke={primary}
              strokeWidth="9"
              strokeLinecap="round"
              opacity="0.55"
            />
            <line
              x1="-44"
              y1="0"
              x2="-4"
              y2="0"
              stroke={core}
              strokeWidth="4.2"
              strokeLinecap="round"
              opacity="0.92"
            />
            {/* Tail Stabilizer Fins */}
            <polygon points="-17,-8 -7,-4 -7,4 -17,8 -13,0" fill={isMech ? '#0284c7' : '#b45309'} />
            {/* Heavy Shell Casing & Warhead Cone */}
            <path
              d="M -11 -5.2 L 8 -4.8 L 22 0 L 8 4.8 L -11 5.2 Z"
              fill={isMech ? '#bae6fd' : '#fcd34d'}
              stroke="#ffffff"
              strokeWidth="1.2"
            />
            <polygon points="8,-4.8 22,0 8,4.8" fill={isMech ? '#38bdf8' : '#ef4444'} />
            <circle cx="19" cy="0" r="3.2" fill="#ffffff" />
          </g>
        </g>
      </g>

      {/* Heavy Shell Explosion Shockwave on Target */}
      <g transform={`translate(${tx}, ${ty})`}>
        <g
          style={{ animationDelay: `${impactDelay}ms` }}
          className="animate-vfx-delayed-impact"
        >
          <circle cx="0" cy="0" r="48" fill="url(#blastGrad)" />
          <circle cx="0" cy="0" r="34" fill="none" stroke={core} strokeWidth="3.5" opacity="0.92" />
          <circle cx="0" cy="0" r="20" fill="none" stroke={primary} strokeWidth="4.5" strokeDasharray="8 5" />
          <circle cx="0" cy="0" r="14" fill="#ffffff" opacity="0.9" />
          {/* Shrapnel Debris */}
          <polygon points="-24,-18 -14,-13 -19,-7" fill={core} />
          <polygon points="24,-16 14,-11 18,-5" fill={primary} />
          <polygon points="-22,20 -12,12 -18,7" fill={primary} />
          <polygon points="22,22 13,13 18,7" fill={core} />
        </g>
      </g>
    </g>
  );
};

interface FallingRocketProps {
  target: VfxPoint;
  startOffsetX: number;
  startOffsetY: number;
  delayMs: number;
  diveMs: number;
  speedFactor: number;
  scale?: number;
  colorPrimary?: string;
  colorCore?: string;
}

const FallingRocket: React.FC<FallingRocketProps> = ({
  target,
  startOffsetX,
  startOffsetY,
  delayMs,
  diveMs,
  speedFactor,
  scale = 1,
  colorPrimary = '#f97316',
  colorCore = '#fef08a',
}) => {
  const angleDeg = (Math.atan2(-startOffsetY, -startOffsetX) * 180) / Math.PI;
  const launchDelay = delayMs * speedFactor;
  const impactDelay = (delayMs + Math.round(diveMs * 0.85)) * speedFactor;

  return (
    <g>
      {/* Smoke Contrail along Dive Path */}
      <line
        x1={target.x + startOffsetX}
        y1={target.y + startOffsetY}
        x2={target.x}
        y2={target.y}
        stroke="rgba(226, 232, 240, 0.35)"
        strokeWidth={3.5 * scale}
        strokeDasharray="6 6"
        style={{ animationDelay: `${launchDelay}ms` }}
        className="animate-vfx-beam"
      />

      {/* Diving Rocket / Missile Body */}
      <g transform={`translate(${target.x}, ${target.y})`}>
        <g
          style={
            {
              '--dive-sx': `${startOffsetX}px`,
              '--dive-sy': `${startOffsetY}px`,
              '--dive-dur': `${diveMs}ms`,
              animationDelay: `${launchDelay}ms`,
            } as React.CSSProperties
          }
          className="animate-vfx-rocket-dive"
        >
          <g transform={`rotate(${angleDeg}) scale(${scale})`}>
            {/* Rocket Exhaust Flame */}
            <polygon
              points="-16,-4 -50,0 -16,4"
              fill={colorPrimary}
              opacity="0.88"
            />
            <polygon
              points="-16,-2 -34,0 -16,2"
              fill={colorCore}
              opacity="0.98"
            />
            {/* Tail Fins */}
            <polygon points="-17,-8 -8,-3.5 -8,3.5 -17,8 -13,0" fill="#dc2626" />
            {/* Cylindrical Missile Fuselage */}
            <path
              d="M -14 -3.6 L 9 -3.6 L 19 0 L 9 3.6 L -14 3.6 Z"
              fill="#e2e8f0"
              stroke="#94a3b8"
              strokeWidth="0.8"
            />
            <polygon points="9,-3.6 19,0 9,3.6" fill="#ef4444" />
            <circle cx="17" cy="0" r="2.3" fill="#ffffff" />
          </g>
        </g>
      </g>

      {/* Fiery Rocket Impact Blast */}
      <g transform={`translate(${target.x}, ${target.y})`}>
        <g
          style={{ animationDelay: `${impactDelay}ms` }}
          className="animate-vfx-delayed-impact"
        >
          <circle cx="0" cy="0" r={48 * scale} fill="url(#blastGrad)" />
          <circle cx="0" cy="0" r={30 * scale} fill="none" stroke={colorCore} strokeWidth="3" />
          <circle cx="0" cy="0" r={16 * scale} fill="#ffffff" opacity="0.85" />
          <polygon
            points={`0,${-34 * scale} ${9 * scale},${-9 * scale} ${34 * scale},0 ${9 * scale},${9 * scale} 0,${34 * scale} ${-9 * scale},${9 * scale} ${-34 * scale},0 ${-9 * scale},${-9 * scale}`}
            fill={colorCore}
            opacity="0.72"
          />
        </g>
      </g>
    </g>
  );
};

interface ClawMarksProps {
  box: VfxBox;
  variant: 'vampire' | 'demon' | 'dogs' | 'gargoyle' | 'zombie' | 'imp' | 'spirit' | 'ghost';
  speedFactor: number;
}

const CardClawMarks: React.FC<ClawMarksProps> = ({ box, variant, speedFactor }) => {
  const { x, y, width, height } = box;
  const rx = width * 0.4;
  const ry = height * 0.36;

  const isDemon = variant === 'demon';
  const isVampire = variant === 'vampire';
  const isDogs = variant === 'dogs';
  const isGhost = variant === 'ghost' || variant === 'spirit';

  const outerStroke = isDemon
    ? '#dc2626'
    : isVampire
    ? '#b91c1c'
    : isGhost
    ? variant === 'ghost'
      ? '#67e8f9'
      : '#c084fc'
    : variant === 'zombie'
    ? '#65a30d'
    : variant === 'imp'
    ? '#f97316'
    : '#ef4444';

  const coreStroke = isDemon
    ? '#fef08a'
    : isVampire
    ? '#fecdd3'
    : isGhost
    ? '#f0fdfa'
    : variant === 'zombie'
    ? '#ecfccb'
    : '#fee2e2';

  const slashLines: Array<{ d: string; delay: number; w: number }> = isDemon
    ? [
        { d: `M ${x - rx * 1.02} ${y - ry * 0.85} Q ${x - rx * 0.1} ${y - ry * 0.2} ${x + rx * 0.95} ${y + ry * 0.45}`, delay: 0, w: 6.5 },
        { d: `M ${x - rx * 0.82} ${y - ry * 1.05} Q ${x + rx * 0.05} ${y - ry * 0.35} ${x + rx * 1.06} ${y + ry * 0.25}`, delay: 40, w: 7.5 },
        { d: `M ${x - rx * 1.08} ${y - ry * 0.42} Q ${x - rx * 0.15} ${y + ry * 0.22} ${x + rx * 0.82} ${y + ry * 0.9}`, delay: 75, w: 6.8 },
        { d: `M ${x - rx * 0.55} ${y - ry * 1.05} Q ${x + rx * 0.25} ${y - ry * 0.1} ${x + rx * 0.92} ${y + ry * 0.72}`, delay: 110, w: 5.5 },
      ]
    : isVampire
    ? [
        { d: `M ${x - rx * 0.95} ${y - ry * 0.78} Q ${x} ${y - ry * 0.15} ${x + rx * 0.88} ${y + ry * 0.55}`, delay: 0, w: 5.8 },
        { d: `M ${x - rx * 0.68} ${y - ry * 0.98} Q ${x + rx * 0.12} ${y - ry * 0.25} ${x + rx * 1.0} ${y + ry * 0.32}`, delay: 55, w: 6.2 },
        { d: `M ${x - rx * 1.0} ${y - ry * 0.35} Q ${x - rx * 0.08} ${y + ry * 0.25} ${x + rx * 0.72} ${y + ry * 0.92}`, delay: 105, w: 5.2 },
      ]
    : isDogs
    ? [
        { d: `M ${x - rx * 0.88} ${y - ry * 0.65} L ${x + rx * 0.75} ${y + ry * 0.65}`, delay: 0, w: 5.2 },
        { d: `M ${x + rx * 0.85} ${y - ry * 0.62} L ${x - rx * 0.78} ${y + ry * 0.68}`, delay: 65, w: 5.2 },
        { d: `M ${x - rx * 0.5} ${y - ry * 0.88} L ${x + rx * 0.92} ${y + ry * 0.28}`, delay: 115, w: 4.5 },
      ]
    : [
        { d: `M ${x - rx * 0.92} ${y - ry * 0.74} Q ${x} ${y - ry * 0.12} ${x + rx * 0.86} ${y + ry * 0.54}`, delay: 0, w: 5.2 },
        { d: `M ${x - rx * 0.64} ${y - ry * 0.94} Q ${x + rx * 0.1} ${y - ry * 0.22} ${x + rx * 0.96} ${y + ry * 0.3}`, delay: 55, w: 5.2 },
        { d: `M ${x - rx * 0.94} ${y - ry * 0.32} Q ${x - rx * 0.05} ${y + ry * 0.22} ${x + rx * 0.68} ${y + ry * 0.88}`, delay: 105, w: 4.6 },
      ];

  return (
    <g>
      {/* Scorched / Blood Aura Behind Slashes */}
      <circle
        cx={x}
        cy={y}
        r={Math.max(rx, ry) * 1.05}
        fill={isDemon ? 'rgba(220, 38, 38, 0.32)' : isGhost ? 'rgba(103, 232, 249, 0.22)' : 'rgba(185, 28, 28, 0.26)'}
        style={{ transformOrigin: `${x}px ${y}px` }}
        className="animate-vfx-burst"
      />

      {slashLines.map((sl, i) => (
        <g key={`claw-${i}`}>
          {/* Deep outer laceration / fire glow */}
          <path
            d={sl.d}
            fill="none"
            stroke={outerStroke}
            strokeWidth={sl.w}
            strokeLinecap="round"
            style={{ animationDelay: `${(120 + sl.delay) * speedFactor}ms` }}
            className="animate-vfx-claw-slash"
          />
          {/* Razor white-hot scar core */}
          <path
            d={sl.d}
            fill="none"
            stroke={coreStroke}
            strokeWidth={Math.max(1.8, sl.w * 0.4)}
            strokeLinecap="round"
            style={{ animationDelay: `${(130 + sl.delay) * speedFactor}ms` }}
            className="animate-vfx-claw-slash"
          />
        </g>
      ))}

      {/* Vampire Fangs / Demon Hellfire Sparks */}
      {isVampire && (
        <g style={{ transformOrigin: `${x}px ${y}px` }} className="animate-vfx-burst">
          <circle cx={x - 10} cy={y - 16} r="3.2" fill="#ef4444" />
          <circle cx={x + 10} cy={y - 16} r="3.2" fill="#ef4444" />
          <circle cx={x - 10} cy={y - 11} r="1.8" fill="#fecdd3" />
          <circle cx={x + 10} cy={y - 11} r="1.8" fill="#fecdd3" />
        </g>
      )}
      {isDemon && (
        <g style={{ transformOrigin: `${x}px ${y}px` }} className="animate-vfx-burst">
          <circle cx={x - rx * 0.55} cy={y + ry * 0.5} r="3.5" fill="#fb923c" />
          <circle cx={x + rx * 0.65} cy={y - ry * 0.45} r="4" fill="#fef08a" />
          <circle cx={x + rx * 0.2} cy={y + ry * 0.72} r="3" fill="#ef4444" />
        </g>
      )}
    </g>
  );
};

interface BattleVfxLayerProps {
  vfx: ActiveVfxData | null;
}

/**
 * Card-specific SVG trajectory, projectile, claw-scar, and zone-wide VFX overlay.
 */
export const BattleVfxLayer: React.FC<BattleVfxLayerProps> = ({ vfx }) => {
  if (!vfx) return null;

  const palette = VFX_THEME_PALETTE[vfx.theme];
  const {
    cardId,
    sourcePoint,
    targetPoints,
    targetBoxes,
    centerPoint,
    enemyZoneBox,
    allyZoneBox,
    containerWidth,
    containerHeight,
    speedFactor = 1,
    targetSide = 'top',
  } = vfx;

  const effectiveTargets = targetPoints.length > 0 ? targetPoints : [centerPoint];
  const skyOriginY = targetSide === 'top' ? -20 : Math.max(20, centerPoint.y - 180);

  const defaultEnemyZone: VfxBox = enemyZoneBox ?? {
    x: containerWidth / 2,
    y: targetSide === 'top' ? containerHeight * 0.24 : containerHeight * 0.76,
    left: Math.max(8, containerWidth * 0.08),
    top: targetSide === 'top' ? 6 : containerHeight * 0.53,
    width: Math.max(180, containerWidth * 0.84),
    height: Math.max(115, containerHeight * 0.43),
  };

  const defaultAllyZone: VfxBox = allyZoneBox ?? {
    x: containerWidth / 2,
    y: targetSide === 'top' ? containerHeight * 0.76 : containerHeight * 0.24,
    left: Math.max(8, containerWidth * 0.08),
    top: targetSide === 'top' ? containerHeight * 0.53 : 6,
    width: Math.max(180, containerWidth * 0.84),
    height: Math.max(115, containerHeight * 0.43),
  };

  const renderCardSpecificVfx = () => {
    switch (cardId) {
      // =====================================================================
      // 1. ПОЛИЦЕЙСКИЙ — летящие пули пистолета (НЕ луч)
      // =====================================================================
      case 'policeman': {
        return (
          <g filter="url(#vfxGlowSoft)">
            {effectiveTargets.length === 1 ? (
              <g>
                <FlyingBullet
                  from={sourcePoint}
                  to={effectiveTargets[0]}
                  delayMs={65}
                  flightMs={180}
                  speedFactor={speedFactor}
                  kind="pistol"
                  colorPrimary="#fbbf24"
                  colorCore="#fef9c3"
                  offsetPerp={-7}
                />
                <FlyingBullet
                  from={sourcePoint}
                  to={effectiveTargets[0]}
                  delayMs={185}
                  flightMs={180}
                  speedFactor={speedFactor}
                  kind="pistol"
                  colorPrimary="#f59e0b"
                  colorCore="#ffffff"
                  offsetPerp={7}
                />
              </g>
            ) : (
              <g>
                <FlyingBullet
                  from={sourcePoint}
                  to={effectiveTargets[0]}
                  delayMs={65}
                  flightMs={180}
                  speedFactor={speedFactor}
                  kind="pistol"
                  colorPrimary="#fbbf24"
                  colorCore="#fef9c3"
                  offsetPerp={-4}
                />
                <FlyingBullet
                  from={sourcePoint}
                  to={effectiveTargets[1]}
                  delayMs={185}
                  flightMs={180}
                  speedFactor={speedFactor}
                  kind="pistol"
                  colorPrimary="#f59e0b"
                  colorCore="#ffffff"
                  offsetPerp={4}
                />
                <FlyingBullet
                  from={sourcePoint}
                  to={effectiveTargets[0]}
                  delayMs={295}
                  flightMs={175}
                  speedFactor={speedFactor}
                  kind="pistol"
                  colorPrimary="#fbbf24"
                  colorCore="#fef9c3"
                  offsetPerp={6}
                />
              </g>
            )}
          </g>
        );
      }

      // =====================================================================
      // 2. АРМИЯ И РЕЗЕРВЫ — 4 выстрела, по 2 летящие пули в каждую цель
      // =====================================================================
      case 'army':
      case 'reserves': {
        const primary = cardId === 'reserves' ? '#38bdf8' : '#fb923c';
        const core = cardId === 'reserves' ? '#e0f2fe' : '#fef08a';
        const targetsForFour =
          effectiveTargets.length === 1
            ? [effectiveTargets[0], effectiveTargets[0]]
            : effectiveTargets;
        return (
          <g filter="url(#vfxGlowSoft)">
            {targetsForFour.map((tgt, idx) => (
              <g key={`rifle-pair-${idx}`}>
                <FlyingBullet
                  from={sourcePoint}
                  to={tgt}
                  delayMs={50 + idx * 156}
                  flightMs={175}
                  speedFactor={speedFactor}
                  kind="rifle"
                  colorPrimary={primary}
                  colorCore={core}
                  offsetPerp={effectiveTargets.length === 1 ? (idx === 0 ? -10 : -3) : -8}
                />
                <FlyingBullet
                  from={sourcePoint}
                  to={tgt}
                  delayMs={128 + idx * 156}
                  flightMs={175}
                  speedFactor={speedFactor}
                  kind="rifle"
                  colorPrimary={primary}
                  colorCore={core}
                  offsetPerp={effectiveTargets.length === 1 ? (idx === 0 ? 5 : 11) : 8}
                />
              </g>
            ))}
          </g>
        );
      }

      // =====================================================================
      // 3. ПИКАП С ПУЛЕМЁТОМ — плотная пулемётная очередь из 5 пуль
      // =====================================================================
      case 'pickup_truck': {
        const tgt = effectiveTargets[0];
        const offsets = [-12, 8, -5, 11, 0];
        return (
          <g filter="url(#vfxGlowSoft)">
            {offsets.map((off, idx) => (
              <FlyingBullet
                key={`mg-${idx}`}
                from={sourcePoint}
                to={tgt}
                delayMs={45 + idx * 56}
                flightMs={165}
                speedFactor={speedFactor}
                kind="mg"
                colorPrimary="#f97316"
                colorCore="#fef08a"
                offsetPerp={off}
              />
            ))}
          </g>
        );
      }

      // =====================================================================
      // 4. СНАЙПЕР — лазерная засечка + высокоскоростная бронебойная пуля
      // =====================================================================
      case 'sniper':
      case 'exo_squad':
      case 'scanner_hunter':
      case 'cyber_commander':
      case 'steel_arachnid':
      case 'phase_scout':
      case 'sapper_drone': {
        const tgt = effectiveTargets[0];
        const isCyber =
          cardId !== 'sniper' && cardId !== 'exo_squad';
        return (
          <g filter="url(#vfxGlowSoft)">
            {/* Brief Thin Targeting Laser Sight */}
            <line
              x1={sourcePoint.x}
              y1={sourcePoint.y}
              x2={tgt.x}
              y2={tgt.y}
              stroke={isCyber ? '#34d399' : cardId === 'exo_squad' ? '#38bdf8' : '#ef4444'}
              strokeWidth="1.4"
              strokeDasharray="6 4"
              opacity="0.78"
              className="animate-vfx-muzzle"
            />
            <FlyingBullet
              from={sourcePoint}
              to={tgt}
              delayMs={120}
              flightMs={140}
              speedFactor={speedFactor}
              kind="sniper"
              colorPrimary={isCyber ? '#10b981' : '#38bdf8'}
              colorCore={isCyber ? '#d1fae5' : '#ffffff'}
            />
          </g>
        );
      }

      case 'combat_drones':
      case 'stealth_probe':
      case 'mechanical_scarab': {
        const primary = '#34d399';
        const core = '#d1fae5';
        const targetsList =
          effectiveTargets.length === 1
            ? [effectiveTargets[0]]
            : effectiveTargets;
        return (
          <g filter="url(#vfxGlowSoft)">
            {targetsList.map((tgt, idx) => (
              <g key={`cyber-burst-${idx}`}>
                <FlyingBullet
                  from={sourcePoint}
                  to={tgt}
                  delayMs={45 + idx * 110}
                  flightMs={165}
                  speedFactor={speedFactor}
                  kind="rifle"
                  colorPrimary={primary}
                  colorCore={core}
                  offsetPerp={-7}
                />
                <FlyingBullet
                  from={sourcePoint}
                  to={tgt}
                  delayMs={110 + idx * 110}
                  flightMs={165}
                  speedFactor={speedFactor}
                  kind="rifle"
                  colorPrimary={primary}
                  colorCore={core}
                  offsetPerp={7}
                />
              </g>
            ))}
          </g>
        );
      }

      case 'astral_hunter': {
        const tgt = effectiveTargets[0];
        return (
          <g filter="url(#vfxGlowSoft)">
            <line
              x1={sourcePoint.x}
              y1={sourcePoint.y}
              x2={tgt.x}
              y2={tgt.y}
              stroke="#c084fc"
              strokeWidth="1.6"
              strokeDasharray="8 4"
              opacity="0.75"
              className="animate-vfx-muzzle"
            />
            <FlyingBullet
              from={sourcePoint}
              to={tgt}
              delayMs={115}
              flightMs={150}
              speedFactor={speedFactor}
              kind="sniper"
              colorPrimary="#c084fc"
              colorCore="#f5d0fe"
            />
          </g>
        );
      }

      // =====================================================================
      // 5. ТАНК И БОЕВЫЕ РОБОТЫ — крупные тяжёлые снаряды (больше пуль)
      // =====================================================================
      case 'tank':
      case 'orbital_knight':
      case 'heavy_automaton':
      case 'plasma_turret':
      case 'giant_hunter': {
        const tgt = effectiveTargets[0];
        return (
          <g filter="url(#vfxGlowSoft)">
            <FlyingCannonShell
              from={sourcePoint}
              to={tgt}
              delayMs={90}
              flightMs={205}
              speedFactor={speedFactor}
              kind={cardId === 'tank' ? 'tank' : 'mech'}
            />
          </g>
        );
      }

      case 'war_robots':
      case 'shuttle_dreadnought': {
        const tgt = effectiveTargets[0];
        return (
          <g filter="url(#vfxGlowSoft)">
            <FlyingCannonShell
              from={sourcePoint}
              to={tgt}
              delayMs={85}
              flightMs={195}
              speedFactor={speedFactor}
              kind="mech"
              offsetPerp={-12}
            />
            <FlyingCannonShell
              from={sourcePoint}
              to={tgt}
              delayMs={180}
              flightMs={195}
              speedFactor={speedFactor}
              kind="mech"
              offsetPerp={12}
            />
          </g>
        );
      }

      // =====================================================================
      // 6. АВИАЦИЯ, АРТИЛЛЕРИЯ, БПЛА — падающие со свистом ракеты на цели
      // =====================================================================
      case 'jet_aviation': {
        const tgt = effectiveTargets[0];
        return (
          <g filter="url(#vfxGlowSoft)">
            {/* Supersonic Jet Contrail Streak Across Sky */}
            <line
              x1={Math.max(0, tgt.x - 240)}
              y1={Math.max(8, skyOriginY + 26)}
              x2={Math.min(containerWidth, tgt.x + 240)}
              y2={Math.max(8, skyOriginY + 62)}
              stroke="#e0f2fe"
              strokeWidth="3"
              strokeDasharray="100%"
              opacity="0.7"
              className="animate-vfx-beam"
            />
            <FallingRocket
              target={{ x: tgt.x - 10, y: tgt.y - 4 }}
              startOffsetX={-110}
              startOffsetY={-215}
              delayMs={35}
              diveMs={245}
              speedFactor={speedFactor}
              scale={1.18}
              colorPrimary="#f97316"
              colorCore="#fef08a"
            />
            <FallingRocket
              target={{ x: tgt.x + 12, y: tgt.y + 6 }}
              startOffsetX={-85}
              startOffsetY={-225}
              delayMs={95}
              diveMs={245}
              speedFactor={speedFactor}
              scale={1.15}
              colorPrimary="#ef4444"
              colorCore="#ffffff"
            />
          </g>
        );
      }

      case 'heli_aviation': {
        const tgt = effectiveTargets[0];
        return (
          <g filter="url(#vfxGlowSoft)">
            {/* Helicopter Rotor Wind Rings */}
            <ellipse
              cx={tgt.x + 85}
              cy={Math.max(24, tgt.y - 165)}
              rx="52"
              ry="14"
              fill="none"
              stroke="#bae6fd"
              strokeWidth="2"
              strokeDasharray="10 6"
              opacity="0.6"
              className="animate-vfx-muzzle"
            />
            {[0, 1, 2].map((i) => (
              <FallingRocket
                key={`heli-rkt-${i}`}
                target={{ x: tgt.x + (i - 1) * 14, y: tgt.y + (i % 2 === 0 ? -5 : 7) }}
                startOffsetX={85}
                startOffsetY={-185}
                delayMs={40 + i * 65}
                diveMs={225}
                speedFactor={speedFactor}
                scale={0.96}
                colorPrimary="#f97316"
                colorCore="#fef08a"
              />
            ))}
          </g>
        );
      }

      case 'drone_squad':
      case 'siege_drone': {
        const tgt = effectiveTargets[0];
        const hoverY = Math.max(16, tgt.y - 175);
        return (
          <g filter="url(#vfxGlowSoft)">
            {/* Quadcopter Drone Silhouette Hovering Above */}
            <g transform={`translate(${tgt.x}, ${hoverY})`} className="animate-vfx-muzzle">
              <line x1="-14" y1="-8" x2="14" y2="8" stroke="#94a3b8" strokeWidth="2.5" />
              <line x1="14" y1="-8" x2="-14" y2="8" stroke="#94a3b8" strokeWidth="2.5" />
              <circle cx="-14" cy="-8" r="6" fill="none" stroke={cardId === 'siege_drone' ? '#34d399' : '#38bdf8'} strokeWidth="1.8" />
              <circle cx="14" cy="-8" r="6" fill="none" stroke={cardId === 'siege_drone' ? '#34d399' : '#38bdf8'} strokeWidth="1.8" />
              <circle cx="-14" cy="8" r="6" fill="none" stroke={cardId === 'siege_drone' ? '#34d399' : '#38bdf8'} strokeWidth="1.8" />
              <circle cx="14" cy="8" r="6" fill="none" stroke={cardId === 'siege_drone' ? '#34d399' : '#38bdf8'} strokeWidth="1.8" />
              <circle cx="0" cy="0" r="3.5" fill="#ef4444" />
            </g>
            <FallingRocket
              target={tgt}
              startOffsetX={-18}
              startOffsetY={-170}
              delayMs={55}
              diveMs={235}
              speedFactor={speedFactor}
              scale={0.92}
              colorPrimary={cardId === 'siege_drone' ? '#10b981' : '#38bdf8'}
              colorCore={cardId === 'siege_drone' ? '#d1fae5' : '#fef08a'}
            />
          </g>
        );
      }

      case 'artillery':
      case 'seer':
      case 'artillerist': {
        return (
          <g filter="url(#vfxGlowSoft)">
            <circle
              cx={centerPoint.x}
              cy={centerPoint.y}
              r="145"
              fill="url(#blastGrad)"
              style={{ transformOrigin: `${centerPoint.x}px ${centerPoint.y}px` }}
              className="animate-shockwave"
            />
            {effectiveTargets.map((tgt, idx) => (
              <FallingRocket
                key={`art-rkt-${idx}`}
                target={tgt}
                startOffsetX={(idx % 2 === 0 ? -1 : 1) * (45 + (idx % 3) * 18)}
                startOffsetY={-210}
                delayMs={20 + (idx % 4) * 48}
                diveMs={245}
                speedFactor={speedFactor}
                scale={1.08}
                colorPrimary="#f97316"
                colorCore="#fef08a"
              />
            ))}
          </g>
        );
      }

      // =====================================================================
      // 7. ВАМПИР И ДЕМОН (+ звери и нежить) — следы порезов прямо по карте
      // =====================================================================
      case 'vampire':
      case 'demon':
      case 'rabid_dogs':
      case 'gargoyle':
      case 'zombie':
      case 'imp':
      case 'evil_spirit':
      case 'ghost': {
        const variant =
          cardId === 'vampire'
            ? 'vampire'
            : cardId === 'demon'
            ? 'demon'
            : cardId === 'rabid_dogs'
            ? 'dogs'
            : cardId === 'gargoyle'
            ? 'gargoyle'
            : cardId === 'zombie'
            ? 'zombie'
            : cardId === 'imp'
            ? 'imp'
            : cardId === 'ghost'
            ? 'ghost'
            : 'spirit';

        return (
          <g filter="url(#vfxGlowSoft)">
            {/* Crimson/Spectral Lunge Trails from Attacker */}
            {effectiveTargets.map((tgt, idx) => (
              <g key={`beast-${idx}`}>
                <path
                  d={`M ${sourcePoint.x} ${sourcePoint.y} Q ${(sourcePoint.x + tgt.x) / 2 + (idx % 2 === 0 ? 32 : -32)} ${
                    (sourcePoint.y + tgt.y) / 2
                  } ${tgt.x} ${tgt.y}`}
                  fill="none"
                  stroke={palette.primary}
                  strokeWidth={cardId === 'demon' ? '4.5' : '3'}
                  strokeDasharray="100%"
                  opacity="0.72"
                  className="animate-vfx-beam"
                />
                <CardClawMarks
                  box={resolveBox(tgt, targetBoxes, idx)}
                  variant={variant}
                  speedFactor={speedFactor}
                />
              </g>
            ))}
          </g>
        );
      }

      case 'stone_golem': {
        return (
          <g filter="url(#vfxGlowSoft)">
            {effectiveTargets.map((tgt, idx) => (
              <g key={`golem-${idx}`} style={{ transformOrigin: `${tgt.x}px ${tgt.y}px` }} className="animate-vfx-burst">
                <circle cx={tgt.x} cy={tgt.y} r="54" fill="url(#blastGrad)" />
                <circle cx={tgt.x} cy={tgt.y} r="36" fill="none" stroke="#fdba74" strokeWidth="4" strokeDasharray="10 6" />
                {/* Rock Fracture Cracks */}
                <path
                  d={`M ${tgt.x} ${tgt.y} L ${tgt.x - 36} ${tgt.y - 28} M ${tgt.x} ${tgt.y} L ${tgt.x + 38} ${tgt.y - 22} M ${tgt.x} ${tgt.y} L ${tgt.x - 28} ${tgt.y + 38} M ${tgt.x} ${tgt.y} L ${tgt.x + 32} ${tgt.y + 34}`}
                  stroke="#fef3c7"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                {/* Flying Boulders */}
                <polygon points={`${tgt.x - 32},${tgt.y - 18} ${tgt.x - 22},${tgt.y - 24} ${tgt.x - 20},${tgt.y - 12}`} fill="#94a3b8" />
                <polygon points={`${tgt.x + 28},${tgt.y + 18} ${tgt.x + 38},${tgt.y + 12} ${tgt.x + 34},${tgt.y + 26}`} fill="#cbd5e1" />
              </g>
            ))}
          </g>
        );
      }

      // =====================================================================
      // 8. ЧУМА И СТРАШНАЯ БОЛЕЗНЬ — сторону противника окутывает зелёный туман
      // =====================================================================
      case 'plague':
      case 'terrible_disease': {
        const z = defaultEnemyZone;
        const padX = 36;
        const padY = 26;
        const fx = Math.max(0, z.left - padX);
        const fy = Math.max(0, z.top - padY);
        const fw = Math.min(containerWidth - fx, z.width + padX * 2);
        const fh = Math.min(containerHeight - fy, z.height + padY * 2);
        const isPlague = cardId === 'plague';

        return (
          <g>
            {/* Enveloping Green Toxic Fog Blanket Across Entire Enemy Half */}
            <g
              style={{ transformOrigin: `${z.x}px ${z.y}px` }}
              className="animate-vfx-toxic-envelop"
            >
              <rect
                x={fx}
                y={fy}
                width={fw}
                height={fh}
                rx="42"
                fill="url(#plagueFogWash)"
              />
              {[0.14, 0.34, 0.52, 0.7, 0.86].map((pct, i) => (
                <ellipse
                  key={`fog-lobe-${i}`}
                  cx={fx + fw * pct}
                  cy={fy + fh * (i % 2 === 0 ? 0.45 : 0.6)}
                  rx={Math.max(85, fw * 0.24)}
                  ry={Math.max(60, fh * 0.48)}
                  fill={isPlague ? 'url(#plaguePuffGrad)' : 'url(#toxicMistGrad)'}
                  style={{
                    transformOrigin: `${fx + fw * pct}px ${fy + fh * 0.5}px`,
                    animationDelay: `${i * 45 * speedFactor}ms`,
                  }}
                  className="animate-vfx-fog-drift"
                />
              ))}
            </g>

            {/* Thick Rising Miasma Plumes & Bio-Spores Directly Over Struck Enemy Cards */}
            {effectiveTargets.map((tgt, idx) => (
              <g key={`plague-tgt-${idx}`}>
                <circle
                  cx={tgt.x}
                  cy={tgt.y}
                  r="64"
                  fill="url(#plaguePuffGrad)"
                  style={{ transformOrigin: `${tgt.x}px ${tgt.y}px` }}
                  className="animate-toxic-wave"
                />
                <circle
                  cx={tgt.x - 22}
                  cy={tgt.y - 18}
                  r="6"
                  fill="#bef264"
                  opacity="0.85"
                  className="animate-vfx-fog-drift"
                />
                <circle
                  cx={tgt.x + 24}
                  cy={tgt.y + 14}
                  r="4.5"
                  fill="#4ade80"
                  opacity="0.85"
                  className="animate-vfx-fog-drift"
                />
                {!isPlague && (
                  <polygon
                    points={`${tgt.x - 16},${tgt.y - 24} ${tgt.x},${tgt.y - 32} ${tgt.x + 16},${tgt.y - 24} ${tgt.x + 16},${tgt.y + 10} ${tgt.x},${tgt.y + 22} ${tgt.x - 16},${tgt.y + 10}`}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="2.5"
                    strokeDasharray="6 6"
                    style={{ transformOrigin: `${tgt.x}px ${tgt.y}px` }}
                    className="animate-vfx-burst"
                  />
                )}
              </g>
            ))}
          </g>
        );
      }

      case 'parasite': {
        const tgt = effectiveTargets[0];
        return (
          <g filter="url(#vfxGlowSoft)">
            <path
              d={`M ${sourcePoint.x} ${sourcePoint.y} C ${sourcePoint.x + 45} ${(sourcePoint.y + tgt.y) / 2}, ${
                tgt.x - 45
              } ${(sourcePoint.y + tgt.y) / 2}, ${tgt.x} ${tgt.y}`}
              fill="none"
              stroke="#84cc16"
              strokeWidth="4.5"
              strokeDasharray="100%"
              className="animate-vfx-beam"
            />
            <g style={{ transformOrigin: `${tgt.x}px ${tgt.y}px` }} className="animate-vfx-burst">
              <circle cx={tgt.x} cy={tgt.y} r="32" fill="url(#toxicMistGrad)" />
              <circle cx={tgt.x} cy={tgt.y} r="22" fill="none" stroke="#a3e635" strokeWidth="3" strokeDasharray="5 4" />
            </g>
          </g>
        );
      }

      // =====================================================================
      // 9. МОЛНИИ И ЭНЕРГИЯ
      // =====================================================================
      case 'abnormal_lightning': {
        return (
          <g filter="url(#vfxGlowSoft)" className="animate-vfx-lightning">
            {effectiveTargets.map((tgt, idx) => {
              const skyFrom = { x: tgt.x + (idx % 2 === 0 ? -24 : 24), y: Math.max(0, skyOriginY) };
              return (
                <g key={`abn-bolt-${idx}`}>
                  <path
                    d={buildLightningPath(skyFrom, tgt, idx + 2)}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="7"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    opacity="0.88"
                  />
                  <path
                    d={buildLightningPath(skyFrom, tgt, idx + 2)}
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="2.4"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  <path
                    d={buildLightningPath(sourcePoint, tgt, idx + 6)}
                    fill="none"
                    stroke="#818cf8"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                    opacity="0.72"
                  />
                  <circle cx={tgt.x} cy={tgt.y} r="36" fill="url(#blastGrad)" />
                </g>
              );
            })}
          </g>
        );
      }

      case 'ball_lightning': {
        const tgt = effectiveTargets[0];
        const dx = tgt.x - sourcePoint.x;
        const dy = tgt.y - sourcePoint.y;
        return (
          <g filter="url(#vfxGlowSoft)">
            <g transform={`translate(${sourcePoint.x}, ${sourcePoint.y})`}>
              <g
                style={
                  {
                    '--proj-dx': `${dx.toFixed(1)}px`,
                    '--proj-dy': `${dy.toFixed(1)}px`,
                    '--proj-dur': '230ms',
                  } as React.CSSProperties
                }
                className="animate-vfx-projectile"
              >
                <circle cx="0" cy="0" r="22" fill="rgba(168, 85, 247, 0.55)" />
                <circle cx="0" cy="0" r="13" fill="#c084fc" />
                <circle cx="0" cy="0" r="6" fill="#ffffff" />
                <circle cx="0" cy="0" r="24" fill="none" stroke="#7dd3fc" strokeWidth="2.2" strokeDasharray="5 4" />
              </g>
            </g>
            <g transform={`translate(${tgt.x}, ${tgt.y})`}>
              <g style={{ animationDelay: `${195 * speedFactor}ms` }} className="animate-vfx-delayed-impact">
                <circle cx="0" cy="0" r="46" fill="url(#blastGrad)" />
                <path d={buildLightningPath({ x: -34, y: -22 }, { x: 34, y: 22 }, 3)} fill="none" stroke="#ffffff" strokeWidth="2.4" />
                <path d={buildLightningPath({ x: 32, y: -24 }, { x: -30, y: 24 }, 7)} fill="none" stroke="#c084fc" strokeWidth="2.4" />
              </g>
            </g>
          </g>
        );
      }

      case 'orbital_laser': {
        const tgt = effectiveTargets[0];
        return (
          <g filter="url(#vfxGlowSoft)">
            <line
              x1={tgt.x}
              y1={Math.max(0, skyOriginY)}
              x2={tgt.x}
              y2={tgt.y}
              stroke="#10b981"
              strokeWidth="18"
              strokeLinecap="round"
              opacity="0.72"
              className="animate-vfx-beam"
            />
            <line
              x1={tgt.x}
              y1={Math.max(0, skyOriginY)}
              x2={tgt.x}
              y2={tgt.y}
              stroke="#ecfeff"
              strokeWidth="5"
              strokeLinecap="round"
              className="animate-vfx-beam"
            />
            <circle
              cx={tgt.x}
              cy={tgt.y}
              r="54"
              fill="url(#blastGrad)"
              style={{ transformOrigin: `${tgt.x}px ${tgt.y}px` }}
              className="animate-vfx-burst"
            />
          </g>
        );
      }

      case 'gravity_pulse':
      case 'cascade_breach':
      case 'energy_storm': {
        const isCyberStorm = cardId !== 'energy_storm';
        const beamMain = isCyberStorm ? '#10b981' : '#c026d3';
        const ringMain = isCyberStorm ? '#34d399' : '#a855f7';
        return (
          <g filter="url(#vfxGlowSoft)">
            <circle
              cx={sourcePoint.x}
              cy={sourcePoint.y}
              r="34"
              fill="none"
              stroke={ringMain}
              strokeWidth="4"
              strokeDasharray="8 5"
              style={{ transformOrigin: `${sourcePoint.x}px ${sourcePoint.y}px` }}
              className="animate-vfx-orb-spin"
            />
            {effectiveTargets.map((tgt, idx) => (
              <g key={`storm-tgt-${idx}`}>
                <line
                  x1={sourcePoint.x}
                  y1={sourcePoint.y}
                  x2={tgt.x}
                  y2={tgt.y}
                  stroke={beamMain}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray="100%"
                  opacity="0.72"
                  className="animate-vfx-beam"
                />
                <line
                  x1={sourcePoint.x}
                  y1={sourcePoint.y}
                  x2={tgt.x}
                  y2={tgt.y}
                  stroke="#ffffff"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeDasharray="100%"
                  className="animate-vfx-beam"
                />
                <circle
                  cx={tgt.x}
                  cy={tgt.y}
                  r="48"
                  fill="url(#blastGrad)"
                  style={{ transformOrigin: `${tgt.x}px ${tgt.y}px` }}
                  className="animate-vfx-burst"
                />
              </g>
            ))}
          </g>
        );
      }

      case 'jammer':
      case 'synthetic_infiltrator':
      case 'neuro_jammer': {
        const tgt = effectiveTargets[0];
        const box = resolveBox(tgt, targetBoxes, 0);
        const arcColor = cardId === 'jammer' ? '#38bdf8' : '#34d399';
        return (
          <g filter="url(#vfxGlowSoft)" className="animate-vfx-lightning">
            <path d={buildLightningPath(sourcePoint, tgt, 2)} fill="none" stroke={arcColor} strokeWidth="4" />
            <path d={buildLightningPath(sourcePoint, tgt, 5)} fill="none" stroke="#fde047" strokeWidth="2" />
            <rect
              x={box.left - 4}
              y={box.top - 4}
              width={box.width + 8}
              height={box.height + 8}
              rx="10"
              fill="rgba(16, 185, 129, 0.16)"
              stroke={arcColor}
              strokeWidth="3"
              strokeDasharray="8 4"
            />
            <line x1={box.left} y1={tgt.y - 14} x2={box.left + box.width} y2={tgt.y - 14} stroke="#fde047" strokeWidth="2" opacity="0.85" />
            <line x1={box.left} y1={tgt.y + 14} x2={box.left + box.width} y2={tgt.y + 14} stroke={arcColor} strokeWidth="2" opacity="0.85" />
          </g>
        );
      }

      // =====================================================================
      // 10. ВЗРЫВЫ И СТИХИЯ (СВЕТОШУМОВАЯ, ПОДРЫВНИК, СТИХИЙНОЕ БЕДСТВИЕ)
      // =====================================================================
      case 'flashbang': {
        const z = defaultEnemyZone;
        return (
          <g filter="url(#vfxGlowSoft)">
            <line
              x1={sourcePoint.x}
              y1={sourcePoint.y}
              x2={z.x}
              y2={z.y}
              stroke="#e0f2fe"
              strokeWidth="2.5"
              strokeDasharray="6 6"
              className="animate-vfx-beam"
            />
            <circle
              cx={z.x}
              cy={z.y}
              r={Math.max(110, z.width * 0.42)}
              fill="url(#flashbangGrad)"
              style={{ transformOrigin: `${z.x}px ${z.y}px` }}
              className="animate-vfx-flashbang"
            />
            <circle
              cx={z.x}
              cy={z.y}
              r="72"
              fill="none"
              stroke="#ffffff"
              strokeWidth="4"
              style={{ transformOrigin: `${z.x}px ${z.y}px` }}
              className="animate-shockwave"
            />
          </g>
        );
      }

      case 'dark_sapper': {
        const tgt = effectiveTargets[0];
        return (
          <g filter="url(#vfxGlowSoft)">
            <path
              d={`M ${sourcePoint.x} ${sourcePoint.y} Q ${(sourcePoint.x + tgt.x) / 2} ${
                Math.min(sourcePoint.y, tgt.y) - 52
              } ${tgt.x} ${tgt.y}`}
              fill="none"
              stroke="#f97316"
              strokeWidth="3"
              strokeDasharray="6 6"
              className="animate-vfx-beam"
            />
            <g transform={`translate(${tgt.x}, ${tgt.y})`}>
              <g style={{ animationDelay: `${185 * speedFactor}ms` }} className="animate-vfx-delayed-impact">
                <circle cx="0" cy="0" r="56" fill="url(#blastGrad)" />
                <circle cx="0" cy="0" r="36" fill="none" stroke="#fca5a5" strokeWidth="3.5" />
                <polygon points="0,-42 10,-12 42,0 10,12 0,42 -10,12 -42,0 -10,-12" fill="#fef08a" opacity="0.88" />
              </g>
            </g>
          </g>
        );
      }

      case 'natural_disaster': {
        const tgt = effectiveTargets[0];
        return (
          <g filter="url(#vfxGlowSoft)">
            <line
              x1={tgt.x}
              y1={Math.min(containerHeight, tgt.y + 85)}
              x2={tgt.x}
              y2={Math.max(0, tgt.y - 160)}
              stroke="#f97316"
              strokeWidth="26"
              strokeLinecap="round"
              opacity="0.45"
              className="animate-vfx-beam"
            />
            <line
              x1={tgt.x}
              y1={Math.min(containerHeight, tgt.y + 85)}
              x2={tgt.x}
              y2={Math.max(0, tgt.y - 160)}
              stroke="#fef08a"
              strokeWidth="8"
              strokeLinecap="round"
              className="animate-vfx-beam"
            />
            <circle
              cx={tgt.x}
              cy={tgt.y}
              r="64"
              fill="url(#blastGrad)"
              style={{ transformOrigin: `${tgt.x}px ${tgt.y}px` }}
              className="animate-vfx-burst"
            />
          </g>
        );
      }

      // =====================================================================
      // 11. ПОДДЕРЖКА И ЗАЩИТА (ИНЖЕНЕР, УЧЁНЫЙ, НАУКА, МЕДИК, ЭВАКУАЦИЯ)
      // =====================================================================
      case 'engineer':
      case 'scientist':
      case 'progressive_science': {
        const az = defaultAllyZone;
        return (
          <g filter="url(#vfxGlowSoft)">
            {cardId === 'progressive_science' && (
              <rect
                x={Math.max(4, az.left - 24)}
                y={Math.max(4, az.top - 16)}
                width={Math.min(containerWidth - 8, az.width + 48)}
                height={Math.min(containerHeight - 8, az.height + 32)}
                rx="28"
                fill="rgba(16, 185, 129, 0.14)"
                stroke="#34d399"
                strokeWidth="2.5"
                strokeDasharray="10 6"
                style={{ transformOrigin: `${az.x}px ${az.y}px` }}
                className="animate-vfx-toxic-envelop"
              />
            )}
            {effectiveTargets.map((tgt, idx) => (
              <g key={`shield-${idx}`}>
                <path
                  d={`M ${sourcePoint.x} ${sourcePoint.y} Q ${(sourcePoint.x + tgt.x) / 2} ${
                    Math.min(sourcePoint.y, tgt.y) - 42
                  } ${tgt.x} ${tgt.y}`}
                  fill="none"
                  stroke={palette.primary}
                  strokeWidth="2.8"
                  strokeDasharray="100%"
                  className="animate-vfx-beam"
                />
                <polygon
                  points={`${tgt.x},${tgt.y - 38} ${tgt.x + 33},${tgt.y - 19} ${tgt.x + 33},${
                    tgt.y + 19
                  } ${tgt.x},${tgt.y + 38} ${tgt.x - 33},${tgt.y + 19} ${tgt.x - 33},${tgt.y - 19}`}
                  fill={palette.glow}
                  stroke={palette.core}
                  strokeWidth="2.5"
                  style={{ transformOrigin: `${tgt.x}px ${tgt.y}px` }}
                  className="animate-vfx-burst"
                />
              </g>
            ))}
          </g>
        );
      }

      case 'medic': {
        const tgt = effectiveTargets[0];
        return (
          <g filter="url(#vfxGlowSoft)">
            <line
              x1={sourcePoint.x}
              y1={sourcePoint.y}
              x2={tgt.x}
              y2={tgt.y}
              stroke="#34d399"
              strokeWidth="4"
              strokeDasharray="100%"
              className="animate-vfx-beam"
            />
            <g style={{ transformOrigin: `${tgt.x}px ${tgt.y}px` }} className="animate-vfx-burst">
              <circle cx={tgt.x} cy={tgt.y} r="36" fill="rgba(16, 185, 129, 0.35)" stroke="#6ee7b7" strokeWidth="2.5" />
              <rect x={tgt.x - 6} y={tgt.y - 22} width="12" height="44" rx="2" fill="#d1fae5" />
              <rect x={tgt.x - 22} y={tgt.y - 6} width="44" height="12" rx="2" fill="#d1fae5" />
            </g>
          </g>
        );
      }

      case 'evacuation': {
        const tgt = effectiveTargets[0];
        return (
          <g filter="url(#vfxGlowSoft)">
            {/* Vertical Airlift Extraction Tractor Beam */}
            <polygon
              points={`${tgt.x - 16},0 ${tgt.x + 16},0 ${tgt.x + 42},${tgt.y + 42} ${tgt.x - 42},${tgt.y + 42}`}
              fill="rgba(56, 189, 248, 0.28)"
              className="animate-vfx-beam"
            />
            <ellipse
              cx={tgt.x}
              cy={tgt.y}
              rx="42"
              ry="16"
              fill="none"
              stroke="#bae6fd"
              strokeWidth="3"
              style={{ transformOrigin: `${tgt.x}px ${tgt.y}px` }}
              className="animate-vfx-burst"
            />
            <ellipse
              cx={tgt.x}
              cy={tgt.y - 32}
              rx="32"
              ry="11"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="2.5"
              style={{ transformOrigin: `${tgt.x}px ${tgt.y - 32}px` }}
              className="animate-vfx-burst"
            />
          </g>
        );
      }

      case 'call_reserves':
      case 'cold_calculation':
      case 'drop_beacon':
      case 'spatial_shift':
      case 'quantum_constructor':
      case 'emp_storm':
      case 'recovery_core': {
        return (
          <g filter="url(#vfxGlowSoft)">
            <circle
              cx={sourcePoint.x}
              cy={sourcePoint.y}
              r="52"
              fill="none"
              stroke={cardId === 'recovery_core' || cardId === 'emp_storm' ? '#34d399' : '#38bdf8'}
              strokeWidth="2.5"
              strokeDasharray="10 6"
              style={{ transformOrigin: `${sourcePoint.x}px ${sourcePoint.y}px` }}
              className="animate-vfx-orb-spin"
            />
            <circle
              cx={centerPoint.x}
              cy={centerPoint.y}
              r="46"
              fill={cardId === 'recovery_core' ? 'rgba(16, 185, 129, 0.25)' : 'rgba(56, 189, 248, 0.25)'}
              stroke={cardId === 'recovery_core' ? '#6ee7b7' : '#bae6fd'}
              strokeWidth="2"
              style={{ transformOrigin: `${centerPoint.x}px ${centerPoint.y}px` }}
              className="animate-vfx-burst"
            />
          </g>
        );
      }

      // =====================================================================
      // 12. СВЯТЫЕ КАРТЫ (ИНКВИЗИТОР, БОЕВАЯ ЦЕРКОВЬ, МОЛИТВА)
      // =====================================================================
      case 'priest':
      case 'battle_church':
      case 'prayer': {
        return (
          <g filter="url(#vfxGlowSoft)">
            {effectiveTargets.map((tgt, idx) => (
              <g key={`holy-${idx}`}>
                {cardId === 'prayer' || cardId === 'battle_church' ? (
                  <line
                    x1={tgt.x}
                    y1={Math.max(0, skyOriginY)}
                    x2={tgt.x}
                    y2={tgt.y}
                    stroke="#fbbf24"
                    strokeWidth={cardId === 'battle_church' ? '14' : '10'}
                    strokeLinecap="round"
                    strokeDasharray="100%"
                    opacity="0.72"
                    className="animate-vfx-beam"
                  />
                ) : (
                  <line
                    x1={sourcePoint.x}
                    y1={sourcePoint.y}
                    x2={tgt.x}
                    y2={tgt.y}
                    stroke="#fbbf24"
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeDasharray="100%"
                    className="animate-vfx-beam"
                  />
                )}
                <line
                  x1={cardId === 'priest' ? sourcePoint.x : tgt.x}
                  y1={cardId === 'priest' ? sourcePoint.y : Math.max(0, skyOriginY)}
                  x2={tgt.x}
                  y2={tgt.y}
                  stroke="#fef9c3"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeDasharray="100%"
                  className="animate-vfx-beam"
                />
                <g style={{ transformOrigin: `${tgt.x}px ${tgt.y}px` }} className="animate-vfx-burst">
                  <line x1={tgt.x} y1={tgt.y - 38} x2={tgt.x} y2={tgt.y + 38} stroke="#fef08a" strokeWidth="3.5" />
                  <line x1={tgt.x - 28} y1={tgt.y} x2={tgt.x + 28} y2={tgt.y} stroke="#fef08a" strokeWidth="3.5" />
                  <circle cx={tgt.x} cy={tgt.y} r="24" fill="none" stroke="#f59e0b" strokeWidth="2.8" />
                </g>
              </g>
            ))}
          </g>
        );
      }

      // =====================================================================
      // 13. ТЁМНАЯ МАГИЯ (ВЕДЬМА, ПОКРОВ ТЬМЫ, ГИПНОЗ, УЖАС, КОЛДУН, НЕКРОМАНТ, ЗАКЛИНАТЕЛЬ)
      // =====================================================================
      case 'witch':
      case 'dark_veil': {
        const az = defaultAllyZone;
        const padX = 28;
        const padY = 18;
        const fx = Math.max(0, az.left - padX);
        const fy = Math.max(0, az.top - padY);
        const fw = Math.min(containerWidth - fx, az.width + padX * 2);
        const fh = Math.min(containerHeight - fy, az.height + padY * 2);

        return (
          <g>
            <g style={{ transformOrigin: `${az.x}px ${az.y}px` }} className="animate-vfx-toxic-envelop">
              <rect x={fx} y={fy} width={fw} height={fh} rx="38" fill="url(#darkVeilGrad)" />
            </g>
            {effectiveTargets.map((tgt, idx) => (
              <circle
                key={`veil-ally-${idx}`}
                cx={tgt.x}
                cy={tgt.y}
                r="42"
                fill="none"
                stroke="#c084fc"
                strokeWidth="2.5"
                strokeDasharray="6 5"
                style={{ transformOrigin: `${tgt.x}px ${tgt.y}px` }}
                className="animate-vfx-burst"
              />
            ))}
          </g>
        );
      }

      case 'hypnosis': {
        const tgt = effectiveTargets[0];
        return (
          <g filter="url(#vfxGlowSoft)">
            <path
              d={`M ${sourcePoint.x} ${sourcePoint.y} Q ${(sourcePoint.x + tgt.x) / 2 + 38} ${
                (sourcePoint.y + tgt.y) / 2
              } ${tgt.x} ${tgt.y}`}
              fill="none"
              stroke="#ec4899"
              strokeWidth="4"
              strokeDasharray="100%"
              className="animate-vfx-beam"
            />
            <g style={{ transformOrigin: `${tgt.x}px ${tgt.y}px` }} className="animate-vfx-orb-spin">
              <circle cx={tgt.x} cy={tgt.y} r="38" fill="none" stroke="#a855f7" strokeWidth="3.5" strokeDasharray="12 6" />
              <circle cx={tgt.x} cy={tgt.y} r="25" fill="none" stroke="#ec4899" strokeWidth="3" strokeDasharray="8 5" />
              <circle cx={tgt.x} cy={tgt.y} r="12" fill="none" stroke="#f9a8d4" strokeWidth="2.5" />
              <circle cx={tgt.x} cy={tgt.y} r="4" fill="#ffffff" />
            </g>
          </g>
        );
      }

      case 'great_terror':
      case 'magnetic_anomaly': {
        const ez = defaultEnemyZone;
        const ringStroke = cardId === 'magnetic_anomaly' ? '#34d399' : '#ef4444';
        return (
          <g filter="url(#vfxGlowSoft)">
            <circle
              cx={ez.x}
              cy={ez.y}
              r={Math.max(115, ez.width * 0.42)}
              fill={cardId === 'magnetic_anomaly' ? 'url(#toxicMistGrad)' : 'url(#terrorWashGrad)'}
              style={{ transformOrigin: `${ez.x}px ${ez.y}px` }}
              className="animate-shockwave"
            />
            {effectiveTargets.map((tgt, idx) => (
              <circle
                key={`terror-${idx}`}
                cx={tgt.x}
                cy={tgt.y}
                r="44"
                fill="none"
                stroke={ringStroke}
                strokeWidth="3.5"
                strokeDasharray="7 5"
                style={{ transformOrigin: `${tgt.x}px ${tgt.y}px` }}
                className="animate-vfx-burst"
              />
            ))}
          </g>
        );
      }

      case 'old_wizard':
      case 'necromancer':
      case 'conjurer':
      default: {
        const ringColor = cardId === 'necromancer' ? '#34d399' : palette.primary;
        return (
          <g filter="url(#vfxGlowSoft)">
            <circle
              cx={centerPoint.x}
              cy={centerPoint.y}
              r="72"
              fill="none"
              stroke={ringColor}
              strokeWidth="3"
              strokeDasharray="10 6"
              style={{ transformOrigin: `${centerPoint.x}px ${centerPoint.y}px` }}
              className="animate-vfx-orb-spin"
            />
            {effectiveTargets.map((tgt, idx) => (
              <g key={`arc-${idx}`}>
                <path
                  d={`M ${sourcePoint.x} ${sourcePoint.y} Q ${(sourcePoint.x + tgt.x) / 2 + (idx % 2 === 0 ? 34 : -34)} ${
                    (sourcePoint.y + tgt.y) / 2
                  } ${tgt.x} ${tgt.y}`}
                  fill="none"
                  stroke={ringColor}
                  strokeWidth="3.5"
                  strokeDasharray="100%"
                  className="animate-vfx-beam"
                />
                <circle
                  cx={tgt.x}
                  cy={tgt.y}
                  r="38"
                  fill="url(#blastGrad)"
                  style={{ transformOrigin: `${tgt.x}px ${tgt.y}px` }}
                  className="animate-vfx-burst"
                />
              </g>
            ))}
          </g>
        );
      }
    }
  };

  return (
    <svg
      key={vfx.id}
      aria-hidden="true"
      width={containerWidth}
      height={containerHeight}
      viewBox={`0 0 ${Math.max(1, containerWidth)} ${Math.max(1, containerHeight)}`}
      className="pointer-events-none absolute inset-0 z-[45] overflow-visible"
    >
      <defs>
        <filter id="vfxGlowSoft" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <radialGradient id="toxicMistGrad">
          <stop offset="0%" stopColor={palette.core} stopOpacity="0.65" />
          <stop offset="55%" stopColor={palette.primary} stopOpacity="0.4" />
          <stop offset="100%" stopColor={palette.primary} stopOpacity="0" />
        </radialGradient>
        <radialGradient id="plagueFogWash">
          <stop offset="0%" stopColor="#84cc16" stopOpacity="0.52" />
          <stop offset="55%" stopColor="#16a34a" stopOpacity="0.44" />
          <stop offset="85%" stopColor="#14532d" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#052e16" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="plaguePuffGrad">
          <stop offset="0%" stopColor="#bef264" stopOpacity="0.68" />
          <stop offset="45%" stopColor="#22c55e" stopOpacity="0.48" />
          <stop offset="100%" stopColor="#15803d" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="darkVeilGrad">
          <stop offset="0%" stopColor="#7e22ce" stopOpacity="0.44" />
          <stop offset="60%" stopColor="#3b0764" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#090514" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="terrorWashGrad">
          <stop offset="0%" stopColor="#ef4444" stopOpacity="0.55" />
          <stop offset="55%" stopColor="#7f1d1d" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#450a0a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="flashbangGrad">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
          <stop offset="35%" stopColor="#fef08a" stopOpacity="0.72" />
          <stop offset="72%" stopColor="#bae6fd" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#e0f2fe" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="blastGrad">
          <stop offset="0%" stopColor={palette.core} stopOpacity="0.92" />
          <stop offset="45%" stopColor={palette.primary} stopOpacity="0.55" />
          <stop offset="100%" stopColor={palette.secondary} stopOpacity="0" />
        </radialGradient>
      </defs>

      {renderCardSpecificVfx()}
    </svg>
  );
};

interface BattlefieldAmbientLayerProps {
  side?: CardSide;
}

const AMBIENT_EMBERS = [
  { left: '12%', bottom: '44%', size: 3, dur: '6.4s', delay: '-1.2s', drift: '14px', primary: true },
  { left: '22%', bottom: '46%', size: 2.5, dur: '7.8s', delay: '-3.5s', drift: '-12px', primary: true },
  { left: '34%', bottom: '43%', size: 3.5, dur: '6.9s', delay: '-0.5s', drift: '18px', primary: true },
  { left: '43%', bottom: '47%', size: 2, dur: '8.2s', delay: '-4.1s', drift: '-8px', primary: true },
  { left: '54%', bottom: '45%', size: 3, dur: '6.2s', delay: '-2.0s', drift: '16px', primary: false },
  { left: '63%', bottom: '42%', size: 3.5, dur: '7.4s', delay: '-5.2s', drift: '-15px', primary: false },
  { left: '72%', bottom: '46%', size: 2.5, dur: '5.9s', delay: '-0.9s', drift: '20px', primary: false },
  { left: '81%', bottom: '43%', size: 3, dur: '8.0s', delay: '-3.0s', drift: '-18px', primary: false },
  { left: '89%', bottom: '45%', size: 2, dur: '6.6s', delay: '-4.7s', drift: '10px', primary: false },
  { left: '28%', bottom: '48%', size: 2, dur: '9.1s', delay: '-6.2s', drift: '12px', primary: true },
  { left: '68%', bottom: '48%', size: 2.5, dur: '7.1s', delay: '-2.4s', drift: '-10px', primary: false },
];

/**
 * Subtle atmospheric breathing rift glow + drifting embers over the battlefield fissure.
 */
export const BattlefieldAmbientLayer: React.FC<BattlefieldAmbientLayerProps> = ({
  side = 'resistance',
}) => {
  const { graphicsPreset } = useGameSettings();
  if (graphicsPreset === 'eco') return null;

  const isUltra = graphicsPreset === 'ultra';
  const embers = isUltra ? AMBIENT_EMBERS : AMBIENT_EMBERS.slice(0, 6);

  const palette =
    side === 'dark_side'
      ? {
          leftGlow: isUltra ? 'bg-[#e11d48]/26' : 'bg-[#e11d48]/16',
          rightGlow: isUltra ? 'bg-[#64748b]/24' : 'bg-[#64748b]/16',
          primaryColor: '#fb7185',
          primaryShadow: isUltra ? '0 0 12px rgba(244, 63, 94, 0.95)' : '0 0 8px rgba(244, 63, 94, 0.85)',
          secondaryColor: '#cbd5e1',
          secondaryShadow: isUltra ? '0 0 12px rgba(148, 163, 184, 0.9)' : '0 0 8px rgba(148, 163, 184, 0.8)',
        }
      : side === 'cyber_aliens'
      ? {
          leftGlow: isUltra ? 'bg-[#10b981]/28' : 'bg-[#10b981]/18',
          rightGlow: isUltra ? 'bg-[#f59e0b]/24' : 'bg-[#f59e0b]/16',
          primaryColor: '#5eead4',
          primaryShadow: isUltra ? '0 0 12px rgba(20, 184, 166, 0.98)' : '0 0 8px rgba(20, 184, 166, 0.88)',
          secondaryColor: '#fbbf24',
          secondaryShadow: isUltra ? '0 0 12px rgba(245, 158, 11, 0.95)' : '0 0 8px rgba(245, 158, 11, 0.85)',
        }
      : {
          leftGlow: isUltra ? 'bg-[#4fc4e8]/28' : 'bg-[#4fc4e8]/18',
          rightGlow: isUltra ? 'bg-[#ea682a]/30' : 'bg-[#ea682a]/20',
          primaryColor: '#9be7ff',
          primaryShadow: isUltra ? '0 0 12px rgba(103, 212, 240, 0.98)' : '0 0 8px rgba(103, 212, 240, 0.9)',
          secondaryColor: '#ff9a52',
          secondaryShadow: isUltra ? '0 0 12px rgba(249, 115, 22, 0.98)' : '0 0 8px rgba(249, 115, 22, 0.9)',
        };

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden z-[2]"
    >
      {/* Left Rift Breath */}
      <div
        className={`absolute left-[4%] top-[44%] w-[46%] h-20 rounded-full blur-3xl animate-rift-breath ${palette.leftGlow}`}
      />
      {/* Right Rift Breath */}
      <div
        className={`absolute right-[4%] top-[45%] w-[48%] h-20 rounded-full blur-3xl animate-rift-breath ${palette.rightGlow}`}
        style={{ animationDelay: '-3.1s' }}
      />
      {/* Slow Floating Sparks & Mist Motes */}
      {embers.map((mote, i) => (
        <span
          key={i}
          className="absolute rounded-full animate-ember-float"
          style={
            {
              left: mote.left,
              bottom: mote.bottom,
              width: `${isUltra ? mote.size + 0.5 : mote.size}px`,
              height: `${isUltra ? mote.size + 0.5 : mote.size}px`,
              backgroundColor: mote.primary ? palette.primaryColor : palette.secondaryColor,
              boxShadow: mote.primary ? palette.primaryShadow : palette.secondaryShadow,
              '--ember-dur': mote.dur,
              '--ember-delay': mote.delay,
              '--drift-x': mote.drift,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
};
