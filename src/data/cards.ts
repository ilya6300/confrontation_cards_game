import { CardDefinition, CardType, CardSide } from '../types/game';

// Resistance card artwork
import armyImg from '../assets/cards/Resistance/army.png';
import artilleryImg from '../assets/cards/Resistance/artillery.png';
import battleChurchImg from '../assets/cards/Resistance/battle_church.png';
import callReservesImg from '../assets/cards/Resistance/call_reserves.png';
import coldCalculationImg from '../assets/cards/Resistance/cold_calculation.png';
import droneSquadImg from '../assets/cards/Resistance/drone_squad.png';
import engineerImg from '../assets/cards/Resistance/engineer.png';
import evacuationImg from '../assets/cards/Resistance/evacuation.png';
import jammerImg from '../assets/images/electro_trap_cutout.png';
import medicImg from '../assets/cards/Resistance/medic.png';
import pickupTruckImg from '../assets/images/pickup_machine_gun_cutout.png';
import policemanImg from '../assets/images/policeman_cutout.png';
import prayerImg from '../assets/cards/Resistance/prayer.png';
import priestImg from '../assets/cards/Resistance/priest.png';
import progressiveScienceImg from '../assets/cards/Resistance/progressive_science.png';
import reservesImg from '../assets/cards/Resistance/reserves.png';
import scientistImg from '../assets/cards/Resistance/scientist.png';
import seerImg from '../assets/cards/Resistance/seer.png';
import sniperImg from '../assets/cards/Resistance/sniper.png';
import tankImg from '../assets/images/tank_unit_cutout.png';
import jetAviationImg from '../assets/images/jet_aviation_cutout.png';
import heliAviationImg from '../assets/images/heli_aviation_cutout.png';
import flashbangImg from '../assets/images/flashbang_cutout.png';
import warRobotsImg from '../assets/cards/Resistance/war_robots.png';

// Dark Side card artwork
import abnormalLightningImg from '../assets/cards/Dark_Side/abnormal_lightning.png';
import ballLightningImg from '../assets/cards/Dark_Side/ball_lightning.png';
import conjurerImg from '../assets/cards/Dark_Side/conjurer.png';
import darkSapperImg from '../assets/cards/Dark_Side/dark_sapper.png';
import demonImg from '../assets/cards/Dark_Side/demon.png';
import evilSpiritImg from '../assets/cards/Dark_Side/evil_spirit.png';
import gargoyleImg from '../assets/cards/Dark_Side/gargoyle.png';
import ghostImg from '../assets/cards/Dark_Side/ghost.png';
import hiddenVirusImg from '../assets/cards/Dark_Side/hidden_virus.png';
import impImg from '../assets/cards/Dark_Side/imp.png';
import naturalDisasterImg from '../assets/cards/Dark_Side/natural_disaster.png';
import necromancerImg from '../assets/cards/Dark_Side/necromancer.png';
import oldWizardImg from '../assets/cards/Dark_Side/old_wizard.png';
import parasiteImg from '../assets/cards/Dark_Side/parasite.png';
import plagueImg from '../assets/cards/Dark_Side/plague.png';
import rabidDogsImg from '../assets/cards/Dark_Side/rabid_dogs.png';
import terribleDiseaseImg from '../assets/images/terrible_disease_cutout.png';
import stoneGolemImg from '../assets/images/stone_golem_cutout.png';
import vampireImg from '../assets/cards/Dark_Side/vampire.png';
import witchImg from '../assets/images/witch_dark_cutout.png';
import darkVeilImg from '../assets/images/dark_veil_cutout.png';
import energyStormImg from '../assets/images/energy_storm_cutout.png';
import hypnosisImg from '../assets/images/hypnosis_cutout.png';
import greatTerrorImg from '../assets/images/great_terror_cutout.png';
import zombieImg from '../assets/cards/Dark_Side/zombie.png';

export type { CardDefinition, CardType, CardSide };

export const CARD_TYPE_NAMES: Record<CardType, string> = {
  creature: 'Существо',
  magic: 'Заклинание',
  virus: 'Вирус',
};

export const ALL_CARDS: CardDefinition[] = [
  // -------------------------------------------------------------
  // СОПРОТИВЛЕНИЕ (Resistance) - 22 карты в колоде + 2 скрытые карты
  // -------------------------------------------------------------
  {
    id: 'army',
    name: 'Армия',
    side: 'resistance',
    type: 'creature',
    rank: 6,
    initiative: 90,
    description: 'Уничтожает до 2 существ противника с рангом 5 и ниже (по наивысшему рангу).',
    icon: 'army',
    image: armyImg,
    effects: [
      {
        action: 'destroy',
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 5,
          limit: 2,
          priority: 'highest_rank',
        },
        description: 'Уничтожает до 2 существ противника с рангом ≤ 5 (по наивысшему рангу)',
      },
    ],
  },
  {
    id: 'battle_church',
    name: 'Боевая церковь',
    side: 'resistance',
    type: 'creature',
    rank: 5,
    initiative: 105,
    description: 'Уничтожает до 2 врагов (с уворотом или с рангом ≤ 5) по наивысшему рангу, игнорируя уворот. Блокирует Колдуна и Демона.',
    icon: 'church',
    image: battleChurchImg,
    effects: [
      {
        action: 'cancel_ability',
        cancelCardId: 'old_wizard',
        description: 'Блокирует Старого колдуна',
      },
      {
        action: 'cancel_ability',
        cancelCardId: 'demon',
        description: 'Блокирует Демона',
      },
      {
        action: 'destroy',
        ignoreDodge: true,
        combinedTargets: [
          {
            side: 'enemy',
            types: ['creature'],
            hasDodge: true,
          },
          {
            side: 'enemy',
            types: ['creature'],
            maxRank: 5,
          },
        ],
        target: {
          limit: 2,
          priority: 'highest_rank',
        },
        description: 'Уничтожает до 2 врагов (существ с уворотом или с рангом ≤ 5) по наивысшему рангу, игнорируя уворот',
      },
    ],
  },
  {
    id: 'tank',
    name: 'Танк',
    side: 'resistance',
    type: 'creature',
    rank: 6,
    initiative: 105,
    armor: 1,
    description: 'Броня 1. Уничтожает 1 существо противника с рангом 7 и ниже, игнорируя броню.',
    icon: 'tank',
    image: tankImg,
    effects: [
      {
        action: 'destroy',
        ignoreArmor: true,
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 7,
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Уничтожает 1 существо противника с рангом ≤ 7, игнорируя броню',
      },
    ],
  },
  {
    id: 'war_robots',
    name: 'Боевые роботы',
    side: 'resistance',
    type: 'creature',
    rank: 8,
    initiative: 75,
    armor: 2,
    description: 'Броня 2. Уничтожает 1 существо противника (по наивысшему рангу), игнорируя броню.',
    icon: 'war_robots',
    image: warRobotsImg,
    effects: [
      {
        action: 'destroy',
        ignoreArmor: true,
        target: {
          side: 'enemy',
          types: ['creature'],
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Уничтожает 1 существо противника (по наивысшему рангу), игнорируя броню',
      },
    ],
  },
  {
    id: 'engineer',
    name: 'Инженер',
    side: 'resistance',
    type: 'creature',
    rank: 4,
    initiative: 205,
    description: 'Защищает все союзные карты от заклинаний.',
    icon: 'engineer',
    image: engineerImg,
    effects: [
      {
        action: 'protect',
        target: {
          side: 'ally',
        },
        protectAgainst: ['magic'],
        description: 'Защищает все союзные карты от заклинаний',
      },
    ],
  },
  {
    id: 'evacuation',
    name: 'Эвакуация',
    side: 'resistance',
    type: 'creature',
    rank: 1,
    initiative: 138,
    description: 'Может эвакуировать одно союзное существо с поля боя обратно в руку, либо ничего не делать.',
    icon: 'evacuation',
    image: evacuationImg,
    effects: [
      {
        action: 'evacuate',
        target: {
          side: 'ally',
          types: ['creature'],
        },
        description: 'Эвакуирует одно союзное существо с поля боя в руку',
      },
    ],
  },
  {
    id: 'policeman',
    name: 'Полицейский',
    side: 'resistance',
    type: 'creature',
    rank: 4,
    initiative: 80,
    description: 'Уничтожает до 2 существ противника с рангом 3 и ниже (по наивысшему рангу).',
    icon: 'policeman',
    image: policemanImg,
    effects: [
      {
        action: 'destroy',
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 3,
          limit: 2,
          priority: 'highest_rank',
        },
        description: 'Уничтожает до 2 существ противника с рангом ≤ 3 (по наивысшему рангу)',
      },
    ],
  },
  {
    id: 'progressive_science',
    name: 'Прогрессивная наука',
    side: 'resistance',
    type: 'magic',
    rank: 2,
    initiative: 250,
    description: 'Защищает все союзные карты от заклинаний. Одноразово.',
    icon: 'science',
    image: progressiveScienceImg,
    isSingleUse: true,
    effects: [
      {
        action: 'protect',
        target: {
          side: 'ally',
        },
        protectAgainst: ['magic'],
        description: 'Защищает все карты Сопротивления от заклинаний',
      },
    ],
  },
  {
    id: 'priest',
    name: 'Священник',
    side: 'resistance',
    type: 'creature',
    rank: 2,
    initiative: 170,
    description: 'Уничтожает до 2 существ противника с уворотом (по наивысшему рангу), игнорируя уворот.',
    icon: 'priest',
    image: priestImg,
    effects: [
      {
        action: 'destroy',
        ignoreDodge: true,
        target: {
          side: 'enemy',
          types: ['creature'],
          hasDodge: true,
          limit: 2,
          priority: 'highest_rank',
        },
        description: 'Уничтожает до 2 существ противника с уворотом (по наивысшему рангу), игнорируя уворот',
      },
    ],
  },
  {
    id: 'sniper',
    name: 'Снайпер',
    side: 'resistance',
    type: 'creature',
    rank: 5,
    initiative: 290,
    description: 'Уничтожает одно существо противника с рангом 6 и ниже. Блокирует Старого колдуна.',
    icon: 'sniper',
    image: sniperImg,
    effects: [
      {
        action: 'cancel_ability',
        cancelCardId: 'old_wizard',
        description: 'Блокирует Старого колдуна',
      },
      {
        action: 'destroy',
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 6,
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Уничтожает 1 существо противника с рангом ≤ 6',
      },
    ],
  },
  {
    id: 'scientist',
    name: 'Учёный',
    side: 'resistance',
    type: 'creature',
    rank: 1,
    initiative: 189,
    description: 'Защищает союзных существ без брони от заклинаний.',
    icon: 'scientist',
    image: scientistImg,
    effects: [
      {
        action: 'protect',
        target: {
          side: 'ally',
          types: ['creature'],
          maxArmor: 0,
        },
        protectAgainst: ['magic'],
        description: 'Защищает союзных существ без брони от заклинаний',
      },
    ],
  },
  {
    id: 'seer', // ID сохранён для совместимости
    name: 'Артиллерист',
    side: 'resistance',
    type: 'creature',
    rank: 3,
    initiative: 104, // Больше чем у демона (100)
    description: 'На своём ходу заменяется на скрытое заклинание «Артиллерия» и сразу активирует его.',
    icon: 'artillerist',
    image: seerImg,
    effects: [
      {
        action: 'replace',
        allowSelfReplace: true,
        description: 'Заменяется на скрытое заклинание «Артиллерия»',
      },
    ],
  },
  // Скрытое заклинание Сопротивления (не сдаётся в руку, призывается Артиллеристом)
  {
    id: 'artillery',
    name: 'Артиллерия',
    side: 'resistance',
    type: 'magic',
    rank: 3,
    initiative: 104,
    description: 'Уничтожает всех существ на поле (своих и врагов), игнорируя защиту и броню. Одноразово.',
    icon: 'artillery',
    image: artilleryImg,
    isSingleUse: true,
    isHiddenSpell: true,
    hiddenSummonNote: 'Скрытая · призывается Артиллеристом',
    effects: [
      {
        action: 'destroy',
        target: {
          side: 'all',
          types: ['creature'],
        },
        ignoreProtection: true,
        ignoreArmor: true,
        description: 'Уничтожает абсолютно всех существ (своих и чужих), игнорируя защиту и броню',
      },
    ],
  },
  {
    id: 'drone_squad',
    name: 'Беспилотный отряд',
    side: 'resistance',
    type: 'magic',
    rank: 0,
    initiative: 188,
    description: 'Уничтожает 1 существо противника с рангом 5 и ниже. Одноразовая.',
    icon: 'drone_squad',
    image: droneSquadImg,
    isSingleUse: true,
    effects: [
      {
        action: 'destroy',
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 5,
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Уничтожает 1 существо противника с рангом ≤ 5',
      },
    ],
  },
  {
    id: 'jet_aviation',
    name: 'Самолётная авиация',
    side: 'resistance',
    type: 'magic',
    rank: 0,
    initiative: 190,
    description: 'Уничтожает 1 любое существо противника, игнорируя броню. Одноразовая.',
    icon: 'jet_aviation',
    image: jetAviationImg,
    isSingleUse: true,
    effects: [
      {
        action: 'destroy',
        ignoreArmor: true,
        target: {
          side: 'enemy',
          types: ['creature'],
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Уничтожает 1 любое существо противника, игнорируя броню',
      },
    ],
  },
  {
    id: 'heli_aviation',
    name: 'Вертолётная авиация',
    side: 'resistance',
    type: 'magic',
    rank: 0,
    initiative: 135,
    description: 'Уничтожает 1 любое существо противника, игнорируя броню. Одноразовая.',
    icon: 'heli_aviation',
    image: heliAviationImg,
    isSingleUse: true,
    effects: [
      {
        action: 'destroy',
        ignoreArmor: true,
        target: {
          side: 'enemy',
          types: ['creature'],
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Уничтожает 1 любое существо противника, игнорируя броню',
      },
    ],
  },
  {
    id: 'call_reserves',
    name: 'Вызвать резервы',
    side: 'resistance',
    type: 'magic',
    rank: 0,
    initiative: 31,
    description: 'Вызывает отряд «Резервы» на поле боя, который сразу вступает в бой. Одноразовая.',
    icon: 'call_reserves',
    image: callReservesImg,
    isSingleUse: true,
    effects: [
      {
        action: 'summon',
        summonCardIds: ['reserves'],
        description: 'Вызывает отряд «Резервы» на поле боя',
      },
    ],
  },
  {
    id: 'cold_calculation',
    name: 'Холодный расчёт',
    side: 'resistance',
    type: 'magic',
    rank: 0,
    initiative: 169,
    description: 'Может подменить себя на любое существо из руки, а может ничего не делать. Одноразовая.',
    icon: 'cold_calculation',
    image: coldCalculationImg,
    isSingleUse: true,
    effects: [
      {
        action: 'replace',
        allowSelfReplace: true,
        replaceFilter: {
          types: ['creature'],
        },
        description: 'Подменяет себя на любое существо из руки',
      },
    ],
  },
  {
    id: 'medic',
    name: 'Медик',
    side: 'resistance',
    type: 'creature',
    rank: 1,
    initiative: 77,
    isSingleUse: true,
    description: 'Реанимирует случайное своё существо, которое уничтожено во время текущего боя. Одноразовый.',
    icon: 'medic',
    image: medicImg,
    effects: [
      {
        action: 'reanimate_battle',
        target: {
          side: 'ally',
          types: ['creature'],
        },
        description: 'Реанимирует случайное уничтоженное в текущем бою союзное существо',
      },
    ],
  },
  {
    id: 'pickup_truck',
    name: 'Пикап с пулемётом',
    side: 'resistance',
    type: 'creature',
    rank: 5,
    initiative: 278,
    description: 'Уничтожает 1 существо противника с рангом 4 и ниже.',
    icon: 'pickup_truck',
    image: pickupTruckImg,
    effects: [
      {
        action: 'destroy',
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 4,
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Уничтожает 1 существо противника с рангом ≤ 4',
      },
    ],
  },
  {
    id: 'jammer',
    name: 'Электро-ловушка',
    side: 'resistance',
    type: 'creature',
    rank: 3,
    initiative: 148,
    description: 'Отключает 1 неходившее заклинание или существо с уворотом и снимает с него уворот.',
    icon: 'jammer',
    image: jammerImg,
    effects: [
      {
        action: 'disable',
        stripDodge: true,
        combinedTargets: [
          {
            side: 'enemy',
            types: ['magic'],
            onlyUnacted: true,
          },
          {
            side: 'enemy',
            types: ['creature'],
            hasDodge: true,
            onlyUnacted: true,
          },
        ],
        target: {
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Отключает 1 неходившее заклинание или существо с уворотом противника (по наивысшему рангу) и снимает с него уворот',
      },
    ],
  },
  {
    id: 'prayer',
    name: 'Молитва',
    side: 'resistance',
    type: 'magic',
    rank: 0,
    initiative: 107,
    description: 'Уничтожает всех существ противника с уворотом, игнорируя уворот. Одноразовая.',
    icon: 'prayer',
    image: prayerImg,
    isSingleUse: true,
    effects: [
      {
        action: 'destroy',
        ignoreDodge: true,
        target: {
          side: 'enemy',
          types: ['creature'],
          hasDodge: true,
        },
        description: 'Уничтожает всех существ противника с уворотом, игнорируя уворот',
      },
    ],
  },
  {
    id: 'flashbang',
    name: 'Светошумовая граната',
    side: 'resistance',
    type: 'magic',
    rank: 3,
    initiative: 165, // Выше, чем у Вампира (155)
    description: 'Снижает инициативу всех существ противника на 30 до конца боя. Одноразово.',
    icon: 'flashbang',
    image: flashbangImg,
    isSingleUse: true,
    effects: [
      {
        action: 'reduce_initiative',
        amount: 30,
        target: {
          side: 'enemy',
          types: ['creature'],
        },
        description: 'Снижает инициативу всех существ противника на 30 до конца боя',
      },
    ],
  },
  // Скрытое существо Сопротивления (не сдаётся в руку, вызывается картой «Вызвать резервы»)
  {
    id: 'reserves',
    name: 'Резервы',
    side: 'resistance',
    type: 'creature',
    rank: 5,
    initiative: 18,
    description: 'Уничтожает до 2 существ противника с рангом 5 и ниже (по наивысшему рангу). Нет в стартовой руке; после вызова, если выжила на поле боя, кладётся в руку и может быть сыграна снова.',
    icon: 'reserves',
    image: reservesImg,
    isHiddenSpell: true,
    hiddenSummonNote: 'Скрытая · вызывается картой «Вызвать резервы»',
    effects: [
      {
        action: 'destroy',
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 5,
          limit: 2,
          priority: 'highest_rank',
        },
        description: 'Уничтожает до 2 существ противника с рангом ≤ 5 (по наивысшему рангу)',
      },
    ],
  },

  // -------------------------------------------------------------
  // ТЁМНАЯ СТОРОНА (Dark Side) - 23 карты в колоде + 2 скрытые карты
  // -------------------------------------------------------------
  {
    id: 'abnormal_lightning',
    name: 'Аномальные молнии',
    side: 'dark_side',
    type: 'magic',
    rank: 2,
    initiative: 201,
    description: 'Уничтожает всех существ противника с бронёй, игнорируя броню. Одноразово.',
    icon: 'lightning',
    image: abnormalLightningImg,
    isSingleUse: true,
    effects: [
      {
        action: 'destroy',
        ignoreArmor: true,
        target: {
          side: 'enemy',
          types: ['creature'],
          hasArmor: true,
        },
        description: 'Уничтожает всех бронированных существ противника, игнорируя броню',
      },
    ],
  },
  {
    id: 'rabid_dogs',
    name: 'Бешеные псы',
    side: 'dark_side',
    type: 'creature',
    rank: 4,
    initiative: 285,
    description: 'Уничтожают одно существо противника с рангом 4 и ниже, игнорируя защиту.',
    icon: 'dogs',
    image: rabidDogsImg,
    effects: [
      {
        action: 'destroy',
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 4,
          limit: 1,
          priority: 'highest_rank',
        },
        ignoreProtection: true,
        description: 'Уничтожает 1 существо противника с рангом ≤ 4, игнорируя защиту',
      },
    ],
  },
  {
    id: 'vampire',
    name: 'Вампир',
    side: 'dark_side',
    type: 'creature',
    rank: 6,
    initiative: 155,
    description: 'Уничтожает до 2 существ противника с рангом 6 и ниже (по наивысшему рангу).',
    icon: 'vampire',
    image: vampireImg,
    effects: [
      {
        action: 'destroy',
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 6,
          limit: 2,
          priority: 'highest_rank',
        },
        description: 'Уничтожает до 2 существ противника с рангом ≤ 6 (по наивысшему рангу)',
      },
    ],
  },
  {
    id: 'demon',
    name: 'Демон',
    side: 'dark_side',
    type: 'creature',
    rank: 8,
    initiative: 100,
    description: 'Уничтожает до 2 врагов (существ без брони любого ранга и с бронёй с рангом ≤ 6) по наивысшему рангу.',
    icon: 'demon',
    image: demonImg,
    effects: [
      {
        action: 'destroy',
        combinedTargets: [
          {
            side: 'enemy',
            types: ['creature'],
            maxArmor: 0,
          },
          {
            side: 'enemy',
            types: ['creature'],
            hasArmor: true,
            maxRank: 6,
          },
        ],
        target: {
          limit: 2,
          priority: 'highest_rank',
        },
        description: 'Уничтожает до 2 врагов (существ без брони любого ранга и с бронёй с рангом ≤ 6) по наивысшему рангу',
      },
    ],
  },
  {
    id: 'zombie',
    name: 'Зомби',
    side: 'dark_side',
    type: 'creature',
    rank: 3,
    initiative: 15,
    description: 'Уничтожает до 2 существ противника с рангом 4 и ниже (по наивысшему рангу).',
    icon: 'zombie',
    image: zombieImg,
    effects: [
      {
        action: 'destroy',
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 4,
          limit: 2,
          priority: 'highest_rank',
        },
        description: 'Уничтожает до 2 существ противника с рангом ≤ 4 (по наивысшему рангу)',
      },
    ],
  },
  {
    id: 'necromancer',
    name: 'Некромант',
    side: 'dark_side',
    type: 'creature',
    rank: 2,
    initiative: 88,
    description: 'Возвращает выбранное существо (ранг ≤ 6) из сброса в руку. Не погибает после воскрешения.',
    icon: 'necromancer',
    image: necromancerImg,
    effects: [
      {
        action: 'revive',
        destroySelf: false,
        reviveFilter: {
          side: 'ally',
          types: ['creature'],
          maxRank: 6,
        },
        description: 'Воскрешает выбранное существо с рангом ≤ 6 из сброса в руку, оставаясь в живых',
      },
    ],
  },
  {
    id: 'ghost',
    name: 'Призрак',
    side: 'dark_side',
    type: 'creature',
    rank: 5,
    initiative: 111,
    dodge: 85,
    description: 'Уворот 85%. Уничтожает до 2 существ противника с рангом 5 и ниже, кроме Священника и Боевой церкви.',
    icon: 'ghost',
    image: ghostImg,
    effects: [
      {
        action: 'destroy',
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 5,
          excludeCardIds: ['priest', 'battle_church'],
          limit: 2,
          priority: 'highest_rank',
        },
        description: 'Уничтожает до 2 существ противника с рангом ≤ 5 (по наивысшему рангу, кроме Священника и Боевой церкви)',
      },
    ],
  },
  {
    id: 'hidden_virus',
    name: 'Скрытый вирус',
    side: 'dark_side',
    type: 'virus',
    rank: 0,
    initiative: 80,
    description: 'Уничтожает боевых роботов противника, игнорируя броню и защиту от заклинаний. Одноразово.',
    icon: 'virus',
    image: hiddenVirusImg,
    isSingleUse: true,
    effects: [
      {
        action: 'destroy',
        ignoreArmor: true,
        target: {
          side: 'enemy',
          cardIds: ['war_robots'],
        },
        description: 'Уничтожает боевых роботов противника, игнорируя броню',
      },
    ],
  },
  {
    id: 'old_wizard',
    name: 'Старый колдун',
    side: 'dark_side',
    type: 'creature',
    rank: 1,
    initiative: 100,
    description: 'В бою меняет себя на любое заклинание из руки на выбор. Блокируется Боевой церковью и Снайпером.',
    icon: 'wizard',
    image: oldWizardImg,
    effects: [
      {
        action: 'replace',
        allowSelfReplace: true,
        description: 'Меняет себя на любое доступное заклинание из руки',
      },
    ],
  },
  {
    id: 'natural_disaster',
    name: 'Стихийное бедствие',
    side: 'dark_side',
    type: 'magic',
    rank: 1,
    initiative: 40,
    description: 'Поражает одно существо противника, игнорируя броню. Одноразово.',
    icon: 'disaster',
    image: naturalDisasterImg,
    isSingleUse: true,
    effects: [
      {
        action: 'destroy',
        ignoreArmor: true,
        target: {
          side: 'enemy',
          types: ['creature'],
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Уничтожает 1 существо противника (по наивысшему рангу), игнорируя броню',
      },
    ],
  },
  {
    id: 'terrible_disease',
    name: 'Страшная болезнь',
    side: 'dark_side',
    type: 'magic',
    rank: 1,
    initiative: 145,
    description: 'Отменяет защиту от заклинаний, наложенную Инженером и Учёным, и уменьшает ранг всех существ противника на 1. Одноразово.',
    icon: 'disease',
    image: terribleDiseaseImg,
    isSingleUse: true,
    effects: [
      {
        action: 'remove_protection',
        removeProtectionFromCardIds: ['engineer', 'scientist'],
        target: {
          side: 'enemy',
        },
        description: 'Отменяет защиту от заклинаний, наложенную Инженером и Учёным',
      },
      {
        action: 'reduce_rank',
        amount: 1,
        target: {
          side: 'enemy',
          types: ['creature'],
        },
        description: 'Уменьшает ранг всех вражеских существ на 1',
      },
    ],
  },
  {
    id: 'plague',
    name: 'Чума',
    side: 'dark_side',
    type: 'magic',
    rank: 2,
    initiative: 20,
    description: 'Уничтожает всех существ противника. Одноразово.',
    icon: 'plague',
    image: plagueImg,
    isSingleUse: true,
    effects: [
      {
        action: 'destroy',
        target: {
          side: 'enemy',
          types: ['creature'],
        },
        description: 'Уничтожает всех существ противника',
      },
    ],
  },
  {
    id: 'parasite',
    name: 'Паразит',
    side: 'dark_side',
    type: 'creature',
    rank: 1,
    initiative: 301,
    description: 'Блокирует существо противника с самой большой инициативой.',
    icon: 'parasite',
    image: parasiteImg,
    effects: [
      {
        action: 'cancel_ability',
        target: {
          side: 'enemy',
          types: ['creature'],
          limit: 1,
          priority: 'highest_initiative',
        },
        description: 'Блокирует существо противника с самой большой инициативой',
      },
    ],
  },
  {
    id: 'conjurer',
    name: 'Заклинатель',
    side: 'dark_side',
    type: 'creature',
    rank: 4,
    initiative: 103,
    description: 'Призывает на поле боя Беса или Злого духа вместо себя. После кладётся в руку.',
    icon: 'conjurer',
    image: conjurerImg,
    effects: [
      {
        action: 'summon',
        summonCardIds: ['imp', 'evil_spirit'],
        returnSelfToHand: true,
        description: 'Призывает на поле боя Беса или Злого духа и возвращается в руку',
      },
    ],
  },
  {
    id: 'dark_sapper',
    name: 'Тёмный подрывник',
    side: 'dark_side',
    type: 'creature',
    rank: 2,
    initiative: 133,
    description: 'Уничтожает 1 существо противника с бронёй любого ранга, игнорируя броню.',
    icon: 'dark_sapper',
    image: darkSapperImg,
    effects: [
      {
        action: 'destroy',
        ignoreArmor: true,
        target: {
          side: 'enemy',
          types: ['creature'],
          hasArmor: true,
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Уничтожает 1 бронированное существо противника любого ранга, игнорируя броню',
      },
    ],
  },
  {
    id: 'ball_lightning',
    name: 'Шаровая молния',
    side: 'dark_side',
    type: 'magic',
    rank: 0,
    initiative: 18,
    description: 'Уничтожает 1 существо противника с бронёй любого ранга, игнорируя броню. Одноразовая.',
    icon: 'ball_lightning',
    image: ballLightningImg,
    isSingleUse: true,
    effects: [
      {
        action: 'destroy',
        ignoreArmor: true,
        target: {
          side: 'enemy',
          types: ['creature'],
          hasArmor: true,
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Уничтожает 1 бронированное существо противника любого ранга, игнорируя броню',
      },
    ],
  },
  {
    id: 'gargoyle',
    name: 'Гаргулья',
    side: 'dark_side',
    type: 'creature',
    rank: 5,
    initiative: 286,
    description: 'Уничтожает одно существо противника с рангом 4 или ниже.',
    icon: 'gargoyle',
    image: gargoyleImg,
    effects: [
      {
        action: 'destroy',
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 4,
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Уничтожает 1 существо противника с рангом ≤ 4',
      },
    ],
  },
  {
    id: 'stone_golem',
    name: 'Каменный голем',
    side: 'dark_side',
    type: 'creature',
    rank: 7,
    initiative: 12,
    armor: 1,
    description: 'Броня 1. Уничтожает 1 существо противника с рангом 6 и ниже.',
    icon: 'stone_golem',
    image: stoneGolemImg,
    effects: [
      {
        action: 'destroy',
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 6,
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Уничтожает 1 существо противника с рангом ≤ 6',
      },
    ],
  },
  {
    id: 'witch',
    name: 'Ведьма',
    side: 'dark_side',
    type: 'creature',
    rank: 4,
    initiative: 205,
    description: 'Делает все союзные карты невидимыми (защищает от заклинаний).',
    icon: 'witch',
    image: witchImg,
    effects: [
      {
        action: 'protect',
        target: {
          side: 'ally',
        },
        protectAgainst: ['magic'],
        description: 'Делает все союзные карты невидимыми (защищает от заклинаний)',
      },
    ],
  },
  {
    id: 'dark_veil',
    name: 'Покров тьмы',
    side: 'dark_side',
    type: 'magic',
    rank: 1,
    initiative: 245,
    description: 'Делает все союзные карты невидимыми (защищает от заклинаний). Одноразово.',
    icon: 'dark_veil',
    image: darkVeilImg,
    isSingleUse: true,
    effects: [
      {
        action: 'protect',
        target: {
          side: 'ally',
        },
        protectAgainst: ['magic'],
        description: 'Делает все союзные карты невидимыми (защищает от заклинаний)',
      },
    ],
  },
  {
    id: 'energy_storm',
    name: 'Энергетический шторм',
    side: 'dark_side',
    type: 'magic',
    rank: 2,
    initiative: 190,
    description: 'Снимает всю броню со всех существ противника до конца текущего боя. Одноразово.',
    icon: 'energy_storm',
    image: energyStormImg,
    isSingleUse: true,
    effects: [
      {
        action: 'strip_armor',
        target: {
          side: 'enemy',
          types: ['creature'],
          hasArmor: true,
        },
        description: 'Снимает всю броню со всех существ противника на время текущего боя',
      },
    ],
  },
  {
    id: 'hypnosis',
    name: 'Гипноз',
    side: 'dark_side',
    type: 'magic',
    rank: 4,
    initiative: 198,
    description: 'Подчиняет существо противника с наименьшей инициативой — на своём ходу оно атакует союзников. Одноразово.',
    icon: 'hypnosis',
    image: hypnosisImg,
    isSingleUse: true,
    effects: [
      {
        action: 'hypnotize',
        target: {
          side: 'enemy',
          types: ['creature'],
          onlyUnacted: true,
          limit: 1,
          priority: 'lowest_initiative',
        },
        description: 'Подчиняет неходившее существо противника с наименьшей инициативой (не действует на заклинания)',
      },
    ],
  },
  {
    id: 'great_terror',
    name: 'Великий ужас',
    side: 'dark_side',
    type: 'magic',
    rank: 3,
    initiative: 165, // Выше, чем у Вампира (155)
    description: 'Снижает инициативу всех существ противника на 30 до конца боя. Одноразово.',
    icon: 'great_terror',
    image: greatTerrorImg,
    isSingleUse: true,
    effects: [
      {
        action: 'reduce_initiative',
        amount: 30,
        target: {
          side: 'enemy',
          types: ['creature'],
        },
        description: 'Снижает инициативу всех существ противника на 30 до конца боя',
      },
    ],
  },
  // Скрытые карты Тёмной стороны (не сдаются в руку, призываются Заклинателем)
  {
    id: 'imp',
    name: 'Бес',
    side: 'dark_side',
    type: 'creature',
    rank: 2,
    initiative: 74,
    description: 'Уничтожает до 2 существ противника с рангом 3 и ниже (по наивысшему рангу). Изначально скрыт; после призыва Заклинателем участвует в битве и, если выжил, возвращается в руку.',
    icon: 'imp',
    image: impImg,
    isHiddenSpell: true,
    hiddenSummonNote: 'Скрытая · призывается Заклинателем',
    effects: [
      {
        action: 'destroy',
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 3,
          limit: 2,
          priority: 'highest_rank',
        },
        description: 'Уничтожает до 2 существ противника с рангом ≤ 3 (по наивысшему рангу)',
      },
    ],
  },
  {
    id: 'evil_spirit',
    name: 'Злой дух',
    side: 'dark_side',
    type: 'creature',
    rank: 2,
    initiative: 34,
    dodge: 85,
    description: 'Уворот 85%. Уничтожает до 2 существ противника с рангом 2 и ниже (по наивысшему рангу). Изначально скрыт; призывается Заклинателем.',
    icon: 'evil_spirit',
    image: evilSpiritImg,
    isHiddenSpell: true,
    hiddenSummonNote: 'Скрытая · призывается Заклинателем',
    effects: [
      {
        action: 'destroy',
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 2,
          limit: 2,
          priority: 'highest_rank',
        },
        description: 'Уничтожает до 2 существ противника с рангом ≤ 2 (по наивысшему рангу)',
      },
    ],
  },
];

export function getCardsBySide(side: 'resistance' | 'dark_side'): CardDefinition[] {
  // Returns starting hand cards (excluding hidden spells)
  return ALL_CARDS.filter((c) => c.side === side && !c.isHiddenSpell);
}

export function getAllCardsBySide(side: 'resistance' | 'dark_side'): CardDefinition[] {
  // Returns all cards for a faction including hidden summoned spells (for encyclopedia)
  return ALL_CARDS.filter((c) => c.side === side);
}

export function getCardById(id: string): CardDefinition | undefined {
  return ALL_CARDS.find((c) => c.id === id);
}
