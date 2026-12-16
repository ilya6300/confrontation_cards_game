import React, { useState } from 'react';
import { LogIn, UserPlus, Shield, AlertCircle, Lock, User } from 'lucide-react';
import { GameButton } from './GameButton';
import { CornerRivets, RiftDivider } from './TacticalChrome';
import {
  loginWithPassword,
  registerWithPassword,
  type AccountBundleClient,
} from '../utils/apiClient';
import { sound } from '../utils/sound';

interface AuthGateScreenProps {
  onAuthenticated: (bundle: AccountBundleClient) => void;
}

export const AuthGateScreen: React.FC<AuthGateScreenProps> = ({
  onAuthenticated,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setLoading(true);
    sound.playUiClick();

    try {
      const bundle =
        mode === 'login'
          ? await loginWithPassword(username.trim(), password)
          : await registerWithPassword(
              username.trim(),
              password,
              nickname.trim() || undefined
            );
      sound.playSelect();
      onAuthenticated(bundle);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось выполнить вход');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh w-full bg-[#070b11] text-[#eef5fb] flex items-center justify-center p-3 sm:p-6 relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[480px] h-[260px] rounded-full bg-[#3ea6c9]/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-1/2 -translate-x-1/2 w-[420px] h-[220px] rounded-full bg-[#c74238]/12 blur-3xl"
      />

      <form
        onSubmit={handleSubmit}
        className="relative w-full max-w-md steel-plate rounded-[6px] border border-[#3d566d] p-5 sm:p-7 flex flex-col gap-4 shadow-[0_24px_60px_rgba(0,0,0,0.85)]"
      >
        <CornerRivets tone="rift" />

        <div className="flex flex-col items-center text-center gap-2">
          <div className="w-12 h-12 btn-chamfer steel-recessed border-[#67c2de] text-[#84d9f2] flex items-center justify-center">
            <Shield className="w-6 h-6" />
          </div>
          <div className="font-led text-[10px] uppercase tracking-[0.2em] text-[#7ecbe6]">
            Профиль и сетевые бои
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-bold uppercase tracking-[0.06em] text-[#eef6fc]">
            {mode === 'login' ? 'Вход в аккаунт' : 'Регистрация командира'}
          </h1>
          <RiftDivider className="w-40" />
        </div>

        {/* Switcher */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-[4px] bg-[#090e15] border border-[#2a3b4d]">
          <button
            type="button"
            onClick={() => {
              sound.playUiClick();
              setMode('login');
              setError(null);
            }}
            className={`h-9 rounded-[3px] font-display text-xs font-semibold uppercase tracking-[0.06em] flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              mode === 'login'
                ? 'bg-[#173647] border border-[#6bc4e0]/80 text-[#eef8fb]'
                : 'text-[#8ea5b9] hover:text-[#eef5fb]'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Вход</span>
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playUiClick();
              setMode('register');
              setError(null);
            }}
            className={`h-9 rounded-[3px] font-display text-xs font-semibold uppercase tracking-[0.06em] flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              mode === 'register'
                ? 'bg-[#133b2e] border border-[#4dd4a5]/80 text-[#ebfdf6]'
                : 'text-[#8ea5b9] hover:text-[#eef5fb]'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Создать</span>
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label
              htmlFor="auth-username"
              className="block font-display text-[11px] uppercase tracking-[0.08em] text-[#9bb3c7] mb-1"
            >
              Логин (3–24 символа, латиница / цифры / _)
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-[#6d8499] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="auth-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                minLength={3}
                maxLength={24}
                required
                placeholder="commander_01"
                className="w-full h-10 pl-9 pr-3 rounded-[4px] bg-[#070b10] border border-[#35485b] focus:border-[#79cce8] focus:outline-none text-sm text-[#f2f7fc] placeholder-[#566b80]"
              />
            </div>
          </div>

          {mode === 'register' && (
            <div>
              <label
                htmlFor="auth-nickname"
                className="block font-display text-[11px] uppercase tracking-[0.08em] text-[#9bb3c7] mb-1"
              >
                Позывной в игре (необязательно)
              </label>
              <input
                id="auth-nickname"
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                maxLength={18}
                placeholder="Командир"
                className="w-full h-10 px-3 rounded-[4px] bg-[#070b10] border border-[#35485b] focus:border-[#79cce8] focus:outline-none text-sm text-[#f2f7fc] placeholder-[#566b80]"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="auth-password"
              className="block font-display text-[11px] uppercase tracking-[0.08em] text-[#9bb3c7] mb-1"
            >
              Пароль (от 4 символов)
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#6d8499] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="auth-password"
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={4}
                maxLength={64}
                required
                placeholder="••••••"
                className="w-full h-10 pl-9 pr-3 rounded-[4px] bg-[#070b10] border border-[#35485b] focus:border-[#79cce8] focus:outline-none text-sm text-[#f2f7fc] placeholder-[#566b80]"
              />
            </div>
          </div>
        </div>

        {error && (
          <div className="p-2.5 rounded-[4px] bg-[#291014] border border-[#b94444]/80 flex items-center gap-2 text-xs text-[#ffd2cd]">
            <AlertCircle className="w-4 h-4 text-[#f87171] shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <GameButton
          type="submit"
          variant={mode === 'login' ? 'primary' : 'emerald'}
          size="lg"
          fullWidth
          withOrnaments
          disabled={loading}
        >
          {mode === 'login' ? (
            <LogIn className="w-4 h-4" />
          ) : (
            <UserPlus className="w-4 h-4" />
          )}
          <span>
            {loading
              ? 'Подключение...'
              : mode === 'login'
              ? 'Войти в игру'
              : 'Создать профиль'}
          </span>
        </GameButton>

        <p className="text-[11px] text-center text-[#8ca3b8] leading-snug">
          Колоды, карты, улучшения, кампания и награды сохраняются в базе данных
          сервера.
        </p>
      </form>
    </div>
  );
};
