import React, { useEffect, useRef } from 'react';
import { LogEntry } from '../types/game';
import { CornerRivets, LedCounter } from './TacticalChrome';
import {
  Skull,
  Shield,
  ShieldAlert,
  Wind,
  ZapOff,
  Sparkles,
  RotateCcw,
  Eye,
  RefreshCw,
  Ban,
  Swords,
  ScrollText,
  X,
  ShieldOff,
  BrainCircuit,
  TimerReset,
} from 'lucide-react';

interface BattleLogProps {
  logs: LogEntry[];
  title?: string;
  maxHeight?: string;
  className?: string;
  onClose?: () => void;
}

function isRoundBannerLog(message: string): boolean {
  return (
    message.startsWith('=== НАЧАЛО ХОДА') ||
    message.startsWith('--- БОЙ #')
  );
}

function formatRoundBanner(message: string): string {
  return message
    .replace(/^===\s*/, '')
    .replace(/\s*===.*$/, '')
    .replace(/^---\s*/, '')
    .replace(/\s*---$/, '')
    .trim();
}

export const BattleLog: React.FC<BattleLogProps> = ({
  logs,
  title = 'Журнал боя',
  maxHeight = 'max-h-64',
  className = '',
  onClose,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [logs]);

  const getLogAccent = (type: LogEntry['type']) => {
    switch (type) {
      case 'destroy':
        return {
          icon: <Skull className="w-3.5 h-3.5 text-[#f06760] shrink-0 mt-0.5" />,
          textClass: 'text-[#f6d5d2]',
          bgClass: 'bg-[#211013]/55',
          indent: true,
        };
      case 'armor_break':
      case 'strip_armor':
        return {
          icon:
            type === 'strip_armor' ? (
              <ShieldOff className="w-3.5 h-3.5 text-[#f08c48] shrink-0 mt-0.5" />
            ) : (
              <ShieldAlert className="w-3.5 h-3.5 text-[#f0a848] shrink-0 mt-0.5" />
            ),
          textClass: 'text-[#fae3bf]',
          bgClass: 'bg-[#24190c]/55',
          indent: true,
        };
      case 'dodge':
        return {
          icon: <Wind className="w-3.5 h-3.5 text-[#b58cf5] shrink-0 mt-0.5" />,
          textClass: 'text-[#e9dcff]',
          bgClass: 'bg-[#1a1326]/55',
          indent: true,
        };
      case 'protect':
        return {
          icon: <Shield className="w-3.5 h-3.5 text-[#67cfe0] shrink-0 mt-0.5" />,
          textClass: 'text-[#d8f1f5]',
          bgClass: 'bg-[#0f2026]/50',
          indent: true,
        };
      case 'disable':
        return {
          icon: <ZapOff className="w-3.5 h-3.5 text-[#e89854] shrink-0 mt-0.5" />,
          textClass: 'text-[#f5e1ce]',
          bgClass: 'bg-[#21160f]/50',
          indent: true,
        };
      case 'hypnotize':
        return {
          icon: <BrainCircuit className="w-3.5 h-3.5 text-[#e879f9] shrink-0 mt-0.5" />,
          textClass: 'text-[#f5d8fc]',
          bgClass: 'bg-[#26112b]/55',
          indent: true,
        };
      case 'reduce_initiative':
        return {
          icon: <TimerReset className="w-3.5 h-3.5 text-[#f59e0b] shrink-0 mt-0.5" />,
          textClass: 'text-[#faebc8]',
          bgClass: 'bg-[#21190c]/50',
          indent: true,
        };
      case 'revive':
        return {
          icon: <Sparkles className="w-3.5 h-3.5 text-[#cf84f0] shrink-0 mt-0.5" />,
          textClass: 'text-[#efdcf7]',
          bgClass: 'bg-[#1c1224]/50',
          indent: true,
        };
      case 'rewind':
        return {
          icon: <RotateCcw className="w-3.5 h-3.5 text-[#e0b266] shrink-0 mt-0.5" />,
          textClass: 'text-[#f2e6d0]',
          bgClass: '',
          indent: true,
        };
      case 'reveal':
        return {
          icon: <Eye className="w-3.5 h-3.5 text-[#8ccae6] shrink-0 mt-0.5" />,
          textClass: 'text-[#dcecf5]',
          bgClass: '',
          indent: true,
        };
      case 'replace':
        return {
          icon: <RefreshCw className="w-3.5 h-3.5 text-[#7cc2de] shrink-0 mt-0.5" />,
          textClass: 'text-[#dcecf5]',
          bgClass: '',
          indent: true,
        };
      case 'restore_stats':
        return {
          icon: <RefreshCw className="w-3.5 h-3.5 text-[#5ce6b0] shrink-0 mt-0.5" />,
          textClass: 'text-[#d4fae9]',
          bgClass: 'bg-[#0e261d]/55',
          indent: true,
        };
      case 'grant_dodge':
        return {
          icon: <Wind className="w-3.5 h-3.5 text-[#5ce6b0] shrink-0 mt-0.5" />,
          textClass: 'text-[#d4fae9]',
          bgClass: 'bg-[#0e261d]/55',
          indent: true,
        };
      case 'cancel':
      case 'fail':
        return {
          icon: <Ban className="w-3.5 h-3.5 text-[#e36976] shrink-0 mt-0.5" />,
          textClass: 'text-[#f2d8dc]',
          bgClass: 'bg-[#1f1116]/45',
          indent: true,
        };
      case 'activate':
        return {
          icon: <Swords className="w-3.5 h-3.5 text-[#e8874d] shrink-0 mt-0.5" />,
          textClass: 'text-[#f5ecdf] font-medium',
          bgClass: '',
          indent: false,
        };
      default:
        return {
          icon: null,
          textClass: 'text-[#a9b4c0]',
          bgClass: '',
          indent: false,
        };
    }
  };

  return (
    <div
      className={`relative w-full rounded-[6px] steel-plate overflow-hidden flex flex-col ${className}`}
    >
      <CornerRivets inset="sm" tone="rift" />

      {/* Header Plate */}
      <div className="px-3 sm:px-4 py-2 bg-gradient-to-b from-[#1f2d3b] via-[#151f29] to-[#0f161e] border-b border-[#34485c] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <ScrollText className="w-4 h-4 text-[#85d3ed] shrink-0" />
          <span className="font-display text-xs sm:text-[13px] font-bold tracking-[0.06em] text-[#eef5fb] uppercase truncate">
            {title}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <LedCounter value={logs.length} size="xs" minDigits={2} />
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Закрыть"
              className="w-8 h-8 rounded-[4px] bg-[#141e29] hover:bg-[#1e2d3d] border border-[#34495e] hover:border-[#78cce8] flex items-center justify-center text-[#d2e2f0] hover:text-white transition-colors cursor-pointer shrink-0 active:scale-95"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Unified Tactical Terminal Feed */}
      <div
        ref={containerRef}
        className={`bg-[#080c12]/95 steel-scrollbar px-3 py-2.5 overflow-y-auto flex-1 font-sans text-xs scroll-smooth ${maxHeight}`}
      >
        {logs.length === 0 ? (
          <div className="text-center py-8 text-[#90a6ba] text-xs">
            Журнал боя пуст
          </div>
        ) : (
          <div className="divide-y divide-white/[0.05]">
            {logs.map((entry) => {
              if (entry.type === 'info' && isRoundBannerLog(entry.message)) {
                return (
                  <div
                    key={entry.id}
                    className="py-2.5 flex items-center gap-2 border-none"
                  >
                    <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[#3d4a57] to-[#4f6273]" />
                    <span className="font-display text-[11px] font-semibold uppercase tracking-[0.09em] text-[#8fd4ea] text-center">
                      {formatRoundBanner(entry.message)}
                    </span>
                    <span className="h-px flex-1 bg-gradient-to-l from-transparent via-[#3d4a57] to-[#4f6273]" />
                  </div>
                );
              }

              const accent = getLogAccent(entry.type);

              return (
                <div
                  key={entry.id}
                  className={`py-2 px-2 flex items-start gap-2 text-[12px] leading-relaxed rounded-[3px] ${
                    accent.bgClass
                  } ${accent.indent ? 'pl-4' : ''}`}
                >
                  {accent.icon}
                  <div className={`flex-1 min-w-0 ${accent.textClass}`}>
                    {entry.message}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
