import * as THREE from 'three';
import {
  CRIMSON_ISLE_POLY,
  EMERALD_ISLE_POLY,
  isPointAtSea,
  MAIN_CONTINENT_POLY,
  NORTH_SKERRY_POLY,
  PEARL_ISLE_POLY,
  SMUGGLER_ISLE_POLY,
} from '../data/worldData';
import { Hideout, Kingdom, KingdomId, Settlement } from '../types/game';

export const MAP_SCALE = 0.24;
export const MAP_WIDTH_3D = 1000 * MAP_SCALE; // 240
export const MAP_DEPTH_3D = 700 * MAP_SCALE; // 168

export function mapToWorldX(mx: number): number {
  return (mx - 500) * MAP_SCALE;
}

export function mapToWorldZ(my: number): number {
  return (my - 350) * MAP_SCALE;
}

export function worldToMapX(wx: number): number {
  return wx / MAP_SCALE + 500;
}

export function worldToMapY(wz: number): number {
  return wz / MAP_SCALE + 350;
}

export const MAP_TRADE_ROUTES: Array<[string, string]> = [
  ['port_maris', 'valenhold'],
  ['port_maris', 'sylvan_heart'],
  ['valenhold', 'aurelion'],
  ['sylvan_heart', 'aurelion'],
  ['aurelion', 'frostheim'],
  ['aurelion', 'qasr_zahir'],
  ['aurelion', 'ordu_khan'],
  ['ordu_khan', 'kraghold'],
  ['kraghold', 'frostheim'],
  ['sylvan_heart', 'qasr_zahir'],
  ['valenhold', 'iron_bastion'],
  ['iron_bastion', 'aurelion'],
  ['aurelion', 'castel_sol'],
  ['castel_sol', 'steppe_watch'],
  ['steppe_watch', 'ordu_khan'],
  ['kraghold', 'iron_crag'],
  ['iron_crag', 'castel_sol'],
  ['qasr_zahir', 'dune_fort'],
  ['dune_fort', 'sylvan_heart'],
];

export const MAP_SEA_LANES: Array<Array<[number, number]>> = [
  [
    [130, 405],
    [95, 315],
    [68, 215],
    [150, 125],
    [276, 74],
  ],
  [
    [130, 405],
    [102, 505],
    [185, 626],
    [340, 642],
    [485, 635],
    [700, 622],
  ],
  [
    [700, 622],
    [845, 595],
    [926, 495],
    [910, 445],
    [845, 380],
  ],
  [
    [130, 405],
    [140, 240],
    [255, 130],
    [276, 74],
    [470, 82],
  ],
];

export const MAP_RIVERS: Array<Array<[number, number]>> = [
  [
    [472, 145],
    [438, 232],
    [492, 330],
    [462, 435],
    [372, 505],
    [245, 522],
    [136, 472],
  ],
  [
    [712, 185],
    [672, 282],
    [594, 355],
    [638, 452],
    [712, 520],
  ],
  [
    [336, 178],
    [302, 245],
    [248, 276],
    [195, 298],
    [138, 326],
  ],
];

function distToPolygonEdge(px: number, py: number, poly: Array<[number, number]>): number {
  let minDistSq = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const ax = poly[j][0];
    const ay = poly[j][1];
    const bx = poly[i][0];
    const by = poly[i][1];
    const abx = bx - ax;
    const aby = by - ay;
    const lenSq = abx * abx + aby * aby;
    let t = lenSq > 0 ? ((px - ax) * abx + (py - ay) * aby) / lenSq : 0;
    t = Math.max(0, Math.min(1, t));
    const cx = ax + t * abx;
    const cy = ay + t * aby;
    const dSq = (px - cx) * (px - cx) + (py - cy) * (py - cy);
    if (dSq < minDistSq) minDistSq = dSq;
  }
  return Math.sqrt(minDistSq);
}

function minShoreDistance(mx: number, my: number): number {
  return Math.min(
    distToPolygonEdge(mx, my, MAIN_CONTINENT_POLY),
    distToPolygonEdge(mx, my, PEARL_ISLE_POLY),
    distToPolygonEdge(mx, my, CRIMSON_ISLE_POLY),
    distToPolygonEdge(mx, my, SMUGGLER_ISLE_POLY),
    distToPolygonEdge(mx, my, EMERALD_ISLE_POLY),
    distToPolygonEdge(mx, my, NORTH_SKERRY_POLY)
  );
}

/**
 * Deterministic 3D campaign heightfield grounded cleanly with ocean at y = 0.
 */
export function mapTerrainHeight(mx: number, my: number): number {
  const atSea = isPointAtSea(mx, my);
  const shoreDist = minShoreDistance(mx, my);

  if (atSea) {
    // Coastal shallow shelf smoothly descending to deep sea floor
    const depthFactor = THREE.MathUtils.smoothstep(shoreDist, 0, 38);
    return -0.25 - depthFactor * 2.5;
  }

  // Inland base rise from coastline
  const coastRise = THREE.MathUtils.smoothstep(shoreDist, 0, 26);
  let h = 0.35 + coastRise * 1.45;

  // Gentle rolling hills across continent
  h +=
    (Math.sin(mx * 0.024) * Math.cos(my * 0.024) * 0.65 +
      Math.sin(mx * 0.055 + my * 0.045) * 0.25) *
    coastRise;

  // Northern Nordic Snow Range (around x 330..610, y 85..185)
  const northDist = Math.hypot((mx - 465) / 145, (my - 128) / 55);
  if (northDist < 1.15) {
    const ridge = Math.pow(Math.max(0, 1 - northDist), 1.4);
    const crag = Math.abs(Math.sin(mx * 0.075) * Math.cos(my * 0.085));
    h += ridge * (4.2 + crag * 5.2);
  }

  // North-East Kragmoor Mountain Massif (around x 640..845, y 135..270)
  const neDist = Math.hypot((mx - 742) / 122, (my - 196) / 76);
  if (neDist < 1.2) {
    const ridge = Math.pow(Math.max(0, 1 - neDist), 1.35);
    const crag = 1 - Math.abs(Math.sin(mx * 0.082 - my * 0.065));
    h += ridge * (4.6 + crag * 6.4);
  }

  // Western Foothills & Sylvaria Forest Ridge
  const westDist = Math.hypot((mx - 280) / 115, (my - 430) / 85);
  if (westDist < 1.0) {
    h += (1 - westDist) * 1.15 * Math.abs(Math.sin(mx * 0.05) + 0.5);
  }

  // Southern Al-Zahir Sand Dunes
  const southDist = Math.hypot((mx - 495) / 185, (my - 565) / 68);
  if (southDist < 1.0) {
    h += (1 - southDist) * (0.65 + Math.sin(mx * 0.08 + my * 0.04) * 0.55);
  }

  return h;
}

export function getMapPointWorldPos(mx: number, my: number, yOffset = 0): THREE.Vector3 {
  return new THREE.Vector3(mapToWorldX(mx), Math.max(0.25, mapTerrainHeight(mx, my)) + yOffset, mapToWorldZ(my));
}

export function buildCampaignTerrainGeometry(): THREE.BufferGeometry {
  const segX = 180;
  const segZ = 126;
  const geo = new THREE.PlaneGeometry(MAP_WIDTH_3D, MAP_DEPTH_3D, segX, segZ);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const col = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i);
    const wz = pos.getZ(i);
    const mx = worldToMapX(wx);
    const my = worldToMapY(wz);
    const h = mapTerrainHeight(mx, my);
    pos.setY(i, h);

    if (h < 0) {
      // Seabed sand & deep slate blue
      const t = THREE.MathUtils.clamp(-h / 2.6, 0, 1);
      col.setRGB(
        THREE.MathUtils.lerp(0.55, 0.07, t),
        THREE.MathUtils.lerp(0.52, 0.19, t),
        THREE.MathUtils.lerp(0.38, 0.28, t)
      );
    } else if (h < 0.72) {
      // Coastal surf rim & warm beach sand
      const foam = THREE.MathUtils.clamp(1 - h / 0.72, 0, 1);
      col.setRGB(
        THREE.MathUtils.lerp(0.76, 0.87, foam),
        THREE.MathUtils.lerp(0.67, 0.81, foam),
        THREE.MathUtils.lerp(0.46, 0.65, foam)
      );
    } else if (h > 7.4) {
      // Snow caps on high alpine peaks
      col.setHex(0xedf4fa);
    } else if (h > 4.6) {
      // Exposed mountain granite
      const t = THREE.MathUtils.clamp((h - 4.6) / 3.0, 0, 1);
      col.setRGB(
        THREE.MathUtils.lerp(0.38, 0.52, t),
        THREE.MathUtils.lerp(0.38, 0.53, t),
        THREE.MathUtils.lerp(0.4, 0.57, t)
      );
    } else if (my < 185 && mx > 270 && mx < 640) {
      // Frozen Northern Tundra
      col.setHex(0x9fb0bf);
    } else if (my > 495 && mx > 280 && mx < 740) {
      // Southern Golden Desert & Dunes
      col.setHex(0xc9a05c);
    } else if (mx < 365 && my > 350 && my < 545) {
      // Western Sylvaria Emerald Forest
      col.setHex(0x2a4f28);
    } else if (mx > 670 && my > 290) {
      // Eastern Steppe Grasslands
      col.setHex(0x6d6c37);
    } else {
      // Central Heartland Rolling Plains
      const shade = 0.85 + Math.sin(mx * 0.06) * Math.cos(my * 0.06) * 0.1;
      col.setRGB(0.28 * shade, 0.42 * shade, 0.21 * shade);
    }

    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

export function buildBorderOverlayGeometry(): THREE.BufferGeometry {
  const segX = 120;
  const segZ = 84;
  const geo = new THREE.PlaneGeometry(MAP_WIDTH_3D, MAP_DEPTH_3D, segX, segZ);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const mx = worldToMapX(pos.getX(i));
    const my = worldToMapY(pos.getZ(i));
    const h = mapTerrainHeight(mx, my);
    pos.setY(i, Math.max(-0.5, h + 0.14));
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Dynamically draws a Voronoi political border + regional tint texture over the 3D terrain.
 * Whenever a settlement changes kingdom on conquest, calling updateTerritoryCanvas refreshes borders live!
 */
export function drawTerritoryCanvas(
  canvas: HTMLCanvasElement,
  settlements: Record<string, Settlement>,
  kingdoms: Record<KingdomId, Kingdom>
): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  const data = img.data;

  const sList = Object.values(settlements);
  const ownerGrid = new Int16Array(w * h);
  ownerGrid.fill(-1);

  const kingdomKeys = Object.keys(kingdoms) as KingdomId[];
  const kIndexMap = new Map<KingdomId, number>();
  const kRgb: Array<[number, number, number]> = [];
  kingdomKeys.forEach((kId, idx) => {
    kIndexMap.set(kId, idx);
    const c = new THREE.Color(kingdoms[kId].color || '#888888');
    kRgb.push([Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255)]);
  });

  // Pass 1: Assign land pixels to closest settlement's kingdom
  for (let py = 0; py < h; py++) {
    const my = (py / h) * 700;
    for (let px = 0; px < w; px++) {
      const mx = (px / w) * 1000;
      if (isPointAtSea(mx, my)) continue;

      let bestDist = Infinity;
      let bestK = -1;
      for (let i = 0; i < sList.length; i++) {
        const s = sList[i];
        const dx = mx - s.x;
        const dy = my - s.y;
        const weight = s.type === 'city' ? 0.72 : s.type === 'castle' ? 0.92 : 1.05;
        const d = (dx * dx + dy * dy) * weight;
        if (d < bestDist) {
          bestDist = d;
          bestK = kIndexMap.get(s.kingdomId) ?? -1;
        }
      }
      ownerGrid[py * w + px] = bestK;
    }
  }

  // Pass 2: Shade translucent territory wash & crisp political border edges
  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      const idx = py * w + px;
      const kIdx = ownerGrid[idx];
      if (kIdx < 0) continue;

      const [r, g, b] = kRgb[kIdx];
      let isBorder = false;
      if (px > 0 && ownerGrid[idx - 1] !== kIdx) isBorder = true;
      else if (px < w - 1 && ownerGrid[idx + 1] !== kIdx) isBorder = true;
      else if (py > 0 && ownerGrid[idx - w] !== kIdx) isBorder = true;
      else if (py < h - 1 && ownerGrid[idx + w] !== kIdx) isBorder = true;

      // Also thicken 1px inland borders slightly for readability
      let isInnerBorder = false;
      if (!isBorder && px > 1 && py > 1 && px < w - 2 && py < h - 2) {
        if (
          ownerGrid[idx - 2] !== kIdx ||
          ownerGrid[idx + 2] !== kIdx ||
          ownerGrid[idx - w * 2] !== kIdx ||
          ownerGrid[idx + w * 2] !== kIdx
        ) {
          isInnerBorder = true;
        }
      }

      const p4 = idx * 4;
      if (isBorder) {
        data[p4] = Math.min(255, Math.round(r * 1.15 + 35));
        data[p4 + 1] = Math.min(255, Math.round(g * 1.15 + 35));
        data[p4 + 2] = Math.min(255, Math.round(b * 1.15 + 35));
        data[p4 + 3] = 225;
      } else if (isInnerBorder) {
        data[p4] = r;
        data[p4 + 1] = g;
        data[p4 + 2] = b;
        data[p4 + 3] = 140;
      } else {
        data[p4] = r;
        data[p4 + 1] = g;
        data[p4 + 2] = b;
        data[p4 + 3] = 44;
      }
    }
  }

  ctx.putImageData(img, 0, 0);
}

export function createTerrainGrainTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#dcdcdc';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const v = 195 + Math.floor(Math.random() * 55);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 4, 2 + Math.random() * 4);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 16);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export interface SettlementVisualNode {
  id: string;
  group: THREE.Group;
  flagMesh: THREE.Mesh;
  flagTrimMesh: THREE.Mesh;
  siegeGroup: THREE.Group;
  blockadeRing: THREE.Mesh;
  hitBox: THREE.Mesh;
}

export function buildSettlementMapModel(
  s: Settlement,
  kingdomColor: string,
  secondaryColor: string,
  stoneTex: THREE.Texture,
  woodTex: THREE.Texture
): SettlementVisualNode {
  const group = new THREE.Group();
  const yBase = Math.max(0.35, mapTerrainHeight(s.x, s.y));
  group.position.set(mapToWorldX(s.x), yBase, mapToWorldZ(s.y));

  const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.85, metalness: 0.05 });
  const roofMat = new THREE.MeshStandardMaterial({
    color: s.biome === 'desert' ? 0xc29e65 : s.biome === 'snow' ? 0x4b5c6e : 0x7c3426,
    roughness: 0.82,
  });
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.85 });

  if (s.type === 'city') {
    // Stone base ring & outer walls
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 3.1, 1.4, 8), stoneMat);
    wall.position.y = 0.7;
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);

    // Corner turrets
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 2.3, 8), stoneMat);
      t.position.set(Math.cos(ang) * 2.55, 1.15, Math.sin(ang) * 2.55);
      t.castShadow = true;
      const tr = new THREE.Mesh(new THREE.ConeGeometry(0.65, 0.9, 8), roofMat);
      tr.position.set(t.position.x, 2.75, t.position.z);
      group.add(t, tr);
    }

    // Central Citadel Keep + Warm Beacon Spire
    const keep = new THREE.Mesh(new THREE.BoxGeometry(1.8, 3.1, 1.8), stoneMat);
    keep.position.y = 1.55;
    keep.castShadow = true;
    const keepRoof = new THREE.Mesh(new THREE.ConeGeometry(1.5, 1.5, 4), roofMat);
    keepRoof.position.y = 3.85;
    keepRoof.rotation.y = Math.PI / 4;
    const beacon = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.45, 0.45),
      new THREE.MeshBasicMaterial({ color: 0xffb347 })
    );
    beacon.position.set(0, 2.7, 0.92);
    group.add(keep, keepRoof, beacon);

    // Port Wooden Pier if Coastal City
    if (s.hasPort) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.3, 3.2), woodMat);
      pier.position.set(-2.9, 0.25, 1.5);
      pier.rotation.y = 0.4;
      group.add(pier);
    }
  } else if (s.type === 'castle') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.5, 2.8), stoneMat);
    base.position.y = 0.75;
    base.castShadow = true;
    group.add(base);

    [
      [-1.3, -1.3],
      [1.3, -1.3],
      [-1.3, 1.3],
      [1.3, 1.3],
    ].forEach(([tx, tz]) => {
      const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 2.4, 8), stoneMat);
      turret.position.set(tx, 1.2, tz);
      turret.castShadow = true;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.85, 8), roofMat);
      cone.position.set(tx, 2.82, tz);
      group.add(turret, cone);
    });

    const keep = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.5, 1.2), stoneMat);
    keep.position.y = 1.25;
    group.add(keep);
  } else {
    // Rural Agricultural Village
    [
      [-0.9, 0.4, 0.2],
      [0.9, 0.5, -0.3],
      [0, -0.8, 0.5],
    ].forEach(([hx, hz, rot]) => {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.65, 0.75), woodMat);
      body.position.set(hx, 0.32, hz);
      body.rotation.y = rot;
      body.castShadow = true;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.55, 4), roofMat);
      roof.position.set(hx, 0.9, hz);
      roof.rotation.y = rot + Math.PI / 4;
      group.add(body, roof);
    });
  }

  // Tall Banner Pole & Waving Kingdom Flag
  const poleH = s.type === 'city' ? 6.4 : s.type === 'castle' ? 5.1 : 3.2;
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.08, poleH, 6),
    new THREE.MeshStandardMaterial({ color: 0xd9c282, metalness: 0.5, roughness: 0.4 })
  );
  pole.position.set(0, poleH / 2 + 0.5, 0);
  group.add(pole);

  const flagMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(kingdomColor),
    roughness: 0.6,
    side: THREE.DoubleSide,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(secondaryColor),
    roughness: 0.5,
    side: THREE.DoubleSide,
  });
  const flagW = s.type === 'city' ? 2.2 : s.type === 'castle' ? 1.8 : 1.25;
  const flagH = s.type === 'city' ? 1.3 : s.type === 'castle' ? 1.05 : 0.75;
  const flagMesh = new THREE.Mesh(new THREE.PlaneGeometry(flagW, flagH, 4, 2), flagMat);
  flagMesh.position.set(flagW / 2 + 0.05, poleH - flagH / 2 + 0.4, 0);
  const flagTrimMesh = new THREE.Mesh(new THREE.BoxGeometry(flagW * 0.25, flagH * 0.35, 0.06), trimMat);
  flagTrimMesh.position.set(flagW * 0.42, poleH - flagH / 2 + 0.4, 0);
  group.add(flagMesh, flagTrimMesh);

  // Siege Camp Visual Group (toggled when s.underSiegeBy is active)
  const siegeGroup = new THREE.Group();
  const siegeRing = new THREE.Mesh(
    new THREE.RingGeometry(3.3, 3.85, 24),
    new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
  );
  siegeRing.rotation.x = -Math.PI / 2;
  siegeRing.position.y = 0.25;
  siegeGroup.add(siegeRing);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const tent = new THREE.Mesh(
      new THREE.ConeGeometry(0.55, 0.85, 4),
      new THREE.MeshStandardMaterial({ color: 0xc2412d, roughness: 0.85 })
    );
    tent.position.set(Math.cos(a) * 3.8, 0.42, Math.sin(a) * 3.8);
    siegeGroup.add(tent);
  }
  siegeGroup.visible = Boolean(s.underSiegeBy);
  group.add(siegeGroup);

  // Naval Blockade Ring (visible when s.blockadedBy is set)
  const blockadeRing = new THREE.Mesh(
    new THREE.RingGeometry(4.3, 5.1, 28),
    new THREE.MeshBasicMaterial({
      color: 0xe11d48,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
    })
  );
  blockadeRing.rotation.x = -Math.PI / 2;
  blockadeRing.position.y = 0.22;
  blockadeRing.visible = Boolean(s.blockadedBy);
  group.add(blockadeRing);

  // Shady Port Lantern Glow Beacon
  if (s.isShadyPort) {
    const lanternPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.1, 2.2, 6),
      woodMat
    );
    lanternPost.position.set(2.2, 1.1, 1.6);
    const lanternBulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xa855f7 })
    );
    lanternBulb.position.set(2.2, 2.3, 1.6);
    group.add(lanternPost, lanternBulb);
  }

  // Invisible Raycast Hitbox
  const hitBox = new THREE.Mesh(
    new THREE.CylinderGeometry(s.type === 'city' ? 4.2 : 3.3, s.type === 'city' ? 4.2 : 3.3, 6.5, 8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitBox.position.y = 2.8;
  hitBox.userData = { pickType: 'settlement', id: s.id };
  group.add(hitBox);

  return { id: s.id, group, flagMesh, flagTrimMesh, siegeGroup, blockadeRing, hitBox };
}

export function buildHideoutMapModel(h: Hideout, woodTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  const isSeaCove = h.kind === 'pirate_cove' || h.kind === 'smuggler_cove';
  const darkWood = new THREE.MeshStandardMaterial({ map: woodTex, color: 0x5c3d28, roughness: 0.9 });
  const tentMat = new THREE.MeshStandardMaterial({
    color: isSeaCove ? 0x6b1d2f : h.kind === 'desert_den' ? 0x9c6e3b : 0x3f2e24,
    roughness: 0.85,
  });

  if (isSeaCove) {
    // Pirate cove wooden dock + moored skiff + crimson skull banner
    const dock = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.28, 1.4), darkWood);
    dock.position.y = 0.22;
    const skiff = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.45, 2.0), darkWood);
    skiff.position.set(1.4, 0.25, 0.4);
    skiff.rotation.y = 0.4;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.8, 5), darkWood);
    pole.position.set(-0.6, 1.4, 0);
    const flag = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 0.72),
      new THREE.MeshStandardMaterial({ color: 0x1a1a1f, side: THREE.DoubleSide })
    );
    flag.position.set(-0.05, 2.4, 0);
    const lantern = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0xf97316 })
    );
    lantern.position.set(-0.6, 2.85, 0);
    g.add(dock, skiff, pole, flag, lantern);
  } else {
    // Land Outlaw Camp / Ruins
    [
      [-0.85, 0.4],
      [0.85, 0.35],
      [0, -0.8],
    ].forEach(([tx, tz]) => {
      const tent = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.05, 5), tentMat);
      tent.position.set(tx, 0.52, tz);
      g.add(tent);
    });
    const fire = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 0.55, 6),
      new THREE.MeshBasicMaterial({ color: 0xf97316 })
    );
    fire.position.set(0, 0.28, 0.1);
    g.add(fire);
  }

  const aura = new THREE.Mesh(
    new THREE.RingGeometry(1.5, 1.85, 18),
    new THREE.MeshBasicMaterial({
      color: isSeaCove ? 0xf43f5e : 0xf59e0b,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.7,
    })
  );
  aura.rotation.x = -Math.PI / 2;
  aura.position.y = 0.14;
  g.add(aura);
  return g;
}

export function buildShipwreckMapModel(woodTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0x4c321d, roughness: 0.92 });
  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.55, 2.4), hullMat);
  hull.rotation.set(0.18, 0.25, 0.38);
  hull.position.y = 0.18;
  const brokenMast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.6, 5), hullMat);
  brokenMast.rotation.z = 0.52;
  brokenMast.position.set(0.2, 0.65, 0);
  const crate = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.4, 0.45),
    new THREE.MeshStandardMaterial({ color: 0xb0864a, roughness: 0.85 })
  );
  crate.position.set(-1.05, 0.12, 0.7);
  const glint = new THREE.Mesh(
    new THREE.RingGeometry(1.2, 1.45, 16),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
  );
  glint.rotation.x = -Math.PI / 2;
  glint.position.y = 0.1;
  g.add(hull, brokenMast, crate, glint);
  return g;
}

export function buildMapArmyToken(
  kind: 'player' | 'lord' | 'caravan' | 'bandit' | 'ship' | 'sea_caravan' | 'smuggler' | 'patrol',
  primaryColor: string,
  secondaryColor: string,
  isKing = false
): THREE.Group {
  const g = new THREE.Group();
  const mainMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(primaryColor), roughness: 0.65 });
  const trimMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(secondaryColor), roughness: 0.45, metalness: 0.35 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x613e22, roughness: 0.85 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xbac2ce, metalness: 0.75, roughness: 0.35 });

  if (kind === 'ship' || kind === 'sea_caravan' || kind === 'smuggler' || kind === 'patrol') {
    const scale = kind === 'smuggler' ? 0.85 : kind === 'patrol' ? 1.08 : 1.0;
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.15 * scale, 0.65, 2.55 * scale), woodMat);
    hull.position.y = 0.38;
    hull.castShadow = true;
    const bow = new THREE.Mesh(new THREE.ConeGeometry(0.55 * scale, 1.0, 4), woodMat);
    bow.rotation.x = -Math.PI / 2;
    bow.rotation.z = Math.PI / 4;
    bow.position.set(0, 0.42, -1.65 * scale);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.4 * scale, 6), woodMat);
    mast.position.set(0, 1.5, -0.1);
    const sail = new THREE.Mesh(
      new THREE.PlaneGeometry(1.55 * scale, 1.25 * scale),
      new THREE.MeshStandardMaterial({ color: new THREE.Color(primaryColor), side: THREE.DoubleSide, roughness: 0.7 })
    );
    sail.position.set(0, 1.65, 0.05);
    g.add(hull, bow, mast, sail);

    if (kind === 'sea_caravan') {
      const cargo = new THREE.Mesh(
        new THREE.BoxGeometry(0.72, 0.42, 1.05),
        new THREE.MeshStandardMaterial({ color: 0xc29b58, roughness: 0.8 })
      );
      cargo.position.set(0, 0.82, 0.45);
      g.add(cargo);
    } else if (kind === 'patrol') {
      const pennant = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.35), trimMat);
      pennant.position.set(0.38, 2.5, -0.1);
      g.add(pennant);
    }
  } else if (kind === 'caravan') {
    const cart = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.65, 1.4), woodMat);
    cart.position.set(0, 0.45, 0.25);
    cart.castShadow = true;
    const canopy = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.5, 1.3, 8, 1, false, 0, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0xe6dcc5, roughness: 0.85 })
    );
    canopy.rotation.z = Math.PI / 2;
    canopy.rotation.y = Math.PI / 2;
    canopy.position.set(0, 0.78, 0.25);
    const mule = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 0.9), woodMat);
    mule.position.set(0, 0.45, -1.05);
    g.add(cart, canopy, mule);
  } else {
    // Cavalry / Commander Rider + Shield & Banner
    const horse = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 1.32, 8),
      new THREE.MeshStandardMaterial({ color: 0x4b311e, roughness: 0.76 })
    );
    horse.rotation.x = Math.PI / 2;
    horse.position.set(0, 0.5, 0);
    horse.castShadow = true;
    const horseNeck = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.42, 0.24),
      new THREE.MeshStandardMaterial({ color: 0x4b311e, roughness: 0.76 })
    );
    horseNeck.position.set(0, 0.8, 0.56);
    horseNeck.rotation.x = 0.45;
    const rider = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.2, 0.65, 8), mainMat);
    rider.position.set(0, 1.05, 0);
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), isKing || kind === 'player' ? trimMat : steelMat);
    helm.position.set(0, 1.52, 0);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.5, 5), woodMat);
    pole.position.set(0.32, 1.55, 0);
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.62), mainMat);
    banner.position.set(0.82, 2.38, 0);
    g.add(horse, horseNeck, rider, helm, pole, banner);

    if (kind === 'player' || kind === 'lord') {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.95, 1.24, 20),
        new THREE.MeshBasicMaterial({
          color: kind === 'player' ? 0xf5d16c : new THREE.Color(primaryColor),
          side: THREE.DoubleSide,
          transparent: true,
          opacity: kind === 'player' ? 0.95 : 0.65,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.12;
      g.add(ring);
    }
  }

  return g;
}

export function buildCampaignClouds(): THREE.Group {
  const clouds = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xf4f7fb,
    roughness: 0.95,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  for (let i = 0; i < 16; i++) {
    const cluster = new THREE.Group();
    const puffs = 3 + (i % 3);
    for (let p = 0; p < puffs; p++) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(3.5 + (p % 2) * 1.6, 1), mat);
      puff.scale.set(1.4, 0.42, 1.0);
      puff.position.set((p - 1) * 3.8, (p % 2) * 0.6, ((i + p) % 3 - 1) * 2.1);
      cluster.add(puff);
    }
    cluster.position.set(
      -105 + ((i * 37) % 210),
      23 + (i % 4) * 2.2,
      -68 + ((i * 29) % 136)
    );
    clouds.add(cluster);
  }
  return clouds;
}
