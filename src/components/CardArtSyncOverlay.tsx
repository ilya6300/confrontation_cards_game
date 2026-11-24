import React from 'react';
import { CardDefinition } from '../types/game';
import { CARD_TYPE_NAMES } from '../data/cards';

interface SyncMask {
  rank?: boolean;
  initiative?: boolean;
  typeLabel?: boolean;
  description?: boolean;
}

/**
 * Cards whose baked PNG/JPG artwork differs from live ALL_CARDS stats, type bar, or descriptions.
 * Keeps card faces visually synchronized with live balance & rule changes.
 */
const ART_SYNC_OVERRIDES: Record<string, SyncMask> = {
  army: { description: true },
  battle_church: { rank: true, description: true },
  war_robots: { rank: true, typeLabel: true, description: true },
  engineer: { rank: true },
  evacuation: { description: true },
  policeman: { rank: true, description: true },
  priest: { description: true },
  sniper: { rank: true },
  scientist: { description: true },
  artillery: { description: true },
  jet_aviation: { description: true },
  cold_calculation: { description: true },
  prayer: { description: true },
  medic: { rank: true, description: true },
  reserves: { description: true },
  abnormal_lightning: { description: true },
  vampire: { description: true },
  demon: { description: true },
  zombie: { description: true },
  necromancer: { initiative: true, description: true },
  ghost: { rank: true, typeLabel: true, description: true },
  hidden_virus: { description: true },
  natural_disaster: { description: true },
  dark_sapper: { initiative: true, description: true },
  ball_lightning: { description: true },
  stone_golem: { description: true },
  imp: { description: true },
  evil_spirit: { rank: true, typeLabel: true, description: true },
};

interface CardArtSyncOverlayProps {
  card: CardDefinition;
  muted?: boolean;
}

export const CardArtSyncOverlay: React.FC<CardArtSyncOverlayProps> = ({
  card,
  muted = false,
}) => {
  const mask = ART_SYNC_OVERRIDES[card.id];
  if (!mask) return null;

  const isDarkSide = card.side === 'dark_side';
  const isCompactDesc = card.description.length > 92;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-[5] transition-opacity duration-200 ${
        muted ? 'opacity-65 grayscale-[75%]' : ''
      }`}
    >
      {/* Synced Top-Left Rank LED Dial */}
      {mask.rank && (
        <div
          className={`absolute left-[9.2%] w-[10.8%] h-[7.7%] rounded-full bg-[#110809] border border-[#341a1d]/80 shadow-[inset_0_2px_6px_rgba(0,0,0,0.96)] flex items-center justify-center font-led font-extrabold text-[#ff4b3e] [text-shadow:0_0_7px_rgba(255,58,48,0.85)] tabular-nums ${
            isDarkSide ? 'top-[5.9%]' : 'top-[6.1%]'
          }`}
        >
          <span className="card-sync-rank-text">{card.rank}</span>
        </div>
      )}

      {/* Synced Top-Right Initiative LED Window */}
      {mask.initiative && (
        <div
          className={`absolute right-[9.5%] w-[14.8%] h-[6.5%] rounded-[4px] bg-[#100809] border border-[#341a1d]/80 shadow-[inset_0_2px_6px_rgba(0,0,0,0.96)] flex items-center justify-center font-led font-extrabold text-[#ff4b3e] [text-shadow:0_0_7px_rgba(255,58,48,0.85)] tabular-nums ${
            isDarkSide ? 'top-[6.4%]' : 'top-[6.6%]'
          }`}
        >
          <span className="card-sync-init-text">{card.initiative}</span>
        </div>
      )}

      {/* Synced Type Line Bar (replaces legacy 'тип: техника' / 'тип: бесплотное' on original art) */}
      {mask.typeLabel && (
        <div
          className={`absolute left-[22%] right-[22%] h-[4.5%] rounded-[3px] flex items-center justify-center text-center overflow-hidden ${
            isDarkSide
              ? 'bottom-[25.1%] bg-gradient-to-b from-[#171119]/96 via-[#140f16]/98 to-[#120e13]/96 shadow-[0_0_6px_rgba(12,9,14,0.95)]'
              : 'bottom-[25.3%] bg-gradient-to-b from-[#232527]/96 via-[#1c1d1f]/98 to-[#18191b]/96 shadow-[0_0_6px_rgba(18,19,21,0.95)]'
          }`}
        >
          <span className="card-sync-type-text font-sans font-medium text-[#cfc1ae] [text-shadow:0_1px_2px_rgba(0,0,0,0.95)] tracking-[0.01em]">
            тип: {CARD_TYPE_NAMES[card.type].toLowerCase()}
          </span>
        </div>
      )}

      {/* Synced Bottom Recessed Description Plate */}
      {mask.description && (
        <div
          className={`absolute left-[10.5%] right-[10.5%] rounded-[3px] bg-gradient-to-b from-[#14100f] via-[#100c0b] to-[#0c0908] px-[2.4%] py-[0.8%] flex items-center justify-center text-center overflow-hidden ${
            isDarkSide ? 'bottom-[6.5%] h-[15.4%]' : 'bottom-[6.4%] h-[16.3%]'
          }`}
        >
          <p
            className={`font-serif text-[#dfd1be] [text-shadow:0_1px_2px_rgba(0,0,0,0.95)] tracking-[-0.01em] ${
              isCompactDesc ? 'card-sync-desc-text-compact' : 'card-sync-desc-text'
            }`}
          >
            {card.description}
          </p>
        </div>
      )}
    </div>
  );
};
