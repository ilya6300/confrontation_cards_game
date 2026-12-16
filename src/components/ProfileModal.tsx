import React, { useEffect, useState } from 'react';
import { AlertTriangle, Check, Copy, LogOut, RotateCcw, Shield, Ticket, User, X } from 'lucide-react';
import { GameButton } from './GameButton';
import { CornerRivets, RiftDivider } from './TacticalChrome';
import { ProfileFrameAvatar } from './ProfileFrameAvatar';
import {
  PROFILE_AVATARS,
  PROFILE_FRAMES,
  ProfileAvatarId,
  ProfileFrameId,
  UserProfile,
  getAvatarById,
  getFrameById,
  getProfileXpPercent,
  getXpRequiredForNextLevel,
} from '../utils/profile';
import { PROMO_99999_CODE, redeemPromoCode, useEconomy } from '../utils/economy';
import { sound } from '../utils/sound';

interface ProfileModalProps {
  isOpen: boolean;
  profile: UserProfile;
  onSaveProfile: (updated: UserProfile) => void;
  onResetAllProgress?: () => void;
  onLogout?: () => void;
  onClose: () => void;
}

type ProfileRightTab = 'avatars' | 'frames' | 'extra';

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  profile,
  onSaveProfile,
  onResetAllProgress,
  onLogout,
  onClose,
}) => {
  const economy = useEconomy();
  const [nickname, setNickname] = useState(profile.nickname);
  const [avatarId, setAvatarId] = useState<ProfileAvatarId>(profile.avatarId);
  const [frameId, setFrameId] = useState<ProfileFrameId>(profile.frameId);
  const [activeTab, setActiveTab] = useState<ProfileRightTab>('avatars');
  const [copiedUuid, setCopiedUuid] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [promoInput, setPromoInput] = useState('');
  const [promoFeedback, setPromoFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setNickname(profile.nickname);
    setAvatarId(profile.avatarId);
    setFrameId(profile.frameId);
    setActiveTab('avatars');
    setCopiedUuid(false);
    setResetConfirmOpen(false);
    setPromoInput('');
    setPromoFeedback(null);
  }, [isOpen, profile]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const xpNeeded = getXpRequiredForNextLevel(profile.level);
  const xpPct = getProfileXpPercent(profile);
  const selectedAvatar = getAvatarById(avatarId);
  const selectedFrame = getFrameById(frameId);
  const trimmedName = nickname.trim();
  const isValid = trimmedName.length >= 2;

  const handleCopyUuid = async () => {
    sound.playUiClick();
    try {
      await navigator.clipboard.writeText(profile.uuid);
      setCopiedUuid(true);
      setTimeout(() => setCopiedUuid(false), 1800);
    } catch {
      // ignore clipboard errors in restricted frames
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) return;
    sound.playSelect();
    onSaveProfile({
      ...profile,
      nickname: trimmedName.slice(0, 18),
      avatarId,
      frameId,
    });
    onClose();
  };

  const handleConfirmReset = () => {
    if (!onResetAllProgress) return;
    sound.playSelect();
    setResetConfirmOpen(false);
    onResetAllProgress();
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Профиль игрока"
      onClick={onClose}
      className="fixed inset-0 z-[75] bg-[#04070c]/92 backdrop-blur-md flex items-center justify-center p-0 sm:p-3.5 overflow-hidden"
    >
      <form
        onSubmit={handleSave}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full h-dvh sm:h-[560px] sm:max-h-[92dvh] sm:max-w-3xl landscape-sm:h-dvh steel-plate sm:rounded-[6px] border-0 sm:border border-[#3d566d] overflow-hidden flex flex-col"
      >
        <CornerRivets tone="rift" />

        {/* Fixed Header */}
        <header className="shrink-0 px-3 sm:px-5 py-2 landscape-sm:py-1.5 bg-gradient-to-b from-[#1f2d3b] via-[#151f29] to-[#0f161e] border-b border-[#34485c] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <User className="w-4 h-4 sm:w-5 sm:h-5 text-[#7fd0ea] shrink-0" />
            <h2 className="font-display text-sm sm:text-lg landscape-sm:text-sm font-bold text-[#eef5fb] tracking-[0.06em] uppercase truncate">
              Профиль командира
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

        {/* Split Body: Left 40% Preview + Level + UUID | Right 60% Tabbed Avatars & Frames */}
        <div className="flex-1 min-h-0 grid grid-cols-[40%_60%] overflow-hidden">
          {/* Left 40%: Non-scrolling Preview, Nickname, Level & UUID */}
          <aside className="min-h-0 overflow-hidden bg-[#0a1017]/92 border-r border-[#253545] p-2.5 sm:p-4 landscape-sm:p-2 flex flex-col justify-between gap-2">
            <div className="flex flex-col items-center text-center gap-1.5 min-w-0">
              <ProfileFrameAvatar
                avatarId={avatarId}
                frameId={frameId}
                size="md"
              />
              <div className="w-full min-w-0">
                <div className="font-display text-xs sm:text-base font-bold text-[#f3f8fc] truncate">
                  {trimmedName || profile.nickname}
                </div>
                <div className="text-[10px] sm:text-xs text-[#95adc0] truncate">
                  {selectedAvatar.name}
                </div>
                <div className={`text-[10px] font-medium truncate ${selectedFrame.accentText}`}>
                  {selectedFrame.name}
                </div>
              </div>

              <div className="w-full pt-1">
                <label htmlFor="profile-nickname-input" className="sr-only">
                  Позывной
                </label>
                <input
                  id="profile-nickname-input"
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  maxLength={18}
                  placeholder="Позывной..."
                  className="w-full h-8 sm:h-9 px-2 rounded-[4px] bg-[#070b10] border border-[#35485b] focus:border-[#79cce8] focus:outline-none text-xs sm:text-sm font-medium text-center text-[#f2f7fc] placeholder-[#5e748a]"
                />
                {!isValid && (
                  <p className="mt-0.5 text-[10px] text-[#f08b84] tabular-nums">
                    2–18 символов
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2 min-w-0 pt-1 border-t border-[#1e2c3a]">
              {/* Level & XP */}
              <div className="space-y-1">
                <div className="flex items-baseline justify-between gap-1 font-led tabular-nums">
                  <span className="text-xs sm:text-sm font-bold text-[#f0ba73]">
                    LVL {profile.level}
                  </span>
                  <span className="text-[10px] text-[#9eb4c7]">
                    {profile.xp}/{xpNeeded}
                  </span>
                </div>
                <div className="w-full h-2 rounded-[2px] bg-[#070b10] border border-[#2c3f50] overflow-hidden p-[1px]">
                  <div
                    style={{ width: `${Math.max(4, xpPct)}%` }}
                    className="h-full rounded-[1px] bg-gradient-to-r from-[#b5662d] via-[#dc8b46] to-[#f4c078] transition-all duration-300"
                  />
                </div>
              </div>

              {/* UUID */}
              <div className="flex items-center justify-between gap-1.5">
                <span className="font-led text-[10px] text-[#859db2] truncate select-all min-w-0">
                  {profile.uuid}
                </span>
                <button
                  type="button"
                  onClick={handleCopyUuid}
                  aria-label="Скопировать UUID"
                  title={`UUID: ${profile.uuid}`}
                  className="w-7 h-7 rounded-[3px] bg-[#14202c] border border-[#304558] hover:border-[#6cb8d6] flex items-center justify-center text-[#b4d6ea] cursor-pointer shrink-0 transition-colors"
                >
                  {copiedUuid ? (
                    <Check className="w-3.5 h-3.5 text-[#6ee7b7]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
          </aside>

          {/* Right 60%: Pinned Tabs + Scrollable Grids */}
          <section className="min-h-0 flex flex-col overflow-hidden bg-[#0c131b]/75">
            {/* Fixed Tabs Strip */}
            <div
              role="tablist"
              aria-label="Настройка профиля"
              className="shrink-0 p-2 sm:px-3.5 border-b border-[#253545] bg-[#0e151e] grid grid-cols-3 gap-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'avatars'}
                onClick={() => {
                  sound.playUiClick();
                  setActiveTab('avatars');
                }}
                className={`h-8 sm:h-9 px-1.5 rounded-[4px] border font-display text-[11px] sm:text-xs font-semibold uppercase tracking-[0.05em] flex items-center justify-center gap-1 whitespace-nowrap truncate transition-colors cursor-pointer ${
                  activeTab === 'avatars'
                    ? 'bg-[#162b3b] border-[#75cbe8] text-[#eef8fc]'
                    : 'bg-[#0a1017] border-[#263544] text-[#8da3b8] hover:text-[#dce8f2]'
                }`}
              >
                <User className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Аватары</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'frames'}
                onClick={() => {
                  sound.playUiClick();
                  setActiveTab('frames');
                }}
                className={`h-8 sm:h-9 px-1.5 rounded-[4px] border font-display text-[11px] sm:text-xs font-semibold uppercase tracking-[0.05em] flex items-center justify-center gap-1 whitespace-nowrap truncate transition-colors cursor-pointer ${
                  activeTab === 'frames'
                    ? 'bg-[#162b3b] border-[#75cbe8] text-[#eef8fc]'
                    : 'bg-[#0a1017] border-[#263544] text-[#8da3b8] hover:text-[#dce8f2]'
                }`}
              >
                <Shield className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Рамки</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'extra'}
                onClick={() => {
                  sound.playUiClick();
                  setActiveTab('extra');
                }}
                className={`h-8 sm:h-9 px-1.5 rounded-[4px] border font-display text-[11px] sm:text-xs font-semibold uppercase tracking-[0.05em] flex items-center justify-center gap-1 whitespace-nowrap truncate transition-colors cursor-pointer ${
                  activeTab === 'extra'
                    ? 'bg-[#162b3b] border-[#75cbe8] text-[#eef8fc]'
                    : 'bg-[#0a1017] border-[#263544] text-[#8da3b8] hover:text-[#dce8f2]'
                }`}
              >
                <Ticket className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Опции</span>
              </button>
            </div>

            {/* Scrollable Active Tab Content */}
            <div className="flex-1 min-h-0 overflow-y-auto steel-scrollbar p-2.5 sm:p-3.5">
              {activeTab === 'avatars' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {PROFILE_AVATARS.map((item) => {
                    const active = item.id === avatarId;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          sound.playUiClick();
                          setAvatarId(item.id);
                        }}
                        className={`group p-1.5 rounded-[5px] border text-left transition-all cursor-pointer flex flex-col gap-1 ${
                          active
                            ? 'bg-[#152836] border-[#75cbe8] shadow-[0_0_12px_rgba(117,203,232,0.22)]'
                            : 'bg-[#0e151d] border-[#293847] hover:border-[#4b657d]'
                        }`}
                      >
                        <div className="relative w-full aspect-square sm:aspect-[4/3] rounded-[4px] overflow-hidden border border-[#2f4254]">
                          <img
                            src={item.image}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            draggable={false}
                            className="w-full h-full object-cover object-top block"
                          />
                          {active && (
                            <span className="absolute top-1 right-1 w-4 h-4 rounded-[3px] bg-[#143747]/95 border border-[#75cbe8] flex items-center justify-center text-[#9be7ff]">
                              <Check className="w-3 h-3" />
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="font-display text-[11px] font-semibold text-[#eef5fb] truncate">
                            {item.name}
                          </div>
                          <div className="text-[10px] text-[#8fa7ba] truncate">
                            {item.role}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {activeTab === 'frames' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {PROFILE_FRAMES.map((frame) => {
                    const active = frame.id === frameId;
                    const unlocked =
                      frame.price === 0 || economy.unlockedFrames.includes(frame.id);
                    return (
                      <button
                        key={frame.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => {
                          if (!unlocked) return;
                          sound.playUiClick();
                          setFrameId(frame.id);
                        }}
                        className={`p-2 rounded-[5px] border flex flex-col items-center gap-1 transition-all ${
                          !unlocked
                            ? 'opacity-50 cursor-not-allowed bg-[#0a0f15] border-[#1f2c38]'
                            : active
                            ? 'cursor-pointer bg-[#152836] border-[#75cbe8] shadow-[0_0_12px_rgba(117,203,232,0.22)]'
                            : 'cursor-pointer bg-[#0e151d] border-[#293847] hover:border-[#4b657d]'
                        }`}
                      >
                        <ProfileFrameAvatar
                          avatarId={avatarId}
                          frameId={frame.id}
                          size="sm"
                        />
                        <span className="text-[11px] font-medium text-[#dce8f2] text-center leading-tight truncate max-w-full">
                          {frame.name}
                        </span>
                        {!unlocked && (
                          <span className="text-[10px] font-led text-[#f0ba73] tabular-nums">
                            {frame.price} кр.
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {activeTab === 'extra' && (
                <div className="space-y-3">
                  {/* Promo Code */}
                  <div className="p-2.5 sm:p-3 rounded-[5px] steel-recessed border-[#2d4559] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 font-display text-xs font-semibold uppercase tracking-[0.08em] text-[#9ec4db]">
                        <Ticket className="w-3.5 h-3.5 text-[#7fd0ea]" />
                        <span>Промокод</span>
                      </div>
                      {economy.redeemedPromos.includes(PROMO_99999_CODE) && (
                        <span className="font-led text-[10px] text-[#6ee7b7] tabular-nums">
                          {PROMO_99999_CODE} ✓
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={promoInput}
                        onChange={(e) => {
                          setPromoInput(e.target.value);
                          if (promoFeedback) setPromoFeedback(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            const res = redeemPromoCode(promoInput);
                            if (res.ok) {
                              sound.playChestOpen();
                              setPromoInput('');
                            } else {
                              sound.playUiClick();
                            }
                            setPromoFeedback({ ok: res.ok, text: res.message });
                          }
                        }}
                        maxLength={24}
                        placeholder="Код..."
                        aria-label="Промокод"
                        className="flex-1 min-w-0 h-9 px-2.5 rounded-[4px] bg-[#0a1017] border border-[#35485b] focus:border-[#79cce8] focus:outline-none font-led text-xs text-[#f2f7fc] placeholder-[#5e748a]"
                      />
                      <GameButton
                        type="button"
                        variant="emerald"
                        size="sm"
                        disabled={promoInput.trim().length === 0}
                        onClick={() => {
                          const res = redeemPromoCode(promoInput);
                          if (res.ok) {
                            sound.playChestOpen();
                            setPromoInput('');
                          } else {
                            sound.playUiClick();
                          }
                          setPromoFeedback({ ok: res.ok, text: res.message });
                        }}
                        className="shrink-0"
                      >
                        <span>Ввод</span>
                      </GameButton>
                    </div>

                    {promoFeedback && (
                      <div
                        className={`text-xs font-medium ${
                          promoFeedback.ok ? 'text-[#6ee7b7]' : 'text-[#fca5a5]'
                        }`}
                      >
                        {promoFeedback.text}
                      </div>
                    )}
                  </div>

                  {/* Progress Reset */}
                  {onResetAllProgress && (
                    <>
                      <RiftDivider className="w-full" />
                      <div className="p-2.5 sm:p-3 rounded-[5px] bg-[#140d10]/85 border border-[#4f262c] flex flex-col gap-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="font-display text-xs font-semibold uppercase tracking-[0.07em] text-[#f5a8a0]">
                            Сброс прогресса
                          </div>

                          {!resetConfirmOpen && (
                            <GameButton
                              type="button"
                              variant="crimson"
                              size="xs"
                              onClick={() => {
                                sound.playUiClick();
                                setResetConfirmOpen(true);
                              }}
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Сбросить</span>
                            </GameButton>
                          )}
                        </div>

                        {resetConfirmOpen && (
                          <div className="p-2 rounded-[4px] bg-[#1e0e11] border border-[#b94444]/80 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 text-xs text-[#ffd7d2]">
                              <AlertTriangle className="w-4 h-4 text-[#f87171] shrink-0" />
                              <span>Сбросить всё?</span>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <GameButton
                                type="button"
                                variant="secondary"
                                size="xs"
                                onClick={() => {
                                  sound.playUiClick();
                                  setResetConfirmOpen(false);
                                }}
                              >
                                Нет
                              </GameButton>
                              <GameButton
                                type="button"
                                variant="crimson"
                                size="xs"
                                onClick={handleConfirmReset}
                              >
                                Да
                              </GameButton>
                            </div>
                          </div>
                        )}
                      </div>
                    </>
                  )}

                  {onLogout && (
                    <>
                      <RiftDivider className="w-full" />
                      <div className="p-2.5 sm:p-3 rounded-[5px] bg-[#0e151f] border border-[#2c4054] flex items-center justify-between gap-2">
                        <div className="font-display text-xs font-semibold uppercase tracking-[0.07em] text-[#b4cde0]">
                          Новая гостевая сессия
                        </div>
                        <GameButton
                          type="button"
                          variant="secondary"
                          size="xs"
                          onClick={() => {
                            sound.playUiClick();
                            onClose();
                            onLogout();
                          }}
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>Новый профиль</span>
                        </GameButton>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Fixed Thumb-Zone Footer */}
        <footer className="shrink-0 px-3 sm:px-5 py-2 landscape-sm:py-1.5 bg-[#0b1118] border-t border-[#2a3a4a] flex items-center justify-end gap-2">
          <GameButton
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              sound.playUiClick();
              onClose();
            }}
            className="flex-1 sm:flex-initial"
          >
            Отмена
          </GameButton>
          <GameButton
            type="submit"
            variant="primary"
            size="sm"
            withOrnaments
            disabled={!isValid}
            className="flex-1 sm:flex-initial"
          >
            <span>Сохранить</span>
          </GameButton>
        </footer>
      </form>
    </div>
  );
};
