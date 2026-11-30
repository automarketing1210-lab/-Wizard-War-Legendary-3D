import { useEffect, useRef, useState, useCallback, lazy, Suspense } from 'react';
import { GameEngine } from './game/engine';
import {
  getSaveInfo,
  hasSavedGame,
  loadSave,
  resetQuestsIfNeeded,
  saveManager,
  saveToNewNamedSlot,
  startNewGame as startNewGameSave
} from './game/storage';
import {
  attachPlayGameFreeBridge,
  emitAdRequest,
  emitGameCompleted,
  emitGameLanguageChanged,
  emitGameLoading,
  emitGameReady,
  emitGameStarted,
  emitPurchaseRequest,
  emitSaveCompleted,
  emitSaveStatus
} from './game/playGameFreeBridge';
import { Sound } from './game/sound';
import {
  SPELLS,
  XP_TABLE,
  MAX_LEVEL,
  ELEMENTAL_SCROLLS,
  ElementalScrollId,
  IN_APP_PACKS,
  InAppPackDef,
  MENU_AD_DAILY_LIMIT,
  MENU_AD_REWARD_COINS
} from './game/constants';
import {
  applyDailyRewardClaimToSave,
  canClaimDailyToday,
  DAILY_REWARD_SCHEDULE,
  DailyMilestoneType,
  getNextClaimDay
} from './game/dailyRewards';
import { BAG_CATEGORIES } from './game/bagData';
import { GameSave, BagItem, LootInteractTarget, SaveInfo, TouchControlsMode, WeaponStance } from './game/types';
import {
  GameLanguage,
  getCurrentLanguage,
  LANGUAGE_META,
  setCurrentLanguage,
  SUPPORTED_LANGUAGES,
  t,
  useTranslation
} from './game/i18n';
import {
  getAchievementInfo,
  getBagCategoryLabel,
  getBagItemInfo,
  getDifficultyName,
  getLocationInfo,
  getQuestText,
  getScrollInfo,
  getSpellName
} from './game/i18nCatalogs';
import { GameLoadingScreen } from './components/GameLoadingScreen';
import { MinimapQuestHud } from './components/MinimapQuestHud';
import { MobileTouchControls } from './components/MobileTouchControls';
import { NpcDialogModal } from './components/NpcDialogModal';
import type { ShopTabId } from './components/ShopModal';
import {
  DialogOption,
  HERO_SKILL_META,
  RPG_GEAR_CATALOG,
  STORY_QUEST_DEFS,
  getGearRankMultiplier
} from './game/rpgWorldData';
import { CASTLE_STAGE_META } from './game/arenaLayout';
import { HeroSkillsLP, NpcMageKey } from './game/types';
import {
  loadQualityPreference,
  detectIsMobileOrTouch,
  QualityPreference
} from './game/graphicsQuality';
import type { ThreeBattleScene, CameraMode } from './game/threeBattleScene';
import { NewGameTrailerModal, prepareTrailerAudioContext } from './trailer';

const LocationsModal = lazy(() => import('./components/LocationsModal').then(m => ({ default: m.LocationsModal })));
const MonthlyModal = lazy(() => import('./components/MonthlyModal').then(m => ({ default: m.MonthlyModal })));
const SavesModal = lazy(() => import('./components/SavesModal').then(m => ({ default: m.SavesModal })));
const ShopModal = lazy(() => import('./components/ShopModal').then(m => ({ default: m.ShopModal })));
const CombosModal = lazy(() => import('./components/CombosModal').then(m => ({ default: m.CombosModal })));
const SkyrimPerksModal = lazy(() => import('./components/SkyrimPerksModal').then(m => ({ default: m.SkyrimPerksModal })));
const GrimoireReaderModal = lazy(() => import('./components/GrimoireReaderModal').then(m => ({ default: m.GrimoireReaderModal })));

export default function App() {
  const { lang, t: tr } = useTranslation();
  const langRef = useRef<GameLanguage>(lang);
  langRef.current = lang;

  const cvsRef = useRef<HTMLCanvasElement | null>(null);
  const threeCvsRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const threeSceneRef = useRef<ThreeBattleScene | null>(null);
  const rafIdRef = useRef<number>(0);

  // 3D & Camera View state
  const [viewMode, setViewMode] = useState<'3d' | '2d'>(() => saveManager.loadGame().payload.settings.viewMode || '3d');
  const viewModeRef = useRef<'3d' | '2d'>('3d');
  viewModeRef.current = viewMode;
  const [cameraMode, setCameraMode] = useState<CameraMode>('free');
  const [targetLock, setTargetLock] = useState<boolean>(false);
  const [isPointerLocked, setIsPointerLocked] = useState(false);
  const [mouseSensitivity, setMouseSensitivity] = useState<number>(
    () => saveManager.getCurrentEnvelope().payload.settings.mouseSensitivity ?? 1.0
  );
  const [touchControlsMode, setTouchControlsMode] = useState<TouchControlsMode>(
    () => saveManager.getCurrentEnvelope().payload.settings.touchControlsMode ?? 'on'
  );
  const touchControlsManualRef = useRef<boolean>(
    Boolean(saveManager.getCurrentEnvelope().payload.settings.touchControlsManual)
  );
  const [touchScale, setTouchScale] = useState<number>(
    () => saveManager.getCurrentEnvelope().payload.settings.touchScale ?? 1.0
  );
  const [touchOpacity, setTouchOpacity] = useState<number>(
    () => saveManager.getCurrentEnvelope().payload.settings.touchOpacity ?? 0.85
  );
  const [touchCameraSensitivity, setTouchCameraSensitivity] = useState<number>(
    () => saveManager.getCurrentEnvelope().payload.settings.touchCameraSensitivity ?? 1.1
  );

  // Modal states
  const [modal, setModal] = useState<
    'none' | 'menu' | 'trailer' | 'pause' | 'shop' | 'bag' | 'quests' | 'ach' | 'win' | 'ad' | 'monthly' | 'locations' | 'saves' | 'combos' | 'perks' | 'grimoire'
  >('menu');
  const modalRef = useRef(modal);
  modalRef.current = modal;
  const [shopInitialTab, setShopInitialTab] = useState<ShopTabId>('books');

  const [bagTab, setBagTab] = useState<string>('herbs');
  const [selectedBagItem, setSelectedBagItem] = useState<{ item: BagItem; category: string } | null>(null);

  // Game UI state
  const [save, setSave] = useState<GameSave>(() => loadSave());
  const [saveInfo, setSaveInfo] = useState<SaveInfo>(() => getSaveInfo());
  const [hp1, setHp1] = useState(100);
  const [hp1Max, setHp1Max] = useState(100);
  const [guard1, setGuard1] = useState(100);
  const [guard1Max, setGuard1Max] = useState(100);
  const [shield1Broken, setShield1Broken] = useState(false);
  const [shieldHealActive, setShieldHealActive] = useState(false);
  const [shieldHealCountdown, setShieldHealCountdown] = useState(0);
  const [stamina1, setStamina1] = useState(100);
  const [stamina1Max, setStamina1Max] = useState(100);
  const [staminaExhausted, setStaminaExhausted] = useState(false);
  const [potionHotSec, setPotionHotSec] = useState(0);
  const [hp2, setHp2] = useState(100);
  const [hp2Max, setHp2Max] = useState(100);
  const [guard2, setGuard2] = useState(0);
  const [guard2Max, setGuard2Max] = useState(0);
  const [mana, setMana] = useState(100);
  const [manaMax, setManaMax] = useState(100);
  const [ult, setUlt] = useState(0);
  const [ultMax, setUltMax] = useState(100);
  const [enemyPoison, setEnemyPoison] = useState(0);
  const [combo, setCombo] = useState(0);
  const [buffs, setBuffs] = useState<string[]>([]);
  const [enemyName, setEnemyName] = useState(() => t('hudEnemyDefault'));
  const [enemyStance, setEnemyStance] = useState('');
  const [killFeed, setKillFeed] = useState<Array<{ id: number; text: string; color: string }>>([]);
  const [toast, setToast] = useState<{ text: string; reward: number } | null>(null);
  const [winData, setWinData] = useState<{ winner: string; reward: number; evo: string; streak: string }>({
    winner: '',
    reward: 0,
    evo: '',
    streak: ''
  });
  const [battleAdClaimed, setBattleAdClaimed] = useState(false);
  const [hurtFlash, setHurtFlash] = useState(false);
  const [hitIndicator, setHitIndicator] = useState<{ id: number; angleDeg: number; source?: string; dmg?: number } | null>(null);
  const hitTimerRef = useRef<number | null>(null);
  const hurtTimerRef = useRef<number | null>(null);
  const [levelUpFlash, setLevelUpFlash] = useState(false);
  const autoDailyShownRef = useRef(false);
  const [adProgress, setAdProgress] = useState(0);
  const [adContext, setAdContext] = useState<'battle' | 'daily' | 'menu'>('battle');
  const adReturnModalRef = useRef<typeof modal>('win');
  const adIntervalRef = useRef<number | null>(null);
  const [pendingPurchasePack, setPendingPurchasePack] = useState<InAppPackDef | null>(null);
  const [battleTimer, setBattleTimer] = useState(14);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [showExtendedHud, setShowExtendedHud] = useState(false);
  const [gateUnlocked, setGateUnlocked] = useState(false);
  const gateUnlockedRef = useRef(false);
  gateUnlockedRef.current = gateUnlocked;
  const [castleStage, setCastleStage] = useState<number>(() => saveManager.loadGame().payload.permanent.castleStage || 1);
  const [gateOpenTriggered, setGateOpenTriggered] = useState(false);
  const [nearAltarGrimoire, setNearAltarGrimoire] = useState(false);
  const [grimoireBanner, setGrimoireBanner] = useState<{ firstTime: boolean } | null>(null);
  const [torchLit, setTorchLit] = useState(true);
  const [weaponStance, setWeaponStance] = useState<WeaponStance>('staff');
  const [riposteReady, setRiposteReady] = useState(false);
  const [comboStep, setComboStep] = useState<0 | 1 | 2>(0);
  const [nearbyLoot, setNearbyLoot] = useState<LootInteractTarget | null>(null);
  const [activeZoneId, setActiveZoneId] = useState<string>('circle_hall');
  const [npcDialogKey, setNpcDialogKey] = useState<NpcMageKey | null>(null);
  const npcDialogKeyRef = useRef<NpcMageKey | null>(null);
  npcDialogKeyRef.current = npcDialogKey;
  const [enlightenmentBanner, setEnlightenmentBanner] = useState<{ level: number } | null>(null);
  const enlightenmentTimerRef = useRef<number | null>(null);
  const [stageThought, setStageThought] = useState<{ stage: number; text: string; accent: string } | null>(null);
  const thoughtTimerRef = useRef<number | null>(null);
  const [graphicsQuality, setGraphicsQuality] = useState<QualityPreference>(() => loadQualityPreference());
  const [touchDetected, setTouchDetected] = useState<boolean>(() =>
    typeof window !== 'undefined' && (window.innerWidth < 1024 || detectIsMobileOrTouch())
  );
  const isTouchOrCompact =
    touchControlsMode === 'on' || (touchControlsMode === 'auto' && touchDetected);

  // Loading Screen & Error Recovery state shown until 3D/2D initialization finishes
  const [loadingProgress, setLoadingProgress] = useState(10);
  const [loadingStage, setLoadingStage] = useState(() => t('loadingStageDefault'));
  const [loadingError, setLoadingError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingFadingOut, setIsLoadingFadingOut] = useState(false);
  const [initAttempt, setInitAttempt] = useState(0);

  useEffect(() => {
    const tId = setInterval(() => {
      setBattleTimer(t => t + 1);
    }, 1000);
    return () => clearInterval(tId);
  }, []);

  // Adaptive Dark Battle Music with War Drums during active combat
  useEffect(() => {
    if (modal === 'none' && Sound.on) {
      Sound.startBattleMusic();
    } else {
      Sound.stopBattleMusic();
    }
    return () => Sound.stopBattleMusic();
  }, [modal]);

  const refreshSaveInfo = useCallback(() => {
    setSaveInfo(getSaveInfo());
  }, []);

  const persistCurrentState = useCallback(
    (reason: string, forceProgress = false) => {
      const eng = engineRef.current;
      if (!eng) return null;
      const shouldClearSession = reason === 'battle_end' || reason === 'new_game' || !eng.running;
      const checkpoint = shouldClearSession ? null : eng.exportSessionCheckpoint(viewModeRef.current);
      const currentMode: 'menu' | '3d' | '2d' =
        modalRef.current === 'menu' ? 'menu' : viewModeRef.current;

      const env = saveManager.saveGame(reason, {
        permanent: eng.save,
        session: checkpoint,
        currentMode,
        settings: {
          viewMode: viewModeRef.current
        },
        forceProgress
      });
      refreshSaveInfo();
      return env;
    },
    [refreshSaveInfo]
  );

  // Sync state from engine
  const refreshUI = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    setSave({ ...eng.save });
    refreshSaveInfo();
    if (eng.p1) {
      setHp1(Math.max(0, Math.round(eng.p1.hp)));
      setHp1Max(eng.p1.maxHp);
      setGuard1(Math.max(0, Math.round(eng.p1.guardHp ?? eng.p1.maxGuardHp ?? 100)));
      setGuard1Max(Math.max(1, Math.round(eng.p1.maxGuardHp ?? 100)));
      const isBroken = (eng.p1.shieldBrokenT || 0) > 0;
      const isBlocking = Boolean(eng.p1.blocking);
      const bTicks = eng.p1.blockTimer || 0;
      setShield1Broken(isBroken);
      if (isBlocking && !isBroken) {
        setShieldHealActive(bTicks >= 900);
        setShieldHealCountdown(bTicks >= 900 ? 0 : Math.max(1, Math.ceil((900 - bTicks) / 60)));
      } else {
        setShieldHealActive(false);
        setShieldHealCountdown(0);
      }
      setPotionHotSec((eng.p1.potionHoTT || 0) > 0 ? Math.max(1, Math.ceil((eng.p1.potionHoTT || 0) / 60)) : 0);
      setStamina1(Math.max(0, Math.round(eng.p1.stamina ?? eng.p1.maxStamina ?? 100)));
      setStamina1Max(Math.max(1, Math.round(eng.p1.maxStamina ?? 100)));
      setStaminaExhausted((eng.p1.exhaustedT || 0) > 0);
      setRiposteReady((eng.p1.riposteWindowT || 0) > 0);
      setComboStep((eng.p1.meleeComboStep || 0) as 0 | 1 | 2);
    }
    setWeaponStance(eng.weaponStance);
    setNearbyLoot(eng.nearbyLootTarget ? { ...eng.nearbyLootTarget } : null);
    setActiveZoneId(eng.activeZoneId || 'circle_hall');
    setCastleStage(eng.castleStage || 1);
    setGateOpenTriggered(Boolean(eng.gateOpenTriggered));
    if (eng.p2) {
      if (eng.p2.waitingInAmbush) {
        const activeGuard = eng.enemyMinions[0];
        const waveStep = Math.min(eng.totalGuardsCount || 1, (eng.defeatedGuardsCount || 0) + 1);
        if (activeGuard) {
          const guardLabel = eng.getSkeletonLabel(activeGuard.type).toUpperCase();
          setHp2(Math.max(0, Math.round(activeGuard.hp)));
          setHp2Max(Math.max(1, activeGuard.maxHp));
          setGuard2(Math.max(0, Math.round(activeGuard.guardHp || 0)));
          setGuard2Max(Math.max(0, Math.round(activeGuard.maxGuardHp || 0)));
          setEnemyPoison(0);
          setEnemyName(t('hudWaveBanner', { wave: waveStep, total: eng.totalGuardsCount, name: guardLabel }));
          setEnemyStance(
            activeGuard.staggerT > 0
              ? t('stanceBroken')
              : (activeGuard.healChannelT || 0) > 0
                ? t('stanceHealing')
                : activeGuard.aiTacticState === 'resupplying'
                  ? t('stanceResupply')
                  : (activeGuard.reloadT || 0) > 0
                    ? t('stanceReload')
                    : (activeGuard.repulseTelegraphT || 0) > 0
                      ? t('stanceWave')
                      : (activeGuard.precastTelegraphT || 0) > 0
                        ? t('stanceCharge')
                        : activeGuard.aiTacticState === 'seeking_cover'
                          ? t('stanceCover')
                          : activeGuard.aiTacticState === 'retreating'
                            ? t('stanceRetreat')
                            : activeGuard.aiTacticState === 'in_cover' || activeGuard.aiTacticState === 'peeking'
                              ? t('stanceAmbush')
                              : activeGuard.blockingT > 0
                                ? t('stanceBlock')
                                : ''
          );
        } else {
          setHp2(0);
          setHp2Max(1);
          setGuard2(0);
          setGuard2Max(0);
          setEnemyPoison(0);
          setEnemyName(eng.activeGuardName || t('hudEnemyAmbush'));
          setEnemyStance('');
        }
      } else {
        setHp2(Math.max(0, Math.round(eng.p2.hp)));
        setHp2Max(eng.p2.maxHp);
        setGuard2(Math.max(0, Math.round(eng.p2.guardHp || 0)));
        setGuard2Max(Math.max(0, Math.round(eng.p2.maxGuardHp || 0)));
        setEnemyPoison(eng.p2.poison || 0);
        if (eng.currentBossName) {
          setEnemyName(eng.currentBossName);
        } else if (eng.currentEnemyTypeName) {
          setEnemyName(eng.currentEnemyTypeName);
        }
        setEnemyStance(
          (eng.p2.staggerT || 0) > 0
            ? t('stanceBroken')
            : (eng.p2.healChannelT || 0) > 0
              ? t('stanceHealing')
              : (eng.p2.repulseTelegraphT || 0) > 0
                ? t('stanceWave')
                : (eng.p2.precastTelegraphT || 0) > 0
                  ? t('stanceCharge')
                  : eng.p2.aiTacticState === 'seeking_cover'
                    ? t('stanceCover')
                    : eng.p2.aiTacticState === 'retreating'
                      ? t('stanceRetreat')
                      : eng.p2.aiTacticState === 'in_cover' || eng.p2.aiTacticState === 'peeking'
                        ? t('stanceAmbush')
                        : eng.p2.blocking
                          ? t('stanceBlock')
                          : ''
        );
      }
    }
    setMana(Math.round(eng.mana));
    setManaMax(eng.manaMax);
    setUlt(Math.round(eng.ult));
    setUltMax(eng.ultMax);
    setCombo(eng.combo);

    // Buffs
    const curLang = getCurrentLanguage();
    const secUnit = curLang === 'zh' ? '秒' : curLang === 'en' ? 's' : 'с';
    const bList: string[] = [];
    if (eng.p1 && (eng.p1.potionHoTT || 0) > 0) bList.push(t('hudRegenShort', { sec: Math.ceil((eng.p1.potionHoTT || 0) / 60) }));
    if (eng.p1 && eng.p1.buffSpeed > 0) bList.push(`⚡ ${Math.ceil(eng.p1.buffSpeed / 60)}${secUnit}`);
    if (eng.p1 && eng.p1.buffInvul > 0) bList.push(`🛡 ${Math.ceil(eng.p1.buffInvul / 60)}${secUnit}`);
    if (eng.p1 && eng.p1.counterWindow && eng.p1.counterWindow > 0) bList.push(t('buffCounter'));
    if (eng.p1 && eng.p1.poison > 0) bList.push(t('buffPoison', { val: eng.p1.poison }));
    if (eng.p2 && !eng.p2.waitingInAmbush && eng.p2.shocked && eng.p2.shocked > 0) {
      bList.push(t('buffVulnerable', { sec: Math.ceil(eng.p2.shocked / 60) }));
    }
    if (eng.hasDoubleWand) bList.push(t('buffDoubleSalvo', { sec: Math.ceil(eng.doubleWandT / 60) }));
    if (eng.isBossFight && !eng.p2?.waitingInAmbush) bList.push(t('buffBossPhase', { phase: eng.p2?.phaseNum || 1 }));
    if (eng.combo >= 5) bList.push(t('buffCombo', { mult: eng.getComboMult().toFixed(1) }));
    setBuffs(bList);
    setNearAltarGrimoire(Boolean(eng.nearAltarGrimoire && !eng.altarGrimoireClaimedThisBattle));
    setTorchLit(eng.playerTorchLit);
  }, [refreshSaveInfo]);

  // Forward SaveManager events to PlayGameFree parent when embedded
  useEffect(() => {
    return saveManager.onSaveEvent((ev) => {
      if (ev.status === 'saving') {
        emitSaveStatus('saving', { reason: ev.reason });
      } else if (ev.status === 'saved') {
        emitSaveStatus('saved', { reason: ev.reason, updatedAt: ev.updatedAt });
        emitSaveCompleted(ev.reason, ev.updatedAt);
      } else if (ev.status === 'error') {
        emitSaveStatus('error', { reason: ev.reason, error: ev.error });
      }
    });
  }, []);

  // Initialize engine, async staged 3D scene & single guarded game loop
  useEffect(() => {
    if (!cvsRef.current) return;
    let disposed = false;
    let fadeTimer: number | undefined;

    if (rafIdRef.current) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = 0;
    }

    const envelope = saveManager.loadGame();
    const initialSave = envelope.payload.permanent;
    resetQuestsIfNeeded(initialSave);

    setLoadingError(null);
    setIsLoading(true);
    setIsLoadingFadingOut(false);
    setLoadingProgress(10);
    setLoadingStage(t('loadingStageProfile'));
    emitGameLoading(10, t('loadingStageProfile'));

    let eng: GameEngine;
    try {
      eng = new GameEngine(cvsRef.current, initialSave);
    } catch {
      setLoadingError(t('loadingErrorEngine'));
      emitSaveStatus('error', { error: 'Engine init failed' });
      return;
    }
    engineRef.current = eng;

    eng.onSignificantSave = (reason: string) => {
      persistCurrentState(reason, true);
    };

    const finishLoadingAndPrepareDaily = () => {
      if (disposed) return;
      const unclaimedDaily = canClaimDailyToday(initialSave.dailyRewards);
      setLoadingProgress(100);
      setLoadingStage(t('loadingStageReady'));
      emitGameLoading(100, t('loadingStageReady'));
      emitGameReady({ saveAvailable: hasSavedGame(), info: getSaveInfo(), lang: getCurrentLanguage() });
      setIsLoadingFadingOut(true);
      refreshSaveInfo();
      fadeTimer = window.setTimeout(() => {
        if (disposed) return;
        setIsLoading(false);
        if (unclaimedDaily && !autoDailyShownRef.current && modalRef.current === 'menu') {
          autoDailyShownRef.current = true;
          setModal('monthly');
        }
      }, 220);
    };

    // Asynchronous staged 3D Battle Scene load (with graceful 2D fallback or Retry error screen)
    const init3DScene = async () => {
      if (!threeCvsRef.current) {
        setViewMode('2d');
        finishLoadingAndPrepareDaily();
        return;
      }
      if (threeSceneRef.current) {
        threeSceneRef.current.dispose();
        threeSceneRef.current = null;
      }
      try {
        setLoadingProgress(15);
        emitGameLoading(15, t('loadingStage3d'));
        const { ThreeBattleScene: ThreeSceneCtor } = await import('./game/threeBattleScene');
        if (disposed || !threeCvsRef.current) return;

        const threeScene = new ThreeSceneCtor(threeCvsRef.current, initialSave, { deferInit: true });
        threeScene.mouseSensitivity = mouseSensitivity;
        threeScene.touchCameraSensitivity = touchCameraSensitivity;
        threeScene.cameraMode = cameraMode;
        threeScene.setMenuVista(true);
        threeScene.onContextLost = () => {
          if (disposed) return;
          if (eng.running && !eng.paused) {
            eng.paused = true;
            setModal('pause');
          }
          persistCurrentState('webgl_context_lost');
          setViewMode('2d');
          eng.is3DMode = false;
          setToast({ text: t('toastWebglLost'), reward: 0 });
          window.setTimeout(() => setToast(null), 4000);
        };
        threeScene.onContextRestored = () => {
          if (disposed) return;
          threeScene.resize(window.innerWidth, window.innerHeight);
        };
        threeScene.onShoot = (aimDir, origin3d) => {
          if (eng.running && !eng.paused) {
            eng.doShoot(aimDir, origin3d);
            refreshUI();
          }
        };
        threeScene.onBlock = (blocking: boolean) => {
          if (eng.running && !eng.paused) {
            eng.keys.block = blocking;
            refreshUI();
          }
        };
        threeScene.onMelee = () => {
          if (eng.running && !eng.paused) {
            eng.doPlayerMelee();
            refreshUI();
          }
        };
        eng.onMeleeBreakProps = (px, pz, fwdX, fwdZ, reach, dmgMult) =>
          threeScene.breakPropsInMeleeCone(eng, px, pz, fwdX, fwdZ, reach, dmgMult);
        threeSceneRef.current = threeScene;

        await threeScene.initAsync(initialSave, (progress, stage) => {
          if (!disposed) {
            const safeProg = Math.min(99, Math.max(15, progress));
            setLoadingProgress(safeProg);
            setLoadingStage(stage);
            emitGameLoading(safeProg, stage);
          }
        });
        if (disposed) return;

        threeScene.resize(window.innerWidth, window.innerHeight);
        threeScene.setPlayerTorchLit(eng.playerTorchLit);
        setTorchLit(eng.playerTorchLit);
        setGraphicsQuality(threeScene.getQualityPreference());
        finishLoadingAndPrepareDaily();
      } catch (err) {
        console.warn('3D initialization fallback to 2D:', err);
        if (!disposed) {
          if (!cvsRef.current) {
            setLoadingError(t('loadingErrorFallback'));
            return;
          }
          setViewMode('2d');
          eng.is3DMode = false;
          finishLoadingAndPrepareDaily();
        }
      }
    };

    init3DScene();

    eng.onStateChange = refreshUI;
    eng.onGateTriggered = () => {
      threeSceneRef.current?.openCastleGate(true);
      setGateOpenTriggered(true);
      refreshUI();
    };
    eng.onStageChange = (stage: number) => {
      threeSceneRef.current?.rebuildStage(stage, eng.save);
      setCastleStage(stage);
      setGateOpenTriggered(Boolean(eng.gateOpenTriggered));
      refreshUI();
    };
    eng.onStageThought = (payload: { stage: number; text: string; accent: string }) => {
      setStageThought(payload);
      if (thoughtTimerRef.current) window.clearTimeout(thoughtTimerRef.current);
      thoughtTimerRef.current = window.setTimeout(() => setStageThought(null), 6500);
    };
    eng.onKillFeed = (text, color) => {
      setKillFeed(prev => [...prev.slice(-3), { id: Date.now() + Math.random(), text, color }]);
    };
    eng.onAchievement = ach => {
      const locAch = getAchievementInfo(ach.id, langRef.current);
      setToast({ text: locAch.name || ach.name, reward: ach.reward });
      setTimeout(() => setToast(null), 3500);
    };
    eng.onGameOver = (winner, reward, evo, streak) => {
      setStageThought(null);
      setBattleAdClaimed(false);
      setWinData({ winner, reward, evo, streak });
      emitGameCompleted(winner, { reward, totalWins: eng.save.totalWins });
      if (winner === 'player') {
        setGateUnlocked(true);
        if (threeSceneRef.current && viewModeRef.current === '3d') {
          threeSceneRef.current.openCastleGate(true);
          Sound.gateOpen();
          threeSceneRef.current.onGateEnter = () => {
            Sound.portalEnter();
            setGateUnlocked(false);
            setModal('win');
          };
        } else {
          setTimeout(() => setModal('win'), 1200);
        }
      } else {
        setTimeout(() => setModal('win'), 900);
      }
    };
    eng.onHurtFlash = info => {
      setHurtFlash(true);
      if (hurtTimerRef.current) window.clearTimeout(hurtTimerRef.current);
      hurtTimerRef.current = window.setTimeout(() => setHurtFlash(false), 220);

      if (info && typeof info.angleDeg === 'number' && !Number.isNaN(info.angleDeg)) {
        setHitIndicator({
          id: Date.now() + Math.random(),
          angleDeg: info.angleDeg,
          source: info.source,
          dmg: info.dmg
        });
        if (hitTimerRef.current) window.clearTimeout(hitTimerRef.current);
        hitTimerRef.current = window.setTimeout(() => setHitIndicator(null), 850);
      }
    };
    eng.onCameraRecoil = (kind, intensity, dirRight) => {
      threeSceneRef.current?.triggerCameraRecoil(kind, intensity, dirRight);
    };
    eng.onLevelUpFlash = () => {
      setLevelUpFlash(true);
      setTimeout(() => setLevelUpFlash(false), 250);
    };
    eng.onEnlightenment = (lvl: number) => {
      setEnlightenmentBanner({ level: lvl });
      if (enlightenmentTimerRef.current) window.clearTimeout(enlightenmentTimerRef.current);
      enlightenmentTimerRef.current = window.setTimeout(() => setEnlightenmentBanner(null), 3600);
    };
    eng.onOpenNpcDialog = (npcKey: NpcMageKey) => {
      if (document.pointerLockElement) {
        try {
          document.exitPointerLock?.();
        } catch {}
      }
      eng.keys.left = false;
      eng.keys.right = false;
      eng.keys.turnLeft = false;
      eng.keys.turnRight = false;
      eng.keys.forward = false;
      eng.keys.backward = false;
      eng.keys.duck = false;
      eng.keys.block = false;
      eng.keys.jump = false;
      eng.keys.shift = false;
      eng.keys.analogMoveX = 0;
      eng.keys.analogMoveY = 0;
      eng.keys.analogSprint = false;
      eng.paused = true;
      setNpcDialogKey(npcKey);
    };
    eng.onGrimoireClaimed = (firstTime: boolean) => {
      setGrimoireBanner({ firstTime });
      setTimeout(() => setGrimoireBanner(null), 4500);
    };

    let lastT = performance.now();
    let acc = 0;
    const STEP = 1000 / 60;

    const loop = (now: number) => {
      if (disposed) return;
      rafIdRef.current = requestAnimationFrame(loop);
      const dt = now - lastT;
      lastT = now;
      const safeDt = Math.min(Math.max(0, dt), 50);
      acc += safeDt;

      let steps = 0;
      while (acc >= STEP && steps < 3) {
        if (eng.running && !eng.paused) {
          eng.update(STEP);
        } else if (!eng.running) {
          eng.updatePeaceful(STEP);
        }
        acc -= STEP;
        steps++;
      }
      if (acc > STEP * 2) acc = 0;

      if (modalRef.current !== 'trailer') {
        if (viewModeRef.current === '2d') {
          eng.render();
        }
        if (threeSceneRef.current && viewModeRef.current === '3d') {
          threeSceneRef.current.syncFromEngine(eng);
        }
      }
    };

    rafIdRef.current = requestAnimationFrame(loop);

    const handleResize = () => {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      setTouchDetected(w < 1024 || detectIsMobileOrTouch());
      eng.fitCanvas();
      if (threeCvsRef.current && threeSceneRef.current) {
        threeSceneRef.current.resize(w, h);
      }
    };
    const handleFirstTouchPointer = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        setTouchDetected(true);
      }
    };
    window.addEventListener('resize', handleResize);
    window.addEventListener('pointerdown', handleFirstTouchPointer, { passive: true });
    handleResize();

    return () => {
      disposed = true;
      if (fadeTimer !== undefined) window.clearTimeout(fadeTimer);
      if (adIntervalRef.current !== null) {
        window.clearInterval(adIntervalRef.current);
        adIntervalRef.current = null;
      }
      if (thoughtTimerRef.current !== null) {
        window.clearTimeout(thoughtTimerRef.current);
        thoughtTimerRef.current = null;
      }
      if (rafIdRef.current) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = 0;
      }
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointerdown', handleFirstTouchPointer);
      threeSceneRef.current?.dispose();
      threeSceneRef.current = null;
    };
  }, [initAttempt, persistCurrentState, refreshSaveInfo, refreshUI]);

  useEffect(() => {
    if (threeSceneRef.current) {
      threeSceneRef.current.cameraMode = cameraMode;
      threeSceneRef.current.cameraControl.hasPointerPos = false;
      if (cameraMode !== 'first_person' && document.pointerLockElement) {
        try {
          document.exitPointerLock?.();
        } catch {}
      }
    }
  }, [cameraMode]);

  useEffect(() => {
    if (threeSceneRef.current) {
      threeSceneRef.current.mouseSensitivity = mouseSensitivity;
      threeSceneRef.current.touchCameraSensitivity = touchCameraSensitivity;
    }
    saveManager.saveGame('settings_touch_sensitivity', {
      settings: {
        mouseSensitivity,
        touchControlsMode,
        touchControlsManual: touchControlsManualRef.current,
        touchScale,
        touchOpacity,
        touchCameraSensitivity
      }
    });
  }, [mouseSensitivity, touchControlsMode, touchScale, touchOpacity, touchCameraSensitivity]);

  useEffect(() => {
    const onLockChange = () => {
      setIsPointerLocked(document.pointerLockElement === threeCvsRef.current);
    };
    document.addEventListener('pointerlockchange', onLockChange);
    return () => document.removeEventListener('pointerlockchange', onLockChange);
  }, []);

  useEffect(() => {
    if (threeSceneRef.current) {
      threeSceneRef.current.setMenuVista(modal === 'menu');
    }
    if (modal === 'menu' || modal === 'win') {
      setStageThought(null);
    }
  }, [modal]);

  const handleUpdateSave = useCallback((updater: (s: GameSave) => void) => {
    const eng = engineRef.current;
    if (eng) {
      updater(eng.save);
      persistCurrentState('ui_update', true);
      setSave({ ...eng.save });
      refreshUI();
    }
  }, [persistCurrentState, refreshUI]);

  const handleSelectSpell = useCallback((spellKey: string) => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.selectSpell(spellKey);
    setSave({ ...eng.save });
    refreshUI();
  }, [refreshUI]);

  const handleChangeLanguage = useCallback(
    (nextLang: GameLanguage, manual = true) => {
      const applied = setCurrentLanguage(nextLang);
      const eng = engineRef.current;
      saveManager.saveGame('language_change', {
        ...(eng ? { permanent: eng.save } : {}),
        settings: {
          language: applied,
          languageManual: manual
        }
      });
      eng?.refreshLocalizedLabels();
      refreshSaveInfo();
      refreshUI();
      emitGameLanguageChanged(applied);
    },
    [refreshSaveInfo, refreshUI]
  );

  useEffect(() => {
    engineRef.current?.refreshLocalizedLabels();
    refreshUI();
  }, [lang, refreshUI]);

  const handleQuickSave = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    const slot = saveToNewNamedSlot(eng.save);
    persistCurrentState('manual_slot', true);
    refreshSaveInfo();
    Sound.coin();
    setToast({ text: t('quickSaveToast', { name: slot.saveName }), reward: 0 });
    setTimeout(() => setToast(null), 3000);
  }, [persistCurrentState, refreshSaveInfo]);

  const handleToggleTorch = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    const next = eng.togglePlayerTorch();
    threeSceneRef.current?.setPlayerTorchLit(next);
    Sound.torchToggle(next);
    setTorchLit(next);
  }, []);

  const handleChangeQuality = useCallback((pref: QualityPreference) => {
    setGraphicsQuality(pref);
    threeSceneRef.current?.setGraphicsQuality(pref);
    Sound.coin();
  }, []);

  const openGrimoireReader = useCallback(() => {
    const eng = engineRef.current;
    if (!eng || !eng.running || eng.altarGrimoireClaimedThisBattle) return;
    if (document.pointerLockElement) {
      try {
        document.exitPointerLock?.();
      } catch {}
    }
    eng.keys.left = false;
    eng.keys.right = false;
    eng.keys.turnLeft = false;
    eng.keys.turnRight = false;
    eng.keys.forward = false;
    eng.keys.backward = false;
    eng.keys.duck = false;
    eng.keys.block = false;
    eng.keys.jump = false;
    eng.keys.shift = false;
    eng.keys.analogMoveX = 0;
    eng.keys.analogMoveY = 0;
    eng.keys.analogSprint = false;
    eng.paused = true;
    Sound.bookOpen();
    setModal('grimoire');
  }, []);

  const closeGrimoireReader = useCallback(
    (claim: boolean) => {
      const eng = engineRef.current;
      setModal('none');
      if (eng) {
        eng.paused = false;
        if (claim) {
          eng.claimAltarGrimoire();
        }
      }
      refreshUI();
    },
    [refreshUI]
  );

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const eng = engineRef.current;
      if (!eng) return;
      Sound.init();

      if (npcDialogKeyRef.current !== null) {
        if (e.code === 'Escape') {
          e.preventDefault();
          setNpcDialogKey(null);
          if (modalRef.current === 'none') {
            eng.paused = false;
          }
          refreshUI();
        }
        return;
      }

      if (modalRef.current === 'grimoire' || modalRef.current === 'menu' || modalRef.current === 'trailer') {
        return;
      }

      if (e.code === 'F5' || (e.ctrlKey && e.code === 'KeyS')) {
        e.preventDefault();
        handleQuickSave();
        return;
      }

      if (e.code === 'Escape') {
        e.preventDefault();
        const cur = modalRef.current;
        if (cur === 'none') {
          eng.paused = true;
          setModal('pause');
          persistCurrentState('pause');
        } else if (cur === 'pause') {
          eng.paused = false;
          setModal('none');
        } else if (eng.running) {
          eng.paused = true;
          setModal('pause');
          persistCurrentState('pause');
        }
        return;
      }

      if (e.code === 'KeyB' && !e.repeat) {
        e.preventDefault();
        setModal(m => (m === 'bag' ? (eng.running && eng.paused ? 'pause' : eng.running ? 'none' : 'menu') : 'bag'));
        return;
      }

      if ((e.code === 'KeyH' || e.code === 'Tab') && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const activeTag = document.activeElement?.tagName;
        if (activeTag !== 'INPUT' && activeTag !== 'TEXTAREA' && activeTag !== 'SELECT') {
          if (modalRef.current === 'none' && eng.running) {
            e.preventDefault();
            setShowExtendedHud(prev => !prev);
            Sound.coin();
            return;
          }
        }
      }

      if (e.code === 'KeyL' && !e.repeat) {
        e.preventDefault();
        if (threeSceneRef.current) {
          threeSceneRef.current.targetLock = !threeSceneRef.current.targetLock;
          setTargetLock(threeSceneRef.current.targetLock);
          Sound.coin();
          const pPos = threeSceneRef.current.playerRig?.root.position;
          if (pPos) {
            threeSceneRef.current.spawnFloatingText(
              threeSceneRef.current.targetLock ? t('targetLockOnFloat') : t('targetLockOffFloat'),
              pPos,
              threeSceneRef.current.targetLock ? '#fbbf24' : '#94a3b8'
            );
          }
        }
        return;
      }

      if (e.code === 'KeyA') {
        eng.keys.left = true;
      } else if (e.code === 'KeyD') {
        eng.keys.right = true;
      } else if (e.code === 'ArrowLeft') {
        if (viewModeRef.current === '3d') {
          e.preventDefault();
          eng.keys.turnLeft = true;
        } else {
          eng.keys.left = true;
        }
      } else if (e.code === 'ArrowRight') {
        if (viewModeRef.current === '3d') {
          e.preventDefault();
          eng.keys.turnRight = true;
        } else {
          eng.keys.right = true;
        }
      } else if (e.code === 'KeyW' || e.code === 'ArrowUp') {
        eng.keys.forward = true;
        if (viewMode === '2d' && !e.repeat) eng.doJump();
      } else if (e.code === 'KeyS' || e.code === 'ArrowDown') {
        eng.keys.backward = true;
        if (viewMode === '2d') eng.keys.duck = true;
      } else if (e.code === 'Space') {
        e.preventDefault();
        eng.keys.jump = true;
        if (!e.repeat) eng.doJump();
      } else if (e.code === 'KeyC') {
        eng.keys.duck = true;
      } else if (e.code === 'KeyF' && !e.repeat) {
        handleToggleTorch();
      } else if (e.code === 'KeyT' && !e.repeat) {
        eng.toggleWeaponStance();
        refreshUI();
      } else if (e.code === 'KeyE') {
        if (gateUnlockedRef.current) {
          e.preventDefault();
          Sound.portalEnter();
          setGateUnlocked(false);
          setModal('win');
          return;
        }
        if (eng.nearAltarGrimoire && !eng.altarGrimoireClaimedThisBattle && !e.repeat) {
          e.preventDefault();
          openGrimoireReader();
          return;
        }
        if (!e.repeat && eng.tryLootNearby()) {
          e.preventDefault();
          refreshUI();
          return;
        }
        eng.keys.block = true;
      } else if (e.code.startsWith('Shift')) {
        eng.keys.shift = true;
        if (viewMode === '3d' && eng.p1 && eng.running && !eng.paused && !e.repeat && threeSceneRef.current) {
          threeSceneRef.current.triggerDash(eng);
        }
      } else if ((e.code === 'KeyR' || e.code === 'KeyQ') && !e.repeat) {
        eng.doUltimate();
        refreshUI();
      } else if (e.code === 'Digit1') {
        eng.usePotion(1);
      } else if (e.code === 'Digit2') {
        eng.usePotion(2);
      } else if (e.code === 'Digit3') {
        eng.usePotion(3);
      } else if (e.code === 'Digit4') {
        handleSelectSpell('fire');
      } else if (e.code === 'Digit5') {
        handleSelectSpell('ice');
      } else if (e.code === 'Digit6') {
        handleSelectSpell('lightning');
      } else if (e.code === 'Digit7' && !e.repeat) {
        eng.useElementalScroll('fire');
        refreshUI();
      } else if (e.code === 'Digit8' && !e.repeat) {
        eng.useElementalScroll('lightning');
        refreshUI();
      } else if (e.code === 'Digit9' && !e.repeat) {
        eng.useElementalScroll('necromancy');
        refreshUI();
      } else if (e.code === 'KeyZ') {
        eng.cycleSpell(-1);
        setSave({ ...eng.save });
        refreshUI();
      } else if (e.code === 'KeyX') {
        eng.cycleSpell(1);
        setSave({ ...eng.save });
        refreshUI();
      } else if (e.code === 'KeyG' && !e.repeat) {
        eng.doPlayerMelee();
        refreshUI();
      } else if (e.code === 'KeyV' && !e.repeat) {
        setCameraMode((prev) => (prev === 'first_person' ? 'free' : 'first_person'));
        Sound.coin();
      } else if (e.code === 'KeyP' && !e.repeat) {
        setModal((m) => (m === 'perks' ? 'none' : 'perks'));
        Sound.coin();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const eng = engineRef.current;
      if (!eng) return;
      if (e.code === 'KeyA') eng.keys.left = false;
      if (e.code === 'KeyD') eng.keys.right = false;
      if (e.code === 'ArrowLeft') {
        eng.keys.turnLeft = false;
        eng.keys.left = false;
      }
      if (e.code === 'ArrowRight') {
        eng.keys.turnRight = false;
        eng.keys.right = false;
      }
      if (e.code === 'KeyW' || e.code === 'ArrowUp') eng.keys.forward = false;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') {
        eng.keys.backward = false;
        eng.keys.duck = false;
      }
      if (e.code === 'KeyC') eng.keys.duck = false;
      if (e.code === 'KeyE') eng.keys.block = false;
      if (e.code.startsWith('Shift')) eng.keys.shift = false;
      if (e.code === 'Space') eng.keys.jump = false;
    };

    const handleBlur = () => {
      const eng = engineRef.current;
      if (!eng) return;
      eng.keys.left = false;
      eng.keys.right = false;
      eng.keys.turnLeft = false;
      eng.keys.turnRight = false;
      eng.keys.forward = false;
      eng.keys.backward = false;
      eng.keys.duck = false;
      eng.keys.block = false;
      eng.keys.jump = false;
      eng.keys.shift = false;
      eng.keys.analogMoveX = 0;
      eng.keys.analogMoveY = 0;
      eng.keys.analogSprint = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [handleToggleTorch]);

  const syncHudAfterBattleInit = useCallback(
    (eng: GameEngine, mode: 'continue' | 'new_game' | 'play') => {
      setShowExtendedHud(false);
      setNpcDialogKey(null);
      eng.is3DMode = viewModeRef.current === '3d';
      if (eng.p2?.waitingInAmbush) {
        if (eng.encounterStage === 'guards' && eng.totalGuardsCount > 0) {
          const wave = Math.min(eng.totalGuardsCount, eng.defeatedGuardsCount + 1);
          setEnemyName(t('hudWaveShort', { cur: wave, total: eng.totalGuardsCount }));
        } else {
          setEnemyName(t('hudEnemyAmbush'));
        }
      } else {
        setEnemyName(eng.isBossFight ? eng.currentBossName || t('hudEnemyBoss') : eng.currentEnemyTypeName || t('hudEnemyDefault'));
      }
      refreshUI();
      emitGameStarted(mode, {
        location: eng.save.selectedLocation,
        viewMode: viewModeRef.current
      });
    },
    [refreshUI]
  );

  const handleStartBattle = useCallback(() => {
    Sound.init();
    const eng = engineRef.current;
    if (!eng) return;

    setGateUnlocked(false);
    setGateOpenTriggered(false);
    if (threeSceneRef.current) {
      threeSceneRef.current.openCastleGate(false);
      threeSceneRef.current.setMenuVista(false);
    }
    setModal('none');
    eng.startGame();
    threeSceneRef.current?.rebuildStage(eng.castleStage, eng.save);
    persistCurrentState('battle_start', true);
    syncHudAfterBattleInit(eng, 'play');
  }, [persistCurrentState, syncHudAfterBattleInit]);

  const handleContinueGame = useCallback(() => {
    Sound.init();
    const eng = engineRef.current;
    if (!eng) return;

    const env = saveManager.loadGame();
    eng.save = env.payload.permanent;
    const cp = env.payload.session;

    setGateUnlocked(false);
    setGateOpenTriggered(false);
    if (threeSceneRef.current) {
      threeSceneRef.current.openCastleGate(false);
      threeSceneRef.current.setMenuVista(false);
    }

    if (cp && cp.active && eng.restoreSessionCheckpoint(cp)) {
      if (cp.viewMode === '2d' || cp.viewMode === '3d') {
        setViewMode(cp.viewMode);
        eng.is3DMode = cp.viewMode === '3d';
      }
      threeSceneRef.current?.rebuildStage(eng.castleStage, eng.save);
      if (eng.gateOpenTriggered) {
        threeSceneRef.current?.openCastleGate(true);
      }
      threeSceneRef.current?.setPlayerTorchLit(eng.playerTorchLit);
      setModal('none');
      persistCurrentState('continue_resume', true);
      syncHudAfterBattleInit(eng, 'continue');
      return;
    }

    setModal('none');
    eng.startGame();
    threeSceneRef.current?.rebuildStage(eng.castleStage, eng.save);
    persistCurrentState('continue_hub', true);
    syncHudAfterBattleInit(eng, 'continue');
  }, [persistCurrentState, syncHudAfterBattleInit]);

  const startNewGameStage1 = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;

    // Resets only current session checkpoint; preserves all permanent upgrades, coins, skins & achievements
    const updated = startNewGameSave(eng.save);
    eng.save = updated.payload.permanent;
    eng.save.castleStage = 1;

    setGateUnlocked(false);
    setGateOpenTriggered(false);
    if (threeSceneRef.current) {
      threeSceneRef.current.openCastleGate(false);
      threeSceneRef.current.setMenuVista(false);
    }
    setModal('none');
    eng.startGame(1);
    threeSceneRef.current?.rebuildStage(1, eng.save);
    persistCurrentState('new_game', true);
    syncHudAfterBattleInit(eng, 'new_game');
  }, [persistCurrentState, syncHudAfterBattleInit]);

  const handleNewGame = useCallback(() => {
    Sound.init();
    prepareTrailerAudioContext();
    const eng = engineRef.current;
    if (!eng) return;

    if (threeSceneRef.current) {
      threeSceneRef.current.setMenuVista(false);
    }
    setModal('trailer');
  }, []);

  const handleEnterFreeWorld = useCallback(() => {
    Sound.init();
    const eng = engineRef.current;
    if (!eng) return;

    setGateUnlocked(false);
    setGateOpenTriggered(false);
    if (threeSceneRef.current) {
      threeSceneRef.current.openCastleGate(false);
      threeSceneRef.current.setMenuVista(false);
    }
    setModal('none');
    eng.startGame(5);
    threeSceneRef.current?.rebuildStage(5, eng.save);
    persistCurrentState('enter_free_world', true);
    syncHudAfterBattleInit(eng, 'play');
  }, [persistCurrentState, syncHudAfterBattleInit]);

  const grantInAppPack = useCallback(
    (packId: string) => {
      const eng = engineRef.current;
      const pack = IN_APP_PACKS.find(p => p.id === packId);
      if (!eng || !pack) return;
      if (pack.oneTime && eng.save.monetization?.starterBundleClaimed) return;

      const totalCoins = pack.coins + (pack.bonusCoins || 0);
      eng.save.coins += totalCoins;
      if (pack.potionsHeal1) {
        eng.save.bag.potions.heal1 = (eng.save.bag.potions.heal1 || 0) + pack.potionsHeal1;
      }
      if (pack.potionsHeal2) {
        eng.save.bag.potions.heal2 = (eng.save.bag.potions.heal2 || 0) + pack.potionsHeal2;
      }
      if (pack.scrolls) {
        if (!eng.save.bag.scrolls) eng.save.bag.scrolls = { fire: 0, lightning: 0, necromancy: 0 };
        eng.save.bag.scrolls.fire = (eng.save.bag.scrolls.fire || 0) + 1;
        eng.save.bag.scrolls.lightning = (eng.save.bag.scrolls.lightning || 0) + 1;
        eng.save.bag.scrolls.necromancy = (eng.save.bag.scrolls.necromancy || 0) + 1;
      }
      if (!eng.save.monetization) eng.save.monetization = {};
      if (pack.oneTime) eng.save.monetization.starterBundleClaimed = true;
      if (!eng.save.monetization.purchasedPacks) eng.save.monetization.purchasedPacks = {};
      eng.save.monetization.purchasedPacks[pack.id] = (eng.save.monetization.purchasedPacks[pack.id] || 0) + 1;
      eng.save.monetization.totalCoinsPurchased = (eng.save.monetization.totalCoinsPurchased || 0) + totalCoins;

      persistCurrentState('iap_purchase', true);
      Sound.level();
      const titleKey =
        pack.id === 'starter_archmage'
          ? 'packStarterName'
          : pack.id === 'coin_pouch'
            ? 'packPouchName'
            : pack.id === 'coin_chest'
              ? 'packChestName'
              : 'packVaultName';
      setToast({ text: t('purchaseSuccessToast', { name: t(titleKey), coins: totalCoins }), reward: totalCoins });
      window.setTimeout(() => setToast(null), 3500);
      setPendingPurchasePack(null);
      refreshUI();
    },
    [persistCurrentState, refreshUI]
  );

  const completeAdReward = useCallback(
    (context: 'battle' | 'daily' | 'menu') => {
      const eng = engineRef.current;
      if (!eng) return;
      const today = new Date().toDateString();

      if (context === 'battle') {
        if (!battleAdClaimed) {
          const bonusCoins = winData.reward || 50;
          eng.save.coins += bonusCoins;
          setBattleAdClaimed(true);
          persistCurrentState('ad_reward_battle', true);
          Sound.coin();
          eng.onKillFeed?.(t('adFinishedFeed', { coins: bonusCoins }), '#fbbf24');
        }
        setModal('win');
      } else if (context === 'daily') {
        const milestoneLabels: Record<DailyMilestoneType, string> = {
          spell_wind: t('dailyMilestoneWind'),
          perk_point: t('dailyMilestonePerk'),
          spell_arcane: t('dailyMilestoneArcane'),
          archmage_reliquary: t('dailyMilestoneReliquary')
        };
        const claimed = applyDailyRewardClaimToSave(eng.save, 2, milestoneLabels);
        if (claimed) {
          persistCurrentState('ad_reward_daily', true);
          Sound.level();
          const toastText = claimed.milestoneExtra
            ? `${t('dailyCalendarToast', { coins: claimed.coinsGranted })} · ${claimed.milestoneExtra}`
            : t('dailyCalendarToast', { coins: claimed.coinsGranted });
          setToast({ text: toastText, reward: claimed.coinsGranted });
          window.setTimeout(() => setToast(null), 3800);
        }
        setModal(adReturnModalRef.current === 'ad' ? 'monthly' : adReturnModalRef.current);
      } else {
        if (!eng.save.monetization) eng.save.monetization = {};
        const prevCount = eng.save.monetization.menuAdDate === today ? (eng.save.monetization.menuAdCount || 0) : 0;
        if (prevCount < MENU_AD_DAILY_LIMIT) {
          eng.save.monetization.menuAdDate = today;
          eng.save.monetization.menuAdCount = prevCount + 1;
          eng.save.coins += MENU_AD_REWARD_COINS;
          persistCurrentState('ad_reward_menu', true);
          Sound.coin();
          setToast({ text: t('adFinishedFeed', { coins: MENU_AD_REWARD_COINS }), reward: MENU_AD_REWARD_COINS });
          window.setTimeout(() => setToast(null), 3200);
        }
        setModal(adReturnModalRef.current);
      }
      refreshUI();
    },
    [battleAdClaimed, persistCurrentState, refreshUI, winData.reward]
  );

  const grantInAppPackRef = useRef(grantInAppPack);
  grantInAppPackRef.current = grantInAppPack;
  const completeAdRewardRef = useRef(completeAdReward);
  completeAdRewardRef.current = completeAdReward;

  const startRewardedAd = useCallback(
    (context: 'battle' | 'daily' | 'menu', returnTo?: typeof modal) => {
      if (adIntervalRef.current !== null) {
        window.clearInterval(adIntervalRef.current);
        adIntervalRef.current = null;
      }
      const eng = engineRef.current;
      if (context === 'menu' && eng) {
        const today = new Date().toDateString();
        const used = eng.save.monetization?.menuAdDate === today ? (eng.save.monetization?.menuAdCount || 0) : 0;
        if (used >= MENU_AD_DAILY_LIMIT) return;
      }
      adReturnModalRef.current = returnTo ?? modalRef.current;
      setAdContext(context);
      setAdProgress(0);
      setModal('ad');
      emitAdRequest(context);

      let p = 0;
      adIntervalRef.current = window.setInterval(() => {
        p += 5;
        setAdProgress(Math.min(100, p));
        if (p >= 100) {
          if (adIntervalRef.current !== null) {
            window.clearInterval(adIntervalRef.current);
            adIntervalRef.current = null;
          }
          completeAdRewardRef.current(context);
        }
      }, 100);
    },
    []
  );

  const handleCancelAd = useCallback(() => {
    if (adIntervalRef.current !== null) {
      window.clearInterval(adIntervalRef.current);
      adIntervalRef.current = null;
    }
    setModal(adReturnModalRef.current);
  }, []);

  const handleRequestPurchase = useCallback((pack: InAppPackDef) => {
    const totalCoins = pack.coins + (pack.bonusCoins || 0);
    emitPurchaseRequest(pack.id, totalCoins, Boolean(pack.oneTime));
    setPendingPurchasePack(pack);
  }, []);

  const handleClaimDailyCalendar = useCallback(
    (multiplier: 1 | 2) => {
      const eng = engineRef.current;
      if (!eng) return;
      if (!canClaimDailyToday(eng.save.dailyRewards)) return;
      if (multiplier === 2) {
        startRewardedAd('daily', 'monthly');
        return;
      }
      const milestoneLabels: Record<DailyMilestoneType, string> = {
        spell_wind: t('dailyMilestoneWind'),
        perk_point: t('dailyMilestonePerk'),
        spell_arcane: t('dailyMilestoneArcane'),
        archmage_reliquary: t('dailyMilestoneReliquary')
      };
      const claimed = applyDailyRewardClaimToSave(eng.save, 1, milestoneLabels);
      if (claimed) {
        persistCurrentState('daily_reward', true);
        Sound.coin();
        Sound.level();
        const toastText = claimed.milestoneExtra
          ? `${t('dailyCalendarToast', { coins: claimed.coinsGranted })} · ${claimed.milestoneExtra}`
          : t('dailyCalendarToast', { coins: claimed.coinsGranted });
        setToast({ text: toastText, reward: claimed.coinsGranted });
        window.setTimeout(() => setToast(null), 3500);
      }
      refreshUI();
    },
    [persistCurrentState, refreshUI, startRewardedAd]
  );

  const handleClaimWin = useCallback(() => {
    const eng = engineRef.current;
    if (eng) {
      eng.running = false;
      eng.paused = true;
    }
    setGateUnlocked(false);
    threeSceneRef.current?.openCastleGate(false);
    threeSceneRef.current?.setMenuVista(true);
    persistCurrentState('battle_end', true);
    setModal('menu');
    refreshUI();
  }, [persistCurrentState, refreshUI]);

  // Lifecycle autosave hooks (visibilitychange, pagehide, periodic interval) + PlayGameFree portal bridge
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden) {
        const eng = engineRef.current;
        if (eng?.running && !eng.paused) {
          eng.paused = true;
          setModal('pause');
        }
        if (eng && (eng.running || saveManager.hasSavedGame())) {
          persistCurrentState('visibilitychange');
        }
      }
    };

    const onPageHide = () => {
      const eng = engineRef.current;
      if (eng && (eng.running || saveManager.hasSavedGame())) {
        persistCurrentState('pagehide');
      }
    };

    const autosaveIntervalId = window.setInterval(() => {
      const eng = engineRef.current;
      if (eng?.running && !eng.paused) {
        persistCurrentState('autosave', true);
      }
    }, 20_000);

    const detachBridge = attachPlayGameFreeBridge({
      onCheckSave: () => {
        emitSaveStatus(hasSavedGame() ? 'available' : 'empty', { info: getSaveInfo() });
      },
      onContinue: () => {
        if (hasSavedGame()) {
          handleContinueGame();
        } else {
          emitSaveStatus('empty');
        }
      },
      onNewGame: () => {
        handleNewGame();
      },
      onSave: () => {
        persistCurrentState('host', true);
      },
      onPause: () => {
        const eng = engineRef.current;
        if (eng && eng.running) {
          eng.paused = true;
          setModal('pause');
        }
        persistCurrentState('pause');
      },
      onSetLanguage: (incomingLang) => {
        handleChangeLanguage(incomingLang, false);
      },
      onAdReward: (ctx, granted) => {
        if (!granted) return;
        if (adIntervalRef.current !== null) {
          window.clearInterval(adIntervalRef.current);
          adIntervalRef.current = null;
        }
        const safeCtx = ctx === 'daily' || ctx === 'menu' ? ctx : 'battle';
        completeAdRewardRef.current(safeCtx);
      },
      onPurchaseComplete: (packId) => {
        grantInAppPackRef.current(packId);
      }
    });

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);

    return () => {
      window.clearInterval(autosaveIntervalId);
      detachBridge();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [handleChangeLanguage, handleContinueGame, handleNewGame, persistCurrentState]);


  const closeSubModal = useCallback(() => {
    const eng = engineRef.current;
    if (eng?.running) {
      setModal(eng.paused ? 'pause' : 'none');
    } else {
      setModal('menu');
    }
  }, []);

  // Bag item usage
  const handleUseBagItem = (item: BagItem, category: string) => {
    const eng = engineRef.current;
    if (!eng) return;

    if (category === 'potions') {
      if ((eng.save.bag.potions[item.id] || 0) <= 0) return;
      const lvl = item.id === 'heal1' ? 1 : item.id === 'heal2' ? 2 : 3;
      eng.usePotion(lvl);
    } else if (category === 'cards') {
      const hasCard = (eng.save.bag.cards[item.id] || 0) > 0 || Boolean(eng.save.unlocked.spells[item.id]);
      if (!hasCard) return;
      eng.save.unlocked.spells[item.id] = true;
      eng.selectSpell(item.id);
      persistCurrentState('bag_card', true);
      setSave({ ...eng.save });
      Sound.power();
    } else if (category === 'wands') {
      const wId = parseInt(item.id, 10);
      const hasWand = (eng.save.bag.wands[wId] || 0) > 0 || Boolean(eng.save.unlocked.wands[wId]);
      if (!hasWand) return;
      eng.save.activeWand = wId;
      persistCurrentState('bag_wand', true);
      Sound.power();
      eng.onKillFeed?.(tr('bagWandEquippedFeed', { lvl: wId }), '#c084fc');
    } else if (category === 'herbs') {
      if ((eng.save.bag.herbs[item.id] || 0) <= 0) return;
      if (item.id === 'lavender') {
        if (eng.p1) eng.p1.hp = Math.min(eng.p1.maxHp, eng.p1.hp + 15);
        eng.save.bag.herbs[item.id]--;
        eng.spawnFloatingText(eng.p1 ? eng.p1.x + 40 : 200, 340, '+15 HP', '#a855f7');
        Sound.power();
      } else if (item.id === 'frostroot') {
        eng.mana = Math.min(eng.manaMax, eng.mana + 25);
        eng.save.bag.herbs[item.id]--;
        Sound.power();
      } else if (item.id === 'adder') {
        if (eng.p1) eng.p1.poison = 0;
        eng.save.bag.herbs[item.id]--;
        Sound.power();
      } else if (item.id === 'gooseLiver') {
        if (eng.p1) eng.p1.hp = Math.min(eng.p1.maxHp, eng.p1.hp + 50);
        eng.save.bag.herbs[item.id]--;
        eng.addSchoolXP('restoration', 5);
        eng.spawnFloatingText(eng.p1 ? eng.p1.x + 40 : 200, 340, '+50 HP 🦆', '#4ade80');
        eng.onKillFeed?.(tr('bagGooseFeed'), '#4ade80');
        Sound.power();
      } else if (item.id === 'sulfur') {
        if (!eng.running || !eng.p1) {
          eng.onKillFeed?.(tr('bagSulfurBattleHint'), '#fbbf24');
          return;
        }
        eng.p1.buffFireDmg = 900;
        eng.save.bag.herbs[item.id]--;
        eng.spawnFloatingText(eng.p1.x + 40, 320, tr('bagSulfurFloat'), '#f97316');
        eng.onKillFeed?.(tr('bagSulfurFeed'), '#f97316');
        Sound.power();
      } else if (item.id === 'ruby') {
        eng.save.permFireBonus = (eng.save.permFireBonus || 0) + 0.05;
        eng.save.bag.herbs[item.id]--;
        Sound.level();
        eng.onKillFeed?.(tr('bagRubyFeed'), '#dc2626');
      } else if (item.id === 'topaz') {
        eng.save.permLightBonus = (eng.save.permLightBonus || 0) + 0.05;
        eng.save.bag.herbs[item.id]--;
        Sound.level();
        eng.onKillFeed?.(tr('bagTopazFeed'), '#eab308');
      }
    } else if (category === 'misc') {
      if ((eng.save.bag.misc[item.id] || 0) <= 0) return;
      if (item.id === 'gem') {
        eng.save.permManaMax = (eng.save.permManaMax || 100) + 10;
        eng.manaMax = eng.save.permManaMax;
        eng.save.bag.misc[item.id]--;
        Sound.level();
        eng.onKillFeed?.(tr('bagGemFeed'), '#67e8f9');
      } else if (item.id === 'scroll') {
        eng.save.coins += 50;
        eng.save.bag.misc[item.id]--;
        Sound.coin();
      } else if (item.id === 'key') {
        eng.save.bag.misc[item.id]--;
        eng.save.coins += 45;
        const dropPool = ['lavender', 'frostroot', 'sulfur'] as const;
        const bonusHerb = dropPool[Math.floor(Math.random() * dropPool.length)];
        eng.save.bag.herbs[bonusHerb] = (eng.save.bag.herbs[bonusHerb] || 0) + 1;
        Sound.coin();
        eng.onKillFeed?.(tr('bagKeyFeed'), '#fbbf24');
      }
    } else if (category === 'scrolls') {
      if ((eng.save.bag.scrolls?.[item.id as ElementalScrollId] || 0) <= 0) return;
      const ok = eng.useElementalScroll(item.id as ElementalScrollId);
      if (ok && eng.running) {
        setModal('none');
      } else if (!eng.running) {
        eng.onKillFeed?.(tr('bagScrollBattleHint'), '#fbbf24');
      }
    }
    persistCurrentState('bag_use', true);
    eng.checkAchievements();
    refreshUI();
  };

  const currentLocInfo = getLocationInfo(save.selectedLocation || 0, lang);
  const hp1Pct = Math.max(0, Math.min(100, (hp1 / hp1Max) * 100));
  const hp2Pct = Math.max(0, Math.min(100, (hp2 / hp2Max) * 100));
  const isDanger = hp1Pct < 30 && hp1Pct > 0;
  const showBattleHud = modal !== 'menu' && !isLoading;

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-[#070312] overflow-hidden select-none touch-none text-white font-sans w-screen h-[100dvh] safe-pt safe-pb safe-px">
      {/* Game Window Container - Fullscreen in 3D, responsive in 2D */}
      <div
        onPointerMove={(e) => {
          if (viewMode !== '3d' || !threeSceneRef.current) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
          threeSceneRef.current.mouseX = nx;
          threeSceneRef.current.mouseY = ny;
        }}
        onPointerLeave={() => {
          if (threeSceneRef.current) {
            threeSceneRef.current.mouseX = 0;
            threeSceneRef.current.mouseY = 0;
          }
        }}
        className={`relative w-full h-full overflow-hidden ${
          viewMode === '2d' ? 'flex items-center justify-center' : ''
        } ${cameraMode === 'first_person' ? 'cursor-none' : ''}`}
      >
        {/* 3D WebGL Canvas (3D Wizards Battle Arena - FULLSCREEN) */}
        <canvas
          ref={threeCvsRef}
          className={`block w-full h-full absolute inset-0 ${
            viewMode === '3d' ? 'opacity-100 z-10' : 'opacity-0 pointer-events-none z-0'
          } transition-opacity duration-300 ${
            cameraMode === 'first_person' ? 'cursor-none' : 'cursor-crosshair'
          }`}
        />

        {/* 2D Canvas (Simulation & 2D fallback mode) */}
        <canvas
          ref={cvsRef}
          className={`block ${
            viewMode === '2d'
              ? 'opacity-100 z-10 w-[1100px] h-[620px] max-w-full max-h-full aspect-[1100/620] rounded-2xl shadow-2xl'
              : 'opacity-0 pointer-events-none z-0 absolute inset-0 w-full h-full'
          } bg-[#0a0614] transition-opacity duration-300`}
        />

        {/* 3D Center Crosshair Aim (Skyrim-style dynamic reticle - ONLY during active First-Person combat) */}
        {viewMode === '3d' && cameraMode === 'first_person' && modal === 'none' && !isLoading && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none flex items-center justify-center">
            <div className="relative flex items-center justify-center">
              <div className="absolute -left-3.5 w-1.5 h-3.5 border-l-2 border-t-2 border-b-2 border-cyan-400/80 rounded-l-xs" />
              <div className="absolute -right-3.5 w-1.5 h-3.5 border-r-2 border-t-2 border-b-2 border-cyan-400/80 rounded-r-xs" />
              <div className="w-1.5 h-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_#38bdf8]" />
            </div>
          </div>
        )}

        {/* FPV Pointer Lock Status / Click to Capture Hint (Desktop Mouse Only, shown in Extended HUD) */}
        {viewMode === '3d' && cameraMode === 'first_person' && !isPointerLocked && modal === 'none' && !touchDetected && showExtendedHud && (
          <div
            onClick={() => {
              try {
                threeCvsRef.current?.requestPointerLock();
              } catch {}
            }}
            className="absolute top-16 left-1/2 -translate-x-1/2 z-25 cursor-pointer select-none bg-black/85 border border-cyan-500/60 text-cyan-200 px-4 py-1.5 rounded-full text-xs font-semibold shadow-[0_0_15px_rgba(6,182,212,0.35)] hover:border-cyan-400 hover:text-white transition-all flex items-center gap-2"
          >
            <span className="text-sm">🖱️</span>
            <span>{tr('hudPointerLockHint')}</span>
          </div>
        )}

        {/* Visual FX Layers */}
        <div
          className={`absolute inset-0 pointer-events-none z-15 bg-radial from-transparent via-red-600/15 to-red-600/60 transition-opacity duration-150 ${
            hurtFlash ? 'opacity-100' : 'opacity-0'
          }`}
        />
        {hitIndicator && (
          <div
            key={hitIndicator.id}
            className="absolute inset-0 pointer-events-none z-16 flex items-center justify-center"
          >
            <div
              className="relative w-[290px] h-[290px]"
              style={{ transform: `rotate(${hitIndicator.angleDeg}deg)` }}
            >
              <svg
                viewBox="0 0 120 120"
                className="w-full h-full drop-shadow-[0_0_12px_rgba(239,68,68,0.9)]"
              >
                <path
                  d="M 30 22 Q 60 6 90 22 L 82 32 Q 60 20 38 32 Z"
                  fill="rgba(239, 68, 68, 0.92)"
                />
                <polygon
                  points="60,2 50,15 70,15"
                  fill="#fca5a5"
                />
              </svg>
            </div>
          </div>
        )}
        <div
          className={`absolute inset-0 pointer-events-none z-16 bg-radial from-amber-400/40 to-amber-500/70 transition-opacity duration-200 ${
            levelUpFlash ? 'opacity-100' : 'opacity-0'
          }`}
        />
        <div
          className={`absolute inset-0 pointer-events-none z-14 bg-radial from-transparent to-red-600/40 transition-opacity duration-400 ${
            isDanger ? 'opacity-100 animate-pulse' : 'opacity-0'
          }`}
        />

        {/* Kill Feed (Hidden by default during battle; revealed via H / Tab / Eye button) */}
        {showBattleHud && showExtendedHud && killFeed.length > 0 && (
        <div className="absolute top-28 right-5 z-50 flex flex-col gap-1.5 items-end pointer-events-none max-w-[280px]">
          {killFeed.map(msg => (
            <div
              key={msg.id}
              style={{ color: msg.color, borderColor: msg.color }}
              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#1e0a35]/90 border shadow-md animate-fade-in"
            >
              {msg.text}
            </div>
          ))}
        </div>
        )}

        {/* Achievement Toast (Shown outside active battle, when Settings drawer is open, or when Extended HUD is toggled on) */}
        {toast && (!showBattleHud || showExtendedHud || settingsOpen) && (
          <div className="absolute top-5 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl bg-gradient-to-br from-[#2f1c58] to-[#140a28] border-2 border-amber-400 shadow-[0_20px_60px_rgba(0,0,0,0.9),0_0_40px_rgba(251,191,36,0.5)] flex items-center gap-3 animate-bounce">
            <span className="text-3xl">🏆</span>
            <div className="text-xs font-bold text-slate-200">
              <span className="text-amber-400 block text-[10px] tracking-wider">
                {tr('hudAchievementKicker', { reward: toast.reward })}
              </span>
              {toast.text}
            </div>
          </div>
        )}

        {/* Post-Victory Castle Portcullis Gate Banner */}
        {gateUnlocked && (
          <div
            onPointerDown={e => e.stopPropagation()}
            onClick={() => {
              Sound.portalEnter();
              setGateUnlocked(false);
              setModal('win');
            }}
            className="absolute top-32 sm:top-20 left-1/2 -translate-x-1/2 z-40 w-max max-w-[90vw] px-4 sm:px-6 py-2.5 sm:py-3 rounded-2xl bg-gradient-to-r from-amber-500/95 via-emerald-600/95 to-cyan-600/95 border-2 border-amber-300 shadow-[0_0_35px_rgba(251,191,36,0.85)] cursor-pointer hover:scale-105 active:scale-95 transition-all text-center animate-bounce backdrop-blur-md"
          >
            <div className="text-xs sm:text-sm font-black text-slate-950 flex items-center justify-center gap-2">
              <span>🏆</span> {tr('hudGateBannerTitle')}
            </div>
            <div className="text-[10px] sm:text-[11px] font-extrabold text-slate-900 mt-0.5 hidden sm:block">
              {tr('hudGateBannerSub')}
            </div>
          </div>
        )}

        {/* Altar Lectern Interactive Grimoire Prompt */}
        {nearAltarGrimoire && modal === 'none' && !gateUnlocked && (
          <button
            onPointerDown={e => e.stopPropagation()}
            onClick={openGrimoireReader}
            className="absolute top-32 sm:top-24 left-1/2 -translate-x-1/2 z-40 w-max max-w-[90vw] min-h-[44px] px-4 sm:px-6 py-2.5 sm:py-3 rounded-2xl bg-gradient-to-r from-[#29170a]/95 via-[#451a03]/95 to-[#1e1b4b]/95 border-2 border-amber-400 shadow-[0_0_32px_rgba(251,191,36,0.75)] cursor-pointer hover:scale-105 active:scale-95 transition-all text-center backdrop-blur-md pointer-events-auto"
          >
            <div className="text-xs sm:text-sm font-black text-amber-300 flex items-center justify-center gap-2 font-skyrim-display tracking-wide">
              <span>📖</span> {tr('hudAltarPromptTitle')}
            </div>
            <div className="text-[10px] sm:text-[11px] font-bold text-amber-100/90 mt-0.5 hidden sm:block">
              {tr('hudAltarPromptSub')}
            </div>
          </button>
        )}

        {/* Castle Iron Portcullis Open Walk-Through Hint (Halls 1-4) */}
        {gateOpenTriggered && castleStage < 5 && modal === 'none' && !npcDialogKey && !gateUnlocked && (
          <div className="pointer-events-none absolute top-14 sm:top-16 left-1/2 -translate-x-1/2 z-35 w-max max-w-[92vw] px-4 py-2 rounded-xl bg-gradient-to-r from-[#1c2e19]/95 via-[#132411]/95 to-[#1c2e19]/95 border-2 border-emerald-400/90 shadow-[0_0_28px_rgba(74,222,128,0.55)] text-center">
            <div className="text-[11px] sm:text-xs font-black text-emerald-200 font-serif tracking-wide">
              {tr('hudGateOpenHint', {
                next: (CASTLE_STAGE_META[Math.min(5, castleStage + 1)] || CASTLE_STAGE_META[5]).name[lang]
              })}
            </div>
          </div>
        )}

        {/* Interactive Loot Prompt for Fallen Skeletons, Grand Main Tomb, Corner Chests, Ground Drops & Elemental Mages */}
        {nearbyLoot && modal === 'none' && !npcDialogKey && !gateUnlocked && !nearAltarGrimoire && (
          <button
            onPointerDown={e => e.stopPropagation()}
            onClick={() => {
              if (engineRef.current?.tryLootNearby()) refreshUI();
            }}
            className="absolute top-32 sm:top-24 left-1/2 -translate-x-1/2 z-40 w-max max-w-[90vw] min-h-[44px] px-4 sm:px-5 py-2 rounded-xs bg-[#18120c] border-2 border-amber-400 shadow-[0_8px_24px_rgba(0,0,0,0.92)] cursor-pointer hover:scale-105 active:scale-95 transition-transform text-center pointer-events-auto"
          >
            <div className="text-xs sm:text-sm font-black text-amber-200 flex items-center justify-center gap-2 font-serif tracking-wide">
              <span>
                {nearbyLoot.kind === 'chest'
                  ? '🧰'
                  : nearbyLoot.kind === 'tomb'
                    ? (save.cryptKeys || 0) > 0
                      ? '⚰️'
                      : '🔒'
                    : nearbyLoot.kind === 'secret_switch'
                      ? '🧱'
                      : nearbyLoot.kind === 'welkynd'
                        ? '💠'
                        : nearbyLoot.kind === 'varla'
                          ? '✨'
                          : nearbyLoot.kind === 'npc'
                            ? '💬'
                            : nearbyLoot.kind === 'drop'
                              ? '✨'
                              : '🦴'}
              </span>
              <span>
                {nearbyLoot.kind === 'chest'
                  ? tr('hudLootOpen', { label: nearbyLoot.label })
                  : nearbyLoot.kind === 'tomb'
                    ? (save.cryptKeys || 0) > 0
                      ? tr('hudTombOpen')
                      : tr('hudTombLocked')
                    : nearbyLoot.kind === 'secret_switch'
                      ? tr('hudSecretSwitchOpen', { label: nearbyLoot.label })
                      : nearbyLoot.kind === 'welkynd'
                        ? tr('hudWelkyndUse')
                        : nearbyLoot.kind === 'varla'
                          ? tr('hudVarlaUse')
                          : nearbyLoot.kind === 'npc'
                            ? tr('hudLootTalk', { label: nearbyLoot.label })
                            : nearbyLoot.kind === 'drop'
                              ? tr('hudLootPickup', { label: nearbyLoot.label })
                              : tr('hudLootSearch', { label: nearbyLoot.label })}
              </span>
            </div>
          </button>
        )}

        {/* Enlightenment Level-Up Blessing Banner */}
        {enlightenmentBanner && modal === 'none' && (
          <div className="absolute top-16 sm:top-20 left-1/2 -translate-x-1/2 z-45 px-5 sm:px-7 py-2.5 sm:py-3 rounded-2xl bg-gradient-to-r from-[#3b2108]/95 via-[#1c140a]/95 to-[#090d16]/95 border-2 border-amber-300 shadow-[0_0_40px_rgba(251,191,36,0.85)] text-center pointer-events-none">
            <div className="text-xs sm:text-sm font-black font-serif text-amber-200 tracking-wider uppercase">
              {tr('hudEnlightenmentBanner', { level: enlightenmentBanner.level })}
            </div>
            <div className="text-[10px] sm:text-xs font-bold text-amber-100/90 mt-0.5">
              {tr('hudEnlightenmentSub')}
            </div>
          </div>
        )}

        {/* Stage Awakening & Inner Monologue Banner */}
        {stageThought && modal === 'none' && !npcDialogKey && !gateUnlocked && !gateOpenTriggered && !enlightenmentBanner && !nearAltarGrimoire && (
          <div
            style={{ borderColor: stageThought.accent }}
            className="pointer-events-none absolute top-16 sm:top-20 left-1/2 -translate-x-1/2 z-35 w-[min(90vw,36rem)] px-5 py-3 rounded-sm bg-[#100d0a]/92 border-y border-x-2 shadow-[0_14px_40px_rgba(0,0,0,0.92)] text-center transition-opacity duration-500"
          >
            <div
              style={{ color: stageThought.accent }}
              className="text-[10px] sm:text-[11px] font-black font-serif tracking-[0.18em] uppercase mb-1"
            >
              {(CASTLE_STAGE_META[stageThought.stage] || CASTLE_STAGE_META[1]).icon}{' '}
              {(CASTLE_STAGE_META[stageThought.stage] || CASTLE_STAGE_META[1]).name[lang]}
            </div>
            <p className="text-xs sm:text-sm italic font-serif leading-relaxed text-amber-50/95 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
              «{stageThought.text}»
            </p>
          </div>
        )}

        {/* Parry Riposte Counter-Strike Indicator */}
        {riposteReady && modal === 'none' && (
          <div className="absolute top-44 sm:top-36 left-1/2 -translate-x-1/2 z-35 pointer-events-none px-4 py-1.5 rounded-xs bg-[#261408] border-2 border-yellow-300 shadow-[0_0_24px_rgba(253,224,71,0.75)] text-xs font-black text-yellow-200 font-serif tracking-widest uppercase">
            {tr('hudRiposteReady')}
          </div>
        )}

        {/* Altar Grimoire Claimed Celebration Toast (Extended HUD only during battle) */}
        {grimoireBanner && showExtendedHud && (
          <div className="absolute top-16 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-2xl bg-gradient-to-br from-[#2a174d]/95 via-[#1c0f2e]/95 to-[#0f172a]/95 border-2 border-amber-400 shadow-[0_20px_60px_rgba(0,0,0,0.9),0_0_40px_rgba(251,191,36,0.6)] flex items-center gap-3 pointer-events-none">
            <span className="text-3xl">📖</span>
            <div className="text-xs font-bold text-slate-100">
              <span className="text-amber-300 block text-[11px] font-black tracking-wider uppercase">
                {grimoireBanner.firstTime ? tr('hudGrimoireFirstTitle') : tr('hudGrimoireRepeatTitle')}
              </span>
              {tr('hudGrimoireSub')}
            </div>
          </div>
        )}

        {showBattleHud && (
        <>
        {/* Dark Gothic Medieval Battle HUD: Player Vitality & Arcane Mana */}
        <div className="absolute safe-inset-tl z-20 pointer-events-none flex flex-col gap-1 sm:gap-1.5">
          {/* Gothic Forged Iron Casing for Vitality */}
          <div className={`relative p-0.5 sm:p-1 bg-gradient-to-b from-[#1c1917] via-[#09090b] to-[#18181b] border-2 ${potionHotSec > 0 ? 'border-emerald-400 shadow-[0_8px_25px_rgba(0,0,0,0.95),0_0_18px_rgba(74,222,128,0.45)]' : 'border-[#b45309] shadow-[0_8px_25px_rgba(0,0,0,0.95),inset_0_1px_2px_rgba(251,191,36,0.4)]'} rounded-sm w-38 sm:w-64 md:w-80`}>
            {/* Gilded Corner Rivet Accents */}
            <div className="absolute -top-1 -left-1 w-2 h-2 sm:w-2.5 sm:h-2.5 bg-amber-400 border border-amber-950 rounded-xs shadow-[0_0_4px_#f59e0b]" />
            <div className="absolute -top-1 -right-1 w-2 h-2 sm:w-2.5 sm:h-2.5 bg-amber-400 border border-amber-950 rounded-xs shadow-[0_0_4px_#f59e0b]" />
            <div className="absolute -bottom-1 -left-1 w-2 h-2 sm:w-2.5 sm:h-2.5 bg-amber-400 border border-amber-950 rounded-xs shadow-[0_0_4px_#f59e0b]" />
            <div className="absolute -bottom-1 -right-1 w-2 h-2 sm:w-2.5 sm:h-2.5 bg-amber-400 border border-amber-950 rounded-xs shadow-[0_0_4px_#f59e0b]" />

            <div className="h-4.5 sm:h-5.5 bg-[#0a0505] overflow-hidden relative border border-black/80">
              <div
                style={{ width: `${hp1Pct}%` }}
                className="h-full bg-gradient-to-r from-[#7f1d1d] via-[#dc2626] to-[#ef4444] transition-all duration-300 shadow-[inset_0_2px_4px_rgba(254,202,202,0.5),0_0_15px_rgba(220,38,38,0.7)]"
              />
              <div className="absolute inset-0 flex justify-between items-center px-1.5 sm:px-2.5 text-[9px] sm:text-[11px] font-black tracking-wider text-amber-100 drop-shadow-[0_1px_3px_black]">
                <span className="font-serif truncate max-w-[95px] sm:max-w-none">
                  {potionHotSec > 0
                    ? tr('hudRegenShort', { sec: potionHotSec })
                    : `⚔ ${save.nickname || tr('hudDefaultWizard')}`}
                </span>
                <span className="font-mono tabular-nums text-amber-300">{hp1}/{hp1Max}</span>
              </div>
            </div>
          </div>

          {/* Gothic Forged Iron Casing for Mana */}
          <div className="relative p-0.5 bg-gradient-to-b from-[#18181b] via-[#09090b] to-[#18181b] border border-[#d97706]/70 rounded-xs shadow-[0_4px_15px_rgba(0,0,0,0.85)] w-32 sm:w-48 md:w-60">
            <div className="h-2.5 sm:h-3 bg-[#030712] overflow-hidden relative border border-black/80">
              <div
                style={{ width: `${Math.max(0, Math.min(100, (mana / manaMax) * 100))}%` }}
                className="h-full bg-gradient-to-r from-[#1e3a8a] via-[#2563eb] to-[#60a5fa] transition-all duration-200 shadow-[inset_0_1px_2px_rgba(191,219,254,0.6),0_0_10px_rgba(37,99,235,0.8)]"
              />
              <div className="absolute inset-0 flex justify-between items-center px-1.5 sm:px-2 text-[8px] sm:text-[9px] font-black tracking-wider text-blue-100 drop-shadow-[0_1px_2px_black]">
                <span className="font-serif">{tr('hudMana')}</span>
                <span className="font-mono tabular-nums">{mana}/{manaMax}</span>
              </div>
            </div>
          </div>

          {/* Gothic Forged Iron Casing for Player Shield Durability (Bright Green) */}
          <div className={`relative p-0.5 bg-gradient-to-b from-[#18181b] via-[#09090b] to-[#18181b] border ${shieldHealActive ? 'border-emerald-300 shadow-[0_0_16px_rgba(74,222,128,0.65)]' : 'border-emerald-500/70 shadow-[0_4px_15px_rgba(0,0,0,0.85)]'} rounded-xs w-32 sm:w-48 md:w-60`}>
            <div className="h-2.5 sm:h-3 bg-[#031209] overflow-hidden relative border border-black/80">
              <div
                style={{ width: `${Math.max(0, Math.min(100, (guard1 / guard1Max) * 100))}%` }}
                className={`h-full transition-all duration-200 ${
                  shield1Broken
                    ? 'bg-gradient-to-r from-red-800 via-red-600 to-amber-500 shadow-[0_0_10px_rgba(239,68,68,0.8)]'
                    : 'bg-gradient-to-r from-[#15803d] via-[#22c55e] to-[#84cc16] shadow-[inset_0_1px_2px_rgba(187,247,208,0.65),0_0_10px_rgba(34,197,94,0.8)]'
                }`}
              />
              <div className="absolute inset-0 flex justify-between items-center px-1.5 sm:px-2 text-[8px] sm:text-[9px] font-black tracking-wider text-emerald-50 drop-shadow-[0_1px_2px_black]">
                <span className="font-serif truncate">
                  {shield1Broken
                    ? tr('hudShieldBroken')
                    : shieldHealActive
                      ? tr('hudShieldHeal')
                      : shieldHealCountdown > 0
                        ? `${tr('hudShield')} · ${shieldHealCountdown}${lang === 'zh' ? '秒' : lang === 'en' ? 's' : 'с'}`
                        : tr('hudShield')}
                </span>
                <span className="font-mono tabular-nums">{guard1}/{guard1Max}</span>
              </div>
            </div>
          </div>

          {/* Gothic Forged Iron Casing for Player Stamina */}
          <div className={`relative p-0.5 bg-gradient-to-b from-[#18181b] via-[#09090b] to-[#18181b] border ${staminaExhausted ? 'border-red-500/85' : 'border-amber-600/70'} rounded-xs shadow-[0_4px_15px_rgba(0,0,0,0.85)] w-32 sm:w-48 md:w-60`}>
            <div className="h-2.5 sm:h-3 bg-[#120b03] overflow-hidden relative border border-black/80">
              <div
                style={{ width: `${Math.max(0, Math.min(100, (stamina1 / stamina1Max) * 100))}%` }}
                className={`h-full transition-all duration-150 ${
                  staminaExhausted
                    ? 'bg-gradient-to-r from-[#7f1d1d] via-[#b45309] to-[#f59e0b]'
                    : 'bg-gradient-to-r from-[#92400e] via-[#f59e0b] to-[#fde047] shadow-[inset_0_1px_2px_rgba(254,240,138,0.65),0_0_8px_rgba(245,158,11,0.7)]'
                }`}
              />
              <div className="absolute inset-0 flex justify-between items-center px-1.5 sm:px-2 text-[8px] sm:text-[9px] font-black tracking-wider text-amber-50 drop-shadow-[0_1px_2px_black]">
                <span className="font-serif truncate">
                  {staminaExhausted ? tr('hudStaminaExhausted') : tr('hudStamina')}
                </span>
                <span className="font-mono tabular-nums">{stamina1}/{stamina1Max}</span>
              </div>
            </div>
          </div>

          {showExtendedHud && (
            <>
              {/* Gilded Experience & Level Plaque */}
              <div className="flex items-center gap-1.5 sm:gap-2 mt-0.5">
                <div className="px-1.5 sm:px-2 py-0.5 bg-gradient-to-r from-[#292524] to-[#1c1917] border border-[#b45309] rounded-xs shadow text-[9px] sm:text-[10px] font-black text-amber-300 font-serif">
                  {tr('hudLevelShort')} {save.playerLevel || 1}
                </div>
                <div className="hidden sm:block w-36 h-2 bg-black border border-[#78350f]/60 rounded-xs overflow-hidden">
                  <div
                    style={{
                      width: `${
                        (save.playerLevel || 1) >= MAX_LEVEL
                          ? 100
                          : Math.min(100, ((save.playerXP || 0) / (XP_TABLE[save.playerLevel || 1] || 1000)) * 100)
                      }%`
                    }}
                    className="h-full bg-gradient-to-r from-[#b45309] to-[#fbbf24] transition-all duration-300 shadow-[0_0_6px_#f59e0b]"
                  />
                </div>
                <span className="hidden sm:inline text-[9px] font-mono text-amber-200/80">
                  {(save.playerLevel || 1) >= MAX_LEVEL ? tr('hudMax') : `${save.playerXP || 0} XP`}
                </span>
              </div>

              {/* Active Combat Stance Plaque (Staff Magic vs Runic Broadsword) */}
              <button
                onPointerDown={e => e.stopPropagation()}
                onClick={() => {
                  engineRef.current?.toggleWeaponStance();
                  refreshUI();
                }}
                className={`pointer-events-auto self-start px-2 py-0.5 border rounded-xs shadow text-[9px] sm:text-[10px] font-black font-serif tracking-wide cursor-pointer transition-colors ${
                  weaponStance === 'sword'
                    ? 'bg-[#29170b] border-amber-400 text-amber-200'
                    : 'bg-[#171224] border-purple-400/75 text-purple-200'
                }`}
                title={tr('hudStanceSwordTitle')}
              >
                {weaponStance === 'sword'
                  ? tr('hudStanceSwordPlaque', { step: comboStep + 1 })
                  : tr('hudStanceStaffPlaque')}
              </button>
            </>
          )}
        </div>

        {/* Top Center Location Banner (Hidden by default; shown in Extended HUD on desktop) */}
        {showExtendedHud && (
          <div className="hidden lg:flex absolute top-2.5 left-1/2 -translate-x-1/2 z-25 pointer-events-none flex-col items-center select-none text-center">
            <div className="text-xs sm:text-sm font-black tracking-[0.22em] text-amber-300 font-serif uppercase drop-shadow-[0_2px_4px_black]">
              {CASTLE_STAGE_META[castleStage]?.name[lang] || tr('hudCenterBanner')}
            </div>
            <div className="mt-0.5 px-3 py-0.5 rounded-full bg-black/85 border border-purple-500/50 text-[10px] font-bold text-purple-200 shadow">
              {CASTLE_STAGE_META[castleStage]?.subtitle[lang] || tr('hudWaveLabel', { wave: ((save.selectedLocation || 0) % 2) + 1 })}
            </div>
          </div>
        )}

        {/* Top Right Score & Controls */}
        <div
          className="absolute safe-inset-tr z-30 flex items-center gap-1.5 sm:gap-2"
          onPointerDown={e => e.stopPropagation()}
        >
          {showExtendedHud && (
            <div className="hidden sm:flex flex-col items-end pointer-events-none mr-1">
              <span className="text-[9px] font-bold tracking-widest text-amber-200/60 uppercase font-serif">{tr('hudScore')}</span>
              <span className="text-lg sm:text-xl font-black font-mono tabular-nums text-amber-300 -mt-1 drop-shadow">
                {(((save.totalWins || 0) * 150) + (save.coins || 0) + (combo * 25)).toLocaleString(LANGUAGE_META[lang].locale)}
              </span>
              <span className="text-[10px] font-mono tabular-nums text-stone-400">
                0:{battleTimer % 60 < 10 ? `0${battleTimer % 60}` : battleTimer % 60}
              </span>
            </div>
          )}

          {/* Toggle Extended Battle HUD Details [H / Tab] */}
          <button
            type="button"
            onClick={() => {
              setShowExtendedHud(prev => !prev);
              Sound.coin();
            }}
            aria-pressed={showExtendedHud}
            aria-label={showExtendedHud ? tr('hudToggleHideTitle') : tr('hudToggleShowTitle')}
            className={`w-10 h-10 sm:w-8 sm:h-8 rounded-xs ${
              showExtendedHud
                ? 'bg-amber-600 text-stone-950 border-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.65)]'
                : 'bg-[#1c1917] hover:bg-[#292524] text-amber-200/85 border-[#b45309]'
            } border flex items-center justify-center cursor-pointer shadow transition-colors duration-150`}
            title={showExtendedHud ? tr('hudToggleHideTitle') : tr('hudToggleShowTitle')}
          >
            {showExtendedHud ? (
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current stroke-[2.2]" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current stroke-[2.1]" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 3l18 18" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M10.6 5.7A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a16.4 16.4 0 0 1-3.3 4.2" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M6.7 6.8A16.2 16.2 0 0 0 2.5 12s3.5 6.5 9.5 6.5c1.7 0 3.2-.4 4.5-1.1" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
              </svg>
            )}
          </button>

          {/* Quick Settings Icon (Touch-friendly >= 40-44px on mobile) */}
          <button
            onClick={() => {
              setSettingsOpen(!settingsOpen);
              Sound.coin();
            }}
            className={`w-10 h-10 sm:w-8 sm:h-8 rounded-xs ${
              settingsOpen
                ? 'bg-amber-600 text-stone-950 border-amber-300 shadow-[0_0_12px_#f59e0b]'
                : 'bg-[#1c1917] hover:bg-[#292524] text-amber-200 border-[#b45309]'
            } border flex items-center justify-center cursor-pointer shadow transition-all font-mono text-base sm:text-sm`}
            title={tr('hudSettingsTitle')}
          >
            ⚙
          </button>

          {/* Pause Button */}
          <button
            onClick={() => {
              const eng = engineRef.current;
              if (eng && eng.running) {
                eng.paused = !eng.paused;
                setModal(eng.paused ? 'pause' : 'none');
                if (eng.paused) {
                  persistCurrentState('pause');
                }
              }
            }}
            className="w-10 h-10 sm:w-8 sm:h-8 rounded-xs bg-[#1c1917] hover:bg-[#292524] text-amber-200 border border-[#b45309] flex items-center justify-center cursor-pointer shadow transition-all font-mono text-base sm:text-sm"
            title={tr('hudPauseTitle')}
          >
            ⏸
          </button>

          {/* Settings Dropdown Drawer / Popover */}
          {settingsOpen && (
            <div className="absolute top-12 right-0 w-72 max-h-[75dvh] overflow-y-auto bg-gradient-to-b from-[#1c1917] via-[#0d0b0a] to-[#1c1917] border-2 border-[#b45309] rounded-sm p-3.5 shadow-[0_12px_35px_rgba(0,0,0,0.98)] z-50 flex flex-col gap-2.5 animate-in fade-in duration-150">
              <div className="text-xs font-serif font-black text-amber-300 border-b border-[#78350f] pb-1.5 flex justify-between items-center">
                <span>{tr('settingsTitle')}</span>
                <button
                  onClick={() => setSettingsOpen(false)}
                  className="text-stone-400 hover:text-white cursor-pointer text-xs px-1"
                >
                  ✕
                </button>
              </div>

              {/* Language Switcher (RU | EN | 中文) */}
              <div className="flex justify-between items-center text-xs">
                <span className="text-stone-300">{tr('settingsLanguageLabel')}</span>
                <div className="flex items-center gap-1" role="group" aria-label={tr('menuLangAria')}>
                  {SUPPORTED_LANGUAGES.map(code => {
                    const active = lang === code;
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => {
                          handleChangeLanguage(code, true);
                          Sound.coin();
                        }}
                        className={`px-2 py-0.5 rounded-xs text-[10px] font-black border cursor-pointer transition-colors ${
                          active
                            ? 'bg-amber-400 text-stone-950 border-amber-200'
                            : 'bg-[#292524] hover:bg-[#44403c] text-stone-300 border-[#78350f]'
                        }`}
                      >
                        {code === 'zh' ? '中文' : LANGUAGE_META[code].shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3D / 2D Mode */}
              <div className="flex justify-between items-center text-xs">
                <span className="text-stone-300">{tr('settingsArenaMode')}</span>
                <button
                  onClick={() => {
                    setViewMode(v => {
                      const next = v === '3d' ? '2d' : '3d';
                      if (engineRef.current) engineRef.current.is3DMode = next === '3d';
                      saveManager.saveGame('settings_view_mode', { settings: { viewMode: next } });
                      refreshSaveInfo();
                      return next;
                    });
                    Sound.power();
                  }}
                  className="px-2.5 py-1 bg-[#292524] hover:bg-[#44403c] text-amber-300 border border-[#b45309] rounded-xs text-[11px] font-bold cursor-pointer"
                >
                  {viewMode === '3d' ? tr('settingsMode3d') : tr('settingsMode2d')}
                </button>
              </div>

              {/* 3D Camera, Torch & Quality Controls */}
              {viewMode === '3d' && (
                <>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-stone-300">{tr('settingsCameraAngle')}</span>
                    <button
                      onClick={() => {
                        setCameraMode((c: CameraMode) =>
                          c === 'free' ? 'first_person' : c === 'first_person' ? 'cinematic' : c === 'cinematic' ? 'isometric' : c === 'isometric' ? 'portrait' : 'free'
                        );
                        Sound.coin();
                      }}
                      className={`px-2.5 py-1 text-[11px] font-bold cursor-pointer rounded-xs border transition-colors ${
                        cameraMode === 'first_person'
                          ? 'bg-sky-600/40 text-sky-200 border-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.5)]'
                          : 'bg-[#292524] hover:bg-[#44403c] text-amber-200 border-[#78350f]'
                      }`}
                    >
                      {cameraMode === 'first_person'
                        ? tr('settingsCamFirstPerson')
                        : cameraMode === 'free'
                          ? tr('settingsCamFree')
                          : cameraMode === 'cinematic'
                            ? tr('settingsCamCinematic')
                            : cameraMode === 'isometric'
                              ? tr('settingsCamIsometric')
                              : tr('settingsCamPortrait')}
                    </button>
                  </div>

                  {/* Off-Hand Torch Toggle */}
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-stone-300">{tr('settingsTorchLeft')}</span>
                    <button
                      onClick={handleToggleTorch}
                      className={`px-2.5 py-1 rounded-xs text-[11px] font-bold cursor-pointer border transition-colors ${
                        torchLit
                          ? 'bg-amber-600/35 text-amber-200 border-amber-400 shadow-[0_0_8px_rgba(245,158,11,0.45)]'
                          : 'bg-[#292524] text-stone-400 border-[#78350f]'
                      }`}
                    >
                      {torchLit ? tr('settingsTorchLit') : tr('settingsTorchOut')}
                    </button>
                  </div>

                  {/* Adaptive Graphics Quality Selector */}
                  <div className="flex flex-col gap-1 text-xs border-t border-[#78350f]/30 pt-2">
                    <span className="text-stone-300">{tr('settingsQuality')}</span>
                    <div className="grid grid-cols-4 gap-1">
                      {(
                        [
                          ['auto', tr('settingsQualAuto')],
                          ['low', tr('settingsQualLow')],
                          ['medium', tr('settingsQualMedium')],
                          ['high', tr('settingsQualHigh')]
                        ] as const
                      ).map(([qKey, label]) => (
                        <button
                          key={qKey}
                          onClick={() => handleChangeQuality(qKey)}
                          className={`py-1 rounded-xs text-[10px] font-bold border cursor-pointer transition-colors ${
                            graphicsQuality === qKey
                              ? 'bg-amber-500 text-stone-950 border-amber-200'
                              : 'bg-[#292524] hover:bg-[#44403c] text-stone-300 border-[#78350f]/70'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-between items-center text-xs">
                    <span className="text-stone-300">{tr('settingsAbilities')}</span>
                    <button
                      onClick={() => {
                        setModal((m) => (m === 'perks' ? 'none' : 'perks'));
                        Sound.coin();
                      }}
                      className="px-2.5 py-1 bg-gradient-to-r from-sky-950 to-indigo-950 hover:from-sky-900 hover:to-indigo-900 text-sky-300 border border-sky-500/60 rounded-xs text-[11px] font-extrabold cursor-pointer flex items-center gap-1 shadow-[0_0_8px_rgba(56,189,248,0.3)]"
                    >
                      <span>🌌</span> {tr('settingsPerksBtn')} {save.perkPoints ? `(+${save.perkPoints})` : ''} [P]
                    </button>
                  </div>

                  <div className="flex justify-between items-center text-xs">
                    <span className="text-stone-300">{tr('settingsTargetLock')}</span>
                    <button
                      onClick={() => {
                        if (threeSceneRef.current) {
                          threeSceneRef.current.targetLock = !threeSceneRef.current.targetLock;
                          setTargetLock(threeSceneRef.current.targetLock);
                          Sound.coin();
                        }
                      }}
                      className={`px-2.5 py-1 rounded-xs text-[11px] font-bold cursor-pointer border ${
                        targetLock
                          ? 'bg-amber-600/40 text-amber-300 border-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.5)]'
                          : 'bg-[#292524] text-stone-300 border-[#78350f]'
                      }`}
                    >
                      {targetLock ? tr('settingsTargetOn') : tr('settingsTargetOff')}
                    </button>
                  </div>

                  {/* Mouse / Swipe Sensitivity Slider */}
                  <div className="flex flex-col gap-1 text-xs border-t border-[#78350f]/30 pt-2">
                    <div className="flex justify-between items-center">
                      <span className="text-stone-300">{tr('settingsSensitivity')}</span>
                      <span className="text-amber-300 font-mono font-bold text-[11px]">{mouseSensitivity.toFixed(1)}x</span>
                    </div>
                    <input
                      type="range"
                      min="0.2"
                      max="3.0"
                      step="0.1"
                      value={mouseSensitivity}
                      onChange={(e) => setMouseSensitivity(parseFloat(e.target.value))}
                      className="w-full h-1.5 bg-stone-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                    />
                  </div>
                </>
              )}

              {/* Mobile / Tablet Touch HUD & Right Touchpad Settings */}
              <div className="flex flex-col gap-2 text-xs border-t border-[#78350f]/40 pt-2">
                <div className="text-[10px] font-black uppercase tracking-wider text-amber-300/90">
                  {tr('settingsTouchHeader')}
                </div>
                <div className="flex justify-between items-center gap-2">
                  <span className="text-stone-300 text-[11px]">{tr('settingsTouchMode')}</span>
                  <div className="flex items-center gap-1">
                    {(
                      [
                        ['auto', tr('settingsTouchAuto')],
                        ['on', tr('settingsTouchOn')],
                        ['off', tr('settingsTouchOff')]
                      ] as const
                    ).map(([mKey, label]) => (
                      <button
                        key={mKey}
                        type="button"
                        onClick={() => {
                          touchControlsManualRef.current = true;
                          setTouchControlsMode(mKey);
                          Sound.coin();
                        }}
                        className={`px-2 py-0.5 rounded-xs text-[10px] font-bold border cursor-pointer transition-colors ${
                          touchControlsMode === mKey
                            ? 'bg-amber-500 text-stone-950 border-amber-200'
                            : 'bg-[#292524] hover:bg-[#44403c] text-stone-300 border-[#78350f]/70'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-0.5">
                  <div className="flex justify-between items-center">
                    <span className="text-stone-300 text-[11px]">{tr('settingsTouchScale')}</span>
                    <span className="text-amber-300 font-mono font-bold text-[10px]">{Math.round(touchScale * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0.75"
                    max="1.35"
                    step="0.05"
                    value={touchScale}
                    onChange={(e) => setTouchScale(parseFloat(e.target.value))}
                    className="w-full h-1.5 bg-stone-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                  />
                </div>

                <div className="flex flex-col gap-0.5">
                  <div className="flex justify-between items-center">
                    <span className="text-stone-300 text-[11px]">{tr('settingsTouchOpacity')}</span>
                    <span className="text-amber-300 font-mono font-bold text-[10px]">{Math.round(touchOpacity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0.35"
                    max="1.0"
                    step="0.05"
                    value={touchOpacity}
                    onChange={(e) => setTouchOpacity(parseFloat(e.target.value))}
                    className="w-full h-1.5 bg-stone-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                  />
                </div>

                {viewMode === '3d' && (
                  <div className="flex flex-col gap-0.5">
                    <div className="flex justify-between items-center">
                      <span className="text-stone-300 text-[11px]">{tr('settingsTouchCamSens')}</span>
                      <span className="text-cyan-300 font-mono font-bold text-[10px]">{touchCameraSensitivity.toFixed(1)}x</span>
                    </div>
                    <input
                      type="range"
                      min="0.4"
                      max="2.5"
                      step="0.1"
                      value={touchCameraSensitivity}
                      onChange={(e) => setTouchCameraSensitivity(parseFloat(e.target.value))}
                      className="w-full h-1.5 bg-stone-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                    />
                  </div>
                )}
              </div>

              {/* Sound & Procedural Battle Music */}
              <div className="flex justify-between items-center text-xs border-t border-[#78350f]/40 pt-2">
                <span className="text-stone-300">{tr('settingsSound')}</span>
                <button
                  onClick={() => {
                    Sound.on = !Sound.on;
                    if (Sound.on) Sound.startBattleMusic();
                    else Sound.stopBattleMusic();
                    refreshUI();
                  }}
                  className="px-2.5 py-1 bg-[#292524] hover:bg-[#44403c] text-amber-300 border border-[#78350f] rounded-xs text-[11px] font-bold cursor-pointer"
                >
                  {Sound.on ? tr('settingsSoundOn') : tr('settingsSoundOff')}
                </button>
              </div>

              {/* Quick Save */}
              <div className="flex justify-between items-center text-xs">
                <span className="text-stone-300">{tr('settingsSaveLabel')}</span>
                <button
                  onClick={() => {
                    handleQuickSave();
                    Sound.coin();
                  }}
                  className="px-2.5 py-1 bg-[#292524] hover:bg-[#44403c] text-amber-200 border border-[#78350f] rounded-xs text-[11px] font-bold cursor-pointer font-serif"
                >
                  {tr('settingsSaveBtn')}
                </button>
              </div>

              {/* Combos & Parry Guide */}
              <button
                onClick={() => {
                  setSettingsOpen(false);
                  setModal('combos');
                }}
                className="w-full mt-1 py-1.5 bg-gradient-to-r from-[#78350f] to-[#b45309] text-amber-100 font-bold text-xs rounded-xs cursor-pointer hover:brightness-125 border border-amber-500/50"
              >
                {tr('settingsCombosBtn')}
              </button>
            </div>
          )}
        </div>

        {/* Dark Gothic Medieval Battle HUD: Enemy Vitality */}
        <div className="absolute top-[calc(3.6rem+env(safe-area-inset-top,0px))] sm:top-[calc(4.5rem+env(safe-area-inset-top,0px))] right-[max(0.625rem,env(safe-area-inset-right,0px))] sm:right-[max(1.25rem,env(safe-area-inset-right,0px))] z-20 pointer-events-none flex flex-col items-end gap-1 sm:gap-1.5">
          {/* Gothic Forged Iron Casing for Enemy HP */}
          <div className="relative p-0.5 sm:p-1 bg-gradient-to-b from-[#1c1917] via-[#09090b] to-[#18181b] border-2 border-[#b45309] rounded-sm shadow-[0_8px_25px_rgba(0,0,0,0.95),inset_0_1px_2px_rgba(251,191,36,0.4)] w-38 sm:w-64 md:w-80">
            {/* Gilded Corner Rivet Accents */}
            <div className="absolute -top-1 -left-1 w-2 h-2 sm:w-2.5 sm:h-2.5 bg-amber-400 border border-amber-950 rounded-xs shadow-[0_0_4px_#f59e0b]" />
            <div className="absolute -top-1 -right-1 w-2 h-2 sm:w-2.5 sm:h-2.5 bg-amber-400 border border-amber-950 rounded-xs shadow-[0_0_4px_#f59e0b]" />
            <div className="absolute -bottom-1 -left-1 w-2 h-2 sm:w-2.5 sm:h-2.5 bg-amber-400 border border-amber-950 rounded-xs shadow-[0_0_4px_#f59e0b]" />
            <div className="absolute -bottom-1 -right-1 w-2 h-2 sm:w-2.5 sm:h-2.5 bg-amber-400 border border-amber-950 rounded-xs shadow-[0_0_4px_#f59e0b]" />

            <div className="h-4.5 sm:h-5.5 bg-[#0a0505] overflow-hidden relative border border-black/80">
              <div
                style={{ width: `${hp2Pct}%` }}
                className="h-full bg-gradient-to-r from-[#831843] via-[#e11d48] to-[#fb7185] transition-all duration-300 shadow-[inset_0_2px_4px_rgba(254,205,211,0.5),0_0_15px_rgba(225,29,72,0.7)]"
              />
              {enemyPoison > 0 && (
                <div
                  style={{ width: `${Math.min(100, (enemyPoison / hp2Max) * 100)}%` }}
                  className="absolute bottom-0 right-0 h-1.5 bg-lime-500 shadow-[0_0_8px_#84cc16]"
                />
              )}
              <div className="absolute inset-0 flex justify-between items-center px-1.5 sm:px-2.5 text-[9px] sm:text-[11px] font-black tracking-wider text-rose-100 drop-shadow-[0_1px_3px_black]">
                <span className="font-mono text-amber-300">{hp2}/{hp2Max}</span>
                <span className="font-serif truncate max-w-[110px] sm:max-w-none">
                  💀 {enemyName}{enemyStance ? ` · ${enemyStance}` : ''}
                </span>
              </div>
            </div>
            {guard2Max > 0 && (
              <div className="h-2 sm:h-2.5 bg-[#070b14] overflow-hidden relative border-t border-black/90 mt-0.5">
                <div
                  style={{ width: `${Math.min(100, Math.max(0, (guard2 / guard2Max) * 100))}%` }}
                  className="h-full bg-gradient-to-r from-sky-700 via-cyan-400 to-amber-300 transition-all duration-200 shadow-[0_0_8px_rgba(56,189,248,0.65)]"
                />
                <div className="absolute inset-0 flex justify-between items-center px-1.5 sm:px-2 text-[7px] sm:text-[8px] font-bold tracking-wider text-sky-100/90 drop-shadow-[0_1px_2px_black]">
                  <span>{tr('hudEnemyShieldGuard')}</span>
                  <span className="font-mono">{guard2}/{guard2Max}</span>
                </div>
              </div>
            )}
          </div>

          {showExtendedHud && (
            <div className="hidden sm:flex justify-end gap-1.5 text-[10px] font-bold">
              <span className="text-amber-300 px-2.5 py-0.5 rounded-xs bg-black/80 border border-amber-600/70 shadow font-serif tracking-wide">
                {getDifficultyName(save.difficulty || 'normal', false, lang)}
              </span>
            </div>
          )}
        </div>

        {/* Chronicles-style Circular Minimap, Active Zone Pill & Collapsible Quests Tracker */}
        {viewMode === '3d' && modal === 'none' && !npcDialogKey && (
          <div className="absolute top-[calc(8.6rem+env(safe-area-inset-top,0px))] sm:top-[calc(9.5rem+env(safe-area-inset-top,0px))] right-[max(0.625rem,env(safe-area-inset-right,0px))] sm:right-[max(1.25rem,env(safe-area-inset-right,0px))] z-20 pointer-events-none">
            <MinimapQuestHud
              engineRef={engineRef}
              save={save}
              activeZoneId={activeZoneId}
              lang={lang}
            />
          </div>
        )}
        </>
        )}

        {/* Subterranean Crypt Edge Vignette (Matching The Rogue) */}
        <div className="pointer-events-none absolute inset-0 z-15 shadow-[inset_0_0_150px_rgba(2,4,8,0.95)]" />

        {/* Active Combat Buffs (Extended HUD only) */}
        {showBattleHud && showExtendedHud && buffs.length > 0 && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-20 flex gap-2 pointer-events-none">
          {buffs.map((b, i) => (
            <div
              key={i}
              className="px-2.5 py-0.5 rounded-full bg-slate-900/80 border border-amber-400/70 text-amber-300 text-[11px] font-extrabold shadow"
            >
              {b}
            </div>
          ))}
        </div>
        )}

        {/* Right-Side "CHAIN" Combo Counter (Extended HUD only) */}
        {showBattleHud && showExtendedHud && combo >= 1 && (
          <div className="absolute right-6 sm:right-10 top-1/2 -translate-y-1/2 z-25 pointer-events-none flex flex-col items-center select-none animate-in fade-in zoom-in duration-150">
            <div className="text-5xl sm:text-7xl font-black text-amber-400 font-mono tracking-tighter drop-shadow-[0_0_25px_rgba(251,191,36,0.95)] scale-110">
              {combo}
            </div>
            <div className="text-xs sm:text-sm font-black text-amber-300 tracking-[0.25em] font-serif border-b-2 border-amber-500 pb-0.5 shadow-sm">
              {tr('hudChain')}
            </div>
          </div>
        )}

        {/* Bottom Ability & Action Center (Desktop 4-Orb Spell Bar) */}
        {showBattleHud && !isTouchOrCompact && (
        <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-1.5 select-none">
          {/* Minimal Discrete Potion [1][2][3], Off-hand Torch [F] & Elemental Scrolls [7][8][9] Row */}
          <div className="flex items-center gap-2.5 flex-wrap justify-center">
            <div className="flex items-center gap-2.5 px-3 py-0.5 rounded-full bg-black/75 border border-stone-800/90 backdrop-blur-xs">
              {[1, 2, 3].map(l => {
                const pCount = save.bag.potions[`heal${l}`] || 0;
                return (
                  <button
                    key={l}
                    onClick={() => engineRef.current?.usePotion(l)}
                    className={`flex items-center gap-1 text-[10px] font-bold transition-all ${
                      pCount > 0
                        ? 'text-emerald-400 hover:text-emerald-200 cursor-pointer'
                        : 'text-stone-600 opacity-40 cursor-not-allowed'
                    }`}
                    title={tr('orbPotionTitle', { lvl: l, count: pCount })}
                  >
                    <span className="font-mono text-[9px] px-1 bg-stone-900 border border-stone-700 rounded text-amber-300">[{l}]</span>
                    <span>🧪</span>
                    <span className="font-mono">{pCount}</span>
                  </button>
                );
              })}
            </div>

            {viewMode === '3d' && (
              <>
                <button
                  onClick={handleToggleTorch}
                  className={`flex items-center gap-1.5 px-3 py-0.5 rounded-xs border text-[10px] font-bold cursor-pointer transition-colors ${
                    torchLit
                      ? 'bg-amber-950/90 border-amber-500/75 text-amber-200 shadow-[0_0_10px_rgba(245,158,11,0.3)]'
                      : 'bg-black/85 border-stone-700 text-stone-400 hover:text-stone-200'
                  }`}
                  title={tr('orbTorchTitle')}
                >
                  <span className="font-mono text-[9px] px-1 bg-stone-900 border border-amber-700/60 rounded-xs text-amber-300">[F]</span>
                  <span>{torchLit ? tr('orbTorchOn') : tr('orbTorchOff')}</span>
                </button>
                <button
                  onClick={() => {
                    engineRef.current?.toggleWeaponStance();
                    refreshUI();
                  }}
                  className={`flex items-center gap-1.5 px-3 py-0.5 rounded-xs border text-[10px] font-bold cursor-pointer transition-colors ${
                    weaponStance === 'sword'
                      ? 'bg-[#2a170a] border-amber-400 text-amber-200'
                      : 'bg-[#171226] border-purple-500/70 text-purple-200'
                  }`}
                  title={tr('orbStanceTitle')}
                >
                  <span className="font-mono text-[9px] px-1 bg-stone-900 border border-amber-700/60 rounded-xs text-amber-300">[T]</span>
                  <span>{weaponStance === 'sword' ? tr('orbStanceSword') : tr('orbStanceStaff')}</span>
                </button>
              </>
            )}

            {(save.altarGrimoireClaimed ||
              (save.bag.scrolls?.fire || 0) +
                (save.bag.scrolls?.lightning || 0) +
                (save.bag.scrolls?.necromancy || 0) >
                0) && (
              <div className="flex items-center gap-2.5 px-3 py-0.5 rounded-full bg-black/80 border border-amber-700/70 backdrop-blur-xs shadow-[0_0_12px_rgba(245,158,11,0.25)]">
                {(
                  [
                    ['fire', '7'],
                    ['lightning', '8'],
                    ['necromancy', '9']
                  ] as const
                ).map(([sId, hotkey]) => {
                  const sc = ELEMENTAL_SCROLLS[sId];
                  const scInfo = getScrollInfo(sId, lang);
                  const sCount = save.bag.scrolls?.[sId] || 0;
                  return (
                    <button
                      key={sId}
                      onClick={() => {
                        engineRef.current?.useElementalScroll(sId);
                        refreshUI();
                      }}
                      className={`flex items-center gap-1 text-[10px] font-bold transition-all ${
                        sCount > 0
                          ? 'text-amber-300 hover:text-white cursor-pointer'
                          : 'text-stone-600 opacity-40 cursor-not-allowed'
                      }`}
                      title={tr('orbScrollTitle', { name: scInfo.name, key: hotkey, effect: scInfo.effectText, count: sCount })}
                    >
                      <span className="font-mono text-[9px] px-1 bg-stone-900 border border-amber-700/60 rounded text-amber-300">
                        [{hotkey}]
                      </span>
                      <span>{sc.icon}</span>
                      <span className="font-mono">{sCount}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* 4 Circular Ability Orbs */}
          <div className="flex items-center justify-center gap-4 sm:gap-6">
            {/* Slot 1: Primary Attack (Magic Spell or Sword 3-Hit Combo / Riposte) */}
            <div className="flex flex-col items-center gap-1">
              <button
                onClick={() => {
                  const eng = engineRef.current;
                  if (eng && eng.running && !eng.paused) {
                    const aimDir = threeSceneRef.current?.getCurrentAimDirection();
                    const origin = threeSceneRef.current?.getPlayerStaffTipPosition();
                    eng.doShoot(aimDir, origin);
                    refreshUI();
                  }
                }}
                className={`group relative w-15 h-15 sm:w-17 sm:h-17 rounded-full bg-gradient-to-b from-[#241a12] via-[#0d0907] to-[#1a120c] border-2 ${
                  riposteReady ? 'border-yellow-300 shadow-[0_0_22px_rgba(253,224,71,0.8)]' : 'border-[#b45309]'
                } shadow-[0_6px_20px_rgba(0,0,0,0.95),inset_0_2px_4px_rgba(251,191,36,0.3)] hover:scale-105 active:scale-95 transition-all cursor-pointer flex items-center justify-center overflow-hidden`}
                title={
                  weaponStance === 'sword'
                    ? tr('orbPrimarySwordTitle')
                    : tr('orbPrimarySpellTitle', {
                        name: save.activeSpell ? getSpellName(save.activeSpell, lang) : tr('orbPrimaryAttackDefault')
                      })
                }
              >
                <div className="absolute inset-0 rounded-full border border-amber-500/40 opacity-70 group-hover:opacity-100 transition-opacity" />
                <div className="text-2xl sm:text-3xl drop-shadow-[0_0_12px_rgba(245,158,11,0.85)]">
                  {riposteReady ? '⚡' : weaponStance === 'sword' ? '⚔' : SPELLS[save.activeSpell]?.icon || '🔥'}
                </div>
                <div className="absolute inset-0 rounded-full bg-radial from-transparent via-transparent to-black/60 pointer-events-none" />
              </button>
              <span className="px-2 py-0.5 rounded-xs bg-black/85 border border-[#78350f]/80 text-[10px] sm:text-[11px] font-black text-amber-300 font-serif tracking-wider shadow">
                {riposteReady
                  ? tr('orbPrimaryRiposteLabel')
                  : weaponStance === 'sword'
                    ? tr('orbPrimarySwordLabel', { step: comboStep + 1 })
                    : tr('orbPrimaryLeftClick')}
              </span>
            </div>

            {/* Slot 2: Tactical Mobility / Dash (Space) */}
            <div className="flex flex-col items-center gap-1">
              <button
                onClick={() => {
                  const eng = engineRef.current;
                  if (eng && eng.running) {
                    eng.doJump();
                    refreshUI();
                  }
                }}
                className="group relative w-15 h-15 sm:w-17 sm:h-17 rounded-full bg-gradient-to-b from-[#1e1b4b] via-[#0f172a] to-[#18181b] border-2 border-indigo-500/80 shadow-[0_6px_20px_rgba(0,0,0,0.95),inset_0_2px_4px_rgba(129,140,248,0.4)] hover:scale-105 active:scale-95 transition-all cursor-pointer flex items-center justify-center overflow-hidden"
                title={tr('orbJumpTitle')}
              >
                <div className="absolute w-8 h-8 rotate-45 border border-indigo-400/50 bg-indigo-900/30" />
                <div className="relative text-2xl sm:text-3xl text-indigo-300 drop-shadow-[0_0_12px_rgba(99,102,241,0.9)]">
                  ⚡
                </div>
              </button>
              <span className="px-2.5 py-0.5 rounded-full bg-black/85 border border-indigo-900 text-[10px] sm:text-[11px] font-black text-amber-300 font-serif tracking-wider shadow">
                Space
              </span>
            </div>

            {/* Slot 3: Barrier / Shield / Parry (Right click) */}
            <div className="flex flex-col items-center gap-1">
              <button
                onPointerDown={() => {
                  if (engineRef.current) engineRef.current.keys.block = true;
                  refreshUI();
                }}
                onPointerUp={() => {
                  if (engineRef.current) engineRef.current.keys.block = false;
                  refreshUI();
                }}
                onPointerLeave={() => {
                  if (engineRef.current) engineRef.current.keys.block = false;
                  refreshUI();
                }}
                className="group relative w-15 h-15 sm:w-17 sm:h-17 rounded-full bg-gradient-to-b from-[#083344] via-[#091520] to-[#04121a] border-2 border-cyan-500/80 shadow-[0_6px_20px_rgba(0,0,0,0.95),inset_0_2px_4px_rgba(34,211,238,0.4)] hover:scale-105 active:scale-95 transition-all cursor-pointer flex items-center justify-center overflow-hidden"
                title={tr('orbBlockTitle')}
              >
                <div className="text-2xl sm:text-3xl text-cyan-300 drop-shadow-[0_0_12px_rgba(6,182,212,0.9)]">
                  🌊
                </div>
              </button>
              <span className="px-2 py-0.5 rounded-full bg-black/85 border border-cyan-900 text-[10px] sm:text-[11px] font-black text-amber-300 font-serif tracking-wider shadow">
                {tr('orbBlockRightClick')}
              </span>
            </div>

            {/* Slot 3.5: Power Lunge / Close-Range Strike / Shield Bash (G / Middle Click) */}
            <div className="flex flex-col items-center gap-1">
              <button
                onClick={() => {
                  const eng = engineRef.current;
                  if (eng && eng.running && !eng.paused) {
                    eng.doPlayerMelee();
                    refreshUI();
                  }
                }}
                className={`group relative w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-b from-[#2b1a12] via-[#120b07] to-[#1a0f08] border-2 ${
                  riposteReady ? 'border-yellow-300 shadow-[0_0_18px_rgba(253,224,71,0.75)]' : 'border-amber-600/85'
                } shadow-[0_6px_20px_rgba(0,0,0,0.95),inset_0_2px_4px_rgba(251,191,36,0.35)] hover:scale-105 active:scale-95 transition-all cursor-pointer flex items-center justify-center overflow-hidden`}
                title={
                  weaponStance === 'sword'
                    ? tr('orbMeleeSwordTitle')
                    : tr('orbMeleeStaffTitle')
                }
              >
                <div className="text-2xl sm:text-3xl text-amber-300 drop-shadow-[0_0_10px_rgba(245,158,11,0.85)]">
                  {riposteReady ? '⚡' : weaponStance === 'sword' ? '🗡' : '⚔'}
                </div>
              </button>
              <span className="px-2 py-0.5 rounded-xs bg-black/85 border border-[#78350f]/80 text-[10px] sm:text-[11px] font-black text-amber-300 font-serif tracking-wider shadow">
                {riposteReady
                  ? tr('orbMeleeCounterLabel')
                  : weaponStance === 'sword'
                    ? tr('orbMeleeLungeLabel')
                    : tr('orbMeleeDefaultLabel')}
              </span>
            </div>

            {/* Slot 4: Ultimate / Cataclysm (Q) with Radial SVG Cooldown Sweep */}
            <div className="flex flex-col items-center gap-1">
              <button
                onClick={() => {
                  engineRef.current?.doUltimate();
                  refreshUI();
                }}
                className={`group relative w-15 h-15 sm:w-17 sm:h-17 rounded-full bg-gradient-to-b from-[#2a1708] via-[#120a04] to-[#1f0f04] shadow-[0_6px_20px_rgba(0,0,0,0.95)] hover:scale-105 active:scale-95 transition-all cursor-pointer flex items-center justify-center overflow-hidden ${
                  ult >= 100
                    ? 'border-2 border-amber-300 shadow-[0_0_25px_rgba(251,191,36,0.95)] animate-pulse'
                    : 'border-2 border-[#78350f]'
                }`}
                title={tr('orbUltTitle', { pct: Math.floor(ult) })}
              >
                {/* SVG Radial Cooldown Sweep Arc */}
                <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none" viewBox="0 0 68 68">
                  <circle
                    cx="34"
                    cy="34"
                    r="30"
                    fill="none"
                    stroke={ult >= 100 ? '#fbbf24' : '#f59e0b'}
                    strokeWidth="3.5"
                    strokeDasharray={188.5}
                    strokeDashoffset={188.5 - (Math.min(100, ult) / 100) * 188.5}
                    strokeLinecap="round"
                    className="transition-all duration-150"
                  />
                </svg>

                {/* Ultimate Icon */}
                <div className={`text-2xl sm:text-3xl transition-transform ${ult >= 100 ? 'text-amber-300 scale-110 drop-shadow-[0_0_15px_#f59e0b]' : 'text-amber-500/70'}`}>
                  {ult >= 100 ? '🌟' : '⭐'}
                </div>
              </button>
              <span className={`px-3 py-0.5 rounded-full border text-[10px] sm:text-[11px] font-black font-serif tracking-wider shadow ${
                ult >= 100
                  ? 'bg-amber-500 text-stone-950 border-amber-200 animate-pulse'
                  : 'bg-black/85 text-amber-300 border-[#78350f]'
              }`}>
                Q
              </span>
            </div>
          </div>
        </div>
        )}

        {/* Responsive Multi-Touch Mobile & Tablet Controls */}
        {isTouchOrCompact && modal === 'none' && !isLoading && (
          <MobileTouchControls
            engineRef={engineRef}
            threeSceneRef={threeSceneRef}
            save={save}
            ult={ult}
            viewMode={viewMode}
            cameraMode={cameraMode}
            torchLit={torchLit}
            weaponStance={weaponStance}
            riposteReady={riposteReady}
            nearbyLoot={nearbyLoot}
            touchScale={touchScale}
            touchOpacity={touchOpacity}
            onToggleCamera={() => {
              setCameraMode(prev => (prev === 'first_person' ? 'free' : 'first_person'));
              Sound.coin();
            }}
            onToggleTorch={handleToggleTorch}
            onRefreshUI={refreshUI}
          />
        )}

        {/* ═══════════ MODALS ═══════════ */}

        {/* Lightweight Frameless Start Menu over Live 3D Scene */}
        {modal === 'menu' && (() => {
          const today = new Date().toDateString();
          const dailyUnclaimed = canClaimDailyToday(save.dailyRewards);
          const nextDay = getNextClaimDay(save.dailyRewards);
          const nextDailyReward = (DAILY_REWARD_SCHEDULE[nextDay - 1] || DAILY_REWARD_SCHEDULE[0]).coins;
          const usedMenuAds = save.monetization?.menuAdDate === today ? (save.monetization?.menuAdCount || 0) : 0;
          const canWatchMenuAd = usedMenuAds < MENU_AD_DAILY_LIMIT;
          return (
            <div className="absolute inset-0 z-50 flex items-center justify-center bg-gradient-to-b from-black/35 via-black/45 to-black/75 overflow-y-auto safe-pt safe-pb px-4 sm:px-6">
              <div className="w-full max-w-md my-auto py-3 flex flex-col items-center text-center gap-3.5 sm:gap-4.5">
                <div className="flex flex-col items-center gap-1.5">
                  <h1 className="font-serif text-3xl sm:text-5xl font-black tracking-[0.14em] uppercase text-amber-200 drop-shadow-[0_4px_24px_rgba(0,0,0,0.95)] text-balance">
                    {tr('gameTitle')}
                  </h1>
                  <div className="px-3.5 py-1 rounded-full bg-black/60 border border-amber-400/35 text-xs sm:text-sm font-black font-mono text-amber-300 shadow">
                    🪙 {save.coins.toLocaleString(LANGUAGE_META[lang].locale)} {tr('menuCoinsUnit')}
                  </div>
                </div>

                {/* 3-Language Switcher (RU / EN / ZH) */}
                <div
                  role="group"
                  aria-label={tr('menuLangAria')}
                  className="flex items-center justify-center gap-1 p-1 rounded-xl bg-black/55 border border-amber-400/25 backdrop-blur-xs"
                >
                  {SUPPORTED_LANGUAGES.map(code => {
                    const active = lang === code;
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => {
                          handleChangeLanguage(code, true);
                          Sound.coin();
                        }}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                          active
                            ? 'bg-amber-400 text-slate-950 shadow'
                            : 'text-amber-100/75 hover:text-amber-100 hover:bg-white/5'
                        }`}
                      >
                        {LANGUAGE_META[code].menuLabel}
                      </button>
                    );
                  })}
                </div>

                {/* Compact Single-Row Difficulty Switcher */}
                <div className="flex flex-wrap sm:flex-nowrap items-center justify-center gap-1 p-1 rounded-xl bg-black/50 border border-amber-400/20">
                  {(['easy', 'normal', 'hard', 'legendary'] as const).map(dKey => {
                    const label = getDifficultyName(dKey, true, lang);
                    const active = (save.difficulty || 'normal') === dKey;
                    return (
                      <button
                        key={dKey}
                        onClick={() => {
                          handleUpdateSave(s => { s.difficulty = dKey; });
                          Sound.coin();
                        }}
                        className={`px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                          active
                            ? 'bg-amber-400 text-slate-950'
                            : 'text-amber-100/75 hover:text-amber-100 hover:bg-white/5'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>

                <div className="w-full max-w-xs flex flex-col gap-2">
                  {saveInfo.hasProgress && (
                    <button
                      type="button"
                      onClick={handleContinueGame}
                      className="w-full min-h-[48px] py-2.5 px-6 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-base tracking-[0.14em] uppercase cursor-pointer shadow-[0_10px_30px_rgba(0,0,0,0.75)] active:scale-[0.98] transition-all whitespace-nowrap"
                    >
                      {tr('menuContinue')}
                    </button>
                  )}

                  {save.unlockedFreeWorld && (
                    <button
                      type="button"
                      onClick={handleEnterFreeWorld}
                      className="w-full min-h-[44px] py-2.5 px-6 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white border border-emerald-300/60 font-black text-xs sm:text-sm tracking-[0.12em] uppercase cursor-pointer shadow-[0_8px_24px_rgba(0,0,0,0.75)] active:scale-[0.98] transition-all whitespace-nowrap"
                    >
                      {tr('menuEnterFreeWorld')}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleNewGame}
                    className={`w-full min-h-[44px] py-2.5 px-6 rounded-xl font-black text-sm tracking-[0.14em] uppercase cursor-pointer active:scale-[0.98] transition-all whitespace-nowrap ${
                      saveInfo.hasProgress
                        ? 'bg-[#1a1028]/90 hover:bg-[#28183d] text-amber-100 border border-amber-400/40'
                        : 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-[0_10px_30px_rgba(0,0,0,0.75)]'
                    }`}
                  >
                    {save.unlockedFreeWorld ? tr('menuStartCastle') : tr('menuNewGame')}
                  </button>

                  {saveInfo.hasProgress && saveInfo.checkpointLabel && (
                    <div className="text-[11px] text-amber-100/80 font-mono tabular-nums pt-0.5">
                      {saveInfo.checkpointLabel} · {saveInfo.coins} {tr('menuCoinsUnit')}
                    </div>
                  )}

                  {/* Daily Bonus & Rewarded Coins / Treasury Strip */}
                  <div className="flex flex-col gap-1.5 pt-1">
                    {dailyUnclaimed && (
                      <button
                        type="button"
                        onClick={() => {
                          Sound.coin();
                          setModal('monthly');
                        }}
                        className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-amber-500/90 to-orange-500/90 hover:brightness-110 text-slate-950 font-black text-xs tracking-wide cursor-pointer shadow-lg animate-pulse"
                      >
                        {tr('menuDailyBtn', { reward: nextDailyReward })}
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={!canWatchMenuAd}
                      onClick={() => startRewardedAd('menu', 'menu')}
                      className={`w-full py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                        canWatchMenuAd
                          ? 'bg-gradient-to-r from-purple-700/85 to-indigo-700/85 hover:from-purple-600 hover:to-indigo-600 text-amber-100 border-purple-400/50 cursor-pointer shadow'
                          : 'bg-black/45 text-slate-400 border-white/10 cursor-not-allowed'
                      }`}
                    >
                      {canWatchMenuAd
                        ? tr('menuFreeCoinsAdBtn', {
                            reward: MENU_AD_REWARD_COINS,
                            used: usedMenuAds,
                            limit: MENU_AD_DAILY_LIMIT
                          })
                        : tr('menuFreeCoinsLimitBtn', { limit: MENU_AD_DAILY_LIMIT })}
                    </button>

                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          Sound.coin();
                          setShopInitialTab('treasury');
                          setModal('shop');
                        }}
                        className="py-2 px-2 rounded-xl bg-amber-950/75 hover:bg-amber-900/80 text-amber-200 border border-amber-400/40 text-[11px] font-bold cursor-pointer transition-colors"
                      >
                        {tr('menuTreasuryBtn')}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          Sound.coin();
                          setModal('monthly');
                        }}
                        className="py-2 px-2 rounded-xl bg-purple-950/70 hover:bg-purple-900/80 text-purple-200 border border-purple-400/35 text-[11px] font-bold cursor-pointer transition-colors"
                      >
                        {tr('menuMonthlyBtn')}
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setModal('saves')}
                    className="py-1.5 text-xs font-semibold text-amber-200/80 hover:text-amber-100 underline underline-offset-4 cursor-pointer whitespace-nowrap"
                  >
                    {tr('menuSavesProfile')}
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Lazy-loaded Heavy RPG Modals */}
        <Suspense fallback={null}>
          {modal === 'grimoire' && (
            <GrimoireReaderModal
              onClaim={() => closeGrimoireReader(true)}
              onCloseOnly={() => closeGrimoireReader(false)}
            />
          )}

          {modal === 'locations' && (
            <LocationsModal
              save={save}
              onClose={closeSubModal}
              onSelectLocation={locId => {
                handleUpdateSave(s => { s.selectedLocation = locId; });
                if (viewModeRef.current === '2d') {
                  engineRef.current?.buildBgCache();
                }
                Sound.power();
              }}
              onRefresh={refreshUI}
              onUpdateSave={handleUpdateSave}
            />
          )}

          {modal === 'monthly' && (
            <MonthlyModal
              save={save}
              onClose={closeSubModal}
              onClaim={handleClaimDailyCalendar}
            />
          )}

          {modal === 'saves' && (
            <SavesModal
              save={save}
              onClose={closeSubModal}
              onLoaded={(newSave, importedEnv) => {
                if (importedEnv?.payload.settings.language) {
                  setCurrentLanguage(importedEnv.payload.settings.language);
                }
                if (engineRef.current) {
                  engineRef.current.save = newSave;
                  if (importedEnv?.payload.settings.viewMode) {
                    setViewMode(importedEnv.payload.settings.viewMode);
                    engineRef.current.is3DMode = importedEnv.payload.settings.viewMode === '3d';
                  }
                  if (importedEnv?.payload.settings.mouseSensitivity !== undefined) {
                    setMouseSensitivity(importedEnv.payload.settings.mouseSensitivity);
                  }
                  if (importedEnv?.payload.settings.touchControlsMode) {
                    touchControlsManualRef.current = Boolean(importedEnv.payload.settings.touchControlsManual);
                    setTouchControlsMode(importedEnv.payload.settings.touchControlsMode);
                  }
                  if (importedEnv?.payload.settings.touchScale !== undefined) {
                    setTouchScale(importedEnv.payload.settings.touchScale);
                  }
                  if (importedEnv?.payload.settings.touchOpacity !== undefined) {
                    setTouchOpacity(importedEnv.payload.settings.touchOpacity);
                  }
                  if (importedEnv?.payload.settings.touchCameraSensitivity !== undefined) {
                    setTouchCameraSensitivity(importedEnv.payload.settings.touchCameraSensitivity);
                  }
                  if (viewModeRef.current === '2d') {
                    engineRef.current.buildBgCache();
                  }
                }
                setSave(newSave);
                refreshSaveInfo();
                refreshUI();
              }}
              onCareerReset={(freshSave) => {
                if (engineRef.current) {
                  engineRef.current.running = false;
                  engineRef.current.paused = true;
                  engineRef.current.winner = null;
                  engineRef.current.save = freshSave;
                  engineRef.current.buildBgCache();
                }
                threeSceneRef.current?.openCastleGate(false);
                threeSceneRef.current?.setMenuVista(true);
                setGateUnlocked(false);
                setSave(freshSave);
                setModal('menu');
                refreshSaveInfo();
                refreshUI();
              }}
            />
          )}

          {modal === 'shop' && (
            <ShopModal
              save={save}
              initialTab={shopInitialTab}
              onClose={closeSubModal}
              onRefresh={refreshUI}
              onUpdateSave={handleUpdateSave}
              onWatchMenuAd={() => startRewardedAd('menu', 'shop')}
              onRequestPurchase={handleRequestPurchase}
            />
          )}
        </Suspense>

        {/* Elemental Mage NPC Branching Dialog Modal */}
        {npcDialogKey && modal === 'none' && (
          <NpcDialogModal
            npcKey={npcDialogKey}
            save={save}
            lang={lang}
            onSelectOption={(opt: DialogOption) => {
              const eng = engineRef.current;
              if (!eng) return;
              eng.triggerNpcDialogOption(npcDialogKey, opt);
              persistCurrentState('npc_dialog', true);
              refreshUI();
            }}
            onClose={() => {
              setNpcDialogKey(null);
              const eng = engineRef.current;
              if (eng) eng.paused = false;
              refreshUI();
            }}
          />
        )}

        {/* Bag Modal */}
        {modal === 'bag' && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-4">
            <div className="w-[880px] max-w-full max-h-[92dvh] flex flex-col bg-gradient-to-br from-[#2a174d] to-[#120824] border border-amber-400/50 rounded-3xl p-4 sm:p-6 shadow-2xl overflow-y-auto">
              <div className="text-center mb-2">
                <h2 className="text-xl sm:text-2xl font-black text-amber-400 tracking-widest">{tr('bagTitle')}</h2>
                <p className="text-xs text-purple-300">
                  {tr('bagSubtitle')}
                </p>
              </div>

              {/* Bag Tabs (RPG Hero / Gear ★ / Story + Classic Inventory) */}
              <div className="flex justify-center flex-wrap gap-1.5 sm:gap-2 my-3">
                <button
                  onClick={() => {
                    setBagTab('hero');
                    setSelectedBagItem(null);
                  }}
                  className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs font-bold cursor-pointer transition-all flex items-center gap-1 ${
                    bagTab === 'hero'
                      ? 'bg-amber-400 text-slate-950 shadow-[0_0_15px_#fbbf24]'
                      : 'bg-purple-950/60 text-amber-200 border border-amber-500/40 hover:bg-purple-900'
                  }`}
                >
                  <span>{tr('bagTabHero')}</span>
                  {(save.skillPoints || 0) > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full bg-emerald-500 text-slate-950 text-[10px] font-black">
                      +{save.skillPoints}
                    </span>
                  )}
                </button>

                <button
                  onClick={() => {
                    setBagTab('gear');
                    setSelectedBagItem(null);
                  }}
                  className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                    bagTab === 'gear'
                      ? 'bg-amber-400 text-slate-950 shadow-[0_0_15px_#fbbf24]'
                      : 'bg-purple-950/60 text-amber-200 border border-amber-500/40 hover:bg-purple-900'
                  }`}
                >
                  {tr('bagTabGear')}
                </button>

                <button
                  onClick={() => {
                    setBagTab('story');
                    setSelectedBagItem(null);
                  }}
                  className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                    bagTab === 'story'
                      ? 'bg-amber-400 text-slate-950 shadow-[0_0_15px_#fbbf24]'
                      : 'bg-purple-950/60 text-amber-200 border border-amber-500/40 hover:bg-purple-900'
                  }`}
                >
                  {tr('bagTabStory')}
                </button>

                {Object.entries(BAG_CATEGORIES).map(([catKey]) => (
                  <button
                    key={catKey}
                    onClick={() => {
                      setBagTab(catKey);
                      setSelectedBagItem(null);
                    }}
                    className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                      bagTab === catKey
                        ? 'bg-amber-400 text-slate-950 shadow-[0_0_15px_#fbbf24]'
                        : 'bg-purple-950/60 text-purple-200 border border-purple-500/30 hover:bg-purple-900'
                    }`}
                  >
                    {getBagCategoryLabel(catKey, lang)}
                  </button>
                ))}
              </div>

              {bagTab === 'hero' ? (
                <div className="flex flex-col gap-3 p-3 bg-black/40 rounded-2xl border border-amber-500/30">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-amber-500/20">
                    <div className="text-sm font-black text-amber-300 font-serif">
                      {tr('hudLevelShort')} {save.playerLevel || 1} · {save.playerXP || 0} XP
                    </div>
                    <div className="px-3 py-1 rounded-full bg-emerald-950/80 border border-emerald-400/60 text-xs font-black text-emerald-300">
                      {tr('heroLpAvailable', { lp: save.skillPoints || 0 })}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {HERO_SKILL_META.map(skill => {
                      const lvl = save.skills?.[skill.key as keyof HeroSkillsLP] ?? 1;
                      const canSpend = (save.skillPoints || 0) > 0;
                      return (
                        <div
                          key={skill.key}
                          className="p-3 rounded-xl bg-purple-950/50 border border-purple-500/30 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 text-sm font-black text-amber-100">
                              <span>{skill.icon}</span>
                              <span>{skill.name[lang] || skill.name.ru}</span>
                              <span className="ml-1 px-1.5 py-0.5 rounded bg-black/50 text-[10px] font-mono text-amber-300">
                                {tr('heroStatLevel', { lvl })}
                              </span>
                            </div>
                            <div className="text-[11px] text-purple-200/85 mt-0.5 leading-snug">
                              {skill.desc[lang] || skill.desc.ru}
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={!canSpend}
                            onClick={() => {
                              const eng = engineRef.current;
                              if (eng && eng.spendSkillPoint(skill.key)) {
                                persistCurrentState('skill_lp', true);
                                refreshUI();
                              }
                            }}
                            className={`shrink-0 min-h-[44px] px-3 py-2 rounded-xl text-xs font-black transition-all ${
                              canSpend
                                ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer shadow active:scale-95'
                                : 'bg-slate-800/80 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            +1 LP
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : bagTab === 'gear' ? (
                <div className="flex flex-col gap-3 p-3 bg-black/40 rounded-2xl border border-amber-500/30">
                  {Object.values(save.gearInventory || {}).every(v => !v) && (
                    <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-500/40 text-xs text-amber-200 text-center">
                      {tr('heroNoGearYet')}
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {Object.values(RPG_GEAR_CATALOG).map(g => {
                      const count = save.gearInventory?.[g.id] || 0;
                      const rank = save.itemRanks?.[g.id] || 1;
                      const mult = getGearRankMultiplier(rank);
                      const isEquipped =
                        save.equippedSword === g.id ||
                        save.equippedShield === g.id ||
                        save.equippedCard === g.id;
                      const canFuse = count >= 2;
                      return (
                        <div
                          key={g.id}
                          style={{ borderColor: isEquipped ? '#fbbf24' : count > 0 ? `${g.color}66` : 'rgba(255,255,255,0.08)' }}
                          className={`p-3 rounded-xl border bg-purple-950/40 flex flex-col justify-between gap-2 ${
                            count <= 0 ? 'opacity-45' : ''
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-2xl shrink-0">{g.icon}</span>
                              <div className="min-w-0">
                                <div className="text-xs sm:text-sm font-black text-amber-100 truncate">
                                  {g.name[lang] || g.name.ru}
                                </div>
                                <div className="text-[10px] font-mono text-amber-300">
                                  {'★'.repeat(Math.min(5, rank))} ({Math.round(mult * 100)}%) · ×{count}
                                </div>
                              </div>
                            </div>
                            {isEquipped && (
                              <span className="shrink-0 px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400 text-[10px] font-black text-emerald-300">
                                {tr('heroEquippedBadge')}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-purple-200/85 leading-snug">
                            {g.desc[lang] || g.desc.ru}
                          </div>
                          <div className="flex items-center gap-2 pt-1">
                            <button
                              type="button"
                              disabled={count < 1 || isEquipped}
                              onClick={() => {
                                const eng = engineRef.current;
                                if (eng && eng.equipGearItem(g.id)) {
                                  persistCurrentState('equip_gear', true);
                                  refreshUI();
                                }
                              }}
                              className={`flex-1 min-h-[44px] py-1.5 px-2.5 rounded-xl text-xs font-black transition-all ${
                                count >= 1 && !isEquipped
                                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                              }`}
                            >
                              {isEquipped ? tr('heroEquippedBadge') : tr('heroEquipBtn')}
                            </button>
                            <button
                              type="button"
                              disabled={!canFuse}
                              onClick={() => {
                                const eng = engineRef.current;
                                if (eng && eng.fuseGearItem(g.id)) {
                                  persistCurrentState('fuse_gear', true);
                                  refreshUI();
                                }
                              }}
                              className={`flex-1 min-h-[44px] py-1.5 px-2.5 rounded-xl text-xs font-black transition-all ${
                                canFuse
                                  ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer shadow'
                                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                              }`}
                            >
                              {canFuse ? tr('heroFuseBtn') : tr('heroFuseNeed2')}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : bagTab === 'story' ? (
                <div className="flex flex-col gap-2.5 p-3 bg-black/40 rounded-2xl border border-amber-500/30 max-h-[52dvh] overflow-y-auto">
                  {STORY_QUEST_DEFS.map(q => {
                    const st = save.storyQuests?.[q.id] || { prog: 0, done: false };
                    const done = st.done || st.prog >= q.target;
                    const pct = Math.min(100, (Math.min(q.target, st.prog) / q.target) * 100);
                    return (
                      <div
                        key={q.id}
                        className={`p-3 rounded-xl border ${
                          done
                            ? 'bg-emerald-950/35 border-emerald-500/45'
                            : 'bg-purple-950/40 border-purple-500/30'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs font-black">
                          <span className="text-amber-100 flex items-center gap-1.5">
                            <span>{q.icon}</span>
                            <span>{q.title[lang] || q.title.ru}</span>
                          </span>
                          <span className={done ? 'text-emerald-300' : 'text-amber-300 font-mono'}>
                            {done ? tr('storyQuestDoneBadge') : `${st.prog}/${q.target}`}
                          </span>
                        </div>
                        <div className="text-[11px] text-purple-200/85 mt-1">{q.desc[lang] || q.desc.ru}</div>
                        <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden mt-2">
                          <div
                            style={{ width: `${pct}%` }}
                            className={`h-full transition-all ${done ? 'bg-emerald-400' : 'bg-amber-400'}`}
                          />
                        </div>
                        <div className="text-[10px] text-amber-300/85 font-bold mt-1">
                          {tr('storyQuestReward', { coins: q.rewardCoins, xp: q.rewardXp })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <>
                  {/* Bag Grid */}
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 p-2.5 sm:p-3 bg-black/40 rounded-2xl border border-purple-500/30 min-h-[180px]">
                    {BAG_CATEGORIES[bagTab]?.items.map(item => {
                      const itemInfo = getBagItemInfo(bagTab, item.id, lang);
                      let count = 0;
                      if (bagTab === 'wands') {
                        count = save.bag.wands[parseInt(item.id, 10)] || (save.activeWand === parseInt(item.id, 10) ? 1 : 0);
                      } else if (bagTab === 'cards') {
                        count = save.bag.cards[item.id] || (save.unlocked.spells[item.id] ? 1 : 0);
                      } else if (bagTab === 'potions') {
                        count = save.bag.potions[item.id] || 0;
                      } else if (bagTab === 'herbs') {
                        count = save.bag.herbs[item.id] || 0;
                      } else if (bagTab === 'scrolls') {
                        count = save.bag.scrolls?.[item.id as ElementalScrollId] || 0;
                      } else {
                        count = save.bag.misc[item.id] || 0;
                      }

                      const isSelected = selectedBagItem?.item.id === item.id;

                      return (
                        <div
                          key={item.id}
                          onClick={() => setSelectedBagItem({ item, category: bagTab })}
                          className={`relative aspect-square rounded-xl p-2 flex flex-col items-center justify-center cursor-pointer transition-all border ${
                            isSelected
                              ? 'border-amber-400 bg-purple-900/80 shadow-[0_0_15px_#fbbf24]'
                              : count > 0
                              ? 'border-purple-500/30 bg-purple-950/40 hover:border-amber-400/60'
                              : 'border-white/5 bg-black/20 opacity-30 cursor-default'
                          }`}
                        >
                          <div className="text-3xl drop-shadow">{item.icon}</div>
                          <div className="text-[10px] text-slate-300 font-bold mt-1 text-center truncate w-full">
                            {itemInfo.name}
                          </div>
                          {count > 0 && (
                            <div className="absolute bottom-1 right-2 text-[10px] font-black text-amber-300 font-mono">
                              ×{count}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Bag Detail Pane */}
                  <div className="mt-4 p-4 rounded-xl bg-purple-950/40 border border-purple-500/30 flex items-center justify-between gap-4">
                    {selectedBagItem ? (
                      (() => {
                        const cat = selectedBagItem.category;
                        const id = selectedBagItem.item.id;
                        const selInfo = getBagItemInfo(cat, id, lang);
                        const selCount =
                          cat === 'wands'
                            ? save.bag.wands[parseInt(id, 10)] || (save.unlocked.wands[parseInt(id, 10)] ? 1 : 0)
                            : cat === 'cards'
                            ? save.bag.cards[id] || (save.unlocked.spells[id] ? 1 : 0)
                            : cat === 'potions'
                            ? save.bag.potions[id] || 0
                            : cat === 'herbs'
                            ? save.bag.herbs[id] || 0
                            : cat === 'scrolls'
                            ? save.bag.scrolls?.[id as ElementalScrollId] || 0
                            : save.bag.misc[id] || 0;
                        const canUse = selCount > 0;
                        return (
                          <>
                            <div className="flex items-center gap-3">
                              <span className="text-4xl">{selectedBagItem.item.icon}</span>
                              <div>
                                <div className="font-black text-amber-400 text-sm">
                                  {selInfo.name} <span className="text-xs font-mono text-purple-300">×{selCount}</span>
                                </div>
                                <div className="text-xs text-purple-200 mt-0.5">{selInfo.desc}</div>
                              </div>
                            </div>
                            <button
                              disabled={!canUse}
                              onClick={() => handleUseBagItem(selectedBagItem.item, selectedBagItem.category)}
                              className={`px-5 py-2.5 font-bold text-xs rounded-xl shadow-lg whitespace-nowrap transition-all ${
                                canUse
                                  ? 'bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 text-white cursor-pointer active:scale-95'
                                  : 'bg-slate-800 text-slate-500 cursor-not-allowed opacity-60'
                              }`}
                            >
                              {canUse ? tr('bagUseBtn') : tr('bagEmptyBtn')}
                            </button>
                          </>
                        );
                      })()
                    ) : (
                      <div className="text-xs text-purple-300">
                        {tr('bagSelectPrompt')}
                      </div>
                    )}
                  </div>
                </>
              )}

              <button
                onClick={closeSubModal}
                className="mt-4 py-2.5 bg-purple-900/60 hover:bg-purple-800 text-white font-bold text-xs rounded-xl border border-purple-400/30 cursor-pointer"
              >
                {tr('bagCloseBtn')}
              </button>
            </div>
          </div>
        )}

        {/* Quests Modal */}
        {modal === 'quests' && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
            <div className="w-[520px] max-w-full bg-gradient-to-br from-[#2a174d] to-[#120824] border border-amber-400/50 rounded-3xl p-6 shadow-2xl">
              <h2 className="text-2xl font-black text-amber-400 text-center tracking-wider mb-4">
                {tr('questsTitle')}
              </h2>
              <div className="flex flex-col gap-3">
                {save.dailyQuests.quests?.map((q, i) => {
                  const done = q.prog >= q.target;
                  const claimed = save.dailyQuests.claimed[i];
                  return (
                    <div key={q.id} className="p-3.5 bg-black/40 rounded-xl border border-purple-500/30">
                      <div className="flex justify-between items-center text-xs font-bold mb-1.5">
                        <span>{getQuestText(q.id, q.text, lang)}</span>
                        <span className="text-amber-400">+{q.reward} 🪙</span>
                      </div>
                      <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden">
                        <div
                          style={{ width: `${Math.min(100, (q.prog / q.target) * 100)}%` }}
                          className="h-full bg-gradient-to-r from-emerald-500 to-green-400"
                        />
                      </div>
                      {done && !claimed && (
                        <button
                          onClick={() => {
                            if (engineRef.current) {
                              engineRef.current.save.dailyQuests.claimed[i] = true;
                              engineRef.current.save.coins += q.reward;
                              persistCurrentState('quest_claim', true);
                              Sound.coin();
                              refreshUI();
                            }
                          }}
                          className="mt-2.5 w-full py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-lg cursor-pointer"
                        >
                          {tr('questsClaimBtn')}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
              <button
                onClick={closeSubModal}
                className="mt-5 w-full py-2.5 bg-purple-900/60 hover:bg-purple-800 text-white font-bold text-xs rounded-xl cursor-pointer"
              >
                {tr('questsBackBtn')}
              </button>
            </div>
          </div>
        )}

        {/* Win/Loss Modal */}
        {modal === 'win' && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-4">
            <div className="w-[500px] max-w-full max-h-[92dvh] overflow-y-auto bg-gradient-to-br from-[#30205a] to-[#140a28] border-2 border-amber-400 rounded-3xl p-6 sm:p-8 text-center shadow-2xl">
              <h2
                className={`text-4xl font-black tracking-wider mb-2 ${
                  winData.winner === 'player' ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                {winData.winner === 'player' ? tr('winTitle') : tr('lossTitle')}
              </h2>
              <div className="text-2xl font-black text-amber-400 font-mono my-3">+{winData.reward} 🪙</div>
              {winData.streak && <div className="text-sm font-bold text-orange-400 mb-2">{winData.streak}</div>}
              {winData.evo && <div className="text-sm font-bold text-amber-300 mb-2">{winData.evo}</div>}

              {winData.winner === 'player' && (
                <div className="my-3 p-3 bg-purple-950/70 rounded-2xl border border-amber-400/40 text-xs text-amber-200">
                  <div className="text-[10px] text-amber-400 font-black tracking-wider uppercase mb-0.5">
                    {tr('winCampaignUnlocked')}
                  </div>
                  <div className="font-extrabold text-white text-sm">
                    {(save.selectedLocation || 0) + 1} / 20: {currentLocInfo.name}
                  </div>
                  <div className="text-[11px] text-purple-300 mt-0.5">
                    {currentLocInfo.region}
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-2.5 mt-5">
                <button
                  onClick={handleStartBattle}
                  className="w-full py-3.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-black rounded-xl text-sm tracking-wider cursor-pointer shadow-lg active:scale-95 flex items-center justify-center gap-2"
                >
                  <span>⚔️</span> {winData.winner === 'player' ? tr('winNextHallBtn') : tr('winRematchBtn')}
                </button>
                <button
                  disabled={battleAdClaimed}
                  onClick={() => startRewardedAd('battle', 'win')}
                  className={`w-full py-3 font-black rounded-xl text-xs tracking-wider shadow flex items-center justify-center gap-2 transition-all ${
                    battleAdClaimed
                      ? 'bg-emerald-900/60 border border-emerald-400/50 text-emerald-200 cursor-default'
                      : 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white cursor-pointer'
                  }`}
                >
                  <span>{battleAdClaimed ? '✓' : '📺'}</span>
                  {battleAdClaimed
                    ? tr('winAdDoubleDoneBtn', { reward: winData.reward })
                    : tr('winAdDoubleBtn', { reward: winData.reward })}
                </button>
                <button
                  onClick={handleClaimWin}
                  className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs cursor-pointer"
                >
                  {tr('winReturnMenuBtn')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Ad Modal */}
        {modal === 'ad' && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/90 p-4">
            <div className="w-80 max-w-full bg-slate-900 border border-amber-400 rounded-2xl p-6 text-center shadow-2xl">
              <h3 className="text-lg font-bold text-amber-400 mb-2">{tr('adTitle')}</h3>
              <p className="text-xs text-purple-200 mb-4">
                {adContext === 'daily'
                  ? tr('adDescDaily')
                  : adContext === 'menu'
                    ? tr('adDescMenu')
                    : tr('adDesc')}
              </p>
              <div className="w-full h-3 bg-slate-950 rounded-full overflow-hidden border border-purple-500/40">
                <div
                  style={{ width: `${adProgress}%` }}
                  className="h-full bg-gradient-to-r from-amber-400 to-purple-500 transition-all duration-100"
                />
              </div>
              <button
                type="button"
                onClick={handleCancelAd}
                className="mt-4 px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold cursor-pointer"
              >
                {tr('adCancelBtn')}
              </button>
            </div>
          </div>
        )}

        {/* In-App Purchase Confirmation Modal (Portal / Test Checkout) */}
        {pendingPurchasePack && (() => {
          const titleKey =
            pendingPurchasePack.id === 'starter_archmage'
              ? 'packStarterName'
              : pendingPurchasePack.id === 'coin_pouch'
                ? 'packPouchName'
                : pendingPurchasePack.id === 'coin_chest'
                  ? 'packChestName'
                  : 'packVaultName';
          const descKey =
            pendingPurchasePack.id === 'starter_archmage'
              ? 'packStarterDesc'
              : pendingPurchasePack.id === 'coin_pouch'
                ? 'packPouchDesc'
                : pendingPurchasePack.id === 'coin_chest'
                  ? 'packChestDesc'
                  : 'packVaultDesc';
          const totalCoins = pendingPurchasePack.coins + (pendingPurchasePack.bonusCoins || 0);
          return (
            <div className="absolute inset-0 z-55 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
              <div className="w-[400px] max-w-full bg-gradient-to-br from-[#2a174d] to-[#120824] border-2 border-amber-400 rounded-3xl p-6 text-center shadow-2xl">
                <div className="text-xs font-black uppercase tracking-widest text-amber-300 mb-2">
                  {tr('checkoutTitle')}
                </div>
                <div className="text-5xl my-2">{pendingPurchasePack.icon}</div>
                <h3 className="text-lg font-black text-white">{tr(titleKey)}</h3>
                <p className="text-xs text-purple-200 mt-1 mb-3">{tr(descKey)}</p>
                <div className="inline-block px-4 py-1.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300 font-mono font-black text-sm mb-3">
                  +{totalCoins} 🪙
                </div>
                <p className="text-[11px] text-cyan-200/80 bg-black/40 border border-cyan-500/30 rounded-xl p-2.5 mb-4">
                  {tr('checkoutModeNote')}
                </p>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => grantInAppPack(pendingPurchasePack.id)}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-green-600 hover:brightness-110 text-slate-950 font-black text-sm cursor-pointer shadow-lg active:scale-95"
                  >
                    {tr('checkoutConfirmBtn', { price: pendingPurchasePack.priceLabels[lang] })}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingPurchasePack(null)}
                    className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs cursor-pointer"
                  >
                    {tr('checkoutCancelBtn')}
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Pause Modal */}
        {modal === 'pause' && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4">
            <div className="w-[460px] max-w-full max-h-[92dvh] overflow-y-auto bg-gradient-to-br from-[#23143f] to-[#100720] border border-amber-400/45 rounded-2xl p-5 sm:p-6 text-center shadow-2xl">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="text-xl font-black text-amber-300 tracking-widest">{tr('pauseTitle')}</h2>
                <div className="flex items-center gap-1" role="group" aria-label={tr('menuLangAria')}>
                  {SUPPORTED_LANGUAGES.map(code => {
                    const active = lang === code;
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => {
                          handleChangeLanguage(code, true);
                          Sound.coin();
                        }}
                        className={`px-2 py-0.5 rounded-xs text-[10px] font-black border cursor-pointer transition-colors ${
                          active
                            ? 'bg-amber-400 text-slate-950 border-amber-200'
                            : 'bg-black/40 hover:bg-purple-900/60 text-amber-100/80 border-amber-500/30'
                        }`}
                      >
                        {code === 'zh' ? '中文' : LANGUAGE_META[code].shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Compact Wizard Progression & Stats Summary */}
              <div className="grid grid-cols-4 gap-2 py-2.5 px-2 bg-black/45 rounded-xl border border-amber-500/20 mb-3 text-center">
                <div>
                  <div className="text-sm font-black text-amber-400 font-mono tabular-nums">{save.coins}</div>
                  <div className="text-[10px] text-slate-400 uppercase">{tr('pauseCoins')}</div>
                </div>
                <div>
                  <div className="text-sm font-black text-emerald-400 font-mono tabular-nums">{save.playerLevel || 1}</div>
                  <div className="text-[10px] text-slate-400 uppercase">{tr('pauseLevel')}</div>
                </div>
                <div>
                  <div className="text-sm font-black text-pink-400 font-mono tabular-nums">{save.totalWins}</div>
                  <div className="text-[10px] text-slate-400 uppercase">{tr('pauseWins')}</div>
                </div>
                <div>
                  <div className="text-sm font-black text-orange-400 font-mono tabular-nums">{save.currentStreak}</div>
                  <div className="text-[10px] text-slate-400 uppercase">{tr('pauseStreak')}</div>
                </div>
              </div>

              {/* Combat & Elemental Reactions Cheat-Sheet */}
              <div className="bg-black/50 border border-purple-500/30 rounded-xl p-3 text-left mb-4 text-xs space-y-1.5">
                <div className="text-[11px] font-black text-amber-300 uppercase tracking-wider text-center border-b border-purple-500/30 pb-1">
                  {tr('pauseCombosHeader')}
                </div>
                <div className="flex items-center justify-between text-slate-300">
                  <span>{tr('pauseComboIceFire')}</span>
                  <span className="font-bold text-amber-400">{tr('pauseComboMelt')}</span>
                </div>
                <div className="flex items-center justify-between text-slate-300">
                  <span>{tr('pauseComboIceLight')}</span>
                  <span className="font-bold text-purple-400">{tr('pauseComboSuperconduct')}</span>
                </div>
                <div className="flex items-center justify-between text-slate-300">
                  <span>{tr('pauseComboPoisonFire')}</span>
                  <span className="font-bold text-lime-400">{tr('pauseComboDetonate')}</span>
                </div>
                <div className="flex items-center justify-between text-slate-300">
                  <span>{tr('pauseComboAnyWind')}</span>
                  <span className="font-bold text-emerald-400">{tr('pauseComboSwirl')}</span>
                </div>
                <div className="flex items-center justify-between text-slate-300">
                  <span>{tr('pauseComboArcaneStatus')}</span>
                  <span className="font-bold text-cyan-400">{tr('pauseComboResonance')}</span>
                </div>
                <div className="text-[10px] text-cyan-300/90 pt-1 border-t border-purple-500/20">
                  🛡️ <strong className="text-white">{tr('pauseTipParry')}</strong> {tr('pauseTipParryDesc')}<br />
                  ⭐ <strong className="text-white">{tr('pauseTipUlt')}</strong> {tr('pauseTipUltDesc')}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <button
                  onClick={() => {
                    const eng = engineRef.current;
                    if (eng) eng.paused = false;
                    setModal('none');
                  }}
                  className="w-full py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-xl text-xs cursor-pointer shadow"
                >
                  {tr('pauseResumeBtn')}
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => {
                      setShopInitialTab('books');
                      setModal('shop');
                    }}
                    className="py-2 bg-purple-800/80 hover:bg-purple-700 text-white font-bold rounded-xl text-xs cursor-pointer"
                  >
                    {tr('pauseShopBtn')}
                  </button>
                  <button
                    onClick={() => setModal('bag')}
                    className="py-2 bg-indigo-800/80 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs cursor-pointer"
                  >
                    {tr('pauseBagBtn')}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setModal('locations')}
                    className="py-2 bg-cyan-800/80 hover:bg-cyan-700 text-white font-bold rounded-xl text-xs cursor-pointer"
                  >
                    {tr('pauseLocationsBtn')}
                  </button>
                  <button
                    onClick={() => setModal('perks')}
                    className="py-2 bg-sky-900/90 hover:bg-sky-800 text-sky-200 border border-sky-400/40 font-bold rounded-xl text-xs cursor-pointer"
                  >
                    {tr('pausePerksBtn')} {save.perkPoints ? `(+${save.perkPoints})` : ''} [P]
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setModal('quests')}
                    className="py-2 bg-emerald-900/80 hover:bg-emerald-800 text-emerald-200 font-bold rounded-xl text-xs cursor-pointer"
                  >
                    {tr('pauseQuestsBtn')}
                  </button>
                  <button
                    onClick={() => setModal('monthly')}
                    className="py-2 bg-amber-900/80 hover:bg-amber-800 text-amber-200 font-bold rounded-xl text-xs cursor-pointer"
                  >
                    {tr('pauseMonthlyBtn')}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setModal('saves')}
                    className="py-2 bg-blue-900/80 hover:bg-blue-800 text-blue-200 font-bold rounded-xl text-xs cursor-pointer"
                  >
                    {tr('pauseSavesBtn')}
                  </button>
                  <button
                    onClick={() => setModal('combos')}
                    className="py-2 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-400/40 font-bold rounded-xl text-xs cursor-pointer"
                  >
                    {tr('pauseCombosBtn')}
                  </button>
                </div>
                {canClaimDailyToday(save.dailyRewards) && (
                  <button
                    onClick={() => setModal('monthly')}
                    className="w-full py-2 bg-amber-500/25 hover:bg-amber-500/35 text-amber-200 border border-amber-400/50 font-bold rounded-xl text-xs cursor-pointer"
                  >
                    {tr('pauseDailyGiftBtn', {
                      reward: (DAILY_REWARD_SCHEDULE[getNextClaimDay(save.dailyRewards) - 1] || DAILY_REWARD_SCHEDULE[0]).coins
                    })}
                  </button>
                )}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    onClick={() => {
                      setViewMode(v => {
                        const next = v === '3d' ? '2d' : '3d';
                        if (engineRef.current) engineRef.current.is3DMode = next === '3d';
                        saveManager.saveGame('settings_view_mode', { settings: { viewMode: next } });
                        refreshSaveInfo();
                        return next;
                      });
                      Sound.power();
                    }}
                    className="py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs cursor-pointer"
                  >
                    {viewMode === '3d' ? tr('pauseMode3d') : tr('pauseMode2d')}
                  </button>
                  <button
                    onClick={() => {
                      if (engineRef.current) engineRef.current.paused = true;
                      threeSceneRef.current?.setMenuVista(true);
                      setSettingsOpen(false);
                      setModal('menu');
                    }}
                    className="py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs cursor-pointer"
                  >
                    {tr('pauseMainMenuBtn')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <Suspense fallback={null}>
          {/* Combos & Parry Guide Modal */}
          {modal === 'combos' && (
            <CombosModal onClose={closeSubModal} />
          )}

          {/* Skyrim Constellations & Magic Schools Perk Tree Modal */}
          {modal === 'perks' && (
            <SkyrimPerksModal
              save={save}
              onClose={closeSubModal}
              onUpdateSave={handleUpdateSave}
            />
          )}
        </Suspense>

        {/* Dedicated 30-second New Game Cinematic Intro Trailer */}
        {modal === 'trailer' && (
          <NewGameTrailerModal
            lang={lang}
            onComplete={startNewGameStage1}
          />
        )}

        {/* Loading & Error Recovery Screen */}
        {(isLoading || loadingError) && (
          <GameLoadingScreen
            progress={loadingProgress}
            stage={loadingStage}
            isFadingOut={isLoadingFadingOut}
            error={loadingError}
            onRetry={() => setInitAttempt((n) => n + 1)}
          />
        )}
      </div>
    </div>
  );
}
