import * as THREE from 'three';
import { createToonMaterial, disableOutline } from '../engine/AnimeMaterials';
import { loadPbrMaps } from '../engine/AssetTextures';
import { createSignMaterial } from './ProceduralTextures';

export type SignalLightState = 'green' | 'yellow' | 'red';

export interface TrafficSignalRig {
  group: THREE.Group;
  setLight: (state: SignalLightState) => void;
}

export function createTrafficSignal(): TrafficSignalRig {
  const g = new THREE.Group();
  const poleMat = disableOutline(
    new THREE.MeshStandardMaterial({ color: '#7d8690', metalness: 0.62, roughness: 0.38 })
  );
  const boxMat = disableOutline(
    new THREE.MeshStandardMaterial({ color: '#272c33', metalness: 0.45, roughness: 0.5 })
  );

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 5.4, 10), poleMat);
  post.position.y = 2.7;
  post.castShadow = true;

  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.2, 8), poleMat);
  arm.rotation.z = Math.PI / 2;
  arm.position.set(1.5, 4.9, 0);

  const housing = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.46, 0.34), boxMat);
  housing.position.set(2.2, 4.9, 0);

  const greenMat = disableOutline(
    new THREE.MeshStandardMaterial({ color: '#266848', emissive: '#3cf598', emissiveIntensity: 1.8 })
  );
  const yellowMat = disableOutline(
    new THREE.MeshStandardMaterial({ color: '#6b5320', emissive: '#ffbf38', emissiveIntensity: 0.08 })
  );
  const redMat = disableOutline(
    new THREE.MeshStandardMaterial({ color: '#6b2228', emissive: '#ff3344', emissiveIntensity: 0.08 })
  );

  const lensSpecs: [number, THREE.MeshStandardMaterial][] = [
    [1.75, greenMat],
    [2.2, yellowMat],
    [2.65, redMat]
  ];
  for (const [lx, mat] of lightSpecsToPairs(lensSpecs)) {
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.38, 12), mat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(lx, 4.9, 0.02);
    g.add(lens);
  }

  const pedBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.62, 0.24), boxMat);
  pedBox.position.set(0.24, 3.1, 0);
  const pedWalkMat = disableOutline(
    new THREE.MeshStandardMaterial({ color: '#2c8256', emissive: '#39e68d', emissiveIntensity: 1.3 })
  );
  const pedWalk = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), pedWalkMat);
  pedWalk.position.set(0.24, 2.96, 0.13);

  const pedStopMat = disableOutline(
    new THREE.MeshStandardMaterial({ color: '#6e2329', emissive: '#ff3849', emissiveIntensity: 0.08 })
  );
  const pedStop = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), pedStopMat);
  pedStop.position.set(0.24, 3.22, 0.13);

  g.add(post, arm, housing, pedBox, pedWalk, pedStop);

  let current: SignalLightState | null = null;
  const setLight = (state: SignalLightState) => {
    if (current === state) return;
    current = state;
    greenMat.emissiveIntensity = state === 'green' ? 2.1 : 0.06;
    yellowMat.emissiveIntensity = state === 'yellow' ? 2.1 : 0.06;
    redMat.emissiveIntensity = state === 'red' ? 2.2 : 0.06;
    pedWalkMat.emissiveIntensity = state === 'red' ? 1.5 : 0.06;
    pedStopMat.emissiveIntensity = state === 'red' ? 0.06 : 1.5;
  };
  setLight('green');
  return { group: g, setLight };
}

function lightSpecsToPairs(arr: [number, THREE.MeshStandardMaterial][]) {
  return arr;
}

export function createPedestrianGuardrail(length = 8): THREE.Group {
  const g = new THREE.Group();
  const whiteMat = disableOutline(
    new THREE.MeshStandardMaterial({ color: '#e6ebf0', metalness: 0.45, roughness: 0.35 })
  );
  const topRail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, length, 8), whiteMat);
  topRail.rotation.z = Math.PI / 2;
  topRail.position.y = 0.82;
  const midRail = topRail.clone();
  midRail.position.y = 0.45;
  g.add(topRail, midRail);

  const count = Math.max(2, Math.floor(length / 2.2) + 1);
  for (let i = 0; i < count; i++) {
    const px = -length / 2 + (i / (count - 1)) * length;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.92, 8), whiteMat);
    post.position.set(px, 0.46, 0);
    g.add(post);
  }
  return g;
}

export function createDetailedTree(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = createToonMaterial({ color: '#5c3f2c', outlineThickness: 0.0022 });
  const leafDark = createToonMaterial({ color: '#38633a', outlineThickness: 0.0024 });
  const leafLight = createToonMaterial({ color: '#4d804c', outlineThickness: 0.0024 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24 * scale, 0.38 * scale, 3.0 * scale, 8), trunkMat);
  trunk.position.y = 1.5 * scale;
  trunk.castShadow = true;
  g.add(trunk);

  const clusters: [number, number, number, number, THREE.Material][] = [
    [0, 3.8, 0, 1.85, leafDark],
    [-1.1, 3.3, 0.6, 1.35, leafLight],
    [1.1, 3.4, -0.5, 1.3, leafLight],
    [0.2, 4.7, 0.3, 1.4, leafLight]
  ];
  for (const [cx, cy, cz, cr, mat] of clusters) {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(cr * scale, 1), mat);
    puff.position.set(cx * scale, cy * scale, cz * scale);
    puff.castShadow = true;
    g.add(puff);
  }
  return g;
}

export function createBench(): THREE.Group {
  const g = new THREE.Group();
  const woodMaps = loadPbrMaps('shrine_wood', { repeatX: 1, repeatY: 1 });
  const woodMat = disableOutline(
    new THREE.MeshStandardMaterial({
      map: woodMaps.map,
      normalMap: woodMaps.normalMap,
      roughnessMap: woodMaps.roughnessMap
    })
  );
  const ironMat = disableOutline(new THREE.MeshStandardMaterial({ color: '#272b33', metalness: 0.65, roughness: 0.45 }));
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.55), woodMat);
  seat.position.y = 0.48;
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.42, 0.08), woodMat);
  back.position.set(0, 0.78, -0.24);
  back.rotation.x = -0.15;
  for (const lx of [-0.8, 0.8]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, 0.52), ironMat);
    leg.position.set(lx, 0.24, 0);
    g.add(leg);
  }
  g.add(seat, back);
  return g;
}

export function createDkPepperVendingMachine(): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.32, 2.24, 0.96),
    disableOutline(new THREE.MeshStandardMaterial({ color: '#8f1b2b', roughness: 0.28, metalness: 0.38 }))
  );
  body.position.y = 1.12;
  body.castShadow = true;

  const front = new THREE.Mesh(
    new THREE.PlaneGeometry(1.08, 1.38),
    createSignMaterial('#4a0b16', '#ffd9e0', 'Dk Pepper', 'INTELLECTUAL DRINK ¥120', 0.85)
  );
  front.position.set(0, 1.36, 0.49);

  const chute = new THREE.Mesh(
    new THREE.BoxGeometry(0.88, 0.28, 0.12),
    disableOutline(new THREE.MeshStandardMaterial({ color: '#1b1d22', metalness: 0.5 }))
  );
  chute.position.set(0, 0.38, 0.46);
  g.add(body, front, chute);
  return g;
}

export function createGachaponBank(): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = disableOutline(new THREE.MeshStandardMaterial({ color: '#f2f4f8', roughness: 0.32 }));
  const domeMat = disableOutline(
    new THREE.MeshStandardMaterial({
      color: '#bfe8ff',
      roughness: 0.1,
      metalness: 0.2,
      transparent: true,
      opacity: 0.72
    })
  );

  for (const gx of [-0.34, 0.34]) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.0, 0.72), bodyMat);
    base.position.set(gx, 0.5, 0);
    base.castShadow = true;
    const dome = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.74, 0.66), domeMat);
    dome.position.set(gx, 1.37, 0);
    const dial = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.08, 12),
      disableOutline(new THREE.MeshStandardMaterial({ color: '#ff7a1a', roughness: 0.3 }))
    );
    dial.rotation.x = Math.PI / 2;
    dial.position.set(gx, 0.66, 0.38);
    g.add(base, dome, dial);

    const capColors = ['#4de382', '#ff7ec6', '#4bb6ff', '#ffd147'];
    for (let i = 0; i < 4; i++) {
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 8, 8),
        disableOutline(new THREE.MeshStandardMaterial({ color: capColors[i], roughness: 0.25 }))
      );
      cap.position.set(
        gx + (i % 2 === 0 ? -0.12 : 0.12),
        1.15 + Math.floor(i / 2) * 0.22,
        i % 2 === 0 ? 0.1 : -0.1
      );
      g.add(cap);
    }
  }
  return g;
}

export function createAkibaGiftStall(): THREE.Group {
  const g = new THREE.Group();
  const woodMaps = loadPbrMaps('shrine_wood', { repeatX: 1, repeatY: 1 });
  const counterMat = disableOutline(
    new THREE.MeshStandardMaterial({
      map: woodMaps.map,
      normalMap: woodMaps.normalMap,
      roughnessMap: woodMaps.roughnessMap
    })
  );
  const frameMat = disableOutline(new THREE.MeshStandardMaterial({ color: '#2b3240', metalness: 0.55, roughness: 0.4 }));
  const canopyMat = createToonMaterial({ color: '#d9532f' });
  const trimMat = createToonMaterial({ color: '#f7ead2' });

  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.96, 1.5), counterMat);
  counter.position.set(0, 0.48, 0);
  counter.castShadow = true;
  counter.receiveShadow = true;
  g.add(counter);

  for (const px of [-1.45, 1.45]) {
    for (const pz of [-0.65, 0.65]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.5, 8), frameMat);
      post.position.set(px, 1.25, pz);
      g.add(post);
    }
  }

  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.22, 2.2), canopyMat);
  roof.position.set(0, 2.55, 0.1);
  roof.rotation.x = 0.12;
  roof.castShadow = true;
  const valance = new THREE.Mesh(new THREE.BoxGeometry(3.62, 0.18, 0.08), trimMat);
  valance.position.set(0, 2.38, 1.18);
  g.add(roof, valance);

  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.1, 0.72),
    createSignMaterial('#24120c', '#ffb647', '秋葉原ジャンク＆お土産', 'AKIBA PARTS • KARAAGE • GIFTS', 0.75)
  );
  sign.position.set(0, 2.86, 0.9);
  g.add(sign);

  // Display boxes on counter
  const itemCols = ['#ff8c42', '#3de0c8', '#f5cb5c', '#e6648b'];
  for (let i = 0; i < 4; i++) {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.28, 0.45),
      createToonMaterial({ color: itemCols[i] })
    );
    box.position.set(-1.05 + i * 0.7, 1.1, 0.18);
    g.add(box);
  }

  return g;
}

export function createUmbrella(color = '#3b7bd9'): THREE.Group {
  const g = new THREE.Group();
  const handleMat = disableOutline(new THREE.MeshStandardMaterial({ color: '#1b1d22', metalness: 0.5, roughness: 0.4 }));
  const canopyMat = createToonMaterial({
    color,
    side: THREE.DoubleSide,
    transparent: color === '#dff2ff',
    opacity: color === '#dff2ff' ? 0.65 : 1.0
  });

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.85, 6), handleMat);
  shaft.position.y = 0.42;
  const canopy = new THREE.Mesh(
    new THREE.ConeGeometry(0.56, 0.26, 10, 1, true),
    canopyMat
  );
  canopy.position.y = 0.74;
  g.add(shaft, canopy);
  return g;
}

export function createFG204Satellite(): THREE.Group {
  const sat = new THREE.Group();
  const hullMat = disableOutline(
    new THREE.MeshStandardMaterial({ color: '#424e60', metalness: 0.82, roughness: 0.32 })
  );
  const darkMetal = disableOutline(
    new THREE.MeshStandardMaterial({ color: '#242933', metalness: 0.85, roughness: 0.4 })
  );
  const glowMat = disableOutline(
    new THREE.MeshStandardMaterial({ color: '#5ce3ff', emissive: '#1ab8ff', emissiveIntensity: 1.8 })
  );

  const hull = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 4.3, 10.5, 8), hullMat);
  hull.rotation.z = 0.72;
  hull.rotation.y = 0.25;
  hull.castShadow = true;
  sat.add(hull);

  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.35, 6.2, 1.8), darkMetal);
    fin.position.set(Math.cos(ang) * 3.4, Math.sin(ang) * 2.2, Math.sin(ang) * 3.4);
    fin.rotation.z = 0.72;
    sat.add(fin);
  }

  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.7, 0.32, 10, 24), glowMat);
  ring.rotation.z = 0.72;
  ring.position.set(-1.9, 1.6, 0);
  sat.add(ring);

  const debris = new THREE.Mesh(
    new THREE.DodecahedronGeometry(2.6, 0),
    createToonMaterial({ color: '#8a826c' })
  );
  debris.scale.set(1.6, 0.55, 1.8);
  debris.position.set(-3.4, -3.6, 0);
  sat.add(debris);

  const beaconPt = new THREE.PointLight('#ff4b3a', 4.5, 28);
  beaconPt.position.set(-4.2, 2.2, 0);
  sat.add(beaconPt);

  return sat;
}
