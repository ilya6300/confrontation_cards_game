import React, { useState } from 'react';
import { Check, Shield } from 'lucide-react';
import { GameButton } from './GameButton';
import { CornerRivets, RiftDivider } from './TacticalChrome';
import { ProfileFrameAvatar } from './ProfileFrameAvatar';
import {
  PROFILE_AVATARS,
  PROFILE_FRAMES,
  ProfileAvatarId,
  ProfileFrameId,
  UserProfile,
  createDefaultProfile,
} from '../utils/profile';
import { sound } from '../utils/sound';

interface NicknameOnboardingModalProps {
  isOpen: boolean;
  onComplete: (profile: UserProfile) => void;
}

const CALLSIGN_SUGGESTIONS = [
  'Commander_147',
  'Vanguard_09',
  'ShadowFox',
  'SteelWolf',
];

export const NicknameOnboardingModal: React.FC<NicknameOnboardingModalProps> = ({
  isOpen,
  onComplete,
}) => {
  const [nickname, setNickname] = useState('');
  const [avatarId, setAvatarId] = useState<ProfileAvatarId>('balaclava_soldier');
  const [frameId, setFrameId] = useState<ProfileFrameId>('steel');
  const [generatedUuid] = useState(() => createDefaultProfile().uuid);

  if (!isOpen) return null;

  const trimmed = nickname.trim();
  const isValid = trimmed.length >= 2;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) return;
    sound.playSelect();
    onComplete({
      uuid: generatedUuid,
      nickname: trimmed.slice(0, 18),
      level: 1,
      xp: 0,
      avatarId,
      frameId,
      createdAt: Date.now(),
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Создание профиля"
      className="fixed inset-0 z-[80] bg-[#04070b]/94 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 overflow-hidden"
    >
      <form
        onSubmit={handleSubmit}
        className="relative w-full h-dvh sm:h-auto sm:max-h-[92dvh] sm:max-w-lg landscape-sm:h-dvh steel-plate sm:rounded-[6px] border-0 sm:border border-[#3d566d] overflow-hidden flex flex-col shadow-[0_24px_70px_rgba(0,0,0,0.95)]"
      >
        <CornerRivets tone="rift" />

        {/* Fixed Header */}
        <header className="shrink-0 px-3 sm:px-5 py-2.5 landscape-sm:py-1.5 bg-gradient-to-b from-[#1f2d3b] via-[#151f29] to-[#0f161e] border-b border-[#34485c] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Shield className="w-5 h-5 text-[#7fd0ea] shrink-0" />
            <h2 className="font-display text-sm sm:text-lg font-bold text-[#eef5fb] tracking-[0.06em] uppercase truncate">
              Профиль командира
            </h2>
          </div>
          <span className="font-led text-xs text-[#f0ba73] font-bold shrink-0">
            LVL 1
          </span>
        </header>

        {/* Pinned Preview */}
        <div className="shrink-0 px-3 sm:px-5 py-2.5 landscape-sm:py-1.5 bg-[#0a1017]/90 border-b border-[#253545] flex items-center gap-3">
          <ProfileFrameAvatar avatarId={avatarId} frameId={frameId} size="md" />
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="font-display text-base font-bold text-[#f2f7fc] truncate">
              {trimmed || 'Командир'}
            </div>
            <div className="font-led text-[10px] text-[#7892a8] truncate">
              UUID: {generatedUuid}
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto steel-scrollbar p-3 sm:p-5 landscape-sm:p-2.5 space-y-3.5 text-sm text-[#d4e0eb]">
          <div className="space-y-1.5">
            <label
              htmlFor="onboarding-nickname"
              className="block font-display text-xs font-semibold uppercase tracking-[0.08em] text-[#9ec4db]"
            >
              Позывной
            </label>
            <input
              id="onboarding-nickname"
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              maxLength={18}
              placeholder="Commander_147"
              className="w-full h-10 px-3 rounded-[4px] bg-[#0a1017] border border-[#3a4f63] focus:border-[#79cce8] focus:outline-none text-sm font-medium text-[#f2f7fc] placeholder-[#5e748a]"
            />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-0.5">
              {CALLSIGN_SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    sound.playUiClick();
                    setNickname(s);
                  }}
                  className="px-2 py-1 rounded-[3px] bg-[#131d27] border border-[#2c3d4f] hover:border-[#6cb8d6] text-[11px] text-[#b8cfe0] cursor-pointer transition-colors truncate"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <RiftDivider className="w-full" />

          <div className="space-y-1.5">
            <span className="block font-display text-xs font-semibold uppercase tracking-[0.08em] text-[#9ec4db]">
              Аватар
            </span>
            <div className="grid grid-cols-3 gap-2">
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
                    className={`relative p-1.5 rounded-[4px] border text-center transition-all cursor-pointer ${
                      active
                        ? 'bg-[#152836] border-[#75cbe8] shadow-[0_0_12px_rgba(117,203,232,0.25)]'
                        : 'bg-[#0e151d] border-[#293847] hover:border-[#4b657d]'
                    }`}
                  >
                    <div className="relative aspect-square rounded-[3px] overflow-hidden mb-1">
                      <img
                        src={item.image}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        draggable={false}
                        className="w-full h-full object-cover object-top block"
                      />
                      {active && (
                        <span className="absolute top-1 right-1 w-4 h-4 rounded-[2px] bg-[#143747]/95 border border-[#75cbe8] flex items-center justify-center text-[#9be7ff]">
                          <Check className="w-2.5 h-2.5" />
                        </span>
                      )}
                    </div>
                    <div className="font-display text-[11px] font-semibold text-[#eef5fb] leading-tight truncate">
                      {item.name}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block font-display text-xs font-semibold uppercase tracking-[0.08em] text-[#9ec4db]">
              Рамка
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {PROFILE_FRAMES.map((frame) => {
                const active = frame.id === frameId;
                return (
                  <button
                    key={frame.id}
                    type="button"
                    onClick={() => {
                      sound.playUiClick();
                      setFrameId(frame.id);
                    }}
                    className={`px-2 py-1.5 rounded-[4px] border text-[11px] font-medium transition-colors cursor-pointer truncate ${
                      active
                        ? 'bg-[#152836] border-[#75cbe8] text-[#eef5fb]'
                        : 'bg-[#0e151d] border-[#293847] text-[#9cb2c5] hover:text-[#eef5fb]'
                    }`}
                  >
                    {frame.name.split(' ')[0]}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Fixed Thumb-Zone Footer */}
        <footer className="shrink-0 px-3 sm:px-5 py-2.5 landscape-sm:py-1.5 bg-[#0b1118] border-t border-[#2a3a4a] flex justify-end">
          <GameButton
            type="submit"
            variant="primary"
            size="md"
            withOrnaments
            disabled={!isValid}
            className="w-full sm:w-auto sm:min-w-[180px]"
          >
            Начать игру
          </GameButton>
        </footer>
      </form>
    </div>
  );
};
