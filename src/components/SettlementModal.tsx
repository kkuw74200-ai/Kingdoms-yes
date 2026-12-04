import React, { useState } from 'react';
import {
  CAPTAIN_NAMES_AR,
  createOwnedShip,
  emptyFleet,
  SHIP_DEFS,
  syncShipsRecord,
  totalArmyCount,
  totalFleetCapacity,
  totalFleetCargoCapacity,
  totalFleetShips,
  TRADE_GOODS,
  TROOP_DEFS,
} from '../data/worldData';
import { gameAudio } from '../engine/audio';
import { GameWorldState, OwnedShip, ShipType, TradeGoodId, TroopType } from '../types/game';
import { Anchor, Backpack, Package, Shield, ShieldCheck, Ship, ShoppingBag, Skull, Sword, Trophy, Users, X } from 'lucide-react';

export type SettlementModalTab = 'trade' | 'recruit' | 'smith' | 'port' | 'talk_lord' | 'companions';

interface SettlementModalProps {
  settlementId: string;
  initialTab: SettlementModalTab;
  world: GameWorldState;
  onClose: () => void;
  onUpdateWorld: (updater: (prev: GameWorldState) => GameWorldState) => void;
  onOpenInventory?: (settlementId: string, initialView?: 'bag' | 'market' | 'stash') => void;
  onOpenLordHall?: (settlementId: string) => void;
  onStartTournament?: (settlementId: string) => void;
}

export const SettlementModal: React.FC<SettlementModalProps> = ({
  settlementId,
  initialTab,
  world,
  onClose,
  onUpdateWorld,
  onOpenInventory,
  onOpenLordHall,
  onStartTournament,
}) => {
  const [tab, setTab] = useState<SettlementModalTab>(initialTab);
  const settlement = world.settlements[settlementId];
  if (!settlement) return null;

  const { player } = world;
  const kingdom = world.kingdoms[settlement.kingdomId];
  const tradeDiscount = 1 - Math.min(0.25, player.skills.trade * 0.025);
  const fleet = player.fleet ?? {
    ships: { ...emptyFleet(), transport_cog: 1 },
    ownedShips: [] as OwnedShip[],
    sailors: 12,
    portWarehouses: {} as Record<string, Partial<Record<TradeGoodId, number>>>,
    isAtSea: false,
    flagshipNameAr: 'نسر البحار',
    navalMorale: 90,
  };
  const ownedShips = fleet.ownedShips || [];
  const hasShipyard = Boolean(settlement.hasPort || settlement.isCoastal);
  const myKingdomId = player.allegianceKingdomId || 'player_kingdom';
  const isFriendlyPort =
    settlement.kingdomId === myKingdomId ||
    world.kingdoms[myKingdomId]?.relations[settlement.kingdomId] !== 'war';
  const isEnemyBlockaded = Boolean(settlement.blockadedBy && settlement.blockadedBy !== myKingdomId);
  const warehouseLevel = settlement.warehouseLevel || 1;
  const shipyardLevel = settlement.shipyardLevel || 1;
  const warehouseStock = fleet.portWarehouses?.[settlementId] || {};
  const warehouseUsed = (Object.keys(TRADE_GOODS) as TradeGoodId[]).reduce(
    (s, g) => s + (warehouseStock[g] || 0),
    0
  );
  const warehouseMax = warehouseLevel * 120;

  const buyGood = (g: TradeGoodId, qty = 1) => {
    const unitPrice = Math.max(1, Math.round(settlement.marketPrices[g] * tradeDiscount));
    const cost = unitPrice * qty;
    if (settlement.marketStock[g] < qty || player.gold < cost) return;
    gameAudio.playCoins();
    onUpdateWorld((w) => {
      const s = w.settlements[settlementId];
      return {
        ...w,
        settlements: {
          ...w.settlements,
          [settlementId]: {
            ...s,
            marketStock: { ...s.marketStock, [g]: s.marketStock[g] - qty },
          },
        },
        player: {
          ...w.player,
          gold: w.player.gold - cost,
          inventory: { ...w.player.inventory, [g]: w.player.inventory[g] + qty },
        },
      };
    });
  };

  const sellGood = (g: TradeGoodId, qty = 1) => {
    if (player.inventory[g] < qty) return;
    const sellPrice = Math.max(1, Math.round(settlement.marketPrices[g] * (0.85 + player.skills.trade * 0.02)));
    const revenue = sellPrice * qty;
    gameAudio.playCoins();
    onUpdateWorld((w) => {
      const s = w.settlements[settlementId];
      return {
        ...w,
        settlements: {
          ...w.settlements,
          [settlementId]: {
            ...s,
            marketStock: { ...s.marketStock, [g]: s.marketStock[g] + qty },
          },
        },
        player: {
          ...w.player,
          gold: w.player.gold + revenue,
          inventory: { ...w.player.inventory, [g]: w.player.inventory[g] - qty },
        },
      };
    });
  };

  const recruitTroop = (t: TroopType, qty = 1) => {
    const pool = settlement.recruitPool[t] || 0;
    const cost = TROOP_DEFS[t].recruitCost * qty;
    if (pool < qty || player.gold < cost) return;
    gameAudio.playClick();
    onUpdateWorld((w) => {
      const s = w.settlements[settlementId];
      return {
        ...w,
        settlements: {
          ...w.settlements,
          [settlementId]: {
            ...s,
            recruitPool: { ...s.recruitPool, [t]: (s.recruitPool[t] || 0) - qty },
          },
        },
        player: {
          ...w.player,
          gold: w.player.gold - cost,
          army: { ...w.player.army, [t]: (w.player.army[t] || 0) + qty },
        },
      };
    });
  };

  const upgradeGear = (kind: 'weapon' | 'armor' | 'horse' | 'winter') => {
    gameAudio.playCoins();
    onUpdateWorld((w) => {
      const eq = { ...w.player.equipment };
      let cost = 0;
      if (kind === 'weapon' && eq.weaponTier < 4) {
        cost = eq.weaponTier * 420;
        if (w.player.gold < cost) return w;
        eq.weaponTier += 1;
        eq.weaponNameAr = ['سيف حديدي', 'سيف فولاذي مصقول', 'سيف فرسان مذهب', 'نصل الأباطرة الأسطوري'][eq.weaponTier - 1];
      } else if (kind === 'armor' && eq.armorTier < 4) {
        cost = eq.armorTier * 480;
        if (w.player.gold < cost) return w;
        eq.armorTier += 1;
        eq.armorNameAr = ['سترة جلدية', 'درع زردي مقوى', 'درع صفائح فولاذي', 'درع الحرس الملكي'][eq.armorTier - 1];
      } else if (kind === 'horse' && eq.horseTier < 3) {
        cost = (eq.horseTier + 1) * 390;
        if (w.player.gold < cost) return w;
        eq.horseTier += 1;
        eq.horseNameAr = ['مهر سفر', 'حصان حرب أصيل', 'جواد مدرّع ثقيل'][eq.horseTier - 1];
      } else if (kind === 'winter' && !eq.winterGear) {
        cost = 260;
        if (w.player.gold < cost) return w;
        eq.winterGear = true;
      } else {
        return w;
      }
      return {
        ...w,
        player: { ...w.player, gold: w.player.gold - cost, equipment: eq },
      };
    });
  };

  const buyShip = (shipType: ShipType) => {
    const def = SHIP_DEFS[shipType];
    const effectiveCost = Math.round(def.cost * (isEnemyBlockaded ? 1.25 : 1));
    if (player.gold < effectiveCost) return;
    gameAudio.playCoins();
    onUpdateWorld((w) => {
      const curFleet = w.player.fleet ?? {
        ships: emptyFleet(),
        ownedShips: [],
        sailors: 10,
        isAtSea: false,
        flagshipNameAr: 'نسر البحار',
        navalMorale: 90,
      };
      const newShip = createOwnedShip(shipType);
      const nextOwned = [...(curFleet.ownedShips || []), newShip];
      return {
        ...w,
        player: {
          ...w.player,
          gold: w.player.gold - effectiveCost,
          fleet: {
            ...curFleet,
            ownedShips: nextOwned,
            ships: syncShipsRecord(nextOwned),
            sailors: (curFleet.sailors || 0) + def.crewRequired,
            flagshipNameAr: curFleet.flagshipNameAr || newShip.nameAr,
          },
        },
        logs: [
          {
            id: `ship_${Date.now()}`,
            day: w.day,
            textAr: `دُشّنت ${def.nameAr} (${newShip.nameAr}) بقيادة ${newShip.captainNameAr} في ميناء ${settlement.nameAr}!`,
            category: 'naval' as const,
          },
          ...w.logs,
        ].slice(0, 55),
      };
    });
  };

  const repairAllShips = () => {
    const totalDmg = ownedShips.reduce((sum, s) => sum + Math.max(0, s.maxHullHp - s.hullHp), 0);
    const cost = Math.max(80, Math.round(totalDmg * 0.9) + (fleet.navalMorale < 100 ? 40 : 0));
    if (player.gold < cost || (totalDmg <= 0 && fleet.navalMorale >= 100)) return;
    gameAudio.playCoins();
    onUpdateWorld((w) => {
      const curFleet = w.player.fleet ?? fleet;
      const nextOwned = (curFleet.ownedShips || []).map((s) => ({ ...s, hullHp: s.maxHullHp }));
      return {
        ...w,
        player: {
          ...w.player,
          gold: w.player.gold - cost,
          fleet: {
            ...curFleet,
            ownedShips: nextOwned,
            navalMorale: Math.min(100, curFleet.navalMorale + 30),
          },
        },
      };
    });
  };

  const upgradeOwnedShip = (shipId: string, stat: 'hull' | 'speed' | 'cargo') => {
    const target = ownedShips.find((s) => s.id === shipId);
    if (!target) return;
    const lvl = stat === 'hull' ? target.hullLevel : stat === 'speed' ? target.speedLevel : target.cargoLevel;
    if (lvl >= 3) return;
    const cost = stat === 'hull' ? lvl * 320 : stat === 'speed' ? lvl * 290 : lvl * 260;
    if (player.gold < cost) return;
    gameAudio.playCoins();
    onUpdateWorld((w) => {
      const curFleet = w.player.fleet ?? fleet;
      const nextOwned = (curFleet.ownedShips || []).map((s) => {
        if (s.id !== shipId) return s;
        if (stat === 'hull') {
          return {
            ...s,
            hullLevel: s.hullLevel + 1,
            maxHullHp: s.maxHullHp + 45,
            hullHp: s.hullHp + 45,
          };
        }
        if (stat === 'speed') return { ...s, speedLevel: s.speedLevel + 1 };
        return { ...s, cargoLevel: s.cargoLevel + 1 };
      });
      return {
        ...w,
        player: {
          ...w.player,
          gold: w.player.gold - cost,
          fleet: { ...curFleet, ownedShips: nextOwned, ships: syncShipsRecord(nextOwned) },
        },
      };
    });
  };

  const assignShipCaptain = (shipId: string, captainNameAr: string) => {
    gameAudio.playClick();
    onUpdateWorld((w) => {
      const curFleet = w.player.fleet ?? fleet;
      const nextOwned = (curFleet.ownedShips || []).map((s) =>
        s.id === shipId ? { ...s, captainNameAr } : s
      );
      return {
        ...w,
        player: {
          ...w.player,
          fleet: { ...curFleet, ownedShips: nextOwned },
        },
      };
    });
  };

  const hireSailors = (qty = 5) => {
    const avail = settlement.portSailorsPool || 0;
    const actual = Math.min(qty, avail);
    const cost = actual * 22;
    if (actual <= 0 || player.gold < cost) return;
    gameAudio.playCoins();
    onUpdateWorld((w) => {
      const curFleet = w.player.fleet ?? fleet;
      const s = w.settlements[settlementId];
      return {
        ...w,
        settlements: {
          ...w.settlements,
          [settlementId]: { ...s, portSailorsPool: Math.max(0, (s.portSailorsPool || 0) - actual) },
        },
        player: {
          ...w.player,
          gold: w.player.gold - cost,
          fleet: { ...curFleet, sailors: (curFleet.sailors || 0) + actual },
        },
      };
    });
  };

  const upgradePortFacility = (facility: 'shipyard' | 'warehouse') => {
    const lvl = facility === 'shipyard' ? shipyardLevel : warehouseLevel;
    const cost = facility === 'shipyard' ? lvl * 550 : lvl * 400;
    if (lvl >= 4 || player.gold < cost) return;
    gameAudio.playCoins();
    onUpdateWorld((w) => {
      const s = w.settlements[settlementId];
      return {
        ...w,
        player: { ...w.player, gold: w.player.gold - cost },
        settlements: {
          ...w.settlements,
          [settlementId]: {
            ...s,
            shipyardLevel: facility === 'shipyard' ? lvl + 1 : s.shipyardLevel,
            warehouseLevel: facility === 'warehouse' ? lvl + 1 : s.warehouseLevel,
          },
        },
      };
    });
  };

  const transferWarehouse = (good: TradeGoodId, delta: number) => {
    const invQty = player.inventory[good] || 0;
    const whQty = warehouseStock[good] || 0;
    if (delta > 0 && (invQty < delta || warehouseUsed + delta > warehouseMax)) return;
    if (delta < 0 && whQty < Math.abs(delta)) return;
    gameAudio.playClick();
    onUpdateWorld((w) => {
      const curFleet = w.player.fleet ?? fleet;
      const prevMap = curFleet.portWarehouses || {};
      const prevCityWh = prevMap[settlementId] || {};
      return {
        ...w,
        player: {
          ...w.player,
          inventory: { ...w.player.inventory, [good]: invQty - delta },
          fleet: {
            ...curFleet,
            portWarehouses: {
              ...prevMap,
              [settlementId]: { ...prevCityWh, [good]: whQty + delta },
            },
          },
        },
      };
    });
  };

  const buySmugglerMercs = (choice: 'crossbows' | 'corsairs' | 'supplies') => {
    const cost = choice === 'crossbows' ? 240 : choice === 'corsairs' ? 260 : 210;
    if (player.gold < cost) return;
    gameAudio.playCoins();
    onUpdateWorld((w) => {
      const nextArmy = { ...w.player.army };
      const nextInv = { ...w.player.inventory };
      if (choice === 'crossbows') nextArmy.crossbowmen = (nextArmy.crossbowmen || 0) + 4;
      else if (choice === 'corsairs') nextArmy.heavy_infantry = (nextArmy.heavy_infantry || 0) + 4;
      else {
        nextInv.weapons_pack += 2;
        nextInv.wood += 6;
      }
      return {
        ...w,
        player: { ...w.player, gold: w.player.gold - cost, army: nextArmy, inventory: nextInv },
      };
    });
  };

  const activeBounties = [
    ...world.parties
      .filter((p) => (p.kind === 'pirates' || p.kind === 'smugglers') && p.bountyGold)
      .map((p) => ({
        id: p.id,
        title: p.leaderNameAr || p.nameAr,
        sub: p.kind === 'smugglers' ? 'قافلة مهربين بحرية' : 'أسطول قرصنة طليق',
        bounty: p.bountyGold || 0,
      })),
    ...(world.hideouts || [])
      .filter((h) => h.discovered && h.clearedUntilDay <= world.day)
      .map((h) => ({
        id: h.id,
        title: `${h.nameAr} (${h.leaderNameAr})`,
        sub: 'مخبأ مكتشف جاهز للاقتحام',
        bounty: h.bountyGold,
      })),
  ];

  const hireCompanion = (compId: string) => {
    const comp = (world.companions || []).find((c) => c.id === compId);
    if (!comp || comp.isHired || player.gold < comp.hireCost) return;
    gameAudio.playCoins();
    onUpdateWorld((w) => ({
      ...w,
      companions: (w.companions || []).map((c) =>
        c.id === compId ? { ...c, isHired: true, homeSettlementId: settlementId } : c
      ),
      player: { ...w.player, gold: w.player.gold - comp.hireCost },
      logs: [
        {
          id: `comp_hire_${Date.now()}`,
          day: w.day,
          textAr: `انضم المرافق ${comp.nameAr} (${comp.roleLabelAr}) إلى حاشيتك مقابل ${comp.hireCost} دينار!`,
          category: 'politics' as const,
        },
        ...w.logs,
      ].slice(0, 55),
    }));
  };

  const forgeWeaponsFromIron = () => {
    if (player.inventory.iron < 3 || player.gold < 100) return;
    gameAudio.playCoins();
    onUpdateWorld((w) => ({
      ...w,
      player: {
        ...w.player,
        gold: w.player.gold - 100,
        inventory: {
          ...w.player.inventory,
          iron: w.player.inventory.iron - 3,
          weapons_pack: w.player.inventory.weapons_pack + 1,
        },
      },
    }));
  };

  const localCompanions = (world.companions || []).filter(
    (c) => !c.isHired && c.homeSettlementId === settlementId
  );
  const remoteCompanions = (world.companions || []).filter(
    (c) => !c.isHired && c.homeSettlementId !== settlementId
  );

  const tabs: Array<[SettlementModalTab, string, React.ComponentType<{ className?: string }>]> = [
    ['trade', 'السوق والتجارة', ShoppingBag],
    ['recruit', 'التجنيد والجنود', Users],
    ['smith', 'الحداد والاصطبل', Sword],
    ['companions', 'الحانة والمرافقون', ShieldCheck],
    ...(hasShipyard ? ([['port', 'الميناء والترسانة', Anchor]] as Array<[SettlementModalTab, string, React.ComponentType<{ className?: string }>]>) : []),
    ['talk_lord', 'قاعة الحاكم', Shield],
  ];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-1.5 sm:p-4 safe-area-hud">
      <div className="w-full max-w-5xl max-h-[94dvh] sm:max-h-[90dvh] flex flex-col rounded-xl bg-[#131720] border border-[#c89b3c]/40 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-3.5 py-2.5 sm:px-5 sm:py-3.5 border-b border-white/10 bg-[#0d1016]">
          <div>
            <div className="text-[11px] sm:text-xs text-[#c89b3c]">
              {kingdom?.nameAr} · {settlement.nameAr}
              {settlement.isShadyPort ? ' · ميناء مشبوه خارج عن القانون' : ''}
              {settlement.isIsland ? ' · جزيرة بحرية' : ''}
            </div>
            <h2 className="font-display text-lg sm:text-2xl font-bold text-white">خدمات المدينة والميناء والسوق</h2>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs sm:text-sm font-bold text-[#e2b857] tabular-nums">{player.gold.toLocaleString()} دينار</span>
            <button onClick={onClose} className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1.5 px-3.5 py-2 sm:px-5 sm:py-2.5 border-b border-white/10 bg-[#10141d] overflow-x-auto">
          {tabs.map(([id, lbl, Icon]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex items-center gap-1.5 px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-bold cursor-pointer whitespace-nowrap ${
                tab === id ? 'bg-[#c89b3c] text-[#111318]' : 'bg-[#1a202c] text-[#c7c1b3] hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {lbl}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-3">
          {tab === 'trade' && (
            <div className="space-y-3">
              {onOpenInventory && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#161c28] border border-[#c89b3c]/35 px-3.5 py-2.5">
                  <div className="text-xs text-[#e7decb]">
                    تصفّح متجر الأسلحة والدروع والخيول ثلاثي الأبعاد وقارن العتاد مباشرة على شخصيتك!
                  </div>
                  <button
                    onClick={() => {
                      onClose();
                      onOpenInventory(settlementId, 'market');
                    }}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#c89b3c] hover:bg-[#d8ab4a] text-[#111318] font-bold text-xs cursor-pointer"
                  >
                    <Backpack className="w-3.5 h-3.5" />
                    متجر المعدات والإنفنتوري 3D
                  </button>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(Object.keys(TRADE_GOODS) as TradeGoodId[]).map((g) => {
                const buyPrice = Math.max(1, Math.round(settlement.marketPrices[g] * tradeDiscount));
                const sellPrice = Math.max(1, Math.round(settlement.marketPrices[g] * (0.85 + player.skills.trade * 0.02)));
                const stock = settlement.marketStock[g];
                const owned = player.inventory[g];

                return (
                  <div
                    key={g}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#0d1016] border border-white/10 px-3 py-2.5 tabular-nums"
                  >
                    <div>
                      <div className="font-bold text-xs sm:text-sm text-white">{TRADE_GOODS[g].nameAr}</div>
                      <div className="text-[11px] text-[#9ba1ae]">
                        السوق: {stock} · معك: <span className="text-[#c89b3c] font-bold">{owned}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px]">
                      <button
                        onClick={() => buyGood(g, 1)}
                        disabled={stock < 1 || player.gold < buyPrice}
                        className="px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-600 disabled:opacity-35 text-white font-semibold cursor-pointer"
                      >
                        شراء ({buyPrice}د)
                      </button>
                      <button
                        onClick={() => buyGood(g, 5)}
                        disabled={stock < 5 || player.gold < buyPrice * 5}
                        className="px-2 py-1 rounded bg-emerald-800 hover:bg-emerald-700 disabled:opacity-35 text-white font-semibold cursor-pointer"
                      >
                        +5
                      </button>
                      <button
                        onClick={() => sellGood(g, 1)}
                        disabled={owned < 1}
                        className="px-2.5 py-1 rounded bg-amber-700 hover:bg-amber-600 disabled:opacity-35 text-white font-semibold cursor-pointer"
                      >
                        بيع ({sellPrice}د)
                      </button>
                    </div>
                  </div>
                );
              })}
              </div>
            </div>
          )}

          {tab === 'recruit' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(Object.keys(TROOP_DEFS) as TroopType[]).map((t) => {
                const avail = settlement.recruitPool[t] || 0;
                if (avail <= 0 && (player.army[t] || 0) === 0) return null;
                const def = TROOP_DEFS[t];
                return (
                  <div
                    key={t}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#0d1016] border border-white/10 px-3 py-2.5 tabular-nums"
                  >
                    <div>
                      <div className="font-bold text-xs sm:text-sm text-white">{def.nameAr}</div>
                      <div className="text-[11px] text-[#9ba1ae]">
                        متاح: {avail} · معك: {player.army[t] || 0} · تكلفة: {def.recruitCost}د
                      </div>
                    </div>
                    <div className="flex gap-1.5 text-[11px]">
                      <button
                        onClick={() => recruitTroop(t, 1)}
                        disabled={avail < 1 || player.gold < def.recruitCost}
                        className="px-3 py-1 rounded bg-[#c89b3c] hover:bg-[#d8ab4a] disabled:opacity-35 text-[#111318] font-bold cursor-pointer"
                      >
                        تجنيد 1
                      </button>
                      <button
                        onClick={() => recruitTroop(t, 5)}
                        disabled={avail < 5 || player.gold < def.recruitCost * 5}
                        className="px-2.5 py-1 rounded bg-[#1d2533] hover:bg-[#2a364a] disabled:opacity-35 text-white font-semibold cursor-pointer"
                      >
                        +5
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'smith' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 tabular-nums">
              <div className="rounded-lg bg-[#0d1016] border border-white/10 p-4 space-y-2">
                <div className="font-bold text-sm text-white">ترقية السلاح</div>
                <div className="text-xs text-[#9ba1ae]">الحالي: {player.equipment.weaponNameAr} (مستوى {player.equipment.weaponTier}/4)</div>
                <button
                  onClick={() => upgradeGear('weapon')}
                  disabled={player.equipment.weaponTier >= 4 || player.gold < player.equipment.weaponTier * 420}
                  className="w-full py-2 rounded bg-[#c89b3c] disabled:opacity-35 text-[#111318] font-bold text-xs cursor-pointer"
                >
                  {player.equipment.weaponTier >= 4 ? 'أقصى مستوى' : `ترقية (${player.equipment.weaponTier * 420} دينار)`}
                </button>
              </div>
              <div className="rounded-lg bg-[#0d1016] border border-white/10 p-4 space-y-2">
                <div className="font-bold text-sm text-white">ترقية الدرع</div>
                <div className="text-xs text-[#9ba1ae]">الحالي: {player.equipment.armorNameAr} (مستوى {player.equipment.armorTier}/4)</div>
                <button
                  onClick={() => upgradeGear('armor')}
                  disabled={player.equipment.armorTier >= 4 || player.gold < player.equipment.armorTier * 480}
                  className="w-full py-2 rounded bg-[#c89b3c] disabled:opacity-35 text-[#111318] font-bold text-xs cursor-pointer"
                >
                  {player.equipment.armorTier >= 4 ? 'أقصى مستوى' : `ترقية (${player.equipment.armorTier * 480} دينار)`}
                </button>
              </div>
              <div className="rounded-lg bg-[#0d1016] border border-white/10 p-4 space-y-2">
                <div className="font-bold text-sm text-white">الاصطبل والخيول</div>
                <div className="text-xs text-[#9ba1ae]">الحالي: {player.equipment.horseNameAr} (مستوى {player.equipment.horseTier}/3)</div>
                <button
                  onClick={() => upgradeGear('horse')}
                  disabled={player.equipment.horseTier >= 3 || player.gold < (player.equipment.horseTier + 1) * 390}
                  className="w-full py-2 rounded bg-[#c89b3c] disabled:opacity-35 text-[#111318] font-bold text-xs cursor-pointer"
                >
                  {player.equipment.horseTier >= 3 ? 'أقصى مستوى' : `شراء حصان أسرع (${(player.equipment.horseTier + 1) * 390} دينار)`}
                </button>
              </div>
              <div className="rounded-lg bg-[#0d1016] border border-white/10 p-4 space-y-2">
                <div className="font-bold text-sm text-white">عباءة وفراء الشتاء</div>
                <div className="text-xs text-[#9ba1ae]">تحميك وجيشك من صقيع الشتاء والثلوج.</div>
                <button
                  onClick={() => upgradeGear('winter')}
                  disabled={player.equipment.winterGear || player.gold < 260}
                  className="w-full py-2 rounded bg-[#c89b3c] disabled:opacity-35 text-[#111318] font-bold text-xs cursor-pointer"
                >
                  {player.equipment.winterGear ? 'مقتناة بالفعل' : 'شراء (260 دينار)'}
                </button>
              </div>
              <div className="sm:col-span-2 rounded-lg bg-[#141a24] border border-[#c89b3c]/30 p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-sm text-[#e2b857]">حدادة الأسلحة الخام ومتجر العتاد ثلاثي الأبعاد</div>
                  <div className="text-xs text-[#9ba1ae]">
                    حوّل 3 حديد خام + 100 دينار إلى حزمة أسلحة حربية، أو افتح متجر الأسلحة والدروع الكامل.
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={forgeWeaponsFromIron}
                    disabled={player.inventory.iron < 3 || player.gold < 100}
                    className="px-3.5 py-2 rounded bg-emerald-700 hover:bg-emerald-600 disabled:opacity-35 text-white font-bold text-xs cursor-pointer"
                  >
                    طرق حزمة أسلحة (لديك {player.inventory.iron} حديد)
                  </button>
                  {onOpenInventory && (
                    <button
                      onClick={() => {
                        onClose();
                        onOpenInventory(settlementId, 'market');
                      }}
                      className="px-3.5 py-2 rounded bg-[#c89b3c] hover:bg-[#d8ab4a] text-[#111318] font-bold text-xs cursor-pointer"
                    >
                      شراء سيوف ودروع (3D)
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'companions' && (
            <div className="space-y-4">
              <div className="rounded-lg bg-[#0d1016] border border-[#c89b3c]/30 p-3.5 text-xs text-[#c7c1b3]">
                في الحانة يجتمع الخبراء والقادة والمرتزقة الباحثون عن قائد عظيم. استأجر الطبيب والمستشار والحداد والجاسوس والحارس الشخصي لتعزيز جيشك ومملكتك.
              </div>
              {localCompanions.length > 0 ? (
                <div className="space-y-2.5">
                  <div className="text-xs font-bold text-[#e2b857]">المتواجدون حالياً في حانة {settlement.nameAr}</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {localCompanions.map((comp) => (
                      <div key={comp.id} className="rounded-lg bg-[#0d1016] border border-white/10 p-4 flex flex-col justify-between gap-3">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-sm text-white">{comp.nameAr}</span>
                            <span className="text-[11px] px-2 py-0.5 rounded bg-[#c89b3c]/20 text-[#e2b857] font-bold">
                              {comp.roleLabelAr}
                            </span>
                          </div>
                          <div className="text-[11px] text-emerald-300 mt-0.5">{comp.traitAr} · مهارة {comp.skillLevel}/10</div>
                          <p className="text-xs text-[#9ba1ae] mt-1.5 leading-relaxed">{comp.backstoryAr}</p>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs tabular-nums">
                          <span className="text-[#9ba1ae]">راتب: {comp.dailyWage}د/يوم</span>
                          <button
                            onClick={() => hireCompanion(comp.id)}
                            disabled={player.gold < comp.hireCost}
                            className="px-3.5 py-1.5 rounded-lg bg-[#c89b3c] hover:bg-[#d8ab4a] disabled:opacity-35 text-[#111318] font-bold cursor-pointer"
                          >
                            توظيف ({comp.hireCost}د)
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="rounded-lg bg-[#0d1016] border border-white/10 p-4 text-xs text-[#9ba1ae]">
                  لا يوجد مرافقون غير موظفين داخل حانة {settlement.nameAr} حالياً.
                </div>
              )}

              {remoteCompanions.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-bold text-[#9ba1ae]">مرافقون آخرون في مدن القارة (سافر لمدنهم لتوظيفهم):</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {remoteCompanions.map((comp) => (
                      <div key={comp.id} className="rounded bg-[#0d1016] border border-white/10 px-3 py-2 flex items-center justify-between gap-2">
                        <div>
                          <span className="font-bold text-white">{comp.nameAr}</span>
                          <span className="text-[#c89b3c] mr-1.5">({comp.roleLabelAr})</span>
                        </div>
                        <span className="text-[#9ba1ae] shrink-0">
                          في {world.settlements[comp.homeSettlementId]?.nameAr || comp.homeSettlementId}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'port' && hasShipyard && (
            <div className="space-y-4">
              {isEnemyBlockaded && (
                <div className="rounded-lg bg-rose-950/60 border border-rose-500/40 px-4 py-2.5 text-xs text-rose-200">
                  هذا الميناء محاصر بحراً حالياً — أسعار بناء السفن مرتفعة بنسبة 25% بسبب ندرة الأخشاب.
                </div>
              )}

              {/* Fleet & Port Status Summary */}
              <div className="rounded-lg bg-[#0c1b29] border border-sky-400/30 p-4 space-y-3 tabular-nums">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs text-sky-300 font-semibold flex items-center gap-1.5">
                      <Ship className="w-4 h-4" />
                      القيادة البحرية: {fleet.flagshipNameAr} · ترسانة م{shipyardLevel} · مخازن م{warehouseLevel} · جمارك {settlement.harborTariffRate ?? 8}%
                    </div>
                    <div className="text-sm font-bold text-white mt-0.5">
                      السفن: {totalFleetShips(fleet.ships)} · البحارة: {fleet.sailors || 0} · سعة الجنود:{' '}
                      {totalFleetCapacity(fleet.ships, ownedShips)}/{totalArmyCount(player.army)} · سعة البضائع:{' '}
                      {totalFleetCargoCapacity(ownedShips, fleet.ships)}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={repairAllShips}
                      className="px-3 py-1.5 rounded-lg bg-sky-700 hover:bg-sky-600 text-white text-xs font-bold cursor-pointer"
                    >
                      صيانة وإصلاح الأسطول
                    </button>
                    <button
                      onClick={() => hireSailors(5)}
                      disabled={(settlement.portSailorsPool || 0) <= 0 || player.gold < 110}
                      className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 disabled:opacity-35 text-white text-xs font-bold cursor-pointer"
                    >
                      توظيف 5 بحارة (110د · متاح {settlement.portSailorsPool || 0})
                    </button>
                  </div>
                </div>

                {isFriendlyPort && (
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10 text-xs">
                    <button
                      onClick={() => upgradePortFacility('shipyard')}
                      disabled={shipyardLevel >= 4 || player.gold < shipyardLevel * 550}
                      className="px-3 py-1.5 rounded bg-[#142a40] hover:bg-[#1c3a57] disabled:opacity-40 text-sky-200 font-semibold cursor-pointer"
                    >
                      {shipyardLevel >= 4 ? 'الترسانة بأقصى مستوى' : `توسيع حوض السفن (${shipyardLevel * 550}د)`}
                    </button>
                    <button
                      onClick={() => upgradePortFacility('warehouse')}
                      disabled={warehouseLevel >= 4 || player.gold < warehouseLevel * 400}
                      className="px-3 py-1.5 rounded bg-[#142a40] hover:bg-[#1c3a57] disabled:opacity-40 text-amber-200 font-semibold cursor-pointer"
                    >
                      {warehouseLevel >= 4 ? 'المخازن بأقصى مستوى' : `توسيع مخازن الميناء (${warehouseLevel * 400}د)`}
                    </button>
                  </div>
                )}
              </div>

              {/* Shady Port Black Market */}
              {settlement.isShadyPort && (
                <div className="rounded-lg bg-[#1d1122] border border-purple-400/35 p-4 space-y-2.5">
                  <div className="text-xs font-bold text-purple-300 flex items-center gap-1.5">
                    <Skull className="w-4 h-4" /> السوق السوداء ومرتزقة القراصنة (ميناء المهربين)
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs">
                    <button
                      onClick={() => buySmugglerMercs('crossbows')}
                      disabled={player.gold < 240}
                      className="px-3 py-1.5 rounded bg-purple-800 hover:bg-purple-700 disabled:opacity-35 text-white font-semibold cursor-pointer"
                    >
                      تجنيد 4 نشابين قراصنة (240د)
                    </button>
                    <button
                      onClick={() => buySmugglerMercs('corsairs')}
                      disabled={player.gold < 260}
                      className="px-3 py-1.5 rounded bg-purple-800 hover:bg-purple-700 disabled:opacity-35 text-white font-semibold cursor-pointer"
                    >
                      تجنيد 4 قراصنة مدرعين (260د)
                    </button>
                    <button
                      onClick={() => buySmugglerMercs('supplies')}
                      disabled={player.gold < 210}
                      className="px-3 py-1.5 rounded bg-amber-800 hover:bg-amber-700 disabled:opacity-35 text-white font-semibold cursor-pointer"
                    >
                      صفقة أسلحة وأخشاب مهربة (210د)
                    </button>
                  </div>
                </div>
              )}

              {/* Buy New Ships (5 Classes) */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-[#e2b857]">بناء وشراء السفن من الحوض البحري</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 tabular-nums">
                  {(Object.keys(SHIP_DEFS) as ShipType[]).map((sType) => {
                    const def = SHIP_DEFS[sType];
                    const owned = fleet.ships[sType] || 0;
                    const price = Math.round(def.cost * (isEnemyBlockaded ? 1.25 : 1));
                    return (
                      <div
                        key={sType}
                        className="flex flex-col justify-between gap-2 rounded-lg bg-[#0d1016] border border-white/10 p-3.5"
                      >
                        <div>
                          <div className="font-bold text-sm text-white flex items-center justify-between gap-2">
                            <span>{def.nameAr}</span>
                            <span className="text-xs text-sky-300 font-bold">({owned})</span>
                          </div>
                          <div className="text-xs text-[#9ba1ae] mt-0.5">{def.roleAr}</div>
                          <div className="text-[11px] text-[#7c8391] mt-1">
                            سعة {def.capacity} جندي · حمولة {def.cargoCapacity} · متانة {def.hullHp} · قصف {def.firepower}
                          </div>
                        </div>
                        <button
                          onClick={() => buyShip(sType)}
                          disabled={player.gold < price}
                          className="w-full py-1.5 rounded-lg bg-[#c89b3c] hover:bg-[#d8ab4a] disabled:opacity-35 text-[#111318] font-bold text-xs cursor-pointer"
                        >
                          بناء وشراء ({price} دينار)
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Individual Owned Ships Management & Upgrades */}
              {ownedShips.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-bold text-sky-300">تطوير سفن أسطولك وتعيين القباطنة ({ownedShips.length})</div>
                  <div className="grid grid-cols-1 gap-2.5 tabular-nums">
                    {ownedShips.map((sh) => (
                      <div key={sh.id} className="rounded-lg bg-[#0d1016] border border-sky-500/20 p-3.5 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="font-bold text-sm text-white flex items-center gap-2">
                              <span>{sh.nameAr}</span>
                              <span className="text-xs text-sky-300">({SHIP_DEFS[sh.type].nameAr})</span>
                              {sh.capturedFromPirate && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-900/60 text-amber-300">غنيمة بحرية</span>
                              )}
                            </div>
                            <div className="text-[11px] text-[#9ba1ae]">
                              الهيكل: {Math.round(sh.hullHp)}/{sh.maxHullHp} · طاقم: {sh.crewCount} · مستويات: هيكل {sh.hullLevel}/3 · سرعة {sh.speedLevel}/3 · حمولة {sh.cargoLevel}/3
                            </div>
                          </div>
                          <select
                            value={sh.captainNameAr}
                            onChange={(e) => assignShipCaptain(sh.id, e.target.value)}
                            className="rounded bg-[#18202c] border border-white/15 px-2 py-1 text-xs text-white"
                          >
                            {CAPTAIN_NAMES_AR.map((cn) => (
                              <option key={cn} value={cn}>{cn}</option>
                            ))}
                          </select>
                        </div>
                        <div className="flex flex-wrap gap-1.5 text-[11px]">
                          <button
                            onClick={() => upgradeOwnedShip(sh.id, 'hull')}
                            disabled={sh.hullLevel >= 3 || player.gold < sh.hullLevel * 320}
                            className="px-2.5 py-1 rounded bg-[#182334] hover:bg-[#23344d] disabled:opacity-40 text-sky-200 font-semibold cursor-pointer"
                          >
                            {sh.hullLevel >= 3 ? 'الهيكل مكتمل' : `تدريع الهيكل (${sh.hullLevel * 320}د)`}
                          </button>
                          <button
                            onClick={() => upgradeOwnedShip(sh.id, 'speed')}
                            disabled={sh.speedLevel >= 3 || player.gold < sh.speedLevel * 290}
                            className="px-2.5 py-1 rounded bg-[#182334] hover:bg-[#23344d] disabled:opacity-40 text-emerald-200 font-semibold cursor-pointer"
                          >
                            {sh.speedLevel >= 3 ? 'الأشرعة مكتملة' : `أشرعة أسرع (${sh.speedLevel * 290}د)`}
                          </button>
                          <button
                            onClick={() => upgradeOwnedShip(sh.id, 'cargo')}
                            disabled={sh.cargoLevel >= 3 || player.gold < sh.cargoLevel * 260}
                            className="px-2.5 py-1 rounded bg-[#182334] hover:bg-[#23344d] disabled:opacity-40 text-amber-200 font-semibold cursor-pointer"
                          >
                            {sh.cargoLevel >= 3 ? 'السعة مكتملة' : `توسيع العنبر (${sh.cargoLevel * 260}د)`}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Port Warehouse Storage */}
              <div className="rounded-lg bg-[#0d1016] border border-white/10 p-3.5 space-y-2.5 tabular-nums">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#e2b857] flex items-center gap-1.5">
                    <Package className="w-4 h-4" /> مستودع البضائع في ميناء {settlement.nameAr}
                  </span>
                  <span className="text-[#9ba1ae]">السعة المستخدمة: {warehouseUsed} / {warehouseMax}</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  {(Object.keys(TRADE_GOODS) as TradeGoodId[]).map((g) => {
                    const invQ = player.inventory[g] || 0;
                    const whQ = warehouseStock[g] || 0;
                    return (
                      <div key={g} className="rounded bg-[#141923] border border-white/10 p-2 space-y-1">
                        <div className="font-bold text-white">{TRADE_GOODS[g].nameAr}</div>
                        <div className="text-[11px] text-[#9ba1ae]">بالمخزن: {whQ} · معك: {invQ}</div>
                        <div className="flex gap-1">
                          <button
                            onClick={() => transferWarehouse(g, 5)}
                            disabled={invQ < 5 || warehouseUsed + 5 > warehouseMax}
                            className="flex-1 py-0.5 rounded bg-emerald-800 hover:bg-emerald-700 disabled:opacity-35 text-white text-[10px] cursor-pointer"
                          >
                            إيداع 5
                          </button>
                          <button
                            onClick={() => transferWarehouse(g, -5)}
                            disabled={whQ < 5}
                            className="flex-1 py-0.5 rounded bg-amber-800 hover:bg-amber-700 disabled:opacity-35 text-white text-[10px] cursor-pointer"
                          >
                            سحب 5
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Bounty Board */}
              {activeBounties.length > 0 && (
                <div className="rounded-lg bg-[#0d1016] border border-amber-500/25 p-3.5 space-y-2">
                  <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                    <Skull className="w-4 h-4" /> لوحة المطلوبين ومكافآت القضاء على القراصنة
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs tabular-nums">
                    {activeBounties.slice(0, 6).map((b) => (
                      <div key={b.id} className="rounded bg-[#151a24] border border-white/10 px-3 py-2 flex items-center justify-between gap-2">
                        <div>
                          <div className="font-bold text-white">{b.title}</div>
                          <div className="text-[11px] text-[#9ba1ae]">{b.sub}</div>
                        </div>
                        <span className="font-bold text-amber-300 shrink-0">{b.bounty}د</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'talk_lord' && (
            <div className="rounded-lg bg-[#0d1016] border border-white/10 p-5 space-y-4">
              <h3 className="font-display text-xl font-bold text-[#e2b857]">حاكم {settlement.nameAr}</h3>
              <p className="text-sm text-[#c7c1b3] leading-relaxed">
                "أهلاً بك في رحاب {kingdom?.nameAr}. إن كنت تبحث عن المجد أو خدمة التاج، فالمعارك على حدودنا لا تهدأ. يمكنك دخول مجلس القلعة للمفاوضات أو التسجيل في بطولة الفرسان الكبرى."
              </p>
              <div className="flex flex-wrap gap-2.5">
                {onOpenLordHall && (
                  <button
                    onClick={() => {
                      onClose();
                      onOpenLordHall(settlementId);
                    }}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#c89b3c] hover:bg-[#d8ab4a] text-[#111318] font-bold text-xs cursor-pointer"
                  >
                    <Shield className="w-4 h-4" />
                    دخول قاعة اللورد والمفاوضات والولائم
                  </button>
                )}
                {onStartTournament && (
                  <button
                    onClick={() => {
                      onClose();
                      onStartTournament(settlementId);
                    }}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-amber-800 hover:bg-amber-700 text-white font-bold text-xs cursor-pointer"
                  >
                    <Trophy className="w-4 h-4 text-[#e2b857]" />
                    المشاركة في بطولة الفرسان (3D)
                  </button>
                )}
                {player.allegianceKingdomId !== settlement.kingdomId && settlement.kingdomId !== 'player_kingdom' && (
                  <button
                    onClick={() => {
                      gameAudio.playWarHorn();
                      onUpdateWorld((w) => ({
                        ...w,
                        player: {
                          ...w.player,
                          allegianceKingdomId: settlement.kingdomId,
                          rank: w.player.rank === 'wanderer' ? 'mercenary' : w.player.rank,
                          gold: w.player.gold + 300,
                        },
                      }));
                      onClose();
                    }}
                    className="px-4 py-2.5 rounded-lg bg-[#1d2533] hover:bg-[#2a364a] text-[#e2b857] font-bold text-xs cursor-pointer"
                  >
                    توقيع عقد مرتزقة سريع (+300د)
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
