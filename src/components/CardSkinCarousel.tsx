import React, { useMemo, useRef } from 'react';
import { CardDefinition } from '../types/game';
import { CardSkinOption, getCardSkins } from '../data/cosmetics';
import {
  buyCardSkin,
  equipCardSkin,
  getCardStyleState,
  getCardUpgradedInitiative,
  useEconomy,
} from '../utils/economy';
import { CardArtSyncOverlay, getCardFrameStyle } from './CardArtSyncOverlay';
import { AmethystIcon } from './CurrencyIcons';
import { GameButton } from './GameButton';
import { sound } from '../utils/sound';
import { Check, ChevronLeft, ChevronRight, Lock, Sparkles } from 'lucide-react';

interface CardSkinCarouselProps {
  card: CardDefinition;
  focusedSkinId: string;
  onSelectSkin: (skinId: string) => void;
  onInspectSkin?: (skinId: string) => void;
  compact?: boolean;
  hideSkinTitle?: boolean;
  fillHeight?: boolean;
  footerRightSlot?: React.ReactNode;
}

export const CardSkinCarousel: React.FC<CardSkinCarouselProps> = ({
  card,
  focusedSkinId,
  onSelectSkin,
  onInspectSkin,
  compact = false,
  hideSkinTitle = false,
  fillHeight = false,
  footerRightSlot,
}) => {
  const economy = useEconomy();
  const skins = useMemo(
    () => getCardSkins(card.id, card.side),
    [card.id, card.side]
  );
  const styleState = getCardStyleState(economy, card.id);
  const liveInitiative = getCardUpgradedInitiative(economy, card);
  const dragStartXRef = useRef<number | null>(null);

  const focusedIdxRaw = skins.findIndex((s) => s.id === focusedSkinId);
  const activeIdx = focusedIdxRaw >= 0 ? focusedIdxRaw : 0;
  const focusedSkin: CardSkinOption = skins[activeIdx];

  const isSkinUnlocked = (skin: CardSkinOption): boolean =>
    skin.amethystPrice === 0 || styleState.unlockedSkinIds.includes(skin.id);

  const unlockedCount = skins.filter(isSkinUnlocked).length;
  const focusedUnlocked = isSkinUnlocked(focusedSkin);
  const focusedEquipped = styleState.equippedSkinId === focusedSkin.id;
  const canAffordFocused = economy.amethysts >= focusedSkin.amethystPrice;
  const missingAmethysts = Math.max(
    0,
    focusedSkin.amethystPrice - economy.amethysts
  );
  const hasMultipleSkins = skins.length > 1;

  const rotateCarousel = (dir: -1 | 1) => {
    if (!hasMultipleSkins) return;
    const nextIdx = (activeIdx + dir + skins.length) % skins.length;
    sound.playUiClick();
    onSelectSkin(skins[nextIdx].id);
  };

  const handleAction = () => {
    if (focusedEquipped) return;
    if (focusedUnlocked) {
      sound.playUiClick();
      equipCardSkin(card.id, focusedSkin.id);
      return;
    }
    const res = buyCardSkin(card.id, focusedSkin.id);
    if (res.ok) {
      sound.playChestOpen();
      onSelectSkin(focusedSkin.id);
    }
  };

  // Compute 3D circular orbital placement: active skin sits centered in front, others arc around behind it
  const getOrbitalTransform = (idx: number) => {
    const count = skins.length;
    if (count <= 1) {
      return {
        x: 0,
        y: 0,
        scale: 1,
        rotateY: 0,
        zIndex: 30,
        opacity: 1,
        brightness: 1,
        isFront: true,
      };
    }

    if (idx === activeIdx) {
      return {
        x: 0,
        y: compact ? 8 : 12,
        scale: 1,
        rotateY: 0,
        zIndex: 35,
        opacity: 1,
        brightness: 1,
        isFront: true,
      };
    }

    if (count === 2) {
      const dir = idx > activeIdx ? 1 : -1;
      return {
        x: dir * (compact ? 64 : 88),
        y: compact ? -10 : -14,
        scale: 0.72,
        rotateY: -dir * 22,
        zIndex: 15,
        opacity: 0.78,
        brightness: 0.74,
        isFront: false,
      };
    }

    let offset = idx - activeIdx;
    while (offset > count / 2) offset -= count;
    while (offset <= -count / 2) offset += count;

    const theta =
      (offset / count) * Math.PI * 2 +
      (Math.abs(offset) === count / 2 ? 0.24 : 0);
    const rx = compact ? 84 : 114;
    const ry = compact ? 13 : 18;
    const x = Math.sin(theta) * rx;
    const depth = (Math.cos(theta) + 1) / 2;
    const y = (depth - 0.5) * 2 * ry;
    const scale = 0.58 + depth * 0.42;
    const rotateY = -Math.sin(theta) * 24;

    return {
      x,
      y,
      scale,
      rotateY,
      zIndex: Math.round(10 + depth * 22),
      opacity: 0.55 + depth * 0.45,
      brightness: 0.64 + depth * 0.36,
      isFront: false,
    };
  };

  return (
    <div
      className={`w-full rounded-[6px] steel-recessed border border-[#2a3c4e] flex flex-col ${
        fillHeight ? 'flex-1 min-h-0' : ''
      } ${compact ? 'p-2 gap-1.5' : 'p-2 sm:p-2.5 gap-1.5'}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <Sparkles className="w-3.5 h-3.5 text-[#7fd0ea] shrink-0" />
          <span className="font-display text-[11px] sm:text-xs font-bold uppercase tracking-[0.06em] text-[#e5eff8] truncate">
            Облики
          </span>
          <span className="font-led text-[10px] text-[#8cb4cf] tabular-nums shrink-0">
            {unlockedCount}/{skins.length}
          </span>
        </div>

        {hasMultipleSkins && (
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => rotateCarousel(-1)}
              aria-label="Предыдущий скин"
              className="w-7 h-7 rounded-[4px] bg-[#101923] hover:bg-[#192938] border border-[#2d4154] hover:border-[#78cce8] flex items-center justify-center text-[#cfe3f5] cursor-pointer active:scale-95 transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => rotateCarousel(1)}
              aria-label="Следующий скин"
              className="w-7 h-7 rounded-[4px] bg-[#101923] hover:bg-[#192938] border border-[#2d4154] hover:border-[#78cce8] flex items-center justify-center text-[#cfe3f5] cursor-pointer active:scale-95 transition-colors"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* 3D Circular Carousel Stage */}
      <div
        onPointerDown={(e) => {
          dragStartXRef.current = e.clientX;
        }}
        onPointerUp={(e) => {
          if (dragStartXRef.current === null) return;
          const dx = e.clientX - dragStartXRef.current;
          dragStartXRef.current = null;
          if (Math.abs(dx) >= 28) {
            rotateCarousel(dx < 0 ? 1 : -1);
          }
        }}
        onPointerCancel={() => {
          dragStartXRef.current = null;
        }}
        style={{ perspective: '920px' }}
        className={`relative w-full overflow-hidden select-none touch-pan-y flex items-center justify-center ${
          fillHeight
            ? 'flex-1 min-h-[128px]'
            : compact
            ? 'h-[144px]'
            : 'h-[178px] sm:h-[206px]'
        }`}
      >
        {/* Circular Orbital Ring Backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-4 bottom-2 h-[54%] rounded-[100%] border border-[#4a7b9d]/30 bg-[radial-gradient(ellipse_at_center,rgba(56,189,248,0.12)_0%,rgba(10,18,26,0.0)_72%)] shadow-[inset_0_0_24px_rgba(56,189,248,0.08)]"
        />

        {/* Circular Cards */}
        {skins.map((skin, idx) => {
          const pos = getOrbitalTransform(idx);
          const unlocked = isSkinUnlocked(skin);
          const equipped = styleState.equippedSkinId === skin.id;
          const useAlt = Boolean(skin.usesBlankAltFrame);
          const thumbSrc = skin.image ?? card.image;

          return (
            <button
              key={skin.id}
              type="button"
              onClick={() => {
                if (!pos.isFront) {
                  sound.playUiClick();
                  onSelectSkin(skin.id);
                } else if (onInspectSkin) {
                  sound.playSelect();
                  onInspectSkin(skin.id);
                }
              }}
              style={{
                zIndex: pos.zIndex,
                opacity: pos.opacity,
                filter: `brightness(${pos.brightness})`,
                transform: `translate3d(${pos.x}px, ${pos.y}px, 0px) scale(${pos.scale}) rotateY(${pos.rotateY}deg)`,
                transition:
                  'transform 340ms cubic-bezier(0.22, 1, 0.36, 1), opacity 260ms ease, filter 260ms ease',
              }}
              aria-label={`${skin.rarityLabel}: ${skin.title}`}
              className={`absolute flex flex-col items-center justify-center cursor-pointer focus-visible:outline-none ${
                compact
                  ? 'w-[74px]'
                  : fillHeight
                  ? 'w-[84px] sm:w-[98px] landscape-sm:w-[76px]'
                  : 'w-[92px] sm:w-[106px]'
              } aspect-[811/1142]`}
            >
              <div
                className={`relative w-full h-full flex items-center justify-center rounded-[7.5%/5.3%] transition-shadow duration-200 ${
                  pos.isFront
                    ? equipped
                      ? 'ring-2 ring-[#34d399] shadow-[0_14px_30px_rgba(0,0,0,0.92),0_0_18px_rgba(52,211,153,0.35)]'
                      : 'ring-2 ring-[#7fd0ea] shadow-[0_14px_30px_rgba(0,0,0,0.92),0_0_18px_rgba(127,208,234,0.32)]'
                    : 'ring-1 ring-white/20 shadow-[0_8px_18px_rgba(0,0,0,0.8)]'
                }`}
              >
                <div
                  style={getCardFrameStyle(card.id, useAlt)}
                  className="card-art-container relative shrink-0"
                >
                  <img
                    src={thumbSrc}
                    alt={skin.title}
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className={`w-full h-full object-fill block select-none pointer-events-none rounded-[7.5%/5.3%] ${
                      !unlocked && !pos.isFront ? 'saturate-[0.85]' : ''
                    }`}
                  />
                  <CardArtSyncOverlay
                    card={card}
                    useAltArt={useAlt}
                    styleTier={styleState.tier}
                    displayInitiative={liveInitiative}
                  />
                </div>

                {/* Top-Right Status Marker */}
                {equipped ? (
                  <span className="absolute -top-1.5 -right-1.5 z-20 w-5 h-5 rounded-full bg-[#0b2e21] border border-[#34d399] text-[#a7f3d0] flex items-center justify-center shadow-md">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                ) : !unlocked ? (
                  <span className="absolute -top-1.5 -right-1.5 z-20 px-1 py-0.5 rounded-[3px] bg-[#160f24]/95 border border-[#7c4dff] text-[#eedcff] flex items-center gap-0.5 text-[9px] font-led font-bold tabular-nums shadow-md">
                    <AmethystIcon className="w-2.5 h-2.5" />
                    <span>{skin.amethystPrice}</span>
                  </span>
                ) : null}
              </div>
            </button>
          );
        })}

        {/* Dot Indicators on Circular Floor */}
        {hasMultipleSkins && (
          <div className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1.5">
            {skins.map((s, idx) => (
              <span
                key={s.id}
                className={`h-1.5 rounded-full transition-all duration-200 ${
                  idx === activeIdx
                    ? 'w-4 bg-[#7fd0ea]'
                    : 'w-1.5 bg-[#465f75]'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Single-Row Bottom Action Bar */}
      <div className="pt-1.5 border-t border-[#223344] flex items-center justify-between gap-2 shrink-0">
        {!hideSkinTitle ? (
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 min-w-0 text-xs">
              <span className="font-led text-[10px] font-bold uppercase text-[#8db6d4] shrink-0">
                {focusedSkin.rarityLabel}
              </span>
              <span className="text-[#4b6378]" aria-hidden="true">
                ·
              </span>
              <span className="font-display font-bold text-[#f2f7fc] truncate">
                {focusedSkin.title}
              </span>
            </div>
            {!focusedUnlocked && !canAffordFocused && (
              <div className="text-[10px] font-led text-[#fda4af] tabular-nums">
                Не хватает {missingAmethysts} аметист.
              </div>
            )}
          </div>
        ) : !focusedUnlocked && !canAffordFocused ? (
          <div className="text-[10px] font-led text-[#fda4af] tabular-nums truncate">
            −{missingAmethysts} амет.
          </div>
        ) : (
          <div />
        )}

        <div className="flex items-center justify-end gap-1.5 sm:gap-2 shrink-0">
          {focusedEquipped ? (
            <GameButton
              variant="emerald"
              size="xs"
              disabled
              className="shrink-0 opacity-95"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Экипирован</span>
            </GameButton>
          ) : focusedUnlocked ? (
            <GameButton
              variant="primary"
              size="xs"
              withOrnaments
              onClick={handleAction}
              className="shrink-0"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Выбрать</span>
            </GameButton>
          ) : (
            <GameButton
              variant={canAffordFocused ? 'primary' : 'secondary'}
              size="xs"
              withOrnaments={canAffordFocused}
              disabled={!canAffordFocused}
              onClick={handleAction}
              className="shrink-0"
            >
              <AmethystIcon className="w-3.5 h-3.5" />
              <span className="tabular-nums">
                Купить · {focusedSkin.amethystPrice}
              </span>
            </GameButton>
          )}
          {footerRightSlot}
        </div>
      </div>
    </div>
  );
};
