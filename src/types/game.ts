export type KingdomId =
  | 'aurelia'
  | 'nordheim'
  | 'alzahir'
  | 'valoria'
  | 'khaganate'
  | 'sylvaria'
  | 'maris'
  | 'kragmoor'
  | 'player_kingdom';

export type CultureId =
  | 'imperial'
  | 'nordic'
  | 'desert'
  | 'chivalric'
  | 'steppe'
  | 'woodland'
  | 'maritime'
  | 'mountain';

export type BackgroundId = 'knight' | 'merchant' | 'mercenary' | 'noble';

export type TroopType =
  | 'infantry'
  | 'heavy_infantry'
  | 'archers'
  | 'crossbowmen'
  | 'cavalry'
  | 'heavy_cavalry'
  | 'royal_guard';

export type FormationType =
  | 'line'
  | 'square'
  | 'circle'
  | 'archers'
  | 'cavalry'
  | 'reserve';

export type SquadOrder =
  | 'advance'
  | 'retreat'
  | 'hold'
  | 'defend'
  | 'charge'
  | 'reserve'
  | 'follow'
  | 'reform'
  | 'flank';

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export type WeatherType = 'clear' | 'rain' | 'storm' | 'snow' | 'fog';
export type TimeOfDay = 'dawn' | 'day' | 'dusk' | 'night';

export type SettlementType = 'city' | 'castle' | 'village';

export type ShipType =
  | 'merchant_ship'
  | 'scout_ship'
  | 'transport_cog'
  | 'war_galley'
  | 'war_galleon';

export interface ShipDefinition {
  id: ShipType;
  nameAr: string;
  roleAr: string;
  sizeClass: 'small' | 'medium' | 'large';
  cost: number;
  capacity: number;
  cargoCapacity: number;
  hullHp: number;
  firepower: number;
  speedBonus: number;
  crewRequired: number;
}

export interface OwnedShip {
  id: string;
  type: ShipType;
  nameAr: string;
  hullHp: number;
  maxHullHp: number;
  hullLevel: number; // 1..3
  speedLevel: number; // 1..3
  cargoLevel: number; // 1..3
  captainNameAr: string;
  crewCount: number;
  capturedFromPirate?: boolean;
}

export interface FleetOfficers {
  admiralNameAr: string | null;
  navigatorNameAr: string;
  gunnerNameAr: string;
  boatswainNameAr: string;
  quartermasterNameAr: string;
}

export type BanditVariant =
  | 'forest'
  | 'mountain'
  | 'steppe'
  | 'desert'
  | 'coastal_pirate'
  | 'smuggler';

export interface Hideout {
  id: string;
  nameAr: string;
  kind:
    | 'pirate_cove'
    | 'smuggler_cove'
    | 'forest_camp'
    | 'mountain_lair'
    | 'steppe_camp'
    | 'desert_den'
    | 'abandoned_ruin';
  x: number;
  y: number;
  leaderNameAr: string;
  bountyGold: number;
  army: Record<TroopType, number>;
  ships?: Record<ShipType, number>;
  discovered: boolean;
  clearedUntilDay: number;
}

export interface Shipwreck {
  id: string;
  nameAr: string;
  x: number;
  y: number;
  goldLoot: number;
  woodLoot: number;
  foodLoot: number;
  salvageShipType?: ShipType;
  createdDay: number;
}

export interface SeaEvent {
  id: string;
  titleAr: string;
  descriptionAr: string;
  kind: 'storm' | 'wreck' | 'smuggler' | 'castaways' | 'reef';
  choices: {
    id: string;
    labelAr: string;
    effectSummaryAr: string;
  }[];
}

export type SquadStance = 'aggressive' | 'balanced' | 'defensive';

export type TradeGoodId =
  | 'food'
  | 'water'
  | 'wood'
  | 'iron'
  | 'cloth'
  | 'tools'
  | 'horses'
  | 'weapons_pack';

export type PropertyType = 'house' | 'shop' | 'workshop' | 'farmland' | 'caravan';

export type DiplomaticStatus =
  | 'peace'
  | 'war'
  | 'alliance'
  | 'trade_pact'
  | 'non_aggression';

export type PlayerRank = 'wanderer' | 'mercenary' | 'vassal' | 'king' | 'emperor';

export interface SkillSet {
  combat: number;
  leadership: number;
  tactics: number;
  trade: number;
  stewardship: number;
  charisma: number;
  medicine: number;
  survival: number;
}

export interface TroopDefinition {
  id: TroopType;
  nameAr: string;
  roleAr: string;
  tier: number;
  hp: number;
  attack: number;
  defense: number;
  speed: number;
  range: number;
  isMounted: boolean;
  recruitCost: number;
  dailyWage: number;
  dailyFood: number;
  upgradeTo?: TroopType;
  upgradeCost?: number;
}

export interface SquadAssignment {
  id: string;
  nameAr: string;
  troopTypes: TroopType[];
  formation: FormationType;
  order: SquadOrder;
  stance?: SquadStance;
  wing: 'center' | 'left' | 'right' | 'reserve';
  commanderId: string | null;
}

export interface Lord {
  id: string;
  nameAr: string;
  titleAr: string;
  kingdomId: KingdomId;
  familyNameAr: string;
  isKing: boolean;
  age: number;
  combatSkill: number;
  tacticsSkill: number;
  leadershipSkill: number;
  relation: number;
  army: Record<TroopType, number>;
  x: number;
  y: number;
  targetSettlementId: string | null;
  task: 'patrol' | 'campaign' | 'besiege' | 'rest' | 'recruit' | 'player_squad';
  hp: number;
  isPrisoner: boolean;
  captorKingdomId?: KingdomId | null;
  traitAr: string;
  fiefIds?: string[];
}

export interface SettlementBuildings {
  walls: number; // 1..4
  granary: number; // 1..4
  market: number; // 1..4
  barracks: number; // 1..4
}

export interface Settlement {
  id: string;
  nameAr: string;
  type: SettlementType;
  kingdomId: KingdomId;
  culture: CultureId;
  x: number;
  y: number;
  biome: 'temperate' | 'snow' | 'desert' | 'forest' | 'coast' | 'mountain';
  population: number;
  prosperity: number;
  loyalty: number;
  security: number;
  defenderMorale: number;
  foodStock: number;
  taxRate: 'low' | 'normal' | 'high';
  garrison: Record<TroopType, number>;
  recruitPool: Record<TroopType, number>;
  governorId: string | null;
  commanderNameAr?: string;
  buildings: SettlementBuildings;
  marketPrices: Record<TradeGoodId, number>;
  marketStock: Record<TradeGoodId, number>;
  underSiegeBy: KingdomId | null;
  siegeProgress: number;
  wallsLevel: number;
  isCoastal?: boolean;
  hasPort?: boolean;
  isShadyPort?: boolean;
  isIsland?: boolean;
  shipyardLevel?: number;
  warehouseLevel?: number;
  harborTariffRate?: number;
  blockadedBy?: KingdomId | null;
  portSailorsPool?: number;
  ruinExplored?: boolean;
  gearStock?: InventoryItem[];
}

export interface MilitaryCampaign {
  id: string;
  kingdomId: KingdomId;
  targetSettlementId: string;
  marshalLordId: string | null;
  participatingLordIds: string[];
  startedDay: number;
  status: 'marching' | 'besieging' | 'completed';
  isNaval?: boolean;
}

export interface Kingdom {
  id: KingdomId;
  nameAr: string;
  culture: CultureId;
  color: string;
  secondaryColor: string;
  emblem: string;
  rulerNameAr: string;
  crownPrinceNameAr: string;
  dynastyNameAr: string;
  admiralNameAr?: string;
  navalDoctrine?: 'patrol' | 'escort' | 'blockade';
  treasury: number;
  specialtyTroop: TroopType;
  descriptionAr: string;
  relations: Record<KingdomId, DiplomaticStatus>;
  warExhaustion: number;
  taxPolicy: 'low' | 'balanced' | 'heavy';
  isFallen?: boolean;
  tributePerDay?: Partial<Record<KingdomId, number>>;
}

export interface WorldParty {
  id: string;
  nameAr: string;
  kind:
    | 'bandits'
    | 'caravan'
    | 'rebels'
    | 'pirates'
    | 'war_fleet'
    | 'sea_caravan'
    | 'smugglers'
    | 'naval_patrol';
  banditVariant?: BanditVariant;
  leaderNameAr?: string;
  bountyGold?: number;
  kingdomId: KingdomId | null;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  army: Record<TroopType, number>;
  ships?: Record<ShipType, number>;
  goldLoot: number;
  foodLoot: number;
}

export interface PropertyAsset {
  id: string;
  type: PropertyType;
  nameAr: string;
  settlementId: string;
  dailyIncome: number;
  dailyFoodYield: number;
  level: number;
  purchaseCost: number;
}

export interface FamilyMember {
  id: string;
  nameAr: string;
  relationAr: 'زوجة' | 'زوج' | 'وريث' | 'ابنة' | 'شقيق' | 'وزير';
  age: number;
  skillBonusAr: string;
  loyalty: number;
  isHeir: boolean;
}

export interface Quest {
  id: string;
  titleAr: string;
  descriptionAr: string;
  type: 'trade' | 'combat' | 'conquest' | 'diplomacy';
  targetSettlementId?: string;
  targetKingdomId?: KingdomId;
  progress: number;
  goal: number;
  rewardGold: number;
  rewardRenown: number;
  completed: boolean;
}

export interface PlayerEquipment {
  weaponTier: number;
  weaponNameAr: string;
  armorTier: number;
  armorNameAr: string;
  horseTier: number;
  horseNameAr: string;
  winterGear: boolean;
}

export type EquipmentSlotId =
  | 'head'
  | 'body'
  | 'hands'
  | 'legs'
  | 'weapon1'
  | 'weapon2'
  | 'weapon3'
  | 'weapon4'
  | 'horse'
  | 'saddle';

export type ItemCategory =
  | 'weapon'
  | 'armor'
  | 'horse'
  | 'saddle'
  | 'food'
  | 'resource'
  | 'trade';

export type WeaponKind = 'sword' | 'axe' | 'spear' | 'bow' | 'crossbow' | 'shield';

export type ItemRarity = 'common' | 'fine' | 'masterwork' | 'legendary';

export interface InventoryItem {
  id: string;
  defId: string;
  nameAr: string;
  category: ItemCategory;
  slot?: EquipmentSlotId;
  weaponKind?: WeaponKind;
  rarity: ItemRarity;
  weight: number;
  basePrice: number;
  damage?: number;
  armor?: number;
  speed?: number;
  capacityBonus?: number;
  tier?: number;
  colorHex?: string;
  quantity: number;
  descriptionAr: string;
}

export interface EquippedGear {
  head: InventoryItem | null;
  body: InventoryItem | null;
  hands: InventoryItem | null;
  legs: InventoryItem | null;
  weapon1: InventoryItem | null;
  weapon2: InventoryItem | null;
  weapon3: InventoryItem | null;
  weapon4: InventoryItem | null;
  horse: InventoryItem | null;
  saddle: InventoryItem | null;
}

export type CompanionRole =
  | 'physician'
  | 'advisor'
  | 'commander'
  | 'blacksmith'
  | 'merchant'
  | 'spy'
  | 'bodyguard'
  | 'admiral';

export interface Companion {
  id: string;
  nameAr: string;
  role: CompanionRole;
  roleLabelAr: string;
  traitAr: string;
  backstoryAr: string;
  homeSettlementId: string;
  hireCost: number;
  dailyWage: number;
  skillLevel: number;
  loyalty: number;
  combatPower: number;
  isHired: boolean;
  betrayed?: boolean;
  assignedGovernorSettlementId?: string | null;
  assignedSquadId?: string | null;
}

export type RoyalDecreeId =
  | 'war_tax'
  | 'caravan_charter'
  | 'peasant_levy'
  | 'noble_amnesty'
  | 'royal_bank';

export type RoyalTitleId =
  | 'none'
  | 'conqueror'
  | 'just'
  | 'unifier'
  | 'sea_lord'
  | 'iron_crown';

export interface RelicItem {
  id: string;
  nameAr: string;
  bonusAr: string;
  sourceAr: string;
  unlocked: boolean;
}

export interface BattleChronicleEntry {
  id: string;
  day: number;
  year: number;
  enemyNameAr: string;
  mode: 'battle' | 'siege' | 'naval_battle' | 'tournament';
  victory: boolean;
  playerLosses: number;
  enemyLosses: number;
  renownGained: number;
}

export interface CouncilEvent {
  id: string;
  titleAr: string;
  descriptionAr: string;
  kind: 'ally_aid' | 'lord_demand' | 'alliance_offer' | 'city_famine' | 'coup_plot' | 'festival';
  kingdomId?: KingdomId;
  lordId?: string;
  settlementId?: string;
  choices: {
    id: string;
    labelAr: string;
    effectSummaryAr: string;
  }[];
}

export interface PlayerCharacter {
  nameAr: string;
  age: number;
  gender: 'male' | 'female';
  culture: CultureId;
  background: BackgroundId;
  appearance: {
    skinColor: string;
    hairColor: string;
    beardStyle: 'none' | 'short' | 'royal';
  };
  banner: {
    primaryColor: string;
    secondaryColor: string;
    emblem: 'lion' | 'eagle' | 'crown' | 'crescent' | 'wolf' | 'oak' | 'anchor' | 'sword';
    kingdomNameAr: string;
  };
  rank: PlayerRank;
  royalTitle?: RoyalTitleId;
  prestige?: number;
  allegianceKingdomId: KingdomId | null;
  skills: SkillSet;
  xp?: number;
  skillPoints?: number;
  gold: number;
  bankGold?: number;
  renown: number;
  hp: number;
  maxHp: number;
  hunger: number;
  thirst: number;
  fatigue: number;
  morale: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  movingToSettlementId: string | null;
  army: Record<TroopType, number>;
  wounded: Record<TroopType, number>;
  prisoners: number;
  inventory: Record<TradeGoodId, number>;
  equipment: PlayerEquipment;
  bagItems?: InventoryItem[];
  equippedGear?: EquippedGear;
  stashItems?: Record<string, InventoryItem[]>;
  squads: SquadAssignment[];
  properties: PropertyAsset[];
  family: FamilyMember[];
  ministers: {
    marshalId: string | null;
    stewardId: string | null;
    chancellorId: string | null;
  };
  activeQuests: Quest[];
  activeDecrees?: RoyalDecreeId[];
  relics?: RelicItem[];
  battleHistory?: BattleChronicleEntry[];
  tournamentsWon?: number;
  fleet?: {
    ships: Record<ShipType, number>;
    ownedShips?: OwnedShip[];
    sailors?: number;
    officers?: FleetOfficers;
    portWarehouses?: Record<string, Partial<Record<TradeGoodId, number>>>;
    isAtSea: boolean;
    flagshipNameAr: string;
    navalMorale: number;
    capturedShipsCount?: number;
    piratesDefeated?: number;
  };
  battlesWon: number;
  siegesWon: number;
  daysSurvived: number;
  isDead: boolean;
}

export interface ActiveBattleContext {
  mode: 'battle' | 'siege' | 'town' | 'naval_battle' | 'tournament';
  enemyNameAr: string;
  enemyKingdomId: KingdomId | null;
  settlementId: string | null;
  partyId: string | null;
  hideoutId?: string | null;
  lordId: string | null;
  leaderNameAr?: string;
  bountyGold?: number;
  enemyArmy: Record<TroopType, number>;
  enemyShips?: Record<ShipType, number>;
  isDefensiveSiege?: boolean;
  isNavalInvasion?: boolean;
}

export interface BattleResult {
  victory: boolean;
  playerCasualties: Record<TroopType, number>;
  playerWounded: Record<TroopType, number>;
  enemyCasualties: number;
  lootGold: number;
  lootFood: number;
  prisonersCaptured: number;
  renownGained: number;
  playerHpRemaining: number;
  capturedSettlementId?: string;
  capturedShips?: ShipType[];
  hideoutClearedId?: string;
  bountyEarned?: number;
  spawnedShipwreck?: boolean;
}

export interface WorldEventLog {
  id: string;
  day: number;
  textAr: string;
  category: 'war' | 'trade' | 'politics' | 'survival' | 'dynasty' | 'history' | 'naval';
}

export interface HistoryRecord {
  id: string;
  day: number;
  year: number;
  titleAr: string;
  summaryAr: string;
  type: 'war' | 'conquest' | 'succession' | 'rebellion' | 'fall' | 'treaty' | 'naval';
}

export interface BattleZoneMarker {
  id: string;
  x: number;
  y: number;
  labelAr: string;
  expiresDay: number;
}

export interface GameWorldState {
  day: number;
  year: number;
  hour: number;
  season: Season;
  weather: WeatherType;
  temperatureC: number;
  windDirectionDeg?: number;
  windSpeed?: number;
  waveIntensity?: number;
  timeOfDay: TimeOfDay;
  speed: 0 | 1 | 2 | 4;
  kingdoms: Record<KingdomId, Kingdom>;
  settlements: Record<string, Settlement>;
  lords: Record<string, Lord>;
  companions?: Companion[];
  parties: WorldParty[];
  hideouts?: Hideout[];
  shipwrecks?: Shipwreck[];
  pendingSeaEvent?: SeaEvent | null;
  pendingCouncilEvent?: CouncilEvent | null;
  economicState?: 'boom' | 'normal' | 'famine';
  campaigns: MilitaryCampaign[];
  battleZones: BattleZoneMarker[];
  history: HistoryRecord[];
  player: PlayerCharacter;
  logs: WorldEventLog[];
  rivalFamilies: {
    id: string;
    nameAr: string;
    kingdomId: KingdomId;
    power: number;
    relation: number;
    claimantNameAr: string;
  }[];
  marriageCandidates: {
    id: string;
    nameAr: string;
    familyNameAr: string;
    kingdomId: KingdomId;
    age: number;
    skillBonusAr: string;
    dowryGold: number;
    minRenown: number;
  }[];
}

export interface GameSettings {
  soundEnabled: boolean;
  graphicsQuality: 'high' | 'balanced';
  touchControlsMode: 'auto' | 'always' | 'off';
  cameraSensitivity: number;
  combatDifficulty: 'normal' | 'hard' | 'realistic';
}
