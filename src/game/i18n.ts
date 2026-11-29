import { useEffect, useState } from 'react';
import type { GameLanguage } from './types';

export type { GameLanguage };

export const SUPPORTED_LANGUAGES: readonly GameLanguage[] = ['ru', 'en', 'zh'] as const;

export const LANGUAGE_META: Record<
  GameLanguage,
  {
    code: GameLanguage;
    htmlLang: string;
    locale: string;
    shortLabel: string;
    nativeName: string;
    menuLabel: string;
    appTitle: string;
  }
> = {
  ru: {
    code: 'ru',
    htmlLang: 'ru',
    locale: 'ru-RU',
    shortLabel: 'RU',
    nativeName: 'Русский',
    menuLabel: 'RU · Русский',
    appTitle: 'Битва Чародеев 3D — Wizard War 3D'
  },
  en: {
    code: 'en',
    htmlLang: 'en',
    locale: 'en-US',
    shortLabel: 'EN',
    nativeName: 'English',
    menuLabel: 'EN · English',
    appTitle: 'Wizard War 3D — Arcane Arena'
  },
  zh: {
    code: 'zh',
    htmlLang: 'zh-CN',
    locale: 'zh-CN',
    shortLabel: 'ZH',
    nativeName: '简体中文',
    menuLabel: 'ZH · 中文',
    appTitle: '法师之战 3D — Wizard War 3D'
  }
};

export function normalizeLanguage(raw: unknown): GameLanguage | null {
  if (typeof raw !== 'string') return null;
  const v = raw.trim().toLowerCase();
  if (!v) return null;
  if (v === 'ru' || v.startsWith('ru-') || v.startsWith('ru_')) return 'ru';
  if (v === 'en' || v.startsWith('en-') || v.startsWith('en_')) return 'en';
  if (v === 'zh' || v === 'cn' || v.startsWith('zh-') || v.startsWith('zh_')) return 'zh';
  return null;
}

export function getPortalQueryLanguage(): GameLanguage | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    return normalizeLanguage(params.get('lang') || params.get('locale'));
  } catch {
    return null;
  }
}

export function detectNavigatorLanguage(): GameLanguage {
  if (typeof navigator === 'undefined') return 'ru';
  const candidates = Array.isArray(navigator.languages) && navigator.languages.length > 0
    ? navigator.languages
    : [navigator.language];
  for (const cand of candidates) {
    const norm = normalizeLanguage(cand);
    if (norm) return norm;
  }
  return 'ru';
}

export function detectInitialLanguage(): { language: GameLanguage; fromPortalQuery: boolean } {
  const queryLang = getPortalQueryLanguage();
  if (queryLang) {
    return { language: queryLang, fromPortalQuery: true };
  }
  return { language: detectNavigatorLanguage(), fromPortalQuery: false };
}

let currentLanguage: GameLanguage = detectInitialLanguage().language;
const listeners = new Set<(lang: GameLanguage) => void>();

export function syncDocumentLanguage(lang: GameLanguage): void {
  if (typeof document === 'undefined') return;
  const meta = LANGUAGE_META[lang];
  if (document.documentElement) {
    document.documentElement.lang = meta.htmlLang;
  }
  document.title = meta.appTitle;
}

export function getCurrentLanguage(): GameLanguage {
  return currentLanguage;
}

export function setCurrentLanguage(lang: GameLanguage): GameLanguage {
  const next = normalizeLanguage(lang) || 'ru';
  if (currentLanguage !== next) {
    currentLanguage = next;
    syncDocumentLanguage(next);
    for (const cb of listeners) {
      try {
        cb(next);
      } catch {
        // ignore listener failure
      }
    }
  } else {
    syncDocumentLanguage(next);
  }
  return currentLanguage;
}

export function subscribeLanguage(cb: (lang: GameLanguage) => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

// Apply initial document lang cleanly when running in browser
syncDocumentLanguage(currentLanguage);

export function useGameLanguage(): GameLanguage {
  const [lang, setLang] = useState<GameLanguage>(currentLanguage);
  useEffect(() => {
    setLang(currentLanguage);
    return subscribeLanguage(setLang);
  }, []);
  return lang;
}

export interface TranslationsDict {
  // Game Title & Menu
  gameTitle: string;
  menuDifficultyEasy: string;
  menuDifficultyNormal: string;
  menuDifficultyHard: string;
  menuDifficultyLegendary: string;
  menuContinue: string;
  menuNewGame: string;
  menuSavesProfile: string;
  menuCoinsUnit: string;
  menuLangAria: string;

  // Loading & Errors
  loadingAriaError: string;
  loadingAriaProgress: string;
  loadingLocalSafe: string;
  loadingRetry: string;
  loadingStageDefault: string;
  loadingStageProfile: string;
  loadingStage3d: string;
  loadingStageArena: string;
  loadingStageCitadel: string;
  loadingStageReady: string;
  loadingErrorEngine: string;
  loadingErrorFallback: string;
  toastWebglLost: string;

  // HUD & Controls
  hudPointerLockHint: string;
  hudAchievementKicker: string;
  hudGateBannerTitle: string;
  hudGateBannerSub: string;
  hudAltarPromptTitle: string;
  hudAltarPromptSub: string;
  hudLootOpen: string;
  hudLootSearch: string;
  hudRiposteReady: string;
  hudGrimoireFirstTitle: string;
  hudGrimoireRepeatTitle: string;
  hudGrimoireSub: string;
  hudRegenShort: string;
  hudDefaultWizard: string;
  hudMana: string;
  hudShieldBroken: string;
  hudShieldHeal: string;
  hudShield: string;
  hudStaminaExhausted: string;
  hudStamina: string;
  hudLevelShort: string;
  hudMax: string;
  hudStanceSwordTitle: string;
  hudStanceSwordPlaque: string;
  hudStanceStaffPlaque: string;
  hudCenterBanner: string;
  hudWaveLabel: string;
  hudWaveShort: string;
  hudWaveBanner: string;
  hudScore: string;
  hudSettingsTitle: string;
  hudPauseTitle: string;
  hudToggleShowTitle: string;
  hudToggleHideTitle: string;
  hudEnemyDefault: string;
  hudEnemyBoss: string;
  hudEnemyAmbush: string;
  hudEnemyShieldGuard: string;
  hudChain: string;
  hudUnitsShort: string;

  // HUD Stances & Buffs
  stanceBroken: string;
  stanceHealing: string;
  stanceResupply: string;
  stanceReload: string;
  stanceWave: string;
  stanceCharge: string;
  stanceCover: string;
  stanceRetreat: string;
  stanceAmbush: string;
  stanceBlock: string;
  buffCounter: string;
  buffPoison: string;
  buffVulnerable: string;
  buffDoubleSalvo: string;
  buffBossPhase: string;
  buffCombo: string;

  // Settings Drawer
  settingsTitle: string;
  settingsArenaMode: string;
  settingsMode3d: string;
  settingsMode2d: string;
  settingsCameraAngle: string;
  settingsCamFirstPerson: string;
  settingsCamFree: string;
  settingsCamCinematic: string;
  settingsCamIsometric: string;
  settingsCamPortrait: string;
  settingsTorchLeft: string;
  settingsTorchLit: string;
  settingsTorchOut: string;
  settingsQuality: string;
  settingsQualAuto: string;
  settingsQualLow: string;
  settingsQualMedium: string;
  settingsQualHigh: string;
  settingsAbilities: string;
  settingsPerksBtn: string;
  settingsTargetLock: string;
  settingsTargetOn: string;
  settingsTargetOff: string;
  settingsSensitivity: string;
  settingsSound: string;
  settingsSoundOn: string;
  settingsSoundOff: string;
  settingsSaveLabel: string;
  settingsSaveBtn: string;
  settingsCombosBtn: string;
  settingsLanguageLabel: string;

  // Desktop Ability Orbs & Row
  orbPotionTitle: string;
  orbTorchTitle: string;
  orbTorchOn: string;
  orbTorchOff: string;
  orbStanceTitle: string;
  orbStanceSword: string;
  orbStanceStaff: string;
  orbScrollTitle: string;
  orbPrimarySwordTitle: string;
  orbPrimarySpellTitle: string;
  orbPrimaryAttackDefault: string;
  orbPrimaryRiposteLabel: string;
  orbPrimarySwordLabel: string;
  orbPrimaryLeftClick: string;
  orbJumpTitle: string;
  orbBlockTitle: string;
  orbBlockRightClick: string;
  orbMeleeSwordTitle: string;
  orbMeleeStaffTitle: string;
  orbMeleeCounterLabel: string;
  orbMeleeLungeLabel: string;
  orbMeleeDefaultLabel: string;
  orbUltTitle: string;
  targetLockOnFloat: string;
  targetLockOffFloat: string;
  quickSaveToast: string;

  // Bag Modal
  bagTitle: string;
  bagSubtitle: string;
  bagUseBtn: string;
  bagEmptyBtn: string;
  bagSelectPrompt: string;
  bagCloseBtn: string;
  bagWandEquippedFeed: string;
  bagGooseFeed: string;
  bagSulfurBattleHint: string;
  bagSulfurFloat: string;
  bagSulfurFeed: string;
  bagRubyFeed: string;
  bagTopazFeed: string;
  bagGemFeed: string;
  bagKeyFeed: string;
  bagScrollBattleHint: string;

  // Quests & Win & Ad & Daily
  questsTitle: string;
  questsClaimBtn: string;
  questsBackBtn: string;
  winTitle: string;
  lossTitle: string;
  winCampaignUnlocked: string;
  winNextHallBtn: string;
  winRematchBtn: string;
  winAdDoubleBtn: string;
  winReturnMenuBtn: string;
  adTitle: string;
  adDesc: string;
  adFinishedFeed: string;
  dailyTitle: string;
  dailyStreakDesc: string;
  dailyClaimBtn: string;

  // Pause Modal
  pauseTitle: string;
  pauseCoins: string;
  pauseLevel: string;
  pauseWins: string;
  pauseStreak: string;
  pauseCombosHeader: string;
  pauseComboIceFire: string;
  pauseComboMelt: string;
  pauseComboIceLight: string;
  pauseComboSuperconduct: string;
  pauseComboPoisonFire: string;
  pauseComboDetonate: string;
  pauseComboAnyWind: string;
  pauseComboSwirl: string;
  pauseComboArcaneStatus: string;
  pauseComboResonance: string;
  pauseTipParry: string;
  pauseTipParryDesc: string;
  pauseTipUlt: string;
  pauseTipUltDesc: string;
  pauseResumeBtn: string;
  pauseShopBtn: string;
  pauseBagBtn: string;
  pauseLocationsBtn: string;
  pausePerksBtn: string;
  pauseQuestsBtn: string;
  pauseMonthlyBtn: string;
  pauseSavesBtn: string;
  pauseCombosBtn: string;
  pauseDailyGiftBtn: string;
  pauseMode3d: string;
  pauseMode2d: string;
  pauseMainMenuBtn: string;

  // Saves Modal
  savesTitle: string;
  savesUpdated: string;
  savesNotSaved: string;
  savesProfileLabel: string;
  savesNickPlaceholder: string;
  savesSaveNowBtn: string;
  savesCorruptBackupNotice: string;
  savesSlotsHeader: string;
  savesSlotsEmpty: string;
  savesLoadSlotBtn: string;
  savesDeleteSlotAria: string;
  savesExportImportTitle: string;
  savesCopiedBtn: string;
  savesCopyJsonBtn: string;
  savesDownloadJsonBtn: string;
  savesChooseFileBtn: string;
  savesImportPlaceholder: string;
  savesImportBtn: string;
  savesDangerTitle: string;
  savesDangerDesc: string;
  savesResetBtn: string;
  savesResetConfirmBtn: string;
  savesCancelBtn: string;
  savesBackBtn: string;
  savesNoticeSavedSlot: string;
  savesNoticeSlotLoaded: string;
  savesNoticeSlotCorrupt: string;
  savesNoticeJsonFallback: string;
  savesNoticeDownloaded: string;
  savesNoticeImported: string;
  savesNoticeImportErr: string;
  savesNoticeCareerReset: string;
  savesImportEmptyErr: string;
  savesImportInvalidErr: string;
  savesImportWriteErr: string;
  savesImportFormatErr: string;
  savesCheckpointWave: string;
  savesCheckpointBoss: string;
  savesCheckpointLevel: string;

  // Shop Modal
  shopTitle: string;
  shopSubtitle: string;
  shopTabBooks: string;
  shopTabMastery: string;
  shopTabTomes: string;
  shopTabScrolls: string;
  shopTabWands: string;
  shopTabPets: string;
  shopTabArmor: string;
  shopTabPotions: string;
  shopTabSkins: string;
  shopTabForge: string;
  shopSpellStats: string;
  shopActiveBadge: string;
  shopActivateBtn: string;
  shopBuyBtn: string;
  shopMasteryPrefix: string;
  shopMasteryLvl: string;
  shopMasteryD1: string;
  shopMasteryD2: string;
  shopMasteryD3: string;
  shopMasteryD4: string;
  shopMasteryD5: string;
  shopMaxBadge: string;
  shopUpgradeToLvl: string;
  shopAltarRelicBadge: string;
  shopEffectPrefix: string;
  shopAltarClaimedBadge: string;
  shopStudiedBadge: string;
  shopReadAtAltar: string;
  shopLearnBtn: string;
  shopAltarBannerTitle: string;
  shopAltarBannerClaimed: string;
  shopAltarBannerUnclaimed: string;
  shopInShopBadge: string;
  shopOnAltarBadge: string;
  shopInBagCount: string;
  shopCombatUsePrefix: string;
  shopBuyMoreBtn: string;
  shopLockedByGrimoire: string;
  shopWandLvl: string;
  shopWandStats: string;
  shopEquippedHandBadge: string;
  shopEquipBtn: string;
  shopPetStats: string;
  shopPetFly: string;
  shopSummonBtn: string;
  shopUpgradeBtn: string;
  shopArmorStat: string;
  shopPotionNames1: string;
  shopPotionNames2: string;
  shopPotionNames3: string;
  shopSkinHorns: string;
  shopSkinCrown: string;
  shopSkinGlow: string;
  shopEquippedSkinBadge: string;
  shopForgeTitle: string;
  shopForgeDesc: string;
  shopForgeRow: string;
  shopForgeMergeBtn: string;

  // Locations Modal
  locTitle: string;
  locSubtitle: string;
  locWinsCount: string;
  locTimeLabel: string;
  locSeasonLabel: string;
  locArenaNum: string;
  locSelectedBadge: string;
  locUnlockedBadge: string;
  locLockedBadge: string;

  // Monthly Calendar Modal
  monthlyTitle: string;
  monthlyDayLabel: string;
  monthlyDesc: string;
  monthlyCardDay: string;
  monthlyClaimed: string;
  monthlyClaimBtn: string;
  monthlyMissed: string;
  monthlySoon: string;

  // Skyrim Perks Modal
  perksTitle: string;
  perksSubtitle: string;
  perksPointsLabel: string;
  perksSchoolLvl: string;
  perksSchoolProgress: string;
  perksSchoolCap: string;
  perksAbilityHeader: string;
  perksReqLevel: string;
  perksLearned: string;
  perksRequires: string;
  perksSelectHint: string;
  perksActiveBtn: string;
  perksNeedLevelBtn: string;
  perksNoPointsBtn: string;
  perksUnlockBtn: string;

  // Combos Modal
  combosTitle: string;
  combosSubtitle: string;
  combosParryHeading: string;
  combosParryLead: string;
  combosParryLeadKey: string;
  combosParryLeadTail: string;
  combosReflectTitle: string;
  combosReflectDesc: string;
  combosRestoreTitle: string;
  combosRestoreDesc: string;
  combosBlockTitle: string;
  combosBlockDesc: string;
  combosReactionsHeading: string;
  combosMeltTitle: string;
  combosMeltBadge: string;
  combosMeltDesc: string;
  combosSuperTitle: string;
  combosSuperBadge: string;
  combosSuperDesc: string;
  combosToxicTitle: string;
  combosToxicBadge: string;
  combosToxicDesc: string;
  combosSwirlTitle: string;
  combosSwirlBadge: string;
  combosSwirlDesc: string;
  combosUltHeading: string;
  combosUltBadge: string;
  combosUltDescPrefix: string;
  combosUltDescSuffix: string;
  combosUltFire: string;
  combosUltIce: string;
  combosUltLight: string;
  combosUltWind: string;
  combosUltPoison: string;
  combosUltArcane: string;
  combosCloseBtn: string;

  // Grimoire Reader Modal
  grimoireAriaLabel: string;
  grimoireSealAria: string;
  grimoireKicker: string;
  grimoireTocTitle: string;
  grimoireTocAria: string;
  grimoirePrevBtn: string;
  grimoirePageCounter: string;
  grimoireNextBtn: string;
  grimoireFooterSeal: string;
  grimoireCloseBtn: string;
  grimoireClaimBtn: string;

  // Mobile Touch Controls
  mobilePotionTitle: string;
  mobileTorchTitle: string;
  mobileTorchLight: string;
  mobileTorchDark: string;
  mobileCamTitle: string;
  mobileCam1st: string;
  mobileCam3rd: string;
  mobileStanceTitle: string;
  mobileStanceSword: string;
  mobileStanceStaff: string;
  mobileCycleSpellTitle: string;
  mobileUltTitle: string;
  mobileJumpTitle: string;
  mobileOpenChest: string;
  mobileBashTitle: string;
  mobilePowerSwordTitle: string;
  mobileMeleeStaffTitle: string;
  mobileBashLabel: string;
  mobileCounterLabel: string;
  mobileLungeLabel: string;
  mobileStrikeLabel: string;
  mobileShieldTitle: string;
  mobileCastSwordTitle: string;
  mobileCastSpellTitle: string;
  mobileSwordLabel: string;
  mobileCastLabel: string;

  // Game Engine & 3D Scene Runtime Combat Strings
  engStanceSwordFeed: string;
  engStanceStaffFeed: string;
  engGuardsApproaching: string;
  engSilentArenaFeed: string;
  engBossBanner: string;
  engContinueBossFeed: string;
  engContinueWaveFeed: string;
  engNoMana: string;
  engCounterFloat: string;
  engCounterFeed: string;
  engRageStatus: string;
  engUltFire: string;
  engUltIce: string;
  engUltLightning: string;
  engUltWind: string;
  engUltPoison: string;
  engUltArcane: string;
  engUltFeed: string;
  engCheatDeathFloat: string;
  engCheatDeathFeed: string;
  engNoStamina: string;
  engLowStamina: string;
  engSlamWall: string;
  engSlamPillar: string;
  engLowStrength: string;
  engRiposteFloat: string;
  engShieldBashFloat: string;
  engMeleePowerLabel: string;
  engMeleeCombo3Label: string;
  engMeleeInterruptLabel: string;
  engSlamWallShort: string;
  engSlamPillarShort: string;
  engNoPotion: string;
  engRespiteFloat: string;
  engRedFlaskFeed: string;
  engGrimoireClaimedFloat: string;
  engAltarBlessingFloat: string;
  engGrimoireFirstFeed: string;
  engGrimoireAgainFeed: string;
  engAltarBlessingFeed: string;
  engNecroSpiritName: string;
  engNoScroll: string;
  engScrollFireFloat: string;
  engScrollFireFeed: string;
  engScrollLightFloat: string;
  engScrollLightFeed: string;
  engScrollNecroFloat: string;
  engScrollNecroFeed: string;
  engElementFeed: string;
  engShieldBastionFloat: string;
  engShieldBastionFeed: string;
  engDoubleSalvoFloat: string;
  engDoubleSalvoFeed: string;
  engSeekCoverFloat: string;
  engRetreatPillarFeed: string;
  engMageDefaultShort: string;
  engRetreatFloat: string;
  engBackstepFloat: string;
  engDodgeFloat: string;
  engRecoveredFloat: string;
  engEnemyHealingFloat: string;
  engEnemyHealingFeed: string;
  engParryFloat: string;
  engParryFeed: string;
  engBlockFloat: string;
  engWardMpFloat: string;
  engReflectFloat: string;
  engDisintegrateFloat: string;
  engSparkExecuteFloat: string;
  engResonanceFloat: string;
  engStunFloat: string;
  engMeltFloat: string;
  engMeltFeed: string;
  engSuperconductFloat: string;
  engSuperconductFeed: string;
  engToxicDetFloat: string;
  engToxicDetFeed: string;
  engSwirlFloat: string;
  engSwirlFeed: string;
  engPoisonFloat: string;
  engComboFloat: string;
  engAtronachFloat: string;
  engSrcReflectedOrb: string;
  engSrcCrossbowBolt: string;
  engSrcFireball: string;
  engSrcMagicBolt: string;
  engSrcSkelAxes: string;
  engSrcSkelSword: string;
  engSrcBarrelBlast: string;
  engYourShieldBrokenExhausted: string;
  engYourShieldBroken: string;
  engYourShieldBrokenExhaustedFeed: string;
  engYourShieldBrokenFeed: string;
  engEnemyReflectFloat: string;
  engHealBrokenFloat: string;
  engHealBrokenFeed: string;
  engEnemyShieldBrokenFloat: string;
  engEnemyShieldBrokenFeed: string;
  engCounterVolleyFloat: string;
  engBossPhase2Float: string;
  engBossPhase2Feed: string;
  engBossRageFloat: string;
  engBossRageFeed: string;
  engBossSkeletonsFloat: string;
  engBossSkeletonsFeed: string;
  engBossEntersFeed: string;
  engEnemyEntersFeed: string;
  engWaveSpawnFeed: string;
  engCounterShotChargeFloat: string;
  engCounterAttackFloat: string;
  engDashFloat: string;
  engEnemyShieldBrokenSkelFeed: string;
  engStaggeredFloat: string;
  engTrophyChestLabel: string;
  engFallenCorpseLabel: string;
  engLootGold: string;
  engLootPotionBonus: string;
  engLootScrollBonus: string;
  engCorpseLootFeed: string;
  engChestLootFeed: string;
  engKillGoldFloat: string;
  engNextGuardApproaching: string;
  engGuardSlainFeed: string;
  engBossAwakening: string;
  engDarkMageEnters: string;
  engAllGuardsSlainFeed: string;
  engBarrelExplodeFloat: string;
  engBarrelExplodeFeed: string;
  engPortalOpenFeed: string;
  engResupplyFloat: string;
  engCrossbowResupplyFeed: string;
  engSkelDodgeFloat: string;
  engFlankFloat: string;
  engPlus4BoltsFloat: string;
  engLevelUpFloat: string;
  engLevelUpFeed: string;
  engWandStarFloat: string;
  engWandStarFeed: string;
  engSkillUpFloat: string;
  engSkillUpFeed: string;
  engWandBagFloat: string;
  engWandBagFeed: string;
  engCardUnlockedFeed: string;
  engBagItemAddedFeed: string;
  engPickedPotionHealFeed: string;
  engDrawFeed: string;
  engStreakBanner: string;
  engEvoBanner: string;
  engVictoryFeed: string;
  engNewLocUnlockedFeed: string;
  engDefeatFeed: string;
  eng2dVictory: string;
  eng2dDefeat: string;
  eng2dDraw: string;

  // ThreeBattleScene Runtime Texts
  sceneDashFloat: string;
  sceneRegenPickup: string;
  sceneManaPickup: string;
  sceneShieldPickup: string;
  sceneExplosionFloat: string;
  sceneGrimoireFloat: string;

  // Mobile Touchpad, Monetization & Daily Streak
  mobileTouchpadLabel: string;
  mobileTouchpadHint: string;
  settingsTouchHeader: string;
  settingsTouchMode: string;
  settingsTouchAuto: string;
  settingsTouchOn: string;
  settingsTouchOff: string;
  settingsTouchScale: string;
  settingsTouchOpacity: string;
  settingsTouchCamSens: string;

  menuDailyBtn: string;
  menuFreeCoinsAdBtn: string;
  menuFreeCoinsLimitBtn: string;
  menuTreasuryBtn: string;
  menuMonthlyBtn: string;
  dailyDayShort: string;
  dailyClaimDoubleBtn: string;
  dailySkipBtn: string;
  winAdDoubleDoneBtn: string;
  adDescDaily: string;
  adDescMenu: string;
  adCancelBtn: string;
  shopTabTreasury: string;
  treasuryAdBannerTitle: string;
  treasuryAdBannerDesc: string;
  treasuryAdWatchBtn: string;
  packStarterName: string;
  packStarterDesc: string;
  packPouchName: string;
  packPouchDesc: string;
  packChestName: string;
  packChestDesc: string;
  packVaultName: string;
  packVaultDesc: string;
  packOneTimeBadge: string;
  packBonusBadge: string;
  packOwnedBadge: string;
  packBuyPriceBtn: string;
  checkoutTitle: string;
  checkoutModeNote: string;
  checkoutConfirmBtn: string;
  checkoutCancelBtn: string;
  purchaseSuccessToast: string;

  hudLootTalk: string;
  hudLootPickup: string;
  hudEnlightenmentBanner: string;
  hudEnlightenmentSub: string;
  minimapNorth: string;
  minimapQuestsHeader: string;
  minimapAllQuestsDone: string;
  mobileNpcTalk: string;
  mobilePickupLoot: string;
  bagTabHero: string;
  bagTabGear: string;
  bagTabStory: string;
  heroLpAvailable: string;
  heroStatLevel: string;
  heroEquipBtn: string;
  heroEquippedBadge: string;
  heroFuseBtn: string;
  heroFuseNeed2: string;
  heroNoGearYet: string;
  storyQuestDoneBadge: string;
  storyQuestReward: string;
  hudTombOpen: string;
  hudTombLocked: string;
  hudGateOpenHint: string;
  hudKeysCount: string;
  hudSecretSwitchOpen: string;
  hudWelkyndUse: string;
  hudVarlaUse: string;
  dailyCalendarTitle: string;
  dailyCalendarSubtitle: string;
  dailyCalendarCycleLabel: string;
  dailyCalendarProgressLabel: string;
  dailyCalendarDayLabel: string;
  dailyCalendarReadyLabel: string;
  dailyCalendarClaimedLabel: string;
  dailyCalendarClaimBtn: string;
  dailyCalendarClaim2xBtn: string;
  dailyCalendarTomorrow: string;
  dailyCalendarToast: string;
  dailyMilestoneWind: string;
  dailyMilestonePerk: string;
  dailyMilestoneArcane: string;
  dailyMilestoneReliquary: string;
  engSecretWallFeed: string;
  engSecretWallFloat: string;
  engWelkyndFeed: string;
  engVarlaFeed: string;
  engPendulumHitFeed: string;
  menuStartCastle: string;
  menuEnterFreeWorld: string;
  npcVoiceReplay: string;
  npcVoiceMute: string;
  npcVoiceOn: string;
  minimapHallTag: string;
  minimapFreeWorldTag: string;
  engSarcophagusOpenFeed: string;
  engRubbleCrawlFeed: string;
  engGateRisingFeed: string;
  engGateRisingFloat: string;
  engGateOpeningShort: string;
  engAllGuardsSlainGateFeed: string;
  engCryptKeyDroppedFloat: string;
  engCryptKeyDroppedFeed: string;
  engCryptKeyPickedFloat: string;
  engCryptKeyPickedFeed: string;
  engCryptKeyItemLabel: string;
  engOpenMainTombLabel: string;
  engMainTombLockedLabel: string;
  engNeedCryptKeyFloat: string;
  engNeedCryptKeyFeed: string;
  engMainTombRewardFloat: string;
  engMainTombRewardFeed: string;
  engTombSpiritBlessingFloat: string;
  engTombSpiritBlessingFeed: string;
  engBossDefeatedGateFreeWorld: string;
}

const RU: TranslationsDict = {
  gameTitle: 'БИТВА ЧАРОДЕЕВ 3D',
  menuDifficultyEasy: 'Легко',
  menuDifficultyNormal: 'Нормал',
  menuDifficultyHard: 'Сложно',
  menuDifficultyLegendary: 'Легенда',
  menuContinue: 'Продолжить',
  menuNewGame: 'Новая игра',
  menuSavesProfile: 'Сохранения и профиль',
  menuCoinsUnit: 'монет',
  menuLangAria: 'Язык игры',

  loadingAriaError: 'Ошибка загрузки игры',
  loadingAriaProgress: 'Загрузка игры: {progress}%',
  loadingLocalSafe: 'Локальные сохранения не затронуты.',
  loadingRetry: 'Повторить',
  loadingStageDefault: 'Подготовка арены...',
  loadingStageProfile: 'Загрузка профиля и ресурсов...',
  loadingStage3d: 'Загрузка 3D-модуля...',
  loadingStageArena: 'Подготовка арены...',
  loadingStageCitadel: 'Возведение цитадели...',
  loadingStageReady: 'Готово',
  loadingErrorEngine: 'Не удалось инициализировать игровой движок и 2D/WebGL холст.',
  loadingErrorFallback: 'Не удалось запустить 3D WebGL и резервный 2D-режим.',
  toastWebglLost: 'Контекст WebGL потерян — переключено на 2D режим',

  hudPointerLockHint: 'Кликните для захвата мыши (ESC — освободить)',
  hudAchievementKicker: 'ДОСТИЖЕНИЕ · +{reward} 🪙',
  hudGateBannerTitle: 'ВРАГ ПОВЕРЖЕН! ВОРОТА ОТКРЫТЫ [E]',
  hudGateBannerSub: 'Подойдите к решётке в северной стене или нажмите сюда для перехода',
  hudAltarPromptTitle: 'ПРОЧЕСТЬ ГРИМУАР [E]',
  hudAltarPromptSub: 'Открыть древний фолиант с печатью Соломона и тремя свитками стихий',
  hudLootOpen: 'ОТКРЫТЬ: {label} [E]',
  hudLootSearch: 'ОБЫСКАТЬ: {label} [E]',
  hudRiposteReady: '⚡ КОНТРУДАР ГОТОВ! [ЛКМ / G]',
  hudGrimoireFirstTitle: 'Гримуар перенесён в Магазин!',
  hudGrimoireRepeatTitle: 'Тайны алтаря обновлены!',
  hudGrimoireSub: 'Получены 3 свитка стихий: 🔥 Огонь · ⚡ Молния · 💀 Некромантия [7][8][9]',
  hudRegenShort: '💚 РЕГЕН · {sec}с',
  hudDefaultWizard: 'ЧАРОДЕЙ',
  hudMana: 'МАНА',
  hudShieldBroken: '💥 ПРОБИТ',
  hudShieldHeal: '💚 ЩИТ · ХИЛ',
  hudShield: '🛡 ЩИТ',
  hudStaminaExhausted: '⚡ УСТАЛОСТЬ',
  hudStamina: '⚡ СИЛА',
  hudLevelShort: 'УР.',
  hudMax: 'MAX',
  hudStanceSwordTitle: 'Переключить стойку: Посох мага / Клинок со щитом [T]',
  hudStanceSwordPlaque: '⚔ КЛИНОК · СЕРИЯ {step}/3 [T]',
  hudStanceStaffPlaque: '🪄 ПОСОХ · МАГИЯ [T]',
  hudCenterBanner: 'ЗАТОПЛЕННЫЙ СКЛЕП · БИТВА',
  hudWaveLabel: 'Волна {wave}/2',
  hudWaveShort: 'Волна {cur}/{total}',
  hudWaveBanner: 'ВОЛНА {wave}/{total}: {name}',
  hudScore: 'СЧЁТ',
  hudSettingsTitle: 'Настройки 3D камеры, света, графики и звука',
  hudPauseTitle: 'Пауза [ESC]',
  hudToggleShowTitle: 'Показать подробный HUD и события [H / Tab]',
  hudToggleHideTitle: 'Скрыть лишнюю инфу (оставить только главное) [H / Tab]',
  hudEnemyDefault: 'ТЁМНЫЙ МАГ',
  hudEnemyBoss: 'БОСС',
  hudEnemyAmbush: 'ЗАСАДА В ТУМАНЕ...',
  hudEnemyShieldGuard: '🛡 СТОЙКОСТЬ ЩИТА',
  hudChain: 'СЕРИЯ',
  hudUnitsShort: 'шт',

  stanceBroken: '💥 ПРОБИТ',
  stanceHealing: '💚 ЛЕЧИТСЯ!',
  stanceResupply: '🏹 ЗА БОЛТАМИ',
  stanceReload: '🏹 ЗАРЯДКА',
  stanceWave: '💥 ВОЛНА!',
  stanceCharge: '⚡ ЗАРЯД',
  stanceCover: '🏃 В УКРЫТИЕ',
  stanceRetreat: '🎭 ОТХОД',
  stanceAmbush: '👁 ЗАСАДА',
  stanceBlock: '🛡 БЛОК',
  buffCounter: '⚡ КОНТР!',
  buffPoison: '☠ ЯД {val}',
  buffVulnerable: '⚡ УЯЗВИМОСТЬ {sec}с',
  buffDoubleSalvo: '💜 ×2 ЗАЛП {sec}с',
  buffBossPhase: '⚔ БОСС Ф{phase}',
  buffCombo: '🔥 КОМБО ×{mult}',

  settingsTitle: '🏰 НАСТРОЙКИ СКЛЕПА И КАМЕРЫ',
  settingsArenaMode: 'Режим арены:',
  settingsMode3d: '🧙 3D Цитадель',
  settingsMode2d: '🎨 2D Пиксели',
  settingsCameraAngle: 'Ракурс камеры:',
  settingsCamFirstPerson: '👁️ От 1-го лица [V]',
  settingsCamFree: '🎥 360° Свободная [V]',
  settingsCamCinematic: '🎬 Кино',
  settingsCamIsometric: '📐 Изометрия',
  settingsCamPortrait: '🔎 Лицо',
  settingsTorchLeft: 'Факел (левая рука):',
  settingsTorchLit: '🔥 Горит [F]',
  settingsTorchOut: '🪵 Погашен [F]',
  settingsQuality: 'Качество графики:',
  settingsQualAuto: 'Авто',
  settingsQualLow: 'Низк.',
  settingsQualMedium: 'Сред.',
  settingsQualHigh: 'Выс.',
  settingsAbilities: 'Способности:',
  settingsPerksBtn: 'Скайрим Навыки',
  settingsTargetLock: 'Захват цели:',
  settingsTargetOn: '🎯 Включен [L]',
  settingsTargetOff: '🔓 Выключен',
  settingsSensitivity: 'Чувствительность обзора:',
  settingsSound: 'Оркестр и барабаны:',
  settingsSoundOn: '🔊 Включено',
  settingsSoundOff: '🔇 Без звука',
  settingsSaveLabel: 'Сохранение:',
  settingsSaveBtn: '💾 Сохранить [F5]',
  settingsCombosBtn: '⚡ Справочник комбо и парирования',
  settingsLanguageLabel: 'Язык:',

  orbPotionTitle: 'Выпить зелье ур.{lvl} [{lvl}] ({count} шт)',
  orbTorchTitle: 'Переключить факел в левой руке [F]',
  orbTorchOn: '🔥 Факел',
  orbTorchOff: '🪵 Погашен',
  orbStanceTitle: 'Сменить стойку: Посох / Меч и щит [T]',
  orbStanceSword: '⚔ Клинок',
  orbStanceStaff: '🪄 Посох',
  orbScrollTitle: '{name} [{key}] — {effect} ({count} шт)',
  orbPrimarySwordTitle: 'Серия ударов клинком / Контрудар [ЛКМ]',
  orbPrimarySpellTitle: '{name} [ЛКМ]',
  orbPrimaryAttackDefault: 'Основная атака',
  orbPrimaryRiposteLabel: 'Контрудар!',
  orbPrimarySwordLabel: 'Клинок {step}/3',
  orbPrimaryLeftClick: 'ЛКМ',
  orbJumpTitle: 'Тактический рывок / Прыжок [Space]',
  orbBlockTitle: 'Магический щит / Парирование [ПКМ / E]',
  orbBlockRightClick: 'ПКМ',
  orbMeleeSwordTitle: 'Силовой выпад / Контрудар / Толчок щитом при блоке [G / СКМ]',
  orbMeleeStaffTitle: 'Ближний удар / Толчок щитом при блоке [G / СКМ]',
  orbMeleeCounterLabel: 'Контр [G]',
  orbMeleeLungeLabel: 'Выпад [G]',
  orbMeleeDefaultLabel: 'G / СКМ',
  orbUltTitle: 'Ярость Архимага / Ультимейт [Q / R] ({pct}%)',
  targetLockOnFloat: '🎯 ЦЕЛЬ ЗАХВАЧЕНА [TAB]!',
  targetLockOffFloat: '🔓 СВОБОДНЫЙ ПРИЦЕЛ [TAB]',
  quickSaveToast: '💾 Сохранено: {name}',

  bagTitle: '🎒 СУМОЧКА',
  bagSubtitle: 'Инвентарь алхимии и магии · Нажмите на слот для применения',
  bagUseBtn: '✨ ИСПОЛЬЗОВАТЬ',
  bagEmptyBtn: 'НЕТ В НАЛИЧИИ',
  bagSelectPrompt: 'Выберите предмет в сумке для просмотра и применения',
  bagCloseBtn: '← ЗАКРЫТЬ',
  bagWandEquippedFeed: '🪄 Надет посох ур.{lvl}',
  bagGooseFeed: '🦆 Гусиная печень: +50 HP',
  bagSulfurBattleHint: '🟡 Серу лучше применять во время боя (+25% к огню на 15 сек)!',
  bagSulfurFloat: '🔥 +25% ОГНЯ (15с)',
  bagSulfurFeed: '🟡 Сера активирована: +25% к урону огня на 15 сек!',
  bagRubyFeed: '💎 Урон школы Огня +5%',
  bagTopazFeed: '💛 Урон молний +5%',
  bagGemFeed: '💎 Макс. мана +10',
  bagKeyFeed: '🔑 Золотой ключ открыл сундук: +45 🪙 и редкая трава!',
  bagScrollBattleHint: '📜 Свитки стихий применяются в бою клавишами [7][8][9] или из сумки!',

  questsTitle: '🎯 ЕЖЕДНЕВНЫЕ КВЕСТЫ',
  questsClaimBtn: 'Забрать награду',
  questsBackBtn: '← НАЗАД',
  winTitle: '🏆 ПОБЕДА!',
  lossTitle: '💀 ПОРАЖЕНИЕ',
  winCampaignUnlocked: 'НОВЫЙ УРОВЕНЬ КАМПАНИИ РАЗБЛОКИРОВАН 🗺️',
  winNextHallBtn: 'ВОЙТИ В СЛЕДУЮЩИЙ ЗАЛ ЦИТАДЕЛИ',
  winRematchBtn: 'РЕВАНШ',
  winAdDoubleBtn: 'РЕКЛАМА ×2 МОНЕТ (+{reward} 🪙)',
  winReturnMenuBtn: '🏛️ ВЕРНУТЬСЯ В ЗАМОК (МЕНЮ)',
  adTitle: '📺 Просмотр ролика...',
  adDesc: 'Удвоение награды за победу ×2',
  adFinishedFeed: '📺 Просмотр завершён! +{coins} 🪙 (×2)',
  dailyTitle: '🎁 ЕЖЕДНЕВНЫЙ ДАР',
  dailyStreakDesc: 'День {streak} подряд · Возвращайтесь каждый день!',
  dailyClaimBtn: '✨ ЗАБРАТЬ',

  pauseTitle: '⏸ ПАУЗА',
  pauseCoins: 'Монеты',
  pauseLevel: 'Уровень',
  pauseWins: 'Победы',
  pauseStreak: 'Серия',
  pauseCombosHeader: '🔮 СТИХИЙНЫЕ КОМБИНАЦИИ И БОЙ',
  pauseComboIceFire: '❄️ Лёд + 🔥 Огонь',
  pauseComboMelt: '💥 ТАЯНИЕ (+85% урона)',
  pauseComboIceLight: '❄️ Лёд + ⚡ Молния',
  pauseComboSuperconduct: '⚡ СВЕРХПРОВОДНИК (+25% урон)',
  pauseComboPoisonFire: '☠️ Яд + 🔥 Огонь',
  pauseComboDetonate: '☣️ ДЕТОНАЦИЯ ЯДА',
  pauseComboAnyWind: 'Любая + 🌪️ Ветер',
  pauseComboSwirl: '🌀 РАЗДУВАНИЕ ДЕБАФФОВ',
  pauseComboArcaneStatus: '✨ Аркана + Статус',
  pauseComboResonance: '🌟 РЕЗОНАНС (+12 MP)',
  pauseTipParry: '[E] Щит:',
  pauseTipParryDesc: 'Парируйте в момент удара → отражение снаряда +25 MP!',
  pauseTipUlt: '[R] Ульта:',
  pauseTipUltDesc: 'При 100% ярости вызывает стихийный катаклизм!',
  pauseResumeBtn: '▶ ПРОДОЛЖИТЬ',
  pauseShopBtn: '📖 Гримуар и магазин',
  pauseBagBtn: '🎒 Сумочка',
  pauseLocationsBtn: '🗺 Карта 20 арен',
  pausePerksBtn: '🌌 Навыки',
  pauseQuestsBtn: '🎯 Квесты',
  pauseMonthlyBtn: '📅 Календарь наград',
  pauseSavesBtn: '💾 Сохранения',
  pauseCombosBtn: '⚡ Комбо и парир',
  pauseDailyGiftBtn: '🎁 Забрать ежедневный дар (+{reward})',
  pauseMode3d: '🧙 Режим: 3D',
  pauseMode2d: '🎨 Режим: 2D',
  pauseMainMenuBtn: '🏠 Главное меню',

  savesTitle: 'Сохранения и профиль',
  savesUpdated: 'обновлено {time}',
  savesNotSaved: 'не сохранено',
  savesProfileLabel: 'Локальный профиль мага (без внешней авторизации):',
  savesNickPlaceholder: 'Имя мага',
  savesSaveNowBtn: 'Сохранить сейчас',
  savesCorruptBackupNotice: 'Обнаружена резервная копия ранее повреждённого сохранения в локальном хранилище.',
  savesSlotsHeader: 'Сохранённые слоты ({count})',
  savesSlotsEmpty: 'Именных слотов пока нет. Автосохранение работает автоматически, а кнопку «Сохранить сейчас» можно использовать для ручных точек возврата.',
  savesLoadSlotBtn: 'Загрузить',
  savesDeleteSlotAria: 'Удалить слот {name}',
  savesExportImportTitle: 'Экспорт и импорт JSON (save-v2)',
  savesCopiedBtn: 'JSON скопирован',
  savesCopyJsonBtn: 'Копировать JSON',
  savesDownloadJsonBtn: 'Скачать .json',
  savesChooseFileBtn: 'Выбрать файл',
  savesImportPlaceholder: 'Вставьте JSON сохранения v2 или старый код профиля...',
  savesImportBtn: 'Импорт',
  savesDangerTitle: 'Опасная зона: полный сброс карьеры',
  savesDangerDesc: 'Удалит монеты, уровень, заклинания, посохи, скины, достижения и все слоты.',
  savesResetBtn: 'Сбросить карьеру',
  savesResetConfirmBtn: 'Подтвердить удаление',
  savesCancelBtn: 'Отмена',
  savesBackBtn: '← Назад',
  savesNoticeSavedSlot: 'Сохранено в слот: {name} ({kb} КБ)',
  savesNoticeSlotLoaded: 'Загружен локальный профиль: {name}',
  savesNoticeSlotCorrupt: 'Слот повреждён и не может быть загружен',
  savesNoticeJsonFallback: 'JSON экспорта помещён в поле ниже для копирования',
  savesNoticeDownloaded: 'Файл сохранения v2 скачан',
  savesNoticeImported: 'Сохранение v2 успешно проверено и импортировано',
  savesNoticeImportErr: 'Ошибка импорта сохранения',
  savesNoticeCareerReset: 'Карьера полностью сброшена, начат чистый профиль',
  savesImportEmptyErr: 'Пустые данные импорта',
  savesImportInvalidErr: 'Файл сохранения не прошёл проверку структуры или содержит недопустимые значения',
  savesImportWriteErr: 'Не удалось атомарно записать импортированное сохранение',
  savesImportFormatErr: 'Неверный формат JSON или кода сохранения',
  savesCheckpointWave: '{arena} · Волна {wave}/{total}',
  savesCheckpointBoss: '{arena} · Финальная дуэль',
  savesCheckpointLevel: '{arena} · Ур. {level}',

  shopTitle: '📖 ГРИМУАР И МАГАЗИН АРХИМАГА',
  shopSubtitle: 'Система прокачки в традициях Gothic 3, Two Worlds и Fable',
  shopTabBooks: '📕 Стихии',
  shopTabMastery: '⚡ Мастерство чар',
  shopTabTomes: '📜 Древние Гримуары',
  shopTabScrolls: '🪄 Свитки Алтаря',
  shopTabWands: '🪄 Посохи',
  shopTabPets: '🐾 Питомцы',
  shopTabArmor: '🧥 Доспехи',
  shopTabPotions: '🧪 Зелья',
  shopTabSkins: '✨ Облики и Скины',
  shopTabForge: '⚗ Кузница',
  shopSpellStats: 'Урон ×{dmg} · Скор ×{spd} · Мана {mana}',
  shopActiveBadge: '✓ АКТИВНО',
  shopActivateBtn: 'Активировать',
  shopBuyBtn: 'Купить {price} 🪙',
  shopMasteryPrefix: 'Мастерство: {name}',
  shopMasteryLvl: 'УР. {lvl} / 5',
  shopMasteryD1: 'Базовый снаряд и начальный урон.',
  shopMasteryD2: 'Увеличенный размер снаряда, +25% урона.',
  shopMasteryD3: 'Мощный стихийный шлейф, +50% урона.',
  shopMasteryD4: 'Ярость стихии, колоссальный радиус взрыва, +75% урона.',
  shopMasteryD5: '👑 АБСОЛЮТНОЕ МАСТЕРСТВО: гигантский катаклизм, +100% урона!',
  shopMaxBadge: '★ МАКСИМУМ',
  shopUpgradeToLvl: 'Улучшить Ур.{lvl} ({cost} 🪙)',
  shopAltarRelicBadge: 'РЕЛИКВИЯ АЛТАРЯ',
  shopEffectPrefix: 'Эффект: {text}',
  shopAltarClaimedBadge: '✓ ПОЛУЧЕНО С АЛТАРЯ',
  shopStudiedBadge: '✓ ИЗУЧЕНО',
  shopReadAtAltar: '🔍 Прочтите на центральном алтаре арены',
  shopLearnBtn: 'Изучить {cost} 🪙',
  shopAltarBannerTitle: 'Гримуар Алтаря Стихий',
  shopAltarBannerClaimed: 'Фолиант перенесён в ваш Магазин! Вы можете докупать 3 магических свитка или читать книгу на алтаре в новых боях.',
  shopAltarBannerUnclaimed: 'Подойдите к готическому пюпитру в центре арены и нажмите [E], чтобы прочесть и забрать гримуар с 3 свитками стихий.',
  shopInShopBadge: '✓ В МАГАЗИНЕ',
  shopOnAltarBadge: '⏳ НА АЛТАРЕ',
  shopInBagCount: 'В сумке: {count} шт',
  shopCombatUsePrefix: 'Применение в бою: {text}',
  shopBuyMoreBtn: 'Докупить {cost} 🪙',
  shopLockedByGrimoire: '🔒 Откроет Гримуар',
  shopWandLvl: '{name} (Ур.{lvl})',
  shopWandStats: 'Базовый урон {dmg} · Снарядов {count}',
  shopEquippedHandBadge: '✓ В РУКАХ',
  shopEquipBtn: 'Надеть',
  shopPetStats: 'Урон {dmg} · HP {hp}',
  shopPetFly: '· Парящий',
  shopSummonBtn: 'Призвать {cost} 🪙',
  shopUpgradeBtn: 'Улучшить {cost} 🪙',
  shopArmorStat: '{desc}: +{val}',
  shopPotionNames1: 'Малое зелье (+25 HP)',
  shopPotionNames2: 'Среднее зелье (+50 HP)',
  shopPotionNames3: 'Великое зелье (+100 HP)',
  shopSkinHorns: 'Демонические рога · ',
  shopSkinCrown: 'Золотая корона · ',
  shopSkinGlow: 'Свечение: {glow}',
  shopEquippedSkinBadge: '✓ НАДЕТО',
  shopForgeTitle: '⚗ Слияние трёх посохов',
  shopForgeDesc: 'Объедините 3 одинаковых посоха для получения одного посоха высшего уровня!',
  shopForgeRow: '{name} (Ур.{lvl}) — в сумке: {count} шт',
  shopForgeMergeBtn: '⚗ Слить 3 → Ур.{next}',

  locTitle: '🗺 КАРТА 20 АРЕН И ЛОКАЦИЙ',
  locSubtitle: 'Миры Gothic 3, Two Worlds и Fable · Выберите арену для дуэли',
  locWinsCount: 'Побед: {wins}',
  locTimeLabel: 'Время суток:',
  locSeasonLabel: 'Время года:',
  locArenaNum: 'АРЕНА #{num}',
  locSelectedBadge: '✓ ВЫБРАНО',
  locUnlockedBadge: 'ОТКРЫТО',
  locLockedBadge: '🔒 ЗАКРЫТО',

  monthlyTitle: '📅 ЕЖЕМЕСЯЧНЫЙ КАЛЕНДАРЬ НАГРАД',
  monthlyDayLabel: '{month} · День {day}',
  monthlyDesc: 'Заходите каждый день месяца, чтобы получать награды золотом и реальными предметами в сумочку! Награду можно забрать только в текущий календарный день.',
  monthlyCardDay: 'ДЕНЬ {day}',
  monthlyClaimed: '✓ ЗАБРАНО',
  monthlyClaimBtn: 'ЗАБРАТЬ',
  monthlyMissed: 'ПРОПУЩЕН',
  monthlySoon: '🔒 СКОРО',

  perksTitle: 'Школы Магии Скайрима',
  perksSubtitle: 'Созвездия способностей и тайных искусств',
  perksPointsLabel: 'ОЧКИ СПОСОБНОСТЕЙ:',
  perksSchoolLvl: 'УР. {lvl} / 100',
  perksSchoolProgress: 'ПРОКАЧКА ШКОЛЫ',
  perksSchoolCap: '{lvl} / 100 УР',
  perksAbilityHeader: 'СПОСОБНОСТЬ {school}',
  perksReqLevel: 'ТРЕБУЕТСЯ: {lvl} УРОВЕНЬ',
  perksLearned: 'ИЗУЧЕНО ✓',
  perksRequires: 'Требует: ',
  perksSelectHint: 'Выберите звезду на созвездии для просмотра способности',
  perksActiveBtn: '★ СПОСОБНОСТЬ АКТИВНА',
  perksNeedLevelBtn: 'Нужен уровень {lvl}',
  perksNoPointsBtn: 'Нет очков способностей',
  perksUnlockBtn: '★ Изучить перк (1 очко)',

  combosTitle: 'Стихийные Комбо и Парирование',
  combosSubtitle: 'Секреты высшей магии архимагов и тактика победы в 3D дуэлях',
  combosParryHeading: 'Идеальное Парирование (Perfect Parry) [E] / [Shift]',
  combosParryLead: 'Поднимите магический щит ',
  combosParryLeadKey: '[E]',
  combosParryLeadTail: ' ровно за долю секунды до попадания вражеского заклинания.',
  combosReflectTitle: '⚡ Отражение:',
  combosReflectDesc: 'Снаряд летит назад во врага со скоростью ×1.5 и уроном ×1.5!',
  combosRestoreTitle: '✨ Восстановление:',
  combosRestoreDesc: '+25 Маны мгновенно и +20% заряда Ультимейта!',
  combosBlockTitle: '🛡️ Обычный блок:',
  combosBlockDesc: 'Поглощает снаряд, дает +4% ульты и активирует защиту томов.',
  combosReactionsHeading: 'Стихийные Реакции (Комбинируйте заклинания!)',
  combosMeltTitle: '🔥 + ❄️ ТАЯНИЕ (MELT)',
  combosMeltBadge: '+85% Урона',
  combosMeltDesc: 'Попадание Огнем по врагу под действием Льда растапливает мороз и вызывает мощный термический взрыв с огромным бонусным уроном!',
  combosSuperTitle: '⚡ + ❄️ СВЕРХПРОВОДНИК',
  combosSuperBadge: '+25% Уязвимость',
  combosSuperDesc: 'Молния по замерзшему врагу накладывает статус «Уязвимость» на 4 секунды: все ваши последующие атаки наносят на 25% больше урона!',
  combosToxicTitle: '🔥 + ☠️ ДЕТОНАЦИЯ ТОКСИНОВ',
  combosToxicBadge: 'Взрыв Яда',
  combosToxicDesc: 'Огненный выстрел по отравленному врагу взрывает токсины, мгновенно конвертируя заряды яда в мощнейший удар по здоровью!',
  combosSwirlTitle: '🌪️ + ЛЮБАЯ СТИХИЯ: РАЗДУВАНИЕ',
  combosSwirlBadge: 'Продление',
  combosSwirlDesc: 'Заклинание ветра раздувает пламя, мороз, яд или электричество, продлевая длительность негативных эффектов и усиливая их!',
  combosUltHeading: 'Ярость Архимага / Ультимейт [R]',
  combosUltBadge: '100% Заряда',
  combosUltDescPrefix: 'Ультимейт заряжается при попадании по врагу, критических ударах и успешных парированиях. При нажатии ',
  combosUltDescSuffix: ' призывает природный катаклизм:',
  combosUltFire: 'Метеоритный дождь',
  combosUltIce: 'Ледниковый разлом',
  combosUltLight: 'Гнев Зевса',
  combosUltWind: 'Смерч бесконечности',
  combosUltPoison: 'Чумные гейзеры',
  combosUltArcane: 'Космический звездопад',
  combosCloseBtn: 'ПОНЯТНО, В БОЙ! ⚔️',

  grimoireAriaLabel: 'Гримуар Алтаря Стихий',
  grimoireSealAria: 'Золотая Печать Соломона',
  grimoireKicker: 'Гримуар Алтаря Стихий · Кодекс Мага',
  grimoireTocTitle: 'Оглавление',
  grimoireTocAria: 'Оглавление Гримуара',
  grimoirePrevBtn: '← Предыдущая',
  grimoirePageCounter: 'Лист {roman} / IV',
  grimoireNextBtn: 'Следующая →',
  grimoireFooterSeal: 'Печать Соломона · ΣΙΓΙΛΛΟΝ ΑΛΤΑΡΙΑ',
  grimoireCloseBtn: 'Отложить книгу (Esc)',
  grimoireClaimBtn: 'Забрать Гримуар и 3 свитка (Пробел)',

  mobilePotionTitle: 'Выпить зелье лечения',
  mobileTorchTitle: 'Факел в левой руке [F]',
  mobileTorchLight: 'Свет',
  mobileTorchDark: 'Тьма',
  mobileCamTitle: 'Переключить вид камеры [V]',
  mobileCam1st: '1-е',
  mobileCam3rd: '3-е',
  mobileStanceTitle: 'Сменить стойку: Посох / Меч и щит [T]',
  mobileStanceSword: 'Меч',
  mobileStanceStaff: 'Посох',
  mobileCycleSpellTitle: 'Сменить заклинание',
  mobileUltTitle: 'Ультимейт ({pct}%)',
  mobileJumpTitle: 'Прыжок / Рывок',
  mobileOpenChest: '🧰 Открыть сундук',
  mobileBashTitle: 'Толчок щитом в упор',
  mobilePowerSwordTitle: 'Силовой выпад клинком',
  mobileMeleeStaffTitle: 'Ближний удар в упор',
  mobileBashLabel: 'ТОЛЧОК',
  mobileCounterLabel: 'КОНТР',
  mobileLungeLabel: 'ВЫПАД',
  mobileStrikeLabel: 'УДАР',
  mobileShieldTitle: 'Магический щит / Парирование',
  mobileCastSwordTitle: 'Серия ударов клинком',
  mobileCastSpellTitle: 'Атака: {name}',
  mobileSwordLabel: 'КЛИНОК',
  mobileCastLabel: 'ЧАРЫ',

  engStanceSwordFeed: '⚔ СТОЙКА: КЛИНОК',
  engStanceStaffFeed: '🪄 СТОЙКА: ПОСОХ',
  engGuardsApproaching: 'Приближение стражи...',
  engSilentArenaFeed: '🌫 В коридорах крепости гулкая тишина... слышен шорох древних гробниц и каменных завалов!',
  engBossBanner: '⚔ БОСС: {name}',
  engContinueBossFeed: '▶ Бой продолжен: финальная дуэль на арене!',
  engContinueWaveFeed: '▶ Продолжение боя: волна {wave}/{total}',
  engNoMana: 'Нет маны!',
  engCounterFloat: '⚡ КОНТР! ×2',
  engCounterFeed: '⚡ КОНТРАТАКА! ×2 УРОН',
  engRageStatus: 'Ярость {pct}% / 100%',
  engUltFire: '🔥 АРМАГЕДДОН!',
  engUltIce: '❄️ ЛЕДНИКОВЫЙ РАЗЛОМ!',
  engUltLightning: '⚡ ГНЕВ ЗЕВСА!',
  engUltWind: '🌪️ СМЕРТОНОСНЫЙ ВИХРЬ!',
  engUltPoison: '☠️ ЧУМНАЯ БЕЗДНА!',
  engUltArcane: '✨ ЗВЁЗДНЫЙ КОЛЛАПС!',
  engUltFeed: '🌟 УЛЬТИМЕЙТ: {name}',
  engCheatDeathFloat: '✨ ОБМАН СМЕРТИ! +60% HP',
  engCheatDeathFeed: '✨ Сработал Обман Смерти: восстановлено 60% HP!',
  engNoStamina: '⚡ НЕТ ВЫНОСЛИВОСТИ!',
  engLowStamina: '⚡ МАЛО ВЫНОСЛИВОСТИ!',
  engSlamWall: '💥 О СТЕНУ! -{dmg}',
  engSlamPillar: '💥 О КОЛОННУ! -{dmg}',
  engLowStrength: '⚡ МАЛО СИЛ!',
  engRiposteFloat: '⚡ КОНТРУДАР!',
  engShieldBashFloat: '🛡 ТОЛЧОК ЩИТОМ!',
  engMeleePowerLabel: '💥 ВЫПАД',
  engMeleeCombo3Label: '⚔ III УДАР',
  engMeleeInterruptLabel: '⚔ ПРЕРВАНО!',
  engSlamWallShort: '💥 О СТЕНУ!',
  engSlamPillarShort: '💥 О КОЛОННУ!',
  engNoPotion: 'Нет зелья!',
  engRespiteFloat: '💨 ПЕРЕДЫШКА! РЫВОК ГОТОВ',
  engRedFlaskFeed: '❤️ Красная колба: +{heal} HP и плавный реген!',
  engGrimoireClaimedFloat: '📖 ГРИМУАР ЗАБРАН! +3 СВИТКА',
  engAltarBlessingFloat: '📖 БЛАГОСЛОВЕНИЕ АЛТАРЯ +25 MP',
  engGrimoireFirstFeed: '📖 Гримуар Алтаря Стихий перенесён в Магазин! Получено 3 свитка: Огонь, Молния, Некромантия!',
  engGrimoireAgainFeed: '📖 Вы прочли древние страницы алтаря и получили 3 свитка стихий!',
  engAltarBlessingFeed: '📖 Алтарь благословил вас (+25 MP). Свитки обновятся после новой победы.',
  engNecroSpiritName: 'Дух Некромантии',
  engNoScroll: 'Нет свитка!',
  engScrollFireFloat: '🔥 СВИТОК ОГНЯ!',
  engScrollFireFeed: '🔥 Применён {name}: огненный вихрь!',
  engScrollLightFloat: '⚡ СВИТОК МОЛНИИ! +35 MP',
  engScrollLightFeed: '⚡ Применён {name}: цепная гроза и +35 маны!',
  engScrollNecroFloat: '💀 НЕКРОМАНТИЯ! +{heal} HP',
  engScrollNecroFeed: '💀 Применён {name}: +{heal} HP и призван дух!',
  engElementFeed: '✨ Стихия: {name}',
  engShieldBastionFloat: '💚 ОПЛОТ ЩИТА: ХИЛ!',
  engShieldBastionFeed: '💚 Щит удержан 15с — включена регенерация здоровья!',
  engDoubleSalvoFloat: '⚡ ДВОЙНОЙ ЗАЛП!',
  engDoubleSalvoFeed: '⚡ Двойной залп активирован!',
  engSeekCoverFloat: '🏃 В УКРЫТИЕ!',
  engRetreatPillarFeed: '🏃 {name} отступает за колонну!',
  engMageDefaultShort: 'Маг',
  engRetreatFloat: '🎭 ОТХОД!',
  engBackstepFloat: '💨 ОТСКОК!',
  engDodgeFloat: '💨 УКЛОНЕНИЕ',
  engRecoveredFloat: '✨ ВОССТАНОВИЛСЯ!',
  engEnemyHealingFloat: '💚 ЛЕЧЕНИЕ! ПРЕРВИТЕ!',
  engEnemyHealingFeed: '💚 {name} лечится за колонной — обойдите укрытие!',
  engParryFloat: '✨ ПАРИРОВАНО! КОНТРУДАР ГОТОВ',
  engParryFeed: '✨ ИДЕАЛЬНОЕ ПАРИРОВАНИЕ — окно контрудара!',
  engBlockFloat: '🛡 БЛОК!',
  engWardMpFloat: '+{mp} MP ОБЕРЕГ',
  engReflectFloat: 'ОТРАЖЕНИЕ {dmg}!',
  engDisintegrateFloat: '⚡ ДЕЗИНТЕГРАЦИЯ!',
  engSparkExecuteFloat: '⚡ ИСКРОВАЯ КАЗНЬ!',
  engResonanceFloat: '👁 РЕЗОНАНС +{dmg}',
  engStunFloat: '💫 ОГЛУШЕНИЕ!',
  engMeltFloat: '💥 ТАЯНИЕ! +{dmg}',
  engMeltFeed: '💥 ТАЯНИЕ! +{dmg}',
  engSuperconductFloat: '⚡ СВЕРХПРОВОДНИК!',
  engSuperconductFeed: '⚡ СВЕРХПРОВОДНИК! (Уязвимость +25%)',
  engToxicDetFloat: '☣️ ДЕТОНАЦИЯ! +{dmg}',
  engToxicDetFeed: '☣️ ДЕТОНАЦИЯ ТОКСИНОВ! +{dmg}',
  engSwirlFloat: '🌀 РАЗДУВАНИЕ!',
  engSwirlFeed: '🌀 РАЗДУВАНИЕ СТИХИЙ!',
  engPoisonFloat: '☠ ЯД!',
  engComboFloat: '×{combo} КОМБО!',
  engAtronachFloat: '🌀 АТРОНАХ +{mp} MP',
  engSrcReflectedOrb: 'Отражённый шар',
  engSrcCrossbowBolt: 'Арбалетный болт',
  engSrcFireball: 'Огненный шар',
  engSrcMagicBolt: 'Магический шар',
  engSrcSkelAxes: 'Топоры скелета',
  engSrcSkelSword: 'Меч скелета',
  engSrcBarrelBlast: 'Взрыв бочки',
  engYourShieldBrokenExhausted: '⚡ ЩИТ СОРВАН (УСТАЛОСТЬ)!',
  engYourShieldBroken: '💥 ВАШ ЩИТ ПРОБИТ!',
  engYourShieldBrokenExhaustedFeed: '⚡ Выносливость кончилась — щит сбит!',
  engYourShieldBrokenFeed: '💥 Ваш щит пробит! Опустите блок для восстановления.',
  engEnemyReflectFloat: '🪞 ОТРАЖЕНИЕ!',
  engHealBrokenFloat: '💔 ЛЕЧЕНИЕ СОРВАНО!',
  engHealBrokenFeed: '💔 Лечение врага прервано!',
  engEnemyShieldBrokenFloat: '💥 ЩИТ ПРОБИТ!',
  engEnemyShieldBrokenFeed: '💥 Щит вражеского мага пробит!',
  engCounterVolleyFloat: '⚡ КОНТР-ЗАЛП!',
  engBossPhase2Float: '⚔ ФАЗА 2!',
  engBossPhase2Feed: '⚔ БОСС: ФАЗА 2! (Барьер восстановлен)',
  engBossRageFloat: '⚔ ЯРОСТЬ!',
  engBossRageFeed: '⚔ БОСС ВПАЛ В ЯРОСТЬ!',
  engBossSkeletonsFloat: '⚔ СКЕЛЕТЫ!',
  engBossSkeletonsFeed: '⚠ Босс поднял костяных воинов!',
  engBossEntersFeed: '⚔ БОСС ВЫХОДИТ НА АРЕНУ: {name}',
  engEnemyEntersFeed: '🧙 ПРОТИВНИК ВСТУПАЕТ В БОЙ: {name}',
  engWaveSpawnFeed: '💀 Волна {wave}/{total}: {name}',
  engCounterShotChargeFloat: '⚡ ЗАРЯД КОНТР-ВЫСТРЕЛА!',
  engCounterAttackFloat: '⚔ КОНТРАТАКА!',
  engDashFloat: '💨 РЫВОК!',
  engEnemyShieldBrokenSkelFeed: '💥 Пробит щит: {name}!',
  engStaggeredFloat: '💫 ОТШАТНУЛСЯ!',
  engTrophyChestLabel: 'Трофейный сундук',
  engFallenCorpseLabel: 'Палший {name}',
  engLootGold: '🦴 +{coins} золота',
  engLootPotionBonus: ' + 🧪 Зелье',
  engLootScrollBonus: ' + 📜 Свиток',
  engCorpseLootFeed: '🦴 Обыск: {msg}',
  engChestLootFeed: '🧰 Открыт трофейный сундук: +{gold} золота, зелье и свиток!',
  engKillGoldFloat: '💀 +{coins} золота',
  engNextGuardApproaching: 'Следующий противник на подходе...',
  engGuardSlainFeed: '🛡 Противник повержен! Вдали слышны шаги следующего...',
  engBossAwakening: 'Пробуждение босса...',
  engDarkMageEnters: 'Выход тёмного мага...',
  engAllGuardsSlainFeed: '✨ Все стражи пали! Скоро выйдет главный маг...',
  engBarrelExplodeFloat: '💥 ВЗРЫВ БОЧКИ!',
  engBarrelExplodeFeed: '💥 Детонация алхимической бочки!',
  engPortalOpenFeed: '🌀 Вспыхивает портал: {name}...',
  engResupplyFloat: '🏹 ЗА БОЛТАМИ!',
  engCrossbowResupplyFeed: '🏹 Скелет-арбалетчик бежит к стойке за болтами!',
  engSkelDodgeFloat: '💨 УВОРОТ!',
  engFlankFloat: '💨 ФЛАНГ!',
  engPlus4BoltsFloat: '🏹 +4 БОЛТА!',
  engLevelUpFloat: '⭐ УРОВЕНЬ {lvl}!',
  engLevelUpFeed: '⭐ Новый уровень {lvl}! +{hp} HP',
  engWandStarFloat: '⭐ {stars}/3 ЗВЁЗД! +{pct}% УРОНА',
  engWandStarFeed: '⭐ Посох ур.{lvl}: {stars}/3 звёзд!',
  engSkillUpFloat: '✨ {school} {lvl}! (+1 ОЧКО)',
  engSkillUpFeed: '✨ НАВЫК [{school}] ПОВЫШЕН ДО {lvl}! (+1 ОЧКО СПОСОБНОСТЕЙ)',
  engWandBagFloat: '+ 🪵 Посох ур.{lvl}',
  engWandBagFeed: '🪄 Посох ур.{lvl} добавлен в сумочку!',
  engCardUnlockedFeed: '🃏 Открыта школа: {name}!',
  engBagItemAddedFeed: '{icon} +{name} в сумочку',
  engPickedPotionHealFeed: '🧪 Подобранное зелье «{name}» исцелило +{heal} HP!',
  engDrawFeed: '⚖ Ничья',
  engStreakBanner: '🔥 СЕРИЯ {streak}! +{bonus} 🪙',
  engEvoBanner: '🧙 ЭВОЛЮЦИЯ! {name} ({evo}/5)',
  engVictoryFeed: '🏆 Победа! +{reward} 🪙',
  engNewLocUnlockedFeed: '🗺 Новая локация: {name}!',
  engDefeatFeed: '💀 Поражение',
  eng2dVictory: '🏆 ПОБЕДА!',
  eng2dDefeat: '💀 ПОРАЖЕНИЕ',
  eng2dDraw: '⚖ НИЧЬЯ',

  sceneDashFloat: '💨 РЫВОК!',
  sceneRegenPickup: '+{amt} ❤️ + РЕГЕН',
  sceneManaPickup: '+{amt} 💧 МАНА',
  sceneShieldPickup: '+{amt} 🛡 ЩИТ',
  sceneExplosionFloat: '💥 ВЗРЫВ!',
  sceneGrimoireFloat: '📖 ГРИМУАР ЗАБРАН!',

  mobileTouchpadLabel: 'ОБЗОР',
  mobileTouchpadHint: 'Свайп',
  settingsTouchHeader: 'Мобильный HUD и тачпад:',
  settingsTouchMode: 'Сенсорные кнопки:',
  settingsTouchAuto: 'Авто',
  settingsTouchOn: 'Вкл',
  settingsTouchOff: 'Выкл',
  settingsTouchScale: 'Масштаб кнопок:',
  settingsTouchOpacity: 'Прозрачность HUD:',
  settingsTouchCamSens: 'Чувств. тачпада:',

  menuDailyBtn: '🎁 Бонус дня (+{reward} 🪙)',
  menuFreeCoinsAdBtn: '📺 +{reward} 🪙 Бесплатно ({used}/{limit})',
  menuFreeCoinsLimitBtn: '✓ Бонус за рекламу получен ({limit}/{limit})',
  menuTreasuryBtn: '💎 Сокровищница и наборы',
  menuMonthlyBtn: '📅 Календарь',
  dailyDayShort: 'День {day}',
  dailyClaimDoubleBtn: '📺 ЗАБРАТЬ ×2 (+{reward} 🪙)',
  dailySkipBtn: 'Позже',
  winAdDoubleDoneBtn: '✓ НАГРАДА УДВОЕНА ×2 (+{reward} 🪙)',
  adDescDaily: 'Удвоение ежедневного подарка ×2',
  adDescMenu: 'Получение сундука монет за просмотр',
  adCancelBtn: 'Отмена',
  shopTabTreasury: '💎 Монеты и паки',
  treasuryAdBannerTitle: 'Бесплатные монеты за рекламу',
  treasuryAdBannerDesc: 'Получите +{coins} 🪙 в казну (осталось сегодня: {left}/{limit})',
  treasuryAdWatchBtn: '📺 +{coins} 🪙',
  packStarterName: 'Стартовый набор Архимага',
  packStarterDesc: '350 + 150 бонусных монет, 5 зелий и 3 стихийных свитка',
  packPouchName: 'Кошель подмастерья',
  packPouchDesc: 'Быстрое пополнение золота на новые заклинания и зелья',
  packChestName: 'Сундук гильдии магов',
  packChestDesc: '850 + 150 бонусных монет для посохов и брони',
  packVaultName: 'Королевская сокровищница',
  packVaultDesc: '2400 + 600 бонусных монет — максимальный запас казны',
  packOneTimeBadge: '1 РАЗ · ×3 ВЫГОДА',
  packBonusBadge: '+{bonus} БОНУС',
  packOwnedBadge: '✓ ПОЛУЧЕНО',
  packBuyPriceBtn: 'Купить · {price}',
  checkoutTitle: 'Подтверждение покупки',
  checkoutModeNote: 'Тестовый режим оплаты (синхронизируется с порталом PlayGameFree при публикации)',
  checkoutConfirmBtn: '✓ Подтвердить ({price})',
  checkoutCancelBtn: 'Отмена',
  purchaseSuccessToast: '💎 Получено: {name} (+{coins} 🪙)',

  hudLootTalk: '[E] Поговорить: {label}',
  hudLootPickup: '[E] Взять: {label}',
  hudEnlightenmentBanner: '✨ ПРОСВЕТЛЕНИЕ · УРОВЕНЬ {level}',
  hudEnlightenmentSub: 'Здоровье и мана восстановлены · +2 очка навыков LP',
  minimapNorth: 'С',
  minimapQuestsHeader: 'Задания ({done}/{total})',
  minimapAllQuestsDone: 'Все испытания Круга пройдены!',
  mobileNpcTalk: '💬 {label}',
  mobilePickupLoot: '✨ {label}',
  bagTabHero: '🌟 Герой / LP',
  bagTabGear: '⚔️ Трофеи ★',
  bagTabStory: '📜 Сюжет',
  heroLpAvailable: 'Свободные очки обучения (LP): {lp}',
  heroStatLevel: 'Ур. {lvl}',
  heroEquipBtn: 'Надеть',
  heroEquippedBadge: '✓ Надето',
  heroFuseBtn: '⚒ Слить ★',
  heroFuseNeed2: 'Нужно 2 шт.',
  heroNoGearYet: 'Побеждайте скелетов и говорите с магами стихий, чтобы собрать мечи, щиты и карты!',
  storyQuestDoneBadge: '✓ Выполнено',
  storyQuestReward: 'Награда: +{coins} 🪙 · +{xp} XP',
  hudTombOpen: '[E] Открыть Главную гробницу',
  hudTombLocked: '[🔒] Нужен Ключ стража',
  hudGateOpenHint: '🚪 Железные врата подняты! Пройдите на север → {next}',
  hudKeysCount: '🗝️ Ключи: {count}',
  hudSecretSwitchOpen: '[E] Нажать тайный кирпич: {label}',
  hudWelkyndUse: '[E] Поглотить Камень Велкинда (Мана)',
  hudVarlaUse: '[E] Поглотить Камень Варлы (HP + Мана + Сила)',
  dailyCalendarTitle: 'Календарь наград · 30 дней',
  dailyCalendarSubtitle: 'Мягкая серия: пропуск дня не сбрасывает прогресс. Супер-бонусы на 7, 14, 21 и 30 день.',
  dailyCalendarCycleLabel: 'Цикл {cycle}',
  dailyCalendarProgressLabel: '{day}/30 получено',
  dailyCalendarDayLabel: 'День {day}',
  dailyCalendarReadyLabel: 'Доступно',
  dailyCalendarClaimedLabel: 'Получено',
  dailyCalendarClaimBtn: 'Забрать',
  dailyCalendarClaim2xBtn: 'Забрать ×2 · Реклама',
  dailyCalendarTomorrow: 'Награда на сегодня получена — возвращайтесь завтра',
  dailyCalendarToast: 'Награда дня: +{coins} 🪙',
  dailyMilestoneWind: 'Стихия Ветра (или +350 🪙)',
  dailyMilestonePerk: '+1 Очко перка и +1 LP',
  dailyMilestoneArcane: 'Стихия Арканы (или +600 🪙)',
  dailyMilestoneReliquary: 'Реликварий Архимага',
  engSecretWallFeed: '🧱 Потайной механизм щёлкнул — каменная стена сдвигается!',
  engSecretWallFloat: '🧱 ПОТАЙНОЙ ХОД ОТКРЫТ!',
  engWelkyndFeed: '💠 Камень Велкинда восстановил вашу ману и усилил заклинания!',
  engVarlaFeed: '✨ Камень Варлы полностью восстановил здоровье, ману и даровал мощь!',
  engPendulumHitFeed: '🪓 Вы попали под маятниковое лезвие ловушки (-{dmg} HP)!',
  menuStartCastle: '⚔️ Начать в Замке (Зал I)',
  menuEnterFreeWorld: '🌲 Свободный мир Миртаны',
  npcVoiceReplay: '🔊 Озвучить',
  npcVoiceMute: '🔇 Тихо',
  npcVoiceOn: '🔊 Голос',
  minimapHallTag: 'Зал {stage}/4',
  minimapFreeWorldTag: 'Свободный мир',
  engSarcophagusOpenFeed: '⚰️ Из саркофага поднимается страж: {name}!',
  engRubbleCrawlFeed: '🪨 Из каменного завала выползает страж: {name}!',
  engGateRisingFeed: '⛓️ Железные врата со скрежетом поднимаются! Пройдите на север: {next}',
  engGateRisingFloat: '⛓️ ВРАТА ПОДНИМАЮТСЯ!',
  engGateOpeningShort: 'Подъём врат...',
  engAllGuardsSlainGateFeed: '🔓 Все стражи повержены — железные врата зала открываются!',
  engCryptKeyDroppedFloat: '🗝️ КЛЮЧ ГРОБНИЦЫ!',
  engCryptKeyDroppedFeed: '🗝️ Со скелета выпал золотой Ключ от Главной гробницы!',
  engCryptKeyPickedFloat: '🗝️ +1 Ключ гробницы!',
  engCryptKeyPickedFeed: '🗝️ Ключ получен! Откройте Главную гробницу на севере [E].',
  engCryptKeyItemLabel: 'Ключ от Главной гробницы',
  engOpenMainTombLabel: 'Открыть Главную гробницу',
  engMainTombLockedLabel: 'Главная гробница (нужен Ключ)',
  engNeedCryptKeyFloat: '🔒 Нужен Ключ со скелета!',
  engNeedCryptKeyFeed: '🔒 Главная гробница заперта. Подберите золотой Ключ с павшего скелета!',
  engMainTombRewardFloat: '⚰️ РЕЛИКВИЯ ГРОБНИЦЫ! +{coins}🪙',
  engMainTombRewardFeed: '⚰️ Главная гробница открыта: {item}, посох ур.{wand}, зелья и свиток (+{coins}🪙, +{xp} XP)',
  engTombSpiritBlessingFloat: '👻 ДУХ СТРАЖА БЛАГОСЛОВИЛ ТЕБЯ! +{xp} XP',
  engTombSpiritBlessingFeed: '✨ Дух древнего стража явился в луче света! Дары вылетели на пол, посох ур.{wand}, +{coins}🪙, +{xp} XP!',
  engBossDefeatedGateFreeWorld: '👑 Босс Цитадели повержен! Ворота в Свободный мир открыты (+{reward}🪙)!'
};

const EN: TranslationsDict = {
  gameTitle: 'WIZARD WAR 3D',
  menuDifficultyEasy: 'Easy',
  menuDifficultyNormal: 'Normal',
  menuDifficultyHard: 'Hard',
  menuDifficultyLegendary: 'Legend',
  menuContinue: 'Continue',
  menuNewGame: 'New Game',
  menuSavesProfile: 'Saves & Profile',
  menuCoinsUnit: 'coins',
  menuLangAria: 'Game language',

  loadingAriaError: 'Game loading error',
  loadingAriaProgress: 'Loading game: {progress}%',
  loadingLocalSafe: 'Local saves are intact.',
  loadingRetry: 'Retry',
  loadingStageDefault: 'Preparing arena...',
  loadingStageProfile: 'Loading profile & assets...',
  loadingStage3d: 'Loading 3D engine...',
  loadingStageArena: 'Preparing arena...',
  loadingStageCitadel: 'Building citadel...',
  loadingStageReady: 'Ready',
  loadingErrorEngine: 'Failed to initialize game engine and 2D/WebGL canvas.',
  loadingErrorFallback: 'Failed to start 3D WebGL or fallback 2D mode.',
  toastWebglLost: 'WebGL context lost — switched to 2D mode',

  hudPointerLockHint: 'Click to lock mouse cursor (ESC to release)',
  hudAchievementKicker: 'ACHIEVEMENT · +{reward} 🪙',
  hudGateBannerTitle: 'ENEMY DEFEATED! GATE OPENED [E]',
  hudGateBannerSub: 'Approach the northern portcullis or click here to advance',
  hudAltarPromptTitle: 'READ GRIMOIRE [E]',
  hudAltarPromptSub: 'Open the ancient Seal of Solomon tome and claim 3 elemental scrolls',
  hudLootOpen: 'OPEN: {label} [E]',
  hudLootSearch: 'SEARCH: {label} [E]',
  hudRiposteReady: '⚡ RIPOSTE READY! [LMB / G]',
  hudGrimoireFirstTitle: 'Grimoire added to Shop!',
  hudGrimoireRepeatTitle: 'Altar secrets renewed!',
  hudGrimoireSub: 'Received 3 elemental scrolls: 🔥 Fire · ⚡ Lightning · 💀 Necromancy [7][8][9]',
  hudRegenShort: '💚 REGEN · {sec}s',
  hudDefaultWizard: 'WIZARD',
  hudMana: 'MANA',
  hudShieldBroken: '💥 BROKEN',
  hudShieldHeal: '💚 SHIELD · HEAL',
  hudShield: '🛡 SHIELD',
  hudStaminaExhausted: '⚡ EXHAUSTED',
  hudStamina: '⚡ STAMINA',
  hudLevelShort: 'LV.',
  hudMax: 'MAX',
  hudStanceSwordTitle: 'Switch Stance: Mage Staff / Blade & Shield [T]',
  hudStanceSwordPlaque: '⚔ BLADE · CHAIN {step}/3 [T]',
  hudStanceStaffPlaque: '🪄 STAFF · MAGIC [T]',
  hudCenterBanner: 'THE SUNKEN OSSUARY · BATTLE',
  hudWaveLabel: 'Wave {wave}/2',
  hudWaveShort: 'Wave {cur}/{total}',
  hudWaveBanner: 'WAVE {wave}/{total}: {name}',
  hudScore: 'SCORE',
  hudSettingsTitle: '3D camera, torch, graphics & audio settings',
  hudPauseTitle: 'Pause [ESC]',
  hudToggleShowTitle: 'Show extended HUD & battle feed [H / Tab]',
  hudToggleHideTitle: 'Hide extra HUD (minimal combat view) [H / Tab]',
  hudEnemyDefault: 'DARK MAGE',
  hudEnemyBoss: 'BOSS',
  hudEnemyAmbush: 'AMBUSH IN THE MIST...',
  hudEnemyShieldGuard: '🛡 SHIELD GUARD',
  hudChain: 'CHAIN',
  hudUnitsShort: 'qty',

  stanceBroken: '💥 STAGGERED',
  stanceHealing: '💚 HEALING!',
  stanceResupply: '🏹 RESUPPLYING',
  stanceReload: '🏹 RELOADING',
  stanceWave: '💥 SHOCKWAVE!',
  stanceCharge: '⚡ CHARGING',
  stanceCover: '🏃 TAKING COVER',
  stanceRetreat: '🎭 RETREATING',
  stanceAmbush: '👁 AMBUSH',
  stanceBlock: '🛡 BLOCKING',
  buffCounter: '⚡ COUNTER!',
  buffPoison: '☠ POISON {val}',
  buffVulnerable: '⚡ VULNERABLE {sec}s',
  buffDoubleSalvo: '💜 ×2 SALVO {sec}s',
  buffBossPhase: '⚔ BOSS P{phase}',
  buffCombo: '🔥 COMBO ×{mult}',

  settingsTitle: '🏰 CRYPT & CAMERA SETTINGS',
  settingsArenaMode: 'Arena mode:',
  settingsMode3d: '🧙 3D Citadel',
  settingsMode2d: '🎨 2D Pixels',
  settingsCameraAngle: 'Camera view:',
  settingsCamFirstPerson: '👁️ First Person [V]',
  settingsCamFree: '🎥 360° Free [V]',
  settingsCamCinematic: '🎬 Cinematic',
  settingsCamIsometric: '📐 Isometric',
  settingsCamPortrait: '🔎 Portrait',
  settingsTorchLeft: 'Torch (off-hand):',
  settingsTorchLit: '🔥 Lit [F]',
  settingsTorchOut: '🪵 Extinguished [F]',
  settingsQuality: 'Graphics quality:',
  settingsQualAuto: 'Auto',
  settingsQualLow: 'Low',
  settingsQualMedium: 'Med',
  settingsQualHigh: 'High',
  settingsAbilities: 'Abilities:',
  settingsPerksBtn: 'Skyrim Perks',
  settingsTargetLock: 'Target lock:',
  settingsTargetOn: '🎯 Enabled [L]',
  settingsTargetOff: '🔓 Off',
  settingsSensitivity: 'Look sensitivity:',
  settingsSound: 'Orchestra & Drums:',
  settingsSoundOn: '🔊 On',
  settingsSoundOff: '🔇 Muted',
  settingsSaveLabel: 'Save game:',
  settingsSaveBtn: '💾 Quick Save [F5]',
  settingsCombosBtn: '⚡ Combos & Parry Guide',
  settingsLanguageLabel: 'Language:',

  orbPotionTitle: 'Drink Level {lvl} Potion [{lvl}] ({count})',
  orbTorchTitle: 'Toggle off-hand torch [F]',
  orbTorchOn: '🔥 Torch',
  orbTorchOff: '🪵 Unlit',
  orbStanceTitle: 'Switch Stance: Staff / Sword & Shield [T]',
  orbStanceSword: '⚔ Blade',
  orbStanceStaff: '🪄 Staff',
  orbScrollTitle: '{name} [{key}] — {effect} ({count})',
  orbPrimarySwordTitle: 'Sword 3-Hit Combo / Riposte [LMB]',
  orbPrimarySpellTitle: '{name} [LMB]',
  orbPrimaryAttackDefault: 'Primary Attack',
  orbPrimaryRiposteLabel: 'Riposte!',
  orbPrimarySwordLabel: 'Blade {step}/3',
  orbPrimaryLeftClick: 'Left click',
  orbJumpTitle: 'Tactical Dash / Jump [Space]',
  orbBlockTitle: 'Arcane Shield / Parry [RMB / E]',
  orbBlockRightClick: 'Right click',
  orbMeleeSwordTitle: 'Power Lunge / Riposte / Shield Bash while blocking [G / MMB]',
  orbMeleeStaffTitle: 'Melee Strike / Shield Bash while blocking [G / MMB]',
  orbMeleeCounterLabel: 'Counter [G]',
  orbMeleeLungeLabel: 'Lunge [G]',
  orbMeleeDefaultLabel: 'G / MMB',
  orbUltTitle: 'Archmage Fury / Ultimate [Q / R] ({pct}%)',
  targetLockOnFloat: '🎯 TARGET LOCKED [TAB]!',
  targetLockOffFloat: '🔓 FREE AIM [TAB]',
  quickSaveToast: '💾 Saved: {name}',

  bagTitle: '🎒 SATCHEL',
  bagSubtitle: 'Alchemy & magic inventory · Select an item to use',
  bagUseBtn: '✨ USE ITEM',
  bagEmptyBtn: 'OUT OF STOCK',
  bagSelectPrompt: 'Select an item in your satchel to inspect and use',
  bagCloseBtn: '← CLOSE',
  bagWandEquippedFeed: '🪄 Equipped Lv.{lvl} wand',
  bagGooseFeed: '🦆 Roast Goose Liver: +50 HP',
  bagSulfurBattleHint: '🟡 Sulfur is best used in battle (+25% Fire DMG for 15s)!',
  bagSulfurFloat: '🔥 +25% FIRE (15s)',
  bagSulfurFeed: '🟡 Sulfur activated: +25% Fire damage for 15s!',
  bagRubyFeed: '💎 Fire School damage +5%',
  bagTopazFeed: '💛 Lightning damage +5%',
  bagGemFeed: '💎 Max Mana +10',
  bagKeyFeed: '🔑 Golden Key opened a chest: +45 🪙 and a rare herb!',
  bagScrollBattleHint: '📜 Use elemental scrolls during combat via [7][8][9] or the satchel!',

  questsTitle: '🎯 DAILY QUESTS',
  questsClaimBtn: 'Claim Reward',
  questsBackBtn: '← BACK',
  winTitle: '🏆 VICTORY!',
  lossTitle: '💀 DEFEAT',
  winCampaignUnlocked: 'NEW CAMPAIGN ARENA UNLOCKED 🗺️',
  winNextHallBtn: 'ENTER THE NEXT CITADEL HALL',
  winRematchBtn: 'REMATCH',
  winAdDoubleBtn: 'WATCH AD FOR ×2 COINS (+{reward} 🪙)',
  winReturnMenuBtn: '🏛️ RETURN TO CASTLE MENU',
  adTitle: '📺 Playing Reward Video...',
  adDesc: 'Doubling your victory coin reward ×2',
  adFinishedFeed: '📺 Ad finished! +{coins} 🪙 (×2)',
  dailyTitle: '🎁 DAILY GIFT',
  dailyStreakDesc: 'Day {streak} streak · Return every day!',
  dailyClaimBtn: '✨ CLAIM',

  pauseTitle: '⏸ PAUSED',
  pauseCoins: 'Coins',
  pauseLevel: 'Level',
  pauseWins: 'Wins',
  pauseStreak: 'Streak',
  pauseCombosHeader: '🔮 ELEMENTAL COMBOS & COMBAT',
  pauseComboIceFire: '❄️ Ice + 🔥 Fire',
  pauseComboMelt: '💥 MELT (+85% DMG)',
  pauseComboIceLight: '❄️ Ice + ⚡ Lightning',
  pauseComboSuperconduct: '⚡ SUPERCONDUCT (+25% DMG)',
  pauseComboPoisonFire: '☠️ Poison + 🔥 Fire',
  pauseComboDetonate: '☣️ TOXIC DETONATION',
  pauseComboAnyWind: 'Any + 🌪️ Wind',
  pauseComboSwirl: '🌀 SWIRL EXTENSION',
  pauseComboArcaneStatus: '✨ Arcane + Status',
  pauseComboResonance: '🌟 RESONANCE (+12 MP)',
  pauseTipParry: '[E] Shield:',
  pauseTipParryDesc: 'Parry on impact → deflects projectile +25 MP!',
  pauseTipUlt: '[R] Ultimate:',
  pauseTipUltDesc: 'At 100% fury, unleashes an elemental cataclysm!',
  pauseResumeBtn: '▶ RESUME',
  pauseShopBtn: '📖 Grimoire & Shop',
  pauseBagBtn: '🎒 Satchel',
  pauseLocationsBtn: '🗺 20 Arenas Map',
  pausePerksBtn: '🌌 Perks',
  pauseQuestsBtn: '🎯 Quests',
  pauseMonthlyBtn: '📅 Monthly Rewards',
  pauseSavesBtn: '💾 Saves',
  pauseCombosBtn: '⚡ Combos & Parry',
  pauseDailyGiftBtn: '🎁 Claim Daily Gift (+{reward})',
  pauseMode3d: '🧙 Mode: 3D',
  pauseMode2d: '🎨 Mode: 2D',
  pauseMainMenuBtn: '🏠 Main Menu',

  savesTitle: 'Saves & Profile',
  savesUpdated: 'updated {time}',
  savesNotSaved: 'not saved',
  savesProfileLabel: 'Local Wizard Profile (no external sign-in):',
  savesNickPlaceholder: 'Wizard Name',
  savesSaveNowBtn: 'Save Now',
  savesCorruptBackupNotice: 'A backup of a previously corrupted save was preserved in local storage.',
  savesSlotsHeader: 'Saved Slots ({count})',
  savesSlotsEmpty: 'No manual save slots yet. Autosave runs continuously; use "Save Now" to create manual restore points.',
  savesLoadSlotBtn: 'Load',
  savesDeleteSlotAria: 'Delete slot {name}',
  savesExportImportTitle: 'JSON Export & Import (save-v2)',
  savesCopiedBtn: 'JSON Copied',
  savesCopyJsonBtn: 'Copy JSON',
  savesDownloadJsonBtn: 'Download .json',
  savesChooseFileBtn: 'Choose File',
  savesImportPlaceholder: 'Paste save-v2 JSON or legacy profile code...',
  savesImportBtn: 'Import',
  savesDangerTitle: 'Danger Zone: Full Career Reset',
  savesDangerDesc: 'Deletes all coins, level, spells, wands, skins, achievements, and save slots.',
  savesResetBtn: 'Reset Career',
  savesResetConfirmBtn: 'Confirm Deletion',
  savesCancelBtn: 'Cancel',
  savesBackBtn: '← Back',
  savesNoticeSavedSlot: 'Saved to slot: {name} ({kb} KB)',
  savesNoticeSlotLoaded: 'Loaded local profile: {name}',
  savesNoticeSlotCorrupt: 'Save slot is corrupted and cannot be loaded',
  savesNoticeJsonFallback: 'Export JSON placed into the input field below for copying',
  savesNoticeDownloaded: 'save-v2 JSON file downloaded',
  savesNoticeImported: 'save-v2 verified and imported successfully',
  savesNoticeImportErr: 'Failed to import save',
  savesNoticeCareerReset: 'Career reset complete — started a fresh profile',
  savesImportEmptyErr: 'Import input is empty',
  savesImportInvalidErr: 'Save file failed schema validation or contains invalid values',
  savesImportWriteErr: 'Failed to atomically write imported save',
  savesImportFormatErr: 'Invalid JSON or save code format',
  savesCheckpointWave: '{arena} · Wave {wave}/{total}',
  savesCheckpointBoss: '{arena} · Boss Duel',
  savesCheckpointLevel: '{arena} · Lv. {level}',

  shopTitle: '📖 ARCHMAGE GRIMOIRE & SHOP',
  shopSubtitle: 'Progression inspired by Gothic 3, Two Worlds & Fable',
  shopTabBooks: '📕 Elements',
  shopTabMastery: '⚡ Mastery',
  shopTabTomes: '📜 Ancient Tomes',
  shopTabScrolls: '🪄 Altar Scrolls',
  shopTabWands: '🪄 Wands',
  shopTabPets: '🐾 Familiars',
  shopTabArmor: '🧥 Armor',
  shopTabPotions: '🧪 Potions',
  shopTabSkins: '✨ Robes & Skins',
  shopTabForge: '⚗ Forge',
  shopSpellStats: 'DMG ×{dmg} · SPD ×{spd} · Mana {mana}',
  shopActiveBadge: '✓ ACTIVE',
  shopActivateBtn: 'Activate',
  shopBuyBtn: 'Buy {price} 🪙',
  shopMasteryPrefix: 'Mastery: {name}',
  shopMasteryLvl: 'LV. {lvl} / 5',
  shopMasteryD1: 'Base projectile and starter damage.',
  shopMasteryD2: 'Larger projectile size, +25% damage.',
  shopMasteryD3: 'Powerful elemental trail, +50% damage.',
  shopMasteryD4: 'Elemental fury, huge blast radius, +75% damage.',
  shopMasteryD5: '👑 GRAND MASTERY: colossal cataclysm, +100% damage!',
  shopMaxBadge: '★ MAXED',
  shopUpgradeToLvl: 'Upgrade Lv.{lvl} ({cost} 🪙)',
  shopAltarRelicBadge: 'ALTAR RELIC',
  shopEffectPrefix: 'Effect: {text}',
  shopAltarClaimedBadge: '✓ CLAIMED FROM ALTAR',
  shopStudiedBadge: '✓ STUDIED',
  shopReadAtAltar: '🔍 Read on the central arena lectern',
  shopLearnBtn: 'Study {cost} 🪙',
  shopAltarBannerTitle: 'Grimoire of the Elemental Altar',
  shopAltarBannerClaimed: 'The tome has been moved to your Shop! Buy additional elemental scrolls or reread it at the altar.',
  shopAltarBannerUnclaimed: 'Approach the gothic lectern at the arena center and press [E] to read and claim the grimoire with 3 elemental scrolls.',
  shopInShopBadge: '✓ IN SHOP',
  shopOnAltarBadge: '⏳ AT ALTAR',
  shopInBagCount: 'In bag: {count}',
  shopCombatUsePrefix: 'Combat effect: {text}',
  shopBuyMoreBtn: 'Buy {cost} 🪙',
  shopLockedByGrimoire: '🔒 Unlocked by Grimoire',
  shopWandLvl: '{name} (Lv.{lvl})',
  shopWandStats: 'Base DMG {dmg} · Projectiles {count}',
  shopEquippedHandBadge: '✓ EQUIPPED',
  shopEquipBtn: 'Equip',
  shopPetStats: 'DMG {dmg} · HP {hp}',
  shopPetFly: '· Flying',
  shopSummonBtn: 'Summon {cost} 🪙',
  shopUpgradeBtn: 'Upgrade {cost} 🪙',
  shopArmorStat: '{desc}: +{val}',
  shopPotionNames1: 'Minor Potion (+25 HP)',
  shopPotionNames2: 'Greater Potion (+50 HP)',
  shopPotionNames3: 'Supreme Potion (+100 HP)',
  shopSkinHorns: 'Demonic Horns · ',
  shopSkinCrown: 'Golden Crown · ',
  shopSkinGlow: 'Aura Glow: {glow}',
  shopEquippedSkinBadge: '✓ EQUIPPED',
  shopForgeTitle: '⚗ Wand Fusion Forge',
  shopForgeDesc: 'Combine 3 identical wands to forge a wand of the next tier!',
  shopForgeRow: '{name} (Lv.{lvl}) — owned: {count}',
  shopForgeMergeBtn: '⚗ Merge 3 → Lv.{next}',

  locTitle: '🗺 MAP OF 20 ARENAS & REALMS',
  locSubtitle: 'Worlds of Gothic 3, Two Worlds & Fable · Pick your battleground',
  locWinsCount: 'Wins: {wins}',
  locTimeLabel: 'Time of day:',
  locSeasonLabel: 'Season:',
  locArenaNum: 'ARENA #{num}',
  locSelectedBadge: '✓ SELECTED',
  locUnlockedBadge: 'UNLOCKED',
  locLockedBadge: '🔒 LOCKED',

  monthlyTitle: '📅 MONTHLY REWARDS CALENDAR',
  monthlyDayLabel: '{month} · Day {day}',
  monthlyDesc: 'Log in each day of the month to claim gold and real satchel items! Each reward can only be claimed on its matching calendar day.',
  monthlyCardDay: 'DAY {day}',
  monthlyClaimed: '✓ CLAIMED',
  monthlyClaimBtn: 'CLAIM',
  monthlyMissed: 'MISSED',
  monthlySoon: '🔒 SOON',

  perksTitle: 'Skyrim Magic Schools',
  perksSubtitle: 'Constellations of arcane power and secret arts',
  perksPointsLabel: 'PERK POINTS:',
  perksSchoolLvl: 'LV. {lvl} / 100',
  perksSchoolProgress: 'SCHOOL MASTERY',
  perksSchoolCap: '{lvl} / 100 LVL',
  perksAbilityHeader: '{school} PERK',
  perksReqLevel: 'REQUIRES LEVEL {lvl}',
  perksLearned: 'UNLOCKED ✓',
  perksRequires: 'Requires: ',
  perksSelectHint: 'Select a star in the constellation to inspect the perk',
  perksActiveBtn: '★ PERK ACTIVE',
  perksNeedLevelBtn: 'Requires Level {lvl}',
  perksNoPointsBtn: 'No Perk Points',
  perksUnlockBtn: '★ Unlock Perk (1 Point)',

  combosTitle: 'Elemental Combos & Parrying',
  combosSubtitle: 'Archmage secrets and tactics for mastering 3D duels',
  combosParryHeading: 'Perfect Parry [E] / [Shift]',
  combosParryLead: 'Raise your arcane shield ',
  combosParryLeadKey: '[E]',
  combosParryLeadTail: ' just a split second before an incoming strike or spell lands.',
  combosReflectTitle: '⚡ Deflect:',
  combosReflectDesc: 'Reflects enemy projectiles back at ×1.5 speed and ×1.5 damage!',
  combosRestoreTitle: '✨ Restore:',
  combosRestoreDesc: 'Grants +25 Mana instantly and +20% Ultimate charge!',
  combosBlockTitle: '🛡️ Standard Block:',
  combosBlockDesc: 'Absorbs incoming hit, grants +4% Ultimate, and triggers tome wards.',
  combosReactionsHeading: 'Elemental Reactions (Chain Elements!)',
  combosMeltTitle: '🔥 + ❄️ MELT',
  combosMeltBadge: '+85% Damage',
  combosMeltDesc: 'Hitting a chilled enemy with Fire triggers a thermal blast dealing massive bonus damage!',
  combosSuperTitle: '⚡ + ❄️ SUPERCONDUCT',
  combosSuperBadge: '+25% Vulnerability',
  combosSuperDesc: 'Lightning on a frozen foe applies Vulnerable for 4 seconds: all follow-up hits deal +25% damage!',
  combosToxicTitle: '🔥 + ☠️ TOXIC DETONATION',
  combosToxicBadge: 'Poison Burst',
  combosToxicDesc: 'Fire striking a poisoned foe detonates accumulated toxins into burst health damage!',
  combosSwirlTitle: '🌪️ + ANY ELEMENT: SWIRL',
  combosSwirlBadge: 'Extend',
  combosSwirlDesc: 'Wind spells fan fire, frost, poison, or shock, extending and amplifying active debuffs!',
  combosUltHeading: 'Archmage Fury / Ultimate [R]',
  combosUltBadge: '100% Charge',
  combosUltDescPrefix: 'Charges on hits, criticals, and parries. Press ',
  combosUltDescSuffix: ' to unleash a cataclysm:',
  combosUltFire: 'Meteor Storm',
  combosUltIce: 'Glacial Rift',
  combosUltLight: 'Wrath of Zeus',
  combosUltWind: 'Infinite Tempest',
  combosUltPoison: 'Plague Geysers',
  combosUltArcane: 'Astral Starfall',
  combosCloseBtn: 'GOT IT, TO BATTLE! ⚔️',

  grimoireAriaLabel: 'Grimoire of the Elemental Altar',
  grimoireSealAria: 'Golden Seal of Solomon',
  grimoireKicker: 'Grimoire of the Elemental Altar · Mage Codex',
  grimoireTocTitle: 'Contents',
  grimoireTocAria: 'Grimoire Table of Contents',
  grimoirePrevBtn: '← Previous',
  grimoirePageCounter: 'Folio {roman} / IV',
  grimoireNextBtn: 'Next →',
  grimoireFooterSeal: 'Seal of Solomon · ΣΙΓΙΛΛΟΝ ΑΛΤΑΡΙΑ',
  grimoireCloseBtn: 'Put Book Down (Esc)',
  grimoireClaimBtn: 'Claim Grimoire & 3 Scrolls (Space)',

  mobilePotionTitle: 'Drink Healing Potion',
  mobileTorchTitle: 'Off-hand Torch [F]',
  mobileTorchLight: 'Light',
  mobileTorchDark: 'Dark',
  mobileCamTitle: 'Toggle Camera View [V]',
  mobileCam1st: '1st',
  mobileCam3rd: '3rd',
  mobileStanceTitle: 'Switch Stance: Staff / Sword & Shield [T]',
  mobileStanceSword: 'Blade',
  mobileStanceStaff: 'Staff',
  mobileCycleSpellTitle: 'Switch Spell',
  mobileUltTitle: 'Ultimate ({pct}%)',
  mobileJumpTitle: 'Jump / Dash',
  mobileOpenChest: '🧰 Open Chest',
  mobileBashTitle: 'Close-range Shield Bash',
  mobilePowerSwordTitle: 'Power Sword Lunge',
  mobileMeleeStaffTitle: 'Close Melee Strike',
  mobileBashLabel: 'BASH',
  mobileCounterLabel: 'RIPOSTE',
  mobileLungeLabel: 'LUNGE',
  mobileStrikeLabel: 'STRIKE',
  mobileShieldTitle: 'Arcane Shield / Parry',
  mobileCastSwordTitle: 'Sword Combo Slash',
  mobileCastSpellTitle: 'Cast: {name}',
  mobileSwordLabel: 'BLADE',
  mobileCastLabel: 'CAST',

  engStanceSwordFeed: '⚔ STANCE: BLADE',
  engStanceStaffFeed: '🪄 STANCE: STAFF',
  engGuardsApproaching: 'Guards approaching...',
  engSilentArenaFeed: '🌫 Silence echoes through the keep... ancient tombs and stone rubble stir!',
  engBossBanner: '⚔ BOSS: {name}',
  engContinueBossFeed: '▶ Battle resumed: final arena duel!',
  engContinueWaveFeed: '▶ Battle resumed: wave {wave}/{total}',
  engNoMana: 'Out of Mana!',
  engCounterFloat: '⚡ COUNTER! ×2',
  engCounterFeed: '⚡ COUNTERSTRIKE! ×2 DMG',
  engRageStatus: 'Fury {pct}% / 100%',
  engUltFire: '🔥 ARMAGEDDON!',
  engUltIce: '❄️ GLACIAL RIFT!',
  engUltLightning: '⚡ WRATH OF ZEUS!',
  engUltWind: '🌪️ DEADLY TEMPEST!',
  engUltPoison: '☠️ PLAGUE ABYSS!',
  engUltArcane: '✨ ASTRAL COLLAPSE!',
  engUltFeed: '🌟 ULTIMATE: {name}',
  engCheatDeathFloat: '✨ CHEAT DEATH! +60% HP',
  engCheatDeathFeed: '✨ Avoid Death triggered: restored 60% HP!',
  engNoStamina: '⚡ OUT OF STAMINA!',
  engLowStamina: '⚡ LOW STAMINA!',
  engSlamWall: '💥 WALL SLAM! -{dmg}',
  engSlamPillar: '💥 PILLAR SLAM! -{dmg}',
  engLowStrength: '⚡ TOO EXHAUSTED!',
  engRiposteFloat: '⚡ RIPOSTE!',
  engShieldBashFloat: '🛡 SHIELD BASH!',
  engMeleePowerLabel: '💥 LUNGE',
  engMeleeCombo3Label: '⚔ HIT III',
  engMeleeInterruptLabel: '⚔ INTERRUPTED!',
  engSlamWallShort: '💥 WALL SLAM!',
  engSlamPillarShort: '💥 PILLAR SLAM!',
  engNoPotion: 'No potions left!',
  engRespiteFloat: '💨 RESPITE! DASH READY',
  engRedFlaskFeed: '❤️ Crimson Flask: +{heal} HP and smooth regeneration!',
  engGrimoireClaimedFloat: '📖 GRIMOIRE CLAIMED! +3 SCROLLS',
  engAltarBlessingFloat: '📖 ALTAR BLESSING +25 MP',
  engGrimoireFirstFeed: '📖 Elemental Altar Grimoire moved to Shop! Gained 3 scrolls: Fire, Lightning, Necromancy!',
  engGrimoireAgainFeed: '📖 You studied the altar pages and received 3 elemental scrolls!',
  engAltarBlessingFeed: '📖 Altar blessed you (+25 MP). Scrolls refresh after your next victory.',
  engNecroSpiritName: 'Spirit of Necromancy',
  engNoScroll: 'No scrolls left!',
  engScrollFireFloat: '🔥 SCROLL OF FIRE!',
  engScrollFireFeed: '🔥 Cast {name}: fiery vortex!',
  engScrollLightFloat: '⚡ SCROLL OF LIGHTNING! +35 MP',
  engScrollLightFeed: '⚡ Cast {name}: chain storm and +35 mana!',
  engScrollNecroFloat: '💀 NECROMANCY! +{heal} HP',
  engScrollNecroFeed: '💀 Cast {name}: +{heal} HP and summoned a spirit!',
  engElementFeed: '✨ Element: {name}',
  engShieldBastionFloat: '💚 SHIELD BASTION: HEAL!',
  engShieldBastionFeed: '💚 Shield held for 15s — health regeneration active!',
  engDoubleSalvoFloat: '⚡ DOUBLE SALVO!',
  engDoubleSalvoFeed: '⚡ Double salvo activated!',
  engSeekCoverFloat: '🏃 TAKING COVER!',
  engRetreatPillarFeed: '🏃 {name} falls back behind a pillar!',
  engMageDefaultShort: 'Mage',
  engRetreatFloat: '🎭 RETREAT!',
  engBackstepFloat: '💨 BACKSTEP!',
  engDodgeFloat: '💨 EVADE',
  engRecoveredFloat: '✨ RECOVERED!',
  engEnemyHealingFloat: '💚 HEALING! INTERRUPT!',
  engEnemyHealingFeed: '💚 {name} is healing behind cover — flank the pillar!',
  engParryFloat: '✨ PARRIED! RIPOSTE READY',
  engParryFeed: '✨ PERFECT PARRY — riposte window open!',
  engBlockFloat: '🛡 BLOCK!',
  engWardMpFloat: '+{mp} MP WARD',
  engReflectFloat: 'REFLECT {dmg}!',
  engDisintegrateFloat: '⚡ DISINTEGRATE!',
  engSparkExecuteFloat: '⚡ SPARK EXECUTE!',
  engResonanceFloat: '👁 RESONANCE +{dmg}',
  engStunFloat: '💫 STUNNED!',
  engMeltFloat: '💥 MELT! +{dmg}',
  engMeltFeed: '💥 MELT! +{dmg}',
  engSuperconductFloat: '⚡ SUPERCONDUCT!',
  engSuperconductFeed: '⚡ SUPERCONDUCT! (+25% Vulnerability)',
  engToxicDetFloat: '☣️ DETONATION! +{dmg}',
  engToxicDetFeed: '☣️ TOXIC DETONATION! +{dmg}',
  engSwirlFloat: '🌀 SWIRL!',
  engSwirlFeed: '🌀 ELEMENTAL SWIRL!',
  engPoisonFloat: '☠ POISON!',
  engComboFloat: '×{combo} COMBO!',
  engAtronachFloat: '🌀 ATRONACH +{mp} MP',
  engSrcReflectedOrb: 'Reflected Orb',
  engSrcCrossbowBolt: 'Crossbow Bolt',
  engSrcFireball: 'Fireball',
  engSrcMagicBolt: 'Arcane Bolt',
  engSrcSkelAxes: 'Skeleton Axes',
  engSrcSkelSword: 'Skeleton Sword',
  engSrcBarrelBlast: 'Barrel Blast',
  engYourShieldBrokenExhausted: '⚡ SHIELD BROKEN (EXHAUSTED)!',
  engYourShieldBroken: '💥 YOUR SHIELD SHATTERED!',
  engYourShieldBrokenExhaustedFeed: '⚡ Stamina depleted — guard broken!',
  engYourShieldBrokenFeed: '💥 Your shield broke! Lower block to recover.',
  engEnemyReflectFloat: '🪞 DEFLECT!',
  engHealBrokenFloat: '💔 HEAL INTERRUPTED!',
  engHealBrokenFeed: '💔 Enemy healing interrupted!',
  engEnemyShieldBrokenFloat: '💥 GUARD BROKEN!',
  engEnemyShieldBrokenFeed: '💥 Enemy mage guard shattered!',
  engCounterVolleyFloat: '⚡ COUNTER VOLLEY!',
  engBossPhase2Float: '⚔ PHASE 2!',
  engBossPhase2Feed: '⚔ BOSS: PHASE 2! (Barrier restored)',
  engBossRageFloat: '⚔ ENRAGED!',
  engBossRageFeed: '⚔ THE BOSS ENTERED A RAGE!',
  engBossSkeletonsFloat: '⚔ SKELETONS!',
  engBossSkeletonsFeed: '⚠ Boss raised skeletal warriors!',
  engBossEntersFeed: '⚔ BOSS ENTERS THE ARENA: {name}',
  engEnemyEntersFeed: '🧙 CHALLENGER ENTERS: {name}',
  engWaveSpawnFeed: '💀 Wave {wave}/{total}: {name}',
  engCounterShotChargeFloat: '⚡ CHARGING COUNTER!',
  engCounterAttackFloat: '⚔ RIPOSTE!',
  engDashFloat: '💨 DASH!',
  engEnemyShieldBrokenSkelFeed: '💥 Guard shattered: {name}!',
  engStaggeredFloat: '💫 STAGGERED!',
  engTrophyChestLabel: 'Trophy Chest',
  engFallenCorpseLabel: 'Fallen {name}',
  engLootGold: '🦴 +{coins} gold',
  engLootPotionBonus: ' + 🧪 Potion',
  engLootScrollBonus: ' + 📜 Scroll',
  engCorpseLootFeed: '🦴 Looted: {msg}',
  engChestLootFeed: '🧰 Opened Trophy Chest: +{gold} gold, potion & scroll!',
  engKillGoldFloat: '💀 +{coins} gold',
  engNextGuardApproaching: 'Next foe approaching...',
  engGuardSlainFeed: '🛡 Guard defeated! Footsteps echo in the distance...',
  engBossAwakening: 'Boss awakening...',
  engDarkMageEnters: 'Dark mage approaching...',
  engAllGuardsSlainFeed: '✨ All guards defeated! The arch-foe approaches...',
  engBarrelExplodeFloat: '💥 BARREL BLAST!',
  engBarrelExplodeFeed: '💥 Alchemical barrel detonated!',
  engPortalOpenFeed: '🌀 A portal ignites: {name}...',
  engResupplyFloat: '🏹 RESUPPLYING!',
  engCrossbowResupplyFeed: '🏹 Skeleton marksman runs to the rack for bolts!',
  engSkelDodgeFloat: '💨 EVADE!',
  engFlankFloat: '💨 FLANK!',
  engPlus4BoltsFloat: '🏹 +4 BOLTS!',
  engLevelUpFloat: '⭐ LEVEL {lvl}!',
  engLevelUpFeed: '⭐ Level {lvl} reached! +{hp} HP',
  engWandStarFloat: '⭐ {stars}/3 STARS! +{pct}% DMG',
  engWandStarFeed: '⭐ Wand Lv.{lvl}: {stars}/3 stars!',
  engSkillUpFloat: '✨ {school} {lvl}! (+1 PT)',
  engSkillUpFeed: '✨ SKILL [{school}] INCREASED TO {lvl}! (+1 PERK POINT)',
  engWandBagFloat: '+ 🪵 Wand Lv.{lvl}',
  engWandBagFeed: '🪄 Wand Lv.{lvl} added to satchel!',
  engCardUnlockedFeed: '🃏 Unlocked school: {name}!',
  engBagItemAddedFeed: '{icon} +{name} added to satchel',
  engPickedPotionHealFeed: '🧪 Looted "{name}" healed +{heal} HP!',
  engDrawFeed: '⚖ Draw',
  engStreakBanner: '🔥 STREAK {streak}! +{bonus} 🪙',
  engEvoBanner: '🧙 EVOLUTION! {name} ({evo}/5)',
  engVictoryFeed: '🏆 Victory! +{reward} 🪙',
  engNewLocUnlockedFeed: '🗺 New location unlocked: {name}!',
  engDefeatFeed: '💀 Defeat',
  eng2dVictory: '🏆 VICTORY!',
  eng2dDefeat: '💀 DEFEAT',
  eng2dDraw: '⚖ DRAW',

  sceneDashFloat: '💨 DASH!',
  sceneRegenPickup: '+{amt} ❤️ + REGEN',
  sceneManaPickup: '+{amt} 💧 MANA',
  sceneShieldPickup: '+{amt} 🛡 SHIELD',
  sceneExplosionFloat: '💥 BLAST!',
  sceneGrimoireFloat: '📖 GRIMOIRE CLAIMED!',

  mobileTouchpadLabel: 'LOOK',
  mobileTouchpadHint: 'Swipe',
  settingsTouchHeader: 'Mobile HUD & Touchpad:',
  settingsTouchMode: 'Touch controls:',
  settingsTouchAuto: 'Auto',
  settingsTouchOn: 'On',
  settingsTouchOff: 'Off',
  settingsTouchScale: 'Button scale:',
  settingsTouchOpacity: 'HUD opacity:',
  settingsTouchCamSens: 'Touchpad sens.:',

  menuDailyBtn: '🎁 Daily Gift (+{reward} 🪙)',
  menuFreeCoinsAdBtn: '📺 +{reward} 🪙 Free Coins ({used}/{limit})',
  menuFreeCoinsLimitBtn: '✓ Daily Ad Chest Claimed ({limit}/{limit})',
  menuTreasuryBtn: '💎 Treasury & Packs',
  menuMonthlyBtn: '📅 Calendar',
  dailyDayShort: 'Day {day}',
  dailyClaimDoubleBtn: '📺 CLAIM ×2 (+{reward} 🪙)',
  dailySkipBtn: 'Later',
  winAdDoubleDoneBtn: '✓ REWARD DOUBLED ×2 (+{reward} 🪙)',
  adDescDaily: 'Doubling daily bonus ×2',
  adDescMenu: 'Claiming bonus coin chest',
  adCancelBtn: 'Cancel',
  shopTabTreasury: '💎 Coins & Packs',
  treasuryAdBannerTitle: 'Free Coins for Watching Ad',
  treasuryAdBannerDesc: 'Instantly add +{coins} 🪙 to your purse (left today: {left}/{limit})',
  treasuryAdWatchBtn: '📺 +{coins} 🪙',
  packStarterName: 'Archmage Starter Bundle',
  packStarterDesc: '350 + 150 bonus coins, 5 healing potions & 3 elemental scrolls',
  packPouchName: 'Apprentice Coin Pouch',
  packPouchDesc: 'Quick gold boost for spells and potions',
  packChestName: 'Mage Guild Chest',
  packChestDesc: '850 + 150 bonus coins for wands and rare armor',
  packVaultName: 'Royal Astral Vault',
  packVaultDesc: '2400 + 600 bonus coins — maximum treasury reserve',
  packOneTimeBadge: 'ONCE · ×3 VALUE',
  packBonusBadge: '+{bonus} BONUS',
  packOwnedBadge: '✓ CLAIMED',
  packBuyPriceBtn: 'Buy · {price}',
  checkoutTitle: 'Confirm Purchase',
  checkoutModeNote: 'Test checkout mode (connects to PlayGameFree portal billing when live)',
  checkoutConfirmBtn: '✓ Confirm ({price})',
  checkoutCancelBtn: 'Cancel',
  purchaseSuccessToast: '💎 Received: {name} (+{coins} 🪙)',

  hudLootTalk: '[E] Talk to: {label}',
  hudLootPickup: '[E] Pick up: {label}',
  hudEnlightenmentBanner: '✨ ENLIGHTENMENT · LEVEL {level}',
  hudEnlightenmentSub: 'Full Vitality & Mana restored · +2 LP Skill Points',
  minimapNorth: 'N',
  minimapQuestsHeader: 'Quests ({done}/{total})',
  minimapAllQuestsDone: 'All Sanctuary Trials Completed!',
  mobileNpcTalk: '💬 {label}',
  mobilePickupLoot: '✨ {label}',
  bagTabHero: '🌟 Hero / LP',
  bagTabGear: '⚔️ Gear ★',
  bagTabStory: '📜 Story',
  heroLpAvailable: 'Available Learning Points (LP): {lp}',
  heroStatLevel: 'Lv. {lvl}',
  heroEquipBtn: 'Equip',
  heroEquippedBadge: '✓ Equipped',
  heroFuseBtn: '⚒ Fuse ★',
  heroFuseNeed2: 'Need 2×',
  heroNoGearYet: 'Defeat skeletons and talk to Elemental Mages to collect swords, shields, and cards!',
  storyQuestDoneBadge: '✓ Completed',
  storyQuestReward: 'Reward: +{coins} 🪙 · +{xp} XP',
  hudTombOpen: '[E] Open Grand Main Tomb',
  hudTombLocked: '[🔒] Guardian Key Required',
  hudGateOpenHint: '🚪 Iron Gate Raised! Walk North → {next}',
  hudKeysCount: '🗝️ Keys: {count}',
  hudSecretSwitchOpen: '[E] Press Hidden Brick: {label}',
  hudWelkyndUse: '[E] Absorb Welkynd Stone (Mana)',
  hudVarlaUse: '[E] Absorb Varla Stone (HP + Mana + Surge)',
  dailyCalendarTitle: '30-Day Daily Rewards',
  dailyCalendarSubtitle: 'Soft streak: missed days never reset your progress. Milestone rewards on Days 7, 14, 21 & 30.',
  dailyCalendarCycleLabel: 'Cycle {cycle}',
  dailyCalendarProgressLabel: '{day}/30 claimed',
  dailyCalendarDayLabel: 'Day {day}',
  dailyCalendarReadyLabel: 'Ready',
  dailyCalendarClaimedLabel: 'Claimed',
  dailyCalendarClaimBtn: 'Claim',
  dailyCalendarClaim2xBtn: 'Claim ×2 · Watch Ad',
  dailyCalendarTomorrow: 'Today’s reward claimed — come back tomorrow',
  dailyCalendarToast: 'Daily reward: +{coins} 🪙',
  dailyMilestoneWind: 'Wind Spell (or +350 🪙)',
  dailyMilestonePerk: '+1 Perk & +1 LP',
  dailyMilestoneArcane: 'Arcane Spell (or +600 🪙)',
  dailyMilestoneReliquary: 'Archmage Reliquary',
  engSecretWallFeed: '🧱 Hidden masonry clicks — a secret stone wall slides open!',
  engSecretWallFloat: '🧱 SECRET PASSAGE OPENED!',
  engWelkyndFeed: '💠 Welkynd Stone restored your Mana and empowered your spells!',
  engVarlaFeed: '✨ Varla Stone fully restored Health & Mana with Arcane Surge!',
  engPendulumHitFeed: '🪓 Struck by swinging pendulum blade (-{dmg} HP)!',
  menuStartCastle: '⚔️ Enter Citadel (Hall I)',
  menuEnterFreeWorld: '🌲 Free World of Myrtana',
  npcVoiceReplay: '🔊 Speak',
  npcVoiceMute: '🔇 Muted',
  npcVoiceOn: '🔊 Voice',
  minimapHallTag: 'Hall {stage}/4',
  minimapFreeWorldTag: 'Free World',
  engSarcophagusOpenFeed: '⚰️ Guardian rises from sarcophagus: {name}!',
  engRubbleCrawlFeed: '🪨 Guardian crawls from collapsed rubble: {name}!',
  engGateRisingFeed: '⛓️ Iron portcullis rises! Walk North to {next}',
  engGateRisingFloat: '⛓️ GATE RISING!',
  engGateOpeningShort: 'Raising Gate...',
  engAllGuardsSlainGateFeed: '🔓 All guardians slain — the iron gate is rising!',
  engCryptKeyDroppedFloat: '🗝️ CRYPT KEY!',
  engCryptKeyDroppedFeed: '🗝️ A skeleton dropped the golden Grand Tomb Key!',
  engCryptKeyPickedFloat: '🗝️ +1 Crypt Key!',
  engCryptKeyPickedFeed: '🗝️ Crypt Key found! Open the northern Grand Tomb [E].',
  engCryptKeyItemLabel: 'Grand Tomb Key',
  engOpenMainTombLabel: 'Open Grand Main Tomb',
  engMainTombLockedLabel: 'Grand Main Tomb (Need Key)',
  engNeedCryptKeyFloat: '🔒 Requires Guardian Key!',
  engNeedCryptKeyFeed: '🔒 The Grand Tomb is sealed. Loot the golden Key from a fallen skeleton!',
  engMainTombRewardFloat: '⚰️ TOMB RELIC! +{coins}🪙',
  engMainTombRewardFeed: '⚰️ Grand Tomb opened: {item}, Wand Lv.{wand}, potions & scroll (+{coins}🪙, +{xp} XP)',
  engTombSpiritBlessingFloat: '👻 GUARDIAN SPIRIT BLESSING! +{xp} XP',
  engTombSpiritBlessingFeed: '✨ An Ancient Guardian Spirit rose in golden light! 3D relics burst onto the floor, Wand Lv.{wand}, +{coins}🪙, +{xp} XP!',
  engBossDefeatedGateFreeWorld: '👑 Citadel Boss defeated! Gate to the Free World of Myrtana raised (+{reward}🪙)!'
};

const ZH: TranslationsDict = {
  gameTitle: '法师之战 3D',
  menuDifficultyEasy: '简单',
  menuDifficultyNormal: '普通',
  menuDifficultyHard: '困难',
  menuDifficultyLegendary: '传奇',
  menuContinue: '继续游戏',
  menuNewGame: '新游戏',
  menuSavesProfile: '存档与资料',
  menuCoinsUnit: '金币',
  menuLangAria: '游戏语言',

  loadingAriaError: '游戏加载错误',
  loadingAriaProgress: '正在加载游戏：{progress}%',
  loadingLocalSafe: '本地存档未受影响。',
  loadingRetry: '重试',
  loadingStageDefault: '正在准备竞技场...',
  loadingStageProfile: '正在加载档案与资源...',
  loadingStage3d: '正在加载 3D 引擎...',
  loadingStageArena: '正在准备竞技场...',
  loadingStageCitadel: '正在构建城堡...',
  loadingStageReady: '准备就绪',
  loadingErrorEngine: '无法初始化游戏引擎和 2D/WebGL 画布。',
  loadingErrorFallback: '无法启动 3D WebGL 及备用 2D 模式。',
  toastWebglLost: 'WebGL 上下文丢失 — 已切换至 2D 模式',

  hudPointerLockHint: '点击锁定鼠标视角（按 ESC 释放）',
  hudAchievementKicker: '成就达成 · +{reward} 🪙',
  hudGateBannerTitle: '敌人已击败！城门已开启 [E]',
  hudGateBannerSub: '前往北墙铁栅门或点击此处进入下一关',
  hudAltarPromptTitle: '阅读魔典 [E]',
  hudAltarPromptSub: '翻阅所罗门封印古籍，获取三张元素卷轴',
  hudLootOpen: '开启：{label} [E]',
  hudLootSearch: '搜寻：{label} [E]',
  hudRiposteReady: '⚡ 反击就绪！[左键 / G]',
  hudGrimoireFirstTitle: '魔典已收入商店！',
  hudGrimoireRepeatTitle: '祭坛秘法已刷新！',
  hudGrimoireSub: '获得三张元素卷轴：🔥 火焰 · ⚡ 闪电 · 💀 死灵 [7][8][9]',
  hudRegenShort: '💚 回复 · {sec}秒',
  hudDefaultWizard: '大法师',
  hudMana: '法力',
  hudShieldBroken: '💥 已破盾',
  hudShieldHeal: '💚 护盾 · 治疗',
  hudShield: '🛡 护盾',
  hudStaminaExhausted: '⚡ 体力耗尽',
  hudStamina: '⚡ 体力',
  hudLevelShort: '等级',
  hudMax: '满级',
  hudStanceSwordTitle: '切换姿态：法杖施法 / 剑盾近战 [T]',
  hudStanceSwordPlaque: '⚔ 战剑 · 连击 {step}/3 [T]',
  hudStanceStaffPlaque: '🪄 法杖 · 魔法 [T]',
  hudCenterBanner: '沉没藏骨堂 · 决斗',
  hudWaveLabel: '第 {wave}/2 波',
  hudWaveShort: '第 {cur}/{total} 波',
  hudWaveBanner: '第 {wave}/{total} 波：{name}',
  hudScore: '积分',
  hudSettingsTitle: '3D 视角、火把、画质与音效设置',
  hudPauseTitle: '暂停 [ESC]',
  hudToggleShowTitle: '显示详细 HUD 与战斗日志 [H / Tab]',
  hudToggleHideTitle: '隐藏多余信息（精简战斗界面）[H / Tab]',
  hudEnemyDefault: '黑暗法师',
  hudEnemyBoss: '首领',
  hudEnemyAmbush: '迷雾埋伏中...',
  hudEnemyShieldGuard: '🛡 护盾耐力',
  hudChain: '连击',
  hudUnitsShort: '个',

  stanceBroken: '💥 失衡',
  stanceHealing: '💚 正在治疗！',
  stanceResupply: '🏹 补充箭矢',
  stanceReload: '🏹 装填中',
  stanceWave: '💥 冲击波！',
  stanceCharge: '⚡ 蓄力中',
  stanceCover: '🏃 寻找掩体',
  stanceRetreat: '🎭 后撤',
  stanceAmbush: '👁 伏击',
  stanceBlock: '🛡 格挡',
  buffCounter: '⚡ 反击!',
  buffPoison: '☠ 中毒 {val}',
  buffVulnerable: '⚡ 易伤 {sec}秒',
  buffDoubleSalvo: '💜 双倍齐射 {sec}秒',
  buffBossPhase: '⚔ 首领 {phase}阶段',
  buffCombo: '🔥 连击 ×{mult}',

  settingsTitle: '🏰 地穴与视角设置',
  settingsArenaMode: '竞技场模式：',
  settingsMode3d: '🧙 3D 城堡',
  settingsMode2d: '🎨 2D 像素',
  settingsCameraAngle: '镜头视角：',
  settingsCamFirstPerson: '👁️ 第一人称 [V]',
  settingsCamFree: '🎥 360° 自由 [V]',
  settingsCamCinematic: '🎬 电影视角',
  settingsCamIsometric: '📐 等距俯视',
  settingsCamPortrait: '🔎 特写',
  settingsTorchLeft: '火把（左手）：',
  settingsTorchLit: '🔥 点燃 [F]',
  settingsTorchOut: '🪵 熄灭 [F]',
  settingsQuality: '画面品质：',
  settingsQualAuto: '自动',
  settingsQualLow: '低',
  settingsQualMedium: '中',
  settingsQualHigh: '高',
  settingsAbilities: '技能树：',
  settingsPerksBtn: '天际魔法天赋',
  settingsTargetLock: '目标锁定：',
  settingsTargetOn: '🎯 已开启 [L]',
  settingsTargetOff: '🔓 已关闭',
  settingsSensitivity: '视角灵敏度：',
  settingsSound: '交响乐与战鼓：',
  settingsSoundOn: '🔊 开启',
  settingsSoundOff: '🔇 静音',
  settingsSaveLabel: '保存进度：',
  settingsSaveBtn: '💾 快速保存 [F5]',
  settingsCombosBtn: '⚡ 元素连招与弹反指南',
  settingsLanguageLabel: '语言：',

  orbPotionTitle: '饮用 {lvl} 级药水 [{lvl}]（剩余 {count}）',
  orbTorchTitle: '切换左手火把 [F]',
  orbTorchOn: '🔥 火把',
  orbTorchOff: '🪵 熄灭',
  orbStanceTitle: '切换姿态：法杖 / 剑盾 [T]',
  orbStanceSword: '⚔ 战剑',
  orbStanceStaff: '🪄 法杖',
  orbScrollTitle: '{name} [{key}] — {effect}（{count} 个）',
  orbPrimarySwordTitle: '战剑三连斩 / 弹反处决 [左键]',
  orbPrimarySpellTitle: '{name} [左键]',
  orbPrimaryAttackDefault: '主要攻击',
  orbPrimaryRiposteLabel: '反击！',
  orbPrimarySwordLabel: '战剑 {step}/3',
  orbPrimaryLeftClick: '左键',
  orbJumpTitle: '战术冲刺 / 跳跃 [Space]',
  orbBlockTitle: '魔法护盾 / 弹反 [右键 / E]',
  orbBlockRightClick: '右键',
  orbMeleeSwordTitle: '强力突刺 / 反击 / 举盾盾击 [G / 中键]',
  orbMeleeStaffTitle: '近战挥击 / 举盾盾击 [G / 中键]',
  orbMeleeCounterLabel: '反击 [G]',
  orbMeleeLungeLabel: '突刺 [G]',
  orbMeleeDefaultLabel: 'G / 中键',
  orbUltTitle: '大法师之怒 / 终极技能 [Q / R]（{pct}%）',
  targetLockOnFloat: '🎯 已锁定目标 [TAB]!',
  targetLockOffFloat: '🔓 自由瞄准 [TAB]',
  quickSaveToast: '💾 已保存：{name}',

  bagTitle: '🎒 魔法行囊',
  bagSubtitle: '炼金与魔法道具 · 点击物品查看或使用',
  bagUseBtn: '✨ 使用',
  bagEmptyBtn: '无库存',
  bagSelectPrompt: '请在行囊中选择一件物品以查看详情或使用',
  bagCloseBtn: '← 关闭',
  bagWandEquippedFeed: '🪄 已装备 {lvl} 级法杖',
  bagGooseFeed: '🦆 烤鹅肝：+50 生命值',
  bagSulfurBattleHint: '🟡 硫磺适合在战斗中使用（火焰伤害 +25%，持续 15 秒）！',
  bagSulfurFloat: '🔥 +25% 火焰 (15秒)',
  bagSulfurFeed: '🟡 硫磺已激活：火焰伤害 +25%，持续 15 秒！',
  bagRubyFeed: '💎 火系法术永久伤害 +5%',
  bagTopazFeed: '💛 雷系法术永久伤害 +5%',
  bagGemFeed: '💎 最大法力值永久 +10',
  bagKeyFeed: '🔑 黄金钥匙开启宝箱：获得 +45 🪙 与稀有草药！',
  bagScrollBattleHint: '📜 元素卷轴可在战斗中按 [7][8][9] 或在行囊中使用！',

  questsTitle: '🎯 每日任务',
  questsClaimBtn: '领取奖励',
  questsBackBtn: '← 返回',
  winTitle: '🏆 胜利！',
  lossTitle: '💀 战败',
  winCampaignUnlocked: '已解锁新战役竞技场 🗺️',
  winNextHallBtn: '进入下一座城堡大厅',
  winRematchBtn: '再战一次',
  winAdDoubleBtn: '观看广告获得双倍金币 (+{reward} 🪙)',
  winReturnMenuBtn: '🏛️ 返回城堡主菜单',
  adTitle: '📺 正在播放奖励短片...',
  adDesc: '胜利金币奖励翻倍 ×2',
  adFinishedFeed: '📺 观看完成！+{coins} 🪙（×2）',
  dailyTitle: '🎁 每日礼赠',
  dailyStreakDesc: '连续第 {streak} 天 · 记得每天回来领取！',
  dailyClaimBtn: '✨ 领取',

  pauseTitle: '⏸ 暂停',
  pauseCoins: '金币',
  pauseLevel: '等级',
  pauseWins: '胜场',
  pauseStreak: '连胜',
  pauseCombosHeader: '🔮 元素反应与战斗技巧',
  pauseComboIceFire: '❄️ 冰霜 + 🔥 火焰',
  pauseComboMelt: '💥 融化（+85% 伤害）',
  pauseComboIceLight: '❄️ 冰霜 + ⚡ 闪电',
  pauseComboSuperconduct: '⚡ 超导（+25% 易伤）',
  pauseComboPoisonFire: '☠️ 剧毒 + 🔥 火焰',
  pauseComboDetonate: '☣️ 毒素引爆',
  pauseComboAnyWind: '任意元素 + 🌪️ 狂风',
  pauseComboSwirl: '🌀 扩散延长效果',
  pauseComboArcaneStatus: '✨ 奥术 + 异常状态',
  pauseComboResonance: '🌟 共鸣（+12 法力）',
  pauseTipParry: '[E] 护盾：',
  pauseTipParryDesc: '在命中瞬间弹反 → 反弹法术并恢复 +25 法力！',
  pauseTipUlt: '[R] 终极技能：',
  pauseTipUltDesc: '怒气满 100% 时释放元素天灾！',
  pauseResumeBtn: '▶ 继续战斗',
  pauseShopBtn: '📖 魔典与商店',
  pauseBagBtn: '🎒 行囊',
  pauseLocationsBtn: '🗺 20 座竞技场地图',
  pausePerksBtn: '🌌 天赋',
  pauseQuestsBtn: '🎯 每日任务',
  pauseMonthlyBtn: '📅 月度日历',
  pauseSavesBtn: '💾 存档管理',
  pauseCombosBtn: '⚡ 连招与弹反',
  pauseDailyGiftBtn: '🎁 领取每日礼赠 (+{reward})',
  pauseMode3d: '🧙 模式：3D',
  pauseMode2d: '🎨 模式：2D',
  pauseMainMenuBtn: '🏠 主菜单',

  savesTitle: '存档与档案',
  savesUpdated: '更新于 {time}',
  savesNotSaved: '尚未保存',
  savesProfileLabel: '本地法师档案（无需外部登录）：',
  savesNickPlaceholder: '法师昵称',
  savesSaveNowBtn: '立即保存',
  savesCorruptBackupNotice: '已在本地存储中保留先前损坏存档的备份。',
  savesSlotsHeader: '手动存档槽位 ({count})',
  savesSlotsEmpty: '暂无手动存档。自动保存持续运行中，点击“立即保存”可创建手动回溯点。',
  savesLoadSlotBtn: '读取',
  savesDeleteSlotAria: '删除槽位 {name}',
  savesExportImportTitle: 'JSON 导出与导入 (save-v2)',
  savesCopiedBtn: '已复制 JSON',
  savesCopyJsonBtn: '复制 JSON',
  savesDownloadJsonBtn: '下载 .json',
  savesChooseFileBtn: '选择文件',
  savesImportPlaceholder: '粘贴 save-v2 JSON 或旧版档案代码...',
  savesImportBtn: '导入',
  savesDangerTitle: '危险操作：完全重置生涯',
  savesDangerDesc: '将清除所有金币、等级、法术、法杖、外观、成就以及存档槽位。',
  savesResetBtn: '重置生涯',
  savesResetConfirmBtn: '确认删除',
  savesCancelBtn: '取消',
  savesBackBtn: '← 返回',
  savesNoticeSavedSlot: '已保存至槽位：{name} ({kb} KB)',
  savesNoticeSlotLoaded: '已读取本地档案：{name}',
  savesNoticeSlotCorrupt: '该存档槽位已损坏，无法读取',
  savesNoticeJsonFallback: '导出的 JSON 已填入下方输入框以便复制',
  savesNoticeDownloaded: '已下载 save-v2 存档文件',
  savesNoticeImported: 'save-v2 校验通过并成功导入',
  savesNoticeImportErr: '导入存档失败',
  savesNoticeCareerReset: '生涯已完全重置，已创建全新档案',
  savesImportEmptyErr: '导入内容为空',
  savesImportInvalidErr: '存档文件未通过结构校验或包含非法数值',
  savesImportWriteErr: '无法原子写入导入的存档',
  savesImportFormatErr: '无效的 JSON 或存档代码格式',
  savesCheckpointWave: '{arena} · 第 {wave}/{total} 波',
  savesCheckpointBoss: '{arena} · 首领决斗',
  savesCheckpointLevel: '{arena} · 等级 {level}',

  shopTitle: '📖 大法师魔典与商店',
  shopSubtitle: '融合哥特王朝 3、两个世界与神鬼寓言风格的成长系统',
  shopTabBooks: '📕 元素法术',
  shopTabMastery: '⚡ 法术专精',
  shopTabTomes: '📜 远古魔典',
  shopTabScrolls: '🪄 祭坛卷轴',
  shopTabWands: '🪄 法杖',
  shopTabPets: '🐾 魔宠',
  shopTabArmor: '🧥 护甲饰品',
  shopTabPotions: '🧪 药水',
  shopTabSkins: '✨ 法袍外观',
  shopTabForge: '⚗ 熔炉合成',
  shopSpellStats: '伤害 ×{dmg} · 速度 ×{spd} · 耗蓝 {mana}',
  shopActiveBadge: '✓ 已激活',
  shopActivateBtn: '激活',
  shopBuyBtn: '购买 {price} 🪙',
  shopMasteryPrefix: '专精：{name}',
  shopMasteryLvl: '等级 {lvl} / 5',
  shopMasteryD1: '基础法术弹与初始伤害。',
  shopMasteryD2: '增大法术弹体积，伤害 +25%。',
  shopMasteryD3: '强力元素拖尾，伤害 +50%。',
  shopMasteryD4: '元素狂怒，大幅扩大爆炸范围，伤害 +75%。',
  shopMasteryD5: '👑 终极大师：毁灭级天灾范围，伤害 +100%！',
  shopMaxBadge: '★ 已满级',
  shopUpgradeToLvl: '升级至 {lvl} 级 ({cost} 🪙)',
  shopAltarRelicBadge: '祭坛圣物',
  shopEffectPrefix: '效果：{text}',
  shopAltarClaimedBadge: '✓ 已从祭坛获得',
  shopStudiedBadge: '✓ 已研习',
  shopReadAtAltar: '🔍 请在竞技场中央祭坛阅读获取',
  shopLearnBtn: '研习 {cost} 🪙',
  shopAltarBannerTitle: '元素祭坛魔典',
  shopAltarBannerClaimed: '该古籍已移至你的商店！可在此补充购买三系元素卷轴，或在战斗中再次阅读。',
  shopAltarBannerUnclaimed: '靠近竞技场中央的哥特式讲台并按 [E]，即可阅读并获取含三系卷轴的魔典。',
  shopInShopBadge: '✓ 已解锁',
  shopOnAltarBadge: '⏳ 位于祭坛',
  shopInBagCount: '行囊剩余：{count}',
  shopCombatUsePrefix: '战斗效果：{text}',
  shopBuyMoreBtn: '购买 {cost} 🪙',
  shopLockedByGrimoire: '🔒 需先获取魔典',
  shopWandLvl: '{name}（{lvl} 级）',
  shopWandStats: '基础伤害 {dmg} · 弹数 {count}',
  shopEquippedHandBadge: '✓ 已装备',
  shopEquipBtn: '装备',
  shopPetStats: '伤害 {dmg} · 生命 {hp}',
  shopPetFly: '· 飞行',
  shopSummonBtn: '召唤 {cost} 🪙',
  shopUpgradeBtn: '强化 {cost} 🪙',
  shopArmorStat: '{desc}：+{val}',
  shopPotionNames1: '初级生命药水 (+25 HP)',
  shopPotionNames2: '中级生命药水 (+50 HP)',
  shopPotionNames3: '特级生命药水 (+100 HP)',
  shopSkinHorns: '恶魔之角 · ',
  shopSkinCrown: '黄金王冠 · ',
  shopSkinGlow: '光环色彩：{glow}',
  shopEquippedSkinBadge: '✓ 已穿戴',
  shopForgeTitle: '⚗ 三杖熔炉合成',
  shopForgeDesc: '将 3 把相同等级的法杖合成为 1 把更高等级的法杖！',
  shopForgeRow: '{name}（{lvl} 级）— 行囊拥有：{count} 把',
  shopForgeMergeBtn: '⚗ 合成 3 → {next} 级',

  locTitle: '🗺 20 座竞技场与秘境地图',
  locSubtitle: '哥特王朝 3、两个世界与神鬼寓言的世界 · 选择决斗舞台',
  locWinsCount: '胜场：{wins}',
  locTimeLabel: '时段：',
  locSeasonLabel: '季节：',
  locArenaNum: '竞技场 #{num}',
  locSelectedBadge: '✓ 已选择',
  locUnlockedBadge: '已解锁',
  locLockedBadge: '🔒 未解锁',

  monthlyTitle: '📅 月度签到奖励日历',
  monthlyDayLabel: '{month} · 第 {day} 天',
  monthlyDesc: '本月每天登录即可领取金币和行囊道具奖励！每日奖励仅限当天领取。',
  monthlyCardDay: '第 {day} 天',
  monthlyClaimed: '✓ 已领取',
  monthlyClaimBtn: '领取',
  monthlyMissed: '已错过',
  monthlySoon: '🔒 敬请期待',

  perksTitle: '天际魔法学派',
  perksSubtitle: '奥术力量与秘法技艺的星座天赋树',
  perksPointsLabel: '可用天赋点：',
  perksSchoolLvl: '等级 {lvl} / 100',
  perksSchoolProgress: '学派熟练度',
  perksSchoolCap: '{lvl} / 100 级',
  perksAbilityHeader: '{school} · 天赋',
  perksReqLevel: '需要学派等级：{lvl}',
  perksLearned: '已解锁 ✓',
  perksRequires: '前置天赋：',
  perksSelectHint: '点击星座上的星辰以查看天赋详情',
  perksActiveBtn: '★ 天赋已激活',
  perksNeedLevelBtn: '需要 {lvl} 级',
  perksNoPointsBtn: '没有天赋点',
  perksUnlockBtn: '★ 解锁天赋（1 点）',

  combosTitle: '元素连招与弹反秘籍',
  combosSubtitle: '大法师高阶魔法奥义与 3D 决斗致胜技巧',
  combosParryHeading: '完美弹反 (Perfect Parry) [E] / [Shift]',
  combosParryLead: '在敌方攻击或法术命中的瞬间举起魔法护盾 ',
  combosParryLeadKey: '[E]',
  combosParryLeadTail: '。',
  combosReflectTitle: '⚡ 法术反弹：',
  combosReflectDesc: '将敌方投射物以 ×1.5 速度与 ×1.5 伤害反弹回去！',
  combosRestoreTitle: '✨ 能量回复：',
  combosRestoreDesc: '立即恢复 +25 法力值并充能 +20% 终极技能！',
  combosBlockTitle: '🛡️ 普通格挡：',
  combosBlockDesc: '吸收伤害、充能 +4% 终极技并触发典籍护盾效果。',
  combosReactionsHeading: '元素反应（组合施放不同法术！）',
  combosMeltTitle: '🔥 + ❄️ 融化 (MELT)',
  combosMeltBadge: '+85% 伤害',
  combosMeltDesc: '用火焰击中处于冰冻减速中的敌人会引发剧烈热爆，造成巨额额外伤害！',
  combosSuperTitle: '⚡ + ❄️ 超导 (SUPERCONDUCT)',
  combosSuperBadge: '+25% 易伤',
  combosSuperDesc: '闪电击中冻结目标可施加 4 秒「易伤」状态：后续所有攻击伤害提高 25%！',
  combosToxicTitle: '🔥 + ☠️ 毒素引爆',
  combosToxicBadge: '剧毒爆发',
  combosToxicDesc: '火焰命中中毒敌人会瞬间引爆体内毒素，将其转化为高额直接伤害！',
  combosSwirlTitle: '🌪️ + 任意元素：扩散',
  combosSwirlBadge: '延长强化',
  combosSwirlDesc: '风系法术会吹散火焰、寒霜、剧毒或雷电，延长并放大所有负面效果！',
  combosUltHeading: '大法师之怒 / 终极技能 [R]',
  combosUltBadge: '100% 充能',
  combosUltDescPrefix: '命中敌人、暴击与成功弹反均可积攒怒气。按 ',
  combosUltDescSuffix: ' 释放对应元素天灾：',
  combosUltFire: '流星火雨',
  combosUltIce: '冰川裂隙',
  combosUltLight: '宙斯之怒',
  combosUltWind: '无尽风暴',
  combosUltPoison: '瘟疫间歇泉',
  combosUltArcane: '星辰陨落',
  combosCloseBtn: '明白了，投入战斗！⚔️',

  grimoireAriaLabel: '元素祭坛魔典',
  grimoireSealAria: '黄金所罗门封印',
  grimoireKicker: '元素祭坛魔典 · 法师法典',
  grimoireTocTitle: '目录',
  grimoireTocAria: '魔典目录',
  grimoirePrevBtn: '← 上一页',
  grimoirePageCounter: '第 {roman} / IV 卷',
  grimoireNextBtn: '下一页 →',
  grimoireFooterSeal: '所罗门封印 · ΣΙΓΙΛΛΟΝ ΑΛΤΑΡΙΑ',
  grimoireCloseBtn: '合上书卷 (Esc)',
  grimoireClaimBtn: '收下魔典与 3 张卷轴 (空格)',

  mobilePotionTitle: '饮用治疗药水',
  mobileTorchTitle: '左手火把 [F]',
  mobileTorchLight: '点燃',
  mobileTorchDark: '熄灭',
  mobileCamTitle: '切换相机视角 [V]',
  mobileCam1st: '一人称',
  mobileCam3rd: '三人称',
  mobileStanceTitle: '切换姿态：法杖 / 剑盾 [T]',
  mobileStanceSword: '战剑',
  mobileStanceStaff: '法杖',
  mobileCycleSpellTitle: '切换法术',
  mobileUltTitle: '终极技能 ({pct}%)',
  mobileJumpTitle: '跳跃 / 冲刺',
  mobileOpenChest: '🧰 开启宝箱',
  mobileBashTitle: '近距离盾击',
  mobilePowerSwordTitle: '强力剑击突刺',
  mobileMeleeStaffTitle: '近战敲击',
  mobileBashLabel: '盾击',
  mobileCounterLabel: '反击',
  mobileLungeLabel: '突刺',
  mobileStrikeLabel: '近战',
  mobileShieldTitle: '魔法护盾 / 弹反',
  mobileCastSwordTitle: '战剑连斩',
  mobileCastSpellTitle: '施放：{name}',
  mobileSwordLabel: '战剑',
  mobileCastLabel: '施法',

  engStanceSwordFeed: '⚔ 姿态：战剑',
  engStanceStaffFeed: '🪄 姿态：法杖',
  engGuardsApproaching: '守卫正在逼近...',
  engSilentArenaFeed: '🌫 古堡走廊一片寂静……石棺与坍塌石堆正缓缓苏醒！',
  engBossBanner: '⚔ 首领：{name}',
  engContinueBossFeed: '▶ 战斗继续：竞技场最终决战！',
  engContinueWaveFeed: '▶ 战斗继续：第 {wave}/{total} 波',
  engNoMana: '法力不足！',
  engCounterFloat: '⚡ 反击！×2',
  engCounterFeed: '⚡ 致命反击！×2 伤害',
  engRageStatus: '怒气 {pct}% / 100%',
  engUltFire: '🔥 末日天火！',
  engUltIce: '❄️ 冰川裂隙！',
  engUltLightning: '⚡ 宙斯之怒！',
  engUltWind: '🌪️ 致命风暴！',
  engUltPoison: '☠️ 瘟疫深渊！',
  engUltArcane: '✨ 星辰崩塌！',
  engUltFeed: '🌟 终极技能：{name}',
  engCheatDeathFloat: '✨ 欺骗死神！+60% HP',
  engCheatDeathFeed: '✨ 触发「欺骗死神」：恢复 60% 生命值！',
  engNoStamina: '⚡ 体力耗尽！',
  engLowStamina: '⚡ 体力不足！',
  engSlamWall: '💥 撞墙重伤！-{dmg}',
  engSlamPillar: '💥 撞柱重伤！-{dmg}',
  engLowStrength: '⚡ 气力不足！',
  engRiposteFloat: '⚡ 弹反处决！',
  engShieldBashFloat: '🛡 盾击震退！',
  engMeleePowerLabel: '💥 重击',
  engMeleeCombo3Label: '⚔ 三段斩',
  engMeleeInterruptLabel: '⚔ 打断施法！',
  engSlamWallShort: '💥 撞墙！',
  engSlamPillarShort: '💥 撞柱！',
  engNoPotion: '没有药水了！',
  engRespiteFloat: '💨 喘息重振！冲刺就绪',
  engRedFlaskFeed: '❤️ 绯红药瓶：立即 +{heal} HP 并持续回血！',
  engGrimoireClaimedFloat: '📖 已获取魔典！+3 卷轴',
  engAltarBlessingFloat: '📖 祭坛祝福 +25 MP',
  engGrimoireFirstFeed: '📖 元素祭坛魔典已加入商店！获得 3 张卷轴：火焰、闪电、死灵！',
  engGrimoireAgainFeed: '📖 你研读了祭坛古卷，获得 3 张元素卷轴！',
  engAltarBlessingFeed: '📖 祭坛赐予了祝福（+25 法力）。下次获胜后卷轴将重新补充。',
  engNecroSpiritName: '死灵幽魂',
  engNoScroll: '没有卷轴了！',
  engScrollFireFloat: '🔥 火焰卷轴！',
  engScrollFireFeed: '🔥 使用了 {name}：烈焰风暴！',
  engScrollLightFloat: '⚡ 闪电卷轴！+35 MP',
  engScrollLightFeed: '⚡ 使用了 {name}：连锁雷暴并回复 +35 法力！',
  engScrollNecroFloat: '💀 死灵术！+{heal} HP',
  engScrollNecroFeed: '💀 使用了 {name}：+{heal} HP 并召唤幽魂助战！',
  engElementFeed: '✨ 切换元素：{name}',
  engShieldBastionFloat: '💚 护盾壁垒：回血！',
  engShieldBastionFeed: '💚 持续举盾 15 秒 — 开启生命恢复！',
  engDoubleSalvoFloat: '⚡ 双倍齐射！',
  engDoubleSalvoFeed: '⚡ 双倍齐射已激活！',
  engSeekCoverFloat: '🏃 躲入掩体！',
  engRetreatPillarFeed: '🏃 {name} 撤退到石柱后方！',
  engMageDefaultShort: '法师',
  engRetreatFloat: '🎭 后撤！',
  engBackstepFloat: '💨 后跳！',
  engDodgeFloat: '💨 闪避',
  engRecoveredFloat: '✨ 已恢复！',
  engEnemyHealingFloat: '💚 正在治疗！快打断！',
  engEnemyHealingFeed: '💚 {name} 正在掩体后治疗 — 绕柱打断他！',
  engParryFloat: '✨ 完美弹反！可发动反击',
  engParryFeed: '✨ 完美弹反 — 反击窗口已开启！',
  engBlockFloat: '🛡 格挡！',
  engWardMpFloat: '+{mp} MP 结界',
  engReflectFloat: '反弹 {dmg}!',
  engDisintegrateFloat: '⚡ 瓦解！',
  engSparkExecuteFloat: '⚡ 雷电斩杀！',
  engResonanceFloat: '👁 共鸣 +{dmg}',
  engStunFloat: '💫 眩晕！',
  engMeltFloat: '💥 融化！+{dmg}',
  engMeltFeed: '💥 融化！+{dmg}',
  engSuperconductFloat: '⚡ 超导！',
  engSuperconductFeed: '⚡ 超导！（易伤 +25%）',
  engToxicDetFloat: '☣️ 毒爆！+{dmg}',
  engToxicDetFeed: '☣️ 毒素引爆！+{dmg}',
  engSwirlFloat: '🌀 扩散！',
  engSwirlFeed: '🌀 元素扩散！',
  engPoisonFloat: '☠ 中毒！',
  engComboFloat: '×{combo} 连击！',
  engAtronachFloat: '🌀 元素吸收 +{mp} MP',
  engSrcReflectedOrb: '反弹法球',
  engSrcCrossbowBolt: '弩箭',
  engSrcFireball: '火球',
  engSrcMagicBolt: '魔法弹',
  engSrcSkelAxes: '骷髅战斧',
  engSrcSkelSword: '骷髅长剑',
  engSrcBarrelBlast: '木桶爆炸',
  engYourShieldBrokenExhausted: '⚡ 护盾被震碎（力竭）！',
  engYourShieldBroken: '💥 你的护盾已被击破！',
  engYourShieldBrokenExhaustedFeed: '⚡ 体力耗尽 — 防御崩溃！',
  engYourShieldBrokenFeed: '💥 护盾已破！请放下格挡以恢复。',
  engEnemyReflectFloat: '🪞 弹反！',
  engHealBrokenFloat: '💔 治疗被打断！',
  engHealBrokenFeed: '💔 敌方治疗已被打断！',
  engEnemyShieldBrokenFloat: '💥 破防！',
  engEnemyShieldBrokenFeed: '💥 敌方法师的护盾已被击破！',
  engCounterVolleyFloat: '⚡ 反击齐射！',
  engBossPhase2Float: '⚔ 第二阶段！',
  engBossPhase2Feed: '⚔ 首领进入第二阶段！（护盾已重塑）',
  engBossRageFloat: '⚔ 狂暴！',
  engBossRageFeed: '⚔ 首领陷入狂暴状态！',
  engBossSkeletonsFloat: '⚔ 骷髅大军！',
  engBossSkeletonsFeed: '⚠ 首领召唤了骸骨战士！',
  engBossEntersFeed: '⚔ 首领降临竞技场：{name}',
  engEnemyEntersFeed: '🧙 强敌入场：{name}',
  engWaveSpawnFeed: '💀 第 {wave}/{total} 波：{name}',
  engCounterShotChargeFloat: '⚡ 反击蓄力！',
  engCounterAttackFloat: '⚔ 反击！',
  engDashFloat: '💨 突进！',
  engEnemyShieldBrokenSkelFeed: '💥 已击破护盾：{name}！',
  engStaggeredFloat: '💫 失衡！',
  engTrophyChestLabel: '战利品宝箱',
  engFallenCorpseLabel: '阵亡的 {name}',
  engLootGold: '🦴 +{coins} 金币',
  engLootPotionBonus: ' + 🧪 药水',
  engLootScrollBonus: ' + 📜 卷轴',
  engCorpseLootFeed: '🦴 搜刮：{msg}',
  engChestLootFeed: '🧰 开启战利品宝箱：+{gold} 金币、药水与卷轴！',
  engKillGoldFloat: '💀 +{coins} 金币',
  engNextGuardApproaching: '下一位守卫正在靠近...',
  engGuardSlainFeed: '🛡 守卫倒下了！远处传来新的脚步声……',
  engBossAwakening: '首领正在苏醒...',
  engDarkMageEnters: '黑暗法师即将登场...',
  engAllGuardsSlainFeed: '✨ 所有守卫已被消灭！主宰即将现身……',
  engBarrelExplodeFloat: '💥 木桶爆炸！',
  engBarrelExplodeFeed: '💥 炼金炸药桶引爆！',
  engPortalOpenFeed: '🌀 符文传送门亮起：{name}...',
  engResupplyFloat: '🏹 补充箭矢！',
  engCrossbowResupplyFeed: '🏹 骷髅弩手正跑向箭架补充弩箭！',
  engSkelDodgeFloat: '💨 闪避！',
  engFlankFloat: '💨 侧翼包抄！',
  engPlus4BoltsFloat: '🏹 +4 弩箭！',
  engLevelUpFloat: '⭐ 升级 {lvl}！',
  engLevelUpFeed: '⭐ 升至 {lvl} 级！+{hp} 生命值',
  engWandStarFloat: '⭐ {stars}/3 星！+{pct}% 伤害',
  engWandStarFeed: '⭐ {lvl} 级法杖：{stars}/3 星！',
  engSkillUpFloat: '✨ {school} {lvl}！(+1 天赋点)',
  engSkillUpFeed: '✨ 技能 [{school}] 提升至 {lvl} 级！(+1 天赋点)',
  engWandBagFloat: '+ 🪵 {lvl} 级法杖',
  engWandBagFeed: '🪄 {lvl} 级法杖已放入行囊！',
  engCardUnlockedFeed: '🃏 已解锁法术：{name}！',
  engBagItemAddedFeed: '{icon} +{name} 已放入行囊',
  engPickedPotionHealFeed: '🧪 拾取「{name}」恢复了 +{heal} 生命值！',
  engDrawFeed: '⚖ 平局',
  engStreakBanner: '🔥 {streak} 连胜！+{bonus} 🪙',
  engEvoBanner: '🧙 境界突破！{name} ({evo}/5)',
  engVictoryFeed: '🏆 胜利！+{reward} 🪙',
  engNewLocUnlockedFeed: '🗺 解锁新地点：{name}！',
  engDefeatFeed: '💀 战败',
  eng2dVictory: '🏆 胜利！',
  eng2dDefeat: '💀 战败',
  eng2dDraw: '⚖ 平局',

  sceneDashFloat: '💨 冲刺！',
  sceneRegenPickup: '+{amt} ❤️ + 再生',
  sceneManaPickup: '+{amt} 💧 法力',
  sceneShieldPickup: '+{amt} 🛡 护盾',
  sceneExplosionFloat: '💥 爆炸！',
  sceneGrimoireFloat: '📖 魔典已收取！',

  mobileTouchpadLabel: '视角',
  mobileTouchpadHint: '滑动',
  settingsTouchHeader: '移动端触控与触控板：',
  settingsTouchMode: '触控按钮显示：',
  settingsTouchAuto: '自动',
  settingsTouchOn: '开启',
  settingsTouchOff: '关闭',
  settingsTouchScale: '按钮缩放：',
  settingsTouchOpacity: '透明度：',
  settingsTouchCamSens: '触控板灵敏度：',

  menuDailyBtn: '🎁 每日礼包 (+{reward} 🪙)',
  menuFreeCoinsAdBtn: '📺 +{reward} 🪙 免费金币 ({used}/{limit})',
  menuFreeCoinsLimitBtn: '✓ 今日广告奖励已领完 ({limit}/{limit})',
  menuTreasuryBtn: '💎 珍宝阁与礼包',
  menuMonthlyBtn: '📅 月度签到',
  dailyDayShort: '第{day}天',
  dailyClaimDoubleBtn: '📺 双倍领取 (+{reward} 🪙)',
  dailySkipBtn: '稍后',
  winAdDoubleDoneBtn: '✓ 奖励已翻倍 ×2 (+{reward} 🪙)',
  adDescDaily: '每日登录奖励翻倍 ×2',
  adDescMenu: '正在开启免费金币宝箱',
  adCancelBtn: '取消',
  shopTabTreasury: '💎 金币与礼包',
  treasuryAdBannerTitle: '观看广告免费领金币',
  treasuryAdBannerDesc: '立即获得 +{coins} 🪙（今日剩余 {left}/{limit} 次）',
  treasuryAdWatchBtn: '📺 +{coins} 🪙',
  packStarterName: '大法师新手豪华礼包',
  packStarterDesc: '350 + 150 额外金币、5 瓶治疗药水与 3 张元素卷轴',
  packPouchName: '学徒金币袋',
  packPouchDesc: '快速补充金币以购买法术和药水',
  packChestName: '法师公会宝箱',
  packChestDesc: '850 + 150 额外金币，助你强化法杖与护甲',
  packVaultName: '皇家星界金库',
  packVaultDesc: '2400 + 600 额外金币 — 最高规格珍藏',
  packOneTimeBadge: '限购一次 · 3倍超值',
  packBonusBadge: '额外 +{bonus}',
  packOwnedBadge: '✓ 已领取',
  packBuyPriceBtn: '购买 · {price}',
  checkoutTitle: '确认购买',
  checkoutModeNote: '测试支付模式（发布到 PlayGameFree 平台后自动对接平台支付）',
  checkoutConfirmBtn: '✓ 确认支付 ({price})',
  checkoutCancelBtn: '取消',
  purchaseSuccessToast: '💎 已获得：{name} (+{coins} 🪙)',

  hudLootTalk: '[E] 对话：{label}',
  hudLootPickup: '[E] 拾取：{label}',
  hudEnlightenmentBanner: '✨ 启迪圣光 · 等级 {level}',
  hudEnlightenmentSub: '生命与法力已回满 · +2 LP 技能点',
  minimapNorth: '北',
  minimapQuestsHeader: '任务 ({done}/{total})',
  minimapAllQuestsDone: '圣环试炼已全部完成！',
  mobileNpcTalk: '💬 {label}',
  mobilePickupLoot: '✨ {label}',
  bagTabHero: '🌟 英雄 / LP',
  bagTabGear: '⚔️ 装备 ★',
  bagTabStory: '📜 剧情任务',
  heroLpAvailable: '可用学习点数 (LP)：{lp}',
  heroStatLevel: '等级 {lvl}',
  heroEquipBtn: '装备',
  heroEquippedBadge: '✓ 已装备',
  heroFuseBtn: '⚒ 熔合升星 ★',
  heroFuseNeed2: '需要 2 件',
  heroNoGearYet: '击败骷髅守卫并与元素法师对话即可收集宝剑、盾牌与魔法卡牌！',
  storyQuestDoneBadge: '✓ 已完成',
  storyQuestReward: '奖励：+{coins} 🪙 · +{xp} XP',
  hudTombOpen: '[E] 开启主陵墓石棺',
  hudTombLocked: '[🔒] 需要守卫钥匙',
  hudGateOpenHint: '🚪 铁门已升起！向北前往 → {next}',
  hudKeysCount: '🗝️ 钥匙: {count}',
  hudSecretSwitchOpen: '[E] 按下秘密机关砖：{label}',
  hudWelkyndUse: '[E] 吸收威肯德魔石（恢复法力）',
  hudVarlaUse: '[E] 吸收瓦拉圣石（全额恢复+强效）',
  dailyCalendarTitle: '30日每日奖励日历',
  dailyCalendarSubtitle: '温和连签：漏签不会清零进度。第 7、14、21、30 天可获里程碑大奖。',
  dailyCalendarCycleLabel: '第 {cycle} 轮',
  dailyCalendarProgressLabel: '已领 {day}/30',
  dailyCalendarDayLabel: '第 {day} 天',
  dailyCalendarReadyLabel: '可领取',
  dailyCalendarClaimedLabel: '已领取',
  dailyCalendarClaimBtn: '领取',
  dailyCalendarClaim2xBtn: '双倍领取 · 看广告',
  dailyCalendarTomorrow: '今日奖励已领取 — 明天再来吧',
  dailyCalendarToast: '每日奖励：+{coins} 🪙',
  dailyMilestoneWind: '风系魔法（或 +350 🪙）',
  dailyMilestonePerk: '+1 天赋点 & +1 LP',
  dailyMilestoneArcane: '奥术魔法（或 +600 🪙）',
  dailyMilestoneReliquary: '大法师圣物匣',
  engSecretWallFeed: '🧱 隐藏砖块机关响动 — 秘密石门缓缓移开！',
  engSecretWallFloat: '🧱 发现隐藏密道！',
  engWelkyndFeed: '💠 威肯德魔石为你恢复了法力并强化法术！',
  engVarlaFeed: '✨ 瓦拉圣石全面恢复了生命与法力！',
  engPendulumHitFeed: '🪓 被摆锤利刃陷阱击中（-{dmg} HP）！',
  menuStartCastle: '⚔️ 进入城堡（第一大厅）',
  menuEnterFreeWorld: '🌲 自由世界·米尔塔纳',
  npcVoiceReplay: '🔊 朗读',
  npcVoiceMute: '🔇 静音',
  npcVoiceOn: '🔊 语音',
  minimapHallTag: '第 {stage}/4 厅',
  minimapFreeWorldTag: '自由世界',
  engSarcophagusOpenFeed: '⚰️ 石棺守卫苏醒：{name}！',
  engRubbleCrawlFeed: '🪨 守卫从坍塌石堆中爬出：{name}！',
  engGateRisingFeed: '⛓️ 铁栅栏大门缓缓升起！向北前往：{next}',
  engGateRisingFloat: '⛓️ 铁门升起！',
  engGateOpeningShort: '正在升起大门...',
  engAllGuardsSlainGateFeed: '🔓 五名守卫已全部击败 — 铁大门正在开启！',
  engCryptKeyDroppedFloat: '🗝️ 地穴钥匙！',
  engCryptKeyDroppedFeed: '🗝️ 骷髅掉落了金色主陵墓钥匙！',
  engCryptKeyPickedFloat: '🗝️ +1 地穴钥匙！',
  engCryptKeyPickedFeed: '🗝️ 获得钥匙！前往北侧按 [E] 开启主石棺。',
  engCryptKeyItemLabel: '主陵墓钥匙',
  engOpenMainTombLabel: '开启主陵墓石棺',
  engMainTombLockedLabel: '主陵墓石棺（需要钥匙）',
  engNeedCryptKeyFloat: '🔒 需要骷髅守卫钥匙！',
  engNeedCryptKeyFeed: '🔒 主石棺已封印。请先击败骷髅拾取金色钥匙！',
  engMainTombRewardFloat: '⚰️ 石棺秘宝！+{coins}🪙',
  engMainTombRewardFeed: '⚰️ 主石棺已开启：{item}、法杖 Lv.{wand}、药水与卷轴 (+{coins}🪙, +{xp} XP)',
  engTombSpiritBlessingFloat: '👻 守护灵降下祝福！+{xp} XP',
  engTombSpiritBlessingFeed: '✨ 古老守护灵在金光中升起！秘宝散落地面，法杖 Lv.{wand}，+{coins}🪙，+{xp} XP！',
  engBossDefeatedGateFreeWorld: '👑 城堡首领已击败！通往自由世界的大门已开启 (+{reward}🪙)！'
};

export type TranslationKey = keyof TranslationsDict;

export const I18N_DICTIONARIES: Record<GameLanguage, TranslationsDict> = {
  ru: RU,
  en: EN,
  zh: ZH
};

export function formatI18n(
  template: string,
  params?: Record<string, string | number>
): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, k) =>
    params[k] !== undefined && params[k] !== null ? String(params[k]) : `{${k}}`
  );
}

export function t(
  key: TranslationKey,
  params?: Record<string, string | number>,
  langOverride?: GameLanguage
): string {
  const lang = langOverride || currentLanguage;
  const dict = I18N_DICTIONARIES[lang] || RU;
  const raw = dict[key] ?? RU[key] ?? key;
  return formatI18n(raw, params);
}

export function useTranslation() {
  const lang = useGameLanguage();
  return {
    lang,
    meta: LANGUAGE_META[lang],
    t: (key: TranslationKey, params?: Record<string, string | number>) => t(key, params, lang)
  };
}
