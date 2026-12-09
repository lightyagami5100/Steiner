import * as THREE from 'three';
import { CHARACTERS } from '../data/characters';
import { CharacterId } from '../types/game';
import { PlayerRig } from '../engine/PlayerController';

export interface NpcActor {
  id: Exclude<CharacterId, 'okabe'>;
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  markerSprite: THREE.Sprite;
  markerCanvas: HTMLCanvasElement;
  markerTexture: THREE.CanvasTexture;
  lastMarkerKey: string;
}

export function createOkabeRig(): PlayerRig {
  const group = new THREE.Group();

  const pantsMat = new THREE.MeshStandardMaterial({ color: '#1f232e', roughness: 0.75 });
  const coatMat = new THREE.MeshStandardMaterial({ color: '#f3f5fa', roughness: 0.65 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: '#272c38', roughness: 0.7 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#f6d7c1', roughness: 0.6 });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#1b1817', roughness: 0.7 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: '#14151a', roughness: 0.8 });

  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.78, 0.2), pantsMat);
  leftLeg.position.set(-0.12, 0.42, 0);
  leftLeg.castShadow = true;
  group.add(leftLeg);

  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.78, 0.2), pantsMat);
  rightLeg.position.set(0.12, 0.42, 0);
  rightLeg.castShadow = true;
  group.add(rightLeg);

  const leftShoe = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.1, 0.28), shoeMat);
  leftShoe.position.set(0, -0.38, 0.04);
  leftLeg.add(leftShoe);

  const rightShoe = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.1, 0.28), shoeMat);
  rightShoe.position.set(0, -0.38, 0.04);
  rightLeg.add(rightShoe);

  // Dark inner shirt
  const innerTorso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.68, 0.25), shirtMat);
  innerTorso.position.set(0, 1.15, 0.02);
  innerTorso.castShadow = true;
  group.add(innerTorso);

  // White lab coat jacket
  const coat = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.7, 0.28), coatMat);
  coat.position.set(0, 1.14, -0.02);
  coat.castShadow = true;
  group.add(coat);

  // Flowing lab coat tail
  const coatTail = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.48, 0.08), coatMat);
  coatTail.position.set(0, 0.64, -0.14);
  coatTail.rotation.x = 0.12;
  coatTail.castShadow = true;
  group.add(coatTail);

  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.62, 0.16), coatMat);
  leftArm.position.set(-0.35, 1.14, 0);
  leftArm.castShadow = true;
  group.add(leftArm);

  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.62, 0.16), coatMat);
  rightArm.position.set(0.35, 1.14, 0);
  rightArm.castShadow = true;
  group.add(rightArm);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.36, 0.34), skinMat);
  head.position.set(0, 1.68, 0);
  head.castShadow = true;
  group.add(head);

  const hair = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.22, 0.38), hairMat);
  hair.position.set(0, 1.82, -0.02);
  hair.castShadow = true;
  group.add(hair);

  // Spiky back hair
  const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.25, 0.14), hairMat);
  hairBack.position.set(0, 1.69, -0.14);
  group.add(hairBack);

  return { group, leftLeg, rightLeg, leftArm, rightArm, coatTail };
}

export function createNpcActor(id: Exclude<CharacterId, 'okabe'>): NpcActor {
  const def = CHARACTERS[id];
  const group = new THREE.Group();
  const scale = def.heightScale;

  const hairMat = new THREE.MeshStandardMaterial({ color: def.hairColor, roughness: 0.65 });
  const outfitMat = new THREE.MeshStandardMaterial({ color: def.outfitColor, roughness: 0.65 });
  const accentMat = new THREE.MeshStandardMaterial({ color: def.accentColor, roughness: 0.55 });
  const skinMat = new THREE.MeshStandardMaterial({ color: def.skinColor, roughness: 0.6 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#1b1f29', roughness: 0.8 });

  const bodyRoot = new THREE.Group();
  bodyRoot.scale.set(id === 'daru' ? 1.24 : id === 'braun' ? 1.18 : 0.96, scale, id === 'daru' ? 1.2 : 0.96);
  group.add(bodyRoot);

  const legMat = id === 'luka' ? accentMat : id === 'mayuri' || id === 'faris' ? skinMat : darkMat;
  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.74, 0.18), legMat);
  leftLeg.position.set(-0.11, 0.38, 0);
  leftLeg.castShadow = true;
  bodyRoot.add(leftLeg);

  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.74, 0.18), legMat);
  rightLeg.position.set(0.11, 0.38, 0);
  rightLeg.castShadow = true;
  bodyRoot.add(rightLeg);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.66, 0.24), outfitMat);
  torso.position.set(0, 1.09, 0);
  torso.castShadow = true;
  bodyRoot.add(torso);

  // Skirt for Mayuri / Faris / Luka hakama
  if (id === 'mayuri' || id === 'faris' || id === 'luka') {
    const skirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.34, 0.38, 12),
      id === 'luka' ? accentMat : id === 'faris' ? darkMat : outfitMat
    );
    skirt.position.set(0, 0.72, 0);
    skirt.castShadow = true;
    bodyRoot.add(skirt);
  }

  // Kurisu tie / Faris apron / Daru vest stripe
  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.32, 0.27), accentMat);
  tie.position.set(0, 1.14, 0.01);
  bodyRoot.add(tie);

  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.56, 0.15), id === 'kurisu' || id === 'suzuha' ? outfitMat : skinMat);
  leftArm.position.set(-0.32, 1.1, 0);
  leftArm.castShadow = true;
  bodyRoot.add(leftArm);

  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.56, 0.15), id === 'kurisu' || id === 'suzuha' ? outfitMat : skinMat);
  rightArm.position.set(0.32, 1.1, 0);
  rightArm.castShadow = true;
  bodyRoot.add(rightArm);

  // Moeka glowing phone in right hand
  if (id === 'moeka') {
    const phone = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.14, 0.04),
      new THREE.MeshStandardMaterial({ color: '#70b8ff', emissive: '#4fa3ff', emissiveIntensity: 1.5 })
    );
    phone.position.set(0, -0.22, 0.18);
    rightArm.add(phone);
  }

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.34, 0.33), skinMat);
  head.position.set(0, 1.62, 0);
  head.castShadow = true;
  bodyRoot.add(head);

  const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.37), hairMat);
  hairTop.position.set(0, 1.76, -0.02);
  hairTop.castShadow = true;
  bodyRoot.add(hairTop);

  // Long hair for Kurisu / Luka / Moeka / Faris twin-tails
  if (id === 'kurisu' || id === 'luka' || id === 'moeka') {
    const longHair = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.52, 0.14), hairMat);
    longHair.position.set(0, 1.44, -0.15);
    bodyRoot.add(longHair);
  }
  if (id === 'faris') {
    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.14, 4), darkMat);
    earL.position.set(-0.12, 1.91, 0.04);
    bodyRoot.add(earL);
    const earR = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.14, 4), darkMat);
    earR.position.set(0.12, 1.91, 0.04);
    bodyRoot.add(earR);
    const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.48, 0.11), hairMat);
    tailL.position.set(-0.24, 1.52, -0.05);
    bodyRoot.add(tailL);
    const tailR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.48, 0.11), hairMat);
    tailR.position.set(0.24, 1.52, -0.05);
    bodyRoot.add(tailR);
  }
  if (id === 'mayuri') {
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.07, 16), accentMat);
    hat.position.set(0, 1.88, 0);
    bodyRoot.add(hat);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.12, 14), outfitMat);
    crown.position.set(0, 1.94, 0);
    bodyRoot.add(crown);
  }
  if (id === 'daru') {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.12, 0.42), accentMat);
    cap.position.set(0, 1.83, 0.04);
    bodyRoot.add(cap);
  }
  if (id === 'suzuha') {
    const braidL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.34, 0.09), hairMat);
    braidL.position.set(-0.2, 1.52, 0.08);
    bodyRoot.add(braidL);
    const braidR = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.34, 0.09), hairMat);
    braidR.position.set(0.2, 1.52, 0.08);
    bodyRoot.add(braidR);
  }

  // Nameplate + Quest Marker Sprite
  const markerCanvas = document.createElement('canvas');
  markerCanvas.width = 256;
  markerCanvas.height = 84;
  const markerTexture = new THREE.CanvasTexture(markerCanvas);
  markerTexture.colorSpace = THREE.SRGBColorSpace;
  const markerSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: markerTexture, transparent: true, depthTest: false })
  );
  markerSprite.position.set(0, 2.38 * scale, 0);
  markerSprite.scale.set(2.2, 0.72, 1);
  group.add(markerSprite);

  return {
    id,
    group,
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

  ctx.fillStyle = 'rgba(11, 13, 18, 0.78)';
  ctx.fillRect(18, 44, 220, 32);
  ctx.strokeStyle = badge === '!' ? '#ff7a1a' : 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 44, 220, 32);

  ctx.fillStyle = '#f5f2eb';
  ctx.font = 'bold 18px "Rajdhani", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, 128, 60, 206);

  actor.markerTexture.needsUpdate = true;
}

