import * as THREE from 'three';
import { CHARACTERS } from '../data/characters';
import { createToonMaterial, disableOutline } from '../engine/AnimeMaterials';
import { PlayerRig } from '../engine/PlayerController';
import { CharacterId } from '../types/game';

export interface NpcActor {
  id: Exclude<CharacterId, 'okabe'>;
  group: THREE.Group;
  cutoutQuad: THREE.Mesh;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  markerSprite: THREE.Sprite;
  markerCanvas: HTMLCanvasElement;
  markerTexture: THREE.CanvasTexture;
  lastMarkerKey: string;
}

const charTexLoader = new THREE.TextureLoader();

function createContactShadowDisc(radius = 0.42): THREE.Mesh {
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 18),
    disableOutline(
      new THREE.MeshBasicMaterial({
        color: '#090b10',
        transparent: true,
        opacity: 0.34,
        depthWrite: false
      })
    )
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.025;
  return disc;
}

function buildCutoutQuad(height: number): {
  quad: THREE.Mesh;
  mat: THREE.MeshToonMaterial;
  depthMat: THREE.MeshDepthMaterial;
} {
  const geo = new THREE.PlaneGeometry(height * 0.54, height);
  geo.translate(0, height * 0.5, 0);
  const mat = createToonMaterial({
    color: '#ffffff',
    side: THREE.DoubleSide,
    noOutline: true
  });
  mat.alphaTest = 0.38;
  const depthMat = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    alphaTest: 0.38
  });
  const quad = new THREE.Mesh(geo, mat);
  quad.castShadow = true;
  quad.customDepthMaterial = depthMat;
  quad.visible = false;
  return { quad, mat, depthMat };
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
  okabe: { skin: '#f2d3be', eyeColor: '#785038', hairColor: '#1b1a1f', stubble: true, stern: true },
  kurisu: { skin: '#f7d9c6', eyeColor: '#485999', hairColor: '#8c3128', lashes: true, stern: true },
  mayuri: { skin: '#fae1cf', eyeColor: '#489cd6', hairColor: '#1f2b30', lashes: true },
  daru: { skin: '#f0ceba', eyeColor: '#4d3a2f', hairColor: '#4d3728', glasses: true },
  suzuha: { skin: '#f0cdb6', eyeColor: '#4673a3', hairColor: '#6b4d3b', lashes: true, stern: true },
  faris: { skin: '#fbe1d3', eyeColor: '#cf4885', hairColor: '#e67da8', lashes: true },
  luka: { skin: '#fae2d2', eyeColor: '#755373', hairColor: '#1d2d2a', lashes: true },
  moeka: { skin: '#f2d3c4', eyeColor: '#824658', hairColor: '#8f5963', glasses: true, lashes: true },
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

  ctx.fillStyle = 'rgba(215, 130, 115, 0.14)';
  ctx.beginPath();
  ctx.ellipse(196, 305, 22, 11, 0, 0, Math.PI * 2);
  ctx.ellipse(316, 305, 22, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  const drawEye = (cx: number, cy: number, isLeft: boolean) => {
    ctx.fillStyle = '#faf9f7';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 22, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = spec.eyeColor;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 1, 14, 17, 0, 0, Math.PI * 2);
    ctx.fill();

    // huke signature concentric galaxy rings inside iris
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 1, 10, 12, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(15, 15, 25, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 1, 13, 16, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#14131c';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2, 6, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx - 5, cy - 6, 4.2, 0, Math.PI * 2);
    ctx.arc(cx + 5, cy + 6, 2.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#1a1618';
    ctx.lineWidth = spec.lashes ? 5.2 : 4.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 24, cy - 4);
    ctx.quadraticCurveTo(cx, cy - 23, cx + 24, cy - 3);
    ctx.stroke();

    if (spec.lashes) {
      ctx.lineWidth = 2.6;
      const tipX = isLeft ? cx - 26 : cx + 26;
      ctx.beginPath();
      ctx.moveTo(isLeft ? cx - 21 : cx + 21, cy - 6);
      ctx.lineTo(tipX, cy - 13);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(30, 24, 26, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy + 18);
    ctx.quadraticCurveTo(cx, cy + 21, cx + 14, cy + 18);
    ctx.stroke();
  };

  drawEye(212, 266, true);
  drawEye(300, 266, false);

  ctx.strokeStyle = spec.hairColor;
  ctx.lineWidth = spec.stern ? 4.2 : 3.0;
  ctx.lineCap = 'round';
  if (spec.stern) {
    ctx.beginPath();
    ctx.moveTo(186, 232);
    ctx.lineTo(234, 242);
    ctx.moveTo(326, 232);
    ctx.lineTo(278, 242);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(188, 236);
    ctx.quadraticCurveTo(212, 226, 232, 236);
    ctx.moveTo(324, 236);
    ctx.quadraticCurveTo(300, 226, 280, 236);
    ctx.stroke();
  }

  if (spec.glasses) {
    ctx.strokeStyle = '#d4dce6';
    ctx.lineWidth = 3.2;
    ctx.strokeRect(184, 246, 56, 36);
    ctx.strokeRect(272, 246, 56, 36);
    ctx.beginPath();
    ctx.moveTo(240, 263);
    ctx.lineTo(272, 263);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(130, 80, 65, 0.35)';
  ctx.beginPath();
  ctx.moveTo(256, 290);
  ctx.lineTo(251, 306);
  ctx.lineTo(260, 305);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#472a28';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  if (id === 'mayuri' || id === 'faris') {
    ctx.arc(256, 326, 9, 0.15, Math.PI - 0.15);
  } else if (id === 'okabe') {
    ctx.moveTo(240, 330);
    ctx.quadraticCurveTo(258, 334, 273, 324);
  } else {
    ctx.moveTo(243, 330);
    ctx.quadraticCurveTo(256, 332, 269, 329);
  }
  ctx.stroke();

  if (spec.stubble) {
    ctx.fillStyle = 'rgba(40, 34, 32, 0.25)';
    for (let i = 0; i < 14; i++) {
      const sx = 242 + (i % 7) * 4.5;
      const sy = 352 + Math.floor(i / 7) * 5;
      ctx.fillRect(sx, sy, 2, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildAnimeHead(
  id: CharacterId,
  skinColor: string,
  hairColor: string,
  outlineThickness = 0.0034
): THREE.Group {
  const headGroup = new THREE.Group();
  const faceTex = createAnimeFaceTexture(id);

  const faceMat = createToonMaterial({
    map: faceTex,
    color: '#ffffff',
    outlineThickness
  });
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.185, 22, 18), faceMat);
  headMesh.scale.set(0.95, 1.04, 0.96);
  headMesh.rotation.y = -Math.PI / 2;
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.075, 0.14, 12),
    createToonMaterial({ color: skinColor, outlineThickness })
  );
  neck.position.set(0, -0.19, 0);
  headGroup.add(neck);

  const hairMat = createToonMaterial({ color: hairColor, outlineThickness });

  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.198, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat
  );
  hairCrown.position.set(0, 0.025, -0.015);
  hairCrown.rotation.x = -0.25;
  hairCrown.castShadow = true;
  headGroup.add(hairCrown);

  for (const bx of [-0.09, 0, 0.09]) {
    const bang = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 5), hairMat);
    bang.position.set(bx, 0.1, 0.155);
    bang.rotation.x = Math.PI + 0.18;
    bang.rotation.z = bx * -1.4;
    headGroup.add(bang);
  }

  for (const sx of [-1, 1]) {
    const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.16, 4, 8), hairMat);
    lock.position.set(sx * 0.16, -0.02, 0.07);
    lock.rotation.z = sx * 0.12;
    headGroup.add(lock);
  }

  if (id === 'okabe') {
    for (const [ax, ay, az, rz] of [
      [-0.08, 0.21, -0.04, 0.35],
      [0.0, 0.23, -0.06, 0.05],
      [0.09, 0.2, -0.05, -0.38]
    ]) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 5), hairMat);
      spike.position.set(ax, ay, az);
      spike.rotation.z = rz;
      spike.rotation.x = -0.3;
      headGroup.add(spike);
    }
  } else if (id === 'kurisu' || id === 'moeka') {
    const backCascade = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.56, 14), hairMat);
    backCascade.scale.set(1.0, 1.0, 0.52);
    backCascade.position.set(0, -0.22, -0.11);
    headGroup.add(backCascade);
    const frontStrand = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.28, 4, 8), hairMat);
    frontStrand.position.set(-0.14, -0.22, 0.09);
    headGroup.add(frontStrand);
  } else if (id === 'mayuri') {
    const bob = new THREE.Mesh(new THREE.SphereGeometry(0.205, 16, 12), hairMat);
    bob.scale.set(1.05, 0.88, 1.0);
    bob.position.set(0, -0.03, -0.04);
    headGroup.add(bob);

    const hatMat = createToonMaterial({ color: '#8abce0', outlineThickness });
    const ribbonMat = createToonMaterial({ color: '#f2bfd1', outlineThickness });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.31, 0.06, 18), hatMat);
    brim.position.set(0, 0.14, -0.01);
    brim.rotation.x = -0.14;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), hatMat);
    dome.position.set(0, 0.15, -0.01);
    dome.rotation.x = -0.14;
    const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.208, 0.215, 0.045, 16), ribbonMat);
    ribbon.position.set(0, 0.16, -0.01);
    ribbon.rotation.x = -0.14;
    headGroup.add(brim, dome, ribbon);
  } else if (id === 'luka') {
    const bob = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.24, 14), hairMat);
    bob.scale.set(1.05, 1.0, 0.72);
    bob.position.set(0, -0.07, -0.06);
    const clip = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.025, 0.03),
      createToonMaterial({ color: '#d9e0ea', outlineThickness: 0.0015 })
    );
    clip.position.set(-0.11, 0.14, 0.13);
    clip.rotation.z = -0.35;
    headGroup.add(bob, clip);
  } else if (id === 'faris') {
    const bandMat = createToonMaterial({ color: '#1f2029', outlineThickness });
    const innerMat = createToonMaterial({ color: '#ff96cd', outlineThickness: 0.0015 });
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.13, 4), bandMat);
      ear.position.set(sx * 0.13, 0.24, 0.02);
      ear.rotation.z = -sx * 0.25;
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.08, 4), innerMat);
      inner.position.set(sx * 0.13, 0.23, 0.045);
      inner.rotation.z = -sx * 0.25;
      const twin = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.42, 4, 8), hairMat);
      twin.position.set(sx * 0.23, -0.1, -0.04);
      twin.rotation.z = sx * 0.18;
      headGroup.add(ear, inner, twin);
    }
  } else if (id === 'suzuha') {
    for (const sx of [-1, 1]) {
      const braid = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.28, 4, 8), hairMat);
      braid.position.set(sx * 0.18, -0.16, 0.06);
      braid.rotation.z = sx * 0.08;
      headGroup.add(braid);
    }
  } else if (id === 'daru') {
    const capMat = createToonMaterial({ color: '#e8b648', outlineThickness });
    const capDome = new THREE.Mesh(new THREE.SphereGeometry(0.205, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), capMat);
    capDome.position.set(0, 0.08, 0);
    const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.03, 14, 1, false, -0.8, 1.6), capMat);
    visor.position.set(0, 0.11, 0.09);
    visor.rotation.x = 0.12;
    headGroup.add(capDome, visor);
  }

  return headGroup;
}

export function createOkabeRig(): PlayerRig {
  const group = new THREE.Group();
  const fallbackGroup = new THREE.Group();
  group.add(fallbackGroup);
  group.add(createContactShadowDisc(0.42));

  const outlineT = 0.0034;

  const pantsMat = createToonMaterial({ color: '#3b332b', outlineThickness: outlineT });
  const coatMat = createToonMaterial({ color: '#edf0f5', outlineThickness: outlineT });
  const shirtMat = createToonMaterial({ color: '#7d8287', outlineThickness: outlineT });
  const skinMat = createToonMaterial({ color: '#f2d3be', outlineThickness: outlineT });
  const shoeMat = createToonMaterial({ color: '#1b1c21', outlineThickness: outlineT });

  const leftLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.58, 4, 10), pantsMat);
  leftLeg.position.set(-0.115, 0.42, 0);
  leftLeg.castShadow = true;
  fallbackGroup.add(leftLeg);

  const rightLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.58, 4, 10), pantsMat);
  rightLeg.position.set(0.115, 0.42, 0);
  rightLeg.castShadow = true;
  fallbackGroup.add(rightLeg);

  const leftShoe = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.09, 0.26), shoeMat);
  leftShoe.position.set(0, -0.36, 0.04);
  leftLeg.add(leftShoe);

  const rightShoe = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.09, 0.26), shoeMat);
  rightShoe.position.set(0, -0.36, 0.04);
  rightLeg.add(rightShoe);

  const innerTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.62, 12), shirtMat);
  innerTorso.scale.set(1.2, 1.0, 0.72);
  innerTorso.position.set(0, 1.14, 0.02);
  innerTorso.castShadow = true;
  fallbackGroup.add(innerTorso);

  const coatBack = new THREE.Mesh(
    new THREE.CylinderGeometry(0.21, 0.22, 0.64, 12, 1, false, Math.PI * 0.55, Math.PI * 0.9),
    coatMat
  );
  coatBack.scale.set(1.2, 1.0, 0.78);
  coatBack.position.set(0, 1.13, -0.01);
  coatBack.castShadow = true;
  fallbackGroup.add(coatBack);

  for (const sx of [-1, 1]) {
    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.62, 0.16), coatMat);
    lapel.position.set(sx * 0.17, 1.13, 0.04);
    lapel.castShadow = true;
    fallbackGroup.add(lapel);
  }

  const coatTail = new THREE.Mesh(
    new THREE.CylinderGeometry(0.21, 0.28, 0.48, 12, 1, false, Math.PI * 0.65, Math.PI * 0.7),
    coatMat
  );
  coatTail.scale.set(1.18, 1.0, 0.78);
  coatTail.position.set(0, 0.64, -0.04);
  coatTail.rotation.x = 0.12;
  coatTail.castShadow = true;
  fallbackGroup.add(coatTail);

  const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.46, 4, 8), coatMat);
  leftArm.position.set(-0.31, 1.14, 0);
  leftArm.castShadow = true;
  const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 8), skinMat);
  lHand.position.set(0, -0.31, 0);
  leftArm.add(lHand);
  fallbackGroup.add(leftArm);

  const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.46, 4, 8), coatMat);
  rightArm.position.set(0.31, 1.14, 0);
  rightArm.castShadow = true;
  const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 8), skinMat);
  rHand.position.set(0, -0.31, 0);
  rightArm.add(rHand);
  fallbackGroup.add(rightArm);

  const headGroup = buildAnimeHead('okabe', '#f2d3be', '#1b1a1f', outlineT);
  headGroup.position.set(0, 1.69, 0);
  fallbackGroup.add(headGroup);

  const { quad: cutoutQuad, mat: cutoutMat, depthMat } = buildCutoutQuad(1.86);
  group.add(cutoutQuad);

  let frontTex: THREE.Texture | undefined;
  let backTex: THREE.Texture | undefined;

  const rig: PlayerRig = {
    group,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    coatTail,
    fallbackGroup,
    cutoutQuad,
    depthMat
  };

  charTexLoader.load('/assets/characters/okabe_full_front.png', (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    const aspect = tex.image.width / tex.image.height;
    cutoutQuad.scale.x = aspect / 0.54;
    frontTex = tex;
    rig.frontTex = frontTex;
    cutoutMat.map = tex;
    cutoutMat.needsUpdate = true;
    depthMat.map = tex;
    depthMat.needsUpdate = true;
    cutoutQuad.visible = true;
    fallbackGroup.visible = false;
  });

  charTexLoader.load('/assets/characters/okabe_full_back.png', (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    backTex = tex;
    rig.backTex = backTex;
  });

  return rig;
}

export function updateOkabeBillboard(
  rig: PlayerRig,
  camYaw: number,
  playerRotY: number,
  walkPhase: number,
  isMoving: boolean,
  isSprinting: boolean
): void {
  if (!rig.cutoutQuad || !rig.cutoutQuad.visible) return;
  // Counter-rotate local quad so it always faces the orbit camera horizontally
  rig.cutoutQuad.rotation.y = camYaw - playerRotY;

  const facingDot = Math.cos(playerRotY - camYaw);
  const mat = rig.cutoutQuad.material as THREE.MeshToonMaterial;
  const wantTex = facingDot < 0.15 && rig.backTex ? rig.backTex : rig.frontTex;
  if (wantTex && mat.map !== wantTex) {
    mat.map = wantTex;
    mat.needsUpdate = true;
    if (rig.depthMat) {
      rig.depthMat.map = wantTex;
      rig.depthMat.needsUpdate = true;
    }
  }

  // Fluid 3D anime stride bounce + cadence tilt
  rig.cutoutQuad.position.y = isMoving ? Math.abs(Math.sin(walkPhase)) * (isSprinting ? 0.08 : 0.048) : 0;
  rig.cutoutQuad.rotation.z = isMoving ? Math.sin(walkPhase) * (isSprinting ? 0.045 : 0.025) : 0;
}

export function createNpcActor(id: Exclude<CharacterId, 'okabe'>): NpcActor {
  const def = CHARACTERS[id];
  const group = new THREE.Group();
  const scale = def.heightScale;
  const outlineT = 0.0034;

  const outfitMat = createToonMaterial({ color: def.outfitColor, outlineThickness: outlineT });
  const accentMat = createToonMaterial({ color: def.accentColor, outlineThickness: outlineT });
  const skinMat = createToonMaterial({ color: def.skinColor, outlineThickness: outlineT });
  const darkMat = createToonMaterial({ color: '#1b1f29', outlineThickness: outlineT });

  const bodyRoot = new THREE.Group();
  const wScale = id === 'daru' ? 1.24 : id === 'braun' ? 1.16 : 0.94;
  bodyRoot.scale.set(wScale, scale, id === 'daru' ? 1.18 : 0.94);
  group.add(bodyRoot);
  group.add(createContactShadowDisc(id === 'daru' ? 0.52 : 0.4));

  const legMat = id === 'luka' ? accentMat : id === 'mayuri' || id === 'faris' || id === 'kurisu' ? skinMat : darkMat;
  const leftLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.54, 4, 10), legMat);
  leftLeg.position.set(-0.105, 0.39, 0);
  leftLeg.castShadow = true;
  bodyRoot.add(leftLeg);

  const rightLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.54, 4, 10), legMat);
  rightLeg.position.set(0.105, 0.39, 0);
  rightLeg.castShadow = true;
  bodyRoot.add(rightLeg);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.58, 12), outfitMat);
  torso.scale.set(1.18, 1.0, 0.7);
  torso.position.set(0, 1.08, 0);
  torso.castShadow = true;
  bodyRoot.add(torso);

  if (id === 'kurisu') {
    const whiteShirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.145, 0.56, 12),
      createToonMaterial({ color: '#f2f3f5', outlineThickness: outlineT })
    );
    whiteShirt.scale.set(1.05, 1.0, 0.72);
    whiteShirt.position.set(0, 1.08, 0.02);
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.03), accentMat);
    tie.position.set(0, 1.14, 0.13);
    const shorts = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.17, 0.24, 12), darkMat);
    shorts.scale.set(1.15, 1.0, 0.78);
    shorts.position.set(0, 0.72, 0);
    bodyRoot.add(whiteShirt, tie, shorts);
  } else if (id === 'mayuri') {
    const dress = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.32, 0.52, 14), outfitMat);
    dress.position.set(0, 0.76, 0);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.03, 6, 12), darkMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 1.32, 0.01);
    bodyRoot.add(dress, collar);
  } else if (id === 'luka') {
    const hakama = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.28, 0.64, 14), accentMat);
    hakama.position.set(0, 0.62, 0);
    const obi = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.12, 0.06), darkMat);
    obi.position.set(0, 1.37, 0.03);
    bodyRoot.add(hakama, obi);
  } else if (id === 'faris') {
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.34, 0.42, 14), darkMat);
    skirt.position.set(0, 0.72, 0);
    const apron = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.38, 0.04),
      createToonMaterial({ color: '#ffffff', outlineThickness: outlineT })
    );
    apron.position.set(0, 0.85, 0.14);
    bodyRoot.add(skirt, apron);
  } else if (id === 'suzuha') {
    const shorts = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.17, 0.26, 12), darkMat);
    shorts.scale.set(1.15, 1.0, 0.78);
    shorts.position.set(0, 0.72, 0);
    bodyRoot.add(shorts);
  }

  const armMat =
    id === 'kurisu' || id === 'suzuha' || id === 'luka' || id === 'daru' || id === 'braun'
      ? outfitMat
      : skinMat;

  const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.44, 4, 8), armMat);
  leftArm.position.set(-0.27, 1.1, 0);
  leftArm.castShadow = true;
  bodyRoot.add(leftArm);

  const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.44, 4, 8), armMat);
  rightArm.position.set(0.27, 1.1, 0);
  rightArm.castShadow = true;
  bodyRoot.add(rightArm);

  if (id === 'moeka') {
    const phone = new THREE.Mesh(
      new THREE.BoxGeometry(0.07, 0.13, 0.03),
      createToonMaterial({ color: '#8cc9ff', emissive: '#4ea8ff', emissiveIntensity: 1.4, noOutline: true })
    );
    phone.position.set(0, -0.22, 0.16);
    rightArm.add(phone);
  }

  const headGroup = buildAnimeHead(id, def.skinColor, def.hairColor, outlineT);
  headGroup.position.set(0, 1.62, 0);
  bodyRoot.add(headGroup);

  const markerCanvas = document.createElement('canvas');
  markerCanvas.width = 256;
  markerCanvas.height = 84;
  const markerTexture = new THREE.CanvasTexture(markerCanvas);
  markerTexture.colorSpace = THREE.SRGBColorSpace;
  const spriteMat = disableOutline(
    new THREE.SpriteMaterial({ map: markerTexture, transparent: true, depthTest: false })
  );
  const markerSprite = new THREE.Sprite(spriteMat);
  markerSprite.position.set(0, 2.38 * scale, 0);
  markerSprite.scale.set(2.2, 0.72, 1);
  group.add(markerSprite);

  const { quad: cutoutQuad, mat: cutoutMat, depthMat } = buildCutoutQuad(1.82 * scale);
  group.add(cutoutQuad);

  charTexLoader.load(`/assets/characters/${id}_full.png`, (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    const aspect = tex.image.width / tex.image.height;
    cutoutQuad.scale.x = aspect / 0.54;
    cutoutMat.map = tex;
    cutoutMat.needsUpdate = true;
    depthMat.map = tex;
    depthMat.needsUpdate = true;
    cutoutQuad.visible = true;
    bodyRoot.visible = false;
  });

  return {
    id,
    group,
    cutoutQuad,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    markerSprite,
    markerCanvas,
    markerTexture,
    lastMarkerKey: ''
  };
}

export function updateNpcBillboard(actor: NpcActor, cameraPos: THREE.Vector3, elapsed: number): void {
  if (!actor.cutoutQuad.visible) return;
  const dx = cameraPos.x - actor.group.position.x;
  const dz = cameraPos.z - actor.group.position.z;
  const worldYaw = Math.atan2(dx, dz);
  actor.cutoutQuad.rotation.y = worldYaw - actor.group.rotation.y;
  actor.cutoutQuad.scale.y = 1 + Math.sin(elapsed * 2.2 + actor.group.position.x) * 0.012;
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
