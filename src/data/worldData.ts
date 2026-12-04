import {
  BackgroundId,
  Companion,
  CultureId,
  EquippedGear,
  GameWorldState,
  Hideout,
  InventoryItem,
  Kingdom,
  KingdomId,
  Lord,
  OwnedShip,
  PlayerCharacter,
  PlayerEquipment,
  Quest,
  RelicItem,
  RoyalDecreeId,
  RoyalTitleId,
  Settlement,
  ShipDefinition,
  ShipType,
  Shipwreck,
  TradeGoodId,
  TroopDefinition,
  TroopType,
  WorldParty,
} from '../types/game';

export const SHIP_DEFS: Record<ShipType, ShipDefinition> = {
  merchant_ship: {
    id: 'merchant_ship',
    nameAr: 'سفينة تجارية',
    roleAr: 'نقل البضائع والسلع التجارية بكميات كبيرة بين الموانئ',
    sizeClass: 'medium',
    cost: 460,
    capacity: 22,
    cargoCapacity: 140,
    hullHp: 140,
    firepower: 12,
    speedBonus: 1.05,
    crewRequired: 8,
  },
  scout_ship: {
    id: 'scout_ship',
    nameAr: 'سفينة استطلاع سريعة',
    roleAr: 'كشف المخابئ والسواحل والمطاردة السريعة للقراصنة',
    sizeClass: 'small',
    cost: 380,
    capacity: 18,
    cargoCapacity: 45,
    hullHp: 105,
    firepower: 16,
    speedBonus: 1.45,
    crewRequired: 6,
  },
  transport_cog: {
    id: 'transport_cog',
    nameAr: 'سفينة نقل جنود',
    roleAr: 'نقل الجيوش والمؤن للإنزال الساحلي والغزوات البحرية',
    sizeClass: 'medium',
    cost: 520,
    capacity: 42,
    cargoCapacity: 80,
    hullHp: 145,
    firepower: 14,
    speedBonus: 1.0,
    crewRequired: 10,
  },
  war_galley: {
    id: 'war_galley',
    nameAr: 'سفينة حربية متوسطة',
    roleAr: 'قادس حربي سريع برماة ومجداف صدم للاشتباك والاقتحام',
    sizeClass: 'medium',
    cost: 920,
    capacity: 48,
    cargoCapacity: 65,
    hullHp: 210,
    firepower: 34,
    speedBonus: 1.28,
    crewRequired: 14,
  },
  war_galleon: {
    id: 'war_galleon',
    nameAr: 'سفينة قتال كبرى',
    roleAr: 'حصن بحري عائم للسيطرة على البحار وحصار الموانئ',
    sizeClass: 'large',
    cost: 1750,
    capacity: 85,
    cargoCapacity: 120,
    hullHp: 350,
    firepower: 58,
    speedBonus: 1.1,
    crewRequired: 22,
  },
};

export const CAPTAIN_NAMES_AR = [
  'القبطان طارق البحار',
  'القبطان سنان الملاح',
  'القبطان ماركو الفينيسي',
  'القبطان راشد العاصف',
  'القبطان ليوناردو الحديدي',
  'القبطان هاشم الصقر',
  'القبطان بيورن الفايكنغ',
  'القبطان زيد الموجي',
];

export const SHIP_NAMES_AR = [
  'نسر البحار',
  'عاصفة الفجر',
  'رمح المحيط',
  'تاج المرجان',
  'سهم الرياح',
  'نجمة الساحل',
  'درع الموج',
  'فارس اللؤلؤ',
];

export function createOwnedShip(
  type: ShipType,
  customName?: string,
  captainName?: string,
  capturedFromPirate = false
): OwnedShip {
  const def = SHIP_DEFS[type];
  return {
    id: `ship_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    type,
    nameAr: customName || `${SHIP_NAMES_AR[Math.floor(Math.random() * SHIP_NAMES_AR.length)]}`,
    hullHp: def.hullHp,
    maxHullHp: def.hullHp,
    hullLevel: 1,
    speedLevel: 1,
    cargoLevel: 1,
    captainNameAr: captainName || CAPTAIN_NAMES_AR[Math.floor(Math.random() * CAPTAIN_NAMES_AR.length)],
    crewCount: def.crewRequired,
    capturedFromPirate,
  };
}

export function syncShipsRecord(ownedShips: OwnedShip[]): Record<ShipType, number> {
  const rec = emptyFleet();
  ownedShips.forEach((s) => {
    rec[s.type] = (rec[s.type] || 0) + 1;
  });
  return rec;
}

export const MAIN_CONTINENT_POLY: Array<[number, number]> = [
  [240, 175],
  [290, 140],
  [325, 115],
  [365, 130],
  [405, 85],
  [455, 72],
  [495, 92],
  [545, 75],
  [590, 108],
  [615, 145],
  [655, 130],
  [715, 115],
  [780, 128],
  [845, 155],
  [875, 210],
  [865, 268],
  [790, 295],
  [740, 325],
  [810, 340],
  [885, 368],
  [895, 425],
  [870, 495],
  [840, 555],
  [770, 550],
  [710, 515],
  [655, 555],
  [615, 608],
  [545, 628],
  [470, 622],
  [415, 598],
  [345, 595],
  [285, 575],
  [215, 560],
  [160, 520],
  [140, 470],
  [110, 420],
  [115, 365],
  [105, 310],
  [165, 265],
  [210, 215],
];

export const PEARL_ISLE_POLY: Array<[number, number]> = [
  [42, 185],
  [82, 175],
  [105, 208],
  [94, 248],
  [55, 255],
  [34, 222],
];

export const CRIMSON_ISLE_POLY: Array<[number, number]> = [
  [665, 598],
  [725, 592],
  [748, 622],
  [722, 652],
  [674, 648],
  [656, 622],
];

export const SMUGGLER_ISLE_POLY: Array<[number, number]> = [
  [158, 602],
  [208, 598],
  [226, 632],
  [200, 656],
  [160, 650],
  [146, 625],
];

export const EMERALD_ISLE_POLY: Array<[number, number]> = [
  [902, 468],
  [945, 464],
  [962, 498],
  [942, 528],
  [906, 520],
  [892, 494],
];

export const NORTH_SKERRY_POLY: Array<[number, number]> = [
  [252, 55],
  [298, 50],
  [312, 78],
  [292, 98],
  [254, 92],
  [240, 72],
];

function pointInPoly(x: number, y: number, poly: Array<[number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function isPointAtSea(x: number, y: number): boolean {
  return (
    !pointInPoly(x, y, MAIN_CONTINENT_POLY) &&
    !pointInPoly(x, y, PEARL_ISLE_POLY) &&
    !pointInPoly(x, y, CRIMSON_ISLE_POLY) &&
    !pointInPoly(x, y, SMUGGLER_ISLE_POLY) &&
    !pointInPoly(x, y, EMERALD_ISLE_POLY) &&
    !pointInPoly(x, y, NORTH_SKERRY_POLY)
  );
}

export function emptyFleet(): Record<ShipType, number> {
  return {
    merchant_ship: 0,
    scout_ship: 0,
    transport_cog: 0,
    war_galley: 0,
    war_galleon: 0,
  };
}

export function totalFleetShips(ships?: Partial<Record<ShipType, number>>): number {
  if (!ships) return 0;
  return (
    (ships.merchant_ship || 0) +
    (ships.scout_ship || 0) +
    (ships.transport_cog || 0) +
    (ships.war_galley || 0) +
    (ships.war_galleon || 0)
  );
}

export function totalFleetCapacity(ships?: Partial<Record<ShipType, number>>, ownedShips?: OwnedShip[]): number {
  if (ownedShips && ownedShips.length > 0) {
    return ownedShips.reduce((sum, s) => {
      const def = SHIP_DEFS[s.type];
      return sum + Math.round(def.capacity * (1 + (s.hullLevel - 1) * 0.25));
    }, 0);
  }
  if (!ships) return 0;
  return (
    (ships.merchant_ship || 0) * SHIP_DEFS.merchant_ship.capacity +
    (ships.scout_ship || 0) * SHIP_DEFS.scout_ship.capacity +
    (ships.transport_cog || 0) * SHIP_DEFS.transport_cog.capacity +
    (ships.war_galley || 0) * SHIP_DEFS.war_galley.capacity +
    (ships.war_galleon || 0) * SHIP_DEFS.war_galleon.capacity
  );
}

export function totalFleetCargoCapacity(ownedShips?: OwnedShip[], ships?: Partial<Record<ShipType, number>>): number {
  if (ownedShips && ownedShips.length > 0) {
    return ownedShips.reduce((sum, s) => {
      const def = SHIP_DEFS[s.type];
      return sum + Math.round(def.cargoCapacity * (1 + (s.cargoLevel - 1) * 0.3));
    }, 0);
  }
  if (!ships) return 60;
  return Math.max(
    60,
    (ships.merchant_ship || 0) * SHIP_DEFS.merchant_ship.cargoCapacity +
      (ships.scout_ship || 0) * SHIP_DEFS.scout_ship.cargoCapacity +
      (ships.transport_cog || 0) * SHIP_DEFS.transport_cog.cargoCapacity +
      (ships.war_galley || 0) * SHIP_DEFS.war_galley.cargoCapacity +
      (ships.war_galleon || 0) * SHIP_DEFS.war_galleon.cargoCapacity
  );
}

export const TROOP_DEFS: Record<TroopType, TroopDefinition> = {
  infantry: {
    id: 'infantry',
    nameAr: 'المشاة',
    roleAr: 'مشاة خط أمامي متوازنة',
    tier: 1,
    hp: 85,
    attack: 14,
    defense: 10,
    speed: 4.5,
    range: 0,
    isMounted: false,
    recruitCost: 25,
    dailyWage: 2,
    dailyFood: 1,
    upgradeTo: 'heavy_infantry',
    upgradeCost: 45,
  },
  heavy_infantry: {
    id: 'heavy_infantry',
    nameAr: 'المشاة الثقيلة',
    roleAr: 'دروع ثقيلة وتشكيل مربع صلب',
    tier: 2,
    hp: 135,
    attack: 22,
    defense: 22,
    speed: 3.8,
    range: 0,
    isMounted: false,
    recruitCost: 65,
    dailyWage: 5,
    dailyFood: 1.2,
    upgradeTo: 'royal_guard',
    upgradeCost: 110,
  },
  archers: {
    id: 'archers',
    nameAr: 'الرماة',
    roleAr: 'رماية بعيدة المدى وسريعة',
    tier: 1,
    hp: 65,
    attack: 18,
    defense: 6,
    speed: 4.8,
    range: 34,
    isMounted: false,
    recruitCost: 35,
    dailyWage: 3,
    dailyFood: 1,
    upgradeTo: 'crossbowmen',
    upgradeCost: 55,
  },
  crossbowmen: {
    id: 'crossbowmen',
    nameAr: 'النشابون',
    roleAr: 'اختراق الدروع والدفاع عن القلاع',
    tier: 2,
    hp: 85,
    attack: 26,
    defense: 13,
    speed: 4.0,
    range: 38,
    isMounted: false,
    recruitCost: 75,
    dailyWage: 6,
    dailyFood: 1,
  },
  cavalry: {
    id: 'cavalry',
    nameAr: 'الفرسان',
    roleAr: 'التفاف سريع ومطاردة الرماة',
    tier: 2,
    hp: 115,
    attack: 24,
    defense: 14,
    speed: 8.2,
    range: 0,
    isMounted: true,
    recruitCost: 95,
    dailyWage: 8,
    dailyFood: 2,
    upgradeTo: 'heavy_cavalry',
    upgradeCost: 120,
  },
  heavy_cavalry: {
    id: 'heavy_cavalry',
    nameAr: 'الفرسان الثقيلة',
    roleAr: 'صدمة مدرعة تكسر خطوط العدو',
    tier: 3,
    hp: 165,
    attack: 34,
    defense: 26,
    speed: 7.4,
    range: 0,
    isMounted: true,
    recruitCost: 190,
    dailyWage: 14,
    dailyFood: 2.5,
  },
  royal_guard: {
    id: 'royal_guard',
    nameAr: 'الحرس الملكي',
    roleAr: 'نخبة الملوك والحصون المنيعة',
    tier: 4,
    hp: 195,
    attack: 38,
    defense: 30,
    speed: 4.4,
    range: 0,
    isMounted: false,
    recruitCost: 240,
    dailyWage: 18,
    dailyFood: 1.5,
  },
};

export const TRADE_GOODS: Record<
  TradeGoodId,
  { nameAr: string; basePrice: number; weight: number; category: string }
> = {
  food: { nameAr: 'طعام ومؤن', basePrice: 14, weight: 1, category: 'تموين' },
  water: { nameAr: 'قِرب الماء', basePrice: 8, weight: 1, category: 'تموين' },
  wood: { nameAr: 'الأخشاب', basePrice: 24, weight: 2, category: 'مواد خام' },
  iron: { nameAr: 'الحديد الخام', basePrice: 46, weight: 2, category: 'مواد خام' },
  cloth: { nameAr: 'الأقمشة والملابس', basePrice: 34, weight: 1, category: 'حرف' },
  tools: { nameAr: 'الأدوات المعدنية', basePrice: 58, weight: 2, category: 'صناعة' },
  horses: { nameAr: 'خيول الحرب', basePrice: 120, weight: 0, category: 'ركائب' },
  weapons_pack: { nameAr: 'صناديق الأسلحة والدروع', basePrice: 145, weight: 3, category: 'تسليح' },
};

export const CULTURES: {
  id: CultureId;
  nameAr: string;
  bonusAr: string;
  kingdomHintAr: string;
}[] = [
  { id: 'imperial', nameAr: 'الإمبراطورية الأوريلية', bonusAr: '+10% ولاء المدن و+1 قيادة', kingdomHintAr: 'إمبراطورية أوريليا' },
  { id: 'nordic', nameAr: 'محاربو الشمال', bonusAr: 'مقاومة أعلى للبرد و+1 قتال', kingdomHintAr: 'مملكة الشمال الجليدي' },
  { id: 'desert', nameAr: 'فرسان الرمال', bonusAr: 'استهلاك أقل للماء و+1 بقاء', kingdomHintAr: 'سلطنة الرمال الذهبية' },
  { id: 'chivalric', nameAr: 'نبلاء فالور', bonusAr: '+1 تكتيك وتكلفة أقل للفرسان', kingdomHintAr: 'دوقية فالور الحديدية' },
  { id: 'steppe', nameAr: 'قبائل السهوب', bonusAr: 'سرعة سفر أعلى على الخريطة', kingdomHintAr: 'اتحاد سهوب السهول' },
  { id: 'woodland', nameAr: 'حماة الغابات', bonusAr: 'دقة أعلى للرماة و+1 طب', kingdomHintAr: 'جمهورية الغابات الخضراء' },
  { id: 'maritime', nameAr: 'تجار الساحل', bonusAr: '+15% أرباح تجارية و+1 تجارة', kingdomHintAr: 'إمارة الساحل التجاري' },
  { id: 'mountain', nameAr: 'سادة الجبال', bonusAr: 'دفاع أقوى في الحصارات و+1 إدارة', kingdomHintAr: 'مملكة الجبال السوداء' },
];

export const BACKGROUNDS: {
  id: BackgroundId;
  nameAr: string;
  summaryAr: string;
  startGold: number;
  startArmy: Partial<Record<TroopType, number>>;
  bonusSkills: Partial<Record<keyof PlayerCharacter['skills'], number>>;
}[] = [
  {
    id: 'knight',
    nameAr: 'فارس متجول',
    summaryAr: 'درع متين وحصان حرب وخبرة في المبارزات وقيادة الفرسان.',
    startGold: 420,
    startArmy: { infantry: 6, cavalry: 3 },
    bonusSkills: { combat: 3, leadership: 2 },
  },
  {
    id: 'merchant',
    nameAr: 'تاجر طموح',
    summaryAr: 'رأس مال وافر وبضائع جاهزة للبيع وخبرة في تأسيس القوافل.',
    startGold: 1150,
    startArmy: { infantry: 5, archers: 3 },
    bonusSkills: { trade: 3, stewardship: 2 },
  },
  {
    id: 'mercenary',
    nameAr: 'قائد مرتزقة',
    summaryAr: 'فرقة قتالية منوعة من الرماة والمشاة مستعدة لأول عقد حرب.',
    startGold: 550,
    startArmy: { infantry: 8, archers: 5, crossbowmen: 2 },
    bonusSkills: { tactics: 3, combat: 2, survival: 1 },
  },
  {
    id: 'noble',
    nameAr: 'سليل عائلة نبيلة',
    summaryAr: 'مكانة رفيعة وشهرة مبكرة وعلاقات دبلوماسية تفتح أبواب البلاط.',
    startGold: 780,
    startArmy: { heavy_infantry: 4, cavalry: 2, archers: 3 },
    bonusSkills: { charisma: 3, leadership: 2, stewardship: 1 },
  },
];

export function emptyArmy(): Record<TroopType, number> {
  return {
    infantry: 0,
    heavy_infantry: 0,
    archers: 0,
    crossbowmen: 0,
    cavalry: 0,
    heavy_cavalry: 0,
    royal_guard: 0,
  };
}

export function totalArmyCount(army: Record<TroopType, number>): number {
  return Object.values(army).reduce((sum, n) => sum + Math.max(0, Math.floor(n)), 0);
}

export function armyPowerScore(army: Record<TroopType, number>): number {
  let score = 0;
  (Object.keys(army) as TroopType[]).forEach((t) => {
    const count = army[t] || 0;
    const def = TROOP_DEFS[t];
    score += count * (def.attack + def.defense + def.hp * 0.12);
  });
  return Math.round(score);
}

function createInitialKingdoms(): Record<KingdomId, Kingdom> {
  const allIds: KingdomId[] = [
    'aurelia',
    'nordheim',
    'alzahir',
    'valoria',
    'khaganate',
    'sylvaria',
    'maris',
    'kragmoor',
    'player_kingdom',
  ];
  const baseRelations = (self: KingdomId): Record<KingdomId, Kingdom['relations'][KingdomId]> => {
    const rel = {} as Record<KingdomId, Kingdom['relations'][KingdomId]>;
    allIds.forEach((id) => {
      rel[id] = id === self ? 'alliance' : 'peace';
    });
    return rel;
  };

  const kingdoms: Record<KingdomId, Kingdom> = {
    aurelia: {
      id: 'aurelia',
      nameAr: 'إمبراطورية أوريليا',
      culture: 'imperial',
      color: '#b93829',
      secondaryColor: '#e2b24f',
      emblem: 'eagle',
      rulerNameAr: 'الإمبراطور أوريليوس الرابع',
      crownPrinceNameAr: 'الأمير قسطنطين أوريليان',
      dynastyNameAr: 'آل أوريليان',
      admiralNameAr: 'الأدميرال غايوس البحري',
      navalDoctrine: 'escort',
      treasury: 18500,
      specialtyTroop: 'royal_guard',
      descriptionAr: 'قلب القارة التاريخي، تشتهر بالفيالق المنظمة والحصون الرخامية والتجارة المركزية.',
      relations: baseRelations('aurelia'),
      warExhaustion: 10,
      taxPolicy: 'balanced',
      isFallen: false,
      tributePerDay: {},
    },
    nordheim: {
      id: 'nordheim',
      nameAr: 'مملكة الشمال الجليدي',
      culture: 'nordic',
      color: '#3474a8',
      secondaryColor: '#d7e3ee',
      emblem: 'wolf',
      rulerNameAr: 'الملك هاكون العاصف',
      crownPrinceNameAr: 'الأمير راغنار سكولد',
      dynastyNameAr: 'آل سكولد',
      admiralNameAr: 'الأدميرال بيورن الغازي',
      navalDoctrine: 'blockade',
      treasury: 11200,
      specialtyTroop: 'heavy_infantry',
      descriptionAr: 'محاربون أشداء من جبال الثلج، يمتلكون أصلب تشكيلات المشاة الثقيلة في العالم.',
      relations: baseRelations('nordheim'),
      warExhaustion: 8,
      taxPolicy: 'balanced',
      isFallen: false,
      tributePerDay: {},
    },
    alzahir: {
      id: 'alzahir',
      nameAr: 'سلطنة الرمال الذهبية',
      culture: 'desert',
      color: '#1e845c',
      secondaryColor: '#e3b94c',
      emblem: 'crescent',
      rulerNameAr: 'السلطان سيف الدين المنصور',
      crownPrinceNameAr: 'الأمير صلاح الدين المنصور',
      dynastyNameAr: 'بنو الظاهر',
      admiralNameAr: 'الربان حسام الدين الملاح',
      navalDoctrine: 'escort',
      treasury: 16400,
      specialtyTroop: 'cavalry',
      descriptionAr: 'مملكة الواحات والقصور الذهبية، تتفوق بفرسانها السريعين وقوافل التوابل والحرير.',
      relations: baseRelations('alzahir'),
      warExhaustion: 5,
      taxPolicy: 'low',
      isFallen: false,
      tributePerDay: {},
    },
    valoria: {
      id: 'valoria',
      nameAr: 'دوقية فالور الحديدية',
      culture: 'chivalric',
      color: '#2e4e8d',
      secondaryColor: '#f1c75b',
      emblem: 'lion',
      rulerNameAr: 'الملك ريتشارد الفالوري',
      crownPrinceNameAr: 'الأمير إدوارد دي فالور',
      dynastyNameAr: 'آل دي فالور',
      admiralNameAr: 'السير رولاند البحري',
      navalDoctrine: 'patrol',
      treasury: 15000,
      specialtyTroop: 'heavy_cavalry',
      descriptionAr: 'أرض الفروسية والبطولات، تعتمد على الفرسان المدرعة الثقيلة وحملات الحصار.',
      relations: baseRelations('valoria'),
      warExhaustion: 12,
      taxPolicy: 'balanced',
      isFallen: false,
      tributePerDay: {},
    },
    khaganate: {
      id: 'khaganate',
      nameAr: 'اتحاد سهوب السهول',
      culture: 'steppe',
      color: '#9c6221',
      secondaryColor: '#f2d388',
      emblem: 'sword',
      rulerNameAr: 'الخاقان تيموجين الأكبر',
      crownPrinceNameAr: 'الأمير جوجي خان',
      dynastyNameAr: 'عشيرة السهوب',
      admiralNameAr: 'قائد الأساطيل سوبوتاي',
      navalDoctrine: 'patrol',
      treasury: 10800,
      specialtyTroop: 'cavalry',
      descriptionAr: 'قبائل متنقلة تسيطر على المراعي الشرقية بهجمات خاطفة من الفرسان.',
      relations: baseRelations('khaganate'),
      warExhaustion: 6,
      taxPolicy: 'low',
      isFallen: false,
      tributePerDay: {},
    },
    sylvaria: {
      id: 'sylvaria',
      nameAr: 'جمهورية الغابات الخضراء',
      culture: 'woodland',
      color: '#3f7b37',
      secondaryColor: '#d9c690',
      emblem: 'oak',
      rulerNameAr: 'الزعيمة إيلين الحارسة',
      crownPrinceNameAr: 'الأمير كايلان السهم',
      dynastyNameAr: 'مجلس السنديان',
      admiralNameAr: 'حارس الخلجان فينلي',
      navalDoctrine: 'patrol',
      treasury: 12600,
      specialtyTroop: 'archers',
      descriptionAr: 'مدن خشبية حصينة وسط الغابات الكثيفة، تشتهر بأمهر الرماة في القارة.',
      relations: baseRelations('sylvaria'),
      warExhaustion: 4,
      taxPolicy: 'low',
      isFallen: false,
      tributePerDay: {},
    },
    maris: {
      id: 'maris',
      nameAr: 'إمارة الساحل التجاري',
      culture: 'maritime',
      color: '#1b7f8e',
      secondaryColor: '#f3ead3',
      emblem: 'anchor',
      rulerNameAr: 'الأمير لورينزو الملاح',
      crownPrinceNameAr: 'الأمير فيديريكو مارينو',
      dynastyNameAr: 'آل مارينو',
      admiralNameAr: 'الأدميرال فيتوريو الأعظم',
      navalDoctrine: 'patrol',
      treasury: 22400,
      specialtyTroop: 'crossbowmen',
      descriptionAr: 'أغنى ممالك الغرب بفضل موانئها وأساطيلها التجارية وجيوش النشابين المرتزقة.',
      relations: baseRelations('maris'),
      warExhaustion: 3,
      taxPolicy: 'low',
      isFallen: false,
      tributePerDay: {},
    },
    kragmoor: {
      id: 'kragmoor',
      nameAr: 'مملكة الجبال السوداء',
      culture: 'mountain',
      color: '#5a5f6d',
      secondaryColor: '#d14b3e',
      emblem: 'crown',
      rulerNameAr: 'الملك ثورين الحديدي',
      crownPrinceNameAr: 'الأمير بالين كراغمور',
      dynastyNameAr: 'آل كراغمور',
      admiralNameAr: 'قبطان السفن الحديدية دوالين',
      navalDoctrine: 'blockade',
      treasury: 13800,
      specialtyTroop: 'heavy_infantry',
      descriptionAr: 'قلاع منحوتة في الصخر البركاني ومناجم حديد لا تنضب تجعل غزوها كابوساً.',
      relations: baseRelations('kragmoor'),
      warExhaustion: 9,
      taxPolicy: 'heavy',
      isFallen: false,
      tributePerDay: {},
    },
    player_kingdom: {
      id: 'player_kingdom',
      nameAr: 'مملكتك الناشئة',
      culture: 'imperial',
      color: '#c89b3c',
      secondaryColor: '#1e2430',
      emblem: 'crown',
      rulerNameAr: 'أنت',
      crownPrinceNameAr: 'غير معيّن',
      dynastyNameAr: 'سلالتك',
      admiralNameAr: null as unknown as string,
      navalDoctrine: 'patrol',
      treasury: 0,
      specialtyTroop: 'royal_guard',
      descriptionAr: 'الإمبراطورية التي تصوغها بحد السيف والسياسة.',
      relations: baseRelations('player_kingdom'),
      warExhaustion: 0,
      taxPolicy: 'balanced',
      isFallen: false,
      tributePerDay: {},
    },
  };

  // Initial dynamic diplomatic tensions
  kingdoms.aurelia.relations.valoria = 'war';
  kingdoms.valoria.relations.aurelia = 'war';

  kingdoms.nordheim.relations.kragmoor = 'war';
  kingdoms.kragmoor.relations.nordheim = 'war';

  kingdoms.alzahir.relations.maris = 'trade_pact';
  kingdoms.maris.relations.alzahir = 'trade_pact';

  kingdoms.khaganate.relations.aurelia = 'war';
  kingdoms.aurelia.relations.khaganate = 'war';

  kingdoms.sylvaria.relations.valoria = 'alliance';
  kingdoms.valoria.relations.sylvaria = 'alliance';

  return kingdoms;
}

function makeMarketPrices(
  biome: Settlement['biome'],
  type: Settlement['type']
): { prices: Record<TradeGoodId, number>; stock: Record<TradeGoodId, number> } {
  const prices = {} as Record<TradeGoodId, number>;
  const stock = {} as Record<TradeGoodId, number>;
  (Object.keys(TRADE_GOODS) as TradeGoodId[]).forEach((good) => {
    let mult = 1;
    let qty = type === 'city' ? 28 : type === 'castle' ? 12 : 18;
    if (biome === 'desert' && good === 'water') {
      mult = 1.65;
      qty = 10;
    } else if (biome === 'desert' && good === 'horses') {
      mult = 0.78;
      qty = 14;
    } else if (biome === 'mountain' && good === 'iron') {
      mult = 0.72;
      qty = 35;
    } else if (biome === 'forest' && good === 'wood') {
      mult = 0.7;
      qty = 40;
    } else if (biome === 'coast' && good === 'cloth') {
      mult = 0.8;
      qty = 32;
    } else if (biome === 'temperate' && good === 'food') {
      mult = 0.78;
      qty = 45;
    } else if (biome === 'snow' && good === 'food') {
      mult = 1.35;
      qty = 15;
    }
    prices[good] = Math.round(TRADE_GOODS[good].basePrice * mult);
    stock[good] = qty;
  });
  return { prices, stock };
}

export function createInitialSettlements(): Record<string, Settlement> {
  const raw: Array<
    Omit<
      Settlement,
      | 'marketPrices'
      | 'marketStock'
      | 'underSiegeBy'
      | 'siegeProgress'
      | 'security'
      | 'defenderMorale'
      | 'buildings'
      | 'commanderNameAr'
    >
  > = [
    // Aurelia (Center)
    { id: 'aurelion', nameAr: 'مدينة أوريليون الكبرى', type: 'city', kingdomId: 'aurelia', culture: 'imperial', x: 500, y: 345, biome: 'temperate', population: 18500, prosperity: 82, loyalty: 85, foodStock: 420, taxRate: 'normal', garrison: { ...emptyArmy(), infantry: 45, heavy_infantry: 25, crossbowmen: 25, royal_guard: 14 }, recruitPool: { ...emptyArmy(), infantry: 14, archers: 8, cavalry: 3 }, governorId: null, wallsLevel: 3 },
    { id: 'castel_sol', nameAr: 'قلعة الشمس', type: 'castle', kingdomId: 'aurelia', culture: 'imperial', x: 575, y: 390, biome: 'temperate', population: 3400, prosperity: 65, loyalty: 78, foodStock: 210, taxRate: 'normal', garrison: { ...emptyArmy(), infantry: 28, heavy_infantry: 16, crossbowmen: 15 }, recruitPool: { ...emptyArmy(), infantry: 8, archers: 4 }, governorId: null, wallsLevel: 2 },
    { id: 'v_olive', nameAr: 'قرية السهل الذهبي', type: 'village', kingdomId: 'aurelia', culture: 'imperial', x: 450, y: 405, biome: 'temperate', population: 1900, prosperity: 70, loyalty: 88, foodStock: 190, taxRate: 'low', garrison: { ...emptyArmy(), infantry: 14, archers: 6 }, recruitPool: { ...emptyArmy(), infantry: 12, archers: 6 }, governorId: null, wallsLevel: 1 },

    // Nordheim (North)
    { id: 'frostheim', nameAr: 'عاصمة فروستهايم', type: 'city', kingdomId: 'nordheim', culture: 'nordic', x: 470, y: 110, biome: 'snow', population: 12400, prosperity: 68, loyalty: 84, foodStock: 280, taxRate: 'normal', garrison: { ...emptyArmy(), infantry: 35, heavy_infantry: 38, archers: 18 }, recruitPool: { ...emptyArmy(), infantry: 14, heavy_infantry: 5 }, governorId: null, wallsLevel: 3 },
    { id: 'icewatch', nameAr: 'قلعة حرس الجليد', type: 'castle', kingdomId: 'nordheim', culture: 'nordic', x: 375, y: 155, biome: 'snow', population: 2800, prosperity: 58, loyalty: 80, foodStock: 165, taxRate: 'normal', garrison: { ...emptyArmy(), infantry: 22, heavy_infantry: 24, archers: 12 }, recruitPool: { ...emptyArmy(), infantry: 9, heavy_infantry: 3 }, governorId: null, wallsLevel: 2 },
    { id: 'v_fjords', nameAr: 'قرية المضيق المتجمد', type: 'village', kingdomId: 'nordheim', culture: 'nordic', x: 565, y: 135, biome: 'snow', population: 1450, prosperity: 60, loyalty: 85, foodStock: 140, taxRate: 'low', garrison: { ...emptyArmy(), infantry: 12, heavy_infantry: 6 }, recruitPool: { ...emptyArmy(), infantry: 10, archers: 5 }, governorId: null, wallsLevel: 1 },

    // Valoria (West-North)
    { id: 'valenhold', nameAr: 'مدينة فالينهولد', type: 'city', kingdomId: 'valoria', culture: 'chivalric', x: 255, y: 245, biome: 'temperate', population: 15800, prosperity: 79, loyalty: 82, foodStock: 350, taxRate: 'normal', garrison: { ...emptyArmy(), infantry: 35, heavy_infantry: 22, crossbowmen: 20, heavy_cavalry: 16 }, recruitPool: { ...emptyArmy(), infantry: 12, cavalry: 6, archers: 6 }, governorId: null, wallsLevel: 3 },
    { id: 'iron_bastion', nameAr: 'قلعة الفارس الأسود', type: 'castle', kingdomId: 'valoria', culture: 'chivalric', x: 355, y: 295, biome: 'temperate', population: 3100, prosperity: 64, loyalty: 76, foodStock: 195, taxRate: 'normal', garrison: { ...emptyArmy(), infantry: 24, heavy_infantry: 16, cavalry: 12 }, recruitPool: { ...emptyArmy(), infantry: 8, cavalry: 4 }, governorId: null, wallsLevel: 2 },
    { id: 'v_meadow', nameAr: 'قرية المروج الخضراء', type: 'village', kingdomId: 'valoria', culture: 'chivalric', x: 205, y: 315, biome: 'temperate', population: 2100, prosperity: 75, loyalty: 86, foodStock: 210, taxRate: 'low', garrison: { ...emptyArmy(), infantry: 12, archers: 6 }, recruitPool: { ...emptyArmy(), infantry: 12, cavalry: 3 }, governorId: null, wallsLevel: 1 },

    // Maris (Far West Coast & Pearl Isle & Smuggler Cove)
    { id: 'port_maris', nameAr: 'ميناء ماريس الحر', type: 'city', kingdomId: 'maris', culture: 'maritime', x: 130, y: 405, biome: 'coast', population: 19200, prosperity: 91, loyalty: 88, foodStock: 400, taxRate: 'low', garrison: { ...emptyArmy(), infantry: 36, crossbowmen: 34, heavy_infantry: 15 }, recruitPool: { ...emptyArmy(), infantry: 12, crossbowmen: 8, archers: 6 }, governorId: null, wallsLevel: 3 },
    { id: 'sea_tower', nameAr: 'قلعة المنارة', type: 'castle', kingdomId: 'maris', culture: 'maritime', x: 165, y: 495, biome: 'coast', population: 2900, prosperity: 74, loyalty: 82, foodStock: 220, taxRate: 'normal', garrison: { ...emptyArmy(), infantry: 20, crossbowmen: 22 }, recruitPool: { ...emptyArmy(), infantry: 7, crossbowmen: 5 }, governorId: null, wallsLevel: 2 },
    { id: 'v_cove', nameAr: 'قرية المرجان الساحلية', type: 'village', kingdomId: 'maris', culture: 'maritime', x: 130, y: 320, biome: 'coast', population: 1700, prosperity: 78, loyalty: 89, foodStock: 175, taxRate: 'low', garrison: { ...emptyArmy(), infantry: 10, archers: 6 }, recruitPool: { ...emptyArmy(), infantry: 10, archers: 6 }, governorId: null, wallsLevel: 1 },
    { id: 'pearl_isle', nameAr: 'جزيرة اللؤلؤ البحرية', type: 'castle', kingdomId: 'maris', culture: 'maritime', x: 68, y: 215, biome: 'coast', population: 4200, prosperity: 86, loyalty: 85, foodStock: 260, taxRate: 'low', garrison: { ...emptyArmy(), infantry: 22, crossbowmen: 26, heavy_infantry: 10 }, recruitPool: { ...emptyArmy(), infantry: 10, crossbowmen: 8 }, governorId: null, wallsLevel: 2 },
    { id: 'smuggler_haven', nameAr: 'ميناء الضباب المشبوه', type: 'city', kingdomId: 'maris', culture: 'maritime', x: 185, y: 626, biome: 'coast', population: 3800, prosperity: 72, loyalty: 62, foodStock: 210, taxRate: 'low', garrison: { ...emptyArmy(), infantry: 18, crossbowmen: 20, archers: 12 }, recruitPool: { ...emptyArmy(), infantry: 12, crossbowmen: 10, archers: 8 }, governorId: null, wallsLevel: 2 },

    // Al-Zahir (South Desert & Southern Strait Isle)
    { id: 'qasr_zahir', nameAr: 'حاضرة قصر الظاهر', type: 'city', kingdomId: 'alzahir', culture: 'desert', x: 485, y: 585, biome: 'desert', population: 16900, prosperity: 84, loyalty: 86, foodStock: 340, taxRate: 'low', garrison: { ...emptyArmy(), infantry: 32, archers: 26, cavalry: 24, heavy_cavalry: 10 }, recruitPool: { ...emptyArmy(), infantry: 10, cavalry: 8, archers: 8 }, governorId: null, wallsLevel: 3 },
    { id: 'dune_fort', nameAr: 'قلعة الكثبان', type: 'castle', kingdomId: 'alzahir', culture: 'desert', x: 350, y: 555, biome: 'desert', population: 2600, prosperity: 66, loyalty: 79, foodStock: 170, taxRate: 'normal', garrison: { ...emptyArmy(), infantry: 22, archers: 16, cavalry: 14 }, recruitPool: { ...emptyArmy(), infantry: 7, cavalry: 5 }, governorId: null, wallsLevel: 2 },
    { id: 'v_oasis', nameAr: 'واحة النخيل الساحلية', type: 'village', kingdomId: 'alzahir', culture: 'desert', x: 580, y: 575, biome: 'desert', population: 1950, prosperity: 76, loyalty: 90, foodStock: 195, taxRate: 'low', garrison: { ...emptyArmy(), infantry: 11, cavalry: 6 }, recruitPool: { ...emptyArmy(), infantry: 9, cavalry: 5 }, governorId: null, wallsLevel: 1 },
    { id: 'crimson_strait', nameAr: 'قلعة المضيق البحري', type: 'castle', kingdomId: 'alzahir', culture: 'desert', x: 700, y: 622, biome: 'coast', population: 3600, prosperity: 75, loyalty: 80, foodStock: 230, taxRate: 'normal', garrison: { ...emptyArmy(), infantry: 24, archers: 20, cavalry: 10 }, recruitPool: { ...emptyArmy(), infantry: 9, archers: 7 }, governorId: null, wallsLevel: 2 },

    // Sylvaria (South-West Forest)
    { id: 'sylvan_heart', nameAr: 'مدينة قلب الغابة', type: 'city', kingdomId: 'sylvaria', culture: 'woodland', x: 255, y: 455, biome: 'forest', population: 13100, prosperity: 77, loyalty: 88, foodStock: 360, taxRate: 'low', garrison: { ...emptyArmy(), infantry: 30, archers: 42, heavy_infantry: 10 }, recruitPool: { ...emptyArmy(), infantry: 10, archers: 14 }, governorId: null, wallsLevel: 2 },
    { id: 'moss_keep', nameAr: 'حصن السنديان', type: 'castle', kingdomId: 'sylvaria', culture: 'woodland', x: 335, y: 430, biome: 'forest', population: 2400, prosperity: 67, loyalty: 84, foodStock: 210, taxRate: 'low', garrison: { ...emptyArmy(), infantry: 18, archers: 26 }, recruitPool: { ...emptyArmy(), archers: 10, infantry: 6 }, governorId: null, wallsLevel: 2 },
    { id: 'v_glade', nameAr: 'قرية الينبوع الأخضر', type: 'village', kingdomId: 'sylvaria', culture: 'woodland', x: 235, y: 535, biome: 'forest', population: 1650, prosperity: 74, loyalty: 91, foodStock: 205, taxRate: 'low', garrison: { ...emptyArmy(), infantry: 10, archers: 10 }, recruitPool: { ...emptyArmy(), archers: 11, infantry: 7 }, governorId: null, wallsLevel: 1 },

    // Khaganate (East Steppe & Emerald Spice Isle)
    { id: 'ordu_khan', nameAr: 'مضارب أوردو خان', type: 'city', kingdomId: 'khaganate', culture: 'steppe', x: 845, y: 380, biome: 'desert', population: 13800, prosperity: 72, loyalty: 83, foodStock: 300, taxRate: 'low', garrison: { ...emptyArmy(), infantry: 24, archers: 20, cavalry: 36, heavy_cavalry: 12 }, recruitPool: { ...emptyArmy(), cavalry: 12, archers: 8, infantry: 8 }, governorId: null, wallsLevel: 2 },
    { id: 'steppe_watch', nameAr: 'قلعة الصقر الشرقي', type: 'castle', kingdomId: 'khaganate', culture: 'steppe', x: 740, y: 455, biome: 'temperate', population: 2500, prosperity: 61, loyalty: 77, foodStock: 185, taxRate: 'normal', garrison: { ...emptyArmy(), infantry: 18, cavalry: 22, archers: 12 }, recruitPool: { ...emptyArmy(), cavalry: 8, infantry: 6 }, governorId: null, wallsLevel: 2 },
    { id: 'v_horses', nameAr: 'قرية الخيول البرية', type: 'village', kingdomId: 'khaganate', culture: 'steppe', x: 825, y: 515, biome: 'temperate', population: 1800, prosperity: 73, loyalty: 86, foodStock: 190, taxRate: 'low', garrison: { ...emptyArmy(), cavalry: 10, infantry: 8 }, recruitPool: { ...emptyArmy(), cavalry: 9, infantry: 6 }, governorId: null, wallsLevel: 1 },
    { id: 'emerald_isle', nameAr: 'جزيرة الزمرد الشرقية', type: 'village', kingdomId: 'khaganate', culture: 'steppe', x: 926, y: 495, biome: 'coast', population: 2250, prosperity: 80, loyalty: 76, foodStock: 210, taxRate: 'low', garrison: { ...emptyArmy(), infantry: 14, archers: 14, cavalry: 6 }, recruitPool: { ...emptyArmy(), archers: 10, infantry: 8 }, governorId: null, wallsLevel: 1 },

    // Kragmoor (North-East Mountains) & Frost Skerry Isle
    { id: 'kraghold', nameAr: 'حصن كراغ الأسود', type: 'city', kingdomId: 'kragmoor', culture: 'mountain', x: 755, y: 165, biome: 'mountain', population: 14100, prosperity: 73, loyalty: 81, foodStock: 290, taxRate: 'high', garrison: { ...emptyArmy(), infantry: 32, heavy_infantry: 34, crossbowmen: 24, royal_guard: 8 }, recruitPool: { ...emptyArmy(), infantry: 12, heavy_infantry: 6, crossbowmen: 6 }, governorId: null, wallsLevel: 3 },
    { id: 'iron_crag', nameAr: 'قلعة الفوهة الحديدية', type: 'castle', kingdomId: 'kragmoor', culture: 'mountain', x: 660, y: 240, biome: 'mountain', population: 3200, prosperity: 62, loyalty: 75, foodStock: 180, taxRate: 'normal', garrison: { ...emptyArmy(), heavy_infantry: 24, crossbowmen: 18, infantry: 16 }, recruitPool: { ...emptyArmy(), heavy_infantry: 5, infantry: 8 }, governorId: null, wallsLevel: 3 },
    { id: 'v_mines', nameAr: 'قرية مناجم الرماد', type: 'village', kingdomId: 'kragmoor', culture: 'mountain', x: 835, y: 235, biome: 'mountain', population: 1600, prosperity: 65, loyalty: 77, foodStock: 145, taxRate: 'normal', garrison: { ...emptyArmy(), infantry: 12, heavy_infantry: 6 }, recruitPool: { ...emptyArmy(), infantry: 10, crossbowmen: 4 }, governorId: null, wallsLevel: 1 },
    { id: 'frost_skerry', nameAr: 'جزيرة الصقيع الشمالية', type: 'castle', kingdomId: 'nordheim', culture: 'nordic', x: 276, y: 74, biome: 'snow', population: 2150, prosperity: 63, loyalty: 79, foodStock: 175, taxRate: 'normal', garrison: { ...emptyArmy(), infantry: 18, heavy_infantry: 16, archers: 10 }, recruitPool: { ...emptyArmy(), infantry: 8, heavy_infantry: 4 }, governorId: null, wallsLevel: 2 },
  ];

  const coastalIds = new Set([
    'port_maris',
    'sea_tower',
    'v_cove',
    'pearl_isle',
    'smuggler_haven',
    'qasr_zahir',
    'v_oasis',
    'crimson_strait',
    'frostheim',
    'v_fjords',
    'frost_skerry',
    'ordu_khan',
    'emerald_isle',
    'v_mines',
    'v_glade',
  ]);
  const islandIds = new Set(['pearl_isle', 'crimson_strait', 'smuggler_haven', 'emerald_isle', 'frost_skerry']);

  const out: Record<string, Settlement> = {};
  raw.forEach((s) => {
    const { prices, stock } = makeMarketPrices(s.biome, s.type);
    const isCoastal = coastalIds.has(s.id) || s.biome === 'coast';
    const isIsland = islandIds.has(s.id);
    const hasPort = isCoastal && (s.type !== 'village' || isIsland);
    out[s.id] = {
      ...s,
      isCoastal,
      hasPort,
      isIsland,
      isShadyPort: s.id === 'smuggler_haven',
      shipyardLevel: hasPort ? (s.type === 'city' ? 2 : 1) : 0,
      warehouseLevel: hasPort ? 1 : 0,
      harborTariffRate: s.id === 'smuggler_haven' ? 2 : 8,
      blockadedBy: null,
      portSailorsPool: hasPort ? (s.type === 'city' ? 28 : 14) : 0,
      ruinExplored: !isIsland,
      security: s.type === 'city' ? 78 : s.type === 'castle' ? 84 : 72,
      defenderMorale: 88,
      buildings: {
        walls: s.wallsLevel,
        granary: s.type === 'city' ? 2 : 1,
        market: s.type === 'city' ? 2 : 1,
        barracks: s.type === 'castle' ? 2 : 1,
      },
      commanderNameAr: `قائد حامية ${s.nameAr.split(' ').slice(-1)[0]}`,
      marketPrices: prices,
      marketStock: stock,
      underSiegeBy: null,
      siegeProgress: 0,
      gearStock: createSettlementGearStock(s.biome, s.type),
    };
  });
  return out;
}

function createInitialLords(settlements: Record<string, Settlement>): Record<string, Lord> {
  const mkArmy = (inf: number, hInf: number, arch: number, cav: number, hCav = 0, rg = 0) => ({
    ...emptyArmy(),
    infantry: inf,
    heavy_infantry: hInf,
    archers: arch,
    cavalry: cav,
    heavy_cavalry: hCav,
    royal_guard: rg,
  });

  const defs: Omit<Lord, 'hp' | 'isPrisoner'>[] = [
    { id: 'lord_aurelia_k', nameAr: 'الإمبراطور أوريليوس الرابع', titleAr: 'إمبراطور أوريليا', kingdomId: 'aurelia', familyNameAr: 'آل أوريليان', isKing: true, age: 48, combatSkill: 8, tacticsSkill: 9, leadershipSkill: 10, relation: 5, army: mkArmy(42, 26, 24, 18, 10, 12), x: settlements.aurelion.x, y: settlements.aurelion.y, targetSettlementId: 'aurelion', task: 'patrol', traitAr: 'داهية ومحنك' },
    { id: 'lord_aurelia_1', nameAr: 'القائد ماركوس فاليريوس', titleAr: 'دوق الشمس', kingdomId: 'aurelia', familyNameAr: 'آل فاليريوس', isKing: false, age: 34, combatSkill: 8, tacticsSkill: 7, leadershipSkill: 8, relation: 10, army: mkArmy(30, 18, 16, 12, 4), x: settlements.castel_sol.x, y: settlements.castel_sol.y, targetSettlementId: 'castel_sol', task: 'campaign', traitAr: 'شجاع ومقدام' },

    { id: 'lord_nord_k', nameAr: 'الملك هاكون العاصف', titleAr: 'ملك الشمال', kingdomId: 'nordheim', familyNameAr: 'آل سكولد', isKing: true, age: 44, combatSkill: 10, tacticsSkill: 7, leadershipSkill: 9, relation: 0, army: mkArmy(38, 36, 18, 8, 4), x: settlements.frostheim.x, y: settlements.frostheim.y, targetSettlementId: 'frostheim', task: 'patrol', traitAr: 'شرس في القتال' },
    { id: 'lord_nord_1', nameAr: 'اليارل أولاف الساكن', titleAr: 'حارس الجليد', kingdomId: 'nordheim', familyNameAr: 'آل أولاف', isKing: false, age: 39, combatSkill: 8, tacticsSkill: 6, leadershipSkill: 7, relation: 5, army: mkArmy(26, 22, 14, 6), x: settlements.icewatch.x, y: settlements.icewatch.y, targetSettlementId: 'icewatch', task: 'patrol', traitAr: 'عنيد لا يتراجع' },

    { id: 'lord_zahir_k', nameAr: 'السلطان سيف الدين المنصور', titleAr: 'سلطان الرمال', kingdomId: 'alzahir', familyNameAr: 'بنو الظاهر', isKing: true, age: 41, combatSkill: 8, tacticsSkill: 9, leadershipSkill: 9, relation: 12, army: mkArmy(30, 14, 24, 30, 10), x: settlements.qasr_zahir.x, y: settlements.qasr_zahir.y, targetSettlementId: 'qasr_zahir', task: 'patrol', traitAr: 'حكيم وكريم' },
    { id: 'lord_zahir_1', nameAr: 'الأمير طارق بن زياد', titleAr: 'أمير الكثبان', kingdomId: 'alzahir', familyNameAr: 'آل المنصور', isKing: false, age: 29, combatSkill: 9, tacticsSkill: 8, leadershipSkill: 7, relation: 8, army: mkArmy(20, 10, 18, 24, 6), x: settlements.dune_fort.x, y: settlements.dune_fort.y, targetSettlementId: 'dune_fort', task: 'patrol', traitAr: 'خاطف الهجمات' },

    { id: 'lord_val_k', nameAr: 'الملك ريتشارد الفالوري', titleAr: 'ملك فالور', kingdomId: 'valoria', familyNameAr: 'آل دي فالور', isKing: true, age: 46, combatSkill: 9, tacticsSkill: 8, leadershipSkill: 9, relation: 0, army: mkArmy(32, 22, 18, 18, 16), x: settlements.valenhold.x, y: settlements.valenhold.y, targetSettlementId: 'valenhold', task: 'campaign', traitAr: 'فارس متغطرس' },
    { id: 'lord_val_1', nameAr: 'السير غودفري الحديدي', titleAr: 'قائد الفرسان', kingdomId: 'valoria', familyNameAr: 'آل كليرمونت', isKing: false, age: 36, combatSkill: 8, tacticsSkill: 7, leadershipSkill: 7, relation: 4, army: mkArmy(24, 15, 12, 14, 10), x: settlements.iron_bastion.x, y: settlements.iron_bastion.y, targetSettlementId: 'iron_bastion', task: 'campaign', traitAr: 'مخلص للتاج' },

    { id: 'lord_khag_k', nameAr: 'الخاقان تيموجين الأكبر', titleAr: 'خاقان السهوب', kingdomId: 'khaganate', familyNameAr: 'عشيرة السهوب', isKing: true, age: 38, combatSkill: 9, tacticsSkill: 10, leadershipSkill: 9, relation: -5, army: mkArmy(18, 8, 22, 42, 14), x: settlements.ordu_khan.x, y: settlements.ordu_khan.y, targetSettlementId: 'ordu_khan', task: 'campaign', traitAr: 'سيد المناورات' },
    { id: 'lord_khag_1', nameAr: 'البطل باتو السريع', titleAr: 'قائد الصقور', kingdomId: 'khaganate', familyNameAr: 'عشيرة النسر', isKing: false, age: 28, combatSkill: 8, tacticsSkill: 8, leadershipSkill: 7, relation: 0, army: mkArmy(14, 6, 16, 28, 6), x: settlements.steppe_watch.x, y: settlements.steppe_watch.y, targetSettlementId: 'steppe_watch', task: 'patrol', traitAr: 'طامح للمجد' },

    { id: 'lord_sylv_k', nameAr: 'الزعيمة إيلين الحارسة', titleAr: 'حاكمة الغابات', kingdomId: 'sylvaria', familyNameAr: 'مجلس السنديان', isKing: true, age: 37, combatSkill: 7, tacticsSkill: 9, leadershipSkill: 8, relation: 15, army: mkArmy(28, 12, 45, 10), x: settlements.sylvan_heart.x, y: settlements.sylvan_heart.y, targetSettlementId: 'sylvan_heart', task: 'patrol', traitAr: 'حامية الطبيعة' },
    { id: 'lord_sylv_1', nameAr: 'القائد بريندان السهم', titleAr: 'رئيس الرماة', kingdomId: 'sylvaria', familyNameAr: 'آل غلين', isKing: false, age: 32, combatSkill: 7, tacticsSkill: 8, leadershipSkill: 7, relation: 10, army: mkArmy(20, 8, 32, 8), x: settlements.moss_keep.x, y: settlements.moss_keep.y, targetSettlementId: 'moss_keep', task: 'patrol', traitAr: 'دقيق التصويب' },

    { id: 'lord_maris_k', nameAr: 'الأمير لورينزو الملاح', titleAr: 'أمير ماريس', kingdomId: 'maris', familyNameAr: 'آل مارينو', isKing: true, age: 51, combatSkill: 6, tacticsSkill: 8, leadershipSkill: 9, relation: 18, army: mkArmy(34, 18, 30, 12), x: settlements.port_maris.x, y: settlements.port_maris.y, targetSettlementId: 'port_maris', task: 'patrol', traitAr: 'تاجر دبلوماسي' },
    { id: 'lord_maris_1', nameAr: 'القبطان فيتوريو', titleAr: 'قائد الحرس البحري', kingdomId: 'maris', familyNameAr: 'آل فيتوري', isKing: false, age: 35, combatSkill: 7, tacticsSkill: 7, leadershipSkill: 7, relation: 8, army: mkArmy(24, 12, 22, 8), x: settlements.sea_tower.x, y: settlements.sea_tower.y, targetSettlementId: 'sea_tower', task: 'patrol', traitAr: 'منضبط وحذر' },

    { id: 'lord_krag_k', nameAr: 'الملك ثورين الحديدي', titleAr: 'ملك الجبال', kingdomId: 'kragmoor', familyNameAr: 'آل كراغمور', isKing: true, age: 53, combatSkill: 9, tacticsSkill: 8, leadershipSkill: 9, relation: -2, army: mkArmy(34, 38, 22, 6, 4, 8), x: settlements.kraghold.x, y: settlements.kraghold.y, targetSettlementId: 'kraghold', task: 'campaign', traitAr: 'صلب كالصخر' },
    { id: 'lord_krag_1', nameAr: 'اللورد ديريك الصخري', titleAr: 'سيد الفوهة', kingdomId: 'kragmoor', familyNameAr: 'آل كراغ', isKing: false, age: 40, combatSkill: 8, tacticsSkill: 7, leadershipSkill: 7, relation: 0, army: mkArmy(24, 24, 16, 4), x: settlements.iron_crag.x, y: settlements.iron_crag.y, targetSettlementId: 'iron_crag', task: 'patrol', traitAr: 'عديم الرحمة' },
  ];

  const out: Record<string, Lord> = {};
  defs.forEach((d) => {
    out[d.id] = { ...d, hp: 100, isPrisoner: false };
  });
  return out;
}

export function createInitialParties(): WorldParty[] {
  return [
    {
      id: 'bandit_forest',
      nameAr: 'قطاع طرق الغابات (ذئاب السنديان)',
      kind: 'bandits',
      banditVariant: 'forest',
      leaderNameAr: 'الذئب الأشهب',
      bountyGold: 220,
      kingdomId: null,
      x: 295,
      y: 495,
      targetX: 255,
      targetY: 455,
      army: { ...emptyArmy(), infantry: 8, archers: 9 },
      goldLoot: 210,
      foodLoot: 18,
    },
    {
      id: 'bandit_mountain',
      nameAr: 'لصوص الجبال (قطّاع الممرات)',
      kind: 'bandits',
      banditVariant: 'mountain',
      leaderNameAr: 'تورغ الصخري',
      bountyGold: 280,
      kingdomId: null,
      x: 625,
      y: 285,
      targetX: 660,
      targetY: 240,
      army: { ...emptyArmy(), infantry: 11, heavy_infantry: 4, archers: 5 },
      goldLoot: 270,
      foodLoot: 16,
    },
    {
      id: 'bandit_steppe',
      nameAr: 'لصوص السهوب (فرسان السلب)',
      kind: 'bandits',
      banditVariant: 'steppe',
      leaderNameAr: 'نويان السهوب',
      bountyGold: 260,
      kingdomId: null,
      x: 785,
      y: 430,
      targetX: 740,
      targetY: 455,
      army: { ...emptyArmy(), cavalry: 10, archers: 6 },
      goldLoot: 255,
      foodLoot: 16,
    },
    {
      id: 'bandit_desert',
      nameAr: 'لصوص الصحراء (عقارب الرمال)',
      kind: 'bandits',
      banditVariant: 'desert',
      leaderNameAr: 'صقر الكثبان',
      bountyGold: 250,
      kingdomId: null,
      x: 425,
      y: 525,
      targetX: 485,
      targetY: 585,
      army: { ...emptyArmy(), infantry: 7, cavalry: 7, archers: 4 },
      goldLoot: 245,
      foodLoot: 15,
    },
    {
      id: 'smuggler_1',
      nameAr: 'سفينة المهربين (شبح المرجان)',
      kind: 'smugglers',
      banditVariant: 'smuggler',
      leaderNameAr: 'المهرب دانتي',
      bountyGold: 340,
      kingdomId: null,
      x: 105,
      y: 560,
      targetX: 185,
      targetY: 626,
      army: { ...emptyArmy(), infantry: 11, crossbowmen: 8 },
      ships: { ...emptyFleet(), scout_ship: 1, merchant_ship: 1 },
      goldLoot: 460,
      foodLoot: 24,
    },
    {
      id: 'caravan_1',
      nameAr: 'قافلة ماريس التجارية',
      kind: 'caravan',
      kingdomId: 'maris',
      x: 220,
      y: 395,
      targetX: 500,
      targetY: 345,
      army: { ...emptyArmy(), infantry: 10, crossbowmen: 6 },
      goldLoot: 450,
      foodLoot: 30,
    },
    {
      id: 'caravan_2',
      nameAr: 'قافلة الحرير الظاهرية',
      kind: 'caravan',
      kingdomId: 'alzahir',
      x: 520,
      y: 525,
      targetX: 500,
      targetY: 345,
      army: { ...emptyArmy(), infantry: 8, cavalry: 6 },
      goldLoot: 480,
      foodLoot: 32,
    },
    {
      id: 'sea_caravan_west',
      nameAr: 'قافلة بحرية (تجارة اللؤلؤ)',
      kind: 'sea_caravan',
      kingdomId: 'maris',
      x: 92,
      y: 320,
      targetX: 68,
      targetY: 215,
      army: { ...emptyArmy(), infantry: 10, crossbowmen: 8 },
      ships: { ...emptyFleet(), merchant_ship: 2 },
      goldLoot: 640,
      foodLoot: 38,
    },
    {
      id: 'sea_caravan_south',
      nameAr: 'قافلة بحرية (سفن التوابل)',
      kind: 'sea_caravan',
      kingdomId: 'alzahir',
      x: 540,
      y: 635,
      targetX: 700,
      targetY: 622,
      army: { ...emptyArmy(), infantry: 12, archers: 8 },
      ships: { ...emptyFleet(), merchant_ship: 2, scout_ship: 1 },
      goldLoot: 720,
      foodLoot: 42,
    },
    {
      id: 'pirate_west',
      nameAr: 'أسطول القرصان الأحمر',
      kind: 'pirates',
      banditVariant: 'coastal_pirate',
      leaderNameAr: 'القرصان الأحمر بارباروس',
      bountyGold: 480,
      kingdomId: null,
      x: 78,
      y: 350,
      targetX: 95,
      targetY: 505,
      army: { ...emptyArmy(), infantry: 14, archers: 10, crossbowmen: 4 },
      ships: { ...emptyFleet(), transport_cog: 1, war_galley: 1 },
      goldLoot: 620,
      foodLoot: 28,
    },
    {
      id: 'pirate_south',
      nameAr: 'قراصنة بحر الجنوب',
      kind: 'pirates',
      banditVariant: 'coastal_pirate',
      leaderNameAr: 'الأمير الأسود مورغان',
      bountyGold: 560,
      kingdomId: null,
      x: 365,
      y: 648,
      targetX: 615,
      targetY: 648,
      army: { ...emptyArmy(), infantry: 16, archers: 12 },
      ships: { ...emptyFleet(), scout_ship: 1, war_galley: 1 },
      goldLoot: 680,
      foodLoot: 30,
    },
    {
      id: 'pirate_east',
      nameAr: 'قراصنة بحر الزمرد',
      kind: 'pirates',
      banditVariant: 'coastal_pirate',
      leaderNameAr: 'كابتن السيف الأعوج',
      bountyGold: 520,
      kingdomId: null,
      x: 915,
      y: 350,
      targetX: 926,
      targetY: 495,
      army: { ...emptyArmy(), infantry: 15, archers: 9, heavy_infantry: 3 },
      ships: { ...emptyFleet(), war_galley: 1, transport_cog: 1 },
      goldLoot: 650,
      foodLoot: 30,
    },
    {
      id: 'patrol_maris',
      nameAr: 'دورية خفر سواحل ماريس',
      kind: 'naval_patrol',
      leaderNameAr: 'الأدميرال فيتوريو',
      kingdomId: 'maris',
      x: 112,
      y: 465,
      targetX: 85,
      targetY: 290,
      army: { ...emptyArmy(), infantry: 16, crossbowmen: 16, heavy_infantry: 6 },
      ships: { ...emptyFleet(), scout_ship: 1, war_galley: 2 },
      goldLoot: 780,
      foodLoot: 40,
    },
    {
      id: 'fleet_nord',
      nameAr: 'أسطول غزاة الشمال الملكي',
      kind: 'war_fleet',
      leaderNameAr: 'الأدميرال راغنار',
      kingdomId: 'nordheim',
      x: 245,
      y: 90,
      targetX: 745,
      targetY: 95,
      army: { ...emptyArmy(), infantry: 18, heavy_infantry: 14, archers: 8 },
      ships: { ...emptyFleet(), transport_cog: 1, war_galley: 2, war_galleon: 1 },
      goldLoot: 840,
      foodLoot: 35,
    },
  ];
}

export function createInitialHideouts(): Hideout[] {
  return [
    {
      id: 'hideout_pirate_west',
      nameAr: 'مخبأ خليج الجماجم',
      kind: 'pirate_cove',
      x: 55,
      y: 236,
      leaderNameAr: 'زعيم القراصنة كاسر الموج',
      bountyGold: 750,
      army: { ...emptyArmy(), infantry: 18, archers: 12, heavy_infantry: 4 },
      ships: { ...emptyFleet(), war_galley: 1, scout_ship: 1 },
      discovered: true,
      clearedUntilDay: 0,
    },
    {
      id: 'hideout_smuggler_south',
      nameAr: 'وكر مهربي الضباب',
      kind: 'smuggler_cove',
      x: 170,
      y: 642,
      leaderNameAr: 'الأفعى البحرية',
      bountyGold: 620,
      army: { ...emptyArmy(), infantry: 14, crossbowmen: 12 },
      ships: { ...emptyFleet(), merchant_ship: 1, scout_ship: 1 },
      discovered: true,
      clearedUntilDay: 0,
    },
    {
      id: 'hideout_forest_camp',
      nameAr: 'معسكر قطاع طرق الغابة',
      kind: 'forest_camp',
      x: 295,
      y: 495,
      leaderNameAr: 'روبن الدامي',
      bountyGold: 420,
      army: { ...emptyArmy(), infantry: 12, archers: 14 },
      discovered: true,
      clearedUntilDay: 0,
    },
    {
      id: 'hideout_mountain_lair',
      nameAr: 'كهف لصوص الجبال',
      kind: 'mountain_lair',
      x: 695,
      y: 195,
      leaderNameAr: 'غاروك الحجري',
      bountyGold: 520,
      army: { ...emptyArmy(), infantry: 14, heavy_infantry: 8, crossbowmen: 6 },
      discovered: true,
      clearedUntilDay: 0,
    },
    {
      id: 'hideout_desert_den',
      nameAr: 'واحة لصوص الصحراء',
      kind: 'desert_den',
      x: 430,
      y: 590,
      leaderNameAr: 'عقاب الرمال',
      bountyGold: 480,
      army: { ...emptyArmy(), infantry: 10, cavalry: 10, archers: 8 },
      discovered: true,
      clearedUntilDay: 0,
    },
    {
      id: 'ruin_emerald_east',
      nameAr: 'أطلال الجزيرة المنسيّة',
      kind: 'abandoned_ruin',
      x: 942,
      y: 486,
      leaderNameAr: 'حراس الأطلال القدماء',
      bountyGold: 850,
      army: { ...emptyArmy(), heavy_infantry: 10, archers: 10, infantry: 12 },
      ships: { ...emptyFleet(), scout_ship: 1 },
      discovered: false,
      clearedUntilDay: 0,
    },
  ];
}

export function createInitialShipwrecks(): Shipwreck[] {
  return [
    {
      id: 'wreck_initial_1',
      nameAr: 'حطام سفينة تجارية غارقة',
      x: 112,
      y: 545,
      goldLoot: 320,
      woodLoot: 14,
      foodLoot: 18,
      createdDay: 1,
    },
    {
      id: 'wreck_initial_2',
      nameAr: 'حطام قادس قرصنة قديم',
      x: 635,
      y: 638,
      goldLoot: 410,
      woodLoot: 18,
      foodLoot: 12,
      salvageShipType: 'scout_ship',
      createdDay: 1,
    },
  ];
}

export const GEAR_CATALOG: Array<Omit<InventoryItem, 'id' | 'quantity'>> = [
  // Head (Helmets)
  { defId: 'helm_leather', nameAr: 'خوذة جلدية خفيفة', category: 'armor', slot: 'head', rarity: 'common', weight: 1.5, basePrice: 120, armor: 8, tier: 1, colorHex: '#6b4c32', descriptionAr: 'خوذة استطلاع خفيفة تحفظ الرأس وتمنح حرية حركة كاملة.' },
  { defId: 'helm_mail', nameAr: 'خوذة سلسلة حديدية', category: 'armor', slot: 'head', rarity: 'fine', weight: 2.6, basePrice: 320, armor: 16, tier: 2, colorHex: '#9aa4b2', descriptionAr: 'خوذة حرب مبطنة بزرد متين ترد ضربات السيوف والسهام.' },
  { defId: 'helm_knight', nameAr: 'خوذة فارس فالوري مغلقة', category: 'armor', slot: 'head', rarity: 'masterwork', weight: 3.4, basePrice: 690, armor: 26, tier: 3, colorHex: '#cbd5e1', descriptionAr: 'خوذة فرسان مصقولة بقناع فولاذي وشعار ملكي مهيب.' },
  { defId: 'helm_imperial', nameAr: 'تاج الحرب الإمبراطوري المذهب', category: 'armor', slot: 'head', rarity: 'legendary', weight: 3.1, basePrice: 1350, armor: 34, tier: 4, colorHex: '#e2b857', descriptionAr: 'خوذة أباطرة أوريليا المرصعة بالذهب والريش القرمزي.' },

  // Body (Armor & Tunics)
  { defId: 'armor_leather', nameAr: 'سترة جلدية مبطنة', category: 'armor', slot: 'body', rarity: 'common', weight: 4.5, basePrice: 180, armor: 14, tier: 1, colorHex: '#5c4028', descriptionAr: 'لباس سفر جلدي يقي من الرياح وضربات النصال الخفيفة.' },
  { defId: 'armor_chainmail', nameAr: 'درع زردي مقوى', category: 'armor', slot: 'body', rarity: 'fine', weight: 8.5, basePrice: 520, armor: 28, tier: 2, colorHex: '#8996a8', descriptionAr: 'درع حلقات حديدية منسوجة باحتراف يعتمد عليه قادة الكتائب.' },
  { defId: 'armor_plate', nameAr: 'درع صفائح فولاذي', category: 'armor', slot: 'body', rarity: 'masterwork', weight: 12.2, basePrice: 1120, armor: 42, tier: 3, colorHex: '#b4c2d4', descriptionAr: 'درع صفائح كامل ينزلق عنه السهم والرمح في قلب المعركة.' },
  { defId: 'armor_royal', nameAr: 'درع الحرس الملكي المذهب', category: 'armor', slot: 'body', rarity: 'legendary', weight: 13.0, basePrice: 2200, armor: 56, tier: 4, colorHex: '#d4a843', descriptionAr: 'درع نخبوي نادر بنقوش ذهبية يمنح صاحبه حصانة فائقة.' },

  // Hands (Gloves & Gauntlets)
  { defId: 'hands_leather', nameAr: 'قفازات جلدية متينة', category: 'armor', slot: 'hands', rarity: 'common', weight: 0.6, basePrice: 85, armor: 4, tier: 1, colorHex: '#614329', descriptionAr: 'قفازات ركوب وقتال تزيد إحكام قبضة السلاح واللجام.' },
  { defId: 'hands_mail', nameAr: 'قفازات زردية مدرعة', category: 'armor', slot: 'hands', rarity: 'fine', weight: 1.1, basePrice: 240, armor: 10, tier: 2, colorHex: '#919eab', descriptionAr: 'قفازات مبطنة بسلاسل فولاذية لحماية الرسغ والأصابع.' },
  { defId: 'hands_plate', nameAr: 'قفازات فولاذية مفصلية', category: 'armor', slot: 'hands', rarity: 'masterwork', weight: 1.6, basePrice: 510, armor: 16, tier: 3, colorHex: '#cad4e0', descriptionAr: 'قفازات فرسان مصفحة تتيح الضرب الثقيل دون خطر على اليد.' },

  // Legs (Boots & Greaves)
  { defId: 'legs_boots', nameAr: 'حذاء سفر جلدي', category: 'armor', slot: 'legs', rarity: 'common', weight: 1.2, basePrice: 95, armor: 5, tier: 1, colorHex: '#4f3722', descriptionAr: 'أحذية مسافات طويلة صالحة للمسير الجبلي والصحراوي.' },
  { defId: 'legs_splint', nameAr: 'جزمات فرسان مقواة', category: 'armor', slot: 'legs', rarity: 'fine', weight: 2.2, basePrice: 290, armor: 12, tier: 2, colorHex: '#7d8896', descriptionAr: 'جزمات ركوب الخيل المدعمة بصفائح حديدية عند الساق.' },
  { defId: 'legs_plate', nameAr: 'دروع ساق فولاذية', category: 'armor', slot: 'legs', rarity: 'masterwork', weight: 3.0, basePrice: 580, armor: 19, tier: 3, colorHex: '#c2cddb', descriptionAr: 'صفائح ساق مصقولة تحمي الفارس أثناء اختراق خطوط المشاة.' },

  // Weapons (Swords, Axes, Spears, Bows, Crossbows, Shields)
  { defId: 'wpn_sword_iron', nameAr: 'سيف حديدي بسيط', category: 'weapon', slot: 'weapon1', weaponKind: 'sword', rarity: 'common', weight: 1.8, basePrice: 140, damage: 22, speed: 92, tier: 1, colorHex: '#9ca3af', descriptionAr: 'سيف مشاة متوازن صالح للاشتباك السريع والدفاع.' },
  { defId: 'wpn_sword_knight', nameAr: 'سيف الفرسان المصقول', category: 'weapon', slot: 'weapon1', weaponKind: 'sword', rarity: 'fine', weight: 2.1, basePrice: 440, damage: 34, speed: 95, tier: 2, colorHex: '#cbd5e1', descriptionAr: 'نصل طويل متقن الصنع يخترق الدروع الجلدية والزردية.' },
  { defId: 'wpn_sword_damascus', nameAr: 'سيف دمشقي نادر', category: 'weapon', slot: 'weapon1', weaponKind: 'sword', rarity: 'legendary', weight: 1.9, basePrice: 1450, damage: 52, speed: 102, tier: 4, colorHex: '#e2e8f0', descriptionAr: 'فولاذ مموج خارق الحدة والسرعة صنع في أرقى الورش الملكية.' },
  { defId: 'wpn_axe_nord', nameAr: 'فأس محارب الشمال', category: 'weapon', slot: 'weapon1', weaponKind: 'axe', rarity: 'fine', weight: 2.9, basePrice: 390, damage: 38, speed: 82, tier: 2, colorHex: '#94a3b8', descriptionAr: 'فأس ثقيلة تحطم التروس الخشبية وتشق صفوف المشاة.' },
  { defId: 'wpn_axe_heavy', nameAr: 'فأس القتال الإمبراطورية', category: 'weapon', slot: 'weapon1', weaponKind: 'axe', rarity: 'masterwork', weight: 3.6, basePrice: 820, damage: 49, speed: 78, tier: 3, colorHex: '#cbd5e1', descriptionAr: 'فأس مزدوجة النصل ذات قوة صدمة مدمرة ضد المدرعين.' },
  { defId: 'wpn_spear_lance', nameAr: 'رمح الفرسان الطويل', category: 'weapon', slot: 'weapon2', weaponKind: 'spear', rarity: 'fine', weight: 2.5, basePrice: 360, damage: 32, speed: 86, tier: 2, colorHex: '#a16207', descriptionAr: 'رمح طويل مثالي لهجمات الصدمة من فوق صهوة الجواد.' },
  { defId: 'wpn_bow_hunt', nameAr: 'قوس الصيد الخشبي', category: 'weapon', slot: 'weapon2', weaponKind: 'bow', rarity: 'common', weight: 1.2, basePrice: 185, damage: 24, speed: 90, tier: 1, colorHex: '#854d0e', descriptionAr: 'قوس مرن يصيب الأهداف البعيدة برماية متتابعة.' },
  { defId: 'wpn_bow_composite', nameAr: 'قوس الغابات المركب', category: 'weapon', slot: 'weapon2', weaponKind: 'bow', rarity: 'masterwork', weight: 1.4, basePrice: 680, damage: 40, speed: 94, tier: 3, colorHex: '#713f12', descriptionAr: 'قوس مركب من القرون والأخشاب النادرة بمدى وقوة اختراق عالية.' },
  { defId: 'wpn_crossbow_maris', nameAr: 'نشاب ماريس الثقيل', category: 'weapon', slot: 'weapon2', weaponKind: 'crossbow', rarity: 'masterwork', weight: 3.2, basePrice: 740, damage: 48, speed: 74, tier: 3, colorHex: '#475569', descriptionAr: 'نشاب فولاذي يخترق صفائح الفرسان من مسافة بعيدة.' },
  { defId: 'wpn_shield_round', nameAr: 'ترس خشبي مقوى', category: 'weapon', slot: 'weapon3', weaponKind: 'shield', rarity: 'common', weight: 2.8, basePrice: 150, armor: 14, tier: 1, colorHex: '#7c4a26', descriptionAr: 'ترس دائري بقلب حديدي يصد السهام والضربات المباشرة.' },
  { defId: 'wpn_shield_knight', nameAr: 'ترس الفرسان الملكي', category: 'weapon', slot: 'weapon3', weaponKind: 'shield', rarity: 'masterwork', weight: 3.4, basePrice: 540, armor: 28, tier: 3, colorHex: '#b45309', descriptionAr: 'ترس كبير مكسو بالحديد وشعار النبلاء لحماية فائقة في الحصارات.' },

  // Horses
  { defId: 'horse_mule', nameAr: 'مهر سفر متواضع', category: 'horse', slot: 'horse', rarity: 'common', weight: 0, basePrice: 160, speed: 42, capacityBonus: 45, tier: 1, colorHex: '#785032', descriptionAr: 'جواد سفر هادئ يزيد سعة الحمولة ويساعد على التنقل اليومي.' },
  { defId: 'horse_pack', nameAr: 'حصان قوافل تجاري', category: 'horse', slot: 'horse', rarity: 'fine', weight: 0, basePrice: 310, speed: 38, capacityBonus: 130, tier: 2, colorHex: '#926740', descriptionAr: 'حصان قوي البنية يضاعف سعة المخزون لنقل البضائع والحديد.' },
  { defId: 'horse_steppe', nameAr: 'حصان السهوب السريع', category: 'horse', slot: 'horse', rarity: 'fine', weight: 0, basePrice: 480, speed: 68, capacityBonus: 55, tier: 2, colorHex: '#a87d4f', descriptionAr: 'جواد سريع المناورة يعطي سرعة انطلاق عالية في الميدان والخريطة.' },
  { defId: 'horse_arabian', nameAr: 'فرس الصحراء الأصيل', category: 'horse', slot: 'horse', rarity: 'masterwork', weight: 0, basePrice: 920, speed: 78, capacityBonus: 65, tier: 3, colorHex: '#f1ede4', descriptionAr: 'جواد عربي أبيض فائق السرعة والتحمل في المعارك الطويلة.' },
  { defId: 'horse_charger', nameAr: 'جواد الحرب الفالوري المدرع', category: 'horse', slot: 'horse', rarity: 'legendary', weight: 0, basePrice: 1650, speed: 66, armor: 22, capacityBonus: 95, tier: 4, colorHex: '#2f2924', descriptionAr: 'أضخم خيول المعارك، يقتحم تشكيلات العدو دون خوف.' },

  // Saddles
  { defId: 'saddle_leather', nameAr: 'سرج سفر جلدي', category: 'saddle', slot: 'saddle', rarity: 'common', weight: 2.0, basePrice: 130, armor: 4, capacityBonus: 35, tier: 1, colorHex: '#5c3c24', descriptionAr: 'سرج متين بحقائب جانبية يزيد سعة الحمولة أثناء الترحال.' },
  { defId: 'saddle_cavalry', nameAr: 'سرج فرسان مقوى', category: 'saddle', slot: 'saddle', rarity: 'fine', weight: 3.4, basePrice: 390, armor: 12, speed: 6, capacityBonus: 50, tier: 2, colorHex: '#7c2d12', descriptionAr: 'سرج حرب يثبت الفارس عند الالتحام ويضيف سرعة وحماية.' },
  { defId: 'saddle_barding', nameAr: 'غطاء وسرج حرب فولاذي', category: 'saddle', slot: 'saddle', rarity: 'legendary', weight: 5.5, basePrice: 1050, armor: 26, speed: 4, capacityBonus: 60, tier: 4, colorHex: '#94a3b8', descriptionAr: 'درع كامل لصدر الجواد ورأسه مع سرج ملكي مبطن.' },
];

export function createGearItem(defId: string, quantity = 1): InventoryItem {
  const def = GEAR_CATALOG.find((g) => g.defId === defId) || GEAR_CATALOG[0];
  return {
    ...def,
    id: `item_${def.defId}_${Math.random().toString(36).slice(2, 8)}`,
    quantity,
  };
}

export function createStarterEquippedGear(
  background: BackgroundId,
  culture: CultureId
): EquippedGear {
  const isKnight = background === 'knight';
  const isNoble = background === 'noble';
  const isMerc = background === 'mercenary';
  return {
    head: isKnight || isNoble ? createGearItem('helm_mail') : createGearItem('helm_leather'),
    body: isKnight || isNoble ? createGearItem('armor_chainmail') : createGearItem('armor_leather'),
    hands: createGearItem('hands_leather'),
    legs: isKnight ? createGearItem('legs_splint') : createGearItem('legs_boots'),
    weapon1: isKnight || isNoble ? createGearItem('wpn_sword_knight') : isMerc ? createGearItem('wpn_axe_nord') : createGearItem('wpn_sword_iron'),
    weapon2: culture === 'woodland' || isMerc ? createGearItem('wpn_bow_hunt') : createGearItem('wpn_spear_lance'),
    weapon3: createGearItem('wpn_shield_round'),
    weapon4: null,
    horse: isKnight || isNoble ? createGearItem('horse_steppe') : createGearItem('horse_mule'),
    saddle: createGearItem('saddle_leather'),
  };
}

export function createSettlementGearStock(
  biome: Settlement['biome'],
  type: Settlement['type']
): InventoryItem[] {
  const poolIds =
    type === 'city'
      ? [
          'helm_leather', 'helm_mail', 'helm_knight',
          'armor_leather', 'armor_chainmail', 'armor_plate',
          'hands_leather', 'hands_mail', 'legs_boots', 'legs_splint',
          'wpn_sword_iron', 'wpn_sword_knight', 'wpn_axe_nord', 'wpn_spear_lance',
          'wpn_bow_hunt', 'wpn_crossbow_maris', 'wpn_shield_round', 'wpn_shield_knight',
          'horse_mule', 'horse_pack', 'horse_steppe', 'saddle_leather', 'saddle_cavalry',
        ]
      : type === 'castle'
      ? [
          'helm_mail', 'helm_knight', 'armor_chainmail', 'armor_plate',
          'hands_mail', 'hands_plate', 'legs_splint', 'legs_plate',
          'wpn_sword_knight', 'wpn_axe_heavy', 'wpn_spear_lance', 'wpn_shield_knight',
          'horse_charger', 'saddle_cavalry', 'saddle_barding',
        ]
      : [
          'helm_leather', 'armor_leather', 'hands_leather', 'legs_boots',
          'wpn_sword_iron', 'wpn_bow_hunt', 'wpn_shield_round', 'horse_mule', 'horse_pack', 'saddle_leather',
        ];

  const items = poolIds.map((id) => createGearItem(id, 1));
  if (biome === 'desert') items.push(createGearItem('horse_arabian', 1), createGearItem('wpn_sword_damascus', 1));
  if (biome === 'mountain') items.push(createGearItem('armor_royal', 1), createGearItem('wpn_axe_heavy', 1));
  if (biome === 'forest') items.push(createGearItem('wpn_bow_composite', 1));
  if (biome === 'temperate' && type === 'city') items.push(createGearItem('helm_imperial', 1));
  return items;
}

export function computeCarryCapacity(player: PlayerCharacter): number {
  const base = 135;
  const skillBonus = (player.skills?.stewardship || 2) * 14 + (player.skills?.survival || 2) * 6;
  const eqHorse = player.equippedGear?.horse?.capacityBonus || 0;
  const eqSaddle = player.equippedGear?.saddle?.capacityBonus || 0;
  const packHorses = (player.inventory?.horses || 0) * 35;
  const bagHorses = (player.bagItems || [])
    .filter((i) => i.category === 'horse')
    .reduce((sum, h) => sum + (h.capacityBonus || 40) * h.quantity * 0.5, 0);
  return Math.round(base + skillBonus + eqHorse + eqSaddle + packHorses + bagHorses);
}

export function computeInventoryWeight(player: PlayerCharacter): number {
  let w = 0;
  if (player.inventory) {
    (Object.keys(player.inventory) as TradeGoodId[]).forEach((g) => {
      const qty = player.inventory[g] || 0;
      const gw = TRADE_GOODS[g]?.weight ?? 1;
      w += qty * gw;
    });
  }
  (player.bagItems || []).forEach((it) => {
    w += (it.weight || 0) * (it.quantity || 1);
  });
  return Math.round(w * 10) / 10;
}

export function syncLegacyEquipmentFromGear(
  gear: EquippedGear,
  prev: PlayerEquipment
): PlayerEquipment {
  const bestWeapon = [gear.weapon1, gear.weapon2, gear.weapon3, gear.weapon4]
    .filter((w): w is InventoryItem => Boolean(w && w.weaponKind !== 'shield'))
    .sort((a, b) => (b.damage || 0) - (a.damage || 0))[0];
  const armorTier = Math.max(
    1,
    gear.body?.tier || 1,
    gear.head?.tier ? Math.min(4, gear.head.tier) : 1
  );
  return {
    weaponTier: bestWeapon?.tier || prev.weaponTier || 1,
    weaponNameAr: bestWeapon?.nameAr || prev.weaponNameAr,
    armorTier,
    armorNameAr: gear.body?.nameAr || prev.armorNameAr,
    horseTier: gear.horse?.tier || prev.horseTier || 1,
    horseNameAr: gear.horse?.nameAr || prev.horseNameAr,
    winterGear: prev.winterGear,
  };
}

export const ROYAL_DECREES: Array<{
  id: RoyalDecreeId;
  titleAr: string;
  effectAr: string;
  enactCost: number;
  dailyNoteAr: string;
}> = [
  {
    id: 'war_tax',
    titleAr: 'مرسوم ضريبة الحرب الاستثنائية',
    effectAr: '+240 دينار يومياً لخزينتك مقابل انخفاض طفيف في ولاء المدن.',
    enactCost: 600,
    dailyNoteAr: '+240د يومياً / -0.5 ولاء',
  },
  {
    id: 'caravan_charter',
    titleAr: 'ميثاق حماية القوافل الملكي',
    effectAr: 'ازدهار أسرع للمدن +160 دينار يومياً من الرسوم التجارية.',
    enactCost: 750,
    dailyNoteAr: '+160د يومياً / +0.4 ازدهار',
  },
  {
    id: 'peasant_levy',
    titleAr: 'قانون التجنيد الإلزامي العام',
    effectAr: 'مضاعفة تدفق المجندين وتقليل تكلفة التجنيد والحاميات.',
    enactCost: 850,
    dailyNoteAr: '+2 مجند يومياً في أراضيك',
  },
  {
    id: 'noble_amnesty',
    titleAr: 'عفو النبلاء واستمالة البيوت',
    effectAr: 'تحسين تدريجي في علاقات اللوردات ورفع ولاء المستوطنات.',
    enactCost: 700,
    dailyNoteAr: '+1 علاقة / +0.6 ولاء يومياً',
  },
  {
    id: 'royal_bank',
    titleAr: 'تأسيس الخزانة المصرفية الملكية',
    effectAr: 'استثمار مدخرات البنك الملكي بعائد مركب +2% كل 5 أيام.',
    enactCost: 1100,
    dailyNoteAr: '+2% أرباح بنكية كل 5 أيام',
  },
];

export const ROYAL_TITLES: Array<{
  id: RoyalTitleId;
  nameAr: string;
  bonusAr: string;
  requirementAr: string;
}> = [
  { id: 'none', nameAr: 'بلا لقب رسمي', bonusAr: 'المسار الحر المفتوح', requirementAr: 'متاح منذ البداية' },
  { id: 'conqueror', nameAr: 'الفاتح الأعظم', bonusAr: '+15% قوة المعنويات وهيبة القادة', requirementAr: 'تحقيق 2 حصار ناجح أو 6 معارك' },
  { id: 'just', nameAr: 'الملك العادل', bonusAr: '+2 ولاء إضافي يومياً لمدنك', requirementAr: 'امتلاك 80+ شهرة ومستوطنة واحدة' },
  { id: 'unifier', nameAr: 'موحد الممالك', bonusAr: '+20% عوائد الضرائب والتحالفات', requirementAr: 'امتلاك 4 مستوطنات فأكثر' },
  { id: 'sea_lord', nameAr: 'حامي البحار السبع', bonusAr: '+18% سرعة وقوة الإغارة البحرية', requirementAr: 'إغراق 2 قراصنة أو امتلاك 3 سفن' },
  { id: 'iron_crown', nameAr: 'صاحب التاج الحديدي', bonusAr: 'تخفيض رواتب الحرس الملكي والفرسان', requirementAr: 'بلوغ رتبة ملك أو إمبراطور' },
];

export function createInitialCompanions(): Companion[] {
  return [
    {
      id: 'comp_physician_1',
      nameAr: 'الحكيم ابن سينا الدمشقي',
      role: 'physician',
      roleLabelAr: 'طبيب شخصي',
      traitAr: 'عالم بالأعشاب والجراحة',
      backstoryAr: 'ترك بلاط الجنوب بحثاً عن قائد يقدّر العلم ويحفظ أرواح جنوده من الطاعون والجراح.',
      homeSettlementId: 'qasr_zahir',
      hireCost: 420,
      dailyWage: 14,
      skillLevel: 6,
      loyalty: 74,
      combatPower: 22,
      isHired: false,
      assignedGovernorSettlementId: null,
      assignedSquadId: null,
    },
    {
      id: 'comp_advisor_1',
      nameAr: 'الوزير غايوس الأوريلي',
      role: 'advisor',
      roleLabelAr: 'مستشار سياسي',
      traitAr: 'داهية دبلوماسي مخضرم',
      backstoryAr: 'خدم في مجلس الشيوخ الأوريلي عشرين عاماً، ويعرف أسرار اللوردات ونقاط ضعف الملوك.',
      homeSettlementId: 'aurelion',
      hireCost: 560,
      dailyWage: 18,
      skillLevel: 7,
      loyalty: 68,
      combatPower: 25,
      isHired: false,
      assignedGovernorSettlementId: null,
      assignedSquadId: null,
    },
    {
      id: 'comp_commander_1',
      nameAr: 'القائد سير إريك الفالوري',
      role: 'commander',
      roleLabelAr: 'قائد عسكري مرافق',
      traitAr: 'أسد المعارك والميادين',
      backstoryAr: 'فارس متمرس خاض ثلاثين مواجهة، بارع في قيادة كتائب الفرسان والمشاة في الميدان ثلاثي الأبعاد.',
      homeSettlementId: 'valenhold',
      hireCost: 620,
      dailyWage: 22,
      skillLevel: 8,
      loyalty: 76,
      combatPower: 68,
      isHired: false,
      assignedGovernorSettlementId: null,
      assignedSquadId: null,
    },
    {
      id: 'comp_blacksmith_1',
      nameAr: 'الأستاذ دورين الحداد',
      role: 'blacksmith',
      roleLabelAr: 'حداد خاص',
      traitAr: 'صانع فولاذ الجبال الأسود',
      backstoryAr: 'يحول الحديد الخام إلى أسلحة ودروع نادرة في المعسكرات، ويصون تجهيز جيشك يومياً.',
      homeSettlementId: 'kraghold',
      hireCost: 480,
      dailyWage: 15,
      skillLevel: 7,
      loyalty: 75,
      combatPower: 42,
      isHired: false,
      assignedGovernorSettlementId: null,
      assignedSquadId: null,
    },
    {
      id: 'comp_merchant_1',
      nameAr: 'التاجر ماركو الماريسي',
      role: 'merchant',
      roleLabelAr: 'تاجر خاص',
      traitAr: 'خبير الأسواق والبورصات',
      backstoryAr: 'يدير صفقات الحرير والحديد ويدر أرباحاً يومية ثابتة لقافلتك أو مدنك التي يحكمها.',
      homeSettlementId: 'port_maris',
      hireCost: 450,
      dailyWage: 12,
      skillLevel: 7,
      loyalty: 70,
      combatPower: 24,
      isHired: false,
      assignedGovernorSettlementId: null,
      assignedSquadId: null,
    },
    {
      id: 'comp_spy_1',
      nameAr: 'همسة الظلال سيلين',
      role: 'spy',
      roleLabelAr: 'جاسوس',
      traitAr: 'عينا القصر وأذناه الخفية',
      backstoryAr: 'تتسلل إلى قلاع الأعداء لكشف خطط الانقلابات وتخريب مؤن الحاميات قبل الحصار.',
      homeSettlementId: 'sylvan_heart',
      hireCost: 540,
      dailyWage: 17,
      skillLevel: 8,
      loyalty: 66,
      combatPower: 38,
      isHired: false,
      assignedGovernorSettlementId: null,
      assignedSquadId: null,
    },
    {
      id: 'comp_bodyguard_1',
      nameAr: 'العملاق أولف الحديدي',
      role: 'bodyguard',
      roleLabelAr: 'حارس شخصي',
      traitAr: 'درع حي لا يلين',
      backstoryAr: 'يقف إلى جانبك شخصياً في كل معركة ثلاثية الأبعاد ليحميك من الغدر ويفتك بالمهاجمين.',
      homeSettlementId: 'frostheim',
      hireCost: 590,
      dailyWage: 20,
      skillLevel: 8,
      loyalty: 82,
      combatPower: 76,
      isHired: false,
      assignedGovernorSettlementId: null,
      assignedSquadId: null,
    },
    {
      id: 'comp_admiral_1',
      nameAr: 'الربان حسام الدين العاصف',
      role: 'admiral',
      roleLabelAr: 'قائد أسطول',
      traitAr: 'سيد الرياح والملاحات البحرية',
      backstoryAr: 'يرفع سرعة السفن في أعالي البحار ويضبط معنويات البحارة خلال العواصف والاقتحامات.',
      homeSettlementId: 'pearl_isle',
      hireCost: 560,
      dailyWage: 18,
      skillLevel: 8,
      loyalty: 76,
      combatPower: 52,
      isHired: false,
      assignedGovernorSettlementId: null,
      assignedSquadId: null,
    },
    {
      id: 'comp_commander_2',
      nameAr: 'الفارس باتور السهوبي',
      role: 'commander',
      roleLabelAr: 'قائد عسكري مرافق',
      traitAr: 'رامي السهام فوق الصهوات',
      backstoryAr: 'قائد فرسان سريع الحركة يجيد تطويق العدو والمناورة في القتال المفتوح.',
      homeSettlementId: 'ordu_khan',
      hireCost: 510,
      dailyWage: 17,
      skillLevel: 7,
      loyalty: 72,
      combatPower: 62,
      isHired: false,
      assignedGovernorSettlementId: null,
      assignedSquadId: null,
    },
    {
      id: 'comp_bodyguard_2',
      nameAr: 'الحارسة زينب الشهباء',
      role: 'bodyguard',
      roleLabelAr: 'حارس شخصي',
      traitAr: 'نصل الرمال السريع',
      backstoryAr: 'مبارزة لا يُشق لها غبار، تدخل البطولات وتحرس القادة أثناء المفاوضات والكمائن.',
      homeSettlementId: 'qasr_zahir',
      hireCost: 490,
      dailyWage: 16,
      skillLevel: 7,
      loyalty: 79,
      combatPower: 66,
      isHired: false,
      assignedGovernorSettlementId: null,
      assignedSquadId: null,
    },
  ];
}

export function createInitialRelics(): RelicItem[] {
  return [
    {
      id: 'crown_aurelia',
      nameAr: 'تاج أوريليا الذهبي القديم',
      bonusAr: '+15 هيبة و+10% ولاء في جميع الأراضي',
      sourceAr: 'فتح مدينة أوريليون أو بلوغ رتبة ملك',
      unlocked: false,
    },
    {
      id: 'blade_nord',
      nameAr: 'نصل الصقيع الأسطوري',
      bonusAr: '+12% ضرر إضافي في القتال ثلاثي الأبعاد',
      sourceAr: 'الانتصار في 5 معارك كبرى',
      unlocked: false,
    },
    {
      id: 'astrolabe_maris',
      nameAr: 'إسطرلاب ماريس الفلكي',
      bonusAr: '+15% سرعة إبحار وكشف المخابئ',
      sourceAr: 'تطهير مخبأ قراصنة أو هزيمة أسطولين بحريين',
      unlocked: false,
    },
    {
      id: 'champion_crest',
      nameAr: 'وسام بطل البطولات الملكية',
      bonusAr: '+25 شهرة وعلاقات ودية مع الفرسان',
      sourceAr: 'الفوز في بطولتين للفرسان بالقلعة',
      unlocked: false,
    },
    {
      id: 'ring_diplomacy',
      nameAr: 'خاتم السلم والعهود',
      bonusAr: '+15% فرص نجاح التفاوض والتحالفات',
      sourceAr: 'إقامة وليمة ملكية أو عقد تحالف رسمي',
      unlocked: false,
    },
    {
      id: 'banner_empire',
      nameAr: 'راية الإمبراطورية الموحدة',
      bonusAr: 'تتويج إمبراطوري وهيبة مطلقة عبر القارة',
      sourceAr: 'إعلان الإمبراطورية العظمى (6+ مستوطنات)',
      unlocked: false,
    },
  ];
}

export interface CharacterCreationConfig {
  nameAr: string;
  age: number;
  gender: 'male' | 'female';
  culture: CultureId;
  background: BackgroundId;
  skinColor: string;
  hairColor: string;
  beardStyle: 'none' | 'short' | 'royal';
  primaryColor: string;
  secondaryColor: string;
  emblem: PlayerCharacter['banner']['emblem'];
  kingdomNameAr: string;
  extraSkills: Partial<PlayerCharacter['skills']>;
  startingKingdomId?: KingdomId | null;
}

export function createNewWorld(config: CharacterCreationConfig): GameWorldState {
  const kingdoms = createInitialKingdoms();
  const settlements = createInitialSettlements();
  const lords = createInitialLords(settlements);
  const parties = createInitialParties();
  const hideouts = createInitialHideouts();
  const shipwrecks = createInitialShipwrecks();
  const companions = createInitialCompanions();
  const relics = createInitialRelics();
  const starterGear = createStarterEquippedGear(config.background, config.culture);
  const starterLegacyEq = syncLegacyEquipmentFromGear(starterGear, {
    weaponTier: 1,
    weaponNameAr: 'سيف حديدي بسيط',
    armorTier: 1,
    armorNameAr: 'سترة جلدية مبطنة',
    horseTier: 1,
    horseNameAr: 'مهر سفر متواضع',
    winterGear: config.culture === 'nordic' || config.culture === 'mountain',
  });
  const starterBag: InventoryItem[] = [
    createGearItem('wpn_bow_hunt', 1),
    createGearItem('saddle_cavalry', 1),
  ];

  const bg = BACKGROUNDS.find((b) => b.id === config.background) ?? BACKGROUNDS[0];

  const baseSkills = {
    combat: 3,
    leadership: 2,
    tactics: 2,
    trade: 2,
    stewardship: 2,
    charisma: 2,
    medicine: 2,
    survival: 2,
  };

  (Object.keys(bg.bonusSkills) as Array<keyof typeof baseSkills>).forEach((k) => {
    baseSkills[k] += bg.bonusSkills[k] || 0;
  });
  (Object.keys(config.extraSkills) as Array<keyof typeof baseSkills>).forEach((k) => {
    baseSkills[k] += config.extraSkills[k] || 0;
  });

  // Culture bonuses
  if (config.culture === 'imperial') baseSkills.leadership += 1;
  if (config.culture === 'nordic') baseSkills.combat += 1;
  if (config.culture === 'desert') baseSkills.survival += 1;
  if (config.culture === 'chivalric') baseSkills.tactics += 1;
  if (config.culture === 'maritime') baseSkills.trade += 1;
  if (config.culture === 'woodland') baseSkills.medicine += 1;
  if (config.culture === 'mountain') baseSkills.stewardship += 1;

  // Spawn near chosen culture capital or central plain
  const spawnByCulture: Record<CultureId, { x: number; y: number }> = {
    imperial: { x: 472, y: 372 },
    nordic: { x: 455, y: 155 },
    desert: { x: 485, y: 550 },
    chivalric: { x: 280, y: 280 },
    steppe: { x: 785, y: 405 },
    woodland: { x: 285, y: 445 },
    maritime: { x: 155, y: 415 },
    mountain: { x: 715, y: 205 },
  };
  const spawn = spawnByCulture[config.culture] || { x: 472, y: 372 };

  const startArmy = { ...emptyArmy(), ...bg.startArmy };

  const starterQuests: Quest[] = [
    {
      id: 'q_bandits',
      titleAr: 'تطهير الطرق من قطاع الطرق',
      descriptionAr: 'اهزم عصابتين من قطاع الطرق لإثبات جدارتك كقائد وكسب الشهرة والمال.',
      type: 'combat',
      progress: 0,
      goal: 2,
      rewardGold: 650,
      rewardRenown: 35,
      completed: false,
    },
    {
      id: 'q_trade',
      titleAr: 'صفقة التاجر الرابحة',
      descriptionAr: 'اجمع 1,500 دينار من التجارة أو المعارك لتوسيع جيشك.',
      type: 'trade',
      progress: bg.startGold,
      goal: 1500,
      rewardGold: 450,
      rewardRenown: 20,
      completed: false,
    },
    {
      id: 'q_crown',
      titleAr: 'حلم التاج والسيادة',
      descriptionAr: 'احتل أول قلعة أو مدينة لتبدأ تأسيس مملكتك المستقلة.',
      type: 'conquest',
      progress: 0,
      goal: 1,
      rewardGold: 2500,
      rewardRenown: 120,
      completed: false,
    },
  ];

  kingdoms.player_kingdom.nameAr = config.kingdomNameAr || 'مملكة الفجر';
  kingdoms.player_kingdom.rulerNameAr = config.nameAr;
  kingdoms.player_kingdom.color = config.primaryColor;
  kingdoms.player_kingdom.secondaryColor = config.secondaryColor;
  kingdoms.player_kingdom.emblem = config.emblem;

  const player: PlayerCharacter = {
    nameAr: config.nameAr || 'طارق الشجاع',
    age: config.age || 24,
    gender: config.gender,
    culture: config.culture,
    background: config.background,
    appearance: {
      skinColor: config.skinColor,
      hairColor: config.hairColor,
      beardStyle: config.beardStyle,
    },
    banner: {
      primaryColor: config.primaryColor,
      secondaryColor: config.secondaryColor,
      emblem: config.emblem,
      kingdomNameAr: config.kingdomNameAr || 'مملكة الفجر',
    },
    rank: config.startingKingdomId ? 'mercenary' : 'wanderer',
    allegianceKingdomId: config.startingKingdomId || null,
    skills: baseSkills,
    gold: bg.startGold,
    renown: config.background === 'noble' ? 45 : 15,
    hp: 100,
    maxHp: 100,
    hunger: 92,
    thirst: 92,
    fatigue: 95,
    morale: 85,
    x: spawn.x,
    y: spawn.y,
    targetX: spawn.x,
    targetY: spawn.y,
    movingToSettlementId: null,
    army: startArmy,
    wounded: emptyArmy(),
    prisoners: 0,
    inventory: {
      food: 24,
      water: 24,
      wood: config.background === 'merchant' ? 8 : 2,
      iron: 0,
      cloth: config.background === 'merchant' ? 6 : 1,
      tools: 1,
      horses: config.background === 'knight' ? 3 : 1,
      weapons_pack: 0,
    },
    equipment: starterLegacyEq,
    bagItems: starterBag,
    equippedGear: starterGear,
    stashItems: {},
    xp: 0,
    skillPoints: 2,
    squads: [
      { id: 'sq_inf', nameAr: 'فرقة المشاة', troopTypes: ['infantry', 'heavy_infantry', 'royal_guard'], formation: 'line', order: 'advance', stance: 'balanced', wing: 'center', commanderId: null },
      { id: 'sq_arch', nameAr: 'فرقة الرماة', troopTypes: ['archers', 'crossbowmen'], formation: 'archers', order: 'hold', stance: 'defensive', wing: 'center', commanderId: null },
      { id: 'sq_cav', nameAr: 'فرقة الفرسان', troopTypes: ['cavalry', 'heavy_cavalry'], formation: 'cavalry', order: 'flank', stance: 'aggressive', wing: 'right', commanderId: null },
      { id: 'sq_res', nameAr: 'قوة الاحتياط', troopTypes: [], formation: 'reserve', order: 'hold', stance: 'balanced', wing: 'reserve', commanderId: null },
    ],
    properties: [],
    family: [],
    ministers: {
      marshalId: null,
      stewardId: null,
      chancellorId: null,
    },
    activeQuests: starterQuests,
    royalTitle: 'none',
    prestige: config.background === 'noble' ? 35 : 10,
    bankGold: 0,
    activeDecrees: [],
    relics,
    battleHistory: [],
    tournamentsWon: 0,
    fleet: (() => {
      const startOwned: OwnedShip[] = [
        createOwnedShip('transport_cog', 'نسر البحار', 'القبطان طارق البحار'),
        ...(config.culture === 'maritime' || config.background === 'merchant'
          ? [createOwnedShip(config.background === 'merchant' ? 'merchant_ship' : 'war_galley', 'سهم الساحل', 'القبطان سنان الملاح')]
          : []),
      ];
      return {
        ships: syncShipsRecord(startOwned),
        ownedShips: startOwned,
        sailors: startOwned.reduce((s, sh) => s + sh.crewCount, 0) + 6,
        officers: {
          admiralNameAr: null,
          navigatorNameAr: 'سنان الملاح',
          gunnerNameAr: 'بارود الرمي',
          boatswainNameAr: 'راشد الشراعي',
          quartermasterNameAr: 'يونس التمويني',
        },
        portWarehouses: {},
        isAtSea: false,
        flagshipNameAr: startOwned[0].nameAr,
        navalMorale: 92,
        capturedShipsCount: 0,
        piratesDefeated: 0,
      };
    })(),
    battlesWon: 0,
    siegesWon: 0,
    daysSurvived: 1,
    isDead: false,
  };

  return {
    day: 1,
    year: 1184,
    hour: 9,
    season: 'spring',
    weather: 'clear',
    temperatureC: 21,
    windDirectionDeg: 45,
    windSpeed: 3,
    waveIntensity: 0.7,
    timeOfDay: 'day',
    speed: 1,
    kingdoms,
    settlements,
    lords,
    companions,
    parties,
    hideouts,
    shipwrecks,
    pendingSeaEvent: null,
    pendingCouncilEvent: null,
    economicState: 'normal',
    campaigns: [
      {
        id: 'camp_val_1',
        kingdomId: 'valoria',
        targetSettlementId: 'aurelion',
        marshalLordId: 'lord_val_k',
        participatingLordIds: ['lord_val_k', 'lord_val_1'],
        startedDay: 1,
        status: 'marching',
      },
    ],
    battleZones: [],
    history: [
      {
        id: 'hist_0',
        day: 1,
        year: 1184,
        titleAr: 'فجر عصر الغزوات',
        summaryAr: 'اندلاع حرب كبرى بين إمبراطورية أوريليا ودوقية فالور، وسط تحركات خاقانية في الشرق.',
        type: 'war',
      },
    ],
    player,
    logs: [
      {
        id: 'init_1',
        day: 1,
        textAr: `بدأت رحلتك يا ${player.nameAr} في عام ${1184}م. العالم يغلي بالحروب بين الممالك الثماني.`,
        category: 'politics',
      },
      {
        id: 'init_2',
        day: 1,
        textAr: 'تندلع المعارك على حدود أوريليا وفالور، وتتحرك الجيوش في الشمال والشرق.',
        category: 'war',
      },
    ],
    rivalFamilies: [
      { id: 'rf_1', nameAr: 'آل فاليريوس المتنفذون', kingdomId: 'aurelia', power: 78, relation: 0, claimantNameAr: 'ماركوس فاليريوس' },
      { id: 'rf_2', nameAr: 'عشيرة الذئب الأحمر', kingdomId: 'nordheim', power: 71, relation: -10, claimantNameAr: 'بيورن الذئب' },
      { id: 'rf_3', nameAr: 'آل كليرمونت الفالوريون', kingdomId: 'valoria', power: 82, relation: 5, claimantNameAr: 'غودفري الحديدي' },
      { id: 'rf_4', nameAr: 'بنو سنان الملاحون', kingdomId: 'maris', power: 69, relation: 12, claimantNameAr: 'دانتي الملاح' },
    ],
    marriageCandidates: [
      { id: 'mc_1', nameAr: 'الأميرة ليلى المنصور', familyNameAr: 'بنو الظاهر', kingdomId: 'alzahir', age: 22, skillBonusAr: '+2 تجارة و+2 دبلوماسية', dowryGold: 900, minRenown: 30 },
      { id: 'mc_2', nameAr: 'الليدي كلارا دي فالور', familyNameAr: 'آل دي فالور', kingdomId: 'valoria', age: 24, skillBonusAr: '+2 إدارة و+1 قيادة', dowryGold: 1200, minRenown: 55 },
      { id: 'mc_3', nameAr: 'النبيلة أستريد سكولد', familyNameAr: 'آل سكولد', kingdomId: 'nordheim', age: 23, skillBonusAr: '+2 قتال و+2 بقاء', dowryGold: 750, minRenown: 35 },
      { id: 'mc_4', nameAr: 'الكونتيسة بياتريس مارينو', familyNameAr: 'آل مارينو', kingdomId: 'maris', age: 25, skillBonusAr: '+3 تجارة و+1 طب', dowryGold: 1500, minRenown: 65 },
    ],
  };
}
