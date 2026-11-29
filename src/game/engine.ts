import {
  CANVAS_W,
  CANVAS_H,
  GROUND_Y,
  SPELLS,
  WANDS,
  ARMOR,
  PETS,
  SKINS,
  EVO_NAMES,
  EVO_COLORS,
  BOSS_NAMES,
  WEATHERS,
  ACHIEVEMENTS,
  ANCIENT_TOMES,
  ENEMY_TYPES,
  BOSS_DESIGN,
  DIFFICULTIES,
  DifficultyConfig,
  getDifficultyConfig,
  XP_TABLE,
  MAX_LEVEL,
  LEVEL_BONUS,
  ELEMENTAL_SCROLLS,
  ElementalScrollId
} from './constants';
import {
  GameSave,
  WizardEntity,
  Projectile,
  Particle,
  FloatingText,
  SummonPet,
  EnemyMinion,
  SkeletonVariant,
  LootChest,
  WizardColors,
  ArenaTrapState,
  ExplosiveBarrelState,
  PendingPortalSpawn,
  ArenaImpactEvent,
  WeaponStance,
  MeleeAttackKind,
  FallenCorpseState,
  ArenaChestState,
  LootInteractTarget,
  BattleSessionCheckpoint,
  GroundDropItem,
  HeroSkillsLP,
  NpcMageKey
} from './types';
import { LOCATIONS, TIME_OF_DAY_MODIFIERS, SEASONS } from './locations';
import { CritterManager } from './critters';
import { Sound } from './sound';
import { persistSave } from './storage';
import { BAG_CATEGORIES } from './bagData';
import { calculatePerkModifiers, getDefaultSkyrimSchools } from './skyrimPerksData';
import { getCurrentLanguage, t } from './i18n';
import {
  getBagItemInfo,
  getBossDesignName,
  getBossName,
  getEnemyTypeName,
  getEvoName,
  getLocationInfo,
  getScrollInfo,
  getSkeletonLabel as getCatalogSkeletonLabel,
  getSkyrimSchoolInfo,
  getSpellName,
  localizeBossName
} from './i18nCatalogs';
import {
  ARENA_ALTAR_LECTERN,
  CASTLE_STAGE_META,
  UndeadSpawnDef,
  checkProjectileSegmentCoverHit,
  findBestCoverPoint,
  findNearestAmmoRack,
  getActiveBound,
  getArenaFloorHeight,
  getMainTombPos,
  getPlayerSpawnPos,
  getPlayerSpawnZ,
  getStageChests,
  getStageDartTraps,
  getStageExplosiveBarrels,
  getStageFloorHeight,
  getStageFloorTraps,
  getStageManaCrystals,
  getStageNorthGatePos,
  getStageNorthGateZ,
  getStagePendulumTraps,
  getStageSecretSwitches,
  getStageUndeadSpawns,
  getTrapAvoidanceVector,
  hasLineOfSight,
  hasStageAltar,
  isPointInFreeWorldRiver,
  resolveCoverCollision
} from './arenaLayout';
import {
  DEFAULT_HERO_SKILLS,
  DialogOption,
  MAGE_NPCS,
  RPG_GEAR_CATALOG,
  STORY_QUEST_DEFS,
  createDefaultStoryQuests,
  getCardGearBonus,
  getShieldGearBonus,
  getSwordGearBonus,
  getZoneAt
} from './rpgWorldData';

export class GameEngine {
  public cvs: HTMLCanvasElement;
  public ctx: CanvasRenderingContext2D;
  public save: GameSave;

  public running = false;
  public paused = false;
  public winner: 'player' | 'ai' | 'draw' | null = null;

  public p1: WizardEntity | null = null;
  public p2: WizardEntity | null = null;

  public projectiles: Projectile[] = [];
  public particles: Particle[] = [];
  public summons: SummonPet[] = [];
  public enemyMinions: EnemyMinion[] = [];
  public loot: LootChest[] = [];
  public floatingTexts: FloatingText[] = [];
  public critters = new CritterManager();

  public shakeAmt = 0;
  public hitstop = 0;
  public combo = 0;
  public comboT = 0;

  public ult = 0;
  public ultMax = 100;
  public cataclysmT = 0;
  public cataclysmType = '';
  public is3DMode = true;
  private nextProjId = 1;
  private nextLootId = 1;
  private nextMinionId = 1;
  public encounterStage: 'guards' | 'boss_duel' = 'guards';
  public guardQueue: SkeletonVariant[] = [];
  public totalGuardsCount = 0;
  public defeatedGuardsCount = 0;
  public nextWaveTimer = 0;
  public activeGuardName = '';
  private pendingBossSummonCount = 0;
  private bossSummonDelayTimer = 0;
  public arenaTraps: ArenaTrapState[] = [];
  public explosiveBarrels: ExplosiveBarrelState[] = [];
  public pendingPortalSpawn: PendingPortalSpawn | null = null;
  public impactEvents: ArenaImpactEvent[] = [];
  public altarGrimoireClaimedThisBattle = false;
  public nearAltarGrimoire = false;
  public weaponStance: WeaponStance = 'staff';
  public fallenCorpses: FallenCorpseState[] = [];
  public arenaChests: ArenaChestState[] = [];
  public nearbyLootTarget: LootInteractTarget | null = null;
  public groundDrops: GroundDropItem[] = [];
  private nextDropId = 1;
  private nextCorpseId = 1;
  private prevPlayerX3d = -20;
  private prevPlayerZ3d = 0;
  private playerVx3d = 0;
  private playerVz3d = 0;
  public activeZoneId = 'circle_hall';
  private waterHealTick = 0;
  public enlightenmentT = 0;
  public enlightenmentLevel = 1;
  public castleStage = 1;
  public cryptKeyDroppedThisRoom = false;
  public mainTombOpenedThisRoom = false;
  public gateOpenTriggered = false;
  public hallBossDefeated = false;
  public openedSecretIds = new Set<string>();
  public usedCrystalIds = new Set<string>();
  public exploredCells = new Set<string>();
  private pendulumHitCooldown = 0;
  private dartTrapTimers: Record<string, number> = {};

  public weather = 'clear';
  public weatherT = 0;
  public chestTimer = 320;
  public dropCooldown = 1600;

  public hasDoubleWand = false;
  public doubleWandT = 0;
  public mana = 100;
  public manaMax = 100;
  public time = 0;
  public isBossFight = false;

  public playerTorchLit = true;
  public keys = {
    left: false,
    right: false,
    turnLeft: false,
    turnRight: false,
    forward: false,
    backward: false,
    duck: false,
    block: false,
    jump: false,
    shift: false,
    analogMoveX: 0,
    analogMoveY: 0,
    analogSprint: false
  };

  private bgCache: HTMLCanvasElement | null = null;
  private bgCacheKey = '';
  public onStateChange?: () => void;
  public onKillFeed?: (text: string, color: string) => void;
  public onAchievement?: (ach: typeof ACHIEVEMENTS[0]) => void;
  public onGameOver?: (winner: 'player' | 'ai' | 'draw', reward: number, evoMsg: string, streakMsg: string) => void;
  public onHurtFlash?: (info?: { angleDeg?: number; source?: string; dmg?: number }) => void;
  public onLevelUpFlash?: () => void;
  public onEnlightenment?: (lvl: number) => void;
  public onOpenNpcDialog?: (npcKey: NpcMageKey) => void;
  public onGrimoireClaimed?: (firstTime: boolean) => void;
  public onGateTriggered?: (stage: number) => void;
  public onStageChange?: (stage: number) => void;
  public onStageThought?: (payload: { stage: number; text: string; accent: string }) => void;
  public onResetDash?: () => void;
  public onCameraRecoil?: (kind: 'cast' | 'melee' | 'bash' | 'block' | 'parry' | 'hurt', intensity?: number, dirRight?: number) => void;
  public onMeleeBreakProps?: (px: number, pz: number, fwdX: number, fwdZ: number, reach: number, dmgMult: number) => boolean;
  public onSignificantSave?: (reason: string) => void;

  private floorY(x: number, z: number): number {
    return getStageFloorHeight(x, z, this.castleStage);
  }

  private boundLimit(): number {
    return getActiveBound(this.castleStage);
  }

  private resolveCol(x: number, z: number, radius = 1.15, bound = this.boundLimit(), currentWorldY?: number) {
    return resolveCoverCollision(x, z, radius, bound, this.castleStage, false, this.openedSecretIds, currentWorldY);
  }

  private hasLos(ax: number, az: number, bx: number, bz: number): boolean {
    return hasLineOfSight(ax, az, bx, bz, this.castleStage, this.openedSecretIds);
  }

  private checkProjCover(ax: number, ay: number, az: number, bx: number, by: number, bz: number, radius = 0.55) {
    return checkProjectileSegmentCoverHit(ax, ay, az, bx, by, bz, radius, this.castleStage, this.openedSecretIds);
  }

  public revealExploredAround(px: number, pz: number) {
    if (this.castleStage >= 5) return;
    const gx = Math.round(px / 6);
    const gz = Math.round(pz / 6);
    for (let dx = -4; dx <= 4; dx++) {
      for (let dz = -4; dz <= 4; dz++) {
        if (dx * dx + dz * dz <= 18) {
          this.exploredCells.add(`${gx + dx},${gz + dz}`);
        }
      }
    }
  }

  private notifySave(reason: string) {
    if (this.onSignificantSave) {
      this.onSignificantSave(reason);
    } else {
      persistSave(this.save, reason);
    }
  }

  constructor(cvs: HTMLCanvasElement, save: GameSave) {
    this.cvs = cvs;
    const ctx = cvs.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Cannot get 2d context');
    this.ctx = ctx;
    this.save = save;
    this.fitCanvas();
  }

  public togglePlayerTorch(): boolean {
    this.playerTorchLit = !this.playerTorchLit;
    this.onStateChange?.();
    return this.playerTorchLit;
  }

  public toggleWeaponStance(): WeaponStance {
    this.weaponStance = this.weaponStance === 'staff' ? 'sword' : 'staff';
    if (this.p1) {
      this.p1.weaponStance = this.weaponStance;
      this.p1.meleeComboStep = 0;
      this.p1.meleeComboResetT = 0;
      if (this.running) {
        this.spawnFloatingText(
          this.p1.x + 40,
          GROUND_Y - this.p1.y - 125,
          this.weaponStance === 'sword' ? t('engStanceSwordFeed') : t('engStanceStaffFeed'),
          this.weaponStance === 'sword' ? '#fde047' : '#38bdf8',
          22
        );
      }
    }
    Sound.weaponDraw(this.weaponStance === 'sword');
    this.onStateChange?.();
    return this.weaponStance;
  }

  public fitCanvas() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.cvs.width = CANVAS_W * dpr;
    this.cvs.height = CANVAS_H * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = true;
  }

  public buildBgCache() {
    const key = `${this.save.selectedLocation || 0}_${this.save.timeOfDay || 'day'}`;
    if (this.bgCache && this.bgCacheKey === key) return;
    this.bgCacheKey = key;
    const loc = LOCATIONS[this.save.selectedLocation || 0] || LOCATIONS[0];
    const timeMod = TIME_OF_DAY_MODIFIERS[this.save.timeOfDay || 'day'];
    const bc = document.createElement('canvas');
    bc.width = CANVAS_W;
    bc.height = CANVAS_H;
    const c = bc.getContext('2d');
    if (!c) return;

    // Sky gradient according to location
    const sky = c.createLinearGradient(0, 0, 0, CANVAS_H * 0.75);
    sky.addColorStop(0, loc.skyColors[0]);
    sky.addColorStop(0.35, loc.skyColors[1]);
    sky.addColorStop(0.7, loc.skyColors[2]);
    sky.addColorStop(1, loc.skyColors[3]);
    c.fillStyle = sky;
    c.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Time of day tint overlay
    c.fillStyle = timeMod.skyTint;
    c.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Celestial Body (Sun or Moon)
    const mx = CANVAS_W * 0.82;
    const my = 90;
    const isNight = timeMod.isNight;
    const bodyG = c.createRadialGradient(mx, my, 0, mx, my, isNight ? 140 : 180);
    bodyG.addColorStop(0, isNight ? 'rgba(254,243,199,0.5)' : 'rgba(254,240,138,0.6)');
    bodyG.addColorStop(0.4, isNight ? 'rgba(251,191,36,0.15)' : 'rgba(251,146,60,0.2)');
    bodyG.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = bodyG;
    c.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Sun / Moon disk
    const diskGrad = c.createRadialGradient(mx - 15, my - 15, 4, mx, my, 46);
    if (isNight) {
      diskGrad.addColorStop(0, '#fffef5');
      diskGrad.addColorStop(0.5, '#fef3c7');
      diskGrad.addColorStop(0.85, '#fbbf24');
      diskGrad.addColorStop(1, '#b45309');
    } else {
      diskGrad.addColorStop(0, '#ffffff');
      diskGrad.addColorStop(0.4, timeMod.sunColor);
      diskGrad.addColorStop(1, '#f97316');
    }
    c.fillStyle = diskGrad;
    c.beginPath();
    c.arc(mx, my, 44, 0, 6.28);
    c.fill();

    // Stars / Atmosphere particles
    if (isNight || loc.ambientParticles === 'stars') {
      for (let i = 0; i < 90; i++) {
        const sx = (i * 137.5) % CANVAS_W;
        const sy = (i * 73.1) % (CANVAS_H * 0.55);
        c.globalAlpha = 0.3 + (i % 4) * 0.18;
        c.fillStyle = i % 7 === 0 ? '#fde68a' : '#e0e7ff';
        c.beginPath();
        c.arc(sx, sy, i % 5 === 0 ? 1.8 : 0.9, 0, 6.28);
        c.fill();
      }
      c.globalAlpha = 1;
    }

    // Mountain Layer 1 (Distant)
    c.globalAlpha = 0.65;
    c.fillStyle = loc.mountainColor1;
    c.beginPath();
    c.moveTo(0, CANVAS_H * 0.42);
    for (let x = 0; x <= CANVAS_W; x += 60) {
      c.lineTo(x, CANVAS_H * 0.42 - 50 - Math.sin(x * 0.006) * 90 - Math.cos(x * 0.013) * 40);
    }
    c.lineTo(CANVAS_W, CANVAS_H);
    c.lineTo(0, CANVAS_H);
    c.closePath();
    c.fill();

    // Mountain Layer 2 (Mid-ground)
    c.globalAlpha = 0.82;
    c.fillStyle = loc.mountainColor2;
    c.beginPath();
    c.moveTo(0, CANVAS_H * 0.48);
    for (let x = 0; x <= CANVAS_W; x += 60) {
      c.lineTo(x, CANVAS_H * 0.48 - 50 - Math.sin(x * 0.006 + 1.2) * 90 - Math.cos(x * 0.013 + 2.4) * 40);
    }
    c.lineTo(CANVAS_W, CANVAS_H);
    c.lineTo(0, CANVAS_H);
    c.closePath();
    c.fill();
    c.globalAlpha = 1;

    // Fortress / Ruins silhouettes
    const baseY = CANVAS_H - 170;
    for (let i = 0; i < 14; i++) {
      const x = i * 82 + 20;
      const h = 70 + (i % 4) * 22;
      c.fillStyle = loc.mountainColor2;
      c.beginPath();
      c.moveTo(x, baseY);
      c.lineTo(x - h * 0.35, baseY);
      c.quadraticCurveTo(x - h * 0.4, baseY - h * 0.5, x, baseY - h);
      c.quadraticCurveTo(x + h * 0.4, baseY - h * 0.5, x + h * 0.35, baseY);
      c.closePath();
      c.fill();
    }

    this.bgCache = bc;
  }

  public getPlayerColors(): WizardColors {
    const sk = SKINS[this.save.activeSkin] || SKINS.default;
    return { ...sk, skin1: '#ffe4c4', skin2: '#e8b48a', beard: '#e5e7eb' };
  }

  public playerEvo(): number {
    const w = this.save.totalWins;
    if (w >= 35) return 5;
    if (w >= 20) return 4;
    if (w >= 10) return 3;
    if (w >= 5) return 2;
    return 1;
  }

  public enemyEvoLvl(): number {
    const w = this.save.totalWins;
    if (w >= 20) return 3;
    if (w >= 10) return 2;
    return 1;
  }

  public evoMult(l: number): number {
    return [1.0, 1.04, 1.08][l - 1] || 1.0;
  }

  public armorHP(): number {
    return ARMOR.cloak.b[this.save.armor.cloak] || 0;
  }

  public armorSpeed(): number {
    return 1 + (ARMOR.boots.b[this.save.armor.boots] || 0) / 100;
  }

  public armorDR(): number {
    return (ARMOR.ring.b[this.save.armor.ring] || 0) / 100;
  }

  public armorDmg(): number {
    return 1 + (ARMOR.amulet.b[this.save.armor.amulet] || 0) / 100;
  }

  public wandStarsLvl(l: number): number {
    return Math.min(3, Math.floor((this.save.wandStars[l] || 0) / 100));
  }

  public wandDamage(l: number): number {
    const base = WANDS[l]?.dmg || 9;
    const bonus = LEVEL_BONUS(this.save.playerLevel || 1);
    return Math.round(base * (1 + this.wandStarsLvl(l) * 0.1) * bonus.dmg);
  }

  public makePlayer(): WizardEntity {
    const tomeHp = this.save.ancientTomes?.vitality_nexus ? 60 : 0;
    const bonus = LEVEL_BONUS(this.save.playerLevel || 1);
    const skills = this.save.skills || DEFAULT_HERO_SKILLS;
    const shieldGear = getShieldGearBonus(this.save);
    const isHumblerStart = this.castleStage === 1 && (this.save.playerLevel || 1) === 1;
    const baseHpPool = isHumblerStart ? 85 : 100;
    const maxHp = baseHpPool + this.armorHP() + tomeHp + bonus.hp;
    const tomeMana = (this.save.ancientTomes?.mana_fountain ? 30 : 0) + (this.save.ancientTomes?.altar_grimoire ? 15 : 0);
    const ancientManaBonus = Math.max(0, (skills.ancientKnowledge || 1) - 1) * 6;
    const baseManaPool = isHumblerStart ? Math.min(80, this.save.permManaMax || 100) : (this.save.permManaMax || 100);
    this.manaMax = baseManaPool + tomeMana + bonus.mana + ancientManaBonus;
    const armorSum =
      (this.save.armor.cloak || 0) +
      (this.save.armor.boots || 0) +
      (this.save.armor.ring || 0) +
      (this.save.armor.amulet || 0);
    const shieldMasteryBonus = Math.max(0, (skills.shieldMastery || 1) - 1) * 15;
    const maxGuardHp = 100 + armorSum * 6 + Math.floor((this.save.playerLevel || 1) * 3) + shieldMasteryBonus + shieldGear.guardBonus;
    const maxStamina = 100 + Math.floor((this.save.playerLevel || 1) * 4) + (ARMOR.boots.b[this.save.armor.boots] || 0);
    return {
      x: 120,
      y: 0,
      z: 0,
      vy: 0,
      vz: 0,
      onGround: true,
      facing: 1,
      hp: maxHp,
      maxHp,
      guardHp: maxGuardHp,
      maxGuardHp,
      stamina: maxStamina,
      maxStamina,
      staminaRegenDelayT: 0,
      exhaustedT: 0,
      meleeT: 0,
      meleeMaxT: 0,
      meleeKind: 'strike',
      weaponStance: this.weaponStance,
      meleeComboStep: 0,
      meleeComboResetT: 0,
      riposteWindowT: 0,
      footstepAccum: -1,
      shieldBrokenT: 0,
      shieldRegenDelayT: 0,
      cd: 0,
      cdMax: 36,
      ducking: false,
      blocking: false,
      attackT: 0,
      hurtT: 0,
      castingT: 0,
      walkT: 0,
      bobPhase: Math.random() * 6.28,
      buffSpeed: 0,
      buffInvul: 0,
      buffFireDmg: 0,
      cheatDeathUsed: false,
      poison: 0,
      poisonTick: 0,
      slow: 0,
      shocked: 0,
      blockTimer: 0,
      shieldHealTick: 0,
      potionHoTT: 0,
      potionHoTTick: 0,
      potionHoTAmt: 0,
      parrySuccess: 0,
      counterWindow: 0,
      isPlayer: true,
      isBoss: false,
      colors: this.getPlayerColors()
    };
  }

  public currentBossName = '';
  public currentEnemyTypeName = '';
  public currentEnemyKey = 'fire';

  public refreshLocalizedLabels() {
    if (this.currentBossName) {
      this.currentBossName = localizeBossName(this.currentBossName);
    }
    this.currentEnemyTypeName = this.currentBossName
      ? this.currentBossName
      : getEnemyTypeName(this.currentEnemyKey);
    if (this.encounterStage === 'guards') {
      if (this.enemyMinions.length > 0) {
        this.activeGuardName = this.getSkeletonLabel(this.enemyMinions[0].type);
      } else if (this.guardQueue.length === 0) {
        this.activeGuardName = this.isBossFight ? t('engBossAwakening') : t('engDarkMageEnters');
      } else if (this.activeGuardName) {
        this.activeGuardName = t('engNextGuardApproaching');
      }
    }
    if (this.nearbyLootTarget) {
      if (this.nearbyLootTarget.kind === 'chest') {
        this.nearbyLootTarget.label = t('engTrophyChestLabel');
      } else if (this.nearbyLootTarget.kind === 'tomb') {
        this.nearbyLootTarget.label =
          (this.save.cryptKeys || 0) > 0 ? t('engOpenMainTombLabel') : t('engMainTombLockedLabel');
      } else if (this.nearbyLootTarget.kind === 'drop') {
        if (this.nearbyLootTarget.itemId === 'crypt_key') {
          this.nearbyLootTarget.label = t('engCryptKeyItemLabel');
        } else if (this.nearbyLootTarget.itemId) {
          const g = RPG_GEAR_CATALOG[this.nearbyLootTarget.itemId];
          const lang = getCurrentLanguage();
          if (g) this.nearbyLootTarget.label = `${g.icon} ${g.name[lang] || g.name.ru}`;
        }
      } else if (this.nearbyLootTarget.kind === 'corpse') {
        const fc = this.fallenCorpses.find(c => c.id === this.nearbyLootTarget?.id);
        if (fc) {
          const skelName = this.getSkeletonLabel(fc.variant);
          this.nearbyLootTarget.label = t('engFallenCorpseLabel', {
            name: getCurrentLanguage() === 'ru' ? skelName.toLowerCase() : skelName
          });
        }
      }
    }
    this.onStateChange?.();
  }

  public makeEnemy(isBoss: boolean): WizardEntity {
    const evo = this.enemyEvoLvl();
    const diff = DIFFICULTIES[this.save.difficulty || 'normal'] || DIFFICULTIES.normal;
    const enemyKeys = Object.keys(ENEMY_TYPES);
    const enemyTypeKey = enemyKeys[Math.floor(Math.random() * enemyKeys.length)] || 'fire';
    const typeData = ENEMY_TYPES[enemyTypeKey] || ENEMY_TYPES.fire;
    this.currentEnemyKey = enemyTypeKey;

    let bossDesign: { name: string; type: string; phases: number[] } | null = null;
    if (isBoss) {
      const bIdx = Math.floor(Math.random() * BOSS_DESIGN.length);
      bossDesign = BOSS_DESIGN[bIdx];
      this.currentBossName = getBossDesignName(bIdx);
    } else {
      this.currentBossName = '';
    }
    this.currentEnemyTypeName = isBoss ? this.currentBossName : getEnemyTypeName(enemyTypeKey);

    const locIndex = this.save.selectedLocation || 0;
    const locHpScaling = 1 + locIndex * 0.08;
    const wandPowerScale = Math.max(1, this.wandDamage(this.save.activeWand) / 10);
    const m = this.evoMult(evo) * (isBoss ? 2.15 : 1) * typeData.hpMult * diff.hpMult;
    const maxHp = Math.round((135 + (evo - 1) * 35) * (0.72 + 0.35 * wandPowerScale) * m * locHpScaling);
    const maxGuardHp = Math.round((isBoss ? 140 : 85) * (0.75 + 0.25 * wandPowerScale) * diff.hpMult);
    return {
      x: 880,
      y: 0,
      z: 0,
      vy: 0,
      vz: 0,
      onGround: true,
      facing: -1,
      hp: maxHp,
      maxHp,
      cd: 0,
      cdMax: isBoss ? 45 : 58,
      ducking: false,
      blocking: false,
      attackT: 0,
      hurtT: 0,
      castingT: 0,
      walkT: 0,
      bobPhase: Math.random() * 6.28,
      buffInvul: 0,
      buffSpeed: 0,
      poison: 0,
      poisonTick: 0,
      slow: 0,
      shocked: 0,
      blockTimer: 0,
      parrySuccess: 0,
      charm: 0,
      aiThink: 0,
      aiManeuver: 0,
      aiDodge: 0,
      aiBlockT: 0,
      aiShotDelay: 0,
      evoLevel: evo,
      evoMult: m,
      phase: 'normal',
      phaseNum: 1,
      dashCd: 150,
      dashVx: 0,
      minionsSpawned: false,
      summonCd: 300,
      x3d: 26,
      z3d: 0,
      yaw: -Math.PI / 2,
      isMoving3d: false,
      guardHp: maxGuardHp,
      maxGuardHp,
      staggerT: 0,
      dodgeT: 0,
      dodgeVx: 0,
      dodgeVz: 0,
      lastDodgeDir: 1,
      counterCd: 0,
      aiTacticState: 'engage',
      coverTarget: null,
      healChannelT: 0,
      healMaxT: 155,
      healChargesLeft: isBoss ? diff.healChargesBoss : diff.healChargesMage,
      shieldPressure: 0,
      repulseCd: 90,
      repulseTelegraphT: 0,
      precastTelegraphT: 0,
      precastCount: 1,
      volleyWindowTick: -1,
      volleyDmgAccum: 0,
      peekTimer: 0,
      tacticCd: 130 + Math.floor(Math.random() * 140),
      retreatT: 0,
      doubleDodgeLeft: 1,
      enemyType: isBoss ? bossDesign?.type || 'fire' : enemyTypeKey,
      typeData: typeData,
      diff: diff,
      isPlayer: false,
      isBoss,
      colors: isBoss
        ? {
            name: this.currentBossName,
            cost: 0,
            robe1: '#0f172a',
            robe2: '#1e293b',
            robe3: '#000000',
            cape1: '#7c3aed',
            cape2: '#1e1b4b',
            hat1: '#4c1d95',
            hat2: '#1e1b4b',
            trim: '#dc2626',
            glow: '#dc2626',
            glow2: '#7c3aed',
            skin1: '#94a3b8',
            skin2: '#64748b',
            beard: '#1f2937'
          }
        : {
            name: typeData.name,
            cost: 0,
            robe1: typeData.colors.robe1,
            robe2: typeData.colors.robe2,
            robe3: typeData.colors.robe3,
            cape1: typeData.colors.cape1,
            cape2: typeData.colors.cape2,
            hat1: typeData.colors.hat1,
            hat2: typeData.colors.hat2,
            trim: typeData.colors.trim,
            glow: typeData.colors.glow,
            glow2: typeData.colors.glow2,
            skin1: typeData.colors.skin1,
            skin2: typeData.colors.skin2,
            beard: typeData.colors.beard
          }
    };
  }

  public startGame(stageOverride?: number) {
    Sound.init();
    const loc = LOCATIONS[this.save.selectedLocation || 0] || LOCATIONS[0];
    this.weather = loc.defaultWeather || 'clear';

    const stage = Math.max(1, Math.min(5, stageOverride ?? this.save.castleStage ?? 1));
    this.castleStage = stage;
    this.save.castleStage = stage;
    if (stage >= 5) {
      this.save.unlockedFreeWorld = true;
    }

    const isBoss = this.is3DMode
      ? stage === 4
      : this.save.totalWins > 0 && this.save.totalWins % 5 === 0;
    this.isBossFight = isBoss;
    this.cryptKeyDroppedThisRoom = false;
    this.mainTombOpenedThisRoom = false;
    this.gateOpenTriggered = false;
    this.hallBossDefeated = false;

    this.p1 = this.makePlayer();
    this.p2 = this.makeEnemy(isBoss);
    this.projectiles = [];
    this.particles = [];
    this.summons = [];
    this.enemyMinions = [];
    this.loot = [];
    this.floatingTexts = [];
    this.shakeAmt = 0;
    this.hitstop = 0;
    this.combo = 0;
    this.comboT = 0;
    this.ult = 0;
    this.cataclysmT = 0;
    this.cataclysmType = '';
    this.manaMax = this.p1 ? this.manaMax : (this.save.permManaMax || 100);
    this.mana = this.manaMax;
    this.chestTimer = 320;
    this.dropCooldown = 1600;
    this.hasDoubleWand = false;
    this.doubleWandT = 0;
    this.weatherT = 0;
    this.time = 0;
    this.winner = null;
    this.running = true;
    this.paused = false;

    this.pendingBossSummonCount = 0;
    this.bossSummonDelayTimer = 0;
    this.pendingPortalSpawn = null;
    this.impactEvents = [];
    this.altarGrimoireClaimedThisBattle = !hasStageAltar(stage);
    this.nearAltarGrimoire = false;
    this.fallenCorpses = [];
    this.groundDrops = [];
    this.nextDropId = 1;
    this.activeZoneId = stage >= 5 ? 'myrtana_valley' : 'circle_hall';
    this.waterHealTick = 0;
    this.enlightenmentT = 0;
    this.nearbyLootTarget = null;
    this.nextCorpseId = 1;
    this.openedSecretIds.clear();
    this.usedCrystalIds.clear();
    this.exploredCells.clear();
    this.pendulumHitCooldown = 0;
    this.dartTrapTimers = {};
    for (const dtDef of getStageDartTraps(stage)) {
      this.dartTrapTimers[dtDef.id] = dtDef.phaseOffset + 1.2;
    }
    const chestCoords = getStageChests(stage);
    this.arenaChests =
      stage >= 5
        ? []
        : chestCoords.map(c => ({ id: c.id, x: c.x, z: c.z, opened: false, respawnT: 0 }));
    this.p1.weaponStance = this.weaponStance;
    this.arenaTraps =
      stage >= 5
        ? []
        : getStageFloorTraps(stage).map((def, idx) => ({
            id: def.id,
            x: def.x,
            z: def.z,
            radius: def.radius,
            state: 'idle' as const,
            timer: 140 + ((idx * 115) % 240),
            hitCooldown: 0
          }));
    this.explosiveBarrels =
      stage >= 5
        ? []
        : getStageExplosiveBarrels(stage).map((def) => ({
            id: def.id,
            x: def.x,
            z: def.z,
            radius: def.radius,
            destroyed: false,
            respawnT: 0
          }));

    if (this.is3DMode) {
      const sp = getPlayerSpawnPos(stage);
      this.p1.x3d = sp.x;
      this.p1.z3d = sp.z;
      (this.p1 as any).yaw = sp.yaw;
      this.prevPlayerX3d = sp.x;
      this.prevPlayerZ3d = sp.z;
      this.revealExploredAround(sp.x, sp.z);
      this.p1.x = 510 + ((this.p1.x3d as number) / 71) * 380;
      this.p1.z = ((this.p1.z3d as number) / 71) * 380;
    } else {
      this.p1.x3d = -20;
      this.p1.z3d = 0;
      this.prevPlayerX3d = -20;
      this.prevPlayerZ3d = 0;
    }
    this.p2.x3d = stage < 5 ? 24 : 0;
    this.p2.z3d = stage < 5 ? -32 : -Math.min(28, Math.round(getActiveBound(stage) * 0.55));
    this.playerVx3d = 0;
    this.playerVz3d = 0;

    if (this.is3DMode) {
      if (stage >= 5) {
        this.p2.waitingInAmbush = true;
        this.p2.threatT = 0;
        this.encounterStage = 'guards';
        this.guardQueue = [];
        this.totalGuardsCount = 0;
        this.defeatedGuardsCount = 0;
        this.nextWaveTimer = 0;
        this.activeGuardName = '';
        this.gateOpenTriggered = true;
      } else {
        this.p2.waitingInAmbush = true;
        this.p2.threatT = 0;
        this.encounterStage = 'guards';
        this.guardQueue = this.buildGuardQueue(isBoss);
        this.totalGuardsCount = this.guardQueue.length;
        this.defeatedGuardsCount = 0;
        this.nextWaveTimer = 95;
        this.activeGuardName = t('engGuardsApproaching');
        this.onKillFeed?.(t('engSilentArenaFeed'), '#94a3b8');
      }
    } else {
      this.p2.waitingInAmbush = false;
      this.p2.threatT = 0;
      this.encounterStage = 'boss_duel';
      this.guardQueue = [];
      this.totalGuardsCount = 0;
      this.defeatedGuardsCount = 0;
      this.nextWaveTimer = 0;
      this.activeGuardName = '';
      if (isBoss) {
        const boss = this.currentBossName || getBossName(Math.floor(Math.random() * BOSS_NAMES.length));
        Sound.boss();
        this.onKillFeed?.(t('engBossBanner', { name: boss }), '#dc2626');
      } else {
        this.onKillFeed?.('🧙 ' + this.currentEnemyTypeName, '#f472b6');
      }
    }

    Object.keys(PETS).forEach(tKey => {
      if (this.save.pets[tKey] > 0) this.spawnSummon(tKey);
    });

    const lang = getCurrentLanguage();
    const stageMeta = CASTLE_STAGE_META[stage] || CASTLE_STAGE_META[1];
    this.onKillFeed?.(`${stageMeta.icon} ${stageMeta.name[lang] || stageMeta.name.ru}`, stageMeta.accentHex);
    if (this.is3DMode) {
      this.onStageThought?.({
        stage,
        text: stageMeta.thought[lang] || stageMeta.thought.ru,
        accent: stageMeta.accentHex
      });
    }
    this.onStageChange?.(stage);
    this.onStateChange?.();
  }

  public triggerHallGateSequence() {
    if (this.gateOpenTriggered) return;
    this.gateOpenTriggered = true;
    this.pendingPortalSpawn = null;
    this.activeGuardName = t('engGateOpeningShort');
    Sound.gateOpen();
    Sound.gateWinchLift();
    this.shakeAmt = Math.max(this.shakeAmt, 10);
    this.advanceStoryQuest('slay_guardians', 1);
    const gatePos = getStageNorthGatePos(this.castleStage);
    this.impactEvents.push({
      x: gatePos.x,
      y: 2.2,
      z: gatePos.z - 1.5,
      color: '#fbbf24',
      kind: 'gate_slam',
      radius: 10
    });
    if (this.p1) {
      this.spawnFloatingText(this.p1.x + 40, GROUND_Y - 145, t('engGateRisingFloat'), '#4ade80', 30);
    }
    const lang = getCurrentLanguage();
    const nextMeta = CASTLE_STAGE_META[Math.min(5, this.castleStage + 1)] || CASTLE_STAGE_META[5];
    const nextName = nextMeta.name[lang] || nextMeta.name.ru;
    this.onKillFeed?.(t('engGateRisingFeed', { next: nextName }), '#4ade80');
    this.onGateTriggered?.(this.castleStage);
    this.onStateChange?.();
  }

  public advanceToNextStage() {
    if (!this.running || !this.p1 || this.castleStage >= 5) return;
    const savedHp = Math.max(25, Math.round(this.p1.hp));
    const savedMana = Math.max(25, Math.round(this.mana));
    const savedGuard = Math.max(25, Math.round(this.p1.guardHp ?? this.p1.maxGuardHp ?? 100));
    const savedStamina = Math.max(35, Math.round(this.p1.stamina ?? 100));
    const savedUlt = this.ult;

    const nextStage = Math.min(5, this.castleStage + 1);
    this.save.castleStage = nextStage;
    if (nextStage >= 5) {
      this.save.unlockedFreeWorld = true;
    }

    // Grant hall clearance XP (+1-2 levels pace through the 4 halls)
    this.addXP(nextStage === 5 ? 160 : 95);
    this.notifySave('stage_advance');

    this.startGame(nextStage);
    if (this.p1) {
      // Carry hero vitals seamlessly while rewarding hall entry breath
      this.p1.hp = Math.min(this.p1.maxHp, Math.max(savedHp, Math.round(this.p1.maxHp * 0.65)));
      this.mana = Math.min(this.manaMax, Math.max(savedMana, Math.round(this.manaMax * 0.65)));
      this.p1.guardHp = Math.min(this.p1.maxGuardHp ?? 100, Math.max(savedGuard, Math.round((this.p1.maxGuardHp ?? 100) * 0.7)));
      this.p1.stamina = Math.min(this.p1.maxStamina ?? 100, Math.max(savedStamina, Math.round((this.p1.maxStamina ?? 100) * 0.8)));
      this.ult = savedUlt;
    }
    Sound.gateOpen();
    this.onStateChange?.();
  }

  public exportSessionCheckpoint(viewMode: '3d' | '2d'): BattleSessionCheckpoint | null {
    if (!this.running || this.winner || !this.p1 || this.p1.hp <= 0) return null;
    const remainingQueue = [...this.guardQueue];
    // Preserve active guards currently alive on the field so they respawn cleanly on Continue
    for (let i = this.enemyMinions.length - 1; i >= 0; i--) {
      remainingQueue.unshift(this.enemyMinions[i].type);
    }
    const defaultSpawn = getPlayerSpawnPos(this.castleStage);

    return {
      active: true,
      savedAt: new Date().toISOString(),
      selectedLocation: this.save.selectedLocation || 0,
      castleStage: this.castleStage,
      viewMode,
      encounterStage: this.encounterStage,
      isBossFight: this.isBossFight,
      defeatedGuardsCount: this.defeatedGuardsCount,
      totalGuardsCount: this.totalGuardsCount,
      guardQueue: remainingQueue.slice(0, 20),
      cryptKeyDroppedThisRoom: this.cryptKeyDroppedThisRoom,
      mainTombOpenedThisRoom: this.mainTombOpenedThisRoom,
      gateOpenTriggered: this.gateOpenTriggered,
      playerHp: Math.max(1, Math.round(this.p1.hp)),
      playerMaxHp: Math.max(10, Math.round(this.p1.maxHp)),
      playerMana: Math.max(0, Math.round(this.mana)),
      playerManaMax: Math.max(10, Math.round(this.manaMax)),
      playerStamina: Math.max(0, Math.round(this.p1.stamina ?? 100)),
      playerMaxStamina: Math.max(10, Math.round(this.p1.maxStamina ?? 100)),
      playerGuardHp: Math.max(0, Math.round(this.p1.guardHp ?? this.p1.maxGuardHp ?? 100)),
      playerX3d: Number.isFinite(this.p1.x3d) ? (this.p1.x3d as number) : defaultSpawn.x,
      playerZ3d: Number.isFinite(this.p1.z3d) ? (this.p1.z3d as number) : defaultSpawn.z,
      weaponStance: this.weaponStance,
      playerTorchLit: this.playerTorchLit,
      enemyHp: this.p2 ? Math.max(1, Math.round(this.p2.hp)) : 100,
      enemyMaxHp: this.p2 ? Math.max(1, Math.round(this.p2.maxHp)) : 100,
      enemyType: this.p2?.enemyType,
      bossName: this.currentBossName || undefined,
      altarGrimoireClaimedThisBattle: this.altarGrimoireClaimedThisBattle,
      battleElapsedTicks: Math.max(0, Math.round(this.time)),
      ult: Math.max(0, Math.min(100, Math.round(this.ult))),
      combo: Math.max(0, Math.round(this.combo))
    };
  }

  public restoreSessionCheckpoint(cp: BattleSessionCheckpoint): boolean {
    if (!cp || !cp.active || cp.playerHp <= 0) return false;

    this.save.selectedLocation = Math.max(0, Math.min(LOCATIONS.length - 1, cp.selectedLocation || 0));
    this.weaponStance = cp.weaponStance === 'sword' ? 'sword' : 'staff';
    this.playerTorchLit = cp.playerTorchLit !== false;

    const stage = Math.max(1, Math.min(5, cp.castleStage ?? this.save.castleStage ?? 1));
    this.startGame(stage);
    if (!this.p1 || !this.p2) return false;

    this.isBossFight = Boolean(cp.isBossFight);
    this.encounterStage = cp.encounterStage === 'boss_duel' ? 'boss_duel' : 'guards';
    this.defeatedGuardsCount = Math.max(0, Math.min(cp.totalGuardsCount || 0, cp.defeatedGuardsCount || 0));
    this.totalGuardsCount = Math.max(this.defeatedGuardsCount, cp.totalGuardsCount || cp.guardQueue.length || 0);
    this.guardQueue = Array.isArray(cp.guardQueue) ? [...cp.guardQueue] : [];
    this.cryptKeyDroppedThisRoom = Boolean(cp.cryptKeyDroppedThisRoom);
    this.mainTombOpenedThisRoom = Boolean(cp.mainTombOpenedThisRoom);
    this.gateOpenTriggered = Boolean(cp.gateOpenTriggered || stage >= 5);

    this.p1.maxHp = Math.max(this.p1.maxHp, cp.playerMaxHp || this.p1.maxHp);
    this.p1.hp = Math.max(1, Math.min(this.p1.maxHp, cp.playerHp));
    this.manaMax = Math.max(this.manaMax, cp.playerManaMax || this.manaMax);
    this.mana = Math.max(0, Math.min(this.manaMax, cp.playerMana));
    this.p1.maxStamina = Math.max(this.p1.maxStamina || 100, cp.playerMaxStamina || 100);
    this.p1.stamina = Math.max(0, Math.min(this.p1.maxStamina, cp.playerStamina));
    this.p1.guardHp = Math.max(0, Math.min(this.p1.maxGuardHp || 100, cp.playerGuardHp));
    const fallbackSpawn = getPlayerSpawnPos(stage);
    this.p1.x3d = Number.isFinite(cp.playerX3d) ? cp.playerX3d : fallbackSpawn.x;
    this.p1.z3d = Number.isFinite(cp.playerZ3d) ? cp.playerZ3d : fallbackSpawn.z;
    this.p1.weaponStance = this.weaponStance;
    this.altarGrimoireClaimedThisBattle = !hasStageAltar(stage) || Boolean(cp.altarGrimoireClaimedThisBattle);
    this.time = Math.max(0, cp.battleElapsedTicks || 0);
    this.ult = Math.max(0, Math.min(this.ultMax, cp.ult || 0));
    this.combo = Math.max(0, cp.combo || 0);
    this.comboT = this.combo > 0 ? 180 : 0;

    if (this.gateOpenTriggered && stage < 5) {
      this.onGateTriggered?.(stage);
    }

    if (stage >= 5) {
      this.p2.waitingInAmbush = true;
      this.guardQueue = [];
      this.enemyMinions = [];
      this.activeGuardName = '';
    } else if (this.encounterStage === 'boss_duel') {
      this.p2.waitingInAmbush = false;
      this.guardQueue = [];
      this.enemyMinions = [];
      this.p2.maxHp = Math.max(1, cp.enemyMaxHp || this.p2.maxHp);
      this.p2.hp = Math.max(1, Math.min(this.p2.maxHp, cp.enemyHp || this.p2.maxHp));
      if (cp.bossName) {
        this.currentBossName = localizeBossName(cp.bossName);
        this.currentEnemyTypeName = this.currentBossName;
      }
      this.onKillFeed?.(t('engContinueBossFeed'), '#fbbf24');
    } else if (!this.gateOpenTriggered) {
      this.p2.waitingInAmbush = true;
      this.nextWaveTimer = 45;
      const nextWave = Math.min(this.totalGuardsCount || 1, this.defeatedGuardsCount + 1);
      this.activeGuardName = t('hudWaveShort', { cur: nextWave, total: Math.max(1, this.totalGuardsCount) });
      this.onKillFeed?.(
        t('engContinueWaveFeed', { wave: nextWave, total: Math.max(1, this.totalGuardsCount) }),
        '#fbbf24'
      );
    }

    this.onStateChange?.();
    return true;
  }

  public doJump() {
    if (!this.running || this.paused || !this.p1) return;
    if (this.p1.onGround && !this.p1.blocking && !this.p1.ducking) {
      this.p1.vy = 20.5;
      this.p1.onGround = false;
      (this.p1 as any).isGliding = false;
      this.spawnParticles(this.p1.x + 40, GROUND_Y, 14, {
        color: '#38bdf8',
        color2: '#c084fc',
        spdMin: 3,
        spdMax: 8,
        size: 4,
        up: 4
      });
      Sound.jump();
    }
  }

  public getComboMult(): number {
    if (this.combo >= 10) return 1.5;
    if (this.combo >= 5) return 1.2;
    return 1.0;
  }

  public doShoot(aim3dDir?: { x: number; y: number; z: number }, origin3d?: { x: number; y: number; z: number }) {
    if (!this.running || this.paused || !this.p1 || !this.p2) return;
    if (this.weaponStance === 'sword') {
      this.doPlayerMelee(this.p1.blocking ? 'bash' : 'combo');
      return;
    }
    if (this.p1.cd > 0 || this.p1.blocking || this.p1.ducking) return;
    const el = this.save.activeSpell;
    const sp = SPELLS[el] || SPELLS.fire;
    const perkMods = calculatePerkModifiers(this.save.perks);
    const requiredMana = Math.max(1, Math.round(sp.mana * perkMods.manaCostMult));
    if (this.mana < requiredMana) {
      this.spawnFloatingText(this.p1.x + 40, 400, t('engNoMana'), '#f87171', 22);
      return;
    }
    this.mana -= requiredMana;
    this.addSchoolXP('destruction', 2);
    this.p1.cd = this.p1.cdMax;
    this.p1.attackT = 22;
    this.p1.castingT = 22;
    Sound.cast(el);
    this.onCameraRecoil?.('cast', 0.45);

    const dir = this.p2.x >= this.p1.x ? 1 : -1;
    if (!this.is3DMode) {
      this.p1.facing = dir;
    }
    const lvl = this.save.activeWand;
    const wand = WANDS[lvl] || WANDS[1];
    const count = wand.count + (this.hasDoubleWand ? 1 : 0);
    const spread = wand.spread;
    const wdmg = this.wandDamage(lvl);
    const comboMult = this.getComboMult();

    let permBonus = 0;
    if (el === 'fire') permBonus = this.save.permFireBonus || 0;
    else if (el === 'lightning') permBonus = this.save.permLightBonus || 0;

    const mastery = this.save.spellMastery?.[el] || 1;
    let tomeDmgMult = this.save.ancientTomes?.altar_grimoire ? 1.15 : 1.0;
    if (el === 'fire' && this.save.ancientTomes?.innos_fire) tomeDmgMult *= 1.2;
    if (el === 'lightning' && this.save.ancientTomes?.storm_lord) tomeDmgMult *= 1.15;

    let counterMult = 1;
    if (this.p1.counterWindow && this.p1.counterWindow > 0) {
      counterMult = 2;
      this.p1.counterWindow = 0;
      Sound.counter();
      this.spawnFloatingText(this.p1.x + 40, GROUND_Y - this.p1.y - 120, t('engCounterFloat'), '#fbbf24', 32);
      this.onKillFeed?.(t('engCounterFeed'), '#fbbf24');
      this.trackQuest('counter3', 1);
    }

    const masteryDmgMult = 1 + (mastery - 1) * 0.25;
    const elementPerkBonus = el === 'fire'
      ? perkMods.fireBonus * ((this.p1.buffFireDmg || 0) > 0 ? 1.25 : 1.0)
      : (el === 'ice' && perkMods.frostSlow > 1 ? 1.15 : 1.0);
    const diffCfg = this.getDiffTactics();
    const ancientKnowledgeMult = 1 + Math.max(0, (this.save.skills?.ancientKnowledge || 1) - 1) * 0.04;
    // Controlled additive-base pooling prevents 9-factor exponential overflow at high levels
    const additivePool = 1 + (this.armorDmg() - 1) + (masteryDmgMult - 1) + permBonus + (comboMult - 1) + (tomeDmgMult - 1);
    const dmg = Math.round(
      wdmg *
      sp.dmg *
      additivePool *
      counterMult *
      perkMods.damageMult *
      elementPerkBonus *
      ancientKnowledgeMult *
      (diffCfg.playerDmgMult || 1)
    );
    let aimDirNorm = aim3dDir;
    if (!aimDirNorm && this.is3DMode && this.p2) {
      const dx = this.p2.x - this.p1.x;
      const dz = (this.p2.z || 0) - (this.p1.z || 0);
      const d = Math.hypot(dx, dz);
      if (d > 0.1) {
        aimDirNorm = { x: dx / d, y: 0, z: dz / d };
      }
    }

    let muzzleX = this.p1.x;
    let muzzleY = GROUND_Y - this.p1.y - 100;
    let muzzleZ = this.p1.z || 0;

    if (this.is3DMode) {
      if (aimDirNorm) {
        muzzleX += aimDirNorm.x * 24;
        muzzleZ += aimDirNorm.z * 24;
      } else {
        muzzleX += 24 * dir;
      }
    } else {
      muzzleX += 60 * dir;
    }

    const effectiveColor = el === 'lightning' ? this.save.lightningColor : sp.c2;
    const projRadius = Math.round(12 * (1 + (mastery - 1) * 0.25));

    for (let i = 0; i < count; i++) {
      let oy = 0;
      let oz = 0;
      if (count > 1) {
        oy = (i - (count - 1) / 2) * (spread / Math.max(1, count - 1));
        oz = (i - (count - 1) / 2) * 12;
      }
      const projSpeed = 11 * sp.spd * (el === 'lightning' && this.save.ancientTomes?.storm_lord ? 1.3 : 1);
      const isPierce = Boolean(sp.pierce || (el === 'lightning' && (this.save.ancientTomes?.storm_lord || mastery >= 4)));
      const slowDuration = Math.round(
        (sp.slow || 0) *
        (el === 'ice' && this.save.ancientTomes?.titan_ice ? 1.8 : 1) *
        (el === 'ice' ? perkMods.frostSlow : 1)
      );

      let vx = dir * projSpeed;
      let vy = 0;
      let vz = 0;

      if (aimDirNorm) {
        vx = aimDirNorm.x * projSpeed;
        vy = -(aimDirNorm.y || 0) * projSpeed;
        vz = aimDirNorm.z * projSpeed;
      }

      // Laser-straight 3D trajectory calculation
      let pos3d: { x: number; y: number; z: number } | undefined;
      let vel3d: { x: number; y: number; z: number } | undefined;

      if (this.is3DMode && aimDirNorm) {
        const speed3d = 1.45 * sp.spd * (el === 'lightning' && this.save.ancientTomes?.storm_lord ? 1.3 : 1);
        if (origin3d) {
          pos3d = { x: origin3d.x, y: origin3d.y, z: origin3d.z };
        } else {
          const p3dX = ((this.p1 as any).x3d as number) ?? ((this.p1.x - 510) / 380) * 71;
          const p3dZ = ((this.p1 as any).z3d as number) ?? ((this.p1.z || 0) / 380) * 71;
          const pFloor = this.floorY(p3dX, p3dZ);
          const pWorldY = Math.max(pFloor, (this.p1.y || 0) * 0.10);
          pos3d = { x: p3dX, y: pWorldY + 2.8, z: p3dZ };
        }
        vel3d = {
          x: aimDirNorm.x * speed3d,
          y: (aimDirNorm.y || 0) * speed3d,
          z: aimDirNorm.z * speed3d
        };
      }

      const proj: Projectile = {
        id: this.nextProjId++,
        x: muzzleX,
        y: muzzleY + oy,
        z: muzzleZ + oz,
        vx,
        vy,
        vz,
        owner: 1,
        dmg,
        element: el,
        life: 120,
        r: projRadius,
        scale: 1 + (mastery - 1) * 0.2,
        pierce: isPierce,
        slow: slowDuration,
        poison: sp.poison || 0,
        knock: sp.knock || 0,
        hitEntities: isPierce ? new Set() : null,
        pos3d,
        vel3d
      };
      if (el === 'lightning') proj.lightningColor = this.save.lightningColor;
      this.projectiles.push(proj);
    }

    this.spawnParticles(muzzleX, muzzleY, 8, {
      color: effectiveColor,
      color2: sp.c1,
      spdMin: 2,
      spdMax: 6,
      angle: dir > 0 ? 0 : Math.PI,
      size: 4,
      life: 30
    });
    this.shakeAmt = Math.max(this.shakeAmt, 3);
    this.trackQuest('cast25', 1);
  }

  public doUltimate() {
    if (!this.running || this.paused || !this.p1 || !this.p2) return;
    if (this.ult < this.ultMax) {
      this.spawnFloatingText(this.p1.x + 40, GROUND_Y - this.p1.y - 120, t('engRageStatus', { pct: Math.floor(this.ult) }), '#f87171', 20);
      return;
    }
    const el = this.save.activeSpell;
    this.ult = 0;
    this.cataclysmT = 90;
    this.cataclysmType = el;
    this.shakeAmt = 15;
    this.hitstop = 3;
    Sound.ultimate();

    const ultTitles: Record<string, { name: string; color: string }> = {
      fire: { name: t('engUltFire'), color: '#f97316' },
      ice: { name: t('engUltIce'), color: '#67e8f9' },
      lightning: { name: t('engUltLightning'), color: '#fde047' },
      wind: { name: t('engUltWind'), color: '#34d399' },
      poison: { name: t('engUltPoison'), color: '#84cc16' },
      arcane: { name: t('engUltArcane'), color: '#c084fc' }
    };

    const ultInfo = ultTitles[el] || ultTitles.fire;
    this.spawnFloatingText(this.p1.x + 40, GROUND_Y - this.p1.y - 130, ultInfo.name, ultInfo.color, 32);
    this.onKillFeed?.(t('engUltFeed', { name: ultInfo.name }), ultInfo.color);

    this.spawnParticles(this.p1.x + 40, GROUND_Y - this.p1.y - 80, 40, {
      color: ultInfo.color,
      color2: '#ffffff',
      spdMin: 5,
      spdMax: 14,
      size: 6,
      up: 3
    });
    this.onStateChange?.();
  }

  private getDiffTactics(): DifficultyConfig {
    return getDifficultyConfig(this.save.difficulty);
  }

  private damageActiveGuardAoE(dmg: number, slowAmt = 0, poisonAmt = 0) {
    const m = this.enemyMinions[0];
    if (!m || m.hp <= 0) return;
    if (slowAmt > 0) m.cd = Math.max(m.cd, 50);
    this.applyMinionDamage(m, dmg, {
      color: poisonAmt > 0 ? '#84cc16' : '#fbbf24',
      bypassCapMult: 1.25
    });
  }

  private updateCataclysm() {
    if (this.cataclysmT <= 0 || !this.p2 || !this.p1) return;
    this.cataclysmT--;
    const t = this.cataclysmT;
    const inGuardStage = Boolean(this.p2.waitingInAmbush);
    const activeGuard = inGuardStage ? this.enemyMinions[0] : null;
    if (inGuardStage && !activeGuard) return;
    const tgt = inGuardStage && activeGuard
      ? { x: activeGuard.x, y: 0, z: activeGuard.z, vy: 0, onGround: true, slow: 0, shocked: 0, poison: 0 }
      : this.p2;
    const el = this.cataclysmType;

    if (el === 'fire') {
      if (t % 11 === 0) {
        const mx = tgt.x + (Math.random() * 180 - 90);
        const tgt3dX = inGuardStage && activeGuard ? activeGuard.x3d : ((this.p2.x3d ?? 26) + (Math.random() - 0.5) * 6);
        const tgt3dZ = inGuardStage && activeGuard ? activeGuard.z3d : ((this.p2.z3d ?? 0) + (Math.random() - 0.5) * 6);
        const tgtFloor = this.floorY(tgt3dX, tgt3dZ);
        this.projectiles.push({
          x: mx - 60,
          y: -20,
          vx: 4,
          vy: 14,
          pos3d: this.is3DMode ? { x: tgt3dX - 3, y: tgtFloor + 18, z: tgt3dZ } : undefined,
          vel3d: this.is3DMode ? { x: 0.25, y: -1.4, z: 0 } : undefined,
          owner: 1,
          dmg: 30,
          element: 'fire',
          life: 70,
          r: 22,
          pierce: false,
          hitEntities: null
        });
        Sound.cast('fire');
        this.shakeAmt = Math.max(this.shakeAmt, 5);
      }
    } else if (el === 'ice') {
      if (t === 80 || t === 55 || t === 30) {
        if (inGuardStage) this.damageActiveGuardAoE(30, 160);
        else {
          this.dealDamageToEnemy(30, tgt.x + 40, GROUND_Y - tgt.y - 40, false);
          this.p2.slow = 160;
        }
        this.spawnParticles(tgt.x + 40, GROUND_Y, 24, {
          color: '#67e8f9',
          color2: '#ffffff',
          spdMin: 3,
          spdMax: 10,
          up: 5,
          size: 6
        });
        Sound.cast('ice');
        this.shakeAmt = Math.max(this.shakeAmt, 8);
      }
    } else if (el === 'lightning') {
      if (t % 12 === 0) {
        if (inGuardStage) this.damageActiveGuardAoE(24);
        else {
          this.dealDamageToEnemy(24, tgt.x + 40, GROUND_Y - tgt.y - 80, false);
          this.p2.shocked = 200;
        }
        Sound.thunder();
        this.shakeAmt = Math.max(this.shakeAmt, 9);
        this.spawnParticles(tgt.x + 40, GROUND_Y - 80, 20, {
          color: '#fde047',
          color2: '#ffffff',
          spdMin: 4,
          spdMax: 12,
          size: 5
        });
      }
    } else if (el === 'wind') {
      if (t % 8 === 0) {
        if (inGuardStage) this.damageActiveGuardAoE(14);
        else {
          this.dealDamageToEnemy(14, tgt.x + 40, GROUND_Y - tgt.y - 60, true);
          this.p2.vy = Math.max(this.p2.vy, 9);
          this.p2.onGround = false;
        }
        this.spawnParticles(tgt.x + 40 + (Math.random() * 60 - 30), GROUND_Y - tgt.y - 80, 8, {
          color: '#a7f3d0',
          spdMin: 3,
          spdMax: 8
        });
        Sound.cast('wind');
      }
    } else if (el === 'poison') {
      if (t % 10 === 0) {
        if (inGuardStage) this.damageActiveGuardAoE(16, 0, 10);
        else {
          this.dealDamageToEnemy(16, tgt.x + 40, GROUND_Y - 40, true);
          this.p2.poison = Math.min(60, (this.p2.poison || 0) + 10);
        }
        this.spawnParticles(tgt.x + 40 + (Math.random() * 80 - 40), GROUND_Y, 16, {
          color: '#84cc16',
          color2: '#365314',
          up: 5,
          spdMin: 2,
          spdMax: 7
        });
        Sound.cast('poison');
      }
    } else if (el === 'arcane') {
      if (t % 7 === 0) {
        const angle = Math.random() * Math.PI * 2;
        const tgt3dX = inGuardStage && activeGuard ? activeGuard.x3d : (this.p2.x3d ?? 26);
        const tgt3dZ = inGuardStage && activeGuard ? activeGuard.z3d : (this.p2.z3d ?? 0);
        const ox3 = tgt3dX + Math.cos(angle) * 14;
        const oz3 = tgt3dZ + Math.sin(angle) * 14;
        const oy3 = this.floorY(tgt3dX, tgt3dZ) + 2.4;
        this.projectiles.push({
          x: tgt.x + 40 + Math.cos(angle) * 180,
          y: GROUND_Y - tgt.y - 80 + Math.sin(angle) * 180,
          vx: -Math.cos(angle) * 12,
          vy: -Math.sin(angle) * 12,
          pos3d: this.is3DMode ? { x: ox3, y: oy3, z: oz3 } : undefined,
          vel3d: this.is3DMode ? { x: -Math.cos(angle) * 1.15, y: 0, z: -Math.sin(angle) * 1.15 } : undefined,
          owner: 1,
          dmg: 20,
          element: 'arcane',
          life: 45,
          r: 16,
          pierce: true,
          hitEntities: null
        });
        Sound.cast('arcane');
      }
    }
  }

  private addUlt(baseAmt: number) {
    const perkMods = calculatePerkModifiers(this.save.perks);
    this.ult = Math.min(this.ultMax, this.ult + baseAmt * (perkMods.ultChargeMult || 1));
  }

  private tryCheatDeath(): boolean {
    if (!this.p1 || this.p1.hp > 0 || this.p1.cheatDeathUsed) return false;
    const perkMods = calculatePerkModifiers(this.save.perks);
    if (!perkMods.cheatDeath) return false;
    this.p1.cheatDeathUsed = true;
    this.p1.hp = Math.max(1, Math.round(this.p1.maxHp * 0.6));
    this.p1.buffInvul = Math.max(this.p1.buffInvul || 0, 90);
    Sound.levelUp();
    this.spawnFloatingText(this.p1.x + 40, GROUND_Y - this.p1.y - 140, t('engCheatDeathFloat'), '#34d399', 30);
    this.onKillFeed?.(t('engCheatDeathFeed'), '#34d399');
    this.spawnParticles(this.p1.x + 40, GROUND_Y - this.p1.y - 60, 32, {
      color: '#34d399',
      color2: '#fbbf24',
      spdMin: 3,
      spdMax: 9,
      up: 3,
      size: 5
    });
    return true;
  }

  public consumeSprintStamina(): boolean {
    if (!this.p1) return false;
    if ((this.p1.exhaustedT || 0) > 0 || (this.p1.stamina ?? 0) <= 0) {
      return false;
    }
    this.p1.stamina = Math.max(0, (this.p1.stamina ?? 100) - 0.36);
    this.p1.staminaRegenDelayT = Math.max(this.p1.staminaRegenDelayT || 0, 26);
    if (this.p1.stamina <= 0) {
      this.p1.exhaustedT = 90;
      Sound.staminaExhausted();
      this.spawnFloatingText(this.p1.x + 40, GROUND_Y - this.p1.y - 115, t('engNoStamina'), '#f59e0b', 19);
    }
    return true;
  }

  public tryConsumeDashStamina(cost = 22): boolean {
    if (!this.p1) return false;
    if ((this.p1.exhaustedT || 0) > 0 || (this.p1.stamina ?? 0) < 8) {
      Sound.staminaExhausted();
      this.spawnFloatingText(this.p1.x + 40, GROUND_Y - this.p1.y - 115, t('engLowStamina'), '#f59e0b', 20);
      return false;
    }
    this.p1.stamina = Math.max(0, (this.p1.stamina ?? 100) - cost);
    this.p1.staminaRegenDelayT = Math.max(this.p1.staminaRegenDelayT || 0, 34);
    if (this.p1.stamina <= 0) {
      this.p1.exhaustedT = 85;
      Sound.staminaExhausted();
    }
    this.onStateChange?.();
    return true;
  }

  private applyMinionKnockbackWithWallSlam(
    m: EnemyMinion,
    fromX: number,
    fromZ: number,
    pushDist: number,
    crushDmg: number
  ) {
    const kdx = m.x3d - fromX;
    const kdz = m.z3d - fromZ;
    const kDist = Math.hypot(kdx, kdz);
    if (kDist <= 0.05) return;
    const destX = m.x3d + (kdx / kDist) * pushDist;
    const destZ = m.z3d + (kdz / kDist) * pushDist;
    const boundLim = Math.max(20, this.boundLimit() - 0.8);
    const push = this.resolveCol(destX, destZ, 1.15, boundLim);
    const hitBoundary = Math.abs(destX) >= boundLim - 0.4 || Math.abs(destZ) >= boundLim - 0.4;
    const slammed = pushDist >= 4.2 && (push.collided || hitBoundary);
    m.x3d = push.x;
    m.z3d = push.z;
    if (slammed && m.hp > 0) {
      m.hp = Math.max(0, m.hp - crushDmg);
      m.staggerT = Math.max(m.staggerT, 58);
      m.attackT = 0;
      m.castingT = 0;
      const slamY = (m.y3d ?? this.floorY(push.x, push.z)) + 1.8;
      Sound.wallSlam(push.x, push.z);
      this.impactEvents.push({
        x: push.x,
        y: slamY,
        z: push.z,
        color: '#d6d3d1',
        kind: 'wall_slam',
        radius: 3.6
      });
      this.spawnFloatingText(
        510 + (push.x / 71) * 380,
        GROUND_Y - 125,
        hitBoundary ? t('engSlamWall', { dmg: crushDmg }) : t('engSlamPillar', { dmg: crushDmg }),
        '#fb923c',
        23
      );
    }
  }

  public doPlayerMelee(mode: 'auto' | 'combo' | 'power' | 'bash' = 'auto') {
    if (!this.running || this.paused || !this.p1 || this.p1.hp <= 0) return;
    if ((this.p1.meleeT || 0) > 0) return;

    const isBash = Boolean(this.p1.blocking || mode === 'bash');
    const isRiposte = !isBash && (this.p1.riposteWindowT || 0) > 0;
    const isPower = !isBash && !isRiposte && mode === 'power';
    const isCombo = !isBash && !isRiposte && !isPower && (mode === 'combo' || this.weaponStance === 'sword');

    const skills = this.save.skills || DEFAULT_HERO_SKILLS;
    const dexLevel = Math.max(0, (skills.dexterity || 1) - 1);
    const swordGear = getSwordGearBonus(this.save);
    const cardGear = getCardGearBonus(this.save);
    const strBonus = Math.max(0, (skills.strength || 1) - 1) * 4;
    const dexCritChance = Math.min(0.65, 0.08 + dexLevel * 0.04);
    const isMeleeCrit = Math.random() < dexCritChance;

    let kind: MeleeAttackKind = 'strike';
    let stamCost = 14;
    let duration = 18;
    let dmgMult = 1.0;
    let knockDist = 3.8;
    let reach = 4.05;

    if (isRiposte) {
      kind = 'riposte';
      stamCost = 8;
      duration = 16;
      dmgMult = 2.05;
      knockDist = 6.2;
      reach = 4.75;
    } else if (isBash) {
      kind = 'bash';
      stamCost = 18;
      duration = 20;
      dmgMult = 0.72;
      knockDist = 5.4;
      reach = 3.65;
    } else if (isPower) {
      kind = 'power';
      stamCost = 21;
      duration = 22;
      dmgMult = 1.62;
      knockDist = 6.8;
      reach = 4.75;
    } else if (isCombo) {
      const step = this.p1.meleeComboStep || 0;
      kind = step === 0 ? 'combo1' : step === 1 ? 'combo2' : 'combo3';
      stamCost = step === 2 ? 15 : 10;
      duration = step === 2 ? 19 : 14;
      dmgMult = step === 2 ? 1.48 : step === 1 ? 1.18 : 1.0;
      knockDist = step === 2 ? 5.8 : 3.2;
      reach = step === 2 ? 4.65 : 4.25;
      this.p1.meleeComboStep = step === 0 ? 1 : step === 1 ? 2 : 0;
      this.p1.meleeComboResetT = 68;
    }

    duration = Math.max(10, duration - Math.min(4, Math.floor(dexLevel / 2)));

    if ((this.p1.exhaustedT || 0) > 0 || (this.p1.stamina ?? 0) < Math.min(6, stamCost)) {
      Sound.staminaExhausted();
      this.spawnFloatingText(this.p1.x + 40, GROUND_Y - this.p1.y - 115, t('engLowStrength'), '#f59e0b', 20);
      return;
    }

    this.p1.stamina = Math.max(0, (this.p1.stamina ?? 100) - stamCost);
    this.p1.staminaRegenDelayT = 34;
    if (this.p1.stamina <= 0) {
      this.p1.exhaustedT = 85;
      Sound.staminaExhausted();
    }

    if (isRiposte) {
      this.p1.riposteWindowT = 0;
      Sound.riposteParry();
    } else {
      Sound.swordSwing(kind === 'power' || kind === 'combo3' ? 1.0 : kind === 'bash' ? 0.95 : 0.78);
    }

    this.p1.meleeKind = kind;
    this.p1.meleeMaxT = duration;
    this.p1.meleeT = duration;
    this.p1.cd = Math.max(this.p1.cd, Math.max(10, duration - 3));
    this.onCameraRecoil?.(
      isRiposte ? 'parry' : isBash ? 'bash' : 'melee',
      isRiposte ? 1.05 : isPower || kind === 'combo3' ? 0.92 : isBash ? 0.95 : 0.65,
      kind === 'combo2' ? -1 : 1
    );

    const px = this.p1.x3d ?? ((this.p1.x - 510) / 380) * 71;
    const pz = this.p1.z3d ?? ((this.p1.z || 0) / 380) * 71;
    const py = this.floorY(px, pz) + (this.p1.y || 0) * 0.10;
    const yaw = ((this.p1 as any).yaw as number) ?? 0;
    const fwdX = Math.sin(yaw);
    const fwdZ = Math.cos(yaw);
    const heroLv = this.save.playerLevel || 1;
    const stanceWeaponScale = this.weaponStance === 'sword' ? 1.18 : 0.92;
    const meleeBase = 12 + heroLv * 2 + swordGear.atk + strBonus + cardGear.atkBonus + this.wandDamage(this.save.activeWand) * 0.45;
    const baseStrikeDmg = Math.round(meleeBase * dmgMult * stanceWeaponScale * (isMeleeCrit ? 1.85 : 1));
    const slashColor = isRiposte ? '#fbbf24' : cardGear.color || '#fde047';

    let hitSomething = false;

    if (this.is3DMode) {
      if (this.onMeleeBreakProps?.(px, pz, fwdX, fwdZ, reach, isPower || isRiposte || kind === 'combo3' ? 2 : 1)) {
        hitSomething = true;
      }

      for (let i = this.enemyMinions.length - 1; i >= 0; i--) {
        const m = this.enemyMinions[i];
        const dx = m.x3d - px;
        const dz = m.z3d - pz;
        const dist = Math.hypot(dx, dz);
        if (dist > reach) continue;
        const dot = dist > 0.05 ? (dx * fwdX + dz * fwdZ) / dist : 1;
        if (dot < 0.15 && dist > 1.75) continue;
        if (!this.hasLos(px, pz, m.x3d, m.z3d)) continue;

        hitSomething = true;
        const sparkX = (px + m.x3d) * 0.5;
        const sparkZ = (pz + m.z3d) * 0.5;
        const sparkY = Math.max(py, m.y3d ?? py) + 2.2;

        if (isRiposte) {
          m.blockingT = 0;
          m.guardHp = 0;
          m.attackT = 0;
          m.castingT = 0;
          m.staggerT = Math.max(m.staggerT, 72);
          this.p1.stamina = Math.min(this.p1.maxStamina ?? 100, (this.p1.stamina ?? 0) + 22);
          this.mana = Math.min(this.manaMax, this.mana + 18);
          this.impactEvents.push({ x: sparkX, y: sparkY, z: sparkZ, color: '#fbbf24', kind: 'melee_clash', radius: 3.8 });
          this.spawnFloatingText(510 + (m.x3d / 71) * 380, GROUND_Y - 135, t('engRiposteFloat'), '#fbbf24', 26);
          this.applyMinionDamage(m, baseStrikeDmg, {
            sourceLabel: t('engRiposteFloat').replace('!', ''),
            color: '#fbbf24',
            bypassCapMult: 1.5,
            knockFromX: px,
            knockFromZ: pz,
            knockDist,
            forceStagger: true,
            sparks: true
          });
        } else if (isBash) {
          m.blockingT = 0;
          m.guardHp = Math.max(0, m.guardHp - 60);
          m.attackT = 0;
          m.castingT = 0;
          m.precastTelegraphT = 0;
          m.staggerT = Math.max(m.staggerT, 56);
          Sound.meleeBashImpact(true, m.x3d, m.z3d);
          this.impactEvents.push({ x: sparkX, y: sparkY, z: sparkZ, color: '#fbbf24', kind: 'melee_clash', radius: 3.4 });
          this.spawnFloatingText(510 + (m.x3d / 71) * 380, GROUND_Y - 125, t('engShieldBashFloat'), '#fbbf24', 22);
          this.applyMinionDamage(m, baseStrikeDmg, {
            sourceLabel: '🛡',
            color: '#fbbf24',
            bypassCapMult: 1.15,
            knockFromX: px,
            knockFromZ: pz,
            knockDist,
            forceStagger: true,
            sparks: true
          });
        } else {
          const heavyAttack = isPower || kind === 'combo3';
          if (heavyAttack) {
            m.guardHp = Math.max(0, m.guardHp - (isPower ? 45 : 30));
            if (m.guardHp <= 0) m.blockingT = 0;
          }
          const interrupted = m.attackT > 0 && m.attackT > (m.attackDuration || 40) * 0.22;
          if (interrupted || heavyAttack) {
            if (interrupted) {
              m.attackT = 0;
              m.castingT = 0;
            }
            m.staggerT = Math.max(m.staggerT, isPower ? 44 : 34);
          }
          if (m.blockingT > 0 && m.guardHp > 0) {
            Sound.steelOnShield(false, m.x3d, m.z3d);
          } else {
            Sound.meleeBashImpact(heavyAttack, m.x3d, m.z3d);
            this.mana = Math.min(this.manaMax, this.mana + (heavyAttack ? 12 : 8));
          }
          this.impactEvents.push({ x: sparkX, y: sparkY, z: sparkZ, color: slashColor, kind: 'melee_clash', radius: heavyAttack ? 3.2 : 2.6 });
          const label = isPower ? t('engMeleePowerLabel') : kind === 'combo3' ? t('engMeleeCombo3Label') : interrupted ? t('engMeleeInterruptLabel') : isMeleeCrit ? '⚡CRIT' : '⚔';
          this.applyMinionDamage(m, baseStrikeDmg, {
            sourceLabel: label,
            color: isMeleeCrit ? '#fde047' : heavyAttack ? '#fb923c' : slashColor,
            bypassCapMult: (heavyAttack ? 1.32 : 1.15) * (isMeleeCrit ? 1.25 : 1),
            knockFromX: px,
            knockFromZ: pz,
            knockDist: cardGear.element === 'wind' ? knockDist * 1.25 : knockDist,
            forceStagger: interrupted || heavyAttack,
            sparks: true
          });
        }
      }

      if (this.p2 && !this.p2.waitingInAmbush && this.p2.hp > 0) {
        const ex = this.p2.x3d ?? 26;
        const ez = this.p2.z3d ?? 0;
        const dx = ex - px;
        const dz = ez - pz;
        const dist = Math.hypot(dx, dz);
        const dot = dist > 0.05 ? (dx * fwdX + dz * fwdZ) / dist : 1;
        if (dist <= reach && (dot >= 0.15 || dist <= 1.75) && this.hasLos(px, pz, ex, ez)) {
          hitSomething = true;
          const fx = this.p2.x + 40;
          const fy = GROUND_Y - this.p2.y - 80;
          const sparkX = (px + ex) * 0.5;
          const sparkZ = (pz + ez) * 0.5;
          const sparkY = py + 2.3;
          const ignoreBlk = isBash || isRiposte || isPower;
          if (isRiposte) {
            this.p2.blocking = false;
            this.p2.guardHp = 0;
            this.p2.staggerT = Math.max(this.p2.staggerT || 0, 65);
            this.p1.stamina = Math.min(this.p1.maxStamina ?? 100, (this.p1.stamina ?? 0) + 22);
            this.mana = Math.min(this.manaMax, this.mana + 18);
            this.impactEvents.push({ x: sparkX, y: sparkY, z: sparkZ, color: '#fbbf24', kind: 'melee_clash', radius: 3.8 });
            this.spawnFloatingText(fx, fy - 48, t('engRiposteFloat'), '#fbbf24', 26);
          } else if (isBash) {
            this.p2.blocking = false;
            this.p2.guardHp = Math.max(0, (this.p2.guardHp ?? 0) - 60);
            this.p2.staggerT = Math.max(this.p2.staggerT || 0, 52);
            this.p2.castingT = 0;
            this.p2.precastTelegraphT = 0;
            Sound.meleeBashImpact(true, ex, ez);
            this.impactEvents.push({ x: sparkX, y: sparkY, z: sparkZ, color: '#fbbf24', kind: 'melee_clash', radius: 3.4 });
            this.spawnFloatingText(fx, fy - 42, t('engShieldBashFloat'), '#fbbf24', 24);
          } else {
            if ((this.p2.castingT || 0) > 0 || (this.p2.precastTelegraphT || 0) > 0 || isPower) {
              this.p2.castingT = 0;
              this.p2.precastTelegraphT = 0;
              this.p2.staggerT = Math.max(this.p2.staggerT || 0, isPower ? 42 : 30);
            }
            Sound.meleeBashImpact(isPower || kind === 'combo3', ex, ez);
            this.mana = Math.min(this.manaMax, this.mana + 10);
            this.impactEvents.push({ x: sparkX, y: sparkY, z: sparkZ, color: slashColor, kind: 'melee_clash', radius: 2.9 });
          }
          if (cardGear.element === 'poison' && this.p2.poison < 5) {
            this.p2.poison = Math.min(5, (this.p2.poison || 0) + 2);
          }
          this.dealDamageToEnemy(baseStrikeDmg, fx, fy, false, ignoreBlk);

          const pushLen = Math.max(0.1, dist);
          const effectiveKnock = cardGear.element === 'wind' ? knockDist * 1.2 : knockDist;
          const pDestX = ex + (dx / pushLen) * effectiveKnock;
          const pDestZ = ez + (dz / pushLen) * effectiveKnock;
          const bLim = Math.max(20, this.boundLimit() - 0.8);
          const pushed = this.resolveCol(pDestX, pDestZ, 1.25, bLim);
          const hitBoundary = Math.abs(pDestX) >= bLim - 0.4 || Math.abs(pDestZ) >= bLim - 0.4;
          this.p2.x3d = pushed.x;
          this.p2.z3d = pushed.z;
          this.p2.x = 510 + (pushed.x / 71) * 380;
          this.p2.z = (pushed.z / 71) * 380;
          if (knockDist >= 4.2 && (pushed.collided || hitBoundary) && this.p2.hp > 0) {
            const crushDmg = 18;
            this.p2.staggerT = Math.max(this.p2.staggerT || 0, 56);
            Sound.wallSlam(pushed.x, pushed.z);
            this.impactEvents.push({
              x: pushed.x,
              y: this.floorY(pushed.x, pushed.z) + 1.9,
              z: pushed.z,
              color: '#d6d3d1',
              kind: 'wall_slam',
              radius: 3.8
            });
            this.spawnFloatingText(fx, fy - 62, hitBoundary ? t('engSlamWallShort') : t('engSlamPillarShort'), '#fb923c', 24);
            this.dealDamageToEnemy(crushDmg, fx, fy, true, true);
          }
        }
      }

      if (hitSomething) {
        if (isMeleeCrit) Sound.crit();
        if (cardGear.element === 'wind') {
          this.p1.stamina = Math.min(this.p1.maxStamina ?? 100, (this.p1.stamina ?? 0) + 6);
        } else if (cardGear.element === 'arcane') {
          this.mana = Math.min(this.manaMax, this.mana + 5);
        }
        if (this.weaponStance === 'sword') {
          this.advanceStoryQuest('sword_mastery', 1);
        }
        this.hitstop = Math.max(this.hitstop, isRiposte || isPower ? 4 : isBash ? 3 : 2);
        this.shakeAmt = Math.max(this.shakeAmt, isRiposte || isPower ? 6.5 : isBash ? 5.5 : 3.4);
      } else if (this.p1.onGround) {
        const stepDist = isPower || isRiposte ? 1.35 : 0.72;
        const stepFwd = this.resolveCol(px + fwdX * stepDist, pz + fwdZ * stepDist, 1.15, this.boundLimit(), py);
        this.p1.x3d = stepFwd.x;
        this.p1.z3d = stepFwd.z;
        this.p1.x = 510 + (stepFwd.x / 71) * 380;
        this.p1.z = (stepFwd.z / 71) * 380;
      }
    } else if (this.p2 && Math.abs(this.p1.x - this.p2.x) < 120) {
      const fx = this.p2.x + 40;
      const fy = GROUND_Y - this.p2.y - 80;
      if (isBash || isRiposte) {
        this.p2.blocking = false;
        this.p2.staggerT = Math.max(this.p2.staggerT || 0, 52);
        Sound.meleeBashImpact();
      } else {
        Sound.meleeBashImpact();
        this.mana = Math.min(this.manaMax, this.mana + 8);
      }
      this.dealDamageToEnemy(baseStrikeDmg, fx, fy, false, isBash || isRiposte);
    }

    this.onStateChange?.();
  }

  public spawnEnemyProjectile(isCounter = false, angleOffsetRad = 0) {
    const e = this.p2;
    if (!e || !this.p1) return;
    const dir = this.p1.x >= e.x ? 1 : -1;
    const element = 'fire';
    const sp = SPELLS[element] || SPELLS.fire;
    e.facing = dir;
    const diff = this.getDiffTactics();
    const phaseDmgMult = e.isBoss ? ((e.phaseNum || 1) >= 3 ? 1.35 : (e.phaseNum || 1) === 2 ? 1.18 : 1.0) : 1.0;
    const dmg = Math.max(2, Math.round(WANDS[1].dmg * (e.evoMult || 1) * phaseDmgMult * sp.dmg * (diff.dmgMult || 1) * (isCounter ? 1.15 : 1)));
    const spd = 7.4 * sp.spd * diff.projSpeedMult * (isCounter ? 1.1 : 1);

    let vx = dir * spd;
    let vy = 0;
    let vz = 0;
    let startX = e.x + (this.is3DMode ? 20 * dir : 40 * dir);
    let startY = GROUND_Y - e.y - 100 + (Math.random() * 24 - 12);
    let startZ = e.z || 0;

    let pos3d: { x: number; y: number; z: number } | undefined;
    let vel3d: { x: number; y: number; z: number } | undefined;
    let originX3d: number | undefined;
    let originZ3d: number | undefined;
    let castDist3d = 0;

    if (this.is3DMode) {
      const e3dX = e.x3d ?? ((e.x - 510) / 380) * 71;
      const e3dZ = e.z3d ?? ((e.z || 0) / 380) * 71;
      originX3d = e3dX;
      originZ3d = e3dZ;
      const p3dX = this.p1.x3d ?? ((this.p1.x - 510) / 380) * 71;
      const p3dZ = this.p1.z3d ?? ((this.p1.z || 0) / 380) * 71;
      const eFloor = this.floorY(e3dX, e3dZ);
      const speed3d = 0.94 * sp.spd * diff.projSpeedMult * (isCounter ? 1.1 : 1);

      const rawDist3d = Math.hypot(p3dX - e3dX, p3dZ - e3dZ);
      castDist3d = rawDist3d;
      const flightFrames = Math.min(34, rawDist3d / Math.max(0.4, speed3d));
      const leadX = p3dX + this.playerVx3d * flightFrames * diff.leadAim;
      const leadZ = p3dZ + this.playerVz3d * flightFrames * diff.leadAim;
      const pFloor = this.floorY(leadX, leadZ);

      let dx3d = leadX - e3dX;
      let dz3d = leadZ - e3dZ;
      if (angleOffsetRad !== 0) {
        const c = Math.cos(angleOffsetRad);
        const s = Math.sin(angleOffsetRad);
        const rx = dx3d * c - dz3d * s;
        const rz = dx3d * s + dz3d * c;
        dx3d = rx;
        dz3d = rz;
      }
      const dist3d = Math.hypot(dx3d, dz3d);

      if (dist3d > 0.5) {
        const startY3d = Math.max(eFloor, (e.y || 0) * 0.08) + 3.2;
        const targetY3d = Math.max(pFloor, (this.p1.y || 0) * 0.10) + 3.55;
        const dy3d = targetY3d - startY3d;
        const len3d = Math.hypot(dx3d, dy3d, dz3d) || 1;
        pos3d = { x: e3dX + (dx3d / dist3d) * 2.0, y: startY3d, z: e3dZ + (dz3d / dist3d) * 2.0 };
        vel3d = {
          x: (dx3d / len3d) * speed3d,
          y: (dy3d / len3d) * speed3d,
          z: (dz3d / len3d) * speed3d
        };
        vx = (vel3d.x / 71) * 380;
        vy = -vel3d.y / 0.08;
        vz = (vel3d.z / 71) * 380;
        startX = 510 + (pos3d.x / 71) * 380;
        startZ = (pos3d.z / 71) * 380;
      }
    } else if (angleOffsetRad !== 0) {
      vy = Math.sin(angleOffsetRad) * spd;
      vx = Math.cos(angleOffsetRad) * dir * spd;
    }

    e.attackT = Math.max(e.attackT || 0, 18);
    e.castingT = Math.max(e.castingT || 0, 16);

    this.projectiles.push({
      id: this.nextProjId++,
      x: startX,
      y: startY,
      z: startZ,
      vx,
      vy,
      vz,
      owner: 2,
      dmg,
      element,
      life: 195,
      r: isCounter ? 15 : 13,
      pierce: false,
      slow: sp.slow || 0,
      poison: 0,
      knock: sp.knock || 0,
      hitEntities: null,
      pos3d,
      vel3d,
      originX3d,
      originZ3d
    });
    const castVol = this.is3DMode ? Math.max(0.18, 1 - castDist3d / 55) : 1;
    Sound.cast(element, castVol, originX3d, originZ3d);
    if (this.is3DMode && element === 'fire') {
      Sound.fireballWhoosh(originX3d, originZ3d);
    }
  }

  public usePotion(lvl: number) {
    const key = 'heal' + lvl;
    const cnt = this.save.bag.potions[key] || 0;
    if (cnt <= 0) {
      if (this.p1) this.spawnFloatingText(this.p1.x + 40, 350, t('engNoPotion'), '#f87171', 20);
      return;
    }
    this.save.bag.potions[key]--;
    const perkMods = calculatePerkModifiers(this.save.perks);
    const baseHeal = [25, 50, 100][lvl - 1] || 25;
    const healAmount = Math.round(baseHeal * perkMods.healBonus);
    this.addSchoolXP('restoration', 8);
    if (this.p1) {
      this.p1.hp = Math.min(this.p1.maxHp, this.p1.hp + healAmount);
      this.spawnFloatingText(this.p1.x + 40, 340, `+${healAmount} HP`, '#4ade80', 28);
      if (perkMods.respiteReset) {
        this.onResetDash?.();
        this.mana = Math.min(this.manaMax, this.mana + 12);
        this.spawnFloatingText(this.p1.x + 40, 310, t('engRespiteFloat'), '#34d399', 18);
      }
      this.spawnParticles(this.p1.x + 40, GROUND_Y - this.p1.y - 50, 20, {
        color: '#4ade80',
        spdMin: 2,
        spdMax: 6,
        up: 2,
        size: 4
      });
    }
    this.notifySave('potion_used');
    Sound.power();
    this.onStateChange?.();
  }

  public collectArenaPotionFlask(kind: 'health' | 'mana' | 'shield'): { collected: boolean; amount: number } {
    if (!this.p1 || this.p1.hp <= 0) return { collected: false, amount: 0 };

    if (kind === 'health') {
      if (this.p1.hp >= this.p1.maxHp) return { collected: false, amount: 0 };
      const perkMods = calculatePerkModifiers(this.save.perks);
      const instantHeal = Math.max(20, Math.round(this.p1.maxHp * 0.35 * perkMods.healBonus));
      this.p1.hp = Math.min(this.p1.maxHp, this.p1.hp + instantHeal);
      this.p1.potionHoTT = 264;
      this.p1.potionHoTTick = 0;
      this.p1.potionHoTAmt = Math.max(2, Math.round(this.p1.maxHp * 0.025 * perkMods.healBonus));
      this.addSchoolXP('restoration', 5);
      this.onKillFeed?.(t('engRedFlaskFeed', { heal: instantHeal }), '#f87171');
      this.onStateChange?.();
      return { collected: true, amount: instantHeal };
    }

    if (kind === 'mana') {
      if (this.mana >= this.manaMax) return { collected: false, amount: 0 };
      const addMana = 40;
      this.mana = Math.min(this.manaMax, this.mana + addMana);
      this.onStateChange?.();
      return { collected: true, amount: addMana };
    }

    const maxG = this.p1.maxGuardHp || 100;
    const isBroken = (this.p1.shieldBrokenT || 0) > 0;
    if ((this.p1.guardHp ?? maxG) >= maxG && !isBroken) return { collected: false, amount: 0 };
    const addG = Math.max(30, Math.round(maxG * 0.55));
    this.p1.guardHp = Math.min(maxG, (this.p1.guardHp ?? 0) + addG);
    this.p1.shieldBrokenT = 0;
    this.onStateChange?.();
    return { collected: true, amount: addG };
  }

  public claimAltarGrimoire(): boolean {
    if (!this.running || this.paused || !this.p1 || !hasStageAltar(this.castleStage) || this.altarGrimoireClaimedThisBattle) return false;

    this.altarGrimoireClaimedThisBattle = true;
    this.nearAltarGrimoire = false;

    const firstTime = !this.save.altarGrimoireClaimed;
    const canClaimScrollsAndXp = firstTime || this.save.lastAltarWinClaim !== this.save.totalWins;
    this.save.altarGrimoireClaimed = true;
    if (!this.save.ancientTomes) this.save.ancientTomes = {};
    this.save.ancientTomes.altar_grimoire = 1;

    if (!this.save.bag.scrolls) {
      this.save.bag.scrolls = { fire: 0, lightning: 0, necromancy: 0 };
    }
    if (canClaimScrollsAndXp) {
      this.save.lastAltarWinClaim = this.save.totalWins;
      this.save.bag.scrolls.fire = (this.save.bag.scrolls.fire || 0) + 1;
      this.save.bag.scrolls.lightning = (this.save.bag.scrolls.lightning || 0) + 1;
      this.save.bag.scrolls.necromancy = (this.save.bag.scrolls.necromancy || 0) + 1;
      this.addXP(35);
    }

    const bonus = LEVEL_BONUS(this.save.playerLevel || 1);
    const tomeMana = (this.save.ancientTomes?.mana_fountain ? 30 : 0) + 15;
    const ancientManaBonus = Math.max(0, ((this.save.skills?.ancientKnowledge || 1) - 1)) * 6;
    this.manaMax = (this.save.permManaMax || 100) + tomeMana + bonus.mana + ancientManaBonus;
    this.mana = Math.min(this.manaMax, this.mana + 25);

    this.impactEvents.push({
      x: ARENA_ALTAR_LECTERN.x,
      y: ARENA_ALTAR_LECTERN.baseY + 1.4,
      z: ARENA_ALTAR_LECTERN.z,
      color: '#fbbf24',
      kind: 'grimoire',
      radius: 7.5
    });

    Sound.grimoireClaim();
    this.shakeAmt = Math.max(this.shakeAmt, 5);
    this.spawnFloatingText(
      this.p1.x + 40,
      GROUND_Y - this.p1.y - 140,
      canClaimScrollsAndXp ? t('engGrimoireClaimedFloat') : t('engAltarBlessingFloat'),
      '#fbbf24',
      28
    );
    this.onKillFeed?.(
      firstTime
        ? t('engGrimoireFirstFeed')
        : canClaimScrollsAndXp
        ? t('engGrimoireAgainFeed')
        : t('engAltarBlessingFeed'),
      '#fbbf24'
    );
    this.advanceStoryQuest('altar_awakening', 1, true);

    this.notifySave('altar_grimoire');
    this.checkAchievements();
    this.onGrimoireClaimed?.(firstTime);
    this.onStateChange?.();
    return true;
  }

  public spawnNecromancySpirit() {
    if (!this.p1) return;
    const existing = this.summons.find(s => s.type === 'spirit');
    if (existing) {
      existing.hp = existing.maxHp;
      existing.phaseT = 20;
      return;
    }
    if (this.summons.length >= 3) {
      this.summons.shift();
    }
    const spiritCfg = {
      name: t('engNecroSpiritName'),
      icon: '👻',
      dmg: 5,
      hp: 32,
      color: '#c084fc',
      fly: true,
      ranged: true
    };
    this.summons.push({
      type: 'spirit',
      level: 2,
      cfg: spiritCfg,
      x: this.p1.x + 60,
      y: 230,
      baseY: 230,
      attackCd: 45,
      bobPhase: Math.random() * 6.28,
      facing: 1,
      hp: 64,
      maxHp: 64,
      phaseT: 30,
      attackT: 0,
      hurtT: 0
    });
  }

  public useElementalScroll(scrollId: ElementalScrollId): boolean {
    if (!this.running || this.paused || !this.p1 || this.winner !== null) return false;
    if (!this.save.bag.scrolls) {
      this.save.bag.scrolls = { fire: 0, lightning: 0, necromancy: 0 };
    }
    const count = this.save.bag.scrolls[scrollId] || 0;
    if (count <= 0) {
      this.spawnFloatingText(this.p1.x + 40, 350, t('engNoScroll'), '#f87171', 20);
      return false;
    }

    this.save.bag.scrolls[scrollId] = count - 1;
    const px = ((this.p1 as any).x3d as number) ?? -20;
    const pz = ((this.p1 as any).z3d as number) ?? 0;
    const pFloor = this.floorY(px, pz);
    const evo = this.playerEvo();
    const scrollInfo = getScrollInfo(scrollId);
    Sound.scrollCast(scrollId);
    this.p1.castingT = 26;
    this.shakeAmt = Math.max(this.shakeAmt, 10);

    if (scrollId === 'fire') {
      const dmgBase = 36 + evo * 7;
      this.impactEvents.push({
        x: px,
        y: pFloor + 1.0,
        z: pz,
        color: '#f97316',
        kind: 'barrel',
        radius: 13.5
      });
      this.spawnFloatingText(this.p1.x + 40, GROUND_Y - this.p1.y - 130, t('engScrollFireFloat'), '#f97316', 32);
      this.onKillFeed?.(t('engScrollFireFeed', { name: scrollInfo.name }), '#f97316');

      for (let i = this.enemyMinions.length - 1; i >= 0; i--) {
        const m = this.enemyMinions[i];
        const dist = Math.hypot(m.x3d - px, m.z3d - pz);
        if (dist <= 28) {
          const dmg = Math.round(dmgBase * (dist <= 16 ? 1.0 : 0.75));
          this.applyMinionDamage(m, dmg, {
            sourceLabel: '🔥',
            color: '#fb923c',
            bypassCapMult: 1.25,
            knockFromX: px,
            knockFromZ: pz
          });
        }
      }
      if (this.p2 && !this.p2.waitingInAmbush && this.p2.hp > 0 && this.p2.buffInvul <= 0) {
        const ex = ((this.p2 as any).x3d as number) ?? 26;
        const ez = ((this.p2 as any).z3d as number) ?? 0;
        if (Math.hypot(ex - px, ez - pz) <= 32) {
          this.dealDamageToEnemy(dmgBase, this.p2.x + 40, GROUND_Y - this.p2.y - 80, false);
        }
      }

      // 5 radial 3D fireballs bursting outward from the scroll
      const baseYaw = ((this.p1 as any).yaw as number) ?? 0;
      for (let k = 0; k < 5; k++) {
        const ang = baseYaw + (k - 2) * 0.28;
        const dirX = Math.sin(ang);
        const dirZ = Math.cos(ang);
        const spd3d = 1.45;
        const ox = px + dirX * 1.8;
        const oy = pFloor + 2.5;
        const oz = pz + dirZ * 1.8;
        this.projectiles.push({
          id: this.nextProjId++,
          x: 510 + (ox / 71) * 380,
          y: 520 - oy / 0.08,
          z: (oz / 71) * 380,
          vx: ((dirX * spd3d) / 71) * 380,
          vy: 0,
          vz: ((dirZ * spd3d) / 71) * 380,
          pos3d: { x: ox, y: oy, z: oz },
          vel3d: { x: dirX * spd3d, y: 0, z: dirZ * spd3d },
          owner: 1,
          dmg: Math.round(18 + evo * 3),
          element: 'fire',
          life: 140,
          r: 18,
          pierce: false,
          hitEntities: new Set<string>()
        });
      }
      this.addSchoolXP('destruction', 10);
    } else if (scrollId === 'lightning') {
      const dmgBase = 34 + evo * 6;
      this.mana = Math.min(this.manaMax, this.mana + 35);
      this.p1.buffSpeed = Math.max(this.p1.buffSpeed || 0, 240);
      this.impactEvents.push({
        x: px,
        y: pFloor + 1.0,
        z: pz,
        color: '#fde047',
        kind: 'telegraph',
        radius: 9.0
      });
      this.spawnFloatingText(this.p1.x + 40, GROUND_Y - this.p1.y - 130, t('engScrollLightFloat'), '#fde047', 30);
      this.onKillFeed?.(t('engScrollLightFeed', { name: scrollInfo.name }), '#fde047');

      for (let i = this.enemyMinions.length - 1; i >= 0; i--) {
        const m = this.enemyMinions[i];
        m.cd = Math.max(m.cd, 80);
        const mFloor = m.y3d ?? this.floorY(m.x3d, m.z3d);
        this.impactEvents.push({
          x: m.x3d,
          y: mFloor + 1.2,
          z: m.z3d,
          color: '#fde047',
          kind: 'telegraph',
          radius: 4.2
        });
        this.applyMinionDamage(m, dmgBase, {
          sourceLabel: '⚡',
          color: '#fde047',
          bypassCapMult: 1.25
        });
      }
      if (this.p2 && !this.p2.waitingInAmbush && this.p2.hp > 0 && this.p2.buffInvul <= 0) {
        const ex = ((this.p2 as any).x3d as number) ?? 26;
        const ez = ((this.p2 as any).z3d as number) ?? 0;
        this.p2.shocked = Math.max(this.p2.shocked || 0, 180);
        this.impactEvents.push({
          x: ex,
          y: this.floorY(ex, ez) + 1.5,
          z: ez,
          color: '#fde047',
          kind: 'telegraph',
          radius: 5.5
        });
        this.dealDamageToEnemy(dmgBase, this.p2.x + 40, GROUND_Y - this.p2.y - 80, false);
      }
      this.addSchoolXP('destruction', 10);
    } else if (scrollId === 'necromancy') {
      const dmgBase = 30 + evo * 5;
      const healAmt = 28;
      this.p1.hp = Math.min(this.p1.maxHp, this.p1.hp + healAmt);
      this.spawnNecromancySpirit();
      this.impactEvents.push({
        x: px,
        y: pFloor + 1.1,
        z: pz,
        color: '#a855f7',
        kind: 'telegraph',
        radius: 8.5
      });
      this.spawnFloatingText(this.p1.x + 40, GROUND_Y - this.p1.y - 130, t('engScrollNecroFloat', { heal: healAmt }), '#c084fc', 30);
      this.onKillFeed?.(t('engScrollNecroFeed', { name: scrollInfo.name, heal: healAmt }), '#c084fc');

      for (let i = this.enemyMinions.length - 1; i >= 0; i--) {
        const m = this.enemyMinions[i];
        const mFloor = m.y3d ?? this.floorY(m.x3d, m.z3d);
        this.impactEvents.push({
          x: m.x3d,
          y: mFloor + 1.1,
          z: m.z3d,
          color: '#a855f7',
          kind: 'telegraph',
          radius: 3.8
        });
        this.applyMinionDamage(m, dmgBase, {
          sourceLabel: '💀',
          color: '#c084fc',
          bypassCapMult: 1.2
        });
      }
      if (this.p2 && !this.p2.waitingInAmbush && this.p2.hp > 0 && this.p2.buffInvul <= 0) {
        const ex = ((this.p2 as any).x3d as number) ?? 26;
        const ez = ((this.p2 as any).z3d as number) ?? 0;
        this.impactEvents.push({
          x: ex,
          y: this.floorY(ex, ez) + 1.4,
          z: ez,
          color: '#a855f7',
          kind: 'telegraph',
          radius: 5.0
        });
        this.dealDamageToEnemy(dmgBase, this.p2.x + 40, GROUND_Y - this.p2.y - 80, false);
      }
      this.addSchoolXP('conjuration', 12);
    }

    this.notifySave('scroll_used');
    this.onStateChange?.();
    return true;
  }

  public selectSpell(el: string) {
    if (!SPELLS[el]) return;
    if (!this.save.unlocked.spells[el] && (el === 'fire' || el === 'ice')) {
      this.save.unlocked.spells[el] = true;
    }
    if (!this.save.unlocked.spells[el]) return;
    this.save.activeSpell = el;
    this.notifySave('select_spell');
    Sound.power();
    this.onKillFeed?.(t('engElementFeed', { name: getSpellName(el) }), SPELLS[el].c2);
    this.onStateChange?.();
  }

  public cycleSpell(dir: number) {
    // Ensure basic starter spells (Fire & Ice) are always in rotation
    ['fire', 'ice'].forEach(k => {
      if (!this.save.unlocked.spells[k]) this.save.unlocked.spells[k] = true;
    });
    const list = Object.keys(SPELLS).filter(k => this.save.unlocked.spells[k]);
    if (!list.length) return;
    let idx = list.indexOf(this.save.activeSpell);
    if (idx < 0) idx = 0;
    idx = (idx + dir + list.length) % list.length;
    this.selectSpell(list[idx]);
  }

  public spawnSummon(type: string) {
    const cfg = PETS[type];
    if (!cfg || !this.p1) return;
    const level = this.save.pets[type] || 1;
    if (level < 1) return;
    const existing = this.summons.find(s => s.type === type);
    if (existing) {
      existing.level = level;
      existing.cfg = cfg;
      return;
    }
    if (this.summons.length >= 3) {
      const removed = this.summons.shift();
      if (removed) {
        this.spawnParticles(removed.x, GROUND_Y - removed.y, 15, {
          color: removed.cfg.color,
          spdMin: 3,
          spdMax: 8
        });
      }
    }
    const pet: SummonPet = {
      type,
      level,
      cfg,
      x: this.p1.x + (cfg.fly ? 60 : 40),
      y: cfg.fly ? 240 : 0,
      baseY: cfg.fly ? 240 : 0,
      attackCd: 60,
      bobPhase: Math.random() * 6.28,
      facing: 1,
      hp: cfg.hp * level,
      maxHp: cfg.hp * level,
      phaseT: 60,
      attackT: 0,
      hurtT: 0
    };
    this.summons.push(pet);
    Sound.pet();
    this.spawnParticles(pet.x, 500, 20, { color: cfg.color, spdMin: 2, spdMax: 6, up: 2, size: 4 });
  }

  public spawnParticles(
    x: number,
    y: number,
    count: number,
    opts: {
      angle?: number;
      spdMin?: number;
      spdMax?: number;
      up?: number;
      life?: number;
      size?: number;
      color?: string;
      color2?: string;
      gravity?: number;
    } = {}
  ) {
    const cap = Math.min(count, 200 - this.particles.length);
    for (let i = 0; i < cap; i++) {
      const a = opts.angle != null ? opts.angle + (Math.random() * 1.2 - 0.6) : Math.random() * 6.28;
      const spd = (opts.spdMin || 1) + Math.random() * ((opts.spdMax || 6) - (opts.spdMin || 1));
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - (opts.up || 0),
        life: opts.life || Math.round(30 + Math.random() * 30),
        maxLife: opts.life || 60,
        size: opts.size || 2 + Math.random() * 4,
        color: i % 2 === 0 ? opts.color || '#fbbf24' : opts.color2 || opts.color || '#fbbf24',
        gravity: opts.gravity != null ? opts.gravity : 0.12
      });
    }
  }

  public spawnFloatingText(x: number, y: number, text: string, color = '#fbbf24', size = 26) {
    this.floatingTexts.push({ x, y, text, color, size, life: 70, maxLife: 70 });
  }

  public trackQuest(id: string, amount: number) {
    if (!this.save.dailyQuests.quests) return;
    const q = this.save.dailyQuests.quests.find(x => x.id === id);
    if (!q || q.prog >= q.target) return;
    q.prog = Math.min(q.target, q.prog + amount);
    this.notifySave('quest_progress');
    this.onStateChange?.();
  }

  public checkAchievements() {
    ACHIEVEMENTS.forEach(a => {
      if (this.save.achievements[a.id]) return;
      try {
        if (a.check(this.save)) {
          this.save.achievements[a.id] = true;
          this.save.coins += a.reward;
          this.notifySave('achievement');
          Sound.level();
          this.onAchievement?.(a);
        }
      } catch {}
    });
  }

  public update(dt: number) {
    if (!this.running || this.paused || !this.p1 || !this.p2) return;
    this.time += dt;

    if (this.p1.castingT > 0) this.p1.castingT--;
    if (this.p1.attackT > 0) this.p1.attackT--;
    if ((this.p1.meleeT || 0) > 0) this.p1.meleeT = (this.p1.meleeT || 0) - 1;
    if ((this.p1.meleeComboResetT || 0) > 0) {
      this.p1.meleeComboResetT = (this.p1.meleeComboResetT || 0) - 1;
      if (this.p1.meleeComboResetT === 0) this.p1.meleeComboStep = 0;
    }
    if ((this.p1.riposteWindowT || 0) > 0) {
      this.p1.riposteWindowT = (this.p1.riposteWindowT || 0) - 1;
      if (this.p1.riposteWindowT === 0) this.onStateChange?.();
    }
    if ((this.p1.exhaustedT || 0) > 0) this.p1.exhaustedT = (this.p1.exhaustedT || 0) - 1;
    if (this.p1.hurtT > 0) this.p1.hurtT--;
    if (this.p2.hurtT > 0) this.p2.hurtT--;
    if (this.p2.castingT > 0) this.p2.castingT--;

    // Stamina regeneration (idle shield block never drains stamina and still recovers slowly so >15s heal works!)
    if ((this.p1.staminaRegenDelayT || 0) > 0) {
      this.p1.staminaRegenDelayT = (this.p1.staminaRegenDelayT || 0) - 1;
    } else if ((this.p1.stamina ?? 100) < (this.p1.maxStamina ?? 100)) {
      const stamRate = this.p1.blocking ? 0.25 : 0.44;
      this.p1.stamina = Math.min(this.p1.maxStamina ?? 100, (this.p1.stamina ?? 0) + stamRate);
    }
    if (Math.floor(this.time) % 8 === 0 && (this.p1.stamina ?? 100) < (this.p1.maxStamina ?? 100)) {
      this.onStateChange?.();
    }

    if ((this.p1.shieldBrokenT || 0) > 0) {
      this.p1.shieldBrokenT = (this.p1.shieldBrokenT || 0) - 1;
    }
    const prevBlocking = this.p1.blocking;
    const canBlock = (this.p1.shieldBrokenT || 0) <= 0 && (this.p1.guardHp ?? 1) > 0;
    this.p1.blocking = this.keys.block && this.p1.onGround && canBlock;
    if (this.p1.blocking) {
      if (!prevBlocking) {
        this.p1.blockTimer = 0;
        this.p1.shieldHealTick = 0;
      } else {
        this.p1.blockTimer = (this.p1.blockTimer || 0) + 1;
      }
      if (this.p1.blockTimer === 900 && this.p1.hp > 0 && this.p1.hp < this.p1.maxHp) {
        this.spawnFloatingText(this.p1.x + 40, GROUND_Y - this.p1.y - 130, t('engShieldBastionFloat'), '#4ade80', 22);
        this.onKillFeed?.(t('engShieldBastionFeed'), '#4ade80');
        Sound.tone(523, 0.08, 'sine', 0.1);
        Sound.tone(659, 0.1, 'sine', 0.1);
        this.onStateChange?.();
      }
      if ((this.p1.blockTimer || 0) >= 900 && this.p1.hp > 0 && this.p1.hp < this.p1.maxHp) {
        this.p1.shieldHealTick = (this.p1.shieldHealTick || 0) + 1;
        if (this.p1.shieldHealTick >= 24) {
          this.p1.shieldHealTick = 0;
          const prevHp = this.p1.hp;
          this.p1.hp = Math.min(this.p1.maxHp, this.p1.hp + 2);
          const healed = Math.round(this.p1.hp - prevHp);
          if (healed > 0) {
            this.spawnParticles(this.p1.x + 40, GROUND_Y - this.p1.y - 70, 5, {
              color: '#4ade80',
              color2: '#fef08a',
              spdMin: 1,
              spdMax: 3.5,
              up: 2.5,
              size: 4
            });
            this.spawnFloatingText(this.p1.x + 40 + (Math.random() * 24 - 12), GROUND_Y - this.p1.y - 105, `+${healed} 💚`, '#4ade80', 18);
            if (this.is3DMode) {
              const hx = ((this.p1 as any).x3d as number) ?? -20;
              const hz = ((this.p1 as any).z3d as number) ?? 0;
              this.impactEvents.push({
                x: hx,
                y: this.floorY(hx, hz) + 0.8,
                z: hz,
                color: '#4ade80',
                kind: 'heal_tick',
                radius: 2.6
              });
            }
          }
        }
      } else {
        this.p1.shieldHealTick = 0;
      }
      if (this.p1.blockTimer % 30 === 0) {
        this.onStateChange?.();
      }
      this.p1.shieldRegenDelayT = 26;
      this.p1.ducking = false;
      this.p1.walkT = 0;
    } else {
      if (prevBlocking) this.onStateChange?.();
      this.p1.blockTimer = 0;
      this.p1.shieldHealTick = 0;
      if ((this.p1.shieldRegenDelayT || 0) > 0) {
        this.p1.shieldRegenDelayT = (this.p1.shieldRegenDelayT || 0) - 1;
      } else if (this.p1.maxGuardHp && (this.p1.guardHp ?? this.p1.maxGuardHp) < this.p1.maxGuardHp) {
        const regenStep = this.p1.maxGuardHp * ((this.p1.shieldBrokenT || 0) > 0 ? 0.011 : 0.0085);
        this.p1.guardHp = Math.min(this.p1.maxGuardHp, (this.p1.guardHp ?? 0) + regenStep);
      }
      this.p1.ducking = this.keys.duck && this.p1.onGround;
      const duckSlow = this.p1.ducking ? 0.5 : 1;
      const perkModsMove = calculatePerkModifiers(this.save.perks);
      const sp = 5 * this.armorSpeed() * perkModsMove.speedMult * (this.p1.buffSpeed > 0 ? 1.55 : 1) * duckSlow;
      let walking = false;

      // In 3D mode, position is updated relative to camera orientation in threeBattleScene
      if (!this.is3DMode) {
        const ax = Math.abs(this.keys.analogMoveX) > 0.12 ? this.keys.analogMoveX : 0;
        const ay = Math.abs(this.keys.analogMoveY) > 0.12 ? this.keys.analogMoveY : 0;
        const moveHoriz = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0) + ax;
        const moveDepth = (this.keys.backward ? 1 : 0) - (this.keys.forward ? 1 : 0) - ay;

        if (moveHoriz !== 0) {
          const cx = Math.max(-1, Math.min(1, moveHoriz));
          this.p1.x = Math.max(20, Math.min(880, this.p1.x + cx * sp));
          walking = true;
        }
        if (moveDepth !== 0) {
          const cz = Math.max(-1, Math.min(1, moveDepth));
          this.p1.z = Math.max(-180, Math.min(180, (this.p1.z || 0) + cz * sp * 0.8));
          walking = true;
        }
        this.p1.walkT = walking ? this.p1.walkT + 1 : 0;
      }
    }
    if (!this.is3DMode) {
      this.p1.facing = this.p2.x >= this.p1.x ? 1 : -1;
    }

    // Enemy 3D depth tracking (for 2D pseudo-3D)
    if (!this.is3DMode && this.p2 && this.p1) {
      if (this.p2.z === undefined) this.p2.z = 0;
      const targetZ = this.p1.z || 0;
      this.p2.z += (targetZ - this.p2.z) * 0.04;
    }

    const p1Floor2d = this.is3DMode
      ? this.floorY(((this.p1 as any).x3d as number) ?? 0, ((this.p1 as any).z3d as number) ?? 56) / 0.10
      : 0;

    // Jumping & Stepped Altar Floor Physics - player
    if (!this.p1.onGround) {
      const isHoldingJump = Boolean(this.keys.jump);

      if (this.p1.vy > 0) {
        const apexHang = this.p1.vy < 7 ? 0.68 : 1.0;
        this.p1.vy -= 1.05 * apexHang;
        (this.p1 as any).isGliding = false;
      } else {
        if (isHoldingJump) {
          (this.p1 as any).isGliding = true;
          this.p1.vy -= 0.35;
          this.p1.vy = Math.max(this.p1.vy, -4.5);

          if (Math.random() < 0.28) {
            this.spawnParticles(this.p1.x + 40, GROUND_Y - this.p1.y, 2, {
              color: '#38bdf8',
              color2: '#e0f2fe',
              spdMin: 0.5,
              spdMax: 2,
              up: -1,
              size: 3,
              life: 25
            });
          }
        } else {
          (this.p1 as any).isGliding = false;
          this.p1.vy -= 0.95;
          this.p1.vy = Math.max(this.p1.vy, -13);
        }
      }

      this.p1.y += this.p1.vy;

      if (this.p1.y <= p1Floor2d) {
        this.p1.y = p1Floor2d;
        this.p1.vy = 0;
        this.p1.onGround = true;
        (this.p1 as any).isGliding = false;
        this.spawnParticles(this.p1.x + 40, GROUND_Y - p1Floor2d, 14, {
          color: '#38bdf8',
          color2: '#e0f2fe',
          spdMin: 2,
          spdMax: 6,
          size: 3.5,
          up: 3
        });
        this.shakeAmt = Math.max(this.shakeAmt, 1.2);
        Sound.land();
      }
    } else {
      // Smooth stair/ramp climb & true gravity drop off high balconies/ledges
      const dyStep = p1Floor2d - this.p1.y;
      if (dyStep < -12) {
        this.p1.onGround = false;
        this.p1.vy = -1.6;
      } else if (Math.abs(dyStep) < 0.15) {
        this.p1.y = p1Floor2d;
      } else if (dyStep > 0) {
        this.p1.y += dyStep * 0.44;
      } else {
        this.p1.y = Math.max(p1Floor2d, this.p1.y - 2.4);
      }
    }

    const p2Floor2d = this.is3DMode
      ? this.floorY(((this.p2 as any).x3d as number) ?? 26, ((this.p2 as any).z3d as number) ?? 0) / 0.08
      : 0;

    // Jumping & Stepped Altar Physics - enemy
    if (!this.p2.onGround) {
      this.p2.vy -= 1.1;
      this.p2.y += this.p2.vy;
      if (this.p2.y <= p2Floor2d) {
        this.p2.y = p2Floor2d;
        this.p2.vy = 0;
        this.p2.onGround = true;
      }
    } else {
      this.p2.y += (p2Floor2d - this.p2.y) * 0.35;
    }

    if (this.p1.cd > 0) this.p1.cd--;
    if (this.p2.cd > 0) this.p2.cd--;
    if (this.p1.buffSpeed > 0) this.p1.buffSpeed--;
    if (this.p1.buffInvul > 0) this.p1.buffInvul--;
    if ((this.p1.buffFireDmg || 0) > 0) this.p1.buffFireDmg = (this.p1.buffFireDmg || 0) - 1;
    if (this.p2.buffInvul > 0) this.p2.buffInvul--;

    if (this.hasDoubleWand) {
      this.doubleWandT--;
      if (this.doubleWandT <= 0) this.hasDoubleWand = false;
    }

    const regenSkillLv = Math.max(0, (this.save.skills?.regeneration || 1) - 1);
    if (this.enlightenmentT > 0) {
      this.enlightenmentT = Math.max(0, this.enlightenmentT - dt / 60);
    }

    const isEasy = (this.save.difficulty || 'normal') === 'easy';
    const fountainMult = this.save.ancientTomes?.mana_fountain ? 1.4 : 1.0;
    const manaRegen = (isEasy ? 0.65 : 0.35) * fountainMult * (1 + regenSkillLv * 0.14);
    this.mana = Math.min(this.manaMax, this.mana + manaRegen);

    // Passive Gentle Healing on Easy Mode or Regeneration LP skill
    if (this.p1 && this.p1.hp > 0 && this.p1.hp < this.p1.maxHp && (isEasy || regenSkillLv > 0) && (this.p1.hurtT || 0) <= 0) {
      this.p1.healTick = (this.p1.healTick || 0) + 1;
      const interval = Math.max(36, 92 - regenSkillLv * 11);
      if (this.p1.healTick >= interval) {
        this.p1.healTick = 0;
        this.p1.hp = Math.min(this.p1.maxHp, this.p1.hp + (regenSkillLv >= 3 ? 2 : 1));
      }
    }

    // Skyrim Restoration Perk: Regeneration (+2 HP every 60 frames)
    if (this.save.perks?.resto_regeneration && this.p1 && this.p1.hp > 0 && this.p1.hp < this.p1.maxHp) {
      if (Math.floor(this.time) % 60 === 0) {
        this.p1.hp = Math.min(this.p1.maxHp, this.p1.hp + 2);
      }
    }

    // Smooth Post-Flask Regeneration after picking up a red HP bottle
    if ((this.p1.potionHoTT || 0) > 0 && this.p1.hp > 0) {
      this.p1.potionHoTT = (this.p1.potionHoTT || 0) - 1;
      if (this.p1.hp < this.p1.maxHp) {
        this.p1.potionHoTTick = (this.p1.potionHoTTick || 0) + 1;
        if (this.p1.potionHoTTick >= 24) {
          this.p1.potionHoTTick = 0;
          const step = Math.max(2, this.p1.potionHoTAmt || 3);
          const prevHp = this.p1.hp;
          this.p1.hp = Math.min(this.p1.maxHp, this.p1.hp + step);
          const actual = Math.round(this.p1.hp - prevHp);
          if (actual > 0) {
            this.spawnParticles(this.p1.x + 40, GROUND_Y - this.p1.y - 75, 4, {
              color: '#f87171',
              color2: '#4ade80',
              spdMin: 1,
              spdMax: 3,
              up: 2.2,
              size: 3.5
            });
            this.spawnFloatingText(this.p1.x + 40 + (Math.random() * 20 - 10), GROUND_Y - this.p1.y - 105, `+${actual} 💚`, '#4ade80', 17);
            if (this.is3DMode) {
              const hx = ((this.p1 as any).x3d as number) ?? -20;
              const hz = ((this.p1 as any).z3d as number) ?? 0;
              this.impactEvents.push({
                x: hx,
                y: this.floorY(hx, hz) + 0.8,
                z: hz,
                color: '#4ade80',
                kind: 'heal_tick',
                radius: 2.4
              });
            }
          }
          this.onStateChange?.();
        }
      }
      if (this.p1.potionHoTT === 0) {
        this.p1.potionHoTTick = 0;
        this.onStateChange?.();
      }
    }

    // Player poison disabled so HP never drains silently while standing still
    if (this.p1.poison > 0) {
      this.p1.poison = 0;
      this.p1.poisonTick = 0;
    }

    // Enemy poison
    if (this.p2 && !this.p2.waitingInAmbush && this.p2.hp > 0 && this.p2.poison > 0 && this.p2.buffInvul <= 0) {
      this.p2.poisonTick = (this.p2.poisonTick || 0) + 1;
      if (this.p2.poisonTick >= 60) {
        this.p2.poisonTick = 0;
        this.p2.poison--;
        this.dealDamageToEnemy(1, this.p2.x + Math.random() * 100, GROUND_Y - this.p2.y - 80, true, true);
        this.spawnParticles(this.p2.x + 40, GROUND_Y - this.p2.y - 60, 3, {
          color: '#84cc16',
          spdMin: 1,
          spdMax: 3,
          up: 2,
          size: 4
        });
      }
    }

    if (this.is3DMode && this.p1) {
      const curPx = this.p1.x3d ?? -20;
      const curPz = this.p1.z3d ?? 0;
      this.playerVx3d = Math.max(-0.9, Math.min(0.9, curPx - this.prevPlayerX3d));
      this.playerVz3d = Math.max(-0.9, Math.min(0.9, curPz - this.prevPlayerZ3d));
      this.prevPlayerX3d = curPx;
      this.prevPlayerZ3d = curPz;
    }

    if (this.p1.slow > 0) this.p1.slow--;
    if (this.p1.parrySuccess && this.p1.parrySuccess > 0) this.p1.parrySuccess--;
    if (this.p2.shocked && this.p2.shocked > 0) this.p2.shocked--;
    this.updateCataclysm();

    this.updateAI();
    this.updateEnemyMinions();
    this.updateArenaHazards();
    this.updateProjectiles();
    this.updateSummons();
    this.updateLoot();
    this.updateParticles();
    this.updateFloatingTexts();

    if (this.is3DMode && this.p1) {
      const px = ((this.p1 as any).x3d as number) ?? -20;
      const pz = ((this.p1 as any).z3d as number) ?? 0;

      const curZone = getZoneAt(px, pz, this.castleStage);
      if (curZone.id !== this.activeZoneId) {
        this.activeZoneId = curZone.id;
        if (curZone.id === 'water') {
          this.advanceStoryQuest('water_sanctuary', 1, true);
        }
        this.onStateChange?.();
      }
      const inHealingWater =
        this.castleStage >= 5 && (curZone.isWater || isPointInFreeWorldRiver(px, pz));
      if (inHealingWater && this.p1.hp > 0) {
        this.waterHealTick++;
        if (this.waterHealTick >= 26) {
          this.waterHealTick = 0;
          const needHeal = this.p1.hp < this.p1.maxHp || this.mana < this.manaMax;
          if (this.p1.hp < this.p1.maxHp) this.p1.hp = Math.min(this.p1.maxHp, this.p1.hp + 2);
          this.mana = Math.min(this.manaMax, this.mana + 3);
          this.p1.stamina = Math.min(this.p1.maxStamina ?? 100, (this.p1.stamina ?? 0) + 4);
          if (needHeal) {
            this.impactEvents.push({
              x: px,
              y: this.floorY(px, pz) + 0.35,
              z: pz,
              color: '#38bdf8',
              kind: 'water_heal',
              radius: 2.8
            });
          }
        }
      } else {
        this.waterHealTick = 0;
      }

      for (let i = this.groundDrops.length - 1; i >= 0; i--) {
        const dr = this.groundDrops[i];
        dr.age = (dr.age || 0) + dt;
        const stillFlying = (dr.popHeight || 0) > 0 && (dr.age || 0) < 0.72;
        if (!stillFlying && Math.hypot(dr.x - px, dr.z - pz) <= 2.35) {
          this.collectGroundDrop(dr);
        }
      }

      const near =
        hasStageAltar(this.castleStage) &&
        !this.altarGrimoireClaimedThisBattle &&
        this.winner === null &&
        Math.hypot(px - ARENA_ALTAR_LECTERN.x, pz - ARENA_ALTAR_LECTERN.z) <= ARENA_ALTAR_LECTERN.interactRadius;
      if (near !== this.nearAltarGrimoire) {
        this.nearAltarGrimoire = near;
        this.onStateChange?.();
      }
      this.revealExploredAround(px, pz);
      this.updateLootableInteractables(px, pz);
    }

    const isNight = TIME_OF_DAY_MODIFIERS[this.save.timeOfDay || 'day'].isNight;
    this.critters.update(isNight);

    if (this.loot.length > 0) {
      this.loot.length = 0;
    }

    this.dropCooldown--;
    if (this.dropCooldown <= 0 && !this.hasDoubleWand) {
      this.dropCooldown = 2000 + Math.random() * 1000;
      if (Math.random() < 0.3) {
        this.hasDoubleWand = true;
        this.doubleWandT = 1500;
        this.spawnFloatingText(this.p1.x + 40, 340, t('engDoubleSalvoFloat'), '#c084fc', 26);
        this.onKillFeed?.(t('engDoubleSalvoFeed'), '#c084fc');
        Sound.power();
      }
    }

    if (this.comboT > 0) {
      this.comboT--;
      if (this.comboT === 0) {
        this.combo = 0;
      }
    }

    this.weatherT++;
    if (this.weatherT > 1800) {
      this.weatherT = 0;
      this.cycleWeather();
    }

    if (this.shakeAmt > 0) this.shakeAmt *= 0.85;
    if (this.shakeAmt < 0.2) this.shakeAmt = 0;
  }

  private cycleWeather() {
    const cur = WEATHERS.findIndex((w: { id: string }) => w.id === this.weather);
    let next = Math.floor(Math.random() * WEATHERS.length);
    if (next === cur) next = (next + 1) % WEATHERS.length;
    this.weather = WEATHERS[next].id;
    this.onStateChange?.();
  }

  private updateAI() {
    const ai = this.p2;
    const me = this.p1;
    if (!ai || !me || ai.waitingInAmbush) return;

    if ((ai.threatT || 0) > 0) {
      ai.threatT = (ai.threatT || 0) - 1;
      ai.facing = me.x < ai.x ? -1 : 1;
      ai.isMoving3d = false;
      return;
    }

    const tactics = this.getDiffTactics();
    const hpPct = ai.hp / ai.maxHp;
    let phase: 'normal' | 'aggressive' | 'desperate' = 'normal';
    if (hpPct < 0.35) phase = 'desperate';
    else if (hpPct < 0.68) phase = 'aggressive';
    ai.phase = phase;

    const speedMult = phase === 'desperate' ? 1.42 : phase === 'aggressive' ? 1.2 : 1.0;
    const shotMult = phase === 'desperate' ? 1.95 : phase === 'aggressive' ? 1.45 : 1.0;
    const phaseAggro = phase === 'desperate' ? 0.14 : phase === 'aggressive' ? 0.08 : 0;

    if ((ai.staggerT || 0) > 0) {
      ai.staggerT = (ai.staggerT || 0) - 1;
      ai.blocking = false;
      ai.isMoving3d = false;
      ai.healChannelT = 0;
      ai.precastTelegraphT = 0;
      ai.repulseTelegraphT = 0;
      ai.retreatT = 0;
      if (ai.aiTacticState === 'healing' || ai.aiTacticState === 'retreating' || ai.aiTacticState === 'peeking' || ai.aiTacticState === 'in_cover') {
        ai.aiTacticState = 'engage';
      }
      if (ai.staggerT === 0 && ai.maxGuardHp) {
        ai.guardHp = Math.round(ai.maxGuardHp * 0.78);
      }
      return;
    }

    if ((ai.counterCd || 0) > 0) ai.counterCd = (ai.counterCd || 0) - 1;
    if ((ai.dodgeT || 0) > 0) ai.dodgeT = (ai.dodgeT || 0) - 1;
    if ((ai.aiDodge || 0) > 0) {
      ai.aiDodge = (ai.aiDodge || 0) - 1;
      if (ai.aiDodge === 0 && (ai.doubleDodgeLeft || 0) <= 0) {
        ai.doubleDodgeLeft = 1;
      }
    }
    if ((ai.repulseCd || 0) > 0) ai.repulseCd = (ai.repulseCd || 0) - 1;
    if ((ai.peekTimer || 0) > 0) ai.peekTimer = (ai.peekTimer || 0) - 1;
    if ((ai.tacticCd || 0) > 0) ai.tacticCd = (ai.tacticCd || 0) - 1;
    if ((ai.retreatT || 0) > 0) ai.retreatT = (ai.retreatT || 0) - 1;
    if ((ai.shieldPressure || 0) > 0 && Math.floor(this.time) % 75 === 0) {
      ai.shieldPressure = Math.max(0, (ai.shieldPressure || 0) - 1);
    }
    if (ai.slow > 0) ai.slow--;
    if ((ai.charm || 0) > 0) ai.charm = (ai.charm || 0) - 1;
    const charmFactor = (ai.charm || 0) > 0 ? 0.5 : 1;

    if (ai.blocking) {
      ai.aiBlockT = (ai.aiBlockT || 0) - 1;
      if (ai.aiBlockT <= 0) ai.blocking = false;
    } else if (ai.maxGuardHp && (ai.guardHp ?? ai.maxGuardHp) < ai.maxGuardHp) {
      ai.guardHp = Math.min(ai.maxGuardHp, (ai.guardHp ?? 0) + 0.2 * tactics.aiSpeed);
    }

    ai.aiThink = (ai.aiThink || 0) - 1;
    if (ai.aiThink <= 0) {
      ai.aiThink = 28 + Math.random() * 24;
      ai.aiManeuver = Math.random() < 0.5 ? -1 : 1;
    }

    if (this.is3DMode) {
      const px = me.x3d ?? -20;
      const pz = me.z3d ?? 0;
      const ex = ai.x3d ?? 26;
      const ez = ai.z3d ?? 0;
      const dx = px - ex;
      const dz = pz - ez;
      const dist3d = Math.hypot(dx, dz) || 0.01;
      const dirX = dx / dist3d;
      const dirZ = dz / dist3d;
      ai.yaw = Math.atan2(dx, dz);
      ai.facing = px >= ex ? 1 : -1;

      // A. Telegraphed Counter-Barrage countdown (333ms player parry/dash window)
      if ((ai.precastTelegraphT || 0) > 0) {
        ai.precastTelegraphT = (ai.precastTelegraphT || 0) - 1;
        ai.castingT = Math.max(ai.castingT || 0, 8);
        if (ai.precastTelegraphT === 1) {
          this.spawnEnemyProjectile(true, 0);
          if ((ai.precastCount || 1) >= 2) {
            this.spawnEnemyProjectile(true, 0.16);
          }
          if ((ai.precastCount || 1) >= 3) {
            this.spawnEnemyProjectile(true, -0.16);
          }
        }
      }

      // B. Tactical Retreat to Cover when pressured or crowded (no invisible AoE wave damage)
      if ((ai.repulseTelegraphT || 0) > 0) {
        ai.repulseTelegraphT = 0;
      } else if (
        (ai.repulseCd || 0) <= 0 &&
        !ai.healChannelT &&
        ((ai.shieldPressure || 0) >= tactics.repulseThreshold || (dist3d < 7.6 && (ai.blocking || hpPct < 0.65)))
      ) {
        ai.repulseCd = Math.max(170, Math.round(250 / tactics.aiSpeed));
        ai.shieldPressure = 0;
        ai.blocking = false;
        const cov = findBestCoverPoint(ex, ez, px, pz, (ai.aiManeuver as 1 | -1) || 1, this.castleStage, this.openedSecretIds);
        if (cov) {
          ai.coverTarget = cov;
          ai.aiTacticState = 'seeking_cover';
        }
        const hopSide = Math.random() < 0.5 ? 1 : -1;
        const safeD = dist3d > 0.01 ? dist3d : 1;
        const hopSpd = 0.68 + tactics.aiSpeed * 0.16;
        ai.dodgeVx = (-(pz - ez) / safeD * hopSide * 0.72 - (px - ex) / safeD * 0.68) * hopSpd;
        ai.dodgeVz = ((px - ex) / safeD * hopSide * 0.72 - (pz - ez) / safeD * 0.68) * hopSpd;
        ai.dodgeT = 12;
      }

      // C. Trigger Tactical Retreat to Cover when wounded
      if (
        hpPct < 0.48 &&
        (ai.healChargesLeft || 0) > 0 &&
        ai.aiTacticState !== 'seeking_cover' &&
        ai.aiTacticState !== 'healing' &&
        ai.aiTacticState !== 'in_cover'
      ) {
        const cov = findBestCoverPoint(ex, ez, px, pz, (ai.aiManeuver as 1 | -1) || 1, this.castleStage, this.openedSecretIds);
        if (cov) {
          ai.coverTarget = cov;
          ai.aiTacticState = 'seeking_cover';
          const fx = 510 + (ex / 71) * 380;
          this.spawnFloatingText(fx, GROUND_Y - 125, t('engSeekCoverFloat'), '#38bdf8', 20);
          this.onKillFeed?.(t('engRetreatPillarFeed', { name: this.currentEnemyTypeName || t('engMageDefaultShort') }), '#38bdf8');
        }
      } else if (
        (ai.tacticCd || 0) <= 0 &&
        ai.aiTacticState === 'engage' &&
        !ai.blocking &&
        (ai.dodgeT || 0) <= 0 &&
        (ai.healChannelT || 0) <= 0
      ) {
        // Periodic randomized tactical mindgames (Cover Hide, Feint Retreat, Sudden Snap-Shield)
        ai.tacticCd = Math.max(120, Math.round((190 + Math.random() * 140) / tactics.aiSpeed));
        const rollTac = Math.random();
        if (rollTac < 0.38) {
          const cov = findBestCoverPoint(ex, ez, px, pz, (ai.aiManeuver as 1 | -1) || 1, this.castleStage, this.openedSecretIds);
          if (cov) {
            ai.coverTarget = cov;
            ai.aiTacticState = 'seeking_cover';
            const fx = 510 + (ex / 71) * 380;
            this.spawnFloatingText(fx, GROUND_Y - 125, t('engSeekCoverFloat'), '#38bdf8', 19);
          }
        } else if (rollTac < 0.70) {
          ai.aiTacticState = 'retreating';
          ai.retreatT = 50 + Math.floor(Math.random() * 25);
          if ((ai.guardHp ?? 0) > 18 && Math.random() < 0.65) {
            ai.blocking = true;
            ai.aiBlockT = 34;
          }
          const fx = 510 + (ex / 71) * 380;
          this.spawnFloatingText(fx, GROUND_Y - 125, t('engRetreatFloat'), '#c084fc', 19);
        } else if ((ai.guardHp ?? 0) > 16) {
          ai.blocking = true;
          ai.aiBlockT = 28 + Math.round(tactics.aiSpeed * 10);
          ai.aiManeuver = ai.aiManeuver === 1 ? -1 : 1;
        }
      }

      // 3D Threat Scanner & Aim-Line Sensor
      const pYaw = ((me as any).yaw as number) ?? 0;
      const aimDot = Math.sin(pYaw) * (-dirX) + Math.cos(pYaw) * (-dirZ);
      const playerAimedAtMe = aimDot > 0.94 && dist3d < 34;

      let threatProj: Projectile | null = null;
      let threatScore = Infinity;
      for (const p of this.projectiles) {
        if (p.owner !== 1 || !p.pos3d || !p.vel3d) continue;
        const rx = ex - p.pos3d.x;
        const rz = ez - p.pos3d.z;
        const pDist = Math.hypot(rx, rz);
        if (pDist > tactics.reactionRange || pDist < 0.5) continue;
        const vLen = Math.hypot(p.vel3d.x, p.vel3d.z);
        if (vLen < 0.05) continue;
        const vxN = p.vel3d.x / vLen;
        const vzN = p.vel3d.z / vLen;
        const projAlong = rx * vxN + rz * vzN;
        if (projAlong <= 0) continue;
        const perp = Math.abs(rx * vzN - rz * vxN);
        if (perp < 4.0 && pDist < threatScore) {
          threatScore = pDist;
          threatProj = p;
        }
      }

      if (
        threatProj &&
        threatProj.pos3d &&
        threatProj.vel3d &&
        (ai.aiDodge || 0) <= 0 &&
        (ai.dodgeT || 0) <= 0 &&
        !ai.blocking &&
        ai.aiTacticState !== 'healing'
      ) {
        const roll = Math.random();
        const effDodge = Math.min(0.95, tactics.dodgeChance + phaseAggro);
        const effBlock = Math.min(0.9, tactics.blockChance + phaseAggro);

        if (roll < effDodge) {
          const vLen = Math.hypot(threatProj.vel3d.x, threatProj.vel3d.z) || 1;
          const pvx = threatProj.vel3d.x / vLen;
          const pvz = threatProj.vel3d.z / vLen;
          const side: 1 | -1 = Math.random() < 0.78 ? (ai.lastDodgeDir === 1 ? -1 : 1) : (Math.random() < 0.5 ? 1 : -1);
          ai.lastDodgeDir = side;
          const dodgeSpeed = 0.84 + tactics.aiSpeed * 0.18;
          const doBackstep = dist3d < 12 && Math.random() < 0.35;
          if (doBackstep) {
            ai.dodgeVx = (-dirX * 0.58 - pvz * side * 0.8) * dodgeSpeed;
            ai.dodgeVz = (-dirZ * 0.58 + pvx * side * 0.8) * dodgeSpeed;
          } else {
            ai.dodgeVx = -pvz * side * dodgeSpeed;
            ai.dodgeVz = pvx * side * dodgeSpeed;
          }
          ai.dodgeT = 13;
          if ((ai.doubleDodgeLeft ?? 1) > 0) {
            ai.doubleDodgeLeft = 0;
            ai.aiDodge = 16;
          } else {
            ai.aiDodge = Math.max(20, Math.round(tactics.dodgeCooldown * (phase === 'desperate' ? 0.72 : 1)));
          }
          const fx = 510 + (ex / 71) * 380;
          this.spawnParticles(fx, GROUND_Y - 70, 12, { color: ai.colors.glow, color2: '#e2e8f0', spdMin: 3, spdMax: 8, size: 4 });
          this.spawnFloatingText(fx, GROUND_Y - 125, doBackstep ? t('engBackstepFloat') : t('engDodgeFloat'), '#a78bfa', 18);
          Sound.tone(390, 0.07, 'sine', 0.08);
        } else if (roll < effDodge + effBlock * 0.75 && (ai.guardHp ?? 0) > 12) {
          ai.blocking = true;
          ai.aiBlockT = 34 + Math.round(tactics.aiSpeed * 12);
          ai.aiDodge = Math.round(tactics.dodgeCooldown * 0.55);
        }
      } else if (
        ((me.castingT || 0) > 4 || playerAimedAtMe) &&
        dist3d < 30 &&
        !ai.blocking &&
        (ai.dodgeT || 0) <= 0 &&
        ai.aiTacticState === 'engage'
      ) {
        if ((ai.aiDodge || 0) <= 0 && Math.random() < (0.045 + phaseAggro * 0.14) * tactics.aiSpeed) {
          // Reactive Aim-Line / Windup Snap Dodge
          const side: 1 | -1 = ai.lastDodgeDir === 1 ? -1 : 1;
          ai.lastDodgeDir = side;
          const dodgeSpeed = 0.78 + tactics.aiSpeed * 0.16;
          const doBack = dist3d < 13 && Math.random() < 0.4;
          ai.dodgeVx = (doBack ? -dirX * 0.65 - dirZ * side * 0.72 : -dirZ * side) * dodgeSpeed;
          ai.dodgeVz = (doBack ? -dirZ * 0.65 + dirX * side * 0.72 : dirX * side) * dodgeSpeed;
          ai.dodgeT = 12;
          ai.aiDodge = Math.max(28, Math.round(tactics.dodgeCooldown * 0.78));
          const fx = 510 + (ex / 71) * 380;
          this.spawnFloatingText(fx, GROUND_Y - 125, doBack ? t('engBackstepFloat') : t('engDodgeFloat'), '#a78bfa', 18);
          Sound.tone(380, 0.07, 'sine', 0.08);
        } else if ((ai.guardHp ?? 0) > 16 && Math.random() < tactics.blockChance * 0.12) {
          // Sudden reactive shield snap against aimed reticle or winding cast
          ai.blocking = true;
          ai.aiBlockT = 30 + Math.round(tactics.aiSpeed * 10);
        }
      }

      // D. Execute Healing Channel Behind Cover (Interruptible!)
      if (ai.aiTacticState === 'healing') {
        if ((ai.healChannelT || 0) > 0) {
          ai.healChannelT = (ai.healChannelT || 0) - 1;
          ai.castingT = 6;
          ai.isMoving3d = false;
          const healPerTick = (ai.maxHp * 0.28) / (ai.healMaxT || 155);
          ai.hp = Math.min(ai.maxHp, ai.hp + healPerTick);
          if (ai.maxGuardHp) {
            ai.guardHp = Math.min(ai.maxGuardHp, (ai.guardHp ?? 0) + 0.55);
          }
          if ((ai.healChannelT || 0) % 24 === 0) {
            this.impactEvents.push({
              x: ex,
              y: this.floorY(ex, ez) + 0.6,
              z: ez,
              color: '#4ade80',
              kind: 'heal_tick',
              radius: 3.2
            });
            Sound.tone(520, 0.08, 'sine', 0.08);
          }
          if (ai.healChannelT <= 0) {
            ai.aiTacticState = 'peeking';
            ai.peekTimer = 50;
            const fx = 510 + (ex / 71) * 380;
            this.spawnFloatingText(fx, GROUND_Y - 130, t('engRecoveredFloat'), '#4ade80', 22);
          }
          return;
        }
        ai.aiTacticState = 'peeking';
      }

      // Apply 3D dodge velocity OR Tactical Cover/Peek/Duel Positioning
      let nextX = ex;
      let nextZ = ez;
      let moving = false;

      if ((ai.dodgeT || 0) > 0 && (ai.dodgeVx || ai.dodgeVz)) {
        nextX += ai.dodgeVx || 0;
        nextZ += ai.dodgeVz || 0;
        ai.dodgeVx = (ai.dodgeVx || 0) * 0.85;
        ai.dodgeVz = (ai.dodgeVz || 0) * 0.85;
        moving = true;
      } else if (ai.aiTacticState === 'retreating') {
        const strafeSign = ai.aiManeuver || 1;
        const rSpd = (ai.isBoss ? 0.28 : 0.25) * (0.85 + tactics.aiSpeed * 0.24) * charmFactor * (ai.slow > 0 ? 0.55 : 1);
        const rx = -dirX * 0.9 + (-dirZ * strafeSign) * 0.62;
        const rz = -dirZ * 0.9 + (dirX * strafeSign) * 0.62;
        const rLen = Math.hypot(rx, rz) || 1;
        nextX += (rx / rLen) * rSpd;
        nextZ += (rz / rLen) * rSpd;
        moving = true;
        if ((ai.retreatT || 0) <= 0 || dist3d > 46) {
          ai.aiTacticState = 'engage';
          ai.blocking = false;
          ai.aiManeuver = ai.aiManeuver === 1 ? -1 : 1;
          ai.cd = Math.min(ai.cd, 8);
          const lungeSpd = 0.58 + tactics.aiSpeed * 0.12;
          ai.dodgeVx = (-dirZ * strafeSign * 0.65 + dirX * 0.72) * lungeSpd;
          ai.dodgeVz = (dirX * strafeSign * 0.65 + dirZ * 0.72) * lungeSpd;
          ai.dodgeT = 10;
        }
      } else if (ai.aiTacticState === 'seeking_cover' && ai.coverTarget) {
        const cx = ai.coverTarget.x;
        const cz = ai.coverTarget.z;
        const cDx = cx - ex;
        const cDz = cz - ez;
        const cDist = Math.hypot(cDx, cDz);
        const losBlocked = !this.hasLos(ex, ez, px, pz);

        if (cDist < 2.8 || (losBlocked && dist3d > 14)) {
          if ((ai.healChargesLeft || 0) > 0 && hpPct < 0.72) {
            ai.aiTacticState = 'healing';
            ai.healMaxT = 155;
            ai.healChannelT = 155;
            ai.healChargesLeft = (ai.healChargesLeft || 0) - 1;
            const fx = 510 + (ex / 71) * 380;
            this.spawnFloatingText(fx, GROUND_Y - 135, t('engEnemyHealingFloat'), '#4ade80', 22);
            this.onKillFeed?.(t('engEnemyHealingFeed', { name: this.currentEnemyTypeName || t('engMageDefaultShort') }), '#4ade80');
            return;
          } else {
            ai.aiTacticState = 'in_cover';
            ai.peekTimer = 34 + Math.floor(Math.random() * 20);
          }
        } else if (cDist > 0.05) {
          const sprintSpd = (ai.isBoss ? 0.29 : 0.26) * (0.88 + tactics.aiSpeed * 0.24) * charmFactor * (ai.slow > 0 ? 0.55 : 1);
          nextX += (cDx / cDist) * sprintSpd;
          nextZ += (cDz / cDist) * sprintSpd;
          moving = true;
        }
      } else if (ai.aiTacticState === 'in_cover' && ai.coverTarget) {
        if ((ai.peekTimer || 0) <= 0) {
          ai.aiTacticState = 'peeking';
          ai.peekTimer = 58;
        }
        // Keep guard up behind cover
        if (!ai.blocking && (ai.guardHp ?? 0) > 15 && Math.random() < 0.08) {
          ai.blocking = true;
          ai.aiBlockT = 28;
        }
      } else if (ai.aiTacticState === 'peeking' && ai.coverTarget) {
        const pkDx = ai.coverTarget.peekX - ex;
        const pkDz = ai.coverTarget.peekZ - ez;
        const pkDist = Math.hypot(pkDx, pkDz);
        if (pkDist > 1.8) {
          const pkSpd = 0.24 * tactics.aiSpeed;
          nextX += (pkDx / pkDist) * pkSpd;
          nextZ += (pkDz / pkDist) * pkSpd;
          moving = true;
        }
        if ((ai.peekTimer || 0) <= 0) {
          if (hpPct < 0.45 && (ai.healChargesLeft || 0) > 0) {
            ai.aiTacticState = 'seeking_cover';
          } else {
            ai.aiTacticState = 'engage';
            ai.coverTarget = null;
          }
        }
      } else {
        // Periodic flanking dash across all difficulties (faster when punishing player cast/broken guard)
        ai.dashCd = (ai.dashCd || 0) - 1;
        const playerOpen = (me.castingT || 0) > 0 || (me.shieldBrokenT || 0) > 0;
        if (ai.dashCd <= 0 && dist3d > 12 && dist3d < 44 && !ai.blocking && (phase !== 'normal' || playerOpen || Math.random() < 0.04)) {
          ai.dashCd = Math.max(78, Math.round((playerOpen ? 135 : 185) / tactics.aiSpeed));
          const tanDir = ai.aiManeuver || 1;
          const dashSpd = 0.58 + tactics.aiSpeed * 0.13;
          ai.dodgeVx = (-dirZ * tanDir * 0.82 + dirX * 0.48) * dashSpd;
          ai.dodgeVz = (dirX * tanDir * 0.82 + dirZ * 0.48) * dashSpd;
          ai.dodgeT = 14;
          const fx = 510 + (ex / 71) * 380;
          this.spawnParticles(fx, GROUND_Y - 60, 14, { color: '#f472b6', spdMin: 3, spdMax: 9 });
          Sound.tone(400, 0.08, 'sine', 0.09);
        }

        const idealDist = ai.isBoss ? 22 : 27;
        let moveX = 0;
        let moveZ = 0;
        const strafeSign = ai.aiManeuver || 1;
        if (dist3d < idealDist - 5) {
          moveX = -dirX * 0.92 + (-dirZ * strafeSign) * 0.65;
          moveZ = -dirZ * 0.92 + (dirX * strafeSign) * 0.65;
        } else if (dist3d > idealDist + 6) {
          moveX = dirX * 0.85 + (-dirZ * strafeSign) * 0.55;
          moveZ = dirZ * 0.85 + (dirX * strafeSign) * 0.55;
        } else {
          moveX = -dirZ * strafeSign;
          moveZ = dirX * strafeSign;
        }
        const mLen = Math.hypot(moveX, moveZ);
        if (mLen > 0.01) {
          const blockSlow = ai.blocking ? 0.58 : 1.0;
          const eSpeed = (ai.isBoss ? 0.21 : 0.185) * (0.78 + tactics.aiSpeed * 0.24) * speedMult * charmFactor * blockSlow * (ai.slow > 0 ? 0.52 : 1.0);
          nextX += (moveX / mLen) * eSpeed;
          nextZ += (moveZ / mLen) * eSpeed;
          moving = true;
        }
      }

      // Steer away from arming or burning floor flame traps
      const trapAvoid = getTrapAvoidanceVector(nextX, nextZ, this.arenaTraps);
      if (trapAvoid.vx !== 0 || trapAvoid.vz !== 0) {
        nextX += trapAvoid.vx * (0.28 * tactics.aiSpeed);
        nextZ += trapAvoid.vz * (0.28 * tactics.aiSpeed);
        moving = true;
      }

      const aiWorldY = this.floorY(ex, ez);
      const resolved = this.resolveCol(nextX, nextZ, 1.25, this.boundLimit(), aiWorldY);
      if (resolved.collided && (ai.dodgeT || 0) <= 0) {
        if (ai.aiTacticState === 'seeking_cover' && ai.coverTarget) {
          // Steer smoothly around pillar obstacle
          const sideSign = ai.aiManeuver || 1;
          const steerX = ex + (-dirZ * sideSign) * 0.24;
          const steerZ = ez + (dirX * sideSign) * 0.24;
          const steered = this.resolveCol(steerX, steerZ, 1.25, this.boundLimit(), aiWorldY);
          ai.x3d = steered.x;
          ai.z3d = steered.z;
        } else {
          ai.aiManeuver = ai.aiManeuver === 1 ? -1 : 1;
          ai.x3d = resolved.x;
          ai.z3d = resolved.z;
        }
      } else {
        ai.x3d = resolved.x;
        ai.z3d = resolved.z;
      }
      ai.x = 510 + (ai.x3d / 71) * 380;
      ai.z = (ai.z3d / 71) * 380;
      ai.isMoving3d = moving;

      // 3D Spell Casting + Burst Volleys (interrupts/punishes casting or broken-guard players)
      if ((ai.aiShotDelay || 0) > 0) ai.aiShotDelay = (ai.aiShotDelay || 0) - 1;
      const playerOpenForPunish = (me.castingT || 0) > 0 || (me.shieldBrokenT || 0) > 0;
      if (playerOpenForPunish && ai.cd > 8) ai.cd -= 1;
      const canShoot =
        ai.cd <= 0 &&
        dist3d < 64 &&
        !ai.blocking &&
        (ai.aiShotDelay || 0) <= 0 &&
        (ai.healChannelT || 0) <= 0 &&
        ai.aiTacticState !== 'in_cover' &&
        (ai.precastTelegraphT || 0) <= 0;

      if (canShoot && this.hasLos(ai.x3d ?? ex, ai.z3d ?? ez, px, pz)) {
        const castChance = (dist3d < 26 ? 0.06 : 0.04) * shotMult * tactics.aiSpeed * charmFactor * (playerOpenForPunish ? 1.65 : 1);
        if (Math.random() < castChance) {
          ai.cd = Math.max(22, (ai.cdMax + Math.random() * 18) / Math.max(0.4, tactics.aiSpeed * (phase === 'desperate' ? 1.25 : 1)));
          this.spawnEnemyProjectile(false, 0);
          if (Math.random() < tactics.burstChance + phaseAggro) {
            const spreadRad = ai.isBoss && (ai.phaseNum || 1) >= 2 ? 0.18 : 0.14;
            this.spawnEnemyProjectile(false, spreadRad);
            if (tactics.burstChance >= 0.6 || (ai.isBoss && (ai.phaseNum || 1) >= 3)) {
              this.spawnEnemyProjectile(false, -spreadRad);
            }
          }
          if (Math.random() < 0.35) ai.aiShotDelay = Math.max(10, Math.round(32 / tactics.aiSpeed));
        }
      }
      return;
    }

    // 2D Mode Fallback AI
    const dist = Math.abs(me.x - ai.x);
    const dir = me.x < ai.x ? -1 : 1;
    ai.dashCd = (ai.dashCd || 0) - 1;
    if (ai.dashCd <= 0 && dist > 260 && dist < 620 && phase !== 'normal' && !ai.blocking) {
      ai.dashCd = Math.max(95, Math.round(180 / tactics.aiSpeed));
      ai.dashVx = Math.sign(me.x - ai.x) * 18;
      this.spawnParticles(ai.x + 40, GROUND_Y - 60, 15, { color: '#f472b6', spdMin: 3, spdMax: 9 });
      Sound.tone(400, 0.08, 'sine', 0.1);
    }

    if (ai.dashVx) {
      ai.x = Math.max(20, Math.min(880, ai.x + ai.dashVx));
      ai.dashVx *= 0.86;
      if (Math.abs(ai.dashVx) < 0.5) ai.dashVx = 0;
    }

    if (!ai.blocking && !ai.dashVx) {
      const spd = 4 * speedMult * tactics.aiSpeed * charmFactor * (ai.slow > 0 ? 0.6 : 1);
      if (dist > 500) {
        if (dir === -1 && ai.x > 20) ai.x -= spd;
        if (dir === 1 && ai.x < 880) ai.x += spd;
      } else if (dist < 220) {
        if (dir === -1 && ai.x < 880) ai.x += spd;
        if (dir === 1 && ai.x > 20) ai.x -= spd;
      } else {
        if (ai.aiManeuver === -1 && ai.x > 20) ai.x -= spd * 0.5;
        if (ai.aiManeuver === 1 && ai.x < 880) ai.x += spd * 0.5;
      }
      ai.walkT = (ai.walkT || 0) + 1;
    } else {
      ai.walkT = 0;
    }

    let incoming: Projectile | null = null;
    for (const p of this.projectiles) {
      if (p.owner !== 1 || p.isPet) continue;
      if ((ai.x - p.x) * p.vx > 0 && Math.abs(ai.x - p.x) < 260) {
        incoming = p;
        break;
      }
    }

    if (incoming && (ai.aiDodge || 0) <= 0 && ai.onGround) {
      const tt = Math.abs((ai.x + 40 - incoming.x) / (incoming.vx || 1));
      if (tt < 24) {
        if (Math.random() < tactics.blockChance && !ai.blocking && (ai.guardHp ?? 0) > 10) {
          ai.blocking = true;
          ai.aiBlockT = 26 + Math.round(tactics.aiSpeed * 10);
        } else if (tt < 18 && Math.random() < tactics.dodgeChance) {
          ai.vy = 16 + tactics.aiSpeed * 2;
          ai.onGround = false;
          ai.aiDodge = tactics.dodgeCooldown;
        }
      }
    }

    if ((ai.aiShotDelay || 0) > 0) ai.aiShotDelay = (ai.aiShotDelay || 0) - 1;
    if (ai.cd <= 0 && dist < 800 && !ai.blocking && (ai.aiShotDelay || 0) <= 0) {
      const chance = (dist < 320 ? 0.045 : 0.026) * shotMult * tactics.aiSpeed;
      if (Math.random() < chance * charmFactor) {
        ai.cd = Math.max(22, (ai.cdMax + Math.random() * 18) / Math.max(0.4, tactics.aiSpeed));
        this.spawnEnemyProjectile(false, 0);
        if (Math.random() < tactics.burstChance) {
          this.spawnEnemyProjectile(false, 0.15);
        }
        if (Math.random() < 0.35) ai.aiShotDelay = Math.max(10, Math.round(35 / tactics.aiSpeed));
      }
    }
  }

  private updateProjectiles() {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      const prev3dX = p.pos3d ? p.pos3d.x : ((p.x - 510) / 380) * 71;
      const prev3dY = p.pos3d ? p.pos3d.y : (520 - p.y) * 0.08;
      const prev3dZ = p.pos3d ? p.pos3d.z : ((p.z || 0) / 380) * 71;

      if (p.pos3d && p.vel3d) {
        p.pos3d.x += p.vel3d.x;
        p.pos3d.y += p.vel3d.y;
        p.pos3d.z += p.vel3d.z;
        p.x = 510 + (p.pos3d.x / 71) * 380;
        p.z = (p.pos3d.z / 71) * 380;
        p.y = 520 - (p.pos3d.y / 0.08);
      } else {
        p.x += p.vx;
        p.y += p.vy;
        if (p.vz) {
          p.z = (p.z || 0) + p.vz;
        }
      }
      p.life--;

      if (
        p.x < -180 ||
        p.x > CANVAS_W + 180 ||
        (p.z && Math.abs(p.z) > 650) ||
        (p.pos3d && Math.max(Math.abs(p.pos3d.x), Math.abs(p.pos3d.z)) > this.boundLimit() + 10) ||
        p.life <= 0
      ) {
        this.projectiles.splice(i, 1);
        continue;
      }

      const cur3dX = p.pos3d ? p.pos3d.x : ((p.x - 510) / 380) * 71;
      const cur3dY = p.pos3d ? p.pos3d.y : (520 - p.y) * 0.08;
      const cur3dZ = p.pos3d ? p.pos3d.z : ((p.z || 0) / 380) * 71;

      // Honest 3D Cover Physics: Pillars, Fortress Bastions, Sarcophagi & Explosive Barrels
      if (this.is3DMode) {
        let hitBarrel = false;
        for (const barrel of this.explosiveBarrels) {
          if (barrel.destroyed) continue;
          const bFloor = this.floorY(barrel.x, barrel.z);
          if (
            Math.hypot(cur3dX - barrel.x, cur3dZ - barrel.z) <= barrel.radius + 0.85 &&
            Math.abs(cur3dY - (bFloor + 1.4)) < 2.6
          ) {
            this.detonateBarrel(barrel);
            hitBarrel = true;
            break;
          }
        }
        if (hitBarrel) {
          this.projectiles.splice(i, 1);
          continue;
        }

        const coverHit = this.checkProjCover(
          prev3dX,
          prev3dY,
          prev3dZ,
          cur3dX,
          cur3dY,
          cur3dZ,
          p.element === 'bolt' ? 0.35 : 0.62
        );
        if (coverHit.hit) {
          const spInfo = SPELLS[p.element];
          this.impactEvents.push({
            x: coverHit.x,
            y: Math.max(0.4, coverHit.y),
            z: coverHit.z,
            color: p.element === 'bolt' ? '#cbd5e1' : (spInfo?.c2 || '#fbbf24'),
            kind: 'stone'
          });
          this.spawnParticles(p.x, p.y, 7, {
            color: p.element === 'bolt' ? '#e2e8f0' : (spInfo?.c2 || '#fbbf24'),
            color2: '#64748b',
            spdMin: 2,
            spdMax: 5,
            size: 3.5
          });
          Sound.stoneImpact();
          this.projectiles.splice(i, 1);
          continue;
        }
      }

      // Check player hits enemy
      if (p.owner === 1 && this.p2 && !this.p2.waitingInAmbush && this.p2.hp > 0) {
        const tgt = this.p2;
        const targetCenterY = GROUND_Y - tgt.y - 100;
        const ex3d = tgt.x3d ?? ((tgt.x - 510) / 380) * 71;
        const ez3d = tgt.z3d ?? ((tgt.z || 0) / 380) * 71;
        const eFloor = this.floorY(ex3d, ez3d);
        const eY3d = Math.max(eFloor, (tgt.y || 0) * 0.08);
        const isHit = this.is3DMode
          ? Math.hypot(cur3dX - ex3d, cur3dZ - ez3d) < 2.4 && cur3dY >= eY3d - 0.5 && cur3dY <= eY3d + 4.3
          : Math.abs(p.x - (tgt.x + 40)) < 65 && Math.abs(p.y - targetCenterY) < 130;

        if (isHit) {
          if (p.hitEntities && p.hitEntities.has('p2')) continue;
          const tactics = this.getDiffTactics();
          // Active Shield Spell Deflection back at player!
          if (
            !p.isDeflected &&
            !p.isPet &&
            tgt.blocking &&
            (tgt.guardHp ?? 0) > 15 &&
            (tgt.staggerT || 0) <= 0 &&
            Math.random() < tactics.shieldDeflectChance
          ) {
            this.deflectProjectileBackAtPlayer(p, tgt.x3d ?? 26, tgt.z3d ?? 0);
            tgt.guardHp = Math.max(0, (tgt.guardHp ?? 0) - Math.max(6, Math.round(p.dmg * 0.35)));
            tgt.shieldPressure = (tgt.shieldPressure || 0) + 1;
            continue;
          }
          this.hitEnemy(p);
          if (!this.running || this.winner !== null) break;
          if (p.hitEntities) p.hitEntities.add('p2');
          if (!p.pierce) {
            this.projectiles.splice(i, 1);
            continue;
          }
        }
      }

      // Check player hits wandering skeleton minions
      if (p.owner === 1 && this.enemyMinions.length > 0) {
        let hitMinion = false;
        let deflectedByMinion = false;
        const tactics = this.getDiffTactics();
        for (let mIdx = this.enemyMinions.length - 1; mIdx >= 0; mIdx--) {
          const m = this.enemyMinions[mIdx];
          if (m.hp <= 0) continue;
          const hitKey = `sk_${m.id}`;
          if (p.hitEntities && p.hitEntities.has(hitKey)) continue;
          const pz = p.z || 0;
          const mFloor = m.y3d ?? this.floorY(m.x3d, m.z3d);
          const isMinionHit = this.is3DMode
            ? (p.pos3d
                ? Math.hypot(p.pos3d.x - m.x3d, p.pos3d.z - m.z3d) < 2.8 && Math.abs(p.pos3d.y - (mFloor + 2.2)) < 3.4
                : Math.hypot(p.x - m.x, pz - m.z) < 55 && Math.abs(p.y - (GROUND_Y - m.y - 80)) < 130)
            : Math.abs(p.x - (m.x + 40)) < 55 && Math.abs(p.y - (GROUND_Y - m.y - 80)) < 120;

          if (isMinionHit) {
            if (
              !p.isDeflected &&
              !p.isPet &&
              m.blockingT > 0 &&
              m.guardHp > 14 &&
              m.staggerT <= 0 &&
              Math.random() < tactics.shieldDeflectChance * 0.85
            ) {
              this.deflectProjectileBackAtPlayer(p, m.x3d, m.z3d);
              m.guardHp = Math.max(0, m.guardHp - Math.max(5, Math.round(p.dmg * 0.35)));
              m.shieldPressure = (m.shieldPressure || 0) + 1;
              deflectedByMinion = true;
              break;
            }
            this.hitEnemyMinion(m, p);
            if (p.hitEntities) p.hitEntities.add(hitKey);
            if (!p.pierce) {
              hitMinion = true;
              break;
            }
          }
        }
        if (deflectedByMinion) continue;
        if (hitMinion) {
          this.projectiles.splice(i, 1);
          continue;
        }
      }

      // Check enemy hits player (tight 3D body & shield collision + line-of-sight check)
      if (p.owner === 2 && this.p1 && this.p1.hp > 0) {
        const tgt = this.p1;
        const isDuck = tgt.ducking && tgt.onGround;
        const targetCenterY = GROUND_Y - tgt.y - (isDuck ? 45 : 100);
        const hitHeight = isDuck ? 55 : 120;
        const px3d = tgt.x3d ?? ((tgt.x - 510) / 380) * 71;
        const pz3d = tgt.z3d ?? ((tgt.z || 0) / 380) * 71;
        const pFloor3d = this.floorY(px3d, pz3d);
        const pBaseY3d = Math.max(pFloor3d, (tgt.y || 0) * 0.10);

        const isBlockHit = this.is3DMode
          ? Math.hypot(cur3dX - px3d, cur3dZ - pz3d) <= 1.95 &&
            cur3dY >= pBaseY3d - 0.5 &&
            cur3dY <= pBaseY3d + 4.1 &&
            this.hasLos(prev3dX, prev3dZ, px3d, pz3d)
          : Math.abs(p.x - (tgt.x + 40)) < 90 && Math.abs(p.y - (GROUND_Y - tgt.y - 100)) < 150;

        if (tgt.blocking && isBlockHit) {
          const isPerfectParry = (tgt.blockTimer || 0) <= 18;
          if (isPerfectParry) {
            Sound.steelOnShield(true, p.pos3d?.x, p.pos3d?.z);
            this.onCameraRecoil?.('parry', 1.1);
            this.p1.parrySuccess = 22;
            this.p1.riposteWindowT = 82;
            this.mana = Math.min(this.manaMax, this.mana + 25);
            this.addUlt(20);
            this.shakeAmt = Math.max(this.shakeAmt, 8);
            this.hitstop = Math.max(this.hitstop, 3);
            this.spawnFloatingText(p.x, p.y - 30, t('engParryFloat'), '#fbbf24', 26);
            this.onKillFeed?.(t('engParryFeed'), '#fbbf24');
            if (this.is3DMode && p.pos3d) {
              this.impactEvents.push({ x: p.pos3d.x, y: p.pos3d.y, z: p.pos3d.z, color: '#fbbf24', kind: 'melee_clash', radius: 3.4 });
            }

            this.spawnParticles(p.x, p.y, 25, {
              color: '#fbbf24',
              color2: '#ffffff',
              spdMin: 4,
              spdMax: 10,
              size: 5
            });

            p.owner = 1;
            p.vx = -p.vx * 1.5;
            if (p.vz) p.vz = -p.vz * 1.5;
            if (p.vel3d) {
              p.vel3d.x = -p.vel3d.x * 1.5;
              p.vel3d.y = -p.vel3d.y * 1.5;
              p.vel3d.z = -p.vel3d.z * 1.5;
            }
            p.dmg = Math.round(p.dmg * 1.5);
            p.hitEntities = new Set();
            continue;
          } else {
            this.consumePlayerShield(p.dmg, false, p.pos3d?.x, p.pos3d?.z);
            this.onCameraRecoil?.('block', 0.65);
            if (this.is3DMode && p.pos3d) {
              this.impactEvents.push({ x: p.pos3d.x, y: p.pos3d.y, z: p.pos3d.z, color: '#38bdf8', kind: 'melee_clash', radius: 2.6 });
            }
            this.spawnParticles(p.x, p.y, 14, {
              color: '#4ade80',
              color2: '#ffffff',
              spdMin: 3,
              spdMax: 8,
              size: 4
            });
            Sound.block();
            this.spawnFloatingText(p.x, p.y - 20, t('engBlockFloat'), '#4ade80', 22);
            this.shakeAmt = Math.max(this.shakeAmt, 3);
            this.hitstop = Math.max(this.hitstop, 1);
            this.addUlt(4);
            tgt.counterWindow = 30;

            const perkMods = calculatePerkModifiers(this.save.perks);
            this.addSchoolXP('restoration', 4);
            if (perkMods.wardAbsorb > 0) {
              const absorbed = Math.max(2, Math.round(p.dmg * perkMods.wardAbsorb));
              this.mana = Math.min(this.manaMax, this.mana + absorbed);
              this.spawnFloatingText(p.x, p.y - 45, t('engWardMpFloat', { mp: absorbed }), '#38bdf8', 20);
            }

            if (this.save.ancientTomes?.void_embrace && this.p2) {
              const reflectDmg = Math.max(2, Math.round(p.dmg * 0.20));
              this.dealDamageToEnemy(reflectDmg, this.p2.x + 40, GROUND_Y - this.p2.y - 80);
              this.spawnFloatingText(this.p2.x + 40, GROUND_Y - this.p2.y - 110, t('engReflectFloat', { dmg: reflectDmg }), '#c084fc', 20);
            }

            this.projectiles.splice(i, 1);
            continue;
          }
        }

        const isPlayerHit = this.is3DMode
          ? Math.hypot(cur3dX - px3d, cur3dZ - pz3d) <= 1.35 &&
            cur3dY >= pBaseY3d - 0.35 &&
            cur3dY <= pBaseY3d + (isDuck ? 2.1 : 3.85) &&
            this.hasLos(prev3dX, prev3dZ, px3d, pz3d)
          : Math.abs(p.x - (tgt.x + 40)) < 55 && Math.abs(p.y - targetCenterY) < hitHeight;

        if (isPlayerHit) {
          this.hitPlayer(p);
          if (!this.running || this.winner !== null) break;
          this.projectiles.splice(i, 1);
          continue;
        }

        // Summons intercepting
        let blocked = false;
        for (const s of this.summons) {
          const bx = s.x;
          const by = GROUND_Y - s.y;
          if (Math.hypot(p.x - bx, p.y - by) < 30) {
            s.hp -= p.dmg;
            s.hurtT = 12;
            this.spawnParticles(p.x, p.y, 8, { color: s.cfg.color, spdMin: 2, spdMax: 5 });
            if (s.hp <= 0) {
              this.spawnParticles(s.x, by, 20, { color: s.cfg.color, spdMin: 3, spdMax: 8 });
              this.summons.splice(this.summons.indexOf(s), 1);
            }
            blocked = true;
            break;
          }
        }
        if (blocked) {
          this.projectiles.splice(i, 1);
          continue;
        }
      }
    }
  }

  private hitEnemy(p: Projectile) {
    if (!this.p2 || this.p2.hp <= 0 || !this.running || this.winner !== null) return;
    const sp = SPELLS[p.element] || SPELLS.fire;
    const perkMods = calculatePerkModifiers(this.save.perks);
    const crit = Math.random() < 0.12;
    const isUndead = this.p2.enemyType === 'necro' || this.p2.enemyType === 'skeleton';
    let dmg = Math.round(p.dmg * (crit ? 1.8 : 1) * (isUndead ? perkMods.necromageMult : 1.0));

    // Destruction Perk: Disintegrate (<20% HP on lightning)
    if (
      p.element === 'lightning' &&
      perkMods.disintegrateThreshold > 0 &&
      this.p2.hp / this.p2.maxHp <= perkMods.disintegrateThreshold
    ) {
      if (!this.p2.isBoss) {
        dmg = Math.max(dmg, this.p2.hp + 5);
        this.spawnFloatingText(p.x, p.y - 75, t('engDisintegrateFloat'), '#fde047', 28);
      } else {
        dmg = Math.round(dmg * 1.8);
        this.spawnFloatingText(p.x, p.y - 75, t('engSparkExecuteFloat'), '#fde047', 26);
      }
    }

    this.dealDamageToEnemy(dmg, p.x, p.y, false);

    if (crit) {
      this.trackQuest('crit5', 1);
      if (perkMods.critPhantom && this.running && this.p2 && this.p2.hp > 0) {
        const phantomDmg = Math.max(4, Math.round(dmg * 0.45));
        this.dealDamageToEnemy(phantomDmg, p.x, p.y - 25, true);
        this.spawnFloatingText(p.x, p.y - 85, t('engResonanceFloat', { dmg: phantomDmg }), '#c084fc', 22);
      }
    }

    // Destruction Perk: Impact stagger
    if (perkMods.impactStagger && this.running && this.p2 && this.p2.hp > 0 && !this.p2.blocking && (this.p2.staggerT || 0) <= 0 && Math.random() < 0.22) {
      this.p2.staggerT = 34;
      this.spawnFloatingText(p.x, p.y - 58, t('engStunFloat'), '#fbbf24', 22);
    }

    // Reactive counter-defense after surviving an unblocked spell
    if (this.running && this.p2 && this.p2.hp > 0 && !this.p2.blocking && (this.p2.staggerT || 0) <= 0) {
      const tactics = this.getDiffTactics();
      if ((this.p2.aiDodge || 0) <= 0 && Math.random() < tactics.dodgeChance * 0.45) {
        const ex = this.p2.x3d ?? 26;
        const ez = this.p2.z3d ?? 0;
        const side: 1 | -1 = this.p2.lastDodgeDir === 1 ? -1 : 1;
        this.p2.lastDodgeDir = side;
        const pvx = p.vel3d?.x || p.vx || 1;
        const pvz = p.vel3d?.z || p.vz || 0;
        const len = Math.hypot(pvx, pvz) || 1;
        const dSpd = 0.58 + tactics.aiSpeed * 0.12;
        this.p2.dodgeVx = (-pvz / len) * side * dSpd;
        this.p2.dodgeVz = (pvx / len) * side * dSpd;
        this.p2.dodgeT = 13;
        this.p2.aiDodge = Math.round(tactics.dodgeCooldown * 0.8);
        const fx = 510 + (ex / 71) * 380;
        this.spawnParticles(fx, GROUND_Y - 70, 8, { color: '#cbd5e1', spdMin: 2, spdMax: 6 });
        if (Math.random() < tactics.blockChance * 0.5 && (this.p2.guardHp ?? 0) > 15) {
          this.p2.blocking = true;
          this.p2.aiBlockT = 30;
        }
        // Subtle 3D pos check unused var guard
        void ez;
      }
    }

    const sparkColor = p.element === 'lightning' ? (p.lightningColor || this.save.lightningColor) : sp.c2;

    this.spawnParticles(p.x, p.y, 14, {
      color: sparkColor,
      color2: sp.c1,
      spdMin: 2,
      spdMax: 7,
      size: 4,
      up: 1
    });

    if (this.running && !this.winner) {
      this.addUlt(crit ? 6 : 3);

      // ELEMENTAL REACTIONS
      const el = p.element;
      if (this.p2) {
        // 1. Melt: Fire on Chilled enemy
        if (el === 'fire' && this.p2.slow > 0) {
          this.p2.slow = 0;
          const meltBonus = Math.round(dmg * 0.85);
          this.dealDamageToEnemy(meltBonus, p.x, p.y, true);
          this.spawnFloatingText(p.x, p.y - 60, t('engMeltFloat', { dmg: meltBonus }), '#fbbf24', 28);
          this.onKillFeed?.(t('engMeltFeed', { dmg: meltBonus }), '#fbbf24');
          Sound.reaction();
          this.addUlt(8);
          this.spawnParticles(p.x, p.y, 18, { color: '#f59e0b', color2: '#67e8f9', spdMin: 3, spdMax: 9, size: 5 });
        }
        // 2. Superconduct: Lightning on Chilled enemy
        else if (el === 'lightning' && this.p2.slow > 0) {
          this.p2.shocked = 240;
          const shockBonus = Math.round(dmg * 0.7);
          this.dealDamageToEnemy(shockBonus, p.x, p.y, true);
          this.spawnFloatingText(p.x, p.y - 60, t('engSuperconductFloat'), '#c084fc', 28);
          this.onKillFeed?.(t('engSuperconductFeed'), '#c084fc');
          Sound.reaction();
          this.addUlt(8);
          this.spawnParticles(p.x, p.y, 20, { color: '#c084fc', color2: '#fde047', spdMin: 4, spdMax: 11, size: 5 });
        }
        // 3. Toxic Detonation: Fire on Poisoned enemy
        else if (el === 'fire' && this.p2.poison > 0) {
          const toxicBonus = Math.round((this.p2.poison || 0) * 1.6);
          this.p2.poison = Math.floor(this.p2.poison * 0.4);
          this.dealDamageToEnemy(toxicBonus, p.x, p.y, true);
          this.spawnFloatingText(p.x, p.y - 60, t('engToxicDetFloat', { dmg: toxicBonus }), '#84cc16', 28);
          this.onKillFeed?.(t('engToxicDetFeed', { dmg: toxicBonus }), '#84cc16');
          Sound.reaction();
          this.addUlt(8);
          this.spawnParticles(p.x, p.y, 22, { color: '#84cc16', color2: '#f97316', spdMin: 4, spdMax: 10, size: 6 });
        }
        // 4. Swirl: Wind on any active debuff
        else if (el === 'wind' && (this.p2.slow > 0 || this.p2.poison > 0 || (this.p2.shocked || 0) > 0)) {
          if (this.p2.slow > 0) this.p2.slow += 60;
          if (this.p2.poison > 0) this.p2.poison += 8;
          if (this.p2.shocked && this.p2.shocked > 0) this.p2.shocked += 60;
          const swirlBonus = Math.round(dmg * 0.5);
          this.dealDamageToEnemy(swirlBonus, p.x, p.y, true);
          this.spawnFloatingText(p.x, p.y - 60, t('engSwirlFloat'), '#34d399', 28);
          this.onKillFeed?.(t('engSwirlFeed'), '#34d399');
          Sound.reaction();
          this.addUlt(8);
          this.spawnParticles(p.x, p.y, 16, { color: '#34d399', color2: '#a7f3d0', spdMin: 3, spdMax: 8, size: 4 });
        }
        // 5. Arcane Surge: Arcane resonance
        else if (el === 'arcane' && (this.p2.slow > 0 || this.p2.poison > 0 || (this.p2.shocked || 0) > 0)) {
          this.mana = Math.min(this.manaMax, this.mana + 12);
          this.addUlt(10);
          if (this.p1) this.spawnFloatingText(this.p1.x + 40, GROUND_Y - this.p1.y - 80, '+12 MP ✨', '#c084fc', 22);
          Sound.reaction();
        }
      }

      if (sp.slow && this.p2) this.p2.slow = Math.max(this.p2.slow, p.slow || sp.slow || 60);
      if (sp.poison && this.p2) {
        this.p2.poison = Math.min(50, (this.p2.poison || 0) + sp.poison);
        this.spawnFloatingText(this.p2.x + 40, GROUND_Y - this.p2.y - 120, t('engPoisonFloat'), '#84cc16', 24);
      }
      if (sp.knock && this.p2) {
        this.p2.x = Math.max(20, Math.min(880, this.p2.x + (p.vx > 0 ? sp.knock : -sp.knock)));
      }
      this.combo++;
      this.comboT = 110;
      if (this.combo === 5 || this.combo === 10 || this.combo === 15) {
        Sound.combo();
        this.spawnFloatingText(p.x, p.y - 60, t('engComboFloat', { combo: this.combo }), '#f97316', 30);
      }
      this.addWandXP(1);
      this.addSchoolXP('destruction', Math.max(2, Math.round(dmg * 0.15)));
      if (perkMods.manaOnHit > 0) {
        this.mana = Math.min(this.manaMax, this.mana + perkMods.manaOnHit);
      }
      this.trackQuest('dmg300', dmg);
      this.shakeAmt = Math.max(this.shakeAmt, 4 + dmg * 0.15);
    } else {
      this.shakeAmt = 0;
      this.hitstop = 0;
    }
    if (crit) Sound.crit();
  }

  private emitPlayerHurtFeedback(srcX3d: number | undefined, srcZ3d: number | undefined, source: string, dmg: number) {
    let angleDeg: number | undefined;
    let dirRight = 0;
    if (this.is3DMode && this.p1 && srcX3d !== undefined && srcZ3d !== undefined) {
      const px = this.p1.x3d ?? -20;
      const pz = this.p1.z3d ?? 0;
      const dx = srcX3d - px;
      const dz = srcZ3d - pz;
      const len = Math.hypot(dx, dz);
      if (len > 0.1) {
        const yaw = ((this.p1 as any).yaw as number) ?? 0;
        const fwdX = Math.sin(yaw);
        const fwdZ = Math.cos(yaw);
        const rightX = -Math.cos(yaw);
        const rightZ = Math.sin(yaw);
        const dotFwd = dx * fwdX + dz * fwdZ;
        const dotRight = dx * rightX + dz * rightZ;
        angleDeg = (Math.atan2(dotRight, dotFwd) * 180) / Math.PI;
        dirRight = dotRight / len;
      }
    }
    this.onHurtFlash?.({ angleDeg, source, dmg });
    this.onCameraRecoil?.('hurt', Math.min(1.4, 0.72 + dmg * 0.025), dirRight);
    this.onKillFeed?.(`💥 ${source}: -${dmg} HP`, '#f87171');
  }

  private hitPlayer(p: Projectile) {
    if (!this.p1 || !this.running || this.winner !== null) return;
    if (this.p1.buffInvul > 0) {
      this.spawnParticles(p.x, p.y, 10, { color: '#c084fc', spdMin: 2, spdMax: 6 });
      return;
    }
    const isBolt = p.element === 'bolt';
    const perkMods = calculatePerkModifiers(this.save.perks);

    // Alteration Perk: Atronach (30% chance to absorb non-bolt spells into mana)
    if (!isBolt && perkMods.atronachChance > 0 && Math.random() < perkMods.atronachChance) {
      const absorbedMana = Math.max(8, Math.round(p.dmg * 0.8));
      this.mana = Math.min(this.manaMax, this.mana + absorbedMana);
      this.spawnParticles(p.x, p.y, 16, { color: '#38bdf8', color2: '#ffffff', spdMin: 3, spdMax: 7 });
      this.spawnFloatingText(p.x, p.y - 35, t('engAtronachFloat', { mp: absorbedMana }), '#38bdf8', 24);
      Sound.power();
      return;
    }

    const sp = isBolt ? null : (SPELLS[p.element] || SPELLS.fire);
    const diff = DIFFICULTIES[this.save.difficulty || 'normal'] || DIFFICULTIES.normal;
    const shieldGearDr = getShieldGearBonus(this.save).drBonus;
    const shieldSkillDr = Math.max(0, (this.save.skills?.shieldMastery || 1) - 1) * 0.02;
    const rpgDr = Math.min(0.45, shieldGearDr + shieldSkillDr);
    const drScale = (1 - this.armorDR()) * (1 - perkMods.damageReduction) * (1 - (diff.playerDrBonus || 0)) * (1 - rpgDr);
    const dmg = Math.max(1, Math.round(p.dmg * (diff.dmgMult || 1) * drScale));
    this.addSchoolXP('alteration', 3);
    this.p1.hp = Math.max(0, this.p1.hp - dmg);
    this.p1.hurtT = 18;

    this.spawnParticles(p.x, p.y, 12, { color: isBolt ? '#cbd5e1' : sp!.c2, spdMin: 2, spdMax: 6 });
    this.spawnFloatingText(p.x, p.y - 30, '-' + dmg, '#f87171', 26);

    const srcX = p.originX3d ?? (p.pos3d && p.vel3d ? p.pos3d.x - p.vel3d.x * 10 : p.pos3d?.x);
    const srcZ = p.originZ3d ?? (p.pos3d && p.vel3d ? p.pos3d.z - p.vel3d.z * 10 : p.pos3d?.z);
    const srcLabel = p.isDeflected
      ? t('engSrcReflectedOrb')
      : isBolt
        ? t('engSrcCrossbowBolt')
        : p.element === 'fire'
          ? t('engSrcFireball')
          : t('engSrcMagicBolt');

    if (isBolt) {
      Sound.tone(520, 0.07, 'triangle', 0.1, 0, Sound.computeSpatial(srcX, srcZ).pan);
    } else {
      Sound.fireballImpact(1, srcX, srcZ);
    }
    this.emitPlayerHurtFeedback(srcX, srcZ, srcLabel, dmg);
    this.tryCheatDeath();
    this.checkWin();

    if (this.running && !this.winner) {
      this.shakeAmt = Math.max(this.shakeAmt, 5);
      this.hitstop = Math.max(this.hitstop, 2);
    } else {
      this.shakeAmt = 0;
      this.hitstop = 0;
    }
  }

  private consumePlayerShield(incomingDmg: number, isMelee = false, srcX3d?: number, srcZ3d?: number) {
    if (!this.p1 || !this.p1.maxGuardHp) return;
    const diff = this.getDiffTactics();
    const drain = Math.max(8, Math.round(incomingDmg * 0.78 * (1 - (diff.playerDrBonus || 0) * 0.45)));
    this.p1.guardHp = Math.max(0, (this.p1.guardHp ?? this.p1.maxGuardHp) - drain);
    this.p1.shieldRegenDelayT = 40;

    // Stamina cost on absorbing heavy melee/magic hits with shield (Gothic/Skyrim feel)
    const stamDrain = isMelee
      ? Math.min(26, Math.max(10, Math.round(incomingDmg * 0.65)))
      : Math.min(18, Math.max(6, Math.round(incomingDmg * 0.42)));
    this.p1.stamina = Math.max(0, (this.p1.stamina ?? 100) - stamDrain);
    this.p1.staminaRegenDelayT = 40;

    if (isMelee) {
      Sound.steelOnShield(false, srcX3d, srcZ3d);
    }

    if (this.p1.guardHp <= 0 || this.p1.stamina <= 0) {
      const dueToStamina = this.p1.guardHp > 0 && this.p1.stamina <= 0;
      this.p1.blocking = false;
      this.p1.shieldBrokenT = dueToStamina ? 75 : 95;
      if (dueToStamina) {
        this.p1.exhaustedT = 95;
        Sound.staminaExhausted();
      }
      Sound.parry();
      this.spawnFloatingText(
        this.p1.x + 40,
        GROUND_Y - this.p1.y - 135,
        dueToStamina ? t('engYourShieldBrokenExhausted') : t('engYourShieldBroken'),
        '#ef4444',
        24
      );
      this.onKillFeed?.(
        dueToStamina ? t('engYourShieldBrokenExhaustedFeed') : t('engYourShieldBrokenFeed'),
        '#ef4444'
      );
    }
  }

  private deflectProjectileBackAtPlayer(p: Projectile, srcX3d: number, srcZ3d: number) {
    if (!this.p1) return;
    p.owner = 2;
    p.isDeflected = true;
    p.hitEntities = new Set();
    p.life = 180;
    p.dmg = Math.max(4, Math.round(p.dmg * 0.45));
    p.originX3d = srcX3d;
    p.originZ3d = srcZ3d;
    const px = this.p1.x3d ?? -20;
    const pz = this.p1.z3d ?? 0;
    const py = this.floorY(px, pz) + 2.3;
    const sy = this.floorY(srcX3d, srcZ3d) + 2.4;

    if (p.pos3d && p.vel3d) {
      const dx = px - srcX3d;
      const dy = py - sy;
      const dz = pz - srcZ3d;
      const d = Math.hypot(dx, dy, dz) || 1;
      const spd = Math.min(1.02, Math.max(0.82, Math.hypot(p.vel3d.x, p.vel3d.y, p.vel3d.z) * 0.85));
      p.vel3d.x = (dx / d) * spd;
      p.vel3d.y = (dy / d) * spd;
      p.vel3d.z = (dz / d) * spd;
      p.vx = ((p.vel3d.x) / 71) * 380;
      p.vy = -p.vel3d.y / 0.08;
      p.vz = ((p.vel3d.z) / 71) * 380;
    } else {
      p.vx = -p.vx * 0.9;
      p.vy = -p.vy * 0.9;
    }

    const fx = 510 + (srcX3d / 71) * 380;
    this.impactEvents.push({
      x: srcX3d,
      y: sy,
      z: srcZ3d,
      color: '#38bdf8',
      kind: 'deflect',
      radius: 4.0
    });
    this.spawnFloatingText(fx, GROUND_Y - 115, t('engEnemyReflectFloat'), '#38bdf8', 24);
    this.spawnParticles(fx, GROUND_Y - 75, 16, { color: '#38bdf8', color2: '#fbbf24', spdMin: 3, spdMax: 8 });
    Sound.parry();
  }

  public dealDamageToEnemy(dmg: number, x: number, y: number, silent = false, ignoreBlock = false) {
    if (!this.p2 || this.p2.waitingInAmbush || this.p2.hp <= 0 || !this.running || this.winner !== null) return;
    const tactics = this.getDiffTactics();
    let finalDmg = (this.p2.shocked && this.p2.shocked > 0) ? Math.round(dmg * 1.25) : dmg;
    let healInterrupted = false;

    // Interrupt healing channel if hit!
    if (this.p2.aiTacticState === 'healing' && (this.p2.healChannelT || 0) > 0) {
      this.p2.healChannelT = 0;
      this.p2.aiTacticState = 'engage';
      this.p2.staggerT = Math.max(this.p2.staggerT || 0, 42);
      healInterrupted = true;
      const ex = this.p2.x3d ?? 26;
      const ez = this.p2.z3d ?? 0;
      this.impactEvents.push({
        x: ex,
        y: this.floorY(ex, ez) + 1.2,
        z: ez,
        color: '#f43f5e',
        kind: 'heal_break',
        radius: 5.0
      });
      this.spawnFloatingText(x, y - 62, t('engHealBrokenFloat'), '#f43f5e', 26);
      this.onKillFeed?.(t('engHealBrokenFeed'), '#f43f5e');
      Sound.parry();
    }

    if ((this.p2.staggerT || 0) > 0) {
      finalDmg = Math.round(finalDmg * 1.35);
    } else if (!ignoreBlock && this.p2.blocking && (this.p2.guardHp ?? 0) > 0) {
      this.p2.shieldPressure = (this.p2.shieldPressure || 0) + 1;
      const absorbedDmg = Math.max(1, Math.round(finalDmg * (1 - tactics.blockAbsorb)));
      this.p2.guardHp = Math.max(0, (this.p2.guardHp ?? 0) - Math.max(10, Math.round(dmg * 0.55)));
      finalDmg = absorbedDmg;
      if ((this.p2.guardHp ?? 0) <= 0) {
        this.p2.blocking = false;
        this.p2.staggerT = 78;
        Sound.parry();
        this.spawnFloatingText(x, y - 55, t('engEnemyShieldBrokenFloat'), '#fbbf24', 28);
        this.onKillFeed?.(t('engEnemyShieldBrokenFeed'), '#fbbf24');
        this.spawnParticles(x, y, 22, { color: '#fbbf24', color2: '#ffffff', spdMin: 4, spdMax: 10, size: 5 });
      } else {
        Sound.block();
        this.spawnFloatingText(x, y - 48, `🛡 -${finalDmg}`, '#93c5fd', 22);
        this.spawnParticles(x, y, 12, { color: '#93c5fd', color2: '#ffffff', spdMin: 2, spdMax: 7, size: 4 });
        if ((this.p2.counterCd || 0) <= 0 && (this.p2.precastTelegraphT || 0) <= 0 && Math.random() < tactics.counterChance) {
          this.p2.counterCd = Math.max(48, Math.round(92 / tactics.aiSpeed));
          this.p2.blocking = false;
          this.p2.precastTelegraphT = 20;
          this.p2.precastCount = this.p2.isBoss ? 2 : 1;
          const ex = this.p2.x3d ?? 26;
          const ez = this.p2.z3d ?? 0;
          this.impactEvents.push({
            x: ex,
            y: this.floorY(ex, ez) + 1.5,
            z: ez,
            color: '#f97316',
            kind: 'telegraph',
            radius: 4.0
          });
          this.spawnFloatingText(x, y - 75, t('engCounterVolleyFloat'), '#f97316', 22);
        }
        this.p2.hp = Math.max(0, this.p2.hp - finalDmg);
        this.p2.hurtT = 8;
        this.checkWin();
        return;
      }
    }

    // Proportional Durability Cap + 4-Frame Anti-Shotgun Volley Budget (22-30+ mage / 40+ boss hits)
    const hitPct = this.p2.isBoss ? tactics.bossHitCapPct : tactics.mageHitCapPct;
    const capBonus = (this.p2.staggerT || 0) > 0 || healInterrupted ? 1.45 : 1.0;
    const singleCap = Math.max(3, Math.round(this.p2.maxHp * hitPct * capBonus));
    const curTick = Math.floor(this.time);
    if (curTick - (this.p2.volleyWindowTick ?? -99) > 4) {
      this.p2.volleyWindowTick = curTick;
      this.p2.volleyDmgAccum = 0;
    }
    const volleyRemaining = Math.max(1, Math.round(singleCap * 1.25) - (this.p2.volleyDmgAccum || 0));
    finalDmg = Math.min(finalDmg, singleCap, volleyRemaining);
    this.p2.volleyDmgAccum = (this.p2.volleyDmgAccum || 0) + finalDmg;

    this.p2.hp = Math.max(0, this.p2.hp - finalDmg);
    this.p2.hurtT = 18;
    if (!silent) {
      this.spawnFloatingText(x, y - 30, '-' + finalDmg, (this.p2.staggerT || 0) > 0 ? '#f97316' : '#fbbf24', 24);
      const ex3 = this.p2.x3d ?? 26;
      const ez3 = this.p2.z3d ?? 0;
      const px3 = this.p1?.x3d ?? -20;
      const pz3 = this.p1?.z3d ?? 0;
      const hitDist = this.is3DMode ? Math.hypot(ex3 - px3, ez3 - pz3) : 0;
      Sound.hit(this.is3DMode ? Math.max(0.25, 1 - hitDist / 60) : 1, ex3, ez3);
      this.hitstop = Math.max(this.hitstop, 2);
    }

    // Add coins and XP for damage (Economy & RPG progression from 2D version)
    this.save.coins += Math.max(1, Math.floor(finalDmg / 5));
    this.addXP(Math.max(1, Math.floor(finalDmg / 3)));

    if (this.p2.isBoss) {
      const hpPct = this.p2.hp / this.p2.maxHp;
      if ((this.p2.phaseNum || 1) === 1 && hpPct <= 0.66) {
        this.p2.phaseNum = 2;
        if (this.p2.maxGuardHp) this.p2.guardHp = this.p2.maxGuardHp;
        this.spawnFloatingText(this.p2.x + 40, GROUND_Y - this.p2.y - 140, t('engBossPhase2Float'), '#f97316', 34);
        this.onKillFeed?.(t('engBossPhase2Feed'), '#f97316');
        this.spawnParticles(this.p2.x + 40, GROUND_Y - 100, 30, { color: '#dc2626', spdMin: 3, spdMax: 10, size: 6, up: 2 });
        Sound.rage();
      }
      if ((this.p2.phaseNum || 1) === 2 && hpPct <= 0.33) {
        this.p2.phaseNum = 3;
        if (this.p2.maxGuardHp) this.p2.guardHp = this.p2.maxGuardHp;
        this.spawnFloatingText(this.p2.x + 40, GROUND_Y - this.p2.y - 140, t('engBossRageFloat'), '#dc2626', 38);
        this.onKillFeed?.(t('engBossRageFeed'), '#dc2626');
        this.spawnParticles(this.p2.x + 40, GROUND_Y - 100, 50, { color: '#fbbf24', color2: '#dc2626', spdMin: 4, spdMax: 12, size: 7, up: 3 });
        Sound.rage();
        for (let i = 0; i < 4; i++) {
          setTimeout(() => {
            if (!this.running || !this.p2 || !this.p1) return;
            const ex = this.p2.x3d ?? 26;
            const ez = this.p2.z3d ?? 0;
            const px = this.p1.x3d ?? -20;
            const pz = this.p1.z3d ?? 0;
            if (this.is3DMode && !this.hasLos(ex, ez, px, pz)) return;
            const d3 = Math.hypot(px - ex, pz - ez) || 1;
            const spd3 = 0.88;
            const angleOff = (i - 1.5) * 0.16;
            const c = Math.cos(angleOff);
            const s = Math.sin(angleOff);
            const dxN = ((px - ex) / d3) * c - ((pz - ez) / d3) * s;
            const dzN = ((px - ex) / d3) * s + ((pz - ez) / d3) * c;
            const startY3 = this.floorY(ex, ez) + 3.2;
            const tgtY3 = Math.max(this.floorY(px, pz), (this.p1.y || 0) * 0.10) + 3.55;
            const dyN = (tgtY3 - startY3) / Math.max(1, d3);
            const lenN = Math.hypot(dxN, dyN, dzN) || 1;
            this.projectiles.push({
              id: this.nextProjId++,
              x: this.p2.x + 40 + (Math.random() * 80 - 40),
              y: GROUND_Y - this.p2.y - 100 + (Math.random() * 80 - 40),
              vx: -7,
              vy: 0,
              pos3d: this.is3DMode ? { x: ex + dxN * 2, y: startY3, z: ez + dzN * 2 } : undefined,
              vel3d: this.is3DMode ? { x: (dxN / lenN) * spd3, y: (dyN / lenN) * spd3, z: (dzN / lenN) * spd3 } : undefined,
              originX3d: ex,
              originZ3d: ez,
              owner: 2,
              dmg: 10,
              element: 'fire',
              life: 220,
              r: 15,
              pierce: false,
              hitEntities: null
            });
            Sound.cast('fire', Math.max(0.2, 1 - d3 / 55));
          }, i * 180);
        }
      }
      if (!this.p2.minionsSpawned && hpPct < 0.4 && (this.p2.phaseNum || 1) < 3) {
        this.p2.minionsSpawned = true;
        for (let i = 0; i < 3; i++) {
          setTimeout(() => {
            if (!this.running || !this.p2 || !this.p1) return;
            const ex = this.p2.x3d ?? 26;
            const ez = this.p2.z3d ?? 0;
            const px = this.p1.x3d ?? -20;
            const pz = this.p1.z3d ?? 0;
            if (this.is3DMode && !this.hasLos(ex, ez, px, pz)) return;
            const d3 = Math.hypot(px - ex, pz - ez) || 1;
            const spd3 = 0.84;
            const angleOff = (i - 1) * 0.18;
            const c = Math.cos(angleOff);
            const s = Math.sin(angleOff);
            const dxN = ((px - ex) / d3) * c - ((pz - ez) / d3) * s;
            const dzN = ((px - ex) / d3) * s + ((pz - ez) / d3) * c;
            const startY3 = this.floorY(ex, ez) + 3.2;
            const tgtY3 = Math.max(this.floorY(px, pz), (this.p1.y || 0) * 0.10) + 3.55;
            const dyN = (tgtY3 - startY3) / Math.max(1, d3);
            const lenN = Math.hypot(dxN, dyN, dzN) || 1;
            this.projectiles.push({
              id: this.nextProjId++,
              x: this.p2.x + 40 + (Math.random() * 80 - 40),
              y: GROUND_Y - this.p2.y - 100 + (Math.random() * 80 - 40),
              vx: -6.5,
              vy: 0,
              pos3d: this.is3DMode ? { x: ex + dxN * 2, y: startY3, z: ez + dzN * 2 } : undefined,
              vel3d: this.is3DMode ? { x: (dxN / lenN) * spd3, y: (dyN / lenN) * spd3, z: (dzN / lenN) * spd3 } : undefined,
              originX3d: ex,
              originZ3d: ez,
              owner: 2,
              dmg: 8,
              element: 'fire',
              life: 200,
              r: 14,
              pierce: false,
              slow: 0,
              poison: 0,
              knock: 0,
              hitEntities: null
            });
            Sound.cast('fire', Math.max(0.2, 1 - d3 / 55));
          }, i * 220);
        }
        this.spawnFloatingText(this.p2.x + 40, 300, t('engBossSkeletonsFloat'), '#dc2626', 26);
        this.onKillFeed?.(t('engBossSkeletonsFeed'), '#dc2626');
        if (this.is3DMode) {
          const ex = ((this.p2 as any).x3d as number) || 18;
          const ez = ((this.p2 as any).z3d as number) || 0;
          // Staggered Gothic reinforcement: first guard steps out, second follows after a delay
          this.spawnSkeletonMinion(ex - 6, ez - 8, 'skeleton_warrior', 'warning');
          this.pendingBossSummonCount = 1;
          this.bossSummonDelayTimer = 100;
        }
        Sound.boss();
      }
    }
    this.checkWin();
  }

  private pickUndeadSpawn(): UndeadSpawnDef {
    const spDef = getPlayerSpawnPos(this.castleStage);
    const px = ((this.p1 as any)?.x3d as number) ?? spDef.x;
    const pz = ((this.p1 as any)?.z3d as number) ?? spDef.z;
    const baseYaw = ((this.p1 as any)?.yaw as number) ?? Math.PI * 0.5;
    const lookX = Math.sin(baseYaw);
    const lookZ = Math.cos(baseYaw);

    const candidates = getStageUndeadSpawns(this.castleStage).map((sp) => {
      const dx = sp.x - px;
      const dz = sp.z - pz;
      const dist = Math.hypot(dx, dz) || 1;
      const dot = (dx / dist) * lookX + (dz / dist) * lookZ;
      return { sp, dist, dot };
    });

    const preferred = candidates.filter((c) => c.dist >= 18 && c.dot > -0.35);
    const fallback = candidates.filter((c) => c.dist >= 14);
    const pool = preferred.length > 0 ? preferred : (fallback.length > 0 ? fallback : candidates);
    return pool[Math.floor(Math.random() * pool.length)].sp;
  }

  private pickFlankSpawnPos(minDist = 23, maxDist = 33): { x: number; z: number } {
    const px = ((this.p1 as any)?.x3d as number) ?? -140;
    const pz = ((this.p1 as any)?.z3d as number) ?? 110;
    const baseYaw = ((this.p1 as any)?.yaw as number) ?? Math.PI * 0.48;
    const flankOffsets = [0, 0.75, -0.75, 1.35, -1.35, 2.0, -2.0, Math.PI];
    const pickedBias = flankOffsets[Math.floor(Math.random() * 5)] + (Math.random() - 0.5) * 0.6;
    const angle = baseYaw + pickedBias;
    const maxSafe = Math.max(24, this.boundLimit() - 6);
    const dist = Math.min(maxSafe, minDist + Math.random() * (maxDist - minDist));
    let sx = Math.max(-maxSafe, Math.min(maxSafe, px + Math.sin(angle) * dist));
    let sz = Math.max(-maxSafe, Math.min(maxSafe, pz + Math.cos(angle) * dist));
    if (Math.hypot(sx - px, sz - pz) < minDist - 4) {
      sx = px < 0 ? Math.min(maxSafe - 2, px + dist) : Math.max(-(maxSafe - 2), px - dist);
      sz = pz < 0 ? Math.min(maxSafe - 2, pz + dist * 0.5) : Math.max(-(maxSafe - 2), pz - dist * 0.5);
    }
    const clean = this.resolveCol(sx, sz, 1.4, maxSafe, this.floorY(px, pz));
    return { x: clean.x, z: clean.z };
  }

  private spawnBossOrMageEntrance() {
    if (!this.p2) return;
    this.encounterStage = 'boss_duel';
    this.activeGuardName = '';
    this.pendingPortalSpawn = null;
    this.p2.waitingInAmbush = false;
    this.p2.threatT = 54;

    const pos = this.pickFlankSpawnPos(24, 34);
    (this.p2 as any).x3d = pos.x;
    (this.p2 as any).z3d = pos.z;
    this.p2.x = 510 + (pos.x / 71) * 380;
    this.p2.z = (pos.z / 71) * 380;
    this.p2.y = this.floorY(pos.x, pos.z) / 0.08;
    const px = ((this.p1 as any)?.x3d as number) ?? -140;
    this.p2.facing = px >= pos.x ? 1 : -1;

    this.spawnParticles(this.p2.x, GROUND_Y - 90, 32, {
      color: this.isBossFight ? '#dc2626' : '#c084fc',
      color2: '#fbbf24',
      spdMin: 3,
      spdMax: 10,
      size: 6,
      up: 3
    });

    if (this.isBossFight) {
      const boss = this.currentBossName || getBossName(Math.floor(Math.random() * BOSS_NAMES.length));
      Sound.boss();
      this.onKillFeed?.(t('engBossEntersFeed', { name: boss }), '#dc2626');
      this.spawnFloatingText(this.p2.x, GROUND_Y - 140, '⚔ ' + boss, '#dc2626', 32);
    } else {
      Sound.tombAwaken();
      this.onKillFeed?.(t('engEnemyEntersFeed', { name: this.currentEnemyTypeName }), '#f472b6');
      this.spawnFloatingText(this.p2.x, GROUND_Y - 140, '🧙 ' + this.currentEnemyTypeName, '#f472b6', 28);
    }
    this.onStateChange?.();
  }

  public getSkeletonLabel(type: SkeletonVariant): string {
    return getCatalogSkeletonLabel(type);
  }

  private buildGuardQueue(_isBoss: boolean): SkeletonVariant[] {
    if (this.castleStage === 1) {
      return ['skeleton_warrior', 'skeleton_guard', 'skeleton_crossbow'];
    }
    if (this.castleStage === 2) {
      return ['skeleton_guard', 'skeleton_crossbow', 'skeleton_warrior', 'skeleton_berserker'];
    }
    if (this.castleStage === 3) {
      return ['skeleton_berserker', 'skeleton_guard', 'skeleton_crossbow', 'skeleton_mage', 'skeleton_warrior'];
    }
    // Stage 4 Grand Throne Hall: 5 elite skeleton guardians with shuffled wave order
    const pool: SkeletonVariant[] = [
      'skeleton_warrior',
      'skeleton_guard',
      'skeleton_crossbow',
      'skeleton_berserker',
      'skeleton_mage'
    ];
    const openerIdx = Math.random() < 0.5 ? 0 : 1;
    const opener = pool.splice(openerIdx, 1)[0];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return [opener, ...pool];
  }

  public spawnSkeletonMinion(
    x3d?: number,
    z3d?: number,
    type: SkeletonVariant = 'skeleton_warrior',
    initialState: 'warning' | 'circling' = 'warning',
    spawnDef?: UndeadSpawnDef
  ) {
    if (this.enemyMinions.length >= 3 || this.castleStage >= 5) return;
    const fallback = spawnDef || this.pickUndeadSpawn();
    const ox = x3d ?? fallback.x;
    const oz = z3d ?? fallback.z;
    const spDef = getPlayerSpawnPos(this.castleStage);
    const px = ((this.p1 as any)?.x3d as number) ?? spDef.x;
    const pz = ((this.p1 as any)?.z3d as number) ?? spDef.z;

    let dirX = fallback.dirX;
    let dirZ = fallback.dirZ;
    let sourceKind: 'tomb' | 'rubble' = fallback.kind;
    if (!spawnDef && x3d !== undefined && z3d !== undefined) {
      sourceKind = 'rubble';
      const dLen = Math.hypot(px - ox, pz - oz) || 1;
      dirX = (px - ox) / dLen;
      dirZ = (pz - oz) / dLen;
    }

    const stepOutDist = sourceKind === 'tomb' ? 4.4 : 4.2;
    const cleanTarget = this.resolveCol(ox + dirX * stepOutDist, oz + dirZ * stepOutDist, 1.25);
    const sx = sourceKind === 'tomb' ? ox : ox - dirX * 0.6;
    const sz = sourceKind === 'tomb' ? oz : oz - dirZ * 0.6;
    const sy3d = this.floorY(cleanTarget.x, cleanTarget.z);

    const evo = this.enemyEvoLvl();
    const diff = this.getDiffTactics();
    const stageScale =
      this.castleStage === 1 ? 0.58 : this.castleStage === 2 ? 0.80 : this.castleStage === 3 ? 1.00 : 1.22;

    let hpMult = 1.0;
    let dmgMult = 1.0;
    let spd = 0.13;
    let attackDuration = 36;
    let isRanged = false;
    let preferredRange = 19;
    let guardMult = 1.0;

    switch (type) {
      case 'skeleton_guard':
        hpMult = 1.32;
        dmgMult = 1.05;
        spd = 0.118;
        attackDuration = 38;
        guardMult = 1.5;
        break;
      case 'skeleton_berserker':
        hpMult = 1.48;
        dmgMult = 1.38;
        spd = 0.142;
        attackDuration = 40;
        guardMult = 1.2;
        break;
      case 'skeleton_crossbow':
        hpMult = 0.92;
        dmgMult = 1.08;
        spd = 0.112;
        isRanged = true;
        preferredRange = 19;
        guardMult = 0.8;
        break;
      case 'skeleton_mage':
        hpMult = 0.98;
        dmgMult = 1.18;
        spd = 0.106;
        isRanged = true;
        preferredRange = 21;
        guardMult = 1.1;
        break;
      case 'skeleton_warrior':
      default:
        hpMult = 1.08;
        dmgMult = 1.05;
        spd = 0.132;
        attackDuration = 36;
        guardMult = 1.1;
        break;
    }

    const wandPowerScale = Math.max(1, this.wandDamage(this.save.activeWand) / 10);
    const baseSkelHp = (95 + evo * 24) * (0.75 + 0.45 * wandPowerScale) * stageScale;
    const maxHp = Math.round(baseSkelHp * hpMult * (diff.hpMult || 1));
    const maxGuardHp = Math.max(40, Math.round(maxHp * 0.52 * guardMult));
    const stageDmgScale =
      this.castleStage === 1 ? 0.62 : this.castleStage === 2 ? 0.82 : this.castleStage === 3 ? 0.98 : 1.14;
    const dmg = Math.max(3, Math.round((6 + evo * 2) * dmgMult * (diff.dmgMult || 1) * stageDmgScale));
    const sx2d = 510 + (sx / 71) * 380;
    const sz2d = (sz / 71) * 380;
    const emergeTicks = 80;

    this.enemyMinions.push({
      id: this.nextMinionId++,
      type,
      x: sx2d,
      y: 0,
      y3d: sy3d,
      z: sz2d,
      x3d: sx,
      z3d: sz,
      yaw: Math.atan2(dirX, dirZ),
      hp: maxHp,
      maxHp,
      dmg,
      spd,
      attackT: 0,
      attackDuration,
      castingT: 0,
      comboStep: 1,
      cd: 38 + Math.floor(Math.random() * 25),
      hurtT: 0,
      walkCycle: Math.random() * Math.PI * 2,
      moveBlend: 0,
      bobPhase: Math.random() * Math.PI * 2,
      aiState: initialState,
      stateTimer: initialState === 'warning' ? 46 : 22,
      orbitDir: Math.random() < 0.5 ? 1 : -1,
      orbitDist: isRanged ? preferredRange : (7.8 + Math.random() * 2.2),
      isRanged,
      preferredRange,
      guardHp: maxGuardHp,
      maxGuardHp,
      blockingT: 0,
      staggerT: 0,
      dodgeT: 0,
      dodgeCd: 25,
      dodgeVx: 0,
      dodgeVz: 0,
      lungeVx: 0,
      lungeVz: 0,
      counterCd: 0,
      lastDodgeDir: Math.random() < 0.5 ? 1 : -1,
      aiTacticState: 'engage',
      coverTarget: null,
      healChannelT: 0,
      healMaxT: 135,
      healChargesLeft: diff.healChargesSkel,
      shieldPressure: 0,
      repulseCd: 90,
      repulseTelegraphT: 0,
      precastTelegraphT: 0,
      volleyWindowTick: -1,
      volleyDmgAccum: 0,
      ammo: type === 'skeleton_crossbow' ? 4 : undefined,
      maxAmmo: type === 'skeleton_crossbow' ? 4 : undefined,
      reloadT: 0,
      reloadMaxT: 34,
      resupplyTarget: null,
      resupplyPauseT: 0,
      tacticCd: 95 + Math.floor(Math.random() * 130),
      retreatT: 0,
      peekTimer: 0,
      doubleDodgeLeft: 1,
      spawnEmergenceT: emergeTicks,
      spawnEmergenceMaxT: emergeTicks,
      spawnSourceKind: sourceKind,
      spawnOriginX: sx,
      spawnOriginZ: sz,
      spawnDirX: cleanTarget.x - sx,
      spawnDirZ: cleanTarget.z - sz
    });

    const label = this.getSkeletonLabel(type);
    this.activeGuardName = label;
    if (sourceKind === 'tomb') {
      Sound.tombAwaken();
    } else {
      Sound.rubbleCrumble();
    }
    const spawnColor =
      type === 'skeleton_berserker' ? '#ef4444'
      : type === 'skeleton_crossbow' ? '#38bdf8'
      : type === 'skeleton_mage' ? '#c084fc'
      : '#cbd5e1';
    this.spawnParticles(sx2d, GROUND_Y - 60, 18, {
      color: spawnColor,
      color2: '#64748b',
      spdMin: 2,
      spdMax: 6,
      size: 5,
      up: 2
    });
    if (this.encounterStage === 'guards') {
      const waveIdx = Math.min(this.totalGuardsCount, this.defeatedGuardsCount + 1);
      this.onKillFeed?.(t('engWaveSpawnFeed', { wave: waveIdx, total: this.totalGuardsCount, name: label }), spawnColor);
      this.spawnFloatingText(sx2d, GROUND_Y - 120, `💀 ${label.toUpperCase()}!`, spawnColor, 24);
    } else {
      this.spawnFloatingText(sx2d, GROUND_Y - 110, `⚔ ${label}`, '#f87171', 22);
    }
    this.onStateChange?.();
  }

  private fireMinionRangedAttack(m: EnemyMinion, isCounter = false, angleOffsetRad = 0) {
    if (!this.p1 || !this.running || this.winner !== null) return;
    const tactics = this.getDiffTactics();
    const px = this.p1.x3d ?? -20;
    const pz = this.p1.z3d ?? 0;

    const mFloor = m.y3d ?? this.floorY(m.x3d, m.z3d);
    const ox = m.x3d + Math.sin(m.yaw) * 1.4;
    const oy = mFloor + 3.15;
    const oz = m.z3d + Math.cos(m.yaw) * 1.4;

    const isCrossbow = m.type === 'skeleton_crossbow';
    const speed3d = (isCrossbow ? 1.15 : 0.86) * tactics.projSpeedMult * (isCounter ? 1.1 : 1);

    const rawDist = Math.hypot(px - ox, pz - oz);
    const flightFrames = Math.min(30, rawDist / Math.max(0.4, speed3d));
    const tx = px + this.playerVx3d * flightFrames * tactics.leadAim;
    const tz = pz + this.playerVz3d * flightFrames * tactics.leadAim;
    const pFloor = this.floorY(tx, tz);
    const py = Math.max(pFloor, (this.p1.y || 0) * 0.10) + 3.55;

    let dx = tx - ox;
    const dy = py - oy;
    let dz = tz - oz;
    if (angleOffsetRad !== 0) {
      const c = Math.cos(angleOffsetRad);
      const s = Math.sin(angleOffsetRad);
      const rx = dx * c - dz * s;
      const rz = dx * s + dz * c;
      dx = rx;
      dz = rz;
    }
    const dLen = Math.hypot(dx, dy, dz) || 1;
    const dirX = dx / dLen;
    const dirY = dy / dLen;
    const dirZ = dz / dLen;

    const element = isCrossbow ? 'bolt' : 'fire';

    const vx2d = ((dirX * speed3d) / 71) * 380;
    const vy2d = -(dirY * speed3d) / 0.08;
    const vz2d = ((dirZ * speed3d) / 71) * 380;

    this.projectiles.push({
      id: this.nextProjId++,
      x: 510 + (ox / 71) * 380,
      y: 520 - oy / 0.08,
      z: (oz / 71) * 380,
      vx: vx2d,
      vy: vy2d,
      vz: vz2d,
      pos3d: { x: ox, y: oy, z: oz },
      vel3d: { x: dirX * speed3d, y: dirY * speed3d, z: dirZ * speed3d },
      originX3d: m.x3d,
      originZ3d: m.z3d,
      owner: 2,
      dmg: isCounter ? Math.round(m.dmg * 1.15) : m.dmg,
      element,
      life: 195,
      r: isCrossbow ? 12 : 16,
      pierce: false,
      hitEntities: null
    });

    const castVol = Math.max(0.16, 1 - rawDist / 55);
    if (isCrossbow) {
      Sound.cast('wind', castVol, m.x3d, m.z3d);
    } else {
      Sound.cast(element, castVol, m.x3d, m.z3d);
      if (element === 'fire') {
        Sound.fireballWhoosh(m.x3d, m.z3d);
      }
    }
  }

  private triggerMinionCounterAttack(m: EnemyMinion) {
    if (!this.p1 || m.hp <= 0 || m.staggerT > 0) return;
    const tactics = this.getDiffTactics();
    m.counterCd = Math.max(45, Math.round(95 / tactics.aiSpeed));
    m.blockingT = 0;
    const fx = 510 + (m.x3d / 71) * 380;
    const fy = GROUND_Y - 80;

    if (m.isRanged) {
      if (m.type === 'skeleton_crossbow' && (m.ammo ?? 0) <= 0) {
        return;
      }
      m.precastTelegraphT = 20;
      this.spawnFloatingText(fx, fy - 48, t('engCounterShotChargeFloat'), '#38bdf8', 20);
      this.impactEvents.push({
        x: m.x3d,
        y: (m.y3d ?? this.floorY(m.x3d, m.z3d)) + 2.5,
        z: m.z3d,
        color: '#38bdf8',
        kind: 'telegraph',
        radius: 3.0
      });
    } else {
      const px = this.p1.x3d ?? -20;
      const pz = this.p1.z3d ?? 0;
      const dx = px - m.x3d;
      const dz = pz - m.z3d;
      const dist = Math.hypot(dx, dz) || 1;
      const pY3d = (this.p1.y || 0) * 0.10;
      const mY3d = m.y3d ?? this.floorY(m.x3d, m.z3d);
      const dy3d = Math.abs(pY3d - mY3d);

      if (dist <= 2.15 && dy3d <= 2.4 && this.hasLos(m.x3d, m.z3d, px, pz)) {
        // Point-blank blade contact: perform fast close counter-strike
        m.lungeVx = (dx / dist) * 0.25;
        m.lungeVz = (dz / dist) * 0.25;
        m.aiState = 'active';
        m.attackDuration = Math.max(22, Math.round((m.attackDuration || 36) * 0.72));
        m.attackT = m.attackDuration;
        m.cd = Math.max(30, Math.round(52 / tactics.aiSpeed));
        this.spawnFloatingText(fx, fy - 48, t('engCounterAttackFloat'), '#f97316', 22);
        Sound.swordSwing(0.95, m.x3d, m.z3d);
      } else {
        // Too far for sword/axe: close distance with a sharp forward dash only (never hit from range)
        const dashSpd = 0.74 + tactics.aiSpeed * 0.16;
        m.dodgeVx = (dx / dist) * dashSpd;
        m.dodgeVz = (dz / dist) * dashSpd;
        m.dodgeT = 13;
        m.aiState = 'active';
        m.cd = Math.min(m.cd, 10);
        this.spawnFloatingText(fx, fy - 48, t('engDashFloat'), '#f97316', 19);
      }
    }
  }

  private applyMinionDamage(
    m: EnemyMinion,
    rawDmg: number,
    opts?: {
      sourceLabel?: string;
      color?: string;
      bypassCapMult?: number;
      knockFromX?: number;
      knockFromZ?: number;
      knockDist?: number;
      projVx?: number;
      projVz?: number;
      isPet?: boolean;
      forceStagger?: boolean;
      sparks?: boolean;
    }
  ) {
    if (!m || m.hp <= 0) return;
    const tactics = this.getDiffTactics();
    const fx = 510 + (m.x3d / 71) * 380;
    const fy = GROUND_Y - 80;
    const wasFullHp = m.hp >= m.maxHp;

    // Interrupt healing channel if struck behind cover!
    if (m.aiTacticState === 'healing' || (m.healChannelT || 0) > 0) {
      m.healChannelT = 0;
      m.aiTacticState = 'engage';
      m.coverTarget = null;
      m.staggerT = Math.max(m.staggerT, 42);
      Sound.parry();
      this.spawnFloatingText(fx, fy - 58, t('engHealBrokenFloat'), '#ef4444', 22);
      this.impactEvents.push({
        x: m.x3d,
        y: (m.y3d ?? this.floorY(m.x3d, m.z3d)) + 2.2,
        z: m.z3d,
        color: '#ef4444',
        kind: 'heal_break',
        radius: 3.4
      });
    }

    let dmg = Math.max(1, Math.round(rawDmg));
    const isStaggered = m.staggerT > 0;

    // 1. Shield / Bone-Ward block absorption & Guard Break check
    if (!isStaggered && m.blockingT > 0 && m.guardHp > 0) {
      m.shieldPressure = (m.shieldPressure || 0) + 1;
      const guardBonus = m.type === 'skeleton_guard' ? 0.08 : m.type === 'skeleton_mage' ? 0.04 : 0;
      const absorb = Math.min(0.9, tactics.blockAbsorb + guardBonus);
      const chipDmg = Math.max(1, Math.round(dmg * (1 - absorb)));
      const guardCost = Math.max(10, Math.round(dmg * 0.58));
      m.guardHp = Math.max(0, m.guardHp - guardCost);
      dmg = chipDmg;

      if (m.guardHp <= 0) {
        m.blockingT = 0;
        m.staggerT = 88;
        m.attackT = 0;
        m.castingT = 0;
        m.cd = Math.max(m.cd, 65);
        Sound.steelOnShield(true, m.x3d, m.z3d);
        this.impactEvents.push({
          x: m.x3d,
          y: (m.y3d ?? this.floorY(m.x3d, m.z3d)) + 2.1,
          z: m.z3d,
          color: '#fbbf24',
          kind: 'melee_clash',
          radius: 3.2
        });
        this.spawnFloatingText(fx, fy - 42, t('engEnemyShieldBrokenFloat'), '#fbbf24', 24);
        this.onKillFeed?.(t('engEnemyShieldBrokenSkelFeed', { name: this.getSkeletonLabel(m.type) }), '#fbbf24');
        this.spawnParticles(fx, fy, 18, { color: '#fbbf24', color2: '#ffffff', spdMin: 3, spdMax: 8, size: 5 });
      } else {
        Sound.steelOnShield(false, m.x3d, m.z3d);
        this.impactEvents.push({
          x: m.x3d,
          y: (m.y3d ?? this.floorY(m.x3d, m.z3d)) + 2.0,
          z: m.z3d,
          color: '#fde047',
          kind: 'melee_clash',
          radius: 2.2
        });
        this.spawnFloatingText(fx, fy - 24, `🛡 -${dmg}`, '#cbd5e1', 21);
        this.spawnParticles(fx, fy, 10, { color: '#fbbf24', color2: '#cbd5e1', spdMin: 2, spdMax: 6, size: 4 });
        if ((m.counterCd || 0) <= 0 && (m.precastTelegraphT || 0) <= 0 && Math.random() < tactics.counterChance) {
          this.triggerMinionCounterAttack(m);
        }
      }
    } else if (isStaggered) {
      dmg = Math.round(dmg * 1.35);
    }

    // 2. Strict Anti-One-Shot Hit Cap + 4-Frame Multi-Bolt Volley Budget (guarantees 15-20+ hits)
    const capMult = (opts?.bypassCapMult || 1) * (isStaggered ? 1.25 : 1);
    const singleCap = Math.max(5, Math.round(m.maxHp * tactics.skeletonHitCapPct * capMult));
    const curTick = Math.floor(this.time);
    if (m.volleyWindowTick === undefined || curTick - m.volleyWindowTick > 4) {
      m.volleyWindowTick = curTick;
      m.volleyDmgAccum = 0;
    }
    const maxVolleyBudget = Math.max(singleCap, Math.round(singleCap * 1.22));
    const remainingVolley = Math.max(1, maxVolleyBudget - (m.volleyDmgAccum || 0));
    dmg = Math.min(dmg, singleCap, remainingVolley);
    m.volleyDmgAccum = (m.volleyDmgAccum || 0) + dmg;

    if (wasFullHp) {
      const minSurviveHp = Math.max(2, Math.round(m.maxHp * 0.85));
      dmg = Math.min(dmg, Math.max(1, m.hp - minSurviveHp));
    }

    if (m.blockingT <= 0 || isStaggered) {
      const prefix = opts?.sourceLabel ? `${opts.sourceLabel} ` : '';
      const txtColor = isStaggered ? '#f97316' : (opts?.color || '#e7e5e4');
      this.spawnFloatingText(fx, fy - 20, `${prefix}-${dmg}`, txtColor, isStaggered ? 25 : 22);
      this.spawnParticles(fx, fy, 10, { color: opts?.color || '#cbd5e1', color2: '#d6d3d1', spdMin: 2, spdMax: 6, size: 4 });
      const pX3 = this.p1?.x3d ?? -20;
      const pZ3 = this.p1?.z3d ?? 0;
      const dToPlayer = Math.hypot(m.x3d - pX3, m.z3d - pZ3);
      const hitVol = opts?.isPet ? (dToPlayer <= 14 ? Math.max(0.18, 0.55 * (1 - dToPlayer / 16)) : 0) : Math.max(0.25, 1 - dToPlayer / 60);
      Sound.hit(hitVol, m.x3d, m.z3d);

      // Gothic/Skyrim hit-flinch on heavy strikes or interrupts
      if (opts?.forceStagger || rawDmg >= m.maxHp * 0.14) {
        m.staggerT = Math.max(m.staggerT, opts?.forceStagger ? 34 : 20);
        if (m.attackT > (m.attackDuration || 42) * 0.42) {
          m.attackT = 0;
          m.castingT = 0;
          this.spawnFloatingText(fx, fy - 48, t('engStaggeredFloat'), '#fbbf24', 19);
        }
      }
      if (opts?.sparks) {
        this.impactEvents.push({
          x: m.x3d,
          y: (m.y3d ?? this.floorY(m.x3d, m.z3d)) + 2.1,
          z: m.z3d,
          color: opts?.color || '#fde047',
          kind: 'sparks',
          radius: 2.2
        });
      }
    }

    m.hp = Math.max(0, m.hp - dmg);
    m.hurtT = m.blockingT > 0 ? 7 : 14;

    if (opts?.knockFromX !== undefined && opts?.knockFromZ !== undefined) {
      this.applyMinionKnockbackWithWallSlam(
        m,
        opts.knockFromX,
        opts.knockFromZ,
        opts.knockDist ?? 3.8,
        17
      );
    }

    if (m.hp <= 0) {
      this.handleMinionKilled(m, fx, fy);
      return;
    }

    // 3. Reactive Defense when surviving a hit: raise shield or sidestep dodge (scaled by hall)
    if (m.staggerT <= 0 && m.blockingT <= 0 && m.dodgeT <= 0 && m.aiTacticState !== 'seeking_cover') {
      const stageDodgeMult =
        this.castleStage <= 1 ? 0 : this.castleStage === 2 ? 0.55 : this.castleStage === 3 ? 1.0 : 1.20;
      const stageBlockMult =
        this.castleStage <= 1 ? 0.25 : this.castleStage === 2 ? 0.70 : this.castleStage === 3 ? 1.0 : 1.15;
      const effBlockChance = tactics.blockChance * 0.85 * stageBlockMult;
      const effDodgeChance = tactics.dodgeChance * 0.65 * stageDodgeMult;
      const roll = Math.random();
      if (m.guardHp > 14 && roll < effBlockChance) {
        m.blockingT = 38 + Math.round(tactics.aiSpeed * 14);
        m.attackT = 0;
        m.castingT = 0;
      } else if (stageDodgeMult > 0 && m.dodgeCd <= 0 && roll < effBlockChance + effDodgeChance) {
        const pvx = opts?.projVx ?? (m.x3d - (this.p1?.x3d ?? -20));
        const pvz = opts?.projVz ?? (m.z3d - (this.p1?.z3d ?? 0));
        const len = Math.hypot(pvx, pvz) || 1;
        const side: 1 | -1 = m.lastDodgeDir === 1 ? -1 : 1;
        m.lastDodgeDir = side;
        const dSpd = 0.46 + tactics.aiSpeed * 0.1;
        m.dodgeVx = (-pvz / len) * side * dSpd;
        m.dodgeVz = (pvx / len) * side * dSpd;
        m.dodgeT = 13;
        m.dodgeCd = tactics.dodgeCooldown;
      }
    }

    this.onStateChange?.();
  }

  private updateLootableInteractables(px: number, pz: number) {
    for (const c of this.arenaChests) {
      if (c.opened && c.respawnT > 0) {
        c.respawnT--;
        if (c.respawnT <= 0) c.opened = false;
      }
    }

    const lang = getCurrentLanguage();
    let best: LootInteractTarget | null = null;
    let bestDist = 5.8;

    // Elemental Mages live exclusively in Stage 5 (Free World of Myrtana)
    if (this.castleStage >= 5) {
      for (const npc of MAGE_NPCS) {
        const d = Math.hypot(npc.x - px, npc.z - pz);
        if (d <= bestDist) {
          bestDist = d;
          best = {
            kind: 'npc',
            id: MAGE_NPCS.indexOf(npc) + 1,
            npcKey: npc.key,
            label: `${npc.name[lang] || npc.name.ru} (${npc.title[lang] || npc.title.ru})`,
            x: npc.x,
            z: npc.z
          };
        }
      }
    } else if (!this.mainTombOpenedThisRoom) {
      const mainTomb = getMainTombPos(this.castleStage);
      const tombDist = Math.hypot(mainTomb.x - px, mainTomb.z - pz);
      if (tombDist <= mainTomb.interactRadius) {
        bestDist = tombDist;
        best = {
          kind: 'tomb',
          id: this.castleStage,
          label: (this.save.cryptKeys || 0) > 0 ? t('engOpenMainTombLabel') : t('engMainTombLockedLabel'),
          x: mainTomb.x,
          z: mainTomb.z
        };
      }
    }

    for (const dr of this.groundDrops) {
      const d = Math.hypot(dr.x - px, dr.z - pz);
      if (d <= Math.min(bestDist, 4.5)) {
        if (dr.kind === 'crypt_key') {
          bestDist = d;
          best = {
            kind: 'drop',
            id: dr.id,
            itemId: 'crypt_key',
            label: t('engCryptKeyItemLabel'),
            x: dr.x,
            z: dr.z
          };
        } else {
          const gearDef = RPG_GEAR_CATALOG[dr.itemId];
          if (gearDef) {
            bestDist = d;
            best = {
              kind: 'drop',
              id: dr.id,
              itemId: dr.itemId,
              label: `${gearDef.icon} ${gearDef.name[lang] || gearDef.name.ru}`,
              x: dr.x,
              z: dr.z
            };
          }
        }
      }
    }

    for (const ch of this.arenaChests) {
      if (ch.opened) continue;
      const d = Math.hypot(ch.x - px, ch.z - pz);
      if (d <= Math.min(bestDist, 4.6)) {
        bestDist = d;
        best = { kind: 'chest', id: ch.id, label: t('engTrophyChestLabel'), x: ch.x, z: ch.z };
      }
    }

    for (const fc of this.fallenCorpses) {
      if (fc.looted) continue;
      const d = Math.hypot(fc.x - px, fc.z - pz);
      if (d <= Math.min(bestDist, 4.6)) {
        bestDist = d;
        const skelName = this.getSkeletonLabel(fc.variant);
        best = {
          kind: 'corpse',
          id: fc.id,
          label: t('engFallenCorpseLabel', {
            name: lang === 'ru' ? skelName.toLowerCase() : skelName
          }),
          x: fc.x,
          z: fc.z
        };
      }
    }

    if (this.castleStage <= 4) {
      const switches = getStageSecretSwitches(this.castleStage);
      for (let i = 0; i < switches.length; i++) {
        const sw = switches[i];
        if (this.openedSecretIds.has(sw.secretId)) continue;
        const d = Math.hypot(sw.x - px, sw.z - pz);
        if (d <= Math.min(bestDist, 4.8)) {
          bestDist = d;
          best = {
            kind: 'secret_switch',
            id: i + 1,
            stringId: sw.secretId,
            label: sw.label[lang] || sw.label.ru,
            x: sw.x,
            z: sw.z
          };
        }
      }

      const crystals = getStageManaCrystals(this.castleStage);
      for (let i = 0; i < crystals.length; i++) {
        const cr = crystals[i];
        if (this.usedCrystalIds.has(cr.id)) continue;
        const d = Math.hypot(cr.x - px, cr.z - pz);
        if (d <= Math.min(bestDist, 4.5)) {
          bestDist = d;
          best = {
            kind: cr.kind,
            id: i + 1,
            stringId: cr.id,
            label: cr.kind === 'varla' ? 'Varla' : 'Welkynd',
            x: cr.x,
            z: cr.z
          };
        }
      }
    }

    const prev = this.nearbyLootTarget;
    if (
      prev?.kind !== best?.kind ||
      prev?.id !== best?.id ||
      prev?.stringId !== best?.stringId ||
      prev?.npcKey !== best?.npcKey ||
      prev?.label !== best?.label
    ) {
      this.nearbyLootTarget = best;
      this.onStateChange?.();
    }
  }

  private collectGroundDrop(dr: GroundDropItem): boolean {
    const idx = this.groundDrops.indexOf(dr);
    if (idx === -1) return false;
    this.groundDrops.splice(idx, 1);

    const fx = 510 + (dr.x / 71) * 380;
    const fy = GROUND_Y - 105;

    if (dr.kind === 'crypt_key') {
      this.save.cryptKeys = (this.save.cryptKeys || 0) + 1;
      Sound.keyPickup();
      this.impactEvents.push({
        x: dr.x,
        y: this.floorY(dr.x, dr.z) + 1.2,
        z: dr.z,
        color: '#fbbf24',
        kind: 'drop_pickup',
        radius: 3.4
      });
      this.spawnFloatingText(fx, fy, t('engCryptKeyPickedFloat'), '#fbbf24', 25);
      this.onKillFeed?.(t('engCryptKeyPickedFeed'), '#fbbf24');
      this.advanceStoryQuest('crypt_key_master', 1);
      this.notifySave('crypt_key_pickup');
      this.onStateChange?.();
      return true;
    }

    const def = RPG_GEAR_CATALOG[dr.itemId];
    if (!def) return false;

    if (!this.save.gearInventory) this.save.gearInventory = {};
    if (!this.save.itemRanks) this.save.itemRanks = {};
    this.save.gearInventory[dr.itemId] = (this.save.gearInventory[dr.itemId] || 0) + 1;
    if (!this.save.itemRanks[dr.itemId]) this.save.itemRanks[dr.itemId] = 1;

    if (def.kind === 'sword' && !this.save.equippedSword) {
      this.save.equippedSword = dr.itemId;
    } else if (def.kind === 'shield' && !this.save.equippedShield) {
      this.save.equippedShield = dr.itemId;
    } else if (def.kind === 'card' && (!this.save.equippedCard || this.save.equippedCard === 'card_fire')) {
      this.save.equippedCard = dr.itemId;
    }

    if (this.p1 && def.kind === 'shield') {
      const armorSum =
        (this.save.armor.cloak || 0) +
        (this.save.armor.boots || 0) +
        (this.save.armor.ring || 0) +
        (this.save.armor.amulet || 0);
      const shieldSkill = Math.max(0, (this.save.skills?.shieldMastery || 1) - 1) * 15;
      this.p1.maxGuardHp =
        100 + armorSum * 6 + Math.floor((this.save.playerLevel || 1) * 3) + shieldSkill + getShieldGearBonus(this.save).guardBonus;
      this.p1.guardHp = Math.min(this.p1.maxGuardHp, (this.p1.guardHp ?? 0) + 20);
    }

    const lang = getCurrentLanguage();
    const itemName = `${def.icon} ${def.name[lang] || def.name.ru}`;
    Sound.lootPickup();
    this.impactEvents.push({
      x: dr.x,
      y: this.floorY(dr.x, dr.z) + 1.1,
      z: dr.z,
      color: def.color,
      kind: 'drop_pickup',
      radius: 2.8
    });
    this.spawnFloatingText(fx, fy, itemName, def.color, 23);
    this.onKillFeed?.(`✨ +${itemName}`, def.color);
    this.advanceStoryQuest('skeleton_blades', 1);
    this.notifySave('drop_pickup');
    this.onStateChange?.();
    return true;
  }

  public tryLootNearby(): boolean {
    if (!this.running || this.paused || !this.p1 || !this.nearbyLootTarget) return false;
    const target = this.nearbyLootTarget;
    const fx = 510 + (target.x / 71) * 380;
    const fy = GROUND_Y - 95;

    if (target.kind === 'npc' && target.npcKey) {
      Sound.npcGreet();
      this.onOpenNpcDialog?.(target.npcKey);
      return true;
    }

    if (target.kind === 'secret_switch' && target.stringId) {
      if (this.openedSecretIds.has(target.stringId)) return false;
      this.openedSecretIds.add(target.stringId);
      Sound.secretWall();
      this.shakeAmt = Math.max(this.shakeAmt, 7);
      this.impactEvents.push({
        x: target.x,
        y: 1.4,
        z: target.z,
        color: '#fbbf24',
        kind: 'stone',
        radius: 4.0
      });
      this.spawnFloatingText(fx, fy - 20, t('engSecretWallFloat'), '#fbbf24', 24);
      this.onKillFeed?.(t('engSecretWallFeed'), '#fbbf24');
      this.nearbyLootTarget = null;
      this.onStateChange?.();
      return true;
    }

    if ((target.kind === 'welkynd' || target.kind === 'varla') && target.stringId) {
      if (this.usedCrystalIds.has(target.stringId)) return false;
      this.usedCrystalIds.add(target.stringId);
      const isVarla = target.kind === 'varla';
      Sound.crystalChime(isVarla);
      this.mana = this.manaMax;
      this.hasDoubleWand = true;
      this.doubleWandT = Math.max(this.doubleWandT, isVarla ? 1100 : 600);
      if (isVarla) {
        this.p1.hp = this.p1.maxHp;
        this.p1.stamina = this.p1.maxStamina ?? 100;
        this.p1.guardHp = this.p1.maxGuardHp ?? 100;
        this.impactEvents.push({
          x: target.x,
          y: 1.8,
          z: target.z,
          color: '#fbbf24',
          kind: 'enlightenment',
          radius: 5.5
        });
        this.spawnFloatingText(fx, fy - 22, '+FULL HP/MP ✨', '#fde047', 26);
        this.onKillFeed?.(t('engVarlaFeed'), '#fde047');
      } else {
        this.impactEvents.push({
          x: target.x,
          y: 1.5,
          z: target.z,
          color: '#38bdf8',
          kind: 'drop_pickup',
          radius: 4.5
        });
        this.spawnFloatingText(fx, fy - 18, '+MAX MP 💠', '#38bdf8', 24);
        this.onKillFeed?.(t('engWelkyndFeed'), '#38bdf8');
      }
      this.nearbyLootTarget = null;
      this.onStateChange?.();
      return true;
    }

    if (target.kind === 'tomb') {
      if (this.mainTombOpenedThisRoom) return false;
      if ((this.save.cryptKeys || 0) <= 0) {
        Sound.stoneImpact();
        this.spawnFloatingText(fx, fy - 15, t('engNeedCryptKeyFloat'), '#f87171', 22);
        this.onKillFeed?.(t('engNeedCryptKeyFeed'), '#f87171');
        return false;
      }

      this.save.cryptKeys = Math.max(0, (this.save.cryptKeys || 1) - 1);
      this.mainTombOpenedThisRoom = true;
      const mainTomb = getMainTombPos(this.castleStage);

      Sound.tombLidSlide();
      Sound.enlightenmentLevelUp();
      this.shakeAmt = Math.max(this.shakeAmt, 10);
      this.impactEvents.push({
        x: mainTomb.x,
        y: 1.8,
        z: mainTomb.z,
        color: '#fbbf24',
        kind: 'tomb_open',
        radius: 7.5
      });

      // Spawn 3 gleaming 3D relics bursting out onto the floor, scaled from humble Stage 1 to mythic Stage 4
      const st = this.castleStage;
      const rareGearPool: Array<{ kind: 'sword' | 'shield'; itemId: string }> =
        st <= 1
          ? [
              { kind: 'sword', itemId: 'skeleton_sword' },
              { kind: 'sword', itemId: 'guard_blade' },
              { kind: 'shield', itemId: 'skeleton_shield' }
            ]
          : st === 2
          ? [
              { kind: 'sword', itemId: 'guard_blade' },
              { kind: 'shield', itemId: 'iron_buckler' },
              { kind: 'sword', itemId: 'runic_claymore' }
            ]
          : st === 3
          ? [
              { kind: 'sword', itemId: 'runic_claymore' },
              { kind: 'shield', itemId: 'crypt_aegis' },
              { kind: 'sword', itemId: 'abyss_fang' }
            ]
          : [
              { kind: 'sword', itemId: 'runic_claymore' },
              { kind: 'sword', itemId: 'abyss_fang' },
              { kind: 'shield', itemId: 'crypt_aegis' },
              { kind: 'shield', itemId: 'titan_bastion' }
            ];
      const rareCardPool =
        st <= 1
          ? ['card_fire', 'card_ice']
          : st === 2
          ? ['card_lightning', 'card_wind', 'card_fire', 'card_ice']
          : st === 3
          ? ['card_lightning', 'card_wind', 'card_poison', 'card_fire']
          : ['card_arcane', 'card_poison', 'card_lightning', 'card_wind'];
      const bonusGearPool: Array<{ kind: 'sword' | 'shield'; itemId: string }> =
        st <= 1
          ? [
              { kind: 'shield', itemId: 'skeleton_shield' },
              { kind: 'sword', itemId: 'skeleton_sword' }
            ]
          : st === 2
          ? [
              { kind: 'sword', itemId: 'guard_blade' },
              { kind: 'shield', itemId: 'iron_buckler' }
            ]
          : [
              { kind: 'sword', itemId: 'runic_claymore' },
              { kind: 'shield', itemId: 'crypt_aegis' }
            ];

      const primaryGear = rareGearPool[Math.floor(Math.random() * rareGearPool.length)];
      const primaryCard = rareCardPool[Math.floor(Math.random() * rareCardPool.length)];
      const bonusGear = bonusGearPool[Math.floor(Math.random() * bonusGearPool.length)];

      const tombRelics: Array<{ kind: 'sword' | 'shield' | 'card'; itemId: string; ang: number; dist: number; pop: number }> = [
        { kind: primaryGear.kind, itemId: primaryGear.itemId, ang: Math.PI * 0.28, dist: 5.4, pop: 4.5 },
        { kind: 'card', itemId: primaryCard, ang: Math.PI * 0.50, dist: 5.8, pop: 5.0 },
        { kind: bonusGear.kind, itemId: bonusGear.itemId, ang: Math.PI * 0.72, dist: 5.4, pop: 4.2 }
      ];

      for (const relic of tombRelics) {
        if (this.groundDrops.length >= 16) this.groundDrops.shift();
        const dest = this.resolveCol(
          mainTomb.x + Math.cos(relic.ang) * relic.dist,
          mainTomb.z + Math.sin(relic.ang) * relic.dist,
          0.9
        );
        this.groundDrops.push({
          id: this.nextDropId++,
          kind: relic.kind,
          itemId: relic.itemId,
          x: dest.x,
          z: dest.z,
          y: this.floorY(dest.x, dest.z),
          color: RPG_GEAR_CATALOG[relic.itemId]?.color || '#fbbf24',
          bobPhase: Math.random() * Math.PI * 2,
          age: 0,
          spawnX: mainTomb.x,
          spawnZ: mainTomb.z,
          popHeight: relic.pop
        });
      }

      // Guardian Spirit awakens & bestows stage-tiered Wand mastery, spells, scrolls, potions, gold and XP
      const maxWandCap = st <= 1 ? 1 : st === 2 ? 2 : st === 3 ? 4 : 5;
      for (let w = 2; w <= maxWandCap; w++) {
        if (!this.save.unlocked.wands[w]) {
          this.save.unlocked.wands[w] = true;
          this.save.inventory.wand[w] = (this.save.inventory.wand[w] || 0) + 1;
          this.save.activeWand = w;
          break;
        }
      }
      if (st >= 2 && !this.save.unlocked.spells.lightning) {
        this.save.unlocked.spells.lightning = true;
        this.save.bag.cards.lightning = Math.max(1, this.save.bag.cards.lightning || 0);
      }

      const gold = st <= 1 ? 25 : st === 2 ? 60 : st === 3 ? 95 : 140;
      const xpGain = st <= 1 ? 45 : st === 2 ? 65 : st === 3 ? 90 : 120;
      this.save.coins += gold;
      if (st <= 1) {
        this.save.bag.potions.heal1 = (this.save.bag.potions.heal1 || 0) + 1;
      } else {
        this.save.bag.potions.heal2 = (this.save.bag.potions.heal2 || 0) + (st >= 3 ? 2 : 1);
      }
      if (!this.save.bag.scrolls) this.save.bag.scrolls = { fire: 0, lightning: 0, necromancy: 0 };
      if (st >= 2) {
        this.save.bag.scrolls.fire = (this.save.bag.scrolls.fire || 0) + 1;
      }
      if (st >= 3) {
        this.save.bag.scrolls.lightning = (this.save.bag.scrolls.lightning || 0) + 1;
      }
      this.p1.hp = Math.min(this.p1.maxHp, this.p1.hp + 45);
      this.mana = Math.min(this.manaMax, this.mana + 50);
      this.addXP(xpGain);
      this.advanceStoryQuest('open_main_tomb', 1);

      const wandLvl = this.save.activeWand || 1;
      this.spawnFloatingText(fx, fy - 24, t('engTombSpiritBlessingFloat', { xp: xpGain }), '#fde047', 24);
      this.onKillFeed?.(
        t('engTombSpiritBlessingFeed', { wand: wandLvl, coins: gold, xp: xpGain }),
        '#fde047'
      );
      this.notifySave('main_tomb_opened');
      this.nearbyLootTarget = null;
      this.onStateChange?.();
      return true;
    }

    if (target.kind === 'drop') {
      const dr = this.groundDrops.find(d => d.id === target.id);
      if (!dr) return false;
      const ok = this.collectGroundDrop(dr);
      this.nearbyLootTarget = null;
      if (this.is3DMode && this.p1) {
        this.updateLootableInteractables(
          ((this.p1 as any).x3d as number) ?? 0,
          ((this.p1 as any).z3d as number) ?? 56
        );
      }
      return ok;
    }

    if (target.kind === 'corpse') {
      const fc = this.fallenCorpses.find(c => c.id === target.id && !c.looted);
      if (!fc) return false;
      fc.looted = true;
      this.save.coins += fc.coins;
      let msg = t('engLootGold', { coins: fc.coins });
      if (fc.bonus === 'potion_hp') {
        this.save.bag.potions.heal1 = (this.save.bag.potions.heal1 || 0) + 1;
        msg += t('engLootPotionBonus');
      } else if (fc.bonus === 'potion_mp') {
        this.mana = Math.min(this.manaMax, this.mana + 30);
        msg += ' + 💧30 MP';
      } else if (fc.bonus === 'scroll') {
        if (!this.save.bag.scrolls) this.save.bag.scrolls = { fire: 0, lightning: 0, necromancy: 0 };
        const sPick: ElementalScrollId = Math.random() < 0.5 ? 'fire' : 'lightning';
        this.save.bag.scrolls[sPick] = (this.save.bag.scrolls[sPick] || 0) + 1;
        msg += t('engLootScrollBonus');
      }
      Sound.lootPickup();
      this.spawnFloatingText(fx, fy, msg, '#fbbf24', 22);
      this.onKillFeed?.(t('engCorpseLootFeed', { msg }), '#fbbf24');
    } else {
      const ch = this.arenaChests.find(c => c.id === target.id && !c.opened);
      if (!ch) return false;
      ch.opened = true;
      ch.respawnT = 1800;
      const gold = 14 + this.castleStage * 16 + Math.floor(Math.random() * (8 + this.castleStage * 6));
      this.save.coins += gold;
      if (this.castleStage <= 1) {
        this.save.bag.potions.heal1 = (this.save.bag.potions.heal1 || 0) + 1;
      } else {
        this.save.bag.potions.heal2 = (this.save.bag.potions.heal2 || 0) + 1;
      }
      if (!this.save.bag.scrolls) this.save.bag.scrolls = { fire: 0, lightning: 0, necromancy: 0 };
      if (this.castleStage >= 2) {
        const sPick: ElementalScrollId =
          this.castleStage <= 2 ? 'fire' : Math.random() < 0.34 ? 'fire' : Math.random() < 0.5 ? 'lightning' : 'necromancy';
        this.save.bag.scrolls[sPick] = (this.save.bag.scrolls[sPick] || 0) + 1;
      }
      this.p1.stamina = Math.min(this.p1.maxStamina ?? 100, (this.p1.stamina ?? 0) + 40);
      this.mana = Math.min(this.manaMax, this.mana + 35);
      Sound.chest();
      this.impactEvents.push({
        x: ch.x,
        y: this.floorY(ch.x, ch.z) + 1.4,
        z: ch.z,
        color: '#fbbf24',
        kind: 'ammo_pickup',
        radius: 3.4
      });
      this.spawnFloatingText(fx, fy - 15, `🧰 +${gold}🪙 + 🧪${this.castleStage >= 2 ? ' + 📜' : ''}!`, '#fbbf24', 24);
      this.onKillFeed?.(t('engChestLootFeed', { gold }), '#fbbf24');
    }

    this.notifySave('loot_pickup');
    this.nearbyLootTarget = null;
    if (this.is3DMode && this.p1) {
      this.updateLootableInteractables(
        ((this.p1 as any).x3d as number) ?? 0,
        ((this.p1 as any).z3d as number) ?? 56
      );
    }
    this.onStateChange?.();
    return true;
  }

  private spawnSkeletonDrops(m: EnemyMinion) {
    const st = this.castleStage;
    const pickItem = (): { kind: 'sword' | 'shield' | 'card'; itemId: string } => {
      const r = Math.random();
      if (st <= 1) {
        // Cavern Dungeon: only modest starter loot (common bone sword/shield & fire/ice cards)
        if (r < 0.42) return { kind: 'sword', itemId: 'skeleton_sword' };
        if (r < 0.78) return { kind: 'shield', itemId: 'skeleton_shield' };
        return { kind: 'card', itemId: Math.random() < 0.55 ? 'card_fire' : 'card_ice' };
      }
      if (st === 2) {
        // Circular Rotunda: tier 2 rare steel + lightning/wind spell cards
        if (m.type === 'skeleton_guard') {
          if (r < 0.52) return { kind: 'shield', itemId: r < 0.25 ? 'skeleton_shield' : 'iron_buckler' };
          if (r < 0.82) return { kind: 'sword', itemId: 'guard_blade' };
          return { kind: 'card', itemId: Math.random() < 0.55 ? 'card_lightning' : 'card_ice' };
        }
        if (r < 0.44) return { kind: 'sword', itemId: r < 0.22 ? 'skeleton_sword' : 'guard_blade' };
        if (r < 0.74) return { kind: 'shield', itemId: r < 0.58 ? 'skeleton_shield' : 'iron_buckler' };
        const cards = ['card_fire', 'card_ice', 'card_lightning', 'card_wind'];
        return { kind: 'card', itemId: cards[Math.floor(Math.random() * cards.length)] };
      }
      if (st === 3) {
        // Octagonal Sanctum: epic runic claymores, crypt aegis & poison cards
        if (m.type === 'skeleton_guard') {
          if (r < 0.48) return { kind: 'shield', itemId: r < 0.26 ? 'iron_buckler' : 'crypt_aegis' };
          if (r < 0.80) return { kind: 'sword', itemId: r < 0.58 ? 'guard_blade' : 'runic_claymore' };
          return { kind: 'card', itemId: Math.random() < 0.5 ? 'card_wind' : 'card_poison' };
        }
        if (r < 0.48) return { kind: 'sword', itemId: r < 0.26 ? 'guard_blade' : 'runic_claymore' };
        if (r < 0.76) return { kind: 'shield', itemId: r < 0.58 ? 'iron_buckler' : 'crypt_aegis' };
        const cards = ['card_lightning', 'card_wind', 'card_poison', 'card_fire', 'card_ice'];
        return { kind: 'card', itemId: cards[Math.floor(Math.random() * cards.length)] };
      }
      // Stage 4 Grand Throne Hall: full epic & legendary relics (abyss_fang, titan_bastion, card_arcane)
      if (m.type === 'skeleton_guard') {
        if (r < 0.45) return { kind: 'shield', itemId: r < 0.22 ? 'iron_buckler' : r < 0.36 ? 'crypt_aegis' : 'titan_bastion' };
        if (r < 0.78) return { kind: 'sword', itemId: r < 0.58 ? 'runic_claymore' : 'abyss_fang' };
        return { kind: 'card', itemId: Math.random() < 0.5 ? 'card_poison' : 'card_arcane' };
      }
      if (m.type === 'skeleton_mage') {
        if (r < 0.68) {
          const cards = ['card_fire', 'card_ice', 'card_lightning', 'card_wind', 'card_poison', 'card_arcane'];
          const cardIdx = Math.random() < 0.24 ? 5 : Math.floor(Math.random() * 5);
          return { kind: 'card', itemId: cards[cardIdx] };
        }
        return { kind: 'sword', itemId: Math.random() < 0.35 ? 'abyss_fang' : 'runic_claymore' };
      }
      if (m.type === 'skeleton_berserker') {
        if (r < 0.58) return { kind: 'sword', itemId: r < 0.28 ? 'runic_claymore' : 'abyss_fang' };
        if (r < 0.80) return { kind: 'shield', itemId: Math.random() < 0.35 ? 'titan_bastion' : 'crypt_aegis' };
        return { kind: 'card', itemId: Math.random() < 0.5 ? 'card_arcane' : 'card_poison' };
      }
      if (r < 0.44) return { kind: 'sword', itemId: r < 0.28 ? 'runic_claymore' : 'abyss_fang' };
      if (r < 0.75) return { kind: 'shield', itemId: r < 0.58 ? 'crypt_aegis' : 'titan_bastion' };
      const basicCards = ['card_lightning', 'card_wind', 'card_poison', 'card_arcane'];
      return { kind: 'card', itemId: basicCards[Math.floor(Math.random() * basicCards.length)] };
    };

    const dropCount = st >= 3 && (m.type === 'skeleton_berserker' || m.type === 'skeleton_guard') ? 2 : 1;
    for (let k = 0; k < dropCount; k++) {
      if (this.groundDrops.length >= 16) this.groundDrops.shift();
      const pick = pickItem();
      const ang = Math.random() * Math.PI * 2;
      const rad = 0.8 + k * 1.1;
      const resolved = this.resolveCol(m.x3d + Math.cos(ang) * rad, m.z3d + Math.sin(ang) * rad, 0.8);
      this.groundDrops.push({
        id: this.nextDropId++,
        kind: pick.kind,
        itemId: pick.itemId,
        x: resolved.x,
        z: resolved.z,
        y: this.floorY(resolved.x, resolved.z),
        color: RPG_GEAR_CATALOG[pick.itemId]?.color || '#fbbf24',
        bobPhase: Math.random() * Math.PI * 2,
        age: 0
      });
    }

    // Drop the Crypt Key from one of the later skeletons in each Castle Hall (1..4)
    const shouldDropKey =
      this.castleStage <= 4 &&
      !this.cryptKeyDroppedThisRoom &&
      (this.defeatedGuardsCount >= Math.max(1, this.totalGuardsCount - 2) ||
        (this.guardQueue.length === 0 && this.enemyMinions.length === 0));

    if (shouldDropKey) {
      this.cryptKeyDroppedThisRoom = true;
      const keyResolved = this.resolveCol(m.x3d + 1.1, m.z3d - 1.1, 0.8);
      this.groundDrops.push({
        id: this.nextDropId++,
        kind: 'crypt_key',
        itemId: 'crypt_key',
        x: keyResolved.x,
        z: keyResolved.z,
        y: this.floorY(keyResolved.x, keyResolved.z),
        color: '#fbbf24',
        bobPhase: 0,
        age: 0
      });
      const fx = 510 + (keyResolved.x / 71) * 380;
      this.spawnFloatingText(fx, GROUND_Y - 125, t('engCryptKeyDroppedFloat'), '#fbbf24', 24);
      this.onKillFeed?.(t('engCryptKeyDroppedFeed'), '#fbbf24');
    }
  }

  private handleMinionKilled(m: EnemyMinion, fx: number, fy: number) {
    const idx = this.enemyMinions.indexOf(m);
    if (idx !== -1) this.enemyMinions.splice(idx, 1);
    const bonusCoins = (m.type === 'skeleton_guard' || m.type === 'skeleton_mage') ? 4 : 0;
    const rewardCoins = 4 + this.castleStage * 4 + bonusCoins + Math.floor(Math.random() * (3 + this.castleStage * 2));
    this.save.coins += rewardCoins;
    this.addXP(24 + this.castleStage * 9);
    this.spawnFloatingText(fx, fy - 45, t('engKillGoldFloat', { coins: rewardCoins }), '#d97706', 22);
    this.spawnParticles(fx, fy, 18, { color: '#d6d3d1', color2: '#78716c', spdMin: 3, spdMax: 8, size: 5 });

    if (this.encounterStage === 'guards') {
      this.defeatedGuardsCount = Math.min(this.totalGuardsCount, this.defeatedGuardsCount + 1);
    }

    if (this.is3DMode) {
      if (this.fallenCorpses.length >= 14) {
        const lootedIdx = this.fallenCorpses.findIndex(c => c.looted);
        this.fallenCorpses.splice(lootedIdx >= 0 ? lootedIdx : 0, 1);
      }
      const roll = Math.random();
      const corpseBonus: FallenCorpseState['bonus'] =
        roll < 0.22 ? 'potion_hp' : roll < 0.36 ? 'potion_mp' : (this.castleStage >= 2 && roll < 0.46) ? 'scroll' : null;
      this.fallenCorpses.push({
        id: this.nextCorpseId++,
        variant: m.type,
        x: m.x3d,
        z: m.z3d,
        yaw: m.yaw,
        looted: false,
        coins: 4 + this.castleStage * 5 + Math.floor(Math.random() * (5 + this.castleStage * 3)),
        bonus: corpseBonus
      });
      this.spawnSkeletonDrops(m);
    }

    if (this.encounterStage === 'guards') {
      if (this.enemyMinions.length === 0) {
        if (this.guardQueue.length > 0) {
          this.nextWaveTimer = 140 + Math.floor(Math.random() * 35);
          this.activeGuardName = t('engNextGuardApproaching');
          this.onKillFeed?.(t('engGuardSlainFeed'), '#cbd5e1');
        } else if (this.castleStage < 4) {
          this.nextWaveTimer = 60;
          this.activeGuardName = t('engGateOpeningShort');
          this.onKillFeed?.(t('engAllGuardsSlainGateFeed'), '#4ade80');
        } else {
          this.nextWaveTimer = 150;
          this.activeGuardName = t('engBossAwakening');
          this.onKillFeed?.(t('engAllGuardsSlainFeed'), '#c084fc');
        }
      }
      this.notifySave('wave_complete');
    }
    this.onStateChange?.();
  }

  private hitEnemyMinion(m: EnemyMinion, p: Projectile) {
    const sp = p.element === 'bolt' ? null : (SPELLS[p.element] || SPELLS.fire);
    const perkMods = calculatePerkModifiers(this.save.perks);
    const crit = Math.random() < 0.12;
    let dmg = Math.max(1, Math.round(p.dmg * perkMods.necromageMult * (crit ? 1.8 : 1)));

    if (
      p.element === 'lightning' &&
      perkMods.disintegrateThreshold > 0 &&
      m.hp / m.maxHp <= perkMods.disintegrateThreshold
    ) {
      dmg = m.hp + 10;
      const fx = 510 + (m.x3d / 71) * 380;
      this.spawnFloatingText(fx, GROUND_Y - 125, t('engDisintegrateFloat'), '#fde047', 24);
    }

    this.applyMinionDamage(m, dmg, {
      color: sp ? sp.c2 : '#cbd5e1',
      projVx: p.vel3d?.x ?? p.vx,
      projVz: p.vel3d?.z ?? p.vz,
      bypassCapMult: crit ? 1.35 : 1.0,
      isPet: Boolean(p.isPet)
    });

    if (crit) {
      this.trackQuest('crit5', 1);
      if (perkMods.critPhantom && m.hp > 0) {
        const phantomDmg = Math.max(4, Math.round(dmg * 0.4));
        this.applyMinionDamage(m, phantomDmg, {
          sourceLabel: '👁',
          color: '#c084fc',
          bypassCapMult: 1.1,
          isPet: Boolean(p.isPet)
        });
      }
    }
    if (perkMods.impactStagger && m.hp > 0 && m.staggerT <= 0 && Math.random() < 0.25) {
      m.staggerT = 40;
      m.blockingT = 0;
    }
    if (m.hp > 0 && p.slow && p.slow > 0) {
      m.cd = Math.max(m.cd, Math.round(p.slow * 0.45));
    }
    this.addUlt(crit ? 5 : 2.5);
    this.addSchoolXP('destruction', 2);
  }

  private detonateBarrel(barrel: ExplosiveBarrelState) {
    if (barrel.destroyed) return;
    barrel.destroyed = true;
    barrel.respawnT = 1200;

    const bFloor = this.floorY(barrel.x, barrel.z);
    const bx2d = 510 + (barrel.x / 71) * 380;
    const by2d = GROUND_Y - 60;
    const blastRadius = 11.8;
    const evo = this.playerEvo();
    const blastDmg = 28 + evo * 5;

    Sound.barrelExplode();
    this.shakeAmt = Math.max(this.shakeAmt, 14);
    this.impactEvents.push({
      x: barrel.x,
      y: bFloor + 1.0,
      z: barrel.z,
      color: '#f97316',
      kind: 'barrel',
      radius: blastRadius
    });
    this.spawnFloatingText(bx2d, by2d - 55, t('engBarrelExplodeFloat'), '#f97316', 28);
    this.spawnParticles(bx2d, by2d, 28, { color: '#ef4444', color2: '#fbbf24', spdMin: 4, spdMax: 11, size: 6, up: 4 });
    this.onKillFeed?.(t('engBarrelExplodeFeed'), '#f97316');

    for (let i = this.enemyMinions.length - 1; i >= 0; i--) {
      const m = this.enemyMinions[i];
      const dx = m.x3d - barrel.x;
      const dz = m.z3d - barrel.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= blastRadius) {
        const scale = Math.max(0.45, 1 - dist / blastRadius);
        const dmg = Math.max(8, Math.round(blastDmg * scale));
        this.applyMinionDamage(m, dmg, {
          sourceLabel: '💥',
          color: '#fb923c',
          bypassCapMult: 1.45,
          knockFromX: barrel.x,
          knockFromZ: barrel.z
        });
      }
    }

    if (this.p2 && !this.p2.waitingInAmbush && this.p2.hp > 0 && this.p2.buffInvul <= 0) {
      const ex = ((this.p2 as any).x3d as number) ?? 26;
      const ez = ((this.p2 as any).z3d as number) ?? 0;
      const eDist = Math.hypot(ex - barrel.x, ez - barrel.z);
      if (eDist <= blastRadius) {
        const dmg = Math.max(10, Math.round(blastDmg * 0.85 * Math.max(0.45, 1 - eDist / blastRadius)));
        this.dealDamageToEnemy(dmg, this.p2.x + 40, GROUND_Y - this.p2.y - 80, false);
      }
    }

    if (this.p1 && this.p1.hp > 0 && this.p1.buffInvul <= 0) {
      const px = ((this.p1 as any).x3d as number) ?? -20;
      const pz = ((this.p1 as any).z3d as number) ?? 0;
      const pDist = Math.hypot(px - barrel.x, pz - barrel.z);
      if (pDist <= 7.2) {
        const pDmg = Math.max(4, Math.round(12 * (1 - pDist / 7.2)));
        this.p1.hp = Math.max(0, this.p1.hp - pDmg);
        this.p1.hurtT = 12;
        this.emitPlayerHurtFeedback(barrel.x, barrel.z, t('engSrcBarrelBlast'), pDmg);
        this.spawnFloatingText(this.p1.x + 40, GROUND_Y - this.p1.y - 110, `-${pDmg} 💥`, '#f87171', 22);
        this.tryCheatDeath();
        this.checkWin();
      }
    }

    // Chain-detonate nearby barrels
    for (const other of this.explosiveBarrels) {
      if (!other.destroyed && Math.hypot(other.x - barrel.x, other.z - barrel.z) <= 12.0) {
        this.detonateBarrel(other);
      }
    }
  }

  private updateArenaHazards() {
    if (!this.is3DMode || !this.running || this.winner !== null) return;

    for (const barrel of this.explosiveBarrels) {
      if (barrel.destroyed && barrel.respawnT > 0) {
        barrel.respawnT--;
        if (barrel.respawnT <= 0) {
          barrel.destroyed = false;
          this.impactEvents.push({
            x: barrel.x,
            y: this.floorY(barrel.x, barrel.z) + 0.5,
            z: barrel.z,
            color: '#f59e0b',
            kind: 'telegraph',
            radius: 3.2
          });
        }
      }
    }

    for (const trap of this.arenaTraps) {
      trap.timer--;
      if (trap.state === 'idle') {
        if (trap.timer <= 0) {
          trap.state = 'arming';
          trap.timer = 90;
        }
      } else if (trap.state === 'arming') {
        if (trap.timer <= 0) {
          trap.state = 'active';
          trap.timer = 72;
          trap.hitCooldown = 0;
          this.impactEvents.push({
            x: trap.x,
            y: 0.4,
            z: trap.z,
            color: '#f97316',
            kind: 'trap',
            radius: trap.radius
          });
        }
      } else if (trap.state === 'active') {
        if (trap.hitCooldown > 0) {
          trap.hitCooldown--;
        } else {
          trap.hitCooldown = 26;
          for (let i = this.enemyMinions.length - 1; i >= 0; i--) {
            const m = this.enemyMinions[i];
            if (Math.hypot(m.x3d - trap.x, m.z3d - trap.z) <= trap.radius + 0.6) {
              this.applyMinionDamage(m, 16, { sourceLabel: '🔥', color: '#fb923c', bypassCapMult: 1.1 });
            }
          }

          if (this.p2 && !this.p2.waitingInAmbush && this.p2.hp > 0 && this.p2.buffInvul <= 0 && this.p2.y < 16) {
            const ex = ((this.p2 as any).x3d as number) ?? 26;
            const ez = ((this.p2 as any).z3d as number) ?? 0;
            if (Math.hypot(ex - trap.x, ez - trap.z) <= trap.radius + 0.7) {
              this.dealDamageToEnemy(14, this.p2.x + 40, GROUND_Y - this.p2.y - 80, true);
            }
          }
        }

        if (trap.timer <= 0) {
          trap.state = 'cooldown';
          trap.timer = 140;
        }
      } else if (trap.state === 'cooldown') {
        if (trap.timer <= 0) {
          trap.state = 'idle';
          trap.timer = 210;
        }
      }
    }

    // Pendulum Scythe Traps (Stages 1-4)
    if (this.pendulumHitCooldown > 0) this.pendulumHitCooldown--;
    const tSec = this.time / 60;
    const pendulums = getStagePendulumTraps(this.castleStage);
    for (const pend of pendulums) {
      const swingPhase = Math.sin((tSec + pend.phaseOffset) * ((Math.PI * 2) / pend.periodSec));
      const bx = pend.axis === 'x' ? pend.x + swingPhase * pend.halfSpan : pend.x;
      const bz = pend.axis === 'z' ? pend.z + swingPhase * pend.halfSpan : pend.z;

      if (this.p1 && this.p1.hp > 0 && this.p1.buffInvul <= 0 && this.pendulumHitCooldown <= 0 && (this.p1.y || 0) < 35) {
        const px = ((this.p1 as any).x3d as number) ?? 0;
        const pz = ((this.p1 as any).z3d as number) ?? 0;
        if (Math.hypot(px - bx, pz - bz) <= 2.15) {
          const dmg = Math.max(8, Math.round(12 + this.castleStage * 3));
          this.pendulumHitCooldown = 48;
          this.p1.hp = Math.max(0, this.p1.hp - dmg);
          this.p1.hurtT = 14;
          Sound.trapBlade(bx, bz);
          this.emitPlayerHurtFeedback(bx, bz, '🪓', dmg);
          this.spawnFloatingText(this.p1.x + 40, GROUND_Y - this.p1.y - 115, `-${dmg} 🪓`, '#f87171', 24);
          this.onKillFeed?.(t('engPendulumHitFeed', { dmg }), '#f87171');
          this.tryCheatDeath();
          this.checkWin();
        }
      }

      for (let i = this.enemyMinions.length - 1; i >= 0; i--) {
        const m = this.enemyMinions[i];
        if (m.hurtT <= 0 && Math.hypot(m.x3d - bx, m.z3d - bz) <= 2.1) {
          this.applyMinionDamage(m, 14 + this.castleStage * 3, {
            sourceLabel: '🪓',
            color: '#f87171',
            bypassCapMult: 1.15,
            knockFromX: bx,
            knockFromZ: bz
          });
        }
      }
    }

    // Wall Dart Traps (Stages 2-4)
    const dartTraps = getStageDartTraps(this.castleStage);
    for (const dtDef of dartTraps) {
      const rem = (this.dartTrapTimers[dtDef.id] ?? dtDef.periodSec) - 1 / 60;
      if (rem <= 0) {
        this.dartTrapTimers[dtDef.id] = dtDef.periodSec;
        const ox = dtDef.x + dtDef.dirX * 1.1;
        const oy = 2.3;
        const oz = dtDef.z + dtDef.dirZ * 1.1;
        const speed3d = 0.92;
        const life = Math.max(18, Math.round(dtDef.range / speed3d) + 4);
        this.projectiles.push({
          id: this.nextProjId++,
          x: 510 + (ox / 71) * 380,
          y: 520 - oy / 0.08,
          z: (oz / 71) * 380,
          vx: ((dtDef.dirX * speed3d) / 71) * 380,
          vy: 0,
          vz: ((dtDef.dirZ * speed3d) / 71) * 380,
          pos3d: { x: ox, y: oy, z: oz },
          vel3d: { x: dtDef.dirX * speed3d, y: 0, z: dtDef.dirZ * speed3d },
          originX3d: dtDef.x,
          originZ3d: dtDef.z,
          owner: 2,
          dmg: 9 + this.castleStage * 2,
          element: 'bolt',
          life,
          r: 10,
          pierce: false,
          hitEntities: null
        });
        Sound.cast('wind', 0.22, dtDef.x, dtDef.z);
      } else {
        this.dartTrapTimers[dtDef.id] = rem;
      }
    }
  }

  private updateEnemyMinions() {
    if (!this.is3DMode || !this.p1 || !this.running || this.winner !== null || this.castleStage >= 5) return;

    // 1. Sequential Guard-Wave Queue smoothly emerging from stone sarcophagi & collapsed wall rubble
    if (this.encounterStage === 'guards') {
      if (this.enemyMinions.length === 0) {
        if (this.nextWaveTimer > 0) {
          this.nextWaveTimer--;
          if (this.nextWaveTimer === 68 && this.guardQueue.length > 0 && !this.pendingPortalSpawn) {
            const undeadSp = this.pickUndeadSpawn();
            this.pendingPortalSpawn = {
              portalId: undeadSp.id,
              x: undeadSp.x,
              z: undeadSp.z,
              timer: 68,
              maxTimer: 68,
              variant: this.guardQueue[0],
              sourceKind: undeadSp.kind,
              dirX: undeadSp.dirX,
              dirZ: undeadSp.dirZ
            };
            if (undeadSp.kind === 'tomb') {
              Sound.tombAwaken();
              this.impactEvents.push({
                x: undeadSp.x,
                y: 0.5,
                z: undeadSp.z,
                color: '#d97706',
                kind: 'stone',
                radius: 4.5
              });
              this.onKillFeed?.(t('engSarcophagusOpenFeed', { name: undeadSp.name }), '#fbbf24');
            } else {
              Sound.rubbleCrumble();
              this.impactEvents.push({
                x: undeadSp.x,
                y: 0.6,
                z: undeadSp.z,
                color: '#a8a29e',
                kind: 'rubble_crumble',
                radius: 4.5
              });
              this.onKillFeed?.(t('engRubbleCrawlFeed', { name: undeadSp.name }), '#d6d3d1');
            }
          } else if (this.pendingPortalSpawn && this.pendingPortalSpawn.timer > 0) {
            this.pendingPortalSpawn.timer--;
          }
        } else if (this.guardQueue.length > 0) {
          const nextType = this.guardQueue.shift()!;
          const undeadSpawns = getStageUndeadSpawns(this.castleStage);
          const pendingId = this.pendingPortalSpawn?.portalId;
          const spawnDef =
            undeadSpawns.find(s => s.id === pendingId) || this.pickUndeadSpawn();
          this.pendingPortalSpawn = null;
          this.spawnSkeletonMinion(spawnDef.x, spawnDef.z, nextType, 'warning', spawnDef);
        } else if (this.castleStage < 4) {
          if (!this.gateOpenTriggered) {
            this.triggerHallGateSequence();
          }
        } else if (this.p2?.waitingInAmbush && !this.hallBossDefeated) {
          this.spawnBossOrMageEntrance();
        }
      }
    } else if (this.pendingBossSummonCount > 0) {
      // Staggered second boss summon
      this.bossSummonDelayTimer--;
      if (this.bossSummonDelayTimer <= 0) {
        this.pendingBossSummonCount--;
        this.bossSummonDelayTimer = 140;
        const ex = ((this.p2 as any)?.x3d as number) ?? 24;
        const ez = ((this.p2 as any)?.z3d as number) ?? -32;
        const activeCount = this.enemyMinions.some(sk => sk.aiState === 'active' || sk.attackT > 0 || (sk.castingT || 0) > 0);
        this.spawnSkeletonMinion(ex - 6, ez + 8, 'skeleton_guard', activeCount ? 'circling' : 'warning');
      }
    }

    const spDef = getPlayerSpawnPos(this.castleStage);
    const px = this.p1.x3d ?? spDef.x;
    const pz = this.p1.z3d ?? spDef.z;
    const tactics = this.getDiffTactics();
    const maxActive = Math.max(1, tactics.maxActiveAttackers || 1);

    // 2. Tactical Pack Coordinator: scales simultaneous pressure by difficulty
    let activeAttackersCount = this.enemyMinions.filter(
      sk => sk.aiState === 'active' || sk.attackT > 0 || (sk.castingT || 0) > 0
    ).length;

    for (let i = 0; i < this.enemyMinions.length; i++) {
      const m = this.enemyMinions[i];
      if ((m.spawnEmergenceT || 0) > 0) {
        const maxT = Math.max(1, m.spawnEmergenceMaxT || 80);
        m.spawnEmergenceT = (m.spawnEmergenceT || 0) - 1;
        const prog = 1 - m.spawnEmergenceT / maxT;
        const ease = prog * prog * (3 - 2 * prog);
        const ox = m.spawnOriginX ?? m.x3d;
        const oz = m.spawnOriginZ ?? m.z3d;
        const dxSpawn = m.spawnDirX ?? 0;
        const dzSpawn = m.spawnDirZ ?? 0;
        if (m.spawnSourceKind === 'tomb') {
          const stepFrac = Math.max(0, (prog - 0.38) / 0.62);
          const stepEase = stepFrac * stepFrac * (3 - 2 * stepFrac);
          m.x3d = ox + dxSpawn * stepEase;
          m.z3d = oz + dzSpawn * stepEase;
        } else {
          m.x3d = ox + dxSpawn * ease;
          m.z3d = oz + dzSpawn * ease;
        }
        const targetFloorY = this.floorY(m.x3d, m.z3d);
        m.y3d = targetFloorY;
        m.moveBlend = m.spawnSourceKind === 'rubble' ? 0.55 : 0.22;
        m.walkCycle += 0.14;
        m.x = 510 + (m.x3d / 71) * 380;
        m.z = (m.z3d / 71) * 380;
        continue;
      }
      if (m.hurtT > 0) m.hurtT--;
      if (m.cd > 0) m.cd--;
      if (m.dodgeCd > 0) {
        m.dodgeCd--;
        if (m.dodgeCd === 0 && (m.doubleDodgeLeft ?? 1) <= 0) {
          m.doubleDodgeLeft = 1;
        }
      }
      if (m.dodgeT > 0) m.dodgeT--;
      if (m.blockingT > 0) m.blockingT--;
      if ((m.tacticCd || 0) > 0) m.tacticCd = (m.tacticCd || 0) - 1;
      if ((m.retreatT || 0) > 0) m.retreatT = (m.retreatT || 0) - 1;
      if ((m.peekTimer || 0) > 0) m.peekTimer = (m.peekTimer || 0) - 1;
      if ((m.counterCd || 0) > 0) m.counterCd = (m.counterCd || 0) - 1;
      if ((m.repulseCd || 0) > 0) m.repulseCd = (m.repulseCd || 0) - 1;
      if ((m.shieldPressure || 0) > 0 && Math.floor(this.time) % 85 === 0) {
        m.shieldPressure = Math.max(0, (m.shieldPressure || 0) - 1);
      }

      if (m.staggerT > 0) {
        m.staggerT--;
        m.healChannelT = 0;
        m.precastTelegraphT = 0;
        m.repulseTelegraphT = 0;
        m.reloadT = 0;
        m.resupplyPauseT = 0;
        m.retreatT = 0;
        m.peekTimer = 0;
        if (m.aiTacticState === 'healing' || m.aiTacticState === 'retreating' || m.aiTacticState === 'peeking' || m.aiTacticState === 'in_cover') {
          m.aiTacticState = 'engage';
        }
        m.moveBlend = Math.max(0, m.moveBlend - 0.16);
        if (m.staggerT === 0) {
          m.guardHp = Math.round(m.maxGuardHp * 0.78);
        }
        const targetFloorY = this.floorY(m.x3d, m.z3d);
        m.y3d = (m.y3d ?? targetFloorY) + (targetFloorY - (m.y3d ?? targetFloorY)) * 0.28;
        m.x = 510 + (m.x3d / 71) * 380;
        m.z = (m.z3d / 71) * 380;
        continue;
      }

      if (m.blockingT <= 0 && m.guardHp < m.maxGuardHp) {
        m.guardHp = Math.min(m.maxGuardHp, m.guardHp + 0.16 * tactics.aiSpeed);
      }

      const dx = px - m.x3d;
      const dz = pz - m.z3d;
      const dist = Math.hypot(dx, dz);
      const resupplyFacing =
        m.aiTacticState === 'resupplying' && m.resupplyTarget && (m.resupplyPauseT || 0) <= 0
          ? Math.atan2(m.resupplyTarget.x - m.x3d, m.resupplyTarget.z - m.z3d)
          : Math.atan2(dx, dz);
      const desiredYaw = resupplyFacing;

      // Smoothly face player (or ammo rack when sprinting for bolts)
      let diff = desiredYaw - m.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      m.yaw += diff * 0.16;

      // Telegraphed Counter-Shot Execution
      if ((m.precastTelegraphT || 0) > 0) {
        m.precastTelegraphT = (m.precastTelegraphT || 0) - 1;
        m.castingT = Math.max(m.castingT || 0, 6);
        if (m.precastTelegraphT === 1) {
          this.fireMinionRangedAttack(m, true, 0);
          if (Math.random() < tactics.burstChance * 0.6) {
            this.fireMinionRangedAttack(m, true, 0.14);
          }
          if (m.type === 'skeleton_crossbow') {
            m.ammo = Math.max(0, (m.ammo ?? 1) - 1);
          }
        }
      }

      // Ranged caster tactical retreat when pressured (no invisible AoE shockwave) vs Melee Closing Dash
      if ((m.repulseTelegraphT || 0) > 0) {
        m.repulseTelegraphT = 0;
      } else if (
        m.isRanged &&
        (m.repulseCd || 0) <= 0 &&
        m.aiTacticState !== 'healing' &&
        ((m.shieldPressure || 0) >= tactics.repulseThreshold || (dist < 5.5 && m.blockingT > 0 && m.guardHp > 18))
      ) {
        m.repulseCd = Math.max(170, Math.round(250 / tactics.aiSpeed));
        m.shieldPressure = 0;
        m.blockingT = 0;
        const cov = findBestCoverPoint(m.x3d, m.z3d, px, pz, m.orbitDir, this.castleStage, this.openedSecretIds);
        if (cov) {
          m.coverTarget = { x: cov.x, z: cov.z, obsId: cov.obsId };
          m.aiTacticState = 'seeking_cover';
        }
        const safeD = dist > 0.01 ? dist : 1;
        const hopSpd = 0.62 + tactics.aiSpeed * 0.14;
        m.dodgeVx = (-dz / safeD * m.orbitDir * 0.68 - dx / safeD * 0.72) * hopSpd;
        m.dodgeVz = (dx / safeD * m.orbitDir * 0.68 - dz / safeD * 0.72) * hopSpd;
        m.dodgeT = 12;
      } else if (
        !m.isRanged &&
        (m.shieldPressure || 0) >= tactics.repulseThreshold &&
        m.dodgeT <= 0 &&
        dist > 3.6
      ) {
        // Melee sword/axe skeletons cannot blast from afar: dash forward to close the gap
        m.shieldPressure = 0;
        m.blockingT = 0;
        const dashSpd = 0.72 + tactics.aiSpeed * 0.16;
        const safeD = dist > 0.01 ? dist : 1;
        m.dodgeVx = (dx / safeD) * dashSpd;
        m.dodgeVz = (dz / safeD) * dashSpd;
        m.dodgeT = 12;
        const fx = 510 + (m.x3d / 71) * 380;
        this.spawnFloatingText(fx, GROUND_Y - 115, t('engDashFloat'), '#f97316', 18);
      }

      // Trigger Tactical Retreat to Cover when wounded OR periodic unpredictable tactics
      if (
        m.hp / m.maxHp < 0.44 &&
        (m.healChargesLeft || 0) > 0 &&
        m.aiTacticState === 'engage'
      ) {
        const cov = findBestCoverPoint(m.x3d, m.z3d, px, pz, m.orbitDir, this.castleStage, this.openedSecretIds);
        if (cov) {
          m.coverTarget = { x: cov.x, z: cov.z, obsId: cov.obsId, peekX: cov.peekX, peekZ: cov.peekZ };
          m.aiTacticState = 'seeking_cover';
          m.attackT = 0;
          m.castingT = 0;
          const fx = 510 + (m.x3d / 71) * 380;
          this.spawnFloatingText(fx, GROUND_Y - 115, t('engSeekCoverFloat'), '#38bdf8', 18);
        }
      } else if (
        (m.tacticCd || 0) <= 0 &&
        m.aiTacticState === 'engage' &&
        m.attackT <= 0 &&
        (m.castingT || 0) <= 0 &&
        (m.reloadT || 0) <= 0 &&
        m.dodgeT <= 0 &&
        m.blockingT <= 0
      ) {
        m.tacticCd = Math.max(95, Math.round((145 + Math.random() * 130) / tactics.aiSpeed));
        const rollTac = Math.random();
        if (rollTac < 0.36 && dist > 6.5) {
          const cov = findBestCoverPoint(m.x3d, m.z3d, px, pz, m.orbitDir, this.castleStage, this.openedSecretIds);
          if (cov) {
            m.coverTarget = { x: cov.x, z: cov.z, obsId: cov.obsId, peekX: cov.peekX, peekZ: cov.peekZ };
            m.aiTacticState = 'seeking_cover';
            const fx = 510 + (m.x3d / 71) * 380;
            this.spawnFloatingText(fx, GROUND_Y - 115, t('engSeekCoverFloat'), '#38bdf8', 17);
          }
        } else if (rollTac < 0.68) {
          m.aiTacticState = 'retreating';
          m.retreatT = 44 + Math.floor(Math.random() * 24);
          if (m.guardHp >= 16 && Math.random() < 0.6) {
            m.blockingT = 32;
          }
          const fx = 510 + (m.x3d / 71) * 380;
          this.spawnFloatingText(fx, GROUND_Y - 115, t('engRetreatFloat'), '#c084fc', 17);
        } else if (m.guardHp >= 16) {
          m.blockingT = 32 + Math.round(tactics.aiSpeed * 10);
          m.orbitDir = m.orbitDir === 1 ? -1 : 1;
        }
      }

      // Channel Healing behind cover (Interruptible!)
      if (m.aiTacticState === 'healing') {
        if ((m.healChannelT || 0) > 0) {
          m.healChannelT = (m.healChannelT || 0) - 1;
          m.moveBlend = Math.max(0, m.moveBlend - 0.15);
          m.castingT = 5;
          const healPerTick = (m.maxHp * 0.28) / (m.healMaxT || 135);
          m.hp = Math.min(m.maxHp, m.hp + healPerTick);
          m.guardHp = Math.min(m.maxGuardHp, m.guardHp + 0.45);
          if ((m.healChannelT || 0) % 24 === 0) {
            this.impactEvents.push({
              x: m.x3d,
              y: this.floorY(m.x3d, m.z3d) + 0.5,
              z: m.z3d,
              color: '#4ade80',
              kind: 'heal_tick',
              radius: 2.8
            });
            Sound.tone(540, 0.07, 'sine', 0.07);
          }
          if (m.healChannelT <= 0) {
            m.aiTacticState = 'engage';
            m.coverTarget = null;
            const fx = 510 + (m.x3d / 71) * 380;
            this.spawnFloatingText(fx, GROUND_Y - 115, t('engRecoveredFloat'), '#4ade80', 19);
          }
          const targetFloorY = this.floorY(m.x3d, m.z3d);
          m.y3d = (m.y3d ?? targetFloorY) + (targetFloorY - (m.y3d ?? targetFloorY)) * 0.28;
          m.x = 510 + (m.x3d / 71) * 380;
          m.z = (m.z3d / 71) * 380;
          continue;
        }
        m.aiTacticState = 'engage';
      }

      // Crossbowman Out-of-Ammo Resupply Trigger (when 4-bolt magazine reaches 0)
      if (
        m.type === 'skeleton_crossbow' &&
        (m.ammo ?? 0) <= 0 &&
        m.aiTacticState === 'engage' &&
        (m.castingT || 0) <= 0 &&
        (m.reloadT || 0) <= 0 &&
        (m.precastTelegraphT || 0) <= 0
      ) {
        const occupied = new Set<number>();
        for (const other of this.enemyMinions) {
          if (other !== m && other.resupplyTarget) occupied.add(other.resupplyTarget.rackId);
        }
        m.resupplyTarget = findNearestAmmoRack(m.x3d, m.z3d, occupied);
        m.resupplyPauseT = 0;
        m.aiTacticState = 'resupplying';
        m.blockingT = 0;
        const fx = 510 + (m.x3d / 71) * 380;
        this.spawnFloatingText(fx, GROUND_Y - 115, t('engResupplyFloat'), '#38bdf8', 19);
        this.onKillFeed?.(t('engCrossbowResupplyFeed'), '#38bdf8');
        Sound.tone(310, 0.08, 'triangle', 0.07);
      }

      // Projectile Threat Scanner + Smart Shield + Agile Flanking Dashes
      const playerCasting = (this.p1.castingT || 0) > 0;
      const playerShieldBroken = (this.p1.shieldBrokenT || 0) > 0;
      if (playerCasting || playerShieldBroken) {
        if (m.cd > 6) m.cd -= 1;
      }

      if (
        m.dodgeT <= 0 &&
        m.blockingT <= 0 &&
        m.attackT <= 0 &&
        (m.castingT || 0) <= 0 &&
        (m.reloadT || 0) <= 0 &&
        m.aiTacticState === 'engage'
      ) {
        const dirX = dist > 0.01 ? dx / dist : 0;
        const dirZ = dist > 0.01 ? dz / dist : 1;
        const pYaw = ((this.p1 as any).yaw as number) ?? 0;
        const aimDot = Math.sin(pYaw) * (-dirX) + Math.cos(pYaw) * (-dirZ);
        const playerAimedAtMe = aimDot > 0.94 && dist < 29;

        let threatProj: Projectile | null = null;
        let closestProjDist = Infinity;
        for (const p of this.projectiles) {
          if (p.owner !== 1 || !p.pos3d || !p.vel3d) continue;
          const rx = m.x3d - p.pos3d.x;
          const rz = m.z3d - p.pos3d.z;
          const pDist = Math.hypot(rx, rz);
          if (pDist > tactics.reactionRange || pDist < 0.6) continue;
          const vLen = Math.hypot(p.vel3d.x, p.vel3d.z);
          if (vLen < 0.05) continue;
          const vxN = p.vel3d.x / vLen;
          const vzN = p.vel3d.z / vLen;
          const along = rx * vxN + rz * vzN;
          if (along <= 0) continue;
          const perp = Math.abs(rx * vzN - rz * vxN);
          if (perp < 3.8 && pDist < closestProjDist) {
            closestProjDist = pDist;
            threatProj = p;
          }
        }

        const stageDodgeMult =
          this.castleStage <= 1 ? 0 : this.castleStage === 2 ? 0.55 : this.castleStage === 3 ? 1.0 : 1.20;
        const stageBlockMult =
          this.castleStage <= 1 ? 0.25 : this.castleStage === 2 ? 0.70 : this.castleStage === 3 ? 1.0 : 1.15;

        if (threatProj && threatProj.vel3d) {
          const isGuardFocus = m.type === 'skeleton_guard' || m.type === 'skeleton_mage';
          const roll = Math.random();
          const dodgeCutoff = (isGuardFocus ? tactics.dodgeChance * 0.62 : tactics.dodgeChance) * stageDodgeMult;
          const blockCutoff =
            dodgeCutoff +
            (isGuardFocus ? tactics.blockChance * 1.15 : tactics.blockChance * 0.85) * stageBlockMult;

          if (stageDodgeMult > 0 && m.dodgeCd <= 0 && roll < dodgeCutoff) {
            const vLen = Math.hypot(threatProj.vel3d.x, threatProj.vel3d.z) || 1;
            const pvx = threatProj.vel3d.x / vLen;
            const pvz = threatProj.vel3d.z / vLen;
            const side: 1 | -1 = m.lastDodgeDir === 1 ? -1 : 1;
            m.lastDodgeDir = side;
            const dSpd = 0.64 + tactics.aiSpeed * 0.16;
            const doBackstep = dist < 10 && Math.random() < 0.35;
            if (doBackstep) {
              m.dodgeVx = (-dirX * 0.56 - pvz * side * 0.8) * dSpd;
              m.dodgeVz = (-dirZ * 0.56 + pvx * side * 0.8) * dSpd;
            } else {
              m.dodgeVx = -pvz * side * dSpd;
              m.dodgeVz = pvx * side * dSpd;
            }
            m.dodgeT = 12;
            if ((m.doubleDodgeLeft ?? 1) > 0) {
              m.doubleDodgeLeft = 0;
              m.dodgeCd = 16;
            } else {
              m.dodgeCd = Math.max(20, tactics.dodgeCooldown);
            }
            const fx = 510 + (m.x3d / 71) * 380;
            this.spawnParticles(fx, GROUND_Y - 75, 8, { color: '#cbd5e1', spdMin: 2, spdMax: 6 });
            this.spawnFloatingText(fx, GROUND_Y - 115, doBackstep ? t('engBackstepFloat') : t('engSkelDodgeFloat'), '#94a3b8', 17);
            Sound.tone(330, 0.07, 'sine', 0.07);
          } else if (m.guardHp >= 14 && roll < blockCutoff) {
            m.blockingT = 34 + Math.round(tactics.aiSpeed * 12);
            m.dodgeCd = Math.max(m.dodgeCd, 22);
          }
        } else if ((playerCasting || playerAimedAtMe) && dist < 27) {
          if (stageDodgeMult > 0 && m.dodgeCd <= 0 && Math.random() < 0.036 * tactics.aiSpeed * stageDodgeMult) {
            const side: 1 | -1 = m.lastDodgeDir === 1 ? -1 : 1;
            m.lastDodgeDir = side;
            const dSpd = 0.6 + tactics.aiSpeed * 0.14;
            const doBack = dist < 11 && Math.random() < 0.38;
            m.dodgeVx = (doBack ? -dirX * 0.6 - dirZ * side * 0.76 : -dirZ * side) * dSpd;
            m.dodgeVz = (doBack ? -dirZ * 0.6 + dirX * side * 0.76 : dirX * side) * dSpd;
            m.dodgeT = 11;
            m.dodgeCd = Math.max(24, Math.round(tactics.dodgeCooldown * 0.8));
            const fx = 510 + (m.x3d / 71) * 380;
            this.spawnFloatingText(fx, GROUND_Y - 115, doBack ? t('engBackstepFloat') : t('engSkelDodgeFloat'), '#94a3b8', 17);
            Sound.tone(320, 0.07, 'sine', 0.07);
          } else if (m.guardHp >= 16 && Math.random() < tactics.blockChance * 0.085 * stageBlockMult) {
            // Smart Guard: sudden snap shield against aimed reticle or winding cast
            m.blockingT = 30 + Math.round(tactics.aiSpeed * 12);
          }
        } else if (
          stageDodgeMult > 0 &&
          m.dodgeCd <= 0 &&
          dist > 8.0 &&
          dist < 28 &&
          (m.type === 'skeleton_warrior' || m.type === 'skeleton_berserker') &&
          (playerCasting || playerShieldBroken || Math.random() < 0.02 * tactics.aiSpeed * stageDodgeMult)
        ) {
          // Agile diagonal flanking dash to cut angles & pressure casting/broken player
          const side: 1 | -1 = m.lastDodgeDir === 1 ? -1 : 1;
          m.lastDodgeDir = side;
          const flankSpd = 0.56 + tactics.aiSpeed * 0.14;
          m.dodgeVx = (-dirZ * side * 0.72 + dirX * 0.68) * flankSpd;
          m.dodgeVz = (dirX * side * 0.72 + dirZ * 0.68) * flankSpd;
          m.dodgeT = 12;
          m.dodgeCd = Math.max(38, Math.round(tactics.dodgeCooldown * 0.8));
          const fx = 510 + (m.x3d / 71) * 380;
          this.spawnFloatingText(fx, GROUND_Y - 115, t('engFlankFloat'), '#f97316', 17);
          Sound.tone(350, 0.07, 'triangle', 0.07);
        }
      }

      // State transitions
      if (m.aiState === 'warning') {
        m.stateTimer--;
        if (m.stateTimer <= 0) {
          if (activeAttackersCount < maxActive) {
            m.aiState = 'active';
            activeAttackersCount++;
          } else {
            m.aiState = 'circling';
            m.stateTimer = 45 + Math.floor(Math.random() * 35);
          }
        }
      } else if (m.aiState === 'recover') {
        m.stateTimer--;
        if (m.stateTimer <= 0) {
          const waitingMate = this.enemyMinions.find(o => o !== m && o.aiState === 'circling');
          if (waitingMate && activeAttackersCount < maxActive) {
            waitingMate.aiState = 'active';
            activeAttackersCount++;
            m.aiState = 'circling';
            m.stateTimer = 45 + Math.floor(Math.random() * 35);
          } else if (activeAttackersCount < maxActive) {
            m.aiState = 'active';
            activeAttackersCount++;
          } else {
            m.aiState = 'circling';
            m.stateTimer = 45 + Math.floor(Math.random() * 35);
          }
        }
      } else if (m.aiState === 'circling') {
        if (activeAttackersCount < maxActive) {
          m.aiState = 'active';
          activeAttackersCount++;
        } else {
          m.stateTimer--;
          if (m.stateTimer <= 0) {
            m.orbitDir = m.orbitDir === 1 ? -1 : 1;
            m.stateTimer = 40 + Math.floor(Math.random() * 35);
          }
        }
      }

      const effSpd = m.spd * (0.84 + tactics.aiSpeed * 0.28);
      const walkRate = 0.105 * (effSpd / 0.12);
      const mCurY = m.y3d ?? this.floorY(m.x3d, m.z3d);

      // Apply dodge impulse or counter lunge before regular movement
      if (m.dodgeT > 0 && (m.dodgeVx || m.dodgeVz)) {
        const res = this.resolveCol(m.x3d + m.dodgeVx, m.z3d + m.dodgeVz, 1.15, this.boundLimit(), mCurY);
        m.x3d = res.x;
        m.z3d = res.z;
        m.dodgeVx *= 0.86;
        m.dodgeVz *= 0.86;
        m.moveBlend = Math.min(1, m.moveBlend + 0.12);
        m.walkCycle += walkRate * 1.4;
      } else if ((m.lungeVx || m.lungeVz) && m.attackT > 0) {
        const res = this.resolveCol(m.x3d + (m.lungeVx || 0), m.z3d + (m.lungeVz || 0), 1.15, this.boundLimit(), mCurY);
        m.x3d = res.x;
        m.z3d = res.z;
        m.lungeVx = (m.lungeVx || 0) * 0.84;
        m.lungeVz = (m.lungeVz || 0) * 0.84;
        if (Math.hypot(m.lungeVx || 0, m.lungeVz || 0) < 0.03) {
          m.lungeVx = 0;
          m.lungeVz = 0;
        }
      }

      // Movement & Attack Execution per State
      const trapAvoid = getTrapAvoidanceVector(m.x3d, m.z3d, this.arenaTraps);
      const trapPushX = trapAvoid.vx * effSpd * 1.35;
      const trapPushZ = trapAvoid.vz * effSpd * 1.35;

      if (m.aiTacticState === 'resupplying') {
        if (!m.resupplyTarget) {
          m.resupplyTarget = findNearestAmmoRack(m.x3d, m.z3d);
        }
        const rDx = m.resupplyTarget.x - m.x3d;
        const rDz = m.resupplyTarget.z - m.z3d;
        const rDist = Math.hypot(rDx, rDz);
        if ((m.resupplyPauseT || 0) > 0) {
          m.resupplyPauseT = (m.resupplyPauseT || 0) - 1;
          m.moveBlend = Math.max(0, m.moveBlend - 0.18);
          if (m.resupplyPauseT <= 0) {
            m.ammo = m.maxAmmo ?? 4;
            m.aiTacticState = 'engage';
            m.resupplyTarget = null;
            m.cd = 14;
            const fx = 510 + (m.x3d / 71) * 380;
            this.spawnFloatingText(fx, GROUND_Y - 120, t('engPlus4BoltsFloat'), '#38bdf8', 21);
            this.impactEvents.push({
              x: m.x3d,
              y: (m.y3d ?? this.floorY(m.x3d, m.z3d)) + 1.4,
              z: m.z3d,
              color: '#38bdf8',
              kind: 'ammo_pickup',
              radius: 3.0
            });
            Sound.power();
          }
        } else if (rDist <= 2.5) {
          m.resupplyPauseT = 36;
          m.moveBlend = Math.max(0, m.moveBlend - 0.15);
          Sound.tone(420, 0.08, 'triangle', 0.07);
        } else if (rDist > 0.05) {
          const sprintSpd = effSpd * 1.52;
          const res = this.resolveCol(
            m.x3d + (rDx / rDist) * sprintSpd + trapPushX,
            m.z3d + (rDz / rDist) * sprintSpd + trapPushZ,
            1.15,
            this.boundLimit(),
            mCurY
          );
          if (res.collided) {
            const steer = this.resolveCol(
              m.x3d + (-(rDz / rDist) * m.orbitDir) * sprintSpd,
              m.z3d + ((rDx / rDist) * m.orbitDir) * sprintSpd,
              1.15,
              this.boundLimit(),
              mCurY
            );
            m.x3d = steer.x;
            m.z3d = steer.z;
          } else {
            m.x3d = res.x;
            m.z3d = res.z;
          }
          m.moveBlend = Math.min(1, m.moveBlend + 0.1);
          m.walkCycle += walkRate * 1.45;
        }
      } else if (m.aiTacticState === 'retreating') {
        const dirX = dist > 0.01 ? dx / dist : 0;
        const dirZ = dist > 0.01 ? dz / dist : 1;
        const rx = -dirX * 0.9 + (-dirZ * m.orbitDir) * 0.58;
        const rz = -dirZ * 0.9 + (dirX * m.orbitDir) * 0.58;
        const rLen = Math.hypot(rx, rz) || 1;
        const retSpd = effSpd * 1.42;
        const res = this.resolveCol(
          m.x3d + (rx / rLen) * retSpd + trapPushX,
          m.z3d + (rz / rLen) * retSpd + trapPushZ,
          1.15,
          this.boundLimit(),
          mCurY
        );
        m.x3d = res.x;
        m.z3d = res.z;
        m.moveBlend = Math.min(1, m.moveBlend + 0.08);
        m.walkCycle += walkRate * 1.3;
        if ((m.retreatT || 0) <= 0 || dist > 38) {
          m.aiTacticState = 'engage';
          m.blockingT = 0;
          m.orbitDir = m.orbitDir === 1 ? -1 : 1;
          m.cd = Math.min(m.cd, 8);
          const lungeSpd = 0.56 + tactics.aiSpeed * 0.12;
          m.dodgeVx = (-dirZ * m.orbitDir * 0.65 + dirX * 0.72) * lungeSpd;
          m.dodgeVz = (dirX * m.orbitDir * 0.65 + dirZ * 0.72) * lungeSpd;
          m.dodgeT = 10;
        }
      } else if (m.aiTacticState === 'seeking_cover' && m.coverTarget) {
        const cDx = m.coverTarget.x - m.x3d;
        const cDz = m.coverTarget.z - m.z3d;
        const cDist = Math.hypot(cDx, cDz);
        const losHidden = !this.hasLos(m.x3d, m.z3d, px, pz);
        if (cDist < 2.6 || (losHidden && dist > 12)) {
          if ((m.healChargesLeft || 0) > 0 && m.hp / m.maxHp < 0.68) {
            m.aiTacticState = 'healing';
            m.healMaxT = 135;
            m.healChannelT = 135;
            m.healChargesLeft = (m.healChargesLeft || 0) - 1;
            const fx = 510 + (m.x3d / 71) * 380;
            this.spawnFloatingText(fx, GROUND_Y - 120, t('engEnemyHealingFloat'), '#4ade80', 20);
          } else {
            m.aiTacticState = 'in_cover';
            m.peekTimer = 34 + Math.floor(Math.random() * 22);
          }
        } else if (cDist > 0.05) {
          const rushSpd = effSpd * 1.5;
          const res = this.resolveCol(
            m.x3d + (cDx / cDist) * rushSpd + trapPushX,
            m.z3d + (cDz / cDist) * rushSpd + trapPushZ,
            1.15,
            this.boundLimit(),
            mCurY
          );
          if (res.collided) {
            const steer = this.resolveCol(
              m.x3d + (-(cDz / cDist) * m.orbitDir) * rushSpd,
              m.z3d + ((cDx / cDist) * m.orbitDir) * rushSpd,
              1.15,
              this.boundLimit(),
              mCurY
            );
            m.x3d = steer.x;
            m.z3d = steer.z;
          } else {
            m.x3d = res.x;
            m.z3d = res.z;
          }
          m.moveBlend = Math.min(1, m.moveBlend + 0.08);
          m.walkCycle += walkRate * 1.4;
        }
      } else if (m.aiTacticState === 'in_cover' && m.coverTarget) {
        m.moveBlend = Math.max(0, m.moveBlend - 0.14);
        if (m.blockingT <= 0 && m.guardHp >= 14 && Math.random() < 0.08) {
          m.blockingT = 26;
        }
        if ((m.peekTimer || 0) <= 0) {
          m.aiTacticState = 'peeking';
          m.peekTimer = 46;
        }
      } else if (m.aiTacticState === 'peeking' && m.coverTarget) {
        const pkX = m.coverTarget.peekX ?? m.coverTarget.x;
        const pkZ = m.coverTarget.peekZ ?? m.coverTarget.z;
        const pkDx = pkX - m.x3d;
        const pkDz = pkZ - m.z3d;
        const pkDist = Math.hypot(pkDx, pkDz);
        if (pkDist > 1.8) {
          const pkSpd = effSpd * 1.35;
          const res = this.resolveCol(m.x3d + (pkDx / pkDist) * pkSpd, m.z3d + (pkDz / pkDist) * pkSpd, 1.15, this.boundLimit(), mCurY);
          m.x3d = res.x;
          m.z3d = res.z;
          m.moveBlend = Math.min(1, m.moveBlend + 0.08);
          m.walkCycle += walkRate * 1.25;
        } else {
          m.aiTacticState = 'engage';
          m.coverTarget = null;
          m.cd = Math.min(m.cd, 6);
          if (!m.isRanged && dist > 3.5) {
            const dirX = dist > 0.01 ? dx / dist : 0;
            const dirZ = dist > 0.01 ? dz / dist : 1;
            m.dodgeVx = dirX * 0.5;
            m.dodgeVz = dirZ * 0.5;
            m.dodgeT = 10;
          }
        }
        if ((m.peekTimer || 0) <= 0) {
          m.aiTacticState = 'engage';
          m.coverTarget = null;
        }
      } else if (m.blockingT > 0) {
        // Slowly advance or strafe while holding shield up
        const dirX = dist > 0.01 ? dx / dist : 0;
        const dirZ = dist > 0.01 ? dz / dist : 1;
        const guardMove = m.isRanged ? (-dirZ * m.orbitDir * 0.55) : (dist > 4.2 ? dirX * 0.45 : 0);
        const guardMoveZ = m.isRanged ? (dirX * m.orbitDir * 0.55) : (dist > 4.2 ? dirZ * 0.45 : 0);
        if (guardMove !== 0 || guardMoveZ !== 0 || trapPushX !== 0 || trapPushZ !== 0) {
          const res = this.resolveCol(m.x3d + guardMove * effSpd + trapPushX, m.z3d + guardMoveZ * effSpd + trapPushZ, 1.15, this.boundLimit(), mCurY);
          m.x3d = res.x;
          m.z3d = res.z;
          m.moveBlend = Math.min(0.55, m.moveBlend + 0.06);
          m.walkCycle += walkRate * 0.55;
        } else {
          m.moveBlend = Math.max(0, m.moveBlend - 0.1);
        }
      } else if ((m.reloadT || 0) > 0) {
        // Visible crossbow bolt loading & bowstring draw animation
        m.reloadT = (m.reloadT || 0) - 1;
        m.moveBlend = Math.max(0, m.moveBlend - 0.15);
        if (m.reloadT <= 0) {
          m.castingT = 10;
        }
      } else if (m.castingT && m.castingT > 0) {
        m.castingT--;
        m.moveBlend = Math.max(0, m.moveBlend - 0.14);
        if (m.castingT === 1) {
          this.fireMinionRangedAttack(m, false, 0);
          if (Math.random() < tactics.burstChance) {
            this.fireMinionRangedAttack(m, false, (Math.random() < 0.5 ? 1 : -1) * 0.12);
          }
          if (m.type === 'skeleton_crossbow') {
            m.ammo = Math.max(0, (m.ammo ?? 1) - 1);
          }
        } else if (m.castingT === 0) {
          m.aiState = 'recover';
          m.stateTimer = Math.max(18, Math.round((34 + Math.random() * 18) / tactics.aiSpeed));
          activeAttackersCount = this.enemyMinions.filter(
            sk => sk !== m && (sk.aiState === 'active' || sk.attackT > 0 || (sk.castingT || 0) > 0)
          ).length;
        }
      } else if (m.attackT > 0) {
        m.attackT--;
        const dur = Math.max(1, m.attackDuration || 42);
        const hitFrame = Math.floor(dur * 0.42);
        const pY3d = (this.p1.y || 0) * 0.10;
        const mY3d = m.y3d ?? this.floorY(m.x3d, m.z3d);
        const inMeleeReach = dist <= 2.0 && Math.abs(pY3d - mY3d) <= 2.4 && this.hasLos(m.x3d, m.z3d, px, pz);
        if (m.attackT === hitFrame && inMeleeReach && this.p1.hp > 0 && this.p1.buffInvul <= 0) {
          const sparkX = (px + m.x3d) * 0.5;
          const sparkZ = (pz + m.z3d) * 0.5;
          const sparkY = Math.max(pY3d, mY3d) + 2.3;
          if (this.p1.blocking) {
            const isParry = (this.p1.blockTimer || 0) <= 18;
            if (isParry) {
              Sound.steelOnShield(true, m.x3d, m.z3d);
              this.impactEvents.push({ x: sparkX, y: sparkY, z: sparkZ, color: '#fbbf24', kind: 'melee_clash', radius: 3.4 });
              this.onCameraRecoil?.('parry', 1.15);
              this.p1.parrySuccess = 20;
              this.p1.riposteWindowT = 82;
              m.staggerT = 64;
              m.attackT = 0;
              this.spawnFloatingText(this.p1.x + 40, GROUND_Y - 120, t('engParryFloat'), '#fbbf24', 24);
              this.onStateChange?.();
              this.applyMinionDamage(m, 16, {
                sourceLabel: '⚔',
                color: '#fbbf24',
                bypassCapMult: 1.25,
                knockFromX: px,
                knockFromZ: pz,
                forceStagger: true,
                sparks: true
              });
              if (m.hp <= 0) {
                i--;
                continue;
              }
            } else {
              this.consumePlayerShield(m.dmg, true, m.x3d, m.z3d);
              this.impactEvents.push({ x: sparkX, y: sparkY, z: sparkZ, color: '#fde047', kind: 'melee_clash', radius: 2.5 });
              this.onCameraRecoil?.('block', 0.72);
              this.spawnFloatingText(this.p1.x + 40, GROUND_Y - 100, t('engBlockFloat'), '#4ade80', 20);
            }
          } else {
            const perkMods = calculatePerkModifiers(this.save.perks);
            const diffCfg = this.getDiffTactics();
            const shieldGearDr = getShieldGearBonus(this.save).drBonus;
            const shieldSkillDr = Math.max(0, (this.save.skills?.shieldMastery || 1) - 1) * 0.02;
            const rpgDr = Math.min(0.45, shieldGearDr + shieldSkillDr);
            const finalDmg = Math.max(
              2,
              Math.round(m.dmg * (1 - this.armorDR()) * (1 - perkMods.damageReduction) * (1 - (diffCfg.playerDrBonus || 0)) * (1 - rpgDr))
            );
            this.p1.hp = Math.max(0, this.p1.hp - finalDmg);
            this.p1.hurtT = 14;
            Sound.hit(1, m.x3d, m.z3d);
            const meleeSrc = m.type === 'skeleton_berserker' ? t('engSrcSkelAxes') : t('engSrcSkelSword');
            this.emitPlayerHurtFeedback(m.x3d, m.z3d, meleeSrc, finalDmg);
            this.spawnFloatingText(this.p1.x + 40, GROUND_Y - 120, `-${finalDmg} 💀`, '#f87171', 24);
            this.tryCheatDeath();
            this.checkWin();
          }
        }
        if (m.attackT === 0) {
          m.aiState = 'recover';
          m.stateTimer = Math.max(16, Math.round((34 + Math.random() * 18) / tactics.aiSpeed));
          activeAttackersCount = this.enemyMinions.filter(
            sk => sk !== m && (sk.aiState === 'active' || sk.attackT > 0 || (sk.castingT || 0) > 0)
          ).length;
        }
        m.moveBlend = Math.max(0, m.moveBlend - 0.12);
      } else if (m.dodgeT > 0) {
        // Movement already handled by dodge impulse
      } else if (m.aiState === 'warning') {
        m.moveBlend = Math.max(0, m.moveBlend - 0.12);
      } else if (m.aiState === 'circling') {
        const dirX = dist > 0.01 ? dx / dist : 0;
        const dirZ = dist > 0.01 ? dz / dist : 1;
        const tanX = -dirZ * m.orbitDir;
        const tanZ = dirX * m.orbitDir;
        const radialErr = Math.max(-1, Math.min(1, (dist - m.orbitDist) * 0.25));
        let moveX = dirX * radialErr + tanX * 0.92;
        let moveZ = dirZ * radialErr + tanZ * 0.92;
        const mLen = Math.hypot(moveX, moveZ) || 1;
        moveX /= mLen;
        moveZ /= mLen;
        const rawX = m.x3d + moveX * effSpd * 0.9 + trapPushX;
        const rawZ = m.z3d + moveZ * effSpd * 0.9 + trapPushZ;
        const resolved = this.resolveCol(rawX, rawZ, 1.15, Math.max(20, this.boundLimit() - 3), mCurY);
        if (resolved.collided || Math.abs(rawX) > this.boundLimit() - 5 || Math.abs(rawZ) > this.boundLimit() - 5) {
          m.orbitDir = m.orbitDir === 1 ? -1 : 1;
        }
        m.x3d = resolved.x;
        m.z3d = resolved.z;
        m.moveBlend = Math.min(0.9, m.moveBlend + 0.06);
        m.walkCycle += walkRate * 0.92;
      } else if (m.aiState === 'recover') {
        if (dist < 4.8 && dist > 0.01) {
          const resolved = this.resolveCol(
            m.x3d - (dx / dist) * effSpd * 0.6 + trapPushX,
            m.z3d - (dz / dist) * effSpd * 0.6 + trapPushZ,
            1.15,
            this.boundLimit(),
            mCurY
          );
          m.x3d = resolved.x;
          m.z3d = resolved.z;
          m.moveBlend = Math.min(0.65, m.moveBlend + 0.05);
          m.walkCycle += walkRate * 0.72;
        } else {
          m.moveBlend = Math.max(0, m.moveBlend - 0.1);
        }
      } else if (m.isRanged) {
        const pref = m.preferredRange || 19;
        const dirX = dist > 0.01 ? dx / dist : 0;
        const dirZ = dist > 0.01 ? dz / dist : 1;
        const isCrossbow = m.type === 'skeleton_crossbow';
        const hasAmmo = !isCrossbow || (m.ammo ?? 0) > 0;

        if (hasAmmo && m.cd <= 0 && dist < 44 && dist > 4.8 && this.hasLos(m.x3d, m.z3d, px, pz)) {
          if (isCrossbow) {
            const rDur = Math.max(26, Math.round(36 / Math.max(0.9, tactics.aiSpeed)));
            m.reloadMaxT = rDur;
            m.reloadT = rDur;
            m.cd = Math.max(58, Math.round((108 + Math.random() * 28) / tactics.aiSpeed));
            Sound.tone(185, 0.14, 'triangle', 0.07);
          } else {
            m.castingT = Math.max(18, Math.round(30 / Math.max(0.85, tactics.aiSpeed)));
            m.cd = Math.max(55, Math.round((115 + Math.random() * 40) / tactics.aiSpeed));
          }
          m.moveBlend = Math.max(0, m.moveBlend - 0.14);
        } else if (dist < pref - 4.5 && dist > 0.01) {
          const resolved = this.resolveCol(
            m.x3d - dirX * effSpd * 0.9 + trapPushX,
            m.z3d - dirZ * effSpd * 0.9 + trapPushZ,
            1.15,
            this.boundLimit(),
            mCurY
          );
          m.x3d = resolved.x;
          m.z3d = resolved.z;
          m.moveBlend = Math.min(0.92, m.moveBlend + 0.06);
          m.walkCycle += walkRate * 0.92;
        } else if (dist > pref + 4.5) {
          const resolved = this.resolveCol(
            m.x3d + dirX * effSpd + trapPushX,
            m.z3d + dirZ * effSpd + trapPushZ,
            1.15,
            this.boundLimit(),
            mCurY
          );
          if (resolved.collided) {
            const steer = this.resolveCol(
              m.x3d + (-dirZ * m.orbitDir) * effSpd * 0.9,
              m.z3d + (dirX * m.orbitDir) * effSpd * 0.9,
              1.15,
              this.boundLimit(),
              mCurY
            );
            if (steer.collided) m.orbitDir = m.orbitDir === 1 ? -1 : 1;
            m.x3d = steer.x;
            m.z3d = steer.z;
          } else {
            m.x3d = resolved.x;
            m.z3d = resolved.z;
          }
          m.moveBlend = Math.min(1, m.moveBlend + 0.06);
          m.walkCycle += walkRate;
        } else {
          const tanX = -dirZ * m.orbitDir;
          const tanZ = dirX * m.orbitDir;
          const rawX = m.x3d + tanX * effSpd * 0.85 + trapPushX;
          const rawZ = m.z3d + tanZ * effSpd * 0.85 + trapPushZ;
          const resolved = this.resolveCol(rawX, rawZ, 1.15, Math.max(20, this.boundLimit() - 3), mCurY);
          if (resolved.collided || Math.abs(rawX) > this.boundLimit() - 5 || Math.abs(rawZ) > this.boundLimit() - 5) {
            m.orbitDir = m.orbitDir === 1 ? -1 : 1;
          }
          m.x3d = resolved.x;
          m.z3d = resolved.z;
          m.moveBlend = Math.min(0.8, m.moveBlend + 0.05);
          m.walkCycle += walkRate * 0.85;
        }
      } else if (dist > 2.0 || Math.abs((this.p1.y || 0) * 0.10 - (m.y3d ?? this.floorY(m.x3d, m.z3d))) > 2.4 || !this.hasLos(m.x3d, m.z3d, px, pz)) {
        let sepX = 0;
        let sepZ = 0;
        for (let j = 0; j < this.enemyMinions.length; j++) {
          if (i === j) continue;
          const o = this.enemyMinions[j];
          const sdx = m.x3d - o.x3d;
          const sdz = m.z3d - o.z3d;
          const sDist = Math.hypot(sdx, sdz);
          if (sDist < 4.0 && sDist > 0.01) {
            sepX += (sdx / sDist) * (4.0 - sDist) * 0.06;
            sepZ += (sdz / sDist) * (4.0 - sDist) * 0.06;
          }
        }
        const dirX = dist > 0.01 ? dx / dist : 0;
        const dirZ = dist > 0.01 ? dz / dist : 0;
        // Flank weave when approaching so player cannot easily snipe in straight line
        const flankWeave = dist > 7 ? Math.sin(this.time * 0.004 + m.id) * 0.36 * m.orbitDir : 0;
        const advX = dirX + (-dirZ * flankWeave);
        const advZ = dirZ + (dirX * flankWeave);
        const advLen = Math.hypot(advX, advZ) || 1;
        const resolved = this.resolveCol(
          m.x3d + (advX / advLen) * effSpd + sepX + trapPushX,
          m.z3d + (advZ / advLen) * effSpd + sepZ + trapPushZ,
          1.15,
          this.boundLimit(),
          mCurY
        );
        if (resolved.collided) {
          const steer = this.resolveCol(
            resolved.x + (-dirZ * m.orbitDir) * effSpd * 0.95,
            resolved.z + (dirX * m.orbitDir) * effSpd * 0.95,
            1.15,
            this.boundLimit(),
            mCurY
          );
          if (steer.collided) m.orbitDir = m.orbitDir === 1 ? -1 : 1;
          m.x3d = steer.x;
          m.z3d = steer.z;
        } else {
          m.x3d = resolved.x;
          m.z3d = resolved.z;
        }
        m.moveBlend = Math.min(1, m.moveBlend + 0.06);
        m.walkCycle += walkRate;
      } else {
        m.moveBlend = Math.max(0, m.moveBlend - 0.1);
        if (m.cd <= 0) {
          const dur = Math.max(28, Math.round((m.attackDuration || 42) / Math.max(0.85, Math.min(1.25, tactics.aiSpeed))));
          m.attackDuration = dur;
          m.attackT = dur;
          m.cd = Math.max(36, Math.round((64 + Math.random() * 28) / tactics.aiSpeed));
          m.comboStep = (m.comboStep % 3) + 1;
          Sound.swordSwing(0.95, m.x3d, m.z3d);
          if (playerCasting || playerShieldBroken) {
            const pDirX = dist > 0.01 ? dx / dist : 0;
            const pDirZ = dist > 0.01 ? dz / dist : 1;
            m.lungeVx = pDirX * 0.28;
            m.lungeVz = pDirZ * 0.28;
          }
        }
      }

      // Synchronized spatial stone footsteps for moving skeletons
      if (this.is3DMode && m.moveBlend > 0.25 && m.dodgeT <= 0) {
        const stepIdx = Math.floor(m.walkCycle / Math.PI);
        if (stepIdx !== (m.footstepAccum ?? -1)) {
          m.footstepAccum = stepIdx;
          Sound.footstepStone(m.type === 'skeleton_guard' || m.type === 'skeleton_berserker', m.x3d, m.z3d);
        }
      }

      const targetFloorY = this.floorY(m.x3d, m.z3d);
      m.y3d = (m.y3d ?? targetFloorY) + (targetFloorY - (m.y3d ?? targetFloorY)) * 0.28;
      m.x = 510 + (m.x3d / 71) * 380;
      m.z = (m.z3d / 71) * 380;
    }
  }

  public addXP(amount: number) {
    const diff = DIFFICULTIES[this.save.difficulty || 'normal'] || DIFFICULTIES.normal;
    const gained = Math.round(amount * diff.xpMult);
    if ((this.save.playerLevel || 1) >= MAX_LEVEL) return;
    this.save.playerXP = (this.save.playerXP || 0) + gained;
    while ((this.save.playerLevel || 1) < MAX_LEVEL && (this.save.playerXP || 0) >= XP_TABLE[this.save.playerLevel || 1]) {
      this.save.playerXP -= XP_TABLE[this.save.playerLevel || 1];
      this.save.playerLevel = (this.save.playerLevel || 1) + 1;
      this.save.skillPoints = (this.save.skillPoints || 0) + 2;
      this.enlightenmentLevel = this.save.playerLevel;
      this.enlightenmentT = 3.2;
      Sound.enlightenmentLevelUp();
      this.onLevelUpFlash?.();
      this.onEnlightenment?.(this.save.playerLevel);
      if (this.p1) {
        this.spawnFloatingText(this.p1.x + 40, GROUND_Y - this.p1.y - 140, t('engLevelUpFloat', { lvl: this.save.playerLevel }), '#fbbf24', 40);
        const bonus = LEVEL_BONUS(this.save.playerLevel);
        const tomeHp = this.save.ancientTomes?.vitality_nexus ? 60 : 0;
        const tomeMana = (this.save.ancientTomes?.mana_fountain ? 30 : 0) + (this.save.ancientTomes?.altar_grimoire ? 15 : 0);
        const skills = this.save.skills || DEFAULT_HERO_SKILLS;
        const ancientMana = Math.max(0, (skills.ancientKnowledge || 1) - 1) * 6;
        const armorSum =
          (this.save.armor.cloak || 0) +
          (this.save.armor.boots || 0) +
          (this.save.armor.ring || 0) +
          (this.save.armor.amulet || 0);
        const shieldSkill = Math.max(0, (skills.shieldMastery || 1) - 1) * 15;
        this.p1.maxHp = 100 + this.armorHP() + tomeHp + bonus.hp;
        this.p1.hp = this.p1.maxHp;
        this.manaMax = (this.save.permManaMax || 100) + tomeMana + bonus.mana + ancientMana;
        this.mana = this.manaMax;
        this.p1.maxGuardHp =
          100 + armorSum * 6 + Math.floor(this.save.playerLevel * 3) + shieldSkill + getShieldGearBonus(this.save).guardBonus;
        this.p1.guardHp = this.p1.maxGuardHp;
        this.p1.stamina = this.p1.maxStamina ?? 100;
        if (this.is3DMode) {
          const px = ((this.p1 as any).x3d as number) ?? -20;
          const pz = ((this.p1 as any).z3d as number) ?? 0;
          this.impactEvents.push({
            x: px,
            y: this.floorY(px, pz),
            z: pz,
            color: '#fde047',
            kind: 'enlightenment',
            radius: 6.5
          });
        }
      }
      this.onKillFeed?.(t('engLevelUpFeed', { lvl: this.save.playerLevel, hp: LEVEL_BONUS(this.save.playerLevel).hp }), '#fbbf24');
    }
    this.notifySave('xp_gain');
    this.checkAchievements();
  }

  public advanceStoryQuest(id: string, delta = 1, absolute = false) {
    if (!this.save.storyQuests) {
      this.save.storyQuests = createDefaultStoryQuests();
    }
    const def = STORY_QUEST_DEFS.find(q => q.id === id);
    if (!def) return;
    if (!this.save.storyQuests[id]) {
      this.save.storyQuests[id] = { prog: 0, target: def.target, done: false };
    }
    const entry = this.save.storyQuests[id];
    const wasDone = entry.done;
    entry.target = def.target;
    entry.prog = Math.min(def.target, absolute ? Math.max(entry.prog, delta) : entry.prog + delta);
    if (!wasDone && entry.prog >= def.target) {
      entry.done = true;
      this.save.coins += def.rewardCoins;
      Sound.coin();
      const lang = getCurrentLanguage();
      const title = def.title[lang] || def.title.ru;
      this.onKillFeed?.(`${def.icon} ${title} (+${def.rewardCoins}🪙)`, '#fbbf24');
      if (this.p1) {
        this.spawnFloatingText(this.p1.x + 40, GROUND_Y - this.p1.y - 155, `${def.icon} +${def.rewardCoins}🪙`, '#fbbf24', 24);
      }
      this.addXP(def.rewardXp);
      this.notifySave('story_quest');
      this.onStateChange?.();
    }
  }

  public spendSkillPoint(stat: keyof HeroSkillsLP): boolean {
    if ((this.save.skillPoints || 0) <= 0) return false;
    if (!this.save.skills) {
      this.save.skills = { ...DEFAULT_HERO_SKILLS };
    }
    this.save.skillPoints = Math.max(0, (this.save.skillPoints || 0) - 1);
    this.save.skills[stat] = (this.save.skills[stat] || 1) + 1;

    if (this.p1) {
      const skills = this.save.skills;
      const bonus = LEVEL_BONUS(this.save.playerLevel || 1);
      const tomeMana = (this.save.ancientTomes?.mana_fountain ? 30 : 0) + (this.save.ancientTomes?.altar_grimoire ? 15 : 0);
      this.manaMax = (this.save.permManaMax || 100) + tomeMana + bonus.mana + Math.max(0, (skills.ancientKnowledge || 1) - 1) * 6;
      if (stat === 'ancientKnowledge') this.mana = Math.min(this.manaMax, this.mana + 6);
      const armorSum =
        (this.save.armor.cloak || 0) +
        (this.save.armor.boots || 0) +
        (this.save.armor.ring || 0) +
        (this.save.armor.amulet || 0);
      this.p1.maxGuardHp =
        100 +
        armorSum * 6 +
        Math.floor((this.save.playerLevel || 1) * 3) +
        Math.max(0, (skills.shieldMastery || 1) - 1) * 15 +
        getShieldGearBonus(this.save).guardBonus;
      if (stat === 'shieldMastery') {
        this.p1.guardHp = Math.min(this.p1.maxGuardHp, (this.p1.guardHp ?? 0) + 15);
      }
    }
    Sound.perkSelect();
    this.advanceStoryQuest('enlightenment_path', 1, true);
    this.notifySave('skill_lp');
    this.onStateChange?.();
    return true;
  }

  public equipGearItem(itemId: string): boolean {
    const def = RPG_GEAR_CATALOG[itemId];
    if (!def || (this.save.gearInventory?.[itemId] || 0) < 1) return false;
    if (def.kind === 'sword') this.save.equippedSword = itemId;
    else if (def.kind === 'shield') this.save.equippedShield = itemId;
    else this.save.equippedCard = itemId;

    if (this.p1) {
      const skills = this.save.skills || DEFAULT_HERO_SKILLS;
      const armorSum =
        (this.save.armor.cloak || 0) +
        (this.save.armor.boots || 0) +
        (this.save.armor.ring || 0) +
        (this.save.armor.amulet || 0);
      this.p1.maxGuardHp =
        100 +
        armorSum * 6 +
        Math.floor((this.save.playerLevel || 1) * 3) +
        Math.max(0, (skills.shieldMastery || 1) - 1) * 15 +
        getShieldGearBonus(this.save).guardBonus;
      this.p1.guardHp = Math.min(this.p1.maxGuardHp, this.p1.guardHp ?? this.p1.maxGuardHp);
    }
    if (def.kind === 'sword') Sound.weaponDraw(true);
    else Sound.coin();
    this.notifySave('equip_gear');
    this.onStateChange?.();
    return true;
  }

  public fuseGearItem(itemId: string): boolean {
    const def = RPG_GEAR_CATALOG[itemId];
    if (!def || !this.save.gearInventory || (this.save.gearInventory[itemId] || 0) < 2) return false;
    if (!this.save.itemRanks) this.save.itemRanks = {};
    this.save.gearInventory[itemId] -= 1;
    this.save.itemRanks[itemId] = (this.save.itemRanks[itemId] || 1) + 1;

    if (def.kind === 'sword' && !this.save.equippedSword) this.save.equippedSword = itemId;
    if (def.kind === 'shield' && !this.save.equippedShield) this.save.equippedShield = itemId;
    if (def.kind === 'card' && !this.save.equippedCard) this.save.equippedCard = itemId;

    Sound.merge();
    this.advanceStoryQuest('forge_fusion', 1, true);
    this.notifySave('fuse_gear');
    this.onStateChange?.();
    return true;
  }

  public triggerNpcDialogOption(npcKey: NpcMageKey, opt: DialogOption): void {
    if (!this.save.metMages) this.save.metMages = {};
    this.save.metMages[npcKey] = true;
    const metCount = Object.values(this.save.metMages).filter(Boolean).length;
    if (npcKey === 'saturas') {
      this.advanceStoryQuest('meet_saturas', 1, true);
    }
    this.advanceStoryQuest('meet_all_mages', metCount, true);

    if (opt.action === 'heal_blessing') {
      if (this.p1) {
        this.p1.hp = Math.min(this.p1.maxHp, this.p1.hp + 55);
        this.p1.guardHp = this.p1.maxGuardHp ?? 100;
        this.p1.stamina = this.p1.maxStamina ?? 100;
        if (npcKey === 'pyrokar') {
          this.p1.buffFireDmg = Math.max(this.p1.buffFireDmg || 0, 1200);
        }
      }
      this.mana = Math.min(this.manaMax, this.mana + 50);
      Sound.power();
    } else if (opt.action === 'teach_spell' || opt.action === 'gift_card') {
      if (opt.spellId) {
        this.save.unlocked.spells[opt.spellId] = true;
        this.save.activeSpell = opt.spellId;
      }
      if (opt.cardId && RPG_GEAR_CATALOG[opt.cardId]) {
        if (!this.save.gearInventory) this.save.gearInventory = {};
        if (!this.save.itemRanks) this.save.itemRanks = {};
        this.save.gearInventory[opt.cardId] = (this.save.gearInventory[opt.cardId] || 0) + 1;
        if (!this.save.itemRanks[opt.cardId]) this.save.itemRanks[opt.cardId] = 1;
        const gDef = RPG_GEAR_CATALOG[opt.cardId];
        if (gDef.kind === 'sword' && !this.save.equippedSword) this.save.equippedSword = opt.cardId;
        else if (gDef.kind === 'shield' && !this.save.equippedShield) this.save.equippedShield = opt.cardId;
        else if (gDef.kind === 'card' && (!this.save.equippedCard || this.save.equippedCard === 'card_fire')) {
          this.save.equippedCard = opt.cardId;
        }
      }
      Sound.power();
    }

    this.notifySave('npc_dialog');
    this.onStateChange?.();
  }

  private addWandXP(amount: number) {
    const l = this.save.activeWand;
    if (this.save.wandStars[l] === undefined) this.save.wandStars[l] = 0;
    if (this.save.wandStars[l] >= 300) return;
    const before = this.wandStarsLvl(l);
    this.save.wandStars[l] = Math.min(300, this.save.wandStars[l] + amount);
    const after = this.wandStarsLvl(l);
    if (after > before) {
      Sound.level();
      this.onLevelUpFlash?.();
      if (this.p1) this.spawnFloatingText(this.p1.x + 40, 360, t('engWandStarFloat', { stars: after, pct: after * 10 }), '#fbbf24', 22);
      this.onKillFeed?.(t('engWandStarFeed', { lvl: l, stars: after }), '#fbbf24');
      this.notifySave('wand_upgrade');
      this.checkAchievements();
    }
  }

  public addSchoolXP(schoolKey: 'destruction' | 'restoration' | 'alteration' | 'conjuration', amt: number) {
    if (!this.save.magicSchools) {
      this.save.magicSchools = getDefaultSkyrimSchools();
    }
    const s = this.save.magicSchools[schoolKey];
    if (!s || s.level >= 100) return;
    s.xp += amt;
    let didLevelUp = false;
    while (s.xp >= s.xpNext && s.level < 100) {
      s.xp -= s.xpNext;
      s.level++;
      s.xpNext = Math.round(s.xpNext * 1.22);
      this.save.perkPoints = (this.save.perkPoints || 0) + 1;
      didLevelUp = true;
      const schoolName = getSkyrimSchoolInfo(schoolKey).name || schoolKey;
      this.spawnFloatingText(this.p1?.x || 450, 180, t('engSkillUpFloat', { school: schoolName.toUpperCase(), lvl: s.level }), '#38bdf8', 30);
      this.onKillFeed?.(t('engSkillUpFeed', { school: schoolName.toUpperCase(), lvl: s.level }), '#38bdf8');
      this.onLevelUpFlash?.();
    }
    if (didLevelUp) {
      Sound.skyrimSkillUp();
    }
    this.notifySave('school_xp');
    this.onStateChange?.();
  }

  private getSummonTarget(): { x: number; y: number; z: number; isMinion: boolean; minion?: EnemyMinion } | null {
    if (this.p2 && !this.p2.waitingInAmbush && this.p2.hp > 0) {
      return {
        x: this.is3DMode ? this.p2.x : this.p2.x + 80,
        y: GROUND_Y - this.p2.y - 100,
        z: this.p2.z || 0,
        isMinion: false
      };
    }
    const m = this.enemyMinions[0];
    if (m && m.hp > 0) {
      return {
        x: m.x,
        y: GROUND_Y - 80,
        z: m.z || 0,
        isMinion: true,
        minion: m
      };
    }
    return null;
  }

  private updateSummons() {
    const perkMods = calculatePerkModifiers(this.save.perks);
    const burnTick = perkMods.petFireAura && Math.floor(this.time) % 60 === 0;
    for (let i = this.summons.length - 1; i >= 0; i--) {
      const s = this.summons[i];
      if (s.attackT > 0) s.attackT--;
      if (s.hurtT > 0) s.hurtT--;
      if (!this.p1) continue;

      const tgt = this.getSummonTarget();

      // Conjuration Perk: Elemental Potency (burning aura around familiars)
      if (burnTick && tgt) {
        const auraDmg = Math.max(2, Math.round((3 + s.level * 2) * perkMods.petDmgMult));
        if (tgt.isMinion && tgt.minion) {
          this.applyMinionDamage(tgt.minion, auraDmg, { sourceLabel: '🔥', color: '#fb923c' });
        } else if (this.p2 && !this.p2.waitingInAmbush) {
          this.dealDamageToEnemy(auraDmg, tgt.x, tgt.y, true);
        }
      }

      if (s.cfg.fly) {
        const t = this.time * 0.001;
        const orbitX = this.p1.x + 80 + Math.sin(t * 1.2 + s.bobPhase) * 70;
        const orbitY = s.baseY + Math.sin(t * 2 + s.bobPhase) * 40;
        s.x += (orbitX - s.x) * 0.08;
        s.y += (orbitY - s.y) * 0.08;
        s.phaseT--;
        if (s.phaseT <= 0 && tgt) {
          if (s.cfg.ranged) {
            this.fireDragonBall(s);
            s.phaseT = 180 - s.level * 20 + Math.random() * 40;
          } else {
            if (Math.abs(tgt.x - s.x) < 500) this.batDive(s);
            s.phaseT = 120 - s.level * 10 + Math.random() * 30;
          }
        }
      } else {
        const targetX = tgt ? (tgt.isMinion ? tgt.x : tgt.x) : 800;
        const dist = targetX - s.x;
        const spd = 1.2 + s.level * 0.25;
        if (Math.abs(dist) > 40) {
          s.x += Math.sign(dist) * spd;
          s.facing = Math.sign(dist);
        }
        s.attackCd--;
        if (Math.abs(dist) < 70 && s.attackCd <= 0 && tgt) {
          s.attackCd = 190 - s.level * 20;
          const baseDmg = Math.round((s.cfg.dmg + s.level) * perkMods.petDmgMult);
          if (tgt.isMinion && tgt.minion) {
            this.applyMinionDamage(tgt.minion, baseDmg, { color: '#fbbf24', isPet: true });
            if (perkMods.twinSouls) tgt.minion.cd = Math.max(tgt.minion.cd, 60);
          } else if (this.p2 && !this.p2.waitingInAmbush) {
            const pX3 = this.p1?.x3d ?? -20;
            const pZ3 = this.p1?.z3d ?? 0;
            const eX3 = this.p2.x3d ?? 26;
            const eZ3 = this.p2.z3d ?? 0;
            const silentPet = this.is3DMode && Math.hypot(eX3 - pX3, eZ3 - pZ3) > 14;
            this.dealDamageToEnemy(baseDmg, s.x, 480, silentPet);
            if (s.cfg.poison) {
              this.p2.poison = Math.min(50, (this.p2.poison || 0) + s.cfg.poison + s.level);
            }
            if (perkMods.twinSouls) {
              this.p2.slow = Math.max(this.p2.slow || 0, 75);
              this.p2.shocked = Math.max(this.p2.shocked || 0, 75);
            }
            this.spawnParticles(this.p2.x + 20, 480, 8, { color: s.cfg.color, spdMin: 2, spdMax: 5, size: 3 });
          }
          s.attackT = 20;
          this.trackQuest('pet10', 1);
          this.addSchoolXP('conjuration', 4);
        }
      }
    }
  }

  private fireDragonBall(s: SummonPet) {
    const tgt = this.getSummonTarget();
    if (!tgt) return;
    const perkMods = calculatePerkModifiers(this.save.perks);
    const petDmg = Math.round((4 + s.level * 2) * perkMods.petDmgMult);
    if (this.is3DMode && this.p1) {
      const px = ((this.p1 as any).x3d as number) ?? -20;
      const pz = ((this.p1 as any).z3d as number) ?? 0;
      const pFloor = this.floorY(px, pz);
      const ox = px + Math.cos(this.time * 0.04) * 3.4;
      const oy = pFloor + 4.0;
      const oz = pz + Math.sin(this.time * 0.04) * 3.4;
      const tx = tgt.isMinion && tgt.minion ? tgt.minion.x3d : (((this.p2 as any)?.x3d as number) ?? 26);
      const tz = tgt.isMinion && tgt.minion ? tgt.minion.z3d : (((this.p2 as any)?.z3d as number) ?? 0);
      const ty = this.floorY(tx, tz) + 2.4;
      const dx = tx - ox;
      const dy = ty - oy;
      const dz = tz - oz;
      const d = Math.hypot(dx, dy, dz) || 1;
      const spd = 1.25;
      this.projectiles.push({
        id: this.nextProjId++,
        x: 510 + (ox / 71) * 380,
        y: 520 - oy / 0.08,
        z: (oz / 71) * 380,
        vx: ((dx / d) * spd / 71) * 380,
        vy: -((dy / d) * spd) / 0.08,
        vz: ((dz / d) * spd / 71) * 380,
        pos3d: { x: ox, y: oy, z: oz },
        vel3d: { x: (dx / d) * spd, y: (dy / d) * spd, z: (dz / d) * spd },
        owner: 1,
        isPet: true,
        dmg: petDmg,
        slow: perkMods.twinSouls ? 60 : 0,
        element: s.type === 'spirit' ? 'arcane' : 'fire',
        life: 110,
        r: 12,
        hitEntities: null
      });
      Sound.cast(s.type === 'spirit' ? 'arcane' : 'fire');
      this.addSchoolXP('conjuration', 2);
      return;
    }
    const tx = tgt.x;
    const ty = tgt.y;
    const tz = tgt.z;
    const sx = s.x;
    const sy = GROUND_Y - s.y - 20;
    const sz = this.p1 ? this.p1.z || 0 : 0;
    const dx = tx - sx;
    const dy = ty - sy;
    const dz = tz - sz;
    const d = Math.hypot(dx, dy) || 1;
    const spd = 9;
    this.projectiles.push({
      id: this.nextProjId++,
      x: sx,
      y: sy,
      z: sz,
      vx: (dx / d) * spd,
      vy: (dy / d) * spd,
      vz: 0,
      owner: 1,
      isPet: true,
      dmg: Math.round((2 + s.level) * perkMods.petDmgMult),
      slow: perkMods.twinSouls ? 60 : 0,
      element: 'fire',
      life: 100,
      r: 10,
      hitEntities: null
    });
    Sound.cast('fire');
    this.addSchoolXP('conjuration', 2);
  }

  private batDive(s: SummonPet) {
    const tgt = this.getSummonTarget();
    if (!tgt) return;
    const perkMods = calculatePerkModifiers(this.save.perks);
    const tx = tgt.x;
    const ty = tgt.y;
    const tz = tgt.z;
    const sz = this.p1 ? this.p1.z || 0 : 0;
    const dx = tx - s.x;
    const dy = ty - (GROUND_Y - s.y);
    const dz = tz - sz;
    const d = this.is3DMode ? (Math.hypot(dx, dy, dz) || 1) : (Math.hypot(dx, dy) || 1);
    const spd = 11;
    this.projectiles.push({
      id: this.nextProjId++,
      x: s.x,
      y: GROUND_Y - s.y,
      z: sz,
      vx: (dx / d) * spd,
      vy: (dy / d) * spd,
      vz: this.is3DMode ? (dz / d) * spd : 0,
      owner: 1,
      isPet: true,
      isBat: true,
      dmg: Math.round((2 + s.level) * perkMods.petDmgMult),
      slow: perkMods.twinSouls ? 60 : 0,
      element: 'wind',
      life: 60,
      r: 9,
      hitEntities: null
    });
    Sound.tone(600, 0.08, 'sine', 0.07);
  }

  private spawnChest() {
    const x = 140 + Math.random() * (CANVAS_W - 280);
    const z = (Math.random() - 0.5) * 320;
    // Land near chest height above arena stone floor (c3dY ~ 2.0–4.0m)
    const targetY = this.is3DMode ? 468 + Math.random() * 24 : 260 + Math.random() * 120;
    const isWounded = Boolean(this.p1 && this.p1.hp < this.p1.maxHp * 0.78);
    const cats: ('herbs' | 'potions' | 'cards' | 'misc' | 'wands')[] = isWounded
      ? ['potions', 'potions', 'potions', 'herbs', 'cards', 'misc', 'wands']
      : ['herbs', 'potions', 'potions', 'cards', 'misc', 'wands'];
    this.loot.push({
      id: this.nextLootId++,
      x,
      y: -80,
      z,
      targetY,
      targetZ: z,
      vy: 0,
      falling: true,
      life: 820,
      bobPhase: Math.random() * 6.28,
      bagCat: cats[Math.floor(Math.random() * cats.length)]
    });
  }

  private updateLoot() {
    for (let i = this.loot.length - 1; i >= 0; i--) {
      const c = this.loot[i];
      if (c.falling) {
        c.vy += 0.65;
        c.y += c.vy;
        if (c.y >= c.targetY) {
          c.y = c.targetY;
          c.vy = 0;
          c.falling = false;
        }
      } else {
        c.life--;
        if (c.life <= 0) {
          this.loot.splice(i, 1);
          continue;
        }
        if (this.p1) {
          const px = this.is3DMode ? this.p1.x : this.p1.x + 40;
          const pz = this.p1.z || 0;
          const cz = c.z || 0;
          const distXZ = Math.hypot(c.x - px, cz - pz);
          const pyRef = this.is3DMode ? GROUND_Y - 35 - this.p1.y * 1.25 : GROUND_Y - 100 - this.p1.y;
          const dy = Math.abs(c.y - pyRef);
          if (distXZ < 190 && dy < 160 && distXZ > 25) {
            const pull = 0.11 * (1 - distXZ / 190);
            c.x += (px - c.x) * pull;
            c.y += (pyRef - c.y) * pull;
            c.z = cz + (pz - cz) * pull;
          }
          if (distXZ < 55 && dy < 110) {
            this.pickUpLoot(c);
            this.loot.splice(i, 1);
          }
        }
      }
    }
  }

  private pickUpLoot(c: LootChest) {
    Sound.chest();
    this.spawnParticles(c.x, c.y, 24, {
      color: '#fbbf24',
      spdMin: 3,
      spdMax: 9,
      up: 2,
      size: 4,
      life: 60
    });
    this.shakeAmt = Math.max(this.shakeAmt, 5);
    this.trackQuest('loot5', 1);

    const cat = c.bagCat;
    if (cat === 'wands') {
      const wandLevel = Math.min(5, Math.max(1, Math.floor(Math.random() * 3) + 1));
      this.save.bag.wands[wandLevel] = (this.save.bag.wands[wandLevel] || 0) + 1;
      this.save.inventory.wand[wandLevel] = (this.save.inventory.wand[wandLevel] || 0) + 1;
      this.spawnFloatingText(c.x, c.y - 20, t('engWandBagFloat', { lvl: wandLevel }), '#fbbf24', 20);
      this.onKillFeed?.(t('engWandBagFeed', { lvl: wandLevel }), '#fbbf24');
    } else {
      const catData = BAG_CATEGORIES[cat];
      if (catData) {
        const item = catData.items[Math.floor(Math.random() * catData.items.length)];
        const itemLocName = getBagItemInfo(cat, item.id).name;
        if (cat === 'cards') {
          this.save.bag.cards[item.id] = (this.save.bag.cards[item.id] || 0) + 1;
          if (!this.save.unlocked.spells[item.id]) {
            this.save.unlocked.spells[item.id] = true;
            this.onKillFeed?.(t('engCardUnlockedFeed', { name: getSpellName(item.id) }), SPELLS[item.id].c2);
          }
          this.spawnFloatingText(c.x, c.y - 20, `+ ${item.icon} ${itemLocName}`, item.color, 20);
          this.onKillFeed?.(t('engBagItemAddedFeed', { icon: item.icon, name: itemLocName }), item.color);
        } else if (cat === 'potions') {
          if (this.p1 && this.p1.hp < this.p1.maxHp) {
            const perkMods = calculatePerkModifiers(this.save.perks);
            const baseHeal = item.id === 'heal3' ? 105 : item.id === 'heal2' ? 55 : 28;
            const healAmt = Math.round(baseHeal * perkMods.healBonus);
            this.p1.hp = Math.min(this.p1.maxHp, this.p1.hp + healAmt);
            this.addSchoolXP('restoration', 6);
            Sound.power();
            this.spawnParticles(this.p1.x + 40, GROUND_Y - this.p1.y - 60, 18, {
              color: '#ef4444',
              color2: '#4ade80',
              spdMin: 2,
              spdMax: 6,
              up: 2,
              size: 4
            });
            this.spawnFloatingText(this.p1.x + 40, GROUND_Y - this.p1.y - 125, `+${healAmt} ❤️ ${itemLocName}`, '#4ade80', 22);
            this.onKillFeed?.(t('engPickedPotionHealFeed', { name: itemLocName, heal: healAmt }), '#4ade80');
          } else {
            this.save.bag.potions[item.id] = (this.save.bag.potions[item.id] || 0) + 1;
            this.spawnFloatingText(c.x, c.y - 20, `+ ${item.icon} ${itemLocName}`, item.color, 20);
            this.onKillFeed?.(t('engBagItemAddedFeed', { icon: item.icon, name: itemLocName }), item.color);
          }
        } else if (cat === 'herbs') {
          this.save.bag.herbs[item.id] = (this.save.bag.herbs[item.id] || 0) + 1;
          this.spawnFloatingText(c.x, c.y - 20, `+ ${item.icon} ${itemLocName}`, item.color, 20);
          this.onKillFeed?.(t('engBagItemAddedFeed', { icon: item.icon, name: itemLocName }), item.color);
        } else if (cat === 'misc') {
          this.save.bag.misc[item.id] = (this.save.bag.misc[item.id] || 0) + 1;
          this.spawnFloatingText(c.x, c.y - 20, `+ ${item.icon} ${itemLocName}`, item.color, 20);
          this.onKillFeed?.(t('engBagItemAddedFeed', { icon: item.icon, name: itemLocName }), item.color);
        }
      }
    }

    this.save.coins += 5;
    this.notifySave('chest_collect');
    this.checkAchievements();
    this.onStateChange?.();
  }

  private updateParticles() {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.vx *= 0.985;
      p.vy *= 0.985;
      p.life--;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  private updateFloatingTexts() {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const f = this.floatingTexts[i];
      f.y -= 1.4;
      f.life--;
      if (f.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  private checkWin() {
    if (!this.running || this.winner || !this.p1 || !this.p2) return;
    const enemyDefeated = !this.p2.waitingInAmbush && this.p2.hp <= 0;

    // In 3D Citadel Stage 4, defeating the Citadel Boss opens the Iron Exit Gate to Stage 5 (Free World)
    if (this.is3DMode && this.castleStage === 4 && enemyDefeated && this.p1.hp > 0 && !this.hallBossDefeated) {
      this.hallBossDefeated = true;
      this.p2.waitingInAmbush = true;
      const diff = DIFFICULTIES[this.save.difficulty || 'normal'] || DIFFICULTIES.normal;
      const bossReward = Math.round(140 * diff.reward);
      this.save.coins += bossReward;
      this.save.totalWins++;
      this.save.currentStreak = (this.save.currentStreak || 0) + 1;
      if (this.save.currentStreak > (this.save.bestStreak || 0)) {
        this.save.bestStreak = this.save.currentStreak;
      }
      this.save.unlockedFreeWorld = true;
      this.addXP(240);
      this.trackQuest('win2', 1);
      this.advanceStoryQuest('archmage_trial', 1, true);
      Sound.victory();
      this.onKillFeed?.(t('engBossDefeatedGateFreeWorld', { reward: bossReward }), '#fbbf24');
      this.triggerHallGateSequence();
      this.notifySave('boss_gate_open');
      this.checkAchievements();
      this.onStateChange?.();
      return;
    }

    if (this.p1.hp <= 0 || enemyDefeated) {
      this.running = false;
      this.paused = true;
      this.shakeAmt = 0;
      this.hitstop = 0;

      let reward = 0;
      let evoText = '';
      let streakText = '';

      if (this.p1.hp <= 0 && enemyDefeated) {
        this.winner = 'draw';
        reward = 8;
        this.onKillFeed?.(t('engDrawFeed'), '#fbbf24');
      } else if (enemyDefeated) {
        this.winner = 'player';
        const diff = DIFFICULTIES[this.save.difficulty || 'normal'] || DIFFICULTIES.normal;
        const locIdx = this.save.selectedLocation || 0;
        const baseReward = (this.isBossFight ? 90 : 45) + locIdx * 6;
        reward = Math.round(baseReward * diff.reward);
        const xpEarned = (this.isBossFight ? 220 : 110) + locIdx * 14;
        this.addXP(xpEarned);
        const oldEvo = this.playerEvo();
        this.save.totalWins++;
        this.save.currentStreak = (this.save.currentStreak || 0) + 1;
        if (this.save.currentStreak > (this.save.bestStreak || 0)) {
          this.save.bestStreak = this.save.currentStreak;
        }

        this.spawnParticles(CANVAS_W / 2, 220, 36, {
          color: '#fbbf24',
          color2: '#c084fc',
          spdMin: 3,
          spdMax: 9,
          size: 5,
          up: 3
        });

        let streakBonus = 0;
        if (this.save.currentStreak === 3) streakBonus = 20;
        else if (this.save.currentStreak === 5) streakBonus = 50;
        else if (this.save.currentStreak >= 10 && this.save.currentStreak % 5 === 0) streakBonus = 100;

        if (streakBonus) {
          this.save.coins += streakBonus;
          streakText = t('engStreakBanner', { streak: this.save.currentStreak, bonus: streakBonus });
          Sound.level();
        }

        const newEvo = this.playerEvo();
        if (newEvo > oldEvo) {
          evoText = t('engEvoBanner', { name: getEvoName(newEvo), evo: newEvo });
          Sound.evolve();
          this.onLevelUpFlash?.();
        }

        Sound.victory();
        this.onKillFeed?.(t('engVictoryFeed', { reward }), '#4ade80');
        this.trackQuest('win2', 1);
        this.advanceStoryQuest('archmage_trial', 1, true);

        // Unlock & auto-advance to next campaign location
        const nextLoc = (this.save.selectedLocation + 1) % 20;
        if (!this.save.unlocked.locations[nextLoc]) {
          this.save.unlocked.locations[nextLoc] = true;
        }
        this.save.selectedLocation = nextLoc;
        this.bgCache = null;
        this.onKillFeed?.(t('engNewLocUnlockedFeed', { name: getLocationInfo(nextLoc).name }), '#fbbf24');
      } else {
        this.winner = 'ai';
        this.save.currentStreak = 0;
        reward = 8;
        this.addXP(30);
        Sound.defeat();
        this.onKillFeed?.(t('engDefeatFeed'), '#f87171');
      }

      this.save.coins += reward;
      this.notifySave('battle_end');
      this.checkAchievements();
      this.onGameOver?.(this.winner, reward, evoText, streakText);
      this.onStateChange?.();
    }
  }

  public updatePeaceful(dt: number) {
    this.time += dt;
    this.shakeAmt = 0;
    this.hitstop = 0;
    this.updateParticles();
    this.updateFloatingTexts();
    const isNight = TIME_OF_DAY_MODIFIERS[this.save.timeOfDay || 'day']?.isNight ?? false;
    this.critters.update(isNight);
  }

  public render() {
    const ctx = this.ctx;
    ctx.save();
    if (this.shakeAmt > 0) {
      const sx = (Math.random() * 2 - 1) * this.shakeAmt;
      const sy = (Math.random() * 2 - 1) * this.shakeAmt;
      ctx.translate(sx, sy);
      this.shakeAmt *= 0.82;
      if (this.shakeAmt < 0.15) this.shakeAmt = 0;
    }

    const expectedBgKey = `${this.save.selectedLocation || 0}_${this.save.timeOfDay || 'day'}`;
    if (!this.bgCache || this.bgCacheKey !== expectedBgKey) {
      this.buildBgCache();
    }
    if (this.bgCache) {
      ctx.drawImage(this.bgCache, 0, 0);
    }

    this.drawClouds(this.time);
    this.drawGround(this.time);
    this.drawWeather(this.time);

    // Draw active animated wildlife (critters)
    this.critters.draw(ctx, this.time);

    if (this.p2) this.drawWizard(this.p2, this.time);
    if (this.p1) this.drawWizard(this.p1, this.time);

    this.drawSummons(this.time);
    this.drawProjectiles(this.time);
    this.drawLoot(this.time);
    this.drawParticles();
    this.drawFloatingTexts();

    // Cataclysm atmospheric surge
    if (this.cataclysmT > 0) {
      ctx.save();
      const alpha = Math.min(0.28, (this.cataclysmT / 90) * 0.35);
      const catColors: Record<string, string> = {
        fire: 'rgba(239, 68, 68,',
        ice: 'rgba(103, 232, 249,',
        lightning: 'rgba(253, 224, 71,',
        wind: 'rgba(52, 211, 153,',
        poison: 'rgba(132, 204, 22,',
        arcane: 'rgba(192, 132, 252,'
      };
      const cPrefix = catColors[this.cataclysmType] || 'rgba(251, 191, 36,';
      ctx.fillStyle = `${cPrefix}${alpha})`;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.restore();
    }

    // Vignette
    const vig = ctx.createRadialGradient(
      CANVAS_W / 2,
      CANVAS_H / 2,
      CANVAS_H * 0.35,
      CANVAS_W / 2,
      CANVAS_H / 2,
      CANVAS_H * 0.85
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // End-of-battle cinematic banner
    if (this.winner) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (this.winner === 'player') {
        ctx.font = '900 54px system-ui, -apple-system, sans-serif';
        ctx.shadowColor = 'rgba(251, 191, 36, 0.9)';
        ctx.shadowBlur = 35;
        ctx.fillStyle = '#fbbf24';
        ctx.fillText(t('eng2dVictory'), CANVAS_W / 2, 210);
      } else if (this.winner === 'ai') {
        ctx.font = '900 54px system-ui, -apple-system, sans-serif';
        ctx.shadowColor = 'rgba(239, 68, 68, 0.9)';
        ctx.shadowBlur = 35;
        ctx.fillStyle = '#ef4444';
        ctx.fillText(t('eng2dDefeat'), CANVAS_W / 2, 210);
      } else {
        ctx.font = '900 50px system-ui, -apple-system, sans-serif';
        ctx.shadowColor = 'rgba(103, 232, 249, 0.9)';
        ctx.shadowBlur = 30;
        ctx.fillStyle = '#67e8f9';
        ctx.fillText(t('eng2dDraw'), CANVAS_W / 2, 210);
      }
      ctx.restore();
    }

    ctx.restore();
  }

  private drawClouds(t: number) {
    const ctx = this.ctx;
    ctx.globalAlpha = 0.3;
    for (let i = 0; i < 3; i++) {
      const cx = ((i * 380 + t * 0.012) % (CANVAS_W + 500)) - 250;
      const cy = 80 + i * 60 + Math.sin(t * 0.0006 + i) * 12;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 140 + i * 30);
      g.addColorStop(0, 'rgba(200,180,255,.6)');
      g.addColorStop(1, 'rgba(80,60,160,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 140 + i * 30, (140 + i * 30) * 0.32, 0, 0, 6.28);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  private drawGround(t: number) {
    const ctx = this.ctx;
    const loc = LOCATIONS[this.save.selectedLocation || 0] || LOCATIONS[0];
    const gr = ctx.createLinearGradient(0, GROUND_Y, 0, CANVAS_H);
    gr.addColorStop(0, loc.groundColors[0]);
    gr.addColorStop(0.4, loc.groundColors[1]);
    gr.addColorStop(1, loc.groundColors[2]);
    ctx.fillStyle = gr;
    ctx.fillRect(0, GROUND_Y, CANVAS_W, CANVAS_H - GROUND_Y);

    const glowG = ctx.createLinearGradient(0, GROUND_Y - 4, 0, GROUND_Y + 10);
    glowG.addColorStop(0, 'rgba(251,191,36,0)');
    glowG.addColorStop(0.5, loc.accentGlow);
    glowG.addColorStop(1, 'rgba(251,191,36,0)');
    ctx.fillStyle = glowG;
    ctx.fillRect(0, GROUND_Y - 4, CANVAS_W, 14);

    for (let i = 0; i < 50; i++) {
      const gx = (i * 22 + (i % 5) * 3) % CANVAS_W;
      const gh = 8 + (i % 4) * 4 + Math.sin(t * 0.002 + i) * 2;
      ctx.strokeStyle = i % 3 === 0 ? '#5d7a4a' : '#2d4a20';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(gx, GROUND_Y + 2);
      ctx.quadraticCurveTo(
        gx + Math.sin(t * 0.003 + i) * 3,
        GROUND_Y - gh * 0.5,
        gx + Math.sin(t * 0.003 + i) * 5,
        GROUND_Y - gh
      );
      ctx.stroke();
    }
  }

  private drawWeather(t: number) {
    const ctx = this.ctx;
    if (this.weather === 'rain' || this.weather === 'storm') {
      const count = this.weather === 'storm' ? 45 : 55;
      ctx.strokeStyle = '#6bb6ff';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < count; i++) {
        const x = (i * 71 + t * 0.5) % CANVAS_W;
        const y = ((i * 131 + t * 1.2) % (CANVAS_H + 40)) - 20;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 4, y + 18);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (this.weather === 'snow') {
      ctx.fillStyle = '#fff';
      ctx.font = '12px sans-serif';
      for (let i = 0; i < 40; i++) {
        const x = (i * 83 + Math.sin(t * 0.001 + i) * 30) % CANVAS_W;
        const y = ((i * 131 + t * 0.3) % (CANVAS_H + 40)) - 20;
        ctx.globalAlpha = 0.85;
        ctx.fillText('❄', x, y);
      }
      ctx.globalAlpha = 1;
    }
  }

  private drawWizard(w: WizardEntity, t: number) {
    const ctx = this.ctx;
    const isP = w.isPlayer;
    const c = w.colors;
    const idleBob = Math.sin(t * 0.003 + w.bobPhase) * 3;
    const walkBob = w.walkT > 0 ? Math.abs(Math.sin(w.walkT * 0.22)) * 5 : 0;
    const castBob = w.castingT > 0 ? -6 * Math.sin((1 - w.castingT / 22) * Math.PI) : 0;
    const hurtShake = w.hurtT > 0 ? Math.sin(w.hurtT * 0.8) * 5 : 0;
    const deathRot = w.hp <= 0 ? Math.PI * 0.45 : 0;

    // Ground Shadow (anchored at GROUND_Y, scales down when jumping)
    const altitude = Math.max(0, w.y);
    const shadowScale = Math.max(0.3, 1 - altitude / 300);
    const shadowAlpha = Math.max(0.1, 0.55 * (1 - altitude / 250));

    ctx.save();
    ctx.translate(w.x + hurtShake + 20, GROUND_Y + 4);
    ctx.globalAlpha = shadowAlpha;
    const shG = ctx.createRadialGradient(0, 0, 0, 0, 0, 62 * shadowScale);
    shG.addColorStop(0, 'rgba(0,0,0,.85)');
    shG.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = shG;
    ctx.beginPath();
    ctx.ellipse(0, 0, 62 * shadowScale, 13 * shadowScale, 0, 0, 6.28);
    ctx.fill();
    ctx.restore();

    // Wizard Body (CRITICAL FIX: Subtract w.y to move sprite into air when jumping!)
    ctx.save();
    ctx.translate(w.x + hurtShake, GROUND_Y - w.y - idleBob - walkBob + castBob);

    if (deathRot) {
      ctx.rotate(deathRot);
      ctx.globalAlpha = Math.max(0.4, w.hp / 50);
    }

    if (w.ducking && w.onGround) {
      ctx.scale(1.18, 0.58);
      ctx.translate(0, 12);
    }

    if (!w.onGround) {
      const jt = Math.min(1, Math.abs(w.vy) / 20);
      const sc = 1 - jt * 0.1;
      ctx.scale(1 + jt * 0.06, sc);
    }

    // Aura
    let auraColor: string | null = null;
    if (w.buffInvul > 0) auraColor = 'rgba(167,139,250,';
    else if (w.buffSpeed > 0) auraColor = 'rgba(34,211,238,';
    else if (w.isPlayer && w.hp >= w.maxHp * 0.8) auraColor = 'rgba(251,191,36,';
    if (auraColor) {
      const pulse = 0.7 + 0.3 * Math.sin(t * 0.01);
      const aura = ctx.createRadialGradient(0, -70, 20, 0, -70, 130);
      aura.addColorStop(0, auraColor + 0.35 * pulse + ')');
      aura.addColorStop(1, auraColor + '0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.ellipse(0, -70, 140, 130, 0, 0, 6.28);
      ctx.fill();
    }

    ctx.scale(w.facing, 1);

    // Cape
    const cloakTier = isP ? this.save.armor.cloak : 0;
    const cloakColors = ['', '#cbd5e1', '#67e8f9', '#fbbf24', '#c084fc'];
    const capeWob = Math.sin(t * 0.006 + w.bobPhase) * 4;
    const capeG = ctx.createLinearGradient(-40, -140, 40, 20);
    capeG.addColorStop(0, c.cape1);
    capeG.addColorStop(0.6, c.cape2);
    capeG.addColorStop(1, c.cape2);
    ctx.fillStyle = capeG;
    ctx.beginPath();
    ctx.moveTo(-25, -125);
    ctx.quadraticCurveTo(-75 + capeWob, -80, -62, 20);
    ctx.lineTo(35, 20);
    ctx.quadraticCurveTo(28, -80, 8, -125);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = cloakTier > 0 ? cloakColors[cloakTier] : 'rgba(0,0,0,.4)';
    ctx.lineWidth = cloakTier > 0 ? 3 : 2;
    if (cloakTier > 0) {
      ctx.shadowColor = cloakColors[cloakTier];
      ctx.shadowBlur = 10;
    }
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Robe
    const robeG = ctx.createLinearGradient(0, -125, 0, 20);
    robeG.addColorStop(0, c.robe2);
    robeG.addColorStop(0.5, c.robe1);
    robeG.addColorStop(1, c.robe3);
    ctx.fillStyle = robeG;
    ctx.beginPath();
    ctx.moveTo(-25, -110);
    ctx.quadraticCurveTo(-58, -50, -55, 22);
    ctx.quadraticCurveTo(-40, 26, -20, 24);
    ctx.lineTo(20, 24);
    ctx.quadraticCurveTo(40, 26, 55, 22);
    ctx.quadraticCurveTo(58, -50, 25, -110);
    ctx.closePath();
    ctx.fill();

    // Belt & Ring & Amulet
    ctx.fillStyle = '#3d2914';
    ctx.fillRect(-32, -58, 64, 11);
    const ringTier = isP ? this.save.armor.ring : 0;
    const amuletTier = isP ? this.save.armor.amulet : 0;
    if (ringTier > 0) {
      ctx.fillStyle = cloakColors[ringTier];
      ctx.shadowColor = cloakColors[ringTier];
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(0, -52, 7, 0, 6.28);
      ctx.fill();
      ctx.shadowBlur = 0;
    } else {
      ctx.fillStyle = c.trim;
      ctx.shadowColor = c.trim;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(0, -52, 7, 0, 6.28);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    if (amuletTier > 0) {
      ctx.strokeStyle = cloakColors[amuletTier];
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-10, -135);
      ctx.quadraticCurveTo(0, -105, 10, -135);
      ctx.stroke();
      ctx.fillStyle = cloakColors[amuletTier];
      ctx.shadowColor = cloakColors[amuletTier];
      ctx.shadowBlur = 14;
      this.drawStar(0, -110, 3, 7, 6);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    const isCasting = (w.castingT || 0) > 0 || (w.attackT || 0) > 0;
    const isHurt = (w.hurtT || 0) > 0;

    // 1. Mastercrafted Anatomical Neck & Regal Choker
    const neckG = ctx.createLinearGradient(-8, -124, 8, -110);
    neckG.addColorStop(0, c.skin2 || '#fed7aa');
    neckG.addColorStop(1, c.skin1 || '#fcd34d');
    ctx.fillStyle = neckG;
    ctx.beginPath();
    ctx.moveTo(-9, -122);
    ctx.lineTo(-7, -110);
    ctx.lineTo(7, -110);
    ctx.lineTo(9, -122);
    ctx.closePath();
    ctx.fill();

    // SCM Muscle Bands & Adam's Apple
    ctx.strokeStyle = 'rgba(120, 53, 15, 0.22)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-5, -120); ctx.lineTo(-2, -112);
    ctx.moveTo(5, -120); ctx.lineTo(2, -112);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.arc(0, -117, 1.8, 0, 6.28);
    ctx.fill();

    // Velvet Choker & Golden Medallion
    ctx.strokeStyle = c.trim;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-8, -112);
    ctx.quadraticCurveTo(0, -109, 8, -112);
    ctx.stroke();

    ctx.fillStyle = c.glow;
    ctx.shadowColor = c.glow;
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.arc(0, -110, 2.5, 0, 6.28);
    ctx.fill();
    ctx.shadowBlur = 0;

    // 2. Head Silhouette & Cheekbones
    const skinG = ctx.createRadialGradient(-3, -137, 4, 0, -132, 23);
    skinG.addColorStop(0, c.skin1);
    skinG.addColorStop(0.85, c.skin2);
    skinG.addColorStop(1, 'rgba(180, 83, 9, 0.6)');
    ctx.fillStyle = skinG;
    ctx.beginPath();
    ctx.arc(0, -132, 22, 0, 6.28);
    ctx.fill();

    // Delicate Rosy Cheek Blush
    ctx.fillStyle = 'rgba(244, 114, 182, 0.28)';
    ctx.beginPath();
    ctx.arc(-11, -129, 4.5, 0, 6.28);
    ctx.arc(11, -129, 4.5, 0, 6.28);
    ctx.fill();

    // 3. Sculpted 3D Ears with Concha & Golden Earring
    [-1, 1].forEach((s) => {
      ctx.fillStyle = c.skin1;
      ctx.beginPath();
      ctx.ellipse(s * 21.5, -133, 4.2, 7.5, s * 0.12, 0, 6.28);
      ctx.fill();

      // Inner Concha Shadow
      ctx.fillStyle = 'rgba(180, 70, 60, 0.4)';
      ctx.beginPath();
      ctx.ellipse(s * 21.5, -133, 2.0, 4.2, 0, 0, 6.28);
      ctx.fill();

      // Golden Hoop Earring with Dangling Gem on Left Ear
      if (s === -1) {
        ctx.strokeStyle = c.trim;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(-22, -127, 2.8, 0, 6.28);
        ctx.stroke();

        ctx.fillStyle = c.glow;
        ctx.beginPath();
        ctx.arc(-22, -123.5, 1.5, 0, 6.28);
        ctx.fill();
      }
    });

    // 4. Noble Sculpted Nose with Bridge, Tip & Nostrils
    ctx.strokeStyle = 'rgba(120, 53, 15, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -137);
    ctx.lineTo(-0.8, -130);
    ctx.lineTo(2.2, -129);
    ctx.stroke();

    ctx.fillStyle = 'rgba(80, 25, 10, 0.65)';
    ctx.beginPath();
    ctx.arc(-2.4, -128.5, 0.9, 0, 6.28);
    ctx.arc(2.4, -128.5, 0.9, 0, 6.28);
    ctx.fill();

    // Philtrum Groove
    ctx.strokeStyle = 'rgba(120, 53, 15, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -128);
    ctx.lineTo(0, -125.5);
    ctx.stroke();

    // 5. Expressive Articulated Mouth, Lips & Teeth
    if (isCasting) {
      // Incantation Shout: mouth opens, lower jaw drops, teeth row visible!
      ctx.fillStyle = '#160404';
      ctx.beginPath();
      ctx.ellipse(0, -123.5, 5.2, 3.8, 0, 0, 6.28);
      ctx.fill();

      // Upper Dental Arch (White Teeth)
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-3.6, -126, 7.2, 1.8);

      // Vermilion Lips Contour
      ctx.strokeStyle = '#c2410c';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, -123.5, 5.8, 4.2, 0, 0, 6.28);
      ctx.stroke();
    } else if (isHurt) {
      // Damage Grimace
      ctx.strokeStyle = '#991b1b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-5.5, -122);
      ctx.lineTo(0, -124);
      ctx.lineTo(5.5, -122);
      ctx.stroke();
    } else {
      // Noble Resting Lips with Sculpted Cupid's Bow & Central Tubercle
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(-5, -124);
      ctx.quadraticCurveTo(-2, -125.2, 0, -124.5);
      ctx.quadraticCurveTo(2, -125.2, 5, -124);
      ctx.quadraticCurveTo(0, -122.2, -5, -124);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#f87171';
      ctx.beginPath();
      ctx.arc(0, -123.2, 2.2, 0, Math.PI);
      ctx.fill();
    }

    // 6. Expressive Eyes & Dynamic Eyebrows
    [-7, 7].forEach((eyeX, idx) => {
      const side = idx === 0 ? -1 : 1;

      // Glossy Eyeball Sclera
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(eyeX, -135.5, 4.0, 2.8, 0, 0, 6.28);
      ctx.fill();

      // Outer Limbal Ring
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(eyeX, -135.5, 2.3, 0, 6.28);
      ctx.stroke();

      // Radiant Iris
      ctx.fillStyle = c.glow;
      ctx.shadowColor = c.glow;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(eyeX, -135.5, 2.0, 0, 6.28);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Dark Pupil
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(eyeX, -135.5, 1.0, 0, 6.28);
      ctx.fill();

      // Specular Light Glint
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(eyeX - 0.7, -136.3, 0.7, 0, 6.28);
      ctx.fill();

      // Sculpted Eyebrow
      ctx.strokeStyle = c.beard || '#f8fafc';
      ctx.lineWidth = 1.9;
      ctx.lineCap = 'round';
      const browY = isCasting ? -138.8 : isHurt ? -141.2 : -139.8;
      const browTilt = isCasting ? side * 1.5 : isHurt ? -side * 1.5 : side * 0.4;
      ctx.beginPath();
      ctx.moveTo(eyeX - side * 4.0, browY - browTilt);
      ctx.quadraticCurveTo(eyeX, browY - 1.2, eyeX + side * 4.0, browY + browTilt);
      ctx.stroke();
    });

    // 7. Sweeping Archmage Mustache & Non-Occluding Flowing Beard
    ctx.strokeStyle = c.beard;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    [-1, 1].forEach((s) => {
      ctx.beginPath();
      ctx.moveTo(s * 1.5, -124);
      ctx.quadraticCurveTo(s * 8, -122, s * 12, -120);
      ctx.stroke();
    });

    // Flowing Beard from under Chin/Jaw (Zero Mouth Occlusion)
    ctx.fillStyle = c.beard;
    ctx.beginPath();
    ctx.moveTo(-14, -121);
    ctx.quadraticCurveTo(-18, -96, 0, -88);
    ctx.quadraticCurveTo(18, -96, 14, -121);
    ctx.quadraticCurveTo(8, -117, 0, -119);
    ctx.quadraticCurveTo(-8, -117, -14, -121);
    ctx.fill();

    const evoLevel = isP ? this.playerEvo() : w.evoLevel || 1;

    // Brutal Horns (Gothic / Two Worlds Demon Mage)
    if (c.horns || (isP && evoLevel >= 4)) {
      ctx.save();
      ctx.shadowColor = c.glow;
      ctx.shadowBlur = 15;
      ctx.fillStyle = '#1e1b4b';
      ctx.strokeStyle = c.glow;
      ctx.lineWidth = 2;
      // Left horn
      ctx.beginPath();
      ctx.moveTo(-16, -148);
      ctx.quadraticCurveTo(-38, -180, -28, -210);
      ctx.quadraticCurveTo(-22, -180, -8, -155);
      ctx.fill();
      ctx.stroke();
      // Right horn
      ctx.beginPath();
      ctx.moveTo(16, -148);
      ctx.quadraticCurveTo(38, -180, 28, -210);
      ctx.quadraticCurveTo(22, -180, 8, -155);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Archmage Celestial Crown (Fable / High Mage)
    if (c.crown || (isP && evoLevel >= 5)) {
      ctx.save();
      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur = 20;
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.moveTo(-22, -154);
      ctx.lineTo(-18, -178);
      ctx.lineTo(-10, -162);
      ctx.lineTo(0, -186);
      ctx.lineTo(10, -162);
      ctx.lineTo(18, -178);
      ctx.lineTo(22, -154);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    // Hat
    const hatG = ctx.createLinearGradient(0, -230, 0, -150);
    hatG.addColorStop(0, c.hat1);
    hatG.addColorStop(1, c.hat2);
    ctx.fillStyle = hatG;
    ctx.beginPath();
    ctx.ellipse(0, -150, 40, 8, 0, 0, 6.28);
    ctx.fill();

    const coneWob = Math.sin(t * 0.005 + w.bobPhase) * 3;
    ctx.beginPath();
    ctx.moveTo(-26, -150);
    ctx.quadraticCurveTo(-16, -210 + coneWob, 10 + coneWob, -222);
    ctx.quadraticCurveTo(16, -185, 26, -150);
    ctx.closePath();
    ctx.fill();

    // Floating Ancient Rune Halo (Gothic 3 / Two Worlds / Fable)
    if (isP && evoLevel >= 3) {
      ctx.save();
      ctx.shadowColor = c.glow;
      ctx.shadowBlur = 18;
      ctx.strokeStyle = c.glow;
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = 0.65;
      const runeRadius = 75;
      ctx.beginPath();
      ctx.arc(0, -110, runeRadius, 0, 6.28);
      ctx.stroke();
      const runes = ['ᚠ', 'ᚢ', 'ᚦ', 'ᚨ', 'ᚱ', 'ᚲ', 'ᚷ', 'ᚹ'];
      ctx.font = '13px serif';
      ctx.fillStyle = c.glow;
      ctx.textAlign = 'center';
      for (let i = 0; i < 8; i++) {
        const ra = (i * Math.PI) / 4 + t * 0.001;
        const rx = Math.cos(ra) * runeRadius;
        const ry = -110 + Math.sin(ra) * runeRadius;
        ctx.fillText(runes[i], rx, ry);
      }
      ctx.restore();
    }

    // Staff
    const staffAngle =
      w.attackT > 0
        ? -0.5 * Math.sin((1 - w.attackT / 22) * Math.PI) - 0.15
        : -0.15 + Math.sin(t * 0.003 + w.bobPhase) * 0.08;

    ctx.save();
    ctx.translate(38, -75);
    ctx.rotate(staffAngle);

    const woodG = ctx.createLinearGradient(0, 0, 0, -170);
    woodG.addColorStop(0, '#2d1810');
    woodG.addColorStop(0.5, '#7a4a1e');
    woodG.addColorStop(1, '#4a2818');
    ctx.fillStyle = woodG;
    ctx.beginPath();
    ctx.moveTo(-3.5, 40);
    ctx.lineTo(3.5, 40);
    ctx.lineTo(4.5, -150);
    ctx.lineTo(-4.5, -150);
    ctx.closePath();
    ctx.fill();

    // Staff crystal
    const glowPulse = 0.85 + 0.15 * Math.sin(t * 0.012);
    const staffGlow = isP && this.save.activeSpell === 'lightning' ? this.save.lightningColor : c.glow;

    ctx.shadowColor = staffGlow;
    ctx.shadowBlur = 24;
    ctx.fillStyle = staffGlow;
    this.drawStar(0, -160, 5, 14 * glowPulse, 6);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.restore();

    // Barrier dome
    if (w.blocking) {
      ctx.save();
      const isParryActive = (w.blockTimer || 0) <= 18;
      const isParried = (w.parrySuccess || 0) > 0;
      const domePulse = 0.85 + 0.15 * Math.sin(t * 0.02);
      const domeG = ctx.createRadialGradient(0, -100, 20, 0, -100, 150);

      if (isParried) {
        domeG.addColorStop(0, 'rgba(251,191,36,0.3)');
        domeG.addColorStop(0.65, 'rgba(251,191,36,0.6)');
        domeG.addColorStop(0.9, 'rgba(255,255,255,0.9)');
        domeG.addColorStop(1, 'rgba(251,191,36,0)');
      } else if (isParryActive) {
        domeG.addColorStop(0, 'rgba(253,224,71,0.15)');
        domeG.addColorStop(0.65, `rgba(103,232,249,${0.35 * domePulse})`);
        domeG.addColorStop(0.88, `rgba(251,191,36,${0.75 * domePulse})`);
        domeG.addColorStop(1, 'rgba(103,232,249,0)');
      } else {
        domeG.addColorStop(0, 'rgba(103,232,249,0)');
        domeG.addColorStop(0.65, `rgba(103,232,249,${0.22 * domePulse})`);
        domeG.addColorStop(0.88, `rgba(167,139,250,${0.5 * domePulse})`);
        domeG.addColorStop(1, 'rgba(103,232,249,0)');
      }

      ctx.fillStyle = domeG;
      ctx.beginPath();
      ctx.ellipse(0, -100, 130, 165, 0, 0, 6.28);
      ctx.fill();

      // Parry active golden ring indicator
      if (isParryActive || isParried) {
        ctx.strokeStyle = isParried ? '#ffffff' : '#fbbf24';
        ctx.lineWidth = isParried ? 4 : 2.5;
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.ellipse(0, -100, 126, 161, 0, 0, 6.28);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
      ctx.restore();
    }

    // Shocked electric status aura
    if (w.shocked && w.shocked > 0) {
      ctx.save();
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const sx = (Math.random() - 0.5) * 80;
        const sy = -40 - Math.random() * 120;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + (Math.random() - 0.5) * 20, sy + (Math.random() - 0.5) * 20);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  private drawStar(cx: number, cy: number, inner: number, outer: number, points: number) {
    const ctx = this.ctx;
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = (i * Math.PI) / points - Math.PI / 2;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  private drawSummons(t: number) {
    const ctx = this.ctx;
    for (const s of this.summons) {
      const baseY = GROUND_Y - s.y;
      const bob = s.cfg.fly ? 0 : Math.sin(t * 0.01 + s.bobPhase) * 3;
      const attackOff = s.attackT > 0 ? Math.sin(s.attackT * 0.4) * 6 : 0;
      ctx.save();
      ctx.translate(s.x, baseY - bob - attackOff);
      ctx.shadowColor = s.cfg.color;
      ctx.shadowBlur = 12 + s.level * 4;
      const size = 32 + s.level * 10;
      ctx.font = `${size}px 'Apple Color Emoji','Segoe UI Emoji',sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.scale(s.facing, 1);
      ctx.fillText(s.cfg.icon, 0, size * 0.35);
      ctx.restore();
    }
  }

  private drawProjectiles(t: number) {
    const ctx = this.ctx;
    for (const p of this.projectiles) {
      const sp = SPELLS[p.element] || SPELLS.fire;
      let c1 = sp.c1;
      let c2 = sp.c2;
      let c3 = sp.c3;
      if (p.element === 'lightning' && p.lightningColor) {
        c1 = '#ffffff';
        c2 = p.lightningColor;
        c3 = p.lightningColor;
      }
      ctx.save();
      ctx.shadowColor = c2;
      ctx.shadowBlur = 22;
      const coreG = ctx.createRadialGradient(p.x - 3, p.y - 3, 1, p.x, p.y, p.r);
      coreG.addColorStop(0, '#ffffff');
      coreG.addColorStop(0.4, c1);
      coreG.addColorStop(0.8, c2);
      coreG.addColorStop(1, c3);
      ctx.fillStyle = coreG;
      ctx.translate(p.x, p.y);

      if (p.element === 'lightning') {
        ctx.rotate(t * 0.02);
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          const r = i % 2 === 0 ? p.r : p.r * 0.55;
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
      } else if (p.element === 'ice') {
        ctx.beginPath();
        ctx.moveTo(0, -p.r * 1.2);
        ctx.lineTo(p.r * 0.9, 0);
        ctx.lineTo(0, p.r * 1.2);
        ctx.lineTo(-p.r * 0.9, 0);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.r, 0, 6.28);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawLoot(t: number) {
    const ctx = this.ctx;
    for (const c of this.loot) {
      const bob = c.falling ? 0 : Math.sin(t * 0.005 + c.bobPhase) * 6;
      let color = '#fbbf24';
      if (c.bagCat === 'herbs') color = '#84cc16';
      else if (c.bagCat === 'potions') color = '#4ade80';
      else if (c.bagCat === 'cards') color = '#c084fc';
      else if (c.bagCat === 'misc') color = '#67e8f9';

      ctx.save();
      ctx.translate(c.x, c.y + bob);
      ctx.shadowColor = color;
      ctx.shadowBlur = 24;

      // Chest Base
      ctx.fillStyle = '#6d3b1a';
      ctx.beginPath();
      ctx.roundRect(-28, -6, 56, 38, 6);
      ctx.fill();

      // Chest Lid
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.roundRect(-30, -28, 60, 24, 8);
      ctx.fill();

      // Icon
      ctx.font = '24px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🎁', 0, -42);
      ctx.restore();
    }
  }

  private drawParticles() {
    const ctx = this.ctx;
    for (const p of this.particles) {
      const a = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.globalAlpha = a * 0.9;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, 6.28);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }

  private drawFloatingTexts() {
    const ctx = this.ctx;
    for (const f of this.floatingTexts) {
      const a = Math.max(0, Math.min(1, f.life / f.maxLife));
      ctx.globalAlpha = a;
      ctx.font = `900 ${f.size}px 'Segoe UI', sans-serif`;
      ctx.textAlign = 'center';
      ctx.shadowColor = f.color;
      ctx.shadowBlur = 14;
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.strokeStyle = 'rgba(0,0,0,0.85)';
      ctx.lineWidth = 3;
      ctx.strokeText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }
}
