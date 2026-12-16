import React, { useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  Eye,
  Flag,
  Maximize2,
  Minimize2,
  Monitor,
  Music,
  RotateCcw,
  Settings,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { GameButton } from './GameButton';
import { CornerRivets, RiftDivider } from './TacticalChrome';
import { AudioSettings, sound } from '../utils/sound';
import {
  isFullscreenActive,
  isFullscreenSupported,
  subscribeFullscreenChange,
  toggleFullscreen,
} from '../utils/fullscreen';
import {
  GraphicsPreset,
  gameSettings,
  useGameSettings,
} from '../utils/settings';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenEmulator?: () => void;
  onOpenRules?: () => void;
  onSurrender?: () => void;
}

interface SettingsButtonProps {
  onClick: () => void;
  showLabel?: boolean;
  className?: string;
}

const GRAPHICS_OPTIONS: {
  id: GraphicsPreset;
  label: string;
}[] = [
  { id: 'eco', label: 'Эконом' },
  { id: 'balance', label: 'Баланс' },
  { id: 'ultra', label: 'Ультра' },
];

export const SettingsButton: React.FC<SettingsButtonProps> = ({
  onClick,
  showLabel = false,
  className = '',
}) => (
  <GameButton
    variant="secondary"
    size="xs"
    onClick={() => {
      sound.playUiClick();
      onClick();
    }}
    title="Настройки"
    aria-label="Настройки"
    className={className}
  >
    <Settings className="w-3.5 h-3.5 text-[#84d2ea]" />
    {showLabel && <span>Настройки</span>}
  </GameButton>
);

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  onOpenEmulator,
  onOpenRules,
  onSurrender,
}) => {
  const settings = useGameSettings();
  const [audio, setAudio] = useState<AudioSettings>(() => sound.getSettings());
  const [isFsActive, setIsFsActive] = useState<boolean>(() => isFullscreenActive());
  const fsSupported = isFullscreenSupported();

  useEffect(() => {
    return sound.subscribe(setAudio);
  }, []);

  useEffect(() => {
    return subscribeFullscreenChange(setIsFsActive);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const activeGfxOption =
    GRAPHICS_OPTIONS.find((opt) => opt.id === settings.graphicsPreset) ??
    GRAPHICS_OPTIONS[1];

  const ToggleRow = ({
    icon,
    title,
    statusLabel,
    checked,
    onToggle,
  }: {
    icon: React.ReactNode;
    title: string;
    statusLabel: string;
    checked: boolean;
    onToggle: () => void;
  }) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => {
        sound.playUiClick();
        onToggle();
      }}
      className="w-full px-3 py-2.5 rounded-[4px] steel-recessed border-[#2a3a4a] hover:border-[#49637a] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-8 h-8 rounded-[4px] bg-[#0b1118] border border-[#2c3f50] flex items-center justify-center shrink-0">
          {icon}
        </div>
        <div className="min-w-0">
          <div className="font-display text-xs sm:text-sm font-semibold uppercase tracking-[0.05em] text-[#eef5fb] truncate">
            {title}
          </div>
          <div className="text-[11px] font-led text-[#8ea5b9]">{statusLabel}</div>
        </div>
      </div>

      <span
        aria-hidden="true"
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-[4px] border transition-colors ${
          checked
            ? 'bg-[#174657] border-[#67c2de]'
            : 'bg-[#0e151d] border-[#384a5c]'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 rounded-[2px] transition-transform ${
            checked
              ? 'translate-x-[22px] bg-[#9ee8ff] shadow-[0_0_8px_rgba(103,194,222,0.85)]'
              : 'translate-x-[3px] bg-[#7a8fa3]'
          }`}
        />
      </span>
    </button>
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Настройки"
      onClick={onClose}
      className="fixed inset-0 z-[70] bg-[#04070c]/92 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 overflow-hidden"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full h-dvh sm:h-auto sm:max-h-[92dvh] sm:max-w-xl landscape-sm:h-dvh steel-plate sm:rounded-[6px] border-0 sm:border border-[#3d566d] overflow-hidden flex flex-col"
      >
        <CornerRivets tone="rift" />

        {/* Fixed Header */}
        <header className="shrink-0 px-3 sm:px-5 py-2 landscape-sm:py-1.5 bg-gradient-to-b from-[#1f2d3b] via-[#151f29] to-[#0f161e] border-b border-[#34485c] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Settings className="w-4 h-4 sm:w-5 sm:h-5 text-[#84d2ea] shrink-0" />
            <h2 className="font-display text-sm sm:text-lg font-bold text-[#eef5fb] tracking-[0.06em] uppercase truncate">
              Настройки
            </h2>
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
        </header>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto steel-scrollbar p-3 sm:p-5 landscape-sm:p-2.5 space-y-3.5 text-sm text-[#c3d5e3]">
          {/* Section 1: Graphics & Screen */}
          <section className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-display font-semibold uppercase tracking-[0.09em] text-[#84d2ea]">
              <Monitor className="w-4 h-4 shrink-0" />
              <span>Графика и экран</span>
            </div>

            <div className="p-2.5 sm:p-3 rounded-[4px] steel-recessed border-[#2a3a4a] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-xs sm:text-sm font-semibold uppercase tracking-[0.05em] text-[#eef5fb] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#f0ba73]" />
                  <span>Графика</span>
                </span>
                <span className="font-led text-[10px] uppercase tracking-wider text-[#84d2ea]">
                  {activeGfxOption.label}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                {GRAPHICS_OPTIONS.map((opt) => {
                  const active = settings.graphicsPreset === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        sound.playUiClick();
                        gameSettings.updateSettings({ graphicsPreset: opt.id });
                      }}
                      className={`min-h-[38px] px-2 py-1.5 rounded-[4px] border font-display text-xs sm:text-sm font-semibold uppercase tracking-[0.05em] transition-all cursor-pointer ${
                        active
                          ? 'bg-gradient-to-b from-[#1a4354] to-[#102833] border-[#6cc8e3] text-[#eefaff] shadow-[0_0_12px_rgba(103,194,222,0.28)]'
                          : 'bg-[#0c1219] border-[#2a3a4a] text-[#9cb2c7] hover:text-[#eef5fb] hover:border-[#49637a]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <ToggleRow
              icon={<Activity className="w-4 h-4 text-[#f08b75]" />}
              title="Тряска камеры"
              statusLabel={settings.screenShake ? 'Вкл' : 'Выкл'}
              checked={settings.screenShake}
              onToggle={() =>
                gameSettings.updateSettings({
                  screenShake: !settings.screenShake,
                })
              }
            />

            <ToggleRow
              icon={<Maximize2 className="w-4 h-4 text-[#7ee09b]" />}
              title="Авто-полный экран"
              statusLabel={settings.mobileAutoFullscreen ? 'Вкл' : 'Выкл'}
              checked={settings.mobileAutoFullscreen}
              onToggle={() =>
                gameSettings.updateSettings({
                  mobileAutoFullscreen: !settings.mobileAutoFullscreen,
                })
              }
            />

            {fsSupported && (
              <div className="px-3 py-2.5 rounded-[4px] steel-recessed border-[#2a3a4a] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-[4px] bg-[#0b1118] border border-[#2c3f50] flex items-center justify-center shrink-0">
                    {isFsActive ? (
                      <Minimize2 className="w-4 h-4 text-[#f09e6c]" />
                    ) : (
                      <Maximize2 className="w-4 h-4 text-[#84d2ea]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="font-display text-xs sm:text-sm font-semibold uppercase tracking-[0.05em] text-[#eef5fb]">
                      Режим окна
                    </div>
                    <div className="text-[11px] font-led text-[#8ea5b9]">
                      {isFsActive ? 'Полный экран' : 'Окно'}
                    </div>
                  </div>
                </div>
                <GameButton
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    sound.playUiClick();
                    void toggleFullscreen();
                  }}
                  className="shrink-0"
                >
                  {isFsActive ? 'Окно' : 'Экран'}
                </GameButton>
              </div>
            )}
          </section>

          <RiftDivider className="w-full" />

          {/* Section 2: Battle UI */}
          <section className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-display font-semibold uppercase tracking-[0.09em] text-[#f6c46e]">
              <Eye className="w-4 h-4 shrink-0" />
              <span>Бой</span>
            </div>

            <ToggleRow
              icon={<Eye className="w-4 h-4 text-[#f6c46e]" />}
              title="Метки статов на картах"
              statusLabel={settings.showStatHints ? 'Показаны' : 'Скрыты'}
              checked={settings.showStatHints}
              onToggle={() =>
                gameSettings.updateSettings({
                  showStatHints: !settings.showStatHints,
                })
              }
            />
          </section>

          <RiftDivider className="w-full" />

          {/* Section 3: Audio */}
          <section className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-display font-semibold uppercase tracking-[0.09em] text-[#7ee09b]">
                {audio.isMuted ? (
                  <VolumeX className="w-4 h-4 text-[#eb7b6c] shrink-0" />
                ) : (
                  <Volume2 className="w-4 h-4 shrink-0" />
                )}
                <span>Звук</span>
              </div>

              <button
                type="button"
                onClick={() => sound.toggleMute()}
                className={`min-h-[34px] px-3 py-1 rounded-[4px] border text-xs font-display font-semibold uppercase tracking-[0.05em] transition-colors cursor-pointer ${
                  audio.isMuted
                    ? 'bg-[#2a1518] border-[#7a333b] text-[#f08b82]'
                    : 'bg-[#122630] border-[#386a7d] text-[#84d2ea]'
                }`}
              >
                {audio.isMuted ? 'Выкл' : 'Вкл'}
              </button>
            </div>

            <div
              className={`p-3 rounded-[4px] steel-recessed border-[#2a3a4a] space-y-2.5 transition-opacity ${
                audio.isMuted ? 'opacity-50' : 'opacity-100'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      sound.updateSettings({
                        musicEnabled: !audio.musicEnabled,
                        isMuted: false,
                      });
                      sound.playUiClick();
                    }}
                    className="flex items-center gap-2 text-left cursor-pointer group min-h-[28px]"
                  >
                    <Music
                      className={`w-4 h-4 ${
                        audio.musicEnabled ? 'text-[#84d2ea]' : 'text-[#6c7f92]'
                      }`}
                    />
                    <span
                      className={
                        audio.musicEnabled
                          ? 'text-[#e3edf7] group-hover:text-white font-medium'
                          : 'text-[#8295a8] line-through'
                      }
                    >
                      Музыка
                    </span>
                  </button>
                  <span className="font-led text-[11px] text-[#9cb2c7] tabular-nums">
                    {audio.musicEnabled
                      ? `${Math.round(audio.musicVolume * 100)}%`
                      : 'ВЫКЛ'}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(audio.musicVolume * 100)}
                  onChange={(e) =>
                    sound.updateSettings({
                      musicVolume: Number(e.target.value) / 100,
                      musicEnabled: Number(e.target.value) > 0,
                      isMuted: false,
                    })
                  }
                  aria-label="Громкость музыки"
                  className="w-full h-2 rounded-[2px] appearance-none bg-[#0b1118] border border-[#2a3a4a] accent-[#63bcd8] cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      const next = !audio.sfxEnabled;
                      sound.updateSettings({
                        sfxEnabled: next,
                        isMuted: false,
                      });
                      if (next) sound.playCardStage();
                    }}
                    className="flex items-center gap-2 text-left cursor-pointer group min-h-[28px]"
                  >
                    <Swords
                      className={`w-4 h-4 ${
                        audio.sfxEnabled ? 'text-[#f0ba73]' : 'text-[#6c7f92]'
                      }`}
                    />
                    <span
                      className={
                        audio.sfxEnabled
                          ? 'text-[#e3edf7] group-hover:text-white font-medium'
                          : 'text-[#8295a8] line-through'
                      }
                    >
                      Эффекты
                    </span>
                  </button>
                  <span className="font-led text-[11px] text-[#9cb2c7] tabular-nums">
                    {audio.sfxEnabled
                      ? `${Math.round(audio.sfxVolume * 100)}%`
                      : 'ВЫКЛ'}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(audio.sfxVolume * 100)}
                  onChange={(e) =>
                    sound.updateSettings({
                      sfxVolume: Number(e.target.value) / 100,
                      sfxEnabled: Number(e.target.value) > 0,
                      isMuted: false,
                    })
                  }
                  aria-label="Громкость эффектов"
                  className="w-full h-2 rounded-[2px] appearance-none bg-[#0b1118] border border-[#2a3a4a] accent-[#e38a54] cursor-pointer"
                />
              </div>
            </div>
          </section>

          {(onOpenRules || onOpenEmulator || onSurrender) && (
            <>
              <RiftDivider className="w-full" />

              <section className="space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {onOpenRules && (
                    <GameButton
                      variant="secondary"
                      size="sm"
                      fullWidth
                      onClick={() => {
                        sound.playUiClick();
                        onClose();
                        onOpenRules();
                      }}
                    >
                      <BookOpen className="w-3.5 h-3.5 text-[#84d2ea]" />
                      <span>Правила игры</span>
                    </GameButton>
                  )}

                  {onOpenEmulator && (
                    <GameButton
                      variant="emerald"
                      size="sm"
                      fullWidth
                      onClick={() => {
                        sound.playUiClick();
                        onClose();
                        onOpenEmulator();
                      }}
                    >
                      <BarChart3 className="w-3.5 h-3.5" />
                      <span>Эмулятор боёв</span>
                    </GameButton>
                  )}

                  {onSurrender && (
                    <GameButton
                      variant="crimson"
                      size="sm"
                      fullWidth
                      onClick={() => {
                        sound.playUiClick();
                        onClose();
                        onSurrender();
                      }}
                    >
                      <Flag className="w-3.5 h-3.5" />
                      <span>Сдаться в бою</span>
                    </GameButton>
                  )}
                </div>
              </section>
            </>
          )}
        </div>

        {/* Fixed Thumb-Zone Footer */}
        <footer className="shrink-0 px-3 sm:px-5 py-2.5 landscape-sm:py-1.5 bg-[#0b1118] border-t border-[#2a3a4a] flex items-center justify-between gap-2">
          <GameButton
            variant="secondary"
            size="sm"
            onClick={() => {
              sound.playUiClick();
              gameSettings.resetSettings();
              sound.updateSettings({
                isMuted: false,
                musicEnabled: true,
                sfxEnabled: true,
                musicVolume: 0.42,
                sfxVolume: 0.72,
              });
            }}
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#9cb2c7]" />
            <span>Сброс</span>
          </GameButton>

          <GameButton
            variant="primary"
            size="sm"
            withOrnaments
            onClick={() => {
              sound.playUiClick();
              onClose();
            }}
            className="min-w-[130px]"
          >
            <span>Готово</span>
          </GameButton>
        </footer>
      </div>
    </div>
  );
};
