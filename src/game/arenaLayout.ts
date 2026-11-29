import { LocationConfig } from './types';

export interface CoverObstacle {
  id: string;
  kind: 'pillar' | 'bastion' | 'sarcophagus' | 'lectern' | 'main_tomb' | 'cottage' | 'monolith' | 'gatehouse' | 'wall';
  x: number;
  z: number;
  radius: number;
  height: number;
  shape?: 'circle' | 'box';
  halfW?: number;
  halfD?: number;
  rotY?: number;
  secretId?: string;
  slideDx?: number;
  slideDz?: number;
  wallStyle?: 'cavern' | 'ayleid' | 'sanctum' | 'fortress' | 'dungeon' | 'crypt' | 'ceremonial' | 'throne';
}

export type KeepZoneStyle = 'dungeon' | 'crypt' | 'ceremonial' | 'throne' | 'sanctum';

export interface KeepArchwayLintelDef {
  id: string;
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  rotY?: number;
  clearHeight: number;
  style: KeepZoneStyle;
}

export interface SecretSwitchDef {
  id: string;
  secretId: string;
  x: number;
  z: number;
  facing: number;
  label: Record<'ru' | 'en' | 'zh', string>;
}

export interface ManaCrystalDef {
  id: string;
  kind: 'welkynd' | 'varla';
  x: number;
  z: number;
}

export interface PendulumTrapDef {
  id: string;
  x: number;
  z: number;
  axis: 'x' | 'z';
  halfSpan: number;
  periodSec: number;
  phaseOffset: number;
  pivotHeight: number;
  bladeHeight: number;
}

export interface DartTrapDef {
  id: string;
  x: number;
  z: number;
  dirX: number;
  dirZ: number;
  periodSec: number;
  phaseOffset: number;
  range: number;
}

export type StageArenaShape = 'cave' | 'circle' | 'octagon' | 'square' | 'valley';

export interface CastleStageMeta {
  stage: number;
  icon: string;
  shape: StageArenaShape;
  ceilingHeight: number;
  name: Record<'ru' | 'en' | 'zh', string>;
  subtitle: Record<'ru' | 'en' | 'zh', string>;
  thought: Record<'ru' | 'en' | 'zh', string>;
  accentHex: string;
  floorTint: string;
  wallTint: string;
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
  isOutdoor?: boolean;
}

export const CASTLE_STAGE_META: Record<number, CastleStageMeta> = {
  1: {
    stage: 1,
    icon: '🪨',
    shape: 'cave',
    ceilingHeight: 32,
    name: { ru: 'I · Пещерная темница', en: 'I · Cavern Dungeon', zh: 'I · 幽暗洞穴地牢' },
    subtitle: { ru: 'Сырой камень, мрак и 3 первых стража', en: 'Damp rock, darkness & 3 novice guardians', zh: '潮湿岩石、黑暗与3名初阶守卫' },
    thought: {
      ru: 'Голова раскалывается... Холодный камень и сырой мрак. Где я? Кто я?.. В руках лишь старый посох и слабая искра.',
      en: 'My head pounds... Cold stone and damp darkness. Where am I? Who am I?.. Only a worn staff and a faint spark in my hands.',
      zh: '头痛欲裂……冰冷岩石与潮湿黑暗。我在哪？我是谁？……手中只有一根旧法杖和微弱火花。'
    },
    accentHex: '#f59e0b',
    floorTint: '#161519',
    wallTint: '#26242b',
    fogColor: '#07080c',
    fogDensity: 0.0066,
    ambientColor: '#1e2430',
    ambientIntensity: 0.30,
    hemiSky: '#283142',
    hemiGround: '#110f12',
    hemiIntensity: 0.32,
    sunColor: '#64748b',
    sunIntensity: 0.40,
    fillColor: '#ea580c',
    fillIntensity: 0.26,
    torchColor: '#fb923c',
    torchIntensity: 2.2
  },
  2: {
    stage: 2,
    icon: '🏛️',
    shape: 'circle',
    ceilingHeight: 56,
    name: { ru: 'II · Круглая ротонда', en: 'II · Circular Rotunda', zh: 'II · 圆形穹顶大厅' },
    subtitle: { ru: 'Свет окулюса, колонны и 4 уворотливых стража', en: 'Oculus skylight, columns & 4 agile guards', zh: '天窗微光、石柱与4名敏捷守卫' },
    thought: {
      ru: 'Древняя ротонда и извилистые залы... Вспышки памяти возвращаются: я был магом Ордена. Но эти стражи двигаются куда быстрее!',
      en: 'Ancient rotundas and winding halls... Flashes of memory return: I was a mage of the Order. Yet these guards move far faster!',
      zh: '古老的穹顶与曲折回廊……记忆正在苏醒：我曾是圣团的法师。但这里的守卫闪避快得多！'
    },
    accentHex: '#2dd4bf',
    floorTint: '#16272c',
    wallTint: '#1f363d',
    fogColor: '#0b181d',
    fogDensity: 0.0046,
    ambientColor: '#253f4a',
    ambientIntensity: 0.56,
    hemiSky: '#5eead4',
    hemiGround: '#142024',
    hemiIntensity: 0.60,
    sunColor: '#99f6e4',
    sunIntensity: 0.98,
    fillColor: '#2dd4bf',
    fillIntensity: 0.45,
    torchColor: '#5eead4',
    torchIntensity: 2.8
  },
  3: {
    stage: 3,
    icon: '🕯️',
    shape: 'octagon',
    ceilingHeight: 92,
    name: { ru: 'III · Восьмиугольный зал', en: 'III · Octagonal Sanctum', zh: 'III · 八角圣殿大厅' },
    subtitle: { ru: 'Стрельчатые витражи и 5 закалённых воинов', en: 'Amber lancet windows & 5 seasoned warriors', zh: '琥珀尖顶彩窗与5名精锐战士' },
    thought: {
      ru: 'Восьмиугольный зал Ордена Стихий! Сила и память пробуждаются в моих руках — сквозь высокие витражи уже брезжит золотой свет.',
      en: 'The Octagonal Sanctum of the Order! Power and memory awaken in my hands — golden light already streams through the tall lancets.',
      zh: '元素圣团的八角圣殿！力量与记忆在掌中复苏——金色光芒已穿透高窗洒入。'
    },
    accentHex: '#fb923c',
    floorTint: '#2b1e16',
    wallTint: '#402c1e',
    fogColor: '#1a110b',
    fogDensity: 0.0035,
    ambientColor: '#483426',
    ambientIntensity: 0.78,
    hemiSky: '#fdba74',
    hemiGround: '#241810',
    hemiIntensity: 0.82,
    sunColor: '#fed7aa',
    sunIntensity: 1.40,
    fillColor: '#f59e0b',
    fillIntensity: 0.65,
    torchColor: '#ffaa3b',
    torchIntensity: 3.3
  },
  4: {
    stage: 4,
    icon: '👑',
    shape: 'square',
    ceilingHeight: 150,
    name: { ru: 'IV · Великий Тронный Зал', en: 'IV · Grand Throne Hall', zh: 'IV · 宏伟大王座厅' },
    subtitle: { ru: 'Алтарь Стихий, Гримуар и Босс Цитадели', en: 'Elemental Altar, Grimoire & Citadel Boss', zh: '元素祭坛、魔导书与城堡首领' },
    thought: {
      ru: 'Великий Тронный Зал и Древний Алтарь! За последними вратами — свобода. Я верну всё могущество и сокрушу стража цитадели!',
      en: 'The Grand Throne Hall and the Ancient Altar! Beyond the final gate lies freedom. I will reclaim my full power and shatter the Citadel guardian!',
      zh: '宏伟大王座厅与远古祭坛！穿过最后的大门便是自由。我将重掌巅峰力量，击碎城堡守护者！'
    },
    accentHex: '#c084fc',
    floorTint: '#24182e',
    wallTint: '#332040',
    fogColor: '#181024',
    fogDensity: 0.0028,
    ambientColor: '#443558',
    ambientIntensity: 0.94,
    hemiSky: '#e9d5ff',
    hemiGround: '#1e1429',
    hemiIntensity: 0.96,
    sunColor: '#fef3c7',
    sunIntensity: 1.70,
    fillColor: '#c084fc',
    fillIntensity: 0.78,
    torchColor: '#ffaa3b',
    torchIntensity: 3.5
  },
  5: {
    stage: 5,
    icon: '🌲',
    shape: 'valley',
    ceilingHeight: 200,
    name: { ru: 'V · Долина Миртаны', en: 'V · Valley of Myrtana', zh: 'V · 自由之谷' },
    subtitle: { ru: 'Свободный мир, река, звери и Маги Стихий', en: 'Free World, River, Wildlife & Elemental Mages', zh: '自由世界、河流、林间生灵与元素法师' },
    thought: {
      ru: 'Солнце, пение птиц и бескрайняя зелёная долина... Я вырвался из тьмы цитадели в Свободный мир Миртаны!',
      en: 'Warm sunlight, birdsong, and a boundless green valley... I have broken out of the citadel darkness into the Free World of Myrtana!',
      zh: '温暖阳光、鸟语花香与无垠翠谷……我终于冲破城堡的黑暗，踏入了米尔塔纳的自由世界！'
    },
    accentHex: '#4ade80',
    floorTint: '#3b6e38',
    wallTint: '#5c4d3c',
    fogColor: '#9bd4ed',
    fogDensity: 0.0044,
    ambientColor: '#dbeafe',
    ambientIntensity: 1.08,
    hemiSky: '#93c5fd',
    hemiGround: '#3f6212',
    hemiIntensity: 1.18,
    sunColor: '#fffbeb',
    sunIntensity: 2.15,
    fillColor: '#bae6fd',
    fillIntensity: 0.68,
    torchColor: '#fbbf24',
    torchIntensity: 2.0,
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

export interface UndeadSpawnDef {
  id: number;
  kind: 'tomb' | 'rubble';
  x: number;
  z: number;
  rotY: number;
  dirX: number;
  dirZ: number;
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

export interface Vec2XZ {
  x: number;
  z: number;
}

export type CastleFloorZone =
  | { id: string; style: KeepZoneStyle; kind: 'rect'; cx: number; cz: number; halfW: number; halfD: number; baseY?: number }
  | { id: string; style: KeepZoneStyle; kind: 'circle'; cx: number; cz: number; r: number; baseY?: number }
  | { id: string; style: KeepZoneStyle; kind: 'poly'; vertices: Vec2XZ[]; baseY?: number };

export interface KeepExteriorWallSeg {
  x: number;
  z: number;
  length: number;
  rotY: number;
  style: KeepZoneStyle;
  zoneId: string;
}

export type KeepElevationZone =
  | {
      id: string;
      kind: 'plateau';
      shape: 'rect' | 'poly';
      x?: number;
      z?: number;
      halfW?: number;
      halfD?: number;
      vertices?: Vec2XZ[];
      y: number;
      style: KeepZoneStyle;
      hasBalustrade?: boolean;
      openSides?: Array<'n' | 's' | 'e' | 'w'>;
    }
  | {
      id: string;
      kind: 'ramp' | 'stairs';
      x0: number;
      z0: number;
      y0: number;
      x1: number;
      z1: number;
      y1: number;
      halfWidth: number;
      stepCount?: number;
      style: KeepZoneStyle;
    };

export const ARENA_BOUND = 205;
export const ALTAR_CENTER_X = 24;
export const ALTAR_CENTER_Z = 34;
export const NORTH_GATE_X = 24;
export const NORTH_GATE_Z = -176.5;
export const KEEP_PLAYER_SPAWN = { x: -140, z: 110, yaw: Math.PI * 0.48 };
export const OCT_SANCTUM_POS = { x: 46, z: -62, apothem: 22.0 };
export const THRONE_DAIS_POS = { x: 156, z: 14, halfW: 9.5, halfD: 11.5, height: 1.5, baseY: 3.5 };

function buildRegularPolygon(cx: number, cz: number, r: number, sides: number, rotOffset = 0): Vec2XZ[] {
  const pts: Vec2XZ[] = [];
  for (let i = 0; i < sides; i++) {
    const a = rotOffset + (i * Math.PI * 2) / sides;
    pts.push({
      x: Math.round((cx + Math.cos(a) * r) * 10) / 10,
      z: Math.round((cz + Math.sin(a) * r) * 10) / 10
    });
  }
  return pts;
}

function buildJaggedCavernPolygon(cx: number, cz: number, baseR: number, verticesCount = 14): Vec2XZ[] {
  const pts: Vec2XZ[] = [];
  for (let i = 0; i < verticesCount; i++) {
    const a = (i * Math.PI * 2) / verticesCount;
    const jitter = baseR + Math.sin(i * 2.3 + 0.6) * 5.8 + Math.cos(i * 3.7) * 3.4;
    pts.push({
      x: Math.round((cx + Math.cos(a) * jitter) * 10) / 10,
      z: Math.round((cz + Math.sin(a) * jitter) * 10) / 10
    });
  }
  return pts;
}

function buildSpiralRibbonPolygon(
  cx: number,
  cz: number,
  startAng: number,
  endAng: number,
  rInnerStart: number,
  rInnerEnd: number,
  width: number,
  steps = 18
): Vec2XZ[] {
  const outer: Vec2XZ[] = [];
  const inner: Vec2XZ[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const ang = startAng + (endAng - startAng) * t;
    const rIn = rInnerStart + (rInnerEnd - rInnerStart) * t;
    const rOut = rIn + width;
    outer.push({
      x: Math.round((cx + Math.cos(ang) * rOut) * 10) / 10,
      z: Math.round((cz + Math.sin(ang) * rOut) * 10) / 10
    });
    inner.push({
      x: Math.round((cx + Math.cos(ang) * rIn) * 10) / 10,
      z: Math.round((cz + Math.sin(ang) * rIn) * 10) / 10
    });
  }
  return [...outer, ...inner.reverse()];
}

/**
 * 2.2x Giant Asymmetrical Multi-Shape RPG Labyrinth:
 * - Organic 14-vertex jagged cavern (SW spawn)
 * - Triangular prism vestibule
 * - Sweeping 255-deg curved spiral corridor coiling around a Secret Diamond Vault
 * - Hexagonal NW Oculus Rotunda with elevated +4.5m perimeter balcony & dual ramps
 * - Angled S-bend serpentine wrapping a -3.8m Sunken Crypt Pit with twin ramps & secret shortcut
 * - Split-level Central Courtyard with -4.5m Sunken Battle Pit, +4.2m Two-Worlds Overlook Balcony & Star/Octagonal Sanctum
 * - 40-deg Diagonal Rhomboid Gallery -> Dark NE Tomb Tower -> North Curved Arcade -> Portcullis Exit
 * - Grand Royal East Throne Nave + Heptagonal Apse with +3.5m Throne Terrace & Royal Staircase
 */
export const CASTLE_KEEP_ZONES: CastleFloorZone[] = [
  { id: 'sw_cavern', style: 'dungeon', kind: 'poly', vertices: buildJaggedCavernPolygon(-136, 108, 41, 14) },
  {
    id: 'sw_triangle',
    style: 'crypt',
    kind: 'poly',
    vertices: [
      { x: -112, z: 146 },
      { x: -108, z: 62 },
      { x: -28, z: 108 }
    ]
  },
  {
    id: 'west_spiral',
    style: 'crypt',
    kind: 'poly',
    vertices: buildSpiralRibbonPolygon(-84, 18, Math.PI * 0.44, Math.PI * 1.90, 52, 38, 24, 20)
  },
  {
    id: 'west_diamond_vault',
    style: 'dungeon',
    kind: 'poly',
    vertices: [
      { x: -82, z: -12 },
      { x: -54, z: 16 },
      { x: -82, z: 44 },
      { x: -110, z: 16 }
    ]
  },
  { id: 'west_vault_neck', style: 'crypt', kind: 'rect', cx: -45, cz: 16, halfW: 13, halfD: 9 },
  { id: 'nw_hex_rotunda', style: 'crypt', kind: 'poly', vertices: buildRegularPolygon(-74, -88, 54, 6, Math.PI / 6) },
  {
    id: 'south_serpentine_w',
    style: 'ceremonial',
    kind: 'poly',
    vertices: [
      { x: -58, z: 90 },
      { x: 22, z: 124 },
      { x: 10, z: 156 },
      { x: -68, z: 122 }
    ]
  },
  { id: 'south_sunken_pit', style: 'dungeon', kind: 'poly', vertices: buildRegularPolygon(24, 128, 32, 8, Math.PI / 8), baseY: -3.8 },
  {
    id: 'south_serpentine_e',
    style: 'ceremonial',
    kind: 'poly',
    vertices: [
      { x: 36, z: 120 },
      { x: 118, z: 82 },
      { x: 132, z: 114 },
      { x: 48, z: 152 }
    ]
  },
  { id: 'se_oct_tower', style: 'ceremonial', kind: 'poly', vertices: buildRegularPolygon(122, 102, 36, 8, Math.PI / 8) },
  { id: 'central_courtyard', style: 'ceremonial', kind: 'rect', cx: 22, cz: -16, halfW: 62, halfD: 122 },
  { id: 'throne_nave', style: 'throne', kind: 'rect', cx: 122, cz: 14, halfW: 42, halfD: 64 },
  { id: 'throne_heptagon_apse', style: 'throne', kind: 'poly', vertices: buildRegularPolygon(164, 14, 28, 7, 0) },
  {
    id: 'ne_diagonal_gallery',
    style: 'crypt',
    kind: 'poly',
    vertices: [
      { x: 70, z: -50 },
      { x: 108, z: -140 },
      { x: 142, z: -126 },
      { x: 104, z: -36 }
    ]
  },
  { id: 'ne_tower', style: 'crypt', kind: 'circle', cx: 124, cz: -136, r: 34 },
  {
    id: 'north_arcade',
    style: 'crypt',
    kind: 'poly',
    vertices: [
      { x: 102, z: -120 },
      { x: 26, z: -142 },
      { x: 22, z: -172 },
      { x: 108, z: -152 }
    ]
  },
  { id: 'north_exit_alcove', style: 'ceremonial', kind: 'rect', cx: NORTH_GATE_X, cz: -158, halfW: 20, halfD: 20 }
];

/**
 * Multi-level RPG Elevation Architecture (Balconies, Terraces, Sunken Pits, Ramps & Grand Staircases)
 */
export const KEEP_ELEVATION_ZONES: KeepElevationZone[] = [
  // 1. Southern Sunken Crypt Pit (-3.8m) + West Ramp & East Staircase
  {
    id: 'elev_south_pit',
    kind: 'plateau',
    shape: 'rect',
    x: 24,
    z: 128,
    halfW: 14,
    halfD: 14,
    y: -3.8,
    style: 'dungeon'
  },
  {
    id: 'ramp_south_pit_w',
    kind: 'ramp',
    x0: -14,
    z0: 128,
    y0: 0,
    x1: 10,
    z1: 128,
    y1: -3.8,
    halfWidth: 8.5,
    style: 'dungeon'
  },
  {
    id: 'stairs_south_pit_e',
    kind: 'stairs',
    x0: 62,
    z0: 128,
    y0: 0,
    x1: 38,
    z1: 128,
    y1: -3.8,
    halfWidth: 8.5,
    stepCount: 12,
    style: 'ceremonial'
  },

  // 2. NW Hexagonal Rotunda Elevated Balcony (+4.5m) + Dual Ramps
  {
    id: 'elev_nw_balcony',
    kind: 'plateau',
    shape: 'rect',
    x: -96,
    z: -88,
    halfW: 14,
    halfD: 20,
    y: 4.5,
    style: 'crypt',
    hasBalustrade: true,
    openSides: ['n', 's']
  },
  {
    id: 'ramp_nw_s',
    kind: 'ramp',
    x0: -82,
    z0: -48,
    y0: 0,
    x1: -96,
    z1: -68,
    y1: 4.5,
    halfWidth: 7.2,
    style: 'crypt'
  },
  {
    id: 'stairs_nw_n',
    kind: 'stairs',
    x0: -80,
    z0: -126,
    y0: 0,
    x1: -96,
    z1: -108,
    y1: 4.5,
    halfWidth: 7.2,
    stepCount: 14,
    style: 'crypt'
  },

  // 3. Central Courtyard Sunken Battle Pit (-4.5m) + Twin Access Ramps/Stairs
  {
    id: 'elev_courtyard_pit',
    kind: 'plateau',
    shape: 'rect',
    x: -4,
    z: -42,
    halfW: 16,
    halfD: 24,
    y: -4.5,
    style: 'dungeon'
  },
  {
    id: 'stairs_courtyard_pit_s',
    kind: 'stairs',
    x0: -4,
    z0: -2,
    y0: 0,
    x1: -4,
    z1: -18,
    y1: -4.5,
    halfWidth: 8.5,
    stepCount: 14,
    style: 'ceremonial'
  },
  {
    id: 'ramp_courtyard_pit_e',
    kind: 'ramp',
    x0: 24,
    z0: -42,
    y0: 0,
    x1: 12,
    z1: -42,
    y1: -4.5,
    halfWidth: 8.0,
    style: 'crypt'
  },

  // 4. Central Courtyard Two-Worlds Elevated Overlook Balcony (+4.2m) overlooking the Pit
  {
    id: 'elev_courtyard_balcony',
    kind: 'plateau',
    shape: 'rect',
    x: -30,
    z: -24,
    halfW: 9,
    halfD: 34,
    y: 4.2,
    style: 'ceremonial',
    hasBalustrade: true,
    openSides: ['s']
  },
  {
    id: 'ramp_courtyard_balcony',
    kind: 'ramp',
    x0: -30,
    z0: 32,
    y0: 0,
    x1: -30,
    z1: 10,
    y1: 4.2,
    halfWidth: 8.0,
    style: 'ceremonial'
  },

  // 5. Grand Royal Throne Terrace (+3.5m) + Monumental Staircase
  {
    id: 'elev_throne_terrace',
    kind: 'plateau',
    shape: 'rect',
    x: 162,
    z: 14,
    halfW: 26,
    halfD: 32,
    y: 3.5,
    style: 'throne',
    hasBalustrade: true,
    openSides: ['w']
  },
  {
    id: 'stairs_throne_royal',
    kind: 'stairs',
    x0: 114,
    z0: 14,
    y0: 0,
    x1: 136,
    z1: 14,
    y1: 3.5,
    halfWidth: 13.0,
    stepCount: 12,
    style: 'throne'
  }
];

function isPointInPolygonXZ(x: number, z: number, verts: Vec2XZ[]): boolean {
  let inside = false;
  for (let i = 0, j = verts.length - 1; i < verts.length; j = i++) {
    const xi = verts[i].x;
    const zi = verts[i].z;
    const xj = verts[j].x;
    const zj = verts[j].z;
    const intersect = zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function closestPointOnPolygonXZ(x: number, z: number, verts: Vec2XZ[]): { x: number; z: number; nx: number; nz: number } {
  let bestX = verts[0].x;
  let bestZ = verts[0].z;
  let bestNx = 0;
  let bestNz = 1;
  let bestDistSq = Infinity;
  for (let i = 0; i < verts.length; i++) {
    const a = verts[i];
    const b = verts[(i + 1) % verts.length];
    const abx = b.x - a.x;
    const abz = b.z - a.z;
    const lenSq = abx * abx + abz * abz || 1;
    const t = Math.max(0, Math.min(1, ((x - a.x) * abx + (z - a.z) * abz) / lenSq));
    const px = a.x + abx * t;
    const pz = a.z + abz * t;
    const dx = x - px;
    const dz = z - pz;
    const dSq = dx * dx + dz * dz;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestX = px;
      bestZ = pz;
      const len = Math.sqrt(lenSq);
      bestNx = -abz / len;
      bestNz = abx / len;
    }
  }
  return { x: bestX, z: bestZ, nx: bestNx, nz: bestNz };
}

function isPointInsideSingleZone(x: number, z: number, zone: CastleFloorZone, margin = 0): boolean {
  if (zone.kind === 'rect') {
    const hw = Math.max(1, zone.halfW - margin);
    const hd = Math.max(1, zone.halfD - margin);
    return Math.abs(x - zone.cx) <= hw && Math.abs(z - zone.cz) <= hd;
  }
  if (zone.kind === 'circle') {
    const r = Math.max(1, zone.r - margin);
    const dx = x - zone.cx;
    const dz = z - zone.cz;
    return dx * dx + dz * dz <= r * r;
  }
  if (!isPointInPolygonXZ(x, z, zone.vertices)) return false;
  if (margin <= 0.01) return true;
  const closest = closestPointOnPolygonXZ(x, z, zone.vertices);
  const dSq = (x - closest.x) * (x - closest.x) + (z - closest.z) * (z - closest.z);
  return dSq >= margin * margin;
}

function clampPointToSingleZone(x: number, z: number, zone: CastleFloorZone, margin = 0): { x: number; z: number } {
  if (zone.kind === 'rect') {
    const hw = Math.max(1, zone.halfW - margin);
    const hd = Math.max(1, zone.halfD - margin);
    return {
      x: Math.max(zone.cx - hw, Math.min(zone.cx + hw, x)),
      z: Math.max(zone.cz - hd, Math.min(zone.cz + hd, z))
    };
  }
  if (zone.kind === 'circle') {
    const r = Math.max(1, zone.r - margin);
    const dx = x - zone.cx;
    const dz = z - zone.cz;
    const dist = Math.hypot(dx, dz);
    if (dist <= r || dist < 0.0001) return { x, z };
    return {
      x: zone.cx + (dx / dist) * r,
      z: zone.cz + (dz / dist) * r
    };
  }
  const inside = isPointInPolygonXZ(x, z, zone.vertices);
  const closest = closestPointOnPolygonXZ(x, z, zone.vertices);
  const dist = Math.hypot(x - closest.x, z - closest.z);
  if (inside && dist >= margin) return { x, z };
  // Compute polygon centroid to push inward safely
  let cx = 0;
  let cz = 0;
  for (let i = 0; i < zone.vertices.length; i++) {
    cx += zone.vertices[i].x;
    cz += zone.vertices[i].z;
  }
  cx /= zone.vertices.length;
  cz /= zone.vertices.length;
  const toCx = cx - closest.x;
  const toCz = cz - closest.z;
  const toLen = Math.hypot(toCx, toCz) || 1;
  return {
    x: closest.x + (toCx / toLen) * Math.max(0.2, margin),
    z: closest.z + (toCz / toLen) * Math.max(0.2, margin)
  };
}

export function isPointInKeep(x: number, z: number, margin = 0, excludeZoneId?: string): boolean {
  for (let i = 0; i < CASTLE_KEEP_ZONES.length; i++) {
    const zone = CASTLE_KEEP_ZONES[i];
    if (excludeZoneId && zone.id === excludeZoneId) continue;
    if (isPointInsideSingleZone(x, z, zone, margin)) return true;
  }
  return false;
}

export function clampToKeep(
  x: number,
  z: number,
  margin = 0,
  allowNorthGate = false
): { x: number; z: number; clamped: boolean } {
  if (allowNorthGate && Math.abs(x - NORTH_GATE_X) < 10.5 && z < NORTH_GATE_Z + 14) {
    const minZ = NORTH_GATE_Z - 12.0;
    if (z < minZ) return { x, z: minZ, clamped: true };
    return { x, z, clamped: false };
  }
  if (isPointInKeep(x, z, margin)) {
    return { x, z, clamped: false };
  }
  let bestX = x;
  let bestZ = z;
  let bestDistSq = Infinity;
  for (let i = 0; i < CASTLE_KEEP_ZONES.length; i++) {
    const c = clampPointToSingleZone(x, z, CASTLE_KEEP_ZONES[i], margin);
    const dx = c.x - x;
    const dz = c.z - z;
    const dSq = dx * dx + dz * dz;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestX = c.x;
      bestZ = c.z;
    }
  }
  return { x: bestX, z: bestZ, clamped: true };
}

let cachedExteriorWalls: KeepExteriorWallSeg[] | null = null;

/**
 * Extracts watertight exterior stone wall segments along the outer perimeter of CASTLE_KEEP_ZONES
 * (rectangles, circles, spirals, triangles, diamonds, hexagons, heptagons, jagged caves)
 * while leaving the North Portcullis archway open.
 */
export function getKeepExteriorWallSegments(): KeepExteriorWallSeg[] {
  if (cachedExteriorWalls) return cachedExteriorWalls;
  const segs: KeepExteriorWallSeg[] = [];

  const isGateOpening = (x: number, z: number) =>
    Math.abs(x - NORTH_GATE_X) < 11.5 && z <= NORTH_GATE_Z + 3.5;

  const sampleEdgeSegments = (
    len: number,
    nx: number,
    nz: number,
    rotY: number,
    style: KeepZoneStyle,
    zoneId: string,
    ptAt: (t: number) => Vec2XZ
  ) => {
    const step = 2.5;
    const count = Math.max(1, Math.round(len / step));
    const ds = len / count;
    let runStart: number | null = null;

    for (let i = 0; i <= count; i++) {
      let isExt = false;
      if (i < count) {
        const p = ptAt((i + 0.5) * ds);
        const testX = p.x + nx * 1.15;
        const testZ = p.z + nz * 1.15;
        isExt = !isPointInKeep(testX, testZ, -0.05) && !isGateOpening(p.x, p.z);
      }
      if (isExt && runStart === null) {
        runStart = i * ds;
      } else if (!isExt && runStart !== null) {
        const runEnd = i * ds;
        const mid = (runStart + runEnd) * 0.5;
        const mp = ptAt(mid);
        segs.push({
          x: mp.x + nx * 1.65,
          z: mp.z + nz * 1.65,
          length: runEnd - runStart + 2.9,
          rotY,
          style,
          zoneId
        });
        runStart = null;
      }
    }
  };

  for (const zone of CASTLE_KEEP_ZONES) {
    if (zone.kind === 'rect') {
      const edges: Array<{ len: number; nx: number; nz: number; rotY: number; ptAt: (t: number) => Vec2XZ }> = [
        { len: zone.halfW * 2, nx: 0, nz: -1, rotY: 0, ptAt: t => ({ x: zone.cx - zone.halfW + t, z: zone.cz - zone.halfD }) },
        { len: zone.halfW * 2, nx: 0, nz: 1, rotY: Math.PI, ptAt: t => ({ x: zone.cx - zone.halfW + t, z: zone.cz + zone.halfD }) },
        { len: zone.halfD * 2, nx: 1, nz: 0, rotY: -Math.PI / 2, ptAt: t => ({ x: zone.cx + zone.halfW, z: zone.cz - zone.halfD + t }) },
        { len: zone.halfD * 2, nx: -1, nz: 0, rotY: Math.PI / 2, ptAt: t => ({ x: zone.cx - zone.halfW, z: zone.cz - zone.halfD + t }) }
      ];
      for (const edge of edges) {
        sampleEdgeSegments(edge.len, edge.nx, edge.nz, edge.rotY, zone.style, zone.id, edge.ptAt);
      }
    } else if (zone.kind === 'circle') {
      const steps = 40;
      const dTheta = (Math.PI * 2) / steps;
      const chord = 2 * zone.r * Math.sin(dTheta * 0.5) * 1.2;
      for (let i = 0; i < steps; i++) {
        const theta = (i + 0.5) * dTheta;
        const nx = Math.cos(theta);
        const nz = Math.sin(theta);
        const testX = zone.cx + nx * (zone.r + 1.05);
        const testZ = zone.cz + nz * (zone.r + 1.05);
        if (isPointInKeep(testX, testZ, -0.05, zone.id)) continue;
        if (isGateOpening(zone.cx + nx * zone.r, zone.cz + nz * zone.r)) continue;
        segs.push({
          x: zone.cx + nx * (zone.r + 1.65),
          z: zone.cz + nz * (zone.r + 1.65),
          length: chord,
          rotY: -theta + Math.PI / 2,
          style: zone.style,
          zoneId: zone.id
        });
      }
    } else {
      // Arbitrary polygon (determine outward normal per edge dynamically)
      const verts = zone.vertices;
      for (let i = 0; i < verts.length; i++) {
        const a = verts[i];
        const b = verts[(i + 1) % verts.length];
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const len = Math.hypot(dx, dz);
        if (len < 0.5) continue;
        const tx = dx / len;
        const tz = dz / len;
        // Pick normal pointing outside the polygon
        let nx = -tz;
        let nz = tx;
        const mx = (a.x + b.x) * 0.5;
        const mz = (a.z + b.z) * 0.5;
        if (isPointInPolygonXZ(mx + nx * 0.6, mz + nz * 0.6, verts)) {
          nx = -nx;
          nz = -nz;
        }
        const rotY = Math.atan2(-nx, -nz);
        sampleEdgeSegments(len, nx, nz, rotY, zone.style, zone.id, t => ({
          x: a.x + tx * t,
          z: a.z + tz * t
        }));
      }
    }
  }

  cachedExteriorWalls = segs;
  return segs;
}

// Stepped octagonal central stone altar (Stage 4 inside spacious central courtyard)
export const ALTAR_TIERS: AltarTierDef[] = [
  { radius: 14.5, height: 0.60, segments: 8 },
  { radius: 10.6, height: 1.20, segments: 8 },
  { radius: 6.8, height: 1.80, segments: 8 }
];

// Central Gothic Oak & Wrought-Iron Altar Lectern with hovering Grimoire
export const ARENA_ALTAR_LECTERN = {
  x: ALTAR_CENTER_X,
  z: ALTAR_CENTER_Z,
  baseY: ALTAR_TIERS[2].height,
  radius: 1.55,
  height: ALTAR_TIERS[2].height + 3.8,
  interactRadius: 6.2
};

// Grand Main Tomb Sarcophagus inside the Dark NE Round Tower
export const MAIN_TOMB_POS = {
  x: 124,
  z: -136,
  radius: 3.8,
  height: 3.8,
  interactRadius: 7.4
};

// Undead Emergence Sources (Physical Sarcophagi & Collapsed Wall Rubble Breaches — ZERO portals!)
export const KEEP_UNDEAD_SPAWNS: UndeadSpawnDef[] = [
  {
    id: 0,
    kind: 'tomb',
    x: -76,
    z: 108,
    rotY: Math.PI * 0.25,
    dirX: Math.SQRT1_2,
    dirZ: Math.SQRT1_2,
    name: 'Саркофаг треугольного зала'
  },
  {
    id: 1,
    kind: 'rubble',
    x: 24,
    z: 128,
    rotY: Math.PI,
    dirX: 0,
    dirZ: -1,
    name: 'Завал южной утопленной ямы'
  },
  {
    id: 2,
    kind: 'tomb',
    x: -136,
    z: 18,
    rotY: Math.PI * 0.5,
    dirX: 1,
    dirZ: 0,
    name: 'Гробница западной спирали'
  },
  {
    id: 3,
    kind: 'rubble',
    x: -54,
    z: -124,
    rotY: 0.35,
    dirX: 0.34,
    dirZ: 0.94,
    name: 'Обвал шестиугольной ротонды'
  },
  {
    id: 4,
    kind: 'tomb',
    x: -4,
    z: -42,
    rotY: 0,
    dirX: 0,
    dirZ: 1,
    name: 'Саркофаг боевой ямы'
  },
  {
    id: 5,
    kind: 'rubble',
    x: 122,
    z: 102,
    rotY: -Math.PI * 0.65,
    dirX: -0.89,
    dirZ: -0.45,
    name: 'Пролом юго-восточной башни'
  },
  {
    id: 6,
    kind: 'tomb',
    x: 106,
    z: -84,
    rotY: -Math.PI * 0.65,
    dirX: -0.89,
    dirZ: 0.45,
    name: 'Саркофаг диагональной крипты'
  },
  {
    id: 7,
    kind: 'rubble',
    x: 46,
    z: -62,
    rotY: -Math.PI * 0.5,
    dirX: -1,
    dirZ: 0,
    name: 'Разлом восьмиугольного святилища'
  }
];

export const CASTLE_TOMB_SPAWN_POINTS: Array<{ id: number; x: number; z: number; rotY: number; name: string }> =
  KEEP_UNDEAD_SPAWNS.map(s => ({ id: s.id, x: s.x, z: s.z, rotY: s.rotY, name: s.name }));

// Build the Freestanding Octagonal Inner Sanctum walls at (46, -62) with THREE staggered doorways (0, 3, 5)
const OCT_SANCTUM_CX = OCT_SANCTUM_POS.x;
const OCT_SANCTUM_CZ = OCT_SANCTUM_POS.z;
const OCT_SANCTUM_APOTHEM = OCT_SANCTUM_POS.apothem;
function buildOctagonSanctumWalls(wallHeight: number): CoverObstacle[] {
  return [1, 2, 4, 6, 7].map(sideIdx => {
    const ang = (sideIdx * Math.PI) / 4; // skips 0 (East), 3 (SW), 5 (NW)
    return {
      id: `oct_sanctum_wall_${sideIdx}`,
      kind: 'wall' as const,
      shape: 'box' as const,
      wallStyle: 'sanctum' as const,
      x: Math.round((OCT_SANCTUM_CX + Math.cos(ang) * OCT_SANCTUM_APOTHEM) * 10) / 10,
      z: Math.round((OCT_SANCTUM_CZ + Math.sin(ang) * OCT_SANCTUM_APOTHEM) * 10) / 10,
      halfW: 9.5,
      halfD: 2.0,
      rotY: -ang + Math.PI / 2,
      radius: 9.6,
      height: wallHeight
    };
  });
}

// Overhead archway lintels bridging doorway gaps from y = clearHeight up to ceilingHeight
export function getKeepArchwayLintels(): KeepArchwayLintelDef[] {
  const lintels: KeepArchwayLintelDef[] = [
    // Central <-> West Wing archways
    { id: 'lintel_w_nw', x: -38, z: -98, halfW: 2.4, halfD: 18, clearHeight: 13.0, style: 'crypt' },
    { id: 'lintel_w_spiral', x: -38, z: -4, halfW: 2.4, halfD: 14, clearHeight: 12.0, style: 'crypt' },
    // Central <-> Throne Nave Royal Grand Arch
    { id: 'lintel_throne_arch', x: 82, z: 14, halfW: 2.6, halfD: 18, clearHeight: 14.5, style: 'throne' },
    // Central <-> South Pit Secret Archway
    { id: 'lintel_south_arch', x: 24, z: 100, halfW: 16, halfD: 2.3, clearHeight: 12.5, style: 'ceremonial' },
    // Throne Nave <-> SE Tower & NE Diagonal Gallery
    { id: 'lintel_throne_se', x: 122, z: 74, halfW: 18, halfD: 2.4, clearHeight: 13.0, style: 'throne' },
    { id: 'lintel_throne_ne', x: 92, z: -44, halfW: 16, halfD: 2.4, rotY: 0.4, clearHeight: 12.5, style: 'crypt' },
    // Central Courtyard -> North Portcullis Alcove
    { id: 'lintel_north_portal', x: 24, z: -138, halfW: 18, halfD: 2.4, clearHeight: 14.0, style: 'ceremonial' }
  ];
  for (const sideIdx of [0, 3, 5]) {
    const ang = (sideIdx * Math.PI) / 4;
    lintels.push({
      id: `lintel_sanctum_${sideIdx}`,
      x: Math.round((OCT_SANCTUM_CX + Math.cos(ang) * OCT_SANCTUM_APOTHEM) * 10) / 10,
      z: Math.round((OCT_SANCTUM_CZ + Math.sin(ang) * OCT_SANCTUM_APOTHEM) * 10) / 10,
      halfW: 9.8,
      halfD: 2.0,
      rotY: -ang + Math.PI / 2,
      clearHeight: 13.0,
      style: 'sanctum'
    });
  }
  return lintels;
}

// Interior architectural partitions (ALL FULL HEIGHT TO CEILING, angled/diagonal/curved framing), pillars, dais, sarcophagi & 3 secret vault walls
function buildKeepInteriorObstacles(stage: number): CoverObstacle[] {
  const colHeight = CASTLE_STAGE_META[stage]?.ceilingHeight || 48;

  const base: CoverObstacle[] = [
    // Grand Main Tomb in Dark NE Tower
    { id: `main_tomb_${stage}`, kind: 'main_tomb', x: MAIN_TOMB_POS.x, z: MAIN_TOMB_POS.z, radius: MAIN_TOMB_POS.radius, height: MAIN_TOMB_POS.height },
    // Freestanding Octagonal Inner Sanctum in Central Courtyard (full ceiling height, 3 entrances)
    ...buildOctagonSanctumWalls(colHeight),
    // Angled Diagonal & Asymmetric Partition Walls (full height to ceiling, wide airy doorways)
    { id: 'keep_part_w_mid', kind: 'wall', shape: 'box', wallStyle: 'crypt', x: -38, z: -42, halfW: 2.3, halfD: 24, radius: 24, height: colHeight },
    { id: 'keep_part_w_south', kind: 'wall', shape: 'box', wallStyle: 'ceremonial', x: -38, z: 54, halfW: 2.3, halfD: 28, radius: 28, height: colHeight },
    { id: 'keep_part_e_mid', kind: 'wall', shape: 'box', wallStyle: 'throne', x: 82, z: -18, halfW: 2.4, halfD: 16, radius: 16, height: colHeight },
    { id: 'keep_part_e_south', kind: 'wall', shape: 'box', wallStyle: 'throne', x: 82, z: 54, halfW: 2.4, halfD: 22, radius: 22, height: colHeight },
    // Diagonal Wing Dividers inside Central Courtyard & South Serpentine
    { id: 'keep_diag_sw', kind: 'wall', shape: 'box', wallStyle: 'dungeon', x: -58, z: 108, halfW: 12, halfD: 2.2, rotY: -0.58, radius: 12, height: colHeight },
    { id: 'keep_diag_ne_1', kind: 'wall', shape: 'box', wallStyle: 'crypt', x: 108, z: -88, halfW: 11, halfD: 2.2, rotY: 0.72, radius: 11, height: colHeight },
    { id: 'keep_part_s_pit_w', kind: 'wall', shape: 'box', wallStyle: 'ceremonial', x: 1, z: 100, halfW: 7.5, halfD: 2.3, radius: 7.5, height: colHeight },
    { id: 'keep_part_s_pit_e', kind: 'wall', shape: 'box', wallStyle: 'ceremonial', x: 47, z: 100, halfW: 7.5, halfD: 2.3, radius: 7.5, height: colHeight },
    // 3 Secret Sliding Stone Vault Walls (opened by the 3 Keep Masonry Switches!)
    {
      id: 'keep_sec_west_spiral',
      kind: 'wall',
      shape: 'box',
      wallStyle: 'dungeon',
      x: -41,
      z: 16,
      halfW: 2.3,
      halfD: 10.5,
      radius: 10.5,
      height: colHeight,
      secretId: 'sec_west_spiral',
      slideDz: -16.5
    },
    {
      id: 'keep_sec_south_pit',
      kind: 'wall',
      shape: 'box',
      wallStyle: 'ceremonial',
      x: 24,
      z: 100,
      halfW: 15.5,
      halfD: 2.3,
      radius: 15.5,
      height: colHeight,
      secretId: 'sec_south_pit',
      slideDx: -24.0
    },
    {
      id: 'keep_sec_throne_flank',
      kind: 'wall',
      shape: 'box',
      wallStyle: 'throne',
      x: 106,
      z: -48,
      halfW: 15.5,
      halfD: 2.3,
      rotY: 0.35,
      radius: 15.5,
      height: colHeight,
      secretId: 'sec_throne_flank',
      slideDx: 22.0
    },
    // Solid Throne Bastion on the +3.5m Royal Throne Terrace
    {
      id: 'throne_dais_block',
      kind: 'bastion',
      shape: 'box',
      wallStyle: 'throne',
      x: THRONE_DAIS_POS.x + 5,
      z: THRONE_DAIS_POS.z,
      halfW: 4.5,
      halfD: 6.5,
      radius: 6.5,
      height: 9.0
    },
    // Spacious Towering Columns framing galleries, courtyard, spiral, and Grand Throne Nave
    { id: 'keep_col_cavern', kind: 'pillar', x: -120, z: 96, radius: 3.4, height: colHeight },
    { id: 'keep_col_spiral_w', kind: 'pillar', x: -146, z: 18, radius: 3.3, height: colHeight },
    { id: 'keep_col_spiral_n', kind: 'pillar', x: -84, z: -42, radius: 3.3, height: colHeight },
    { id: 'keep_col_hex_center', kind: 'pillar', x: -60, z: -88, radius: 3.5, height: colHeight },
    { id: 'keep_col_courtyard_n', kind: 'pillar', x: 24, z: -112, radius: 3.6, height: colHeight },
    { id: 'keep_col_courtyard_s', kind: 'pillar', x: -10, z: 54, radius: 3.6, height: colHeight },
    { id: 'keep_col_se_tower', kind: 'pillar', x: 136, z: 104, radius: 3.5, height: colHeight },
    // Throne Nave Flanking Royal Colonnade Pillars
    { id: 'keep_col_throne_nw', kind: 'pillar', x: 102, z: -14, radius: 2.9, height: colHeight },
    { id: 'keep_col_throne_sw', kind: 'pillar', x: 102, z: 42, radius: 2.9, height: colHeight },
    { id: 'keep_col_throne_ne', kind: 'pillar', x: 128, z: -14, radius: 2.9, height: colHeight },
    { id: 'keep_col_throne_se', kind: 'pillar', x: 128, z: 42, radius: 2.9, height: colHeight },
    // Physical Sarcophagus Obstacles matching Tomb Emergence Sites
    { id: 'sarc_keep_tri', kind: 'sarcophagus', x: -76, z: 108, radius: 3.2, height: 3.8 },
    { id: 'sarc_keep_spiral', kind: 'sarcophagus', x: -136, z: 18, radius: 3.2, height: 3.8 },
    { id: 'sarc_keep_pit', kind: 'sarcophagus', x: -4, z: -42, radius: 3.2, height: 3.8 },
    { id: 'sarc_keep_diag', kind: 'sarcophagus', x: 106, z: -84, radius: 3.2, height: 3.8 }
  ];

  if (stage === 4) {
    base.push({
      id: 'altar_lectern',
      kind: 'lectern',
      x: ARENA_ALTAR_LECTERN.x,
      z: ARENA_ALTAR_LECTERN.z,
      radius: ARENA_ALTAR_LECTERN.radius,
      height: ARENA_ALTAR_LECTERN.height
    });
  }
  return base;
}

export const STAGE_1_OBSTACLES: CoverObstacle[] = buildKeepInteriorObstacles(1);
export const STAGE_2_OBSTACLES: CoverObstacle[] = buildKeepInteriorObstacles(2);
export const STAGE_3_OBSTACLES: CoverObstacle[] = buildKeepInteriorObstacles(3);
export const ARENA_COVER_OBSTACLES: CoverObstacle[] = buildKeepInteriorObstacles(4);

// Free World Valley geometry (Stage 5)
export const FREE_WORLD_BOUND = 148;
export const FREE_WORLD_BRIDGE_HALF_W = 5.6;

export function getFreeWorldRiverZ(x: number): number {
  return -8 + Math.sin(x * 0.042) * 14;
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
  { id: 'druid_stone_1', kind: 'monolith', x: -42, z: 36, radius: 2.3, height: 8.5 },
  { id: 'druid_stone_2', kind: 'monolith', x: -56, z: 18, radius: 2.3, height: 8.5 },
  { id: 'exit_tower_w', kind: 'gatehouse', x: -16, z: 92, radius: 6.8, height: 22 },
  { id: 'exit_tower_e', kind: 'gatehouse', x: 16, z: 92, radius: 6.8, height: 22 }
];

export const ARENA_SUMMON_PORTALS: SummonPortalDef[] = [];

// Blade pendulums and rune floor plates removed per castle atmosphere design; only explosive barrels remain
export const ARENA_FLOOR_TRAPS: FloorTrapDef[] = [];

export const ARENA_EXPLOSIVE_BARRELS: ExplosiveBarrelDef[] = [
  { id: 1, x: -96, z: 108, radius: 1.9 },
  { id: 2, x: -120, z: -32, radius: 1.9 },
  { id: 3, x: -64, z: -76, radius: 1.9 },
  { id: 4, x: 4, z: -34, radius: 1.9 },
  { id: 5, x: 46, z: 132, radius: 1.9 },
  { id: 6, x: 98, z: 14, radius: 1.9 },
  { id: 7, x: 120, z: -70, radius: 1.9 },
  { id: 8, x: 56, z: -116, radius: 1.9 }
];

export interface AmmoRackDef {
  id: number;
  x: number;
  z: number;
  rotY: number;
}

export const ARENA_AMMO_RACKS: AmmoRackDef[] = [
  { id: 0, x: -30, z: -32, rotY: 0.4 },
  { id: 1, x: 96, z: 32, rotY: -Math.PI * 0.5 },
  { id: 2, x: 42, z: -114, rotY: 0 },
  { id: 3, x: -94, z: -98, rotY: Math.PI * 0.5 }
];

export function getCaveRadiusAtAngle(theta: number): number {
  return 74 + 4.5 * Math.sin(3 * theta);
}

const KEEP_SECRET_SWITCHES: SecretSwitchDef[] = [
  {
    id: 'sw_west_spiral',
    secretId: 'sec_west_spiral',
    x: -33,
    z: 28,
    facing: -Math.PI * 0.5,
    label: { ru: 'Тайный камень ромбовидной сокровищницы', en: 'Diamond Vault Masonry Switch', zh: '菱形宝库机关石' }
  },
  {
    id: 'sw_south_pit',
    secretId: 'sec_south_pit',
    x: 12,
    z: 112,
    facing: Math.PI,
    label: { ru: 'Тайный рычаг южной ямы', en: 'Sunken Pit Shortcut Switch', zh: '南侧深坑机关' }
  },
  {
    id: 'sw_throne_flank',
    secretId: 'sec_throne_flank',
    x: 128,
    z: -32,
    facing: Math.PI,
    label: { ru: 'Потайной рычаг тронного прохода', en: 'Throne Flank Secret Switch', zh: '王座侧廊密门机关' }
  }
];

export const STAGE_SECRET_SWITCHES: Record<number, SecretSwitchDef[]> = {
  1: KEEP_SECRET_SWITCHES,
  2: KEEP_SECRET_SWITCHES,
  3: KEEP_SECRET_SWITCHES,
  4: KEEP_SECRET_SWITCHES
};

const KEEP_MANA_CRYSTALS: ManaCrystalDef[] = [
  { id: 'crys_nw_balcony', kind: 'welkynd', x: -96, z: -88 },
  { id: 'crys_courtyard_balcony', kind: 'welkynd', x: -30, z: -48 },
  { id: 'crys_throne_apse', kind: 'welkynd', x: 176, z: 14 },
  { id: 'crys_west_diamond_varla', kind: 'varla', x: -84, z: 16 }
];

export const STAGE_MANA_CRYSTALS: Record<number, ManaCrystalDef[]> = {
  1: KEEP_MANA_CRYSTALS.slice(0, 2),
  2: KEEP_MANA_CRYSTALS,
  3: KEEP_MANA_CRYSTALS,
  4: KEEP_MANA_CRYSTALS
};

export const STAGE_PENDULUM_TRAPS: Record<number, PendulumTrapDef[]> = {
  1: [],
  2: [],
  3: [],
  4: []
};

export const STAGE_DART_TRAPS: Record<number, DartTrapDef[]> = {
  1: [],
  2: [],
  3: [],
  4: []
};

export function getStageSecretSwitches(castleStage = 1): SecretSwitchDef[] {
  return castleStage >= 5 ? [] : STAGE_SECRET_SWITCHES[castleStage] || KEEP_SECRET_SWITCHES;
}

export function getStageManaCrystals(castleStage = 1): ManaCrystalDef[] {
  return castleStage >= 5 ? [] : STAGE_MANA_CRYSTALS[castleStage] || KEEP_MANA_CRYSTALS;
}

export function getStagePendulumTraps(_castleStage = 1): PendulumTrapDef[] {
  return [];
}

export function getStageDartTraps(_castleStage = 1): DartTrapDef[] {
  return [];
}

export function hasStageAltar(castleStage = 1): boolean {
  return castleStage === 4;
}

export function getHallWallHalfW(_castleStage = 1): number {
  return 190;
}

export function getStageNorthGatePos(castleStage = 1): { x: number; z: number } {
  if (castleStage >= 5) return { x: 0, z: -140 };
  return { x: NORTH_GATE_X, z: NORTH_GATE_Z };
}

export function getStageNorthGateZ(castleStage = 1): number {
  return getStageNorthGatePos(castleStage).z;
}

export function getMainTombPos(_castleStage = 1): { x: number; z: number; radius: number; height: number; interactRadius: number } {
  return MAIN_TOMB_POS;
}

export function getPlayerSpawnPos(castleStage = 1): { x: number; z: number; yaw: number } {
  if (castleStage >= 5) return { x: 0, z: 79, yaw: Math.PI };
  return KEEP_PLAYER_SPAWN;
}

export function getPlayerSpawnZ(castleStage = 1): number {
  return getPlayerSpawnPos(castleStage).z;
}

export function getStageSummonPortals(_castleStage = 1): SummonPortalDef[] {
  return [];
}

export function getStageUndeadSpawns(_castleStage = 1): UndeadSpawnDef[] {
  return KEEP_UNDEAD_SPAWNS;
}

export function getStageTombSpawns(castleStage = 1): Array<{ id: number; x: number; z: number; rotY: number; name: string }> {
  return getStageUndeadSpawns(castleStage).map(s => ({ id: s.id, x: s.x, z: s.z, rotY: s.rotY, name: s.name }));
}

export function getStageChests(castleStage = 1): Array<{ id: number; x: number; z: number; rotY: number }> {
  if (castleStage >= 5) return [];
  return [
    { id: 1, x: -72, z: 16, rotY: Math.PI * 0.5 },
    { id: 2, x: -96, z: -98, rotY: 0.4 },
    { id: 3, x: 46, z: -76, rotY: 0 },
    { id: 4, x: 170, z: -2, rotY: -Math.PI * 0.5 }
  ];
}

export function getStagePotionPedestals(castleStage = 1): Array<{ x: number; z: number; kind: 'health' | 'mana' | 'shield' }> {
  if (castleStage >= 5) return [];
  const base: Array<{ x: number; z: number; kind: 'health' | 'mana' | 'shield' }> = [
    { x: -116, z: 110, kind: 'health' },
    { x: -102, z: -34, kind: 'mana' },
    { x: 24, z: 138, kind: 'shield' },
    { x: -30, z: -14, kind: 'health' },
    { x: 112, z: 14, kind: 'mana' }
  ];
  if (castleStage >= 3) {
    base.push({ x: 54, z: -112, kind: 'mana' }, { x: 108, z: -102, kind: 'shield' });
  }
  return base;
}

export function getStageFloorTraps(_castleStage = 1): FloorTrapDef[] {
  return [];
}

export function getStageExplosiveBarrels(castleStage = 1): ExplosiveBarrelDef[] {
  if (castleStage >= 5) return [];
  if (castleStage === 1) return ARENA_EXPLOSIVE_BARRELS.slice(0, 5);
  return ARENA_EXPLOSIVE_BARRELS;
}

/**
 * Computes exact floor elevation in 3D world units for the stepped stone altar (Stage 4 only).
 */
export function getArenaFloorHeight(x: number, z: number): number {
  const ax = Math.abs(x - ALTAR_CENTER_X);
  const az = Math.abs(z - ALTAR_CENTER_Z);
  const octDist = Math.max(ax, az, (ax + az) * 0.70710678) / 0.9238795;

  if (octDist <= ALTAR_TIERS[2].radius) return ALTAR_TIERS[2].height;
  if (octDist <= ALTAR_TIERS[1].radius) return ALTAR_TIERS[1].height;
  if (octDist <= ALTAR_TIERS[0].radius) return ALTAR_TIERS[0].height;
  return 0;
}

export function getActiveObstacles(castleStage = 1, openedSecretIds?: Set<string>): CoverObstacle[] {
  const base =
    castleStage === 1
      ? STAGE_1_OBSTACLES
      : castleStage === 2
        ? STAGE_2_OBSTACLES
        : castleStage === 3
          ? STAGE_3_OBSTACLES
          : castleStage >= 5
            ? FREE_WORLD_OBSTACLES
            : ARENA_COVER_OBSTACLES;
  if (!openedSecretIds || openedSecretIds.size === 0) return base;
  return base.filter(obs => !obs.secretId || !openedSecretIds.has(obs.secretId));
}

export function getActiveBound(castleStage = 1): number {
  if (castleStage >= 5) return FREE_WORLD_BOUND;
  return ARENA_BOUND;
}

export function clampPointToStageBound(
  x: number,
  z: number,
  castleStage = 1,
  margin = 0,
  allowNorthGate = false
): { x: number; z: number; clamped: boolean } {
  if (castleStage >= 5) {
    let outX = x;
    let outZ = z;
    let clamped = false;
    const lim = Math.max(20, FREE_WORLD_BOUND - margin);
    if (outX < -lim) { outX = -lim; clamped = true; }
    else if (outX > lim) { outX = lim; clamped = true; }
    if (outZ < -lim) { outZ = -lim; clamped = true; }
    else if (outZ > lim) { outZ = lim; clamped = true; }
    return { x: outX, z: outZ, clamped };
  }
  return clampToKeep(x, z, Math.max(0.4, margin + 1.0), allowNorthGate);
}

/**
 * Computes exact multi-level RPG dungeon floor elevation across ramps, grand staircases,
 * sunken pits, elevated balconies, Royal Throne terrace, and Stage 4 Elemental Altar.
 */
export function getKeepElevationAt(x: number, z: number): number {
  let y = 0;

  // Ramps & stairs checked first for smooth transitions
  for (let i = 0; i < KEEP_ELEVATION_ZONES.length; i++) {
    const ez = KEEP_ELEVATION_ZONES[i];
    if (ez.kind === 'ramp' || ez.kind === 'stairs') {
      const dx = ez.x1 - ez.x0;
      const dz = ez.z1 - ez.z0;
      const len = Math.hypot(dx, dz) || 1;
      const ux = dx / len;
      const uz = dz / len;
      const px = x - ez.x0;
      const pz = z - ez.z0;
      const along = px * ux + pz * uz;
      const perp = Math.abs(px * -uz + pz * ux);
      if (along >= -0.35 && along <= len + 0.35 && perp <= ez.halfWidth) {
        const t = Math.max(0, Math.min(1, along / len));
        return ez.y0 + (ez.y1 - ez.y0) * t;
      }
    }
  }

  // Plateaus (sunken pits & upper balconies/terraces)
  for (let i = 0; i < KEEP_ELEVATION_ZONES.length; i++) {
    const ez = KEEP_ELEVATION_ZONES[i];
    if (ez.kind !== 'plateau') continue;
    if (ez.shape === 'rect' && ez.x !== undefined && ez.z !== undefined && ez.halfW !== undefined && ez.halfD !== undefined) {
      if (Math.abs(x - ez.x) <= ez.halfW && Math.abs(z - ez.z) <= ez.halfD) {
        if (Math.abs(ez.y) > Math.abs(y)) y = ez.y;
      }
    } else if (ez.shape === 'poly' && ez.vertices) {
      if (isPointInPolygonXZ(x, z, ez.vertices)) {
        if (Math.abs(ez.y) > Math.abs(y)) y = ez.y;
      }
    }
  }

  return y;
}

export function getStageFloorHeight(x: number, z: number, castleStage = 1): number {
  if (castleStage >= 5) {
    if (isPointOnFreeWorldBridge(x, z)) {
      const rz = getFreeWorldRiverZ(0);
      const t = Math.max(0, 1 - Math.abs(z - rz) / 10.5);
      return 0.45 + Math.sin(t * Math.PI * 0.5) * 1.15;
    }
    if (isPointInFreeWorldRiver(x, z)) {
      return -0.35;
    }
    return Math.sin(x * 0.025) * Math.cos(z * 0.025) * 0.35 + Math.sin(x * 0.011 + z * 0.013) * 0.25;
  }
  const keepElev = getKeepElevationAt(x, z);
  if (hasStageAltar(castleStage)) {
    const altarY = getArenaFloorHeight(x, z);
    if (altarY > 0) return keepElev + altarY;
  }
  return keepElev;
}

function segmentIntersectsBoxXZ(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  cx: number,
  cz: number,
  hw: number,
  hd: number,
  rotY = 0
): boolean {
  let lax = ax - cx;
  let laz = az - cz;
  let lbx = bx - cx;
  let lbz = bz - cz;
  if (rotY) {
    const c = Math.cos(rotY);
    const s = Math.sin(rotY);
    const rax = lax * c - laz * s;
    const raz = lax * s + laz * c;
    const rbx = lbx * c - lbz * s;
    const rbz = lbx * s + lbz * c;
    lax = rax;
    laz = raz;
    lbx = rbx;
    lbz = rbz;
  }
  const minX = -hw;
  const maxX = hw;
  const minZ = -hd;
  const maxZ = hd;
  const dx = lbx - lax;
  const dz = lbz - laz;
  let t0 = 0;
  let t1 = 1;
  const checks: Array<[number, number]> = [
    [-dx, lax - minX],
    [dx, maxX - lax],
    [-dz, laz - minZ],
    [dz, maxZ - laz]
  ];
  for (const [p, q] of checks) {
    if (Math.abs(p) < 1e-6) {
      if (q < 0) return false;
    } else {
      const r = q / p;
      if (p < 0) {
        if (r > t1) return false;
        if (r > t0) t0 = r;
      } else {
        if (r < t0) return false;
        if (r < t1) t1 = r;
      }
    }
  }
  return t0 <= t1;
}

/**
 * Resolves stage-shaped perimeter bounds, sheer elevation cliff/ledge barriers (forcing use of ramps & stairs when climbing up),
 * and smooth tangential pushout around cover obstacles (including rotated diagonal walls).
 */
export function resolveCoverCollision(
  x: number,
  z: number,
  entityRadius = 1.15,
  bound?: number,
  castleStage = 1,
  allowNorthGate = false,
  openedSecretIds?: Set<string>,
  currentWorldY?: number
): { x: number; z: number; collided: boolean } {
  const defaultBound = getActiveBound(castleStage);
  const margin = bound !== undefined ? Math.max(0, defaultBound - bound) : 0;
  const obstacles = getActiveObstacles(castleStage, openedSecretIds);
  const firstClamp = clampPointToStageBound(x, z, castleStage, margin, allowNorthGate);
  let outX = firstClamp.x;
  let outZ = firstClamp.z;
  let collided = firstClamp.clamped;

  // Enforce sheer elevation retaining walls (cannot step horizontally up a >1.35m sheer cliff without a ramp/stairs)
  if (castleStage < 5 && currentWorldY !== undefined) {
    const maxStepUp = 1.35;
    const sampleR = Math.max(0.85, entityRadius * 0.92);
    let pushX = 0;
    let pushZ = 0;
    let hitCliff = false;
    for (let s = 0; s < 8; s++) {
      const ang = (s * Math.PI) / 4;
      const sx = outX + Math.cos(ang) * sampleR;
      const sz = outZ + Math.sin(ang) * sampleR;
      const sy = getStageFloorHeight(sx, sz, castleStage);
      if (sy - currentWorldY > maxStepUp) {
        hitCliff = true;
        pushX -= Math.cos(ang);
        pushZ -= Math.sin(ang);
      }
    }
    if (hitCliff) {
      collided = true;
      const plen = Math.hypot(pushX, pushZ);
      if (plen > 0.01) {
        outX += (pushX / plen) * 0.55;
        outZ += (pushZ / plen) * 0.55;
      }
      if (getStageFloorHeight(outX, outZ, castleStage) - currentWorldY > maxStepUp) {
        outX += (pushX / (plen || 1)) * 0.9;
        outZ += (pushZ / (plen || 1)) * 0.9;
      }
    }
  }

  for (let i = 0; i < obstacles.length; i++) {
    const obs = obstacles[i];
    if (obs.shape === 'box' && obs.halfW && obs.halfD) {
      const rot = obs.rotY || 0;
      const c = rot ? Math.cos(rot) : 1;
      const s = rot ? Math.sin(rot) : 0;
      const relX = outX - obs.x;
      const relZ = outZ - obs.z;
      const lx = rot ? relX * c - relZ * s : relX;
      const lz = rot ? relX * s + relZ * c : relZ;

      const closestX = Math.max(-obs.halfW, Math.min(obs.halfW, lx));
      const closestZ = Math.max(-obs.halfD, Math.min(obs.halfD, lz));
      const dx = lx - closestX;
      const dz = lz - closestZ;
      const dist = Math.hypot(dx, dz);
      if (dist < entityRadius) {
        collided = true;
        let newLx = lx;
        let newLz = lz;
        if (dist > 0.0005) {
          newLx = closestX + (dx / dist) * entityRadius;
          newLz = closestZ + (dz / dist) * entityRadius;
        } else {
          const penX = obs.halfW - Math.abs(lx);
          const penZ = obs.halfD - Math.abs(lz);
          if (penX < penZ) {
            newLx = lx >= 0 ? obs.halfW + entityRadius : -(obs.halfW + entityRadius);
          } else {
            newLz = lz >= 0 ? obs.halfD + entityRadius : -(obs.halfD + entityRadius);
          }
        }
        outX = obs.x + (rot ? newLx * c + newLz * s : newLx);
        outZ = obs.z + (rot ? -newLx * s + newLz * c : newLz);
      }
      continue;
    }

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

  const finalClamp = clampPointToStageBound(outX, outZ, castleStage, margin, allowNorthGate);
  return { x: finalClamp.x, z: finalClamp.z, collided: collided || finalClamp.clamped };
}

/**
 * Checks whether a 3D projectile hits any architectural cover obstacle or outer stage wall.
 */
export function checkProjectileCoverHit(
  x: number,
  y: number,
  z: number,
  projRadius = 0.55,
  castleStage = 1,
  openedSecretIds?: Set<string>
): { hit: boolean; obstacle?: CoverObstacle; isWall?: boolean } {
  const wallCheck =
    castleStage >= 5
      ? clampPointToStageBound(x, z, castleStage, -4, false)
      : !isPointInKeep(x, z, -0.4)
        ? { x, z, clamped: true }
        : { x, z, clamped: false };
  if (wallCheck.clamped) {
    return { hit: true, isWall: castleStage < 5 };
  }
  const floorY = getStageFloorHeight(x, z, castleStage);
  if (y < floorY - 0.15) {
    return { hit: true };
  }
  const obstacles = getActiveObstacles(castleStage, openedSecretIds);
  for (let i = 0; i < obstacles.length; i++) {
    const obs = obstacles[i];
    if (y > obs.height) continue;
    if (obs.shape === 'box' && obs.halfW && obs.halfD) {
      const rot = obs.rotY || 0;
      const relX = x - obs.x;
      const relZ = z - obs.z;
      const lx = rot ? relX * Math.cos(rot) - relZ * Math.sin(rot) : relX;
      const lz = rot ? relX * Math.sin(rot) + relZ * Math.cos(rot) : relZ;
      if (Math.abs(lx) <= obs.halfW + projRadius && Math.abs(lz) <= obs.halfD + projRadius) {
        return { hit: true, obstacle: obs };
      }
      continue;
    }
    const dx = x - obs.x;
    const dz = z - obs.z;
    const hitR = obs.radius + projRadius;
    if (dx * dx + dz * dz <= hitR * hitR) {
      return { hit: true, obstacle: obs };
    }
  }
  return { hit: false };
}

/**
 * Checks projectile segment (ax,ay,az) -> (bx,by,bz) against cover obstacles and walls
 */
export function checkProjectileSegmentCoverHit(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  projRadius = 0.55,
  castleStage = 1,
  openedSecretIds?: Set<string>
): { hit: boolean; x: number; y: number; z: number; obstacle?: CoverObstacle; isWall?: boolean } {
  const dist = Math.hypot(bx - ax, by - ay, bz - az);
  const steps = Math.max(1, Math.min(8, Math.ceil(dist / 0.55)));
  for (let s = 1; s <= steps; s++) {
    const t = s / steps;
    const sx = ax + (bx - ax) * t;
    const sy = ay + (by - ay) * t;
    const sz = az + (bz - az) * t;
    const res = checkProjectileCoverHit(sx, sy, sz, projRadius, castleStage, openedSecretIds);
    if (res.hit) {
      return { hit: true, x: sx, y: sy, z: sz, obstacle: res.obstacle, isWall: res.isWall };
    }
  }
  return { hit: false, x: bx, y: by, z: bz };
}

/**
 * Checks whether a clear line-of-sight exists between two arena points (ax, az) and (bx, bz)
 */
export function hasLineOfSight(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  castleStage = 1,
  openedSecretIds?: Set<string>
): boolean {
  const vx = bx - ax;
  const vz = bz - az;
  const lenSq = vx * vx + vz * vz;
  if (lenSq < 0.001) return true;

  if (castleStage < 5) {
    const dist = Math.sqrt(lenSq);
    const steps = Math.min(18, Math.max(2, Math.ceil(dist / 3.5)));
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      if (!isPointInKeep(ax + vx * t, az + vz * t, 0)) {
        return false;
      }
    }
  }

  const obstacles = getActiveObstacles(castleStage, openedSecretIds);
  for (let i = 0; i < obstacles.length; i++) {
    const obs = obstacles[i];
    if (obs.kind === 'lectern') continue;
    if (obs.shape === 'box' && obs.halfW && obs.halfD) {
      if (segmentIntersectsBoxXZ(ax, az, bx, bz, obs.x, obs.z, obs.halfW, obs.halfD, obs.rotY || 0)) {
        return false;
      }
      continue;
    }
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
  preferredSide: 1 | -1 = 1,
  castleStage = 4,
  openedSecretIds?: Set<string>
): { x: number; z: number; obsId: string; peekX: number; peekZ: number } | null {
  let best: { x: number; z: number; obsId: string; peekX: number; peekZ: number } | null = null;
  let bestScore = Infinity;
  const obstacles = getActiveObstacles(castleStage, openedSecretIds);

  for (let i = 0; i < obstacles.length; i++) {
    const obs = obstacles[i];
    if (obs.kind === 'lectern') continue;

    const tx = obs.x - threatX;
    const tz = obs.z - threatZ;
    const tDist = Math.hypot(tx, tz);
    if (tDist < 3.5) continue;

    const nx = tx / tDist;
    const nz = tz / tDist;
    const effRadius =
      obs.shape === 'box' && obs.halfW && obs.halfD
        ? Math.abs(nx) * obs.halfW + Math.abs(nz) * obs.halfD
        : obs.radius;
    const coverOffset = effRadius + 2.35;
    const cx = obs.x + nx * coverOffset;
    const cz = obs.z + nz * coverOffset;
    if (clampPointToStageBound(cx, cz, castleStage, 3.5, false).clamped) continue;

    const latRadius =
      obs.shape === 'box' && obs.halfW && obs.halfD
        ? Math.abs(-nz) * obs.halfW + Math.abs(nx) * obs.halfD
        : obs.radius;
    const rawPx = obs.x + (-nz * preferredSide) * (latRadius + 2.8) + nx * 0.8;
    const rawPz = obs.z + (nx * preferredSide) * (latRadius + 2.8) + nz * 0.8;
    const peekClamped = clampPointToStageBound(rawPx, rawPz, castleStage, 3.5, false);

    const travelDist = Math.hypot(cx - selfX, cz - selfZ);
    const playerDist = Math.hypot(cx - threatX, cz - threatZ);
    const tooClosePenalty = playerDist < 11 ? 32 : 0;
    const pillarBonus = obs.kind === 'pillar' || obs.kind === 'wall' ? -6 : obs.kind === 'bastion' ? -4 : 0;
    const score = travelDist + tooClosePenalty + pillarBonus - Math.min(18, playerDist * 0.35);

    if (score < bestScore) {
      bestScore = score;
      best = {
        x: cx,
        z: cz,
        obsId: obs.id,
        peekX: peekClamped.x,
        peekZ: peekClamped.z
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
