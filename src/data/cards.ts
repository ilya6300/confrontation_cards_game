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
import jammerImg from '../assets/images/electro_trap_cutout.png';
import progressiveScienceImg from '../assets/cards/Resistance/progressive_science.png';
import seerImg from '../assets/cards/Resistance/seer.png';
import heliAviationImg from '../assets/images/heli_aviation_cutout.png';
import flashbangImg from '../assets/images/flashbang_cutout.png';
import prayerImg from '../assets/cards/Resistance/prayer.png';
import tankImg from '../assets/images/tank_unit_cutout.png';
import pickupTruckImg from '../assets/images/pickup_machine_gun_cutout.png';
import engineerImg from '../assets/cards/Resistance/engineer.png';
import jetAviationImg from '../assets/images/jet_aviation_cutout.png';
import callReservesImg from '../assets/cards/Resistance/call_reserves.png';
import battleChurchImg from '../assets/cards/Resistance/battle_church.png';
import coldCalculationImg from '../assets/cards/Resistance/cold_calculation.png';
import exoSquadImg from '../assets/images/exo_squad_cutout.png';
import warRobotsImg from '../assets/cards/Resistance/war_robots.png';
import artilleryImg from '../assets/cards/Resistance/artillery.png';
import reservesImg from '../assets/cards/Resistance/reserves.png';

// Dark Side card assets
import parasiteImg from '../assets/cards/Dark_Side/parasite.png';
import rabidDogsImg from '../assets/cards/Dark_Side/rabid_dogs.png';
import darkVeilImg from '../assets/images/dark_veil_cutout.png';
import witchImg from '../assets/images/witch_dark_cutout.png';
import greatTerrorImg from '../assets/images/great_terror_cutout.png';
import energyStormImg from '../assets/images/energy_storm_cutout.png';
import terribleDiseaseImg from '../assets/images/terrible_disease_cutout.png';
import darkSapperImg from '../assets/cards/Dark_Side/dark_sapper.png';
import conjurerImg from '../assets/cards/Dark_Side/conjurer.png';
import necromancerImg from '../assets/cards/Dark_Side/necromancer.png';
import naturalDisasterImg from '../assets/cards/Dark_Side/natural_disaster.png';
import ballLightningImg from '../assets/cards/Dark_Side/ball_lightning.png';
import zombieImg from '../assets/cards/Dark_Side/zombie.png';
import stoneGolemImg from '../assets/images/stone_golem_cutout.png';
import gargoyleImg from '../assets/cards/Dark_Side/gargoyle.png';
import abnormalLightningImg from '../assets/cards/Dark_Side/abnormal_lightning.png';
import oldWizardImg from '../assets/cards/Dark_Side/old_wizard.png';
import hypnosisImg from '../assets/images/hypnosis_cutout.png';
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

export const CARD_UPGRADE_INITIATIVES: Record<string, [number, number, number, number]> = {
  // Resistance (25)
  sniper: [296, 302, 307, 312],
  pickup_truck: [283, 288, 293, 298],
  progressive_science: [255, 260, 265, 270],
  engineer: [211, 218, 223, 228],
  jet_aviation: [200, 210, 215, 220],
  scientist: [196, 203, 209, 214],
  drone_squad: [195, 202, 208, 213],
  priest: [177, 184, 193, 199],
  cold_calculation: [178, 187, 194, 200],
  flashbang: [174, 178, 182, 187],
  exo_squad: [164, 168, 175, 180],
  jammer: [150, 153, 156, 159],
  evacuation: [142, 147, 152, 156],
  heli_aviation: [137, 142, 150, 153],
  prayer: [118, 121, 126, 131],
  battle_church: [117, 120, 123, 128],
  tank: [116, 125, 127, 136],
  artillery: [115, 123, 128, 137],
  seer: [114, 118, 124, 129],
  army: [97, 109, 114, 119],
  policeman: [83, 86, 91, 94],
  medic: [79, 81, 85, 92],
  war_robots: [78, 83, 86, 91],
  call_reserves: [42, 50, 55, 60],
  reserves: [26, 33, 39, 44],

  // Dark Side (25)
  parasite: [306, 311, 316, 321],
  gargoyle: [291, 295, 300, 305],
  rabid_dogs: [289, 294, 299, 304],
  dark_veil: [249, 254, 259, 264],
  witch: [209, 219, 224, 229],
  abnormal_lightning: [207, 217, 222, 227],
  hypnosis: [206, 216, 221, 226],
  great_terror: [175, 182, 192, 197],
  astral_hunter: [168, 174, 179, 184],
  energy_storm: [162, 171, 176, 181],
  vampire: [158, 161, 171, 177],
  terrible_disease: [147, 149, 151, 154],
  dark_sapper: [136, 139, 141, 143],
  ghost: [119, 124, 129, 134],
  conjurer: [110, 117, 125, 131],
  demon: [110, 114, 119, 124],
  old_wizard: [109, 113, 118, 123],
  necromancer: [91, 93, 95, 97],
  imp: [76, 79, 84, 87],
  natural_disaster: [48, 55, 60, 67],
  evil_spirit: [44, 51, 56, 61],
  plague: [28, 37, 46, 51],
  ball_lightning: [29, 39, 47, 52],
  zombie: [23, 28, 33, 37],
  stone_golem: [16, 21, 25, 30],

  // Cyber-Aliens (25)
  neuro_jammer: [308, 313, 318, 323],
  emp_storm: [193, 200, 207, 212],
  orbital_laser: [194, 199, 206, 211],
  magnetic_anomaly: [181, 191, 195, 202],
  cyber_commander: [182, 192, 197, 203],
  phase_scout: [176, 183, 191, 196],
  gravity_pulse: [149, 154, 159, 164],
  scanner_hunter: [146, 151, 158, 162],
  siege_drone: [141, 146, 153, 161],
  synthetic_infiltrator: [139, 143, 146, 152],
  spatial_shift: [127, 134, 136, 141],
  giant_hunter: [113, 116, 121, 126],
  quantum_constructor: [112, 115, 120, 125],
  cascade_breach: [109, 112, 117, 127],
  orbital_knight: [93, 95, 97, 109],
  plasma_turret: [84, 87, 92, 96],
  sapper_drone: [70, 72, 76, 81],
  stealth_probe: [67, 69, 71, 73],
  shuttle_dreadnought: [49, 54, 59, 64],
  mechanical_scarab: [46, 52, 57, 62],
  recovery_core: [47, 57, 62, 66],
  drop_beacon: [43, 53, 58, 63],
  heavy_automaton: [39, 49, 54, 59],
  combat_drones: [27, 36, 43, 48],
  steel_arachnid: [24, 29, 36, 42],
};

export const ALL_CARDS: CardDefinition[] = [
  // =========================================================================
  // СОПРОТИВЛЕНИЕ (Resistance) — 23 карты в колоде + 2 скрытые карты
  // =========================================================================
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
    initiative: 107,
    description: 'Уничтожает до 2 врагов (с уворотом или с рангом ≤ 5) по наивысшему рангу, игнорируя уворот. Блокирует Демона.',
    icon: 'church',
    image: battleChurchImg,
    effects: [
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
    initiative: 106,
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
    name: 'Инквизитор',
    side: 'resistance',
    type: 'creature',
    rank: 2,
    initiative: 170,
    description: 'Уничтожает 1 существо противника (с уворотом или с рангом 3 и ниже), игнорируя уворот.',
    icon: 'priest',
    image: priestImg,
    effects: [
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
            maxRank: 3,
          },
        ],
        target: {
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Уничтожает 1 существо противника (с уворотом или с рангом ≤ 3) по наивысшему рангу, игнорируя уворот',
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
    description: 'Уничтожает одно существо противника с рангом 6 и ниже.',
    icon: 'sniper',
    image: sniperImg,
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
    id: 'exo_squad',
    name: 'Экзо-отряд',
    side: 'resistance',
    type: 'creature',
    rank: 4,
    initiative: 160, // Быстрее Вампира (155) и Призрака (111)
    dodge: 75,
    description: 'Уворот 75%. Уничтожает 1 существо противника с рангом 6 и ниже.',
    icon: 'exo_squad',
    image: exoSquadImg,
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
    initiative: 105,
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
    description: 'Уничтожает 1 существо противника с рангом 5 и ниже, игнорируя броню. Одноразовая.',
    icon: 'drone_squad',
    image: droneSquadImg,
    isSingleUse: true,
    effects: [
      {
        action: 'destroy',
        ignoreArmor: true,
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 5,
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Уничтожает 1 существо противника с рангом ≤ 5, игнорируя броню',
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
    initiative: 32,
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
    description: 'Реанимирует случайное своё существо, уничтоженное в текущем бою.',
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
    initiative: 108,
    description: 'Уничтожает всех существ противника с уворотом, игнорируя уворот и броню. Одноразовая.',
    icon: 'prayer',
    image: prayerImg,
    isSingleUse: true,
    effects: [
      {
        action: 'destroy',
        ignoreDodge: true,
        ignoreArmor: true,
        target: {
          side: 'enemy',
          types: ['creature'],
          hasDodge: true,
        },
        description: 'Уничтожает всех существ противника с уворотом, игнорируя уворот и броню',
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

  // =========================================================================
  // ТЁМНАЯ СТОРОНА (Dark Side) — 23 карты в колоде + 2 скрытые карты
  // =========================================================================
  {
    id: 'abnormal_lightning',
    name: 'Аномальные молнии',
    side: 'dark_side',
    type: 'magic',
    rank: 2,
    initiative: 201,
    description: 'Уничтожает всех существ противника с бронёй, игнорируя броню и уворот. Одноразово.',
    icon: 'lightning',
    image: abnormalLightningImg,
    isSingleUse: true,
    effects: [
      {
        action: 'destroy',
        ignoreArmor: true,
        ignoreDodge: true,
        target: {
          side: 'enemy',
          types: ['creature'],
          hasArmor: true,
        },
        description: 'Уничтожает всех бронированных существ противника, игнорируя броню и уворот',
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
    rank: 2,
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
    description: 'Уворот 85%. Уничтожает до 2 существ противника с рангом 5 и ниже, кроме Инквизитора и Боевой церкви.',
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
        description: 'Уничтожает до 2 существ противника с рангом ≤ 5 (по наивысшему рангу, кроме Инквизитора и Боевой церкви)',
      },
    ],
  },
  {
    id: 'astral_hunter',
    name: 'Астральный охотник',
    side: 'dark_side',
    type: 'creature',
    rank: 5,
    initiative: 163, // Чуть выше, чем у Экзо-отряда (160)
    description: 'Уничтожает 1 существо противника (с уворотом любого ранга или с рангом 4 и ниже), игнорируя уворот.',
    icon: 'astral_hunter',
    image: astralHunterImg,
    effects: [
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
            maxRank: 4,
          },
        ],
        target: {
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Уничтожает 1 существо противника (с уворотом любого ранга или с рангом ≤ 4) по наивысшему рангу, игнорируя уворот',
      },
    ],
  },
  {
    id: 'old_wizard',
    name: 'Старый колдун',
    side: 'dark_side',
    type: 'creature',
    rank: 4,
    initiative: 99,
    description: 'Снимает с врагов всю защиту от магии (включая науку), затем меняет себя на заклинание из руки.',
    icon: 'wizard',
    image: oldWizardImg,
    effects: [
      {
        action: 'remove_protection',
        removeProtectionTypes: ['magic'],
        target: {
          side: 'enemy',
        },
        description: 'Снимает любую защиту от заклинаний со всех карт противника',
      },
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
    description: 'Поражает одно существо противника, игнорируя броню и уворот. Одноразово.',
    icon: 'disaster',
    image: naturalDisasterImg,
    isSingleUse: true,
    effects: [
      {
        action: 'destroy',
        ignoreArmor: true,
        ignoreDodge: true,
        target: {
          side: 'enemy',
          types: ['creature'],
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Уничтожает 1 существо противника (по наивысшему рангу), игнорируя броню и уворот',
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
        ignoreDodge: true,
        removeProtectionFromCardIds: ['engineer', 'scientist'],
        target: {
          side: 'enemy',
        },
        description: 'Отменяет защиту от заклинаний, наложенную Инженером и Учёным',
      },
      {
        action: 'reduce_rank',
        ignoreDodge: true,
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
    description: 'Уничтожает всех существ противника, игнорируя уворот. Одноразово.',
    icon: 'plague',
    image: plagueImg,
    isSingleUse: true,
    effects: [
      {
        action: 'destroy',
        ignoreDodge: true,
        target: {
          side: 'enemy',
          types: ['creature'],
        },
        description: 'Уничтожает всех существ противника, игнорируя уворот',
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
    initiative: 101,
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
    description: 'Уничтожает 1 существо с бронёй (приоритет, игнорируя броню) или существо с рангом ≤ 3.',
    icon: 'dark_sapper',
    image: darkSapperImg,
    effects: [
      {
        action: 'destroy',
        ignoreArmor: true,
        combinedTargets: [
          {
            side: 'enemy',
            types: ['creature'],
            hasArmor: true,
          },
          {
            side: 'enemy',
            types: ['creature'],
            maxRank: 3,
          },
        ],
        target: {
          limit: 1,
          priority: 'armor_first',
        },
        description: 'Уничтожает 1 существо противника с бронёй (приоритет, игнорируя броню) или существо с рангом ≤ 3',
      },
    ],
  },
  {
    id: 'ball_lightning',
    name: 'Шаровая молния',
    side: 'dark_side',
    type: 'magic',
    rank: 0,
    initiative: 19,
    description: 'Уничтожает 1 существо противника с бронёй любого ранга, игнорируя броню и уворот. Одноразовая.',
    icon: 'ball_lightning',
    image: ballLightningImg,
    isSingleUse: true,
    effects: [
      {
        action: 'destroy',
        ignoreArmor: true,
        ignoreDodge: true,
        target: {
          side: 'enemy',
          types: ['creature'],
          hasArmor: true,
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Уничтожает 1 бронированное существо противника любого ранга, игнорируя броню и уворот',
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
    initiative: 204,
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
    name: 'Разряд Бездны',
    side: 'dark_side',
    type: 'magic',
    rank: 2,
    initiative: 157,
    description: 'Уничтожает 1 карту противника (включая броню и неходившие заклинания), игнорируя уворот. Одноразово.',
    icon: 'energy_storm',
    image: energyStormImg,
    isSingleUse: true,
    effects: [
      {
        action: 'destroy',
        ignoreArmor: true,
        ignoreDodge: true,
        combinedTargets: [
          {
            side: 'enemy',
            types: ['creature'],
          },
          {
            side: 'enemy',
            types: ['magic', 'virus'],
            onlyUnacted: true,
          },
        ],
        target: {
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Уничтожает 1 карту противника (существо с броней/без или неходившее заклинание), игнорируя броню и уворот',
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
        ignoreDodge: true,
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
    initiative: 166, // Выше, чем у Вампира (155) и Светошумовой гранаты (165)
    description: 'Снижает инициативу всех существ противника на 30 до конца боя. Одноразово.',
    icon: 'great_terror',
    image: greatTerrorImg,
    isSingleUse: true,
    effects: [
      {
        action: 'reduce_initiative',
        ignoreDodge: true,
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
    description: 'Уничтожает до 2 существ противника с рангом 3 и ниже (по наивысшему рангу). Скрыт; призывается Заклинателем и при выживании возвращается в руку.',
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

  // =========================================================================
  // КИБЕРПРИШЕЛЬЦЫ (Cyber-Aliens) — 22 карты в пуле + 3 скрытые карты
  // =========================================================================
  {
    id: 'orbital_knight',
    name: 'Орбитальный Рыцарь',
    side: 'cyber_aliens',
    type: 'creature',
    rank: 5,
    initiative: 89,
    armor: 2,
    description: 'Броня 2. Уничтожает 1 существо противника (по наивысшему рангу).',
    icon: 'orbital_knight',
    image: orbitalKnightImg,
    effects: [
      {
        action: 'destroy',
        target: {
          side: 'enemy',
          types: ['creature'],
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Уничтожает 1 существо противника (по наивысшему рангу)',
      },
    ],
  },
  {
    id: 'shuttle_dreadnought',
    name: 'Шаттл-Дредноут',
    side: 'cyber_aliens',
    type: 'creature',
    rank: 6,
    initiative: 45,
    armor: 1,
    description: 'Броня 1. Уничтожает до 2 существ противника с рангом 5 и ниже (по наивысшему рангу).',
    icon: 'shuttle_dreadnought',
    image: shuttleDreadnoughtImg,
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
    id: 'cyber_commander',
    name: 'Кибер-Командор',
    side: 'cyber_aliens',
    type: 'creature',
    rank: 6,
    initiative: 172,
    description: 'Уничтожает 1 существо противника с рангом 6 и ниже, игнорируя броню.',
    icon: 'cyber_commander',
    image: cyberCommanderImg,
    effects: [
      {
        action: 'destroy',
        ignoreArmor: true,
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 6,
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Уничтожает 1 существо противника с рангом ≤ 6, игнорируя броню',
      },
    ],
  },
  {
    id: 'mechanical_scarab',
    name: 'Механический Скарабей',
    side: 'cyber_aliens',
    type: 'creature',
    rank: 2,
    initiative: 41,
    armor: 1,
    description: 'Броня 1. Уничтожает 1 существо противника с рангом 3 и ниже.',
    icon: 'mechanical_scarab',
    image: mechanicalScarabImg,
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
        description: 'Уничтожает 1 существо противника с рангом ≤ 3',
      },
    ],
  },
  {
    id: 'steel_arachnid',
    name: 'Стальной Арахнид',
    side: 'cyber_aliens',
    type: 'creature',
    rank: 3,
    initiative: 17,
    description: 'Уничтожает 1 существо противника с рангом 4 и ниже.',
    icon: 'steel_arachnid',
    image: steelArachnidImg,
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
    id: 'heavy_automaton',
    name: 'Тяжёлый Автоматон',
    side: 'cyber_aliens',
    type: 'creature',
    rank: 4,
    initiative: 31,
    armor: 1,
    description: 'Броня 1. Уничтожает 1 существо противника с рангом 5 и ниже.',
    icon: 'heavy_automaton',
    image: heavyAutomatonImg,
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
    id: 'siege_drone',
    name: 'Осадный Дрон',
    side: 'cyber_aliens',
    type: 'magic',
    rank: 0,
    initiative: 132,
    isSingleUse: true,
    description: 'Одноразовое заклинание. Уничтожает 1 существо противника любого ранга, игнорируя броню.',
    icon: 'siege_drone',
    image: siegeDroneImg,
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
        description: 'Уничтожает 1 существо противника любого ранга, игнорируя броню',
      },
    ],
  },
  {
    id: 'synthetic_infiltrator',
    name: 'Синтетик-Инфильтратор',
    side: 'cyber_aliens',
    type: 'creature',
    rank: 3,
    initiative: 130,
    description: 'Отключает 1 неходившее заклинание или вирус противника.',
    icon: 'synthetic_infiltrator',
    image: syntheticInfiltratorImg,
    effects: [
      {
        action: 'disable',
        target: {
          side: 'enemy',
          types: ['magic', 'virus'],
          onlyUnacted: true,
          limit: 1,
          priority: 'highest_initiative',
        },
        description: 'Отключает 1 неходившее заклинание или вирус противника',
      },
    ],
  },
  {
    id: 'plasma_turret',
    name: 'Плазменный Турельщик',
    side: 'cyber_aliens',
    type: 'creature',
    rank: 5,
    initiative: 82,
    description: 'Уничтожает 1 существо противника с рангом 8 и ниже.',
    icon: 'plasma_turret',
    image: plasmaTurretImg,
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
        description: 'Уничтожает 1 существо противника с рангом ≤ 8',
      },
    ],
  },
  {
    id: 'recovery_core',
    name: 'Ядро Восстановления',
    side: 'cyber_aliens',
    type: 'creature',
    rank: 2,
    initiative: 38,
    armor: 1,
    description: 'Броня 1. Восстанавливает исходный ранг, инициативу и уворот всем союзным существам и снимает усталость.',
    icon: 'recovery_core',
    image: recoveryCoreImg,
    effects: [
      {
        action: 'restore_stats',
        target: {
          side: 'ally',
          types: ['creature'],
        },
        description: 'Снимает усталость и восстанавливает исходные характеристики союзных существ',
      },
    ],
  },
  {
    id: 'scanner_hunter',
    name: 'Охотник-Сканер',
    side: 'cyber_aliens',
    type: 'creature',
    rank: 5,
    initiative: 140,
    description: 'Уничтожает 1 существо противника с рангом 5 и ниже, игнорируя уворот.',
    icon: 'scanner_hunter',
    image: scannerHunterImg,
    effects: [
      {
        action: 'destroy',
        ignoreDodge: true,
        target: {
          side: 'enemy',
          types: ['creature'],
          maxRank: 5,
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Уничтожает 1 существо противника с рангом ≤ 5, игнорируя уворот',
      },
    ],
  },
  {
    id: 'neuro_jammer',
    name: 'Нейро-Глушитель',
    side: 'cyber_aliens',
    type: 'creature',
    rank: 1,
    initiative: 303,
    description: 'Отменяет способность 1 самого инициативного существа противника.',
    icon: 'neuro_jammer',
    image: neuroJammerImg,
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
        description: 'Отменяет способность самого инициативного существа противника',
      },
    ],
  },
  {
    id: 'phase_scout',
    name: 'Фазовый Разведчик',
    side: 'cyber_aliens',
    type: 'creature',
    rank: 4,
    initiative: 167,
    dodge: 80,
    description: 'Уворот 80%. Уничтожает 1 существо противника с рангом 4 и ниже.',
    icon: 'phase_scout',
    image: phaseScoutImg,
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
    id: 'drop_beacon',
    name: 'Маяк Десанта',
    side: 'cyber_aliens',
    type: 'magic',
    rank: 0,
    initiative: 35,
    isSingleUse: true,
    description: 'Одноразовое заклинание. Призывает на поле скрытую карту «Боевые дроны».',
    icon: 'drop_beacon',
    image: dropBeaconImg,
    effects: [
      {
        action: 'summon',
        summonCardIds: ['combat_drones'],
        description: 'Призывает на поле отряд «Боевые дроны»',
      },
    ],
  },
  {
    id: 'magnetic_anomaly',
    name: 'Магнитная аномалия',
    side: 'cyber_aliens',
    type: 'magic',
    rank: 1,
    initiative: 173,
    isSingleUse: true,
    description: 'Одноразовое заклинание. Снижает инициативу всех неходивших существ противника на 35 (игнорирует уворот).',
    icon: 'magnetic_anomaly',
    image: magneticAnomalyImg,
    effects: [
      {
        action: 'reduce_initiative',
        amount: 35,
        ignoreDodge: true,
        target: {
          side: 'enemy',
          types: ['creature'],
          onlyUnacted: true,
        },
        description: 'Снижает инициативу неходивших существ противника на 35, игнорируя уворот',
      },
    ],
  },
  {
    id: 'orbital_laser',
    name: 'Орбитальный лазер',
    side: 'cyber_aliens',
    type: 'magic',
    rank: 0,
    initiative: 185,
    isSingleUse: true,
    description: 'Одноразовое заклинание. Уничтожает 1 существо противника любого ранга, игнорируя броню.',
    icon: 'orbital_laser',
    image: orbitalLaserImg,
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
        description: 'Уничтожает 1 существо противника любого ранга, игнорируя броню',
      },
    ],
  },
  {
    id: 'gravity_pulse',
    name: 'Гравитационный импульс',
    side: 'cyber_aliens',
    type: 'magic',
    rank: 2,
    initiative: 144,
    isSingleUse: true,
    description: 'Одноразовое заклинание. Уничтожает все существа противника с уворотом, игнорируя уворот.',
    icon: 'gravity_pulse',
    image: gravityPulseImg,
    effects: [
      {
        action: 'destroy',
        ignoreDodge: true,
        target: {
          side: 'enemy',
          types: ['creature'],
          hasDodge: true,
        },
        description: 'Уничтожает все существа противника с уворотом, игнорируя уворот',
      },
    ],
  },
  {
    id: 'emp_storm',
    name: 'Фазовая маскировка',
    side: 'cyber_aliens',
    type: 'magic',
    rank: 2,
    initiative: 186,
    isSingleUse: true,
    description: 'Одноразовое заклинание. Даёт 1 неходившему союзному существу без уворота 50% уворота на этот бой.',
    icon: 'emp_storm',
    image: empStormImg,
    effects: [
      {
        action: 'grant_dodge',
        amount: 50,
        target: {
          side: 'ally',
          types: ['creature'],
          hasDodge: false,
          onlyUnacted: true,
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Даёт 1 неходившему союзному существу без уворота 50% уворота до конца боя',
      },
    ],
  },
  {
    id: 'spatial_shift',
    name: 'Пространственный Сдвиг',
    side: 'cyber_aliens',
    type: 'creature',
    rank: 1,
    initiative: 122,
    description: 'Заменяет себя на любое выбранное существо из руки прямо в этом раунде.',
    icon: 'spatial_shift',
    image: spatialShiftImg,
    effects: [
      {
        action: 'replace',
        allowSelfReplace: true,
        replaceFilter: { types: ['creature'] },
        description: 'Позволяет заменить себя на существо из руки',
      },
    ],
  },
  {
    id: 'quantum_constructor',
    name: 'Квантовый Конструктор',
    side: 'cyber_aliens',
    type: 'creature',
    rank: 4,
    initiative: 102,
    description: 'Призывает на поле «Дрон-Сапёр» или «Маскировочный Зонд» и возвращается в руку.',
    icon: 'quantum_constructor',
    image: quantumConstructorImg,
    effects: [
      {
        action: 'summon',
        summonCardIds: ['sapper_drone', 'stealth_probe'],
        returnSelfToHand: true,
        description: 'Призывает скрытый отряд и возвращается в руку',
      },
    ],
  },
  {
    id: 'cascade_breach',
    name: 'Каскадный Пробой',
    side: 'cyber_aliens',
    type: 'magic',
    rank: 1,
    initiative: 98,
    isSingleUse: true,
    description: 'Одноразовое заклинание. Уничтожает 1 неходившее существо противника с наименьшей инициативой, игнорируя броню и уворот.',
    icon: 'cascade_breach',
    image: cascadeBreachImg,
    effects: [
      {
        action: 'destroy',
        ignoreArmor: true,
        ignoreDodge: true,
        target: {
          side: 'enemy',
          types: ['creature'],
          onlyUnacted: true,
          limit: 1,
          priority: 'lowest_initiative',
        },
        description: 'Уничтожает самое медленное неходившее существо противника, игнорируя броню и уворот',
      },
    ],
  },
  {
    id: 'giant_hunter',
    name: 'Охотник на Гигантов',
    side: 'cyber_aliens',
    type: 'creature',
    rank: 5,
    initiative: 103,
    description: 'Уничтожает 1 существо противника 6 ранга и выше, игнорируя броню.',
    icon: 'giant_hunter',
    image: giantHunterImg,
    effects: [
      {
        action: 'destroy',
        ignoreArmor: true,
        target: {
          side: 'enemy',
          types: ['creature'],
          minRank: 6,
          limit: 1,
          priority: 'highest_rank',
        },
        description: 'Уничтожает 1 существо противника 6+ ранга, игнорируя броню',
      },
    ],
  },
  // Скрытые карты Киберпришельцев (3)
  {
    id: 'combat_drones',
    name: 'Боевые дроны',
    side: 'cyber_aliens',
    type: 'creature',
    rank: 3,
    initiative: 22,
    armor: 1,
    isHiddenSpell: true,
    hiddenSummonNote: 'Призывается картой «Маяк Десанта»',
    description: 'Броня 1. Скрытый отряд. Уничтожает 1 существо противника с рангом 4 и ниже.',
    icon: 'combat_drones',
    image: combatDronesImg,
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
    id: 'sapper_drone',
    name: 'Дрон-Сапёр',
    side: 'cyber_aliens',
    type: 'creature',
    rank: 2,
    initiative: 68,
    isHiddenSpell: true,
    hiddenSummonNote: 'Призывается картой «Квантовый Конструктор»',
    description: 'Скрытый отряд. Уничтожает 1 существо противника с бронёй или с рангом 2 и ниже, игнорируя броню.',
    icon: 'sapper_drone',
    image: sapperDroneImg,
    effects: [
      {
        action: 'destroy',
        ignoreArmor: true,
        combinedTargets: [
          { side: 'enemy', types: ['creature'], hasArmor: true },
          { side: 'enemy', types: ['creature'], maxRank: 2 },
        ],
        target: {
          side: 'enemy',
          types: ['creature'],
          limit: 1,
          priority: 'armor_first',
        },
        description: 'Уничтожает 1 существо с бронёй (приоритет) или с рангом ≤ 2, игнорируя броню',
      },
    ],
  },
  {
    id: 'stealth_probe',
    name: 'Маскировочный Зонд',
    side: 'cyber_aliens',
    type: 'creature',
    rank: 2,
    initiative: 65,
    dodge: 85,
    isHiddenSpell: true,
    hiddenSummonNote: 'Призывается картой «Квантовый Конструктор»',
    description: 'Уворот 85%. Скрытый отряд. Уничтожает до 2 существ противника с рангом 2 и ниже.',
    icon: 'stealth_probe',
    image: stealthProbeImg,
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
        description: 'Уничтожает до 2 существ противника с рангом ≤ 2',
      },
    ],
  },
];

export const HIDDEN_CARD_SUMMONER_MAP: Record<string, string> = {
  artillery: 'seer',
  reserves: 'call_reserves',
  imp: 'conjurer',
  evil_spirit: 'conjurer',
  combat_drones: 'drop_beacon',
  sapper_drone: 'quantum_constructor',
  stealth_probe: 'quantum_constructor',
};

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
  return HIDDEN_CARD_SUMMONER_MAP[cardId] ?? cardId;
}

export function getCardInitiativeForTier(card: CardDefinition, tier: number): number {
  const upgrades: readonly number[] | undefined =
    CARD_UPGRADE_INITIATIVES[card.id] ?? card.upgradeInitiatives;
  if (tier <= 0) {
    return card.initiative;
  }
  if (!upgrades || upgrades.length === 0) {
    return card.initiative + tier * 3;
  }
  const idx = Math.max(0, Math.min(upgrades.length - 1, tier - 1));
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
