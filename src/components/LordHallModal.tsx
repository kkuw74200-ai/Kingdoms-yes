import React, { useMemo, useState } from 'react';
import { totalArmyCount } from '../data/worldData';
import { gameAudio } from '../engine/audio';
import { GameWorldState, KingdomId, Lord } from '../types/game';
import {
  Crown,
  Gift,
  Handshake,
  MapPin,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Users,
  Utensils,
  X,
} from 'lucide-react';

interface LordHallModalProps {
  world: GameWorldState;
  lordId?: string | null;
  settlementId?: string | null;
  onClose: () => void;
  onUpdateWorld: (fn: (prev: GameWorldState) => GameWorldState) => void;
  onStartTournament: (settlementId: string) => void;
  onEnterCastleScene: (settlementId: string) => void;
}

export const LordHallModal: React.FC<LordHallModalProps> = ({
  world,
  lordId,
  settlementId,
  onClose,
  onUpdateWorld,
  onStartTournament,
  onEnterCastleScene,
}) => {
  const [notice, setNotice] = useState<string | null>(null);
  const settlement = settlementId ? world.settlements[settlementId] || null : null;

  const targetLord: Lord | null = useMemo(() => {
    if (lordId && world.lords[lordId]) return world.lords[lordId];
    if (settlement) {
      const sameK = Object.values(world.lords).filter((l) => l.kingdomId === settlement.kingdomId && !l.isPrisoner);
      return sameK.find((l) => l.isKing) || sameK[0] || null;
    }
    return Object.values(world.lords)[0] || null;
  }, [world.lords, lordId, settlement]);

  const kingdom = targetLord ? world.kingdoms[targetLord.kingdomId] : settlement ? world.kingdoms[settlement.kingdomId] : null;
  const myKingdomId: KingdomId = world.player.allegianceKingdomId || 'player_kingdom';
  const dipStatus = kingdom ? world.kingdoms[myKingdomId]?.relations[kingdom.id] || 'peace' : 'peace';

  const advisorBonus = (world.companions || []).some((c) => c.isHired && c.role === 'advisor') ? 14 : 0;
  const relicDipBonus = (world.player.relics || []).some((r) => r.id === 'ring_diplomacy' && r.unlocked) ? 15 : 0;
  const persuadeChance = Math.min(
    92,
    Math.max(12, 22 + world.player.skills.charisma * 5 + (targetLord?.relation || 0) * 0.4 + advisorBonus + relicDipBonus)
  );

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3200);
  };

  const lordMemoryText = useMemo(() => {
    if (!targetLord) return '';
    if (dipStatus === 'war') return 'ينظر إليك بعين الحذر بسبب حالة الحرب القائمة بين رايتيكما.';
    if (targetLord.relation >= 45) return 'يذكرك بالوفاء والشجاعة ويعدّك من أقرب حلفائه في البلاط.';
    if (targetLord.relation >= 15) return 'يحترم سمعتك المتصاعدة في القارة ويرحب بالتعاون المشترك.';
    if (targetLord.relation <= -20) return 'لا يزال مستاءً من مواقفك السابقة، وتحتاج الهدايا لتهدئة خاطره.';
    return 'يراقب تحركاتك بدقة قبل أن يمنحك ثقته الكاملة في المجلس.';
  }, [targetLord, dipStatus]);

  const handleGiftGold = () => {
    if (!targetLord || world.player.gold < 150) return;
    gameAudio.playCoins();
    onUpdateWorld((prev) => ({
      ...prev,
      player: { ...prev.player, gold: prev.player.gold - 150, renown: prev.player.renown + 4 },
      lords: {
        ...prev.lords,
        [targetLord.id]: { ...prev.lords[targetLord.id], relation: Math.min(100, prev.lords[targetLord.id].relation + 12) },
      },
      logs: [{ id: `lg_${Date.now()}`, day: prev.day, textAr: `قدمت هدية كريمة (150د) لـ ${targetLord.nameAr} وارتفعت علاقتكما.`, category: 'politics' as const }, ...prev.logs].slice(0, 55),
    }));
    flash(`قبل ${targetLord.nameAr} هديتك بامتنان (+12 علاقة)!`);
  };

  const handleTreaty = (newStatus: 'alliance' | 'non_aggression' | 'trade_pact' | 'peace') => {
    if (!kingdom || !targetLord) return;
    const cost = newStatus === 'alliance' ? 500 : newStatus === 'peace' ? 650 : 280;
    if (world.player.gold < cost) {
      flash(`تحتاج إلى ${cost} دينار لإتمام رسوم المعاهدة.`);
      return;
    }
    if (newStatus === 'alliance' && targetLord.relation < 15 && Math.random() * 100 > persuadeChance) {
      flash(`تردّد ${targetLord.nameAr} في توقيع التحالف حالياً (ارفع العلاقة أو الكاريزما).`);
      return;
    }
    gameAudio.playCoins();
    onUpdateWorld((prev) => {
      const myK = prev.player.allegianceKingdomId || 'player_kingdom';
      const nextK = { ...prev.kingdoms };
      nextK[myK] = { ...nextK[myK], relations: { ...nextK[myK].relations, [kingdom.id]: newStatus } };
      nextK[kingdom.id] = { ...nextK[kingdom.id], relations: { ...nextK[kingdom.id].relations, [myK]: newStatus } };
      const unlockedRelics =
        newStatus === 'alliance' && prev.player.relics
          ? prev.player.relics.map((r) => (r.id === 'ring_diplomacy' ? { ...r, unlocked: true } : r))
          : prev.player.relics;
      return {
        ...prev,
        kingdoms: nextK,
        player: {
          ...prev.player,
          gold: prev.player.gold - cost,
          renown: prev.player.renown + 14,
          prestige: (prev.player.prestige || 0) + 12,
          relics: unlockedRelics,
        },
        lords: {
          ...prev.lords,
          [targetLord.id]: { ...prev.lords[targetLord.id], relation: Math.min(100, prev.lords[targetLord.id].relation + 10) },
        },
        logs: [{ id: `tr_${Date.now()}`, day: prev.day, textAr: `وُقّع ميثاق رسمي (${newStatus}) مع ${kingdom.nameAr}.`, category: 'politics' as const }, ...prev.logs].slice(0, 55),
      };
    });
    flash(`تم توقيع المعاهدة الرسمية مع ${kingdom.nameAr}!`);
  };

  const handleJoinKingdom = () => {
    if (!kingdom || !targetLord || world.player.allegianceKingdomId === kingdom.id) return;
    if (world.player.rank === 'king' || world.player.rank === 'emperor') {
      flash('أنت ملك مستقل بالفعل ولا يمكنك أداء الولاء لملك آخر!');
      return;
    }
    gameAudio.playWarHorn();
    onUpdateWorld((prev) => ({
      ...prev,
      player: {
        ...prev.player,
        allegianceKingdomId: kingdom.id,
        rank: 'vassal',
        renown: prev.player.renown + 20,
      },
      lords: {
        ...prev.lords,
        [targetLord.id]: { ...prev.lords[targetLord.id], relation: Math.min(100, prev.lords[targetLord.id].relation + 15) },
      },
      logs: [{ id: `vas_${Date.now()}`, day: prev.day, textAr: `أديت يمين الولاء وأصبحت نبيلاً تابعاً لـ ${kingdom.nameAr}!`, category: 'politics' as const }, ...prev.logs].slice(0, 55),
    }));
    flash(`أصبحت لورداً تابعاً تحت راية ${kingdom.nameAr}!`);
  };

  const handleBuyBorderTerritory = () => {
    if (!settlement || !kingdom) return;
    if (settlement.kingdomId === myKingdomId) {
      flash('هذه المستوطنة تابعة لرايتك بالفعل!');
      return;
    }
    const price = settlement.type === 'village' ? 2800 : settlement.type === 'castle' ? 5200 : 8500;
    if (world.player.gold < price) {
      flash(`سعر التفاوض على ${settlement.nameAr} هو ${price.toLocaleString()} دينار.`);
      return;
    }
    if ((targetLord?.relation || 0) < 25) {
      flash('يتطلب شراء الإقطاعية علاقة ودية (+25 على الأقل) مع الحاكم!');
      return;
    }
    gameAudio.playCoins();
    onUpdateWorld((prev) => ({
      ...prev,
      settlements: {
        ...prev.settlements,
        [settlement.id]: { ...prev.settlements[settlement.id], kingdomId: myKingdomId, loyalty: 68 },
      },
      player: {
        ...prev.player,
        gold: prev.player.gold - price,
        renown: prev.player.renown + 30,
        prestige: (prev.player.prestige || 0) + 25,
        rank: prev.player.rank === 'wanderer' || prev.player.rank === 'mercenary' ? 'vassal' : prev.player.rank,
      },
      logs: [{ id: `ter_${Date.now()}`, day: prev.day, textAr: `تفاوضت بنجاح ونقلت سيادة ${settlement.nameAr} سلمياً إلى حكمك مقابل ${price.toLocaleString()}د!`, category: 'politics' as const }, ...prev.logs].slice(0, 55),
    }));
    flash(`أصبحت ${settlement.nameAr} خاضعة لحكمك سلمياً!`);
  };

  const handlePersuadeDefect = () => {
    if (!targetLord || targetLord.isKing) return;
    if (world.player.rank !== 'king' && world.player.rank !== 'emperor') {
      flash('يجب أن تملك مملكة مستقلة (ملك أو إمبراطور) لدعوة اللوردات للانشقاق!');
      return;
    }
    if (world.player.gold < 1200) {
      flash('يتطلب إقناع لورد منشق 1,200 دينار منحة إقطاعية.');
      return;
    }
    if (Math.random() * 100 > persuadeChance) {
      flash(`رفض ${targetLord.nameAr} خيانة ملكه حالياً (نسبة الإقناع ${Math.round(persuadeChance)}%).`);
      return;
    }
    gameAudio.playWarHorn();
    onUpdateWorld((prev) => ({
      ...prev,
      player: {
        ...prev.player,
        gold: prev.player.gold - 1200,
        prestige: (prev.player.prestige || 0) + 25,
      },
      lords: {
        ...prev.lords,
        [targetLord.id]: { ...prev.lords[targetLord.id], kingdomId: myKingdomId, relation: Math.min(100, prev.lords[targetLord.id].relation + 20) },
      },
      logs: [{ id: `def_${Date.now()}`, day: prev.day, textAr: `أقنعت القائد ${targetLord.nameAr} بالانضمام إلى رايتك!`, category: 'politics' as const }, ...prev.logs].slice(0, 55),
    }));
    flash(`انضم ${targetLord.nameAr} بجيشه إلى مملكتك!`);
  };

  const handleRoyalFeast = () => {
    if (world.player.gold < 400) {
      flash('تكلفة إقامة الوليمة الملكية 400 دينار.');
      return;
    }
    gameAudio.playCoins();
    onUpdateWorld((prev) => {
      const nextLords = { ...prev.lords };
      if (targetLord) {
        nextLords[targetLord.id] = { ...nextLords[targetLord.id], relation: Math.min(100, nextLords[targetLord.id].relation + 14) };
      }
      const nextRelics = (prev.player.relics || []).map((r) =>
        r.id === 'ring_diplomacy' ? { ...r, unlocked: true } : r
      );
      return {
        ...prev,
        lords: nextLords,
        player: {
          ...prev.player,
          gold: prev.player.gold - 400,
          hp: prev.player.maxHp,
          hunger: 100,
          thirst: 100,
          fatigue: 100,
          morale: Math.min(100, prev.player.morale + 14),
          renown: prev.player.renown + 15,
          prestige: (prev.player.prestige || 0) + 12,
          relics: nextRelics,
        },
        logs: [{ id: `fst_${Date.now()}`, day: prev.day, textAr: 'أقمت وليمة ملكية فاخرة في القاعة الكبرى وارتفعت العلاقات والمعنويات!', category: 'politics' as const }, ...prev.logs].slice(0, 55),
      };
    });
    flash('نالت الوليمة الملكية إعجاب الحضور (+معنويات +صحة +علاقات)!');
  };

  const activeSettlementId = settlement?.id || targetLord?.targetSettlementId || 'aurelion';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3">
      <div className="w-full max-w-4xl max-h-[92dvh] overflow-y-auto rounded-xl bg-[#131720] border border-[#c89b3c]/45 shadow-2xl">
        {/* Banner Artwork */}
        <div className="relative h-36 sm:h-44 overflow-hidden bg-[#1a1f2b]">
          <img
            src="/src/assets/images/lord_keep_feast_1796306070818.jpg"
            alt="قاعة اللورد والقلعة الملكية"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#131720] via-black/45 to-transparent" />
          <button
            onClick={onClose}
            aria-label="إغلاق قاعة اللورد"
            className="absolute top-3 left-3 p-2 rounded-lg bg-black/60 hover:bg-black/85 text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="absolute bottom-3 right-4 left-12 flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-[#e2b857] flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5" />
                مجلس القلعة وقاعة اللورد
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                {targetLord ? targetLord.nameAr : settlement?.nameAr}
              </h2>
              <p className="text-xs text-[#d6cfc0]">
                {kingdom?.nameAr} · {targetLord?.familyNameAr} · {targetLord?.traitAr}
              </p>
            </div>
            {targetLord && (
              <div className="rounded-lg bg-black/65 border border-white/15 px-3 py-1.5 text-xs tabular-nums">
                <span className="text-[#9ba1ae]">العلاقة معك: </span>
                <span className={`font-bold ${targetLord.relation >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {targetLord.relation > 0 ? `+${targetLord.relation}` : targetLord.relation}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {notice && (
            <div className="rounded-lg bg-[#c89b3c]/20 border border-[#c89b3c]/45 px-3 py-2 text-xs font-bold text-[#f3ead3]">
              {notice}
            </div>
          )}

          {/* Lord Memory & Guard Info */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2 rounded-xl bg-[#0e1219] border border-white/10 p-3.5 space-y-1.5">
              <div className="text-xs font-bold text-[#e2b857] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                ذاكرة اللورد وموقفه السياسي
              </div>
              <p className="text-xs text-[#d6cfc0] leading-relaxed">{lordMemoryText}</p>
              <div className="flex flex-wrap gap-3 pt-1 text-[11px] text-[#9ba1ae] tabular-nums">
                <span>قوة جيشه: {targetLord ? totalArmyCount(targetLord.army) : 0} جندي</span>
                <span>مهارة القيادة: {targetLord?.leadershipSkill || 7}/10</span>
                <span>احتمال الإقناع: {Math.round(persuadeChance)}%</span>
              </div>
            </div>

            <div className="rounded-xl bg-[#0e1219] border border-white/10 p-3.5 space-y-2">
              <div className="text-xs font-bold text-sky-300 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5" />
                حرس القصر الملكي
              </div>
              <p className="text-[11px] text-[#9ba1ae]">
                يحرس القلعة {settlement ? totalArmyCount(settlement.garrison) : 45} جندياً بدروع المملكة الرسمية.
              </p>
              <button
                onClick={() => {
                  onClose();
                  onEnterCastleScene(activeSettlementId);
                }}
                className="w-full py-1.5 rounded-lg bg-sky-800/70 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer"
              >
                تجول مع الحراس في القلعة (3D)
              </button>
            </div>
          </div>

          {/* Diplomacy & Feast & Territory Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            <button
              onClick={handleGiftGold}
              disabled={world.player.gold < 150}
              className="rounded-xl bg-[#18202c] hover:bg-[#222d3d] disabled:opacity-40 border border-white/10 p-3 text-right cursor-pointer"
            >
              <div className="font-bold text-xs text-white flex items-center gap-1.5">
                <Gift className="w-4 h-4 text-[#e2b857]" />
                تقديم هدية ملكية (150د)
              </div>
              <div className="text-[11px] text-[#9ba1ae] mt-1">+12 علاقة و+4 شهرة مع اللورد</div>
            </button>

            <button
              onClick={handleRoyalFeast}
              disabled={world.player.gold < 400}
              className="rounded-xl bg-[#18202c] hover:bg-[#222d3d] disabled:opacity-40 border border-white/10 p-3 text-right cursor-pointer"
            >
              <div className="font-bold text-xs text-white flex items-center gap-1.5">
                <Utensils className="w-4 h-4 text-emerald-400" />
                إقامة مأدبة ووليمة ملكية (400د)
              </div>
              <div className="text-[11px] text-[#9ba1ae] mt-1">تُشبع الجيش وترفع الروح والعلاقات +14</div>
            </button>

            <button
              onClick={() => {
                onClose();
                onStartTournament(activeSettlementId);
              }}
              className="rounded-xl bg-amber-950/50 hover:bg-amber-900/60 border border-[#c89b3c]/45 p-3 text-right cursor-pointer"
            >
              <div className="font-bold text-xs text-[#f3ead3] flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-[#e2b857]" />
                دخول بطولة الفرسان (3D)
              </div>
              <div className="text-[11px] text-amber-200/80 mt-1">مبارزة دون خسارة جنود (+450د +24 شهرة)</div>
            </button>

            <button
              onClick={() => handleTreaty(dipStatus === 'war' ? 'peace' : 'alliance')}
              className="rounded-xl bg-[#18202c] hover:bg-[#222d3d] border border-white/10 p-3 text-right cursor-pointer"
            >
              <div className="font-bold text-xs text-white flex items-center gap-1.5">
                <Handshake className="w-4 h-4 text-sky-400" />
                {dipStatus === 'war' ? 'مفاوضات السلام (650د)' : 'طلب تحالف عسكري (500د)'}
              </div>
              <div className="text-[11px] text-[#9ba1ae] mt-1">الحالة الحالية: {dipStatus}</div>
            </button>

            <button
              onClick={() => handleTreaty('trade_pact')}
              className="rounded-xl bg-[#18202c] hover:bg-[#222d3d] border border-white/10 p-3 text-right cursor-pointer"
            >
              <div className="font-bold text-xs text-white flex items-center gap-1.5">
                <Users className="w-4 h-4 text-amber-300" />
                ميثاق تجارة أو عدم اعتداء (280د)
              </div>
              <div className="text-[11px] text-[#9ba1ae] mt-1">فتح الطرق التجارية وتبادل القوافل</div>
            </button>

            {world.player.allegianceKingdomId !== kingdom?.id && world.player.rank !== 'king' && world.player.rank !== 'emperor' && (
              <button
                onClick={handleJoinKingdom}
                className="rounded-xl bg-[#18202c] hover:bg-[#222d3d] border border-white/10 p-3 text-right cursor-pointer"
              >
                <div className="font-bold text-xs text-white flex items-center gap-1.5">
                  <Crown className="w-4 h-4 text-[#e2b857]" />
                  الانضمام للمملكة كفارس نبيل
                </div>
                <div className="text-[11px] text-[#9ba1ae] mt-1">تحارب تحت راية {kingdom?.nameAr}</div>
              </button>
            )}

            {settlement && settlement.kingdomId !== myKingdomId && (
              <button
                onClick={handleBuyBorderTerritory}
                className="rounded-xl bg-[#18202c] hover:bg-[#222d3d] border border-white/10 p-3 text-right cursor-pointer"
              >
                <div className="font-bold text-xs text-white flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-emerald-400" />
                  التفاوض على ضم {settlement.nameAr}
                </div>
                <div className="text-[11px] text-[#9ba1ae] mt-1">
                  نقل السيادة سلمياً (علاقة +25 و{(settlement.type === 'village' ? 2800 : settlement.type === 'castle' ? 5200 : 8500).toLocaleString()}د)
                </div>
              </button>
            )}

            {targetLord && !targetLord.isKing && (
              <button
                onClick={handlePersuadeDefect}
                className="rounded-xl bg-[#18202c] hover:bg-[#222d3d] border border-white/10 p-3 text-right cursor-pointer"
              >
                <div className="font-bold text-xs text-white flex items-center gap-1.5">
                  <Swords className="w-4 h-4 text-rose-400" />
                  استمالة اللورد لصف مملكتك (1,200د)
                </div>
                <div className="text-[11px] text-[#9ba1ae] mt-1">يُقنع اللورد بالانضمام لجيش مملكتك</div>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
