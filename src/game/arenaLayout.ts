import { LocationConfig } from './types';

export interface CoverObstacle {
  id: string;
  kind: 'pillar' | 'bastion' | 'sarcophagus' | 'lectern' | 'main_tomb' | 'cottage' | 'monolith' | 'gatehouse';
  x: number;
  z: number;
  radius: number;
  height: number;
}

export interface CastleStageMeta {
  stage: number;
  icon: string;
  name: Record<'ru' | 'en' | 'zh', string>;
  subtitle: Record<'ru' | 'en' | 'zh', string>;
  accentHex: string;
  floorTint: string;
  wallTint: string;
  fogColor: string;
  fogDensity: number;
  isOutdoor?: boolean;
}

export const CASTLE_STAGE_META: Record<number, CastleStageMeta> = {
  1: {
    stage: 1,
    icon: '💀',
    name: { ru: 'I · Крипта Пробуждения', en: 'I · Crypt of Awakening', zh: 'I · 觉醒地穴' },
    subtitle: { ru: 'Пять стражей саркофагов', en: 'Five Sarcophagus Guardians', zh: '五名石棺守卫' },
    accentHex: '#f59e0b',
    floorTint: '#1f2430',
    wallTint: '#2b3242',
    fogColor: '#111622',
    fogDensity: 0.0074
  },
  2: {
    stage: 2,
    icon: '🧪',
    name: { ru: 'II · Зал Алхимии', en: 'II · Hall of Alchemy', zh: 'II · 炼金术大厅' },
    subtitle: { ru: 'Кристаллы маны и древние полки', en: 'Mana Crystals & Ancient Tomes', zh: '魔力水晶与古籍书架' },
    accentHex: '#2dd4bf',
    floorTint: '#17282b',
    wallTint: '#1e3238',
    fogColor: '#0e1f24',
    fogDensity: 0.007
  },
  3: {
    stage: 3,
    icon: '⚒️',
    name: { ru: 'III · Оружейная Кузница', en: 'III · War Forge Hall', zh: 'III · 战争锻造厅' },
    subtitle: { ru: 'Раскалённые горны и знамёна', en: 'Glowing Furnaces & Banners', zh: '炽热熔炉与战旗' },
    accentHex: '#fb923c',
    floorTint: '#2b1b18',
    wallTint: '#3a241e',
    fogColor: '#1d120f',
    fogDensity: 0.0068
  },
  4: {
    stage: 4,
    icon: '👑',
    name: { ru: 'IV · Тронный Чертог', en: 'IV · Archmage Throne Hall', zh: 'IV · 大法师王座厅' },
    subtitle: { ru: 'Повелитель цитадели и стража', en: 'Citadel Overlord & Guard', zh: '城堡霸主与亲卫' },
    accentHex: '#c084fc',
    floorTint: '#24182e',
    wallTint: '#332040',
    fogColor: '#181024',
    fogDensity: 0.0065
  },
  5: {
    stage: 5,
    icon: '🌲',
    name: { ru: 'V · Долина Миртаны', en: 'V · Valley of Myrtana', zh: 'V · 自由之谷' },
    subtitle: { ru: 'Свободный мир, река и Маги Стихий', en: 'Free World, River & Elemental Mages', zh: '自由世界、河流与元素法师' },
    accentHex: '#4ade80',
    floorTint: '#3b6e38',
    wallTint: '#5c4d3c',
    fogColor: '#8ecae6',
    fogDensity: 0.0028,
    isOutdoor: true
  }
};

export interface SummonPortalDef {
  id: number;
  x: number;
  z: number;
  rotY: number;
  name: string;
}

export interface FloorTrapDef {
  id: number;
  x: number;
  z: number;
  radius: number;
  phaseOffset: number;
}

export interface ExplosiveBarrelDef {
  id: number;
  x: number;
  z: number;
  radius: number;
}

export interface AltarTierDef {
  radius: number;
  height: number;
  segments: number;
}

export const ARENA_BOUND = 73.5;

// Stepped octagonal central stone altar (NO jump pads)
export const ALTAR_TIERS: AltarTierDef[] = [
  { radius: 13.0, height: 0.55, segments: 8 },
  { radius: 9.6, height: 1.10, segments: 8 },
  { radius: 6.2, height: 1.65, segments: 8 }
];

// Central Gothic Oak & Wrought-Iron Altar Lectern with hovering Grimoire
export const ARENA_ALTAR_LECTERN = {
  x: 0,
  z: 0,
  baseY: ALTAR_TIERS[2].height,
  radius: 1.45,
  height: ALTAR_TIERS[2].height + 3.8,
  interactRadius: 5.5
};

// Grand Main Tomb Sarcophagus inside each Castle Hall (unlocked by skeleton Crypt Key)
export const MAIN_TOMB_POS = {
  x: 0,
  z: -46,
  radius: 3.4,
  height: 3.6,
  interactRadius: 6.4
};

// The 4 ancient corner sarcophagi from which skeleton guardians rise in Castle Halls 1-4
export const CASTLE_TOMB_SPAWN_POINTS: Array<{ id: number; x: number; z: number; rotY: number; name: string }> = [
  { id: 0, x: -51, z: -28, rotY: Math.PI / 2, name: 'Северо-западный саркофаг' },
  { id: 1, x: -51, z: 28, rotY: Math.PI / 2, name: 'Юго-западный саркофаг' },
  { id: 2, x: 51, z: -28, rotY: -Math.PI / 2, name: 'Северо-восточный саркофаг' },
  { id: 3, x: 51, z: 28, rotY: -Math.PI / 2, name: 'Юго-восточный саркофаг' }
];

// All solid architectural cover obstacles synchronized between engine physics and 3D scene
export const ARENA_COVER_OBSTACLES: CoverObstacle[] = [
  // Central Gothic Altar Lectern atop upper altar tier
  { id: 'altar_lectern', kind: 'lectern', x: ARENA_ALTAR_LECTERN.x, z: ARENA_ALTAR_LECTERN.z, radius: ARENA_ALTAR_LECTERN.radius, height: ARENA_ALTAR_LECTERN.height },
  // Northern Grand Main Tomb Sarcophagus
  { id: 'main_tomb', kind: 'main_tomb', x: MAIN_TOMB_POS.x, z: MAIN_TOMB_POS.z, radius: MAIN_TOMB_POS.radius, height: MAIN_TOMB_POS.height },
  // 4 Gothic Clustered Pillars
  { id: 'pillar_nw', kind: 'pillar', x: -38, z: -38, radius: 4.6, height: 42 },
  { id: 'pillar_se', kind: 'pillar', x: 38, z: 38, radius: 4.6, height: 42 },
  { id: 'pillar_sw', kind: 'pillar', x: -38, z: 38, radius: 4.6, height: 42 },
  { id: 'pillar_ne', kind: 'pillar', x: 38, z: -38, radius: 4.6, height: 42 },
  // 4 Fortress Bastions
  { id: 'bastion_nw', kind: 'bastion', x: -28, z: -28, radius: 4.2, height: 12.2 },
  { id: 'bastion_ne', kind: 'bastion', x: 28, z: -28, radius: 4.2, height: 12.2 },
  { id: 'bastion_sw', kind: 'bastion', x: -28, z: 28, radius: 4.2, height: 12.2 },
  { id: 'bastion_se', kind: 'bastion', x: 28, z: 28, radius: 4.2, height: 12.2 },
  // 4 Ancient Knight Sarcophagi
  { id: 'sarc_wn', kind: 'sarcophagus', x: -58, z: -28, radius: 3.4, height: 3.8 },
  { id: 'sarc_ws', kind: 'sarcophagus', x: -58, z: 28, radius: 3.4, height: 3.8 },
  { id: 'sarc_en', kind: 'sarcophagus', x: 58, z: -28, radius: 3.4, height: 3.8 },
  { id: 'sarc_es', kind: 'sarcophagus', x: 58, z: 28, radius: 3.4, height: 3.8 }
];

// Free World Valley geometry (Stage 5)
export const FREE_WORLD_BOUND = 108;
export const FREE_WORLD_BRIDGE_HALF_W = 5.6;

export function getFreeWorldRiverZ(x: number): number {
  return -8 + Math.sin(x * 0.048) * 13;
}

export function isPointInFreeWorldRiver(x: number, z: number): boolean {
  const rz = getFreeWorldRiverZ(x);
  return Math.abs(z - rz) <= 7.8;
}

export function isPointOnFreeWorldBridge(x: number, z: number): boolean {
  const rz = getFreeWorldRiverZ(0);
  return Math.abs(x) <= FREE_WORLD_BRIDGE_HALF_W && Math.abs(z - rz) <= 10.5;
}

export interface FreeWorldHouseDef {
  id: string;
  x: number;
  z: number;
  rotY: number;
  width: number;
  depth: number;
  roofColor: string;
  plasterColor: string;
}

export const FREE_WORLD_HOUSES: FreeWorldHouseDef[] = [
  { id: 'house_fire', x: 46, z: -36, rotY: -Math.PI * 0.25, width: 12, depth: 10, roofColor: '#7c2d12', plasterColor: '#e7dcc8' },
  { id: 'house_smith', x: 56, z: 28, rotY: -Math.PI * 0.65, width: 13, depth: 10, roofColor: '#4a3525', plasterColor: '#ded0ba' },
  { id: 'house_herbal', x: -46, z: -38, rotY: Math.PI * 0.22, width: 11, depth: 9.5, roofColor: '#2d4a36', plasterColor: '#e3dbc9' },
  { id: 'house_watch', x: -58, z: 32, rotY: Math.PI * 0.72, width: 11.5, depth: 9.5, roofColor: '#4c1d3d', plasterColor: '#ddd2c4' }
];

export const FREE_WORLD_OBSTACLES: CoverObstacle[] = [
  ...FREE_WORLD_HOUSES.map(h => ({
    id: h.id,
    kind: 'cottage' as const,
    x: h.x,
    z: h.z,
    radius: 6.4,
    height: 11.5
  })),
  // Ancient Forest Druid Monoliths near Xardas
  { id: 'druid_stone_1', kind: 'monolith', x: -42, z: 36, radius: 2.3, height: 8.5 },
  { id: 'druid_stone_2', kind: 'monolith', x: -56, z: 18, radius: 2.3, height: 8.5 },
  // Castle outer exit gatehouse towers behind player south spawn (z = 84)
  { id: 'exit_tower_w', kind: 'gatehouse', x: -16, z: 86, radius: 6.8, height: 22 },
  { id: 'exit_tower_e', kind: 'gatehouse', x: 16, z: 86, radius: 6.8, height: 22 }
];

// 6 Diegetic Perimeter Rune Summoning Portals / Crypt Niches for wave emergence
export const ARENA_SUMMON_PORTALS: SummonPortalDef[] = [
  { id: 0, x: -62, z: -12, rotY: Math.PI / 2, name: 'Северо-западная ниша' },
  { id: 1, x: -62, z: 12, rotY: Math.PI / 2, name: 'Юго-западная ниша' },
  { id: 2, x: 62, z: -12, rotY: -Math.PI / 2, name: 'Северо-восточная ниша' },
  { id: 3, x: 62, z: 12, rotY: -Math.PI / 2, name: 'Юго-восточная ниша' },
  { id: 4, x: -26, z: 62, rotY: Math.PI, name: 'Южный рунный портал' },
  { id: 5, x: 26, z: 62, rotY: Math.PI, name: 'Восточный рунный портал' }
];

// 4 Tactical Floor Rune & Flame-Spike Traps along cross approaches around the altar
export const ARENA_FLOOR_TRAPS: FloorTrapDef[] = [
  { id: 0, x: 0, z: -24, radius: 3.5, phaseOffset: 0 },
  { id: 1, x: 0, z: 24, radius: 3.5, phaseOffset: 120 },
  { id: 2, x: -38, z: 0, radius: 3.5, phaseOffset: 240 },
  { id: 3, x: 38, z: 0, radius: 3.5, phaseOffset: 360 }
];

// 4 Explosive Alchemical Powder Barrels placed near flank cover chokepoints
export const ARENA_EXPLOSIVE_BARRELS: ExplosiveBarrelDef[] = [
  { id: 1, x: -18, z: -34, radius: 1.8 },
  { id: 2, x: 18, z: -34, radius: 1.8 },
  { id: 3, x: -18, z: 34, radius: 1.8 },
  { id: 4, x: 18, z: 34, radius: 1.8 }
];

export interface AmmoRackDef {
  id: number;
  x: number;
  z: number;
  rotY: number;
}

// 4 Wooden Quiver & Crossbow Bolt Racks placed along outer perimeter corners for crossbowman resupply
export const ARENA_AMMO_RACKS: AmmoRackDef[] = [
  { id: 0, x: -50, z: -56, rotY: Math.atan2(50, 56) },
  { id: 1, x: 50, z: -56, rotY: Math.atan2(-50, 56) },
  { id: 2, x: -50, z: 56, rotY: Math.atan2(50, -56) },
  { id: 3, x: 50, z: 56, rotY: Math.atan2(-50, -56) }
];

/**
 * Computes exact floor elevation in 3D world units for the central stepped stone altar.
 * Uses octagonal distance check aligned with 3D CylinderGeometry(..., 8) rotated by PI/8.
 */
export function getArenaFloorHeight(x: number, z: number): number {
  const ax = Math.abs(x);
  const az = Math.abs(z);
  // Octagon apothem factor: cos(PI/8) ~= 0.92388
  const octDist = Math.max(ax, az, (ax + az) * 0.70710678) / 0.9238795;

  if (octDist <= ALTAR_TIERS[2].radius) return ALTAR_TIERS[2].height;
  if (octDist <= ALTAR_TIERS[1].radius) return ALTAR_TIERS[1].height;
  if (octDist <= ALTAR_TIERS[0].radius) return ALTAR_TIERS[0].height;
  return 0;
}

export function getActiveObstacles(castleStage = 1): CoverObstacle[] {
  return castleStage >= 5 ? FREE_WORLD_OBSTACLES : ARENA_COVER_OBSTACLES;
}

export function getActiveBound(castleStage = 1): number {
  return castleStage >= 5 ? FREE_WORLD_BOUND : ARENA_BOUND;
}

export function getStageFloorHeight(x: number, z: number, castleStage = 1): number {
  if (castleStage >= 5) {
    // Gently arched wooden bridge over the river around (0, -8)
    if (isPointOnFreeWorldBridge(x, z)) {
      const rz = getFreeWorldRiverZ(0);
      const t = Math.max(0, 1 - Math.abs(z - rz) / 10.5);
      return 0.45 + Math.sin(t * Math.PI * 0.5) * 1.15;
    }
    if (isPointInFreeWorldRiver(x, z)) {
      return -0.35;
    }
    return Math.sin(x * 0.03) * Math.cos(z * 0.03) * 0.25;
  }
  return getArenaFloorHeight(x, z);
}

/**
 * Resolves solid wall bounds and smooth tangential circle pushout around cover pillars,
 * bastions, sarcophagi (Castle Halls 1-4) or cottages/monoliths (Free World Stage 5).
 */
export function resolveCoverCollision(
  x: number,
  z: number,
  entityRadius = 1.15,
  bound = ARENA_BOUND,
  castleStage = 1
): { x: number; z: number; collided: boolean } {
  const effectiveBound = castleStage >= 5 ? FREE_WORLD_BOUND : bound;
  const obstacles = getActiveObstacles(castleStage);
  let outX = Math.max(-effectiveBound, Math.min(effectiveBound, x));
  let outZ = Math.max(-effectiveBound, Math.min(effectiveBound, z));
  let collided = false;

  for (let i = 0; i < obstacles.length; i++) {
    const obs = obstacles[i];
    const dx = outX - obs.x;
    const dz = outZ - obs.z;
    const dist = Math.hypot(dx, dz);
    const minDist = obs.radius + entityRadius;
    if (dist < minDist) {
      collided = true;
      if (dist > 0.001) {
        outX = obs.x + (dx / dist) * minDist;
        outZ = obs.z + (dz / dist) * minDist;
      } else {
        outX = obs.x + minDist;
      }
    }
  }

  outX = Math.max(-effectiveBound, Math.min(effectiveBound, outX));
  outZ = Math.max(-effectiveBound, Math.min(effectiveBound, outZ));
  return { x: outX, z: outZ, collided };
}

/**
 * Checks whether a 3D projectile hits any architectural cover obstacle
 * (stone pillar, fortress bastion, knight sarcophagus) or outer citadel wall.
 */
export function checkProjectileCoverHit(
  x: number,
  y: number,
  z: number,
  projRadius = 0.55,
  castleStage = 1
): { hit: boolean; obstacle?: CoverObstacle; isWall?: boolean } {
  const limit = castleStage >= 5 ? FREE_WORLD_BOUND + 4 : 75.5;
  if (Math.abs(x) >= limit || Math.abs(z) >= limit) {
    return { hit: true, isWall: castleStage < 5 };
  }
  const floorY = getStageFloorHeight(x, z, castleStage);
  if (y < floorY - 0.15) {
    return { hit: true };
  }
  const obstacles = getActiveObstacles(castleStage);
  for (let i = 0; i < obstacles.length; i++) {
    const obs = obstacles[i];
    const dx = x - obs.x;
    const dz = z - obs.z;
    const hitR = obs.radius + projRadius;
    if (dx * dx + dz * dz <= hitR * hitR && y <= obs.height) {
      return { hit: true, obstacle: obs };
    }
  }
  return { hit: false };
}

/**
 * Checks projectile segment (ax,ay,az) -> (bx,by,bz) against cover obstacles and walls
 * using sub-steps so projectiles cannot tunnel past pillar edges between frames.
 */
export function checkProjectileSegmentCoverHit(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  projRadius = 0.55,
  castleStage = 1
): { hit: boolean; x: number; y: number; z: number; obstacle?: CoverObstacle; isWall?: boolean } {
  const dist = Math.hypot(bx - ax, by - ay, bz - az);
  const steps = Math.max(1, Math.min(8, Math.ceil(dist / 0.55)));
  for (let s = 1; s <= steps; s++) {
    const t = s / steps;
    const sx = ax + (bx - ax) * t;
    const sy = ay + (by - ay) * t;
    const sz = az + (bz - az) * t;
    const res = checkProjectileCoverHit(sx, sy, sz, projRadius, castleStage);
    if (res.hit) {
      return { hit: true, x: sx, y: sy, z: sz, obstacle: res.obstacle, isWall: res.isWall };
    }
  }
  return { hit: false, x: bx, y: by, z: bz };
}

/**
 * Checks whether a clear line-of-sight exists between two arena points (ax, az) and (bx, bz),
 * testing segment intersection against solid stone pillars, bastions, and knight sarcophagi.
 */
export function hasLineOfSight(ax: number, az: number, bx: number, bz: number, castleStage = 1): boolean {
  const vx = bx - ax;
  const vz = bz - az;
  const lenSq = vx * vx + vz * vz;
  if (lenSq < 0.001) return true;

  const obstacles = getActiveObstacles(castleStage);
  for (let i = 0; i < obstacles.length; i++) {
    const obs = obstacles[i];
    if (obs.kind === 'lectern') continue;
    const wx = obs.x - ax;
    const wz = obs.z - az;
    const t = Math.max(0, Math.min(1, (wx * vx + wz * vz) / lenSq));
    const closestX = ax + vx * t;
    const closestZ = az + vz * t;
    const distSq = (closestX - obs.x) * (closestX - obs.x) + (closestZ - obs.z) * (closestZ - obs.z);
    if (distSq <= obs.radius * obs.radius) {
      return false;
    }
  }
  return true;
}

/**
 * Finds the best cover position behind a pillar, bastion, or sarcophagus relative to a threat (player),
 * along with a lateral peek point for hit-and-run spellcasting.
 */
export function findBestCoverPoint(
  selfX: number,
  selfZ: number,
  threatX: number,
  threatZ: number,
  preferredSide: 1 | -1 = 1
): { x: number; z: number; obsId: string; peekX: number; peekZ: number } | null {
  let best: { x: number; z: number; obsId: string; peekX: number; peekZ: number } | null = null;
  let bestScore = Infinity;
  const limit = ARENA_BOUND - 4.5;

  for (let i = 0; i < ARENA_COVER_OBSTACLES.length; i++) {
    const obs = ARENA_COVER_OBSTACLES[i];
    if (obs.kind === 'lectern') continue;

    const tx = obs.x - threatX;
    const tz = obs.z - threatZ;
    const tDist = Math.hypot(tx, tz);
    if (tDist < 3.5) continue;

    const nx = tx / tDist;
    const nz = tz / tDist;
    const coverOffset = obs.radius + 2.35;
    const cx = obs.x + nx * coverOffset;
    const cz = obs.z + nz * coverOffset;
    if (Math.abs(cx) > limit || Math.abs(cz) > limit) continue;

    // Lateral peek point beside the cover obstacle
    const px = obs.x + (-nz * preferredSide) * (obs.radius + 2.8) + nx * 0.8;
    const pz = obs.z + (nx * preferredSide) * (obs.radius + 2.8) + nz * 0.8;

    const travelDist = Math.hypot(cx - selfX, cz - selfZ);
    const playerDist = Math.hypot(cx - threatX, cz - threatZ);
    // Prefer closer pillars that still create safe separation from the player
    const tooClosePenalty = playerDist < 12 ? 32 : 0;
    const pillarBonus = obs.kind === 'pillar' ? -6 : obs.kind === 'bastion' ? -4 : 0;
    const score = travelDist + tooClosePenalty + pillarBonus - Math.min(18, playerDist * 0.35);

    if (score < bestScore) {
      bestScore = score;
      best = {
        x: cx,
        z: cz,
        obsId: obs.id,
        peekX: Math.max(-limit, Math.min(limit, px)),
        peekZ: Math.max(-limit, Math.min(limit, pz))
      };
    }
  }
  return best;
}

/**
 * Finds the nearest perimeter wooden quiver rack for crossbowman resupply.
 */
export function findNearestAmmoRack(
  selfX: number,
  selfZ: number,
  occupiedRackIds?: Set<number>
): { x: number; z: number; rackId: number } {
  let best = ARENA_AMMO_RACKS[0];
  let bestScore = Infinity;
  for (let i = 0; i < ARENA_AMMO_RACKS.length; i++) {
    const rack = ARENA_AMMO_RACKS[i];
    const dist = Math.hypot(rack.x - selfX, rack.z - selfZ);
    const occupiedPenalty = occupiedRackIds?.has(rack.id) ? 24 : 0;
    const score = dist + occupiedPenalty;
    if (score < bestScore) {
      bestScore = score;
      best = rack;
    }
  }
  return { x: best.x, z: best.z, rackId: best.id };
}

/**
 * Returns a unit steering vector pushing AI away from arming or active floor flame traps.
 */
export function getTrapAvoidanceVector(
  x: number,
  z: number,
  traps: ReadonlyArray<{ x: number; z: number; radius: number; state: string }>
): { vx: number; vz: number } {
  let vx = 0;
  let vz = 0;
  for (let i = 0; i < traps.length; i++) {
    const t = traps[i];
    if (t.state !== 'arming' && t.state !== 'active') continue;
    const dx = x - t.x;
    const dz = z - t.z;
    const dist = Math.hypot(dx, dz);
    const dangerR = t.radius + 3.4;
    if (dist < dangerR) {
      const nx = dist > 0.01 ? dx / dist : 1;
      const nz = dist > 0.01 ? dz / dist : 0;
      const weight = ((dangerR - dist) / dangerR) * (t.state === 'active' ? 1.55 : 1.1);
      // Radial push + subtle tangential slide so AI skirts around rather than stalling
      vx += (nx - nz * 0.45) * weight;
      vz += (nz + nx * 0.45) * weight;
    }
  }
  const len = Math.hypot(vx, vz);
  if (len > 1) {
    vx /= len;
    vz /= len;
  }
  return { vx, vz };
}

export interface LocationAtmosphereProfile {
  fogColor: string;
  fogDensity: number;
  ambientColor: string;
  ambientIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  sunColor: string;
  sunIntensity: number;
  fillColor: string;
  fillIntensity: number;
  torchColor: string;
  torchIntensity: number;
  runeHex: string;
  particleColor: string;
  particleSize: number;
  particleOpacity: number;
  particleMode: 'snow' | 'leaves' | 'petals' | 'embers' | 'void' | 'dust' | 'stars';
}

export function getLocationAtmosphereProfile(loc: LocationConfig): LocationAtmosphereProfile {
  const accent = extractHexOrFallback(loc.accentGlow, loc.skyColors[2] || '#38bdf8');
  const mode = loc.ambientParticles || 'dust';

  // Weather/biome-specific fog density and warm balanced illumination across all 20 locations
  let fogDensity = 0.0076;
  let ambientIntensity = 0.88;
  let hemiIntensity = 0.92;
  let sunIntensity = 1.62;
  let fillIntensity = 0.78;
  let torchColor = '#ffaa3b';
  let torchIntensity = 3.2;
  let particleSize = 0.28;
  let particleOpacity = 0.85;

  switch (loc.defaultWeather) {
    case 'fog':
      fogDensity = 0.0115;
      ambientIntensity = 0.80;
      hemiIntensity = 0.86;
      sunIntensity = 1.38;
      torchIntensity = 3.5;
      break;
    case 'storm':
      fogDensity = 0.0098;
      ambientIntensity = 0.78;
      hemiIntensity = 0.84;
      sunIntensity = 1.48;
      torchColor = '#fbbf24';
      torchIntensity = 3.4;
      break;
    case 'snow':
      fogDensity = 0.0092;
      ambientIntensity = 0.96;
      hemiIntensity = 0.98;
      sunIntensity = 1.72;
      torchColor = '#fb923c';
      break;
    case 'sand':
      fogDensity = 0.0095;
      ambientIntensity = 0.98;
      hemiIntensity = 0.95;
      sunIntensity = 1.78;
      torchColor = '#f59e0b';
      break;
    case 'rain':
      fogDensity = 0.0102;
      ambientIntensity = 0.80;
      hemiIntensity = 0.85;
      sunIntensity = 1.42;
      break;
    case 'petals':
      fogDensity = 0.0068;
      ambientIntensity = 0.94;
      hemiIntensity = 0.95;
      sunIntensity = 1.72;
      break;
    default:
      fogDensity = 0.0074;
      ambientIntensity = 0.90;
      sunIntensity = 1.65;
      break;
  }

  // Distinct thematic overrides per signature Gothic / Two Worlds / Fable location archetype
  if (mode === 'void') {
    torchColor = accent;
    torchIntensity = 3.5;
    ambientIntensity *= 0.92;
    particleSize = 0.34;
  } else if (mode === 'embers') {
    torchColor = '#ff6b2b';
    torchIntensity = 3.6;
    particleSize = 0.32;
    particleOpacity = 0.92;
  } else if (mode === 'snow') {
    particleSize = 0.30;
    particleOpacity = 0.88;
  } else if (mode === 'leaves' || mode === 'petals') {
    particleSize = 0.35;
    particleOpacity = 0.82;
  } else if (mode === 'stars') {
    particleSize = 0.32;
    particleOpacity = 0.90;
    torchColor = accent;
  }

  // Sunlit/golden sanctuaries (#3 Monastery, #5 Varant, #13 Sky Citadel, #19 Eternal Throne)
  if (loc.id === 3 || loc.id === 5 || loc.id === 19) {
    sunIntensity += 0.25;
    ambientIntensity += 0.12;
  }

  return {
    fogColor: loc.skyColors[0] || '#121826',
    fogDensity,
    ambientColor: loc.skyColors[1] || '#322b26',
    ambientIntensity,
    hemiSky: loc.skyColors[2] || '#4a423b',
    hemiGround: loc.groundColors[1] || '#241b14',
    hemiIntensity,
    sunColor: loc.skyColors[3] || '#cbd5e1',
    sunIntensity,
    fillColor: '#d97706',
    fillIntensity,
    torchColor,
    torchIntensity,
    runeHex: accent,
    particleColor: accent,
    particleSize,
    particleOpacity,
    particleMode: mode
  };
}

function extractHexOrFallback(glowStr: string | undefined, fallback: string): string {
  if (!glowStr) return fallback;
  if (glowStr.startsWith('#')) return glowStr;
  const match = glowStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
  if (!match) return fallback;
  const r = Math.max(0, Math.min(255, Number(match[1]))).toString(16).padStart(2, '0');
  const g = Math.max(0, Math.min(255, Number(match[2]))).toString(16).padStart(2, '0');
  const b = Math.max(0, Math.min(255, Number(match[3]))).toString(16).padStart(2, '0');
  return `#${r}${g}${b}`;
}
