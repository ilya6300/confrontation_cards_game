import React, { useEffect, useState } from 'react';
import { CardSide } from '../types/game';
import { PETS_CATALOG, getPetById } from '../data/cosmetics';
import { buyOrEquipPet, unequipPet, useEconomy } from '../utils/economy';
import { sound } from '../utils/sound';
import { preloadImageUrls } from '../utils/imagePreloader';
import { PET_ARTWORK_MAP, PetAvatar, PetHoloPodium } from './PetAvatar';
import { GameButton } from './GameButton';
import { CornerRivets } from './TacticalChrome';
import { CreditHoloIcon } from './CurrencyIcons';
import { PawPrint, ShoppingBag, X, Zap } from 'lucide-react';

interface PetSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenShopPets?: (petId: string) => void;
}

const SIDE_LABELS: Record<CardSide, string> = {
  resistance: 'Сопротивление',
  dark_side: 'Тёмная сторона',
  cyber_aliens: 'Киберпришельцы',
};

export const PetSelectorModal: React.FC<PetSelectorModalProps> = ({
  isOpen,
  onClose,
  onOpenShopPets,
}) => {
  const economy = useEconomy();
  const [focusedPetId, setFocusedPetId] = useState<string>(
    economy.equippedPetId ?? PETS_CATALOG[1].id
  );
  const [testBurst, setTestBurst] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    void preloadImageUrls(Object.values(PET_ARTWORK_MAP), 6);
    if (economy.equippedPetId) setFocusedPetId(economy.equippedPetId);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, economy.equippedPetId, onClose]);

  if (!isOpen) return null;

  const focusedPet = getPetById(focusedPetId) ?? PETS_CATALOG[0];
  const isOwned = economy.unlockedPets.includes(focusedPet.id);
  const isEquipped = economy.equippedPetId === focusedPet.id;

  const handleTest = () => {
    setTestBurst(true);
    if (focusedPet.battleEffectKind === 'dark_fireball') {
      sound.playPetFireball();
    } else if (focusedPet.battleEffectKind === 'cyber_flyby') {
      sound.playPetDroneFlyby();
    } else if (focusedPet.battleEffectKind === 'heli_salvo') {
      sound.playPetHeliSalvo();
    } else {
      sound.playPetInteract(focusedPet.side);
    }
    window.setTimeout(() => setTestBurst(false), 1100);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Боевые питомцы"
      onClick={onClose}
      className="fixed inset-0 z-[76] bg-[#04070c]/92 backdrop-blur-md flex items-center justify-center p-0 sm:p-3.5 overflow-hidden"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full h-dvh sm:h-auto sm:max-h-[90dvh] sm:max-w-5xl landscape-sm:h-dvh steel-plate sm:rounded-[6px] border-0 sm:border border-[#3d566d] overflow-hidden flex flex-col"
      >
        <CornerRivets tone="rift" />

        {/* Fixed Header */}
        <header className="shrink-0 px-3 sm:px-5 py-2 landscape-sm:py-1.5 bg-gradient-to-b from-[#1f2d3b] via-[#151f29] to-[#0f161e] border-b border-[#34485c] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <PawPrint className="w-4 h-4 sm:w-5 sm:h-5 text-[#7fd0ea] shrink-0" />
            <h2 className="font-display text-sm sm:text-lg landscape-sm:text-sm font-bold text-[#eef5fb] uppercase tracking-[0.06em] truncate">
              Боевые питомцы
            </h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="h-8 sm:h-9 landscape-sm:h-7 flex items-center gap-1.5 px-2.5 rounded-[4px] bg-[#0b131c] border border-[#304e66] text-[#eef6fc]">
              <CreditHoloIcon className="w-3.5 h-2.5 sm:w-4 sm:h-3 shrink-0" />
              <span className="font-led text-[11px] sm:text-xs font-bold tabular-nums">
                {economy.credits.toLocaleString('ru-RU')}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                sound.playUiClick();
                onClose();
              }}
              aria-label="Закрыть"
              className="w-9 h-9 landscape-sm:w-7 landscape-sm:h-7 rounded-[4px] bg-[#141e29] hover:bg-[#1e2d3d] border border-[#34495e] hover:border-[#78cce8] flex items-center justify-center text-[#d2e2f0] hover:text-white transition-colors cursor-pointer shrink-0 active:scale-95"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Body: Pinned Preview + Scrollable Multi-Row Catalog */}
        <div className="flex-1 min-h-0 overflow-hidden p-2.5 sm:p-4 landscape-sm:p-2 grid grid-cols-1 md:grid-cols-[265px_1fr] lg:grid-cols-[295px_1fr] landscape-sm:grid-cols-[230px_1fr] gap-2.5 sm:gap-3 landscape-sm:gap-2">
          {/* Non-scrolling Hologram Preview Stage */}
          <div className="shrink-0 p-2.5 sm:p-3 landscape-sm:p-2 rounded-[5px] bg-gradient-to-b from-[#0b131d]/95 via-[#080e16]/95 to-[#060a10] border border-[#24374a] flex flex-col items-center justify-between text-center gap-1.5 sm:gap-2">
            <div className="w-full space-y-0.5 shrink-0">
              <div
                className="text-[10px] font-led uppercase tracking-[0.06em] truncate"
                style={{ color: focusedPet.accentHex }}
              >
                {SIDE_LABELS[focusedPet.side]} · {focusedPet.rarity === 'rare' ? 'Редкий' : 'Обычный'}
              </div>
              <h3 className="font-display text-sm sm:text-lg landscape-sm:text-sm font-bold uppercase text-[#eef5fb] leading-tight truncate">
                {focusedPet.name}
              </h3>
            </div>

            <div className="relative flex items-center justify-center shrink-0">
              <PetHoloPodium
                petId={focusedPet.id}
                size="menu"
                isHologram={!isOwned}
                visualState={testBurst ? 'attack' : 'idle'}
                compact
              />
            </div>

            <div className="w-full px-2.5 py-1.5 rounded-[4px] bg-[#0c141d]/90 border border-[#26384a] text-[11px] text-[#dceaf5] leading-tight flex items-center justify-center gap-1.5 shrink-0">
              <Zap className="w-3.5 h-3.5 text-[#f0ba73] shrink-0" />
              <span className="truncate">{focusedPet.battleEffectLabel}</span>
            </div>
          </div>

          {/* Scrollable Catalog (>1 row only) */}
          <div className="min-h-0 overflow-y-auto steel-scrollbar pr-0.5">
            <div className="grid grid-cols-2 gap-2 landscape-sm:gap-1.5">
              {PETS_CATALOG.map((pet) => {
                const owned = economy.unlockedPets.includes(pet.id);
                const equipped = economy.equippedPetId === pet.id;
                const active = focusedPet.id === pet.id;
                return (
                  <button
                    key={pet.id}
                    type="button"
                    onClick={() => {
                      sound.playUiClick();
                      setFocusedPetId(pet.id);
                    }}
                    className={`p-2 sm:p-2.5 landscape-sm:p-1.5 rounded-[5px] border text-left flex items-center gap-2 transition-all cursor-pointer min-w-0 ${
                      active
                        ? 'bg-[#152938] border-[#7fd0ea] shadow-[0_0_12px_rgba(127,208,234,0.2)]'
                        : 'bg-[#0c131b] border-[#253545] hover:border-[#49637a]'
                    }`}
                  >
                    <div className="shrink-0 flex items-center justify-center">
                      <PetAvatar
                        petId={pet.id}
                        size="sm"
                        isHologram={!owned}
                        className="w-11 h-11 sm:w-12 sm:h-12 landscape-sm:w-10 landscape-sm:h-10"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div
                        className="text-[9px] sm:text-[10px] font-led uppercase leading-tight truncate"
                        style={{ color: pet.accentHex }}
                      >
                        {pet.rarity === 'rare' ? 'Редкий' : 'Обыч.'}
                      </div>
                      <div className="font-display text-xs sm:text-sm landscape-sm:text-xs font-bold text-[#eef5fb] leading-tight truncate">
                        {pet.name}
                      </div>
                      <div
                        className={`text-[10px] sm:text-[11px] font-led mt-0.5 tabular-nums ${
                          equipped
                            ? 'text-[#6ee7b7]'
                            : owned
                            ? 'text-[#84d2ea]'
                            : 'text-[#f0ba73]'
                        }`}
                      >
                        {equipped ? 'Выбран' : owned ? 'Открыт' : `${pet.price} кр.`}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Fixed Thumb-Zone Action Footer */}
        <footer className="shrink-0 px-3 sm:px-5 py-2.5 landscape-sm:py-1.5 bg-[#0b1118] border-t border-[#2a3a4a] flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 shrink-0">
            <GameButton
              variant="secondary"
              size="sm"
              onClick={handleTest}
              title="Проверить эффект"
            >
              <Zap className="w-3.5 h-3.5 text-[#7fd0ea]" />
              <span>Тест</span>
            </GameButton>

            {!isOwned && onOpenShopPets && (
              <GameButton
                variant="secondary"
                size="sm"
                onClick={() => {
                  sound.playUiClick();
                  onOpenShopPets(focusedPet.id);
                }}
                title="Открыть в арсенале"
              >
                <ShoppingBag className="w-3.5 h-3.5 text-[#7fd0ea]" />
                <span className="hidden sm:inline">Арсенал</span>
              </GameButton>
            )}
          </div>

          <div className="flex-1 sm:flex-initial sm:min-w-[210px]">
            {isEquipped ? (
              <GameButton
                variant="crimson"
                size="sm"
                fullWidth
                onClick={() => {
                  sound.playUiClick();
                  unequipPet();
                }}
              >
                <span>Снять</span>
              </GameButton>
            ) : isOwned ? (
              <GameButton
                variant="emerald"
                size="sm"
                fullWidth
                withOrnaments
                onClick={() => {
                  sound.playSelect();
                  buyOrEquipPet(focusedPet.id);
                }}
              >
                <span>Выбрать в бой</span>
              </GameButton>
            ) : (
              <GameButton
                variant="primary"
                size="sm"
                fullWidth
                withOrnaments
                disabled={economy.credits < focusedPet.price}
                onClick={() => {
                  sound.playSelect();
                  buyOrEquipPet(focusedPet.id);
                }}
              >
                <CreditHoloIcon className="w-4 h-3" />
                <span>Купить · {focusedPet.price}</span>
              </GameButton>
            )}
          </div>
        </footer>
      </div>
    </div>
  );
};
