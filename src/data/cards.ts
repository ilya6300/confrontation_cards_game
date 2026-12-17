import { CardDefinition, CardSide, CardType } from '../types/game';

// Resistance card assets
import sniperImg from '../assets/cards/Resistance/sniper.png';
import scientistImg from '../assets/cards/Resistance/scientist.png';
import droneSquadImg from '../assets/cards/Resistance/drone_squad.png';
import priestImg from '../assets/cards/Resistance/priest.png';
import evacuationImg from '../assets/cards/Resistance/evacuation.png';
import armyImg from '../assets/cards/Resistance/army.png';
import policemanImg from '../assets/cards/Resistance/policeman.png';
import medicImg from '../assets/cards/Resistance/medic.png';
import jammerImg from '../assets/images/jammer_card_1795302219115.jpg';
import progressiveScienceImg from '../assets/cards/Resistance/progressive_science.png';
import seerImg from '../assets/cards/Resistance/seer.png';
import heliAviationImg from '../assets/images/heli_aviation_card_1795424663971.jpg';
import flashbangImg from '../assets/images/flashbang_card_1795515692357.jpg';
import prayerImg from '../assets/cards/Resistance/prayer.png';
import tankImg from '../assets/images/tank_unit_card_1795424662166.jpg';
import pickupTruckImg from '../assets/images/pickup_machine_gun_card_1795302219015.jpg';
import engineerImg from '../assets/cards/Resistance/engineer.png';
import jetAviationImg from '../assets/images/jet_aviation_card_1795424664299.jpg';
import callReservesImg from '../assets/cards/Resistance/call_reserves.png';
import battleChurchImg from '../assets/cards/Resistance/battle_church.png';
import coldCalculationImg from '../assets/cards/Resistance/cold_calculation.png';
import exoSquadImg from '../assets/images/alt_exo_squad_pro_1797316398785.jpg';
import warRobotsImg from '../assets/cards/Resistance/war_robots.png';
import artilleryImg from '../assets/cards/Resistance/artillery.png';
import reservesImg from '../assets/cards/Resistance/reserves.png';

// Dark Side card assets
import parasiteImg from '../assets/cards/Dark_Side/parasite.png';
import rabidDogsImg from '../assets/cards/Dark_Side/rabid_dogs.png';
import darkVeilImg from '../assets/images/dark_veil_card_1795515689678.jpg';
import witchImg from '../assets/images/witch_dark_card_1795424663487.jpg';
import greatTerrorImg from '../assets/images/great_terror_card_1795515692067.jpg';
import energyStormImg from '../assets/images/energy_storm_card_1795515690259.jpg';
import terribleDiseaseImg from '../assets/images/terrible_disease_fixed_card_1795302219074.jpg';
import darkSapperImg from '../assets/cards/Dark_Side/dark_sapper.png';
import conjurerImg from '../assets/cards/Dark_Side/conjurer.png';
import necromancerImg from '../assets/cards/Dark_Side/necromancer.png';
import naturalDisasterImg from '../assets/cards/Dark_Side/natural_disaster.png';
import ballLightningImg from '../assets/cards/Dark_Side/ball_lightning.png';
import zombieImg from '../assets/cards/Dark_Side/zombie.png';
import stoneGolemImg from '../assets/images/stone_golem_card_1795344199421.jpg';
import gargoyleImg from '../assets/cards/Dark_Side/gargoyle.png';
import abnormalLightningImg from '../assets/cards/Dark_Side/abnormal_lightning.png';
import oldWizardImg from '../assets/cards/Dark_Side/old_wizard.png';
import hypnosisImg from '../assets/images/hypnosis_card_1795515691496.jpg';
import plagueImg from '../assets/cards/Dark_Side/plague.png';
import vampireImg from '../assets/cards/Dark_Side/vampire.png';
import astralHunterImg from '../assets/images/astral_hunter_cutout.png';
import ghostImg from '../assets/cards/Dark_Side/ghost.png';
import demonImg from '../assets/cards/Dark_Side/demon.png';
import impImg from '../assets/cards/Dark_Side/imp.png';
import evilSpiritImg from '../assets/cards/Dark_Side/evil_spirit.png';

// Cyber Aliens card assets
import orbitalKnightImg from '../assets/cards/Cyber_Aliens/orbital_knight.jpg';
import shuttleDreadnoughtImg from '../assets/cards/Cyber_Aliens/shuttle_dreadnought.jpg';
import cyberCommanderImg from '../assets/cards/Cyber_Aliens/cyber_commander.jpg';
import mechanicalScarabImg from '../assets/cards/Cyber_Aliens/mechanical_scarab.jpg';
import steelArachnidImg from '../assets/cards/Cyber_Aliens/steel_arachnid.jpg';
import heavyAutomatonImg from '../assets/cards/Cyber_Aliens/heavy_automaton.jpg';
import siegeDroneImg from '../assets/cards/Cyber_Aliens/siege_drone.jpg';
import syntheticInfiltratorImg from '../assets/cards/Cyber_Aliens/synthetic_infiltrator.jpg';
import plasmaTurretImg from '../assets/cards/Cyber_Aliens/plasma_turret.jpg';
import recoveryCoreImg from '../assets/cards/Cyber_Aliens/recovery_core.jpg';
import scannerHunterImg from '../assets/cards/Cyber_Aliens/scanner_hunter.jpg';
import neuroJammerImg from '../assets/cards/Cyber_Aliens/neuro_jammer.jpg';
import phaseScoutImg from '../assets/cards/Cyber_Aliens/phase_scout.jpg';
import dropBeaconImg from '../assets/cards/Cyber_Aliens/drop_beacon.jpg';
import magneticAnomalyImg from '../assets/cards/Cyber_Aliens/magnetic_anomaly.jpg';
import orbitalLaserImg from '../assets/cards/Cyber_Aliens/orbital_laser.jpg';
import gravityPulseImg from '../assets/cards/Cyber_Aliens/gravity_pulse.jpg';
import empStormImg from '../assets/cards/Cyber_Aliens/emp_storm.jpg';
import spatialShiftImg from '../assets/cards/Cyber_Aliens/spatial_shift.jpg';
import quantumConstructorImg from '../assets/cards/Cyber_Aliens/quantum_constructor.jpg';
import cascadeBreachImg from '../assets/cards/Cyber_Aliens/cascade_breach.jpg';
import giantHunterImg from '../assets/cards/Cyber_Aliens/giant_hunter.jpg';
import combatDronesImg from '../assets/cards/Cyber_Aliens/combat_drones.jpg';
import sapperDroneImg from '../assets/cards/Cyber_Aliens/sapper_drone.jpg';
import stealthProbeImg from '../assets/cards/Cyber_Aliens/stealth_probe.jpg';

export const CARD_TYPE_NAMES: Record<CardType, string> = {
  creature: 'Существо',
  magic: 'Заклинание',
  virus: 'Вирус',
};

export const ALL_CARDS: CardDefinition[] = [
  // =========================================================================
  // СОПРОТИВЛЕНИЕ (RESISTANCE) — 23 основные + 2 скрытые
  // =========================================================================
  {
    id: 'sniper',
    name: 'Снайпер',
    side: 'resistance',
    type: 'creature',
    rank: 2,
    initiative: 94,
    upgradeInitiatives: [94, 96, 98, 100],
    dodge: 25,
    description: 'Отменяет способность 1 самого инициативного существа противника (либо уничтожает существо 1-го ранга).',
    effects: [
      {
        action: 'cancel_ability',
        target: {
          side: 'enemy',
          types: ['creature'],
          onlyUnacted: true,
          limit: 1,
          priority: 'highest_initiative',
        },
        description: 'Срывает действие ключевого вражеского существа.',
      },
    ],
    icon: 'crosshair',
    image: sniperImg,
  },
  {
    id: 'scientist',
    name: 'Учёный',
    side: 'resistance',
    type: 'creature',
    rank: 2,
    initiative: 88,
    upgradeInitiatives: [88, 90, 92, 94],
    description: 'Нейтрализует вражеский вирус или защищает союзное существо от вирусов.',
    effects: [
      {
        action: 'destroy',
        target: {
          side: 'enemy',
          types: ['virus'],
          limit: 1,
          priority: 'highest_initiative',
        },
        description: 'Уничтожает вражеский вирус на столе.',
      },
      {
        action: 'protect',
        target: { side: 'ally', types: ['creature'] },
        protectAgainst: ['virus'],
        description: 'Даёт союзным существам иммунитет к вирусам.',
      },
    ],
    icon: 'flask',
    image: scientistImg,
  },
  {
    id: 'drone_squad',
    name: 'Отряд дронов',
    side: 'resistance',
    type: 'creature',
    rank: 3,
    initiative: 84,
    upgradeInitiatives: [84, 86, 88, 90],
    dodge: 25,
    description: 'Снимает уворот и уничтожает вражеское существо с рангом до 3.',
    effects: [
      {
        action: 'destroy',
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 3,
          limit: 1,
          priority: 'highest_rank',
        },
        ignoreDodge: true,
        stripDodge: true,
        description: 'Точный удар роя дронов по лёгким целям.',
      },
    ],
    icon: 'cpu',
    image: droneSquadImg,
  },
  {
    id: 'priest',
    name: 'Священник',
    side: 'resistance',
    type: 'creature',
    rank: 3,
    initiative: 80,
    upgradeInitiatives: [80, 82, 84, 86],
    description: 'Защищает всех союзных существ от вражеских заклинаний, пока сам остаётся на поле.',
    effects: [
      {
        action: 'protect',
        target: { side: 'ally', types: ['creature'] },
        protectAgainst: ['magic'],
        description: 'Даёт союзникам защиту от магии и заклинаний.',
      },
    ],
    icon: 'sparkles',
    image: priestImg,
  },
  {
    id: 'evacuation',
    name: 'Эвакуация',
    side: 'resistance',
    type: 'magic',
    rank: 4,
    initiative: 96,
    upgradeInitiatives: [96, 98, 100, 102],
    isSingleUse: true,
    description: 'Одноразовое заклинание. Возвращает выбранное союзное существо с поля в руку, сохраняя его от гибели.',
    effects: [
      {
        action: 'evacuate',
        target: { side: 'ally', types: ['creature'], limit: 1 },
        description: 'Спасает союзное существо с поля обратно в руку.',
      },
    ],
    icon: 'log-out',
    image: evacuationImg,
  },
  {
    id: 'army',
    name: 'Армия',
    side: 'resistance',
    type: 'creature',
    rank: 5,
    initiative: 58,
    upgradeInitiatives: [58, 60, 62, 64],
    armor: 1,
    description: 'Бронированный отряд. Уничтожает вражеское существо с рангом до 5.',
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
        description: 'Уничтожает вражеское существо до 5 ранга.',
      },
    ],
    icon: 'shield',
    image: armyImg,
  },
  {
    id: 'policeman',
    name: 'Полицейский',
    side: 'resistance',
    type: 'creature',
    rank: 4,
    initiative: 66,
    upgradeInitiatives: [66, 68, 70, 72],
    armor: 1,
    description: 'Задерживает врага: отключает неходившее существо противника с рангом до 5.',
    effects: [
      {
        action: 'disable',
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 5,
          onlyUnacted: true,
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Блокирует ход одного неходившего существа врага.',
      },
    ],
    icon: 'shield-alert',
    image: policemanImg,
  },
  {
    id: 'medic',
    name: 'Медик',
    side: 'resistance',
    type: 'creature',
    rank: 3,
    initiative: 42,
    upgradeInitiatives: [42, 44, 46, 48],
    description: 'Реанимирует случайное союзное существо, погибшее в текущем бою.',
    effects: [
      {
        action: 'reanimate_battle',
        target: { side: 'ally', types: ['creature'], limit: 1 },
        description: 'Возвращает павшего в текущем бою союзника на стол.',
      },
    ],
    icon: 'heart',
    image: medicImg,
  },
  {
    id: 'jammer',
    name: 'Глушилка',
    side: 'resistance',
    type: 'magic',
    rank: 4,
    initiative: 92,
    upgradeInitiatives: [92, 94, 96, 98],
    isSingleUse: true,
    description: 'Одноразовое заклинание. Отключает 2 самые быстрые неходившие карты противника.',
    effects: [
      {
        action: 'disable',
        target: {
          side: 'enemy',
          onlyUnacted: true,
          limit: 2,
          priority: 'highest_initiative',
        },
        description: 'Глушит вражеские карты до их хода.',
      },
    ],
    icon: 'zap-off',
    image: jammerImg,
  },
  {
    id: 'progressive_science',
    name: 'Прогрессивная наука',
    side: 'resistance',
    type: 'magic',
    rank: 5,
    initiative: 90,
    upgradeInitiatives: [90, 92, 94, 96],
    isSingleUse: true,
    description: 'Одноразовое заклинание. Стойко защищает всех союзных существ от магии на весь бой (эффект сохраняется).',
    effects: [
      {
        action: 'protect',
        target: { side: 'ally', types: ['creature'] },
        protectAgainst: ['magic'],
        description: 'Накладывает постоянный щит от магии на этот бой.',
      },
    ],
    icon: 'atom',
    image: progressiveScienceImg,
  },
  {
    id: 'seer',
    name: 'Провидец',
    side: 'resistance',
    type: 'creature',
    rank: 4,
    initiative: 76,
    upgradeInitiatives: [76, 78, 80, 82],
    description: 'Раскрывает 2-ю карту противника и запрашивает залп артиллерии на передовую.',
    effects: [
      {
        action: 'reveal',
        description: 'Вскрывает скрытую вражескую карту.',
      },
      {
        action: 'replace',
        description: 'Вызывает Артиллерию на замену.',
      },
    ],
    icon: 'eye',
    image: seerImg,
  },
  {
    id: 'heli_aviation',
    name: 'Вертолётная авиация',
    side: 'resistance',
    type: 'creature',
    rank: 6,
    initiative: 74,
    upgradeInitiatives: [74, 76, 78, 80],
    dodge: 30,
    description: 'Воздушная поддержка: уничтожает вражеское существо с рангом до 6 и имеет 30% уворота.',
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
        description: 'Отрабатывает НУРСами по наземной цели до 6 ранга.',
      },
    ],
    icon: 'wind',
    image: heliAviationImg,
  },
  {
    id: 'flashbang',
    name: 'Светошумовая граната',
    side: 'resistance',
    type: 'magic',
    rank: 3,
    initiative: 86,
    upgradeInitiatives: [86, 88, 90, 92],
    isSingleUse: true,
    description: 'Одноразовое заклинание. Снижает инициативу всех неходивших вражеских существ на 20.',
    effects: [
      {
        action: 'reduce_initiative',
        amount: 20,
        target: { side: 'enemy', types: ['creature'], onlyUnacted: true },
        description: 'Ослепляет врагов, сдвигая их ход в конец очереди.',
      },
    ],
    icon: 'zap',
    image: flashbangImg,
  },
  {
    id: 'prayer',
    name: 'Молитва',
    side: 'resistance',
    type: 'magic',
    rank: 4,
    initiative: 82,
    upgradeInitiatives: [82, 84, 86, 88],
    isSingleUse: true,
    description: 'Одноразовое заклинание. Снимает усталость и штрафы со всех союзных существ в этом бою.',
    effects: [
      {
        action: 'restore_stats',
        target: { side: 'ally', types: ['creature'] },
        description: 'Восстанавливает исходные характеристики союзников.',
      },
    ],
    icon: 'sun',
    image: prayerImg,
  },
  {
    id: 'tank',
    name: 'Танк',
    side: 'resistance',
    type: 'creature',
    rank: 7,
    initiative: 52,
    upgradeInitiatives: [52, 54, 56, 58],
    armor: 1,
    description: 'Тяжёлая бронетехника. Уничтожает вражеское существо с рангом до 7.',
    effects: [
      {
        action: 'destroy',
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 7,
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Пробивает цель до 7 ранга.',
      },
    ],
    icon: 'shield',
    image: tankImg,
  },
  {
    id: 'pickup_truck',
    name: 'Пикап с пулемётом',
    side: 'resistance',
    type: 'creature',
    rank: 4,
    initiative: 72,
    upgradeInitiatives: [72, 74, 76, 78],
    dodge: 25,
    description: 'Манёвренный рейд: наносит удар по 2 лёгким врагам (ранг до 4), игнорируя уворот.',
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
        ignoreDodge: true,
        description: 'Шквальный огонь подавления по двум лёгким целям.',
      },
    ],
    icon: 'truck',
    image: pickupTruckImg,
  },
  {
    id: 'engineer',
    name: 'Инженер',
    side: 'resistance',
    type: 'creature',
    rank: 4,
    initiative: 68,
    upgradeInitiatives: [68, 70, 72, 74],
    description: 'Разбирает защиту: уничтожает броню и срывает укрытие у самого опасного бронированного врага.',
    effects: [
      {
        action: 'strip_armor',
        target: {
          side: 'enemy',
          types: ['creature'],
          hasCurrentArmor: true,
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Полностью снимает броню с вражеского юнита.',
      },
    ],
    icon: 'wrench',
    image: engineerImg,
  },
  {
    id: 'jet_aviation',
    name: 'Реактивная авиация',
    side: 'resistance',
    type: 'creature',
    rank: 8,
    initiative: 64,
    upgradeInitiatives: [64, 66, 68, 70],
    dodge: 40,
    description: 'Сверхзвуковой перехватчик: уничтожает врага до 8 ранга и обладает 40% уворота.',
    effects: [
      {
        action: 'destroy',
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 8,
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Высокоточный ракетный удар с воздуха.',
      },
    ],
    icon: 'plane',
    image: jetAviationImg,
  },
  {
    id: 'call_reserves',
    name: 'Вызов резервов',
    side: 'resistance',
    type: 'magic',
    rank: 6,
    initiative: 78,
    upgradeInitiatives: [78, 80, 82, 84],
    isSingleUse: true,
    description: 'Одноразовое заклинание. Вызывает в свой слот элитный отряд «Резервы».',
    effects: [
      {
        action: 'summon',
        summonCardIds: ['reserves'],
        description: 'Призывает на поле боя карту «Резервы».',
      },
    ],
    icon: 'users',
    image: callReservesImg,
  },
  {
    id: 'battle_church',
    name: 'Боевая церковь',
    side: 'resistance',
    type: 'creature',
    rank: 7,
    initiative: 60,
    upgradeInitiatives: [60, 62, 64, 66],
    armor: 1,
    description: 'Оплот веры: отменяет способности Старого колдуна и Демона, защищая отряд.',
    effects: [
      {
        action: 'cancel_ability',
        cancelCardId: 'demon',
        description: 'Подавляет способность Демона.',
      },
      {
        action: 'cancel_ability',
        cancelCardId: 'old_wizard',
        description: 'Подавляет способность Старого колдуна.',
      },
      {
        action: 'protect',
        target: { side: 'ally', types: ['creature'] },
        protectAgainst: ['magic'],
        description: 'Благословляет союзных существ от магии.',
      },
    ],
    icon: 'shield',
    image: battleChurchImg,
  },
  {
    id: 'cold_calculation',
    name: 'Холодный расчёт',
    side: 'resistance',
    type: 'magic',
    rank: 5,
    initiative: 70,
    upgradeInitiatives: [70, 72, 74, 76],
    isSingleUse: true,
    description: 'Одноразовое заклинание. Подменяет себя выбранным существом из руки прямо во время боя.',
    effects: [
      {
        action: 'replace',
        allowSelfReplace: true,
        replaceFilter: { types: ['creature'] },
        description: 'Выпускает союзное существо из руки вместо себя.',
      },
    ],
    icon: 'cpu',
    image: coldCalculationImg,
  },
  {
    id: 'exo_squad',
    name: 'Экзо-отряд',
    side: 'resistance',
    type: 'creature',
    rank: 8,
    initiative: 56,
    upgradeInitiatives: [56, 58, 60, 62],
    armor: 1,
    dodge: 25,
    description: 'Бронированные штурмовики в экзоскелетах. Уничтожает врага до 8 ранга, игнорируя уворот.',
    effects: [
      {
        action: 'destroy',
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 8,
          limit: 1,
          priority: 'highest_rank',
        },
        ignoreDodge: true,
        description: 'Уничтожает цель до 8 ранга.',
      },
    ],
    icon: 'shield',
    image: exoSquadImg,
  },
  {
    id: 'war_robots',
    name: 'Боевые роботы',
    side: 'resistance',
    type: 'creature',
    rank: 9,
    initiative: 48,
    upgradeInitiatives: [48, 50, 52, 54],
    armor: 1,
    description: 'Тяжёлые автономные мехи. Уничтожает сильнейшее вражеское существо до 9 ранга.',
    effects: [
      {
        action: 'destroy',
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 9,
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Мощный залп по цели до 9 ранга.',
      },
    ],
    icon: 'cpu',
    image: warRobotsImg,
  },
  // Скрытые карты Сопротивления
  {
    id: 'artillery',
    name: 'Артиллерия',
    side: 'resistance',
    type: 'creature',
    rank: 7,
    initiative: 62,
    isHiddenSpell: true,
    hiddenSummonNote: 'Выходит на стол через карту «Провидец»',
    description: 'Скрытый юнит. Уничтожает 1 вражеское существо с рангом до 7 (игнорирует броню).',
    effects: [
      {
        action: 'destroy',
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 7,
          limit: 1,
          priority: 'highest_rank',
        },
        ignoreArmor: true,
        description: 'Артиллерийский обстрел пробивает броню.',
      },
    ],
    icon: 'flame',
    image: artilleryImg,
  },
  {
    id: 'reserves',
    name: 'Резервы',
    side: 'resistance',
    type: 'creature',
    rank: 8,
    initiative: 54,
    armor: 1,
    isHiddenSpell: true,
    hiddenSummonNote: 'Выходит на стол через карту «Вызов резервов»',
    description: 'Скрытый отряд. Бронированное подкрепление, уничтожающее врага до 8 ранга.',
    effects: [
      {
        action: 'destroy',
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 8,
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Уничтожает вражеское существо до 8 ранга.',
      },
    ],
    icon: 'users',
    image: reservesImg,
  },

  // =========================================================================
  // ТЁМНАЯ СТОРОНА (DARK SIDE) — 23 основные + 2 скрытые
  // =========================================================================
  {
    id: 'parasite',
    name: 'Паразит',
    side: 'dark_side',
    type: 'virus',
    rank: 1,
    initiative: 97,
    upgradeInitiatives: [97, 99, 101, 103],
    isSingleUse: true,
    description: 'Одноразовый вирус (не блокируется защитой от магии). Отменяет способность самого быстрого вражеского существа.',
    effects: [
      {
        action: 'cancel_ability',
        target: {
          side: 'enemy',
          types: ['creature'],
          onlyUnacted: true,
          limit: 1,
          priority: 'highest_initiative',
        },
        description: 'Срывает способность вражеского существа.',
      },
    ],
    icon: 'bug',
    image: parasiteImg,
  },
  {
    id: 'rabid_dogs',
    name: 'Бешеные псы',
    side: 'dark_side',
    type: 'creature',
    rank: 3,
    initiative: 89,
    upgradeInitiatives: [89, 91, 93, 95],
    dodge: 25,
    description: 'Стремительная стая: уничтожает 1 слабое существо противника (ранг до 3).',
    effects: [
      {
        action: 'destroy',
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 3,
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Разрывает существо до 3 ранга.',
      },
    ],
    icon: 'flame',
    image: rabidDogsImg,
  },
  {
    id: 'dark_veil',
    name: 'Тёмная завеса',
    side: 'dark_side',
    type: 'magic',
    rank: 4,
    initiative: 91,
    upgradeInitiatives: [91, 93, 95, 97],
    isSingleUse: true,
    description: 'Одноразовое заклинание. Укрывает союзных существ от вражеской магии и даёт 50% уворота одному союзнику.',
    effects: [
      {
        action: 'protect',
        target: { side: 'ally', types: ['creature'] },
        protectAgainst: ['magic'],
        description: 'Защищает союзников от магии.',
      },
      {
        action: 'grant_dodge',
        amount: 50,
        target: { side: 'ally', types: ['creature'], limit: 1, priority: 'highest_rank' },
        description: 'Окутывает союзника тьмой (50% уворота).',
      },
    ],
    icon: 'eye-off',
    image: darkVeilImg,
  },
  {
    id: 'witch',
    name: 'Ведьма',
    side: 'dark_side',
    type: 'creature',
    rank: 4,
    initiative: 83,
    upgradeInitiatives: [83, 85, 87, 89],
    dodge: 25,
    description: 'Проклинает армию врага: снижает ранг всех вражеских существ на 2.',
    effects: [
      {
        action: 'reduce_rank',
        amount: 2,
        target: { side: 'enemy', types: ['creature'] },
        description: 'Ослабляет ранг врагов на 2.',
      },
    ],
    icon: 'sparkles',
    image: witchImg,
  },
  {
    id: 'great_terror',
    name: 'Великий ужас',
    side: 'dark_side',
    type: 'magic',
    rank: 5,
    initiative: 87,
    upgradeInitiatives: [87, 89, 91, 93],
    isSingleUse: true,
    description: 'Одноразовое заклинание. Отключает 2 неходивших существ врага с рангом до 6.',
    effects: [
      {
        action: 'disable',
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 6,
          onlyUnacted: true,
          limit: 2,
          priority: 'highest_rank',
        },
        description: 'Парализует до 2 врагов ужасом.',
      },
    ],
    icon: 'skull',
    image: greatTerrorImg,
  },
  {
    id: 'energy_storm',
    name: 'Энергошторм',
    side: 'dark_side',
    type: 'magic',
    rank: 5,
    initiative: 85,
    upgradeInitiatives: [85, 87, 89, 91],
    isSingleUse: true,
    description: 'Одноразовое заклинание. Срывает уворот и бьёт врага до 5 ранга, игнорируя броню.',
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
        ignoreArmor: true,
        ignoreDodge: true,
        description: 'Разряд шторма бьёт сквозь броню и уворот.',
      },
    ],
    icon: 'zap',
    image: energyStormImg,
  },
  {
    id: 'terrible_disease',
    name: 'Страшная болезнь',
    side: 'dark_side',
    type: 'virus',
    rank: 4,
    initiative: 79,
    upgradeInitiatives: [79, 81, 83, 85],
    isSingleUse: true,
    description: 'Одноразовый вирус (не блокируется защитой от магии). Снижает ранг всех врагов на 3 и уничтожает цели 1-2 ранга.',
    effects: [
      {
        action: 'reduce_rank',
        amount: 3,
        target: { side: 'enemy', types: ['creature'] },
        description: 'Тяжёлый мор снижает ранг всех вражеских существ на 3.',
      },
    ],
    icon: 'biohazard',
    image: terribleDiseaseImg,
  },
  {
    id: 'dark_sapper',
    name: 'Тёмный сапёр',
    side: 'dark_side',
    type: 'creature',
    rank: 5,
    initiative: 75,
    upgradeInitiatives: [75, 77, 79, 81],
    description: 'Специалист по бронетехнике: подрывает и снимает всю броню с вражеского юнита, уничтожая цель до 5 ранга.',
    effects: [
      {
        action: 'strip_armor',
        target: {
          side: 'enemy',
          types: ['creature'],
          hasCurrentArmor: true,
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Срывает броню с врага.',
      },
      {
        action: 'destroy',
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 5,
          limit: 1,
          priority: 'highest_rank',
        },
        ignoreArmor: true,
        description: 'Подрывает врага до 5 ранга.',
      },
    ],
    icon: 'flame',
    image: darkSapperImg,
  },
  {
    id: 'conjurer',
    name: 'Заклинатель',
    side: 'dark_side',
    type: 'creature',
    rank: 4,
    initiative: 73,
    upgradeInitiatives: [73, 75, 77, 79],
    description: 'Призывает на поле Беса или Злого духа и возвращается в руку владельца.',
    effects: [
      {
        action: 'summon',
        summonCardIds: ['imp', 'evil_spirit'],
        returnSelfToHand: true,
        description: 'Выпускает тёмного прислужника на стол.',
      },
    ],
    icon: 'sparkles',
    image: conjurerImg,
  },
  {
    id: 'necromancer',
    name: 'Некромант',
    side: 'dark_side',
    type: 'creature',
    rank: 5,
    initiative: 45,
    upgradeInitiatives: [45, 47, 49, 51],
    description: 'Воскрешает существо из сброса (ранг до 6) и возвращает его в вашу руку.',
    effects: [
      {
        action: 'revive',
        reviveFilter: { side: 'ally', types: ['creature'], maxRank: 6 },
        description: 'Возвращает павшего союзника из сброса в руку.',
      },
    ],
    icon: 'skull',
    image: necromancerImg,
  },
  {
    id: 'natural_disaster',
    name: 'Стихийное бедствие',
    side: 'dark_side',
    type: 'magic',
    rank: 7,
    initiative: 69,
    upgradeInitiatives: [69, 71, 73, 75],
    isSingleUse: true,
    description: 'Одноразовое заклинание. Накрывает поле, уничтожая до 2 существ с рангом до 5.',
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
        description: 'Сметает до двух вражеских отрядов до 5 ранга.',
      },
    ],
    icon: 'cloud-lightning',
    image: naturalDisasterImg,
  },
  {
    id: 'ball_lightning',
    name: 'Шаровая молния',
    side: 'dark_side',
    type: 'magic',
    rank: 6,
    initiative: 77,
    upgradeInitiatives: [77, 79, 81, 83],
    isSingleUse: true,
    description: 'Одноразовое заклинание. Уничтожает врага до 6 ранга, пробивая броню.',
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
        ignoreArmor: true,
        description: 'Удар молнии игнорирует броню.',
      },
    ],
    icon: 'zap',
    image: ballLightningImg,
  },
  {
    id: 'zombie',
    name: 'Зомби',
    side: 'dark_side',
    type: 'creature',
    rank: 4,
    initiative: 55,
    upgradeInitiatives: [55, 57, 59, 61],
    description: 'Неутомимая нежить: уничтожает врага до 4 ранга.',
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
        description: 'Набрасывается на врага до 4 ранга.',
      },
    ],
    icon: 'skull',
    image: zombieImg,
  },
  {
    id: 'stone_golem',
    name: 'Каменный голем',
    side: 'dark_side',
    type: 'creature',
    rank: 7,
    initiative: 47,
    upgradeInitiatives: [47, 49, 51, 53],
    armor: 1,
    description: 'Монолитный страж с бронёй. Уничтожает вражеское существо с рангом до 7.',
    effects: [
      {
        action: 'destroy',
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 7,
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Сокрушает врага до 7 ранга.',
      },
    ],
    icon: 'shield',
    image: stoneGolemImg,
  },
  {
    id: 'gargoyle',
    name: 'Горгулья',
    side: 'dark_side',
    type: 'creature',
    rank: 5,
    initiative: 65,
    upgradeInitiatives: [65, 67, 69, 71],
    armor: 1,
    dodge: 25,
    description: 'Крылатая каменная бестия: броня, уворот 25% и атака по врагам до 5 ранга.',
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
        description: 'Пикирует на цель до 5 ранга.',
      },
    ],
    icon: 'wind',
    image: gargoyleImg,
  },
  {
    id: 'abnormal_lightning',
    name: 'Аномальная молния',
    side: 'dark_side',
    type: 'magic',
    rank: 8,
    initiative: 71,
    upgradeInitiatives: [71, 73, 75, 77],
    isSingleUse: true,
    description: 'Одноразовое заклинание. Испепеляет вражеское существо до 8 ранга, игнорируя броню и уворот.',
    effects: [
      {
        action: 'destroy',
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 8,
          limit: 1,
          priority: 'highest_rank',
        },
        ignoreArmor: true,
        ignoreDodge: true,
        description: 'Абсолютный разряд по цели до 8 ранга.',
      },
    ],
    icon: 'zap',
    image: abnormalLightningImg,
  },
  {
    id: 'old_wizard',
    name: 'Старый колдун',
    side: 'dark_side',
    type: 'creature',
    rank: 6,
    initiative: 63,
    upgradeInitiatives: [63, 65, 67, 69],
    description: 'Снимает защиту от магии с врага или обращает время вспять, возвращая все карты в руки.',
    effects: [
      {
        action: 'remove_protection',
        target: { side: 'enemy', types: ['creature'] },
        removeProtectionTypes: ['magic'],
        description: 'Развеивает магические щиты врага.',
      },
      {
        action: 'rewind',
        description: 'Откатывает бой, возвращая все карты в руки.',
      },
    ],
    icon: 'rotate-ccw',
    image: oldWizardImg,
  },
  {
    id: 'hypnosis',
    name: 'Гипноз',
    side: 'dark_side',
    type: 'magic',
    rank: 6,
    initiative: 81,
    upgradeInitiatives: [81, 83, 85, 87],
    isSingleUse: true,
    description: 'Одноразовое заклинание. Подчиняет неходившее вражеское существо — оно ударит по своим союзникам.',
    effects: [
      {
        action: 'hypnotize',
        target: {
          side: 'enemy',
          types: ['creature'],
          onlyUnacted: true,
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Заставляет врага атаковать своих.',
      },
    ],
    icon: 'brain',
    image: hypnosisImg,
  },
  {
    id: 'plague',
    name: 'Чума',
    side: 'dark_side',
    type: 'virus',
    rank: 7,
    initiative: 67,
    upgradeInitiatives: [67, 69, 71, 73],
    isSingleUse: true,
    description: 'Одноразовый вирус (не блокируется защитой от магии). Уничтожает 2 вражеских существа с рангом до 6.',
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
        ignoreArmor: true,
        description: 'Пандемия поражает до 2 отрядов врага.',
      },
    ],
    icon: 'biohazard',
    image: plagueImg,
  },
  {
    id: 'vampire',
    name: 'Вампир',
    side: 'dark_side',
    type: 'creature',
    rank: 6,
    initiative: 61,
    upgradeInitiatives: [61, 63, 65, 67],
    dodge: 30,
    description: 'Ночной хищник: уничтожает вражеское существо до 6 ранга, игнорируя броню.',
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
        ignoreArmor: true,
        description: 'Выпивает жизненную силу цели до 6 ранга.',
      },
    ],
    icon: 'moon',
    image: vampireImg,
  },
  {
    id: 'astral_hunter',
    name: 'Астральный охотник',
    side: 'dark_side',
    type: 'creature',
    rank: 7,
    initiative: 59,
    upgradeInitiatives: [59, 61, 63, 65],
    dodge: 35,
    description: 'Призрачный убийца с 35% уворота. Игнорирует чужой уворот и уничтожает цель до 7 ранга.',
    effects: [
      {
        action: 'destroy',
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 7,
          limit: 1,
          priority: 'highest_rank',
        },
        ignoreDodge: true,
        description: 'Бьёт из астрала без промаха.',
      },
    ],
    icon: 'crosshair',
    image: astralHunterImg,
  },
  {
    id: 'ghost',
    name: 'Призрак',
    side: 'dark_side',
    type: 'creature',
    rank: 6,
    initiative: 57,
    upgradeInitiatives: [57, 59, 61, 63],
    dodge: 50,
    description: 'Бесплотный дух с 50% уворота. Уничтожает врага до 6 ранга.',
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
        description: 'Смертельное прикосновение призрака.',
      },
    ],
    icon: 'ghost',
    image: ghostImg,
  },
  {
    id: 'demon',
    name: 'Демон',
    side: 'dark_side',
    type: 'creature',
    rank: 9,
    initiative: 51,
    upgradeInitiatives: [51, 53, 55, 57],
    armor: 1,
    description: 'Владыка Бездны. Уничтожает любое вражеское существо до 9 ранга.',
    effects: [
      {
        action: 'destroy',
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 9,
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Испепеляет сильнейшее существо противника.',
      },
    ],
    icon: 'flame',
    image: demonImg,
  },
  // Скрытые карты Тёмной стороны
  {
    id: 'imp',
    name: 'Бес',
    side: 'dark_side',
    type: 'creature',
    rank: 3,
    initiative: 68,
    dodge: 25,
    isHiddenSpell: true,
    hiddenSummonNote: 'Призывается картой «Заклинатель»',
    description: 'Скрытый прислужник. Проворный бес, уничтожающий врага до 3 ранга или срывающий броню.',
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
        description: 'Атакует цель до 4 ранга.',
      },
    ],
    icon: 'flame',
    image: impImg,
  },
  {
    id: 'evil_spirit',
    name: 'Злой дух',
    side: 'dark_side',
    type: 'creature',
    rank: 6,
    initiative: 53,
    dodge: 35,
    isHiddenSpell: true,
    hiddenSummonNote: 'Призывается картой «Заклинатель»',
    description: 'Скрытый дух. Проходит сквозь броню и уничтожает врага до 6 ранга.',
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
        ignoreArmor: true,
        description: 'Атака духа игнорирует броню.',
      },
    ],
    icon: 'ghost',
    image: evilSpiritImg,
  },

  // =========================================================================
  // КИБЕР-ПРИШЕЛЬЦЫ (CYBER ALIENS) — 22 основные + 3 скрытые = 25
  // =========================================================================
  {
    id: 'orbital_knight',
    name: 'Орбитальный рыцарь',
    side: 'cyber_aliens',
    type: 'creature',
    rank: 7,
    initiative: 58,
    upgradeInitiatives: [58, 60, 62, 64],
    armor: 1,
    description: 'Элитный кибер-экзобоец в силовой броне. Уничтожает цель до 7 ранга.',
    effects: [
      {
        action: 'destroy',
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 7,
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Плазменный клинок поражает цель до 7 ранга.',
      },
    ],
    icon: 'shield',
    image: orbitalKnightImg,
  },
  {
    id: 'shuttle_dreadnought',
    name: 'Шаттл-дредноут',
    side: 'cyber_aliens',
    type: 'creature',
    rank: 9,
    initiative: 49,
    upgradeInitiatives: [49, 51, 53, 55],
    armor: 1,
    description: 'Флагманский штурмовой корабль Роя. Уничтожает сильнейшего врага до 9 ранга.',
    effects: [
      {
        action: 'destroy',
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 9,
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Главный калибр поражает цель до 9 ранга.',
      },
    ],
    icon: 'shield',
    image: shuttleDreadnoughtImg,
  },
  {
    id: 'cyber_commander',
    name: 'Кибер-командор',
    side: 'cyber_aliens',
    type: 'creature',
    rank: 6,
    initiative: 82,
    upgradeInitiatives: [82, 84, 86, 88],
    dodge: 25,
    description: 'Координатор флота: отключает 1 неходившую карту врага и даёт союзникам защиту от магии.',
    effects: [
      {
        action: 'disable',
        target: {
          side: 'enemy',
          onlyUnacted: true,
          limit: 1,
          priority: 'highest_initiative',
        },
        description: 'Взламывает и отключает быструю карту врага.',
      },
      {
        action: 'protect',
        target: { side: 'ally', types: ['creature'] },
        protectAgainst: ['magic'],
        description: 'Ставит энергетический барьер от заклинаний.',
      },
    ],
    icon: 'cpu',
    image: cyberCommanderImg,
  },
  {
    id: 'mechanical_scarab',
    name: 'Механический скарабей',
    side: 'cyber_aliens',
    type: 'creature',
    rank: 3,
    initiative: 86,
    upgradeInitiatives: [86, 88, 90, 92],
    dodge: 30,
    description: 'Быстрый разведчик-подрывник: снимает броню с вражеского юнита или бьёт цель до 3 ранга.',
    effects: [
      {
        action: 'strip_armor',
        target: {
          side: 'enemy',
          types: ['creature'],
          hasCurrentArmor: true,
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Разрезает бронеплиты цели.',
      },
      {
        action: 'destroy',
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 3,
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Уничтожает лёгкую цель до 3 ранга.',
      },
    ],
    icon: 'bug',
    image: mechanicalScarabImg,
  },
  {
    id: 'steel_arachnid',
    name: 'Стальной арахнид',
    side: 'cyber_aliens',
    type: 'creature',
    rank: 5,
    initiative: 70,
    upgradeInitiatives: [70, 72, 74, 76],
    armor: 1,
    description: 'Бронированный шагоход. Уничтожает вражеское существо до 5 ранга.',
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
        description: 'Орудия шагохода бьют цель до 5 ранга.',
      },
    ],
    icon: 'shield',
    image: steelArachnidImg,
  },
  {
    id: 'heavy_automaton',
    name: 'Тяжёлый автомато́н',
    side: 'cyber_aliens',
    type: 'creature',
    rank: 8,
    initiative: 53,
    upgradeInitiatives: [53, 55, 57, 59],
    armor: 1,
    description: 'Штурмовой титан с тяжёлой бронёй. Уничтожает цель до 8 ранга.',
    effects: [
      {
        action: 'destroy',
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 8,
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Сокрушает существо до 8 ранга.',
      },
    ],
    icon: 'shield',
    image: heavyAutomatonImg,
  },
  {
    id: 'siege_drone',
    name: 'Осадный дрон',
    side: 'cyber_aliens',
    type: 'creature',
    rank: 6,
    initiative: 67,
    upgradeInitiatives: [67, 69, 71, 73],
    dodge: 25,
    description: 'Плазменная пушка пробивает броню и уничтожает цель до 6 ранга.',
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
        ignoreArmor: true,
        description: 'Игнорирует броню при атаке.',
      },
    ],
    icon: 'cpu',
    image: siegeDroneImg,
  },
  {
    id: 'synthetic_infiltrator',
    name: 'Синтетический инфильтратор',
    side: 'cyber_aliens',
    type: 'creature',
    rank: 4,
    initiative: 93,
    upgradeInitiatives: [93, 95, 97, 99],
    dodge: 35,
    description: 'Сверхбыстрый диверсант: отменяет способность самого быстрого неходившего существа врага.',
    effects: [
      {
        action: 'cancel_ability',
        target: {
          side: 'enemy',
          types: ['creature'],
          onlyUnacted: true,
          limit: 1,
          priority: 'highest_initiative',
        },
        description: 'Блокирует способность ключевой цели врага.',
      },
    ],
    icon: 'crosshair',
    image: syntheticInfiltratorImg,
  },
  {
    id: 'plasma_turret',
    name: 'Плазменная турель',
    side: 'cyber_aliens',
    type: 'creature',
    rank: 5,
    initiative: 73,
    upgradeInitiatives: [73, 75, 77, 79],
    armor: 1,
    description: 'Автономная зенитная установка. Поражает цель до 5 ранга, игнорируя уворот.',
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
        ignoreDodge: true,
        description: 'Наведение игнорирует уворот цели.',
      },
    ],
    icon: 'crosshair',
    image: plasmaTurretImg,
  },
  {
    id: 'recovery_core',
    name: 'Ядро восстановления',
    side: 'cyber_aliens',
    type: 'creature',
    rank: 5,
    initiative: 44,
    upgradeInitiatives: [44, 46, 48, 50],
    description: 'Возвращает уничтоженного союзника до 6 ранга из сброса в руку, снимая усталость.',
    effects: [
      {
        action: 'revive',
        reviveFilter: { side: 'ally', types: ['creature'], maxRank: 6 },
        description: 'Восстанавливает союзную карту из сброса в руку.',
      },
    ],
    icon: 'refresh-cw',
    image: recoveryCoreImg,
  },
  {
    id: 'scanner_hunter',
    name: 'Охотник-сканер',
    side: 'cyber_aliens',
    type: 'creature',
    rank: 4,
    initiative: 77,
    upgradeInitiatives: [77, 79, 81, 83],
    dodge: 25,
    description: 'Раскрывает 2-ю карту врага и уничтожает вражеское существо с рангом до 4.',
    effects: [
      {
        action: 'reveal',
        description: 'Сканирует скрытую карту противника.',
      },
      {
        action: 'destroy',
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 4,
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Поражает лёгкую цель.',
      },
    ],
    icon: 'eye',
    image: scannerHunterImg,
  },
  {
    id: 'neuro_jammer',
    name: 'Нейро-глушитель',
    side: 'cyber_aliens',
    type: 'magic',
    rank: 5,
    initiative: 90,
    upgradeInitiatives: [90, 92, 94, 96],
    isSingleUse: true,
    description: 'Одноразовое заклинание. Отключает до 2 неходивших вражеских существ.',
    effects: [
      {
        action: 'disable',
        target: {
          side: 'enemy',
          types: ['creature'],
          onlyUnacted: true,
          limit: 2,
          priority: 'highest_initiative',
        },
        description: 'Блокирует нейросигналы двух врагов.',
      },
    ],
    icon: 'zap-off',
    image: neuroJammerImg,
  },
  {
    id: 'phase_scout',
    name: 'Фазовый разведчик',
    side: 'cyber_aliens',
    type: 'creature',
    rank: 4,
    initiative: 84,
    upgradeInitiatives: [84, 86, 88, 90],
    dodge: 45,
    description: 'Обладает 45% уворота. Снижает инициативу вражеских существ на 15.',
    effects: [
      {
        action: 'reduce_initiative',
        amount: 15,
        target: { side: 'enemy', types: ['creature'], onlyUnacted: true },
        description: 'Сбивает темп вражеских подразделений.',
      },
    ],
    icon: 'wind',
    image: phaseScoutImg,
  },
  {
    id: 'drop_beacon',
    name: 'Десантный маяк',
    side: 'cyber_aliens',
    type: 'magic',
    rank: 5,
    initiative: 75,
    upgradeInitiatives: [75, 77, 79, 81],
    isSingleUse: true,
    description: 'Одноразовое заклинание. Телепортирует на поле скрытый отряд (Боевые дроны, Дрон-сапёр или Стелс-зонд).',
    effects: [
      {
        action: 'summon',
        summonCardIds: ['combat_drones', 'sapper_drone', 'stealth_probe'],
        description: 'Вызывает десантный модуль Роя.',
      },
    ],
    icon: 'radio',
    image: dropBeaconImg,
  },
  {
    id: 'magnetic_anomaly',
    name: 'Магнитная аномалия',
    side: 'cyber_aliens',
    type: 'magic',
    rank: 6,
    initiative: 80,
    upgradeInitiatives: [80, 82, 84, 86],
    isSingleUse: true,
    description: 'Одноразовое заклинание. Снимает броню со всех врагов и снижает их ранг на 1.',
    effects: [
      {
        action: 'strip_armor',
        target: { side: 'enemy', types: ['creature'], hasCurrentArmor: true },
        description: 'Размагничивает броню противника.',
      },
      {
        action: 'reduce_rank',
        amount: 1,
        target: { side: 'enemy', types: ['creature'] },
        description: 'Подавляет силовые контуры врагов.',
      },
    ],
    icon: 'magnet',
    image: magneticAnomalyImg,
  },
  {
    id: 'orbital_laser',
    name: 'Орбитальный лазер',
    side: 'cyber_aliens',
    type: 'magic',
    rank: 8,
    initiative: 71,
    upgradeInitiatives: [71, 73, 75, 77],
    isSingleUse: true,
    description: 'Одноразовое заклинание. Испепеляет вражеское существо до 8 ранга, пробивая броню и уворот.',
    effects: [
      {
        action: 'destroy',
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 8,
          limit: 1,
          priority: 'highest_rank',
        },
        ignoreArmor: true,
        ignoreDodge: true,
        description: 'Удар с орбиты не оставляет шанса на уклонение.',
      },
    ],
    icon: 'zap',
    image: orbitalLaserImg,
  },
  {
    id: 'gravity_pulse',
    name: 'Гравитационный импульс',
    side: 'cyber_aliens',
    type: 'magic',
    rank: 6,
    initiative: 79,
    upgradeInitiatives: [79, 81, 83, 85],
    isSingleUse: true,
    description: 'Одноразовое заклинание. Уничтожает до 2 вражеских существ с рангом до 4.',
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
        description: 'Схлопывает до двух лёгких целей.',
      },
    ],
    icon: 'disc',
    image: gravityPulseImg,
  },
  {
    id: 'emp_storm',
    name: 'ЭМИ-шторм',
    side: 'cyber_aliens',
    type: 'virus',
    rank: 6,
    initiative: 88,
    upgradeInitiatives: [88, 90, 92, 94],
    isSingleUse: true,
    description: 'Одноразовый кибер-вирус (не блокируется защитой от магии). Снижает ранг врагов на 2 и срывает броню.',
    effects: [
      {
        action: 'strip_armor',
        target: { side: 'enemy', types: ['creature'], hasCurrentArmor: true },
        description: 'Выводит из строя системы брони.',
      },
      {
        action: 'reduce_rank',
        amount: 2,
        target: { side: 'enemy', types: ['creature'] },
        description: 'Ослабляет боеспособность вражеского отряда.',
      },
    ],
    icon: 'zap',
    image: empStormImg,
  },
  {
    id: 'spatial_shift',
    name: 'Пространственный сдвиг',
    side: 'cyber_aliens',
    type: 'magic',
    rank: 5,
    initiative: 74,
    upgradeInitiatives: [74, 76, 78, 80],
    isSingleUse: true,
    description: 'Одноразовое заклинание. Мгновенно выставляет существо из руки в этот слот боя.',
    effects: [
      {
        action: 'replace',
        allowSelfReplace: true,
        replaceFilter: { types: ['creature'] },
        description: 'Телепортирует союзное существо из руки на поле.',
      },
    ],
    icon: 'sparkles',
    image: spatialShiftImg,
  },
  {
    id: 'quantum_constructor',
    name: 'Квантовый конструктор',
    side: 'cyber_aliens',
    type: 'creature',
    rank: 5,
    initiative: 69,
    upgradeInitiatives: [69, 71, 73, 75],
    description: 'Вызывает скрытый модуль Роя (Боевые дроны, Дрон-сапёр или Стелс-зонд) и возвращается в руку.',
    effects: [
      {
        action: 'summon',
        summonCardIds: ['combat_drones', 'sapper_drone', 'stealth_probe'],
        returnSelfToHand: true,
        description: 'Материализует боевого дрона и возвращается в руку.',
      },
    ],
    icon: 'cpu',
    image: quantumConstructorImg,
  },
  {
    id: 'cascade_breach',
    name: 'Каскадный пробой',
    side: 'cyber_aliens',
    type: 'virus',
    rank: 7,
    initiative: 65,
    upgradeInitiatives: [65, 67, 69, 71],
    isSingleUse: true,
    description: 'Одноразовый вирус (не блокируется защитой от магии). Уничтожает цель до 6 ранга, игнорируя броню и уворот.',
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
        ignoreArmor: true,
        ignoreDodge: true,
        description: 'Взлом обходит все контуры обороны.',
      },
    ],
    icon: 'biohazard',
    image: cascadeBreachImg,
  },
  {
    id: 'giant_hunter',
    name: 'Охотник на гигантов',
    side: 'cyber_aliens',
    type: 'creature',
    rank: 7,
    initiative: 61,
    upgradeInitiatives: [61, 63, 65, 67],
    description: 'Специализируется на тяжёлых целях: уничтожает вражеское существо с рангом от 6 до 9 (игнорирует броню).',
    effects: [
      {
        action: 'destroy',
        target: {
          side: 'enemy',
          types: ['creature'],
          minRank: 6,
          maxRank: 9,
          limit: 1,
          priority: 'highest_rank',
        },
        ignoreArmor: true,
        description: 'Бронебойный выстрел по крупной цели.',
      },
    ],
    icon: 'crosshair',
    image: giantHunterImg,
  },
  // Скрытые карты Кибер-Пришельцев
  {
    id: 'combat_drones',
    name: 'Боевые дроны',
    side: 'cyber_aliens',
    type: 'creature',
    rank: 6,
    initiative: 72,
    dodge: 30,
    isHiddenSpell: true,
    hiddenSummonNote: 'Вызывается через «Квантовый конструктор» или «Десантный маяк»',
    description: 'Скрытый отряд. Рой ударных дронов, уничтожающий врага до 6 ранга.',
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
        description: 'Уничтожает вражеское существо до 6 ранга.',
      },
    ],
    icon: 'cpu',
    image: combatDronesImg,
  },
  {
    id: 'sapper_drone',
    name: 'Дрон-сапёр',
    side: 'cyber_aliens',
    type: 'creature',
    rank: 5,
    initiative: 78,
    isHiddenSpell: true,
    hiddenSummonNote: 'Вызывается через «Квантовый конструктор» или «Десантный маяк»',
    description: 'Скрытый юнит. Снимает броню и уничтожает цель до 5 ранга.',
    effects: [
      {
        action: 'strip_armor',
        target: {
          side: 'enemy',
          types: ['creature'],
          hasCurrentArmor: true,
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Уничтожает броню цели.',
      },
      {
        action: 'destroy',
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 5,
          limit: 1,
          priority: 'highest_rank',
        },
        ignoreArmor: true,
        description: 'Подрывает цель до 5 ранга.',
      },
    ],
    icon: 'flame',
    image: sapperDroneImg,
  },
  {
    id: 'stealth_probe',
    name: 'Стелс-зонд',
    side: 'cyber_aliens',
    type: 'creature',
    rank: 4,
    initiative: 91,
    dodge: 50,
    isHiddenSpell: true,
    hiddenSummonNote: 'Вызывается через «Квантовый конструктор» или «Десантный маяк»',
    description: 'Скрытый разведчик с 50% уворота. Отключает неходившую вражескую карту.',
    effects: [
      {
        action: 'disable',
        target: {
          side: 'enemy',
          onlyUnacted: true,
          limit: 1,
          priority: 'highest_initiative',
        },
        description: 'Отключает самую быструю карту противника.',
      },
    ],
    icon: 'eye-off',
    image: stealthProbeImg,
  },
];

const CARD_BY_ID = new Map<string, CardDefinition>(ALL_CARDS.map((c) => [c.id, c]));

export function getCardById(id: string): CardDefinition | undefined {
  return CARD_BY_ID.get(id);
}

export function getAllCardsBySide(side: CardSide): CardDefinition[] {
  return ALL_CARDS.filter((c) => c.side === side);
}

export function getCardsBySide(side: CardSide): CardDefinition[] {
  return ALL_CARDS.filter((c) => c.side === side && !c.isHiddenSpell);
}

export function getCardUpgradeSourceId(cardId: string): string {
  return cardId;
}

export function getCardInitiativeForTier(card: CardDefinition, tier: number): number {
  const upgrades: readonly number[] | undefined = card.upgradeInitiatives;
  if (!upgrades || upgrades.length === 0) {
    return card.initiative + Math.max(0, tier) * 3;
  }
  const idx = Math.max(0, Math.min(upgrades.length - 1, tier));
  return upgrades[idx] ?? card.initiative;
}

export function withCardInitiativeTier(card: CardDefinition, tier: number): CardDefinition {
  const nextInit = getCardInitiativeForTier(card, tier);
  if (nextInit === card.initiative) return card;
  return {
    ...card,
    initiative: nextInit,
  };
}
