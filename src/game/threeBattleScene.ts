import * as THREE from 'three';
import { GameEngine } from './engine';
import { GameSave, LocationConfig, SkeletonVariant } from './types';
import { SPELLS } from './constants';
import { calculatePerkModifiers } from './skyrimPerksData';
import { LOCATIONS } from './locations';
import { Sound } from './sound';
import { t } from './i18n';
import {
  WizardRig,
  SkeletonRig,
  PetRig,
  createWizardRig,
  createSkeletonRig,
  createCompanionPetRig,
  createRadialGlowTexture,
  createHandheldTorchModel,
  createRunicSwordMesh,
  disposeHierarchy,
  getEnemyRigSignature
} from './threeEntities';
import {
  QualityPreference,
  ResolvedQualityConfig,
  loadQualityPreference,
  resolveQualityConfig,
  saveQualityPreference
} from './graphicsQuality';
import {
  ALTAR_CENTER_X,
  ALTAR_CENTER_Z,
  ALTAR_TIERS,
  ARENA_ALTAR_LECTERN,
  ARENA_AMMO_RACKS,
  CASTLE_KEEP_ZONES,
  CASTLE_STAGE_META,
  FREE_WORLD_BRIDGE_HALF_W,
  FREE_WORLD_HOUSES,
  FREE_WORLD_OBSTACLES,
  KEEP_ELEVATION_ZONES,
  KeepArchwayLintelDef,
  KeepZoneStyle,
  MAIN_TOMB_POS,
  NORTH_GATE_X,
  OCT_SANCTUM_POS,
  THRONE_DAIS_POS,
  Vec2XZ,
  clampPointToStageBound,
  getActiveBound,
  getActiveObstacles,
  getFreeWorldRiverZ,
  getKeepArchwayLintels,
  getKeepExteriorWallSegments,
  getLocationAtmosphereProfile,
  getMainTombPos,
  getPlayerSpawnPos,
  getStageChests,
  getStageExplosiveBarrels,
  getStageFloorHeight,
  getStageManaCrystals,
  getStageNorthGatePos,
  getStagePotionPedestals,
  getStageSecretSwitches,
  getStageUndeadSpawns,
  hasStageAltar,
  isPointInFreeWorldRiver,
  isPointInKeep,
  resolveCoverCollision
} from './arenaLayout';
import {
  MAGE_NPCS,
  RPG_GEAR_CATALOG,
  getCardGearBonus,
  getSwordGearBonus
} from './rpgWorldData';

let activeProceduralTexSize: 256 | 512 = 512;
function setProceduralTextureResolution(res: 256 | 512) {
  activeProceduralTexSize = res;
}

// Pre-allocated scratch math objects for zero-GC world-vertical torch & staff stabilization
const _uprightUp = new THREE.Vector3();
const _uprightRefFwd = new THREE.Vector3();
const _uprightRight = new THREE.Vector3();
const _uprightFwd = new THREE.Vector3();
const _uprightBasis = new THREE.Matrix4();
const _uprightWorldQuat = new THREE.Quaternion();
const _uprightInvParentQuat = new THREE.Quaternion();
const _listenerFwd = new THREE.Vector3();
const _listenerRight = new THREE.Vector3();
const _sparkVelDir = new THREE.Vector3();

/**
 * Aligns a child mesh/group so its local +Y points straight up toward the ceiling (0, 1, 0),
 * or tilts forward cleanly by `forwardTiltRad` along the horizontal direction (forwardSin, 0, forwardCos).
 */
function alignChildUpright(
  child: THREE.Object3D,
  forwardSin: number,
  forwardCos: number,
  forwardTiltRad = 0
): void {
  const parent = child.parent;
  if (!parent) return;
  parent.updateWorldMatrix(true, false);
  parent.getWorldQuaternion(_uprightInvParentQuat).invert();

  const sinT = Math.sin(forwardTiltRad);
  const cosT = Math.cos(forwardTiltRad);
  _uprightUp.set(forwardSin * sinT, cosT, forwardCos * sinT).normalize();
  _uprightRefFwd.set(forwardSin, 0, forwardCos);
  if (_uprightRefFwd.lengthSq() < 1e-6) {
    _uprightRefFwd.set(0, 0, 1);
  } else {
    _uprightRefFwd.normalize();
  }

  _uprightRight.crossVectors(_uprightUp, _uprightRefFwd);
  if (_uprightRight.lengthSq() < 1e-6) {
    _uprightRight.set(1, 0, 0);
  } else {
    _uprightRight.normalize();
  }
  _uprightFwd.crossVectors(_uprightRight, _uprightUp).normalize();

  _uprightBasis.makeBasis(_uprightRight, _uprightUp, _uprightFwd);
  _uprightWorldQuat.setFromRotationMatrix(_uprightBasis);
  child.quaternion.copy(_uprightInvParentQuat).multiply(_uprightWorldQuat);
}

// ----------------------------------------------------
// ----------------------------------------------------
// ----------------------------------------------------
// ----------------------------------------------------
// Authentic Dark Souls & The Rogue Medieval Castle Ashlar Stone Masonry Textures
// ----------------------------------------------------
// ----------------------------------------------------
// Authentic Fortress Tower Rusticated Pillowed Castle Stone Texture (50% Staggered Running Bond)
// Based on Reference Photo: /public/assets/aistudio/image_43268a65.png & User Running Bond Diagram
// ----------------------------------------------------
let cachedMedievalBrickTex: THREE.CanvasTexture | null = null;
let cachedMedievalStoneBumpTex: THREE.CanvasTexture | null = null;
let cachedMedievalStoneRoughnessTex: THREE.CanvasTexture | null = null;

export function createAuthenticMedievalStoneTexture(): THREE.CanvasTexture {
  if (cachedMedievalBrickTex) return cachedMedievalBrickTex;

  const canvas = document.createElement('canvas');
  canvas.width = activeProceduralTexSize;
  canvas.height = activeProceduralTexSize;
  const ctx = canvas.getContext('2d')!;
  const drawScale = activeProceduralTexSize / 1024;
  ctx.scale(drawScale, drawScale);

  // 1. Deep charcoal/slate foundation mortar
  ctx.fillStyle = '#080a0e';
  ctx.fillRect(0, 0, 1024, 1024);

  // 2. 8 Massive Courses of Classical 50% Staggered Rusticated Medieval Fortress Blocks
  // Pattern:
  // _____|_____|_____|_____|
  // ___|____|_____|_____|___
  // _____|_____|_____|_____|
  const rows = 8;
  const rowH = 1024 / rows; // 128px per massive course
  const blockW = 256;       // 4 massive blocks across 1024px

  // Natural weathered granite & limestone palette sampled directly from reference image_43268a65.png
  const stonePalettes = [
    '#746d62', '#82796b', '#686256', '#8d8476', '#5d574d', '#7b7365',
    '#6d665a', '#867e70', '#787163', '#625c51', '#888071', '#575147'
  ];

  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    // Exactly 50% horizontal stagger on alternating rows (128px shift)
    const isShifted = r % 2 === 1;
    const startX = isShifted ? -blockW * 0.5 : 0;
    const blockCount = isShifted ? 5 : 4;

    for (let c = 0; c < blockCount; c++) {
      const x = startX + c * blockW;
      const pIdx = (r * 5 + c * 7 + 3) % stonePalettes.length;
      const baseTone = stonePalettes[pIdx];

      // Deep, wide 7px mortar recess around each stone block
      const pad = 6.0;
      const bx = x + pad;
      const by = y + pad;
      const bw = blockW - pad * 2;
      const bh = rowH - pad * 2;

      // Base stone fill
      ctx.fillStyle = baseTone;
      ctx.fillRect(bx, by, bw, bh);

      // Heavy 3D Pillowed Convex Dome Face (Выпуклый квадровый руст крепости)
      // The center bulges outward towards the viewer, catching light and casting deep edge shadows
      const centerX = bx + bw * 0.46;
      const centerY = by + bh * 0.44;
      const radius = Math.max(bw, bh) * 0.58;

      const domeGrad = ctx.createRadialGradient(centerX, centerY, 8, centerX, centerY, radius);
      domeGrad.addColorStop(0, 'rgba(255, 255, 255, 0.36)'); // Brightest protruding center bulge
      domeGrad.addColorStop(0.35, 'rgba(255, 255, 255, 0.14)');
      domeGrad.addColorStop(0.70, 'rgba(0, 0, 0, 0.12)');
      domeGrad.addColorStop(1.0, 'rgba(6, 8, 12, 0.72)');   // Deep drop off into recessed mortar
      ctx.fillStyle = domeGrad;
      ctx.fillRect(bx, by, bw, bh);

      // 3D Chiseled top & left convex edge catchlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
      ctx.fillRect(bx, by, bw, 4.5);
      ctx.fillRect(bx, by, 4.5, bh);

      // 3D Deep recessed bottom & right under-bevel shadow
      ctx.fillStyle = 'rgba(5, 7, 10, 0.85)';
      ctx.fillRect(bx, by + bh - 5.5, bw, 5.5);
      ctx.fillRect(bx + bw - 5.5, by, 5.5, bh);

      // Natural bush-hammered stone surface pits & chisel pick indentations
      for (let k = 0; k < 6; k++) {
        const px = bx + 16 + ((k * 43 + c * 37) % Math.max(20, bw - 32));
        const py = by + 12 + ((k * 29 + r * 23) % Math.max(16, bh - 24));
        ctx.fillStyle = 'rgba(8, 10, 14, 0.45)';
        ctx.beginPath();
        ctx.ellipse(px, py, 3.5, 2.2, 0.2, 0, Math.PI * 2);
        ctx.fill();
        // Tiny rim highlight around pit
        ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.fillRect(px - 1, py - 3, 2.5, 1);
      }

      // Authentic weathered stone fracture crack on select blocks
      if ((r + c) % 3 === 0) {
        ctx.strokeStyle = 'rgba(10, 12, 16, 0.75)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        const crackX = bx + bw * (0.35 + ((c + r) % 3) * 0.15);
        ctx.moveTo(crackX, by + 4);
        ctx.lineTo(crackX + 7, by + bh * 0.45);
        ctx.lineTo(crackX + 3, by + bh * 0.78);
        ctx.lineTo(crackX + 9, by + bh - 4);
        ctx.stroke();
      }

      // Spalled chipped stone corners (characteristic of ancient castle masonry)
      if ((r * 2 + c) % 4 === 1) {
        ctx.fillStyle = 'rgba(6, 8, 12, 0.78)';
        ctx.beginPath();
        ctx.moveTo(bx + bw - 12, by);
        ctx.lineTo(bx + bw, by);
        ctx.lineTo(bx + bw, by + 12);
        ctx.closePath();
        ctx.fill();
      }

      // Ancient stone lichen / subtle moss in lower corner crevices
      if (r > 3 && (c + r) % 2 === 0) {
        const mossGrad = ctx.createRadialGradient(bx + 14, by + bh - 6, 2, bx + 14, by + bh - 6, 18);
        mossGrad.addColorStop(0, 'rgba(42, 58, 32, 0.55)');
        mossGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = mossGrad;
        ctx.fillRect(bx, by + bh - 16, 28, 16);
      }
    }
  }

  // 3. Deep recessed mortar joints separating each stone course
  ctx.strokeStyle = '#06080b';
  ctx.lineWidth = 6.0;
  for (let r = 0; r <= rows; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * rowH);
    ctx.lineTo(1024, r * rowH);
    ctx.stroke();
  }

  cachedMedievalBrickTex = new THREE.CanvasTexture(canvas);
  cachedMedievalBrickTex.wrapS = THREE.RepeatWrapping;
  cachedMedievalBrickTex.wrapT = THREE.RepeatWrapping;
  cachedMedievalBrickTex.colorSpace = THREE.SRGBColorSpace;
  cachedMedievalBrickTex.userData.cached = true;
  return cachedMedievalBrickTex;
}

export function createMedievalStoneBumpMap(): THREE.CanvasTexture {
  if (cachedMedievalStoneBumpTex) return cachedMedievalStoneBumpTex;

  const canvas = document.createElement('canvas');
  canvas.width = activeProceduralTexSize;
  canvas.height = activeProceduralTexSize;
  const ctx = canvas.getContext('2d')!;
  const drawScale = activeProceduralTexSize / 1024;
  ctx.scale(drawScale, drawScale);

  // Deep recessed pitch-black mortar foundation (#000000 = zero elevation)
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, 1024, 1024);

  const rows = 8;
  const rowH = 1024 / rows;
  const blockW = 256;

  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const isShifted = r % 2 === 1;
    const startX = isShifted ? -blockW * 0.5 : 0;
    const blockCount = isShifted ? 5 : 4;

    for (let c = 0; c < blockCount; c++) {
      const x = startX + c * blockW;
      const pad = 6.0;
      const bx = x + pad;
      const by = y + pad;
      const bw = blockW - pad * 2;
      const bh = rowH - pad * 2;

      // Base stone level
      ctx.fillStyle = '#7a7a7a';
      ctx.fillRect(bx, by, bw, bh);

      // Pronounced Convex Pillowed Bump Gradient (#ffffff at peak center down to #505050 at border)
      const centerX = bx + bw * 0.48;
      const centerY = by + bh * 0.46;
      const radius = Math.max(bw, bh) * 0.60;

      const bumpGrad = ctx.createRadialGradient(centerX, centerY, 6, centerX, centerY, radius);
      bumpGrad.addColorStop(0, '#ffffff'); // Maximum protruding elevation in center
      bumpGrad.addColorStop(0.35, '#e0e0e0');
      bumpGrad.addColorStop(0.70, '#909090');
      bumpGrad.addColorStop(0.95, '#404040');
      bumpGrad.addColorStop(1.0, '#101010'); // Steep bevel into recessed mortar
      ctx.fillStyle = bumpGrad;
      ctx.fillRect(bx, by, bw, bh);

      // Deep gouge on bottom and right bevels
      ctx.fillStyle = '#111111';
      ctx.fillRect(bx + bw - 4, by, 4, bh);
      ctx.fillRect(bx, by + bh - 4, bw, 4);
    }
  }

  // Draw black mortar joints
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 6.0;
  for (let r = 0; r <= rows; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * rowH);
    ctx.lineTo(1024, r * rowH);
    ctx.stroke();
  }

  cachedMedievalStoneBumpTex = new THREE.CanvasTexture(canvas);
  cachedMedievalStoneBumpTex.wrapS = THREE.RepeatWrapping;
  cachedMedievalStoneBumpTex.wrapT = THREE.RepeatWrapping;
  cachedMedievalStoneBumpTex.userData.cached = true;
  return cachedMedievalStoneBumpTex;
}

export function createMedievalStoneRoughnessMap(): THREE.CanvasTexture {
  if (cachedMedievalStoneRoughnessTex) return cachedMedievalStoneRoughnessTex;

  const canvas = document.createElement('canvas');
  canvas.width = activeProceduralTexSize;
  canvas.height = activeProceduralTexSize;
  const ctx = canvas.getContext('2d')!;
  const drawScale = activeProceduralTexSize / 1024;
  ctx.scale(drawScale, drawScale);

  // High roughness in mortar channels (matte)
  ctx.fillStyle = '#f5f5f5';
  ctx.fillRect(0, 0, 1024, 1024);

  const rows = 8;
  const rowH = 1024 / rows;
  const blockW = 256;

  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const isShifted = r % 2 === 1;
    const startX = isShifted ? -blockW * 0.5 : 0;
    const blockCount = isShifted ? 5 : 4;

    for (let c = 0; c < blockCount; c++) {
      const x = startX + c * blockW;
      const pad = 6.0;
      const bx = x + pad;
      const by = y + pad;
      const bw = blockW - pad * 2;
      const bh = rowH - pad * 2;

      // Stone face balanced roughness (~0.68)
      ctx.fillStyle = '#adadad';
      ctx.fillRect(bx, by, bw, bh);

      // Top highlighted convex edge has subtle specularity (~0.52)
      ctx.fillStyle = '#7a7a7a';
      ctx.fillRect(bx, by, bw, 5);
      ctx.fillRect(bx, by, 5, bh);
    }
  }

  cachedMedievalStoneRoughnessTex = new THREE.CanvasTexture(canvas);
  cachedMedievalStoneRoughnessTex.wrapS = THREE.RepeatWrapping;
  cachedMedievalStoneRoughnessTex.wrapT = THREE.RepeatWrapping;
  cachedMedievalStoneRoughnessTex.userData.cached = true;
  return cachedMedievalStoneRoughnessTex;
}

// Backwards-compatible alias
export function createMedievalStoneBrickTexture(): THREE.CanvasTexture {
  return createAuthenticMedievalStoneTexture();
}

// ----------------------------------------------------
// Dark Weathered Oak Wood Texture (Cached)
// ----------------------------------------------------
let cachedDarkOakWoodTex: THREE.CanvasTexture | null = null;
function createDarkOakWoodTexture(): THREE.CanvasTexture {
  if (cachedDarkOakWoodTex) return cachedDarkOakWoodTex;

  const canvas = document.createElement('canvas');
  canvas.width = activeProceduralTexSize;
  canvas.height = activeProceduralTexSize;
  const ctx = canvas.getContext('2d')!;
  const woodScale = activeProceduralTexSize / 512;
  ctx.scale(woodScale, woodScale);

  // 1. Dark weathered oak timber base
  ctx.fillStyle = '#3f1f0a';
  ctx.fillRect(0, 0, 512, 512);

  // 2. Weathered horizontal wooden planks with natural grain
  const planks = 8;
  const plankH = 512 / planks;
  const plankTones = ['#52250d', '#652f11', '#5a290e', '#703515', '#491f09'];

  for (let p = 0; p < planks; p++) {
    const y = p * plankH;
    ctx.fillStyle = plankTones[p % plankTones.length];
    ctx.fillRect(0, y + 2, 512, plankH - 4);

    // Fine wood grain lines
    ctx.strokeStyle = 'rgba(25, 10, 3, 0.45)';
    ctx.lineWidth = 1.5;
    for (let g = 0; g < 5; g++) {
      const gy = y + 8 + g * 10 + Math.sin(g * 1.5) * 3;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(150, gy + (g % 2 === 0 ? 3 : -3), 350, gy + (g % 2 === 0 ? -3 : 4), 512, gy);
      ctx.stroke();
    }

    // Wood knots
    if (p % 2 === 0) {
      const kx = 120 + ((p * 73) % 280);
      const ky = y + plankH * 0.5;
      ctx.fillStyle = '#2b1205';
      ctx.beginPath();
      ctx.ellipse(kx, ky, 8, 5, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Top plank bevel highlight
    ctx.fillStyle = 'rgba(251, 191, 36, 0.12)';
    ctx.fillRect(0, y + 2, 512, 2);

    // Bottom dark seam
    ctx.fillStyle = '#1c0902';
    ctx.fillRect(0, y + plankH - 3, 512, 3);
  }

  cachedDarkOakWoodTex = new THREE.CanvasTexture(canvas);
  cachedDarkOakWoodTex.wrapS = THREE.RepeatWrapping;
  cachedDarkOakWoodTex.wrapT = THREE.RepeatWrapping;
  cachedDarkOakWoodTex.colorSpace = THREE.SRGBColorSpace;
  cachedDarkOakWoodTex.userData.cached = true;
  return cachedDarkOakWoodTex;
}

// ----------------------------------------------------
// Rough-Hewn Damp Dungeon & Cavern Fieldstone (Anti-Monotony Contrast)
// ----------------------------------------------------
let cachedRoughDungeonTex: THREE.CanvasTexture | null = null;
let cachedRoughDungeonBumpTex: THREE.CanvasTexture | null = null;

function createRoughDungeonStoneTexture(): THREE.CanvasTexture {
  if (cachedRoughDungeonTex) return cachedRoughDungeonTex;
  const canvas = document.createElement('canvas');
  canvas.width = activeProceduralTexSize;
  canvas.height = activeProceduralTexSize;
  const ctx = canvas.getContext('2d')!;
  const s = activeProceduralTexSize / 1024;
  ctx.scale(s, s);

  // Dark damp slate & cavern mortar bed
  ctx.fillStyle = '#0d0f12';
  ctx.fillRect(0, 0, 1024, 1024);

  const rockTones = ['#282c34', '#31343c', '#23262d', '#3a3c42', '#2b3036', '#1e2126'];
  // Organic irregular fieldstone boulders (non-grid)
  for (let i = 0; i < 150; i++) {
    const cx = ((i * 197 + 43) % 1024);
    const cy = ((i * 271 + 89) % 1024);
    const rx = 46 + ((i * 37) % 68);
    const ry = 32 + ((i * 29) % 44);
    const tone = rockTones[i % rockTones.length];

    for (const ox of [-1024, 0, 1024]) {
      for (const oy of [-1024, 0, 1024]) {
        const px = cx + ox;
        const py = cy + oy;
        if (px < -160 || px > 1184 || py < -160 || py > 1184) continue;

        ctx.fillStyle = tone;
        ctx.beginPath();
        const verts = 7;
        for (let v = 0; v < verts; v++) {
          const ang = (v / verts) * Math.PI * 2;
          const jitter = 0.78 + ((i * 17 + v * 31) % 35) / 100;
          const vx = px + Math.cos(ang) * rx * jitter;
          const vy = py + Math.sin(ang) * ry * jitter;
          if (v === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
        ctx.fill();
        ctx.lineWidth = 5;
        ctx.strokeStyle = 'rgba(5, 6, 8, 0.88)';
        ctx.stroke();

        // Craggy stone highlight ridge
        const g = ctx.createRadialGradient(px - rx * 0.2, py - ry * 0.25, 4, px, py, Math.max(rx, ry));
        g.addColorStop(0, 'rgba(180, 190, 205, 0.16)');
        g.addColorStop(0.6, 'rgba(0, 0, 0, 0.08)');
        g.addColorStop(1, 'rgba(0, 0, 0, 0.55)');
        ctx.fillStyle = g;
        ctx.fill();
      }
    }
  }

  // Damp moss & mineral runoff streaks
  for (let m = 0; m < 18; m++) {
    const mx = (m * 113 + 30) % 1024;
    const my = (m * 179 + 50) % 1024;
    const mg = ctx.createRadialGradient(mx, my, 8, mx, my + 45, 110);
    mg.addColorStop(0, m % 2 === 0 ? 'rgba(34, 56, 36, 0.48)' : 'rgba(12, 16, 22, 0.52)');
    mg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = mg;
    ctx.fillRect(mx - 120, my - 90, 240, 240);
  }

  cachedRoughDungeonTex = new THREE.CanvasTexture(canvas);
  cachedRoughDungeonTex.wrapS = THREE.RepeatWrapping;
  cachedRoughDungeonTex.wrapT = THREE.RepeatWrapping;
  cachedRoughDungeonTex.colorSpace = THREE.SRGBColorSpace;
  cachedRoughDungeonTex.userData.cached = true;
  return cachedRoughDungeonTex;
}

function createRoughDungeonBumpMap(): THREE.CanvasTexture {
  if (cachedRoughDungeonBumpTex) return cachedRoughDungeonBumpTex;
  const canvas = document.createElement('canvas');
  canvas.width = activeProceduralTexSize;
  canvas.height = activeProceduralTexSize;
  const ctx = canvas.getContext('2d')!;
  const s = activeProceduralTexSize / 1024;
  ctx.scale(s, s);

  ctx.fillStyle = '#080808';
  ctx.fillRect(0, 0, 1024, 1024);

  for (let i = 0; i < 150; i++) {
    const cx = ((i * 197 + 43) % 1024);
    const cy = ((i * 271 + 89) % 1024);
    const rx = 46 + ((i * 37) % 68);
    const ry = 32 + ((i * 29) % 44);
    for (const ox of [-1024, 0, 1024]) {
      for (const oy of [-1024, 0, 1024]) {
        const px = cx + ox;
        const py = cy + oy;
        if (px < -160 || px > 1184 || py < -160 || py > 1184) continue;
        const bg = ctx.createRadialGradient(px, py, 6, px, py, Math.max(rx, ry));
        bg.addColorStop(0, '#f0f0f0');
        bg.addColorStop(0.65, '#8c8c8c');
        bg.addColorStop(1, '#121212');
        ctx.fillStyle = bg;
        ctx.beginPath();
        for (let v = 0; v < 7; v++) {
          const ang = (v / 7) * Math.PI * 2;
          const jitter = 0.78 + ((i * 17 + v * 31) % 35) / 100;
          const vx = px + Math.cos(ang) * rx * jitter;
          const vy = py + Math.sin(ang) * ry * jitter;
          if (v === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  cachedRoughDungeonBumpTex = new THREE.CanvasTexture(canvas);
  cachedRoughDungeonBumpTex.wrapS = THREE.RepeatWrapping;
  cachedRoughDungeonBumpTex.wrapT = THREE.RepeatWrapping;
  cachedRoughDungeonBumpTex.userData.cached = true;
  return cachedRoughDungeonBumpTex;
}

// ----------------------------------------------------
// Smooth Dressed Ceremonial Limestone Ashlar (Grand Halls & Throne Nave)
// ----------------------------------------------------
let cachedCeremonialAshlarTex: THREE.CanvasTexture | null = null;
let cachedCeremonialAshlarBumpTex: THREE.CanvasTexture | null = null;

function createCeremonialAshlarLimestoneTexture(): THREE.CanvasTexture {
  if (cachedCeremonialAshlarTex) return cachedCeremonialAshlarTex;
  const canvas = document.createElement('canvas');
  canvas.width = activeProceduralTexSize;
  canvas.height = activeProceduralTexSize;
  const ctx = canvas.getContext('2d')!;
  const s = activeProceduralTexSize / 1024;
  ctx.scale(s, s);

  ctx.fillStyle = '#332f2a';
  ctx.fillRect(0, 0, 1024, 1024);

  // Large serene dressed limestone slabs (4 tall courses, wide ashlar blocks — zero small-brick busyness)
  const rows = 4;
  const rowH = 1024 / rows;
  const blockW = 512;
  const tones = ['#9e9587', '#a89f91', '#948b7e', '#b0a697', '#999082', '#a3998b'];

  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const shifted = r % 2 === 1;
    const startX = shifted ? -blockW * 0.5 : 0;
    const count = shifted ? 3 : 2;
    for (let c = 0; c < count; c++) {
      const x = startX + c * blockW;
      const bx = x + 3;
      const by = y + 3;
      const bw = blockW - 6;
      const bh = rowH - 6;

      ctx.fillStyle = tones[(r * 3 + c * 5) % tones.length];
      ctx.fillRect(bx, by, bw, bh);

      // Soft warm ceremonial mineral gradient
      const g = ctx.createLinearGradient(bx, by, bx, by + bh);
      g.addColorStop(0, 'rgba(255, 250, 240, 0.14)');
      g.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
      g.addColorStop(1, 'rgba(20, 16, 12, 0.18)');
      ctx.fillStyle = g;
      ctx.fillRect(bx, by, bw, bh);

      // Crisp fine chamfer line
      ctx.fillStyle = 'rgba(255, 250, 242, 0.22)';
      ctx.fillRect(bx, by, bw, 2);
      ctx.fillStyle = 'rgba(24, 20, 16, 0.35)';
      ctx.fillRect(bx, by + bh - 2, bw, 2);

      // Subtle limestone marble veins
      ctx.strokeStyle = 'rgba(72, 65, 56, 0.16)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx + 28, by + bh * (0.25 + ((r + c) % 2) * 0.35));
      ctx.bezierCurveTo(bx + bw * 0.35, by + bh * 0.4, bx + bw * 0.65, by + bh * 0.65, bx + bw - 24, by + bh * 0.5);
      ctx.stroke();
    }
  }

  cachedCeremonialAshlarTex = new THREE.CanvasTexture(canvas);
  cachedCeremonialAshlarTex.wrapS = THREE.RepeatWrapping;
  cachedCeremonialAshlarTex.wrapT = THREE.RepeatWrapping;
  cachedCeremonialAshlarTex.colorSpace = THREE.SRGBColorSpace;
  cachedCeremonialAshlarTex.userData.cached = true;
  return cachedCeremonialAshlarTex;
}

function createCeremonialAshlarBumpMap(): THREE.CanvasTexture {
  if (cachedCeremonialAshlarBumpTex) return cachedCeremonialAshlarBumpTex;
  const canvas = document.createElement('canvas');
  canvas.width = activeProceduralTexSize;
  canvas.height = activeProceduralTexSize;
  const ctx = canvas.getContext('2d')!;
  const s = activeProceduralTexSize / 1024;
  ctx.scale(s, s);

  ctx.fillStyle = '#404040';
  ctx.fillRect(0, 0, 1024, 1024);

  const rows = 4;
  const rowH = 1024 / rows;
  const blockW = 512;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const shifted = r % 2 === 1;
    const startX = shifted ? -blockW * 0.5 : 0;
    const count = shifted ? 3 : 2;
    for (let c = 0; c < count; c++) {
      const x = startX + c * blockW;
      ctx.fillStyle = '#dadada';
      ctx.fillRect(x + 3, y + 3, blockW - 6, rowH - 6);
    }
  }

  cachedCeremonialAshlarBumpTex = new THREE.CanvasTexture(canvas);
  cachedCeremonialAshlarBumpTex.wrapS = THREE.RepeatWrapping;
  cachedCeremonialAshlarBumpTex.wrapT = THREE.RepeatWrapping;
  cachedCeremonialAshlarBumpTex.userData.cached = true;
  return cachedCeremonialAshlarBumpTex;
}

// ----------------------------------------------------
// Royal Crimson & Gold Woven Throne Nave Carpet Texture
// ----------------------------------------------------
let cachedRoyalCarpetTex: THREE.CanvasTexture | null = null;
function createRoyalTapestryCarpetTexture(): THREE.CanvasTexture {
  if (cachedRoyalCarpetTex) return cachedRoyalCarpetTex;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Deep royal burgundy wool base
  ctx.fillStyle = '#5f0f26';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle woven fabric striation
  for (let y = 0; y < 512; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(0, 0, 0, 0.14)' : 'rgba(255, 220, 180, 0.04)';
    ctx.fillRect(0, y, 512, 2);
  }

  // Gold embroidered borders on left and right edges
  ctx.fillStyle = '#b45309';
  ctx.fillRect(14, 0, 26, 512);
  ctx.fillRect(472, 0, 26, 512);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(22, 0, 10, 512);
  ctx.fillRect(480, 0, 10, 512);
  ctx.fillRect(54, 0, 6, 512);
  ctx.fillRect(452, 0, 6, 512);

  // Repeating Gothic diamond medallions down the center
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
  ctx.lineWidth = 5;
  for (let cy = 64; cy < 512; cy += 128) {
    ctx.beginPath();
    ctx.moveTo(256, cy - 42);
    ctx.lineTo(316, cy);
    ctx.lineTo(256, cy + 42);
    ctx.lineTo(196, cy);
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
    ctx.fill();
  }

  cachedRoyalCarpetTex = new THREE.CanvasTexture(canvas);
  cachedRoyalCarpetTex.wrapS = THREE.ClampToEdgeWrapping;
  cachedRoyalCarpetTex.wrapT = THREE.RepeatWrapping;
  cachedRoyalCarpetTex.colorSpace = THREE.SRGBColorSpace;
  cachedRoyalCarpetTex.userData.cached = true;
  return cachedRoyalCarpetTex;
}

// ----------------------------------------------------
// Medieval Citadel Props: Wooden Crate, Oak Barrel, Shackled Skeleton, Chest & Torch Sconce
// ----------------------------------------------------
function createCrateMesh(woodTex: THREE.Texture, ironMat: THREE.Material): THREE.Group {
  const crateGroup = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    roughness: 0.8,
    metalness: 0.1
  });

  // Main wooden core box
  const box = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 2.4), woodMat);
  box.position.y = 1.2;
  box.castShadow = true;
  box.receiveShadow = true;
  crateGroup.add(box);

  // Wrought iron edge trims & corner braces
  const s = 2.44;
  const rimTop = new THREE.Mesh(new THREE.BoxGeometry(s, 0.2, s), ironMat);
  rimTop.position.y = 2.3;
  crateGroup.add(rimTop);

  const rimBot = new THREE.Mesh(new THREE.BoxGeometry(s, 0.2, s), ironMat);
  rimBot.position.y = 0.1;
  crateGroup.add(rimBot);

  for (const cx of [-1, 1]) {
    for (const cz of [-1, 1]) {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.4, 0.22), ironMat);
      brace.position.set(cx * 1.15, 1.2, cz * 1.15);
      crateGroup.add(brace);
    }
  }

  // Cross wooden slats on 4 sides
  for (let side = 0; side < 4; side++) {
    const ang = (side * Math.PI) / 2;
    const diag = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.32, 0.08), woodMat);
    diag.rotation.z = Math.PI / 4;
    diag.position.set(0, 1.2, 1.22);
    diag.rotation.y = ang;
    crateGroup.add(diag);
  }

  return crateGroup;
}

function createBarrelMesh(woodTex: THREE.Texture, ironMat: THREE.Material): THREE.Group {
  const barrelGroup = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    roughness: 0.75,
    metalness: 0.1
  });

  // Sturdy barrel stave body with authentic bulging waist
  const mid = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 1.4, 16), woodMat);
  mid.position.y = 1.3;
  mid.castShadow = true;
  mid.receiveShadow = true;
  barrelGroup.add(mid);

  const topS = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 0.6, 16), woodMat);
  topS.position.y = 2.3;
  barrelGroup.add(topS);

  const botS = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.15, 0.6, 16), woodMat);
  botS.position.y = 0.3;
  barrelGroup.add(botS);

  // Recessed barrel head lid
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 0.12, 16), woodMat);
  lid.position.y = 2.55;
  barrelGroup.add(lid);

  // 4 Wrought-iron hoop bands
  const hoopGeo1 = new THREE.TorusGeometry(1.37, 0.065, 6, 20);
  const hoopGeo2 = new THREE.TorusGeometry(1.24, 0.065, 6, 20);

  const h1 = new THREE.Mesh(hoopGeo1, ironMat);
  h1.rotation.x = Math.PI / 2;
  h1.position.y = 1.55;
  barrelGroup.add(h1);

  const h2 = new THREE.Mesh(hoopGeo1, ironMat);
  h2.rotation.x = Math.PI / 2;
  h2.position.y = 1.05;
  barrelGroup.add(h2);

  const h3 = new THREE.Mesh(hoopGeo2, ironMat);
  h3.rotation.x = Math.PI / 2;
  h3.position.y = 2.4;
  barrelGroup.add(h3);

  const h4 = new THREE.Mesh(hoopGeo2, ironMat);
  h4.rotation.x = Math.PI / 2;
  h4.position.y = 0.2;
  barrelGroup.add(h4);

  return barrelGroup;
}

function createClayUrnMesh(): THREE.Group {
  const urnGroup = new THREE.Group();
  const clayMat = new THREE.MeshStandardMaterial({
    color: 0x9a3412,
    roughness: 0.78,
    metalness: 0.04
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.65,
    metalness: 0.12
  });

  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.46, 0.0),
    new THREE.Vector2(0.56, 0.28),
    new THREE.Vector2(0.86, 0.95),
    new THREE.Vector2(0.82, 1.48),
    new THREE.Vector2(0.44, 1.92),
    new THREE.Vector2(0.42, 2.22),
    new THREE.Vector2(0.58, 2.38),
    new THREE.Vector2(0.50, 2.46),
    new THREE.Vector2(0.32, 2.24)
  ];
  const lathe = new THREE.Mesh(new THREE.LatheGeometry(pts, 14), clayMat);
  lathe.castShadow = true;
  lathe.receiveShadow = true;
  urnGroup.add(lathe);

  const bellyBand = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.045, 6, 18), trimMat);
  bellyBand.rotation.x = Math.PI / 2;
  bellyBand.position.y = 1.22;
  urnGroup.add(bellyBand);

  const neckBand = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.04, 6, 16), trimMat);
  neckBand.rotation.x = Math.PI / 2;
  neckBand.position.y = 1.95;
  urnGroup.add(neckBand);

  for (const s of [-1, 1]) {
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 6, 12, Math.PI * 1.1), clayMat);
    handle.position.set(s * 0.56, 1.82, 0);
    handle.rotation.z = s > 0 ? -Math.PI * 0.55 : Math.PI * 0.45;
    urnGroup.add(handle);
  }

  return urnGroup;
}

function createShackledSkeletonMesh(ironMat: THREE.Material): THREE.Group {
  const skelGroup = new THREE.Group();
  const boneMat = new THREE.MeshStandardMaterial({
    color: 0xd6d3d1,
    roughness: 0.65,
    metalness: 0.08
  });

  // 1. Skull with eye sockets and jaw
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 12), boneMat);
  cranium.position.y = 3.4;
  cranium.scale.set(0.85, 1.05, 0.95);
  cranium.castShadow = true;
  skelGroup.add(cranium);

  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, 0.38), boneMat);
  jaw.position.set(0, 2.95, 0.12);
  skelGroup.add(jaw);

  const socketMat = new THREE.MeshBasicMaterial({ color: 0x0f0d17 });
  for (const s of [-0.15, 0.15]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 6), socketMat);
    eye.position.set(s, 3.32, 0.38);
    skelGroup.add(eye);
  }

  // 2. Spine & Rib Cage
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.4, 6), boneMat);
  spine.position.y = 2.2;
  skelGroup.add(spine);

  for (let r = 0; r < 5; r++) {
    const ribY = 2.6 - r * 0.18;
    const ribW = 0.65 - r * 0.05;
    const rib = new THREE.Mesh(new THREE.TorusGeometry(ribW, 0.045, 6, 12, Math.PI * 1.3), boneMat);
    rib.rotation.x = Math.PI / 2;
    rib.rotation.z = Math.PI * 0.35;
    rib.position.set(0, ribY, 0.05);
    skelGroup.add(rib);
  }

  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.3, 0.4), boneMat);
  pelvis.position.y = 1.4;
  skelGroup.add(pelvis);

  // 3. Arms shackled outstretched to wall manacles
  for (const side of [-1, 1]) {
    const humerus = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.8, 6), boneMat);
    humerus.position.set(side * 0.65, 2.45, 0);
    humerus.rotation.z = side * 1.1;
    skelGroup.add(humerus);

    const radiusBone = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.85, 6), boneMat);
    radiusBone.position.set(side * 1.3, 2.7, 0);
    radiusBone.rotation.z = side * 0.8;
    skelGroup.add(radiusBone);

    // Iron Manacle / Wrist Cuff
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.05, 6, 10), ironMat);
    cuff.position.set(side * 1.65, 2.95, 0);
    skelGroup.add(cuff);

    // Hanging iron wall chain links
    for (let l = 0; l < 4; l++) {
      const link = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.03, 4, 8), ironMat);
      link.position.set(side * (1.65 + l * 0.15), 2.95 + (l % 2 === 0 ? 0.04 : -0.04), 0);
      link.rotation.y = l % 2 === 0 ? 0 : Math.PI / 2;
      skelGroup.add(link);
    }
  }

  // 4. Dangling leg bones
  for (const side of [-1, 1]) {
    const femur = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 1.0, 6), boneMat);
    femur.position.set(side * 0.28, 0.85, 0.08);
    femur.rotation.x = -0.15;
    femur.rotation.z = side * 0.1;
    skelGroup.add(femur);

    const tibia = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.9, 6), boneMat);
    tibia.position.set(side * 0.32, 0.2, 0.15);
    skelGroup.add(tibia);
  }

  return skelGroup;
}

function createMedievalChestMesh(
  woodTex: THREE.Texture,
  ironMat: THREE.Material,
  glowTex?: THREE.Texture
): THREE.Group {
  const chestGroup = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    roughness: 0.65,
    metalness: 0.15
  });

  // Base wooden coffer
  const coffer = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.2, 1.5), woodMat);
  coffer.position.y = 0.6;
  coffer.castShadow = true;
  coffer.receiveShadow = true;
  chestGroup.add(coffer);

  // Dark recessed interior floor visible when lid opens
  const interior = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, 0.15, 1.25),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.45, roughness: 0.35, metalness: 0.75 })
  );
  interior.position.y = 1.15;
  chestGroup.add(interior);

  // Hinged lid pivot at rear top edge (y=1.2, z=-0.75)
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 1.2, -0.75);
  chestGroup.add(lidPivot);

  // Vaulted wooden lid inside lidPivot
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 2.4, 16, 1, false, 0, Math.PI), woodMat);
  lid.rotation.z = Math.PI / 2;
  lid.position.set(0, 0, 0.75);
  lid.castShadow = true;
  lidPivot.add(lid);

  // 3 Iron strap bands wrapping over coffer + lid
  for (const s of [-0.85, 0, 0.85]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.77, 0.77, 0.18, 16, 1, false, 0, Math.PI), ironMat);
    band.rotation.z = Math.PI / 2;
    band.position.set(s, 0, 0.75);
    lidPivot.add(band);

    const vertBand = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.22, 1.54), ironMat);
    vertBand.position.set(s, 0.6, 0);
    chestGroup.add(vertBand);
  }

  // Wrought-iron hasp & padlock attached to front rim of lid
  const padlock = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.35, 0.12), ironMat);
  padlock.position.set(0, -0.15, 1.55);
  lidPivot.add(padlock);

  // Gold coins on ground
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    metalness: 0.85,
    roughness: 0.25
  });
  for (let c = 0; c < 7; c++) {
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 8), goldMat);
    const ang = c * 0.9;
    coin.position.set(Math.cos(ang) * 1.1 + 0.3, 0.03, Math.sin(ang) * 0.7 + 0.8);
    coin.rotation.x = Math.random() * 0.2;
    chestGroup.add(coin);
  }

  const shimmer = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex || createRadialGlowTexture(),
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  shimmer.position.set(0, 2.35, 0);
  shimmer.scale.set(2.4, 2.4, 1);
  chestGroup.add(shimmer);

  chestGroup.userData.lidPivot = lidPivot;
  chestGroup.userData.shimmer = shimmer;
  return chestGroup;
}

// ----------------------------------------------------
// Dark Souls & Prince of Persia Authentic Medieval Torch Sconce with Soot Stains
// ----------------------------------------------------
let cachedSootTexture: THREE.CanvasTexture | null = null;
function getWallSootTexture(): THREE.CanvasTexture {
  if (cachedSootTexture) return cachedSootTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  // Tear-drop fan of pitch black soot rising from torch flame
  const grad = ctx.createRadialGradient(64, 210, 8, 64, 150, 95);
  grad.addColorStop(0, 'rgba(12, 10, 8, 0.88)');
  grad.addColorStop(0.35, 'rgba(18, 14, 10, 0.65)');
  grad.addColorStop(0.70, 'rgba(25, 20, 15, 0.28)');
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 256);
  cachedSootTexture = new THREE.CanvasTexture(canvas);
  return cachedSootTexture;
}

let cachedSconceResources: {
  backPlateGeo: THREE.BoxGeometry;
  spikeGeo: THREE.BoxGeometry;
  curlGeo: THREE.TorusGeometry;
  armGeo: THREE.CylinderGeometry;
  armBraceGeo: THREE.CylinderGeometry;
  basketGeo: THREE.CylinderGeometry;
  ribSpikeGeo: THREE.ConeGeometry;
  torchBodyGeo: THREE.CylinderGeometry;
  ropeBandGeo: THREE.TorusGeometry;
  coalsGeo: THREE.SphereGeometry;
  flameCoreGeo: THREE.OctahedronGeometry;
  flameOuterGeo: THREE.ConeGeometry;
  sootGeo: THREE.PlaneGeometry;
  torchWoodMat: THREE.MeshStandardMaterial;
  tarRopeMat: THREE.MeshStandardMaterial;
  coalsMat: THREE.MeshStandardMaterial;
  flameCoreMat: THREE.MeshBasicMaterial;
  flameOuterMat: THREE.MeshBasicMaterial;
  sootMat: THREE.MeshBasicMaterial;
} | null = null;

function getSharedSconceResources() {
  if (cachedSconceResources) return cachedSconceResources;
  cachedSconceResources = {
    backPlateGeo: new THREE.BoxGeometry(0.85, 2.2, 0.16),
    spikeGeo: new THREE.BoxGeometry(0.12, 0.12, 0.14),
    curlGeo: new THREE.TorusGeometry(0.24, 0.045, 6, 12, Math.PI * 1.4),
    armGeo: new THREE.CylinderGeometry(0.085, 0.095, 1.6, 8),
    armBraceGeo: new THREE.CylinderGeometry(0.065, 0.065, 0.9, 6),
    basketGeo: new THREE.CylinderGeometry(0.55, 0.22, 0.9, 8, 1, true),
    ribSpikeGeo: new THREE.ConeGeometry(0.08, 0.35, 4),
    torchBodyGeo: new THREE.CylinderGeometry(0.22, 0.18, 1.5, 8),
    ropeBandGeo: new THREE.TorusGeometry(0.23, 0.038, 6, 12),
    coalsGeo: new THREE.SphereGeometry(0.38, 8, 6),
    flameCoreGeo: new THREE.OctahedronGeometry(0.48, 0),
    flameOuterGeo: new THREE.ConeGeometry(0.42, 1.2, 7),
    sootGeo: new THREE.PlaneGeometry(3.2, 6.4),
    torchWoodMat: new THREE.MeshStandardMaterial({ color: 0x2e180c, roughness: 0.9 }),
    tarRopeMat: new THREE.MeshStandardMaterial({ color: 0x14100c, roughness: 0.95 }),
    coalsMat: new THREE.MeshStandardMaterial({
      color: 0xff4500,
      emissive: 0xff2800,
      emissiveIntensity: 3.4,
      roughness: 0.25
    }),
    flameCoreMat: new THREE.MeshBasicMaterial({ color: 0xfff7ed }),
    flameOuterMat: new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.86 }),
    sootMat: new THREE.MeshBasicMaterial({
      map: getWallSootTexture(),
      transparent: true,
      opacity: 0.72,
      depthWrite: false
    })
  };
  return cachedSconceResources;
}

function createWallTorchSconceMesh(ironMat: THREE.Material, glowTex: THREE.Texture): THREE.Group {
  const torchGroup = new THREE.Group();
  const res = getSharedSconceResources();

  // 1. Heavy Wrought-Iron Wall Mounting Plate with Hand-Forged Scroll Finials
  const backPlate = new THREE.Mesh(res.backPlateGeo, ironMat);
  torchGroup.add(backPlate);

  for (const x of [-0.28, 0.28]) {
    for (const y of [-0.8, 0.8]) {
      const spike = new THREE.Mesh(res.spikeGeo, ironMat);
      spike.position.set(x, y, 0.10);
      torchGroup.add(spike);
    }
  }

  for (const sy of [-1.18, 1.18]) {
    const curl = new THREE.Mesh(res.curlGeo, ironMat);
    curl.position.set(0, sy, 0.08);
    curl.rotation.z = sy > 0 ? 0 : Math.PI;
    torchGroup.add(curl);
  }

  // 2. Heavy Angled Forged Iron Arm with Brace
  const arm = new THREE.Mesh(res.armGeo, ironMat);
  arm.rotation.x = -Math.PI / 3;
  arm.position.set(0, 0.45, 0.65);
  torchGroup.add(arm);

  const armBrace = new THREE.Mesh(res.armBraceGeo, ironMat);
  armBrace.rotation.x = -Math.PI / 6;
  armBrace.position.set(0, -0.15, 0.35);
  torchGroup.add(armBrace);

  // 3. Forged Iron Cresset Cage / Torch Basket
  const basket = new THREE.Mesh(res.basketGeo, ironMat);
  basket.position.set(0, 1.15, 1.25);
  torchGroup.add(basket);

  for (let r = 0; r < 4; r++) {
    const rAng = (r * Math.PI) / 2;
    const ribSpike = new THREE.Mesh(res.ribSpikeGeo, ironMat);
    ribSpike.position.set(Math.cos(rAng) * 0.52, 1.65, 1.25 + Math.sin(rAng) * 0.52);
    torchGroup.add(ribSpike);
  }

  // 4. Pine Pitch Torch Wrapped in Tar Rope
  const torchBody = new THREE.Mesh(res.torchBodyGeo, res.torchWoodMat);
  torchBody.position.set(0, 1.1, 1.25);
  torchGroup.add(torchBody);

  for (const ty of [0.75, 1.0, 1.25]) {
    const ropeBand = new THREE.Mesh(res.ropeBandGeo, res.tarRopeMat);
    ropeBand.rotation.x = Math.PI / 2;
    ropeBand.position.set(0, ty, 1.25);
    torchGroup.add(ropeBand);
  }

  // 5. Red-hot glowing pitch ember bed
  const coals = new THREE.Mesh(res.coalsGeo, res.coalsMat);
  coals.position.set(0, 1.6, 1.25);
  coals.scale.set(1.1, 0.5, 1.1);
  torchGroup.add(coals);

  // 6. Multi-layer Flaring Medieval Torch Flame Core & Outer Tip
  const flameCore = new THREE.Mesh(res.flameCoreGeo, res.flameCoreMat);
  flameCore.position.set(0, 2.05, 1.25);
  flameCore.scale.set(0.78, 2.05, 0.78);
  torchGroup.add(flameCore);

  const flameOuter = new THREE.Mesh(res.flameOuterGeo, res.flameOuterMat);
  flameOuter.position.set(0, 2.22, 1.25);
  torchGroup.add(flameOuter);

  // 7. Additive Fire Bloom Glow Flare + Soft Warm Wall Wash Pool
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffa73b,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  glow.position.set(0, 2.1, 1.25);
  glow.scale.set(6.8, 6.8, 1);
  torchGroup.add(glow);

  const wallWarmWash = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xff8a2b,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  wallWarmWash.position.set(0, 2.0, 0.45);
  wallWarmWash.scale.set(13.5, 11.5, 1);
  torchGroup.add(wallWarmWash);

  // 8. Soft Soot Fan Stained onto Stone Wall Directly Above Torch
  const sootMesh = new THREE.Mesh(res.sootGeo, res.sootMat);
  sootMesh.position.set(0, 4.4, 0.02);
  torchGroup.add(sootMesh);

  torchGroup.userData.flame = flameCore;
  torchGroup.userData.outerFlame = flameOuter;
  torchGroup.userData.glow = glow;
  return torchGroup;
}

// ----------------------------------------------------
// Medieval Dungeon Wall Manacles & Shackles (Dark Souls Aesthetic)
// ----------------------------------------------------
function createDungeonManaclesMesh(ironMat: THREE.Material): THREE.Group {
  const group = new THREE.Group();

  // Spiked forged wall anchor plate
  const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.08, 6, 16), ironMat);
  baseRing.position.set(0, 0, 0.06);
  group.add(baseRing);

  const wallPin = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.4, 8), ironMat);
  wallPin.rotation.x = Math.PI / 2;
  wallPin.position.set(0, 0, -0.05);
  group.add(wallPin);

  // 4 Hanging twisted chain links
  for (let l = 0; l < 4; l++) {
    const link = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.05, 6, 12), ironMat);
    link.position.set(0, -0.38 - l * 0.32, 0.12);
    link.rotation.y = l % 2 === 0 ? 0 : Math.PI / 2;
    group.add(link);
  }

  // Open forged wrist shackle dangling at the end
  const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.065, 8, 18, Math.PI * 1.5), ironMat);
  shackle.position.set(0, -1.95, 0.18);
  shackle.rotation.z = 0.35;
  group.add(shackle);

  return group;
}

// ----------------------------------------------------
// Recessed Gothic Pointed Blind Arch Wall Niches
// ----------------------------------------------------
function createGothicBlindArchMesh(stoneMat: THREE.Material, trimMat: THREE.Material): THREE.Group {
  const archGroup = new THREE.Group();
  const w = 7.5;
  const h = 18.0;

  // Left & Right molded stone jamb columns (Откосы арки)
  for (const jx of [-w * 0.5, w * 0.5]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.85, h, 0.9), trimMat);
    jamb.position.set(jx, h * 0.5, 0.25);
    jamb.castShadow = true;
    archGroup.add(jamb);

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 1.2), trimMat);
    base.position.set(jx, 0.6, 0.35);
    archGroup.add(base);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 1.2), trimMat);
    cap.position.set(jx, h - 0.4, 0.35);
    archGroup.add(cap);
  }

  // Pointed Gothic Arch Header (Стрельчатое завершение ниши)
  const archHead = new THREE.Mesh(
    new THREE.CylinderGeometry(w * 0.52, w * 0.52, 0.9, 20, 1, false, 0, Math.PI),
    trimMat
  );
  archHead.rotation.z = Math.PI / 2;
  archHead.position.set(0, h, 0.25);
  archHead.castShadow = true;
  archGroup.add(archHead);

  // Recessed back panel set deeply into the wall with dark shadow depth
  const backPanel = new THREE.Mesh(
    new THREE.BoxGeometry(w - 0.2, h + 2.5, 0.3),
    stoneMat
  );
  backPanel.position.set(0, (h + 2.5) * 0.5, -0.35);
  archGroup.add(backPanel);

  // Gothic blind tracery trefoil cusps inside the arch head
  const trefoilCenter = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.18, 6, 16), trimMat);
  trefoilCenter.position.set(0, h - 0.5, 0.1);
  archGroup.add(trefoilCenter);

  return archGroup;
}

// ----------------------------------------------------
// Authentically Detailed Barred Skeleton Niches (Замурованные ниши с решетками и факелами)
// ----------------------------------------------------
function createBarredSkeletonNicheMesh(
  brickMat: THREE.Material,
  trimMat: THREE.Material,
  ironMat: THREE.Material,
  glowTex: THREE.Texture,
  createLight = false
): { group: THREE.Group; light?: THREE.PointLight } {
  const group = new THREE.Group();

  // 1. Heavy Gothic Stepped Wall Pier Portals (Left & Right)
  const leftCol = new THREE.Mesh(new THREE.BoxGeometry(0.7, 7.2, 1.4), trimMat);
  leftCol.position.set(-2.2, 3.6, 0);
  leftCol.castShadow = true;
  group.add(leftCol);

  const rightCol = new THREE.Mesh(new THREE.BoxGeometry(0.7, 7.2, 1.4), trimMat);
  rightCol.position.set(2.2, 3.6, 0);
  rightCol.castShadow = true;
  group.add(rightCol);

  // Carved plinth bases and capitals
  for (const cx of [-2.2, 2.2]) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.8, 1.6), trimMat);
    base.position.set(cx, 0.4, 0);
    group.add(base);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.6, 1.6), trimMat);
    cap.position.set(cx, 7.2, 0);
    group.add(cap);
  }

  // Pointed Gothic Arch Lintel Head
  const archHead = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.55, 1.4, 16, 1, false, 0, Math.PI), trimMat);
  archHead.rotation.z = Math.PI / 2;
  archHead.position.set(0, 7.2, 0);
  group.add(archHead);

  // Recessed dark masonry alcove backing
  const back = new THREE.Mesh(new THREE.BoxGeometry(4.4, 7.5, 0.6), brickMat);
  back.position.set(0, 3.75, -0.6);
  group.add(back);

  const darkBackdrop = new THREE.Mesh(
    new THREE.BoxGeometry(3.9, 7.0, 0.2),
    new THREE.MeshBasicMaterial({ color: 0x05070a })
  );
  darkBackdrop.position.set(0, 3.75, -0.3);
  group.add(darkBackdrop);

  // 2. Chained Skeleton Entombed inside the Alcove
  const skeleton = createShackledSkeletonMesh(ironMat);
  skeleton.position.set(0, 0.8, -0.15);
  skeleton.scale.set(1.15, 1.15, 1.15);
  group.add(skeleton);

  // 3. Heavy Iron Dungeon Portcullis Grate (Замурованная решетка)
  const grateW = 3.8;
  const grateH = 6.8;
  const barCount = 5;
  for (let b = 0; b < barCount; b++) {
    const bx = -grateW * 0.4 + (b / (barCount - 1)) * grateW * 0.8;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, grateH, 6), ironMat);
    bar.position.set(bx, 3.5, 0.35);
    bar.castShadow = true;
    group.add(bar);

    // Spear tip on vertical bar
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.6, 5), ironMat);
    spike.position.set(bx, 6.9, 0.35);
    group.add(spike);
  }

  // Horizontal welded crossbars with forged studs
  for (const hy of [1.6, 3.5, 5.4]) {
    const horiz = new THREE.Mesh(new THREE.BoxGeometry(grateW, 0.18, 0.14), ironMat);
    horiz.position.set(0, hy, 0.35);
    group.add(horiz);

    for (let b = 0; b < barCount; b++) {
      const bx = -grateW * 0.4 + (b / (barCount - 1)) * grateW * 0.8;
      const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), ironMat);
      rivet.position.set(bx, hy, 0.44);
      group.add(rivet);
    }
  }

  // 4. Two Flanking Forged Torch Sconces
  const leftTorch = createWallTorchSconceMesh(ironMat, glowTex);
  leftTorch.position.set(-2.55, 4.4, 0.45);
  leftTorch.rotation.y = 0.35;
  group.add(leftTorch);

  const rightTorch = createWallTorchSconceMesh(ironMat, glowTex);
  rightTorch.position.set(2.55, 4.4, 0.45);
  rightTorch.rotation.y = -0.35;
  group.add(rightTorch);

  // 5. Optional localized firelight (disabled by default to keep WebGL light budget lean)
  let light: THREE.PointLight | undefined;
  if (createLight) {
    light = new THREE.PointLight(0xf59e0b, 1.8, 28);
    light.position.set(0, 4.8, 1.2);
    group.add(light);
  }

  // 6. Scattered bone & stone rubble at the base
  const boneMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.65, metalness: 0.08 });
  const baseSkull = createSkullMesh(boneMat);
  baseSkull.scale.set(0.7, 0.7, 0.7);
  baseSkull.position.set(0.9, 0.1, 0.55);
  baseSkull.rotation.set(0.2, -0.6, 0.4);
  group.add(baseSkull);

  return { group, light };
}

// ----------------------------------------------------
// Sunken Ossuary & Dark Fantasy Props (Skulls, Broken Wagon Wheels, Standing Braziers & Portcullis Gate)
// ----------------------------------------------------
function createSkullMesh(boneMat: THREE.Material): THREE.Group {
  const group = new THREE.Group();

  // Cranium
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.48, 10, 10), boneMat);
  cranium.scale.set(0.85, 1.0, 0.95);
  cranium.position.y = 0.5;
  cranium.castShadow = true;
  group.add(cranium);

  // Upper jaw / maxilla
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, 0.36), boneMat);
  jaw.position.set(0, 0.16, 0.12);
  group.add(jaw);

  // Hollow eye sockets & nasal cavity
  const socketMat = new THREE.MeshBasicMaterial({ color: 0x07090e });
  for (const sx of [-0.14, 0.14]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 6), socketMat);
    eye.position.set(sx, 0.44, 0.38);
    group.add(eye);
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 4), socketMat);
  nose.position.set(0, 0.32, 0.42);
  nose.rotation.x = -Math.PI / 2;
  group.add(nose);

  return group;
}

function createBrokenWagonWheelMesh(woodTex: THREE.Texture, ironMat: THREE.Material, stoneMat: THREE.Material): THREE.Group {
  const wheelGroup = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    roughness: 0.8,
    metalness: 0.1
  });

  // Broken circular wooden felloe rim with iron tyre band (arc of ~280 degrees with missing broken section)
  const rimGeo = new THREE.TorusGeometry(3.6, 0.24, 8, 28, Math.PI * 1.55);
  const woodenRim = new THREE.Mesh(rimGeo, woodMat);
  woodenRim.rotation.x = Math.PI / 2;
  woodenRim.castShadow = true;
  woodenRim.receiveShadow = true;
  wheelGroup.add(woodenRim);

  const ironTyreGeo = new THREE.TorusGeometry(3.68, 0.08, 6, 28, Math.PI * 1.55);
  const ironTyre = new THREE.Mesh(ironTyreGeo, ironMat);
  ironTyre.rotation.x = Math.PI / 2;
  wheelGroup.add(ironTyre);

  // Cast iron center nave / hub
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.45, 14), ironMat);
  hub.position.y = 0.22;
  hub.castShadow = true;
  hub.receiveShadow = true;
  wheelGroup.add(hub);

  const axleHole = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.48, 10), new THREE.MeshBasicMaterial({ color: 0x05070a }));
  axleHole.position.y = 0.23;
  wheelGroup.add(axleHole);

  // 8 Radial spokes with broken/splintered gaps
  for (let s = 0; s < 8; s++) {
    if (s === 6 || s === 7) continue; // broken section
    const ang = (s * Math.PI * 2) / 8;
    const isSplintered = s === 5;
    const spokeLen = isSplintered ? 2.0 : 3.4;
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, spokeLen, 6), woodMat);
    spoke.rotation.z = Math.PI / 2;
    spoke.rotation.y = ang;
    spoke.position.set(Math.cos(ang) * (spokeLen * 0.5), 0.15, -Math.sin(ang) * (spokeLen * 0.5));
    spoke.castShadow = true;
    wheelGroup.add(spoke);
  }

  // 3 Rough stone boulders resting on and around the wheel (matching reference screenshot)
  const boulderCoords = [
    { x: 1.2, z: 0.6, s: 1.1 },
    { x: -1.6, z: -1.4, s: 0.85 },
    { x: 2.8, z: -2.1, s: 1.3 }
  ];
  for (const b of boulderCoords) {
    const rockGeo = new THREE.DodecahedronGeometry(b.s, 1);
    const rock = new THREE.Mesh(rockGeo, stoneMat);
    rock.position.set(b.x, b.s * 0.65, b.z);
    rock.scale.set(1.1, 0.8, 1.2);
    rock.rotation.set(0.4, b.x, 0.2);
    rock.castShadow = true;
    rock.receiveShadow = true;
    wheelGroup.add(rock);
  }

  return wheelGroup;
}

function createStandingDungeonBrazierMesh(
  ironMat: THREE.Material,
  glowTex: THREE.Texture
): { group: THREE.Group; light: THREE.PointLight; flame: THREE.Mesh } {
  const brazierGroup = new THREE.Group();

  // 3 Curved forged iron tripod legs
  for (let l = 0; l < 3; l++) {
    const lang = (l * Math.PI * 2) / 3;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 3.2, 8), ironMat);
    leg.position.set(Math.cos(lang) * 1.35, 1.5, Math.sin(lang) * 1.35);
    leg.rotation.z = Math.cos(lang) * 0.35;
    leg.rotation.x = -Math.sin(lang) * 0.35;
    leg.castShadow = true;
    brazierGroup.add(leg);

    // Foot pad
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 0.2, 8), ironMat);
    foot.position.set(Math.cos(lang) * 2.0, 0.1, Math.sin(lang) * 2.0);
    brazierGroup.add(foot);
  }

  // Central forged support ring
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.14, 6, 18), ironMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 2.4;
  brazierGroup.add(ring);

  // Heavy forged iron brazier bowl
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 1.2, 1.2, 16), ironMat);
  bowl.position.y = 3.0;
  bowl.castShadow = true;
  brazierGroup.add(bowl);

  // Red-hot glowing coal bed
  const coals = new THREE.Mesh(
    new THREE.SphereGeometry(1.8, 10, 8),
    new THREE.MeshStandardMaterial({
      color: 0xff3700,
      emissive: 0xff2200,
      emissiveIntensity: 3.2,
      roughness: 0.25
    })
  );
  coals.position.y = 3.35;
  coals.scale.set(1.1, 0.45, 1.1);
  brazierGroup.add(coals);

  // Blazing flame core
  const flame = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.2, 0),
    new THREE.MeshBasicMaterial({ color: 0xffeedd })
  );
  flame.position.y = 4.3;
  flame.scale.set(0.85, 1.8, 0.85);
  brazierGroup.add(flame);

  // Fire bloom glow flare
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  glow.position.y = 4.4;
  glow.scale.set(7.0, 7.0, 1);
  brazierGroup.add(glow);

  const light = new THREE.PointLight(0xf59e0b, 3.0, 62);
  light.position.set(0, 4.4, 0);
  brazierGroup.add(light);

  brazierGroup.userData.flame = flame;
  return { group: brazierGroup, light, flame };
}

// ----------------------------------------------------
// Medieval Gibbet Hanging Cages for Prison Skeletons
// ----------------------------------------------------
function createHangingCageMesh(ironMat: THREE.Material, boneMat: THREE.Material, dropH = 34): { group: THREE.Group; chainLength: number } {
  const cageGroup = new THREE.Group();

  // Suspension chain from ceiling down
  const chainGeo = new THREE.CylinderGeometry(0.08, 0.08, dropH, 6);
  const chain = new THREE.Mesh(chainGeo, ironMat);
  chain.position.y = dropH * 0.5;
  cageGroup.add(chain);

  // Top hanger ring
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.08, 6, 12), ironMat);
  ring.position.y = 0.2;
  cageGroup.add(ring);

  // Cage top dome
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.6, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5), ironMat);
  dome.position.y = -0.2;
  cageGroup.add(dome);

  // Vertical iron bars
  const barCount = 10;
  for (let b = 0; b < barCount; b++) {
    const ang = (b / barCount) * Math.PI * 2;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.8, 6), ironMat);
    bar.position.set(Math.cos(ang) * 1.5, -2.1, Math.sin(ang) * 1.5);
    cageGroup.add(bar);
  }

  // 3 Horizontal reinforcement hoops
  for (const hy of [-0.6, -2.1, -3.9]) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.07, 6, 16), ironMat);
    hoop.rotation.x = Math.PI / 2;
    hoop.position.y = hy;
    cageGroup.add(hoop);
  }

  // Solid iron bottom tray
  const botPlate = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, 0.18, 12), ironMat);
  botPlate.position.y = -4.0;
  cageGroup.add(botPlate);

  // Skeletal remains inside
  const skull = createSkullMesh(boneMat);
  skull.scale.set(0.7, 0.7, 0.7);
  skull.position.set(0.2, -3.7, 0.1);
  skull.rotation.set(0.3, 0.5, 0.1);
  cageGroup.add(skull);

  const rib = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.05, 4, 8, Math.PI), boneMat);
  rib.rotation.x = Math.PI / 2;
  rib.position.set(-0.2, -3.8, -0.1);
  cageGroup.add(rib);

  return { group: cageGroup, chainLength: dropH };
}

// ----------------------------------------------------
// Carved Medieval Stone Sarcophagus with Knight Effigy in Full Plate
// ----------------------------------------------------
function createKnightSarcophagusMesh(
  stoneMat: THREE.Material,
  trimMat: THREE.Material,
  ironMat: THREE.Material
): THREE.Group {
  const sarcGroup = new THREE.Group();

  // 1. Heavy stepped plinth base
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.6, 7.2), trimMat);
  plinth.position.y = 0.3;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  sarcGroup.add(plinth);

  // 2. Main tomb chest with carved relief recesses
  const chest = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.6, 6.6), stoneMat);
  chest.position.y = 1.4;
  chest.receiveShadow = true;
  chest.castShadow = true;
  sarcGroup.add(chest);

  // Blind trefoil arcades along sides
  for (const s of [-1.62, 1.62]) {
    for (let a = -2; a <= 2; a++) {
      const arch = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.1, 0.8), trimMat);
      arch.position.set(s, 1.4, a * 1.15);
      sarcGroup.add(arch);
    }
  }

  // Dark interior crypt recess revealed when lid slides open
  const cavity = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 0.35, 5.6),
    new THREE.MeshBasicMaterial({ color: 0x050508 })
  );
  cavity.position.y = 2.08;
  sarcGroup.add(cavity);

  // Sliding lid group containing chamfered slab and carved knight effigy
  const lidGroup = new THREE.Group();

  // 3. Thick chamfered lid slab
  const lid = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.5, 6.8), trimMat);
  lid.position.y = 2.45;
  lid.receiveShadow = true;
  lid.castShadow = true;
  lidGroup.add(lid);

  // 4. Carved Knight Effigy in full medieval armor lying in repose
  const effigyGroup = new THREE.Group();
  effigyGroup.position.set(0, 2.7, 0);

  // Cushion pillow under helm
  const pillow = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.35, 1.2), trimMat);
  pillow.position.set(0, 0.15, -2.4);
  effigyGroup.add(pillow);

  // Great Helm / Bascinet head
  const helm = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.75, 0.95), trimMat);
  helm.position.set(0, 0.55, -2.35);
  effigyGroup.add(helm);

  // Visor slit
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 0.1), ironMat);
  visor.position.set(0, 0.62, -1.85);
  effigyGroup.add(visor);

  // Torso in knightly plate cuirass
  const torso = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.65, 2.2), trimMat);
  torso.position.set(0, 0.4, -0.8);
  effigyGroup.add(torso);

  // Arming sword resting across chest, hands clasped over crossguard
  const swordBlade = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 3.8), ironMat);
  swordBlade.position.set(0, 0.75, 0.6);
  effigyGroup.add(swordBlade);

  const crossguard = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 0.14), ironMat);
  crossguard.position.set(0, 0.78, -1.1);
  effigyGroup.add(crossguard);

  const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), ironMat);
  pommel.position.set(0, 0.78, -1.55);
  effigyGroup.add(pommel);

  // Gauntlets
  for (const gx of [-0.22, 0.22]) {
    const gauntlet = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.32), trimMat);
    gauntlet.position.set(gx, 0.85, -1.1);
    effigyGroup.add(gauntlet);
  }

  // Greaves and sabatons (armored legs and boots)
  for (const lx of [-0.35, 0.35]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 2.4, 8), trimMat);
    leg.rotation.x = Math.PI / 2;
    leg.position.set(lx, 0.35, 1.5);
    effigyGroup.add(leg);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.4, 0.6), trimMat);
    boot.position.set(lx, 0.45, 2.7);
    effigyGroup.add(boot);
  }

  lidGroup.add(effigyGroup);
  sarcGroup.add(lidGroup);
  sarcGroup.userData.lidGroup = lidGroup;
  return sarcGroup;
}

// ----------------------------------------------------
// Standing Wrought-Iron Floor Candelabra with Tallow Candles & Wax Drips
// ----------------------------------------------------
function createFloorCandelabraMesh(
  ironMat: THREE.Material,
  glowTex: THREE.Texture,
  createLight = false
): { group: THREE.Group; flames: THREE.Mesh[]; lights: THREE.PointLight[] } {
  const candGroup = new THREE.Group();
  const flames: THREE.Mesh[] = [];
  const lights: THREE.PointLight[] = [];

  const waxMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7, // Warm beeswax
    roughness: 0.35,
    metalness: 0.05
  });

  // 1. Ornate wrought-iron tripod base with claw feet
  for (let l = 0; l < 3; l++) {
    const lang = (l * Math.PI * 2) / 3;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.8, 6), ironMat);
    leg.position.set(Math.cos(lang) * 0.7, 0.8, Math.sin(lang) * 0.7);
    leg.rotation.z = Math.cos(lang) * 0.45;
    leg.rotation.x = -Math.sin(lang) * 0.45;
    candGroup.add(leg);

    const claw = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.15, 0.3), ironMat);
    claw.position.set(Math.cos(lang) * 1.25, 0.08, Math.sin(lang) * 1.25);
    candGroup.add(claw);
  }

  // 2. Twisted forged central shaft rising to y=4.5
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 4.2, 8), ironMat);
  shaft.position.y = 2.1;
  shaft.castShadow = true;
  candGroup.add(shaft);

  // Decorative knop nodes along shaft
  for (const ky of [1.6, 2.8, 4.0]) {
    const knop = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), ironMat);
    knop.position.y = ky;
    candGroup.add(knop);
  }

  // 3. Three branched arms with drip pans and tallow candles
  const candleConfigs = [
    { x: 0, y: 4.3, z: 0, h: 1.4 },
    { x: -0.9, y: 4.1, z: 0, h: 1.1 },
    { x: 0.9, y: 4.1, z: 0, h: 1.2 }
  ];

  candleConfigs.forEach((c, idx) => {
    // Curved iron arm
    if (c.x !== 0) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.1, 6), ironMat);
      arm.rotation.z = c.x > 0 ? -Math.PI / 4 : Math.PI / 4;
      arm.position.set(c.x * 0.5, 4.05, 0);
      candGroup.add(arm);
    }

    // Wide iron drip pan (wax saucer)
    const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.2, 0.14, 10), ironMat);
    pan.position.set(c.x, c.y, c.z);
    candGroup.add(pan);

    // Beeswax Candle
    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, c.h, 10), waxMat);
    candle.position.set(c.x, c.y + c.h * 0.5 + 0.07, c.z);
    candle.castShadow = true;
    candGroup.add(candle);

    // Dripping wax runs down the side
    const drip = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.03, 0.45, 6), waxMat);
    drip.position.set(c.x + 0.12, c.y + c.h * 0.3, c.z);
    candGroup.add(drip);

    // Living Flame Core
    const flame = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.22, 0),
      new THREE.MeshBasicMaterial({ color: 0xffedd5 })
    );
    const flameY = c.y + c.h + 0.22;
    flame.position.set(c.x, flameY, c.z);
    flame.scale.set(0.7, 1.4, 0.7);
    candGroup.add(flame);
    flames.push(flame);

    // Warm Flame Glow Flare
    const flare = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    flare.position.set(c.x, flameY, c.z);
    flare.scale.set(2.8, 2.8, 1);
    candGroup.add(flare);

    if (createLight && idx === 0) {
      const cLight = new THREE.PointLight(0xf59e0b, 1.8, 22);
      cLight.position.set(c.x, flameY, c.z);
      candGroup.add(cLight);
      lights.push(cLight);
    }
  });

  return { group: candGroup, flames, lights };
}

// ----------------------------------------------------
// Gothic Clustered Pier Columns with Spreading Arch Ribs (Pillars)
// ----------------------------------------------------
function createGothicClusteredPillarMesh(
  stoneMat: THREE.Material,
  trimMat: THREE.Material,
  pillarH = 130
): THREE.Group {
  const colGroup = new THREE.Group();

  // 1. Massive octagonal plinth base
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 5.2, 3.2, 8), trimMat);
  plinth.position.y = 1.6;
  plinth.receiveShadow = true;
  colGroup.add(plinth);

  // 2. Central pillar core
  const core = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.4, pillarH - 6, 12), stoneMat);
  core.position.y = (pillarH - 6) * 0.5 + 3.2;
  core.receiveShadow = true;
  core.castShadow = true;
  colGroup.add(core);

  // 3. Four engaged colonnettes / shafts clustered around the core
  for (let s = 0; s < 4; s++) {
    const sang = (s * Math.PI * 2) / 4;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, pillarH - 6, 8), trimMat);
    shaft.position.set(Math.cos(sang) * 3.2, (pillarH - 6) * 0.5 + 3.2, Math.sin(sang) * 3.2);
    shaft.receiveShadow = true;
    shaft.castShadow = true;
    colGroup.add(shaft);
  }

  // 4. Carved foliated capital near ceiling springline (adapts cleanly to stage ceiling height)
  const springY = Math.max(15, pillarH - 6.5);
  const capital = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 3.8, 3.4, 8), trimMat);
  capital.position.y = springY;
  colGroup.add(capital);

  // 5. Spreading vault ribs reaching outward and upward into the ceiling
  for (let r = 0; r < 4; r++) {
    const rang = (r * Math.PI * 2) / 4;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(20, 2.0, 1.8), trimMat);
    rib.position.set(Math.cos(rang) * 9.0, Math.min(pillarH - 1.2, springY + 4.5), Math.sin(rang) * 9.0);
    rib.rotation.y = rang;
    rib.rotation.z = -0.35;
    colGroup.add(rib);
  }

  return colGroup;
}

// ----------------------------------------------------
// Medieval Alchemical Pedestal with Transparent Colored Lab Flask (HP / Mana / Shield)
// ----------------------------------------------------
export type PotionPickupKind = 'health' | 'mana' | 'shield';

function createAlchemicalPotionPedestalMesh(
  kind: PotionPickupKind,
  stoneMat: THREE.Material,
  trimMat: THREE.Material,
  glowTex: THREE.Texture
): { group: THREE.Group; flaskGroup: THREE.Group; liquidMat: THREE.MeshPhysicalMaterial; glowSprite: THREE.Sprite } {
  const pedGroup = new THREE.Group();

  const palette: Record<PotionPickupKind, { color: number; emissive: number; glassTint: number }> = {
    health: { color: 0xef4444, emissive: 0xb91c1c, glassTint: 0xffe4e6 },
    mana: { color: 0x38bdf8, emissive: 0x0284c7, glassTint: 0xe0f2fe },
    shield: { color: 0x22c55e, emissive: 0x15803d, glassTint: 0xdcfce7 }
  };
  const pal = palette[kind];

  // 1. Octagonal chiseled stone stand (stays grounded)
  const pedBase = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 2.35, 0.75, 8), trimMat);
  pedBase.position.y = 0.375;
  pedBase.receiveShadow = true;
  pedBase.castShadow = true;
  pedGroup.add(pedBase);

  const pedShaft = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.45, 0.85, 8), stoneMat);
  pedShaft.position.y = 1.15;
  pedShaft.receiveShadow = true;
  pedShaft.castShadow = true;
  pedGroup.add(pedShaft);

  const pedCap = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.25, 0.35, 8), trimMat);
  pedCap.position.y = 1.72;
  pedCap.receiveShadow = true;
  pedGroup.add(pedCap);

  // Subtle colored rune inlay ring on top of stone stand
  const runeRing = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.32, 24),
    new THREE.MeshBasicMaterial({
      color: pal.color,
      transparent: true,
      opacity: 0.7,
      side: THREE.DoubleSide
    })
  );
  runeRing.rotation.x = -Math.PI / 2;
  runeRing.position.y = 1.91;
  pedGroup.add(runeRing);

  // 2. Floating Transparent Alchemical Laboratory Flask (dynamic upright group)
  const flaskGroup = new THREE.Group();
  flaskGroup.position.y = 2.55;

  // Inner luminous colored liquid (round-bottom chemical flask fill)
  const liquidPoints: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.08),
    new THREE.Vector2(0.46, 0.10),
    new THREE.Vector2(0.76, 0.32),
    new THREE.Vector2(0.82, 0.65),
    new THREE.Vector2(0.68, 0.96),
    new THREE.Vector2(0.32, 1.12),
    new THREE.Vector2(0.0, 1.12)
  ];
  const liquidGeo = new THREE.LatheGeometry(liquidPoints, 24);
  const liquidMat = new THREE.MeshPhysicalMaterial({
    color: pal.color,
    emissive: pal.emissive,
    emissiveIntensity: 1.45,
    roughness: 0.14,
    metalness: 0.04,
    clearcoat: 0.8,
    transparent: true,
    opacity: 0.9
  });
  const liquidMesh = new THREE.Mesh(liquidGeo, liquidMat);
  flaskGroup.add(liquidMesh);

  // Micro bubbles suspended inside the colored liquid
  const bubbleMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.85
  });
  const bubbleGeo = new THREE.SphereGeometry(0.085, 10, 10);
  const bubbleOffsets: [number, number, number, number][] = [
    [-0.24, 0.48, 0.18, 1.0],
    [0.26, 0.72, -0.14, 0.75],
    [0.05, 0.34, -0.25, 0.65]
  ];
  for (const [bx, by, bz, sc] of bubbleOffsets) {
    const b = new THREE.Mesh(bubbleGeo, bubbleMat);
    b.position.set(bx, by, bz);
    b.scale.setScalar(sc);
    flaskGroup.add(b);
  }

  // Transparent outer glass laboratory bottle silhouette (belly + shoulder + neck + flared rim)
  const glassPoints: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.54, 0.03),
    new THREE.Vector2(0.88, 0.28),
    new THREE.Vector2(0.96, 0.65),
    new THREE.Vector2(0.80, 1.04),
    new THREE.Vector2(0.34, 1.32),
    new THREE.Vector2(0.28, 1.62),
    new THREE.Vector2(0.28, 1.98),
    new THREE.Vector2(0.40, 2.08),
    new THREE.Vector2(0.38, 2.13),
    new THREE.Vector2(0.24, 2.02)
  ];
  const glassGeo = new THREE.LatheGeometry(glassPoints, 28);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: pal.glassTint,
    emissive: pal.color,
    emissiveIntensity: 0.18,
    roughness: 0.05,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 1.0,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const glassMesh = new THREE.Mesh(glassGeo, glassMat);
  glassMesh.renderOrder = 3;
  flaskGroup.add(glassMesh);

  // Brass alchemical collar around bottle neck
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.3,
    metalness: 0.85
  });
  const neckCollar = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.055, 8, 20), brassMat);
  neckCollar.rotation.x = Math.PI / 2;
  neckCollar.position.y = 1.66;
  flaskGroup.add(neckCollar);

  // Cork stopper
  const corkMat = new THREE.MeshStandardMaterial({
    color: 0x92400e,
    roughness: 0.92,
    metalness: 0.02
  });
  const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.21, 0.34, 14), corkMat);
  cork.position.y = 2.18;
  flaskGroup.add(cork);

  // Soft radiant aura halo behind the potion bottle
  const glowSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: pal.color,
      transparent: true,
      opacity: 0.68,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  glowSprite.position.y = 0.85;
  glowSprite.scale.set(4.6, 4.6, 1);
  flaskGroup.add(glowSprite);

  pedGroup.add(flaskGroup);

  return { group: pedGroup, flaskGroup, liquidMat, glowSprite };
}

function createPortcullisGateMesh(
  brickMat: THREE.Material,
  stoneTrimMat: THREE.Material,
  ironMat: THREE.Material
): { group: THREE.Group; grate: THREE.Group } {
  const gateGroup = new THREE.Group();

  // Grand Gothic arched portal entrance
  const portalW = 18;
  const portalH = 26;

  // Left & Right massive chiseled stone portal pillars
  for (const px of [-portalW * 0.5, portalW * 0.5]) {
    const pillarBase = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.8, 3.6), stoneTrimMat);
    pillarBase.position.set(px, 1.4, 0);
    gateGroup.add(pillarBase);

    const pillarShaft = new THREE.Mesh(new THREE.BoxGeometry(2.8, portalH - 5, 2.8), brickMat);
    pillarShaft.position.set(px, (portalH - 5) * 0.5 + 2.8, 0);
    gateGroup.add(pillarShaft);

    const pillarCap = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.8, 3.6), stoneTrimMat);
    pillarCap.position.set(px, portalH - 1.2, 0);
    gateGroup.add(pillarCap);
  }

  // Gothic pointed arch transom header
  const archBeam = new THREE.Mesh(new THREE.BoxGeometry(portalW + 4, 3.0, 3.2), stoneTrimMat);
  archBeam.position.set(0, portalH + 0.5, 0);
  gateGroup.add(archBeam);

  const archCrown = new THREE.Mesh(new THREE.CylinderGeometry(portalW * 0.52, portalW * 0.52, 2.8, 24, 1, false, 0, Math.PI), stoneTrimMat);
  archCrown.rotation.z = Math.PI / 2;
  archCrown.position.set(0, portalH + 2.0, 0);
  gateGroup.add(archCrown);

  // Illuminated recessed stone stairway corridor behind the portcullis gate (pure stone exit passage)
  const tunnelDepth = 14;
  const tunnelFloor = new THREE.Mesh(
    new THREE.BoxGeometry(portalW - 2.6, 0.4, tunnelDepth),
    stoneTrimMat
  );
  tunnelFloor.position.set(0, 0.04, -tunnelDepth * 0.5);
  tunnelFloor.receiveShadow = true;
  gateGroup.add(tunnelFloor);

  // Ascending stone exit steps inside the passage
  for (let s = 0; s < 5; s++) {
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(portalW - 4.0, 0.42, 1.8),
      stoneTrimMat
    );
    step.position.set(0, 0.28 + s * 0.36, -5.2 - s * 1.65);
    step.receiveShadow = true;
    gateGroup.add(step);
  }

  const runnerMat = new THREE.MeshStandardMaterial({
    color: 0x451a03,
    roughness: 0.9,
    metalness: 0.05
  });
  const tunnelRunner = new THREE.Mesh(
    new THREE.BoxGeometry(6.6, 0.08, 5.5),
    runnerMat
  );
  tunnelRunner.position.set(0, 0.25, -2.5);
  tunnelRunner.receiveShadow = true;
  gateGroup.add(tunnelRunner);

  for (const sx of [-7.8, 7.8]) {
    const sideWall = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, portalH, tunnelDepth),
      brickMat
    );
    sideWall.position.set(sx, portalH * 0.5, -tunnelDepth * 0.5);
    sideWall.receiveShadow = true;
    gateGroup.add(sideWall);

    const sconceCrystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.45, 0),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
    );
    sconceCrystal.position.set(sx > 0 ? sx - 0.9 : sx + 0.9, 8.2, -5.8);
    gateGroup.add(sconceCrystal);
  }

  const tunnelCeiling = new THREE.Mesh(
    new THREE.BoxGeometry(portalW - 1.2, 2.0, tunnelDepth),
    stoneTrimMat
  );
  tunnelCeiling.position.set(0, portalH + 0.4, -tunnelDepth * 0.5);
  gateGroup.add(tunnelCeiling);

  const backArchWall = new THREE.Mesh(
    new THREE.BoxGeometry(portalW - 2.0, portalH + 1, 1.4),
    brickMat
  );
  backArchWall.position.set(0, portalH * 0.5, -tunnelDepth + 0.4);
  backArchWall.receiveShadow = true;
  gateGroup.add(backArchWall);

  // Heavy oak double exit doors at top of stairs
  const oakDoor = new THREE.Mesh(
    new THREE.BoxGeometry(9.2, 13.5, 0.6),
    new THREE.MeshStandardMaterial({ color: 0x3b2313, roughness: 0.85, metalness: 0.1 })
  );
  oakDoor.position.set(0, 8.5, -tunnelDepth + 1.3);
  gateGroup.add(oakDoor);

  const corridorWarmLight = new THREE.PointLight(0xffb347, 3.2, 26);
  corridorWarmLight.position.set(0, 7.6, -5.5);
  gateGroup.add(corridorWarmLight);

  // Movable heavy wrought-iron portcullis lattice gate
  const portcullisGrate = new THREE.Group();
  const portcullisW = portalW - 3.2;
  const portcullisH = portalH - 1.0;
  const vertBars = 10;
  const barSpacing = portcullisW / vertBars;

  for (let b = 0; b <= vertBars; b++) {
    const bx = -portcullisW * 0.5 + b * barSpacing;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, portcullisH, 8), ironMat);
    bar.position.set(bx, portcullisH * 0.5 + 1.2, 0);
    portcullisGrate.add(bar);

    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.1, 6), ironMat);
    spike.rotation.x = Math.PI;
    spike.position.set(bx, 0.6, 0);
    portcullisGrate.add(spike);
  }

  // 6 Horizontal forged crossbars with forged studs
  const horizBars = 6;
  for (let h = 0; h < horizBars; h++) {
    const hy = 2.8 + (h * (portcullisH - 4)) / (horizBars - 1);
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(portcullisW, 0.32, 0.22), ironMat);
    hBar.position.set(0, hy, 0);
    portcullisGrate.add(hBar);

    for (let b = 0; b <= vertBars; b++) {
      const bx = -portcullisW * 0.5 + b * barSpacing;
      const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), ironMat);
      rivet.position.set(bx, hy, 0.12);
      portcullisGrate.add(rivet);
    }
  }

  gateGroup.add(portcullisGrate);

  return { group: gateGroup, grate: portcullisGrate };
}

// ----------------------------------------------------
// Authentic Medieval Castle Props: Knight Shields with Crossed Swords, Banners, Weapon Racks & Arrow Barrels
// ----------------------------------------------------
function createKnightShieldMesh(ironMat: THREE.Material): THREE.Group {
  const group = new THREE.Group();

  // Twin crossed steel broadswords behind the shield
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.9,
    roughness: 0.25
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.85,
    roughness: 0.3
  });

  for (const ang of [-Math.PI / 4, Math.PI / 4]) {
    const sword = new THREE.Group();

    // Steel double-edged blade
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 5.2, 0.06), steelMat);
    blade.position.y = 0.8;
    sword.add(blade);

    // Crossguard
    const guard = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.15, 0.14), goldMat);
    guard.position.y = -1.75;
    sword.add(guard);

    // Leather-wrapped grip
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.9, 8), ironMat);
    grip.position.y = -2.25;
    sword.add(grip);

    // Gilded pommel
    const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), goldMat);
    pommel.position.y = -2.75;
    sword.add(pommel);

    sword.rotation.z = ang;
    sword.position.z = -0.15;
    group.add(sword);
  }

  // Knightly heater shield body
  const shieldBody = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 3.2, 0.18),
    new THREE.MeshStandardMaterial({
      color: 0x7f1d1d, // Royal crimson heraldic enamel
      roughness: 0.45,
      metalness: 0.25
    })
  );
  shieldBody.castShadow = true;
  group.add(shieldBody);

  // Forged steel protective rim
  const rim = new THREE.Mesh(new THREE.BoxGeometry(2.55, 3.35, 0.06), steelMat);
  rim.position.z = -0.06;
  group.add(rim);

  // Gilded heraldic cross / chevron
  const hBar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.42, 0.08), goldMat);
  hBar.position.z = 0.12;
  group.add(hBar);

  const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 3.0, 0.08), goldMat);
  vBar.position.z = 0.12;
  group.add(vBar);

  // Central embossed iron boss
  const boss = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), goldMat);
  boss.scale.set(1, 1, 0.4);
  boss.position.z = 0.18;
  group.add(boss);

  return group;
}

function createCastleBannerMesh(): THREE.Group {
  const bannerGroup = new THREE.Group();

  const ironMat = new THREE.MeshStandardMaterial({ color: 0x2d3748, metalness: 0.85, roughness: 0.4 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.8, roughness: 0.3 });
  const clothMat = new THREE.MeshStandardMaterial({ color: 0x881337, roughness: 0.85, metalness: 0.05 }); // Deep regal burgundy cloth

  // Forged iron wall mounting bracket rod
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.8, 8), ironMat);
  rod.rotation.z = Math.PI / 2;
  bannerGroup.add(rod);

  // Gilded spearhead finials on rod ends
  for (const sx of [-1.9, 1.9]) {
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.5, 6), goldMat);
    finial.rotation.z = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
    finial.position.x = sx;
    bannerGroup.add(finial);
  }

  // Hanging woven heraldic banner cloth with swallowtail cuts
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(3.2, 6.5, 0.05), clothMat);
  cloth.position.set(0, -3.2, 0.05);
  bannerGroup.add(cloth);

  // Gold embroidered border trim
  const topGold = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.35, 0.07), goldMat);
  topGold.position.set(0, -0.2, 0.06);
  bannerGroup.add(topGold);

  const botGold = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.35, 0.07), goldMat);
  botGold.position.set(0, -6.3, 0.06);
  bannerGroup.add(botGold);

  // Embroidered gold heraldic lion / crest in center
  const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.7, 0), goldMat);
  crest.position.set(0, -3.0, 0.08);
  crest.scale.set(1.1, 1.4, 0.2);
  bannerGroup.add(crest);

  return bannerGroup;
}

function createHalberdWeaponRackMesh(woodTex: THREE.Texture, ironMat: THREE.Material): THREE.Group {
  const rackGroup = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.82, metalness: 0.1 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xa1a1aa, metalness: 0.85, roughness: 0.25 });

  // Wooden A-frame weapon stand
  const baseL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 2.8), woodMat);
  baseL.position.set(-1.8, 0.15, 0);
  rackGroup.add(baseL);

  const baseR = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 2.8), woodMat);
  baseR.position.set(1.8, 0.15, 0);
  rackGroup.add(baseR);

  const postL = new THREE.Mesh(new THREE.BoxGeometry(0.25, 4.5, 0.25), woodMat);
  postL.position.set(-1.8, 2.3, 0);
  rackGroup.add(postL);

  const postR = new THREE.Mesh(new THREE.BoxGeometry(0.25, 4.5, 0.25), woodMat);
  postR.position.set(1.8, 2.3, 0);
  rackGroup.add(postR);

  const beamTop = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.28, 0.28), woodMat);
  beamTop.position.set(0, 4.2, 0);
  rackGroup.add(beamTop);

  const beamBot = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.28, 0.28), woodMat);
  beamBot.position.set(0, 0.8, 0);
  rackGroup.add(beamBot);

  // 4 Steel Halberds resting upright in the rack
  for (let h = 0; h < 4; h++) {
    const hx = -1.2 + h * 0.8;
    const halberd = new THREE.Group();

    // Long ash wood shaft
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 6.2, 8), woodMat);
    shaft.position.y = 3.1;
    halberd.add(shaft);

    // Steel halberd axe head + spike
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1.1, 4), steelMat);
    spike.position.y = 6.4;
    halberd.add(spike);

    const axeBlade = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.8, 0.05), steelMat);
    axeBlade.position.set(0.42, 5.8, 0);
    halberd.add(axeBlade);

    const backHook = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.6, 4), steelMat);
    backHook.rotation.z = Math.PI / 2;
    backHook.position.set(-0.35, 5.8, 0);
    halberd.add(backHook);

    halberd.position.set(hx, 0, (h % 2 === 0 ? 0.08 : -0.08));
    rackGroup.add(halberd);
  }

  return rackGroup;
}

function createArrowBarrelMesh(woodTex: THREE.Texture, ironMat: THREE.Material): THREE.Group {
  const barrel = createBarrelMesh(woodTex, ironMat);

  // Bundle of fletched wooden arrows inside
  const arrowShaftMat = new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.7 });
  const fletchMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 });
  const tipMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.9, roughness: 0.3 });

  for (let a = 0; a < 14; a++) {
    const ang = a * 0.45;
    const rad = 0.2 + (a % 4) * 0.18;
    const ax = Math.cos(ang) * rad;
    const az = Math.sin(ang) * rad;
    const tilt = (a % 3 - 1) * 0.12;

    const arrow = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.6, 6), arrowShaftMat);
    shaft.position.y = 1.3;
    arrow.add(shaft);

    // Triangular goose feathers fletching
    for (let f = 0; f < 3; f++) {
      const fang = (f * Math.PI * 2) / 3;
      const feather = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.45, 0.12), fletchMat);
      feather.position.set(Math.cos(fang) * 0.05, 2.3, Math.sin(fang) * 0.05);
      arrow.add(feather);
    }

    arrow.position.set(ax, 1.4, az);
    arrow.rotation.z = tilt;
    barrel.add(arrow);
  }

  return barrel;
}

// ----------------------------------------------------
// Monumental Gothic Quadripartite Ribbed Cross-Vault Ceiling (130m Height)
// ----------------------------------------------------
function createGothicVaultCeilingMesh(
  halfW: number,
  ceilingH: number,
  brickMat: THREE.Material,
  trimMat: THREE.Material,
  ironMat: THREE.Material
): THREE.Group {
  const vaultGroup = new THREE.Group();
  vaultGroup.position.set(0, ceilingH, 0);

  const span = halfW * 2; // 156 units wide & long

  // 1. Massive Stone Ceiling Foundation Slab (Impervious DoubleSide, no void leakage)
  const ceilingSlab = new THREE.Mesh(
    new THREE.BoxGeometry(span + 6, 4.0, span + 6),
    brickMat
  );
  ceilingSlab.position.set(0, 2.0, 0);
  ceilingSlab.receiveShadow = true;
  vaultGroup.add(ceilingSlab);

  // 2. Four Gothic Quadripartite Cross-Vault Bays (NW, NE, SW, SE)
  const bayOffsets = [
    { x: -halfW * 0.5, z: -halfW * 0.5 },
    { x: halfW * 0.5, z: -halfW * 0.5 },
    { x: -halfW * 0.5, z: halfW * 0.5 },
    { x: halfW * 0.5, z: halfW * 0.5 }
  ];

  const baySpan = halfW;
  const diagLen = Math.hypot(baySpan, baySpan);

  for (const bay of bayOffsets) {
    const bayGroup = new THREE.Group();
    bayGroup.position.set(bay.x, 0, bay.z);

    // Diagonal Rib 1 (NW to SE in bay)
    const rib1 = new THREE.Mesh(
      new THREE.BoxGeometry(diagLen, 3.6, 2.2),
      trimMat
    );
    rib1.position.y = -1.8;
    rib1.rotation.y = Math.PI / 4;
    bayGroup.add(rib1);

    // Diagonal Rib 2 (NE to SW in bay)
    const rib2 = new THREE.Mesh(
      new THREE.BoxGeometry(diagLen, 3.6, 2.2),
      trimMat
    );
    rib2.position.y = -1.8;
    rib2.rotation.y = -Math.PI / 4;
    bayGroup.add(rib2);

    // Carved Gothic Keystone Boss in center of bay
    const bayBoss = new THREE.Mesh(
      new THREE.CylinderGeometry(2.8, 3.6, 2.4, 12),
      trimMat
    );
    bayBoss.position.y = -2.2;
    bayGroup.add(bayBoss);

    const bayPendant = new THREE.Mesh(
      new THREE.ConeGeometry(2.0, 3.5, 8),
      trimMat
    );
    bayPendant.rotation.x = Math.PI;
    bayPendant.position.y = -4.8;
    bayGroup.add(bayPendant);

    // Stone Vault Web Arch Tracery
    const webArch = new THREE.Mesh(
      new THREE.TorusGeometry(baySpan * 0.42, 1.4, 8, 16, Math.PI),
      trimMat
    );
    webArch.position.set(0, -baySpan * 0.42, 0);
    webArch.rotation.x = Math.PI;
    bayGroup.add(webArch);

    vaultGroup.add(bayGroup);
  }

  // 3. Central Transverse Pointed Arches across the great hall axes (X=0 and Z=0)
  const transArchZ = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 5.8, span),
    trimMat
  );
  transArchZ.position.set(0, -2.9, 0);
  vaultGroup.add(transArchZ);

  const transArchX = new THREE.Mesh(
    new THREE.BoxGeometry(span, 5.8, 4.2),
    trimMat
  );
  transArchX.position.set(0, -2.9, 0);
  vaultGroup.add(transArchX);

  // 4. Grand Central Gothic Keystone Boss with Chandelier Anchor
  const centerBoss = new THREE.Mesh(
    new THREE.CylinderGeometry(5.2, 7.2, 4.2, 16),
    trimMat
  );
  centerBoss.position.set(0, -3.2, 0);
  vaultGroup.add(centerBoss);

  const pendantFinial = new THREE.Mesh(
    new THREE.ConeGeometry(3.6, 6.0, 12),
    trimMat
  );
  pendantFinial.rotation.x = Math.PI;
  pendantFinial.position.set(0, -7.5, 0);
  vaultGroup.add(pendantFinial);

  // Massive Gilded Forged Iron Anchor Eye Bolt
  const eyeBolt = new THREE.Mesh(
    new THREE.TorusGeometry(2.4, 0.55, 10, 24),
    ironMat
  );
  eyeBolt.position.set(0, -11.5, 0);
  eyeBolt.rotation.y = Math.PI / 4;
  vaultGroup.add(eyeBolt);

  // 5. Perimeter Wall Vault Rib Cornices along all 4 edges
  for (const edge of [-halfW, halfW]) {
    const rimX = new THREE.Mesh(new THREE.BoxGeometry(span, 4.2, 3.6), trimMat);
    rimX.position.set(0, -2.1, edge);
    vaultGroup.add(rimX);

    const rimZ = new THREE.Mesh(new THREE.BoxGeometry(3.6, 4.2, span), trimMat);
    rimZ.position.set(edge, -2.1, 0);
    vaultGroup.add(rimZ);
  }

  return vaultGroup;
}

// ----------------------------------------------------
// 3D Mountain Peak Castle Citadel Vista (Matching Reference Photo image_6471d466.png)
// ----------------------------------------------------
function createMountainCastleVistaGroup(
  stoneTex: THREE.Texture,
  stoneBumpTex: THREE.Texture,
  woodTex: THREE.Texture
): { group: THREE.Group; flags: THREE.Mesh[] } {
  const vistaGroup = new THREE.Group();
  const flags: THREE.Mesh[] = [];

  // Authentic Castle Materials matching reference photo image_6471d466.png
  const castleStoneMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    bumpMap: stoneBumpTex,
    bumpScale: 0.45,
    roughness: 0.85,
    metalness: 0.08
  });
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.92,
    metalness: 0.05
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x544e45,
    roughness: 0.78,
    metalness: 0.08
  });
  const woodDoorMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    roughness: 0.85,
    metalness: 0.1
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.5,
    metalness: 0.85
  });
  const pineTrunkMat = new THREE.MeshStandardMaterial({
    color: 0x3e2723,
    roughness: 0.9
  });
  const pineNeedleMat = new THREE.MeshStandardMaterial({
    color: 0x14523d,
    roughness: 0.75
  });
  const flagMat = new THREE.MeshStandardMaterial({
    color: 0x881337, // Regal burgundy silk banner
    side: THREE.DoubleSide,
    roughness: 0.6
  });

  // 1. High Mountain Summit & Craggy Bedrock Foundation (y: -14 to 0)
  const mountainCrag = new THREE.Mesh(
    new THREE.CylinderGeometry(28, 48, 22, 16),
    rockMat
  );
  mountainCrag.position.y = -11;
  mountainCrag.receiveShadow = true;
  vistaGroup.add(mountainCrag);

  // Rocky boulders clustered at castle base (matching image_6471d466.png)
  const boulderSeeds = [
    { x: -16, z: -16, s: 3.8 }, { x: 16, z: -16, s: 3.6 },
    { x: -16, z: 16, s: 3.9 }, { x: 16, z: 16, s: 3.7 },
    { x: 0, z: -15, s: 3.2 }, { x: 0, z: 15, s: 3.5 },
    { x: -15, z: 0, s: 3.4 }, { x: 15, z: 0, s: 3.3 },
    { x: -22, z: -12, s: 4.5 }, { x: 22, z: 12, s: 4.2 }
  ];
  for (const b of boulderSeeds) {
    const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(b.s, 1), rockMat);
    boulder.position.set(b.x, -0.5, b.z);
    boulder.scale.set(1.2, 0.75, 1.1);
    boulder.rotation.set(b.s * 0.4, b.x * 0.2, b.z * 0.3);
    boulder.receiveShadow = true;
    boulder.castShadow = true;
    vistaGroup.add(boulder);
  }

  // 2. Four Mighty Round Castle Corner Towers (with pointed merlons & machicolations)
  const towerPositions = [
    [-13, 0, -13],
    [13, 0, -13],
    [-13, 0, 13],
    [13, 0, 13]
  ];

  for (let t = 0; t < towerPositions.length; t++) {
    const [tx, ty, tz] = towerPositions[t];
    const tower = new THREE.Group();
    tower.position.set(tx, ty, tz);

    // Main tower cylinder (height 19m)
    const towerCyl = new THREE.Mesh(
      new THREE.CylinderGeometry(3.8, 4.2, 19, 14),
      castleStoneMat
    );
    towerCyl.position.y = 9.5;
    towerCyl.castShadow = true;
    towerCyl.receiveShadow = true;
    tower.add(towerCyl);

    // Overhanging machicolation corbel collar
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(5.0, 3.8, 1.6, 14),
      trimMat
    );
    collar.position.y = 19.5;
    collar.castShadow = true;
    tower.add(collar);

    // Parapet crenellations / pointed merlons (matching reference image)
    const merlonCount = 8;
    for (let m = 0; m < merlonCount; m++) {
      const ang = (m / merlonCount) * Math.PI * 2;
      const merlon = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 1.8, 0.6),
        castleStoneMat
      );
      merlon.position.set(Math.cos(ang) * 4.6, 20.9, Math.sin(ang) * 4.6);
      merlon.rotation.y = -ang + Math.PI / 2;
      merlon.castShadow = true;
      tower.add(merlon);

      // Pointed pyramid / gable cap on each merlon
      const cap = new THREE.Mesh(
        new THREE.ConeGeometry(0.85, 0.75, 4),
        trimMat
      );
      cap.position.set(Math.cos(ang) * 4.6, 22.0, Math.sin(ang) * 4.6);
      cap.rotation.y = -ang + Math.PI / 4;
      tower.add(cap);
    }

    // High Flagpole & Fluttering Heraldic Banner
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 7.5, 6),
      woodDoorMat
    );
    pole.position.set(0, 23.5, 0);
    pole.castShadow = true;
    tower.add(pole);

    const finial = new THREE.Mesh(
      new THREE.SphereGeometry(0.25, 8, 8),
      ironMat
    );
    finial.position.set(0, 27.25, 0);
    tower.add(finial);

    // Animated flag mesh
    const flagGeo = new THREE.PlaneGeometry(3.6, 1.9, 8, 3);
    const flag = new THREE.Mesh(flagGeo, flagMat);
    flag.position.set(1.8, 25.8, 0);
    flag.castShadow = true;
    tower.add(flag);
    flags.push(flag);

    vistaGroup.add(tower);
  }

  // 3. Castle Curtain Walls Connecting Towers
  const wallConfigs = [
    { x: 0, z: -13, rotY: 0, len: 18 },
    { x: 0, z: 13, rotY: Math.PI, len: 18, isFront: true },
    { x: 13, z: 0, rotY: Math.PI / 2, len: 18 },
    { x: -13, z: 0, rotY: -Math.PI / 2, len: 18 }
  ];

  for (const wc of wallConfigs) {
    const wallGroup = new THREE.Group();
    wallGroup.position.set(wc.x, 0, wc.z);
    wallGroup.rotation.y = wc.rotY;

    if (wc.isFront) {
      // Front curtain wall with Gatehouse portal
      const leftW = new THREE.Mesh(new THREE.BoxGeometry(6.5, 13, 2.8), castleStoneMat);
      leftW.position.set(-6.2, 6.5, 0);
      leftW.castShadow = true;
      leftW.receiveShadow = true;
      wallGroup.add(leftW);

      const rightW = new THREE.Mesh(new THREE.BoxGeometry(6.5, 13, 2.8), castleStoneMat);
      rightW.position.set(6.2, 6.5, 0);
      rightW.castShadow = true;
      rightW.receiveShadow = true;
      wallGroup.add(rightW);

      const gateArchLintel = new THREE.Mesh(new THREE.BoxGeometry(6.0, 4.5, 2.8), castleStoneMat);
      gateArchLintel.position.set(0, 10.75, 0);
      wallGroup.add(gateArchLintel);

      // Heavy timber castle doors (from image_6471d466.png)
      const timberDoors = new THREE.Mesh(new THREE.BoxGeometry(5.2, 8.2, 0.4), woodDoorMat);
      timberDoors.position.set(0, 4.1, 0.2);
      timberDoors.castShadow = true;
      wallGroup.add(timberDoors);

      // Rounded arch trim over door
      const archCrown = new THREE.Mesh(
        new THREE.CylinderGeometry(2.8, 2.8, 2.9, 16, 1, false, 0, Math.PI),
        trimMat
      );
      archCrown.rotation.z = Math.PI / 2;
      archCrown.position.set(0, 8.2, 0);
      wallGroup.add(archCrown);
    } else {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(wc.len, 13, 2.8), castleStoneMat);
      wall.position.y = 6.5;
      wall.castShadow = true;
      wall.receiveShadow = true;
      wallGroup.add(wall);
    }

    // Machicolation corbel trim on wall top
    const wallCorbel = new THREE.Mesh(new THREE.BoxGeometry(wc.len, 1.2, 3.4), trimMat);
    wallCorbel.position.set(0, 13.4, 0);
    wallGroup.add(wallCorbel);

    // Wall battlements / merlons
    for (let wm = 0; wm < 5; wm++) {
      const merlon = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.5, 0.5), castleStoneMat);
      merlon.position.set(-6.0 + wm * 3.0, 14.7, 1.4);
      merlon.castShadow = true;
      wallGroup.add(merlon);
    }

    vistaGroup.add(wallGroup);
  }

  // 4. Mountain Pine Trees (Spruces) on Summit Slopes
  const pineCoords = [
    { x: -24, z: -20, s: 1.1 }, { x: -28, z: -6, s: 1.3 },
    { x: -25, z: 18, s: 1.2 }, { x: 26, z: -18, s: 1.0 },
    { x: 28, z: 8, s: 1.4 }, { x: 23, z: 22, s: 1.15 },
    { x: -8, z: 26, s: 1.25 }, { x: 12, z: 27, s: 1.1 },
    { x: -20, z: -26, s: 0.9 }, { x: 20, z: -26, s: 1.05 }
  ];

  for (const pc of pineCoords) {
    const tree = new THREE.Group();
    tree.position.set(pc.x, -2.5, pc.z);
    tree.scale.set(pc.s, pc.s, pc.s);

    // Trunk
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 4.5, 6), pineTrunkMat);
    trunk.position.y = 2.25;
    trunk.castShadow = true;
    tree.add(trunk);

    // 3 Foliage cones
    for (let f = 0; f < 3; f++) {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(2.4 - f * 0.5, 3.2, 7),
        pineNeedleMat
      );
      cone.position.y = 4.0 + f * 1.8;
      cone.castShadow = true;
      tree.add(cone);
    }
    vistaGroup.add(tree);
  }

  // Soft mountain sunlight
  const vistaSun = new THREE.DirectionalLight(0xfef08a, 1.8);
  vistaSun.position.set(35, 45, 30);
  vistaGroup.add(vistaSun);

  const vistaHemi = new THREE.HemisphereLight(0x7dd3fc, 0x1e293b, 0.85);
  vistaGroup.add(vistaHemi);

  return { group: vistaGroup, flags };
}

// ----------------------------------------------------
// Large Square Sunken Ossuary Flagstone Pavement (Matching Reference Image)
// ----------------------------------------------------
let cachedPavementTex: THREE.CanvasTexture | null = null;
function createSunkenOssuaryPavementTexture(): THREE.CanvasTexture {
  if (cachedPavementTex) return cachedPavementTex;

  const canvas = document.createElement('canvas');
  canvas.width = activeProceduralTexSize;
  canvas.height = activeProceduralTexSize;
  const ctx = canvas.getContext('2d')!;
  const drawScale = activeProceduralTexSize / 1024;
  ctx.scale(drawScale, drawScale);

  // 1. Pitch-black subterranean grout & mortar foundation
  ctx.fillStyle = '#07090e';
  ctx.fillRect(0, 0, 1024, 1024);

  // 2. Large square flagstones grid (4x4 tiles of 256x256 each) in ash-grey weathered limestone
  const tiles = 4;
  const tileS = 1024 / tiles;
  const slateTones = [
    '#5a6575', '#525d6c', '#606c7e', '#485260', '#566272', '#434c58', '#5b6777', '#4c5665'
  ];

  for (let ty = 0; ty < tiles; ty++) {
    for (let tx = 0; tx < tiles; tx++) {
      const x = tx * tileS;
      const y = ty * tileS;
      const tone = slateTones[(ty * 5 + tx * 3 + 7) % slateTones.length];

      const pad = 8;
      const px = x + pad;
      const py = y + pad;
      const pw = tileS - pad * 2;
      const ph = tileS - pad * 2;

      // Base paver slab
      ctx.fillStyle = tone;
      ctx.fillRect(px, py, pw, ph);

      // Chiseled paver top/left light bevel
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.fillRect(px, py, pw, 6);
      ctx.fillRect(px, py, 6, ph);

      // Deep shadow bevel on bottom/right
      ctx.fillStyle = 'rgba(5, 7, 11, 0.75)';
      ctx.fillRect(px, py + ph - 6, pw, 6);
      ctx.fillRect(px + pw - 6, py, 6, ph);

      // Wet puddle stains & damp moisture pooling (matching The Rogue screenshot)
      const moistGrad = ctx.createRadialGradient(px + pw * 0.45, py + ph * 0.55, 20, px + pw * 0.5, py + ph * 0.5, pw * 0.65);
      moistGrad.addColorStop(0, 'rgba(12, 16, 22, 0.55)');
      moistGrad.addColorStop(0.5, 'rgba(8, 12, 18, 0.35)');
      moistGrad.addColorStop(0.85, 'rgba(15, 26, 18, 0.42)');
      moistGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = moistGrad;
      ctx.fillRect(px, py, pw, ph);

      // Glossy sheen reflection in center of wet puddle
      if ((tx + ty) % 2 === 0) {
        const sheen = ctx.createRadialGradient(px + pw * 0.42, py + ph * 0.48, 4, px + pw * 0.45, py + ph * 0.5, 36);
        sheen.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
        sheen.addColorStop(0.4, 'rgba(245, 158, 11, 0.08)');
        sheen.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = sheen;
        ctx.fillRect(px, py, pw, ph);
      }

      // Natural stone fracture cracks
      if ((tx * 3 + ty) % 4 === 1) {
        ctx.strokeStyle = 'rgba(7, 9, 14, 0.75)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(px + 25, py + 18);
        ctx.lineTo(px + 85, py + 80);
        ctx.lineTo(px + 130, py + 115);
        ctx.lineTo(px + 195, py + 190);
        ctx.stroke();
      }

      // Hand-hewn stone surface pits
      for (let k = 0; k < 5; k++) {
        const pxPit = px + 20 + ((k * 53 + tx * 41) % (pw - 40));
        const pyPit = py + 20 + ((k * 37 + ty * 29) % (ph - 40));
        ctx.fillStyle = 'rgba(6, 8, 12, 0.45)';
        ctx.beginPath();
        ctx.ellipse(pxPit, pyPit, 4, 2.5, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 3. Crisp, deep, recessed dark mortar grid lines (7px wide)
  ctx.strokeStyle = '#05070a';
  ctx.lineWidth = 7.0;
  for (let i = 0; i <= tiles; i++) {
    ctx.beginPath();
    ctx.moveTo(0, i * tileS);
    ctx.lineTo(1024, i * tileS);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i * tileS, 0);
    ctx.lineTo(i * tileS, 1024);
    ctx.stroke();
  }

  cachedPavementTex = new THREE.CanvasTexture(canvas);
  cachedPavementTex.wrapS = THREE.RepeatWrapping;
  cachedPavementTex.wrapT = THREE.RepeatWrapping;
  cachedPavementTex.colorSpace = THREE.SRGBColorSpace;
  cachedPavementTex.userData.cached = true;
  return cachedPavementTex;
}

function createColosseumPavementTexture(): THREE.CanvasTexture {
  return createSunkenOssuaryPavementTexture();
}

// ----------------------------------------------------
// Epic Celestial Sky Dome with Cosmic Nebulae & Stars (Cached)
// ----------------------------------------------------
// Dynamic Celestial Sky Dome & Mountain Canvas Generator
// ----------------------------------------------------
function drawLocationSkyCanvas(canvas: HTMLCanvasElement, tex: THREE.CanvasTexture, loc: LocationConfig, isOutdoor = false) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  if (isOutdoor) {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#1d4ed8');
    grad.addColorStop(0.32, '#3b82f6');
    grad.addColorStop(0.65, '#93c5fd');
    grad.addColorStop(0.88, '#e0f2fe');
    grad.addColorStop(1.0, '#fef3c7');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Warm golden valley sun & soft drifting clouds
    const sunGrad = ctx.createRadialGradient(360, 145, 6, 360, 145, 110);
    sunGrad.addColorStop(0, 'rgba(255, 251, 235, 0.98)');
    sunGrad.addColorStop(0.28, 'rgba(253, 224, 71, 0.55)');
    sunGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(360, 145, 110, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 16; i++) {
      const rx = (i * 59 + 24) % 512;
      const ry = 120 + ((i * 37) % 180);
      const rad = 55 + ((i * 23) % 70);
      const cGrad = ctx.createRadialGradient(rx, ry, 0, rx, ry, rad);
      cGrad.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
      cGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = cGrad;
      ctx.beginPath();
      ctx.arc(rx, ry, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    tex.needsUpdate = true;
    return;
  }

  // Mysterious silver-blue night sky gradient (Серебристо-синяя таинственная ночь)
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#060d1f');    // Deepest midnight blue at zenith
  grad.addColorStop(0.35, '#0d1d3a'); // Celestial sapphire
  grad.addColorStop(0.70, '#162e54'); // Moonlit silver-blue
  grad.addColorStop(1.0, '#22406d');  // Ethereal horizon silver-blue mist
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Add cosmic moonlit nebula clouds in silver-blue
  for (let i = 0; i < 22; i++) {
    const rx = (i * 47) % 512;
    const ry = 40 + ((i * 53) % 360);
    const rad = 80 + ((i * 31) % 150);
    const nGrad = ctx.createRadialGradient(rx, ry, 0, rx, ry, rad);
    const col = i % 2 === 0 ? 'rgba(147, 197, 253, 0.22)' : 'rgba(186, 230, 253, 0.16)';
    nGrad.addColorStop(0, col);
    nGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = nGrad;
    ctx.beginPath();
    ctx.arc(rx, ry, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  tex.needsUpdate = true;
}

function drawLocationMountainCanvas(canvas: HTMLCanvasElement, tex: THREE.CanvasTexture, loc: LocationConfig, isOutdoor = false) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, 1024, 128);
  ctx.fillStyle = isOutdoor ? '#3b5e58' : '#0a1426';
  ctx.beginPath();
  ctx.moveTo(0, 128);
  for (let x = 0; x <= 1024; x += 16) {
    const h = 35 + Math.sin(x * 0.03) * 25 + Math.cos(x * 0.08) * 15 + (x % 64 === 0 ? 35 : 0);
    ctx.lineTo(x, 128 - h);
  }
  ctx.lineTo(1024, 128);
  ctx.closePath();
  ctx.fill();
  tex.needsUpdate = true;
}

// ----------------------------------------------------
// Large Detailed 3D Moon with Craters, Maria & Glowing Volumetric Halo
// ----------------------------------------------------
function createMoonMesh(): THREE.Group {
  const moonGroup = new THREE.Group();

  // Procedural 512x512 Lunar Texture with Maria & Impact Craters
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // 1. Bright silver-white lunar regolith base
  const bgGrad = ctx.createRadialGradient(256, 256, 40, 256, 256, 256);
  bgGrad.addColorStop(0, '#ffffff');
  bgGrad.addColorStop(0.65, '#e2e8f0');
  bgGrad.addColorStop(0.92, '#cbd5e1');
  bgGrad.addColorStop(1.0, '#94a3b8');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 512, 512);

  // 2. Basalt Lunar Maria (Dark basalt plains: Mare Tranquillitatis, Oceanus Procellarum, etc.)
  const mariaPatches = [
    { x: 190, y: 180, rx: 75, ry: 60, rot: 0.3 },
    { x: 310, y: 160, rx: 65, ry: 80, rot: -0.2 },
    { x: 260, y: 270, rx: 85, ry: 50, rot: 0.1 },
    { x: 160, y: 310, rx: 55, ry: 65, rot: 0.4 },
    { x: 360, y: 280, rx: 50, ry: 60, rot: -0.4 },
    { x: 220, y: 120, rx: 45, ry: 35, rot: 0 }
  ];

  mariaPatches.forEach((m) => {
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(m.rot);
    const mGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, Math.max(m.rx, m.ry));
    mGrad.addColorStop(0, 'rgba(100, 116, 139, 0.72)');
    mGrad.addColorStop(0.6, 'rgba(71, 85, 105, 0.55)');
    mGrad.addColorStop(1.0, 'rgba(148, 163, 184, 0)');
    ctx.fillStyle = mGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, m.rx, m.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // 3. Impact Craters with bright rims & radiating silver ejecta rays (Tycho / Copernicus)
  const craters = [
    { x: 250, y: 390, r: 18, rays: 12 },
    { x: 140, y: 230, r: 14, rays: 8 },
    { x: 330, y: 340, r: 12, rays: 6 },
    { x: 370, y: 200, r: 15, rays: 8 },
    { x: 200, y: 150, r: 10, rays: 6 }
  ];

  craters.forEach((cr) => {
    // Ejecta rays
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < cr.rays; i++) {
      const a = (i / cr.rays) * Math.PI * 2 + 0.1;
      const rayLen = cr.r * (2.5 + (i % 3) * 1.5);
      ctx.beginPath();
      ctx.moveTo(cr.x + Math.cos(a) * cr.r, cr.y + Math.sin(a) * cr.r);
      ctx.lineTo(cr.x + Math.cos(a) * rayLen, cr.y + Math.sin(a) * rayLen);
      ctx.stroke();
    }

    // Crater depression
    ctx.fillStyle = 'rgba(51, 65, 85, 0.65)';
    ctx.beginPath();
    ctx.arc(cr.x, cr.y, cr.r, 0, Math.PI * 2);
    ctx.fill();

    // Bright illuminated rim
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cr.x - 1, cr.y - 1, cr.r, 0, Math.PI * 2);
    ctx.stroke();
  });

  const moonTex = new THREE.CanvasTexture(canvas);

  // 3D Moon Sphere (radius 18)
  const moonGeo = new THREE.SphereGeometry(18, 32, 24);
  const moonMat = new THREE.MeshStandardMaterial({
    map: moonTex,
    emissive: 0xe2e8f0,
    emissiveIntensity: 1.15,
    roughness: 0.85,
    metalness: 0.05
  });
  const moonMesh = new THREE.Mesh(moonGeo, moonMat);
  moonGroup.add(moonMesh);

  // Inner Lunar Corona Sprite (Soft glowing silver halo)
  const glowTex = createRadialGlowTexture();
  const innerCorona = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  innerCorona.scale.set(78, 78, 1);
  moonGroup.add(innerCorona);

  // Outer Volumetric Moonbeam Aura
  const outerAura = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  outerAura.scale.set(160, 160, 1);
  moonGroup.add(outerAura);

  // High elevation in night sky above the arena
  moonGroup.position.set(70, 120, -140);
  return moonGroup;
}

function createCelestialSkyDome(initialLoc?: LocationConfig): {
  group: THREE.Group;
  zodiacRing: THREE.Mesh;
  stars: THREE.Points;
  skyCanvas: HTMLCanvasElement;
  skyTex: THREE.CanvasTexture;
  mountainCanvas: HTMLCanvasElement;
  mountainTex: THREE.CanvasTexture;
} {
  const group = new THREE.Group();

  // 1. Cosmic Gradient Hemisphere Dome (Redrawn dynamically per location)
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 512;
  skyCanvas.height = 512;
  const skyTex = new THREE.CanvasTexture(skyCanvas);
  drawLocationSkyCanvas(skyCanvas, skyTex, initialLoc || LOCATIONS[0]);

  const skyGeo = new THREE.SphereGeometry(240, 36, 24);
  const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, depthWrite: false });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyMesh);

  // 1.5. Large Luminous 3D Moon with Craters & Multilayer Corona
  const moonGroup = createMoonMesh();
  group.add(moonGroup);

  // 2. Starfield with 1,800 Twinkling Multicolored Stars
  const starCount = 1800;
  const starGeo = new THREE.BufferGeometry();
  const starPositions = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);

  const starPalette = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xdbeafe),
    new THREE.Color(0x93c5fd),
    new THREE.Color(0xfef08a),
    new THREE.Color(0xe0f2fe)
  ];

  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(Math.random() * 1.8 - 0.9);
    const r = 230;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = Math.max(10, r * Math.cos(phi));
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    const c = starPalette[Math.floor(Math.random() * starPalette.length)];
    starColors[i * 3] = c.r;
    starColors[i * 3 + 1] = c.g;
    starColors[i * 3 + 2] = c.b;
  }

  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
  const starMat = new THREE.PointsMaterial({ size: 1.8, vertexColors: true, transparent: true, opacity: 0.96 });
  const stars = new THREE.Points(starGeo, starMat);
  group.add(stars);

  // 3. Distant Gothic Horizon Mountain Silhouette
  const mountainGeo = new THREE.CylinderGeometry(210, 215, 45, 48, 1, true);
  const mountainCanvas = document.createElement('canvas');
  mountainCanvas.width = 1024;
  mountainCanvas.height = 128;
  const mountainTex = new THREE.CanvasTexture(mountainCanvas);
  drawLocationMountainCanvas(mountainCanvas, mountainTex, initialLoc || LOCATIONS[0]);

  const mMat = new THREE.MeshBasicMaterial({ map: mountainTex, transparent: true, side: THREE.BackSide, depthWrite: false });
  const mountains = new THREE.Mesh(mountainGeo, mMat);
  mountains.position.y = 10;
  group.add(mountains);

  // 4. Rotating Celestial Zodiac Halo Ring in Sky
  const zodiacGeo = new THREE.TorusGeometry(170, 0.9, 8, 64);
  const zodiacMat = new THREE.MeshBasicMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.45 });
  const zodiacRing = new THREE.Mesh(zodiacGeo, zodiacMat);
  zodiacRing.rotation.x = Math.PI / 3;
  zodiacRing.position.set(0, 75, 0);
  group.add(zodiacRing);

  return { group, zodiacRing, stars, skyCanvas, skyTex, mountainCanvas, mountainTex };
}

// ----------------------------------------------------
// Floating Mystical Monolith Obelisks with Themed Runes
// ----------------------------------------------------
function createFloatingMonoliths(): {
  group: THREE.Group;
  update: (time: number) => void;
  runeMats: THREE.MeshStandardMaterial[];
  apexMats: THREE.MeshPhysicalMaterial[];
} {
  const group = new THREE.Group();
  const monoliths: { mesh: THREE.Group; baseY: number; phase: number }[] = [];
  const runeMats: THREE.MeshStandardMaterial[] = [];
  const apexMats: THREE.MeshPhysicalMaterial[] = [];

  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const dist = 105;
    const mGroup = new THREE.Group();
    mGroup.position.set(Math.cos(ang) * dist, 18, Math.sin(ang) * dist);

    const obGeo = new THREE.CylinderGeometry(1.2, 2.6, 22, 6);
    const obMat = new THREE.MeshStandardMaterial({ color: 0x1f1638, roughness: 0.8, metalness: 0.3 });
    const ob = new THREE.Mesh(obGeo, obMat);
    mGroup.add(ob);

    const runeMat = new THREE.MeshStandardMaterial({ color: 0x6366a8, emissive: 0x4f46a5, emissiveIntensity: 0.45, roughness: 0.6 });
    runeMats.push(runeMat);
    const runeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.3, 14, 2.4), runeMat);
    mGroup.add(runeMesh);

    const apexMat = new THREE.MeshPhysicalMaterial({ color: 0x5c8ea8, emissive: 0x1d5f82, emissiveIntensity: 0.65, roughness: 0.3, clearcoat: 0.3 });
    apexMats.push(apexMat);
    const apex = new THREE.Mesh(new THREE.OctahedronGeometry(2.0, 0), apexMat);
    apex.position.y = 15;
    mGroup.add(apex);

    group.add(mGroup);
    monoliths.push({ mesh: mGroup, baseY: 18, phase: i * 1.05 });
  }

  const update = (time: number) => {
    monoliths.forEach((m) => {
      m.mesh.position.y = m.baseY + Math.sin(time * 0.8 + m.phase) * 2.5;
      m.mesh.rotation.y = time * 0.15 + m.phase;
    });
  };

  return { group, update, runeMats, apexMats };
}

export interface CoverPillar3D {
  pos: THREE.Vector3;
  mesh: THREE.Group;
  radius: number;
  shape?: 'circle' | 'box';
  halfW?: number;
  halfD?: number;
  rotY?: number;
}

export interface ManaCrystal3D {
  pos: THREE.Vector3;
  kind: PotionPickupKind;
  mesh: THREE.Group;
  crystal: THREE.Object3D;
  light?: THREE.PointLight;
  respawnT: number;
}

export interface BreakableProp3D {
  id: number;
  pos: THREE.Vector3;
  mesh: THREE.Group;
  type: 'crate' | 'barrel' | 'urn';
  radius: number;
  hp: number;
  destroyed: boolean;
  respawnT: number;
}

interface SteppedAltarVisual {
  group: THREE.Group;
  runeMat: THREE.MeshBasicMaterial;
  innerMat: THREE.MeshBasicMaterial;
  sigilSprite: THREE.Sprite;
}

interface TombSpawnLidVisual {
  id: number;
  x: number;
  z: number;
  lidGroup: THREE.Group;
  slide: number;
}

interface FloorTrapVisual {
  id: number;
  group: THREE.Group;
  runeMat: THREE.MeshStandardMaterial;
  spikeCluster: THREE.Group;
  flameCluster: THREE.Group;
  flameMat: THREE.MeshBasicMaterial;
  flareSprite: THREE.Sprite;
}

interface ExplosiveBarrelVisual {
  id: number;
  group: THREE.Group;
  fuseMesh: THREE.Mesh;
  flareSprite: THREE.Sprite;
}

function createSteppedAltarGroup(
  brickMat: THREE.Material,
  trimMat: THREE.Material,
  glowTex: THREE.Texture
): SteppedAltarVisual {
  const group = new THREE.Group();
  let prevH = 0;

  for (let i = 0; i < ALTAR_TIERS.length; i++) {
    const tier = ALTAR_TIERS[i];
    const stepH = tier.height - prevH;
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(tier.radius, tier.radius + 0.22, stepH, tier.segments),
      brickMat
    );
    base.rotation.y = Math.PI / 8;
    base.position.y = prevH + stepH * 0.5;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(tier.radius + 0.06, tier.radius + 0.14, 0.11, tier.segments),
      trimMat
    );
    rim.rotation.y = Math.PI / 8;
    rim.position.y = tier.height - 0.04;
    rim.receiveShadow = true;
    group.add(rim);

    prevH = tier.height;
  }

  const topY = ALTAR_TIERS[ALTAR_TIERS.length - 1].height;
  const runeMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1
  });
  const outerRing = new THREE.Mesh(new THREE.RingGeometry(4.2, 4.9, 32), runeMat);
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = topY + 0.025;
  group.add(outerRing);

  const innerMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1
  });
  const innerRing = new THREE.Mesh(new THREE.RingGeometry(1.8, 2.35, 8), innerMat);
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.rotation.z = Math.PI / 8;
  innerRing.position.y = topY + 0.03;
  group.add(innerRing);

  const sigilSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  sigilSprite.position.set(0, topY + 0.35, 0);
  sigilSprite.scale.set(9.5, 9.5, 1);
  group.add(sigilSprite);

  return { group, runeMat, innerMat, sigilSprite };
}

interface AltarLecternVisual {
  group: THREE.Group;
  grimoireGroup: THREE.Group;
  turningPage1: THREE.Mesh;
  turningPage2: THREE.Mesh;
  runeRingMesh: THREE.Mesh;
  haloSprite: THREE.Sprite;
  bookLight: THREE.PointLight;
  candleFlames: THREE.Mesh[];
}

function createGrimoirePageTexture(side: 'left' | 'right'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Aged illuminated parchment gradient
  const grad = ctx.createRadialGradient(256, 256, 30, 256, 256, 340);
  grad.addColorStop(0, '#f7ebd1');
  grad.addColorStop(0.7, '#ead4a6');
  grad.addColorStop(1, '#c9ab74');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle parchment grain speckles
  for (let i = 0; i < 450; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(120, 80, 35, 0.06)' : 'rgba(255, 248, 220, 0.08)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 2);
  }

  // Ornate gilded double border
  ctx.strokeStyle = '#8b261d';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, 464, 464);
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 2;
  ctx.strokeRect(34, 34, 444, 444);

  if (side === 'left') {
    // Drop-cap illuminated square & Fire / Lightning diagrams
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(54, 54, 72, 72);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.strokeRect(54, 54, 72, 72);
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 46px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Α', 90, 92);

    // Calligraphic lines beside drop-cap
    ctx.fillStyle = '#3b2416';
    for (let l = 0; l < 4; l++) {
      ctx.fillRect(142, 62 + l * 17, 290 - (l % 2) * 35, 4);
    }
    for (let l = 0; l < 4; l++) {
      ctx.fillRect(54, 146 + l * 18, 380 - (l === 3 ? 90 : 0), 4);
    }

    // Arcane Fire & Storm Star Circle
    ctx.save();
    ctx.translate(256, 336);
    ctx.strokeStyle = '#b91c1c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 94, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#0369a1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.stroke();
    for (let s = 0; s < 8; s++) {
      const a = (s / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 26, Math.sin(a) * 26);
      ctx.lineTo(Math.cos(a) * 90, Math.sin(a) * 90);
      ctx.stroke();
    }
    ctx.fillStyle = '#d97706';
    ctx.font = 'bold 34px serif';
    ctx.fillText('🜂 ⚡', 0, 4);
    ctx.restore();
  } else {
    // Right page: Necromancy sigil & triple-element seal
    ctx.save();
    ctx.translate(256, 175);
    ctx.strokeStyle = '#6b21a8';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, 96, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    for (let k = 0; k < 3; k++) {
      const a1 = (k * 2 * Math.PI) / 3 - Math.PI / 2;
      const a2 = ((k + 1) * 2 * Math.PI) / 3 - Math.PI / 2;
      ctx.moveTo(Math.cos(a1) * 92, Math.sin(a1) * 92);
      ctx.lineTo(Math.cos(a2) * 92, Math.sin(a2) * 92);
    }
    ctx.stroke();
    ctx.fillStyle = '#581c87';
    ctx.font = 'bold 32px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✦ ☽ ✦', 0, 2);
    ctx.restore();

    // Runic lines below diagram
    ctx.fillStyle = '#2e1d12';
    for (let l = 0; l < 7; l++) {
      const w = l === 6 ? 210 : 376 - ((l * 29) % 45);
      ctx.fillRect(66, 304 + l * 22, w, 4);
    }
    ctx.fillStyle = '#7c2d12';
    ctx.font = 'italic bold 20px serif';
    ctx.textAlign = 'center';
    ctx.fillText('IGNIS · FULGUR · UMBRA', 256, 466);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createCurvedPageGeometry(width: number, height: number, curveSign: number): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(width, height, 10, 4);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    // Normalize [0..width] across page width from spine outward
    const u = Math.min(1, Math.max(0, (x * curveSign + width * 0.5) / width));
    const arch = Math.sin(u * Math.PI) * 0.085;
    pos.setZ(i, arch);
  }
  geo.computeVertexNormals();
  return geo;
}

function createGothicAltarLecternGroup(
  woodTex: THREE.Texture,
  stoneTrimMat: THREE.Material,
  ironMat: THREE.Material,
  glowTex: THREE.Texture
): AltarLecternVisual {
  const group = new THREE.Group();

  const oakMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    color: 0x5c3a21,
    roughness: 0.72,
    metalness: 0.08
  });
  const darkOakMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    color: 0x3b2313,
    roughness: 0.78,
    metalness: 0.1
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.28,
    metalness: 0.88
  });
  const velvetMat = new THREE.MeshPhysicalMaterial({
    color: 0x7f1d1d,
    roughness: 0.88,
    metalness: 0.04,
    sheen: 1.0,
    sheenRoughness: 0.42,
    sheenColor: new THREE.Color(0xef4444)
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x3b180e,
    roughness: 0.62,
    metalness: 0.14
  });

  // 1. Stepped octagonal plinth (flush grounded at y = 0)
  const lowerPlinth = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.38, 0.24, 8), stoneTrimMat);
  lowerPlinth.position.y = 0.12;
  lowerPlinth.rotation.y = Math.PI / 8;
  lowerPlinth.castShadow = true;
  lowerPlinth.receiveShadow = true;
  group.add(lowerPlinth);

  const oakPlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.08, 0.22, 8), darkOakMat);
  oakPlinth.position.y = 0.35;
  oakPlinth.rotation.y = Math.PI / 8;
  oakPlinth.castShadow = true;
  group.add(oakPlinth);

  // 4 Forged Wrought-Iron Claw Feet & Flying Struts
  for (let c = 0; c < 4; c++) {
    const ang = (c / 4) * Math.PI * 2 + Math.PI / 4;
    const claw = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.42), ironMat);
    claw.position.set(Math.cos(ang) * 1.15, 0.14, Math.sin(ang) * 1.15);
    claw.rotation.y = -ang + Math.PI / 2;
    claw.castShadow = true;
    group.add(claw);

    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.88, 0.14), ironMat);
    strut.position.set(Math.cos(ang) * 0.62, 0.78, Math.sin(ang) * 0.62);
    strut.rotation.y = -ang + Math.PI / 2;
    strut.rotation.x = 0.48;
    strut.castShadow = true;
    group.add(strut);
  }

  // 2. Fluted Dark Oak Column with Forged Iron Collars
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.42, 1.48, 8), oakMat);
  shaft.position.y = 1.16;
  shaft.castShadow = true;
  group.add(shaft);

  for (const cy of [0.62, 1.18, 1.72]) {
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.39, 0.1, 8), ironMat);
    collar.position.y = cy;
    group.add(collar);

    const brassBand = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.025, 6, 16), brassMat);
    brassBand.rotation.x = Math.PI / 2;
    brassBand.position.y = cy;
    group.add(brassBand);
  }

  // 3. Tilted Gothic Oak Lectern Desk Housing + Iron Straps + Book Ledge
  const deskGroup = new THREE.Group();
  deskGroup.position.set(0, 1.98, 0);
  deskGroup.rotation.x = 0.34;
  group.add(deskGroup);

  const deskBoard = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.14, 1.45), darkOakMat);
  deskBoard.castShadow = true;
  deskBoard.receiveShadow = true;
  deskGroup.add(deskBoard);

  // Carved oak side wings & raised front book-stop lip
  const frontLip = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.18, 0.12), oakMat);
  frontLip.position.set(0, 0.12, 0.68);
  frontLip.castShadow = true;
  deskGroup.add(frontLip);

  const backCrest = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.24, 0.1), darkOakMat);
  backCrest.position.set(0, 0.14, -0.68);
  deskGroup.add(backCrest);

  for (const sx of [-1.02, 1.02]) {
    const sideStrap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 1.5), ironMat);
    sideStrap.position.set(sx, 0.01, 0);
    deskGroup.add(sideStrap);
  }
  for (const rx of [-0.95, 0.95]) {
    for (const rz of [-0.6, 0.6]) {
      const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), brassMat);
      rivet.position.set(rx, 0.1, rz);
      deskGroup.add(rivet);
    }
  }

  // 4. Crimson Velvet Cushion with Gold Cord & Corner Tassels
  const cushion = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.14, 1.02), velvetMat);
  cushion.position.set(0, 0.13, 0.02);
  cushion.castShadow = true;
  cushion.receiveShadow = true;
  deskGroup.add(cushion);

  const cordTrim = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.04, 1.06), brassMat);
  cordTrim.position.set(0, 0.13, 0.02);
  deskGroup.add(cordTrim);

  for (const tx of [-0.69, 0.69]) {
    for (const tz of [-0.49, 0.53]) {
      const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 6), brassMat);
      tassel.position.set(tx, 0.09, tz);
      tassel.rotation.x = Math.PI;
      deskGroup.add(tassel);
    }
  }

  // 5. Flanking Wrought-Iron & Brass Altar Candlesticks with Live Flickering Flames
  const candleFlames: THREE.Mesh[] = [];
  for (const sideX of [-1.24, 1.24]) {
    const holderGroup = new THREE.Group();
    holderGroup.position.set(sideX, 1.88, -0.22);
    group.add(holderGroup);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.09), ironMat);
    arm.position.set(-Math.sign(sideX) * 0.18, -0.05, 0);
    holderGroup.add(arm);

    const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.1, 0.07, 10), brassMat);
    saucer.position.y = 0.04;
    holderGroup.add(saucer);

    const candle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.09, 0.42, 10),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.65 })
    );
    candle.position.y = 0.28;
    holderGroup.add(candle);

    const flame = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.085, 0),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    flame.position.y = 0.58;
    flame.scale.set(0.75, 1.5, 0.75);
    holderGroup.add(flame);
    candleFlames.push(flame);

    const candleGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    candleGlow.position.y = 0.58;
    candleGlow.scale.set(0.95, 0.95, 1);
    holderGroup.add(candleGlow);
  }

  // 6. Hovering Open Spell Grimoire with Embossed Brass Clasps, Animated Turning Pages & Runes
  const grimoireGroup = new THREE.Group();
  grimoireGroup.position.set(0, 2.58, 0.05);
  grimoireGroup.rotation.x = 0.32;
  group.add(grimoireGroup);

  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.98), leatherMat);
  spine.castShadow = true;
  grimoireGroup.add(spine);

  const spineBand = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.1), brassMat);
  for (const bz of [-0.34, 0, 0.34]) {
    const band = spineBand.clone();
    band.position.z = bz;
    grimoireGroup.add(band);
  }

  // Silk bookmark ribbon hanging below spine
  const ribbon = new THREE.Mesh(
    new THREE.BoxGeometry(0.045, 0.32, 0.02),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.7 })
  );
  ribbon.position.set(0, -0.14, 0.49);
  grimoireGroup.add(ribbon);

  const leftCover = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.05, 0.96), leatherMat);
  leftCover.position.set(-0.37, 0.05, 0);
  leftCover.rotation.z = -0.18;
  leftCover.castShadow = true;
  grimoireGroup.add(leftCover);

  const rightCover = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.05, 0.96), leatherMat);
  rightCover.position.set(0.37, 0.05, 0);
  rightCover.rotation.z = 0.18;
  rightCover.castShadow = true;
  grimoireGroup.add(rightCover);

  // Brass corner clasps on open leather covers
  for (const [cx, cz] of [[-0.68, -0.44], [-0.68, 0.44], [0.68, -0.44], [0.68, 0.44]]) {
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.08), brassMat);
    clasp.position.set(cx, 0.11, cz);
    clasp.rotation.z = cx < 0 ? -0.18 : 0.18;
    grimoireGroup.add(clasp);
  }

  // Stacked parchment page blocks
  const pageBlockMat = new THREE.MeshStandardMaterial({ color: 0xe6d2aa, roughness: 0.85 });
  const leftBlock = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.065, 0.88), pageBlockMat);
  leftBlock.position.set(-0.34, 0.095, 0);
  leftBlock.rotation.z = -0.18;
  grimoireGroup.add(leftBlock);

  const rightBlock = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.065, 0.88), pageBlockMat);
  rightBlock.position.set(0.34, 0.095, 0);
  rightBlock.rotation.z = 0.18;
  grimoireGroup.add(rightBlock);

  // Illuminated Curved Top Pages
  const leftPageTex = createGrimoirePageTexture('left');
  const rightPageTex = createGrimoirePageTexture('right');

  const leftPageMat = new THREE.MeshStandardMaterial({
    map: leftPageTex,
    roughness: 0.75,
    side: THREE.DoubleSide
  });
  const rightPageMat = new THREE.MeshStandardMaterial({
    map: rightPageTex,
    roughness: 0.75,
    side: THREE.DoubleSide
  });

  const leftPage = new THREE.Mesh(createCurvedPageGeometry(0.63, 0.86, -1), leftPageMat);
  leftPage.rotation.order = 'ZYX';
  leftPage.rotation.x = -Math.PI / 2;
  leftPage.rotation.z = -0.18;
  leftPage.position.set(-0.34, 0.135, 0);
  grimoireGroup.add(leftPage);

  const rightPage = new THREE.Mesh(createCurvedPageGeometry(0.63, 0.86, 1), rightPageMat);
  rightPage.rotation.order = 'ZYX';
  rightPage.rotation.x = -Math.PI / 2;
  rightPage.rotation.z = 0.18;
  rightPage.position.set(0.34, 0.135, 0);
  grimoireGroup.add(rightPage);

  // 2 Animated Turning Parchment Leaves pivoted from center spine (x = 0)
  const turnGeo = createCurvedPageGeometry(0.61, 0.84, 1);
  turnGeo.translate(0.305, 0, 0);
  const turnMat = new THREE.MeshStandardMaterial({
    map: rightPageTex,
    roughness: 0.72,
    side: THREE.DoubleSide
  });

  const turningPage1 = new THREE.Mesh(turnGeo, turnMat);
  turningPage1.rotation.order = 'ZYX';
  turningPage1.rotation.x = -Math.PI / 2;
  turningPage1.position.set(0, 0.145, 0);
  grimoireGroup.add(turningPage1);

  const turningPage2 = new THREE.Mesh(turnGeo, leftPageMat);
  turningPage2.rotation.order = 'ZYX';
  turningPage2.rotation.x = -Math.PI / 2;
  turningPage2.position.set(0, 0.148, 0);
  grimoireGroup.add(turningPage2);

  // Orbiting Golden-Cyan Runic Halo Ring around hovering Grimoire
  const runeRingMesh = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.08, 32),
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  runeRingMesh.rotation.x = -Math.PI / 2;
  runeRingMesh.position.set(0, 0.08, 0);
  grimoireGroup.add(runeRingMesh);

  const haloSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  haloSprite.position.set(0, 0.25, 0);
  haloSprite.scale.set(2.4, 2.4, 1);
  grimoireGroup.add(haloSprite);

  const bookLight = new THREE.PointLight(0xfbbf24, 1.8, 12);
  bookLight.position.set(0, 0.65, 0.2);
  grimoireGroup.add(bookLight);

  // Face the player approach along -X
  group.rotation.y = -Math.PI / 2;

  return {
    group,
    grimoireGroup,
    turningPage1,
    turningPage2,
    runeRingMesh,
    haloSprite,
    bookLight,
    candleFlames
  };
}

function createCollapsedRubbleSpawnMesh(
  brickMat: THREE.Material,
  trimMat: THREE.Material,
  caveMat: THREE.Material
): THREE.Group {
  const group = new THREE.Group();

  // Collapsed masonry arch piers & fractured lintel framing a rubble breach
  const leftPier = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.8, 1.5), brickMat);
  leftPier.position.set(-2.3, 1.9, -0.4);
  leftPier.rotation.z = -0.14;
  leftPier.castShadow = true;
  leftPier.receiveShadow = true;
  group.add(leftPier);

  const rightPier = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.2, 1.5), brickMat);
  rightPier.position.set(2.3, 1.6, -0.4);
  rightPier.rotation.z = 0.16;
  rightPier.castShadow = true;
  rightPier.receiveShadow = true;
  group.add(rightPier);

  const brokenLintel = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.85, 1.4), trimMat);
  brokenLintel.position.set(-0.7, 3.7, -0.5);
  brokenLintel.rotation.z = -0.26;
  group.add(brokenLintel);

  // Dark breach hollow behind fallen stones
  const breachHollow = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 2.8, 0.8),
    new THREE.MeshBasicMaterial({ color: 0x050508 })
  );
  breachHollow.position.set(0, 1.4, -0.95);
  group.add(breachHollow);

  // Scattered fallen stone boulders & shattered masonry chunks
  const rubbleDefs = [
    { x: -1.4, y: 0.5, z: 0.4, r: 0.95, ry: 0.4 },
    { x: 1.5, y: 0.45, z: 0.3, r: 0.88, ry: 1.1 },
    { x: 0.1, y: 0.35, z: 0.7, r: 0.72, ry: 2.0 },
    { x: -0.6, y: 0.4, z: 1.2, r: 0.58, ry: 0.8 },
    { x: 0.85, y: 0.35, z: 1.15, r: 0.54, ry: 1.6 }
  ];
  for (const rd of rubbleDefs) {
    const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(rd.r, 0), caveMat);
    boulder.position.set(rd.x, rd.y, rd.z);
    boulder.rotation.y = rd.ry;
    boulder.scale.set(1.2, 0.75, 1.0);
    boulder.castShadow = true;
    boulder.receiveShadow = true;
    group.add(boulder);
  }

  return group;
}

function createFloorTrapGroup(
  id: number,
  trimMat: THREE.Material,
  ironMat: THREE.Material,
  glowTex: THREE.Texture
): FloorTrapVisual {
  const group = new THREE.Group();

  const frame = new THREE.Mesh(new THREE.CylinderGeometry(3.65, 3.85, 0.14, 16), trimMat);
  frame.position.y = 0.07;
  frame.receiveShadow = true;
  group.add(frame);

  const pit = new THREE.Mesh(
    new THREE.CylinderGeometry(3.05, 3.05, 0.16, 16),
    new THREE.MeshStandardMaterial({ color: 0x090b10, roughness: 0.9, metalness: 0.2 })
  );
  pit.position.y = 0.08;
  group.add(pit);

  const barGeo = new THREE.BoxGeometry(6.0, 0.12, 0.18);
  for (let b = -2; b <= 2; b++) {
    const bar = new THREE.Mesh(barGeo, ironMat);
    bar.position.set(0, 0.17, b * 1.1);
    group.add(bar);
  }
  const crossGeo = new THREE.BoxGeometry(0.18, 0.12, 6.0);
  for (let b = -1; b <= 1; b++) {
    const bar = new THREE.Mesh(crossGeo, ironMat);
    bar.position.set(b * 1.35, 0.17, 0);
    group.add(bar);
  }

  const runeMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    emissive: 0xd97706,
    emissiveIntensity: 0.18,
    roughness: 0.35
  });
  const runeRing = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.13, 8, 28), runeMat);
  runeRing.rotation.x = Math.PI / 2;
  runeRing.position.y = 0.18;
  group.add(runeRing);

  const spikeCluster = new THREE.Group();
  const spikeGeo = new THREE.ConeGeometry(0.22, 1.45, 6);
  const spikeOffsets = [
    [0, 0], [-1.3, -1.1], [1.3, -1.1], [-1.3, 1.1], [1.3, 1.1],
    [0, -1.9], [0, 1.9], [-1.9, 0], [1.9, 0]
  ];
  for (const [sx, sz] of spikeOffsets) {
    const sp = new THREE.Mesh(spikeGeo, ironMat);
    sp.position.set(sx, 0, sz);
    spikeCluster.add(sp);
  }
  spikeCluster.position.y = -0.85;
  group.add(spikeCluster);

  const flameCluster = new THREE.Group();
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0xff6b00,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const jetGeo = new THREE.ConeGeometry(0.95, 3.2, 10);
  const jetOffsets = [[0, 0], [-1.4, 0], [1.4, 0], [0, -1.4], [0, 1.4]];
  for (const [jx, jz] of jetOffsets) {
    const jet = new THREE.Mesh(jetGeo, flameMat);
    jet.position.set(jx, 1.5, jz);
    flameCluster.add(jet);
  }
  flameCluster.visible = false;
  flameCluster.scale.set(1, 0.05, 1);
  group.add(flameCluster);

  const flareSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xf97316,
      transparent: true,
      opacity: 0.08,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  flareSprite.position.y = 0.9;
  flareSprite.scale.set(6.4, 6.4, 1);
  group.add(flareSprite);

  return { id, group, runeMat, spikeCluster, flameCluster, flameMat, flareSprite };
}

function createExplosiveBarrelMesh(
  id: number,
  woodTex: THREE.Texture,
  ironMat: THREE.Material,
  glowTex: THREE.Texture
): ExplosiveBarrelVisual {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    color: 0x991b1b,
    roughness: 0.72,
    metalness: 0.14
  });
  const hazardMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0x991b1b,
    emissiveIntensity: 1.1,
    roughness: 0.35,
    metalness: 0.45
  });

  const mid = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.42, 1.45, 16), woodMat);
  mid.position.y = 1.3;
  mid.castShadow = true;
  mid.receiveShadow = true;
  group.add(mid);

  const topS = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.42, 0.6, 16), woodMat);
  topS.position.y = 2.3;
  group.add(topS);

  const botS = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.2, 0.6, 16), woodMat);
  botS.position.y = 0.3;
  group.add(botS);

  const lid = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.16, 0.12, 16), ironMat);
  lid.position.y = 2.55;
  group.add(lid);

  const bandHeights = [1.65, 0.95];
  for (const bh of bandHeights) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(1.44, 0.085, 8, 20), hazardMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = bh;
    group.add(band);
  }

  const fuseMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 0),
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf97316,
      emissiveIntensity: 2.2,
      roughness: 0.2
    })
  );
  fuseMesh.position.y = 2.85;
  group.add(fuseMesh);

  const flareSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xf97316,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  flareSprite.position.y = 2.85;
  flareSprite.scale.set(2.8, 2.8, 1);
  group.add(flareSprite);

  return { id, group, fuseMesh, flareSprite };
}

function createAmmoRackMesh(
  woodTex: THREE.Texture,
  ironMat: THREE.Material,
  glowTex: THREE.Texture
): THREE.Group {
  const group = new THREE.Group();
  const oakMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    color: 0x5c3a21,
    roughness: 0.78,
    metalness: 0.08
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x3b2316,
    roughness: 0.85,
    metalness: 0.06
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.86,
    roughness: 0.25
  });
  const fletchSkyMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.45,
    roughness: 0.55
  });

  // Heavy oak floor skids & A-frame trestle posts
  for (const sx of [-1.25, 1.25]) {
    const skid = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 1.45), oakMat);
    skid.position.set(sx, 0.08, 0);
    skid.castShadow = true;
    skid.receiveShadow = true;
    group.add(skid);

    const postF = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.55, 0.18), oakMat);
    postF.position.set(sx, 1.26, 0.28);
    postF.rotation.x = -0.18;
    postF.castShadow = true;
    group.add(postF);

    const postB = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.55, 0.18), oakMat);
    postB.position.set(sx, 1.26, -0.28);
    postB.rotation.x = 0.18;
    postB.castShadow = true;
    group.add(postB);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.34), ironMat);
    cap.position.set(sx, 2.5, 0);
    group.add(cap);
  }

  // Crossbars & tray holding spare bolts
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.2, 0.22), oakMat);
  topBeam.position.set(0, 2.42, 0);
  topBeam.castShadow = true;
  group.add(topBeam);

  const midBeam = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.16, 0.42), oakMat);
  midBeam.position.set(0, 1.25, 0.14);
  midBeam.castShadow = true;
  group.add(midBeam);

  // Hanging Leather Quivers packed with fletched bolts
  for (const qx of [-0.72, 0.68]) {
    const qGroup = new THREE.Group();
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 1.15, 10), leatherMat);
    tube.castShadow = true;
    qGroup.add(tube);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 6, 14), ironMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.56;
    qGroup.add(rim);

    for (let b = 0; b < 5; b++) {
      const bx = ((b % 3) - 1) * 0.08;
      const bz = (Math.floor(b / 3) - 0.5) * 0.08;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.72, 5), oakMat);
      shaft.position.set(bx, 0.72, bz);
      qGroup.add(shaft);

      const fletch = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.16, 0.014), fletchSkyMat);
      fletch.position.set(bx, 1.0, bz);
      qGroup.add(fletch);
    }

    qGroup.position.set(qx, 1.38, 0.26);
    qGroup.rotation.z = qx < 0 ? 0.14 : -0.14;
    qGroup.rotation.x = 0.12;
    group.add(qGroup);
  }

  // Row of loose steel-tipped bolts along center tray
  for (let i = -2; i <= 2; i++) {
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.92, 5), steelMat);
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(i * 0.14, 1.36, 0.24);
    group.add(bolt);
  }

  // Subtle sky-blue supply marker glint above the quiver rack
  const supplyHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  supplyHalo.position.set(0, 2.35, 0.15);
  supplyHalo.scale.set(2.8, 2.2, 1);
  group.add(supplyHalo);

  return group;
}

// ----------------------------------------------------
// Grand Throne Nave Royal Dais, Gothic Throne & Carpet Runner
// ----------------------------------------------------
function createRoyalThroneDaisMesh(
  ashlarMat: THREE.Material,
  trimMat: THREE.Material,
  woodMat: THREE.Material,
  goldMat: THREE.Material,
  carpetTex: THREE.Texture
): THREE.Group {
  const group = new THREE.Group();

  // 3 Stepped royal stone podium tiers facing West (-X)
  const tiers = [
    { w: 12.0, d: 15.6, h: 0.55, x: 2.2 },
    { w: 9.8, d: 13.4, h: 1.1, x: 3.1 },
    { w: 7.6, d: 11.2, h: 1.65, x: 4.0 }
  ];
  for (const t of tiers) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(t.w, 0.55, t.d), trimMat);
    step.position.set(t.x, t.h - 0.275, 0);
    step.receiveShadow = true;
    step.castShadow = true;
    group.add(step);
  }

  // Crimson & Gold Royal Carpet Runner atop the +3.5m Royal Throne Terrace (x: -20 .. +3 relative to Throne Dais)
  const carpetMat = new THREE.MeshStandardMaterial({
    map: carpetTex,
    roughness: 0.9,
    metalness: 0.04
  });
  const runner = new THREE.Mesh(new THREE.BoxGeometry(22, 0.08, 7.4), carpetMat);
  runner.position.set(-9, 0.05, 0);
  runner.receiveShadow = true;
  group.add(runner);

  // Carpet draped over steps onto the throne platform
  const stepCarpet = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.08, 5.2), carpetMat);
  stepCarpet.position.set(3.2, 1.69, 0);
  stepCarpet.receiveShadow = true;
  group.add(stepCarpet);

  // Carved Gothic High-Back Royal Throne atop podium (facing -X)
  const throne = new THREE.Group();
  throne.position.set(4.8, 1.65, 0);
  throne.rotation.y = -Math.PI / 2;

  const seatBase = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.3, 2.8), woodMat);
  seatBase.position.y = 0.65;
  seatBase.castShadow = true;
  throne.add(seatBase);

  const cushion = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.35, 2.2), carpetMat);
  cushion.position.set(0, 1.4, 0.1);
  throne.add(cushion);

  for (const ax of [-1.5, 1.5]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.1, 2.7), woodMat);
    arm.position.set(ax, 1.85, 0);
    arm.castShadow = true;
    throne.add(arm);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), goldMat);
    finial.position.set(ax, 2.45, 1.25);
    throne.add(finial);
  }

  const backrest = new THREE.Mesh(new THREE.BoxGeometry(3.2, 5.8, 0.55), woodMat);
  backrest.position.set(0, 4.1, -1.15);
  backrest.castShadow = true;
  throne.add(backrest);

  const backCrest = new THREE.Mesh(new THREE.ConeGeometry(1.75, 2.4, 4), goldMat);
  backCrest.rotation.y = Math.PI / 4;
  backCrest.position.set(0, 8.1, -1.15);
  throne.add(backCrest);

  // Fluted stone baldachin canopy pilasters behind throne
  for (const px of [-3.4, 3.4]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(1.4, 15.5, 1.4), ashlarMat);
    pil.position.set(px, 7.75, -2.2);
    pil.castShadow = true;
    throne.add(pil);
  }
  const canopyArch = new THREE.Mesh(new THREE.BoxGeometry(8.4, 1.8, 2.4), trimMat);
  canopyArch.position.set(0, 15.8, -2.0);
  throne.add(canopyArch);

  group.add(throne);
  return group;
}

// ----------------------------------------------------
// Full-Height Overhead Archway Lintel Bridge (Connects Walls to Ceiling)
// ----------------------------------------------------
function createArchwayLintelBridgeMesh(
  lintel: KeepArchwayLintelDef,
  wallH: number,
  wallMat: THREE.Material,
  trimMat: THREE.Material,
  ironMat: THREE.Material
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(lintel.x, 0, lintel.z);
  group.rotation.y = lintel.rotY || 0;

  const fullW = lintel.halfW * 2;
  const fullD = lintel.halfD * 2;
  const spanLen = Math.max(fullW, fullD);
  const thick = Math.min(fullW, fullD);
  const rotForAxis = fullD > fullW;
  const clearH = Math.min(lintel.clearHeight, Math.max(7.5, wallH - 4.0));
  const lintelH = Math.max(2.0, wallH - clearH);

  const inner = new THREE.Group();
  if (rotForAxis) inner.rotation.y = Math.PI / 2;

  // Solid upper masonry bulkhead reaching all the way to wallH
  const bulkhead = new THREE.Mesh(new THREE.BoxGeometry(spanLen, lintelH, thick), wallMat);
  bulkhead.position.y = clearH + lintelH * 0.5;
  bulkhead.castShadow = true;
  bulkhead.receiveShadow = true;
  inner.add(bulkhead);

  // Molded stone arch soffit beam & side spandrel corbels framing the wide passage
  const archBeam = new THREE.Mesh(new THREE.BoxGeometry(spanLen + 0.5, 1.35, thick + 0.65), trimMat);
  archBeam.position.y = clearH + 0.55;
  inner.add(archBeam);

  for (const sx of [-1, 1]) {
    const corbel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.6, thick + 0.7), trimMat);
    corbel.position.set(sx * (spanLen * 0.5 - 1.2), clearH - 1.4, 0);
    inner.add(corbel);
  }

  if (wallH >= 28) {
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(spanLen + 0.4, 1.4, thick + 0.7), trimMat);
    cornice.position.y = wallH - 0.8;
    inner.add(cornice);
  }

  if (lintel.style === 'throne' || lintel.style === 'ceremonial') {
    const keystone = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.8, thick + 0.9), trimMat);
    keystone.position.set(0, clearH + 1.1, 0);
    inner.add(keystone);
  } else if (lintel.style === 'dungeon' || lintel.style === 'crypt') {
    for (let b = -2; b <= 2; b++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.6, 5), ironMat);
      spike.rotation.x = Math.PI;
      spike.position.set(b * Math.min(3.5, spanLen * 0.16), clearH - 0.75, 0);
      inner.add(spike);
    }
  }

  group.add(inner);
  return group;
}

// ----------------------------------------------------
// Suspended Wrought-Iron Ring Chandelier for Tall Castle Halls
// ----------------------------------------------------
function createHangingIronChandelierMesh(
  ironMat: THREE.Material,
  glowTex: THREE.Texture,
  dropLen = 14
): { group: THREE.Group; flames: THREE.Mesh[] } {
  const group = new THREE.Group();
  const flames: THREE.Mesh[] = [];

  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, dropLen, 6), ironMat);
  chain.position.y = dropLen * 0.5;
  group.add(chain);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.24, 8, 24), ironMat);
  ring.rotation.x = Math.PI / 2;
  group.add(ring);

  const waxMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.4 });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffedd5 });
  const count = 8;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const cx = Math.cos(a) * 4.4;
    const cz = Math.sin(a) * 4.4;
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.4, 5), ironMat);
    spoke.rotation.z = Math.PI / 2;
    spoke.rotation.y = -a;
    spoke.position.set(cx * 0.5, 0, cz * 0.5);
    group.add(spoke);

    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.9, 6), waxMat);
    candle.position.set(cx, 0.5, cz);
    group.add(candle);

    const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), flameMat);
    flame.position.set(cx, 1.15, cz);
    flame.scale.set(0.8, 1.6, 0.8);
    group.add(flame);
    flames.push(flame);

    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffaa3b,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    glow.position.set(cx, 1.2, cz);
    glow.scale.set(3.2, 3.2, 1);
    group.add(glow);
  }

  return { group, flames };
}

// ----------------------------------------------------
// Singleton Shared Geometries & Materials for Pooled Projectiles
// Zero memory allocation & zero GC spikes during combat!
// ----------------------------------------------------
const projSphereGeo = new THREE.SphereGeometry(0.72, 14, 14);
const projOuterShellGeo = new THREE.SphereGeometry(1.05, 12, 12);
const projConeGeo = new THREE.ConeGeometry(0.55, 1.6, 8);
const projSpearGeo = new THREE.ConeGeometry(0.48, 2.2, 6);
const projTorusGeo = new THREE.TorusGeometry(0.85, 0.12, 6, 16);
const projOctaGeo = new THREE.OctahedronGeometry(0.8, 0);
const projSparkBoxGeo = new THREE.BoxGeometry(0.15, 0.15, 2.0);
const projVortexGeo = new THREE.ConeGeometry(0.9, 1.8, 8, 1, true);
const projSmallBubbleGeo = new THREE.SphereGeometry(0.3, 8, 8);

// Dedicated High-Fidelity Fireball Geometries (Pre-aligned along flight vector Z)
const projFireCoreGeo = new THREE.SphereGeometry(0.75, 16, 16);
const projFireCoronaGeo = new THREE.IcosahedronGeometry(1.12, 1);
const projFireTailGeo = new THREE.ConeGeometry(0.78, 3.4, 16);
projFireTailGeo.rotateX(-Math.PI / 2);
projFireTailGeo.translate(0, 0, -1.7); // Base at z=0, apex trailing behind at z=-3.4

const projFireInnerTailGeo = new THREE.ConeGeometry(0.52, 2.4, 14);
projFireInnerTailGeo.rotateX(-Math.PI / 2);
projFireInnerTailGeo.translate(0, 0, -1.2); // Core plume trailing at z=-2.4

const projFireTorus1Geo = new THREE.TorusGeometry(1.0, 0.12, 8, 20);
const projFireTorus2Geo = new THREE.TorusGeometry(1.22, 0.08, 8, 20);
const projFireEmberGeo = new THREE.SphereGeometry(0.22, 8, 8);

// Incandescent white-gold fireball core
const fireCoreMat = new THREE.MeshBasicMaterial({
  color: 0xfffae0
});

// Boiling solar mantle
const fireCoronaMat = new THREE.MeshStandardMaterial({
  color: 0xff3b00,
  emissive: 0xff4500,
  emissiveIntensity: 3.4,
  roughness: 0.25,
  metalness: 0.1,
  transparent: true,
  opacity: 0.86
});

// Aerodynamic outer comet flame tail
const fireTailMat = new THREE.MeshBasicMaterial({
  color: 0xff4400,
  transparent: true,
  opacity: 0.80,
  blending: THREE.AdditiveBlending,
  depthWrite: false
});

// Luminous golden inner tail
const fireTailInnerMat = new THREE.MeshBasicMaterial({
  color: 0xfde047,
  transparent: true,
  opacity: 0.92,
  blending: THREE.AdditiveBlending,
  depthWrite: false
});

// Spiraling flame ribbons
const fireRingMat = new THREE.MeshBasicMaterial({
  color: 0xfbbf24,
  transparent: true,
  opacity: 0.85,
  blending: THREE.AdditiveBlending,
  depthWrite: false
});

// Trailing embers
const fireEmberMat = new THREE.MeshBasicMaterial({
  color: 0xff9900,
  transparent: true,
  opacity: 0.95,
  blending: THREE.AdditiveBlending,
  depthWrite: false
});

const iceSpearMat = new THREE.MeshPhysicalMaterial({
  color: 0x67e8f9,
  emissive: 0x06b6d4,
  emissiveIntensity: 1.5,
  roughness: 0.05,
  metalness: 0.1,
  clearcoat: 1.0,
  transparent: true,
  opacity: 0.92
});
const iceRingMat = new THREE.MeshBasicMaterial({ color: 0xe0f7ff });

const lightningBoltMat = new THREE.MeshStandardMaterial({
  color: 0xfacc15,
  emissive: 0xeab308,
  emissiveIntensity: 4.5,
  roughness: 0.0
});
const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

const windVortexMat = new THREE.MeshBasicMaterial({
  color: 0x34d399,
  wireframe: true,
  transparent: true,
  opacity: 0.75
});
const windRingMat = new THREE.MeshBasicMaterial({ color: 0xa7f3d0 });

const poisonCoreMat = new THREE.MeshStandardMaterial({
  color: 0x84cc16,
  emissive: 0x4d7c0f,
  emissiveIntensity: 2.2,
  roughness: 0.2
});
const poisonBubbleMat = new THREE.MeshBasicMaterial({
  color: 0xa3e635,
  transparent: true,
  opacity: 0.85
});

const arcaneCoreMat = new THREE.MeshPhysicalMaterial({
  color: 0xc084fc,
  emissive: 0x7c3aed,
  emissiveIntensity: 3.0,
  roughness: 0.1,
  clearcoat: 1.0
});
const arcaneRingMat = new THREE.MeshBasicMaterial({ color: 0xf3e8ff });

export interface TextSlot {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  texture: THREE.CanvasTexture;
  sprite: THREE.Sprite;
  active: boolean;
  pos: THREE.Vector3;
  vy: number;
  life: number;
  maxLife: number;
}

export interface FloatingText3D {
  mesh: THREE.Sprite;
  pos: THREE.Vector3;
  vy: number;
  life: number;
  maxLife: number;
}

export type CameraMode = 'free' | 'cinematic' | 'isometric' | 'portrait' | 'first_person';

// Angle interpolation that takes the shortest circular path (never 360-degree spins across +/- PI)
export function lerpAngle(current: number, target: number, t: number): number {
  let diff = (target - current) % (Math.PI * 2);
  if (diff < -Math.PI) diff += Math.PI * 2;
  if (diff > Math.PI) diff -= Math.PI * 2;
  return current + diff * t;
}

export class ThreeBattleScene {
  public canvas: HTMLCanvasElement;
  public renderer: THREE.WebGLRenderer;
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  public cameraMode: CameraMode = 'free';
  public targetLock = false;
  private enemyWasHidden = true;
  private currentLockTargetPos: THREE.Vector3 | null = null;
  public mouseX = 0;
  public mouseY = 0;
  public mouseSensitivity = 1.0;
  public touchCameraSensitivity = 1.1;
  public isPointerLocked = false;
  public onShoot?: (aimDir?: { x: number; y: number; z: number }, origin3d?: { x: number; y: number; z: number }) => void;
  public onBlock?: (blocking: boolean) => void;
  public onMelee?: () => void;

  // Adaptive Quality & Off-Hand Torch State
  private qualityPreference: QualityPreference = 'auto';
  public qualityConfig: ResolvedQualityConfig = resolveQualityConfig('auto');
  public playerTorchLit = true;
  private touchCamId: number | null = null;

  // Combat Impact Recoil, FPV Melee & Metallic Sparks Pool
  private recoilPitch = 0;
  private recoilYaw = 0;
  private recoilRoll = 0;
  private recoilZ = 0;
  private playerFootstepStep = -1;
  private sparkPool: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    active: boolean;
    vx: number;
    vy: number;
    vz: number;
    life: number;
    maxLife: number;
  }> = [];

  // Skyrim First-Person Mode Hands Rig (Right Staff + Left Torch)
  public fpvHandsGroup!: THREE.Group;
  private fpvLeftHand!: THREE.Group;
  private fpvRightHand!: THREE.Group;
  private fpvLeftRune!: THREE.Mesh;
  private fpvRightRune!: THREE.Mesh;
  private fpvLeftSpellGlow!: THREE.Mesh;
  private fpvRightSpellGlow!: THREE.Mesh;
  private fpvRightSpellRing!: THREE.Mesh;
  private fpvSpellLight!: THREE.PointLight;
  private fpvWardShield!: THREE.Group;
  private fpvWardRing!: THREE.Mesh;
  private fpvLeftTorch?: { group: THREE.Group; flame: THREE.Mesh; outerFlame: THREE.Mesh; glow: THREE.Sprite; coals: THREE.Mesh };
  private fpvRightStaff?: { group: THREE.Group; gem: THREE.Mesh; ring: THREE.Mesh; glow: THREE.Sprite };
  private fpvRightSword?: THREE.Group;
  private playerStaffTilt = 0;
  private fpvStaffTilt = 0;

  // Scene Groups
  private arenaGroup!: THREE.Group;
  private projectileGroup!: THREE.Group;
  private lootGroup!: THREE.Group;
  private corpseGroup!: THREE.Group;
  private dropGroup!: THREE.Group;
  private vfxGroup!: THREE.Group;
  private textGroup!: THREE.Group;
  private ambientParticles!: THREE.Points;
  private dustEmberPoints!: THREE.Points;

  // Wizard & Pet Rigs
  public playerRig!: WizardRig;
  public enemyRig!: WizardRig;
  private petRig: PetRig | null = null;
  private activePetType = '';

  // Arena & Props
  private runeFloorMesh!: THREE.Mesh;
  private innerRuneMesh!: THREE.Mesh;
  private platformMesh!: THREE.Mesh;
  private skyGroup!: THREE.Group;
  private skyCanvas?: HTMLCanvasElement;
  private skyTex?: THREE.CanvasTexture;
  private mountainCanvas?: HTMLCanvasElement;
  private mountainTex?: THREE.CanvasTexture;
  private monolithRunes: THREE.MeshStandardMaterial[] = [];
  private monolithApexes: THREE.MeshPhysicalMaterial[] = [];
  private zodiacRing!: THREE.Mesh;
  private starsObj!: THREE.Points;
  private updateMonoliths!: (time: number) => void;
  public glowTexture!: THREE.CanvasTexture;
  private hangingCages: THREE.Group[] = [];
  private coverPillars: CoverPillar3D[] = [];
  private manaCrystals: ManaCrystal3D[] = [];
  private brazierLights: THREE.PointLight[] = [];
  private wallTorchLights: THREE.PointLight[] = [];
  public breakableProps: BreakableProp3D[] = [];
  private chandelierLight?: THREE.PointLight;
  private platformMat?: THREE.MeshStandardMaterial;
  private altarVisual?: SteppedAltarVisual;
  private altarLectern?: AltarLecternVisual;
  private tombSpawnLids: TombSpawnLidVisual[] = [];
  private floorTrapVisuals: FloorTrapVisual[] = [];
  private explosiveBarrelVisuals: ExplosiveBarrelVisual[] = [];
  private interactiveChests: Array<{ id: number; mesh: THREE.Group; lidPivot: THREE.Group; shimmer: THREE.Sprite }> = [];
  private secretDoorVisuals: Array<{
    secretId: string;
    group: THREE.Group;
    pillarIndex: number;
    baseX: number;
    baseZ: number;
    slideDx: number;
    slideDz: number;
    progress: number;
  }> = [];
  private secretSwitchVisuals: Array<{
    secretId: string;
    brick: THREE.Mesh;
    glow: THREE.Sprite;
    pushDirX: number;
    pushDirZ: number;
  }> = [];
  private ayleidCrystalVisuals: Array<{
    id: string;
    kind: 'welkynd' | 'varla';
    crystal: THREE.Mesh;
    halo: THREE.Sprite;
    mat: THREE.MeshStandardMaterial;
  }> = [];
  private pendulumTrapVisuals: Array<{
    id: string;
    pivot: THREE.Group;
    axis: 'x' | 'z';
    halfSpan: number;
    periodSec: number;
    phaseOffset: number;
    armLen: number;
  }> = [];
  private fallenCorpseMeshes = new Map<number, THREE.Group>();
  private dropMeshes = new Map<number, THREE.Group>();
  private npcMageGroups: Array<{ key: string; group: THREE.Group; staffCrystal: THREE.Mesh; halo: THREE.Sprite; baseRotY: number }> = [];
  private waterSurfaceMesh?: THREE.Mesh;
  private freeWorldWildlife: Array<{
    kind: 'rabbit' | 'bird' | 'deer';
    group: THREE.Group;
    baseX: number;
    baseZ: number;
    phase: number;
    radius: number;
    speed: number;
  }> = [];
  private mainTombOpen = false;
  private mainTombLidSlide = 0;
  private mainTombLidMesh: THREE.Object3D | null = null;
  private mainTombGlowSprite: THREE.Sprite | null = null;
  private mainTombInteriorMat: THREE.MeshStandardMaterial | null = null;
  private mainTombBeamGroup: THREE.Group | null = null;
  private mainTombBeamLight: THREE.PointLight | null = null;
  private mainTombSpiritGroup: THREE.Group | null = null;
  private mainTombSpiritStartTime = -1;
  private mainTombSpiritDone = false;
  private enlightenmentBeamGroup?: THREE.Group;
  private enlightenmentOuterMat?: THREE.MeshBasicMaterial;
  private enlightenmentInnerMat?: THREE.MeshBasicMaterial;
  private enlightenmentRingMat?: THREE.MeshBasicMaterial;
  private fireSources: Array<{ x: number; y: number; z: number }> = [];
  private fireCrackleTimer = 0.6;
  private currentParticleMode: 'snow' | 'leaves' | 'petals' | 'embers' | 'void' | 'dust' | 'stars' = 'dust';
  public currentStage = 1;

  // Castle Gate & Portcullis Transition
  public isGateOpen = false;
  private gateAnimY = 0;
  private gateTransitionTriggered = false;
  private portcullisGrateMesh: THREE.Group | null = null;
  public onGateEnter?: () => void;

  // 3D Mountain Castle Vista (Start Menu Panorama)
  public isMenuVista = false;
  private vistaGroup!: THREE.Group;
  private vistaFlags: THREE.Mesh[] = [];

  // Dynamic Organic Flame Simulation
  private dynamicFlames: {
    mesh: THREE.Object3D;
    baseScale: THREE.Vector3;
    light?: THREE.PointLight;
    baseLight: number;
    phase: number;
  }[] = [];

  // Ground & Chest-Height Aiming Reticle (Matching The Rogue straight ballistics)
  private aimReticleGroup!: THREE.Group;
  private aimOuterRing!: THREE.Mesh;
  public manualAimPos = new THREE.Vector3(0, 2.8, 0);
  private raycaster = new THREE.Raycaster();
  private mouseNDC = new THREE.Vector2(0, 0);
  private groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private aimPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -2.8); // Chest height horizontal aim plane

  // Lighting (Warm, Balanced Citadel Illumination)
  private ambientLight!: THREE.AmbientLight;
  private hemiLight!: THREE.HemisphereLight;
  private sunLight!: THREE.DirectionalLight;
  private fillLight!: THREE.DirectionalLight;
  private ultLight!: THREE.PointLight;
  private projLight1!: THREE.PointLight;
  private projLight2!: THREE.PointLight;
  private playerStaffLight!: THREE.PointLight;
  private enemyStaffLight!: THREE.PointLight;
  private handTorchLight!: THREE.PointLight;

  // Active 3D Projectiles, Pools & Texts (Zero Runtime Allocations)
  private activeProjectiles = new Map<number, THREE.Group>();
  private projectilePools = new Map<string, THREE.Group[]>();
  private activeLootChests = new Map<number, THREE.Group>();
  private lootChestPool: THREE.Group[] = [];
  private enemyRigPool = new Map<string, WizardRig[]>();
  private playerRigPool = new Map<string, WizardRig>();
  private activeSkeletons = new Map<number, SkeletonRig>();
  private skeletonFreePools = new Map<SkeletonVariant, SkeletonRig[]>();
  private textSlots: TextSlot[] = [];

  // Shattered Bone, Gear & Arcane Explosion Debris (15-20s on arena stones, then sinks into floor)
  private debrisGroup!: THREE.Group;
  private debrisPieces: Array<{
    mesh: THREE.Object3D;
    vx: number;
    vy: number;
    vz: number;
    rx: number;
    ry: number;
    rz: number;
    restY: number;
    settled: boolean;
    age: number;
    life: number;
    flatOnSettle: boolean;
    baseScale: number;
  }> = [];
  private debrisAssets: {
    boneMat: THREE.MeshStandardMaterial;
    darkBoneMat: THREE.MeshStandardMaterial;
    ironMat: THREE.MeshStandardMaterial;
    steelMat: THREE.MeshStandardMaterial;
    woodMat: THREE.MeshStandardMaterial;
    brassMat: THREE.MeshStandardMaterial;
    necroClothMat: THREE.MeshStandardMaterial;
    fletchMat: THREE.MeshStandardMaterial;
    arcaneMat: THREE.MeshStandardMaterial;
    crimsonMat: THREE.MeshStandardMaterial;
    skullGeo: THREE.SphereGeometry;
    jawGeo: THREE.BoxGeometry;
    ribGeo: THREE.CylinderGeometry;
    longBoneGeo: THREE.CylinderGeometry;
    jointKnobGeo: THREE.SphereGeometry;
    swordBladeGeo: THREE.BoxGeometry;
    shieldGeo: THREE.CylinderGeometry;
    axeShaftGeo: THREE.CylinderGeometry;
    axeHeadGeo: THREE.BoxGeometry;
    helmGeo: THREE.SphereGeometry;
    crossbowBodyGeo: THREE.BoxGeometry;
    xbowProdGeo: THREE.BoxGeometry;
    quiverGeo: THREE.CylinderGeometry;
    swordGuardGeo: THREE.BoxGeometry;
    staffOrbGeo: THREE.OctahedronGeometry;
    shardGeo: THREE.TetrahedronGeometry;
  } | null = null;

  // Defeated Archmage / Boss Collapse & Persistence State
  private lastSyncTime = 0;
  private enemyCollapseTriggered = false;
  private enemyCollapseProgress = 0;
  private enemyCorpseTimer = 0;
  private enemyCollapseDir = 1;
  private suppressShatterOnClear = false;

  // Shockwave Pool for High-Impact Spells & Impacts
  private shockwavePool: THREE.Mesh[] = [];
  private activeShockwaves: { mesh: THREE.Mesh; scale: number; maxScale: number; alpha: number }[] = [];

  // Camera Orbit Controls (360° Smooth Mouse Orbit like 3D Dinos)
  public cameraControl = {
    yaw: Math.PI * 0.5,
    pitch: 0.18,
    distance: 18,
    minDist: 3.5,
    maxDist: 55,
    minPitch: -0.25,
    maxPitch: 1.35,
    isDragging: false,
    lastX: 0,
    lastY: 0,
    hasPointerPos: false,
    dragged: false
  };

  private currentCamPos = new THREE.Vector3(0, 9, 24);
  private currentCamTarget = new THREE.Vector3(0, 2.8, 0);

  // Expansive 3D Battle Arena Bounds (Radius 75 units!)
  public readonly ARENA_RADIUS = 75;
  private isDisposed = false;
  private isContextLost = false;
  public isInitialized = false;
  public onContextLost?: () => void;
  public onContextRestored?: () => void;
  private handleContextLostBound?: (e: Event) => void;
  private handleContextRestoredBound?: () => void;
  private clock = new THREE.Clock();
  private cachedLocId = -1;
  private dashCooldown = 0;

  constructor(canvas: HTMLCanvasElement, initialSave?: GameSave, options?: { deferInit?: boolean }) {
    this.canvas = canvas;
    this.currentStage = initialSave?.castleStage || 1;
    this.qualityPreference = loadQualityPreference();
    this.qualityConfig = resolveQualityConfig(this.qualityPreference);
    setProceduralTextureResolution(this.qualityConfig.textureResolution);

    // 1. WebGL Renderer with Hardware-Adaptive Quality Profile
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: this.qualityConfig.antialias,
      alpha: false,
      powerPreference: 'high-performance'
    });
    this.renderer.setClearColor(0x0b0e14, 1.0);
    this.renderer.setPixelRatio(this.qualityConfig.pixelRatio);
    this.renderer.setSize(canvas.clientWidth || window.innerWidth || 1280, canvas.clientHeight || window.innerHeight || 720, false);
    this.renderer.shadowMap.enabled = this.qualityConfig.shadowMapEnabled;
    this.renderer.shadowMap.type = this.qualityConfig.tier === 'high' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.24;

    this.handleContextLostBound = (e: Event) => {
      e.preventDefault();
      this.isContextLost = true;
      this.onContextLost?.();
    };
    this.handleContextRestoredBound = () => {
      this.isContextLost = false;
      const w = this.canvas.clientWidth || window.innerWidth || 1280;
      const h = this.canvas.clientHeight || window.innerHeight || 720;
      this.resize(w, h);
      this.onContextRestored?.();
    };
    canvas.addEventListener('webglcontextlost', this.handleContextLostBound, false);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestoredBound, false);

    // 2. Scene & Subterranean Crypt Fog
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x10131c, 0.0075);

    const aspect = (canvas.clientWidth || window.innerWidth || 1280) / (canvas.clientHeight || window.innerHeight || 720);
    this.camera = new THREE.PerspectiveCamera(52, aspect, 0.1, 400);
    this.camera.position.set(0, 9, 24);

    // Core lightweight containers & pointer controls
    this.setupPointerControls();
    this.projectileGroup = new THREE.Group();
    this.scene.add(this.projectileGroup);
    this.lootGroup = new THREE.Group();
    this.scene.add(this.lootGroup);
    this.corpseGroup = new THREE.Group();
    this.scene.add(this.corpseGroup);
    this.dropGroup = new THREE.Group();
    this.scene.add(this.dropGroup);
    this.vfxGroup = new THREE.Group();
    this.scene.add(this.vfxGroup);
    this.textGroup = new THREE.Group();
    this.scene.add(this.textGroup);

    if (!options?.deferInit) {
      this.initLighting();
      this.initArena();
      this.initAimReticle();
      this.initParticles();
      this.initTextPool();
      this.initShockwavePool();
      this.initSparkPool();
      this.initFPVHands();
      this.prewarmShaders(initialSave);
      this.isInitialized = true;
    }
  }

  public getQualityPreference(): QualityPreference {
    return this.qualityPreference;
  }

  public setGraphicsQuality(pref: QualityPreference): void {
    this.qualityPreference = pref;
    saveQualityPreference(pref);
    this.qualityConfig = resolveQualityConfig(pref);
    if (!this.renderer || this.isDisposed) return;

    this.renderer.setPixelRatio(this.qualityConfig.pixelRatio);
    this.renderer.shadowMap.enabled = this.qualityConfig.shadowMapEnabled;
    this.renderer.shadowMap.type = this.qualityConfig.tier === 'high' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;

    if (this.sunLight) {
      this.sunLight.castShadow = this.qualityConfig.shadowMapEnabled;
      const newSize = this.qualityConfig.shadowMapSize;
      if (this.sunLight.shadow.mapSize.width !== newSize) {
        this.sunLight.shadow.mapSize.set(newSize, newSize);
        if (this.sunLight.shadow.map) {
          this.sunLight.shadow.map.dispose();
          (this.sunLight.shadow as any).map = null;
        }
      }
    }
    if (this.handTorchLight) {
      this.handTorchLight.castShadow = this.playerTorchLit && this.qualityConfig.shadowMapEnabled && this.qualityConfig.tier !== 'low';
    }

    const w = this.canvas.clientWidth || window.innerWidth || 1280;
    const h = this.canvas.clientHeight || window.innerHeight || 720;
    this.resize(w, h);
  }

  public setPlayerTorchLit(lit: boolean): void {
    this.playerTorchLit = lit;
  }

  public async initAsync(
    initialSave?: GameSave,
    onProgress?: (progress: number, stage: string) => void
  ): Promise<void> {
    if (this.isDisposed || this.isInitialized) return;

    const yieldFrame = () => new Promise<void>((resolve) => window.setTimeout(resolve, 0));

    onProgress?.(20, t('loadingStageArena'));
    await yieldFrame();
    if (this.isDisposed) return;

    setProceduralTextureResolution(this.qualityConfig.textureResolution);
    this.initLighting();
    this.initAimReticle();
    this.initParticles();

    this.glowTexture = createRadialGlowTexture();
    this.glowTexture.userData.cached = true;
    createAuthenticMedievalStoneTexture();
    createMedievalStoneBumpMap();
    createMedievalStoneRoughnessMap();
    createSunkenOssuaryPavementTexture();
    createDarkOakWoodTexture();

    onProgress?.(62, t('loadingStageCitadel'));
    await yieldFrame();
    if (this.isDisposed) return;

    this.initArena();
    this.initTextPool();
    this.initShockwavePool();
    this.initSparkPool();
    this.initFPVHands();
    this.prewarmShaders(initialSave, true);

    this.setMenuVista(this.isMenuVista);
    this.isInitialized = true;
    onProgress?.(100, t('loadingStageReady'));

    // Warm shader pipelines asynchronously right after initialization completes
    window.setTimeout(() => {
      if (this.isDisposed) return;
      try {
        this.renderer.compile(this.scene, this.camera);
      } catch (e) {
        console.warn('WebGL renderer precompile note:', e);
      }
    }, 40);
  }

  // ----------------------------------------------------
  // Warm Balanced Torchlit Cathedral Illumination
  // ----------------------------------------------------
  private initLighting() {
    this.ambientLight = new THREE.AmbientLight(0x3a2e28, 0.88);
    this.scene.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight(0x524b5c, 0x241914, 0.92);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xcbd5e1, 1.48);
    this.sunLight.position.set(45, 80, -60);
    this.sunLight.castShadow = this.qualityConfig.shadowMapEnabled;
    this.sunLight.shadow.mapSize.width = this.qualityConfig.shadowMapSize;
    this.sunLight.shadow.mapSize.height = this.qualityConfig.shadowMapSize;
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 420;
    this.sunLight.shadow.camera.left = -195;
    this.sunLight.shadow.camera.right = 195;
    this.sunLight.shadow.camera.top = 195;
    this.sunLight.shadow.camera.bottom = -195;
    this.sunLight.shadow.bias = -0.0004;
    this.scene.add(this.sunLight);

    this.fillLight = new THREE.DirectionalLight(0x64748b, 0.78);
    this.fillLight.position.set(-35, 45, 35);
    this.scene.add(this.fillLight);

    const rimLight = new THREE.DirectionalLight(0xfbbf24, 0.95);
    rimLight.position.set(0, 28, -55);
    this.scene.add(rimLight);

    this.ultLight = new THREE.PointLight(0xfbbf24, 0, 110);
    this.ultLight.position.set(0, 18, 0);
    this.scene.add(this.ultLight);

    // Dynamic pooled projectile lights (Resident lights, 0 shader recompiles!)
    this.projLight1 = new THREE.PointLight(0xfbbf24, 0, 24);
    this.scene.add(this.projLight1);

    this.projLight2 = new THREE.PointLight(0x38bdf8, 0, 24);
    this.scene.add(this.projLight2);

    // Dedicated persistent staff & off-hand torch lights (constant WebGL light count)
    this.playerStaffLight = new THREE.PointLight(0x38bdf8, 2.6, 20);
    this.scene.add(this.playerStaffLight);

    this.enemyStaffLight = new THREE.PointLight(0xf97316, 0, 18);
    this.scene.add(this.enemyStaffLight);

    this.handTorchLight = new THREE.PointLight(0xff9e3d, 3.8, 38, 1.3);
    this.handTorchLight.castShadow = this.qualityConfig.shadowMapEnabled && this.qualityConfig.tier !== 'low';
    this.handTorchLight.shadow.mapSize.set(512, 512);
    this.handTorchLight.shadow.camera.near = 0.45;
    this.handTorchLight.shadow.camera.far = 32;
    this.handTorchLight.shadow.bias = -0.0025;
    this.handTorchLight.shadow.normalBias = 0.04;
    this.scene.add(this.handTorchLight);
  }

  // ----------------------------------------------------
  // Multi-Stage Arena Shell (Castle Halls 1-4 + Stage 5 Valley of Myrtana)
  // ----------------------------------------------------
  private initArena() {
    this.glowTexture = createRadialGlowTexture();
    this.glowTexture.userData.cached = true;
    this.arenaGroup = new THREE.Group();
    this.debrisGroup = new THREE.Group();
    this.scene.add(this.debrisGroup);

    const initialLoc = LOCATIONS[this.cachedLocId >= 0 ? this.cachedLocId : 0] || LOCATIONS[0];
    const sky = createCelestialSkyDome(initialLoc);
    this.skyGroup = sky.group;
    this.skyGroup.visible = false;
    this.zodiacRing = sky.zodiacRing;
    this.starsObj = sky.stars;
    this.skyCanvas = sky.skyCanvas;
    this.skyTex = sky.skyTex;
    this.mountainCanvas = sky.mountainCanvas;
    this.mountainTex = sky.mountainTex;
    this.scene.add(this.skyGroup);

    const monoliths = createFloatingMonoliths();
    monoliths.group.visible = false;
    this.updateMonoliths = monoliths.update;
    this.monolithRunes = monoliths.runeMats;
    this.monolithApexes = monoliths.apexMats;
    this.scene.add(monoliths.group);

    // 3D Mountain Peak Castle Citadel Vista (Start Menu Panorama)
    const vistaStoneTex = createAuthenticMedievalStoneTexture().clone();
    vistaStoneTex.userData = { cached: false };
    vistaStoneTex.repeat.set(1.5, 0.5);
    vistaStoneTex.needsUpdate = true;
    const vistaBumpTex = createMedievalStoneBumpMap().clone();
    vistaBumpTex.userData = { cached: false };
    vistaBumpTex.repeat.set(1.5, 0.5);
    vistaBumpTex.needsUpdate = true;
    const vistaWoodTex = createDarkOakWoodTexture();
    const vista = createMountainCastleVistaGroup(vistaStoneTex, vistaBumpTex, vistaWoodTex);
    this.vistaGroup = vista.group;
    this.vistaFlags = vista.flags;
    this.vistaGroup.position.set(0, 0, -260);
    this.vistaGroup.visible = this.isMenuVista;
    this.scene.add(this.vistaGroup);

    // Invisible placeholders to preserve rotation updates without rendering circular rings
    this.runeFloorMesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial());
    this.runeFloorMesh.visible = false;
    this.innerRuneMesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial());
    this.innerRuneMesh.visible = false;

    // Prebuilt Enlightenment Level-Up Heavenly Pillar Group
    const beamGrp = new THREE.Group();
    const outerBeamMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const innerBeamMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const ringBeamMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const outerBeam = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.45, 44, 24, 1, true), outerBeamMat);
    outerBeam.position.y = 22;
    beamGrp.add(outerBeam);
    const innerBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.95, 44, 16, 1, true), innerBeamMat);
    innerBeam.position.y = 22;
    beamGrp.add(innerBeam);
    const ringMesh = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.4, 36), ringBeamMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.22;
    beamGrp.add(ringMesh);
    beamGrp.visible = false;
    this.enlightenmentBeamGroup = beamGrp;
    this.enlightenmentOuterMat = outerBeamMat;
    this.enlightenmentInnerMat = innerBeamMat;
    this.enlightenmentRingMat = ringBeamMat;
    this.scene.add(beamGrp);

    this.scene.add(this.arenaGroup);
    this.buildStageArena(this.currentStage);
    this.applyStageAtmosphere(this.currentStage);
  }

  public rebuildStage(stage: number, _save?: GameSave): void {
    if (this.isDisposed || !this.arenaGroup) return;
    this.currentStage = Math.max(1, Math.min(5, Math.round(stage || 1)));

    while (this.arenaGroup.children.length > 0) {
      const child = this.arenaGroup.children[0];
      this.arenaGroup.remove(child);
      disposeHierarchy(child);
    }

    this.coverPillars = [];
    this.manaCrystals = [];
    this.brazierLights = [];
    this.wallTorchLights = [];
    this.breakableProps = [];
    this.tombSpawnLids = [];
    this.floorTrapVisuals = [];
    this.explosiveBarrelVisuals = [];
    this.interactiveChests = [];
    this.secretDoorVisuals = [];
    this.secretSwitchVisuals = [];
    this.ayleidCrystalVisuals = [];
    this.pendulumTrapVisuals = [];
    this.npcMageGroups = [];
    this.dynamicFlames = [];
    this.fireSources = [];
    this.hangingCages = [];
    this.freeWorldWildlife = [];
    this.chandelierLight = undefined;
    this.platformMat = undefined;
    this.altarVisual = undefined;
    this.altarLectern = undefined;
    this.waterSurfaceMesh = undefined;
    this.mainTombLidMesh = null;
    this.mainTombGlowSprite = null;
    this.mainTombInteriorMat = null;
    this.mainTombBeamGroup = null;
    this.mainTombBeamLight = null;
    this.mainTombSpiritGroup = null;
    this.mainTombSpiritStartTime = -1;
    this.mainTombSpiritDone = false;
    this.portcullisGrateMesh = null;
    this.isGateOpen = false;
    this.gateAnimY = 0;
    this.gateTransitionTriggered = false;
    this.mainTombOpen = false;
    this.mainTombLidSlide = 0;
    this.cachedLocId = -1;

    this.clearBattleRemains();
    this.buildStageArena(this.currentStage);
    this.arenaGroup.visible = !this.isMenuVista;
    this.applyStageAtmosphere(this.currentStage);

    if (!this.isMenuVista && this.cameraControl) {
      this.cameraControl.yaw = this.currentStage >= 5 ? Math.PI : Math.PI * 0.5;
    }

    // Pre-warm shaders for tomb beam & guardian spirit so unlocking triggers zero hitch
    if (!this.isMenuVista) {
      const beamObj = this.mainTombBeamGroup as THREE.Object3D | null;
      const spiritObj = this.mainTombSpiritGroup as THREE.Object3D | null;
      const beamVis = beamObj ? beamObj.visible : false;
      const spiritVis = spiritObj ? spiritObj.visible : false;
      if (beamObj) beamObj.visible = true;
      if (spiritObj) spiritObj.visible = true;
      try {
        this.renderer.compile(this.scene, this.camera);
      } catch {
        // ignore WebGL precompile warnings
      }
      if (beamObj) beamObj.visible = beamVis;
      if (spiritObj) spiritObj.visible = spiritVis;
    }
  }

  private buildStageArena(stage: number) {
    if (stage >= 5) {
      this.buildFreeWorldArena();
    } else {
      this.buildCastleHallArena(stage);
    }
  }

  private applyStageAtmosphere(stage: number) {
    const meta = CASTLE_STAGE_META[stage] || CASTLE_STAGE_META[1];
    const isOutdoor = Boolean(meta.isOutdoor);

    if (this.camera) {
      this.camera.far = isOutdoor ? 620 : 400;
      this.camera.updateProjectionMatrix();
    }

    if (this.skyGroup) {
      this.skyGroup.visible = isOutdoor;
      if (this.skyGroup.children[1]) {
        this.skyGroup.children[1].visible = !isOutdoor;
      }
    }
    if (this.starsObj) this.starsObj.visible = !isOutdoor;
    if (this.zodiacRing) this.zodiacRing.visible = !isOutdoor;

    if (isOutdoor) {
      this.currentParticleMode = 'leaves';
      this.renderer.setClearColor(0x9bd4ed, 1.0);
    } else {
      this.currentParticleMode = stage === 1 ? 'dust' : stage === 2 ? 'void' : 'embers';
      this.renderer.setClearColor(new THREE.Color(meta.fogColor), 1.0);
    }

    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setStyle(meta.fogColor);
      this.scene.fog.density = meta.fogDensity;
    } else if (this.scene.fog && (this.scene.fog as THREE.Fog).color) {
      (this.scene.fog as THREE.Fog).color.setStyle(meta.fogColor);
    }

    if (this.skyCanvas && this.skyTex) {
      drawLocationSkyCanvas(this.skyCanvas, this.skyTex, LOCATIONS[0], isOutdoor);
    }
    if (this.mountainCanvas && this.mountainTex) {
      drawLocationMountainCanvas(this.mountainCanvas, this.mountainTex, LOCATIONS[0], isOutdoor);
    }

    if (this.ambientLight) {
      this.ambientLight.color.setStyle(meta.ambientColor);
      this.ambientLight.intensity = meta.ambientIntensity;
    }
    if (this.hemiLight) {
      this.hemiLight.color.setStyle(meta.hemiSky);
      this.hemiLight.groundColor.setStyle(meta.hemiGround);
      this.hemiLight.intensity = meta.hemiIntensity;
    }
    if (this.sunLight) {
      this.sunLight.color.setStyle(meta.sunColor);
      this.sunLight.intensity = meta.sunIntensity;
      const sBound = isOutdoor ? 155 : 195;
      this.sunLight.shadow.camera.left = -sBound;
      this.sunLight.shadow.camera.right = sBound;
      this.sunLight.shadow.camera.top = sBound;
      this.sunLight.shadow.camera.bottom = -sBound;
      this.sunLight.shadow.camera.far = 420;
      this.sunLight.shadow.camera.updateProjectionMatrix();
    }
    if (this.fillLight) {
      this.fillLight.color.setStyle(meta.fillColor);
      this.fillLight.intensity = meta.fillIntensity;
    }

    if (this.chandelierLight) {
      this.chandelierLight.color.setStyle(meta.torchColor);
      this.chandelierLight.intensity = meta.torchIntensity + (stage === 2 ? 0.6 : stage >= 4 ? 0.8 : 0.2);
    }
    for (let i = 0; i < this.brazierLights.length; i++) {
      this.brazierLights[i].color.setStyle(meta.torchColor);
      this.brazierLights[i].intensity = meta.torchIntensity * 0.72;
    }
    for (let i = 0; i < this.wallTorchLights.length; i++) {
      this.wallTorchLights[i].color.setStyle(meta.torchColor);
      this.wallTorchLights[i].intensity = meta.torchIntensity;
    }

    if (this.ambientParticles) {
      const pMat = this.ambientParticles.material as THREE.PointsMaterial;
      if (isOutdoor) {
        pMat.color.setHex(0xd9f99d);
        pMat.size = 0.32;
        pMat.opacity = 0.72;
      } else {
        pMat.color.setStyle(meta.accentHex);
        pMat.size = stage === 1 ? 0.20 : 0.28;
        pMat.opacity = stage === 1 ? 0.45 : 0.78;
      }
    }
  }

  private buildCastleHallArena(stage: number) {
    const stageMeta = CASTLE_STAGE_META[stage] || CASTLE_STAGE_META[1];
    const shape = stageMeta.shape;
    const stageAccentCol = new THREE.Color(stageMeta.accentHex);
    const wallH = stageMeta.ceilingHeight;
    const gatePos = getStageNorthGatePos(stage);
    const isGrandHall = hasStageAltar(stage);

    // 1. Sub-foundation slab & 1.7x Giant Multi-Room Keep Floors (Dungeon Stone vs Ceremonial Flagstones)
    const maxAniso = Math.min(8, this.renderer?.capabilities?.getMaxAnisotropy?.() || 1);
    const pavementTex = createSunkenOssuaryPavementTexture();
    pavementTex.repeat.set(5.2, 5.2);
    pavementTex.anisotropy = maxAniso;
    const floorTintCol = new THREE.Color(stageMeta.floorTint);
    const stoneMat = new THREE.MeshStandardMaterial({
      map: pavementTex,
      color: new THREE.Color(0xffffff).lerp(floorTintCol, shape === 'cave' ? 0.56 : 0.34),
      roughness: shape === 'cave' ? 0.94 : 0.58,
      metalness: shape === 'cave' ? 0.04 : 0.14
    });
    this.platformMat = stoneMat;

    const roughFloorTex = createRoughDungeonStoneTexture();
    roughFloorTex.repeat.set(3.5, 3.5);
    roughFloorTex.anisotropy = maxAniso;
    const dungeonFloorMat = new THREE.MeshStandardMaterial({
      map: roughFloorTex,
      color: new THREE.Color(0x525760).lerp(floorTintCol, 0.35),
      roughness: 0.94,
      metalness: 0.04
    });

    const ceremFloorTex = createCeremonialAshlarLimestoneTexture();
    ceremFloorTex.repeat.set(4.5, 4.5);
    ceremFloorTex.anisotropy = maxAniso;
    const throneFloorMat = new THREE.MeshStandardMaterial({
      map: ceremFloorTex,
      color: new THREE.Color(0xd8cfc2).lerp(floorTintCol, 0.22),
      roughness: 0.52,
      metalness: 0.12
    });

    const subSlab = new THREE.Mesh(
      new THREE.BoxGeometry(430, 0.8, 430),
      new THREE.MeshStandardMaterial({ color: 0x090a0e, roughness: 0.96, metalness: 0.02 })
    );
    subSlab.position.y = -6.5;
    subSlab.receiveShadow = true;
    this.arenaGroup.add(subSlab);

    const buildKeepPolyExtrudeGeo = (
      verts: Vec2XZ[],
      depth: number,
      uvScale = 0.028,
      holeRects?: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>
    ) => {
      const shape = new THREE.Shape();
      shape.moveTo(verts[0].x, -verts[0].z);
      for (let vi = 1; vi < verts.length; vi++) {
        shape.lineTo(verts[vi].x, -verts[vi].z);
      }
      shape.closePath();
      if (holeRects) {
        for (const h of holeRects) {
          const hole = new THREE.Path();
          hole.moveTo(h.minX, -h.minZ);
          hole.lineTo(h.maxX, -h.minZ);
          hole.lineTo(h.maxX, -h.maxZ);
          hole.lineTo(h.minX, -h.maxZ);
          hole.closePath();
          shape.holes.push(hole);
        }
      }
      const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
      geo.rotateX(-Math.PI / 2);
      const uv = geo.attributes.uv as THREE.BufferAttribute | undefined;
      if (uv) {
        for (let ui = 0; ui < uv.count; ui++) {
          uv.setXY(ui, uv.getX(ui) * uvScale, uv.getY(ui) * uvScale);
        }
        uv.needsUpdate = true;
      }
      geo.computeVertexNormals();
      return geo;
    };

    const getZoneVisualCenter = (zone: (typeof CASTLE_KEEP_ZONES)[number]): Vec2XZ => {
      if (zone.kind === 'rect' || zone.kind === 'circle') return { x: zone.cx, z: zone.cz };
      let sx = 0;
      let sz = 0;
      for (const v of zone.vertices) {
        sx += v.x;
        sz += v.z;
      }
      return { x: sx / zone.vertices.length, z: sz / zone.vertices.length };
    };

    for (let idx = 0; idx < CASTLE_KEEP_ZONES.length; idx++) {
      const zone = CASTLE_KEEP_ZONES[idx];
      const zFloorMat =
        zone.style === 'dungeon'
          ? dungeonFloorMat
          : zone.style === 'throne'
            ? throneFloorMat
            : stoneMat;

      if (zone.id === 'central_courtyard' && zone.kind === 'rect') {
        const rectVerts: Vec2XZ[] = [
          { x: zone.cx - zone.halfW - 0.3, z: zone.cz - zone.halfD - 0.3 },
          { x: zone.cx + zone.halfW + 0.3, z: zone.cz - zone.halfD - 0.3 },
          { x: zone.cx + zone.halfW + 0.3, z: zone.cz + zone.halfD + 0.3 },
          { x: zone.cx - zone.halfW - 0.3, z: zone.cz + zone.halfD + 0.3 }
        ];
        const geo = buildKeepPolyExtrudeGeo(rectVerts, 0.4, 0.025, [
          { minX: -20, maxX: 12, minZ: -66, maxZ: -18 }
        ]);
        const zMesh = new THREE.Mesh(geo, zFloorMat);
        zMesh.position.y = -0.4 + idx * 0.004;
        zMesh.receiveShadow = true;
        this.arenaGroup.add(zMesh);
        this.platformMesh = zMesh;
      } else if (zone.kind === 'rect') {
        const zGeo = new THREE.BoxGeometry(zone.halfW * 2 + 0.6, 0.4, zone.halfD * 2 + 0.6);
        const zMesh = new THREE.Mesh(zGeo, zFloorMat);
        zMesh.position.set(zone.cx, -0.2 + idx * 0.004, zone.cz);
        zMesh.receiveShadow = true;
        this.arenaGroup.add(zMesh);
      } else if (zone.kind === 'circle') {
        const zGeo = new THREE.CylinderGeometry(zone.r + 0.35, zone.r + 0.45, 0.4, 36);
        const zMesh = new THREE.Mesh(zGeo, zFloorMat);
        zMesh.position.set(zone.cx, -0.2 + idx * 0.004, zone.cz);
        zMesh.receiveShadow = true;
        this.arenaGroup.add(zMesh);
      } else {
        // Trim serpentine edges away from the South Sunken Pit (-3.8m) opening while keeping South Pit rim cutout clean
        let verts = zone.vertices;
        if (zone.id === 'south_serpentine_w') {
          verts = [
            { x: -58, z: 90 },
            { x: 10, z: 119 },
            { x: 10, z: 156 },
            { x: -68, z: 122 }
          ];
        } else if (zone.id === 'south_serpentine_e') {
          verts = [
            { x: 38, z: 119 },
            { x: 118, z: 82 },
            { x: 132, z: 114 },
            { x: 48, z: 152 }
          ];
        }
        const holes =
          zone.id === 'south_sunken_pit'
            ? [{ minX: 10, maxX: 38, minZ: 114, maxZ: 142 }]
            : undefined;
        const geo = buildKeepPolyExtrudeGeo(verts, 0.4, 0.025, holes);
        const zMesh = new THREE.Mesh(geo, zFloorMat);
        zMesh.position.y = -0.4 + idx * 0.004;
        zMesh.receiveShadow = true;
        this.arenaGroup.add(zMesh);
      }
    }

    // Subtle floor rune rings in Octagonal Sanctum and NW Hexagonal Oculus Rotunda
    const sanctumFloorRing = new THREE.Mesh(
      new THREE.RingGeometry(15.5, 17.6, 8),
      new THREE.MeshBasicMaterial({
        color: stage === 3 ? 0xfb923c : stage === 2 ? 0x2dd4bf : stage === 4 ? 0xc084fc : 0xf59e0b,
        transparent: true,
        opacity: stage === 1 ? 0.16 : 0.28,
        side: THREE.DoubleSide
      })
    );
    sanctumFloorRing.rotation.x = -Math.PI / 2;
    sanctumFloorRing.rotation.z = Math.PI / 8;
    sanctumFloorRing.position.set(OCT_SANCTUM_POS.x, 0.03, OCT_SANCTUM_POS.z);
    this.arenaGroup.add(sanctumFloorRing);

    if (stage === 2) {
      const nwOculusFloorRing = new THREE.Mesh(
        new THREE.RingGeometry(15.5, 18.0, 6),
        new THREE.MeshBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.30, side: THREE.DoubleSide })
      );
      nwOculusFloorRing.rotation.x = -Math.PI / 2;
      nwOculusFloorRing.rotation.z = Math.PI / 6;
      nwOculusFloorRing.position.set(-74, 0.03, -88);
      this.arenaGroup.add(nwOculusFloorRing);
    }

    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.42,
      metalness: 0.86
    });
    const emberMat = new THREE.MeshStandardMaterial({
      color: stage === 2 ? 0x2dd4bf : stage === 4 ? 0xa855f7 : 0xff3b00,
      emissive: stage === 2 ? 0x0d9488 : stage === 4 ? 0x9333ea : 0xff2200,
      emissiveIntensity: 2.4,
      roughness: 0.3
    });

    const wallTintCol = new THREE.Color(stageMeta.wallTint);
    const masonryTint = new THREE.Color(0xffffff).lerp(wallTintCol, 0.24);

    const bastionStoneTex = createAuthenticMedievalStoneTexture().clone();
    bastionStoneTex.userData = { cached: false };
    bastionStoneTex.repeat.set(1.8, Math.max(1.2, Math.round(wallH / 22)));
    bastionStoneTex.anisotropy = maxAniso;
    bastionStoneTex.needsUpdate = true;
    const bastionBumpTex = createMedievalStoneBumpMap().clone();
    bastionBumpTex.userData = { cached: false };
    bastionBumpTex.repeat.copy(bastionStoneTex.repeat);
    bastionBumpTex.needsUpdate = true;
    const bastionRoughnessTex = createMedievalStoneRoughnessMap().clone();
    bastionRoughnessTex.userData = { cached: false };
    bastionRoughnessTex.repeat.copy(bastionStoneTex.repeat);
    bastionRoughnessTex.needsUpdate = true;

    const bastionBrickMat = new THREE.MeshStandardMaterial({
      map: bastionStoneTex,
      color: masonryTint,
      bumpMap: bastionBumpTex,
      bumpScale: 0.38,
      roughnessMap: bastionRoughnessTex,
      roughness: 0.82,
      metalness: 0.08,
      side: THREE.FrontSide
    });
    const bastionTrimMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(0x5b5348).lerp(wallTintCol, 0.2),
      roughness: 0.72,
      metalness: 0.08,
      side: THREE.FrontSide
    });
    const bastionIronMat = new THREE.MeshStandardMaterial({
      color: 0x1e2530,
      roughness: 0.40,
      metalness: 0.88,
      side: THREE.FrontSide
    });
    const bronzeTrimMat = new THREE.MeshStandardMaterial({
      color: 0x92682f,
      roughness: 0.34,
      metalness: 0.84
    });

    const buttressStoneTex = createCeremonialAshlarLimestoneTexture().clone();
    buttressStoneTex.userData = { cached: false };
    buttressStoneTex.repeat.set(0.5, Math.max(1, Math.round(wallH / 28)));
    buttressStoneTex.anisotropy = maxAniso;
    buttressStoneTex.needsUpdate = true;
    const buttressBumpTex = createCeremonialAshlarBumpMap().clone();
    buttressBumpTex.userData = { cached: false };
    buttressBumpTex.repeat.copy(buttressStoneTex.repeat);
    buttressBumpTex.needsUpdate = true;

    const buttressBrickMat = new THREE.MeshStandardMaterial({
      map: buttressStoneTex,
      color: new THREE.Color(0xd2c8b8).lerp(wallTintCol, 0.18),
      bumpMap: buttressBumpTex,
      bumpScale: 0.22,
      roughness: 0.65,
      metalness: 0.06,
      side: THREE.FrontSide
    });

    const boneMat = new THREE.MeshStandardMaterial({
      color: 0xd6d3d1,
      roughness: 0.65,
      metalness: 0.08
    });
    const caveRockMat = new THREE.MeshStandardMaterial({
      color: 0x26242c,
      roughness: 0.95,
      metalness: 0.04,
      flatShading: true
    });
    const rotundaColMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(0x3a4954).lerp(wallTintCol, 0.28),
      roughness: 0.46,
      metalness: 0.16
    });

    const woodTex = createDarkOakWoodTexture();
    woodTex.anisotropy = maxAniso;
    const oakPanelTex = woodTex.clone();
    oakPanelTex.userData = { cached: false };
    oakPanelTex.repeat.set(3.2, 1.0);
    oakPanelTex.anisotropy = maxAniso;
    oakPanelTex.needsUpdate = true;
    const oakPanelMat = new THREE.MeshStandardMaterial({
      map: oakPanelTex,
      color: 0x7c4a24,
      roughness: 0.56,
      metalness: 0.06
    });

    // Distinct Architectural Wall Palettes (Zero Brick Monotony!)
    const roughStoneTex = createRoughDungeonStoneTexture().clone();
    roughStoneTex.userData = { cached: false };
    roughStoneTex.repeat.set(2.4, Math.max(1.5, Math.round((wallH / 120) * 5)));
    roughStoneTex.anisotropy = maxAniso;
    roughStoneTex.needsUpdate = true;
    const roughBumpTex = createRoughDungeonBumpMap().clone();
    roughBumpTex.userData = { cached: false };
    roughBumpTex.repeat.copy(roughStoneTex.repeat);
    roughBumpTex.needsUpdate = true;

    const roughDungeonMat = new THREE.MeshStandardMaterial({
      map: roughStoneTex,
      color: new THREE.Color(0xb8bec8).lerp(wallTintCol, 0.2),
      bumpMap: roughBumpTex,
      bumpScale: 0.55,
      roughness: 0.94,
      metalness: 0.04,
      side: THREE.FrontSide
    });

    const ceremWallTex = createCeremonialAshlarLimestoneTexture().clone();
    ceremWallTex.userData = { cached: false };
    ceremWallTex.repeat.set(2.0, Math.max(1.5, Math.round((wallH / 120) * 4)));
    ceremWallTex.anisotropy = maxAniso;
    ceremWallTex.needsUpdate = true;
    const ceremBumpTex = createCeremonialAshlarBumpMap().clone();
    ceremBumpTex.userData = { cached: false };
    ceremBumpTex.repeat.copy(ceremWallTex.repeat);
    ceremBumpTex.needsUpdate = true;

    const ceremonialAshlarMat = new THREE.MeshStandardMaterial({
      map: ceremWallTex,
      color: new THREE.Color(0xebe3d5).lerp(wallTintCol, 0.16),
      bumpMap: ceremBumpTex,
      bumpScale: 0.18,
      roughness: 0.62,
      metalness: 0.07,
      side: THREE.FrontSide
    });

    const wallStoneTex = createAuthenticMedievalStoneTexture().clone();
    wallStoneTex.userData = { cached: false };
    wallStoneTex.repeat.set(2.2, Math.max(2, Math.round((wallH / 130) * 4)));
    wallStoneTex.anisotropy = maxAniso;
    wallStoneTex.needsUpdate = true;
    const wallBumpTex = createMedievalStoneBumpMap().clone();
    wallBumpTex.userData = { cached: false };
    wallBumpTex.repeat.copy(wallStoneTex.repeat);
    wallBumpTex.needsUpdate = true;
    const wallRoughnessTex = createMedievalStoneRoughnessMap().clone();
    wallRoughnessTex.userData = { cached: false };
    wallRoughnessTex.repeat.copy(wallStoneTex.repeat);
    wallRoughnessTex.needsUpdate = true;

    const wallBrickMat = new THREE.MeshStandardMaterial({
      map: wallStoneTex,
      color: new THREE.Color(0x9ca3af).lerp(wallTintCol, 0.34),
      bumpMap: wallBumpTex,
      bumpScale: 0.38,
      roughnessMap: wallRoughnessTex,
      roughness: 0.86,
      metalness: 0.08,
      side: THREE.FrontSide
    });
    const archBackMat = new THREE.MeshStandardMaterial({
      map: ceremWallTex,
      color: new THREE.Color(0x9a9186).lerp(wallTintCol, 0.25),
      bumpMap: ceremBumpTex,
      bumpScale: 0.2,
      roughness: 0.72,
      metalness: 0.06,
      side: THREE.FrontSide
    });
    const wallTrimMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(0x5b5347).lerp(wallTintCol, 0.22),
      roughness: 0.72,
      metalness: 0.1,
      side: THREE.FrontSide
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xb45309,
      emissiveIntensity: 0.45,
      metalness: 0.88,
      roughness: 0.24
    });

    // 2. Watertight Exterior Fortress Keep Perimeter Walls (Zone-Style Architectural Contrast)
    const extWalls = getKeepExteriorWallSegments();
    const lancetAmberMat = new THREE.MeshBasicMaterial({ color: 0xfdba74, transparent: true, opacity: 0.78 });
    const lancetRoyalMat = new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.78 });

    const resolveZoneWallMat = (wStyle: KeepZoneStyle | string) => {
      if (wStyle === 'dungeon' || wStyle === 'cavern') return roughDungeonMat;
      if (wStyle === 'ceremonial' || wStyle === 'throne') return ceremonialAshlarMat;
      if (wStyle === 'sanctum' || wStyle === 'ayleid') return rotundaColMat;
      return wallBrickMat;
    };

    for (let i = 0; i < extWalls.length; i++) {
      const seg = extWalls[i];
      const zStyle = seg.style;
      const isRoughZone = zStyle === 'dungeon' || zStyle === 'crypt';
      const isRoyalZone = zStyle === 'throne' || zStyle === 'ceremonial';
      const segMat = resolveZoneWallMat(zStyle);

      const wGroup = new THREE.Group();
      wGroup.position.set(seg.x, 0, seg.z);
      wGroup.rotation.y = seg.rotY;

      const body = new THREE.Mesh(new THREE.BoxGeometry(seg.length, wallH, 3.4), segMat);
      body.position.y = wallH * 0.5;
      body.receiveShadow = true;
      wGroup.add(body);

      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(seg.length + 0.15, 2.2, 3.8),
        isRoughZone ? caveRockMat : wallTrimMat
      );
      plinth.position.y = 1.1;
      plinth.receiveShadow = true;
      wGroup.add(plinth);

      if (isRoyalZone && seg.length >= 6) {
        // Carved Dark Oak Wainscot Dado (2.2m - 5.2m) + Bronze/Iron molding rail
        const wainscot = new THREE.Mesh(new THREE.BoxGeometry(seg.length + 0.08, 3.0, 3.65), oakPanelMat);
        wainscot.position.y = 3.7;
        wainscot.receiveShadow = true;
        wGroup.add(wainscot);

        const rail = new THREE.Mesh(
          new THREE.BoxGeometry(seg.length + 0.12, 0.35, 3.85),
          zStyle === 'throne' ? bronzeTrimMat : ironMat
        );
        rail.position.y = 5.25;
        wGroup.add(rail);
      }

      if (wallH >= 24) {
        const cornice = new THREE.Mesh(new THREE.BoxGeometry(seg.length + 0.25, 1.6, 3.9), wallTrimMat);
        cornice.position.y = wallH - 1.1;
        wGroup.add(cornice);
      }

      if (zStyle === 'dungeon') {
        if (i % 2 === 0) {
          const rockOutcrop = new THREE.Mesh(new THREE.DodecahedronGeometry(2.8 + (i % 3) * 0.6, 0), caveRockMat);
          rockOutcrop.position.set(0, 1.8 + (i % 2) * 1.1, 1.35);
          rockOutcrop.scale.set(1.15, 1.6, 0.9);
          wGroup.add(rockOutcrop);
        }
        if (seg.length >= 9 && i % 3 === 1) {
          const manacle = createDungeonManaclesMesh(ironMat);
          manacle.position.set(0, 5.2, 1.78);
          wGroup.add(manacle);
        }
      } else if (zStyle === 'crypt') {
        if (seg.length >= 10 && i % 2 === 0) {
          const pilaster = new THREE.Mesh(new THREE.BoxGeometry(2.1, wallH, 1.2), wallTrimMat);
          pilaster.position.set(0, wallH * 0.5, 1.75);
          wGroup.add(pilaster);
        }
        if (seg.length >= 14 && i % 4 === 1) {
          const niche = createBarredSkeletonNicheMesh(wallBrickMat, wallTrimMat, ironMat, this.glowTexture, false);
          niche.group.position.set(0, 0, 1.72);
          wGroup.add(niche.group);
        }
      } else if (zStyle === 'throne' && seg.length >= 12) {
        const pilaster = new THREE.Mesh(new THREE.BoxGeometry(2.2, wallH, 1.25), wallTrimMat);
        pilaster.position.set(-seg.length * 0.42, wallH * 0.5, 1.75);
        wGroup.add(pilaster);

        if (wallH >= 34) {
          const winH = Math.min(24, wallH - 14);
          const winY = Math.min(wallH * 0.52, 22);
          const winFrame = new THREE.Mesh(new THREE.BoxGeometry(5.6, winH + 2.0, 1.0), wallTrimMat);
          winFrame.position.set(0, winY, 1.65);
          wGroup.add(winFrame);
          const glass = new THREE.Mesh(
            new THREE.BoxGeometry(4.2, winH, 0.45),
            i % 2 === 0 ? lancetRoyalMat : lancetAmberMat
          );
          glass.position.set(0, winY, 2.0);
          wGroup.add(glass);
        }
        if (i % 2 === 0) {
          const banner = createCastleBannerMesh();
          banner.position.set(0, Math.min(wallH - 4, 15.5), 1.95);
          wGroup.add(banner);
        }
      } else if (zStyle === 'ceremonial' && seg.length >= 14) {
        const arch = createGothicBlindArchMesh(archBackMat, wallTrimMat);
        arch.position.set(0, 5.2, 1.75);
        wGroup.add(arch);
        if (i % 2 === 0) {
          const banner = createCastleBannerMesh();
          banner.position.set(0, Math.min(wallH - 4, 21), 1.98);
          wGroup.add(banner);
        } else {
          const shield = createKnightShieldMesh(ironMat);
          shield.position.set(0, 11.5, 1.95);
          wGroup.add(shield);
        }
      }

      this.arenaGroup.add(wGroup);
    }

    // 2b. Multi-Level RPG Elevation Architecture: Sunken Pits (-), Elevated Balconies & Throne Terrace (+), Ramps & Staircases
    const buildStoneBalustrade = (
      x1: number,
      z1: number,
      x2: number,
      z2: number,
      baseY: number,
      mat: THREE.Material,
      capMat: THREE.Material
    ) => {
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      if (len < 1.2) return;
      const rot = Math.atan2(dx, dz);
      const bGroup = new THREE.Group();
      bGroup.position.set((x1 + x2) * 0.5, baseY, (z1 + z2) * 0.5);
      bGroup.rotation.y = rot;

      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, len), capMat);
      rail.position.y = 1.22;
      rail.castShadow = true;
      bGroup.add(rail);

      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.26, len), capMat);
      curb.position.y = 0.13;
      bGroup.add(curb);

      const postCount = Math.max(2, Math.round(len / 3.4) + 1);
      for (let pi = 0; pi < postCount; pi++) {
        const t = pi / (postCount - 1) - 0.5;
        const isCorner = pi === 0 || pi === postCount - 1;
        const post = new THREE.Mesh(
          new THREE.BoxGeometry(isCorner ? 0.65 : 0.32, isCorner ? 1.48 : 1.05, isCorner ? 0.65 : 0.32),
          isCorner ? capMat : mat
        );
        post.position.set(0, isCorner ? 0.74 : 0.68, t * len);
        post.castShadow = true;
        bGroup.add(post);
      }
      this.arenaGroup.add(bGroup);
    };

    for (const ez of KEEP_ELEVATION_ZONES) {
      const eMat = resolveZoneWallMat(ez.style);
      const eFloorMat =
        ez.style === 'dungeon' ? dungeonFloorMat : ez.style === 'throne' ? throneFloorMat : stoneMat;

      if (ez.kind === 'plateau' && ez.shape === 'rect' && ez.x !== undefined && ez.z !== undefined && ez.halfW !== undefined && ez.halfD !== undefined) {
        const w = ez.halfW * 2;
        const d = ez.halfD * 2;
        if (ez.y < 0) {
          // Sunken Pit floor slab
          const pitFloor = new THREE.Mesh(new THREE.BoxGeometry(w + 1.2, 0.6, d + 1.2), eFloorMat);
          pitFloor.position.set(ez.x, ez.y - 0.3, ez.z);
          pitFloor.receiveShadow = true;
          this.arenaGroup.add(pitFloor);

          const depthH = Math.abs(ez.y) + 0.5;
          const wallY = ez.y * 0.5 - 0.2;
          // Build sheer retaining walls, leaving clean openings for intersecting ramps/stairs
          const pitLinks = KEEP_ELEVATION_ZONES.filter(
            o =>
              (o.kind === 'ramp' || o.kind === 'stairs') &&
              Math.abs(o.x1 - ez.x!) <= ez.halfW! + 3 &&
              Math.abs(o.z1 - ez.z!) <= ez.halfD! + 3
          );
          const edges: Array<{ side: 'n' | 's' | 'e' | 'w'; horiz: boolean; fixed: number; min: number; max: number }> = [
            { side: 'n', horiz: true, fixed: ez.z - ez.halfD - 0.55, min: ez.x - ez.halfW - 1.1, max: ez.x + ez.halfW + 1.1 },
            { side: 's', horiz: true, fixed: ez.z + ez.halfD + 0.55, min: ez.x - ez.halfW - 1.1, max: ez.x + ez.halfW + 1.1 },
            { side: 'w', horiz: false, fixed: ez.x - ez.halfW - 0.55, min: ez.z - ez.halfD - 1.1, max: ez.z + ez.halfD + 1.1 },
            { side: 'e', horiz: false, fixed: ez.x + ez.halfW + 0.55, min: ez.z - ez.halfD - 1.1, max: ez.z + ez.halfD + 1.1 }
          ];
          for (const ed of edges) {
            const gaps: Array<[number, number]> = [];
            for (const lk of pitLinks) {
              if (lk.kind !== 'ramp' && lk.kind !== 'stairs') continue;
              if (ed.side === 'w' && Math.abs(lk.x1 - (ez.x! - ez.halfW!)) < 3.5) {
                gaps.push([lk.z1 - lk.halfWidth - 0.2, lk.z1 + lk.halfWidth + 0.2]);
              } else if (ed.side === 'e' && Math.abs(lk.x1 - (ez.x! + ez.halfW!)) < 3.5) {
                gaps.push([lk.z1 - lk.halfWidth - 0.2, lk.z1 + lk.halfWidth + 0.2]);
              } else if (ed.side === 'n' && Math.abs(lk.z1 - (ez.z! - ez.halfD!)) < 3.5) {
                gaps.push([lk.x1 - lk.halfWidth - 0.2, lk.x1 + lk.halfWidth + 0.2]);
              } else if (ed.side === 's' && Math.abs(lk.z1 - (ez.z! + ez.halfD!)) < 3.5) {
                gaps.push([lk.x1 - lk.halfWidth - 0.2, lk.x1 + lk.halfWidth + 0.2]);
              }
            }
            const segs: Array<[number, number]> = [];
            if (gaps.length === 0) {
              segs.push([ed.min, ed.max]);
            } else {
              const g = gaps[0];
              if (g[0] > ed.min + 0.5) segs.push([ed.min, g[0]]);
              if (ed.max > g[1] + 0.5) segs.push([g[1], ed.max]);
            }
            for (const [s0, s1] of segs) {
              const sLen = s1 - s0;
              const mid = (s0 + s1) * 0.5;
              const rwMesh = new THREE.Mesh(
                ed.horiz ? new THREE.BoxGeometry(sLen, depthH, 1.1) : new THREE.BoxGeometry(1.1, depthH, sLen),
                eMat
              );
              rwMesh.position.set(ed.horiz ? mid : ed.fixed, wallY, ed.horiz ? ed.fixed : mid);
              rwMesh.receiveShadow = true;
              const coping = new THREE.Mesh(
                ed.horiz ? new THREE.BoxGeometry(sLen + 0.2, 0.35, 1.35) : new THREE.BoxGeometry(1.35, 0.35, sLen + 0.2),
                bastionTrimMat
              );
              coping.position.set(ed.horiz ? mid : ed.fixed, 0.05, ed.horiz ? ed.fixed : mid);
              this.arenaGroup.add(coping);
              this.arenaGroup.add(rwMesh);
            }
          }
        } else {
          // Elevated Balcony or Royal Throne Terrace (+3.5m .. +4.5m)
          const podH = ez.y + 0.3;
          const pod = new THREE.Mesh(new THREE.BoxGeometry(w, podH, d), eMat);
          pod.position.set(ez.x, ez.y * 0.5 - 0.15, ez.z);
          pod.castShadow = true;
          pod.receiveShadow = true;
          this.arenaGroup.add(pod);

          const topSlab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, 0.32, d + 0.35), eFloorMat);
          topSlab.position.set(ez.x, ez.y - 0.15, ez.z);
          topSlab.receiveShadow = true;
          this.arenaGroup.add(topSlab);

          const corniceRim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.7, 0.55, d + 0.7), bastionTrimMat);
          corniceRim.position.set(ez.x, ez.y - 0.42, ez.z);
          this.arenaGroup.add(corniceRim);

          if (ez.hasBalustrade) {
            const open = new Set(ez.openSides || []);
            const xMin = ez.x - ez.halfW + 0.35;
            const xMax = ez.x + ez.halfW - 0.35;
            const zMin = ez.z - ez.halfD + 0.35;
            const zMax = ez.z + ez.halfD - 0.35;
            if (!open.has('n')) buildStoneBalustrade(xMin, zMin, xMax, zMin, ez.y, eMat, bastionTrimMat);
            if (!open.has('s')) buildStoneBalustrade(xMin, zMax, xMax, zMax, ez.y, eMat, bastionTrimMat);
            if (!open.has('e')) buildStoneBalustrade(xMax, zMin, xMax, zMax, ez.y, eMat, bastionTrimMat);
            if (!open.has('w')) {
              buildStoneBalustrade(xMin, zMin, xMin, zMax, ez.y, eMat, bastionTrimMat);
            } else if (ez.id === 'elev_throne_terrace') {
              // Frame the grand Royal Staircase opening on the West terrace edge with flanking stone balustrades
              buildStoneBalustrade(xMin, zMin, xMin, 1.0, ez.y, eMat, bastionTrimMat);
              buildStoneBalustrade(xMin, 27.0, xMin, zMax, ez.y, eMat, bastionTrimMat);
            }
          }
        }
      } else if (ez.kind === 'ramp') {
        const dx = ez.x1 - ez.x0;
        const dz = ez.z1 - ez.z0;
        const len = Math.hypot(dx, dz) || 1;
        const rotY = Math.atan2(dx, dz);
        const minY = Math.min(ez.y0, ez.y1, 0) - 0.5;
        const wedgeShape = new THREE.Shape();
        wedgeShape.moveTo(0, minY);
        wedgeShape.lineTo(len, minY);
        wedgeShape.lineTo(len, ez.y1);
        wedgeShape.lineTo(0, ez.y0);
        wedgeShape.closePath();
        const wedgeGeo = new THREE.ExtrudeGeometry(wedgeShape, { depth: ez.halfWidth * 2, bevelEnabled: false });
        wedgeGeo.translate(0, 0, -ez.halfWidth);
        wedgeGeo.rotateY(-Math.PI / 2);
        const uv = wedgeGeo.attributes.uv as THREE.BufferAttribute | undefined;
        if (uv) {
          for (let ui = 0; ui < uv.count; ui++) uv.setXY(ui, uv.getX(ui) * 0.04, uv.getY(ui) * 0.04);
          uv.needsUpdate = true;
        }
        wedgeGeo.computeVertexNormals();
        const rGroup = new THREE.Group();
        rGroup.position.set(ez.x0, 0, ez.z0);
        rGroup.rotation.y = rotY;
        const rampMesh = new THREE.Mesh(wedgeGeo, eFloorMat);
        rampMesh.castShadow = true;
        rampMesh.receiveShadow = true;
        rGroup.add(rampMesh);

        // Sloped stone side curbs
        const dy = ez.y1 - ez.y0;
        const slopeLen = Math.hypot(len, dy);
        const pitch = Math.atan2(dy, len);
        for (const sgn of [-1, 1]) {
          const curb = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.75, slopeLen), bastionTrimMat);
          curb.position.set(sgn * (ez.halfWidth - 0.25), (ez.y0 + ez.y1) * 0.5 + 0.25, len * 0.5);
          curb.rotation.x = -pitch;
          curb.castShadow = true;
          rGroup.add(curb);
        }
        this.arenaGroup.add(rGroup);
      } else if (ez.kind === 'stairs') {
        const dx = ez.x1 - ez.x0;
        const dz = ez.z1 - ez.z0;
        const len = Math.hypot(dx, dz) || 1;
        const rotY = Math.atan2(dx, dz);
        const steps = ez.stepCount || 12;
        const stepDepth = len / steps;
        const minBase = Math.min(ez.y0, ez.y1, 0) - 0.45;
        const sGroup = new THREE.Group();
        sGroup.position.set(ez.x0, 0, ez.z0);
        sGroup.rotation.y = rotY;

        for (let si = 0; si < steps; si++) {
          const t = (si + 0.65) / steps;
          const stepTopY = ez.y0 + (ez.y1 - ez.y0) * t;
          const h = Math.max(0.35, stepTopY - minBase);
          const tread = new THREE.Mesh(
            new THREE.BoxGeometry(ez.halfWidth * 2, h, stepDepth + 0.08),
            si % 2 === 0 ? eFloorMat : bastionTrimMat
          );
          tread.position.set(0, minBase + h * 0.5, (si + 0.5) * stepDepth);
          tread.castShadow = true;
          tread.receiveShadow = true;
          sGroup.add(tread);
        }

        // Sloped masonry stringers & corner newel posts
        const dy = ez.y1 - ez.y0;
        const slopeLen = Math.hypot(len, dy);
        const pitch = Math.atan2(dy, len);
        for (const sgn of [-1, 1]) {
          const stringer = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.35, slopeLen + 0.4), bastionTrimMat);
          stringer.position.set(sgn * (ez.halfWidth + 0.4), (ez.y0 + ez.y1) * 0.5 + 0.4, len * 0.5);
          stringer.rotation.x = -pitch;
          stringer.castShadow = true;
          sGroup.add(stringer);

          for (const [zPos, yPos] of [
            [0.3, ez.y0],
            [len - 0.3, ez.y1]
          ]) {
            const newel = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.2, 1.2), bastionTrimMat);
            newel.position.set(sgn * (ez.halfWidth + 0.4), yPos + 0.9, zPos);
            newel.castShadow = true;
            sGroup.add(newel);
          }
        }
        this.arenaGroup.add(sGroup);
      }
    }

    // 3. Multi-Room Ceilings + Vaulted Stone Ribs + Suspended Iron Chandeliers (All 2.2x Keep Zones)
    for (let idx = 0; idx < CASTLE_KEEP_ZONES.length; idx++) {
      const zone = CASTLE_KEEP_ZONES[idx];
      const roofY = wallH + 1.0 + idx * 0.02;
      const zCeilMat = zone.style === 'dungeon' ? caveRockMat : zone.style === 'throne' || zone.style === 'ceremonial' ? archBackMat : wallBrickMat;

      if (shape === 'circle' && zone.id === 'nw_hex_rotunda' && zone.kind === 'poly') {
        const zCenter = getZoneVisualCenter(zone);
        const domeCap = new THREE.Mesh(new THREE.RingGeometry(13.5, 58, 6, 2), wallBrickMat);
        domeCap.rotation.x = Math.PI / 2;
        domeCap.rotation.z = Math.PI / 6;
        domeCap.position.set(zCenter.x, wallH + 0.4, zCenter.z);
        this.arenaGroup.add(domeCap);

        const oculusRim = new THREE.Mesh(new THREE.TorusGeometry(13.5, 1.3, 10, 36), wallTrimMat);
        oculusRim.rotation.x = Math.PI / 2;
        oculusRim.position.set(zCenter.x, wallH + 0.1, zCenter.z);
        this.arenaGroup.add(oculusRim);

        const oculusSky = new THREE.Mesh(
          new THREE.CircleGeometry(13.2, 32),
          new THREE.MeshBasicMaterial({ color: 0x99f6e4, side: THREE.DoubleSide })
        );
        oculusSky.rotation.x = Math.PI / 2;
        oculusSky.position.set(zCenter.x, wallH + 0.6, zCenter.z);
        this.arenaGroup.add(oculusSky);

        const lightShaft = new THREE.Mesh(
          new THREE.CylinderGeometry(13.0, 24.0, wallH, 24, 1, true),
          new THREE.MeshBasicMaterial({
            color: 0x5eead4,
            transparent: true,
            opacity: 0.11,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false
          })
        );
        lightShaft.position.set(zCenter.x, wallH * 0.5, zCenter.z);
        this.arenaGroup.add(lightShaft);
      } else {
        if (zone.kind === 'rect') {
          const roofMesh = new THREE.Mesh(
            new THREE.BoxGeometry(zone.halfW * 2 + 4.4, 2.4, zone.halfD * 2 + 4.4),
            zCeilMat
          );
          roofMesh.position.set(zone.cx, roofY, zone.cz);
          this.arenaGroup.add(roofMesh);

          // Ribbed Gothic ceiling vault beams across wide Central Courtyard & Grand Throne Nave
          if (zone.id === 'central_courtyard' || zone.id === 'throne_nave') {
            const ribSteps = zone.id === 'central_courtyard' ? 6 : 4;
            const spanAlongX = zone.halfW >= zone.halfD;
            for (let r = 0; r < ribSteps; r++) {
              const frac = (r + 1) / (ribSteps + 1) - 0.5;
              const rib = new THREE.Mesh(
                spanAlongX
                  ? new THREE.BoxGeometry(2.8, 3.4, zone.halfD * 2 + 1.5)
                  : new THREE.BoxGeometry(zone.halfW * 2 + 1.5, 3.4, 2.8),
                wallTrimMat
              );
              rib.position.set(
                spanAlongX ? zone.cx + frac * (zone.halfW * 1.8) : zone.cx,
                wallH - 1.2,
                spanAlongX ? zone.cz : zone.cz + frac * (zone.halfD * 1.8)
              );
              this.arenaGroup.add(rib);
            }
          }
        } else if (zone.kind === 'circle') {
          const roofMesh = new THREE.Mesh(
            new THREE.CylinderGeometry(zone.r + 3.8, zone.r + 3.8, 2.4, 32),
            zCeilMat
          );
          roofMesh.position.set(zone.cx, roofY, zone.cz);
          this.arenaGroup.add(roofMesh);
        } else {
          const roofGeo = buildKeepPolyExtrudeGeo(zone.vertices, 2.4, 0.025);
          const roofMesh = new THREE.Mesh(roofGeo, zCeilMat);
          roofMesh.position.y = roofY - 1.2;
          this.arenaGroup.add(roofMesh);
        }
      }
    }

    // Hanging Wrought-Iron Candle Chandeliers in Grand Throne Nave, Central Courtyard, NW Rotunda & South Pit
    if (wallH >= 24) {
      const chandDrop = Math.min(20, Math.max(7, wallH * 0.22));
      const chandSpots: Array<[number, number]> = [
        [106, 14],
        [24, -18],
        [24, 128]
      ];
      if (stage !== 2) chandSpots.push([-74, -88]);
      for (let ci = 0; ci < chandSpots.length; ci++) {
        const [cx, cz] = chandSpots[ci];
        const ch = createHangingIronChandelierMesh(ironMat, this.glowTexture, chandDrop);
        ch.group.position.set(cx, wallH - chandDrop, cz);
        this.arenaGroup.add(ch.group);
        ch.flames.forEach((flame, fi) => {
          this.dynamicFlames.push({
            mesh: flame,
            baseScale: new THREE.Vector3(0.8, 1.6, 0.8),
            baseLight: 0,
            phase: ci * 1.7 + fi * 0.8
          });
        });
      }
    }

    if (shape === 'cave') {
      let stalCount = 0;
      for (let s = 0; s < 140 && stalCount < 54; s++) {
        const ang = s * 2.39996;
        const dist = 14 + (s % 22) * 8.2;
        const sx = Math.cos(ang) * dist;
        const sz = Math.sin(ang) * dist;
        if (!isPointInKeep(sx, sz, 3.8)) continue;
        const sLen = 3.2 + (s % 4) * 1.4;
        const stalactite = new THREE.Mesh(new THREE.ConeGeometry(0.95 + (s % 3) * 0.35, sLen, 6), caveRockMat);
        stalactite.rotation.x = Math.PI;
        stalactite.position.set(sx, wallH - sLen * 0.5 + 0.5, sz);
        this.arenaGroup.add(stalactite);
        stalCount++;
      }
    }

    // 4. North Portcullis Exit Staircase (NO glowing portals)
    const portcullisGate = createPortcullisGateMesh(bastionBrickMat, wallTrimMat, ironMat);
    portcullisGate.group.position.set(gatePos.x, getStageFloorHeight(gatePos.x, gatePos.z - 0.8, stage), gatePos.z - 0.8);
    this.portcullisGrateMesh = portcullisGate.grate;
    this.arenaGroup.add(portcullisGate.group);

    // 4b. Grand Royal Throne Dais on the +3.5m Throne Terrace + Sloped Staircase & Nave Carpet Runner
    const royalCarpetTex = createRoyalTapestryCarpetTexture();
    royalCarpetTex.repeat.set(1, 5);
    royalCarpetTex.anisotropy = maxAniso;
    const throneDaisGroup = createRoyalThroneDaisMesh(
      ceremonialAshlarMat,
      wallTrimMat,
      oakPanelMat,
      goldMat,
      royalCarpetTex
    );
    throneDaisGroup.position.set(THRONE_DAIS_POS.x, THRONE_DAIS_POS.baseY, THRONE_DAIS_POS.z);
    this.arenaGroup.add(throneDaisGroup);

    // Royal crimson carpet leading across Throne Nave (x=96..114) and climbing the Grand Staircase (x=114..136, y=0..3.5)
    const navCarpetMat = new THREE.MeshStandardMaterial({ map: royalCarpetTex, roughness: 0.9, metalness: 0.04 });
    const navRunner = new THREE.Mesh(new THREE.BoxGeometry(18.4, 0.08, 7.2), navCarpetMat);
    navRunner.position.set(105, 0.05, THRONE_DAIS_POS.z);
    navRunner.receiveShadow = true;
    this.arenaGroup.add(navRunner);
    const stairLen = Math.hypot(22, THRONE_DAIS_POS.baseY);
    const stairPitch = Math.atan2(THRONE_DAIS_POS.baseY, 22);
    const stairRunner = new THREE.Mesh(new THREE.BoxGeometry(stairLen + 0.5, 0.14, 7.2), navCarpetMat);
    stairRunner.position.set(125, THRONE_DAIS_POS.baseY * 0.5 + 0.12, THRONE_DAIS_POS.z);
    stairRunner.rotation.z = stairPitch;
    stairRunner.receiveShadow = true;
    this.arenaGroup.add(stairRunner);

    // 4c. Full-Height Overhead Archway Lintels over all interior room doorways
    for (const lintel of getKeepArchwayLintels()) {
      const lintelMesh = createArchwayLintelBridgeMesh(
        lintel,
        wallH,
        resolveZoneWallMat(lintel.style),
        wallTrimMat,
        ironMat
      );
      this.arenaGroup.add(lintelMesh);
    }

    // 5. FULL-HEIGHT Interior Keep Partitions, Octagonal Sanctum, Pillars, Sarcophagi & Secret Vault Walls
    const undeadSpawns = getStageUndeadSpawns(stage);
    const stageObstacles = getActiveObstacles(stage);

    for (const obs of stageObstacles) {
      const obsFloorY = getStageFloorHeight(obs.x, obs.z, stage);
      if (obs.kind === 'pillar') {
        const colBaseY = Math.min(0, obsFloorY);
        const colTotalH = wallH - colBaseY;
        if (shape === 'cave') {
          const cCol = new THREE.Group();
          cCol.position.set(obs.x, colBaseY, obs.z);
          const baseBoulder = new THREE.Mesh(new THREE.DodecahedronGeometry(obs.radius * 1.05, 1), caveRockMat);
          baseBoulder.scale.set(1.05, 0.9, 1.0);
          baseBoulder.position.y = 1.3;
          baseBoulder.castShadow = true;
          baseBoulder.receiveShadow = true;
          cCol.add(baseBoulder);

          const lowerCone = new THREE.Mesh(new THREE.CylinderGeometry(obs.radius * 0.58, obs.radius * 0.98, colTotalH * 0.58, 7), caveRockMat);
          lowerCone.position.y = colTotalH * 0.29;
          lowerCone.castShadow = true;
          lowerCone.receiveShadow = true;
          cCol.add(lowerCone);

          const upperStal = new THREE.Mesh(new THREE.CylinderGeometry(obs.radius * 0.88, obs.radius * 0.48, colTotalH * 0.48, 7), caveRockMat);
          upperStal.position.y = colTotalH * 0.76;
          cCol.add(upperStal);

          this.arenaGroup.add(cCol);
          this.coverPillars.push({ pos: new THREE.Vector3(obs.x, colBaseY, obs.z), mesh: cCol, radius: obs.radius });
        } else if (shape === 'circle') {
          const rCol = new THREE.Group();
          rCol.position.set(obs.x, colBaseY, obs.z);
          const plinth = new THREE.Mesh(new THREE.CylinderGeometry(obs.radius * 0.98, obs.radius * 1.08, 2.2, 18), bastionTrimMat);
          plinth.position.y = 1.1;
          plinth.receiveShadow = true;
          rCol.add(plinth);
          const shaft = new THREE.Mesh(new THREE.CylinderGeometry(obs.radius * 0.66, obs.radius * 0.78, colTotalH - 5, 16), rotundaColMat);
          shaft.position.y = 2.2 + (colTotalH - 5) * 0.5;
          shaft.castShadow = true;
          shaft.receiveShadow = true;
          rCol.add(shaft);
          const cap = new THREE.Mesh(new THREE.CylinderGeometry(obs.radius * 1.05, obs.radius * 0.68, 2.8, 16), bastionTrimMat);
          cap.position.y = colTotalH - 2.2;
          rCol.add(cap);
          const band = new THREE.Mesh(new THREE.TorusGeometry(obs.radius * 0.76, 0.16, 8, 18), new THREE.MeshBasicMaterial({ color: 0x2dd4bf }));
          band.rotation.x = Math.PI / 2;
          band.position.y = 4.6;
          rCol.add(band);

          this.arenaGroup.add(rCol);
          this.coverPillars.push({ pos: new THREE.Vector3(obs.x, colBaseY, obs.z), mesh: rCol, radius: obs.radius });
        } else if (shape === 'octagon') {
          const oCol = new THREE.Group();
          oCol.position.set(obs.x, colBaseY, obs.z);
          const base = new THREE.Mesh(new THREE.CylinderGeometry(obs.radius * 0.95, obs.radius * 1.06, 2.4, 8), bastionTrimMat);
          base.position.y = 1.2;
          base.rotation.y = Math.PI / 8;
          oCol.add(base);
          const shaft = new THREE.Mesh(new THREE.CylinderGeometry(obs.radius * 0.72, obs.radius * 0.82, colTotalH - 5, 8), buttressBrickMat);
          shaft.position.y = 2.4 + (colTotalH - 5) * 0.5;
          shaft.rotation.y = Math.PI / 8;
          shaft.castShadow = true;
          shaft.receiveShadow = true;
          oCol.add(shaft);
          const collar = new THREE.Mesh(new THREE.CylinderGeometry(obs.radius * 0.86, obs.radius * 0.86, 0.45, 8), new THREE.MeshBasicMaterial({ color: 0xfb923c }));
          collar.position.y = 6.2;
          collar.rotation.y = Math.PI / 8;
          oCol.add(collar);
          const capital = new THREE.Mesh(new THREE.CylinderGeometry(obs.radius * 1.15, obs.radius * 0.75, 3.0, 8), bastionTrimMat);
          capital.position.y = colTotalH - 2.0;
          capital.rotation.y = Math.PI / 8;
          oCol.add(capital);

          this.arenaGroup.add(oCol);
          this.coverPillars.push({ pos: new THREE.Vector3(obs.x, colBaseY, obs.z), mesh: oCol, radius: obs.radius });
        } else {
          const col = createGothicClusteredPillarMesh(buttressBrickMat, bastionTrimMat, colTotalH);
          col.position.set(obs.x, colBaseY, obs.z);
          this.arenaGroup.add(col);
          this.coverPillars.push({ pos: new THREE.Vector3(obs.x, colBaseY, obs.z), mesh: col, radius: obs.radius });
        }
      } else if (obs.kind === 'sarcophagus') {
        const tombDef = undeadSpawns.find((u) => u.kind === 'tomb' && Math.hypot(u.x - obs.x, u.z - obs.z) < 2.2);
        const sarc = createKnightSarcophagusMesh(buttressBrickMat, bastionTrimMat, ironMat);
        sarc.position.set(obs.x, obsFloorY, obs.z);
        sarc.rotation.y = tombDef ? tombDef.rotY : obs.x < 0 ? Math.PI / 2 : -Math.PI / 2;
        this.arenaGroup.add(sarc);
        this.coverPillars.push({ pos: new THREE.Vector3(obs.x, obsFloorY, obs.z), mesh: sarc, radius: obs.radius });
        if (tombDef && sarc.userData.lidGroup) {
          this.tombSpawnLids.push({
            id: tombDef.id,
            x: tombDef.x,
            z: tombDef.z,
            lidGroup: sarc.userData.lidGroup as THREE.Group,
            slide: 0
          });
        }
      } else if (obs.kind === 'bastion') {
        // Collision bastion for Throne Dais atop the +3.5m Throne Terrace
        const invisibleAnchor = new THREE.Group();
        invisibleAnchor.position.set(obs.x, THRONE_DAIS_POS.baseY, obs.z);
        this.arenaGroup.add(invisibleAnchor);
        this.coverPillars.push({
          pos: new THREE.Vector3(obs.x, THRONE_DAIS_POS.baseY, obs.z),
          mesh: invisibleAnchor,
          radius: obs.radius,
          shape: 'box',
          halfW: obs.halfW,
          halfD: obs.halfD,
          rotY: obs.rotY
        });
      } else if (obs.kind === 'wall' && obs.shape === 'box' && obs.halfW && obs.halfD) {
        const wallBaseY = Math.min(0, obsFloorY);
        const wGroup = new THREE.Group();
        wGroup.position.set(obs.x, wallBaseY, obs.z);
        wGroup.rotation.y = obs.rotY || 0;
        const fullW = obs.halfW * 2;
        const fullD = obs.halfD * 2;
        const h = wallH - wallBaseY;
        const wStyle = obs.wallStyle || 'ceremonial';
        const isDungeonWall = wStyle === 'dungeon' || wStyle === 'cavern';
        const isRoyalWall = wStyle === 'ceremonial' || wStyle === 'throne';
        const wallBodyMat = resolveZoneWallMat(wStyle);

        if (isDungeonWall) {
          const slab = new THREE.Mesh(new THREE.BoxGeometry(fullW, h, fullD), roughDungeonMat);
          slab.position.y = h * 0.5;
          slab.castShadow = true;
          slab.receiveShadow = true;
          wGroup.add(slab);

          const outcropCount = Math.max(2, Math.round(Math.max(fullW, fullD) / 7.5));
          for (let k = 0; k < outcropCount; k++) {
            const frac = (k + 0.5) / outcropCount - 0.5;
            const outcrop = new THREE.Mesh(new THREE.DodecahedronGeometry(Math.min(fullW, fullD) * 0.55, 0), caveRockMat);
            if (fullW >= fullD) {
              outcrop.position.set(frac * (fullW - 3), 1.5 + (k % 3) * 1.1, (k % 2 === 0 ? 1 : -1) * (obs.halfD * 0.52));
            } else {
              outcrop.position.set((k % 2 === 0 ? 1 : -1) * (obs.halfW * 0.52), 1.5 + (k % 3) * 1.1, frac * (fullD - 3));
            }
            outcrop.scale.set(1.0, 1.55, 1.0);
            wGroup.add(outcrop);
          }

          const ironCap = new THREE.Mesh(new THREE.BoxGeometry(fullW + 0.3, 0.9, fullD + 0.3), wallTrimMat);
          ironCap.position.y = h - 0.45;
          wGroup.add(ironCap);
        } else {
          const plinth = new THREE.Mesh(new THREE.BoxGeometry(fullW + 0.55, 1.8, fullD + 0.55), bastionTrimMat);
          plinth.position.y = 0.9;
          plinth.receiveShadow = true;
          wGroup.add(plinth);

          const wallBody = new THREE.Mesh(new THREE.BoxGeometry(fullW, h - 2.6, fullD), wallBodyMat);
          wallBody.position.y = 1.8 + (h - 2.6) * 0.5;
          wallBody.castShadow = true;
          wallBody.receiveShadow = true;
          wGroup.add(wallBody);

          if (isRoyalWall) {
            const wainscot = new THREE.Mesh(new THREE.BoxGeometry(fullW + 0.2, 3.2, fullD + 0.2), oakPanelMat);
            wainscot.position.y = 3.4;
            wainscot.receiveShadow = true;
            wGroup.add(wainscot);

            const dadoRail = new THREE.Mesh(
              new THREE.BoxGeometry(fullW + 0.32, 0.35, fullD + 0.32),
              wStyle === 'throne' ? bronzeTrimMat : bastionIronMat
            );
            dadoRail.position.y = 5.1;
            wGroup.add(dadoRail);
          }

          const cornice = new THREE.Mesh(new THREE.BoxGeometry(fullW + 0.5, 1.3, fullD + 0.5), bastionTrimMat);
          cornice.position.y = h - 0.65;
          wGroup.add(cornice);

          // Mid-height architectural stringcourse breaking vertical monotony on tall walls
          if (h >= 34) {
            const stringcourse = new THREE.Mesh(new THREE.BoxGeometry(fullW + 0.35, 0.9, fullD + 0.35), bastionTrimMat);
            stringcourse.position.y = Math.min(20, h * 0.45);
            wGroup.add(stringcourse);
          }

          if (wStyle === 'sanctum') {
            const trimColor = stage === 2 ? 0x2dd4bf : stage === 3 ? 0xfb923c : stage === 4 ? 0xc084fc : 0xf59e0b;
            const trimBand = new THREE.Mesh(
              new THREE.BoxGeometry(fullW + 0.22, 0.34, fullD + 0.22),
              new THREE.MeshBasicMaterial({ color: trimColor })
            );
            trimBand.position.y = 5.4;
            wGroup.add(trimBand);
          } else {
            const ironBand = new THREE.Mesh(new THREE.BoxGeometry(fullW + 0.18, 0.38, fullD + 0.18), bastionIronMat);
            ironBand.position.y = 5.4;
            wGroup.add(ironBand);
          }
        }

        if (obs.secretId) {
          const seamMat = new THREE.MeshBasicMaterial({ color: 0xd97706, transparent: true, opacity: 0.42 });
          const seamW = fullW >= fullD ? 0.22 : fullW + 0.22;
          const seamD = fullW >= fullD ? fullD + 0.22 : 0.22;
          for (const sgn of [-1, 1]) {
            const seam = new THREE.Mesh(new THREE.BoxGeometry(seamW, Math.min(9.0, h * 0.55), seamD), seamMat);
            if (fullW >= fullD) {
              seam.position.set(sgn * (obs.halfW - 0.25), Math.min(4.5, h * 0.28), 0);
            } else {
              seam.position.set(0, Math.min(4.5, h * 0.28), sgn * (obs.halfD - 0.25));
            }
            wGroup.add(seam);
          }
        }

        this.arenaGroup.add(wGroup);
        const pillarIndex = this.coverPillars.length;
        this.coverPillars.push({
          pos: new THREE.Vector3(obs.x, 0, obs.z),
          mesh: wGroup,
          radius: Math.max(obs.halfW, obs.halfD),
          shape: 'box',
          halfW: obs.halfW,
          halfD: obs.halfD,
          rotY: obs.rotY
        });

        if (obs.secretId) {
          this.secretDoorVisuals.push({
            secretId: obs.secretId,
            group: wGroup,
            pillarIndex,
            baseX: obs.x,
            baseZ: obs.z,
            slideDx: obs.slideDx || 0,
            slideDz: obs.slideDz || 0,
            progress: 0
          });
        }
      }
    }

    // 6. Collapsed Wall Rubble Breaches (Skeleton crawl-out emergence points — zero portals)
    for (const uDef of undeadSpawns) {
      if (uDef.kind !== 'rubble') continue;
      const rubbleMesh = createCollapsedRubbleSpawnMesh(roughDungeonMat, wallTrimMat, caveRockMat);
      rubbleMesh.position.set(uDef.x, getStageFloorHeight(uDef.x, uDef.z, stage), uDef.z);
      rubbleMesh.rotation.y = uDef.rotY;
      this.arenaGroup.add(rubbleMesh);
    }

    // 7. Grand Main Tomb Sarcophagus in the Dark NE Tower
    const mainTomb = getMainTombPos(stage);
    const mainTombY = getStageFloorHeight(mainTomb.x, mainTomb.z, stage);
    const mainTombGroup = new THREE.Group();
    mainTombGroup.position.set(mainTomb.x, mainTombY, mainTomb.z);

    const tombPlinth = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.75, 4.8), bastionTrimMat);
    tombPlinth.position.y = 0.375;
    tombPlinth.receiveShadow = true;
    tombPlinth.castShadow = true;
    mainTombGroup.add(tombPlinth);

    const tombChest = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.55, 3.6), buttressBrickMat);
    tombChest.position.y = 1.5;
    tombChest.castShadow = true;
    tombChest.receiveShadow = true;
    mainTombGroup.add(tombChest);

    const tombInteriorMat = new THREE.MeshStandardMaterial({
      color: 0x3b240b,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.12,
      roughness: 0.35,
      metalness: 0.55
    });
    this.mainTombInteriorMat = tombInteriorMat;
    const tombCavity = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.35, 2.6), tombInteriorMat);
    tombCavity.position.y = 2.15;
    mainTombGroup.add(tombCavity);

    const keyholePlate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 0.16), goldMat);
    keyholePlate.position.set(0, 1.55, 1.84);
    mainTombGroup.add(keyholePlate);

    const tombLidPivot = new THREE.Group();
    tombLidPivot.position.set(0, 2.38, 0);
    const lidSlab = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.52, 3.85), bastionTrimMat);
    lidSlab.castShadow = true;
    tombLidPivot.add(lidSlab);
    const lidCrest = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.24, 0.52), goldMat);
    lidCrest.position.y = 0.32;
    tombLidPivot.add(lidCrest);
    const lidCross = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.24, 2.1), goldMat);
    lidCross.position.set(-1.1, 0.32, 0);
    tombLidPivot.add(lidCross);
    mainTombGroup.add(tombLidPivot);
    this.mainTombLidMesh = tombLidPivot;

    const tombHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.glowTexture,
        color: 0xfde047,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    tombHalo.position.set(0, 3.4, 0);
    tombHalo.scale.set(4.8, 4.8, 1);
    mainTombGroup.add(tombHalo);
    this.mainTombGlowSprite = tombHalo;

    const beamGroup = new THREE.Group();
    beamGroup.visible = false;
    const outerBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(2.0, 2.7, 28, 20, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    outerBeam.position.y = 15.5;
    beamGroup.add(outerBeam);
    const innerBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 1.3, 28, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.48,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    innerBeam.position.y = 15.5;
    beamGroup.add(innerBeam);
    mainTombGroup.add(beamGroup);

    const beamLight = new THREE.PointLight(0xfde047, 0, 32);
    beamLight.position.set(0, 5.2, 0);
    mainTombGroup.add(beamLight);
    this.mainTombBeamGroup = beamGroup;
    this.mainTombBeamLight = beamLight;

    const spiritGroup = new THREE.Group();
    spiritGroup.visible = false;
    spiritGroup.position.set(0, 2.2, 0);
    const spiritCyanMat = new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const spiritGoldMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const spiritCloak = new THREE.Mesh(new THREE.ConeGeometry(1.05, 2.8, 14, 1, true), spiritCyanMat);
    spiritCloak.position.y = 1.4;
    spiritGroup.add(spiritCloak);
    const spiritTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.56, 1.15, 10), spiritCyanMat);
    spiritTorso.position.y = 2.45;
    spiritGroup.add(spiritTorso);
    const spiritHead = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 12), spiritGoldMat);
    spiritHead.position.y = 3.35;
    spiritGroup.add(spiritHead);
    const spiritCrown = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.06, 8, 16), spiritGoldMat);
    spiritCrown.rotation.x = Math.PI / 2;
    spiritCrown.position.y = 3.68;
    spiritGroup.add(spiritCrown);
    for (const sx of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.15, 8), spiritCyanMat);
      arm.position.set(sx * 0.72, 2.85, 0.25);
      arm.rotation.z = sx * -0.75;
      arm.rotation.x = -0.35;
      spiritGroup.add(arm);
    }
    const spiritHalo = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.12, 24), spiritGoldMat);
    spiritHalo.position.set(0, 3.35, -0.22);
    spiritGroup.add(spiritHalo);
    mainTombGroup.add(spiritGroup);
    this.mainTombSpiritGroup = spiritGroup;

    this.arenaGroup.add(mainTombGroup);
    this.coverPillars.push({
      pos: new THREE.Vector3(mainTomb.x, 0, mainTomb.z),
      mesh: mainTombGroup,
      radius: mainTomb.radius
    });

    // 8. Hanging Gibbet Cages (Stage 4 Grand Throne Hall), Royal Candelabras, Braziers & Zone Lights
    if (isGrandHall) {
      for (const [cx, cy, cz] of [
        [24, 24, -18],
        [-4, 24, -42],
        [58, 24, -84],
        [112, 24, -68]
      ]) {
        const cage = createHangingCageMesh(ironMat, boneMat, 38);
        cage.group.position.set(cx, cy, cz);
        this.arenaGroup.add(cage.group);
        this.hangingCages.push(cage.group);
      }
    }

    // Flanking Royal Floor Candelabras along the Throne Nave & +3.5m Terrace
    for (const [cx, cz] of [
      [104, 5],
      [104, 23],
      [142, 3],
      [142, 25]
    ]) {
      const cand = createFloorCandelabraMesh(ironMat, this.glowTexture, false);
      cand.group.position.set(cx, getStageFloorHeight(cx, cz, stage), cz);
      this.arenaGroup.add(cand.group);
      cand.flames.forEach((flame, fi) => {
        this.dynamicFlames.push({
          mesh: flame,
          baseScale: new THREE.Vector3(0.7, 1.4, 0.7),
          baseLight: 0,
          phase: cx * 0.1 + cz * 0.2 + fi
        });
      });
    }

    this.fireSources = [];
    const brazierSpots: Array<[number, number]> =
      stage === 1
        ? [[-122, 114], [24, 128], [-4, -42], [116, 14]]
        : [[-122, 114], [24, 128], [-64, -74], [-4, -42], [116, 14], [142, 4]];
    for (const [bx, bz] of brazierSpots) {
      const by = getStageFloorHeight(bx, bz, stage);
      const br = createStandingDungeonBrazierMesh(ironMat, this.glowTexture);
      br.group.position.set(bx, by, bz);
      this.arenaGroup.add(br.group);
      this.brazierLights.push(br.light);
      this.fireSources.push({ x: bx, y: by + 3.2, z: bz });
      this.dynamicFlames.push({
        mesh: br.flame,
        baseScale: new THREE.Vector3(0.85, 1.75, 0.85),
        baseLight: stage === 1 ? 1.5 : stageMeta.torchIntensity * 0.7,
        phase: bx * 0.15 + bz * 0.17
      });
    }

    const wallSconceSpots: Array<{ x: number; y: number; z: number; rotY: number }> = [
      { x: -162, y: 8.5, z: 108, rotY: Math.PI / 2 },
      { x: -124, y: 8.5, z: 18, rotY: Math.PI / 2 },
      { x: -36, y: 8.5, z: -42, rotY: Math.PI / 2 },
      { x: -36, y: 8.5, z: 54, rotY: Math.PI / 2 },
      { x: 1, y: 8.5, z: 98, rotY: Math.PI },
      { x: 47, y: 8.5, z: 98, rotY: Math.PI },
      { x: 84, y: 9.0, z: -18, rotY: -Math.PI / 2 },
      { x: 84, y: 9.0, z: 54, rotY: -Math.PI / 2 },
      { x: 108, y: 9.0, z: -86, rotY: -Math.PI / 2 },
      { x: 10, y: 9.0, z: -136, rotY: 0 },
      { x: 38, y: 9.0, z: -136, rotY: 0 }
    ];
    for (let w = 0; w < wallSconceSpots.length; w++) {
      const sp = wallSconceSpots[w];
      const sconce = createWallTorchSconceMesh(ironMat, this.glowTexture);
      sconce.position.set(sp.x, sp.y, sp.z);
      sconce.rotation.y = sp.rotY;
      this.arenaGroup.add(sconce);
      this.fireSources.push({ x: sp.x, y: sp.y, z: sp.z });
      if (sconce.userData.flame) {
        this.dynamicFlames.push({
          mesh: sconce.userData.flame as THREE.Mesh,
          baseScale: new THREE.Vector3(0.76, 1.9, 0.76),
          baseLight: 0,
          phase: w * 1.23
        });
      }
    }

    const keepZoneLights: Array<[number, number, number, number, number]> = [
      [-130, 16, 108, stageMeta.torchIntensity, 84],
      [-118, 16, 18, stageMeta.torchIntensity, 84],
      [-74, 20, -88, stageMeta.torchIntensity + 0.4, 96],
      [24, 15, 128, stageMeta.torchIntensity, 84],
      [24, 24, -24, stageMeta.torchIntensity + 0.7, 130],
      [148, 22, 14, stageMeta.torchIntensity + 0.8, 105],
      [108, 18, -82, stageMeta.torchIntensity * 0.95, 88]
    ];
    const zoneLightBudget = Math.min(keepZoneLights.length, Math.max(5, this.qualityConfig.maxZoneTorchLights));
    const zoneLightColor = stage === 2 ? 0x5eead4 : stage === 4 ? 0xffbb66 : 0xfb923c;
    for (let zl = 0; zl < zoneLightBudget; zl++) {
      const [lx, ly, lz, inten, dist] = keepZoneLights[zl];
      const zLight = new THREE.PointLight(zoneLightColor, inten, dist, 1.05);
      zLight.position.set(lx, ly, lz);
      this.arenaGroup.add(zLight);
      this.wallTorchLights.push(zLight);
    }

    // Subtle shadowed violet gloom glow inside the Dark NE Tower
    const darkTowerLight = new THREE.PointLight(0x4c1d95, 1.65, 62, 1.2);
    darkTowerLight.position.set(MAIN_TOMB_POS.x, 14, MAIN_TOMB_POS.z);
    this.arenaGroup.add(darkTowerLight);
    this.wallTorchLights.push(darkTowerLight);

    if (stage === 2) {
      this.chandelierLight = new THREE.PointLight(0x5eead4, stageMeta.torchIntensity + 0.8, 110, 0.95);
      this.chandelierLight.position.set(-74, wallH - 7, -88);
      this.arenaGroup.add(this.chandelierLight);
    } else if (stage >= 3) {
      this.chandelierLight = new THREE.PointLight(stage === 4 ? 0xd8b4fe : 0xffaa3b, stageMeta.torchIntensity + 0.9, 135, 0.95);
      this.chandelierLight.position.set(24, Math.min(44, wallH - 8), -18);
      this.arenaGroup.add(this.chandelierLight);
    }

    // 9. Treasure Chests & Alchemical Potion Pedestals anchored to exact floor/balcony/pit elevation
    this.interactiveChests = [];
    for (const cp of getStageChests(stage)) {
      const chY = getStageFloorHeight(cp.x, cp.z, stage);
      const chest = createMedievalChestMesh(woodTex, ironMat, this.glowTexture);
      chest.position.set(cp.x, chY + 0.1, cp.z);
      chest.rotation.y = cp.rotY;
      this.arenaGroup.add(chest);
      this.interactiveChests.push({
        id: cp.id,
        mesh: chest,
        lidPivot: chest.userData.lidPivot as THREE.Group,
        shimmer: chest.userData.shimmer as THREE.Sprite
      });
    }

    for (const pDef of getStagePotionPedestals(stage)) {
      const pY = getStageFloorHeight(pDef.x, pDef.z, stage);
      const ped = createAlchemicalPotionPedestalMesh(pDef.kind, buttressBrickMat, bastionTrimMat, this.glowTexture);
      ped.group.position.set(pDef.x, pY, pDef.z);
      this.arenaGroup.add(ped.group);
      this.manaCrystals.push({
        pos: new THREE.Vector3(pDef.x, pY + 2.55, pDef.z),
        kind: pDef.kind,
        mesh: ped.group,
        crystal: ped.flaskGroup,
        respawnT: 0
      });
    }

    // 10. Breakable Crates, Barrels & Clay Urns across 2.2x Multi-Level Keep Rooms
    const breakableSpawnLocations: Array<{ x: number; z: number; type: 'crate' | 'barrel' | 'urn' }> = [
      { x: -138, z: 128, type: 'crate' },
      { x: -112, z: 88, type: 'barrel' },
      { x: -124, z: 36, type: 'urn' },
      { x: -74, z: 4, type: 'crate' },
      { x: -90, z: -76, type: 'urn' },
      { x: -58, z: -98, type: 'barrel' },
      { x: 16, z: 120, type: 'crate' },
      { x: 32, z: 136, type: 'barrel' },
      { x: -12, z: -26, type: 'urn' },
      { x: -28, z: -42, type: 'crate' },
      { x: 58, z: 22, type: 'barrel' },
      { x: 102, z: 32, type: 'barrel' },
      { x: 148, z: -6, type: 'urn' },
      { x: 104, z: -74, type: 'urn' },
      { x: 14, z: -146, type: 'crate' },
      { x: 34, z: -146, type: 'urn' }
    ];
    breakableSpawnLocations.forEach((loc, idx) => {
      if (!isPointInKeep(loc.x, loc.z, 2.5)) return;
      const locY = getStageFloorHeight(loc.x, loc.z, stage);
      const mesh =
        loc.type === 'crate'
          ? createCrateMesh(woodTex, ironMat)
          : loc.type === 'barrel'
            ? createBarrelMesh(woodTex, ironMat)
            : createClayUrnMesh();
      mesh.position.set(loc.x, locY + 0.1, loc.z);
      mesh.rotation.y = (idx * 1.3) % (Math.PI * 2);
      this.arenaGroup.add(mesh);
      this.breakableProps.push({
        id: idx + 1,
        pos: new THREE.Vector3(loc.x, locY + 0.1, loc.z),
        mesh,
        type: loc.type,
        radius: loc.type === 'crate' ? 1.8 : loc.type === 'barrel' ? 1.5 : 1.15,
        hp: loc.type === 'barrel' ? 2 : 1,
        destroyed: false,
        respawnT: 0
      });
    });

    // 11. Stepped Stone Altar Dais + Gothic Oak Lectern (Grand Throne Hall 4 only)
    if (isGrandHall) {
      this.altarVisual = createSteppedAltarGroup(bastionBrickMat, bastionTrimMat, this.glowTexture);
      this.altarVisual.group.position.set(ALTAR_CENTER_X, 0, ALTAR_CENTER_Z);
      this.arenaGroup.add(this.altarVisual.group);

      this.altarLectern = createGothicAltarLecternGroup(woodTex, bastionTrimMat, ironMat, this.glowTexture);
      this.altarLectern.group.position.set(ARENA_ALTAR_LECTERN.x, ARENA_ALTAR_LECTERN.baseY, ARENA_ALTAR_LECTERN.z);
      this.arenaGroup.add(this.altarLectern.group);
      this.coverPillars.push({
        pos: new THREE.Vector3(ARENA_ALTAR_LECTERN.x, 0, ARENA_ALTAR_LECTERN.z),
        mesh: this.altarLectern.group,
        radius: ARENA_ALTAR_LECTERN.radius
      });
      this.altarLectern.candleFlames.forEach((flame, fIdx) => {
        this.dynamicFlames.push({
          mesh: flame,
          baseScale: new THREE.Vector3(0.75, 1.5, 0.75),
          baseLight: 0,
          phase: 3.1 + fIdx * 1.4
        });
      });

      const royalCrystalMat = new THREE.MeshStandardMaterial({
        color: 0xc084fc,
        emissive: 0x9333ea,
        emissiveIntensity: 2.1,
        roughness: 0.2
      });
      for (const [ox, oz] of [
        [ALTAR_CENTER_X - 13, ALTAR_CENTER_Z - 13],
        [ALTAR_CENTER_X + 13, ALTAR_CENTER_Z - 13]
      ]) {
        const ob = new THREE.Group();
        ob.position.set(ox, 0, oz);
        const base = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.3, 2.4), bastionTrimMat);
        base.position.y = 0.65;
        ob.add(base);
        const spire = new THREE.Mesh(new THREE.OctahedronGeometry(1.05, 0), royalCrystalMat);
        spire.scale.set(1, 2.6, 1);
        spire.position.y = 3.9;
        ob.add(spire);
        this.arenaGroup.add(ob);
      }
    }

    // 13. Floor Rune Traps disabled per castle atmosphere design (empty list)
    this.floorTrapVisuals = [];

    // 14. Explosive Alchemical Powder Barrels
    this.explosiveBarrelVisuals = [];
    for (const bDef of getStageExplosiveBarrels(stage)) {
      const bVis = createExplosiveBarrelMesh(bDef.id, woodTex, ironMat, this.glowTexture);
      bVis.group.position.set(bDef.x, getStageFloorHeight(bDef.x, bDef.z, stage), bDef.z);
      this.arenaGroup.add(bVis.group);
      this.explosiveBarrelVisuals.push(bVis);
    }

    // 15. Crossbow Quiver Racks (Stages 2..4)
    if (stage >= 2) {
      for (const rackDef of ARENA_AMMO_RACKS) {
        const rackGroup = createAmmoRackMesh(woodTex, ironMat, this.glowTexture);
        rackGroup.position.set(rackDef.x, getStageFloorHeight(rackDef.x, rackDef.z, stage), rackDef.z);
        rackGroup.rotation.y = rackDef.rotY;
        this.arenaGroup.add(rackGroup);
      }
    }

    // 16. Hidden Masonry Switches (Open Secret Vault Walls)
    for (const sw of getStageSecretSwitches(stage)) {
      const swGroup = new THREE.Group();
      swGroup.position.set(sw.x, getStageFloorHeight(sw.x, sw.z, stage), sw.z);
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.2, 1.15), bastionTrimMat);
      pillar.position.y = 1.1;
      pillar.castShadow = true;
      pillar.receiveShadow = true;
      swGroup.add(pillar);

      const pushDirX = Math.sin(sw.facing);
      const pushDirZ = Math.cos(sw.facing);
      const brick = new THREE.Mesh(
        new THREE.BoxGeometry(0.58, 0.36, 0.58),
        new THREE.MeshStandardMaterial({
          color: 0xd97706,
          emissive: 0x92400e,
          emissiveIntensity: 0.75,
          roughness: 0.5
        })
      );
      brick.position.set(pushDirX * 0.54, 1.55, pushDirZ * 0.54);
      swGroup.add(brick);

      const glow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.glowTexture,
          color: 0xfbbf24,
          transparent: true,
          opacity: 0.52,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      glow.position.set(pushDirX * 0.68, 1.55, pushDirZ * 0.68);
      glow.scale.set(1.9, 1.9, 1);
      swGroup.add(glow);

      this.arenaGroup.add(swGroup);
      this.secretSwitchVisuals.push({
        secretId: sw.secretId,
        brick,
        glow,
        pushDirX,
        pushDirZ
      });
    }

    // 17. Glowing Ayleid Welkynd & Varla Mana Crystals
    for (const cr of getStageManaCrystals(stage)) {
      const isVarla = cr.kind === 'varla';
      const crColor = isVarla ? 0xfbbf24 : 0x38bdf8;
      const crGroup = new THREE.Group();
      crGroup.position.set(cr.x, getStageFloorHeight(cr.x, cr.z, stage), cr.z);

      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.25, 1.4, 8), bastionTrimMat);
      ped.position.y = 0.7;
      ped.castShadow = true;
      ped.receiveShadow = true;
      crGroup.add(ped);

      const mat = new THREE.MeshStandardMaterial({
        color: crColor,
        emissive: crColor,
        emissiveIntensity: isVarla ? 2.6 : 2.1,
        roughness: 0.15,
        metalness: 0.25
      });
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(isVarla ? 0.68 : 0.56, isVarla ? 1 : 0), mat);
      crystal.scale.set(0.85, 1.65, 0.85);
      crystal.position.y = 2.45;
      crGroup.add(crystal);

      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.glowTexture,
          color: crColor,
          transparent: true,
          opacity: isVarla ? 0.85 : 0.72,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      halo.position.y = 2.45;
      halo.scale.set(isVarla ? 4.4 : 3.6, isVarla ? 4.4 : 3.6, 1);
      crGroup.add(halo);

      this.arenaGroup.add(crGroup);
      this.ayleidCrystalVisuals.push({
        id: cr.id,
        kind: cr.kind,
        crystal,
        halo,
        mat
      });
    }
  }

  private buildFreeWorldArena() {
    // 1. Expanded Sunlit Valley of Myrtana Meadow Terrain (380x380 fading into sunlit horizon fog)
    const size = 380;
    const segs = 112;
    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const posAttr = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(posAttr.count * 3);
    const colGrass1 = new THREE.Color('#3f7234');
    const colGrass2 = new THREE.Color('#56883a');
    const colPath = new THREE.Color('#967754');
    const colRiverBed = new THREE.Color('#7c6e54');
    const colHill = new THREE.Color('#2d5227');
    const cTmp = new THREE.Color();

    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      const y = getStageFloorHeight(x, z, 5);
      posAttr.setY(i, y);

      const riverDist = Math.abs(z - getFreeWorldRiverZ(x));
      const onMainPath = Math.abs(x) < 4.6 && z > -78 && z < 98;
      const onSideTrailSE = x > 0 && x < 54 && Math.abs(z - (27 + Math.sin(x * 0.08) * 2.5)) < 3.0;
      const onSideTrailSW = x < 0 && x > -56 && Math.abs(z - (30 + Math.sin(x * 0.08) * 2.5)) < 3.0;
      const onSideTrailNE = x > 0 && x < 44 && Math.abs(z - (-35 + Math.sin(x * 0.09) * 2.2)) < 3.0;
      const onSideTrailNW = x < 0 && x > -44 && Math.abs(z - (-37 + Math.sin(x * 0.09) * 2.2)) < 3.0;
      const distOut = Math.max(Math.abs(x), Math.abs(z));

      if (riverDist < 8.5) {
        cTmp.copy(colRiverBed);
      } else if (onMainPath || onSideTrailSE || onSideTrailSW || onSideTrailNE || onSideTrailNW) {
        cTmp.copy(colPath);
      } else if (distOut > 128) {
        cTmp.copy(colHill);
      } else {
        const wave = 0.5 + 0.5 * Math.sin(x * 0.07 + z * 0.06);
        cTmp.copy(colGrass1).lerp(colGrass2, wave);
      }
      colors[i * 3] = cTmp.r;
      colors[i * 3 + 1] = cTmp.g;
      colors[i * 3 + 2] = cTmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.02
    });
    this.platformMat = terrainMat;
    this.platformMesh = new THREE.Mesh(geo, terrainMat);
    this.platformMesh.receiveShadow = true;
    this.arenaGroup.add(this.platformMesh);

    // 2. Winding Healing River of Myrtana
    const riverGeo = new THREE.PlaneGeometry(360, 15.6, 108, 4);
    riverGeo.rotateX(-Math.PI / 2);
    const rPos = riverGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < rPos.count; i++) {
      const rx = rPos.getX(i);
      const rzOffset = rPos.getZ(i);
      rPos.setZ(i, getFreeWorldRiverZ(rx) + rzOffset);
    }
    riverGeo.computeVertexNormals();
    const riverMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
      roughness: 0.14,
      metalness: 0.32,
      transparent: true,
      opacity: 0.84
    });
    const riverMesh = new THREE.Mesh(riverGeo, riverMat);
    riverMesh.position.y = -0.34;
    this.waterSurfaceMesh = riverMesh;
    this.arenaGroup.add(riverMesh);

    // 3. Arched Wooden Bridge at x = 0 over the River
    const woodTex = createDarkOakWoodTexture();
    const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.84, metalness: 0.06 });
    const stoneTex = createAuthenticMedievalStoneTexture().clone();
    stoneTex.userData = { cached: false };
    stoneTex.repeat.set(1, 0.5);
    stoneTex.needsUpdate = true;
    const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, color: 0x9ca3af, roughness: 0.82 });
    const bridgeCenterZ = getFreeWorldRiverZ(0);
    const bridgeGroup = new THREE.Group();
    bridgeGroup.position.set(0, 0, bridgeCenterZ);

    for (let s = -10; s <= 10; s++) {
      const bz = s * 1.0;
      const archY = Math.max(0, Math.cos((bz / 10.5) * (Math.PI * 0.5)) * 1.45);
      const plank = new THREE.Mesh(new THREE.BoxGeometry(FREE_WORLD_BRIDGE_HALF_W * 2, 0.36, 0.92), woodMat);
      plank.position.set(0, archY + 0.12, bz);
      plank.castShadow = true;
      plank.receiveShadow = true;
      bridgeGroup.add(plank);

      if (s % 4 === 0) {
        for (const side of [-1, 1]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.55, 0.38), woodMat);
          post.position.set(side * (FREE_WORLD_BRIDGE_HALF_W - 0.3), archY + 0.95, bz);
          post.castShadow = true;
          bridgeGroup.add(post);
        }
      }
    }
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.25, 21), woodMat);
      rail.position.set(side * (FREE_WORLD_BRIDGE_HALF_W - 0.3), 2.15, 0);
      bridgeGroup.add(rail);
    }
    for (const endZ of [-10.5, 10.5]) {
      const abutment = new THREE.Mesh(new THREE.BoxGeometry(FREE_WORLD_BRIDGE_HALF_W * 2 + 1.4, 1.8, 1.8), stoneMat);
      abutment.position.set(0, -0.3, endZ);
      bridgeGroup.add(abutment);
    }
    this.arenaGroup.add(bridgeGroup);

    // 4. Castle Exit Gatehouse Tunnel behind South Spawn (z = 92)
    const gateHouse = new THREE.Group();
    gateHouse.position.set(0, 0, 92);
    for (const side of [-1, 1]) {
      const towerGroup = new THREE.Group();
      towerGroup.position.set(side * 16, 0, 0);

      const tower = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.4, 24, 10), stoneMat);
      tower.position.set(0, 12, 0);
      tower.castShadow = true;
      tower.receiveShadow = true;
      towerGroup.add(tower);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(6.4, 6.5, 10), new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.75 }));
      cap.position.set(0, 27.2, 0);
      towerGroup.add(cap);
      gateHouse.add(towerGroup);

      const wing = new THREE.Mesh(new THREE.BoxGeometry(44, 14, 3.6), stoneMat);
      wing.position.set(side * 42, 7, 1.5);
      wing.receiveShadow = true;
      gateHouse.add(wing);

      this.coverPillars.push({
        pos: new THREE.Vector3(side * 16, 0, 92),
        mesh: towerGroup,
        radius: 6.8
      });
    }
    const gateLintel = new THREE.Mesh(new THREE.BoxGeometry(22, 7.5, 12.5), stoneMat);
    gateLintel.position.set(0, 15.5, 4);
    gateHouse.add(gateLintel);
    this.arenaGroup.add(gateHouse);

    // 5. Four Gothic Half-Timbered Cottages (FREE_WORLD_HOUSES)
    const windowGlowMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.5,
      roughness: 0.3
    });
    for (const h of FREE_WORLD_HOUSES) {
      const fy = getStageFloorHeight(h.x, h.z, 5);
      const house = new THREE.Group();
      house.position.set(h.x, fy, h.z);
      house.rotation.y = h.rotY;

      const base = new THREE.Mesh(new THREE.BoxGeometry(h.width + 0.6, 1.2, h.depth + 0.6), stoneMat);
      base.position.y = 0.6;
      base.receiveShadow = true;
      house.add(base);

      const walls = new THREE.Mesh(
        new THREE.BoxGeometry(h.width, 5.4, h.depth),
        new THREE.MeshStandardMaterial({ color: new THREE.Color(h.plasterColor), roughness: 0.88 })
      );
      walls.position.y = 3.9;
      walls.castShadow = true;
      walls.receiveShadow = true;
      house.add(walls);

      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const beam = new THREE.Mesh(new THREE.BoxGeometry(0.42, 5.6, 0.42), woodMat);
          beam.position.set(sx * (h.width * 0.5 - 0.12), 3.9, sz * (h.depth * 0.5 - 0.12));
          house.add(beam);
        }
      }

      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(Math.max(h.width, h.depth) * 0.78, 4.8, 4),
        new THREE.MeshStandardMaterial({ color: new THREE.Color(h.roofColor), roughness: 0.85 })
      );
      roof.position.y = 9.0;
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = true;
      house.add(roof);

      const door = new THREE.Mesh(new THREE.BoxGeometry(1.8, 3.0, 0.3), woodMat);
      door.position.set(0, 2.2, h.depth * 0.5 + 0.08);
      house.add(door);

      for (const wx of [-h.width * 0.28, h.width * 0.28]) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.3, 0.22), windowGlowMat);
        win.position.set(wx, 3.9, h.depth * 0.5 + 0.06);
        house.add(win);
      }

      const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.2, 1.1), stoneMat);
      chimney.position.set(h.width * 0.25, 9.6, -h.depth * 0.15);
      house.add(chimney);

      this.arenaGroup.add(house);
      this.coverPillars.push({
        pos: new THREE.Vector3(h.x, 0, h.z),
        mesh: house,
        radius: 6.4
      });
    }

    // 6. Ancient Druid Standing Stones near Xardas
    for (const obs of FREE_WORLD_OBSTACLES) {
      if (obs.kind !== 'monolith') continue;
      const fy = getStageFloorHeight(obs.x, obs.z, 5);
      const monolithGroup = new THREE.Group();
      monolithGroup.position.set(obs.x, fy, obs.z);
      const monolith = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.85, 8.2, 6), stoneMat);
      monolith.position.set(0, 4.1, 0);
      monolith.rotation.z = 0.06;
      monolith.castShadow = true;
      monolithGroup.add(monolith);
      this.arenaGroup.add(monolithGroup);
      this.coverPillars.push({
        pos: new THREE.Vector3(obs.x, 0, obs.z),
        mesh: monolithGroup,
        radius: obs.radius
      });
    }

    // 7. Dense Valley Pine & Broadleaf Trees + Wildflowers + Rocks
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3d24, roughness: 0.92 });
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x1e4d2b, roughness: 0.85 });
    const oakLeafMat = new THREE.MeshStandardMaterial({ color: 0x3f7a2d, roughness: 0.82 });
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.88 });
    const flowerMats = [
      new THREE.MeshBasicMaterial({ color: 0xfacc15 }),
      new THREE.MeshBasicMaterial({ color: 0xf472b6 }),
      new THREE.MeshBasicMaterial({ color: 0x93c5fd })
    ];

    for (let i = 0; i < 105; i++) {
      const ang = i * 2.39996;
      const dist = 34 + (i % 19) * 5.6;
      const tx = Math.cos(ang) * dist;
      const tz = Math.sin(ang) * dist;
      if (Math.abs(tx) < 10 && tz > -25 && tz < 105) continue;
      if (isPointInFreeWorldRiver(tx, tz)) continue;
      let tooCloseToObst = false;
      for (const ob of FREE_WORLD_OBSTACLES) {
        if (Math.hypot(tx - ob.x, tz - ob.z) < ob.radius + 5.8) {
          tooCloseToObst = true;
          break;
        }
      }
      for (const npc of MAGE_NPCS) {
        if (Math.hypot(tx - npc.x, tz - npc.z) < 6.5) {
          tooCloseToObst = true;
          break;
        }
      }
      if (tooCloseToObst) continue;

      const fy = getStageFloorHeight(tx, tz, 5);
      const tree = new THREE.Group();
      tree.position.set(tx, fy, tz);
      const scale = 0.85 + (i % 5) * 0.18;
      tree.scale.setScalar(scale);

      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.68, 4.8, 7), trunkMat);
      trunk.position.y = 2.4;
      trunk.castShadow = true;
      tree.add(trunk);

      if (i % 3 === 0) {
        const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(3.1, 1), oakLeafMat);
        crown.position.y = 6.2;
        crown.castShadow = true;
        tree.add(crown);
      } else {
        for (let tier = 0; tier < 3; tier++) {
          const cone = new THREE.Mesh(new THREE.ConeGeometry(3.2 - tier * 0.72, 4.2 - tier * 0.5, 7), pineMat);
          cone.position.y = 4.8 + tier * 2.3;
          cone.castShadow = true;
          tree.add(cone);
        }
      }
      this.arenaGroup.add(tree);

      if (i % 4 === 0) {
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 0), rockMat);
        rock.position.set(tx + 2.4, getStageFloorHeight(tx + 2.4, tz + 1.2, 5) + 0.5, tz + 1.2);
        rock.scale.set(1.2, 0.72, 1.0);
        this.arenaGroup.add(rock);
      }
      if (i % 3 === 1) {
        const fl = new THREE.Mesh(new THREE.SphereGeometry(0.28, 5, 5), flowerMats[i % flowerMats.length]);
        fl.position.set(tx - 2.1, getStageFloorHeight(tx - 2.1, tz + 1.4, 5) + 0.2, tz + 1.4);
        this.arenaGroup.add(fl);
      }
    }

    // 8. Wildlife: Hopping Valley Rabbits (10), Grazing Forest Deer (6) & Circling Songbirds (16)
    this.freeWorldWildlife = [];
    const rabbitMat = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.78 });
    const rabbitSpots = [
      [-18, 22], [22, 16], [-26, -24], [14, -22], [32, 48],
      [-34, 46], [-72, -16], [76, -12], [-84, 48], [82, 52]
    ];
    rabbitSpots.forEach(([rx, rz], idx) => {
      const rGrp = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), rabbitMat);
      body.scale.set(1, 0.85, 1.35);
      body.position.y = 0.35;
      rGrp.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), rabbitMat);
      head.position.set(0, 0.56, 0.42);
      rGrp.add(head);
      for (const ex of [-0.1, 0.1]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.38, 5), rabbitMat);
        ear.position.set(ex, 0.84, 0.38);
        rGrp.add(ear);
      }
      rGrp.position.set(rx, getStageFloorHeight(rx, rz, 5), rz);
      this.arenaGroup.add(rGrp);
      this.freeWorldWildlife.push({
        kind: 'rabbit',
        group: rGrp,
        baseX: rx,
        baseZ: rz,
        phase: idx * 1.4,
        radius: 5.5,
        speed: 0.75 + (idx % 3) * 0.2
      });
    });

    const deerMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.78 });
    const deerCreamMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.82 });
    const deerAntlerMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.65 });
    const deerSpots = [
      [-36, -68], [38, -72], [-78, 12], [74, 18], [-64, -56], [68, -54]
    ];
    deerSpots.forEach(([dx, dz], idx) => {
      const dGrp = new THREE.Group();
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.72, 1.65), deerMat);
      torso.position.y = 1.15;
      torso.castShadow = true;
      dGrp.add(torso);
      const chest = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 8), deerCreamMat);
      chest.position.set(0, 1.15, 0.72);
      dGrp.add(chest);
      for (const lx of [-0.24, 0.24]) {
        for (const lz of [-0.55, 0.55]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.92, 6), deerMat);
          leg.position.set(lx, 0.46, lz);
          dGrp.add(leg);
        }
      }
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.75, 7), deerMat);
      neck.position.set(0, 1.68, 0.78);
      neck.rotation.x = 0.36;
      dGrp.add(neck);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.48), deerMat);
      head.position.set(0, 2.02, 1.02);
      dGrp.add(head);
      if (idx % 2 === 0) {
        for (const ax of [-0.14, 0.14]) {
          const antler = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.55, 5), deerAntlerMat);
          antler.position.set(ax, 2.38, 0.94);
          antler.rotation.z = -ax * 2.2;
          dGrp.add(antler);
        }
      }
      dGrp.position.set(dx, getStageFloorHeight(dx, dz, 5), dz);
      this.arenaGroup.add(dGrp);
      this.freeWorldWildlife.push({
        kind: 'deer',
        group: dGrp,
        baseX: dx,
        baseZ: dz,
        phase: idx * 1.9,
        radius: 10.5,
        speed: 0.28 + (idx % 3) * 0.08
      });
    });

    const birdMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 });
    for (let b = 0; b < 16; b++) {
      const bGrp = new THREE.Group();
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.72, 5), birdMat);
      body.rotation.x = Math.PI / 2;
      bGrp.add(body);
      const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.28), birdMat);
      wingL.position.set(-0.45, 0.05, 0);
      wingL.rotation.z = 0.2;
      bGrp.add(wingL);
      const wingR = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.28), birdMat);
      wingR.position.set(0.45, 0.05, 0);
      wingR.rotation.z = -0.2;
      bGrp.add(wingR);
      const bx = Math.cos(b * 0.5) * 42;
      const bz = Math.sin(b * 0.5) * 42;
      bGrp.position.set(bx, 18 + (b % 4) * 3.5, bz);
      this.arenaGroup.add(bGrp);
      this.freeWorldWildlife.push({
        kind: 'bird',
        group: bGrp,
        baseX: (b % 3 - 1) * 26,
        baseZ: (b % 4 - 1.5) * 22,
        phase: b * 0.75,
        radius: 26 + (b % 5) * 8,
        speed: 0.42 + (b % 4) * 0.12
      });
    }

    // 9. The 5 Living Elemental Mages (ONLY in Stage 5 Free World!)
    this.npcMageGroups = [];
    for (const npc of MAGE_NPCS) {
      const npcGrp = new THREE.Group();
      const fy = getStageFloorHeight(npc.x, npc.z, 5);
      npcGrp.position.set(npc.x, fy, npc.z);
      npcGrp.rotation.y = npc.rotY;

      const robeMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(npc.robeColor), roughness: 0.72, metalness: 0.08 });
      const hatMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(npc.hatColor), roughness: 0.68 });
      const staffCol = new THREE.Color(npc.staffColor);
      const glowMat = new THREE.MeshStandardMaterial({ color: staffCol, emissive: staffCol, emissiveIntensity: 2.2, roughness: 0.2 });

      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.85, 2.05, 12), robeMat);
      skirt.position.y = 1.05;
      skirt.castShadow = true;
      npcGrp.add(skirt);

      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 1.15, 10), robeMat);
      torso.position.y = 2.5;
      torso.castShadow = true;
      npcGrp.add(torso);

      const trimBelt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.47, 0.47, 0.16, 12),
        new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.35, metalness: 0.7 })
      );
      trimBelt.position.y = 2.05;
      npcGrp.add(trimBelt);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 12), new THREE.MeshStandardMaterial({ color: 0xe2c6a6, roughness: 0.65 }));
      head.position.y = 3.4;
      npcGrp.add(head);

      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.76, 0.08, 16), hatMat);
      brim.position.y = 3.68;
      npcGrp.add(brim);

      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.15, 12), hatMat);
      cone.position.y = 4.24;
      cone.rotation.x = -0.1;
      npcGrp.add(cone);

      const staffWood = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.07, 3.8, 8),
        new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.8 })
      );
      staffWood.position.set(0.72, 1.9, 0.25);
      npcGrp.add(staffWood);

      const staffCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), glowMat);
      staffCrystal.position.set(0.72, 3.95, 0.25);
      npcGrp.add(staffCrystal);

      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.glowTexture,
          color: staffCol,
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      halo.position.set(0.72, 3.95, 0.25);
      halo.scale.set(2.2, 2.2, 1);
      npcGrp.add(halo);

      this.arenaGroup.add(npcGrp);
      this.npcMageGroups.push({
        key: npc.key,
        group: npcGrp,
        staffCrystal,
        halo,
        baseRotY: npc.rotY
      });
    }
  }

  // ----------------------------------------------------
  // 3D Ground Aiming Reticle (Follows Cursor)
  // ----------------------------------------------------
  private initAimReticle() {
    this.aimReticleGroup = new THREE.Group();

    this.aimOuterRing = new THREE.Mesh(
      new THREE.RingGeometry(1.9, 2.22, 32),
      new THREE.MeshBasicMaterial({ color: 0xc29b48, side: THREE.DoubleSide, transparent: true, opacity: 0.48 })
    );
    this.aimOuterRing.rotation.x = -Math.PI / 2;
    this.aimReticleGroup.add(this.aimOuterRing);

    const aimInnerDot = new THREE.Mesh(
      new THREE.CircleGeometry(0.42, 20),
      new THREE.MeshBasicMaterial({ color: 0x7aa2b8, side: THREE.DoubleSide, transparent: true, opacity: 0.42 })
    );
    aimInnerDot.rotation.x = -Math.PI / 2;
    aimInnerDot.position.y = 0.02;
    this.aimReticleGroup.add(aimInnerDot);

    this.aimReticleGroup.position.set(0, 0.12, 0);
    this.scene.add(this.aimReticleGroup);
  }

  public rotateCameraByDelta(dx: number, dy: number) {
    const sens = 0.0056 * this.touchCameraSensitivity;
    this.cameraControl.yaw -= dx * sens;
    if (this.cameraMode === 'first_person') {
      this.cameraControl.pitch -= dy * sens;
      this.cameraControl.pitch = Math.max(-1.48, Math.min(1.48, this.cameraControl.pitch));
    } else {
      this.cameraControl.pitch += dy * sens;
      this.cameraControl.pitch = Math.max(
        this.cameraControl.minPitch,
        Math.min(this.cameraControl.maxPitch, this.cameraControl.pitch)
      );
    }
  }

  // ----------------------------------------------------
  // Interactive Pointer / Mouse Orbit & Aiming Setup (Skyrim Pointer Lock & FPS Controls)
  // ----------------------------------------------------
  private setupPointerControls() {
    let pointerDownPos = { x: 0, y: 0 };
    let touchStartPos = { x: 0, y: 0 };
    let touchStartTime = 0;
    let touchLastX = 0;
    let touchLastY = 0;
    let touchDragged = false;

    const onPointerLockChange = () => {
      this.isPointerLocked = document.pointerLockElement === this.canvas;
    };
    document.addEventListener('pointerlockchange', onPointerLockChange);

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        if (this.touchCamId === null) {
          this.touchCamId = e.pointerId;
          touchStartPos = { x: e.clientX, y: e.clientY };
          touchStartTime = performance.now();
          touchLastX = e.clientX;
          touchLastY = e.clientY;
          touchDragged = false;
        }
        return;
      }

      this.updateMouseWorldAim(e.clientX, e.clientY);
      pointerDownPos = { x: e.clientX, y: e.clientY };

      // In first_person mode on desktop mouse: click requests Pointer Lock for seamless 360-degree Skyrim FPS look
      if (this.cameraMode === 'first_person' && document.pointerLockElement !== this.canvas) {
        try {
          this.canvas.requestPointerLock();
        } catch {
          // ignore potential user-gesture restrictions
        }
      }

      if (e.button === 2) {
        // Right Click: Block / Shield
        this.onBlock?.(true);
        return;
      }

      if (e.button === 1) {
        // Middle Click: Close-range strike or shield bash
        e.preventDefault();
        this.onMelee?.();
        return;
      }

      if (e.button === 0) {
        this.cameraControl.isDragging = true;
        this.cameraControl.lastX = e.clientX;
        this.cameraControl.lastY = e.clientY;
        this.cameraControl.hasPointerPos = true;
        this.cameraControl.dragged = false;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        if (e.pointerId !== this.touchCamId) return;
        const dx = e.clientX - touchLastX;
        const dy = e.clientY - touchLastY;
        touchLastX = e.clientX;
        touchLastY = e.clientY;

        if (Math.hypot(e.clientX - touchStartPos.x, e.clientY - touchStartPos.y) > 10) {
          touchDragged = true;
        }

        this.rotateCameraByDelta(dx, dy);
        return;
      }

      this.updateMouseWorldAim(e.clientX, e.clientY);

      // Direct 360-degree Mouse Look: Pointer Lock if available OR mouse-hold drag (plus ArrowLeft/Right keys)
      if (this.cameraMode === 'first_person') {
        const isLocked = document.pointerLockElement === this.canvas;
        if (isLocked) {
          const dx = e.movementX || 0;
          const dy = e.movementY || 0;
          const sens = 0.0028 * this.mouseSensitivity;
          this.cameraControl.yaw -= dx * sens;
          this.cameraControl.pitch = Math.max(-1.48, Math.min(1.48, this.cameraControl.pitch - dy * sens));
        } else if (this.cameraControl.isDragging) {
          let dx = 0;
          let dy = 0;
          if (this.cameraControl.hasPointerPos) {
            dx = e.clientX - this.cameraControl.lastX;
            dy = e.clientY - this.cameraControl.lastY;
          } else {
            this.cameraControl.hasPointerPos = true;
          }
          this.cameraControl.lastX = e.clientX;
          this.cameraControl.lastY = e.clientY;

          if (Math.abs(e.clientX - pointerDownPos.x) + Math.abs(e.clientY - pointerDownPos.y) > 6) {
            this.cameraControl.dragged = true;
          }

          const sens = 0.0052 * this.mouseSensitivity;
          this.cameraControl.yaw -= dx * sens;
          this.cameraControl.pitch = Math.max(-1.48, Math.min(1.48, this.cameraControl.pitch - dy * sens));
        }
      } else if (this.cameraControl.isDragging) {
        let dx = 0;
        let dy = 0;

        if (this.cameraControl.hasPointerPos) {
          dx = e.clientX - this.cameraControl.lastX;
          dy = e.clientY - this.cameraControl.lastY;
        } else {
          this.cameraControl.hasPointerPos = true;
        }
        this.cameraControl.lastX = e.clientX;
        this.cameraControl.lastY = e.clientY;

        if (Math.abs(e.clientX - pointerDownPos.x) + Math.abs(e.clientY - pointerDownPos.y) > 6) {
          this.cameraControl.dragged = true;
        }

        const sens = 0.0042 * this.mouseSensitivity;
        this.cameraControl.yaw -= dx * sens;
        this.cameraControl.pitch += dy * sens;
        this.cameraControl.pitch = Math.max(
          this.cameraControl.minPitch,
          Math.min(this.cameraControl.maxPitch, this.cameraControl.pitch)
        );
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        if (e.pointerId === this.touchCamId) {
          this.touchCamId = null;
          const elapsed = performance.now() - touchStartTime;
          if (!touchDragged && elapsed < 260) {
            this.updateMouseWorldAim(e.clientX, e.clientY);
            const aimDir = this.getCurrentAimDirection();
            const staffTip = this.getPlayerStaffTipPosition();
            this.onShoot?.(aimDir, staffTip);
          }
          touchDragged = false;
        }
        return;
      }

      if (e.button === 2) {
        this.onBlock?.(false);
        return;
      }

      if (e.button === 0) {
        const isLocked = document.pointerLockElement === this.canvas;
        const startedOnCanvas = this.cameraControl.isDragging || isLocked;
        if (startedOnCanvas && (isLocked || !this.cameraControl.dragged)) {
          this.updateMouseWorldAim(e.clientX, e.clientY);
          const aimDir = this.getCurrentAimDirection();
          const staffTip = this.getPlayerStaffTipPosition();
          this.onShoot?.(aimDir, staffTip);
        }
        this.cameraControl.isDragging = false;
        this.cameraControl.dragged = false;
      }
    };

    const onPointerCancel = (e?: Event) => {
      if (e && 'pointerId' in e && (e as PointerEvent).pointerType === 'touch') {
        if ((e as PointerEvent).pointerId === this.touchCamId) {
          this.touchCamId = null;
          touchDragged = false;
        }
        return;
      }
      this.touchCamId = null;
      this.cameraControl.isDragging = false;
      this.cameraControl.dragged = false;
      this.cameraControl.hasPointerPos = false;
      this.onBlock?.(false);
    };

    const onPointerLeave = () => {
      this.cameraControl.hasPointerPos = false;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      this.cameraControl.distance = Math.max(
        this.cameraControl.minDist,
        Math.min(this.cameraControl.maxDist, this.cameraControl.distance + e.deltaY * 0.025)
      );
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    this.canvas.addEventListener('pointerdown', onPointerDown);
    this.canvas.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    window.addEventListener('blur', onPointerCancel);
    this.canvas.addEventListener('wheel', onWheel, { passive: false });
    this.canvas.addEventListener('contextmenu', onContextMenu);
  }

  // Position of Wizard's Staff Tip in 3D Space (Chest Height y ≈ 2.8)
  public getPlayerStaffTipPosition(): { x: number; y: number; z: number } {
    if (this.cameraMode === 'first_person') {
      const lookDir = new THREE.Vector3();
      this.camera.getWorldDirection(lookDir);
      // In FPV, spell bolting originates directly along camera sightline (laser-accurate FPS Skyrim ballistics)
      const origin = this.camera.position.clone().addScaledVector(lookDir, 0.85);
      return { x: origin.x, y: origin.y, z: origin.z };
    }
    if (!this.playerRig) return { x: 0, y: 2.8, z: 0 };
    const p = this.playerRig.root.position;
    const forwardX = Math.sin(this.playerRig.root.rotation.y);
    const forwardZ = Math.cos(this.playerRig.root.rotation.y);
    return {
      x: p.x + forwardX * 1.0,
      y: p.y + 2.8,
      z: p.z + forwardZ * 1.0
    };
  }

  // Exact 3D Straight Aim Direction Vector (Converges accurately onto Crosshair Sightline)
  public getCurrentAimDirection(): { x: number; y: number; z: number } {
    if (this.cameraMode === 'first_person') {
      const lookDir = new THREE.Vector3();
      this.camera.getWorldDirection(lookDir);
      // Laser-straight flight exactly into crosshair center
      return { x: lookDir.x, y: lookDir.y, z: lookDir.z };
    }
    const staff = this.getPlayerStaffTipPosition();
    let targetX = this.manualAimPos.x;
    let targetY = getStageFloorHeight(targetX, this.manualAimPos.z, this.currentStage) + 2.6;
    let targetZ = this.manualAimPos.z;

    if (this.targetLock && this.currentLockTargetPos) {
      targetX = this.currentLockTargetPos.x;
      targetY = this.currentLockTargetPos.y + 2.4;
      targetZ = this.currentLockTargetPos.z;
    } else if (this.targetLock && this.enemyRig && this.enemyRig.root.visible) {
      targetX = this.enemyRig.root.position.x;
      targetY = this.enemyRig.root.position.y + 2.8;
      targetZ = this.enemyRig.root.position.z;
    }

    const dx = targetX - staff.x;
    const dy = targetY - staff.y;
    const dz = targetZ - staff.z;
    const len = Math.hypot(dx, dy, dz);
    if (len < 0.001) return { x: 1, y: 0, z: 0 };
    return {
      x: dx / len,
      y: dy / len,
      z: dz / len
    };
  }

  // Update Mouse Raycast on Chest-Height Aim Plane (Matching The Rogue)
  public updateMouseWorldAim(clientX: number, clientY: number) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    this.mouseNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.mouseNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.mouseNDC, this.camera);
    const hitPoint = new THREE.Vector3();

    // Intersect on horizontal plane at wizard chest height (y = 2.8)
    if (this.raycaster.ray.intersectPlane(this.aimPlane, hitPoint)) {
      const clampedAim = clampPointToStageBound(hitPoint.x, hitPoint.z, this.currentStage, 0, false);
      hitPoint.x = clampedAim.x;
      hitPoint.z = clampedAim.z;
      const floorY = getStageFloorHeight(hitPoint.x, hitPoint.z, this.currentStage);
      this.manualAimPos.set(hitPoint.x, floorY + 2.6, hitPoint.z);
      this.aimReticleGroup.position.set(hitPoint.x, floorY + 0.14, hitPoint.z);
    }
  }

  // ----------------------------------------------------
  // Particles (Atmospheric Magic Stardust / Embers)
  // ----------------------------------------------------
  private initParticles() {
    const count = this.qualityConfig.ambientParticleCount;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * (this.ARENA_RADIUS * 2);
      pos[i * 3 + 1] = Math.random() * 26;
      pos[i * 3 + 2] = (Math.random() - 0.5) * (this.ARENA_RADIUS * 2);
    }

    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));

    const mat = new THREE.PointsMaterial({
      color: 0xc4b5fd,
      size: 0.28,
      transparent: true,
      opacity: 0.85
    });

    this.ambientParticles = new THREE.Points(geo, mat);
    this.scene.add(this.ambientParticles);

    // Living crypt torch embers & suspended light-shaft dust motes
    const emberCount = 110;
    const emberGeo = new THREE.BufferGeometry();
    const emberPos = new Float32Array(emberCount * 3);
    for (let i = 0; i < emberCount; i++) {
      emberPos[i * 3] = (Math.random() - 0.5) * 136;
      emberPos[i * 3 + 1] = 0.6 + Math.random() * 14;
      emberPos[i * 3 + 2] = (Math.random() - 0.5) * 136;
    }
    emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
    const emberMat = new THREE.PointsMaterial({
      color: 0xfdba74,
      size: 0.24,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.dustEmberPoints = new THREE.Points(emberGeo, emberMat);
    this.scene.add(this.dustEmberPoints);
  }

  // ----------------------------------------------------
  // Reusable Floating Text & Shockwave Pools (Zero GC spikes!)
  // ----------------------------------------------------
  private initTextPool() {
    for (let i = 0; i < 16; i++) {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 64;
      const ctx = canvas.getContext('2d')!;
      const texture = new THREE.CanvasTexture(canvas);
      const spriteMat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false });
      const sprite = new THREE.Sprite(spriteMat);
      sprite.scale.set(6.5, 1.6, 1);
      sprite.visible = false;
      this.textGroup.add(sprite);

      this.textSlots.push({
        canvas,
        ctx,
        texture,
        sprite,
        active: false,
        pos: new THREE.Vector3(),
        vy: 0.12,
        life: 0,
        maxLife: 50
      });
    }
  }

  private initShockwavePool() {
    const geo = new THREE.RingGeometry(0.6, 1.1, 32);
    for (let i = 0; i < 6; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      this.vfxGroup.add(mesh);
      this.shockwavePool.push(mesh);
    }
  }

  private initSparkPool() {
    if (this.sparkPool.length > 0) return;
    const sparkGeo = new THREE.BoxGeometry(0.055, 0.055, 0.36);
    for (let i = 0; i < 36; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const mesh = new THREE.Mesh(sparkGeo, mat);
      mesh.visible = false;
      this.vfxGroup.add(mesh);
      this.sparkPool.push({
        mesh,
        mat,
        active: false,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 20
      });
    }
  }

  public spawnSparks(x: number, y: number, z: number, colorHex = 0xfde047, count = 14) {
    let spawned = 0;
    for (let i = 0; i < this.sparkPool.length && spawned < count; i++) {
      const s = this.sparkPool[i];
      if (s.active) continue;
      s.active = true;
      s.mesh.visible = true;
      s.mesh.position.set(x, y, z);
      const ang = Math.random() * Math.PI * 2;
      const spd = 6 + Math.random() * 11;
      s.vx = Math.cos(ang) * spd;
      s.vy = 2.5 + Math.random() * 8.5;
      s.vz = Math.sin(ang) * spd;
      s.maxLife = 0.28 + Math.random() * 0.22;
      s.life = s.maxLife;
      s.mat.color.setHex(spawned % 3 === 0 ? 0xffffff : colorHex);
      s.mat.opacity = 1;
      s.mesh.scale.set(1, 1, 1);
      spawned++;
    }
  }

  public triggerCameraRecoil(
    kind: 'cast' | 'melee' | 'bash' | 'block' | 'parry' | 'hurt',
    intensity = 1.0,
    dirRight = 0
  ) {
    if (kind === 'cast') {
      this.recoilPitch += 0.022 * intensity;
      this.recoilZ += 0.04 * intensity;
    } else if (kind === 'melee') {
      this.recoilPitch -= 0.048 * intensity;
      this.recoilYaw -= 0.04 * intensity;
      this.recoilRoll += 0.045 * intensity;
    } else if (kind === 'bash') {
      this.recoilPitch += 0.052 * intensity;
      this.recoilZ -= 0.14 * intensity;
      this.recoilRoll -= 0.042 * intensity;
    } else if (kind === 'block') {
      this.recoilPitch += 0.042 * intensity;
      this.recoilZ += 0.10 * intensity;
      this.recoilRoll += (Math.random() - 0.5) * 0.05 * intensity;
    } else if (kind === 'parry') {
      this.recoilPitch += 0.078 * intensity;
      this.recoilRoll -= 0.068 * intensity;
      this.recoilZ -= 0.08 * intensity;
    } else if (kind === 'hurt') {
      const side = dirRight !== 0 ? Math.sign(dirRight) : (Math.random() < 0.5 ? -1 : 1);
      this.recoilPitch += 0.075 * intensity;
      this.recoilYaw -= dirRight * 0.095 * intensity;
      this.recoilRoll -= side * 0.09 * intensity;
      this.recoilZ += 0.14 * intensity;
    }
  }

  // Spawn 3D Floating Combat Text in World (Pooled, zero DOM or texture creation)
  public spawnFloatingText(text: string, pos: THREE.Vector3, color = '#fbbf24') {
    let slot = this.textSlots.find((s) => !s.active);
    if (!slot) {
      slot = this.textSlots.reduce((a, b) => (a.life < b.life ? a : b));
    }
    const ctx = slot.ctx;
    ctx.clearRect(0, 0, 256, 64);
    ctx.fillStyle = color;
    ctx.font = 'bold 36px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = '#000000';
    ctx.shadowBlur = 8;
    ctx.fillText(text, 128, 44);

    slot.texture.needsUpdate = true;
    slot.pos.copy(pos);
    slot.sprite.position.copy(pos);
    slot.sprite.material.opacity = 1.0;
    slot.sprite.visible = true;
    slot.life = 50;
    slot.maxLife = 50;
    slot.active = true;
  }

  public spawnShockwave(pos: THREE.Vector3, color = 0x38bdf8, maxScale = 5.5) {
    let sw = this.shockwavePool.pop();
    if (!sw) {
      const geo = new THREE.RingGeometry(0.6, 1.1, 32);
      const mat = new THREE.MeshBasicMaterial({
        color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      sw = new THREE.Mesh(geo, mat);
      sw.rotation.x = -Math.PI / 2;
      this.vfxGroup.add(sw);
    } else {
      (sw.material as THREE.MeshBasicMaterial).color.set(color);
      sw.visible = true;
    }
    sw.position.copy(pos);
    sw.scale.set(0.2, 0.2, 0.2);
    (sw.material as THREE.MeshBasicMaterial).opacity = 0.9;
    this.activeShockwaves.push({ mesh: sw, scale: 0.2, maxScale, alpha: 0.9 });
  }

  // ----------------------------------------------------
  // Lightweight High-Speed Startup (<30ms, Zero Startup Freeze!)
  // ----------------------------------------------------
  private prewarmShaders(initialSave?: GameSave, skipCompile = false) {
    const save = initialSave || ({
      activeSkin: 'default',
      wands: {},
      pets: {},
      selectedLocation: 0
    } as any);

    // 1. Initialize Player Wizard Rig
    const skinKey = save.activeSkin || 'default';
    const playerSig = 'player_' + skinKey;
    this.playerRig = createWizardRig(true, save);
    this.playerRig.signature = playerSig;
    this.playerRig.staffLight = this.playerStaffLight;
    this.playerRigPool.set(playerSig, this.playerRig);
    this.scene.add(this.playerRig.root);

    // 2. Initialize Initial Default Enemy Rig (Instant single instance; others pool lazily on-demand)
    const enemySig = getEnemyRigSignature('fire', false, 'demon');
    this.enemyRig = createWizardRig(false, save, {
      enemyType: 'fire',
      isBoss: false,
      name: 'demon'
    });
    this.enemyRig.signature = enemySig;
    this.enemyRig.staffLight = this.enemyStaffLight;
    this.enemyRig.root.position.set(26, 0, 0);
    this.enemyRig.root.visible = false;
    this.scene.add(this.enemyRig.root);
    this.enemyRigPool.set(enemySig, [this.enemyRig]);

    // 3. Batching & Matrix Freezing for all static architectural meshes (Zero CPU overhead!)
    const dynamicObjects = new Set<THREE.Object3D>();
    this.hangingCages.forEach((hc) => dynamicObjects.add(hc));
    this.manaCrystals.forEach((mc) => mc.crystal.traverse((child) => dynamicObjects.add(child)));
    this.breakableProps.forEach((bp) => dynamicObjects.add(bp.mesh));
    this.tombSpawnLids.forEach((tl) => tl.lidGroup.traverse((child) => dynamicObjects.add(child)));
    this.floorTrapVisuals.forEach((ft) => ft.group.traverse((child) => dynamicObjects.add(child)));
    this.explosiveBarrelVisuals.forEach((eb) => eb.group.traverse((child) => dynamicObjects.add(child)));
    this.secretDoorVisuals.forEach((sd) => sd.group.traverse((child) => dynamicObjects.add(child)));
    this.secretSwitchVisuals.forEach((sw) => {
      dynamicObjects.add(sw.brick);
      dynamicObjects.add(sw.glow);
    });
    this.ayleidCrystalVisuals.forEach((cr) => {
      dynamicObjects.add(cr.crystal);
      dynamicObjects.add(cr.halo);
    });
    this.pendulumTrapVisuals.forEach((pt) => pt.pivot.traverse((child) => dynamicObjects.add(child)));
    if (this.altarLectern) {
      this.altarLectern.grimoireGroup.traverse((child) => dynamicObjects.add(child));
      this.altarLectern.candleFlames.forEach((fl) => dynamicObjects.add(fl));
    }

    this.arenaGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh && !dynamicObjects.has(obj)) {
        obj.matrixAutoUpdate = false;
        obj.updateMatrix();
      }
    });

    // 4. Instant Pre-warming of WebGL Shader Programs onto GPU (Zero in-game hitching!)
    if (!skipCompile) {
      try {
        this.renderer.compile(this.scene, this.camera);
      } catch (e) {
        console.warn('WebGL renderer precompile note:', e);
      }
    }
  }

  private pushOutFromCover(x: number, z: number, entityRadius: number, currentWorldY?: number): { x: number; z: number } {
    let outX = x;
    let outZ = z;
    if (this.currentStage < 5 && currentWorldY !== undefined) {
      const maxStepUp = 1.35;
      const sampleR = Math.max(0.85, entityRadius * 0.92);
      let pushX = 0;
      let pushZ = 0;
      let hitCliff = false;
      for (let s = 0; s < 8; s++) {
        const ang = (s * Math.PI) / 4;
        const sx = outX + Math.cos(ang) * sampleR;
        const sz = outZ + Math.sin(ang) * sampleR;
        const sy = getStageFloorHeight(sx, sz, this.currentStage);
        if (sy - currentWorldY > maxStepUp) {
          hitCliff = true;
          pushX -= Math.cos(ang);
          pushZ -= Math.sin(ang);
        }
      }
      if (hitCliff) {
        const plen = Math.hypot(pushX, pushZ) || 1;
        outX += (pushX / plen) * 0.55;
        outZ += (pushZ / plen) * 0.55;
        if (getStageFloorHeight(outX, outZ, this.currentStage) - currentWorldY > maxStepUp) {
          outX += (pushX / plen) * 0.9;
          outZ += (pushZ / plen) * 0.9;
        }
      }
    }
    for (const pillar of this.coverPillars) {
      if (pillar.shape === 'box' && pillar.halfW !== undefined && pillar.halfD !== undefined) {
        if (pillar.halfW <= 0 || pillar.halfD <= 0) continue;
        const rot = pillar.rotY || 0;
        const c = rot ? Math.cos(rot) : 1;
        const s = rot ? Math.sin(rot) : 0;
        const relX = outX - pillar.pos.x;
        const relZ = outZ - pillar.pos.z;
        const lx = rot ? relX * c - relZ * s : relX;
        const lz = rot ? relX * s + relZ * c : relZ;

        const closestX = Math.max(-pillar.halfW, Math.min(pillar.halfW, lx));
        const closestZ = Math.max(-pillar.halfD, Math.min(pillar.halfD, lz));
        const dx = lx - closestX;
        const dz = lz - closestZ;
        const dist = Math.hypot(dx, dz);
        if (dist < entityRadius) {
          let newLx = lx;
          let newLz = lz;
          if (dist > 0.0005) {
            newLx = closestX + (dx / dist) * entityRadius;
            newLz = closestZ + (dz / dist) * entityRadius;
          } else {
            const penX = pillar.halfW - Math.abs(lx);
            const penZ = pillar.halfD - Math.abs(lz);
            if (penX < penZ) {
              newLx = lx >= 0 ? pillar.halfW + entityRadius : -(pillar.halfW + entityRadius);
            } else {
              newLz = lz >= 0 ? pillar.halfD + entityRadius : -(pillar.halfD + entityRadius);
            }
          }
          outX = pillar.pos.x + (rot ? newLx * c + newLz * s : newLx);
          outZ = pillar.pos.z + (rot ? -newLx * s + newLz * c : newLz);
        }
      } else {
        if (pillar.radius <= 0) continue;
        const pdx = outX - pillar.pos.x;
        const pdz = outZ - pillar.pos.z;
        const pdist = Math.hypot(pdx, pdz);
        const minP = pillar.radius + entityRadius;
        if (pdist < minP && pdist > 0.001) {
          outX = pillar.pos.x + (pdx / pdist) * minP;
          outZ = pillar.pos.z + (pdz / pdist) * minP;
        }
      }
    }
    return { x: outX, z: outZ };
  }

  // ----------------------------------------------------
  // Agile 3D Shift Dash / Dodge
  // ----------------------------------------------------
  public triggerDash(eng: GameEngine) {
    if (!eng.p1 || !eng.running || eng.paused || this.dashCooldown > 0) return;
    if (!eng.tryConsumeDashStamina(22)) return;

    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    forward.y = 0;
    if (forward.lengthSq() > 0.0001) {
      forward.normalize();
    } else {
      forward.set(0, 0, 1);
    }
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion);
    right.y = 0;
    if (right.lengthSq() > 0.0001) {
      right.normalize();
    } else {
      right.set(1, 0, 0);
    }

    let dx = 0;
    let dz = 0;
    if (eng.keys.forward) { dx += forward.x; dz += forward.z; }
    if (eng.keys.backward) { dx -= forward.x; dz -= forward.z; }
    if (eng.keys.left) { dx -= right.x; dz -= right.z; }
    if (eng.keys.right) { dx += right.x; dz += right.z; }
    if (Math.abs(eng.keys.analogMoveY) > 0.12) {
      dx += forward.x * eng.keys.analogMoveY;
      dz += forward.z * eng.keys.analogMoveY;
    }
    if (Math.abs(eng.keys.analogMoveX) > 0.12) {
      dx += right.x * eng.keys.analogMoveX;
      dz += right.z * eng.keys.analogMoveX;
    }

    const len = Math.hypot(dx, dz);
    let dirX = 0;
    let dirZ = 0;

    if (len > 0.01) {
      dirX = dx / len;
      dirZ = dz / len;
    } else {
      dirX = forward.x;
      dirZ = forward.z;
    }

    const perkMods = calculatePerkModifiers(eng.save.perks);
    const dashDist = 14.5 * perkMods.dashDistMult;
    let targetX = ((eng.p1 as any).x3d || 0) + dirX * dashDist;
    let targetZ = ((eng.p1 as any).z3d || 0) + dirZ * dashDist;

    // Stage-Shaped Hall/Valley Boundary with Smooth Sliding (allow passing into open North portal)
    const clampedDash = clampPointToStageBound(
      targetX,
      targetZ,
      this.currentStage,
      0.5,
      Boolean(eng.gateOpenTriggered && eng.castleStage < 5)
    );
    targetX = clampedDash.x;
    targetZ = clampedDash.z;

    // Obstacle & sheer-ledge push-out (supports pillars, rotated walls, and staircases/ramps)
    const pushedDash = this.pushOutFromCover(targetX, targetZ, 1.2, (eng.p1.y || 0) * 0.10);
    targetX = pushedDash.x;
    targetZ = pushedDash.z;

    (eng.p1 as any).x3d = targetX;
    (eng.p1 as any).z3d = targetZ;

    // Sync 2D coords
    eng.p1.x = 510 + ((eng.p1 as any).x3d / (this.ARENA_RADIUS - 4)) * 380;
    eng.p1.z = ((eng.p1 as any).z3d / (this.ARENA_RADIUS - 4)) * 380;

    // Visual & Sound Feedback
    eng.spawnParticles(eng.p1.x + 40, 520, 24, { color: '#c084fc', spdMin: 4, spdMax: 11, up: 4 });
    const pPos = this.playerRig.root.position;
    this.spawnFloatingText(t('sceneDashFloat'), new THREE.Vector3(targetX, pPos.y + 2.5, targetZ), '#c084fc');
    this.spawnShockwave(new THREE.Vector3(targetX, getStageFloorHeight(targetX, targetZ, this.currentStage) + 0.4, targetZ), 0xc084fc, 5.5);
    Sound.jump();

    this.dashCooldown = Math.max(12, Math.round(28 * perkMods.dashCdMult));
  }

  // ----------------------------------------------------
  // Dynamic 3D Location Atmosphere, Sky, Fog & Lighting
  // ----------------------------------------------------
  public applyLocationTheme(loc: LocationConfig) {
    if (!loc) return;
    if (this.currentStage >= 5) {
      this.applyStageAtmosphere(5);
      return;
    }

    // Preserve Stage 1-4 dark-to-light progression lighting & fog; apply only subtle rune/sky accents
    this.applyStageAtmosphere(this.currentStage);
    const profile = getLocationAtmosphereProfile(loc);

    if (this.skyCanvas && this.skyTex) {
      drawLocationSkyCanvas(this.skyCanvas, this.skyTex, loc, false);
    }
    if (this.mountainCanvas && this.mountainTex) {
      drawLocationMountainCanvas(this.mountainCanvas, this.mountainTex, loc, false);
    }

    const stageMeta = CASTLE_STAGE_META[this.currentStage] || CASTLE_STAGE_META[1];
    const glowHex = stageMeta.accentHex;
    if (this.runeFloorMesh) {
      (this.runeFloorMesh.material as THREE.MeshBasicMaterial).color.setStyle(glowHex);
    }
    if (this.innerRuneMesh) {
      (this.innerRuneMesh.material as THREE.MeshBasicMaterial).color.setStyle(glowHex);
    }
    if (this.altarVisual) {
      this.altarVisual.runeMat.color.setStyle(glowHex);
      (this.altarVisual.sigilSprite.material as THREE.SpriteMaterial).color.setStyle(glowHex);
    }
    if (this.zodiacRing) {
      (this.zodiacRing.material as THREE.MeshBasicMaterial).color.setStyle(glowHex);
    }
    this.monolithRunes.forEach((rm) => {
      rm.color.setStyle(glowHex);
      rm.emissive.setStyle(glowHex);
    });
    this.monolithApexes.forEach((am) => {
      am.color.setStyle(glowHex);
      am.emissive.setStyle(glowHex);
    });
    if (this.ambientParticles) {
      const pMat = this.ambientParticles.material as THREE.PointsMaterial;
      pMat.color.setStyle(stageMeta.accentHex);
      pMat.size = Math.min(profile.particleSize, this.currentStage === 1 ? 0.22 : 0.30);
    }
  }

  // ----------------------------------------------------
  // Synchronize Simulation State from GameEngine
  // ----------------------------------------------------
  public syncFromEngine(eng: GameEngine) {
    if (this.isDisposed || !this.isInitialized || this.isContextLost) return;
    if (eng.castleStage && eng.castleStage !== this.currentStage) {
      this.rebuildStage(eng.castleStage, eng.save);
    }
    if (!eng.onResetDash) {
      eng.onResetDash = () => {
        this.dashCooldown = 0;
      };
    }
    const time = this.clock.getElapsedTime();
    const dt = this.lastSyncTime > 0 ? Math.min(0.05, Math.max(0.001, time - this.lastSyncTime)) : 1 / 60;
    this.lastSyncTime = time;

    // 1. Ensure Player & Enemy Wizard Rigs are Initialized and Dynamically Kept in Sync
    const currentSkin = eng.save.activeSkin || 'default';
    const playerSig = 'player_' + currentSkin;
    if (!this.playerRig || this.playerRig.signature !== playerSig) {
      if (this.playerRig) {
        this.playerRig.root.visible = false;
        this.scene.remove(this.playerRig.root);
        this.playerRigPool.set(this.playerRig.signature || '', this.playerRig);
      }
      const existingPlayer = this.playerRigPool.get(playerSig);
      if (existingPlayer) {
        this.playerRig = existingPlayer;
        this.playerRig.root.visible = true;
        this.scene.add(this.playerRig.root);
      } else {
        this.playerRig = createWizardRig(true, eng.save);
        this.playerRig.signature = playerSig;
        this.scene.add(this.playerRig.root);
        this.playerRigPool.set(playerSig, this.playerRig);
      }
      this.playerRig.staffLight = this.playerStaffLight;
    }

    const enemyType = eng.p2?.enemyType || (eng.p2?.isBoss ? 'fire' : 'necro');
    const isBoss = !!eng.p2?.isBoss;
    const enemyName = (eng as any).currentBossName || (eng as any).currentEnemyTypeName || '';
    const enemySig = getEnemyRigSignature(enemyType, isBoss, enemyName, eng.p2?.colors);

    if (!this.enemyRig || this.enemyRig.signature !== enemySig) {
      if (this.enemyRig) {
        this.enemyRig.root.visible = false;
        this.scene.remove(this.enemyRig.root);
        const pool = this.enemyRigPool.get(this.enemyRig.signature || '') || [];
        pool.push(this.enemyRig);
        this.enemyRigPool.set(this.enemyRig.signature || '', pool);
      }
      const pool = this.enemyRigPool.get(enemySig);
      if (pool && pool.length > 0) {
        this.enemyRig = pool.pop()!;
        this.enemyRig.root.visible = true;
        this.enemyRig.root.rotation.set(0, 0, 0);
        this.enemyRig.bodyGroup.position.y = 0;
        this.enemyRig.bodyGroup.rotation.set(0, 0, 0);
        if (this.enemyRig.leftKnee) this.enemyRig.leftKnee.rotation.x = 0;
        if (this.enemyRig.rightKnee) this.enemyRig.rightKnee.rotation.x = 0;
        this.scene.add(this.enemyRig.root);
      } else {
        this.enemyRig = createWizardRig(false, eng.save, {
          colors: eng.p2?.colors,
          isBoss: eng.p2?.isBoss,
          enemyType: eng.p2?.enemyType,
          name: enemyName
        });
        this.enemyRig.signature = enemySig;
        this.scene.add(this.enemyRig.root);
      }
      this.enemyRig.staffLight = this.enemyStaffLight;
      this.enemyCollapseTriggered = false;
      this.enemyCollapseProgress = 0;
      this.enemyCorpseTimer = 0;
    }

    // 2. Location Atmosphere Theme (from 20 Gothic Locations)
    const locId = eng.save.selectedLocation || 0;
    if (this.cachedLocId !== locId) {
      this.cachedLocId = locId;
      const loc = LOCATIONS[locId] || LOCATIONS[0];
      this.applyLocationTheme(loc);
    }

    // Rotate Floor Runes & Bob Jump Pads
    this.runeFloorMesh.rotation.z = time * 0.22;
    if (this.innerRuneMesh) {
      this.innerRuneMesh.rotation.z = -time * 0.35;
      (this.innerRuneMesh.material as THREE.MeshBasicMaterial).opacity = 0.24 + Math.sin(time * 2.5) * 0.08;
    }
    this.aimOuterRing.rotation.z = time * 2.5;

    // Animate Celestial Sky Dome, Starfield & Floating Monoliths
    if (this.zodiacRing) this.zodiacRing.rotation.z = time * 0.08;
    if (this.starsObj) this.starsObj.rotation.y = time * 0.015;
    if (this.updateMonoliths) this.updateMonoliths(time);

    // Sway hanging gibbet cages on dungeon draft
    for (let i = 0; i < this.hangingCages.length; i++) {
      const cage = this.hangingCages[i];
      cage.rotation.z = Math.sin(time * 0.8 + i * 1.5) * 0.035;
      cage.rotation.x = Math.cos(time * 0.7 + i * 1.2) * 0.035;
    }
    for (let i = 0; i < this.brazierLights.length; i++) {
      this.brazierLights[i].intensity = 2.8 + Math.sin(time * 7.5 + i * 2.3) * 0.45 + Math.sin(time * 16.8 + i) * 0.22;
    }
    for (let i = 0; i < this.wallTorchLights.length; i++) {
      this.wallTorchLights[i].intensity = 3.2 + Math.sin(time * 8.5 + i * 1.8) * 0.45 + Math.sin(time * 18.2 + i * 3.1) * 0.2;
    }
    if (this.chandelierLight) {
      this.chandelierLight.intensity = 4.2 + Math.sin(time * 6.0) * 0.35 + Math.sin(time * 14.5) * 0.15;
    }

    // Dynamic Organic Flame Simulation (multi-harmonic realistic flame turbulence & flicker)
    for (let i = 0; i < this.dynamicFlames.length; i++) {
      const df = this.dynamicFlames[i];
      const ph = df.phase;
      const sx = 0.88 + Math.sin(time * 13.5 + ph) * 0.16 + Math.sin(time * 27.2 + ph * 1.5) * 0.08;
      const sy = 0.92 + Math.sin(time * 10.8 + ph * 0.8) * 0.22 + Math.cos(time * 22.4 + ph * 1.9) * 0.12;
      const sz = 0.88 + Math.cos(time * 14.1 + ph * 1.2) * 0.16 + Math.sin(time * 26.5 + ph * 0.7) * 0.08;
      df.mesh.scale.set(df.baseScale.x * sx, df.baseScale.y * sy, df.baseScale.z * sz);
      df.mesh.rotation.y = time * 2.5 + ph;
      df.mesh.rotation.z = Math.sin(time * 8.5 + ph) * 0.1;
      if (df.light && df.baseLight > 0) {
        df.light.intensity = df.baseLight + Math.sin(time * 8.2 + ph) * 0.45 + Math.sin(time * 19.5 + ph * 2.2) * 0.25;
      }
    }

    // Portcullis Gate Raising Animation & Exit Staircase Walk-Through Check
    if (eng.gateOpenTriggered && !this.isGateOpen) {
      this.isGateOpen = true;
    }
    if (this.isGateOpen && this.portcullisGrateMesh) {
      if (this.gateAnimY < 19.0) {
        this.gateAnimY = Math.min(19.0, this.gateAnimY + 0.14);
        this.portcullisGrateMesh.position.y = this.gateAnimY;
      }
      if (eng.p1 && eng.castleStage < 5 && eng.gateOpenTriggered && !this.gateTransitionTriggered) {
        const pPos = this.playerRig.root.position;
        const gatePos = getStageNorthGatePos(eng.castleStage);
        if (Math.abs(pPos.x - gatePos.x) < 7.2 && pPos.z <= gatePos.z) {
          this.gateTransitionTriggered = true;
          if (this.onGateEnter) {
            const cb = this.onGateEnter;
            this.onGateEnter = undefined;
            cb();
          } else {
            eng.advanceToNextStage();
          }
        }
      }
    }

    // Mountain Castle Vista Flags fluttering in wind
    if (this.isMenuVista && this.vistaFlags.length > 0) {
      for (let i = 0; i < this.vistaFlags.length; i++) {
        const flag = this.vistaFlags[i];
        flag.rotation.y = Math.sin(time * 3.8 + i * 1.3) * 0.35 + 0.2;
        flag.rotation.z = Math.cos(time * 4.5 + i * 0.9) * 0.15;
      }
    }

    // Breakable Props Respawn Tick
    for (const bp of this.breakableProps) {
      if (bp.destroyed && bp.respawnT > 0) {
        bp.respawnT--;
        if (bp.respawnT <= 0) {
          bp.destroyed = false;
          bp.hp = bp.type === 'barrel' ? 2 : 1;
          bp.mesh.visible = true;
          bp.mesh.scale.set(1, 1, 1);
        }
      }
    }

    // Animate & Check Alchemical Potion Flasks (Red HP / Blue Mana / Green Shield)
    for (let idx = 0; idx < this.manaCrystals.length; idx++) {
      const mc = this.manaCrystals[idx];
      mc.crystal.rotation.y = time * 1.15 + idx * 0.9;
      mc.crystal.rotation.z = Math.sin(time * 1.8 + idx) * 0.08;
      mc.crystal.position.y = 2.45 + Math.sin(time * 2.6 + idx * 1.1) * 0.22;

      if (mc.respawnT > 0) {
        mc.respawnT--;
        mc.crystal.visible = false;
      } else {
        mc.crystal.visible = true;
        if (eng.p1 && eng.p1.hp > 0) {
          const pPos = this.playerRig.root.position;
          const flaskFloorY = mc.pos.y - 2.55;
          if (Math.hypot(pPos.x - mc.pos.x, pPos.z - mc.pos.z) < 4.8 && Math.abs(pPos.y - flaskFloorY) < 3.4) {
            const picked = eng.collectArenaPotionFlask(mc.kind);
            if (picked.collected) {
              mc.respawnT = 240;
              if (mc.kind === 'health') {
                Sound.power();
                this.spawnShockwave(new THREE.Vector3(mc.pos.x, flaskFloorY + 1.8, mc.pos.z), 0xef4444, 4.8);
                this.spawnFloatingText(t('sceneRegenPickup', { amt: picked.amount }), new THREE.Vector3(mc.pos.x, flaskFloorY + 4.0, mc.pos.z), '#f87171');
              } else if (mc.kind === 'mana') {
                Sound.power();
                this.spawnShockwave(new THREE.Vector3(mc.pos.x, flaskFloorY + 1.8, mc.pos.z), 0x38bdf8, 4.8);
                this.spawnFloatingText(t('sceneManaPickup', { amt: picked.amount }), new THREE.Vector3(mc.pos.x, flaskFloorY + 4.0, mc.pos.z), '#38bdf8');
              } else {
                Sound.block();
                Sound.power();
                this.spawnShockwave(new THREE.Vector3(mc.pos.x, flaskFloorY + 1.8, mc.pos.z), 0x22c55e, 4.8);
                this.spawnFloatingText(t('sceneShieldPickup', { amt: picked.amount }), new THREE.Vector3(mc.pos.x, flaskFloorY + 4.0, mc.pos.z), '#4ade80');
              }
            }
          }
        }
      }
    }

    // Location-driven Atmospheric Particle Behaviors (snow/leaves fall & drift, embers/void rise, stars/dust shimmer)
    if (this.ambientParticles) {
      const posAttr = this.ambientParticles.geometry.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const count = arr.length / 3;
      const mode = this.currentParticleMode;

      for (let i = 0; i < count; i++) {
        const ix = i * 3;
        const iy = ix + 1;
        const iz = ix + 2;

        if (mode === 'snow') {
          arr[iy] -= 0.048;
          arr[ix] += Math.sin(time * 0.9 + i * 0.37) * 0.025;
          arr[iz] += Math.cos(time * 0.7 + i * 0.41) * 0.02;
          if (arr[iy] < 0.2) {
            arr[iy] = 26;
            arr[ix] = (Math.random() - 0.5) * (this.ARENA_RADIUS * 2);
            arr[iz] = (Math.random() - 0.5) * (this.ARENA_RADIUS * 2);
          }
        } else if (mode === 'leaves' || mode === 'petals') {
          arr[iy] -= 0.034;
          arr[ix] += Math.sin(time * 1.4 + i * 0.6) * 0.045;
          arr[iz] += Math.cos(time * 1.1 + i * 0.5) * 0.035;
          if (arr[iy] < 0.2) {
            arr[iy] = 26;
            arr[ix] = (Math.random() - 0.5) * (this.ARENA_RADIUS * 2);
            arr[iz] = (Math.random() - 0.5) * (this.ARENA_RADIUS * 2);
          }
        } else if (mode === 'embers' || mode === 'void') {
          arr[iy] += 0.058;
          arr[ix] += Math.sin(time * 2.2 + i * 0.8) * 0.022;
          arr[iz] += Math.cos(time * 1.9 + i * 0.7) * 0.022;
          if (arr[iy] > 26) {
            arr[iy] = 0.2;
            arr[ix] = (Math.random() - 0.5) * (this.ARENA_RADIUS * 2);
            arr[iz] = (Math.random() - 0.5) * (this.ARENA_RADIUS * 2);
          }
        } else {
          arr[iy] += 0.024;
          arr[ix] += Math.sin(time * 0.8 + i) * 0.012;
          if (arr[iy] > 26) {
            arr[iy] = 0.2;
            arr[ix] = (Math.random() - 0.5) * (this.ARENA_RADIUS * 2);
            arr[iz] = (Math.random() - 0.5) * (this.ARENA_RADIUS * 2);
          }
        }
      }
      posAttr.needsUpdate = true;
    }

    // Drift living torch embers & crypt dust motes
    if (this.dustEmberPoints) {
      const eAttr = this.dustEmberPoints.geometry.attributes.position as THREE.BufferAttribute;
      const eArr = eAttr.array as Float32Array;
      const eCount = eArr.length / 3;
      for (let i = 0; i < eCount; i++) {
        const ix = i * 3;
        eArr[ix] += Math.sin(time * 1.4 + i * 0.9) * 0.014;
        eArr[ix + 1] += 0.022 + (i % 3) * 0.006;
        eArr[ix + 2] += Math.cos(time * 1.2 + i * 0.7) * 0.014;
        if (eArr[ix + 1] > 16) {
          eArr[ix + 1] = 0.4 + Math.random() * 1.2;
          if (this.fireSources.length > 0 && i % 2 === 0) {
            const fs = this.fireSources[i % this.fireSources.length];
            eArr[ix] = fs.x + (Math.random() - 0.5) * 3.0;
            eArr[ix + 2] = fs.z + (Math.random() - 0.5) * 3.0;
          } else {
            eArr[ix] = (Math.random() - 0.5) * 130;
            eArr[ix + 2] = (Math.random() - 0.5) * 130;
          }
        }
      }
      eAttr.needsUpdate = true;
    }

    // 3D spatialized fire crackle from nearest brazier / wall sconce or lit hand torch
    this.fireCrackleTimer -= dt;
    if (this.fireCrackleTimer <= 0) {
      this.fireCrackleTimer = 0.48 + Math.random() * 0.52;
      if (eng.running && !eng.paused && !this.isMenuVista && Sound.on) {
        const px = this.playerRig?.root.position.x ?? 0;
        const pz = this.playerRig?.root.position.z ?? 0;
        let bestX = px;
        let bestZ = pz;
        let bestDistSq = Infinity;
        for (const fs of this.fireSources) {
          const d2 = (fs.x - px) * (fs.x - px) + (fs.z - pz) * (fs.z - pz);
          if (d2 < bestDistSq) {
            bestDistSq = d2;
            bestX = fs.x;
            bestZ = fs.z;
          }
        }
        if (bestDistSq < 36 * 36) {
          Sound.fireCrackle(bestX, bestZ, 0.85);
        } else if (eng.playerTorchLit && this.playerTorchLit) {
          Sound.fireCrackle(px - 0.5, pz + 0.4, 0.45);
        }
      }
    }

    // Sync Interactive Chests (Hinged Lid Animation + Golden Shimmer)
    const chests = eng.arenaChests || [];
    for (const cVis of this.interactiveChests) {
      const cState = chests.find((c) => c.id === cVis.id);
      const isOpen = Boolean(cState?.opened);
      const targetRot = isOpen ? -1.28 : 0;
      cVis.lidPivot.rotation.x = THREE.MathUtils.lerp(cVis.lidPivot.rotation.x, targetRot, 0.14);
      cVis.shimmer.visible = !isOpen;
      if (!isOpen) {
        const sc = 2.1 + Math.sin(time * 3.5 + cVis.id) * 0.35;
        cVis.shimmer.scale.set(sc, sc, 1);
      }
    }

    // Sync Fallen Skeleton Corpses & 3D Skeleton Equipment Drops
    this.syncFallenCorpses(eng, time);
    this.syncGroundDrops(eng, time);

    // Sync Stepped Altar Pulse, Summoning Portals, Interactive Floor Traps, Explosive Barrels & Impact Events
    this.syncArenaInteractiveFeatures(eng, time);

    if (this.cameraMode === 'first_person') {
      const turnSpeed = 2.6 * dt;
      if (eng.keys.turnLeft) this.cameraControl.yaw += turnSpeed;
      if (eng.keys.turnRight) this.cameraControl.yaw -= turnSpeed;
    }

    // ----------------------------------------------------
    // 3. Camera-Relative 3D Movement Handling (WASD / Arrow Keys)
    // Synchronized with camera look vector (W forward, S backward, A left, D right)
    // ----------------------------------------------------
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    forward.y = 0;
    if (forward.lengthSq() > 0.0001) {
      forward.normalize();
    } else {
      forward.set(0, 0, 1);
    }
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion);
    right.y = 0;
    if (right.lengthSq() > 0.0001) {
      right.normalize();
    } else {
      right.set(1, 0, 0);
    }

    if (eng.p1) {
      if ((eng.p1 as any).x3d === undefined) {
        const sp = getPlayerSpawnPos(this.currentStage);
        (eng.p1 as any).x3d = sp.x;
        (eng.p1 as any).z3d = sp.z;
      }

      if (this.dashCooldown > 0) {
        this.dashCooldown--;
      }

      let moveX = 0;
      let moveZ = 0;

      if (eng.keys.forward) {
        moveX += forward.x;
        moveZ += forward.z;
      }
      if (eng.keys.backward) {
        moveX -= forward.x;
        moveZ -= forward.z;
      }
      if (eng.keys.left) {
        moveX -= right.x;
        moveZ -= right.z;
      }
      if (eng.keys.right) {
        moveX += right.x;
        moveZ += right.z;
      }
      if (Math.abs(eng.keys.analogMoveY) > 0.10) {
        moveX += forward.x * eng.keys.analogMoveY;
        moveZ += forward.z * eng.keys.analogMoveY;
      }
      if (Math.abs(eng.keys.analogMoveX) > 0.10) {
        moveX += right.x * eng.keys.analogMoveX;
        moveZ += right.z * eng.keys.analogMoveX;
      }

      const moveLen = Math.hypot(moveX, moveZ);
      const isMoving = moveLen > 0.01;
      const moveMagnitude = Math.min(1, moveLen);
      const wantsSprint = Boolean(eng.keys.shift || eng.keys.analogSprint);
      const playerSprinting = Boolean(
        wantsSprint &&
          isMoving &&
          eng.p1.onGround &&
          !eng.p1.ducking &&
          !eng.p1.blocking &&
          eng.consumeSprintStamina()
      );

      if (isMoving) {
        const duckSlow = eng.p1.ducking ? 0.65 : 1.0;
        const blockSlow = eng.p1.blocking ? 0.75 : 1.0;
        const isGliding = Boolean((eng.p1 as any).isGliding);
        const airBoost = !eng.p1.onGround ? (isGliding ? 1.45 : 1.25) : 1.0;
        const sprintBoost = playerSprinting ? 1.45 : 1.0;
        const buffBoost = eng.p1.buffSpeed > 0 ? 1.50 : 1.0;

        // Base run speed tuned for swift, athletic, fluid movement + boots + Alteration perk
        const movePerks = calculatePerkModifiers(eng.save.perks);
        const speed = 0.78 * eng.armorSpeed() * movePerks.speedMult * moveMagnitude * buffBoost * sprintBoost * duckSlow * blockSlow * airBoost;
        const normX = (moveX / moveLen) * speed;
        const normZ = (moveZ / moveLen) * speed;

        let nextX = ((eng.p1 as any).x3d || 0) + normX;
        let nextZ = ((eng.p1 as any).z3d || 0) + normZ;

        // Stage-Shaped Boundary with Smooth Tangential Sliding (allow stepping through open North Gate)
        const clampedMove = clampPointToStageBound(
          nextX,
          nextZ,
          this.currentStage,
          0.5,
          Boolean(eng.gateOpenTriggered && eng.castleStage < 5)
        );
        nextX = clampedMove.x;
        nextZ = clampedMove.z;

        // Smooth sliding around cover pillars, obstacles & sheer elevation cliffs
        const pushedMove = this.pushOutFromCover(nextX, nextZ, 1.2, (eng.p1.y || 0) * 0.10);
        nextX = pushedMove.x;
        nextZ = pushedMove.z;

        (eng.p1 as any).x3d = nextX;
        (eng.p1 as any).z3d = nextZ;

        eng.p1.walkT = (eng.p1.walkT || 0) + 1;
      } else {
        eng.p1.walkT = 0;
      }



      // Sync 2D coordinates back to GameEngine proportionately (1:1 isotropic scale)
      eng.p1.x = 510 + ((eng.p1 as any).x3d / (this.ARENA_RADIUS - 4)) * 380;
      eng.p1.z = ((eng.p1 as any).z3d / (this.ARENA_RADIUS - 4)) * 380;

      // Position Player 3D Rig (Responsive, athletic high jump height!)
      const p3dX = (eng.p1 as any).x3d;
      const p3dY = eng.p1.y * 0.10;
      const p3dZ = (eng.p1 as any).z3d;
      this.playerRig.root.position.set(p3dX, p3dY, p3dZ);

      (eng.p1 as any).yaw = this.cameraControl.yaw;

      // Snappy, natural character turning without 360-degree flip glitches
      if (this.cameraMode === 'first_person') {
        this.playerRig.root.rotation.y = this.cameraControl.yaw;
      } else {
        const isAttacking = (eng.p1.castingT || 0) > 0 || (eng.p1.attackT || 0) > 0 || Boolean(eng.p1.blocking);
        const aimDx = this.manualAimPos.x - p3dX;
        const aimDz = this.manualAimPos.z - p3dZ;
        const hasAimTarget = Math.hypot(aimDx, aimDz) > 0.6;

        if (hasAimTarget) {
          const aimYaw = Math.atan2(aimDx, aimDz);
          (eng.p1 as any).yaw = aimYaw;
          if (isAttacking) {
            this.playerRig.root.rotation.y = lerpAngle(this.playerRig.root.rotation.y, aimYaw, 0.28);
          } else if (isMoving) {
            const moveYaw = Math.atan2(moveX, moveZ);
            this.playerRig.root.rotation.y = lerpAngle(this.playerRig.root.rotation.y, moveYaw, 0.20);
          }
        } else {
          if (isMoving) {
            const moveYaw = Math.atan2(moveX, moveZ);
            this.playerRig.root.rotation.y = lerpAngle(this.playerRig.root.rotation.y, moveYaw, 0.20);
          }
          (eng.p1 as any).yaw = this.playerRig.root.rotation.y;
        }
      }

      // Procedural Hat Tip Secondary Physics
      if (this.playerRig.hatTip) {
        this.playerRig.hatTip.position.y = 2.32 + Math.sin(time * 10) * (isMoving ? 0.06 : 0.02);
      }

      const isCasting = (eng.p1.castingT || 0) > 0 || eng.p1.attackT > 0;
      const isHurt = eng.p1.hurtT > 0;

      // 1. Smooth Procedural Blinking (Zero distortion, zero setTimeout!)
      this.playerRig.blinkTimer--;
      if (this.playerRig.blinkTimer <= 0) {
        this.playerRig.blinkTimer = Math.random() * 180 + 120;
        (this.playerRig as any).blinkT = 1.0;
      }
      if ((this.playerRig as any).blinkT !== undefined && (this.playerRig as any).blinkT > 0) {
        (this.playerRig as any).blinkT -= 0.12;
        const b = Math.max(0, (this.playerRig as any).blinkT);
        const blinkAmount = Math.sin(b * Math.PI);
        this.playerRig.eyelids.forEach((el) => {
          el.rotation.x = -Math.PI * 0.48 * (1 - blinkAmount);
        });
      }

      // 2. Dynamic Eyebrow Expressions (Determined Casting / Hurt Shock / Confident Idle)
      if (this.playerRig.eyebrowGroups && this.playerRig.eyebrowGroups.length >= 2) {
        [-1, 1].forEach((side, idx) => {
          const bg = this.playerRig.eyebrowGroups![idx];
          if (!bg) return;
          if (isHurt) {
            // Hurt shock: eyebrows arch high and tilt upward
            bg.position.y = THREE.MathUtils.lerp(bg.position.y, 0.04, 0.3);
            bg.rotation.z = THREE.MathUtils.lerp(bg.rotation.z, side * 0.18, 0.3);
          } else if (isCasting) {
            // Battle determination: eyebrows furrow inward and slant down sharply
            bg.position.y = THREE.MathUtils.lerp(bg.position.y, -0.035, 0.25);
            bg.rotation.z = THREE.MathUtils.lerp(bg.rotation.z, side * -0.42, 0.25);
          } else {
            // Noble confident resting arch
            bg.position.y = THREE.MathUtils.lerp(bg.position.y, 0, 0.15);
            bg.rotation.z = THREE.MathUtils.lerp(bg.rotation.z, -side * 0.22, 0.15);
          }
        });
      }

      // 3. Dynamic Mouth Incantation Chant & Expressions
      if (this.playerRig.jawHinge) {
        if (isCasting) {
          // Incantation shout: lower jaw drops naturally on hinge
          this.playerRig.jawHinge.rotation.x = THREE.MathUtils.lerp(this.playerRig.jawHinge.rotation.x, 0.28, 0.25);
        } else if (isHurt) {
          // Damage grimace
          this.playerRig.jawHinge.rotation.x = THREE.MathUtils.lerp(this.playerRig.jawHinge.rotation.x, 0.16, 0.3);
        } else {
          // Calm closed lips resting state
          this.playerRig.jawHinge.rotation.x = THREE.MathUtils.lerp(this.playerRig.jawHinge.rotation.x, 0, 0.15);
        }
      }
      if (this.playerRig.mouthGroup) {
        if (isCasting) {
          if (this.playerRig.mouthLowerLip) {
            this.playerRig.mouthLowerLip.position.y = THREE.MathUtils.lerp(this.playerRig.mouthLowerLip.position.y, -0.048, 0.25);
          }
          this.playerRig.mouthGroup.rotation.x = THREE.MathUtils.lerp(this.playerRig.mouthGroup.rotation.x, 0.14, 0.25);
        } else if (isHurt) {
          if (this.playerRig.mouthLowerLip) {
            this.playerRig.mouthLowerLip.position.y = THREE.MathUtils.lerp(this.playerRig.mouthLowerLip.position.y, -0.035, 0.3);
          }
          this.playerRig.mouthGroup.rotation.x = THREE.MathUtils.lerp(this.playerRig.mouthGroup.rotation.x, -0.08, 0.3);
        } else {
          if (this.playerRig.mouthLowerLip) {
            this.playerRig.mouthLowerLip.position.y = THREE.MathUtils.lerp(this.playerRig.mouthLowerLip.position.y, -0.022, 0.15);
          }
          this.playerRig.mouthGroup.rotation.x = THREE.MathUtils.lerp(this.playerRig.mouthGroup.rotation.x, 0, 0.15);
        }
      }

      // 4. Subdued Iris Focus Glow during Spellcasting
      if (this.playerRig.irisMeshes && this.playerRig.irisMeshes.length > 0) {
        const targetEmissive = isCasting ? 0.95 : 0.25;
        this.playerRig.irisMeshes.forEach((iris) => {
          const mat = iris.material as THREE.MeshPhysicalMaterial;
          if (mat && mat.emissiveIntensity !== undefined) {
            mat.emissiveIntensity = THREE.MathUtils.lerp(mat.emissiveIntensity, targetEmissive, 0.2);
          }
        });
      }

      // 5. Archmage Beard Secondary Sway Dynamics
      if (this.playerRig.beardGroup) {
        const beardSwayZ = Math.sin(time * 3.2) * (isMoving ? 0.08 : 0.025);
        const beardSwayX = isMoving ? Math.sin(this.playerRig.walkCycle || 0) * 0.08 : 0;
        this.playerRig.beardGroup.rotation.z = THREE.MathUtils.lerp(this.playerRig.beardGroup.rotation.z, beardSwayZ, 0.18);
        this.playerRig.beardGroup.rotation.x = THREE.MathUtils.lerp(this.playerRig.beardGroup.rotation.x, beardSwayX, 0.18);
      }

      // Continuous Smooth moveBlend Locomotion, Inertial Deceleration, Forward Sprint Lean & Dual-Phase Flex/Extend Kinematics
      const targetMoveBlend = isMoving ? 1.0 : 0.0;
      const prevMb = this.playerRig.moveBlend ?? 0;
      this.playerRig.moveBlend = THREE.MathUtils.lerp(
        prevMb,
        targetMoveBlend,
        isMoving ? 0.14 : 0.075
      );
      const mb = this.playerRig.moveBlend;
      const decelBoost = Math.max(0, prevMb - mb) * 8.0;
      const isSprinting = playerSprinting;

      if (mb > 0.01) {
        const strideStep = (isSprinting ? 0.23 : 0.18) * (0.28 + mb * 0.72);
        this.playerRig.walkCycle = (this.playerRig.walkCycle || 0) + strideStep;
      }

      const wc = this.playerRig.walkCycle || 0;
      if (eng.p1.onGround && mb > 0.28 && isMoving) {
        const pStepIdx = Math.floor(wc / Math.PI);
        if (pStepIdx !== this.playerFootstepStep) {
          this.playerFootstepStep = pStepIdx;
          Sound.footstepStone(isSprinting);
        }
      }
      const strideAmp = 0.58 + (isSprinting ? 0.14 : 0);
      const lSin = Math.sin(wc);
      const rSin = Math.sin(wc + Math.PI);

      // Dual-phase leg swing: negative thigh.rotation.x swings leg FORWARD (+Z), positive pushes BACK (-Z)
      const lThighTarget = -lSin * strideAmp * mb;
      const rThighTarget = -rSin * strideAmp * mb;

      // Knee visibly bends deeply on swing recovery (~60-70 deg) and extends almost straight on heel-strike/stance
      const lKneeFlex = Math.max(0, -Math.sin(wc + 0.15));
      const rKneeFlex = Math.max(0, -Math.sin(wc + Math.PI + 0.15));
      const kneeMax = 0.98 + (isSprinting ? 0.22 : 0);
      const targetLKnee = (0.03 + Math.pow(lKneeFlex, 1.1) * kneeMax) * mb + (1 - mb) * 0.02;
      const targetRKnee = (0.03 + Math.pow(rKneeFlex, 1.1) * kneeMax) * mb + (1 - mb) * 0.02;

      // Ankle dorsiflexion on forward reach (lifts pointed boot toe above hem) & plantarflexion on push-off
      const targetLAnkle = (-lSin * 0.26 + lKneeFlex * 0.18) * mb;
      const targetRAnkle = (-rSin * 0.26 + rKneeFlex * 0.18) * mb;

      const legBob = Math.abs(lSin) * (0.095 + (isSprinting ? 0.03 : 0)) * mb;
      const idleBreath = Math.sin(time * 2.1) * (1 - mb);
      const idleWeightShift = Math.sin(time * 0.78) * 0.018 * (1 - mb);
      const idleArmSway = Math.sin(time * 1.45) * 0.055 * (1 - mb);

      if (this.playerRig.leftThigh) this.playerRig.leftThigh.rotation.x = THREE.MathUtils.lerp(this.playerRig.leftThigh.rotation.x, lThighTarget, 0.26);
      else if (this.playerRig.leftLeg) this.playerRig.leftLeg.rotation.x = THREE.MathUtils.lerp(this.playerRig.leftLeg.rotation.x, lThighTarget, 0.26);

      if (this.playerRig.rightThigh) this.playerRig.rightThigh.rotation.x = THREE.MathUtils.lerp(this.playerRig.rightThigh.rotation.x, rThighTarget, 0.26);
      else if (this.playerRig.rightLeg) this.playerRig.rightLeg.rotation.x = THREE.MathUtils.lerp(this.playerRig.rightLeg.rotation.x, rThighTarget, 0.26);

      if (this.playerRig.leftKnee) {
        this.playerRig.leftKnee.rotation.x = THREE.MathUtils.lerp(this.playerRig.leftKnee.rotation.x, targetLKnee, 0.26);
      }
      if (this.playerRig.rightKnee) {
        this.playerRig.rightKnee.rotation.x = THREE.MathUtils.lerp(this.playerRig.rightKnee.rotation.x, targetRKnee, 0.26);
      }
      if (this.playerRig.leftAnkle) this.playerRig.leftAnkle.rotation.x = THREE.MathUtils.lerp(this.playerRig.leftAnkle.rotation.x, targetLAnkle, 0.26);
      if (this.playerRig.rightAnkle) this.playerRig.rightAnkle.rotation.x = THREE.MathUtils.lerp(this.playerRig.rightAnkle.rotation.x, targetRAnkle, 0.26);

      // Subtle dynamic hem swing so boots peek cleanly from beneath closed robe during big steps
      if (this.playerRig.robeMesh) {
        this.playerRig.robeMesh.rotation.x = THREE.MathUtils.lerp(
          this.playerRig.robeMesh.rotation.x,
          (-0.04 + Math.abs(lSin) * 0.045) * mb,
          0.2
        );
        this.playerRig.robeMesh.rotation.z = THREE.MathUtils.lerp(
          this.playerRig.robeMesh.rotation.z,
          Math.cos(wc) * 0.025 * mb,
          0.2
        );
        this.playerRig.robeMesh.scale.z = THREE.MathUtils.lerp(
          this.playerRig.robeMesh.scale.z,
          1.0 + mb * (isSprinting ? 0.12 : 0.07),
          0.18
        );
      }

      // Forward Sprint Lean & Weight-Shift Torso Bob
      const targetBodyLean = eng.p1.onGround && !eng.p1.ducking
        ? mb * (isSprinting ? 0.17 : 0.075) - decelBoost * 0.035
        : 0;
      this.playerRig.bodyLean = THREE.MathUtils.lerp(this.playerRig.bodyLean ?? 0, targetBodyLean, 0.15);

      this.playerRig.bodyGroup.position.y = THREE.MathUtils.lerp(
        this.playerRig.bodyGroup.position.y,
        legBob + idleBreath * 0.026,
        0.2
      );
      this.playerRig.bodyGroup.rotation.z = THREE.MathUtils.lerp(
        this.playerRig.bodyGroup.rotation.z,
        Math.cos(wc) * 0.028 * mb + idleWeightShift,
        0.18
      );

      // Natural idle head scanning & counter-tilt so eyes stay level during sprint lean
      const targetHeadYaw = isCasting ? 0 : Math.sin(time * 0.62) * 0.11 * (1 - mb) + Math.cos(wc) * 0.04 * mb;
      const targetHeadPitch = -(this.playerRig.bodyLean ?? 0) * 0.55 + Math.sin(time * 1.1) * 0.025 * (1 - mb);
      this.playerRig.headGroup.rotation.y = THREE.MathUtils.lerp(this.playerRig.headGroup.rotation.y, targetHeadYaw, 0.12);
      this.playerRig.headGroup.rotation.x = THREE.MathUtils.lerp(this.playerRig.headGroup.rotation.x, targetHeadPitch, 0.14);

      // Flowing Royal Mantle with Braking & Movement Inertia
      const targetMantleAngle = 0.07 + Math.sin(time * 2.2) * 0.035 + mb * (isSprinting ? 0.44 : 0.30) + decelBoost * 0.22;
      if (this.playerRig.mantleGroup) {
        this.playerRig.mantleGroup.rotation.x = THREE.MathUtils.lerp(this.playerRig.mantleGroup.rotation.x, targetMantleAngle, 0.11);
      } else if (this.playerRig.capeMesh) {
        this.playerRig.capeMesh.rotation.x = THREE.MathUtils.lerp(this.playerRig.capeMesh.rotation.x, targetMantleAngle, 0.11);
      }

      // Sword vs Staff stance visibility & dynamic arm kinematics
      const isSwordStance = eng.weaponStance === 'sword';
      if (this.playerRig.staffGroup) this.playerRig.staffGroup.visible = !isSwordStance;
      if (this.playerRig.swordGroup) {
        this.playerRig.swordGroup.visible = isSwordStance;
        const fuller = this.playerRig.swordGroup.userData.runeFuller as THREE.Mesh | undefined;
        if (fuller) {
          const fm = fuller.material as THREE.MeshStandardMaterial;
          const swordGear = getSwordGearBonus(eng.save);
          const cardGear = getCardGearBonus(eng.save);
          const bladeCol = eng.save.equippedSword ? swordGear.runeColor : cardGear.color;
          fm.color.set(bladeCol);
          fm.emissive.set(bladeCol);
          fm.emissiveIntensity = (eng.p1.riposteWindowT || 0) > 0 ? 3.2 : 1.55;
        }
      }

      const torchLit = Boolean(eng.playerTorchLit && this.playerTorchLit);
      const meleeT = eng.p1.meleeT || 0;
      const meleeMax = Math.max(1, eng.p1.meleeMaxT || 18);
      const meleeProg = meleeT > 0 ? THREE.MathUtils.clamp(1 - meleeT / meleeMax, 0, 1) : 0;
      const meleeArc = meleeT > 0 ? Math.sin(meleeProg * Math.PI) : 0;
      const meleeKind = eng.p1.meleeKind || 'strike';

      if (meleeT > 0) {
        if (meleeKind === 'bash') {
          if (this.playerRig.leftShoulder) {
            this.playerRig.leftShoulder.rotation.x = THREE.MathUtils.lerp(this.playerRig.leftShoulder.rotation.x, -0.95 * meleeArc, 0.5);
          }
          if (this.playerRig.leftElbow) {
            this.playerRig.leftElbow.rotation.x = THREE.MathUtils.lerp(this.playerRig.leftElbow.rotation.x, -0.55, 0.5);
          }
        } else {
          let shX = -1.15 * meleeArc;
          let shZ = 0.25 + meleeArc * 0.45;
          let torsoTwist = meleeArc * 0.26;
          if (meleeKind === 'combo2') {
            torsoTwist = -meleeArc * 0.34;
            shZ = 0.15 - meleeArc * 0.45;
          } else if (meleeKind === 'combo3' || meleeKind === 'power') {
            shX = -1.45 * meleeArc;
            torsoTwist = meleeArc * 0.38;
          } else if (meleeKind === 'riposte') {
            shX = -1.28 * meleeArc;
            shZ = 0.08;
            torsoTwist = 0.42 * meleeArc;
          }
          this.playerRig.bodyGroup.rotation.y = THREE.MathUtils.lerp(this.playerRig.bodyGroup.rotation.y, torsoTwist, 0.48);
          if (this.playerRig.rightShoulder) {
            this.playerRig.rightShoulder.rotation.x = THREE.MathUtils.lerp(this.playerRig.rightShoulder.rotation.x, shX, 0.55);
            this.playerRig.rightShoulder.rotation.z = THREE.MathUtils.lerp(this.playerRig.rightShoulder.rotation.z, shZ, 0.45);
          } else {
            this.playerRig.rightArm.rotation.x = THREE.MathUtils.lerp(this.playerRig.rightArm.rotation.x, shX, 0.55);
          }
          if (this.playerRig.rightElbow) {
            this.playerRig.rightElbow.rotation.x = THREE.MathUtils.lerp(this.playerRig.rightElbow.rotation.x, -0.25 - (1 - meleeArc) * 0.35, 0.5);
          }
        }
      } else if (!isCasting) {
        const lArmWave = Math.sin(wc + Math.PI); // +1 = swinging forward, -1 = swinging backward
        const rArmWave = Math.sin(wc);

        const torchLiftSh = torchLit ? -0.34 : 0;
        const torchLiftEl = torchLit ? -0.46 : 0;
        const lShoulderTarget = (-lArmWave * (0.48 + (isSprinting ? 0.14 : 0)) * (torchLit ? 0.52 : 1.0)) * mb + idleArmSway * (torchLit ? 0.45 : 1.0) - 0.05 + torchLiftSh;
        const lElbowWalk = -(0.12 + ((lArmWave + 1) * 0.5) * (0.76 + (isSprinting ? 0.16 : 0)));
        const lElbowIdle = -(0.28 + Math.sin(time * 1.45) * 0.16);
        const lElbowTarget = torchLit ? Math.min(-0.62, lElbowWalk * mb + lElbowIdle * (1 - mb) + torchLiftEl) : (lElbowWalk * mb + lElbowIdle * (1 - mb));
        const lWristTarget = Math.sin(wc + Math.PI - 0.4) * 0.18 * mb + Math.sin(time * 1.45 + 0.5) * 0.06 * (1 - mb);

        if (this.playerRig.leftShoulder) {
          this.playerRig.leftShoulder.rotation.x = THREE.MathUtils.lerp(this.playerRig.leftShoulder.rotation.x, lShoulderTarget, 0.22);
          this.playerRig.leftShoulder.rotation.z = THREE.MathUtils.lerp(this.playerRig.leftShoulder.rotation.z, -(0.18 + mb * 0.05 + (torchLit ? 0.08 : 0)), 0.16);
        } else {
          this.playerRig.leftArm.rotation.x = THREE.MathUtils.lerp(this.playerRig.leftArm.rotation.x, lShoulderTarget, 0.22);
        }
        if (this.playerRig.leftElbow) {
          this.playerRig.leftElbow.rotation.x = THREE.MathUtils.lerp(this.playerRig.leftElbow.rotation.x, lElbowTarget, 0.22);
        }
        if (this.playerRig.leftWrist) {
          this.playerRig.leftWrist.rotation.x = THREE.MathUtils.lerp(this.playerRig.leftWrist.rotation.x, lWristTarget, 0.22);
        }

        const rShoulderTarget = -rArmWave * (0.32 + (isSprinting ? 0.10 : 0)) * mb - idleArmSway * 0.65 - (isSwordStance ? 0.22 : 0.08);
        const rElbowWalk = -(0.18 + ((rArmWave + 1) * 0.5) * (0.62 + (isSprinting ? 0.14 : 0)));
        const rElbowIdle = -(0.34 + Math.sin(time * 1.45 + 1.1) * 0.13);
        const rElbowTarget = (rElbowWalk * mb + rElbowIdle * (1 - mb)) - (isSwordStance ? 0.18 : 0);
        const rWristTarget = Math.sin(wc + 0.4) * 0.12 * mb + Math.sin(time * 1.45 + 1.5) * 0.04 * (1 - mb);

        if (this.playerRig.rightShoulder) {
          this.playerRig.rightShoulder.rotation.x = THREE.MathUtils.lerp(this.playerRig.rightShoulder.rotation.x, rShoulderTarget, 0.22);
          this.playerRig.rightShoulder.rotation.z = THREE.MathUtils.lerp(this.playerRig.rightShoulder.rotation.z, 0.19 + mb * 0.04, 0.16);
        } else {
          this.playerRig.rightArm.rotation.x = THREE.MathUtils.lerp(this.playerRig.rightArm.rotation.x, rShoulderTarget, 0.22);
        }
        if (this.playerRig.rightElbow) {
          this.playerRig.rightElbow.rotation.x = THREE.MathUtils.lerp(this.playerRig.rightElbow.rotation.x, rElbowTarget, 0.22);
        }
        if (this.playerRig.rightWrist) {
          this.playerRig.rightWrist.rotation.x = THREE.MathUtils.lerp(this.playerRig.rightWrist.rotation.x, rWristTarget, 0.22);
        }
      }

      // Dynamic Procedural Cloth Waves on Royal Mantle (with smooth speed/braking decay)
      if (this.playerRig.capeMesh?.geometry) {
        const capePos = this.playerRig.capeMesh.geometry.attributes.position;
        const origZ = (this.playerRig.capeMesh.geometry as any).origZ;
        const origX = (this.playerRig.capeMesh.geometry as any).origX;
        if (capePos) {
          const windFreq = 4.6 + mb * (isSprinting ? 4.8 : 2.6);
          const windAmpZ = 0.07 + mb * (isSprinting ? 0.30 : 0.16) + decelBoost * 0.12;
          const windAmpX = 0.025 + mb * (isSprinting ? 0.10 : 0.05);
          const speedLift = 0.03 + mb * (isSprinting ? 0.40 : 0.22) + decelBoost * 0.14;

          for (let i = 0; i < capePos.count; i++) {
            const y = capePos.getY(i);
            const trail = Math.min(1.0, Math.abs(y) / 2.8);
            const baseZ = origZ ? origZ[i] : 0;
            const baseX = origX ? origX[i] : capePos.getX(i);

            // Multidirectional harmonic waves: main billow, secondary ripple, and lateral hem flutter
            const waveZ = (Math.sin(time * windFreq + y * 2.2) * 0.75 + Math.sin(time * (windFreq * 1.5) + baseX * 3.0 + y) * 0.25) * windAmpZ * trail;
            const waveX = Math.cos(time * (windFreq * 1.1) + y * 1.8 + baseX * 1.4) * windAmpX * trail;
            const lift = speedLift * Math.pow(trail, 1.35);

            capePos.setZ(i, baseZ - waveZ - lift);
            capePos.setX(i, baseX + waveX);
          }
          capePos.needsUpdate = true;
        }
      }

      // Ground Projected Magic Floor Circle (Stays on Arena Floor during jumps!)
      if (this.playerRig.magicCircle) {
        this.playerRig.magicCircle.position.y = -p3dY + 0.04;
        this.playerRig.magicCircle.rotation.z = time * (isCasting ? 3.5 : 0.8);
        const targetOpacity = isCasting ? 0.52 : (mb > 0.15 ? 0.24 : 0.14);
        const circleMat = this.playerRig.magicCircle.material as THREE.MeshBasicMaterial;
        circleMat.opacity = THREE.MathUtils.lerp(circleMat.opacity, targetOpacity, 0.2);
      }

      // Harmonious Full-Body Squash & Stretch with Deep Knee Flexion / Mid-Air Extension
      if (eng.p1.ducking) {
        this.playerRig.bodyGroup.position.y = -0.42;
        this.playerRig.bodyGroup.scale.set(1.15, 0.78, 1.15);
        this.playerRig.bodyGroup.rotation.x = 0.18;
        if (this.playerRig.leftKnee) this.playerRig.leftKnee.rotation.x = 0.92;
        if (this.playerRig.rightKnee) this.playerRig.rightKnee.rotation.x = 0.92;
      } else if (!eng.p1.onGround) {
        const isGliding = Boolean((eng.p1 as any).isGliding);
        this.playerRig.bodyGroup.scale.set(0.96, 1.08, 0.96);
        this.playerRig.bodyGroup.rotation.x = isGliding ? 0.22 : (this.playerRig.bodyLean ?? 0);
        const thighAngleL = isGliding ? -0.58 : -0.45;
        const thighAngleR = isGliding ? -0.42 : 0.18;
        if (this.playerRig.leftThigh) this.playerRig.leftThigh.rotation.x = thighAngleL;
        else if (this.playerRig.leftLeg) this.playerRig.leftLeg.rotation.x = thighAngleL;
        if (this.playerRig.rightThigh) this.playerRig.rightThigh.rotation.x = thighAngleR;
        else if (this.playerRig.rightLeg) this.playerRig.rightLeg.rotation.x = thighAngleR;
        if (this.playerRig.leftKnee) this.playerRig.leftKnee.rotation.x = isGliding ? 0.18 : 0.85;
        if (this.playerRig.rightKnee) this.playerRig.rightKnee.rotation.x = isGliding ? 0.14 : 0.15;

        // Cape / Mantle horizontal billow in updraft when gliding
        if (isGliding) {
          if (this.playerRig.mantleGroup) {
            this.playerRig.mantleGroup.rotation.x = THREE.MathUtils.lerp(this.playerRig.mantleGroup.rotation.x, 0.65, 0.25);
          } else if (this.playerRig.capeMesh) {
            this.playerRig.capeMesh.rotation.x = THREE.MathUtils.lerp(this.playerRig.capeMesh.rotation.x, 0.65, 0.25);
          }
        }
      } else {
        const breathe = Math.sin(time * 3.0) * 0.015;
        this.playerRig.bodyGroup.scale.set(1 + breathe * 0.6, 1 + breathe, 1 + breathe * 0.6);
        this.playerRig.bodyGroup.rotation.x = THREE.MathUtils.lerp(
          this.playerRig.bodyGroup.rotation.x,
          this.playerRig.bodyLean ?? 0,
          0.18
        );
      }

      // Hurt wobble
      if (eng.p1.hurtT > 0) {
        this.playerRig.root.rotation.z = (Math.random() - 0.5) * 0.28;
      } else {
        this.playerRig.root.rotation.z = 0;
      }

      // Staff Gem & Light color synced with active spell
      const sp = SPELLS[eng.save.activeSpell] || SPELLS.fire;
      const spColor = new THREE.Color(
        eng.save.activeSpell === 'lightning' ? eng.save.lightningColor || '#eab308' : sp.c2
      );
      if (this.playerRig.staffLight) this.playerRig.staffLight.color.copy(spColor);
      (this.playerRig.staffGem.material as THREE.MeshStandardMaterial).color.copy(spColor);
      (this.playerRig.staffGem.material as THREE.MeshStandardMaterial).emissive.copy(spColor);

      // Rotate staff rings and gem (Marvel Sorcerer Supreme Astrolabe effect)
      if (this.playerRig.staffRings && this.playerRig.staffRings.length >= 2) {
        this.playerRig.staffRings[0].rotation.y = time * 2.8;
        this.playerRig.staffRings[1].rotation.x = time * 2.2;
        if (this.playerRig.staffRings[2]) {
          this.playerRig.staffRings[2].rotation.z = time * 1.8;
        }
      }
      if (this.playerRig.staffGem) {
        this.playerRig.staffGem.rotation.y = time * 1.6;
        this.playerRig.staffGem.rotation.x = Math.sin(time * 2.5) * 0.25;
        this.playerRig.staffGem.position.y = 1.85 + Math.sin(time * 4) * 0.05;
      }

      // Sync Off-Hand Burning Torch Flame & Resident PointLight (1st & 3rd Person)
      if (this.playerRig.leftTorchGroup) {
        this.playerRig.leftTorchGroup.visible = true;
        if (this.playerRig.leftTorchFlame) {
          this.playerRig.leftTorchFlame.visible = torchLit;
          if (torchLit) {
            const flX = 0.72 + Math.sin(time * 15.2) * 0.16;
            const flY = 1.82 + Math.sin(time * 12.1) * 0.35;
            this.playerRig.leftTorchFlame.scale.set(flX, flY, flX);
            this.playerRig.leftTorchFlame.rotation.y = time * 3.1;
          }
        }
        if (this.playerRig.leftTorchOuterFlame) {
          this.playerRig.leftTorchOuterFlame.visible = torchLit;
          if (torchLit) {
            this.playerRig.leftTorchOuterFlame.scale.set(
              0.95 + Math.cos(time * 13.7) * 0.14,
              1.0 + Math.sin(time * 17.5) * 0.22,
              0.95 + Math.sin(time * 13.7) * 0.14
            );
          }
        }
        if (this.playerRig.leftTorchGlow) {
          this.playerRig.leftTorchGlow.visible = torchLit;
          if (torchLit) {
            const gs = 1.65 + Math.sin(time * 11.4) * 0.22;
            this.playerRig.leftTorchGlow.scale.set(gs, gs, 1);
          }
        }
        if (this.playerRig.leftTorchCoals) {
          (this.playerRig.leftTorchCoals.material as THREE.MeshStandardMaterial).emissiveIntensity = torchLit ? 3.2 : 0.25;
        }
      }

      if (this.handTorchLight) {
        const jitterX = torchLit ? Math.sin(time * 11.3) * 0.06 : 0;
        const jitterY = torchLit ? Math.cos(time * 14.7) * 0.05 : 0;
        if (this.cameraMode === 'first_person') {
          const camFwd = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
          const camLeft = new THREE.Vector3(-1, 0, 0).applyQuaternion(this.camera.quaternion);
          this.handTorchLight.position
            .copy(this.camera.position)
            .addScaledVector(camFwd, 1.1)
            .addScaledVector(camLeft, 0.55);
          this.handTorchLight.position.y -= 0.15 - jitterY;
          this.handTorchLight.position.x += jitterX;
        } else {
          const yaw = this.playerRig.root.rotation.y;
          const sinY = Math.sin(yaw);
          const cosY = Math.cos(yaw);
          this.handTorchLight.position.set(
            p3dX + cosY * 0.95 + sinY * 1.15 + jitterX,
            p3dY + 3.1 + jitterY,
            p3dZ - sinY * 0.95 + cosY * 1.15
          );
        }
        this.handTorchLight.castShadow =
          torchLit && this.qualityConfig.shadowMapEnabled && this.qualityConfig.tier !== 'low';
        this.handTorchLight.intensity = torchLit
          ? 3.8 + Math.sin(time * 13.2) * 0.42 + Math.cos(time * 24.1) * 0.18
          : 0;
      }

      // Floating Arcane Grimoire bobbing & breathing
      if (this.playerRig.grimoire) {
        this.playerRig.grimoire.position.y = 1.45 + Math.sin(time * 3.5) * 0.08;
        this.playerRig.grimoire.rotation.z = 0.28 + Math.sin(time * 2.8) * 0.06;
        if (isCasting) {
          this.playerRig.grimoire.position.z = THREE.MathUtils.lerp(this.playerRig.grimoire.position.z, 0.45, 0.3);
          this.playerRig.grimoire.rotation.y = THREE.MathUtils.lerp(this.playerRig.grimoire.rotation.y, 0.6, 0.3);
        } else {
          this.playerRig.grimoire.position.z = THREE.MathUtils.lerp(this.playerRig.grimoire.position.z, 0.15, 0.15);
          this.playerRig.grimoire.rotation.y = THREE.MathUtils.lerp(this.playerRig.grimoire.rotation.y, 0, 0.15);
        }
      }

      // 3-Phase Spellcasting Easing (Windup 0..0.3 -> Strike 0.3..0.6 -> Recovery 0.6..1.0) & Subdued Resting Glow
      let targetStaffTilt = 0;
      if (isCasting) {
        const castDur = this.playerRig.castDuration || 22;
        const rawT = Math.max(eng.p1.castingT || 0, eng.p1.attackT || 0);
        const p = THREE.MathUtils.clamp(1 - rawT / castDur, 0, 1);

        let rShX = -0.3;
        let rElX = -0.25;
        let lShX = -0.35;
        let lElX = -0.4;
        let wristTilt = -0.15;
        let torsoTwist = 0;

        if (p < 0.3) {
          const u = p / 0.3;
          const k = u * u;
          rShX = THREE.MathUtils.lerp(-0.08, 0.24, k);
          rElX = THREE.MathUtils.lerp(-0.42, -0.96, k);
          lShX = THREE.MathUtils.lerp(-0.05, -0.26, k);
          lElX = THREE.MathUtils.lerp(-0.38, -0.82, k);
          wristTilt = THREE.MathUtils.lerp(0, 0.08, k);
          targetStaffTilt = THREE.MathUtils.lerp(0, 0.08, k);
          torsoTwist = THREE.MathUtils.lerp(0, -0.22, k);
        } else if (p < 0.6) {
          const u = (p - 0.3) / 0.3;
          const s = u * u * (3 - 2 * u);
          rShX = THREE.MathUtils.lerp(0.24, -0.82, s);
          rElX = THREE.MathUtils.lerp(-0.96, -0.18, s);
          lShX = THREE.MathUtils.lerp(-0.26, -0.62, s);
          lElX = THREE.MathUtils.lerp(-0.82, -0.28, s);
          wristTilt = THREE.MathUtils.lerp(0.08, -0.22, s);
          targetStaffTilt = THREE.MathUtils.lerp(0.08, 0.26, s);
          torsoTwist = THREE.MathUtils.lerp(-0.22, 0.20, s);
        } else {
          const u = (p - 0.6) / 0.4;
          const r = 1 - Math.pow(1 - u, 2);
          rShX = THREE.MathUtils.lerp(-0.82, -0.08, r);
          rElX = THREE.MathUtils.lerp(-0.18, -0.42, r);
          lShX = THREE.MathUtils.lerp(-0.62, -0.05, r);
          lElX = THREE.MathUtils.lerp(-0.28, -0.38, r);
          wristTilt = THREE.MathUtils.lerp(-0.22, 0, r);
          targetStaffTilt = THREE.MathUtils.lerp(0.26, 0, r);
          torsoTwist = THREE.MathUtils.lerp(0.20, 0, r);
        }

        this.playerRig.bodyGroup.rotation.y = THREE.MathUtils.lerp(this.playerRig.bodyGroup.rotation.y, torsoTwist, 0.35);

        if (this.playerRig.rightShoulder) {
          this.playerRig.rightShoulder.rotation.x = THREE.MathUtils.lerp(this.playerRig.rightShoulder.rotation.x, rShX, 0.45);
          this.playerRig.rightShoulder.rotation.z = THREE.MathUtils.lerp(this.playerRig.rightShoulder.rotation.z, 0.22, 0.35);
        } else {
          this.playerRig.rightArm.rotation.x = THREE.MathUtils.lerp(this.playerRig.rightArm.rotation.x, rShX, 0.45);
        }
        if (this.playerRig.rightElbow) {
          this.playerRig.rightElbow.rotation.x = THREE.MathUtils.lerp(this.playerRig.rightElbow.rotation.x, rElX, 0.45);
        }
        if (this.playerRig.rightWrist) {
          this.playerRig.rightWrist.rotation.x = THREE.MathUtils.lerp(this.playerRig.rightWrist.rotation.x, wristTilt, 0.4);
        }

        if (this.playerRig.leftShoulder) {
          this.playerRig.leftShoulder.rotation.x = THREE.MathUtils.lerp(this.playerRig.leftShoulder.rotation.x, lShX, 0.45);
          this.playerRig.leftShoulder.rotation.z = THREE.MathUtils.lerp(this.playerRig.leftShoulder.rotation.z, -0.20, 0.35);
        } else {
          this.playerRig.leftArm.rotation.x = THREE.MathUtils.lerp(this.playerRig.leftArm.rotation.x, lShX, 0.45);
        }
        if (this.playerRig.leftElbow) {
          this.playerRig.leftElbow.rotation.x = THREE.MathUtils.lerp(this.playerRig.leftElbow.rotation.x, lElX, 0.45);
        }
        if (this.playerRig.leftWrist) {
          this.playerRig.leftWrist.rotation.x = THREE.MathUtils.lerp(this.playerRig.leftWrist.rotation.x, -0.14, 0.35);
        }

        if (this.playerRig.staffLight) this.playerRig.staffLight.intensity = THREE.MathUtils.lerp(this.playerRig.staffLight.intensity, 3.8, 0.35);
        (this.playerRig.staffGem.material as THREE.MeshStandardMaterial).emissiveIntensity = THREE.MathUtils.lerp(
          (this.playerRig.staffGem.material as THREE.MeshStandardMaterial).emissiveIntensity,
          2.6,
          0.35
        );
        if (this.playerRig.staffGlow) {
          (this.playerRig.staffGlow.material as THREE.SpriteMaterial).color.copy(spColor);
          this.playerRig.staffGlow.scale.set(4.8, 4.8, 1);
          (this.playerRig.staffGlow.material as THREE.SpriteMaterial).opacity = 0.78;
        }
      } else {
        targetStaffTilt = 0;
        this.playerRig.bodyGroup.rotation.y = THREE.MathUtils.lerp(this.playerRig.bodyGroup.rotation.y, 0, 0.2);
        if (this.playerRig.staffLight) this.playerRig.staffLight.intensity = THREE.MathUtils.lerp(this.playerRig.staffLight.intensity, 1.35, 0.2);
        (this.playerRig.staffGem.material as THREE.MeshStandardMaterial).emissiveIntensity = THREE.MathUtils.lerp(
          (this.playerRig.staffGem.material as THREE.MeshStandardMaterial).emissiveIntensity,
          0.65,
          0.2
        );
        if (this.playerRig.staffGlow) {
          (this.playerRig.staffGlow.material as THREE.SpriteMaterial).color.copy(spColor);
          const pPulse = 2.4 + Math.sin(time * 4.5) * 0.22;
          this.playerRig.staffGlow.scale.set(pPulse, pPulse, 1);
          (this.playerRig.staffGlow.material as THREE.SpriteMaterial).opacity = 0.30;
        }
      }
      this.playerStaffTilt = THREE.MathUtils.lerp(this.playerStaffTilt, targetStaffTilt, isCasting ? 0.42 : 0.24);

      // Doctor Strange Tao / Eldritch Casting Mandala on Staff Tip (moderate opacity)
      if (this.playerRig.castingMandala) {
        if (isCasting) {
          const targetScale = 0.95 + Math.sin(time * 14) * 0.06;
          this.playerRig.castingMandala.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.35);
          this.playerRig.castingMandala.children.forEach((child, i) => {
            const m = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
            if (m) m.opacity = THREE.MathUtils.lerp(m.opacity, 0.65, 0.35);
            child.rotation.z += (i === 0 ? 0.08 : -0.12);
          });
        } else {
          this.playerRig.castingMandala.scale.lerp(new THREE.Vector3(0.001, 0.001, 0.001), 0.25);
          this.playerRig.castingMandala.children.forEach((child) => {
            const m = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
            if (m) m.opacity = THREE.MathUtils.lerp(m.opacity, 0, 0.3);
          });
        }
      }

      // Ground Contact Shadow (Soft grounded occlusion disk, shrinks when leaping)
      if (this.playerRig.contactShadow) {
        this.playerRig.contactShadow.position.y = -p3dY + 0.02;
        const jumpElevation = Math.max(0, p3dY);
        const shadowScale = Math.max(0.3, 1.0 - jumpElevation * 0.06);
        this.playerRig.contactShadow.scale.set(shadowScale, shadowScale, 1);
        const shadowMat = this.playerRig.contactShadow.material as THREE.MeshBasicMaterial;
        shadowMat.opacity = Math.max(0.15, 0.8 - jumpElevation * 0.05);
      }

      // Stagger reaction on hurt (Leans backward on -Z while preserving smooth walk lean when unhurt)
      if (eng.p1.hurtT > 0) {
        if (eng.p1.hurtT === 14) {
          this.spawnShockwave(this.playerRig.root.position, 0xef4444, 4.5);
        }
        this.playerRig.bodyGroup.rotation.x = THREE.MathUtils.lerp(this.playerRig.bodyGroup.rotation.x, -0.32, 0.4);
        this.playerRig.root.rotation.z = (Math.random() - 0.5) * 0.28;
      } else {
        this.playerRig.root.rotation.z = 0;
      }

      // Lock both off-hand torch and wizard staff straight upright (+Y toward ceiling)
      // when standing, walking, sprinting, or jumping; gentle forward tilt only when casting.
      const pYaw = this.playerRig.root.rotation.y;
      const pFwdSin = Math.sin(pYaw);
      const pFwdCos = Math.cos(pYaw);
      if (this.playerRig.leftTorchGroup) {
        alignChildUpright(this.playerRig.leftTorchGroup, pFwdSin, pFwdCos, 0);
      }
      if (this.playerRig.staffGroup && !isSwordStance) {
        alignChildUpright(this.playerRig.staffGroup, pFwdSin, pFwdCos, this.playerStaffTilt);
      }
      if (this.playerRig.swordGroup && isSwordStance) {
        const swordFwd = meleeT > 0 ? 0.78 + meleeArc * 0.65 : 0.35;
        this.playerRig.swordGroup.rotation.set(swordFwd, 0, meleeKind === 'combo2' ? -0.35 : 0);
      }

      // 3D Spherical Forcefield Shield & Perfect Parry Wave
      const shieldMat = this.playerRig.shieldMesh.material as THREE.MeshPhysicalMaterial;
      const wireMat = this.playerRig.shieldWire.material as THREE.MeshBasicMaterial;
      const waveMat = this.playerRig.parryWave.material as THREE.MeshBasicMaterial;

      if (eng.p1.blocking) {
        const isParried = (eng.p1.parrySuccess || 0) > 0;
        const guardRatio = Math.max(0.25, (eng.p1.guardHp ?? 100) / Math.max(1, eng.p1.maxGuardHp || 100));
        const col = isParried ? 0xfbbf24 : 0x22c55e;
        const wireCol = isParried ? 0xfde047 : 0x4ade80;
        shieldMat.color.set(col);
        shieldMat.emissive.set(isParried ? 0xd97706 : 0x16a34a);
        wireMat.color.set(wireCol);
        shieldMat.opacity = THREE.MathUtils.lerp(shieldMat.opacity, 0.28 + guardRatio * 0.22, 0.25);
        wireMat.opacity = THREE.MathUtils.lerp(wireMat.opacity, 0.28 + guardRatio * 0.26, 0.25);
        this.playerRig.shieldMesh.rotation.y += 0.08;
      } else {
        shieldMat.opacity = THREE.MathUtils.lerp(shieldMat.opacity, 0, 0.3);
        wireMat.opacity = THREE.MathUtils.lerp(wireMat.opacity, 0, 0.3);
      }

      if (eng.p1.counterWindow && eng.p1.counterWindow > 0) {
        // Golden Counter-Attack Aura
        waveMat.color.set(0xfbbf24);
        waveMat.opacity = THREE.MathUtils.lerp(waveMat.opacity, 0.85, 0.4);
        const waveScale = 1.3 + Math.sin(time * 20) * 0.2;
        this.playerRig.parryWave.scale.set(waveScale, waveScale, waveScale);
      } else if (eng.p1.parrySuccess && eng.p1.parrySuccess > 0) {
        if (eng.p1.parrySuccess === 29) {
          this.spawnShockwave(this.playerRig.root.position, 0xfbbf24, 7.5);
        }
        waveMat.color.set(0xfbbf24);
        waveMat.opacity = THREE.MathUtils.lerp(waveMat.opacity, 0.95, 0.4);
        const waveScale = 1.0 + (30 - eng.p1.parrySuccess) * 0.18;
        this.playerRig.parryWave.scale.set(waveScale, waveScale, waveScale);
      } else {
        waveMat.opacity = 0;
        this.playerRig.parryWave.scale.set(1, 1, 1);
      }
    }

    // ----------------------------------------------------
    // 4. Update Enemy Dark Archmage Wizard (3D Movement & Tactical AI)
    // ----------------------------------------------------
    if (eng.p2 && !eng.p2.waitingInAmbush) {
      if ((eng.p2 as any).x3d === undefined) {
        (eng.p2 as any).x3d = 26;
        (eng.p2 as any).z3d = 0;
      }

      const enemyScale = eng.p2.isBoss ? ((eng.p2.phaseNum || 1) >= 3 ? 1.6 : 1.45) : 1.0;

      if (eng.p2.hp <= 0) {
        // Dramatic Defeat: Magic Wave Explosion + Knee-Buckle & Collapse onto Arena Stones (15-20s persistence)
        const e3dX = (eng.p2 as any).x3d ?? 26;
        const eGround = getStageFloorHeight(e3dX, (eng.p2 as any).z3d ?? 0, this.currentStage);
        const e3dY = Math.max(eGround, (eng.p2.y || 0) * 0.08);
        const e3dZ = (eng.p2 as any).z3d ?? 0;

        if (!this.enemyCollapseTriggered) {
          this.enemyCollapseTriggered = true;
          this.enemyCollapseProgress = 0;
          this.enemyCorpseTimer = 17.5;
          this.enemyCollapseDir = Math.random() < 0.5 ? 1 : -1;

          Sound.mageExplode();
          this.spawnShockwave(new THREE.Vector3(e3dX, eGround + 0.35, e3dZ), eng.p2.isBoss ? 0xdc2626 : 0xa855f7, eng.p2.isBoss ? 14.5 : 11.0);
          this.spawnShockwave(new THREE.Vector3(e3dX, eGround + 1.5, e3dZ), 0xfbbf24, eng.p2.isBoss ? 9.8 : 7.2);
          this.spawnMageDeathBurst(new THREE.Vector3(e3dX, eGround + 2.2, e3dZ), !!eng.p2.isBoss);
          if (this.enemyRig.staffLight) this.enemyRig.staffLight.intensity = 9.5;
          eng.spawnParticles(eng.p2.x + 40, 360, 34, {
            color: eng.p2.isBoss ? '#ef4444' : '#c084fc',
            color2: '#fbbf24',
            spdMin: 4,
            spdMax: 11,
            size: 6,
            up: 3
          });
        }

        this.enemyRig.root.scale.set(enemyScale, enemyScale, enemyScale);
        this.enemyCollapseProgress = Math.min(1, this.enemyCollapseProgress + dt * 1.1);
        const cp = this.enemyCollapseProgress;

        if (cp < 0.35) {
          // Phase 1: Recoil from magic blast & knees buckle
          const k1 = cp / 0.35;
          const s1 = k1 * k1 * (3 - 2 * k1);
          this.enemyRig.root.position.set(e3dX, THREE.MathUtils.lerp(e3dY, eGround, s1), e3dZ);
          this.enemyRig.root.rotation.x = THREE.MathUtils.lerp(0, -0.18, s1);
          this.enemyRig.root.rotation.z = THREE.MathUtils.lerp(0, this.enemyCollapseDir * 0.08, s1);
          this.enemyRig.bodyGroup.position.y = THREE.MathUtils.lerp(0, -0.78, s1);
          this.enemyRig.bodyGroup.rotation.x = THREE.MathUtils.lerp(0, -0.35, s1);
          if (this.enemyRig.leftThigh) this.enemyRig.leftThigh.rotation.x = THREE.MathUtils.lerp(0, -0.68, s1);
          if (this.enemyRig.rightThigh) this.enemyRig.rightThigh.rotation.x = THREE.MathUtils.lerp(0, -0.54, s1);
          if (this.enemyRig.leftKnee) this.enemyRig.leftKnee.rotation.x = THREE.MathUtils.lerp(0, 1.24, s1);
          if (this.enemyRig.rightKnee) this.enemyRig.rightKnee.rotation.x = THREE.MathUtils.lerp(0, 1.10, s1);
          if (this.enemyRig.rightShoulder) {
            this.enemyRig.rightShoulder.rotation.x = THREE.MathUtils.lerp(0, -1.05, s1);
            this.enemyRig.rightShoulder.rotation.z = THREE.MathUtils.lerp(0.2, 0.72, s1);
          }
          if (this.enemyRig.leftShoulder) {
            this.enemyRig.leftShoulder.rotation.x = THREE.MathUtils.lerp(0, -0.75, s1);
            this.enemyRig.leftShoulder.rotation.z = THREE.MathUtils.lerp(-0.2, -0.68, s1);
          }
          if (this.enemyRig.jawHinge) this.enemyRig.jawHinge.rotation.x = THREE.MathUtils.lerp(0, 0.42, s1);
        } else {
          // Phase 2: Heavy topple & sprawl onto the arena stone floor (including stepped altar height)
          const k2 = (cp - 0.35) / 0.65;
          const s2 = k2 * k2;
          const floorY = eGround + 0.34 * enemyScale;
          this.enemyCorpseTimer = Math.max(0, this.enemyCorpseTimer - dt);
          const sinkT = this.enemyCorpseTimer < 2.0 ? 1 - this.enemyCorpseTimer / 2.0 : 0;

          this.enemyRig.root.position.set(e3dX, THREE.MathUtils.lerp(eGround, floorY, s2) - sinkT * 2.8, e3dZ);
          this.enemyRig.root.rotation.x = THREE.MathUtils.lerp(-0.18, -Math.PI * 0.48, s2);
          this.enemyRig.root.rotation.z = THREE.MathUtils.lerp(this.enemyCollapseDir * 0.08, this.enemyCollapseDir * 0.22, s2);
          this.enemyRig.bodyGroup.position.y = THREE.MathUtils.lerp(-0.78, -0.32, s2);
          this.enemyRig.bodyGroup.rotation.x = THREE.MathUtils.lerp(-0.35, 0.05, s2);
          this.enemyRig.headGroup.rotation.z = THREE.MathUtils.lerp(0, this.enemyCollapseDir * 0.36, s2);
          this.enemyRig.headGroup.rotation.x = THREE.MathUtils.lerp(0, 0.18, s2);

          if (this.enemyRig.leftThigh) this.enemyRig.leftThigh.rotation.x = THREE.MathUtils.lerp(-0.68, -0.14, s2);
          if (this.enemyRig.rightThigh) this.enemyRig.rightThigh.rotation.x = THREE.MathUtils.lerp(-0.54, 0.08, s2);
          if (this.enemyRig.leftKnee) this.enemyRig.leftKnee.rotation.x = THREE.MathUtils.lerp(1.24, 0.34, s2);
          if (this.enemyRig.rightKnee) this.enemyRig.rightKnee.rotation.x = THREE.MathUtils.lerp(1.10, 0.18, s2);

          if (this.enemyRig.rightShoulder) {
            this.enemyRig.rightShoulder.rotation.x = THREE.MathUtils.lerp(-1.05, -0.25, s2);
            this.enemyRig.rightShoulder.rotation.z = THREE.MathUtils.lerp(0.72, 0.54, s2);
          }
          if (this.enemyRig.leftShoulder) {
            this.enemyRig.leftShoulder.rotation.x = THREE.MathUtils.lerp(-0.75, -0.15, s2);
            this.enemyRig.leftShoulder.rotation.z = THREE.MathUtils.lerp(-0.68, -0.62, s2);
          }
          if (this.enemyRig.mantleGroup) {
            this.enemyRig.mantleGroup.rotation.x = THREE.MathUtils.lerp(this.enemyRig.mantleGroup.rotation.x, 0.05, 0.18);
          }
        }

        // Fade out arcane lights, shield, floor circle, and orbitals after defeat
        if (this.enemyRig.staffLight) {
          this.enemyRig.staffLight.intensity = THREE.MathUtils.lerp(this.enemyRig.staffLight.intensity, 0, 0.09);
        }
        if (this.enemyRig.staffGem) {
          (this.enemyRig.staffGem.material as THREE.MeshStandardMaterial).emissiveIntensity = THREE.MathUtils.lerp(
            (this.enemyRig.staffGem.material as THREE.MeshStandardMaterial).emissiveIntensity,
            0,
            0.09
          );
        }
        if (this.enemyRig.staffGlow) {
          (this.enemyRig.staffGlow.material as THREE.SpriteMaterial).opacity = THREE.MathUtils.lerp(
            (this.enemyRig.staffGlow.material as THREE.SpriteMaterial).opacity,
            0,
            0.12
          );
        }
        if (this.enemyRig.magicCircle) {
          (this.enemyRig.magicCircle.material as THREE.MeshBasicMaterial).opacity = THREE.MathUtils.lerp(
            (this.enemyRig.magicCircle.material as THREE.MeshBasicMaterial).opacity,
            0,
            0.12
          );
        }
        if (this.enemyRig.castingMandala) {
          this.enemyRig.castingMandala.scale.lerp(new THREE.Vector3(0.001, 0.001, 0.001), 0.25);
        }
        if (this.enemyRig.shieldMesh) {
          (this.enemyRig.shieldMesh.material as THREE.MeshPhysicalMaterial).opacity = 0;
        }
        if (this.enemyRig.contactShadow) {
          this.enemyRig.contactShadow.visible = false;
        }
        if (this.enemyRig.orbitals) {
          for (const orb of this.enemyRig.orbitals) orb.visible = false;
        }
        this.enemyRig.root.visible = !this.isMenuVista && this.enemyCorpseTimer > 0;
      } else {
        if (this.enemyCollapseTriggered) {
          this.enemyCollapseTriggered = false;
          this.enemyCollapseProgress = 0;
          this.enemyCorpseTimer = 0;
        }
        this.enemyRig.root.rotation.x = 0;
        this.enemyRig.headGroup.rotation.x = 0;
        this.enemyRig.headGroup.rotation.z = 0;
        if (this.enemyRig.contactShadow) this.enemyRig.contactShadow.visible = true;
        if (this.enemyRig.orbitals) {
          for (const orb of this.enemyRig.orbitals) orb.visible = true;
        }

      const pPos = this.playerRig.root.position;
      const inThreatStance = (eng.p2.threatT || 0) > 0;
      const e3dX = eng.p2.x3d ?? 26;
      const e3dY = eng.p2.y * 0.08;
      const e3dZ = eng.p2.z3d ?? 0;
      this.enemyRig.root.position.set(e3dX, e3dY, e3dZ);
      this.enemyRig.root.visible = !this.isMenuVista;

      if (this.enemyWasHidden && !this.isMenuVista) {
        this.enemyWasHidden = false;
        this.spawnShockwave(
          new THREE.Vector3(e3dX, getStageFloorHeight(e3dX, e3dZ, this.currentStage) + 0.25, e3dZ),
          eng.p2.isBoss ? 0xdc2626 : 0xa855f7,
          7.2
        );
      }

      // Facing player (lerpAngle prevents 360-degree reverse spin)
      const targetYaw = Math.atan2(pPos.x - e3dX, pPos.z - e3dZ);
      this.enemyRig.root.rotation.y = lerpAngle(this.enemyRig.root.rotation.y, targetYaw, 0.22);

      // Boss scale & rage phase aura
      if (eng.p2.isBoss) {
        const bossScale = (eng.p2.phaseNum || 1) >= 3 ? 1.6 : 1.45;
        this.enemyRig.root.scale.set(bossScale, bossScale, bossScale);
      } else {
        this.enemyRig.root.scale.set(1, 1, 1);
      }

      // Enemy Walking (smooth moveBlend), Dual-Phase Flex/Extend Legs & Arms, Forward Lean, and Mantle Inertia
      const isEnemyMoving = !inThreatStance && Boolean(eng.p2.isMoving3d) && eng.running && !eng.paused;
      const isEnemyCasting = (eng.p2.castingT || 0) > 0 || (eng.p2.attackT || 0) > 0 || inThreatStance;

      const prevEmb = this.enemyRig.moveBlend ?? 0;
      this.enemyRig.moveBlend = THREE.MathUtils.lerp(
        prevEmb,
        isEnemyMoving ? 1.0 : 0.0,
        isEnemyMoving ? 0.16 : 0.09
      );
      const emb = this.enemyRig.moveBlend;
      const eDecel = Math.max(0, prevEmb - emb) * 6.5;
      if (emb > 0.01) {
        this.enemyRig.walkCycle = (this.enemyRig.walkCycle || 0) + 0.135 * (0.30 + emb * 0.70);
      }
      const ewc = this.enemyRig.walkCycle || 0;
      const eLSin = Math.sin(ewc);
      const eRSin = Math.sin(ewc + Math.PI);
      const eLKneeFlex = Math.max(0, -Math.sin(ewc + 0.15));
      const eRKneeFlex = Math.max(0, -Math.sin(ewc + Math.PI + 0.15));
      const eIdleBreath = Math.sin(time * 2.2 + 1.2) * (1 - emb);

      if (this.enemyRig.leftThigh) this.enemyRig.leftThigh.rotation.x = THREE.MathUtils.lerp(this.enemyRig.leftThigh.rotation.x, -eLSin * 0.54 * emb, 0.25);
      else if (this.enemyRig.leftLeg) this.enemyRig.leftLeg.rotation.x = THREE.MathUtils.lerp(this.enemyRig.leftLeg.rotation.x, -eLSin * 0.54 * emb, 0.25);

      if (this.enemyRig.rightThigh) this.enemyRig.rightThigh.rotation.x = THREE.MathUtils.lerp(this.enemyRig.rightThigh.rotation.x, -eRSin * 0.54 * emb, 0.25);
      else if (this.enemyRig.rightLeg) this.enemyRig.rightLeg.rotation.x = THREE.MathUtils.lerp(this.enemyRig.rightLeg.rotation.x, -eRSin * 0.54 * emb, 0.25);

      if (this.enemyRig.leftKnee) {
        this.enemyRig.leftKnee.rotation.x = THREE.MathUtils.lerp(this.enemyRig.leftKnee.rotation.x, (0.03 + Math.pow(eLKneeFlex, 1.1) * 0.94) * emb + (1 - emb) * 0.02, 0.25);
      }
      if (this.enemyRig.rightKnee) {
        this.enemyRig.rightKnee.rotation.x = THREE.MathUtils.lerp(this.enemyRig.rightKnee.rotation.x, (0.03 + Math.pow(eRKneeFlex, 1.1) * 0.94) * emb + (1 - emb) * 0.02, 0.25);
      }
      if (this.enemyRig.leftAnkle) this.enemyRig.leftAnkle.rotation.x = THREE.MathUtils.lerp(this.enemyRig.leftAnkle.rotation.x, (-eLSin * 0.24 + eLKneeFlex * 0.16) * emb, 0.25);
      if (this.enemyRig.rightAnkle) this.enemyRig.rightAnkle.rotation.x = THREE.MathUtils.lerp(this.enemyRig.rightAnkle.rotation.x, (-eRSin * 0.24 + eRKneeFlex * 0.16) * emb, 0.25);

      this.enemyRig.bodyGroup.position.y = THREE.MathUtils.lerp(
        this.enemyRig.bodyGroup.position.y,
        Math.abs(eLSin) * 0.085 * emb + eIdleBreath * 0.025,
        0.2
      );
      this.enemyRig.bodyGroup.rotation.x = THREE.MathUtils.lerp(
        this.enemyRig.bodyGroup.rotation.x,
        emb * 0.08,
        0.15
      );
      this.enemyRig.headGroup.rotation.y = THREE.MathUtils.lerp(
        this.enemyRig.headGroup.rotation.y,
        isEnemyCasting ? 0 : Math.sin(time * 0.75 + 1.4) * 0.10 * (1 - emb),
        0.12
      );

      const eMantleTarget = 0.07 + Math.sin(time * 2.5 + 1) * 0.03 + emb * 0.34 + eDecel * 0.18;
      if (this.enemyRig.mantleGroup) {
        this.enemyRig.mantleGroup.rotation.x = THREE.MathUtils.lerp(this.enemyRig.mantleGroup.rotation.x, eMantleTarget, 0.12);
      } else if (this.enemyRig.capeMesh) {
        this.enemyRig.capeMesh.rotation.x = THREE.MathUtils.lerp(this.enemyRig.capeMesh.rotation.x, eMantleTarget, 0.12);
      }

      const eLArmWave = Math.sin(ewc + Math.PI);
      const eLElbowTarget = -(0.14 + ((eLArmWave + 1) * 0.5) * 0.72) * emb - (0.30 + Math.sin(time * 1.5 + 0.8) * 0.14) * (1 - emb);
      if (this.enemyRig.leftShoulder) {
        this.enemyRig.leftShoulder.rotation.x = THREE.MathUtils.lerp(this.enemyRig.leftShoulder.rotation.x, -eLArmWave * 0.46 * emb + eIdleBreath * 0.04 - 0.05, 0.22);
        this.enemyRig.leftShoulder.rotation.z = THREE.MathUtils.lerp(this.enemyRig.leftShoulder.rotation.z, -(0.18 + emb * 0.04), 0.18);
      } else {
        this.enemyRig.leftArm.rotation.x = THREE.MathUtils.lerp(this.enemyRig.leftArm.rotation.x, -eLArmWave * 0.46 * emb, 0.22);
      }
      if (this.enemyRig.leftElbow) {
        this.enemyRig.leftElbow.rotation.x = THREE.MathUtils.lerp(this.enemyRig.leftElbow.rotation.x, eLElbowTarget, 0.22);
      }

      // Dynamic Cloth Waves on Enemy Royal Mantle
      if (this.enemyRig.capeMesh?.geometry) {
        const eCapePos = this.enemyRig.capeMesh.geometry.attributes.position;
        const eOrigZ = (this.enemyRig.capeMesh.geometry as any).origZ;
        const eOrigX = (this.enemyRig.capeMesh.geometry as any).origX;
        if (eCapePos) {
          const windFreq = 4.4 + emb * 2.5;
          const windAmpZ = 0.08 + emb * 0.20 + eDecel * 0.10;
          const windAmpX = 0.028 + emb * 0.065;
          const speedLift = 0.04 + emb * 0.24 + eDecel * 0.10;

          for (let i = 0; i < eCapePos.count; i++) {
            const y = eCapePos.getY(i);
            const trail = Math.min(1.0, Math.abs(y) / 2.8);
            const baseZ = eOrigZ ? eOrigZ[i] : 0;
            const baseX = eOrigX ? eOrigX[i] : eCapePos.getX(i);

            const waveZ = (Math.sin(time * windFreq + y * 2.2 + 1.0) * 0.75 + Math.sin(time * (windFreq * 1.4) + baseX * 2.6) * 0.25) * windAmpZ * trail;
            const waveX = Math.cos(time * (windFreq * 1.1) + y * 1.8) * windAmpX * trail;
            const lift = speedLift * Math.pow(trail, 1.35);

            eCapePos.setZ(i, baseZ - waveZ - lift);
            eCapePos.setX(i, baseX + waveX);
          }
          eCapePos.needsUpdate = true;
        }
      }

      // Enemy Staff Casting & Extension Recoil (Flex on pull-back, extend straight on thrust)
      if (isEnemyCasting) {
        this.enemyRig.staffGroup.rotation.x = THREE.MathUtils.lerp(this.enemyRig.staffGroup.rotation.x, -0.34, 0.35);
        if (this.enemyRig.rightShoulder) {
          this.enemyRig.rightShoulder.rotation.x = THREE.MathUtils.lerp(this.enemyRig.rightShoulder.rotation.x, -0.92, 0.35);
          this.enemyRig.rightShoulder.rotation.z = THREE.MathUtils.lerp(this.enemyRig.rightShoulder.rotation.z, 0.22, 0.25);
        } else {
          this.enemyRig.rightArm.rotation.x = THREE.MathUtils.lerp(this.enemyRig.rightArm.rotation.x, -0.92, 0.35);
        }
        if (this.enemyRig.rightElbow) {
          this.enemyRig.rightElbow.rotation.x = THREE.MathUtils.lerp(this.enemyRig.rightElbow.rotation.x, -0.14, 0.35);
        }

        if (this.enemyRig.staffLight) this.enemyRig.staffLight.intensity = THREE.MathUtils.lerp(this.enemyRig.staffLight.intensity, 3.4, 0.3);
        (this.enemyRig.staffGem.material as THREE.MeshStandardMaterial).emissiveIntensity = 2.2;
        if (this.enemyRig.staffGlow) {
          this.enemyRig.staffGlow.scale.set(4.5, 4.5, 1);
          (this.enemyRig.staffGlow.material as THREE.SpriteMaterial).opacity = 0.72;
        }
      } else {
        const eRArmWave = Math.sin(ewc);
        const eRElbowTarget = -(0.18 + ((eRArmWave + 1) * 0.5) * 0.58) * emb - (0.35 + Math.sin(time * 1.5 + 1.8) * 0.12) * (1 - emb);
        this.enemyRig.staffGroup.rotation.x = THREE.MathUtils.lerp(this.enemyRig.staffGroup.rotation.x, 0, 0.2);
        if (this.enemyRig.rightShoulder) {
          this.enemyRig.rightShoulder.rotation.x = THREE.MathUtils.lerp(this.enemyRig.rightShoulder.rotation.x, -eRArmWave * 0.28 * emb - 0.08, 0.22);
          this.enemyRig.rightShoulder.rotation.z = THREE.MathUtils.lerp(this.enemyRig.rightShoulder.rotation.z, 0.19 + emb * 0.03, 0.18);
        } else {
          this.enemyRig.rightArm.rotation.x = THREE.MathUtils.lerp(this.enemyRig.rightArm.rotation.x, -eRArmWave * 0.28 * emb, 0.22);
        }
        if (this.enemyRig.rightElbow) {
          this.enemyRig.rightElbow.rotation.x = THREE.MathUtils.lerp(this.enemyRig.rightElbow.rotation.x, eRElbowTarget, 0.22);
        }

        if (this.enemyRig.staffLight) this.enemyRig.staffLight.intensity = THREE.MathUtils.lerp(this.enemyRig.staffLight.intensity, 1.3, 0.2);
        (this.enemyRig.staffGem.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.7;
        if (this.enemyRig.staffGlow) {
          const ePulse = 2.4 + Math.sin(time * 4.5 + 1) * 0.22;
          this.enemyRig.staffGlow.scale.set(ePulse, ePulse, 1);
          (this.enemyRig.staffGlow.material as THREE.SpriteMaterial).opacity = 0.30;
        }
      }

      // Enemy Doctor Strange Tao Casting Mandala
      if (this.enemyRig.castingMandala) {
        if (isEnemyCasting) {
          const targetScale = (eng.p2.isBoss ? 1.2 : 0.95) + Math.sin(time * 14) * 0.06;
          this.enemyRig.castingMandala.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.35);
          this.enemyRig.castingMandala.children.forEach((child, i) => {
            const m = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
            if (m) m.opacity = THREE.MathUtils.lerp(m.opacity, 0.65, 0.35);
            child.rotation.z += (i === 0 ? 0.08 : -0.12);
          });
        } else {
          this.enemyRig.castingMandala.scale.lerp(new THREE.Vector3(0.001, 0.001, 0.001), 0.25);
          this.enemyRig.castingMandala.children.forEach((child) => {
            const m = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
            if (m) m.opacity = THREE.MathUtils.lerp(m.opacity, 0, 0.3);
          });
        }
      }

      // Enemy Ground Contact Shadow (Soft grounded occlusion disk)
      if (this.enemyRig.contactShadow) {
        this.enemyRig.contactShadow.position.y = -e3dY + 0.02;
        const jumpElevation = Math.max(0, e3dY);
        const shadowScale = Math.max(0.3, (eng.p2.isBoss ? 1.4 : 1.0) - jumpElevation * 0.06);
        this.enemyRig.contactShadow.scale.set(shadowScale, shadowScale, 1);
        const shadowMat = this.enemyRig.contactShadow.material as THREE.MeshBasicMaterial;
        shadowMat.opacity = Math.max(0.15, 0.8 - jumpElevation * 0.05);
      }

      // Enemy Hurt, Stagger & Dodge Lean Reaction
      if ((eng.p2.staggerT || 0) > 0) {
        this.enemyRig.bodyGroup.rotation.x = THREE.MathUtils.lerp(this.enemyRig.bodyGroup.rotation.x, -0.34, 0.3);
        this.enemyRig.bodyGroup.rotation.z = THREE.MathUtils.lerp(this.enemyRig.bodyGroup.rotation.z, Math.sin(time * 14) * 0.14, 0.25);
        this.enemyRig.root.rotation.z = THREE.MathUtils.lerp(this.enemyRig.root.rotation.z, 0, 0.2);
      } else if (eng.p2.hurtT > 0) {
        if (eng.p2.hurtT === 14) {
          this.spawnShockwave(this.enemyRig.root.position, 0xf43f5e, 5.2);
        }
        this.enemyRig.bodyGroup.rotation.x = THREE.MathUtils.lerp(this.enemyRig.bodyGroup.rotation.x, -0.32, 0.4);
        this.enemyRig.root.rotation.z = (Math.random() - 0.5) * 0.28;
      } else if ((eng.p2.dodgeT || 0) > 0) {
        const dodgeLean = (eng.p2.lastDodgeDir || 1) * 0.26;
        this.enemyRig.bodyGroup.rotation.z = THREE.MathUtils.lerp(this.enemyRig.bodyGroup.rotation.z, dodgeLean, 0.35);
        this.enemyRig.root.rotation.z = THREE.MathUtils.lerp(this.enemyRig.root.rotation.z, dodgeLean * 0.45, 0.35);
      } else {
        this.enemyRig.bodyGroup.rotation.z = THREE.MathUtils.lerp(this.enemyRig.bodyGroup.rotation.z, 0, 0.2);
        this.enemyRig.root.rotation.z = THREE.MathUtils.lerp(this.enemyRig.root.rotation.z, 0, 0.25);
      }

      // Enemy Floor Magic Circle (Grounded to floor)
      if (this.enemyRig.magicCircle) {
        this.enemyRig.magicCircle.position.y = -e3dY + 0.04;
        this.enemyRig.magicCircle.rotation.z = -time * (isEnemyCasting ? 3.5 : 0.8);
        const targetOpacity = isEnemyCasting ? 0.52 : (isEnemyMoving ? 0.24 : 0.14);
        const circleMat = this.enemyRig.magicCircle.material as THREE.MeshBasicMaterial;
        circleMat.opacity = THREE.MathUtils.lerp(circleMat.opacity, targetOpacity, 0.2);
      }

      // Enemy Orbitals (Soul wisps, Magma embers, Ice shards, Celestial orbs)
      if (this.enemyRig.orbitals && this.enemyRig.orbitals.length > 0) {
        const orbSpeed = time * 2.2;
        const orbRadius = 1.6 + (eng.p2.isBoss ? 0.5 : 0);
        this.enemyRig.orbitals.forEach((orb, idx) => {
          const ang = orbSpeed + (idx * Math.PI * 2) / this.enemyRig.orbitals!.length;
          orb.position.set(Math.cos(ang) * orbRadius, 2.5 + Math.sin(ang * 2) * 0.35, Math.sin(ang) * orbRadius);
          orb.rotation.x += 0.05;
          orb.rotation.y += 0.08;
        });
      }

      // Astrological Gyroscope Halo for Storm Archmage
      if (this.enemyRig.haloGroup) {
        this.enemyRig.haloGroup.rotation.z = time * 1.5;
      }

      // Storm Archmage Monocle Holographic Reticle Rotation
      if (this.enemyRig.monocleGroup && this.enemyRig.monocleGroup.children[1]) {
        this.enemyRig.monocleGroup.children[1].rotation.z = time * 2.5;
      }

      // Lich King Soul Flames Flickering & Breathing
      if (this.enemyRig.soulFlames && this.enemyRig.soulFlames.length > 0) {
        this.enemyRig.soulFlames.forEach((flame, idx) => {
          const flicker = 1.0 + Math.sin(time * 12 + idx * 2.4) * 0.18;
          flame.scale.set(0.8 * flicker, 1.4 * flicker, 0.7 * flicker);
          const mat = flame.material as THREE.MeshPhysicalMaterial;
          if (mat && mat.emissiveIntensity !== undefined) {
            mat.emissiveIntensity = 2.0 + Math.sin(time * 10 + idx) * 0.8;
          }
        });
      }

      // Demonic Magma Vent & Fangs Incandescent Heat Pulse
      if (this.enemyRig.magmaVent) {
        const ventMat = this.enemyRig.magmaVent.material as THREE.MeshPhysicalMaterial;
        if (ventMat && ventMat.emissiveIntensity !== undefined) {
          ventMat.emissiveIntensity = 2.2 + Math.sin(time * 8) * 0.9;
        }
      }

      // Dark Assassin Optical Visor Tracking Scan
      if (this.enemyRig.visorCore) {
        this.enemyRig.visorCore.position.x = Math.sin(time * 4) * 0.16;
      }

      // Enemy Articulated Mouth, Jaw Hinge & Facial Expressions
      const isEnemyHurt = (eng.p2?.hurtT || 0) > 0;
      if (this.enemyRig.jawHinge) {
        if (isEnemyCasting) {
          // Menacing incantation / demonic roar: lower jaw drops open!
          this.enemyRig.jawHinge.rotation.x = THREE.MathUtils.lerp(this.enemyRig.jawHinge.rotation.x, 0.32, 0.3);
        } else if (isEnemyHurt) {
          // Hurt grimace
          this.enemyRig.jawHinge.rotation.x = THREE.MathUtils.lerp(this.enemyRig.jawHinge.rotation.x, 0.18, 0.35);
        } else {
          // Resting closed jaw
          this.enemyRig.jawHinge.rotation.x = THREE.MathUtils.lerp(this.enemyRig.jawHinge.rotation.x, 0, 0.18);
        }
      }
      if (this.enemyRig.mouthGroup) {
        if (isEnemyCasting) {
          this.enemyRig.mouthGroup.rotation.x = THREE.MathUtils.lerp(this.enemyRig.mouthGroup.rotation.x, 0.10, 0.25);
        } else {
          this.enemyRig.mouthGroup.rotation.x = THREE.MathUtils.lerp(this.enemyRig.mouthGroup.rotation.x, 0, 0.15);
        }
      }

      // Enemy Eyelid Blinking (Storm Archmage & humanoids)
      if (this.enemyRig.eyelids && this.enemyRig.eyelids.length > 0) {
        this.enemyRig.blinkTimer--;
        if (this.enemyRig.blinkTimer <= 0) {
          this.enemyRig.blinkTimer = Math.random() * 180 + 120;
          (this.enemyRig as any).blinkT = 1.0;
        }
        if ((this.enemyRig as any).blinkT !== undefined && (this.enemyRig as any).blinkT > 0) {
          (this.enemyRig as any).blinkT -= 0.12;
          const eb = Math.max(0, (this.enemyRig as any).blinkT);
          const eBlink = Math.sin(eb * Math.PI);
          this.enemyRig.eyelids.forEach((el) => {
            el.rotation.x = -Math.PI * 0.48 * (1 - eBlink);
          });
        }
      }

      // Enemy Eyebrow Expressions
      if (this.enemyRig.eyebrowGroups && this.enemyRig.eyebrowGroups.length >= 2) {
        [-1, 1].forEach((side, idx) => {
          const bg = this.enemyRig.eyebrowGroups![idx];
          if (!bg) return;
          if (isEnemyCasting) {
            bg.position.y = THREE.MathUtils.lerp(bg.position.y, -0.038, 0.25);
            bg.rotation.z = THREE.MathUtils.lerp(bg.rotation.z, side * -0.42, 0.25);
          } else if (isEnemyHurt) {
            bg.position.y = THREE.MathUtils.lerp(bg.position.y, 0.04, 0.3);
            bg.rotation.z = THREE.MathUtils.lerp(bg.rotation.z, side * 0.22, 0.3);
          } else {
            bg.position.y = THREE.MathUtils.lerp(bg.position.y, 0, 0.15);
            bg.rotation.z = THREE.MathUtils.lerp(bg.rotation.z, -side * 0.20, 0.15);
          }
        });
      }

      // Enemy Iris Focus Glow (Subdued Medieval)
      if (this.enemyRig.irisMeshes && this.enemyRig.irisMeshes.length > 0) {
        const targetEmissive = isEnemyCasting ? 1.15 : 0.35;
        this.enemyRig.irisMeshes.forEach((iris) => {
          const mat = iris.material as THREE.MeshPhysicalMaterial;
          if (mat && mat.emissiveIntensity !== undefined) {
            mat.emissiveIntensity = THREE.MathUtils.lerp(mat.emissiveIntensity, targetEmissive, 0.2);
          }
        });
      }

      // Enemy Shield, Healing Channel & Repulse Telegraph Aura
      const eShieldMat = this.enemyRig.shieldMesh.material as THREE.MeshPhysicalMaterial;
      const eWireMat = this.enemyRig.shieldWire.material as THREE.MeshBasicMaterial;
      if (eShieldMat.userData.origColor === undefined) {
        eShieldMat.userData.origColor = eShieldMat.color.getHex();
      }
      if (eWireMat.userData.origColor === undefined) {
        eWireMat.userData.origColor = eWireMat.color.getHex();
      }
      const isEnemyHealing = (eng.p2.healChannelT || 0) > 0 || eng.p2.aiTacticState === 'healing';
      const isEnemyRepulsePrep = (eng.p2.repulseTelegraphT || 0) > 0;
      const isEnemyPrecast = (eng.p2.precastTelegraphT || 0) > 0;

      if (isEnemyRepulsePrep) {
        eShieldMat.color.setHex(0xf59e0b);
        eWireMat.color.setHex(0xfbbf24);
        eShieldMat.opacity = THREE.MathUtils.lerp(eShieldMat.opacity, 0.45, 0.35);
        eWireMat.opacity = THREE.MathUtils.lerp(eWireMat.opacity, 0.85 + Math.sin(time * 24) * 0.15, 0.4);
        this.enemyRig.shieldWire.rotation.y += 0.12;
      } else if (isEnemyHealing) {
        eShieldMat.color.setHex(0x22c55e);
        eWireMat.color.setHex(0x4ade80);
        eShieldMat.opacity = THREE.MathUtils.lerp(eShieldMat.opacity, 0.32 + Math.sin(time * 8) * 0.08, 0.28);
        eWireMat.opacity = THREE.MathUtils.lerp(eWireMat.opacity, 0.72 + Math.sin(time * 10) * 0.18, 0.28);
        this.enemyRig.shieldWire.rotation.y -= 0.04;
      } else if (eng.p2.blocking) {
        eShieldMat.color.setHex(eShieldMat.userData.origColor);
        eWireMat.color.setHex(eWireMat.userData.origColor);
        eShieldMat.opacity = THREE.MathUtils.lerp(eShieldMat.opacity, 0.52, 0.28);
        eWireMat.opacity = THREE.MathUtils.lerp(eWireMat.opacity, 0.72 + Math.sin(time * 12) * 0.15, 0.28);
        this.enemyRig.shieldWire.rotation.y += 0.03;
      } else if (isEnemyPrecast) {
        eShieldMat.color.setHex(0x38bdf8);
        eWireMat.color.setHex(0x7dd3fc);
        eShieldMat.opacity = THREE.MathUtils.lerp(eShieldMat.opacity, 0.18, 0.3);
        eWireMat.opacity = THREE.MathUtils.lerp(eWireMat.opacity, 0.52 + Math.sin(time * 18) * 0.18, 0.3);
        this.enemyRig.shieldWire.rotation.y += 0.08;
      } else {
        eShieldMat.opacity = THREE.MathUtils.lerp(eShieldMat.opacity, 0, 0.3);
        eWireMat.opacity = THREE.MathUtils.lerp(eWireMat.opacity, 0, 0.3);
      }
      }
    } else if (this.enemyRig) {
      this.enemyRig.root.visible = false;
      this.enemyStaffLight.intensity = 0;
      this.enemyWasHidden = true;
    }

    // ----------------------------------------------------
    // 4B. Update Articulated Bone Skeleton Minions, Debris & Active Lock Target
    // ----------------------------------------------------
    this.syncSkeletonMinions(eng, time);
    this.updateDebris(dt);

    if (eng.p2 && !eng.p2.waitingInAmbush && eng.p2.hp > 0) {
      this.currentLockTargetPos = this.enemyRig.root.position.clone();
    } else if (eng.enemyMinions && eng.enemyMinions.length > 0) {
      const activeSk = eng.enemyMinions.find(m => m.aiState === 'active') || eng.enemyMinions[0];
      this.currentLockTargetPos = new THREE.Vector3(activeSk.x3d, 0, activeSk.z3d);
    } else {
      this.currentLockTargetPos = null;
    }

    // Keep persistent staff lights synced to 3D staff positions (Zero light add/remove)
    if (this.playerRig?.staffGroup) {
      const pStaffWorld = new THREE.Vector3();
      this.playerRig.staffGroup.getWorldPosition(pStaffWorld);
      pStaffWorld.y += 2.0;
      this.playerStaffLight.position.copy(pStaffWorld);
    }
    if (eng.p2 && !eng.p2.waitingInAmbush && eng.p2.hp > 0 && this.enemyRig?.staffGroup) {
      const eStaffWorld = new THREE.Vector3();
      this.enemyRig.staffGroup.getWorldPosition(eStaffWorld);
      eStaffWorld.y += 2.0;
      this.enemyStaffLight.position.copy(eStaffWorld);
    } else if (!eng.p2 || eng.p2.waitingInAmbush) {
      this.enemyStaffLight.intensity = 0;
    }

    // ----------------------------------------------------
    // 5. Companion Pet Orbit & Animation (Dragon, Phoenix, Owl, Spirit)
    // ----------------------------------------------------
    let petType = '';
    let petLevel = 1;
    if (eng.save.pets) {
      for (const [k, v] of Object.entries(eng.save.pets)) {
        if ((v as number) > 0) {
          petType = k;
          petLevel = v as number;
          break;
        }
      }
    }
    if (!petType && eng.summons && eng.summons.length > 0) {
      petType = eng.summons[0].type;
    }
    // Ambient critters (frogs, ravens, butterflies) are ground fauna, NEVER flying companions!
    // Normalize companion type to high-detail mythical creatures
    if (petType) {
      const pLow = petType.toLowerCase();
      if (pLow.includes('dragon') || pLow.includes('snake')) {
        petType = 'dragon';
      } else if (pLow.includes('owl')) {
        petType = 'owl';
      } else if (pLow.includes('spirit') || pLow.includes('fox') || pLow.includes('cat')) {
        petType = 'spirit';
      } else {
        // Solar Phoenix / Firebird for phoenix, bat, or other pets
        petType = 'phoenix';
      }
    }

    if (petType && eng.p1) {
      if (!this.petRig || this.activePetType !== petType) {
        if (this.petRig) this.scene.remove(this.petRig.root);
        this.petRig = createCompanionPetRig(petType, petLevel);
        this.activePetType = petType;
        this.scene.add(this.petRig.root);
      }

      const pPos = this.playerRig.root.position;
      const petAngle = time * 2.5;
      const orbitRadius = 3.8;

      this.petRig.root.position.set(
        pPos.x + Math.cos(petAngle) * orbitRadius,
        pPos.y + 4.0 + Math.sin(time * 4) * 0.35,
        pPos.z + Math.sin(petAngle) * orbitRadius
      );
      this.petRig.root.lookAt(this.currentLockTargetPos || this.enemyRig.root.position);
      this.petRig.root.visible = true;

      if (this.petRig.wings) {
        const wingFlap = Math.sin(time * 16) * 0.45;
        this.petRig.wings.forEach((w, idx) => {
          w.rotation.x = idx === 0 ? wingFlap : -wingFlap;
        });
      }
      if (this.petRig.tail) {
        this.petRig.tail.rotation.y = Math.sin(time * 8) * 0.25;
      }
      if (this.petRig.flameLight) {
        this.petRig.flameLight.intensity = 1.6 + Math.sin(time * 18) * 0.6;
      }
      if (this.petRig.orbitals) {
        this.petRig.orbitals.forEach((orb, i) => {
          orb.rotation.y += 0.05 * (i + 1);
        });
      }
    } else if (this.petRig) {
      this.petRig.root.visible = false;
    }

    // 5.1 Dynamic Aim Reticle (In FPV completely hidden so only screen HUD crosshair is shown)
    if (this.cameraMode === 'first_person') {
      this.aimReticleGroup.visible = false;
    } else if (this.targetLock && this.currentLockTargetPos) {
      this.aimReticleGroup.visible = true;
      const tPos = this.currentLockTargetPos;
      this.aimReticleGroup.position.set(tPos.x, getStageFloorHeight(tPos.x, tPos.z, this.currentStage) + 0.16, tPos.z);
      this.aimOuterRing.rotation.z += 0.08;
      (this.aimOuterRing.material as THREE.MeshBasicMaterial).color.setHex(0xfbbf24);
      const pulse = 1.0 + Math.sin(time * 12) * 0.18;
      this.aimReticleGroup.scale.set(pulse, 1, pulse);
    } else {
      this.aimReticleGroup.visible = true;
      this.aimReticleGroup.position.y = getStageFloorHeight(this.aimReticleGroup.position.x, this.aimReticleGroup.position.z, this.currentStage) + 0.14;
      (this.aimOuterRing.material as THREE.MeshBasicMaterial).color.setHex(0x38bdf8);
      this.aimReticleGroup.scale.set(1, 1, 1);
    }

    // ----------------------------------------------------
    // 6. Synchronize 3D Projectiles & 3D Loot Chests
    // ----------------------------------------------------
    this.syncProjectiles(eng);
    this.syncLoot(eng);

    // ----------------------------------------------------
    // 7. Update Pooled 3D Floating Texts & Shockwaves
    // ----------------------------------------------------
    for (let i = 0; i < this.textSlots.length; i++) {
      const slot = this.textSlots[i];
      if (!slot.active) continue;
      slot.life--;
      slot.pos.y += slot.vy;
      slot.sprite.position.copy(slot.pos);
      const alpha = slot.life / slot.maxLife;
      slot.sprite.material.opacity = alpha;

      if (slot.life <= 0) {
        slot.active = false;
        slot.sprite.visible = false;
      }
    }

    // Update active shockwaves
    for (let i = this.activeShockwaves.length - 1; i >= 0; i--) {
      const sw = this.activeShockwaves[i];
      sw.scale += (sw.maxScale - sw.scale) * 0.22 + 0.15;
      sw.mesh.scale.set(sw.scale, sw.scale, sw.scale);
      sw.alpha -= 0.055;
      (sw.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, sw.alpha);
      if (sw.alpha <= 0 || sw.scale >= sw.maxScale) {
        sw.mesh.visible = false;
        this.shockwavePool.push(sw.mesh);
        this.activeShockwaves.splice(i, 1);
      }
    }

    // Update pooled 3D metallic spark streaks
    for (let i = 0; i < this.sparkPool.length; i++) {
      const sp = this.sparkPool[i];
      if (!sp.active) continue;
      sp.life -= dt;
      sp.vy -= 18 * dt;
      sp.mesh.position.x += sp.vx * dt;
      sp.mesh.position.y += sp.vy * dt;
      sp.mesh.position.z += sp.vz * dt;
      _sparkVelDir.set(sp.vx, sp.vy, sp.vz);
      if (_sparkVelDir.lengthSq() > 0.01) {
        _sparkVelDir.add(sp.mesh.position);
        sp.mesh.lookAt(_sparkVelDir);
      }
      const frac = Math.max(0, sp.life / sp.maxLife);
      sp.mat.opacity = frac;
      sp.mesh.scale.set(frac, frac, 0.7 + frac * 0.8);
      if (sp.life <= 0) {
        sp.active = false;
        sp.mesh.visible = false;
      }
    }

    // ----------------------------------------------------
    // 8. Cataclysm / Ultimate Sky Flare & VFX
    // ----------------------------------------------------
    if (eng.cataclysmT > 0) {
      this.ultLight.intensity = 4.5 + Math.sin(time * 14) * 1.8;
      const ultCol =
        eng.cataclysmType === 'fire'
          ? 0xf97316
          : eng.cataclysmType === 'ice'
            ? 0x38bdf8
            : eng.cataclysmType === 'lightning'
              ? 0xfbbf24
              : eng.cataclysmType === 'wind'
                ? 0x34d399
                : eng.cataclysmType === 'poison'
                  ? 0x84cc16
                  : 0xa855f7;
      this.ultLight.color.set(ultCol);
    } else {
      this.ultLight.intensity = THREE.MathUtils.lerp(this.ultLight.intensity, 0, 0.1);
    }

    // ----------------------------------------------------
    // 9. Update 360° Third-Person Orbit / FPV Camera + Spatial Audio Listener
    // ----------------------------------------------------
    this.updateCamera(eng, dt);

    // 10. WebGL Render
    this.renderer.render(this.scene, this.camera);
  }

  // ----------------------------------------------------
  // Sync 3D Projectiles with Engine (Zero Memory Allocations & Pooled Resident Lights)
  // ----------------------------------------------------
  private createPooledProjectileGroup(element: string): THREE.Group {
    const pGroup = new THREE.Group();
    pGroup.userData = { element };
    const isBolt = element === 'bolt';
    const sp = SPELLS[element] || SPELLS.fire;
    const elColor = isBolt ? new THREE.Color(0x93c5fd) : new THREE.Color(sp.c2);

    if (element === 'fire') {
      // 1. Incandescent molten white-hot core
      const core = new THREE.Mesh(projFireCoreGeo, fireCoreMat);
      pGroup.add(core);

      // 2. Boiling turbulent solar corona
      const corona = new THREE.Mesh(projFireCoronaGeo, fireCoronaMat);
      pGroup.add(corona);

      // 3. Aerodynamic outer comet flame cone (trailing along -Z)
      const tail = new THREE.Mesh(projFireTailGeo, fireTailMat);
      pGroup.add(tail);

      // 4. Inner golden flame plume (-Z)
      const innerTail = new THREE.Mesh(projFireInnerTailGeo, fireTailInnerMat);
      pGroup.add(innerTail);

      // 5. Twin spiraling flame ribbons / vortex rings
      const spiralGroup = new THREE.Group();
      const ring1 = new THREE.Mesh(projFireTorus1Geo, fireRingMat);
      ring1.rotation.x = Math.PI / 4;
      ring1.rotation.y = Math.PI / 6;
      spiralGroup.add(ring1);

      const ring2 = new THREE.Mesh(projFireTorus2Geo, fireRingMat);
      ring2.rotation.x = -Math.PI / 4;
      ring2.rotation.y = -Math.PI / 6;
      spiralGroup.add(ring2);
      pGroup.add(spiralGroup);

      // 6. Trailing embers along the wake
      const ember1 = new THREE.Mesh(projFireEmberGeo, fireEmberMat);
      ember1.position.set(0.2, 0.15, -1.8);
      pGroup.add(ember1);

      const ember2 = new THREE.Mesh(projFireEmberGeo, fireEmberMat);
      ember2.position.set(-0.25, -0.2, -2.7);
      pGroup.add(ember2);

      pGroup.userData.corona = corona;
      pGroup.userData.spiral = spiralGroup;
      pGroup.userData.ember1 = ember1;
      pGroup.userData.ember2 = ember2;
    } else if (element === 'bolt') {
      // Physical Gothic crossbow bolt aligned along +Z
      const boltGroup = new THREE.Group();
      const shaftMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.72, metalness: 0.08 });
      const tipMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.25,
        metalness: 0.88,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.25
      });
      const fletchMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.85, side: THREE.DoubleSide });

      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 1.45, 8), shaftMat);
      shaft.rotation.x = Math.PI / 2;
      boltGroup.add(shaft);

      const head = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.36, 4), tipMat);
      head.rotation.x = Math.PI / 2;
      head.position.z = 0.85;
      boltGroup.add(head);

      const v1 = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.36), fletchMat);
      v1.rotation.y = Math.PI / 2;
      v1.rotation.x = Math.PI / 2;
      v1.position.set(0, 0, -0.58);
      boltGroup.add(v1);

      const v2 = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.36), fletchMat);
      v2.rotation.x = Math.PI / 2;
      v2.position.set(0, 0, -0.58);
      boltGroup.add(v2);

      pGroup.add(boltGroup);
      pGroup.userData.boltSpin = boltGroup;
    } else if (element === 'ice') {
      const spear = new THREE.Mesh(projSpearGeo, iceSpearMat);
      spear.rotation.x = Math.PI / 2;
      spear.position.z = 1.0;
      pGroup.add(spear);
      const iceRing = new THREE.Mesh(projTorusGeo, iceRingMat);
      pGroup.add(iceRing);
    } else if (element === 'lightning') {
      const bolt = new THREE.Mesh(projOctaGeo, lightningBoltMat);
      bolt.scale.set(0.65, 0.65, 2.6);
      pGroup.add(bolt);
      const spark = new THREE.Mesh(projSparkBoxGeo, sparkMat);
      spark.rotation.x = Math.PI / 2;
      pGroup.add(spark);
    } else if (element === 'wind') {
      const vortex = new THREE.Mesh(projVortexGeo, windVortexMat);
      vortex.rotation.x = -Math.PI / 2;
      pGroup.add(vortex);
      const ring = new THREE.Mesh(projTorusGeo, windRingMat);
      pGroup.add(ring);
    } else if (element === 'poison') {
      const acidCore = new THREE.Mesh(projSphereGeo, poisonCoreMat);
      pGroup.add(acidCore);
      const bubble = new THREE.Mesh(projSmallBubbleGeo, poisonBubbleMat);
      bubble.position.set(0.4, 0.4, -0.6);
      pGroup.add(bubble);
    } else {
      const core = new THREE.Mesh(projOctaGeo, arcaneCoreMat);
      core.scale.set(0.8, 0.8, 1.8);
      pGroup.add(core);
      const ring1 = new THREE.Mesh(projTorusGeo, arcaneRingMat);
      pGroup.add(ring1);
    }

    // Additive Magical Bloom Sprite on All Projectiles (bright glowing tracer for crossbow bolts too)
    const pGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.glowTexture,
        color: element === 'fire' ? new THREE.Color(0xff6600) : (isBolt ? new THREE.Color(0x7dd3fc) : elColor),
        transparent: true,
        opacity: element === 'fire' ? 1.0 : (isBolt ? 0.82 : 0.96),
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    const glowSize = element === 'fire' ? 7.2 : (isBolt ? 3.2 : 5.2);
    pGlow.scale.set(glowSize, glowSize, 1);
    pGroup.add(pGlow);

    return pGroup;
  }

  private syncProjectiles(eng: GameEngine) {
    const activeIds = new Set<number>();

    // Update resident dynamic projectile lights (0 shader recompiles!)
    if (eng.projectiles.length > 0) {
      const p1 = eng.projectiles[0];
      const p3dX1 = p1.pos3d ? p1.pos3d.x : ((p1.x - 510) / 380) * (this.ARENA_RADIUS - 4);
      const p3dY1 = p1.pos3d ? p1.pos3d.y : (520 - p1.y) * 0.08;
      const p3dZ1 = p1.pos3d ? p1.pos3d.z : ((p1.z || 0) / 380) * (this.ARENA_RADIUS - 4);
      const sp1 = SPELLS[p1.element] || SPELLS.fire;
      const col1 = new THREE.Color(
        p1.element === 'bolt' ? '#cbd5e1' : (p1.element === 'lightning' ? p1.lightningColor || eng.save.lightningColor || '#eab308' : sp1.c2)
      );
      this.projLight1.position.set(p3dX1, p3dY1, p3dZ1);
      this.projLight1.color.copy(col1);
      this.projLight1.intensity = p1.element === 'bolt' ? 1.2 : 3.8;

      if (eng.projectiles.length > 1) {
        const p2 = eng.projectiles[1];
        const p3dX2 = p2.pos3d ? p2.pos3d.x : ((p2.x - 510) / 380) * (this.ARENA_RADIUS - 4);
        const p3dY2 = p2.pos3d ? p2.pos3d.y : (520 - p2.y) * 0.08;
        const p3dZ2 = p2.pos3d ? p2.pos3d.z : ((p2.z || 0) / 380) * (this.ARENA_RADIUS - 4);
        const sp2 = SPELLS[p2.element] || SPELLS.fire;
        const col2 = new THREE.Color(
          p2.element === 'bolt' ? '#cbd5e1' : (p2.element === 'lightning' ? p2.lightningColor || eng.save.lightningColor || '#eab308' : sp2.c2)
        );
        this.projLight2.position.set(p3dX2, p3dY2, p3dZ2);
        this.projLight2.color.copy(col2);
        this.projLight2.intensity = p2.element === 'bolt' ? 1.2 : 3.8;
      } else {
        this.projLight2.intensity = 0;
      }
    } else {
      this.projLight1.intensity = 0;
      this.projLight2.intensity = 0;
    }

    for (let i = 0; i < eng.projectiles.length; i++) {
      const p = eng.projectiles[i];
      const pId = p.id ?? (i + 1);
      activeIds.add(pId);

      let pGroup = this.activeProjectiles.get(pId);

      if (!pGroup) {
        const el = p.element || 'fire';
        const pool = this.projectilePools.get(el);
        if (pool && pool.length > 0) {
          pGroup = pool.pop()!;
          pGroup.visible = true;
        } else {
          pGroup = this.createPooledProjectileGroup(el);
        }
        this.projectileGroup.add(pGroup);
        this.activeProjectiles.set(pId, pGroup);
      }

      // Laser-straight 3D position (matching The Rogue)
      const p3dX = p.pos3d ? p.pos3d.x : ((p.x - 510) / 380) * (this.ARENA_RADIUS - 4);
      const p3dY = p.pos3d ? p.pos3d.y : (520 - p.y) * 0.08;
      const p3dZ = p.pos3d ? p.pos3d.z : ((p.z || 0) / 380) * (this.ARENA_RADIUS - 4);

      pGroup.position.set(p3dX, p3dY, p3dZ);
      pGroup.scale.setScalar(p.owner === 2 ? (p.element === 'bolt' ? 1.35 : 1.24) : 1.0);

      // Check collision with breakable crates and barrels on arena floor
      for (const prop of this.breakableProps) {
        if (prop.destroyed) continue;
        const dx = p3dX - prop.pos.x;
        const dz = p3dZ - prop.pos.z;
        const dy = Math.abs(p3dY - (prop.pos.y + 1.2));
        if (dx * dx + dz * dz < (prop.radius + 1.2) * (prop.radius + 1.2) && dy < 2.8) {
          prop.hp -= 1;
          if (prop.hp <= 0) {
            this.shatterBreakableProp(prop, eng);
          } else {
            prop.mesh.position.y = prop.pos.y + 0.35;
            setTimeout(() => {
              if (!prop.destroyed) prop.mesh.position.y = prop.pos.y;
            }, 70);
            this.spawnShockwave(prop.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xd97706, 2.8);
          }
          p.life = 0;
          break;
        }
      }

      // Align projectile orientation accurately along its 3D flight trajectory line
      const v3dX = p.vel3d ? p.vel3d.x : (p.vx / 380) * (this.ARENA_RADIUS - 4);
      const v3dY = p.vel3d ? p.vel3d.y : -p.vy * 0.08;
      const v3dZ = p.vel3d ? p.vel3d.z : ((p.vz || 0) / 380) * (this.ARENA_RADIUS - 4);
      const vSpeed = Math.hypot(v3dX, v3dY, v3dZ);

      if (vSpeed > 0.001) {
        pGroup.lookAt(p3dX + v3dX, p3dY + v3dY, p3dZ + v3dZ);
      }

      const curTime = performance.now() * 0.001;
      if (p.element === 'fire') {
        if (pGroup.userData.corona) {
          pGroup.userData.corona.rotation.x += 0.14;
          pGroup.userData.corona.rotation.y += 0.18;
          pGroup.userData.corona.rotation.z += 0.12;
        }
        if (pGroup.userData.spiral) {
          pGroup.userData.spiral.rotation.z += 0.32;
        }
        if (pGroup.userData.ember1) {
          pGroup.userData.ember1.position.x = Math.sin(curTime * 22) * 0.38;
          pGroup.userData.ember1.position.y = Math.cos(curTime * 22) * 0.38;
        }
        if (pGroup.userData.ember2) {
          pGroup.userData.ember2.position.x = Math.sin(curTime * 17 + 2) * 0.48;
          pGroup.userData.ember2.position.y = Math.cos(curTime * 17 + 2) * 0.48;
        }
      } else if (p.element === 'bolt') {
        if (pGroup.userData.boltSpin) {
          pGroup.userData.boltSpin.rotation.z += 0.25;
        }
      } else {
        if (pGroup.children[1]) {
          pGroup.children[1].rotation.x += 0.2;
          pGroup.children[1].rotation.y += 0.25;
        }
        if (pGroup.children[0] && p.element === 'lightning') {
          pGroup.children[0].rotation.z += 0.3;
        }
      }
    }

    // Clean up expired projectiles by unique ID and recycle to pool (NO disposeHierarchy!)
    for (const [id, group] of this.activeProjectiles.entries()) {
      if (!activeIds.has(id)) {
        this.projectileGroup.remove(group);
        group.visible = false;
        const el = (group.userData?.element as string) || 'fire';
        if (!this.projectilePools.has(el)) {
          this.projectilePools.set(el, []);
        }
        this.projectilePools.get(el)!.push(group);
        this.activeProjectiles.delete(id);
      }
    }
  }

  // Shatter Breakable Medieval Props (Crates, Oak Barrels & Terracotta Clay Urns)
  private shatterBreakableProp(prop: BreakableProp3D, eng: GameEngine) {
    prop.destroyed = true;
    prop.mesh.visible = false;
    prop.respawnT = 480; // 8 seconds to reconstruct

    const isUrn = prop.type === 'urn';
    const shockColor = isUrn ? 0xea580c : 0xd97706;
    this.spawnShockwave(prop.pos.clone().add(new THREE.Vector3(0, 1.1, 0)), shockColor, isUrn ? 3.8 : 4.5);
    this.spawnSparks(prop.pos.x, prop.pos.y + 1.1, prop.pos.z, isUrn ? 0xfb923c : 0xfde047, 10);
    eng.spawnParticles(
      510 + (prop.pos.x / (this.ARENA_RADIUS - 4)) * 380,
      520 - prop.pos.y / 0.08,
      20,
      { color: isUrn ? '#c2410c' : '#b45309', spdMin: 4, spdMax: 9, up: 7 }
    );

    // Physical ceramic/wood debris shards bouncing across crypt stone
    const a = this.ensureDebrisAssets();
    const shardMat = isUrn ? a.crimsonMat : a.woodMat;
    for (let k = 0; k < 6; k++) {
      const ang = (k / 6) * Math.PI * 2 + Math.random() * 0.5;
      const spd = 0.09 + Math.random() * 0.14;
      const shard = new THREE.Mesh(a.shardGeo, k === 0 && !isUrn ? a.ironMat : shardMat);
      this.addDebrisPiece(
        shard,
        prop.pos.x,
        prop.pos.y + 0.9,
        prop.pos.z,
        Math.cos(ang) * spd,
        0.10 + Math.random() * 0.14,
        Math.sin(ang) * spd,
        0.09,
        false,
        5.5,
        2.0
      );
    }

    // Gold coin + occasional potion/mana/stamina drop
    const goldAward = isUrn ? Math.floor(Math.random() * 14) + 15 : Math.floor(Math.random() * 14) + 24;
    eng.save.coins = (eng.save.coins || 0) + goldAward;
    let bonusLabel = `+${goldAward} 🪙`;

    const roll = Math.random();
    if (roll < 0.34 && eng.p1 && eng.p1.hp < eng.p1.maxHp) {
      const healAmt = 18;
      eng.p1.hp = Math.min(eng.p1.maxHp, eng.p1.hp + healAmt);
      bonusLabel = `+${healAmt} ❤️ +${goldAward} 🪙`;
    } else if (roll < 0.60) {
      eng.mana = Math.min(eng.manaMax, eng.mana + 28);
      bonusLabel = `+28 💧 +${goldAward} 🪙`;
    } else if (roll < 0.78 && eng.p1) {
      eng.p1.stamina = Math.min(eng.p1.maxStamina || 100, (eng.p1.stamina ?? 100) + 35);
      eng.p1.exhaustedT = 0;
      bonusLabel = `+35 ⚡ +${goldAward} 🪙`;
    } else if (roll < 0.90) {
      eng.save.bag.potions.heal1 = (eng.save.bag.potions.heal1 || 0) + 1;
      bonusLabel = `+1 🧪 +${goldAward} 🪙`;
    }

    const textPos = prop.pos.clone().add(new THREE.Vector3(0, 2.5, 0));
    this.spawnFloatingText(bonusLabel, textPos, '#fbbf24');

    if (isUrn) {
      Sound.potteryBreak(prop.pos.x, prop.pos.z);
    } else {
      Sound.woodBreak(prop.pos.x, prop.pos.z);
    }
    Sound.coin();
  }

  public breakPropsInMeleeCone(
    eng: GameEngine,
    px: number,
    pz: number,
    fwdX: number,
    fwdZ: number,
    reach: number,
    dmgMult: number
  ): boolean {
    let hitAny = false;
    const maxDist = reach + 2.1;
    const hitDamage = dmgMult >= 1.45 ? 2 : 1;
    for (const prop of this.breakableProps) {
      if (prop.destroyed) continue;
      const dx = prop.pos.x - px;
      const dz = prop.pos.z - pz;
      const d = Math.hypot(dx, dz);
      if (d > maxDist + prop.radius) continue;
      const dot = d > 0.01 ? (dx * fwdX + dz * fwdZ) / d : 1;
      if (dot < -0.15 && d > 2.0) continue;
      prop.hp -= hitDamage;
      hitAny = true;
      if (prop.hp <= 0) {
        this.shatterBreakableProp(prop, eng);
      } else {
        this.spawnSparks(prop.pos.x, prop.pos.y + 1.2, prop.pos.z, 0xfde047, 8);
        Sound.woodBreak(prop.pos.x, prop.pos.z);
        prop.mesh.position.y = prop.pos.y + 0.35;
        setTimeout(() => {
          if (!prop.destroyed) prop.mesh.position.y = prop.pos.y;
        }, 70);
      }
    }
    return hitAny;
  }

  // ----------------------------------------------------
  // Loot Chest Meshes (Zero Runtime Allocations)
  // ----------------------------------------------------
  private createLootChestMesh(categoryColor: number): THREE.Group {
    const chestGroup = new THREE.Group();

    // 1. Wooden/Gilded Chest Body
    const chestBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 1.2, 1.4),
      new THREE.MeshStandardMaterial({
        color: 0x92400e,
        roughness: 0.45,
        metalness: 0.25
      })
    );
    chestBody.castShadow = true;
    chestBody.receiveShadow = true;
    chestGroup.add(chestBody);

    // 2. Gilded Edge Trim
    const trimMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.25, 1.5),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        metalness: 0.85,
        roughness: 0.2
      })
    );
    trimMesh.position.y = 0.2;
    chestGroup.add(trimMesh);

    // 3. Floating Category Gem / Rune
    const gemMesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.55),
      new THREE.MeshStandardMaterial({
        color: categoryColor,
        emissive: categoryColor,
        emissiveIntensity: 1.8,
        roughness: 0.1
      })
    );
    gemMesh.position.y = 1.4;
    chestGroup.add(gemMesh);

    // 4. Vertical Light Pillar / Beacon (Sky Beacon)
    const beaconGeo = new THREE.CylinderGeometry(0.18, 0.35, 18, 12, 1, true);
    const beaconMat = new THREE.MeshBasicMaterial({
      color: categoryColor,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide
    });
    const beacon = new THREE.Mesh(beaconGeo, beaconMat);
    beacon.position.y = 9;
    chestGroup.add(beacon);

    // 5. Additive Radiant Beacon Flare Sprite (Brilliant glow, 0 dynamic light additions!)
    const chestGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.glowTexture,
        color: categoryColor,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    chestGlow.position.y = 1.4;
    chestGlow.scale.set(4.0, 4.0, 1);
    chestGroup.add(chestGlow);

    return chestGroup;
  }

  // ----------------------------------------------------
  // Sync 3D Loot Chests & Drops on the Battle Arena (Pooled, Zero Allocations)
  // ----------------------------------------------------
  private syncLoot(eng: GameEngine) {
    const activeChestIds = new Set<number>();

    for (let i = 0; i < eng.loot.length; i++) {
      const c = eng.loot[i];
      const cId = c.id ?? (i + 1);
      activeChestIds.add(cId);

      let chestGroup = this.activeLootChests.get(cId);
      const categoryColor =
        c.bagCat === 'wands'
          ? 0xf59e0b
          : c.bagCat === 'cards'
            ? 0xa855f7
            : c.bagCat === 'potions'
              ? 0xef4444
              : c.bagCat === 'herbs'
                ? 0x10b981
                : 0x38bdf8;

      if (!chestGroup) {
        if (this.lootChestPool.length > 0) {
          chestGroup = this.lootChestPool.pop()!;
          chestGroup.visible = true;
          const gem = chestGroup.children[2] as THREE.Mesh;
          if (gem && gem.material) {
            (gem.material as THREE.MeshStandardMaterial).color.set(categoryColor);
            (gem.material as THREE.MeshStandardMaterial).emissive.set(categoryColor);
          }
          const beacon = chestGroup.children[3] as THREE.Mesh;
          if (beacon && beacon.material) {
            (beacon.material as THREE.MeshBasicMaterial).color.set(categoryColor);
          }
          const flare = chestGroup.children[4] as THREE.Sprite;
          if (flare && flare.material) {
            (flare.material as THREE.SpriteMaterial).color.set(categoryColor);
          }
        } else {
          chestGroup = this.createLootChestMesh(categoryColor);
        }
        this.lootGroup.add(chestGroup);
        this.activeLootChests.set(cId, chestGroup);
      }

      // Map 2D Coordinates to 3D Arena (1:1 isotropic scale)
      const c3dX = ((c.x - 510) / 380) * (this.ARENA_RADIUS - 4);
      const c3dY = Math.max(0.6, (520 - c.y) * 0.08);
      const c3dZ = ((c.z || 0) / 380) * (this.ARENA_RADIUS - 4);

      chestGroup.position.set(c3dX, c3dY, c3dZ);

      // Rotating & Bobbing Gems
      const gem = chestGroup.children[2];
      if (gem) {
        gem.rotation.y += 0.04;
        gem.position.y = 1.4 + Math.sin(c.bobPhase || 0) * 0.2;
      }
      c.bobPhase = (c.bobPhase || 0) + 0.05;
    }

    // Clean up collected / expired chests by unique ID (Pooled, zero GC disposal!)
    for (const [id, group] of this.activeLootChests.entries()) {
      if (!activeChestIds.has(id)) {
        this.lootGroup.remove(group);
        group.visible = false;
        this.lootChestPool.push(group);
        this.activeLootChests.delete(id);
      }
    }
  }

  // ----------------------------------------------------
  // Skyrim-Style First-Person Spellcasting Hands Rig
  // ----------------------------------------------------
  // Skyrim-Style First-Person Spellcasting Hands Rig
  // Heavy Nordic Forged Combat Gauntlets with Spikes, Runes & 3-Joint Articulated Fingers
  // ----------------------------------------------------
  private initFPVHands() {
    this.fpvHandsGroup = new THREE.Group();
    this.fpvHandsGroup.visible = false;
    this.scene.add(this.camera);
    this.camera.add(this.fpvHandsGroup);

    // Weathered Dragon-Hide Charcoal-Brown Leather
    const leatherMat = new THREE.MeshStandardMaterial({
      color: 0x18120e,
      roughness: 0.78,
      metalness: 0.12
    });

    // Heavy Rough-Forged Nordic Iron & Steel
    const forgedIronMat = new THREE.MeshStandardMaterial({
      color: 0x2b333e,
      roughness: 0.28,
      metalness: 0.92
    });

    // Sharpened Tempered Steel for Spikes & Claws
    const ironSpikeMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.22,
      metalness: 0.95
    });

    // Antique Etched Brass Trim & Rivets
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xc27803,
      roughness: 0.35,
      metalness: 0.85
    });

    // Midnight Archmage Robe Sleeve
    const robeMat = new THREE.MeshStandardMaterial({
      color: 0x141b24,
      roughness: 0.82,
      metalness: 0.08
    });

    const buildFPVArm = (side: -1 | 1) => {
      const armGroup = new THREE.Group();
      // Natural ergonomic entry from screen corners angled inward
      armGroup.position.set(side * 0.31, -0.24, -0.56);
      armGroup.rotation.y = -side * 0.12;

      // 1. Forearm Sleeve (Heavy woolen archmage mantle cuff)
      const sleeveGeo = new THREE.CylinderGeometry(0.084, 0.13, 0.44, 16);
      const sleeve = new THREE.Mesh(sleeveGeo, robeMat);
      sleeve.rotation.x = Math.PI * 0.44;
      sleeve.rotation.z = -side * 0.22;
      sleeve.position.set(-side * 0.06, -0.12, 0.16);
      armGroup.add(sleeve);

      // Gold braided trim on sleeve hem
      const sleeveTrim = new THREE.Mesh(new THREE.TorusGeometry(0.126, 0.008, 6, 24), brassMat);
      sleeveTrim.rotation.x = Math.PI * 0.44;
      sleeveTrim.rotation.z = -side * 0.22;
      sleeveTrim.position.set(-side * 0.06, -0.12, 0.16);
      armGroup.add(sleeveTrim);

      // 2. Heavy Dragon-Hide Leather Vambrace
      const bracerGeo = new THREE.CylinderGeometry(0.088, 0.098, 0.28, 16);
      const bracer = new THREE.Mesh(bracerGeo, leatherMat);
      bracer.rotation.x = Math.PI * 0.44;
      bracer.rotation.z = -side * 0.22;
      bracer.position.set(-side * 0.04, -0.07, 0.08);
      armGroup.add(bracer);

      // Segmented Forged Iron Dorsal Vambrace Plate with Spine Ridge
      const vambracePlate = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.018, 0.24), forgedIronMat);
      vambracePlate.rotation.x = Math.PI * 0.44;
      vambracePlate.rotation.z = -side * 0.22;
      vambracePlate.position.set(-side * 0.04, -0.015, 0.08);
      armGroup.add(vambracePlate);

      // Raised Center Crest on Vambrace Plate
      const vambraceRidge = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.012, 0.22), ironSpikeMat);
      vambraceRidge.position.set(0, 0.012, 0);
      vambracePlate.add(vambraceRidge);

      // Dual Heavy Buckle Straps with Frame Buckles
      [-0.05, 0.05].forEach((off) => {
        const strap = new THREE.Mesh(new THREE.TorusGeometry(0.096, 0.009, 6, 24), brassMat);
        strap.rotation.x = Math.PI * 0.44;
        strap.rotation.z = -side * 0.22;
        strap.position.set(-side * 0.04, -0.07 + off * 0.7, 0.08 - off * 0.7);
        armGroup.add(strap);

        const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.018, 0.02), brassMat);
        buckle.position.set(-side * 0.125, -0.07 + off * 0.7, 0.08 - off * 0.7);
        armGroup.add(buckle);
      });

      // Flared Forged Iron Wrist Carpal Rim & Leather Bellows Seal
      const wristRim = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.014, 8, 24), forgedIronMat);
      wristRim.rotation.x = Math.PI * 0.44;
      wristRim.rotation.z = -side * 0.22;
      wristRim.position.set(-side * 0.02, -0.015, 0.01);
      armGroup.add(wristRim);

      // 3. Anatomically Sculpted Metacarpal Palm & Carpal Deck
      // Tapered carpal-to-metacarpal deck with transverse palmar arch
      const palm = new THREE.Mesh(new THREE.BoxGeometry(0.120, 0.052, 0.138), leatherMat);
      palm.rotation.x = 0.22;
      palm.rotation.y = -side * 0.24;
      armGroup.add(palm);

      // Anatomical Thenar Muscular Cushion (Base for opposable thumb)
      const thenar = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), leatherMat);
      thenar.scale.set(0.9, 1.25, 0.75);
      thenar.position.set(side * 0.056, -0.012, 0.022);
      thenar.rotation.z = -side * 0.45;
      palm.add(thenar);

      // Hypothenar Cushion (Outer palmar flank along pinky side)
      const hypothenar = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), leatherMat);
      hypothenar.scale.set(0.65, 1.35, 0.7);
      hypothenar.position.set(-side * 0.056, -0.014, 0.012);
      palm.add(hypothenar);

      // Palmar Stitched Grip Reinforcement Pad
      const gripPad = new THREE.Mesh(new THREE.BoxGeometry(0.096, 0.008, 0.098), leatherMat);
      gripPad.position.set(0, -0.027, 0.008);
      palm.add(gripPad);

      // Segmented Dorsal Steel Armor Guard Plates (3 Overlapping Curved Lames)
      [-0.036, 0.004, 0.044].forEach((zOff, i) => {
        const plate = new THREE.Mesh(new THREE.BoxGeometry(0.116 - i * 0.006, 0.014, 0.042), forgedIronMat);
        plate.position.set(0, 0.029 + i * 0.003, zOff);
        plate.rotation.x = 0.06 - i * 0.03;
        palm.add(plate);
      });

      // Central Inlaid Nordic Elder Rune Medallion (Glows with active magic school)
      const runeMedallionGeo = new THREE.CylinderGeometry(0.034, 0.038, 0.014, 8);
      const runeMedallion = new THREE.Mesh(runeMedallionGeo, forgedIronMat);
      runeMedallion.position.set(0, 0.041, -0.006);
      palm.add(runeMedallion);

      const runeCrystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.028, 0),
        new THREE.MeshStandardMaterial({
          color: 0xf97316,
          emissive: 0xf97316,
          emissiveIntensity: 3.5,
          roughness: 0.18
        })
      );
      runeCrystal.scale.set(1.0, 0.45, 1.0);
      runeCrystal.position.set(0, 0.009, 0);
      runeMedallion.add(runeCrystal);
      armGroup.userData.runeMesh = runeCrystal;

      // Heavy Reinforced Forged Knuckle Bridge
      const knuckleBridge = new THREE.Mesh(new THREE.BoxGeometry(0.124, 0.026, 0.028), forgedIronMat);
      knuckleBridge.position.set(0, 0.034, -0.068);
      palm.add(knuckleBridge);

      // 4 Heavy Forged Knuckle Spikes & Anatomical MCP Condyles
      const knuckleOffsets = [-0.044, -0.015, 0.015, 0.044];
      knuckleOffsets.forEach((kOff) => {
        // Octagonal Boss Base Collar
        const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.01, 8), brassMat);
        collar.rotation.x = Math.PI / 2;
        collar.position.set(kOff, 0.014, -0.004);
        knuckleBridge.add(collar);

        // Menacing Faceted Iron Spike
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.045, 5), ironSpikeMat);
        spike.rotation.x = -Math.PI / 2;
        spike.position.set(kOff, 0.014, -0.026);
        knuckleBridge.add(spike);

        // Rounded Anatomical Knuckle Condyle (Суставной мыщелок)
        const condyle = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), forgedIronMat);
        condyle.position.set(kOff, -0.008, -0.004);
        knuckleBridge.add(condyle);
      });

      // 4. Opposable Thumb with Anatomical 2-Joint Skeletal Chain (MCP -> IP)
      const thumbMcp = new THREE.Group();
      thumbMcp.position.set(side * 0.072, -0.006, -0.012);
      thumbMcp.rotation.z = -side * 0.68;
      thumbMcp.rotation.x = 0.36;
      thumbMcp.rotation.y = side * 0.24;
      palm.add(thumbMcp);

      // Thumb MCP Basal Condyle
      const thumbBaseCondyle = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), leatherMat);
      thumbMcp.add(thumbBaseCondyle);

      // Proximal Thumb Segment with Tapered Leather and Contoured Dorsal Lame
      const thumbProxLen = 0.052;
      const thumbProxLeather = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.020, thumbProxLen, 10), leatherMat);
      thumbProxLeather.position.y = thumbProxLen * 0.5;
      thumbMcp.add(thumbProxLeather);

      // Fleshy Palmar Cushion on Thumb Proximal
      const thumbProxPad = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), leatherMat);
      thumbProxPad.scale.set(0.9, 1.4, 0.6);
      thumbProxPad.position.set(0, thumbProxLen * 0.5, -0.014);
      thumbMcp.add(thumbProxPad);

      const thumbLame = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.011, thumbProxLen * 0.95), forgedIronMat);
      thumbLame.position.set(0, thumbProxLen * 0.5, 0.013);
      thumbMcp.add(thumbLame);

      const thumbRivet = new THREE.Mesh(new THREE.SphereGeometry(0.005, 6, 6), brassMat);
      thumbRivet.position.set(0, thumbProxLen * 0.5, 0.019);
      thumbMcp.add(thumbRivet);

      // Distal Thumb Joint (IP)
      const thumbIp = new THREE.Group();
      thumbIp.position.set(0, thumbProxLen, 0);
      thumbMcp.add(thumbIp);

      // Thumb IP Joint Condyle (Interphalangeal Knuckle)
      const thumbIpCondyle = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), forgedIronMat);
      thumbIp.add(thumbIpCondyle);

      // Distal Thumb Tactile Pulp Pad (Подушечка пальца)
      const thumbDistPad = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 6), leatherMat);
      thumbDistPad.scale.set(0.9, 1.3, 0.7);
      thumbDistPad.position.set(0, 0.020, -0.012);
      thumbIp.add(thumbDistPad);

      const thumbClaw = new THREE.Mesh(new THREE.ConeGeometry(0.017, 0.050, 7), ironSpikeMat);
      thumbClaw.rotation.x = -0.4;
      thumbClaw.rotation.z = side * 0.2;
      thumbClaw.position.set(0, 0.024, -0.002);
      thumbIp.add(thumbClaw);

      armGroup.userData.thumbNodes = {
        mcp: thumbMcp,
        ip: thumbIp,
        baseRotX: 0.36,
        baseRotY: side * 0.24,
        baseRotZ: -side * 0.68
      };

      // 5. Four Anatomically Articulated Fingers (3 Joints per finger: MCP -> PIP -> DIP)
      // Cascading lengths: Middle longest (0.124), Ring (0.114), Index (0.108), Pinky (0.088)
      const fingerLens = [0.088, 0.114, 0.124, 0.108]; // Pinky, Ring, Middle, Index
      const fingerNodes: {
        mcp: THREE.Group;
        pip: THREE.Group;
        dip: THREE.Group;
        baseRotX: number;
        baseRotY: number;
        baseRotZ: number;
        idx: number;
      }[] = [];

      knuckleOffsets.forEach((xOff, idx) => {
        const fLen = fingerLens[idx];
        const splayAng = (idx - 1.5) * 0.05;

        // MCP Joint (Knuckle Base hinge)
        const mcp = new THREE.Group();
        mcp.position.set(xOff, 0.016, -0.076);
        mcp.rotation.x = -0.22 + idx * 0.04;
        mcp.rotation.y = -side * 0.08;
        mcp.rotation.z = splayAng;
        palm.add(mcp);

        // MCP Joint Condyle
        const mcpCondyle = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), forgedIronMat);
        mcp.add(mcpCondyle);

        // Proximal Phalanx
        const proxLen = fLen * 0.44;
        const proxLeather = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, proxLen, 10), leatherMat);
        proxLeather.rotation.x = Math.PI / 2;
        proxLeather.position.z = -proxLen * 0.5;
        mcp.add(proxLeather);

        // Proximal Underside Tactile Pad (Анатомическая подушечка фаланги)
        const proxPad = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 6), leatherMat);
        proxPad.scale.set(0.85, 0.6, 1.4);
        proxPad.position.set(0, -0.011, -proxLen * 0.5);
        mcp.add(proxPad);

        const proxPlate = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.011, proxLen * 0.94), forgedIronMat);
        proxPlate.position.set(0, 0.013, -proxLen * 0.5);
        mcp.add(proxPlate);

        const proxRivet = new THREE.Mesh(new THREE.SphereGeometry(0.005, 6, 6), brassMat);
        proxRivet.position.set(0, 0.019, -proxLen * 0.5);
        mcp.add(proxRivet);

        // PIP Joint (Intermediate Joint hinge)
        const pip = new THREE.Group();
        pip.position.set(0, 0, -proxLen);
        pip.rotation.x = -0.25;
        mcp.add(pip);

        // PIP Condyle (Межфаланговый суставной валик)
        const pipCondyle = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), forgedIronMat);
        pip.add(pipCondyle);

        // Intermediate Phalanx
        const midLen = fLen * 0.34;
        const midLeather = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, midLen, 10), leatherMat);
        midLeather.rotation.x = Math.PI / 2;
        midLeather.position.z = -midLen * 0.5;
        pip.add(midLeather);

        // Intermediate Underside Tactile Pad
        const midPad = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), leatherMat);
        midPad.scale.set(0.85, 0.6, 1.3);
        midPad.position.set(0, -0.010, -midLen * 0.5);
        pip.add(midPad);

        const midPlate = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.010, midLen * 0.92), forgedIronMat);
        midPlate.position.set(0, 0.011, -midLen * 0.5);
        pip.add(midPlate);

        // Antique Brass Runic Ring Band on Index and Ring
        if (idx === 1 || idx === 3) {
          const ringBand = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.004, 6, 16), brassMat);
          ringBand.position.set(0, 0, -midLen * 0.5);
          pip.add(ringBand);
        }

        // DIP Joint (Distal Joint hinge)
        const dip = new THREE.Group();
        dip.position.set(0, 0, -midLen);
        dip.rotation.x = -0.18;
        pip.add(dip);

        // DIP Condyle
        const dipCondyle = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), forgedIronMat);
        dip.add(dipCondyle);

        const distLen = fLen * 0.32;

        // Fleshy Distal Pulp Pad under Talon
        const pulpPad = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 6), leatherMat);
        pulpPad.scale.set(0.85, 0.65, 1.2);
        pulpPad.position.set(0, -0.009, -distLen * 0.45);
        dip.add(pulpPad);

        // Gothic forged talon claw
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.014, distLen * 1.25, 7), ironSpikeMat);
        claw.rotation.x = -Math.PI / 2 + 0.32;
        claw.position.set(0, -0.003, -distLen * 0.65);
        dip.add(claw);

        fingerNodes.push({
          mcp,
          pip,
          dip,
          baseRotX: -0.22 + idx * 0.04,
          baseRotY: -side * 0.08,
          baseRotZ: splayAng,
          idx
        });
      });

      armGroup.userData.fingerNodes = fingerNodes;
      return armGroup;
    };

    // Left Hand (Handheld Burning Torch + Arcane Ward Defense)
    this.fpvLeftHand = buildFPVArm(-1);
    this.fpvHandsGroup.add(this.fpvLeftHand);
    this.fpvLeftRune = this.fpvLeftHand.userData.runeMesh;

    this.fpvLeftTorch = createHandheldTorchModel(this.glowTexture, 0.36);
    this.fpvLeftTorch.group.position.set(-0.02, -0.05, -0.04);
    this.fpvLeftTorch.group.rotation.set(0, 0, 0);
    this.fpvLeftHand.add(this.fpvLeftTorch.group);

    this.fpvLeftSpellGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.038, 14, 14),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.78 })
    );
    this.fpvLeftSpellGlow.position.set(0, 0.06, -0.04);
    this.fpvLeftHand.add(this.fpvLeftSpellGlow);

    // Translucent Skyrim Arcane Ward Shield (on Left Hand)
    this.fpvWardShield = new THREE.Group();
    this.fpvWardShield.position.set(0.05, 0.12, -0.15);
    this.fpvWardShield.scale.set(0.001, 0.001, 0.001);
    this.fpvLeftHand.add(this.fpvWardShield);

    const wardDisc = new THREE.Mesh(
      new THREE.RingGeometry(0.03, 0.38, 36),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.68,
        side: THREE.DoubleSide
      })
    );
    this.fpvWardShield.add(wardDisc);

    this.fpvWardRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.018, 8, 36),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
    );
    this.fpvWardShield.add(this.fpvWardRing);

    // Right Hand (Ornate Wizard Staff + Active Spellcasting Glow)
    this.fpvRightHand = buildFPVArm(1);
    this.fpvHandsGroup.add(this.fpvRightHand);
    this.fpvRightRune = this.fpvRightHand.userData.runeMesh;

    const fpvStaffGroup = new THREE.Group();
    fpvStaffGroup.position.set(0.048, -0.18, -0.04);
    fpvStaffGroup.rotation.set(0, 0, 0);

    const staffOakMat = new THREE.MeshStandardMaterial({ color: 0x3e2723, roughness: 0.76 });
    const fpvShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.72, 10), staffOakMat);
    fpvShaft.position.y = 0.24;
    fpvStaffGroup.add(fpvShaft);

    const fpvStaffRing = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.007, 6, 20), brassMat);
    fpvStaffRing.position.y = 0.62;
    fpvStaffGroup.add(fpvStaffRing);

    const fpvCrescent = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.011, 8, 20, Math.PI * 1.45), brassMat);
    fpvCrescent.position.y = 0.62;
    fpvCrescent.rotation.y = Math.PI / 2;
    fpvStaffGroup.add(fpvCrescent);

    const fpvStaffGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.045, 0),
      new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xf97316,
        emissiveIntensity: 1.4,
        roughness: 0.2,
        metalness: 0.2
      })
    );
    fpvStaffGem.position.y = 0.62;
    fpvStaffGroup.add(fpvStaffGem);

    const fpvStaffGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.glowTexture,
        color: 0xf97316,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    fpvStaffGlow.position.y = 0.62;
    fpvStaffGlow.scale.set(0.28, 0.28, 1);
    fpvStaffGroup.add(fpvStaffGlow);

    this.fpvRightHand.add(fpvStaffGroup);
    this.fpvRightStaff = {
      group: fpvStaffGroup,
      gem: fpvStaffGem,
      ring: fpvStaffRing,
      glow: fpvStaffGlow
    };

    const fpvSword = createRunicSwordMesh(0.32, 0x38bdf8);
    fpvSword.position.set(0.035, -0.02, -0.07);
    fpvSword.rotation.set(-0.22, -0.14, 0.08);
    fpvSword.visible = false;
    this.fpvRightHand.add(fpvSword);
    this.fpvRightSword = fpvSword;

    this.fpvRightSpellGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xf97316 })
    );
    this.fpvRightSpellGlow.position.set(0.03, 0.14, -0.10);
    this.fpvRightHand.add(this.fpvRightSpellGlow);

    this.fpvRightSpellRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.085, 0.011, 6, 22),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    this.fpvRightSpellRing.rotation.x = Math.PI / 3;
    this.fpvRightSpellGlow.add(this.fpvRightSpellRing);

    this.fpvSpellLight = new THREE.PointLight(0xf97316, 3.2, 8.0);
    this.fpvSpellLight.position.set(0, 0.08, -0.04);
    this.fpvRightHand.add(this.fpvSpellLight);
  }

  private updateFPVHands(eng: GameEngine) {
    const time = this.clock.getElapsedTime();
    const activeSpell = eng.save.activeSpell || 'fire';

    let spellColorHex = 0xf97316;
    let spellRingHex = 0xfde047;
    if (activeSpell === 'ice') {
      spellColorHex = 0x38bdf8;
      spellRingHex = 0xe0f2fe;
    } else if (activeSpell === 'lightning') {
      spellColorHex = 0xeab308;
      spellRingHex = 0xfef08a;
    } else if (activeSpell === 'arcane') {
      spellColorHex = 0xc084fc;
      spellRingHex = 0xf3e8ff;
    } else if (activeSpell === 'wind') {
      spellColorHex = 0x34d399;
      spellRingHex = 0xa7f3d0;
    }

    // Synchronize spell energy visuals, right-hand staff crystal & dorsal gauntlet runes
    (this.fpvRightSpellGlow.material as THREE.MeshBasicMaterial).color.setHex(spellColorHex);
    (this.fpvRightSpellRing.material as THREE.MeshBasicMaterial).color.setHex(spellRingHex);
    this.fpvSpellLight.color.setHex(spellColorHex);

    if (this.fpvRightStaff) {
      const gemMat = this.fpvRightStaff.gem.material as THREE.MeshStandardMaterial;
      gemMat.color.setHex(spellColorHex);
      gemMat.emissive.setHex(spellColorHex);
      (this.fpvRightStaff.glow.material as THREE.SpriteMaterial).color.setHex(spellColorHex);
      this.fpvRightStaff.gem.rotation.y += 0.03;
      this.fpvRightStaff.ring.rotation.x += 0.035;
      this.fpvRightStaff.ring.rotation.y += 0.025;
    }

    if (this.fpvRightRune) {
      const runeMat = this.fpvRightRune.material as THREE.MeshStandardMaterial;
      runeMat.color.setHex(spellColorHex);
      runeMat.emissive.setHex(spellColorHex);
    }
    if (this.fpvLeftRune) {
      const lRuneMat = this.fpvLeftRune.material as THREE.MeshStandardMaterial;
      lRuneMat.color.setHex(spellColorHex);
      lRuneMat.emissive.setHex(spellColorHex);
    }

    // Sync FPV Left-Hand Burning Torch
    const torchLit = Boolean(eng.playerTorchLit && this.playerTorchLit);
    if (this.fpvLeftTorch) {
      this.fpvLeftTorch.group.visible = true;
      this.fpvLeftTorch.flame.visible = torchLit;
      this.fpvLeftTorch.outerFlame.visible = torchLit;
      this.fpvLeftTorch.glow.visible = torchLit;
      (this.fpvLeftTorch.coals.material as THREE.MeshStandardMaterial).emissiveIntensity = torchLit ? 3.2 : 0.25;
      if (torchLit) {
        const flScale = 0.78 + Math.sin(time * 15) * 0.16;
        this.fpvLeftTorch.flame.scale.set(flScale, 1.85 + Math.sin(time * 12) * 0.35, flScale);
        this.fpvLeftTorch.flame.rotation.y = time * 3.4;
        const gScale = 1.65 + Math.cos(time * 11) * 0.22;
        this.fpvLeftTorch.glow.scale.set(gScale, gScale, 1);
      }
    }

    this.fpvRightSpellRing.rotation.z += 0.04;
    this.fpvRightSpellRing.rotation.y += 0.02;
    const pulse = 1.0 + Math.sin(time * 8) * 0.14;
    this.fpvRightSpellGlow.scale.set(pulse, pulse, pulse);

    const isSprinting = Boolean(eng.keys.shift || eng.keys.analogSprint);
    const hasAnalogMove = Math.abs(eng.keys.analogMoveX) > 0.12 || Math.abs(eng.keys.analogMoveY) > 0.12;
    const isMoving = Boolean(eng.keys.forward || eng.keys.backward || eng.keys.left || eng.keys.right || hasAnalogMove);
    const swayT = time * (isMoving ? (isSprinting ? 11 : 8) : 2.5);
    const swayAmp = isMoving ? (isSprinting ? 0.035 : 0.022) : 0.007;
    const swayX = Math.cos(swayT * 0.5) * swayAmp;
    const swayY = Math.sin(swayT) * (swayAmp * 1.2);

    const isSwordStance = eng.weaponStance === 'sword';
    if (this.fpvRightStaff) {
      this.fpvRightStaff.group.visible = !isSwordStance;
    }
    if (this.fpvRightSword) {
      this.fpvRightSword.visible = isSwordStance;
      const fuller = this.fpvRightSword.userData.runeFuller as THREE.Mesh | undefined;
      if (fuller) {
        const fm = fuller.material as THREE.MeshStandardMaterial;
        const swordGear = getSwordGearBonus(eng.save);
        const cardGear = getCardGearBonus(eng.save);
        const bladeCol = eng.save.equippedSword ? swordGear.runeColor : cardGear.color;
        fm.color.set(bladeCol);
        fm.emissive.set(bladeCol);
        fm.emissiveIntensity = (eng.p1?.riposteWindowT || 0) > 0 ? 3.5 : 1.65;
      }
    }
    this.fpvRightSpellGlow.visible = !isSwordStance;

    const isBlocking = Boolean(eng.p1?.blocking);
    const isCasting = !isSwordStance && ((eng.p1?.attackT || 0) > 0 || (eng.p1?.cd || 0) > 15);
    const meleeT = eng.p1?.meleeT || 0;
    const meleeMax = Math.max(1, eng.p1?.meleeMaxT || 18);
    const meleeProg = THREE.MathUtils.clamp(1 - meleeT / meleeMax, 0, 1);
    const meleeArc = meleeT > 0 ? Math.sin(meleeProg * Math.PI) : 0;
    const meleeKind = eng.p1?.meleeKind || 'strike';
    const isBashMelee = meleeT > 0 && meleeKind === 'bash';
    const isStrikeMelee = meleeT > 0 && meleeKind !== 'bash';

    // 1. Left Hand Kinematics & 3-Joint Finger Somatics (Handheld Torch / Ward Defense / Shield Bash)
    const leftFingerNodes = this.fpvLeftHand.userData.fingerNodes || [];
    const leftThumbNode = this.fpvLeftHand.userData.thumbNodes;

    if (isBashMelee) {
      this.fpvLeftHand.position.lerp(
        new THREE.Vector3(-0.08 + meleeArc * 0.08, -0.05 + meleeArc * 0.04, -0.45 - meleeArc * 0.34),
        0.48
      );
      this.fpvLeftHand.rotation.x = THREE.MathUtils.lerp(this.fpvLeftHand.rotation.x, -0.22 - meleeArc * 0.25, 0.45);
      this.fpvLeftHand.rotation.y = THREE.MathUtils.lerp(this.fpvLeftHand.rotation.y, 0.55 + meleeArc * 0.25, 0.45);
      this.fpvWardShield.scale.lerp(new THREE.Vector3(1.18, 1.18, 1.18), 0.42);
      this.fpvWardRing.rotation.z += 0.14;
      if (this.fpvLeftRune) {
        (this.fpvLeftRune.material as THREE.MeshStandardMaterial).emissiveIntensity = 6.0;
      }
    } else if (isBlocking) {
      this.fpvLeftHand.position.lerp(new THREE.Vector3(-0.16 + swayX, -0.07 + swayY, -0.45), 0.28);
      this.fpvLeftHand.rotation.x = THREE.MathUtils.lerp(this.fpvLeftHand.rotation.x, -0.38, 0.28);
      this.fpvLeftHand.rotation.y = THREE.MathUtils.lerp(this.fpvLeftHand.rotation.y, 0.42, 0.28);
      this.fpvWardShield.scale.lerp(new THREE.Vector3(1, 1, 1), 0.28);
      this.fpvWardRing.rotation.z += 0.06;

      if (this.fpvLeftRune) {
        (this.fpvLeftRune.material as THREE.MeshStandardMaterial).emissiveIntensity = 4.8;
      }

      leftFingerNodes.forEach((node: any) => {
        node.mcp.rotation.x = THREE.MathUtils.lerp(node.mcp.rotation.x, 0.05, 0.25);
        node.pip.rotation.x = THREE.MathUtils.lerp(node.pip.rotation.x, 0.04, 0.25);
        node.dip.rotation.x = THREE.MathUtils.lerp(node.dip.rotation.x, 0.02, 0.25);
        node.mcp.rotation.z = THREE.MathUtils.lerp(node.mcp.rotation.z, (node.idx - 1.5) * 0.14, 0.25);
      });
      if (leftThumbNode) {
        leftThumbNode.mcp.rotation.z = THREE.MathUtils.lerp(leftThumbNode.mcp.rotation.z, 0.95, 0.25);
        leftThumbNode.ip.rotation.x = THREE.MathUtils.lerp(leftThumbNode.ip.rotation.x, 0.05, 0.25);
      }
    } else {
      const torchRaiseY = torchLit ? -0.19 : -0.25;
      const torchPitchX = torchLit ? 0.08 : 0;
      this.fpvLeftHand.position.lerp(new THREE.Vector3(-0.30 + swayX, torchRaiseY + swayY, -0.56), 0.16);
      this.fpvLeftHand.rotation.x = THREE.MathUtils.lerp(this.fpvLeftHand.rotation.x, torchPitchX, 0.16);
      this.fpvLeftHand.rotation.y = THREE.MathUtils.lerp(this.fpvLeftHand.rotation.y, 0.12, 0.16);
      this.fpvWardShield.scale.lerp(new THREE.Vector3(0.001, 0.001, 0.001), 0.32);

      if (this.fpvLeftRune) {
        (this.fpvLeftRune.material as THREE.MeshStandardMaterial).emissiveIntensity = 2.0;
      }

      // Natural resting anatomical hand relaxation cascade
      leftFingerNodes.forEach((node: any) => {
        const curlMcp = -0.18 - node.idx * 0.05;
        const curlPip = -0.24 - node.idx * 0.06;
        const curlDip = -0.16 - node.idx * 0.03;
        node.mcp.rotation.x = THREE.MathUtils.lerp(node.mcp.rotation.x, curlMcp, 0.18);
        node.pip.rotation.x = THREE.MathUtils.lerp(node.pip.rotation.x, curlPip, 0.18);
        node.dip.rotation.x = THREE.MathUtils.lerp(node.dip.rotation.x, curlDip, 0.18);
        node.mcp.rotation.z = THREE.MathUtils.lerp(node.mcp.rotation.z, node.baseRotZ, 0.18);
      });
      if (leftThumbNode) {
        leftThumbNode.mcp.rotation.z = THREE.MathUtils.lerp(leftThumbNode.mcp.rotation.z, leftThumbNode.baseRotZ, 0.18);
        leftThumbNode.ip.rotation.x = THREE.MathUtils.lerp(leftThumbNode.ip.rotation.x, 0.26, 0.18);
      }
    }

    // 2. Right Hand Kinematics & 3-Joint Finger Somatics (Staff Strike / Cast Thrust / Claws)
    const rightFingerNodes = this.fpvRightHand.userData.fingerNodes || [];
    const rightThumbNode = this.fpvRightHand.userData.thumbNodes;

    if (isStrikeMelee) {
      let targetX = 0.28;
      let targetY = -0.14 + meleeArc * 0.08;
      let targetZ = -0.56 - meleeArc * 0.28;
      let rotX = -0.55 * meleeArc;
      let rotY = 0;
      let rotZ = 0.62 * meleeArc;

      if (meleeKind === 'combo1') {
        const sweep = Math.sin((meleeProg - 0.16) * Math.PI * 1.25);
        targetX = 0.26 - sweep * 0.36;
        rotX = -0.62 * meleeArc;
        rotZ = 0.85 * meleeArc;
      } else if (meleeKind === 'combo2') {
        const backSweep = Math.sin((meleeProg - 0.16) * Math.PI * 1.25);
        targetX = -0.06 + backSweep * 0.36;
        rotX = -0.48 * meleeArc;
        rotZ = -0.95 * meleeArc;
      } else if (meleeKind === 'combo3') {
        targetX = 0.14;
        targetY = -0.02 + Math.sin(meleeProg * Math.PI) * 0.14 - meleeProg * 0.22;
        targetZ = -0.62 - meleeArc * 0.34;
        rotX = 0.35 - meleeProg * 1.65;
        rotZ = 0.12;
      } else if (meleeKind === 'power' || meleeKind === 'riposte') {
        targetX = 0.16;
        targetY = -0.10;
        targetZ = -0.58 - meleeArc * 0.46;
        rotX = -1.18 * meleeArc;
        rotY = 0.14;
        rotZ = 0.08;
      }

      this.fpvRightHand.position.lerp(new THREE.Vector3(targetX, targetY, targetZ), 0.56);
      this.fpvRightHand.rotation.x = THREE.MathUtils.lerp(this.fpvRightHand.rotation.x, rotX, 0.54);
      this.fpvRightHand.rotation.y = THREE.MathUtils.lerp(this.fpvRightHand.rotation.y, rotY, 0.48);
      this.fpvRightHand.rotation.z = THREE.MathUtils.lerp(this.fpvRightHand.rotation.z, rotZ, 0.54);
      this.fpvSpellLight.intensity = THREE.MathUtils.lerp(
        this.fpvSpellLight.intensity,
        meleeKind === 'riposte' ? 6.8 : 4.6,
        0.4
      );
      if (this.fpvRightRune) {
        (this.fpvRightRune.material as THREE.MeshStandardMaterial).emissiveIntensity = 5.2;
      }
    } else if (isCasting) {
      // Powerful forward casting thrust with elemental vibration
      const vib = Math.sin(time * 36) * 0.016;
      this.fpvRightHand.position.lerp(new THREE.Vector3(0.24 + swayX, -0.14 + swayY + vib, -0.76), 0.36);
      this.fpvRightHand.rotation.x = THREE.MathUtils.lerp(this.fpvRightHand.rotation.x, -0.24, 0.36);
      this.fpvRightHand.rotation.y = THREE.MathUtils.lerp(this.fpvRightHand.rotation.y, 0, 0.36);
      this.fpvRightHand.rotation.z = THREE.MathUtils.lerp(this.fpvRightHand.rotation.z, 0, 0.36);
      this.fpvSpellLight.intensity = THREE.MathUtils.lerp(this.fpvSpellLight.intensity, 6.2, 0.35);

      if (this.fpvRightRune) {
        (this.fpvRightRune.material as THREE.MeshStandardMaterial).emissiveIntensity = 5.6 + Math.sin(time * 16) * 1.6;
      }

      // Dynamic Skyrim / Doctor Strange spell invocation claw:
      // Index and pinky splay wide with arched tips, middle and ring curl deep with channeled power
      rightFingerNodes.forEach((node: any) => {
        let tMcp = -0.55;
        let tPip = -0.45;
        let tDip = -0.15;
        let tSplay = (node.idx - 1.5) * 0.22;

        if (node.idx === 3) {
          // Index finger: focused somatic pointing claw
          tMcp = -0.44;
          tPip = -0.32;
          tDip = 0.14;
        } else if (node.idx === 2) {
          // Middle finger: deeply flexed power arch
          tMcp = -0.68;
          tPip = -0.58;
          tDip = -0.28;
        } else if (node.idx === 1) {
          // Ring finger: tightly flexed
          tMcp = -0.65;
          tPip = -0.54;
          tDip = -0.25;
        } else if (node.idx === 0) {
          // Pinky finger: splayed wide outward
          tMcp = -0.38;
          tPip = -0.28;
          tDip = 0.12;
        }

        node.mcp.rotation.x = THREE.MathUtils.lerp(node.mcp.rotation.x, tMcp, 0.35);
        node.pip.rotation.x = THREE.MathUtils.lerp(node.pip.rotation.x, tPip, 0.35);
        node.dip.rotation.x = THREE.MathUtils.lerp(node.dip.rotation.x, tDip, 0.35);
        node.mcp.rotation.z = THREE.MathUtils.lerp(node.mcp.rotation.z, tSplay, 0.35);
      });
      if (rightThumbNode) {
        rightThumbNode.mcp.rotation.z = THREE.MathUtils.lerp(rightThumbNode.mcp.rotation.z, -0.96, 0.35);
        rightThumbNode.ip.rotation.x = THREE.MathUtils.lerp(rightThumbNode.ip.rotation.x, -0.18, 0.35);
      }
    } else if (isBlocking) {
      this.fpvRightHand.position.lerp(new THREE.Vector3(0.22 + swayX, -0.18 + swayY, -0.52), 0.22);
      this.fpvRightHand.rotation.x = THREE.MathUtils.lerp(this.fpvRightHand.rotation.x, 0.15, 0.22);
      this.fpvRightHand.rotation.y = THREE.MathUtils.lerp(this.fpvRightHand.rotation.y, 0, 0.22);
      this.fpvRightHand.rotation.z = THREE.MathUtils.lerp(this.fpvRightHand.rotation.z, 0, 0.22);
      this.fpvSpellLight.intensity = THREE.MathUtils.lerp(this.fpvSpellLight.intensity, isSwordStance ? 1.4 : 2.5, 0.12);

      if (this.fpvRightRune) {
        (this.fpvRightRune.material as THREE.MeshStandardMaterial).emissiveIntensity = 2.4;
      }

      rightFingerNodes.forEach((node: any) => {
        node.mcp.rotation.x = THREE.MathUtils.lerp(node.mcp.rotation.x, -0.25, 0.2);
        node.pip.rotation.x = THREE.MathUtils.lerp(node.pip.rotation.x, -0.32, 0.2);
        node.dip.rotation.x = THREE.MathUtils.lerp(node.dip.rotation.x, -0.20, 0.2);
        node.mcp.rotation.z = THREE.MathUtils.lerp(node.mcp.rotation.z, node.baseRotZ, 0.2);
      });
      if (rightThumbNode) {
        rightThumbNode.mcp.rotation.z = THREE.MathUtils.lerp(rightThumbNode.mcp.rotation.z, rightThumbNode.baseRotZ, 0.2);
        rightThumbNode.ip.rotation.x = THREE.MathUtils.lerp(rightThumbNode.ip.rotation.x, 0.25, 0.2);
      }
    } else {
      const restPos = isSwordStance
        ? new THREE.Vector3(0.27 + swayX, -0.19 + swayY, -0.54)
        : new THREE.Vector3(0.31 + swayX, -0.24 + swayY, -0.56);
      this.fpvRightHand.position.lerp(restPos, 0.18);
      this.fpvRightHand.rotation.x = THREE.MathUtils.lerp(this.fpvRightHand.rotation.x, isSwordStance ? -0.10 : 0, 0.18);
      this.fpvRightHand.rotation.y = THREE.MathUtils.lerp(this.fpvRightHand.rotation.y, 0, 0.18);
      this.fpvRightHand.rotation.z = THREE.MathUtils.lerp(this.fpvRightHand.rotation.z, isSwordStance ? 0.10 : 0, 0.18);
      this.fpvSpellLight.intensity = THREE.MathUtils.lerp(this.fpvSpellLight.intensity, isSwordStance ? 1.2 : 3.2, 0.12);

      if (this.fpvRightRune) {
        (this.fpvRightRune.material as THREE.MeshStandardMaterial).emissiveIntensity = 2.4 + Math.sin(time * 4) * 0.5;
      }

      // Natural resting anatomical hand relaxation cascade
      rightFingerNodes.forEach((node: any) => {
        const curlMcp = -0.18 - (3 - node.idx) * 0.05;
        const curlPip = -0.24 - (3 - node.idx) * 0.06;
        const curlDip = -0.16 - (3 - node.idx) * 0.03;
        node.mcp.rotation.x = THREE.MathUtils.lerp(node.mcp.rotation.x, curlMcp, 0.16);
        node.pip.rotation.x = THREE.MathUtils.lerp(node.pip.rotation.x, curlPip, 0.16);
        node.dip.rotation.x = THREE.MathUtils.lerp(node.dip.rotation.x, curlDip, 0.16);
        node.mcp.rotation.z = THREE.MathUtils.lerp(node.mcp.rotation.z, node.baseRotZ, 0.16);
      });
      if (rightThumbNode) {
        rightThumbNode.mcp.rotation.z = THREE.MathUtils.lerp(rightThumbNode.mcp.rotation.z, rightThumbNode.baseRotZ, 0.16);
        rightThumbNode.ip.rotation.x = THREE.MathUtils.lerp(rightThumbNode.ip.rotation.x, 0.26, 0.16);
      }
    }

    // Lock FPV left torch and right staff upright (+Y to ceiling); in sword stance, keep natural grip angle
    const camFwdSin = Math.sin(this.cameraControl.yaw);
    const camFwdCos = Math.cos(this.cameraControl.yaw);
    const targetStaffTilt = isStrikeMelee ? 0.92 * meleeArc : isCasting ? 0.24 : 0;
    this.fpvStaffTilt = THREE.MathUtils.lerp(this.fpvStaffTilt, targetStaffTilt, isStrikeMelee ? 0.55 : isCasting ? 0.38 : 0.22);
    if (this.fpvLeftTorch) {
      alignChildUpright(this.fpvLeftTorch.group, camFwdSin, camFwdCos, 0);
    }
    if (this.fpvRightStaff && !isSwordStance) {
      alignChildUpright(this.fpvRightStaff.group, camFwdSin, camFwdCos, this.fpvStaffTilt);
    }
  }

  // ----------------------------------------------------
  // Camera update (Orbit / FPV / Cinematic + Impact Recoil + Spatial Listener)
  // ----------------------------------------------------
  private updateCamera(eng: GameEngine, dt = 1 / 60) {
    this.recoilPitch = THREE.MathUtils.damp(this.recoilPitch, 0, 12, dt);
    this.recoilYaw = THREE.MathUtils.damp(this.recoilYaw, 0, 12, dt);
    this.recoilRoll = THREE.MathUtils.damp(this.recoilRoll, 0, 11, dt);
    this.recoilZ = THREE.MathUtils.damp(this.recoilZ, 0, 14, dt);

    if (this.isMenuVista && this.vistaGroup) {
      const time = this.clock.getElapsedTime();
      const orbitR = 64.0;
      const angle = time * 0.08;
      const vPos = this.vistaGroup.position;
      const camX = vPos.x + Math.sin(angle) * orbitR;
      const camY = vPos.y + 19.0 + Math.sin(time * 0.2) * 2.5;
      const camZ = vPos.z + Math.cos(angle) * orbitR;
      this.currentCamPos.set(camX, camY, camZ);
      this.currentCamTarget.set(vPos.x, vPos.y + 11.0, vPos.z);
      this.camera.position.copy(this.currentCamPos);
      this.camera.lookAt(this.currentCamTarget);
      return;
    }

    const pPos = this.playerRig.root.position;
    const ePos = this.enemyRig.root.position;

    if (this.cameraMode === 'first_person') {
      this.playerRig.root.visible = false;
      this.fpvHandsGroup.visible = true;

      const hasAnalogWalk = Math.abs(eng.keys.analogMoveX) > 0.12 || Math.abs(eng.keys.analogMoveY) > 0.12;
      const isWalking = Boolean(eng.keys.forward || eng.keys.backward || eng.keys.left || eng.keys.right || hasAnalogWalk);
      const bobT = this.clock.getElapsedTime() * 10;
      const headBobY = isWalking ? Math.sin(bobT) * 0.08 : Math.sin(this.clock.getElapsedTime() * 2) * 0.015;
      const headBobX = isWalking ? Math.cos(bobT * 0.5) * 0.04 : 0;

      const effYaw = this.cameraControl.yaw + this.recoilYaw;
      const effPitch = Math.max(-1.48, Math.min(1.48, this.cameraControl.pitch + this.recoilPitch));
      const eyeY = pPos.y + 4.20 + headBobY;
      this.camera.position.set(
        pPos.x + headBobX - Math.sin(effYaw) * this.recoilZ,
        eyeY,
        pPos.z - Math.cos(effYaw) * this.recoilZ
      );

      const lookDist = 50.0;
      const lx = this.camera.position.x + lookDist * Math.sin(effYaw) * Math.cos(effPitch);
      const ly = this.camera.position.y + lookDist * Math.sin(effPitch);
      const lz = this.camera.position.z + lookDist * Math.cos(effYaw) * Math.cos(effPitch);
      this.camera.lookAt(lx, ly, lz);
      if (Math.abs(this.recoilRoll) > 0.0005) {
        this.camera.rotateZ(this.recoilRoll);
      }

      _listenerFwd.set(0, 0, -1).applyQuaternion(this.camera.quaternion);
      _listenerRight.set(1, 0, 0).applyQuaternion(this.camera.quaternion);
      if (Math.hypot(_listenerFwd.x, _listenerFwd.z) > 0.001) {
        (eng.p1 as any).cameraYaw = Math.atan2(_listenerFwd.x, -_listenerFwd.z);
      }
      Sound.updateListener(pPos.x, pPos.z, _listenerFwd.x, _listenerFwd.z, _listenerRight.x, _listenerRight.z);

      this.updateFPVHands(eng);
      return;
    } else {
      this.playerRig.root.visible = true;
      this.fpvHandsGroup.visible = false;
    }

    if (this.targetLock && this.currentLockTargetPos) {
      const targetDirX = this.currentLockTargetPos.x - pPos.x;
      const targetDirZ = this.currentLockTargetPos.z - pPos.z;
      const desiredYaw = Math.atan2(targetDirX, targetDirZ);
      this.cameraControl.yaw = lerpAngle(this.cameraControl.yaw, desiredYaw, 0.1);
    }

    if (this.cameraMode === 'portrait') {
      // Close-up heroic portrait focused directly on the face, eyes, nose, mouth & neck
      this.currentCamTarget.set(pPos.x, pPos.y + 4.10, pPos.z);
      const portraitDist = 4.6;
      const camX = this.currentCamTarget.x + portraitDist * Math.sin(this.cameraControl.yaw) * Math.cos(this.cameraControl.pitch);
      const camY = this.currentCamTarget.y + portraitDist * Math.sin(this.cameraControl.pitch);
      const camZ = this.currentCamTarget.z + portraitDist * Math.cos(this.cameraControl.yaw) * Math.cos(this.cameraControl.pitch);
      const pCamFloorY = getStageFloorHeight(camX, camZ, this.currentStage);
      this.currentCamPos.lerp(new THREE.Vector3(camX, Math.max(pCamFloorY + 1.0, camY), camZ), 0.22);
    } else if (this.cameraMode === 'isometric') {
      this.currentCamTarget.set(pPos.x * 0.5 + ePos.x * 0.5, 2.0, pPos.z * 0.5 + ePos.z * 0.5);
      const desiredCamPos = new THREE.Vector3(
        this.currentCamTarget.x,
        this.currentCamTarget.y + 38,
        this.currentCamTarget.z + 38
      );
      this.currentCamPos.lerp(desiredCamPos, 0.15);
    } else if (this.cameraMode === 'cinematic') {
      const midX = (pPos.x + ePos.x) * 0.5;
      const midZ = (pPos.z + ePos.z) * 0.5;
      const midY = (pPos.y + ePos.y) * 0.5 + 2.8;
      this.currentCamTarget.set(midX, midY, midZ);

      const wizardsDist = Math.hypot(pPos.x - ePos.x, pPos.z - ePos.z);
      const dynamicDist = Math.max(22, wizardsDist * 0.95);

      const camX = this.currentCamTarget.x + dynamicDist * Math.sin(this.cameraControl.yaw) * Math.cos(this.cameraControl.pitch);
      const camY = this.currentCamTarget.y + dynamicDist * Math.sin(this.cameraControl.pitch) + 3.2;
      const camZ = this.currentCamTarget.z + dynamicDist * Math.cos(this.cameraControl.yaw) * Math.cos(this.cameraControl.pitch);

      const cCamFloorY = getStageFloorHeight(camX, camZ, this.currentStage);
      this.currentCamPos.lerp(new THREE.Vector3(camX, Math.max(cCamFloorY + 2.0, camY), camZ), 0.15);
    } else {
      this.currentCamTarget.set(pPos.x, pPos.y + 3.25, pPos.z);

      let camX =
        this.currentCamTarget.x -
        this.cameraControl.distance * Math.sin(this.cameraControl.yaw) * Math.cos(this.cameraControl.pitch);
      let camY =
        this.currentCamTarget.y +
        this.cameraControl.distance * Math.sin(this.cameraControl.pitch) +
        3.4;
      let camZ =
        this.currentCamTarget.z -
        this.cameraControl.distance * Math.cos(this.cameraControl.yaw) * Math.cos(this.cameraControl.pitch);

      let shakeX = 0;
      let shakeY = 0;
      if (eng.shakeAmt > 0) {
        shakeX = (Math.random() - 0.5) * eng.shakeAmt * 0.06;
        shakeY = (Math.random() - 0.5) * eng.shakeAmt * 0.06;
      }

      // Keep camera inside Keep rooms or Free World Valley bounds with safety margin
      if (this.currentStage >= 5) {
        const CAM_BOUND = getActiveBound(this.currentStage) - 1.5;
        camX = Math.max(-CAM_BOUND, Math.min(CAM_BOUND, camX));
        camZ = Math.max(-CAM_BOUND, Math.min(CAM_BOUND, camZ));
      } else {
        const clampedCam = clampPointToStageBound(camX, camZ, this.currentStage, 0.8, false);
        camX = clampedCam.x;
        camZ = clampedCam.z;
      }

      // Avoid clipping through stone cover bastions & Keep partition walls
      const pushedCam = this.pushOutFromCover(camX, camZ, 1.4);
      camX = pushedCam.x;
      camZ = pushedCam.z;

      const camFloorY = getStageFloorHeight(camX, camZ, this.currentStage);
      const desiredCamPos = new THREE.Vector3(camX + shakeX, Math.max(camFloorY + 1.4, camY + shakeY + this.recoilPitch * 2.2), camZ);
      this.currentCamPos.lerp(desiredCamPos, 0.2);
    }

    this.camera.position.copy(this.currentCamPos);
    this.camera.lookAt(this.currentCamTarget);
    _listenerFwd.set(0, 0, -1).applyQuaternion(this.camera.quaternion);
    _listenerRight.set(1, 0, 0).applyQuaternion(this.camera.quaternion);
    if (Math.hypot(_listenerFwd.x, _listenerFwd.z) > 0.001) {
      (eng.p1 as any).cameraYaw = Math.atan2(_listenerFwd.x, -_listenerFwd.z);
    }
    Sound.updateListener(pPos.x, pPos.z, _listenerFwd.x, _listenerFwd.z, _listenerRight.x, _listenerRight.z);
  }

  private syncSkeletonMinions(eng: GameEngine, time: number) {
    const minions = eng.enemyMinions || [];
    const activeIds = new Set<number>();

    for (const m of minions) {
      activeIds.add(m.id);
      let rig = this.activeSkeletons.get(m.id);
      const skelFloorY = m.y3d ?? getStageFloorHeight(m.x3d, m.z3d, this.currentStage);
      if (!rig) {
        const pool = this.skeletonFreePools.get(m.type);
        if (pool && pool.length > 0) {
          rig = pool.pop()!;
        } else {
          rig = createSkeletonRig(m.type);
        }
        rig.root.visible = !this.isMenuVista;
        this.scene.add(rig.root);
        this.activeSkeletons.set(m.id, rig);
        if (!this.isMenuVista && !(m.spawnEmergenceT && m.spawnEmergenceT > 0)) {
          this.spawnShockwave(new THREE.Vector3(m.x3d, skelFloorY + 0.2, m.z3d), 0xcbd5e1, 4.0);
        }
      }

      const emergeT = m.spawnEmergenceT || 0;
      const isEmerging = emergeT > 0;
      const emergeMax = Math.max(1, m.spawnEmergenceMaxT || 80);
      const emergeProg = isEmerging ? THREE.MathUtils.clamp(1 - emergeT / emergeMax, 0, 1) : 1;
      const emergeYOffset = isEmerging && m.spawnSourceKind === 'tomb' ? -(1 - emergeProg) * 2.05 : 0;

      rig.root.visible = !this.isMenuVista;
      rig.root.position.set(m.x3d, skelFloorY + emergeYOffset, m.z3d);
      rig.root.rotation.y = lerpAngle(rig.root.rotation.y, m.yaw, 0.25);

      const mb = m.moveBlend || 0;
      const wc = m.walkCycle || 0;
      const sL = Math.sin(wc);
      const sR = Math.sin(wc + Math.PI);
      const kneeFlexL = Math.max(0, -Math.sin(wc + 0.15));
      const kneeFlexR = Math.max(0, -Math.sin(wc + Math.PI + 0.15));
      const isWarning = m.aiState === 'warning';
      const isCircling = m.aiState === 'circling';
      const isCasting = (m.castingT || 0) > 0;
      const isReloading = (m.reloadT || 0) > 0;
      const isResupplying = m.aiTacticState === 'resupplying';
      const isBlocking = (m.blockingT || 0) > 0;
      const isStaggered = (m.staggerT || 0) > 0;
      const isDodging = (m.dodgeT || 0) > 0;
      const isBerserker = m.type === 'skeleton_berserker';
      const isCrossbow = m.type === 'skeleton_crossbow';
      const isBoneMage = m.type === 'skeleton_mage';
      const ammoCount = m.ammo ?? 4;

      // Deplete visible fletched bolts in crossbowman's back quiver + animate bowstring/bolt load
      if (isCrossbow && rig.quiverBolts) {
        for (let b = 0; b < rig.quiverBolts.length; b++) {
          rig.quiverBolts[b].visible = b < ammoCount;
        }
      }
      if (isCrossbow && rig.crossbowStringL && rig.crossbowStringR && rig.crossbowBolt) {
        let drawFrac = 0;
        let boltLoaded = false;
        if (isReloading) {
          const rMax = Math.max(1, m.reloadMaxT || 34);
          const p = THREE.MathUtils.clamp(1 - (m.reloadT || 0) / rMax, 0, 1);
          drawFrac = p;
          boltLoaded = p > 0.35;
        } else if (isCasting) {
          drawFrac = 1.0;
          boltLoaded = true;
        } else if (ammoCount > 0 && !isResupplying) {
          drawFrac = 0.25;
          boltLoaded = false;
        }
        const notchZ = THREE.MathUtils.lerp(0.58, 0.28, drawFrac);
        const midZ = (0.62 + notchZ) * 0.5;
        const strAngle = Math.atan2(0.62 - notchZ, 0.46);
        const strLen = Math.hypot(0.46, 0.62 - notchZ) / 0.56;
        rig.crossbowStringL.position.z = midZ;
        rig.crossbowStringL.rotation.y = strAngle;
        rig.crossbowStringL.scale.y = strLen;
        rig.crossbowStringR.position.z = midZ;
        rig.crossbowStringR.rotation.y = -strAngle;
        rig.crossbowStringR.scale.y = strLen;
        rig.crossbowBolt.visible = boltLoaded;
        if (boltLoaded) {
          rig.crossbowBolt.position.z = THREE.MathUtils.lerp(0.84, 0.64, drawFrac);
        }
      }

      // Dual-phase bone leg stride (blended from crouched crawl/rise during emergence)
      const rubbleCrawl = isEmerging && m.spawnSourceKind === 'rubble' ? 1 - emergeProg : 0;
      const tombRise = isEmerging && m.spawnSourceKind === 'tomb' ? 1 - emergeProg : 0;
      rig.hipL.rotation.x = THREE.MathUtils.lerp(
        rig.hipL.rotation.x,
        rubbleCrawl > 0 ? THREE.MathUtils.lerp(-0.92, -sL * 0.56 * mb, emergeProg) : -sL * 0.56 * mb,
        0.26
      );
      rig.hipR.rotation.x = THREE.MathUtils.lerp(
        rig.hipR.rotation.x,
        rubbleCrawl > 0 ? THREE.MathUtils.lerp(-0.78, -sR * 0.56 * mb, emergeProg) : -sR * 0.56 * mb,
        0.26
      );
      rig.kneeL.rotation.x = THREE.MathUtils.lerp(
        rig.kneeL.rotation.x,
        rubbleCrawl > 0
          ? THREE.MathUtils.lerp(1.12, 0.15, emergeProg)
          : (0.04 + Math.pow(kneeFlexL, 1.1) * 0.94) * mb + (1 - mb) * (isCircling || isBlocking ? 0.22 : 0.03),
        0.26
      );
      rig.kneeR.rotation.x = THREE.MathUtils.lerp(
        rig.kneeR.rotation.x,
        rubbleCrawl > 0
          ? THREE.MathUtils.lerp(0.95, 0.15, emergeProg)
          : (0.04 + Math.pow(kneeFlexR, 1.1) * 0.94) * mb + (1 - mb) * (isCircling || isBlocking ? 0.22 : 0.03),
        0.26
      );
      if (rig.ankleL) rig.ankleL.rotation.x = THREE.MathUtils.lerp(rig.ankleL.rotation.x, (-sL * 0.22 + kneeFlexL * 0.15) * mb, 0.26);
      if (rig.ankleR) rig.ankleR.rotation.x = THREE.MathUtils.lerp(rig.ankleR.rotation.x, (-sR * 0.22 + kneeFlexR * 0.15) * mb, 0.26);

      // Subtle ribcage vertical bob & hip counter-roll (aligned to tall 1:7 body.y = 1.72)
      const stepBob = Math.abs(sL) * 0.085 * mb;
      const idleBreath = Math.sin(time * 2.1 + m.bobPhase) * 0.02 * (1 - mb);
      const crouchOffset = isBlocking ? -0.14 : (isCircling ? -0.05 : 0);
      const emergeBodyOffset = rubbleCrawl > 0 ? -rubbleCrawl * 0.88 : 0;
      const circleLean = isDodging ? (m.lastDodgeDir || 1) * 0.22 : (isCircling ? m.orbitDir * 0.07 : 0);
      rig.body.position.y = THREE.MathUtils.lerp(
        rig.body.position.y,
        1.72 + stepBob + idleBreath + crouchOffset + emergeBodyOffset,
        0.24
      );
      rig.body.rotation.z = THREE.MathUtils.lerp(rig.body.rotation.z, Math.cos(wc) * 0.04 * mb + circleLean, 0.24);
      rig.body.rotation.x = THREE.MathUtils.lerp(
        rig.body.rotation.x,
        rubbleCrawl > 0
          ? THREE.MathUtils.lerp(0.58, 0.06, emergeProg)
          : tombRise > 0
            ? THREE.MathUtils.lerp(-0.22, 0.04, emergeProg)
            : isResupplying && (m.resupplyPauseT || 0) > 0
              ? 0.28
              : 0,
        0.22
      );

      // Skull idle scanning or menacing warning/aim lock
      const skullScan = isEmerging || m.attackT > 0 || isWarning || isCasting || isReloading || isBlocking
        ? 0
        : isStaggered
          ? Math.sin(time * 12) * 0.22
          : Math.sin(time * 1.1 + m.bobPhase) * 0.14 * (1 - mb);
      rig.headGroup.rotation.y = THREE.MathUtils.lerp(rig.headGroup.rotation.y, skullScan, 0.14);

      // Emergence reach / crawl arms vs. Staggered Guard-Break vs. Shield Guard Stance vs. Combat poses
      if (isEmerging) {
        const reachAmt = 1 - emergeProg;
        const armSwing = Math.sin(time * 6.5 + m.bobPhase) * 0.18 * reachAmt;
        rig.body.rotation.y = THREE.MathUtils.lerp(rig.body.rotation.y, Math.sin(time * 4 + m.bobPhase) * 0.14 * reachAmt, 0.22);
        rig.shoulderR.rotation.x = THREE.MathUtils.lerp(rig.shoulderR.rotation.x, -1.28 * reachAmt + armSwing - 0.18, 0.25);
        rig.shoulderR.rotation.z = THREE.MathUtils.lerp(rig.shoulderR.rotation.z, 0.22, 0.25);
        rig.elbowR.rotation.x = THREE.MathUtils.lerp(rig.elbowR.rotation.x, -0.45 - 0.35 * reachAmt, 0.25);
        rig.shoulderL.rotation.x = THREE.MathUtils.lerp(rig.shoulderL.rotation.x, -1.32 * reachAmt - armSwing - 0.18, 0.25);
        rig.shoulderL.rotation.z = THREE.MathUtils.lerp(rig.shoulderL.rotation.z, -0.22, 0.25);
        rig.elbowL.rotation.x = THREE.MathUtils.lerp(rig.elbowL.rotation.x, -0.48 - 0.35 * reachAmt, 0.25);
      } else if (isStaggered) {
        rig.body.rotation.y = THREE.MathUtils.lerp(rig.body.rotation.y, Math.sin(time * 10) * 0.18, 0.28);
        rig.shoulderR.rotation.x = THREE.MathUtils.lerp(rig.shoulderR.rotation.x, -0.35, 0.25);
        rig.shoulderR.rotation.z = THREE.MathUtils.lerp(rig.shoulderR.rotation.z, 0.72, 0.25);
        rig.elbowR.rotation.x = THREE.MathUtils.lerp(rig.elbowR.rotation.x, -0.25, 0.25);
        rig.shoulderL.rotation.x = THREE.MathUtils.lerp(rig.shoulderL.rotation.x, -0.35, 0.25);
        rig.shoulderL.rotation.z = THREE.MathUtils.lerp(rig.shoulderL.rotation.z, -0.72, 0.25);
        rig.elbowL.rotation.x = THREE.MathUtils.lerp(rig.elbowL.rotation.x, -0.25, 0.25);
      } else if (isBlocking) {
        // Skyrim Guard Stance: brace shield/forearm across chest, weapon tucked for counter-strike
        rig.body.rotation.y = THREE.MathUtils.lerp(rig.body.rotation.y, 0.34, 0.28);
        rig.shoulderL.rotation.x = THREE.MathUtils.lerp(rig.shoulderL.rotation.x, -1.12, 0.3);
        rig.shoulderL.rotation.z = THREE.MathUtils.lerp(rig.shoulderL.rotation.z, 0.56, 0.3);
        rig.elbowL.rotation.x = THREE.MathUtils.lerp(rig.elbowL.rotation.x, -0.88, 0.3);
        rig.shoulderR.rotation.x = THREE.MathUtils.lerp(rig.shoulderR.rotation.x, -0.58, 0.28);
        rig.shoulderR.rotation.z = THREE.MathUtils.lerp(rig.shoulderR.rotation.z, 0.24, 0.28);
        rig.elbowR.rotation.x = THREE.MathUtils.lerp(rig.elbowR.rotation.x, -0.82, 0.28);
      } else if (isReloading && isCrossbow) {
        // Visible Crossbow Reload: reach across chest, draw string back, slot bolt onto track
        const rMax = Math.max(1, m.reloadMaxT || 34);
        const rProg = THREE.MathUtils.clamp(1 - (m.reloadT || 0) / rMax, 0, 1);
        const reach = rProg < 0.32 ? rProg / 0.32 : 1;
        const pullBack = rProg > 0.35 ? (rProg - 0.35) / 0.65 : 0;
        rig.body.rotation.y = THREE.MathUtils.lerp(rig.body.rotation.y, -0.18, 0.25);
        rig.shoulderR.rotation.x = THREE.MathUtils.lerp(rig.shoulderR.rotation.x, -0.82, 0.28);
        rig.shoulderR.rotation.z = THREE.MathUtils.lerp(rig.shoulderR.rotation.z, -0.16, 0.28);
        rig.elbowR.rotation.x = THREE.MathUtils.lerp(rig.elbowR.rotation.x, -0.72, 0.28);
        rig.shoulderL.rotation.x = THREE.MathUtils.lerp(rig.shoulderL.rotation.x, -0.96 + pullBack * 0.48, 0.28);
        rig.shoulderL.rotation.z = THREE.MathUtils.lerp(rig.shoulderL.rotation.z, 0.42 * reach, 0.28);
        rig.elbowL.rotation.x = THREE.MathUtils.lerp(rig.elbowL.rotation.x, -0.65 - pullBack * 0.58, 0.28);
      } else if (isResupplying && (m.resupplyPauseT || 0) > 0) {
        // Reaching into wooden rack quiver to replenish 4 bolts
        const grab = Math.sin(time * 16) * 0.28;
        rig.body.rotation.y = THREE.MathUtils.lerp(rig.body.rotation.y, 0.12 * grab, 0.24);
        rig.shoulderR.rotation.x = THREE.MathUtils.lerp(rig.shoulderR.rotation.x, -0.65 + grab, 0.28);
        rig.shoulderR.rotation.z = THREE.MathUtils.lerp(rig.shoulderR.rotation.z, 0.14, 0.28);
        rig.elbowR.rotation.x = THREE.MathUtils.lerp(rig.elbowR.rotation.x, -0.75, 0.28);
        rig.shoulderL.rotation.x = THREE.MathUtils.lerp(rig.shoulderL.rotation.x, -0.85 - grab, 0.28);
        rig.shoulderL.rotation.z = THREE.MathUtils.lerp(rig.shoulderL.rotation.z, -0.18, 0.28);
        rig.elbowL.rotation.x = THREE.MathUtils.lerp(rig.elbowL.rotation.x, -0.88, 0.28);
      } else if (isCasting && isCrossbow) {
        const aimLift = THREE.MathUtils.clamp(1 - (m.castingT || 0) / 14, 0, 1);
        rig.body.rotation.y = THREE.MathUtils.lerp(rig.body.rotation.y, -0.25 * aimLift, 0.3);
        rig.shoulderR.rotation.x = THREE.MathUtils.lerp(rig.shoulderR.rotation.x, -1.28 * aimLift - 0.18, 0.3);
        rig.shoulderR.rotation.z = THREE.MathUtils.lerp(rig.shoulderR.rotation.z, 0.05, 0.3);
        rig.elbowR.rotation.x = THREE.MathUtils.lerp(rig.elbowR.rotation.x, -0.28, 0.3);
        rig.shoulderL.rotation.x = THREE.MathUtils.lerp(rig.shoulderL.rotation.x, -1.08 * aimLift - 0.14, 0.3);
        rig.shoulderL.rotation.z = THREE.MathUtils.lerp(rig.shoulderL.rotation.z, -0.28, 0.3);
        rig.elbowL.rotation.x = THREE.MathUtils.lerp(rig.elbowL.rotation.x, -0.52, 0.3);
      } else if (isCasting && isBoneMage) {
        const castProg = THREE.MathUtils.clamp(1 - (m.castingT || 0) / 32, 0, 1);
        rig.body.rotation.y = THREE.MathUtils.lerp(rig.body.rotation.y, 0.18 * castProg, 0.22);
        rig.shoulderR.rotation.x = THREE.MathUtils.lerp(rig.shoulderR.rotation.x, -1.62 * castProg - 0.18, 0.22);
        rig.shoulderR.rotation.z = THREE.MathUtils.lerp(rig.shoulderR.rotation.z, 0.22, 0.22);
        rig.elbowR.rotation.x = THREE.MathUtils.lerp(rig.elbowR.rotation.x, -0.25, 0.22);
        rig.shoulderL.rotation.x = THREE.MathUtils.lerp(rig.shoulderL.rotation.x, -0.78 * castProg, 0.22);
        rig.shoulderL.rotation.z = THREE.MathUtils.lerp(rig.shoulderL.rotation.z, -0.35, 0.22);
        rig.elbowL.rotation.x = THREE.MathUtils.lerp(rig.elbowL.rotation.x, -0.45, 0.22);
      } else if (m.attackT > 0) {
        const dur = Math.max(1, m.attackDuration || 42);
        const p = THREE.MathUtils.clamp(1 - m.attackT / dur, 0, 1);
        const comboDir = m.comboStep === 2 ? -1 : 1;
        const heavyMult = isBerserker ? 1.18 : 1.0;

        let rShX = -0.10;
        let rShZ = 0.18;
        let rElX = -0.44;
        let torsoY = 0;

        if (p < 0.52) {
          const u = p / 0.52;
          const k = 1 - Math.pow(1 - u, 2);
          rShX = THREE.MathUtils.lerp(-0.10, -1.78 * heavyMult, k);
          rShZ = THREE.MathUtils.lerp(0.18, 0.56 * comboDir, k);
          rElX = THREE.MathUtils.lerp(-0.44, -1.16, k);
          torsoY = THREE.MathUtils.lerp(0, -0.52 * comboDir * heavyMult, k);
        } else if (p < 0.74) {
          const u = (p - 0.52) / 0.22;
          const s = u * u * (3 - 2 * u);
          rShX = THREE.MathUtils.lerp(-1.78 * heavyMult, 0.78, s);
          rShZ = THREE.MathUtils.lerp(0.56 * comboDir, -0.22 * comboDir, s);
          rElX = THREE.MathUtils.lerp(-1.16, -0.10, s);
          torsoY = THREE.MathUtils.lerp(-0.52 * comboDir * heavyMult, 0.52 * comboDir * heavyMult, s);
        } else {
          const u = (p - 0.74) / 0.26;
          const r = 1 - Math.pow(1 - u, 2);
          rShX = THREE.MathUtils.lerp(0.78, -0.10, r);
          rShZ = THREE.MathUtils.lerp(-0.22 * comboDir, 0.18, r);
          rElX = THREE.MathUtils.lerp(-0.10, -0.44, r);
          torsoY = THREE.MathUtils.lerp(0.52 * comboDir * heavyMult, 0, r);
        }

        rig.shoulderR.rotation.x = rShX;
        rig.shoulderR.rotation.z = rShZ;
        rig.elbowR.rotation.x = rElX;
        rig.body.rotation.y = torsoY;

        rig.shoulderL.rotation.x = THREE.MathUtils.lerp(rig.shoulderL.rotation.x, -0.45, 0.25);
        rig.shoulderL.rotation.z = THREE.MathUtils.lerp(rig.shoulderL.rotation.z, -0.22, 0.25);
        rig.elbowL.rotation.x = THREE.MathUtils.lerp(rig.elbowL.rotation.x, -0.72, 0.25);
      } else if (isWarning) {
        const breathWarn = Math.sin(time * 4.5 + m.bobPhase) * 0.05;
        rig.body.rotation.y = THREE.MathUtils.lerp(rig.body.rotation.y, 0.18, 0.2);
        rig.shoulderR.rotation.x = THREE.MathUtils.lerp(rig.shoulderR.rotation.x, (isCrossbow ? -0.58 : -0.84) + breathWarn, 0.22);
        rig.shoulderR.rotation.z = THREE.MathUtils.lerp(rig.shoulderR.rotation.z, 0.34, 0.2);
        rig.elbowR.rotation.x = THREE.MathUtils.lerp(rig.elbowR.rotation.x, -0.58, 0.22);
        rig.shoulderL.rotation.x = THREE.MathUtils.lerp(rig.shoulderL.rotation.x, -0.35, 0.22);
        rig.shoulderL.rotation.z = THREE.MathUtils.lerp(rig.shoulderL.rotation.z, -0.24, 0.2);
        rig.elbowL.rotation.x = THREE.MathUtils.lerp(rig.elbowL.rotation.x, -0.68, 0.22);
      } else {
        const skRArmWave = Math.sin(wc);
        const skLArmWave = Math.sin(wc + Math.PI);
        const skRElbowTarget = isCrossbow && !isResupplying
          ? -0.62
          : isBoneMage
            ? -0.48
            : -(0.14 + ((skRArmWave + 1) * 0.5) * 0.66) * mb - (0.34 + Math.sin(time * 1.6 + m.bobPhase) * 0.12) * (1 - mb);
        const skLElbowTarget = isCircling
          ? -0.74
          : -(0.18 + ((skLArmWave + 1) * 0.5) * 0.62) * mb - (0.40 + Math.sin(time * 1.6 + m.bobPhase + 1) * 0.10) * (1 - mb);

        rig.body.rotation.y = THREE.MathUtils.lerp(rig.body.rotation.y, isCircling ? -m.orbitDir * 0.22 : 0, 0.2);
        rig.shoulderR.rotation.x = THREE.MathUtils.lerp(
          rig.shoulderR.rotation.x,
          isCrossbow && !isResupplying ? -0.52 - skRArmWave * 0.12 * mb : (isCircling ? -0.32 - skRArmWave * 0.25 * mb : -skRArmWave * 0.48 * mb - 0.08),
          0.22
        );
        rig.shoulderR.rotation.z = THREE.MathUtils.lerp(rig.shoulderR.rotation.z, 0.19, 0.2);
        rig.elbowR.rotation.x = THREE.MathUtils.lerp(rig.elbowR.rotation.x, skRElbowTarget, 0.22);

        rig.shoulderL.rotation.x = THREE.MathUtils.lerp(rig.shoulderL.rotation.x, isCircling ? -0.46 : -skLArmWave * 0.45 * mb - 0.12, 0.22);
        rig.shoulderL.rotation.z = THREE.MathUtils.lerp(rig.shoulderL.rotation.z, isCircling ? -0.14 : -0.19, 0.2);
        rig.elbowL.rotation.x = THREE.MathUtils.lerp(rig.elbowL.rotation.x, skLElbowTarget, 0.22);
      }

      // Ward Ring barrier pulse when blocking, healing, or charging repulse/counter-shot
      const isMinionHealing = (m.healChannelT || 0) > 0 || m.aiTacticState === 'healing';
      const isMinionTelegraph = (m.repulseTelegraphT || 0) > 0 || (m.precastTelegraphT || 0) > 0;
      if (rig.wardRing) {
        const wMat = rig.wardRing.material as THREE.MeshBasicMaterial;
        if (wMat.userData.origColor === undefined) {
          wMat.userData.origColor = wMat.color.getHex();
        }
        if ((m.repulseTelegraphT || 0) > 0 && !isStaggered) {
          wMat.color.setHex(0xf59e0b);
          rig.wardRing.visible = true;
          rig.wardRing.rotation.z += 0.14;
          const pulse = 1.15 + Math.sin(time * 22) * 0.12;
          rig.wardRing.scale.set(pulse, pulse, 1);
          wMat.opacity = THREE.MathUtils.lerp(wMat.opacity, 0.85, 0.4);
        } else if (isMinionHealing && !isStaggered) {
          wMat.color.setHex(0x22c55e);
          rig.wardRing.visible = true;
          rig.wardRing.rotation.z -= 0.05;
          const pulse = 1.05 + Math.sin(time * 8) * 0.08;
          rig.wardRing.scale.set(pulse, pulse, 1);
          wMat.opacity = THREE.MathUtils.lerp(wMat.opacity, 0.75, 0.35);
        } else if (isBlocking && !isStaggered) {
          wMat.color.setHex(wMat.userData.origColor);
          rig.wardRing.visible = true;
          rig.wardRing.rotation.z += 0.06;
          const pulse = 0.96 + Math.sin(time * 14) * 0.06;
          rig.wardRing.scale.set(pulse, pulse, 1);
          wMat.opacity = THREE.MathUtils.lerp(wMat.opacity, 0.68, 0.35);
        } else if (isMinionTelegraph && !isStaggered) {
          wMat.color.setHex(0x38bdf8);
          rig.wardRing.visible = true;
          rig.wardRing.rotation.z += 0.1;
          const pulse = 0.92 + Math.sin(time * 18) * 0.08;
          rig.wardRing.scale.set(pulse, pulse, 1);
          wMat.opacity = THREE.MathUtils.lerp(wMat.opacity, 0.55, 0.35);
        } else {
          wMat.opacity = THREE.MathUtils.lerp(wMat.opacity, 0, 0.35);
          if (wMat.opacity < 0.03) rig.wardRing.visible = false;
        }
      }

      // Hurt stagger, guard-break recoil & dodge lean (preserve crawl/rise pitch while emerging)
      if (!isEmerging) {
        if (isStaggered) {
          rig.body.rotation.x = THREE.MathUtils.lerp(rig.body.rotation.x, -0.36, 0.32);
          rig.root.rotation.z = THREE.MathUtils.lerp(rig.root.rotation.z, Math.sin(time * 15) * 0.12, 0.3);
        } else if (m.hurtT > 0) {
          rig.body.rotation.x = THREE.MathUtils.lerp(rig.body.rotation.x, -0.34, 0.4);
          rig.root.rotation.z = (Math.random() - 0.5) * 0.22;
        } else if (isDodging) {
          rig.body.rotation.x = THREE.MathUtils.lerp(rig.body.rotation.x, 0.16, 0.3);
          rig.root.rotation.z = THREE.MathUtils.lerp(rig.root.rotation.z, (m.lastDodgeDir || 1) * 0.18, 0.3);
        } else {
          const targetPitch = isWarning ? -0.14 : isBlocking ? 0.12 : 0.07 * mb;
          rig.body.rotation.x = THREE.MathUtils.lerp(rig.body.rotation.x, targetPitch, 0.2);
          rig.root.rotation.z = THREE.MathUtils.lerp(rig.root.rotation.z, 0, 0.25);
        }
      }

      // Bone Mage orbiting shoulder rune crystals & necro-staff soul crystal pulse
      if (rig.staffCrystal) {
        rig.staffCrystal.rotation.y += isMinionTelegraph ? 0.12 : 0.04;
        const cMat = rig.staffCrystal.material as THREE.MeshStandardMaterial;
        if (cMat && cMat.emissiveIntensity !== undefined) {
          cMat.emissiveIntensity = (isCasting || isMinionTelegraph || isMinionHealing ? 2.6 : 1.0) + Math.sin(time * 5 + m.bobPhase) * 0.3;
        }
      }
      if (rig.spellOrbitals) {
        for (let oi = 0; oi < rig.spellOrbitals.length; oi++) {
          const orb = rig.spellOrbitals[oi];
          orb.rotation.y += 0.05;
          orb.position.y = 0.55 + Math.sin(time * 3.2 + m.bobPhase + oi * Math.PI) * 0.09;
        }
      }

      // Weapon blade telegraph gleam during Gothic/Skyrim windup
      if (rig.weaponBladeMat) {
        const atkDur = Math.max(1, m.attackDuration || 42);
        const atkProg = m.attackT > 0 ? THREE.MathUtils.clamp(1 - m.attackT / atkDur, 0, 1) : 1;
        const targetBladeGlow = m.attackT > 0 && atkProg < 0.56 ? 0.9 + (atkProg / 0.56) * 2.1 : 0;
        rig.weaponBladeMat.emissiveIntensity = THREE.MathUtils.lerp(
          rig.weaponBladeMat.emissiveIntensity,
          targetBladeGlow,
          0.35
        );
      }

      // Eye embers
      const emberPulse = (isCasting || isBlocking ? 1.15 : 0.5) + Math.sin(time * 8 + m.bobPhase) * 0.2;
      for (const flame of rig.eyeFlames) {
        const mat = flame.material as THREE.MeshStandardMaterial;
        if (mat && mat.emissiveIntensity !== undefined) {
          mat.emissiveIntensity = emberPulse;
        }
      }
    }

    // Recycle killed/despawned skeletons back into pool & shatter into falling bones & gear on stones
    for (const [id, rig] of this.activeSkeletons.entries()) {
      if (!activeIds.has(id)) {
        if (!this.isMenuVista && !this.suppressShatterOnClear) {
          const pPos = this.playerRig ? this.playerRig.root.position : new THREE.Vector3(0, 0, 0);
          const impulse = new THREE.Vector3().subVectors(rig.root.position, pPos);
          impulse.y = 0;
          if (impulse.lengthSq() > 0.001) impulse.normalize();
          else impulse.set(1, 0, 0);
          this.spawnSkeletonShatter(rig.root.position, rig.variant, impulse);
        }
        rig.root.visible = false;
        this.scene.remove(rig.root);
        this.activeSkeletons.delete(id);
        const list = this.skeletonFreePools.get(rig.variant) || [];
        list.push(rig);
        this.skeletonFreePools.set(rig.variant, list);
      }
    }
    this.suppressShatterOnClear = false;
  }

  private ensureDebrisAssets() {
    if (this.debrisAssets) return this.debrisAssets;
    this.debrisAssets = {
      boneMat: new THREE.MeshStandardMaterial({ color: 0xd8cfb8, roughness: 0.74, metalness: 0.06 }),
      darkBoneMat: new THREE.MeshStandardMaterial({ color: 0x7c7262, roughness: 0.84, metalness: 0.08 }),
      ironMat: new THREE.MeshStandardMaterial({ color: 0x4b4744, metalness: 0.82, roughness: 0.42 }),
      steelMat: new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.88, roughness: 0.28 }),
      woodMat: new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.90, metalness: 0.04 }),
      brassMat: new THREE.MeshStandardMaterial({ color: 0xb4822c, metalness: 0.86, roughness: 0.28 }),
      necroClothMat: new THREE.MeshStandardMaterial({ color: 0x1e132d, roughness: 0.92, metalness: 0.03, side: THREE.DoubleSide }),
      fletchMat: new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.85 }),
      arcaneMat: new THREE.MeshStandardMaterial({ color: 0xc084fc, emissive: 0x9333ea, emissiveIntensity: 1.8, roughness: 0.2 }),
      crimsonMat: new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xb91c1c, emissiveIntensity: 2.0, roughness: 0.2 }),
      skullGeo: new THREE.SphereGeometry(0.24, 10, 8),
      jawGeo: new THREE.BoxGeometry(0.22, 0.14, 0.22),
      ribGeo: new THREE.CylinderGeometry(0.26, 0.22, 0.56, 8),
      longBoneGeo: new THREE.CylinderGeometry(0.055, 0.05, 0.78, 7),
      jointKnobGeo: new THREE.SphereGeometry(0.075, 6, 6),
      swordBladeGeo: new THREE.BoxGeometry(0.09, 1.25, 0.03),
      shieldGeo: new THREE.CylinderGeometry(0.42, 0.42, 0.07, 14),
      axeShaftGeo: new THREE.CylinderGeometry(0.045, 0.05, 1.55, 7),
      axeHeadGeo: new THREE.BoxGeometry(0.46, 0.34, 0.07),
      helmGeo: new THREE.SphereGeometry(0.27, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62),
      crossbowBodyGeo: new THREE.BoxGeometry(0.11, 0.12, 1.1),
      xbowProdGeo: new THREE.BoxGeometry(0.95, 0.06, 0.08),
      quiverGeo: new THREE.CylinderGeometry(0.11, 0.09, 0.65, 8),
      swordGuardGeo: new THREE.BoxGeometry(0.32, 0.06, 0.07),
      staffOrbGeo: new THREE.OctahedronGeometry(0.16, 0),
      shardGeo: new THREE.TetrahedronGeometry(0.22, 0)
    };
    return this.debrisAssets;
  }

  private addDebrisPiece(
    mesh: THREE.Object3D,
    startX: number,
    startY: number,
    startZ: number,
    vx: number,
    vy: number,
    vz: number,
    restY: number,
    flatOnSettle: boolean,
    lifeMin = 15.5,
    lifeSpan = 4.0
  ) {
    mesh.position.set(startX, startY, startZ);
    mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
    this.debrisGroup.add(mesh);
    this.debrisPieces.push({
      mesh,
      vx,
      vy,
      vz,
      rx: (Math.random() - 0.5) * 0.28,
      ry: (Math.random() - 0.5) * 0.28,
      rz: (Math.random() - 0.5) * 0.28,
      restY,
      settled: false,
      age: 0,
      life: lifeMin + Math.random() * lifeSpan,
      flatOnSettle,
      baseScale: 1
    });
  }

  private makeLongBoneMesh(a: ReturnType<ThreeBattleScene['ensureDebrisAssets']>): THREE.Group {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(a.longBoneGeo, a.boneMat);
    shaft.castShadow = true;
    g.add(shaft);
    const k1 = new THREE.Mesh(a.jointKnobGeo, a.boneMat);
    k1.position.y = 0.38;
    g.add(k1);
    const k2 = new THREE.Mesh(a.jointKnobGeo, a.boneMat);
    k2.position.y = -0.38;
    g.add(k2);
    return g;
  }

  private spawnSkeletonShatter(origin: THREE.Vector3, variant: SkeletonVariant, impulse: THREE.Vector3) {
    const a = this.ensureDebrisAssets();
    const baseY = origin.y;
    Sound.boneShatter();
    this.spawnShockwave(new THREE.Vector3(origin.x, baseY + 0.25, origin.z), variant === 'skeleton_mage' ? 0xc084fc : 0xcbd5e1, 4.8);

    const scatter = (speed: number, push = 0.08) => ({
      vx: (Math.random() - 0.5) * speed + impulse.x * push,
      vy: 0.14 + Math.random() * 0.16,
      vz: (Math.random() - 0.5) * speed + impulse.z * push
    });

    // 1. Skull with mandible
    const skullGrp = new THREE.Group();
    const cranium = new THREE.Mesh(a.skullGeo, a.boneMat);
    cranium.castShadow = true;
    skullGrp.add(cranium);
    const jaw = new THREE.Mesh(a.jawGeo, a.darkBoneMat);
    jaw.position.set(0, -0.14, 0.06);
    skullGrp.add(jaw);
    const sv = scatter(0.18, 0.11);
    this.addDebrisPiece(skullGrp, origin.x, baseY + 3.0, origin.z, sv.vx, sv.vy + 0.05, sv.vz, 0.21, false);

    // 2. Ribcage / torso spine cluster
    const rib = new THREE.Mesh(a.ribGeo, a.darkBoneMat);
    rib.castShadow = true;
    const rv = scatter(0.14, 0.09);
    this.addDebrisPiece(rib, origin.x, baseY + 2.05, origin.z, rv.vx, rv.vy, rv.vz, 0.22, true);

    // 3. Four scattered arm & leg long bones
    for (let i = 0; i < 4; i++) {
      const bone = this.makeLongBoneMesh(a);
      const bv = scatter(0.22, 0.10);
      this.addDebrisPiece(
        bone,
        origin.x + (Math.random() - 0.5) * 0.5,
        baseY + 1.1 + i * 0.32,
        origin.z + (Math.random() - 0.5) * 0.5,
        bv.vx,
        bv.vy,
        bv.vz,
        0.09,
        true
      );
    }

    // 4. Variant-specific dropped weapons & armor onto the arena stones
    if (variant === 'skeleton_berserker') {
      const axeGrp = new THREE.Group();
      const shaft = new THREE.Mesh(a.axeShaftGeo, a.woodMat);
      shaft.castShadow = true;
      axeGrp.add(shaft);
      const head = new THREE.Mesh(a.axeHeadGeo, a.ironMat);
      head.position.y = 0.55;
      head.castShadow = true;
      axeGrp.add(head);
      const av = scatter(0.20, 0.12);
      this.addDebrisPiece(axeGrp, origin.x + 0.4, 2.2, origin.z, av.vx, av.vy + 0.04, av.vz, 0.10, true);

      const helm = new THREE.Mesh(a.helmGeo, a.ironMat);
      helm.castShadow = true;
      const hv = scatter(0.22, 0.12);
      this.addDebrisPiece(helm, origin.x, 3.2, origin.z, hv.vx, hv.vy + 0.07, hv.vz, 0.18, false);
    } else if (variant === 'skeleton_crossbow') {
      const xbowGrp = new THREE.Group();
      const stock = new THREE.Mesh(a.crossbowBodyGeo, a.woodMat);
      stock.castShadow = true;
      xbowGrp.add(stock);
      const prod = new THREE.Mesh(a.xbowProdGeo, a.steelMat);
      prod.position.z = 0.42;
      xbowGrp.add(prod);
      const xv = scatter(0.20, 0.11);
      this.addDebrisPiece(xbowGrp, origin.x + 0.35, 2.1, origin.z, xv.vx, xv.vy + 0.03, xv.vz, 0.11, true);

      const quiver = new THREE.Mesh(a.quiverGeo, a.fletchMat);
      quiver.castShadow = true;
      const qv = scatter(0.18, 0.08);
      this.addDebrisPiece(quiver, origin.x - 0.2, 2.1, origin.z, qv.vx, qv.vy, qv.vz, 0.11, true);
    } else if (variant === 'skeleton_mage') {
      const staffGrp = new THREE.Group();
      const rod = new THREE.Mesh(a.axeShaftGeo, a.woodMat);
      rod.castShadow = true;
      staffGrp.add(rod);
      const crystal = new THREE.Mesh(a.staffOrbGeo, a.arcaneMat);
      crystal.position.y = 0.82;
      staffGrp.add(crystal);
      const mv = scatter(0.18, 0.10);
      this.addDebrisPiece(staffGrp, origin.x + 0.3, 2.3, origin.z, mv.vx, mv.vy + 0.04, mv.vz, 0.11, true);

      const shroud = new THREE.Mesh(a.helmGeo, a.necroClothMat);
      const shv = scatter(0.16, 0.08);
      this.addDebrisPiece(shroud, origin.x, 2.9, origin.z, shv.vx, shv.vy, shv.vz, 0.14, true);
    } else {
      // Warrior & Guard: Iron Broadsword + Shield (plus helm for Guard)
      const swordGrp = new THREE.Group();
      const blade = new THREE.Mesh(a.swordBladeGeo, a.steelMat);
      blade.castShadow = true;
      swordGrp.add(blade);
      const guard = new THREE.Mesh(a.swordGuardGeo, a.brassMat);
      guard.position.y = -0.45;
      swordGrp.add(guard);
      const wv = scatter(0.22, 0.11);
      this.addDebrisPiece(swordGrp, origin.x + 0.35, 2.0, origin.z, wv.vx, wv.vy + 0.04, wv.vz, 0.07, true);

      const shield = new THREE.Mesh(a.shieldGeo, variant === 'skeleton_guard' ? a.ironMat : a.woodMat);
      shield.castShadow = true;
      const shv = scatter(0.20, 0.10);
      this.addDebrisPiece(shield, origin.x - 0.35, 1.9, origin.z, shv.vx, shv.vy, shv.vz, 0.06, true);

      if (variant === 'skeleton_guard') {
        const helm = new THREE.Mesh(a.helmGeo, a.ironMat);
        helm.castShadow = true;
        const hv = scatter(0.21, 0.11);
        this.addDebrisPiece(helm, origin.x, 3.1, origin.z, hv.vx, hv.vy + 0.06, hv.vz, 0.18, false);
      }
    }
  }

  private spawnMageDeathBurst(origin: THREE.Vector3, isBoss: boolean) {
    const a = this.ensureDebrisAssets();
    const mat = isBoss ? a.crimsonMat : a.arcaneMat;
    const count = isBoss ? 14 : 10;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 0.14 + Math.random() * 0.22;
      const shard = new THREE.Mesh(a.shardGeo, mat);
      this.addDebrisPiece(
        shard,
        origin.x,
        origin.y + (Math.random() - 0.5) * 0.8,
        origin.z,
        Math.cos(ang) * spd,
        0.18 + Math.random() * 0.22,
        Math.sin(ang) * spd,
        0.14,
        false,
        4.5,
        2.5
      );
    }
  }

  private syncArenaInteractiveFeatures(eng: GameEngine, time: number) {
    // 1. Stepped Altar Central Rune Pulse & Hovering Grimoire Page-Turn Animation
    if (this.altarVisual) {
      this.altarVisual.runeMat.opacity = 0.42 + Math.sin(time * 2.4) * 0.14;
      this.altarVisual.innerMat.opacity = 0.32 + Math.cos(time * 3.1) * 0.12;
      this.altarVisual.sigilSprite.material.opacity = 0.36 + Math.sin(time * 2.0) * 0.12;
    }
    if (this.altarLectern) {
      const bookVisible = !eng.altarGrimoireClaimedThisBattle;
      this.altarLectern.grimoireGroup.visible = bookVisible;
      this.altarLectern.bookLight.intensity = bookVisible ? (1.6 + Math.sin(time * 3.5) * 0.4) : 0;

      if (bookVisible) {
        const hoverY = 2.58 + Math.sin(time * 2.1) * 0.11;
        this.altarLectern.grimoireGroup.position.y = hoverY;
        this.altarLectern.grimoireGroup.rotation.z = Math.sin(time * 1.3) * 0.04;

        // Smooth continuous staggered page-turning arcing over the spine (0.18 -> PI - 0.18)
        const cycle1 = (time * 0.55) % 1;
        const ease1 = 0.5 - 0.5 * Math.cos(Math.min(1, cycle1 / 0.92) * Math.PI);
        this.altarLectern.turningPage1.rotation.z = 0.18 + ease1 * (Math.PI - 0.36);
        this.altarLectern.turningPage1.visible = cycle1 < 0.94;

        const cycle2 = (time * 0.55 + 0.5) % 1;
        const ease2 = 0.5 - 0.5 * Math.cos(Math.min(1, cycle2 / 0.92) * Math.PI);
        this.altarLectern.turningPage2.rotation.z = 0.18 + ease2 * (Math.PI - 0.36);
        this.altarLectern.turningPage2.visible = cycle2 < 0.94;

        this.altarLectern.runeRingMesh.rotation.z = time * 1.15;
        (this.altarLectern.runeRingMesh.material as THREE.MeshBasicMaterial).opacity =
          0.48 + Math.sin(time * 3.2) * 0.2;
        const haloOpacity = eng.nearAltarGrimoire ? 0.85 : 0.45 + Math.sin(time * 2.5) * 0.15;
        (this.altarLectern.haloSprite.material as THREE.SpriteMaterial).opacity = haloOpacity;
        const haloScale = eng.nearAltarGrimoire ? 3.1 : 2.35 + Math.sin(time * 2.2) * 0.2;
        this.altarLectern.haloSprite.scale.set(haloScale, haloScale, 1);
      }
    }

    // 2. Physical Sarcophagus Lids sliding open when skeletons awaken & rise
    const pending = eng.pendingPortalSpawn;
    const activeMinions = eng.enemyMinions || [];
    for (const lidVis of this.tombSpawnLids) {
      const isPending = pending && pending.portalId === lidVis.id;
      const hasEmergingNearby = activeMinions.some(
        (m) =>
          (m.spawnEmergenceT || 0) > 0 &&
          m.spawnSourceKind === 'tomb' &&
          Math.hypot(m.x3d - lidVis.x, m.z3d - lidVis.z) < 4.5
      );
      const targetSlide = isPending || hasEmergingNearby ? 1 : 0;
      lidVis.slide = THREE.MathUtils.lerp(lidVis.slide, targetSlide, targetSlide > lidVis.slide ? 0.08 : 0.04);
      lidVis.lidGroup.position.x = lidVis.slide * 1.65;
      lidVis.lidGroup.position.z = lidVis.slide * 0.45;
      lidVis.lidGroup.rotation.y = lidVis.slide * 0.22;
    }

    // 3. Interactive Timed Floor Rune & Flame-Spike Traps
    const trapStates = eng.arenaTraps || [];
    for (const tVis of this.floorTrapVisuals) {
      const state = trapStates.find((t) => t.id === tVis.id);
      if (!state) continue;

      if (state.state === 'arming') {
        const blink = 0.5 + 0.5 * Math.sin(time * 18);
        tVis.runeMat.emissive.setHex(0xf59e0b);
        tVis.runeMat.emissiveIntensity = 1.6 + blink * 2.2;
        tVis.spikeCluster.position.y = -0.52 + Math.sin(time * 36) * 0.05;
        tVis.flameCluster.visible = false;
        (tVis.flareSprite.material as THREE.SpriteMaterial).opacity = 0.35 + blink * 0.35;
        (tVis.flareSprite.material as THREE.SpriteMaterial).color.setHex(0xf59e0b);
      } else if (state.state === 'active') {
        tVis.runeMat.emissive.setHex(0xef4444);
        tVis.runeMat.emissiveIntensity = 3.8;
        tVis.spikeCluster.position.y = THREE.MathUtils.lerp(tVis.spikeCluster.position.y, 0.52, 0.45);
        tVis.flameCluster.visible = true;
        const jetY = 1.1 + Math.sin(time * 28 + tVis.id) * 0.25;
        tVis.flameCluster.scale.set(1, jetY, 1);
        tVis.flameCluster.rotation.y = time * 4.5;
        (tVis.flareSprite.material as THREE.SpriteMaterial).opacity = 0.85;
        (tVis.flareSprite.material as THREE.SpriteMaterial).color.setHex(0xf97316);
      } else if (state.state === 'cooldown') {
        tVis.runeMat.emissive.setHex(0x7c2d12);
        tVis.runeMat.emissiveIntensity = 0.55;
        tVis.spikeCluster.position.y = THREE.MathUtils.lerp(tVis.spikeCluster.position.y, -0.85, 0.22);
        tVis.flameCluster.visible = false;
        (tVis.flareSprite.material as THREE.SpriteMaterial).opacity = 0.1;
      } else {
        tVis.runeMat.emissive.setHex(0xd97706);
        tVis.runeMat.emissiveIntensity = 0.18 + Math.sin(time * 2 + tVis.id) * 0.08;
        tVis.spikeCluster.position.y = THREE.MathUtils.lerp(tVis.spikeCluster.position.y, -0.85, 0.2);
        tVis.flameCluster.visible = false;
        (tVis.flareSprite.material as THREE.SpriteMaterial).opacity = 0.06;
      }
    }

    // 4. Explosive Alchemical Powder Barrels
    const barrels = eng.explosiveBarrels || [];
    for (const bVis of this.explosiveBarrelVisuals) {
      const st = barrels.find((b) => b.id === bVis.id);
      const alive = st ? !st.destroyed : true;
      bVis.group.visible = alive;
      if (alive) {
        bVis.fuseMesh.rotation.y = time * 3.2 + bVis.id;
        const fuseMat = bVis.fuseMesh.material as THREE.MeshStandardMaterial;
        fuseMat.emissiveIntensity = 1.8 + Math.sin(time * 12 + bVis.id) * 0.8;
        (bVis.flareSprite.material as THREE.SpriteMaterial).opacity = 0.45 + Math.sin(time * 10 + bVis.id) * 0.2;
      }
    }

    // 5. Consume Engine Impact Events (stone sparks, barrel blasts, trap eruptions, portal bursts)
    if (eng.impactEvents && eng.impactEvents.length > 0 && !this.isMenuVista) {
      const a = this.ensureDebrisAssets();
      while (eng.impactEvents.length > 0) {
        const ev = eng.impactEvents.shift()!;
        const colNum = new THREE.Color(ev.color).getHex();
        if (ev.kind === 'stone') {
          this.spawnShockwave(new THREE.Vector3(ev.x, ev.y, ev.z), colNum, 2.2);
          for (let k = 0; k < 4; k++) {
            const ang = Math.random() * Math.PI * 2;
            const shard = new THREE.Mesh(a.shardGeo, a.darkBoneMat);
            this.addDebrisPiece(
              shard,
              ev.x,
              ev.y,
              ev.z,
              Math.cos(ang) * 0.12,
              0.08 + Math.random() * 0.1,
              Math.sin(ang) * 0.12,
              0.08,
              false,
              0.9,
              0.4
            );
          }
        } else if (ev.kind === 'barrel') {
          const rad = ev.radius || 11.5;
          this.spawnShockwave(new THREE.Vector3(ev.x, ev.y, ev.z), 0xf97316, rad);
          this.spawnShockwave(new THREE.Vector3(ev.x, ev.y + 0.6, ev.z), 0xef4444, rad * 0.62);
          this.spawnFloatingText(t('sceneExplosionFloat'), new THREE.Vector3(ev.x, ev.y + 3.2, ev.z), '#fb923c');
          for (let k = 0; k < 10; k++) {
            const ang = (k / 10) * Math.PI * 2 + Math.random() * 0.3;
            const spd = 0.16 + Math.random() * 0.18;
            const piece = new THREE.Mesh(a.shardGeo, k % 2 === 0 ? a.crimsonMat : a.woodMat);
            this.addDebrisPiece(
              piece,
              ev.x,
              ev.y + 0.6,
              ev.z,
              Math.cos(ang) * spd,
              0.18 + Math.random() * 0.18,
              Math.sin(ang) * spd,
              0.10,
              false,
              3.5,
              1.5
            );
          }
        } else if (ev.kind === 'trap') {
          this.spawnShockwave(new THREE.Vector3(ev.x, ev.y, ev.z), 0xf97316, (ev.radius || 3.5) * 1.45);
        } else if (ev.kind === 'rubble_crumble') {
          this.spawnShockwave(new THREE.Vector3(ev.x, ev.y, ev.z), colNum || 0x78716c, ev.radius || 3.6);
          for (let k = 0; k < 6; k++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 0.08 + Math.random() * 0.11;
            const shard = new THREE.Mesh(a.shardGeo, a.darkBoneMat);
            this.addDebrisPiece(
              shard,
              ev.x + (Math.random() - 0.5) * 1.4,
              ev.y + 0.7,
              ev.z + (Math.random() - 0.5) * 1.4,
              Math.cos(ang) * spd,
              0.08 + Math.random() * 0.12,
              Math.sin(ang) * spd,
              0.09,
              false,
              2.2,
              1.0
            );
          }
        } else if (ev.kind === 'grimoire') {
          const rad = ev.radius || 7.5;
          this.spawnShockwave(new THREE.Vector3(ev.x, ev.y, ev.z), 0xfbbf24, rad);
          this.spawnShockwave(new THREE.Vector3(ev.x, ev.y + 0.6, ev.z), 0x38bdf8, rad * 0.65);
          this.spawnFloatingText(t('sceneGrimoireFloat'), new THREE.Vector3(ev.x, ev.y + 2.8, ev.z), '#fbbf24');
        } else if (ev.kind === 'repulse') {
          const rad = ev.radius || 8.5;
          this.spawnShockwave(new THREE.Vector3(ev.x, ev.y, ev.z), colNum || 0xf59e0b, rad);
          this.spawnShockwave(new THREE.Vector3(ev.x, ev.y + 0.5, ev.z), 0xef4444, rad * 0.62);
        } else if (ev.kind === 'deflect') {
          this.spawnShockwave(new THREE.Vector3(ev.x, ev.y, ev.z), colNum || 0xfbbf24, ev.radius || 3.2);
          this.spawnShockwave(new THREE.Vector3(ev.x, ev.y + 0.2, ev.z), 0xffffff, (ev.radius || 3.2) * 0.55);
        } else if (ev.kind === 'heal_tick') {
          this.spawnShockwave(new THREE.Vector3(ev.x, ev.y, ev.z), 0x22c55e, ev.radius || 2.8);
          this.spawnShockwave(new THREE.Vector3(ev.x, ev.y + 0.8, ev.z), 0x86efac, (ev.radius || 2.8) * 0.65);
        } else if (ev.kind === 'heal_break') {
          this.spawnShockwave(new THREE.Vector3(ev.x, ev.y, ev.z), 0xef4444, ev.radius || 4.0);
          this.spawnShockwave(new THREE.Vector3(ev.x, ev.y + 0.4, ev.z), 0xfbbf24, (ev.radius || 4.0) * 0.6);
          for (let k = 0; k < 4; k++) {
            const ang = (k / 4) * Math.PI * 2 + Math.random() * 0.4;
            const piece = new THREE.Mesh(a.shardGeo, a.crimsonMat);
            this.addDebrisPiece(
              piece,
              ev.x,
              ev.y + 0.6,
              ev.z,
              Math.cos(ang) * 0.14,
              0.12 + Math.random() * 0.12,
              Math.sin(ang) * 0.14,
              0.08,
              false,
              1.1,
              0.5
            );
          }
        } else if (ev.kind === 'telegraph') {
          this.spawnShockwave(new THREE.Vector3(ev.x, ev.y, ev.z), colNum || 0x38bdf8, ev.radius || 3.2);
        } else if (ev.kind === 'ammo_pickup') {
          this.spawnShockwave(new THREE.Vector3(ev.x, ev.y, ev.z), 0x38bdf8, ev.radius || 3.0);
          this.spawnShockwave(new THREE.Vector3(ev.x, ev.y + 0.4, ev.z), 0xfbbf24, (ev.radius || 3.0) * 0.6);
        } else if (ev.kind === 'melee_clash' || ev.kind === 'sparks') {
          this.spawnSparks(ev.x, ev.y, ev.z, colNum || 0xfde047, ev.kind === 'melee_clash' ? 16 : 10);
          if (ev.kind === 'melee_clash') {
            this.spawnShockwave(new THREE.Vector3(ev.x, ev.y, ev.z), colNum || 0xfde047, ev.radius || 2.6);
          }
        } else if (ev.kind === 'wall_slam') {
          this.spawnShockwave(new THREE.Vector3(ev.x, ev.y, ev.z), 0xf59e0b, ev.radius || 3.4);
          this.spawnSparks(ev.x, ev.y + 0.6, ev.z, 0xfde047, 14);
          for (let k = 0; k < 6; k++) {
            const ang = Math.random() * Math.PI * 2;
            const shard = new THREE.Mesh(a.shardGeo, a.darkBoneMat);
            this.addDebrisPiece(
              shard,
              ev.x,
              ev.y + 0.8,
              ev.z,
              Math.cos(ang) * 0.14,
              0.10 + Math.random() * 0.14,
              Math.sin(ang) * 0.14,
              0.08,
              false,
              1.4,
              0.6
            );
          }
        } else if (ev.kind === 'enlightenment') {
          this.spawnShockwave(new THREE.Vector3(ev.x, ev.y + 0.25, ev.z), 0xfde047, ev.radius || 6.5);
          this.spawnShockwave(new THREE.Vector3(ev.x, ev.y + 0.9, ev.z), 0x38bdf8, (ev.radius || 6.5) * 0.72);
          this.spawnSparks(ev.x, ev.y + 2.4, ev.z, 0xfde047, 22);
        } else if (ev.kind === 'water_heal') {
          this.spawnShockwave(new THREE.Vector3(ev.x, ev.y, ev.z), 0x38bdf8, ev.radius || 2.8);
        } else if (ev.kind === 'drop_pickup') {
          this.spawnShockwave(new THREE.Vector3(ev.x, ev.y, ev.z), colNum || 0xfbbf24, ev.radius || 2.8);
          this.spawnSparks(ev.x, ev.y + 0.4, ev.z, colNum || 0xfbbf24, 12);
        } else if (ev.kind === 'gate_slam') {
          this.spawnShockwave(new THREE.Vector3(ev.x, 0.35, ev.z), 0xfbbf24, ev.radius || 10);
          this.spawnSparks(ev.x, 2.2, ev.z, 0xfde047, 20);
          this.isGateOpen = true;
          for (let k = 0; k < 8; k++) {
            const ang = (k / 8) * Math.PI * 2;
            const shard = new THREE.Mesh(a.shardGeo, a.darkBoneMat);
            this.addDebrisPiece(
              shard,
              ev.x + Math.cos(ang) * 2.5,
              0.5,
              ev.z + Math.sin(ang) * 1.4,
              Math.cos(ang) * 0.16,
              0.12 + Math.random() * 0.12,
              Math.sin(ang) * 0.16,
              0.08,
              false,
              1.8,
              0.7
            );
          }
        } else if (ev.kind === 'tomb_open') {
          this.mainTombOpen = true;
          this.mainTombSpiritStartTime = time;
          this.mainTombSpiritDone = false;
          this.spawnShockwave(new THREE.Vector3(ev.x, 0.5, ev.z), 0xfde047, ev.radius || 7.5);
          this.spawnShockwave(new THREE.Vector3(ev.x, 1.6, ev.z), 0x67e8f9, (ev.radius || 7.5) * 0.72);
          this.spawnSparks(ev.x, 2.8, ev.z, 0xfde047, 28);
          this.spawnSparks(ev.x, 4.2, ev.z, 0x67e8f9, 18);
        }
      }
    } else if (eng.impactEvents && eng.impactEvents.length > 0) {
      eng.impactEvents.length = 0;
    }

    // 6. Animate River/Water Surface, Grand Main Tomb Lid + Light Beam + Guardian Spirit, Wildlife, Mage NPCs, and Enlightenment Light Beam
    if (this.waterSurfaceMesh) {
      const wMat = this.waterSurfaceMesh.material as THREE.MeshStandardMaterial;
      wMat.emissiveIntensity = 0.36 + Math.sin(time * 2.2) * 0.12;
      this.waterSurfaceMesh.position.y = (this.currentStage >= 5 ? -0.34 : 0.12) + Math.sin(time * 1.8) * 0.03;
    }

    if (this.mainTombLidMesh) {
      this.mainTombOpen = Boolean(eng.mainTombOpenedThisRoom || this.mainTombOpen);
      const targetSlide = this.mainTombOpen ? 1 : 0;
      this.mainTombLidSlide = THREE.MathUtils.lerp(this.mainTombLidSlide, targetSlide, 0.09);
      this.mainTombLidMesh.position.set(this.mainTombLidSlide * 2.45, 2.38 - this.mainTombLidSlide * 0.32, 0);
      this.mainTombLidMesh.rotation.z = -this.mainTombLidSlide * 0.38;
      if (this.mainTombGlowSprite) {
        this.mainTombGlowSprite.visible = !this.mainTombOpen;
        if (!this.mainTombOpen) {
          const s = 4.2 + Math.sin(time * 3.1) * 0.45;
          this.mainTombGlowSprite.scale.set(s, s, 1);
        }
      }
      if (this.mainTombInteriorMat) {
        this.mainTombInteriorMat.emissiveIntensity = this.mainTombOpen
          ? 1.55 + Math.sin(time * 4.2) * 0.35
          : 0.12;
      }
      const spiritActive = this.mainTombSpiritStartTime >= 0 && !this.mainTombSpiritDone;
      const showBeam = this.mainTombOpen && this.mainTombLidSlide > 0.12;
      const beamFade = spiritActive ? 1.0 : 0.38;
      if (this.mainTombBeamGroup) {
        this.mainTombBeamGroup.visible = showBeam;
        if (showBeam) {
          const beamPulse = 0.92 + Math.sin(time * 4.8) * 0.12;
          this.mainTombBeamGroup.scale.set(beamPulse, this.mainTombLidSlide * (0.75 + beamFade * 0.25), beamPulse);
          this.mainTombBeamGroup.rotation.y = time * 0.65;
        }
      }
      if (this.mainTombBeamLight) {
        this.mainTombBeamLight.intensity = showBeam ? (3.0 + Math.sin(time * 5.2) * 0.8) * beamFade : 0;
      }
      if (this.mainTombSpiritGroup) {
        if (spiritActive) {
          const elapsed = Math.max(0, time - this.mainTombSpiritStartTime);
          const progress = Math.min(1, elapsed / 5.4);
          this.mainTombSpiritGroup.visible = true;
          const riseY = progress < 0.22
            ? THREE.MathUtils.lerp(2.2, 5.4, progress / 0.22)
            : progress < 0.78
              ? 5.4 + Math.sin(time * 3.0) * 0.35
              : THREE.MathUtils.lerp(5.4, 11.5, (progress - 0.78) / 0.22);
          const scaleAlpha = progress > 0.82 ? Math.max(0.01, 1 - (progress - 0.82) / 0.18) : 1;
          this.mainTombSpiritGroup.position.set(0, riseY, 0);
          this.mainTombSpiritGroup.rotation.y = Math.sin(time * 1.4) * 0.32;
          this.mainTombSpiritGroup.scale.setScalar(scaleAlpha);
          if (elapsed >= 5.4) {
            this.mainTombSpiritDone = true;
            this.mainTombSpiritGroup.visible = false;
            const tombPos = getMainTombPos(this.currentStage);
            this.spawnSparks(tombPos.x, 9.5, tombPos.z, 0xfef08a, 18);
          }
        } else {
          this.mainTombSpiritGroup.visible = false;
        }
      }
    }

    for (const w of this.freeWorldWildlife) {
      const t = time * w.speed + w.phase;
      if (w.kind === 'rabbit') {
        const rx = w.baseX + Math.cos(t) * w.radius;
        const rz = w.baseZ + Math.sin(t) * w.radius;
        const hop = Math.abs(Math.sin(time * 5.2 + w.phase)) * 0.42;
        w.group.position.set(rx, getStageFloorHeight(rx, rz, 5) + hop, rz);
        w.group.rotation.y = Math.atan2(-Math.sin(t), Math.cos(t));
      } else if (w.kind === 'deer') {
        const dx = w.baseX + Math.cos(t) * w.radius;
        const dz = w.baseZ + Math.sin(t * 0.85) * w.radius;
        const stepBob = Math.abs(Math.sin(time * 2.4 + w.phase)) * 0.08;
        w.group.position.set(dx, getStageFloorHeight(dx, dz, 5) + stepBob, dz);
        w.group.rotation.y = Math.atan2(-Math.sin(t), Math.cos(t * 0.85) * 0.85);
      } else {
        const bx = w.baseX + Math.cos(t) * w.radius;
        const bz = w.baseZ + Math.sin(t) * w.radius;
        w.group.position.set(bx, 18 + Math.sin(t * 2.0) * 2.5, bz);
        w.group.rotation.y = Math.atan2(-Math.sin(t), Math.cos(t));
        const wingFlap = Math.sin(time * 11 + w.phase) * 0.35;
        if (w.group.children[1]) w.group.children[1].rotation.z = 0.2 + wingFlap;
        if (w.group.children[2]) w.group.children[2].rotation.z = -0.2 - wingFlap;
      }
    }

    const px = this.playerRig?.root.position.x ?? -20;
    const pz = this.playerRig?.root.position.z ?? 0;
    for (const npcVis of this.npcMageGroups) {
      npcVis.staffCrystal.rotation.y = time * 1.6;
      npcVis.staffCrystal.position.y = 3.95 + Math.sin(time * 2.4) * 0.08;
      const haloScale = 2.05 + Math.sin(time * 3.0) * 0.25;
      npcVis.halo.scale.set(haloScale, haloScale, 1);

      const dx = px - npcVis.group.position.x;
      const dz = pz - npcVis.group.position.z;
      const dist = Math.hypot(dx, dz);
      const targetRot = dist < 13 ? Math.atan2(dx, dz) : npcVis.baseRotY;
      npcVis.group.rotation.y = lerpAngle(npcVis.group.rotation.y, targetRot, 0.08);
    }

    if (this.enlightenmentBeamGroup && this.enlightenmentOuterMat && this.enlightenmentInnerMat && this.enlightenmentRingMat) {
      const rem = eng.enlightenmentT || 0;
      if (rem > 0 && eng.p1 && !this.isMenuVista) {
        const progress = THREE.MathUtils.clamp(rem / 3.2, 0, 1);
        const fade = Math.min(1, progress * 2.2);
        const floorY = getStageFloorHeight(px, pz, this.currentStage);
        this.enlightenmentBeamGroup.visible = true;
        this.enlightenmentBeamGroup.position.set(px, floorY, pz);
        this.enlightenmentBeamGroup.rotation.y = time * 1.8;
        this.enlightenmentOuterMat.opacity = 0.34 * fade;
        this.enlightenmentInnerMat.opacity = 0.62 * fade;
        this.enlightenmentRingMat.opacity = 0.72 * fade;
        const ringExpand = 1 + (1 - progress) * 2.2;
        const ringChild = this.enlightenmentBeamGroup.children[2];
        if (ringChild) ringChild.scale.set(ringExpand, ringExpand, 1);
      } else {
        this.enlightenmentBeamGroup.visible = false;
      }
    }

    // 7. Animate Sliding Secret Stone Doors, Masonry Switches, Welkynd/Varla Crystals & Swinging Pendulums
    for (const sd of this.secretDoorVisuals) {
      const isOpen = eng.openedSecretIds.has(sd.secretId);
      sd.progress = THREE.MathUtils.lerp(sd.progress, isOpen ? 1 : 0, 0.08);
      sd.group.position.set(
        sd.baseX + sd.slideDx * sd.progress,
        0,
        sd.baseZ + sd.slideDz * sd.progress
      );
      if (isOpen && sd.progress > 0.35 && this.coverPillars[sd.pillarIndex]) {
        this.coverPillars[sd.pillarIndex].halfW = 0;
        this.coverPillars[sd.pillarIndex].halfD = 0;
        this.coverPillars[sd.pillarIndex].radius = 0;
      }
    }

    for (const sw of this.secretSwitchVisuals) {
      const used = eng.openedSecretIds.has(sw.secretId);
      const targetOffset = used ? 0.32 : 0.54;
      sw.brick.position.set(sw.pushDirX * targetOffset, 1.55, sw.pushDirZ * targetOffset);
      sw.glow.visible = !used;
      if (!used) {
        const s = 1.65 + Math.sin(time * 3.4) * 0.28;
        sw.glow.scale.set(s, s, 1);
      }
    }

    for (let i = 0; i < this.ayleidCrystalVisuals.length; i++) {
      const cr = this.ayleidCrystalVisuals[i];
      const used = eng.usedCrystalIds.has(cr.id);
      cr.crystal.rotation.y = time * (used ? 0.25 : 1.75) + i;
      cr.crystal.position.y = (used ? 2.05 : 2.45) + (used ? 0 : Math.sin(time * 2.8 + i) * 0.16);
      cr.mat.emissiveIntensity = used ? 0.08 : cr.kind === 'varla' ? 2.5 + Math.sin(time * 3.6) * 0.45 : 2.0 + Math.sin(time * 3.0) * 0.35;
      cr.halo.visible = !used;
    }

    const tSec = (eng.time || 0) / 60;
    for (const pt of this.pendulumTrapVisuals) {
      const swingOffset = Math.sin((tSec + pt.phaseOffset) * ((Math.PI * 2) / pt.periodSec)) * pt.halfSpan;
      const angle = Math.asin(Math.max(-0.92, Math.min(0.92, swingOffset / pt.armLen)));
      if (pt.axis === 'x') {
        pt.pivot.rotation.z = angle;
      } else {
        pt.pivot.rotation.x = -angle;
      }
    }
  }

  private syncFallenCorpses(eng: GameEngine, time: number) {
    const corpses = eng.fallenCorpses || [];
    const activeIds = new Set<number>();
    const a = this.ensureDebrisAssets();

    for (const c of corpses) {
      activeIds.add(c.id);
      let grp = this.fallenCorpseMeshes.get(c.id);
      if (!grp) {
        grp = new THREE.Group();
        const floorY = getStageFloorHeight(c.x, c.z, this.currentStage);
        grp.position.set(c.x, floorY + 0.08, c.z);
        grp.rotation.y = c.yaw;

        // Collapsed ribcage, skull, and scattered limbs lying on the stone slab
        const rib = new THREE.Mesh(a.ribGeo, a.darkBoneMat);
        rib.rotation.x = Math.PI / 2;
        rib.position.set(0, 0.22, 0);
        rib.castShadow = true;
        grp.add(rib);

        const skull = new THREE.Mesh(a.skullGeo, a.boneMat);
        skull.position.set(0.18, 0.24, 0.56);
        skull.rotation.set(0.3, 0.5, 0.2);
        skull.castShadow = true;
        grp.add(skull);

        const legL = this.makeLongBoneMesh(a);
        legL.rotation.set(Math.PI / 2, 0.28, 0.1);
        legL.position.set(-0.24, 0.10, -0.58);
        grp.add(legL);

        const legR = this.makeLongBoneMesh(a);
        legR.rotation.set(Math.PI / 2, -0.32, -0.1);
        legR.position.set(0.24, 0.10, -0.52);
        grp.add(legR);

        const glint = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: this.glowTexture,
            color: 0xfbbf24,
            transparent: true,
            opacity: 0.8,
            blending: THREE.AdditiveBlending,
            depthWrite: false
          })
        );
        glint.position.set(0, 0.85, 0.1);
        glint.scale.set(1.6, 1.6, 1);
        grp.add(glint);
        grp.userData.glint = glint;

        this.corpseGroup.add(grp);
        this.fallenCorpseMeshes.set(c.id, grp);
      }

      const glint = grp.userData.glint as THREE.Sprite | undefined;
      if (glint) {
        glint.visible = !c.looted;
        if (!c.looted) {
          const gScale = 1.45 + Math.sin(time * 4.2 + c.id) * 0.25;
          glint.scale.set(gScale, gScale, 1);
        }
      }
    }

    for (const [id, mesh] of this.fallenCorpseMeshes.entries()) {
      if (!activeIds.has(id)) {
        this.corpseGroup.remove(mesh);
        this.fallenCorpseMeshes.delete(id);
      }
    }
  }

  private updateDebris(dt: number) {
    if (this.debrisPieces.length === 0) return;
    const step = dt * 60;
    const BOUND = getActiveBound(this.currentStage);

    for (let i = this.debrisPieces.length - 1; i >= 0; i--) {
      const d = this.debrisPieces[i];
      d.age += dt;
      const curFloor = getStageFloorHeight(d.mesh.position.x, d.mesh.position.z, this.currentStage);
      const targetRestY = curFloor + d.restY;

      if (!d.settled) {
        d.vy -= 0.014 * step;
        d.mesh.position.x += d.vx * step;
        d.mesh.position.y += d.vy * step;
        d.mesh.position.z += d.vz * step;

        if (d.mesh.position.x < -BOUND) {
          d.mesh.position.x = -BOUND;
          d.vx = Math.abs(d.vx) * 0.6;
        } else if (d.mesh.position.x > BOUND) {
          d.mesh.position.x = BOUND;
          d.vx = -Math.abs(d.vx) * 0.6;
        }
        if (d.mesh.position.z < -BOUND) {
          d.mesh.position.z = -BOUND;
          d.vz = Math.abs(d.vz) * 0.6;
        } else if (d.mesh.position.z > BOUND) {
          d.mesh.position.z = BOUND;
          d.vz = -Math.abs(d.vz) * 0.6;
        }

        const nextFloor = getStageFloorHeight(d.mesh.position.x, d.mesh.position.z, this.currentStage);
        const nextRest = nextFloor + d.restY;

        d.mesh.rotation.x += d.rx * step;
        d.mesh.rotation.y += d.ry * step;
        d.mesh.rotation.z += d.rz * step;

        if (d.mesh.position.y <= nextRest) {
          d.mesh.position.y = nextRest;
          if (Math.abs(d.vy) > 0.048) {
            d.vy = -d.vy * (0.28 + Math.random() * 0.14);
            d.vx *= 0.64;
            d.vz *= 0.64;
            d.rx *= 0.6;
            d.ry *= 0.6;
            d.rz *= 0.6;
          } else {
            d.vy = 0;
            d.vx *= 0.78;
            d.vz *= 0.78;
            d.rx *= 0.45;
            d.ry *= 0.45;
            d.rz *= 0.45;
            if (d.flatOnSettle) {
              d.mesh.rotation.x = THREE.MathUtils.lerp(d.mesh.rotation.x, Math.PI * 0.5, 0.35);
            }
            if (Math.hypot(d.vx, d.vz) < 0.006) {
              d.settled = true;
              if (d.flatOnSettle) d.mesh.rotation.x = Math.PI * 0.5;
            }
          }
        }
      }

      // Smoothly sink into the stone floor (including altar steps) during final 1.8s of lifetime
      if (d.age > d.life - 1.8) {
        const sinkFrac = THREE.MathUtils.clamp((d.age - (d.life - 1.8)) / 1.8, 0, 1);
        d.mesh.position.y = targetRestY - sinkFrac * 1.15;
        const sc = Math.max(0.05, 1 - sinkFrac * 0.5);
        d.mesh.scale.set(sc, sc, sc);
      }

      if (d.age >= d.life) {
        this.debrisGroup.remove(d.mesh);
        this.debrisPieces.splice(i, 1);
      }
    }
  }

  private syncGroundDrops(eng: GameEngine, time: number) {
    const drops = eng.groundDrops || [];
    const activeIds = new Set<number>();

    for (const dr of drops) {
      activeIds.add(dr.id);
      let grp = this.dropMeshes.get(dr.id);
      if (!grp) {
        const def = RPG_GEAR_CATALOG[dr.itemId];
        const col = dr.kind === 'crypt_key'
          ? new THREE.Color(0xfde047)
          : (def ? new THREE.Color(def.color) : new THREE.Color(0xfbbf24));
        grp = new THREE.Group();

        if (dr.kind === 'crypt_key') {
          const goldKeyMat = new THREE.MeshStandardMaterial({
            color: 0xfde047,
            emissive: 0xd97706,
            emissiveIntensity: 0.95,
            metalness: 0.92,
            roughness: 0.18
          });
          const bow = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.07, 8, 16), goldKeyMat);
          bow.position.y = 0.32;
          grp.add(bow);
          const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.72, 8), goldKeyMat);
          shaft.position.y = -0.14;
          grp.add(shaft);
          for (const ty of [-0.36, -0.48]) {
            const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 0.07), goldKeyMat);
            tooth.position.set(0.11, ty, 0);
            grp.add(tooth);
          }
        } else if (dr.kind === 'sword') {
          const swordMesh = createRunicSwordMesh(
            0.75,
            new THREE.Color(def?.runeColor || '#38bdf8').getHex()
          );
          swordMesh.rotation.z = 0.45;
          grp.add(swordMesh);
        } else if (dr.kind === 'shield') {
          const shieldMat = new THREE.MeshStandardMaterial({
            color: col,
            metalness: 0.72,
            roughness: 0.28,
            emissive: col,
            emissiveIntensity: 0.35
          });
          const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.52, 0.12, 16), shieldMat);
          disc.rotation.x = Math.PI / 2;
          grp.add(disc);
          const boss = new THREE.Mesh(
            new THREE.SphereGeometry(0.18, 10, 10),
            new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.2 })
          );
          boss.position.z = 0.08;
          grp.add(boss);
        } else {
          // Magic elemental card
          const cardMesh = new THREE.Mesh(
            new THREE.BoxGeometry(0.66, 0.96, 0.07),
            new THREE.MeshStandardMaterial({
              color: 0x0f172a,
              emissive: col,
              emissiveIntensity: 0.85,
              roughness: 0.25,
              metalness: 0.45
            })
          );
          grp.add(cardMesh);
          const runeGem = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.16, 0),
            new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: col, emissiveIntensity: 2.2 })
          );
          runeGem.position.z = 0.06;
          grp.add(runeGem);
        }

        const beacon = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: this.glowTexture,
            color: col,
            transparent: true,
            opacity: dr.kind === 'crypt_key' ? 0.96 : 0.82,
            blending: THREE.AdditiveBlending,
            depthWrite: false
          })
        );
        beacon.scale.set(dr.kind === 'crypt_key' ? 2.8 : 2.1, dr.kind === 'crypt_key' ? 3.2 : 2.6, 1);
        grp.add(beacon);

        this.dropGroup.add(grp);
        this.dropMeshes.set(dr.id, grp);
      }

      const destFloorY = getStageFloorHeight(dr.x, dr.z, this.currentStage);
      if (dr.spawnX !== undefined && dr.spawnZ !== undefined && (dr.popHeight || 0) > 0 && (dr.age || 0) < 0.72) {
        const u = Math.min(1, Math.max(0, (dr.age || 0) / 0.72));
        const easeU = 1 - Math.pow(1 - u, 2);
        const curX = THREE.MathUtils.lerp(dr.spawnX, dr.x, easeU);
        const curZ = THREE.MathUtils.lerp(dr.spawnZ, dr.z, easeU);
        const startY = getStageFloorHeight(dr.spawnX, dr.spawnZ, this.currentStage) + 2.3;
        const arcY = THREE.MathUtils.lerp(startY, destFloorY + 0.92, u) + Math.sin(u * Math.PI) * (dr.popHeight || 4.0);
        grp.position.set(curX, arcY, curZ);
        grp.rotation.y = time * 8.5 + dr.id;
      } else {
        grp.position.set(dr.x, destFloorY + 0.92 + Math.sin(time * 3.2 + dr.id) * 0.16, dr.z);
        grp.rotation.y = time * 2.1 + dr.id;
      }
    }

    for (const [id, mesh] of this.dropMeshes.entries()) {
      if (!activeIds.has(id)) {
        this.dropGroup.remove(mesh);
        disposeHierarchy(mesh);
        this.dropMeshes.delete(id);
      }
    }
  }

  public clearBattleRemains() {
    this.suppressShatterOnClear = true;
    for (const d of this.debrisPieces) {
      this.debrisGroup.remove(d.mesh);
    }
    this.debrisPieces = [];
    for (const [, mesh] of this.fallenCorpseMeshes) {
      this.corpseGroup.remove(mesh);
    }
    this.fallenCorpseMeshes.clear();
    for (const [, mesh] of this.dropMeshes) {
      this.dropGroup.remove(mesh);
      disposeHierarchy(mesh);
    }
    this.dropMeshes.clear();
    if (this.enlightenmentBeamGroup) {
      this.enlightenmentBeamGroup.visible = false;
    }
    this.enemyCollapseTriggered = false;
    this.enemyCollapseProgress = 0;
    this.enemyCorpseTimer = 0;
    if (this.enemyRig) {
      this.enemyRig.root.rotation.set(0, 0, 0);
      this.enemyRig.bodyGroup.position.y = 0;
      this.enemyRig.bodyGroup.rotation.set(0, 0, 0);
      this.enemyRig.headGroup.rotation.set(0, 0, 0);
      if (this.enemyRig.leftKnee) this.enemyRig.leftKnee.rotation.x = 0;
      if (this.enemyRig.rightKnee) this.enemyRig.rightKnee.rotation.x = 0;
      if (this.enemyRig.contactShadow) this.enemyRig.contactShadow.visible = true;
      if (this.enemyRig.orbitals) {
        for (const orb of this.enemyRig.orbitals) orb.visible = true;
      }
    }
  }

  // ----------------------------------------------------
  // Resize & Cleanup
  // ----------------------------------------------------
  public resize(width: number, height: number) {
    if (this.isDisposed || !this.renderer || !this.camera || width <= 0 || height <= 0) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  public setMenuVista(enabled: boolean) {
    this.isMenuVista = enabled;
    if (this.vistaGroup) this.vistaGroup.visible = enabled;
    if (this.arenaGroup) this.arenaGroup.visible = !enabled;
    if (this.debrisGroup) this.debrisGroup.visible = !enabled;
    if (this.corpseGroup) this.corpseGroup.visible = !enabled;
    if (this.dropGroup) this.dropGroup.visible = !enabled;
    if (this.playerRig?.root) this.playerRig.root.visible = !enabled;
    if (this.enemyRig?.root) this.enemyRig.root.visible = !enabled;
    if (this.petRig?.root) this.petRig.root.visible = !enabled;
    for (const [, skel] of this.activeSkeletons) {
      skel.root.visible = !enabled;
    }
    if (this.lootGroup) this.lootGroup.visible = !enabled;
    if (this.aimReticleGroup) this.aimReticleGroup.visible = !enabled;
  }

  public openCastleGate(open: boolean) {
    this.isGateOpen = open;
    if (!open) {
      this.gateAnimY = 0;
      this.gateTransitionTriggered = false;
      if (this.portcullisGrateMesh) {
        this.portcullisGrateMesh.position.y = 0;
      }
      this.clearBattleRemains();
    }
  }

  public dispose() {
    this.isDisposed = true;
    this.clearBattleRemains();
    if (this.debrisAssets) {
      Object.values(this.debrisAssets).forEach((asset) => {
        if (asset && typeof (asset as any).dispose === 'function') {
          (asset as any).dispose();
        }
      });
      this.debrisAssets = null;
    }
    for (const [, list] of this.enemyRigPool) {
      for (const r of list) {
        disposeHierarchy(r.root);
      }
    }
    this.enemyRigPool.clear();
    for (const [, skel] of this.activeSkeletons) {
      disposeHierarchy(skel.root);
    }
    this.activeSkeletons.clear();
    for (const [, list] of this.skeletonFreePools) {
      for (const skel of list) {
        disposeHierarchy(skel.root);
      }
    }
    this.skeletonFreePools.clear();
    for (const [, p] of this.playerRigPool) {
      disposeHierarchy(p.root);
    }
    this.playerRigPool.clear();
    for (const c of this.lootChestPool) {
      disposeHierarchy(c);
    }
    this.lootChestPool = [];
    if (this.handleContextLostBound) {
      this.canvas.removeEventListener('webglcontextlost', this.handleContextLostBound);
    }
    if (this.handleContextRestoredBound) {
      this.canvas.removeEventListener('webglcontextrestored', this.handleContextRestoredBound);
    }
    disposeHierarchy(this.scene);
    this.renderer.dispose();
  }
}
