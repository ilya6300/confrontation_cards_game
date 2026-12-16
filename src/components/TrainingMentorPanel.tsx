import React, { useState } from 'react';
import { GameState } from '../types/game';
import {
  getDynamicTrainingAdvice,
  getLiveTrainingBattleInsight,
  getTrainingCurriculum,
  getTrainingRoundLesson,
} from '../data/training';
import { getCardById } from '../data/cards';
import { MentorSilhouetteImage } from './MentorSilhouetteImage';
import { GameButton } from './GameButton';
import { sound } from '../utils/sound';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ScrollText,
  ShieldAlert,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';

interface TrainingMentorPanelProps {
  gameState: GameState;
  onIntroStepChange: (nextStep: number) => void;
  onCompleteIntro: () => void;
  onStageRecommendedCombo: (cardIds: string[]) => void;
  onOpenBattleLogDrawer: () => void;
  variant?: 'sidebar' | 'compact';
}

export const TrainingMentorPanel: React.FC<TrainingMentorPanelProps> = ({
  gameState,
  onIntroStepChange,
  onCompleteIntro,
  onStageRecommendedCombo,
  onOpenBattleLogDrawer,
  variant = 'sidebar',
}) => {
  const [showDossierModal, setShowDossierModal] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState(false);

  const training = gameState.training;
  if (!training) return null;

  const curriculum = getTrainingCurriculum(training.side);
  const introSlides = curriculum.introSlides;
  const safeIntroStep = Math.max(
    0,
    Math.min(training.introStep, introSlides.length - 1)
  );
  const activeIntroSlide = introSlides[safeIntroStep];
  const currentLesson = getTrainingRoundLesson(
    training.side,
    gameState.roundNumber
  );
  const dynamicAdvice = !currentLesson
    ? getDynamicTrainingAdvice(gameState)
    : null;

  const isP1Select = gameState.phase === 'p1_select';
  const isReady = gameState.phase === 'ready_to_battle';
  const isResolving = gameState.phase === 'battle_resolving';
  const isEnded = gameState.phase === 'battle_ended';

  const liveInsight =
    training.introCompleted && (isResolving || isEnded)
      ? getLiveTrainingBattleInsight(gameState)
      : null;

  const isResistance = training.side === 'resistance';
  const isCyber = training.side === 'cyber_aliens';

  const accentBorder = isResistance
    ? 'border-[#4b9bb5]/70'
    : isCyber
    ? 'border-[#2ea87c]/70'
    : 'border-[#b3444b]/70';

  const accentTitle = isResistance
    ? 'text-[#89daf2]'
    : isCyber
    ? 'text-[#6ee7b7]'
    : 'text-[#f2877d]';

  const accentGlowBg = isResistance
    ? 'bg-[radial-gradient(ellipse_at_45%_42%,rgba(74,175,212,0.28)_0%,rgba(9,12,16,0)_72%)]'
    : isCyber
    ? 'bg-[radial-gradient(ellipse_at_45%_42%,rgba(45,196,138,0.26)_0%,rgba(9,12,16,0)_72%)]'
    : 'bg-[radial-gradient(ellipse_at_45%_42%,rgba(196,56,74,0.28)_0%,rgba(9,12,16,0)_72%)]';

  const recommendedIds = currentLesson
    ? currentLesson.recommendedPlayerCardIds.filter((id) =>
        gameState.player1.hand.some((c) => c.id === id)
      )
    : dynamicAdvice
    ? dynamicAdvice.recommendedIds
    : [];

  const isComboAlreadyStaged =
    recommendedIds.length > 0 &&
    gameState.player1.selectedCardIds.length === recommendedIds.length &&
    recommendedIds.every((id) =>
      gameState.player1.selectedCardIds.includes(id)
    );

  // Determine active speech & title for current state
  let kickerText = '';
  let headlineText = '';
  let speechText = '';

  if (!training.introCompleted && activeIntroSlide) {
    kickerText = `${activeIntroSlide.tag} · ${safeIntroStep + 1} / ${introSlides.length}`;
    headlineText = activeIntroSlide.title;
    speechText = activeIntroSlide.speech;
  } else if (liveInsight) {
    kickerText = currentLesson ? currentLesson.title : `Бой ${gameState.roundNumber}`;
    headlineText = liveInsight.headline;
    speechText = liveInsight.speech;
  } else if (currentLesson) {
    kickerText = `${currentLesson.title}`;
    headlineText = currentLesson.comboName;
    if (isP1Select) speechText = currentLesson.prepSpeech;
    else if (isReady) speechText = currentLesson.readySpeech;
    else if (isResolving) speechText = currentLesson.resolvingSpeech;
    else if (isEnded) speechText = currentLesson.endedSpeech;
    else speechText = currentLesson.prepSpeech;
  } else if (dynamicAdvice) {
    kickerText = dynamicAdvice.title;
    headlineText = 'Добивание соперника';
    speechText = dynamicAdvice.speech;
  }

  // Compact mobile portrait strip (hidden on desktop and mobile landscape)
  if (variant === 'compact') {
    const showIntroOverlay = !training.introCompleted;
    return (
      <>
        <div className="lg:hidden landscape-sm:hidden relative z-30 w-full px-1.5 pt-1 shrink-0">
          <div
            className={`relative rounded-[6px] bg-[#0c1016]/94 border ${accentBorder} shadow-[0_8px_20px_rgba(0,0,0,0.85)] overflow-visible`}
          >
            <div className="flex items-center gap-2 px-2 py-1.5">
              {/* Mentor Portrait Mini */}
              <div className="relative w-10 h-11 shrink-0 overflow-hidden rounded-[4px] border border-white/10 bg-[#080c12]">
                <div aria-hidden="true" className={`absolute inset-0 ${accentGlowBg}`} />
                <MentorSilhouetteImage
                  src={curriculum.mentorImage}
                  alt={curriculum.mentorName}
                  side={training.side}
                  className="w-full h-full scale-[1.12] origin-bottom"
                />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1.5">
                  <div className="min-w-0">
                    <div className={`font-display text-[11px] font-bold uppercase tracking-[0.06em] truncate ${accentTitle}`}>
                      {curriculum.mentorName} · {!training.introCompleted ? `${safeIntroStep + 1}/${introSlides.length}` : `Ход ${gameState.roundNumber}`}
                    </div>
                    <div className="text-[11px] text-[#dce6f0] font-medium truncate">
                      {headlineText}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {!showIntroOverlay && isP1Select && recommendedIds.length > 0 && (
                      <GameButton
                        variant={isComboAlreadyStaged ? 'secondary' : 'emerald'}
                        size="xs"
                        disabled={isComboAlreadyStaged}
                        onClick={() => {
                          sound.playCardStage();
                          onStageRecommendedCombo(recommendedIds);
                        }}
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>{isComboAlreadyStaged ? 'Готово' : 'Связка'}</span>
                      </GameButton>
                    )}

                    <GameButton
                      variant="secondary"
                      size="xs"
                      onClick={() => {
                        sound.playUiClick();
                        setShowDossierModal(true);
                      }}
                      title="Памятка расы"
                    >
                      <BookOpen className="w-3 h-3 text-[#7fd0ea]" />
                    </GameButton>

                    {!showIntroOverlay && (
                      <button
                        type="button"
                        onClick={() => setMobileExpanded((v) => !v)}
                        className="w-7 h-7 rounded-[4px] border border-[#344658] bg-[#141a22] text-[#d4dde6] flex items-center justify-center cursor-pointer"
                        aria-label={mobileExpanded ? 'Свернуть' : 'Развернуть'}
                      >
                        {mobileExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {(showIntroOverlay || mobileExpanded) && (
              <div className="px-2.5 pb-2 pt-1 border-t border-[#22303e] space-y-1.5 max-h-[112px] overflow-y-auto steel-scrollbar">
                <p className="text-[11px] text-[#ece3d5] leading-snug">
                  «{speechText}»
                </p>
                {liveInsight?.nuanceDetail && (
                  <div
                    className={`rounded-[4px] px-2 py-1 text-[11px] leading-snug border ${
                      liveInsight.tone === 'warn'
                        ? 'bg-[#211214]/90 border-[#7d363b] text-[#f5ccc8]'
                        : liveInsight.tone === 'good'
                        ? 'bg-[#0e2018]/90 border-[#28664b] text-[#c7f2dc]'
                        : 'bg-[#0e141c]/90 border-[#2c3845] text-[#cbd6e2]'
                    }`}
                  >
                    <strong className="font-semibold">{liveInsight.nuanceLabel}: </strong>
                    {liveInsight.nuanceDetail}
                  </div>
                )}
                {showIntroOverlay && (
                  <div className="flex items-center gap-1.5 pt-0.5">
                    {safeIntroStep > 0 && (
                      <GameButton
                        variant="secondary"
                        size="xs"
                        onClick={() => {
                          sound.playUiClick();
                          onIntroStepChange(safeIntroStep - 1);
                        }}
                      >
                        Назад
                      </GameButton>
                    )}
                    {safeIntroStep < introSlides.length - 1 ? (
                      <GameButton
                        variant="primary"
                        size="xs"
                        onClick={() => {
                          sound.playUiClick();
                          onIntroStepChange(safeIntroStep + 1);
                        }}
                      >
                        <span>Далее</span>
                        <ArrowRight className="w-3 h-3" />
                      </GameButton>
                    ) : (
                      <GameButton
                        variant="emerald"
                        size="xs"
                        onClick={() => {
                          sound.playSelect();
                          onCompleteIntro();
                        }}
                      >
                        <Swords className="w-3 h-3" />
                        <span>В бой</span>
                      </GameButton>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        {showDossierModal && renderDossierModal()}
      </>
    );
  }

  function renderDossierModal() {
    return (
      <div
        onClick={() => setShowDossierModal(false)}
        className="fixed inset-0 z-[70] bg-[#04070c]/88 backdrop-blur-sm flex items-center justify-center sm:p-4"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className={`relative w-full h-dvh sm:h-auto sm:max-w-xl sm:max-h-[88dvh] flex flex-col steel-plate ${accentBorder} rounded-none sm:rounded-[6px] overflow-hidden`}
        >
          <div className="px-4 py-3 steel-bar border-x-0 border-t-0 border-b-[#2e4052] flex items-center justify-between gap-3 shrink-0">
            <div className="min-w-0">
              <div className="text-[11px] font-led uppercase tracking-wider text-[#9cb2c7] truncate">
                {curriculum.mentorName}
              </div>
              <h3 className={`font-display text-base sm:text-lg font-bold uppercase tracking-[0.07em] truncate ${accentTitle}`}>
                {curriculum.factionName}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowDossierModal(false)}
              aria-label="Закрыть"
              className="w-8 h-8 rounded-[4px] bg-[#16212c] hover:bg-[#1f2f3f] border border-[#34495e] text-[#c8dae8] flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 sm:p-5 overflow-y-auto steel-scrollbar space-y-4 flex-1 min-h-0">
            <div className="space-y-2">
              <h4 className="font-display text-xs uppercase tracking-[0.08em] text-[#5ce6b0] font-semibold">
                Сильные стороны
              </h4>
              <ul className="space-y-1.5 text-xs text-[#dce4ec] leading-relaxed list-disc list-inside">
                {curriculum.strengths.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-2 pt-3 border-t border-[#263544]">
              <h4 className="font-display text-xs uppercase tracking-[0.08em] text-[#eb6a61] font-semibold">
                Угрозы
              </h4>
              <ul className="space-y-1.5 text-xs text-[#e5d8d5] leading-relaxed list-disc list-inside">
                {curriculum.dangers.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // LEFT-EDGE SILHOUETTE MENTOR COLUMN (standing right next to the cards on Desktop AND Mobile Landscape, NOT a card!)
  return (
    <>
      <aside className="hidden landscape-sm:flex lg:flex flex-col h-full min-h-0 relative overflow-visible bg-gradient-to-b from-[#0b0e13]/95 via-[#090c11]/92 to-[#07090d]/96 border-r border-[#2a333e] z-20 select-none">
        {/* Top Utility Strip: Dossier + Log access */}
        <div className="relative z-30 flex items-center justify-between gap-1.5 px-2 lg:px-3 pt-1.5 lg:pt-2.5 pb-0.5 lg:pb-1 shrink-0">
          <GameButton
            variant="secondary"
            size="xs"
            onClick={() => {
              sound.playUiClick();
              setShowDossierModal(true);
            }}
            title="Памятка: в чём сильна раса и чего опасаться"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#8ad1ea]" />
            <span className="hidden lg:inline">Памятка расы</span>
            <span className="lg:hidden">Памятка</span>
          </GameButton>

          <GameButton
            variant="secondary"
            size="xs"
            onClick={() => {
              sound.playUiClick();
              onOpenBattleLogDrawer();
            }}
            title="Открыть журнал боя"
          >
            <ScrollText className="w-3.5 h-3.5 text-[#d4c3ad]" />
            <span className="hidden lg:inline">Журнал ({gameState.battleLog.length})</span>
            <span className="lg:hidden">{gameState.battleLog.length}</span>
          </GameButton>
        </div>

        {/* Standing Character Silhouette Zone (NO card frame, emerging on left flank of cards) */}
        <div className="relative flex-1 min-h-[78px] lg:min-h-[210px] w-full flex items-end justify-center overflow-visible pointer-events-none">
          <div
            aria-hidden="true"
            className={`absolute inset-0 ${accentGlowBg}`}
          />
          <MentorSilhouetteImage
            src={curriculum.mentorImage}
            alt={curriculum.mentorName}
            side={training.side}
            className="relative z-10 w-[108%] max-w-none h-full max-h-[126px] lg:max-h-[340px] xl:max-h-[390px] translate-x-1"
          />
          {/* Subtle bottom fade merging silhouette cleanly into dialogue panel */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-8 lg:h-16 z-20 bg-gradient-to-t from-[#090c11] via-[#090c11]/75 to-transparent"
          />
        </div>

        {/* Step-by-Step Mentor Speech & Combo Guide */}
        <div
          className={`relative z-30 mx-1.5 mb-1.5 lg:mx-2.5 lg:mb-2.5 rounded-[6px] bg-[#0e131a]/96 border ${accentBorder} shadow-[0_-10px_30px_rgba(0,0,0,0.85)] p-2 lg:p-3 flex flex-col gap-1.5 lg:gap-2.5 max-h-[68%] lg:max-h-[58%] overflow-y-auto steel-scrollbar`}
        >
          {/* Mentor Header */}
          <div className="flex items-start justify-between gap-1.5 lg:gap-2 border-b border-[#293a4a] pb-1 lg:pb-2">
            <div className="min-w-0">
              <div className="hidden lg:block text-[11px] text-[#98acc0] font-medium truncate">
                {curriculum.mentorRole}
              </div>
              <div className={`font-display text-xs lg:text-sm font-bold uppercase tracking-[0.07em] truncate ${accentTitle}`}>
                {curriculum.mentorName}
              </div>
            </div>
            <span className="text-[10px] lg:text-[11px] font-led text-[#d6e5f2] shrink-0 tabular-nums">
              {!training.introCompleted
                ? `Шаг ${safeIntroStep + 1}/${introSlides.length}`
                : `Ход ${gameState.roundNumber}`}
            </span>
          </div>

          {/* Kicker & Headline */}
          <div className="space-y-0.5">
            <div className="text-[10px] lg:text-[11px] font-medium text-[#9fb5c9]">
              {kickerText}
            </div>
            <h3 className="font-display text-xs lg:text-sm font-semibold text-[#eef5fb] uppercase tracking-[0.05em] leading-snug">
              {headlineText}
            </h3>
          </div>

          {/* Mentor Spoken Guidance */}
          <p className="text-[11px] lg:text-[13px] text-[#d5e3ef] leading-snug lg:leading-relaxed">
            «{speechText}»
          </p>

          {/* Intro Slide Bullets OR Live Battle Nuances OR Round Combo Steps */}
          {!training.introCompleted && activeIntroSlide ? (
            <ul className="space-y-1.5 text-xs text-[#c7d2de] leading-snug bg-[#0a0e13] border border-[#252e38] rounded-[4px] p-2.5">
              {activeIntroSlide.bullets.map((b, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className={`font-led text-[11px] font-bold mt-0.5 ${accentTitle}`}>
                    0{i + 1}
                  </span>
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          ) : liveInsight ? (
            <div className="space-y-2">
              {liveInsight.nuanceDetail && (
                <div
                  className={`rounded-[4px] border p-2 text-xs leading-snug ${
                    liveInsight.tone === 'warn'
                      ? 'bg-[#1e1114]/92 border-[#753238] text-[#f4d0cc]'
                      : liveInsight.tone === 'good'
                      ? 'bg-[#0e2019]/92 border-[#276b4c] text-[#cbf2de]'
                      : 'bg-[#0b1118]/92 border-[#2a3642] text-[#d0dae4]'
                  }`}
                >
                  <div className="font-semibold mb-0.5">
                    {liveInsight.nuanceLabel ?? 'Нюанс боя'}:
                  </div>
                  <div>{liveInsight.nuanceDetail}</div>
                </div>
              )}

              {liveInsight.nextActorText && (
                <div className="rounded-[4px] bg-[#0a0e13] border border-[#252e38] px-2.5 py-1.5 text-[11px] text-[#b9c6d4] leading-snug">
                  {liveInsight.nextActorText}
                </div>
              )}

              {currentLesson?.modalHint && isResolving && (
                <div className="rounded-[4px] bg-[#111d24] border border-[#3a6c82] p-2 text-xs text-[#ccecf7] leading-snug">
                  <strong className="text-[#8be0fa]">Подсказка окна: </strong>
                  {currentLesson.modalHint}
                </div>
              )}
            </div>
          ) : currentLesson ? (
            <div className="space-y-2">
              {isP1Select && (
                <div className="space-y-1.5 bg-[#0a0e13] border border-[#252e38] rounded-[4px] p-2.5">
                  <div className="text-[11px] font-semibold text-[#9fb0c0]">
                    Как работает связка:
                  </div>
                  <ol className="space-y-1.5 text-xs text-[#d6dfe8] leading-snug">
                    {currentLesson.comboSteps.map((step, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className={`font-led text-[11px] font-bold mt-0.5 ${accentTitle}`}>
                          {i + 1}.
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {/* Threat / Counter Warning */}
              <div className="rounded-[4px] bg-[#1a1114]/90 border border-[#6b2d34] p-2 text-xs text-[#f2d0cc] leading-snug flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 text-[#f0766d] shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-[#ff9f96]">Чего опасаться: </span>
                  {currentLesson.threatWarning}
                </div>
              </div>

              {currentLesson.modalHint && isReady && (
                <div className="rounded-[4px] bg-[#111d24] border border-[#3a6c82] p-2 text-xs text-[#ccecf7] leading-snug">
                  <strong className="text-[#8be0fa]">Подсказка окна: </strong>
                  {currentLesson.modalHint}
                </div>
              )}
            </div>
          ) : dynamicAdvice ? (
            <ul className="space-y-1.5 text-xs text-[#c7d2de] leading-snug bg-[#0a0e13] border border-[#252e38] rounded-[4px] p-2.5">
              {dynamicAdvice.tips.map((tip, i) => (
                <li key={i}>{tip}</li>
              ))}
            </ul>
          ) : null}

          {/* Recommended Card Names Preview during p1_select */}
          {training.introCompleted && isP1Select && recommendedIds.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#b8c4d0]">
              <span>Карты связки:</span>
              {recommendedIds.map((id, idx) => {
                const c = getCardById(id);
                if (!c) return null;
                const staged = gameState.player1.selectedCardIds.includes(id);
                return (
                  <React.Fragment key={id}>
                    {idx > 0 && <span aria-hidden="true">·</span>}
                    <span className={staged ? 'text-[#7ee09b] font-semibold' : 'text-[#eef5fb] font-semibold'}>
                      {c.name}
                    </span>
                  </React.Fragment>
                );
              })}
            </div>
          )}

          {/* Action Controls */}
          <div className="pt-1 flex items-center justify-between gap-2">
            {!training.introCompleted ? (
              <>
                <GameButton
                  variant="secondary"
                  size="sm"
                  disabled={safeIntroStep === 0}
                  onClick={() => {
                    sound.playUiClick();
                    onIntroStepChange(Math.max(0, safeIntroStep - 1));
                  }}
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Назад</span>
                </GameButton>

                {safeIntroStep < introSlides.length - 1 ? (
                  <GameButton
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      sound.playUiClick();
                      onIntroStepChange(safeIntroStep + 1);
                    }}
                  >
                    <span>Далее</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </GameButton>
                ) : (
                  <GameButton
                    variant="emerald"
                    size="sm"
                    withOrnaments
                    onClick={() => {
                      sound.playSelect();
                      onCompleteIntro();
                    }}
                  >
                    <Swords className="w-3.5 h-3.5" />
                    <span>К практике (Бой 1)</span>
                  </GameButton>
                )}
              </>
            ) : isP1Select && recommendedIds.length > 0 ? (
              <GameButton
                variant={isComboAlreadyStaged ? 'secondary' : 'emerald'}
                size="sm"
                fullWidth
                withOrnaments={!isComboAlreadyStaged}
                disabled={isComboAlreadyStaged}
                onClick={() => {
                  sound.playCardStage();
                  onStageRecommendedCombo(recommendedIds);
                }}
              >
                {isComboAlreadyStaged ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#7ee09b]" />
                    <span>Связка выставлена</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Выставить связку</span>
                  </>
                )}
              </GameButton>
            ) : null}
          </div>
        </div>
      </aside>

      {showDossierModal && renderDossierModal()}
    </>
  );
};
