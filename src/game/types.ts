import type { DailyRewardsSave } from './dailyRewards';

export interface SpellConfig {
  name: string;
  icon: string;
  c1: string;
  c2: string;
  c3: string;
  dmg: number;
  spd: number;
  mana: number;
  slow?: number;
  poison?: number;
  knock?: number;
  pierce?: boolean;
}

export interface WandConfig {
  name: string;
  icon: string;
  dmg: number;
  count: number;
  spread: number;
  color: string;
}

export interface PetConfig {
  name: string;
  icon: string;
  dmg: number;
  hp: number;
  color: string;
  fly?: boolean;
  ranged?: boolean;
  poison?: number;
}

export interface SkinConfig {
  name: string;
  cost: number;
  robe1: string;
  robe2: string;
  robe3: string;
  cape1: string;
  cape2: string;
  hat1: string;
  hat2: string;
  trim: string;
  glow: string;
  glow2: string;
  aura?: string;
  horns?: boolean;
  crown?: boolean;
}

export interface WizardColors extends SkinConfig {
  skin1: string;
  skin2: string;
  beard: string;
}

export interface WizardEntity {
  x: number;
  y: number;
  z?: number;
  vy: number;
  vz?: number;
  onGround: boolean;
  facing: number;
  hp: number;
  maxHp: number;
  cd: number;
  cdMax: number;
  ducking: boolean;
  blocking: boolean;
  attackT: number;
  hurtT: number;
  castingT: number;
  walkT: number;
  bobPhase: number;
  buffSpeed: number;
  buffInvul: number;
  buffFireDmg?: number;
  cheatDeathUsed?: boolean;
  poison: number;
  poisonTick: number;
  healTick?: number;
  slow: number;
  shocked?: number;
  blockTimer?: number;
  parrySuccess?: number;
  charm?: number;
  aiThink?: number;
  aiManeuver?: number;
  aiDodge?: number;
  aiBlockT?: number;
  aiShotDelay?: number;
  evoLevel?: number;
  evoMult?: number;
  phase?: 'normal' | 'aggressive' | 'desperate';
  phaseNum?: number;
  dashCd?: number;
  dashVx?: number;
  minionsSpawned?: boolean;
  counterWindow?: number;
  counterReady?: boolean;
  enemyType?: string;
  typeData?: any;
  diff?: any;
  summonCd?: number;
  isPlayer: boolean;
  isBoss: boolean;
  waitingInAmbush?: boolean;
  threatT?: number;
  x3d?: number;
  z3d?: number;
  yaw?: number;
  cameraYaw?: number;
  isMoving3d?: boolean;
  guardHp?: number;
  maxGuardHp?: number;
  shieldBrokenT?: number;
  shieldRegenDelayT?: number;
  staggerT?: number;
  dodgeT?: number;
  dodgeVx?: number;
  dodgeVz?: number;
  lastDodgeDir?: 1 | -1;
  counterCd?: number;
  aiTacticState?: 'engage' | 'seeking_cover' | 'in_cover' | 'healing' | 'peeking' | 'retreating';
  coverTarget?: { x: number; z: number; obsId: string; peekX: number; peekZ: number } | null;
  healChannelT?: number;
  healMaxT?: number;
  healChargesLeft?: number;
  shieldPressure?: number;
  repulseCd?: number;
  repulseTelegraphT?: number;
  precastTelegraphT?: number;
  precastCount?: number;
  volleyWindowTick?: number;
  volleyDmgAccum?: number;
  peekTimer?: number;
  shieldHealTick?: number;
  potionHoTT?: number;
  potionHoTTick?: number;
  potionHoTAmt?: number;
  tacticCd?: number;
  retreatT?: number;
  doubleDodgeLeft?: number;
  stamina?: number;
  maxStamina?: number;
  staminaRegenDelayT?: number;
  exhaustedT?: number;
  meleeT?: number;
  meleeMaxT?: number;
  meleeKind?: MeleeAttackKind;
  weaponStance?: WeaponStance;
  meleeComboStep?: 0 | 1 | 2;
  meleeComboResetT?: number;
  riposteWindowT?: number;
  footstepAccum?: number;
  colors: WizardColors;
}

export type WeaponStance = 'staff' | 'sword';
export type MeleeAttackKind = 'strike' | 'bash' | 'combo1' | 'combo2' | 'combo3' | 'power' | 'riposte';

export interface Projectile {
  id?: number;
  x: number;
  y: number;
  z?: number;
  vx: number;
  vy: number;
  vz?: number;
  owner: 1 | 2;
  dmg: number;
  element: string;
  life: number;
  r: number;
  scale?: number;
  pierce?: boolean;
  slow?: number;
  poison?: number;
  knock?: number;
  isPet?: boolean;
  isBat?: boolean;
  lightningColor?: string;
  hitEntities: Set<string> | null;
  isDeflected?: boolean;
  pos3d?: { x: number; y: number; z: number };
  vel3d?: { x: number; y: number; z: number };
  originX3d?: number;
  originZ3d?: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  gravity: number;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

export interface SummonPet {
  type: string;
  level: number;
  cfg: PetConfig;
  x: number;
  y: number;
  baseY: number;
  attackCd: number;
  bobPhase: number;
  facing: number;
  hp: number;
  maxHp: number;
  phaseT: number;
  attackT: number;
  hurtT: number;
}

export type SkeletonVariant =
  | 'skeleton_warrior'
  | 'skeleton_guard'
  | 'skeleton_berserker'
  | 'skeleton_crossbow'
  | 'skeleton_mage';

export interface EnemyMinion {
  id: number;
  type: SkeletonVariant;
  x: number;
  y: number;
  z: number;
  x3d: number;
  z3d: number;
  yaw: number;
  hp: number;
  maxHp: number;
  dmg: number;
  spd: number;
  attackT: number;
  attackDuration: number;
  comboStep: number;
  cd: number;
  hurtT: number;
  walkCycle: number;
  moveBlend: number;
  bobPhase: number;
  aiState: 'warning' | 'active' | 'circling' | 'recover';
  stateTimer: number;
  orbitDir: 1 | -1;
  orbitDist: number;
  isRanged?: boolean;
  preferredRange?: number;
  castingT?: number;
  y3d?: number;
  guardHp: number;
  maxGuardHp: number;
  blockingT: number;
  staggerT: number;
  dodgeT: number;
  dodgeCd: number;
  dodgeVx: number;
  dodgeVz: number;
  lungeVx?: number;
  lungeVz?: number;
  counterCd?: number;
  lastDodgeDir?: 1 | -1;
  aiTacticState?: 'engage' | 'seeking_cover' | 'in_cover' | 'healing' | 'peeking' | 'retreating' | 'resupplying';
  coverTarget?: { x: number; z: number; obsId: string; peekX?: number; peekZ?: number } | null;
  healChannelT?: number;
  healMaxT?: number;
  healChargesLeft?: number;
  shieldPressure?: number;
  repulseCd?: number;
  repulseTelegraphT?: number;
  precastTelegraphT?: number;
  volleyWindowTick?: number;
  volleyDmgAccum?: number;
  ammo?: number;
  maxAmmo?: number;
  reloadT?: number;
  reloadMaxT?: number;
  resupplyTarget?: { x: number; z: number; rackId: number } | null;
  resupplyPauseT?: number;
  tacticCd?: number;
  retreatT?: number;
  peekTimer?: number;
  doubleDodgeLeft?: number;
  footstepAccum?: number;
  spawnEmergenceT?: number;
  spawnEmergenceMaxT?: number;
  spawnSourceKind?: 'tomb' | 'rubble';
  spawnOriginX?: number;
  spawnOriginZ?: number;
  spawnDirX?: number;
  spawnDirZ?: number;
}

export interface ArenaTrapState {
  id: number;
  x: number;
  z: number;
  radius: number;
  state: 'idle' | 'arming' | 'active' | 'cooldown';
  timer: number;
  hitCooldown: number;
}

export interface ExplosiveBarrelState {
  id: number;
  x: number;
  z: number;
  radius: number;
  destroyed: boolean;
  respawnT: number;
}

export interface PendingPortalSpawn {
  portalId: number;
  x: number;
  z: number;
  timer: number;
  maxTimer: number;
  variant: SkeletonVariant;
  sourceKind?: 'tomb' | 'rubble';
  dirX?: number;
  dirZ?: number;
}

export type PendingUndeadSpawn = PendingPortalSpawn;

export type NpcMageKey = 'pyrokar' | 'saturas' | 'aerion' | 'torgalor' | 'xardas';

export interface HeroSkillsLP {
  strength: number;
  dexterity: number;
  ancientKnowledge: number;
  shieldMastery: number;
  regeneration: number;
}

export interface StoryQuestProgress {
  prog: number;
  target: number;
  done: boolean;
}

export interface GroundDropItem {
  id: number;
  itemId: string;
  x: number;
  z: number;
  y: number;
  kind: 'sword' | 'shield' | 'card' | 'crypt_key';
  color: string;
  bobPhase: number;
  age?: number;
  spawnX?: number;
  spawnZ?: number;
  popHeight?: number;
}

export interface SanctuaryZoneDef {
  id: string;
  name: Record<'ru' | 'en' | 'zh', string>;
  subtitle: Record<'ru' | 'en' | 'zh', string>;
  x: number;
  z: number;
  radius: number;
  color: string;
  isWater?: boolean;
}

export interface NpcMageDef {
  key: NpcMageKey;
  element: 'fire' | 'ice' | 'lightning' | 'earth' | 'necro';
  x: number;
  z: number;
  rotY: number;
  color: string;
  robeColor: string;
  hatColor: string;
  staffColor: string;
  title: Record<'ru' | 'en' | 'zh', string>;
  name: Record<'ru' | 'en' | 'zh', string>;
}

export interface ArenaImpactEvent {
  x: number;
  y: number;
  z: number;
  color: string;
  kind:
    | 'stone'
    | 'barrel'
    | 'trap'
    | 'rubble_crumble'
    | 'grimoire'
    | 'repulse'
    | 'deflect'
    | 'heal_tick'
    | 'heal_break'
    | 'telegraph'
    | 'ammo_pickup'
    | 'sparks'
    | 'melee_clash'
    | 'wall_slam'
    | 'bones'
    | 'pottery'
    | 'wood_splinter'
    | 'enlightenment'
    | 'water_heal'
    | 'drop_pickup'
    | 'gate_slam'
    | 'tomb_open';
  radius?: number;
}

export interface FallenCorpseState {
  id: number;
  variant: SkeletonVariant;
  x: number;
  z: number;
  yaw: number;
  looted: boolean;
  coins: number;
  bonus?: 'potion_hp' | 'potion_mp' | 'scroll' | null;
}

export interface ArenaChestState {
  id: number;
  x: number;
  z: number;
  opened: boolean;
  respawnT: number;
}

export interface LootInteractTarget {
  kind: 'corpse' | 'chest' | 'npc' | 'drop' | 'tomb' | 'secret_switch' | 'welkynd' | 'varla';
  id: number;
  stringId?: string;
  npcKey?: NpcMageKey;
  itemId?: string;
  label: string;
  x: number;
  z: number;
}

export interface LootChest {
  id?: number;
  x: number;
  y: number;
  z?: number;
  targetY: number;
  targetZ?: number;
  vy: number;
  falling: boolean;
  life: number;
  bobPhase: number;
  bagCat: 'herbs' | 'potions' | 'cards' | 'misc' | 'wands';
}

export interface CritterEntity {
  id: number;
  type: 'fox' | 'cat' | 'squirrel' | 'dog' | 'butterfly' | 'bee' | 'bat' | 'raven' | 'wolf' | 'owl';
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number;
  isFlying: boolean;
  frame: number;
  timer: number;
  size: number;
}

export interface LocationConfig {
  id: number;
  name: string;
  region: string;
  skyColors: [string, string, string, string];
  mountainColor1: string;
  mountainColor2: string;
  groundColors: [string, string, string];
  accentGlow: string;
  defaultWeather: string;
  ambientParticles: 'embers' | 'snow' | 'petals' | 'leaves' | 'stars' | 'void' | 'dust';
}

export interface Quest {
  id: string;
  text: string;
  target: number;
  reward: number;
  prog: number;
}

export interface Achievement {
  id: string;
  name: string;
  desc: string;
  reward: number;
  check: (save: GameSave) => boolean;
}

export interface BagItem {
  id: string;
  name: string;
  icon: string;
  desc: string;
  color: string;
  use?: () => void;
}

export interface SaveSlot {
  id: string;
  saveName: string;
  nickname: string;
  dateStr: string;
  timeStr: string;
  totalWins: number;
  coins: number;
  evoName: string;
  data: string;
}

export interface MagicSchoolProgress {
  level: number;
  xp: number;
  xpNext: number;
}

export interface SkyrimMagicSchools {
  destruction: MagicSchoolProgress;
  restoration: MagicSchoolProgress;
  alteration: MagicSchoolProgress;
  conjuration: MagicSchoolProgress;
}

export interface GameSave {
  nickname: string;
  coins: number;
  playerLevel?: number;
  playerXP?: number;
  difficulty?: 'easy' | 'normal' | 'hard' | 'legendary';
  activeWand: number;
  activeSpell: string;
  activeSkin: string;
  totalWins: number;
  bestStreak: number;
  currentStreak: number;
  lightningColor: string;
  permManaMax: number;
  permFireBonus: number;
  permLightBonus: number;
  selectedLocation: number;
  timeOfDay: 'morning' | 'day' | 'evening' | 'night';
  season: 'spring' | 'summer' | 'autumn' | 'winter';
  wandStars: Record<number, number>;
  spellMastery: Record<string, number>;
  ancientTomes: Record<string, number>;
  armor: { boots: number; cloak: number; ring: number; amulet: number };
  inventory: { wand: Record<number, number>; potion: Record<number, number> };
  unlocked: {
    spells: Record<string, boolean>;
    wands: Record<number, boolean>;
    armor: Record<string, Record<number, boolean>>;
    potions: Record<number, boolean>;
    skins: Record<string, boolean>;
    locations: Record<number, boolean>;
  };
  pets: Record<string, number>;
  daily: { last: string; streak: number; adDoubledDate?: string };
  dailyRewards?: DailyRewardsSave;
  monthly: {
    monthKey: string;
    claimedDays: Record<number, boolean>;
  };
  dailyQuests: { date: string; quests: Quest[]; claimed: boolean[] };
  achievements: Record<string, boolean>;
  bag: {
    herbs: Record<string, number>;
    potions: Record<string, number>;
    cards: Record<string, number>;
    misc: Record<string, number>;
    wands: Record<number, number>;
    scrolls?: Record<'fire' | 'lightning' | 'necromancy', number>;
  };
  altarGrimoireClaimed?: boolean;
  lastAltarWinClaim?: number;
  magicSchools?: SkyrimMagicSchools;
  perkPoints?: number;
  perks?: Record<string, boolean>;
  skills?: HeroSkillsLP;
  skillPoints?: number;
  equippedSword?: string;
  equippedShield?: string;
  equippedCard?: string;
  gearInventory?: Record<string, number>;
  itemRanks?: Record<string, number>;
  storyQuests?: Record<string, StoryQuestProgress>;
  metMages?: Record<string, boolean>;
  castleStage?: number;
  unlockedFreeWorld?: boolean;
  cryptKeys?: number;
  openedMainTombs?: Record<number, boolean>;
  monetization?: {
    menuAdDate?: string;
    menuAdCount?: number;
    starterBundleClaimed?: boolean;
    purchasedPacks?: Record<string, number>;
    totalCoinsPurchased?: number;
  };
}

export interface BattleSessionCheckpoint {
  active: boolean;
  savedAt: string;
  selectedLocation: number;
  castleStage?: number;
  viewMode: '3d' | '2d';
  encounterStage: 'guards' | 'boss_duel';
  isBossFight: boolean;
  defeatedGuardsCount: number;
  totalGuardsCount: number;
  guardQueue: SkeletonVariant[];
  playerHp: number;
  playerMaxHp: number;
  playerMana: number;
  playerManaMax: number;
  playerStamina: number;
  playerMaxStamina: number;
  playerGuardHp: number;
  playerX3d: number;
  playerZ3d: number;
  weaponStance: WeaponStance;
  playerTorchLit: boolean;
  enemyHp: number;
  enemyMaxHp: number;
  enemyType?: string;
  bossName?: string;
  altarGrimoireClaimedThisBattle: boolean;
  cryptKeyDroppedThisRoom?: boolean;
  mainTombOpenedThisRoom?: boolean;
  gateOpenTriggered?: boolean;
  battleElapsedTicks: number;
  ult: number;
  combo: number;
}

export type GameLanguage = 'ru' | 'en' | 'zh';
export type TouchControlsMode = 'auto' | 'on' | 'off';

export interface SaveSettingsV2 {
  mouseSensitivity: number;
  graphicsQuality: 'auto' | 'low' | 'medium' | 'high';
  viewMode: '3d' | '2d';
  language: GameLanguage;
  languageManual: boolean;
  touchControlsMode: TouchControlsMode;
  touchControlsManual?: boolean;
  touchScale: number;
  touchOpacity: number;
  touchCameraSensitivity: number;
}

export interface SaveEnvelopeV2 {
  schemaVersion: 2;
  gameId: 'playgamefree-wizard-war-3d';
  saveId: 'local';
  createdAt: string;
  updatedAt: string;
  lastSaveReason: string;
  gameVersion: string;
  payload: {
    permanent: GameSave;
    settings: SaveSettingsV2;
    slots: SaveSlot[];
    session: BattleSessionCheckpoint | null;
  };
  meta: {
    hasProgress: boolean;
    currentMode: 'menu' | '3d' | '2d';
    activeArenaName?: string;
    playerLevel?: number;
  };
}

export interface SaveInfo {
  exists: boolean;
  hasProgress: boolean;
  hasActiveSession: boolean;
  corruptedBackupPresent: boolean;
  schemaVersion: number;
  gameId: string;
  createdAt: string | null;
  updatedAt: string | null;
  lastSaveReason: string | null;
  gameVersion: string;
  nickname: string;
  playerLevel: number;
  totalWins: number;
  coins: number;
  selectedLocation: number;
  activeArenaName: string;
  evoName: string;
  currentMode: 'menu' | '3d' | '2d';
  checkpointLabel: string | null;
}

export interface SaveAdapter {
  readonly name: string;
  isAvailable(): boolean;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  writeAtomic(key: string, tmpKey: string, serialized: string): void;
}

