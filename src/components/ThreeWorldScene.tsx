import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { emptyArmy, SHIP_DEFS, TROOP_DEFS } from '../data/worldData';
import {
  buildCastleFortress,
  buildMedievalTown,
  buildMedievalWarship,
  buildSoldierRig,
  createProceduralTextures,
  createSkyDomeMesh,
  groundHeightAt,
  SoldierRig,
} from '../engine/threeModels';
import { gameAudio } from '../engine/audio';
import {
  ActiveBattleContext,
  BattleResult,
  FormationType,
  GameSettings,
  GameWorldState,
  ShipType,
  SquadOrder,
  SquadStance,
  TroopType,
} from '../types/game';
import {
  Anchor,
  Backpack,
  Compass,
  Crosshair,
  Eye,
  Flag,
  Footprints,
  LogOut,
  Megaphone,
  MessageSquare,
  Shield,
  Ship,
  SlidersHorizontal,
  Sword,
  Users,
  Wind,
  X,
  Zap,
} from 'lucide-react';

interface ThreeWorldSceneProps {
  world: GameWorldState;
  context: ActiveBattleContext;
  settings: GameSettings;
  onBattleEnd: (result: BattleResult) => void;
  onExitTown: () => void;
  onTownAction: (action: 'trade' | 'recruit' | 'smith' | 'talk_lord' | 'companions') => void;
  onOpenInventory?: () => void;
}

interface BattleUnit {
  id: string;
  team: 'player' | 'enemy';
  troopType: TroopType;
  squadCategory: 'infantry' | 'archers' | 'cavalry' | 'reserve';
  rig: SoldierRig;
  x: number;
  z: number;
  vx: number;
  vz: number;
  hp: number;
  maxHp: number;
  attack: number;
  defense: number;
  speed: number;
  range: number;
  isMounted: boolean;
  isCommander?: boolean;
  isBlocking?: boolean;
  windupTimer: number;
  staggerTimer: number;
  blockCooldown: number;
  cooldown: number;
  swingTimer: number;
  alive: boolean;
  ratioWeight: number;
  slotIndex: number;
  shipIdx?: number;
  localX?: number;
  localZ?: number;
}

interface ArrowProj {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  team: 'player' | 'enemy';
  damage: number;
  life: number;
}

interface SparkParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
}

interface TownNpc {
  id: 'trade' | 'recruit' | 'smith' | 'talk_lord' | 'companions';
  labelAr: string;
  roleAr: string;
  x: number;
  z: number;
  rig: SoldierRig;
}

const _vec3 = new THREE.Vector3();
const _targetVec = new THREE.Vector3();
const _dummyObj = new THREE.Object3D();

const FORMATION_LABELS: Record<FormationType, string> = {
  line: 'تشكيل الخط',
  square: 'تشكيل المربع',
  circle: 'تشكيل الدائرة',
  archers: 'صف الرماة',
  cavalry: 'وتد الفرسان',
  reserve: 'الاحتياط',
};

const ORDER_LABELS: Record<SquadOrder, string> = {
  advance: 'تقدّم',
  hold: 'ثبات',
  defend: 'دفاع',
  charge: 'هجوم كاسح',
  follow: 'اتبعني',
  reform: 'إعادة التشكيل',
  reserve: 'احتياط',
  flank: 'التفاف',
  retreat: 'تراجع',
};

const STANCE_LABELS: Record<SquadStance, string> = {
  balanced: 'متوازن',
  aggressive: 'هجومي',
  defensive: 'حائط دروع',
};

export const ThreeWorldScene: React.FC<ThreeWorldSceneProps> = ({
  world,
  context,
  settings,
  onBattleEnd,
  onExitTown,
  onTownAction,
  onOpenInventory,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const initialSquad = (cat: 'infantry' | 'archers' | 'cavalry' | 'reserve') => {
    const found = world.player.squads.find((s) => s.id === `sq_${cat}`);
    return {
      formation: found?.formation || (cat === 'archers' ? 'archers' : cat === 'cavalry' ? 'cavalry' : cat === 'reserve' ? 'reserve' : 'line'),
      order: found?.order || (cat === 'archers' ? 'hold' : cat === 'cavalry' ? 'flank' : cat === 'reserve' ? 'reserve' : 'advance'),
      stance: (found?.stance || 'balanced') as SquadStance,
    };
  };

  const [hudState, setHudState] = useState({
    playerHp: world.player.hp,
    playerMaxHp: world.player.maxHp,
    playerStamina: 100,
    playerAlive: 0,
    playerTotal: 0,
    enemyAlive: 0,
    enemyTotal: 0,
    playerMorale: world.player.morale,
    enemyMorale: 90,
    gateHp: 100,
    mounted: context.mode !== 'naval_battle' && world.player.equipment.horseTier > 0,
    shieldBlocking: false,
    parryFlash: false,
    counterReady: false,
    tacticalCam: false,
    helmMode: context.mode === 'naval_battle',
    navalDocked: false,
    canBoard: false,
    playerShipHull: 200,
    playerShipMaxHull: 200,
    enemyShipHull: 200,
    enemyShipMaxHull: 200,
    windSpeed: world.windSpeed ?? 12,
    powerCd: 0,
    dodgeCd: 0,
    volleyCd: 0,
    hornCd: 0,
    frenzyTimer: 0,
    calloutAr: '',
    lastHitText: '',
    nearestEnemy: null as { hp: number; maxHp: number; dist: number; labelAr: string; windingUp?: boolean } | null,
    nearbyNpc: null as TownNpc | null,
    finished: null as BattleResult | null,
  });

  const [selectedSquad, setSelectedSquad] = useState<'all' | 'infantry' | 'archers' | 'cavalry' | 'reserve'>('all');
  const [activeFormation, setActiveFormation] = useState<FormationType>('line');
  const [activeOrder, setActiveOrder] = useState<SquadOrder>('advance');
  const [activeStance, setActiveStance] = useState<SquadStance>('balanced');
  const [tacticsOpen, setTacticsOpen] = useState(false);
  const [isDeployingPhase, setIsDeployingPhase] = useState<boolean>(false);

  const tacticalRef = useRef<{
    squadOrders: Record<
      'infantry' | 'archers' | 'cavalry' | 'reserve',
      { formation: FormationType; order: SquadOrder; stance: SquadStance }
    >;
  }>({
    squadOrders: {
      infantry: initialSquad('infantry'),
      archers: initialSquad('archers'),
      cavalry: initialSquad('cavalry'),
      reserve: initialSquad('reserve'),
    },
  });

  const inputRef = useRef({
    forward: 0,
    strafe: 0,
    joyX: 0,
    joyY: 0,
    yaw: 0,
    pitch: 0.3,
    camZoom: 1.0,
    attackQueued: false,
    powerAttackQueued: false,
    dodgeQueued: false,
    volleyQueued: false,
    rallyHornQueued: false,
    shieldHold: false,
    tacticalCam: false,
    toggleMountQueued: false,
    toggleHelmQueued: false,
    boardShipQueued: false,
    retreatQueued: false,
    interactQueued: false,
  });

  const joyKnobRef = useRef<HTMLDivElement | null>(null);
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const callbacksRef = useRef({ onBattleEnd, onExitTown, onTownAction, onOpenInventory });
  callbacksRef.current = { onBattleEnd, onExitTown, onTownAction, onOpenInventory };

  const applySquadCommand = (formation?: FormationType, order?: SquadOrder, stance?: SquadStance) => {
    gameAudio.playClick();
    const targets: Array<'infantry' | 'archers' | 'cavalry' | 'reserve'> =
      selectedSquad === 'all' ? ['infantry', 'archers', 'cavalry', 'reserve'] : [selectedSquad];
    targets.forEach((sq) => {
      if (formation) tacticalRef.current.squadOrders[sq].formation = formation;
      if (order) tacticalRef.current.squadOrders[sq].order = order;
      if (stance) tacticalRef.current.squadOrders[sq].stance = stance;
    });
    if (formation) setActiveFormation(formation);
    if (order) setActiveOrder(order);
    if (stance) setActiveStance(stance);
    if (order === 'charge') gameAudio.playWarHorn();
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl && settings.graphicsQuality === 'high',
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, settings.graphicsQuality === 'high' ? 2 : 1.5)
    );
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(58, width / height, 0.2, 420);

    const isNavalBattle = context.mode === 'naval_battle';
    const isTournament = context.mode === 'tournament';
    const isCoastalSiege = Boolean(context.mode === 'siege' && context.isNavalInvasion);
    const settlement = context.settlementId ? world.settlements[context.settlementId] : null;
    const biome = isNavalBattle
      ? 'coast'
      : settlement?.biome || (world.season === 'winter' ? 'snow' : 'temperate');
    const tod = world.timeOfDay;
    const weather = world.weather;

    let skyHex = isNavalBattle ? 0x6794ba : 0x7aa0c4;
    let sunColor = 0xfff0d4;
    let sunInt = 1.65;
    let fogDensity = 0.0052;

    if (tod === 'dawn' || tod === 'dusk') {
      skyHex = 0x9c6d58;
      sunColor = 0xffa65c;
      sunInt = 1.25;
    } else if (tod === 'night') {
      skyHex = 0x161f33;
      sunColor = 0x89a6dc;
      sunInt = 0.72;
      fogDensity = 0.008;
    }
    if (weather === 'storm' || weather === 'rain') {
      skyHex = 0x3b4552;
      sunInt *= 0.65;
      fogDensity = 0.0095;
    } else if (weather === 'fog') {
      skyHex = 0x767f88;
      fogDensity = 0.015;
    } else if (biome === 'snow' || weather === 'snow') {
      skyHex = tod === 'night' ? 0x1f2a3d : 0xb2c2d4;
    }

    scene.background = new THREE.Color(skyHex);
    scene.fog = new THREE.FogExp2(skyHex, fogDensity);

    // Atmospheric Sky Dome & Drifting 3D Clouds
    const skyDome = createSkyDomeMesh();
    skyDome.uniforms.uTopColor.value.setHex(
      tod === 'night' ? 0x070d1a : tod === 'dawn' || tod === 'dusk' ? 0x2c385c : weather === 'storm' ? 0x212936 : 0x245382
    );
    skyDome.uniforms.uHorizonColor.value.setHex(skyHex);
    scene.add(skyDome.mesh);

    const battleClouds = new THREE.Group();
    const cloudMat = new THREE.MeshStandardMaterial({
      color: tod === 'night' ? 0x28344c : tod === 'dawn' || tod === 'dusk' ? 0xdfb298 : 0xf4f7fb,
      roughness: 0.95,
      transparent: true,
      opacity: weather === 'storm' ? 0.55 : 0.4,
      depthWrite: false,
    });
    for (let c = 0; c < 12; c++) {
      const cl = new THREE.Group();
      for (let p = 0; p < 3; p++) {
        const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(4.5 + p * 1.4, 1), cloudMat);
        puff.scale.set(1.5, 0.45, 1.0);
        puff.position.set((p - 1) * 4.5, (p % 2) * 0.7, (c % 2) * 1.5);
        cl.add(puff);
      }
      cl.position.set(-140 + ((c * 43) % 280), 66 + (c % 3) * 6, -120 + ((c * 37) % 240));
      battleClouds.add(cl);
    }
    scene.add(battleClouds);

    const hemi = new THREE.HemisphereLight(skyHex, isNavalBattle ? 0x10354f : biome === 'snow' ? 0x708090 : 0x3d3324, 0.8);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(sunColor, sunInt);
    sun.position.set(48, 72, 38);
    sun.castShadow = !isSoftwareGl;
    const shadowRes = settings.graphicsQuality === 'high' ? 2048 : 1024;
    sun.shadow.mapSize.width = shadowRes;
    sun.shadow.mapSize.height = shadowRes;
    const sd = 72;
    sun.shadow.camera.left = -sd;
    sun.shadow.camera.right = sd;
    sun.shadow.camera.top = sd;
    sun.shadow.camera.bottom = -sd;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.02;
    scene.add(sun);

    const rimLight = new THREE.DirectionalLight(0x88b4e6, 0.48);
    rimLight.position.set(-40, 28, -45);
    scene.add(rimLight);

    const textures = createProceduralTextures(renderer.capabilities.getMaxAnisotropy());
    const isFlatCenter = context.mode === 'town' || context.mode === 'siege' || isNavalBattle;

    const surfaceHeightAt = (x: number, z: number): number => {
      if (isNavalBattle) return 1.62;
      if (isCoastalSiege && z >= 21) return 0.9;
      return groundHeightAt(x, z, biome, isFlatCenter);
    };

    let oceanMesh: THREE.Mesh | null = null;
    const alliedShips: THREE.Group[] = [];
    const enemyShips: THREE.Group[] = [];

    interface NavalShipState {
      mesh: THREE.Group;
      team: 'player' | 'enemy';
      shipType: ShipType;
      x: number;
      z: number;
      yaw: number;
      speed: number;
      hullHp: number;
      maxHullHp: number;
      firepower: number;
      speedMult: number;
      sunk: boolean;
      broadsideCd: number;
    }

    const navalPlayerShips: NavalShipState[] = [];
    const navalEnemyShips: NavalShipState[] = [];
    const boardingPlanksGroup = new THREE.Group();
    boardingPlanksGroup.visible = false;
    let navalDocked = false;
    let helmMode = isNavalBattle;
    let dockCenterX = 0;
    let dockCenterZ = 0;
    const windDirRad = ((world.windDirectionDeg ?? 45) * Math.PI) / 180;
    const windSpeedVal = world.windSpeed ?? 12;
    const waveIntensityVal = world.waveIntensity ?? 0.45;

    const enemyColor = context.enemyKingdomId ? world.kingdoms[context.enemyKingdomId]?.color || '#8c2d25' : '#7c3228';
    const enemySecondary = context.enemyKingdomId
      ? world.kingdoms[context.enemyKingdomId]?.secondaryColor || '#d4af37'
      : '#d6c6a5';

    if (isNavalBattle) {
      // Expansive Open Sea Ocean Plane with Bump Sheen & Animated Swells
      const oceanGeo = new THREE.PlaneGeometry(420, 420, 36, 36);
      oceanGeo.rotateX(-Math.PI / 2);
      const oceanMat = new THREE.MeshStandardMaterial({
        map: textures.water,
        bumpMap: textures.waterBump,
        bumpScale: 0.14,
        roughness: 0.2,
        metalness: 0.26,
      });
      oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
      oceanMesh.position.y = 0;
      oceanMesh.receiveShadow = true;
      scene.add(oceanMesh);

      const playerOwned = world.player.fleet?.ownedShips || [];
      const pShipClasses: Array<{ type: ShipType; hull: number; maxHull: number; speedMult: number }> =
        playerOwned.length > 0
          ? playerOwned.slice(0, 2).map((os) => ({
              type: os.type,
              hull: os.hullHp,
              maxHull: os.maxHullHp,
              speedMult: SHIP_DEFS[os.type].speedBonus + (os.speedLevel - 1) * 0.12,
            }))
          : [{ type: 'war_galley', hull: 210, maxHull: 210, speedMult: 1.2 }];

      const eShipTypesList: ShipType[] = [];
      if (context.enemyShips) {
        (Object.keys(context.enemyShips) as ShipType[]).forEach((st) => {
          const cnt = context.enemyShips?.[st] || 0;
          for (let k = 0; k < cnt && eShipTypesList.length < 2; k++) eShipTypesList.push(st);
        });
      }
      if (eShipTypesList.length === 0) eShipTypesList.push('war_galley');

      pShipClasses.forEach((sc, idx) => {
        const def = SHIP_DEFS[sc.type];
        const sx = idx === 0 ? -4 : -22;
        const sz = idx === 0 ? 28 : 34;
        const mesh = buildMedievalWarship(
          textures.wood,
          world.player.banner.primaryColor,
          world.player.banner.secondaryColor,
          sc.type === 'war_galleon' ? 1.08 : 1.0,
          sc.type,
          textures.woodBump
        );
        mesh.position.set(sx, 0, sz);
        scene.add(mesh);
        alliedShips.push(mesh);
        navalPlayerShips.push({
          mesh,
          team: 'player',
          shipType: sc.type,
          x: sx,
          z: sz,
          yaw: 0,
          speed: 0,
          hullHp: sc.hull,
          maxHullHp: sc.maxHull,
          firepower: def.firepower,
          speedMult: sc.speedMult,
          sunk: false,
          broadsideCd: 1.5,
        });
      });

      eShipTypesList.forEach((st, idx) => {
        const def = SHIP_DEFS[st];
        const sx = idx === 0 ? 4 : 22;
        const sz = idx === 0 ? -24 : -30;
        const mesh = buildMedievalWarship(
          textures.wood,
          enemyColor,
          enemySecondary,
          st === 'war_galleon' ? 1.08 : 1.0,
          st,
          textures.woodBump
        );
        mesh.position.set(sx, 0, sz);
        mesh.rotation.y = Math.PI;
        scene.add(mesh);
        enemyShips.push(mesh);
        navalEnemyShips.push({
          mesh,
          team: 'enemy',
          shipType: st,
          x: sx,
          z: sz,
          yaw: Math.PI,
          speed: 5.5,
          hullHp: def.hullHp,
          maxHullHp: def.hullHp,
          firepower: def.firepower,
          speedMult: def.speedBonus,
          sunk: false,
          broadsideCd: 2.6 + idx * 0.9,
        });
      });

      // Dynamic Grappling Boarding Planks (snapped into place when ships dock alongside)
      const plankMat = new THREE.MeshStandardMaterial({ map: textures.wood, roughness: 0.85 });
      [-3.5, 3.5].forEach((bz) => {
        const plank = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.36, 3.4), plankMat);
        plank.position.set(0, 1.44, bz);
        plank.castShadow = true;
        plank.receiveShadow = true;
        boardingPlanksGroup.add(plank);
      });
      scene.add(boardingPlanksGroup);
    } else {
      // Land / Coastal Terrain
      const terrainGeo = new THREE.PlaneGeometry(340, 340, 56, 56);
      terrainGeo.rotateX(-Math.PI / 2);
      const posAttr = terrainGeo.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        const vx = posAttr.getX(i);
        const vz = posAttr.getZ(i);
        let h = groundHeightAt(vx, vz, biome, isFlatCenter);
        if (isCoastalSiege && vz > 22) {
          h = -1.8;
        }
        posAttr.setY(i, h);
      }
      terrainGeo.computeVertexNormals();

      const groundTex =
        isCoastalSiege
          ? textures.sand
          : biome === 'snow'
          ? textures.snow
          : biome === 'desert'
          ? textures.sand
          : textures.grass;
      const terrainMat = new THREE.MeshStandardMaterial({
        map: groundTex,
        roughness: 0.92,
        metalness: 0.02,
      });
      const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
      terrainMesh.receiveShadow = true;
      scene.add(terrainMesh);

      if (isCoastalSiege) {
        // Sea & Landing Ships behind Attacker Beach (z > 20)
        const seaGeo = new THREE.PlaneGeometry(340, 160, 24, 16);
        seaGeo.rotateX(-Math.PI / 2);
        const seaMat = new THREE.MeshStandardMaterial({ map: textures.water, roughness: 0.25, metalness: 0.16 });
        const seaMesh = new THREE.Mesh(seaGeo, seaMat);
        seaMesh.position.set(0, -0.35, 98);
        seaMesh.receiveShadow = true;
        scene.add(seaMesh);
        oceanMesh = seaMesh;

        const landShip1 = buildMedievalWarship(
          textures.wood,
          world.player.banner.primaryColor,
          world.player.banner.secondaryColor,
          1.0
        );
        landShip1.position.set(-14, -0.3, 36);
        const landShip2 = buildMedievalWarship(
          textures.wood,
          world.player.banner.primaryColor,
          world.player.banner.secondaryColor,
          1.0
        );
        landShip2.position.set(14, -0.3, 36);
        scene.add(landShip1, landShip2);
        alliedShips.push(landShip1, landShip2);

        const rampMat = new THREE.MeshStandardMaterial({ map: textures.wood, roughness: 0.88 });
        [-14, 14].forEach((rx) => {
          const ramp = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.35, 16), rampMat);
          ramp.position.set(rx, 0.55, 25);
          ramp.rotation.x = 0.05;
          scene.add(ramp);
        });
      }

      // Perimeter Trees & Rocks via InstancedMesh
      const treeCount = biome === 'desert' ? 28 : isCoastalSiege ? 52 : 95;
      const trunkGeo = new THREE.CylinderGeometry(0.28, 0.42, 3.2, 6);
      trunkGeo.translate(0, 1.6, 0);
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b331d, roughness: 0.9 });
      const crownGeo = new THREE.ConeGeometry(1.9, 4.6, 7);
      crownGeo.translate(0, 4.4, 0);
      const crownMat = new THREE.MeshStandardMaterial({
        color: biome === 'snow' ? 0x2c4b3f : biome === 'desert' ? 0x627335 : 0x2d4f28,
        roughness: 0.85,
      });
      const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
      const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treeCount);
      let tIdx = 0;
      for (let i = 0; i < treeCount; i++) {
        const ang = (i / treeCount) * Math.PI * 2 + Math.random() * 0.3;
        const rad = (context.mode === 'town' ? 44 : 58) + Math.random() * 82;
        const tx = Math.cos(ang) * rad;
        let tz = Math.sin(ang) * rad;
        if (isCoastalSiege && tz > 14) tz = -Math.abs(tz);
        const ty = groundHeightAt(tx, tz, biome, isFlatCenter);
        const sc = 0.85 + Math.random() * 0.45;
        _dummyObj.position.set(tx, ty, tz);
        _dummyObj.scale.set(sc, sc, sc);
        _dummyObj.rotation.y = Math.random() * Math.PI * 2;
        _dummyObj.updateMatrix();
        trunks.setMatrixAt(tIdx, _dummyObj.matrix);
        crowns.setMatrixAt(tIdx, _dummyObj.matrix);
        crowns.setColorAt(
          tIdx,
          new THREE.Color().setHSL(0.28 + Math.random() * 0.05, 0.35, 0.22 + Math.random() * 0.1)
        );
        tIdx++;
      }
      trunks.computeBoundingSphere();
      crowns.computeBoundingSphere();
      scene.add(trunks, crowns);

      const rockGeo = new THREE.DodecahedronGeometry(6.5, 0);
      const rockMat = new THREE.MeshStandardMaterial({ color: 0x4b4e54, roughness: 0.92 });
      const rockCount = 24;
      const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
      for (let i = 0; i < rockCount; i++) {
        const ang = (i / rockCount) * Math.PI * 2;
        const rad = 128 + Math.random() * 24;
        const rx = Math.cos(ang) * rad;
        let rz = Math.sin(ang) * rad;
        if (isCoastalSiege && rz > 16) rz = -Math.abs(rz);
        _dummyObj.position.set(rx, groundHeightAt(rx, rz, biome, isFlatCenter) + 1.5, rz);
        _dummyObj.scale.set(1.2 + Math.random() * 1.4, 0.8 + Math.random() * 1.6, 1.2 + Math.random() * 1.4);
        _dummyObj.rotation.set(Math.random(), Math.random(), Math.random());
        _dummyObj.updateMatrix();
        rocks.setMatrixAt(i, _dummyObj.matrix);
      }
      rocks.computeBoundingSphere();
      scene.add(rocks);

      // Instanced Grass Tufts for Rich Battlefield Ground Detail
      if (biome !== 'desert' && biome !== 'snow' && context.mode !== 'town') {
        const tuftCount = settings.graphicsQuality === 'high' ? 420 : 220;
        const tuftGeo = new THREE.ConeGeometry(0.16, 0.55, 4);
        tuftGeo.translate(0, 0.25, 0);
        const tuftMat = new THREE.MeshStandardMaterial({ color: 0x4b6a2c, roughness: 0.9 });
        const tufts = new THREE.InstancedMesh(tuftGeo, tuftMat, tuftCount);
        for (let i = 0; i < tuftCount; i++) {
          const gx = (Math.random() - 0.5) * 115;
          let gz = (Math.random() - 0.5) * 115;
          if (isCoastalSiege && gz > 18) gz = -Math.abs(gz);
          const gy = groundHeightAt(gx, gz, biome, isFlatCenter);
          const sc = 0.7 + Math.random() * 0.8;
          _dummyObj.position.set(gx, gy, gz);
          _dummyObj.scale.set(sc, sc, sc);
          _dummyObj.rotation.y = Math.random() * Math.PI * 2;
          _dummyObj.updateMatrix();
          tufts.setMatrixAt(i, _dummyObj.matrix);
          tufts.setColorAt(
            i,
            new THREE.Color().setHSL(0.24 + Math.random() * 0.06, 0.42, 0.24 + Math.random() * 0.12)
          );
        }
        tufts.computeBoundingSphere();
        scene.add(tufts);
      }
    }

    // Weather Particle System
    let weatherPoints: THREE.Points | null = null;
    if (weather === 'rain' || weather === 'storm' || weather === 'snow') {
      const count = weather === 'snow' ? 600 : 800;
      const pGeo = new THREE.BufferGeometry();
      const positions = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 140;
        positions[i * 3 + 1] = Math.random() * 45;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 140;
      }
      pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const pMat = new THREE.PointsMaterial({
        color: weather === 'snow' ? 0xf0f6ff : 0x9ab8d4,
        size: weather === 'snow' ? 0.45 : 0.25,
        transparent: true,
        opacity: 0.72,
      });
      weatherPoints = new THREE.Points(pGeo, pMat);
      scene.add(weatherPoints);
    }

    // Castle (Siege) or Town Plaza (Town)
    let gateMesh: THREE.Mesh | null = null;
    let gateHp = 100;
    const enableWarmLights = tod === 'night' || tod === 'dusk' || tod === 'dawn';

    if (context.mode === 'siege') {
      const castle = buildCastleFortress(
        textures.stone,
        textures.wood,
        enemyColor,
        textures.stoneBump,
        textures.woodBump,
        enableWarmLights
      );
      castle.group.position.set(0, 0, -28);
      scene.add(castle.group);
      gateMesh = castle.gateDoor;
    } else if (context.mode === 'town' || isTournament) {
      const townBanner = settlement ? world.kingdoms[settlement.kingdomId]?.color || '#c89b3c' : '#c89b3c';
      const townGroup = buildMedievalTown(
        textures.stone,
        textures.wood,
        textures.cobble,
        townBanner,
        textures.stoneBump,
        textures.woodBump,
        textures.cobbleBump,
        enableWarmLights
      );
      scene.add(townGroup);
      if (isTournament) {
        const ringMat = new THREE.MeshStandardMaterial({ map: textures.wood, color: 0x8a5e34, roughness: 0.85 });
        const goldBannerMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.45, metalness: 0.35 });
        for (let a = 0; a < 18; a++) {
          const ang = (a / 18) * Math.PI * 2;
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.55, 0.42), ringMat);
          post.position.set(Math.cos(ang) * 18.5, 0.78, Math.sin(ang) * 18.5);
          post.castShadow = true;
          scene.add(post);
          if (a % 3 === 0) {
            const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.2, 6), ringMat);
            pole.position.set(Math.cos(ang) * 19.6, 2.1, Math.sin(ang) * 19.6);
            const flag = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.1, 0.75), goldBannerMat);
            flag.position.set(Math.cos(ang) * 19.6, 3.6, Math.sin(ang) * 19.6);
            scene.add(pole, flag);
          }
        }
      }
    }

    // Build Player Hero Rig (dismounted on naval boarding battles and tournament arena, visibly reflects equippedGear)
    const eqGear = world.player.equippedGear;
    let playerMounted = !isNavalBattle && !isTournament && (Boolean(eqGear?.horse) || world.player.equipment.horseTier > 0);
    const heroPrimaryColor = eqGear?.body?.colorHex || world.player.banner.primaryColor;
    const heroSecondaryColor = eqGear?.head?.colorHex || world.player.banner.secondaryColor;
    let playerRig = buildSoldierRig(
      'player',
      heroPrimaryColor,
      heroSecondaryColor,
      playerMounted,
      true,
      textures.contactShadow,
      true
    );
    const isDefSiege = Boolean(context.mode === 'siege' && context.isDefensiveSiege);
    const startZ =
      isTournament
        ? 11
        : context.mode === 'town'
        ? 20
        : isNavalBattle
        ? (navalPlayerShips[0]?.z ?? 28) + 6.5
        : isDefSiege
        ? -14
        : isCoastalSiege
        ? 28
        : context.mode === 'siege'
        ? 38
        : 34;
    const startX = isNavalBattle ? (navalPlayerShips[0]?.x ?? -4) : 0;
    let playerYaw = Math.PI;
    let playerLocalX = 0;
    let playerLocalZ = 6.5;
    playerRig.root.position.set(startX, surfaceHeightAt(startX, startZ), startZ);
    playerRig.root.rotation.y = playerYaw;
    scene.add(playerRig.root);

    // Sword Slash Visual Arc
    const slashGeo = new THREE.RingGeometry(1.3, 3.3, 20, 1, -Math.PI * 0.42, Math.PI * 0.84);
    slashGeo.rotateX(-Math.PI / 2);
    const slashMat = new THREE.MeshBasicMaterial({
      color: 0xf6d57a,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const slashMesh = new THREE.Mesh(slashGeo, slashMat);
    slashMesh.visible = false;
    scene.add(slashMesh);

    // Pre-allocated Hit Spark Particle Pool (zero GC in frame loop)
    const sparkPool: SparkParticle[] = [];
    const sparkGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    for (let s = 0; s < 24; s++) {
      const m = new THREE.Mesh(
        sparkGeo,
        new THREE.MeshBasicMaterial({ color: 0xffc857, transparent: true, opacity: 0.9 })
      );
      m.visible = false;
      scene.add(m);
      sparkPool.push({ mesh: m, vx: 0, vy: 0, vz: 0, life: 0 });
    }
    const spawnSparks = (sx: number, sy: number, sz: number, colorHex: number, count = 5) => {
      let spawned = 0;
      for (let i = 0; i < sparkPool.length && spawned < count; i++) {
        const sp = sparkPool[i];
        if (sp.life <= 0) {
          sp.life = 0.34 + Math.random() * 0.14;
          sp.mesh.position.set(sx, sy, sz);
          sp.mesh.visible = true;
          (sp.mesh.material as THREE.MeshBasicMaterial).color.setHex(colorHex);
          const ang = Math.random() * Math.PI * 2;
          const spd = 2.6 + Math.random() * 4.2;
          sp.vx = Math.cos(ang) * spd;
          sp.vy = 2.4 + Math.random() * 3.5;
          sp.vz = Math.sin(ang) * spd;
          spawned++;
        }
      }
    };

    const combatDifficulty = settings.combatDifficulty || 'hard';
    const diffProfile =
      combatDifficulty === 'realistic'
        ? { enemyHpMult: 1.42, enemyDmgMult: 1.08, enemyCdMult: 0.72, playerDmgMult: 0.85 }
        : combatDifficulty === 'hard'
        ? { enemyHpMult: 1.22, enemyDmgMult: 0.85, enemyCdMult: 0.82, playerDmgMult: 0.92 }
        : { enemyHpMult: 1.0, enemyDmgMult: 0.55, enemyCdMult: 1.0, playerDmgMult: 1.0 };

    let playerHp = world.player.hp;
    const playerMaxHp = world.player.maxHp;
    let playerStamina = 100;
    let playerAttackTimer = 0;
    let slashTimer = 0;
    let playerAttackCooldown = 0;
    let powerAttackCooldown = 0;
    let dodgeCooldown = 0;
    let dodgeTimer = 0;
    let dodgeDirX = 0;
    let dodgeDirZ = 0;
    let wasBlockingPrev = false;
    let parryWindowTimer = 0;
    let parryFlashTimer = 0;
    let counterReadyTimer = 0;
    let playerStaggerTimer = 0;
    let volleyCooldown = 0;
    let hornCooldown = 0;
    let frenzyTimer = 0;
    let calloutText = isNavalBattle ? 'أمسك بالدفة واقترب من سفينة العدو للاقتحام!' : '';
    let calloutTimer = isNavalBattle ? 3.5 : 0;
    let lastHitText = '';
    let lastHitTimer = 0;

    const triggerCallout = (txt: string) => {
      calloutText = txt;
      calloutTimer = 2.6;
    };

    const triggerHitBanner = (txt: string) => {
      lastHitText = txt;
      lastHitTimer = 1.25;
    };

    // Town NPCs or Battle Units
    const townNpcs: TownNpc[] = [];
    const units: BattleUnit[] = [];
    const arrows: ArrowProj[] = [];
    const arrowGeo = new THREE.CylinderGeometry(0.03, 0.03, 1.1, 5);
    arrowGeo.rotateX(Math.PI / 2);
    const arrowMat = new THREE.MeshStandardMaterial({ color: 0xe6d29c, roughness: 0.6 });
    const boltGeo = new THREE.CylinderGeometry(0.09, 0.09, 1.9, 6);
    boltGeo.rotateX(Math.PI / 2);
    const boltMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0x9a3412, roughness: 0.4 });

    const playerCountsOrig = { ...world.player.army };
    const enemyCountsOrig = { ...context.enemyArmy };
    let totalRealPlayer = 0;
    let totalRealEnemy = 0;

    if (context.mode === 'town') {
      const npcSpecs: Array<Omit<TownNpc, 'rig'>> = [
        { id: 'trade', labelAr: 'تاجر السوق', roleAr: 'بيع وشراء البضائع', x: -8.5, z: 2 },
        { id: 'recruit', labelAr: 'ضابط الحامية', roleAr: 'تجنيد الجنود وترقيتهم', x: 8.5, z: 2 },
        { id: 'companions', labelAr: 'الحانة والمرافقون', roleAr: 'توظيف الأطباء والقادة والجواسيس', x: 11.5, z: -7.5 },
        { id: 'smith', labelAr: 'الحداد والاصطبل', roleAr: 'ترقية السلاح والدرع والخيول', x: -13, z: -9 },
        { id: 'talk_lord', labelAr: 'حاكم المدينة وقاعة اللورد', roleAr: 'المهام والدبلوماسية والمجلس', x: 0, z: -16 },
      ];
      npcSpecs.forEach((n) => {
        const rig = buildSoldierRig(
          n.id === 'talk_lord' ? 'royal_guard' : n.id === 'recruit' ? 'heavy_infantry' : 'infantry',
          enemyColor,
          enemySecondary,
          false,
          false,
          textures.contactShadow
        );
        rig.root.position.set(n.x, surfaceHeightAt(n.x, n.z), n.z);
        rig.root.lookAt(0, 0, 12);
        scene.add(rig.root);
        townNpcs.push({ ...n, rig });
      });

      // Castle Guards Flanking Keep & Plaza Gate
      const guardCoords: Array<[number, number]> = [
        [-3.4, -15.5],
        [3.4, -15.5],
        [-5.2, 13.5],
        [5.2, 13.5],
      ];
      guardCoords.forEach(([gx, gz], gIdx) => {
        const gRig = buildSoldierRig(
          gIdx < 2 ? 'royal_guard' : 'heavy_infantry',
          enemyColor,
          enemySecondary,
          false,
          false,
          textures.contactShadow,
          gIdx < 2
        );
        gRig.root.position.set(gx, surfaceHeightAt(gx, gz), gz);
        gRig.root.lookAt(0, 0, 18);
        scene.add(gRig.root);
      });
    } else if (isTournament) {
      totalRealPlayer = 1;
      totalRealEnemy = 3;
      const arenaFoes: Array<{ x: number; z: number; t: TroopType }> = [
        { x: -6, z: -9, t: 'heavy_infantry' },
        { x: 0, z: -12, t: 'royal_guard' },
        { x: 6, z: -9, t: 'heavy_infantry' },
      ];
      arenaFoes.forEach((foe, idx) => {
        const rig = buildSoldierRig(
          foe.t,
          enemyColor,
          enemySecondary,
          false,
          false,
          textures.contactShadow,
          idx === 1
        );
        rig.root.position.set(foe.x, surfaceHeightAt(foe.x, foe.z), foe.z);
        scene.add(rig.root);
        units.push({
          id: `tourn_enemy_${idx}`,
          team: 'enemy',
          troopType: foe.t,
          squadCategory: 'infantry',
          rig,
          x: foe.x,
          z: foe.z,
          vx: 0,
          vz: 0,
          hp: (idx === 1 ? 190 : 140) * diffProfile.enemyHpMult,
          maxHp: (idx === 1 ? 190 : 140) * diffProfile.enemyHpMult,
          attack: 22 * diffProfile.enemyDmgMult,
          defense: 14,
          speed: 5.0,
          range: 0,
          isMounted: false,
          isCommander: idx === 1,
          isBlocking: false,
          windupTimer: 0,
          staggerTimer: 0,
          blockCooldown: 0,
          cooldown: 0.4 * idx,
          swingTimer: 0,
          alive: true,
          ratioWeight: 1,
          slotIndex: idx,
        });
      });
      triggerCallout('أهلاً بك في بطولة الفرسان الملكية! اهزم الفرسان الثلاثة دون خسارة جنودك!');
    } else {
      const spawnArmy = (
        armyMap: Record<TroopType, number>,
        team: 'player' | 'enemy',
        colorHex: string,
        secHex: string
      ) => {
        const types = Object.keys(armyMap) as TroopType[];
        const total = types.reduce((acc, t) => acc + (armyMap[t] || 0), 0);
        const cap = isNavalBattle ? 26 : 36;
        const ratio = total > cap ? total / cap : 1;

        if (team === 'player') totalRealPlayer = total;
        else totalRealEnemy = total;

        let idx = 0;
        let spawnedCommander = false;
        const shouldSpawnCommander =
          team === 'enemy' &&
          Boolean(context.lordId || context.leaderNameAr || context.mode === 'siege' || context.hideoutId);

        types.forEach((t) => {
          const realCount = armyMap[t] || 0;
          if (realCount <= 0) return;
          const renderCount = Math.max(1, Math.round(realCount / ratio));
          const weightPerUnit = realCount / renderCount;
          const def = TROOP_DEFS[t];
          const unitMounted = isNavalBattle ? false : def.isMounted;

          const sqCat: BattleUnit['squadCategory'] =
            t === 'archers' || t === 'crossbowmen'
              ? 'archers'
              : t === 'cavalry' || t === 'heavy_cavalry'
              ? 'cavalry'
              : t === 'royal_guard'
              ? 'reserve'
              : 'infantry';

          for (let i = 0; i < renderCount; i++) {
            const isEnemyCommander =
              shouldSpawnCommander &&
              !spawnedCommander &&
              (t === 'royal_guard' || t === 'heavy_cavalry' || t === 'heavy_infantry' || idx === 0);
            if (isEnemyCommander) spawnedCommander = true;

            const rig = buildSoldierRig(
              t,
              colorHex,
              secHex,
              unitMounted,
              false,
              textures.contactShadow,
              isEnemyCommander
            );
            let sx = 0;
            let sz = 0;
            let shipIdx = 0;
            let lx = 0;
            let lz = 0;

            if (isNavalBattle) {
              const shipList = team === 'player' ? navalPlayerShips : navalEnemyShips;
              shipIdx = shipList.length > 1 && idx % 3 === 2 ? 1 : 0;
              const hostShip = shipList[shipIdx] || shipList[0];
              const deckCol = (idx % 3) - 1;
              const deckRow = Math.floor(idx / 3) % 5;
              lx = deckCol * 2.2;
              lz = -5.5 + deckRow * 2.4;
              const cY = Math.cos(hostShip.yaw);
              const sY = Math.sin(hostShip.yaw);
              sx = hostShip.x + lx * cY + lz * sY;
              sz = hostShip.z - lx * sY + lz * cY;
            } else {
              const row = Math.floor(idx / 10);
              const col = (idx % 10) - 4.5;
              sx = col * 3.4 + (team === 'player' ? 0 : 0.4);
              if (isDefSiege) {
                sz = team === 'player' ? -6 - row * 4.2 : 24 + row * 3.8;
              } else if (isCoastalSiege) {
                sz = team === 'player' ? (idx % 2 === 0 ? -14 : 14) * 0.1 + 19 + row * 2.8 : -2 - row * 4.5;
                if (team === 'player') sx = (idx % 2 === 0 ? -14 : 14) + ((idx % 4) - 1.5) * 2.2;
              } else {
                sz = team === 'player' ? 26 + row * 3.6 : context.mode === 'siege' ? -2 - row * 4.5 : -24 - row * 3.6;
              }
            }

            const onWall =
              context.mode === 'siege' &&
              ((team === 'enemy' && !isDefSiege) || (team === 'player' && isDefSiege)) &&
              (t === 'archers' || t === 'crossbowmen');
            if (onWall) {
              sz = -4.5;
            }
            const sy = onWall ? 8.5 : surfaceHeightAt(sx, sz);

            rig.root.position.set(sx, sy, sz);
            rig.root.rotation.y = team === 'player' ? Math.PI : 0;
            scene.add(rig.root);

            const unitHp =
              def.hp *
              (team === 'enemy' ? diffProfile.enemyHpMult : 1) *
              (isEnemyCommander ? 2.25 : 1);
            const unitAtk =
              def.attack *
              (team === 'enemy' ? diffProfile.enemyDmgMult : 1) *
              (isEnemyCommander ? 1.45 : 1);

            units.push({
              id: `${team}_${t}_${idx}`,
              team,
              troopType: t,
              squadCategory: sqCat,
              rig,
              x: sx,
              z: sz,
              vx: 0,
              vz: 0,
              hp: unitHp,
              maxHp: unitHp,
              attack: unitAtk,
              defense: def.defense + (isEnemyCommander ? 8 : 0),
              speed: unitMounted ? def.speed : Math.min(7.4, def.speed),
              range: def.range,
              isMounted: unitMounted,
              isCommander: isEnemyCommander,
              isBlocking: false,
              windupTimer: 0,
              staggerTimer: 0,
              blockCooldown: 0,
              cooldown: Math.random() * 0.5,
              swingTimer: 0,
              alive: true,
              ratioWeight: weightPerUnit,
              slotIndex: idx,
              shipIdx,
              localX: lx,
              localZ: lz,
            });
            idx++;
          }
        });
      };

      spawnArmy(playerCountsOrig, 'player', world.player.banner.primaryColor, world.player.banner.secondaryColor);
      spawnArmy(enemyCountsOrig, 'enemy', enemyColor, enemySecondary);

      // Spawn hired Bodyguard & Commander companions beside Player Hero!
      const hiredEliteComps = (world.companions || []).filter(
        (c) => c.isHired && (c.role === 'bodyguard' || c.role === 'commander')
      );
      hiredEliteComps.forEach((comp, cIdx) => {
        const cRig = buildSoldierRig(
          'royal_guard',
          world.player.banner.primaryColor,
          world.player.banner.secondaryColor,
          !isNavalBattle && comp.role === 'commander',
          false,
          textures.contactShadow,
          true
        );
        const cx = startX + (cIdx % 2 === 0 ? -3.2 : 3.2);
        const cz = startZ - 2.5 - Math.floor(cIdx / 2) * 2.5;
        cRig.root.position.set(cx, surfaceHeightAt(cx, cz), cz);
        cRig.root.rotation.y = Math.PI;
        scene.add(cRig.root);
        units.push({
          id: `comp_ally_${comp.id}`,
          team: 'player',
          troopType: 'royal_guard',
          squadCategory: 'reserve',
          rig: cRig,
          x: cx,
          z: cz,
          vx: 0,
          vz: 0,
          hp: 260 + comp.combatPower * 2,
          maxHp: 260 + comp.combatPower * 2,
          attack: 34 + comp.skillLevel * 3,
          defense: 26,
          speed: 6.4,
          range: 0,
          isMounted: !isNavalBattle && comp.role === 'commander',
          isCommander: true,
          isBlocking: false,
          windupTimer: 0,
          staggerTimer: 0,
          blockCooldown: 0,
          cooldown: 0.2,
          swingTimer: 0,
          alive: true,
          ratioWeight: 0,
          slotIndex: 90 + cIdx,
        });
      });
    }

    // Keyboard & Pointer Controls
    const keys: Record<string, boolean> = {};
    const onKeyDown = (e: KeyboardEvent) => {
      keys[e.code] = true;
      if (e.code === 'Space') {
        e.preventDefault();
        inputRef.current.attackQueued = true;
      }
      if (e.code === 'KeyC') inputRef.current.powerAttackQueued = true;
      if (e.code === 'KeyX' || e.code === 'AltLeft') {
        e.preventDefault();
        inputRef.current.dodgeQueued = true;
      }
      if (e.code === 'KeyV') inputRef.current.volleyQueued = true;
      if (e.code === 'KeyB') inputRef.current.rallyHornQueued = true;
      if (e.code === 'KeyT') inputRef.current.tacticalCam = !inputRef.current.tacticalCam;
      if (e.code === 'KeyH') inputRef.current.toggleHelmQueued = true;
      if (e.code === 'KeyG') inputRef.current.boardShipQueued = true;
      if (e.code === 'Tab') {
        e.preventDefault();
        setTacticsOpen((v) => !v);
      }
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') inputRef.current.shieldHold = true;
      if (e.code === 'KeyR') inputRef.current.toggleMountQueued = true;
      if (e.code === 'KeyF') inputRef.current.interactQueued = true;
      if (e.code === 'KeyI' && context.mode === 'town') callbacksRef.current.onOpenInventory?.();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') inputRef.current.shieldHold = false;
    };

    let activeLookPointerId: number | null = null;
    let lastMouseX = 0;
    let lastMouseY = 0;
    const canvas = renderer.domElement;

    const onPointerDown = (e: PointerEvent) => {
      if (activeLookPointerId !== null) return;
      activeLookPointerId = e.pointerId;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (activeLookPointerId !== e.pointerId) return;
      const dx = e.clientX - lastMouseX;
      const dy = e.clientY - lastMouseY;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
      const sens = 0.0048 * settings.cameraSensitivity;
      inputRef.current.yaw -= dx * sens;
      inputRef.current.pitch = THREE.MathUtils.clamp(inputRef.current.pitch + dy * sens, 0.14, 0.88);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (activeLookPointerId === e.pointerId) {
        activeLookPointerId = null;
      }
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      inputRef.current.camZoom = THREE.MathUtils.clamp(
        inputRef.current.camZoom + (e.deltaY > 0 ? 0.08 : -0.08),
        0.68,
        1.65
      );
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    const onCanvasClick = () => {
      if (context.mode !== 'town') {
        inputRef.current.attackQueued = true;
      }
    };
    canvas.addEventListener('click', onCanvasClick);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let playerMorale = world.player.morale;
    let enemyMorale = 90;
    let battleEnded = false;
    let hudSyncAccum = 0;

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const computeFormationTarget = (u: BattleUnit): { tx: number; tz: number } => {
      const cmd = tacticalRef.current.squadOrders[u.squadCategory];
      const idx = u.slotIndex;
      if (isNavalBattle) {
        if (!navalDocked) {
          return { tx: u.x, tz: u.z };
        }
        return {
          tx: cmd.order === 'advance' || cmd.order === 'charge' ? dockCenterX + 4.5 : dockCenterX - 6.4,
          tz: dockCenterZ + ((idx % 5) - 2) * 2.1,
        };
      }

      let fx = (idx % 9 - 4) * 3.1;
      let fz = 12 + Math.floor(idx / 9) * 3.4;

      if (cmd.formation === 'square') {
        const side = 5;
        fx = (idx % side - 2) * 2.5;
        fz = 10 + Math.floor(idx / side) * 2.5;
      } else if (cmd.formation === 'circle') {
        const ang = (idx / 16) * Math.PI * 2;
        const r = 7 + Math.floor(idx / 16) * 3;
        fx = Math.cos(ang) * r;
        fz = 12 + Math.sin(ang) * r;
      } else if (cmd.formation === 'archers') {
        fx = (idx % 12 - 5.5) * 3.2;
        fz = 22 + Math.floor(idx / 12) * 2.8;
      } else if (cmd.formation === 'cavalry') {
        const row = Math.floor(idx / 4);
        fx = 22 + (idx % 4 - 1.5) * 2.8;
        fz = 14 + row * 3.6;
      } else if (cmd.formation === 'reserve') {
        fx = (idx % 6 - 2.5) * 3.0;
        fz = 32 + Math.floor(idx / 6) * 3.2;
      }

      if (cmd.order === 'advance') fz -= 12;
      if (cmd.order === 'retreat') fz += 30;
      if (cmd.order === 'reserve') fz += 22;
      if (cmd.order === 'defend') fz += 4;
      if (cmd.order === 'flank') fx += fx >= 0 ? 12 : -12;
      if (cmd.order === 'follow') {
        fx = playerRig.root.position.x + ((idx % 5) - 2) * 2.4;
        fz = playerRig.root.position.z + 3.2 + Math.floor(idx / 5) * 2.4;
      }

      return { tx: fx, tz: fz };
    };

    const finishBattle = (victory: boolean) => {
      if (battleEnded) return;
      battleEnded = true;

      const pDeadMap = emptyArmy();
      const pWoundMap = emptyArmy();
      let enemyDeadReal = 0;

      const medSaveChance = 0.25 + world.player.skills.medicine * 0.04;
      units.forEach((u) => {
        if (!u.alive) {
          if (u.team === 'player') {
            const count = Math.max(1, Math.round(u.ratioWeight));
            if (Math.random() < medSaveChance) {
              pWoundMap[u.troopType] += count;
            } else {
              pDeadMap[u.troopType] += count;
            }
          } else {
            enemyDeadReal += Math.max(1, Math.round(u.ratioWeight));
          }
        }
      });

      const capturedShips: ShipType[] =
        victory && isNavalBattle
          ? navalEnemyShips.filter((es) => !es.sunk).map((es) => es.shipType)
          : [];
      const anySunk = navalEnemyShips.some((es) => es.sunk);

      const res: BattleResult = {
        victory,
        playerCasualties: pDeadMap,
        playerWounded: pWoundMap,
        enemyCasualties: enemyDeadReal,
        lootGold: victory ? Math.max(isNavalBattle ? 280 : 180, enemyDeadReal * (isNavalBattle ? 34 : 24)) : 0,
        lootFood: victory ? Math.max(8, Math.round(enemyDeadReal * 0.7)) : 0,
        prisonersCaptured: victory ? Math.max(1, Math.floor(enemyDeadReal * 0.28)) : 0,
        renownGained: victory
          ? Math.max(12, Math.round(enemyDeadReal * 1.1) + (context.mode === 'siege' ? 35 : isNavalBattle ? 26 : 0))
          : 2,
        playerHpRemaining: playerHp,
        capturedSettlementId: victory && context.mode === 'siege' ? context.settlementId || undefined : undefined,
        capturedShips: capturedShips.length > 0 ? capturedShips : undefined,
        hideoutClearedId: victory && context.hideoutId ? context.hideoutId : undefined,
        bountyEarned: victory && context.bountyGold ? context.bountyGold : undefined,
        spawnedShipwreck: anySunk,
      };

      setHudState((prev) => ({ ...prev, finished: res }));
    };

    const dockShipsNow = () => {
      if (navalDocked) return;
      navalDocked = true;
      helmMode = false;
      const p0 = navalPlayerShips[0];
      const e0 = navalEnemyShips[0];
      dockCenterX = p0 && e0 ? (p0.x + e0.x) * 0.5 : 0;
      dockCenterZ = p0 && e0 ? (p0.z + e0.z) * 0.5 : 0;

      if (p0) {
        p0.x = dockCenterX - 6.4;
        p0.z = dockCenterZ;
        p0.yaw = 0;
        p0.speed = 0;
        p0.mesh.position.set(p0.x, 0, p0.z);
        p0.mesh.rotation.y = 0;
      }
      if (e0) {
        e0.x = dockCenterX + 6.4;
        e0.z = dockCenterZ;
        e0.yaw = 0;
        e0.speed = 0;
        e0.mesh.position.set(e0.x, 0, e0.z);
        e0.mesh.rotation.y = 0;
      }
      if (navalPlayerShips[1]) {
        navalPlayerShips[1].x = dockCenterX - 18.5;
        navalPlayerShips[1].z = dockCenterZ + 2;
        navalPlayerShips[1].yaw = 0;
        navalPlayerShips[1].mesh.position.set(dockCenterX - 18.5, 0, dockCenterZ + 2);
        navalPlayerShips[1].mesh.rotation.y = 0;
      }
      if (navalEnemyShips[1]) {
        navalEnemyShips[1].x = dockCenterX + 18.5;
        navalEnemyShips[1].z = dockCenterZ + 2;
        navalEnemyShips[1].yaw = 0;
        navalEnemyShips[1].mesh.position.set(dockCenterX + 18.5, 0, dockCenterZ + 2);
        navalEnemyShips[1].mesh.rotation.y = 0;
      }

      boardingPlanksGroup.position.set(dockCenterX, 0, dockCenterZ);
      boardingPlanksGroup.visible = true;

      // Sync world positions of hero & all units onto docked decks
      playerRig.root.position.set(dockCenterX - 6.4 + playerLocalX * 0.6, 1.62, dockCenterZ + playerLocalZ * 0.6);
      units.forEach((u) => {
        const host = u.team === 'player' ? navalPlayerShips[0] : navalEnemyShips[0];
        if (host) {
          u.x = host.x + (u.localX ?? 0);
          u.z = host.z + (u.localZ ?? 0);
          u.rig.root.position.set(u.x, 1.62, u.z);
        }
      });

      gameAudio.playWarHorn();
      triggerCallout('تم ربط الكلاليب وإنزال جسور الصعود — اقتحموا سفينة العدو!');
    };

    const fireNavalBroadside = (fromShip: NavalShipState, toShip: NavalShipState, count: number) => {
      gameAudio.playBowShot();
      const team = fromShip.team;
      for (let i = 0; i < count; i++) {
        const bolt = new THREE.Mesh(boltGeo, boltMat);
        const sx = fromShip.x + (Math.random() - 0.5) * 4;
        const sy = 2.6 + Math.random() * 1.2;
        const sz = fromShip.z + (Math.random() - 0.5) * 7;
        bolt.position.set(sx, sy, sz);
        const tx = toShip.x + (Math.random() - 0.5) * 5;
        const tz = toShip.z + (Math.random() - 0.5) * 7;
        const d = Math.max(4, Math.hypot(tx - sx, tz - sz));
        const travelT = d / 38;
        scene.add(bolt);
        arrows.push({
          mesh: bolt,
          x: sx,
          y: sy,
          z: sz,
          vx: (tx - sx) / travelT,
          vy: (1.5 - sy + 0.5 * 14 * travelT * travelT) / travelT,
          vz: (tz - sz) / travelT,
          team,
          damage: fromShip.firepower * 0.9,
          life: travelT + 0.15,
        });
      }
      const hullDmg = Math.round(fromShip.firepower * (0.65 + Math.random() * 0.35));
      toShip.hullHp = Math.max(0, toShip.hullHp - hullDmg);
      if (team === 'player') {
        triggerHitBanner(`قصف مباشر على هيكل العدو! (-${hullDmg})`);
      }
      if (toShip.hullHp <= 0 && !toShip.sunk) {
        toShip.sunk = true;
        triggerCallout(team === 'player' ? 'غرقت سفينة العدو في قاع البحر!' : 'تحطمت سفينتك وتغرق!');
        if (team === 'player') {
          enemyMorale = Math.max(0, enemyMorale - 45);
          units.forEach((u) => {
            if (u.alive && u.team === 'enemy' && Math.random() < 0.65) {
              u.alive = false;
              u.rig.root.rotation.x = Math.PI / 2;
              u.rig.root.position.y -= 0.4;
            }
          });
        } else {
          playerMorale = Math.max(0, playerMorale - 35);
        }
      }
    };

    const tick = () => {
      if (disposed) return;
      if (isDeployingPhase) {
        renderer.render(scene, camera);
        frameId = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.getElapsedTime();

      // Animate Ocean Waves, Clouds & Warship Bobbing
      if (oceanMesh) {
        textures.water.offset.x = (elapsed * 0.03 * Math.cos(windDirRad)) % 1;
        textures.water.offset.y = (elapsed * 0.03 * Math.sin(windDirRad)) % 1;
        textures.waterBump.offset.x = (-elapsed * 0.022 * Math.cos(windDirRad)) % 1;
        textures.waterBump.offset.y = (elapsed * 0.024 * Math.sin(windDirRad)) % 1;
        if (isNavalBattle) {
          const oPos = oceanMesh.geometry.attributes.position as THREE.BufferAttribute;
          for (let i = 0; i < oPos.count; i++) {
            const ox = oPos.getX(i);
            const oz = oPos.getZ(i);
            oPos.setY(i, Math.sin(ox * 0.08 + elapsed * 1.9) * Math.cos(oz * 0.07 + elapsed * 1.4) * 0.24);
          }
          oPos.needsUpdate = true;
        }
      }
      battleClouds.children.forEach((cl, idx) => {
        cl.position.x += (0.8 + (idx % 3) * 0.35) * dt;
        if (cl.position.x > 145) cl.position.x = -145;
      });
      const waveAmp = isNavalBattle ? 0.018 + waveIntensityVal * 0.025 : 0.015;
      alliedShips.forEach((s, idx) => {
        const shipState = navalPlayerShips[idx];
        if (shipState?.sunk) {
          s.position.y = THREE.MathUtils.lerp(s.position.y, -3.5, dt * 1.5);
          s.rotation.z = THREE.MathUtils.lerp(s.rotation.z, 0.55, dt * 1.5);
        } else {
          s.rotation.z = Math.sin(elapsed * 1.5 + idx) * waveAmp;
          s.rotation.x = Math.cos(elapsed * 1.1 + idx) * waveAmp * 0.5;
        }
      });
      enemyShips.forEach((s, idx) => {
        const shipState = navalEnemyShips[idx];
        if (shipState?.sunk) {
          s.position.y = THREE.MathUtils.lerp(s.position.y, -3.5, dt * 1.5);
          s.rotation.z = THREE.MathUtils.lerp(s.rotation.z, -0.55, dt * 1.5);
        } else {
          s.rotation.z = Math.sin(elapsed * 1.5 + idx + 1.2) * waveAmp;
          s.rotation.x = Math.cos(elapsed * 1.1 + idx + 0.8) * waveAmp * 0.5;
        }
      });

      // Cooldown & Skill Timers
      playerAttackCooldown = Math.max(0, playerAttackCooldown - dt);
      powerAttackCooldown = Math.max(0, powerAttackCooldown - dt);
      dodgeCooldown = Math.max(0, dodgeCooldown - dt);
      dodgeTimer = Math.max(0, dodgeTimer - dt);
      parryWindowTimer = Math.max(0, parryWindowTimer - dt);
      parryFlashTimer = Math.max(0, parryFlashTimer - dt);
      counterReadyTimer = Math.max(0, counterReadyTimer - dt);
      playerStaggerTimer = Math.max(0, playerStaggerTimer - dt);
      volleyCooldown = Math.max(0, volleyCooldown - dt);
      hornCooldown = Math.max(0, hornCooldown - dt);
      frenzyTimer = Math.max(0, frenzyTimer - dt);
      if (calloutTimer > 0) {
        calloutTimer = Math.max(0, calloutTimer - dt);
        if (calloutTimer <= 0) calloutText = '';
      }
      if (lastHitTimer > 0) {
        lastHitTimer = Math.max(0, lastHitTimer - dt);
        if (lastHitTimer <= 0) lastHitText = '';
      }

      // Spark particle updates
      for (let i = 0; i < sparkPool.length; i++) {
        const sp = sparkPool[i];
        if (sp.life > 0) {
          sp.life -= dt;
          sp.vy -= 12 * dt;
          sp.mesh.position.x += sp.vx * dt;
          sp.mesh.position.y += sp.vy * dt;
          sp.mesh.position.z += sp.vz * dt;
          if (sp.life <= 0) sp.mesh.visible = false;
        }
      }

      // 1. Toggle Mount (land only) or Naval Helm / Boarding
      if (inputRef.current.toggleMountQueued) {
        inputRef.current.toggleMountQueued = false;
        if (!isNavalBattle && world.player.equipment.horseTier > 0) {
          playerMounted = !playerMounted;
          const prevPos = playerRig.root.position.clone();
          scene.remove(playerRig.root);
          playerRig = buildSoldierRig(
            'player',
            world.player.banner.primaryColor,
            world.player.banner.secondaryColor,
            playerMounted,
            true,
            textures.contactShadow,
            true
          );
          playerRig.root.position.copy(prevPos);
          playerRig.root.rotation.y = playerYaw;
          scene.add(playerRig.root);
        }
      }

      if (inputRef.current.toggleHelmQueued) {
        inputRef.current.toggleHelmQueued = false;
        if (isNavalBattle && !navalDocked) {
          helmMode = !helmMode;
          triggerCallout(helmMode ? 'أنت الآن تقود دفة السفينة!' : 'تم تفويض الإبحار للقبطان — حارب على السطح!');
        }
      }

      if (inputRef.current.boardShipQueued) {
        inputRef.current.boardShipQueued = false;
        if (isNavalBattle && !navalDocked && navalPlayerShips[0] && navalEnemyShips[0]) {
          const distShips = Math.hypot(
            navalPlayerShips[0].x - navalEnemyShips[0].x,
            navalPlayerShips[0].z - navalEnemyShips[0].z
          );
          if (distShips <= 34) {
            dockShipsNow();
          } else {
            triggerCallout('اقترب أكثر من سفينة العدو لإنزال جسور الصعود!');
          }
        }
      }

      // 2. Player Movement, Stamina, Dodge & Timed Parry
      if (keys['KeyQ']) inputRef.current.yaw += 1.9 * dt;
      if (keys['KeyE']) inputRef.current.yaw -= 1.9 * dt;

      const fwd =
        (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) -
        (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0) -
        inputRef.current.joyY;
      const str =
        (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) -
        (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0) +
        inputRef.current.joyX;

      const isBlocking = inputRef.current.shieldHold && playerStaggerTimer <= 0 && playerStamina > 2;
      if (isBlocking && !wasBlockingPrev) {
        parryWindowTimer = 0.34;
      }
      wasBlockingPrev = isBlocking;

      const stamRegen = isBlocking ? 6 : 21;
      playerStamina = Math.min(100, playerStamina + stamRegen * dt);

      const moveSpeed = (playerMounted ? 13.5 : 7.4) * (isBlocking ? 0.58 : 1) * (playerStaggerTimer > 0 ? 0.45 : 1);
      const camYaw = inputRef.current.yaw;
      const sinY = Math.sin(camYaw);
      const cosY = Math.cos(camYaw);

      let moveX = (-sinY * fwd + cosY * str) * moveSpeed * dt;
      let moveZ = (-cosY * fwd - sinY * str) * moveSpeed * dt;

      if (inputRef.current.dodgeQueued) {
        inputRef.current.dodgeQueued = false;
        if (dodgeCooldown <= 0 && playerStamina >= 20 && context.mode !== 'town' && !(isNavalBattle && helmMode)) {
          playerStamina = Math.max(0, playerStamina - 20);
          dodgeCooldown = 0.95;
          dodgeTimer = 0.32;
          const mLen = Math.hypot(moveX, moveZ);
          if (mLen > 0.001) {
            dodgeDirX = moveX / mLen;
            dodgeDirZ = moveZ / mLen;
          } else {
            dodgeDirX = -Math.sin(playerYaw);
            dodgeDirZ = -Math.cos(playerYaw);
          }
          gameAudio.playClick();
          triggerHitBanner('مراوغة سريعة!');
        }
      }

      if (dodgeTimer > 0) {
        const dashSpeed = playerMounted ? 22 : 16.5;
        moveX = dodgeDirX * dashSpeed * dt;
        moveZ = dodgeDirZ * dashSpeed * dt;
      }

      if (isNavalBattle && !navalDocked && !battleEnded) {
        const pShip = navalPlayerShips[0];
        const eShip = navalEnemyShips[0];
        if (pShip && !pShip.sunk) {
          if (helmMode) {
            // Player steers Flagship directly
            const rudder = -str * 1.15 * dt;
            pShip.yaw += rudder;
            const targetSpd = THREE.MathUtils.clamp(fwd * 14 * pShip.speedMult, -4, 15 * pShip.speedMult);
            pShip.speed = THREE.MathUtils.lerp(pShip.speed, targetSpd, dt * 2.2);
          } else if (eShip && !eShip.sunk) {
            // Captain sails automatically toward enemy ship
            const desiredYaw = Math.atan2(-(eShip.x - pShip.x), -(eShip.z - pShip.z));
            let diff = desiredYaw - pShip.yaw;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            pShip.yaw += THREE.MathUtils.clamp(diff, -0.85 * dt, 0.85 * dt);
            pShip.speed = THREE.MathUtils.lerp(pShip.speed, 10.5 * pShip.speedMult, dt * 1.8);
          }

          // Wind effect along bow
          const windAlign = Math.cos(pShip.yaw - windDirRad);
          const windFactor = 1 + windAlign * (windSpeedVal / 65);
          pShip.x = THREE.MathUtils.clamp(pShip.x - Math.sin(pShip.yaw) * pShip.speed * windFactor * dt, -95, 95);
          pShip.z = THREE.MathUtils.clamp(pShip.z - Math.cos(pShip.yaw) * pShip.speed * windFactor * dt, -95, 95);
          pShip.mesh.position.set(pShip.x, 0, pShip.z);
          pShip.mesh.rotation.y = pShip.yaw;

          if (navalPlayerShips[1]) {
            const p1 = navalPlayerShips[1];
            p1.x = THREE.MathUtils.lerp(p1.x, pShip.x - 16 * Math.cos(pShip.yaw), dt * 2.2);
            p1.z = THREE.MathUtils.lerp(p1.z, pShip.z + 16 * Math.sin(pShip.yaw) + 4, dt * 2.2);
            p1.yaw = THREE.MathUtils.lerp(p1.yaw, pShip.yaw, dt * 2);
            p1.mesh.position.set(p1.x, 0, p1.z);
            p1.mesh.rotation.y = p1.yaw;
          }
        }

        // Enemy ship AI sailing + Broadside Fire
        navalEnemyShips.forEach((es, idx) => {
          if (es.sunk || !pShip) return;
          const dx = pShip.x - es.x;
          const dz = pShip.z - es.z;
          const dShips = Math.hypot(dx, dz);
          const targetYaw = Math.atan2(-dx, -dz);
          let diff = targetYaw - es.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          es.yaw += THREE.MathUtils.clamp(diff, -0.75 * dt, 0.75 * dt);
          es.x = THREE.MathUtils.clamp(es.x - Math.sin(es.yaw) * es.speed * es.speedMult * dt - idx * 0.2 * dt, -95, 95);
          es.z = THREE.MathUtils.clamp(es.z - Math.cos(es.yaw) * es.speed * es.speedMult * dt, -95, 95);
          es.mesh.position.set(es.x, 0, es.z);
          es.mesh.rotation.y = es.yaw;

          es.broadsideCd -= dt;
          if (es.broadsideCd <= 0 && dShips < 62 && pShip && !pShip.sunk) {
            es.broadsideCd = 3.5;
            fireNavalBroadside(es, pShip, 3);
          }
        });

        // Auto-dock when closing to grappling distance
        if (pShip && eShip && !pShip.sunk && !eShip.sunk) {
          const distPE = Math.hypot(pShip.x - eShip.x, pShip.z - eShip.z);
          if (distPE <= 18.5) {
            dockShipsNow();
          }
        }

        // Anchor hero on flagship deck
        if (pShip) {
          if (helmMode) {
            playerLocalX = 0;
            playerLocalZ = 6.8;
            playerYaw = pShip.yaw + Math.PI;
            playerRig.leftLeg.rotation.x = 0;
            playerRig.rightLeg.rotation.x = 0;
          } else {
            // Walk freely on ship local deck while Captain sails
            if (Math.abs(moveX) > 0.001 || Math.abs(moveZ) > 0.001) {
              const cP = Math.cos(pShip.yaw);
              const sP = Math.sin(pShip.yaw);
              const dlx = moveX * cP - moveZ * sP;
              const dlz = moveX * sP + moveZ * cP;
              playerLocalX = THREE.MathUtils.clamp(playerLocalX + dlx, -4.1, 4.1);
              playerLocalZ = THREE.MathUtils.clamp(playerLocalZ + dlz, -9.2, 9.2);
              playerYaw = Math.atan2(moveX, moveZ);
              const swing = Math.sin(elapsed * 9) * 0.55;
              playerRig.leftLeg.rotation.x = swing;
              playerRig.rightLeg.rotation.x = -swing;
            } else {
              playerRig.leftLeg.rotation.x = 0;
              playerRig.rightLeg.rotation.x = 0;
            }
          }
          const cP = Math.cos(pShip.yaw);
          const sP = Math.sin(pShip.yaw);
          playerRig.root.position.set(
            pShip.x + playerLocalX * cP + playerLocalZ * sP,
            1.62,
            pShip.z - playerLocalX * sP + playerLocalZ * cP
          );
          playerRig.root.rotation.y = playerYaw;
        }
      } else {
        // Standard Land / Town / Docked Boarding Deck Movement
        if (Math.abs(moveX) > 0.001 || Math.abs(moveZ) > 0.001) {
          const minX = isNavalBattle ? dockCenterX - 10.6 : -62;
          const maxX = isNavalBattle ? dockCenterX + 10.6 : 62;
          const minZ = isNavalBattle ? dockCenterZ - 10.4 : -62;
          const maxZ = isNavalBattle ? dockCenterZ + 10.4 : isCoastalSiege ? 32 : 62;
          const nextX = THREE.MathUtils.clamp(playerRig.root.position.x + moveX, minX, maxX);
          const nextZ = THREE.MathUtils.clamp(playerRig.root.position.z + moveZ, minZ, maxZ);
          playerRig.root.position.x = nextX;
          playerRig.root.position.z = nextZ;
          playerYaw = Math.atan2(moveX, moveZ);
          playerRig.root.rotation.y = playerYaw;

          const swing = Math.sin(elapsed * (playerMounted ? 14 : 9)) * 0.55;
          if (playerRig.horseLegs) {
            playerRig.horseLegs[0].rotation.x = swing;
            playerRig.horseLegs[1].rotation.x = -swing;
            playerRig.horseLegs[2].rotation.x = -swing;
            playerRig.horseLegs[3].rotation.x = swing;
          } else {
            playerRig.leftLeg.rotation.x = swing;
            playerRig.rightLeg.rotation.x = -swing;
          }
        } else {
          if (playerRig.horseLegs) playerRig.horseLegs.forEach((l) => (l.rotation.x = 0));
          playerRig.leftLeg.rotation.x = 0;
          playerRig.rightLeg.rotation.x = 0;
        }
        playerRig.root.position.y = surfaceHeightAt(playerRig.root.position.x, playerRig.root.position.z);
      }

      // Shield Block Animation on Player Rig
      if (playerRig.shieldPivot) {
        playerRig.shieldPivot.position.x = THREE.MathUtils.lerp(playerRig.shieldPivot.position.x, isBlocking ? -0.1 : -0.38, 0.25);
        playerRig.shieldPivot.position.z = THREE.MathUtils.lerp(playerRig.shieldPivot.position.z, isBlocking ? 0.36 : 0.14, 0.25);
        playerRig.shieldPivot.rotation.y = THREE.MathUtils.lerp(playerRig.shieldPivot.rotation.y, isBlocking ? 1.25 : 0, 0.25);
      }

      // 3. Player Directional Cone Attacks & Guard Break Abilities
      const pPos = playerRig.root.position;
      const counterMult = counterReadyTimer > 0 ? 1.45 : 1.0;
      const eqWpnDmg = Math.max(
        eqGear?.weapon1?.damage || 0,
        eqGear?.weapon2?.damage || 0,
        eqGear?.weapon3?.damage || 0,
        eqGear?.weapon4?.damage || 0,
        world.player.equipment.weaponTier * 11
      );
      const relicDmgBonus = (world.player.relics || []).some((r) => r.id === 'blade_nord' && r.unlocked) ? 1.12 : 1;
      const basePlayerDmg =
        (22 + world.player.skills.combat * 4.2 + eqWpnDmg * 0.72) *
        diffProfile.playerDmgMult *
        relicDmgBonus *
        (frenzyTimer > 0 ? 1.28 : 1) *
        counterMult;

      const aimTowardClosestOrCamera = (reach: number) => {
        let bestEnemy: BattleUnit | null = null;
        let bestD = reach + 1.6;
        for (let i = 0; i < units.length; i++) {
          const u = units[i];
          if (!u.alive || u.team !== 'enemy') continue;
          const d = Math.hypot(u.x - pPos.x, u.z - pPos.z);
          if (d < bestD) {
            bestD = d;
            bestEnemy = u;
          }
        }
        if (bestEnemy) {
          playerYaw = Math.atan2(bestEnemy.x - pPos.x, bestEnemy.z - pPos.z);
        } else if (Math.abs(moveX) < 0.001 && Math.abs(moveZ) < 0.001) {
          playerYaw = Math.atan2(-sinY, -cosY);
        }
        playerRig.root.rotation.y = playerYaw;
      };

      if (inputRef.current.attackQueued) {
        inputRef.current.attackQueued = false;
        if (playerAttackCooldown <= 0 && playerStaggerTimer <= 0 && context.mode !== 'town') {
          const exhausted = playerStamina < 12;
          playerStamina = Math.max(0, playerStamina - 12);
          playerAttackCooldown = exhausted ? 0.65 : 0.48;
          playerAttackTimer = 0.28;
          slashTimer = 0.22;
          gameAudio.playSwordClash();

          const hitRadius = playerMounted ? 4.4 : 3.5;
          aimTowardClosestOrCamera(hitRadius);
          const fwdX = Math.sin(playerYaw);
          const fwdZ = Math.cos(playerYaw);

          let hits = 0;
          let blockedHits = 0;
          let kills = 0;
          for (let i = 0; i < units.length && hits < 2; i++) {
            const u = units[i];
            if (!u.alive || u.team !== 'enemy') continue;
            const dx = u.x - pPos.x;
            const dz = u.z - pPos.z;
            const dist = Math.hypot(dx, dz);
            if (dist <= hitRadius) {
              const dot = dist > 0.05 ? (dx * fwdX + dz * fwdZ) / dist : 1;
              if (dot < 0.36) continue; // Frontal weapon arc only

              // Check enemy facing & shield block
              const eFwdX = Math.sin(u.rig.root.rotation.y);
              const eFwdZ = Math.cos(u.rig.root.rotation.y);
              const facingPlayer = (-dx / Math.max(0.1, dist)) * eFwdX + (-dz / Math.max(0.1, dist)) * eFwdZ;
              const enemyGuarded = Boolean(u.isBlocking && facingPlayer > 0.25 && u.staggerTimer <= 0);
              const dealt = (exhausted ? basePlayerDmg * 0.55 : basePlayerDmg) * (enemyGuarded ? 0.42 : 1);

              u.hp -= dealt;
              hits++;
              if (enemyGuarded) blockedHits++;
              spawnSparks(u.x, u.rig.root.position.y + 1.25, u.z, enemyGuarded ? 0x93c5fd : 0xfbbf24, 5);

              if (u.hp <= 0) {
                u.alive = false;
                u.rig.root.rotation.x = Math.PI / 2;
                u.rig.root.position.y += 0.25;
                if (u.rig.windupGlow) u.rig.windupGlow.visible = false;
                enemyMorale = Math.max(0, enemyMorale - (u.isCommander ? 10 : 2.2));
                kills++;
              }
            }
          }
          if (hits > 0 && counterReadyTimer > 0) counterReadyTimer = 0;

          if (kills > 0) triggerHitBanner(`قضيت على ${kills > 1 ? `${kills} جنود` : 'جندي عدو'}!`);
          else if (blockedHits > 0 && blockedHits === hits) triggerHitBanner('صدّ العدو ضربتك بالدرع! استخدم الكاسحة');
          else if (hits > 0) triggerHitBanner(`إصابة مباشرة (-${Math.round(basePlayerDmg)})`);

          if (context.mode === 'siege' && gateMesh && gateHp > 0) {
            const gDist = Math.hypot(pPos.x - 0, pPos.z - -4);
            if (gDist < 6.5) {
              gateHp = Math.max(0, gateHp - 18);
              if (gateHp <= 0) gateMesh.visible = false;
              triggerHitBanner(`ضربت البوابة! (${Math.round(gateHp)}%)`);
            }
          }
        }
      }

      // Power Cleave / Guard Break [KeyC]
      if (inputRef.current.powerAttackQueued) {
        inputRef.current.powerAttackQueued = false;
        if (powerAttackCooldown <= 0 && playerStamina >= 24 && playerStaggerTimer <= 0 && context.mode !== 'town') {
          playerStamina = Math.max(0, playerStamina - 28);
          powerAttackCooldown = 3.5;
          playerAttackTimer = 0.38;
          slashTimer = 0.3;
          gameAudio.playSwordClash();
          triggerCallout(playerMounted ? 'اندفاعة الرمح الكاسحة!' : 'ضربة البطل الكاسحة للدروع!');

          const powerRadius = playerMounted ? 5.2 : 4.5;
          aimTowardClosestOrCamera(powerRadius);
          const fwdX = Math.sin(playerYaw);
          const fwdZ = Math.cos(playerYaw);
          const powerDmg = basePlayerDmg * 1.95;
          let hits = 0;
          let kills = 0;
          for (let i = 0; i < units.length && hits < 4; i++) {
            const u = units[i];
            if (!u.alive || u.team !== 'enemy') continue;
            const dx = u.x - pPos.x;
            const dz = u.z - pPos.z;
            const dist = Math.hypot(dx, dz);
            if (dist <= powerRadius) {
              const dot = dist > 0.05 ? (dx * fwdX + dz * fwdZ) / dist : 1;
              if (dot < 0.1) continue;
              u.hp -= powerDmg;
              u.isBlocking = false;
              u.staggerTimer = 1.1; // Breaks enemy guard & windup!
              u.windupTimer = 0;
              if (u.rig.windupGlow) u.rig.windupGlow.visible = false;
              hits++;
              spawnSparks(u.x, u.rig.root.position.y + 1.3, u.z, 0xf97316, 7);
              if (dist > 0.1) {
                u.x += (dx / dist) * 2.2;
                u.z += (dz / dist) * 2.2;
              }
              if (u.hp <= 0) {
                u.alive = false;
                u.rig.root.rotation.x = Math.PI / 2;
                u.rig.root.position.y += 0.25;
                enemyMorale = Math.max(0, enemyMorale - (u.isCommander ? 10 : 3.2));
                kills++;
              }
            }
          }
          if (hits > 0 && counterReadyTimer > 0) counterReadyTimer = 0;
          if (kills > 0) triggerHitBanner(`ضربة كاسحة! قضيت على ${kills}`);
          else if (hits > 0) triggerHitBanner(`كسر دفاع العدو (-${Math.round(powerDmg)})`);
        }
      }

      // Synchronized Archer Volley OR Naval Broadside Cannon/Bolt Volley [KeyV]
      if (inputRef.current.volleyQueued) {
        inputRef.current.volleyQueued = false;
        if (volleyCooldown <= 0 && context.mode !== 'town') {
          volleyCooldown = isNavalBattle ? 4.5 : 6.0;
          gameAudio.playBowShot();
          if (isNavalBattle && navalPlayerShips[0] && navalEnemyShips[0] && !navalEnemyShips[0].sunk) {
            triggerCallout('قصف السفن البحري! وابل نبال وقذائف نحو سفينة العدو!');
            fireNavalBroadside(navalPlayerShips[0], navalEnemyShips[0], 5);
          } else {
            triggerCallout('أمر القائد: رمية سهام جماعية!');
          }
          units.forEach((u) => {
            if (u.alive && u.team === 'player' && u.range > 0) {
              u.cooldown = 0;
            }
          });
        }
      }

      // Rally War Horn [KeyB]
      if (inputRef.current.rallyHornQueued) {
        inputRef.current.rallyHornQueued = false;
        if (hornCooldown <= 0 && context.mode !== 'town') {
          hornCooldown = 10.0;
          frenzyTimer = 7.0;
          playerMorale = Math.min(100, playerMorale + 14);
          playerHp = Math.min(playerMaxHp, playerHp + 10);
          gameAudio.playWarHorn();
          triggerCallout('نفير المعركة! ارتفعت معنويات الجيش وسرعة الهجوم!');
        }
      }

      if (playerAttackTimer > 0) {
        playerAttackTimer = Math.max(0, playerAttackTimer - dt);
        playerRig.weaponPivot.rotation.x = -Math.sin((playerAttackTimer / 0.28) * Math.PI) * 1.85;
      } else {
        playerRig.weaponPivot.rotation.x = 0;
      }

      if (slashTimer > 0) {
        slashTimer = Math.max(0, slashTimer - dt);
        slashMesh.visible = true;
        slashMesh.position.set(pPos.x, pPos.y + (playerMounted ? 1.8 : 1.25), pPos.z);
        slashMesh.rotation.y = playerYaw - Math.PI / 2;
        slashMat.opacity = Math.min(0.85, slashTimer * 3.5);
      } else {
        slashMesh.visible = false;
      }

      // 4. Town NPC Proximity & Interaction
      let closestNpc: TownNpc | null = null;
      if (context.mode === 'town') {
        let bestDist = 5.5;
        townNpcs.forEach((npc) => {
          const d = Math.hypot(npc.x - playerRig.root.position.x, npc.z - playerRig.root.position.z);
          if (d < bestDist) {
            bestDist = d;
            closestNpc = npc;
          }
        });
        if (inputRef.current.interactQueued) {
          inputRef.current.interactQueued = false;
          if (closestNpc) {
            callbacksRef.current.onTownAction((closestNpc as TownNpc).id);
          }
        }
      }

      // 5. Battle, Naval & Siege Simulation
      if (context.mode !== 'town' && !battleEnded) {
        if (inputRef.current.retreatQueued) {
          inputRef.current.retreatQueued = false;
          finishBattle(false);
        }

        const tacBonus = 1 + world.player.skills.tactics * 0.03 + world.player.skills.leadership * 0.025;
        const frenzyBonus = frenzyTimer > 0 ? 1.32 : 1.0;

        units.forEach((u) => {
          if (!u.alive) return;
          u.staggerTimer = Math.max(0, u.staggerTimer - dt);
          u.blockCooldown = Math.max(0, u.blockCooldown - dt);
          u.cooldown = Math.max(0, u.cooldown - dt * (u.team === 'player' ? frenzyBonus : 1));
          if (u.swingTimer > 0) {
            u.swingTimer = Math.max(0, u.swingTimer - dt);
            u.rig.weaponPivot.rotation.x = -Math.sin((u.swingTimer / 0.3) * Math.PI) * 1.4;
          } else if (u.windupTimer <= 0) {
            u.rig.weaponPivot.rotation.x = 0;
          }

          if (u.staggerTimer > 0) {
            u.isBlocking = false;
            if (u.rig.shieldPivot) u.rig.shieldPivot.position.z = 0.14;
            if (u.rig.windupGlow) u.rig.windupGlow.visible = false;
            return;
          }

          // Find nearest opponent (including Player Hero for enemy soldiers!)
          let target: BattleUnit | null = null;
          let minDist = Infinity;
          for (let j = 0; j < units.length; j++) {
            const other = units[j];
            if (!other.alive || other.team === u.team) continue;
            const d = Math.hypot(other.x - u.x, other.z - u.z);
            if (d < minDist) {
              minDist = d;
              target = other;
            }
          }

          const distToPlayer = u.team === 'enemy' ? Math.hypot(pPos.x - u.x, pPos.z - u.z) : Infinity;
          const targetIsHero = u.team === 'enemy' && distToPlayer < minDist && distToPlayer <= 24;
          const activeTargetX = targetIsHero ? pPos.x : target?.x ?? u.x;
          const activeTargetZ = targetIsHero ? pPos.z : target?.z ?? u.z;
          const activeTargetY = targetIsHero ? pPos.y : target?.rig.root.position.y ?? u.rig.root.position.y;
          const activeDist = targetIsHero ? distToPlayer : minDist;

          const cmd =
            u.team === 'player'
              ? tacticalRef.current.squadOrders[u.squadCategory]
              : { formation: 'line' as FormationType, order: 'charge' as SquadOrder, stance: 'balanced' as SquadStance };

          // Smart Enemy Guard Posture & Windup Heavy Strikes
          if (u.team === 'enemy' && u.range === 0 && u.rig.shieldPivot) {
            const wantsGuard =
              distToPlayer < 7.5 &&
              u.windupTimer <= 0 &&
              u.blockCooldown <= 0 &&
              (u.isCommander || u.troopType === 'heavy_infantry' || u.troopType === 'royal_guard' || u.troopType === 'infantry');
            u.isBlocking = wantsGuard && Math.sin(elapsed * 2.1 + u.slotIndex) > -0.25;
            u.rig.shieldPivot.position.z = u.isBlocking ? 0.34 : 0.14;
            u.rig.shieldPivot.rotation.y = u.isBlocking ? 0.95 : 0;
          }

          const atkStanceMult =
            u.team === 'player'
              ? (cmd.stance === 'aggressive' ? 1.25 : cmd.stance === 'defensive' ? 0.88 : 1.0) *
                (cmd.formation === 'cavalry' && cmd.order === 'charge' ? 1.32 : 1.0)
              : 1.0;
          const defStanceMult =
            u.team === 'player'
              ? (cmd.stance === 'defensive' ? 1.32 : cmd.stance === 'aggressive' ? 0.85 : 1.0) *
                (cmd.formation === 'square' || cmd.formation === 'circle' ? 1.3 : 1.0)
              : 1.0;

          const engageRange = u.range > 0 ? u.range : 2.55;

          if (isNavalBattle && !navalDocked) {
            const hostList = u.team === 'player' ? navalPlayerShips : navalEnemyShips;
            const host = hostList[u.shipIdx || 0] || hostList[0];
            if (host) {
              const cH = Math.cos(host.yaw);
              const sH = Math.sin(host.yaw);
              const lx = u.localX ?? 0;
              const lz = u.localZ ?? 0;
              u.x = host.x + lx * cH + lz * sH;
              u.z = host.z - lx * sH + lz * cH;
              u.rig.root.position.set(u.x, host.sunk ? -1.5 : 1.62, u.z);
              if (u.range > 0 && target && activeDist <= 68 && u.cooldown <= 0) {
                u.cooldown = 1.8 * (u.team === 'enemy' ? diffProfile.enemyCdMult : 1);
                u.swingTimer = 0.3;
                u.rig.root.rotation.y = Math.atan2(activeTargetX - u.x, activeTargetZ - u.z);
                const arrowMesh = new THREE.Mesh(arrowGeo, arrowMat);
                const sy = 3.1;
                arrowMesh.position.set(u.x, sy, u.z);
                const travelT = Math.max(0.35, activeDist / 30);
                scene.add(arrowMesh);
                arrows.push({
                  mesh: arrowMesh,
                  x: u.x,
                  y: sy,
                  z: u.z,
                  vx: (activeTargetX - u.x) / travelT,
                  vy: (activeTargetY + 1.1 - sy + 0.5 * 14 * travelT * travelT) / travelT,
                  vz: (activeTargetZ - u.z) / travelT,
                  team: u.team,
                  damage: u.attack * (u.team === 'player' ? tacBonus * atkStanceMult : 1),
                  life: travelT + 0.25,
                });
              } else {
                u.rig.root.rotation.y = host.yaw + (u.team === 'player' ? 0 : Math.PI);
              }
            }
            return;
          }

          // Resolve Telegraphed Heavy Strike Windup
          if (u.windupTimer > 0) {
            u.windupTimer = Math.max(0, u.windupTimer - dt);
            u.rig.root.rotation.y = Math.atan2(activeTargetX - u.x, activeTargetZ - u.z);
            u.rig.weaponPivot.rotation.x = 0.85; // Raised overhead telegraph!
            if (u.rig.windupGlow) u.rig.windupGlow.visible = true;
            if (u.windupTimer <= 0) {
              if (u.rig.windupGlow) u.rig.windupGlow.visible = false;
              u.swingTimer = 0.34;
              u.cooldown = 1.2 * diffProfile.enemyCdMult;
              if (targetIsHero && distToPlayer <= engageRange + 1.2) {
                if (dodgeTimer > 0) {
                  triggerHitBanner('تفاديت الضربة الثقيلة!');
                } else if (parryWindowTimer > 0) {
                  parryFlashTimer = 0.45;
                  counterReadyTimer = 2.2;
                  u.staggerTimer = 1.8;
                  gameAudio.playSwordClash();
                  spawnSparks(pPos.x, pPos.y + 1.35, pPos.z, 0xfef08a, 8);
                  triggerHitBanner('صد مثالي! ارتبك المهاجم!');
                } else {
                  const eqArmorSum =
                    (eqGear?.head?.armor || 0) +
                    (eqGear?.body?.armor || 0) +
                    (eqGear?.hands?.armor || 0) +
                    (eqGear?.legs?.armor || 0);
                  const armorMit = Math.max(world.player.equipment.armorTier * 2.2, eqArmorSum * 0.16);
                  const heavyRaw = Math.max(4, u.attack * 1.15 - armorMit);
                  if (isBlocking) {
                    if (playerStamina >= 28) {
                      playerStamina -= 28;
                      playerHp = Math.max(0, playerHp - heavyRaw * 0.32);
                      gameAudio.playSwordClash();
                      spawnSparks(pPos.x, pPos.y + 1.2, pPos.z, 0x93c5fd, 6);
                    } else {
                      playerStamina = 0;
                      playerStaggerTimer = 0.7;
                      inputRef.current.shieldHold = false;
                      playerHp = Math.max(0, playerHp - heavyRaw * 0.78);
                      triggerHitBanner('تحطم دفاعك لضعف اللياقة!');
                    }
                  } else {
                    playerHp = Math.max(0, playerHp - heavyRaw);
                    triggerHitBanner(`ضربة قاسية! (-${Math.round(heavyRaw)})`);
                  }
                }
              } else if (target && activeDist <= engageRange + 1.0) {
                target.hp -= u.attack * 1.45;
                if (target.hp <= 0) {
                  target.alive = false;
                  target.rig.root.rotation.x = Math.PI / 2;
                  target.rig.root.position.y += 0.22;
                  playerMorale = Math.max(0, playerMorale - 1.8);
                }
              }
            }
            return;
          }

          if (u.team === 'player' && (cmd.order === 'retreat' || cmd.order === 'reform' || cmd.order === 'reserve')) {
            const formTarget = computeFormationTarget(u);
            const dx = formTarget.tx - u.x;
            const dz = formTarget.tz - u.z;
            const d = Math.hypot(dx, dz);
            if (d > 1) {
              u.x += (dx / d) * u.speed * dt;
              u.z += (dz / d) * u.speed * dt;
              u.rig.root.rotation.y = Math.atan2(dx, dz);
            }
          } else if (
            u.team === 'enemy' &&
            u.range > 0 &&
            !isNavalBattle &&
            context.mode !== 'siege' &&
            activeDist < 7.2
          ) {
            // Enemy Archer Kiting away from close attackers
            const dx = u.x - activeTargetX;
            const dz = u.z - activeTargetZ;
            const d = Math.max(0.1, Math.hypot(dx, dz));
            u.x = THREE.MathUtils.clamp(u.x + (dx / d) * u.speed * 0.75 * dt, -58, 58);
            u.z = THREE.MathUtils.clamp(u.z + (dz / d) * u.speed * 0.75 * dt, -58, 58);
            u.rig.root.rotation.y = Math.atan2(dx, dz);
          } else if ((target || targetIsHero) && activeDist <= engageRange) {
            u.rig.root.rotation.y = Math.atan2(activeTargetX - u.x, activeTargetZ - u.z);
            if (u.cooldown <= 0) {
              // Elite enemies wind up telegraphed heavy strikes 32% of the time!
              const canWindup =
                u.team === 'enemy' &&
                u.range === 0 &&
                (u.isCommander || u.troopType === 'heavy_infantry' || u.troopType === 'royal_guard' || u.troopType === 'heavy_cavalry') &&
                Math.random() < 0.34;
              if (canWindup) {
                u.windupTimer = 0.62;
                u.isBlocking = false;
                return;
              }

              u.cooldown = (u.range > 0 ? 1.5 : 0.95) * (u.team === 'enemy' ? diffProfile.enemyCdMult : 1);
              u.swingTimer = 0.3;
              if (u.range > 0) {
                const arrowMesh = new THREE.Mesh(arrowGeo, arrowMat);
                const sy = u.rig.root.position.y + 1.5;
                arrowMesh.position.set(u.x, sy, u.z);
                const travelT = Math.max(0.32, activeDist / 28);
                const vx = (activeTargetX - u.x) / travelT;
                const vz = (activeTargetZ - u.z) / travelT;
                const vy = (activeTargetY + 1.1 - sy + 0.5 * 14 * travelT * travelT) / travelT;
                scene.add(arrowMesh);
                arrows.push({
                  mesh: arrowMesh,
                  x: u.x,
                  y: sy,
                  z: u.z,
                  vx,
                  vy,
                  vz,
                  team: u.team,
                  damage: u.attack * (u.team === 'player' ? tacBonus * atkStanceMult : 1),
                  life: travelT + 0.2,
                });
                if (Math.random() < 0.25) gameAudio.playBowShot();
              } else if (targetIsHero) {
                if (dodgeTimer > 0) {
                  // Dodged cleanly!
                } else if (parryWindowTimer > 0) {
                  parryFlashTimer = 0.4;
                  counterReadyTimer = 2.0;
                  u.staggerTimer = 1.45;
                  gameAudio.playSwordClash();
                  spawnSparks(pPos.x, pPos.y + 1.3, pPos.z, 0xfef08a, 7);
                  triggerHitBanner('صد مثالي! فرصة هجوم مضاد');
                } else {
                  const armorMit = world.player.equipment.armorTier * 2.2;
                  const mountedBonus = u.isMounted ? 1.25 : 1.0;
                  const rawDmg = Math.max(3, u.attack * 0.65 * mountedBonus - armorMit);
                  if (isBlocking) {
                    const stamCost = 16;
                    if (playerStamina >= stamCost) {
                      playerStamina -= stamCost;
                      playerHp = Math.max(0, playerHp - rawDmg * 0.22);
                      u.cooldown = 1.25 * diffProfile.enemyCdMult;
                      gameAudio.playSwordClash();
                      spawnSparks(pPos.x, pPos.y + 1.2, pPos.z, 0x93c5fd, 4);
                    } else {
                      playerStamina = 0;
                      playerStaggerTimer = 0.6;
                      inputRef.current.shieldHold = false;
                      playerHp = Math.max(0, playerHp - rawDmg * 0.72);
                      triggerHitBanner('كسر الدرع! نفدت لياقتك');
                    }
                  } else {
                    playerHp = Math.max(0, playerHp - rawDmg);
                    spawnSparks(pPos.x, pPos.y + 1.2, pPos.z, 0xf43f5e, 4);
                  }
                }
              } else if (target) {
                const targetDefMult =
                  target.team === 'player'
                    ? (tacticalRef.current.squadOrders[target.squadCategory].stance === 'defensive' ? 1.32 : 1.0)
                    : 1.0;
                const dmg = Math.max(
                  4,
                  u.attack * (u.team === 'player' ? tacBonus * atkStanceMult : 1) -
                    target.defense * 0.28 * targetDefMult
                );
                target.hp -= dmg;
                if (Math.random() < 0.2) gameAudio.playSwordClash();
                if (target.hp <= 0) {
                  target.alive = false;
                  target.rig.root.rotation.x = Math.PI / 2;
                  target.rig.root.position.y += 0.22;
                  if (target.rig.windupGlow) target.rig.windupGlow.visible = false;
                  if (target.team === 'enemy') enemyMorale = Math.max(0, enemyMorale - (target.isCommander ? 10 : 2.4));
                  else playerMorale = Math.max(0, playerMorale - 1.8);
                }
              }
            }
          } else {
            let tx = u.x;
            let tz = u.z;
            if (u.team === 'player' && (cmd.order === 'hold' || cmd.order === 'defend' || cmd.order === 'follow')) {
              const ft = computeFormationTarget(u);
              tx = ft.tx;
              tz = ft.tz;
            } else if (target || targetIsHero) {
              tx = activeTargetX;
              tz = activeTargetZ;
              // Enemy Cavalry wide flanking path before closing
              if (u.team === 'enemy' && u.isMounted && activeDist > 11 && !isNavalBattle) {
                tx += u.slotIndex % 2 === 0 ? 11 : -11;
              }
              if (isNavalBattle && navalDocked && Math.sign(u.x - dockCenterX) !== Math.sign(tx - dockCenterX) && Math.abs(u.x - dockCenterX) > 2.2) {
                tx = dockCenterX;
                tz = Math.abs(u.z - (dockCenterZ - 3.5)) < Math.abs(u.z - (dockCenterZ + 3.5)) ? dockCenterZ - 3.5 : dockCenterZ + 3.5;
              }
              const attackerTeam = isDefSiege ? 'enemy' : 'player';
              if (context.mode === 'siege' && gateHp > 0 && u.team === attackerTeam && u.z > -3 && tz < -5) {
                tx = 0;
                tz = -4;
                if (Math.hypot(u.x - tx, u.z - tz) < 3.2 && u.cooldown <= 0) {
                  u.cooldown = 1.0;
                  u.swingTimer = 0.3;
                  gateHp = Math.max(0, gateHp - 3.5);
                  if (gateHp <= 0 && gateMesh) gateMesh.visible = false;
                }
              }
            }

            const dx = tx - u.x;
            const dz = tz - u.z;
            const dist = Math.hypot(dx, dz);
            if (dist > 0.6) {
              const nextUx = u.x + (dx / dist) * u.speed * dt;
              const nextUz = u.z + (dz / dist) * u.speed * dt;
              u.x = isNavalBattle ? THREE.MathUtils.clamp(nextUx, dockCenterX - 10.4, dockCenterX + 10.4) : nextUx;
              u.z = isNavalBattle ? THREE.MathUtils.clamp(nextUz, dockCenterZ - 10.2, dockCenterZ + 10.2) : nextUz;
              u.rig.root.rotation.y = Math.atan2(dx, dz);
              const swing = Math.sin(elapsed * 8 + u.slotIndex) * 0.45;
              u.rig.leftLeg.rotation.x = swing;
              u.rig.rightLeg.rotation.x = -swing;
              if (u.rig.horseLegs) {
                u.rig.horseLegs[0].rotation.x = swing;
                u.rig.horseLegs[1].rotation.x = -swing;
              }
            }
          }

          u.rig.root.position.x = u.x;
          u.rig.root.position.z = u.z;
          if (!(context.mode === 'siege' && u.team === 'enemy' && (u.troopType === 'archers' || u.troopType === 'crossbowmen'))) {
            u.rig.root.position.y = surfaceHeightAt(u.x, u.z);
          }
          if (u.rig.shieldPivot && u.team === 'player') {
            const shieldUp = cmd.stance === 'defensive' || cmd.formation === 'square';
            u.rig.shieldPivot.position.z = shieldUp ? 0.3 : 0.14;
          }
          void defStanceMult;
        });

        // Update Arrows
        for (let i = arrows.length - 1; i >= 0; i--) {
          const a = arrows[i];
          a.life -= dt;
          a.vy -= 14 * dt;
          a.x += a.vx * dt;
          a.y += a.vy * dt;
          a.z += a.vz * dt;
          a.mesh.position.set(a.x, a.y, a.z);
          a.mesh.lookAt(a.x + a.vx, a.y + a.vy, a.z + a.vz);

          let hit = false;
          if (a.life <= 0 || a.y <= surfaceHeightAt(a.x, a.z) - 0.1) {
            hit = true;
          } else if (
            a.team === 'enemy' &&
            Math.hypot(pPos.x - a.x, pPos.z - a.z) < 0.95 &&
            Math.abs(pPos.y + 1.2 - a.y) < 1.5
          ) {
            const rawArrowDmg = Math.max(2, a.damage * 0.38 - world.player.equipment.armorTier * 2);
            playerHp = Math.max(0, playerHp - (isBlocking ? rawArrowDmg * 0.25 : rawArrowDmg));
            hit = true;
          } else {
            for (let j = 0; j < units.length; j++) {
              const u = units[j];
              if (!u.alive || u.team === a.team) continue;
              if (Math.hypot(u.x - a.x, u.z - a.z) < 1.0 && Math.abs(u.rig.root.position.y + 1.1 - a.y) < 1.5) {
                u.hp -= Math.max(5, a.damage - u.defense * 0.22);
                hit = true;
                if (u.hp <= 0) {
                  u.alive = false;
                  u.rig.root.rotation.x = Math.PI / 2;
                  u.rig.root.position.y += 0.22;
                  if (u.team === 'enemy') enemyMorale = Math.max(0, enemyMorale - 2);
                  else playerMorale = Math.max(0, playerMorale - 1.5);
                }
                break;
              }
            }
          }
          if (hit) {
            scene.remove(a.mesh);
            arrows.splice(i, 1);
          }
        }

        // Check End Battle Conditions
        const pAlive = units.filter((u) => u.alive && u.team === 'player').length;
        const eAlive = units.filter((u) => u.alive && u.team === 'enemy').length;
        const playerShipSunk = isNavalBattle && navalPlayerShips.length > 0 && navalPlayerShips.every((s) => s.sunk);
        const enemyShipsSunk = isNavalBattle && navalEnemyShips.length > 0 && navalEnemyShips.every((s) => s.sunk);
        if (eAlive === 0 || enemyMorale <= 5 || enemyShipsSunk) {
          finishBattle(true);
        } else if (pAlive === 0 || playerHp <= 0 || playerMorale <= 5 || playerShipSunk) {
          finishBattle(false);
        }
      }

      // 6. Weather Particles update
      if (weatherPoints) {
        const arr = weatherPoints.geometry.attributes.position as THREE.BufferAttribute;
        const fallSpeed = weather === 'snow' ? 4.5 : 26;
        for (let i = 0; i < arr.count; i++) {
          let py = arr.getY(i) - fallSpeed * dt;
          if (py < 0) py = 42;
          arr.setY(i, py);
        }
        arr.needsUpdate = true;
      }

      // 7. Smooth Exponential Camera Follow (Wider Ship-Steering Camera when Helm Active)
      const isTactical = inputRef.current.tacticalCam && context.mode !== 'town';
      const isShipHelmCam = isNavalBattle && !navalDocked && helmMode;
      const zoom = inputRef.current.camZoom;
      const camDist = (isTactical ? 28 : isShipHelmCam ? 24 : playerMounted ? 10.4 : 8.6) * zoom;
      const camHeight = (isTactical ? 21 : isShipHelmCam ? 13 : playerMounted ? 5.2 : 4.2) * (0.65 + 0.35 * zoom);
      const activePitch = isTactical ? 0.78 : isShipHelmCam ? 0.38 : inputRef.current.pitch;
      const focusObj = isShipHelmCam && navalPlayerShips[0] ? navalPlayerShips[0].mesh.position : playerRig.root.position;
      const activeYaw = isShipHelmCam && navalPlayerShips[0] ? navalPlayerShips[0].yaw + camYaw : camYaw;
      _targetVec.set(
        focusObj.x + Math.sin(activeYaw) * Math.cos(activePitch) * camDist,
        focusObj.y + camHeight + Math.sin(activePitch) * 4.5,
        focusObj.z + Math.cos(activeYaw) * Math.cos(activePitch) * camDist
      );
      const dampFactor = 1 - Math.exp(-10 * dt);
      camera.position.lerp(_targetVec, dampFactor);
      const lookAhead = isTactical ? 7.5 : isShipHelmCam ? 9.0 : 3.6;
      _vec3.set(
        focusObj.x - Math.sin(activeYaw) * lookAhead,
        focusObj.y + (isTactical ? 0.6 : isShipHelmCam ? 2.5 : playerMounted ? 2.1 : 1.75),
        focusObj.z - Math.cos(activeYaw) * lookAhead
      );
      camera.lookAt(_vec3);

      // 8. Periodic HUD state sync (~160ms)
      hudSyncAccum += dt;
      if (hudSyncAccum >= 0.16) {
        hudSyncAccum = 0;
        const pAliveCount = units.filter((u) => u.alive && u.team === 'player').reduce((s, u) => s + Math.round(u.ratioWeight), 0);
        const eAliveCount = units.filter((u) => u.alive && u.team === 'enemy').reduce((s, u) => s + Math.round(u.ratioWeight), 0);

        let nearestEnemyHud: { hp: number; maxHp: number; dist: number; labelAr: string; windingUp?: boolean } | null = null;
        if (context.mode !== 'town') {
          let bestDist = 11;
          let bestU: BattleUnit | null = null;
          for (let i = 0; i < units.length; i++) {
            const u = units[i];
            if (!u.alive || u.team !== 'enemy') continue;
            const d = Math.hypot(u.x - pPos.x, u.z - pPos.z);
            if (d < bestDist) {
              bestDist = d;
              bestU = u;
            }
          }
          if (bestU) {
            nearestEnemyHud = {
              hp: Math.max(0, Math.round(bestU.hp)),
              maxHp: Math.round(bestU.maxHp),
              dist: Number(bestDist.toFixed(1)),
              labelAr: bestU.isCommander
                ? `القائد ${context.leaderNameAr || context.enemyNameAr}`
                : TROOP_DEFS[bestU.troopType]?.nameAr || 'جندي عدو',
              windingUp: bestU.windupTimer > 0,
            };
          }
        }

        const pShip0 = navalPlayerShips[0];
        const eShip0 = navalEnemyShips[0];
        const canBoardNow =
          Boolean(isNavalBattle && !navalDocked && pShip0 && eShip0 && !pShip0.sunk && !eShip0.sunk) &&
          Math.hypot(pShip0.x - eShip0.x, pShip0.z - eShip0.z) <= 34;

        setHudState((prev) => ({
          ...prev,
          playerHp,
          playerMaxHp,
          playerStamina: Math.round(playerStamina),
          playerAlive: pAliveCount,
          playerTotal: totalRealPlayer,
          enemyAlive: eAliveCount,
          enemyTotal: totalRealEnemy,
          playerMorale: Math.round(playerMorale),
          enemyMorale: Math.round(enemyMorale),
          gateHp: Math.round(gateHp),
          mounted: playerMounted,
          shieldBlocking: isBlocking,
          parryFlash: parryFlashTimer > 0,
          counterReady: counterReadyTimer > 0,
          tacticalCam: inputRef.current.tacticalCam,
          helmMode,
          navalDocked,
          canBoard: canBoardNow,
          playerShipHull: Math.round(pShip0?.hullHp ?? 0),
          playerShipMaxHull: Math.round(pShip0?.maxHullHp ?? 200),
          enemyShipHull: Math.round(eShip0?.hullHp ?? 0),
          enemyShipMaxHull: Math.round(eShip0?.maxHullHp ?? 200),
          windSpeed: windSpeedVal,
          powerCd: Number(powerAttackCooldown.toFixed(1)),
          dodgeCd: Number(dodgeCooldown.toFixed(1)),
          volleyCd: Number(volleyCooldown.toFixed(1)),
          hornCd: Number(hornCooldown.toFixed(1)),
          frenzyTimer: Number(frenzyTimer.toFixed(1)),
          calloutAr: calloutText,
          lastHitText,
          nearestEnemy: nearestEnemyHud,
          nearbyNpc: closestNpc,
        }));
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('wheel', onWheel);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('resize', onResize);
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
          else mesh.material.dispose();
        }
      });
      Object.values(textures).forEach((t) => t.dispose());
      renderer.dispose();
    };
  }, [context, settings.graphicsQuality, settings.cameraSensitivity, settings.combatDifficulty]);

  const handleJoystickMove = (clientX: number, clientY: number) => {
    const base = joyBaseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.42;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    inputRef.current.joyX = dx / maxR;
    inputRef.current.joyY = dy / maxR;
    if (joyKnobRef.current) {
      joyKnobRef.current.style.transform = `translate(${dx}px, ${dy}px)`;
    }
  };

  const resetJoystick = () => {
    inputRef.current.joyX = 0;
    inputRef.current.joyY = 0;
    if (joyKnobRef.current) {
      joyKnobRef.current.style.transform = `translate(0px, 0px)`;
    }
  };

  const showTouch =
    settings.touchControlsMode === 'always' ||
    (settings.touchControlsMode === 'auto' &&
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || window.innerWidth < 960));

  const modeLabelAr =
    context.mode === 'town'
      ? 'استكشاف المدينة'
      : context.mode === 'naval_battle'
      ? 'معركة بحرية واقتحام سفن'
      : context.mode === 'siege' && context.isNavalInvasion
      ? 'غزو وإنزال بحري على الساحل'
      : context.mode === 'siege'
      ? 'معركة حصار قلعة'
      : 'معركة ميدانية';

  return (
    <div className="fixed inset-0 z-50 w-full h-[100dvh] overflow-hidden bg-[#0b0d11] select-none">
      {/* Isolated WebGL Container */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Top Battle / Town Header HUD (Landscape-First Compact Bar) */}
      <div className="pointer-events-none absolute top-1.5 sm:top-2 inset-x-2 z-20 flex flex-wrap items-center justify-between gap-1.5 safe-area-hud">
        <div className="pointer-events-auto flex items-center gap-2.5 rounded-lg bg-[#0d1017]/92 border border-white/15 px-2.5 py-1 text-xs shadow-lg">
          <div className="hidden sm:block">
            <div className="text-[10px] text-[#9ba1ae] leading-tight">{modeLabelAr}</div>
            <div className="font-display text-sm font-bold text-[#f3ead3] leading-tight">{context.enemyNameAr}</div>
          </div>
          <div className="hidden sm:block h-5 w-px bg-white/10" />
          <div className="flex items-center gap-2.5 tabular-nums text-[11px]">
            <div className="flex flex-col gap-0.5 min-w-[68px] sm:min-w-[78px]">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[#9ba1ae]">دم</span>
                <span className="font-semibold text-emerald-400">
                  {Math.round(hudState.playerHp)}/{hudState.playerMaxHp}
                </span>
              </div>
              <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-emerald-400 transition-all"
                  style={{ width: `${Math.max(0, Math.min(100, (hudState.playerHp / Math.max(1, hudState.playerMaxHp)) * 100))}%` }}
                />
              </div>
            </div>
            {context.mode !== 'town' && (
              <div className="flex flex-col gap-0.5 min-w-[56px] sm:min-w-[66px]">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[#9ba1ae]">لياقة</span>
                  <span className="font-semibold text-amber-300">{hudState.playerStamina}%</span>
                </div>
                <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-amber-400 transition-all"
                    style={{ width: `${Math.max(0, Math.min(100, hudState.playerStamina))}%` }}
                  />
                </div>
              </div>
            )}
            {context.mode !== 'town' && (
              <>
                <div>
                  <span className="text-[#9ba1ae]">جيشك: </span>
                  <span className="font-semibold text-[#e6c15c]">{hudState.playerAlive}</span>
                  <span className="hidden md:inline text-[#9ba1ae]"> ({hudState.playerMorale}%)</span>
                </div>
                <div>
                  <span className="text-[#9ba1ae]">العدو: </span>
                  <span className="font-semibold text-rose-400">{hudState.enemyAlive}</span>
                  <span className="hidden md:inline text-[#9ba1ae]"> ({hudState.enemyMorale}%)</span>
                </div>
                {context.mode === 'siege' && (
                  <div>
                    <span className="text-[#9ba1ae]">البوابة: </span>
                    <span className="font-semibold text-amber-300">{hudState.gateHp}%</span>
                  </div>
                )}
                {context.mode === 'naval_battle' && (
                  <>
                    <div className="hidden sm:block">
                      <span className="text-[#9ba1ae]">سفينتك: </span>
                      <span className="font-semibold text-sky-300">
                        {hudState.playerShipHull}/{hudState.playerShipMaxHull}
                      </span>
                    </div>
                    <div className="hidden sm:block">
                      <span className="text-[#9ba1ae]">العدو: </span>
                      <span className="font-semibold text-amber-300">
                        {hudState.enemyShipHull}/{hudState.enemyShipMaxHull}
                      </span>
                    </div>
                    <div className="hidden md:flex items-center gap-1 text-sky-200">
                      <Wind className="w-3.5 h-3.5" />
                      <span>{hudState.windSpeed} عقدة</span>
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        </div>

        {/* Organized Top Action Controls: Separate Tactics Toggle, Camera, Retreat */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          {context.mode !== 'town' && !hudState.finished && (
            <button
              onClick={() => {
                setTacticsOpen((v) => !v);
                gameAudio.playClick();
              }}
              className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                tacticsOpen
                  ? 'bg-[#c89b3c] border-[#f5d16c] text-[#111318]'
                  : 'bg-[#171d28]/92 border-[#c89b3c]/45 text-[#f2cf78] hover:bg-[#232b3b]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>التكتيك</span>
            </button>
          )}

          {context.mode !== 'town' && (
            <button
              onClick={() => {
                inputRef.current.tacticalCam = !inputRef.current.tacticalCam;
                gameAudio.playClick();
              }}
              className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                hudState.tacticalCam
                  ? 'bg-[#c89b3c] border-[#f5d16c] text-[#111318]'
                  : 'bg-[#171d28]/92 border-white/15 text-[#ebe4d6] hover:bg-[#232b3b]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{hudState.tacticalCam ? 'منظور القائد' : 'كاميرا عليا'}</span>
            </button>
          )}

          {context.mode === 'town' ? (
            <button
              onClick={() => {
                gameAudio.playClick();
                onExitTown();
              }}
              className="flex items-center gap-1 rounded-lg bg-[#1c222e] hover:bg-[#272f40] border border-[#c89b3c]/50 px-2.5 py-1 text-[11px] font-semibold text-[#f3ead3] cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5 text-[#c89b3c]" />
              الخريطة
            </button>
          ) : (
            <button
              onClick={() => {
                inputRef.current.retreatQueued = true;
              }}
              className="flex items-center gap-1 rounded-lg bg-[#2a1515]/90 hover:bg-[#421f1f] border border-rose-500/40 px-2.5 py-1 text-[11px] font-semibold text-rose-200 cursor-pointer whitespace-nowrap"
            >
              <Flag className="w-3.5 h-3.5" />
              تراجع
            </button>
          )}
        </div>
      </div>

      {/* Lightweight Center-Top Combat Feedback */}
      {context.mode !== 'town' && !hudState.finished && (
        <div className="pointer-events-none absolute top-11 sm:top-13 inset-x-0 z-10 flex flex-col items-center gap-1 px-4">
          {hudState.nearestEnemy && (
            <div
              className={`rounded-lg bg-[#0d1017]/90 border px-3 py-1 flex items-center gap-2.5 text-[11px] shadow-md tabular-nums ${
                hudState.nearestEnemy.windingUp ? 'border-amber-400 text-amber-200' : 'border-rose-500/35'
              }`}
            >
              <span className="font-semibold text-rose-200">
                {hudState.nearestEnemy.labelAr}
                {hudState.nearestEnemy.windingUp ? ' · يستعد لضربة قاسية!' : ''}
              </span>
              <div className="w-20 h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-rose-500 transition-all"
                  style={{
                    width: `${Math.max(0, Math.min(100, (hudState.nearestEnemy.hp / Math.max(1, hudState.nearestEnemy.maxHp)) * 100))}%`,
                  }}
                />
              </div>
              <span className="text-[#9ba1ae]">{hudState.nearestEnemy.dist}م</span>
            </div>
          )}

          {hudState.counterReady && (
            <div className="rounded bg-amber-500/90 px-2.5 py-0.5 text-[11px] font-bold text-[#111318] shadow">
              هجوم مضاد جاهز (+45% ضرر)
            </div>
          )}

          {hudState.lastHitText && (
            <div className="rounded bg-amber-950/92 border border-amber-400/50 px-3 py-0.5 text-xs font-bold text-amber-200 shadow">
              {hudState.lastHitText}
            </div>
          )}

          {hudState.calloutAr && (
            <div className="rounded-lg bg-[#131822]/95 border border-[#c89b3c]/60 px-3 py-1 text-xs font-bold text-[#f5d16c] shadow-xl">
              {hudState.calloutAr}
            </div>
          )}
        </div>
      )}

      {/* Collapsible Landscape-Friendly Tactical Command Drawer */}
      {context.mode !== 'town' && tacticsOpen && !hudState.finished && (
        <aside
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute top-11 sm:top-13 left-2 sm:left-3 z-25 w-[min(94vw,540px)] max-h-[calc(100dvh-4.2rem)] overflow-y-auto rounded-xl bg-[#0d1017]/96 border border-[#c89b3c]/45 p-3 shadow-2xl flex flex-col gap-2.5"
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#e6c15c]">
              <Users className="w-4 h-4" />
              <span>لوحة القيادة والتكتيك العسكري</span>
            </div>
            <button
              onClick={() => setTacticsOpen(false)}
              className="p-1 rounded bg-white/5 hover:bg-white/15 text-[#c7c1b3] hover:text-white cursor-pointer"
              aria-label="إغلاق لوحة التكتيك"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="space-y-2">
              <div>
                <div className="text-[11px] font-semibold text-[#9ba1ae] mb-1">1. اختر الفرقة</div>
                <div className="grid grid-cols-5 gap-1">
                  {(
                    [
                      ['all', 'الكل'],
                      ['infantry', 'المشاة'],
                      ['archers', 'الرماة'],
                      ['cavalry', 'الفرسان'],
                      ['reserve', 'الاحتياط'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      onClick={() => setSelectedSquad(id)}
                      className={`px-1 py-1 rounded-md text-[10px] font-bold cursor-pointer whitespace-nowrap text-center ${
                        selectedSquad === id
                          ? 'bg-[#c89b3c] text-[#111318]'
                          : 'bg-[#171c26] text-[#c7c1b3] hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-semibold text-[#9ba1ae] mb-1 flex items-center gap-1">
                  <Shield className="w-3 h-3" /> 2. التشكيل القتالي
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {(Object.keys(FORMATION_LABELS) as FormationType[]).map((f) => (
                    <button
                      key={f}
                      onClick={() => applySquadCommand(f, undefined, undefined)}
                      className={`px-1.5 py-1 rounded-md text-[10px] font-semibold cursor-pointer whitespace-nowrap ${
                        activeFormation === f
                          ? 'bg-[#2a3447] text-[#f2cf78] border border-[#c89b3c]/60'
                          : 'bg-[#151922] text-[#9ba1ae] hover:text-white border border-white/5'
                      }`}
                    >
                      {FORMATION_LABELS[f]}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div>
                <div className="text-[11px] font-semibold text-[#9ba1ae] mb-1">3. الأوامر الميدانية</div>
                <div className="grid grid-cols-3 gap-1">
                  {(Object.keys(ORDER_LABELS) as SquadOrder[]).map((ord) => (
                    <button
                      key={ord}
                      onClick={() => applySquadCommand(undefined, ord, undefined)}
                      className={`px-1.5 py-1 rounded-md text-[10px] font-semibold cursor-pointer whitespace-nowrap ${
                        activeOrder === ord
                          ? 'bg-[#8d2c22] text-white border border-rose-400/50'
                          : 'bg-[#151922] text-[#9ba1ae] hover:text-white border border-white/5'
                      }`}
                    >
                      {ORDER_LABELS[ord]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-semibold text-[#9ba1ae] mb-1">4. نمط الاشتباك</div>
                <div className="grid grid-cols-3 gap-1">
                  {(Object.keys(STANCE_LABELS) as SquadStance[]).map((st) => (
                    <button
                      key={st}
                      onClick={() => applySquadCommand(undefined, undefined, st)}
                      className={`px-1.5 py-1 rounded-md text-[10px] font-semibold cursor-pointer whitespace-nowrap ${
                        activeStance === st
                          ? 'bg-sky-700 text-white'
                          : 'bg-[#151922] text-[#9ba1ae] hover:text-white border border-white/5'
                      }`}
                    >
                      {STANCE_LABELS[st]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <button
            onClick={() => setTacticsOpen(false)}
            className="w-full py-1.5 rounded-lg bg-[#1b2230] hover:bg-[#252e40] text-xs font-bold text-[#e6c15c] cursor-pointer"
          >
            إغلاق والعودة للقتال
          </button>
        </aside>
      )}

      {/* Town Mode Quick NPC Prompt */}
      {context.mode === 'town' && (
        <div className="pointer-events-none absolute top-14 inset-x-0 z-10 flex justify-center px-4">
          {hudState.nearbyNpc ? (
            <button
              onClick={() => onTownAction(hudState.nearbyNpc!.id)}
              className="pointer-events-auto flex items-center gap-2 rounded-lg bg-[#c89b3c] hover:bg-[#d8ad4c] px-4 py-2 text-xs sm:text-sm font-bold text-[#14171e] shadow-xl cursor-pointer"
            >
              <MessageSquare className="w-4 h-4" />
              تحدث مع {hudState.nearbyNpc.labelAr} ({hudState.nearbyNpc.roleAr}) [F]
            </button>
          ) : (
            <div className="rounded-lg bg-[#0d1017]/80 border border-white/10 px-3 py-1 text-[11px] text-[#c7c1b3]">
              اقترب من أحد الشخصيات في الساحة للتجارة أو التجنيد · WASD للحركة · R للحصان
            </div>
          )}
        </div>
      )}

      {/* Town Quick Shortcuts in Bottom Dock */}
      {context.mode === 'town' && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className={`absolute bottom-2.5 z-10 flex flex-wrap items-center justify-center gap-1.5 rounded-xl bg-[#0d1017]/92 border border-white/15 px-3 py-1.5 shadow-xl ${
            showTouch ? 'right-3 max-w-[calc(100vw-8.5rem)]' : 'left-1/2 -translate-x-1/2 max-w-[95vw]'
          }`}
        >
          <button
            onClick={() => onTownAction('trade')}
            className="px-3 py-1.5 rounded-lg bg-[#1b202b] hover:bg-[#272f3f] text-xs font-semibold text-[#ebe4d6] cursor-pointer whitespace-nowrap"
          >
            السوق والتجارة
          </button>
          <button
            onClick={() => onTownAction('recruit')}
            className="px-3 py-1.5 rounded-lg bg-[#1b202b] hover:bg-[#272f3f] text-xs font-semibold text-[#ebe4d6] cursor-pointer whitespace-nowrap"
          >
            الحامية والتجنيد
          </button>
          <button
            onClick={() => onTownAction('companions')}
            className="px-3 py-1.5 rounded-lg bg-[#1b202b] hover:bg-[#272f3f] text-xs font-semibold text-[#ebe4d6] cursor-pointer whitespace-nowrap"
          >
            الحانة والمرافقون
          </button>
          <button
            onClick={() => onTownAction('smith')}
            className="px-3 py-1.5 rounded-lg bg-[#1b202b] hover:bg-[#272f3f] text-xs font-semibold text-[#ebe4d6] cursor-pointer whitespace-nowrap"
          >
            الحداد والاصطبل
          </button>
          <button
            onClick={() => onTownAction('talk_lord')}
            className="px-3 py-1.5 rounded-lg bg-[#1b202b] hover:bg-[#272f3f] text-xs font-semibold text-[#ebe4d6] cursor-pointer whitespace-nowrap"
          >
            قاعة الحاكم
          </button>
          {onOpenInventory && (
            <button
              onClick={onOpenInventory}
              className="px-3 py-1.5 rounded-lg bg-[#c89b3c] hover:bg-[#d8ab4c] text-xs font-bold text-[#111318] flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Backpack className="w-3.5 h-3.5" />
              الإنفنتوري
            </button>
          )}
          <button
            onClick={() => (inputRef.current.toggleMountQueued = true)}
            className="px-3 py-1.5 rounded-lg bg-[#c89b3c]/20 border border-[#c89b3c]/40 text-xs font-semibold text-[#f1d382] cursor-pointer whitespace-nowrap"
          >
            {hudState.mounted ? 'ترجّل [R]' : 'اركب الحصان [R]'}
          </button>
        </div>
      )}

      {/* Bottom-Left: Landscape-Sized Movement Joystick OR Minimal Keyboard Hint */}
      {!hudState.finished && (
        showTouch ? (
          <div
            ref={joyBaseRef}
            onPointerDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => {
              e.stopPropagation();
              handleJoystickMove(e.touches[0].clientX, e.touches[0].clientY);
            }}
            onTouchMove={(e) => {
              e.preventDefault();
              e.stopPropagation();
              handleJoystickMove(e.touches[0].clientX, e.touches[0].clientY);
            }}
            onTouchEnd={(e) => {
              e.stopPropagation();
              resetJoystick();
            }}
            className="absolute bottom-2.5 left-2.5 sm:bottom-4 sm:left-4 z-20 w-21 h-21 sm:w-26 sm:h-26 rounded-full bg-black/45 border border-white/25 flex items-center justify-center touch-none shadow-lg"
          >
            <div
              ref={joyKnobRef}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#c89b3c]/90 border border-white/40 shadow-lg"
            />
          </div>
        ) : context.mode !== 'town' ? (
          <div className="pointer-events-none hidden md:flex items-center gap-2 absolute bottom-2.5 left-2.5 z-10 rounded-lg bg-[#0d1017]/80 border border-white/10 px-3 py-1 text-[11px] text-[#b8b2a4]">
            <span>WASD حركة</span>
            <span>·</span>
            <span>Shift صد/باري</span>
            <span>·</span>
            <span>X مراوغة</span>
            <span>·</span>
            <span>Space هجوم</span>
            <span>·</span>
            <span>C كاسحة</span>
          </div>
        ) : null
      )}

      {/* Bottom-Right: Landscape-Ergonomic Skill Combat Cluster */}
      {context.mode !== 'town' && !hudState.finished && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute bottom-2.5 right-2.5 sm:bottom-4 sm:right-4 z-20 flex flex-col items-end gap-1.5 tabular-nums safe-area-hud"
        >
          {/* Bannerlord Quick Tactical Squad Orders Row */}
          <div className="flex flex-wrap justify-end items-center gap-1 bg-[#0d1017]/95 p-1.5 rounded-xl border border-[#c89b3c]/40 shadow-xl">
            <span className="text-[10px] text-[#c89b3c] font-bold px-1">أوامر Bannerlord:</span>
            <button
              onClick={() => applySquadCommand(undefined, 'charge', undefined)}
              className="px-2 py-1 rounded bg-rose-800 hover:bg-rose-700 text-white font-bold text-[10px] cursor-pointer shadow"
            >
              هجوم (F3)
            </button>
            <button
              onClick={() => applySquadCommand(undefined, 'advance', undefined)}
              className="px-2 py-1 rounded bg-amber-700 hover:bg-amber-600 text-white font-bold text-[10px] cursor-pointer shadow"
            >
              تقدم (F5)
            </button>
            <button
              onClick={() => applySquadCommand(undefined, 'hold', undefined)}
              className="px-2 py-1 rounded bg-sky-800 hover:bg-sky-700 text-white font-bold text-[10px] cursor-pointer shadow"
            >
              ثبات (F1)
            </button>
            <button
              onClick={() => applySquadCommand(undefined, undefined, 'defensive')}
              className="px-2 py-1 rounded bg-[#1a2230] hover:bg-[#253046] text-[#e2b857] font-bold text-[10px] cursor-pointer shadow border border-[#c89b3c]/40"
            >
              حائط دروع
            </button>
          </div>

          {/* Secondary Commander, Naval Helm & Mount Row */}
          <div className="flex flex-wrap justify-end items-center gap-1">
            {context.mode === 'naval_battle' && !hudState.navalDocked && (
              <>
                <button
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    inputRef.current.toggleHelmQueued = true;
                  }}
                  className={`flex items-center gap-1 px-2 py-1 rounded-lg border font-semibold text-[10px] sm:text-[11px] cursor-pointer shadow-md whitespace-nowrap ${
                    hudState.helmMode
                      ? 'bg-sky-700 border-sky-400 text-white'
                      : 'bg-[#141923]/92 border-[#c89b3c]/45 text-[#f3ead3]'
                  }`}
                >
                  <Compass className="w-3.5 h-3.5" />
                  {hudState.helmMode ? 'تفويض القبطان' : 'قيادة الدفة'}
                </button>
                {hudState.canBoard && (
                  <button
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      inputRef.current.boardShipQueued = true;
                    }}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 border border-amber-300 text-[#111318] font-bold text-[10px] sm:text-[11px] cursor-pointer shadow-lg whitespace-nowrap"
                  >
                    <Anchor className="w-3.5 h-3.5" />
                    صعود واقتحام
                  </button>
                )}
              </>
            )}
            {context.mode !== 'naval_battle' && (
              <button
                onPointerDown={(e) => {
                  e.stopPropagation();
                  inputRef.current.toggleMountQueued = true;
                }}
                className="px-2 py-1 rounded-lg bg-[#141923]/92 hover:bg-[#1f2636] border border-[#c89b3c]/45 text-[#f3ead3] font-semibold text-[10px] sm:text-[11px] cursor-pointer shadow-md whitespace-nowrap"
              >
                {hudState.mounted ? 'ترجّل' : 'حصان'}
              </button>
            )}
            <button
              onPointerDown={(e) => {
                e.stopPropagation();
                inputRef.current.volleyQueued = true;
              }}
              disabled={hudState.volleyCd > 0}
              className="flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-800/90 hover:bg-emerald-700 disabled:opacity-45 border border-white/15 text-white font-semibold text-[10px] sm:text-[11px] cursor-pointer shadow-md whitespace-nowrap"
            >
              <Crosshair className="w-3.5 h-3.5" />
              {hudState.volleyCd > 0 ? `${hudState.volleyCd}ث` : context.mode === 'naval_battle' ? 'قصف' : 'وابل'}
            </button>
            <button
              onPointerDown={(e) => {
                e.stopPropagation();
                inputRef.current.rallyHornQueued = true;
              }}
              disabled={hudState.hornCd > 0}
              className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[#c89b3c] hover:bg-[#d8ab4a] disabled:opacity-45 border border-[#f5d16c]/50 text-[#111318] font-bold text-[10px] sm:text-[11px] cursor-pointer shadow-md whitespace-nowrap"
            >
              <Megaphone className="w-3.5 h-3.5" />
              {hudState.hornCd > 0 ? `${hudState.hornCd}ث` : 'نفير'}
            </button>
          </div>

          {/* Primary Melee Combat Cluster (Cleave + Dodge + Shield/Parry + Strike) */}
          <div className="flex items-end gap-1.5 sm:gap-2">
            <button
              onPointerDown={(e) => {
                e.stopPropagation();
                inputRef.current.powerAttackQueued = true;
              }}
              disabled={hudState.powerCd > 0}
              className="w-11 h-11 sm:w-13 sm:h-13 rounded-full bg-amber-700/92 hover:bg-amber-600 disabled:opacity-45 border border-white/25 text-white font-bold text-[10px] flex flex-col items-center justify-center shadow-lg cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>{hudState.powerCd > 0 ? `${hudState.powerCd}ث` : 'كاسحة'}</span>
            </button>

            <button
              onPointerDown={(e) => {
                e.stopPropagation();
                inputRef.current.dodgeQueued = true;
              }}
              disabled={hudState.dodgeCd > 0}
              className="w-11 h-11 sm:w-13 sm:h-13 rounded-full bg-[#1e293b]/92 hover:bg-[#2a3a52] disabled:opacity-45 border border-emerald-400/40 text-emerald-200 font-bold text-[10px] flex flex-col items-center justify-center shadow-lg cursor-pointer"
            >
              <Footprints className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>{hudState.dodgeCd > 0 ? `${hudState.dodgeCd}ث` : 'مراوغة'}</span>
            </button>

            <button
              onPointerDown={(e) => {
                e.stopPropagation();
                inputRef.current.shieldHold = !inputRef.current.shieldHold;
              }}
              className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full border text-white font-bold text-[10px] sm:text-[11px] flex flex-col items-center justify-center shadow-lg cursor-pointer ${
                hudState.parryFlash
                  ? 'bg-amber-500 border-amber-200 text-[#111318]'
                  : hudState.shieldBlocking
                  ? 'bg-sky-600 border-sky-300'
                  : 'bg-[#1b2230]/92 hover:bg-[#273145] border-white/25'
              }`}
            >
              <Shield className="w-4 h-4" />
              <span>{hudState.shieldBlocking ? 'صد' : 'درع'}</span>
            </button>

            <button
              onPointerDown={(e) => {
                e.stopPropagation();
                inputRef.current.attackQueued = true;
              }}
              className={`w-14 h-14 sm:w-17 sm:h-17 rounded-full active:scale-95 border-2 text-white font-bold text-xs flex flex-col items-center justify-center shadow-xl cursor-pointer transition-transform ${
                hudState.counterReady
                  ? 'bg-amber-600 hover:bg-amber-500 border-amber-200 text-[#111318]'
                  : 'bg-rose-700/95 hover:bg-rose-600 border-rose-300/45'
              }`}
            >
              <Sword className="w-5 h-5 sm:w-6 sm:h-6" />
              <span>{hudState.counterReady ? 'مضاد!' : 'هجوم'}</span>
            </button>
          </div>
        </div>
      )}

      {isDeployingPhase && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/70 p-4 font-sans text-right rtl">
          <div className="w-full max-w-lg rounded-2xl bg-[#131720] border border-[#c89b3c]/60 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <span className="text-xs text-[#c89b3c] font-bold">مرحلة التفتيش والترتيب الميداني · Bannerlord Deployment</span>
                <h2 className="font-display text-xl font-bold text-white">ترتيب تشكيلات الجيش في ساحة المعركة</h2>
              </div>
              <button
                onClick={() => {
                  gameAudio.playWarHorn();
                  setIsDeployingPhase(false);
                }}
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 cursor-pointer text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-[#c7c1b3] leading-relaxed">
              جنودك مصطفون أمامك في ساحة المعركة ثلاثية الأبعاد. يمكنك تفقد الميدان وترتيب تشكيلاتهم أو إطلاق بوق الحرب والبدء فوراً!
            </p>

            <button
              onClick={() => {
                gameAudio.playWarHorn();
                setIsDeployingPhase(false);
              }}
              className="w-full py-3.5 rounded-xl bg-[#c89b3c] hover:bg-[#d8ab4a] text-[#111318] font-bold text-sm cursor-pointer shadow-xl flex items-center justify-center gap-2"
            >
              <Megaphone className="w-4 h-4" />
              <span>إطلاق بوق الحرب وبدء المعركة (Start Battle!)</span>
            </button>
          </div>
        </div>
      )}

      {/* Post-Battle Summary Modal */}
      {hudState.finished && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/80 p-3">
          <div className="w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-xl bg-[#131720] border border-[#c89b3c]/40 p-5 sm:p-6 shadow-2xl">
            <h2
              className={`font-display text-3xl font-bold mb-2 ${
                hudState.finished.victory ? 'text-[#e5bc5b]' : 'text-rose-400'
              }`}
            >
              {hudState.finished.victory ? 'نصر ساحق في الميدان!' : 'هزيمة وتراجع تكتيكي'}
            </h2>
            <p className="text-sm text-[#a6acb8] mb-5">
              {hudState.finished.victory
                ? context.mode === 'siege'
                  ? `سقطت حامية ${context.enemyNameAr} واستسلمت الحصون لرايتك.`
                  : context.mode === 'naval_battle'
                  ? `تم الاستيلاء على سفن ${context.enemyNameAr} وإغراق أسطولهم!`
                  : `انكسر صف ${context.enemyNameAr} وفرّ من تبقى من جنده.`
                : 'تراجعت قواتك لتعيد تنظيم صفوفها وعلاج الجرحى.'}
            </p>

            <div className="grid grid-cols-2 gap-3 text-sm mb-6 tabular-nums">
              <div className="rounded-lg bg-[#1a1f2b] p-3 border border-white/5">
                <div className="text-xs text-[#9ba1ae]">خسائر العدو</div>
                <div className="text-lg font-bold text-rose-400">{hudState.finished.enemyCasualties} جندي</div>
              </div>
              <div className="rounded-lg bg-[#1a1f2b] p-3 border border-white/5">
                <div className="text-xs text-[#9ba1ae]">الغنائم</div>
                <div className="text-lg font-bold text-[#e5bc5b]">+{hudState.finished.lootGold} دينار</div>
              </div>
              <div className="rounded-lg bg-[#1a1f2b] p-3 border border-white/5">
                <div className="text-xs text-[#9ba1ae]">الأسرى والمؤن</div>
                <div className="text-base font-semibold text-[#ebe4d6]">
                  {hudState.finished.prisonersCaptured} أسير · +{hudState.finished.lootFood} طعام
                </div>
              </div>
              <div className="rounded-lg bg-[#1a1f2b] p-3 border border-white/5">
                <div className="text-xs text-[#9ba1ae]">الشهرة المكتسبة</div>
                <div className="text-base font-semibold text-emerald-400">+{hudState.finished.renownGained} شهرة</div>
              </div>
              {hudState.finished.capturedShips && hudState.finished.capturedShips.length > 0 && (
                <div className="col-span-2 rounded-lg bg-[#0d1f2e] p-3 border border-sky-400/35 flex items-center gap-2">
                  <Ship className="w-4 h-4 text-sky-400 shrink-0" />
                  <span className="text-sm font-bold text-sky-200">
                    تم الاستيلاء على {hudState.finished.capturedShips.length} سفينة وإضافتها لأسطولك!
                  </span>
                </div>
              )}
              {hudState.finished.bountyEarned ? (
                <div className="col-span-2 rounded-lg bg-amber-950/50 p-3 border border-amber-400/35 text-sm font-bold text-amber-200">
                  مكافأة القضاء على القراصنة / المخبأ: +{hudState.finished.bountyEarned} دينار
                </div>
              ) : null}
            </div>

            <button
              onClick={() => {
                const res = hudState.finished!;
                onBattleEnd(res);
              }}
              className="w-full py-3 rounded-lg bg-[#c89b3c] hover:bg-[#d6aa4a] text-[#111318] font-bold text-sm cursor-pointer"
            >
              متابعة الحملة على الخريطة
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
