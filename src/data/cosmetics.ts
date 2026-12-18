import { CardSide } from '../types/game';
import { getCardById } from './cards';

import altTankImg from '../assets/images/alt_tank_armata_cutout.png';
import altExoSquadBmpCamoImg from '../assets/images/alt_exo_squad_bmp_camo_1797316754266.jpg';
import altWarRobotsImg from '../assets/images/elite_war_robots_1797588267925.jpg';
import altBattleChurchImg from '../assets/images/alt_battle_church_1797586971801.jpg';
import altMedicImg from '../assets/images/elite_medic_full_1797588267519.jpg';
import altVampireImg from '../assets/images/alt_vampire_1796538471846.jpg';
import altDemonImg from '../assets/images/alt_demon_1796538473493.jpg';
import altGhostImg from '../assets/images/elite_fear_within_1797588270674.jpg';
import altOldWizardImg from '../assets/images/alt_old_wizard_1797586972224.jpg';
import altAstralHunterImg from '../assets/images/elite_dark_stalker_1797588272885.jpg';
import altCyberCommanderImg from '../assets/images/alt_cyber_commander_1796538470113.jpg';
import altPhaseScoutImg from '../assets/images/alt_phase_scout_1796538470485.jpg';
import altOrbitalKnightImg from '../assets/images/alt_orbital_knight_1797586972427.jpg';
import altHeavyAutomatonImg from '../assets/images/elite_heavy_automaton_1797588271444.jpg';
import altScannerHunterImg from '../assets/images/elite_scanner_hunter_1797588271023.jpg';

import resDefaultBackImg from '../assets/images/resistance_card_back_seamless_1795180642698.jpg';
import resChromeBackImg from '../assets/images/card_back_res_chrome_1796590345050.jpg';
import resGoldBackImg from '../assets/images/card_back_res_gold_1796590346222.jpg';
import darkDefaultBackImg from '../assets/images/dark_side_card_back_seamless_1795180642859.jpg';
import darkObsidianBackImg from '../assets/images/card_back_dark_obsidian_1796590344857.jpg';
import darkEclipseBackImg from '../assets/images/card_back_dark_eclipse_1796590346008.jpg';
import cyberDefaultBackImg from '../assets/images/cyber_card_back_1796303691335.jpg';
import cyberHexBackImg from '../assets/images/card_back_cyber_hex_1796590345199.jpg';
import cyberPrismBackImg from '../assets/images/card_back_cyber_prism_1796590345517.jpg';

import arenaOrbitalBgImg from '../assets/background/background_1.jpg';
import arenaAbyssBgImg from '../assets/images/battlefield_dark_side_bg_1796390796169.jpg';
import arenaCyberBgImg from '../assets/images/battlefield_cyber_aliens_bg_1796390797098.jpg';

export type CardLevel = 1 | 2 | 3 | 4;
export type CardStyleTier = 0 | 1 | 2 | 3 | 4;
export type PetBattleEffectKind = 'none' | 'dark_fireball' | 'cyber_flyby' | 'heli_salvo';

export const FACTION_CHEST_AMETHYST_COST = 60;
export const CHEST_SKIP_AMETHYST_COST = 25;

export const CARD_LEVEL_REQUIRED_COPIES: Record<1 | 2 | 3, number> = {
  1: 2,
  2: 4,
  3: 8,
};

export const CARD_LEVEL_UPGRADE_CREDITS: Record<1 | 2 | 3, number> = {
  1: 200,
  2: 600,
  3: 1200,
};

export const CHEST_CARD_IDS: string[] = [
  // Resistance
  'sniper',
  'scientist',
  'drone_squad',
  'priest',
  'evacuation',
  'army',
  'policeman',
  'medic',
  'jammer',
  'progressive_science',
  'seer',
  'heli_aviation',
  'flashbang',
  'prayer',
  'tank',
  'pickup_truck',
  'engineer',
  'jet_aviation',
  'call_reserves',
  'battle_church',
  'cold_calculation',
  'exo_squad',
  'war_robots',
  // Dark Side
  'parasite',
  'rabid_dogs',
  'dark_veil',
  'witch',
  'great_terror',
  'energy_storm',
  'terrible_disease',
  'dark_sapper',
  'conjurer',
  'necromancer',
  'natural_disaster',
  'ball_lightning',
  'zombie',
  'stone_golem',
  'gargoyle',
  'abnormal_lightning',
  'old_wizard',
  'hypnosis',
  'plague',
  'vampire',
  'astral_hunter',
  'ghost',
  'demon',
  // Cyber Aliens
  'orbital_knight',
  'shuttle_dreadnought',
  'cyber_commander',
  'mechanical_scarab',
  'steel_arachnid',
  'heavy_automaton',
  'siege_drone',
  'synthetic_infiltrator',
  'plasma_turret',
  'recovery_core',
  'scanner_hunter',
  'neuro_jammer',
  'phase_scout',
  'drop_beacon',
  'magnetic_anomaly',
  'orbital_laser',
  'gravity_pulse',
  'emp_storm',
  'spatial_shift',
  'quantum_constructor',
  'cascade_breach',
  'giant_hunter',
];

export function cardLevelToStyleTier(level: CardLevel): CardStyleTier {
  if (level <= 1) return 0;
  if (level === 2) return 2;
  if (level === 3) return 3;
  return 4;
}

export function styleTierToCardLevel(tier: CardStyleTier): CardLevel {
  if (tier <= 0) return 1;
  if (tier <= 2) return 2;
  if (tier === 3) return 3;
  return 4;
}

export interface CardStyleTierMeta {
  tier: CardStyleTier;
  name: string;
  shortLabel: string;
  frameLabel: string;
  accentHex: string;
  accentColor: string;
  glowRgba: string;
  badgeBg: string;
  borderGradient: string;
  upgradeCost: number;
  hasAnimatedShimmer: boolean;
  hasCrownBadge: boolean;
  unlockLevel: CardLevel;
}

export const CARD_STYLE_TIERS: CardStyleTierMeta[] = [
  {
    tier: 0,
    name: 'Базовый стандарт',
    shortLabel: 'Ур. 1',
    frameLabel: 'Стандартная рамка',
    accentHex: '#94a3b8',
    accentColor: '#94a3b8',
    glowRgba: 'rgba(148,163,184,0.22)',
    badgeBg: '#1c242e',
    borderGradient: 'from-[#64748b] via-[#334155] to-[#1e293b]',
    upgradeCost: 0,
    hasAnimatedShimmer: false,
    hasCrownBadge: false,
    unlockLevel: 1,
  },
  {
    tier: 1,
    name: 'Усиленный контур',
    shortLabel: 'Ур. 2',
    frameLabel: 'Титановая окантовка',
    accentHex: '#cbd5e1',
    accentColor: '#cbd5e1',
    glowRgba: 'rgba(203,213,225,0.35)',
    badgeBg: '#27313d',
    borderGradient: 'from-[#e2e8f0] via-[#94a3b8] to-[#334155]',
    upgradeCost: 800,
    hasAnimatedShimmer: false,
    hasCrownBadge: false,
    unlockLevel: 2,
  },
  {
    tier: 2,
    name: 'Титановая броня',
    shortLabel: 'Ур. 2',
    frameLabel: 'Серебряная рамка II',
    accentHex: '#dce8f3',
    accentColor: '#dce8f3',
    glowRgba: 'rgba(220,232,243,0.45)',
    badgeBg: '#2a3947',
    borderGradient: 'from-[#f1f5f9] via-[#94a3b8] to-[#1e293b]',
    upgradeCost: 1600,
    hasAnimatedShimmer: false,
    hasCrownBadge: false,
    unlockLevel: 2,
  },
  {
    tier: 3,
    name: 'Неоновый резонанс',
    shortLabel: 'Ур. 3',
    frameLabel: 'Неоновая рамка III',
    accentHex: '#5ce1e6',
    accentColor: '#5ce1e6',
    glowRgba: 'rgba(92,225,230,0.55)',
    badgeBg: '#133247',
    borderGradient: 'from-[#7dd3fc] via-[#0284c7] to-[#0c2d42]',
    upgradeCost: 3500,
    hasAnimatedShimmer: true,
    hasCrownBadge: false,
    unlockLevel: 3,
  },
  {
    tier: 4,
    name: 'Легендарное золото',
    shortLabel: 'Ур. 4',
    frameLabel: 'Золотая королевская рамка IV',
    accentHex: '#fbbf24',
    accentColor: '#fbbf24',
    glowRgba: 'rgba(251,191,36,0.65)',
    badgeBg: '#422c0c',
    borderGradient: 'from-[#fde68a] via-[#f59e0b] to-[#78350f]',
    upgradeCost: 6500,
    hasAnimatedShimmer: true,
    hasCrownBadge: true,
    unlockLevel: 4,
  },
];

export interface AltArtOption {
  cardId: string;
  title: string;
  subtitle: string;
  image: string;
  amethystPrice: number;
}

export const ALT_ART_CATALOG: AltArtOption[] = [
  {
    cardId: 'tank',
    title: 'Танк «Армата»',
    subtitle: 'Тяжёлый штурмовой образец',
    image: altTankImg,
    amethystPrice: 120,
  },
  {
    cardId: 'exo_squad',
    title: 'Экзо-отряд «БМП Камуфляж»',
    subtitle: 'Боевой выход на броне БМП',
    image: altExoSquadBmpCamoImg,
    amethystPrice: 120,
  },
  {
    cardId: 'war_robots',
    title: 'Штурмовой легион «Титан»',
    subtitle: 'Тяжёлый прорыв руин',
    image: altWarRobotsImg,
    amethystPrice: 160,
  },
  {
    cardId: 'battle_church',
    title: 'Крестовый бастион',
    subtitle: 'Пылающий собор ордена',
    image: altBattleChurchImg,
    amethystPrice: 130,
  },
  {
    cardId: 'medic',
    title: 'Полевой ангел',
    subtitle: 'Фронтовая санитарка',
    image: altMedicImg,
    amethystPrice: 110,
  },
  {
    cardId: 'vampire',
    title: 'Князь ночи',
    subtitle: 'Багровая цитадель',
    image: altVampireImg,
    amethystPrice: 140,
  },
  {
    cardId: 'demon',
    title: 'Архидемон Разлома',
    subtitle: 'Владыка огненных врат',
    image: altDemonImg,
    amethystPrice: 160,
  },
  {
    cardId: 'ghost',
    title: 'Страх внутри',
    subtitle: 'Кошмар из глубин разума',
    image: altGhostImg,
    amethystPrice: 130,
  },
  {
    cardId: 'old_wizard',
    title: 'Архимаг пустоты',
    subtitle: 'Хранитель древних рун',
    image: altOldWizardImg,
    amethystPrice: 120,
  },
  {
    cardId: 'astral_hunter',
    title: 'Следопыт тьмы',
    subtitle: 'Клинки астральной бездны',
    image: altAstralHunterImg,
    amethystPrice: 130,
  },
  {
    cardId: 'cyber_commander',
    title: 'Спектральный командор',
    subtitle: 'Кибер-протокол «Омега»',
    image: altCyberCommanderImg,
    amethystPrice: 140,
  },
  {
    cardId: 'phase_scout',
    title: 'Фазовый призрак',
    subtitle: 'Стелс-разведка орбиты',
    image: altPhaseScoutImg,
    amethystPrice: 110,
  },
  {
    cardId: 'orbital_knight',
    title: 'Страж орбиты',
    subtitle: 'Квантовый паладин Роя',
    image: altOrbitalKnightImg,
    amethystPrice: 140,
  },
  {
    cardId: 'heavy_automaton',
    title: 'Осадный джаггернаут',
    subtitle: 'Титановая броня серии X',
    image: altHeavyAutomatonImg,
    amethystPrice: 120,
  },
  {
    cardId: 'scanner_hunter',
    title: 'Спектр-снайпер',
    subtitle: 'Орбитальный перехват',
    image: altScannerHunterImg,
    amethystPrice: 130,
  },
];

export interface CardSkinOption {
  id: string;
  title: string;
  rarityLabel: string;
  image?: string;
  amethystPrice: number;
  usesBlankAltFrame?: boolean;
}

export function getAltArtForCard(cardId: string): AltArtOption | undefined {
  return ALT_ART_CATALOG.find((a) => a.cardId === cardId);
}

export function getCardSkins(cardId: string, _side?: CardSide): CardSkinOption[] {
  const card = getCardById(cardId);
  const skins: CardSkinOption[] = [
    {
      id: 'base',
      title: 'Штатный облик',
      rarityLabel: 'Стандарт',
      image: card?.image,
      amethystPrice: 0,
      usesBlankAltFrame: false,
    },
  ];

  const alt = getAltArtForCard(cardId);
  if (alt) {
    skins.push({
      id: `${cardId}_elite`,
      title: alt.title,
      rarityLabel: 'Элитный',
      image: alt.image,
      amethystPrice: alt.amethystPrice,
      usesBlankAltFrame: true,
    });
  }

  return skins;
}

export function getCardSkinById(
  cardId: string,
  skinId?: string,
  side?: CardSide
): CardSkinOption {
  const skins = getCardSkins(cardId, side);
  return skins.find((s) => s.id === skinId) ?? skins[0];
}

export interface CardBackSkin {
  id: string;
  side: CardSide;
  name: string;
  description: string;
  image: string;
  price: number;
}

export const CARD_BACK_SKINS: CardBackSkin[] = [
  {
    id: 'res_default',
    side: 'resistance',
    name: 'Знамя Сопротивления',
    description: 'Классическая тактическая рубашка бойцов Сопротивления.',
    image: resDefaultBackImg,
    price: 0,
  },
  {
    id: 'res_chrome',
    side: 'resistance',
    name: 'Титановый бастион',
    description: 'Усиленная броневая панель с холодным металлическим отблеском.',
    image: resChromeBackImg,
    price: 900,
  },
  {
    id: 'res_gold',
    side: 'resistance',
    name: 'Золотой штандарт',
    description: 'Парадная офицерская рубашка с золотой эмблемой штаба.',
    image: resGoldBackImg,
    price: 1600,
  },
  {
    id: 'dark_default',
    side: 'dark_side',
    name: 'Печать Бездны',
    description: 'Штатная руническая рубашка легионов Тёмной стороны.',
    image: darkDefaultBackImg,
    price: 0,
  },
  {
    id: 'dark_obsidian',
    side: 'dark_side',
    name: 'Обсидиановый алтарь',
    description: 'Высеченная из вулканического стекла пластина с тлеющими рунами.',
    image: darkObsidianBackImg,
    price: 900,
  },
  {
    id: 'dark_eclipse',
    side: 'dark_side',
    name: 'Кровавое затмение',
    description: 'Ритуальная рубашка верховных магов под багровым затмением.',
    image: darkEclipseBackImg,
    price: 1600,
  },
  {
    id: 'cyber_default',
    side: 'cyber_aliens',
    name: 'Матрица Роя',
    description: 'Базовый голографический контур Кибер-Пришельцев.',
    image: cyberDefaultBackImg,
    price: 0,
  },
  {
    id: 'cyber_hex',
    side: 'cyber_aliens',
    name: 'Квантовая решётка',
    description: 'Гексагональная защитная матрица с бирюзовой телеметрией.',
    image: cyberHexBackImg,
    price: 900,
  },
  {
    id: 'cyber_prism',
    side: 'cyber_aliens',
    name: 'Орбитальная призма',
    description: 'Элитная преломляющая оболочка флагманского узла Роя.',
    image: cyberPrismBackImg,
    price: 1600,
  },
];

export function getCardBackSkinById(skinId?: string): CardBackSkin | undefined {
  if (!skinId) return undefined;
  return CARD_BACK_SKINS.find((s) => s.id === skinId);
}

export interface ArenaSkin {
  id: string;
  name: string;
  description: string;
  previewImage: string;
  overlayGradient: string;
  gridColor: string;
  price: number;
  isAutoFaction?: boolean;
}

export const ARENA_SKINS: ArenaSkin[] = [
  {
    id: 'auto_faction',
    name: 'Фракционный штаб',
    description: 'Поле боя автоматически подстраивается под выбранную фракцию.',
    previewImage: arenaOrbitalBgImg,
    overlayGradient: 'linear-gradient(180deg, rgba(8,14,22,0.22) 0%, rgba(5,9,15,0.45) 100%)',
    gridColor: 'rgba(94, 211, 243, 0.08)',
    price: 0,
    isAutoFaction: true,
  },
  {
    id: 'orbital_bastion',
    name: 'Рубеж обороны',
    description: 'Укреплённый командный периметр с холодной тактической сеткой.',
    previewImage: arenaOrbitalBgImg,
    overlayGradient: 'radial-gradient(circle at 50% 45%, rgba(30,90,120,0.18), rgba(6,10,16,0.68))',
    gridColor: 'rgba(104, 214, 245, 0.11)',
    price: 1200,
  },
  {
    id: 'abyss_citadel',
    name: 'Разлом Бездны',
    description: 'Раскалённый базальтовый пол под багровым свечением портала.',
    previewImage: arenaAbyssBgImg,
    overlayGradient: 'radial-gradient(circle at 50% 45%, rgba(165,36,44,0.22), rgba(10,5,7,0.7))',
    gridColor: 'rgba(239, 98, 92, 0.11)',
    price: 1400,
  },
  {
    id: 'cyber_nexus',
    name: 'Орбитальный Нексус',
    description: 'Квантовая платформа инопланетного флота на орбите Земли.',
    previewImage: arenaCyberBgImg,
    overlayGradient: 'radial-gradient(circle at 50% 45%, rgba(28,175,130,0.22), rgba(5,12,11,0.7))',
    gridColor: 'rgba(67, 232, 179, 0.12)',
    price: 1600,
  },
];

export function getArenaSkinById(arenaId?: string): ArenaSkin {
  return ARENA_SKINS.find((a) => a.id === arenaId) ?? ARENA_SKINS[0];
}

export interface PetDefinition {
  id: string;
  side: CardSide;
  name: string;
  rarity: 'common' | 'rare';
  accentHex: string;
  price: number;
  battleEffectKind: PetBattleEffectKind;
  battleEffectLabel: string;
}

export const PETS_CATALOG: PetDefinition[] = [
  {
    id: 'res_scout_drone',
    side: 'resistance',
    name: 'Дрон-разведчик',
    rarity: 'common',
    accentHex: '#67e8f9',
    price: 800,
    battleEffectKind: 'none',
    battleEffectLabel: 'Тактический импульс разведки',
  },
  {
    id: 'res_attack_heli',
    side: 'resistance',
    name: 'Ударный мини-вертолёт',
    rarity: 'rare',
    accentHex: '#38bdf8',
    price: 2200,
    battleEffectKind: 'heli_salvo',
    battleEffectLabel: 'Ракетный залп по арене',
  },
  {
    id: 'dark_imp_familiar',
    side: 'dark_side',
    name: 'Бес-фамильяр',
    rarity: 'common',
    accentHex: '#f87171',
    price: 800,
    battleEffectKind: 'none',
    battleEffectLabel: 'Тёмный оскал и искры',
  },
  {
    id: 'dark_fire_ifrit',
    side: 'dark_side',
    name: 'Огненный ифрит',
    rarity: 'rare',
    accentHex: '#fb923c',
    price: 2200,
    battleEffectKind: 'dark_fireball',
    battleEffectLabel: 'Огненный шар Бездны',
  },
  {
    id: 'cyber_scarab_bot',
    side: 'cyber_aliens',
    name: 'Кибер-скарабей',
    rarity: 'common',
    accentHex: '#34d399',
    price: 800,
    battleEffectKind: 'none',
    battleEffectLabel: 'Квантовый сигнал Роя',
  },
  {
    id: 'cyber_strike_drone',
    side: 'cyber_aliens',
    name: 'Орбитальный перехватчик',
    rarity: 'rare',
    accentHex: '#10b981',
    price: 2200,
    battleEffectKind: 'cyber_flyby',
    battleEffectLabel: 'Сверхзвуковой пролёт через стол',
  },
];

export function getPetById(petId?: string | null): PetDefinition | undefined {
  if (!petId) return undefined;
  return PETS_CATALOG.find((p) => p.id === petId);
}

export interface AmethystPack {
  id: string;
  title: string;
  amethysts: number;
  priceRub: number;
  bonusLabel?: string;
  highlight?: boolean;
}

export const AMETHYST_PACKS: AmethystPack[] = [
  {
    id: 'pack_60',
    title: 'Горсть осколков',
    amethysts: 60,
    priceRub: 99,
  },
  {
    id: 'pack_180',
    title: 'Кошель офицера',
    amethysts: 180,
    priceRub: 249,
    bonusLabel: '+20%',
  },
  {
    id: 'pack_450',
    title: 'Тактический кейс',
    amethysts: 450,
    priceRub: 549,
    bonusLabel: '+35%',
    highlight: true,
  },
  {
    id: 'pack_1000',
    title: 'Хранилище Разлома',
    amethysts: 1000,
    priceRub: 1090,
    bonusLabel: '+50%',
  },
  {
    id: 'pack_2400',
    title: 'Цитадель Аметиста',
    amethysts: 2400,
    priceRub: 2290,
    bonusLabel: '+75%',
    highlight: true,
  },
];
