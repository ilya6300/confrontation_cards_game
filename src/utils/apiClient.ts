import type { CardSide } from '../types/game';
import {
  hydrateCampaignProgress,
  setCampaignSyncHook,
  setRemoteCampaignMode,
  type CampaignProgress,
} from '../data/campaign';
import {
  hydrateCustomDecks,
  setDecksSyncHook,
  setRemoteDecksMode,
  type CustomDecksMap,
} from '../data/decks';
import {
  getUnlockedCardIdsForSide,
  hydrateEconomyState,
  setEconomyActionHook,
  setRemoteEconomyMode,
  type ChestCardDrop,
  type ChestOpenResult,
  type PlayerEconomyState,
} from './economy';
import {
  hydrateUserProfile,
  setProfileSyncHook,
  setRemoteProfileMode,
  type UserProfile,
} from './profile';

export interface AccountBundleClient {
  username: string;
  profile: UserProfile;
  economy: PlayerEconomyState;
  customDecks: CustomDecksMap;
  campaignProgress: CampaignProgress;
}

// Keep auth token strictly in JS memory (never localStorage/sessionStorage)
let authTokenInMemory: string | null = null;
let onBundleUpdatedCallback: ((bundle: AccountBundleClient) => void) | null = null;

export function getAuthToken(): string | null {
  return authTokenInMemory;
}

export function setOnAccountBundleUpdated(cb: ((bundle: AccountBundleClient) => void) | null): void {
  onBundleUpdatedCallback = cb;
}

export function applyAccountBundle(bundle: AccountBundleClient): void {
  setRemoteProfileMode(true);
  setRemoteEconomyMode(true);
  setRemoteDecksMode(true);
  setRemoteCampaignMode(true);

  const econ = hydrateEconomyState(bundle.economy);
  const allowed: Record<CardSide, string[]> = {
    resistance: getUnlockedCardIdsForSide(econ, 'resistance'),
    dark_side: getUnlockedCardIdsForSide(econ, 'dark_side'),
    cyber_aliens: getUnlockedCardIdsForSide(econ, 'cyber_aliens'),
  };
  const profile = hydrateUserProfile(bundle.profile);
  const customDecks = hydrateCustomDecks(bundle.customDecks, allowed);
  const campaignProgress = hydrateCampaignProgress(bundle.campaignProgress);

  onBundleUpdatedCallback?.({
    username: bundle.username,
    profile,
    economy: econ,
    customDecks,
    campaignProgress,
  });
}

export function clearAuthSession(): void {
  authTokenInMemory = null;
  setProfileSyncHook(null);
  setDecksSyncHook(null);
  setCampaignSyncHook(null);
  setEconomyActionHook(null);
  setRemoteProfileMode(false);
  setRemoteEconomyMode(false);
  setRemoteDecksMode(false);
  setRemoteCampaignMode(false);
}

async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (authTokenInMemory) {
    headers.set('Authorization', `Bearer ${authTokenInMemory}`);
  }
  const res = await fetch(url, {
    credentials: 'include',
    ...options,
    headers,
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Ошибка сервера (${res.status})`);
  }
  return data;
}

export function attachRemoteSyncHooks(): void {
  setProfileSyncHook((profile) => {
    if (!authTokenInMemory) return;
    void apiFetch<{ account: AccountBundleClient }>('/api/profile', {
      method: 'PUT',
      body: JSON.stringify({
        nickname: profile.nickname,
        avatarId: profile.avatarId,
        frameId: profile.frameId,
      }),
    })
      .then((res) => {
        if (res.account) applyAccountBundle(res.account);
      })
      .catch(() => {
        // ignore transient network errors
      });
  });

  setDecksSyncHook((decks) => {
    if (!authTokenInMemory) return;
    void apiFetch<{ account: AccountBundleClient }>('/api/decks', {
      method: 'PUT',
      body: JSON.stringify({ decks }),
    })
      .then((res) => {
        if (res.account) applyAccountBundle(res.account);
      })
      .catch(() => {
        // ignore
      });
  });

  setCampaignSyncHook((progress) => {
    if (!authTokenInMemory) return;
    void apiFetch<{ account: AccountBundleClient }>('/api/campaign', {
      method: 'PUT',
      body: JSON.stringify({ progress }),
    })
      .then((res) => {
        if (res.account) applyAccountBundle(res.account);
      })
      .catch(() => {
        // ignore
      });
  });

  setEconomyActionHook((action, payload) => {
    if (!authTokenInMemory) return;
    void apiFetch<{ ok: boolean; account: AccountBundleClient | null }>('/api/economy/action', {
      method: 'POST',
      body: JSON.stringify({ action, payload }),
    })
      .then((res) => {
        if (res.account) applyAccountBundle(res.account);
      })
      .catch(() => {
        // ignore
      });
  });
}

export async function initAutoSession(): Promise<AccountBundleClient> {
  const res = await apiFetch<{ token: string; account: AccountBundleClient }>('/api/auth/auto', {
    method: 'POST',
  });
  authTokenInMemory = res.token;
  attachRemoteSyncHooks();
  applyAccountBundle(res.account);
  return res.account;
}

export async function logoutSessionOnServer(): Promise<void> {
  try {
    await apiFetch<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
  } catch {
    // ignore network failure while clearing local state
  } finally {
    clearAuthSession();
  }
}

export async function loginWithPassword(
  username: string,
  password: string
): Promise<AccountBundleClient> {
  const res = await apiFetch<{ token: string; account: AccountBundleClient }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  authTokenInMemory = res.token;
  attachRemoteSyncHooks();
  applyAccountBundle(res.account);
  return res.account;
}

export async function registerWithPassword(
  username: string,
  password: string,
  nickname?: string
): Promise<AccountBundleClient> {
  const res = await apiFetch<{ token: string; account: AccountBundleClient }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ username, password, nickname }),
  });
  authTokenInMemory = res.token;
  attachRemoteSyncHooks();
  applyAccountBundle(res.account);
  return res.account;
}

export async function refreshAccountFromServer(): Promise<AccountBundleClient | null> {
  if (!authTokenInMemory) return null;
  const res = await apiFetch<{ account: AccountBundleClient }>('/api/me');
  applyAccountBundle(res.account);
  return res.account;
}

export async function openSupplyChestOnServer(
  useAmethystSkip = false
): Promise<{ ok: boolean; result?: ChestOpenResult; account?: AccountBundleClient }> {
  const res = await apiFetch<{
    ok: boolean;
    result?: ChestOpenResult;
    account?: AccountBundleClient;
  }>('/api/economy/action', {
    method: 'POST',
    body: JSON.stringify({ action: 'open_chest', payload: { useAmethystSkip } }),
  });
  if (res.account) applyAccountBundle(res.account);
  return res;
}

export async function openFactionChestOnServer(
  side: CardSide
): Promise<{ ok: boolean; result?: ChestOpenResult; account?: AccountBundleClient }> {
  const res = await apiFetch<{
    ok: boolean;
    result?: ChestOpenResult;
    account?: AccountBundleClient;
  }>('/api/economy/action', {
    method: 'POST',
    body: JSON.stringify({ action: 'open_faction_chest', payload: { side } }),
  });
  if (res.account) applyAccountBundle(res.account);
  return res;
}

export async function claimStreakOnServer(): Promise<{
  ok: boolean;
  result?: {
    day: number;
    creditsEarned: number;
    amethystsEarned: number;
    cards: ChestCardDrop[];
  };
  account?: AccountBundleClient;
}> {
  const res = await apiFetch<{
    ok: boolean;
    result?: {
      day: number;
      creditsEarned: number;
      amethystsEarned: number;
      cards: ChestCardDrop[];
    };
    account?: AccountBundleClient;
  }>('/api/economy/action', {
    method: 'POST',
    body: JSON.stringify({ action: 'claim_streak', payload: {} }),
  });
  if (res.account) applyAccountBundle(res.account);
  return res;
}

export async function resetAccountOnServerApi(): Promise<AccountBundleClient | null> {
  if (!authTokenInMemory) return null;
  const res = await apiFetch<{ account: AccountBundleClient }>('/api/account/reset', {
    method: 'POST',
  });
  applyAccountBundle(res.account);
  return res.account;
}
