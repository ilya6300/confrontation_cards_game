import { CardDefinition, CardSide, GameState } from '../types/game';
import { getCardById } from './cards';

import mentorChurchWarriorImg from '../assets/images/mentor_church_warrior_1796413428927.jpg';
import mentorDarkWitchImg from '../assets/images/mentor_dark_witch_1796413429716.jpg';
import mentorCyberCommanderImg from '../assets/images/mentor_cyber_commander_1796413432262.jpg';

export interface TrainingIntroSlide {
  id: string;
  tag: string;
  title: string;
  speech: string;
  bullets: string[];
  highlightCardIds?: string[];
}

export interface TrainingRoundLesson {
  roundNumber: number;
  title: string;
  comboName: string;
  recommendedPlayerCardIds: string[];
  scriptedBotCardIds: string[];
  prepSpeech: string;
  readySpeech: string;
  resolvingSpeech: string;
  endedSpeech: string;
  comboSteps: string[];
  threatWarning: string;
  modalHint?: string;
}

export interface TrainingCurriculum {
  side: CardSide;
  factionName: string;
  mentorName: string;
  mentorRole: string;
  mentorImage: string;
  enemyName: string;
  enemySide: CardSide;
  playerCardIds: string[];
  enemyCardIds: string[];
  strengths: string[];
  dangers: string[];
  introSlides: TrainingIntroSlide[];
  rounds: TrainingRoundLesson[];
}

export interface TrainingDynamicAdvice {
  title: string;
  speech: string;
  recommendedIds: string[];
  tips: string[];
}

export interface TrainingBattleInsight {
  headline: string;
  speech: string;
  tone: 'info' | 'good' | 'warn';
  nuanceLabel?: string;
  nuanceDetail?: string;
  nextActorText?: string;
}

export const TRAINING_CURRICULA: Record<CardSide, TrainingCurriculum> = {
  resistance: {
    side: 'resistance',
    factionName: 'Сопротивление',
    mentorName: 'Боец Церкви',
    mentorRole: 'Инструктор тактической базы',
    mentorImage: mentorChurchWarriorImg,
    enemyName: 'Учебный отряд Тьмы',
    enemySide: 'dark_side',
    playerCardIds: [
      'sniper',
      'priest',
      'tank',
      'policeman',
      'scientist',
      'medic',
      'evacuation',
      'jammer',
      'progressive_science',
    ],
    enemyCardIds: [
      'witch',
      'ball_lightning',
      'stone_golem',
      'parasite',
      'great_terror',
      'zombie',
      'energy_storm',
    ],
    strengths: [
      'Священник и Прогрессивная наука защищают строй от заклинаний',
      'Учёный уничтожает вражеские вирусы прямо в фазе хода',
      'Снайпер и Полицейский срывают ключевые карты противника до их активации',
    ],
    dangers: [
      'Уязвимость к вражеским вирусам без Учёного в связке',
      'Высокая зависимость от порядка инициативы в начале раунда',
    ],
    introSlides: [
      {
        id: 'res_intro_1',
        tag: 'Основы боя',
        title: 'Инициатива решает всё',
        speech: 'Каждый ход мы выбираем до 3 карт. Карты ходят строго по убыванию инициативы — кто быстрее, тот бьёт первым!',
        bullets: [
          'Инициатива определяет порядок активации карт на столе',
          'Выжившие существа возвращаются в руку с лёгкой усталостью',
          'Одноразовые заклинания после боя уходят в сброс',
        ],
        highlightCardIds: ['sniper', 'priest', 'tank'],
      },
      {
        id: 'res_intro_2',
        tag: 'Выбор карт',
        title: 'Ставьте защиту заранее',
        speech: 'Священник даёт союзникам щит от магии, а Снайпер отключает самое быстрое существо врага.',
        bullets: [
          'Священник прикрывает союзников от заклинаний, пока жив',
          'Учёный нейтрализует вирусы и защищает от заражения',
          'Эвакуация позволяет спасти раненого или ценного бойца в руку',
        ],
        highlightCardIds: ['scientist', 'policeman', 'evacuation'],
      },
    ],
    rounds: [
      {
        roundNumber: 1,
        title: 'Урок 1 · Щит и подавление',
        comboName: 'Священник + Снайпер + Танк',
        recommendedPlayerCardIds: ['sniper', 'priest', 'tank'],
        scriptedBotCardIds: ['witch', 'ball_lightning', 'zombie'],
        prepSpeech: 'Выставьте Снайпера, Священника и Танк: первые двое прикроют строй и собьют темп, а Танк пробьёт врага.',
        readySpeech: 'Отличная связка! Нажимайте «В бой» и следите за очередью инициативы.',
        resolvingSpeech: 'Снайпер срабатывает раньше магии врага, а Священник накрывает Танк щитом.',
        endedSpeech: 'Первый бой завершён! Обратите внимание, как щит от магии спас тяжёлый отряд.',
        comboSteps: [
          'Снайпер с высокой инициативой (94) отменяет способность вражеского существа',
          'Священник (80) даёт союзным существам защиту от магии',
          'Танк (52) переживает заклинания под щитом и пробивает вражеский строй',
        ],
        threatWarning: 'Опасайтесь вражеских вирусов — щит от магии против них бессилен.',
      },
      {
        roundNumber: 2,
        title: 'Урок 2 · Антивирус и контроль',
        comboName: 'Учёный + Полицейский + Эвакуация',
        recommendedPlayerCardIds: ['scientist', 'policeman', 'evacuation'],
        scriptedBotCardIds: ['parasite', 'great_terror', 'stone_golem'],
        prepSpeech: 'У противника замечены вирусы и Каменный голем. Учёный нейтрализует вирус, а Полицейский задержит врага.',
        readySpeech: 'Всё готово ко второму этапу. Смотрите, как Учёный чистит поле.',
        resolvingSpeech: 'Вирусы не блокируются магической защитой — здесь спасает только Учёный!',
        endedSpeech: 'Отлично! Теперь вы готовы к свободному добиванию оставшихся карт врага.',
        comboSteps: [
          'Эвакуация (96) позволяет вернуть союзника в руку, спасая его от гибели',
          'Учёный (88) снимает вражеский вирус и защищает от заражения',
          'Полицейский (66) отключает вражеское существо до 5 ранга',
        ],
        threatWarning: 'Эвакуация попросит выбрать цель на поле — выберите ценного бойца.',
        modalHint: 'В окне Эвакуации выберите союзное существо, которое хотите забрать обратно в руку.',
      },
    ],
  },
  dark_side: {
    side: 'dark_side',
    factionName: 'Тёмная сторона',
    mentorName: 'Ведьма Моргана',
    mentorRole: 'Наставница Бездны',
    mentorImage: mentorDarkWitchImg,
    enemyName: 'Учебный гарнизон людей',
    enemySide: 'resistance',
    playerCardIds: [
      'witch',
      'parasite',
      'ball_lightning',
      'dark_sapper',
      'necromancer',
      'stone_golem',
      'great_terror',
      'dark_veil',
      'zombie',
    ],
    enemyCardIds: [
      'priest',
      'tank',
      'army',
      'policeman',
      'sniper',
      'medic',
      'drone_squad',
    ],
    strengths: [
      'Вирусы (Паразит, Чума) обходят защиту Священника и Прогрессивной науки',
      'Тёмный сапёр и Шаровая молния легко пробивают броню техники',
      'Некромант возвращает павших союзников обратно в руку',
    ],
    dangers: [
      'Боевая церковь и Священник блокируют обычные заклинания',
      'Быстрые карты Сопротивления могут сорвать ход до каста',
    ],
    introSlides: [
      {
        id: 'dark_intro_1',
        tag: 'Тёмная тактика',
        title: 'Вирусы пробивают щиты',
        speech: 'Заклинания Тьмы страшны, но их может остановить Священник. А вот вирусы игнорируют любые щиты от магии!',
        bullets: [
          'Паразит и Страшная болезнь обходят защиту Священника',
          'Ведьма снижает ранг всех вражеских существ на 2',
          'Быстрые карты контроля позволяют сломить врага до его выстрела',
        ],
        highlightCardIds: ['parasite', 'witch', 'ball_lightning'],
      },
      {
        id: 'dark_intro_2',
        tag: 'Пробитие брони',
        title: 'Срывайте сталь людей',
        speech: 'Против Танков и Армии используйте Тёмного сапёра и Шаровую молнию — броня не спасёт их от разряда.',
        bullets: [
          'Тёмный сапёр снимает броню и подрывает врага',
          'Некромант воскрешает существо до 6 ранга из сброса в руку',
          'Каменный голем держит удар благодаря собственной броне',
        ],
        highlightCardIds: ['dark_sapper', 'stone_golem', 'necromancer'],
      },
    ],
    rounds: [
      {
        roundNumber: 1,
        title: 'Урок 1 · Ослабление и вирус',
        comboName: 'Паразит + Ведьма + Шаровая молния',
        recommendedPlayerCardIds: ['parasite', 'witch', 'ball_lightning'],
        scriptedBotCardIds: ['sniper', 'priest', 'army'],
        prepSpeech: 'Выставьте Паразита, Ведьму и Шаровую молнию: Паразит выключит Снайпера, Ведьма снизит ранг, а молния добьёт.',
        readySpeech: 'Прекрасно! Вступаем в бой и смотрим на порядок ударов.',
        resolvingSpeech: 'Паразит действует на инициативе 97 и срывает Снайпера ещё до его выстрела!',
        endedSpeech: 'Блестяще! Вы подавили быстрых юнитов врага с первых секунд.',
        comboSteps: [
          'Паразит (97) отменяет способность Снайпера до его выстрела',
          'Ведьма (83) снижает ранг врагов на 2',
          'Шаровая молния (77) пробивает броню врага до 6 ранга',
        ],
        threatWarning: 'Если Священник врага успеет дать щит, Шаровая молния не сработает — устраняйте защиту заранее.',
      },
      {
        roundNumber: 2,
        title: 'Урок 2 · Против брони',
        comboName: 'Тёмный сапёр + Каменный голем + Некромант',
        recommendedPlayerCardIds: ['dark_sapper', 'stone_golem', 'necromancer'],
        scriptedBotCardIds: ['tank', 'policeman', 'drone_squad'],
        prepSpeech: 'У людей тяжёлый Танк. Тёмный сапёр снимет его броню, а Некромант вернёт павшего союзника.',
        readySpeech: 'Колонна готова! Запускайте сражение.',
        resolvingSpeech: 'Сапёр разрушает броню до удара Голема — тяжёлая техника беззащитна!',
        endedSpeech: 'Вы освоили ключевые приёмы Бездны. Завершите учебный бой!',
        comboSteps: [
          'Тёмный сапёр (75) срывает броню с вражеского юнита',
          'Каменный голем (47) уничтожает цель до 7 ранга',
          'Некромант (45) поднимает существо из сброса в руку',
        ],
        threatWarning: 'В окне Некроманта выберите существо до 6 ранга для возврата в руку.',
        modalHint: 'Выберите карту из сброса, чтобы Некромант вернул её в вашу руку.',
      },
    ],
  },
  cyber_aliens: {
    side: 'cyber_aliens',
    factionName: 'Кибер-Пришельцы',
    mentorName: 'Кибер-Командор',
    mentorRole: 'Орбитальный тактик',
    mentorImage: mentorCyberCommanderImg,
    enemyName: 'Учебный батальон людей',
    enemySide: 'resistance',
    playerCardIds: [
      'synthetic_infiltrator',
      'cyber_commander',
      'siege_drone',
      'mechanical_scarab',
      'orbital_knight',
      'recovery_core',
      'emp_storm',
      'orbital_laser',
      'plasma_turret',
    ],
    enemyCardIds: [
      'sniper',
      'tank',
      'army',
      'heli_aviation',
      'priest',
      'drone_squad',
      'policeman',
    ],
    strengths: [
      'Кибер-вирусы (ЭМИ-шторм) и снятие брони полностью ломают тяжёлую технику',
      'Высокая инициатива инфильтраторов перехватывает ход у любых фракций',
      'Ядро восстановления возвращает павших боевых машин в руку',
    ],
    dangers: [
      'Малое количество дешёвых разменных карт в затяжных боях',
      'Уязвимость отдельных дронов без прикрытия Командора',
    ],
    introSlides: [
      {
        id: 'cyber_intro_1',
        tag: 'Протокол Роя',
        title: 'Скорость и перехват',
        speech: 'Наши разведчики и глушилки работают на сверхвысокой инициативе — отключайте угрозы до выстрела.',
        bullets: [
          'Синтетический инфильтратор отменяет способность самого быстрого врага',
          'Кибер-командор отключает неходившую карту и ставит барьер от магии',
          'Осадный дрон и Орбитальный лазер пробивают броню насквозь',
        ],
        highlightCardIds: ['synthetic_infiltrator', 'cyber_commander', 'siege_drone'],
      },
      {
        id: 'cyber_intro_2',
        tag: 'Огневая мощь',
        title: 'Игнорируйте броню',
        speech: 'Осадный дрон и Орбитальный лазер прожигают броню насквозь, а ЭМИ-шторм не блокируется магической защитой.',
        bullets: [
          'ЭМИ-шторм работает как вирус и игнорирует щит от заклинаний',
          'Орбитальный рыцарь держит удар благодаря силовой броне',
          'Ядро восстановления возвращает павших юнитов из сброса',
        ],
        highlightCardIds: ['emp_storm', 'orbital_knight', 'recovery_core'],
      },
    ],
    rounds: [
      {
        roundNumber: 1,
        title: 'Урок 1 · Перехват и плазма',
        comboName: 'Инфильтратор + Командор + Осадный дрон',
        recommendedPlayerCardIds: ['synthetic_infiltrator', 'cyber_commander', 'siege_drone'],
        scriptedBotCardIds: ['sniper', 'tank', 'army'],
        prepSpeech: 'Выставьте Синтетического инфильтратора, Кибер-командора и Осадного дрона для полного контроля темпа.',
        readySpeech: 'Синхронизация завершена! Начинайте фазу боя.',
        resolvingSpeech: 'Командор блокирует карту врага, а Осадный дрон пробивает броню без промаха.',
        endedSpeech: 'Протокол сработал безупречно. Переходите к следующему циклу.',
        comboSteps: [
          'Синтетический инфильтратор (93) срывает способность ключевой цели',
          'Кибер-командор (82) отключает карту врага и ставит щит от магии',
          'Осадный дрон (67) уничтожает цель до 6 ранга, игнорируя броню',
        ],
        threatWarning: 'Следите за картой вражеского Снайпера — инфильтратор на 93 не даст ему выстрелить в Командора.',
      },
      {
        roundNumber: 2,
        title: 'Урок 2 · ЭМИ и возврат строя',
        comboName: 'ЭМИ-шторм + Орбитальный рыцарь + Ядро восстановления',
        recommendedPlayerCardIds: ['emp_storm', 'orbital_knight', 'recovery_core'],
        scriptedBotCardIds: ['priest', 'heli_aviation', 'policeman'],
        prepSpeech: 'Священник прикрыл врагов от магии, но ЭМИ-шторм — кибер-вирус и пройдёт сквозь барьер!',
        readySpeech: 'Запуск орбитального шторма! Смотрите за реакцией щитов.',
        resolvingSpeech: 'ЭМИ-шторм снижает ранг врагов, а Ядро поднимает союзника в руку.',
        endedSpeech: 'Тренировочная программа пройдена! Завершите бой победой.',
        comboSteps: [
          'ЭМИ-шторм (88) снимает броню и снижает ранг врагов даже под щитом магии',
          'Орбитальный рыцарь (58) уничтожает ослабленные цели до 7 ранга',
          'Ядро восстановления (44) возвращает павшего бойца из сброса в руку',
        ],
        threatWarning: 'В окне Ядра восстановления выберите карту до 6 ранга для возврата.',
        modalHint: 'Выберите уничтоженное союзное существо из сброса для восстановления в руку.',
      },
    ],
  },
};

export function getTrainingCurriculum(side: CardSide): TrainingCurriculum {
  return TRAINING_CURRICULA[side] ?? TRAINING_CURRICULA.resistance;
}

export function getTrainingRoundLesson(
  side: CardSide,
  roundNumber: number
): TrainingRoundLesson | undefined {
  return getTrainingCurriculum(side).rounds.find((r) => r.roundNumber === roundNumber);
}

export function getTrainingScriptedBotCards(
  side: CardSide,
  roundNumber: number,
  botHand?: CardDefinition[]
): string[] | undefined {
  const rawIds = getTrainingRoundLesson(side, roundNumber)?.scriptedBotCardIds;
  if (!rawIds || rawIds.length === 0) return undefined;
  if (!botHand) return rawIds;
  const handSet = new Set(botHand.map((c) => c.id));
  const available = rawIds.filter((id) => handSet.has(id));
  return available.length > 0 ? available : undefined;
}

export function resolveTrainingCards(cardIds: string[]): CardDefinition[] {
  const cards: CardDefinition[] = [];
  for (const id of cardIds) {
    const c = getCardById(id);
    if (c) cards.push(c);
  }
  return cards;
}

export function getDynamicTrainingAdvice(gameState: GameState): TrainingDynamicAdvice {
  const hand = gameState.player1.hand;
  const sorted = [...hand].sort((a, b) => b.initiative - a.initiative);
  const recommendedIds = sorted.slice(0, Math.min(3, sorted.length)).map((c) => c.id);
  return {
    title: `Свободный раунд ${gameState.roundNumber}`,
    speech: 'Выбирайте самые инициативные и синергичные карты из руки, чтобы истощить резервы противника быстрее.',
    recommendedIds,
    tips: [
      'Соблюдайте баланс между быстрыми картами контроля и тяжёлыми бойцами',
      'Помните об усталости: повторно сыгранная карта слабеет на 1 ранг и 5 инициативы',
    ],
  };
}

export function getLiveTrainingBattleInsight(gameState: GameState): TrainingBattleInsight {
  const queue = gameState.activeBattleQueue;
  const currentActor = queue[gameState.currentTurnIndex];

  if (gameState.phase === 'battle_ended') {
    const p1Alive = queue.filter(
      (c) => c.owner === 'player1' && !c.isDestroyed && !c.isEvacuated
    ).length;
    const p2Alive = queue.filter(
      (c) => c.owner === 'player2' && !c.isDestroyed && !c.isEvacuated
    ).length;

    if (p1Alive >= p2Alive) {
      return {
        headline: 'Отличный размен в раунде!',
        speech: 'Ваши карты отработали связку. Выжившие бойцы вернутся в руку (с усталостью), а одноразовые заклинания уйдут в сброс.',
        tone: 'good',
        nuanceLabel: 'Итог раунда',
        nuanceDetail: `На столе у вас осталось ${p1Alive} карт(ы), у соперника — ${p2Alive}.`,
      };
    }

    return {
      headline: 'Тяжёлый размен — сделайте выводы',
      speech: 'В следующем раунде используйте карты с более высокой инициативой или защиту от угроз врага.',
      tone: 'warn',
      nuanceLabel: 'Итог раунда',
      nuanceDetail: `Соперник сохранил ${p2Alive} карт(ы). Перехватите инициативу!`,
    };
  }

  return {
    headline: 'Разбор очереди инициативы',
    speech: 'Следите за тем, как карты активируются по убыванию инициативы — быстрый контроль ломает медленных гигантов.',
    tone: 'info',
    nuanceLabel: 'Текущий ход',
    nuanceDetail: currentActor
      ? `Сейчас действует «${currentActor.card.name}» (Инициатива ${currentActor.currentInitiative}).`
      : 'Подготовка следующей активации в очереди боя.',
    nextActorText: currentActor ? `Активна: ${currentActor.card.name}` : undefined,
  };
}
