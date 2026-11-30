import { useEffect, useRef, useState, useCallback } from 'react';
import type { GameLanguage } from '../game/types';
import {
  TRAILER_DURATION_SEC,
  TRAILER_SKIP_HINT,
  TRAILER_SKIP_LABEL,
  TRAILER_TITLE_CUES,
  TrailerTitleCue
} from './trailerScript';
import { TrailerAudioEngine } from './trailerAudio';
import { mountTrailerWorld, TrailerWorldHandle } from './trailerWorld';

interface NewGameTrailerModalProps {
  lang: GameLanguage;
  onComplete: () => void;
}

interface ActiveCueState {
  cue: TrailerTitleCue;
  opacity: number;
  progress: number;
}

export function NewGameTrailerModal({ lang, onComplete }: NewGameTrailerModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<TrailerAudioEngine | null>(null);
  const worldRef = useRef<TrailerWorldHandle | null>(null);
  const rafRef = useRef<number>(0);
  const finishingRef = useRef<boolean>(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const [elapsedSec, setElapsedSec] = useState(0);
  const [blackoutOpacity, setBlackoutOpacity] = useState(1);
  const [skippingFade, setSkippingFade] = useState(false);
  const [webglFallback, setWebglFallback] = useState(false);

  const finishTrailer = useCallback((immediateFade = false) => {
    if (finishingRef.current) return;
    finishingRef.current = true;

    if (immediateFade) {
      setSkippingFade(true);
      audioRef.current?.fadeOutAndStop(0.35);
      window.setTimeout(() => {
        if (rafRef.current) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = 0;
        }
        worldRef.current?.dispose();
        worldRef.current = null;
        onCompleteRef.current();
      }, 360);
    } else {
      audioRef.current?.fadeOutAndStop(0.35);
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
      worldRef.current?.dispose();
      worldRef.current = null;
      onCompleteRef.current();
    }
  }, []);

  // Keyboard shortcuts: Esc or Space cleanly skip straight to Stage 1
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'Space') {
        e.preventDefault();
        e.stopPropagation();
        finishTrailer(true);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [finishTrailer]);

  // Mount 3D Panorama World + 6-layer WebAudio Synth Score + 30s Timeline Loop
  useEffect(() => {
    const audio = new TrailerAudioEngine();
    audioRef.current = audio;
    audio.start();

    const canvas = canvasRef.current;
    let world: TrailerWorldHandle | null = null;
    if (canvas) {
      world = mountTrailerWorld(canvas, () => {
        setWebglFallback(true);
      });
      worldRef.current = world;
      if (!world.isWebGLAvailable) {
        setWebglFallback(true);
      }
    } else {
      setWebglFallback(true);
    }

    const startMs = performance.now();
    let lastReactSyncMs = 0;

    const frame = (nowMs: number) => {
      if (finishingRef.current) return;
      const t = Math.min(TRAILER_DURATION_SEC, (nowMs - startMs) / 1000);
      const sample = world?.update(t);

      // Throttle React DOM overlay re-renders to ~30 Hz for smooth text fades without overhead
      if (nowMs - lastReactSyncMs >= 32 || t >= TRAILER_DURATION_SEC) {
        lastReactSyncMs = nowMs;
        setElapsedSec(t);
        const introFadeIn = t < 0.7 ? 1 - t / 0.7 : 0;
        const outroBlack = sample ? sample.blackoutOpacity : Math.max(0, Math.min(1, (t - 28.45) / 1.35));
        setBlackoutOpacity(Math.max(introFadeIn, outroBlack));
      }

      if (t >= TRAILER_DURATION_SEC) {
        finishTrailer(false);
        return;
      }

      rafRef.current = requestAnimationFrame(frame);
    };

    rafRef.current = requestAnimationFrame(frame);

    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
      audioRef.current?.fadeOutAndStop(0.2);
      audioRef.current = null;
      worldRef.current?.dispose();
      worldRef.current = null;
    };
  }, [finishTrailer]);

  // Compute active sequential floating serif title cues
  const activeCues: ActiveCueState[] = [];
  for (const cue of TRAILER_TITLE_CUES) {
    if (elapsedSec < cue.startSec || elapsedSec > cue.endSec) continue;
    const dur = Math.max(0.01, cue.endSec - cue.startSec);
    const local = elapsedSec - cue.startSec;
    const progress = Math.max(0, Math.min(1, local / dur));

    let opacity = 1;
    if (local < cue.fadeInSec) {
      opacity = Math.max(0, Math.min(1, local / cue.fadeInSec));
    } else if (cue.endSec - elapsedSec < cue.fadeOutSec) {
      opacity = Math.max(0, Math.min(1, (cue.endSec - elapsedSec) / cue.fadeOutSec));
    }
    if (opacity > 0.01) {
      activeCues.push({ cue, opacity, progress });
    }
  }

  const centerCues = activeCues.filter((c) => c.cue.kind !== 'chapter');
  const chapterCue = activeCues.find((c) => c.cue.kind === 'chapter');
  const showSkipControl = elapsedSec >= 1.5;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={TRAILER_TITLE_CUES[3].text[lang]}
      className="fixed inset-0 z-[70] bg-[#050310] overflow-hidden select-none"
    >
      {/* Dedicated 3D World Panorama Canvas */}
      <canvas
        ref={canvasRef}
        className={`w-full h-full block ${webglFallback ? 'opacity-0' : 'opacity-100'}`}
      />

      {/* Graceful atmospheric fallback if WebGL context is unavailable */}
      {webglFallback && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#2f4b54] via-[#4a7478] to-[#0a0b12]"
        />
      )}

      {/* Subtle cinema letterbox bars + edge vignette (zero backdrop-blur over WebGL) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-14 sm:h-16 bg-gradient-to-b from-black/85 via-black/45 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-16 sm:h-20 bg-gradient-to-t from-black/90 via-black/50 to-transparent"
      />

      {/* Center Sequential Oblivion-Style Floating Serif Title Cards */}
      <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center">
        {centerCues.map(({ cue, opacity, progress }) => {
          if (cue.kind === 'studio') {
            return (
              <div
                key={cue.id}
                style={{
                  opacity,
                  letterSpacing: `${0.24 + progress * 0.07}em`,
                  transform: `translateY(${(1 - opacity) * 6}px)`
                }}
                className="font-skyrim-display text-xs sm:text-sm md:text-base font-semibold uppercase text-amber-100/95 drop-shadow-[0_2px_14px_rgba(0,0,0,0.95)]"
              >
                {cue.text[lang]}
              </div>
            );
          }

          if (cue.kind === 'hero') {
            return (
              <div
                key={cue.id}
                style={{
                  opacity,
                  transform: `scale(${0.97 + progress * 0.045})`
                }}
                className="flex flex-col items-center gap-3 max-w-3xl"
              >
                <h2
                  style={{ letterSpacing: `${0.16 + progress * 0.06}em` }}
                  className="font-skyrim-display text-3xl sm:text-5xl md:text-6xl font-extrabold uppercase text-amber-200 drop-shadow-[0_6px_30px_rgba(0,0,0,0.98)]"
                >
                  {cue.text[lang]}
                </h2>
                <div className="w-40 sm:w-56 h-px bg-gradient-to-r from-transparent via-amber-300/80 to-transparent" />
                {cue.subtext && (
                  <p
                    style={{ letterSpacing: `${0.28 + progress * 0.05}em` }}
                    className="font-skyrim-display text-xs sm:text-sm md:text-base font-semibold uppercase text-amber-100/90 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]"
                  >
                    {cue.subtext[lang]}
                  </p>
                )}
              </div>
            );
          }

          return (
            <div
              key={cue.id}
              style={{
                opacity,
                letterSpacing: `${0.17 + progress * 0.05}em`,
                transform: `translateY(${(1 - opacity) * 8}px)`
              }}
              className="font-skyrim-display text-base sm:text-xl md:text-2xl font-bold uppercase text-[#f5e6c8] max-w-2xl drop-shadow-[0_4px_22px_rgba(0,0,0,0.98)]"
            >
              {cue.text[lang]}
            </div>
          );
        })}
      </div>

      {/* Act IV Corner Chapter Reveal ("Нижние Казематы · Цитадель Печати") */}
      {chapterCue && (
        <div
          style={{
            opacity: chapterCue.opacity,
            letterSpacing: `${0.15 + chapterCue.progress * 0.03}em`
          }}
          className="pointer-events-none absolute left-6 sm:left-10 bottom-10 sm:bottom-12 z-10 text-left"
        >
          <div className="w-12 h-px bg-amber-300/70 mb-2" />
          <div className="font-skyrim-display text-xs sm:text-sm md:text-base font-bold uppercase text-amber-100/95 drop-shadow-[0_2px_12px_rgba(0,0,0,0.98)]">
            {chapterCue.cue.text[lang]}
          </div>
        </div>
      )}

      {/* Discreet Corner Skip Button (no backdrop-blur, no static pills) */}
      <button
        type="button"
        onClick={() => finishTrailer(true)}
        style={{ opacity: showSkipControl && !skippingFade ? 0.88 : 0 }}
        className={`absolute right-5 sm:right-8 bottom-5 sm:bottom-7 z-20 px-4 py-2 border border-amber-200/35 bg-black/55 hover:bg-black/80 hover:border-amber-200/75 text-amber-100 text-xs sm:text-sm font-skyrim-display tracking-[0.12em] uppercase transition-all cursor-pointer ${
          showSkipControl ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        <span>{TRAILER_SKIP_LABEL[lang]}</span>
        <span className="ml-2 text-[10px] sm:text-xs text-amber-200/65 font-sans tracking-normal normal-case">
          ({TRAILER_SKIP_HINT[lang]})
        </span>
      </button>

      {/* Smooth Black Opening / Closing / Skip Crossfade Curtain */}
      <div
        aria-hidden="true"
        style={{ opacity: skippingFade ? 1 : blackoutOpacity }}
        className={`pointer-events-none absolute inset-0 z-30 bg-[#050310] ${
          skippingFade ? 'transition-opacity duration-350' : ''
        }`}
      />
    </div>
  );
}
