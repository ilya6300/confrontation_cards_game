import React, { useEffect, useMemo, useState } from 'react';
import { CardSide } from '../types/game';
import { ALL_CARDS, getCardById, getCardInitiativeForTier } from '../data/cards';
import {
  AMETHYST_PACKS,
  ARENA_SKINS,
  CARD_BACK_SKINS,
  CARD_LEVEL_UPGRADE_CREDITS,
  CARD_STYLE_TIERS,
  CHEST_SKIP_AMETHYST_COST,
  CardLevel,
  CardStyleTier,
  FACTION_CHEST_AMETHYST_COST,
  PETS_CATALOG,
  cardLevelToStyleTier,
  getCardSkins,
} from '../data/cosmetics';
import {
  CHEST_DROP_CHANCE_PCT,
  ChestOpenResult,
  buyDailyShowcaseOffer,
  buyOrEquipArena,
  buyOrEquipCardBack,
  buyOrEquipPet,
  buyProfileFrame,
  formatChestCountdown,
  formatTimeUntilDailyReset,
  getCardStyleState,
  getCardUpgradeCheck,
  getChestCardPool,
  getDailyShowcaseOffers,
  getRequiredCopiesForNextLevel,
  getTotalUpgradeableCardsCount,
  getUnlockSourceLabel,
  isCardUnlocked,
  openFactionSupplyChest,
  openSupplyChest,
  purchaseAmethystPack,
  upgradeCardStyleTier,
  useEconomy,
} from '../utils/economy';
import { PROFILE_FRAMES, ProfileFrameId, UserProfile } from '../utils/profile';
import {
  getAuthToken,
  openFactionChestOnServer,
  openSupplyChestOnServer,
} from '../utils/apiClient';
import { CardView } from './CardView';
import { CardInspectModal, CardInspectModalState } from './CardInspectModal';
import { CardSkinCarousel } from './CardSkinCarousel';
import { GameButton } from './GameButton';
import { CornerRivets } from './TacticalChrome';
import { HoloPodium3D } from './HoloPodium3D';
import { PetAvatar, PetHoloPodium } from './PetAvatar';
import { ProfileFrameAvatar } from './ProfileFrameAvatar';
import { AmethystIcon, CreditHoloIcon } from './CurrencyIcons';
import { sound } from '../utils/sound';
import dailyChestCutoutImg from '../assets/images/daily_chest_cutout.png';
import earthChestIconImg from '../assets/images/chest_faction_earth_1797110303809.jpg';
import darkChestIconImg from '../assets/images/chest_faction_dark_1797110303689.jpg';
import cyberChestIconImg from '../assets/images/chest_faction_cyber_1797110304789.jpg';
import {
  ArrowUp,
  Check,
  ChevronLeft,
  Clock,
  Cpu,
  Eye,
  Gift,
  List,
  Lock,
  Map as MapIcon,
  Palette,
  PawPrint,
  Percent,
  Shield,
  Skull,
  UserCheck,
  X,
  Zap,
  ZoomIn,
} from 'lucide-react';

export type ShopTabId =
  | 'chest'
  | 'showcase'
  | 'amethyst'
  | 'cards'
  | 'decks'
  | 'pets'
  | 'arenas'
  | 'frames';

type TopSectionId = 'supply' | 'cards' | 'cosmetics' | 'pets';
type CosmeticSubTabId = 'decks' | 'frames' | 'arenas';

interface SupplyShopModalProps {
  isOpen: boolean;
  initialTab?: ShopTabId;
  initialPetId?: string | null;
  profile: UserProfile;
  onUpdateProfileFrame?: (frameId: ProfileFrameId) => void;
  onClose: () => void;
}

const SIDE_LABELS: Record<CardSide, string> = {
  resistance: 'Сопротивление',
  dark_side: 'Тёмная сторона',
  cyber_aliens: 'Киберпришельцы',
};

const LEVEL_PREVIEW_LIST: {
  level: CardLevel;
  label: string;
  tier: CardStyleTier;
}[] = [
  { level: 1, label: 'Ур. 1', tier: 0 },
  { level: 2, label: 'Ур. 2', tier: 2 },
  { level: 3, label: 'Ур. 3', tier: 3 },
  { level: 4, label: 'Ур. 4', tier: 4 },
];

function resolveInitialSection(tab: ShopTabId): {
  section: TopSectionId;
  cosmeticSub: CosmeticSubTabId;
  openAmethyst: boolean;
} {
  if (tab === 'cards') {
    return { section: 'cards', cosmeticSub: 'decks', openAmethyst: false };
  }
  if (tab === 'decks' || tab === 'frames' || tab === 'arenas') {
    return { section: 'cosmetics', cosmeticSub: tab, openAmethyst: false };
  }
  if (tab === 'pets') {
    return { section: 'pets', cosmeticSub: 'decks', openAmethyst: false };
  }
  if (tab === 'amethyst') {
    return { section: 'supply', cosmeticSub: 'decks', openAmethyst: true };
  }
  return { section: 'supply', cosmeticSub: 'decks', openAmethyst: false };
}

export const SupplyShopModal: React.FC<SupplyShopModalProps> = ({
  isOpen,
  initialTab = 'chest',
  initialPetId = null,
  profile,
  onUpdateProfileFrame,
  onClose,
}) => {
  const economy = useEconomy();
  const initialMapped = resolveInitialSection(initialTab);
  const [activeSection, setActiveSection] = useState<TopSectionId>(
    initialMapped.section
  );
  const [cosmeticSubTab, setCosmeticSubTab] = useState<CosmeticSubTabId>(
    initialMapped.cosmeticSub
  );
  const [showAmethystModal, setShowAmethystModal] = useState<boolean>(
    initialMapped.openAmethyst
  );
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Chest reveal & odds modal state
  const [chestSubTab, setChestSubTab] = useState<'standard' | 'factions'>(
    'standard'
  );
  const [isOpeningChest, setIsOpeningChest] = useState(false);
  const [chestReward, setChestReward] = useState<ChestOpenResult | null>(null);
  const [showOddsModal, setShowOddsModal] = useState(false);
  const [oddsSideFilter, setOddsSideFilter] = useState<'all' | CardSide>('all');
  const [showcaseNotice, setShowcaseNotice] = useState<string | null>(null);
  const [inspectedCard, setInspectedCard] =
    useState<CardInspectModalState | null>(null);

  // Amethyst purchase feedback
  const [amethystNotice, setAmethystNotice] = useState<string | null>(null);

  // Cards Upgrade & Skin preview state
  const [cardFilterSide, setCardFilterSide] = useState<'all' | CardSide>('all');
  const [selectedCardId, setSelectedCardId] = useState<string>('tank');
  const [previewLevel, setPreviewLevel] = useState<CardLevel | null>(null);
  const [previewSkinId, setPreviewSkinId] = useState<string | null>(null);

  // Card Backs preview state
  const [backFilterSide, setBackFilterSide] = useState<'all' | CardSide>('all');
  const [flipPreviewBack, setFlipPreviewBack] = useState<boolean>(true);
  const [previewBackId, setPreviewBackId] = useState<string>(
    CARD_BACK_SKINS[1].id
  );

  // Frames preview state
  const [selectedFrameId, setSelectedFrameId] = useState<ProfileFrameId>(
    profile.frameId
  );

  // Arenas preview state
  const [previewArenaId, setPreviewArenaId] = useState<string>(
    economy.equippedArenaId
  );

  // Pets filter & preview state
  const [petFilterSide, setPetFilterSide] = useState<'all' | CardSide>('all');
  const [selectedPetId, setSelectedPetId] = useState<string>(
    initialPetId || PETS_CATALOG[1].id
  );
  const [petTestPlaying, setPetTestPlaying] = useState<boolean>(false);

  const chestPool = useMemo(() => getChestCardPool(), []);

  useEffect(() => {
    if (!isOpen) return;
    const mapped = resolveInitialSection(initialTab);
    setActiveSection(mapped.section);
    setCosmeticSubTab(mapped.cosmeticSub);
    setShowAmethystModal(mapped.openAmethyst);
    if (initialPetId) setSelectedPetId(initialPetId);
    setSelectedFrameId(profile.frameId);
    setPreviewArenaId(economy.equippedArenaId);
    setChestSubTab('standard');
    setChestReward(null);
    setShowOddsModal(false);
    setPreviewLevel(null);
    setPreviewSkinId(null);
    setAmethystNotice(null);
    setShowcaseNotice(null);
    setInspectedCard(null);
  }, [isOpen, initialTab, initialPetId, profile.frameId, economy.equippedArenaId]);

  useEffect(() => {
    if (!isOpen) return;
    const interval = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(interval);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (inspectedCard) {
          return;
        } else if (showAmethystModal) {
          setShowAmethystModal(false);
        } else if (showOddsModal) {
          setShowOddsModal(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, inspectedCard, showOddsModal, showAmethystModal, onClose]);

  const filteredCards = useMemo(() => {
    const base =
      cardFilterSide === 'all'
        ? ALL_CARDS.filter((c) => !c.isHiddenSpell)
        : ALL_CARDS.filter((c) => c.side === cardFilterSide && !c.isHiddenSpell);
    return [...base].sort((a, b) => {
      const aCanUp = getCardUpgradeCheck(economy, a.id).canUpgrade ? 1 : 0;
      const bCanUp = getCardUpgradeCheck(economy, b.id).canUpgrade ? 1 : 0;
      if (aCanUp !== bCanUp) return bCanUp - aCanUp;
      const aUnlocked = isCardUnlocked(economy, a.id) ? 1 : 0;
      const bUnlocked = isCardUnlocked(economy, b.id) ? 1 : 0;
      if (aUnlocked !== bUnlocked) return bUnlocked - aUnlocked;
      return 0;
    });
  }, [cardFilterSide, economy]);

  const filteredOddsCards = useMemo(() => {
    if (oddsSideFilter === 'all') return chestPool;
    return chestPool.filter((c) => c.side === oddsSideFilter);
  }, [chestPool, oddsSideFilter]);

  const filteredCardBacks = useMemo(() => {
    if (backFilterSide === 'all') return CARD_BACK_SKINS;
    return CARD_BACK_SKINS.filter((s) => s.side === backFilterSide);
  }, [backFilterSide]);

  const filteredPets = useMemo(() => {
    if (petFilterSide === 'all') return PETS_CATALOG;
    return PETS_CATALOG.filter((p) => p.side === petFilterSide);
  }, [petFilterSide]);

  if (!isOpen) return null;

  const chestRemainingMs = Math.max(0, economy.chestNextAvailableAt - nowMs);
  const isChestReady = chestRemainingMs <= 0;
  const totalUpgradeableCount = getTotalUpgradeableCardsCount(economy);

  const selectedCard = getCardById(selectedCardId) ?? ALL_CARDS[0];
  const selectedCardUnlocked = isCardUnlocked(economy, selectedCard.id);
  const selectedCardState = getCardStyleState(economy, selectedCard.id);
  const selectedCardSkins = getCardSkins(selectedCard.id, selectedCard.side);
  const effectivePreviewLevel: CardLevel =
    previewLevel !== null ? previewLevel : selectedCardState.level;
  const effectivePreviewTier: CardStyleTier = cardLevelToStyleTier(
    effectivePreviewLevel
  );
  const effectivePreviewSkinId =
    previewSkinId ?? selectedCardState.equippedSkinId;

  const selectedUpgradeCheck = getCardUpgradeCheck(economy, selectedCard.id);
  const requiredCopiesForNext = selectedUpgradeCheck.requiredCopies;
  const requiredCreditsForNext = selectedUpgradeCheck.requiredCredits;
  const canUpgradeSelected = selectedUpgradeCheck.canUpgrade;
  const previewInit = getCardInitiativeForTier(
    selectedCard,
    effectivePreviewTier
  );
  const currentInit = getCardInitiativeForTier(
    selectedCard,
    selectedCardState.tier
  );
  const nextInit =
    selectedCardState.level < 4
      ? getCardInitiativeForTier(
          selectedCard,
          cardLevelToStyleTier((selectedCardState.level + 1) as CardLevel)
        )
      : currentInit;
  const previewInitBonus = previewInit - selectedCard.initiative;
  const unlockHint = getUnlockSourceLabel(selectedCard.id);

  const selectedBackSkin =
    CARD_BACK_SKINS.find((b) => b.id === previewBackId) ?? CARD_BACK_SKINS[0];
  const isBackUnlocked = economy.unlockedCardBacks.includes(selectedBackSkin.id);
  const isBackEquipped =
    economy.equippedCardBacksBySide[selectedBackSkin.side] ===
    selectedBackSkin.id;
  const sampleFactionCard =
    ALL_CARDS.find((c) => c.side === selectedBackSkin.side) ?? ALL_CARDS[0];

  const selectedFrame =
    PROFILE_FRAMES.find((f) => f.id === selectedFrameId) ?? PROFILE_FRAMES[0];
  const isFrameUnlocked =
    selectedFrame.price === 0 ||
    economy.unlockedFrames.includes(selectedFrame.id);
  const isFrameEquipped = profile.frameId === selectedFrame.id;

  const selectedArena =
    ARENA_SKINS.find((a) => a.id === previewArenaId) ?? ARENA_SKINS[0];
  const isArenaOwned = economy.unlockedArenas.includes(selectedArena.id);
  const isArenaEquipped = economy.equippedArenaId === selectedArena.id;

  const selectedPet =
    PETS_CATALOG.find((p) => p.id === selectedPetId) ?? PETS_CATALOG[0];
  const isPetOwned = economy.unlockedPets.includes(selectedPet.id);
  const isPetEquipped = economy.equippedPetId === selectedPet.id;

  const dailyShowcaseOffers = getDailyShowcaseOffers(economy);

  const handleOpenChest = async (useAmethystSkip = false) => {
    if (isOpeningChest) return;
    if (!isChestReady && !useAmethystSkip) return;
    if (useAmethystSkip && economy.amethysts < CHEST_SKIP_AMETHYST_COST) return;

    sound.playUiClick();
    setChestReward(null);
    if (getAuthToken()) {
      setIsOpeningChest(true);
      try {
        const res = await openSupplyChestOnServer(useAmethystSkip);
        if (res.ok && res.result) {
          sound.playChestOpen();
          setChestReward(res.result);
        }
      } finally {
        setIsOpeningChest(false);
      }
      return;
    }

    const res = openSupplyChest(useAmethystSkip);
    if (res.ok && res.result) {
      sound.playChestOpen();
      setChestReward(res.result);
    }
  };

  const handleOpenFactionChest = async (side: CardSide) => {
    if (isOpeningChest || economy.amethysts < FACTION_CHEST_AMETHYST_COST)
      return;
    sound.playUiClick();
    setChestReward(null);
    if (getAuthToken()) {
      setIsOpeningChest(true);
      try {
        const res = await openFactionChestOnServer(side);
        if (res.ok && res.result) {
          sound.playChestOpen();
          setChestReward(res.result);
        }
      } finally {
        setIsOpeningChest(false);
      }
      return;
    }

    const res = openFactionSupplyChest(side);
    if (res.ok && res.result) {
      sound.playChestOpen();
      setChestReward(res.result);
    }
  };

  const handleBuyAmethystPack = (packId: string) => {
    const res = purchaseAmethystPack(packId);
    if (res.ok) {
      sound.playChestOpen();
      setAmethystNotice(
        `Получено +${res.addedAmethysts.toLocaleString('ru-RU')} аметистов!`
      );
    }
  };

  const handleTriggerPetTest = () => {
    if (petTestPlaying) return;
    setPetTestPlaying(true);
    if (selectedPet.battleEffectKind === 'dark_fireball') {
      sound.playPetFireball();
    } else if (selectedPet.battleEffectKind === 'cyber_flyby') {
      sound.playPetDroneFlyby();
    } else if (selectedPet.battleEffectKind === 'heli_salvo') {
      sound.playPetHeliSalvo();
    } else {
      sound.playPetInteract(selectedPet.side);
    }
    window.setTimeout(() => setPetTestPlaying(false), 1200);
  };

  const topTabs: {
    id: TopSectionId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'supply', label: 'Снабжение', icon: Gift },
    { id: 'cards', label: 'Улучшения', icon: Zap },
    { id: 'cosmetics', label: 'Облики', icon: Palette },
    { id: 'pets', label: 'Питомцы', icon: PawPrint },
  ];

  const factionFilterButtons: {
    id: 'all' | CardSide;
    label: string;
    shortLabel: string;
    icon?: React.ComponentType<{ className?: string }>;
    toneClass: string;
  }[] = [
    {
      id: 'all',
      label: 'Все',
      shortLabel: 'Все',
      icon: List,
      toneClass: 'border-[#5bc4e8] bg-[#163345] text-[#eefaff]',
    },
    {
      id: 'resistance',
      label: 'Сопротивление',
      shortLabel: 'Сопрот.',
      icon: Shield,
      toneClass: 'border-[#64c5e8] bg-[#142d3d] text-[#dcf5ff]',
    },
    {
      id: 'dark_side',
      label: 'Тёмная сторона',
      shortLabel: 'Тьма',
      icon: Skull,
      toneClass: 'border-[#d65a54] bg-[#36161b] text-[#fde8e6]',
    },
    {
      id: 'cyber_aliens',
      label: 'Киберпришельцы',
      shortLabel: 'Кибер',
      icon: Cpu,
      toneClass: 'border-[#34d399] bg-[#0e3024] text-[#dcffee]',
    },
  ];

  const renderFactionFilterBar = (
    value: 'all' | CardSide,
    onChange: (next: 'all' | CardSide) => void
  ) => (
    <div className="shrink-0 grid grid-cols-4 gap-1 sm:gap-1.5 items-center">
      {factionFilterButtons.map((btn) => {
        const Icon = btn.icon;
        const active = value === btn.id;
        return (
          <button
            key={btn.id}
            type="button"
            title={btn.label}
            onClick={() => {
              sound.playUiClick();
              onChange(btn.id);
            }}
            className={`min-h-[34px] sm:min-h-[36px] landscape-sm:min-h-[30px] px-1 sm:px-2 py-1 rounded-[4px] border flex items-center justify-center gap-1 text-[10px] sm:text-[11px] font-display font-semibold uppercase tracking-[0.03em] whitespace-nowrap transition-all cursor-pointer ${
              active
                ? `${btn.toneClass} shadow-[0_0_12px_rgba(91,196,232,0.22)]`
                : 'bg-[#0c131c] border-[#263646] text-[#9cb2c7] hover:text-[#eef5fb] hover:border-[#49637a]'
            }`}
          >
            {Icon && (
              <Icon
                className={`w-3.5 h-3.5 shrink-0 ${
                  btn.id === 'resistance'
                    ? 'text-[#7fd0ea]'
                    : btn.id === 'dark_side'
                    ? 'text-[#eb6e65]'
                    : btn.id === 'cyber_aliens'
                    ? 'text-[#5ce6b0]'
                    : 'text-[#9ee4fc]'
                }`}
              />
            )}
            <span className="xl:hidden truncate">{btn.shortLabel}</span>
            <span className="hidden xl:inline truncate">{btn.label}</span>
          </button>
        );
      })}
    </div>
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Арсенал снабжения"
      onClick={onClose}
      className="fixed inset-0 z-[78] bg-[#04070c]/92 backdrop-blur-md flex items-center justify-center p-0 sm:p-3.5 lg:p-5 overflow-hidden"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full h-dvh sm:h-[92dvh] sm:max-w-6xl landscape-sm:h-dvh steel-plate sm:rounded-[6px] border-0 sm:border border-[#384d62] overflow-hidden flex flex-col"
      >
        <CornerRivets tone="rift" />

        {/* TOP BAR */}
        <header className="shrink-0 px-2.5 sm:px-5 py-2 landscape-sm:py-1.5 bg-gradient-to-b from-[#1d2a37] via-[#141d26] to-[#0f161e] border-b border-[#324659] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                sound.playUiClick();
                onClose();
              }}
              aria-label="Назад"
              className="w-9 h-9 landscape-sm:w-8 landscape-sm:h-8 rounded-[4px] bg-[#141e29] hover:bg-[#1e2d3d] border border-[#34495e] flex items-center justify-center text-[#c7d9e8] hover:text-white transition-colors cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
            <h2 className="font-display text-xs min-[390px]:text-sm sm:text-lg landscape-sm:text-sm font-bold text-[#eef5fb] tracking-[0.06em] uppercase truncate">
              Арсенал снабжения
            </h2>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Credits Chip (Frameless) */}
            <div className="h-8 sm:h-9 landscape-sm:h-7 rounded-[4px] hover:bg-white/5 transition-colors flex items-center">
              <button
                type="button"
                onClick={() => {
                  sound.playUiClick();
                  setActiveSection('supply');
                }}
                title="Кредиты снабжения"
                className="flex items-center gap-1.5 px-1.5 text-[#eef6fc] cursor-pointer whitespace-nowrap"
              >
                <CreditHoloIcon className="w-3.5 h-2.5 sm:w-4 sm:h-3 shrink-0" />
                <span className="font-led text-[11px] sm:text-xs font-bold tabular-nums">
                  {economy.credits.toLocaleString('ru-RU')}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playUiClick();
                  setActiveSection('supply');
                }}
                aria-label="Перейти к снабжению"
                className="px-1 text-[#9de6fc] hover:text-white text-xs sm:text-sm font-bold cursor-pointer"
              >
                +
              </button>
            </div>

            {/* Amethysts Chip (Frameless) */}
            <div className="h-8 sm:h-9 landscape-sm:h-7 rounded-[4px] hover:bg-white/5 transition-colors flex items-center">
              <button
                type="button"
                onClick={() => {
                  sound.playUiClick();
                  setShowAmethystModal(true);
                }}
                title="Аметисты · Пополнить"
                className="flex items-center gap-1.5 px-1.5 text-[#f3e8ff] cursor-pointer whitespace-nowrap"
              >
                <AmethystIcon className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                <span className="font-led text-[11px] sm:text-xs font-bold tabular-nums">
                  {economy.amethysts.toLocaleString('ru-RU')}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playUiClick();
                  setShowAmethystModal(true);
                }}
                aria-label="Пополнить аметисты"
                className="px-1 text-[#d8b4fe] hover:text-white text-xs sm:text-sm font-bold cursor-pointer"
              >
                +
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                sound.playUiClick();
                onClose();
              }}
              aria-label="Закрыть арсенал"
              className="w-9 h-9 landscape-sm:w-8 landscape-sm:h-8 rounded-[4px] bg-[#141e29] hover:bg-[#1e2d3d] border border-[#34495e] flex items-center justify-center text-[#c7d9e8] hover:text-white transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* TOP NAVIGATION TABS ONLY */}
        <nav
          aria-label="Разделы арсенала"
          className="shrink-0 px-2 sm:px-5 py-1.5 sm:py-2 landscape-sm:py-1 bg-[#0a1017] border-b border-[#253545] flex items-center justify-center"
        >
          <div className="w-full max-w-2xl grid grid-cols-4 gap-1 sm:gap-2">
            {topTabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeSection === tab.id;
              const hasUpReady =
                tab.id === 'cards' && totalUpgradeableCount > 0;
              const hasChest = tab.id === 'supply' && isChestReady;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    sound.playUiClick();
                    setActiveSection(tab.id);
                  }}
                  className={`relative min-h-[40px] sm:min-h-[42px] landscape-sm:min-h-[32px] px-1.5 sm:px-3 rounded-[4px] border flex items-center justify-center gap-1 sm:gap-2 text-[10px] min-[390px]:text-[11px] sm:text-xs font-display font-semibold uppercase tracking-[0.03em] sm:tracking-[0.06em] whitespace-nowrap transition-all cursor-pointer ${
                    active
                      ? 'bg-gradient-to-b from-[#17394c] to-[#0f2430] border-[#66d4f5] text-[#f0faff] shadow-[0_0_16px_rgba(102,212,245,0.28)]'
                      : 'bg-[#101822] border-[#293a4a] text-[#9bb1c5] hover:text-[#eef5fb] hover:border-[#49637a]'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${
                      active ? 'text-[#7be0ff]' : 'text-[#8ca3b8]'
                    }`}
                  />
                  <span>{tab.label}</span>
                  {hasChest && (
                    <span
                      aria-label="Бесплатный сундук готов"
                      className="w-1.5 h-1.5 rounded-full bg-[#34d399] shrink-0"
                    />
                  )}
                  {hasUpReady && (
                    <span className="font-led text-[9px] sm:text-[10px] text-[#5ce6b0] tabular-nums shrink-0">
                      ↑{totalUpgradeableCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        {/* WORKSPACE: PREVIEW NEVER SCROLLS — ONLY LISTS SCROLL */}
        <div className="flex-1 min-h-0 overflow-hidden p-2 sm:p-4 landscape-sm:p-2 flex flex-col">
          {/* ============================================================== */}
          {/* TAB 1: СНАБЖЕНИЕ (Containers + Faction Containers + Showcase)  */}
          {/* ============================================================== */}
          {activeSection === 'supply' && (
            <div className="flex-1 min-h-0 flex flex-col md:grid md:grid-cols-[minmax(310px,0.95fr)_1.25fr] md:items-center landscape-sm:grid landscape-sm:grid-cols-[0.95fr_1.25fr] landscape-sm:items-stretch gap-2 sm:gap-3.5 overflow-hidden">
              {/* LEFT FIXED: SUPPLY CHEST WITH SUB-TABS (Обычный | Фракции) */}
              <div className="shrink-0 relative p-2.5 sm:p-4 landscape-sm:p-2.5 rounded-[6px] steel-recessed border-[#344c61] flex flex-col justify-between gap-2 sm:gap-3 md:max-h-full overflow-hidden">
                <CornerRivets inset="sm" tone="rift" />

                {/* Chest Sub-Tabs + Drop Odds */}
                <div className="shrink-0 flex items-center justify-between gap-2">
                  <div className="inline-grid grid-cols-2 gap-1 p-0.5 rounded-[4px] bg-[#080d14] border border-[#283a4d]">
                    <button
                      type="button"
                      onClick={() => {
                        sound.playUiClick();
                        setChestSubTab('standard');
                        setChestReward(null);
                      }}
                      className={`min-h-[30px] px-2.5 sm:px-3 rounded-[3px] border flex items-center justify-center gap-1.5 text-[10px] sm:text-[11px] font-display font-semibold uppercase tracking-[0.04em] whitespace-nowrap transition-all cursor-pointer ${
                        chestSubTab === 'standard'
                          ? 'bg-[#173a4c] border-[#66d4f5] text-[#f0faff]'
                          : 'border-transparent text-[#94abc0] hover:text-[#eef5fb]'
                      }`}
                    >
                      <Gift className="w-3 h-3 shrink-0 text-[#7fd0ea]" />
                      <span>Сундук</span>
                      {isChestReady && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#34d399] shrink-0" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playUiClick();
                        setChestSubTab('factions');
                        setChestReward(null);
                      }}
                      className={`min-h-[30px] px-2.5 sm:px-3 rounded-[3px] border flex items-center justify-center gap-1.5 text-[10px] sm:text-[11px] font-display font-semibold uppercase tracking-[0.04em] whitespace-nowrap transition-all cursor-pointer ${
                        chestSubTab === 'factions'
                          ? 'bg-[#281742] border-[#a855f7] text-[#f5e8ff]'
                          : 'border-transparent text-[#94abc0] hover:text-[#eef5fb]'
                      }`}
                    >
                      <AmethystIcon className="w-3 h-3 shrink-0" />
                      <span>Фракции</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      sound.playUiClick();
                      setShowOddsModal(true);
                    }}
                    className="min-h-[30px] px-2.5 py-1 rounded-[4px] bg-[#131e29] hover:bg-[#1c2d3d] border border-[#3a5268] text-[10px] sm:text-[11px] font-display font-semibold uppercase tracking-[0.05em] text-[#cde3f2] flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Percent className="w-3 h-3 text-[#7fd0ea]" />
                    <span>Шанс</span>
                  </button>
                </div>

                {/* SUB-TAB 1: STANDARD SUPPLY CHEST */}
                {chestSubTab === 'standard' && (
                  <div className="flex-1 min-h-0 flex md:flex-col landscape-sm:flex-row items-center justify-center gap-3 md:gap-3">
                    {/* Chest / Dropped Card Visual */}
                    <div className="relative flex flex-col items-center justify-center shrink-0">
                      {chestReward ? (
                        (() => {
                          const droppedCard = getCardById(chestReward.cardId);
                          if (!droppedCard) return null;
                          const dropTier = cardLevelToStyleTier(
                            chestReward.newLevel
                          );
                          return (
                            <button
                              type="button"
                              onClick={() => {
                                sound.playSelect();
                                setInspectedCard({
                                  card: droppedCard,
                                  mode: 'inspect',
                                  overrideTier: dropTier,
                                });
                              }}
                              title="Нажмите, чтобы посмотреть карту крупным планом"
                              className="group relative cursor-pointer transition-transform hover:scale-[1.03] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7fd0ea] rounded-xl"
                            >
                              <CardView
                                card={droppedCard}
                                size="sm"
                                overrideTier={dropTier}
                              />
                              <span className="pointer-events-none absolute top-1.5 right-1.5 z-20 w-6 h-6 rounded-[4px] bg-[#080f18]/85 border border-[#5bbbe0]/70 flex items-center justify-center text-[#9de6fc] opacity-80 group-hover:opacity-100 shadow-md">
                                <ZoomIn className="w-3.5 h-3.5" />
                              </span>
                            </button>
                          );
                        })()
                      ) : (
                        <div className="relative flex flex-col items-center justify-end select-none">
                          {/* Frameless Chest Cutout */}
                          <div className="relative z-10 -mb-7 sm:-mb-9 landscape-sm:-mb-6">
                            <img
                              src={dailyChestCutoutImg}
                              alt="Контейнер снабжения"
                              draggable={false}
                              className={`w-24 h-24 sm:w-32 sm:h-32 md:w-36 md:h-36 landscape-sm:w-24 landscape-sm:h-24 object-contain select-none pointer-events-none ${
                                isChestReady ? '' : 'opacity-85'
                              }`}
                              style={{
                                filter: isChestReady
                                  ? 'drop-shadow(0 8px 14px rgba(0,0,0,0.8)) drop-shadow(0 0 10px rgba(52,211,153,0.45))'
                                  : 'drop-shadow(0 8px 14px rgba(0,0,0,0.8)) drop-shadow(0 0 8px rgba(244,194,122,0.28))',
                              }}
                            />
                          </div>

                          {/* 3D Holographic Emitter Pedestal (same as PetHoloPodium) */}
                          <div className="relative z-0 -mt-1">
                            <HoloPodium3D
                              beamColor={isChestReady ? '#34d399' : '#f4c27a'}
                              compact
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Status + Drop Info + Action */}
                    <div className="flex-1 md:flex-none landscape-sm:flex-1 min-w-0 w-full flex flex-col gap-1.5 sm:gap-2">
                      {chestReward ? (
                        <div className="p-2 rounded-[4px] bg-[#0b131d]/90 border border-[#3a4e61] text-left md:text-center landscape-sm:text-left space-y-0.5">
                          <div className="font-display text-xs sm:text-sm font-bold uppercase text-[#fde68a] truncate">
                            {getCardById(chestReward.cardId)?.name}
                          </div>
                          <div className="text-[11px] text-[#8be0fa] font-medium">
                            {chestReward.unlockedNewCard
                              ? 'Новая карта открыта (Ур. 1)!'
                              : chestReward.wasMaxLevel
                              ? `Макс. Ур. 4 · +${chestReward.bonusCredits} кр.`
                              : `+1 копия · ${chestReward.copiesAfter}/${chestReward.requiredForNext}`}
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center md:justify-center landscape-sm:justify-start gap-1.5 text-[10px] sm:text-xs font-led">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] bg-[#0b131d] border border-[#2c4256] text-[#9eb4c7]">
                            <Clock className="w-3 h-3 text-[#7fd0ea]" />
                            <span>
                              {isChestReady
                                ? 'СЛЕДУЮЩИЙ: ГОТОВ'
                                : `ОТКАТ: ${formatChestCountdown(chestRemainingMs)}`}
                            </span>
                          </span>
                          <span className="px-2 py-0.5 rounded-[3px] bg-[#0b131d] border border-[#2c4256] text-[#cfe3f2] tabular-nums">
                            {chestPool.length} КАРТ В ИГРЕ
                          </span>
                        </div>
                      )}

                      {isChestReady ? (
                        <GameButton
                          variant="primary"
                          size="sm"
                          fullWidth
                          withOrnaments
                          disabled={isOpeningChest}
                          onClick={() => handleOpenChest(false)}
                          className="min-h-[40px]"
                        >
                          <Gift className="w-4 h-4" />
                          <span>
                            {isOpeningChest
                              ? 'Открытие...'
                              : 'Открыть бесплатно'}
                          </span>
                        </GameButton>
                      ) : (
                        <div className="grid grid-cols-2 gap-1.5">
                          <GameButton
                            variant="secondary"
                            size="xs"
                            fullWidth
                            disabled
                            className="min-h-[38px]"
                          >
                            <span className="tabular-nums">
                              {formatChestCountdown(chestRemainingMs)}
                            </span>
                          </GameButton>
                          {economy.amethysts >= CHEST_SKIP_AMETHYST_COST ? (
                            <GameButton
                              variant="primary"
                              size="xs"
                              fullWidth
                              withOrnaments
                              disabled={isOpeningChest}
                              onClick={() => handleOpenChest(true)}
                              className="min-h-[38px]"
                            >
                              <AmethystIcon className="w-3.5 h-3.5" />
                              <span>Открыть · {CHEST_SKIP_AMETHYST_COST}</span>
                            </GameButton>
                          ) : (
                            <GameButton
                              variant="secondary"
                              size="xs"
                              fullWidth
                              onClick={() => setShowAmethystModal(true)}
                              className="min-h-[38px]"
                            >
                              <AmethystIcon className="w-3.5 h-3.5" />
                              <span>Нужно {CHEST_SKIP_AMETHYST_COST}</span>
                            </GameButton>
                          )}
                        </div>
                      )}

                      <div className="text-[10px] sm:text-[11px] font-led text-[#859db2] md:text-center landscape-sm:text-left tabular-nums">
                        Открыто сундуков: {economy.chestsOpened}
                      </div>
                    </div>
                  </div>
                )}

                {/* SUB-TAB 2: FACTION CHESTS */}
                {chestSubTab === 'factions' && (
                  <div className="flex-1 min-h-0 flex flex-col justify-center gap-2.5">
                    {chestReward ? (
                      <div className="flex md:flex-col landscape-sm:flex-row items-center justify-center gap-3">
                        {(() => {
                          const droppedCard = getCardById(chestReward.cardId);
                          if (!droppedCard) return null;
                          const dropTier = cardLevelToStyleTier(
                            chestReward.newLevel
                          );
                          return (
                            <button
                              type="button"
                              onClick={() => {
                                sound.playSelect();
                                setInspectedCard({
                                  card: droppedCard,
                                  mode: 'inspect',
                                  overrideTier: dropTier,
                                });
                              }}
                              title="Нажмите, чтобы посмотреть карту крупным планом"
                              className="group relative cursor-pointer transition-transform hover:scale-[1.03] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7fd0ea] rounded-xl shrink-0"
                            >
                              <CardView
                                card={droppedCard}
                                size="sm"
                                overrideTier={dropTier}
                              />
                              <span className="pointer-events-none absolute top-1.5 right-1.5 z-20 w-6 h-6 rounded-[4px] bg-[#080f18]/85 border border-[#5bbbe0]/70 flex items-center justify-center text-[#9de6fc] opacity-80 group-hover:opacity-100 shadow-md">
                                <ZoomIn className="w-3.5 h-3.5" />
                              </span>
                            </button>
                          );
                        })()}
                        <div className="flex-1 md:flex-none landscape-sm:flex-1 min-w-0 w-full flex flex-col gap-2">
                          <div className="p-2 rounded-[4px] bg-[#0b131d]/90 border border-[#3a4e61] text-left md:text-center landscape-sm:text-left space-y-0.5">
                            <div className="font-display text-xs sm:text-sm font-bold uppercase text-[#fde68a] truncate">
                              {getCardById(chestReward.cardId)?.name}
                            </div>
                            <div className="text-[11px] text-[#8be0fa] font-medium">
                              {chestReward.unlockedNewCard
                                ? 'Новая карта открыта + 250 кр.!'
                                : chestReward.wasMaxLevel
                                ? `Макс. Ур. 4 · +${chestReward.bonusCredits} кр.`
                                : `+1 копия (${chestReward.copiesAfter}/${chestReward.requiredForNext}) + 250 кр.`}
                            </div>
                          </div>
                          <GameButton
                            variant="secondary"
                            size="xs"
                            fullWidth
                            onClick={() => {
                              sound.playUiClick();
                              setChestReward(null);
                            }}
                          >
                            <span>Назад к фракциям</span>
                          </GameButton>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="text-left md:text-center space-y-0.5">
                          <div className="font-display text-xs sm:text-sm font-bold uppercase text-[#eef5fb]">
                            Фракционные контейнеры
                          </div>
                          <div className="text-[10px] sm:text-[11px] text-[#9eb4c8] flex items-center md:justify-center gap-1">
                            <span>Гарантированная карта выбранной расы + 250</span>
                            <CreditHoloIcon className="w-3.5 h-2.5 inline shrink-0" />
                          </div>
                        </div>

                        <div className="grid grid-cols-3 md:grid-cols-1 landscape-sm:grid-cols-3 gap-1.5 sm:gap-2">
                          {(
                            [
                              {
                                side: 'resistance' as const,
                                label: 'Земля',
                                fullLabel: 'Сопротивление',
                                image: earthChestIconImg,
                                cls: 'border-[#387494] bg-[#0c1d29] hover:border-[#6fd2f2]',
                                imgBorder: 'border-[#54b8dc]/70 shadow-[0_0_12px_rgba(84,184,220,0.28)]',
                              },
                              {
                                side: 'dark_side' as const,
                                label: 'Тьма',
                                fullLabel: 'Тёмная сторона',
                                image: darkChestIconImg,
                                cls: 'border-[#84383d] bg-[#210f14] hover:border-[#eb6e65]',
                                imgBorder: 'border-[#e0564f]/70 shadow-[0_0_12px_rgba(224,86,79,0.28)]',
                              },
                              {
                                side: 'cyber_aliens' as const,
                                label: 'Кибер',
                                fullLabel: 'Киберпришельцы',
                                image: cyberChestIconImg,
                                cls: 'border-[#2f7b5e] bg-[#0a2119] hover:border-[#5ce6b0]',
                                imgBorder: 'border-[#45d198]/70 shadow-[0_0_12px_rgba(69,209,152,0.28)]',
                              },
                            ] as const
                          ).map((fc) => {
                            const canAfford =
                              economy.amethysts >= FACTION_CHEST_AMETHYST_COST;
                            return (
                              <button
                                key={fc.side}
                                type="button"
                                disabled={isOpeningChest}
                                onClick={() => {
                                  if (canAfford) {
                                    handleOpenFactionChest(fc.side);
                                  } else {
                                    sound.playUiClick();
                                    setShowAmethystModal(true);
                                  }
                                }}
                                className={`p-2 md:px-3 md:py-2 landscape-sm:p-1.5 rounded-[6px] border flex flex-col md:flex-row landscape-sm:flex-col items-center justify-between md:justify-between gap-1.5 md:gap-2.5 landscape-sm:gap-1 transition-all cursor-pointer active:scale-[0.98] ${fc.cls} ${
                                  !canAfford ? 'opacity-75' : ''
                                }`}
                              >
                                <div className="flex flex-col md:flex-row landscape-sm:flex-col items-center gap-1 md:gap-2.5 min-w-0">
                                  <div
                                    className={`w-14 h-14 sm:w-16 sm:h-16 md:w-14 md:h-14 landscape-sm:w-14 landscape-sm:h-14 rounded-[6px] overflow-hidden border shrink-0 bg-[#0a1017] ${fc.imgBorder}`}
                                  >
                                    <img
                                      src={fc.image}
                                      alt={fc.fullLabel}
                                      referrerPolicy="no-referrer"
                                      className="w-full h-full object-cover"
                                    />
                                  </div>
                                  <span className="font-display text-[11px] sm:text-xs font-bold uppercase text-[#eef5fb] md:hidden landscape-sm:inline truncate">
                                    {fc.label}
                                  </span>
                                  <span className="font-display text-xs sm:text-sm font-bold uppercase text-[#eef5fb] hidden md:inline landscape-sm:hidden truncate">
                                    {fc.fullLabel}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1 px-2 py-0.5 rounded-[3px] bg-[#0b0e16]/90 border border-[#593880]/75 font-led text-[10px] sm:text-xs text-[#e9d5ff] tabular-nums shrink-0">
                                  <AmethystIcon className="w-3 h-3 shrink-0" />
                                  <span>{FACTION_CHEST_AMETHYST_COST}</span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* RIGHT: DAILY SHOWCASE (Scrollable only in xs portrait stacked mode) */}
              <div className="flex-1 md:flex-none landscape-sm:flex-1 min-h-0 md:max-h-full flex flex-col p-2.5 sm:p-4 landscape-sm:p-2 rounded-[6px] steel-recessed border-[#2f4559] overflow-hidden">
                <div className="shrink-0 flex items-center justify-between gap-2 pb-1.5 landscape-sm:pb-1 border-b border-[#253647]">
                  <div>
                    <h3 className="font-display text-sm sm:text-base landscape-sm:text-sm font-bold uppercase tracking-[0.06em] text-[#eef5fb]">
                      Витрина дня
                    </h3>
                    <p className="text-[10px] sm:text-xs text-[#9cb4c8] landscape-sm:hidden">
                      Случайные карты со скидкой · нажмите на карту для просмотра
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] bg-[#0b131c] border border-[#2d4256] font-led text-[11px] text-[#7fd0ea] tabular-nums shrink-0">
                    <Clock className="w-3 h-3" />
                    <span>{formatTimeUntilDailyReset(nowMs)}</span>
                  </span>
                </div>

                {showcaseNotice && (
                  <div className="shrink-0 mt-1.5 px-2.5 py-1 rounded-[4px] bg-[#102c20] border border-[#34d399]/80 text-[11px] font-semibold text-[#a7f3d0] text-center">
                    {showcaseNotice}
                  </div>
                )}

                <div className="flex-1 md:flex-none min-h-0 overflow-y-auto sm:overflow-visible steel-scrollbar pt-2 sm:pt-3 landscape-sm:pt-1.5 grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-2.5 items-start">
                  {dailyShowcaseOffers.map((offer) => {
                    const card = getCardById(offer.cardId);
                    if (!card) return null;
                    const unlocked = isCardUnlocked(economy, card.id);
                    const st = getCardStyleState(economy, card.id);
                    const req = getRequiredCopiesForNextLevel(st.level);
                    const canAfford =
                      offer.currency === 'credits'
                        ? economy.credits >= offer.price
                        : economy.amethysts >= offer.price;

                    const cardShellCls = offer.purchased
                      ? 'bg-[#0b1016] border-[#253342] opacity-75'
                      : offer.slotIndex === 2
                      ? 'bg-gradient-to-b from-[#211235] via-[#130d21] to-[#0b0913] border-[#8b5cf6]/80'
                      : offer.slotIndex === 1
                      ? 'bg-gradient-to-b from-[#0e2621] via-[#0b1919] to-[#081014] border-[#2dd4bf]/70'
                      : 'bg-gradient-to-b from-[#122230] via-[#0d1722] to-[#091017] border-[#4ca8cc]/70';

                    return (
                      <div
                        key={`${offer.slotIndex}-${offer.cardId}`}
                        className={`p-2 sm:p-2.5 landscape-sm:p-1.5 rounded-[6px] border flex flex-row sm:flex-col items-center justify-start gap-2 landscape-sm:gap-1 text-left sm:text-center overflow-hidden ${cardShellCls}`}
                      >
                        <div className="shrink-0 flex items-center justify-center">
                          <button
                            type="button"
                            onClick={() => {
                              sound.playSelect();
                              setInspectedCard({
                                card,
                                mode: 'inspect',
                                overrideTier: st.tier,
                              });
                            }}
                            title="Нажмите, чтобы посмотреть карту крупным планом"
                            className="group relative cursor-pointer transition-transform hover:scale-[1.03] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7fd0ea] rounded-xl"
                          >
                            <CardView
                              card={card}
                              size="sm"
                              overrideTier={st.tier}
                            />
                            <span className="pointer-events-none absolute top-1.5 right-1.5 z-20 w-6 h-6 rounded-[4px] bg-[#080f18]/85 border border-[#5bbbe0]/70 flex items-center justify-center text-[#9de6fc] opacity-75 group-hover:opacity-100 shadow-md">
                              <ZoomIn className="w-3.5 h-3.5" />
                            </span>
                          </button>
                        </div>

                        <div className="flex-1 sm:flex-none min-w-0 w-full flex flex-col gap-1 landscape-sm:gap-0.5 sm:items-center">
                          <div className="font-display text-xs sm:text-sm landscape-sm:text-xs font-bold text-[#eef5fb] truncate max-w-full leading-tight">
                            {card.name}
                          </div>
                          <div className="text-[10px] font-led text-[#94adc2] tabular-nums leading-tight">
                            {!unlocked
                              ? 'Откроет Ур. 1'
                              : req !== null
                              ? `Ур.${st.level} · ${st.copies}/${req}`
                              : 'Макс. ур.'}
                          </div>

                          <div className="w-full pt-0.5">
                            {offer.purchased ? (
                              <GameButton
                                variant="secondary"
                                size="xs"
                                fullWidth
                                disabled
                                className="min-h-[34px] landscape-sm:min-h-[28px]"
                              >
                                <Check className="w-3.5 h-3.5 text-[#6ee7b7]" />
                                <span>Куплено</span>
                              </GameButton>
                            ) : (
                              <GameButton
                                variant={
                                  offer.currency === 'amethysts'
                                    ? 'primary'
                                    : 'emerald'
                                }
                                size="xs"
                                fullWidth
                                withOrnaments={canAfford}
                                disabled={!canAfford}
                                onClick={() => {
                                  const res = buyDailyShowcaseOffer(
                                    offer.slotIndex
                                  );
                                  if (res.ok && res.drop) {
                                    sound.playChestOpen();
                                    setShowcaseNotice(
                                      res.drop.unlockedNewCard
                                        ? `Открыта новая карта «${card.name}»!`
                                        : `Получено +${offer.copies} копий карты «${card.name}»!`
                                    );
                                  }
                                }}
                                className="min-h-[34px] landscape-sm:min-h-[28px]"
                              >
                                {offer.currency === 'credits' ? (
                                  <CreditHoloIcon className="w-3.5 h-2.5" />
                                ) : (
                                  <AmethystIcon className="w-3.5 h-3.5" />
                                )}
                                <span className="tabular-nums">
                                  {offer.price.toLocaleString('ru-RU')}
                                </span>
                              </GameButton>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 2: УЛУЧШЕНИЯ (Fixed Left Preview + Scrollable Card Grid)  */}
          {/* ============================================================== */}
          {activeSection === 'cards' && (
            <div className="flex-1 min-h-0 flex flex-col md:grid md:grid-cols-[290px_1fr] lg:grid-cols-[336px_1fr] landscape-sm:grid landscape-sm:grid-cols-[296px_1fr] gap-2 sm:gap-3 overflow-hidden">
              {/* FIXED PREVIEW PANEL — NEVER SCROLLS */}
              <div className="shrink-0 p-2.5 sm:p-3.5 landscape-sm:p-2 rounded-[6px] steel-recessed border-[#2e4356] flex flex-row md:flex-col landscape-sm:flex-row items-center md:justify-between gap-2.5 sm:gap-2 landscape-sm:gap-2 md:h-full overflow-hidden">
                {/* Mobile Left Mini Card / Desktop Top Card */}
                <div className="flex flex-col items-center shrink-0 gap-1">
                  <div className="hidden md:block landscape-sm:hidden text-center">
                    <div className="font-display text-base font-bold uppercase text-[#f3f8fc] truncate max-w-[270px]">
                      {selectedCard.name}
                    </div>
                    <div className="flex items-center justify-center gap-2 text-xs font-led">
                      <span className="text-[#8fa7bc]">
                        Баз. ⚡{selectedCard.initiative}
                      </span>
                      <span className="text-[#5ce6b0] font-bold">
                        → ⚡{previewInit}
                        {previewInitBonus > 0 ? ` (+${previewInitBonus})` : ''}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      sound.playSelect();
                      setInspectedCard({
                        card: selectedCard,
                        mode: 'inspect',
                        overrideTier: effectivePreviewTier,
                        overrideSkinId: effectivePreviewSkinId,
                      });
                    }}
                    title="Нажмите, чтобы посмотреть карту крупным планом"
                    className="group relative cursor-pointer transition-transform hover:scale-[1.03] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7fd0ea] rounded-xl"
                  >
                    <div className="hidden xl:block landscape-sm:hidden">
                      <CardView
                        card={selectedCard}
                        size="md"
                        overrideTier={effectivePreviewTier}
                        overrideSkinId={effectivePreviewSkinId}
                      />
                    </div>
                    <div className="xl:hidden landscape-sm:block">
                      <CardView
                        card={selectedCard}
                        size="sm"
                        overrideTier={effectivePreviewTier}
                        overrideSkinId={effectivePreviewSkinId}
                      />
                    </div>
                    <span className="pointer-events-none absolute top-1.5 right-1.5 z-20 w-6 h-6 rounded-[4px] bg-[#080f18]/85 border border-[#5bbbe0]/70 flex items-center justify-center text-[#9de6fc] opacity-80 group-hover:opacity-100 shadow-md">
                      <ZoomIn className="w-3.5 h-3.5" />
                    </span>
                  </button>
                </div>

                {/* Controls Column */}
                <div className="flex-1 min-w-0 w-full flex flex-col gap-1.5 sm:gap-2 landscape-sm:gap-1">
                  <div className="md:hidden landscape-sm:flex landscape-sm:items-center landscape-sm:justify-between landscape-sm:gap-1">
                    <div className="font-display text-sm landscape-sm:text-xs font-bold uppercase text-[#f3f8fc] truncate">
                      {selectedCard.name}
                    </div>
                    <div className="text-[11px] font-led text-[#5ce6b0] font-bold shrink-0">
                      ⚡{selectedCard.initiative} → ⚡{previewInit}
                    </div>
                  </div>

                  {/* Level Switcher (Ур. 1..4) */}
                  <div className="grid grid-cols-4 gap-1">
                    {LEVEL_PREVIEW_LIST.map((lvl) => {
                      const active = effectivePreviewLevel === lvl.level;
                      const unlocked =
                        selectedCardUnlocked &&
                        selectedCardState.level >= lvl.level;
                      const tierInit = getCardInitiativeForTier(
                        selectedCard,
                        lvl.tier
                      );
                      return (
                        <button
                          key={lvl.level}
                          type="button"
                          onClick={() => {
                            sound.playUiClick();
                            setPreviewLevel(lvl.level);
                          }}
                          className={`py-1 px-0.5 rounded-[4px] border flex flex-col items-center leading-tight transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#1a3749] border-[#7fd0ea] text-white'
                              : unlocked
                              ? 'bg-[#101c26] border-[#31495c] text-[#b4d6e8]'
                              : 'bg-[#0a1016] border-[#22303c] text-[#6d8294]'
                          }`}
                        >
                          <span className="text-[9px] font-led">{lvl.label}</span>
                          <span className="text-[9px] font-led text-[#f0ba73]">
                            ⚡{tierInit}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Copies Bar */}
                  {selectedCardUnlocked ? (
                    requiredCopiesForNext !== null &&
                    requiredCreditsForNext !== null ? (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[10px] font-led text-[#9cb2c5] tabular-nums">
                          <span>
                            Копии: {selectedCardState.copies}/
                            {requiredCopiesForNext}
                          </span>
                          <span
                            className={
                              selectedUpgradeCheck.hasEnoughCredits
                                ? 'text-[#9de6fc]'
                                : 'text-[#f0ba73]'
                            }
                          >
                            {requiredCreditsForNext} кр.
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-[2px] bg-[#090e14] border border-[#2a3b4c] overflow-hidden">
                          <div
                            style={{
                              width: `${Math.min(
                                100,
                                Math.round(
                                  (selectedCardState.copies /
                                    requiredCopiesForNext) *
                                    100
                                )
                              )}%`,
                            }}
                            className={`h-full transition-all duration-300 ${
                              canUpgradeSelected
                                ? 'bg-gradient-to-r from-[#10b981] to-[#6ee7b7]'
                                : 'bg-gradient-to-r from-[#2980b9] to-[#7fd0ea]'
                            }`}
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="text-[10px] font-led text-center text-[#f4c27a]">
                        Макс. уровень (4/4 · ⚡{currentInit})
                      </div>
                    )
                  ) : (
                    <div className="px-2 py-1 rounded-[4px] bg-[#0b1118] border border-[#2d3e4f] text-[10px] text-[#f0ba73] flex items-center gap-1.5">
                      <Lock className="w-3 h-3 shrink-0" />
                      <span className="truncate">
                        {unlockHint ?? 'Откройте карту в сундуке'}
                      </span>
                    </div>
                  )}

                  {/* Upgrade CTA */}
                  {selectedCardUnlocked &&
                    requiredCopiesForNext !== null &&
                    requiredCreditsForNext !== null && (
                      <GameButton
                        variant={canUpgradeSelected ? 'primary' : 'secondary'}
                        size="xs"
                        fullWidth
                        withOrnaments={canUpgradeSelected}
                        disabled={!canUpgradeSelected}
                        onClick={() => {
                          const res = upgradeCardStyleTier(selectedCard.id);
                          if (res.ok) {
                            sound.playChestOpen();
                            setPreviewLevel(null);
                          }
                        }}
                        className="min-h-[38px] landscape-sm:min-h-[32px]"
                      >
                        <Zap className="w-3.5 h-3.5" />
                        <span className="tabular-nums">
                          {canUpgradeSelected
                            ? `Улучшить · ${requiredCreditsForNext} кр.`
                            : !selectedUpgradeCheck.hasEnoughCopies
                            ? `Копий ${selectedCardState.copies}/${requiredCopiesForNext}`
                            : `Нужно ещё ${selectedUpgradeCheck.missingCredits} кр.`}
                        </span>
                      </GameButton>
                    )}

                  {/* Card Skins 3D Carousel (when card has collectible skins) */}
                  {selectedCardSkins.length > 1 && (
                    <CardSkinCarousel
                      card={selectedCard}
                      focusedSkinId={effectivePreviewSkinId}
                      onSelectSkin={setPreviewSkinId}
                      onInspectSkin={(skinId) =>
                        setInspectedCard({
                          card: selectedCard,
                          mode: 'inspect',
                          overrideTier: effectivePreviewTier,
                          overrideSkinId: skinId,
                        })
                      }
                      compact
                    />
                  )}
                </div>
              </div>

              {/* RIGHT LIST: FILTER FIXED + CARD GRID SCROLLS */}
              <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
                {renderFactionFilterBar(cardFilterSide, setCardFilterSide)}

                <div className="flex-1 min-h-0 overflow-y-auto steel-scrollbar pr-0.5">
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-2">
                    {filteredCards.map((card) => {
                      const unlocked = isCardUnlocked(economy, card.id);
                      const st = getCardStyleState(economy, card.id);
                      const upCheck = getCardUpgradeCheck(economy, card.id);
                      const req = upCheck.requiredCopies;
                      const readyToUpgrade = upCheck.canUpgrade;
                      const active = selectedCard.id === card.id;
                      const cardSkins = getCardSkins(card.id, card.side);
                      const unlockedSkinsCount = cardSkins.filter(
                        (s) =>
                          s.amethystPrice === 0 ||
                          st.unlockedSkinIds.includes(s.id)
                      ).length;

                      return (
                        <div
                          key={card.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => {
                            sound.playUiClick();
                            setSelectedCardId(card.id);
                            setPreviewLevel(null);
                            setPreviewSkinId(null);
                          }}
                          onDoubleClick={() => {
                            sound.playSelect();
                            setInspectedCard({
                              card,
                              mode: 'inspect',
                              overrideTier: st.tier,
                              overrideSkinId: st.equippedSkinId,
                            });
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              sound.playUiClick();
                              setSelectedCardId(card.id);
                              setPreviewLevel(null);
                              setPreviewSkinId(null);
                            }
                          }}
                          className={`group relative p-2 rounded-[6px] border flex flex-col items-center gap-1 transition-all cursor-pointer text-center ${
                            active
                              ? readyToUpgrade
                                ? 'bg-[#103026] border-[#3ee8c8] shadow-[0_0_16px_rgba(62,232,200,0.3)]'
                                : 'bg-[#162d3d] border-[#76d2f0] shadow-[0_0_14px_rgba(118,210,240,0.25)]'
                              : readyToUpgrade
                              ? 'bg-[#0c221b] border-[#34d399]/75 hover:border-[#6ee7b7]'
                              : 'bg-[#0d141c] border-[#273747] hover:border-[#4c677f]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              sound.playSelect();
                              setInspectedCard({
                                card,
                                mode: 'inspect',
                                overrideTier: st.tier,
                                overrideSkinId: st.equippedSkinId,
                              });
                            }}
                            title="Посмотреть карту крупным планом"
                            aria-label={`Посмотреть ${card.name} крупным планом`}
                            className="absolute top-1.5 left-1.5 z-20 w-6 h-6 rounded-[4px] bg-[#080f18]/88 hover:bg-[#132638] border border-[#49637a] hover:border-[#7fd0ea] flex items-center justify-center text-[#9de6fc] opacity-75 group-hover:opacity-100 transition-opacity cursor-pointer"
                          >
                            <ZoomIn className="w-3.5 h-3.5" />
                          </button>
                          <div
                            className={`relative ${
                              !unlocked ? 'grayscale-[55%] brightness-[0.82]' : ''
                            }`}
                          >
                            <CardView
                              card={card}
                              size="sm"
                              overrideSkinId={st.equippedSkinId}
                            />
                            {!unlocked && (
                              <span className="absolute top-1 right-1 z-20 p-1 rounded-[3px] bg-[#0a0f15]/95 border border-[#495f75] text-[#f0ba73]">
                                <Lock className="w-3 h-3" />
                              </span>
                            )}
                          </div>

                          <div className="w-full min-w-0 space-y-0.5">
                            <div className="font-display text-xs sm:text-sm font-semibold text-[#eef5fb] truncate">
                              {card.name}
                            </div>
                            <div className="text-[10px] font-led text-[#94adc2] tabular-nums">
                              {!unlocked
                                ? 'Закрыта'
                                : req !== null
                                ? `Ур. ${st.level} / 4`
                                : 'Ур. 4 / 4'}
                              {st.equippedSkinId !== 'base'
                                ? ' · Скин'
                                : unlockedSkinsCount > 1
                                ? ` · ${unlockedSkinsCount}/${cardSkins.length} ск.`
                                : ''}
                            </div>
                            {readyToUpgrade ? (
                              <div className="flex items-center justify-center gap-1 text-[9px] font-display font-bold uppercase text-[#5ce6b0]">
                                <ArrowUp className="w-2.5 h-2.5" />
                                <span>Готов · Улучшить</span>
                              </div>
                            ) : unlocked && req !== null ? (
                              <div className="text-[9px] font-led text-[#7fa0b8] tabular-nums">
                                Копии: {st.copies}/{req}
                              </div>
                            ) : null}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 3: ОБЛИКИ (Sub-tabs: РУБАШКИ | РАМКИ | СТОЛЫ)              */}
          {/* ============================================================== */}
          {activeSection === 'cosmetics' && (
            <div className="flex-1 min-h-0 flex flex-col gap-2 sm:gap-3 landscape-sm:gap-1.5 overflow-hidden">
              {/* Centered Cosmetic Sub-Tabs matching Image 3 */}
              <div className="shrink-0 flex items-center justify-center">
                <div className="inline-grid grid-cols-3 gap-1 p-1 rounded-[5px] bg-[#090f16] border border-[#26384a]">
                  {(
                    [
                      { id: 'decks', label: 'Рубашки', icon: Shield },
                      { id: 'frames', label: 'Рамки', icon: UserCheck },
                      { id: 'arenas', label: 'Столы', icon: MapIcon },
                    ] as const
                  ).map((sub) => {
                    const Icon = sub.icon;
                    const active = cosmeticSubTab === sub.id;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => {
                          sound.playUiClick();
                          setCosmeticSubTab(sub.id);
                        }}
                        className={`min-h-[36px] landscape-sm:min-h-[30px] px-3 sm:px-5 rounded-[4px] border flex items-center justify-center gap-1.5 text-[11px] sm:text-xs font-display font-semibold uppercase tracking-[0.05em] whitespace-nowrap transition-all cursor-pointer ${
                          active
                            ? 'bg-gradient-to-b from-[#173a4c] to-[#0f2532] border-[#66d4f5] text-[#f0faff] shadow-[0_0_12px_rgba(102,212,245,0.25)]'
                            : 'border-transparent text-[#94abc0] hover:text-[#eef5fb]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span>{sub.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* SUB-TAB 3.1: РУБАШКИ (1:1 with Image 3) */}
              {cosmeticSubTab === 'decks' && (
                <div className="flex-1 min-h-0 flex flex-col md:grid md:grid-cols-[290px_1fr] lg:grid-cols-[336px_1fr] landscape-sm:grid landscape-sm:grid-cols-[296px_1fr] gap-2 sm:gap-3 overflow-hidden">
                  {/* FIXED LEFT PREVIEW — NEVER SCROLLS */}
                  <div className="shrink-0 p-2.5 sm:p-3.5 landscape-sm:p-2 rounded-[6px] steel-recessed border-[#2e4356] flex flex-row md:flex-col landscape-sm:flex-row items-center md:justify-between gap-2.5 md:gap-2 landscape-sm:gap-2 md:h-full overflow-hidden text-left md:text-center landscape-sm:text-left">
                    <div className="hidden md:block landscape-sm:hidden space-y-0.5 shrink-0">
                      <div className="font-led text-[10px] uppercase tracking-[0.14em] text-[#7fd0ea]">
                        Выбранный облик
                      </div>
                      <h3 className="font-display text-base sm:text-lg font-bold uppercase text-[#eef5fb]">
                        {selectedBackSkin.name}
                      </h3>
                      <div className="text-[11px] text-[#9cb4c8]">
                        {SIDE_LABELS[selectedBackSkin.side]}
                      </div>
                    </div>

                    {/* Card back on holo glow */}
                    <div className="relative flex flex-col items-center justify-center shrink-0 py-1">
                      <div
                        aria-hidden="true"
                        className="absolute -bottom-1 w-24 h-4 rounded-full bg-[#38bdf8]/40 blur-md"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          sound.playSelect();
                          setInspectedCard({
                            card: sampleFactionCard,
                            mode: 'inspect',
                            ownerLabel: flipPreviewBack
                              ? selectedBackSkin.name
                              : sampleFactionCard.name,
                            isFaceDown: flipPreviewBack,
                            overrideBackSkinId: selectedBackSkin.id,
                          });
                        }}
                        title="Нажмите, чтобы посмотреть крупным планом"
                        className="group relative cursor-pointer transition-transform hover:scale-[1.03] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7fd0ea] rounded-xl"
                      >
                        <div className="hidden xl:block landscape-sm:hidden">
                          <CardView
                            card={sampleFactionCard}
                            size="md"
                            isFaceDown={flipPreviewBack}
                            overrideBackSkinId={selectedBackSkin.id}
                          />
                        </div>
                        <div className="xl:hidden landscape-sm:block">
                          <CardView
                            card={sampleFactionCard}
                            size="sm"
                            isFaceDown={flipPreviewBack}
                            overrideBackSkinId={selectedBackSkin.id}
                          />
                        </div>
                        <span className="pointer-events-none absolute top-1.5 right-1.5 z-20 w-6 h-6 rounded-[4px] bg-[#080f18]/85 border border-[#5bbbe0]/70 flex items-center justify-center text-[#9de6fc] opacity-80 group-hover:opacity-100 shadow-md">
                          <ZoomIn className="w-3.5 h-3.5" />
                        </span>
                      </button>
                    </div>

                    <div className="flex-1 md:flex-none landscape-sm:flex-1 min-w-0 w-full flex flex-col gap-1.5 sm:gap-2">
                      <div className="md:hidden landscape-sm:block">
                        <div className="font-led text-[9px] uppercase tracking-[0.12em] text-[#7fd0ea]">
                          {SIDE_LABELS[selectedBackSkin.side]}
                        </div>
                        <div className="font-display text-sm landscape-sm:text-xs font-bold uppercase text-[#eef5fb] truncate">
                          {selectedBackSkin.name}
                        </div>
                      </div>

                      <div className="hidden sm:block landscape-sm:hidden p-2 rounded-[4px] bg-[#0b131c] border border-[#27384a] text-[11px] text-[#9eb4c8] leading-snug line-clamp-2">
                        {selectedBackSkin.description}
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 w-full">
                        <GameButton
                          variant={
                            isBackEquipped
                              ? 'emerald'
                              : isBackUnlocked
                              ? 'primary'
                              : 'primary'
                          }
                          size="xs"
                          fullWidth
                          withOrnaments={!isBackEquipped}
                          disabled={
                            !isBackUnlocked &&
                            economy.credits < selectedBackSkin.price
                          }
                          onClick={() => {
                            sound.playSelect();
                            buyOrEquipCardBack(
                              selectedBackSkin.side,
                              selectedBackSkin.id
                            );
                          }}
                          className="min-h-[38px] landscape-sm:min-h-[32px]"
                        >
                          {isBackEquipped ? (
                            <span>Экипировано</span>
                          ) : isBackUnlocked ? (
                            <span>Экипировать</span>
                          ) : (
                            <>
                              <CreditHoloIcon className="w-3.5 h-2.5" />
                              <span>{selectedBackSkin.price}</span>
                            </>
                          )}
                        </GameButton>

                        <GameButton
                          variant="secondary"
                          size="xs"
                          fullWidth
                          onClick={() => {
                            sound.playUiClick();
                            setFlipPreviewBack((p) => !p);
                          }}
                          className="min-h-[38px] landscape-sm:min-h-[32px]"
                        >
                          <Eye className="w-3.5 h-3.5 text-[#7fd0ea]" />
                          <span>
                            {flipPreviewBack ? 'Лицо' : 'Рубашка'}
                          </span>
                        </GameButton>
                      </div>
                    </div>
                  </div>

                  {/* RIGHT LIST: FILTER FIXED + GRID SCROLLS */}
                  <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
                    {renderFactionFilterBar(backFilterSide, setBackFilterSide)}

                    <div className="flex-1 min-h-0 overflow-y-auto steel-scrollbar pr-0.5">
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {filteredCardBacks.map((skin) => {
                          const unlocked = economy.unlockedCardBacks.includes(
                            skin.id
                          );
                          const equipped =
                            economy.equippedCardBacksBySide[skin.side] ===
                            skin.id;
                          const active = selectedBackSkin.id === skin.id;

                          return (
                            <div
                              key={skin.id}
                              role="button"
                              tabIndex={0}
                              onClick={() => {
                                sound.playUiClick();
                                setPreviewBackId(skin.id);
                                setFlipPreviewBack(true);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  sound.playUiClick();
                                  setPreviewBackId(skin.id);
                                  setFlipPreviewBack(true);
                                }
                              }}
                              className={`group relative p-2 sm:p-2.5 landscape-sm:p-1.5 rounded-[6px] border flex flex-col items-center gap-1.5 landscape-sm:gap-1 text-center transition-all cursor-pointer ${
                                active
                                  ? 'bg-[#152d3e] border-[#76d2f0] shadow-[0_0_16px_rgba(118,210,240,0.28)]'
                                  : 'bg-[#0d141c] border-[#273747] hover:border-[#4c677f]'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  sound.playSelect();
                                  const factionCard =
                                    ALL_CARDS.find((c) => c.side === skin.side) ??
                                    ALL_CARDS[0];
                                  setInspectedCard({
                                    card: factionCard,
                                    mode: 'inspect',
                                    ownerLabel: skin.name,
                                    isFaceDown: true,
                                    overrideBackSkinId: skin.id,
                                  });
                                }}
                                title="Посмотреть рубашку крупным планом"
                                aria-label={`Посмотреть ${skin.name} крупным планом`}
                                className="absolute top-1.5 right-1.5 z-20 w-6 h-6 rounded-[4px] bg-[#080f18]/88 hover:bg-[#132638] border border-[#49637a] hover:border-[#7fd0ea] flex items-center justify-center text-[#9de6fc] opacity-75 group-hover:opacity-100 transition-opacity cursor-pointer"
                              >
                                <ZoomIn className="w-3.5 h-3.5" />
                              </button>
                              <img
                                src={skin.image}
                                alt={skin.name}
                                loading="eager"
                                decoding="async"
                                className="w-20 sm:w-24 landscape-sm:w-16 aspect-[811/1142] rounded-[4px] object-cover border border-[#3a4f63] shadow-md"
                              />
                              <div className="w-full min-w-0 space-y-0.5">
                                <div className="font-display text-xs sm:text-sm font-bold text-[#eef5fb] truncate">
                                  {skin.name}
                                </div>
                                <div className="text-[10px] text-[#94adc2] truncate">
                                  {SIDE_LABELS[skin.side]}
                                </div>
                              </div>
                              <div
                                className={`w-full py-1 px-2 rounded-[3px] border font-led text-[10px] font-bold flex items-center justify-center gap-1 ${
                                  equipped
                                    ? 'bg-[#102e23] border-[#34d399]/75 text-[#6ee7b7]'
                                    : unlocked
                                    ? 'bg-[#111d28] border-[#31485e] text-[#9de6fc]'
                                    : 'bg-[#0b1118] border-[#2b3b4c] text-[#f0ba73]'
                                }`}
                              >
                                {equipped ? (
                                  <>
                                    <Check className="w-3 h-3" />
                                    <span>Экипировано</span>
                                  </>
                                ) : unlocked ? (
                                  <span>Доступна</span>
                                ) : (
                                  <>
                                    <CreditHoloIcon className="w-3 h-2" />
                                    <span>{skin.price}</span>
                                  </>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* SUB-TAB 3.2: РАМКИ (Fixed Left Preview + Scrollable List) */}
              {cosmeticSubTab === 'frames' && (
                <div className="flex-1 min-h-0 flex flex-col md:grid md:grid-cols-[290px_1fr] lg:grid-cols-[336px_1fr] landscape-sm:grid landscape-sm:grid-cols-[296px_1fr] gap-2 sm:gap-3 overflow-hidden">
                  {/* FIXED PREVIEW — NEVER SCROLLS */}
                  <div className="shrink-0 p-3 sm:p-4 landscape-sm:p-2 rounded-[6px] steel-recessed border-[#2e4356] flex flex-row md:flex-col landscape-sm:flex-row items-center md:justify-between gap-3 md:gap-2 md:h-full overflow-hidden text-left md:text-center landscape-sm:text-left">
                    <div className="hidden md:block landscape-sm:hidden space-y-0.5">
                      <div className="font-led text-[10px] uppercase tracking-[0.14em] text-[#7fd0ea]">
                        Выбранная рамка
                      </div>
                      <h3 className="font-display text-lg font-bold uppercase text-[#eef5fb]">
                        {selectedFrame.name}
                      </h3>
                      <div className="text-xs text-[#9cb4c8]">
                        {selectedFrame.animated ? 'Анимированная' : 'Классическая'}
                      </div>
                    </div>

                    <div className="relative flex items-center justify-center py-2 landscape-sm:py-0 shrink-0">
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full bg-[#38bdf8]/25 blur-xl"
                      />
                      <ProfileFrameAvatar
                        avatarId={profile.avatarId}
                        frameId={selectedFrame.id}
                        size="lg"
                      />
                    </div>

                    <div className="flex-1 md:flex-none landscape-sm:flex-1 min-w-0 w-full flex flex-col gap-2">
                      <div className="md:hidden landscape-sm:block">
                        <div className="font-led text-[9px] uppercase tracking-[0.12em] text-[#7fd0ea]">
                          {selectedFrame.animated
                            ? 'Анимированная'
                            : 'Классическая'}
                        </div>
                        <div className="font-display text-sm landscape-sm:text-xs font-bold uppercase text-[#eef5fb] truncate">
                          {selectedFrame.name}
                        </div>
                      </div>

                      <GameButton
                        variant={
                          isFrameEquipped
                            ? 'emerald'
                            : isFrameUnlocked
                            ? 'primary'
                            : 'primary'
                        }
                        size="sm"
                        fullWidth
                        withOrnaments={!isFrameEquipped}
                        disabled={
                          !isFrameUnlocked &&
                          economy.credits < selectedFrame.price
                        }
                        onClick={() => {
                          sound.playSelect();
                          if (!isFrameUnlocked) {
                            const res = buyProfileFrame(
                              selectedFrame.id,
                              selectedFrame.price
                            );
                            if (res.ok)
                              onUpdateProfileFrame?.(selectedFrame.id);
                          } else {
                            onUpdateProfileFrame?.(selectedFrame.id);
                          }
                        }}
                        className="min-h-[40px] landscape-sm:min-h-[34px]"
                      >
                        {isFrameEquipped ? (
                          <span>Экипирована</span>
                        ) : isFrameUnlocked ? (
                          <span>Надеть рамку</span>
                        ) : (
                          <>
                            <CreditHoloIcon className="w-3.5 h-2.5" />
                            <span>Купить · {selectedFrame.price}</span>
                          </>
                        )}
                      </GameButton>
                    </div>
                  </div>

                  {/* SCROLLABLE FRAMES LIST ONLY */}
                  <div className="flex-1 min-h-0 overflow-y-auto steel-scrollbar pr-0.5">
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {PROFILE_FRAMES.map((frame) => {
                        const unlocked =
                          frame.price === 0 ||
                          economy.unlockedFrames.includes(frame.id);
                        const equipped = profile.frameId === frame.id;
                        const active = selectedFrame.id === frame.id;
                        return (
                          <button
                            key={frame.id}
                            type="button"
                            onClick={() => {
                              sound.playUiClick();
                              setSelectedFrameId(frame.id);
                            }}
                            className={`p-3 rounded-[6px] border flex flex-col items-center gap-2 text-center transition-all cursor-pointer ${
                              active
                                ? 'bg-[#152d3e] border-[#76d2f0] shadow-[0_0_16px_rgba(118,210,240,0.28)]'
                                : 'bg-[#0d141c] border-[#273747] hover:border-[#4c677f]'
                            }`}
                          >
                            <ProfileFrameAvatar
                              avatarId={profile.avatarId}
                              frameId={frame.id}
                              size="md"
                            />
                            <div className="w-full min-w-0 space-y-0.5">
                              <div className="font-display text-xs sm:text-sm font-bold text-[#eef5fb] truncate">
                                {frame.name}
                              </div>
                              <div className="text-[10px] text-[#94adc2]">
                                {frame.animated ? 'Анимированная' : 'Классическая'}
                              </div>
                            </div>
                            <div
                              className={`w-full py-1 px-2 rounded-[3px] border font-led text-[10px] font-bold flex items-center justify-center gap-1 ${
                                equipped
                                  ? 'bg-[#102e23] border-[#34d399]/75 text-[#6ee7b7]'
                                  : unlocked
                                  ? 'bg-[#111d28] border-[#31485e] text-[#9de6fc]'
                                  : 'bg-[#0b1118] border-[#2b3b4c] text-[#f0ba73]'
                              }`}
                            >
                              {equipped ? (
                                <>
                                  <Check className="w-3 h-3" />
                                  <span>Экипирована</span>
                                </>
                              ) : unlocked ? (
                                <span>Открыта</span>
                              ) : (
                                <>
                                  <CreditHoloIcon className="w-3 h-2" />
                                  <span>{frame.price}</span>
                                </>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* SUB-TAB 3.3: СТОЛЫ (Fixed Left Preview + Scrollable Arena Grid) */}
              {cosmeticSubTab === 'arenas' && (
                <div className="flex-1 min-h-0 flex flex-col md:grid md:grid-cols-[300px_1fr] lg:grid-cols-[348px_1fr] landscape-sm:grid landscape-sm:grid-cols-[296px_1fr] gap-2 sm:gap-3 overflow-hidden">
                  {/* FIXED ARENA PREVIEW — NEVER SCROLLS */}
                  <div className="shrink-0 p-2.5 sm:p-4 landscape-sm:p-2 rounded-[6px] steel-recessed border-[#2e4356] flex flex-row md:flex-col landscape-sm:flex-row items-center md:justify-between gap-2.5 md:gap-2 md:h-full overflow-hidden text-left md:text-center landscape-sm:text-left">
                    <div className="hidden md:block landscape-sm:hidden space-y-0.5">
                      <div className="font-led text-[10px] uppercase tracking-[0.14em] text-[#7fd0ea]">
                        Выбранный стол
                      </div>
                      <h3 className="font-display text-base sm:text-lg font-bold uppercase text-[#eef5fb]">
                        {selectedArena.name}
                      </h3>
                    </div>

                    <div className="relative w-32 sm:w-full landscape-sm:w-28 aspect-video rounded-[5px] overflow-hidden border border-[#3a5268] shrink-0">
                      <img
                        src={selectedArena.previewImage}
                        alt={selectedArena.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0"
                        style={{ background: selectedArena.overlayGradient }}
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0"
                        style={{
                          backgroundImage: `linear-gradient(${selectedArena.gridColor} 1px, transparent 1px), linear-gradient(90deg, ${selectedArena.gridColor} 1px, transparent 1px)`,
                          backgroundSize: '24px 24px',
                        }}
                      />
                    </div>

                    <div className="flex-1 md:flex-none landscape-sm:flex-1 min-w-0 w-full flex flex-col gap-1.5 sm:gap-2">
                      <div className="md:hidden landscape-sm:block">
                        <div className="font-display text-sm landscape-sm:text-xs font-bold uppercase text-[#eef5fb] truncate">
                          {selectedArena.name}
                        </div>
                      </div>

                      <p className="hidden sm:block landscape-sm:hidden text-[11px] text-[#9cb2c5] leading-snug line-clamp-2">
                        {selectedArena.description}
                      </p>

                      <GameButton
                        variant={isArenaEquipped ? 'emerald' : 'primary'}
                        size="sm"
                        fullWidth
                        withOrnaments={!isArenaEquipped}
                        disabled={
                          !isArenaOwned &&
                          economy.credits < selectedArena.price
                        }
                        onClick={() => {
                          sound.playSelect();
                          buyOrEquipArena(selectedArena.id);
                        }}
                        className="min-h-[38px] landscape-sm:min-h-[32px]"
                      >
                        {isArenaEquipped ? (
                          <span>Стол активен</span>
                        ) : isArenaOwned ? (
                          <span>Выбрать стол</span>
                        ) : (
                          <>
                            <CreditHoloIcon className="w-3.5 h-2.5" />
                            <span>Купить · {selectedArena.price}</span>
                          </>
                        )}
                      </GameButton>
                    </div>
                  </div>

                  {/* SCROLLABLE ARENA LIST ONLY */}
                  <div className="flex-1 min-h-0 overflow-y-auto steel-scrollbar pr-0.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {ARENA_SKINS.map((arena) => {
                        const owned = economy.unlockedArenas.includes(arena.id);
                        const equipped = economy.equippedArenaId === arena.id;
                        const active = previewArenaId === arena.id;
                        return (
                          <button
                            key={arena.id}
                            type="button"
                            onClick={() => {
                              sound.playUiClick();
                              setPreviewArenaId(arena.id);
                            }}
                            className={`p-2 rounded-[6px] border text-left flex flex-col gap-1.5 transition-all cursor-pointer ${
                              active
                                ? 'bg-[#162a39] border-[#7fd0ea] shadow-[0_0_14px_rgba(127,208,234,0.22)]'
                                : 'bg-[#0e151d] border-[#283848] hover:border-[#49637a]'
                            }`}
                          >
                            <div className="relative w-full h-24 sm:h-28 landscape-sm:h-16 rounded-[4px] overflow-hidden border border-[#2e4052]">
                              <img
                                src={arena.previewImage}
                                alt={arena.name}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                              <div
                                aria-hidden="true"
                                className="absolute inset-0"
                                style={{ background: arena.overlayGradient }}
                              />
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-display text-xs sm:text-sm font-semibold text-[#eef5fb] truncate">
                                {arena.name}
                              </span>
                              <span className="text-[11px] font-led text-[#9de6fc] shrink-0 flex items-center gap-1">
                                {equipped ? (
                                  <span className="text-[#5ce6b0]">Активен</span>
                                ) : owned ? (
                                  'Открыт'
                                ) : (
                                  <>
                                    <CreditHoloIcon className="w-3 h-2" />
                                    <span>{arena.price}</span>
                                  </>
                                )}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 4: ПИТОМЦЫ (1:1 with Image 4 — Fixed Preview + Scroll List) */}
          {/* ============================================================== */}
          {activeSection === 'pets' && (
            <div className="flex-1 min-h-0 flex flex-col md:grid md:grid-cols-[290px_1fr] lg:grid-cols-[336px_1fr] landscape-sm:grid landscape-sm:grid-cols-[296px_1fr] gap-2 sm:gap-3 overflow-hidden">
              {/* FIXED PREVIEW PANEL — NEVER SCROLLS */}
              <div className="shrink-0 p-2.5 sm:p-4 landscape-sm:p-2 rounded-[6px] bg-gradient-to-b from-[#0b131d]/95 via-[#080e16] to-[#060a10] border border-[#2b4054] flex flex-row md:flex-col landscape-sm:flex-row items-center md:justify-between gap-2.5 md:gap-2 landscape-sm:gap-2 md:h-full overflow-hidden text-left md:text-center landscape-sm:text-left">
                <div className="hidden md:block landscape-sm:hidden space-y-0.5 shrink-0">
                  <div className="font-led text-[10px] uppercase tracking-[0.14em] text-[#7fd0ea]">
                    Выбранный питомец
                  </div>
                  <h3 className="font-display text-base sm:text-lg font-bold uppercase text-[#eef5fb] truncate max-w-[270px]">
                    {selectedPet.name}
                  </h3>
                  <div
                    className="font-led text-[10px] uppercase tracking-[0.08em]"
                    style={{ color: selectedPet.accentHex }}
                  >
                    {SIDE_LABELS[selectedPet.side]} ·{' '}
                    {selectedPet.rarity === 'rare' ? 'Редкий' : 'Обычный'}
                  </div>
                </div>

                {/* Desktop 3D Holo Podium; Mobile/Landscape Compact Avatar */}
                <div className="hidden md:flex landscape-sm:hidden items-center justify-center shrink-0">
                  <PetHoloPodium
                    petId={selectedPet.id}
                    size="menu"
                    isHologram={!isPetOwned}
                    visualState={petTestPlaying ? 'attack' : 'idle'}
                    compact
                  />
                </div>
                <div className="md:hidden landscape-sm:flex relative flex items-center justify-center shrink-0 px-1">
                  <div
                    aria-hidden="true"
                    className="absolute -bottom-0.5 w-16 h-3 rounded-full bg-[#38bdf8]/40 blur-sm"
                  />
                  <PetAvatar
                    petId={selectedPet.id}
                    size="md"
                    isHologram={!isPetOwned}
                    visualState={petTestPlaying ? 'attack' : 'idle'}
                  />
                </div>

                <div className="flex-1 md:flex-none landscape-sm:flex-1 min-w-0 w-full flex flex-col gap-1.5 sm:gap-2">
                  <div className="md:hidden landscape-sm:block">
                    <div
                      className="font-led text-[9px] uppercase tracking-[0.08em]"
                      style={{ color: selectedPet.accentHex }}
                    >
                      {SIDE_LABELS[selectedPet.side]} ·{' '}
                      {selectedPet.rarity === 'rare' ? 'Редкий' : 'Обычный'}
                    </div>
                    <div className="font-display text-sm landscape-sm:text-xs font-bold uppercase text-[#eef5fb] truncate">
                      {selectedPet.name}
                    </div>
                  </div>

                  <div className="w-full px-2 py-1.5 landscape-sm:py-1 rounded-[4px] bg-[#0c141d]/95 border border-[#26384a] text-[10px] sm:text-[11px] text-[#d5e4f0] leading-tight">
                    <Zap className="w-3 h-3 inline mr-1 text-[#f0ba73]" />
                    {selectedPet.battleEffectLabel}
                  </div>

                  <div className="flex items-center gap-1.5 w-full">
                    <GameButton
                      variant={isPetEquipped ? 'emerald' : 'primary'}
                      size="xs"
                      fullWidth
                      withOrnaments={!isPetEquipped}
                      disabled={
                        !isPetOwned && economy.credits < selectedPet.price
                      }
                      onClick={() => {
                        sound.playSelect();
                        buyOrEquipPet(selectedPet.id);
                      }}
                      className="min-h-[38px] landscape-sm:min-h-[32px]"
                    >
                      {isPetEquipped ? (
                        <span>Экипирован</span>
                      ) : isPetOwned ? (
                        <span>Экипировать</span>
                      ) : (
                        <>
                          <CreditHoloIcon className="w-3.5 h-2.5" />
                          <span>Купить · {selectedPet.price}</span>
                        </>
                      )}
                    </GameButton>

                    <GameButton
                      variant="secondary"
                      size="xs"
                      onClick={handleTriggerPetTest}
                      className="min-h-[38px] landscape-sm:min-h-[32px] shrink-0"
                    >
                      <Zap className="w-3.5 h-3.5 text-[#7fd0ea]" />
                      <span>Тест</span>
                    </GameButton>
                  </div>
                </div>
              </div>

              {/* RIGHT LIST: FACTION FILTER FIXED + PET GRID SCROLLS */}
              <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
                {renderFactionFilterBar(petFilterSide, setPetFilterSide)}

                <div className="flex-1 min-h-0 overflow-y-auto steel-scrollbar pr-0.5">
                  <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {filteredPets.map((pet) => {
                      const owned = economy.unlockedPets.includes(pet.id);
                      const equipped = economy.equippedPetId === pet.id;
                      const active = selectedPet.id === pet.id;
                      return (
                        <button
                          key={pet.id}
                          type="button"
                          onClick={() => {
                            sound.playUiClick();
                            setSelectedPetId(pet.id);
                          }}
                          className={`p-2.5 sm:p-3 rounded-[6px] border flex flex-col items-center justify-between gap-1.5 text-center transition-all cursor-pointer ${
                            active
                              ? 'bg-[#162d3e] border-[#76d2f0] shadow-[0_0_16px_rgba(118,210,240,0.28)]'
                              : 'bg-[#0d141c] border-[#273747] hover:border-[#4c677f]'
                          }`}
                        >
                          <PetAvatar
                            petId={pet.id}
                            size="md"
                            isHologram={!owned}
                            className="w-16 h-16 sm:w-20 sm:h-20 landscape-sm:w-14 landscape-sm:h-14 shrink-0"
                          />

                          <div className="w-full min-w-0 space-y-0.5">
                            <div
                              className="text-[9px] sm:text-[10px] font-led uppercase truncate"
                              style={{ color: pet.accentHex }}
                            >
                              {SIDE_LABELS[pet.side]} ·{' '}
                              {pet.rarity === 'rare' ? 'Редк.' : 'Обыч.'}
                            </div>
                            <div className="font-display text-xs sm:text-sm font-bold text-[#eef5fb] leading-tight line-clamp-2">
                              {pet.name}
                            </div>
                          </div>

                          <div
                            className={`w-full py-1 px-2 rounded-[3px] border font-led text-[10px] font-bold flex items-center justify-center gap-1 ${
                              equipped
                                ? 'bg-[#102e23] border-[#34d399]/75 text-[#6ee7b7]'
                                : owned
                                ? 'bg-[#111d28] border-[#31485e] text-[#9de6fc]'
                                : 'bg-[#0b1118] border-[#2b3b4c] text-[#f0ba73]'
                            }`}
                          >
                            {equipped ? (
                              <>
                                <Check className="w-3 h-3" />
                                <span>Экипирован</span>
                              </>
                            ) : owned ? (
                              <span>В коллекции</span>
                            ) : (
                              <>
                                <CreditHoloIcon className="w-3 h-2" />
                                <span>{pet.price}</span>
                              </>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* AMETHYST TOP-UP OVERLAY (Opened by "+" button on Amethysts) */}
        {showAmethystModal && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Пополнение аметистов"
            onClick={() => setShowAmethystModal(false)}
            className="absolute inset-0 z-40 bg-[#04070c]/88 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-5"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-4xl max-h-full steel-plate rounded-[6px] overflow-hidden flex flex-col border border-[#6e40a3]"
            >
              <div className="shrink-0 px-3.5 sm:px-5 py-2.5 bg-gradient-to-b from-[#231438] via-[#170e26] to-[#100a1a] border-b border-[#4c2e73] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AmethystIcon className="w-5 h-5" />
                  <h4 className="font-display text-sm sm:text-base font-bold uppercase tracking-[0.06em] text-[#f5e8ff]">
                    Кристаллы Аметиста
                  </h4>
                </div>
                <GameButton
                  variant="secondary"
                  size="xs"
                  onClick={() => {
                    sound.playUiClick();
                    setShowAmethystModal(false);
                  }}
                >
                  <X className="w-4 h-4" />
                </GameButton>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto steel-scrollbar p-3 sm:p-4 space-y-3">
                {amethystNotice && (
                  <div className="px-3 py-1.5 rounded-[4px] bg-[#163626] border border-[#5ce6b0]/70 text-xs font-semibold text-[#bbf7d0] text-center">
                    {amethystNotice}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                  {AMETHYST_PACKS.map((pack) => (
                    <div
                      key={pack.id}
                      className={`p-3 rounded-[6px] border flex flex-col justify-between gap-2.5 ${
                        pack.highlight
                          ? 'bg-gradient-to-b from-[#231238] via-[#170c26] to-[#10091a] border-[#a855f7]/80 shadow-[0_0_20px_rgba(168,85,247,0.2)]'
                          : 'bg-[#0e141d] border-[#313e52]'
                      }`}
                    >
                      <div className="text-center space-y-0.5">
                        <div className="text-[10px] font-led uppercase tracking-wider text-[#d8b4fe]">
                          {pack.bonusLabel
                            ? `Выгода ${pack.bonusLabel}`
                            : 'Базовый набор'}
                        </div>
                        <div className="font-display text-xs sm:text-sm font-bold uppercase text-[#f3e8ff]">
                          {pack.title}
                        </div>
                      </div>

                      <div className="py-1 flex flex-col items-center gap-1">
                        <div className="w-12 h-12 rounded-full bg-[#2a1442]/80 border border-[#c084fc]/45 flex items-center justify-center">
                          <AmethystIcon className="w-7 h-7" />
                        </div>
                        <div className="font-led text-lg font-extrabold text-[#f5d0fe] tabular-nums">
                          {pack.amethysts.toLocaleString('ru-RU')}
                        </div>
                      </div>

                      <GameButton
                        variant={pack.highlight ? 'primary' : 'secondary'}
                        size="xs"
                        fullWidth
                        withOrnaments={pack.highlight}
                        onClick={() => handleBuyAmethystPack(pack.id)}
                      >
                        <span>{pack.priceRub} ₽ · Получить</span>
                      </GameButton>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* DROP ODDS MODAL */}
        {showOddsModal && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Шанс выпадения карт из сундука"
            onClick={() => setShowOddsModal(false)}
            className="absolute inset-0 z-40 bg-[#04070c]/88 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-5"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-4xl max-h-full steel-plate rounded-[6px] overflow-hidden flex flex-col border border-[#4a6680]"
            >
              <div className="shrink-0 px-3.5 sm:px-5 py-2.5 bg-gradient-to-b from-[#1e2d3b] via-[#131d27] to-[#0e151d] border-b border-[#34485c] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Percent className="w-4 h-4 text-[#7fd0ea] shrink-0" />
                  <h4 className="font-display text-sm sm:text-base font-bold uppercase tracking-[0.06em] text-[#eef5fb] truncate">
                    Шанс выпадения · {chestPool.length} карт (
                    {CHEST_DROP_CHANCE_PCT}% каждая)
                  </h4>
                </div>
                <GameButton
                  variant="secondary"
                  size="xs"
                  onClick={() => {
                    sound.playUiClick();
                    setShowOddsModal(false);
                  }}
                >
                  <X className="w-4 h-4" />
                </GameButton>
              </div>

              <div className="shrink-0 px-3 sm:px-4 pt-2.5 flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: `Все (${chestPool.length})` },
                    { id: 'resistance', label: 'Сопротивление' },
                    { id: 'dark_side', label: 'Тёмная сторона' },
                    { id: 'cyber_aliens', label: 'Киберпришельцы' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      sound.playUiClick();
                      setOddsSideFilter(f.id);
                    }}
                    className={`px-2.5 py-1 rounded-[4px] border text-[11px] font-display uppercase tracking-[0.05em] cursor-pointer ${
                      oddsSideFilter === f.id
                        ? 'bg-[#173344] border-[#7fd0ea] text-white'
                        : 'bg-[#0e151d] border-[#293949] text-[#92a9bd] hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto steel-scrollbar p-3 sm:p-4 space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
                  {filteredOddsCards.map((card) => {
                    const unlocked = isCardUnlocked(economy, card.id);
                    const st = getCardStyleState(economy, card.id);
                    const req = getRequiredCopiesForNextLevel(st.level);
                    const tierMeta = CARD_STYLE_TIERS[st.tier];
                    const liveInit = getCardInitiativeForTier(card, st.tier);
                    return (
                      <div
                        key={card.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          sound.playUiClick();
                          setShowOddsModal(false);
                          setSelectedCardId(card.id);
                          setCardFilterSide(card.side);
                          setPreviewLevel(null);
                          setPreviewSkinId(null);
                          setActiveSection('cards');
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            sound.playUiClick();
                            setShowOddsModal(false);
                            setSelectedCardId(card.id);
                            setCardFilterSide(card.side);
                            setPreviewLevel(null);
                            setPreviewSkinId(null);
                            setActiveSection('cards');
                          }
                        }}
                        className={`group relative p-2 rounded-[5px] bg-[#0d151e] hover:bg-[#152434] border border-[#2a3b4c] hover:border-[#79cce8] transition-all flex flex-col items-center gap-1 cursor-pointer text-center ${
                          !unlocked ? 'opacity-65' : ''
                        }`}
                      >
                        <div className="w-full flex items-center justify-between text-[10px] font-led px-0.5">
                          <span className="text-[#7fd0ea]">
                            {CHEST_DROP_CHANCE_PCT}%
                          </span>
                          <span className="text-[#f0ba73]">⚡{liveInit}</span>
                        </div>
                        <div className={`relative ${!unlocked ? 'grayscale-[55%]' : ''}`}>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              sound.playSelect();
                              setInspectedCard({
                                card,
                                mode: 'inspect',
                                overrideTier: st.tier,
                                overrideSkinId: st.equippedSkinId,
                              });
                            }}
                            title="Посмотреть карту крупным планом"
                            aria-label={`Посмотреть ${card.name} крупным планом`}
                            className="absolute top-1 right-1 z-20 w-5 h-5 rounded-[3px] bg-[#080f18]/88 hover:bg-[#132638] border border-[#49637a] hover:border-[#7fd0ea] flex items-center justify-center text-[#9de6fc] opacity-75 group-hover:opacity-100 transition-opacity cursor-pointer"
                          >
                            <ZoomIn className="w-3 h-3" />
                          </button>
                          <CardView card={card} size="sm" />
                        </div>
                        <div className="w-full min-w-0">
                          <div className="font-display text-xs font-semibold text-[#eef5fb] truncate">
                            {card.name}
                          </div>
                          <div
                            className="text-[10px] font-led"
                            style={{
                              color: unlocked
                                ? tierMeta.accentColor
                                : '#f0ba73',
                            }}
                          >
                            {!unlocked
                              ? 'Не открыта'
                              : req !== null
                              ? `Ур. ${st.level}/4 · ${st.copies}/${req}`
                              : 'Ур. 4/4 · Макс.'}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="px-3 py-2 rounded-[4px] bg-[#0b1219] border border-[#273848] text-[11px] text-[#9db4c8] text-center">
                  Первое выпадение открывает карту (Ур. 1). Ур. 2: 2 копии +{' '}
                  {CARD_LEVEL_UPGRADE_CREDITS[1]} кр., Ур. 3: 4 копии +{' '}
                  {CARD_LEVEL_UPGRADE_CREDITS[2]} кр., Ур. 4: 8 копий +{' '}
                  {CARD_LEVEL_UPGRADE_CREDITS[3]} кр.
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <CardInspectModal
        inspectState={inspectedCard}
        zIndexClassName="z-[90]"
        onClose={() => setInspectedCard(null)}
      />
    </div>
  );
};
