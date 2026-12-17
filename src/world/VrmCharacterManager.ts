import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VRM, VRMHumanBoneName, VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';
import { disableOutline, createToonMaterial } from '../engine/AnimeMaterials';
import { fetchVrmBuffer } from '../engine/ModelLoader';
import { CharacterId } from '../types/game';
import { IdleStyle } from './CharacterMeshes';

const vrmGltfLoader = new GLTFLoader();
vrmGltfLoader.register((parser) => new VRMLoaderPlugin(parser));

const BASE_VRM_URL: Record<CharacterId, string> = {
  okabe: '/assets/models/vrm/masc_vroid.vrm',
  daru: '/assets/models/vrm/masc_vroid.vrm',
  braun: '/assets/models/vrm/masc_vroid.vrm',
  kurisu: '/assets/models/vrm/fem_vroid.vrm',
  mayuri: '/assets/models/vrm/fem_vroid.vrm',
  faris: '/assets/models/vrm/fem_vroid.vrm',
  luka: '/assets/models/vrm/fem_vroid.vrm',
  suzuha: '/assets/models/vrm/seed_san.vrm',
  moeka: '/assets/models/vrm/seed_san.vrm'
};

interface CharacterStyle {
  height: number;
  widthScale?: number;
  hairTint: string;
  clothTint: string;
}

const CHAR_STYLES: Record<CharacterId, CharacterStyle> = {
  okabe: { height: 1.77, hairTint: '#25262e', clothTint: '#eef1f6' },
  kurisu: { height: 1.62, hairTint: '#9c362c', clothTint: '#d4be98' },
  mayuri: { height: 1.54, hairTint: '#262d3d', clothTint: '#7ec9f2' },
  daru: { height: 1.66, widthScale: 1.18, hairTint: '#4d3728', clothTint: '#6a9652' },
  suzuha: { height: 1.63, hairTint: '#704b36', clothTint: '#558764' },
  faris: { height: 1.52, hairTint: '#f082b4', clothTint: '#2b2d40' },
  luka: { height: 1.61, hairTint: '#1f282a', clothTint: '#e33b3b' },
  moeka: { height: 1.67, hairTint: '#965e68', clothTint: '#363b4d' },
  braun: { height: 1.81, widthScale: 1.12, hairTint: '#2b221e', clothTint: '#6b5744' }
};

function tintVrmMaterials(vrm: VRM, id: CharacterId): void {
  const st = CHAR_STYLES[id];
  const hairCol = new THREE.Color(st.hairTint);
  const clothCol = new THREE.Color(st.clothTint);

  vrm.scene.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;

      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        disableOutline(m);
        const name = (m.name || mesh.name || '').toLowerCase();
        const std = m as THREE.MeshStandardMaterial;
        if (std.color) {
          if (name.includes('hair')) {
            std.color.lerp(hairCol, 0.72);
          } else if (
            name.includes('cloth') ||
            name.includes('tops') ||
            name.includes('bottoms') ||
            name.includes('onepiece') ||
            name.includes('shirt') ||
            name.includes('coat') ||
            name.includes('dress') ||
            name.includes('shoes')
          ) {
            std.color.lerp(clothCol, 0.65);
          }
        }
      });
    }
  });
}

function attachCharacterAccessories(vrm: VRM, id: CharacterId): void {
  const head = vrm.humanoid?.getNormalizedBoneNode(VRMHumanBoneName.Head);
  const rHand = vrm.humanoid?.getNormalizedBoneNode(VRMHumanBoneName.RightHand);
  if (head) {
    if (id === 'mayuri') {
      const hatMat = createToonMaterial({ color: '#8ab8db', outlineThickness: 0.002 });
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.03, 18), hatMat);
      brim.position.set(0, 0.17, -0.01);
      const crown = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), hatMat);
      crown.position.set(0, 0.17, -0.01);
      head.add(brim, crown);
    } else if (id === 'faris') {
      const earMat = createToonMaterial({ color: '#1b1c26', outlineThickness: 0.002 });
      for (const sx of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.11, 4), earMat);
        ear.position.set(sx * 0.11, 0.23, 0.02);
        ear.rotation.z = -sx * 0.3;
        head.add(ear);
      }
    } else if (id === 'daru') {
      const capMat = createToonMaterial({ color: '#e8b648', outlineThickness: 0.002 });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.155, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), capMat);
      dome.position.set(0, 0.13, 0);
      const visor = new THREE.Mesh(
        new THREE.CylinderGeometry(0.17, 0.17, 0.02, 12, 1, false, -0.8, 1.6),
        capMat
      );
      visor.position.set(0, 0.14, 0.06);
      head.add(dome, visor);
    }
  }
  if (rHand && id === 'moeka') {
    const phone = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.12, 0.02),
      disableOutline(new THREE.MeshStandardMaterial({ color: '#9cd1ff', emissive: '#4ea8ff', emissiveIntensity: 1.5 }))
    );
    phone.position.set(0, -0.03, 0.05);
    rHand.add(phone);
  }
}

export async function loadVrmCharacter(id: CharacterId): Promise<VRM> {
  const url = BASE_VRM_URL[id];
  const buf = await fetchVrmBuffer(url);
  const gltf = await vrmGltfLoader.parseAsync(buf, '/');
  const vrm = gltf.userData.vrm as VRM;
  VRMUtils.rotateVRM0(vrm);

  const st = CHAR_STYLES[id];
  const box = new THREE.Box3().setFromObject(vrm.scene);
  const curHeight = Math.max(0.5, box.max.y - box.min.y);
  const s = st.height / curHeight;
  vrm.scene.scale.set((st.widthScale ?? 1.0) * s, s, s);
  vrm.scene.position.y = -box.min.y * s;

  tintVrmMaterials(vrm, id);
  attachCharacterAccessories(vrm, id);

  // Put arms in relaxed downward A-pose on load instead of T-pose
  const lArm = vrm.humanoid?.getNormalizedBoneNode(VRMHumanBoneName.LeftUpperArm);
  const rArm = vrm.humanoid?.getNormalizedBoneNode(VRMHumanBoneName.RightUpperArm);
  if (lArm) lArm.rotation.z = 1.15;
  if (rArm) rArm.rotation.z = -1.15;

  return vrm;
}

export function animateVrmCharacter(
  vrm: VRM,
  dt: number,
  walkPhase: number,
  isMoving: boolean,
  isSprinting: boolean,
  onGround: boolean,
  elapsed: number,
  idleStyle: IdleStyle = 'default',
  holdingUmbrella = false,
  isRidingBike = false
): void {
  const h = vrm.humanoid;
  if (!h) {
    vrm.update(dt);
    return;
  }

  const spine = h.getNormalizedBoneNode(VRMHumanBoneName.Spine);
  const hips = h.getNormalizedBoneNode(VRMHumanBoneName.Hips);
  const lUpperLeg = h.getNormalizedBoneNode(VRMHumanBoneName.LeftUpperLeg);
  const lLowerLeg = h.getNormalizedBoneNode(VRMHumanBoneName.LeftLowerLeg);
  const rUpperLeg = h.getNormalizedBoneNode(VRMHumanBoneName.RightUpperLeg);
  const rLowerLeg = h.getNormalizedBoneNode(VRMHumanBoneName.RightLowerLeg);
  const lUpperArm = h.getNormalizedBoneNode(VRMHumanBoneName.LeftUpperArm);
  const lLowerArm = h.getNormalizedBoneNode(VRMHumanBoneName.LeftLowerArm);
  const rUpperArm = h.getNormalizedBoneNode(VRMHumanBoneName.RightUpperArm);
  const rLowerArm = h.getNormalizedBoneNode(VRMHumanBoneName.RightLowerArm);

  // Note: VRM Normalized pose starts in +Z forward facing T-pose:
  // UpperArm +Z rotates downward (LeftUpperArm.z = +1.18, RightUpperArm.z = -1.18).
  // Positive UpperLeg X swings leg backward on VRM 1.0 normalized rig, negative swings forward.
  if (isRidingBike) {
    const ped = isMoving ? walkPhase * 1.1 : 0;
    if (spine) {
      spine.rotation.x = 0.34;
      spine.rotation.y = 0;
    }
    if (hips) hips.position.y = 0.08;
    if (lUpperLeg) lUpperLeg.rotation.x = -0.78 + Math.sin(ped) * 0.32;
    if (lLowerLeg) lLowerLeg.rotation.x = 0.95 + Math.cos(ped) * 0.25;
    if (rUpperLeg) rUpperLeg.rotation.x = -0.78 - Math.sin(ped) * 0.32;
    if (rLowerLeg) rLowerLeg.rotation.x = 0.95 - Math.cos(ped) * 0.25;
    if (lUpperArm) {
      lUpperArm.rotation.z = 0.95;
      lUpperArm.rotation.x = -0.72;
    }
    if (rUpperArm) {
      rUpperArm.rotation.z = -0.95;
      rUpperArm.rotation.x = -0.72;
    }
    if (lLowerArm) lLowerArm.rotation.x = -0.25;
    if (rLowerArm) rLowerArm.rotation.x = -0.25;
  } else if (!onGround) {
    if (lUpperLeg) lUpperLeg.rotation.x = -0.5;
    if (lLowerLeg) lLowerLeg.rotation.x = 0.75;
    if (rUpperLeg) rUpperLeg.rotation.x = 0.25;
    if (rLowerLeg) rLowerLeg.rotation.x = 0.45;
    if (lUpperArm) {
      lUpperArm.rotation.z = 0.8;
      lUpperArm.rotation.x = -0.5;
    }
    if (rUpperArm) {
      rUpperArm.rotation.z = -0.8;
      rUpperArm.rotation.x = -0.5;
    }
  } else if (isMoving) {
    const s = Math.sin(walkPhase);
    const c = Math.cos(walkPhase);
    const stride = isSprinting ? 0.72 : 0.48;

    if (hips) hips.position.y = Math.abs(c) * (isSprinting ? 0.04 : 0.02);
    if (spine) {
      spine.rotation.x = isSprinting ? 0.16 : 0.05;
      spine.rotation.y = s * 0.07;
    }
    if (lUpperLeg) lUpperLeg.rotation.x = -s * stride;
    if (rUpperLeg) rUpperLeg.rotation.x = s * stride;
    if (lLowerLeg) lLowerLeg.rotation.x = Math.max(0.05, s * 0.65 + 0.15);
    if (rLowerLeg) rLowerLeg.rotation.x = Math.max(0.05, -s * 0.65 + 0.15);

    if (lUpperArm) {
      lUpperArm.rotation.z = 1.16;
      lUpperArm.rotation.x = s * stride * 0.75;
    }
    if (lLowerArm) lLowerArm.rotation.x = -0.25 - Math.max(0, -s * 0.25);

    if (holdingUmbrella) {
      if (rUpperArm) {
        rUpperArm.rotation.z = -1.05;
        rUpperArm.rotation.x = -0.82;
      }
      if (rLowerArm) rLowerArm.rotation.x = -0.68;
    } else {
      if (rUpperArm) {
        rUpperArm.rotation.z = -1.16;
        rUpperArm.rotation.x = -s * stride * 0.75;
      }
      if (rLowerArm) rLowerArm.rotation.x = -0.25 - Math.max(0, s * 0.25);
    }
  } else {
    const breath = Math.sin(elapsed * 2.1);
    if (hips) hips.position.y = breath * 0.005;
    if (spine) {
      spine.rotation.x = idleStyle === 'phone' ? 0.06 : breath * 0.015;
      spine.rotation.y = idleStyle === 'sweep' ? Math.sin(elapsed * 2.8) * 0.2 : 0;
    }
    if (lUpperLeg) lUpperLeg.rotation.x = 0;
    if (lLowerLeg) lLowerLeg.rotation.x = 0;
    if (rUpperLeg) rUpperLeg.rotation.x = 0;
    if (rLowerLeg) rLowerLeg.rotation.x = 0;

    if (holdingUmbrella) {
      if (lUpperArm) {
        lUpperArm.rotation.z = 1.18;
        lUpperArm.rotation.x = breath * 0.03;
      }
      if (rUpperArm) {
        rUpperArm.rotation.z = -1.05;
        rUpperArm.rotation.x = -0.82;
      }
      if (rLowerArm) rLowerArm.rotation.x = -0.68;
    } else if (idleStyle === 'wave') {
      if (lUpperArm) {
        lUpperArm.rotation.z = 1.18;
        lUpperArm.rotation.x = 0;
      }
      if (rUpperArm) {
        rUpperArm.rotation.z = 0.75 + Math.sin(elapsed * 7.5) * 0.32;
        rUpperArm.rotation.x = -0.2;
      }
      if (rLowerArm) rLowerArm.rotation.x = -0.35;
    } else if (idleStyle === 'phone') {
      if (lUpperArm) {
        lUpperArm.rotation.z = 1.16;
        lUpperArm.rotation.x = 0;
      }
      if (rUpperArm) {
        rUpperArm.rotation.z = -1.02;
        rUpperArm.rotation.x = -0.68;
      }
      if (rLowerArm) rLowerArm.rotation.x = -0.98;
    } else if (idleStyle === 'arms_crossed') {
      if (lUpperArm) {
        lUpperArm.rotation.z = 0.92;
        lUpperArm.rotation.x = -0.55;
      }
      if (lLowerArm) lLowerArm.rotation.x = -0.95;
      if (rUpperArm) {
        rUpperArm.rotation.z = -0.92;
        rUpperArm.rotation.x = -0.55;
      }
      if (rLowerArm) rLowerArm.rotation.x = -0.95;
    } else {
      if (lUpperArm) {
        lUpperArm.rotation.z = 1.18;
        lUpperArm.rotation.x = breath * 0.03;
      }
      if (rUpperArm) {
        rUpperArm.rotation.z = -1.18;
        rUpperArm.rotation.x = -breath * 0.03;
      }
      if (lLowerArm) lLowerArm.rotation.x = -0.12;
      if (rLowerArm) rLowerArm.rotation.x = -0.12;
    }
  }

  // Natural eye blinking every ~4 seconds
  if (vrm.expressionManager) {
    const cycle = (elapsed + walkPhase * 0.1) % 4.2;
    const blink = cycle > 4.02 ? Math.sin(((cycle - 4.02) / 0.18) * Math.PI) : 0;
    vrm.expressionManager.setValue('blink', blink);
  }

  vrm.update(dt);
}
