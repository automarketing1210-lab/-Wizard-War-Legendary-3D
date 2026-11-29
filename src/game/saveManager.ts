import {
  BattleSessionCheckpoint,
  GameLanguage,
  GameSave,
  Quest,
  SaveAdapter,
  SaveEnvelopeV2,
  SaveInfo,
  SaveSettingsV2,
  SaveSlot,
  SkeletonVariant,
  TouchControlsMode
} from './types';
import { ANCIENT_TOMES, MAX_LEVEL, PETS, SKINS, SPELLS } from './constants';
import { LOCATIONS } from './locations';
import {
  detectInitialLanguage,
  detectNavigatorLanguage,
  getCurrentLanguage,
  getPortalQueryLanguage,
  normalizeLanguage,
  setCurrentLanguage,
  t
} from './i18n';
import {
  getDefaultNickname,
  getEvoName,
  getLocationInfo,
  getQuestText
} from './i18nCatalogs';
import { createDefaultDailyRewards, getLocalDateKey, normalizeDailyRewards } from './dailyRewards';
import {
  createDefaultStoryQuests,
  DEFAULT_HERO_SKILLS,
  MAGE_NPCS,
  RPG_GEAR_CATALOG,
  STORY_QUEST_DEFS
} from './rpgWorldData';

export const GAME_ID = 'playgamefree-wizard-war-3d' as const;
export const SAVE_SCHEMA_VERSION = 2 as const;
export const CURRENT_GAME_VERSION = '2.0.0';

export const SAVE_KEY = 'playgamefree-wizard-war-3d-save-v2';
export const SAVE_TMP_KEY = 'playgamefree-wizard-war-3d-save-v2-tmp';
export const SAVE_CORRUPT_BACKUP_KEY = 'playgamefree-wizard-war-3d-save-v2-corrupt-backup';

const VALID_DIFFICULTIES = new Set(['easy', 'normal', 'hard', 'legendary']);
const VALID_TIME_OF_DAY = new Set(['morning', 'day', 'evening', 'night']);
const VALID_SEASONS = new Set(['spring', 'summer', 'autumn', 'winter']);
const VALID_QUALITIES = new Set(['auto', 'low', 'medium', 'high']);
const VALID_VIEW_MODES = new Set(['3d', '2d']);
const VALID_LANGUAGES = new Set(['ru', 'en', 'zh']);
const VALID_TOUCH_MODES = new Set(['auto', 'on', 'off']);
const VALID_SKELETON_VARIANTS = new Set<SkeletonVariant>([
  'skeleton_warrior',
  'skeleton_guard',
  'skeleton_berserker',
  'skeleton_crossbow',
  'skeleton_mage'
]);
const FORBIDDEN_PII_KEYS = new Set([
  'password',
  'passwd',
  'secret',
  'token',
  'accesstoken',
  'refreshtoken',
  'email',
  'mail',
  'useremail',
  'ip',
  'ipaddress',
  'cardnumber',
  'cvv',
  'cvc',
  'payment',
  'billing',
  'iban'
]);

const MAX_CURRENCY = 100_000_000;
const MAX_SLOT_COUNT = 10;

export class LocalStorageSaveAdapter implements SaveAdapter {
  public readonly name = 'localStorage';

  private getStorage(): Storage | null {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return null;
      return window.localStorage;
    } catch {
      return null;
    }
  }

  public isAvailable(): boolean {
    const ls = this.getStorage();
    if (!ls) return false;
    try {
      const probe = `${SAVE_TMP_KEY}-probe`;
      ls.setItem(probe, '1');
      const ok = ls.getItem(probe) === '1';
      ls.removeItem(probe);
      return ok;
    } catch {
      return false;
    }
  }

  public getItem(key: string): string | null {
    const ls = this.getStorage();
    if (!ls) return null;
    try {
      return ls.getItem(key);
    } catch {
      return null;
    }
  }

  public setItem(key: string, value: string): void {
    const ls = this.getStorage();
    if (!ls) throw new Error('localStorage unavailable');
    ls.setItem(key, value);
  }

  public removeItem(key: string): void {
    const ls = this.getStorage();
    if (!ls) return;
    try {
      ls.removeItem(key);
    } catch {
      // ignore cleanup error
    }
  }

  public writeAtomic(key: string, tmpKey: string, serialized: string): void {
    const ls = this.getStorage();
    if (!ls) throw new Error('localStorage unavailable');
    // 1. Write snapshot to temporary key
    ls.setItem(tmpKey, serialized);
    // 2. Verify read-back matches byte-for-byte & parses as JSON
    const readBack = ls.getItem(tmpKey);
    if (readBack !== serialized) {
      throw new Error('Atomic save verification mismatch');
    }
    JSON.parse(readBack);
    // 3. Commit to primary key
    ls.setItem(key, serialized);
    // 4. Remove temporary key
    try {
      ls.removeItem(tmpKey);
    } catch {
      // non-fatal if cleanup fails after commit
    }
  }
}

export interface CloudSyncClient {
  readRemote(gameId: string): Promise<string | null>;
  writeRemote(gameId: string, serialized: string): Promise<void>;
  removeRemote(gameId: string): Promise<void>;
}

/**
 * Future-ready CloudSaveAdapter interface wrapper.
 * Falls back transparently until a remote CloudSyncClient is configured.
 */
export class CloudSaveAdapter implements SaveAdapter {
  public readonly name = 'cloud';
  private cache = new Map<string, string>();
  private client: CloudSyncClient | null;

  constructor(client: CloudSyncClient | null = null) {
    this.client = client;
  }

  public isAvailable(): boolean {
    return this.client !== null;
  }

  public getItem(key: string): string | null {
    return this.cache.get(key) ?? null;
  }

  public setItem(key: string, value: string): void {
    this.cache.set(key, value);
    if (this.client) {
      void this.client.writeRemote(GAME_ID, value);
    }
  }

  public removeItem(key: string): void {
    this.cache.delete(key);
    if (this.client) {
      void this.client.removeRemote(GAME_ID);
    }
  }

  public writeAtomic(key: string, tmpKey: string, serialized: string): void {
    this.cache.set(tmpKey, serialized);
    JSON.parse(serialized);
    this.setItem(key, serialized);
    this.cache.delete(tmpKey);
  }
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

function isFiniteNum(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function isSafeNonNegativeInt(v: unknown, max = MAX_CURRENCY): v is number {
  return typeof v === 'number' && Number.isInteger(v) && Number.isFinite(v) && v >= 0 && v <= max;
}

function validateJsonTree(value: unknown, depth = 0): boolean {
  if (depth > 20) return false;
  if (value === null) return true;
  const t = typeof value;
  if (t === 'boolean') return true;
  if (t === 'string') {
    return !/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(value as string);
  }
  if (t === 'number') return Number.isFinite(value);
  if (t === 'undefined' || t === 'function' || t === 'symbol' || t === 'bigint') return false;
  if (Array.isArray(value)) {
    return value.every((item) => validateJsonTree(item, depth + 1));
  }
  if (typeof Element !== 'undefined' && value instanceof Element) return false;
  if (typeof EventTarget !== 'undefined' && value instanceof EventTarget) return false;
  if (isPlainObject(value)) {
    for (const k of Object.keys(value)) {
      if (FORBIDDEN_PII_KEYS.has(k.toLowerCase())) return false;
      if (value[k] === undefined) continue;
      if (!validateJsonTree(value[k], depth + 1)) return false;
    }
    return true;
  }
  return false;
}

function sanitizeNickname(raw: unknown, fallbackLang?: GameLanguage): string {
  const defNick = getDefaultNickname(fallbackLang);
  const s = typeof raw === 'string' ? raw : defNick;
  const cleaned = s.replace(/[<>]/g, '').trim().slice(0, 24);
  if (!cleaned || /@/.test(cleaned)) {
    return defNick;
  }
  return cleaned;
}

function clampInt(raw: unknown, min: number, max: number, fallback: number): number {
  const n = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function clampFloat(raw: unknown, min: number, max: number, fallback: number): number {
  const n = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function getDefaultSave(lang?: GameLanguage): GameSave {
  const now = new Date();
  const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  return {
    nickname: getDefaultNickname(lang),
    coins: 20,
    playerLevel: 1,
    playerXP: 0,
    difficulty: 'normal',
    activeWand: 1,
    activeSpell: 'fire',
    activeSkin: 'default',
    totalWins: 0,
    bestStreak: 0,
    currentStreak: 0,
    lightningColor: '#eab308',
    permManaMax: 100,
    permFireBonus: 0,
    permLightBonus: 0,
    selectedLocation: 0,
    timeOfDay: 'day',
    season: 'summer',
    wandStars: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    spellMastery: { fire: 1, ice: 1, lightning: 1, wind: 1, poison: 1, arcane: 1 },
    ancientTomes: {},
    armor: { boots: 0, cloak: 0, ring: 0, amulet: 0 },
    inventory: {
      wand: { 1: 1, 2: 0, 3: 0, 4: 0, 5: 0 },
      potion: { 1: 1, 2: 0, 3: 0 }
    },
    unlocked: {
      spells: { fire: true, ice: true, lightning: false, wind: false, poison: false, arcane: false },
      wands: { 1: true, 2: false, 3: false, 4: false, 5: false },
      armor: {
        boots: { 1: false, 2: false, 3: false, 4: false },
        cloak: { 1: false, 2: false, 3: false, 4: false },
        ring: { 1: false, 2: false, 3: false, 4: false },
        amulet: { 1: false, 2: false, 3: false, 4: false }
      },
      potions: { 1: true, 2: false, 3: false },
      skins: { default: true, fire: false, ice: false, dark: false, golden: false, lich: false, titan: false },
      locations: { 0: true }
    },
    pets: { bat: 0, cat: 0, zombie: 0, snake: 0, dragon: 0 },
    daily: { last: '', streak: 0, adDoubledDate: '' },
    dailyRewards: createDefaultDailyRewards(),
    monthly: {
      monthKey,
      claimedDays: {}
    },
    dailyQuests: { date: '', quests: [], claimed: [false, false, false] },
    achievements: {},
    bag: {
      herbs: { lavender: 1, frostroot: 0, adder: 0, gooseLiver: 0, sulfur: 0, ruby: 0, topaz: 0 },
      potions: { heal1: 1, heal2: 0, heal3: 0 },
      cards: { fire: 1, ice: 1, lightning: 0, wind: 0, poison: 0, arcane: 0 },
      misc: { gem: 0, scroll: 0, key: 0 },
      wands: { 1: 1, 2: 0, 3: 0, 4: 0, 5: 0 },
      scrolls: { fire: 0, lightning: 0, necromancy: 0 }
    },
    altarGrimoireClaimed: false,
    magicSchools: {
      destruction: { level: 15, xp: 0, xpNext: 120 },
      restoration: { level: 15, xp: 0, xpNext: 120 },
      alteration: { level: 15, xp: 0, xpNext: 120 },
      conjuration: { level: 15, xp: 0, xpNext: 120 }
    },
    perkPoints: 2,
    perks: {
      destr_novice: true
    },
    skills: { ...DEFAULT_HERO_SKILLS },
    skillPoints: 2,
    equippedSword: '',
    equippedShield: '',
    equippedCard: 'card_fire',
    gearInventory: {
      card_fire: 1
    },
    itemRanks: {
      card_fire: 1
    },
    storyQuests: createDefaultStoryQuests(),
    metMages: {},
    castleStage: 1,
    unlockedFreeWorld: false,
    cryptKeys: 0,
    openedMainTombs: {},
    monetization: {
      menuAdDate: '',
      menuAdCount: 0,
      starterBundleClaimed: false,
      purchasedPacks: {},
      totalCoinsPurchased: 0
    }
  };
}

export function getDefaultSettings(langOverride?: GameLanguage): SaveSettingsV2 {
  const initial = detectInitialLanguage();
  return {
    mouseSensitivity: 1.0,
    graphicsQuality: 'auto',
    viewMode: '3d',
    language: langOverride || initial.language,
    languageManual: false,
    touchControlsMode: 'on',
    touchControlsManual: false,
    touchScale: 1.0,
    touchOpacity: 0.85,
    touchCameraSensitivity: 1.1
  };
}

export function createEmptyEnvelope(reason = 'init', langOverride?: GameLanguage): SaveEnvelopeV2 {
  const now = new Date().toISOString();
  const settings = getDefaultSettings(langOverride);
  const permanent = getDefaultSave(settings.language);
  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    gameId: GAME_ID,
    saveId: 'local',
    createdAt: now,
    updatedAt: now,
    lastSaveReason: reason,
    gameVersion: CURRENT_GAME_VERSION,
    payload: {
      permanent,
      settings,
      slots: [],
      session: null
    },
    meta: {
      hasProgress: false,
      currentMode: 'menu',
      activeArenaName: getLocationInfo(0, settings.language).name,
      playerLevel: permanent.playerLevel || 1
    }
  };
}

export function sanitizeGameSave(raw: unknown): GameSave {
  const def = getDefaultSave();
  if (!isPlainObject(raw)) return def;

  const merged: GameSave = {
    ...def,
    nickname: sanitizeNickname(raw.nickname),
    coins: clampInt(raw.coins, 0, MAX_CURRENCY, def.coins),
    playerLevel: clampInt(raw.playerLevel, 1, MAX_LEVEL, 1),
    playerXP: clampInt(raw.playerXP, 0, MAX_CURRENCY, 0),
    difficulty: VALID_DIFFICULTIES.has(String(raw.difficulty))
      ? (raw.difficulty as GameSave['difficulty'])
      : 'normal',
    activeWand: clampInt(raw.activeWand, 1, 5, 1),
    activeSpell: typeof raw.activeSpell === 'string' && raw.activeSpell in SPELLS ? raw.activeSpell : 'fire',
    activeSkin: typeof raw.activeSkin === 'string' && raw.activeSkin in SKINS ? raw.activeSkin : 'default',
    totalWins: clampInt(raw.totalWins, 0, 1_000_000, 0),
    bestStreak: clampInt(raw.bestStreak, 0, 1_000_000, 0),
    currentStreak: clampInt(raw.currentStreak, 0, 1_000_000, 0),
    lightningColor: typeof raw.lightningColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.lightningColor)
      ? raw.lightningColor
      : def.lightningColor,
    permManaMax: clampInt(raw.permManaMax, 50, 10_000, 100),
    permFireBonus: clampFloat(raw.permFireBonus, 0, 50, 0),
    permLightBonus: clampFloat(raw.permLightBonus, 0, 50, 0),
    selectedLocation: clampInt(raw.selectedLocation, 0, Math.max(0, LOCATIONS.length - 1), 0),
    timeOfDay: VALID_TIME_OF_DAY.has(String(raw.timeOfDay))
      ? (raw.timeOfDay as GameSave['timeOfDay'])
      : 'day',
    season: VALID_SEASONS.has(String(raw.season)) ? (raw.season as GameSave['season']) : 'summer',
    wandStars: { ...def.wandStars },
    spellMastery: { ...def.spellMastery },
    ancientTomes: {},
    armor: { ...def.armor },
    inventory: {
      wand: { ...def.inventory.wand },
      potion: { ...def.inventory.potion }
    },
    unlocked: {
      spells: { ...def.unlocked.spells },
      wands: { ...def.unlocked.wands },
      armor: {
        boots: { ...def.unlocked.armor.boots },
        cloak: { ...def.unlocked.armor.cloak },
        ring: { ...def.unlocked.armor.ring },
        amulet: { ...def.unlocked.armor.amulet }
      },
      potions: { ...def.unlocked.potions },
      skins: { ...def.unlocked.skins },
      locations: { ...def.unlocked.locations }
    },
    pets: { ...def.pets },
    daily: { ...def.daily },
    dailyRewards: createDefaultDailyRewards(),
    monthly: { ...def.monthly, claimedDays: {} },
    dailyQuests: { date: '', quests: [], claimed: [false, false, false] },
    achievements: {},
    bag: {
      herbs: { ...def.bag.herbs },
      potions: { ...def.bag.potions },
      cards: { ...def.bag.cards },
      misc: { ...def.bag.misc },
      wands: { ...def.bag.wands },
      scrolls: { fire: 0, lightning: 0, necromancy: 0 }
    },
    altarGrimoireClaimed: Boolean(raw.altarGrimoireClaimed),
    ...(isFiniteNum(raw.lastAltarWinClaim)
      ? { lastAltarWinClaim: clampInt(raw.lastAltarWinClaim, 0, 1_000_000, 0) }
      : {}),
    magicSchools: {
      destruction: { ...def.magicSchools!.destruction },
      restoration: { ...def.magicSchools!.restoration },
      alteration: { ...def.magicSchools!.alteration },
      conjuration: { ...def.magicSchools!.conjuration }
    },
    perkPoints: clampInt(raw.perkPoints, 0, 500, 2),
    perks: { destr_novice: true },
    skills: { ...DEFAULT_HERO_SKILLS },
    skillPoints: clampInt(raw.skillPoints, 0, 500, 2),
    equippedSword:
      typeof raw.equippedSword === 'string' && RPG_GEAR_CATALOG[raw.equippedSword]?.kind === 'sword'
        ? raw.equippedSword
        : '',
    equippedShield:
      typeof raw.equippedShield === 'string' && RPG_GEAR_CATALOG[raw.equippedShield]?.kind === 'shield'
        ? raw.equippedShield
        : '',
    equippedCard:
      typeof raw.equippedCard === 'string' && RPG_GEAR_CATALOG[raw.equippedCard]?.kind === 'card'
        ? raw.equippedCard
        : 'card_fire',
    gearInventory: { ...def.gearInventory },
    itemRanks: { ...def.itemRanks },
    storyQuests: createDefaultStoryQuests(),
    metMages: {},
    castleStage: clampInt(raw.castleStage, 1, 5, 1),
    unlockedFreeWorld: Boolean(raw.unlockedFreeWorld) || clampInt(raw.castleStage, 1, 5, 1) >= 5,
    cryptKeys: clampInt(raw.cryptKeys, 0, 99, 0),
    openedMainTombs: {}
  };

  if (isPlainObject(raw.wandStars)) {
    for (let i = 1; i <= 5; i++) {
      merged.wandStars[i] = clampInt(raw.wandStars[String(i)], 0, 1000, 0);
    }
  }
  if (isPlainObject(raw.spellMastery)) {
    for (const k of Object.keys(SPELLS)) {
      merged.spellMastery[k] = clampInt(raw.spellMastery[k], 1, 500, 1);
    }
  }
  if (isPlainObject(raw.ancientTomes)) {
    for (const k of Object.keys(raw.ancientTomes)) {
      if (k in ANCIENT_TOMES) {
        merged.ancientTomes[k] = clampInt(raw.ancientTomes[k], 0, 10, 0);
      }
    }
    if (merged.ancientTomes.altar_grimoire) {
      merged.altarGrimoireClaimed = true;
    }
  }
  if (isPlainObject(raw.armor)) {
    merged.armor = {
      boots: clampInt(raw.armor.boots, 0, 4, 0),
      cloak: clampInt(raw.armor.cloak, 0, 4, 0),
      ring: clampInt(raw.armor.ring, 0, 4, 0),
      amulet: clampInt(raw.armor.amulet, 0, 4, 0)
    };
  }
  if (isPlainObject(raw.inventory)) {
    if (isPlainObject(raw.inventory.wand)) {
      for (let i = 1; i <= 5; i++) {
        merged.inventory.wand[i] = clampInt(raw.inventory.wand[String(i)], 0, 999, i === 1 ? 1 : 0);
      }
    }
    if (isPlainObject(raw.inventory.potion)) {
      for (let i = 1; i <= 3; i++) {
        merged.inventory.potion[i] = clampInt(raw.inventory.potion[String(i)], 0, 999, i === 1 ? 1 : 0);
      }
    }
  }
  if (isPlainObject(raw.unlocked)) {
    if (isPlainObject(raw.unlocked.spells)) {
      for (const k of Object.keys(SPELLS)) {
        merged.unlocked.spells[k] = Boolean(raw.unlocked.spells[k]);
      }
    }
    if (isPlainObject(raw.unlocked.wands)) {
      for (let i = 1; i <= 5; i++) {
        merged.unlocked.wands[i] = Boolean(raw.unlocked.wands[String(i)]);
      }
    }
    if (isPlainObject(raw.unlocked.armor)) {
      for (const piece of ['boots', 'cloak', 'ring', 'amulet'] as const) {
        const srcPiece = raw.unlocked.armor[piece];
        if (isPlainObject(srcPiece)) {
          for (let t = 1; t <= 4; t++) {
            merged.unlocked.armor[piece][t] = Boolean(srcPiece[String(t)]);
          }
        }
      }
    }
    if (isPlainObject(raw.unlocked.potions)) {
      for (let i = 1; i <= 3; i++) {
        merged.unlocked.potions[i] = Boolean(raw.unlocked.potions[String(i)]);
      }
    }
    if (isPlainObject(raw.unlocked.skins)) {
      for (const k of Object.keys(SKINS)) {
        merged.unlocked.skins[k] = Boolean(raw.unlocked.skins[k]);
      }
    }
    if (isPlainObject(raw.unlocked.locations)) {
      for (const k of Object.keys(raw.unlocked.locations)) {
        const idx = Number(k);
        if (Number.isInteger(idx) && idx >= 0 && idx < LOCATIONS.length) {
          merged.unlocked.locations[idx] = Boolean(raw.unlocked.locations[k]);
        }
      }
    }
  }
  // Core guarantees
  merged.unlocked.spells.fire = true;
  merged.unlocked.spells.ice = true;
  merged.unlocked.wands[1] = true;
  merged.unlocked.skins.default = true;
  merged.unlocked.locations[0] = true;
  merged.unlocked.potions[1] = true;

  if (isPlainObject(raw.pets)) {
    for (const k of Object.keys(PETS)) {
      merged.pets[k] = clampInt(raw.pets[k], 0, 50, 0);
    }
  }
  if (isPlainObject(raw.daily)) {
    merged.daily = {
      last: typeof raw.daily.last === 'string' ? raw.daily.last.slice(0, 40) : '',
      streak: clampInt(raw.daily.streak, 0, 10000, 0),
      adDoubledDate: typeof raw.daily.adDoubledDate === 'string' ? raw.daily.adDoubledDate.slice(0, 40) : ''
    };
  }
  if (isPlainObject(raw.dailyRewards)) {
    merged.dailyRewards = normalizeDailyRewards(raw.dailyRewards as Partial<GameSave['dailyRewards']>);
  } else if (merged.daily.streak > 0) {
    const legacyStreak = Math.min(30, Math.max(0, merged.daily.streak));
    const claimed: number[] = [];
    for (let d = 1; d <= legacyStreak; d++) claimed.push(d);
    const claimedToday = merged.daily.last === new Date().toDateString();
    merged.dailyRewards = {
      streakDay: legacyStreak,
      lastClaimDate: claimedToday ? getLocalDateKey() : null,
      claimedDays: claimed,
      cycleCount: Math.floor(Math.max(0, merged.daily.streak - 1) / 30),
      lastClaimTimestamp: claimedToday ? Date.now() : 0
    };
  }
  const now = new Date();
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  if (isPlainObject(raw.monthly) && raw.monthly.monthKey === currentMonthKey) {
    const days: Record<number, boolean> = {};
    if (isPlainObject(raw.monthly.claimedDays)) {
      for (const k of Object.keys(raw.monthly.claimedDays)) {
        const day = Number(k);
        if (Number.isInteger(day) && day >= 1 && day <= 31) {
          days[day] = Boolean(raw.monthly.claimedDays[k]);
        }
      }
    }
    merged.monthly = { monthKey: currentMonthKey, claimedDays: days };
  }
  if (isPlainObject(raw.dailyQuests)) {
    const quests: Quest[] = Array.isArray(raw.dailyQuests.quests)
      ? raw.dailyQuests.quests
          .filter(isPlainObject)
          .slice(0, 3)
          .map((q) => ({
            id: typeof q.id === 'string' ? q.id.slice(0, 32) : 'win2',
            text: typeof q.text === 'string' ? q.text.slice(0, 120) : '',
            target: clampInt(q.target, 1, 10000, 1),
            reward: clampInt(q.reward, 0, 10000, 50),
            prog: clampInt(q.prog, 0, 100000, 0)
          }))
      : [];
    const claimed = Array.isArray(raw.dailyQuests.claimed)
      ? [Boolean(raw.dailyQuests.claimed[0]), Boolean(raw.dailyQuests.claimed[1]), Boolean(raw.dailyQuests.claimed[2])]
      : [false, false, false];
    merged.dailyQuests = {
      date: typeof raw.dailyQuests.date === 'string' ? raw.dailyQuests.date.slice(0, 40) : '',
      quests,
      claimed
    };
  }
  if (isPlainObject(raw.achievements)) {
    for (const k of Object.keys(raw.achievements)) {
      if (typeof raw.achievements[k] === 'boolean' && raw.achievements[k]) {
        merged.achievements[k] = true;
      }
    }
  }
  if (isPlainObject(raw.bag)) {
    if (isPlainObject(raw.bag.herbs)) {
      for (const k of Object.keys(def.bag.herbs)) {
        merged.bag.herbs[k] = clampInt(raw.bag.herbs[k], 0, 9999, def.bag.herbs[k]);
      }
    }
    if (isPlainObject(raw.bag.potions)) {
      for (const k of Object.keys(def.bag.potions)) {
        merged.bag.potions[k] = clampInt(raw.bag.potions[k], 0, 9999, def.bag.potions[k]);
      }
    }
    if (isPlainObject(raw.bag.cards)) {
      for (const k of Object.keys(SPELLS)) {
        merged.bag.cards[k] = clampInt(raw.bag.cards[k], 0, 99, def.bag.cards[k] ?? 0);
      }
      merged.bag.cards.fire = Math.max(1, merged.bag.cards.fire);
      merged.bag.cards.ice = Math.max(1, merged.bag.cards.ice);
    }
    if (isPlainObject(raw.bag.misc)) {
      for (const k of Object.keys(def.bag.misc)) {
        merged.bag.misc[k] = clampInt(raw.bag.misc[k], 0, 9999, def.bag.misc[k]);
      }
    }
    if (isPlainObject(raw.bag.wands)) {
      for (let i = 1; i <= 5; i++) {
        merged.bag.wands[i] = clampInt(raw.bag.wands[String(i)], 0, 99, i === 1 ? 1 : 0);
      }
    }
    if (isPlainObject(raw.bag.scrolls)) {
      merged.bag.scrolls = {
        fire: clampInt(raw.bag.scrolls.fire, 0, 999, 0),
        lightning: clampInt(raw.bag.scrolls.lightning, 0, 999, 0),
        necromancy: clampInt(raw.bag.scrolls.necromancy, 0, 999, 0)
      };
    }
  }
  if (isPlainObject(raw.magicSchools)) {
    for (const sch of ['destruction', 'restoration', 'alteration', 'conjuration'] as const) {
      const s = raw.magicSchools[sch];
      if (isPlainObject(s)) {
        merged.magicSchools![sch] = {
          level: clampInt(s.level, 1, 100, 15),
          xp: clampInt(s.xp, 0, MAX_CURRENCY, 0),
          xpNext: clampInt(s.xpNext, 10, MAX_CURRENCY, 120)
        };
      }
    }
  }
  if (isPlainObject(raw.perks)) {
    for (const k of Object.keys(raw.perks)) {
      if (raw.perks[k] === true && /^[\w-]{1,48}$/.test(k)) {
        merged.perks![k] = true;
      }
    }
    merged.perks!.destr_novice = true;
  }
  if (isPlainObject(raw.skills)) {
    merged.skills = {
      strength: clampInt(raw.skills.strength, 1, 100, 1),
      dexterity: clampInt(raw.skills.dexterity, 1, 100, 1),
      ancientKnowledge: clampInt(raw.skills.ancientKnowledge, 1, 100, 1),
      shieldMastery: clampInt(raw.skills.shieldMastery, 1, 100, 1),
      regeneration: clampInt(raw.skills.regeneration, 1, 100, 1)
    };
  }
  if (isPlainObject(raw.gearInventory)) {
    for (const k of Object.keys(raw.gearInventory)) {
      if (k in RPG_GEAR_CATALOG) {
        merged.gearInventory![k] = clampInt(raw.gearInventory[k], 0, 999, 0);
      }
    }
    merged.gearInventory!.card_fire = Math.max(1, merged.gearInventory!.card_fire || 0);
  }
  if (isPlainObject(raw.itemRanks)) {
    for (const k of Object.keys(raw.itemRanks)) {
      if (k in RPG_GEAR_CATALOG) {
        merged.itemRanks![k] = clampInt(raw.itemRanks[k], 1, 20, 1);
      }
    }
    merged.itemRanks!.card_fire = Math.max(1, merged.itemRanks!.card_fire || 1);
  }
  if (isPlainObject(raw.storyQuests)) {
    for (const qDef of STORY_QUEST_DEFS) {
      const srcQ = raw.storyQuests[qDef.id];
      if (isPlainObject(srcQ)) {
        const prog = clampInt(srcQ.prog, 0, qDef.target, 0);
        const done = Boolean(srcQ.done) || prog >= qDef.target;
        merged.storyQuests![qDef.id] = {
          prog: done ? qDef.target : prog,
          target: qDef.target,
          done
        };
      }
    }
  }
  if (isPlainObject(raw.metMages)) {
    const validNpcKeys = new Set(MAGE_NPCS.map(n => n.key));
    for (const k of Object.keys(raw.metMages)) {
      if (validNpcKeys.has(k as any) && raw.metMages[k] === true) {
        merged.metMages![k] = true;
      }
    }
  }
  if (isPlainObject(raw.openedMainTombs)) {
    for (const k of Object.keys(raw.openedMainTombs)) {
      const stageIdx = Number(k);
      if (Number.isInteger(stageIdx) && stageIdx >= 1 && stageIdx <= 5 && raw.openedMainTombs[k] === true) {
        merged.openedMainTombs![stageIdx] = true;
      }
    }
  }
  if (isPlainObject(raw.monetization)) {
    const packs: Record<string, number> = {};
    if (isPlainObject(raw.monetization.purchasedPacks)) {
      for (const k of Object.keys(raw.monetization.purchasedPacks)) {
        if (/^[\w-]{1,40}$/.test(k)) {
          packs[k] = clampInt(raw.monetization.purchasedPacks[k], 0, 10_000, 0);
        }
      }
    }
    merged.monetization = {
      menuAdDate: typeof raw.monetization.menuAdDate === 'string' ? raw.monetization.menuAdDate.slice(0, 40) : '',
      menuAdCount: clampInt(raw.monetization.menuAdCount, 0, 100, 0),
      starterBundleClaimed: Boolean(raw.monetization.starterBundleClaimed),
      purchasedPacks: packs,
      totalCoinsPurchased: clampInt(raw.monetization.totalCoinsPurchased, 0, MAX_CURRENCY, 0)
    };
  }

  return merged;
}

function sanitizeCheckpoint(raw: unknown): BattleSessionCheckpoint | null {
  if (!isPlainObject(raw) || raw.active !== true) return null;
  if (!validateJsonTree(raw)) return null;
  const playerHp = clampFloat(raw.playerHp, 0, 100_000, 0);
  if (playerHp <= 0) return null;

  const queue: SkeletonVariant[] = Array.isArray(raw.guardQueue)
    ? raw.guardQueue.filter((q): q is SkeletonVariant => typeof q === 'string' && VALID_SKELETON_VARIANTS.has(q as SkeletonVariant)).slice(0, 20)
    : [];

  return {
    active: true,
    savedAt: typeof raw.savedAt === 'string' ? raw.savedAt.slice(0, 40) : new Date().toISOString(),
    selectedLocation: clampInt(raw.selectedLocation, 0, Math.max(0, LOCATIONS.length - 1), 0),
    castleStage: clampInt(raw.castleStage, 1, 5, 1),
    viewMode: VALID_VIEW_MODES.has(String(raw.viewMode)) ? (raw.viewMode as '3d' | '2d') : '3d',
    encounterStage: raw.encounterStage === 'boss_duel' ? 'boss_duel' : 'guards',
    isBossFight: Boolean(raw.isBossFight),
    defeatedGuardsCount: clampInt(raw.defeatedGuardsCount, 0, 50, 0),
    totalGuardsCount: clampInt(raw.totalGuardsCount, 0, 50, queue.length),
    guardQueue: queue,
    playerHp,
    playerMaxHp: clampFloat(raw.playerMaxHp, 10, 100_000, 100),
    playerMana: clampFloat(raw.playerMana, 0, 100_000, 100),
    playerManaMax: clampFloat(raw.playerManaMax, 10, 100_000, 100),
    playerStamina: clampFloat(raw.playerStamina, 0, 100_000, 100),
    playerMaxStamina: clampFloat(raw.playerMaxStamina, 10, 100_000, 100),
    playerGuardHp: clampFloat(raw.playerGuardHp, 0, 100_000, 100),
    playerX3d: clampFloat(raw.playerX3d, -160, 160, 0),
    playerZ3d: clampFloat(raw.playerZ3d, -160, 160, 48),
    weaponStance: raw.weaponStance === 'sword' ? 'sword' : 'staff',
    playerTorchLit: raw.playerTorchLit !== false,
    enemyHp: clampFloat(raw.enemyHp, 0, 200_000, 100),
    enemyMaxHp: clampFloat(raw.enemyMaxHp, 1, 200_000, 100),
    ...(typeof raw.enemyType === 'string' && raw.enemyType ? { enemyType: raw.enemyType.slice(0, 32) } : {}),
    ...(typeof raw.bossName === 'string' && raw.bossName ? { bossName: raw.bossName.slice(0, 80) } : {}),
    altarGrimoireClaimedThisBattle: Boolean(raw.altarGrimoireClaimedThisBattle),
    cryptKeyDroppedThisRoom: Boolean(raw.cryptKeyDroppedThisRoom),
    mainTombOpenedThisRoom: Boolean(raw.mainTombOpenedThisRoom),
    gateOpenTriggered: Boolean(raw.gateOpenTriggered),
    battleElapsedTicks: clampInt(raw.battleElapsedTicks, 0, 10_000_000, 0),
    ult: clampFloat(raw.ult, 0, 100, 0),
    combo: clampInt(raw.combo, 0, 100_000, 0)
  };
}

function sanitizeSlots(raw: unknown): SaveSlot[] {
  if (!Array.isArray(raw)) return [];
  const valid: SaveSlot[] = [];
  for (const item of raw) {
    if (!isPlainObject(item)) continue;
    if (typeof item.id !== 'string' || typeof item.saveName !== 'string' || typeof item.data !== 'string') continue;
    const totalWins = clampInt(item.totalWins, 0, 1_000_000, -1);
    const coins = clampInt(item.coins, 0, MAX_CURRENCY, -1);
    if (totalWins < 0 || coins < 0) continue;
    // Validate inner slot payload decodes cleanly without NaN/PII
    try {
      const json = item.data.trim().startsWith('{')
        ? item.data
        : decodeURIComponent(atob(item.data));
      const parsed = JSON.parse(json);
      if (!isPlainObject(parsed) || !validateJsonTree(parsed)) continue;
    } catch {
      continue;
    }
    valid.push({
      id: item.id.slice(0, 64),
      saveName: item.saveName.slice(0, 80),
      nickname: sanitizeNickname(item.nickname),
      dateStr: typeof item.dateStr === 'string' ? item.dateStr.slice(0, 24) : '',
      timeStr: typeof item.timeStr === 'string' ? item.timeStr.slice(0, 24) : '',
      totalWins,
      coins,
      evoName: typeof item.evoName === 'string' ? item.evoName.slice(0, 32) : getEvoName(1),
      data: item.data
    });
    if (valid.length >= MAX_SLOT_COUNT) break;
  }
  return valid;
}

export function computeEvoLevel(totalWins: number): number {
  if (totalWins >= 35) return 5;
  if (totalWins >= 20) return 4;
  if (totalWins >= 10) return 3;
  if (totalWins >= 5) return 2;
  return 1;
}

export function computeHasProgress(
  permanent: GameSave,
  session: BattleSessionCheckpoint | null,
  slots: SaveSlot[]
): boolean {
  if (session?.active) return true;
  if (slots.length > 0) return true;
  if (permanent.totalWins > 0 || (permanent.playerLevel || 1) > 1 || (permanent.playerXP || 0) > 0) return true;
  if ((permanent.castleStage || 1) > 1 || permanent.unlockedFreeWorld) return true;
  if (permanent.coins !== 20 || permanent.selectedLocation > 0) return true;
  if (permanent.bestStreak > 0 || permanent.altarGrimoireClaimed) return true;
  if (Object.keys(permanent.achievements || {}).length > 0) return true;
  if (Object.values(permanent.ancientTomes || {}).some((v) => v > 0)) return true;
  if (Object.values(permanent.pets || {}).some((v) => v > 0)) return true;
  return false;
}

export function isSaveValid(data: unknown): data is SaveEnvelopeV2 {
  if (!isPlainObject(data)) return false;
  if (data.schemaVersion !== SAVE_SCHEMA_VERSION) return false;
  if (data.gameId !== GAME_ID) return false;
  if (data.saveId !== 'local') return false;
  if (typeof data.createdAt !== 'string' || !Number.isFinite(Date.parse(data.createdAt))) return false;
  if (typeof data.updatedAt !== 'string' || !Number.isFinite(Date.parse(data.updatedAt))) return false;
  if (typeof data.lastSaveReason !== 'string' || !data.lastSaveReason) return false;
  if (typeof data.gameVersion !== 'string' || !data.gameVersion) return false;
  if (!validateJsonTree(data)) return false;

  if (!isPlainObject(data.payload) || !isPlainObject(data.meta)) return false;
  if (typeof data.meta.hasProgress !== 'boolean') return false;
  if (!['menu', '3d', '2d'].includes(String(data.meta.currentMode))) return false;

  const { permanent, settings, slots, session } = data.payload as Record<string, unknown>;
  if (!isPlainObject(permanent) || !isPlainObject(settings) || !Array.isArray(slots)) return false;

  if (typeof permanent.nickname !== 'string' || permanent.nickname.length === 0 || permanent.nickname.length > 24) return false;
  if (!isSafeNonNegativeInt(permanent.coins)) return false;
  const pLevel = permanent.playerLevel ?? 1;
  if (!isSafeNonNegativeInt(pLevel, MAX_LEVEL) || Number(pLevel) < 1) return false;
  if (!isSafeNonNegativeInt(permanent.playerXP ?? 0)) return false;
  if (!isSafeNonNegativeInt(permanent.totalWins, 1_000_000)) return false;
  if (!isSafeNonNegativeInt(permanent.bestStreak, 1_000_000)) return false;
  if (!isSafeNonNegativeInt(permanent.currentStreak, 1_000_000)) return false;
  if (!isSafeNonNegativeInt(permanent.selectedLocation, Math.max(0, LOCATIONS.length - 1))) return false;
  if (!isSafeNonNegativeInt(permanent.activeWand, 5) || (permanent.activeWand as number) < 1) return false;
  if (typeof permanent.activeSpell !== 'string' || !(permanent.activeSpell in SPELLS)) return false;
  if (typeof permanent.activeSkin !== 'string' || !(permanent.activeSkin in SKINS)) return false;
  if (!VALID_DIFFICULTIES.has(String(permanent.difficulty || 'normal'))) return false;
  if (!VALID_TIME_OF_DAY.has(String(permanent.timeOfDay || 'day'))) return false;
  if (!VALID_SEASONS.has(String(permanent.season || 'summer'))) return false;
  if (!isFiniteNum(permanent.permManaMax) || permanent.permManaMax < 50) return false;
  if (!isFiniteNum(permanent.permFireBonus) || permanent.permFireBonus < 0) return false;
  if (!isFiniteNum(permanent.permLightBonus) || permanent.permLightBonus < 0) return false;

  if (!isFiniteNum(settings.mouseSensitivity) || settings.mouseSensitivity < 0.2 || settings.mouseSensitivity > 3.0) {
    return false;
  }
  if (!VALID_QUALITIES.has(String(settings.graphicsQuality))) return false;
  if (!VALID_VIEW_MODES.has(String(settings.viewMode))) return false;
  if (!VALID_LANGUAGES.has(String(settings.language))) return false;
  if (typeof settings.languageManual !== 'boolean') return false;
  if (!VALID_TOUCH_MODES.has(String(settings.touchControlsMode))) return false;
  if (settings.touchControlsManual !== undefined && typeof settings.touchControlsManual !== 'boolean') {
    return false;
  }
  if (!isFiniteNum(settings.touchScale) || settings.touchScale < 0.7 || settings.touchScale > 1.45) return false;
  if (!isFiniteNum(settings.touchOpacity) || settings.touchOpacity < 0.3 || settings.touchOpacity > 1.0) return false;
  if (!isFiniteNum(settings.touchCameraSensitivity) || settings.touchCameraSensitivity < 0.3 || settings.touchCameraSensitivity > 3.0) {
    return false;
  }

  if (session !== null && session !== undefined) {
    if (!isPlainObject(session) || session.active !== true) return false;
    if (!isFiniteNum(session.playerHp) || session.playerHp <= 0) return false;
    if (!isFiniteNum(session.playerMana) || session.playerMana < 0) return false;
    if (!isFiniteNum(session.playerStamina) || session.playerStamina < 0) return false;
    if (!isSafeNonNegativeInt(session.selectedLocation, Math.max(0, LOCATIONS.length - 1))) return false;
  }

  for (const s of slots) {
    if (!isPlainObject(s)) return false;
    if (typeof s.id !== 'string' || typeof s.saveName !== 'string' || typeof s.data !== 'string') return false;
    if (!isSafeNonNegativeInt(s.coins) || !isSafeNonNegativeInt(s.totalWins, 1_000_000)) return false;
  }

  return true;
}

export function migrateSave(raw: unknown): SaveEnvelopeV2 | null {
  if (!isPlainObject(raw)) return null;
  if (!validateJsonTree(raw)) return null;

  // Already v2 envelope: normalize & validate
  if (raw.schemaVersion === SAVE_SCHEMA_VERSION && raw.gameId === GAME_ID && isPlainObject(raw.payload)) {
    const now = new Date().toISOString();
    const p = raw.payload as Record<string, unknown>;
    const permanent = sanitizeGameSave(p.permanent);
    const settingsRaw = isPlainObject(p.settings) ? p.settings : {};
    const defSettings = getDefaultSettings();
    const normLang = normalizeLanguage(settingsRaw.language);
    const settings: SaveSettingsV2 = {
      mouseSensitivity: clampFloat(settingsRaw.mouseSensitivity, 0.2, 3.0, 1.0),
      graphicsQuality: VALID_QUALITIES.has(String(settingsRaw.graphicsQuality))
        ? (settingsRaw.graphicsQuality as SaveSettingsV2['graphicsQuality'])
        : 'auto',
      viewMode: VALID_VIEW_MODES.has(String(settingsRaw.viewMode))
        ? (settingsRaw.viewMode as '3d' | '2d')
        : '3d',
      language: normLang || defSettings.language,
      languageManual: typeof settingsRaw.languageManual === 'boolean' ? settingsRaw.languageManual : false,
      touchControlsManual: typeof settingsRaw.touchControlsManual === 'boolean' ? settingsRaw.touchControlsManual : false,
      touchControlsMode:
        settingsRaw.touchControlsManual === true && VALID_TOUCH_MODES.has(String(settingsRaw.touchControlsMode))
          ? (settingsRaw.touchControlsMode as TouchControlsMode)
          : 'on',
      touchScale: clampFloat(settingsRaw.touchScale, 0.75, 1.35, 1.0),
      touchOpacity: clampFloat(settingsRaw.touchOpacity, 0.35, 1.0, 0.85),
      touchCameraSensitivity: clampFloat(settingsRaw.touchCameraSensitivity, 0.4, 2.5, 1.1)
    };
    const slots = sanitizeSlots(p.slots);
    const session = sanitizeCheckpoint(p.session);
    const currentMode =
      isPlainObject(raw.meta) && ['menu', '3d', '2d'].includes(String(raw.meta.currentMode))
        ? (raw.meta.currentMode as 'menu' | '3d' | '2d')
        : 'menu';
    const hasProgress =
      (isPlainObject(raw.meta) && Boolean(raw.meta.hasProgress)) || computeHasProgress(permanent, session, slots);

    const envelope: SaveEnvelopeV2 = {
      schemaVersion: SAVE_SCHEMA_VERSION,
      gameId: GAME_ID,
      saveId: 'local',
      createdAt:
        typeof raw.createdAt === 'string' && Number.isFinite(Date.parse(raw.createdAt))
          ? raw.createdAt
          : now,
      updatedAt:
        typeof raw.updatedAt === 'string' && Number.isFinite(Date.parse(raw.updatedAt))
          ? raw.updatedAt
          : now,
      lastSaveReason: typeof raw.lastSaveReason === 'string' && raw.lastSaveReason ? raw.lastSaveReason : 'migrate',
      gameVersion: CURRENT_GAME_VERSION,
      payload: {
        permanent,
        settings,
        slots,
        session
      },
      meta: {
        hasProgress,
        currentMode,
        activeArenaName: getLocationInfo(permanent.selectedLocation, settings.language).name,
        playerLevel: permanent.playerLevel || 1
      }
    };
    return isSaveValid(envelope) ? envelope : null;
  }

  // Legacy v6 GameSave shape (raw.coins / raw.nickname / raw.unlocked / raw.totalWins)
  const looksLikeLegacyV6 =
    'coins' in raw || 'nickname' in raw || 'totalWins' in raw || 'unlocked' in raw || 'wandStars' in raw;
  if (!looksLikeLegacyV6) return null;

  const now = new Date().toISOString();
  const permanent = sanitizeGameSave(raw);
  const settings = getDefaultSettings();
  const envelope: SaveEnvelopeV2 = {
    schemaVersion: SAVE_SCHEMA_VERSION,
    gameId: GAME_ID,
    saveId: 'local',
    createdAt: now,
    updatedAt: now,
    lastSaveReason: 'migrate_v6',
    gameVersion: CURRENT_GAME_VERSION,
    payload: {
      permanent,
      settings,
      slots: [],
      session: null
    },
    meta: {
      hasProgress: true,
      currentMode: 'menu',
      activeArenaName: getLocationInfo(permanent.selectedLocation, settings.language).name,
      playerLevel: permanent.playerLevel || 1
    }
  };
  return isSaveValid(envelope) ? envelope : null;
}

export class SaveManager {
  private adapter: SaveAdapter;
  private cachedEnvelope: SaveEnvelopeV2 | null = null;
  private onSaveCallbacks = new Set<(info: { status: 'saving' | 'saved' | 'error'; reason: string; updatedAt?: string; error?: string }) => void>();

  constructor(adapter: SaveAdapter = new LocalStorageSaveAdapter()) {
    this.adapter = adapter;
  }

  public setAdapter(adapter: SaveAdapter): void {
    this.adapter = adapter;
    this.cachedEnvelope = null;
  }

  public onSaveEvent(
    cb: (info: { status: 'saving' | 'saved' | 'error'; reason: string; updatedAt?: string; error?: string }) => void
  ): () => void {
    this.onSaveCallbacks.add(cb);
    return () => this.onSaveCallbacks.delete(cb);
  }

  private emitSaveEvent(info: { status: 'saving' | 'saved' | 'error'; reason: string; updatedAt?: string; error?: string }): void {
    for (const cb of this.onSaveCallbacks) {
      try {
        cb(info);
      } catch {
        // ignore listener failure
      }
    }
  }

  private backupCorrupted(raw: string): void {
    try {
      this.adapter.setItem(
        SAVE_CORRUPT_BACKUP_KEY,
        JSON.stringify({
          backedUpAt: new Date().toISOString(),
          raw: raw.slice(0, 120_000)
        })
      );
    } catch {
      // ignore backup quota errors
    }
  }

  public isSaveValid(data: unknown): data is SaveEnvelopeV2 {
    return isSaveValid(data);
  }

  public migrateSave(data: unknown): SaveEnvelopeV2 | null {
    return migrateSave(data);
  }

  public hasSavedGame(): boolean {
    const raw = this.adapter.getItem(SAVE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (isSaveValid(parsed)) {
          return Boolean(parsed.meta.hasProgress || parsed.payload.session?.active);
        }
        const migrated = migrateSave(parsed);
        if (migrated && isSaveValid(migrated)) {
          return Boolean(migrated.meta.hasProgress || migrated.payload.session?.active);
        }
      } catch {
        // corrupted primary handled during loadGame
      }
    }
    return false;
  }

  public loadGame(): SaveEnvelopeV2 {
    // Recover from incomplete atomic temp if primary missing
    let raw = this.adapter.getItem(SAVE_KEY);
    if (!raw) {
      const tmpRaw = this.adapter.getItem(SAVE_TMP_KEY);
      if (tmpRaw) {
        try {
          const tmpParsed = JSON.parse(tmpRaw);
          if (isSaveValid(tmpParsed)) {
            this.adapter.writeAtomic(SAVE_KEY, SAVE_TMP_KEY, tmpRaw);
            raw = tmpRaw;
          }
        } catch {
          this.adapter.removeItem(SAVE_TMP_KEY);
        }
      }
    }

    const resolveLanguageOnLoad = (env: SaveEnvelopeV2): SaveEnvelopeV2 => {
      const portalQuery = getPortalQueryLanguage();
      let resolvedLang: GameLanguage = env.payload.settings.language;
      if (portalQuery) {
        resolvedLang = portalQuery;
      } else if (!env.payload.settings.languageManual) {
        resolvedLang = detectNavigatorLanguage();
      }
      setCurrentLanguage(resolvedLang);
      if (env.payload.settings.language !== resolvedLang) {
        const nextEnv: SaveEnvelopeV2 = {
          ...env,
          payload: {
            ...env.payload,
            settings: {
              ...env.payload.settings,
              language: resolvedLang
            }
          }
        };
        return nextEnv;
      }
      return env;
    };

    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (isSaveValid(parsed)) {
          const synced = resolveLanguageOnLoad(parsed);
          this.cachedEnvelope = synced;
          return synced;
        }
        const migrated = migrateSave(parsed);
        if (migrated && isSaveValid(migrated)) {
          const synced = resolveLanguageOnLoad(migrated);
          this.adapter.writeAtomic(SAVE_KEY, SAVE_TMP_KEY, JSON.stringify(synced));
          this.cachedEnvelope = synced;
          return synced;
        }
        // Invalid schema/NaN/corrupted envelope -> preserve raw backup cleanly
        this.backupCorrupted(raw);
      } catch {
        this.backupCorrupted(raw);
      }
    }

    // 3D version always starts cleanly without reading or modifying 2D version keys
    const fresh = resolveLanguageOnLoad(createEmptyEnvelope('fresh'));
    this.cachedEnvelope = fresh;
    return fresh;
  }

  public getCurrentEnvelope(): SaveEnvelopeV2 {
    if (this.cachedEnvelope && isSaveValid(this.cachedEnvelope)) {
      return this.cachedEnvelope;
    }
    return this.loadGame();
  }

  public saveGame(
    reason = 'manual',
    updates?: {
      permanent?: GameSave;
      settings?: Partial<SaveSettingsV2>;
      slots?: SaveSlot[];
      session?: BattleSessionCheckpoint | null;
      currentMode?: 'menu' | '3d' | '2d';
      forceProgress?: boolean;
    }
  ): SaveEnvelopeV2 | null {
    this.emitSaveEvent({ status: 'saving', reason });
    try {
      const current = this.getCurrentEnvelope();
      const now = new Date().toISOString();

      const permanent = sanitizeGameSave(updates?.permanent ?? current.payload.permanent);
      const nextLang = normalizeLanguage(
        updates?.settings?.language ?? current.payload.settings.language
      ) || getCurrentLanguage();
      const mergedSettings: SaveSettingsV2 = {
        mouseSensitivity: clampFloat(
          updates?.settings?.mouseSensitivity ?? current.payload.settings.mouseSensitivity,
          0.2,
          3.0,
          1.0
        ),
        graphicsQuality: VALID_QUALITIES.has(
          String(updates?.settings?.graphicsQuality ?? current.payload.settings.graphicsQuality)
        )
          ? ((updates?.settings?.graphicsQuality ?? current.payload.settings.graphicsQuality) as SaveSettingsV2['graphicsQuality'])
          : 'auto',
        viewMode: VALID_VIEW_MODES.has(String(updates?.settings?.viewMode ?? current.payload.settings.viewMode))
          ? ((updates?.settings?.viewMode ?? current.payload.settings.viewMode) as '3d' | '2d')
          : '3d',
        language: nextLang,
        languageManual:
          typeof updates?.settings?.languageManual === 'boolean'
            ? updates.settings.languageManual
            : current.payload.settings.languageManual,
        touchControlsManual:
          typeof updates?.settings?.touchControlsManual === 'boolean'
            ? updates.settings.touchControlsManual
            : Boolean(current.payload.settings.touchControlsManual),
        touchControlsMode: VALID_TOUCH_MODES.has(
          String(updates?.settings?.touchControlsMode ?? current.payload.settings.touchControlsMode)
        )
          ? ((updates?.settings?.touchControlsMode ?? current.payload.settings.touchControlsMode) as TouchControlsMode)
          : 'on',
        touchScale: clampFloat(
          updates?.settings?.touchScale ?? current.payload.settings.touchScale,
          0.75,
          1.35,
          1.0
        ),
        touchOpacity: clampFloat(
          updates?.settings?.touchOpacity ?? current.payload.settings.touchOpacity,
          0.35,
          1.0,
          0.85
        ),
        touchCameraSensitivity: clampFloat(
          updates?.settings?.touchCameraSensitivity ?? current.payload.settings.touchCameraSensitivity,
          0.4,
          2.5,
          1.1
        )
      };
      const slots = updates?.slots !== undefined ? sanitizeSlots(updates.slots) : current.payload.slots;
      const session =
        updates?.session !== undefined
          ? updates.session === null
            ? null
            : sanitizeCheckpoint(updates.session)
          : current.payload.session;

      const currentMode = updates?.currentMode ?? current.meta.currentMode ?? 'menu';
      const hasProgress =
        Boolean(updates?.forceProgress) ||
        current.meta.hasProgress ||
        computeHasProgress(permanent, session, slots);

      const snapshot: SaveEnvelopeV2 = {
        schemaVersion: SAVE_SCHEMA_VERSION,
        gameId: GAME_ID,
        saveId: 'local',
        createdAt: current.createdAt || now,
        updatedAt: now,
        lastSaveReason: reason.slice(0, 64),
        gameVersion: CURRENT_GAME_VERSION,
        payload: {
          permanent,
          settings: mergedSettings,
          slots,
          session
        },
        meta: {
          hasProgress,
          currentMode,
          activeArenaName: getLocationInfo(permanent.selectedLocation, mergedSettings.language).name,
          playerLevel: permanent.playerLevel || 1
        }
      };

      if (!isSaveValid(snapshot)) {
        throw new Error('Save validation failed before write');
      }

      const serialized = JSON.stringify(snapshot);
      this.adapter.writeAtomic(SAVE_KEY, SAVE_TMP_KEY, serialized);
      this.cachedEnvelope = snapshot;
      setCurrentLanguage(snapshot.payload.settings.language);
      this.emitSaveEvent({ status: 'saved', reason, updatedAt: snapshot.updatedAt });
      return snapshot;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.emitSaveEvent({ status: 'error', reason, error: message });
      return null;
    }
  }

  /**
   * Starts a new game session WITHOUT wiping permanent progress
   * (coins, levels, unlocked spells/wands/skins/pets/tomes/achievements/records remain intact).
   */
  public startNewGame(permanentOverride?: GameSave): SaveEnvelopeV2 {
    const current = this.getCurrentEnvelope();
    const permanent = sanitizeGameSave(permanentOverride ?? current.payload.permanent);
    const saved = this.saveGame('new_game', {
      permanent,
      session: null,
      currentMode: current.payload.settings.viewMode,
      forceProgress: true
    });
    return saved || current;
  }

  /**
   * Hard Career Reset (explicit dangerous operation after double confirmation).
   * Removes only 3D game primary and temporary saves cleanly; never touches 2D game keys.
   * Preserves currently active language preference in the fresh envelope so UI stays consistent.
   */
  public deleteSavedGame(): SaveEnvelopeV2 {
    const activeLang = getCurrentLanguage();
    const wasManual = this.cachedEnvelope?.payload.settings.languageManual ?? false;
    this.adapter.removeItem(SAVE_KEY);
    this.adapter.removeItem(SAVE_TMP_KEY);
    const fresh = createEmptyEnvelope('career_reset', activeLang);
    fresh.payload.settings.languageManual = wasManual;
    this.cachedEnvelope = fresh;
    this.emitSaveEvent({ status: 'saved', reason: 'career_reset', updatedAt: fresh.updatedAt });
    return fresh;
  }

  public getSaveInfo(): SaveInfo {
    const rawPrimary = this.adapter.getItem(SAVE_KEY);
    const hasBackup = Boolean(this.adapter.getItem(SAVE_CORRUPT_BACKUP_KEY));
    const hasValidOrLegacy = this.hasSavedGame();
    const env = this.getCurrentEnvelope();
    const lang = getCurrentLanguage();
    const perm = env.payload.permanent;
    const sess = env.payload.session;
    const evoLevel = computeEvoLevel(perm.totalWins);
    const arenaName = getLocationInfo(perm.selectedLocation, lang).name;

    let checkpointLabel: string | null = null;
    if (sess?.active) {
      const sessArena = getLocationInfo(sess.selectedLocation, lang).name || arenaName;
      if (sess.encounterStage === 'guards' && sess.totalGuardsCount > 0) {
        const wave = Math.min(sess.totalGuardsCount, sess.defeatedGuardsCount + 1);
        checkpointLabel = t(
          'savesCheckpointWave',
          { arena: sessArena, wave, total: sess.totalGuardsCount },
          lang
        );
      } else {
        checkpointLabel = t('savesCheckpointBoss', { arena: sessArena }, lang);
      }
    } else if (hasValidOrLegacy && env.meta.hasProgress) {
      checkpointLabel = t('savesCheckpointLevel', { arena: arenaName, level: perm.playerLevel || 1 }, lang);
    }

    return {
      exists: Boolean(rawPrimary) || hasValidOrLegacy,
      hasProgress: Boolean(env.meta.hasProgress),
      hasActiveSession: Boolean(sess?.active),
      corruptedBackupPresent: hasBackup,
      schemaVersion: env.schemaVersion,
      gameId: env.gameId,
      createdAt: env.meta.hasProgress ? env.createdAt : null,
      updatedAt: env.meta.hasProgress ? env.updatedAt : null,
      lastSaveReason: env.meta.hasProgress ? env.lastSaveReason : null,
      gameVersion: env.gameVersion,
      nickname: perm.nickname,
      playerLevel: perm.playerLevel || 1,
      totalWins: perm.totalWins,
      coins: perm.coins,
      selectedLocation: perm.selectedLocation,
      activeArenaName: arenaName,
      evoName: getEvoName(evoLevel, lang),
      currentMode: env.meta.currentMode,
      checkpointLabel
    };
  }

  public exportSave(): string {
    const env = this.getCurrentEnvelope();
    return JSON.stringify(env, null, 2);
  }

  public importSave(rawInput: string): { ok: boolean; envelope?: SaveEnvelopeV2; error?: string } {
    const trimmed = String(rawInput || '').trim();
    if (!trimmed) {
      return { ok: false, error: t('savesImportEmptyErr') };
    }
    try {
      let jsonStr = trimmed;
      if (!trimmed.startsWith('{')) {
        jsonStr = decodeURIComponent(atob(trimmed));
      }
      const parsed = JSON.parse(jsonStr);
      const migrated = migrateSave(parsed);
      if (!migrated || !isSaveValid(migrated)) {
        return { ok: false, error: t('savesImportInvalidErr') };
      }
      const saved = this.saveGame('import', {
        permanent: migrated.payload.permanent,
        settings: migrated.payload.settings,
        slots: migrated.payload.slots,
        session: migrated.payload.session,
        currentMode: migrated.meta.currentMode,
        forceProgress: true
      });
      if (!saved) {
        return { ok: false, error: t('savesImportWriteErr') };
      }
      return { ok: true, envelope: saved };
    } catch {
      return { ok: false, error: t('savesImportFormatErr') };
    }
  }

  public getNamedSlots(): SaveSlot[] {
    return [...this.getCurrentEnvelope().payload.slots];
  }

  public saveToNewNamedSlot(save: GameSave): SaveSlot {
    const current = this.getCurrentEnvelope();
    const lang = getCurrentLanguage();
    const cleanSave = sanitizeGameSave(save);
    const now = new Date();
    const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    const safeNick = (cleanSave.nickname || getDefaultNickname(lang)).replace(/[^\p{L}\p{N}_-]/gu, '_') || 'wizard';
    const saveName = `${safeNick}_${dateStr}_${timeStr.replace(/:/g, '-')}`;

    const slotEnvelope: SaveEnvelopeV2 = {
      ...current,
      updatedAt: now.toISOString(),
      lastSaveReason: 'manual_slot',
      payload: {
        ...current.payload,
        permanent: cleanSave,
        slots: []
      },
      meta: {
        ...current.meta,
        hasProgress: true,
        activeArenaName: getLocationInfo(cleanSave.selectedLocation, lang).name,
        playerLevel: cleanSave.playerLevel || 1
      }
    };

    const evoLevel = computeEvoLevel(cleanSave.totalWins);
    const newSlot: SaveSlot = {
      id: `slot_${Date.now()}`,
      saveName,
      nickname: cleanSave.nickname,
      dateStr,
      timeStr,
      totalWins: cleanSave.totalWins,
      coins: cleanSave.coins,
      evoName: getEvoName(evoLevel, lang),
      data: JSON.stringify(slotEnvelope)
    };

    const updatedSlots = [newSlot, ...current.payload.slots.slice(0, MAX_SLOT_COUNT - 1)];
    this.saveGame('manual_slot', {
      permanent: cleanSave,
      slots: updatedSlots,
      forceProgress: true
    });
    return newSlot;
  }

  public loadFromSlot(slot: SaveSlot): SaveEnvelopeV2 | null {
    const imported = this.importSave(slot.data);
    if (!imported.ok || !imported.envelope) return null;
    // Preserve existing manual slot list while loading the selected slot's permanent/session state
    const existingSlots = this.getNamedSlots();
    return this.saveGame('load_slot', {
      permanent: imported.envelope.payload.permanent,
      session: imported.envelope.payload.session,
      slots: existingSlots,
      forceProgress: true
    });
  }

  public deleteSaveSlot(slotId: string): SaveSlot[] {
    const filtered = this.getNamedSlots().filter((s) => s.id !== slotId);
    this.saveGame('delete_slot', { slots: filtered });
    return filtered;
  }
}

export const saveManager = new SaveManager();

// Named API helpers matching required SaveManager surface
export const saveGame = (
  reason?: string,
  updates?: Parameters<SaveManager['saveGame']>[1]
) => saveManager.saveGame(reason, updates);
export const loadGame = () => saveManager.loadGame();
export const hasSavedGame = () => saveManager.hasSavedGame();
export const deleteSavedGame = () => saveManager.deleteSavedGame();
export const startNewGame = (permanentOverride?: GameSave) => saveManager.startNewGame(permanentOverride);
export const getSaveInfo = () => saveManager.getSaveInfo();
export const exportSave = () => saveManager.exportSave();
export const importSave = (raw: string) => saveManager.importSave(raw);

const QUEST_DEFS = [
  { id: 'win2', text: 'Победи 2 раза на любой арене', target: 2, reward: 80 },
  { id: 'dmg300', text: 'Нанеси 300 ед. магического урона', target: 300, reward: 100 },
  { id: 'cast25', text: 'Сотвори 25 заклинаний в бою', target: 25, reward: 70 },
  { id: 'loot5', text: 'Собери 5 рунических сундуков', target: 5, reward: 90 },
  { id: 'pet10', text: 'Атакуй питомцем 10 раз', target: 10, reward: 75 },
  { id: 'crit5', text: 'Нанеси 5 критических ударов', target: 5, reward: 110 }
];

export function resetQuestsIfNeeded(save: GameSave): boolean {
  const today = new Date().toDateString();
  if (save.dailyQuests.date !== today) {
    save.dailyQuests.date = today;
    const shuffled = [...QUEST_DEFS].sort(() => Math.random() - 0.5).slice(0, 3);
    save.dailyQuests.quests = shuffled.map(
      (q) =>
        ({
          ...q,
          text: getQuestText(q.id, q.text),
          prog: 0
        }) as Quest
    );
    save.dailyQuests.claimed = [false, false, false];
    return true;
  }
  return false;
}
