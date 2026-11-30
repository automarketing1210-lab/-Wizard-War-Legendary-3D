import * as THREE from 'three';

export interface ForestMountParams {
  scene: THREE.Scene;
  sampleGroundY: (x: number, z: number) => number;
  isPointInKeep: (x: number, z: number, pad?: number) => boolean;
  dungeonGratePos: { x: number; y: number; z: number };
  northGateX: number;
  maxAniso: number;
  castShadow: boolean;
}

export interface ForestHandle {
  dispose: () => void;
}

export interface ArchedWindowLibrary {
  prisonFrameGeo: THREE.BufferGeometry;
  prisonGlowGeo: THREE.BufferGeometry;
  prisonGrilleGeo: THREE.BufferGeometry;
  gothicFrameGeo: THREE.BufferGeometry;
  gothicGlowGeo: THREE.BufferGeometry;
  gothicGrilleGeo: THREE.BufferGeometry;
  biforaFrameGeo: THREE.BufferGeometry;
  biforaGlowGeo: THREE.BufferGeometry;
  biforaGrilleGeo: THREE.BufferGeometry;
  dispose: () => void;
}

export interface HeraldryHandle {
  textures: THREE.Texture[];
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
  swayingBanners: THREE.Mesh[];
  bannerMaterial: THREE.MeshStandardMaterial;
}

function normalizeAndMerge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const nonIndexed = parts.map((raw) => {
    const g = raw.index ? raw.toNonIndexed() : raw.clone();
    if (!g.attributes.normal) {
      g.computeVertexNormals();
    }
    if (!g.attributes.uv) {
      const count = g.attributes.position.count;
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    raw.dispose();
    return g;
  });

  const totalVerts = nonIndexed.reduce((acc, g) => acc + g.attributes.position.count, 0);
  const pos = new Float32Array(totalVerts * 3);
  const norm = new Float32Array(totalVerts * 3);
  const uv = new Float32Array(totalVerts * 2);

  let vOffset = 0;
  for (const g of nonIndexed) {
    const pArr = g.attributes.position.array as Float32Array;
    const nArr = g.attributes.normal.array as Float32Array;
    const uArr = g.attributes.uv.array as Float32Array;
    pos.set(pArr, vOffset * 3);
    norm.set(nArr, vOffset * 3);
    uv.set(uArr, vOffset * 2);
    vOffset += g.attributes.position.count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  merged.computeBoundingSphere();
  return merged;
}

// ---------------------------------------------------------------------------
// 1. PROCEDURAL TEXTURES (Seven Seals Heraldry, Needles, Broadleaf, Bark)
// ---------------------------------------------------------------------------

export function createSevenSealsHeraldryTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const cvs = document.createElement('canvas');
  cvs.width = size;
  cvs.height = size;
  const ctx = cvs.getContext('2d')!;

  // Royal Crimson Woven Fabric Backdrop
  const bg = ctx.createLinearGradient(0, 0, size, size);
  bg.addColorStop(0, '#680e24');
  bg.addColorStop(0.5, '#4b0819');
  bg.addColorStop(1, '#310410');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Fine cloth cross-weave texture
  ctx.strokeStyle = 'rgba(255, 220, 170, 0.045)';
  ctx.lineWidth = 1;
  for (let i = 0; i < size; i += 6) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // Outer Gold Brocade Trim
  ctx.strokeStyle = '#d6a646';
  ctx.lineWidth = 14;
  ctx.strokeRect(20, 20, size - 40, size - 40);
  ctx.strokeStyle = '#f2d07a';
  ctx.lineWidth = 3;
  ctx.strokeRect(34, 34, size - 68, size - 68);

  const cx = size * 0.5;
  const cy = size * 0.5;

  // Radiant Aura Behind Seal Ring
  const halo = ctx.createRadialGradient(cx, cy, 20, cx, cy, 185);
  halo.addColorStop(0, 'rgba(255, 196, 86, 0.36)');
  halo.addColorStop(0.55, 'rgba(214, 146, 52, 0.14)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, 185, 0, Math.PI * 2);
  ctx.fill();

  // Golden Ring of the Seven Seals
  ctx.strokeStyle = '#e7bd5e';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(cx, cy, 134, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#9a6e22';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 114, 0, Math.PI * 2);
  ctx.stroke();

  // Vertical Sword of Aurelia
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 165);
  ctx.lineTo(cx + 12, cy - 125);
  ctx.lineTo(cx + 9, cy + 75);
  ctx.lineTo(cx - 9, cy + 75);
  ctx.lineTo(cx - 12, cy - 125);
  ctx.closePath();
  ctx.fill();

  // Gold Crossguard & Pommel
  ctx.fillStyle = '#eab955';
  ctx.fillRect(cx - 54, cy + 68, 108, 14);
  ctx.fillRect(cx - 7, cy + 82, 14, 46);
  ctx.beginPath();
  ctx.arc(cx, cy + 138, 15, 0, Math.PI * 2);
  ctx.fill();

  // Glowing Heart-Seal Crystal at Center
  ctx.fillStyle = '#2dd4bf';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 42);
  ctx.lineTo(cx + 28, cy);
  ctx.lineTo(cx, cy + 42);
  ctx.lineTo(cx - 28, cy);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Seven Glowing Arcane Seal Medallions Around Ring
  for (let s = 0; s < 7; s++) {
    const a = -Math.PI / 2 + (s * Math.PI * 2) / 7;
    const sx = cx + Math.cos(a) * 134;
    const sy = cy + Math.sin(a) * 134;
    ctx.fillStyle = '#3b0916';
    ctx.beginPath();
    ctx.arc(sx, sy, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f8d878';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#5eead4';
    ctx.beginPath();
    ctx.arc(sx, sy, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(cvs);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

// Broadleaf & spruce cutout generators now live in Section 3 (RGBA alphaTest foliage sprays)

function createTreeBarkTexture(kind: 'conifer' | 'oak' | 'birch', maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const cvs = document.createElement('canvas');
  cvs.width = size;
  cvs.height = size;
  const ctx = cvs.getContext('2d')!;

  if (kind === 'birch') {
    ctx.fillStyle = '#d9d5cc';
    ctx.fillRect(0, 0, size, size);
    // Horizontal dark birch lenticels + flaky knots
    for (let i = 0; i < 110; i++) {
      const h1 = Math.sin(i * 41.7 + 1.1) * 43758.5453;
      const h2 = Math.sin(i * 77.3 + 5.3) * 29432.1234;
      const r1 = h1 - Math.floor(h1);
      const r2 = h2 - Math.floor(h2);
      ctx.fillStyle = i % 5 === 0 ? '#2b2826' : '#4a4540';
      ctx.fillRect(r1 * size, r2 * size, 12 + r1 * 28, 2 + (i % 3));
    }
  } else {
    ctx.fillStyle = kind === 'conifer' ? '#4a3122' : '#382c24';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 140; i++) {
      const h1 = Math.sin(i * 31.3 + 3.7) * 43758.5453;
      const h2 = Math.sin(i * 61.9 + 8.1) * 29432.1234;
      const r1 = h1 - Math.floor(h1);
      const r2 = h2 - Math.floor(h2);
      ctx.fillStyle = i % 2 === 0
        ? (kind === 'conifer' ? '#2e1d13' : '#231b15')
        : (kind === 'conifer' ? '#63412d' : '#4d3e32');
      ctx.fillRect(r1 * size, r2 * size, 3 + (i % 5), 24 + r2 * 45);
    }
  }

  const tex = new THREE.CanvasTexture(cvs);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

// ---------------------------------------------------------------------------
// 2. THREE ARCHITECTURAL STONE-ARCHED BARRED WINDOW STYLES (Enlarged & Detailed)
// ---------------------------------------------------------------------------

export function buildArchedWindowLibrary(): ArchedWindowLibrary {
  // TYPE 1: Wide Stone-Arched Prison / Casement Window (w ~ 3.8m, h ~ 6.6m)
  const buildPrisonFrame = (): THREE.BufferGeometry => {
    const outer = new THREE.Shape();
    outer.moveTo(-1.9, -2.9);
    outer.lineTo(-1.9, 1.1);
    outer.absarc(0, 1.1, 1.9, Math.PI, 0, true);
    outer.lineTo(1.9, -2.9);
    outer.closePath();

    const hole = new THREE.Path();
    hole.moveTo(-1.32, -2.55);
    hole.lineTo(-1.32, 1.1);
    hole.absarc(0, 1.1, 1.32, Math.PI, 0, true);
    hole.lineTo(1.32, -2.55);
    hole.closePath();
    outer.holes.push(hole);

    const archFrame = new THREE.ExtrudeGeometry(outer, {
      depth: 0.42,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 2,
      curveSegments: 14
    });

    // Keystone + heavy stone sill
    const keystone = new THREE.BoxGeometry(0.68, 0.92, 0.62);
    keystone.translate(0, 2.86, 0.22);

    const sill = new THREE.BoxGeometry(4.25, 0.48, 0.78);
    sill.translate(0, -2.95, 0.26);

    return normalizeAndMerge([archFrame, keystone, sill]);
  };

  const buildPrisonGlow = (): THREE.BufferGeometry => {
    const s = new THREE.Shape();
    s.moveTo(-1.34, -2.56);
    s.lineTo(-1.34, 1.1);
    s.absarc(0, 1.1, 1.34, Math.PI, 0, true);
    s.lineTo(1.34, -2.56);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false, curveSegments: 12 });
    g.translate(0, 0, 0.28);
    return normalizeAndMerge([g]);
  };

  const buildPrisonGrille = (): THREE.BufferGeometry => {
    const parts: THREE.BufferGeometry[] = [];
    // 4 heavy vertical iron bars running cleanly from the upper arch down into the stone sill
    const barPositions: Array<[number, number]> = [
      [-0.86, 4.4],
      [-0.29, 4.95],
      [0.29, 4.95],
      [0.86, 4.4]
    ];
    for (const [bx, bh] of barPositions) {
      const bar = new THREE.CylinderGeometry(0.085, 0.085, bh, 6);
      bar.translate(bx, -2.55 + bh * 0.5, 0.64);
      parts.push(bar);
    }
    // 2 horizontal riveted crossbars
    for (const by of [-1.25, 0.45]) {
      const hBar = new THREE.BoxGeometry(2.74, 0.16, 0.14);
      hBar.translate(0, by, 0.64);
      parts.push(hBar);
    }
    return normalizeAndMerge(parts);
  };

  // TYPE 2: Tall Pointed Gothic Arched Window (w ~ 3.5m, h ~ 8.6m)
  const buildGothicFrame = (): THREE.BufferGeometry => {
    const outer = new THREE.Shape();
    outer.moveTo(-1.75, -3.7);
    outer.lineTo(-1.75, 1.2);
    outer.quadraticCurveTo(-1.68, 3.2, 0, 4.4);
    outer.quadraticCurveTo(1.68, 3.2, 1.75, 1.2);
    outer.lineTo(1.75, -3.7);
    outer.closePath();

    const hole = new THREE.Path();
    hole.moveTo(-1.22, -3.32);
    hole.lineTo(-1.22, 1.2);
    hole.quadraticCurveTo(-1.12, 2.8, 0, 3.78);
    hole.quadraticCurveTo(1.12, 2.8, 1.22, 1.2);
    hole.lineTo(1.22, -3.32);
    hole.closePath();
    outer.holes.push(hole);

    const frame = new THREE.ExtrudeGeometry(outer, {
      depth: 0.42,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 2,
      curveSegments: 12
    });

    const sill = new THREE.BoxGeometry(3.95, 0.5, 0.78);
    sill.translate(0, -3.75, 0.25);

    return normalizeAndMerge([frame, sill]);
  };

  const buildGothicGlow = (): THREE.BufferGeometry => {
    const s = new THREE.Shape();
    s.moveTo(-1.24, -3.34);
    s.lineTo(-1.24, 1.2);
    s.quadraticCurveTo(-1.14, 2.8, 0, 3.8);
    s.quadraticCurveTo(1.14, 2.8, 1.24, 1.2);
    s.lineTo(1.24, -3.34);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false, curveSegments: 10 });
    g.translate(0, 0, 0.28);
    return normalizeAndMerge([g]);
  };

  const buildGothicGrille = (): THREE.BufferGeometry => {
    const parts: THREE.BufferGeometry[] = [];
    for (const [bx, bh] of [[-0.68, 5.8], [0, 7.0], [0.68, 5.8]] as Array<[number, number]>) {
      const bar = new THREE.CylinderGeometry(0.075, 0.075, bh, 6);
      bar.translate(bx, -3.32 + bh * 0.5, 0.64);
      parts.push(bar);
    }
    for (const by of [-1.7, 0.0, 1.55]) {
      const hBar = new THREE.BoxGeometry(2.5, 0.14, 0.14);
      hBar.translate(0, by, 0.64);
      parts.push(hBar);
    }
    return normalizeAndMerge(parts);
  };

  // TYPE 3: Twin Bifora Arched Tower Window (w ~ 4.7m, h ~ 6.7m)
  const buildBiforaFrame = (): THREE.BufferGeometry => {
    const outer = new THREE.Shape();
    outer.moveTo(-2.35, -3.0);
    outer.lineTo(-2.35, 1.15);
    outer.absarc(-1.08, 1.15, 1.27, Math.PI, 0, true);
    outer.absarc(1.08, 1.15, 1.27, Math.PI, 0, true);
    outer.lineTo(2.35, -3.0);
    outer.closePath();

    for (const cx of [-1.08, 1.08]) {
      const bay = new THREE.Path();
      bay.moveTo(cx - 0.82, -2.6);
      bay.lineTo(cx - 0.82, 1.15);
      bay.absarc(cx, 1.15, 0.82, Math.PI, 0, true);
      bay.lineTo(cx + 0.82, -2.6);
      bay.closePath();
      outer.holes.push(bay);
    }

    const frame = new THREE.ExtrudeGeometry(outer, {
      depth: 0.44,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 2,
      curveSegments: 10
    });

    // Central carved stone mullion column
    const mullion = new THREE.CylinderGeometry(0.24, 0.28, 3.85, 8);
    mullion.translate(0, -0.7, 0.34);

    const sill = new THREE.BoxGeometry(5.1, 0.52, 0.82);
    sill.translate(0, -3.02, 0.26);

    return normalizeAndMerge([frame, mullion, sill]);
  };

  const buildBiforaGlow = (): THREE.BufferGeometry => {
    const parts: THREE.BufferGeometry[] = [];
    for (const cx of [-1.08, 1.08]) {
      const s = new THREE.Shape();
      s.moveTo(cx - 0.84, -2.62);
      s.lineTo(cx - 0.84, 1.15);
      s.absarc(cx, 1.15, 0.84, Math.PI, 0, true);
      s.lineTo(cx + 0.84, -2.62);
      s.closePath();
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false, curveSegments: 10 });
      g.translate(0, 0, 0.28);
      parts.push(g);
    }
    return normalizeAndMerge(parts);
  };

  const buildBiforaGrille = (): THREE.BufferGeometry => {
    const parts: THREE.BufferGeometry[] = [];
    for (const cx of [-1.08, 1.08]) {
      for (const [dx, bh] of [[-0.42, 4.25], [0, 4.55], [0.42, 4.25]] as Array<[number, number]>) {
        const bar = new THREE.CylinderGeometry(0.068, 0.068, bh, 6);
        bar.translate(cx + dx, -2.6 + bh * 0.5, 0.64);
        parts.push(bar);
      }
      for (const by of [-1.1, 0.4]) {
        const hBar = new THREE.BoxGeometry(1.72, 0.13, 0.13);
        hBar.translate(cx, by, 0.64);
        parts.push(hBar);
      }
    }
    return normalizeAndMerge(parts);
  };

  const prisonFrameGeo = buildPrisonFrame();
  const prisonGlowGeo = buildPrisonGlow();
  const prisonGrilleGeo = buildPrisonGrille();
  const gothicFrameGeo = buildGothicFrame();
  const gothicGlowGeo = buildGothicGlow();
  const gothicGrilleGeo = buildGothicGrille();
  const biforaFrameGeo = buildBiforaFrame();
  const biforaGlowGeo = buildBiforaGlow();
  const biforaGrilleGeo = buildBiforaGrille();

  return {
    prisonFrameGeo,
    prisonGlowGeo,
    prisonGrilleGeo,
    gothicFrameGeo,
    gothicGlowGeo,
    gothicGrilleGeo,
    biforaFrameGeo,
    biforaGlowGeo,
    biforaGrilleGeo,
    dispose: () => {
      prisonFrameGeo.dispose();
      prisonGlowGeo.dispose();
      prisonGrilleGeo.dispose();
      gothicFrameGeo.dispose();
      gothicGlowGeo.dispose();
      gothicGrilleGeo.dispose();
      biforaFrameGeo.dispose();
      biforaGlowGeo.dispose();
      biforaGrilleGeo.dispose();
    }
  };
}

// ---------------------------------------------------------------------------
// 3. REALISTIC NON-SPHERICAL BRANCHING FOREST (RGBA Cutout Needles & Leaves)
// ---------------------------------------------------------------------------

function createSpruceBranchCutoutTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const cvs = document.createElement('canvas');
  cvs.width = size;
  cvs.height = size;
  const ctx = cvs.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  // Central woody branch spine + radiating secondary twigs
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#3b2619';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(size * 0.5, size * 0.96);
  ctx.lineTo(size * 0.5, size * 0.14);
  ctx.stroke();

  const shootYs = [0.82, 0.68, 0.54, 0.40, 0.27];
  shootYs.forEach((sy, idx) => {
    const span = 0.38 - idx * 0.055;
    for (const dir of [-1, 1]) {
      ctx.strokeStyle = '#3f2a1c';
      ctx.lineWidth = 5.5 - idx * 0.6;
      ctx.beginPath();
      ctx.moveTo(size * 0.5, size * sy);
      ctx.quadraticCurveTo(
        size * (0.5 + dir * span * 0.55),
        size * (sy - 0.05),
        size * (0.5 + dir * span),
        size * (sy - 0.13)
      );
      ctx.stroke();
    }
  });

  // Individual spruce/pine needle sprays radiating cleanly with transparent sky gaps
  for (let i = 0; i < 1250; i++) {
    const h1 = Math.sin(i * 43.17 + 1.9) * 43758.5453;
    const h2 = Math.sin(i * 79.31 + 5.1) * 29432.1234;
    const h3 = Math.sin(i * 21.73 + 8.3) * 18345.6789;
    const r1 = h1 - Math.floor(h1);
    const r2 = h2 - Math.floor(h2);
    const r3 = h3 - Math.floor(h3);

    const vFrac = 0.08 + r1 * 0.84;
    const halfMaxW = (0.14 + vFrac * 0.34) * size;
    const cx = size * 0.5 + (r2 * 2 - 1) * halfMaxW * (0.65 + 0.35 * Math.sin(vFrac * 18));
    const cy = size * vFrac;

    const sideSign = cx >= size * 0.5 ? 1 : -1;
    const needleAng = -Math.PI * 0.5 + sideSign * (0.35 + r3 * 0.95) + (r2 - 0.5) * 0.45;
    const needleLen = 18 + r3 * 22;

    if (r3 < 0.35) ctx.strokeStyle = 'rgba(20, 42, 24, 0.98)';
    else if (r3 < 0.72) ctx.strokeStyle = 'rgba(38, 72, 40, 0.98)';
    else ctx.strokeStyle = 'rgba(66, 108, 56, 0.98)';

    ctx.lineWidth = 2.6 + r3 * 1.4;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(needleAng) * needleLen, cy + Math.sin(needleAng) * needleLen);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(cvs);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createOakLeafSprayTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const cvs = document.createElement('canvas');
  cvs.width = size;
  cvs.height = size;
  const ctx = cvs.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  ctx.lineCap = 'round';
  // Forked dark woody twigs
  const branches: Array<[number, number, number, number, number]> = [
    [0.5, 0.96, 0.5, 0.45, 9],
    [0.5, 0.68, 0.24, 0.32, 6],
    [0.5, 0.64, 0.78, 0.30, 6],
    [0.5, 0.48, 0.36, 0.16, 4.5],
    [0.5, 0.46, 0.66, 0.18, 4.5]
  ];
  ctx.strokeStyle = '#382a1e';
  for (const [x0, y0, x1, y1, lw] of branches) {
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(x0 * size, y0 * size);
    ctx.lineTo(x1 * size, y1 * size);
    ctx.stroke();
  }

  // Distinct clustered oak leaves leaving natural gaps around outer silhouette
  const centers: Array<[number, number, number]> = [
    [0.5, 0.22, 0.16],
    [0.28, 0.34, 0.15],
    [0.74, 0.33, 0.15],
    [0.36, 0.54, 0.14],
    [0.64, 0.52, 0.14],
    [0.19, 0.52, 0.11],
    [0.82, 0.50, 0.11]
  ];

  for (let i = 0; i < 620; i++) {
    const c = centers[i % centers.length];
    const h1 = Math.sin(i * 53.31 + 2.7) * 43758.5453;
    const h2 = Math.sin(i * 89.17 + 6.1) * 29432.1234;
    const h3 = Math.sin(i * 23.83 + 1.9) * 18345.6789;
    const r1 = h1 - Math.floor(h1);
    const r2 = h2 - Math.floor(h2);
    const r3 = h3 - Math.floor(h3);

    const ang = r1 * Math.PI * 2;
    const rad = Math.sqrt(r2) * c[2] * size;
    const lx = c[0] * size + Math.cos(ang) * rad;
    const ly = c[1] * size + Math.sin(ang) * rad;

    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(r3 * Math.PI * 2);
    if (r3 < 0.32) ctx.fillStyle = '#2d4420';
    else if (r3 < 0.7) ctx.fillStyle = '#4a6b2d';
    else ctx.fillStyle = '#6b8c3b';

    const lw = 11 + r3 * 9;
    const lh = 6 + r3 * 5;
    ctx.beginPath();
    ctx.moveTo(-lw, 0);
    ctx.quadraticCurveTo(-lw * 0.4, -lh * 1.2, 0, -lh * 0.7);
    ctx.quadraticCurveTo(lw * 0.45, -lh * 1.25, lw, 0);
    ctx.quadraticCurveTo(lw * 0.45, lh * 1.25, 0, lh * 0.7);
    ctx.quadraticCurveTo(-lw * 0.4, lh * 1.2, -lw, 0);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(cvs);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createBirchLeafSprayTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const cvs = document.createElement('canvas');
  cvs.width = size;
  cvs.height = size;
  const ctx = cvs.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  ctx.lineCap = 'round';
  ctx.strokeStyle = '#574c44';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(size * 0.5, size * 0.95);
  ctx.quadraticCurveTo(size * 0.46, size * 0.52, size * 0.52, size * 0.14);
  ctx.stroke();

  const twigs: Array<[number, number, number, number]> = [
    [0.49, 0.72, 0.24, 0.46],
    [0.50, 0.66, 0.76, 0.40],
    [0.48, 0.44, 0.27, 0.22],
    [0.51, 0.38, 0.74, 0.19]
  ];
  ctx.lineWidth = 3.5;
  for (const [x0, y0, x1, y1] of twigs) {
    ctx.beginPath();
    ctx.moveTo(x0 * size, y0 * size);
    ctx.quadraticCurveTo(((x0 + x1) * 0.5) * size, (y0 - 0.1) * size, x1 * size, y1 * size);
    ctx.stroke();
  }

  const tufts: Array<[number, number, number]> = [
    [0.52, 0.19, 0.14],
    [0.27, 0.26, 0.13],
    [0.74, 0.24, 0.13],
    [0.24, 0.48, 0.12],
    [0.76, 0.44, 0.12],
    [0.50, 0.42, 0.14],
    [0.42, 0.64, 0.11]
  ];

  for (let i = 0; i < 480; i++) {
    const c = tufts[i % tufts.length];
    const h1 = Math.sin(i * 39.7 + 4.3) * 43758.5453;
    const h2 = Math.sin(i * 67.1 + 2.9) * 29432.1234;
    const h3 = Math.sin(i * 19.3 + 7.7) * 18345.6789;
    const r1 = h1 - Math.floor(h1);
    const r2 = h2 - Math.floor(h2);
    const r3 = h3 - Math.floor(h3);

    const ang = r1 * Math.PI * 2;
    const rad = Math.sqrt(r2) * c[2] * size;
    const lx = c[0] * size + Math.cos(ang) * rad;
    const ly = c[1] * size + Math.sin(ang) * rad;

    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(r3 * Math.PI * 2);
    if (r3 < 0.35) ctx.fillStyle = '#4e6f2c';
    else if (r3 < 0.72) ctx.fillStyle = '#6f8e38';
    else ctx.fillStyle = '#90a642';

    const s = 9 + r3 * 6;
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.quadraticCurveTo(s * 0.75, 0, 0, s * 0.85);
    ctx.quadraticCurveTo(-s * 0.75, 0, 0, -s);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(cvs);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

/**
 * Builds an intersecting 3-card foliage spray tuft (ZERO spherical polyhedra!).
 */
function buildCrossedSprayTuft(
  w: number,
  h: number,
  cx: number,
  cy: number,
  cz: number,
  tiltX: number,
  tiltZ: number,
  yawOffset: number
): THREE.BufferGeometry[] {
  const cards: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 3; k++) {
    const p = new THREE.PlaneGeometry(w, h);
    p.rotateX(tiltX + (k - 1) * 0.24);
    p.rotateZ(tiltZ + (k === 1 ? 0.22 : -0.14));
    p.rotateY(yawOffset + (k * Math.PI) / 3);
    p.translate(cx, cy, cz);
    cards.push(p);
  }
  return cards;
}

export function mountTrailerForest(params: ForestMountParams): ForestHandle {
  const { scene, sampleGroundY, isPointInKeep, dungeonGratePos, northGateX, maxAniso, castShadow } = params;

  const spruceBranchTex = createSpruceBranchCutoutTexture(maxAniso);
  const oakSprayTex = createOakLeafSprayTexture(maxAniso);
  const birchSprayTex = createBirchLeafSprayTexture(maxAniso);
  const coniferBarkTex = createTreeBarkTexture('conifer', maxAniso);
  const oakBarkTex = createTreeBarkTexture('oak', maxAniso);
  const birchBarkTex = createTreeBarkTexture('birch', maxAniso);

  const coniferBarkMat = new THREE.MeshStandardMaterial({
    map: coniferBarkTex,
    roughness: 0.94,
    metalness: 0.02
  });
  const oakBarkMat = new THREE.MeshStandardMaterial({
    map: oakBarkTex,
    roughness: 0.95,
    metalness: 0.02
  });
  const birchBarkMat = new THREE.MeshStandardMaterial({
    map: birchBarkTex,
    roughness: 0.85,
    metalness: 0.02
  });

  const makeCutoutMat = (tex: THREE.Texture) =>
    new THREE.MeshStandardMaterial({
      map: tex,
      alphaTest: 0.44,
      side: THREE.DoubleSide,
      roughness: 0.88,
      metalness: 0.02
    });

  const makeCutoutDepthMat = (tex: THREE.Texture) =>
    new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: tex,
      alphaTest: 0.44
    });

  const spruceCrownMat = makeCutoutMat(spruceBranchTex);
  const oakCrownMat = makeCutoutMat(oakSprayTex);
  const birchCrownMat = makeCutoutMat(birchSprayTex);

  const spruceDepthMat = makeCutoutDepthMat(spruceBranchTex);
  const oakDepthMat = makeCutoutDepthMat(oakSprayTex);
  const birchDepthMat = makeCutoutDepthMat(birchSprayTex);

  // 1) Alpine Spruce: Tapered Trunk + 6 Radial Tiers of Drooping Needle Bough Cards
  const spruceTrunkBase = new THREE.CylinderGeometry(0.14, 0.84, 15.8, 7);
  spruceTrunkBase.translate(0, 7.9, 0);

  const spruceParts: THREE.BufferGeometry[] = [];
  const spruceTiers: Array<{ y: number; r: number; len: number; boughs: number; droop: number }> = [
    { y: 4.5, r: 2.3, len: 4.9, boughs: 6, droop: 1.18 },
    { y: 6.7, r: 2.0, len: 4.4, boughs: 6, droop: 1.15 },
    { y: 8.8, r: 1.7, len: 3.9, boughs: 5, droop: 1.1 },
    { y: 10.8, r: 1.4, len: 3.3, boughs: 5, droop: 1.05 },
    { y: 12.7, r: 1.05, len: 2.7, boughs: 4, droop: 0.96 },
    { y: 14.5, r: 0.65, len: 2.2, boughs: 4, droop: 0.82 }
  ];
  spruceTiers.forEach((tier, tIdx) => {
    for (let b = 0; b < tier.boughs; b++) {
      const ang = (b / tier.boughs) * Math.PI * 2 + tIdx * 0.55;
      const bough = new THREE.PlaneGeometry(tier.len * 0.95, tier.len);
      // Base of texture is at local -Y; tip of branch is at +Y, so rotate down to radiate outward!
      bough.translate(0, tier.len * 0.42, 0);
      bough.rotateX(tier.droop);
      bough.rotateZ(((b % 2) * 2 - 1) * 0.16);
      bough.rotateY(ang);
      bough.translate(Math.sin(ang) * tier.r * 0.25, tier.y, Math.cos(ang) * tier.r * 0.25);
      spruceParts.push(bough);
    }
  });
  // Crossed top needle leader spire
  spruceParts.push(...buildCrossedSprayTuft(2.6, 3.8, 0, 16.0, 0, 0.05, 0, 0.3));
  const spruceCrownGeo = normalizeAndMerge(spruceParts);

  // 2) Mountain Scots Pine: Tall Curved Trunk + 4 Diverging Limbs + Flat Needle-Bough Fans
  const pTrunkMain = new THREE.CylinderGeometry(0.3, 0.78, 12.8, 7);
  pTrunkMain.rotateZ(0.05);
  pTrunkMain.translate(0, 6.4, 0);
  const pineLimbSpecs: Array<[number, number, number, number, number, number]> = [
    [0.62, 0.3, -1.45, 12.6, 0.45, 5.2],
    [-0.56, 1.4, 1.35, 12.9, -0.75, 4.9],
    [0.52, 2.7, 0.25, 13.3, 1.35, 4.5],
    [-0.44, 4.1, -0.45, 13.7, -1.15, 4.2]
  ];
  const pineTrunks: THREE.BufferGeometry[] = [pTrunkMain];
  const pineCrownParts: THREE.BufferGeometry[] = [];
  for (const [tilt, ry, lx, ly, lz, len] of pineLimbSpecs) {
    const limb = new THREE.CylinderGeometry(0.12, 0.28, len, 5);
    limb.rotateZ(tilt);
    limb.rotateY(ry);
    limb.translate(lx, ly, lz);
    pineTrunks.push(limb);

    // Wide flat-ish layered pine needle boughs perched on each limb tip
    const tipX = lx * 1.75;
    const tipY = ly + 2.1;
    const tipZ = lz * 1.75;
    pineCrownParts.push(...buildCrossedSprayTuft(5.2, 3.4, tipX, tipY, tipZ, 1.05, 0.12, ry));
  }
  pineCrownParts.push(...buildCrossedSprayTuft(6.2, 3.8, 0, 16.2, 0, 1.15, 0.05, 0.8));
  const pineTrunkGeo = normalizeAndMerge(pineTrunks);
  const pineCrownGeo = normalizeAndMerge(pineCrownParts);

  // 3) Mountain Oak: Gnarled Trunk + 5 Crooked Primary & Secondary Limbs + Star-Crossed Leaf Sprays
  const oTrunk = new THREE.CylinderGeometry(0.46, 1.12, 6.9, 8);
  oTrunk.translate(0, 3.45, 0);
  const oakLimbs: THREE.BufferGeometry[] = [oTrunk];
  const oakCrownParts: THREE.BufferGeometry[] = [];
  const oakOffsets: Array<[number, number, number, number, number, number, number]> = [
    [0.64, 0.2, -1.5, 7.6, 0.45, -2.9, 9.6],
    [-0.6, 1.45, 1.55, 7.5, -0.55, 2.9, 9.5],
    [0.54, 2.6, 0.35, 7.9, 1.55, 0.7, 9.9],
    [-0.56, 3.8, -0.5, 7.6, -1.5, -0.9, 9.6],
    [0.24, 5.1, 0.15, 8.8, 0.15, 0.25, 11.4]
  ];
  for (const [tilt, ry, ox, oy, oz, cx, cy] of oakOffsets) {
    const limb = new THREE.CylinderGeometry(0.14, 0.38, 4.9, 6);
    limb.rotateZ(tilt);
    limb.rotateY(ry);
    limb.translate(ox, oy, oz);
    oakLimbs.push(limb);

    const sub = new THREE.CylinderGeometry(0.08, 0.16, 2.9, 5);
    sub.rotateZ(-tilt * 0.65);
    sub.rotateY(ry + 0.8);
    sub.translate(cx * 0.72, cy - 0.5, oz * 1.45);
    oakLimbs.push(sub);

    oakCrownParts.push(
      ...buildCrossedSprayTuft(5.8, 4.9, cx, cy, oz * 1.75, 0.35, 0.18, ry)
    );
  }
  oakCrownParts.push(...buildCrossedSprayTuft(6.4, 5.2, 0, 11.8, 0, 0.28, -0.15, 1.1));
  const oakTrunkGeo = normalizeAndMerge(oakLimbs);
  const oakCrownGeo = normalizeAndMerge(oakCrownParts);

  // 4) Silver Mountain Birch: Slender White Trunk + Forked Branches + Airy Birch Leaf Sprays
  const bTrunk = new THREE.CylinderGeometry(0.15, 0.44, 8.4, 7);
  bTrunk.rotateZ(0.06);
  bTrunk.translate(0, 4.2, 0);
  const bFork1 = new THREE.CylinderGeometry(0.07, 0.16, 4.6, 5);
  bFork1.rotateZ(0.38);
  bFork1.translate(-0.75, 9.0, 0.25);
  const bFork2 = new THREE.CylinderGeometry(0.07, 0.15, 4.5, 5);
  bFork2.rotateZ(-0.34);
  bFork2.translate(0.8, 9.2, -0.25);
  const bFork3 = new THREE.CylinderGeometry(0.06, 0.14, 4.1, 5);
  bFork3.rotateX(0.3);
  bFork3.translate(0.1, 9.6, 0.65);
  const birchTrunkGeo = normalizeAndMerge([bTrunk, bFork1, bFork2, bFork3]);

  const birchCrownGeo = normalizeAndMerge([
    ...buildCrossedSprayTuft(4.5, 5.0, -1.35, 10.7, 0.45, 0.2, 0.12, 0.3),
    ...buildCrossedSprayTuft(4.3, 4.9, 1.45, 11.0, -0.45, -0.2, -0.12, 1.4),
    ...buildCrossedSprayTuft(4.0, 4.8, 0.15, 11.8, 0.9, 0.18, 0.1, 2.3),
    ...buildCrossedSprayTuft(4.4, 5.2, 0.0, 12.9, -0.1, 0.1, -0.08, 0.9)
  ]);

  // 5) Low Mountain Shrubs (crossed ragged leaf-spray planes)
  const shrubGeo = normalizeAndMerge([
    ...buildCrossedSprayTuft(3.2, 2.5, 0, 1.1, 0, 0.25, 0.15, 0.4)
  ]);

  type TreeSample = { x: number; y: number; z: number; scale: number; yaw: number; tint: number };
  const spruces: TreeSample[] = [];
  const pines: TreeSample[] = [];
  const oaks: TreeSample[] = [];
  const birches: TreeSample[] = [];
  const shrubs: TreeSample[] = [];

  for (let i = 0; i < 640; i++) {
    const h1 = Math.sin(i * 63.17 + 2.1) * 43758.5453;
    const h2 = Math.sin(i * 29.41 + 8.3) * 24634.6345;
    const h3 = Math.sin(i * 47.93 + 5.7) * 19283.4712;
    const r1 = h1 - Math.floor(h1);
    const r2 = h2 - Math.floor(h2);
    const r3 = h3 - Math.floor(h3);

    const ang = r1 * Math.PI * 2;
    const rad = 218 + r2 * 272;
    const tx = Math.sin(ang) * rad;
    const tz = Math.cos(ang) * rad;

    const riverZ = -268 + Math.sin(tx * 0.008) * 32;
    const distFromRiver = Math.abs(tz - riverZ);
    if (distFromRiver < 45 || Math.abs(tx - northGateX) < 25) continue;
    if (Math.hypot(tx - (dungeonGratePos.x - 10), tz - (dungeonGratePos.z + 10)) < 42) continue;
    if (isPointInKeep(tx, tz, 12)) continue;

    const ty = sampleGroundY(tx, tz);
    if (ty < -31.2 || ty > 28) continue;

    const sample: TreeSample = {
      x: tx,
      y: ty - 0.45,
      z: tz,
      scale: 0.85 + r3 * 0.48,
      yaw: r1 * Math.PI * 2,
      tint: r3
    };

    if (i > 460) {
      shrubs.push({ ...sample, y: ty - 0.1, scale: 0.8 + r3 * 0.65 });
      continue;
    }

    if (distFromRiver < 92 && r3 < 0.55) {
      birches.push(sample);
    } else if (ty < -16 && r3 > 0.48) {
      oaks.push(sample);
    } else if (i % 5 < 2) {
      pines.push(sample);
    } else {
      spruces.push(sample);
    }
  }

  const instancedList: THREE.InstancedMesh[] = [];
  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();

  const populateSpecies = (
    samples: TreeSample[],
    trunkGeo: THREE.BufferGeometry | null,
    trunkMat: THREE.Material | null,
    crownGeo: THREE.BufferGeometry,
    crownMat: THREE.Material,
    depthMat: THREE.Material,
    palette: string[]
  ) => {
    if (samples.length === 0) return;
    const tMesh = trunkGeo && trunkMat ? new THREE.InstancedMesh(trunkGeo, trunkMat, samples.length) : null;
    const cMesh = new THREE.InstancedMesh(crownGeo, crownMat, samples.length);
    cMesh.customDepthMaterial = depthMat;

    samples.forEach((s, idx) => {
      dummy.position.set(s.x, s.y, s.z);
      dummy.rotation.set(0, s.yaw, 0);
      dummy.scale.set(s.scale, s.scale * (0.94 + s.tint * 0.14), s.scale);
      dummy.updateMatrix();
      if (tMesh) tMesh.setMatrixAt(idx, dummy.matrix);
      cMesh.setMatrixAt(idx, dummy.matrix);

      const pIdx = Math.min(palette.length - 1, Math.floor(s.tint * palette.length));
      cTmp.set(palette[pIdx]);
      cMesh.setColorAt(idx, cTmp);
    });

    if (tMesh) {
      tMesh.instanceMatrix.needsUpdate = true;
      tMesh.computeBoundingSphere();
      tMesh.castShadow = castShadow;
      tMesh.receiveShadow = castShadow;
      scene.add(tMesh);
      instancedList.push(tMesh);
    }

    cMesh.instanceMatrix.needsUpdate = true;
    if (cMesh.instanceColor) cMesh.instanceColor.needsUpdate = true;
    cMesh.computeBoundingSphere();
    cMesh.castShadow = castShadow;
    cMesh.receiveShadow = castShadow;
    scene.add(cMesh);
    instancedList.push(cMesh);
  };

  populateSpecies(spruces, spruceTrunkBase, coniferBarkMat, spruceCrownGeo, spruceCrownMat, spruceDepthMat, [
    '#cde2cf',
    '#b8d4ba',
    '#d9ead3'
  ]);
  populateSpecies(pines, pineTrunkGeo, coniferBarkMat, pineCrownGeo, spruceCrownMat, spruceDepthMat, [
    '#c6dcb8',
    '#b5cea8',
    '#d5e4be'
  ]);
  populateSpecies(oaks, oakTrunkGeo, oakBarkMat, oakCrownGeo, oakCrownMat, oakDepthMat, [
    '#dce3bd',
    '#c8d8ae',
    '#e4d8a6'
  ]);
  populateSpecies(birches, birchTrunkGeo, birchBarkMat, birchCrownGeo, birchCrownMat, birchDepthMat, [
    '#e2ecc4',
    '#d3e2b6',
    '#eef0b8'
  ]);
  populateSpecies(shrubs, null, null, shrubGeo, oakCrownMat, oakDepthMat, [
    '#c4d6ad',
    '#d4deb6',
    '#b8cc9e'
  ]);

  return {
    dispose: () => {
      instancedList.forEach((m) => scene.remove(m));
      spruceTrunkBase.dispose();
      spruceCrownGeo.dispose();
      pineTrunkGeo.dispose();
      pineCrownGeo.dispose();
      oakTrunkGeo.dispose();
      oakCrownGeo.dispose();
      birchTrunkGeo.dispose();
      birchCrownGeo.dispose();
      shrubGeo.dispose();
      coniferBarkMat.dispose();
      oakBarkMat.dispose();
      birchBarkMat.dispose();
      spruceCrownMat.dispose();
      oakCrownMat.dispose();
      birchCrownMat.dispose();
      spruceDepthMat.dispose();
      oakDepthMat.dispose();
      birchDepthMat.dispose();
      spruceBranchTex.dispose();
      oakSprayTex.dispose();
      birchSprayTex.dispose();
      coniferBarkTex.dispose();
      oakBarkTex.dispose();
      birchBarkTex.dispose();
    }
  };
}

// ---------------------------------------------------------------------------
// 4. SEVEN SEALS HERALDRY (Vertical Banners, Shields & Stone Gate Medallions)
// ---------------------------------------------------------------------------

export function mountTrailerHeraldry(
  citadelGroup: THREE.Group,
  goldAccentMat: THREE.Material,
  ironMat: THREE.Material,
  trimStoneMat: THREE.Material,
  tealGlowMat: THREE.Material,
  northGateX: number,
  northGateZ: number,
  maxAniso: number
): HeraldryHandle {
  const heraldryTex = createSevenSealsHeraldryTexture(maxAniso);

  const bannerMaterial = new THREE.MeshStandardMaterial({
    map: heraldryTex,
    roughness: 0.65,
    metalness: 0.08,
    side: THREE.DoubleSide
  });

  // Hanging vertical war banner shape with swallowtail hem
  const bannerGeo = new THREE.PlaneGeometry(4.2, 11.5, 4, 8);
  const rodGeo = new THREE.CylinderGeometry(0.16, 0.16, 5.2, 6);
  rodGeo.rotateZ(Math.PI / 2);

  const swayingBanners: THREE.Mesh[] = [];
  const bannerPlacements: Array<[number, number, number, number]> = [
    // North Portcullis Gatehouse Twin Towers (facing north toward opening vista)
    [northGateX - 15, 29, northGateZ - 11.6, Math.PI],
    [northGateX + 15, 29, northGateZ - 11.6, Math.PI],
    // Throne Nave Flanking Buttresses (North & South sides)
    [118, 41, -55.5, Math.PI],
    [146, 41, -55.5, Math.PI],
    [118, 41, 83.5, 0],
    [146, 41, 83.5, 0],
    // Southeast Octagonal Bastion & Northeast Tomb Keep
    [122, 46, 137.5, 0],
    [124, 48, -170.5, Math.PI]
  ];

  for (const [bx, by, bz, ry] of bannerPlacements) {
    const holder = new THREE.Group();
    holder.position.set(bx, by, bz);
    holder.rotation.y = ry;

    const rod = new THREE.Mesh(rodGeo, goldAccentMat);
    rod.position.set(0, 5.75, 0.25);
    const cloth = new THREE.Mesh(bannerGeo, bannerMaterial);
    cloth.position.set(0, 0, 0.25);
    holder.add(rod, cloth);
    citadelGroup.add(holder);
    swayingBanners.push(cloth);
  }

  // Wall-mounted Heraldic Heater Shields (Seven Seals Coat of Arms)
  const shieldShape = new THREE.Shape();
  shieldShape.moveTo(-1.3, 1.6);
  shieldShape.lineTo(1.3, 1.6);
  shieldShape.lineTo(1.25, -0.2);
  shieldShape.quadraticCurveTo(1.0, -1.5, 0, -2.25);
  shieldShape.quadraticCurveTo(-1.0, -1.5, -1.25, -0.2);
  shieldShape.closePath();

  const shieldRimGeo = new THREE.ExtrudeGeometry(shieldShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.06,
    bevelSegments: 2
  });

  const shieldFaceGeo = new THREE.PlaneGeometry(2.35, 3.2);
  const shieldCoords: Array<[number, number, number, number]> = [
    [northGateX - 15, 19.5, northGateZ - 11.4, Math.PI],
    [northGateX + 15, 19.5, northGateZ - 11.4, Math.PI],
    [northGateX - 6.8, 19.5, northGateZ - 8.4, Math.PI],
    [northGateX + 6.8, 19.5, northGateZ - 8.4, Math.PI],
    [164 + 25.5, 42, 14, Math.PI / 2],
    [164 - 25.5, 42, 14, -Math.PI / 2],
    [86, 46, -48.5, Math.PI],
    [86, 46, 76.5, 0],
    [-18, 44, -85.5, Math.PI],
    [68, 48, 46.5, 0]
  ];

  for (const [sx, sy, sz, ry] of shieldCoords) {
    const sg = new THREE.Group();
    sg.position.set(sx, sy, sz);
    sg.rotation.y = ry;
    const rim = new THREE.Mesh(shieldRimGeo, goldAccentMat);
    const face = new THREE.Mesh(shieldFaceGeo, bannerMaterial);
    face.position.z = 0.31;
    sg.add(rim, face);
    citadelGroup.add(sg);
  }

  // Carved Stone & Gold "Seven Seals" Medallion Keystones (Gatehouse Arch + Throne Nave)
  const sealRingGeo = new THREE.TorusGeometry(3.8, 0.45, 8, 28);
  const sealStoneBackingGeo = new THREE.CylinderGeometry(4.4, 4.4, 0.9, 16);
  sealStoneBackingGeo.rotateX(Math.PI / 2);
  const sealRuneGeo = new THREE.OctahedronGeometry(0.45, 0);
  const sealBladeGeo = new THREE.BoxGeometry(0.55, 5.4, 0.4);
  const sealGuardGeo = new THREE.BoxGeometry(2.4, 0.42, 0.42);

  const medallionPositions: Array<[number, number, number, number, number]> = [
    [northGateX, 34.2, northGateZ - 8.6, Math.PI, 1.0],
    [122, 34.5, 137.0, 0, 1.15],
    [124, 36.5, -170.0, Math.PI, 1.15]
  ];

  for (const [mx, my, mz, ry, sc] of medallionPositions) {
    const mGroup = new THREE.Group();
    mGroup.position.set(mx, my, mz);
    mGroup.rotation.y = ry;
    mGroup.scale.setScalar(sc);

    const backing = new THREE.Mesh(sealStoneBackingGeo, trimStoneMat);
    const ring = new THREE.Mesh(sealRingGeo, goldAccentMat);
    ring.position.z = 0.55;
    const blade = new THREE.Mesh(sealBladeGeo, ironMat);
    blade.position.z = 0.65;
    const guard = new THREE.Mesh(sealGuardGeo, goldAccentMat);
    guard.position.set(0, -0.8, 0.75);
    mGroup.add(backing, ring, blade, guard);

    for (let r = 0; r < 7; r++) {
      const ang = -Math.PI / 2 + (r * Math.PI * 2) / 7;
      const rune = new THREE.Mesh(sealRuneGeo, tealGlowMat);
      rune.position.set(Math.cos(ang) * 3.8, Math.sin(ang) * 3.8, 0.88);
      mGroup.add(rune);
    }

    citadelGroup.add(mGroup);
  }

  return {
    textures: [heraldryTex],
    geometries: [
      bannerGeo,
      rodGeo,
      shieldRimGeo,
      shieldFaceGeo,
      sealRingGeo,
      sealStoneBackingGeo,
      sealRuneGeo,
      sealBladeGeo,
      sealGuardGeo
    ],
    materials: [bannerMaterial],
    swayingBanners,
    bannerMaterial
  };
}

// ---------------------------------------------------------------------------
// 5. DETAILED 3D SHINGLED & RAFTERED PITCHED ROOFS + RIBBED CONICAL SPIRES
// ---------------------------------------------------------------------------

/**
 * Builds an articulated Gothic pitched roof with meter-normalized UVs,
 * 3D stepped horizontal shingle/slate course strips, angled timber/stone rafter ribs,
 * carved eave fascia, gable bargeboards, and chamfered ridge beam.
 */
export function buildDetailedPitchedRoofGroup(params: {
  width: number;
  ridgeHeight: number;
  length: number;
  roofMat: THREE.Material;
  trimMat: THREE.Material;
  castShadow: boolean;
}): THREE.Group {
  const { width, ridgeHeight, length, roofMat, trimMat, castShadow } = params;
  const halfW = width * 0.5;
  const slopeLen = Math.hypot(halfW, ridgeHeight);
  const slopeAngle = Math.atan2(ridgeHeight, halfW);

  // 1. Base prism with cleanly meter-scaled UVs
  const shape = new THREE.Shape();
  shape.moveTo(-halfW, 0);
  shape.lineTo(0, ridgeHeight);
  shape.lineTo(halfW, 0);
  shape.closePath();

  const prism = new THREE.ExtrudeGeometry(shape, { depth: length, bevelEnabled: false });
  prism.translate(0, 0, -length * 0.5);

  const pPos = prism.attributes.position as THREE.BufferAttribute;
  const pNorm = prism.attributes.normal as THREE.BufferAttribute;
  const pUv = prism.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pPos.count; i++) {
    const x = pPos.getX(i);
    const y = pPos.getY(i);
    const z = pPos.getZ(i);
    const ny = Math.abs(pNorm.getY(i));
    if (ny > 0.1) {
      pUv.setXY(i, z / 6.0, Math.hypot(x, y) / 4.2);
    } else {
      pUv.setXY(i, x / 5.5, y / 4.5);
    }
  }
  pUv.needsUpdate = true;

  const shingleParts: THREE.BufferGeometry[] = [prism];
  const trimParts: THREE.BufferGeometry[] = [];

  // 2. Stepped 3D horizontal shingle / slate course strips running the full roof length
  const courseStep = 2.1;
  const courseCount = Math.max(4, Math.floor(slopeLen / courseStep));
  for (const side of [-1, 1]) {
    const tiltZ = -side * slopeAngle;
    for (let c = 0; c < courseCount; c++) {
      const t = (c + 0.45) / courseCount;
      const sx = side * halfW * (1 - t);
      const sy = ridgeHeight * t;
      // Stepped plank-like slate course ledge projecting slightly above slope
      const ledge = new THREE.BoxGeometry(1.75, 0.42, length + 0.7);
      ledge.rotateZ(tiltZ + side * 0.045);
      ledge.translate(sx, sy + 0.14, 0);
      shingleParts.push(ledge);
    }

    // Eave fascia trim + overhanging cornice lip
    const eaveFascia = new THREE.BoxGeometry(1.3, 0.95, length + 1.4);
    eaveFascia.translate(side * (halfW + 0.25), -0.15, 0);
    trimParts.push(eaveFascia);
  }

  // 3. Angled timber/stone rafter ribs running ridge-to-eave + eave brackets
  const rafterCount = Math.max(3, Math.round(length / 10.5) + 1);
  for (let r = 0; r < rafterCount; r++) {
    const rz = -length * 0.48 + (r / Math.max(1, rafterCount - 1)) * (length * 0.96);
    for (const side of [-1, 1]) {
      const rafter = new THREE.BoxGeometry(slopeLen + 1.2, 0.72, 0.82);
      rafter.rotateZ(-side * slopeAngle);
      rafter.translate(side * halfW * 0.5, ridgeHeight * 0.5 + 0.34, rz);
      trimParts.push(rafter);
    }
  }

  // 4. Gable end bargeboards + stepped ridge spine cap
  for (const endZ of [-length * 0.5 - 0.15, length * 0.5 + 0.15]) {
    for (const side of [-1, 1]) {
      const barge = new THREE.BoxGeometry(slopeLen + 1.6, 0.95, 0.85);
      barge.rotateZ(-side * slopeAngle);
      barge.translate(side * halfW * 0.5, ridgeHeight * 0.5 + 0.25, endZ);
      trimParts.push(barge);
    }
  }
  const ridgeCap = new THREE.BoxGeometry(1.45, 1.15, length + 1.4);
  ridgeCap.translate(0, ridgeHeight + 0.42, 0);
  trimParts.push(ridgeCap);

  const roofGeo = normalizeAndMerge(shingleParts);
  const trimGeo = normalizeAndMerge(trimParts);

  const roofMesh = new THREE.Mesh(roofGeo, roofMat);
  roofMesh.castShadow = castShadow;
  roofMesh.receiveShadow = castShadow;

  const trimMesh = new THREE.Mesh(trimGeo, trimMat);
  trimMesh.castShadow = castShadow;
  trimMesh.receiveShadow = castShadow;

  const group = new THREE.Group();
  group.add(roofMesh, trimMesh);
  return group;
}

/**
 * Builds an articulated polygonal spire or triangular prow roof with
 * stepped horizontal slate course rings and hip seam ribs along every edge.
 */
export function buildDetailedConicalRoofGroup(params: {
  radius: number;
  height: number;
  sides: number;
  roofMat: THREE.Material;
  trimMat: THREE.Material;
  castShadow: boolean;
}): THREE.Group {
  const { radius, height, sides, roofMat, trimMat, castShadow } = params;
  const cone = new THREE.ConeGeometry(radius, height, sides);
  // Normalize UVs in meters so slate texture courses show cleanly
  const uvAttr = cone.attributes.uv as THREE.BufferAttribute;
  const uScale = Math.max(2, (radius * 2 * Math.PI) / 9);
  const vScale = Math.max(1.5, Math.hypot(radius, height) / 5.5);
  for (let i = 0; i < uvAttr.count; i++) {
    uvAttr.setXY(i, uvAttr.getX(i) * uScale, uvAttr.getY(i) * vScale);
  }
  uvAttr.needsUpdate = true;

  const slateParts: THREE.BufferGeometry[] = [cone];
  const ribParts: THREE.BufferGeometry[] = [];

  // Horizontal stepped slate course bands hugging the cone/pyramid slope
  const bandStep = Math.max(2.3, height / 6);
  const bandCount = Math.max(2, Math.floor((height - 1.5) / bandStep));
  for (let b = 0; b < bandCount; b++) {
    const t = (b + 0.25) / (bandCount + 0.4);
    const y = -height * 0.5 + t * height;
    const rOuter = radius * (1 - t) + 0.22;
    const rTop = Math.max(0.25, radius * (1 - Math.min(0.95, t + 0.08)) + 0.14);
    const ring = new THREE.CylinderGeometry(rTop, rOuter, 0.55, sides);
    ring.translate(0, y, 0);
    slateParts.push(ring);
  }

  // Angled hip seam ribs running from base vertex up to spire apex
  const hipLen = Math.hypot(radius, height) + 0.4;
  const hipPitch = Math.atan2(radius, height);
  const ribThickness = Math.max(0.28, Math.min(0.65, radius * 0.032));
  for (let s = 0; s < sides; s++) {
    const ang = (s / sides) * Math.PI * 2 + (sides % 2 === 0 ? Math.PI / sides : 0);
    // Align hip ribs with ConeGeometry vertex corners (ConeGeometry vertices start at theta=0 -> +Z/-Z depending on Three.js angle)
    const cornerAng = (s / sides) * Math.PI * 2;
    const rib = new THREE.BoxGeometry(ribThickness, hipLen, ribThickness * 1.15);
    rib.rotateX(-hipPitch);
    rib.rotateY(cornerAng);
    rib.translate(Math.sin(cornerAng) * (radius * 0.5), 0, Math.cos(cornerAng) * (radius * 0.5));
    ribParts.push(rib);
    void ang;
  }

  const slateMesh = new THREE.Mesh(normalizeAndMerge(slateParts), roofMat);
  slateMesh.castShadow = castShadow;
  slateMesh.receiveShadow = castShadow;

  const ribMesh = new THREE.Mesh(normalizeAndMerge(ribParts), trimMat);
  ribMesh.castShadow = castShadow;

  const group = new THREE.Group();
  group.add(slateMesh, ribMesh);
  return group;
}

// ---------------------------------------------------------------------------
// 6. VAULTED DUNGEON CELL INTERIOR (5-Plank Arched Oak Door, Torch & Props)
// ---------------------------------------------------------------------------

export interface DungeonCellParams {
  grateGroup: THREE.Group;
  wallStoneMat: THREE.Material;
  trimStoneMat: THREE.Material;
  ironMat: THREE.Material;
  emberFireMat: THREE.Material;
  stoneTex: THREE.Texture;
  shieldFaceMat: THREE.Material;
  maxAniso: number;
  castShadow: boolean;
}

export interface DungeonCellHandle {
  update: (elapsedSec: number) => void;
  dispose: () => void;
}

function createAgedOakWoodTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const cvs = document.createElement('canvas');
  cvs.width = size;
  cvs.height = size;
  const ctx = cvs.getContext('2d')!;

  ctx.fillStyle = '#6f4b2d';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 2) {
    const h = Math.sin(y * 0.21) * 0.5 + 0.5;
    const tone = Math.round(74 + h * 36);
    ctx.fillStyle = `rgb(${tone + 34}, ${tone + 12}, ${tone - 8})`;
    ctx.fillRect(0, y, size, 2);
  }

  for (let i = 0; i < 95; i++) {
    const h1 = Math.sin(i * 47.3 + 2.1) * 43758.5453;
    const h2 = Math.sin(i * 83.7 + 6.3) * 29432.1234;
    const r1 = h1 - Math.floor(h1);
    const r2 = h2 - Math.floor(h2);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(34, 19, 9, 0.42)' : 'rgba(146, 102, 58, 0.28)';
    ctx.fillRect(r1 * size, r2 * size, 2 + (i % 3), 28 + r2 * 64);
  }

  const tex = new THREE.CanvasTexture(cvs);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

/**
 * Builds a hollow vaulted stone dungeon chamber completely outside the castle perimeter wall,
 * brightly lit by two flickering warm torches to showcase a heavily detailed arched 5-plank oak door
 * with 3 forged riveted strap hinges, double sliding iron bolts, a massive padlock, cooperage barrel,
 * wooden bench, floor grate hatch, old heraldic shield, and swaying chains.
 */
export function mountDungeonCellInterior(params: DungeonCellParams): DungeonCellHandle {
  const {
    grateGroup,
    wallStoneMat,
    trimStoneMat,
    ironMat,
    emberFireMat,
    stoneTex,
    shieldFaceMat,
    maxAniso,
    castShadow
  } = params;

  const oakTex = createAgedOakWoodTexture(maxAniso);

  const cellWallMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    bumpMap: stoneTex,
    bumpScale: 0.45,
    color: '#5c5b66',
    roughness: 0.9,
    metalness: 0.04
  });
  const cellFloorMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    bumpMap: stoneTex,
    bumpScale: 0.4,
    color: '#46454e',
    roughness: 0.88,
    metalness: 0.05
  });
  const oakDarkMat = new THREE.MeshStandardMaterial({
    map: oakTex,
    bumpMap: oakTex,
    bumpScale: 0.24,
    color: '#c4966c',
    roughness: 0.78,
    metalness: 0.04
  });
  const oakWarmMat = new THREE.MeshStandardMaterial({
    map: oakTex,
    bumpMap: oakTex,
    bumpScale: 0.24,
    color: '#ddb082',
    roughness: 0.75,
    metalness: 0.04
  });
  const forgedIronMat = new THREE.MeshStandardMaterial({
    color: '#48505c',
    roughness: 0.36,
    metalness: 0.76
  });
  const lockEscutcheonMat = new THREE.MeshStandardMaterial({
    color: '#c69e54',
    roughness: 0.3,
    metalness: 0.82
  });
  const innerFlameMat = new THREE.MeshBasicMaterial({ color: '#fef08a' });
  const pitVoidMat = new THREE.MeshBasicMaterial({ color: '#040307' });

  const disposablesGeo: THREE.BufferGeometry[] = [];
  const disposablesMat: THREE.Material[] = [
    cellWallMat,
    cellFloorMat,
    oakDarkMat,
    oakWarmMat,
    forgedIronMat,
    lockEscutcheonMat,
    innerFlameMat,
    pitVoidMat
  ];
  const regGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposablesGeo.push(g);
    return g;
  };

  const cellRoom = new THREE.Group();
  grateGroup.add(cellRoom);

  const floorY = -3.82;

  // 1. Hollow Stone Chamber (~5.5m unobstructed depth) + Exterior Bastion Bridge into Keep Wall
  const floorMesh = new THREE.Mesh(regGeo(new THREE.BoxGeometry(9.2, 0.8, 7.2)), cellFloorMat);
  floorMesh.position.set(0, floorY - 0.4, -2.8);
  floorMesh.receiveShadow = castShadow;
  cellRoom.add(floorMesh);

  const leftWall = new THREE.Mesh(regGeo(new THREE.BoxGeometry(1.1, 10.6, 7.2)), cellWallMat);
  leftWall.position.set(-4.55, 1.3, -2.8);
  leftWall.castShadow = castShadow;
  leftWall.receiveShadow = castShadow;
  cellRoom.add(leftWall);

  const rightWall = new THREE.Mesh(regGeo(new THREE.BoxGeometry(1.1, 10.6, 7.2)), cellWallMat);
  rightWall.position.set(4.55, 1.3, -2.8);
  rightWall.castShadow = castShadow;
  rightWall.receiveShadow = castShadow;
  cellRoom.add(rightWall);

  const backWall = new THREE.Mesh(regGeo(new THREE.BoxGeometry(10.4, 10.8, 1.4)), cellWallMat);
  backWall.position.set(0, 1.4, -6.2);
  backWall.receiveShadow = castShadow;
  cellRoom.add(backWall);

  // Exterior Bastion Housing & Rear Bridge joining cleanly back into sw_cavern keep wall behind backWall
  const extLeftShell = new THREE.Mesh(regGeo(new THREE.BoxGeometry(1.4, 12.6, 8.2)), wallStoneMat);
  extLeftShell.position.set(-5.55, 1.4, -3.2);
  extLeftShell.castShadow = castShadow;
  cellRoom.add(extLeftShell);

  const extRightShell = new THREE.Mesh(regGeo(new THREE.BoxGeometry(1.4, 12.6, 8.2)), wallStoneMat);
  extRightShell.position.set(5.55, 1.4, -3.2);
  extRightShell.castShadow = castShadow;
  cellRoom.add(extRightShell);

  const extRoofSlab = new THREE.Mesh(regGeo(new THREE.BoxGeometry(13.2, 2.2, 8.4)), wallStoneMat);
  extRoofSlab.position.set(0, 6.75, -3.3);
  extRoofSlab.castShadow = castShadow;
  cellRoom.add(extRoofSlab);

  const extBackBridge = new THREE.Mesh(regGeo(new THREE.BoxGeometry(13.2, 14.2, 6.8)), wallStoneMat);
  extBackBridge.position.set(0, 0.9, -9.6);
  cellRoom.add(extBackBridge);

  const bastionPier = new THREE.Mesh(regGeo(new THREE.BoxGeometry(13.6, 24, 12.6)), wallStoneMat);
  bastionPier.position.set(0, -16.2, -4.4);
  bastionPier.receiveShadow = castShadow;
  cellRoom.add(bastionPier);

  // Stone Ceiling Vault Ribs spanning across chamber width
  const vaultRibGeo = regGeo(new THREE.BoxGeometry(9.0, 0.72, 0.66));
  for (const rz of [-1.4, -3.4, -5.1]) {
    const rib = new THREE.Mesh(vaultRibGeo, trimStoneMat);
    rib.position.set(0, 5.45, rz);
    cellRoom.add(rib);
  }

  // 2. Hero Arched 5-Plank Oak Cell Door with 3 Forged Strap Hinges, Double Bolts & Massive Padlock
  const doorGroup = new THREE.Group();
  doorGroup.position.set(0.0, floorY, -5.28);
  cellRoom.add(doorGroup);

  const stoneThreshold = new THREE.Mesh(regGeo(new THREE.BoxGeometry(4.5, 0.16, 0.9)), trimStoneMat);
  stoneThreshold.position.set(0, 0.08, 0.16);
  doorGroup.add(stoneThreshold);

  const doorJambGeo = regGeo(new THREE.BoxGeometry(0.64, 3.95, 0.72));
  const dJambL = new THREE.Mesh(doorJambGeo, trimStoneMat);
  dJambL.position.set(-1.92, 1.975, 0.14);
  const dJambR = new THREE.Mesh(doorJambGeo, trimStoneMat);
  dJambR.position.set(1.92, 1.975, 0.14);
  doorGroup.add(dJambL, dJambR);

  const doorArchShape = new THREE.Shape();
  doorArchShape.moveTo(-2.26, 0);
  doorArchShape.absarc(0, 0, 2.26, Math.PI, 0, true);
  doorArchShape.lineTo(1.62, 0);
  doorArchShape.absarc(0, 0, 1.62, 0, Math.PI, false);
  doorArchShape.closePath();
  const doorArchSurround = new THREE.Mesh(
    regGeo(
      new THREE.ExtrudeGeometry(doorArchShape, {
        depth: 0.72,
        bevelEnabled: true,
        bevelThickness: 0.05,
        bevelSize: 0.04,
        bevelSegments: 1,
        curveSegments: 18
      })
    ),
    trimStoneMat
  );
  doorArchSurround.position.set(0, 3.95, -0.18);
  doorGroup.add(doorArchSurround);

  const archKeystone = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.68, 0.82, 0.8)), trimStoneMat);
  archKeystone.position.set(0, 5.9, 0.18);
  doorGroup.add(archKeystone);

  // Dark backing panel behind planks so the 0.07m gaps between the 5 planks show deep shadow grooves
  const doorShadowBack = new THREE.Shape();
  doorShadowBack.moveTo(-1.62, 0.02);
  doorShadowBack.lineTo(-1.62, 3.95);
  doorShadowBack.absarc(0, 3.95, 1.62, Math.PI, 0, true);
  doorShadowBack.lineTo(1.62, 0.02);
  doorShadowBack.closePath();
  const doorBackMesh = new THREE.Mesh(
    regGeo(new THREE.ShapeGeometry(doorShadowBack, 12)),
    pitVoidMat
  );
  doorBackMesh.position.z = 0.04;
  doorGroup.add(doorBackMesh);

  // 5 Distinct Arched Vertical Oak Planks with crisp bevels & shadow gaps
  const doorR = 1.64;
  const springY = 3.95;
  const plankWidth = 0.56;
  const plankPitch = 0.63;
  for (let p = 0; p < 5; p++) {
    const px = (p - 2) * plankPitch;
    const xLeft = px - plankWidth * 0.5;
    const xRight = px + plankWidth * 0.5;
    const yTopL = springY + Math.sqrt(Math.max(0.02, doorR * doorR - xLeft * xLeft));
    const yTopMid = springY + Math.sqrt(Math.max(0.02, doorR * doorR - px * px));
    const yTopR = springY + Math.sqrt(Math.max(0.02, doorR * doorR - xRight * xRight));

    const pShape = new THREE.Shape();
    pShape.moveTo(xLeft, 0.04);
    pShape.lineTo(xLeft, yTopL);
    pShape.quadraticCurveTo(px, yTopMid + 0.045, xRight, yTopR);
    pShape.lineTo(xRight, 0.04);
    pShape.closePath();

    const pDepth = 0.22 + ((p % 2) * 0.028);
    const plankMesh = new THREE.Mesh(
      regGeo(
        new THREE.ExtrudeGeometry(pShape, {
          depth: pDepth,
          bevelEnabled: true,
          bevelThickness: 0.024,
          bevelSize: 0.02,
          bevelSegments: 1,
          curveSegments: 7
        })
      ),
      p % 2 === 0 ? oakDarkMat : oakWarmMat
    );
    plankMesh.position.z = 0.06;
    plankMesh.castShadow = castShadow;
    plankMesh.receiveShadow = castShadow;
    doorGroup.add(plankMesh);
  }

  // Curved Forged Iron Rim Band along the Arched Top of the Door + Arch Rivets
  const archRimShape = new THREE.Shape();
  archRimShape.moveTo(-1.63, 0);
  archRimShape.absarc(0, 0, 1.63, Math.PI, 0, true);
  archRimShape.lineTo(1.46, 0);
  archRimShape.absarc(0, 0, 1.46, 0, Math.PI, false);
  archRimShape.closePath();
  const archRimMesh = new THREE.Mesh(
    regGeo(new THREE.ExtrudeGeometry(archRimShape, { depth: 0.075, bevelEnabled: false, curveSegments: 18 })),
    forgedIronMat
  );
  archRimMesh.position.set(0, springY, 0.29);
  doorGroup.add(archRimMesh);

  const rivetGeo = regGeo(new THREE.CylinderGeometry(0.048, 0.056, 0.08, 8));
  rivetGeo.rotateX(Math.PI / 2);
  for (let a = 0; a < 7; a++) {
    const ang = -Math.PI * 0.42 + (a / 6) * Math.PI * 0.84;
    const archStud = new THREE.Mesh(rivetGeo, forgedIronMat);
    archStud.position.set(Math.sin(ang) * 1.545, springY + Math.cos(ang) * 1.545, 0.37);
    doorGroup.add(archStud);
  }

  // 3 Forged Iron Strap Hinges spanning across all 5 oak planks (Left Jamb Pintles + Diamond Tips + Rivets)
  const strapGeo = regGeo(new THREE.BoxGeometry(2.68, 0.22, 0.075));
  const hingeBarrelGeo = regGeo(new THREE.CylinderGeometry(0.085, 0.085, 0.36, 8));
  const hingeTipGeo = regGeo(new THREE.BoxGeometry(0.22, 0.22, 0.078));
  for (const hy of [0.95, 2.45, 3.88]) {
    const barrel = new THREE.Mesh(hingeBarrelGeo, forgedIronMat);
    barrel.position.set(-1.58, hy, 0.31);
    const strap = new THREE.Mesh(strapGeo, forgedIronMat);
    strap.position.set(-0.22, hy, 0.32);
    const tip = new THREE.Mesh(hingeTipGeo, forgedIronMat);
    tip.position.set(1.12, hy, 0.32);
    tip.rotation.z = Math.PI / 4;
    doorGroup.add(barrel, strap, tip);

    for (let p = 0; p < 5; p++) {
      const stud = new THREE.Mesh(rivetGeo, forgedIronMat);
      stud.position.set((p - 2) * plankPitch, hy, 0.37);
      doorGroup.add(stud);
    }
  }

  // Double Heavy Sliding Iron Bolts (Upper & Lower) with 3 Guide Brackets, Jamb Mortise & Pull Knobs
  const boltBarGeo = regGeo(new THREE.CylinderGeometry(0.068, 0.068, 2.08, 10));
  boltBarGeo.rotateZ(Math.PI / 2);
  const bracketGeo = regGeo(new THREE.BoxGeometry(0.18, 0.26, 0.16));
  const mortiseGeo = regGeo(new THREE.BoxGeometry(0.32, 0.3, 0.22));
  const leverGeo = regGeo(new THREE.CylinderGeometry(0.046, 0.046, 0.32, 8));
  const knobGeo = regGeo(new THREE.SphereGeometry(0.075, 8, 6));

  for (const by of [1.6, 3.12]) {
    const boltRod = new THREE.Mesh(boltBarGeo, forgedIronMat);
    boltRod.position.set(0.76, by, 0.39);
    doorGroup.add(boltRod);

    for (const bx of [-0.04, 0.56, 1.18]) {
      const bracket = new THREE.Mesh(bracketGeo, forgedIronMat);
      bracket.position.set(bx, by, 0.37);
      doorGroup.add(bracket);
    }

    const keeper = new THREE.Mesh(mortiseGeo, forgedIronMat);
    keeper.position.set(1.74, by, 0.34);
    const lever = new THREE.Mesh(leverGeo, forgedIronMat);
    lever.position.set(0.26, by - 0.16, 0.42);
    const knob = new THREE.Mesh(knobGeo, forgedIronMat);
    knob.position.set(0.26, by - 0.32, 0.42);
    doorGroup.add(keeper, lever, knob);
  }

  // Massive Forged Iron Padlock + Hasp + Staple + Aged-Brass Keyhole Escutcheon (centered cleanly between bars)
  const haspStrap = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.24, 0.7, 0.075)), forgedIronMat);
  haspStrap.position.set(0.76, 2.66, 0.33);
  const haspRivetTop = new THREE.Mesh(rivetGeo, forgedIronMat);
  haspRivetTop.position.set(0.76, 2.88, 0.38);
  const stapleLoop = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.11, 0.042, 8, 12)), forgedIronMat);
  stapleLoop.rotation.y = Math.PI / 2;
  stapleLoop.position.set(0.76, 2.4, 0.38);

  const shackleArc = new THREE.Mesh(
    regGeo(new THREE.TorusGeometry(0.165, 0.052, 8, 16, Math.PI)),
    forgedIronMat
  );
  shackleArc.position.set(0.76, 2.27, 0.43);
  const shackleLegGeo = regGeo(new THREE.CylinderGeometry(0.052, 0.052, 0.18, 8));
  const shackleLegL = new THREE.Mesh(shackleLegGeo, forgedIronMat);
  shackleLegL.position.set(0.76 - 0.165, 2.18, 0.43);
  const shackleLegR = new THREE.Mesh(shackleLegGeo, forgedIronMat);
  shackleLegR.position.set(0.76 + 0.165, 2.18, 0.43);

  const lockBodyShape = new THREE.Shape();
  lockBodyShape.moveTo(-0.24, 0.24);
  lockBodyShape.lineTo(0.24, 0.24);
  lockBodyShape.lineTo(0.26, -0.14);
  lockBodyShape.lineTo(0.0, -0.32);
  lockBodyShape.lineTo(-0.26, -0.14);
  lockBodyShape.closePath();
  const padlockBody = new THREE.Mesh(
    regGeo(
      new THREE.ExtrudeGeometry(lockBodyShape, {
        depth: 0.2,
        bevelEnabled: true,
        bevelThickness: 0.028,
        bevelSize: 0.024,
        bevelSegments: 2
      })
    ),
    forgedIronMat
  );
  padlockBody.position.set(0.76, 1.9, 0.33);

  const escutcheon = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.115, 0.115, 0.04, 8)), lockEscutcheonMat);
  escutcheon.rotation.x = Math.PI / 2;
  escutcheon.position.set(0.76, 1.93, 0.55);
  const keyholeCircle = new THREE.Mesh(regGeo(new THREE.CircleGeometry(0.036, 10)), pitVoidMat);
  keyholeCircle.position.set(0.76, 1.96, 0.574);
  const keyholeSlot = new THREE.Mesh(regGeo(new THREE.PlaneGeometry(0.042, 0.1)), pitVoidMat);
  keyholeSlot.position.set(0.76, 1.89, 0.574);

  doorGroup.add(
    haspStrap,
    haspRivetTop,
    stapleLoop,
    shackleArc,
    shackleLegL,
    shackleLegR,
    padlockBody,
    escutcheon,
    keyholeCircle,
    keyholeSlot
  );

  for (const [rx, ry] of [[-0.17, 2.07], [0.17, 2.07], [-0.17, 1.8], [0.17, 1.8]] as Array<[number, number]>) {
    const lr = new THREE.Mesh(rivetGeo, lockEscutcheonMat);
    lr.scale.set(0.65, 0.65, 0.65);
    lr.position.set(0.76 + rx, ry, 0.54);
    doorGroup.add(lr);
  }

  // Heavy Iron Pull-Ring Knocker on the Left Side of the Oak Door
  const knockerPlate = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 8)), forgedIronMat);
  knockerPlate.rotation.x = Math.PI / 2;
  knockerPlate.position.set(-0.74, 2.05, 0.31);
  const knockerRing = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.19, 0.045, 8, 14)), forgedIronMat);
  knockerRing.position.set(-0.74, 1.89, 0.38);
  doorGroup.add(knockerPlate, knockerRing);

  // 3. Dual Bright Warm Flickering Wall Torches (Left Wall + Right Doorway Pier)
  const wallTorchBracket = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.15, 0.76, 0.3)), forgedIronMat);
  wallTorchBracket.position.set(-3.96, 0.5, -2.55);
  const wallTorchArm = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.085, 0.065, 1.3, 7)), forgedIronMat);
  wallTorchArm.position.set(-3.52, 0.92, -2.55);
  wallTorchArm.rotation.z = -0.52;
  const wallTorchCup = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.24, 0.13, 0.34, 8)), forgedIronMat);
  wallTorchCup.position.set(-3.18, 1.48, -2.55);
  const wallTorchFlame = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.32, 0.98, 8)), emberFireMat);
  wallTorchFlame.position.set(-3.18, 2.02, -2.55);
  const wallTorchCore = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.17, 0.56, 7)), innerFlameMat);
  wallTorchCore.position.set(-3.18, 1.9, -2.55);
  cellRoom.add(wallTorchBracket, wallTorchArm, wallTorchCup, wallTorchFlame, wallTorchCore);

  // Secondary Wall Torch Mounted Beside the Right Stone Jamb of the Doorway
  const pierTorchBracket = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.3, 0.72, 0.14)), forgedIronMat);
  pierTorchBracket.position.set(2.92, 0.72, -5.42);
  const pierTorchArm = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.08, 0.06, 1.15, 7)), forgedIronMat);
  pierTorchArm.position.set(2.92, 1.1, -5.02);
  pierTorchArm.rotation.x = 0.55;
  const pierTorchCup = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.22, 0.12, 0.3, 8)), forgedIronMat);
  pierTorchCup.position.set(2.92, 1.56, -4.68);
  const pierTorchFlame = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.28, 0.88, 8)), emberFireMat);
  pierTorchFlame.position.set(2.92, 2.06, -4.68);
  const pierTorchCore = new THREE.Mesh(regGeo(new THREE.ConeGeometry(0.15, 0.5, 7)), innerFlameMat);
  pierTorchCore.position.set(2.92, 1.95, -4.68);
  cellRoom.add(pierTorchBracket, pierTorchArm, pierTorchCup, pierTorchFlame, pierTorchCore);

  // Calibrated Bright Warm PointLights under ACESFilmicToneMapping so Door, Hardware & Room Glow Richly
  const interiorTorchLight = new THREE.PointLight('#fb923c', 78, 24, 1.32);
  interiorTorchLight.position.set(-2.7, 2.05, -2.55);
  cellRoom.add(interiorTorchLight);

  const doorTorchLight = new THREE.PointLight('#f59e0b', 46, 18, 1.35);
  doorTorchLight.position.set(2.45, 2.1, -4.25);
  cellRoom.add(doorTorchLight);

  const doorHalfLight = new THREE.PointLight('#ff9e44', 18, 12.5, 1.4);
  doorHalfLight.position.set(-0.15, -0.35, -3.45);
  cellRoom.add(doorHalfLight);

  // 4. Oak Cooperage Barrel with Bowed Stave Profile, 3 Iron Hoops & Tankard (Right Side of Room)
  const barrelGroup = new THREE.Group();
  barrelGroup.position.set(2.82, floorY, -3.35);
  const barrelPoints = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.72, 0.02),
    new THREE.Vector2(0.88, 0.65),
    new THREE.Vector2(0.92, 1.2),
    new THREE.Vector2(0.88, 1.75),
    new THREE.Vector2(0.72, 2.38),
    new THREE.Vector2(0.01, 2.36)
  ];
  const barrelBody = new THREE.Mesh(regGeo(new THREE.LatheGeometry(barrelPoints, 14)), oakWarmMat);
  barrelBody.castShadow = castShadow;
  barrelBody.receiveShadow = castShadow;
  barrelGroup.add(barrelBody);

  for (const [hy, hr] of [[0.28, 0.79], [1.2, 0.94], [2.1, 0.79]] as Array<[number, number]>) {
    const hoop = new THREE.Mesh(regGeo(new THREE.TorusGeometry(hr, 0.045, 6, 16)), forgedIronMat);
    hoop.rotation.x = Math.PI / 2;
    hoop.position.y = hy;
    barrelGroup.add(hoop);
  }
  const mug = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.16, 0.14, 0.34, 8)), forgedIronMat);
  mug.position.set(-0.2, 2.54, 0.12);
  barrelGroup.add(mug);
  cellRoom.add(barrelGroup);

  // 5. Rough-Hewn Wooden Cell Bench along Left Masonry Wall (under Main Wall Torch)
  const benchGroup = new THREE.Group();
  benchGroup.position.set(-2.78, floorY, -2.2);
  benchGroup.rotation.y = 0.08;
  const benchLegGeo = regGeo(new THREE.BoxGeometry(0.26, 1.15, 0.85));
  const bLeg1 = new THREE.Mesh(benchLegGeo, oakDarkMat);
  bLeg1.position.set(0, 0.575, -0.95);
  const bLeg2 = new THREE.Mesh(benchLegGeo, oakDarkMat);
  bLeg2.position.set(0, 0.575, 0.95);
  const benchStretcher = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.16, 0.16, 2.15)), oakDarkMat);
  benchStretcher.position.set(0, 0.48, 0);
  const benchPlankGeo = regGeo(new THREE.BoxGeometry(0.42, 0.16, 2.7));
  const bSeat1 = new THREE.Mesh(benchPlankGeo, oakWarmMat);
  bSeat1.position.set(-0.23, 1.22, 0);
  const bSeat2 = new THREE.Mesh(benchPlankGeo, oakDarkMat);
  bSeat2.position.set(0.23, 1.22, 0);
  benchGroup.add(bLeg1, bLeg2, benchStretcher, bSeat1, bSeat2);
  cellRoom.add(benchGroup);

  // 6. Recessed Floor Grate Hatch (Center Foreground of Cell Floor)
  const hatchGroup = new THREE.Group();
  hatchGroup.position.set(0.0, floorY + 0.02, -2.25);
  const hatchVoid = new THREE.Mesh(regGeo(new THREE.PlaneGeometry(1.75, 1.75)), pitVoidMat);
  hatchVoid.rotation.x = -Math.PI / 2;
  hatchVoid.position.y = 0.01;
  hatchGroup.add(hatchVoid);

  const curbGeo = regGeo(new THREE.BoxGeometry(2.15, 0.14, 0.22));
  for (const cz of [-0.96, 0.96]) {
    const c = new THREE.Mesh(curbGeo, trimStoneMat);
    c.position.set(0, 0.06, cz);
    hatchGroup.add(c);
  }
  const curbSideGeo = regGeo(new THREE.BoxGeometry(0.22, 0.14, 1.75));
  for (const cx of [-0.96, 0.96]) {
    const c = new THREE.Mesh(curbSideGeo, trimStoneMat);
    c.position.set(cx, 0.06, 0);
    hatchGroup.add(c);
  }
  const hatchBarGeo = regGeo(new THREE.CylinderGeometry(0.045, 0.045, 1.78, 6));
  for (let o = -0.6; o <= 0.61; o += 0.3) {
    const barZ = new THREE.Mesh(hatchBarGeo, forgedIronMat);
    barZ.rotation.x = Math.PI / 2;
    barZ.position.set(o, 0.08, 0);
    const barX = new THREE.Mesh(hatchBarGeo, forgedIronMat);
    barX.rotation.z = Math.PI / 2;
    barX.position.set(0, 0.09, o);
    hatchGroup.add(barZ, barX);
  }
  const hatchRing = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.14, 0.035, 6, 10)), forgedIronMat);
  hatchRing.rotation.x = Math.PI / 2;
  hatchRing.position.set(0, 0.12, 0.72);
  hatchGroup.add(hatchRing);
  cellRoom.add(hatchGroup);

  // 7. Old Heraldic Shield & Swaying Wall Chains with Shackles (Right Masonry Wall)
  const wallShieldGroup = new THREE.Group();
  wallShieldGroup.position.set(3.92, 0.85, -3.85);
  wallShieldGroup.rotation.y = -Math.PI / 2;
  wallShieldGroup.rotation.z = 0.09;
  const oldShieldBack = new THREE.Mesh(regGeo(new THREE.BoxGeometry(1.55, 1.95, 0.14)), ironMat);
  const oldShieldFace = new THREE.Mesh(regGeo(new THREE.PlaneGeometry(1.36, 1.74)), shieldFaceMat);
  oldShieldFace.position.z = 0.085;
  wallShieldGroup.add(oldShieldBack, oldShieldFace);
  cellRoom.add(wallShieldGroup);

  const wallChains: THREE.Group[] = [];
  const wallLinkGeo = regGeo(new THREE.TorusGeometry(0.13, 0.038, 6, 10));
  const wallShackleGeo = regGeo(new THREE.TorusGeometry(0.22, 0.05, 6, 12));
  for (const cz of [-1.45, -2.45]) {
    const ringAnchor = new THREE.Mesh(regGeo(new THREE.TorusGeometry(0.18, 0.05, 6, 10)), forgedIronMat);
    ringAnchor.position.set(3.96, 0.65, cz);
    ringAnchor.rotation.y = Math.PI / 2;
    cellRoom.add(ringAnchor);

    const chainPivot = new THREE.Group();
    chainPivot.position.set(3.87, 0.6, cz);
    for (let k = 0; k < 6; k++) {
      const link = new THREE.Mesh(wallLinkGeo, forgedIronMat);
      link.position.y = -k * 0.28;
      link.rotation.y = (k % 2) * (Math.PI / 2);
      chainPivot.add(link);
    }
    const shackle = new THREE.Mesh(wallShackleGeo, forgedIronMat);
    shackle.position.y = -1.78;
    chainPivot.add(shackle);
    cellRoom.add(chainPivot);
    wallChains.push(chainPivot);
  }

  return {
    update: (elapsedSec: number) => {
      const flicker = Math.sin(elapsedSec * 14.2) * 7.5 + Math.cos(elapsedSec * 9.3 + 0.7) * 5.2;
      interiorTorchLight.intensity = 78 + flicker;
      doorTorchLight.intensity = 46 + flicker * 0.62;
      doorHalfLight.intensity = 18 + flicker * 0.28;

      const fx = 1 + Math.sin(elapsedSec * 17.1) * 0.09;
      const fy = 1 + Math.cos(elapsedSec * 13.4) * 0.15;
      const fz = 1 + Math.sin(elapsedSec * 15.6) * 0.09;
      wallTorchFlame.scale.set(fx, fy, fz);
      wallTorchCore.scale.set(fx, fy, fz);

      const px = 1 + Math.cos(elapsedSec * 16.2 + 0.9) * 0.09;
      const py = 1 + Math.sin(elapsedSec * 12.8 + 0.5) * 0.15;
      const pz = 1 + Math.cos(elapsedSec * 14.9 + 1.1) * 0.09;
      pierTorchFlame.scale.set(px, py, pz);
      pierTorchCore.scale.set(px, py, pz);

      for (let i = 0; i < wallChains.length; i++) {
        wallChains[i].rotation.x = Math.sin(elapsedSec * 1.9 + i * 2.1) * 0.045;
      }
    },
    dispose: () => {
      grateGroup.remove(cellRoom);
      disposablesGeo.forEach((g) => g.dispose());
      disposablesMat.forEach((m) => m.dispose());
      oakTex.dispose();
    }
  };
}



