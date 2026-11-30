import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import {
  CASTLE_KEEP_ZONES,
  NORTH_GATE_X,
  NORTH_GATE_Z,
  getKeepExteriorWallSegments,
  isPointInKeep
} from '../game/arenaLayout';
import { DUNGEON_GRATE_POS, sampleTrailerCamera, TrailerCameraSample } from './trailerScript';
import { mountTrailerWildlife } from './trailerWildlife';
import {
  buildArchedWindowLibrary,
  buildDetailedConicalRoofGroup,
  buildDetailedPitchedRoofGroup,
  mountDungeonCellInterior,
  mountTrailerForest,
  mountTrailerHeraldry
} from './trailerDetails';

export interface TrailerWorldHandle {
  update: (elapsedSec: number) => TrailerCameraSample;
  dispose: () => void;
  isWebGLAvailable: boolean;
}

function detectSoftwareWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext | null): boolean {
  if (!gl) return true;
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const rendererName = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '').toLowerCase();
      if (
        rendererName.includes('swiftshader') ||
        rendererName.includes('llvmpipe') ||
        rendererName.includes('software') ||
        rendererName.includes('mesa offscreen') ||
        rendererName.includes('microsoft basic render')
      ) {
        return true;
      }
    }
  } catch {
    return false;
  }
  return false;
}

function createDarkFortressStoneTexture(seed = 1): THREE.CanvasTexture {
  const size = 512;
  const cvs = document.createElement('canvas');
  cvs.width = size;
  cvs.height = size;
  const ctx = cvs.getContext('2d')!;

  ctx.fillStyle = '#3b3b42';
  ctx.fillRect(0, 0, size, size);

  const rows = 18;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const cols = 7;
    const colW = size / cols;
    const stagger = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + stagger;
      const hash = Math.sin((r * 41 + c * 19 + seed) * 12.9898) * 43758.5453;
      const frac = hash - Math.floor(hash);
      const base = Math.round(64 + frac * 42);
      const mossTint = frac > 0.76 ? 11 : 0;
      const warmTint = frac < 0.25 ? 6 : 0;
      ctx.fillStyle = `rgb(${base + warmTint}, ${base + mossTint}, ${base + 5})`;
      ctx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);

      // Top chamfer highlight & bottom chisel shadow for realistic stone relief
      ctx.fillStyle = 'rgba(220, 224, 232, 0.14)';
      ctx.fillRect(x + 2, y + 2, colW - 4, 2);
      ctx.fillStyle = 'rgba(8, 9, 14, 0.34)';
      ctx.fillRect(x + 2, y + rowH - 4, colW - 4, 2);
    }
    ctx.fillStyle = 'rgba(10, 11, 16, 0.62)';
    ctx.fillRect(0, y, size, 2.2);
  }

  // Vertical rain-streak weathering & mossy patina
  for (let i = 0; i < 96; i++) {
    const x = (i * 53 + seed * 31) % size;
    const h = 40 + ((i * 19) % 140);
    const y = (i * 89) % (size - h);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(24, 42, 26, 0.18)' : 'rgba(12, 13, 18, 0.16)';
    ctx.fillRect(x, y, 2 + (i % 4), h);
  }

  const tex = new THREE.CanvasTexture(cvs);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSlateRoofTexture(): THREE.CanvasTexture {
  const size = 512;
  const cvs = document.createElement('canvas');
  cvs.width = size;
  cvs.height = size;
  const ctx = cvs.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#3e4657');
  grad.addColorStop(0.5, '#2b313f');
  grad.addColorStop(1, '#1c202a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const courseH = 24;
  const tileW = 36;
  for (let y = 0, row = 0; y < size; y += courseH, row++) {
    const offset = (row % 2) * (tileW * 0.5);
    for (let x = -tileW; x < size + tileW; x += tileW) {
      const h = Math.sin((row * 29 + x * 13) * 12.9898) * 43758.5453;
      const frac = h - Math.floor(h);
      const v = Math.round(52 + frac * 28);
      ctx.fillStyle = `rgb(${v - 4}, ${v + (frac > 0.8 ? 8 : 2)}, ${v + 16})`;
      ctx.fillRect(x + offset + 1.5, y + 2, tileW - 3, courseH - 4);
      // Tile bevel highlight
      ctx.fillStyle = 'rgba(180, 198, 224, 0.14)';
      ctx.fillRect(x + offset + 1.5, y + 2, tileW - 3, 1.8);
    }
    ctx.fillStyle = 'rgba(6, 8, 12, 0.65)';
    ctx.fillRect(0, y, size, 2.5);
  }

  const tex = new THREE.CanvasTexture(cvs);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMoonTexture(): THREE.CanvasTexture {
  const size = 256;
  const cvs = document.createElement('canvas');
  cvs.width = size;
  cvs.height = size;
  const ctx = cvs.getContext('2d')!;

  const grad = ctx.createRadialGradient(112, 108, 12, 128, 128, 124);
  grad.addColorStop(0, '#f4f7fc');
  grad.addColorStop(0.75, '#d8e2ef');
  grad.addColorStop(1, '#9fb0c8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle lunar maria & craters
  const craters: Array<[number, number, number, number]> = [
    [92, 86, 36, 0.16],
    [156, 114, 28, 0.14],
    [118, 162, 32, 0.12],
    [172, 168, 18, 0.15],
    [76, 144, 22, 0.13],
    [142, 74, 16, 0.11]
  ];
  for (const [cx, cy, r, a] of craters) {
    const cg = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r);
    cg.addColorStop(0, `rgba(76, 92, 118, ${a})`);
    cg.addColorStop(1, 'rgba(76, 92, 118, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(cvs);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSoftGlowTexture(): THREE.CanvasTexture {
  const size = 128;
  const cvs = document.createElement('canvas');
  cvs.width = size;
  cvs.height = size;
  const ctx = cvs.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0, 'rgba(255, 255, 255, 1)');
  g.addColorStop(0.28, 'rgba(255, 245, 220, 0.55)');
  g.addColorStop(0.65, 'rgba(255, 220, 170, 0.15)');
  g.addColorStop(1, 'rgba(255, 220, 170, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(cvs);
}

function createWaterNormalBumpTexture(): THREE.CanvasTexture {
  const size = 256;
  const cvs = document.createElement('canvas');
  cvs.width = size;
  cvs.height = size;
  const ctx = cvs.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 2) {
    for (let x = 0; x < size; x += 4) {
      const w1 = Math.sin(x * 0.098 + y * 0.049) * 0.5 + 0.5;
      const w2 = Math.cos(x * 0.049 - y * 0.147) * 0.5 + 0.5;
      const val = Math.round(92 + (w1 * 0.55 + w2 * 0.45) * 95);
      ctx.fillStyle = `rgb(${val},${val},${val})`;
      ctx.fillRect(x, y, 4, 2);
    }
  }

  const tex = new THREE.CanvasTexture(cvs);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  return tex;
}

function createCloudAlphaTexture(): THREE.CanvasTexture {
  const size = 256;
  const cvs = document.createElement('canvas');
  cvs.width = size;
  cvs.height = size;
  const ctx = cvs.getContext('2d')!;
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, size, size);

  const puffs = [
    [128, 128, 96, 0.34],
    [80, 136, 62, 0.28],
    [176, 122, 64, 0.28],
    [118, 96, 56, 0.22],
    [148, 152, 54, 0.22]
  ];
  for (const [cx, cy, r, a] of puffs) {
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
    g.addColorStop(0, `rgba(255,255,255,${a})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return new THREE.CanvasTexture(cvs);
}

// Distinct wall & roof heights per zone so adjacent zones step cleanly without coplanar fighting
function getZoneRoofHeight(zoneId: string): number {
  switch (zoneId) {
    case 'sw_cavern':
      return 20.0;
    case 'sw_triangle':
      return 26.4;
    case 'west_spiral':
      return 30.2;
    case 'west_diamond_vault':
      return 19.2;
    case 'west_vault_neck':
      return 24.6;
    case 'nw_hex_rotunda':
      return 36.8;
    case 'south_serpentine_w':
      return 27.6;
    case 'south_serpentine_e':
      return 29.0;
    case 'south_sunken_pit':
      return 17.5;
    case 'se_oct_tower':
      return 42.5;
    case 'central_courtyard':
      return 34.4;
    case 'throne_nave':
      return 52.0;
    case 'throne_heptagon_apse':
      return 57.5;
    case 'ne_diagonal_gallery':
      return 32.0;
    case 'ne_tower':
      return 45.0;
    case 'north_arcade':
      return 33.4;
    case 'north_exit_alcove':
      return 35.2;
    default:
      return 30.0;
  }
}

// Stratified floor heights so overlapping zone slabs never occupy the exact same Y plane
function getZoneFloorTopY(zoneId: string, baseY = 0): number {
  switch (zoneId) {
    case 'sw_cavern':
      return baseY - 0.8;
    case 'sw_triangle':
      return baseY + 0.0;
    case 'west_spiral':
      return baseY + 0.45;
    case 'west_diamond_vault':
      return baseY - 1.6;
    case 'west_vault_neck':
      return baseY + 0.2;
    case 'nw_hex_rotunda':
      return baseY + 0.9;
    case 'south_serpentine_w':
      return baseY + 0.7;
    case 'south_sunken_pit':
      return baseY;
    case 'south_serpentine_e':
      return baseY + 1.15;
    case 'se_oct_tower':
      return baseY + 1.6;
    case 'central_courtyard':
      return baseY + 0.15;
    case 'throne_nave':
      return baseY + 2.2;
    case 'throne_heptagon_apse':
      return baseY + 3.5;
    case 'ne_diagonal_gallery':
      return baseY + 1.4;
    case 'ne_tower':
      return baseY + 1.9;
    case 'north_arcade':
      return baseY + 1.1;
    case 'north_exit_alcove':
      return baseY + 0.5;
    default:
      return baseY;
  }
}

/**
 * Renders the stabilized Citadel of the Seal with stratified non-overlapping courtyard terraces,
 * offset masonry wall joints, true extruded Gothic ridged roofs, glowing wrought-iron braziers,
 * horizontal high-altitude sky clouds, and collision-free spiral orbit -> sw_cavern plunge.
 */
export function mountTrailerWorld(
  canvas: HTMLCanvasElement,
  onContextLost?: () => void
): TrailerWorldHandle {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false
    });
  } catch {
    return {
      update: (sec) =>
        sampleTrailerCamera(sec, {
          camX: 0,
          camY: 170,
          camZ: -320,
          lookX: 6,
          lookY: 16,
          lookZ: -6,
          fov: 52,
          nearClip: 3.4,
          roll: 0,
          dawnProgress: 0,
          blackoutOpacity: 0
        }),
      dispose: () => {},
      isWebGLAvailable: false
    };
  }

  const gl = renderer.getContext();
  const isSoftwareGl = detectSoftwareWebGL(gl);

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.78;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = !isSoftwareGl;
  if (!isSoftwareGl) {
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }

  const scene = new THREE.Scene();
  const preDawnFogCol = new THREE.Color('#1c2335');
  const roseDawnFogCol = new THREE.Color('#8e5f52');
  const morningFogCol = new THREE.Color('#6c8ba3');
  const workingSkyColor = preDawnFogCol.clone();

  scene.background = workingSkyColor;
  const fog = new THREE.FogExp2(workingSkyColor.getHex(), 0.00175);
  scene.fog = fog;

  // Procedural Atmospheric Sunrise Sky Dome (balanced pre-dawn -> rose dawn -> crisp morning without blowout)
  const skyUniforms = {
    uDawn: { value: 0 },
    uSunDir: { value: new THREE.Vector3(240, 48, -140).normalize() }
  };
  const skyDomeMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec3 vWorldDir;
      uniform float uDawn;
      uniform vec3 uSunDir;
      void main() {
        float h = clamp(vWorldDir.y, -0.15, 1.0);
        vec3 preZenith = vec3(0.05, 0.08, 0.17);
        vec3 preHorizon = vec3(0.22, 0.21, 0.31);
        vec3 roseZenith = vec3(0.14, 0.25, 0.42);
        vec3 roseHorizon = vec3(0.66, 0.41, 0.32);
        vec3 mornZenith = vec3(0.15, 0.34, 0.56);
        vec3 mornHorizon = vec3(0.50, 0.59, 0.67);

        float t1 = smoothstep(0.0, 0.45, uDawn);
        float t2 = smoothstep(0.40, 1.0, uDawn);
        vec3 zenith = mix(mix(preZenith, roseZenith, t1), mornZenith, t2);
        vec3 horizon = mix(mix(preHorizon, roseHorizon, t1), mornHorizon, t2);

        float gradT = pow(clamp((h + 0.04) / 0.86, 0.0, 1.0), 0.68);
        vec3 col = mix(horizon, zenith, gradT);

        float sunAlign = max(0.0, dot(normalize(vWorldDir), normalize(uSunDir)));
        vec3 dawnCorona = mix(vec3(0.95, 0.48, 0.22), vec3(0.96, 0.78, 0.48), t2);
        col += dawnCorona * (pow(sunAlign, 18.0) * 0.40 + pow(sunAlign, 5.0) * 0.12);
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(1100, 32, 20), skyDomeMat);
  scene.add(skyDome);

  const camera = new THREE.PerspectiveCamera(
    52,
    Math.max(1, window.innerWidth) / Math.max(1, window.innerHeight),
    3.4,
    1850
  );

  // GPU-Guarded Post-Processing (RenderPass -> Calibrated Subtle Bloom -> OutputPass)
  let composer: EffectComposer | null = null;
  let bloomPass: UnrealBloomPass | null = null;
  if (!isSoftwareGl) {
    const initW = Math.max(1, window.innerWidth);
    const initH = Math.max(1, window.innerHeight);
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    bloomPass = new UnrealBloomPass(new THREE.Vector2(initW, initH), 0.20, 0.35, 0.92);
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());
  }

  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envTarget = pmrem.fromScene(roomEnv, 0.04);
  scene.environment = envTarget.texture;
  scene.environmentIntensity = 0.36;
  roomEnv.dispose();
  pmrem.dispose();

  const hemiLight = new THREE.HemisphereLight('#6984ad', '#20222b', 0.44);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#ffac6e', 0.55);
  sunLight.position.set(240, 56, -145);
  if (!isSoftwareGl) {
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 60;
    sunLight.shadow.camera.far = 560;
    sunLight.shadow.camera.left = -210;
    sunLight.shadow.camera.right = 210;
    sunLight.shadow.camera.top = 210;
    sunLight.shadow.camera.bottom = -210;
    sunLight.shadow.bias = -0.0006;
    sunLight.shadow.normalBias = 0.06;
    sunLight.shadow.radius = 2.4;
  }
  scene.add(sunLight);

  // Cool silver Moonlight visible in pre-dawn Act I before fading into morning daylight
  const moonLight = new THREE.DirectionalLight('#8eb5e8', 0.46);
  moonLight.position.set(-240, 260, 320);
  scene.add(moonLight);

  const coolFillLight = new THREE.DirectionalLight('#6cb4cf', 0.24);
  coolFillLight.position.set(-220, 120, 180);
  scene.add(coolFillLight);

  // Textures & Anisotropic Sharpness
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const stoneTex = createDarkFortressStoneTexture(3);
  stoneTex.repeat.set(3, 3);
  stoneTex.anisotropy = maxAniso;
  const sandstoneTex = createDarkFortressStoneTexture(11);
  sandstoneTex.repeat.set(2, 2);
  sandstoneTex.anisotropy = maxAniso;
  const slateTex = createSlateRoofTexture();
  slateTex.repeat.set(4, 3);
  slateTex.anisotropy = maxAniso;
  const waterTex = createWaterNormalBumpTexture();
  waterTex.anisotropy = maxAniso;
  const cloudTex = createCloudAlphaTexture();
  const moonTex = createMoonTexture();
  const glowTex = createSoftGlowTexture();

  // Celestial Bodies: Setting Moon + Rising Morning Sun (calibrated without blown-out halo)
  const sunDiscMat = new THREE.MeshBasicMaterial({ color: '#ffd994', fog: false, transparent: true, opacity: 0.72 });
  const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(24, 32), sunDiscMat);
  sunDisc.position.set(560, 250, -340);
  sunDisc.lookAt(0, 40, 0);
  scene.add(sunDisc);

  const sunCoronaMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: '#ffab57',
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false
  });
  const sunCorona = new THREE.Sprite(sunCoronaMat);
  sunCorona.position.copy(sunDisc.position);
  sunCorona.scale.set(165, 165, 1);
  scene.add(sunCorona);

  const moonDiscMat = new THREE.MeshBasicMaterial({
    map: moonTex,
    color: '#e8f0ff',
    fog: false,
    transparent: true,
    opacity: 0.25
  });
  const moonDisc = new THREE.Mesh(new THREE.CircleGeometry(24, 32), moonDiscMat);
  moonDisc.position.set(-420, 325, 560);
  moonDisc.lookAt(0, 30, 0);
  scene.add(moonDisc);

  const moonHaloMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: '#9ec5ff',
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false
  });
  const moonHalo = new THREE.Sprite(moonHaloMat);
  moonHalo.position.copy(moonDisc.position);
  moonHalo.scale.set(170, 170, 1);
  scene.add(moonHalo);

  const starCount = 340;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const h1 = Math.sin(i * 47.23 + 1.9) * 43758.5453;
    const h2 = Math.sin(i * 83.11 + 5.7) * 29432.1234;
    const r1 = h1 - Math.floor(h1);
    const r2 = h2 - Math.floor(h2);
    const az = r1 * Math.PI * 2;
    const el = 0.22 + r2 * 1.18;
    const rad = 980;
    starPos[i * 3] = Math.cos(el) * Math.sin(az) * rad;
    starPos[i * 3 + 1] = Math.sin(el) * rad;
    starPos[i * 3 + 2] = Math.cos(el) * Math.cos(az) * rad;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: '#e2ecff',
    size: 3.4,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.05,
    depthWrite: false,
    fog: false
  });
  const starPoints = new THREE.Points(starGeo, starMat);
  scene.add(starPoints);

  const wallStoneMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    bumpMap: stoneTex,
    bumpScale: 0.55,
    color: '#938e88',
    roughness: 0.86,
    metalness: 0.06,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1
  });

  const trimStoneMat = new THREE.MeshStandardMaterial({
    map: sandstoneTex,
    bumpMap: sandstoneTex,
    bumpScale: 0.35,
    color: '#67646c',
    roughness: 0.82,
    metalness: 0.1
  });

  const cragRockMat = new THREE.MeshStandardMaterial({
    color: '#34363d',
    roughness: 0.94,
    metalness: 0.04
  });

  const slateRoofMat = new THREE.MeshStandardMaterial({
    map: slateTex,
    bumpMap: slateTex,
    bumpScale: 0.28,
    color: '#3b4457',
    roughness: 0.62,
    metalness: 0.26
  });

  const throneRoofMat = new THREE.MeshStandardMaterial({
    map: slateTex,
    bumpMap: slateTex,
    bumpScale: 0.28,
    color: '#4c355c',
    roughness: 0.54,
    metalness: 0.34
  });

  const bannerCrimsonMat = new THREE.MeshStandardMaterial({
    color: '#881337',
    roughness: 0.68,
    side: THREE.DoubleSide
  });

  const goldAccentMat = new THREE.MeshStandardMaterial({
    color: '#d8ad58',
    roughness: 0.3,
    metalness: 0.84
  });

  const ironMat = new THREE.MeshStandardMaterial({
    color: '#1e2228',
    roughness: 0.48,
    metalness: 0.85
  });

  const tealGlowMat = new THREE.MeshStandardMaterial({
    color: '#5eead4',
    emissive: '#14b8a6',
    emissiveIntensity: 1.9,
    roughness: 0.25
  });

  const violetStainedMat = new THREE.MeshStandardMaterial({
    color: '#e9d5ff',
    emissive: '#9333ea',
    emissiveIntensity: 1.75,
    roughness: 0.28
  });

  const torchWindowMatA = new THREE.MeshStandardMaterial({
    color: '#ffcf88',
    emissive: '#e86a17',
    emissiveIntensity: 1.45,
    roughness: 0.28
  });

  const torchWindowMatB = new THREE.MeshStandardMaterial({
    color: '#fbd38d',
    emissive: '#d95312',
    emissiveIntensity: 1.35,
    roughness: 0.28
  });

  const emberFireMat = new THREE.MeshStandardMaterial({
    color: '#fed7aa',
    emissive: '#f97316',
    emissiveIntensity: 2.6,
    roughness: 0.25
  });

  const riverWaterMat = new THREE.MeshPhysicalMaterial({
    color: '#256670',
    roughness: 0.14,
    metalness: 0.22,
    clearcoat: 0.65,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.35,
    bumpMap: waterTex,
    bumpScale: 0.18
  });

  // 1. Deep Canyon River Plane (y = -32 below Citadel mountain plateau)
  const riverMesh = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), riverWaterMat);
  riverMesh.rotation.x = -Math.PI / 2;
  riverMesh.position.y = -32.0;
  scene.add(riverMesh);

  // 2. Mountain Ridge Terrain (Strictly sunken <= -10m under Citadel footprint so ZERO floor z-fighting!)
  const terrainGeo = new THREE.PlaneGeometry(1180, 1180, 110, 110);
  terrainGeo.rotateX(-Math.PI / 2);
  const tPos = terrainGeo.attributes.position as THREE.BufferAttribute;
  const tColors = new Float32Array(tPos.count * 3);
  const cMoss = new THREE.Color('#394c34');
  const cRock = new THREE.Color('#3b3d44');
  const cFrost = new THREE.Color('#cad8de');
  const tmpCol = new THREE.Color();

  for (let i = 0; i < tPos.count; i++) {
    const x = tPos.getX(i);
    const z = tPos.getZ(i);

    // Strictly keep terrain well below all CASTLE_KEEP_ZONES floor slabs (-10m)
    const insideKeepOrEdge = isPointInKeep(x, z, -38);
    let h = -37;

    if (insideKeepOrEdge) {
      h = -11.0;
    } else {
      const radial = Math.hypot(x - 10, z);
      const gorgeWave = Math.sin(x * 0.008) * 32;
      const riverDist = Math.abs(z - (-268 + gorgeWave));
      if (riverDist < 44) {
        h = -37.5;
      } else if (radial > 265) {
        const ridgeT = Math.min(1, (radial - 265) / 170);
        const undulating =
          Math.sin(x * 0.015) * Math.cos(z * 0.014) * 22 +
          Math.abs(Math.sin(x * 0.009 + 0.5) * Math.cos(z * 0.01 - 0.2)) * 92 * (z < 90 ? 1.0 : 0.45);
        h = -28 + ridgeT * (22 + undulating);
      } else {
        const cliffDrop = Math.max(0, Math.min(1, (radial - 185) / 85));
        h = -11.5 - cliffDrop * 24 + Math.sin(x * 0.06) * Math.cos(z * 0.06) * 3.8;
      }
    }

    tPos.setY(i, h);

    if (h < -22) {
      tmpCol.copy(cMoss);
    } else if (h < 18) {
      tmpCol.copy(cRock).lerp(cMoss, Math.max(0, 1 - (h + 22) / 36));
    } else if (h < 52) {
      tmpCol.copy(cRock);
    } else {
      tmpCol.copy(cRock).lerp(cFrost, Math.min(1, (h - 50) / 32));
    }
    tColors[i * 3] = tmpCol.r;
    tColors[i * 3 + 1] = tmpCol.g;
    tColors[i * 3 + 2] = tmpCol.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(tColors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMesh = new THREE.Mesh(
    terrainGeo,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.93,
      metalness: 0.03,
      polygonOffset: true,
      polygonOffsetFactor: 2,
      polygonOffsetUnits: 2
    })
  );
  terrainMesh.receiveShadow = !isSoftwareGl;
  scene.add(terrainMesh);

  // 3. REAL CITADEL OF THE SEAL GEOMETRY (Stratified terraces + non-coplanar masonry + true Gothic roofs)
  const citadelGroup = new THREE.Group();
  scene.add(citadelGroup);

  const keepFloorMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    color: '#34363f',
    roughness: 0.88,
    metalness: 0.06
  });

  // 3A. Stratified floor plinths & true wing roofs
  for (const zone of CASTLE_KEEP_ZONES) {
    const topY = getZoneFloorTopY(zone.id, zone.baseY ?? 0);

    if (zone.kind === 'rect') {
      const slabH = 18;
      const slab = new THREE.Mesh(
        new THREE.BoxGeometry(zone.halfW * 2, slabH, zone.halfD * 2),
        keepFloorMat
      );
      slab.position.set(zone.cx, topY - slabH * 0.5, zone.cz);
      slab.receiveShadow = !isSoftwareGl;
      citadelGroup.add(slab);

      if (zone.id === 'throne_nave') {
        // TRUE ELONGATED GOTHIC PITCHED CATHEDRAL ROOF with 3D stepped shingle courses & rafters
        const naveWallH = getZoneRoofHeight('throne_nave');
        const ridgeH = 24;
        const naveRoofGroup = buildDetailedPitchedRoofGroup({
          width: zone.halfW * 2 + 2.4,
          ridgeHeight: ridgeH,
          length: zone.halfD * 2 + 2.0,
          roofMat: throneRoofMat,
          trimMat: trimStoneMat,
          castShadow: !isSoftwareGl
        });
        naveRoofGroup.position.set(zone.cx, naveWallH - 1.2, zone.cz);
        citadelGroup.add(naveRoofGroup);

        // Golden Gothic spine ridge crest & ornamental crockets along Cathedral Roof peak
        const crestBeam = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.4, zone.halfD * 2 + 2.5), goldAccentMat);
        crestBeam.position.set(zone.cx, naveWallH - 1.2 + ridgeH + 0.5, zone.cz);
        citadelGroup.add(crestBeam);

        for (let cz = zone.cz - zone.halfD + 12; cz <= zone.cz + zone.halfD - 12; cz += 18) {
          const crocket = new THREE.Mesh(new THREE.ConeGeometry(1.1, 4.2, 6), goldAccentMat);
          crocket.position.set(zone.cx, naveWallH - 1.2 + ridgeH + 3.2, cz);
          citadelGroup.add(crocket);
        }

        // Stone Gothic Dormer Windows along Throne Nave pitched slopes
        for (const sideX of [-1, 1]) {
          for (let dz = -28; dz <= 28; dz += 28) {
            const dormerGroup = new THREE.Group();
            dormerGroup.position.set(zone.cx + sideX * (zone.halfW * 0.56), naveWallH + 7.5, zone.cz + dz);
            const dBody = new THREE.Mesh(new THREE.BoxGeometry(9.0, 6.2, 5.2), trimStoneMat);
            const dRoof = buildDetailedConicalRoofGroup({
              radius: 4.4,
              height: 4.8,
              sides: 4,
              roofMat: throneRoofMat,
              trimMat: trimStoneMat,
              castShadow: false
            });
            dRoof.position.y = 5.2;
            dRoof.rotation.y = Math.PI / 4;
            const dPane = new THREE.Mesh(new THREE.BoxGeometry(1.0, 3.6, 2.8), violetStainedMat);
            dPane.position.set(sideX * 4.2, 0.2, 0);
            dormerGroup.add(dBody, dRoof, dPane);
            citadelGroup.add(dormerGroup);
          }
        }

        // Perpendicular cross-transept Gothic gables with 3D shingle courses & rafters
        const transeptGroup = buildDetailedPitchedRoofGroup({
          width: 28,
          ridgeHeight: 16,
          length: zone.halfW * 2 + 8,
          roofMat: throneRoofMat,
          trimMat: trimStoneMat,
          castShadow: !isSoftwareGl
        });
        transeptGroup.rotation.y = Math.PI / 2;
        transeptGroup.position.set(zone.cx, naveWallH - 1.0, zone.cz - 8);
        citadelGroup.add(transeptGroup);
      }
    } else if (zone.kind === 'circle') {
      const slabH = 18;
      const slab = new THREE.Mesh(
        new THREE.CylinderGeometry(zone.r, zone.r * 1.06, slabH, 24),
        keepFloorMat
      );
      slab.position.set(zone.cx, topY - slabH * 0.5, zone.cz);
      slab.receiveShadow = !isSoftwareGl;
      citadelGroup.add(slab);
    } else {
      // Extruded asymmetric polygon slab with stratified unique topY
      const shape = new THREE.Shape();
      zone.vertices.forEach((v, idx) => {
        if (idx === 0) shape.moveTo(v.x, -v.z);
        else shape.lineTo(v.x, -v.z);
      });
      shape.closePath();

      const plinthH = 20;
      const plinthGeo = new THREE.ExtrudeGeometry(shape, { depth: plinthH, bevelEnabled: false });
      plinthGeo.rotateX(-Math.PI / 2);
      const plinth = new THREE.Mesh(plinthGeo, keepFloorMat);
      plinth.position.y = topY - plinthH;
      plinth.receiveShadow = !isSoftwareGl;
      citadelGroup.add(plinth);

      // Wing ceiling slabs at distinct stepped heights (leaving open courtyards, sw_cavern, diamond_vault exposed)
      const coveredPolys = ['sw_triangle', 'west_vault_neck', 'south_serpentine_w', 'south_serpentine_e', 'ne_diagonal_gallery', 'north_arcade'];
      if (coveredPolys.includes(zone.id)) {
        const wallH = getZoneRoofHeight(zone.id);
        const capGeo = new THREE.ExtrudeGeometry(shape, { depth: 2.0, bevelEnabled: false });
        capGeo.rotateX(-Math.PI / 2);
        const capMesh = new THREE.Mesh(capGeo, slateRoofMat);
        capMesh.position.y = wallH - 3.6;
        capMesh.castShadow = !isSoftwareGl;
        capMesh.receiveShadow = !isSoftwareGl;
        citadelGroup.add(capMesh);
      }
    }
  }

  // Dedicated Ridged Pitched Roofs with 3D Shingle Courses, Rafters & Spine Beams
  const addWingRidgeRoof = (
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    width: number,
    ridgeH: number,
    baseY: number,
    mat: THREE.Material = slateRoofMat
  ) => {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const roofGroup = buildDetailedPitchedRoofGroup({
      width,
      ridgeHeight: ridgeH,
      length: len,
      roofMat: mat,
      trimMat: trimStoneMat,
      castShadow: !isSoftwareGl
    });
    roofGroup.position.set((x0 + x1) * 0.5, baseY, (z0 + z1) * 0.5);
    roofGroup.rotation.y = angle;
    citadelGroup.add(roofGroup);
  };

  addWingRidgeRoof(86, -42, 122, -130, 32, 14, getZoneRoofHeight('ne_diagonal_gallery') - 0.6);
  addWingRidgeRoof(104, -138, 28, -158, 28, 13, getZoneRoofHeight('north_arcade') - 0.6);
  addWingRidgeRoof(-62, 108, 14, 140, 28, 11, getZoneRoofHeight('south_serpentine_w') - 0.6);
  addWingRidgeRoof(42, 136, 122, 98, 28, 11, getZoneRoofHeight('south_serpentine_e') - 0.6);

  // Steep Ribbed & Shingled Gothic Prow Roof over Triangular Vestibule (sw_triangle)
  const triRoof = buildDetailedConicalRoofGroup({
    radius: 42,
    height: 18,
    sides: 3,
    roofMat: slateRoofMat,
    trimMat: trimStoneMat,
    castShadow: !isSoftwareGl
  });
  triRoof.position.set(-83, getZoneRoofHeight('sw_triangle') + 8.5, 105);
  triRoof.rotation.y = 0.25;
  citadelGroup.add(triRoof);

  // Mount Seven Seals Heraldry (Vertical Banners, Wall Shields & Gate Medallions)
  const heraldry = mountTrailerHeraldry(
    citadelGroup,
    goldAccentMat,
    ironMat,
    trimStoneMat,
    tealGlowMat,
    NORTH_GATE_X,
    NORTH_GATE_Z,
    maxAniso
  );

  // 3B. Non-Z-Fighting Exterior Curtain Walls + 3 Varieties of Enlarged Stone-Arched Barred Windows
  const extWalls = getKeepExteriorWallSegments();
  const windowLib = buildArchedWindowLibrary();
  const buttressGeo = new THREE.BoxGeometry(2.6, 22, 4.4);
  const merlonGeo = new THREE.BoxGeometry(2.3, 2.6, 1.3);
  const jointPierGeo = new THREE.BoxGeometry(5.2, 1, 5.2);

  const maxWindows = extWalls.length * 3;
  const buttressInst = new THREE.InstancedMesh(buttressGeo, trimStoneMat, extWalls.length * 3);
  const merlonInst = new THREE.InstancedMesh(merlonGeo, wallStoneMat, extWalls.length * 6);
  const pierInst = new THREE.InstancedMesh(jointPierGeo, trimStoneMat, extWalls.length);

  // Type 1: Wide Stone-Arched Prison/Casement Windows
  const pWinFrameInst = new THREE.InstancedMesh(windowLib.prisonFrameGeo, trimStoneMat, maxWindows);
  const pWinGlowInstA = new THREE.InstancedMesh(windowLib.prisonGlowGeo, torchWindowMatA, maxWindows);
  const pWinGlowInstB = new THREE.InstancedMesh(windowLib.prisonGlowGeo, torchWindowMatB, maxWindows);
  const pWinGrilleInst = new THREE.InstancedMesh(windowLib.prisonGrilleGeo, ironMat, maxWindows);

  // Type 2: Tall Pointed Gothic Arched Windows
  const gWinFrameInst = new THREE.InstancedMesh(windowLib.gothicFrameGeo, trimStoneMat, maxWindows);
  const gWinGlowInstA = new THREE.InstancedMesh(windowLib.gothicGlowGeo, torchWindowMatA, maxWindows);
  const gWinGlowInstB = new THREE.InstancedMesh(windowLib.gothicGlowGeo, torchWindowMatB, maxWindows);
  const gWinGrilleInst = new THREE.InstancedMesh(windowLib.gothicGrilleGeo, ironMat, maxWindows);

  const dummy = new THREE.Object3D();
  let bIdx = 0;
  let mIdx = 0;
  let pfIdx = 0;
  let pgAIdx = 0;
  let pgBIdx = 0;
  let prIdx = 0;
  let gfIdx = 0;
  let ggAIdx = 0;
  let ggBIdx = 0;
  let grIdx = 0;
  let pIdx = 0;

  extWalls.forEach((seg, segIdx) => {
    // Micro-stagger adjacent segments in height & thickness so overlapping corners NEVER Z-fight!
    const hJitter = ((segIdx % 5) - 2) * 0.14;
    const thickJitter = ((segIdx % 3) - 1) * 0.12;
    const h = getZoneRoofHeight(seg.zoneId) + hJitter;

    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(seg.length, h, 3.8 + thickJitter),
      wallStoneMat
    );
    wall.position.set(seg.x, h * 0.5 - 2.2, seg.z);
    wall.rotation.y = seg.rotY;
    wall.castShadow = !isSoftwareGl;
    wall.receiveShadow = !isSoftwareGl;
    citadelGroup.add(wall);

    const cornice = new THREE.Mesh(
      new THREE.BoxGeometry(seg.length + 0.4, 1.8, 4.8 + thickJitter),
      trimStoneMat
    );
    cornice.position.set(seg.x, h - 1.4, seg.z);
    cornice.rotation.y = seg.rotY;
    citadelGroup.add(cornice);

    const forwardX = Math.sin(seg.rotY);
    const forwardZ = Math.cos(seg.rotY);
    const rightX = Math.cos(seg.rotY);
    const rightZ = -Math.sin(seg.rotY);

    // Corner/end pilaster pier capping joint cleanly
    if (pIdx < pierInst.count) {
      dummy.position.set(
        seg.x - rightX * (seg.length * 0.48),
        h * 0.5 - 1.2,
        seg.z - rightZ * (seg.length * 0.48)
      );
      dummy.rotation.set(0, seg.rotY, 0);
      dummy.scale.set(1, h + 1.8, 1);
      dummy.updateMatrix();
      pierInst.setMatrixAt(pIdx++, dummy.matrix);
    }

    const nearHeroPortal =
      seg.zoneId === 'sw_cavern' &&
      Math.hypot(seg.x - DUNGEON_GRATE_POS.x, seg.z - DUNGEON_GRATE_POS.z) < 18.5;

    const bCount = Math.max(1, Math.floor(seg.length / 18));
    for (let i = 0; i < bCount && bIdx < buttressInst.count; i++) {
      if (nearHeroPortal) continue;
      const offset = -seg.length * 0.35 + ((i + 0.5) / bCount) * (seg.length * 0.7);
      dummy.position.set(
        seg.x + rightX * offset + forwardX * 2.35,
        h * 0.36,
        seg.z + rightZ * offset + forwardZ * 2.35
      );
      dummy.rotation.set(0, seg.rotY, 0);
      dummy.scale.set(1, h / 28, 1);
      dummy.updateMatrix();
      buttressInst.setMatrixAt(bIdx++, dummy.matrix);

      if (h >= 24 && seg.length >= 13) {
        const clampedOff = Math.max(-seg.length * 0.34, Math.min(seg.length * 0.34, offset + 4.4));
        const wxBase = seg.x + rightX * clampedOff + forwardX * 1.98;
        const wzBase = seg.z + rightZ * clampedOff + forwardZ * 1.98;
        const useGothic = h >= 33 && (segIdx + i) % 2 === 1;
        const wy = useGothic ? h * 0.61 : h * 0.58;

        dummy.position.set(wxBase, wy, wzBase);
        dummy.rotation.set(0, seg.rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();

        if (useGothic && gfIdx < gWinFrameInst.count) {
          gWinFrameInst.setMatrixAt(gfIdx++, dummy.matrix);
          gWinGrilleInst.setMatrixAt(grIdx++, dummy.matrix);
          if ((segIdx + i) % 2 === 0 && ggAIdx < gWinGlowInstA.count) {
            gWinGlowInstA.setMatrixAt(ggAIdx++, dummy.matrix);
          } else if (ggBIdx < gWinGlowInstB.count) {
            gWinGlowInstB.setMatrixAt(ggBIdx++, dummy.matrix);
          }
        } else if (pfIdx < pWinFrameInst.count) {
          pWinFrameInst.setMatrixAt(pfIdx++, dummy.matrix);
          pWinGrilleInst.setMatrixAt(prIdx++, dummy.matrix);
          if ((segIdx + i) % 2 === 0 && pgAIdx < pWinGlowInstA.count) {
            pWinGlowInstA.setMatrixAt(pgAIdx++, dummy.matrix);
          } else if (pgBIdx < pWinGlowInstB.count) {
            pWinGlowInstB.setMatrixAt(pgBIdx++, dummy.matrix);
          }
        }
      }
    }

    const mCount = Math.max(1, Math.min(6, Math.floor(seg.length / 5.6)));
    for (let i = 0; i < mCount && mIdx < merlonInst.count; i++) {
      const offset = -seg.length * 0.42 + ((i + 0.5) / mCount) * (seg.length * 0.84);
      dummy.position.set(
        seg.x + rightX * offset,
        h + 0.75,
        seg.z + rightZ * offset
      );
      dummy.rotation.set(0, seg.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      merlonInst.setMatrixAt(mIdx++, dummy.matrix);
    }
  });

  buttressInst.count = bIdx;
  merlonInst.count = mIdx;
  pierInst.count = pIdx;
  pWinFrameInst.count = pfIdx;
  pWinGlowInstA.count = pgAIdx;
  pWinGlowInstB.count = pgBIdx;
  pWinGrilleInst.count = prIdx;
  gWinFrameInst.count = gfIdx;
  gWinGlowInstA.count = ggAIdx;
  gWinGlowInstB.count = ggBIdx;
  gWinGrilleInst.count = grIdx;

  [
    buttressInst,
    merlonInst,
    pierInst,
    pWinFrameInst,
    pWinGlowInstA,
    pWinGlowInstB,
    pWinGrilleInst,
    gWinFrameInst,
    gWinGlowInstA,
    gWinGlowInstB,
    gWinGrilleInst
  ].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    citadelGroup.add(inst);
  });

  // Helper: Gothic Pinnacle / Turret Tower Builder (Type 3 Bifora & Type 1 Arched Windows + Seven Seals Flags)
  const flags: THREE.Mesh[] = [];

  const createGothicTurret = (
    x: number,
    z: number,
    radius: number,
    height: number,
    spireH: number,
    sides = 8,
    roofMat: THREE.Material = slateRoofMat,
    withBanner = false
  ) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);

    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 1.15, radius * 1.32, height * 0.35, sides),
      trimStoneMat
    );
    plinth.position.y = height * 0.175 - 4;
    g.add(plinth);

    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.96, radius * 1.1, height, sides),
      wallStoneMat
    );
    shaft.position.y = height * 0.5;
    shaft.castShadow = !isSoftwareGl;
    shaft.receiveShadow = !isSoftwareGl;
    g.add(shaft);

    if (radius >= 8) {
      const levels = height >= 52 ? [0.43, 0.71] : [0.62];
      let winCounter = 0;
      const isLargeKeep = radius >= 15;
      const wFrameGeo = isLargeKeep ? windowLib.biforaFrameGeo : windowLib.prisonFrameGeo;
      const wGlowGeo = isLargeKeep ? windowLib.biforaGlowGeo : windowLib.prisonGlowGeo;
      const wGrilleGeo = isLargeKeep ? windowLib.biforaGrilleGeo : windowLib.prisonGrilleGeo;

      for (const fy of levels) {
        const vertexR = radius * (1.1 - 0.14 * fy);
        const faceR = vertexR * Math.cos(Math.PI / sides);
        const winCount = radius >= 18 ? 6 : 4;
        for (let wi = 0; wi < winCount; wi++) {
          const faceStep = Math.round((wi / winCount) * sides);
          const ang = ((faceStep + 0.5) / sides) * Math.PI * 2;
          const wGroup = new THREE.Group();
          wGroup.position.set(Math.sin(ang) * faceR, height * fy, Math.cos(ang) * faceR);
          wGroup.rotation.y = ang;

          const wf = new THREE.Mesh(wFrameGeo, trimStoneMat);
          const wg = new THREE.Mesh(
            wGlowGeo,
            winCounter % 2 === 0 ? torchWindowMatA : torchWindowMatB
          );
          const wgr = new THREE.Mesh(wGrilleGeo, ironMat);
          wGroup.add(wf, wg, wgr);
          g.add(wGroup);
          winCounter++;
        }
      }
    }

    const gallery = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 1.24, radius * 0.96, 3.6, sides),
      trimStoneMat
    );
    gallery.position.y = height + 1.4;
    g.add(gallery);

    const spire = buildDetailedConicalRoofGroup({
      radius: radius * 1.3,
      height: spireH,
      sides,
      roofMat,
      trimMat: trimStoneMat,
      castShadow: !isSoftwareGl
    });
    spire.position.y = height + 3.2 + spireH * 0.5;
    g.add(spire);

    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.65, 3.6, 6), goldAccentMat);
    finial.position.y = height + 3.2 + spireH + 1.4;
    g.add(finial);

    if (withBanner) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 11.5, 6), ironMat);
      pole.position.set(0, height + 3.2 + spireH + 5.4, 0);
      g.add(pole);

      const flag = new THREE.Mesh(new THREE.PlaneGeometry(9.0, 4.8, 8, 2), heraldry.bannerMaterial);
      flag.position.set(4.5, height + 3.2 + spireH + 8.6, 0);
      g.add(flag);
      flags.push(flag);
    }

    return g;
  };

  // 4. SIGNATURE ARCHITECTURAL WINGS OF THE CITADEL OF THE SEAL

  // 4A. Northwest Hexagonal Oculus Rotunda (-74, -88)
  const hexCx = -74;
  const hexCz = -88;
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 6 + (i * Math.PI) / 3;
    citadelGroup.add(
      createGothicTurret(hexCx + Math.cos(a) * 53, hexCz + Math.sin(a) * 53, 6.4, 44, 18, 6, slateRoofMat, i % 2 === 0)
    );
  }
  const oculusRoofRing = new THREE.Mesh(new THREE.TorusGeometry(33.5, 13.8, 8, 6), slateRoofMat);
  oculusRoofRing.rotation.x = Math.PI / 2;
  oculusRoofRing.rotation.z = Math.PI / 6;
  oculusRoofRing.position.set(hexCx, 36.2, hexCz);
  citadelGroup.add(oculusRoofRing);

  const oculusTealRim = new THREE.Mesh(new THREE.TorusGeometry(19.8, 1.4, 8, 24), tealGlowMat);
  oculusTealRim.rotation.x = Math.PI / 2;
  oculusTealRim.position.set(hexCx, 41.0, hexCz);
  citadelGroup.add(oculusTealRim);

  const oculusLightShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(14, 19, 44, 18, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#2dd4bf',
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  oculusLightShaft.position.set(hexCx, 22, hexCz);
  citadelGroup.add(oculusLightShaft);

  // 4B. 255-degree Curved West Spiral Gallery (-84, 18) & Diamond Vault (-82, 16)
  for (let i = 0; i < 11; i++) {
    const t = i / 10;
    const ang = Math.PI * 0.48 + Math.PI * 1.42 * t;
    const rMid = 52 - t * 14 + 12;
    const bx = -84 + Math.cos(ang) * rMid;
    const bz = 18 + Math.sin(ang) * rMid;
    const pitchH = 30.2 + i * 1.15;
    const gable = buildDetailedConicalRoofGroup({
      radius: 9.2,
      height: 11.5,
      sides: 4,
      roofMat: slateRoofMat,
      trimMat: trimStoneMat,
      castShadow: !isSoftwareGl
    });
    gable.position.set(bx, pitchH + 5.2, bz);
    gable.rotation.y = -ang + Math.PI / 4;
    citadelGroup.add(gable);
    if (i % 2 === 0) {
      citadelGroup.add(createGothicTurret(bx + Math.cos(ang) * 9, bz + Math.sin(ang) * 9, 4.2, pitchH + 3.5, 13, 8));
    }
  }
  const diamondMonolith = new THREE.Mesh(new THREE.OctahedronGeometry(6.5, 0), trimStoneMat);
  diamondMonolith.position.set(-82, 13.5, 16);
  diamondMonolith.scale.set(0.75, 2.2, 0.75);
  citadelGroup.add(diamondMonolith);
  const diamondRuneRing = new THREE.Mesh(new THREE.TorusGeometry(9, 0.55, 8, 4), tealGlowMat);
  diamondRuneRing.rotation.x = Math.PI / 2;
  diamondRuneRing.position.set(-82, 1.5, 16);
  citadelGroup.add(diamondRuneRing);

  // 4C. Grand Royal Throne Heptagonal Apse (164, 14) + Flying Buttresses & Stained Glass
  citadelGroup.add(createGothicTurret(164, 14, 24, 59, 35, 7, throneRoofMat, true));
  for (let i = 0; i < 7; i++) {
    const ha = (i * Math.PI * 2) / 7;
    citadelGroup.add(
      createGothicTurret(164 + Math.cos(ha) * 26, 14 + Math.sin(ha) * 26, 4.8, 55, 19, 6, throneRoofMat, false)
    );
  }
  citadelGroup.add(createGothicTurret(86, -38, 9.5, 62, 24, 8, throneRoofMat, true));
  citadelGroup.add(createGothicTurret(86, 66, 9.5, 62, 24, 8, throneRoofMat, true));

  for (const sideZ of [-52, 80]) {
    for (let x = 94; x <= 148; x += 13.5) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(4.2, 48, 6.5), trimStoneMat);
      pier.position.set(x, 24, sideZ + (sideZ < 0 ? -7.5 : 7.5));
      pier.castShadow = !isSoftwareGl;
      citadelGroup.add(pier);

      const archBeam = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.6, 14), trimStoneMat);
      archBeam.position.set(x, 44, sideZ + (sideZ < 0 ? -3.4 : 3.4));
      archBeam.rotation.x = sideZ < 0 ? 0.42 : -0.42;
      citadelGroup.add(archBeam);

      // Tall Pointed Gothic Arched Barred Window along Throne Nave Flanks
      const naveWin = new THREE.Group();
      naveWin.position.set(x, 30.5, sideZ + (sideZ < 0 ? 2.1 : -2.1));
      naveWin.rotation.y = sideZ < 0 ? Math.PI : 0;
      const nwFrame = new THREE.Mesh(windowLib.gothicFrameGeo, trimStoneMat);
      const nwGlow = new THREE.Mesh(
        windowLib.gothicGlowGeo,
        Math.round(x) % 2 === 0 ? torchWindowMatA : torchWindowMatB
      );
      const nwGrille = new THREE.Mesh(windowLib.gothicGrilleGeo, ironMat);
      naveWin.add(nwFrame, nwGlow, nwGrille);
      citadelGroup.add(naveWin);
    }
  }

  // 4D. Central Open-Air Split-Level Courtyard (22, -16): Asymmetrical Belfries, Sky-Bridge, Pit & Altar
  citadelGroup.add(createGothicTurret(-18, -74, 10.5, 58, 25, 8, slateRoofMat, true));
  citadelGroup.add(createGothicTurret(68, 34, 11.5, 66, 28, 8, throneRoofMat, true));

  const skyBridge = new THREE.Mesh(new THREE.BoxGeometry(7.2, 5.5, 138), wallStoneMat);
  skyBridge.position.set(25, 42, -20);
  skyBridge.rotation.y = Math.atan2(86, 108);
  skyBridge.castShadow = !isSoftwareGl;
  citadelGroup.add(skyBridge);

  const altarRing = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 11.5, 4.5, 8), trimStoneMat);
  altarRing.position.set(28, 2.5, -10);
  citadelGroup.add(altarRing);
  const altarCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(4.2, 0), violetStainedMat);
  altarCrystal.position.set(28, 10.5, -10);
  altarCrystal.scale.set(0.75, 1.9, 0.75);
  citadelGroup.add(altarCrystal);

  // Sunken Pit Coping cleanly raised above courtyard slab (+0.15m) with generous separation
  const pitRim = new THREE.Mesh(new THREE.BoxGeometry(36, 1.4, 52), trimStoneMat);
  pitRim.position.set(-4, 0.75, -42);
  citadelGroup.add(pitRim);
  const pitDepth = new THREE.Mesh(new THREE.BoxGeometry(30, 1.4, 46), ironMat);
  pitDepth.position.set(-4, 1.65, -42);
  citadelGroup.add(pitDepth);

  // 4E. Southeast Octagonal Bastion Keep (122, 102) & South Crypt Pit Bridge
  citadelGroup.add(createGothicTurret(122, 102, 34, 41, 14, 8, slateRoofMat, false));
  citadelGroup.add(createGothicTurret(122, 102, 20, 56, 24, 8, throneRoofMat, true));
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 8 + (i * Math.PI) / 2;
    citadelGroup.add(createGothicTurret(122 + Math.cos(a) * 33, 102 + Math.sin(a) * 33, 4.8, 44, 13, 8));
  }
  const southBridge = new THREE.Mesh(new THREE.BoxGeometry(56, 2.0, 7.5), trimStoneMat);
  southBridge.position.set(24, 1.9, 128);
  citadelGroup.add(southBridge);

  // 4F. Northeast Circular Tomb Keep (124, -136) & Twin North Portcullis Gatehouse + Canyon Viaduct
  citadelGroup.add(createGothicTurret(124, -136, 33, 44, 16, 16, slateRoofMat, false));
  citadelGroup.add(createGothicTurret(124, -136, 18, 62, 26, 12, slateRoofMat, true));
  for (let i = 0; i < 4; i++) {
    const ba = (i * Math.PI) / 2 + 0.4;
    citadelGroup.add(createGothicTurret(124 + Math.cos(ba) * 32, -136 + Math.sin(ba) * 32, 5.4, 46, 15, 8));
  }

  citadelGroup.add(createGothicTurret(NORTH_GATE_X - 15, NORTH_GATE_Z - 2, 8.2, 40, 17, 8, slateRoofMat, true));
  citadelGroup.add(createGothicTurret(NORTH_GATE_X + 15, NORTH_GATE_Z - 2, 8.2, 40, 17, 8, slateRoofMat, true));
  const gateBridgeArch = new THREE.Mesh(new THREE.BoxGeometry(22, 13, 12), wallStoneMat);
  gateBridgeArch.position.set(NORTH_GATE_X, 27, NORTH_GATE_Z - 2);
  citadelGroup.add(gateBridgeArch);

  for (let gx = -7.5; gx <= 7.5; gx += 2.5) {
    const pBar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 20, 6), ironMat);
    pBar.position.set(NORTH_GATE_X + gx, 11, NORTH_GATE_Z - 2);
    citadelGroup.add(pBar);
  }

  const viaductLen = 158;
  const viaductDeck = new THREE.Mesh(new THREE.BoxGeometry(14, 3.2, viaductLen), wallStoneMat);
  viaductDeck.position.set(NORTH_GATE_X, -1.5, NORTH_GATE_Z - viaductLen * 0.5);
  viaductDeck.castShadow = !isSoftwareGl;
  viaductDeck.receiveShadow = !isSoftwareGl;
  citadelGroup.add(viaductDeck);

  for (let i = 0; i < 6; i++) {
    const pz = NORTH_GATE_Z - 16 - i * 26;
    const pier = new THREE.Mesh(new THREE.BoxGeometry(16, 40, 6.2), trimStoneMat);
    pier.position.set(NORTH_GATE_X, -21.6, pz);
    pier.castShadow = !isSoftwareGl;
    citadelGroup.add(pier);

    if (i < 5) {
      // Gothic viaduct stone arch ribs connecting consecutive bridge piers
      const archRing = new THREE.Mesh(new THREE.TorusGeometry(10.8, 1.85, 6, 12, Math.PI), trimStoneMat);
      archRing.rotation.y = Math.PI / 2;
      archRing.position.set(NORTH_GATE_X, -13.5, pz - 13);
      citadelGroup.add(archRing);
    }
  }

  // 4G. LIT WROUGHT-IRON FORTRESS BRAZIERS (InstancedMesh Bowls + Glowing Fire Cones + Warm Glow Pools)
  const brazierCoords: Array<[number, number, number]> = [
    // Central Courtyard Pit Rim & Elemental Altar
    [-21, 2.6, -66], [13, 2.6, -66], [-21, 2.6, -18], [13, 2.6, -18],
    [18, 2.6, -20], [38, 2.6, -20], [18, 2.6, 0], [38, 2.6, 0],
    // North Portcullis Gatehouse & Viaduct Bridge
    [NORTH_GATE_X - 6, 1.2, NORTH_GATE_Z - 12], [NORTH_GATE_X + 6, 1.2, NORTH_GATE_Z - 12],
    [NORTH_GATE_X - 6, 1.2, NORTH_GATE_Z - 64], [NORTH_GATE_X + 6, 1.2, NORTH_GATE_Z - 64],
    [NORTH_GATE_X - 6, 1.2, NORTH_GATE_Z - 116], [NORTH_GATE_X + 6, 1.2, NORTH_GATE_Z - 116],
    // Southern Crypt Pit Bridge & Courtyard Battlements
    [0, 3.2, 124], [48, 3.2, 124], [0, 3.2, 132], [48, 3.2, 132],
    // Hexagonal Rotunda Terrace & Sky Bridge Towers
    [-74, 41.5, -52], [-74, 41.5, -124],
    [86, 49.0, -24], [86, 49.0, 52]
  ];

  const bBowlGeo = new THREE.CylinderGeometry(1.4, 0.6, 2.2, 8);
  const bFlameGeo = new THREE.ConeGeometry(1.15, 3.2, 7);
  const brazierBowls = new THREE.InstancedMesh(bBowlGeo, ironMat, brazierCoords.length);
  const brazierFlames = new THREE.InstancedMesh(bFlameGeo, emberFireMat, brazierCoords.length);
  brazierCoords.forEach(([bx, by, bz], idx) => {
    dummy.position.set(bx, by + 1.1, bz);
    dummy.rotation.set(0, idx * 0.4, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    brazierBowls.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(bx, by + 3.1, bz);
    dummy.updateMatrix();
    brazierFlames.setMatrixAt(idx, dummy.matrix);
  });
  brazierBowls.instanceMatrix.needsUpdate = true;
  brazierFlames.instanceMatrix.needsUpdate = true;
  brazierBowls.computeBoundingSphere();
  brazierFlames.computeBoundingSphere();
  citadelGroup.add(brazierBowls);
  citadelGroup.add(brazierFlames);

  const courtyardWarmLight = new THREE.PointLight('#fb923c', 36, 130, 1.35);
  courtyardWarmLight.position.set(14, 18, -22);
  citadelGroup.add(courtyardWarmLight);

  const gateWarmLight = new THREE.PointLight('#f59e0b', 30, 110, 1.35);
  gateWarmLight.position.set(NORTH_GATE_X, 16, NORTH_GATE_Z - 35);
  citadelGroup.add(gateWarmLight);

  const bastionWarmLight = new THREE.PointLight('#ff8c2e', 32, 125, 1.35);
  bastionWarmLight.position.set(-72, 26, 74);
  citadelGroup.add(bastionWarmLight);

  // 4H. Southwest Jagged Cavern Massif (sw_cavern) & Projecting Stone-Arched Prison Cell Window
  const cliffClusters = [
    [-168, 12, 82, 17],
    [-156, 18, 66, 15],
    [-118, 15, 148, 17],
    [-142, 17, 86, 14],
    [-188, 6, 86, 15],
    [-132, 7, 158, 15]
  ];
  for (const [cx, cy, cz, cs] of cliffClusters) {
    const crag = new THREE.Mesh(new THREE.DodecahedronGeometry(cs, 1), cragRockMat);
    crag.position.set(cx, cy, cz);
    crag.scale.set(1.1, 1.35, 0.95);
    crag.rotation.set(cx * 0.1, cz * 0.17, 0.3);
    crag.castShadow = !isSoftwareGl;
    crag.receiveShadow = !isSoftwareGl;
    citadelGroup.add(crag);
  }

  // Positioned cleanly OUTSIDE the sw_cavern exterior perimeter wall so wall/boulders NEVER block the arch
  const grateGroup = new THREE.Group();
  grateGroup.position.set(DUNGEON_GRATE_POS.x, DUNGEON_GRATE_POS.y, DUNGEON_GRATE_POS.z);
  grateGroup.rotation.y = -Math.PI * 0.25;
  citadelGroup.add(grateGroup);

  // Hollow Vaulted Stone Dungeon Chamber behind bars (5-plank arched oak door, torch, barrel, bench, chains & floor hatch)
  const dungeonCell = mountDungeonCellInterior({
    grateGroup,
    wallStoneMat,
    trimStoneMat,
    ironMat,
    emberFireMat,
    stoneTex,
    shieldFaceMat: heraldry.bannerMaterial,
    maxAniso,
    castShadow: !isSoftwareGl
  });

  const cLeft = new THREE.Mesh(new THREE.BoxGeometry(2.5, 6.5, 3.6), wallStoneMat);
  cLeft.position.set(-4.85, -1.5, 0.5);
  grateGroup.add(cLeft);
  const cRight = new THREE.Mesh(new THREE.BoxGeometry(2.5, 6.5, 3.6), wallStoneMat);
  cRight.position.set(4.85, -1.5, 0.5);
  grateGroup.add(cRight);
  const cSill = new THREE.Mesh(new THREE.BoxGeometry(13.2, 1.55, 4.6), trimStoneMat);
  cSill.position.set(0, -4.55, 0.8);
  grateGroup.add(cSill);

  const cCornice = new THREE.Mesh(new THREE.BoxGeometry(14.0, 1.35, 5.2), trimStoneMat);
  cCornice.position.set(0, 7.65, -0.8);
  grateGroup.add(cCornice);

  // Carved Stone Arch Surround & 13 Semicircular Voussoir Wedge Stones
  const prisonArchOuter = new THREE.Shape();
  prisonArchOuter.moveTo(-5.4, 1.2);
  prisonArchOuter.absarc(0, 1.2, 5.4, Math.PI, 0, true);
  prisonArchOuter.lineTo(3.85, 1.2);
  prisonArchOuter.absarc(0, 1.2, 3.85, 0, Math.PI, false);
  prisonArchOuter.closePath();
  const prisonArchMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(prisonArchOuter, {
      depth: 2.9,
      bevelEnabled: true,
      bevelThickness: 0.18,
      bevelSize: 0.14,
      bevelSegments: 2,
      curveSegments: 20
    }),
    trimStoneMat
  );
  prisonArchMesh.position.z = -0.35;
  grateGroup.add(prisonArchMesh);

  for (let a = 0; a < 13; a++) {
    const ang = -Math.PI * 0.46 + (a / 12) * Math.PI * 0.92;
    const isKeystone = a === 6;
    const voussoir = new THREE.Mesh(
      new THREE.BoxGeometry(isKeystone ? 1.5 : 1.22, isKeystone ? 2.0 : 1.6, 3.1),
      isKeystone ? trimStoneMat : wallStoneMat
    );
    voussoir.position.set(Math.sin(ang) * 4.58, 1.2 + Math.cos(ang) * 4.58, 1.15);
    voussoir.rotation.z = -ang;
    grateGroup.add(voussoir);
  }

  // Heavy Wrought-Iron Prison Bars Running Downward from Arch Soffit into Sill + Riveted Crossbars
  const collarGeo = new THREE.BoxGeometry(0.58, 0.58, 0.58);
  for (let bx = -2.8; bx <= 2.81; bx += 0.933) {
    const archSoffitY = 1.2 + Math.sqrt(Math.max(0.25, 4.15 * 4.15 - bx * bx));
    const sillY = -3.9;
    const barH = archSoffitY - sillY;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, barH, 8), ironMat);
    bar.position.set(bx, sillY + barH * 0.5, 1.25);
    grateGroup.add(bar);

    for (const by of [-1.65, 0.85]) {
      const collar = new THREE.Mesh(collarGeo, ironMat);
      collar.position.set(bx, by, 1.25);
      grateGroup.add(collar);
    }
  }
  const gBarH = new THREE.CylinderGeometry(0.16, 0.16, 7.9, 8);
  gBarH.rotateZ(Math.PI / 2);
  for (const by of [-1.65, 0.85]) {
    const bar = new THREE.Mesh(gBarH, ironMat);
    bar.position.set(0, by, 1.25);
    grateGroup.add(bar);
  }

  // Hanging Shackles & Iron Chains swaying subtly inside the arched prison opening
  const grateChains: THREE.Group[] = [];
  for (const cx of [-2.2, 2.3]) {
    const chainPivot = new THREE.Group();
    chainPivot.position.set(cx, 3.55, 1.55);
    for (let k = 0; k < 5; k++) {
      const link = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 6, 10), ironMat);
      link.position.y = -k * 0.34;
      link.rotation.y = (k % 2) * (Math.PI / 2);
      chainPivot.add(link);
    }
    const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.06, 6, 12), ironMat);
    shackle.position.y = -1.78;
    chainPivot.add(shackle);
    grateGroup.add(chainPivot);
    grateChains.push(chainPivot);
  }

  // Flanking Exterior Iron Wall Torches on Portal Piers (subtle warm rim on exterior stone arch; ZERO light cone!)
  for (const sx of [-5.2, 5.2]) {
    const sconce = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.07, 1.7, 6), ironMat);
    sconce.position.set(sx, 0.5, 2.55);
    sconce.rotation.x = 0.35;
    grateGroup.add(sconce);
    const sFlame = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.95, 7), emberFireMat);
    sFlame.position.set(sx, 1.45, 2.85);
    grateGroup.add(sFlame);
  }

  const cellTorchLight = new THREE.PointLight('#fb923c', 9, 22, 1.45);
  cellTorchLight.position.set(0, 1.4, 3.1);
  grateGroup.add(cellTorchLight);

  // Shared Terrain Ground-Height Sampler for Flush Valley Flora & Boulders
  const sampleValleyHeight = (x: number, z: number): number => {
    if (isPointInKeep(x, z, -38)) return -11.0;
    const radial = Math.hypot(x - 10, z);
    const gorgeWave = Math.sin(x * 0.008) * 32;
    const riverDist = Math.abs(z - (-268 + gorgeWave));
    if (riverDist < 44) return -37.5;
    if (radial > 265) {
      const ridgeT = Math.min(1, (radial - 265) / 170);
      const undulating =
        Math.sin(x * 0.015) * Math.cos(z * 0.014) * 22 +
        Math.abs(Math.sin(x * 0.009 + 0.5) * Math.cos(z * 0.01 - 0.2)) * 92 * (z < 90 ? 1.0 : 0.45);
      return -28 + ridgeT * (22 + undulating);
    }
    const cliffDrop = Math.max(0, Math.min(1, (radial - 185) / 85));
    return -11.5 - cliffDrop * 24 + Math.sin(x * 0.06) * Math.cos(z * 0.06) * 3.8;
  };

  // 5. Realistic Multi-Species Alpine Forest (Spruces, Pines, Oaks, Birches & Shrubs)
  const forest = mountTrailerForest({
    scene,
    sampleGroundY: sampleValleyHeight,
    isPointInKeep,
    dungeonGratePos: DUNGEON_GRATE_POS,
    northGateX: NORTH_GATE_X,
    maxAniso,
    castShadow: !isSoftwareGl
  });

  // Instanced Highland Grass & Heather Tufts (900 clusters along valley banks & ledges)
  const buildGrassTuftGeo = (): THREE.BufferGeometry => {
    const verts: number[] = [];
    for (let b = 0; b < 3; b++) {
      const a = (b / 3) * Math.PI;
      const dx = Math.cos(a) * 1.1;
      const dz = Math.sin(a) * 1.1;
      verts.push(-dx, 0, -dz, dx, 0, dz, 0, 2.3, 0);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts), 3));
    g.computeVertexNormals();
    return g;
  };
  const grassGeo = buildGrassTuftGeo();
  const grassMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.88,
    side: THREE.DoubleSide
  });
  const grassCoords: Array<[number, number, number, number, number]> = [];
  for (let i = 0; i < 900; i++) {
    const h1 = Math.sin(i * 91.7 + 3.4) * 43758.5453;
    const h2 = Math.sin(i * 37.9 + 7.1) * 29432.1234;
    const r1 = h1 - Math.floor(h1);
    const r2 = h2 - Math.floor(h2);
    const ang = r1 * Math.PI * 2;
    const rad = 195 + r2 * 255;
    const gx = Math.sin(ang) * rad;
    const gz = Math.cos(ang) * rad;
    const gy = sampleValleyHeight(gx, gz);
    if (gy < -31.0 || gy > 22 || isPointInKeep(gx, gz, -6)) continue;
    grassCoords.push([gx, gy - 0.15, gz, 0.85 + (i % 4) * 0.35, r1]);
  }
  const grassInst = new THREE.InstancedMesh(grassGeo, grassMat, grassCoords.length);
  const gCol = new THREE.Color();
  grassCoords.forEach(([gx, gy, gz, sc, tint], idx) => {
    dummy.position.set(gx, gy, gz);
    dummy.rotation.set(0, idx * 0.9, 0);
    dummy.scale.set(sc, sc * 0.95, sc);
    dummy.updateMatrix();
    grassInst.setMatrixAt(idx, dummy.matrix);
    gCol.set(tint > 0.55 ? '#485d37' : '#3a4f2d');
    grassInst.setColorAt(idx, gCol);
  });
  grassInst.instanceMatrix.needsUpdate = true;
  if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
  grassInst.computeBoundingSphere();
  scene.add(grassInst);

  // Riverbank Mossy Boulders along gorge water line
  const boulderGeo = new THREE.DodecahedronGeometry(3.2, 0);
  const boulderCount = 68;
  const boulderInst = new THREE.InstancedMesh(boulderGeo, cragRockMat, boulderCount);
  for (let i = 0; i < boulderCount; i++) {
    const bx = -440 + (i / boulderCount) * 880;
    const side = i % 2 === 0 ? -1 : 1;
    const bz = -268 + Math.sin(bx * 0.008) * 32 + side * (36 + (i % 5) * 4.5);
    const sc = 0.75 + (i % 4) * 0.45;
    dummy.position.set(bx, -32.2, bz);
    dummy.rotation.set(i * 0.4, i * 0.9, i * 0.2);
    dummy.scale.set(sc * 1.25, sc * 0.78, sc);
    dummy.updateMatrix();
    boulderInst.setMatrixAt(i, dummy.matrix);
  }
  boulderInst.instanceMatrix.needsUpdate = true;
  boulderInst.computeBoundingSphere();
  scene.add(boulderInst);

  // Canyon River Mist Ribbons floating gently above river rapids
  const mistRing: Array<{ mesh: THREE.Mesh; baseX: number; z: number; speed: number }> = [];
  const mistGeo = new THREE.PlaneGeometry(110, 44);
  mistGeo.rotateX(-Math.PI / 2);
  const mistMat = new THREE.MeshBasicMaterial({
    color: '#dbe7ee',
    alphaMap: cloudTex,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  for (let i = 0; i < 10; i++) {
    const mx = -360 + i * 80;
    const mz = -268 + Math.sin(mx * 0.008) * 32;
    const mMesh = new THREE.Mesh(mistGeo, mistMat);
    mMesh.position.set(mx, -29.2 + (i % 3) * 0.9, mz);
    scene.add(mMesh);
    mistRing.push({ mesh: mMesh, baseX: mx, z: mz, speed: 3.2 + (i % 3) * 0.8 });
  }

  // 6. Living Woodland Fauna (Bears, Wolves, Foxes, Squirrels) + Multi-Species Birds (Eagles, Swallows, Owls, Bats)
  const wildlife = mountTrailerWildlife({
    scene,
    sampleGroundY: sampleValleyHeight,
    isPointInKeep,
    dungeonGratePos: DUNGEON_GRATE_POS,
    northGateX: NORTH_GATE_X,
    castShadow: !isSoftwareGl
  });

  // Rising Glowing Brazier Embers + Arcane Motes (THREE.Points)
  const emberCount = 192;
  const emberPos = new Float32Array(emberCount * 3);
  const emberOrigin = new Float32Array(emberCount * 3);
  for (let i = 0; i < emberCount; i++) {
    const [bx, by, bz] = brazierCoords[i % brazierCoords.length];
    const phase = (i % 8) / 8;
    emberOrigin[i * 3] = bx + Math.sin(i * 1.7) * 0.9;
    emberOrigin[i * 3 + 1] = by + 3.0 + phase * 16;
    emberOrigin[i * 3 + 2] = bz + Math.cos(i * 2.3) * 0.9;
    emberPos[i * 3] = emberOrigin[i * 3];
    emberPos[i * 3 + 1] = emberOrigin[i * 3 + 1];
    emberPos[i * 3 + 2] = emberOrigin[i * 3 + 2];
  }
  const emberGeo = new THREE.BufferGeometry();
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  const emberMat = new THREE.PointsMaterial({
    map: glowTex,
    color: '#ff9d3b',
    size: 1.65,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const emberPoints = new THREE.Points(emberGeo, emberMat);
  emberPoints.frustumCulled = false;
  scene.add(emberPoints);

  // 7. Strictly Horizontal High-Altitude Cloud Deck (Y = 214..241 -> always clear above camera!)
  const cloudRing: Array<{ mesh: THREE.Mesh; radius: number; angle: number; speed: number }> = [];
  const cloudGeo = new THREE.PlaneGeometry(200, 110);
  cloudGeo.rotateX(-Math.PI / 2);
  const cloudMat = new THREE.MeshBasicMaterial({
    color: '#d8e3ee',
    alphaMap: cloudTex,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  for (let i = 0; i < 12; i++) {
    const ca = (i / 12) * Math.PI * 2;
    const cMesh = new THREE.Mesh(cloudGeo, cloudMat);
    const cr = 270 + (i % 3) * 90;
    cMesh.position.set(Math.sin(ca) * cr, 214 + (i % 4) * 9, Math.cos(ca) * cr);
    cMesh.rotation.y = ca;
    scene.add(cMesh);
    cloudRing.push({ mesh: cMesh, radius: cr, angle: ca, speed: 0.008 + (i % 3) * 0.003 });
  }

  // Zero-alloc camera loop state
  const camSample: TrailerCameraSample = {
    camX: 0,
    camY: 176,
    camZ: -380,
    lookX: 6,
    lookY: 16,
    lookZ: -6,
    fov: 52,
    nearClip: 3.4,
    roll: 0,
    dawnProgress: 0,
    blackoutOpacity: 0
  };
  const lookVec = new THREE.Vector3();
  const sunDirVec = new THREE.Vector3();

  const handleResize = () => {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    if (composer) composer.setSize(w, h);
    if (bloomPass) bloomPass.resolution.set(w, h);
  };
  handleResize();
  window.addEventListener('resize', handleResize);

  const handleLoss = (e: Event) => {
    e.preventDefault();
    onContextLost?.();
  };
  canvas.addEventListener('webglcontextlost', handleLoss);

  let lastFrameMs = 0;
  let lastFov = 52;
  let lastNear = 3.4;

  const preDawnSunCol = new THREE.Color('#f7935b');
  const roseDawnSunCol = new THREE.Color('#f5be76');
  const morningSunCol = new THREE.Color('#fce8be');
  const preHemiSky = new THREE.Color('#5a7299');
  const mornHemiSky = new THREE.Color('#9ec0dc');
  const preHemiGround = new THREE.Color('#1a1c24');
  const mornHemiGround = new THREE.Color('#2c3028');
  const preCloudCol = new THREE.Color('#53607c');
  const roseCloudCol = new THREE.Color('#c9937e');
  const mornCloudCol = new THREE.Color('#cbd7e2');

  const update = (elapsedSec: number): TrailerCameraSample => {
    sampleTrailerCamera(elapsedSec, camSample);

    const nowMs = performance.now();
    const shouldRender = !isSoftwareGl || nowMs - lastFrameMs >= 48;

    waterTex.offset.x = (elapsedSec * 0.015) % 1;
    waterTex.offset.y = (elapsedSec * 0.011) % 1;

    cellTorchLight.intensity = 9 + Math.sin(elapsedSec * 13.5) * 1.8 + Math.cos(elapsedSec * 8.1) * 1.3;
    courtyardWarmLight.intensity = 34 + Math.sin(elapsedSec * 9.5) * 5;
    gateWarmLight.intensity = 28 + Math.cos(elapsedSec * 8.2) * 5;
    bastionWarmLight.intensity = 30 + Math.sin(elapsedSec * 11.2 + 0.5) * 5;

    torchWindowMatA.emissiveIntensity =
      1.32 + Math.sin(elapsedSec * 7.4) * 0.28 + Math.sin(elapsedSec * 16.3 + 0.8) * 0.18;
    torchWindowMatB.emissiveIntensity =
      1.26 + Math.cos(elapsedSec * 6.2 + 1.9) * 0.28 + Math.sin(elapsedSec * 14.1 + 2.4) * 0.18;

    altarCrystal.rotation.y = elapsedSec * 0.65;
    diamondMonolith.rotation.y = -elapsedSec * 0.4;

    for (let f = 0; f < flags.length; f++) {
      flags[f].rotation.y = Math.sin(elapsedSec * 3.8 + f * 1.1) * 0.24;
    }
    for (let b = 0; b < heraldry.swayingBanners.length; b++) {
      heraldry.swayingBanners[b].rotation.x = 0.04 + Math.sin(elapsedSec * 2.7 + b * 0.9) * 0.07;
    }

    for (let c = 0; c < grateChains.length; c++) {
      grateChains[c].rotation.z = Math.sin(elapsedSec * 2.1 + c * 1.7) * 0.06;
    }
    dungeonCell.update(elapsedSec);

    wildlife.update(
      elapsedSec,
      camSample.camX,
      camSample.camY,
      camSample.camZ,
      camSample.lookX,
      camSample.lookY,
      camSample.lookZ
    );

    // Rising Glowing Brazier Embers
    const emberAttr = emberGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < emberCount; i++) {
      const ox = emberOrigin[i * 3];
      const oy = emberOrigin[i * 3 + 1];
      const oz = emberOrigin[i * 3 + 2];
      const rise = (oy - 3 + elapsedSec * (3.2 + (i % 4) * 0.55)) % 18;
      const baseBrazierY = brazierCoords[i % brazierCoords.length][1];
      emberAttr.setXYZ(
        i,
        ox + Math.sin(elapsedSec * 2.4 + i) * 1.1,
        baseBrazierY + 2.8 + rise,
        oz + Math.cos(elapsedSec * 2.1 + i * 1.3) * 1.1
      );
    }
    emberAttr.needsUpdate = true;

    for (let i = 0; i < mistRing.length; i++) {
      const m = mistRing[i];
      const mx = ((m.baseX + 400 + elapsedSec * m.speed) % 800) - 400;
      m.mesh.position.x = mx;
      m.mesh.position.z = -268 + Math.sin(mx * 0.008) * 32;
    }

    for (let i = 0; i < cloudRing.length; i++) {
      const c = cloudRing[i];
      const ang = c.angle + elapsedSec * c.speed;
      c.mesh.position.x = Math.sin(ang) * c.radius;
      c.mesh.position.z = Math.cos(ang) * c.radius;
    }

    // Balanced Morning Sunrise Progression (pre-dawn -> rose dawn -> rich morning light with zero blowout)
    const dp = camSample.dawnProgress;
    const t1 = Math.min(1, dp / 0.45);
    const t2 = Math.max(0, (dp - 0.35) / 0.65);

    skyUniforms.uDawn.value = dp;

    const sunAz = 1.02 + dp * 0.16;
    const sunEl = 0.105 + dp * 0.45;
    sunDirVec.set(
      Math.cos(sunEl) * Math.sin(sunAz),
      Math.sin(sunEl),
      -Math.cos(sunEl) * Math.cos(sunAz)
    ).normalize();
    skyUniforms.uSunDir.value.copy(sunDirVec);

    sunLight.position.copy(sunDirVec).multiplyScalar(295);
    sunDisc.position.copy(sunDirVec).multiplyScalar(680);
    sunDisc.lookAt(0, 40, 0);
    sunCorona.position.copy(sunDisc.position);

    workingSkyColor.copy(preDawnFogCol).lerp(roseDawnFogCol, t1).lerp(morningFogCol, t2);
    fog.color.copy(workingSkyColor);
    fog.density = 0.0018 - dp * 0.00025;

    sunLight.color.copy(preDawnSunCol).lerp(roseDawnSunCol, t1).lerp(morningSunCol, t2);
    sunLight.intensity = 0.45 + dp * 0.9;
    sunDiscMat.opacity = 0.55 + dp * 0.28;
    sunCoronaMat.opacity = 0.26 + dp * 0.14;

    const nightFade = Math.max(0, 1 - dp * 1.45);
    moonDiscMat.opacity = 0.12 + nightFade * 0.78;
    moonHaloMat.opacity = 0.06 + nightFade * 0.34;
    moonLight.intensity = nightFade * 0.48;
    starMat.opacity = nightFade * 0.8;

    hemiLight.color.copy(preHemiSky).lerp(mornHemiSky, dp);
    hemiLight.groundColor.copy(preHemiGround).lerp(mornHemiGround, dp);
    hemiLight.intensity = 0.42 + dp * 0.24;

    cloudMat.color.copy(preCloudCol).lerp(roseCloudCol, t1).lerp(mornCloudCol, t2);
    cloudMat.opacity = 0.24 + dp * 0.1;

    camera.position.set(camSample.camX, camSample.camY, camSample.camZ);
    lookVec.set(camSample.lookX, camSample.lookY, camSample.lookZ);
    camera.lookAt(lookVec);
    if (Math.abs(camSample.roll) > 0.0001) {
      camera.rotateZ(camSample.roll);
    }
    if (Math.abs(camSample.fov - lastFov) > 0.02 || Math.abs(camSample.nearClip - lastNear) > 0.05) {
      camera.fov = camSample.fov;
      camera.near = camSample.nearClip;
      camera.updateProjectionMatrix();
      lastFov = camSample.fov;
      lastNear = camSample.nearClip;
    }

    if (shouldRender) {
      lastFrameMs = nowMs;
      if (composer) composer.render();
      else renderer.render(scene, camera);
    }

    return camSample;
  };

  let disposed = false;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    window.removeEventListener('resize', handleResize);
    canvas.removeEventListener('webglcontextlost', handleLoss);

    dungeonCell.dispose();
    wildlife.dispose();
    forest.dispose();
    windowLib.dispose();
    if (bloomPass) bloomPass.dispose();
    if (composer) composer.dispose();

    const texList = new Set<THREE.Texture>([
      stoneTex,
      sandstoneTex,
      slateTex,
      waterTex,
      cloudTex,
      moonTex,
      glowTex,
      envTarget.texture,
      ...heraldry.textures
    ]);
    const matList = new Set<THREE.Material>([
      skyDomeMat,
      sunDiscMat,
      sunCoronaMat,
      moonDiscMat,
      moonHaloMat,
      starMat,
      emberMat,
      torchWindowMatA,
      torchWindowMatB,
      bannerCrimsonMat,
      ...heraldry.materials
    ]);
    const geoList = new Set<THREE.BufferGeometry>([starGeo, emberGeo, ...heraldry.geometries]);

    scene.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.geometry) geoList.add(m.geometry);
      if (m.material) {
        if (Array.isArray(m.material)) {
          m.material.forEach((item) => matList.add(item));
        } else {
          matList.add(m.material);
        }
      }
    });

    geoList.forEach((g) => g.dispose());
    matList.forEach((m) => m.dispose());
    texList.forEach((t) => t.dispose());
    envTarget.dispose();
    scene.clear();
    renderer.dispose();
  };

  return {
    update,
    dispose,
    isWebGLAvailable: true
  };
}
