import { ALL_CARDS, getCardById } from '../data/cards';
import {
  RESISTANCE_CARD_BACK,
  DARK_SIDE_CARD_BACK,
  CYBER_ALIENS_CARD_BACK,
  MYSTERY_CARD_BACK,
} from '../data/cardBacks';
import {
  BATTLEFIELD_BACKGROUNDS_BY_SIDE,
  START_MENU_BACKGROUND,
  CAMPAIGN_MAP_BACKGROUND,
  WORLD_MAP_BACKGROUND,
} from '../data/backgrounds';
import {
  ALT_ART_CATALOG,
  ARENA_SKINS,
  CARD_BACK_SKINS,
} from '../data/cosmetics';
import { PET_ARTWORK_MAP } from '../components/PetAvatar';
import {
  CAMPAIGN_INTRO_IMAGE,
  CAMPAIGN_OFFICER_PORTRAIT,
  CAMPAIGN_VAMPIRE_PORTRAIT,
  CAMPAIGN_DEMON_PORTRAIT,
  CAMPAIGN_NECROMANCER_PORTRAIT,
  CAMPAIGN_WITCH_PORTRAIT,
  CAMPAIGN_VICTORY_IMAGE,
  CAMPAIGN_PEACE_IMAGE,
  CAMPAIGN_BLACKOUT_IMAGE,
  DARK_PORTAL_IMAGE,
  DARK_RESERVE_MARCH_IMAGE,
  DARK_CITADEL_ARTILLERY_IMAGE,
  DARK_FOUR_SURVIVORS_IMAGE,
} from '../data/campaign';
import balaclavaSoldierImg from '../assets/images/avatar_balaclava_soldier_1796506330017.jpg';
import cyberCommanderImg from '../assets/images/avatar_cyber_commander_1796506330095.jpg';
import conjurerImg from '../assets/images/avatar_conjurer_1796506331551.jpg';
import menuModeBattleImg from '../assets/images/menu_mode_battle_1796506331513.jpg';
import menuModeMayhemImg from '../assets/images/menu_mode_mayhem_1796506332919.jpg';
import menuModeDeckImg from '../assets/images/menu_mode_deck_1796506333154.jpg';
import trainingMentorImg from '../assets/images/mentor_church_warrior_1796413428927.jpg';
import shopPackIconImg from '../assets/images/shop_pack_icon_1796507672879.jpg';
import dailyChestIconImg from '../assets/images/daily_chest_icon_1796507673438.jpg';
import { CardDefinition } from '../types/game';

/**
 * Retains decoded HTMLImageElement instances so the browser keeps
 * card bitmaps warm in memory and avoids multi-second decode stalls
 * when cards flip face-up or appear for the first time.
 */
const retainedImages = new Map<string, HTMLImageElement>();
const inFlightLoads = new Map<string, Promise<void>>();

export interface AssetPreloadProgress {
  loaded: number;
  total: number;
  percent: number;
  phaseLabel: string;
  isComplete: boolean;
}

const IMAGE_LOAD_TIMEOUT_MS = 12000;
const FONT_LOAD_TIMEOUT_MS = 2500;

export function preloadImageUrl(url: string): Promise<void> {
  if (!url || typeof window === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve();
  }

  if (retainedImages.has(url)) {
    return Promise.resolve();
  }

  const existing = inFlightLoads.get(url);
  if (existing) {
    return existing;
  }

  const promise = new Promise<void>((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    let settled = false;

    const finish = (keepRetained: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      if (keepRetained) {
        retainedImages.set(url, img);
      }
      inFlightLoads.delete(url);
      resolve();
    };

    const timeoutId = window.setTimeout(() => {
      finish(false);
    }, IMAGE_LOAD_TIMEOUT_MS);

    img.onload = () => {
      if (typeof img.decode === 'function') {
        img
          .decode()
          .then(() => finish(true))
          .catch(() => finish(true));
      } else {
        finish(true);
      }
    };

    img.onerror = () => {
      finish(false);
    };

    img.src = url;
  });

  inFlightLoads.set(url, promise);
  return promise;
}

export async function preloadImageUrls(
  urls: string[],
  concurrency = 6,
  onItemDone?: () => void
): Promise<void> {
  const unique = Array.from(new Set(urls.filter((u) => Boolean(u))));
  if (unique.length === 0) return;

  let cursor = 0;
  const workers = Array.from(
    { length: Math.min(concurrency, unique.length) },
    async () => {
      while (cursor < unique.length) {
        const nextUrl = unique[cursor];
        cursor += 1;
        await preloadImageUrl(nextUrl);
        onItemDone?.();
      }
    }
  );

  await Promise.all(workers);
}

/**
 * High-priority preload for an active match (instant no-op once preloaded at startup).
 */
export function preloadMatchCards(cards: CardDefinition[]): void {
  if (typeof window === 'undefined') return;

  const hiddenIds = [
    'artillery',
    'reserves',
    'imp',
    'evil_spirit',
    'combat_drones',
    'sapper_drone',
    'stealth_probe',
  ];
  const urls: string[] = [
    RESISTANCE_CARD_BACK,
    DARK_SIDE_CARD_BACK,
    CYBER_ALIENS_CARD_BACK,
    MYSTERY_CARD_BACK,
    ...Object.values(BATTLEFIELD_BACKGROUNDS_BY_SIDE),
    ...Object.values(PET_ARTWORK_MAP),
    ...CARD_BACK_SKINS.map((s) => s.image),
    ...ALT_ART_CATALOG.map((a) => a.image),
  ];

  for (const card of cards) {
    const canonical = getCardById(card.id) ?? card;
    if (canonical.image) {
      urls.push(canonical.image);
    }
  }

  for (const hiddenId of hiddenIds) {
    const hidden = getCardById(hiddenId);
    if (hidden?.image) {
      urls.push(hidden.image);
    }
  }

  void preloadImageUrls(urls, 6);
}

/**
 * Collects every active game asset (menu/arena/map backgrounds, card backs,
 * campaign portraits/scenes, and all 49 card artwork PNGs) and preloads & decodes
 * them up front before launching the game.
 */
export async function preloadAllGameResources(
  onProgress: (progress: AssetPreloadProgress) => void
): Promise<void> {
  if (typeof window === 'undefined') {
    onProgress({
      loaded: 1,
      total: 1,
      percent: 100,
      phaseLabel: 'Ресурсы готовы',
      isComplete: true,
    });
    return;
  }

  const seen = new Set<string>();
  const addUnique = (list: string[]): string[] => {
    const res: string[] = [];
    for (const url of list) {
      if (url && !seen.has(url)) {
        seen.add(url);
        res.push(url);
      }
    }
    return res;
  };

  const stageEnvUrls = addUnique([
    START_MENU_BACKGROUND,
    menuModeBattleImg,
    menuModeMayhemImg,
    menuModeDeckImg,
    trainingMentorImg,
    shopPackIconImg,
    dailyChestIconImg,
    balaclavaSoldierImg,
    cyberCommanderImg,
    conjurerImg,
    ...Object.values(BATTLEFIELD_BACKGROUNDS_BY_SIDE),
    CAMPAIGN_MAP_BACKGROUND,
    WORLD_MAP_BACKGROUND,
    RESISTANCE_CARD_BACK,
    DARK_SIDE_CARD_BACK,
    CYBER_ALIENS_CARD_BACK,
    MYSTERY_CARD_BACK,
    ...Object.values(PET_ARTWORK_MAP),
    ...CARD_BACK_SKINS.map((s) => s.image),
    ...ALT_ART_CATALOG.map((a) => a.image),
    ...ARENA_SKINS.map((a) => a.previewImage),
  ]);

  const stageCampaignUrls = addUnique([
    CAMPAIGN_INTRO_IMAGE,
    CAMPAIGN_VICTORY_IMAGE,
    CAMPAIGN_PEACE_IMAGE,
    CAMPAIGN_BLACKOUT_IMAGE,
    DARK_PORTAL_IMAGE,
    DARK_RESERVE_MARCH_IMAGE,
    DARK_CITADEL_ARTILLERY_IMAGE,
    DARK_FOUR_SURVIVORS_IMAGE,
    CAMPAIGN_OFFICER_PORTRAIT,
    CAMPAIGN_VAMPIRE_PORTRAIT,
    CAMPAIGN_DEMON_PORTRAIT,
    CAMPAIGN_NECROMANCER_PORTRAIT,
    CAMPAIGN_WITCH_PORTRAIT,
  ]);

  const stageCardUrls = addUnique(ALL_CARDS.map((c) => c.image));

  // +1 final step for web fonts & UI readiness
  const totalItems =
    stageEnvUrls.length + stageCampaignUrls.length + stageCardUrls.length + 1;
  let loadedItems = 0;

  const emitProgress = (phaseLabel: string, isComplete = false) => {
    const percent = Math.min(
      100,
      Math.round((loadedItems / Math.max(1, totalItems)) * 100)
    );
    onProgress({
      loaded: loadedItems,
      total: totalItems,
      percent,
      phaseLabel,
      isComplete,
    });
  };

  emitProgress('Загрузка арены, рубашек и фонов интерфейса...');
  await preloadImageUrls(stageEnvUrls, 5, () => {
    loadedItems += 1;
    emitProgress('Загрузка арены, рубашек и фонов интерфейса...');
  });

  emitProgress('Загрузка портретов и сцен кампании...');
  await preloadImageUrls(stageCampaignUrls, 5, () => {
    loadedItems += 1;
    emitProgress('Загрузка портретов и сцен кампании...');
  });

  let cardsLoaded = 0;
  const cardsTotal = stageCardUrls.length;
  emitProgress(`Загрузка карт и иллюстраций (0/${cardsTotal})...`);
  await preloadImageUrls(stageCardUrls, 6, () => {
    loadedItems += 1;
    cardsLoaded += 1;
    emitProgress(
      `Загрузка карт и иллюстраций (${cardsLoaded}/${cardsTotal})...`
    );
  });

  emitProgress('Подготовка шрифтов и боевого интерфейса...');
  if (document.fonts?.ready) {
    await Promise.race([
      document.fonts.ready.then(() => undefined),
      new Promise<void>((resolve) =>
        window.setTimeout(resolve, FONT_LOAD_TIMEOUT_MS)
      ),
    ]);
  }

  loadedItems = totalItems;
  emitProgress('Все ресурсы загружены. Запуск игры...', true);
}
