import * as THREE from 'three';
import { GameSave, SkeletonVariant } from './types';
import { ROBES } from './constants';

export interface WizardRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  robeMesh: THREE.Mesh;
  capeMesh: THREE.Mesh;
  capeSegments?: THREE.Mesh[];
  hatGroup: THREE.Group;
  hatTip: THREE.Mesh;
  staffGroup: THREE.Group;
  staffGem: THREE.Mesh;
  staffLight?: THREE.PointLight;
  staffGlow?: THREE.Sprite;
  staffRings: THREE.Mesh[];
  swordGroup?: THREE.Group;
  shieldMesh: THREE.Mesh;
  shieldWire: THREE.Mesh;
  parryWave: THREE.Mesh;
  magicCircle?: THREE.Mesh;
  castingMandala?: THREE.Group;
  contactShadow?: THREE.Mesh;
  grimoire?: THREE.Group;
  mantleGroup?: THREE.Group;
  leftTorchGroup?: THREE.Group;
  leftTorchFlame?: THREE.Mesh;
  leftTorchOuterFlame?: THREE.Mesh;
  leftTorchGlow?: THREE.Sprite;
  leftTorchCoals?: THREE.Mesh;
  // Articulated Spine & Torso Hierarchy
  pelvis?: THREE.Group;
  spine?: THREE.Group;
  chest?: THREE.Group;
  neck?: THREE.Group;
  // Articulated Arms Hierarchy (Shoulder -> UpperArm -> Elbow -> Forearm -> Wrist -> Hand & Fingers)
  leftShoulder?: THREE.Group;
  rightShoulder?: THREE.Group;
  leftUpperArm?: THREE.Group;
  rightUpperArm?: THREE.Group;
  leftElbow?: THREE.Group;
  rightElbow?: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftForearm?: THREE.Group;
  rightForearm?: THREE.Group;
  leftWrist?: THREE.Group;
  rightWrist?: THREE.Group;
  leftHand?: THREE.Group;
  rightHand?: THREE.Group;
  leftFingers?: THREE.Mesh[];
  rightFingers?: THREE.Mesh[];
  // Articulated Legs Hierarchy (Hip -> Thigh -> Knee -> Calf/Shin -> Ankle -> Foot)
  leftHip?: THREE.Group;
  rightHip?: THREE.Group;
  leftThigh?: THREE.Group;
  rightThigh?: THREE.Group;
  leftKnee?: THREE.Group;
  rightKnee?: THREE.Group;
  leftLeg?: THREE.Group;
  rightLeg?: THREE.Group;
  leftCalf?: THREE.Group;
  rightCalf?: THREE.Group;
  leftAnkle?: THREE.Group;
  rightAnkle?: THREE.Group;
  leftFoot?: THREE.Group;
  rightFoot?: THREE.Group;
  // Face & Features
  eyelids: THREE.Mesh[];
  eyebrows: THREE.Mesh[];
  eyebrowGroups?: THREE.Group[];
  eyeGroups?: THREE.Group[];
  irisMeshes?: THREE.Mesh[];
  mouthGroup?: THREE.Group;
  jawHinge?: THREE.Group;
  mouthLowerLip?: THREE.Mesh;
  mouthTeeth?: THREE.Mesh;
  neckMesh?: THREE.Mesh;
  beardGroup?: THREE.Group;
  monocleGroup?: THREE.Group;
  soulFlames?: THREE.Mesh[];
  magmaFangs?: THREE.Mesh[];
  magmaVent?: THREE.Mesh;
  visorGlow?: THREE.Mesh;
  visorCore?: THREE.Mesh;
  mouthMesh?: THREE.Mesh;
  hornsGroup?: THREE.Group;
  crownGroup?: THREE.Group;
  orbitals?: THREE.Object3D[];
  haloGroup?: THREE.Group;
  isPlayer: boolean;
  isBoss?: boolean;
  enemyType?: string;
  signature?: string;
  blinkTimer: number;
  walkCycle: number;
  moveBlend?: number;
  bodyLean?: number;
  castDuration?: number;
}

export interface SkeletonRig {
  root: THREE.Group;
  body: THREE.Group;
  headGroup: THREE.Group;
  hipL: THREE.Group;
  hipR: THREE.Group;
  kneeL: THREE.Group;
  kneeR: THREE.Group;
  ankleL?: THREE.Group;
  ankleR?: THREE.Group;
  shoulderL: THREE.Group;
  shoulderR: THREE.Group;
  elbowL: THREE.Group;
  elbowR: THREE.Group;
  contactShadow: THREE.Mesh;
  swordGroup: THREE.Group;
  shieldGroup?: THREE.Group;
  wardRing?: THREE.Mesh;
  staffCrystal?: THREE.Mesh;
  spellOrbitals?: THREE.Mesh[];
  crossbowStringL?: THREE.Mesh;
  crossbowStringR?: THREE.Mesh;
  crossbowBolt?: THREE.Mesh;
  quiverBolts?: THREE.Object3D[];
  eyeFlames: THREE.Mesh[];
  weaponBladeMat?: THREE.MeshStandardMaterial;
  variant: SkeletonVariant;
}

export interface PetRig {
  root: THREE.Group;
  type: string;
  wings?: THREE.Mesh[];
  tail?: THREE.Object3D;
  flame?: THREE.Mesh;
  flameLight?: THREE.PointLight;
  eyelids?: THREE.Mesh[];
  orbitals?: THREE.Object3D[];
}

function parseColor(c: string | number | undefined, fallback: number): THREE.Color {
  if (c === undefined) return new THREE.Color(fallback);
  try {
    return new THREE.Color(c);
  } catch {
    return new THREE.Color(fallback);
  }
}

// ----------------------------------------------------
// Reusable Gaussian Radial Glow Flare Texture
// ----------------------------------------------------
let cachedGlowTex: THREE.CanvasTexture | null = null;
export function createRadialGlowTexture(): THREE.CanvasTexture {
  if (cachedGlowTex) return cachedGlowTex;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.25, 'rgba(255, 255, 255, 0.85)');
  grad.addColorStop(0.6, 'rgba(255, 255, 255, 0.3)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  cachedGlowTex = new THREE.CanvasTexture(canvas);
  cachedGlowTex.userData.cached = true;
  return cachedGlowTex;
}

// ----------------------------------------------------
// Medieval Linen / Wool Cloth Weave Bump Map (Gothic Chronicles Style)
// ----------------------------------------------------
let cachedClothBumpTex: THREE.CanvasTexture | null = null;
export function createClothWeaveBumpTexture(): THREE.CanvasTexture {
  if (cachedClothBumpTex) return cachedClothBumpTex;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 64; y += 2) {
    for (let x = 0; x < 64; x += 2) {
      const v = (x + y) % 4 === 0 ? 158 : 102;
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  cachedClothBumpTex = tex;
  return tex;
}

// ----------------------------------------------------
// Expressive Anime/Stylized Eyes (Front-Facing along +Z)
// ----------------------------------------------------
export function addWizardEyes(
  parent: THREE.Object3D,
  spreadX: number,
  y: number,
  forwardZ: number,
  radius: number,
  irisColor: THREE.Color,
  browMat?: THREE.Material,
  skinColorHex: number = 0xfed7aa
): {
  eyelids: THREE.Mesh[];
  eyebrows: THREE.Mesh[];
  eyebrowGroups: THREE.Group[];
  eyeGroups: THREE.Group[];
  irisMeshes: THREE.Mesh[];
} {
  const eyelids: THREE.Mesh[] = [];
  const eyebrows: THREE.Mesh[] = [];
  const eyebrowGroups: THREE.Group[] = [];
  const eyeGroups: THREE.Group[] = [];
  const irisMeshes: THREE.Mesh[] = [];

  [-1, 1].forEach((side) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * spreadX, y, forwardZ);
    eyeGroup.rotation.y = side * 0.28;
    eyeGroup.rotation.x = -0.04;

    // 1. Elegant Almond Eye Rim / Eyeliner Socket
    const socketGeo = new THREE.CylinderGeometry(radius * 1.18, radius * 1.05, 0.09, 24);
    const socketMat = new THREE.MeshStandardMaterial({ color: 0x140c1e, roughness: 0.65 });
    const socket = new THREE.Mesh(socketGeo, socketMat);
    socket.rotation.x = Math.PI / 2;
    socket.scale.set(1.0, 0.74, 1.0);
    eyeGroup.add(socket);

    // 1b. Multi-Cluster Sculpted Eyelash Wings along upper eyelid
    [-0.25, 0.35, 0.95].forEach((posFactor, idx) => {
      const fLen = radius * (0.35 + idx * 0.08);
      const flick = new THREE.Mesh(
        new THREE.ConeGeometry(radius * (0.10 - idx * 0.015), fLen, 5),
        socketMat
      );
      flick.position.set(side * radius * posFactor, radius * (0.22 + idx * 0.04), radius * 0.18);
      flick.rotation.z = side * (-0.35 - idx * 0.15);
      flick.rotation.y = side * 0.30;
      eyeGroup.add(flick);
    });

    // 1c. Lacrimal Caruncle (Слёзное мясцо в внутреннем уголке глаза)
    const caruncle = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.16, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xdf7a7a, roughness: 0.35 })
    );
    caruncle.scale.set(1.1, 0.75, 0.7);
    caruncle.position.set(-side * radius * 0.78, -radius * 0.04, radius * 0.22);
    eyeGroup.add(caruncle);

    // 2. Glossy Eyeball Sclera with soft ambient shading
    const scleraGeo = new THREE.SphereGeometry(radius, 22, 18);
    const scleraMat = new THREE.MeshStandardMaterial({
      color: 0xfafafa,
      roughness: 0.10,
      metalness: 0.04
    });
    const sclera = new THREE.Mesh(scleraGeo, scleraMat);
    sclera.scale.set(1.0, 0.84, 0.42);
    eyeGroup.add(sclera);

    // 3. Natural Iris with subtle enchanted depth (non-neon)
    const irisGeo = new THREE.SphereGeometry(radius * 0.70, 18, 18);
    const irisMat = new THREE.MeshPhysicalMaterial({
      color: irisColor,
      emissive: irisColor,
      emissiveIntensity: 0.25,
      roughness: 0.22,
      clearcoat: 0.35,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1
    });
    const iris = new THREE.Mesh(irisGeo, irisMat);
    iris.scale.set(0.92, 1.12, 0.2);
    iris.position.set(side * radius * 0.03, -radius * 0.02, radius * 0.32);
    eyeGroup.add(iris);
    irisMeshes.push(iris);

    // 3b. Dark Outer Limbal Ring for Pixar/Anime Eye Depth
    const limbalRingGeo = new THREE.TorusGeometry(radius * 0.70, radius * 0.048, 6, 24);
    const limbalMat = new THREE.MeshBasicMaterial({ color: 0x0c0714 });
    const limbalRing = new THREE.Mesh(limbalRingGeo, limbalMat);
    limbalRing.position.set(side * radius * 0.03, -radius * 0.02, radius * 0.33);
    eyeGroup.add(limbalRing);

    // 3c. Transparent Glassy Corneal Dome (Роговица)
    const cornea = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.74, 16, 12),
      new THREE.MeshPhysicalMaterial({
        transparent: true,
        opacity: 0.22,
        roughness: 0.04,
        clearcoat: 1.0,
        color: 0xffffff
      })
    );
    cornea.scale.set(0.95, 1.1, 0.24);
    cornea.position.set(side * radius * 0.03, -radius * 0.02, radius * 0.35);
    eyeGroup.add(cornea);

    // 4. Deep Dark Pupil
    const pupilGeo = new THREE.SphereGeometry(radius * 0.36, 14, 14);
    const pupilMat = new THREE.MeshBasicMaterial({
      color: 0x020104,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    });
    const pupil = new THREE.Mesh(pupilGeo, pupilMat);
    pupil.scale.set(0.88, 1.1, 0.16);
    pupil.position.set(side * radius * 0.03, -radius * 0.02, radius * 0.38);
    eyeGroup.add(pupil);

    // 5. Triple Star Catchlights (Key glint, ambient reflection, bottom crescent sparkle)
    const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const glint1 = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.16, 8, 8), glintMat);
    glint1.position.set(side * radius * 0.22, radius * 0.24, radius * 0.40);
    eyeGroup.add(glint1);

    const glint2 = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.08, 6, 6), glintMat);
    glint2.position.set(-side * radius * 0.14, -radius * 0.16, radius * 0.40);
    eyeGroup.add(glint2);

    const glint3 = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.05, 5, 5), glintMat);
    glint3.position.set(side * radius * 0.05, -radius * 0.24, radius * 0.40);
    eyeGroup.add(glint3);

    // 6. True Spherical Eyelid (Rotates smoothly over the eye sphere - zero distortion!)
    const eyelidGeo = new THREE.SphereGeometry(radius * 1.06, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52);
    const eyelidMat = new THREE.MeshStandardMaterial({
      color: skinColorHex,
      roughness: 0.55
    });
    const eyelid = new THREE.Mesh(eyelidGeo, eyelidMat);
    eyelid.rotation.x = -Math.PI * 0.48; // Open resting state
    eyeGroup.add(eyelid);
    eyelids.push(eyelid);

    // 6b. Eyelid Crease Fold (Двойное веко)
    const creaseGeo = new THREE.TorusGeometry(radius * 0.94, radius * 0.026, 4, 18, Math.PI * 0.72);
    const creaseMat = new THREE.MeshStandardMaterial({ color: 0x854d3d, roughness: 0.8 });
    const crease = new THREE.Mesh(creaseGeo, creaseMat);
    crease.position.set(0, radius * 0.52, radius * 0.25);
    crease.rotation.x = 0.2;
    eyeGroup.add(crease);

    // 7. Sculpted Arching Eyebrows with Stylized Taper & Articulation Group
    if (browMat) {
      const browGroup = new THREE.Group();
      browGroup.position.set(0, radius * 1.02, radius * 0.28);
      browGroup.rotation.z = -side * 0.22;
      browGroup.rotation.x = 0.12;

      const browGeo = new THREE.CylinderGeometry(radius * 0.13, radius * 0.05, radius * 1.35, 8);
      const brow = new THREE.Mesh(browGeo, browMat);
      brow.rotation.z = Math.PI / 2;
      browGroup.add(brow);

      // Inner eyebrow crest peak
      const browPeak = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.14, radius * 0.55, 6), browMat);
      browPeak.position.set(-side * radius * 0.35, radius * 0.08, 0);
      browPeak.rotation.z = side * 0.55;
      browGroup.add(browPeak);

      eyeGroup.add(browGroup);
      eyebrows.push(brow);
      eyebrowGroups.push(browGroup);
    }

    eyeGroups.push(eyeGroup);
    parent.add(eyeGroup);
  });

  return { eyelids, eyebrows, eyebrowGroups, eyeGroups, irisMeshes };
}

// ----------------------------------------------------
// Norse Braided Hair & Beard System with Runic Rings
// ----------------------------------------------------
export function createNorseBraidedTress(
  length: number,
  radius: number,
  hairMat: THREE.Material,
  ringMat: THREE.Material,
  options?: { ringCount?: number; curveX?: number; curveZ?: number }
): THREE.Group {
  const braidGroup = new THREE.Group();
  const ringCount = options?.ringCount ?? 2;
  const curveX = options?.curveX ?? 0;
  const curveZ = options?.curveZ ?? 0;

  // Interlocking 3-strand woven braid links
  const segments = Math.max(6, Math.floor(length / 0.12));
  const segHeight = length / segments;

  for (let i = 0; i < segments; i++) {
    const progress = i / segments;
    const taper = 1.0 - progress * 0.38; // subtle natural tapering
    const linkRad = radius * taper;
    const y = -i * segHeight;
    const side = (i % 2 === 0 ? 1 : -1);
    const wave = Math.sin(progress * Math.PI * 0.5);

    // Left and Right interlocking strands
    const strand = new THREE.Mesh(
      new THREE.SphereGeometry(linkRad, 8, 8),
      hairMat
    );
    strand.scale.set(1.25, 0.75, 0.85);
    strand.position.set(
      side * linkRad * 0.38 + curveX * wave,
      y,
      curveZ * wave
    );
    strand.rotation.z = side * 0.38;
    strand.rotation.y = side * 0.22;
    strand.castShadow = true;
    braidGroup.add(strand);

    // Central cross-lock link
    if (i % 2 === 1) {
      const crossLink = new THREE.Mesh(
        new THREE.SphereGeometry(linkRad * 0.85, 7, 7),
        hairMat
      );
      crossLink.scale.set(0.9, 0.8, 1.1);
      crossLink.position.set(curveX * wave, y - segHeight * 0.3, linkRad * 0.15 + curveZ * wave);
      braidGroup.add(crossLink);
    }

    // Inlaid Runic Ring Clasps at set intervals
    const isRingPos = ringCount > 0 && (
      (ringCount === 1 && i === Math.floor(segments * 0.6)) ||
      (ringCount === 2 && (i === Math.floor(segments * 0.45) || i === segments - 2)) ||
      (ringCount >= 3 && i > 0 && i % Math.floor(segments / ringCount) === 0)
    );

    if (isRingPos) {
      const ring = new THREE.Mesh(
        new THREE.CylinderGeometry(linkRad * 1.35, linkRad * 1.30, segHeight * 1.1, 12),
        ringMat
      );
      ring.position.set(curveX * wave, y, curveZ * wave);
      braidGroup.add(ring);

      // Etched runic bands
      const rBand = new THREE.Mesh(
        new THREE.TorusGeometry(linkRad * 1.38, linkRad * 0.18, 6, 16),
        ringMat
      );
      rBand.rotation.x = Math.PI / 2;
      rBand.position.set(curveX * wave, y, curveZ * wave);
      braidGroup.add(rBand);
    }
  }

  // Terminal braided tassel tip
  const tip = new THREE.Mesh(
    new THREE.ConeGeometry(radius * 0.55, segHeight * 1.8, 8),
    hairMat
  );
  tip.rotation.x = Math.PI;
  tip.position.set(curveX, -length - segHeight * 0.9, curveZ);
  braidGroup.add(tip);

  return braidGroup;
}

export function createNorseBeardSystem(
  hairMat: THREE.Material,
  goldTrimMat: THREE.Material
): {
  beardGroup: THREE.Group;
  braids: THREE.Group[];
} {
  const beardGroup = new THREE.Group();
  beardGroup.position.set(0, 0, 0);
  const braids: THREE.Group[] = [];

  // 1. Chin Pad & Under-Jaw Woven Foundation (No hollow gaps under chin)
  const chinFoundation = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 14, 12),
    hairMat
  );
  chinFoundation.scale.set(1.15, 0.85, 0.95);
  chinFoundation.position.set(0, -0.32, 0.30);
  beardGroup.add(chinFoundation);

  // 2. Dual Central Thick Norse Braids with Runic Rings (Main Gandalf/Viking braided focal point)
  [-0.10, 0.10].forEach((xOff) => {
    const cBraid = createNorseBraidedTress(1.15, 0.105, hairMat, goldTrimMat, {
      ringCount: 2,
      curveX: xOff * 0.25,
      curveZ: 0.12
    });
    cBraid.position.set(xOff, -0.38, 0.35);
    cBraid.rotation.z = -Math.sign(xOff) * 0.08;
    cBraid.rotation.x = -0.15;
    beardGroup.add(cBraid);
    braids.push(cBraid);
  });

  // 3. Lateral Mandibular Jaw Braids (along jawline)
  [-0.24, 0.24].forEach((xOff) => {
    const jBraid = createNorseBraidedTress(0.95, 0.085, hairMat, goldTrimMat, {
      ringCount: 1,
      curveX: xOff * 0.35,
      curveZ: 0.08
    });
    jBraid.position.set(xOff, -0.28, 0.24);
    jBraid.rotation.z = -Math.sign(xOff) * 0.22;
    jBraid.rotation.x = -0.12;
    beardGroup.add(jBraid);
    braids.push(jBraid);
  });

  // 4. Temple Sideburn Locks cascading past ears to shoulders
  [-0.38, 0.38].forEach((xOff) => {
    const sLock = createNorseBraidedTress(0.85, 0.075, hairMat, goldTrimMat, {
      ringCount: 1,
      curveX: -Math.sign(xOff) * 0.1,
      curveZ: -0.1
    });
    sLock.position.set(xOff, -0.12, 0.08);
    sLock.rotation.z = -Math.sign(xOff) * 0.15;
    sLock.rotation.x = 0.15;
    beardGroup.add(sLock);
    braids.push(sLock);
  });

  // 5. Sweeping Moustache with miniature golden clasp rings
  [-1, 1].forEach((s) => {
    const stacheWing = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.052, 8, 16, Math.PI * 0.55),
      hairMat
    );
    stacheWing.position.set(s * 0.11, -0.09, 0.51);
    stacheWing.rotation.z = s * (Math.PI * 0.74);
    stacheWing.rotation.x = -0.14;
    stacheWing.rotation.y = s * 0.24;
    beardGroup.add(stacheWing);

    const stacheClasp = new THREE.Mesh(
      new THREE.TorusGeometry(0.060, 0.016, 6, 12),
      goldTrimMat
    );
    stacheClasp.position.set(s * 0.11, -0.09, 0.51);
    stacheClasp.rotation.y = s * 0.24;
    beardGroup.add(stacheClasp);
  });

  return { beardGroup, braids };
}

// ----------------------------------------------------
// Anatomical Humanoid Cranium (Wider Occiput, High Brow Shelf & Recessed Eye Sockets)
// ----------------------------------------------------
export function createAnatomicalSkull(
  skinMat: THREE.Material,
  isNecromancer = false
): {
  skullGroup: THREE.Group;
  chinPad: THREE.Mesh;
  browShelf: THREE.Mesh;
  zygomatics: THREE.Mesh[];
} {
  const skullGroup = new THREE.Group();

  // 1. Broad Occipital & Parietal Cranium (Wider at the back: width 0.58, depth 0.62)
  const craniumGeo = new THREE.SphereGeometry(0.55, 24, 20);
  const cranium = new THREE.Mesh(craniumGeo, skinMat);
  cranium.scale.set(1.06, 1.05, 1.18);
  cranium.position.set(0, 0.06, -0.08);
  cranium.castShadow = true;
  skullGroup.add(cranium);

  // Parietal crest fullness (high-cranial dome)
  const parietalDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.48, 18, 14),
    skinMat
  );
  parietalDome.scale.set(1.08, 0.95, 1.12);
  parietalDome.position.set(0, 0.20, -0.04);
  skullGroup.add(parietalDome);

  // 2. Frontal Bone & Forehead (Sloping naturally down to brow)
  const foreheadGeo = new THREE.SphereGeometry(0.46, 20, 16);
  const forehead = new THREE.Mesh(foreheadGeo, skinMat);
  forehead.scale.set(1.02, 0.92, 0.85);
  forehead.position.set(0, 0.22, 0.16);
  forehead.rotation.x = -0.15;
  skullGroup.add(forehead);

  // Frontal Eminences (Лобные бугры)
  [-0.14, 0.14].forEach((xOff) => {
    const eminence = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), skinMat);
    eminence.scale.set(0.9, 0.7, 0.6);
    eminence.position.set(xOff, 0.30, 0.38);
    skullGroup.add(eminence);
  });

  // 3. Superciliary Brow Ridge (Prominent, noble, shielding eye sockets)
  const browShelfGeo = new THREE.BoxGeometry(0.66, 0.11, 0.22);
  const browShelf = new THREE.Mesh(browShelfGeo, skinMat);
  browShelf.position.set(0, 0.20, 0.44);
  browShelf.rotation.x = 0.22;
  skullGroup.add(browShelf);

  // Glabella (Bone bridge between the brows)
  const glabella = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.14, 8), skinMat);
  glabella.position.set(0, 0.18, 0.49);
  glabella.rotation.x = -0.12;
  skullGroup.add(glabella);

  // 4. Deep Recessed Orbital Sockets (Inset into skull, NOT protruding outward!)
  const socketMat = new THREE.MeshStandardMaterial({
    color: isNecromancer ? 0x050807 : 0x181014,
    roughness: 0.95
  });
  [-0.19, 0.19].forEach((xOff) => {
    const orbitCavity = new THREE.Mesh(
      new THREE.SphereGeometry(0.17, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.6),
      socketMat
    );
    orbitCavity.scale.set(1.15, 0.85, 0.8);
    orbitCavity.position.set(xOff, 0.11, 0.38);
    orbitCavity.rotation.x = Math.PI * 0.45;
    orbitCavity.rotation.y = Math.sign(xOff) * 0.15;
    skullGroup.add(orbitCavity);
  });

  // 5. Prominent Zygomatic Bones (High Chiseled Cheekbones)
  const zygomatics: THREE.Mesh[] = [];
  [-1, 1].forEach((s) => {
    const bone = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.085, 0.24), skinMat);
    bone.position.set(s * 0.30, 0.02, 0.36);
    bone.rotation.z = -s * 0.22;
    bone.rotation.y = s * 0.42;
    skullGroup.add(bone);
    zygomatics.push(bone);

    // Deep sub-malar shadow hollow beneath cheekbone
    const hollow = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 8, 8),
      new THREE.MeshBasicMaterial({ color: isNecromancer ? 0x070b09 : 0x1c1311, transparent: true, opacity: isNecromancer ? 0.65 : 0.42 })
    );
    hollow.scale.set(0.7, 1.4, 0.4);
    hollow.position.set(s * 0.29, -0.12, 0.38);
    skullGroup.add(hollow);
  });

  // 6. Angular Mandible & Chiseled Jaw (Волевая мужская челюсть)
  const jawGeo = new THREE.CylinderGeometry(0.28, 0.18, 0.36, 12);
  const jaw = new THREE.Mesh(jawGeo, skinMat);
  jaw.position.set(0, -0.27, 0.22);
  jaw.rotation.x = 0.22;
  skullGroup.add(jaw);

  // Mandibular angles (углы челюсти под ушами)
  [-1, 1].forEach((s) => {
    const jawAngle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.20, 0.22), skinMat);
    jawAngle.position.set(s * 0.26, -0.16, 0.12);
    jawAngle.rotation.y = s * 0.32;
    jawAngle.rotation.z = -s * 0.18;
    skullGroup.add(jawAngle);
  });

  // Chiseled Chin Pad with subtle cleft
  const chinPad = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.22), skinMat);
  chinPad.position.set(0, -0.32, 0.36);
  chinPad.rotation.x = 0.18;
  skullGroup.add(chinPad);

  return { skullGroup, chinPad, browShelf, zygomatics };
}

// ----------------------------------------------------
// Anatomical Open-Face Cowl / Hood with Draped Shoulder Collar
// ----------------------------------------------------
export function createAnatomicalOpenCowl(
  cowlMat: THREE.Material,
  trimMat: THREE.Material
): THREE.Group {
  const cowlGroup = new THREE.Group();

  // 1. Draped Fabric Hood (covers back and sides of cranium, leaves face open)
  const hoodMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.66, 24, 20, 0, Math.PI * 2, 0, Math.PI * 0.68),
    cowlMat
  );
  hoodMesh.scale.set(1.06, 1.12, 1.20);
  hoodMesh.position.set(0, 0.08, -0.06);
  hoodMesh.rotation.x = -0.28;
  hoodMesh.castShadow = true;
  cowlGroup.add(hoodMesh);

  // Subtle overhanging cowl brow peak (frames forehead naturally)
  const hoodPeak = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.34, 6), cowlMat);
  hoodPeak.rotation.x = -1.35;
  hoodPeak.position.set(0, 0.48, 0.32);
  cowlGroup.add(hoodPeak);

  // 2. Gilded / Runic Hem Trim framing the open facial aperture
  const hoodRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.065, 10, 28, Math.PI * 1.55),
    trimMat
  );
  hoodRim.rotation.x = 0.32;
  hoodRim.position.set(0, 0.08, 0.18);
  cowlGroup.add(hoodRim);

  // 3. Broad Neck & Clavicle Draped Collar (Широкий воротник-пелерина на шее и плечах)
  const collarMantle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.44, 0.88, 0.38, 24, 1, true),
    cowlMat
  );
  collarMantle.position.set(0, -0.32, 0.02);
  collarMantle.castShadow = true;
  cowlGroup.add(collarMantle);

  const collarHem = new THREE.Mesh(
    new THREE.TorusGeometry(0.88, 0.055, 8, 28),
    trimMat
  );
  collarHem.rotation.x = Math.PI / 2;
  collarHem.position.set(0, -0.50, 0.02);
  cowlGroup.add(collarHem);

  return cowlGroup;
}

// ----------------------------------------------------
// Floor Contact Shadow (Soft contact blur with Cached Texture)
// ----------------------------------------------------
let cachedContactShadowTex: THREE.CanvasTexture | null = null;
function createContactShadow(): THREE.Mesh {
  if (!cachedContactShadowTex) {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    const gradient = ctx.createRadialGradient(64, 64, 10, 64, 64, 60);
    gradient.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
    gradient.addColorStop(0.5, 'rgba(0, 0, 0, 0.35)');
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);

    cachedContactShadowTex = new THREE.CanvasTexture(canvas);
  }

  const geo = new THREE.PlaneGeometry(3.6, 3.6);
  const mat = new THREE.MeshBasicMaterial({
    map: cachedContactShadowTex,
    transparent: true,
    opacity: 0.8,
    depthWrite: false
  });
  const shadow = new THREE.Mesh(geo, mat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  return shadow;
}

// ----------------------------------------------------
// Floor Magic Casting Mandala / Ring (Cached per color)
// ----------------------------------------------------
const magicCircleTexCache = new Map<string, THREE.CanvasTexture>();
function createMagicCircle(color: THREE.Color): THREE.Mesh {
  const colHex = color.getHexString();
  let tex = magicCircleTexCache.get(colHex);
  if (!tex) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, 256, 256);
    ctx.strokeStyle = color.getStyle();
    ctx.lineWidth = 4;
    ctx.shadowColor = color.getStyle();
    ctx.shadowBlur = 10;

    // Concentric mystical circles
    ctx.beginPath();
    ctx.arc(128, 128, 116, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(128, 128, 100, 0, Math.PI * 2);
    ctx.stroke();

    // Runes and star spokes
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(128 + Math.cos(ang) * 98, 128 + Math.sin(ang) * 98);
      ctx.lineTo(128 + Math.cos(ang) * 118, 128 + Math.sin(ang) * 118);
      ctx.stroke();
    }

    // Inner geometric triangle
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const ang = (i * Math.PI * 2) / 3 - Math.PI / 2;
      const x = 128 + Math.cos(ang) * 60;
      const y = 128 + Math.sin(ang) * 60;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();

    tex = new THREE.CanvasTexture(canvas);
    magicCircleTexCache.set(colHex, tex);
  }

  const geo = new THREE.PlaneGeometry(4.4, 4.4);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const circle = new THREE.Mesh(geo, mat);
  circle.rotation.x = -Math.PI / 2;
  circle.position.y = 0.05;
  return circle;
}

// ----------------------------------------------------
// Doctor Strange Tao / Eldritch Casting Mandala (Marvel / Disney Sorcerer Supreme)
// ----------------------------------------------------
const castingMandalaTexCache = new Map<string, THREE.CanvasTexture>();
export function createCastingMandala(color: THREE.Color): THREE.Group {
  const colHex = color.getHexString();
  let tex = castingMandalaTexCache.get(colHex);
  if (!tex) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, 256, 256);
    ctx.strokeStyle = color.getStyle();
    ctx.lineWidth = 3.5;
    ctx.shadowColor = color.getStyle();
    ctx.shadowBlur = 12;

    // Outer circular ring with runic notches
    ctx.beginPath();
    ctx.arc(128, 128, 118, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(128, 128, 102, 0, Math.PI * 2);
    ctx.stroke();

    // 12 Arcane clock rays
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      ctx.beginPath();
      ctx.moveTo(128 + Math.cos(a) * 102, 128 + Math.sin(a) * 102);
      ctx.lineTo(128 + Math.cos(a) * 118, 128 + Math.sin(a) * 118);
      ctx.stroke();
    }

    // Sacred Geometry: Intersecting Hexagram / Star of Sorcery
    ctx.lineWidth = 2.5;
    for (let t = 0; t < 2; t++) {
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 + (t * Math.PI) / 3 - Math.PI / 2;
        const x = 128 + Math.cos(a) * 75;
        const y = 128 + Math.sin(a) * 75;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
    }

    // Inner glowing core ring
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(128, 128, 38, 0, Math.PI * 2);
    ctx.stroke();

    tex = new THREE.CanvasTexture(canvas);
    castingMandalaTexCache.set(colHex, tex);
  }

  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const mesh1 = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), mat);
  group.add(mesh1);

  // Inner counter-rotating ring
  const ringGeo = new THREE.RingGeometry(0.8, 1.05, 32);
  const ringMat = new THREE.MeshBasicMaterial({
    color: color,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  group.add(ringMesh);

  group.scale.set(0.001, 0.001, 0.001);
  return group;
}

function isCachedTexture(tex: any): boolean {
  if (!tex) return false;
  if (tex.userData?.cached) return true;
  if (
    tex === cachedContactShadowTex ||
    tex === cachedGlowTex ||
    tex === cachedClothBumpTex ||
    tex === cachedMagmaTex ||
    tex === cachedLichTex ||
    tex === cachedGlacialTex
  ) {
    return true;
  }
  for (const v of robeTexCache.values()) if (v === tex) return true;
  for (const v of capeTexCache.values()) if (v === tex) return true;
  for (const v of hatTexCache.values()) if (v === tex) return true;
  for (const v of magicCircleTexCache.values()) if (v === tex) return true;
  for (const v of castingMandalaTexCache.values()) if (v === tex) return true;
  return false;
}

// ----------------------------------------------------
// Memory & VRAM Resource Disposal (No Memory Leaks!)
// ----------------------------------------------------
export function disposeHierarchy(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if ((child as any).isMesh || (child as any).isPoints || (child as any).isSprite) {
      const mesh = child as THREE.Mesh;
      if (mesh.geometry) {
        mesh.geometry.dispose();
      }
      if (mesh.material) {
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => {
            if ((m as any).map && (m as any).map.dispose && !isCachedTexture((m as any).map)) {
              (m as any).map.dispose();
            }
            m.dispose();
          });
        } else {
          const m = mesh.material as any;
          if (m.map && m.map.dispose && !isCachedTexture(m.map)) {
            m.map.dispose();
          }
          m.dispose();
        }
      }
    }
  });
}

// ----------------------------------------------------
// Shared Enemy Rig Signature Formula
// ----------------------------------------------------
export function getEnemyRigSignature(
  enemyType: string,
  isBoss: boolean,
  name: string,
  colors?: any
): string {
  const normName = (name || '').toLowerCase();
  const isSkeleton = enemyType === 'skeleton' || normName.includes('скелет') || normName.includes('skeleton') || normName.includes('bone') || normName.includes('骷髅') || normName.includes('骸骨');
  const isDemon = enemyType === 'fire' || normName.includes('белиар') || normName.includes('демон') || normName.includes('горгот') || normName.includes('beliar') || normName.includes('demon') || normName.includes('gorgoth') || normName.includes('贝利亚尔') || normName.includes('恶魔') || normName.includes('戈尔戈斯');
  const isLich = enemyType === 'necro' || normName.includes('лич') || normName.includes('некро') || normName.includes('lich') || normName.includes('necro') || normName.includes('巫妖') || normName.includes('死灵');
  const isFrost = enemyType === 'ice' || normName.includes('холод') || normName.includes('титан') || normName.includes('лед') || normName.includes('frost') || normName.includes('titan') || normName.includes('cold') || normName.includes('寒冰') || normName.includes('永冻') || normName.includes('泰坦');
  const isStorm = enemyType === 'arcane' || normName.includes('архимаг') || normName.includes('бурь') || normName.includes('archmage') || normName.includes('storm') || normName.includes('风暴') || normName.includes('大法师');

  let primaryColor: THREE.Color;
  if (isSkeleton) {
    primaryColor = parseColor(colors?.robe2 || '#44403c', 0x44403c);
  } else if (isDemon) {
    primaryColor = parseColor(colors?.robe2 || '#7f1d1d', 0x7f1d1d);
  } else if (isLich) {
    primaryColor = parseColor(colors?.robe2 || '#1e1b4b', 0x1e1b4b);
  } else if (isFrost) {
    primaryColor = parseColor(colors?.robe2 || '#0e7490', 0x0e7490);
  } else if (isStorm) {
    primaryColor = parseColor(colors?.robe2 || '#4c1d95', 0x4c1d95);
  } else {
    primaryColor = parseColor(colors?.robe2 || '#18181b', 0x18181b);
  }
  return `${enemyType}_${isBoss ? 'boss' : 'minion'}_${name}_${primaryColor.getHexString()}`;
}

// ----------------------------------------------------
// AAA Hand-Painted Stylized Procedural Textures
// ----------------------------------------------------
const robeTexCache = new Map<string, THREE.CanvasTexture>();
export function createStylizedRobeTexture(primaryHex: string, secondaryHex: string, trimHex: string): THREE.CanvasTexture {
  const key = `${primaryHex}_${secondaryHex}_${trimHex}`;
  if (robeTexCache.has(key)) return robeTexCache.get(key)!;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(0.5, 0.5);

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, secondaryHex);
  grad.addColorStop(0.3, primaryHex);
  grad.addColorStop(0.85, secondaryHex);
  grad.addColorStop(1.0, '#0a0518');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Vertical pleats
  for (let i = 0; i < 16; i++) {
    const x = i * 32;
    const pleat = ctx.createLinearGradient(x, 0, x + 32, 0);
    pleat.addColorStop(0, 'rgba(0, 0, 0, 0.25)');
    pleat.addColorStop(0.45, 'rgba(255, 255, 255, 0.12)');
    pleat.addColorStop(1, 'rgba(0, 0, 0, 0.3)');
    ctx.fillStyle = pleat;
    ctx.fillRect(x, 60, 32, 380);
  }

  // Gold embroidered hem
  ctx.fillStyle = '#0f0820';
  ctx.fillRect(0, 430, 512, 82);

  const goldGrad = ctx.createLinearGradient(0, 434, 0, 508);
  goldGrad.addColorStop(0, '#fde68a');
  goldGrad.addColorStop(0.3, trimHex);
  goldGrad.addColorStop(0.8, '#d97706');
  goldGrad.addColorStop(1, '#78350f');
  ctx.fillStyle = goldGrad;
  ctx.fillRect(0, 438, 512, 66);

  ctx.strokeStyle = '#fffbeb';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 438);
  ctx.lineTo(512, 438);
  ctx.moveTo(0, 504);
  ctx.lineTo(512, 504);
  ctx.stroke();

  // Interlocking runic diamond embroidery
  ctx.strokeStyle = '#fffbeb';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let x = 0; x <= 512; x += 32) {
    ctx.moveTo(x, 471);
    ctx.lineTo(x + 16, 448);
    ctx.lineTo(x + 32, 471);
    ctx.lineTo(x + 16, 494);
    ctx.closePath();
  }
  ctx.stroke();

  // Gem in each diamond
  ctx.fillStyle = '#38bdf8';
  for (let x = 0; x <= 512; x += 32) {
    ctx.beginPath();
    ctx.arc(x + 16, 471, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  robeTexCache.set(key, tex);
  return tex;
}

const capeTexCache = new Map<string, THREE.CanvasTexture>();
export function createStylizedCapeTexture(capeHex: string, trimHex: string): THREE.CanvasTexture {
  const key = `${capeHex}_${trimHex}`;
  if (capeTexCache.has(key)) return capeTexCache.get(key)!;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(0.5, 0.5);

  // Rich royal velvet background with flowing vertical drape gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, capeHex);
  grad.addColorStop(0.65, capeHex);
  grad.addColorStop(1.0, '#090314');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Soft vertical velvet folds / pleats
  for (let i = 0; i < 8; i++) {
    const x = i * 64;
    const foldGrad = ctx.createLinearGradient(x, 0, x + 64, 0);
    foldGrad.addColorStop(0, 'rgba(0, 0, 0, 0.28)');
    foldGrad.addColorStop(0.48, 'rgba(255, 255, 255, 0.12)');
    foldGrad.addColorStop(1.0, 'rgba(0, 0, 0, 0.35)');
    ctx.fillStyle = foldGrad;
    ctx.fillRect(x, 0, 64, 512);
  }

  // Left & Right Sweeping Golden Embroidered Edge Borders (Flowing, NOT a box!)
  ctx.strokeStyle = trimHex;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(16, 500);
  ctx.moveTo(496, 0);
  ctx.lineTo(496, 500);
  ctx.stroke();

  ctx.strokeStyle = '#fffbeb';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(24, 0);
  ctx.lineTo(24, 496);
  ctx.moveTo(488, 0);
  ctx.lineTo(488, 496);
  ctx.stroke();

  // Celestial Royal Archmage Sunburst / Crest (Upper Mantle)
  const cx = 256;
  const cy = 160;
  ctx.strokeStyle = trimHex;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 68, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 12; i++) {
    const ang = (i * Math.PI * 2) / 12;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * 48, cy + Math.sin(ang) * 48);
    ctx.lineTo(cx + Math.cos(ang) * 98, cy + Math.sin(ang) * 98);
    ctx.stroke();
  }

  for (let t = 0; t < 2; t++) {
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3 + (t * Math.PI) / 3 - Math.PI / 2;
      const x = cx + Math.cos(a) * 42;
      const y = cy + Math.sin(a) * 42;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
  }

  // Scalloped Golden Embroidery along Bottom Hem
  ctx.fillStyle = trimHex;
  for (let x = 20; x < 492; x += 32) {
    ctx.beginPath();
    ctx.arc(x + 16, 496, 14, 0, Math.PI);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  capeTexCache.set(key, tex);
  return tex;
}

// ----------------------------------------------------
// 3D Flared & Arched Royal Cloak Geometry (Zero Apron Effect!)
// ----------------------------------------------------
export function createCloakGeometry(): THREE.BufferGeometry {
  const segmentsX = 14;
  const segmentsY = 18;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const topWidth = 1.24;
  const bottomWidth = 2.45;
  const height = 3.50;

  for (let y = 0; y <= segmentsY; y++) {
    const v = y / segmentsY;
    const posY = 0 - v * height; // Starts at shoulder collar, flows down
    const currentWidth = topWidth + v * (bottomWidth - topWidth);
    const curveRadius = 0.38 + v * 0.22;

    for (let x = 0; x <= segmentsX; x++) {
      const u = x / segmentsX;
      // Cylindrical backward arc curvature wrapping around the wizard's shoulders & back
      const angle = (u - 0.5) * (Math.PI * 0.65);
      const posX = Math.sin(angle) * currentWidth * 0.55;
      const posZ = -Math.cos(angle) * curveRadius * 0.42 - 0.08 - v * 0.14;

      positions.push(posX, posY, posZ);
      uvs.push(u, 1.0 - v);
    }
  }

  for (let y = 0; y < segmentsY; y++) {
    for (let x = 0; x < segmentsX; x++) {
      const a = y * (segmentsX + 1) + x;
      const b = (y + 1) * (segmentsX + 1) + x;
      const c = (y + 1) * (segmentsX + 1) + (x + 1);
      const d = y * (segmentsX + 1) + (x + 1);

      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// ----------------------------------------------------
// Articulated Hand with Palm, Opposable Thumb & Fingers
// ----------------------------------------------------
export function createArticulatedHand(
  skinMat: THREE.Material,
  isRightHand: boolean,
  isGrippingStaff: boolean
): { handGroup: THREE.Group; fingers: THREE.Mesh[] } {
  const handGroup = new THREE.Group();
  const fingers: THREE.Mesh[] = [];
  const side = isRightHand ? -1 : 1;

  // Smooth rounded wrist transition (Gothic Chronicles style)
  const wristJoint = new THREE.Mesh(new THREE.SphereGeometry(0.086, 10, 8), skinMat);
  wristJoint.castShadow = true;
  handGroup.add(wristJoint);

  // Smooth sculpted human palm / hand body
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.118, 12, 10), skinMat);
  palm.scale.set(0.92, 1.24, 0.72);
  palm.position.set(0, -0.102, 0);
  palm.castShadow = true;
  handGroup.add(palm);
  fingers.push(palm);

  // Smooth unified human finger curvature (no spiky metal claws or robotic segments)
  const fingerMass = new THREE.Mesh(new THREE.SphereGeometry(0.096, 12, 10), skinMat);
  fingerMass.scale.set(0.90, 0.94, 0.62);
  if (isGrippingStaff) {
    fingerMass.position.set(0, -0.194, 0.036);
    fingerMass.rotation.x = -0.38;
  } else {
    fingerMass.position.set(0, -0.204, 0.008);
    fingerMass.rotation.x = -0.12;
  }
  fingerMass.castShadow = true;
  handGroup.add(fingerMass);
  fingers.push(fingerMass);

  // Soft opposable human thumb
  const thumbGroup = new THREE.Group();
  thumbGroup.position.set(side * 0.078, -0.076, 0.028);
  thumbGroup.rotation.z = side * (isGrippingStaff ? 0.58 : 0.36);
  thumbGroup.rotation.x = isGrippingStaff ? -0.45 : -0.16;

  const thumbSeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.029, 0.062, 4, 8), skinMat);
  thumbSeg.position.y = -0.046;
  thumbSeg.castShadow = true;
  thumbGroup.add(thumbSeg);
  handGroup.add(thumbGroup);
  fingers.push(thumbSeg);

  return { handGroup, fingers };
}

// ----------------------------------------------------
// Articulated Leg (Hip -> Thigh -> Knee -> Shin/Calf -> Ankle -> Foot)
// ----------------------------------------------------
export function createArticulatedLeg(
  side: -1 | 1,
  pantsMat: THREE.Material,
  leatherMat: THREE.Material,
  goldTrimMat: THREE.Material
): {
  hipGroup: THREE.Group;
  thighGroup: THREE.Group;
  kneeGroup: THREE.Group;
  shinGroup: THREE.Group;
  ankleGroup: THREE.Group;
  footGroup: THREE.Group;
} {
  const hipGroup = new THREE.Group();
  hipGroup.position.set(side * 0.28, 2.08, 0);

  // Thigh (Upper Leg - tall medieval 1:7 leg length)
  const thighGroup = new THREE.Group();
  hipGroup.add(thighGroup);
  const thighMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.142, 0.86, 12), pantsMat);
  thighMesh.position.y = -0.43;
  thighMesh.castShadow = true;
  thighGroup.add(thighMesh);

  // Knee Hinge Joint at bottom of thigh
  const kneeGroup = new THREE.Group();
  kneeGroup.position.set(0, -0.86, 0);
  thighGroup.add(kneeGroup);

  const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.135, 10, 8), leatherMat);
  kneeCap.scale.set(1.0, 0.82, 1.15);
  kneeCap.position.set(0, 0, 0.07);
  kneeGroup.add(kneeCap);

  // Shin (Calf / Lower Leg)
  const shinGroup = new THREE.Group();
  kneeGroup.add(shinGroup);
  const calfMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.125, 0.84, 12), pantsMat);
  calfMesh.position.y = -0.42;
  calfMesh.castShadow = true;
  shinGroup.add(calfMesh);

  // Boot Cuff Collar
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 6, 14), leatherMat);
  cuff.rotation.x = Math.PI / 2;
  cuff.position.set(0, -0.58, 0.02);
  shinGroup.add(cuff);

  // Ankle Joint (y = 0.38 above ground)
  const ankleGroup = new THREE.Group();
  ankleGroup.position.set(0, -0.84, 0);
  shinGroup.add(ankleGroup);

  // Foot / Boot (bottom sole grounded cleanly at world y = 0.00)
  const footGroup = new THREE.Group();
  ankleGroup.add(footGroup);

  const bootBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.50), leatherMat);
  bootBox.position.set(0, -0.26, 0.08);
  bootBox.castShadow = true;
  footGroup.add(bootBox);

  // Golden Curved Pointed Toe Cap
  const toe = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.30, 8), goldTrimMat);
  toe.rotation.x = -Math.PI / 3;
  toe.position.set(0, -0.30, 0.40);
  footGroup.add(toe);

  // Golden Runic Boot Buckle
  const bBuckle = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.028, 6, 14), goldTrimMat);
  bBuckle.rotation.x = Math.PI / 2;
  bBuckle.position.set(0, -0.18, 0.12);
  footGroup.add(bBuckle);

  return { hipGroup, thighGroup, kneeGroup, shinGroup, ankleGroup, footGroup };
}

// ----------------------------------------------------
// Articulated Arm (Shoulder -> Upper Arm -> Elbow -> Forearm -> Wrist -> Hand & Fingers)
// ----------------------------------------------------
export function createArticulatedArm(
  side: -1 | 1,
  robeMat: THREE.Material,
  goldTrimMat: THREE.Material,
  skinMat: THREE.Material,
  isGrippingStaff: boolean,
  useExposedForearm = true
): {
  shoulderGroup: THREE.Group;
  upperArmGroup: THREE.Group;
  elbowGroup: THREE.Group;
  forearmGroup: THREE.Group;
  wristGroup: THREE.Group;
  handGroup: THREE.Group;
  fingers: THREE.Mesh[];
} {
  const shoulderGroup = new THREE.Group();
  shoulderGroup.position.set(side * 0.66, 3.52, 0);
  // Outward abduction away from the ribcage (side * +0.18 swings -Y arm outward along side * +X)
  shoulderGroup.rotation.z = side * 0.18;

  // Tailored wool shoulder cap
  const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), robeMat);
  pauldron.scale.set(0.86, 0.56, 0.94);
  pauldron.position.set(side * 0.02, 0.04, 0);
  pauldron.castShadow = true;
  shoulderGroup.add(pauldron);

  // Subtle shoulder trim seam
  const lamePlate = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.022, 6, 18, Math.PI), goldTrimMat);
  lamePlate.rotation.z = side * 0.35;
  lamePlate.position.set(side * 0.02, -0.07, 0);
  shoulderGroup.add(lamePlate);

  // Upper Arm (Lengthened 1:7 proportion down to elbow)
  const upperArmGroup = new THREE.Group();
  upperArmGroup.rotation.x = 0;
  shoulderGroup.add(upperArmGroup);

  const upperSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.152, 0.130, 0.80, 12), robeMat);
  upperSleeve.position.y = -0.40;
  upperSleeve.castShadow = true;
  upperArmGroup.add(upperSleeve);

  // Elbow Joint (Dynamic anatomical pivot + seamless fabric fold sphere so flexing/extending never gaps)
  const elbowGroup = new THREE.Group();
  elbowGroup.position.set(0, -0.80, 0);
  elbowGroup.rotation.x = -0.44;
  upperArmGroup.add(elbowGroup);

  const elbowFold = new THREE.Mesh(
    new THREE.SphereGeometry(0.132, 10, 8),
    robeMat
  );
  elbowFold.scale.set(0.98, 0.94, 0.98);
  elbowFold.castShadow = true;
  elbowGroup.add(elbowFold);

  const forearmGroup = new THREE.Group();
  elbowGroup.add(forearmGroup);

  if (useExposedForearm) {
    // Full-length tapered wizard sleeve extending all the way down to the wrist with golden cuff
    const longTaperedSleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.130, 0.100, 0.78, 12),
      robeMat
    );
    longTaperedSleeve.position.y = -0.39;
    longTaperedSleeve.castShadow = true;
    forearmGroup.add(longTaperedSleeve);

    // Subtle flared tailored wrist cuff right above the hand
    const wristCuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.102, 0.116, 0.08, 12),
      robeMat
    );
    wristCuff.position.y = -0.80;
    wristCuff.castShadow = true;
    forearmGroup.add(wristCuff);

    const cuffRim = new THREE.Mesh(new THREE.TorusGeometry(0.114, 0.022, 6, 16), goldTrimMat);
    cuffRim.position.set(0, -0.84, 0);
    cuffRim.rotation.x = Math.PI / 2;
    forearmGroup.add(cuffRim);
  } else {
    // Slim tapered armored sleeve for non-human archetypes (lich / demon / frost titan)
    const slimSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.136, 0.104, 0.84, 12), robeMat);
    slimSleeve.position.y = -0.42;
    slimSleeve.castShadow = true;
    forearmGroup.add(slimSleeve);

    const cuffRim = new THREE.Mesh(new THREE.TorusGeometry(0.114, 0.022, 6, 16), goldTrimMat);
    cuffRim.position.set(0, -0.84, 0);
    cuffRim.rotation.x = Math.PI / 2;
    forearmGroup.add(cuffRim);
  }

  // Wrist Joint with natural inward pronation
  const wristGroup = new THREE.Group();
  wristGroup.position.set(0, -0.84, 0);
  wristGroup.rotation.y = side * 0.20;
  wristGroup.rotation.x = -0.04;
  forearmGroup.add(wristGroup);

  // Smooth human hand emerging cleanly from the golden wrist cuff
  const { handGroup, fingers } = createArticulatedHand(skinMat, side === 1, isGrippingStaff);
  handGroup.position.set(0, -0.02, 0.01);
  wristGroup.add(handGroup);

  return {
    shoulderGroup,
    upperArmGroup,
    elbowGroup,
    forearmGroup,
    wristGroup,
    handGroup,
    fingers
  };
}

const hatTexCache = new Map<string, THREE.CanvasTexture>();
export function createStylizedHatTexture(hatHex: string, trimHex: string): THREE.CanvasTexture {
  const key = `${hatHex}_${trimHex}`;
  if (hatTexCache.has(key)) return hatTexCache.get(key)!;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(0.5, 0.5);

  ctx.fillStyle = hatHex;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = trimHex;
  ctx.lineWidth = 4;
  for (let y = 60; y < 460; y += 90) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(170, y - 20, 340, y + 20, 512, y);
    ctx.stroke();
  }

  // Gold rim band
  ctx.fillStyle = trimHex;
  ctx.fillRect(0, 460, 512, 52);
  ctx.strokeStyle = '#fffbeb';
  ctx.lineWidth = 3;
  ctx.strokeRect(0, 462, 512, 48);

  const tex = new THREE.CanvasTexture(canvas);
  hatTexCache.set(key, tex);
  return tex;
}

let cachedMagmaTex: THREE.CanvasTexture | null = null;
export function createMagmaArmorTexture(): THREE.CanvasTexture {
  if (cachedMagmaTex) return cachedMagmaTex;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(0.5, 0.5);

  ctx.fillStyle = '#160404';
  ctx.fillRect(0, 0, 512, 512);

  // Basalt plates
  ctx.strokeStyle = '#080101';
  ctx.lineWidth = 6;
  for (let y = 0; y < 512; y += 64) {
    ctx.strokeRect(0, y, 512, 64);
  }

  // Deterministic molten lava cracks (no slow shadowBlur)
  const paths: Array<Array<[number, number]>> = [];
  for (let i = 0; i < 20; i++) {
    let x = (i * 26) % 512;
    let y = (i * 38) % 512;
    const pts: Array<[number, number]> = [[x, y]];
    for (let s = 0; s < 4; s++) {
      x += (((i * 17 + s * 31) % 70) - 35);
      y += 25 + ((i * 13 + s * 23) % 40);
      pts.push([x, y]);
    }
    paths.push(pts);
  }

  ctx.lineWidth = 9;
  ctx.strokeStyle = 'rgba(249, 115, 22, 0.35)';
  for (const pts of paths) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
    ctx.stroke();
  }

  ctx.lineWidth = 4.5;
  ctx.strokeStyle = '#ea580c';
  for (const pts of paths) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
    ctx.stroke();
  }

  ctx.lineWidth = 2;
  ctx.strokeStyle = '#fef08a';
  for (const pts of paths) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
    ctx.stroke();
  }

  cachedMagmaTex = new THREE.CanvasTexture(canvas);
  return cachedMagmaTex;
}

let cachedLichTex: THREE.CanvasTexture | null = null;
export function createLichShroudTexture(): THREE.CanvasTexture {
  if (cachedLichTex) return cachedLichTex;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(0.5, 0.5);

  ctx.fillStyle = '#06130d';
  ctx.fillRect(0, 0, 512, 512);

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#064e3b');
  grad.addColorStop(0.5, '#022c22');
  grad.addColorStop(1, '#06130d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(16, 185, 129, 0.35)';
  ctx.lineWidth = 7;
  for (let x = 32; x < 512; x += 64) {
    ctx.strokeRect(x, 430, 36, 46);
  }

  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 3;
  for (let x = 32; x < 512; x += 64) {
    ctx.strokeRect(x, 430, 36, 46);
    ctx.beginPath();
    ctx.moveTo(x + 18, 430);
    ctx.lineTo(x + 18, 476);
    ctx.moveTo(x, 453);
    ctx.lineTo(x + 36, 453);
    ctx.stroke();
  }

  cachedLichTex = new THREE.CanvasTexture(canvas);
  return cachedLichTex;
}

let cachedGlacialTex: THREE.CanvasTexture | null = null;
export function createGlacialIceTexture(): THREE.CanvasTexture {
  if (cachedGlacialTex) return cachedGlacialTex;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(0.5, 0.5);

  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#083344');
  grad.addColorStop(0.5, '#0e7490');
  grad.addColorStop(1, '#164e63');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(224, 247, 255, 0.45)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 18; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 60, y + 90);
    ctx.lineTo(x - 40, y + 120);
    ctx.closePath();
    ctx.stroke();
  }

  cachedGlacialTex = new THREE.CanvasTexture(canvas);
  return cachedGlacialTex;
}

// ----------------------------------------------------
// Create High-Definition 3D Wizard (Player)
// ----------------------------------------------------
export function createWizardRig(
  isPlayer: boolean,
  save: GameSave,
  enemyData?: { colors?: any; isBoss?: boolean; enemyType?: string; name?: string }
): WizardRig {
  if (!isPlayer) {
    return createEnemyRig(save, enemyData);
  }

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const skinKey = save.activeSkin || 'default';
  const skinDef = ROBES[skinKey] || ROBES.default;
  const robePrimary = parseColor(skinDef.robe2, 0x2563eb);
  const robeSecondary = parseColor(skinDef.robe1, 0x1d4ed8);
  const capeColor = parseColor(skinDef.cape1, 0xf59e0b);
  const trimColor = parseColor(skinDef.trim, 0xfbbf24);
  const eyeColor = parseColor(skinDef.glow, 0x38bdf8);
  const beardColor = parseColor((skinDef as any).beard || '#f8fafc', 0xf8fafc);
  const skinColor = parseColor('#f2ccb0', 0xf2ccb0); // Warm natural healthy human Caucasian skin tone
  const hasHorns = !!skinDef.horns;
  const hasCrown = !!skinDef.crown;

  // Matte Tactile Medieval Wool & Linen Cloth Materials (Gothic Chronicles bump weave, zero plastic sheen)
  const robeTex = createStylizedRobeTexture(skinDef.robe2, skinDef.robe1, skinDef.trim);
  const capeTex = createStylizedCapeTexture(skinDef.cape1, skinDef.trim);
  const hatTex = createStylizedHatTexture(skinDef.robe1, skinDef.trim);
  const clothBump = createClothWeaveBumpTexture();

  const robeMat = new THREE.MeshStandardMaterial({
    map: robeTex,
    bumpMap: clothBump,
    bumpScale: 0.02,
    color: 0xe6e0d4,
    roughness: 0.90,
    metalness: 0.03,
    side: THREE.DoubleSide
  });

  const robeInnerMat = new THREE.MeshStandardMaterial({
    color: robeSecondary,
    bumpMap: clothBump,
    bumpScale: 0.016,
    roughness: 0.92,
    metalness: 0.03
  });

  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: trimColor,
    emissive: trimColor,
    emissiveIntensity: 0.08,
    metalness: 0.82,
    roughness: 0.36
  });

  const skinMat = new THREE.MeshStandardMaterial({
    color: skinColor,
    roughness: 0.72,
    metalness: 0.02
  });

  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x2b1a11,
    roughness: 0.82,
    metalness: 0.08
  });

  // Contact Shadow
  const contactShadow = createContactShadow();
  root.add(contactShadow);

  // Magic Casting Mandala
  const magicCircle = createMagicCircle(eyeColor);
  root.add(magicCircle);

  // ----------------------------------------------------
  // 1. Wizard Articulated Legs (Hip -> Thigh -> Knee -> Shin/Calf -> Ankle -> Foot)
  // ----------------------------------------------------
  const leftLegRig = createArticulatedLeg(-1, robeInnerMat, leatherMat, goldTrimMat);
  const rightLegRig = createArticulatedLeg(1, robeInnerMat, leatherMat, goldTrimMat);
  bodyGroup.add(leftLegRig.hipGroup);
  bodyGroup.add(rightLegRig.hipGroup);

  // Backward compatibility pointers
  const leftLeg = leftLegRig.thighGroup;
  const rightLeg = rightLegRig.thighGroup;

  // ----------------------------------------------------
  // 2. Articulated Spine, Pelvis & Layered Archmage Robes
  // ----------------------------------------------------
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 2.08, 0);
  bodyGroup.add(pelvis);

  const spine = new THREE.Group();
  pelvis.add(spine);

  const torsoGroup = new THREE.Group();
  spine.add(torsoGroup);

  // Flared Archmage Gown Skirt reaching boot tops (y ≈ 0.34) so boots and steps peek cleanly beneath the hem
  const skirtGeo = new THREE.CylinderGeometry(0.54, 1.08, 2.15, 28, 1, true);
  const robeMesh = new THREE.Mesh(skirtGeo, robeMat);
  robeMesh.position.y = -0.665;
  robeMesh.castShadow = true;
  robeMesh.receiveShadow = true;
  torsoGroup.add(robeMesh);

  // Lower Hem Ornate Golden Border Rim
  const hemRim = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.055, 8, 32), goldTrimMat);
  hemRim.rotation.x = Math.PI / 2;
  hemRim.position.y = -1.075;
  robeMesh.add(hemRim);

  // Upper Torso Tunic & Chest Armor (Slender 1:7 chest ratio)
  const chest = new THREE.Group();
  chest.position.set(0, 0.88, 0);
  torsoGroup.add(chest);

  const chestMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.52, 1.28, 24), robeMat);
  chestMesh.position.y = 0.05;
  chestMesh.castShadow = true;
  chest.add(chestMesh);

  // Tailored Embroidered Stole / Tabard (+Z front)
  const stoleGeo = new THREE.BoxGeometry(0.28, 1.75, 0.04);
  const stole = new THREE.Mesh(stoleGeo, goldTrimMat);
  stole.position.set(0, -0.22, 0.54);
  chest.add(stole);

  // Subdued Mineral Runes on Stole
  const stoleRunes: THREE.Mesh[] = [];
  [-0.45, 0.0, 0.45].forEach((yOff) => {
    const rune = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.08, 0),
      new THREE.MeshStandardMaterial({ color: eyeColor, emissive: eyeColor, emissiveIntensity: 0.32, roughness: 0.32, metalness: 0.25 })
    );
    rune.position.set(0, -0.22 + yOff, 0.58);
    chest.add(rune);
    stoleRunes.push(rune);
  });

  // Dual Ceremonial Silk Archmage Runic Belts (Двойной золотой рунический пояс)
  const primaryBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.60, 0.16, 28), goldTrimMat);
  primaryBelt.position.y = 0.32;
  torsoGroup.add(primaryBelt);

  // Elder Runic Inlay Rings on Upper Belt
  for (let b = 0; b < 8; b++) {
    const ang = (b / 8) * Math.PI * 2;
    const rStud = new THREE.Mesh(new THREE.SphereGeometry(0.034, 6, 6), goldTrimMat);
    rStud.position.set(Math.sin(ang) * 0.60, 0.32, Math.cos(ang) * 0.60);
    torsoGroup.add(rStud);
  }

  // Lower Draped Leather Belt with Antique Bronze Trim
  const secondaryBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.59, 0.62, 0.13, 28), leatherMat);
  secondaryBelt.position.y = 0.17;
  torsoGroup.add(secondaryBelt);

  const sashTrim = new THREE.Mesh(new THREE.TorusGeometry(0.61, 0.022, 6, 32), goldTrimMat);
  sashTrim.rotation.x = Math.PI / 2;
  sashTrim.position.y = 0.17;
  torsoGroup.add(sashTrim);

  // Forged Archmage Medallion Buckle with Faceted Sapphire Mineral Gem
  const buckle = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.23, 0.07, 12), goldTrimMat);
  buckle.rotation.x = Math.PI / 2;
  buckle.position.set(0, 0.26, 0.62);
  torsoGroup.add(buckle);

  const buckleHalo = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.028, 6, 24), goldTrimMat);
  buckleHalo.position.set(0, 0.26, 0.64);
  torsoGroup.add(buckleHalo);

  const buckleGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.10, 0),
    new THREE.MeshStandardMaterial({ color: eyeColor, emissive: eyeColor, emissiveIntensity: 0.38, roughness: 0.28, metalness: 0.25 })
  );
  buckleGem.position.set(0, 0.26, 0.68);
  torsoGroup.add(buckleGem);

  // Triple Medieval Alchemist Potion Bandolier on Left Belt
  const potionColors = [
    { color: 0xef4444, em: 0x991b1b, angle: -0.34, x: -0.66, z: 0.10 }, // Health (Red)
    { color: 0x38bdf8, em: 0x0284c7, angle: -0.22, x: -0.58, z: 0.28 }, // Mana (Blue)
    { color: 0x22c55e, em: 0x15803d, angle: -0.10, x: -0.48, z: 0.44 }  // Stamina / Antidote (Green)
  ];
  potionColors.forEach((cfg) => {
    const pGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.28, 10);
    const pMat = new THREE.MeshPhysicalMaterial({
      color: cfg.color,
      emissive: cfg.em,
      emissiveIntensity: 1.5,
      transparent: true,
      opacity: 0.90,
      clearcoat: 1.0,
      roughness: 0.12
    });
    const pMesh = new THREE.Mesh(pGeo, pMat);
    pMesh.position.set(cfg.x, 0.20, cfg.z);
    pMesh.rotation.z = cfg.angle;
    torsoGroup.add(pMesh);

    const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.08, 8), leatherMat);
    cork.position.set(cfg.x, 0.35, cfg.z);
    cork.rotation.z = cfg.angle;
    torsoGroup.add(cork);

    // Leather loop strap holding flask
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.018, 6, 12), leatherMat);
    strap.rotation.x = Math.PI / 2;
    strap.position.set(cfg.x, 0.26, cfg.z);
    torsoGroup.add(strap);
  });

  // Nordic Leather Herb & Ingredient Pouch (Right Front Belt)
  const pouch = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), leatherMat);
  pouch.scale.set(0.9, 1.2, 0.7);
  pouch.position.set(0.42, 0.16, 0.44);
  torsoGroup.add(pouch);

  const pouchFlap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.11, 10), leatherMat);
  pouchFlap.position.set(0.42, 0.25, 0.44);
  torsoGroup.add(pouchFlap);

  const pouchButton = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), goldTrimMat);
  pouchButton.position.set(0.42, 0.22, 0.56);
  torsoGroup.add(pouchButton);

  // Floating Arcane Grimoire (Spellbook)
  const grimoire = new THREE.Group();
  grimoire.position.set(0.72, 1.45, 0.14);
  torsoGroup.add(grimoire);

  const bookCover = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.5, 0.4), leatherMat);
  grimoire.add(bookCover);

  const bookPages = new THREE.Mesh(
    new THREE.BoxGeometry(0.19, 0.45, 0.36),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.9 })
  );
  bookPages.position.set(0.02, 0, 0);
  grimoire.add(bookPages);

  const bookRune = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.11, 0),
    new THREE.MeshStandardMaterial({ color: eyeColor, emissive: eyeColor, emissiveIntensity: 0.35, roughness: 0.35, metalness: 0.2 })
  );
  bookRune.position.set(-0.13, 0, 0);
  grimoire.add(bookRune);

  const bookClasp = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.08, 0.42), goldTrimMat);
  grimoire.add(bookClasp);

  // ----------------------------------------------------
  // 3. Flowing Royal Archmage Mantle (Curved 3D Cloak, NO Apron!)
  // ----------------------------------------------------
  // Anchored at shoulders (y = 3.60), flows downward and wraps around back/sides
  const mantleGroup = new THREE.Group();
  mantleGroup.position.set(0, 3.60, -0.20);
  bodyGroup.add(mantleGroup);

  // Matte woollen cowl collar resting low around shoulders
  const mantleCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.52, 0.068, 10, 24, Math.PI * 1.3),
    new THREE.MeshStandardMaterial({
      color: robePrimary,
      roughness: 0.85,
      metalness: 0.05
    })
  );
  mantleCollar.rotation.x = Math.PI * 0.46;
  mantleCollar.position.set(0, -0.08, 0.10);
  mantleGroup.add(mantleCollar);

  // Dual Aged Bronze Shoulder Clasps Brooches
  [-0.56, 0.56].forEach((xOff) => {
    const clasp = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), goldTrimMat);
    clasp.position.set(xOff, 0.04, -0.04);
    mantleGroup.add(clasp);
  });

  // Sweeping 3D Curved Cloak Geometry (starts at y=0 at shoulders, flows down cleanly above heels)
  const capeGeo = createCloakGeometry();
  const capeMat = new THREE.MeshStandardMaterial({
    map: capeTex,
    bumpMap: clothBump,
    bumpScale: 0.02,
    color: 0xe2dcd0,
    roughness: 0.91,
    metalness: 0.03,
    side: THREE.DoubleSide
  });
  const capeMesh = new THREE.Mesh(capeGeo, capeMat);
  capeMesh.castShadow = true;
  mantleGroup.add(capeMesh);

  // Cache base Z and X coordinates for fluid multidimensional cloth simulation
  const capePosAttr = capeGeo.attributes.position;
  const origZ = new Float32Array(capePosAttr.count);
  const origX = new Float32Array(capePosAttr.count);
  for (let i = 0; i < capePosAttr.count; i++) {
    origZ[i] = capePosAttr.getZ(i);
    origX[i] = capePosAttr.getX(i);
  }
  (capeGeo as any).origZ = origZ;
  (capeGeo as any).origX = origX;

  // ----------------------------------------------------
  // 4. Mastercrafted Neck, Head, Ears, Nose, Mouth & Gandalf Archmage Beard
  // ----------------------------------------------------
  const neck = new THREE.Group();
  neck.position.set(0, 3.56, 0);
  bodyGroup.add(neck);

  // Single smooth monolithic skin cylinder bridging shoulders cleanly into head base
  const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.225, 0.72, 24), skinMat);
  neckMesh.position.y = 0.34;
  neckMesh.castShadow = true;
  neck.add(neckMesh);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 4.22, 0);
  headGroup.scale.setScalar(0.65);
  bodyGroup.add(headGroup);

  // 1. Anatomical Humanoid Cranium (Wider Occiput, High Brow Shelf & Recessed Eye Sockets)
  const { skullGroup, chinPad } = createAnatomicalSkull(skinMat, false);
  headGroup.add(skullGroup);

  // Dedicated dramatic Gothic illumination for face, eyes, nose, mouth & neck
  const faceLight = new THREE.PointLight(0xffeedd, 1.6, 7.0);
  faceLight.position.set(0, 0.15, 1.3);
  headGroup.add(faceLight);

  // Venerable Archmage Crow's Feet Wrinkles (Морщины мудрости у уголков глаз)
  const wrinkleMat = new THREE.MeshBasicMaterial({ color: 0x3a221c, transparent: true, opacity: 0.35 });
  [-1, 1].forEach((s) => {
    [-0.035, 0, 0.035].forEach((yOff, wIdx) => {
      const crowFoot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.012, 0.02), wrinkleMat);
      crowFoot.position.set(s * 0.34, 0.12 + yOff, 0.44);
      crowFoot.rotation.z = s * (-0.25 + wIdx * 0.25);
      headGroup.add(crowFoot);
    });
  });

  // Forehead Wisdom Lines (Лобные линии опыта)
  [0.36, 0.42].forEach((yL) => {
    const fLine = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.012, 0.02), wrinkleMat);
    fLine.position.set(0, yL, 0.50);
    headGroup.add(fLine);
  });

  // Gothic Chiseled Cheekbones (Zygomatic Arches) & Dark Hollow Under-Cheek Shading (No anime pink blush!)
  [-1, 1].forEach((s) => {
    // Sharp bone ridge
    const bone = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.16), skinMat);
    bone.position.set(s * 0.29, 0.02, 0.44);
    bone.rotation.z = -s * 0.22;
    bone.rotation.y = s * 0.35;
    headGroup.add(bone);

    // Deep hollow sub-malar shadow contour
    const shadowHollow = new THREE.Mesh(
      new THREE.SphereGeometry(0.10, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0x1b1310, transparent: true, opacity: 0.38 })
    );
    shadowHollow.scale.set(0.8, 1.4, 0.4);
    shadowHollow.position.set(s * 0.28, -0.10, 0.43);
    headGroup.add(shadowHollow);
  });

  // Glabella Battle Furrow between eyes (Мрачный сосредоточенный взгляд)
  const furrowMat = new THREE.MeshBasicMaterial({ color: 0x241612, transparent: true, opacity: 0.45 });
  const furrow = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.06), furrowMat);
  furrow.position.set(0, 0.24, 0.52);
  headGroup.add(furrow);

  // Sculpted Studio-Grade 3D Ears with Concha, Helix, Antihelix, Tragus, Lobule & Left Gem Charm
  [-1, 1].forEach((s) => {
    const earGroup = new THREE.Group();
    earGroup.position.set(s * 0.49, 0.05, 0.02);
    earGroup.rotation.y = s * 0.38;
    earGroup.rotation.z = -s * 0.15;

    // 1. Concha Cup (Внутренняя раковина с мягкой теневой глубиной)
    const earCupMat = new THREE.MeshStandardMaterial({ color: 0xaa4238, roughness: 0.7 });
    const earCup = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), earCupMat);
    earCup.scale.set(0.65, 1.15, 0.35);
    earGroup.add(earCup);

    // 2. Outer Helix Cartilage Rim (Завиток с благородным кончиком)
    const helix = new THREE.Mesh(
      new THREE.TorusGeometry(0.13, 0.038, 8, 20, Math.PI * 1.18),
      skinMat
    );
    earGroup.add(helix);

    // 3. Antihelix Cartilage Fold (Противозавиток)
    const antihelix = new THREE.Mesh(
      new THREE.TorusGeometry(0.08, 0.024, 6, 14, Math.PI * 0.9),
      skinMat
    );
    antihelix.position.set(-s * 0.015, 0.01, 0.02);
    earGroup.add(antihelix);

    // 4. Tragus (Козелок уха)
    const tragus = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), skinMat);
    tragus.position.set(-s * 0.06, -0.01, 0.04);
    earGroup.add(tragus);

    // 5. Fleshy Earlobe (Мочка)
    const lobule = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), skinMat);
    lobule.scale.set(0.85, 1.1, 0.7);
    lobule.position.set(0, -0.13, 0.02);
    earGroup.add(lobule);

    if (s === -1) {
      // Left Ear Jewelry: Golden runic hoop + dangling celestial sapphire crystal charm
      const earring = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.016, 6, 14), goldTrimMat);
      earring.position.set(0, -0.15, 0.02);
      earGroup.add(earring);

      const eCharm = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.045, 0),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.08, metalness: 0.7 })
      );
      eCharm.position.set(0, -0.23, 0.02);
      earGroup.add(eCharm);
    } else {
      // Right Ear gold runic stud
      const rStud = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), goldTrimMat);
      rStud.position.set(0, -0.14, 0.025);
      earGroup.add(rStud);
    }

    headGroup.add(earGroup);
  });

  // Flowing Hair Locks onto shoulders
  const hairMat = new THREE.MeshStandardMaterial({ color: beardColor, roughness: 0.78 });
  [-0.42, 0.42].forEach((xOff) => {
    const lock = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.24, 1.35, 10), hairMat);
    lock.position.set(xOff, -0.35, -0.18);
    lock.rotation.z = -Math.sign(xOff) * 0.22;
    lock.rotation.x = -0.12;
    headGroup.add(lock);
  });

  // Front Styled Hair Bangs / Fringe peeking out under hat brim
  [-0.22, -0.02, 0.18].forEach((xOff, i) => {
    const bang = new THREE.Mesh(new THREE.ConeGeometry(0.09 + (i === 1 ? 0.03 : 0), 0.45, 6), hairMat);
    bang.position.set(xOff, 0.35, 0.42);
    bang.rotation.x = -0.55;
    bang.rotation.z = (i - 1) * 0.28;
    headGroup.add(bang);
  });

  // Expressive Anime Eyes with Depth Offset, Rotating Eyelids & Dynamic Eyebrows
  const browMat = new THREE.MeshStandardMaterial({ color: beardColor, roughness: 0.8 });
  const { eyelids, eyebrows, eyebrowGroups, eyeGroups, irisMeshes } = addWizardEyes(
    headGroup,
    0.19,
    0.12,
    0.435,
    0.10,
    eyeColor,
    browMat,
    skinColor.getHex()
  );

  // Noble Sculpted 3D Nose with Radix, Bridge, Faceted Walls, Tip, Alar Wings, 3D Nostrils & Philtrum
  const noseGroup = new THREE.Group();
  noseGroup.position.set(0, 0.02, 0.50);
  headGroup.add(noseGroup);

  // 1. Radix / Root of Nose (Корень носа от переносицы)
  const noseRadix = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.042, 0.12, 8), skinMat);
  noseRadix.position.set(0, 0.16, -0.015);
  noseRadix.rotation.x = -0.08;
  noseGroup.add(noseRadix);

  // 2. Chiseled Nasal Bridge with Faceted Lateral Walls (Спинка носа со скатами)
  const noseBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.050, 0.22, 8), skinMat);
  noseBridge.position.set(0, 0.08, 0.01);
  noseBridge.rotation.x = -0.15;
  noseGroup.add(noseBridge);

  [-1, 1].forEach((s) => {
    const nWall = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.20, 0.04), skinMat);
    nWall.position.set(s * 0.038, 0.08, 0.005);
    nWall.rotation.z = -s * 0.22;
    nWall.rotation.y = s * 0.35;
    noseGroup.add(nWall);
  });

  // 3. Supratip & Sculpted Nasal Tip Lobule (Кончик носа)
  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.070, 14, 12), skinMat);
  noseTip.scale.set(0.96, 0.82, 1.15);
  noseTip.position.set(0, 0, 0.035);
  noseGroup.add(noseTip);

  // 4. Alar Lobules & Recessed 3D Nostril Cavities (Крылья носа и ноздри)
  [-1, 1].forEach((s) => {
    const alarWing = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), skinMat);
    alarWing.scale.set(0.85, 0.85, 1.1);
    alarWing.position.set(s * 0.052, -0.018, 0.015);
    alarWing.rotation.z = s * 0.25;
    noseGroup.add(alarWing);

    const nostrilHole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.022, 0.03, 6),
      new THREE.MeshBasicMaterial({ color: 0x160404 })
    );
    nostrilHole.position.set(s * 0.032, -0.032, 0.018);
    nostrilHole.rotation.x = Math.PI / 2 + 0.35;
    noseGroup.add(nostrilHole);
  });

  // 5. Columella & Philtrum Groove (Колумелла и желобок фильтрума)
  const columella = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.045, 0.05), skinMat);
  columella.position.set(0, -0.025, 0.02);
  columella.rotation.x = 0.35;
  noseGroup.add(columella);

  const philtrum = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.08, 6), skinMat);
  philtrum.position.set(0, -0.07, 0.505);
  philtrum.rotation.x = -0.12;
  headGroup.add(philtrum);

  // ----------------------------------------------------
  // Expressive Articulated Mouth, Cupid's Bow, Teeth Arches & Jaw Hinge
  // ----------------------------------------------------
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, -0.145, 0.485);
  headGroup.add(mouthGroup);

  // Upper Lip with Central Labial Tubercle & Sculpted Cupid's Bow
  const upperLipMat = new THREE.MeshStandardMaterial({
    color: 0xbe4b48,
    roughness: 0.38,
    metalness: 0.04
  });

  const uTubercle = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), upperLipMat);
  uTubercle.scale.set(0.9, 0.75, 1.15);
  uTubercle.position.set(0, 0.012, 0.012);
  mouthGroup.add(uTubercle);

  [-1, 1].forEach((s) => {
    const uHalf = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.075, 8), upperLipMat);
    uHalf.rotation.z = Math.PI / 2 + s * 0.18;
    uHalf.position.set(s * 0.038, 0.012, 0.008);
    mouthGroup.add(uHalf);
  });

  // Upper Dental Arch (Верхний ряд резцов и клыков)
  const mouthTeethUpper = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.024, 0.035),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.15 })
  );
  mouthTeethUpper.position.set(0, 0.010, -0.008);
  mouthGroup.add(mouthTeethUpper);

  // Deep Dark Mouth Cavity Interior
  const mouthInterior = new THREE.Mesh(
    new THREE.BoxGeometry(0.13, 0.06, 0.06),
    new THREE.MeshBasicMaterial({ color: 0x140303 })
  );
  mouthInterior.position.set(0, -0.006, -0.015);
  mouthGroup.add(mouthInterior);

  // Articulated Mandible / Lower Jaw Hinge
  const jawHinge = new THREE.Group();
  jawHinge.position.set(0, 0, -0.02);
  mouthGroup.add(jawHinge);

  // Lower Dental Arch on Hinge
  const mouthTeethLower = new THREE.Mesh(
    new THREE.BoxGeometry(0.095, 0.020, 0.03),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.18 })
  );
  mouthTeethLower.position.set(0, -0.016, 0.012);
  jawHinge.add(mouthTeethLower);

  // Sculpted Tongue
  const tongue = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xa83232, roughness: 0.4 })
  );
  tongue.scale.set(1.1, 0.5, 1.2);
  tongue.position.set(0, -0.022, 0.005);
  jawHinge.add(tongue);

  // Lower Lip Cushions (Нижняя губа)
  const lowerLipMat = new THREE.MeshStandardMaterial({
    color: 0xd46864,
    roughness: 0.32,
    metalness: 0.04
  });

  [-1, 1].forEach((s) => {
    const lPad = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), lowerLipMat);
    lPad.scale.set(1.15, 0.75, 0.9);
    lPad.position.set(s * 0.032, -0.022, 0.024);
    jawHinge.add(lPad);
  });

  const mouthLowerLip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.030, 0.13, 8),
    lowerLipMat
  );
  mouthLowerLip.rotation.z = Math.PI / 2;
  mouthLowerLip.position.set(0, -0.022, 0.022);
  jawHinge.add(mouthLowerLip);

  // Oral Commissures (Уголки рта с мягкой тенью)
  [-0.082, 0.082].forEach((xOff) => {
    const corner = new THREE.Mesh(
      new THREE.SphereGeometry(0.018, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0x3d1210 })
    );
    corner.position.set(xOff, -0.004, 0.002);
    mouthGroup.add(corner);
  });

  // 5. Flowing Norse Braided Beard System with Gilded Runic Rings (Skyrim / Viking Archmage)
  const { beardGroup } = createNorseBeardSystem(hairMat, goldTrimMat);
  headGroup.add(beardGroup);

  // 6. Classic Pointed Archmage Wizard Hat (Restored to its majestic glory!)
  const hatGroup = new THREE.Group();
  hatGroup.position.set(0, 0.44, 0.02);
  headGroup.add(hatGroup);

  const hatMat = new THREE.MeshStandardMaterial({
    map: hatTex,
    color: 0xffffff,
    roughness: 0.52,
    metalness: 0.12
  });

  // 1. Balanced Wizard Brim (frames head proportionally without dwarfing shoulders)
  const brimGeo = new THREE.CylinderGeometry(1.18, 1.24, 0.07, 32);
  const brim = new THREE.Mesh(brimGeo, hatMat);
  brim.position.set(0, 0, -0.05);
  brim.rotation.x = -0.10;
  brim.castShadow = true;
  hatGroup.add(brim);

  const brimTrim = new THREE.Mesh(
    new THREE.TorusGeometry(1.22, 0.040, 8, 36),
    goldTrimMat
  );
  brimTrim.position.set(0, 0, -0.05);
  brimTrim.rotation.x = Math.PI / 2 - 0.10;
  hatGroup.add(brimTrim);

  // 2. Gilded Runic Ribbon / Hatband around the crown
  const ribbon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.80, 0.20, 28),
    goldTrimMat
  );
  ribbon.position.set(0, 0.12, -0.07);
  ribbon.rotation.x = -0.12;
  hatGroup.add(ribbon);

  // 3. Central Sun / Star Medallion with glowing elemental gemstone
  const sunMedal = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), goldTrimMat);
  sunMedal.position.set(0, 0.16, 0.70);
  sunMedal.scale.set(1.1, 1.1, 0.4);
  hatGroup.add(sunMedal);

  const medalGem = new THREE.Mesh(
    new THREE.SphereGeometry(0.07, 12, 10),
    new THREE.MeshStandardMaterial({
      color: eyeColor,
      emissive: eyeColor,
      emissiveIntensity: 1.2,
      roughness: 0.1,
      metalness: 0.8
    })
  );
  medalGem.position.set(0, 0.16, 0.74);
  hatGroup.add(medalGem);

  // 4. Pointed Wizard Cone proportioned for 1:7 silhouette
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.70, 1.85, 24), hatMat);
  cone.position.set(0, 0.98, -0.18);
  cone.rotation.x = -0.25;
  cone.castShadow = true;
  hatGroup.add(cone);

  // Slouching curled cone peak
  const coneTipSeg = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.80, 18), hatMat);
  coneTipSeg.position.set(0, 1.72, -0.40);
  coneTipSeg.rotation.x = -0.40;
  hatGroup.add(coneTipSeg);

  // 5. Golden tip sphere
  const hatTip = new THREE.Mesh(new THREE.SphereGeometry(0.10, 14, 12), goldTrimMat);
  hatTip.position.set(0, 1.96, -0.52);
  hatTip.visible = true;
  hatGroup.add(hatTip);

  let hornsGroup: THREE.Group | undefined;
  if (hasHorns) {
    hornsGroup = new THREE.Group();
    [-1, 1].forEach((s) => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.05, 8), goldTrimMat);
      horn.position.set(s * 0.75, 0.48, -0.15);
      horn.rotation.z = -s * 0.55;
      horn.rotation.x = -0.35;
      hornsGroup!.add(horn);
    });
    hatGroup.add(hornsGroup);
  }

  let crownGroup: THREE.Group | undefined;
  if (hasCrown) {
    crownGroup = new THREE.Group();
    crownGroup.position.set(0, 0.22, 0);
    const crownRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.09, 8, 24), goldTrimMat);
    crownRing.rotation.x = Math.PI / 2;
    crownGroup.add(crownRing);
    for (let i = 0; i < 5; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.68, 6), goldTrimMat);
      const ang = (i / 5) * Math.PI;
      spike.position.set(Math.cos(ang) * 0.95, 0.35, Math.sin(ang) * 0.95);
      crownGroup.add(spike);
    }
    hatGroup.add(crownGroup);
  }

  // ----------------------------------------------------
  // 6. Articulated Arms (Shoulder -> UpperArm -> Elbow -> Forearm -> Wrist -> Hand & Fingers)
  // ----------------------------------------------------
  const leftArmRig = createArticulatedArm(-1, robeMat, goldTrimMat, skinMat, true, true);
  const rightArmRig = createArticulatedArm(1, robeMat, goldTrimMat, skinMat, true, true);
  bodyGroup.add(leftArmRig.shoulderGroup);
  bodyGroup.add(rightArmRig.shoulderGroup);

  // Backward compatibility pointers
  const leftArm = leftArmRig.shoulderGroup;
  const rightArm = rightArmRig.shoulderGroup;

  // ----------------------------------------------------
  // 7. Grand Archmage Staff (Held Firmly in Smooth Right Hand)
  // ----------------------------------------------------
  const staffGroup = new THREE.Group();
  rightArmRig.handGroup.add(staffGroup);
  staffGroup.position.set(0, -0.10, 0.03);

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x3e2723, roughness: 0.78 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 4.0, 14), woodMat);
  shaft.castShadow = true;
  staffGroup.add(shaft);

  // Helical Spiral Gold Inlay
  const spiral = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.028, 6, 16), goldTrimMat);
  spiral.rotation.x = 0.4;
  spiral.position.y = 0.85;
  staffGroup.add(spiral);

  // Bottom Ferrule Spike (Below Hand)
  const bottomSpike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.38, 8), goldTrimMat);
  bottomSpike.rotation.x = Math.PI;
  bottomSpike.position.y = -1.95;
  staffGroup.add(bottomSpike);

  // Staff Head Finial: Winged Golden Crescent (Above Hand)
  const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.095, 10, 24, Math.PI * 1.5), goldTrimMat);
  crescent.position.y = 1.85;
  crescent.rotation.y = Math.PI / 2;
  staffGroup.add(crescent);

  const staffRings: THREE.Mesh[] = [];
  [-1, 1].forEach((s) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.055, 8, 20), goldTrimMat);
    ring.position.y = 1.85 + s * 0.18;
    staffGroup.add(ring);
    staffRings.push(ring);
  });

  const gyroRing = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.04, 8, 24), goldTrimMat);
  gyroRing.position.y = 1.85;
  staffGroup.add(gyroRing);
  staffRings.push(gyroRing);

  // Multifaceted Elemental Mineral Gem (warm subdued arcane glint)
  const gemGeo = new THREE.OctahedronGeometry(0.32, 0);
  const gemMat = new THREE.MeshStandardMaterial({
    color: eyeColor,
    emissive: eyeColor,
    emissiveIntensity: 0.65,
    roughness: 0.24,
    metalness: 0.22
  });
  const staffGem = new THREE.Mesh(gemGeo, gemMat);
  staffGem.position.y = 1.85;
  staffGroup.add(staffGem);

  let staffLight: THREE.PointLight | undefined;

  const staffGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createRadialGlowTexture(),
      color: eyeColor,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  staffGlow.position.y = 1.85;
  staffGlow.scale.set(2.1, 2.1, 1);
  staffGroup.add(staffGlow);

  // Doctor Strange Tao / Eldritch Casting Mandala in Front of Staff Gem
  const castingMandala = createCastingMandala(eyeColor);
  castingMandala.position.set(0, 1.85, 0.28);
  staffGroup.add(castingMandala);

  // 7a. Alternative Stance Runic Longsword (Hidden unless player switches to Sword & Shield stance)
  const swordGroup = createRunicSwordMesh(1.0, eyeColor.getHex());
  swordGroup.position.set(0, 0.04, 0.06);
  swordGroup.visible = false;
  rightArmRig.handGroup.add(swordGroup);

  // ----------------------------------------------------
  // 7b. Off-Hand Burning Medieval Torch (Held Upright in Left Hand)
  // ----------------------------------------------------
  const leftTorch = createHandheldTorchModel(createRadialGlowTexture(), 0.72);
  leftTorch.group.position.set(0, -0.04, 0.04);
  leftTorch.group.rotation.set(0, 0, 0);
  leftArmRig.handGroup.add(leftTorch.group);

  // ----------------------------------------------------
  // 8. Shield & Parry Wave
  // ----------------------------------------------------
  const shieldGeo = new THREE.SphereGeometry(2.8, 32, 24);
  const shieldMat = new THREE.MeshPhysicalMaterial({
    color: 0x22c55e,
    emissive: 0x16a34a,
    emissiveIntensity: 0.85,
    transparent: true,
    opacity: 0,
    roughness: 0.08,
    metalness: 0.15,
    clearcoat: 1.0,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
  shieldMesh.position.y = 2.0;
  root.add(shieldMesh);

  const shieldWire = new THREE.Mesh(
    new THREE.IcosahedronGeometry(2.82, 2),
    new THREE.MeshBasicMaterial({
      color: 0x4ade80,
      wireframe: true,
      transparent: true,
      opacity: 0,
      depthWrite: false
    })
  );
  shieldWire.position.y = 2.0;
  root.add(shieldWire);

  const waveGeo = new THREE.RingGeometry(0.8, 1.8, 36);
  const waveMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const parryWave = new THREE.Mesh(waveGeo, waveMat);
  parryWave.position.y = 2.0;
  root.add(parryWave);

  return {
    root,
    bodyGroup,
    headGroup,
    robeMesh,
    capeMesh,
    mantleGroup,
    hatGroup,
    hatTip,
    staffGroup,
    staffGem,
    staffLight,
    staffGlow,
    staffRings,
    swordGroup,
    shieldMesh,
    shieldWire,
    parryWave,
    magicCircle,
    castingMandala,
    contactShadow,
    grimoire,
    leftTorchGroup: leftTorch.group,
    leftTorchFlame: leftTorch.flame,
    leftTorchOuterFlame: leftTorch.outerFlame,
    leftTorchGlow: leftTorch.glow,
    leftTorchCoals: leftTorch.coals,
    pelvis,
    spine,
    chest,
    neck,
    // Articulated Arms Hierarchy
    leftShoulder: leftArmRig.shoulderGroup,
    rightShoulder: rightArmRig.shoulderGroup,
    leftUpperArm: leftArmRig.upperArmGroup,
    rightUpperArm: rightArmRig.upperArmGroup,
    leftElbow: leftArmRig.elbowGroup,
    rightElbow: rightArmRig.elbowGroup,
    leftArm,
    rightArm,
    leftForearm: leftArmRig.forearmGroup,
    rightForearm: rightArmRig.forearmGroup,
    leftWrist: leftArmRig.wristGroup,
    rightWrist: rightArmRig.wristGroup,
    leftHand: leftArmRig.handGroup,
    rightHand: rightArmRig.handGroup,
    leftFingers: leftArmRig.fingers,
    rightFingers: rightArmRig.fingers,
    // Articulated Legs Hierarchy
    leftHip: leftLegRig.hipGroup,
    rightHip: rightLegRig.hipGroup,
    leftThigh: leftLegRig.thighGroup,
    rightThigh: rightLegRig.thighGroup,
    leftKnee: leftLegRig.kneeGroup,
    rightKnee: rightLegRig.kneeGroup,
    leftLeg,
    rightLeg,
    leftCalf: leftLegRig.shinGroup,
    rightCalf: rightLegRig.shinGroup,
    leftAnkle: leftLegRig.ankleGroup,
    rightAnkle: rightLegRig.ankleGroup,
    leftFoot: leftLegRig.footGroup,
    rightFoot: rightLegRig.footGroup,
    eyelids,
    eyebrows,
    eyebrowGroups,
    eyeGroups,
    irisMeshes,
    mouthGroup,
    jawHinge,
    mouthLowerLip,
    mouthTeeth: mouthTeethUpper,
    neckMesh,
    beardGroup,
    hornsGroup,
    crownGroup,
    isPlayer: true,
    signature: 'player_' + skinKey,
    blinkTimer: Math.random() * 120 + 60,
    walkCycle: 0,
    moveBlend: 0,
    bodyLean: 0,
    castDuration: 22
  };
}

// ----------------------------------------------------
// Create Highly Distinct 3D Enemy Models
// (Demons, Liches, Frost Titans, Storm Archmages, Assassins)
// ----------------------------------------------------
export function createEnemyRig(
  _save: GameSave,
  enemyData?: { colors?: any; isBoss?: boolean; enemyType?: string; name?: string }
): WizardRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const isBoss = !!enemyData?.isBoss;
  const enemyType = enemyData?.enemyType || (isBoss ? 'fire' : 'necro');
  const name = (enemyData?.name || '').toLowerCase();
  const colors = enemyData?.colors;

  const contactShadow = createContactShadow();
  root.add(contactShadow);

  const orbitals: THREE.Object3D[] = [];
  let haloGroup: THREE.Group | undefined;
  let hornsGroup: THREE.Group | undefined;
  let crownGroup: THREE.Group | undefined;

  // Setup Base Theme Archetype:
  // 1. 'fire' / Demon Lord Beliar / Gorgoth
  // 2. 'necro' / Lich King Xardas
  // 3. 'ice' / Titan of Eternal Cold
  // 4. 'arcane' / Storm Archmage Antalor
  // 5. 'shadow' / Dark Assassin

  const isSkeletonLord = enemyType === 'skeleton' || name.includes('скелет') || name.includes('skeleton') || name.includes('bone') || name.includes('骷髅') || name.includes('骸骨');
  const isDemon = !isSkeletonLord && (enemyType === 'fire' || name.includes('белиар') || name.includes('демон') || name.includes('горгот') || name.includes('beliar') || name.includes('demon') || name.includes('gorgoth') || name.includes('贝利亚尔') || name.includes('恶魔') || name.includes('戈尔戈斯'));
  const isLich = isSkeletonLord || enemyType === 'necro' || name.includes('лич') || name.includes('некро') || name.includes('lich') || name.includes('necro') || name.includes('巫妖') || name.includes('死灵');
  const isFrost = enemyType === 'ice' || name.includes('холод') || name.includes('титан') || name.includes('лед') || name.includes('frost') || name.includes('titan') || name.includes('cold') || name.includes('寒冰') || name.includes('永冻') || name.includes('泰坦');
  const isStorm = enemyType === 'arcane' || name.includes('архимаг') || name.includes('бурь') || name.includes('archmage') || name.includes('storm') || name.includes('风暴') || name.includes('大法师');

  let primaryColor: THREE.Color;
  let accentColor: THREE.Color;
  let glowColor: THREE.Color;
  let trimColor: THREE.Color;

  if (isSkeletonLord) {
    primaryColor = parseColor(colors?.robe2 || '#44403c', 0x44403c);
    accentColor = parseColor(colors?.robe1 || '#1c1917', 0x1c1917);
    glowColor = parseColor('#d97706', 0xd97706);
    trimColor = parseColor(colors?.trim || '#a8a29e', 0xa8a29e);
  } else if (isDemon) {
    primaryColor = parseColor(colors?.robe2 || '#7f1d1d', 0x7f1d1d);
    accentColor = parseColor(colors?.robe1 || '#180303', 0x180303);
    glowColor = parseColor('#ea580c', 0xea580c);
    trimColor = parseColor(colors?.trim || '#b91c1c', 0xb91c1c);
  } else if (isLich) {
    primaryColor = parseColor(colors?.robe2 || '#1e1b4b', 0x1e1b4b);
    accentColor = parseColor(colors?.robe1 || '#09090b', 0x09090b);
    glowColor = parseColor('#10b981', 0x10b981);
    trimColor = parseColor(colors?.trim || '#4ade80', 0x4ade80);
  } else if (isFrost) {
    primaryColor = parseColor(colors?.robe2 || '#0e7490', 0x0e7490);
    accentColor = parseColor(colors?.robe1 || '#083344', 0x083344);
    glowColor = parseColor('#67e8f9', 0x67e8f9);
    trimColor = parseColor(colors?.trim || '#e0f2fe', 0xe0f2fe);
  } else if (isStorm) {
    primaryColor = parseColor(colors?.robe2 || '#4c1d95', 0x4c1d95);
    accentColor = parseColor(colors?.robe1 || '#1e1b4b', 0x1e1b4b);
    glowColor = parseColor('#c084fc', 0xc084fc);
    trimColor = parseColor(colors?.trim || '#d4a373', 0xd4a373);
  } else {
    // Shadow / Assassin
    primaryColor = parseColor(colors?.robe2 || '#18181b', 0x18181b);
    accentColor = parseColor(colors?.robe1 || '#09090b', 0x09090b);
    glowColor = parseColor('#a855f7', 0xa855f7);
    trimColor = parseColor(colors?.trim || '#c084fc', 0xc084fc);
  }

  const magicCircle = createMagicCircle(glowColor);
  root.add(magicCircle);

  // ----------------------------------------------------
  // Distinct Archetype Model Construction
  // ----------------------------------------------------
  let robeMesh: THREE.Mesh;
  let capeMesh: THREE.Mesh;
  let leftArm = new THREE.Group();
  let rightArm = new THREE.Group();
  let leftLeg: THREE.Group | undefined;
  let rightLeg: THREE.Group | undefined;
  const headGroup = new THREE.Group();
  const enemyFaceLight = new THREE.PointLight(glowColor, 1.1, 7.0);
  enemyFaceLight.position.set(0, 0.20, 1.4);
  headGroup.add(enemyFaceLight);

  const neck = new THREE.Group();
  neck.position.set(0, 3.60, 0);
  bodyGroup.add(neck);

  const eyelids: THREE.Mesh[] = [];
  const eyebrows: THREE.Mesh[] = [];
  let eyebrowGroups: THREE.Group[] | undefined;
  let irisMeshes: THREE.Mesh[] | undefined;
  let mouthGroup: THREE.Group | undefined;
  let jawHinge: THREE.Group | undefined;
  let mouthLowerLip: THREE.Mesh | undefined;
  let mouthTeeth: THREE.Mesh | undefined;
  let neckMesh: THREE.Mesh | undefined;
  let monocleGroup: THREE.Group | undefined;
  let soulFlames: THREE.Mesh[] | undefined;
  let magmaFangs: THREE.Mesh[] | undefined;
  let magmaVent: THREE.Mesh | undefined;
  let visorGlow: THREE.Mesh | undefined;
  let visorCore: THREE.Mesh | undefined;

  let enemyTex: THREE.CanvasTexture | undefined;
  if (isDemon) {
    enemyTex = createMagmaArmorTexture();
  } else if (isLich) {
    enemyTex = createLichShroudTexture();
  } else if (isFrost) {
    enemyTex = createGlacialIceTexture();
  } else {
    enemyTex = createStylizedRobeTexture(primaryColor.getStyle(), accentColor.getStyle(), trimColor.getStyle());
  }

  const clothBump = createClothWeaveBumpTexture();

  const mainMat = new THREE.MeshStandardMaterial({
    map: enemyTex,
    bumpMap: isFrost ? undefined : clothBump,
    bumpScale: isDemon ? 0.01 : 0.018,
    color: isDemon || isLich || isFrost ? 0xdad5cc : primaryColor,
    roughness: isFrost ? 0.32 : 0.89,
    metalness: isDemon ? 0.25 : 0.05,
    side: THREE.DoubleSide
  });

  const darkArmorMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    bumpMap: clothBump,
    bumpScale: 0.012,
    roughness: 0.72,
    metalness: 0.42
  });

  const glowMat = new THREE.MeshStandardMaterial({
    color: glowColor,
    emissive: glowColor,
    emissiveIntensity: 0.72,
    roughness: 0.28
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: trimColor,
    metalness: 0.78,
    roughness: 0.34
  });

  if (isDemon) {
    // 👹 1. VOLCANIC DEMON LORD / PYROMANCER
    // Heavy muscular silhouette scaled cleanly to 1:7 stature
    const torsoGeo = new THREE.CylinderGeometry(0.70, 0.58, 1.55, 16);
    const torso = new THREE.Mesh(torsoGeo, darkArmorMat);
    torso.position.y = 2.86;
    torso.castShadow = true;
    bodyGroup.add(torso);

    const skirtGeo = new THREE.CylinderGeometry(0.58, 1.30, 2.15, 16, 1, true);
    robeMesh = new THREE.Mesh(skirtGeo, mainMat);
    robeMesh.position.y = 1.44;
    robeMesh.castShadow = true;
    bodyGroup.add(robeMesh);

    // Volcanic Spiked Pauldrons with Magma Vents
    [-0.86, 0.86].forEach((xOff) => {
      const p = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), darkArmorMat);
      p.position.set(xOff, 3.50, 0);
      bodyGroup.add(p);

      const vent = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), glowMat);
      vent.position.set(xOff, 3.78, 0);
      bodyGroup.add(vent);
    });

    // Spines along back (-Z)
    [-0.3, 0.2, 0.7].forEach((yOff) => {
      const spine = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.78, 6), darkArmorMat);
      spine.rotation.x = -1.2;
      spine.position.set(0, 2.65 + yOff, -0.56);
      bodyGroup.add(spine);
    });

    // Demonic Muscular Cervical Column & Spiked Basalt Gorget Neck
    neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.38, 0.44, 16), darkArmorMat);
    neckMesh.position.y = 0.16;
    neck.add(neckMesh);

    // Lateral Sternocleidomastoid Demonic Sinews
    [-1, 1].forEach((s) => {
      const sinew = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.42, 8), darkArmorMat);
      sinew.position.set(s * 0.16, 0.16, 0.06);
      sinew.rotation.z = -s * 0.25;
      neck.add(sinew);
    });

    // Spiked Basalt Gorget Collar
    const dGorget = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.06, 8, 20), darkArmorMat);
    dGorget.rotation.x = Math.PI / 2;
    dGorget.position.set(0, 0.02, 0);
    neck.add(dGorget);

    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const gSpike = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 5), darkArmorMat);
      gSpike.position.set(Math.cos(ang) * 0.38, 0.04, Math.sin(ang) * 0.38);
      gSpike.rotation.x = Math.sin(ang) * 0.4;
      gSpike.rotation.z = -Math.cos(ang) * 0.4;
      neck.add(gSpike);
    }

    // Incandescent Magma Vein running down front of throat
    const neckMagmaVein = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.38, 0.06), glowMat);
    neckMagmaVein.position.set(0, 0.16, 0.28);
    neck.add(neckMagmaVein);

    // Massive Curved Obsidian Demon Horns
    hornsGroup = new THREE.Group();
    [-1, 1].forEach((s) => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.26, 1.85, 8), darkArmorMat);
      horn.position.set(s * 0.75, 0.65, -0.2);
      horn.rotation.z = -s * 0.65;
      horn.rotation.x = -0.55;
      hornsGroup!.add(horn);

      const hornTipGlow = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 6), glowMat);
      hornTipGlow.position.set(s * 1.5, 1.8, -0.9);
      hornsGroup!.add(hornTipGlow);
    });
    headGroup.add(hornsGroup);

    // Demonic Sculpted Basalt Skull & Visage
    const demonSkull = new THREE.Mesh(new THREE.DodecahedronGeometry(0.58, 1), darkArmorMat);
    demonSkull.scale.set(1.0, 0.95, 1.15);
    demonSkull.castShadow = true;
    headGroup.add(demonSkull);

    // Sculpted Pointed Satyr/Gargoyle Demon Ears with Gold Piercings
    [-1, 1].forEach((s) => {
      const earGroup = new THREE.Group();
      earGroup.position.set(s * 0.52, 0.12, -0.06);
      earGroup.rotation.y = s * 0.42;
      earGroup.rotation.z = -s * 0.22;

      const demonEar = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.58, 6), darkArmorMat);
      demonEar.rotation.x = -0.32;
      earGroup.add(demonEar);

      const demonEarCup = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), glowMat);
      demonEarCup.scale.set(0.6, 1.1, 0.3);
      demonEarCup.position.set(0, 0.04, 0.04);
      earGroup.add(demonEarCup);

      const earring = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.015, 6, 12), trimMat);
      earring.position.set(0, -0.16, 0.02);
      earGroup.add(earring);

      headGroup.add(earGroup);
    });

    // Heavy Angled Basalt Brow Ridge giving fierce demonic scowl
    const browRidge = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.16, 0.32), darkArmorMat);
    browRidge.position.set(0, 0.22, 0.44);
    browRidge.rotation.x = 0.25;
    headGroup.add(browRidge);
    eyebrows.push(browRidge);

    // Molten Lava Fissure Cracks on Forehead & Temples
    [-0.2, 0, 0.2].forEach((xOff, i) => {
      const crack = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.28, 4), glowMat);
      crack.position.set(xOff, 0.32 + (i % 2) * 0.06, 0.48);
      crack.rotation.z = (i - 1) * 0.35;
      headGroup.add(crack);
    });

    // Predatory Demonic Snout & Flared Magma Nostrils
    const snoutGroup = new THREE.Group();
    snoutGroup.position.set(0, 0.04, 0.52);
    headGroup.add(snoutGroup);

    const snoutBridge = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.15), darkArmorMat);
    snoutBridge.rotation.x = -0.15;
    snoutGroup.add(snoutBridge);

    const snoutTip = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), darkArmorMat);
    snoutTip.scale.set(1.15, 0.8, 1.1);
    snoutTip.position.set(0, -0.04, 0.06);
    snoutGroup.add(snoutTip);

    [-1, 1].forEach((s) => {
      const nostril = new THREE.Mesh(
        new THREE.CylinderGeometry(0.024, 0.032, 0.04, 6),
        new THREE.MeshBasicMaterial({ color: 0x160202 })
      );
      nostril.position.set(s * 0.055, -0.06, 0.04);
      nostril.rotation.x = Math.PI / 2 + 0.3;
      snoutGroup.add(nostril);

      const nostrilEmber = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), glowMat);
      nostrilEmber.position.set(s * 0.055, -0.06, 0.05);
      snoutGroup.add(nostrilEmber);
    });

    // Demonic Articulated Mouth, Fangs, Tusks & Lower Mandible
    mouthGroup = new THREE.Group();
    mouthGroup.position.set(0, -0.16, 0.44);
    headGroup.add(mouthGroup);

    // Deep Dark Fiery Oral Cavity Interior
    const mouthInterior = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.18, 0.22),
      new THREE.MeshBasicMaterial({ color: 0x180303 })
    );
    mouthInterior.position.set(0, 0, -0.04);
    mouthGroup.add(mouthInterior);

    // Upper Predatory Fangs
    magmaFangs = [];
    [-0.14, -0.05, 0.05, 0.14].forEach((xOff) => {
      const fang = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.22, 5), darkArmorMat);
      fang.position.set(xOff, 0.02, 0.06);
      fang.rotation.x = Math.PI - 0.15;
      mouthGroup!.add(fang);
      magmaFangs!.push(fang);
    });

    // Articulated Lower Mandible on Jaw Hinge
    jawHinge = new THREE.Group();
    jawHinge.position.set(0, -0.04, -0.08);
    mouthGroup.add(jawHinge);

    const demonJaw = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.42), darkArmorMat);
    demonJaw.position.set(0, -0.10, 0.18);
    demonJaw.rotation.x = 0.12;
    jawHinge.add(demonJaw);

    magmaVent = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), glowMat);
    magmaVent.position.set(0, -0.12, 0.38);
    jawHinge.add(magmaVent);

    // Terrifying Upward Curved Tusks on Lower Jaw
    [-0.20, 0.20].forEach((xOff) => {
      const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.42, 6), glowMat);
      tusk.position.set(xOff, 0.04, 0.28);
      tusk.rotation.x = -0.35;
      tusk.rotation.z = -Math.sign(xOff) * 0.22;
      jawHinge!.add(tusk);
      magmaFangs!.push(tusk);
    });

    // Glowing Molten Magma Tongue
    const demonTongue = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), glowMat);
    demonTongue.scale.set(1.15, 0.42, 1.35);
    demonTongue.position.set(0, 0.02, 0.12);
    jawHinge.add(demonTongue);

    // Glowing Molten Slit Eyes with Fiery Eye Sockets
    [-0.22, 0.22].forEach((xOff) => {
      const eyeSocket = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.12), darkArmorMat);
      eyeSocket.position.set(xOff, 0.1, 0.48);
      eyeSocket.rotation.z = -Math.sign(xOff) * 0.25;
      headGroup.add(eyeSocket);

      const eye = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), glowMat);
      eye.scale.set(0.7, 1.25, 0.5);
      eye.position.set(xOff, 0.1, 0.54);
      headGroup.add(eye);
    });

    // Orbiting Magma Embers
    for (let i = 0; i < 4; i++) {
      const ember = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), glowMat);
      orbitals.push(ember);
      root.add(ember);
    }
  } else if (isLich) {
    // 💀 2. LICH KING XARDAS / NECROMANCER
    const skirtGeo = new THREE.CylinderGeometry(0.52, 1.24, 2.55, 16, 1, true);
    robeMesh = new THREE.Mesh(skirtGeo, mainMat);
    robeMesh.position.y = 1.62;
    robeMesh.castShadow = true;
    bodyGroup.add(robeMesh);

    // Exposed Skeletal Ribcage in Chest
    const ribMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 });
    [-0.25, 0.05, 0.35].forEach((yOff) => {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.055, 6, 16, Math.PI), ribMat);
      rib.position.set(0, 2.85 + yOff, 0.22);
      rib.rotation.x = Math.PI / 2;
      bodyGroup.add(rib);
    });

    // Pulsing Emerald Phylactery inside Ribcage
    const phylactery = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), glowMat);
    phylactery.position.set(0, 2.85, 0.18);
    bodyGroup.add(phylactery);

    const boneMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65 });
    const darkBoneMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });

    // 1. Skeletal Cervical Vertebral Column (C1-C7) & Rusted Iron Burial Torc Neck
    neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.44, 10), boneMat);
    neckMesh.position.y = 0.16;
    neck.add(neckMesh);

    // Anatomical Vertebral Rings & Spinous Processes
    for (let v = 0; v < 5; v++) {
      const vRing = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.035, 6, 14), boneMat);
      vRing.rotation.x = Math.PI / 2;
      vRing.position.set(0, 0.06 + v * 0.07, 0);
      neck.add(vRing);

      const spineProcess = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.08, 4), boneMat);
      spineProcess.position.set(0, 0.06 + v * 0.07, -0.16);
      spineProcess.rotation.x = -Math.PI / 2;
      neck.add(spineProcess);
    }

    // Rusted Iron Ancient Necromantic Torc Choker
    const torc = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.045, 6, 18), darkBoneMat);
    torc.rotation.x = Math.PI / 2;
    torc.position.set(0, 0.02, 0.01);
    neck.add(torc);

    const nTalisman = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), glowMat);
    nTalisman.position.set(0, 0.03, 0.30);
    neck.add(nTalisman);

    // 2. Anatomical Skeletal Skull Visage with Pale Corpse Flesh & Dark Braided Locks
    const paleSkinMat = new THREE.MeshPhysicalMaterial({
      color: 0xc2d1cc, // deathly pallor with greenish-grey tint
      roughness: 0.58,
      metalness: 0.04,
      clearcoat: 0.25
    });
    const darkHairMat = new THREE.MeshStandardMaterial({
      color: 0x090b0e, // raven dark hair
      roughness: 0.82
    });
    const darkIronRingMat = new THREE.MeshStandardMaterial({
      color: 0x475569, // weathered dark iron
      metalness: 0.85,
      roughness: 0.35
    });

    const { skullGroup } = createAnatomicalSkull(paleSkinMat, true);
    headGroup.add(skullGroup);

    // Dark Open Cowl with Draped Neck Collar
    const openNecroCowl = createAnatomicalOpenCowl(mainMat, trimMat);
    headGroup.add(openNecroCowl);

    // Dark Raven Norse Braided Beard System with Weathered Iron Rings
    const { beardGroup: necroBeard } = createNorseBeardSystem(darkHairMat, darkIronRingMat);
    headGroup.add(necroBeard);

    // Sculpted Bony Acoustic Meatus (Ear Canals) & Framing Shroud Drapes
    [-1, 1].forEach((s) => {
      const earGroup = new THREE.Group();
      earGroup.position.set(s * 0.44, 0.06, 0.02);

      const earCanal = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), darkBoneMat);
      earCanal.scale.set(0.5, 0.9, 0.8);
      earGroup.add(earCanal);

      const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.14, 0.55, 6), mainMat);
      shroud.position.set(0, -0.18, -0.04);
      shroud.rotation.z = -s * 0.18;
      earGroup.add(shroud);

      if (s === -1) {
        // Dangling Bone Runic Talisman Earring
        const bEarring = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.20, 5), boneMat);
        bEarring.position.set(0, -0.16, 0.02);
        bEarring.rotation.x = Math.PI;
        earGroup.add(bEarring);
      }
      headGroup.add(earGroup);
    });

    // Chiselled Zygomatic Cheekbone Arches
    [-0.34, 0.34].forEach((xOff) => {
      const cheekArch = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.05, 6, 12, Math.PI * 0.8), boneMat);
      cheekArch.position.set(xOff, -0.06, 0.32);
      cheekArch.rotation.y = Math.sign(xOff) * 0.4;
      headGroup.add(cheekArch);
    });

    // Inverted Triangular Pyriform Nasal Aperture with Bone Septum
    const nasalGroup = new THREE.Group();
    nasalGroup.position.set(0, -0.04, 0.52);
    headGroup.add(nasalGroup);

    const nasalCleft = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 3), darkBoneMat);
    nasalCleft.rotation.x = -Math.PI * 0.5;
    nasalCleft.rotation.z = Math.PI;
    nasalGroup.add(nasalCleft);

    const septum = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.14, 0.06), boneMat);
    septum.position.set(0, 0, 0.01);
    nasalGroup.add(septum);

    // 3. Articulated Skeletal Mouth, Dental Arches & Jaw Hinge
    mouthGroup = new THREE.Group();
    mouthGroup.position.set(0, -0.18, 0.40);
    headGroup.add(mouthGroup);

    // Deep Dark Hollow Oral Cavity
    const oralHollow = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.18, 0.24),
      new THREE.MeshBasicMaterial({ color: 0x0f172a })
    );
    oralHollow.position.set(0, 0, -0.06);
    mouthGroup.add(oralHollow);

    // Exposed Maxilla & Upper Teeth Row (Individual carved bone teeth)
    const upperJaw = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.34), boneMat);
    upperJaw.position.set(0, 0.03, 0.02);
    mouthGroup.add(upperJaw);

    for (let t = -3; t <= 3; t++) {
      if (t === 0) continue;
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.08, 0.04), boneMat);
      tooth.position.set(t * 0.05, -0.04, 0.14);
      mouthGroup.add(tooth);
    }

    // Articulated Lower Mandible with Lower Bone Teeth on Jaw Hinge
    jawHinge = new THREE.Group();
    jawHinge.position.set(0, -0.06, -0.10);
    mouthGroup.add(jawHinge);

    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.38), boneMat);
    jaw.position.set(0, -0.12, 0.14);
    jaw.rotation.x = 0.15;
    jawHinge.add(jaw);

    for (let t = -2.5; t <= 2.5; t++) {
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.07, 0.04), boneMat);
      tooth.position.set(t * 0.05, -0.02, 0.22);
      jawHinge.add(tooth);
    }

    // Interior Oral Soul Flame Ember (Glows and pulses when casting)
    const innerSoulEmber = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), glowMat);
    innerSoulEmber.position.set(0, -0.02, 0.08);
    jawHinge.add(innerSoulEmber);

    // Deep Hollow Black Orbital Sockets with Dual-Layer Ethereal Soul Flames
    soulFlames = [];
    [-0.18, 0.18].forEach((xOff) => {
      const socket = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), darkBoneMat);
      socket.position.set(xOff, 0.08, 0.42);
      headGroup.add(socket);

      // Outer ethereal green soul flame wisp
      const flameWisp = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), glowMat);
      flameWisp.scale.set(0.8, 1.4, 0.7);
      flameWisp.position.set(xOff, 0.09, 0.48);
      headGroup.add(flameWisp);
      soulFlames!.push(flameWisp);

      // Inner white-hot soul spark core
      const sparkCore = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      sparkCore.position.set(xOff, 0.09, 0.51);
      headGroup.add(sparkCore);
    });

    // Spiked Necromancer Crown with Embedded Soul Gems
    crownGroup = new THREE.Group();
    crownGroup.position.set(0, 0.35, 0);
    const cRing = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.07, 6, 18), trimMat);
    cRing.rotation.x = Math.PI / 2;
    crownGroup.add(cRing);
    for (let i = 0; i < 5; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.75, 6), trimMat);
      const ang = (i / 5) * Math.PI;
      spike.position.set(Math.cos(ang) * 0.65, 0.38, Math.sin(ang) * 0.65);
      crownGroup.add(spike);

      const crownGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), glowMat);
      crownGem.position.set(Math.cos(ang) * 0.65, 0.2, Math.sin(ang) * 0.65);
      crownGroup.add(crownGem);
    }
    headGroup.add(crownGroup);

    // Orbiting Soul Wisps
    for (let i = 0; i < 3; i++) {
      const wisp = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), glowMat);
      orbitals.push(wisp);
      root.add(wisp);
    }
  } else if (isFrost) {
    // ❄️ 3. FROST TITAN / CRYOMANCER
    const torsoGeo = new THREE.CylinderGeometry(0.62, 0.56, 1.35, 8);
    const torso = new THREE.Mesh(torsoGeo, mainMat);
    torso.position.y = 2.95;
    torso.castShadow = true;
    bodyGroup.add(torso);

    const skirtGeo = new THREE.CylinderGeometry(0.56, 1.30, 2.15, 8, 1, true);
    robeMesh = new THREE.Mesh(skirtGeo, mainMat);
    robeMesh.position.y = 1.44;
    robeMesh.castShadow = true;
    bodyGroup.add(robeMesh);

    // Giant Glacial Boulders on Shoulders
    [-0.86, 0.86].forEach((xOff) => {
      const shard = new THREE.Mesh(new THREE.ConeGeometry(0.40, 1.18, 5), mainMat);
      shard.position.set(xOff, 3.52, 0);
      shard.rotation.z = -Math.sign(xOff) * 0.55;
      bodyGroup.add(shard);
    });

    // 1. Glacial Crystalline Ice Column Neck & Frost Rime Torc
    neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.44, 8), mainMat);
    neckMesh.position.y = 0.16;
    neck.add(neckMesh);

    const frostTorc = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.06, 6, 14), mainMat);
    frostTorc.rotation.x = Math.PI / 2;
    frostTorc.position.set(0, 0.02, 0);
    neck.add(frostTorc);

    for (let s = 0; s < 6; s++) {
      const ang = (s / 6) * Math.PI * 2;
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.20, 4), glowMat);
      sp.position.set(Math.cos(ang) * 0.38, 0.04, Math.sin(ang) * 0.38);
      sp.rotation.x = Math.sin(ang) * 0.4;
      sp.rotation.z = -Math.cos(ang) * 0.4;
      neck.add(sp);
    }

    // 2. Crystalline Glacial Ice Head with Faceted Chiselled Cuts
    const headMesh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.58, 0), mainMat);
    headMesh.scale.set(0.92, 1.0, 1.08);
    headMesh.castShadow = true;
    headGroup.add(headMesh);

    // Chiseled Glacial Ice Pointed Ears with Cyan Frost Tips
    [-1, 1].forEach((s) => {
      const earGroup = new THREE.Group();
      earGroup.position.set(s * 0.50, 0.10, -0.02);
      earGroup.rotation.y = s * 0.35;
      earGroup.rotation.z = -s * 0.28;

      const earCone = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.52, 4), mainMat);
      earCone.rotation.x = -0.35;
      earGroup.add(earCone);

      const frostTip = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.22, 4), glowMat);
      frostTip.position.set(0, 0.20, 0.08);
      frostTip.rotation.x = -0.35;
      earGroup.add(frostTip);

      headGroup.add(earGroup);
    });

    // Glacial Ice Brow Ridge Overhang
    const iceBrow = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.16, 0.32), mainMat);
    iceBrow.position.set(0, 0.24, 0.42);
    iceBrow.rotation.x = 0.22;
    headGroup.add(iceBrow);
    eyebrows.push(iceBrow);

    // Faceted Glacial Ice Nose Bridge & Diamond Tip
    const iceNose = new THREE.Group();
    iceNose.position.set(0, 0.03, 0.52);
    headGroup.add(iceNose);

    const bridge = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.26, 4), mainMat);
    bridge.rotation.x = -0.22;
    iceNose.add(bridge);

    const tipDiamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), glowMat);
    tipDiamond.position.set(0, -0.08, 0.04);
    iceNose.add(tipDiamond);

    // 3. Articulated Glacial Mouth, Icicle Teeth & Lower Ice Jaw Hinge
    mouthGroup = new THREE.Group();
    mouthGroup.position.set(0, -0.16, 0.44);
    headGroup.add(mouthGroup);

    // Translucent Frost Upper Lip & Icicle Fangs
    const uLip = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.038, 0.07), glowMat);
    uLip.position.set(0, 0.02, 0.04);
    mouthGroup.add(uLip);

    [-0.08, -0.02, 0.04, 0.09].forEach((xOff) => {
      const fang = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.11, 4), glowMat);
      fang.position.set(xOff, -0.01, 0.05);
      fang.rotation.x = Math.PI - 0.1;
      mouthGroup!.add(fang);
    });

    jawHinge = new THREE.Group();
    jawHinge.position.set(0, -0.04, -0.08);
    mouthGroup.add(jawHinge);

    const iceJaw = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.65, 5), mainMat);
    iceJaw.position.set(0, -0.26, 0.20);
    iceJaw.rotation.x = Math.PI - 0.25;
    jawHinge.add(iceJaw);

    const lLip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.038, 0.07), glowMat);
    lLip.position.set(0, -0.02, 0.12);
    jawHinge.add(lLip);

    // Multi-Tiered Jagged Icicle Beard (5 faceted crystal stalactites attached to jawHinge)
    const icicleLengths = [1.2, 1.55, 1.35, 1.05, 0.85];
    const icicleOffsets = [-0.28, -0.12, 0.05, 0.22, -0.02];
    icicleLengths.forEach((iLen, idx) => {
      const icicle = new THREE.Mesh(new THREE.ConeGeometry(0.12, iLen, 5), mainMat);
      icicle.position.set(icicleOffsets[idx], -0.25 - iLen * 0.38, 0.30 + (idx % 2) * 0.06);
      icicle.rotation.x = 0.12;
      icicle.rotation.z = (idx - 2) * 0.12;
      jawHinge!.add(icicle);
    });

    // Deep Frozen Sapphire Crystal Eyes with Diamond Pupils
    [-0.2, 0.2].forEach((xOff) => {
      const eyeSocket = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.1), mainMat);
      eyeSocket.position.set(xOff, 0.11, 0.48);
      headGroup.add(eyeSocket);

      const eye = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), glowMat);
      eye.position.set(xOff, 0.11, 0.52);
      eye.scale.set(1.1, 0.8, 0.6);
      headGroup.add(eye);

      const frostCore = new THREE.Mesh(
        new THREE.SphereGeometry(0.045, 6, 6),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      frostCore.position.set(xOff, 0.11, 0.55);
      headGroup.add(frostCore);
    });

    // Glacial Crown of Ice Stalagmites
    crownGroup = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.95, 5), glowMat);
      const ang = (i / 6) * Math.PI * 2;
      spike.position.set(Math.cos(ang) * 0.55, 0.55, Math.sin(ang) * 0.55);
      crownGroup.add(spike);
    }
    headGroup.add(crownGroup);

    // 4 Floating Orbiting Ice Shards
    for (let i = 0; i < 4; i++) {
      const shard = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.75, 4), glowMat);
      orbitals.push(shard);
      root.add(shard);
    }
  } else if (isStorm) {
    // ⚡ 4. STORM ARCHMAGE ANTALOR
    const stormChest = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.52, 1.28, 20), mainMat);
    stormChest.position.y = 2.98;
    stormChest.castShadow = true;
    bodyGroup.add(stormChest);

    const skirtGeo = new THREE.CylinderGeometry(0.54, 1.20, 2.15, 20, 1, true);
    robeMesh = new THREE.Mesh(skirtGeo, mainMat);
    robeMesh.position.y = 1.42;
    robeMesh.castShadow = true;
    bodyGroup.add(robeMesh);


    // 1. Noble Archmage Cervical Neck Column & Storm Runic Choker
    neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.31, 0.44, 18), darkArmorMat);
    neckMesh.position.y = 0.16;
    neck.add(neckMesh);

    // Left & Right SCM Muscle Ridges
    [-1, 1].forEach((s) => {
      const scm = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.40, 8), darkArmorMat);
      scm.position.set(s * 0.11, 0.16, 0.08);
      scm.rotation.z = -s * 0.22;
      scm.rotation.x = -0.16;
      neck.add(scm);
    });

    const sChoker = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.045, 8, 24), trimMat);
    sChoker.rotation.x = Math.PI / 2 + 0.06;
    sChoker.position.set(0, 0.02, 0.01);
    neck.add(sChoker);

    const sBrooch = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), trimMat);
    sBrooch.position.set(0, 0.04, 0.32);
    neck.add(sBrooch);

    const sGem = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), glowMat);
    sGem.position.set(0, 0.04, 0.38);
    neck.add(sGem);

    // 2. Noble Anatomical Archmage Cranium & Open Cowl
    const { skullGroup: sSkull } = createAnatomicalSkull(darkArmorMat, false);
    headGroup.add(sSkull);

    const stormCowl = createAnatomicalOpenCowl(mainMat, trimMat);
    headGroup.add(stormCowl);

    // Sculpted Pointed High-Elf Sorcerer Ears
    [-1, 1].forEach((s) => {
      const earGroup = new THREE.Group();
      earGroup.position.set(s * 0.49, 0.05, 0.02);
      earGroup.rotation.y = s * 0.38;
      earGroup.rotation.z = -s * 0.15;

      const earCup = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), darkArmorMat);
      earCup.scale.set(0.65, 1.15, 0.35);
      earGroup.add(earCup);

      const helix = new THREE.Mesh(
        new THREE.TorusGeometry(0.13, 0.038, 8, 20, Math.PI * 1.22),
        darkArmorMat
      );
      earGroup.add(helix);

      const lobule = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), darkArmorMat);
      lobule.scale.set(0.85, 1.1, 0.7);
      lobule.position.set(0, -0.13, 0.02);
      earGroup.add(lobule);

      // Gold Runic Ear Cuff
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.016, 6, 12), trimMat);
      cuff.position.set(0, 0.05, 0.02);
      earGroup.add(cuff);

      if (s === -1) {
        // Dangling Lightning Sapphire Charm Earring
        const earring = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.016, 6, 14), trimMat);
        earring.position.set(0, -0.15, 0.02);
        earGroup.add(earring);

        const charm = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), glowMat);
        charm.position.set(0, -0.23, 0.02);
        earGroup.add(charm);
      }
      headGroup.add(earGroup);
    });

    // Glowing Lightning Runes on Temples & Cheek
    const runeMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    [-0.38, 0.38].forEach((xOff) => {
      const lRune = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.02), runeMat);
      lRune.position.set(xOff, 0.14, 0.44);
      lRune.rotation.z = Math.sign(xOff) * 0.45;
      headGroup.add(lRune);
    });

    // Noble Sculpted Anime Nose
    const noseGroup = new THREE.Group();
    noseGroup.position.set(0, 0.02, 0.50);
    headGroup.add(noseGroup);

    const noseBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.048, 0.22, 8), darkArmorMat);
    noseBridge.position.set(0, 0.08, 0.01);
    noseBridge.rotation.x = -0.15;
    noseGroup.add(noseBridge);

    const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), darkArmorMat);
    noseTip.scale.set(0.95, 0.82, 1.15);
    noseTip.position.set(0, 0, 0.035);
    noseGroup.add(noseTip);

    [-1, 1].forEach((s) => {
      const alar = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 6), darkArmorMat);
      alar.position.set(s * 0.048, -0.018, 0.015);
      noseGroup.add(alar);

      const nostril = new THREE.Mesh(
        new THREE.CylinderGeometry(0.016, 0.020, 0.03, 6),
        new THREE.MeshBasicMaterial({ color: 0x0f172a })
      );
      nostril.position.set(s * 0.030, -0.030, 0.018);
      nostril.rotation.x = Math.PI / 2 + 0.35;
      noseGroup.add(nostril);
    });

    // 3. Articulated Noble Mouth, Teeth Arches, Jaw Hinge & Silver Mustache
    mouthGroup = new THREE.Group();
    mouthGroup.position.set(0, -0.145, 0.48);
    headGroup.add(mouthGroup);

    const stormLipMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.4 });

    const uTubercle = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), stormLipMat);
    uTubercle.position.set(0, 0.012, 0.012);
    mouthGroup.add(uTubercle);

    [-1, 1].forEach((s) => {
      const uHalf = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.07, 8), stormLipMat);
      uHalf.rotation.z = Math.PI / 2 + s * 0.18;
      uHalf.position.set(s * 0.035, 0.012, 0.008);
      mouthGroup!.add(uHalf);
    });

    mouthTeeth = new THREE.Mesh(
      new THREE.BoxGeometry(0.10, 0.022, 0.03),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.15 })
    );
    mouthTeeth.position.set(0, 0.010, -0.008);
    mouthGroup.add(mouthTeeth);

    jawHinge = new THREE.Group();
    jawHinge.position.set(0, 0, -0.02);
    mouthGroup.add(jawHinge);

    const mouthTeethLower = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.018, 0.025),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.18 })
    );
    mouthTeethLower.position.set(0, -0.014, 0.010);
    jawHinge.add(mouthTeethLower);

    mouthLowerLip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.028, 0.12, 8),
      stormLipMat
    );
    mouthLowerLip.rotation.z = Math.PI / 2;
    mouthLowerLip.position.set(0, -0.020, 0.020);
    jawHinge.add(mouthLowerLip);

    // Sweeping Silver Mustache Framing Lips & Pointed Goatee
    [-1, 1].forEach((s) => {
      const stache = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 6, 14, Math.PI * 0.55), trimMat);
      stache.position.set(s * 0.10, -0.06, 0.49);
      stache.rotation.z = s * (Math.PI * 0.72);
      stache.rotation.x = -0.15;
      stache.rotation.y = s * 0.25;
      headGroup.add(stache);
    });

    const goatee = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 8), trimMat);
    goatee.position.set(0, -0.42, 0.30);
    goatee.rotation.x = Math.PI - 0.18;
    headGroup.add(goatee);

    // 4. Expressive Storm Eyes with Rotating Eyelids & Dynamic Eyebrows
    const stormEyes = addWizardEyes(
      headGroup,
      0.19,
      0.12,
      0.49,
      0.105,
      glowColor,
      trimMat,
      darkArmorMat.color.getHex()
    );
    eyelids.push(...stormEyes.eyelids);
    eyebrows.push(...stormEyes.eyebrows);
    eyebrowGroups = stormEyes.eyebrowGroups;
    irisMeshes = stormEyes.irisMeshes;

    // Floating Arcane Monocle / Targeting Focus Lens over Left Eye
    monocleGroup = new THREE.Group();
    monocleGroup.position.set(-0.19, 0.12, 0.57);
    headGroup.add(monocleGroup);

    const mFrame = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 6, 20), trimMat);
    monocleGroup.add(mFrame);

    const mLens = new THREE.Mesh(
      new THREE.RingGeometry(0.04, 0.13, 16),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.75, side: THREE.DoubleSide })
    );
    monocleGroup.add(mLens);

    // Astrological Gyroscope Halo behind head (-Z)
    haloGroup = new THREE.Group();
    haloGroup.position.set(0, 0.1, -0.4);
    [-0.05, 0, 0.05].forEach((zOff, i) => {
      const rRing = new THREE.Mesh(new THREE.TorusGeometry(0.9 + i * 0.25, 0.045, 6, 24), trimMat);
      rRing.position.z = zOff;
      haloGroup!.add(rRing);
    });
    headGroup.add(haloGroup);

    // Orbiting Celestial Orbs
    for (let i = 0; i < 3; i++) {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), glowMat);
      orbitals.push(orb);
      root.add(orb);
    }
  } else {
    // 🌑 5. DARK ASSASSIN / SHADOW MAGE
    const shadowChest = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.48, 1.28, 16), mainMat);
    shadowChest.position.y = 2.98;
    shadowChest.castShadow = true;
    bodyGroup.add(shadowChest);

    const skirtGeo = new THREE.CylinderGeometry(0.50, 1.16, 2.15, 16, 1, true);
    robeMesh = new THREE.Mesh(skirtGeo, mainMat);
    robeMesh.position.y = 1.42;
    robeMesh.castShadow = true;
    bodyGroup.add(robeMesh);

    // 1. Tactical Stealth Neck Gaiter & Armored Gorget
    neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.44, 18), darkArmorMat);
    neckMesh.position.y = 0.16;
    neck.add(neckMesh);

    [-1, 1].forEach((s) => {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.04), mainMat);
      plate.position.set(s * 0.14, 0.16, 0.08);
      plate.rotation.y = -s * 0.35;
      neck.add(plate);
    });

    const gorget = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 8, 24), trimMat);
    gorget.rotation.x = Math.PI / 2;
    gorget.position.set(0, 0.02, 0);
    neck.add(gorget);

    // 2. Stealth Cowl Hood framing face
    const cowl = new THREE.Mesh(new THREE.SphereGeometry(0.6, 20, 20), darkArmorMat);
    cowl.castShadow = true;
    headGroup.add(cowl);

    // Ergonomic Ninja Cowl Ear Covers with Tactical Acoustic Audio Sensors
    [-1, 1].forEach((s) => {
      const earGroup = new THREE.Group();
      earGroup.position.set(s * 0.48, 0.06, 0.02);
      earGroup.rotation.y = s * 0.35;

      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.06, 12), darkArmorMat);
      pod.rotation.z = Math.PI / 2;
      earGroup.add(pod);

      const sensorDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.07, 12), trimMat);
      sensorDisc.rotation.z = Math.PI / 2;
      earGroup.add(sensorDisc);

      const diode = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), glowMat);
      diode.position.set(s * 0.045, 0, 0);
      earGroup.add(diode);

      headGroup.add(earGroup);
    });

    // 3. Chiseled Tactical Facemask Nasal Ridge
    const nRidge = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.20, 0.12), darkArmorMat);
    nRidge.position.set(0, 0.02, 0.52);
    nRidge.rotation.x = -0.22;
    headGroup.add(nRidge);

    // 4. Articulated Respirator Mask, Speech Vocoder & Jaw Hinge
    mouthGroup = new THREE.Group();
    mouthGroup.position.set(0, -0.15, 0.40);
    headGroup.add(mouthGroup);

    jawHinge = new THREE.Group();
    jawHinge.position.set(0, 0, -0.06);
    mouthGroup.add(jawHinge);

    const maskLower = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.36, 0.38), darkArmorMat);
    maskLower.position.set(0, 0, 0.14);
    maskLower.rotation.x = 0.12;
    jawHinge.add(maskLower);

    // Metallic Respirator Exhaust Grill Slots on Jaw
    [-0.12, 0, 0.12].forEach((xOff) => {
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.05), trimMat);
      slot.position.set(xOff, -0.02, 0.32);
      jawHinge!.add(slot);
    });

    // Tactical Speech Vocoder Diode that pulses when casting
    const vocoder = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), glowMat);
    vocoder.position.set(0, -0.02, 0.34);
    jawHinge.add(vocoder);

    // 5. Glowing Razor-Thin Optical Slit Visor with Center Optics Glint
    const visorRim = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.09, 0.14), darkArmorMat);
    visorRim.position.set(0, 0.1, 0.5);
    headGroup.add(visorRim);

    visorGlow = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.05, 0.06), glowMat);
    visorGlow.position.set(0, 0.1, 0.54);
    headGroup.add(visorGlow);

    visorCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.04, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    visorCore.position.set(0, 0.1, 0.56);
    headGroup.add(visorCore);

    // Dual Shadow Ninja Scarf Ends trailing behind head
    [-0.14, 0.14].forEach((xOff, i) => {
      const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.25, 0.03), darkArmorMat);
      scarf.position.set(xOff, -0.3, -0.55);
      scarf.rotation.x = 0.35;
      scarf.rotation.z = (i === 0 ? -0.15 : 0.15);
      headGroup.add(scarf);
    });
  }

  headGroup.position.set(0, 4.04, 0);
  headGroup.scale.setScalar(isDemon || isFrost ? 0.72 : 0.65);
  bodyGroup.add(headGroup);

  // ----------------------------------------------------
  // Enemy Flowing Royal Mantle (Curved 3D Cloak, NO Apron!)
  // ----------------------------------------------------
  const mantleGroup = new THREE.Group();
  mantleGroup.position.set(0, 3.60, -0.20);
  bodyGroup.add(mantleGroup);

  const capeGeo = createCloakGeometry();
  const capeMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    bumpMap: clothBump,
    bumpScale: 0.02,
    roughness: 0.90,
    metalness: 0.04,
    side: THREE.DoubleSide
  });
  capeMesh = new THREE.Mesh(capeGeo, capeMat);
  capeMesh.castShadow = true;
  mantleGroup.add(capeMesh);

  // Cache base Z and X coordinates for wave simulation
  const eCapePosAttr = capeGeo.attributes.position;
  const eOrigZ = new Float32Array(eCapePosAttr.count);
  const eOrigX = new Float32Array(eCapePosAttr.count);
  for (let i = 0; i < eCapePosAttr.count; i++) {
    eOrigZ[i] = eCapePosAttr.getZ(i);
    eOrigX[i] = eCapePosAttr.getX(i);
  }
  (capeGeo as any).origZ = eOrigZ;
  (capeGeo as any).origX = eOrigX;

  // ----------------------------------------------------
  // Enemy Articulated Arms (Shoulder -> UpperArm -> Elbow -> Forearm -> Wrist -> Hand & Fingers)
  // ----------------------------------------------------
  const isHumanMage = !isDemon && !isLich && !isFrost && !isSkeletonLord;
  const enemySkinMat = isHumanMage
    ? new THREE.MeshStandardMaterial({
        color: parseColor(colors?.skin1 || '#efc6a8', 0xefc6a8),
        roughness: 0.74,
        metalness: 0.02
      })
    : darkArmorMat;

  const leftArmRig = createArticulatedArm(-1, mainMat, trimMat, enemySkinMat, false, isHumanMage);
  const rightArmRig = createArticulatedArm(1, mainMat, trimMat, enemySkinMat, true, isHumanMage);
  bodyGroup.add(leftArmRig.shoulderGroup);
  bodyGroup.add(rightArmRig.shoulderGroup);

  leftArm = leftArmRig.shoulderGroup;
  rightArm = rightArmRig.shoulderGroup;

  // ----------------------------------------------------
  // Enemy Articulated Legs (Hip -> Thigh -> Knee -> Shin/Calf -> Ankle -> Foot)
  // ----------------------------------------------------
  const leftLegRig = createArticulatedLeg(-1, mainMat, darkArmorMat, trimMat);
  const rightLegRig = createArticulatedLeg(1, mainMat, darkArmorMat, trimMat);
  bodyGroup.add(leftLegRig.hipGroup);
  bodyGroup.add(rightLegRig.hipGroup);

  leftLeg = leftLegRig.thighGroup;
  rightLeg = rightLegRig.thighGroup;

  // ----------------------------------------------------
  // Enemy Weapon (Held Cleanly in Right Hand)
  // ----------------------------------------------------
  const staffGroup = new THREE.Group();
  rightArmRig.handGroup.add(staffGroup);
  staffGroup.position.set(0, -0.10, 0.03);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.085, 4.0, 12), darkArmorMat);
  shaft.castShadow = true;
  staffGroup.add(shaft);

  // Staff Head Finial
  const staffRings: THREE.Mesh[] = [];
  let gemMesh: THREE.Mesh;
  if (isLich) {
    // Scythe / Skull staff
    const blade = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.12, 6, 16, Math.PI), trimMat);
    blade.position.set(-0.3, 1.85, 0);
    blade.rotation.z = -Math.PI / 4;
    staffGroup.add(blade);
    gemMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), glowMat);
  } else if (isDemon) {
    // Spiked Demon Brand / Mace
    const mace = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), darkArmorMat);
    mace.position.y = 1.85;
    staffGroup.add(mace);
    gemMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), glowMat);
  } else {
    const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.09, 8, 20, Math.PI * 1.5), trimMat);
    crescent.position.y = 1.85;
    crescent.rotation.y = Math.PI / 2;
    staffGroup.add(crescent);
    gemMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), glowMat);
  }
  gemMesh.position.y = 1.85;
  staffGroup.add(gemMesh);

  let staffLight: THREE.PointLight | undefined;

  const staffGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createRadialGlowTexture(),
      color: glowColor,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  staffGlow.position.y = 1.85;
  staffGlow.scale.set(3.4, 3.4, 1);
  staffGroup.add(staffGlow);

  // Hat (if not Lich/Demon with horns)
  const hatGroup = new THREE.Group();
  hatGroup.position.set(0, 0.44, 0);
  headGroup.add(hatGroup);
  let hatTip = new THREE.Mesh(new THREE.SphereGeometry(0.10, 6, 6), trimMat);

  if (!isDemon && !isLich) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.72, 1.85, 16), mainMat);
    cone.position.set(0, 0.96, -0.14);
    cone.rotation.x = -0.22;
    hatGroup.add(cone);
    hatTip.position.set(0, 1.88, -0.44);
    hatGroup.add(hatTip);
  }

  // Enemy Shield
  const shieldGeo = new THREE.SphereGeometry(3.0, 24, 20);
  const shieldMat = new THREE.MeshPhysicalMaterial({
    color: glowColor,
    emissive: glowColor,
    emissiveIntensity: 0.8,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
  shieldMesh.position.y = 2.0;
  root.add(shieldMesh);

  const shieldWire = new THREE.Mesh(
    new THREE.IcosahedronGeometry(3.02, 1),
    new THREE.MeshBasicMaterial({ color: glowColor, wireframe: true, transparent: true, opacity: 0 })
  );
  shieldWire.position.y = 2.0;
  root.add(shieldWire);

  const parryWave = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.6, 24), new THREE.MeshBasicMaterial({ color: trimColor, transparent: true, opacity: 0 }));
  parryWave.position.y = 2.0;
  root.add(parryWave);

  // Doctor Strange Tao / Eldritch Casting Mandala for Enemy
  const castingMandala = createCastingMandala(glowColor);
  castingMandala.position.set(0, 3.45, 0.28);
  staffGroup.add(castingMandala);

  const signature = getEnemyRigSignature(enemyType, isBoss, name, colors);

  return {
    root,
    bodyGroup,
    headGroup,
    robeMesh,
    capeMesh,
    mantleGroup,
    hatGroup,
    hatTip,
    staffGroup,
    staffGem: gemMesh,
    staffLight,
    staffGlow,
    staffRings,
    shieldMesh,
    shieldWire,
    parryWave,
    magicCircle,
    castingMandala,
    contactShadow,
    leftShoulder: leftArmRig.shoulderGroup,
    rightShoulder: rightArmRig.shoulderGroup,
    leftUpperArm: leftArmRig.upperArmGroup,
    rightUpperArm: rightArmRig.upperArmGroup,
    leftElbow: leftArmRig.elbowGroup,
    rightElbow: rightArmRig.elbowGroup,
    leftArm,
    rightArm,
    leftForearm: leftArmRig.forearmGroup,
    rightForearm: rightArmRig.forearmGroup,
    leftWrist: leftArmRig.wristGroup,
    rightWrist: rightArmRig.wristGroup,
    leftHand: leftArmRig.handGroup,
    rightHand: rightArmRig.handGroup,
    leftFingers: leftArmRig.fingers,
    rightFingers: rightArmRig.fingers,
    leftHip: leftLegRig.hipGroup,
    rightHip: rightLegRig.hipGroup,
    leftThigh: leftLegRig.thighGroup,
    rightThigh: rightLegRig.thighGroup,
    leftKnee: leftLegRig.kneeGroup,
    rightKnee: rightLegRig.kneeGroup,
    leftLeg,
    rightLeg,
    leftCalf: leftLegRig.shinGroup,
    rightCalf: rightLegRig.shinGroup,
    leftAnkle: leftLegRig.ankleGroup,
    rightAnkle: rightLegRig.ankleGroup,
    leftFoot: leftLegRig.footGroup,
    rightFoot: rightLegRig.footGroup,
    neck,
    neckMesh,
    mouthGroup,
    jawHinge,
    mouthLowerLip,
    mouthTeeth,
    eyelids,
    eyebrows,
    eyebrowGroups,
    irisMeshes,
    hornsGroup,
    crownGroup,
    orbitals,
    haloGroup,
    monocleGroup,
    soulFlames,
    magmaFangs,
    magmaVent,
    visorGlow,
    visorCore,
    isPlayer: false,
    isBoss,
    enemyType,
    signature,
    blinkTimer: Math.random() * 120 + 60,
    walkCycle: 0,
    moveBlend: 0,
    bodyLean: 0,
    castDuration: 22
  };
}

// ----------------------------------------------------
// 3D Companion Pets (Baby Dragon, Mystic Owl, Forest Spirit, Crystal Golem)
// All facing True Forward (+Z)
// ----------------------------------------------------
export function createCompanionPetRig(petType: string, level = 1): PetRig {
  const root = new THREE.Group();
  const scale = 0.9 + Math.min(3, level) * 0.16;
  root.scale.set(scale, scale, scale);

  const wings: THREE.Mesh[] = [];
  let tail: THREE.Object3D | undefined;
  let flame: THREE.Mesh | undefined;
  let flameLight: THREE.PointLight | undefined;
  const orbitals: THREE.Object3D[] = [];

  if (petType === 'dragon') {
    // 🐉 Baby Dragon (Wyvern): Facing forward (+Z), flapping wings, tail with living flame!
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: 0xf97316,
      emissive: 0xc2410c,
      emissiveIntensity: 0.45,
      roughness: 0.28,
      metalness: 0.15,
      clearcoat: 0.85
    });
    const bellyMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.5 });
    const hornMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7, roughness: 0.2 });

    // Body
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.68, 20, 20), bodyMat);
    body.scale.set(0.92, 0.92, 1.15);
    root.add(body);

    // Golden Segmented Belly Plates (+Z face)
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 16), bellyMat);
    belly.position.set(0, -0.16, 0.2);
    belly.scale.set(0.75, 0.75, 0.85);
    root.add(belly);

    // Cute Dragon Head & Snout (Facing +Z)
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.52, 18, 18), bodyMat);
    head.position.set(0, 0.38, 0.58);
    root.add(head);

    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.48, 12), bodyMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 0.28, 0.88);
    root.add(snout);

    // Expressive Dragon Eyes with matching orange eyelids
    addWizardEyes(head, 0.23, 0.14, 0.4, 0.13, new THREE.Color(0xfacc15), undefined, 0xf97316);

    // Curved Horns (Slanted back -Z)
    [-1, 1].forEach((s) => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.58, 8), hornMat);
      horn.position.set(s * 0.3, 0.48, -0.16);
      horn.rotation.x = -0.45;
      horn.rotation.z = s * 0.35;
      head.add(horn);
    });

    // Articulated Dragon Wings (Left/Right along X)
    [-1, 1].forEach((s) => {
      const wingGeo = new THREE.ConeGeometry(0.42, 1.7, 4);
      const wing = new THREE.Mesh(wingGeo, bodyMat);
      wing.position.set(s * 0.68, 0.32, -0.1);
      wing.rotation.z = s * 1.1;
      root.add(wing);
      wings.push(wing);
    });

    // Curled Tail with Flame Tip (Behind on -Z)
    const tailGroup = new THREE.Group();
    tailGroup.position.set(0, 0, -0.68);
    const tailSeg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.24, 1.15, 8), bodyMat);
    tailSeg.rotation.x = -1.1;
    tailSeg.position.set(0, 0.26, -0.48);
    tailGroup.add(tailSeg);

    // Flickering Flame at tip of tail
    const flameGeo = new THREE.OctahedronGeometry(0.24, 0);
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.set(0, 0.58, -0.98);
    tailGroup.add(flame);

    root.add(tailGroup);
    tail = tailGroup;
  } else if (petType === 'owl') {
    // 🦉 Mystic Celestial Owl: Violet plumage, white chest, giant starry eyes facing +Z!
    const featherMat = new THREE.MeshPhysicalMaterial({
      color: 0xa855f7,
      emissive: 0x7c3aed,
      emissiveIntensity: 0.4,
      roughness: 0.4,
      clearcoat: 0.65
    });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.7, roughness: 0.2 });

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.7, 20, 20), featherMat);
    body.scale.set(0.92, 1.18, 0.92);
    root.add(body);

    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.56, 16, 16), whiteMat);
    chest.position.set(0, -0.1, 0.26);
    chest.scale.set(0.76, 0.92, 0.72);
    root.add(chest);

    // Golden Beak facing +Z
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.34, 6), goldMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.18, 0.66);
    root.add(beak);

    // Giant Luminous Starry Owl Eyes with matching violet eyelids
    addWizardEyes(root, 0.26, 0.34, 0.5, 0.17, new THREE.Color(0xfbbf24), undefined, 0xa855f7);

    // Feather Tuft Ears
    [-1, 1].forEach((s) => {
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.65, 6), featherMat);
      tuft.position.set(s * 0.36, 0.88, 0.1);
      tuft.rotation.x = -0.3;
      tuft.rotation.z = s * 0.4;
      root.add(tuft);
    });

    // Flapping Wings
    [-1, 1].forEach((s) => {
      const wing = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.55, 4), featherMat);
      wing.position.set(s * 0.76, 0.1, -0.05);
      wing.rotation.z = s * 1.0;
      root.add(wing);
      wings.push(wing);
    });

    // Orbiting Star Runes
    for (let i = 0; i < 3; i++) {
      const starRune = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), goldMat);
      orbitals.push(starRune);
      root.add(starRune);
    }
  } else if (petType === 'spirit' || petType === 'fox') {
    // 🦊 Forest Kitsune Spirit: Luminous emerald body, cute fox ears, big bushy tail!
    const spiritMat = new THREE.MeshPhysicalMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.7,
      roughness: 0.22,
      clearcoat: 0.95
    });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0x6ee7b7 });

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.64, 18, 18), spiritMat);
    body.scale.set(0.92, 0.86, 1.12);
    root.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 16), spiritMat);
    head.position.set(0, 0.32, 0.56);
    root.add(head);

    // Cute Pointed Fox Ears
    [-1, 1].forEach((s) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.62, 6), spiritMat);
      ear.position.set(s * 0.34, 0.52, 0.06);
      ear.rotation.x = -0.3;
      ear.rotation.z = s * 0.35;
      head.add(ear);
    });

    // Shiny Jade Eyes
    addWizardEyes(head, 0.22, 0.12, 0.38, 0.12, new THREE.Color(0x34d399));

    // Big Fluffy Fox Tail (Draped behind on -Z)
    const tailGroup = new THREE.Group();
    tailGroup.position.set(0, 0.12, -0.62);
    const tailMesh = new THREE.Mesh(new THREE.ConeGeometry(0.44, 1.55, 10), spiritMat);
    tailMesh.rotation.x = 2.1;
    tailMesh.position.set(0, 0.46, -0.56);
    tailGroup.add(tailMesh);
    root.add(tailGroup);
    tail = tailGroup;

    // Orbiting Spirit Leaves
    for (let i = 0; i < 4; i++) {
      const leaf = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), glowMat);
      orbitals.push(leaf);
      root.add(leaf);
    }
  } else {
    // 🔥 Solar Phoenix / Firebird: Brilliant golden-crimson avian body, layered wings, flowing fiery crest and tail plumes!
    const phoenixFeatherMat = new THREE.MeshPhysicalMaterial({
      color: 0xff3b00,
      emissive: 0xff5500,
      emissiveIntensity: 0.65,
      roughness: 0.3,
      metalness: 0.15,
      clearcoat: 0.9
    });
    const goldFeatherMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xeab308,
      emissiveIntensity: 0.45,
      roughness: 0.35
    });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });

    // Sleek avian body
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.62, 18, 18), phoenixFeatherMat);
    body.scale.set(0.85, 0.95, 1.25);
    root.add(body);

    // Radiant golden breast
    const breast = new THREE.Mesh(new THREE.SphereGeometry(0.52, 16, 16), goldFeatherMat);
    breast.position.set(0, -0.12, 0.3);
    breast.scale.set(0.72, 0.85, 0.8);
    root.add(breast);

    // Regal crested head facing +Z
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.44, 16, 16), phoenixFeatherMat);
    head.position.set(0, 0.38, 0.52);
    root.add(head);

    // Swept flame crest feathers on top of head
    [-1, 0, 1].forEach((s, idx) => {
      const crest = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.65 + idx * 0.1, 6), goldFeatherMat);
      crest.position.set(s * 0.14, 0.45, -0.1 - idx * 0.08);
      crest.rotation.x = -0.55 - idx * 0.15;
      crest.rotation.z = s * 0.25;
      head.add(crest);
    });

    // Sharp golden eagle beak
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.38, 6), goldFeatherMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.18, 0.64);
    root.add(beak);

    // Glowing solar eyes
    addWizardEyes(head, 0.2, 0.14, 0.32, 0.12, new THREE.Color(0xfef08a));

    // Swept layered flame wings (Left / Right along X)
    [-1, 1].forEach((s) => {
      const wingGroup = new THREE.Group();
      wingGroup.position.set(s * 0.65, 0.2, -0.05);

      const mainWing = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.85, 4), phoenixFeatherMat);
      mainWing.rotation.z = s * 1.15;
      wingGroup.add(mainWing);

      const secondaryWing = new THREE.Mesh(new THREE.ConeGeometry(0.26, 1.4, 4), goldFeatherMat);
      secondaryWing.position.set(s * 0.2, -0.1, -0.1);
      secondaryWing.rotation.z = s * 1.25;
      wingGroup.add(secondaryWing);

      root.add(wingGroup);
      wings.push(mainWing);
    });

    // Triple flowing solar tail ribbons trailing behind on -Z
    const tailGroup = new THREE.Group();
    tailGroup.position.set(0, 0.05, -0.7);

    [-1, 0, 1].forEach((s, idx) => {
      const plume = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.9 + (1 - Math.abs(s)) * 0.4, 6), idx === 1 ? goldFeatherMat : phoenixFeatherMat);
      plume.rotation.x = 2.3;
      plume.rotation.y = s * 0.22;
      plume.position.set(s * 0.22, 0.35, -0.7);
      tailGroup.add(plume);
    });

    // Living flame particle mesh at tail base
    const flameGeo = new THREE.OctahedronGeometry(0.25, 0);
    flame = new THREE.Mesh(flameGeo, glowMat);
    flame.position.set(0, 0.45, -0.9);
    tailGroup.add(flame);

    root.add(tailGroup);
    tail = tailGroup;

    // Orbiting Solar Embers
    for (let i = 0; i < 3; i++) {
      const ember = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), glowMat);
      orbitals.push(ember);
      root.add(ember);
    }
  }

  return { root, type: petType, wings, tail, flame, flameLight, orbitals };
}

// ----------------------------------------------------
// Articulated Medieval Skeleton Rig (Gothic Chronicles Style)
// Full bone hierarchy: hipL/R -> kneeL/R, spine/ribcage, shoulderL/R -> elbowL/R, skull + iron sword + shield
// ----------------------------------------------------
export function createSkeletonRig(variant: SkeletonVariant = 'skeleton_warrior'): SkeletonRig {
  const root = new THREE.Group();
  const clothBump = createClothWeaveBumpTexture();

  const boneMat = new THREE.MeshStandardMaterial({
    color: variant === 'skeleton_mage' ? 0xcac3b2 : 0xd8cfb8,
    roughness: 0.74,
    metalness: 0.06
  });
  const darkBoneMat = new THREE.MeshStandardMaterial({
    color: 0x7c7262,
    roughness: 0.84,
    metalness: 0.08
  });
  const rustedIronMat = new THREE.MeshStandardMaterial({
    color: variant === 'skeleton_berserker' ? 0x3b3838 : 0x4b4744,
    metalness: 0.82,
    roughness: 0.42
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xb4822c,
    metalness: 0.86,
    roughness: 0.28
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x3b2618,
    roughness: 0.90,
    metalness: 0.04
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x2d1e15,
    bumpMap: clothBump,
    bumpScale: 0.014,
    roughness: 0.86,
    metalness: 0.04
  });
  const necroClothMat = new THREE.MeshStandardMaterial({
    color: variant === 'skeleton_mage' ? 0x1e132d : 0x1f2428,
    bumpMap: clothBump,
    bumpScale: 0.018,
    roughness: 0.92,
    metalness: 0.03,
    side: THREE.DoubleSide
  });
  const trimClothMat = new THREE.MeshStandardMaterial({
    color: variant === 'skeleton_mage' ? 0x6b21a8 : 0x3f4d3a,
    bumpMap: clothBump,
    bumpScale: 0.015,
    roughness: 0.88,
    metalness: 0.05
  });
  const socketMat = new THREE.MeshBasicMaterial({ color: 0x090707 });

  const eyeColorHex =
    variant === 'skeleton_berserker'
      ? 0xef4444
      : variant === 'skeleton_crossbow'
        ? 0x38bdf8
        : variant === 'skeleton_mage'
          ? 0xc084fc
          : variant === 'skeleton_guard'
            ? 0xea580c
            : 0xd97706;
  const eyeEmissiveHex =
    variant === 'skeleton_berserker'
      ? 0xb91c1c
      : variant === 'skeleton_crossbow'
        ? 0x0284c7
        : variant === 'skeleton_mage'
          ? 0x7e22ce
          : variant === 'skeleton_guard'
            ? 0xc2410c
            : 0xb45309;

  const emberEyeMat = new THREE.MeshStandardMaterial({
    color: eyeColorHex,
    emissive: eyeEmissiveHex,
    emissiveIntensity: 0.72,
    roughness: 0.28
  });

  const contactShadow = createContactShadow();
  contactShadow.scale.set(variant === 'skeleton_berserker' ? 1.05 : 0.85, variant === 'skeleton_berserker' ? 1.05 : 0.85, 1);
  root.add(contactShadow);

  const jointGeo = new THREE.SphereGeometry(0.065, 8, 8);
  const eyeFlames: THREE.Mesh[] = [];
  const spellOrbitals: THREE.Mesh[] = [];
  const quiverBolts: THREE.Object3D[] = [];
  let staffCrystal: THREE.Mesh | undefined;

  // Helper to build articulated bone legs (1:7 tall Gothic proportion, ankle hinge, feet grounded at y = 0)
  const makeBoneLeg = (xOff: number) => {
    const hip = new THREE.Group();
    hip.position.set(xOff, 1.22, 0);

    const hipJoint = new THREE.Mesh(jointGeo, darkBoneMat);
    hip.add(hipJoint);

    const femur = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.045, 0.62, 7), boneMat);
    femur.position.y = -0.31;
    femur.castShadow = true;
    hip.add(femur);

    const knee = new THREE.Group();
    knee.position.set(0, -0.62, 0);

    const kneeJoint = new THREE.Mesh(jointGeo, boneMat);
    knee.add(kneeJoint);

    const tibia = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.036, 0.56, 7), boneMat);
    tibia.position.y = -0.28;
    tibia.castShadow = true;
    knee.add(tibia);

    const ankle = new THREE.Group();
    ankle.position.set(0, -0.56, 0);

    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.29), darkBoneMat);
    foot.position.set(0, 0.0, 0.07);
    foot.castShadow = true;
    ankle.add(foot);
    knee.add(ankle);

    hip.add(knee);
    root.add(hip);
    return { hip, knee, ankle };
  };

  const legL = makeBoneLeg(-0.17);
  const legR = makeBoneLeg(0.17);

  // Pelvis & Spine & Curved Ribcage (slender tall torso)
  const body = new THREE.Group();
  body.position.set(0, 1.72, 0);

  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.22, 8), darkBoneMat);
  pelvis.scale.set(1.22, 1, 0.85);
  pelvis.position.set(0, -0.46, 0);
  body.add(pelvis);

  const spineCol = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.066, 1.08, 7), darkBoneMat);
  spineCol.position.set(0, 0.06, -0.08);
  spineCol.castShadow = true;
  body.add(spineCol);

  for (let v = 0; v < 8; v++) {
    const vert = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.05, 6), boneMat);
    vert.position.set(0, -0.38 + v * 0.13, -0.08);
    body.add(vert);
  }

  const sternum = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.04), boneMat);
  sternum.position.set(0, 0.24, 0.15);
  body.add(sternum);

  for (let r = 0; r < 5; r++) {
    const ribRad = 0.24 * (1 - Math.abs(r - 2) * 0.1);
    const rib = new THREE.Mesh(new THREE.TorusGeometry(ribRad, 0.030, 6, 12), boneMat);
    rib.rotation.x = Math.PI / 2 + 0.15;
    rib.scale.set(1.12, 0.80, 1);
    rib.position.set(0, 0.02 + r * 0.12, 0.03);
    rib.castShadow = true;
    body.add(rib);
  }

  const clavicle = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 1.12, 6), boneMat);
  clavicle.rotation.z = Math.PI / 2;
  clavicle.position.set(0, 0.56, 0);
  body.add(clavicle);

  // Archetype torso gear
  if (variant === 'skeleton_guard') {
    const breastplate = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.23, 0.46, 8, 1, false, -Math.PI * 0.4, Math.PI * 0.8), rustedIronMat);
    breastplate.position.set(0, 0.28, 0.06);
    breastplate.castShadow = true;
    body.add(breastplate);
  } else if (variant === 'skeleton_berserker') {
    // Studded iron war harness + thick leather war belt + brass buckle
    const strapL = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.72, 0.34), leatherMat);
    strapL.position.set(-0.14, 0.18, 0.02);
    strapL.rotation.z = -0.22;
    body.add(strapL);
    const strapR = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.72, 0.34), leatherMat);
    strapR.position.set(0.14, 0.18, 0.02);
    strapR.rotation.z = 0.22;
    body.add(strapR);
    const warBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.18, 10), leatherMat);
    warBelt.position.set(0, -0.36, 0);
    body.add(warBelt);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.06), brassMat);
    buckle.position.set(0, -0.36, 0.26);
    body.add(buckle);
  } else if (variant === 'skeleton_crossbow') {
    // Ranger leather jerkin + back bolt quiver with 4 removable fletched bolts
    const jerkin = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.24, 0.56, 8), leatherMat);
    jerkin.scale.set(1.12, 1, 0.85);
    jerkin.position.set(0, 0.18, 0.01);
    jerkin.castShadow = true;
    body.add(jerkin);

    const quiver = new THREE.Group();
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.075, 0.62, 8), leatherMat);
    quiver.add(tube);
    for (let b = 0; b < 4; b++) {
      const boltWrap = new THREE.Group();
      const bx = (b - 1.5) * 0.028;
      const bz = (b % 2 - 0.5) * 0.03;
      const boltShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 5), woodMat);
      boltShaft.position.set(bx, 0.36, bz);
      boltWrap.add(boltShaft);
      const fletch = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.09, 0.01), trimClothMat);
      fletch.position.set(bx, 0.49, bz);
      boltWrap.add(fletch);
      quiver.add(boltWrap);
      quiverBolts.push(boltWrap);
    }
    quiver.position.set(-0.18, 0.28, -0.24);
    quiver.rotation.z = 0.35;
    body.add(quiver);
  } else if (variant === 'skeleton_mage') {
    // Tattered dark necro-tunic + open lower split robe + arcane chest sash + floating shoulder bone runes
    const tunic = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.29, 0.86, 10), necroClothMat);
    tunic.scale.set(1.10, 1, 0.86);
    tunic.position.set(0, 0.06, 0);
    tunic.castShadow = true;
    body.add(tunic);

    const cloakSkirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.29, 0.44, 0.92, 10, 1, true, Math.PI * 0.22, Math.PI * 1.56),
      necroClothMat
    );
    cloakSkirt.position.set(0, -0.64, -0.02);
    cloakSkirt.castShadow = true;
    body.add(cloakSkirt);

    const sash = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.045, 6, 14), trimClothMat);
    sash.rotation.x = Math.PI / 2;
    sash.position.set(0, -0.34, 0.01);
    body.add(sash);

    const soulShardMat = new THREE.MeshStandardMaterial({
      color: 0xc084fc,
      emissive: 0x9333ea,
      emissiveIntensity: 1.4,
      roughness: 0.2
    });
    [-0.42, 0.42].forEach((ox) => {
      const rune = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), soulShardMat);
      rune.position.set(ox, 0.66, -0.05);
      body.add(rune);
      spellOrbitals.push(rune);
    });
  }
  root.add(body);

  // Articulated Bone Arms (longer 1:7 humerus & forearm, abducted outward, 30° elbow bend)
  const makeBoneArm = (xOff: number) => {
    const side = Math.sign(xOff);
    const shoulder = new THREE.Group();
    shoulder.position.set(xOff, 2.28, 0);
    shoulder.rotation.z = side * 0.18;

    const shoulderJoint = new THREE.Mesh(new THREE.SphereGeometry(0.09, 7, 7), darkBoneMat);
    shoulder.add(shoulderJoint);

    if (variant === 'skeleton_guard' || variant === 'skeleton_berserker') {
      const pauldron = new THREE.Mesh(
        new THREE.SphereGeometry(variant === 'skeleton_berserker' ? 0.19 : 0.16, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55),
        rustedIronMat
      );
      pauldron.position.set(side * 0.03, 0.04, 0);
      shoulder.add(pauldron);
      if (variant === 'skeleton_berserker') {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.19, 6), rustedIronMat);
        spike.position.set(side * 0.12, 0.18, 0);
        spike.rotation.z = -side * 0.45;
        shoulder.add(spike);
      }
    } else if (variant === 'skeleton_mage') {
      const sleeveCap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 8), necroClothMat);
      sleeveCap.position.set(side * 0.02, -0.10, 0);
      shoulder.add(sleeveCap);
    }

    const humerus = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.036, 0.56, 6), boneMat);
    humerus.position.set(0, -0.28, 0);
    humerus.castShadow = true;
    shoulder.add(humerus);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.56, 0);
    elbow.rotation.x = -0.52;

    const elbowJoint = new THREE.Mesh(jointGeo, boneMat);
    elbow.add(elbowJoint);

    const radiusBone = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 0.52, 6), boneMat);
    radiusBone.position.set(0, -0.26, 0);
    radiusBone.castShadow = true;
    elbow.add(radiusBone);

    if (variant === 'skeleton_berserker') {
      const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.28, 7), leatherMat);
      bracer.position.set(0, -0.34, 0);
      elbow.add(bracer);
    }

    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.13, 0.065), darkBoneMat);
    hand.position.set(0, -0.52, 0);
    elbow.add(hand);

    shoulder.add(elbow);
    root.add(shoulder);
    return { shoulder, elbow };
  };

  const armL = makeBoneArm(-0.56);
  const armR = makeBoneArm(0.56);

  // Right Hand Weapon Assembly per Archetype
  const swordGroup = new THREE.Group();
  let shieldGroup: THREE.Group | undefined;
  let crossbowStringL: THREE.Mesh | undefined;
  let crossbowStringR: THREE.Mesh | undefined;
  let crossbowBolt: THREE.Mesh | undefined;

  let weaponBladeMat: THREE.MeshStandardMaterial | undefined;

  if (variant === 'skeleton_berserker') {
    weaponBladeMat = new THREE.MeshStandardMaterial({
      color: 0x6b6f75,
      roughness: 0.34,
      metalness: 0.85,
      emissive: 0xf97316,
      emissiveIntensity: 0
    });
    // Heavy Two-Headed Gothic Battleaxe
    const haft = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 1.85, 8), woodMat);
    haft.position.y = 0.52;
    haft.castShadow = true;
    swordGroup.add(haft);

    const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), brassMat);
    pommel.position.y = -0.40;
    swordGroup.add(pommel);

    const headHub = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.14), rustedIronMat);
    headHub.position.y = 1.24;
    swordGroup.add(headHub);

    const axeShape = new THREE.Shape();
    axeShape.moveTo(0, -0.10);
    axeShape.quadraticCurveTo(0.28, -0.28, 0.40, -0.34);
    axeShape.quadraticCurveTo(0.46, 0, 0.40, 0.34);
    axeShape.quadraticCurveTo(0.28, 0.28, 0, 0.10);
    axeShape.closePath();

    const bladeGeo = new THREE.ExtrudeGeometry(axeShape, {
      depth: 0.04,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 2
    });
    const bladeRight = new THREE.Mesh(bladeGeo, weaponBladeMat);
    bladeRight.position.set(0.05, 1.24, -0.02);
    bladeRight.castShadow = true;
    swordGroup.add(bladeRight);

    const bladeLeft = new THREE.Mesh(bladeGeo, weaponBladeMat);
    bladeLeft.scale.x = -1;
    bladeLeft.position.set(-0.05, 1.24, -0.02);
    bladeLeft.castShadow = true;
    swordGroup.add(bladeLeft);

    const topSpike = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.26, 4), brassMat);
    topSpike.position.y = 1.54;
    swordGroup.add(topSpike);

    swordGroup.position.set(0, -0.52, 0.04);
    swordGroup.rotation.set(Math.PI * 0.45, 0, 0);
    armR.elbow.add(swordGroup);
  } else if (variant === 'skeleton_crossbow') {
    // Gothic Steel-Prod Crossbow aimed forward from right grip
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.96), woodMat);
    stock.position.set(0, 0, 0.36);
    stock.castShadow = true;
    swordGroup.add(stock);

    const triggerGuard = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.014, 6, 10), rustedIronMat);
    triggerGuard.rotation.y = Math.PI / 2;
    triggerGuard.position.set(0, -0.07, 0.06);
    swordGroup.add(triggerGuard);

    const prodCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.46, 0, 0.62),
      new THREE.Vector3(-0.24, 0, 0.80),
      new THREE.Vector3(0, 0, 0.84),
      new THREE.Vector3(0.24, 0, 0.80),
      new THREE.Vector3(0.46, 0, 0.62)
    ]);
    const prod = new THREE.Mesh(new THREE.TubeGeometry(prodCurve, 16, 0.026, 6, false), rustedIronMat);
    prod.castShadow = true;
    swordGroup.add(prod);

    const stringL = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.56, 4), boneMat);
    stringL.rotation.z = Math.PI / 2;
    stringL.rotation.y = 0.55;
    stringL.position.set(-0.23, 0.02, 0.49);
    swordGroup.add(stringL);
    crossbowStringL = stringL;

    const stringR = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.56, 4), boneMat);
    stringR.rotation.z = Math.PI / 2;
    stringR.rotation.y = -0.55;
    stringR.position.set(0.23, 0.02, 0.49);
    swordGroup.add(stringR);
    crossbowStringR = stringR;

    const loadedBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.65, 5), brassMat);
    loadedBolt.rotation.x = Math.PI / 2;
    loadedBolt.position.set(0, 0.06, 0.66);
    swordGroup.add(loadedBolt);
    crossbowBolt = loadedBolt;

    swordGroup.position.set(-0.04, -0.50, 0.06);
    armR.elbow.add(swordGroup);
  } else if (variant === 'skeleton_mage') {
    // Gnarled Necromancer Bone Staff with Twin Horns & Soul Crystal
    const staffShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.028, 2.35, 7), woodMat);
    staffShaft.position.y = 0.42;
    staffShaft.castShadow = true;
    swordGroup.add(staffShaft);

    const boneCollar = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.022, 6, 10), boneMat);
    boneCollar.rotation.x = Math.PI / 2;
    boneCollar.position.y = 1.48;
    swordGroup.add(boneCollar);

    [-0.08, 0.08].forEach((hx) => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.34, 6), boneMat);
      horn.position.set(hx * 1.4, 1.66, 0);
      horn.rotation.z = -Math.sign(hx) * 0.35;
      swordGroup.add(horn);
    });

    const soulMat = new THREE.MeshStandardMaterial({
      color: 0xc084fc,
      emissive: 0x9333ea,
      emissiveIntensity: 1.6,
      roughness: 0.15
    });
    staffCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), soulMat);
    staffCrystal.position.set(0, 1.70, 0);
    swordGroup.add(staffCrystal);

    swordGroup.position.set(0, -0.48, 0.06);
    swordGroup.rotation.set(0.12, 0, 0);
    armR.elbow.add(swordGroup);
  } else {
    // Standard Iron Broadsword for skeleton_warrior / skeleton_guard
    weaponBladeMat = new THREE.MeshStandardMaterial({
      color: 0x717882,
      roughness: 0.30,
      metalness: 0.88,
      emissive: 0xf59e0b,
      emissiveIntensity: 0
    });
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.28, 8), woodMat);
    swordGroup.add(hilt);
    const crossguard = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.07), rustedIronMat);
    crossguard.position.y = 0.16;
    swordGroup.add(crossguard);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.085, 1.15, 0.025), weaponBladeMat);
    blade.position.y = 0.76;
    blade.castShadow = true;
    swordGroup.add(blade);
    const bladeTip = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 4), weaponBladeMat);
    bladeTip.position.y = 1.44;
    bladeTip.rotation.y = Math.PI / 4;
    swordGroup.add(bladeTip);

    swordGroup.position.set(0, -0.52, 0.04);
    swordGroup.rotation.set(Math.PI * 0.48, 0, 0);
    armR.elbow.add(swordGroup);

    // Left Forearm: Wooden & Iron Buckler Shield
    shieldGroup = new THREE.Group();
    const shieldWood = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 12), woodMat);
    shieldWood.rotation.z = Math.PI / 2;
    shieldWood.castShadow = true;
    shieldGroup.add(shieldWood);
    const shieldBoss = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), rustedIronMat);
    shieldBoss.position.set(-0.04, 0, 0);
    shieldGroup.add(shieldBoss);
    const shieldRim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.035, 6, 16), rustedIronMat);
    shieldRim.rotation.y = Math.PI / 2;
    shieldGroup.add(shieldRim);
    shieldGroup.position.set(-0.08, -0.28, 0.08);
    armL.elbow.add(shieldGroup);
  }

  // Sculpted Anatomical Skull Head (scaled to 1:7 heroic skeletal ratio)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 2.66, 0);
  headGroup.scale.setScalar(0.76);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), boneMat);
  cranium.position.set(0, 0.08, -0.02);
  cranium.scale.set(0.95, 1, 1.08);
  cranium.castShadow = true;
  headGroup.add(cranium);

  const maxilla = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.28), boneMat);
  maxilla.position.set(0, -0.08, 0.12);
  maxilla.castShadow = true;
  headGroup.add(maxilla);

  const mandible = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.11, 0.26), darkBoneMat);
  mandible.position.set(0, -0.24, 0.1);
  headGroup.add(mandible);

  for (let t = -2; t <= 2; t++) {
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.065, 0.03), boneMat);
    tooth.position.set(t * 0.05, -0.17, 0.25);
    headGroup.add(tooth);
  }

  [-0.1, 0.1].forEach((ex) => {
    const socket = new THREE.Mesh(new THREE.SphereGeometry(0.082, 8, 8), socketMat);
    socket.position.set(ex, 0.04, 0.22);
    socket.scale.set(1, 0.9, 0.5);
    headGroup.add(socket);

    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), emberEyeMat);
    flame.position.set(ex, 0.04, 0.26);
    headGroup.add(flame);
    eyeFlames.push(flame);
  });

  const nasal = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.09, 3), socketMat);
  nasal.position.set(0, -0.04, 0.26);
  headGroup.add(nasal);

  // Archetype Headgear
  if (variant === 'skeleton_guard') {
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.30, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), rustedIronMat);
    helm.position.set(0, 0.10, -0.02);
    helm.rotation.x = -0.1;
    headGroup.add(helm);
  } else if (variant === 'skeleton_berserker') {
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), rustedIronMat);
    helm.position.set(0, 0.10, -0.02);
    headGroup.add(helm);
    const nasalBar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.05), rustedIronMat);
    nasalBar.position.set(0, 0.06, 0.28);
    headGroup.add(nasalBar);
    [-1, 1].forEach((side) => {
      const hornCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.24, 0.18, 0),
        new THREE.Vector3(side * 0.44, 0.30, 0.04),
        new THREE.Vector3(side * 0.52, 0.52, 0.14)
      ]);
      const horn = new THREE.Mesh(new THREE.TubeGeometry(hornCurve, 10, 0.042, 6, false), boneMat);
      headGroup.add(horn);
    });
  } else if (variant === 'skeleton_crossbow' || variant === 'skeleton_mage') {
    // Gothic draped cowl hood shadowing top & sides of skull
    const hoodMat = variant === 'skeleton_mage' ? necroClothMat : trimClothMat;
    const hoodCap = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.65), hoodMat);
    hoodCap.position.set(0, 0.08, -0.05);
    hoodCap.rotation.x = -0.18;
    hoodCap.scale.set(1.04, 1.06, 1.15);
    headGroup.add(hoodCap);
    const hoodBack = new THREE.Mesh(new THREE.ConeGeometry(0.30, 0.44, 8), hoodMat);
    hoodBack.position.set(0, 0.10, -0.28);
    hoodBack.rotation.x = -Math.PI * 0.42;
    headGroup.add(hoodBack);
  }

  root.add(headGroup);

  const wardRingColor =
    variant === 'skeleton_mage'
      ? 0xc084fc
      : variant === 'skeleton_crossbow'
        ? 0x38bdf8
        : variant === 'skeleton_berserker'
          ? 0xf97316
          : 0xfbbf24;
  const wardRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.72, 0.045, 8, 28),
    new THREE.MeshBasicMaterial({
      color: wardRingColor,
      transparent: true,
      opacity: 0,
      depthWrite: false
    })
  );
  wardRing.position.set(0, 1.65, 0.52);
  wardRing.visible = false;
  root.add(wardRing);

  root.scale.setScalar(variant === 'skeleton_berserker' ? 1.56 : 1.42);

  return {
    root,
    body,
    headGroup,
    hipL: legL.hip,
    hipR: legR.hip,
    kneeL: legL.knee,
    kneeR: legR.knee,
    ankleL: legL.ankle,
    ankleR: legR.ankle,
    shoulderL: armL.shoulder,
    shoulderR: armR.shoulder,
    elbowL: armL.elbow,
    elbowR: armR.elbow,
    contactShadow,
    swordGroup,
    shieldGroup,
    wardRing,
    staffCrystal,
    spellOrbitals,
    crossbowStringL,
    crossbowStringR,
    crossbowBolt,
    quiverBolts,
    eyeFlames,
    weaponBladeMat,
    variant
  };
}

// ----------------------------------------------------
// Handheld Forged-Iron & Oak Pine-Pitch Torch (Player Off-Hand 1P & 3P)
// ----------------------------------------------------
export function createHandheldTorchModel(
  glowTex?: THREE.Texture,
  scale = 1
): {
  group: THREE.Group;
  flame: THREE.Mesh;
  outerFlame: THREE.Mesh;
  glow: THREE.Sprite;
  coals: THREE.Mesh;
} {
  const group = new THREE.Group();
  const radialTex = glowTex || createRadialGlowTexture();

  const oakMat = new THREE.MeshStandardMaterial({
    color: 0x3f2110,
    roughness: 0.86,
    metalness: 0.06
  });
  const charredMat = new THREE.MeshStandardMaterial({
    color: 0x1a110c,
    roughness: 0.94,
    metalness: 0.04
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x2a2f3a,
    roughness: 0.42,
    metalness: 0.86
  });
  const ropeMat = new THREE.MeshStandardMaterial({
    color: 0x1e1610,
    roughness: 0.95
  });

  // 1. Tapered oak shaft + grip rings + bottom iron pommel cap
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.044, 0.92, 10), oakMat);
  handle.position.y = 0.28;
  group.add(handle);

  const gripWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.052, 0.26, 10), ropeMat);
  gripWrap.position.y = 0.04;
  group.add(gripWrap);

  const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), ironMat);
  pommel.position.y = -0.19;
  group.add(pommel);

  // 2. Forged iron collar & cupped ember basket
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.062, 0.14, 10), ironMat);
  collar.position.y = 0.72;
  group.add(collar);

  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.082, 0.20, 10, 1, true), ironMat);
  cup.position.y = 0.86;
  group.add(cup);

  // 4 forged cage ribs rising around pitch head
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.26, 0.022), ironMat);
    rib.position.set(Math.cos(a) * 0.125, 0.93, Math.sin(a) * 0.125);
    rib.rotation.z = -Math.cos(a) * 0.14;
    rib.rotation.x = Math.sin(a) * 0.14;
    group.add(rib);
  }

  // 3. Charred pine-pitch head & tar rope bands
  const pitchCore = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.085, 0.28, 10), charredMat);
  pitchCore.position.y = 0.92;
  group.add(pitchCore);

  for (const ry of [0.84, 0.93, 1.01]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.102, 0.016, 6, 14), ropeMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = ry;
    group.add(band);
  }

  // 4. Glowing crimson-amber coal crown
  const coalMat = new THREE.MeshStandardMaterial({
    color: 0xff5a1f,
    emissive: 0xff3300,
    emissiveIntensity: 3.1,
    roughness: 0.25
  });
  const coals = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), coalMat);
  coals.scale.set(1.05, 0.58, 1.05);
  coals.position.y = 1.05;
  group.add(coals);

  // 5. Layered living torch flame (bright white-gold core + amber outer cone + radial fire bloom)
  const flame = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.14, 0),
    new THREE.MeshBasicMaterial({ color: 0xfff7ed })
  );
  flame.scale.set(0.75, 1.9, 0.75);
  flame.position.y = 1.22;
  group.add(flame);

  const outerFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.13, 0.42, 8),
    new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.85 })
  );
  outerFlame.position.y = 1.26;
  group.add(outerFlame);

  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: radialTex,
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  glow.position.y = 1.24;
  glow.scale.set(1.65, 1.65, 1);
  group.add(glow);

  group.scale.setScalar(scale);
  return { group, flame, outerFlame, glow, coals };
}

// ----------------------------------------------------
// Gothic Runic Broadsword (Player Melee Stance 1P & 3P)
// ----------------------------------------------------
export function createRunicSwordMesh(scale = 1, runeHex = 0x38bdf8): THREE.Group {
  const sword = new THREE.Group();

  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x26150c,
    roughness: 0.88,
    metalness: 0.05
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xb4822c,
    metalness: 0.86,
    roughness: 0.30
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.90,
    roughness: 0.22
  });
  const fullerMat = new THREE.MeshStandardMaterial({
    color: runeHex,
    emissive: runeHex,
    emissiveIntensity: 1.45,
    roughness: 0.2,
    metalness: 0.3
  });

  // Pommel wheel
  const pommel = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.06, 12), brassMat);
  pommel.rotation.x = Math.PI / 2;
  pommel.position.y = -0.34;
  sword.add(pommel);

  // Wrapped hilt grip
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.50, 10), leatherMat);
  grip.position.y = -0.06;
  sword.add(grip);

  // Brass crossguard with upturned quillons
  const guardBar = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.085, 0.11), brassMat);
  guardBar.position.y = 0.20;
  guardBar.castShadow = true;
  sword.add(guardBar);

  for (const s of [-1, 1]) {
    const quillon = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 6), brassMat);
    quillon.position.set(s * 0.36, 0.22, 0);
    quillon.rotation.z = -s * 1.15;
    sword.add(quillon);
  }

  // Double-edged broad steel blade
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.145, 2.05, 0.042), steelMat);
  blade.position.y = 1.26;
  blade.castShadow = true;
  sword.add(blade);

  // Tapered tip
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.38, 4), steelMat);
  tip.position.y = 2.46;
  tip.rotation.y = Math.PI / 4;
  tip.scale.set(1.0, 1.0, 0.34);
  tip.castShadow = true;
  sword.add(tip);

  // Arcane rune fuller channel running up the center of the blade
  const runeFuller = new THREE.Mesh(new THREE.BoxGeometry(0.032, 1.45, 0.052), fullerMat);
  runeFuller.position.y = 1.12;
  sword.add(runeFuller);
  sword.userData.runeFuller = runeFuller;

  sword.scale.setScalar(scale);
  return sword;
}


