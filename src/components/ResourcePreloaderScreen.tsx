import React, { useEffect, useRef, useState } from 'react';
import { CornerRivets } from './TacticalChrome';
import {
  AssetPreloadProgress,
  preloadAllGameResources,
} from '../utils/imagePreloader';
import loadingSilhouetteBg from '../assets/images/menu_three_factions_bg_1796390795480.jpg';

interface ResourcePreloaderScreenProps {
  onComplete: () => void;
}

const LOADING_STATUS_LINES: string[] = [
  'Играем со снайпером в прятки...',
  'Пытаемся подружить медика и некроманта...',
  'Угощаем вампира коктейлем «Кровавая Мэри»...',
  'Будим демона...',
  'Готовим план нападения на Землю...',
  'Выслушиваем старого колдуна о том, что раньше было лучше...',
  'Прикручиваем броню боевым роботам на саморезы...',
  'Идём в гости в цитадель Тьмы...',
  'Путаем координаты артиллеристу...',
  'Прячем маяк киберпришельцев...',
  'Ищем астрального разведчика...'
];


const APP_VERSION = `v${__APP_VERSION__}`;

export const ResourcePreloaderScreen: React.FC<ResourcePreloaderScreenProps> = ({
  onComplete,
}) => {
  const [progress, setProgress] = useState<AssetPreloadProgress>({
    loaded: 0,
    total: 1,
    percent: 0,
    phaseLabel: 'Подготовка...',
    isComplete: false,
  });
  const [statusIndex, setStatusIndex] = useState(() =>
    Math.floor(Math.random() * LOADING_STATUS_LINES.length)
  );

  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const startedRef = useRef(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setStatusIndex((prev) => (prev + 1) % LOADING_STATUS_LINES.length);
    }, 2600);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    let cancelled = false;
    let finishTimer: number | null = null;

    void preloadAllGameResources((nextProgress) => {
      if (cancelled) return;
      setProgress(nextProgress);
    }).then(() => {
      if (cancelled) return;
      finishTimer = window.setTimeout(() => {
        if (!cancelled) {
          onCompleteRef.current();
        }
      }, 220);
    });

    return () => {
      cancelled = true;
      if (finishTimer !== null) {
        window.clearTimeout(finishTimer);
      }
    };
  }, []);

  const clampedPercent = Math.max(0, Math.min(100, progress.percent));

  return (
    <div className="relative h-dvh w-full flex flex-col items-center justify-between px-4 py-5 sm:p-6 bg-[#070b10] text-[#eef5fb] overflow-hidden select-none">
      {/* Dark atmospheric 3-faction silhouette backdrop */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <img
          src={loadingSilhouetteBg}
          alt=""
          referrerPolicy="no-referrer"
          draggable={false}
          className="w-full h-full object-cover object-top opacity-40 brightness-[0.55] contrast-[1.12] saturate-[0.75] scale-[1.04]"
        />
        {/* Deep dark teal-slate vignette for crisp contrast */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at 50% 34%, rgba(18, 38, 52, 0.25) 0%, rgba(7, 11, 17, 0.78) 58%, rgba(5, 8, 12, 0.96) 100%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(6,11,16,0.75) 0%, rgba(8,14,20,0.22) 32%, rgba(7,10,15,0.86) 72%, rgba(5,8,12,0.97) 100%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 75% 78%, rgba(212, 118, 52, 0.14) 0%, transparent 45%), radial-gradient(circle at 22% 28%, rgba(86, 188, 224, 0.12) 0%, transparent 45%)',
          }}
        />
      </div>

      {/* Top balance spacer so silhouettes are visible above the center panel */}
      <div className="relative z-10 flex-1 min-h-4" />

      {/* Center Dark Techno-Military Metallic Panel */}
      <div className="relative z-10 w-full max-w-[390px] sm:max-w-[440px] card-bevel-chamfer p-[1.5px] bg-gradient-to-b from-[#82cde6]/60 via-[#3b5468] to-[#1a242e] shadow-[0_24px_64px_rgba(0,0,0,0.94)]">
        <div className="card-bevel-chamfer relative w-full steel-plate border-0 px-5 py-6 sm:px-7 sm:py-7 flex flex-col items-center text-center overflow-hidden">
          <CornerRivets tone="rift" />

          {/* Subtle cyan top & bottom rim glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[#7ce0ff]/75 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-14 bottom-0 h-px bg-gradient-to-r from-transparent via-[#62c8e8]/45 to-transparent"
          />

          {/* Subtle engraved PCB corner traces */}
          <svg
            aria-hidden="true"
            viewBox="0 0 120 40"
            className="pointer-events-none absolute top-2 right-5 w-24 h-8 text-[#5fb9d8]/20"
            fill="none"
          >
            <path d="M10 8H62L74 20H110" stroke="currentColor" strokeWidth="1" />
            <path d="M40 16H58L66 24H96" stroke="currentColor" strokeWidth="1" />
            <circle cx="10" cy="8" r="2" fill="currentColor" />
            <circle cx="110" cy="20" r="2" fill="currentColor" />
          </svg>
          <svg
            aria-hidden="true"
            viewBox="0 0 120 40"
            className="pointer-events-none absolute bottom-2 left-5 w-24 h-8 text-[#5fb9d8]/18"
            fill="none"
          >
            <path d="M110 32H58L46 20H10" stroke="currentColor" strokeWidth="1" />
            <circle cx="110" cy="32" r="2" fill="currentColor" />
            <circle cx="10" cy="20" r="2" fill="currentColor" />
          </svg>

          <div className="font-led text-[10px] sm:text-[11px] uppercase tracking-[0.28em] text-[#7ed6f2] mb-1.5">
            ИНИЦИАЛИЗАЦИЯ СИСТЕМ
          </div>

          <h1 className="font-display text-[28px] sm:text-[34px] font-bold uppercase tracking-[0.06em] leading-none text-transparent bg-clip-text bg-gradient-to-b from-[#ffffff] via-[#e4ecf4] to-[#98aab9] drop-shadow-[0_3px_10px_rgba(0,0,0,0.9)] whitespace-nowrap">
            ТАКТИЧЕСКИЙ РУБЕЖ
          </h1>

          {/* Thin metallic divider */}
          <div
            aria-hidden="true"
            className="w-full h-px my-4 bg-gradient-to-r from-transparent via-[#49667e]/70 to-transparent"
          />

          {/* Progress section */}
          <div className="w-full flex flex-col gap-2 text-left">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-display text-xs sm:text-sm font-semibold uppercase tracking-[0.06em] text-[#eef5fb]">
                ЗАГРУЗКА БОЕВОГО МОДУЛЯ...
              </span>
              <span className="font-led text-sm sm:text-base font-bold text-[#6ad8f7] tabular-nums shrink-0">
                {clampedPercent}%
              </span>
            </div>

            {/* Recessed Progress Bar */}
            <div
              role="progressbar"
              aria-valuenow={clampedPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Загрузка игры"
              className="relative w-full h-3.5 sm:h-4 rounded-[3px] steel-recessed border border-[#355269] overflow-hidden p-[2px]"
            >
              <div
                className="relative h-full rounded-[2px] bg-gradient-to-r from-[#2e99bd] via-[#67d5f7] to-[#f4be7b] transition-[width] duration-150 ease-out shadow-[0_0_12px_rgba(103,213,247,0.65)]"
                style={{ width: `${Math.max(4, clampedPercent)}%` }}
              >
                <span
                  aria-hidden="true"
                  className="absolute right-0 top-0 bottom-0 w-2 bg-[#ffe3b0]/85 blur-[1px]"
                />
              </div>
            </div>

            {/* Single short status line */}
            <div className="text-[11px] sm:text-xs text-[#9eb4c8] truncate pt-0.5">
              {LOADING_STATUS_LINES[statusIndex]}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom spacer */}
      <div className="relative z-10 flex-1 min-h-4" />

      {/* Compact technical version line */}
      <footer className="relative z-10 shrink-0 w-full max-w-[360px] flex items-center justify-center gap-2 pb-[env(safe-area-inset-bottom)]">
        <span
          aria-hidden="true"
          className="flex-1 h-px bg-gradient-to-r from-transparent to-[#3a4f63]/70"
        />
        <span className="font-led text-[10px] sm:text-[11px] tracking-[0.1em] text-[#8399ad] whitespace-nowrap tabular-nums">
          {APP_VERSION}
        </span>
        <span
          aria-hidden="true"
          className="flex-1 h-px bg-gradient-to-l from-transparent to-[#3a4f63]/70"
        />
      </footer>
    </div>
  );
};
