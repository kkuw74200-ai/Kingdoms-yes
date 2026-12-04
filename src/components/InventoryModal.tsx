import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  computeCarryCapacity,
  computeInventoryWeight,
  createGearItem,
  GEAR_CATALOG,
  syncLegacyEquipmentFromGear,
  TRADE_GOODS,
} from '../data/worldData';
import { gameAudio } from '../engine/audio';
import {
  EquipmentSlotId,
  EquippedGear,
  GameWorldState,
  InventoryItem,
  ItemCategory,
  ItemRarity,
  Settlement,
  TradeGoodId,
} from '../types/game';
import {
  Archive,
  Backpack,
  Coins,
  RotateCw,
  Scale,
  Shield,
  ShoppingBag,
  Sparkles,
  Sword,
  Utensils,
  X,
} from 'lucide-react';

interface InventoryModalProps {
  world: GameWorldState;
  settlementId?: string | null;
  initialView?: 'bag' | 'market' | 'stash';
  onClose: () => void;
  onUpdateWorld: (fn: (prev: GameWorldState) => GameWorldState) => void;
}

const SLOT_LABELS: Array<{ id: EquipmentSlotId; labelAr: string }> = [
  { id: 'head', labelAr: 'الرأس (الخوذة)' },
  { id: 'body', labelAr: 'الجسم (الدرع)' },
  { id: 'hands', labelAr: 'اليدان (القفازات)' },
  { id: 'legs', labelAr: 'الساقان (الأحذية)' },
  { id: 'weapon1', labelAr: 'السلاح ١' },
  { id: 'weapon2', labelAr: 'السلاح ٢' },
  { id: 'weapon3', labelAr: 'السلاح ٣' },
  { id: 'weapon4', labelAr: 'السلاح ٤' },
  { id: 'horse', labelAr: 'الحصان' },
  { id: 'saddle', labelAr: 'السرج وغطاء الجواد' },
];

const RARITY_STYLES: Record<ItemRarity, { labelAr: string; badgeClass: string }> = {
  common: { labelAr: 'عادي', badgeClass: 'bg-slate-700/80 text-slate-200 border-slate-500/40' },
  fine: { labelAr: 'متقن', badgeClass: 'bg-emerald-900/70 text-emerald-200 border-emerald-500/40' },
  masterwork: { labelAr: 'تحفة', badgeClass: 'bg-sky-900/70 text-sky-200 border-sky-400/50' },
  legendary: { labelAr: 'أسطوري', badgeClass: 'bg-amber-900/80 text-amber-200 border-amber-400/60' },
};

const CAT_TABS: Array<{ id: 'all' | ItemCategory; labelAr: string }> = [
  { id: 'all', labelAr: 'الكل' },
  { id: 'weapon', labelAr: 'أسلحة' },
  { id: 'armor', labelAr: 'دروع وخوذ' },
  { id: 'horse', labelAr: 'خيول' },
  { id: 'saddle', labelAr: 'سروج' },
  { id: 'food', labelAr: 'طعام وموارد' },
];

function buildThreeCharacterWithHorse(
  player: GameWorldState['player'],
  gear: EquippedGear,
  showHorse: boolean
): THREE.Group {
  const root = new THREE.Group();

  // Pedestal base
  const ped = new THREE.Mesh(
    new THREE.CylinderGeometry(1.55, 1.7, 0.14, 28),
    new THREE.MeshStandardMaterial({ color: '#1b2230', metalness: 0.4, roughness: 0.7 })
  );
  ped.position.y = -0.07;
  ped.receiveShadow = true;
  root.add(ped);

  const pedRim = new THREE.Mesh(
    new THREE.TorusGeometry(1.56, 0.035, 10, 36),
    new THREE.MeshStandardMaterial({ color: '#c89b3c', metalness: 0.75, roughness: 0.3 })
  );
  pedRim.rotation.x = Math.PI / 2;
  pedRim.position.y = 0.01;
  root.add(pedRim);

  // Character Group
  const charGroup = new THREE.Group();
  charGroup.position.set(showHorse ? -0.52 : 0, 0, 0);

  const skinMat = new THREE.MeshStandardMaterial({ color: player.appearance.skinColor || '#d4a373', roughness: 0.65 });
  const hairMat = new THREE.MeshStandardMaterial({ color: player.appearance.hairColor || '#2b211b', roughness: 0.8 });

  const bodyColor = gear.body?.colorHex || player.banner.primaryColor || '#5c4028';
  const bodyTier = gear.body?.tier || 1;
  const bodyMat = new THREE.MeshStandardMaterial({
    color: bodyColor,
    metalness: bodyTier >= 2 ? 0.62 : 0.15,
    roughness: bodyTier >= 3 ? 0.3 : 0.68,
  });

  const legsMat = new THREE.MeshStandardMaterial({
    color: gear.legs?.colorHex || '#4f3722',
    metalness: (gear.legs?.tier || 1) >= 2 ? 0.55 : 0.15,
    roughness: 0.55,
  });

  const handsMat = new THREE.MeshStandardMaterial({
    color: gear.hands?.colorHex || '#614329',
    metalness: (gear.hands?.tier || 1) >= 2 ? 0.6 : 0.2,
    roughness: 0.45,
  });

  // Legs
  [-0.14, 0.14].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.82, 12), legsMat);
    leg.position.set(lx, 0.44, 0);
    leg.castShadow = true;
    charGroup.add(leg);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.28), legsMat);
    boot.position.set(lx, 0.06, 0.05);
    boot.castShadow = true;
    charGroup.add(boot);
  });

  // Torso Armor + Cape/Banner Surcoat
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.23, 0.72, 14), bodyMat);
  torso.position.y = 1.18;
  torso.castShadow = true;
  charGroup.add(torso);

  // Kingdom Sash / Belt
  const sash = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.25, 0.14, 14),
    new THREE.MeshStandardMaterial({ color: player.banner.primaryColor, roughness: 0.55 })
  );
  sash.position.y = 0.88;
  charGroup.add(sash);

  // Pauldrons if tier >= 2
  if (bodyTier >= 2) {
    [-0.31, 0.31].forEach((sx) => {
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), bodyMat);
      pauldron.position.set(sx, 1.46, 0);
      pauldron.castShadow = true;
      charGroup.add(pauldron);
    });
  }

  // Cape for tier >= 3 or noble/royal
  if (bodyTier >= 3) {
    const cape = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.88, 0.05),
      new THREE.MeshStandardMaterial({ color: player.banner.primaryColor, roughness: 0.75 })
    );
    cape.position.set(0, 1.05, -0.24);
    cape.rotation.x = 0.08;
    charGroup.add(cape);
  }

  // Arms + Hands (Gauntlets)
  [-0.32, 0.32].forEach((ax) => {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.52, 10), bodyMat);
    arm.position.set(ax, 1.24, 0.04);
    arm.rotation.z = ax < 0 ? 0.16 : -0.16;
    charGroup.add(arm);

    const gauntlet = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.072, 0.22, 10), handsMat);
    gauntlet.position.set(ax * 1.1, 0.94, 0.1);
    gauntlet.castShadow = true;
    charGroup.add(gauntlet);
  });

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 14), skinMat);
  head.position.y = 1.72;
  head.castShadow = true;
  charGroup.add(head);

  // Hair & Beard if not fully closed helmet
  const helmTier = gear.head?.tier || 0;
  if (helmTier < 3) {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.205, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
    hair.position.y = 1.74;
    charGroup.add(hair);
    if (player.appearance.beardStyle !== 'none') {
      const beard = new THREE.Mesh(
        new THREE.ConeGeometry(0.11, player.appearance.beardStyle === 'royal' ? 0.22 : 0.13, 10),
        hairMat
      );
      beard.position.set(0, 1.57, 0.13);
      beard.rotation.x = Math.PI;
      charGroup.add(beard);
    }
  }

  // Equipped Helmet
  if (gear.head) {
    const helmMat = new THREE.MeshStandardMaterial({
      color: gear.head.colorHex || '#9aa4b2',
      metalness: helmTier >= 2 ? 0.72 : 0.18,
      roughness: helmTier >= 3 ? 0.25 : 0.6,
    });
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.225, 16, 12, 0, Math.PI * 2, 0, helmTier >= 3 ? Math.PI * 0.85 : Math.PI * 0.55),
      helmMat
    );
    dome.position.y = 1.74;
    dome.castShadow = true;
    charGroup.add(dome);

    if (helmTier >= 3) {
      const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.2, 0.18, 14), helmMat);
      visor.position.set(0, 1.68, 0.02);
      charGroup.add(visor);
    }
    if (helmTier >= 4) {
      const crest = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.18, 0.34),
        new THREE.MeshStandardMaterial({ color: '#b93829', roughness: 0.65 })
      );
      crest.position.set(0, 2.02, -0.02);
      charGroup.add(crest);
    }
  }

  // Helper to attach weapon mesh
  const weaponSlots = [gear.weapon1, gear.weapon2, gear.weapon3, gear.weapon4].filter(
    (w): w is InventoryItem => Boolean(w)
  );
  const meleeOrMain = weaponSlots.find((w) => w.weaponKind !== 'shield');
  const shieldWpn = weaponSlots.find((w) => w.weaponKind === 'shield');
  const backBow = weaponSlots.find((w) => w !== meleeOrMain && (w.weaponKind === 'bow' || w.weaponKind === 'crossbow' || w.weaponKind === 'spear'));

  if (meleeOrMain) {
    const wMat = new THREE.MeshStandardMaterial({
      color: meleeOrMain.colorHex || '#cbd5e1',
      metalness: 0.78,
      roughness: 0.25,
    });
    const woodMat = new THREE.MeshStandardMaterial({ color: '#6b4226', roughness: 0.8 });
    const wGroup = new THREE.Group();
    wGroup.position.set(0.38, 0.92, 0.16);

    if (meleeOrMain.weaponKind === 'axe') {
      const haft = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.86, 8), woodMat);
      haft.position.y = 0.36;
      wGroup.add(haft);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.24), wMat);
      blade.position.set(0, 0.68, 0.11);
      wGroup.add(blade);
      wGroup.rotation.x = 0.45;
    } else if (meleeOrMain.weaponKind === 'spear') {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.75, 8), woodMat);
      shaft.position.y = 0.65;
      wGroup.add(shaft);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.24, 8), wMat);
      tip.position.y = 1.58;
      wGroup.add(tip);
      wGroup.rotation.x = 0.25;
    } else if (meleeOrMain.weaponKind === 'bow' || meleeOrMain.weaponKind === 'crossbow') {
      const bowCurve = new THREE.Mesh(
        new THREE.TorusGeometry(0.42, 0.025, 8, 18, Math.PI),
        woodMat
      );
      bowCurve.rotation.z = -Math.PI / 2;
      bowCurve.position.set(0, 0.25, 0.15);
      wGroup.add(bowCurve);
    } else {
      // Sword
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.92, 0.08), wMat);
      blade.position.y = 0.48;
      wGroup.add(blade);
      const guard = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.05, 0.26),
        new THREE.MeshStandardMaterial({ color: '#c89b3c', metalness: 0.8, roughness: 0.3 })
      );
      guard.position.y = 0.04;
      wGroup.add(guard);
      wGroup.rotation.x = 0.6;
    }
    charGroup.add(wGroup);
  }

  if (shieldWpn) {
    const shieldMat = new THREE.MeshStandardMaterial({
      color: shieldWpn.colorHex || player.banner.primaryColor,
      metalness: (shieldWpn.tier || 1) >= 2 ? 0.45 : 0.15,
      roughness: 0.45,
    });
    const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 18), shieldMat);
    shield.rotation.z = Math.PI / 2;
    shield.position.set(-0.42, 1.04, 0.16);
    shield.castShadow = true;
    charGroup.add(shield);

    const boss = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 10, 8),
      new THREE.MeshStandardMaterial({ color: '#e2b857', metalness: 0.8, roughness: 0.25 })
    );
    boss.position.set(-0.45, 1.04, 0.16);
    charGroup.add(boss);
  }

  if (backBow) {
    const backProp = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.022, 8, 16, Math.PI),
      new THREE.MeshStandardMaterial({ color: backBow.colorHex || '#713f12', roughness: 0.7 })
    );
    backProp.position.set(0, 1.32, -0.26);
    backProp.rotation.z = Math.PI / 4;
    charGroup.add(backProp);
  }

  root.add(charGroup);

  // Equipped Horse & Saddle alongside player
  if (showHorse && gear.horse) {
    const horseGroup = new THREE.Group();
    horseGroup.position.set(0.68, 0, -0.08);

    const coatMat = new THREE.MeshStandardMaterial({
      color: gear.horse.colorHex || '#785032',
      roughness: 0.72,
    });
    const horseBody = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 1.28), coatMat);
    horseBody.position.y = 0.96;
    horseBody.castShadow = true;
    horseGroup.add(horseBody);

    // 4 Horse Legs
    [
      [-0.19, -0.45],
      [0.19, -0.45],
      [-0.19, 0.45],
      [0.19, 0.45],
    ].forEach(([hx, hz]) => {
      const hLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.055, 0.75, 10), coatMat);
      hLeg.position.set(hx, 0.38, hz);
      hLeg.castShadow = true;
      horseGroup.add(hLeg);
    });

    // Neck & Head
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.56, 0.32), coatMat);
    neck.position.set(0, 1.35, 0.58);
    neck.rotation.x = 0.35;
    horseGroup.add(neck);

    const hHead = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.44), coatMat);
    hHead.position.set(0, 1.56, 0.78);
    hHead.rotation.x = 0.28;
    horseGroup.add(hHead);

    // Tail
    const tail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.07, 0.62, 8),
      new THREE.MeshStandardMaterial({ color: '#1b1714', roughness: 0.9 })
    );
    tail.position.set(0, 0.85, -0.7);
    tail.rotation.x = -0.24;
    horseGroup.add(tail);

    // Equipped Saddle & Armor Barding
    if (gear.saddle) {
      const sTier = gear.saddle.tier || 1;
      const saddleMat = new THREE.MeshStandardMaterial({
        color: gear.saddle.colorHex || '#5c3c24',
        metalness: sTier >= 3 ? 0.65 : 0.15,
        roughness: sTier >= 3 ? 0.3 : 0.7,
      });
      const saddleSeat = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.12, 0.56), saddleMat);
      saddleSeat.position.set(0, 1.26, 0);
      horseGroup.add(saddleSeat);

      if (sTier >= 2) {
        const caparison = new THREE.Mesh(
          new THREE.BoxGeometry(0.62, 0.38, 1.32),
          new THREE.MeshStandardMaterial({
            color: sTier >= 4 ? '#94a3b8' : player.banner.primaryColor,
            metalness: sTier >= 4 ? 0.75 : 0.2,
            roughness: 0.4,
          })
        );
        caparison.position.set(0, 0.98, 0.02);
        horseGroup.add(caparison);
      }
      if (sTier >= 4) {
        const chanfron = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.46), saddleMat);
        chanfron.position.set(0, 1.58, 0.79);
        chanfron.rotation.x = 0.28;
        horseGroup.add(chanfron);
      }
    }

    root.add(horseGroup);
  }

  return root;
}

const ThreeCharacterPreview: React.FC<{
  player: GameWorldState['player'];
  gear: EquippedGear;
  showHorse: boolean;
}> = ({ player, gear, showHorse }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const yawRef = useRef<number>(0.45);
  const draggingRef = useRef(false);
  const lastXRef = useRef(0);
  const modelRef = useRef<THREE.Group | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 320;
    const height = container.clientHeight || 340;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0c111a');

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 40);
    camera.position.set(0, 1.48, showHorse ? 4.35 : 3.45);
    camera.lookAt(0, 0.98, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const amb = new THREE.AmbientLight('#c7d2fe', 0.75);
    scene.add(amb);

    const keyLight = new THREE.DirectionalLight('#fff3d6', 1.65);
    keyLight.position.set(3, 5, 4);
    keyLight.castShadow = true;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#60a5fa', 0.55);
    rimLight.position.set(-4, 2.5, -3);
    scene.add(rimLight);

    const model = buildThreeCharacterWithHorse(player, gear, showHorse);
    model.rotation.y = yawRef.current;
    modelRef.current = model;
    scene.add(model);

    let rafId = 0;
    const tick = () => {
      rafId = requestAnimationFrame(tick);
      if (modelRef.current && !draggingRef.current) {
        yawRef.current += 0.0035;
        modelRef.current.rotation.y = yawRef.current;
      }
      renderer.render(scene, camera);
    };
    tick();

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 320;
      const h = container.clientHeight || 340;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(rafId);
      renderer.dispose();
    };
  }, [
    player.appearance.skinColor,
    player.appearance.hairColor,
    player.appearance.beardStyle,
    player.banner.primaryColor,
    gear.head?.defId,
    gear.body?.defId,
    gear.hands?.defId,
    gear.legs?.defId,
    gear.weapon1?.defId,
    gear.weapon2?.defId,
    gear.weapon3?.defId,
    gear.weapon4?.defId,
    gear.horse?.defId,
    gear.saddle?.defId,
    showHorse,
  ]);

  return (
    <div
      ref={mountRef}
      onPointerDown={(e) => {
        draggingRef.current = true;
        lastXRef.current = e.clientX;
      }}
      onPointerMove={(e) => {
        if (!draggingRef.current || !modelRef.current) return;
        const dx = e.clientX - lastXRef.current;
        lastXRef.current = e.clientX;
        yawRef.current += dx * 0.014;
        modelRef.current.rotation.y = yawRef.current;
      }}
      onPointerUp={() => {
        draggingRef.current = false;
      }}
      onPointerLeave={() => {
        draggingRef.current = false;
      }}
      className="w-full h-56 sm:h-72 lg:h-80 rounded-lg overflow-hidden border border-[#c89b3c]/25 cursor-grab active:cursor-grabbing touch-none"
    />
  );
};

export const InventoryModal: React.FC<InventoryModalProps> = ({
  world,
  settlementId,
  initialView = 'bag',
  onClose,
  onUpdateWorld,
}) => {
  const player = world.player;
  const settlement: Settlement | null = settlementId ? world.settlements[settlementId] || null : null;
  const [sourceView, setSourceView] = useState<'bag' | 'market' | 'stash'>(
    settlement ? initialView : 'bag'
  );
  const [catFilter, setCatFilter] = useState<'all' | ItemCategory>('all');
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [showHorse, setShowHorse] = useState(true);
  const [weaponSlotChoice, setWeaponSlotChoice] = useState<'weapon1' | 'weapon2' | 'weapon3' | 'weapon4'>('weapon1');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const equipped: EquippedGear = player.equippedGear || {
    head: null,
    body: null,
    hands: null,
    legs: null,
    weapon1: null,
    weapon2: null,
    weapon3: null,
    weapon4: null,
    horse: null,
    saddle: null,
  };

  const curWeight = useMemo(() => computeInventoryWeight(player), [player]);
  const maxCap = useMemo(() => computeCarryCapacity(player), [player]);
  const isOverloaded = curWeight > maxCap;

  const totalArmor = useMemo(() => {
    return (
      (equipped.head?.armor || 0) +
      (equipped.body?.armor || 0) +
      (equipped.hands?.armor || 0) +
      (equipped.legs?.armor || 0) +
      (equipped.weapon3?.weaponKind === 'shield' ? equipped.weapon3.armor || 0 : 0) +
      (equipped.saddle?.armor || 0)
    );
  }, [equipped]);

  const bestDamage = useMemo(() => {
    return Math.max(
      equipped.weapon1?.damage || 0,
      equipped.weapon2?.damage || 0,
      equipped.weapon3?.damage || 0,
      equipped.weapon4?.damage || 0,
      15
    );
  }, [equipped]);

  // Convert legacy trade inventory goods into displayable food/resource entries alongside bagItems
  const tradeAsItems: InventoryItem[] = useMemo(() => {
    return (Object.keys(player.inventory) as TradeGoodId[])
      .filter((g) => (player.inventory[g] || 0) > 0)
      .map((g) => ({
        id: `good_${g}`,
        defId: g,
        nameAr: TRADE_GOODS[g].nameAr,
        category: g === 'food' || g === 'water' ? 'food' : g === 'horses' ? 'horse' : 'resource',
        rarity: 'common' as ItemRarity,
        weight: TRADE_GOODS[g].weight,
        basePrice: settlement ? settlement.marketPrices[g] : TRADE_GOODS[g].basePrice,
        quantity: player.inventory[g],
        descriptionAr: `بضاعة ${TRADE_GOODS[g].category} (${player.inventory[g]} وحدة متوفرة في القافلة).`,
      }));
  }, [player.inventory, settlement]);

  const bagDisplayItems: InventoryItem[] = useMemo(() => {
    const all = [...(player.bagItems || []), ...tradeAsItems];
    if (catFilter === 'all') return all;
    if (catFilter === 'food') return all.filter((i) => i.category === 'food' || i.category === 'resource' || i.category === 'trade');
    return all.filter((i) => i.category === catFilter);
  }, [player.bagItems, tradeAsItems, catFilter]);

  const marketDisplayItems: InventoryItem[] = useMemo(() => {
    if (!settlement) return [];
    const gear = settlement.gearStock || GEAR_CATALOG.slice(0, 12).map((g) => createGearItem(g.defId, 1));
    if (catFilter === 'all') return gear;
    return gear.filter((i) => i.category === catFilter);
  }, [settlement, catFilter]);

  const stashDisplayItems: InventoryItem[] = useMemo(() => {
    if (!settlement) return [];
    const list = player.stashItems?.[settlement.id] || [];
    if (catFilter === 'all') return list;
    return list.filter((i) => i.category === catFilter);
  }, [player.stashItems, settlement, catFilter]);

  const activeList =
    sourceView === 'market' ? marketDisplayItems : sourceView === 'stash' ? stashDisplayItems : bagDisplayItems;

  const notify = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 2600);
  };

  const handleEquipFromBag = (item: InventoryItem) => {
    if (!item.slot) return;
    gameAudio.playClick();
    onUpdateWorld((prev) => {
      const targetSlot: EquipmentSlotId =
        item.category === 'weapon' ? weaponSlotChoice : item.slot!;
      const curGear: EquippedGear = {
        ...(prev.player.equippedGear || {
          head: null, body: null, hands: null, legs: null,
          weapon1: null, weapon2: null, weapon3: null, weapon4: null,
          horse: null, saddle: null,
        }),
      };
      const prevInSlot = curGear[targetSlot];
      const nextBag = (prev.player.bagItems || []).filter((b) => b.id !== item.id);
      if (prevInSlot) {
        nextBag.unshift(prevInSlot);
      }
      curGear[targetSlot] = { ...item, quantity: 1 };
      return {
        ...prev,
        player: {
          ...prev.player,
          equippedGear: curGear,
          bagItems: nextBag,
          equipment: syncLegacyEquipmentFromGear(curGear, prev.player.equipment),
        },
      };
    });
    notify(`تم تجهيز ${item.nameAr} بنجاح!`);
  };

  const handleUnequipSlot = (slotId: EquipmentSlotId) => {
    const item = equipped[slotId];
    if (!item) return;
    gameAudio.playClick();
    onUpdateWorld((prev) => {
      const curGear = { ...(prev.player.equippedGear || equipped) };
      curGear[slotId] = null;
      const nextBag = [item, ...(prev.player.bagItems || [])];
      return {
        ...prev,
        player: {
          ...prev.player,
          equippedGear: curGear,
          bagItems: nextBag,
          equipment: syncLegacyEquipmentFromGear(curGear, prev.player.equipment),
        },
      };
    });
    notify(`أُعيد ${item.nameAr} إلى الحقيبة.`);
  };

  const handleEatFoodOrDrink = (item: InventoryItem) => {
    if (!item.id.startsWith('good_')) return;
    const goodKey = item.defId as TradeGoodId;
    if ((player.inventory[goodKey] || 0) <= 0) return;
    gameAudio.playClick();
    onUpdateWorld((prev) => ({
      ...prev,
      player: {
        ...prev.player,
        hunger: goodKey === 'food' ? Math.min(100, prev.player.hunger + 22) : prev.player.hunger,
        thirst: goodKey === 'water' ? Math.min(100, prev.player.thirst + 24) : prev.player.thirst,
        hp: goodKey === 'food' ? Math.min(prev.player.maxHp, prev.player.hp + 6) : prev.player.hp,
        inventory: {
          ...prev.player.inventory,
          [goodKey]: Math.max(0, prev.player.inventory[goodKey] - 1),
        },
      },
    }));
    notify(goodKey === 'food' ? 'تناولت وجبة واستعدت نشاطك (+22 شبع).' : 'شربت الماء (+24 ارتواء).');
  };

  const handleBuyGear = (item: InventoryItem) => {
    if (!settlement) return;
    const price = Math.round(item.basePrice * Math.max(0.82, 1 - player.skills.trade * 0.02));
    if (player.gold < price) {
      notify('الذهب لا يكفي لشراء هذه القطعة!');
      return;
    }
    gameAudio.playCoins();
    onUpdateWorld((prev) => {
      const st = prev.settlements[settlement.id];
      const nextStock = (st.gearStock || []).filter((g) => g.id !== item.id);
      return {
        ...prev,
        settlements: {
          ...prev.settlements,
          [settlement.id]: { ...st, gearStock: nextStock },
        },
        player: {
          ...prev.player,
          gold: prev.player.gold - price,
          bagItems: [{ ...item }, ...(prev.player.bagItems || [])],
        },
      };
    });
    notify(`اشتريت ${item.nameAr} مقابل ${price} دينار.`);
  };

  const handleSellGear = (item: InventoryItem) => {
    if (!settlement) return;
    gameAudio.playCoins();
    if (item.id.startsWith('good_')) {
      const gKey = item.defId as TradeGoodId;
      const sellP = Math.round(settlement.marketPrices[gKey] * (1 + player.skills.trade * 0.02));
      onUpdateWorld((prev) => ({
        ...prev,
        player: {
          ...prev.player,
          gold: prev.player.gold + sellP,
          inventory: { ...prev.player.inventory, [gKey]: Math.max(0, prev.player.inventory[gKey] - 1) },
        },
      }));
      notify(`بعت وحدة ${item.nameAr} مقابل ${sellP} دينار.`);
      return;
    }
    const sellP = Math.round(item.basePrice * 0.65);
    onUpdateWorld((prev) => {
      const st = prev.settlements[settlement.id];
      return {
        ...prev,
        settlements: {
          ...prev.settlements,
          [settlement.id]: { ...st, gearStock: [item, ...(st.gearStock || [])] },
        },
        player: {
          ...prev.player,
          gold: prev.player.gold + sellP,
          bagItems: (prev.player.bagItems || []).filter((b) => b.id !== item.id),
        },
      };
    });
    notify(`بعت ${item.nameAr} مقابل ${sellP} دينار.`);
  };

  const handleDepositStash = (item: InventoryItem) => {
    if (!settlement || item.id.startsWith('good_')) return;
    gameAudio.playClick();
    onUpdateWorld((prev) => {
      const existing = prev.player.stashItems?.[settlement.id] || [];
      return {
        ...prev,
        player: {
          ...prev.player,
          bagItems: (prev.player.bagItems || []).filter((b) => b.id !== item.id),
          stashItems: {
            ...(prev.player.stashItems || {}),
            [settlement.id]: [item, ...existing],
          },
        },
      };
    });
    notify(`أودعت ${item.nameAr} في مستودع ${settlement.nameAr}.`);
  };

  const handleWithdrawStash = (item: InventoryItem) => {
    if (!settlement) return;
    gameAudio.playClick();
    onUpdateWorld((prev) => {
      const existing = (prev.player.stashItems?.[settlement.id] || []).filter((s) => s.id !== item.id);
      return {
        ...prev,
        player: {
          ...prev.player,
          bagItems: [item, ...(prev.player.bagItems || [])],
          stashItems: {
            ...(prev.player.stashItems || {}),
            [settlement.id]: existing,
          },
        },
      };
    });
    notify(`سحبت ${item.nameAr} إلى حقيبتك.`);
  };

  // Comparison helper
  const comparedSlotItem: InventoryItem | null = useMemo(() => {
    if (!selectedItem?.slot) return null;
    if (selectedItem.category === 'weapon') return equipped[weaponSlotChoice];
    return equipped[selectedItem.slot];
  }, [selectedItem, equipped, weaponSlotChoice]);

  const renderDelta = (valNew = 0, valOld = 0, higherIsBetter = true) => {
    const diff = valNew - valOld;
    if (diff === 0) return null;
    const good = higherIsBetter ? diff > 0 : diff < 0;
    return (
      <span className={`font-bold tabular-nums ${good ? 'text-emerald-400' : 'text-rose-400'}`}>
        ({diff > 0 ? `+${diff}` : diff})
      </span>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-2 sm:p-3">
      <div className="w-full max-w-6xl h-[94dvh] flex flex-col rounded-xl bg-[#10141c] border border-[#c89b3c]/45 shadow-2xl overflow-hidden">
        {/* Top Bannerlord Inventory Header */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#151b26] border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <Backpack className="w-5 h-5 text-[#e2b857]" />
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#f3ead3]">
                الإنفنتوري والمعدات {settlement ? `· ${settlement.nameAr}` : ''}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs tabular-nums">
            <span className="flex items-center gap-1 font-bold text-amber-300">
              <Coins className="w-4 h-4" />
              {player.gold.toLocaleString()} دينار
            </span>
            <span
              className={`flex items-center gap-1 font-bold px-2 py-0.5 rounded border ${
                isOverloaded
                  ? 'bg-rose-950/60 border-rose-500/40 text-rose-300'
                  : 'bg-[#0c1017] border-white/10 text-emerald-300'
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
              {curWeight} / {maxCap} كغ
            </span>
            <button
              onClick={onClose}
              aria-label="إغلاق الإنفنتوري"
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-[#c7c1b3] hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {statusMsg && (
          <div className="shrink-0 px-4 py-1.5 bg-[#c89b3c]/20 border-b border-[#c89b3c]/30 text-xs font-bold text-[#f3ead3] text-center">
            {statusMsg}
          </div>
        )}

        {/* Three-Column Bannerlord Body */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 p-3 overflow-y-auto lg:overflow-hidden">
          {/* LEFT COLUMN: Bag / Settlement Market / Stash + Comparison */}
          <div className="lg:col-span-5 flex flex-col min-h-0 rounded-xl bg-[#151a24] border border-white/10 overflow-hidden">
            <div className="shrink-0 p-2.5 border-b border-white/10 space-y-2">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setSourceView('bag')}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    sourceView === 'bag' ? 'bg-[#c89b3c] text-[#111318]' : 'bg-[#0e1219] text-[#b5afa2]'
                  }`}
                >
                  حقيبتي ({bagDisplayItems.length})
                </button>
                {settlement && (
                  <>
                    <button
                      onClick={() => setSourceView('market')}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1 cursor-pointer ${
                        sourceView === 'market' ? 'bg-[#c89b3c] text-[#111318]' : 'bg-[#0e1219] text-[#b5afa2]'
                      }`}
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      السوق ({marketDisplayItems.length})
                    </button>
                    <button
                      onClick={() => setSourceView('stash')}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1 cursor-pointer ${
                        sourceView === 'stash' ? 'bg-[#c89b3c] text-[#111318]' : 'bg-[#0e1219] text-[#b5afa2]'
                      }`}
                    >
                      <Archive className="w-3.5 h-3.5" />
                      المستودع ({stashDisplayItems.length})
                    </button>
                  </>
                )}
              </div>

              {/* Category Filters */}
              <div className="flex flex-wrap gap-1">
                {CAT_TABS.map((ct) => (
                  <button
                    key={ct.id}
                    onClick={() => setCatFilter(ct.id)}
                    className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                      catFilter === ct.id ? 'bg-[#2a3345] text-[#e2b857] border border-[#c89b3c]/40' : 'bg-[#0d1118] text-[#9ba1ae]'
                    }`}
                  >
                    {ct.labelAr}
                  </button>
                ))}
              </div>
            </div>

            {/* Items List */}
            <div className="flex-1 min-h-[210px] overflow-y-auto p-2 space-y-1.5">
              {activeList.length === 0 ? (
                <div className="text-center py-8 text-xs text-[#9ba1ae]">
                  لا توجد أغراض في هذا القسم حالياً.
                </div>
              ) : (
                activeList.map((it) => {
                  const isSel = selectedItem?.id === it.id;
                  const rar = RARITY_STYLES[it.rarity || 'common'];
                  const buyP = Math.round(it.basePrice * Math.max(0.82, 1 - player.skills.trade * 0.02));
                  return (
                    <div
                      key={it.id}
                      onClick={() => setSelectedItem(it)}
                      className={`rounded-lg p-2.5 border transition-colors cursor-pointer ${
                        isSel
                          ? 'bg-[#1c2331] border-[#c89b3c]/70'
                          : 'bg-[#0e1219] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${rar.badgeClass}`}>
                            {rar.labelAr}
                          </span>
                          <span className="font-bold text-xs text-white truncate">{it.nameAr}</span>
                          {it.quantity > 1 && (
                            <span className="text-[11px] text-[#e2b857] font-bold tabular-nums">×{it.quantity}</span>
                          )}
                        </div>
                        <span className="text-[11px] text-amber-300 font-bold tabular-nums shrink-0">
                          {sourceView === 'market' ? `${buyP}د` : `${it.basePrice}د`} · {it.weight}كغ
                        </span>
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
                        <div className="flex items-center gap-2 text-[#9ba1ae] tabular-nums">
                          {it.damage ? <span className="text-rose-300">ضرر: {it.damage}</span> : null}
                          {it.armor ? <span className="text-sky-300">حماية: {it.armor}</span> : null}
                          {it.speed ? <span className="text-emerald-300">سرعة: {it.speed}</span> : null}
                          {it.capacityBonus ? <span className="text-amber-300">حمولة: +{it.capacityBonus}</span> : null}
                        </div>

                        <div className="flex items-center gap-1">
                          {sourceView === 'bag' && it.slot && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleEquipFromBag(it);
                              }}
                              className="px-2 py-0.5 rounded bg-[#c89b3c] text-[#111318] font-bold cursor-pointer"
                            >
                              ارتداء
                            </button>
                          )}
                          {sourceView === 'bag' && (it.defId === 'food' || it.defId === 'water') && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleEatFoodOrDrink(it);
                              }}
                              className="px-2 py-0.5 rounded bg-emerald-700 text-white font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <Utensils className="w-3 h-3" />
                              استهلاك
                            </button>
                          )}
                          {sourceView === 'bag' && settlement && (
                            <>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSellGear(it);
                                }}
                                className="px-2 py-0.5 rounded bg-[#1d2534] hover:bg-[#2a364c] text-amber-300 font-semibold cursor-pointer"
                              >
                                بيع
                              </button>
                              {!it.id.startsWith('good_') && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDepositStash(it);
                                  }}
                                  className="px-2 py-0.5 rounded bg-white/5 hover:bg-white/15 text-[#c7c1b3] cursor-pointer"
                                >
                                  إيداع
                                </button>
                              )}
                            </>
                          )}
                          {sourceView === 'market' && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleBuyGear(it);
                              }}
                              disabled={player.gold < buyP}
                              className="px-2.5 py-0.5 rounded bg-[#c89b3c] disabled:opacity-35 text-[#111318] font-bold cursor-pointer"
                            >
                              شراء ({buyP}د)
                            </button>
                          )}
                          {sourceView === 'stash' && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleWithdrawStash(it);
                              }}
                              className="px-2.5 py-0.5 rounded bg-sky-700 text-white font-bold cursor-pointer"
                            >
                              سحب للحقيبة
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Selected Item + Stat Comparison Box */}
            {selectedItem && (
              <div className="shrink-0 border-t border-white/10 bg-[#0d1118] p-2.5 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#e2b857]">{selectedItem.nameAr}</span>
                  {selectedItem.category === 'weapon' && (
                    <div className="flex items-center gap-1 text-[10px]">
                      <span className="text-[#9ba1ae]">خانة التجهيز:</span>
                      {(['weapon1', 'weapon2', 'weapon3', 'weapon4'] as const).map((ws, idx) => (
                        <button
                          key={ws}
                          onClick={() => setWeaponSlotChoice(ws)}
                          className={`px-1.5 py-0.5 rounded font-bold cursor-pointer ${
                            weaponSlotChoice === ws ? 'bg-[#c89b3c] text-[#111318]' : 'bg-[#1a2230] text-[#c7c1b3]'
                          }`}
                        >
                          {idx + 1}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <p className="text-[11px] text-[#9ba1ae] leading-snug">{selectedItem.descriptionAr}</p>
                {comparedSlotItem && (
                  <div className="rounded bg-[#151c28] px-2.5 py-1.5 border border-white/10 flex flex-wrap items-center gap-3 text-[11px]">
                    <span className="text-[#9ba1ae]">مقارنة مع ({comparedSlotItem.nameAr}):</span>
                    {selectedItem.damage !== undefined || comparedSlotItem.damage !== undefined ? (
                      <span>
                        ضرر: {selectedItem.damage || 0} {renderDelta(selectedItem.damage || 0, comparedSlotItem.damage || 0, true)}
                      </span>
                    ) : null}
                    {selectedItem.armor !== undefined || comparedSlotItem.armor !== undefined ? (
                      <span>
                        حماية: {selectedItem.armor || 0} {renderDelta(selectedItem.armor || 0, comparedSlotItem.armor || 0, true)}
                      </span>
                    ) : null}
                    {selectedItem.speed !== undefined || comparedSlotItem.speed !== undefined ? (
                      <span>
                        سرعة: {selectedItem.speed || 0} {renderDelta(selectedItem.speed || 0, comparedSlotItem.speed || 0, true)}
                      </span>
                    ) : null}
                    <span>
                      وزن: {selectedItem.weight} {renderDelta(Number(selectedItem.weight.toFixed(1)), Number(comparedSlotItem.weight.toFixed(1)), false)}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* CENTER COLUMN: Live 3D Character & Horse Preview */}
          <div className="lg:col-span-4 flex flex-col justify-between rounded-xl bg-[#151a24] border border-white/10 p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold text-[#e2b857] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                معاينة ثلاثية الأبعاد
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setShowHorse((v) => !v)}
                  className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer ${
                    showHorse ? 'bg-[#c89b3c] text-[#111318]' : 'bg-[#0e1219] text-[#c7c1b3]'
                  }`}
                >
                  {showHorse ? 'إخفاء الحصان' : 'إظهار الحصان'}
                </button>
                <span className="text-[10px] text-[#9ba1ae] flex items-center gap-1">
                  <RotateCw className="w-3 h-3" />
                  اسحب للدوران
                </span>
              </div>
            </div>

            <ThreeCharacterPreview player={player} gear={equipped} showHorse={showHorse} />

            {/* Combat & Carry Summary */}
            <div className="grid grid-cols-3 gap-2 text-xs tabular-nums">
              <div className="rounded-lg bg-[#0e1219] border border-white/10 p-2 text-center">
                <div className="text-[10px] text-[#9ba1ae] flex items-center justify-center gap-1">
                  <Shield className="w-3 h-3 text-sky-400" />
                  إجمالي الحماية
                </div>
                <div className="font-bold text-sm text-sky-300 mt-0.5">{totalArmor}</div>
              </div>
              <div className="rounded-lg bg-[#0e1219] border border-white/10 p-2 text-center">
                <div className="text-[10px] text-[#9ba1ae] flex items-center justify-center gap-1">
                  <Sword className="w-3 h-3 text-rose-400" />
                  أقوى ضربة
                </div>
                <div className="font-bold text-sm text-rose-300 mt-0.5">{bestDamage}</div>
              </div>
              <div className="rounded-lg bg-[#0e1219] border border-white/10 p-2 text-center">
                <div className="text-[10px] text-[#9ba1ae]">سرعة الجواد</div>
                <div className="font-bold text-sm text-emerald-300 mt-0.5">
                  {(equipped.horse?.speed || 35) + (equipped.saddle?.speed || 0)}
                </div>
              </div>
            </div>

            <div className="space-y-1 text-[11px]">
              <div className="flex justify-between tabular-nums">
                <span className="text-[#9ba1ae]">سعة القافلة والوزن المحمول</span>
                <span className={isOverloaded ? 'text-rose-400 font-bold' : 'text-emerald-300 font-bold'}>
                  {curWeight} / {maxCap} كغ
                </span>
              </div>
              <div className="h-2 rounded-full bg-black/50 overflow-hidden">
                <div
                  className={`h-full transition-all ${isOverloaded ? 'bg-rose-500' : 'bg-[#c89b3c]'}`}
                  style={{ width: `${Math.min(100, Math.round((curWeight / Math.max(1, maxCap)) * 100))}%` }}
                />
              </div>
              {isOverloaded && (
                <div className="text-[10px] text-rose-300">
                  الحمولة تتجاوز السعة! تنخفض سرعة السفر على الخريطة — بِع البضائع أو اشترِ خيول نقل.
                </div>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN: 10 Bannerlord Equipment Slots */}
          <div className="lg:col-span-3 flex flex-col min-h-0 rounded-xl bg-[#151a24] border border-white/10 overflow-hidden">
            <div className="shrink-0 px-3 py-2.5 border-b border-white/10 text-xs font-bold text-[#e2b857]">
              خانات المعدات العشر
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
              {SLOT_LABELS.map((sl) => {
                const eqItem = equipped[sl.id];
                const rar = eqItem ? RARITY_STYLES[eqItem.rarity || 'common'] : null;
                return (
                  <div
                    key={sl.id}
                    onClick={() => eqItem && setSelectedItem(eqItem)}
                    className={`rounded-lg p-2 border transition-colors ${
                      eqItem
                        ? 'bg-[#0e131d] border-[#c89b3c]/35 hover:border-[#c89b3c]/70 cursor-pointer'
                        : 'bg-[#0b0e14] border-white/5'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] text-[#9ba1ae] font-semibold">{sl.labelAr}</span>
                      {eqItem && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleUnequipSlot(sl.id);
                          }}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-rose-950/60 hover:bg-rose-800/70 text-rose-200 cursor-pointer"
                        >
                          خلع
                        </button>
                      )}
                    </div>
                    {eqItem ? (
                      <div className="mt-1 flex items-center justify-between gap-1.5">
                        <span className="text-xs font-bold text-white truncate">{eqItem.nameAr}</span>
                        {rar && (
                          <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold border shrink-0 ${rar.badgeClass}`}>
                            {rar.labelAr}
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="mt-1 text-[11px] text-[#606775]">خانة فارغة</div>
                    )}
                    {eqItem && (
                      <div className="mt-0.5 flex gap-2 text-[10px] text-[#9ba1ae] tabular-nums">
                        {eqItem.damage ? <span>ضرر {eqItem.damage}</span> : null}
                        {eqItem.armor ? <span>حماية {eqItem.armor}</span> : null}
                        {eqItem.capacityBonus ? <span>+{eqItem.capacityBonus} سعة</span> : null}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
