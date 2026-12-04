import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  armyPowerScore,
  isPointAtSea,
  totalArmyCount,
  totalFleetCapacity,
  totalFleetShips,
} from '../data/worldData';
import { gameAudio } from '../engine/audio';
import {
  buildBorderOverlayGeometry,
  buildCampaignClouds,
  buildCampaignTerrainGeometry,
  buildHideoutMapModel,
  buildMapArmyToken,
  buildSettlementMapModel,
  buildShipwreckMapModel,
  createTerrainGrainTexture,
  drawTerritoryCanvas,
  MAP_RIVERS,
  MAP_SEA_LANES,
  MAP_TRADE_ROUTES,
  mapTerrainHeight,
  mapToWorldX,
  mapToWorldZ,
  SettlementVisualNode,
  worldToMapX,
  worldToMapY,
} from '../engine/threeMapEngine';
import { createProceduralTextures, createSkyDomeMesh } from '../engine/threeModels';
import { GameWorldState, Hideout, KingdomId, Lord, Settlement, Shipwreck, WorldParty } from '../types/game';
import {
  Anchor,
  Backpack,
  Ban,
  Castle,
  Compass,
  Crosshair,
  Crown,
  Layers,
  Minus,
  Package,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Shield,
  Ship,
  ShoppingBag,
  Skull,
  Sparkles,
  Sword,
  Tent,
  Users,
  Wind,
} from 'lucide-react';

interface CampaignMapProps {
  world: GameWorldState;
  onSetSpeed: (speed: 0 | 1 | 2 | 4) => void;
  onMoveToPoint: (x: number, y: number, settlementId?: string | null) => void;
  onEnterTown: (settlementId: string) => void;
  onOpenMarket: (settlementId: string) => void;
  onOpenRecruit: (settlementId: string) => void;
  onOpenPort: (settlementId: string) => void;
  onOpenInventory?: (settlementId?: string | null, initialView?: 'bag' | 'market' | 'stash') => void;
  onOpenLordHall?: (lordId?: string | null, settlementId?: string | null) => void;
  onStartSiege: (settlementId: string) => void;
  onStartNavalInvasion: (settlementId: string) => void;
  onDefendSiege: (settlementId: string) => void;
  onAttackParty: (partyId: string) => void;
  onEngageLord: (lordId: string) => void;
  onRaidHideout: (hideoutId: string) => void;
  onSalvageWreck: (wreckId: string) => void;
  onToggleBlockade: (settlementId: string) => void;
  onExploreIsland: (settlementId: string) => void;
  onRestCamp: () => void;
}

const _projVec = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _tmpCol = new THREE.Color();

export const CampaignMap: React.FC<CampaignMapProps> = ({
  world,
  onSetSpeed,
  onMoveToPoint,
  onEnterTown,
  onOpenMarket,
  onOpenRecruit,
  onOpenPort,
  onOpenInventory,
  onOpenLordHall,
  onStartSiege,
  onStartNavalInvasion,
  onDefendSiege,
  onAttackParty,
  onEngageLord,
  onRaidHideout,
  onSalvageWreck,
  onToggleBlockade,
  onExploreIsland,
  onRestCamp,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelLayerRef = useRef<HTMLDivElement | null>(null);

  const [selectedSettlementId, setSelectedSettlementId] = useState<string | null>(null);
  const [selectedPartyId, setSelectedPartyId] = useState<string | null>(null);
  const [selectedLordId, setSelectedLordId] = useState<string | null>(null);
  const [selectedHideoutId, setSelectedHideoutId] = useState<string | null>(null);
  const [selectedWreckId, setSelectedWreckId] = useState<string | null>(null);
  const [showBorders, setShowBorders] = useState(true);
  const [seaWarning, setSeaWarning] = useState(false);

  // Latest state & callbacks inside refs so 3D WebGL scene mounts once cleanly
  const worldRef = useRef(world);
  worldRef.current = world;
  const showBordersRef = useRef(showBorders);
  showBordersRef.current = showBorders;
  const selectedIdRef = useRef(selectedSettlementId);
  selectedIdRef.current = selectedSettlementId;

  const callbacksRef = useRef({ onMoveToPoint, onSetSpeed });
  callbacksRef.current = { onMoveToPoint, onSetSpeed };

  const cameraActionRef = useRef<{
    zoomDelta: number;
    focusPlayer: boolean;
    resetView: boolean;
  }>({ zoomDelta: 0, focusPlayer: false, resetView: false });

  useEffect(() => {
    const container = mountRef.current;
    const labelLayer = labelLayerRef.current;
    if (!container || !labelLayer) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    // Software WebGL guard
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
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.8));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const skyColor = 0x162b3d;
    scene.background = new THREE.Color(skyColor);
    scene.fog = new THREE.FogExp2(skyColor, 0.0022);

    const camera = new THREE.PerspectiveCamera(44, width / height, 1, 550);
    const startPlayer = worldRef.current.player;
    const px0 = mapToWorldX(startPlayer.x);
    const pz0 = mapToWorldZ(startPlayer.y);
    camera.position.set(px0, 74, pz0 + 68);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(px0, 2, pz0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.screenSpacePanning = false;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = 1.08;
    controls.minDistance = 26;
    controls.maxDistance = 178;
    controls.panSpeed = 1.25;
    controls.rotateSpeed = 0.65;
    controls.mouseButtons = {
      LEFT: THREE.MOUSE.PAN,
      MIDDLE: THREE.MOUSE.DOLLY,
      RIGHT: THREE.MOUSE.ROTATE,
    };
    controls.touches = {
      ONE: THREE.TOUCH.PAN,
      TWO: THREE.TOUCH.DOLLY_ROTATE,
    };
    controls.update();

    // 3-Point Warm Sun / Cool Sky Lighting
    const hemi = new THREE.HemisphereLight(0xa3c9e8, 0x3b3529, 0.85);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff1d6, 1.65);
    sun.position.set(85, 125, 70);
    sun.castShadow = !isSoftwareGl;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    sun.shadow.camera.left = -135;
    sun.shadow.camera.right = 135;
    sun.shadow.camera.top = 105;
    sun.shadow.camera.bottom = -105;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    scene.add(sun);

    const rim = new THREE.DirectionalLight(0x78a9d6, 0.45);
    rim.position.set(-90, 50, -85);
    scene.add(rim);

    // Procedural Textures
    const textures = createProceduralTextures(renderer.capabilities.getMaxAnisotropy());
    const grainTex = createTerrainGrainTexture(renderer.capabilities.getMaxAnisotropy());

    const skyDome = createSkyDomeMesh();
    scene.add(skyDome.mesh);

    const cloudsGroup = buildCampaignClouds();
    scene.add(cloudsGroup);

    // 1. 3D Continental Terrain Heightfield Mesh
    const terrainGeo = buildCampaignTerrainGeometry();
    const terrainMat = new THREE.MeshStandardMaterial({
      map: grainTex,
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.04,
    });
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    terrainMesh.receiveShadow = true;
    scene.add(terrainMesh);

    // 2. Animated Ocean Plane at y = 0 with Specular Bump Sheen
    const oceanGeo = new THREE.PlaneGeometry(540, 420, 1, 1);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanMat = new THREE.MeshStandardMaterial({
      map: textures.water,
      bumpMap: textures.waterBump,
      bumpScale: 0.12,
      color: 0x1e658f,
      roughness: 0.2,
      metalness: 0.28,
      transparent: true,
      opacity: 0.92,
    });
    const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    oceanMesh.position.y = 0;
    oceanMesh.receiveShadow = true;
    scene.add(oceanMesh);

    // 3. Dynamic Political Territory Borders Overlay Mesh
    const borderCanvas = document.createElement('canvas');
    borderCanvas.width = 280;
    borderCanvas.height = 196;
    const borderTex = new THREE.CanvasTexture(borderCanvas);
    borderTex.colorSpace = THREE.SRGBColorSpace;
    borderTex.minFilter = THREE.LinearFilter;
    borderTex.magFilter = THREE.LinearFilter;
    const borderGeo = buildBorderOverlayGeometry();
    const borderMat = new THREE.MeshBasicMaterial({
      map: borderTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const borderMesh = new THREE.Mesh(borderGeo, borderMat);
    scene.add(borderMesh);

    let lastOwnershipSig = '';
    const syncTerritoryBorders = (force = false) => {
      const w = worldRef.current;
      const sig = Object.values(w.settlements)
        .map((s) => `${s.id}:${s.kingdomId}`)
        .join('|');
      if (force || sig !== lastOwnershipSig) {
        lastOwnershipSig = sig;
        drawTerritoryCanvas(borderCanvas, w.settlements, w.kingdoms);
        borderTex.needsUpdate = true;
      }
    };
    syncTerritoryBorders(true);

    // 4. 3D Shimmering Rivers & Lakes
    const riverMat = new THREE.MeshStandardMaterial({
      color: 0x2679a6,
      roughness: 0.2,
      metalness: 0.25,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    MAP_RIVERS.forEach((pts) => {
      const vecs = pts.map(([mx, my]) => new THREE.Vector3(mapToWorldX(mx), Math.max(0.22, mapTerrainHeight(mx, my) + 0.12), mapToWorldZ(my)));
      const curve = new THREE.CatmullRomCurve3(vecs);
      const rGeo = new THREE.TubeGeometry(curve, 44, 0.55, 6, false);
      rGeo.scale(1, 0.18, 1);
      const rMesh = new THREE.Mesh(rGeo, riverMat);
      scene.add(rMesh);
    });

    // Central Lake & Oasis Pool
    const lake = new THREE.Mesh(new THREE.CircleGeometry(4.2, 20), riverMat);
    lake.rotation.x = -Math.PI / 2;
    lake.position.set(mapToWorldX(492), mapTerrainHeight(492, 330) + 0.16, mapToWorldZ(330));
    const oasis = new THREE.Mesh(new THREE.CircleGeometry(2.4, 16), riverMat);
    oasis.rotation.x = -Math.PI / 2;
    oasis.position.set(mapToWorldX(578), mapTerrainHeight(578, 575) + 0.16, mapToWorldZ(575));
    scene.add(lake, oasis);

    // 5. 3D Trade Roads & Sea Lanes
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x7c6443, roughness: 0.95 });
    MAP_TRADE_ROUTES.forEach(([aId, bId]) => {
      const a = worldRef.current.settlements[aId];
      const b = worldRef.current.settlements[bId];
      if (!a || !b) return;
      const pts: THREE.Vector3[] = [];
      const steps = 14;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const mx = THREE.MathUtils.lerp(a.x, b.x, t);
        const my = THREE.MathUtils.lerp(a.y, b.y, t);
        pts.push(new THREE.Vector3(mapToWorldX(mx), Math.max(0.45, mapTerrainHeight(mx, my) + 0.08), mapToWorldZ(my)));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.34, 4, false), roadMat);
      tube.scale.y = 0.2;
      scene.add(tube);
    });

    const seaLaneMat = new THREE.LineDashedMaterial({ color: 0x6ad0f5, dashSize: 2.2, gapSize: 1.8, transparent: true, opacity: 0.55 });
    MAP_SEA_LANES.forEach((lane) => {
      const pts = lane.map(([mx, my]) => new THREE.Vector3(mapToWorldX(mx), 0.18, mapToWorldZ(my)));
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const line = new THREE.Line(geo, seaLaneMat);
      line.computeLineDistances();
      scene.add(line);
    });

    // 6. Instanced Dense Forests, Mountain Crags & Desert Palms
    const forestCenters: Array<[number, number, number]> = [
      [255, 455, 160], // Sylvaria dense woods
      [330, 420, 90],
      [205, 315, 75], // Valoria groves
      [420, 230, 75], // Northern pine valleys
      [540, 150, 65],
      [68, 215, 22], // Pearl Isle trees
      [926, 495, 22], // Emerald Isle woods
      [185, 626, 16], // Smuggler Haven palms
    ];
    const treePositions: Array<[number, number, number, boolean]> = [];
    forestCenters.forEach(([cx, cy, count]) => {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const r = Math.random() * (cx === 68 || cx === 926 || cx === 185 ? 20 : 72);
        const mx = cx + Math.cos(ang) * r;
        const my = cy + Math.sin(ang) * r;
        if (isPointAtSea(mx, my)) continue;
        const h = mapTerrainHeight(mx, my);
        if (h < 0.7 || h > 5.2) continue;
        // Keep away from city plazas
        let nearSet = false;
        for (const s of Object.values(worldRef.current.settlements)) {
          if (Math.hypot(s.x - mx, s.y - my) < 16) {
            nearSet = true;
            break;
          }
        }
        if (!nearSet) {
          treePositions.push([mx, h, my, my < 200]);
        }
      }
    });

    if (treePositions.length > 0) {
      const tTrunkGeo = new THREE.CylinderGeometry(0.12, 0.18, 0.95, 5);
      tTrunkGeo.translate(0, 0.45, 0);
      const tCrownGeo = new THREE.ConeGeometry(0.68, 1.8, 6);
      tCrownGeo.translate(0, 1.45, 0);
      const trunks = new THREE.InstancedMesh(
        tTrunkGeo,
        new THREE.MeshStandardMaterial({ color: 0x4b331d, roughness: 0.9 }),
        treePositions.length
      );
      const crowns = new THREE.InstancedMesh(
        tCrownGeo,
        new THREE.MeshStandardMaterial({ roughness: 0.85 }),
        treePositions.length
      );
      treePositions.forEach(([mx, h, my, snowy], i) => {
        const sc = 0.72 + Math.random() * 0.52;
        _dummy.position.set(mapToWorldX(mx), h, mapToWorldZ(my));
        _dummy.scale.setScalar(sc);
        _dummy.rotation.y = Math.random() * Math.PI * 2;
        _dummy.updateMatrix();
        trunks.setMatrixAt(i, _dummy.matrix);
        crowns.setMatrixAt(i, _dummy.matrix);
        _tmpCol.setHSL(snowy ? 0.43 : 0.31 + Math.random() * 0.05, snowy ? 0.25 : 0.42, snowy ? 0.28 : 0.2 + Math.random() * 0.08);
        crowns.setColorAt(i, _tmpCol);
      });
      trunks.computeBoundingSphere();
      crowns.computeBoundingSphere();
      scene.add(trunks, crowns);
    }

    // Jagged Alpine Rock Crags across Northern & NE Mountain Ranges
    const cragPositions: Array<[number, number, number]> = [];
    for (let i = 0; i < 110; i++) {
      const mx = i < 45 ? 320 + Math.random() * 290 : 625 + Math.random() * 235;
      const my = i < 45 ? 80 + Math.random() * 95 : 125 + Math.random() * 140;
      if (isPointAtSea(mx, my)) continue;
      const h = mapTerrainHeight(mx, my);
      if (h > 3.2) cragPositions.push([mx, h, my]);
    }
    if (cragPositions.length > 0) {
      const cragGeo = new THREE.ConeGeometry(1.7, 3.6, 5);
      cragGeo.translate(0, 1.3, 0);
      const crags = new THREE.InstancedMesh(
        cragGeo,
        new THREE.MeshStandardMaterial({ roughness: 0.92 }),
        cragPositions.length
      );
      cragPositions.forEach(([mx, h, my], i) => {
        const sc = 0.7 + Math.random() * 1.1;
        _dummy.position.set(mapToWorldX(mx), h - 0.3, mapToWorldZ(my));
        _dummy.scale.set(sc, sc * (0.9 + Math.random() * 0.7), sc);
        _dummy.rotation.y = Math.random() * Math.PI;
        _dummy.updateMatrix();
        crags.setMatrixAt(i, _dummy.matrix);
        _tmpCol.setHex(h > 6.5 ? 0xdbe6f0 : 0x5c6069);
        crags.setColorAt(i, _tmpCol);
      });
      crags.computeBoundingSphere();
      scene.add(crags);
    }

    // 7. Build 3D Settlement Models & Hitboxes
    const settlementNodes = new Map<string, SettlementVisualNode>();
    const pickableObjects: THREE.Object3D[] = [];
    const settlementLabelEls = new Map<string, HTMLDivElement>();

    Object.values(worldRef.current.settlements).forEach((s) => {
      const k = worldRef.current.kingdoms[s.kingdomId];
      const node = buildSettlementMapModel(
        s,
        k?.color || '#888888',
        k?.secondaryColor || '#ffffff',
        textures.stone,
        textures.wood
      );
      scene.add(node.group);
      settlementNodes.set(s.id, node);
      pickableObjects.push(node.hitBox);

      const div = document.createElement('div');
      div.className = 'absolute top-0 left-0 pointer-events-none select-none flex items-center gap-1.5 px-1.5 py-0.5 rounded bg-[#0c1119]/85 border border-white/15 shadow text-[10px] font-bold text-[#f3ead3] whitespace-nowrap';
      div.style.transform = 'translate(-9999px, -9999px)';
      div.innerHTML = `<span class="inline-block w-2 h-2 rounded-xs shrink-0" style="background:${k?.color || '#888'}"></span><span>${s.nameAr}</span>`;
      labelLayer.appendChild(div);
      settlementLabelEls.set(s.id, div);
    });

    // Selection Ring on Selected Settlement
    const selectRing = new THREE.Mesh(
      new THREE.RingGeometry(3.6, 4.35, 28),
      new THREE.MeshBasicMaterial({ color: 0xf5d16c, side: THREE.DoubleSide })
    );
    selectRing.rotation.x = -Math.PI / 2;
    selectRing.visible = false;
    scene.add(selectRing);

    // 8. Dynamic Moving Tokens: Player (Land & Ship), Lords, Parties (Caravans/Bandits/Pirates/Fleets)
    const playerLandToken = buildMapArmyToken(
      'player',
      startPlayer.banner.primaryColor,
      startPlayer.banner.secondaryColor,
      true
    );
    const playerShipToken = buildMapArmyToken(
      'ship',
      startPlayer.banner.primaryColor,
      startPlayer.banner.secondaryColor,
      true
    );
    scene.add(playerLandToken, playerShipToken);

    const playerLabelEl = document.createElement('div');
    playerLabelEl.className =
      'absolute top-0 left-0 pointer-events-none select-none px-1.5 py-0.5 rounded bg-[#1a1509]/92 border border-[#f5d16c]/70 text-[10px] font-bold text-[#f5d16c] whitespace-nowrap shadow';
    labelLayer.appendChild(playerLabelEl);

    // Destination Line + Target Ring for Player
    const travelLineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    const travelLineMat = new THREE.LineDashedMaterial({ color: 0xf5d16c, dashSize: 1.5, gapSize: 1.0 });
    const travelLine = new THREE.Line(travelLineGeo, travelLineMat);
    travelLine.visible = false;
    scene.add(travelLine);

    const destMarker = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.35, 18),
      new THREE.MeshBasicMaterial({ color: 0xf5d16c, side: THREE.DoubleSide })
    );
    destMarker.rotation.x = -Math.PI / 2;
    destMarker.visible = false;
    scene.add(destMarker);

    // Lord Tokens
    const lordTokens = new Map<string, { group: THREE.Group; hitBox: THREE.Mesh; label: HTMLDivElement }>();
    Object.values(worldRef.current.lords).forEach((l) => {
      const k = worldRef.current.kingdoms[l.kingdomId];
      const tok = buildMapArmyToken('lord', k?.color || '#999', k?.secondaryColor || '#fff', l.isKing);
      const hit = new THREE.Mesh(
        new THREE.CylinderGeometry(1.6, 1.6, 3.2, 8),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.position.y = 1.4;
      hit.userData = { pickType: 'lord', id: l.id };
      tok.add(hit);
      scene.add(tok);
      pickableObjects.push(hit);

      const lbl = document.createElement('div');
      lbl.className =
        'absolute top-0 left-0 pointer-events-none select-none px-1 py-0.5 rounded bg-[#0c1119]/85 border border-white/15 text-[9px] font-semibold text-[#e6dfd1] whitespace-nowrap tabular-nums';
      lbl.style.transform = 'translate(-9999px, -9999px)';
      labelLayer.appendChild(lbl);
      lordTokens.set(l.id, { group: tok, hitBox: hit, label: lbl });
    });

    // Dynamic World Parties Map (Bandits, Caravans, Rebels, Pirates, Sea Caravans, Smugglers, Naval Patrols, War Fleets)
    const partyTokens = new Map<string, { group: THREE.Group; hitBox: THREE.Mesh; label: HTMLDivElement; isNaval: boolean }>();
    const hideoutTokens = new Map<string, { group: THREE.Group; hitBox: THREE.Mesh; label: HTMLDivElement }>();
    const wreckTokens = new Map<string, { group: THREE.Group; hitBox: THREE.Mesh; label: HTMLDivElement }>();

    const isNavalPartyKind = (k: WorldParty['kind']) =>
      k === 'pirates' || k === 'war_fleet' || k === 'sea_caravan' || k === 'smugglers' || k === 'naval_patrol';

    const syncDynamicParties = () => {
      const curWorld = worldRef.current;
      const curParties = curWorld.parties;
      const aliveIds = new Set(curParties.map((p) => p.id));

      // Remove stale parties
      partyTokens.forEach((val, id) => {
        if (!aliveIds.has(id)) {
          scene.remove(val.group);
          const idx = pickableObjects.indexOf(val.hitBox);
          if (idx >= 0) pickableObjects.splice(idx, 1);
          val.label.remove();
          partyTokens.delete(id);
        }
      });

      // Add/Update parties
      curParties.forEach((p) => {
        const isNaval = isNavalPartyKind(p.kind);
        let entry = partyTokens.get(p.id);
        if (!entry) {
          const kCol = p.kingdomId ? curWorld.kingdoms[p.kingdomId]?.color : undefined;
          const col =
            p.kind === 'pirates'
              ? '#dc2626'
              : p.kind === 'smugglers'
              ? '#7e22ce'
              : p.kind === 'sea_caravan'
              ? '#f59e0b'
              : p.kind === 'naval_patrol'
              ? kCol || '#0284c7'
              : p.kind === 'war_fleet'
              ? kCol || '#38bdf8'
              : p.kind === 'caravan'
              ? '#38bdf8'
              : p.kind === 'rebels'
              ? '#d97706'
              : '#c94038';
          const tokKind =
            p.kind === 'sea_caravan'
              ? 'sea_caravan'
              : p.kind === 'smugglers'
              ? 'smuggler'
              : p.kind === 'naval_patrol'
              ? 'patrol'
              : isNaval
              ? 'ship'
              : p.kind === 'caravan'
              ? 'caravan'
              : 'bandit';
          const tok = buildMapArmyToken(tokKind, col, '#ffffff', false);
          const hit = new THREE.Mesh(
            new THREE.CylinderGeometry(1.5, 1.5, 2.8, 8),
            new THREE.MeshBasicMaterial({ visible: false })
          );
          hit.position.y = 1.2;
          hit.userData = { pickType: 'party', id: p.id };
          tok.add(hit);
          scene.add(tok);
          pickableObjects.push(hit);

          const lbl = document.createElement('div');
          lbl.className =
            'absolute top-0 left-0 pointer-events-none select-none px-1 py-0.5 rounded bg-[#0c1119]/80 border border-white/10 text-[9px] font-bold text-white whitespace-nowrap tabular-nums';
          lbl.style.transform = 'translate(-9999px, -9999px)';
          labelLayer.appendChild(lbl);

          entry = { group: tok, hitBox: hit, label: lbl, isNaval };
          partyTokens.set(p.id, entry);
        }

        const wx = mapToWorldX(p.x);
        const wz = mapToWorldZ(p.y);
        const wy = isNaval ? 0.08 : Math.max(0.35, mapTerrainHeight(p.x, p.y));
        entry.group.position.set(wx, wy, wz);
        const pdx = p.targetX - p.x;
        const pdy = p.targetY - p.y;
        if (Math.hypot(pdx, pdy) > 1) {
          entry.group.rotation.y = Math.atan2(pdx, pdy) + (isNaval ? Math.PI : 0);
        }
        const cnt = totalArmyCount(p.army);
        entry.label.textContent =
          p.kind === 'sea_caravan'
            ? `سفينة تجارة (${cnt})`
            : p.kind === 'smugglers'
            ? `مهربون (${cnt})`
            : p.kind === 'naval_patrol'
            ? `دورية بحرية (${cnt})`
            : p.kind === 'caravan'
            ? `قافلة (${cnt})`
            : p.kind === 'pirates'
            ? `قراصنة (${cnt})`
            : `${cnt}`;
      });

      // Sync Discovered & Active Hideouts
      const activeHideouts = (curWorld.hideouts || []).filter(
        (h) => h.discovered && h.clearedUntilDay <= curWorld.day
      );
      const aliveHIds = new Set(activeHideouts.map((h) => h.id));
      hideoutTokens.forEach((val, id) => {
        if (!aliveHIds.has(id)) {
          scene.remove(val.group);
          const idx = pickableObjects.indexOf(val.hitBox);
          if (idx >= 0) pickableObjects.splice(idx, 1);
          val.label.remove();
          hideoutTokens.delete(id);
        }
      });
      activeHideouts.forEach((h) => {
        let entry = hideoutTokens.get(h.id);
        if (!entry) {
          const tok = buildHideoutMapModel(h, textures.wood);
          const hit = new THREE.Mesh(
            new THREE.CylinderGeometry(1.9, 1.9, 3.2, 8),
            new THREE.MeshBasicMaterial({ visible: false })
          );
          hit.position.y = 1.4;
          hit.userData = { pickType: 'hideout', id: h.id };
          tok.add(hit);
          scene.add(tok);
          pickableObjects.push(hit);

          const lbl = document.createElement('div');
          lbl.className =
            'absolute top-0 left-0 pointer-events-none select-none px-1.5 py-0.5 rounded bg-[#210d12]/90 border border-rose-500/40 text-[9px] font-bold text-rose-200 whitespace-nowrap';
          lbl.style.transform = 'translate(-9999px, -9999px)';
          labelLayer.appendChild(lbl);

          entry = { group: tok, hitBox: hit, label: lbl };
          hideoutTokens.set(h.id, entry);
        }
        const hy = isPointAtSea(h.x, h.y) ? 0.05 : Math.max(0.32, mapTerrainHeight(h.x, h.y));
        entry.group.position.set(mapToWorldX(h.x), hy, mapToWorldZ(h.y));
        entry.label.textContent = `${h.nameAr}`;
      });

      // Sync Sea Shipwrecks
      const curWrecks = curWorld.shipwrecks || [];
      const aliveWIds = new Set(curWrecks.map((wr) => wr.id));
      wreckTokens.forEach((val, id) => {
        if (!aliveWIds.has(id)) {
          scene.remove(val.group);
          const idx = pickableObjects.indexOf(val.hitBox);
          if (idx >= 0) pickableObjects.splice(idx, 1);
          val.label.remove();
          wreckTokens.delete(id);
        }
      });
      curWrecks.forEach((wr) => {
        let entry = wreckTokens.get(wr.id);
        if (!entry) {
          const tok = buildShipwreckMapModel(textures.wood);
          const hit = new THREE.Mesh(
            new THREE.CylinderGeometry(1.6, 1.6, 2.5, 8),
            new THREE.MeshBasicMaterial({ visible: false })
          );
          hit.position.y = 1.1;
          hit.userData = { pickType: 'wreck', id: wr.id };
          tok.add(hit);
          scene.add(tok);
          pickableObjects.push(hit);

          const lbl = document.createElement('div');
          lbl.className =
            'absolute top-0 left-0 pointer-events-none select-none px-1.5 py-0.5 rounded bg-[#1b160a]/90 border border-amber-400/50 text-[9px] font-bold text-amber-300 whitespace-nowrap';
          lbl.style.transform = 'translate(-9999px, -9999px)';
          labelLayer.appendChild(lbl);

          entry = { group: tok, hitBox: hit, label: lbl };
          wreckTokens.set(wr.id, entry);
        }
        entry.group.position.set(mapToWorldX(wr.x), 0.05, mapToWorldZ(wr.y));
        entry.label.textContent = `حطام (${wr.goldLoot}د)`;
      });
    };

    // Military Campaign Lines Group
    const campaignLinesGroup = new THREE.Group();
    scene.add(campaignLinesGroup);
    let lastCampSig = '';

    // Raycaster for Tap/Click Selection & Army Movement
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    const canvas = renderer.domElement;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 7) return;
      const rect = canvas.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);

      const clearAllSelections = () => {
        setSelectedSettlementId(null);
        setSelectedPartyId(null);
        setSelectedLordId(null);
        setSelectedHideoutId(null);
        setSelectedWreckId(null);
      };

      // 1. Check Settlements / Lords / Parties / Hideouts / Wrecks first
      const objHits = raycaster.intersectObjects(pickableObjects, false);
      if (objHits.length > 0) {
        const meta = objHits[0].object.userData as {
          pickType: 'settlement' | 'lord' | 'party' | 'hideout' | 'wreck';
          id: string;
        };
        gameAudio.playClick();
        clearAllSelections();
        if (meta.pickType === 'settlement') setSelectedSettlementId(meta.id);
        else if (meta.pickType === 'lord') setSelectedLordId(meta.id);
        else if (meta.pickType === 'party') setSelectedPartyId(meta.id);
        else if (meta.pickType === 'hideout') setSelectedHideoutId(meta.id);
        else if (meta.pickType === 'wreck') setSelectedWreckId(meta.id);
        return;
      }

      // 2. Otherwise click ground or ocean to move player
      const groundHits = raycaster.intersectObjects([terrainMesh, oceanMesh], false);
      if (groundHits.length > 0) {
        const pt = groundHits[0].point;
        const mx = THREE.MathUtils.clamp(worldToMapX(pt.x), 20, 980);
        const my = THREE.MathUtils.clamp(worldToMapY(pt.z), 20, 680);
        const shipsCount = totalFleetShips(worldRef.current.player.fleet?.ships);
        if (isPointAtSea(mx, my) && shipsCount <= 0) {
          setSeaWarning(true);
          window.setTimeout(() => setSeaWarning(false), 2600);
          return;
        }
        clearAllSelections();
        callbacksRef.current.onMoveToPoint(mx, my, null);
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointerup', onPointerUp);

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

    const projectToLabel = (wx: number, wy: number, wz: number, el: HTMLDivElement, offsetY = 0, show = true) => {
      if (!show) {
        el.style.transform = 'translate(-9999px, -9999px)';
        return;
      }
      _projVec.set(wx, wy, wz);
      _projVec.project(camera);
      if (_projVec.z > 1) {
        el.style.transform = 'translate(-9999px, -9999px)';
        return;
      }
      const curW = container.clientWidth || window.innerWidth;
      const curH = container.clientHeight || window.innerHeight;
      const sx = (_projVec.x * 0.5 + 0.5) * curW;
      const sy = (-_projVec.y * 0.5 + 0.5) * curH + offsetY;
      el.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -100%)`;
    };

    const tick = () => {
      if (disposed) return;
      const elapsed = clock.getElapsedTime();
      const w = worldRef.current;

      // Camera Action Commands (Zoom buttons / Center on player / Reset)
      if (cameraActionRef.current.zoomDelta !== 0) {
        const dir = camera.position.clone().sub(controls.target);
        const curLen = dir.length();
        const nextLen = THREE.MathUtils.clamp(curLen + cameraActionRef.current.zoomDelta, controls.minDistance, controls.maxDistance);
        dir.setLength(nextLen);
        camera.position.copy(controls.target).add(dir);
        cameraActionRef.current.zoomDelta = 0;
      }
      if (cameraActionRef.current.focusPlayer) {
        const px = mapToWorldX(w.player.x);
        const pz = mapToWorldZ(w.player.y);
        const offset = camera.position.clone().sub(controls.target);
        controls.target.set(px, 2, pz);
        camera.position.copy(controls.target).add(offset);
        cameraActionRef.current.focusPlayer = false;
      }
      if (cameraActionRef.current.resetView) {
        controls.target.set(0, 2, 0);
        camera.position.set(0, 96, 84);
        cameraActionRef.current.resetView = false;
      }

      // Clamp target inside continent bounds
      controls.target.x = THREE.MathUtils.clamp(controls.target.x, -120, 120);
      controls.target.z = THREE.MathUtils.clamp(controls.target.z, -84, 84);
      controls.update();

      const camDist = camera.position.distanceTo(controls.target);

      // Animate Ocean Shimmer & Drifting Sky Clouds
      textures.water.offset.x = (elapsed * 0.015) % 1;
      textures.water.offset.y = (elapsed * 0.01) % 1;
      textures.waterBump.offset.x = (-elapsed * 0.011) % 1;
      textures.waterBump.offset.y = (elapsed * 0.013) % 1;

      cloudsGroup.children.forEach((cl, idx) => {
        cl.position.x += 0.018 + (idx % 3) * 0.006;
        if (cl.position.x > 125) cl.position.x = -125;
      });

      // Dynamic Time-of-Day & Weather Atmospheric Tinting
      if (w.timeOfDay === 'night') {
        sun.color.setHex(0x6d89c4);
        sun.intensity = 0.72;
        hemi.intensity = 0.55;
        skyDome.uniforms.uTopColor.value.setHex(0x070d18);
        skyDome.uniforms.uHorizonColor.value.setHex(0x16243a);
      } else if (w.timeOfDay === 'dawn') {
        sun.color.setHex(0xffb57e);
        sun.intensity = 1.35;
        hemi.intensity = 0.78;
        skyDome.uniforms.uTopColor.value.setHex(0x28436b);
        skyDome.uniforms.uHorizonColor.value.setHex(0xd99b72);
      } else if (w.timeOfDay === 'dusk') {
        sun.color.setHex(0xff8e5c);
        sun.intensity = 1.25;
        hemi.intensity = 0.72;
        skyDome.uniforms.uTopColor.value.setHex(0x1b2b4a);
        skyDome.uniforms.uHorizonColor.value.setHex(0xc97352);
      } else {
        sun.color.setHex(w.weather === 'storm' ? 0xb6c5d6 : 0xfff1d6);
        sun.intensity = w.weather === 'storm' ? 1.05 : 1.68;
        hemi.intensity = 0.85;
        skyDome.uniforms.uTopColor.value.setHex(w.weather === 'storm' ? 0x1a2838 : 0x265482);
        skyDome.uniforms.uHorizonColor.value.setHex(w.weather === 'fog' ? 0x9aa9b8 : 0x7fb0d4);
      }
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(skyDome.uniforms.uHorizonColor.value);
        scene.fog.density = w.weather === 'fog' ? 0.0052 : w.weather === 'storm' ? 0.0036 : 0.0021;
      }

      // Borders Toggle & Live Conquest Sync
      borderMesh.visible = showBordersRef.current;
      syncTerritoryBorders(false);

      // Update Settlements Flags (Ownership changes on conquest!) & Labels
      Object.values(w.settlements).forEach((s) => {
        const node = settlementNodes.get(s.id);
        const lbl = settlementLabelEls.get(s.id);
        if (!node || !lbl) return;
        const k = w.kingdoms[s.kingdomId];
        const flagMat = node.flagMesh.material as THREE.MeshStandardMaterial;
        const trimMat = node.flagTrimMesh.material as THREE.MeshStandardMaterial;
        flagMat.color.set(k?.color || '#888888');
        trimMat.color.set(k?.secondaryColor || '#ffffff');

        // Gentle flag breeze oscillation
        node.flagMesh.rotation.y = Math.sin(elapsed * 3.5 + s.x) * 0.16;
        node.siegeGroup.visible = Boolean(s.underSiegeBy);
        node.blockadeRing.visible = Boolean(s.blockadedBy);

        const showLbl = s.type === 'city' || (s.type === 'castle' && camDist < 145) || camDist < 85;
        const dotEl = lbl.firstElementChild as HTMLElement | null;
        if (dotEl) dotEl.style.background = k?.color || '#888';

        const poleTopY = node.group.position.y + (s.type === 'city' ? 7.0 : s.type === 'castle' ? 5.6 : 3.8);
        projectToLabel(node.group.position.x, poleTopY, node.group.position.z, lbl, -2, showLbl);
      });

      // Selected Settlement Ring
      const selId = selectedIdRef.current;
      if (selId && settlementNodes.has(selId)) {
        const sn = settlementNodes.get(selId)!;
        selectRing.position.set(sn.group.position.x, sn.group.position.y + 0.28, sn.group.position.z);
        selectRing.visible = true;
      } else {
        selectRing.visible = false;
      }

      // Player Token Position & Land/Ship Morph
      const pAtSea = Boolean(w.player.fleet?.isAtSea || isPointAtSea(w.player.x, w.player.y));
      const pwx = mapToWorldX(w.player.x);
      const pwz = mapToWorldZ(w.player.y);
      const pwy = pAtSea ? 0.08 : Math.max(0.35, mapTerrainHeight(w.player.x, w.player.y));

      playerLandToken.visible = !pAtSea;
      playerShipToken.visible = pAtSea;
      const activePTok = pAtSea ? playerShipToken : playerLandToken;
      activePTok.position.set(pwx, pwy, pwz);
      const pdx = w.player.targetX - w.player.x;
      const pdy = w.player.targetY - w.player.y;
      if (Math.hypot(pdx, pdy) > 2) {
        activePTok.rotation.y = Math.atan2(pdx, pdy) + (pAtSea ? Math.PI : 0);
        const twx = mapToWorldX(w.player.targetX);
        const twz = mapToWorldZ(w.player.targetY);
        const twy = isPointAtSea(w.player.targetX, w.player.targetY)
          ? 0.2
          : Math.max(0.4, mapTerrainHeight(w.player.targetX, w.player.targetY) + 0.3);
        const posAttr = travelLineGeo.attributes.position as THREE.BufferAttribute;
        posAttr.setXYZ(0, pwx, pwy + 0.5, pwz);
        posAttr.setXYZ(1, twx, twy, twz);
        posAttr.needsUpdate = true;
        travelLine.computeLineDistances();
        travelLine.visible = true;
        destMarker.position.set(twx, twy + 0.1, twz);
        destMarker.visible = true;
      } else {
        travelLine.visible = false;
        destMarker.visible = false;
      }

      const pTotal = totalArmyCount(w.player.army);
      playerLabelEl.textContent = `${pAtSea ? w.player.fleet?.flagshipNameAr || 'أسطولك' : w.player.nameAr} (${pTotal})`;
      projectToLabel(pwx, pwy + 3.1, pwz, playerLabelEl, -2, true);

      // AI Lords Movement & Labels
      Object.values(w.lords).forEach((l) => {
        const entry = lordTokens.get(l.id);
        if (!entry) return;
        if (l.isPrisoner) {
          entry.group.visible = false;
          entry.label.style.transform = 'translate(-9999px, -9999px)';
          return;
        }
        entry.group.visible = true;
        const lwx = mapToWorldX(l.x);
        const lwz = mapToWorldZ(l.y);
        const lwy = Math.max(0.35, mapTerrainHeight(l.x, l.y));
        entry.group.position.set(lwx, lwy, lwz);
        const ts = l.targetSettlementId ? w.settlements[l.targetSettlementId] : null;
        if (ts && Math.hypot(ts.x - l.x, ts.y - l.y) > 4) {
          entry.group.rotation.y = Math.atan2(ts.x - l.x, ts.y - l.y);
        }
        entry.label.textContent = `${l.nameAr.split(' ').slice(-1)[0]} (${totalArmyCount(l.army)})`;
        projectToLabel(lwx, lwy + 2.8, lwz, entry.label, -2, camDist < 140);
      });

      // Parties, Hideouts & Shipwrecks
      syncDynamicParties();
      partyTokens.forEach((entry) => {
        if (entry.isNaval) {
          entry.group.rotation.z = Math.sin(elapsed * 1.9 + entry.group.position.x) * 0.06;
        }
        projectToLabel(
          entry.group.position.x,
          entry.group.position.y + 2.5,
          entry.group.position.z,
          entry.label,
          -2,
          camDist < 130
        );
      });
      hideoutTokens.forEach((entry) => {
        projectToLabel(
          entry.group.position.x,
          entry.group.position.y + 3.0,
          entry.group.position.z,
          entry.label,
          -2,
          camDist < 135
        );
      });
      wreckTokens.forEach((entry) => {
        entry.group.rotation.z = Math.sin(elapsed * 1.5 + entry.group.position.z) * 0.08;
        projectToLabel(
          entry.group.position.x,
          entry.group.position.y + 2.1,
          entry.group.position.z,
          entry.label,
          -2,
          camDist < 145
        );
      });

      // Military Campaign Arcs
      const campSig = (w.campaigns || [])
        .map((c) => `${c.id}:${c.status}:${Math.round(w.lords[c.marshalLordId || '']?.x || 0)}`)
        .join('|');
      if (campSig !== lastCampSig) {
        lastCampSig = campSig;
        while (campaignLinesGroup.children.length > 0) {
          const ch = campaignLinesGroup.children[0] as THREE.Line;
          ch.geometry.dispose();
          campaignLinesGroup.remove(ch);
        }
        (w.campaigns || []).forEach((camp) => {
          const target = w.settlements[camp.targetSettlementId];
          const k = w.kingdoms[camp.kingdomId];
          const marshal = camp.marshalLordId ? w.lords[camp.marshalLordId] : null;
          if (!target || !k || !marshal) return;
          const p0 = new THREE.Vector3(mapToWorldX(marshal.x), Math.max(1, mapTerrainHeight(marshal.x, marshal.y) + 1.2), mapToWorldZ(marshal.y));
          const p2 = new THREE.Vector3(mapToWorldX(target.x), Math.max(1, mapTerrainHeight(target.x, target.y) + 1.5), mapToWorldZ(target.y));
          const mid = p0.clone().lerp(p2, 0.5);
          mid.y += 8.5;
          const curve = new THREE.QuadraticBezierCurve3(p0, mid, p2);
          const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(20));
          const mat = new THREE.LineDashedMaterial({ color: new THREE.Color(k.color), dashSize: 1.8, gapSize: 1.0 });
          const line = new THREE.Line(geo, mat);
          line.computeLineDistances();
          campaignLinesGroup.add(line);
        });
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
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      labelLayer.innerHTML = '';
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
          else mesh.material.dispose();
        }
      });
      Object.values(textures).forEach((t) => t.dispose());
      grainTex.dispose();
      borderTex.dispose();
      renderer.dispose();
    };
  }, []);

  const selectedSettlement: Settlement | null = selectedSettlementId
    ? world.settlements[selectedSettlementId] || null
    : null;
  const selectedParty: WorldParty | null = selectedPartyId
    ? world.parties.find((p) => p.id === selectedPartyId) || null
    : null;
  const selectedLord: Lord | null = selectedLordId ? world.lords[selectedLordId] || null : null;
  const selectedHideout: Hideout | null = selectedHideoutId
    ? (world.hideouts || []).find((h) => h.id === selectedHideoutId) || null
    : null;
  const selectedWreck: Shipwreck | null = selectedWreckId
    ? (world.shipwrecks || []).find((wr) => wr.id === selectedWreckId) || null
    : null;

  const { player } = world;
  const myKingdomId = player.allegianceKingdomId || 'player_kingdom';
  const myDiplomaticKey =
    player.allegianceKingdomId ||
    (player.rank === 'king' || player.rank === 'emperor' ? 'player_kingdom' : null);

  const isFriendlyKingdom = (kId: KingdomId | null | undefined): boolean => {
    if (!kId || !myDiplomaticKey) return false;
    if (kId === myDiplomaticKey || kId === 'player_kingdom') return true;
    const rel = world.kingdoms[myDiplomaticKey]?.relations[kId];
    return rel === 'alliance' || rel === 'non_aggression';
  };

  const playerShipCount = totalFleetShips(player.fleet?.ships);
  const playerFleetCap = totalFleetCapacity(player.fleet?.ships, player.fleet?.ownedShips);
  const isNear = (tx: number, ty: number, threshold = 42) => Math.hypot(player.x - tx, player.y - ty) <= threshold;
  const isSelectedPartyNaval = selectedParty
    ? selectedParty.kind === 'pirates' ||
      selectedParty.kind === 'war_fleet' ||
      selectedParty.kind === 'sea_caravan' ||
      selectedParty.kind === 'smugglers' ||
      selectedParty.kind === 'naval_patrol'
    : false;
  const isSelectedHideoutNaval = selectedHideout
    ? selectedHideout.kind === 'pirate_cove' || selectedHideout.kind === 'smuggler_cove'
    : false;
  const isSelectedLordAlly = selectedLord ? isFriendlyKingdom(selectedLord.kingdomId) : false;
  const isSelectedPartyAlly = selectedParty?.kingdomId ? isFriendlyKingdom(selectedParty.kingdomId) : false;
  const isSelectedSettlementAlly = selectedSettlement ? isFriendlyKingdom(selectedSettlement.kingdomId) : false;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0a1420]">
      {/* Isolated 3D WebGL Map Viewport */}
      <div ref={mountRef} className="w-full h-full touch-none" />

      {/* Projected 3D->2D Semantic Settlement & Army Labels */}
      <div ref={labelLayerRef} className="pointer-events-none absolute inset-0 overflow-hidden z-10" />

      {/* Top-Right Compact Time, Borders, Camera & Fleet Bar */}
      <div className="absolute top-2.5 right-2.5 z-20 flex flex-wrap items-center gap-1 rounded-lg bg-[#0d1017]/92 border border-white/15 p-1 shadow-lg max-w-[95vw]">
        {(
          [
            [0, 'إيقاف', <Pause className="w-3.5 h-3.5" key="p" />],
            [1, '1x', <Play className="w-3.5 h-3.5" key="1" />],
            [2, '2x', null],
            [4, '4x', null],
          ] as const
        ).map(([sp, lbl, icon]) => (
          <button
            key={sp}
            onClick={() => {
              gameAudio.playClick();
              onSetSpeed(sp);
            }}
            className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-bold cursor-pointer whitespace-nowrap ${
              world.speed === sp ? 'bg-[#c89b3c] text-[#111318]' : 'bg-[#191e28] text-[#c7c1b3] hover:text-white'
            }`}
          >
            {icon}
            {lbl}
          </button>
        ))}

        <button
          onClick={() => {
            gameAudio.playClick();
            onRestCamp();
          }}
          className="flex items-center gap-1 px-2 py-1 rounded bg-[#1d2c24] hover:bg-[#273d31] text-emerald-300 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
          title="نصب مخيم للراحة وعلاج الجرحى"
        >
          <Tent className="w-3.5 h-3.5" />
          راحة
        </button>

        <button
          onClick={() => {
            gameAudio.playClick();
            setShowBorders((v) => !v);
          }}
          className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
            showBorders ? 'bg-[#2a3447] text-[#f2cf78]' : 'bg-[#191e28] text-[#9ba1ae]'
          }`}
          title="إظهار أو إخفاء حدود الممالك"
        >
          <Layers className="w-3.5 h-3.5" />
          الحدود
        </button>

        <button
          onClick={() => {
            gameAudio.playClick();
            cameraActionRef.current.focusPlayer = true;
          }}
          className="flex items-center gap-1 px-2 py-1 rounded bg-[#191e28] hover:bg-[#252d3c] text-[#e5bc5b] text-[11px] font-semibold cursor-pointer whitespace-nowrap"
          title="تركيز الكاميرا على جيشك"
        >
          <Crosshair className="w-3.5 h-3.5" />
          جيشك
        </button>

        <div className="hidden sm:flex items-center gap-1 px-2 py-1 rounded bg-[#0c1c2c] border border-sky-400/25 text-[11px] text-sky-300 tabular-nums whitespace-nowrap">
          <Ship className="w-3.5 h-3.5" />
          <span>{playerShipCount} سفن ({playerFleetCap})</span>
        </div>

        <div className="hidden md:flex items-center gap-1 px-2 py-1 rounded bg-[#141a24] border border-white/10 text-[11px] text-[#c7c1b3] tabular-nums whitespace-nowrap">
          <Wind className="w-3.5 h-3.5 text-sky-400" />
          <span>رياح {world.windSpeed ?? 12} عقدة</span>
        </div>
      </div>

      {/* Camera Zoom & Reset Column */}
      <div className="absolute top-14 right-2.5 z-20 flex flex-col gap-1 rounded-lg bg-[#0d1017]/92 border border-white/15 p-1 shadow-lg">
        <button
          onClick={() => {
            cameraActionRef.current.zoomDelta = -18;
          }}
          className="p-1.5 rounded bg-[#191e28] hover:bg-[#252d3c] text-[#e5bc5b] cursor-pointer"
          title="تكبير"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => {
            cameraActionRef.current.zoomDelta = 18;
          }}
          className="p-1.5 rounded bg-[#191e28] hover:bg-[#252d3c] text-[#e5bc5b] cursor-pointer"
          title="تصغير"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => {
            cameraActionRef.current.resetView = true;
          }}
          className="p-1.5 rounded bg-[#191e28] hover:bg-[#252d3c] text-[#c7c1b3] cursor-pointer"
          title="عرض القارة كاملة"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Sea Travel Warning Toast */}
      {seaWarning && (
        <div className="pointer-events-none absolute top-14 inset-x-0 z-30 flex justify-center px-4">
          <div className="rounded-lg bg-rose-950/95 border border-rose-400/50 px-4 py-2 text-xs font-bold text-rose-100 shadow-xl">
            تحتاج إلى شراء سفينة من أي ميناء قبل الإبحار في عرض البحر!
          </div>
        </div>
      )}

      {/* Top-Left Active Campaigns Summary (Desktop / Wide Landscape) */}
      {(world.campaigns || []).length > 0 && (
        <div className="hidden lg:block absolute top-2.5 left-2.5 z-20 w-60 rounded-lg bg-[#0d1017]/90 border border-white/15 p-2.5 shadow-lg">
          <div className="text-[11px] font-bold text-rose-400 mb-1 flex items-center gap-1.5">
            <Sword className="w-3.5 h-3.5" />
            الحملات العسكرية ({world.campaigns.length})
          </div>
          <div className="space-y-1 text-[11px] text-[#c7c1b3]">
            {world.campaigns.slice(0, 3).map((camp) => {
              const k = world.kingdoms[camp.kingdomId];
              const t = world.settlements[camp.targetSettlementId];
              if (!k || !t) return null;
              return (
                <div key={camp.id} className="flex items-center justify-between gap-2">
                  <span className="truncate font-semibold text-white">{k.nameAr}</span>
                  <span className="text-[#c89b3c] shrink-0">← {t.nameAr.split(' ').slice(-1)[0]}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Bottom-Right Chronicles Log */}
      <div className="hidden md:block absolute bottom-2.5 right-2.5 z-20 w-72 rounded-lg bg-[#0d1017]/90 border border-white/10 p-2.5 shadow-lg">
        <div className="text-[11px] font-bold text-[#c89b3c] mb-1">أخبار العالم والممالك</div>
        <div className="space-y-1 max-h-20 overflow-y-auto text-[11px] text-[#c7c1b3]">
          {world.logs.slice(0, 4).map((l) => (
            <div key={l.id} className="leading-snug">
              <span className="text-[#9ba1ae] tabular-nums">يوم {l.day}: </span>
              <span>{l.textAr}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Contextual Selection Drawer: Settlement (Landscape Safe Height) */}
      {selectedSettlement && (
        <div className="absolute bottom-2 left-2 z-30 w-[min(94vw,22rem)] max-h-[calc(100%-3.5rem)] overflow-y-auto rounded-xl bg-[#11151e]/96 border border-[#c89b3c]/40 p-3 shadow-2xl">
          <div className="flex items-start justify-between gap-2 mb-1.5">
            <div>
              <div className="text-[11px] text-[#c89b3c] font-semibold">
                {selectedSettlement.type === 'city'
                  ? 'مدينة كبرى'
                  : selectedSettlement.type === 'castle'
                  ? 'قلعة حصينة'
                  : 'قرية ريفية'}{' '}
                {selectedSettlement.hasPort ? '· ميناء بحري ' : selectedSettlement.isCoastal ? '· ساحلية ' : ''}
                · {world.kingdoms[selectedSettlement.kingdomId]?.nameAr}
              </div>
              <h3 className="font-display text-lg font-bold text-[#f4ecdb]">{selectedSettlement.nameAr}</h3>
            </div>
            <button
              onClick={() => setSelectedSettlementId(null)}
              className="text-xs text-[#9ba1ae] hover:text-white cursor-pointer"
            >
              إغلاق
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1.5 text-[11px] tabular-nums mb-2 bg-[#181d28] rounded-lg p-2">
            <div>
              <span className="text-[#9ba1ae] block">الحاكم</span>
              <span className="font-bold text-white truncate block">
                {selectedSettlement.governorId
                  ? world.lords[selectedSettlement.governorId]?.nameAr ||
                    (world.companions || []).find((c) => c.id === selectedSettlement.governorId)?.nameAr ||
                    selectedSettlement.commanderNameAr
                  : world.kingdoms[selectedSettlement.kingdomId]?.rulerNameAr || 'حاكم محلي'}
              </span>
            </div>
            <div>
              <span className="text-[#9ba1ae] block">الاقتصاد والازدهار</span>
              <span className="font-bold text-emerald-400">{Math.round(selectedSettlement.prosperity)}%</span>
            </div>
            <div>
              <span className="text-[#9ba1ae] block">الولاء والأمن</span>
              <span className="font-bold text-amber-300">
                {Math.round(selectedSettlement.loyalty)}% · {Math.round(selectedSettlement.security ?? 75)}%
              </span>
            </div>
            <div>
              <span className="text-[#9ba1ae] block">السكان</span>
              <span className="font-bold text-sky-300">{selectedSettlement.population.toLocaleString()}</span>
            </div>
            <div>
              <span className="text-[#9ba1ae] block">الحامية والضرائب</span>
              <span className="font-bold text-[#f4ecdb]">
                {totalArmyCount(selectedSettlement.garrison)} ·{' '}
                {selectedSettlement.taxRate === 'low' ? 'منخفضة' : selectedSettlement.taxRate === 'high' ? 'مرتفعة' : 'متوازنة'}
              </span>
            </div>
            <div>
              <span className="text-[#9ba1ae] block">الأسوار والطعام</span>
              <span className="font-bold text-[#c89b3c]">
                م{selectedSettlement.buildings?.walls || selectedSettlement.wallsLevel} ({selectedSettlement.foodStock})
              </span>
            </div>
          </div>

          {selectedSettlement.underSiegeBy && (
            <div className="mb-2 rounded-lg bg-rose-950/60 border border-rose-500/40 px-2.5 py-1.5 text-[11px] text-rose-200 tabular-nums">
              تحت الحصار من {world.kingdoms[selectedSettlement.underSiegeBy]?.nameAr} ·{' '}
              {Math.round(selectedSettlement.siegeProgress)}%
            </div>
          )}

          {selectedSettlement.blockadedBy && (
            <div className="mb-2 rounded-lg bg-amber-950/60 border border-amber-500/40 px-2.5 py-1.5 text-[11px] text-amber-200">
              الميناء محاصر بحرياً من {world.kingdoms[selectedSettlement.blockadedBy]?.nameAr || 'أسطول معادٍ'} (الأسعار مرتفعة)
            </div>
          )}

          {selectedSettlement.isShadyPort && (
            <div className="mb-2 rounded-lg bg-purple-950/60 border border-purple-400/40 px-2.5 py-1 text-[11px] text-purple-200">
              ميناء مشبوه وسوق مهربين — يرحب بالقراصنة وتجارة البضائع المحظورة
            </div>
          )}

          <div className="flex flex-wrap gap-1.5">
            {!isNear(selectedSettlement.x, selectedSettlement.y, 42) ? (
              <button
                onClick={() => {
                  onMoveToPoint(selectedSettlement.x, selectedSettlement.y, selectedSettlement.id);
                  onSetSpeed(world.speed === 0 ? 1 : world.speed);
                }}
                disabled={Boolean(selectedSettlement.isIsland) && playerShipCount <= 0}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#c89b3c] hover:bg-[#d8ab4a] disabled:opacity-40 text-[#111318] font-bold text-xs cursor-pointer whitespace-nowrap"
              >
                <Compass className="w-4 h-4" />
                {selectedSettlement.isIsland && playerShipCount <= 0
                  ? 'تحتاج سفينة للوصول للجزيرة'
                  : `الإبحار / التوجه إلى ${selectedSettlement.nameAr}`}
              </button>
            ) : (
              <>
                <button
                  onClick={() => onEnterTown(selectedSettlement.id)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg bg-[#c89b3c] hover:bg-[#d8ab4a] text-[#111318] font-bold text-xs cursor-pointer whitespace-nowrap"
                >
                  <Castle className="w-3.5 h-3.5" />
                  دخول ثلاثي الأبعاد
                </button>
                <button
                  onClick={() => onOpenMarket(selectedSettlement.id)}
                  className="flex items-center gap-1 py-1.5 px-2.5 rounded-lg bg-[#1d2330] hover:bg-[#2a3345] text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  <ShoppingBag className="w-3.5 h-3.5 text-[#c89b3c]" />
                  السوق
                </button>
                {onOpenInventory && (
                  <button
                    onClick={() => onOpenInventory(selectedSettlement.id, 'market')}
                    className="flex items-center gap-1 py-1.5 px-2.5 rounded-lg bg-[#1d2330] hover:bg-[#2a3345] text-xs font-semibold text-[#e2b857] cursor-pointer whitespace-nowrap"
                  >
                    <Backpack className="w-3.5 h-3.5" />
                    الإنفنتوري 3D
                  </button>
                )}
                <button
                  onClick={() => onOpenRecruit(selectedSettlement.id)}
                  className="flex items-center gap-1 py-1.5 px-2.5 rounded-lg bg-[#1d2330] hover:bg-[#2a3345] text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  <Users className="w-3.5 h-3.5 text-emerald-400" />
                  تجنيد
                </button>
                {onOpenLordHall && (
                  <button
                    onClick={() => onOpenLordHall(null, selectedSettlement.id)}
                    className="flex items-center gap-1 py-1.5 px-2.5 rounded-lg bg-[#1e2433] hover:bg-[#2a3348] text-xs font-semibold text-amber-200 cursor-pointer whitespace-nowrap"
                  >
                    <Crown className="w-3.5 h-3.5 text-[#c89b3c]" />
                    قاعة اللورد
                  </button>
                )}
                {(selectedSettlement.hasPort || selectedSettlement.isCoastal) && (
                  <button
                    onClick={() => onOpenPort(selectedSettlement.id)}
                    className="flex items-center gap-1 py-1.5 px-2.5 rounded-lg bg-[#10263a] hover:bg-[#193b59] border border-sky-400/30 text-sky-300 text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <Anchor className="w-3.5 h-3.5" />
                    الترسانة
                  </button>
                )}
                {selectedSettlement.isIsland && !selectedSettlement.ruinExplored && (
                  <button
                    onClick={() => onExploreIsland(selectedSettlement.id)}
                    className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg bg-amber-700/80 hover:bg-amber-600 text-white font-bold text-xs cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    استكشاف أطلال وكنوز الجزيرة
                  </button>
                )}
                {selectedSettlement.kingdomId !== myKingdomId && !isSelectedSettlementAlly && (
                  <div className="w-full flex flex-wrap gap-1.5">
                    <button
                      onClick={() => onStartSiege(selectedSettlement.id)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg bg-rose-700 hover:bg-rose-600 text-white font-bold text-xs cursor-pointer whitespace-nowrap"
                    >
                      <Sword className="w-3.5 h-3.5" />
                      حصار واقتحام (3D)
                    </button>
                    {(selectedSettlement.isCoastal || selectedSettlement.hasPort) && playerShipCount > 0 && (
                      <>
                        <button
                          onClick={() => onStartNavalInvasion(selectedSettlement.id)}
                          className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg bg-sky-700 hover:bg-sky-600 text-white font-bold text-xs cursor-pointer whitespace-nowrap"
                        >
                          <Ship className="w-3.5 h-3.5" />
                          إنزال بحري (3D)
                        </button>
                        <button
                          onClick={() => onToggleBlockade(selectedSettlement.id)}
                          className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg bg-[#2a1524] hover:bg-[#3f1f36] border border-rose-500/35 text-rose-200 font-semibold text-xs cursor-pointer"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          {selectedSettlement.blockadedBy === myKingdomId
                            ? 'رفع الحصار البحري عن الميناء'
                            : 'فرض حصار بحري وخنق تجارة الميناء'}
                        </button>
                      </>
                    )}
                  </div>
                )}
                {isSelectedSettlementAlly && selectedSettlement.kingdomId !== myKingdomId && (
                  <div className="w-full rounded-lg bg-emerald-950/55 border border-emerald-500/35 px-2.5 py-1.5 text-[11px] text-emerald-200 flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 shrink-0" />
                    <span>مدينة حليفة محمية بمعاهدة — لا يمكن حصارها أو الإغارة عليها</span>
                  </div>
                )}
                {(selectedSettlement.kingdomId === myKingdomId || isSelectedSettlementAlly) &&
                  selectedSettlement.underSiegeBy && (
                    <button
                      onClick={() => onDefendSiege(selectedSettlement.id)}
                      className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs cursor-pointer"
                    >
                      <Shield className="w-3.5 h-3.5" />
                      الدفاع عن القلعة وكسر الحصار (3D)
                    </button>
                  )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Contextual Selection Drawer: World Party */}
      {selectedParty && (
        <div className="absolute bottom-2 left-2 z-30 w-[min(94vw,22rem)] rounded-xl bg-[#11151e]/96 border border-rose-500/40 p-3 shadow-2xl">
          <div className="flex items-center justify-between mb-1.5">
            <h3 className="font-display text-base font-bold text-[#f4ecdb] flex items-center gap-2">
              {isSelectedPartyNaval && <Ship className="w-4 h-4 text-sky-400" />}
              {selectedParty.nameAr}
            </h3>
            <button
              onClick={() => setSelectedPartyId(null)}
              className="text-xs text-[#9ba1ae] hover:text-white cursor-pointer"
            >
              إغلاق
            </button>
          </div>
          {selectedParty.leaderNameAr && (
            <div className="text-xs text-[#c89b3c] mb-1">
              القائد: {selectedParty.leaderNameAr}
              {selectedParty.bountyGold ? ` · مكافأة الرأس: ${selectedParty.bountyGold} دينار` : ''}
            </div>
          )}
          <div className="text-xs text-[#9ba1ae] mb-2.5 tabular-nums">
            القوة: {totalArmyCount(selectedParty.army)} مقاتل · تصنيف: {armyPowerScore(selectedParty.army)}
          </div>
          {isSelectedPartyAlly ? (
            <div className="rounded-lg bg-emerald-950/60 border border-emerald-500/35 px-3 py-2 text-xs text-emerald-200 flex items-center gap-2">
              <Shield className="w-4 h-4 shrink-0" />
              <span>قوات حليفة محمية — لا يمكن مهاجمة دوريات أو قوافل الحلفاء</span>
            </div>
          ) : !isNear(selectedParty.x, selectedParty.y, 44) ? (
            <button
              onClick={() => {
                onMoveToPoint(selectedParty.x, selectedParty.y, null);
                onSetSpeed(world.speed === 0 ? 2 : world.speed);
              }}
              disabled={isSelectedPartyNaval && playerShipCount <= 0}
              className="w-full py-2 rounded-lg bg-[#c89b3c] disabled:opacity-40 text-[#111318] font-bold text-xs cursor-pointer"
            >
              {isSelectedPartyNaval && playerShipCount <= 0 ? 'تحتاج سفينة لمطاردتهم' : 'ملاحقة / اعتراض'}
            </button>
          ) : (
            <button
              onClick={() => onAttackParty(selectedParty.id)}
              className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-rose-700 hover:bg-rose-600 text-white font-bold text-xs cursor-pointer"
            >
              {isSelectedPartyNaval ? (
                <>
                  <Ship className="w-4 h-4" />
                  بدء معركة بحرية واقتحام (3D)
                </>
              ) : (
                <>
                  <Sword className="w-4 h-4" />
                  بدء المعركة ثلاثية الأبعاد!
                </>
              )}
            </button>
          )}
        </div>
      )}

      {/* Contextual Selection Drawer: Hideout */}
      {selectedHideout && (
        <div className="absolute bottom-2.5 left-2.5 z-30 w-[calc(100%-1.25rem)] max-w-sm rounded-xl bg-[#11151e]/96 border border-rose-500/45 p-3.5 shadow-2xl">
          <div className="flex items-center justify-between mb-1.5">
            <h3 className="font-display text-base font-bold text-rose-200 flex items-center gap-2">
              <Skull className="w-4 h-4 text-rose-400" />
              {selectedHideout.nameAr}
            </h3>
            <button
              onClick={() => setSelectedHideoutId(null)}
              className="text-xs text-[#9ba1ae] hover:text-white cursor-pointer"
            >
              إغلاق
            </button>
          </div>
          <div className="text-xs text-[#c89b3c] mb-1">
            زعيم المخبأ: {selectedHideout.leaderNameAr} · مكافأة التدمير: {selectedHideout.bountyGold} دينار
          </div>
          <div className="text-xs text-[#9ba1ae] mb-2.5 tabular-nums">
            حراس المخبأ: {totalArmyCount(selectedHideout.army)} مقاتل
          </div>
          {!isNear(selectedHideout.x, selectedHideout.y, 44) ? (
            <button
              onClick={() => {
                onMoveToPoint(selectedHideout.x, selectedHideout.y, null);
                onSetSpeed(world.speed === 0 ? 2 : world.speed);
              }}
              disabled={isSelectedHideoutNaval && playerShipCount <= 0}
              className="w-full py-2 rounded-lg bg-[#c89b3c] disabled:opacity-40 text-[#111318] font-bold text-xs cursor-pointer"
            >
              {isSelectedHideoutNaval && playerShipCount <= 0
                ? 'تحتاج سفينة للوصول إلى هذا المخبأ'
                : 'الإبحار / الزحف إلى المخبأ'}
            </button>
          ) : (
            <button
              onClick={() => onRaidHideout(selectedHideout.id)}
              className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-rose-700 hover:bg-rose-600 text-white font-bold text-xs cursor-pointer"
            >
              <Sword className="w-4 h-4" />
              مداهمة وتدمير المخبأ (3D)
            </button>
          )}
        </div>
      )}

      {/* Contextual Selection Drawer: Shipwreck */}
      {selectedWreck && (
        <div className="absolute bottom-2.5 left-2.5 z-30 w-[calc(100%-1.25rem)] max-w-sm rounded-xl bg-[#11151e]/96 border border-amber-400/50 p-3.5 shadow-2xl">
          <div className="flex items-center justify-between mb-1.5">
            <h3 className="font-display text-base font-bold text-amber-200 flex items-center gap-2">
              <Package className="w-4 h-4 text-amber-400" />
              {selectedWreck.nameAr}
            </h3>
            <button
              onClick={() => setSelectedWreckId(null)}
              className="text-xs text-[#9ba1ae] hover:text-white cursor-pointer"
            >
              إغلاق
            </button>
          </div>
          <div className="text-xs text-[#c7c1b3] mb-2.5 tabular-nums">
            غنائم طافية: {selectedWreck.goldLoot} دينار · {selectedWreck.woodLoot} أخشاب · {selectedWreck.foodLoot} طعام
            {selectedWreck.salvageShipType && ' · هيكل سفينة قابل للانتشال!'}
          </div>
          {!isNear(selectedWreck.x, selectedWreck.y, 44) ? (
            <button
              onClick={() => {
                onMoveToPoint(selectedWreck.x, selectedWreck.y, null);
                onSetSpeed(world.speed === 0 ? 2 : world.speed);
              }}
              disabled={playerShipCount <= 0}
              className="w-full py-2 rounded-lg bg-[#c89b3c] disabled:opacity-40 text-[#111318] font-bold text-xs cursor-pointer"
            >
              {playerShipCount <= 0 ? 'تحتاج سفينة للوصول للحطام' : 'الإبحار إلى موقع الحطام'}
            </button>
          ) : (
            <button
              onClick={() => {
                onSalvageWreck(selectedWreck.id);
                setSelectedWreckId(null);
              }}
              className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-[#111318] font-bold text-xs cursor-pointer"
            >
              <Anchor className="w-4 h-4" />
              انتشال الغنائم والحطام
            </button>
          )}
        </div>
      )}

      {/* Contextual Selection Drawer: Noble Lord */}
      {selectedLord && (
        <div className="absolute bottom-2 left-2 z-30 w-[min(94vw,22rem)] rounded-xl bg-[#11151e]/96 border border-[#c89b3c]/40 p-3 shadow-2xl">
          <div className="flex items-center justify-between mb-1">
            <div className="text-xs text-[#c89b3c]">{world.kingdoms[selectedLord.kingdomId]?.nameAr}</div>
            <button
              onClick={() => setSelectedLordId(null)}
              className="text-xs text-[#9ba1ae] hover:text-white cursor-pointer"
            >
              إغلاق
            </button>
          </div>
          <h3 className="font-display text-base font-bold text-[#f4ecdb] flex items-center gap-2">
            {selectedLord.isKing && <Crown className="w-4 h-4 text-[#c89b3c]" />}
            {selectedLord.nameAr}
          </h3>
          <p className="text-xs text-[#9ba1ae] mb-2.5 tabular-nums">
            {selectedLord.titleAr} · جيشه: {totalArmyCount(selectedLord.army)} جندي · العلاقة: {selectedLord.relation}
          </p>
          {isSelectedLordAlly && (
            <div className="mb-2 rounded-lg bg-emerald-950/60 border border-emerald-500/40 px-2.5 py-1.5 text-[11px] text-emerald-200 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 shrink-0" />
              <span>شخصية حليفة من مملكتك أو متحالفة معك — محمية من القتال</span>
            </div>
          )}
          {!isNear(selectedLord.x, selectedLord.y, 42) ? (
            <button
              onClick={() => {
                onMoveToPoint(selectedLord.x, selectedLord.y, null);
                onSetSpeed(world.speed === 0 ? 2 : world.speed);
              }}
              className="w-full py-2 rounded-lg bg-[#c89b3c] text-[#111318] font-bold text-xs cursor-pointer"
            >
              التوجه للقاء القائد
            </button>
          ) : isSelectedLordAlly ? (
            <div className="flex flex-col gap-1.5">
              {onOpenLordHall && (
                <button
                  onClick={() => {
                    onOpenLordHall(selectedLord.id, null);
                    setSelectedLordId(null);
                  }}
                  className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-[#c89b3c] hover:bg-[#d8ab4a] text-[#111318] font-bold text-xs cursor-pointer"
                >
                  <Crown className="w-4 h-4" />
                  مقابلة اللورد ومجلس الدبلوماسية
                </button>
              )}
              <button
                onClick={() => setSelectedLordId(null)}
                className="w-full flex items-center justify-center gap-2 py-1.5 rounded-lg bg-emerald-800/80 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer"
              >
                <Shield className="w-4 h-4" />
                تحية القائد الحليف والانصراف
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              {onOpenLordHall && (
                <button
                  onClick={() => {
                    onOpenLordHall(selectedLord.id, null);
                    setSelectedLordId(null);
                  }}
                  className="w-full flex items-center justify-center gap-2 py-1.5 rounded-lg bg-[#1f2636] hover:bg-[#2b3449] text-[#e2b857] font-bold text-xs cursor-pointer"
                >
                  <Crown className="w-4 h-4" />
                  مفاوضة اللورد أو استمالته
                </button>
              )}
              <button
                onClick={() => onEngageLord(selectedLord.id)}
                className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-rose-700 hover:bg-rose-600 text-white font-bold text-xs cursor-pointer"
              >
                <Shield className="w-4 h-4" />
                مواجهة القائد في معركة (3D)
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
