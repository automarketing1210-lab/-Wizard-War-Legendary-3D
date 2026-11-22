export type QualityPreference = 'auto' | 'low' | 'medium' | 'high';
export type ResolvedQualityTier = 'low' | 'medium' | 'high';

export interface ResolvedQualityConfig {
  preference: QualityPreference;
  tier: ResolvedQualityTier;
  isMobileOrTouch: boolean;
  isSoftwareGl: boolean;
  pixelRatio: number;
  antialias: boolean;
  shadowMapEnabled: boolean;
  shadowMapSize: 512 | 1024;
  textureResolution: 256 | 512;
  ambientParticleCount: number;
  maxZoneTorchLights: number;
  useEnvMap: boolean;
}

import { saveManager } from './saveManager';

export function loadQualityPreference(): QualityPreference {
  try {
    const q = saveManager.getCurrentEnvelope().payload.settings.graphicsQuality;
    if (q === 'auto' || q === 'low' || q === 'medium' || q === 'high') {
      return q;
    }
  } catch {
    // ignore storage restriction
  }
  return 'auto';
}

export function saveQualityPreference(pref: QualityPreference): void {
  try {
    saveManager.saveGame('settings_quality', {
      settings: { graphicsQuality: pref }
    });
  } catch {
    // ignore storage restriction
  }
}

export function detectIsMobileOrTouch(): boolean {
  if (typeof window === 'undefined') return false;
  const hasCoarse = window.matchMedia?.('(pointer: coarse)')?.matches ?? false;
  const anyCoarse = window.matchMedia?.('(any-pointer: coarse)')?.matches ?? false;
  const hasTouch = (navigator.maxTouchPoints || 0) > 0 || 'ontouchstart' in window;
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  const isTabletOrPhoneUa = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|MIUI|Xiaomi|Redmi|POCO|Pad/i.test(ua);
  const isIpadDesktopUa = /Macintosh/i.test(ua) && (navigator.maxTouchPoints || 0) > 1;
  const compactScreen = Math.min(window.innerWidth, window.innerHeight) <= 1024;
  return hasCoarse || anyCoarse || isIpadDesktopUa || (hasTouch && (isTabletOrPhoneUa || compactScreen));
}

export function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = (canvas.getContext('webgl2') || canvas.getContext('webgl')) as WebGLRenderingContext | null;
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export function resolveQualityConfig(preference: QualityPreference = loadQualityPreference()): ResolvedQualityConfig {
  const isMobileOrTouch = detectIsMobileOrTouch();
  const isSoftwareGl = detectSoftwareWebGL();
  const cores = typeof navigator !== 'undefined' ? (navigator.hardwareConcurrency || 4) : 4;
  const mem = typeof navigator !== 'undefined' ? ((navigator as any).deviceMemory || 4) : 4;
  const rawDpr = typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1;

  let tier: ResolvedQualityTier;
  if (preference !== 'auto') {
    tier = preference;
  } else if (isSoftwareGl || mem <= 2 || cores <= 2) {
    tier = 'low';
  } else if (isMobileOrTouch || mem <= 4 || cores <= 4) {
    tier = 'medium';
  } else {
    tier = 'high';
  }

  if (tier === 'low') {
    return {
      preference,
      tier,
      isMobileOrTouch,
      isSoftwareGl,
      pixelRatio: 1,
      antialias: false,
      shadowMapEnabled: !isSoftwareGl && !isMobileOrTouch,
      shadowMapSize: 512,
      textureResolution: 256,
      ambientParticleCount: 64,
      maxZoneTorchLights: 5,
      useEnvMap: true
    };
  }

  if (tier === 'medium') {
    return {
      preference,
      tier,
      isMobileOrTouch,
      isSoftwareGl,
      pixelRatio: isSoftwareGl ? 1 : Math.min(rawDpr, isMobileOrTouch ? 1.35 : 1.5),
      antialias: !isSoftwareGl,
      shadowMapEnabled: !isSoftwareGl,
      shadowMapSize: 512,
      textureResolution: isMobileOrTouch ? 256 : 512,
      ambientParticleCount: 96,
      maxZoneTorchLights: 8,
      useEnvMap: true
    };
  }

  return {
    preference,
    tier,
    isMobileOrTouch,
    isSoftwareGl,
    pixelRatio: isSoftwareGl ? 1 : Math.min(rawDpr, 2),
    antialias: !isSoftwareGl,
    shadowMapEnabled: !isSoftwareGl,
    shadowMapSize: 1024,
    textureResolution: 512,
    ambientParticleCount: 150,
    maxZoneTorchLights: 8,
    useEnvMap: true
  };
}
