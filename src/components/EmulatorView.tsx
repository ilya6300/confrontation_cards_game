import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BattleFormat } from '../types/game';
import {
  ComboStatRow,
  EMULATOR_MATCHES_PER_MODE,
  EmulatorProgress,
  EmulatorSelectionMode,
  EmulatorStatsReport,
  ModeRaceStats,
  runEmulatorSuite,
} from '../engine/emulator';
import { GameButton } from './GameButton';
import { AudioControlsButton } from './AudioControlsButton';
import { FullscreenButton } from './FullscreenButton';
import { sound } from '../utils/sound';
import { Play, RotateCcw, Square } from 'lucide-react';

interface EmulatorViewProps {
  onBackToMenu: () => void;
}

type ComboScope = 'all' | BattleFormat;

function formatPct(value: number): string {
  return `${value.toFixed(1)}%`;
}

export const EmulatorView: React.FC<EmulatorViewProps> = ({ onBackToMenu }) => {
  const [selectionMode, setSelectionMode] = useState<EmulatorSelectionMode>('bot');
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState<EmulatorProgress>({
    completed: 0,
    total: EMULATOR_MATCHES_PER_MODE * 2,
    currentFormat: 'custom_15',
  });
  const [report, setReport] = useState<EmulatorStatsReport | null>(null);
  const [comboScope, setComboScope] = useState<ComboScope>('all');
  const [errorText, setErrorText] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const startSimulation = useCallback(async (modeOverride?: EmulatorSelectionMode) => {
    const activeMode = modeOverride ?? selectionMode;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsRunning(true);
    setErrorText(null);
    setProgress({
      completed: 0,
      total: EMULATOR_MATCHES_PER_MODE * 2,
      currentFormat: 'custom_15',
    });

    try {
      const result = await runEmulatorSuite({
        matchesPerMode: EMULATOR_MATCHES_PER_MODE,
        selectionMode: activeMode,
        signal: controller.signal,
        onProgress: (p) => setProgress(p),
      });
      if (!controller.signal.aborted) {
        setReport(result);
      }
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        setErrorText('Не удалось завершить серию матчей.');
      }
    } finally {
      if (abortRef.current === controller) {
        setIsRunning(false);
      }
    }
  }, [selectionMode]);

  const stopSimulation = () => {
    sound.playUiClick();
    abortRef.current?.abort();
    setIsRunning(false);
  };

  useEffect(() => {
    void startSimulation('bot');
    return () => {
      abortRef.current?.abort();
    };
    // Run initial 50+50 bot-vs-bot simulation automatically on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const progressPct =
    progress.total > 0
      ? Math.round((progress.completed / progress.total) * 100)
      : 0;

  const modeRows: ModeRaceStats[] = report
    ? [report.modes.custom_15, report.modes.all_cards, report.overall]
    : [];

  const activeScopeCombos = report?.topCombosByScope[comboScope];

  const renderComboTable = (
    title: string,
    accentClass: string,
    rows: ComboStatRow[],
    minMatches: number
  ) => (
    <div className="steel-plate rounded-[6px] overflow-hidden">
      <div className="px-4 py-2.5 bg-gradient-to-b from-[#1a2531] via-[#131c25] to-[#0e151d] border-b border-[#314456] flex items-center justify-between gap-3">
        <h3 className={`font-display text-sm font-semibold uppercase tracking-[0.08em] ${accentClass}`}>
          {title}
        </h3>
        <span className="font-led text-[11px] text-[#9cb2c7] tabular-nums whitespace-nowrap shrink-0">
          Мин. матчей: {minMatches}
        </span>
      </div>

      {rows.length === 0 ? (
        <div className="px-4 py-6 text-center text-xs text-[#90a6ba]">
          Недостаточно сыгранных связок из 3 карт.
        </div>
      ) : (
        <div className="overflow-x-auto steel-scrollbar">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#273646] bg-[#0b1118]/90 text-[11px] font-medium uppercase tracking-[0.06em] text-[#90a6ba]">
                <th className="py-2 pl-4 pr-2 w-10 text-right">#</th>
                <th className="py-2 px-2">Связка (3 карты)</th>
                <th className="py-2 px-2 whitespace-nowrap">Выжили в конце раунда</th>
                <th className="py-2 px-2 text-right whitespace-nowrap">Матчей</th>
                <th className="py-2 px-2 text-right whitespace-nowrap">Побед</th>
                <th className="py-2 px-2 text-right whitespace-nowrap">Пораж.</th>
                <th className="py-2 px-2 text-right whitespace-nowrap">Ничьих</th>
                <th className="py-2 px-2 text-right whitespace-nowrap">Раундов</th>
                <th className="py-2 pl-2 pr-4 text-right whitespace-nowrap">Винрейт</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#22303e] text-xs">
              {rows.map((row, idx) => (
                <tr
                  key={row.key}
                  className="hover:bg-[#172330]/75 transition-colors align-top"
                >
                  <td className="py-2.5 pl-4 pr-2 text-right font-led text-[#90a6ba] tabular-nums">
                    {idx + 1}
                  </td>
                  <td className="py-2.5 px-2 text-[#eef5fb] font-medium">
                    {row.cardNames.join(' · ')}
                  </td>
                  <td className="py-2.5 px-2">
                    <div className="space-y-0.5">
                      {row.survivorStats.map((s) => (
                        <div
                          key={s.cardId}
                          className="flex items-center justify-between gap-3 text-[11px] leading-snug"
                        >
                          <span
                            className={
                              s.survivedRounds > 0
                                ? 'text-[#d9e3ec]'
                                : 'text-[#6c7682]'
                            }
                          >
                            {s.cardName}
                          </span>
                          <span
                            className={`font-led tabular-nums whitespace-nowrap ${
                              s.survivalRate >= 50
                                ? 'text-[#9ad99c]'
                                : s.survivedRounds > 0
                                ? 'text-[#c5ced8]'
                                : 'text-[#6c7682]'
                            }`}
                          >
                            {Math.round(s.survivalRate)}% ({s.survivedRounds}/{row.roundsUsed})
                          </span>
                        </div>
                      ))}
                    </div>
                  </td>
                  <td className="py-2.5 px-2 text-right font-led text-[#c5ced8] tabular-nums">
                    {row.matchesPlayed}
                  </td>
                  <td className="py-2.5 px-2 text-right font-led text-[#9ad99c] tabular-nums">
                    {row.matchesWon}
                  </td>
                  <td className="py-2.5 px-2 text-right font-led text-[#e08b7e] tabular-nums">
                    {row.matchesLost}
                  </td>
                  <td className="py-2.5 px-2 text-right font-led text-[#98a4b0] tabular-nums">
                    {row.matchesDrawn}
                  </td>
                  <td className="py-2.5 px-2 text-right font-led text-[#98a4b0] tabular-nums">
                    {row.roundsUsed}
                  </td>
                  <td className="py-2.5 pl-2 pr-4 text-right font-led font-semibold text-[#f3eadc] tabular-nums">
                    {formatPct(row.winRate)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  return (
    <div className="h-dvh w-screen overflow-hidden bg-[#080c12] text-[#eef5fb] flex flex-col">
      <header className="relative z-20 h-10 sm:h-11 landscape-sm:h-9 px-2.5 sm:px-5 steel-bar border-x-0 border-t-0 border-b-[#364b60] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          <GameButton
            variant="secondary"
            size="xs"
            onClick={() => {
              abortRef.current?.abort();
              onBackToMenu();
            }}
            className="shrink-0"
          >
            ← Меню
          </GameButton>
          <div className="h-4 w-px bg-[#354759] shrink-0" />
          <h1 className="font-display text-xs sm:text-sm font-semibold text-[#eef5fb] uppercase tracking-[0.08em] sm:tracking-[0.1em] truncate">
            <span className="sm:hidden">Эмулятор боёв</span>
            <span className="hidden sm:inline">
              Эмулятор боёв · {EMULATOR_MATCHES_PER_MODE} Битва + {EMULATOR_MATCHES_PER_MODE} Куча-мала
            </span>
          </h1>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div className="hidden sm:block">
            <AudioControlsButton />
          </div>
          <FullscreenButton />
        </div>
      </header>

      <main className="flex-1 min-h-0 overflow-y-auto steel-scrollbar">
        <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5">
        {/* Control Bar */}
        <section className="steel-plate rounded-[6px] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#9cb2c7] whitespace-nowrap">
              Выбор карт в раунде:
            </span>
            <div className="inline-flex rounded-[4px] border border-[#2f4254] bg-[#0b1118] p-0.5">
              <button
                type="button"
                disabled={isRunning}
                onClick={() => {
                  sound.playUiClick();
                  setSelectionMode('bot');
                  void startSimulation('bot');
                }}
                className={`px-2.5 py-1 text-xs font-medium rounded-[3px] whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-60 ${
                  selectionMode === 'bot'
                    ? 'bg-[#173647] text-[#9de0f4] border border-[#5bb8d6]/50'
                    : 'text-[#90a6ba] hover:text-[#eef5fb]'
                }`}
              >
                Бот ИИ
              </button>
              <button
                type="button"
                disabled={isRunning}
                onClick={() => {
                  sound.playUiClick();
                  setSelectionMode('random');
                  void startSimulation('random');
                }}
                className={`px-2.5 py-1 text-xs font-medium rounded-[3px] whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-60 ${
                  selectionMode === 'random'
                    ? 'bg-[#173647] text-[#9de0f4] border border-[#5bb8d6]/50'
                    : 'text-[#90a6ba] hover:text-[#eef5fb]'
                }`}
              >
                Случайные карты
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {report && !isRunning && (
              <span className="font-led text-xs text-[#98a4b0] tabular-nums whitespace-nowrap">
                {report.totalMatches} матчей · {(report.durationMs / 1000).toFixed(2)} с
              </span>
            )}

            {isRunning ? (
              <GameButton variant="crimson" size="sm" onClick={stopSimulation}>
                <Square className="w-3.5 h-3.5" />
                <span>Стоп</span>
              </GameButton>
            ) : (
              <GameButton
                variant="emerald"
                size="sm"
                onClick={() => {
                  sound.playSelect();
                  void startSimulation();
                }}
              >
                {report ? (
                  <RotateCcw className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
                <span>
                  {report
                    ? `Перезапустить (${EMULATOR_MATCHES_PER_MODE} + ${EMULATOR_MATCHES_PER_MODE})`
                    : `Запустить (${EMULATOR_MATCHES_PER_MODE} + ${EMULATOR_MATCHES_PER_MODE})`}
                </span>
              </GameButton>
            )}
          </div>
        </section>

        {isRunning && (
          <section className="steel-plate rounded-[6px] px-4 py-3 space-y-2">
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="text-[#c9d2dc]">
                Идёт расчёт:{' '}
                {progress.currentFormat === 'custom_15'
                  ? 'режим «Битва» (15×15)'
                  : 'режим «Куча-мала» (22×22)'}
              </span>
              <span className="font-led text-[#ece2d3] tabular-nums whitespace-nowrap">
                {progress.completed} / {progress.total} ({progressPct}%)
              </span>
            </div>
            <div className="w-full h-2 rounded-[2px] bg-[#0c0f14] border border-[#2d353f] overflow-hidden">
              <div
                style={{ width: `${progressPct}%` }}
                className="h-full bg-[#4ca6c2] transition-all duration-150"
              />
            </div>
          </section>
        )}

        {errorText && (
          <div className="steel-plate rounded-[6px] px-4 py-3 text-xs text-[#ef8d7f]">
            {errorText}
          </div>
        )}

        {report && (
          <>
            {/* Table 1: Race Win Rates by Mode */}
            <section className="steel-plate rounded-[6px] overflow-hidden">
              <div className="px-4 py-2.5 bg-gradient-to-b from-[#1a2531] via-[#131c25] to-[#0e151d] border-b border-[#314456] flex items-center justify-between gap-3">
                <h2 className="font-display text-sm font-semibold text-[#eef5fb] uppercase tracking-[0.08em]">
                  Процент побед рас по режимам
                </h2>
                <span className="font-led text-[11px] text-[#9cb2c7] whitespace-nowrap">
                  {report.selectionMode === 'bot' ? 'Бот ИИ на Бота ИИ' : 'Случайный выбор карт'}
                </span>
              </div>

              <div className="overflow-x-auto steel-scrollbar">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#273646] bg-[#0b1118]/90 text-[11px] font-medium uppercase tracking-[0.06em] text-[#90a6ba]">
                      <th className="py-2.5 pl-4 pr-3">Режим</th>
                      <th className="py-2.5 px-3 text-right whitespace-nowrap">Матчей</th>
                      <th className="py-2.5 px-3 text-right whitespace-nowrap text-[#8ad1ea]">
                        Сопротивление
                      </th>
                      <th className="py-2.5 px-3 text-right whitespace-nowrap text-[#ee7b5c]">
                        Тёмная сторона
                      </th>
                      <th className="py-2.5 px-3 text-right whitespace-nowrap text-[#5ce6b0]">
                        Киберпришельцы
                      </th>
                      <th className="py-2.5 px-3 text-right whitespace-nowrap">Ничьи</th>
                      <th className="py-2.5 px-3 text-right whitespace-nowrap">Истощение / 10р.</th>
                      <th className="py-2.5 pl-3 pr-4 text-right whitespace-nowrap">Ср. раундов</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#22303e] text-xs">
                    {modeRows.map((row, idx) => {
                      const isTotal = idx === modeRows.length - 1;
                      return (
                        <tr
                          key={row.label}
                          className={
                            isTotal
                              ? 'bg-[#121a24] font-semibold'
                              : 'hover:bg-[#172330]/75 transition-colors'
                          }
                        >
                          <td className="py-3 pl-4 pr-3 text-[#eef5fb]">
                            {row.label}
                          </td>
                          <td className="py-3 px-3 text-right font-led text-[#c5ced8] tabular-nums">
                            {row.matches}
                          </td>
                          <td className="py-3 px-3 text-right font-led tabular-nums whitespace-nowrap">
                            <span className="text-[#8ad1ea] font-semibold">
                              {formatPct(row.resistanceWinRate)}
                            </span>{' '}
                            <span className="text-[#8f9aa6]">({row.resistanceWins})</span>
                          </td>
                          <td className="py-3 px-3 text-right font-led tabular-nums whitespace-nowrap">
                            <span className="text-[#ee7b5c] font-semibold">
                              {formatPct(row.darkSideWinRate)}
                            </span>{' '}
                            <span className="text-[#8f9aa6]">({row.darkSideWins})</span>
                          </td>
                          <td className="py-3 px-3 text-right font-led tabular-nums whitespace-nowrap">
                            <span className="text-[#5ce6b0] font-semibold">
                              {formatPct(row.cyberAliensWinRate)}
                            </span>{' '}
                            <span className="text-[#8f9aa6]">({row.cyberAliensWins})</span>
                          </td>
                          <td className="py-3 px-3 text-right font-led text-[#a8b3bf] tabular-nums whitespace-nowrap">
                            {formatPct(row.drawRate)}{' '}
                            <span className="text-[#7c8793]">({row.draws})</span>
                          </td>
                          <td className="py-3 px-3 text-right font-led text-[#a8b3bf] tabular-nums whitespace-nowrap">
                            {row.emptyHandWins} / {row.turnLimitWins}
                          </td>
                          <td className="py-3 pl-3 pr-4 text-right font-led text-[#eef5fb] tabular-nums">
                            {row.avgRounds.toFixed(2)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Top 10 Combos Scope Filter + Tables */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-sm sm:text-base font-semibold text-[#eef5fb] uppercase tracking-[0.08em]">
                  Лучшие 10 связок каждой расы
                </h2>
                <div className="inline-flex flex-wrap rounded-[4px] border border-[#2f4254] bg-[#0b1118] p-0.5 gap-0.5 max-w-full">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playUiClick();
                      setComboScope('all');
                    }}
                    className={`px-2.5 sm:px-3 py-1 text-xs font-medium rounded-[3px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      comboScope === 'all'
                        ? 'bg-[#173647] text-[#9de0f4]'
                        : 'text-[#90a6ba] hover:text-[#eef5fb]'
                    }`}
                  >
                    Все матчи ({report.totalMatches})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playUiClick();
                      setComboScope('custom_15');
                    }}
                    className={`px-2.5 sm:px-3 py-1 text-xs font-medium rounded-[3px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      comboScope === 'custom_15'
                        ? 'bg-[#173647] text-[#9de0f4]'
                        : 'text-[#90a6ba] hover:text-[#eef5fb]'
                    }`}
                  >
                    Битва ({report.matchesPerMode})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playUiClick();
                      setComboScope('all_cards');
                    }}
                    className={`px-2.5 sm:px-3 py-1 text-xs font-medium rounded-[3px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      comboScope === 'all_cards'
                        ? 'bg-[#173647] text-[#9de0f4]'
                        : 'text-[#90a6ba] hover:text-[#eef5fb]'
                    }`}
                  >
                    Куча-мала ({report.matchesPerMode})
                  </button>
                </div>
              </div>

              {activeScopeCombos && (
                <div className="space-y-4">
                  {renderComboTable(
                    'Топ-10 связок · Сопротивление',
                    'text-[#8ad1ea]',
                    activeScopeCombos.resistance,
                    activeScopeCombos.minMatchesApplied.resistance
                  )}
                  {renderComboTable(
                    'Топ-10 связок · Тёмная сторона',
                    'text-[#ee7b5c]',
                    activeScopeCombos.dark_side,
                    activeScopeCombos.minMatchesApplied.dark_side
                  )}
                  {renderComboTable(
                    'Топ-10 связок · Киберпришельцы',
                    'text-[#5ce6b0]',
                    activeScopeCombos.cyber_aliens,
                    activeScopeCombos.minMatchesApplied.cyber_aliens
                  )}
                </div>
              )}
            </section>
          </>
        )}
        </div>
      </main>
    </div>
  );
};
