import * as THREE from 'three';
import { ShipType, TroopType } from '../types/game';

export interface ProceduralTextures {
  grass: THREE.CanvasTexture;
  sand: THREE.CanvasTexture;
  snow: THREE.CanvasTexture;
  stone: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  cobble: THREE.CanvasTexture;
  cobbleBump: THREE.CanvasTexture;
  wood: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  water: THREE.CanvasTexture;
  waterBump: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextures {
  const makeTex = (
    draw: (ctx: CanvasRenderingContext2D, size: number) => void,
    repeat = 12,
    isLinear = false
  ) => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    draw(ctx, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = isLinear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
    tex.anisotropy = Math.min(8, maxAnisotropy);
    return tex;
  };

  const grass = makeTex((ctx, s) => {
    ctx.fillStyle = '#364a27';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 1400; i++) {
      ctx.fillStyle =
        i % 4 === 0 ? '#4d6635' : i % 3 === 0 ? '#2b3c1d' : i % 2 === 0 ? '#5c723e' : '#3d532b';
      const gx = Math.random() * s;
      const gy = Math.random() * s;
      ctx.fillRect(gx, gy, 2 + Math.random() * 3, 4 + Math.random() * 7);
    }
    for (let i = 0; i < 65; i++) {
      ctx.fillStyle = 'rgba(132, 146, 78, 0.25)';
      ctx.beginPath();
      ctx.arc(Math.random() * s, Math.random() * s, 2 + Math.random() * 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 26);

  const sand = makeTex((ctx, s) => {
    ctx.fillStyle = '#b9965d';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 8) {
      ctx.fillStyle = y % 16 === 0 ? 'rgba(218, 186, 126, 0.24)' : 'rgba(140, 105, 56, 0.16)';
      ctx.fillRect(0, y, s, 4);
    }
    for (let i = 0; i < 750; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#caa86f' : '#9c7944';
      ctx.fillRect(Math.random() * s, Math.random() * s, 4 + Math.random() * 7, 2);
    }
  }, 24);

  const snow = makeTex((ctx, s) => {
    ctx.fillStyle = '#d5e0ec';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 550; i++) {
      ctx.fillStyle = i % 3 === 0 ? '#f2f7fc' : i % 2 === 0 ? '#bcc9d8' : '#e4edf6';
      ctx.fillRect(Math.random() * s, Math.random() * s, 6 + Math.random() * 10, 3);
    }
  }, 24);

  const drawStonePattern = (ctx: CanvasRenderingContext2D, s: number, bumpMode: boolean) => {
    ctx.fillStyle = bumpMode ? '#303030' : '#4a4e54';
    ctx.fillRect(0, 0, s, s);
    const rows = 8;
    const rh = s / rows;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * 24;
      for (let x = -32; x < s; x += 48) {
        const shade = bumpMode
          ? 145 + Math.floor(Math.random() * 70)
          : 78 + Math.floor(Math.random() * 32);
        ctx.fillStyle = bumpMode
          ? `rgb(${shade},${shade},${shade})`
          : `rgb(${shade},${shade + 2},${shade + 6})`;
        ctx.fillRect(x + offset + 2, r * rh + 2, 44, rh - 4);
        if (!bumpMode) {
          ctx.fillStyle = 'rgba(255,255,255,0.08)';
          ctx.fillRect(x + offset + 2, r * rh + 2, 44, 3);
        }
      }
    }
  };
  const stone = makeTex((ctx, s) => drawStonePattern(ctx, s, false), 4);
  const stoneBump = makeTex((ctx, s) => drawStonePattern(ctx, s, true), 4, true);

  const drawCobblePattern = (ctx: CanvasRenderingContext2D, s: number, bumpMode: boolean) => {
    ctx.fillStyle = bumpMode ? '#282828' : '#3a3733';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 24) {
      for (let x = 0; x < s; x += 24) {
        const v = bumpMode ? 150 + Math.floor(Math.random() * 70) : 74 + Math.floor(Math.random() * 34);
        ctx.fillStyle = bumpMode ? `rgb(${v},${v},${v})` : `rgb(${v + 5},${v + 1},${v - 5})`;
        ctx.beginPath();
        ctx.roundRect(x + 2 + (y % 48 ? 6 : 0), y + 2, 18, 18, 5);
        ctx.fill();
      }
    }
  };
  const cobble = makeTex((ctx, s) => drawCobblePattern(ctx, s, false), 14);
  const cobbleBump = makeTex((ctx, s) => drawCobblePattern(ctx, s, true), 14, true);

  const drawWoodPattern = (ctx: CanvasRenderingContext2D, s: number, bumpMode: boolean) => {
    ctx.fillStyle = bumpMode ? '#6e6e6e' : '#5c3b20';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 16) {
      ctx.fillStyle = bumpMode
        ? y % 32 === 0
          ? '#d2d2d2'
          : '#b4b4b4'
        : y % 32 === 0
        ? '#6c4729'
        : '#4e311a';
      ctx.fillRect(0, y, s, 14);
      for (let gx = 0; gx < s; gx += 28) {
        ctx.fillStyle = bumpMode ? 'rgba(90,90,90,0.35)' : 'rgba(38,20,10,0.22)';
        ctx.fillRect(gx, y + 4 + ((gx + y) % 5), 18, 2);
      }
      ctx.fillStyle = bumpMode ? '#222222' : '#341e0d';
      ctx.fillRect(0, y + 14, s, 2);
    }
  };
  const wood = makeTex((ctx, s) => drawWoodPattern(ctx, s, false), 2);
  const woodBump = makeTex((ctx, s) => drawWoodPattern(ctx, s, true), 2, true);

  const drawWaterPattern = (ctx: CanvasRenderingContext2D, s: number, bumpMode: boolean) => {
    ctx.fillStyle = bumpMode ? '#7a7a7a' : '#0b324e';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 650; i++) {
      if (bumpMode) {
        const l = i % 2 === 0 ? 185 : 70;
        ctx.fillStyle = `rgba(${l},${l},${l},0.45)`;
      } else {
        ctx.fillStyle = i % 3 === 0 ? '#165277' : i % 2 === 0 ? '#09283e' : '#2a759d';
      }
      ctx.fillRect(Math.random() * s, Math.random() * s, 14 + Math.random() * 24, 2 + Math.random() * 3);
    }
  };
  const water = makeTex((ctx, s) => drawWaterPattern(ctx, s, false), 18);
  const waterBump = makeTex((ctx, s) => drawWaterPattern(ctx, s, true), 18, true);

  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 64;
  shadowCanvas.height = 64;
  const sCtx = shadowCanvas.getContext('2d')!;
  const grad = sCtx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(0,0,0,0.62)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.26)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, 64, 64);
  const contactShadow = new THREE.CanvasTexture(shadowCanvas);

  return {
    grass,
    sand,
    snow,
    stone,
    stoneBump,
    cobble,
    cobbleBump,
    wood,
    woodBump,
    water,
    waterBump,
    contactShadow,
  };
}

export function createSkyDomeMesh(): {
  mesh: THREE.Mesh;
  uniforms: {
    uTopColor: { value: THREE.Color };
    uHorizonColor: { value: THREE.Color };
    uBottomColor: { value: THREE.Color };
  };
} {
  const uniforms = {
    uTopColor: { value: new THREE.Color(0x285684) },
    uHorizonColor: { value: new THREE.Color(0x9dc2dc) },
    uBottomColor: { value: new THREE.Color(0x243444) },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uBottomColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = h >= 0.0
          ? mix(uHorizonColor, uTopColor, pow(clamp(h, 0.0, 1.0), 0.58))
          : mix(uHorizonColor, uBottomColor, clamp(-h * 3.0, 0.0, 1.0));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(285, 24, 16), mat);
  mesh.frustumCulled = false;
  return { mesh, uniforms };
}

export function groundHeightAt(x: number, z: number, biome: string, flatCenter = false): number {
  const dist = Math.hypot(x, z);
  const centerFlatten = flatCenter ? THREE.MathUtils.smoothstep(dist, 24, 52) : 1;
  if (biome === 'mountain') {
    return (Math.sin(x * 0.045) * Math.cos(z * 0.045) * 3.2 + Math.sin(x * 0.11) * 0.6) * centerFlatten;
  }
  if (biome === 'desert') {
    return (Math.sin(x * 0.03 + z * 0.02) * 1.9 + Math.cos(z * 0.05) * 0.8) * centerFlatten;
  }
  return (Math.sin(x * 0.035) * Math.cos(z * 0.032) * 1.45 + Math.sin(x * 0.08 + z * 0.07) * 0.35) * centerFlatten;
}

export interface SoldierRig {
  root: THREE.Group;
  weaponPivot: THREE.Group;
  shieldPivot?: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  horseLegs?: THREE.Mesh[];
  riderGroup?: THREE.Group;
  capeMesh?: THREE.Mesh;
  windupGlow?: THREE.Mesh;
}

/**
 * Builds a richly detailed composite 3D soldier or mounted knight grounded at y = 0.
 */
export function buildSoldierRig(
  troopType: TroopType | 'player',
  factionColorHex: string,
  secondaryColorHex: string,
  isMounted: boolean,
  isPlayer = false,
  contactShadowTex?: THREE.Texture,
  isCommander = false
): SoldierRig {
  const root = new THREE.Group();

  const factionMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(factionColorHex),
    roughness: 0.62,
    metalness: 0.12,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(secondaryColorHex),
    roughness: 0.38,
    metalness: 0.58,
  });
  const isElite =
    troopType === 'royal_guard' || troopType === 'heavy_cavalry' || isPlayer || isCommander;
  const steelMat = new THREE.MeshStandardMaterial({
    color: isElite ? 0xd9dee6 : 0x8e96a3,
    roughness: isElite ? 0.22 : 0.38,
    metalness: 0.88,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x4b311c,
    roughness: 0.78,
    metalness: 0.06,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xd9ad8b,
    roughness: 0.7,
    metalness: 0.02,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x6b4728,
    roughness: 0.82,
    metalness: 0.03,
  });

  if (contactShadowTex) {
    const shadowDisc = new THREE.Mesh(
      new THREE.CircleGeometry(isMounted ? 1.15 : 0.56, 12),
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
      })
    );
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.03;
    root.add(shadowDisc);
  }

  const riderGroup = new THREE.Group();
  let horseLegs: THREE.Mesh[] | undefined;

  if (isMounted) {
    const horseColor =
      isPlayer || isCommander
        ? 0x261a14
        : troopType === 'heavy_cavalry'
        ? 0x452c1d
        : 0x744d33;
    const horseMat = new THREE.MeshStandardMaterial({ color: horseColor, roughness: 0.68, metalness: 0.06 });
    const maneMat = new THREE.MeshStandardMaterial({ color: 0x1a120d, roughness: 0.85 });

    const horseGroup = new THREE.Group();
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.36, 1.5, 10), horseMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 1.16, 0);
    barrel.castShadow = true;
    horseGroup.add(barrel);

    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), horseMat);
    chest.position.set(0, 1.18, 0.62);
    chest.castShadow = true;
    const haunch = new THREE.Mesh(new THREE.SphereGeometry(0.39, 10, 8), horseMat);
    haunch.position.set(0, 1.16, -0.62);
    haunch.castShadow = true;
    horseGroup.add(chest, haunch);

    // Barding / caparison for heavy cavalry, commander, or player
    if (troopType === 'heavy_cavalry' || isPlayer || isCommander) {
      const barding = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.56, 1.48), factionMat);
      barding.position.set(0, 1.12, 0.02);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.08, 1.5), trimMat);
      trim.position.set(0, 0.86, 0.02);
      horseGroup.add(barding, trim);
    }

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.27, 0.78, 8), horseMat);
    neck.position.set(0, 1.62, 0.78);
    neck.rotation.x = 0.52;
    neck.castShadow = true;
    horseGroup.add(neck);

    const mane = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.14), maneMat);
    mane.position.set(0, 1.68, 0.66);
    mane.rotation.x = 0.52;
    horseGroup.add(mane);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.29, 0.48), horseMat);
    head.position.set(0, 1.98, 1.08);
    head.rotation.x = 0.38;
    const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.34, 8), horseMat);
    snout.rotation.x = Math.PI / 2 + 0.38;
    snout.position.set(0, 1.85, 1.32);
    horseGroup.add(head, snout);

    for (const ex of [-0.09, 0.09]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 5), horseMat);
      ear.position.set(ex, 2.18, 0.94);
      horseGroup.add(ear);
    }

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.72, 6), maneMat);
    tail.position.set(0, 0.98, -1.04);
    tail.rotation.x = -0.35;
    horseGroup.add(tail);

    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.66), leatherMat);
    saddle.position.set(0, 1.56, -0.04);
    horseGroup.add(saddle);

    const legGeo = new THREE.CylinderGeometry(0.085, 0.068, 0.88, 7);
    const legOffsets: [number, number][] = [
      [-0.24, 0.62],
      [0.24, 0.62],
      [-0.24, -0.62],
      [0.24, -0.62],
    ];
    horseLegs = legOffsets.map(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, horseMat);
      leg.position.set(lx, 0.44, lz);
      leg.castShadow = true;
      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.1, 7), maneMat);
      hoof.position.set(0, -0.4, 0);
      leg.add(hoof);
      horseGroup.add(leg);
      return leg;
    });

    root.add(horseGroup);
    riderGroup.position.set(0, 1.44, -0.04);
  }

  // Humanoid Legs + Greaves
  const isHeavy =
    troopType === 'heavy_infantry' ||
    troopType === 'heavy_cavalry' ||
    troopType === 'royal_guard' ||
    isPlayer ||
    isCommander;
  const legGeo = new THREE.CylinderGeometry(0.11, 0.095, 0.74, 8);
  const leftLeg = new THREE.Mesh(legGeo, isHeavy ? steelMat : leatherMat);
  leftLeg.position.set(-0.14, 0.37, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(legGeo, isHeavy ? steelMat : leatherMat);
  rightLeg.position.set(0.14, 0.37, 0);
  rightLeg.castShadow = true;
  riderGroup.add(leftLeg, rightLeg);

  // Torso + Sculpted Breastplate + Belt
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.24, 0.72, 10),
    isHeavy ? steelMat : factionMat
  );
  torso.scale.set(1.05, 1, 0.72);
  torso.position.set(0, 1.08, 0);
  torso.castShadow = true;
  riderGroup.add(torso);

  const tabard = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.66, 0.36), factionMat);
  tabard.position.set(0, 1.04, 0);
  riderGroup.add(tabard);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 0.39), leatherMat);
  belt.position.set(0, 0.78, 0);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.11, 0.41), trimMat);
  buckle.position.set(0, 0.78, 0);
  riderGroup.add(belt, buckle);

  if (isHeavy) {
    const pauldronL = new THREE.Mesh(new THREE.SphereGeometry(0.18, 9, 8), steelMat);
    pauldronL.position.set(-0.34, 1.38, 0);
    const pauldronR = new THREE.Mesh(new THREE.SphereGeometry(0.18, 9, 8), steelMat);
    pauldronR.position.set(0.34, 1.38, 0);
    riderGroup.add(pauldronL, pauldronR);
  }

  // Flowing Cape for Player, Commanders, Royal Guard
  let capeMesh: THREE.Mesh | undefined;
  if (isPlayer || isCommander || troopType === 'royal_guard') {
    const cape = new THREE.Mesh(
      new THREE.PlaneGeometry(0.62, 0.96, 3, 4),
      new THREE.MeshStandardMaterial({
        color: isCommander && !isPlayer ? 0x8b1e24 : new THREE.Color(factionColorHex),
        roughness: 0.72,
        side: THREE.DoubleSide,
      })
    );
    cape.position.set(0, 1.0, -0.26);
    cape.rotation.x = 0.22;
    cape.castShadow = true;
    riderGroup.add(cape);
    capeMesh = cape;
  }

  // Head + Helmet + Crest/Crown
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.165, 10, 10), skinMat);
  head.position.set(0, 1.62, 0);
  head.castShadow = true;
  riderGroup.add(head);

  const helm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.205, 0.26, 12),
    troopType === 'archers' ? leatherMat : steelMat
  );
  helm.position.set(0, 1.72, 0);
  const helmDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    troopType === 'archers' ? leatherMat : steelMat
  );
  helmDome.position.set(0, 1.84, 0);
  riderGroup.add(helm, helmDome);

  if (isPlayer || troopType === 'royal_guard' || troopType === 'heavy_cavalry' || isCommander) {
    const plume = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.36), trimMat);
    plume.position.set(0, 1.98, -0.04);
    riderGroup.add(plume);
  }

  if (isCommander) {
    const crownBand = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.08, 12), trimMat);
    crownBand.position.set(0, 1.86, 0);
    riderGroup.add(crownBand);
    root.scale.setScalar(1.12);
  }

  // Shield on Left Arm (curved/rimmed + metallic boss)
  const isRanged = troopType === 'archers' || troopType === 'crossbowmen';
  let shieldPivot: THREE.Group | undefined;
  if (!isRanged) {
    shieldPivot = new THREE.Group();
    shieldPivot.position.set(-0.38, 1.06, 0.14);
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.68, 0.46), factionMat);
    shield.rotation.y = 0.25;
    shield.castShadow = true;
    const shieldRim = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.72, 0.5), steelMat);
    shieldRim.scale.set(0.85, 1.02, 1.02);
    shieldRim.position.set(0.006, 0, 0);
    shieldRim.rotation.y = 0.25;
    const boss = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), trimMat);
    boss.scale.set(0.45, 1, 1);
    boss.position.set(-0.04, 0.02, 0);
    shieldPivot.add(shieldRim, shield, boss);
    riderGroup.add(shieldPivot);
  } else {
    // Quiver on back for archers/crossbowmen
    const quiver = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.5, 7), leatherMat);
    quiver.position.set(-0.14, 1.24, -0.22);
    quiver.rotation.z = -0.35;
    riderGroup.add(quiver);
  }

  // Weapon Pivot on Right Arm
  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(0.38, 1.32, 0.06);

  let windupGlow: THREE.Mesh | undefined;
  if (troopType === 'archers') {
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.035, 6, 12, Math.PI), woodMat);
    bow.rotation.z = -Math.PI / 2;
    bow.position.set(0, -0.1, 0.28);
    weaponPivot.add(bow);
  } else if (troopType === 'crossbowmen') {
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.62), woodMat);
    stock.position.set(0, -0.15, 0.3);
    const prod = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.05, 0.06), steelMat);
    prod.position.set(0, -0.15, 0.56);
    weaponPivot.add(stock, prod);
  } else if (isMounted && !isPlayer && !isCommander) {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.038, 2.35, 6), woodMat);
    shaft.rotation.x = Math.PI / 2.4;
    shaft.position.set(0, -0.05, 0.7);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.28, 6), steelMat);
    tip.rotation.x = Math.PI / 2.4;
    tip.position.set(0, 0.26, 1.78);
    const pennant = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.2), factionMat);
    pennant.position.set(0, 0.14, 1.45);
    pennant.rotation.y = Math.PI / 2;
    weaponPivot.add(shaft, tip, pennant);
  } else {
    const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.07), trimMat);
    hilt.position.set(0, -0.15, 0.24);
    const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), trimMat);
    pommel.position.set(0, -0.25, 0.22);
    const bladeLen = isPlayer || isCommander || troopType === 'royal_guard' ? 1.06 : 0.82;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.045, bladeLen, 0.105), steelMat);
    blade.position.set(0, bladeLen * 0.5 - 0.15, 0.24);
    blade.rotation.x = 0.35;
    blade.castShadow = true;
    weaponPivot.add(hilt, pommel, blade);

    if (!isPlayer) {
      windupGlow = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 8, 8),
        new THREE.MeshBasicMaterial({
          color: 0xf97316,
          transparent: true,
          opacity: 0.85,
        })
      );
      windupGlow.position.set(0, bladeLen * 0.65, 0.35);
      windupGlow.visible = false;
      weaponPivot.add(windupGlow);
    }
  }

  riderGroup.add(weaponPivot);
  root.add(riderGroup);

  return {
    root,
    weaponPivot,
    shieldPivot,
    leftLeg,
    rightLeg,
    horseLegs,
    riderGroup,
    capeMesh,
    windupGlow,
  };
}

/**
 * Builds an enriched medieval stone castle fortification grounded cleanly at y = 0.
 */
export function buildCastleFortress(
  stoneTex: THREE.Texture,
  woodTex: THREE.Texture,
  bannerColor: string,
  stoneBump?: THREE.Texture,
  woodBump?: THREE.Texture,
  enableLights = false
): { group: THREE.Group; gateDoor: THREE.Mesh; torchLights: THREE.PointLight[] } {
  const group = new THREE.Group();
  const torchLights: THREE.PointLight[] = [];

  const stoneMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    bumpMap: stoneBump,
    bumpScale: 0.14,
    roughness: 0.84,
    metalness: 0.06,
  });
  const darkStoneMat = new THREE.MeshStandardMaterial({
    color: 0x383b43,
    roughness: 0.9,
    metalness: 0.08,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    bumpMap: woodBump,
    bumpScale: 0.08,
    roughness: 0.86,
    metalness: 0.03,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x262930,
    roughness: 0.45,
    metalness: 0.85,
  });
  const bannerMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(bannerColor),
    roughness: 0.65,
    side: THREE.DoubleSide,
  });

  const wallH = 8.5;
  const wallThick = 3.2;

  const frontLeft = new THREE.Mesh(new THREE.BoxGeometry(20, wallH, wallThick), stoneMat);
  frontLeft.position.set(-16, wallH / 2, 24);
  frontLeft.castShadow = true;
  frontLeft.receiveShadow = true;

  const frontRight = new THREE.Mesh(new THREE.BoxGeometry(20, wallH, wallThick), stoneMat);
  frontRight.position.set(16, wallH / 2, 24);
  frontRight.castShadow = true;
  frontRight.receiveShadow = true;

  const gateArch = new THREE.Mesh(new THREE.BoxGeometry(12, 3.2, wallThick + 0.5), stoneMat);
  gateArch.position.set(0, wallH - 1.2, 24);
  gateArch.castShadow = true;

  // Iron Portcullis Bars above gate opening
  for (let bx = -4; bx <= 4; bx += 1.6) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.5, 6), ironMat);
    bar.position.set(bx, 6.2, 25.4);
    group.add(bar);
  }

  const gateDoor = new THREE.Mesh(new THREE.BoxGeometry(10, 5.8, 0.9), woodMat);
  gateDoor.position.set(0, 2.9, 24);
  gateDoor.castShadow = true;

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallThick, wallH, 48), stoneMat);
  leftWall.position.set(-26, wallH / 2, 0);
  leftWall.castShadow = true;
  leftWall.receiveShadow = true;

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(wallThick, wallH, 48), stoneMat);
  rightWall.position.set(26, wallH / 2, 0);
  rightWall.castShadow = true;
  rightWall.receiveShadow = true;

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(52, wallH, wallThick), stoneMat);
  backWall.position.set(0, wallH / 2, -24);
  backWall.castShadow = true;
  backWall.receiveShadow = true;

  // Wooden Wall Walkways behind front battlements
  const walkL = new THREE.Mesh(new THREE.BoxGeometry(18, 0.4, 2.4), woodMat);
  walkL.position.set(-16, wallH - 0.8, 21.8);
  const walkR = new THREE.Mesh(new THREE.BoxGeometry(18, 0.4, 2.4), woodMat);
  walkR.position.set(16, wallH - 0.8, 21.8);

  group.add(frontLeft, frontRight, gateArch, gateDoor, leftWall, rightWall, backWall, walkL, walkR);

  for (let x = -24; x <= 24; x += 4) {
    const merlon = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.4, 0.9), darkStoneMat);
    merlon.position.set(x, wallH + 0.7, 25.1);
    group.add(merlon);
  }

  const towerPositions: [number, number, number][] = [
    [-26, 24, 13],
    [26, 24, 13],
    [-26, -24, 13],
    [26, -24, 13],
    [-6.5, 24.5, 11.5],
    [6.5, 24.5, 11.5],
  ];
  towerPositions.forEach(([tx, tz, th]) => {
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, th, 14), stoneMat);
    cyl.position.set(tx, th / 2, tz);
    cyl.castShadow = true;
    cyl.receiveShadow = true;
    const parapet = new THREE.Mesh(new THREE.CylinderGeometry(3.55, 3.35, 1.1, 14), darkStoneMat);
    parapet.position.set(tx, th + 0.3, tz);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.9, 3.6, 14), darkStoneMat);
    roof.position.set(tx, th + 2.2, tz);
    roof.castShadow = true;
    group.add(cyl, parapet, roof);
  });

  // Central Grand Keep
  const keep = new THREE.Mesh(new THREE.BoxGeometry(16, 16, 14), stoneMat);
  keep.position.set(0, 8, -4);
  keep.castShadow = true;
  keep.receiveShadow = true;
  const keepRoof = new THREE.Mesh(new THREE.ConeGeometry(11.5, 5, 4), darkStoneMat);
  keepRoof.position.set(0, 18.5, -4);
  keepRoof.rotation.y = Math.PI / 4;
  group.add(keep, keepRoof);

  // Torch Sconces & PointLights beside Gatehouse
  [
    [-6.2, 4.6, 26.2],
    [6.2, 4.6, 26.2],
  ].forEach(([tx, ty, tz]) => {
    const sconce = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.08, 0.9, 6), ironMat);
    sconce.position.set(tx, ty, tz);
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.52, 6),
      new THREE.MeshBasicMaterial({ color: 0xff9a2e })
    );
    flame.position.set(tx, ty + 0.62, tz);
    group.add(sconce, flame);

    if (enableLights) {
      const pt = new THREE.PointLight(0xff8c32, 16, 26, 1.8);
      pt.position.set(tx, ty + 0.7, tz + 0.4);
      group.add(pt);
      torchLights.push(pt);
    }
  });

  // Banners
  [
    [-6.5, 14.5, 24.5],
    [6.5, 14.5, 24.5],
    [0, 21.5, -4],
  ].forEach(([bx, by, bz]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.5, 6), woodMat);
    pole.position.set(bx, by + 2, bz);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.35), bannerMat);
    flag.position.set(bx + 1.15, by + 3.4, bz);
    group.add(pole, flag);
  });

  return { group, gateDoor, torchLights };
}

/**
 * Builds an enriched medieval town square with glowing windows, market stalls, barrels, trees & fountain.
 */
export function buildMedievalTown(
  stoneTex: THREE.Texture,
  woodTex: THREE.Texture,
  cobbleTex: THREE.Texture,
  bannerColor: string,
  stoneBump?: THREE.Texture,
  woodBump?: THREE.Texture,
  cobbleBump?: THREE.Texture,
  enableLights = false
): THREE.Group {
  const group = new THREE.Group();

  const cobbleMat = new THREE.MeshStandardMaterial({
    map: cobbleTex,
    bumpMap: cobbleBump,
    bumpScale: 0.1,
    roughness: 0.85,
    metalness: 0.05,
  });
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(35, 36), cobbleMat);
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.y = 0.04;
  plaza.receiveShadow = true;
  group.add(plaza);

  const plasterMat = new THREE.MeshStandardMaterial({ color: 0xd8cdb8, roughness: 0.85 });
  const timberMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    bumpMap: woodBump,
    bumpScale: 0.06,
    roughness: 0.8,
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x703425, roughness: 0.8 });
  const stoneMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    bumpMap: stoneBump,
    bumpScale: 0.12,
    roughness: 0.85,
  });
  const bannerMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(bannerColor), roughness: 0.62 });
  const warmWinMat = new THREE.MeshStandardMaterial({
    color: 0xffd17a,
    emissive: 0xff9a2e,
    emissiveIntensity: enableLights ? 1.15 : 0.3,
    roughness: 0.4,
  });

  const houses: [number, number, number, number][] = [
    [-22, -14, 0.3, 1.1],
    [-24, 6, 1.4, 1.0],
    [-16, 22, 0.8, 1.2],
    [22, -12, -0.4, 1.1],
    [24, 8, -1.5, 1.0],
    [16, 22, -0.9, 1.15],
  ];

  houses.forEach(([hx, hz, rot, scale]) => {
    const house = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(7 * scale, 5 * scale, 6 * scale), plasterMat);
    base.position.y = 2.5 * scale;
    base.castShadow = true;
    base.receiveShadow = true;

    const beam = new THREE.Mesh(new THREE.BoxGeometry(7.2 * scale, 0.5 * scale, 6.2 * scale), timberMat);
    beam.position.y = 4.9 * scale;

    const roof = new THREE.Mesh(new THREE.ConeGeometry(5.5 * scale, 3.4 * scale, 4), roofMat);
    roof.position.y = 6.7 * scale;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;

    const door = new THREE.Mesh(new THREE.BoxGeometry(1.4 * scale, 2.5 * scale, 0.3), timberMat);
    door.position.set(0, 1.25 * scale, 3 * scale);

    for (const wx of [-1.85 * scale, 1.85 * scale]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.0 * scale, 1.1 * scale, 0.2), warmWinMat);
      win.position.set(wx, 3.2 * scale, 3.01 * scale);
      house.add(win);
    }

    house.add(base, beam, roof, door);
    house.position.set(hx, 0, hz);
    house.rotation.y = rot;
    group.add(house);
  });

  // Grand Town Hall / Keep at North (-Z)
  const keep = new THREE.Mesh(new THREE.BoxGeometry(15, 11, 11), stoneMat);
  keep.position.set(0, 5.5, -24);
  keep.castShadow = true;
  keep.receiveShadow = true;
  const keepRoof = new THREE.Mesh(new THREE.ConeGeometry(10.5, 4.5, 4), roofMat);
  keepRoof.position.set(0, 13.2, -24);
  keepRoof.rotation.y = Math.PI / 4;
  group.add(keep, keepRoof);

  // Market Stalls + Barrels
  const stallPositions: [number, number, string][] = [
    [-11, 4, '#b83d2c'],
    [-11, -3, '#c89b3c'],
    [11, 4, '#2f6d9e'],
    [11, -3, '#3b7c47'],
  ];
  stallPositions.forEach(([sx, sz, awningCol]) => {
    const stall = new THREE.Group();
    const counter = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.1, 1.6), timberMat);
    counter.position.y = 0.55;
    counter.castShadow = true;
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.16, 2.4),
      new THREE.MeshStandardMaterial({ color: new THREE.Color(awningCol), roughness: 0.7 })
    );
    awning.position.set(0, 2.5, 0);
    awning.rotation.x = 0.18;
    for (const px of [-1.6, 1.6]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.5, 6), timberMat);
      post.position.set(px, 1.25, 0.8);
      stall.add(post);
    }
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.34, 0.85, 8), timberMat);
    barrel.position.set(2.15, 0.42, 0.4);
    barrel.castShadow = true;
    stall.add(counter, awning, barrel);
    stall.position.set(sx, 0, sz);
    group.add(stall);
  });

  // Central Fountain with Water Surface & Monument
  const fountainBase = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 0.9, 16), stoneMat);
  fountainBase.position.set(0, 0.45, 0);
  fountainBase.receiveShadow = true;
  const fountainWater = new THREE.Mesh(
    new THREE.CircleGeometry(2.9, 16),
    new THREE.MeshStandardMaterial({ color: 0x2a7ea8, roughness: 0.15, metalness: 0.45 })
  );
  fountainWater.rotation.x = -Math.PI / 2;
  fountainWater.position.set(0, 0.92, 0);
  const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.75, 4.4, 8), stoneMat);
  obelisk.position.set(0, 2.2, 0);
  obelisk.castShadow = true;
  const flagBanner = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 0.08), bannerMat);
  flagBanner.position.set(0.8, 4.0, 0);
  group.add(fountainBase, fountainWater, obelisk, flagBanner);

  if (enableLights) {
    const plazaLight = new THREE.PointLight(0xffa640, 18, 36, 1.6);
    plazaLight.position.set(0, 5.2, 0);
    group.add(plazaLight);
  }

  return group;
}

/**
 * Builds an enriched medieval wooden warship / galley grounded with deck at y = 1.6.
 */
export function buildMedievalWarship(
  woodTex: THREE.Texture,
  sailColorHex: string,
  trimColorHex: string,
  scale = 1,
  shipClass: ShipType = 'war_galley',
  woodBump?: THREE.Texture
): THREE.Group {
  const ship = new THREE.Group();

  const hullMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    bumpMap: woodBump,
    bumpScale: 0.08,
    roughness: 0.82,
    metalness: 0.05,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x382212, roughness: 0.88 });
  const sailMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(sailColorHex),
    roughness: 0.7,
    side: THREE.DoubleSide,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(trimColorHex),
    roughness: 0.42,
    metalness: 0.5,
  });

  const widthMult = shipClass === 'scout_ship' ? 0.82 : shipClass === 'war_galleon' ? 1.18 : 1.0;
  const lenMult = shipClass === 'scout_ship' ? 0.85 : shipClass === 'war_galleon' ? 1.24 : 1.0;
  const deckW = 9.6 * widthMult;
  const deckL = 22 * lenMult;

  const deck = new THREE.Mesh(new THREE.BoxGeometry(deckW, 0.5, deckL), hullMat);
  deck.position.set(0, 1.35, 0);
  deck.receiveShadow = true;
  deck.castShadow = true;
  ship.add(deck);

  const lowerHull = new THREE.Mesh(new THREE.BoxGeometry(deckW * 0.88, 2.2, deckL * 0.89), darkWoodMat);
  lowerHull.position.set(0, 0.3, 0);
  ship.add(lowerHull);

  const bow = new THREE.Mesh(new THREE.ConeGeometry(4.4 * widthMult, 6.2, 4), darkWoodMat);
  bow.rotation.x = -Math.PI / 2;
  bow.rotation.z = Math.PI / 4;
  bow.scale.set(1, 0.5, 1);
  bow.position.set(0, 0.9, -deckL * 0.62);
  ship.add(bow);

  // Bowsprit spar
  const bowsprit = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 6.5, 6), darkWoodMat);
  bowsprit.rotation.x = Math.PI / 2 - 0.32;
  bowsprit.position.set(0, 2.7, -deckL * 0.62);
  ship.add(bowsprit);

  // Side Bulwarks + Mounted War Shields along rail
  for (const sx of [-deckW * 0.48, deckW * 0.48]) {
    const railFront = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.1, deckL * 0.29), hullMat);
    railFront.position.set(sx, 2.1, -deckL * 0.31);
    const railBack = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.1, deckL * 0.29), hullMat);
    railBack.position.set(sx, 2.1, deckL * 0.31);
    ship.add(railFront, railBack);

    if (shipClass !== 'merchant_ship') {
      for (const rz of [-deckL * 0.38, -deckL * 0.24, deckL * 0.24, deckL * 0.38]) {
        const shield = new THREE.Mesh(
          new THREE.CylinderGeometry(0.55, 0.55, 0.1, 10),
          rz % 2 === 0 ? sailMat : trimMat
        );
        shield.rotation.z = Math.PI / 2;
        shield.position.set(sx + (sx > 0 ? 0.26 : -0.26), 2.15, rz);
        ship.add(shield);
      }
    }
  }

  const sternH = shipClass === 'war_galleon' ? 2.7 : shipClass === 'scout_ship' ? 1.1 : 1.8;
  const stern = new THREE.Mesh(new THREE.BoxGeometry(deckW * 0.96, sternH, 4.8), hullMat);
  stern.position.set(0, 1.55 + sternH / 2, deckL * 0.39);
  stern.castShadow = true;
  const trimBand = new THREE.Mesh(new THREE.BoxGeometry(deckW * 0.99, 0.25, deckL + 0.1), trimMat);
  trimBand.position.set(0, 1.55, 0);

  // Brass Stern Lantern
  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffb347 })
  );
  lantern.position.set(0, 1.9 + sternH, deckL * 0.5);
  ship.add(stern, trimBand, lantern);

  const mastH = shipClass === 'war_galleon' ? 19 : shipClass === 'scout_ship' ? 14 : 16;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, mastH, 8), darkWoodMat);
  mast.position.set(0, 1.5 + mastH / 2, -1);
  mast.castShadow = true;
  const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 11.5 * widthMult, 6), darkWoodMat);
  yard.rotation.z = Math.PI / 2;
  yard.position.set(0, mastH - 1.8, -1);
  const sail = new THREE.Mesh(new THREE.PlaneGeometry(10.5 * widthMult, 8.2, 6, 4), sailMat);
  sail.position.set(0, mastH - 5.9, -0.7);
  const sPos = sail.geometry.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const px = sPos.getX(i);
    const py = sPos.getY(i);
    const curve = Math.cos((px / (5.5 * widthMult)) * 1.2) * Math.cos((py / 4.2) * 1.1) * 1.1;
    sPos.setZ(i, curve);
  }
  sail.geometry.computeVertexNormals();

  // Masthead Pennant
  const mastPennant = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.7), trimMat);
  mastPennant.position.set(1.3, mastH + 1.1, -1);
  ship.add(mast, yard, sail, mastPennant);

  if (shipClass === 'war_galleon') {
    const foreMast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 13.5, 7), darkWoodMat);
    foreMast.position.set(0, 8.2, -deckL * 0.3);
    const foreSail = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 6.2, 4, 3), sailMat);
    foreSail.position.set(0, 9.2, -deckL * 0.3 + 0.3);
    ship.add(foreMast, foreSail);
  }

  if (shipClass === 'merchant_ship' || shipClass === 'transport_cog') {
    const crateMat = new THREE.MeshStandardMaterial({ color: 0x9b7242, roughness: 0.88 });
    [
      [-2.1, 1.95, 2.2],
      [2.1, 1.95, 2.2],
      [0, 1.95, 3.6],
    ].forEach(([cx, cy, cz]) => {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.85, 1.3), crateMat);
      crate.position.set(cx, cy, cz);
      crate.castShadow = true;
      ship.add(crate);
    });
  }

  if (shipClass !== 'merchant_ship') {
    for (let oz = -deckL * 0.32; oz <= deckL * 0.32; oz += 2.9) {
      for (const side of [-1, 1]) {
        const oar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 5.2, 5), darkWoodMat);
        oar.rotation.z = side * 1.18;
        oar.position.set(side * (deckW * 0.59), 0.75, oz);
        ship.add(oar);
      }
    }
  }

  ship.scale.setScalar(scale);
  return ship;
}
