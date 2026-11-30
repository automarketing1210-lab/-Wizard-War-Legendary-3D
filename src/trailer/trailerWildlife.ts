import * as THREE from 'three';

export interface WildlifeSystemHandle {
  update: (
    elapsedSec: number,
    camX: number,
    camY: number,
    camZ: number,
    lookX: number,
    lookY: number,
    lookZ: number
  ) => void;
  dispose: () => void;
}

interface WoodlandActor {
  root: THREE.Group;
  legs: THREE.Object3D[];
  tail?: THREE.Object3D;
  head?: THREE.Object3D;
  centerX: number;
  centerZ: number;
  orbitRx: number;
  orbitRz: number;
  speed: number;
  phase: number;
  strideFreq: number;
  strideAmp: number;
  hopAmp: number;
}

interface ArticulatedBirdActor {
  root: THREE.Group;
  wingL: THREE.Object3D;
  wingR: THREE.Object3D;
  tipL?: THREE.Object3D;
  tipR?: THREE.Object3D;
  tail: THREE.Object3D;
  baseAngle: number;
  radius: number;
  height: number;
  speed: number;
  flapFreq: number;
  flapAmp: number;
  glideBias: number;
  phase: number;
  bobAmp: number;
  centerX?: number;
  centerZ?: number;
}

interface HeroFlybyEagle {
  root: THREE.Group;
  wingL: THREE.Object3D;
  wingR: THREE.Object3D;
  tipL: THREE.Object3D;
  tipR: THREE.Object3D;
  tail: THREE.Object3D;
  head: THREE.Object3D;
  prevPos: THREE.Vector3;
  hasPrev: boolean;
  phase: number;
  distOffset: number;
  latBias: number;
  upBias: number;
}

export interface MountWildlifeOptions {
  scene: THREE.Scene;
  sampleGroundY: (x: number, z: number) => number;
  isPointInKeep: (x: number, z: number, pad?: number) => boolean;
  dungeonGratePos: { x: number; y: number; z: number };
  northGateX: number;
  castShadow: boolean;
}

function buildWoodlandMaterials() {
  return {
    bearFur: new THREE.MeshStandardMaterial({ color: '#4b3121', roughness: 0.9, metalness: 0.02 }),
    bearDark: new THREE.MeshStandardMaterial({ color: '#261810', roughness: 0.88, metalness: 0.02 }),
    wolfFur: new THREE.MeshStandardMaterial({ color: '#6b7380', roughness: 0.86, metalness: 0.04 }),
    wolfChest: new THREE.MeshStandardMaterial({ color: '#c4cad4', roughness: 0.85, metalness: 0.02 }),
    wolfDark: new THREE.MeshStandardMaterial({ color: '#2e343d', roughness: 0.88, metalness: 0.04 }),
    foxFur: new THREE.MeshStandardMaterial({ color: '#c95c1e', roughness: 0.82, metalness: 0.02 }),
    foxCream: new THREE.MeshStandardMaterial({ color: '#f2e8d8', roughness: 0.84, metalness: 0.02 }),
    foxDark: new THREE.MeshStandardMaterial({ color: '#1c1512', roughness: 0.88, metalness: 0.04 }),
    squirrelFur: new THREE.MeshStandardMaterial({ color: '#944d24', roughness: 0.84, metalness: 0.02 }),
    squirrelBelly: new THREE.MeshStandardMaterial({ color: '#dec9ac', roughness: 0.86 }),

    // Sculpted Bird Materials
    eagleBody: new THREE.MeshStandardMaterial({ color: '#3b281c', roughness: 0.78, metalness: 0.05 }),
    eagleHead: new THREE.MeshStandardMaterial({ color: '#eadbc2', roughness: 0.72, metalness: 0.04 }),
    eagleWingTip: new THREE.MeshStandardMaterial({ color: '#241812', roughness: 0.82, metalness: 0.04 }),
    eagleBeak: new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.42, metalness: 0.25 }),
    eyeDark: new THREE.MeshStandardMaterial({ color: '#0b0c10', roughness: 0.2, metalness: 0.3 }),

    swallowBack: new THREE.MeshStandardMaterial({ color: '#1e2f4a', roughness: 0.68, metalness: 0.14 }),
    swallowBreast: new THREE.MeshStandardMaterial({ color: '#e6d8c5', roughness: 0.78 }),
    owlWhite: new THREE.MeshStandardMaterial({ color: '#e4e9f0', roughness: 0.74, metalness: 0.04 }),
    owlSpeckle: new THREE.MeshStandardMaterial({ color: '#9ea8b8', roughness: 0.8 }),
    batWing: new THREE.MeshStandardMaterial({ color: '#14151e', roughness: 0.88, metalness: 0.06 })
  };
}

type MatBank = ReturnType<typeof buildWoodlandMaterials>;

// --- Composite Woodland Ground Fauna ---

function createBearActor(mats: MatBank, scale: number, castShadow: boolean): Omit<WoodlandActor, 'centerX' | 'centerZ' | 'orbitRx' | 'orbitRz' | 'speed' | 'phase'> {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 10), mats.bearFur);
  torso.scale.set(0.88, 0.82, 1.48);
  torso.position.set(0, 1.05, 0);
  torso.castShadow = castShadow;
  root.add(torso);

  const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.68, 10, 8), mats.bearFur);
  shoulder.scale.set(0.95, 0.92, 0.95);
  shoulder.position.set(0, 1.24, 0.56);
  shoulder.castShadow = castShadow;
  root.add(shoulder);

  const head = new THREE.Group();
  head.position.set(0, 1.32, 1.22);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 8), mats.bearFur);
  skull.scale.set(0.96, 0.9, 1.08);
  head.add(skull);

  const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 0.44, 8), mats.bearDark);
  muzzle.rotation.x = Math.PI * 0.52;
  muzzle.position.set(0, -0.08, 0.42);
  head.add(muzzle);

  for (const ex of [-0.28, 0.28]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 6), mats.bearDark);
    ear.position.set(ex, 0.36, -0.04);
    head.add(ear);
  }
  root.add(head);

  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 6), mats.bearDark);
  tail.position.set(0, 1.05, -1.38);
  root.add(tail);

  const legs: THREE.Object3D[] = [];
  const legGeo = new THREE.CylinderGeometry(0.22, 0.17, 0.85, 7);
  legGeo.translate(0, -0.425, 0);
  for (const [lx, lz] of [
    [-0.45, 0.72],
    [0.45, 0.72],
    [-0.44, -0.78],
    [0.44, -0.78]
  ] as Array<[number, number]>) {
    const leg = new THREE.Mesh(legGeo, mats.bearDark);
    leg.position.set(lx, 0.85, lz);
    leg.castShadow = castShadow;
    root.add(leg);
    legs.push(leg);
  }

  return { root, legs, tail, head, strideFreq: 4.5, strideAmp: 0.35, hopAmp: 0 };
}

function createWolfActor(mats: MatBank, scale: number, castShadow: boolean): Omit<WoodlandActor, 'centerX' | 'centerZ' | 'orbitRx' | 'orbitRz' | 'speed' | 'phase'> {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), mats.wolfFur);
  torso.scale.set(0.75, 0.78, 1.65);
  torso.position.set(0, 0.78, 0);
  torso.castShadow = castShadow;
  root.add(torso);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), mats.wolfChest);
  chest.scale.set(0.88, 0.92, 0.85);
  chest.position.set(0, 0.78, 0.56);
  root.add(chest);

  const head = new THREE.Group();
  head.position.set(0, 1.04, 0.92);
  const skull = new THREE.Mesh(new THREE.ConeGeometry(0.29, 0.62, 7), mats.wolfFur);
  skull.rotation.x = Math.PI * 0.48;
  skull.position.set(0, 0, 0.12);
  head.add(skull);

  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 6), mats.wolfDark);
  snout.rotation.x = Math.PI * 0.5;
  snout.position.set(0, -0.04, 0.42);
  head.add(snout);

  for (const ex of [-0.14, 0.14]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.25, 5), mats.wolfDark);
    ear.position.set(ex, 0.22, -0.08);
    head.add(ear);
  }
  root.add(head);

  const tail = new THREE.Group();
  tail.position.set(0, 0.82, -0.84);
  const tailPlume = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.78, 6), mats.wolfDark);
  tailPlume.rotation.x = -Math.PI * 0.68;
  tailPlume.position.set(0, -0.18, -0.32);
  tail.add(tailPlume);
  root.add(tail);

  const legs: THREE.Object3D[] = [];
  const legGeo = new THREE.CylinderGeometry(0.1, 0.07, 0.66, 6);
  legGeo.translate(0, -0.33, 0);
  for (const [lx, lz] of [
    [-0.22, 0.54],
    [0.22, 0.54],
    [-0.21, -0.58],
    [0.21, -0.58]
  ] as Array<[number, number]>) {
    const leg = new THREE.Mesh(legGeo, mats.wolfFur);
    leg.position.set(lx, 0.66, lz);
    leg.castShadow = castShadow;
    root.add(leg);
    legs.push(leg);
  }

  return { root, legs, tail, head, strideFreq: 7.5, strideAmp: 0.48, hopAmp: 0 };
}

function createFoxActor(mats: MatBank, scale: number, castShadow: boolean): Omit<WoodlandActor, 'centerX' | 'centerZ' | 'orbitRx' | 'orbitRz' | 'speed' | 'phase'> {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), mats.foxFur);
  torso.scale.set(0.68, 0.72, 1.55);
  torso.position.set(0, 0.54, 0);
  torso.castShadow = castShadow;
  root.add(torso);

  const bib = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), mats.foxCream);
  bib.position.set(0, 0.53, 0.44);
  root.add(bib);

  const head = new THREE.Group();
  head.position.set(0, 0.74, 0.7);
  const skull = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.52, 7), mats.foxFur);
  skull.rotation.x = Math.PI * 0.48;
  skull.position.set(0, 0, 0.1);
  head.add(skull);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), mats.foxDark);
  nose.position.set(0, -0.02, 0.36);
  head.add(nose);

  for (const ex of [-0.12, 0.12]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.22, 5), mats.foxDark);
    ear.position.set(ex, 0.19, -0.05);
    head.add(ear);
  }
  root.add(head);

  const tail = new THREE.Group();
  tail.position.set(0, 0.56, -0.62);
  const tailBody = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), mats.foxFur);
  tailBody.scale.set(0.85, 0.85, 1.9);
  tailBody.position.set(0, 0.04, -0.34);
  tail.add(tailBody);
  const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 7), mats.foxCream);
  tailTip.rotation.x = -Math.PI * 0.5;
  tailTip.position.set(0, 0.04, -0.78);
  tail.add(tailTip);
  root.add(tail);

  const legs: THREE.Object3D[] = [];
  const legGeo = new THREE.CylinderGeometry(0.07, 0.05, 0.48, 6);
  legGeo.translate(0, -0.24, 0);
  for (const [lx, lz] of [
    [-0.16, 0.42],
    [0.16, 0.42],
    [-0.16, -0.44],
    [0.16, -0.44]
  ] as Array<[number, number]>) {
    const leg = new THREE.Mesh(legGeo, mats.foxDark);
    leg.position.set(lx, 0.48, lz);
    root.add(leg);
    legs.push(leg);
  }

  return { root, legs, tail, head, strideFreq: 9.2, strideAmp: 0.52, hopAmp: 0 };
}

function createSquirrelActor(mats: MatBank, scale: number): Omit<WoodlandActor, 'centerX' | 'centerZ' | 'orbitRx' | 'orbitRz' | 'speed' | 'phase'> {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), mats.squirrelFur);
  body.scale.set(0.75, 0.88, 1.28);
  body.position.set(0, 0.32, 0);
  root.add(body);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.16, 7, 6), mats.squirrelBelly);
  belly.position.set(0, 0.28, 0.12);
  root.add(belly);

  const head = new THREE.Group();
  head.position.set(0, 0.48, 0.26);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 7), mats.squirrelFur);
  head.add(skull);
  for (const ex of [-0.07, 0.07]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.12, 4), mats.squirrelFur);
    ear.position.set(ex, 0.13, -0.02);
    head.add(ear);
  }
  root.add(head);

  const tail = new THREE.Group();
  tail.position.set(0, 0.32, -0.22);
  const tailBase = new THREE.Mesh(new THREE.SphereGeometry(0.16, 7, 6), mats.squirrelFur);
  tailBase.scale.set(0.75, 1.7, 0.85);
  tailBase.position.set(0, 0.24, -0.1);
  tailBase.rotation.x = -0.35;
  tail.add(tailBase);
  const tailCurl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 6), mats.squirrelFur);
  tailCurl.scale.set(0.75, 1.3, 0.85);
  tailCurl.position.set(0, 0.52, 0.02);
  tailCurl.rotation.x = 0.6;
  tail.add(tailCurl);
  root.add(tail);

  const legs: THREE.Object3D[] = [];
  const legGeo = new THREE.CylinderGeometry(0.04, 0.03, 0.24, 5);
  legGeo.translate(0, -0.12, 0);
  for (const [lx, lz] of [
    [-0.1, 0.15],
    [0.1, 0.15],
    [-0.1, -0.15],
    [0.1, -0.15]
  ] as Array<[number, number]>) {
    const leg = new THREE.Mesh(legGeo, mats.squirrelFur);
    leg.position.set(lx, 0.24, lz);
    root.add(leg);
    legs.push(leg);
  }

  return { root, legs, tail, head, strideFreq: 14, strideAmp: 0.45, hopAmp: 0.18 };
}

// --- Sculpted Multi-Part 3D Avian Geometry Builders ---

function buildBirdShapeLibrary() {
  // Streamlined 3D bird torso
  const torsoGeo = new THREE.SphereGeometry(0.28, 12, 10);
  torsoGeo.scale(0.82, 0.74, 2.15);

  const chestGeo = new THREE.SphereGeometry(0.22, 10, 8);
  chestGeo.scale(0.85, 0.78, 1.35);

  const neckGeo = new THREE.CylinderGeometry(0.11, 0.16, 0.26, 8);
  neckGeo.rotateX(Math.PI * 0.38);

  const headGeo = new THREE.SphereGeometry(0.155, 10, 8);
  const eyeGeo = new THREE.SphereGeometry(0.028, 6, 6);

  const beakGeo = new THREE.ConeGeometry(0.055, 0.24, 6);
  beakGeo.rotateX(Math.PI * 0.56);

  // Inner airfoil wing (shoulder -> wrist)
  const innerShape = new THREE.Shape();
  innerShape.moveTo(0, 0.28);
  innerShape.lineTo(1.05, 0.32);
  innerShape.lineTo(1.05, -0.26);
  innerShape.lineTo(0, -0.28);
  innerShape.closePath();
  const innerWingGeo = new THREE.ExtrudeGeometry(innerShape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2
  });
  innerWingGeo.rotateX(-Math.PI / 2);

  // Outer swept primary wingtip with feathered taper (wrist -> splayed primaries)
  const outerShape = new THREE.Shape();
  outerShape.moveTo(0, 0.30);
  outerShape.lineTo(0.88, 0.06);
  outerShape.lineTo(1.22, -0.18);
  outerShape.lineTo(1.16, -0.32);
  outerShape.lineTo(0.88, -0.36);
  outerShape.lineTo(0.55, -0.34);
  outerShape.lineTo(0, -0.25);
  outerShape.closePath();
  const outerWingGeo = new THREE.ExtrudeGeometry(outerShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 1
  });
  outerWingGeo.rotateX(-Math.PI / 2);

  // Fanned Eagle / Owl tail
  const fanShape = new THREE.Shape();
  fanShape.moveTo(-0.14, 0);
  fanShape.lineTo(0.14, 0);
  fanShape.lineTo(0.42, -0.66);
  fanShape.lineTo(0, -0.74);
  fanShape.lineTo(-0.42, -0.66);
  fanShape.closePath();
  const fanTailGeo = new THREE.ExtrudeGeometry(fanShape, { depth: 0.028, bevelEnabled: false });
  fanTailGeo.rotateX(-Math.PI / 2);

  // V-forked Swallow tail
  const forkShape = new THREE.Shape();
  forkShape.moveTo(-0.10, 0);
  forkShape.lineTo(0.10, 0);
  forkShape.lineTo(0.32, -0.68);
  forkShape.lineTo(0, -0.36);
  forkShape.lineTo(-0.32, -0.68);
  forkShape.closePath();
  const forkTailGeo = new THREE.ExtrudeGeometry(forkShape, { depth: 0.024, bevelEnabled: false });
  forkTailGeo.rotateX(-Math.PI / 2);

  // Pointed bat wing membrane
  const batWingShape = new THREE.Shape();
  batWingShape.moveTo(0, 0.16);
  batWingShape.lineTo(0.55, 0.24);
  batWingShape.lineTo(1.05, 0.02);
  batWingShape.lineTo(0.76, -0.22);
  batWingShape.lineTo(0.46, -0.14);
  batWingShape.lineTo(0.22, -0.24);
  batWingShape.lineTo(0, -0.16);
  batWingShape.closePath();
  const batWingGeo = new THREE.ExtrudeGeometry(batWingShape, { depth: 0.02, bevelEnabled: false });
  batWingGeo.rotateX(-Math.PI / 2);

  return {
    torsoGeo,
    chestGeo,
    neckGeo,
    headGeo,
    eyeGeo,
    beakGeo,
    innerWingGeo,
    outerWingGeo,
    fanTailGeo,
    forkTailGeo,
    batWingGeo
  };
}

type BirdGeoLib = ReturnType<typeof buildBirdShapeLibrary>;

function buildSculptedBirdMesh(
  geo: BirdGeoLib,
  bodyMat: THREE.Material,
  headMat: THREE.Material,
  wingTipMat: THREE.Material,
  beakMat: THREE.Material,
  eyeMat: THREE.Material,
  tailGeo: THREE.BufferGeometry,
  scale: number,
  withEyes = false,
  isBat = false
) {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const torso = new THREE.Mesh(geo.torsoGeo, bodyMat);
  root.add(torso);

  const chest = new THREE.Mesh(geo.chestGeo, headMat);
  chest.position.set(0, -0.05, 0.18);
  root.add(chest);

  const neck = new THREE.Mesh(geo.neckGeo, headMat);
  neck.position.set(0, 0.08, 0.52);
  root.add(neck);

  const head = new THREE.Group();
  head.position.set(0, 0.15, 0.66);
  const headSphere = new THREE.Mesh(geo.headGeo, headMat);
  head.add(headSphere);

  if (!isBat) {
    const beak = new THREE.Mesh(geo.beakGeo, beakMat);
    beak.position.set(0, -0.03, 0.22);
    head.add(beak);
  }
  if (withEyes) {
    for (const ex of [-0.11, 0.11]) {
      const eye = new THREE.Mesh(geo.eyeGeo, eyeMat);
      eye.position.set(ex, 0.04, 0.1);
      head.add(eye);
    }
  }
  root.add(head);

  const tail = new THREE.Mesh(tailGeo, wingTipMat);
  tail.position.set(0, 0.02, -0.52);
  root.add(tail);

  // Left Wing (shoulder -> inner -> articulated outer primaries)
  const wingL = new THREE.Group();
  wingL.position.set(0.16, 0.06, 0.10);
  const innerL = new THREE.Mesh(isBat ? geo.batWingGeo : geo.innerWingGeo, bodyMat);
  wingL.add(innerL);

  const tipL = new THREE.Group();
  if (!isBat) {
    tipL.position.set(1.03, 0.01, 0);
    tipL.add(new THREE.Mesh(geo.outerWingGeo, wingTipMat));
    wingL.add(tipL);
  }
  root.add(wingL);

  // Right Wing (mirrored via negative X scale on geometry wrapper)
  const wingR = new THREE.Group();
  wingR.position.set(-0.16, 0.06, 0.10);
  const mirrorL = new THREE.Group();
  mirrorL.scale.x = -1;
  const innerR = new THREE.Mesh(isBat ? geo.batWingGeo : geo.innerWingGeo, bodyMat);
  mirrorL.add(innerR);

  const tipR = new THREE.Group();
  if (!isBat) {
    tipR.position.set(1.03, 0.01, 0);
    tipR.add(new THREE.Mesh(geo.outerWingGeo, wingTipMat));
    mirrorL.add(tipR);
  }
  wingR.add(mirrorL);
  root.add(wingR);

  return { root, head, tail, wingL, wingR, tipL, tipR };
}

export function mountTrailerWildlife({
  scene,
  sampleGroundY,
  isPointInKeep,
  dungeonGratePos,
  northGateX,
  castShadow
}: MountWildlifeOptions): WildlifeSystemHandle {
  const mats = buildWoodlandMaterials();
  const birdGeo = buildBirdShapeLibrary();
  const wildlifeGroup = new THREE.Group();
  scene.add(wildlifeGroup);

  const actors: WoodlandActor[] = [];

  const tryPlaceActor = (
    builder: () => Omit<WoodlandActor, 'centerX' | 'centerZ' | 'orbitRx' | 'orbitRz' | 'speed' | 'phase'>,
    cx: number,
    cz: number,
    orbitRx: number,
    orbitRz: number,
    speed: number,
    phase: number
  ) => {
    const gy = sampleGroundY(cx, cz);
    if (gy < -31.0 || gy > 24 || isPointInKeep(cx, cz, -8)) return;
    if (Math.hypot(cx - (dungeonGratePos.x - 10), cz - (dungeonGratePos.z + 10)) < 22) return;
    if (Math.abs(cx - northGateX) < 16 && cz < -120) return;

    const parts = builder();
    parts.root.position.set(cx, gy, cz);
    wildlifeGroup.add(parts.root);
    actors.push({
      ...parts,
      centerX: cx,
      centerZ: cz,
      orbitRx,
      orbitRz,
      speed,
      phase
    });
  };

  // 6 Brown Bears
  const bearSpots: Array<[number, number, number]> = [
    [-110, -214, 0.3],
    [138, -210, 1.4],
    [232, -88, 2.2],
    [-218, -32, 3.5],
    [-198, 178, 4.1],
    [172, 166, 5.2]
  ];
  bearSpots.forEach(([x, z, ph], i) => {
    tryPlaceActor(() => createBearActor(mats, 1.35 + (i % 2) * 0.22, castShadow), x, z, 6.5, 4.8, 0.22, ph);
  });

  // 8 Timber Wolves
  const wolfSpots: Array<[number, number, number]> = [
    [-238, -116, 0.2],
    [-246, -108, 0.8],
    [-230, -124, 1.3],
    [226, 74, 2.1],
    [235, 84, 2.7],
    [-132, 224, 3.6],
    [-142, 232, 4.1],
    [88, -216, 5.0]
  ];
  wolfSpots.forEach(([x, z, ph], i) => {
    tryPlaceActor(() => createWolfActor(mats, 1.2 + (i % 2) * 0.14, castShadow), x, z, 9.5, 7.0, 0.42, ph);
  });

  // 10 Red Foxes
  const foxSpots: Array<[number, number, number]> = [
    [-192, -172, 0.4],
    [-212, 86, 1.1],
    [-210, 152, 1.8],
    [-175, 192, 2.5],
    [-64, 214, 3.2],
    [94, 212, 3.9],
    [214, -18, 4.6],
    [210, -148, 5.3],
    [32, -214, 0.9],
    [-44, -218, 2.8]
  ];
  foxSpots.forEach(([x, z, ph], i) => {
    tryPlaceActor(() => createFoxActor(mats, 1.15 + (i % 2) * 0.12, castShadow), x, z, 8.2, 6.2, 0.62, ph);
  });

  // 14 Bushy-Tailed Squirrels
  const squirrelSpots: Array<[number, number, number]> = [
    [-204, 140, 0.1],
    [-196, 162, 1.2],
    [-220, 118, 2.3],
    [-208, -72, 3.4],
    [-186, -158, 4.5],
    [-92, -206, 5.1],
    [72, -204, 0.6],
    [188, -164, 1.7],
    [206, -54, 2.8],
    [208, 44, 3.9],
    [164, 152, 4.8],
    [36, 206, 5.6],
    [-76, 198, 2.1],
    [-148, 198, 3.1]
  ];
  squirrelSpots.forEach(([x, z, ph]) => {
    tryPlaceActor(() => createSquirrelActor(mats, 1.28), x, z, 3.2, 2.6, 1.35, ph);
  });

  // --- Sculpted Multi-Part 3D Birds ---
  const birds: ArticulatedBirdActor[] = [];

  // 1. High Soaring Mountain Eagles (16 sculpted 3D eagles with golden heads & splayed primaries)
  for (let i = 0; i < 16; i++) {
    const b = buildSculptedBirdMesh(
      birdGeo,
      mats.eagleBody,
      mats.eagleHead,
      mats.eagleWingTip,
      mats.eagleBeak,
      mats.eyeDark,
      birdGeo.fanTailGeo,
      1.35 + (i % 3) * 0.18
    );
    wildlifeGroup.add(b.root);
    birds.push({
      ...b,
      baseAngle: (i / 16) * Math.PI * 2 + (i % 3) * 0.25,
      radius: 95 + (i % 6) * 24,
      height: 92 + (i % 5) * 9,
      speed: 0.14 + (i % 4) * 0.025,
      flapFreq: 4.8,
      flapAmp: 0.42,
      glideBias: 0.55,
      phase: i * 1.3,
      bobAmp: 2.1
    });
  }

  // 2. Nimble Valley Swallows / Songbirds (24 sculpted dark-blue swallows with forked tails)
  for (let i = 0; i < 24; i++) {
    const b = buildSculptedBirdMesh(
      birdGeo,
      mats.swallowBack,
      mats.swallowBreast,
      mats.swallowBack,
      mats.eyeDark,
      mats.eyeDark,
      birdGeo.forkTailGeo,
      0.78 + (i % 3) * 0.1
    );
    wildlifeGroup.add(b.root);
    birds.push({
      ...b,
      baseAngle: (i / 24) * Math.PI * 2,
      radius: 176 + (i % 6) * 22,
      height: -4 + (i % 7) * 4.0,
      speed: 0.34 + (i % 5) * 0.065,
      flapFreq: 11.5,
      flapAmp: 0.58,
      glideBias: 0.15,
      phase: i * 0.9,
      bobAmp: 2.6
    });
  }

  // 3. Pale Dawn Owls / Falcons (12 sculpted white/silver birds gliding by cliffs & rotunda)
  for (let i = 0; i < 12; i++) {
    const b = buildSculptedBirdMesh(
      birdGeo,
      mats.owlWhite,
      mats.owlWhite,
      mats.owlSpeckle,
      mats.eagleBeak,
      mats.eyeDark,
      birdGeo.fanTailGeo,
      1.05 + (i % 2) * 0.15
    );
    wildlifeGroup.add(b.root);
    birds.push({
      ...b,
      baseAngle: (i / 12) * Math.PI * 2 + 0.5,
      radius: 128 + (i % 4) * 18,
      height: 46 + (i % 5) * 7.2,
      speed: -0.19 + (i % 3) * -0.04,
      flapFreq: 5.4,
      flapAmp: 0.48,
      glideBias: 0.45,
      phase: i * 1.6,
      bobAmp: 1.8
    });
  }

  // 4. Shadowed Cavern Bats (18 sculpted leathery-wing bats circling SW chasm)
  for (let i = 0; i < 18; i++) {
    const b = buildSculptedBirdMesh(
      birdGeo,
      mats.batWing,
      mats.batWing,
      mats.batWing,
      mats.eyeDark,
      mats.eyeDark,
      birdGeo.fanTailGeo,
      0.66 + (i % 2) * 0.12,
      false,
      true
    );
    wildlifeGroup.add(b.root);
    birds.push({
      ...b,
      centerX: dungeonGratePos.x + 5,
      centerZ: dungeonGratePos.z - 8,
      baseAngle: (i / 18) * Math.PI * 2,
      radius: 10 + (i % 5) * 2.5,
      height: dungeonGratePos.y + 11 + (i % 6) * 2.8,
      speed: 0.95 + (i % 4) * 0.2,
      flapFreq: 16.5,
      flapAmp: 0.68,
      glideBias: 0.0,
      phase: i * 1.9,
      bobAmp: 1.6
    });
  }

  // 5. Choreographed Hero Flyby Pair of Sculpted Golden Eagles Gliding Close to Camera (Acts I-III)
  const heroEagles: HeroFlybyEagle[] = [0, 1].map((idx) => {
    const b = buildSculptedBirdMesh(
      birdGeo,
      mats.eagleBody,
      mats.eagleHead,
      mats.eagleWingTip,
      mats.eagleBeak,
      mats.eyeDark,
      birdGeo.fanTailGeo,
      1.68 - idx * 0.14,
      true
    );
    wildlifeGroup.add(b.root);
    return {
      ...b,
      prevPos: new THREE.Vector3(),
      hasPrev: false,
      phase: idx * 1.4,
      distOffset: idx === 0 ? 18.5 : 23.5,
      latBias: idx === 0 ? -1 : 1,
      upBias: idx === 0 ? 3.0 : 4.8
    };
  });

  // Reusable zero-alloc math vectors for update loop
  const fwdVec = new THREE.Vector3();
  const rightVec = new THREE.Vector3();
  const upVec = new THREE.Vector3();
  const worldUp = new THREE.Vector3(0, 1, 0);
  const targetPos = new THREE.Vector3();
  const lookAhead = new THREE.Vector3();

  const update = (
    elapsedSec: number,
    camX: number,
    camY: number,
    camZ: number,
    lookX: number,
    lookY: number,
    lookZ: number
  ) => {
    // 1. Woodland Ground Fauna
    for (let i = 0; i < actors.length; i++) {
      const a = actors[i];
      const theta = a.phase + elapsedSec * a.speed;
      const nx = a.centerX + Math.sin(theta) * a.orbitRx;
      const nz = a.centerZ + Math.cos(theta) * a.orbitRz;
      const dx = Math.cos(theta) * a.orbitRx * a.speed;
      const dz = -Math.sin(theta) * a.orbitRz * a.speed;

      const gy = sampleGroundY(nx, nz);
      const hop = a.hopAmp > 0 ? Math.abs(Math.sin(elapsedSec * a.strideFreq + a.phase)) * a.hopAmp : 0;
      a.root.position.set(nx, gy + hop, nz);
      a.root.rotation.y = Math.atan2(dx, dz);

      const swing = Math.sin(elapsedSec * a.strideFreq + a.phase) * a.strideAmp;
      if (a.legs.length >= 4) {
        a.legs[0].rotation.x = swing;
        a.legs[1].rotation.x = -swing;
        a.legs[2].rotation.x = -swing;
        a.legs[3].rotation.x = swing;
      }
      if (a.tail) a.tail.rotation.y = Math.sin(elapsedSec * 4.5 + a.phase) * 0.25;
      if (a.head) a.head.rotation.y = Math.sin(elapsedSec * 1.6 + a.phase) * 0.16;
    }

    // 2. Sculpted Multi-Species Bird Flocks with Articulated Shoulder & Wingtip Kinematics
    for (let i = 0; i < birds.length; i++) {
      const b = birds[i];
      const ang = b.baseAngle + elapsedSec * b.speed;
      const cx = b.centerX ?? 0;
      const cz = b.centerZ ?? 0;

      const px = cx + Math.sin(ang) * b.radius;
      const py = b.height + Math.sin(elapsedSec * 1.5 + b.phase) * b.bobAmp;
      const pz = cz + Math.cos(ang) * b.radius;
      b.root.position.set(px, py, pz);

      const dirSign = b.speed >= 0 ? 1 : -1;
      b.root.rotation.set(
        Math.cos(elapsedSec * 1.5 + b.phase) * 0.08,
        ang + Math.PI * 0.5 * dirSign,
        0.22 * dirSign
      );

      // Natural alternate flapping & soaring glide cycles
      const glideCycle = Math.max(0.22, 0.5 + 0.5 * Math.sin(elapsedSec * 0.75 + b.phase));
      const flapBlend = 1 - b.glideBias * (1 - glideCycle);
      const wingAngle = 0.08 + Math.sin(elapsedSec * b.flapFreq + b.phase) * b.flapAmp * flapBlend;
      const tipLag = Math.sin(elapsedSec * b.flapFreq + b.phase - 0.55) * (b.flapAmp * 0.55) * flapBlend;

      b.wingL.rotation.z = wingAngle;
      b.wingR.rotation.z = -wingAngle;
      if (b.tipL && b.tipR) {
        b.tipL.rotation.z = tipLag;
        b.tipR.rotation.z = tipLag;
      }
      b.tail.rotation.x = Math.sin(elapsedSec * 2.2 + b.phase) * 0.09;
    }

    // 3. Close Choreographed Hero Flyby Pair of Mountain Eagles (Acts I-III, t = 2.0..22.5s)
    fwdVec.set(lookX - camX, lookY - camY, lookZ - camZ).normalize();
    rightVec.crossVectors(fwdVec, worldUp).normalize();
    upVec.crossVectors(rightVec, fwdVec).normalize();

    const flyU = Math.max(0, Math.min(1, (elapsedSec - 2.0) / 20.5));
    const inEnv = Math.min(1, Math.max(0, (elapsedSec - 2.0) / 2.2));
    const outEnv = Math.min(1, Math.max(0, (22.5 - elapsedSec) / 2.6));
    const presence = inEnv * outEnv;

    for (let k = 0; k < heroEagles.length; k++) {
      const e = heroEagles[k];
      if (presence <= 0.005) {
        e.root.visible = false;
        e.hasPrev = false;
        continue;
      }
      e.root.visible = true;

      // Sweep gracefully across the upper sky frame in clear air ahead of camera
      const sweep = -14 + flyU * 28 + Math.sin(elapsedSec * 0.65 + e.phase) * 3.2;
      const lateral = sweep * (k === 0 ? 1 : 0.78) + (1 - presence) * 32 * e.latBias + k * 4.5;
      const dist = e.distOffset + Math.cos(flyU * Math.PI * 2 + e.phase) * 3.2 + (1 - presence) * 45;
      const vertical = e.upBias + Math.sin(elapsedSec * 0.9 + e.phase) * 1.4 + (1 - presence) * 14;

      targetPos
        .set(camX, camY, camZ)
        .addScaledVector(fwdVec, dist)
        .addScaledVector(rightVec, lateral)
        .addScaledVector(upVec, vertical);

      e.root.position.copy(targetPos);

      if (e.hasPrev) {
        lookAhead.copy(targetPos).sub(e.prevPos);
        if (lookAhead.lengthSq() > 0.0001) {
          lookAhead.normalize().add(targetPos);
          e.root.lookAt(lookAhead);
          e.root.rotateZ(Math.sin(elapsedSec * 0.8 + e.phase) * 0.24 - 0.14 * e.latBias);
        }
      } else {
        e.root.lookAt(lookX + 30, lookY + 8, lookZ);
      }
      e.prevPos.copy(targetPos);
      e.hasPrev = true;

      // Expressive slow majestic eagle wingbeats alternating with soaring glides
      const glideMod = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(elapsedSec * 0.85 + e.phase));
      const flap = 0.09 + Math.sin(elapsedSec * 4.6 + e.phase) * 0.46 * glideMod;
      const tipFlex = Math.sin(elapsedSec * 4.6 + e.phase - 0.62) * 0.36 * glideMod;

      e.wingL.rotation.z = flap;
      e.wingR.rotation.z = -flap;
      e.tipL.rotation.z = tipFlex;
      e.tipR.rotation.z = tipFlex;
      e.head.rotation.y = Math.sin(elapsedSec * 1.4 + e.phase) * 0.18;
      e.tail.rotation.x = Math.sin(elapsedSec * 2.1 + e.phase) * 0.1;
    }
  };

  const dispose = () => {
    const geos = new Set<THREE.BufferGeometry>(Object.values(birdGeo));
    wildlifeGroup.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.geometry) geos.add(m.geometry);
    });
    geos.forEach((g) => g.dispose());
    Object.values(mats).forEach((m) => m.dispose());
  };

  return { update, dispose };
}
