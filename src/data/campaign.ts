import { CampaignChapterId, CardDefinition, CardSide } from '../types/game';
import { getCardById } from './cards';
import { CAMPAIGN_MAP_BACKGROUND } from './backgrounds';
import type { CombatArchetype } from '../utils/sound';
import type { ComicSfxTone, ComicVfxPreset } from '../components/ComicVfxLayer';

import campaignIntroImg from '../assets/images/campaign_intro_demon_1795176357695.jpg';
import campaignOfficerImg from '../assets/images/campaign_officer_portrait_1795176356525.jpg';
import campaignVampireImg from '../assets/images/campaign_vampire_portrait_1795176356500.jpg';
import campaignDemonImg from '../assets/images/campaign_demon_portrait_1795176356891.jpg';
import campaignNecromancerImg from '../assets/images/campaign_necromancer_portrait_1795770410892.jpg';
import campaignWitchImg from '../assets/images/mentor_dark_witch_1796413429716.jpg';
import campaignVictoryImg from '../assets/images/campaign_victory_finale_1795176358585.jpg';
import campaignPeaceImg from '../assets/images/campaign_peace_rebuilding_1795704728148.jpg';
import campaignBlackoutImg from '../assets/images/campaign_world_blackout_1795704729488.jpg';
import darkPortalImg from '../assets/images/dark_portal_opening_1795770408792.jpg';
import darkReserveMarchImg from '../assets/images/dark_citadel_reserve_march_1795770409213.jpg';
import darkCitadelArtilleryImg from '../assets/images/dark_citadel_ruins_artillery_1795770409182.jpg';
import darkFourSurvivorsImg from '../assets/images/dark_four_survivors_1795770409788.jpg';

export const CAMPAIGN_INTRO_IMAGE = campaignIntroImg;
export const CAMPAIGN_OFFICER_PORTRAIT = campaignOfficerImg;
export const CAMPAIGN_VAMPIRE_PORTRAIT = campaignVampireImg;
export const CAMPAIGN_DEMON_PORTRAIT = campaignDemonImg;
export const CAMPAIGN_NECROMANCER_PORTRAIT = campaignNecromancerImg;
export const CAMPAIGN_WITCH_PORTRAIT = campaignWitchImg;
export const CAMPAIGN_VICTORY_IMAGE = campaignVictoryImg;
export const CAMPAIGN_PEACE_IMAGE = campaignPeaceImg;
export const CAMPAIGN_BLACKOUT_IMAGE = campaignBlackoutImg;
export const DARK_PORTAL_IMAGE = darkPortalImg;
export const DARK_RESERVE_MARCH_IMAGE = darkReserveMarchImg;
export const DARK_CITADEL_ARTILLERY_IMAGE = darkCitadelArtilleryImg;
export const DARK_RUINS_ARTILLERY_IMAGE = darkCitadelArtilleryImg;
export const DARK_FOUR_SURVIVORS_IMAGE = darkFourSurvivorsImg;

export type CampaignMilestoneTag =
  | 'normal'
  | 'elite'
  | 'vampire'
  | 'boss'
  | 'demon'
  | 'portal'
  | 'garrison'
  | 'ghost'
  | 'stealth'
  | 'escort'
  | 'base_defense'
  | 'blitz';

export interface ComicPanelDef {
  id: string;
  image: string;
  caption?: string;
  speechInPanel?: string;
  accentTone?: 'resistance' | 'dark' | 'warning';
  imageFit?: 'cover' | 'contain';
  vfx?: ComicVfxPreset;
  sfxText?: string;
  sfxTone?: ComicSfxTone;
  sfxPosition?: 'top-right' | 'top-left' | 'bottom-right';
  shakeOnEnter?: boolean;
}

export interface CampaignDialogueLine {
  id: string;
  speakerName: string;
  speakerRole: string;
  portraitImage: string;
  text: string;
  tone?: 'resistance' | 'dark' | 'warning';
  sceneImage?: string;
  featuredCardIds?: string[];
  comicPanels?: ComicPanelDef[];
  comicVfx?: ComicVfxPreset;
  comicSfx?: string;
  comicSfxTone?: ComicSfxTone;
  comicShake?: boolean;
  comicSound?: CombatArchetype;
}

export interface CampaignReinforcementEvent {
  triggerOnRound: number;
  title: string;
  message: string;
  cardIds: string[];
  dialogue?: CampaignDialogueLine[];
}

export interface CampaignStageConfig {
  id: number;
  side: CardSide;
  chapterId: CampaignChapterId;
  actTitle: string;
  title: string;
  countryName?: string;
  enemyName: string;
  enemySide: CardSide;
  milestoneTag: CampaignMilestoneTag;
  mapPosition: { x: number; y: number };
  officerBriefing: string;
  specialNote?: string;
  playerCardIds: string[];
  enemyCardIds: string[];
  mandatoryPlayerCardId?: string;
  predeployedAllyCardIds?: string[];
  preBattleDialogue?: CampaignDialogueLine[];
  reinforcementEvent?: CampaignReinforcementEvent;
  enemyReinforcementEvent?: CampaignReinforcementEvent;
  preferredBotSchemes?: string[];
  firstRoundBotCardIds?: string[];
  scriptedBotRounds?: Record<number, string[]>;
}

export interface CampaignProgress {
  completedStages: {
    resistance: number[];
    dark_side: number[];
    cyber_aliens?: number[];
  };
  completedWorldStages: {
    resistance: number[];
    dark_side: number[];
    cyber_aliens?: number[];
  };
  hasSeenResistancePrologue: boolean;
  hasSeenWorldPrologue: boolean;
  hasSeenDarkPrologue: boolean;
  hasSeenDarkWorldPrologue: boolean;
}

const CAMPAIGN_STORAGE_KEY = 'card_battle_campaign_progress_v2';

let remoteCampaignMode = false;
let serverHydratedCampaign: CampaignProgress | null = null;
let campaignSyncHook: ((progress: CampaignProgress) => void) | null = null;

export function setRemoteCampaignMode(enabled: boolean): void {
  remoteCampaignMode = enabled;
}

export function setCampaignSyncHook(hook: ((progress: CampaignProgress) => void) | null): void {
  campaignSyncHook = hook;
}

export function createEmptyCampaignProgress(): CampaignProgress {
  return {
    completedStages: {
      resistance: [],
      dark_side: [],
    },
    completedWorldStages: {
      resistance: [],
      dark_side: [],
    },
    hasSeenResistancePrologue: false,
    hasSeenWorldPrologue: false,
    hasSeenDarkPrologue: false,
    hasSeenDarkWorldPrologue: false,
  };
}

function sanitizeStageList(val: unknown): number[] {
  if (!Array.isArray(val)) return [];
  const nums = val
    .map((n) => (typeof n === 'number' ? Math.floor(n) : NaN))
    .filter((n) => Number.isFinite(n) && n >= 1 && n <= 20);
  return Array.from(new Set(nums)).sort((a, b) => a - b);
}

export function hydrateCampaignProgress(raw: unknown): CampaignProgress {
  const empty = createEmptyCampaignProgress();
  if (!raw || typeof raw !== 'object') {
    serverHydratedCampaign = empty;
    return empty;
  }
  const parsed = raw as Partial<CampaignProgress>;
  const normalized: CampaignProgress = {
    completedStages: {
      resistance: sanitizeStageList(parsed.completedStages?.resistance),
      dark_side: sanitizeStageList(parsed.completedStages?.dark_side),
    },
    completedWorldStages: {
      resistance: sanitizeStageList(parsed.completedWorldStages?.resistance),
      dark_side: sanitizeStageList(parsed.completedWorldStages?.dark_side),
    },
    hasSeenResistancePrologue: Boolean(parsed.hasSeenResistancePrologue),
    hasSeenWorldPrologue: Boolean(parsed.hasSeenWorldPrologue),
    hasSeenDarkPrologue: Boolean(parsed.hasSeenDarkPrologue),
    hasSeenDarkWorldPrologue: Boolean(parsed.hasSeenDarkWorldPrologue),
  };
  serverHydratedCampaign = normalized;
  return normalized;
}

export function loadCampaignProgress(): CampaignProgress {
  if (remoteCampaignMode && serverHydratedCampaign) {
    return {
      completedStages: {
        resistance: [...serverHydratedCampaign.completedStages.resistance],
        dark_side: [...serverHydratedCampaign.completedStages.dark_side],
      },
      completedWorldStages: {
        resistance: [...serverHydratedCampaign.completedWorldStages.resistance],
        dark_side: [...serverHydratedCampaign.completedWorldStages.dark_side],
      },
      hasSeenResistancePrologue: serverHydratedCampaign.hasSeenResistancePrologue,
      hasSeenWorldPrologue: serverHydratedCampaign.hasSeenWorldPrologue,
      hasSeenDarkPrologue: serverHydratedCampaign.hasSeenDarkPrologue,
      hasSeenDarkWorldPrologue: serverHydratedCampaign.hasSeenDarkWorldPrologue,
    };
  }
  if (typeof window === 'undefined') return createEmptyCampaignProgress();
  try {
    const raw = window.localStorage.getItem(CAMPAIGN_STORAGE_KEY);
    if (!raw) return createEmptyCampaignProgress();
    return hydrateCampaignProgress(JSON.parse(raw));
  } catch {
    return createEmptyCampaignProgress();
  }
}

export function saveCampaignProgress(progress: CampaignProgress): CampaignProgress {
  const normalized = hydrateCampaignProgress(progress);
  if (remoteCampaignMode) {
    serverHydratedCampaign = normalized;
  } else if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CAMPAIGN_STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // ignore
    }
  }
  campaignSyncHook?.(normalized);
  return normalized;
}

export function resetAllCampaignProgress(): CampaignProgress {
  return saveCampaignProgress(createEmptyCampaignProgress());
}

export const RESISTANCE_PROLOGUE_DIALOGUE: CampaignDialogueLine[] = [
  {
    id: 'res_pro_1',
    speakerName: 'Полковник Воронцов',
    speakerRole: 'Командир сектора обороны',
    portraitImage: CAMPAIGN_OFFICER_PORTRAIT,
    text: 'Разлом прорван по всему восточному периметру. Из портала хлынули отряды Тёмной стороны.',
    tone: 'resistance',
    sceneImage: CAMPAIGN_INTRO_IMAGE,
    comicVfx: 'portal_breach',
    comicSound: 'artillery',
  },
  {
    id: 'res_pro_2',
    speakerName: 'Полковник Воронцов',
    speakerRole: 'Командир сектора обороны',
    portraitImage: CAMPAIGN_OFFICER_PORTRAIT,
    text: 'Мы должны удержать рубеж, отбить промзону и дойти до самой Цитадели Бездны, чтобы закрыть портал!',
    tone: 'resistance',
    sceneImage: CAMPAIGN_MAP_BACKGROUND,
  },
];

export const RESISTANCE_FINALE_DIALOGUE: CampaignDialogueLine[] = [
  {
    id: 'res_fin_1',
    speakerName: 'Полковник Воронцов',
    speakerRole: 'Командир сектора обороны',
    portraitImage: CAMPAIGN_OFFICER_PORTRAIT,
    text: 'Демон повержен! Портал Цитадели рушится под огнём нашей артиллерии — город свободен!',
    tone: 'resistance',
    sceneImage: CAMPAIGN_VICTORY_IMAGE,
    comicVfx: 'victory_triumph',
    comicSfx: 'ПОБЕДА!',
    comicSfxTone: 'electric',
    comicSound: 'artillery',
  },
];

export const WORLD_PROLOGUE_DIALOGUE: CampaignDialogueLine[] = [
  {
    id: 'world_pro_1',
    speakerName: 'Полковник Воронцов',
    speakerRole: 'Глобальный штаб Сопротивления',
    portraitImage: CAMPAIGN_OFFICER_PORTRAIT,
    text: 'На орбите замечен флот Кибер-Пришельцев! Их маяки и остатки культов бьют по столицам мира.',
    tone: 'warning',
    sceneImage: CAMPAIGN_BLACKOUT_IMAGE,
    comicVfx: 'global_blackout',
    comicSound: 'lightning',
  },
];

export const WORLD_FINALE_DIALOGUE: CampaignDialogueLine[] = [
  {
    id: 'world_fin_1',
    speakerName: 'Полковник Воронцов',
    speakerRole: 'Глобальный штаб Сопротивления',
    portraitImage: CAMPAIGN_OFFICER_PORTRAIT,
    text: 'Орбитальный узел подавлен. Земля отстояла небо — города возвращаются к мирной жизни!',
    tone: 'resistance',
    sceneImage: CAMPAIGN_PEACE_IMAGE,
  },
];

export const DARK_PROLOGUE_DIALOGUE: CampaignDialogueLine[] = [
  {
    id: 'dark_pro_1',
    speakerName: 'Ведьма Моргана',
    speakerRole: 'Вестница Бездны',
    portraitImage: CAMPAIGN_WITCH_PORTRAIT,
    text: 'Врата открыты! Легионы Тьмы вступают на земли людей — пусть стальные заставы сгорят дотла.',
    tone: 'dark',
    sceneImage: DARK_PORTAL_IMAGE,
    comicVfx: 'demon_invasion',
    comicSound: 'arcane_ritual',
  },
];

export const DARK_FINALE_DIALOGUE: CampaignDialogueLine[] = [
  {
    id: 'dark_fin_1',
    speakerName: 'Архидемон Разлома',
    speakerRole: 'Повелитель Бездны',
    portraitImage: CAMPAIGN_DEMON_PORTRAIT,
    text: 'Цитадель людей пала! Знамя Бездны реет над развалинами их штаба.',
    tone: 'dark',
    sceneImage: DARK_CITADEL_ARTILLERY_IMAGE,
    comicVfx: 'artillery_citadel_strike',
    comicSfx: 'ТРИУМФ!',
    comicSfxTone: 'fire',
  },
];

export const DARK_WORLD_PROLOGUE_DIALOGUE: CampaignDialogueLine[] = [
  {
    id: 'dark_world_1',
    speakerName: 'Некромант',
    speakerRole: 'Совет Бездны',
    portraitImage: CAMPAIGN_NECROMANCER_PORTRAIT,
    text: 'С орбиты спустились стальные пришельцы. Мир принадлежит нам — сотрём их флот с лица Земли!',
    tone: 'dark',
    sceneImage: DARK_RESERVE_MARCH_IMAGE,
  },
];

export const DARK_WORLD_FINALE_DIALOGUE: CampaignDialogueLine[] = [
  {
    id: 'dark_world_fin_1',
    speakerName: 'Архидемон Разлома',
    speakerRole: 'Повелитель Бездны',
    portraitImage: CAMPAIGN_DEMON_PORTRAIT,
    text: 'Земля и орбита покорены. Ни люди, ни машины не посмеют бросить нам вызов!',
    tone: 'dark',
    sceneImage: CAMPAIGN_BLACKOUT_IMAGE,
  },
];

export function buildMidBattleComicDialogue(
  stage: CampaignStageConfig,
  eventKind: 'player_reinforcement' | 'enemy_ambush' | CardSide,
  isEnemyAmbush = false
): CampaignDialogueLine[] {
  const ambush = eventKind === 'enemy_ambush' || isEnemyAmbush || eventKind === 'dark_side';
  return [
    {
      id: `mid_${stage.id}_${ambush ? 'ambush' : 'reinf'}`,
      speakerName: ambush ? 'Передовой отряд Тьмы' : 'Подкрепление штаба',
      speakerRole: `Этап ${stage.id}: ${stage.title}`,
      portraitImage: ambush ? CAMPAIGN_WITCH_PORTRAIT : CAMPAIGN_OFFICER_PORTRAIT,
      text: ambush
        ? 'Из портала прорвались свежие силы противника — приготовьтесь к контратаке!'
        : 'Союзное подкрепление прибыло на передовую и вступает в бой!',
      tone: ambush ? 'dark' : 'resistance',
      sceneImage: ambush ? DARK_RESERVE_MARCH_IMAGE : DARK_FOUR_SURVIVORS_IMAGE,
      comicVfx: ambush ? 'enemy_ambush' : 'reinforcement_drop',
      comicSound: 'artillery',
    },
  ];
}

const CITADEL_MAP_POINTS: { x: number; y: number }[] = [
  { x: 12, y: 82 },
  { x: 20, y: 74 },
  { x: 29, y: 80 },
  { x: 38, y: 72 },
  { x: 48, y: 76 },
  { x: 58, y: 69 },
  { x: 68, y: 75 },
  { x: 78, y: 67 },
  { x: 72, y: 55 },
  { x: 60, y: 52 },
  { x: 48, y: 48 },
  { x: 36, y: 52 },
  { x: 24, y: 44 },
  { x: 20, y: 31 },
  { x: 31, y: 24 },
  { x: 43, y: 28 },
  { x: 56, y: 22 },
  { x: 67, y: 28 },
  { x: 77, y: 19 },
  { x: 86, y: 12 },
];

const WORLD_MAP_POINTS: { x: number; y: number; country: string }[] = [
  { x: 18, y: 42, country: 'США' },
  { x: 21, y: 28, country: 'Канада' },
  { x: 24, y: 55, country: 'Мексика' },
  { x: 32, y: 68, country: 'Бразилия' },
  { x: 30, y: 81, country: 'Аргентина' },
  { x: 46, y: 30, country: 'Великобритания' },
  { x: 50, y: 36, country: 'Франция' },
  { x: 53, y: 31, country: 'Германия' },
  { x: 55, y: 42, country: 'Италия' },
  { x: 54, y: 53, country: 'Египет' },
  { x: 56, y: 74, country: 'ЮАР' },
  { x: 62, y: 24, country: 'Россия' },
  { x: 65, y: 43, country: 'Иран' },
  { x: 71, y: 50, country: 'Индия' },
  { x: 76, y: 38, country: 'Китай' },
  { x: 82, y: 35, country: 'Корея' },
  { x: 86, y: 37, country: 'Япония' },
  { x: 79, y: 60, country: 'Индонезия' },
  { x: 83, y: 75, country: 'Австралия' },
  { x: 50, y: 14, country: 'Орбита' },
];

const RESISTANCE_BASE_POOL = [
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
];

const DARK_BASE_POOL = [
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
  'abnormal_lightning',
];

const CYBER_POOL = [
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
  'orbital_laser',
];

function buildStagePool(base: string[], extras: string[], count: number): string[] {
  const combined = Array.from(new Set([...extras, ...base]));
  return combined.slice(0, count);
}

const RESISTANCE_CITADEL_TITLES = [
  'КПП Восточный',
  'Старый вокзал',
  'Разведка промзоны',
  'Тёмный перекрёсток',
  'Баррикады на мосту',
  'Оборона электростанции',
  'Прорыв тумана',
  'Штурм госпиталя',
  'Заражённый квартал',
  'Линия огня',
  'Застава №4',
  'Осада бункера',
  'Подземный тоннель',
  'Кровавая ночь',
  'Замок вампиров',
  'Высота 204',
  'Бастион веры',
  'Пепельный мост',
  'Врата Цитадели',
  'Трон Демона',
];

const RESISTANCE_CITADEL_STAGES: CampaignStageConfig[] = RESISTANCE_CITADEL_TITLES.map(
  (title, idx) => {
    const id = idx + 1;
    const pos = CITADEL_MAP_POINTS[idx];
    const milestoneTag: CampaignMilestoneTag =
      id === 20
        ? 'demon'
        : id === 15
        ? 'vampire'
        : id % 5 === 0
        ? 'boss'
        : id % 3 === 0
        ? 'elite'
        : 'normal';

    const playerExtras: string[] = [];
    if (id > 3) playerExtras.push('pickup_truck');
    if (id > 6) playerExtras.push('engineer');
    if (id > 9) playerExtras.push('jet_aviation');
    if (id > 12) playerExtras.push('call_reserves');
    if (id > 15) playerExtras.push('battle_church');
    if (id > 17) playerExtras.push('cold_calculation');
    if (id > 19) playerExtras.push('exo_squad');

    const enemyExtras: string[] = [];
    if (id >= 4) enemyExtras.push('gargoyle');
    if (id >= 8) enemyExtras.push('abnormal_lightning', 'old_wizard');
    if (id >= 12) enemyExtras.push('hypnosis', 'plague');
    if (id >= 15) enemyExtras.push('vampire', 'astral_hunter');
    if (id >= 18) enemyExtras.push('ghost');
    if (id === 20) enemyExtras.push('demon');

    return {
      id,
      side: 'resistance',
      chapterId: 'citadel',
      actTitle: `Глава I · ${id <= 5 ? 'Акт I' : id <= 10 ? 'Акт II' : id <= 15 ? 'Акт III' : 'Акт IV'}`,
      title,
      enemyName: id === 20 ? 'Архидемон Бездны' : id === 15 ? 'Князь Ночи' : `Авангард Тьмы #${id}`,
      enemySide: 'dark_side',
      milestoneTag,
      mapPosition: pos,
      officerBriefing:
        id === 20
          ? 'Мы у самого трона Демона. Используйте Боевую церковь и Снайпера, чтобы сорвать его планы.'
          : `Сектор «${title}». Закрепите позиции и измотайте ударный отряд противника.`,
      specialNote:
        id === 10
          ? 'Враг активно применяет заклинания контроля — Священник или Прогрессивная наука помогут удержать строй.'
          : undefined,
      playerCardIds: buildStagePool(RESISTANCE_BASE_POOL, playerExtras, Math.min(18, 9 + Math.floor(id / 2))),
      enemyCardIds: buildStagePool(DARK_BASE_POOL, enemyExtras, Math.min(18, 8 + Math.floor(id / 2))),
    };
  }
);

const DARK_CITADEL_TITLES = [
  'Врата Разлома',
  'Дозорный пост',
  'Захват склада',
  'Ночная засада',
  'Мост Сопротивления',
  'Подавление ПВО',
  'Штурм гарнизона',
  'Пламя на заводе',
  'Зачистка квартала',
  'Перелом фронта',
  'Рубеж танков',
  'Взятие госпиталя',
  'Темнота в туннелях',
  'Падение заставы',
  'Владыка Ночи',
  'Штурм батарей',
  'Сокрушение церкви',
  'Кольцо осады',
  'Штаб Сопротивления',
  'Последний бастион',
];

const DARK_CITADEL_STAGES: CampaignStageConfig[] = DARK_CITADEL_TITLES.map((title, idx) => {
  const id = idx + 1;
  const pos = CITADEL_MAP_POINTS[19 - idx];
  const milestoneTag: CampaignMilestoneTag =
    id === 20
      ? 'boss'
      : id === 15
      ? 'vampire'
      : id % 5 === 0
      ? 'elite'
      : 'normal';

  const playerExtras: string[] = [];
  if (id > 2) playerExtras.push('gargoyle');
  if (id > 5) playerExtras.push('abnormal_lightning');
  if (id > 7) playerExtras.push('old_wizard');
  if (id > 10) playerExtras.push('hypnosis');
  if (id > 12) playerExtras.push('plague');
  if (id > 15) playerExtras.push('vampire');
  if (id > 17) playerExtras.push('astral_hunter');
  if (id > 19) playerExtras.push('ghost');

  const enemyExtras: string[] = [];
  if (id >= 4) enemyExtras.push('pickup_truck', 'engineer');
  if (id >= 9) enemyExtras.push('jet_aviation', 'call_reserves');
  if (id >= 14) enemyExtras.push('battle_church', 'exo_squad');
  if (id >= 18) enemyExtras.push('war_robots');

  return {
    id,
    side: 'dark_side',
    chapterId: 'citadel',
    actTitle: `Поход Тьмы · ${id <= 5 ? 'Акт I' : id <= 10 ? 'Акт II' : id <= 15 ? 'Акт III' : 'Акт IV'}`,
    title,
    enemyName: id === 20 ? 'Генерал Сопротивления' : `Гарнизон людей #${id}`,
    enemySide: 'resistance',
    milestoneTag,
    mapPosition: pos,
    officerBriefing:
      id === 20
        ? 'Последний укрепрайон людей перед нами. Сотрите их тяжёлую технику в пыль!'
        : `Узел обороны «${title}». Разбейте строй людей с помощью вирусов и проклятий.`,
    playerCardIds: buildStagePool(DARK_BASE_POOL, playerExtras, Math.min(18, 9 + Math.floor(id / 2))),
    enemyCardIds: buildStagePool(RESISTANCE_BASE_POOL, enemyExtras, Math.min(18, 8 + Math.floor(id / 2))),
  };
});

const RESISTANCE_WORLD_STAGES: CampaignStageConfig[] = WORLD_MAP_POINTS.map((pt, idx) => {
  const id = idx + 1;
  return {
    id,
    side: 'resistance',
    chapterId: 'world',
    actTitle: 'Карта мира',
    title: `Освобождение: ${pt.country}`,
    countryName: pt.country,
    enemyName: id === 20 ? 'Флагман Кибер-Роя' : `Десант Роя (${pt.country})`,
    enemySide: 'cyber_aliens',
    milestoneTag: id === 20 ? 'boss' : id % 5 === 0 ? 'elite' : 'normal',
    mapPosition: { x: pt.x, y: pt.y },
    officerBriefing: `Прорыв инопланетного десанта в регионе ${pt.country}. Освободите сектор!`,
    playerCardIds: buildStagePool(
      RESISTANCE_BASE_POOL,
      ['pickup_truck', 'engineer', 'jet_aviation', 'battle_church', 'exo_squad', 'war_robots'],
      15
    ),
    enemyCardIds: buildStagePool(CYBER_POOL, [], Math.min(15, 10 + Math.floor(id / 3))),
  };
});

const DARK_WORLD_STAGES: CampaignStageConfig[] = WORLD_MAP_POINTS.map((pt, idx) => {
  const id = idx + 1;
  return {
    id,
    side: 'dark_side',
    chapterId: 'world',
    actTitle: 'Карта мира',
    title: `Захват: ${pt.country}`,
    countryName: pt.country,
    enemyName: id === 20 ? 'Кибер-Матрица Орбиты' : `Аванпост Роя (${pt.country})`,
    enemySide: 'cyber_aliens',
    milestoneTag: id === 20 ? 'boss' : id % 5 === 0 ? 'elite' : 'normal',
    mapPosition: { x: pt.x, y: pt.y },
    officerBriefing: `Инопланетные машины закрепились в точке «${pt.country}». Уничтожьте их!`,
    playerCardIds: buildStagePool(
      DARK_BASE_POOL,
      ['gargoyle', 'old_wizard', 'hypnosis', 'plague', 'vampire', 'demon'],
      15
    ),
    enemyCardIds: buildStagePool(CYBER_POOL, [], Math.min(15, 10 + Math.floor(id / 3))),
  };
});

export function getCampaignStagesBySide(
  side: CardSide,
  chapterId: CampaignChapterId = 'citadel'
): CampaignStageConfig[] {
  if (side === 'dark_side') {
    return chapterId === 'world' ? DARK_WORLD_STAGES : DARK_CITADEL_STAGES;
  }
  return chapterId === 'world' ? RESISTANCE_WORLD_STAGES : RESISTANCE_CITADEL_STAGES;
}

export function getCampaignStage(
  side: CardSide,
  stageId: number,
  chapterId: CampaignChapterId = 'citadel'
): CampaignStageConfig | undefined {
  return getCampaignStagesBySide(side, chapterId).find((s) => s.id === stageId);
}

export function isCampaignStageUnlocked(
  stageId: number,
  completedStageIds: number[]
): boolean {
  if (stageId <= 1) return true;
  return completedStageIds.includes(stageId - 1);
}

export function isWorldCampaignUnlocked(
  progress: CampaignProgress,
  side: CardSide
): boolean {
  const completed =
    side === 'dark_side'
      ? progress.completedStages.dark_side
      : progress.completedStages.resistance;
  return completed.includes(20);
}

export function getActiveUncompletedStageId(
  stages: CampaignStageConfig[],
  completedStageIds: number[]
): number {
  const next = stages.find((s) => !completedStageIds.includes(s.id));
  return next ? next.id : stages[stages.length - 1]?.id ?? 1;
}

export function resolveCampaignCards(cardIds: string[]): CardDefinition[] {
  const cards: CardDefinition[] = [];
  for (const id of cardIds) {
    const c = getCardById(id);
    if (c) cards.push(c);
  }
  return cards;
}
