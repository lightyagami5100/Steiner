import * as THREE from 'three';
import { VRM, VRMHumanBoneName } from '@pixiv/three-vrm';
import { CHARACTERS } from '../data/characters';
import { createToonMaterial, disableOutline } from '../engine/AnimeMaterials';
import { loadFabricMicroMaps } from '../engine/AssetTextures';
import { PlayerRig } from '../engine/PlayerController';
import { CharacterId } from '../types/game';
import { createUmbrella } from './PropModels';
import { loadVrmCharacter } from './VrmCharacterManager';

export interface HumanoidJoints {
  hips: THREE.Group;
  torso: THREE.Group;
  headGroup: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  coatPanels: THREE.Object3D[];
}

export type IdleStyle = 'default' | 'sweep' | 'phone' | 'typing' | 'arms_crossed' | 'wave';

export interface NpcActor {
  id: Exclude<CharacterId, 'okabe'>;
  group: THREE.Group;
  fallbackGroup: THREE.Group;
  vrm?: VRM;
  joints: HumanoidJoints;
  umbrella: THREE.Group;
  markerSprite: THREE.Sprite;
  markerCanvas: HTMLCanvasElement;
  markerTexture: THREE.CanvasTexture;
  lastMarkerKey: string;
  barkSprite: THREE.Sprite;
  barkCanvas: HTMLCanvasElement;
  barkTexture: THREE.CanvasTexture;
  lastBarkText: string;
}

interface FaceSpec {
  skin: string;
  eyeColor: string;
  hairColor: string;
  glasses?: boolean;
  stubble?: boolean;
  stern?: boolean;
  lashes?: boolean;
}

const FACE_SPECS: Record<CharacterId, FaceSpec> = {
  okabe: { skin: '#f3d4bf', eyeColor: '#7a5238', hairColor: '#1b1a1f', stubble: true, stern: true },
  kurisu: { skin: '#f8dac7', eyeColor: '#485999', hairColor: '#8c3128', lashes: true, stern: true },
  mayuri: { skin: '#fbe3d2', eyeColor: '#489cd6', hairColor: '#1f2b30', lashes: true },
  daru: { skin: '#f1cfbb', eyeColor: '#4d3a2f', hairColor: '#4d3728', glasses: true },
  suzuha: { skin: '#f1ceb7', eyeColor: '#4673a3', hairColor: '#6b4d3b', lashes: true, stern: true },
  faris: { skin: '#fce3d6', eyeColor: '#cf4885', hairColor: '#e67da8', lashes: true },
  luka: { skin: '#fbe3d4', eyeColor: '#755373', hairColor: '#1d2d2a', lashes: true },
  moeka: { skin: '#f3d4c5', eyeColor: '#824658', hairColor: '#8f5963', glasses: true, lashes: true },
  braun: { skin: '#dbae8c', eyeColor: '#3a2b22', hairColor: '#26201c', stubble: true, stern: true }
};

function createAnimeFaceTexture(id: CharacterId): THREE.CanvasTexture {
  const spec = FACE_SPECS[id];
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = spec.skin;
  ctx.fillRect(0, 0, 512, 512);

  // Soft anime cheek blush
  ctx.fillStyle = 'rgba(220, 130, 120, 0.16)';
  ctx.beginPath();
  ctx.ellipse(168, 304, 34, 15, 0, 0, Math.PI * 2);
  ctx.ellipse(344, 304, 34, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  const drawEye = (cx: number, cy: number, isLeft: boolean) => {
    ctx.fillStyle = '#faf9f7';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 32, 27, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = spec.eyeColor;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2, 21, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    // huke signature concentric galaxy rings
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.48)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2, 14, 16, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(15, 15, 25, 0.55)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2, 19, 22, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#13121a';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 3, 9, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx - 8, cy - 8, 6.2, 0, Math.PI * 2);
    ctx.arc(cx + 8, cy + 8, 3.0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#181416';
    ctx.lineWidth = spec.lashes ? 7.2 : 5.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 35, cy - 6);
    ctx.quadraticCurveTo(cx, cy - 33, cx + 35, cy - 4);
    ctx.stroke();

    if (spec.lashes) {
      ctx.lineWidth = 3.4;
      const tipX = isLeft ? cx - 39 : cx + 39;
      ctx.beginPath();
      ctx.moveTo(isLeft ? cx - 30 : cx + 30, cy - 8);
      ctx.lineTo(tipX, cy - 18);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(30, 24, 26, 0.52)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(cx - 20, cy + 25);
    ctx.quadraticCurveTo(cx, cy + 29, cx + 20, cy + 25);
    ctx.stroke();
  };

  drawEye(184, 250, true);
  drawEye(328, 250, false);

  // Expressive eyebrows
  ctx.strokeStyle = spec.hairColor;
  ctx.lineWidth = spec.stern ? 5.6 : 4.2;
  ctx.lineCap = 'round';
  if (spec.stern) {
    ctx.beginPath();
    ctx.moveTo(145, 202);
    ctx.lineTo(216, 216);
    ctx.moveTo(367, 202);
    ctx.lineTo(296, 216);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(148, 208);
    ctx.quadraticCurveTo(184, 195, 214, 208);
    ctx.moveTo(364, 208);
    ctx.quadraticCurveTo(328, 195, 298, 208);
    ctx.stroke();
  }

  // Subtle nose shadow
  ctx.fillStyle = 'rgba(130, 80, 65, 0.36)';
  ctx.beginPath();
  ctx.moveTo(256, 286);
  ctx.lineTo(249, 310);
  ctx.lineTo(262, 308);
  ctx.closePath();
  ctx.fill();

  // Mouth
  ctx.strokeStyle = '#4a2a28';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  if (id === 'mayuri' || id === 'faris') {
    ctx.arc(256, 344, 13, 0.15, Math.PI - 0.15);
  } else if (id === 'okabe') {
    ctx.moveTo(234, 348);
    ctx.quadraticCurveTo(258, 354, 280, 340);
  } else {
    ctx.moveTo(238, 348);
    ctx.quadraticCurveTo(256, 351, 274, 347);
  }
  ctx.stroke();

  if (spec.stubble) {
    ctx.fillStyle = 'rgba(40, 34, 32, 0.28)';
    for (let i = 0; i < 16; i++) {
      const sx = 232 + (i % 8) * 6.5;
      const sy = 382 + Math.floor(i / 8) * 7;
      ctx.fillRect(sx, sy, 2.6, 2.6);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSculptedAnimeHeadGeo(): THREE.BufferGeometry {
  // Sphere sculpted into an anime chin/jaw + planar front UV projection for crisp eyes/mouth
  const geo = new THREE.SphereGeometry(0.175, 28, 22);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Taper lower jawline into anime chin
    if (y < 0) {
      const t = Math.min(1, -y / 0.175);
      x *= 1.0 - t * 0.34;
      z *= 1.0 - t * 0.22;
      y *= 1.08;
      if (z > 0.04) z += t * 0.015;
    } else {
      x *= 0.96;
    }

    pos.setXYZ(i, x, y, z);

    // Planar front UV so face texture maps undistorted on +Z face, skin tone on sides/back
    if (z > 0.01) {
      const u = THREE.MathUtils.clamp(0.5 + x / 0.27, 0.04, 0.96);
      const v = THREE.MathUtils.clamp(0.5 + y / 0.32, 0.04, 0.96);
      uv.setXY(i, u, v);
    } else {
      // Sample solid skin corner
      uv.setXY(i, 0.04, 0.95);
    }
  }

  geo.computeVertexNormals();
  return geo;
}

function addHairStrand(
  parent: THREE.Object3D,
  points: [number, number, number][],
  radius: number,
  mat: THREE.Material
): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const geo = new THREE.TubeGeometry(curve, 12, radius, 7, false);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function buildSculptedHead(
  id: CharacterId,
  skinColor: string,
  hairColor: string,
  outlineT: number
): THREE.Group {
  const headGroup = new THREE.Group();
  const faceTex = createAnimeFaceTexture(id);
  const skinMat = createToonMaterial({ color: skinColor, outlineThickness: outlineT });
  const hairMat = createToonMaterial({ color: hairColor, outlineThickness: outlineT });

  const headMesh = new THREE.Mesh(
    createSculptedAnimeHeadGeo(),
    createToonMaterial({ map: faceTex, color: '#ffffff', outlineThickness: outlineT })
  );
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Sculpted ears
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), skinMat);
    ear.scale.set(0.45, 1.1, 0.7);
    ear.position.set(sx * 0.168, -0.02, -0.01);
    headGroup.add(ear);
  }

  // Slender neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.066, 0.14, 12), skinMat);
  neck.position.set(0, -0.2, -0.01);
  headGroup.add(neck);

  // Base hair skull cap
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.186, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat
  );
  hairCap.position.set(0, 0.02, -0.018);
  hairCap.rotation.x = -0.28;
  hairCap.castShadow = true;
  headGroup.add(hairCap);

  // Curved anime forehead bangs (5 volumetric strands)
  for (const bx of [-0.11, -0.055, 0, 0.055, 0.11]) {
    addHairStrand(
      headGroup,
      [
        [bx * 0.85, 0.165, 0.06],
        [bx, 0.13, 0.165],
        [bx * 1.08, 0.045, 0.175]
      ],
      0.026,
      hairMat
    );
  }

  // Cheek-framing volumetric side locks
  for (const sx of [-1, 1]) {
    addHairStrand(
      headGroup,
      [
        [sx * 0.15, 0.1, 0.06],
        [sx * 0.168, -0.02, 0.095],
        [sx * 0.145, -0.15, 0.085]
      ],
      0.028,
      hairMat
    );
  }

  // 3D Glasses for Daru & Moeka
  if (id === 'daru' || id === 'moeka') {
    const frameMat = createToonMaterial({ color: '#d8e0eb', outlineThickness: 0.0012 });
    for (const gx of [-0.065, 0.065]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.006, 6, 14), frameMat);
      rim.position.set(gx, 0.01, 0.174);
      headGroup.add(rim);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.008, 0.008), frameMat);
    bridge.position.set(0, 0.015, 0.176);
    headGroup.add(bridge);
  }

  // Character-specific 3D hair & headwear
  if (id === 'okabe') {
    const spikes: [number, number, number, number, number, number][] = [
      [-0.1, 0.17, 0.02, -0.14, 0.27, -0.05],
      [0, 0.18, 0.0, 0, 0.29, -0.07],
      [0.1, 0.17, 0.02, 0.14, 0.27, -0.05],
      [-0.08, 0.12, -0.12, -0.13, 0.21, -0.22],
      [0.08, 0.12, -0.12, 0.13, 0.21, -0.22]
    ];
    for (const [x1, y1, z1, x2, y2, z2] of spikes) {
      addHairStrand(
        headGroup,
        [
          [x1, y1, z1],
          [(x1 + x2) * 0.5, (y1 + y2) * 0.5 + 0.015, (z1 + z2) * 0.5],
          [x2, y2, z2]
        ],
        0.024,
        hairMat
      );
    }
  } else if (id === 'kurisu' || id === 'moeka') {
    // Long flowing back strands
    for (let i = -3; i <= 3; i++) {
      const bx = i * 0.052;
      addHairStrand(
        headGroup,
        [
          [bx, 0.1, -0.12],
          [bx * 1.15, -0.16, -0.17],
          [bx * 1.2, -0.45, -0.15]
        ],
        0.038,
        hairMat
      );
    }
    // Iconic front shoulder strands
    for (const sx of [-1, 1]) {
      addHairStrand(
        headGroup,
        [
          [sx * 0.14, 0.06, 0.08],
          [sx * 0.15, -0.16, 0.11],
          [sx * 0.12, -0.34, 0.1]
        ],
        0.022,
        hairMat
      );
    }
  } else if (id === 'mayuri') {
    for (let i = -3; i <= 3; i++) {
      const bx = i * 0.052;
      addHairStrand(
        headGroup,
        [
          [bx, 0.08, -0.11],
          [bx * 1.18, -0.06, -0.15],
          [bx * 1.25, -0.15, -0.1]
        ],
        0.036,
        hairMat
      );
    }
    // Sculpted cloche sunhat + pink ribbon (Reference Image 2)
    const hatMat = createToonMaterial({ color: '#8bbce0', outlineThickness: outlineT });
    const ribbonMat = createToonMaterial({ color: '#f2bfd1', outlineThickness: outlineT });
    const hatPts = [
      new THREE.Vector2(0.0, 0.25),
      new THREE.Vector2(0.14, 0.23),
      new THREE.Vector2(0.195, 0.14),
      new THREE.Vector2(0.29, 0.08)
    ];
    const hat = new THREE.Mesh(new THREE.LatheGeometry(hatPts, 24), hatMat);
    hat.position.set(0, 0.03, -0.015);
    hat.rotation.x = -0.14;
    const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.198, 0.018, 8, 22), ribbonMat);
    ribbon.rotation.x = Math.PI / 2 - 0.14;
    ribbon.position.set(0, 0.16, -0.02);
    headGroup.add(hat, ribbon);
  } else if (id === 'luka') {
    for (let i = -3; i <= 3; i++) {
      const bx = i * 0.05;
      addHairStrand(
        headGroup,
        [
          [bx, 0.09, -0.1],
          [bx * 1.12, -0.06, -0.15],
          [bx * 1.15, -0.16, -0.1]
        ],
        0.035,
        hairMat
      );
    }
    const clip = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.02, 0.02),
      createToonMaterial({ color: '#e2e8f0', outlineThickness: 0.0012 })
    );
    clip.position.set(-0.1, 0.135, 0.13);
    clip.rotation.z = -0.32;
    const choker = new THREE.Mesh(
      new THREE.TorusGeometry(0.062, 0.008, 6, 16),
      createToonMaterial({ color: '#1b1d22', outlineThickness: 0.0012 })
    );
    choker.rotation.x = Math.PI / 2;
    choker.position.set(0, -0.19, -0.01);
    headGroup.add(clip, choker);
  } else if (id === 'faris') {
    const bandMat = createToonMaterial({ color: '#1e1f28', outlineThickness: outlineT });
    const innerMat = createToonMaterial({ color: '#ff96cd', outlineThickness: 0.0015 });
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.125, 4), bandMat);
      ear.position.set(sx * 0.13, 0.22, 0.02);
      ear.rotation.z = -sx * 0.26;
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.075, 4), innerMat);
      inner.position.set(sx * 0.13, 0.21, 0.045);
      inner.rotation.z = -sx * 0.26;
      headGroup.add(ear, inner);
      // Long curved pink twin-tails
      addHairStrand(
        headGroup,
        [
          [sx * 0.16, 0.11, -0.04],
          [sx * 0.27, -0.08, -0.08],
          [sx * 0.24, -0.4, -0.06]
        ],
        0.046,
        hairMat
      );
    }
  } else if (id === 'suzuha') {
    for (const sx of [-1, 1]) {
      addHairStrand(
        headGroup,
        [
          [sx * 0.15, 0.04, 0.0],
          [sx * 0.17, -0.16, 0.07],
          [sx * 0.15, -0.34, 0.09]
        ],
        0.032,
        hairMat
      );
    }
  } else if (id === 'daru') {
    const capMat = createToonMaterial({ color: '#e8b648', outlineThickness: outlineT });
    const capDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.195, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
      capMat
    );
    capDome.position.set(0, 0.07, 0);
    const visor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.21, 0.025, 16, 1, false, -0.85, 1.7),
      capMat
    );
    visor.position.set(0, 0.1, 0.09);
    visor.rotation.x = 0.12;
    headGroup.add(capDome, visor);
    for (const sx of [-1, 1]) {
      addHairStrand(
        headGroup,
        [
          [sx * 0.16, 0.04, -0.02],
          [sx * 0.23, -0.02, -0.04],
          [sx * 0.21, -0.08, -0.06]
        ],
        0.032,
        hairMat
      );
    }
  }

  return headGroup;
}

function buildArticulatedHumanoid(
  id: CharacterId,
  skinColor: string,
  hairColor: string,
  torsoColor: string,
  legColor: string,
  armColor: string,
  shoeColor: string,
  widthScale = 1.0,
  heightScale = 1.0,
  outlineT = 0.0032
): { root: THREE.Group; joints: HumanoidJoints } {
  const root = new THREE.Group();
  root.scale.set(widthScale, heightScale, widthScale);

  const fabric = loadFabricMicroMaps(4, 4);
  const createClothMat = (col: string) => {
    const m = createToonMaterial({ color: col, outlineThickness: outlineT });
    m.bumpMap = fabric.normalMap;
    m.bumpScale = 0.008;
    return m;
  };

  const skinMat = createToonMaterial({ color: skinColor, outlineThickness: outlineT });
  const torsoMat = createClothMat(torsoColor);
  const legMat = id === 'mayuri' || id === 'faris' || id === 'kurisu' ? skinMat : createClothMat(legColor);
  const armMat = armColor === skinColor ? skinMat : createClothMat(armColor);
  const shoeMat = createToonMaterial({ color: shoeColor, outlineThickness: outlineT });

  // Ground contact shadow disc
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.36, 18),
    disableOutline(
      new THREE.MeshBasicMaterial({ color: '#080a0f', transparent: true, opacity: 0.32, depthWrite: false })
    )
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.02;
  root.add(shadowDisc);

  // Hips / Pelvis root at y = 0.88
  const hips = new THREE.Group();
  hips.position.set(0, 0.88, 0);
  root.add(hips);

  const pelvis = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.15, 0.16, 14),
    id === 'kurisu' || id === 'suzuha' ? createToonMaterial({ color: '#22252e', outlineThickness: outlineT }) : legMat
  );
  pelvis.scale.set(1.15, 1.0, 0.72);
  pelvis.castShadow = true;
  hips.add(pelvis);

  // Sculpted Lathe torso
  const torso = new THREE.Group();
  torso.position.set(0, 0.06, 0);
  hips.add(torso);

  const torsoPts = [
    new THREE.Vector2(0.135, 0),
    new THREE.Vector2(0.125, 0.16),
    new THREE.Vector2(0.165, 0.42),
    new THREE.Vector2(0.15, 0.52),
    new THREE.Vector2(0.06, 0.56)
  ];
  const chest = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 18), torsoMat);
  chest.scale.set(1.18, 1.0, 0.74);
  chest.castShadow = true;
  torso.add(chest);

  const headGroup = buildSculptedHead(id, skinColor, hairColor, outlineT);
  headGroup.position.set(0, 0.72, 0.01);
  torso.add(headGroup);

  // Articulated Arms (Shoulder -> Upper Arm -> Elbow -> Forearm -> Hand)
  const makeArm = (sx: number) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(sx * 0.22, 0.47, 0);
    torso.add(shoulder);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.22, 4, 10), armMat);
    upper.position.set(0, -0.14, 0);
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.27, 0);
    shoulder.add(elbow);

    const forearmMat = id === 'mayuri' || id === 'faris' || id === 'daru' || id === 'braun' ? skinMat : armMat;
    const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.2, 4, 10), forearmMat);
    lower.position.set(0, -0.12, 0);
    lower.castShadow = true;
    elbow.add(lower);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), skinMat);
    hand.position.set(0, -0.26, 0);
    elbow.add(hand);

    return { shoulder, elbow, hand };
  };

  const lArm = makeArm(-1);
  const rArm = makeArm(1);

  // Articulated Legs (Hip -> Thigh -> Knee -> Shin -> Foot)
  const makeLeg = (sx: number) => {
    const hip = new THREE.Group();
    hip.position.set(sx * 0.1, -0.04, 0);
    hips.add(hip);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.3, 4, 12), legMat);
    thigh.position.set(0, -0.2, 0);
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.4, 0);
    hip.add(knee);

    const shinMat = id === 'kurisu' ? createToonMaterial({ color: '#2b2428', outlineThickness: outlineT }) : legMat;
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.3, 4, 12), shinMat);
    shin.position.set(0, -0.19, 0);
    shin.castShadow = true;
    knee.add(shin);

    // Sculpted 3D footwear flush at y ≈ -0.44 (world y = 0)
    const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.12, 4, 10), shoeMat);
    shoe.rotation.x = Math.PI / 2;
    shoe.position.set(0, -0.39, 0.045);
    shoe.castShadow = true;
    knee.add(shoe);

    return { hip, knee };
  };

  const lLeg = makeLeg(-1);
  const rLeg = makeLeg(1);

  const coatPanels: THREE.Object3D[] = [];

  // Iconic tailored 3D outfits
  if (id === 'okabe') {
    const coatMat = createToonMaterial({ color: '#edf0f5', outlineThickness: outlineT });
    for (const sx of [-1, 1]) {
      const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.52, 0.14), coatMat);
      lapel.position.set(sx * 0.135, 0.27, 0.045);
      lapel.castShadow = true;
      torso.add(lapel);

      const frontSkirt = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.44, 0.05), coatMat);
      frontSkirt.position.set(sx * 0.13, -0.2, 0.08);
      frontSkirt.castShadow = true;
      hips.add(frontSkirt);
      coatPanels.push(frontSkirt);
    }
    const backSkirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.24, 0.48, 12, 1, false, Math.PI * 0.65, Math.PI * 0.7),
      coatMat
    );
    backSkirt.scale.set(1.16, 1.0, 0.76);
    backSkirt.position.set(0, -0.21, -0.02);
    backSkirt.castShadow = true;
    hips.add(backSkirt);
    coatPanels.push(backSkirt);
  } else if (id === 'kurisu') {
    const tie = new THREE.Mesh(
      new THREE.BoxGeometry(0.045, 0.32, 0.03),
      createToonMaterial({ color: '#b82525', outlineThickness: outlineT })
    );
    tie.position.set(0, 0.3, 0.125);
    const jacketMat = createToonMaterial({ color: '#c4ae88', outlineThickness: outlineT });
    for (const sx of [-1, 1]) {
      const strap = new THREE.Mesh(
        new THREE.TorusGeometry(0.058, 0.012, 6, 12),
        createToonMaterial({ color: '#3b2424', outlineThickness: 0.0015 })
      );
      strap.rotation.x = Math.PI / 2;
      strap.position.set(0, -0.14, 0);
      (sx < 0 ? lArm.shoulder : rArm.shoulder).add(strap);

      const jacketSide = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.42, 0.14), jacketMat);
      jacketSide.position.set(sx * 0.17, 0.24, -0.01);
      torso.add(jacketSide);
    }
    // Knee-high cuffed boots
    const bootMat = createToonMaterial({ color: '#2b221e', outlineThickness: outlineT });
    for (const k of [lLeg.knee, rLeg.knee]) {
      const bootShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.06, 0.28, 12), bootMat);
      bootShaft.position.set(0, -0.24, 0);
      k.add(bootShaft);
    }
  } else if (id === 'mayuri') {
    const dressMat = createToonMaterial({ color: '#7cc6f0', outlineThickness: outlineT });
    const skirtPts = [
      new THREE.Vector2(0.15, 0.05),
      new THREE.Vector2(0.24, -0.14),
      new THREE.Vector2(0.32, -0.36)
    ];
    const skirt = new THREE.Mesh(new THREE.LatheGeometry(skirtPts, 20), dressMat);
    skirt.castShadow = true;
    hips.add(skirt);
    coatPanels.push(skirt);
    const bow = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.06, 0.04),
      createToonMaterial({ color: '#263452', outlineThickness: 0.0015 })
    );
    bow.position.set(0, 0.44, 0.12);
    torso.add(bow);
  } else if (id === 'luka') {
    const hakamaMat = createToonMaterial({ color: '#bf2626', outlineThickness: outlineT });
    const hakamaPts = [
      new THREE.Vector2(0.155, 0.04),
      new THREE.Vector2(0.21, -0.25),
      new THREE.Vector2(0.25, -0.68)
    ];
    const hakama = new THREE.Mesh(new THREE.LatheGeometry(hakamaPts, 20), hakamaMat);
    hakama.castShadow = true;
    hips.add(hakama);
    coatPanels.push(hakama);
  } else if (id === 'faris') {
    const skirtMat = createToonMaterial({ color: '#21222e', outlineThickness: outlineT });
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.34, 0.4, 18), skirtMat);
    skirt.position.set(0, -0.16, 0);
    const apron = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.34, 0.04),
      createToonMaterial({ color: '#ffffff', outlineThickness: outlineT })
    );
    apron.position.set(0, -0.12, 0.17);
    hips.add(skirt, apron);
    coatPanels.push(skirt);
  } else if (id === 'moeka') {
    const phone = new THREE.Mesh(
      new THREE.BoxGeometry(0.065, 0.12, 0.025),
      createToonMaterial({ color: '#9cd1ff', emissive: '#4ea8ff', emissiveIntensity: 1.4, noOutline: true })
    );
    phone.position.set(0, -0.02, 0.05);
    rArm.hand.add(phone);
  }

  return {
    root,
    joints: {
      hips,
      torso,
      headGroup,
      leftShoulder: lArm.shoulder,
      leftElbow: lArm.elbow,
      rightShoulder: rArm.shoulder,
      rightElbow: rArm.elbow,
      leftHip: lLeg.hip,
      leftKnee: lLeg.knee,
      rightHip: rLeg.hip,
      rightKnee: rLeg.knee,
      coatPanels
    }
  };
}

export function animateHumanoid(
  joints: HumanoidJoints,
  walkPhase: number,
  isMoving: boolean,
  isSprinting: boolean,
  onGround: boolean,
  elapsed: number,
  idleStyle: IdleStyle = 'default',
  holdingUmbrella = false
): void {
  if (!onGround) {
    joints.hips.position.y = 0.88;
    joints.leftHip.rotation.x = -0.45;
    joints.leftKnee.rotation.x = 0.85;
    joints.rightHip.rotation.x = 0.25;
    joints.rightKnee.rotation.x = 0.4;
    joints.leftShoulder.rotation.x = -0.5;
    joints.rightShoulder.rotation.x = -0.5;
    return;
  }

  if (isMoving) {
    const stride = isSprinting ? 0.82 : 0.56;
    const s = Math.sin(walkPhase);
    const c = Math.cos(walkPhase);

    // Pelvis bounce + hip sway
    joints.hips.position.y = 0.88 + Math.abs(c) * (isSprinting ? 0.055 : 0.032);
    joints.torso.rotation.x = isSprinting ? 0.18 : 0.06;
    joints.torso.rotation.y = s * 0.09;

    // Legs & realistic knee bend
    joints.leftHip.rotation.x = s * stride;
    joints.rightHip.rotation.x = -s * stride;
    joints.leftKnee.rotation.x = Math.max(0, -s * 0.78 + 0.15);
    joints.rightKnee.rotation.x = Math.max(0, s * 0.78 + 0.15);

    // Arms & elbow flex (right arm holds umbrella forward if raining)
    joints.leftShoulder.rotation.x = -s * stride * 0.75;
    joints.leftShoulder.rotation.z = 0;
    joints.leftElbow.rotation.x = -0.32 - Math.max(0, s * 0.35);
    if (holdingUmbrella) {
      joints.rightShoulder.rotation.x = -0.78;
      joints.rightShoulder.rotation.z = 0.05;
      joints.rightElbow.rotation.x = -0.75;
    } else {
      joints.rightShoulder.rotation.x = s * stride * 0.75;
      joints.rightShoulder.rotation.z = 0;
      joints.rightElbow.rotation.x = -0.32 - Math.max(0, -s * 0.35);
    }

    for (const panel of joints.coatPanels) {
      panel.rotation.x = 0.08 + Math.abs(s) * (isSprinting ? 0.26 : 0.12);
    }
  } else {
    // Calm anime idle breathing + contextual NPC pose
    const breath = Math.sin(elapsed * 2.1);
    joints.hips.position.y = 0.88 + breath * 0.006;
    joints.torso.rotation.x = 0;
    joints.torso.rotation.y = 0;
    joints.leftHip.rotation.x = 0;
    joints.rightHip.rotation.x = 0;
    joints.leftKnee.rotation.x = 0;
    joints.rightKnee.rotation.x = 0;
    joints.leftShoulder.rotation.z = 0;
    joints.rightShoulder.rotation.z = 0;

    if (holdingUmbrella) {
      joints.leftShoulder.rotation.x = breath * 0.03;
      joints.leftElbow.rotation.x = -0.14;
      joints.rightShoulder.rotation.x = -0.82;
      joints.rightElbow.rotation.x = -0.74;
    } else if (idleStyle === 'wave') {
      joints.leftShoulder.rotation.x = breath * 0.04;
      joints.leftElbow.rotation.x = -0.15;
      joints.rightShoulder.rotation.x = -2.45;
      joints.rightShoulder.rotation.z = 0.35 + Math.sin(elapsed * 7.5) * 0.26;
      joints.rightElbow.rotation.x = -0.45 + Math.sin(elapsed * 7.5) * 0.2;
    } else if (idleStyle === 'phone') {
      joints.leftShoulder.rotation.x = 0.04;
      joints.leftElbow.rotation.x = -0.18;
      joints.rightShoulder.rotation.x = -0.72 + Math.sin(elapsed * 5.2) * 0.03;
      joints.rightElbow.rotation.x = -1.05 + Math.sin(elapsed * 8.0) * 0.04;
      joints.torso.rotation.x = 0.06;
    } else if (idleStyle === 'typing') {
      joints.leftShoulder.rotation.x = -0.62 + Math.sin(elapsed * 12) * 0.05;
      joints.rightShoulder.rotation.x = -0.62 + Math.cos(elapsed * 13) * 0.05;
      joints.leftElbow.rotation.x = -0.95;
      joints.rightElbow.rotation.x = -0.95;
    } else if (idleStyle === 'arms_crossed') {
      joints.leftShoulder.rotation.x = -0.58;
      joints.leftShoulder.rotation.z = -0.42;
      joints.leftElbow.rotation.x = -1.05;
      joints.rightShoulder.rotation.x = -0.58;
      joints.rightShoulder.rotation.z = 0.42;
      joints.rightElbow.rotation.x = -1.05;
    } else if (idleStyle === 'sweep') {
      const sw = Math.sin(elapsed * 2.8);
      joints.torso.rotation.y = sw * 0.24;
      joints.leftShoulder.rotation.x = -0.45 + sw * 0.16;
      joints.rightShoulder.rotation.x = -0.55 - sw * 0.16;
      joints.leftElbow.rotation.x = -0.45;
      joints.rightElbow.rotation.x = -0.5;
    } else {
      joints.leftShoulder.rotation.x = breath * 0.03;
      joints.rightShoulder.rotation.x = -breath * 0.03;
      joints.leftElbow.rotation.x = -0.14;
      joints.rightElbow.rotation.x = -0.14;
    }
    for (const panel of joints.coatPanels) {
      panel.rotation.x = 0.02 + Math.abs(breath) * 0.02;
    }
  }
}

export function createOkabeRig(): PlayerRig {
  const { root, joints } = buildArticulatedHumanoid(
    'okabe',
    '#f3d4bf',
    '#1b1a1f',
    '#7d8287',
    '#3b332b',
    '#edf0f5',
    '#1b1c21',
    1.0,
    1.0,
    0.0032
  );
  const rig: PlayerRig = { group: root, fallbackGroup: hipsParentOf(root), joints };
  void loadVrmCharacter('okabe')
    .then((vrm) => {
      rig.fallbackGroup.visible = false;
      rig.vrm = vrm;
      rig.group.add(vrm.scene);
    })
    .catch(() => {
      // keep fallback articulated rig
    });
  return rig;
}

function hipsParentOf(root: THREE.Group): THREE.Group {
  const wrap = new THREE.Group();
  const toMove = [...root.children];
  toMove.forEach((c) => wrap.add(c));
  root.add(wrap);
  return wrap;
}

export function createNpcActor(id: Exclude<CharacterId, 'okabe'>): NpcActor {
  const def = CHARACTERS[id];
  const wScale = id === 'daru' ? 1.24 : id === 'braun' ? 1.15 : 0.94;
  const legColor =
    id === 'luka' ? def.accentColor : id === 'mayuri' || id === 'faris' || id === 'kurisu' ? def.skinColor : '#1d212b';
  const armColor =
    id === 'kurisu' || id === 'suzuha' || id === 'luka' || id === 'daru' || id === 'braun'
      ? def.outfitColor
      : def.skinColor;
  const torsoColor = id === 'kurisu' ? '#f2f3f5' : def.outfitColor;
  const shoeColor = id === 'mayuri' ? '#edf0f5' : id === 'suzuha' ? '#3a66a8' : '#1b1d24';

  const { root, joints } = buildArticulatedHumanoid(
    id,
    def.skinColor,
    def.hairColor,
    torsoColor,
    legColor,
    armColor,
    shoeColor,
    wScale,
    def.heightScale,
    0.0032
  );

  // Umbrella for Tokyo summer showers (attached to right elbow/hand)
  const umbrellaColors: Record<Exclude<CharacterId, 'okabe'>, string> = {
    kurisu: '#9c3232',
    mayuri: '#7cc6f0',
    daru: '#3f5d45',
    suzuha: '#dff2ff',
    faris: '#f280b8',
    luka: '#a63333',
    moeka: '#2d3140',
    braun: '#332924'
  };
  const umbrella = createUmbrella(umbrellaColors[id]);
  umbrella.position.set(0, -0.24, 0.05);
  umbrella.rotation.x = 1.48;
  umbrella.visible = false;
  joints.rightElbow.add(umbrella);

  const fallbackGroup = hipsParentOf(root);

  // Floating Nameplate + Quest Marker Sprite (never hidden when VRM swaps in)
  const markerCanvas = document.createElement('canvas');
  markerCanvas.width = 256;
  markerCanvas.height = 84;
  const markerTexture = new THREE.CanvasTexture(markerCanvas);
  markerTexture.colorSpace = THREE.SRGBColorSpace;
  const spriteMat = disableOutline(
    new THREE.SpriteMaterial({ map: markerTexture, transparent: true, depthTest: false })
  );
  const markerSprite = new THREE.Sprite(spriteMat);
  markerSprite.position.set(0, 2.28 * def.heightScale, 0);
  markerSprite.scale.set(2.15, 0.7, 1);
  root.add(markerSprite);

  // Ambient Overhead Speech Bark Bubble Sprite
  const barkCanvas = document.createElement('canvas');
  barkCanvas.width = 440;
  barkCanvas.height = 110;
  const barkTexture = new THREE.CanvasTexture(barkCanvas);
  barkTexture.colorSpace = THREE.SRGBColorSpace;
  const barkMat = disableOutline(
    new THREE.SpriteMaterial({ map: barkTexture, transparent: true, depthTest: false })
  );
  const barkSprite = new THREE.Sprite(barkMat);
  barkSprite.position.set(0, 2.86 * def.heightScale, 0);
  barkSprite.scale.set(3.4, 0.85, 1);
  barkSprite.visible = false;
  root.add(barkSprite);

  const actor: NpcActor = {
    id,
    group: root,
    fallbackGroup,
    joints,
    umbrella,
    markerSprite,
    markerCanvas,
    markerTexture,
    lastMarkerKey: '',
    barkSprite,
    barkCanvas,
    barkTexture,
    lastBarkText: ''
  };

  void loadVrmCharacter(id)
    .then((vrm) => {
      fallbackGroup.visible = false;
      actor.vrm = vrm;
      root.add(vrm.scene);
      const rHand = vrm.humanoid?.getNormalizedBoneNode(VRMHumanBoneName.RightHand);
      if (rHand) {
        umbrella.position.set(0, -0.04, 0.05);
        umbrella.rotation.set(1.48, 0, 0);
        rHand.add(umbrella);
      }
    })
    .catch(() => {
      // keep fallback articulated rig
    });

  return actor;
}

export function updateNpcBark(actor: NpcActor, text: string | null): void {
  if (!text) {
    actor.barkSprite.visible = false;
    return;
  }
  actor.barkSprite.visible = true;
  if (actor.lastBarkText === text) return;
  actor.lastBarkText = text;

  const ctx = actor.barkCanvas.getContext('2d')!;
  ctx.clearRect(0, 0, 440, 110);

  ctx.fillStyle = 'rgba(14, 18, 28, 0.9)';
  ctx.beginPath();
  ctx.roundRect(14, 10, 412, 72, 16);
  ctx.fill();
  ctx.strokeStyle = '#ff9a42';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Speech pointer triangle
  ctx.fillStyle = 'rgba(14, 18, 28, 0.9)';
  ctx.beginPath();
  ctx.moveTo(206, 82);
  ctx.lineTo(220, 102);
  ctx.lineTo(234, 82);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#f8f5ef';
  ctx.font = 'bold 21px "Rajdhani", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 220, 46, 384);

  actor.barkTexture.needsUpdate = true;
}

export function updateNpcMarker(actor: NpcActor, name: string, badge: '!' | '?' | ''): void {
  const key = `${name}_${badge}`;
  if (actor.lastMarkerKey === key) return;
  actor.lastMarkerKey = key;

  const ctx = actor.markerCanvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 84);

  if (badge) {
    ctx.fillStyle = badge === '!' ? '#ff7a1a' : '#3de0c8';
    ctx.beginPath();
    ctx.arc(128, 22, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#090b10';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badge, 128, 23);
  }

  ctx.fillStyle = 'rgba(11, 13, 18, 0.82)';
  ctx.fillRect(18, 44, 220, 32);
  ctx.strokeStyle = badge === '!' ? '#ff7a1a' : 'rgba(255,255,255,0.32)';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 44, 220, 32);

  ctx.fillStyle = '#f5f2eb';
  ctx.font = 'bold 18px "Rajdhani", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, 128, 60, 206);

  actor.markerTexture.needsUpdate = true;
}
