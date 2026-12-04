import React, { useState } from 'react';
import {
  getSettlementCountsByKingdom,
  getPlayerDailyFoodNeed,
  getPlayerDailyWages,
} from '../engine/simulation';
import {
  armyPowerScore,
  CAPTAIN_NAMES_AR,
  createGearItem,
  GEAR_CATALOG,
  ROYAL_DECREES,
  ROYAL_TITLES,
  SHIP_DEFS,
  totalArmyCount,
  totalFleetCapacity,
  totalFleetCargoCapacity,
  totalFleetShips,
  TRADE_GOODS,
  TROOP_DEFS,
} from '../data/worldData';
import { gameAudio } from '../engine/audio';
import {
  DiplomaticStatus,
  FormationType,
  GameWorldState,
  KingdomId,
  PropertyType,
  RoyalDecreeId,
  RoyalTitleId,
  SettlementBuildings,
  ShipType,
  SkillSet,
  SquadOrder,
  SquadStance,
  TradeGoodId,
  TroopType,
} from '../types/game';
import {
  Anchor,
  Award,
  Backpack,
  Building2,
  Coins,
  Crown,
  Droplets,
  Eye,
  Heart,
  Landmark,
  Moon,
  Plus,
  ScrollText,
  Shield,
  ShieldCheck,
  Ship,
  Sparkles,
  Sword,
  Users,
  Utensils,
  Wrench,
} from 'lucide-react';

export type CampaignTab =
  | 'map'
  | 'character'
  | 'companions'
  | 'army'
  | 'kingdom'
  | 'family'
  | 'trade'
  | 'quests'
  | 'relations'
  | 'stats';

interface CampaignPanelsProps {
  tab: Exclude<CampaignTab, 'map'>;
  world: GameWorldState;
  onUpdateWorld: (updater: (prev: GameWorldState) => GameWorldState) => void;
  onOpenSettlementMarket: (settlementId: string) => void;
  onOpenInventory?: () => void;
  onOpenLordHall?: (lordId?: string | null, settlementId?: string | null) => void;
}

const RANK_LABELS: Record<GameWorldState['player']['rank'], string> = {
  wanderer: 'فارس مجهول',
  mercenary: 'قائد مرتزقة',
  vassal: 'نبيل تابع',
  king: 'ملك مستقل',
  emperor: 'إمبراطور عظيم',
};

const PROPERTY_CATALOG: Record<
  PropertyType,
  { nameAr: string; cost: number; dailyIncome: number; dailyFood: number; descAr: string }
> = {
  house: { nameAr: 'منزل سكني', cost: 450, dailyIncome: 18, dailyFood: 0, descAr: 'إيجار ثابت ومأوى للراحة في المدينة.' },
  shop: { nameAr: 'متجر تجاري', cost: 900, dailyIncome: 45, dailyFood: 0, descAr: 'يبيع السلع اليومية ويدر دخلاً مستقراً.' },
  workshop: { nameAr: 'ورشة حدادة وحرف', cost: 1450, dailyIncome: 78, dailyFood: 0, descAr: 'تنتج أدوات وأسلحة عالية الربحية.' },
  farmland: { nameAr: 'أرض زراعية', cost: 1100, dailyIncome: 30, dailyFood: 8, descAr: 'تمد جيشك بالطعام يومياً وتبيع الفائض.' },
  caravan: { nameAr: 'قافلة تجارية', cost: 1800, dailyIncome: 105, dailyFood: 2, descAr: 'تتنقل بين الممالك وتحقق أرباحاً ضخمة في السلم.' },
};

export const CampaignPanels: React.FC<CampaignPanelsProps> = ({
  tab,
  world,
  onUpdateWorld,
  onOpenSettlementMarket,
  onOpenInventory,
  onOpenLordHall,
}) => {
  const { player } = world;
  const [selectedPropertyCity, setSelectedPropertyCity] = useState<string>('aurelion');
  const [customKingdomName, setCustomKingdomName] = useState(player.banner.kingdomNameAr);
  const [campaignTargetId, setCampaignTargetId] = useState<string>('');
  const [fiefRecipientId, setFiefRecipientId] = useState<string>('');
  const [spyTargetId, setSpyTargetId] = useState<string>('');

  const cities = Object.values(world.settlements).filter((s) => s.type === 'city');
  const myKingdomId: KingdomId = player.allegianceKingdomId || 'player_kingdom';
  const playerSettlements = Object.values(world.settlements).filter(
    (s) => s.kingdomId === myKingdomId
  );
  const settlementCounts = getSettlementCountsByKingdom(world);

  // 1. CHARACTER & SURVIVAL
  if (tab === 'character') {
    const consumeFood = () => {
      if (player.inventory.food <= 0) return;
      gameAudio.playClick();
      onUpdateWorld((w) => ({
        ...w,
        player: {
          ...w.player,
          hunger: Math.min(100, w.player.hunger + 30),
          hp: Math.min(w.player.maxHp, w.player.hp + 8),
          inventory: { ...w.player.inventory, food: w.player.inventory.food - 1 },
        },
      }));
    };

    const drinkWater = () => {
      if (player.inventory.water <= 0) return;
      gameAudio.playClick();
      onUpdateWorld((w) => ({
        ...w,
        player: {
          ...w.player,
          thirst: Math.min(100, w.player.thirst + 35),
          inventory: { ...w.player.inventory, water: w.player.inventory.water - 1 },
        },
      }));
    };

    const sleepRest = () => {
      gameAudio.playClick();
      onUpdateWorld((w) => ({
        ...w,
        hour: (w.hour + 6) % 24,
        player: {
          ...w.player,
          fatigue: 100,
          hp: Math.min(w.player.maxHp, w.player.hp + 20),
          morale: Math.min(100, w.player.morale + 4),
        },
      }));
    };

    return (
      <div className="max-w-5xl mx-auto p-4 md:p-8 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-xl bg-[#131720] border border-white/10 p-5">
            <div className="flex items-center gap-4 mb-4">
              <div
                className="w-16 h-16 rounded-xl border-2 flex items-center justify-center text-2xl font-bold"
                style={{ background: player.banner.primaryColor, borderColor: player.banner.secondaryColor }}
              >
                {player.nameAr.slice(0, 1)}
              </div>
              <div>
                <h2 className="font-display text-2xl font-bold text-[#f4ecdb]">{player.nameAr}</h2>
                <div className="text-xs text-[#c89b3c] font-semibold">
                  {RANK_LABELS[player.rank]}
                  {player.royalTitle && player.royalTitle !== 'none'
                    ? ` · ${ROYAL_TITLES.find((rt) => rt.id === player.royalTitle)?.nameAr || ''}`
                    : ''}{' '}
                  · {player.age} سنة
                </div>
                <div className="text-xs text-[#9ba1ae] mt-0.5 tabular-nums">
                  الشهرة: {player.renown} · الهيبة: {player.prestige ?? 10} · الخبرة: {player.xp ?? 0}
                </div>
              </div>
            </div>

            <div className="space-y-2 text-xs border-t border-white/10 pt-3">
              <div className="flex justify-between">
                <span className="text-[#9ba1ae]">السلاح:</span>
                <span className="text-white font-semibold">{player.equippedGear?.weapon1?.nameAr || player.equipment.weaponNameAr}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#9ba1ae]">الدرع:</span>
                <span className="text-white font-semibold">{player.equippedGear?.body?.nameAr || player.equipment.armorNameAr}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#9ba1ae]">الحصان:</span>
                <span className="text-white font-semibold">{player.equippedGear?.horse?.nameAr || player.equipment.horseNameAr}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#9ba1ae]">معدات الشتاء والبرد:</span>
                <span className={player.equipment.winterGear ? 'text-emerald-400 font-semibold' : 'text-amber-400'}>
                  {player.equipment.winterGear ? 'مجهّز بالكامل' : 'غير متوفر (اشترِ من الحداد)'}
                </span>
              </div>
            </div>

            {onOpenInventory && (
              <button
                onClick={() => {
                  gameAudio.playClick();
                  onOpenInventory();
                }}
                className="mt-4 w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#c89b3c] hover:bg-[#d8ab4a] text-[#111318] font-bold text-xs cursor-pointer"
              >
                <Backpack className="w-4 h-4" />
                فتح الإنفنتوري والمعدات 3D ({(player.bagItems || []).length} غرض)
              </button>
            )}
          </div>

          {/* Survival & Realism */}
          <div className="md:col-span-2 rounded-xl bg-[#131720] border border-white/10 p-5">
            <h3 className="font-display text-xl font-bold text-[#e2b857] mb-4">الواقعية والبقاء على قيد الحياة</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5 tabular-nums">
              {[
                { label: 'الصحة والعلاج', val: Math.round(player.hp), icon: Heart, col: 'bg-rose-500' },
                { label: 'الطعام والشبع', val: Math.round(player.hunger), icon: Utensils, col: 'bg-amber-500' },
                { label: 'الماء والارتواء', val: Math.round(player.thirst), icon: Droplets, col: 'bg-sky-500' },
                { label: 'النوم والراحة', val: Math.round(player.fatigue), icon: Moon, col: 'bg-emerald-500' },
              ].map((m) => (
                <div key={m.label} className="rounded-lg bg-[#0d1016] border border-white/10 p-3">
                  <div className="flex items-center justify-between text-xs text-[#9ba1ae] mb-1.5">
                    <span>{m.label}</span>
                    <m.icon className="w-3.5 h-3.5 text-[#c89b3c]" />
                  </div>
                  <div className="text-lg font-bold text-white mb-1.5">{m.val}%</div>
                  <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div className={`h-full ${m.col}`} style={{ width: `${Math.min(100, m.val)}%` }} />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                onClick={consumeFood}
                disabled={player.inventory.food <= 0}
                className="px-4 py-2 rounded-lg bg-[#1d2432] hover:bg-[#283144] disabled:opacity-40 text-xs font-semibold cursor-pointer"
              >
                تناول طعام (المتوفر: {player.inventory.food})
              </button>
              <button
                onClick={drinkWater}
                disabled={player.inventory.water <= 0}
                className="px-4 py-2 rounded-lg bg-[#1d2432] hover:bg-[#283144] disabled:opacity-40 text-xs font-semibold cursor-pointer"
              >
                شرب ماء (المتوفر: {player.inventory.water})
              </button>
              <button
                onClick={sleepRest}
                className="px-4 py-2 rounded-lg bg-[#c89b3c] hover:bg-[#d8ab4a] text-[#111318] text-xs font-bold cursor-pointer"
              >
                النوم والراحة (6 ساعات)
              </button>
            </div>
          </div>
        </div>

        {/* Skills Tree & Skill Points */}
        <div className="rounded-xl bg-[#131720] border border-white/10 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-xl font-bold text-[#e2b857]">شجرة المهارات والقدرات</h3>
            <span className="text-xs font-bold px-3 py-1 rounded-lg bg-[#c89b3c]/20 text-[#e2b857] border border-[#c89b3c]/40 tabular-nums">
              نقاط مهارة متاحة للتطوير: {player.skillPoints ?? 0}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
            {(
              [
                ['combat', 'القتال'],
                ['leadership', 'القيادة'],
                ['tactics', 'التكتيك'],
                ['trade', 'التجارة'],
                ['stewardship', 'الإدارة'],
                ['charisma', 'الدبلوماسية'],
                ['medicine', 'الطب'],
                ['survival', 'البقاء'],
              ] as Array<[keyof SkillSet, string]>
            ).map(([k, lbl]) => {
              const pts = player.skillPoints ?? 0;
              const val = player.skills[k];
              return (
                <div key={k} className="rounded-lg bg-[#0d1016] border border-white/10 p-3 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-white">{lbl}</div>
                    <div className="text-xs font-bold text-[#c89b3c]">{val} / 10</div>
                  </div>
                  {pts > 0 && val < 10 && (
                    <button
                      onClick={() => {
                        gameAudio.playClick();
                        onUpdateWorld((w) => ({
                          ...w,
                          player: {
                            ...w.player,
                            skillPoints: Math.max(0, (w.player.skillPoints ?? 0) - 1),
                            skills: { ...w.player.skills, [k]: Math.min(10, w.player.skills[k] + 1) },
                          },
                        }));
                      }}
                      className="p-1.5 rounded bg-[#c89b3c] hover:bg-[#d8ab4a] text-[#111318] font-bold cursor-pointer"
                      title={`ترقية ${lbl}`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Royal Titles & Relics */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl bg-[#131720] border border-white/10 p-5 space-y-3">
            <h3 className="font-display text-lg font-bold text-[#e2b857] flex items-center gap-2">
              <Award className="w-4 h-4" /> الألقاب الملكية والمهابة
            </h3>
            <div className="space-y-2">
              {ROYAL_TITLES.map((rt) => {
                const isSelected = (player.royalTitle || 'none') === rt.id;
                const canSelect =
                  rt.id === 'none' ||
                  (rt.id === 'conqueror' && (player.siegesWon >= 2 || player.battlesWon >= 6)) ||
                  (rt.id === 'just' && player.renown >= 80 && playerSettlements.length >= 1) ||
                  (rt.id === 'unifier' && playerSettlements.length >= 4) ||
                  (rt.id === 'sea_lord' && ((player.fleet?.piratesDefeated || 0) >= 2 || totalFleetShips(player.fleet?.ships) >= 3)) ||
                  (rt.id === 'iron_crown' && (player.rank === 'king' || player.rank === 'emperor'));
                return (
                  <div
                    key={rt.id}
                    className={`rounded-lg border p-3 flex items-center justify-between gap-2 ${
                      isSelected ? 'bg-[#1f1a0f] border-[#c89b3c]/60' : 'bg-[#0d1016] border-white/10'
                    }`}
                  >
                    <div>
                      <div className="font-bold text-xs text-white">{rt.nameAr}</div>
                      <div className="text-[11px] text-[#c89b3c]">{rt.bonusAr}</div>
                      <div className="text-[10px] text-[#7c8391]">{rt.requirementAr}</div>
                    </div>
                    <button
                      disabled={!canSelect || isSelected}
                      onClick={() => {
                        gameAudio.playClick();
                        onUpdateWorld((w) => ({
                          ...w,
                          player: { ...w.player, royalTitle: rt.id as RoyalTitleId },
                        }));
                      }}
                      className={`px-3 py-1.5 rounded text-[11px] font-bold cursor-pointer shrink-0 ${
                        isSelected
                          ? 'bg-emerald-700 text-white'
                          : canSelect
                          ? 'bg-[#c89b3c] text-[#111318]'
                          : 'bg-[#1a202c] text-[#6d7482] opacity-55'
                      }`}
                    >
                      {isSelected ? 'مُفعّل' : canSelect ? 'حمل اللقب' : 'مقفل'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl bg-[#131720] border border-white/10 p-5 space-y-3">
            <h3 className="font-display text-lg font-bold text-[#e2b857] flex items-center gap-2">
              <Sparkles className="w-4 h-4" /> الآثار والكنوز التاريخية
            </h3>
            <div className="space-y-2">
              {(player.relics || []).map((rel) => (
                <div
                  key={rel.id}
                  className={`rounded-lg border p-3 flex items-center justify-between gap-2 ${
                    rel.unlocked ? 'bg-[#142019] border-emerald-500/40' : 'bg-[#0d1016] border-white/10 opacity-75'
                  }`}
                >
                  <div>
                    <div className="font-bold text-xs text-white">{rel.nameAr}</div>
                    <div className="text-[11px] text-[#c89b3c]">{rel.bonusAr}</div>
                    <div className="text-[10px] text-[#9ba1ae]">الشرط: {rel.sourceAr}</div>
                  </div>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-1 rounded shrink-0 ${
                      rel.unlocked ? 'bg-emerald-700 text-white' : 'bg-white/10 text-[#9ba1ae]'
                    }`}
                  >
                    {rel.unlocked ? 'مقتنى' : 'غير مكتشف'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 1B. COMPANIONS & SPECIALISTS (8 ROLES)
  if (tab === 'companions') {
    const allCompanions = world.companions || [];
    const hired = allCompanions.filter((c) => c.isHired);
    const available = allCompanions.filter((c) => !c.isHired);
    const enemyTargets = Object.values(world.settlements).filter((s) => s.kingdomId !== myKingdomId);
    const activeSpyTargetId = spyTargetId || enemyTargets[0]?.id || '';

    const craftGearWithBlacksmith = () => {
      if (player.inventory.iron < 2 || player.gold < 260) return;
      const forgeCandidates = GEAR_CATALOG.filter(
        (g) => (g.category === 'weapon' || g.category === 'armor') && (g.tier || 1) >= 2
      );
      const chosen = forgeCandidates[Math.floor(Math.random() * forgeCandidates.length)];
      if (!chosen) return;
      const crafted = createGearItem(chosen.defId, 1);
      gameAudio.playCoins();
      onUpdateWorld((w) => ({
        ...w,
        player: {
          ...w.player,
          gold: w.player.gold - 260,
          inventory: { ...w.player.inventory, iron: w.player.inventory.iron - 2 },
          bagItems: [...(w.player.bagItems || []), crafted],
        },
        logs: [
          {
            id: `craft_${Date.now()}`,
            day: w.day,
            textAr: `طرق الحداد الخاص "${crafted.nameAr}" من الحديد الخام وأضافه لحقيبتك!`,
            category: 'trade' as const,
          },
          ...w.logs,
        ].slice(0, 55),
      }));
    };

    const runSpyOperation = (op: 'sabotage' | 'recon') => {
      const target = world.settlements[activeSpyTargetId];
      if (!target) return;
      const cost = op === 'sabotage' ? 180 : 120;
      if (player.gold < cost) return;
      gameAudio.playClick();
      onUpdateWorld((w) => {
        if (op === 'sabotage') {
          const st = w.settlements[target.id];
          return {
            ...w,
            player: { ...w.player, gold: w.player.gold - cost },
            settlements: {
              ...w.settlements,
              [target.id]: {
                ...st,
                foodStock: Math.max(20, st.foodStock - 140),
                defenderMorale: Math.max(30, (st.defenderMorale ?? 85) - 18),
                garrison: {
                  ...st.garrison,
                  infantry: Math.max(4, st.garrison.infantry - 4),
                },
              },
            },
            logs: [
              {
                id: `spy_${Date.now()}`,
                day: w.day,
                textAr: `تسلل جاسوسك إلى ${st.nameAr} وأحرق مخازن الحبوب وأضعف معنويات الحامية!`,
                category: 'war' as const,
              },
              ...w.logs,
            ].slice(0, 55),
          };
        }
        const hidden = (w.hideouts || []).find((h) => !h.discovered);
        return {
          ...w,
          player: { ...w.player, gold: w.player.gold - cost, renown: w.player.renown + 8 },
          hideouts: (w.hideouts || []).map((h) => (hidden && h.id === hidden.id ? { ...h, discovered: true } : h)),
          logs: [
            {
              id: `spy_rec_${Date.now()}`,
              day: w.day,
              textAr: hidden
                ? `كشف جاسوسك موقع "${hidden.nameAr}" وقوات ${target.nameAr}!`
                : `استطلع جاسوسك دفاعات ${target.nameAr} (${totalArmyCount(target.garrison)} جندي).`,
              category: 'politics' as const,
            },
            ...w.logs,
          ].slice(0, 55),
        };
      });
    };

    return (
      <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-6">
        <div className="rounded-xl bg-[#131720] border border-[#c89b3c]/35 p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#e2b857] flex items-center gap-2">
              <ShieldCheck className="w-6 h-6" /> المرافقون والحاشية الخاصة ({hired.length}/{allCompanions.length})
            </h2>
            <p className="text-xs text-[#9ba1ae] mt-1">
              الطبيب والمستشار والقائد والحداد والتاجر والجاسوس والحارس الشخصي والأدميرال — كلٌ يخدمك بمهمة حقيقية في السلم والحرب.
            </p>
          </div>
          <div className="text-xs text-amber-300 font-bold tabular-nums">
            إجمالي الرواتب: {hired.reduce((s, c) => s + c.dailyWage, 0)} دينار/يوم
          </div>
        </div>

        {/* Hired Companions */}
        <div className="space-y-3">
          <h3 className="font-display text-lg font-bold text-white">المرافقون في خدمتك ({hired.length})</h3>
          {hired.length === 0 ? (
            <div className="rounded-xl bg-[#131720] border border-white/10 p-5 text-sm text-[#9ba1ae]">
              لم توظف مرافقين بعد. زر حانة أي مدينة على الخريطة لتجنيد الأطباء والحراس والقادة والحدادين.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {hired.map((comp) => (
                <div key={comp.id} className="rounded-xl bg-[#131720] border border-white/10 p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-base text-white flex items-center gap-2">
                        <span>{comp.nameAr}</span>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-[#c89b3c]/20 text-[#e2b857]">
                          {comp.roleLabelAr}
                        </span>
                      </div>
                      <div className="text-xs text-[#9ba1ae] mt-0.5">
                        {comp.traitAr} · مهارة {comp.skillLevel}/10 · قوة قتال {comp.combatPower}
                      </div>
                    </div>
                    <div className="text-left text-xs tabular-nums">
                      <div className={comp.loyalty < 30 ? 'text-rose-400 font-bold' : 'text-emerald-400 font-bold'}>
                        الولاء {Math.round(comp.loyalty)}%
                      </div>
                      <div className="text-[#9ba1ae]">{comp.dailyWage}د/يوم</div>
                    </div>
                  </div>

                  <p className="text-xs text-[#c7c1b3] leading-relaxed">{comp.backstoryAr}</p>

                  {/* Gift / Loyalty */}
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10 text-xs">
                    <button
                      onClick={() => {
                        if (player.gold < 120) return;
                        gameAudio.playCoins();
                        onUpdateWorld((w) => ({
                          ...w,
                          player: { ...w.player, gold: w.player.gold - 120 },
                          companions: (w.companions || []).map((c) =>
                            c.id === comp.id ? { ...c, loyalty: Math.min(100, c.loyalty + 14) } : c
                          ),
                        }));
                      }}
                      disabled={player.gold < 120}
                      className="px-3 py-1.5 rounded bg-[#1d2533] hover:bg-[#293447] disabled:opacity-40 text-amber-300 font-semibold cursor-pointer"
                    >
                      منح مكافأة ولاء (+14 ولاء مقابل 120د)
                    </button>

                    {playerSettlements.length > 0 && (
                      <select
                        value={comp.assignedGovernorSettlementId || ''}
                        onChange={(e) => {
                          const sid = e.target.value || null;
                          onUpdateWorld((w) => {
                            const nextSet = { ...w.settlements };
                            Object.keys(nextSet).forEach((k) => {
                              if (nextSet[k].governorId === comp.id) {
                                nextSet[k] = { ...nextSet[k], governorId: null };
                              }
                            });
                            if (sid && nextSet[sid]) {
                              nextSet[sid] = { ...nextSet[sid], governorId: comp.id };
                            }
                            return {
                              ...w,
                              settlements: nextSet,
                              companions: (w.companions || []).map((c) =>
                                c.id === comp.id ? { ...c, assignedGovernorSettlementId: sid } : c
                              ),
                            };
                          });
                        }}
                        className="rounded bg-[#0d1016] border border-white/15 px-2.5 py-1.5 text-white"
                      >
                        <option value="">غير معيّن كحاكم مدينة</option>
                        {playerSettlements.map((ps) => (
                          <option key={ps.id} value={ps.id}>
                            حاكم على: {ps.nameAr}
                          </option>
                        ))}
                      </select>
                    )}

                    {(comp.role === 'commander' || comp.role === 'bodyguard') && (
                      <select
                        value={comp.assignedSquadId || ''}
                        onChange={(e) => {
                          const sqId = e.target.value || null;
                          onUpdateWorld((w) => ({
                            ...w,
                            companions: (w.companions || []).map((c) =>
                              c.id === comp.id ? { ...c, assignedSquadId: sqId } : c
                            ),
                            player: {
                              ...w.player,
                              squads: w.player.squads.map((sq) =>
                                sq.id === sqId
                                  ? { ...sq, commanderId: comp.id }
                                  : sq.commanderId === comp.id
                                  ? { ...sq, commanderId: null }
                                  : sq
                              ),
                            },
                          }));
                        }}
                        className="rounded bg-[#0d1016] border border-white/15 px-2.5 py-1.5 text-white"
                      >
                        <option value="">قاتل كحارس بجانبك</option>
                        {player.squads.map((sq) => (
                          <option key={sq.id} value={sq.id}>
                            قيادة: {sq.nameAr}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  {/* Role-specific live operations */}
                  {comp.role === 'blacksmith' && (
                    <div className="rounded-lg bg-[#0d1016] border border-amber-500/25 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-[#c7c1b3]">الحداد يصنع معدات فاخرة من 2 حديد خام ({player.inventory.iron} متاح)</span>
                      <button
                        onClick={craftGearWithBlacksmith}
                        disabled={player.inventory.iron < 2 || player.gold < 260}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#c89b3c] hover:bg-[#d8ab4a] disabled:opacity-35 text-[#111318] font-bold cursor-pointer"
                      >
                        <Wrench className="w-3.5 h-3.5" />
                        طرق سلاح/درع نادر (260د)
                      </button>
                    </div>
                  )}

                  {comp.role === 'spy' && enemyTargets.length > 0 && (
                    <div className="rounded-lg bg-[#0d1016] border border-purple-500/30 p-3 space-y-2 text-xs">
                      <div className="flex items-center gap-2">
                        <Eye className="w-4 h-4 text-purple-300 shrink-0" />
                        <select
                          value={activeSpyTargetId}
                          onChange={(e) => setSpyTargetId(e.target.value)}
                          className="flex-1 rounded bg-[#141923] border border-white/15 px-2 py-1 text-white"
                        >
                          {enemyTargets.map((et) => (
                            <option key={et.id} value={et.id}>
                              {et.nameAr} ({world.kingdoms[et.kingdomId]?.nameAr})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => runSpyOperation('sabotage')}
                          disabled={player.gold < 180}
                          className="px-3 py-1.5 rounded bg-rose-800 hover:bg-rose-700 disabled:opacity-35 text-white font-bold cursor-pointer"
                        >
                          تخريب الحامية والمؤن (-180د)
                        </button>
                        <button
                          onClick={() => runSpyOperation('recon')}
                          disabled={player.gold < 120}
                          className="px-3 py-1.5 rounded bg-purple-800 hover:bg-purple-700 disabled:opacity-35 text-white font-bold cursor-pointer"
                        >
                          استطلاع وكشف المخابئ (-120د)
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Unhired Companions Across Cities */}
        {available.length > 0 && (
          <div className="space-y-3">
            <h3 className="font-display text-lg font-bold text-[#c89b3c]">الخبراء المتاحون في حانات المدن ({available.length})</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {available.map((comp) => {
                const homeCity = world.settlements[comp.homeSettlementId];
                const isNearHome = homeCity ? Math.hypot(player.x - homeCity.x, player.y - homeCity.y) <= 55 : false;
                return (
                  <div key={comp.id} className="rounded-xl bg-[#131720] border border-white/10 p-4 flex flex-col justify-between gap-2.5">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-white">{comp.nameAr}</span>
                        <span className="text-[11px] text-[#e2b857] font-semibold">{comp.roleLabelAr}</span>
                      </div>
                      <div className="text-[11px] text-sky-300 mt-0.5">
                        يتواجد في حانة: {homeCity?.nameAr || comp.homeSettlementId}
                      </div>
                      <p className="text-xs text-[#9ba1ae] mt-1">{comp.backstoryAr}</p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs tabular-nums">
                      <span className="text-[#9ba1ae]">توظيف: {comp.hireCost}د · راتب {comp.dailyWage}د</span>
                      {isNearHome ? (
                        <button
                          onClick={() => {
                            if (player.gold < comp.hireCost) return;
                            gameAudio.playCoins();
                            onUpdateWorld((w) => ({
                              ...w,
                              player: { ...w.player, gold: w.player.gold - comp.hireCost },
                              companions: (w.companions || []).map((c) =>
                                c.id === comp.id ? { ...c, isHired: true } : c
                              ),
                            }));
                          }}
                          disabled={player.gold < comp.hireCost}
                          className="px-3 py-1 rounded bg-[#c89b3c] disabled:opacity-35 text-[#111318] font-bold cursor-pointer"
                        >
                          توظيف الآن
                        </button>
                      ) : (
                        <span className="text-[11px] text-[#c89b3c]">اقترب للمدينة</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  // 2. ARMY & TACTICS
  if (tab === 'army') {
    const wages = getPlayerDailyWages(world);
    const foodNeed = getPlayerDailyFoodNeed(world);

    const upgradeTroop = (fromType: TroopType) => {
      const def = TROOP_DEFS[fromType];
      if (!def.upgradeTo || !def.upgradeCost) return;
      if ((player.army[fromType] || 0) <= 0 || player.gold < def.upgradeCost) return;
      if (TROOP_DEFS[def.upgradeTo].isMounted && player.inventory.horses <= 0) return;

      gameAudio.playCoins();
      onUpdateWorld((w) => {
        const nextArmy = { ...w.player.army };
        nextArmy[fromType] -= 1;
        nextArmy[def.upgradeTo!] = (nextArmy[def.upgradeTo!] || 0) + 1;
        const nextInv = { ...w.player.inventory };
        if (TROOP_DEFS[def.upgradeTo!].isMounted) {
          nextInv.horses = Math.max(0, nextInv.horses - 1);
        }
        return {
          ...w,
          player: {
            ...w.player,
            gold: w.player.gold - def.upgradeCost!,
            army: nextArmy,
            inventory: nextInv,
          },
        };
      });
    };

    const ransomPrisoners = () => {
      if (player.prisoners <= 0) return;
      gameAudio.playCoins();
      const gain = player.prisoners * 55;
      onUpdateWorld((w) => ({
        ...w,
        player: { ...w.player, gold: w.player.gold + gain, prisoners: 0 },
      }));
    };

    const recruitPrisoners = () => {
      if (player.prisoners <= 0) return;
      gameAudio.playClick();
      const gained = Math.max(1, Math.floor(player.prisoners * 0.7));
      onUpdateWorld((w) => ({
        ...w,
        player: {
          ...w.player,
          prisoners: 0,
          morale: Math.max(20, w.player.morale - 6),
          army: { ...w.player.army, infantry: w.player.army.infantry + gained },
        },
      }));
    };

    return (
      <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-6">
        {/* Army Summary Strip */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 tabular-nums">
          <div className="rounded-xl bg-[#131720] border border-white/10 p-4">
            <div className="text-xs text-[#9ba1ae]">حجم الجيش</div>
            <div className="text-2xl font-bold text-[#f4ecdb]">{totalArmyCount(player.army)} مقاتل</div>
          </div>
          <div className="rounded-xl bg-[#131720] border border-white/10 p-4">
            <div className="text-xs text-[#9ba1ae]">القوة القتالية</div>
            <div className="text-2xl font-bold text-[#c89b3c]">{armyPowerScore(player.army)}</div>
          </div>
          <div className="rounded-xl bg-[#131720] border border-white/10 p-4">
            <div className="text-xs text-[#9ba1ae]">المعنويات</div>
            <div className="text-2xl font-bold text-emerald-400">{Math.round(player.morale)}%</div>
          </div>
          <div className="rounded-xl bg-[#131720] border border-white/10 p-4">
            <div className="text-xs text-[#9ba1ae]">الرواتب اليومية</div>
            <div className="text-xl font-bold text-rose-400">{wages} دينار / يوم</div>
          </div>
          <div className="rounded-xl bg-[#131720] border border-white/10 p-5">
            <div className="text-xs text-[#9ba1ae]">المؤن المطلوبة</div>
            <div className="text-xl font-bold text-amber-300">{foodNeed} طعام / يوم</div>
          </div>
        </div>

        {/* Naval Fleet & Ships Overview */}
        <div className="rounded-xl bg-[#0e1b29] border border-sky-400/25 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-xl font-bold text-sky-300 flex items-center gap-2">
              <Ship className="w-5 h-5" />
              الأسطول البحري والسفن ({player.fleet?.flagshipNameAr || 'نسر البحار'})
            </h3>
            <div className="text-xs text-[#c7c1b3] tabular-nums">
              السفن: {totalFleetShips(player.fleet?.ships)} · البحارة: {player.fleet?.sailors || 0} · سعة الجنود:{' '}
              <span className="text-sky-300 font-bold">
                {totalFleetCapacity(player.fleet?.ships, player.fleet?.ownedShips)}
              </span>{' '}
              · سعة البضائع:{' '}
              <span className="text-amber-300 font-bold">
                {totalFleetCargoCapacity(player.fleet?.ownedShips, player.fleet?.ships)}
              </span>{' '}
              · القراصنة المهزومون: {player.fleet?.piratesDefeated || 0} · سفن مغتنمة: {player.fleet?.capturedShipsCount || 0}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 tabular-nums">
            {(Object.keys(SHIP_DEFS) as ShipType[]).map((sType) => (
              <div key={sType} className="rounded-lg bg-[#09121c] border border-white/10 p-2.5 flex items-center justify-between">
                <div>
                  <div className="font-bold text-xs text-white">{SHIP_DEFS[sType].nameAr}</div>
                  <div className="text-[10px] text-[#9ba1ae]">سعة {SHIP_DEFS[sType].capacity} · قصف {SHIP_DEFS[sType].firepower}</div>
                </div>
                <span className="text-sm font-bold text-sky-300">{player.fleet?.ships[sType] || 0}</span>
              </div>
            ))}
          </div>

          {/* Owned Ships Individual Roster */}
          {(player.fleet?.ownedShips || []).length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 tabular-nums">
              {(player.fleet?.ownedShips || []).map((sh) => (
                <div key={sh.id} className="rounded-lg bg-[#09121c] border border-sky-500/20 p-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-xs text-white flex items-center gap-1.5">
                      <span>{sh.nameAr}</span>
                      <span className="text-[#9ba1ae]">({SHIP_DEFS[sh.type].nameAr})</span>
                      {sh.capturedFromPirate && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-900/60 text-amber-300">مستولى عليها</span>
                      )}
                    </div>
                    <div className="text-[11px] text-[#9ba1ae] mt-0.5">
                      الهيكل {Math.round(sh.hullHp)}/{sh.maxHullHp} · هيكل م{sh.hullLevel} · سرعة م{sh.speedLevel} · عنبر م{sh.cargoLevel}
                    </div>
                  </div>
                  <select
                    value={sh.captainNameAr}
                    onChange={(e) => {
                      const cap = e.target.value;
                      onUpdateWorld((w) => {
                        if (!w.player.fleet) return w;
                        return {
                          ...w,
                          player: {
                            ...w.player,
                            fleet: {
                              ...w.player.fleet,
                              ownedShips: (w.player.fleet.ownedShips || []).map((os) =>
                                os.id === sh.id ? { ...os, captainNameAr: cap } : os
                              ),
                            },
                          },
                        };
                      });
                    }}
                    className="rounded bg-[#132030] border border-white/15 px-2 py-1 text-[11px] text-white"
                  >
                    {CAPTAIN_NAMES_AR.map((cn) => (
                      <option key={cn} value={cn}>{cn}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          )}

          {/* Fleet Officers */}
          {player.fleet?.officers && (
            <div className="pt-2 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
              {(
                [
                  ['navigatorNameAr', 'الملاح الأول'],
                  ['gunnerNameAr', 'رئيس المدفعية والرماة'],
                  ['boatswainNameAr', 'رئيس البحارة والأشرعة'],
                  ['quartermasterNameAr', 'أمير التموين البحري'],
                ] as const
              ).map(([oKey, oLbl]) => (
                <div key={oKey} className="rounded-lg bg-[#09121c] border border-white/10 p-2.5 space-y-1">
                  <div className="text-[11px] text-sky-300 font-semibold">{oLbl}</div>
                  <select
                    value={player.fleet?.officers?.[oKey] || CAPTAIN_NAMES_AR[0]}
                    onChange={(e) => {
                      const val = e.target.value;
                      onUpdateWorld((w) => {
                        if (!w.player.fleet?.officers) return w;
                        return {
                          ...w,
                          player: {
                            ...w.player,
                            fleet: {
                              ...w.player.fleet,
                              officers: { ...w.player.fleet.officers, [oKey]: val },
                            },
                          },
                        };
                      });
                    }}
                    className="w-full rounded bg-[#132030] border border-white/15 px-2 py-1 text-[11px] text-white"
                  >
                    {CAPTAIN_NAMES_AR.map((cn) => (
                      <option key={cn} value={cn}>{cn}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          )}

          <div className="text-[11px] text-[#9ba1ae] flex items-center gap-1.5">
            <Anchor className="w-3.5 h-3.5 text-sky-400" />
            تستطيع شراء السفن الـ 5 وتدريعها وتخزين البضائع وتوظيف البحارة من الميناء والترسانة في أي مدينة أو جزيرة ساحلية.
          </div>
        </div>

        {/* Troops & Upgrades */}
        <div className="rounded-xl bg-[#131720] border border-white/10 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h3 className="font-display text-xl font-bold text-[#e2b857]">تشكيلة الجنود والترقيات</h3>
            <div className="text-xs text-[#9ba1ae] tabular-nums">
              الخيول المتاحة للترقية: {player.inventory.horses} · الجرحى قيد العلاج: {totalArmyCount(player.wounded)}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {(Object.keys(TROOP_DEFS) as TroopType[]).map((t) => {
              const def = TROOP_DEFS[t];
              const count = player.army[t] || 0;
              const upTarget = def.upgradeTo ? TROOP_DEFS[def.upgradeTo] : null;
              const needsHorse = upTarget?.isMounted && player.inventory.horses <= 0;

              return (
                <div
                  key={t}
                  className="flex items-center justify-between gap-3 rounded-lg bg-[#0d1016] border border-white/10 p-3.5"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-white">{def.nameAr}</span>
                      <span className="text-xs text-[#c89b3c] tabular-nums font-bold">({count})</span>
                    </div>
                    <div className="text-xs text-[#9ba1ae] mt-0.5">{def.roleAr}</div>
                    <div className="text-[11px] text-[#7c8391] mt-1 tabular-nums">
                      هجوم {def.attack} · دفاع {def.defense} · راتب {def.dailyWage}
                    </div>
                  </div>
                  {upTarget && (
                    <button
                      onClick={() => upgradeTroop(t)}
                      disabled={count <= 0 || player.gold < (def.upgradeCost || 0) || Boolean(needsHorse)}
                      className="px-3 py-2 rounded-lg bg-[#1d2533] hover:bg-[#2a364a] disabled:opacity-35 text-xs font-semibold text-[#f3ead3] cursor-pointer shrink-0"
                    >
                      ترقية إلى {upTarget.nameAr} ({def.upgradeCost}د)
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {player.prisoners > 0 && (
            <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm text-[#ebe4d6] tabular-nums">
                لديك <span className="font-bold text-[#c89b3c]">{player.prisoners}</span> أسيراً في موكبك
              </div>
              <div className="flex gap-2">
                <button
                  onClick={ransomPrisoners}
                  className="px-4 py-2 rounded-lg bg-[#c89b3c] text-[#111318] font-bold text-xs cursor-pointer"
                >
                  فدية الأسرى (+{player.prisoners * 55} دينار)
                </button>
                <button
                  onClick={recruitPrisoners}
                  className="px-4 py-2 rounded-lg bg-[#1d2533] text-white font-semibold text-xs cursor-pointer"
                >
                  تجنيدهم في جيشك
                </button>
              </div>
            </div>
          )}

          {/* Royal Guard Recruitment */}
          {(player.rank === 'king' ||
            player.rank === 'emperor' ||
            playerSettlements.some((s) => (s.buildings?.barracks || 1) >= 2)) && (
            <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm font-bold text-[#e2b857]">تدريب الحرس الملكي الخاص</div>
                <div className="text-xs text-[#9ba1ae]">
                  تجنيد 3 مقاتلين من نخبة الحرس الملكي لحماية الملك والقيادة في الحصارات.
                </div>
              </div>
              <button
                disabled={player.gold < 720}
                onClick={() => {
                  if (player.gold < 720) return;
                  gameAudio.playCoins();
                  onUpdateWorld((w) => ({
                    ...w,
                    player: {
                      ...w.player,
                      gold: w.player.gold - 720,
                      army: { ...w.player.army, royal_guard: (w.player.army.royal_guard || 0) + 3 },
                    },
                  }));
                }}
                className="px-4 py-2 rounded-lg bg-[#c89b3c] hover:bg-[#d8ab4a] disabled:opacity-35 text-[#111318] font-bold text-xs cursor-pointer"
              >
                تدريب حرس ملكي (+3 مقابل 720د)
              </button>
            </div>
          )}
        </div>

        {/* Squads & Tactics Config */}
        <div className="rounded-xl bg-[#131720] border border-white/10 p-5">
          <h3 className="font-display text-xl font-bold text-[#e2b857] mb-4">نظام التكتيكات وتعيين قادة الفرق</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {player.squads.map((sq) => {
              const commanderOptions = [
                ...player.family.map((f) => ({ id: f.id, label: `${f.nameAr} (${f.relationAr})` })),
                ...Object.values(world.lords)
                  .filter((l) => l.kingdomId === myKingdomId && !l.isPrisoner)
                  .map((l) => ({ id: l.id, label: `${l.nameAr} (قتال ${l.combatSkill})` })),
              ];

              return (
                <div key={sq.id} className="rounded-lg bg-[#0d1016] border border-white/10 p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-white">{sq.nameAr}</span>
                    <select
                      value={sq.wing}
                      onChange={(e) => {
                        const wing = e.target.value as typeof sq.wing;
                        onUpdateWorld((w) => ({
                          ...w,
                          player: {
                            ...w.player,
                            squads: w.player.squads.map((s) => (s.id === sq.id ? { ...s, wing } : s)),
                          },
                        }));
                      }}
                      className="rounded bg-[#181d28] border border-white/10 px-2 py-1 text-[11px] text-[#e2b857]"
                    >
                      <option value="center">الجناح: القلب</option>
                      <option value="right">الجناح: الميمنة</option>
                      <option value="left">الجناح: الميسرة</option>
                      <option value="reserve">الجناح: الاحتياط</option>
                    </select>
                  </div>

                  <div>
                    <div className="text-[11px] text-[#9ba1ae] mb-1">التشكيل القتالي:</div>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          ['line', 'الخط'],
                          ['square', 'المربع'],
                          ['circle', 'الدائرة'],
                          ['archers', 'الرماة'],
                          ['cavalry', 'الفرسان'],
                          ['reserve', 'الاحتياط'],
                        ] as Array<[FormationType, string]>
                      ).map(([fmt, lbl]) => (
                        <button
                          key={fmt}
                          onClick={() => {
                            gameAudio.playClick();
                            onUpdateWorld((w) => ({
                              ...w,
                              player: {
                                ...w.player,
                                squads: w.player.squads.map((s) =>
                                  s.id === sq.id ? { ...s, formation: fmt } : s
                                ),
                              },
                            }));
                          }}
                          className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                            sq.formation === fmt
                              ? 'bg-[#c89b3c] text-[#111318]'
                              : 'bg-[#1a202c] text-[#9ba1ae] hover:text-white'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] text-[#9ba1ae] mb-1">الأمر الافتراضي في المعركة:</div>
                    <div className="flex flex-wrap gap-1">
                      {(
                        [
                          ['advance', 'تقدم'],
                          ['hold', 'ثبات'],
                          ['defend', 'دفاع'],
                          ['charge', 'هجوم'],
                          ['follow', 'اتباع'],
                          ['reform', 'تشكيل'],
                          ['reserve', 'احتياط'],
                          ['flank', 'التفاف'],
                        ] as Array<[SquadOrder, string]>
                      ).map(([ord, lbl]) => (
                        <button
                          key={ord}
                          onClick={() => {
                            gameAudio.playClick();
                            onUpdateWorld((w) => ({
                              ...w,
                              player: {
                                ...w.player,
                                squads: w.player.squads.map((s) =>
                                  s.id === sq.id ? { ...s, order: ord } : s
                                ),
                              },
                            }));
                          }}
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold cursor-pointer ${
                            sq.order === ord
                              ? 'bg-emerald-600 text-white'
                              : 'bg-[#1a202c] text-[#9ba1ae] hover:text-white'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] text-[#9ba1ae] mb-1">النمط التكتيكي للفرقة:</div>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          ['balanced', 'متوازن'],
                          ['aggressive', 'هجومي كاسح (+25% هجوم)'],
                          ['defensive', 'حائط دروع (+30% دفاع)'],
                        ] as Array<[SquadStance, string]>
                      ).map(([stKey, stLbl]) => (
                        <button
                          key={stKey}
                          onClick={() => {
                            gameAudio.playClick();
                            onUpdateWorld((w) => ({
                              ...w,
                              player: {
                                ...w.player,
                                squads: w.player.squads.map((s) =>
                                  s.id === sq.id ? { ...s, stance: stKey } : s
                                ),
                              },
                            }));
                          }}
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold cursor-pointer ${
                            (sq.stance || 'balanced') === stKey
                              ? 'bg-sky-700 text-white'
                              : 'bg-[#1a202c] text-[#9ba1ae] hover:text-white'
                          }`}
                        >
                          {stLbl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
                    <span className="text-[11px] text-[#9ba1ae]">قائد المجموعة:</span>
                    <select
                      value={sq.commanderId || ''}
                      onChange={(e) => {
                        const cmd = e.target.value || null;
                        onUpdateWorld((w) => ({
                          ...w,
                          player: {
                            ...w.player,
                            squads: w.player.squads.map((s) =>
                              s.id === sq.id ? { ...s, commanderId: cmd } : s
                            ),
                          },
                        }));
                      }}
                      className="flex-1 rounded bg-[#181d28] border border-white/10 px-2 py-1 text-[11px] text-white"
                    >
                      <option value="">قيادة شخصية ({player.nameAr})</option>
                      {commanderOptions.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // 3. KINGDOM, POLITICS, CAMPAIGNS & CITY ADMINISTRATION
  if (tab === 'kingdom') {
    const canFoundKingdom =
      player.rank !== 'king' &&
      player.rank !== 'emperor' &&
      (playerSettlements.length > 0 || (player.renown >= 80 && player.gold >= 2500));

    const capturedLords = Object.values(world.lords).filter(
      (l) => l.isPrisoner && l.captorKingdomId === myKingdomId
    );
    const enemySettlements = Object.values(world.settlements).filter(
      (s) => s.kingdomId !== myKingdomId
    );
    const activeTargetId = campaignTargetId || enemySettlements[0]?.id || '';
    const potentialVassals = Object.values(world.lords).filter(
      (l) => !l.isKing && !l.isPrisoner && (l.kingdomId === myKingdomId || l.relation >= 10)
    );
    const canProclaimEmpire = player.rank === 'king' && playerSettlements.length >= 6;
    const councilPool = [
      ...player.family.map((f) => ({ id: f.id, nameAr: `${f.nameAr} (${f.relationAr})` })),
      ...(world.companions || [])
        .filter((c) => c.isHired)
        .map((c) => ({ id: c.id, nameAr: `${c.nameAr} (${c.roleLabelAr})` })),
      ...Object.values(world.lords)
        .filter((l) => l.kingdomId === myKingdomId && !l.isPrisoner)
        .map((l) => ({ id: l.id, nameAr: `${l.nameAr} (${l.titleAr})` })),
    ];

    const foundKingdom = () => {
      gameAudio.playWarHorn();
      onUpdateWorld((w) => {
        const nextK = { ...w.kingdoms };
        nextK.player_kingdom = {
          ...nextK.player_kingdom,
          nameAr: customKingdomName.trim() || w.player.banner.kingdomNameAr,
          rulerNameAr: w.player.nameAr,
          color: w.player.banner.primaryColor,
          secondaryColor: w.player.banner.secondaryColor,
          culture: w.player.culture,
        };
        return {
          ...w,
          kingdoms: nextK,
          player: {
            ...w.player,
            rank: 'king',
            allegianceKingdomId: 'player_kingdom',
            gold: playerSettlements.length > 0 ? w.player.gold : Math.max(0, w.player.gold - 2500),
            banner: { ...w.player.banner, kingdomNameAr: nextK.player_kingdom.nameAr },
          },
          logs: [
            {
              id: `k_${Date.now()}`,
              day: w.day,
              textAr: `أعلن ${w.player.nameAr} قيام ${nextK.player_kingdom.nameAr} رسمياً!`,
              category: 'politics',
            },
            ...w.logs,
          ],
          history: [
            {
              id: `hk_${Date.now()}`,
              day: w.day,
              year: w.year,
              titleAr: `قيام ${nextK.player_kingdom.nameAr}`,
              summaryAr: `أعلن ${w.player.nameAr} نفسه ملكاً ومؤسساً لمملكة جديدة.`,
              type: 'conquest',
            },
            ...(w.history || []),
          ],
        };
      });
    };

    const toggleDiplomacy = (targetId: KingdomId, status: DiplomaticStatus) => {
      if (status === 'war') gameAudio.playWarHorn();
      else gameAudio.playClick();
      onUpdateWorld((w) => {
        const nextK = { ...w.kingdoms };
        const prevRel = nextK[myKingdomId].relations[targetId];
        const nextTributeMy = { ...(nextK[myKingdomId].tributePerDay || {}) };
        const nextTributeOther = { ...(nextK[targetId].tributePerDay || {}) };
        let playerGoldDelta = 0;

        if (status === 'peace' && prevRel === 'war') {
          // Peace treaty reparations based on settlement count balance
          const myCount = settlementCounts[myKingdomId] || 0;
          const theirCount = settlementCounts[targetId] || 0;
          if (myCount >= theirCount) {
            nextTributeOther[myKingdomId] = 95;
            playerGoldDelta += 320;
          } else {
            nextTributeMy[targetId] = 80;
            playerGoldDelta -= Math.min(w.player.gold, 250);
          }
        } else if (status === 'war') {
          delete nextTributeMy[targetId];
          delete nextTributeOther[myKingdomId];
        }

        nextK[myKingdomId] = {
          ...nextK[myKingdomId],
          tributePerDay: nextTributeMy,
          relations: { ...nextK[myKingdomId].relations, [targetId]: status },
        };
        nextK[targetId] = {
          ...nextK[targetId],
          tributePerDay: nextTributeOther,
          relations: { ...nextK[targetId].relations, [myKingdomId]: status },
        };

        const relLabel: Record<DiplomaticStatus, string> = {
          war: `أعلنت الحرب بين ${nextK[myKingdomId].nameAr} و${nextK[targetId].nameAr}!`,
          peace: `تم توقيع معاهدة سلام وتعويضات حرب مع ${nextK[targetId].nameAr}.`,
          alliance: `أُبرم تحالف عسكري وثيق بين ${nextK[myKingdomId].nameAr} و${nextK[targetId].nameAr}.`,
          non_aggression: `تم توقيع ميثاق عدم اعتداء مع ${nextK[targetId].nameAr}.`,
          trade_pact: `تم توقيع اتفاقية تجارة حرة مع ${nextK[targetId].nameAr}.`,
        };

        return {
          ...w,
          kingdoms: nextK,
          player: { ...w.player, gold: Math.max(0, w.player.gold + playerGoldDelta) },
          logs: [
            {
              id: `dip_${Date.now()}`,
              day: w.day,
              textAr: relLabel[status],
              category: 'politics',
            },
            ...w.logs,
          ],
        };
      });
    };

    const requestMilitaryAid = (allyId: KingdomId) => {
      gameAudio.playWarHorn();
      onUpdateWorld((w) => {
        const targetS =
          playerSettlements.find((s) => s.underSiegeBy) ||
          w.settlements[activeTargetId] ||
          playerSettlements[0];
        if (!targetS) return w;
        const nextLords = { ...w.lords };
        let summoned = 0;
        Object.keys(nextLords).forEach((lid) => {
          const l = nextLords[lid];
          if (l.kingdomId === allyId && !l.isPrisoner) {
            nextLords[lid] = { ...l, targetSettlementId: targetS.id, task: 'campaign' };
            summoned += 1;
          }
        });
        return {
          ...w,
          lords: nextLords,
          logs: [
            {
              id: `aid_${Date.now()}`,
              day: w.day,
              textAr: `استجابت ${w.kingdoms[allyId].nameAr} لنداء الحلف وأرسلت ${summoned} من قادتها نحو ${targetS.nameAr}!`,
              category: 'war',
            },
            ...w.logs,
          ],
        };
      });
    };

    const upgradeBuilding = (settlementId: string, bKey: keyof SettlementBuildings) => {
      const s = world.settlements[settlementId];
      if (!s) return;
      const curLvl = s.buildings?.[bKey] || 1;
      if (curLvl >= 4) return;
      const cost = curLvl * 450;
      if (player.gold < cost) return;
      gameAudio.playCoins();
      onUpdateWorld((w) => {
        const st = w.settlements[settlementId];
        const nextBuildings = { ...st.buildings, [bKey]: curLvl + 1 };
        return {
          ...w,
          player: { ...w.player, gold: w.player.gold - cost },
          settlements: {
            ...w.settlements,
            [settlementId]: {
              ...st,
              buildings: nextBuildings,
              wallsLevel: bKey === 'walls' ? curLvl + 1 : st.wallsLevel,
            },
          },
        };
      });
    };

    const transferGarrison = (settlementId: string, deltaToGarrison: number) => {
      const s = world.settlements[settlementId];
      if (!s) return;
      if (deltaToGarrison > 0 && (player.army.infantry || 0) < deltaToGarrison) return;
      if (deltaToGarrison < 0 && (s.garrison.infantry || 0) < Math.abs(deltaToGarrison)) return;
      gameAudio.playClick();
      onUpdateWorld((w) => {
        const st = w.settlements[settlementId];
        return {
          ...w,
          player: {
            ...w.player,
            army: { ...w.player.army, infantry: w.player.army.infantry - deltaToGarrison },
          },
          settlements: {
            ...w.settlements,
            [settlementId]: {
              ...st,
              garrison: { ...st.garrison, infantry: st.garrison.infantry + deltaToGarrison },
            },
          },
        };
      });
    };

    const launchPlayerCampaign = () => {
      if (!activeTargetId) return;
      const targetS = world.settlements[activeTargetId];
      if (!targetS) return;
      gameAudio.playWarHorn();
      onUpdateWorld((w) => {
        const myLords = Object.values(w.lords).filter((l) => l.kingdomId === myKingdomId && !l.isPrisoner);
        const nextK = { ...w.kingdoms };
        if (targetS.kingdomId !== myKingdomId) {
          nextK[myKingdomId] = {
            ...nextK[myKingdomId],
            relations: { ...nextK[myKingdomId].relations, [targetS.kingdomId]: 'war' },
          };
          nextK[targetS.kingdomId] = {
            ...nextK[targetS.kingdomId],
            relations: { ...nextK[targetS.kingdomId].relations, [myKingdomId]: 'war' },
          };
        }
        return {
          ...w,
          kingdoms: nextK,
          campaigns: [
            ...(w.campaigns || []),
            {
              id: `pcamp_${Date.now()}`,
              kingdomId: myKingdomId,
              targetSettlementId: activeTargetId,
              marshalLordId: w.player.ministers.marshalId || myLords[0]?.id || null,
              participatingLordIds: myLords.map((l) => l.id),
              startedDay: w.day,
              status: 'marching',
            },
          ],
          logs: [
            {
              id: `camp_${Date.now()}`,
              day: w.day,
              textAr: `انطلقت حملة ${nextK[myKingdomId].nameAr} العسكرية لغزو ${targetS.nameAr}!`,
              category: 'war',
            },
            ...w.logs,
          ],
        };
      });
    };

    const grantFiefToLord = (settlementId: string) => {
      const lordId = fiefRecipientId || potentialVassals[0]?.id;
      if (!lordId || !world.lords[lordId]) return;
      gameAudio.playCoins();
      onUpdateWorld((w) => {
        const l = w.lords[lordId];
        const st = w.settlements[settlementId];
        return {
          ...w,
          lords: {
            ...w.lords,
            [lordId]: {
              ...l,
              kingdomId: myKingdomId,
              relation: Math.min(100, l.relation + 30),
              fiefIds: [...(l.fiefIds || []), settlementId],
            },
          },
          settlements: {
            ...w.settlements,
            [settlementId]: { ...st, governorId: lordId, loyalty: Math.min(100, st.loyalty + 10) },
          },
          logs: [
            {
              id: `fief_${Date.now()}`,
              day: w.day,
              textAr: `منحت إقطاعية ${st.nameAr} ولقب النبلاء إلى ${l.nameAr}!`,
              category: 'politics',
            },
            ...w.logs,
          ],
        };
      });
    };

    const buildingLabels: Array<[keyof SettlementBuildings, string]> = [
      ['walls', 'الأسوار'],
      ['granary', 'المخازن'],
      ['market', 'السوق'],
      ['barracks', 'الثكنات'],
    ];

    return (
      <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-6">
        {/* Royal Council Banner */}
        <div className="relative rounded-xl overflow-hidden border border-[#c89b3c]/30 h-44 flex items-end p-6">
          <img
            src="/src/assets/images/royal_council_hall_1796240697977.jpg"
            alt="قاعة الحكم والمجلس الملكي"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-50"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0b0d11] via-[#0b0d11]/55 to-transparent" />
          <div className="relative z-10 flex flex-wrap items-end justify-between gap-4 w-full">
            <div>
              <div className="text-xs text-[#c89b3c] font-semibold">عصر الغزوات · الحكم والمجلس الملكي</div>
              <h2 className="font-display text-3xl font-bold text-white">
                {player.allegianceKingdomId
                  ? world.kingdoms[player.allegianceKingdomId].nameAr
                  : 'مغامر مستقل بلا مملكة'}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {canProclaimEmpire && (
                <button
                  onClick={() => {
                    gameAudio.playWarHorn();
                    onUpdateWorld((w) => ({
                      ...w,
                      player: {
                        ...w.player,
                        rank: 'emperor',
                        prestige: (w.player.prestige ?? 10) + 80,
                        renown: w.player.renown + 150,
                        relics: (w.player.relics || []).map((r) =>
                          r.id === 'banner_empire' ? { ...r, unlocked: true } : r
                        ),
                      },
                      history: [
                        {
                          id: `emp_${Date.now()}`,
                          day: w.day,
                          year: w.year,
                          titleAr: `تتويج الإمبراطور ${w.player.nameAr}`,
                          summaryAr: `توسعت ${w.kingdoms[myKingdomId]?.nameAr} على 6+ أقاليم وأُعلن قيام الإمبراطورية العظمى!`,
                          type: 'succession' as const,
                        },
                        ...(w.history || []),
                      ],
                    }));
                  }}
                  className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#111318] font-bold text-xs cursor-pointer"
                >
                  إعلان الإمبراطورية العظمى!
                </button>
              )}
              {canFoundKingdom && (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={customKingdomName}
                    onChange={(e) => setCustomKingdomName(e.target.value)}
                    className="rounded-lg bg-[#0d1016]/90 border border-white/20 px-3 py-2 text-xs text-white"
                    placeholder="اسم مملكتك"
                  />
                  <button
                    onClick={foundKingdom}
                    className="px-4 py-2 rounded-lg bg-[#c89b3c] hover:bg-[#d8ab4a] text-[#111318] font-bold text-xs cursor-pointer whitespace-nowrap"
                  >
                    تأسيس مملكتك المستقلة
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Royal Council, Ministers & Military Campaign Launcher */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl bg-[#131720] border border-white/10 p-5 space-y-3">
            <h3 className="font-display text-lg font-bold text-[#e2b857] flex items-center gap-2">
              <Crown className="w-4 h-4" /> الوزراء والمجلس الملكي
            </h3>
            <div className="space-y-2.5 text-xs">
              {(
                [
                  ['marshalId', 'المارشال العام (قيادة الجيوش)'],
                  ['stewardId', 'وزير الخزانة والمؤن'],
                  ['chancellorId', 'وزير الخارجية والدبلوماسية'],
                ] as const
              ).map(([mKey, lbl]) => (
                <div key={mKey} className="flex items-center justify-between gap-2">
                  <span className="text-[#9ba1ae]">{lbl}</span>
                  <select
                    value={player.ministers[mKey] || ''}
                    onChange={(e) => {
                      const val = e.target.value || null;
                      onUpdateWorld((w) => ({
                        ...w,
                        player: { ...w.player, ministers: { ...w.player.ministers, [mKey]: val } },
                      }));
                    }}
                    className="w-48 rounded bg-[#0d1016] border border-white/15 px-2.5 py-1.5 text-white"
                  >
                    <option value="">إدارة مباشرة</option>
                    {councilPool.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nameAr}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
            <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs">
              <span className="text-[#9ba1ae]">تصويت المجلس (السياسة العامة):</span>
              <div className="flex gap-1">
                {(
                  [
                    ['low', 'رفاه'],
                    ['balanced', 'توازن'],
                    ['heavy', 'حرب وتجنيد'],
                  ] as const
                ).map(([pol, lbl]) => (
                  <button
                    key={pol}
                    onClick={() => {
                      gameAudio.playClick();
                      onUpdateWorld((w) => ({
                        ...w,
                        kingdoms: {
                          ...w.kingdoms,
                          [myKingdomId]: { ...w.kingdoms[myKingdomId], taxPolicy: pol },
                        },
                      }));
                    }}
                    className={`px-2.5 py-1 rounded cursor-pointer ${
                      world.kingdoms[myKingdomId].taxPolicy === pol
                        ? 'bg-[#c89b3c] text-[#111318] font-bold'
                        : 'bg-[#1a202c] text-[#9ba1ae]'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-[#131720] border border-white/10 p-5 space-y-3">
            <h3 className="font-display text-lg font-bold text-[#e2b857] flex items-center gap-2">
              <Sword className="w-4 h-4" /> قيادة الحملات العسكرية الكبرى
            </h3>
            <p className="text-xs text-[#9ba1ae]">
              حدد هدفاً لغزوه وإعلان الحرب، وسيتم حشد القادة والمرافقين على خريطة الحرب فوراً.
            </p>
            <div className="flex flex-wrap gap-2">
              <select
                value={activeTargetId}
                onChange={(e) => setCampaignTargetId(e.target.value)}
                className="flex-1 rounded-lg bg-[#0d1016] border border-white/15 px-3 py-2 text-xs text-white"
              >
                {enemySettlements.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nameAr} ({world.kingdoms[s.kingdomId]?.nameAr})
                  </option>
                ))}
              </select>
              <button
                onClick={launchPlayerCampaign}
                className="px-4 py-2 rounded-lg bg-rose-700 hover:bg-rose-600 text-white font-bold text-xs cursor-pointer whitespace-nowrap"
              >
                إطلاق حملة الغزو
              </button>
            </div>
            {(world.campaigns || []).length > 0 && (
              <div className="pt-2 border-t border-white/10 space-y-1 max-h-24 overflow-y-auto text-[11px]">
                {world.campaigns.map((c) => (
                  <div key={c.id} className="flex justify-between text-[#c7c1b3]">
                    <span>{world.kingdoms[c.kingdomId]?.nameAr}</span>
                    <span className="text-[#c89b3c]">
                      ← {world.settlements[c.targetSettlementId]?.nameAr} (
                      {c.status === 'besieging' ? 'تحاصر' : 'تزحف'})
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Royal Navy & Maritime Tariffs */}
        <div className="rounded-xl bg-[#0e1b29] border border-sky-400/25 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-lg font-bold text-sky-300 flex items-center gap-2">
              <Anchor className="w-4 h-4" /> قيادة البحرية الملكية والموانئ
            </h3>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[#9ba1ae]">الأدميرال الملكي:</span>
              <select
                value={world.kingdoms[myKingdomId].admiralNameAr || ''}
                onChange={(e) => {
                  const adm = e.target.value || undefined;
                  onUpdateWorld((w) => ({
                    ...w,
                    kingdoms: {
                      ...w.kingdoms,
                      [myKingdomId]: { ...w.kingdoms[myKingdomId], admiralNameAr: adm },
                    },
                  }));
                }}
                className="rounded bg-[#09121c] border border-white/15 px-2.5 py-1 text-white"
              >
                <option value="">بلا أدميرال معيّن</option>
                {CAPTAIN_NAMES_AR.map((cn) => (
                  <option key={cn} value={cn}>{cn}</option>
                ))}
                {councilPool.map((c) => (
                  <option key={c.id} value={c.nameAr}>{c.nameAr}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs pt-2 border-t border-white/10">
            <span className="text-[#9ba1ae]">العقيدة البحرية لأسطول المملكة:</span>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['patrol', 'مطاردة القراصنة والمهربين'],
                  ['escort', 'حماية القوافل البحرية'],
                  ['blockade', 'حصار موانئ العدو'],
                ] as const
              ).map(([doc, lbl]) => (
                <button
                  key={doc}
                  onClick={() => {
                    gameAudio.playClick();
                    onUpdateWorld((w) => ({
                      ...w,
                      kingdoms: {
                        ...w.kingdoms,
                        [myKingdomId]: { ...w.kingdoms[myKingdomId], navalDoctrine: doc },
                      },
                    }));
                  }}
                  className={`px-3 py-1 rounded font-semibold cursor-pointer ${
                    (world.kingdoms[myKingdomId].navalDoctrine || 'patrol') === doc
                      ? 'bg-sky-600 text-white'
                      : 'bg-[#152233] text-[#9ba1ae] hover:text-white'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          {playerSettlements.some((s) => s.hasPort) && (
            <div className="pt-2 border-t border-white/10 space-y-2 text-xs">
              <div className="text-[#c89b3c] font-semibold">رسوم وجبايات الموانئ التابعة لك:</div>
              <div className="flex flex-wrap gap-2">
                {playerSettlements
                  .filter((s) => s.hasPort)
                  .map((portS) => (
                    <div
                      key={portS.id}
                      className="rounded bg-[#09121c] border border-white/10 px-3 py-2 flex items-center gap-2"
                    >
                      <span className="font-bold text-white">{portS.nameAr}:</span>
                      {([4, 8, 14] as const).map((rate) => (
                        <button
                          key={rate}
                          onClick={() => {
                            gameAudio.playClick();
                            onUpdateWorld((w) => ({
                              ...w,
                              settlements: {
                                ...w.settlements,
                                [portS.id]: { ...w.settlements[portS.id], harborTariffRate: rate },
                              },
                            }));
                          }}
                          className={`px-2 py-0.5 rounded cursor-pointer ${
                            (portS.harborTariffRate ?? 8) === rate
                              ? 'bg-[#c89b3c] text-[#111318] font-bold'
                              : 'bg-[#1a2434] text-[#9ba1ae]'
                          }`}
                        >
                          {rate}%
                        </button>
                      ))}
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>

        {/* Owned Settlements Administration: Buildings, Garrison, Governor, Culture, Fiefs */}
        <div className="rounded-xl bg-[#131720] border border-white/10 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="font-display text-xl font-bold text-[#e2b857]">
              إدارة المدن والقلاع المحتلة ({playerSettlements.length})
            </h3>
            {potentialVassals.length > 0 && (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-[#9ba1ae]">مرشح الإقطاع:</span>
                <select
                  value={fiefRecipientId || potentialVassals[0]?.id}
                  onChange={(e) => setFiefRecipientId(e.target.value)}
                  className="rounded bg-[#0d1016] border border-white/15 px-2 py-1 text-white"
                >
                  {potentialVassals.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.nameAr}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {playerSettlements.length === 0 ? (
            <p className="text-sm text-[#9ba1ae]">
              لا تملك مدناً أو قلاعاً بعد. حاصر قلعة أو مدينة على الخريطة واحتلها لإدارة شؤونها وبناء أسوارها وتعيين حكامها!
            </p>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {playerSettlements.map((s) => {
                const sameCulture = world.kingdoms[myKingdomId]?.culture === s.culture;
                return (
                  <div key={s.id} className="rounded-lg bg-[#0d1016] border border-white/10 p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-bold text-base text-white">{s.nameAr}</span>
                        <div className="text-[11px] text-[#9ba1ae] mt-0.5">
                          {sameCulture ? 'ثقافة متوافقة (+استقرار)' : 'ثقافة مختلفة (تحتاج حاكم لتعزيز الولاء)'}
                        </div>
                      </div>
                      <span className="text-xs text-emerald-400 tabular-nums">
                        الولاء {Math.round(s.loyalty)}% · الأمن {Math.round(s.security ?? 75)}%
                      </span>
                    </div>

                    {/* Garrison Transfer */}
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-[#141923] rounded p-2.5 text-xs tabular-nums">
                      <span>الحامية: {totalArmyCount(s.garrison)} مقاتل · الطعام: {s.foodStock}</span>
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => transferGarrison(s.id, 5)}
                          disabled={(player.army.infantry || 0) < 5}
                          className="px-2 py-1 rounded bg-[#1d2636] hover:bg-[#2a374e] disabled:opacity-35 text-emerald-300 cursor-pointer"
                        >
                          +5 للحامية
                        </button>
                        <button
                          onClick={() => transferGarrison(s.id, -5)}
                          disabled={(s.garrison.infantry || 0) < 5}
                          className="px-2 py-1 rounded bg-[#1d2636] hover:bg-[#2a374e] disabled:opacity-35 text-amber-300 cursor-pointer"
                        >
                          -5 للجيش
                        </button>
                      </div>
                    </div>

                    {/* Buildings Upgrade Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[11px] tabular-nums">
                      {buildingLabels.map(([bKey, bName]) => {
                        const lvl = s.buildings?.[bKey] || 1;
                        const cost = lvl * 450;
                        return (
                          <button
                            key={bKey}
                            onClick={() => upgradeBuilding(s.id, bKey)}
                            disabled={lvl >= 4 || player.gold < cost}
                            className="rounded bg-[#161c26] hover:bg-[#222c3c] disabled:opacity-45 border border-white/10 p-2 text-right cursor-pointer"
                          >
                            <div className="font-bold text-white">{bName} م{lvl}</div>
                            <div className="text-[#c89b3c]">{lvl >= 4 ? 'أقصى مستوى' : `ترقية ${cost}د`}</div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Governor & Taxes & Grant Fief */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1 border-t border-white/10">
                      <select
                        value={s.governorId || ''}
                        onChange={(e) => {
                          const gov = e.target.value || null;
                          onUpdateWorld((w) => ({
                            ...w,
                            settlements: {
                              ...w.settlements,
                              [s.id]: { ...w.settlements[s.id], governorId: gov },
                            },
                          }));
                        }}
                        className="rounded bg-[#181d28] border border-white/15 px-2 py-1 text-white"
                      >
                        <option value="">بلا حاكم معيّن</option>
                        {councilPool.map((p) => (
                          <option key={p.id} value={p.id}>
                            حاكم: {p.nameAr}
                          </option>
                        ))}
                      </select>

                      <div className="flex items-center gap-1">
                        {(
                          [
                            ['low', 'منخفضة'],
                            ['normal', 'متوازنة'],
                            ['high', 'مرتفعة'],
                          ] as const
                        ).map(([tr, lbl]) => (
                          <button
                            key={tr}
                            onClick={() => {
                              gameAudio.playClick();
                              onUpdateWorld((w) => ({
                                ...w,
                                settlements: {
                                  ...w.settlements,
                                  [s.id]: { ...w.settlements[s.id], taxRate: tr },
                                },
                              }));
                            }}
                            className={`px-2 py-1 rounded cursor-pointer ${
                              s.taxRate === tr ? 'bg-[#c89b3c] text-[#111318] font-bold' : 'bg-[#1a202c] text-[#9ba1ae]'
                            }`}
                          >
                            {lbl}
                          </button>
                        ))}
                        {potentialVassals.length > 0 && (
                          <button
                            onClick={() => grantFiefToLord(s.id)}
                            className="px-2 py-1 rounded bg-[#232c3d] hover:bg-[#313e56] text-[#e2b857] cursor-pointer"
                          >
                            منح إقطاعية
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Noble Prisoners Ransom / Exchange */}
        {capturedLords.length > 0 && (
          <div className="rounded-xl bg-[#131720] border border-[#c89b3c]/30 p-5 space-y-3">
            <h3 className="font-display text-lg font-bold text-[#e2b857]">الأسرى النبلاء في سجونك ({capturedLords.length})</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {capturedLords.map((cl) => (
                <div key={cl.id} className="rounded-lg bg-[#0d1016] border border-white/10 p-3 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-sm text-white">{cl.nameAr}</div>
                    <div className="text-xs text-[#9ba1ae]">{world.kingdoms[cl.kingdomId]?.nameAr}</div>
                  </div>
                  <div className="flex gap-1.5 text-[11px]">
                    <button
                      onClick={() => {
                        gameAudio.playCoins();
                        onUpdateWorld((w) => ({
                          ...w,
                          player: { ...w.player, gold: w.player.gold + 850 },
                          lords: {
                            ...w.lords,
                            [cl.id]: { ...w.lords[cl.id], isPrisoner: false, captorKingdomId: null },
                          },
                        }));
                      }}
                      className="px-2.5 py-1.5 rounded bg-[#c89b3c] text-[#111318] font-bold cursor-pointer"
                    >
                      فدية (+850د)
                    </button>
                    <button
                      onClick={() => {
                        gameAudio.playClick();
                        onUpdateWorld((w) => ({
                          ...w,
                          player: { ...w.player, renown: w.player.renown + 20 },
                          lords: {
                            ...w.lords,
                            [cl.id]: {
                              ...w.lords[cl.id],
                              isPrisoner: false,
                              captorKingdomId: null,
                              relation: Math.min(100, w.lords[cl.id].relation + 25),
                            },
                          },
                        }));
                      }}
                      className="px-2.5 py-1.5 rounded bg-[#1d2533] text-emerald-300 font-semibold cursor-pointer"
                    >
                      إطلاق بمروءة
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Expanded Diplomacy with 8 Kingdoms */}
        <div className="rounded-xl bg-[#131720] border border-white/10 p-5">
          <h3 className="font-display text-xl font-bold text-[#e2b857] mb-4">الدبلوماسية والمعاهدات مع الممالك الثماني</h3>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {(Object.keys(world.kingdoms) as KingdomId[])
              .filter((k) => k !== 'player_kingdom')
              .map((kId) => {
                const k = world.kingdoms[kId];
                const rel = world.kingdoms[myKingdomId].relations[kId];
                const tributeIn = k.tributePerDay?.[myKingdomId] || 0;
                const tributeOut = world.kingdoms[myKingdomId].tributePerDay?.[kId] || 0;

                return (
                  <div
                    key={kId}
                    className="rounded-lg bg-[#0d1016] border border-white/10 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="w-3.5 h-8 rounded" style={{ background: k.color }} />
                        <div>
                          <div className="font-bold text-sm text-white flex items-center gap-2">
                            {k.nameAr}
                            {k.isFallen && <span className="text-[11px] text-rose-400">(سقطت)</span>}
                          </div>
                          <div className="text-xs text-[#9ba1ae] tabular-nums">
                            {k.rulerNameAr} · {settlementCounts[kId] || 0} أقاليم
                            {tributeIn > 0 && ` · يدفعون لك ${tributeIn}د/يوم`}
                            {tributeOut > 0 && ` · تدفع ${tributeOut}د/يوم`}
                          </div>
                        </div>
                      </div>
                    </div>

                    {!k.isFallen && (
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        {(
                          [
                            ['war', 'حرب', 'bg-rose-700 text-white'],
                            ['peace', 'سلام', 'bg-slate-600 text-white'],
                            ['non_aggression', 'عدم اعتداء', 'bg-sky-700 text-white'],
                            ['trade_pact', 'تجارة', 'bg-amber-700 text-white'],
                            ['alliance', 'تحالف', 'bg-emerald-700 text-white'],
                          ] as Array<[DiplomaticStatus, string, string]>
                        ).map(([st, lbl, activeCls]) => (
                          <button
                            key={st}
                            onClick={() => toggleDiplomacy(kId, st)}
                            className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                              rel === st ? activeCls : 'bg-[#1a202c] text-[#c7c1b3] hover:text-white'
                            }`}
                          >
                            {lbl}
                          </button>
                        ))}
                        {rel === 'alliance' && (
                          <button
                            onClick={() => requestMilitaryAid(kId)}
                            className="px-2.5 py-1 rounded bg-[#273549] hover:bg-[#344864] text-[#e2b857] font-bold cursor-pointer"
                          >
                            طلب مدد عسكري
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        </div>

        {/* Royal Decrees & Royal Treasury Bank */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl bg-[#131720] border border-white/10 p-5 space-y-3">
            <h3 className="font-display text-lg font-bold text-[#e2b857] flex items-center gap-2">
              <ScrollText className="w-4 h-4" /> المراسيم والقوانين الملكية ({(player.activeDecrees || []).length}/5)
            </h3>
            <div className="space-y-2">
              {ROYAL_DECREES.map((dec) => {
                const isActive = (player.activeDecrees || []).includes(dec.id);
                return (
                  <div key={dec.id} className="rounded-lg bg-[#0d1016] border border-white/10 p-3 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-xs text-white">{dec.titleAr}</div>
                      <div className="text-[11px] text-[#9ba1ae] mt-0.5">{dec.effectAr}</div>
                      <div className="text-[10px] text-[#c89b3c] mt-0.5">{dec.dailyNoteAr}</div>
                    </div>
                    <button
                      onClick={() => {
                        if (!isActive && player.gold < dec.enactCost) return;
                        gameAudio.playClick();
                        onUpdateWorld((w) => {
                          const cur = w.player.activeDecrees || [];
                          const next: RoyalDecreeId[] = isActive
                            ? cur.filter((x) => x !== dec.id)
                            : [...cur, dec.id];
                          return {
                            ...w,
                            player: {
                              ...w.player,
                              gold: isActive ? w.player.gold : w.player.gold - dec.enactCost,
                              activeDecrees: next,
                            },
                          };
                        });
                      }}
                      disabled={!isActive && player.gold < dec.enactCost}
                      className={`px-3 py-1.5 rounded text-[11px] font-bold cursor-pointer shrink-0 ${
                        isActive
                          ? 'bg-emerald-700 hover:bg-rose-700 text-white'
                          : 'bg-[#c89b3c] hover:bg-[#d8ab4a] disabled:opacity-35 text-[#111318]'
                      }`}
                    >
                      {isActive ? 'مُفعّل (إلغاء)' : `إصدار (${dec.enactCost}د)`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl bg-[#131720] border border-white/10 p-5 space-y-4 tabular-nums">
            <h3 className="font-display text-lg font-bold text-[#e2b857] flex items-center gap-2">
              <Landmark className="w-4 h-4" /> البنك الملكي وخزانة الادخار
            </h3>
            <p className="text-xs text-[#9ba1ae] leading-relaxed">
              احفظ ثروتك في الخزانة الملكية لحمايتها من النهب والاستثمار بعائد كل 5 أيام (عائد مضاعف عند تفعيل مرسوم الخزانة المصرفية).
            </p>
            <div className="rounded-lg bg-[#0d1016] border border-[#c89b3c]/30 p-4 flex items-center justify-between">
              <div>
                <div className="text-xs text-[#9ba1ae]">الرصيد المودع في البنك</div>
                <div className="text-2xl font-bold text-[#e2b857]">{(player.bankGold ?? 0).toLocaleString()} دينار</div>
              </div>
              <div className="text-left">
                <div className="text-xs text-[#9ba1ae]">معك نقداً</div>
                <div className="text-lg font-bold text-white">{player.gold.toLocaleString()} دينار</div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                onClick={() => {
                  if (player.gold < 500) return;
                  gameAudio.playCoins();
                  onUpdateWorld((w) => ({
                    ...w,
                    player: { ...w.player, gold: w.player.gold - 500, bankGold: (w.player.bankGold ?? 0) + 500 },
                  }));
                }}
                disabled={player.gold < 500}
                className="py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 disabled:opacity-35 text-white font-bold cursor-pointer"
              >
                إيداع 500 دينار
              </button>
              <button
                onClick={() => {
                  if ((player.bankGold ?? 0) < 500) return;
                  gameAudio.playCoins();
                  onUpdateWorld((w) => ({
                    ...w,
                    player: { ...w.player, gold: w.player.gold + 500, bankGold: Math.max(0, (w.player.bankGold ?? 0) - 500) },
                  }));
                }}
                disabled={(player.bankGold ?? 0) < 500}
                className="py-2 rounded-lg bg-amber-700 hover:bg-amber-600 disabled:opacity-35 text-white font-bold cursor-pointer"
              >
                سحب 500 دينار
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 4. FAMILY & DYNASTY
  if (tab === 'family') {
    const hasSpouse = player.family.some((f) => f.relationAr === 'زوجة' || f.relationAr === 'زوج');

    const marryCandidate = (candId: string) => {
      const cand = world.marriageCandidates.find((c) => c.id === candId);
      if (!cand || hasSpouse || player.renown < cand.minRenown) return;
      gameAudio.playCoins();
      onUpdateWorld((w) => ({
        ...w,
        player: {
          ...w.player,
          gold: w.player.gold + cand.dowryGold,
          skills: {
            ...w.player.skills,
            charisma: Math.min(10, w.player.skills.charisma + 1),
            stewardship: Math.min(10, w.player.skills.stewardship + 1),
          },
          family: [
            ...w.player.family,
            {
              id: `fam_${cand.id}`,
              nameAr: cand.nameAr,
              relationAr: w.player.gender === 'male' ? 'زوجة' : 'زوج',
              age: cand.age,
              skillBonusAr: cand.skillBonusAr,
              loyalty: 95,
              isHeir: false,
            },
          ],
        },
        logs: [
          {
            id: `mar_${Date.now()}`,
            day: w.day,
            textAr: `تزوج ${w.player.nameAr} من ${cand.nameAr} من ${cand.familyNameAr}!`,
            category: 'dynasty',
          },
          ...w.logs,
        ],
      }));
    };

    const raiseHeir = () => {
      if (!hasSpouse || player.gold < 400) return;
      gameAudio.playClick();
      const heirNames = ['سيف الدين', 'أوريليان الصغير', 'ريتشارد الثاني', 'زياد', 'ليون'];
      const chosen = heirNames[player.family.length % heirNames.length];
      onUpdateWorld((w) => ({
        ...w,
        player: {
          ...w.player,
          gold: w.player.gold - 400,
          family: [
            ...w.player.family.map((f) => ({ ...f, isHeir: false })),
            {
              id: `heir_${Date.now()}`,
              nameAr: `${chosen} بن ${w.player.nameAr.split(' ')[0]}`,
              relationAr: 'وريث',
              age: 16,
              skillBonusAr: 'وريث العرش الشرعي',
              loyalty: 100,
              isHeir: true,
            },
          ],
        },
      }));
    };

    const abdicateToHeir = () => {
      const heir = player.family.find((f) => f.isHeir);
      if (!heir) return;
      gameAudio.playWarHorn();
      onUpdateWorld((w) => ({
        ...w,
        player: {
          ...w.player,
          nameAr: heir.nameAr,
          age: Math.max(18, heir.age),
          hp: 100,
          family: w.player.family.filter((f) => f.id !== heir.id),
        },
        logs: [
          {
            id: `suc_${Date.now()}`,
            day: w.day,
            textAr: `انتقل الحكم والعرش بسلاسة إلى الوريث ${heir.nameAr}!`,
            category: 'dynasty',
          },
          ...w.logs,
        ],
      }));
    };

    return (
      <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Family Tree */}
          <div className="rounded-xl bg-[#131720] border border-white/10 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold text-[#e2b857]">العائلة الملكية والورثة</h3>
              {hasSpouse && (
                <button
                  onClick={raiseHeir}
                  className="px-3 py-1.5 rounded-lg bg-[#c89b3c] text-[#111318] font-bold text-xs cursor-pointer"
                >
                  تسمية وإعداد وريث (400 دينار)
                </button>
              )}
            </div>

            {player.family.length === 0 ? (
              <p className="text-sm text-[#9ba1ae]">
                لا توجد عائلة بعد. اختر شريكاً من العائلات النبيلة لبناء سلالتك وضمان انتقال العرش للوريث.
              </p>
            ) : (
              <div className="space-y-2.5">
                {player.family.map((f) => (
                  <div
                    key={f.id}
                    className="flex items-center justify-between rounded-lg bg-[#0d1016] border border-white/10 p-3.5"
                  >
                    <div>
                      <div className="font-bold text-sm text-white flex items-center gap-2">
                        {f.nameAr}
                        {f.isHeir && <Crown className="w-4 h-4 text-[#c89b3c]" />}
                      </div>
                      <div className="text-xs text-[#9ba1ae]">
                        {f.relationAr} · {f.age} سنة · {f.skillBonusAr}
                      </div>
                    </div>
                    {f.isHeir && (
                      <button
                        onClick={abdicateToHeir}
                        className="px-3 py-1.5 rounded-lg bg-[#1d2533] hover:bg-[#2b374b] text-xs font-semibold text-[#e2b857] cursor-pointer"
                      >
                        توريث الحكم الآن
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Marriage Candidates */}
          <div className="rounded-xl bg-[#131720] border border-white/10 p-5 space-y-3">
            <h3 className="font-display text-xl font-bold text-[#e2b857]">الزواج السياسي والنبلاء</h3>
            {world.marriageCandidates.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between gap-3 rounded-lg bg-[#0d1016] border border-white/10 p-3.5"
              >
                <div>
                  <div className="font-bold text-sm text-white">{c.nameAr}</div>
                  <div className="text-xs text-[#9ba1ae]">
                    {c.familyNameAr} · {world.kingdoms[c.kingdomId]?.nameAr} · {c.skillBonusAr}
                  </div>
                  <div className="text-[11px] text-[#c89b3c] mt-0.5 tabular-nums">
                    تتطلب شهرة {c.minRenown}+ · مهر وتحالف +{c.dowryGold} دينار
                  </div>
                </div>
                <button
                  onClick={() => marryCandidate(c.id)}
                  disabled={hasSpouse || player.renown < c.minRenown}
                  className="px-3 py-2 rounded-lg bg-[#c89b3c] hover:bg-[#d8ab4a] disabled:opacity-35 text-[#111318] font-bold text-xs cursor-pointer shrink-0"
                >
                  {hasSpouse ? 'متزوج' : 'طلب الزواج'}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Rival Noble Families */}
        <div className="rounded-xl bg-[#131720] border border-white/10 p-5">
          <h3 className="font-display text-xl font-bold text-[#e2b857] mb-3">العائلات النبيلة المتنافسة على العرش</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 tabular-nums">
            {world.rivalFamilies.map((rf) => (
              <div key={rf.id} className="rounded-lg bg-[#0d1016] border border-white/10 p-3.5">
                <div className="font-bold text-sm text-white">{rf.nameAr}</div>
                <div className="text-xs text-[#9ba1ae]">{world.kingdoms[rf.kingdomId]?.nameAr}</div>
                <div className="text-xs text-[#c89b3c] mt-2">النفوذ: {rf.power} · الزعيم: {rf.claimantNameAr}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // 5. TRADE & PROPERTIES
  if (tab === 'trade') {
    const buyProperty = (type: PropertyType) => {
      const cat = PROPERTY_CATALOG[type];
      if (player.gold < cat.cost) return;
      gameAudio.playCoins();
      const city = world.settlements[selectedPropertyCity];
      onUpdateWorld((w) => ({
        ...w,
        player: {
          ...w.player,
          gold: w.player.gold - cat.cost,
          properties: [
            ...w.player.properties,
            {
              id: `prop_${Date.now()}`,
              type,
              nameAr: `${cat.nameAr} في ${city?.nameAr || ''}`,
              settlementId: selectedPropertyCity,
              dailyIncome: cat.dailyIncome,
              dailyFoodYield: cat.dailyFood,
              level: 1,
              purchaseCost: cat.cost,
            },
          ],
        },
      }));
    };

    return (
      <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-6">
        {/* Inventory Cargo */}
        <div className="rounded-xl bg-[#131720] border border-white/10 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h3 className="font-display text-xl font-bold text-[#e2b857]">حمولتك وبضائع القافلة</h3>
            <div className="text-xs text-[#9ba1ae]">للتداول بالأسعار الفورية، سافر إلى أقرب مدينة واضغط على السوق.</div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
            {(Object.keys(TRADE_GOODS) as TradeGoodId[]).map((g) => (
              <div key={g} className="rounded-lg bg-[#0d1016] border border-white/10 p-3 flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold text-white">{TRADE_GOODS[g].nameAr}</div>
                  <div className="text-[11px] text-[#9ba1ae]">متوسط السوق: {TRADE_GOODS[g].basePrice}د</div>
                </div>
                <span className="text-lg font-bold text-[#c89b3c]">{player.inventory[g]}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Buy Real Estate / Businesses / Caravans */}
        <div className="rounded-xl bg-[#131720] border border-white/10 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-xl font-bold text-[#e2b857]">شراء العقارات والورش والقوافل التجارية</h3>
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#9ba1ae]">المدينة:</span>
              <select
                value={selectedPropertyCity}
                onChange={(e) => setSelectedPropertyCity(e.target.value)}
                className="rounded-lg bg-[#0d1016] border border-white/15 px-3 py-1.5 text-xs text-white"
              >
                {cities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nameAr} (ازدهار {Math.round(c.prosperity)}%)
                  </option>
                ))}
              </select>
              <button
                onClick={() => onOpenSettlementMarket(selectedPropertyCity)}
                className="px-3 py-1.5 rounded-lg bg-[#1d2533] text-xs text-[#c89b3c] font-semibold cursor-pointer"
              >
                عرض أسعار السوق
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {(Object.keys(PROPERTY_CATALOG) as PropertyType[]).map((pt) => {
              const cat = PROPERTY_CATALOG[pt];
              return (
                <div key={pt} className="rounded-lg bg-[#0d1016] border border-white/10 p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-sm text-white flex items-center gap-1.5">
                        <Building2 className="w-4 h-4 text-[#c89b3c]" />
                        {cat.nameAr}
                      </span>
                      <span className="text-xs font-bold text-[#c89b3c] tabular-nums">{cat.cost}د</span>
                    </div>
                    <p className="text-xs text-[#9ba1ae] mb-3">{cat.descAr}</p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs tabular-nums">
                    <span className="text-emerald-400">
                      +{cat.dailyIncome}د/يوم {cat.dailyFood > 0 ? `· +${cat.dailyFood} طعام` : ''}
                    </span>
                    <button
                      onClick={() => buyProperty(pt)}
                      disabled={player.gold < cat.cost}
                      className="px-3 py-1.5 rounded bg-[#c89b3c] hover:bg-[#d8ab4a] disabled:opacity-35 text-[#111318] font-bold cursor-pointer"
                    >
                      شراء
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {player.properties.length > 0 && (
            <div className="pt-3 border-t border-white/10">
              <div className="text-sm font-bold text-white mb-2">ممتلكاتك الحالية ({player.properties.length})</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-xs tabular-nums">
                {player.properties.map((p) => (
                  <div key={p.id} className="rounded bg-[#0d1016] border border-white/10 px-3 py-2 flex justify-between">
                    <span>{p.nameAr}</span>
                    <span className="text-emerald-400">+{p.dailyIncome}د/يوم</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 6. QUESTS
  if (tab === 'quests') {
    return (
      <div className="max-w-4xl mx-auto p-4 md:p-8 space-y-4">
        <h2 className="font-display text-2xl font-bold text-[#e2b857] flex items-center gap-2">
          <ScrollText className="w-5 h-5" /> المهام والتحديات
        </h2>
        <div className="space-y-3">
          {player.activeQuests.map((q) => (
            <div key={q.id} className="rounded-xl bg-[#131720] border border-white/10 p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="font-bold text-base text-white">{q.titleAr}</div>
                <p className="text-xs text-[#9ba1ae] mt-1">{q.descriptionAr}</p>
                <div className="text-xs text-[#c89b3c] mt-2 tabular-nums">
                  المكافأة: {q.rewardGold} دينار · +{q.rewardRenown} شهرة
                </div>
              </div>
              <div className="text-left tabular-nums">
                <div className={`text-sm font-bold ${q.completed ? 'text-emerald-400' : 'text-amber-300'}`}>
                  {q.completed ? 'مكتملة' : `${Math.min(q.progress, q.goal)} / ${q.goal}`}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 7. RELATIONS
  if (tab === 'relations') {
    return (
      <div className="max-w-5xl mx-auto p-4 md:p-8 space-y-4">
        <h2 className="font-display text-2xl font-bold text-[#e2b857] flex items-center gap-2">
          <Users className="w-5 h-5" /> العلاقات مع الملوك والنبلاء
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 tabular-nums">
          {Object.values(world.lords).map((l) => (
            <div key={l.id} className="rounded-xl bg-[#131720] border border-white/10 p-4 flex items-center justify-between gap-3">
              <div>
                <div className="font-bold text-sm text-white flex items-center gap-1.5">
                  {l.isKing && <Crown className="w-3.5 h-3.5 text-[#c89b3c]" />}
                  {l.nameAr}
                </div>
                <div className="text-xs text-[#9ba1ae]">
                  {world.kingdoms[l.kingdomId]?.nameAr} · {l.traitAr} · جيشه: {totalArmyCount(l.army)}
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                {onOpenLordHall && !l.isPrisoner && (
                  <button
                    onClick={() => onOpenLordHall(l.id, null)}
                    className="px-2.5 py-1 rounded bg-[#1d2533] hover:bg-[#2a364a] text-[11px] font-bold text-[#e2b857] cursor-pointer"
                  >
                    مجلس اللورد
                  </button>
                )}
                <div
                  className={`text-sm font-bold ${
                    l.relation >= 10 ? 'text-emerald-400' : l.relation <= -10 ? 'text-rose-400' : 'text-[#ebe4d6]'
                  }`}
                >
                  {l.relation > 0 ? `+${l.relation}` : l.relation}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 8. GLOBAL STATS & LIVING HISTORY
  return (
    <div className="max-w-5xl mx-auto p-4 md:p-8 space-y-6 tabular-nums">
      <h2 className="font-display text-2xl font-bold text-[#e2b857]">الإحصائيات والتاريخ الحي للقارة</h2>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl bg-[#131720] border border-white/10 p-4">
          <div className="text-xs text-[#9ba1ae]">الأيام التي عشتها</div>
          <div className="text-2xl font-bold text-white">{player.daysSurvived} يوم</div>
        </div>
        <div className="rounded-xl bg-[#131720] border border-white/10 p-4">
          <div className="text-xs text-[#9ba1ae]">المعارك المنتصرة</div>
          <div className="text-2xl font-bold text-emerald-400">{player.battlesWon}</div>
        </div>
        <div className="rounded-xl bg-[#131720] border border-white/10 p-4">
          <div className="text-xs text-[#9ba1ae]">الحصارات الناجحة</div>
          <div className="text-2xl font-bold text-[#c89b3c]">{player.siegesWon}</div>
        </div>
        <div className="rounded-xl bg-[#131720] border border-white/10 p-4">
          <div className="text-xs text-[#9ba1ae]">الثروة الحالية</div>
          <div className="text-2xl font-bold text-amber-300">{player.gold.toLocaleString()}د</div>
        </div>
      </div>

      <div className="rounded-xl bg-[#131720] border border-white/10 p-5 space-y-3">
        <h3 className="font-display text-lg font-bold text-white">نفوذ الممالك على القارة</h3>
        {(Object.keys(world.kingdoms) as KingdomId[]).map((kId) => {
          const k = world.kingdoms[kId];
          const count = settlementCounts[kId] || 0;
          if (kId === 'player_kingdom' && count === 0) return null;
          return (
            <div key={kId} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-white">
                  {k.nameAr} {k.isFallen ? '(سقطت)' : ''}
                </span>
                <span className="text-[#9ba1ae]">{count} مدن وقلاع وقرى</span>
              </div>
              <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full"
                  style={{ width: `${Math.min(100, (count / 24) * 100)}%`, background: k.color }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Personal Battle Chronicle */}
      {(player.battleHistory || []).length > 0 && (
        <div className="rounded-xl bg-[#131720] border border-white/10 p-5 space-y-3">
          <h3 className="font-display text-lg font-bold text-[#e2b857]">السجل التاريخي لمعاركك ({(player.battleHistory || []).length})</h3>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {(player.battleHistory || []).map((b) => (
              <div key={b.id} className="rounded-lg bg-[#0d1016] border border-white/10 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className={`font-bold ml-2 ${b.victory ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {b.victory ? 'انتصار' : 'هزيمة'}
                  </span>
                  <span className="font-semibold text-white">{b.enemyNameAr}</span>
                  <span className="text-[#9ba1ae] mr-2">
                    (خسائرك {b.playerLosses} · خسائر العدو {b.enemyLosses} · +{b.renownGained} شهرة)
                  </span>
                </div>
                <span className="text-[#c89b3c]">سنة {b.year}م · يوم {b.day}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Living History Chronicle */}
      <div className="rounded-xl bg-[#131720] border border-white/10 p-5 space-y-3">
        <h3 className="font-display text-lg font-bold text-[#e2b857]">سجل التاريخ الحي (الحروب والفتوحات والتتويج)</h3>
        <div className="space-y-2.5 max-h-80 overflow-y-auto">
          {(world.history || []).map((h) => (
            <div key={h.id} className="rounded-lg bg-[#0d1016] border border-white/10 p-3 flex items-start justify-between gap-3">
              <div>
                <div className="font-bold text-sm text-white">{h.titleAr}</div>
                <p className="text-xs text-[#9ba1ae] mt-0.5">{h.summaryAr}</p>
              </div>
              <span className="text-[11px] text-[#c89b3c] shrink-0">
                سنة {h.year}م · يوم {h.day}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
