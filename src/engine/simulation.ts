import {
  armyPowerScore,
  computeCarryCapacity,
  computeInventoryWeight,
  createGearItem,
  createInitialCompanions,
  createInitialHideouts,
  createInitialParties,
  createInitialRelics,
  createInitialSettlements,
  createInitialShipwrecks,
  createOwnedShip,
  createSettlementGearStock,
  createStarterEquippedGear,
  emptyArmy,
  emptyFleet,
  GEAR_CATALOG,
  isPointAtSea,
  SHIP_DEFS,
  syncLegacyEquipmentFromGear,
  syncShipsRecord,
  totalArmyCount,
  totalFleetShips,
  TRADE_GOODS,
  TROOP_DEFS,
} from '../data/worldData';
import {
  ActiveBattleContext,
  BattleChronicleEntry,
  BattleResult,
  CouncilEvent,
  GameWorldState,
  HistoryRecord,
  InventoryItem,
  KingdomId,
  MilitaryCampaign,
  OwnedShip,
  SeaEvent,
  Season,
  ShipType,
  TimeOfDay,
  TradeGoodId,
  TroopType,
  WeatherType,
} from '../types/game';

const SAVE_KEY = 'medieval_kingdoms_save_v1';

export function migrateWorldState(raw: GameWorldState): GameWorldState {
  const kingdoms = { ...raw.kingdoms };
  (Object.keys(kingdoms) as KingdomId[]).forEach((kId) => {
    const k = kingdoms[kId];
    kingdoms[kId] = {
      ...k,
      crownPrinceNameAr: k.crownPrinceNameAr || `ولي عهد ${k.nameAr}`,
      admiralNameAr: k.admiralNameAr ?? (kId === 'player_kingdom' ? undefined : `أدميرال ${k.nameAr}`),
      navalDoctrine: k.navalDoctrine ?? 'patrol',
      isFallen: k.isFallen ?? false,
      tributePerDay: k.tributePerDay ?? {},
    };
  });

  const baseSettlements = createInitialSettlements();
  const settlements = { ...raw.settlements };
  Object.keys(baseSettlements).forEach((sId) => {
    if (!settlements[sId]) {
      settlements[sId] = baseSettlements[sId];
    }
  });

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

  Object.keys(settlements).forEach((sId) => {
    const s = settlements[sId];
    const isCoastal = s.isCoastal ?? (coastalIds.has(sId) || s.biome === 'coast');
    const isIsland = s.isIsland ?? islandIds.has(sId);
    const hasPort = s.hasPort ?? (isCoastal && (s.type !== 'village' || isIsland));
    settlements[sId] = {
      ...s,
      isCoastal,
      hasPort,
      isIsland,
      isShadyPort: s.isShadyPort ?? sId === 'smuggler_haven',
      shipyardLevel: s.shipyardLevel ?? (hasPort ? (s.type === 'city' ? 2 : 1) : 0),
      warehouseLevel: s.warehouseLevel ?? (hasPort ? 1 : 0),
      harborTariffRate: s.harborTariffRate ?? (sId === 'smuggler_haven' ? 2 : 8),
      blockadedBy: s.blockadedBy ?? null,
      portSailorsPool: s.portSailorsPool ?? (hasPort ? 18 : 0),
      ruinExplored: s.ruinExplored ?? !isIsland,
      security: s.security ?? 75,
      defenderMorale: s.defenderMorale ?? 85,
      buildings: s.buildings ?? {
        walls: s.wallsLevel || 1,
        granary: 1,
        market: 1,
        barracks: 1,
      },
      commanderNameAr: s.commanderNameAr ?? 'قائد الحامية',
      gearStock: s.gearStock && s.gearStock.length > 0 ? s.gearStock : createSettlementGearStock(s.biome, s.type),
    };
  });

  const rawShips = raw.player.fleet?.ships || { ...emptyFleet(), transport_cog: 1 };
  let ownedShips: OwnedShip[] = raw.player.fleet?.ownedShips ? [...raw.player.fleet.ownedShips] : [];
  if (ownedShips.length === 0) {
    (Object.keys(rawShips) as ShipType[]).forEach((st) => {
      const cnt = rawShips[st] || 0;
      for (let i = 0; i < cnt; i++) {
        ownedShips.push(
          createOwnedShip(
            st,
            i === 0 ? raw.player.fleet?.flagshipNameAr || 'نسر البحار' : undefined
          )
        );
      }
    });
  }
  const syncedShips = syncShipsRecord(ownedShips);

  const equippedGear =
    raw.player.equippedGear || createStarterEquippedGear(raw.player.background, raw.player.culture);
  const equipment = syncLegacyEquipmentFromGear(equippedGear, raw.player.equipment);

  const player = {
    ...raw.player,
    equipment,
    equippedGear,
    bagItems: raw.player.bagItems ?? [createGearItem('wpn_bow_hunt', 1)],
    stashItems: raw.player.stashItems ?? {},
    xp: raw.player.xp ?? 0,
    skillPoints: raw.player.skillPoints ?? 1,
    royalTitle: raw.player.royalTitle ?? 'none',
    prestige: raw.player.prestige ?? 15,
    bankGold: raw.player.bankGold ?? 0,
    activeDecrees: raw.player.activeDecrees ?? [],
    relics: raw.player.relics ?? createInitialRelics(),
    battleHistory: raw.player.battleHistory ?? [],
    tournamentsWon: raw.player.tournamentsWon ?? 0,
    fleet: {
      ships: syncedShips,
      ownedShips,
      sailors: raw.player.fleet?.sailors ?? Math.max(12, ownedShips.reduce((s, sh) => s + sh.crewCount, 0)),
      officers: raw.player.fleet?.officers ?? {
        admiralNameAr: null,
        navigatorNameAr: 'سنان الملاح',
        gunnerNameAr: 'بارود الرمي',
        boatswainNameAr: 'راشد الشراعي',
        quartermasterNameAr: 'يونس التمويني',
      },
      portWarehouses: raw.player.fleet?.portWarehouses ?? {},
      isAtSea: raw.player.fleet?.isAtSea ?? isPointAtSea(raw.player.x, raw.player.y),
      flagshipNameAr: ownedShips[0]?.nameAr || raw.player.fleet?.flagshipNameAr || 'نسر البحار',
      navalMorale: raw.player.fleet?.navalMorale ?? 90,
      capturedShipsCount: raw.player.fleet?.capturedShipsCount ?? 0,
      piratesDefeated: raw.player.fleet?.piratesDefeated ?? 0,
    },
  };

  let parties = [...(raw.parties || [])];
  if (!parties.some((p) => p.kind === 'sea_caravan')) {
    const freshSea = createInitialParties().filter(
      (p) => p.kind === 'sea_caravan' || p.kind === 'smugglers' || p.kind === 'naval_patrol'
    );
    parties = [...parties, ...freshSea];
  }

  return {
    ...raw,
    windDirectionDeg: raw.windDirectionDeg ?? 45,
    windSpeed: raw.windSpeed ?? 3,
    waveIntensity: raw.waveIntensity ?? 0.7,
    companions: raw.companions && raw.companions.length > 0 ? raw.companions : createInitialCompanions(),
    pendingCouncilEvent: raw.pendingCouncilEvent ?? null,
    economicState: raw.economicState ?? 'normal',
    player,
    kingdoms,
    settlements,
    parties,
    hideouts: raw.hideouts ?? createInitialHideouts(),
    shipwrecks: raw.shipwrecks ?? createInitialShipwrecks(),
    pendingSeaEvent: raw.pendingSeaEvent ?? null,
    campaigns: raw.campaigns ?? [],
    battleZones: raw.battleZones ?? [],
    history: raw.history ?? [
      {
        id: 'hist_migrated',
        day: raw.day,
        year: raw.year,
        titleAr: 'بداية عصر الغزوات',
        summaryAr: 'دخلت القارة حقبة الغزوات الكبرى وتغير الحدود.',
        type: 'war',
      },
    ],
  };
}

export function saveCampaign(world: GameWorldState): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(world));
  } catch {
    // ignore storage quota error
  }
}

export function loadCampaign(): GameWorldState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return migrateWorldState(JSON.parse(raw) as GameWorldState);
  } catch {
    return null;
  }
}

export function hasSavedCampaign(): boolean {
  try {
    return Boolean(localStorage.getItem(SAVE_KEY));
  } catch {
    return false;
  }
}

export function getSeasonForDay(day: number): Season {
  const seasonIdx = Math.floor(((day - 1) % 120) / 30);
  return (['spring', 'summer', 'autumn', 'winter'] as Season[])[seasonIdx];
}

export function getTimeOfDay(hour: number): TimeOfDay {
  if (hour >= 5 && hour < 8) return 'dawn';
  if (hour >= 8 && hour < 17) return 'day';
  if (hour >= 17 && hour < 20) return 'dusk';
  return 'night';
}

export function computeWeatherAndTemp(
  season: Season,
  prevWeather: WeatherType
): { weather: WeatherType; temp: number } {
  const roll = Math.random();
  let weather = prevWeather;
  if (roll < 0.25) {
    if (season === 'winter') {
      weather = roll < 0.12 ? 'snow' : roll < 0.19 ? 'fog' : 'clear';
    } else if (season === 'autumn') {
      weather = roll < 0.1 ? 'rain' : roll < 0.17 ? 'fog' : roll < 0.21 ? 'storm' : 'clear';
    } else if (season === 'spring') {
      weather = roll < 0.11 ? 'rain' : roll < 0.16 ? 'fog' : 'clear';
    } else {
      weather = roll < 0.06 ? 'storm' : 'clear';
    }
  }
  const baseTemp: Record<Season, number> = {
    spring: 18,
    summer: 31,
    autumn: 14,
    winter: -3,
  };
  let temp = baseTemp[season];
  if (weather === 'snow') temp -= 6;
  if (weather === 'rain' || weather === 'storm') temp -= 4;
  return { weather, temp };
}

export function getPlayerDailyWages(world: GameWorldState): number {
  let total = 0;
  (Object.keys(world.player.army) as TroopType[]).forEach((t) => {
    total += (world.player.army[t] || 0) * TROOP_DEFS[t].dailyWage;
  });
  return Math.round(total);
}

export function getPlayerDailyFoodNeed(world: GameWorldState): number {
  let total = 1;
  (Object.keys(world.player.army) as TroopType[]).forEach((t) => {
    total += (world.player.army[t] || 0) * TROOP_DEFS[t].dailyFood;
  });
  return Math.max(1, Math.round(total * 0.34));
}

export function getPlayerTravelSpeed(world: GameWorldState): number {
  const { player, weather } = world;
  const atSea = isPointAtSea(player.x, player.y);
  const admiralBonus = (world.companions || []).some((c) => c.isHired && c.role === 'admiral') ? 1.14 : 1;
  const relicSeaBonus = (player.relics || []).some((r) => r.id === 'astrolabe_maris' && r.unlocked) ? 1.15 : 1;
  if (atSea) {
    const owned = player.fleet?.ownedShips || [];
    const avgShipBonus =
      owned.length > 0
        ? owned.reduce(
            (sum, s) => sum + SHIP_DEFS[s.type].speedBonus * (1 + (s.speedLevel - 1) * 0.14),
            0
          ) / owned.length
        : 1;
    const windSpeed = world.windSpeed ?? 3;
    let sailSpeed = (58 * avgShipBonus + windSpeed * 2.5 + player.skills.survival * 1.4) * admiralBonus * relicSeaBonus;
    if (player.culture === 'maritime') sailSpeed *= 1.15;
    if (weather === 'storm') sailSpeed *= 0.62;
    else if (weather === 'fog') sailSpeed *= 0.85;
    return sailSpeed;
  }

  const total = totalArmyCount(player.army);
  const mounted = (player.army.cavalry || 0) + (player.army.heavy_cavalry || 0);
  const cavRatio = total > 0 ? mounted / total : 1;
  const eqHorseSpd = ((player.equippedGear?.horse?.speed || 42) - 42) * 0.35;
  const eqSaddleSpd = (player.equippedGear?.saddle?.speed || 0) * 0.5;
  let speed = 52 + cavRatio * 22 + player.equipment.horseTier * 4 + eqHorseSpd + eqSaddleSpd + player.skills.survival * 1.5;
  const curWeight = computeInventoryWeight(player);
  const maxCap = computeCarryCapacity(player);
  if (curWeight > maxCap) speed *= 0.68;
  if (total > 80) speed *= 0.86;
  if (player.fatigue < 25) speed *= 0.74;
  if (weather === 'storm' || weather === 'snow') speed *= 0.75;
  if (weather === 'fog') speed *= 0.88;
  if (player.culture === 'steppe') speed *= 1.12;
  return speed;
}

function addLog(
  logs: GameWorldState['logs'],
  day: number,
  textAr: string,
  category: GameWorldState['logs'][number]['category']
) {
  const entry = {
    id: `log_${day}_${Math.random().toString(36).slice(2, 7)}`,
    day,
    textAr,
    category,
  };
  return [entry, ...logs].slice(0, 55);
}

function addHistory(
  history: HistoryRecord[],
  day: number,
  year: number,
  titleAr: string,
  summaryAr: string,
  type: HistoryRecord['type']
): HistoryRecord[] {
  const rec: HistoryRecord = {
    id: `hist_${day}_${Math.random().toString(36).slice(2, 7)}`,
    day,
    year,
    titleAr,
    summaryAr,
    type,
  };
  return [rec, ...history].slice(0, 80);
}

export function stepWorldSimulation(world: GameWorldState, dtSeconds: number): GameWorldState {
  if (world.speed === 0 || world.player.isDead) return world;

  const mult = world.speed;
  const hoursDelta = dtSeconds * 1.5 * mult;
  let nextHour = world.hour + hoursDelta;
  let dayChanged = false;
  let nextDay = world.day;
  let nextYear = world.year;

  if (nextHour >= 24) {
    nextHour -= 24;
    nextDay += 1;
    dayChanged = true;
    if (nextDay % 120 === 1 && nextDay > 1) {
      nextYear += 1;
    }
  }

  let player = { ...world.player };
  const settlements = { ...world.settlements };
  const kingdoms = { ...world.kingdoms };
  const lords = { ...world.lords };
  let companions = (world.companions || []).map((c) => ({ ...c }));
  let parties = world.parties.map((p) => ({ ...p }));
  let hideouts = (world.hideouts || []).map((h) => ({ ...h }));
  let shipwrecks = (world.shipwrecks || []).slice(-14);
  let pendingSeaEvent = world.pendingSeaEvent ?? null;
  let pendingCouncilEvent = world.pendingCouncilEvent ?? null;
  let economicState = world.economicState ?? 'normal';
  let campaigns: MilitaryCampaign[] = (world.campaigns || []).map((c) => ({ ...c }));
  let battleZones = (world.battleZones || []).filter((bz) => bz.expiresDay >= nextDay);
  let history = [...(world.history || [])];
  let logs = world.logs;

  // 1. Move Player toward target (Land or Sea if owning ships)
  const dx = player.targetX - player.x;
  const dy = player.targetY - player.y;
  const dist = Math.hypot(dx, dy);
  const hasShips = totalFleetShips(player.fleet?.ships) > 0;
  if (dist > 2) {
    const moveStep = Math.min(dist, getPlayerTravelSpeed(world) * dtSeconds * mult * 0.45);
    const candX = player.x + (dx / dist) * moveStep;
    const candY = player.y + (dy / dist) * moveStep;
    if (isPointAtSea(candX, candY) && !hasShips) {
      player.targetX = player.x;
      player.targetY = player.y;
    } else {
      player.x = candX;
      player.y = candY;
      // Realistic gradual fatigue/thirst/hunger consumption while marching
      player.fatigue = Math.max(0, player.fatigue - dtSeconds * 0.22 * mult);
      player.thirst = Math.max(0, player.thirst - dtSeconds * 0.26 * mult);
      player.hunger = Math.max(0, player.hunger - dtSeconds * 0.19 * mult);
    }
  } else {
    player.x = player.targetX;
    player.y = player.targetY;
  }

  if (player.fleet) {
    player.fleet = { ...player.fleet, isAtSea: isPointAtSea(player.x, player.y) };
  }

  // Scout Ship Hideout Discovery Radius
  const hasScout = (player.fleet?.ships.scout_ship || 0) > 0;
  const discoverRadius = hasScout ? 115 : 58;
  hideouts = hideouts.map((h) => {
    if (!h.discovered && Math.hypot(h.x - player.x, h.y - player.y) <= discoverRadius) {
      logs = addLog(logs, nextDay, `اكتشفت سفن الاستطلاع موقع "${h.nameAr}"!`, 'naval');
      return { ...h, discovered: true };
    }
    return h;
  });

  // 2. Move World Parties (Caravans, Sea Caravans, Bandits, Smugglers, Pirates, Naval Patrols, War Fleets)
  const mainlandSettlements = Object.values(settlements).filter((s) => !s.isIsland);
  const portSettlements = Object.values(settlements).filter((s) => s.hasPort);
  const seaWaypoints: Array<[number, number]> = [
    [60, 130],
    [70, 320],
    [85, 480],
    [185, 626],
    [365, 650],
    [620, 655],
    [785, 625],
    [930, 520],
    [945, 340],
    [925, 165],
    [670, 65],
    [280, 66],
  ];

  const isNavalPartyKind = (k: typeof parties[number]['kind']) =>
    k === 'pirates' || k === 'war_fleet' || k === 'sea_caravan' || k === 'smugglers' || k === 'naval_patrol';

  parties = parties.map((p) => {
    const isNavalParty = isNavalPartyKind(p.kind);
    let tx = p.targetX;
    let ty = p.targetY;

    // Kingdom naval patrols actively chase nearby pirates & smugglers!
    if (p.kind === 'naval_patrol' || p.kind === 'war_fleet') {
      const prey = parties.find(
        (other) =>
          (other.kind === 'pirates' || other.kind === 'smugglers') &&
          Math.hypot(other.x - p.x, other.y - p.y) < 110
      );
      if (prey) {
        tx = prey.x;
        ty = prey.y;
      }
    }

    const pdx = tx - p.x;
    const pdy = ty - p.y;
    const pdist = Math.hypot(pdx, pdy);
    const pSpeed =
      (p.kind === 'naval_patrol' ? 35 : isNavalParty ? 31 : p.kind === 'caravan' ? 28 : 24) *
      dtSeconds *
      mult *
      0.4;
    if (pdist > 5) {
      return {
        ...p,
        targetX: tx,
        targetY: ty,
        x: p.x + (pdx / pdist) * Math.min(pdist, pSpeed),
        y: p.y + (pdy / pdist) * Math.min(pdist, pSpeed),
      };
    }
    if (p.kind === 'sea_caravan' && portSettlements.length > 0) {
      const destPort = portSettlements[Math.floor(Math.random() * portSettlements.length)];
      return { ...p, targetX: destPort.x, targetY: destPort.y };
    }
    if (isNavalParty) {
      const wp = seaWaypoints[Math.floor(Math.random() * seaWaypoints.length)];
      return {
        ...p,
        targetX: wp[0] + (Math.random() - 0.5) * 20,
        targetY: wp[1] + (Math.random() - 0.5) * 20,
      };
    }
    const dest = mainlandSettlements[Math.floor(Math.random() * mainlandSettlements.length)];
    return {
      ...p,
      targetX: dest.x + (Math.random() - 0.5) * (p.kind === 'bandits' ? 75 : 10),
      targetY: dest.y + (Math.random() - 0.5) * (p.kind === 'bandits' ? 75 : 10),
    };
  });

  // 3. Move AI Lords (following Campaigns or Patrols)
  Object.keys(lords).forEach((lid) => {
    const lord = { ...lords[lid] };
    if (lord.isPrisoner) {
      lords[lid] = lord;
      return;
    }
    const targetSet = lord.targetSettlementId ? settlements[lord.targetSettlementId] : null;
    if (targetSet) {
      const ldx = targetSet.x - lord.x;
      const ldy = targetSet.y - lord.y;
      const ldist = Math.hypot(ldx, ldy);
      if (ldist > 6) {
        const lSpeed = (lord.task === 'campaign' || lord.task === 'besiege' ? 28 : 22) * dtSeconds * mult * 0.4;
        lord.x += (ldx / ldist) * Math.min(ldist, lSpeed);
        lord.y += (ldy / ldist) * Math.min(ldist, lSpeed);
      }
    }
    lords[lid] = lord;
  });

  // 4. Daily Living Simulation Tick
  let nextSeason = world.season;
  let nextWeather = world.weather;
  let nextTemp = world.temperatureC;
  let nextWindDir = world.windDirectionDeg ?? 45;
  let nextWindSpeed = world.windSpeed ?? 3;
  let nextWaveIntensity = world.waveIntensity ?? 0.7;

  if (dayChanged) {
    player.daysSurvived += 1;
    nextSeason = getSeasonForDay(nextDay);
    const wt = computeWeatherAndTemp(nextSeason, world.weather);
    nextWeather = wt.weather;
    nextTemp = wt.temp;

    nextWindDir = (nextWindDir + Math.round((Math.random() - 0.5) * 65) + 360) % 360;
    nextWindSpeed =
      nextWeather === 'storm' ? 5 : nextWeather === 'rain' ? 4 : Math.max(1, Math.min(4, Math.round(2 + Math.random() * 2)));
    nextWaveIntensity =
      nextWeather === 'storm' ? 1.65 : nextWeather === 'rain' ? 1.15 : 0.45 + nextWindSpeed * 0.14;

    // Aging every 120 days (1 year)
    if (nextDay % 120 === 1) {
      player.age += 1;
      player.family = player.family.map((f) => ({ ...f, age: f.age + 1 }));
      Object.keys(lords).forEach((lid) => {
        lords[lid] = { ...lords[lid], age: lords[lid].age + 1 };
      });
      logs = addLog(logs, nextDay, `حلّ عام جديد (${nextYear}م) — بلغت من العمر ${player.age} عاماً.`, 'dynasty');
    }

    // A. Player Army Food, Water & Wages
    const foodNeed = getPlayerDailyFoodNeed({ ...world, player });
    const waterNeed = Math.max(1, Math.round(foodNeed * 0.8));
    const wages = getPlayerDailyWages({ ...world, player });
    const inv = { ...player.inventory };

    if (inv.food >= foodNeed) {
      inv.food -= foodNeed;
      player.hunger = Math.min(100, player.hunger + 22);
      player.morale = Math.min(100, player.morale + 2);
    } else {
      inv.food = 0;
      player.hunger = Math.max(0, player.hunger - 22);
      player.morale = Math.max(0, player.morale - 14);
      logs = addLog(logs, nextDay, 'نفد الطعام في جيشك! تنخفض المعنويات ويهدد الجوع الجنود.', 'survival');
    }

    if (inv.water >= waterNeed) {
      inv.water -= waterNeed;
      player.thirst = Math.min(100, player.thirst + 24);
    } else {
      inv.water = 0;
      player.thirst = Math.max(0, player.thirst - 25);
      player.morale = Math.max(0, player.morale - 10);
    }

    if (nextSeason === 'winter' && !player.equipment.winterGear) {
      player.hp = Math.max(15, player.hp - 4);
      player.morale = Math.max(0, player.morale - 5);
    }

    if (player.gold >= wages) {
      player.gold -= wages;
    } else {
      player.gold = 0;
      player.morale = Math.max(0, player.morale - 15);
      logs = addLog(logs, nextDay, 'لم تتمكن من دفع رواتب الجنود اليوم! تراجعت المعنويات.', 'survival');
    }

    if (player.morale < 25 && totalArmyCount(player.army) > 3) {
      const nextArmy = { ...player.army };
      (Object.keys(nextArmy) as TroopType[]).forEach((t) => {
        if (nextArmy[t] > 0) {
          nextArmy[t] = Math.max(0, nextArmy[t] - Math.ceil(nextArmy[t] * 0.12));
        }
      });
      player.army = nextArmy;
      logs = addLog(logs, nextDay, 'هرب بعض الجنود بسبب تدني المعنويات ونقص المؤن.', 'survival');
    }

    const hiredPhysician = companions.find((c) => c.isHired && c.role === 'physician');
    const healRate = 1 + Math.floor(player.skills.medicine * 0.6) + (hiredPhysician ? Math.ceil(hiredPhysician.skillLevel * 0.5) : 0);
    const nextWounded = { ...player.wounded };
    const nextArmyHeal = { ...player.army };
    (Object.keys(nextWounded) as TroopType[]).forEach((t) => {
      if (nextWounded[t] > 0) {
        const healed = Math.min(nextWounded[t], healRate);
        nextWounded[t] -= healed;
        nextArmyHeal[t] += healed;
      }
    });
    player.wounded = nextWounded;
    player.army = nextArmyHeal;
    if (player.hunger > 35 && player.thirst > 35) {
      player.hp = Math.min(player.maxHp, player.hp + 5 + player.skills.medicine + (hiredPhysician ? 4 : 0));
    }

    // Companion Daily Simulation (Wages, Merchant Trade, Blacksmith Forge, Loyalty & Betrayal)
    const hiredComps = companions.filter((c) => c.isHired);
    const compWages = hiredComps.reduce((s, c) => s + c.dailyWage, 0);
    if (compWages > 0) {
      if (player.gold >= compWages) {
        player.gold -= compWages;
      } else {
        companions = companions.map((c) => (c.isHired ? { ...c, loyalty: Math.max(0, c.loyalty - 8) } : c));
        logs = addLog(logs, nextDay, 'تأخر صرف رواتب الحاشية والمرافقين مما أثار استياءهم!', 'politics');
      }
    }
    const hiredMerchant = hiredComps.find((c) => c.role === 'merchant');
    if (hiredMerchant) {
      const mGold = Math.round(45 + hiredMerchant.skillLevel * 9);
      player.gold += mGold;
    }
    const hiredSmith = hiredComps.find((c) => c.role === 'blacksmith');
    if (hiredSmith && inv.iron >= 2 && nextDay % 2 === 0) {
      inv.iron -= 2;
      inv.weapons_pack = (inv.weapons_pack || 0) + 1;
      logs = addLog(logs, nextDay, `صنع حدادك الخاص (${hiredSmith.nameAr}) صندوق أسلحة ودروع من الحديد الخام.`, 'trade');
    }
    companions = companions.map((c) => {
      if (!c.isHired) return c;
      if (c.loyalty < 18 && Math.random() < 0.35) {
        logs = addLog(logs, nextDay, `خانك المرافق ${c.nameAr} وغادر خدمتك بسبب تدني الولاء!`, 'politics');
        return { ...c, isHired: false, betrayed: true, assignedGovernorSettlementId: null, assignedSquadId: null };
      }
      return c;
    });

    // Royal Decrees & Royal Treasury Bank Interest
    const decrees = player.activeDecrees || [];
    if (decrees.includes('war_tax')) player.gold += 240;
    if (decrees.includes('caravan_charter')) player.gold += 160;
    if (decrees.includes('royal_bank') && (player.bankGold || 0) > 0 && nextDay % 5 === 0) {
      const interest = Math.round((player.bankGold || 0) * 0.02);
      player.bankGold = (player.bankGold || 0) + interest;
      logs = addLog(logs, nextDay, `أضاف البنك الملكي فائدة مركبة قدرها +${interest} دينار إلى خزينتك المودعة!`, 'trade');
    }

    // Periodic Economic State Shifts
    if (nextDay % 12 === 0) {
      const er = Math.random();
      economicState = er < 0.25 ? 'boom' : er < 0.42 ? 'famine' : 'normal';
      if (economicState === 'boom') {
        logs = addLog(logs, nextDay, 'تشهد القارة موجة ازدهار تجاري كبرى وتزدهر القوافل والأسواق!', 'trade');
      } else if (economicState === 'famine') {
        logs = addLog(logs, nextDay, 'موجة جفاف وقحط تضرب المزارع وترفع أسعار الطعام في القارة!', 'survival');
      }
    }

    // B. Player Properties & Owned Settlements Economy + Building Bonuses
    let dailyPropertyGold = 0;
    let dailyFoodBonus = 0;
    player.properties = player.properties.map((prop) => {
      const st = settlements[prop.settlementId];
      const atWar = st ? kingdoms[st.kingdomId]?.relations.player_kingdom === 'war' : false;
      const multProp = atWar ? 0.45 : st ? 0.6 + st.prosperity / 150 : 1;
      dailyPropertyGold += Math.round(prop.dailyIncome * multProp);
      dailyFoodBonus += prop.dailyFoodYield;
      return prop;
    });
    inv.food += dailyFoodBonus;
    player.inventory = inv;

    let dailyTaxGold = 0;
    Object.keys(settlements).forEach((sid) => {
      const st = { ...settlements[sid] };
      const bld = st.buildings || { walls: st.wallsLevel, granary: 1, market: 1, barracks: 1 };
      const ownerK = kingdoms[st.kingdomId];
      const sameCulture = ownerK ? ownerK.culture === st.culture : true;

      // Food & Barracks replenishment
      const foodGain = (st.type === 'village' ? 14 : 6) + bld.granary * 4;
      st.foodStock = Math.max(0, Math.min(600 + bld.granary * 150, st.foodStock + foodGain - (st.underSiegeBy ? 34 : 0)));

      if (st.underSiegeBy) {
        st.defenderMorale = Math.max(0, st.defenderMorale - (st.foodStock <= 0 ? 12 : 4));
      } else {
        st.defenderMorale = Math.min(100, st.defenderMorale + 3);
      }

      const pool = { ...st.recruitPool };
      const barBonus = bld.barracks;
      pool.infantry = Math.min(20 + barBonus * 2, (pool.infantry || 0) + 1);
      if (Math.random() < 0.45 + barBonus * 0.1) pool.archers = Math.min(16, (pool.archers || 0) + 1);
      if (st.type === 'city' && Math.random() < 0.35) pool.cavalry = Math.min(12, (pool.cavalry || 0) + 1);
      st.recruitPool = pool;

      // Garrison passive reinforcement from barracks when not besieged
      if (!st.underSiegeBy && totalArmyCount(st.garrison) < 55 + bld.barracks * 12 && Math.random() < 0.35) {
        st.garrison = { ...st.garrison, infantry: st.garrison.infantry + 1 };
      }

      // Loyalty, Security & Cultural Assimilation
      const taxDelta = st.taxRate === 'high' ? -2.4 : st.taxRate === 'low' ? 1.6 : 0.25;
      const govBonus = st.governorId ? 1.8 : -0.4;
      const culturePenalty = sameCulture ? 0.3 : -0.9;
      st.loyalty = Math.max(0, Math.min(100, st.loyalty + taxDelta + govBonus + culturePenalty));
      st.security = Math.max(10, Math.min(100, st.security + (st.underSiegeBy ? -3 : 0.5) + (totalArmyCount(st.garrison) > 25 ? 0.5 : -0.8)));

      // Prosperity shifts
      if (!st.underSiegeBy) {
        st.prosperity = Math.max(
          20,
          Math.min(100, st.prosperity + (st.taxRate === 'low' ? 0.5 : st.taxRate === 'high' ? -0.4 : 0.1) + bld.market * 0.15)
        );
      } else {
        st.prosperity = Math.max(10, st.prosperity - 2);
      }

      if (st.kingdomId === 'player_kingdom') {
        const taxMult = st.taxRate === 'high' ? 1.45 : st.taxRate === 'low' ? 0.65 : 1;
        const baseTax = (st.type === 'city' ? 210 : st.type === 'castle' ? 115 : 65) + bld.market * 38;
        const harborBonus = st.hasPort ? Math.round((st.harborTariffRate ?? 8) * 6 * (st.blockadedBy ? 0.35 : 1)) : 0;
        dailyTaxGold += Math.round(baseTax * (st.prosperity / 75) * taxMult) + harborBonus;
      }

      if (st.hasPort) {
        st.portSailorsPool = Math.min(40, (st.portSailorsPool ?? 15) + 2);
      }

      // Rebellion / Uprising Check (for ANY kingdom, including NPCs!)
      if (st.loyalty < 24 && Math.random() < 0.2) {
        st.loyalty = 48;
        parties.push({
          id: `rebel_${nextDay}_${sid}`,
          nameAr: `ثوار ${st.nameAr}`,
          kind: 'rebels',
          kingdomId: null,
          x: st.x + 22,
          y: st.y + 18,
          targetX: st.x,
          targetY: st.y,
          army: { ...emptyArmy(), infantry: 20, archers: 12, heavy_infantry: 6 },
          goldLoot: 360,
          foodLoot: 24,
        });
        logs = addLog(logs, nextDay, `اندلعت ثورة مسلحة في ${st.nameAr} بسبب السخط والضرائب!`, 'politics');
        history = addHistory(
          history,
          nextDay,
          nextYear,
          `ثورة في ${st.nameAr}`,
          `ثار السكان في ${st.nameAr} ضد حكم ${ownerK?.nameAr || ''}.`,
          'rebellion'
        );
      }

      // Dynamic Market Price Drift (+ Blockade Scarcity Markup!)
      const nextPrices = { ...st.marketPrices };
      (Object.keys(TRADE_GOODS) as TradeGoodId[]).forEach((g) => {
        const siegeMarkup = st.underSiegeBy && (g === 'food' || g === 'weapons_pack') ? 1.08 : 1;
        const blockadeMarkup = st.blockadedBy ? 1.12 : 1;
        const drift = (0.95 + Math.random() * 0.1) * siegeMarkup * blockadeMarkup;
        const base = TRADE_GOODS[g].basePrice;
        nextPrices[g] = Math.round(Math.max(base * 0.55, Math.min(base * 2.35, nextPrices[g] * drift)));
      });
      st.marketPrices = nextPrices;
      settlements[sid] = st;
    });

    // B2. Naval Patrols Intercepting Pirates & Smugglers + Sea Caravans + Port Blockades
    const removedPartyIds = new Set<string>();
    parties.forEach((patrol) => {
      if (removedPartyIds.has(patrol.id)) return;
      if (patrol.kind !== 'naval_patrol' && patrol.kind !== 'war_fleet') return;

      const pirate = parties.find(
        (other) =>
          !removedPartyIds.has(other.id) &&
          (other.kind === 'pirates' || other.kind === 'smugglers') &&
          Math.hypot(other.x - patrol.x, other.y - patrol.y) < 32
      );
      if (pirate) {
        if (armyPowerScore(patrol.army) >= armyPowerScore(pirate.army) * 0.85) {
          removedPartyIds.add(pirate.id);
          shipwrecks.push({
            id: `wreck_${nextDay}_${pirate.id}`,
            nameAr: `حطام ${pirate.nameAr}`,
            x: pirate.x,
            y: pirate.y,
            goldLoot: Math.round(pirate.goldLoot * 0.55),
            woodLoot: 14,
            foodLoot: 10,
            createdDay: nextDay,
          });
          logs = addLog(
            logs,
            nextDay,
            `اشتبكت ${patrol.nameAr} مع ${pirate.nameAr} وأغرقتها قرب الساحل!`,
            'naval'
          );
        }
      }

      // War fleet blockades enemy coastal ports if nearby
      if (patrol.kingdomId) {
        const patrolK = kingdoms[patrol.kingdomId];
        Object.values(settlements).forEach((s) => {
          if (
            s.hasPort &&
            s.kingdomId !== patrol.kingdomId &&
            patrolK?.relations[s.kingdomId] === 'war' &&
            Math.hypot(s.x - patrol.x, s.y - patrol.y) < 42
          ) {
            if (settlements[s.id].blockadedBy !== patrol.kingdomId) {
              settlements[s.id] = { ...settlements[s.id], blockadedBy: patrol.kingdomId };
              logs = addLog(
                logs,
                nextDay,
                `فرض أسطول ${patrolK.nameAr} حصاراً بحرياً على ميناء ${s.nameAr}!`,
                'naval'
              );
            }
          } else if (s.blockadedBy === patrol.kingdomId && patrolK?.relations[s.kingdomId] !== 'war') {
            settlements[s.id] = { ...settlements[s.id], blockadedBy: null };
          }
        });
      }
    });

    if (removedPartyIds.size > 0) {
      parties = parties.filter((p) => !removedPartyIds.has(p.id));
    }

    // Respawn pirates if count falls low
    const pirateCount = parties.filter((p) => p.kind === 'pirates').length;
    if (pirateCount < 3 && Math.random() < 0.45) {
      const wp = seaWaypoints[Math.floor(Math.random() * seaWaypoints.length)];
      parties.push({
        id: `pirate_${nextDay}_${Math.random().toString(36).slice(2, 5)}`,
        nameAr: 'أسطول قراصنة متجدد',
        kind: 'pirates',
        banditVariant: 'coastal_pirate',
        leaderNameAr: 'القبطان الغامض كيروس',
        bountyGold: 460 + Math.round(Math.random() * 200),
        kingdomId: null,
        x: wp[0],
        y: wp[1],
        targetX: 485,
        targetY: 645,
        army: { ...emptyArmy(), infantry: 14, archers: 10, crossbowmen: 4 },
        ships: { ...emptyFleet(), scout_ship: 1, war_galley: 1 },
        goldLoot: 580,
        foodLoot: 28,
      });
    }

    // Random Sea Voyage Events when sailing at sea
    if (player.fleet?.isAtSea && !pendingSeaEvent && Math.random() < 0.22) {
      const roll = Math.random();
      if (roll < 0.28 || nextWeather === 'storm') {
        pendingSeaEvent = {
          id: `sea_ev_${nextDay}`,
          kind: 'storm',
          titleAr: 'عاصفة بحرية عاتية!',
          descriptionAr: `تلاطمت الأمواج وارتفعت الرياح بسرعة ${nextWindSpeed} عقدة في عرض البحر! قبطان سفينتك ينتظر أوامرك لتجاوز الإعصار.`,
          choices: [
            { id: 'brace', labelAr: 'توجيه الملاح لعبور العاصفة بحذر', effectSummaryAr: 'يعتمد على مهارة البقاء وقد يتضرر الهيكل قليلاً' },
            { id: 'jettison', labelAr: 'تخفيف الحمولة بإنزال 4 مؤن لضمان سلامة السفن', effectSummaryAr: 'تجنب أضرار الهيكل والمعنويات' },
          ],
        };
      } else if (roll < 0.55) {
        pendingSeaEvent = {
          id: `sea_ev_${nextDay}`,
          kind: 'wreck',
          titleAr: 'صناديق وحطام طافٍ على الأمواج',
          descriptionAr: 'رصد المراقب في الصاري حطام سفينة تجارية وبعض الصناديق المطفوة في عرض البحر.',
          choices: [
            { id: 'salvage', labelAr: 'إنزال القوارب لانتشال الغنائم والأخشاب', effectSummaryAr: '+ذهب وأخشاب ومؤن للأسطول' },
            { id: 'ignore', labelAr: 'مواصلة الإبحار بأقصى سرعة', effectSummaryAr: '+معنويات الطاقم' },
          ],
        };
      } else if (roll < 0.78) {
        pendingSeaEvent = {
          id: `sea_ev_${nextDay}`,
          kind: 'castaways',
          titleAr: 'بحارة ناجون على طوف خشبي',
          descriptionAr: 'شاهدتم بحارة متمرسين تقطعت بهم السبل بعد هجوم قراصنة، يطلبون الانضمام إلى سفينتك.',
          choices: [
            { id: 'hire', labelAr: 'إنقاذهم وضمهم للطاقم (-5 ماء وطعام)', effectSummaryAr: '+6 بحارة +معنويات وشهرة' },
            { id: 'drop', labelAr: 'تزويدهم بالماء فقط وتركهم لأقرب ساحل', effectSummaryAr: '+4 شهرة' },
          ],
        };
      } else {
        pendingSeaEvent = {
          id: `sea_ev_${nextDay}`,
          kind: 'smuggler',
          titleAr: 'زورق مهربين في الضباب',
          descriptionAr: 'اقترب منك زورق صامت يعرض بضائع مهربة وأسلحة بأسعار زهيدة في عرض البحر.',
          choices: [
            { id: 'deal', labelAr: 'شراء أسلحة وأخشاب مهربة (-180 دينار)', effectSummaryAr: '+2 صناديق أسلحة +8 أخشاب' },
            { id: 'seize', labelAr: 'مصادرة بضائعهم بالقوة!', effectSummaryAr: '+220 دينار غنيمة' },
          ],
        };
      }
    }

    // C. War Tributes & Kingdom Treasuries
    (Object.keys(kingdoms) as KingdomId[]).forEach((kId) => {
      const k = { ...kingdoms[kId] };
      if (k.tributePerDay) {
        (Object.keys(k.tributePerDay) as KingdomId[]).forEach((toK) => {
          const amt = k.tributePerDay?.[toK] || 0;
          if (amt > 0) {
            k.treasury = Math.max(0, k.treasury - amt);
            if (toK === 'player_kingdom') {
              player.gold += amt;
            } else if (kingdoms[toK]) {
              kingdoms[toK] = { ...kingdoms[toK], treasury: kingdoms[toK].treasury + amt };
            }
          }
        });
      }
      kingdoms[kId] = k;
    });

    if (dailyPropertyGold + dailyTaxGold > 0) {
      player.gold += dailyPropertyGold + dailyTaxGold;
    }

    // D. Active Military Campaigns & Autonomous AI Sieges (Every day progression!)
    const updatedCampaigns: MilitaryCampaign[] = [];
    campaigns.forEach((camp) => {
      const targetS = settlements[camp.targetSettlementId];
      const campK = kingdoms[camp.kingdomId];
      if (!targetS || !campK || campK.isFallen || targetS.kingdomId === camp.kingdomId) {
        return; // campaign ended
      }
      if (campK.relations[targetS.kingdomId] !== 'war') {
        if (targetS.underSiegeBy === camp.kingdomId) {
          settlements[targetS.id] = { ...targetS, underSiegeBy: null, siegeProgress: 0 };
        }
        return;
      }

      // Direct participating lords to target
      let attackersAtGate = 0;
      let combinedAttackPower = 0;
      camp.participatingLordIds.forEach((lid) => {
        const l = lords[lid];
        if (l && !l.isPrisoner) {
          lords[lid] = { ...l, targetSettlementId: targetS.id, task: 'besiege' };
          if (Math.hypot(l.x - targetS.x, l.y - targetS.y) < 22) {
            attackersAtGate += 1;
            combinedAttackPower += armyPowerScore(l.army);
          }
        }
      });

      if (attackersAtGate > 0) {
        camp.status = 'besieging';
        const st = { ...settlements[targetS.id] };
        st.underSiegeBy = camp.kingdomId;
        const wallFactor = 1 + (st.buildings?.walls || st.wallsLevel) * 0.22;
        const garPow = armyPowerScore(st.garrison) * wallFactor;
        const siegeTickGain = combinedAttackPower > garPow * 0.7 ? 24 : 11;
        st.siegeProgress = Math.min(100, st.siegeProgress + siegeTickGain);
        settlements[st.id] = st;

        // Add visible Battle Zone marker
        if (!battleZones.some((bz) => Math.hypot(bz.x - st.x, bz.y - st.y) < 15)) {
          battleZones.push({
            id: `bz_${nextDay}_${st.id}`,
            x: st.x,
            y: st.y,
            labelAr: `حصار ${st.nameAr}`,
            expiresDay: nextDay + 3,
          });
        }

        // Capture when siegeProgress >= 100 or defender morale collapses
        if (st.siegeProgress >= 100 || st.defenderMorale <= 8) {
          const oldKingdomId = st.kingdomId;
          const oldKName = kingdoms[oldKingdomId]?.nameAr || '';
          st.kingdomId = camp.kingdomId;
          st.loyalty = 42;
          st.underSiegeBy = null;
          st.siegeProgress = 0;
          st.defenderMorale = 75;
          st.garrison = { ...emptyArmy(), infantry: 20, archers: 14, heavy_infantry: 10 };
          settlements[st.id] = st;

          logs = addLog(
            logs,
            nextDay,
            `سقطت ${st.nameAr} بعد حصار طويل وسيطرت عليها ${campK.nameAr} من ${oldKName}!`,
            'war'
          );
          history = addHistory(
            history,
            nextDay,
            nextYear,
            `فتح ${st.nameAr}`,
            `انتزعت جيوش ${campK.nameAr} السيطرة على ${st.nameAr} من ${oldKName}.`,
            'conquest'
          );
          camp.status = 'completed';
          return;
        }
      }
      updatedCampaigns.push(camp);
    });
    campaigns = updatedCampaigns;

    // E. Autonomous Kingdoms AI & Living History (Every 3 days)
    if (nextDay % 3 === 0) {
      const npcKingdomIds = (Object.keys(kingdoms) as KingdomId[]).filter(
        (k) => k !== 'player_kingdom' && !kingdoms[k].isFallen
      );

      // Check if any kingdom has fallen (0 settlements remaining)
      npcKingdomIds.forEach((kId) => {
        const ownedCount = Object.values(settlements).filter((s) => s.kingdomId === kId).length;
        if (ownedCount === 0 && !kingdoms[kId].isFallen) {
          kingdoms[kId] = { ...kingdoms[kId], isFallen: true };
          logs = addLog(logs, nextDay, `سقطت ${kingdoms[kId].nameAr} بالكامل وانمحت من خريطة القوى!`, 'history');
          history = addHistory(
            history,
            nextDay,
            nextYear,
            `سقوط ${kingdoms[kId].nameAr}`,
            `فقدت ${kingdoms[kId].nameAr} آخر معاقلها وانقرض نفوذها السياسي.`,
            'fall'
          );
        }
      });

      const activeNpcs = npcKingdomIds.filter((k) => !kingdoms[k].isFallen);
      if (activeNpcs.length >= 2) {
        const kA = activeNpcs[Math.floor(Math.random() * activeNpcs.length)];
        const kB = activeNpcs[Math.floor(Math.random() * activeNpcs.length)];
        if (kA !== kB) {
          const status = kingdoms[kA].relations[kB];
          if ((status === 'peace' || status === 'non_aggression') && Math.random() < 0.14) {
            kingdoms[kA] = { ...kingdoms[kA], relations: { ...kingdoms[kA].relations, [kB]: 'war' } };
            kingdoms[kB] = { ...kingdoms[kB], relations: { ...kingdoms[kB].relations, [kA]: 'war' } };
            logs = addLog(logs, nextDay, `أعلنت ${kingdoms[kA].nameAr} الحرب رسمياً على ${kingdoms[kB].nameAr}!`, 'war');
            history = addHistory(
              history,
              nextDay,
              nextYear,
              `حرب بين ${kingdoms[kA].nameAr} و${kingdoms[kB].nameAr}`,
              `تجددت الصراعات الحدودية باندلاع حرب شاملة بين المملكتين.`,
              'war'
            );
          } else if (status === 'war' && Math.random() < 0.1) {
            kingdoms[kA] = { ...kingdoms[kA], relations: { ...kingdoms[kA].relations, [kB]: 'peace' }, warExhaustion: 0 };
            kingdoms[kB] = { ...kingdoms[kB], relations: { ...kingdoms[kB].relations, [kA]: 'peace' }, warExhaustion: 0 };
            logs = addLog(logs, nextDay, `تم توقيع معاهدة سلام وتعويضات بين ${kingdoms[kA].nameAr} و${kingdoms[kB].nameAr}.`, 'politics');
            history = addHistory(
              history,
              nextDay,
              nextYear,
              `معاهدة صلح`,
              `وقّعت ${kingdoms[kA].nameAr} و${kingdoms[kB].nameAr} معاهدة سلام بعد استنزاف الجيوش.`,
              'treaty'
            );
          } else if (status === 'peace' && Math.random() < 0.08) {
            const newSt = Math.random() < 0.5 ? 'alliance' : 'trade_pact';
            kingdoms[kA] = { ...kingdoms[kA], relations: { ...kingdoms[kA].relations, [kB]: newSt } };
            kingdoms[kB] = { ...kingdoms[kB], relations: { ...kingdoms[kB].relations, [kA]: newSt } };
            logs = addLog(
              logs,
              nextDay,
              newSt === 'alliance'
                ? `عقدت ${kingdoms[kA].nameAr} تحالفاً عسكرياً مع ${kingdoms[kB].nameAr}.`
                : `أُبرمت اتفاقية تجارية بين ${kingdoms[kA].nameAr} و${kingdoms[kB].nameAr}.`,
              'politics'
            );
          } else if (status === 'alliance' && Math.random() < 0.04) {
            // Alliance Collapse!
            kingdoms[kA] = { ...kingdoms[kA], relations: { ...kingdoms[kA].relations, [kB]: 'peace' } };
            kingdoms[kB] = { ...kingdoms[kB], relations: { ...kingdoms[kB].relations, [kA]: 'peace' } };
            logs = addLog(logs, nextDay, `انهار التحالف القديم بين ${kingdoms[kA].nameAr} و${kingdoms[kB].nameAr}!`, 'history');
          }
        }
      }

      // Launch new Military Campaigns for kingdoms at war
      activeNpcs.forEach((kId) => {
        const hasCamp = campaigns.some((c) => c.kingdomId === kId);
        if (!hasCamp) {
          const enemySets = Object.values(settlements).filter(
            (s) => s.kingdomId !== kId && kingdoms[kId].relations[s.kingdomId] === 'war'
          );
          const myLords = Object.values(lords).filter((l) => l.kingdomId === kId && !l.isPrisoner);
          if (enemySets.length > 0 && myLords.length > 0 && Math.random() < 0.5) {
            const target = enemySets[Math.floor(Math.random() * enemySets.length)];
            campaigns.push({
              id: `camp_${nextDay}_${kId}`,
              kingdomId: kId,
              targetSettlementId: target.id,
              marshalLordId: myLords[0].id,
              participatingLordIds: myLords.map((l) => l.id),
              startedDay: nextDay,
              status: 'marching',
            });
            logs = addLog(
              logs,
              nextDay,
              `حشدت ${kingdoms[kId].nameAr} حملة عسكرية كبرى متجهة نحو ${target.nameAr}!`,
              'war'
            );
          }
        }
      });

      // Lord Patrols & Replenishment (when not campaigning)
      Object.keys(lords).forEach((lid) => {
        const lord = { ...lords[lid] };
        if (lord.isPrisoner) return;
        const inCamp = campaigns.some((c) => c.participatingLordIds.includes(lid));
        if (!inCamp) {
          const friendly = Object.values(settlements).filter((s) => s.kingdomId === lord.kingdomId);
          if (friendly.length > 0) {
            const pat = friendly[Math.floor(Math.random() * friendly.length)];
            lord.targetSettlementId = pat.id;
            lord.task = 'patrol';
            if (totalArmyCount(lord.army) < 95) {
              lord.army = { ...lord.army, infantry: lord.army.infantry + 2, archers: lord.army.archers + 1 };
            }
          }
        }
        lords[lid] = lord;
      });
    }

    // F. Living History Random Monarch Death / Heir Coronation / Noble Secession (Every 15 days)
    if (nextDay % 15 === 0 && Math.random() < 0.45) {
      const kingLords = Object.values(lords).filter((l) => l.isKing && !l.isPrisoner && !kingdoms[l.kingdomId]?.isFallen);
      if (kingLords.length > 0) {
        const kLord = kingLords[Math.floor(Math.random() * kingLords.length)];
        const k = kingdoms[kLord.kingdomId];
        if (k && (kLord.age > 55 || Math.random() < 0.25)) {
          const newKingName = k.crownPrinceNameAr || `وريث ${k.dynastyNameAr}`;
          kingdoms[k.id] = {
            ...k,
            rulerNameAr: newKingName,
            crownPrinceNameAr: `الأمير الشاب من ${k.dynastyNameAr}`,
          };
          lords[kLord.id] = {
            ...kLord,
            nameAr: newKingName,
            age: 26,
          };
          logs = addLog(logs, nextDay, `توفي ${kLord.nameAr} واعتلى ولي العهد ${newKingName} عرش ${k.nameAr}!`, 'history');
          history = addHistory(
            history,
            nextDay,
            nextYear,
            `تتويج ${newKingName}`,
            `بعد رحيل ${kLord.nameAr}، استلم ${newKingName} مقاليد الحكم في ${k.nameAr}.`,
            'succession'
          );
        }
      }
    }

    // G. Quest Progress (Gold quest)
    player.activeQuests = player.activeQuests.map((q) => {
      if (q.id === 'q_trade' && !q.completed) {
        const prog = Math.max(q.progress, player.gold);
        if (prog >= q.goal) {
          player.gold += q.rewardGold;
          player.renown += q.rewardRenown;
          logs = addLog(logs, nextDay, `أتممت مهمة "${q.titleAr}" وحصلت على ${q.rewardGold} دينار!`, 'trade');
          return { ...q, progress: q.goal, completed: true };
        }
        return { ...q, progress: prog };
      }
      return q;
    });

    // H. Player Old Age Succession
    if (player.age >= 72 && Math.random() < 0.08) {
      const heir = player.family.find((f) => f.isHeir) || player.family[0];
      if (heir) {
        logs = addLog(logs, nextDay, `توفي ${player.nameAr} بسلام وانتقل العرش إلى الوريث ${heir.nameAr}!`, 'dynasty');
        history = addHistory(
          history,
          nextDay,
          nextYear,
          `انتقال العرش إلى ${heir.nameAr}`,
          `تولى ${heir.nameAr} قيادة السلالة بعد وفاة ${player.nameAr}.`,
          'succession'
        );
        player.nameAr = heir.nameAr;
        player.age = Math.max(18, heir.age);
        player.hp = 100;
        player.family = player.family.filter((f) => f.id !== heir.id);
      } else {
        player.isDead = true;
      }
    }

    // I. Living AI Council & Kingdom Events (Every 7 days when clear)
    if (nextDay % 7 === 0 && !pendingCouncilEvent && !pendingSeaEvent) {
      const activeNpcs = (Object.keys(kingdoms) as KingdomId[]).filter(
        (k) => k !== 'player_kingdom' && !kingdoms[k].isFallen
      );
      const myK = player.allegianceKingdomId || 'player_kingdom';
      const hasSpy = companions.some((c) => c.isHired && c.role === 'spy');
      const randKId = activeNpcs[Math.floor(Math.random() * activeNpcs.length)];
      const randK = randKId ? kingdoms[randKId] : null;
      const randLord = Object.values(lords).find((l) => !l.isPrisoner && !l.isKing);
      const randCity = Object.values(settlements).find((s) => s.type === 'city');
      const rollEv = Math.random();

      if (hasSpy && randLord && rollEv < 0.22) {
        pendingCouncilEvent = {
          id: `ce_${nextDay}`,
          kind: 'coup_plot',
          lordId: randLord.id,
          titleAr: 'تقرير سري من الجاسوس: مؤامرة في القصر!',
          descriptionAr: `كشف جاسوسك عن لقاء سري يخطط فيه بعض المتآمرين قرب بلاط ${randLord.nameAr} لزعزعة الاستقرار.`,
          choices: [
            { id: 'arrest', labelAr: 'اعتقال المتآمرين علناً وفرض الهيبة', effectSummaryAr: '+18 هيبة +12 شهرة +220د مصادرة' },
            { id: 'bribe', labelAr: 'استمالة الدائرة المقربة بالمال (-250د)', effectSummaryAr: '+18 علاقة مع اللورد وتفادي الفتنة' },
          ],
        };
      } else if (randK && kingdoms[myK]?.relations[randK.id] === 'peace' && rollEv < 0.45) {
        pendingCouncilEvent = {
          id: `ce_${nextDay}`,
          kind: 'alliance_offer',
          kingdomId: randK.id,
          titleAr: `مبعوث ملكي من ${randK.nameAr}`,
          descriptionAr: `أرسل ${randK.rulerNameAr} مبعوثاً يعرض توقيع ميثاق تحالف ومصالح مشتركة لتعزيز الأمن التجاري والعسكري.`,
          choices: [
            { id: 'accept', labelAr: 'قبول التحالف وتبادل الرايات', effectSummaryAr: 'تحالف عسكري +15 شهرة +10 هيبة' },
            { id: 'trade_only', labelAr: 'الاكتفاء باتفاقية تجارية مفتوحة', effectSummaryAr: 'معاهدة تجارة +250 دينار رسوم' },
            { id: 'decline', labelAr: 'الرفض والمحافظة على حرية القرار', effectSummaryAr: 'تبقى العلاقة محايدة' },
          ],
        };
      } else if (randLord && rollEv < 0.65) {
        pendingCouncilEvent = {
          id: `ce_${nextDay}`,
          kind: 'lord_demand',
          lordId: randLord.id,
          titleAr: `مطلب اللورد ${randLord.nameAr}`,
          descriptionAr: `يطالب ${randLord.nameAr} بمنحة عسكرية أو اعتراف سياسي لتغطية نفقات فرسانه وحامياته.`,
          choices: [
            { id: 'grant', labelAr: 'منحه 400 دينار دعماً لفرسانه', effectSummaryAr: '+20 علاقة مع اللورد +10 هيبة' },
            { id: 'refuse', labelAr: 'رفض المطلب وتأكيد سيادة المجلس', effectSummaryAr: '-10 علاقة مع اللورد' },
          ],
        };
      } else if (randCity && rollEv < 0.85) {
        pendingCouncilEvent = {
          id: `ce_${nextDay}`,
          kind: 'city_famine',
          settlementId: randCity.id,
          titleAr: `نداء استغاثة من ${randCity.nameAr}`,
          descriptionAr: `تشهد مخازن ${randCity.nameAr} نقصاً حاداً في الحبوب والتموين، وينتظر الأهالي قافلة إغاثة.`,
          choices: [
            { id: 'send_food', labelAr: 'إرسال 10 وحدات طعام لإغاثة المدينة', effectSummaryAr: '+15 ولاء المدينة +20 شهرة +12 هيبة' },
            { id: 'ignore', labelAr: 'الاحتفاظ بالمؤن لحملات الجيش', effectSummaryAr: 'تحافظ على مخزونك الحالي' },
          ],
        };
      } else {
        pendingCouncilEvent = {
          id: `ce_${nextDay}`,
          kind: 'festival',
          titleAr: 'مهرجان الفروسية السنوي في القارة',
          descriptionAr: 'توافد الفرسان والتجار إلى الساحات الكبرى للاحتفال بالموسم وعقد البطولات والمبارزات.',
          choices: [
            { id: 'sponsor', labelAr: 'رعاية الاحتفال الملكي (-300د)', effectSummaryAr: '+25 شهرة +18 هيبة +8 معنويات الجيش' },
            { id: 'attend', labelAr: 'الحضور ومخالطة النبلاء والتجار', effectSummaryAr: '+10 شهرة +4 معنويات' },
          ],
        };
      }
    }
  }

  return {
    ...world,
    day: nextDay,
    year: nextYear,
    hour: nextHour,
    season: nextSeason,
    weather: nextWeather,
    temperatureC: nextTemp,
    windDirectionDeg: nextWindDir,
    windSpeed: nextWindSpeed,
    waveIntensity: nextWaveIntensity,
    timeOfDay: getTimeOfDay(nextHour),
    kingdoms,
    settlements,
    lords,
    companions,
    parties,
    hideouts,
    shipwrecks,
    pendingSeaEvent,
    pendingCouncilEvent,
    economicState,
    campaigns,
    battleZones,
    history,
    player,
    logs,
  };
}

export function resolveCouncilEvent(world: GameWorldState, choiceId: string): GameWorldState {
  const ev = world.pendingCouncilEvent;
  if (!ev) return world;
  let player = { ...world.player };
  const kingdoms = { ...world.kingdoms };
  const lords = { ...world.lords };
  const settlements = { ...world.settlements };
  let logs = [...world.logs];
  const myK = player.allegianceKingdomId || 'player_kingdom';

  if (ev.kind === 'coup_plot') {
    if (choiceId === 'arrest') {
      player.prestige = (player.prestige || 0) + 18;
      player.renown += 12;
      player.gold += 220;
      logs = addLog(logs, world.day, 'أحبطت مؤامرة في القصر وصادرت أموال المتآمرين (+18 هيبة).', 'politics');
    } else if (choiceId === 'bribe' && ev.lordId && lords[ev.lordId] && player.gold >= 250) {
      player.gold -= 250;
      lords[ev.lordId] = { ...lords[ev.lordId], relation: Math.min(100, lords[ev.lordId].relation + 18) };
      logs = addLog(logs, world.day, `احتويت الخلاف مع ${lords[ev.lordId].nameAr} بدهاء دبلوماسي.`, 'politics');
    }
  } else if (ev.kind === 'alliance_offer' && ev.kingdomId && kingdoms[ev.kingdomId]) {
    if (choiceId === 'accept') {
      kingdoms[myK] = { ...kingdoms[myK], relations: { ...kingdoms[myK].relations, [ev.kingdomId]: 'alliance' } };
      kingdoms[ev.kingdomId] = { ...kingdoms[ev.kingdomId], relations: { ...kingdoms[ev.kingdomId].relations, [myK]: 'alliance' } };
      player.renown += 15;
      player.prestige = (player.prestige || 0) + 10;
      logs = addLog(logs, world.day, `تم توقيع تحالف عسكري رسمي مع ${kingdoms[ev.kingdomId].nameAr}!`, 'politics');
    } else if (choiceId === 'trade_only') {
      kingdoms[myK] = { ...kingdoms[myK], relations: { ...kingdoms[myK].relations, [ev.kingdomId]: 'trade_pact' } };
      kingdoms[ev.kingdomId] = { ...kingdoms[ev.kingdomId], relations: { ...kingdoms[ev.kingdomId].relations, [myK]: 'trade_pact' } };
      player.gold += 250;
      logs = addLog(logs, world.day, `أُبرمت معاهدة تجارية مع ${kingdoms[ev.kingdomId].nameAr} (+250د).`, 'trade');
    }
  } else if (ev.kind === 'lord_demand' && ev.lordId && lords[ev.lordId]) {
    if (choiceId === 'grant' && player.gold >= 400) {
      player.gold -= 400;
      lords[ev.lordId] = { ...lords[ev.lordId], relation: Math.min(100, lords[ev.lordId].relation + 20) };
      player.prestige = (player.prestige || 0) + 10;
      logs = addLog(logs, world.day, `أكرمت اللورد ${lords[ev.lordId].nameAr} بـ 400 دينار وكسبت ولاءه.`, 'politics');
    } else {
      lords[ev.lordId] = { ...lords[ev.lordId], relation: Math.max(-100, lords[ev.lordId].relation - 10) };
    }
  } else if (ev.kind === 'city_famine' && ev.settlementId && settlements[ev.settlementId]) {
    if (choiceId === 'send_food' && player.inventory.food >= 10) {
      player.inventory = { ...player.inventory, food: player.inventory.food - 10 };
      settlements[ev.settlementId] = {
        ...settlements[ev.settlementId],
        loyalty: Math.min(100, settlements[ev.settlementId].loyalty + 15),
        foodStock: settlements[ev.settlementId].foodStock + 45,
      };
      player.renown += 20;
      player.prestige = (player.prestige || 0) + 12;
      logs = addLog(logs, world.day, `أغثت ${settlements[ev.settlementId].nameAr} بالقوافل الغذائية ونلت محبة سكانها!`, 'trade');
    }
  } else if (ev.kind === 'festival') {
    if (choiceId === 'sponsor' && player.gold >= 300) {
      player.gold -= 300;
      player.renown += 25;
      player.prestige = (player.prestige || 0) + 18;
      player.morale = Math.min(100, player.morale + 8);
      logs = addLog(logs, world.day, 'رعيت مهرجان الفروسية الملكي وحصدت شهرة وهيبة واسعة!', 'politics');
    } else {
      player.renown += 10;
      player.morale = Math.min(100, player.morale + 4);
    }
  }

  return {
    ...world,
    player,
    kingdoms,
    lords,
    settlements,
    pendingCouncilEvent: null,
    logs,
  };
}

export function resolveSeaEvent(world: GameWorldState, choiceId: string): GameWorldState {
  const ev = world.pendingSeaEvent;
  if (!ev) return world;
  let player = { ...world.player };
  const fleet = player.fleet ? { ...player.fleet } : undefined;
  let logs = [...world.logs];

  if (ev.kind === 'storm') {
    if (choiceId === 'jettison' && player.inventory.food >= 4) {
      player.inventory = { ...player.inventory, food: player.inventory.food - 4 };
      logs = addLog(logs, world.day, 'تجاوز الأسطول العاصفة بسلام بعد تخفيف الحمولة.', 'naval');
    } else {
      const dmg = Math.max(8, 28 - player.skills.survival * 2);
      if (fleet && fleet.ownedShips) {
        fleet.ownedShips = fleet.ownedShips.map((s) => ({
          ...s,
          hullHp: Math.max(20, s.hullHp - dmg),
        }));
        fleet.navalMorale = Math.max(40, fleet.navalMorale - 6);
      }
      logs = addLog(logs, world.day, `ضربت العاصفة السفن وتضررت الهياكل بمقدار ${dmg} نقطة!`, 'naval');
    }
  } else if (ev.kind === 'wreck') {
    if (choiceId === 'salvage') {
      const g = 180 + Math.round(Math.random() * 140);
      player.gold += g;
      player.inventory = {
        ...player.inventory,
        wood: player.inventory.wood + 6,
        food: player.inventory.food + 5,
      };
      logs = addLog(logs, world.day, `انتشلت من حطام السفينة ${g} دينار و6 أخشاب و5 مؤن!`, 'naval');
    } else if (fleet) {
      fleet.navalMorale = Math.min(100, fleet.navalMorale + 5);
    }
  } else if (ev.kind === 'castaways') {
    if (choiceId === 'hire' && player.inventory.food >= 5 && player.inventory.water >= 5) {
      player.inventory = {
        ...player.inventory,
        food: player.inventory.food - 5,
        water: player.inventory.water - 5,
      };
      if (fleet) {
        fleet.sailors = (fleet.sailors || 0) + 6;
        fleet.navalMorale = Math.min(100, fleet.navalMorale + 6);
      }
      player.renown += 6;
      logs = addLog(logs, world.day, 'أنقذت البحارة الناجين وانضم 6 بحارة متمرسين إلى طاقمك!', 'naval');
    } else {
      player.renown += 4;
    }
  } else if (ev.kind === 'smuggler') {
    if (choiceId === 'deal' && player.gold >= 180) {
      player.gold -= 180;
      player.inventory = {
        ...player.inventory,
        weapons_pack: player.inventory.weapons_pack + 2,
        wood: player.inventory.wood + 8,
      };
      logs = addLog(logs, world.day, 'أتممت صفقة سرية في البحر وحصلت على أسلحة وأخشاب.', 'trade');
    } else {
      player.gold += 220;
      logs = addLog(logs, world.day, 'صادرت حمولة المهربين وغنمت 220 ديناراً!', 'naval');
    }
  }

  player.fleet = fleet;
  return {
    ...world,
    player,
    pendingSeaEvent: null,
    logs,
  };
}

export function applyBattleOutcome(
  world: GameWorldState,
  context: ActiveBattleContext,
  result: BattleResult
): GameWorldState {
  let player = { ...world.player };
  const settlements = { ...world.settlements };
  const kingdoms = { ...world.kingdoms };
  const lords = { ...world.lords };
  let parties = [...world.parties];
  let hideouts = [...(world.hideouts || [])];
  let shipwrecks = [...(world.shipwrecks || [])];
  let history = [...(world.history || [])];
  let logs = [...world.logs];

  const isTournament = context.mode === 'tournament';
  const hasPhysician = (world.companions || []).some((c) => c.isHired && c.role === 'physician');

  const nextArmy = { ...player.army };
  const nextWounded = { ...player.wounded };
  let totalPlayerLoss = 0;

  if (!isTournament) {
    (Object.keys(result.playerCasualties) as TroopType[]).forEach((t) => {
      let dead = result.playerCasualties[t] || 0;
      let wnd = result.playerWounded[t] || 0;
      if (hasPhysician && dead > 0) {
        const saved = Math.max(1, Math.floor(dead * 0.25));
        dead -= saved;
        wnd += saved;
      }
      totalPlayerLoss += dead;
      nextArmy[t] = Math.max(0, (nextArmy[t] || 0) - dead - wnd);
      nextWounded[t] = (nextWounded[t] || 0) + wnd;
    });
  }
  player.army = nextArmy;
  player.wounded = nextWounded;
  player.hp = isTournament ? player.maxHp : Math.max(12, Math.round(result.playerHpRemaining));
  player.fatigue = Math.max(12, player.fatigue - (isTournament ? 8 : 16));

  // Chronicle Entry & XP
  const chronicleEntry: BattleChronicleEntry = {
    id: `chron_${Date.now()}`,
    day: world.day,
    year: world.year,
    enemyNameAr: context.enemyNameAr,
    mode: isTournament ? 'tournament' : context.mode === 'town' ? 'battle' : context.mode,
    victory: result.victory,
    playerLosses: totalPlayerLoss,
    enemyLosses: result.enemyCasualties,
    renownGained: result.victory ? result.renownGained : 0,
  };
  player.battleHistory = [chronicleEntry, ...(player.battleHistory || [])].slice(0, 40);

  if (result.victory) {
    const xpGain = isTournament ? 45 : context.mode === 'siege' ? 75 : 38;
    let nextXp = (player.xp || 0) + xpGain;
    let nextSp = player.skillPoints || 0;
    while (nextXp >= 100) {
      nextXp -= 100;
      nextSp += 1;
    }
    player.xp = nextXp;
    player.skillPoints = nextSp;
    player.gold += result.lootGold + (result.bountyEarned || 0) + (isTournament ? 450 : 0);
    player.inventory = {
      ...player.inventory,
      food: player.inventory.food + result.lootFood,
    };
    player.prisoners += isTournament ? 0 : result.prisonersCaptured;
    player.renown += result.renownGained + (isTournament ? 24 : 0);
    player.prestige = (player.prestige || 0) + (isTournament ? 18 : context.mode === 'siege' ? 22 : 8);
    player.morale = Math.min(100, player.morale + 10);

    if (isTournament) {
      player.tournamentsWon = (player.tournamentsWon || 0) + 1;
      logs = addLog(
        logs,
        world.day,
        `تُوّجت بطلاً في ${context.enemyNameAr}! فزت بـ 450 دينار + غنيمة و24 شهرة.`,
        'war'
      );
      if (player.tournamentsWon >= 2 && player.relics) {
        player.relics = player.relics.map((r) =>
          r.id === 'champion_crest' ? { ...r, unlocked: true } : r
        );
      }
    } else {
      player.battlesWon += 1;
    }

    // Random Bannerlord Gear Drop on Battle/Tournament Victory!
    if (!isTournament && Math.random() < 0.45) {
      const pool = GEAR_CATALOG.filter((g) => g.tier && g.tier <= 3);
      const dropDef = pool[Math.floor(Math.random() * pool.length)];
      if (dropDef) {
        const dropItem: InventoryItem = createGearItem(dropDef.defId, 1);
        player.bagItems = [dropItem, ...(player.bagItems || [])];
        logs = addLog(logs, world.day, `غنمت من أرض المعركة: ${dropItem.nameAr}!`, 'war');
      }
    }

    // Relic Unlocks
    if (player.relics) {
      player.relics = player.relics.map((r) => {
        if (r.unlocked) return r;
        if (r.id === 'blade_nord' && player.battlesWon >= 5) return { ...r, unlocked: true };
        if (r.id === 'astrolabe_maris' && (player.fleet?.piratesDefeated || 0) >= 2) return { ...r, unlocked: true };
        if (r.id === 'crown_aurelia' && (player.rank === 'king' || player.rank === 'emperor')) return { ...r, unlocked: true };
        if (r.id === 'banner_empire' && player.rank === 'emperor') return { ...r, unlocked: true };
        return r;
      });
    }

    // Captured Enemy Ships added to Player Fleet!
    if (result.capturedShips && result.capturedShips.length > 0 && player.fleet) {
      const existingOwned = [...(player.fleet.ownedShips || [])];
      result.capturedShips.forEach((st) => {
        existingOwned.push(createOwnedShip(st, undefined, undefined, true));
      });
      player.fleet = {
        ...player.fleet,
        ownedShips: existingOwned,
        ships: syncShipsRecord(existingOwned),
        capturedShipsCount: (player.fleet.capturedShipsCount || 0) + result.capturedShips.length,
        piratesDefeated: (player.fleet.piratesDefeated || 0) + 1,
      };
      logs = addLog(
        logs,
        world.day,
        `استوليت على ${result.capturedShips.length} سفينة معادية وانضمت رسمياً إلى أسطولك!`,
        'naval'
      );
    }

    // Spawn post-battle Shipwreck on sea map
    if (context.mode === 'naval_battle' || result.spawnedShipwreck) {
      shipwrecks = [
        ...shipwrecks.slice(-12),
        {
          id: `wreck_battle_${Date.now()}`,
          nameAr: `حطام معركة ${context.enemyNameAr}`,
          x: Math.min(965, Math.max(35, player.x + (Math.random() - 0.5) * 18)),
          y: Math.min(665, Math.max(35, player.y + (Math.random() - 0.5) * 18)),
          goldLoot: 190 + Math.round(Math.random() * 160),
          woodLoot: 10 + Math.round(Math.random() * 8),
          foodLoot: 8,
          createdDay: world.day,
        },
      ];
    }

    // Cleared Bandit/Pirate Hideout
    if (context.hideoutId || result.hideoutClearedId) {
      const hId = context.hideoutId || result.hideoutClearedId;
      const targetH = hideouts.find((h) => h.id === hId);
      if (targetH) {
        player.gold += targetH.bountyGold;
        hideouts = hideouts.map((h) =>
          h.id === hId ? { ...h, clearedUntilDay: world.day + 16 } : h
        );
        logs = addLog(
          logs,
          world.day,
          `دمرت ${targetH.nameAr} وهزمت ${targetH.leaderNameAr}! نلت مكافأة ${targetH.bountyGold} دينار.`,
          'naval'
        );
      }
    }

    if (context.partyId) {
      const defeatedParty = parties.find((p) => p.id === context.partyId);
      parties = parties.filter((p) => p.id !== context.partyId);
      if (defeatedParty?.bountyGold) {
        player.gold += defeatedParty.bountyGold;
        logs = addLog(
          logs,
          world.day,
          `حصلت على مكافأة الرأس (${defeatedParty.bountyGold}د) مقابل القضاء على ${defeatedParty.leaderNameAr || defeatedParty.nameAr}!`,
          'naval'
        );
      }
      if (defeatedParty && (defeatedParty.kind === 'pirates' || defeatedParty.kind === 'war_fleet' || defeatedParty.kind === 'smugglers')) {
        parties.push({
          id: `pirate_${Date.now()}`,
          nameAr: 'أسطول قراصنة البحر',
          kind: 'pirates',
          banditVariant: 'coastal_pirate',
          leaderNameAr: 'القبطان الجسور زين',
          bountyGold: 490,
          kingdomId: null,
          x: 75,
          y: 360,
          targetX: 410,
          targetY: 648,
          army: { ...emptyArmy(), infantry: 14 + Math.floor(Math.random() * 6), archers: 10 },
          ships: { ...emptyFleet(), transport_cog: 1, war_galley: 1 },
          goldLoot: 580,
          foodLoot: 28,
        });
      } else {
        const sList = Object.values(settlements).filter((s) => !s.isIsland);
        const randS = sList[Math.floor(Math.random() * sList.length)];
        parties.push({
          id: `bandit_${Date.now()}`,
          nameAr: 'قطاع طرق متجولون',
          kind: 'bandits',
          banditVariant: randS.biome === 'forest' ? 'forest' : randS.biome === 'mountain' ? 'mountain' : randS.biome === 'desert' ? 'desert' : 'steppe',
          leaderNameAr: 'زعيم قطاع الطرق',
          bountyGold: 220,
          kingdomId: null,
          x: Math.min(930, Math.max(70, randS.x + (Math.random() - 0.5) * 120)),
          y: Math.min(640, Math.max(60, randS.y + (Math.random() - 0.5) * 120)),
          targetX: randS.x,
          targetY: randS.y,
          army: { ...emptyArmy(), infantry: 8 + Math.floor(Math.random() * 6), archers: 4 + Math.floor(Math.random() * 4) },
          goldLoot: 210,
          foodLoot: 14,
        });
      }

      player.activeQuests = player.activeQuests.map((q) => {
        if (q.id === 'q_bandits' && !q.completed) {
          const np = q.progress + 1;
          if (np >= q.goal) {
            player.gold += q.rewardGold;
            player.renown += q.rewardRenown;
            logs = addLog(logs, world.day, `أتممت مهمة "${q.titleAr}" وحصلت على ${q.rewardGold} دينار!`, 'war');
            return { ...q, progress: q.goal, completed: true };
          }
          return { ...q, progress: np };
        }
        return q;
      });
    }

    if (context.lordId && lords[context.lordId]) {
      const defeatedLord = lords[context.lordId];
      const captured = Math.random() < 0.45;
      lords[context.lordId] = {
        ...defeatedLord,
        army: { ...emptyArmy(), infantry: 8, archers: 4 },
        relation: Math.max(-100, defeatedLord.relation - 18),
        task: 'rest',
        isPrisoner: captured,
        captorKingdomId: captured ? player.allegianceKingdomId || 'player_kingdom' : null,
      };
      if (captured) {
        logs = addLog(logs, world.day, `أسرت القائد ${defeatedLord.nameAr}! يمكنك طلب فدية ضخمة له.`, 'war');
      }
    }

    if (context.mode === 'siege' && context.settlementId && settlements[context.settlementId]) {
      const targetS = { ...settlements[context.settlementId] };
      if (!context.isDefensiveSiege) {
        const targetKingdomId: KingdomId = player.allegianceKingdomId || 'player_kingdom';
        const oldKingdom = targetS.kingdomId;
        targetS.kingdomId = targetKingdomId;
        targetS.loyalty = 55;
        targetS.underSiegeBy = null;
        targetS.blockadedBy = null;
        targetS.siegeProgress = 0;
        targetS.defenderMorale = 80;
        targetS.garrison = { ...emptyArmy(), infantry: 14, archers: 8 };
        settlements[targetS.id] = targetS;
        player.siegesWon += 1;

        if (!player.allegianceKingdomId && player.rank !== 'king' && player.rank !== 'emperor') {
          player.rank = 'king';
          player.allegianceKingdomId = 'player_kingdom';
          kingdoms.player_kingdom = {
            ...kingdoms.player_kingdom,
            nameAr: player.banner.kingdomNameAr,
            rulerNameAr: player.nameAr,
            color: player.banner.primaryColor,
            secondaryColor: player.banner.secondaryColor,
          };
          logs = addLog(
            logs,
            world.day,
            `مبارك! باحتلالك ${targetS.nameAr} أعلنت قيام "${kingdoms.player_kingdom.nameAr}" وتُوّجت ملكاً!`,
            'politics'
          );
          history = addHistory(
            history,
            world.day,
            world.year,
            `قيام ${kingdoms.player_kingdom.nameAr}`,
            `أسس ${player.nameAr} مملكته المستقلة عقب فتح ${targetS.nameAr}.`,
            'conquest'
          );
        } else {
          logs = addLog(
            logs,
            world.day,
            `سقطت ${targetS.nameAr} تحت رايتك وتم ضمها إلى ${kingdoms[targetKingdomId].nameAr}!`,
            'war'
          );
          history = addHistory(
            history,
            world.day,
            world.year,
            `فتح ${targetS.nameAr}`,
            `ضمّ ${player.nameAr} مدينة ${targetS.nameAr} بعد معركة اقتحام حاسمة.`,
            'conquest'
          );
        }

        const playerCount = Object.values(settlements).filter((s) => s.kingdomId === targetKingdomId).length;
        if (playerCount >= 16 && player.rank === 'king') {
          player.rank = 'emperor';
          logs = addLog(logs, world.day, `خضعت أغلب أراضي القارة! تُوّج ${player.nameAr} إمبراطوراً أعظم!`, 'politics');
        }

        player.activeQuests = player.activeQuests.map((q) => {
          if (q.id === 'q_crown' && !q.completed) {
            player.gold += q.rewardGold;
            player.renown += q.rewardRenown;
            return { ...q, progress: 1, completed: true };
          }
          return q;
        });

        if (oldKingdom && kingdoms[oldKingdom]) {
          kingdoms[oldKingdom] = {
            ...kingdoms[oldKingdom],
            relations: { ...kingdoms[oldKingdom].relations, [targetKingdomId]: 'war' },
          };
        }
      } else {
        targetS.underSiegeBy = null;
        targetS.siegeProgress = 0;
        targetS.defenderMorale = 95;
        settlements[targetS.id] = targetS;
        logs = addLog(logs, world.day, `نجحت في فك الحصار والدفاع عن ${targetS.nameAr} ودحر المهاجمين!`, 'war');
      }
    } else {
      logs = addLog(
        logs,
        world.day,
        `انتصرت على ${context.enemyNameAr}! غنمت ${result.lootGold} دينار و${result.prisonersCaptured} أسيراً.`,
        'war'
      );
    }
  } else {
    player.gold = Math.max(0, Math.round(player.gold * 0.72));
    player.morale = Math.max(15, player.morale - 20);
    player.hp = 25;
    if (totalArmyCount(player.army) < 3) {
      player.army = { ...player.army, infantry: 3 };
    }
    logs = addLog(logs, world.day, `تراجعت من معركة ${context.enemyNameAr} بخسائر فادحة.`, 'war');
  }

  return {
    ...world,
    kingdoms,
    settlements,
    lords,
    parties,
    hideouts,
    shipwrecks,
    history,
    player,
    logs,
  };
}

export function getSettlementCountsByKingdom(world: GameWorldState): Record<KingdomId, number> {
  const counts = {} as Record<KingdomId, number>;
  (Object.keys(world.kingdoms) as KingdomId[]).forEach((k) => {
    counts[k] = 0;
  });
  Object.values(world.settlements).forEach((s) => {
    counts[s.kingdomId] = (counts[s.kingdomId] || 0) + 1;
  });
  return counts;
}
