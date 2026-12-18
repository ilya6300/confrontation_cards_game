import React from 'react';
import { Shield, ShieldAlert, Wind, Flame } from 'lucide-react';
import { CardDefinition } from '../types/game';
import { CARD_TYPE_NAMES } from '../data/cards';

interface SyncMask {
  name?: boolean;
  rank?: boolean;
  initiative?: boolean;
  typeLabel?: boolean;
  description?: boolean;
  isBlankTemplate?: boolean;
}

const BASE_CARD_W = 811;
const BASE_CARD_H = 1142;
const BASE_CARD_RATIO = BASE_CARD_W / BASE_CARD_H;

/**
 * Native pixel dimensions [width, height] for card artwork whose aspect ratio
 * differs from the standard 811x1142 template. Ensures zero letterboxing offset
 * when positioning synced LED dials, type bars, and description plates.
 */
export const CARD_ART_DIMENSIONS: Record<string, [number, number]> = {
  tank: [896, 1199],
  policeman: [896, 1200],
  drone_squad: [896, 1200],
  jet_aviation: [896, 1200],
  heli_aviation: [896, 1198],
  call_reserves: [896, 1200],
  cold_calculation: [896, 1200],
  medic: [896, 1200],
  pickup_truck: [896, 1199],
  jammer: [896, 1200],
  prayer: [896, 1200],
  flashbang: [896, 1200],
  reserves: [896, 1200],
  terrible_disease: [892, 1198],
  parasite: [896, 1200],
  conjurer: [896, 1200],
  stone_golem: [896, 1200],
  witch: [894, 1198],
  dark_veil: [896, 1200],
  energy_storm: [896, 1200],
  hypnosis: [896, 1200],
  great_terror: [896, 1200],
  imp: [896, 1200],
  evil_spirit: [896, 1200],
  army: [896, 1200],
  battle_church: [896, 1200],
  war_robots: [896, 1200],
  engineer: [896, 1200],
  priest: [896, 1200],
  scientist: [896, 1200],
  rabid_dogs: [896, 1200],
  exo_squad: [896, 1200],
  astral_hunter: [896, 1200],
  orbital_knight: [896, 1200],
  shuttle_dreadnought: [896, 1200],
  cyber_commander: [896, 1200],
  mechanical_scarab: [896, 1200],
  steel_arachnid: [896, 1200],
  heavy_automaton: [896, 1200],
  siege_drone: [896, 1200],
  synthetic_infiltrator: [896, 1200],
  plasma_turret: [896, 1200],
  recovery_core: [896, 1200],
  scanner_hunter: [896, 1200],
  neuro_jammer: [896, 1200],
  phase_scout: [896, 1200],
  drop_beacon: [896, 1200],
  magnetic_anomaly: [896, 1200],
  orbital_laser: [896, 1200],
  gravity_pulse: [896, 1200],
  emp_storm: [896, 1200],
  spatial_shift: [896, 1200],
  quantum_constructor: [896, 1200],
  cascade_breach: [896, 1200],
  giant_hunter: [896, 1200],
  combat_drones: [896, 1200],
  sapper_drone: [896, 1200],
  stealth_probe: [896, 1200],
};

/**
 * Returns exact inline sizing styles so a card artwork wrapper fits inside
 * the uniform 811/1142 card slot with exact native image proportions.
 */
export function getCardFrameStyle(cardId: string, useAltArt = false): React.CSSProperties {
  const dims = useAltArt ? ([896, 1200] as [number, number]) : CARD_ART_DIMENSIONS[cardId];
  if (!dims) {
    return {
      width: '100%',
      aspectRatio: `${BASE_CARD_W} / ${BASE_CARD_H}`,
    };
  }
  const [w, h] = dims;
  const ratio = w / h;
  const widthPct = ratio >= BASE_CARD_RATIO ? 100 : (ratio / BASE_CARD_RATIO) * 100;
  return {
    width: `${widthPct.toFixed(4)}%`,
    aspectRatio: `${w} / ${h}`,
  };
}

/**
 * Cards whose baked PNG artwork differs from live ALL_CARDS stats, type bar, or descriptions.
 * Keeps every card face visually synchronized with live rules & ALL_CARDS.
 */
const ART_SYNC_OVERRIDES: Record<string, SyncMask> = {
  army: { name: true, rank: true, initiative: true, typeLabel: true, description: true, isBlankTemplate: true },
  battle_church: { name: true, rank: true, initiative: true, typeLabel: true, description: true, isBlankTemplate: true },
  war_robots: { name: true, rank: true, initiative: true, typeLabel: true, description: true, isBlankTemplate: true },
  engineer: { name: true, rank: true, initiative: true, typeLabel: true, description: true, isBlankTemplate: true },
  evacuation: { description: true },
  policeman: { name: true, rank: true, initiative: true, typeLabel: true, description: true, isBlankTemplate: true },
  priest: { name: true, rank: true, initiative: true, typeLabel: true, description: true, isBlankTemplate: true },
  sniper: { rank: true, description: true },
  scientist: { name: true, rank: true, initiative: true, typeLabel: true, description: true, isBlankTemplate: true },
  tank: { rank: true, initiative: true, description: true },
  seer: { description: true },
  artillery: { initiative: true, description: true },
  drone_squad: { description: true },
  jet_aviation: { description: true },
  call_reserves: { initiative: true, description: true },
  cold_calculation: { description: true },
  medic: { rank: true },
  jammer: { description: true },
  prayer: { initiative: true, description: true },
  reserves: { rank: true, initiative: true, description: true },
  abnormal_lightning: { description: true },
  rabid_dogs: { name: true, rank: true, initiative: true, typeLabel: true, description: true, isBlankTemplate: true },
  vampire: { description: true },
  demon: { rank: true, initiative: true, description: true },
  zombie: { rank: true, description: true },
  necromancer: { initiative: true, description: true },
  ghost: { rank: true, typeLabel: true, description: true },
  old_wizard: { rank: true, initiative: true, description: true },
  natural_disaster: { description: true },
  terrible_disease: { description: true },
  conjurer: { initiative: true, description: true },
  dark_sapper: { initiative: true, description: true },
  ball_lightning: { initiative: true, description: true },
  stone_golem: { initiative: true, description: true },
  gargoyle: { name: true, initiative: true, description: true },
  witch: { initiative: true },
  great_terror: { initiative: true },
  energy_storm: { name: true, initiative: true, description: true },
  imp: { description: true },
  evil_spirit: { rank: true, typeLabel: true, description: true },
  plague: { description: true },
  exo_squad: {
    name: true,
    rank: true,
    initiative: true,
    typeLabel: true,
    description: true,
    isBlankTemplate: true,
  },
  astral_hunter: {
    name: true,
    rank: true,
    initiative: true,
    typeLabel: true,
    description: true,
    isBlankTemplate: true,
  },
  orbital_knight: { name: true, rank: true, initiative: true, typeLabel: true, description: true, isBlankTemplate: true },
  shuttle_dreadnought: { name: true, rank: true, initiative: true, typeLabel: true, description: true, isBlankTemplate: true },
  cyber_commander: { name: true, rank: true, initiative: true, typeLabel: true, description: true, isBlankTemplate: true },
  mechanical_scarab: { name: true, rank: true, initiative: true, typeLabel: true, description: true, isBlankTemplate: true },
  steel_arachnid: { name: true, rank: true, initiative: true, typeLabel: true, description: true, isBlankTemplate: true },
  heavy_automaton: { name: true, rank: true, initiative: true, typeLabel: true, description: true, isBlankTemplate: true },
  siege_drone: { name: true, rank: true, initiative: true, typeLabel: true, description: true, isBlankTemplate: true },
  synthetic_infiltrator: { name: true, rank: true, initiative: true, typeLabel: true, description: true, isBlankTemplate: true },
  plasma_turret: { name: true, rank: true, initiative: true, typeLabel: true, description: true, isBlankTemplate: true },
  recovery_core: { name: true, rank: true, initiative: true, typeLabel: true, description: true, isBlankTemplate: true },
  scanner_hunter: { name: true, rank: true, initiative: true, typeLabel: true, description: true, isBlankTemplate: true },
  neuro_jammer: { name: true, rank: true, initiative: true, typeLabel: true, description: true, isBlankTemplate: true },
  phase_scout: { name: true, rank: true, initiative: true, typeLabel: true, description: true, isBlankTemplate: true },
  drop_beacon: { name: true, rank: true, initiative: true, typeLabel: true, description: true, isBlankTemplate: true },
  magnetic_anomaly: { name: true, rank: true, initiative: true, typeLabel: true, description: true, isBlankTemplate: true },
  orbital_laser: { name: true, rank: true, initiative: true, typeLabel: true, description: true, isBlankTemplate: true },
  gravity_pulse: { name: true, rank: true, initiative: true, typeLabel: true, description: true, isBlankTemplate: true },
  emp_storm: { name: true, rank: true, initiative: true, typeLabel: true, description: true, isBlankTemplate: true },
  spatial_shift: { name: true, rank: true, initiative: true, typeLabel: true, description: true, isBlankTemplate: true },
  quantum_constructor: { name: true, rank: true, initiative: true, typeLabel: true, description: true, isBlankTemplate: true },
  cascade_breach: { name: true, rank: true, initiative: true, typeLabel: true, description: true, isBlankTemplate: true },
  giant_hunter: { name: true, rank: true, initiative: true, typeLabel: true, description: true, isBlankTemplate: true },
  combat_drones: { name: true, rank: true, initiative: true, typeLabel: true, description: true, isBlankTemplate: true },
  sapper_drone: { name: true, rank: true, initiative: true, typeLabel: true, description: true, isBlankTemplate: true },
  stealth_probe: { name: true, rank: true, initiative: true, typeLabel: true, description: true, isBlankTemplate: true },
};

interface CardArtSyncOverlayProps {
  card: CardDefinition;
  muted?: boolean;
  useAltArt?: boolean;
  styleTier?: number;
  displayInitiative?: number;
  currentArmor?: number;
  currentDodge?: number;
  fatigueLevel?: number;
  hideTacticalBadges?: boolean;
  showSecondaryBadges?: boolean;
}

export const CardArtSyncOverlay: React.FC<CardArtSyncOverlayProps> = ({
  card,
  muted = false,
  useAltArt = false,
  styleTier = 0,
  displayInitiative,
  currentArmor,
  currentDodge,
  fatigueLevel = 0,
  hideTacticalBadges = false,
  showSecondaryBadges = true,
}) => {
  const baseMask = ART_SYNC_OVERRIDES[card.id];
  const liveInitiative = displayInitiative ?? card.initiative;
  const needsInitiativeSync =
    styleTier > 0 || liveInitiative !== card.initiative || Boolean(baseMask?.initiative);

  const mask: SyncMask | undefined = useAltArt
    ? {
        name: true,
        rank: true,
        initiative: true,
        typeLabel: true,
        description: true,
        isBlankTemplate: true,
      }
    : baseMask || needsInitiativeSync
    ? {
        ...(baseMask ?? {}),
        initiative: needsInitiativeSync,
      }
    : undefined;

  const canonicalArmor = card.armor ?? 0;
  const displayArmor = currentArmor !== undefined ? currentArmor : canonicalArmor;
  const isArmorTemporarilyStripped =
    canonicalArmor > 0 && displayArmor === 0 && canonicalArmor > 0;
  const isArmorDamaged = canonicalArmor > 0 && displayArmor < canonicalArmor;
  const showArmorBadge = !hideTacticalBadges && (canonicalArmor > 0 || displayArmor > 0);

  const canonicalDodge = card.dodge ?? 0;
  const displayDodge = currentDodge !== undefined ? currentDodge : canonicalDodge;
  const isDodgeStripped = canonicalDodge > 0 && displayDodge <= 0;
  const isDodgeReduced =
    canonicalDodge > 0 && displayDodge > 0 && displayDodge < canonicalDodge;
  const showDodgeBadge =
    !hideTacticalBadges &&
    showSecondaryBadges &&
    (canonicalDodge > 0 || displayDodge > 0);

  const displayFatigue =
    !hideTacticalBadges && showSecondaryBadges && !card.isSingleUse
      ? Math.max(0, fatigueLevel)
      : 0;

  if (!mask && !showArmorBadge && !showDodgeBadge && displayFatigue === 0) {
    return null;
  }

  const isDarkSide = card.side === 'dark_side';
  const isCyber = card.side === 'cyber_aliens';
  const isWideCutout = useAltArt || (CARD_ART_DIMENSIONS[card.id]?.[0] ?? BASE_CARD_W) >= 890;
  const isGoldTier = styleTier >= 4;
  const isUpgradedTier = styleTier > 0;

  const nameLen = card.name.length;
  const nameTextClass =
    nameLen >= 19
      ? 'card-sync-name-text-xl'
      : nameLen >= 16
      ? 'card-sync-name-text-lg'
      : nameLen >= 12
      ? 'card-sync-name-text-md'
      : 'card-sync-name-text';

  const descLen = card.description.length;
  const descTextClass =
    descLen > 155
      ? 'card-sync-desc-text-xxs'
      : descLen > 130
      ? 'card-sync-desc-text-xs'
      : descLen > 92
      ? 'card-sync-desc-text-compact'
      : 'card-sync-desc-text';

  // Calibrated bezel geometry boxes per template family
  const nameBoxClass = useAltArt
    ? 'left-[23.5%] right-[25.5%] top-[5.0%] h-[9.2%] bg-gradient-to-b from-[#111822]/92 via-[#0b1119]/94 to-[#070b11]/95 border border-white/15 shadow-[0_3px_10px_rgba(0,0,0,0.9)]'
    : isCyber
    ? 'left-[25.5%] right-[25.5%] top-[6.0%] h-[7.1%]'
    : mask?.isBlankTemplate
    ? isDarkSide
      ? 'left-[23.8%] right-[26.8%] top-[5.8%] h-[11.0%]'
      : 'left-[23.2%] right-[26.8%] top-[4.5%] h-[10.8%]'
    : isDarkSide
    ? isWideCutout
      ? 'left-[24.8%] right-[26.4%] top-[4.4%] h-[12.0%] bg-gradient-to-b from-[#1e2023] via-[#17181b] to-[#121316] shadow-[0_0_5px_rgba(12,13,15,0.95)]'
      : 'left-[23.2%] right-[25.4%] top-[5.4%] h-[10.8%] bg-gradient-to-b from-[#1e2023] via-[#17181b] to-[#121316] shadow-[0_0_5px_rgba(12,13,15,0.95)]'
    : 'left-[24.2%] right-[25.8%] top-[5.4%] h-[9.2%] bg-gradient-to-b from-[#232629] via-[#1c1e21] to-[#16181a] shadow-[0_0_5px_rgba(16,18,20,0.95)]';

  const rankBoxClass = useAltArt
    ? 'left-[6.8%] top-[4.8%] w-[14.0%] h-[10.4%] bg-[#0c1118]/92 border border-white/25 shadow-[inset_0_2px_6px_rgba(0,0,0,0.95),0_4px_12px_rgba(0,0,0,0.8)]'
    : isCyber
    ? 'left-[7.7%] top-[5.6%] w-[14.4%] h-[10.7%]'
    : mask?.isBlankTemplate
    ? isDarkSide
      ? 'left-[8.4%] top-[7.3%] w-[11.2%] h-[8.3%]'
      : 'left-[8.4%] top-[5.8%] w-[11.2%] h-[8.2%]'
    : `bg-[#110809] border border-[#341a1d]/80 shadow-[inset_0_2px_6px_rgba(0,0,0,0.96)] ${
        isDarkSide
          ? isWideCutout
            ? 'left-[10.0%] top-[7.5%] w-[10.6%] h-[7.6%]'
            : 'left-[10.4%] top-[7.45%] w-[10.4%] h-[7.5%]'
          : isWideCutout
          ? 'left-[9.1%] top-[6.0%] w-[10.4%] h-[7.6%]'
          : 'left-[9.4%] top-[6.1%] w-[10.4%] h-[7.4%]'
      }`;

  const initBoxClass = useAltArt
    ? 'right-[6.8%] top-[5.2%] w-[16.4%] h-[8.8%] bg-[#0c1118]/92 border border-white/25 shadow-[inset_0_2px_6px_rgba(0,0,0,0.95),0_4px_12px_rgba(0,0,0,0.8)]'
    : isCyber
    ? 'right-[8.25%] top-[6.35%] w-[12.5%] h-[9.0%]'
    : mask?.isBlankTemplate
    ? isDarkSide
      ? 'right-[8.8%] top-[7.6%] w-[16.0%] h-[7.0%]'
      : 'right-[8.6%] top-[6.2%] w-[16.0%] h-[7.4%]'
    : `bg-[#0c0708] border border-[#2a1518]/75 shadow-[inset_0_2px_6px_rgba(0,0,0,0.96)] ${
        isDarkSide
          ? card.id === 'great_terror'
            ? 'right-[9.5%] top-[9.4%] w-[16.8%] h-[7.2%]'
            : isWideCutout
            ? 'right-[9.4%] top-[7.8%] w-[14.2%] h-[6.5%]'
            : card.id === 'dark_sapper'
            ? 'right-[10.2%] top-[7.7%] w-[14.6%] h-[6.3%]'
            : 'right-[10.2%] top-[7.7%] w-[13.7%] h-[6.3%]'
          : 'right-[8.6%] top-[6.4%] w-[15.8%] h-[6.3%]'
      }`;

  const typeBarClass = useAltArt
    ? 'left-[22%] right-[22%] bottom-[26.8%] h-[4.8%] bg-[#0c1219]/92 border border-white/15 shadow-[0_2px_8px_rgba(0,0,0,0.9)]'
    : isCyber
    ? 'left-[26.5%] right-[26.5%] bottom-[32.5%] h-[3.6%]'
    : mask?.isBlankTemplate
    ? isDarkSide
      ? 'left-[22%] right-[22%] bottom-[27.6%] h-[4.8%]'
      : 'left-[20%] right-[20%] bottom-[27.2%] h-[4.8%]'
    : isDarkSide
    ? 'left-[22%] right-[22%] bottom-[25.1%] h-[4.8%] bg-gradient-to-b from-[#171119]/96 via-[#140f16]/98 to-[#120e13]/96 shadow-[0_0_6px_rgba(12,9,14,0.95)]'
    : 'left-[22%] right-[22%] bottom-[26.3%] h-[4.8%] bg-gradient-to-b from-[#232527]/96 via-[#1c1d1f]/98 to-[#18191b]/96 shadow-[0_0_6px_rgba(18,19,21,0.95)]';

  const descBoxClass = useAltArt
    ? 'left-[8.2%] right-[8.2%] bottom-[5.4%] h-[19.8%] px-[3.6%] bg-gradient-to-b from-[#0b1017]/94 via-[#080c12]/96 to-[#05080c]/98 border border-white/15 shadow-[inset_0_2px_8px_rgba(0,0,0,0.95)]'
    : isCyber
    ? 'left-[9.5%] right-[9.5%] bottom-[9.8%] h-[18.5%] px-[3.6%]'
    : mask?.isBlankTemplate
    ? isDarkSide
      ? 'left-[9.5%] right-[9.5%] bottom-[5.8%] h-[18.2%] px-[3.8%]'
      : 'left-[9.0%] right-[9.0%] bottom-[5.8%] h-[19.8%] px-[3.6%]'
    : isDarkSide
    ? 'left-[8.9%] right-[8.9%] bottom-[5.1%] h-[17.4%] px-[3.8%] bg-gradient-to-b from-[#0d090b] via-[#090608] to-[#050405] shadow-[inset_0_2px_7px_rgba(0,0,0,0.95)]'
    : 'left-[8.7%] right-[8.7%] bottom-[5.1%] h-[18.7%] px-[3.6%] bg-gradient-to-b from-[#151211] via-[#100d0c] to-[#0b0908] shadow-[inset_0_2px_7px_rgba(0,0,0,0.92)]';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-[5] transition-opacity duration-200 ${
        muted ? 'opacity-65 grayscale-[75%]' : ''
      }`}
    >
      {/* Synced Top-Center Title Banner */}
      {mask?.name && (
        <div
          className={`absolute flex items-center justify-center text-center overflow-hidden rounded-[4px] px-[1.8%] ${nameBoxClass}`}
        >
          <span
            className={`${nameTextClass} font-display font-bold uppercase ${
              isGoldTier
                ? 'text-[#fde68a]'
                : isCyber
                ? 'text-[#d8efe6]'
                : 'text-[#e5d9c6]'
            } [text-shadow:0_1px_2px_rgba(0,0,0,0.98)] tracking-[0.02em]`}
          >
            {card.name}
          </span>
        </div>
      )}

      {/* Synced Top-Left Rank LED Dial (calibrated per faction bezel geometry) */}
      {mask?.rank && (
        <div
          className={`absolute rounded-full flex items-center justify-center font-led font-extrabold tabular-nums ${
            isGoldTier
              ? 'text-[#fde047] [text-shadow:0_0_9px_rgba(250,204,21,0.95)]'
              : isCyber
              ? 'text-[#5ce6b0] [text-shadow:0_0_8px_rgba(92,230,176,0.88)]'
              : 'text-[#ff4b3e] [text-shadow:0_0_7px_rgba(255,58,48,0.85)]'
          } ${rankBoxClass}`}
        >
          <span className={isCyber && !useAltArt ? 'card-sync-rank-text-cyber' : 'card-sync-rank-text'}>
            {card.rank}
          </span>
        </div>
      )}

      {/* Synced Top-Right Initiative LED Window */}
      {mask?.initiative && (
        <div
          className={`absolute rounded-[5px] flex items-center justify-center font-led font-extrabold tabular-nums ${
            isGoldTier
              ? 'text-[#fde047] [text-shadow:0_0_9px_rgba(250,204,21,0.95)] ring-1 ring-[#fbbf24]/85 shadow-[0_0_10px_rgba(245,158,11,0.55)]'
              : styleTier === 3
              ? isDarkSide
                ? 'text-[#fda4af] [text-shadow:0_0_9px_rgba(244,63,94,0.92)] ring-1 ring-[#fb7185]/80 shadow-[0_0_8px_rgba(244,63,94,0.45)]'
                : isCyber
                ? 'text-[#6ee7b7] [text-shadow:0_0_9px_rgba(52,211,153,0.92)] ring-1 ring-[#34d399]/80 shadow-[0_0_8px_rgba(52,211,153,0.45)]'
                : 'text-[#7dd3fc] [text-shadow:0_0_9px_rgba(56,189,248,0.92)] ring-1 ring-[#38bdf8]/80 shadow-[0_0_8px_rgba(56,189,248,0.45)]'
              : isCyber
              ? 'text-[#5ce6b0] [text-shadow:0_0_8px_rgba(92,230,176,0.88)]'
              : isUpgradedTier
              ? 'text-[#f1f5f9] [text-shadow:0_0_8px_rgba(226,232,240,0.85)] ring-1 ring-[#dce8f3]/65'
              : 'text-[#ff4b3e] [text-shadow:0_0_7px_rgba(255,58,48,0.85)]'
          } ${initBoxClass}`}
        >
          <span
            className={
              isCyber && !useAltArt
                ? String(liveInitiative).length >= 3
                  ? 'card-sync-init-text-cyber-3d'
                  : 'card-sync-init-text-cyber'
                : String(liveInitiative).length >= 3
                ? 'card-sync-init-text-3d'
                : 'card-sync-init-text'
            }
          >
            {liveInitiative}
          </span>
        </div>
      )}

      {/* Subtle Stat Labels beneath bezels on Resistance / Dark Side / Alt-Art blank cutouts */}
      {mask?.isBlankTemplate && (!isCyber || useAltArt) && (
        <>
          <div
            className={`absolute font-sans font-semibold uppercase tracking-[0.04em] text-[#b9ab97] [text-shadow:0_1px_2px_rgba(0,0,0,0.95)] text-center ${
              useAltArt
                ? 'left-[7.2%] top-[16.2%] w-[13.2%]'
                : isDarkSide
                ? 'left-[7.4%] top-[18.0%] w-[13.2%]'
                : 'left-[7.4%] top-[16.4%] w-[13.2%]'
            }`}
            style={{ fontSize: '2.9cqw', lineHeight: 1 }}
          >
            РАНГ
          </div>
          <div
            className={`absolute font-sans font-semibold tracking-[0.01em] text-[#b9ab97] [text-shadow:0_1px_2px_rgba(0,0,0,0.95)] text-center ${
              useAltArt
                ? 'right-[4.8%] top-[15.2%] w-[21.0%]'
                : isDarkSide
                ? 'right-[5.6%] top-[17.6%] w-[22.0%]'
                : 'right-[5.6%] top-[16.4%] w-[22.0%]'
            }`}
            style={{ fontSize: '2.8cqw', lineHeight: 1 }}
          >
            Инициатива
          </div>
        </>
      )}

      {/* Unified Armor, Fatigue & Dodge Tactical Badges inside lower artwork frame */}
      {(showArmorBadge || showDodgeBadge || displayFatigue > 0) && (
        <div
          className={`pointer-events-none absolute z-20 flex items-center justify-between gap-1 ${
            isCyber && !useAltArt
              ? 'bottom-[40.0%] left-[10.5%] right-[10.5%]'
              : 'bottom-[32.6%] left-[9.5%] right-[9.5%]'
          }`}
        >
          {showArmorBadge ? (
            <span
              title={`Броня: ${isArmorDamaged ? `${displayArmor}/${canonicalArmor}` : displayArmor}`}
              className={`card-sync-tactical-badge inline-flex items-center rounded-[3px] border font-led font-bold tabular-nums shadow-[0_2px_8px_rgba(0,0,0,0.94)] ${
                displayArmor === 0
                  ? 'bg-[#281012]/94 border-[#d64a42] text-[#fca5a5]'
                  : isArmorDamaged
                  ? 'bg-[#2a1a0d]/94 border-[#e5923e] text-[#fde68a]'
                  : isArmorTemporarilyStripped
                  ? 'bg-[#281012]/94 border-[#d64a42] text-[#fca5a5]'
                  : 'bg-[#111922]/94 border-[#d49a45]/90 text-[#f7dca8]'
              }`}
            >
              {isArmorDamaged ? (
                <ShieldAlert className="shrink-0" />
              ) : (
                <Shield className="shrink-0" />
              )}
              <span>
                {isArmorDamaged ? `${displayArmor}/${canonicalArmor}` : displayArmor}
              </span>
            </span>
          ) : (
            <span />
          )}

          {displayFatigue > 0 && (
            <span className="card-sync-tactical-badge inline-flex items-center rounded-[3px] border border-[#f59e0b]/85 bg-[#291709]/94 text-[#fde68a] font-led font-bold tabular-nums shadow-[0_2px_8px_rgba(0,0,0,0.92)]">
              <Flame className="text-[#fbbf24] shrink-0" />
              <span>Уст×{displayFatigue}</span>
            </span>
          )}

          {showDodgeBadge ? (
            <span
              className={`card-sync-tactical-badge inline-flex items-center rounded-[3px] border font-led font-bold tabular-nums shadow-[0_2px_8px_rgba(0,0,0,0.92)] ${
                isDodgeStripped
                  ? 'bg-[#1c1614]/92 border-[#756861] text-[#b8aca4] line-through'
                  : isDodgeReduced
                  ? 'bg-[#25132b]/94 border-[#f59e0b]/85 text-[#fde68a]'
                  : 'bg-[#1b1229]/92 border-[#9f75e8]/85 text-[#e9d5ff]'
              }`}
            >
              <Wind className="shrink-0" />
              <span>{displayDodge}%</span>
            </span>
          ) : (
            <span />
          )}
        </div>
      )}

      {/* Synced Type Line Bar */}
      {mask?.typeLabel && (
        <div
          className={`absolute rounded-[3px] flex items-center justify-center text-center overflow-hidden ${typeBarClass}`}
        >
          <span
            className={`card-sync-type-text font-sans font-medium ${
              isCyber ? 'text-[#b7dfd2]' : 'text-[#cfc1ae]'
            } [text-shadow:0_1px_2px_rgba(0,0,0,0.95)] tracking-[0.01em]`}
          >
            тип: {CARD_TYPE_NAMES[card.type].toLowerCase()}
          </span>
        </div>
      )}

      {/* Synced Bottom Recessed Description Plate */}
      {mask?.description && (
        <div
          className={`absolute rounded-[3px] py-[1.2%] flex items-center justify-center text-center overflow-hidden ${descBoxClass}`}
        >
          <p
            className={`font-serif ${
              isCyber ? 'text-[#d7ebe3]' : 'text-[#dfd1be]'
            } [text-shadow:0_1px_2px_rgba(0,0,0,0.95)] tracking-[-0.01em] ${descTextClass}`}
          >
            {card.description}
          </p>
        </div>
      )}
    </div>
  );
};
