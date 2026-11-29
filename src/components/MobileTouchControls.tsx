import React, { useEffect, useRef, useState, useCallback } from 'react';
import type { GameEngine } from '../game/engine';
import type { ThreeBattleScene, CameraMode } from '../game/threeBattleScene';
import type { GameSave, LootInteractTarget, WeaponStance } from '../game/types';
import { SPELLS, ELEMENTAL_SCROLLS, ElementalScrollId } from '../game/constants';
import { useTranslation } from '../game/i18n';
import { getScrollInfo, getSpellName } from '../game/i18nCatalogs';

interface MobileTouchControlsProps {
  engineRef: React.MutableRefObject<GameEngine | null>;
  threeSceneRef: React.MutableRefObject<ThreeBattleScene | null>;
  save: GameSave;
  ult: number;
  viewMode: '3d' | '2d';
  cameraMode: CameraMode;
  torchLit: boolean;
  weaponStance: WeaponStance;
  riposteReady: boolean;
  nearbyLoot: LootInteractTarget | null;
  touchScale?: number;
  touchOpacity?: number;
  onToggleCamera: () => void;
  onToggleTorch: () => void;
  onRefreshUI: () => void;
}

export const MobileTouchControls: React.FC<MobileTouchControlsProps> = ({
  engineRef,
  threeSceneRef,
  save,
  ult,
  viewMode,
  cameraMode,
  torchLit,
  weaponStance,
  riposteReady,
  nearbyLoot,
  touchScale = 1.0,
  touchOpacity = 0.85,
  onToggleCamera,
  onToggleTorch,
  onRefreshUI
}) => {
  const { lang, t } = useTranslation();

  // Left Classic Circular Analog Joystick
  const joyRef = useRef<HTMLDivElement | null>(null);
  const joyPointerIdRef = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isSprinting, setIsSprinting] = useState(false);

  // Compact landscape adaptation (iPhone / Xiaomi 20:9 landscape)
  const [isCompactLandscape, setIsCompactLandscape] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.innerHeight <= 480 && window.innerWidth > window.innerHeight
  );

  const castTimerRef = useRef<number | null>(null);
  const [isBlocking, setIsBlocking] = useState(false);

  useEffect(() => {
    const onResize = () => {
      setIsCompactLandscape(window.innerHeight <= 480 && window.innerWidth > window.innerHeight);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const stopCastHold = useCallback(() => {
    if (castTimerRef.current !== null) {
      window.clearInterval(castTimerRef.current);
      castTimerRef.current = null;
    }
  }, []);

  const resetStick = useCallback(() => {
    joyPointerIdRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    setIsSprinting(false);
    const eng = engineRef.current;
    if (eng) {
      eng.keys.analogMoveX = 0;
      eng.keys.analogMoveY = 0;
      eng.keys.analogSprint = false;
    }
  }, [engineRef]);

  useEffect(() => {
    return () => {
      stopCastHold();
      resetStick();
      if (engineRef.current) {
        engineRef.current.keys.block = false;
      }
    };
  }, [stopCastHold, resetStick, engineRef]);

  const updateStickFromClient = useCallback(
    (clientX: number, clientY: number) => {
      const el = joyRef.current;
      const eng = engineRef.current;
      if (!el || !eng) return;

      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const maxR = Math.max(24, rect.width * 0.4);

      const dx = clientX - cx;
      const dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      const clampedDist = Math.min(maxR, dist);
      const nx = dist > 0.001 ? (dx / dist) * (clampedDist / maxR) : 0;
      const ny = dist > 0.001 ? (dy / dist) * (clampedDist / maxR) : 0;

      const deadzone = 0.14;
      const mag = Math.hypot(nx, ny);
      const outX = mag < deadzone ? 0 : nx;
      const outY = mag < deadzone ? 0 : -ny;
      const sprint = mag > 0.82;

      eng.keys.analogMoveX = Math.max(-1, Math.min(1, outX));
      eng.keys.analogMoveY = Math.max(-1, Math.min(1, outY));
      eng.keys.analogSprint = sprint;

      const visualMaxR = Math.max(20, (el.offsetWidth || rect.width) * 0.36);
      setKnobOffset({ x: nx * visualMaxR, y: ny * visualMaxR });
      setIsSprinting(sprint);
    },
    [engineRef]
  );

  const fireSpellOnce = useCallback(() => {
    const eng = engineRef.current;
    if (!eng || !eng.running || eng.paused) return;
    if (viewMode === '3d' && threeSceneRef.current) {
      const sc = threeSceneRef.current;
      const aimDir = sc.getCurrentAimDirection();
      const staffTip = sc.getPlayerStaffTipPosition();
      eng.doShoot(aimDir, staffTip);
    } else {
      eng.doShoot();
    }
    onRefreshUI();
  }, [engineRef, threeSceneRef, viewMode, onRefreshUI]);

  const handleCastPointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {}
    fireSpellOnce();
    stopCastHold();
    castTimerRef.current = window.setInterval(fireSpellOnce, 150);
  };

  const handleCastPointerUp = (e: React.PointerEvent) => {
    e.stopPropagation();
    stopCastHold();
  };

  const handleJumpOrDash = (e: React.PointerEvent) => {
    e.stopPropagation();
    const eng = engineRef.current;
    if (!eng || !eng.running || eng.paused) return;
    eng.doJump();
    if (viewMode === '3d' && eng.p1 && threeSceneRef.current) {
      threeSceneRef.current.triggerDash(eng);
    }
    onRefreshUI();
  };

  const handleBestHealPotion = (e: React.PointerEvent) => {
    e.stopPropagation();
    const eng = engineRef.current;
    if (!eng) return;
    const order = [3, 2, 1];
    for (const lvl of order) {
      if ((eng.save.bag.potions[`heal${lvl}`] || 0) > 0) {
        eng.usePotion(lvl);
        onRefreshUI();
        return;
      }
    }
    eng.usePotion(1);
    onRefreshUI();
  };

  const totalPotions =
    (save.bag.potions.heal1 || 0) +
    (save.bag.potions.heal2 || 0) +
    (save.bag.potions.heal3 || 0);

  const ownedScrolls = (['fire', 'lightning', 'necromancy'] as ElementalScrollId[]).filter(
    id => (save.bag.scrolls?.[id] || 0) > 0
  );

  const activeSpellInfo = SPELLS[save.activeSpell] || SPELLS.fire;
  const effectiveScale = isCompactLandscape
    ? Math.max(0.7, Math.min(1.0, touchScale * 0.84))
    : Math.max(0.75, Math.min(1.35, touchScale));
  const clampedOpacity = Math.max(0.35, Math.min(1.0, touchOpacity));

  return (
    <div
      style={{ opacity: clampedOpacity }}
      className="absolute inset-0 z-35 pointer-events-none select-none overflow-hidden"
    >
      {/* Left Thumb Zone: Classic Pure Visible Circular 360° Analog Stick */}
      <div
        style={{
          transform: `scale(${effectiveScale})`,
          transformOrigin: 'bottom left'
        }}
        className="absolute safe-inset-bl mobile-landscape-compact-bl flex items-end"
      >
        <div
          ref={joyRef}
          onPointerDown={e => {
            e.stopPropagation();
            if (joyPointerIdRef.current !== null) return;
            joyPointerIdRef.current = e.pointerId;
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {}
            updateStickFromClient(e.clientX, e.clientY);
          }}
          onPointerMove={e => {
            if (joyPointerIdRef.current !== e.pointerId) return;
            e.stopPropagation();
            updateStickFromClient(e.clientX, e.clientY);
          }}
          onPointerUp={e => {
            if (joyPointerIdRef.current !== e.pointerId) return;
            e.stopPropagation();
            resetStick();
          }}
          onPointerCancel={e => {
            if (joyPointerIdRef.current !== e.pointerId) return;
            e.stopPropagation();
            resetStick();
          }}
          className={`relative w-28 h-28 sm:w-32 sm:h-32 md:w-36 md:h-36 rounded-full pointer-events-auto touch-none cursor-grab active:cursor-grabbing flex items-center justify-center border-2 transition-colors ${
            isSprinting
              ? 'bg-amber-950/55 border-amber-400 shadow-[0_0_20px_rgba(251,191,36,0.5)]'
              : 'bg-stone-950/65 border-amber-500/75 shadow-[0_6px_24px_rgba(0,0,0,0.85)]'
          } backdrop-blur-[2px]`}
        >
          <div className="absolute inset-2 rounded-full border border-dashed border-amber-400/35 pointer-events-none" />
          <span className="absolute top-1.5 text-[9px] text-amber-300/60 font-black pointer-events-none">▲</span>
          <span className="absolute bottom-1.5 text-[9px] text-amber-300/60 font-black pointer-events-none">▼</span>
          <span className="absolute left-2 text-[9px] text-amber-300/60 font-black pointer-events-none">◀</span>
          <span className="absolute right-2 text-[9px] text-amber-300/60 font-black pointer-events-none">▶</span>

          {/* Classic Movable Inner Circle Knob */}
          <div
            style={{
              transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`
            }}
            className={`w-11 h-11 sm:w-12 sm:h-12 md:w-13 md:h-13 rounded-full border-2 flex items-center justify-center shadow-xl pointer-events-none transition-shadow ${
              isSprinting
                ? 'bg-gradient-to-b from-amber-300 to-amber-600 border-white text-stone-950 shadow-[0_0_16px_rgba(251,191,36,0.85)]'
                : 'bg-gradient-to-b from-[#44301e] to-[#1a120c] border-amber-300 text-amber-200'
            }`}
          >
            <div className="w-3.5 h-3.5 rounded-full bg-amber-300/80" />
          </div>
        </div>
      </div>

      {/* Right Thumb Zone: Utility Strip + Combat Action Buttons */}
      <div
        style={{
          transform: `scale(${effectiveScale})`,
          transformOrigin: 'bottom right'
        }}
        className="absolute safe-inset-br mobile-landscape-compact-br flex flex-col items-end gap-1.5"
      >
        {/* Compact Consumables & Stance Row (moved cleanly to the right side) */}
        <div
          className="flex items-center justify-end flex-wrap gap-1.5 pointer-events-auto"
          onPointerDown={e => e.stopPropagation()}
        >
          <button
            onPointerDown={handleBestHealPotion}
            className={`relative w-10 h-10 sm:w-11 sm:h-11 rounded-xl border flex items-center justify-center shadow-lg cursor-pointer active:scale-90 transition-transform ${
              totalPotions > 0
                ? 'bg-[#091c15]/90 border-emerald-500/75 text-emerald-300'
                : 'bg-black/60 border-stone-700/60 text-stone-500 opacity-55'
            }`}
            title={t('mobilePotionTitle')}
          >
            <span className="text-base sm:text-lg">🧪</span>
            <span className="absolute -bottom-1 -right-1 px-1 min-w-[16px] h-4 rounded-full bg-black/90 border border-emerald-500/70 text-[10px] font-mono font-black text-emerald-300 flex items-center justify-center tabular-nums">
              {totalPotions}
            </span>
          </button>

          {ownedScrolls.map(sId => {
            const sc = ELEMENTAL_SCROLLS[sId];
            const scInfo = getScrollInfo(sId, lang);
            const count = save.bag.scrolls?.[sId] || 0;
            return (
              <button
                key={sId}
                onPointerDown={e => {
                  e.stopPropagation();
                  engineRef.current?.useElementalScroll(sId);
                  onRefreshUI();
                }}
                className="relative w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#201207]/90 border border-amber-500/75 text-amber-200 flex items-center justify-center shadow-lg cursor-pointer active:scale-90 transition-transform"
                title={scInfo.name}
              >
                <span className="text-base sm:text-lg">{sc.icon}</span>
                <span className="absolute -bottom-1 -right-1 px-1 min-w-[16px] h-4 rounded-full bg-black/90 border border-amber-500/70 text-[10px] font-mono font-black text-amber-300 flex items-center justify-center tabular-nums">
                  {count}
                </span>
              </button>
            );
          })}

          <button
            onPointerDown={e => {
              e.stopPropagation();
              onToggleTorch();
            }}
            className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl border flex flex-col items-center justify-center shadow-lg cursor-pointer active:scale-90 transition-all ${
              torchLit
                ? 'bg-amber-950/90 border-amber-400 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.45)]'
                : 'bg-stone-900/85 border-stone-600 text-stone-400'
            }`}
            title={t('mobileTorchTitle')}
          >
            <span className="text-sm sm:text-base leading-none">{torchLit ? '🔥' : '🪵'}</span>
            <span className="text-[7px] sm:text-[8px] font-black uppercase tracking-tight mt-0.5 whitespace-nowrap">
              {torchLit ? t('mobileTorchLight') : t('mobileTorchDark')}
            </span>
          </button>

          {viewMode === '3d' && (
            <button
              onPointerDown={e => {
                e.stopPropagation();
                onToggleCamera();
              }}
              className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl border flex flex-col items-center justify-center shadow-lg cursor-pointer active:scale-90 transition-all ${
                cameraMode === 'first_person'
                  ? 'bg-sky-950/90 border-sky-400 text-sky-200 shadow-[0_0_12px_rgba(56,189,248,0.45)]'
                  : 'bg-[#1c1917]/85 border-amber-700/70 text-amber-200'
              }`}
              title={t('mobileCamTitle')}
            >
              <span className="text-sm sm:text-base leading-none">
                {cameraMode === 'first_person' ? '👁' : '🎥'}
              </span>
              <span className="text-[7px] sm:text-[8px] font-black uppercase tracking-tight mt-0.5 whitespace-nowrap">
                {cameraMode === 'first_person' ? t('mobileCam1st') : t('mobileCam3rd')}
              </span>
            </button>
          )}

          <button
            onPointerDown={e => {
              e.stopPropagation();
              engineRef.current?.toggleWeaponStance();
              onRefreshUI();
            }}
            className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl border flex flex-col items-center justify-center shadow-lg cursor-pointer active:scale-90 transition-all ${
              weaponStance === 'sword'
                ? 'bg-[#2a170a] border-amber-400 text-amber-200 shadow-[0_0_12px_rgba(245,158,11,0.45)]'
                : 'bg-[#171226] border-purple-400/70 text-purple-200'
            }`}
            title={t('mobileStanceTitle')}
          >
            <span className="text-sm sm:text-base leading-none">{weaponStance === 'sword' ? '⚔' : '🪄'}</span>
            <span className="text-[7px] sm:text-[8px] font-black uppercase tracking-tight mt-0.5 whitespace-nowrap">
              {weaponStance === 'sword' ? t('mobileStanceSword') : t('mobileStanceStaff')}
            </span>
          </button>
        </div>

        {/* Interactive Nearby Loot Button */}
        {nearbyLoot && (
          <button
            onPointerDown={e => {
              e.stopPropagation();
              if (engineRef.current?.tryLootNearby()) {
                onRefreshUI();
              }
            }}
            className="pointer-events-auto min-h-[44px] px-3 py-2 rounded-xs bg-[#1c140b] border-2 border-amber-400 text-amber-200 text-[11px] font-black font-serif tracking-wide shadow-[0_6px_18px_rgba(0,0,0,0.9)] cursor-pointer active:scale-95 transition-transform"
          >
            {nearbyLoot.kind === 'chest'
              ? t('mobileOpenChest')
              : nearbyLoot.kind === 'tomb'
                ? `⚰️ ${nearbyLoot.label}`
                : nearbyLoot.kind === 'npc'
                  ? t('mobileNpcTalk', { label: nearbyLoot.label })
                  : nearbyLoot.kind === 'drop'
                    ? t('mobilePickupLoot', { label: nearbyLoot.label })
                    : `🦴 ${nearbyLoot.label}`}
          </button>
        )}

        {/* Middle Row: Cycle Spell, Ultimate, Jump/Dash */}
        <div
          className="flex items-center gap-2 pointer-events-auto"
          onPointerDown={e => e.stopPropagation()}
        >
          <button
            onPointerDown={e => {
              e.stopPropagation();
              engineRef.current?.cycleSpell(1);
              onRefreshUI();
            }}
            className="w-11 h-11 rounded-full bg-[#1b122b]/90 border-2 border-purple-400/70 text-purple-200 flex items-center justify-center shadow-lg cursor-pointer active:scale-90 transition-transform"
            title={t('mobileCycleSpellTitle')}
          >
            <span className="text-lg">✦</span>
          </button>

          <button
            onPointerDown={e => {
              e.stopPropagation();
              engineRef.current?.doUltimate();
              onRefreshUI();
            }}
            className={`relative w-12 h-12 rounded-full border-2 flex items-center justify-center shadow-lg cursor-pointer active:scale-90 transition-all ${
              ult >= 100
                ? 'bg-amber-400 border-white text-stone-950 shadow-[0_0_20px_#fbbf24] animate-pulse'
                : 'bg-[#1b1208]/90 border-amber-700/70 text-amber-400/80'
            }`}
            title={t('mobileUltTitle', { pct: Math.floor(ult) })}
          >
            <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none" viewBox="0 0 48 48">
              <circle
                cx="24"
                cy="24"
                r="20"
                fill="none"
                stroke={ult >= 100 ? '#ffffff' : '#f59e0b'}
                strokeWidth="3"
                strokeDasharray={125.6}
                strokeDashoffset={125.6 - (Math.min(100, ult) / 100) * 125.6}
                strokeLinecap="round"
              />
            </svg>
            <span className="text-xl relative z-10">{ult >= 100 ? '🌟' : '⭐'}</span>
          </button>

          <button
            onPointerDown={handleJumpOrDash}
            className="w-12 h-12 rounded-full bg-indigo-950/90 border-2 border-indigo-400/80 text-indigo-200 flex items-center justify-center shadow-lg cursor-pointer active:scale-90 transition-transform"
            title={t('mobileJumpTitle')}
          >
            <span className="text-xl">⚡</span>
          </button>
        </div>

        {/* Bottom Primary Row: Melee/Power Lunge, Hold Shield & Tap/Hold Primary Attack */}
        <div
          className="flex items-end gap-2.5 pointer-events-auto"
          onPointerDown={e => e.stopPropagation()}
        >
          <button
            onPointerDown={e => {
              e.stopPropagation();
              const eng = engineRef.current;
              if (eng && eng.running && !eng.paused) {
                eng.doPlayerMelee(isBlocking ? 'bash' : weaponStance === 'sword' ? 'power' : 'auto');
                onRefreshUI();
              }
            }}
            className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full border-2 flex flex-col items-center justify-center shadow-lg cursor-pointer active:scale-90 transition-all ${
              isBlocking
                ? 'bg-cyan-950/90 border-cyan-300 text-cyan-100'
                : riposteReady
                  ? 'bg-amber-900 border-amber-300 text-amber-100 shadow-[0_0_16px_rgba(251,191,36,0.75)]'
                  : 'bg-[#2a150b]/90 border-amber-500/85 text-amber-200'
            }`}
            title={
              isBlocking
                ? t('mobileBashTitle')
                : weaponStance === 'sword'
                  ? t('mobilePowerSwordTitle')
                  : t('mobileMeleeStaffTitle')
            }
          >
            <span className="text-base leading-none">{isBlocking ? '🛡' : weaponStance === 'sword' ? '🗡' : '⚔'}</span>
            <span className="text-[7px] font-black uppercase tracking-tight mt-0.5">
              {isBlocking ? t('mobileBashLabel') : riposteReady ? t('mobileCounterLabel') : weaponStance === 'sword' ? t('mobileLungeLabel') : t('mobileStrikeLabel')}
            </span>
          </button>

          <button
            onPointerDown={e => {
              e.stopPropagation();
              try {
                (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              } catch {}
              setIsBlocking(true);
              if (engineRef.current) engineRef.current.keys.block = true;
            }}
            onPointerUp={e => {
              e.stopPropagation();
              setIsBlocking(false);
              if (engineRef.current) engineRef.current.keys.block = false;
            }}
            onPointerCancel={e => {
              e.stopPropagation();
              setIsBlocking(false);
              if (engineRef.current) engineRef.current.keys.block = false;
            }}
            className={`w-13 h-13 sm:w-14 sm:h-14 rounded-full border-2 flex items-center justify-center shadow-xl cursor-pointer active:scale-95 transition-all ${
              isBlocking
                ? 'bg-cyan-500/40 border-cyan-200 text-white shadow-[0_0_18px_rgba(34,211,238,0.85)]'
                : 'bg-cyan-950/90 border-cyan-400/85 text-cyan-200'
            }`}
            title={t('mobileShieldTitle')}
          >
            <span className="text-2xl">🛡</span>
          </button>

          <button
            onPointerDown={handleCastPointerDown}
            onPointerUp={handleCastPointerUp}
            onPointerCancel={handleCastPointerUp}
            className={`w-16 h-16 sm:w-18 sm:h-18 rounded-full bg-gradient-to-b from-[#3d170c] via-[#1c0a06] to-[#120705] border-2 flex flex-col items-center justify-center cursor-pointer active:scale-90 transition-transform ${
              riposteReady
                ? 'border-yellow-300 shadow-[0_0_26px_rgba(253,224,71,0.8)]'
                : 'border-amber-400 shadow-[0_0_24px_rgba(245,158,11,0.55),inset_0_2px_6px_rgba(251,191,36,0.4)]'
            }`}
            title={weaponStance === 'sword' ? t('mobileCastSwordTitle') : t('mobileCastSpellTitle', { name: getSpellName(save.activeSpell, lang) })}
          >
            <span className="text-3xl drop-shadow-[0_0_10px_rgba(251,191,36,0.9)]">
              {weaponStance === 'sword' ? '⚔' : activeSpellInfo.icon}
            </span>
            <span className="text-[8px] font-black text-amber-300 uppercase tracking-wider -mt-0.5">
              {riposteReady ? t('mobileCounterLabel') : weaponStance === 'sword' ? t('mobileSwordLabel') : t('mobileCastLabel')}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
