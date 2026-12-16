import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CampaignDialogueLine,
  CampaignStageConfig,
  ComicPanelDef,
  resolveCampaignCards,
} from '../data/campaign';
import { CAMPAIGN_MAP_BACKGROUND } from '../data/backgrounds';
import { getCardById } from '../data/cards';
import { GameButton } from './GameButton';
import { ComicVfxLayer } from './ComicVfxLayer';
import { sound } from '../utils/sound';
import { useGameSettings } from '../utils/settings';
import {
  ArrowRight,
  ChevronLeft,
  Radio,
  Shield,
  Skull,
  Swords,
  Trophy,
} from 'lucide-react';

interface CampaignCutsceneOverlayProps {
  lines: CampaignDialogueLine[];
  stage?: CampaignStageConfig;
  headerKicker: string;
  headerTitle: string;
  finalActionLabel: string;
  finalActionVariant?: 'emerald' | 'primary';
  finalActionIcon?: 'battle' | 'continue' | 'trophy';
  cancelLabel?: string;
  onComplete: () => void;
  onCancel?: () => void;
}

function resolveStageShowcaseCards(
  stage: CampaignStageConfig | undefined,
  currentLine: CampaignDialogueLine
) {
  if (currentLine.featuredCardIds && currentLine.featuredCardIds.length > 0) {
    return resolveCampaignCards(currentLine.featuredCardIds).slice(0, 3);
  }
  if (!stage) return [];

  const preferredPool =
    currentLine.tone === 'dark'
      ? [...stage.playerCardIds, ...stage.enemyCardIds]
      : [...stage.enemyCardIds, ...stage.playerCardIds];

  const uniqueIds: string[] = [];
  for (const id of preferredPool) {
    if (!uniqueIds.includes(id)) uniqueIds.push(id);
    if (uniqueIds.length >= 3) break;
  }
  return resolveCampaignCards(uniqueIds);
}

export const CampaignCutsceneOverlay: React.FC<CampaignCutsceneOverlayProps> = ({
  lines,
  stage,
  headerKicker,
  headerTitle,
  finalActionLabel,
  finalActionVariant = 'emerald',
  finalActionIcon = 'continue',
  cancelLabel,
  onComplete,
  onCancel,
}) => {
  const { screenShake } = useGameSettings();
  const [stepIndex, setStepIndex] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [isShaking, setIsShaking] = useState(false);

  const safeIndex = Math.min(stepIndex, Math.max(0, lines.length - 1));
  const currentLine = lines[safeIndex];
  const isLastStep = safeIndex >= lines.length - 1;

  const conversationCast = useMemo(() => {
    const resistanceSpeaker = lines.find((l) => l.tone !== 'dark');
    const darkSpeaker = lines.find((l) => l.tone === 'dark');
    return {
      resistanceSpeaker,
      darkSpeaker,
      isDualConversation: Boolean(resistanceSpeaker && darkSpeaker),
    };
  }, [lines]);

  useEffect(() => {
    setStepIndex(0);
    setFailedImages({});
  }, [lines]);

  // Trigger synchronized comic SFX & screen shake when entering a dramatic page
  useEffect(() => {
    if (!currentLine || !screenShake) {
      setIsShaking(false);
      return;
    }

    const shouldShake =
      Boolean(currentLine.comicShake) ||
      Boolean(currentLine.comicPanels?.some((p) => p.shakeOnEnter));

    if (shouldShake) {
      setIsShaking(true);
      const t = setTimeout(() => setIsShaking(false), 620);
      return () => clearTimeout(t);
    }
    setIsShaking(false);
  }, [safeIndex, currentLine, screenShake]);

  useEffect(() => {
    if (!currentLine?.comicSound) return;

    const cue = currentLine.comicSound;
    const t1 = setTimeout(() => {
      sound.playCombatArchetype(cue, 'impact');
    }, 180);

    // Extra impact echo for artillery barrage on the Citadel
    let t2: ReturnType<typeof setTimeout> | null = null;
    if (cue === 'artillery') {
      t2 = setTimeout(() => {
        sound.playCombatArchetype('artillery', 'impact');
      }, 540);
    }

    return () => {
      clearTimeout(t1);
      if (t2) clearTimeout(t2);
    };
  }, [safeIndex, currentLine]);

  const handleAdvance = useCallback(() => {
    if (!isLastStep) {
      sound.playUiClick();
      setStepIndex((prev) => prev + 1);
    } else {
      onComplete();
    }
  }, [isLastStep, onComplete]);

  const handleSkip = useCallback(() => {
    onComplete();
  }, [onComplete]);

  const handleCancel = useCallback(() => {
    onCancel?.();
  }, [onCancel]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleAdvance();
      } else if (e.key === 'Escape' && onCancel) {
        e.preventDefault();
        handleCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleAdvance, handleCancel, onCancel]);

  const showcaseCards = useMemo(
    () => (currentLine ? resolveStageShowcaseCards(stage, currentLine) : []),
    [stage, currentLine]
  );

  if (!currentLine) return null;

  const isDarkSpeaker = currentLine.tone === 'dark';
  const isWarning = currentLine.tone === 'warning';

  const markImageFailed = (src?: string) => {
    if (!src) return;
    setFailedImages((prev) => ({ ...prev, [src]: true }));
  };

  const renderFinalIcon = () => {
    if (finalActionIcon === 'battle') return <Swords className="w-4 h-4" />;
    if (finalActionIcon === 'trophy') return <Trophy className="w-4 h-4" />;
    return <ArrowRight className="w-4 h-4" />;
  };

  // Determine which comic spread layout to render for the current line
  const explicitPanels = currentLine.comicPanels;
  const hasExplicitPanels = Boolean(explicitPanels && explicitPanels.length > 0);
  const hasSceneImage = Boolean(currentLine.sceneImage);

  const getCaptionBg = (accent?: 'resistance' | 'dark' | 'warning') => {
    if (accent === 'dark') {
      return 'bg-[#1a0b0e] text-[#ffd4ce] border-[#a33136]';
    }
    if (accent === 'warning') {
      return 'bg-[#f5b942] text-[#111318] border-[#07090d]';
    }
    return 'bg-[#e9dec6] text-[#11141a] border-[#07090d]';
  };

  const renderComicPanel = (
    panel: ComicPanelDef,
    idx: number,
    extraClassName = ''
  ) => {
    const imgSrc = panel.image;
    const isCardCutout = Boolean(
      imgSrc &&
        (imgSrc.includes('/cards/') || imgSrc.includes('_cutout'))
    );
    const failed = !imgSrc || failedImages[imgSrc];
    const delayMs = idx * 140;

    return (
      <div
        key={`${safeIndex}-${panel.id}`}
        style={{ animationDelay: `${delayMs}ms` }}
        className={`relative overflow-hidden rounded-[4px] comic-panel-frame bg-[#0c1016] animate-comic-panel-in ${extraClassName}`}
      >
        {/* Dramatic comic background behind cutout cards */}
        {isCardCutout && (
          <div
            aria-hidden="true"
            className={`absolute inset-0 ${
              panel.accentTone === 'dark'
                ? 'bg-[radial-gradient(circle_at_50%_40%,#3e131a_0%,#11080c_78%)]'
                : panel.accentTone === 'warning'
                ? 'bg-[radial-gradient(circle_at_50%_40%,#44250e_0%,#120d0a_78%)]'
                : 'bg-[radial-gradient(circle_at_50%_40%,#173847_0%,#090d12_78%)]'
            }`}
          />
        )}

        {!failed && imgSrc ? (
          <img
            src={imgSrc}
            alt={panel.caption ?? headerTitle}
            referrerPolicy="no-referrer"
            onError={() => markImageFailed(imgSrc)}
            className={`w-full h-full ${
              isCardCutout || panel.imageFit === 'contain'
                ? 'object-contain p-2 sm:p-3 scale-[1.03]'
                : 'object-cover object-center animate-cutscene-ken-burns'
            }`}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-[#12161d] text-[#8d99a6]">
            {panel.accentTone === 'dark' ? (
              <Skull className="w-10 h-10 text-[#d65a54]" />
            ) : (
              <Shield className="w-10 h-10 text-[#77cde6]" />
            )}
          </div>
        )}

        {/* Comic gradient contrast scrim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05070a]/75 via-transparent to-[#05070a]/30"
        />

        {/* Animated Comic VFX & SFX Stamp */}
        <ComicVfxLayer
          preset={panel.vfx}
          sfxText={panel.sfxText}
          sfxTone={panel.sfxTone}
          sfxPosition={panel.sfxPosition ?? 'top-right'}
        />

        {/* Narrator Caption Plaque */}
        {panel.caption && (
          <div
            className={`absolute top-2 left-2 z-20 max-w-[85%] px-2 py-0.5 sm:px-2.5 sm:py-1 border-2 font-display font-bold uppercase tracking-[0.07em] text-[10px] sm:text-xs landscape-sm:text-[9px] shadow-[2px_3px_0_rgba(0,0,0,0.85)] truncate ${getCaptionBg(
              panel.accentTone
            )}`}
          >
            {panel.caption}
          </div>
        )}

        {/* In-panel comic speech bubble (e.g., Artillerist calling fire!) */}
        {panel.speechInPanel && (
          <div
            style={{ animationDelay: `${delayMs + 180}ms` }}
            className="absolute bottom-2.5 inset-x-2.5 z-20 animate-comic-bubble-in"
          >
            <div className="relative bg-[#f7f1e3] text-[#111419] border-2 border-[#07090d] rounded-[6px] px-2.5 py-1.5 shadow-[3px_3px_0_rgba(0,0,0,0.9)]">
              <p className="font-display font-bold uppercase text-[11px] sm:text-xs landscape-sm:text-[10px] leading-tight tracking-[0.02em]">
                «{panel.speechInPanel}»
              </p>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderPortraitComicPanel = (
    speakerLine: CampaignDialogueLine,
    isActive: boolean,
    sideVariant: 'resistance' | 'dark',
    panelIndex: number
  ) => {
    const failed = failedImages[speakerLine.portraitImage];
    const isDark = sideVariant === 'dark';

    return (
      <div
        key={`portrait-${safeIndex}-${sideVariant}`}
        style={{ animationDelay: `${panelIndex * 110}ms` }}
        className={`relative h-full w-full overflow-hidden rounded-[4px] comic-panel-frame bg-[#0c1016] transition-all duration-300 animate-comic-panel-in ${
          isActive
            ? 'opacity-100 brightness-100 scale-100 z-20'
            : 'opacity-75 brightness-[0.52] saturate-75 scale-[0.97] z-10'
        }`}
      >
        {!failed ? (
          <img
            src={speakerLine.portraitImage}
            alt={speakerLine.speakerName}
            referrerPolicy="no-referrer"
            onError={() => markImageFailed(speakerLine.portraitImage)}
            className="w-full h-full object-cover object-top"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-[#12161d]">
            {isDark ? (
              <Skull className="w-12 h-12 text-[#d65a54]" />
            ) : (
              <Shield className="w-12 h-12 text-[#77cde6]" />
            )}
          </div>
        )}

        <ComicVfxLayer
          preset={isActive ? currentLine.comicVfx : undefined}
          sfxText={isActive ? currentLine.comicSfx : undefined}
          sfxTone={currentLine.comicSfxTone ?? (isDark ? 'impact' : 'electric')}
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#06080c]/92 via-[#06080c]/45 to-transparent"
        />

        <div className="absolute bottom-2 inset-x-2.5 z-20 flex items-center justify-between gap-2">
          <span
            className={`font-display text-xs sm:text-base font-bold uppercase tracking-[0.08em] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] truncate ${
              isDark ? 'text-[#f27b72]' : 'text-[#86d4ec]'
            }`}
          >
            {speakerLine.speakerName}
          </span>
        </div>
      </div>
    );
  };

  const renderTacticalUnitMiniPanel = (
    card: ReturnType<typeof getCardById>,
    idx: number,
    isEnemyShowcase: boolean
  ) => {
    if (!card) return null;
    const failed = failedImages[card.image];
    return (
      <div
        key={`unit-${safeIndex}-${card.id}`}
        style={{ animationDelay: `${(idx + 1) * 110}ms` }}
        className="relative flex-1 min-h-0 overflow-hidden rounded-[4px] comic-panel-frame bg-[#0e1218] animate-comic-panel-in"
      >
        <div
          aria-hidden="true"
          className={`absolute inset-0 ${
            isEnemyShowcase
              ? 'bg-[radial-gradient(circle_at_50%_40%,#371318_0%,#0d090c_80%)]'
              : 'bg-[radial-gradient(circle_at_50%_40%,#14303c_0%,#090c11_80%)]'
          }`}
        />
        {!failed ? (
          <img
            src={card.image}
            alt={card.name}
            referrerPolicy="no-referrer"
            onError={() => markImageFailed(card.image)}
            className="relative z-[1] w-full h-full object-contain p-1.5 sm:p-2"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-xs text-[#9ca7b4]">
            {card.name}
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 comic-halftone-dark opacity-40 z-[2]" />
        <div
          className={`absolute bottom-1.5 left-1.5 right-1.5 z-10 px-1.5 py-0.5 border text-center font-display font-bold uppercase tracking-[0.05em] text-[10px] sm:text-xs landscape-sm:text-[9px] truncate shadow-[2px_2px_0_rgba(0,0,0,0.85)] ${getCaptionBg(
            isEnemyShowcase ? 'dark' : 'resistance'
          )}`}
        >
          {card.name}
        </div>
      </div>
    );
  };

  // Render the Comic Page Stage (Center Area)
  const renderComicPageStage = () => {
    // 1. Explicit Multi-Panel Storyboard (Prologues, Finales, Mid-Battle Events)
    if (hasExplicitPanels && explicitPanels) {
      const count = explicitPanels.length;
      if (count === 1) {
        return (
          <div className="w-full h-full max-w-5xl mx-auto flex items-stretch justify-center">
            {renderComicPanel(explicitPanels[0], 0, 'w-full h-full')}
          </div>
        );
      }
      if (count === 2) {
        return (
          <div className="w-full h-full max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-2 landscape-sm:grid-cols-2 gap-2.5 sm:gap-4">
            {explicitPanels.map((p, idx) =>
              renderComicPanel(p, idx, 'w-full h-full min-h-[120px]')
            )}
          </div>
        );
      }
      if (count === 3) {
        return (
          <div className="w-full h-full max-w-5xl mx-auto grid grid-cols-2 sm:grid-cols-12 landscape-sm:grid-cols-12 gap-2.5 sm:gap-3.5">
            {renderComicPanel(
              explicitPanels[0],
              0,
              'col-span-1 sm:col-span-4 landscape-sm:col-span-4 h-full min-h-[110px]'
            )}
            {renderComicPanel(
              explicitPanels[1],
              1,
              'col-span-1 sm:col-span-4 landscape-sm:col-span-4 h-full min-h-[110px]'
            )}
            {renderComicPanel(
              explicitPanels[2],
              2,
              'col-span-2 sm:col-span-4 landscape-sm:col-span-4 h-full min-h-[120px]'
            )}
          </div>
        );
      }
      // 4+ panels (e.g., Four Survivors reveal!)
      return (
        <div className="w-full h-full max-w-5xl mx-auto grid grid-cols-2 sm:grid-cols-4 landscape-sm:grid-cols-4 gap-2 sm:gap-3">
          {explicitPanels.slice(0, 4).map((p, idx) =>
            renderComicPanel(p, idx, 'w-full h-full min-h-[110px]')
          )}
        </div>
      );
    }

    // 2. Single Scene Image Splash (Stage 15 Dark, Stage 20 Dark, World Blackouts, etc.)
    if (hasSceneImage && currentLine.sceneImage) {
      const splashPanel: ComicPanelDef = {
        id: `scene-${safeIndex}`,
        image: currentLine.sceneImage,
        caption: stage ? `${stage.title.toUpperCase()}` : headerTitle.toUpperCase(),
        sfxText: currentLine.comicSfx,
        sfxTone:
          currentLine.comicSfxTone ??
          (isDarkSpeaker ? 'impact' : isWarning ? 'electric' : 'emerald'),
        vfx: currentLine.comicVfx ?? 'tactical_briefing',
        shakeOnEnter: currentLine.comicShake,
        accentTone: isDarkSpeaker ? 'dark' : isWarning ? 'warning' : 'resistance',
      };

      if (showcaseCards.length > 0) {
        return (
          <div className="w-full h-full max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-12 landscape-sm:grid-cols-12 gap-2.5 sm:gap-3.5">
            {renderComicPanel(
              splashPanel,
              0,
              'sm:col-span-8 landscape-sm:col-span-8 h-full min-h-[140px]'
            )}
            <div className="hidden sm:flex landscape-sm:flex sm:col-span-4 landscape-sm:col-span-4 flex-col gap-2.5 h-full min-h-0">
              {showcaseCards
                .slice(0, 2)
                .map((card, idx) =>
                  renderTacticalUnitMiniPanel(
                    card,
                    idx,
                    card.side === 'dark_side'
                  )
                )}
            </div>
          </div>
        );
      }

      return (
        <div className="w-full h-full max-w-5xl mx-auto">
          {renderComicPanel(splashPanel, 0, 'w-full h-full')}
        </div>
      );
    }

    // 3. Dual-Speaker Comic Confrontation Spread
    if (
      conversationCast.isDualConversation &&
      conversationCast.resistanceSpeaker &&
      conversationCast.darkSpeaker
    ) {
      return (
        <div className="w-full h-full max-w-5xl mx-auto grid grid-cols-2 sm:grid-cols-12 landscape-sm:grid-cols-12 gap-2.5 sm:gap-4 items-stretch">
          <div className="col-span-1 sm:col-span-5 landscape-sm:col-span-5 h-full min-h-0">
            {renderPortraitComicPanel(
              !isDarkSpeaker ? currentLine : conversationCast.resistanceSpeaker,
              !isDarkSpeaker,
              'resistance',
              0
            )}
          </div>
          <div className="col-span-1 sm:col-span-5 landscape-sm:col-span-5 h-full min-h-0">
            {renderPortraitComicPanel(
              isDarkSpeaker ? currentLine : conversationCast.darkSpeaker,
              isDarkSpeaker,
              'dark',
              1
            )}
          </div>
          {showcaseCards.length > 0 && (
            <div className="hidden sm:flex landscape-sm:flex sm:col-span-2 landscape-sm:col-span-2 flex-col gap-2 h-full min-h-0">
              {showcaseCards
                .slice(0, 2)
                .map((card, idx) =>
                  renderTacticalUnitMiniPanel(
                    card,
                    idx,
                    card.side === 'dark_side'
                  )
                )}
            </div>
          )}
        </div>
      );
    }

    // 4. Single-Speaker Tactical Comic Briefing Spread (Portrait + Stage Unit Action Panels)
    if (showcaseCards.length > 0) {
      const isEnemyShowcase = showcaseCards[0].side === 'dark_side';
      return (
        <div className="w-full h-full max-w-5xl mx-auto grid grid-cols-12 gap-2.5 sm:gap-4 items-stretch">
          <div className="col-span-7 sm:col-span-5 landscape-sm:col-span-5 h-full min-h-0">
            {renderPortraitComicPanel(
              currentLine,
              true,
              isDarkSpeaker ? 'dark' : 'resistance',
              0
            )}
          </div>
          <div className="col-span-5 sm:col-span-7 landscape-sm:col-span-7 h-full min-h-0 grid grid-cols-1 sm:grid-cols-3 landscape-sm:grid-cols-3 gap-2 sm:gap-3">
            {showcaseCards
              .slice(0, 3)
              .map((card, idx) =>
                renderTacticalUnitMiniPanel(card, idx, isEnemyShowcase)
              )}
          </div>
        </div>
      );
    }

    return (
      <div className="w-full h-full max-w-md mx-auto">
        {renderPortraitComicPanel(
          currentLine,
          true,
          isDarkSpeaker ? 'dark' : 'resistance',
          0
        )}
      </div>
    );
  };

  const bubbleClasses = isDarkSpeaker
    ? 'bg-[#190e13] text-[#f9eae5] border-[#b43c41]'
    : isWarning
    ? 'bg-[#fbf1dc] text-[#14110c] border-[#07090d]'
    : 'bg-[#f4ede0] text-[#11151b] border-[#07090d]';

  const speakerBadgeClasses = isDarkSpeaker
    ? 'bg-[#7d1f26] text-[#ffe1dc] border-[#07090d]'
    : isWarning
    ? 'bg-[#e59a28] text-[#111317] border-[#07090d]'
    : 'bg-[#2a6f87] text-[#eefaff] border-[#07090d]';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={headerTitle}
      className="fixed inset-0 z-50 bg-[#080c12] text-[#eef5fb] flex flex-col justify-between overflow-hidden select-none"
    >
      {/* Textured Comic Page Backdrop */}
      <div
        aria-hidden="true"
        style={{ backgroundImage: `url(${CAMPAIGN_MAP_BACKGROUND})` }}
        className="pointer-events-none absolute inset-0 bg-cover bg-center scale-105 opacity-20 blur-[2px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 comic-halftone-dark opacity-50"
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-colors duration-300 ${
          isDarkSpeaker
            ? 'bg-[radial-gradient(ellipse_at_50%_35%,rgba(145,28,36,0.34)_0%,rgba(5,7,10,0.92)_72%)]'
            : isWarning
            ? 'bg-[radial-gradient(ellipse_at_50%_35%,rgba(186,108,32,0.28)_0%,rgba(5,7,10,0.92)_72%)]'
            : 'bg-[radial-gradient(ellipse_at_50%_35%,rgba(46,112,138,0.28)_0%,rgba(5,7,10,0.92)_72%)]'
        }`}
      />

      {/* Top Comic Issue Header Bar */}
      <header className="relative z-20 px-3 sm:px-6 pt-2.5 sm:pt-3.5 landscape-sm:pt-1.5 flex items-center justify-between gap-3 shrink-0">
        <div className="min-w-0 flex items-center gap-2.5">
          <div className="min-w-0">
            <div className="font-led text-[10px] sm:text-[11px] landscape-sm:text-[9px] uppercase tracking-[0.14em] text-[#a5bbd0] truncate">
              {headerKicker}
              {lines.length > 1 ? ` · ${safeIndex + 1}/${lines.length}` : ''}
            </div>
            <h2 className="font-display text-base sm:text-2xl landscape-sm:text-sm font-bold uppercase tracking-[0.07em] text-[#f3f8fc] drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] truncate">
              {headerTitle}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {onCancel && cancelLabel && (
            <GameButton variant="secondary" size="xs" onClick={handleCancel}>
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>{cancelLabel}</span>
            </GameButton>
          )}
          {lines.length > 1 && !isLastStep && (
            <GameButton variant="secondary" size="xs" onClick={handleSkip}>
              <span>Пропустить</span>
            </GameButton>
          )}
        </div>
      </header>

      {/* Center Comic Strip Stage */}
      <main
        className={`relative z-10 flex-1 min-h-0 px-3 sm:px-6 py-2 sm:py-3 landscape-sm:py-1.5 flex items-center justify-center ${
          isShaking ? 'animate-comic-shake' : ''
        }`}
      >
        {renderComicPageStage()}
      </main>

      {/* Bottom Comic Speech Bubble & Controls */}
      <footer className="relative z-20 w-full max-w-5xl mx-auto px-3 sm:px-6 pb-3 sm:pb-5 landscape-sm:pb-2 shrink-0">
        <div
          key={`bubble-${safeIndex}`}
          className={`relative border-[3px] rounded-[8px] px-3.5 py-2.5 sm:px-5 sm:py-3.5 landscape-sm:px-3 landscape-sm:py-2 shadow-[5px_6px_0_rgba(0,0,0,0.9)] animate-comic-bubble-in ${bubbleClasses}`}
        >
          {/* Classic Comic Speech Bubble Tail pointing up toward the comic panels */}
          <svg
            aria-hidden="true"
            viewBox="0 0 28 16"
            className="absolute -top-[15px] left-8 sm:left-12 w-7 h-4 overflow-visible"
          >
            <polygon
              points="2,16 12,1 24,16"
              className={
                isDarkSpeaker
                  ? 'fill-[#190e13]'
                  : isWarning
                  ? 'fill-[#fbf1dc]'
                  : 'fill-[#f4ede0]'
              }
            />
            <polyline
              points="2,15 12,1 24,15"
              fill="none"
              stroke={isDarkSpeaker ? '#b43c41' : '#07090d'}
              strokeWidth="3"
              strokeLinejoin="round"
            />
          </svg>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4 landscape-sm:flex-row landscape-sm:items-center">
            {/* Speaker Portrait Thumb + Speech Copy */}
            <div className="flex items-start gap-3 flex-1 min-w-0">
              <div className="hidden xs:block sm:block w-12 h-14 landscape-sm:w-10 landscape-sm:h-11 rounded-[4px] overflow-hidden border-2 border-[#07090d] bg-[#0e1217] shrink-0 shadow-[2px_3px_0_rgba(0,0,0,0.8)]">
                {!failedImages[currentLine.portraitImage] ? (
                  <img
                    src={currentLine.portraitImage}
                    alt={currentLine.speakerName}
                    referrerPolicy="no-referrer"
                    onError={() => markImageFailed(currentLine.portraitImage)}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    {isDarkSpeaker ? (
                      <Skull className="w-5 h-5 text-[#eb6a61]" />
                    ) : (
                      <Shield className="w-5 h-5 text-[#7fd0ea]" />
                    )}
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 border-2 font-display font-bold uppercase tracking-[0.06em] text-[11px] sm:text-xs landscape-sm:text-[10px] ${speakerBadgeClasses}`}
                  >
                    {isDarkSpeaker ? (
                      <Skull className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <Radio className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>{currentLine.speakerName}</span>
                  </span>
                  <span
                    className={`text-[11px] sm:text-xs landscape-sm:text-[10px] font-medium truncate ${
                      isDarkSpeaker ? 'text-[#cdb4ae]' : 'text-[#4c5460]'
                    }`}
                  >
                    {currentLine.speakerRole}
                  </span>
                </div>

                <p className="text-sm sm:text-[16px] landscape-sm:text-xs leading-snug sm:leading-relaxed font-semibold max-h-[22dvh] landscape-sm:max-h-[18dvh] overflow-y-auto">
                  «{currentLine.text}»
                </p>
              </div>
            </div>

            {/* Thumb-Zone Navigation Button */}
            <div className="flex items-center justify-end gap-2 shrink-0 pt-1 sm:pt-0 w-full sm:w-auto">
              {!isLastStep ? (
                <GameButton
                  variant="primary"
                  size="md"
                  withOrnaments
                  onClick={handleAdvance}
                  className="w-full sm:w-auto"
                >
                  <span>Далее</span>
                  <ArrowRight className="w-4 h-4" />
                </GameButton>
              ) : (
                <GameButton
                  variant={finalActionVariant}
                  size="md"
                  withOrnaments
                  onClick={handleAdvance}
                  className="w-full sm:w-auto"
                >
                  {renderFinalIcon()}
                  <span>{finalActionLabel}</span>
                </GameButton>
              )}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
