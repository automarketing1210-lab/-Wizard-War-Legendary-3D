import type { GameLanguage } from '../game/types';

export const TRAILER_DURATION_SEC = 30.0;

export type TrailerCueKind = 'studio' | 'lore' | 'hero' | 'chapter';

export interface TrailerTitleCue {
  id: string;
  startSec: number;
  endSec: number;
  fadeInSec: number;
  fadeOutSec: number;
  kind: TrailerCueKind;
  text: Record<GameLanguage, string>;
  subtext?: Record<GameLanguage, string>;
}

export const TRAILER_TITLE_CUES: readonly TrailerTitleCue[] = [
  {
    id: 'studio_brand',
    startSec: 0.7,
    endSec: 3.9,
    fadeInSec: 0.75,
    fadeOutSec: 0.75,
    kind: 'studio',
    text: {
      ru: 'PLAY GAME FREE STUDIO ПРЕДСТАВЛЯЕТ',
      en: 'PLAY GAME FREE STUDIO PRESENTS',
      zh: 'PLAY GAME FREE STUDIO 荣誉呈现'
    }
  },
  {
    id: 'chronicles_aurelia',
    startSec: 4.3,
    endSec: 8.1,
    fadeInSec: 0.8,
    fadeOutSec: 0.8,
    kind: 'lore',
    text: {
      ru: 'ХРОНИКИ КОРОЛЕВСТВА АУРЕЛИЯ',
      en: 'CHRONICLES OF THE REALM OF AURELIA',
      zh: '奥瑞利亚王国编年史'
    }
  },
  {
    id: 'seven_seals',
    startSec: 9.5,
    endSec: 13.7,
    fadeInSec: 0.85,
    fadeOutSec: 0.85,
    kind: 'lore',
    text: {
      ru: 'СЕМЬ ПЕЧАТЕЙ ДЕРЖАТ СЕРДЦЕ МИРА',
      en: 'SEVEN SEALS HOLD THE HEART OF THE WORLD',
      zh: '七重封印镇守世界之心'
    }
  },
  {
    id: 'main_title',
    startSec: 18.4,
    endSec: 24.2,
    fadeInSec: 0.9,
    fadeOutSec: 0.9,
    kind: 'hero',
    text: {
      ru: 'БИТВА ЧАРОДЕЕВ',
      en: 'WIZARD WAR',
      zh: '法师之战'
    },
    subtext: {
      ru: 'ПРОРОЧЕСТВО ПОРОГА',
      en: 'PROPHECY OF THE THRESHOLD',
      zh: '界门预言'
    }
  },
  {
    id: 'dungeon_chapter',
    startSec: 25.9,
    endSec: 29.1,
    fadeInSec: 0.7,
    fadeOutSec: 0.7,
    kind: 'chapter',
    text: {
      ru: 'НИЖНИЕ КАЗЕМАТЫ · ЦИТАДЕЛЬ ПЕЧАТИ',
      en: 'LOWER DUNGEONS · CITADEL OF THE SEAL',
      zh: '下层地牢 · 封印要塞'
    }
  }
] as const;

export const TRAILER_SKIP_LABEL: Record<GameLanguage, string> = {
  ru: 'Пропустить',
  en: 'Skip',
  zh: '跳过'
};

export const TRAILER_SKIP_HINT: Record<GameLanguage, string> = {
  ru: 'Esc / Пробел',
  en: 'Esc / Space',
  zh: 'Esc / 空格'
};

export interface TrailerCameraSample {
  camX: number;
  camY: number;
  camZ: number;
  lookX: number;
  lookY: number;
  lookZ: number;
  fov: number;
  nearClip: number;
  roll: number;
  dawnProgress: number;
  blackoutOpacity: number;
}

// Target coordinates of the Southwest Cavern Stone-Arched Prison Window (cleanly outside sw_cavern exterior wall)
export const DUNGEON_GRATE_POS = {
  x: -179.0,
  y: 8.5,
  z: 144.0
};

// Geometric focal center of the asymmetrical Citadel of the Seal layout
const CITADEL_CENTER_X = 6;
const CITADEL_CENTER_Z = -6;

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(t: number): number {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
}

/**
 * Collision-free bird-flight spiral zoom safely outside outer Citadel towers & roofs:
 * Act I  (0..8s)  : High wide north vista (R=385m, Y=176m) over river canyon, viaduct & whole fortress
 * Act II (8..18s) : Wide scenic spiral outside Diagonal Gallery, Heptagonal Throne Cathedral & Octagonal Keep
 * Act III(18..25s): Smooth exterior glide (R->224m, Y->84m) past 255-deg Spiral Wing & Hexagonal Oculus
 * Act IV (25..30s): Clean swoop down outside the southwest cliff directly to the projecting sw_cavern arched prison window
 */
export function sampleTrailerCamera(elapsedSec: number, out: TrailerCameraSample): TrailerCameraSample {
  const t = Math.max(0, Math.min(TRAILER_DURATION_SEC, elapsedSec));
  const u = t / TRAILER_DURATION_SEC;

  const spiralU = clamp01(t / 25.0);
  const easedSpiral = spiralU < 0.5
    ? 2 * spiralU * spiralU
    : 1 - Math.pow(-2 * spiralU + 2, 2) / 2;

  // Sweep 468 deg (-2.85*PI -> -0.25*PI) safely clear of all ~190m exterior wings
  const startAngle = -Math.PI * 2.85;
  const endAngle = -Math.PI * 0.25;
  const theta = lerp(startAngle, endAngle, easedSpiral * 0.93 + spiralU * 0.07);

  // Stay >= 224m outside all outer Citadel towers & roofs during Acts I-III
  const spiralRadius = lerp(385, 224, Math.pow(spiralU, 0.72));
  const wingBob = Math.sin(spiralU * Math.PI * 3.6) * (1 - spiralU) * 4.0;
  const spiralHeight = lerp(176, 84, Math.pow(spiralU, 0.80)) + wingBob;

  const spiralCamX = CITADEL_CENTER_X + Math.sin(theta) * spiralRadius;
  const spiralCamZ = CITADEL_CENTER_Z + Math.cos(theta) * spiralRadius;

  // Look focus lifts smoothly from valley/bridge panorama (y=16) up to Citadel spires & courtyard (y=42)
  const lookUpBlend = smoothstep((t - 4.5) / 15.5);
  const spiralLookX = lerp(CITADEL_CENTER_X + 10, CITADEL_CENTER_X - 8, lookUpBlend);
  const spiralLookY = lerp(16, 42, lookUpBlend);
  const spiralLookZ = lerp(CITADEL_CENTER_Z - 12, CITADEL_CENTER_Z + 10, lookUpBlend);

  // Act IV plunge from exterior SW cliff approach straight to projecting sw_cavern stone-arched prison window
  const diveT = smoothstep((t - 24.3) / 5.4);
  const divePosT = Math.pow(diveT, 1.12);

  const finalCamX = DUNGEON_GRATE_POS.x - 7.8;
  const finalCamY = DUNGEON_GRATE_POS.y + 0.35;
  const finalCamZ = DUNGEON_GRATE_POS.z + 7.8;

  out.camX = lerp(spiralCamX, finalCamX, divePosT);
  out.camY = lerp(spiralHeight, finalCamY, divePosT);
  out.camZ = lerp(spiralCamZ, finalCamZ, divePosT);

  const diveLookT = smoothstep((t - 24.0) / 4.2);
  out.lookX = lerp(spiralLookX, DUNGEON_GRATE_POS.x + 2.6, diveLookT);
  out.lookY = lerp(spiralLookY, DUNGEON_GRATE_POS.y - 0.35, diveLookT);
  out.lookZ = lerp(spiralLookZ, DUNGEON_GRATE_POS.z - 2.6, diveLookT);

  const spireFovBlend = smoothstep((t - 15.0) / 8.0);
  const diveFovBlend = smoothstep((t - 25.0) / 4.5);
  out.fov = lerp(lerp(52, 44, spireFovBlend), 48, diveFovBlend);

  // High near-clip during aerial flight dramatically boosts Z-buffer precision (zero flicker),
  // tightening smoothly to 0.65m only for the final dungeon grate close-up
  out.nearClip = lerp(3.4, 0.65, divePosT);

  out.roll = Math.sin(u * Math.PI * 2.4) * 0.022 * (1 - diveT);
  // Smooth morning sunrise across Acts I-III (pre-dawn 0 -> rose dawn 0.45 -> radiant morning 1.0)
  out.dawnProgress = smoothstep(t / 24.5);
  out.blackoutOpacity = smoothstep((t - 28.45) / 1.35);

  return out;
}
