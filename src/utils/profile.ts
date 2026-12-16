import balaclavaSoldierImg from '../assets/images/avatar_balaclava_soldier_1796506330017.jpg';
import cyberCommanderImg from '../assets/images/avatar_cyber_commander_1796506330095.jpg';
import conjurerImg from '../assets/images/avatar_conjurer_1796506331551.jpg';

export type ProfileAvatarId = 'balaclava_soldier' | 'cyber_commander' | 'conjurer';
export type ProfileFrameId = 'steel' | 'cyber' | 'bronze' | 'crimson' | 'radar_pulse' | 'prism_gold';

export interface ProfileAvatarOption {
  id: ProfileAvatarId;
  name: string;
  role: string;
  image: string;
}

export interface ProfileFrameOption {
  id: ProfileFrameId;
  name: string;
  outerGradient: string;
  innerBorder: string;
  glow: string;
  accentText: string;
  price: number;
  animated?: boolean;
}

export interface UserProfile {
  uuid: string;
  nickname: string;
  level: number;
  xp: number;
  avatarId: ProfileAvatarId;
  frameId: ProfileFrameId;
  createdAt: number;
}

const PROFILE_STORAGE_KEY = 'card_game_player_profile_v1';

export const PROFILE_AVATARS: ProfileAvatarOption[] = [
  {
    id: 'balaclava_soldier',
    name: 'Солдат в балаклаве',
    role: 'Штурмовик Сопротивления',
    image: balaclavaSoldierImg,
  },
  {
    id: 'cyber_commander',
    name: 'Кибер-командор',
    role: 'Командир киберпришельцев',
    image: cyberCommanderImg,
  },
  {
    id: 'conjurer',
    name: 'Заклинатель',
    role: 'Маг Тёмной стороны',
    image: conjurerImg,
  },
];

export const PROFILE_FRAMES: ProfileFrameOption[] = [
  {
    id: 'steel',
    name: 'Стальной бастион',
    outerGradient: 'from-[#a6dcf0] via-[#4d7c96] to-[#1a2b38]',
    innerBorder: 'border-[#6cb8d6]/70',
    glow: 'shadow-[0_0_16px_rgba(108,184,214,0.35)]',
    accentText: 'text-[#8ad7f2]',
    price: 0,
  },
  {
    id: 'cyber',
    name: 'Кибер-контур',
    outerGradient: 'from-[#7af5d0] via-[#1f8a70] to-[#0a2c24]',
    innerBorder: 'border-[#4ee6b8]/75',
    glow: 'shadow-[0_0_16px_rgba(78,230,184,0.35)]',
    accentText: 'text-[#6ef2c9]',
    price: 0,
  },
  {
    id: 'bronze',
    name: 'Командирская бронза',
    outerGradient: 'from-[#f3ca8c] via-[#a3602b] to-[#361c0b]',
    innerBorder: 'border-[#e09d58]/75',
    glow: 'shadow-[0_0_16px_rgba(224,157,88,0.35)]',
    accentText: 'text-[#f2bc79]',
    price: 0,
  },
  {
    id: 'crimson',
    name: 'Печать Бездны',
    outerGradient: 'from-[#f08b84] via-[#8c272e] to-[#2e0b0f]',
    innerBorder: 'border-[#de5959]/75',
    glow: 'shadow-[0_0_16px_rgba(222,89,89,0.35)]',
    accentText: 'text-[#f2857e]',
    price: 0,
  },
  {
    id: 'radar_pulse',
    name: 'Импульс радара',
    outerGradient: 'from-[#7dd3fc] via-[#0ea5e9] to-[#1e1b4b]',
    innerBorder: 'border-[#38bdf8]/90',
    glow: 'shadow-[0_0_22px_rgba(56,189,248,0.55)]',
    accentText: 'text-[#7dd3fc]',
    price: 2600,
    animated: true,
  },
  {
    id: 'prism_gold',
    name: 'Золотая корона',
    outerGradient: 'from-[#fef08a] via-[#f59e0b] to-[#78350f]',
    innerBorder: 'border-[#fde047]/90',
    glow: 'shadow-[0_0_24px_rgba(245,158,11,0.6)]',
    accentText: 'text-[#fde047]',
    price: 4200,
    animated: true,
  },
];

export function generatePlayerUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const hex = () => Math.floor(Math.random() * 0x10000).toString(16).padStart(4, '0');
  return `${hex()}${hex()}-${hex()}-4${hex().slice(1)}-${((8 + Math.floor(Math.random() * 4)).toString(16))}${hex().slice(1)}-${hex()}${hex()}${hex()}`;
}

export function getXpRequiredForNextLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return 100 + (safeLevel - 1) * 50;
}

export function getProfileXpPercent(profile: UserProfile): number {
  const needed = getXpRequiredForNextLevel(profile.level);
  if (needed <= 0) return 0;
  return Math.max(0, Math.min(99, Math.round((profile.xp / needed) * 100)));
}

export function getAvatarById(id: ProfileAvatarId): ProfileAvatarOption {
  return PROFILE_AVATARS.find((a) => a.id === id) ?? PROFILE_AVATARS[0];
}

export function getFrameById(id: ProfileFrameId): ProfileFrameOption {
  return PROFILE_FRAMES.find((f) => f.id === id) ?? PROFILE_FRAMES[0];
}

function normalizeAvatarId(value: unknown): ProfileAvatarId {
  if (value === 'balaclava_soldier' || value === 'cyber_commander' || value === 'conjurer') {
    return value;
  }
  return 'balaclava_soldier';
}

function normalizeFrameId(value: unknown): ProfileFrameId {
  if (
    value === 'steel' ||
    value === 'cyber' ||
    value === 'bronze' ||
    value === 'crimson' ||
    value === 'radar_pulse' ||
    value === 'prism_gold'
  ) {
    return value;
  }
  return 'steel';
}

export function hasStoredUserProfile(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    return typeof parsed?.nickname === 'string' && parsed.nickname.trim().length > 0;
  } catch {
    return false;
  }
}

export function createDefaultProfile(nickname = 'Командир', avatarId: ProfileAvatarId = 'balaclava_soldier', frameId: ProfileFrameId = 'steel'): UserProfile {
  return {
    uuid: generatePlayerUuid(),
    nickname: nickname.trim() || 'Командир',
    level: 1,
    xp: 0,
    avatarId,
    frameId,
    createdAt: Date.now(),
  };
}

let remoteProfileMode = false;
let serverHydratedProfile: UserProfile | null = null;
let profileSyncHook: ((profile: UserProfile) => void) | null = null;

export function setRemoteProfileMode(enabled: boolean): void {
  remoteProfileMode = enabled;
  if (!enabled) {
    serverHydratedProfile = null;
  }
}

export function setProfileSyncHook(hook: ((profile: UserProfile) => void) | null): void {
  profileSyncHook = hook;
}

export function hydrateUserProfile(profile: UserProfile): UserProfile {
  const normalized: UserProfile = {
    ...profile,
    nickname: profile.nickname.trim().slice(0, 18) || 'Командир',
    level: Math.max(1, Math.floor(profile.level)),
    xp: Math.max(0, Math.floor(profile.xp)),
    avatarId: normalizeAvatarId(profile.avatarId),
    frameId: normalizeFrameId(profile.frameId),
  };
  serverHydratedProfile = normalized;
  return normalized;
}

export function loadUserProfile(): UserProfile {
  if (remoteProfileMode && serverHydratedProfile) {
    return serverHydratedProfile;
  }
  if (typeof window === 'undefined') {
    return createDefaultProfile();
  }
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) {
      return createDefaultProfile();
    }
    const parsed = JSON.parse(raw);
    const nickname =
      typeof parsed?.nickname === 'string' && parsed.nickname.trim().length > 0
        ? parsed.nickname.trim().slice(0, 18)
        : 'Командир';
    const uuid =
      typeof parsed?.uuid === 'string' && parsed.uuid.trim().length > 0
        ? parsed.uuid.trim()
        : generatePlayerUuid();
    const level =
      typeof parsed?.level === 'number' && Number.isFinite(parsed.level) && parsed.level >= 1
        ? Math.floor(parsed.level)
        : 1;
    const xp =
      typeof parsed?.xp === 'number' && Number.isFinite(parsed.xp) && parsed.xp >= 0
        ? Math.floor(parsed.xp)
        : 0;

    return {
      uuid,
      nickname,
      level,
      xp,
      avatarId: normalizeAvatarId(parsed?.avatarId),
      frameId: normalizeFrameId(parsed?.frameId),
      createdAt:
        typeof parsed?.createdAt === 'number' && Number.isFinite(parsed.createdAt)
          ? parsed.createdAt
          : Date.now(),
    };
  } catch {
    return createDefaultProfile();
  }
}

export function saveUserProfile(profile: UserProfile): UserProfile {
  const normalized: UserProfile = {
    ...profile,
    nickname: profile.nickname.trim().slice(0, 18) || 'Командир',
    level: Math.max(1, Math.floor(profile.level)),
    xp: Math.max(0, Math.floor(profile.xp)),
    avatarId: normalizeAvatarId(profile.avatarId),
    frameId: normalizeFrameId(profile.frameId),
  };

  if (remoteProfileMode) {
    serverHydratedProfile = normalized;
    profileSyncHook?.(normalized);
    return normalized;
  }

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // ignore storage errors
    }
  }
  return normalized;
}

export interface AwardXpResult {
  profile: UserProfile;
  previousLevel: number;
  newLevel: number;
  gainedLevels: number[];
}

export function awardProfileXpDetailed(profile: UserProfile, gainedXp: number): AwardXpResult {
  if (gainedXp <= 0) {
    return {
      profile,
      previousLevel: profile.level,
      newLevel: profile.level,
      gainedLevels: [],
    };
  }
  const previousLevel = profile.level;
  let nextLevel = profile.level;
  let nextXp = profile.xp + Math.floor(gainedXp);
  const gainedLevels: number[] = [];

  while (nextXp >= getXpRequiredForNextLevel(nextLevel)) {
    nextXp -= getXpRequiredForNextLevel(nextLevel);
    nextLevel += 1;
    gainedLevels.push(nextLevel);
  }

  const saved = saveUserProfile({
    ...profile,
    level: nextLevel,
    xp: nextXp,
  });

  return {
    profile: saved,
    previousLevel,
    newLevel: nextLevel,
    gainedLevels,
  };
}

export function awardProfileXp(profile: UserProfile, gainedXp: number): UserProfile {
  return awardProfileXpDetailed(profile, gainedXp).profile;
}

export function resetUserProfile(): UserProfile {
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(PROFILE_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  }
  return saveUserProfile(createDefaultProfile());
}
