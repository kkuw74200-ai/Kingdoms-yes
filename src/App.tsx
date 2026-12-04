import React, { useEffect, useState } from 'react';
import { BattleDeploymentModal } from './components/BattleDeploymentModal';
import { CampaignEncounterModal } from './components/CampaignEncounterModal';
import { CampaignMap } from './components/CampaignMap';
import { CampaignPanels, CampaignTab } from './components/CampaignPanels';
import { CharacterCreator } from './components/CharacterCreator';
import { GameGuideModal } from './components/GameGuideModal';
import { InventoryModal } from './components/InventoryModal';
import { LordHallModal } from './components/LordHallModal';
import { MainMenu } from './components/MainMenu';
import { EncyclopediaModal, KingdomSelectModal, SettingsModal } from './components/MetaModals';
import { SettlementModal, SettlementModalTab } from './components/SettlementModal';
import { ThreeWorldScene } from './components/ThreeWorldScene';
import {
  armyPowerScore,
  CharacterCreationConfig,
  createNewWorld,
  createOwnedShip,
  emptyArmy,
  SHIP_DEFS,
  syncShipsRecord,
  totalArmyCount,
} from './data/worldData';
import { gameAudio } from './engine/audio';
import {
  applyBattleOutcome,
  getPlayerDailyFoodNeed,
  hasSavedCampaign,
  loadCampaign,
  resolveCouncilEvent,
  resolveSeaEvent,
  saveCampaign,
  stepWorldSimulation,
} from './engine/simulation';
import {
  ActiveBattleContext,
  BattleResult,
  GameSettings,
  GameWorldState,
  KingdomId,
} from './types/game';
import {
  Anchor,
  Backpack,
  BarChart3,
  BookOpen,
  Coins,
  Compass,
  Crown,
  Droplets,
  Heart,
  Home,
  Maximize2,
  Minimize2,
  Save,
  ScrollText,
  ShieldCheck,
  Ship,
  ShoppingBag,
  Smartphone,
  Sun,
  Sword,
  Users,
  Utensils,
  X,
} from 'lucide-react';

type ScreenMode = 'menu' | 'creator' | 'campaign' | 'three_scene';

const SEASON_AR: Record<GameWorldState['season'], string> = {
  spring: 'الربيع',
  summer: 'الصيف',
  autumn: 'الخريف',
  winter: 'الشتاء',
};

const WEATHER_AR: Record<GameWorldState['weather'], string> = {
  clear: 'صحو',
  rain: 'ممطر',
  storm: 'عاصفة',
  snow: 'ثلوج',
  fog: 'ضباب',
};

export default function App() {
  const [screen, setScreen] = useState<ScreenMode>('menu');
  const [world, setWorld] = useState<GameWorldState | null>(null);
  const [activeTab, setActiveTab] = useState<CampaignTab>('map');
  const [hasSave, setHasSave] = useState<boolean>(() => hasSavedCampaign());
  const [preselectedKingdom, setPreselectedKingdom] = useState<KingdomId | null>(null);

  const [showEncyclopedia, setShowEncyclopedia] = useState(false);
  const [showGameGuide, setShowGameGuide] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showKingdomSelect, setShowKingdomSelect] = useState(false);

  const [settlementModal, setSettlementModal] = useState<{
    id: string;
    tab: SettlementModalTab;
  } | null>(null);
  const [inventoryModal, setInventoryModal] = useState<{
    settlementId?: string | null;
    view?: 'bag' | 'market' | 'stash';
  } | null>(null);
  const [lordHallModal, setLordHallModal] = useState<{
    lordId?: string | null;
    settlementId?: string | null;
  } | null>(null);

  const [siegePrepId, setSiegePrepId] = useState<string | null>(null);
  const [threeContext, setThreeContext] = useState<ActiveBattleContext | null>(null);
  const [encounterContext, setEncounterContext] = useState<ActiveBattleContext | null>(null);
  const [deploymentContext, setDeploymentContext] = useState<ActiveBattleContext | null>(null);
  const [isPortraitMobile, setIsPortraitMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerHeight > window.innerWidth && window.innerWidth < 768 : false
  );
  const [dismissLandscapeHint, setDismissLandscapeHint] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [settings, setSettings] = useState<GameSettings>({
    soundEnabled: true,
    graphicsQuality: 'high',
    touchControlsMode: 'auto',
    cameraSensitivity: 1.0,
    combatDifficulty: 'hard',
  });

  useEffect(() => {
    gameAudio.enabled = settings.soundEnabled;
  }, [settings.soundEnabled]);

  useEffect(() => {
    const updateOrientation = () => {
      setIsPortraitMobile(window.innerHeight > window.innerWidth && window.innerWidth < 768);
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    updateOrientation();
    window.addEventListener('resize', updateOrientation);
    window.addEventListener('orientationchange', updateOrientation);
    document.addEventListener('fullscreenchange', updateOrientation);
    return () => {
      window.removeEventListener('resize', updateOrientation);
      window.removeEventListener('orientationchange', updateOrientation);
      document.removeEventListener('fullscreenchange', updateOrientation);
    };
  }, []);

  const toggleLandscapeFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.();
        const orient = window.screen.orientation as { lock?: (o: string) => Promise<void> } | undefined;
        await orient?.lock?.('landscape').catch(() => {});
      } else {
        await document.exitFullscreen?.();
        const orient = window.screen.orientation as { unlock?: () => void } | undefined;
        orient?.unlock?.();
      }
    } catch {
      // Orientation lock or fullscreen may be restricted by browser iframe policy
    }
  };

  // Continuous World Simulation Loop while in Campaign
  useEffect(() => {
    if (screen !== 'campaign' || !world) return;
    const timer = window.setInterval(() => {
      setWorld((prev) => (prev ? stepWorldSimulation(prev, 0.25) : prev));
    }, 250);
    return () => clearInterval(timer);
  }, [screen, Boolean(world)]);

  // Auto-save periodically
  useEffect(() => {
    if (!world) return;
    const saver = window.setInterval(() => {
      saveCampaign(world);
      setHasSave(true);
    }, 12000);
    return () => clearInterval(saver);
  }, [Boolean(world), world]);

  const handleStartNewCampaign = (config: CharacterCreationConfig) => {
    const fresh = createNewWorld(config);
    saveCampaign(fresh);
    setHasSave(true);
    setWorld(fresh);
    setActiveTab('map');
    setScreen('campaign');
  };

  const handleContinue = () => {
    const loaded = loadCampaign();
    if (loaded) {
      setWorld(loaded);
      setActiveTab('map');
      setScreen('campaign');
    }
  };

  const handleEnterTown = (settlementId: string) => {
    if (!world) return;
    const s = world.settlements[settlementId];
    if (!s) return;
    gameAudio.playClick();
    setThreeContext({
      mode: 'town',
      enemyNameAr: s.nameAr,
      enemyKingdomId: s.kingdomId,
      settlementId: s.id,
      partyId: null,
      lordId: null,
      enemyArmy: emptyArmy(),
    });
    setScreen('three_scene');
  };

  const handleStartTournament = (settlementId: string) => {
    if (!world) return;
    const s = world.settlements[settlementId];
    if (!s) return;
    gameAudio.playWarHorn();
    setSettlementModal(null);
    setLordHallModal(null);
    setThreeContext({
      mode: 'tournament',
      enemyNameAr: `بطولة فرسان ${s.nameAr}`,
      enemyKingdomId: s.kingdomId,
      settlementId: s.id,
      partyId: null,
      lordId: null,
      enemyArmy: { ...emptyArmy(), heavy_infantry: 2, cavalry: 1 },
    });
    setScreen('three_scene');
  };

  const handleAttackParty = (partyId: string) => {
    if (!world) return;
    const p = world.parties.find((pt) => pt.id === partyId);
    if (!p) return;
    const isNaval =
      p.kind === 'pirates' ||
      p.kind === 'war_fleet' ||
      p.kind === 'sea_caravan' ||
      p.kind === 'smugglers' ||
      p.kind === 'naval_patrol';
    gameAudio.playWarHorn();
    setEncounterContext({
      mode: isNaval ? 'naval_battle' : 'battle',
      enemyNameAr: p.nameAr,
      enemyKingdomId: p.kingdomId,
      settlementId: null,
      partyId: p.id,
      lordId: null,
      leaderNameAr: p.leaderNameAr,
      bountyGold: p.bountyGold,
      enemyArmy: { ...p.army },
      enemyShips: p.ships,
    });
  };

  const handleRaidHideout = (hideoutId: string) => {
    if (!world) return;
    const h = (world.hideouts || []).find((hd) => hd.id === hideoutId);
    if (!h) return;
    const isNaval = h.kind === 'pirate_cove' || h.kind === 'smuggler_cove';
    gameAudio.playWarHorn();
    setThreeContext({
      mode: isNaval ? 'naval_battle' : 'battle',
      enemyNameAr: h.nameAr,
      enemyKingdomId: null,
      settlementId: null,
      partyId: null,
      hideoutId: h.id,
      lordId: null,
      leaderNameAr: h.leaderNameAr,
      bountyGold: h.bountyGold,
      enemyArmy: { ...h.army },
      enemyShips: h.ships,
    });
    setScreen('three_scene');
  };

  const handleSalvageWreck = (wreckId: string) => {
    if (!world) return;
    const w = (world.shipwrecks || []).find((wr) => wr.id === wreckId);
    if (!w) return;
    gameAudio.playCoins();
    setWorld((prev) => {
      if (!prev) return prev;
      const curFleet = prev.player.fleet;
      let nextOwned = [...(curFleet?.ownedShips || [])];
      let salvagedName: string | null = null;
      if (w.salvageShipType && curFleet) {
        const recovered = createOwnedShip(w.salvageShipType, undefined, undefined, true);
        recovered.hullHp = Math.round(recovered.maxHullHp * 0.55);
        nextOwned = [...nextOwned, recovered];
        salvagedName = `${SHIP_DEFS[w.salvageShipType].nameAr} (${recovered.nameAr})`;
      }
      return {
        ...prev,
        shipwrecks: (prev.shipwrecks || []).filter((wr) => wr.id !== wreckId),
        player: {
          ...prev.player,
          gold: prev.player.gold + w.goldLoot,
          inventory: {
            ...prev.player.inventory,
            wood: prev.player.inventory.wood + w.woodLoot,
            food: prev.player.inventory.food + w.foodLoot,
          },
          fleet: curFleet
            ? {
                ...curFleet,
                ownedShips: nextOwned,
                ships: syncShipsRecord(nextOwned),
              }
            : curFleet,
        },
        logs: [
          {
            id: `wreck_${Date.now()}`,
            day: prev.day,
            textAr: salvagedName
              ? `انتشلت من ${w.nameAr}: ${w.goldLoot} دينار وأخشاباً، وأصلحت سفينة ${salvagedName}!`
              : `انتشلت من ${w.nameAr}: ${w.goldLoot} دينار، ${w.woodLoot} أخشاب و${w.foodLoot} طعام.`,
            category: 'naval' as const,
          },
          ...prev.logs,
        ].slice(0, 55),
      };
    });
  };

  const handleToggleBlockade = (settlementId: string) => {
    if (!world) return;
    gameAudio.playWarHorn();
    setWorld((prev) => {
      if (!prev) return prev;
      const s = prev.settlements[settlementId];
      if (!s) return prev;
      const myK = prev.player.allegianceKingdomId || 'player_kingdom';
      const isAlready = s.blockadedBy === myK;
      const nextK = { ...prev.kingdoms };
      if (!isAlready && s.kingdomId !== myK) {
        nextK[myK] = {
          ...nextK[myK],
          relations: { ...nextK[myK].relations, [s.kingdomId]: 'war' },
        };
        nextK[s.kingdomId] = {
          ...nextK[s.kingdomId],
          relations: { ...nextK[s.kingdomId].relations, [myK]: 'war' },
        };
      }
      return {
        ...prev,
        kingdoms: nextK,
        settlements: {
          ...prev.settlements,
          [settlementId]: { ...s, blockadedBy: isAlready ? null : myK },
        },
        logs: [
          {
            id: `blk_${Date.now()}`,
            day: prev.day,
            textAr: isAlready
              ? `رفعت الحصار البحري عن ميناء ${s.nameAr}.`
              : `فرض أسطولك حصاراً بحرياً خانقاً على ميناء ${s.nameAr} وقطع طرق إمداده!`,
            category: 'naval' as const,
          },
          ...prev.logs,
        ].slice(0, 55),
      };
    });
  };

  const handleExploreIsland = (settlementId: string) => {
    if (!world) return;
    const targetS = world.settlements[settlementId];
    if (!targetS || targetS.ruinExplored) return;
    gameAudio.playCoins();
    setWorld((prev) => {
      if (!prev) return prev;
      const s = prev.settlements[settlementId];
      if (!s || s.ruinExplored) return prev;
      const hidden = (prev.hideouts || []).find((h) => !h.discovered);
      const nextHideouts = (prev.hideouts || []).map((h) =>
        hidden && h.id === hidden.id ? { ...h, discovered: true } : h
      );
      const bonusGold = 260;
      return {
        ...prev,
        hideouts: nextHideouts,
        settlements: {
          ...prev.settlements,
          [settlementId]: { ...s, ruinExplored: true },
        },
        player: {
          ...prev.player,
          gold: prev.player.gold + bonusGold,
          renown: prev.player.renown + 14,
          inventory: {
            ...prev.player.inventory,
            weapons_pack: prev.player.inventory.weapons_pack + 2,
          },
        },
        logs: [
          {
            id: `exp_${Date.now()}`,
            day: prev.day,
            textAr: hidden
              ? `استكشفت آثار جزيرة ${s.nameAr} وعثرت على ${bonusGold}د وخريطة تكشف "${hidden.nameAr}"!`
              : `استكشفت آثار جزيرة ${s.nameAr} وغنمت ${bonusGold} دينار وصناديق أسلحة أثرية!`,
            category: 'naval' as const,
          },
          ...prev.logs,
        ].slice(0, 55),
      };
    });
  };

  const handleEngageLord = (lordId: string) => {
    if (!world) return;
    const lord = world.lords[lordId];
    if (!lord) return;
    gameAudio.playWarHorn();
    setEncounterContext({
      mode: 'battle',
      enemyNameAr: lord.nameAr,
      enemyKingdomId: lord.kingdomId,
      settlementId: null,
      partyId: null,
      lordId: lord.id,
      enemyArmy: { ...lord.army },
    });
  };

  const handleStartDeployment = (ctx: ActiveBattleContext) => {
    setEncounterContext(null);
    setDeploymentContext(ctx);
  };

  const handleSendTroops = (ctx: ActiveBattleContext) => {
    if (!world) return;
    const pPow = armyPowerScore(world.player.army);
    const ePow = armyPowerScore(ctx.enemyArmy);
    const playerWon = pPow * 1.12 >= ePow * (0.8 + Math.random() * 0.4);
    const res: BattleResult = {
      victory: playerWon,
      playerCasualties: playerWon
        ? { ...emptyArmy(), infantry: 3, archers: 1 }
        : { ...emptyArmy(), infantry: 10, archers: 6, cavalry: 4 },
      playerWounded: { ...emptyArmy(), infantry: 4, archers: 2 },
      playerHpRemaining: playerWon ? 60 : 15,
      enemyCasualties: ePow,
      lootGold: playerWon ? 420 : 0,
      lootFood: playerWon ? 10 : 0,
      bountyEarned: ctx.bountyGold || 250,
      prisonersCaptured: playerWon ? 4 : 0,
      renownGained: playerWon ? 20 : 2,
    };
    const updated = applyBattleOutcome(world, ctx, res);
    saveCampaign(updated);
    setWorld(updated);
    setEncounterContext(null);
  };

  const handleTryEscape = (ctx: ActiveBattleContext) => {
    if (!world) return;
    const escaped = Math.random() < 0.6;
    if (escaped) {
      gameAudio.playClick();
      setEncounterContext(null);
      setWorld((w) =>
        w
          ? {
              ...w,
              logs: [
                {
                  id: `esc_${Date.now()}`,
                  day: w.day,
                  textAr: `نجحت في الهروب والانسحاب بمهارة من مواجهة ${ctx.enemyNameAr}!`,
                  category: 'war' as const,
                },
                ...w.logs,
              ].slice(0, 55),
            }
          : w
      );
    } else {
      gameAudio.playWarHorn();
      setEncounterContext(null);
      setDeploymentContext(ctx);
    }
  };

  const handleSurrender = () => {
    if (!world) return;
    gameAudio.playClick();
    setEncounterContext(null);
    setWorld((w) =>
      w
        ? {
            ...w,
            player: {
              ...w.player,
              gold: Math.max(0, w.player.gold - 300),
              prisoners: Math.max(0, w.player.prisoners - 2),
            },
            logs: [
              {
                id: `sur_${Date.now()}`,
                day: w.day,
                textAr: `استسلمت للعدو ودفعت فدية قدرها 300 دينار لتجنب مذبحة جيشك.`,
                category: 'war' as const,
              },
              ...w.logs,
            ].slice(0, 55),
          }
        : w
    );
  };

  const handleReadyBattle = (updatedSquads: any[]) => {
    if (!world || !deploymentContext) return;
    setWorld((w) => (w ? { ...w, player: { ...w.player, squads: updatedSquads } } : w));
    const ctx = deploymentContext;
    setDeploymentContext(null);
    gameAudio.playWarHorn();
    setThreeContext(ctx);
    setScreen('three_scene');
  };

  const handleLaunchSiegeBattle = (settlementId: string, isNavalInvasion = false) => {
    if (!world) return;
    const s = world.settlements[settlementId];
    if (!s) return;
    setSiegePrepId(null);
    gameAudio.playWarHorn();
    setThreeContext({
      mode: 'siege',
      enemyNameAr: isNavalInvasion ? `الإنزال البحري على ${s.nameAr}` : s.nameAr,
      enemyKingdomId: s.kingdomId,
      settlementId: s.id,
      partyId: null,
      lordId: null,
      enemyArmy: { ...s.garrison },
      isNavalInvasion,
    });
    setScreen('three_scene');
  };

  const handleDefendSiege = (settlementId: string) => {
    if (!world) return;
    const s = world.settlements[settlementId];
    if (!s || !s.underSiegeBy) return;
    const attackerK = s.underSiegeBy;
    const attackerLords = Object.values(world.lords).filter(
      (l) => l.kingdomId === attackerK && !l.isPrisoner && l.targetSettlementId === settlementId
    );
    const enemyArmy = attackerLords[0]
      ? { ...attackerLords[0].army }
      : { ...emptyArmy(), infantry: 28, heavy_infantry: 14, archers: 16, cavalry: 10 };
    gameAudio.playWarHorn();
    setThreeContext({
      mode: 'siege',
      enemyNameAr: `الدفاع عن ${s.nameAr}`,
      enemyKingdomId: attackerK,
      settlementId: s.id,
      partyId: null,
      lordId: attackerLords[0]?.id || null,
      enemyArmy,
      isDefensiveSiege: true,
    });
    setScreen('three_scene');
  };

  const handleStarveSiegeDay = (settlementId: string) => {
    if (!world) return;
    const foodCost = getPlayerDailyFoodNeed(world);
    if (world.player.inventory.food < foodCost) return;
    gameAudio.playClick();
    setWorld((prev) => {
      if (!prev) return prev;
      const s = prev.settlements[settlementId];
      if (!s) return prev;
      const nextGar = { ...s.garrison };
      nextGar.infantry = Math.max(2, nextGar.infantry - 3);
      nextGar.archers = Math.max(1, nextGar.archers - 2);
      return {
        ...prev,
        day: prev.day + 1,
        settlements: {
          ...prev.settlements,
          [settlementId]: {
            ...s,
            foodStock: Math.max(0, s.foodStock - 40),
            garrison: nextGar,
            siegeProgress: Math.min(100, s.siegeProgress + 25),
            underSiegeBy: prev.player.allegianceKingdomId || 'player_kingdom',
          },
        },
        player: {
          ...prev.player,
          inventory: {
            ...prev.player.inventory,
            food: Math.max(0, prev.player.inventory.food - foodCost),
          },
        },
      };
    });
  };

  const handleBattleEnd = (result: BattleResult) => {
    if (!world || !threeContext) return;
    const updated = applyBattleOutcome(world, threeContext, result);
    saveCampaign(updated);
    setWorld(updated);
    setThreeContext(null);
    setScreen('campaign');
  };

  const navTabs: Array<{ id: CampaignTab; labelAr: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'map', labelAr: 'الخريطة', icon: Compass },
    { id: 'character', labelAr: 'الشخصية', icon: Heart },
    { id: 'companions', labelAr: 'المرافقون', icon: ShieldCheck },
    { id: 'army', labelAr: 'الجيش', icon: Sword },
    { id: 'kingdom', labelAr: 'المملكة', icon: Crown },
    { id: 'family', labelAr: 'العائلة', icon: Users },
    { id: 'trade', labelAr: 'التجارة', icon: ShoppingBag },
    { id: 'quests', labelAr: 'المهام', icon: ScrollText },
    { id: 'relations', labelAr: 'العلاقات', icon: Users },
    { id: 'stats', labelAr: 'الإحصائيات', icon: BarChart3 },
  ];

  return (
    <div className="min-h-[100dvh] bg-[#0b0d11] text-[#ebe4d6]">
      {isPortraitMobile && !dismissLandscapeHint && (
        <div className="fixed top-2 inset-x-2 z-50 flex items-center justify-between gap-2 rounded-lg bg-[#161c26]/95 border border-[#c89b3c]/60 px-3 py-2 text-xs shadow-2xl">
          <div className="flex items-center gap-2 text-[#f3ead3]">
            <Smartphone className="w-4 h-4 text-[#e2b857] rotate-90 shrink-0" />
            <span>يفضل تدوير الهاتف أفقياً للعب بالخريطة والمعارك بأفضل عرض</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={toggleLandscapeFullscreen}
              className="px-2.5 py-1 rounded bg-[#c89b3c] text-[#111318] font-bold cursor-pointer whitespace-nowrap"
            >
              تفعيل أفقي
            </button>
            <button
              onClick={() => setDismissLandscapeHint(true)}
              aria-label="إغلاق التنبيه"
              className="p-1 rounded bg-white/10 text-[#c7c1b3] hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {screen === 'menu' && (
        <MainMenu
          hasSave={hasSave}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleLandscapeFullscreen}
          onNewCampaign={() => {
            setPreselectedKingdom(null);
            setScreen('creator');
          }}
          onContinue={handleContinue}
          onSelectKingdom={() => setShowKingdomSelect(true)}
          onOpenEncyclopedia={() => setShowEncyclopedia(true)}
          onOpenSettings={() => setShowSettings(true)}
        />
      )}

      {screen === 'creator' && (
        <CharacterCreator
          preselectedKingdomId={preselectedKingdom}
          onCancel={() => setScreen('menu')}
          onStartCampaign={handleStartNewCampaign}
        />
      )}

      {screen === 'three_scene' && world && threeContext && (
        <>
          <ThreeWorldScene
            world={world}
            context={threeContext}
            settings={settings}
            onBattleEnd={handleBattleEnd}
            onExitTown={() => {
              setThreeContext(null);
              setScreen('campaign');
            }}
            onTownAction={(action) => {
              if (threeContext.settlementId) {
                setSettlementModal({ id: threeContext.settlementId, tab: action });
              }
            }}
            onOpenInventory={() =>
              setInventoryModal({
                settlementId: threeContext.settlementId || null,
                view: 'bag',
              })
            }
          />
          {settlementModal && (
            <SettlementModal
              settlementId={settlementModal.id}
              initialTab={settlementModal.tab}
              world={world}
              onClose={() => setSettlementModal(null)}
              onUpdateWorld={(fn) => setWorld((w) => (w ? fn(w) : w))}
              onOpenInventory={(sId, view) => setInventoryModal({ settlementId: sId, view })}
              onOpenLordHall={(sId) => setLordHallModal({ settlementId: sId, lordId: null })}
              onStartTournament={handleStartTournament}
            />
          )}
        </>
      )}

      {screen === 'campaign' && world && (
        <div className="h-[100dvh] flex flex-col overflow-hidden">
          {/* Compact Landscape-Ready Top Strategic HUD Bar */}
          <header className="shrink-0 border-b border-white/10 bg-[#10141c] px-2.5 sm:px-3 py-1 sm:py-1.5 landscape-compact-bar safe-area-hud flex items-center justify-between gap-2 overflow-x-auto">
            <div className="flex items-center gap-3 text-xs tabular-nums shrink-0">
              <span className="font-display text-sm sm:text-base font-bold text-[#e2b857] whitespace-nowrap">
                {world.player.nameAr}
              </span>
              <span className="flex items-center gap-1 text-amber-300 font-bold whitespace-nowrap">
                <Coins className="w-3.5 h-3.5" />
                {world.player.gold.toLocaleString()}د
              </span>
              <span className="flex items-center gap-1 text-white font-semibold whitespace-nowrap">
                <Users className="w-3.5 h-3.5 text-[#c89b3c]" />
                {totalArmyCount(world.player.army)} ({Math.round(world.player.morale)}%)
              </span>
              <span className="flex items-center gap-1 text-emerald-300 whitespace-nowrap">
                <Utensils className="w-3.5 h-3.5" />
                {world.player.inventory.food}
              </span>
              <span className="flex items-center gap-1 text-sky-300 whitespace-nowrap">
                <Droplets className="w-3.5 h-3.5" />
                {world.player.inventory.water}
              </span>
              <span className="hidden md:flex items-center gap-1 text-[#c7c1b3] whitespace-nowrap">
                <Sun className="w-3.5 h-3.5 text-amber-400" />
                {SEASON_AR[world.season]} · {WEATHER_AR[world.weather]} ({world.temperatureC}°م) · يوم {world.day} ({world.year}م)
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => {
                  gameAudio.playClick();
                  setInventoryModal({ settlementId: null, view: 'bag' });
                }}
                title="الإنفنتوري ثلاثي الأبعاد (Bannerlord)"
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#c89b3c] hover:bg-[#d8ab4a] text-[11px] sm:text-xs font-bold text-[#111318] cursor-pointer whitespace-nowrap"
              >
                <Backpack className="w-3.5 h-3.5" />
                الإنفنتوري
              </button>
              <button
                onClick={toggleLandscapeFullscreen}
                title="ملء الشاشة أفقياً"
                className="flex items-center gap-1 px-2 py-1 rounded bg-[#1b2230] hover:bg-[#273145] text-[11px] font-semibold text-[#e2b857] cursor-pointer whitespace-nowrap"
              >
                {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{isFullscreen ? 'تصغير' : 'ملء أفقي'}</span>
              </button>
              <button
                onClick={() => {
                  gameAudio.playClick();
                  setShowEncyclopedia(true);
                }}
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#1b2230] hover:bg-[#273145] text-[11px] sm:text-xs font-semibold text-[#c7c1b3] hover:text-white cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#c89b3c]" />
                الموسوعة
              </button>
              <button
                onClick={() => {
                  gameAudio.playClick();
                  setShowGameGuide(true);
                }}
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#c89b3c]/20 hover:bg-[#c89b3c]/35 text-[11px] sm:text-xs font-bold text-[#e2b857] border border-[#c89b3c]/40 cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5" />
                دليل اللعبة
              </button>
              <button
                onClick={() => {
                  saveCampaign(world);
                  setHasSave(true);
                  gameAudio.playCoins();
                }}
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#1b2230] hover:bg-[#273145] text-[11px] sm:text-xs font-semibold text-[#e2b857] cursor-pointer whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5" />
                حفظ
              </button>
              <button
                onClick={() => {
                  saveCampaign(world);
                  setHasSave(true);
                  setScreen('menu');
                }}
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#1b2230] hover:bg-[#273145] text-[11px] sm:text-xs font-semibold text-[#ebe4d6] cursor-pointer whitespace-nowrap"
              >
                <Home className="w-3.5 h-3.5" />
                القائمة
              </button>
            </div>
          </header>

          {/* Main Active Area */}
          <main className="flex-1 overflow-y-auto bg-[#0b0d11]">
            {activeTab === 'map' ? (
              <CampaignMap
                world={world}
                onSetSpeed={(sp) => setWorld((w) => (w ? { ...w, speed: sp } : w))}
                onMoveToPoint={(x, y, sId) =>
                  setWorld((w) =>
                    w
                      ? {
                          ...w,
                          player: {
                            ...w.player,
                            targetX: x,
                            targetY: y,
                            movingToSettlementId: sId ?? null,
                          },
                        }
                      : w
                  )
                }
                onEnterTown={handleEnterTown}
                onOpenMarket={(id) => setSettlementModal({ id, tab: 'trade' })}
                onOpenRecruit={(id) => setSettlementModal({ id, tab: 'recruit' })}
                onOpenPort={(id) => setSettlementModal({ id, tab: 'port' })}
                onOpenInventory={(sId, view) => setInventoryModal({ settlementId: sId, view })}
                onOpenLordHall={(lordId, settlementId) => setLordHallModal({ lordId, settlementId })}
                onStartSiege={(id) => setSiegePrepId(id)}
                onStartNavalInvasion={(id) => handleLaunchSiegeBattle(id, true)}
                onDefendSiege={handleDefendSiege}
                onAttackParty={handleAttackParty}
                onEngageLord={handleEngageLord}
                onRaidHideout={handleRaidHideout}
                onSalvageWreck={handleSalvageWreck}
                onToggleBlockade={handleToggleBlockade}
                onExploreIsland={handleExploreIsland}
                onRestCamp={() =>
                  setWorld((w) =>
                    w
                      ? {
                          ...w,
                          hour: (w.hour + 6) % 24,
                          player: {
                            ...w.player,
                            fatigue: 100,
                            hp: Math.min(w.player.maxHp, w.player.hp + 18),
                          },
                        }
                      : w
                  )
                }
              />
            ) : (
              <CampaignPanels
                tab={activeTab}
                world={world}
                onUpdateWorld={(fn) => setWorld((w) => (w ? fn(w) : w))}
                onOpenSettlementMarket={(id) => setSettlementModal({ id, tab: 'trade' })}
                onOpenInventory={() => setInventoryModal({ settlementId: null, view: 'bag' })}
                onOpenLordHall={(lordId, settlementId) => setLordHallModal({ lordId, settlementId })}
              />
            )}
          </main>

          {/* Compact Horizontal Bottom Campaign Navigation Bar */}
          <nav className="shrink-0 border-t border-white/10 bg-[#10141c] px-2 py-1 landscape-compact-bar safe-area-hud flex items-center justify-start lg:justify-center gap-1 overflow-x-auto">
            {navTabs.map((t) => {
              const Icon = t.icon;
              const isAct = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => {
                    gameAudio.playClick();
                    setActiveTab(t.id);
                  }}
                  className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    isAct
                      ? 'bg-[#c89b3c] text-[#111318]'
                      : 'text-[#b5afa2] hover:text-white hover:bg-[#1a202c]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.labelAr}</span>
                </button>
              );
            })}
          </nav>

          {/* Settlement Modal */}
          {settlementModal && (
            <SettlementModal
              settlementId={settlementModal.id}
              initialTab={settlementModal.tab}
              world={world}
              onClose={() => setSettlementModal(null)}
              onUpdateWorld={(fn) => setWorld((w) => (w ? fn(w) : w))}
              onOpenInventory={(sId, view) => setInventoryModal({ settlementId: sId, view })}
              onOpenLordHall={(sId) => setLordHallModal({ settlementId: sId, lordId: null })}
              onStartTournament={handleStartTournament}
            />
          )}

          {/* Siege Preparation Modal */}
          {siegePrepId && world.settlements[siegePrepId] && (
            <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-3">
              <div className="w-full max-w-xl max-h-[92dvh] overflow-y-auto rounded-xl bg-[#131720] border border-rose-500/40 shadow-2xl">
                <div className="relative h-32 sm:h-40">
                  <img
                    src="/src/assets/images/siege_fortress_art_1796240697954.jpg"
                    alt="حصار القلعة"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#131720] via-black/40 to-transparent" />
                  <div className="absolute bottom-3 right-5">
                    <div className="text-xs text-rose-400 font-bold">معسكر الحصار</div>
                    <h3 className="font-display text-2xl font-bold text-white">
                      حصار {world.settlements[siegePrepId].nameAr}
                    </h3>
                  </div>
                </div>
                <div className="p-5 space-y-4">
                  <div className="grid grid-cols-3 gap-2 text-xs tabular-nums bg-[#0d1016] rounded-lg p-3 border border-white/10">
                    <div>
                      <span className="text-[#9ba1ae] block">قوة جيشك</span>
                      <span className="font-bold text-[#c89b3c]">{armyPowerScore(world.player.army)}</span>
                    </div>
                    <div>
                      <span className="text-[#9ba1ae] block">قوة الحامية</span>
                      <span className="font-bold text-rose-400">
                        {armyPowerScore(world.settlements[siegePrepId].garrison)} ({totalArmyCount(world.settlements[siegePrepId].garrison)} جندي)
                      </span>
                    </div>
                    <div>
                      <span className="text-[#9ba1ae] block">طعامك المتبقي</span>
                      <span className="font-bold text-emerald-400">{world.player.inventory.food}</span>
                    </div>
                  </div>
                  <p className="text-xs text-[#9ba1ae] leading-relaxed">
                    أثناء الحصار يستهلك جيشك الطعام يومياً لإضعاف الحامية وتجهيز السلالم، أو يمكنك قيادة الاقتحام الثلاثي الأبعاد فوراً!
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => handleLaunchSiegeBattle(siegePrepId)}
                      className="flex-1 py-2.5 px-4 rounded-lg bg-rose-700 hover:bg-rose-600 text-white font-bold text-xs cursor-pointer"
                    >
                      قيادة الهجوم والاقتحام (3D)
                    </button>
                    <button
                      onClick={() => handleStarveSiegeDay(siegePrepId)}
                      disabled={world.player.inventory.food < getPlayerDailyFoodNeed(world)}
                      className="py-2.5 px-4 rounded-lg bg-[#1d2533] hover:bg-[#2a364a] disabled:opacity-35 text-xs font-semibold text-[#e2b857] cursor-pointer"
                    >
                      إحكام الحصار يوماً (-{getPlayerDailyFoodNeed(world)} طعام)
                    </button>
                    <button
                      onClick={() => setSiegePrepId(null)}
                      className="py-2.5 px-4 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-[#9ba1ae] cursor-pointer"
                    >
                      فك الحصار
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Sea Voyage Event Modal */}
          {world.pendingSeaEvent && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
              <div className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-xl bg-[#0d1824] border border-sky-400/40 shadow-2xl p-5 space-y-4">
                <div className="flex items-center gap-2.5 text-sky-300">
                  <Ship className="w-6 h-6 shrink-0" />
                  <div>
                    <div className="text-[11px] font-semibold">حدث بحري أثناء الإبحار</div>
                    <h3 className="font-display text-2xl font-bold text-white">
                      {world.pendingSeaEvent.titleAr}
                    </h3>
                  </div>
                </div>
                <p className="text-sm text-[#d4dde8] leading-relaxed">
                  {world.pendingSeaEvent.descriptionAr}
                </p>
                <div className="space-y-2">
                  {world.pendingSeaEvent.choices.map((ch) => (
                    <button
                      key={ch.id}
                      onClick={() => {
                        gameAudio.playClick();
                        setWorld((w) => (w ? resolveSeaEvent(w, ch.id) : w));
                      }}
                      className="w-full text-right rounded-lg bg-[#142538] hover:bg-[#1b334d] border border-sky-400/25 px-4 py-3 cursor-pointer transition-colors"
                    >
                      <div className="font-bold text-sm text-white flex items-center gap-1.5">
                        <Anchor className="w-3.5 h-3.5 text-[#e2b857]" />
                        {ch.labelAr}
                      </div>
                      <div className="text-xs text-sky-200/80 mt-0.5">{ch.effectSummaryAr}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Living Council & Diplomacy Event Modal */}
          {world.pendingCouncilEvent && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
              <div className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-xl bg-[#131720] border border-[#c89b3c]/50 shadow-2xl p-5 space-y-4">
                <div className="flex items-center gap-2.5 text-[#e2b857]">
                  <Crown className="w-6 h-6 shrink-0" />
                  <div>
                    <div className="text-[11px] font-semibold">رسالة عاجلة من المجلس والممالك</div>
                    <h3 className="font-display text-2xl font-bold text-white">
                      {world.pendingCouncilEvent.titleAr}
                    </h3>
                  </div>
                </div>
                <p className="text-sm text-[#e3dccb] leading-relaxed">
                  {world.pendingCouncilEvent.descriptionAr}
                </p>
                <div className="space-y-2">
                  {world.pendingCouncilEvent.choices.map((ch) => (
                    <button
                      key={ch.id}
                      onClick={() => {
                        gameAudio.playClick();
                        setWorld((w) => (w ? resolveCouncilEvent(w, ch.id) : w));
                      }}
                      className="w-full text-right rounded-lg bg-[#1a202c] hover:bg-[#252e40] border border-[#c89b3c]/30 px-4 py-3 cursor-pointer transition-colors"
                    >
                      <div className="font-bold text-sm text-white">{ch.labelAr}</div>
                      <div className="text-xs text-[#e2b857]/85 mt-0.5">{ch.effectSummaryAr}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Player Death / Game Over Overlay */}
          {world.player.isDead && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4">
              <div className="w-full max-w-md rounded-xl bg-[#131720] border border-[#c89b3c]/40 p-6 text-center space-y-4">
                <h2 className="font-display text-3xl font-bold text-[#e2b857]">نهاية عهد {world.player.nameAr}</h2>
                <p className="text-sm text-[#9ba1ae]">
                  رحل {world.player.nameAr} بعد {world.player.daysSurvived} يوماً و{world.player.battlesWon} معركة منتصرة.
                </p>
                <button
                  onClick={() => setScreen('menu')}
                  className="w-full py-3 rounded-lg bg-[#c89b3c] text-[#111318] font-bold text-sm cursor-pointer"
                >
                  العودة إلى القائمة الرئيسية
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Global Bannerlord 3D Inventory Modal (available in campaign or inside 3D town) */}
      {world && inventoryModal && (
        <InventoryModal
          world={world}
          settlementId={inventoryModal.settlementId}
          initialView={inventoryModal.view}
          onClose={() => setInventoryModal(null)}
          onUpdateWorld={(fn) => setWorld((w) => (w ? fn(w) : w))}
        />
      )}

      {/* Global Lord Hall & Diplomacy Modal */}
      {world && lordHallModal && (
        <LordHallModal
          world={world}
          lordId={lordHallModal.lordId}
          settlementId={lordHallModal.settlementId}
          onClose={() => setLordHallModal(null)}
          onUpdateWorld={(fn) => setWorld((w) => (w ? fn(w) : w))}
          onStartTournament={handleStartTournament}
          onEnterCastleScene={(sId) => {
            setLordHallModal(null);
            handleEnterTown(sId);
          }}
        />
      )}

      {showEncyclopedia && <EncyclopediaModal world={world} onClose={() => setShowEncyclopedia(false)} />}
      {showGameGuide && <GameGuideModal onClose={() => setShowGameGuide(false)} />}
      {showSettings && (
        <SettingsModal settings={settings} onChange={setSettings} onClose={() => setShowSettings(false)} />
      )}

      {world && encounterContext && (
        <CampaignEncounterModal
          world={world}
          context={encounterContext}
          onClose={() => setEncounterContext(null)}
          onStartDeployment={handleStartDeployment}
          onSendTroops={handleSendTroops}
          onTryEscape={handleTryEscape}
          onSurrender={handleSurrender}
        />
      )}

      {world && deploymentContext && (
        <BattleDeploymentModal
          world={world}
          context={deploymentContext}
          onClose={() => setDeploymentContext(null)}
          onReadyBattle={handleReadyBattle}
        />
      )}
      {showKingdomSelect && (
        <KingdomSelectModal
          onClose={() => setShowKingdomSelect(false)}
          onSelect={(kId) => {
            setShowKingdomSelect(false);
            setPreselectedKingdom(kId);
            setScreen('creator');
          }}
        />
      )}
    </div>
  );
}
