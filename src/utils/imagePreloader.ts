import { ALL_CARDS, getCardById } from '../data/cards';
import { RESISTANCE_CARD_BACK, DARK_SIDE_CARD_BACK } from '../data/cardBacks';
import {
  DEFAULT_GAME_BACKGROUND,
  START_MENU_BACKGROUND,
  CAMPAIGN_MAP_BACKGROUND,
} from '../data/backgrounds';
import { CardDefinition } from '../types/game';

/**
 * Retains decoded HTMLImageElement instances so the browser keeps
 * card bitmaps warm in memory and avoids multi-second decode stalls
 * when cards flip face-up or appear for the first time.
 */
const retainedImages = new Map<string, HTMLImageElement>();
const inFlightLoads = new Map<string, Promise<void>>();
let backgroundWarmupStarted = false;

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

    const finish = () => {
      retainedImages.set(url, img);
      inFlightLoads.delete(url);
      resolve();
    };

    img.onload = () => {
      if (typeof img.decode === 'function') {
        img
          .decode()
          .then(finish)
          .catch(finish);
      } else {
        finish();
      }
    };

    img.onerror = () => {
      inFlightLoads.delete(url);
      resolve();
    };

    img.src = url;
  });

  inFlightLoads.set(url, promise);
  return promise;
}

export async function preloadImageUrls(
  urls: string[],
  concurrency = 4
): Promise<void> {
  const unique = Array.from(
    new Set(urls.filter((u) => Boolean(u) && !retainedImages.has(u)))
  );
  if (unique.length === 0) return;

  let cursor = 0;
  const workers = Array.from(
    { length: Math.min(concurrency, unique.length) },
    async () => {
      while (cursor < unique.length) {
        const nextUrl = unique[cursor];
        cursor += 1;
        await preloadImageUrl(nextUrl);
      }
    }
  );

  await Promise.all(workers);
}

/**
 * High-priority preload for an active match: both players' hands, discards,
 * card backs, and hidden summonable/transform cards (Artillery, Reserves, Imp, Evil Spirit).
 */
export function preloadMatchCards(cards: CardDefinition[]): void {
  if (typeof window === 'undefined') return;

  const hiddenIds = ['artillery', 'reserves', 'imp', 'evil_spirit'];
  const urls: string[] = [
    RESISTANCE_CARD_BACK,
    DARK_SIDE_CARD_BACK,
    DEFAULT_GAME_BACKGROUND,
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
 * Staggered background warmup of all card fronts, card backs, and arena backgrounds
 * starting right after app mount so new cards never hitch during battle reveals.
 */
export function preloadAllGameAssetsInBackground(): void {
  if (typeof window === 'undefined' || backgroundWarmupStarted) return;
  backgroundWarmupStarted = true;

  // Immediate priority: card backs & main arena background
  void preloadImageUrls(
    [
      RESISTANCE_CARD_BACK,
      DARK_SIDE_CARD_BACK,
      DEFAULT_GAME_BACKGROUND,
      START_MENU_BACKGROUND,
      CAMPAIGN_MAP_BACKGROUND,
    ],
    4
  );

  const cardUrls = ALL_CARDS.map((c) => c.image).filter(Boolean);
  const BATCH_SIZE = 4;
  let offset = 0;

  const scheduleNextBatch = () => {
    if (offset >= cardUrls.length) return;
    const batch = cardUrls.slice(offset, offset + BATCH_SIZE);
    offset += BATCH_SIZE;

    void preloadImageUrls(batch, 3).then(() => {
      if (offset >= cardUrls.length) return;
      const win = window as Window & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      };
      if (typeof win.requestIdleCallback === 'function') {
        win.requestIdleCallback(() => scheduleNextBatch(), { timeout: 600 });
      } else {
        window.setTimeout(scheduleNextBatch, 80);
      }
    });
  };

  window.setTimeout(scheduleNextBatch, 150);
}
