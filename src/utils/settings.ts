import { useEffect, useState } from 'react';

export type GraphicsPreset = 'eco' | 'balance' | 'ultra';

export interface GameSettings {
  screenShake: boolean;
  showStatHints: boolean;
  graphicsPreset: GraphicsPreset;
  mobileAutoFullscreen: boolean;
}

const SETTINGS_STORAGE_KEY = 'card_game_user_settings_v1';

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  screenShake: true,
  showStatHints: true,
  graphicsPreset: 'balance',
  mobileAutoFullscreen: true,
};

function normalizePreset(value: unknown): GraphicsPreset {
  if (value === 'eco' || value === 'balance' || value === 'ultra') {
    return value;
  }
  return 'balance';
}

function loadSettings(): GameSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_GAME_SETTINGS };
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_GAME_SETTINGS };
    const parsed = JSON.parse(raw);
    return {
      screenShake:
        typeof parsed?.screenShake === 'boolean'
          ? parsed.screenShake
          : DEFAULT_GAME_SETTINGS.screenShake,
      showStatHints:
        typeof parsed?.showStatHints === 'boolean'
          ? parsed.showStatHints
          : DEFAULT_GAME_SETTINGS.showStatHints,
      graphicsPreset: normalizePreset(parsed?.graphicsPreset),
      mobileAutoFullscreen:
        typeof parsed?.mobileAutoFullscreen === 'boolean'
          ? parsed.mobileAutoFullscreen
          : DEFAULT_GAME_SETTINGS.mobileAutoFullscreen,
    };
  } catch {
    return { ...DEFAULT_GAME_SETTINGS };
  }
}

function applyDocumentGraphicsClasses(settings: GameSettings): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.gfx = settings.graphicsPreset;
  root.classList.remove('gfx-eco', 'gfx-balance', 'gfx-ultra');
  root.classList.add(`gfx-${settings.graphicsPreset}`);
  root.classList.toggle('no-screen-shake', !settings.screenShake);
}

class GameSettingsManager {
  private settings: GameSettings;
  private listeners = new Set<(settings: GameSettings) => void>();

  constructor() {
    this.settings = loadSettings();
    applyDocumentGraphicsClasses(this.settings);
  }

  getSettings(): GameSettings {
    return { ...this.settings };
  }

  updateSettings(partial: Partial<GameSettings>): void {
    this.settings = {
      ...this.settings,
      ...partial,
      graphicsPreset: normalizePreset(
        partial.graphicsPreset ?? this.settings.graphicsPreset
      ),
    };
    applyDocumentGraphicsClasses(this.settings);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(this.settings));
    } catch {
      // ignore storage errors
    }
    this.notify();
  }

  resetSettings(): void {
    this.updateSettings({ ...DEFAULT_GAME_SETTINGS });
  }

  subscribe(listener: (settings: GameSettings) => void): () => void {
    this.listeners.add(listener);
    listener(this.getSettings());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    const snapshot = this.getSettings();
    this.listeners.forEach((fn) => fn(snapshot));
  }
}

export const gameSettings = new GameSettingsManager();

export function useGameSettings(): GameSettings {
  const [settings, setSettings] = useState<GameSettings>(() =>
    gameSettings.getSettings()
  );

  useEffect(() => {
    return gameSettings.subscribe(setSettings);
  }, []);

  return settings;
}
