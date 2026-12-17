import * as THREE from 'three';
import { createToonMaterial, disableOutline } from '../engine/AnimeMaterials';
import { createSignMaterial } from './ProceduralTextures';

export function createTrafficSignal(): THREE.Group {
  const g = new THREE.Group();
  const poleMat = disableOutline(
    new THREE.MeshStandardMaterial({ color: '#7d8690', metalness: 0.55, roughness: 0.45 })
  );
  const boxMat = disableOutline(
    new THREE.MeshStandardMaterial({ color: '#272c33', metalness: 0.4, roughness: 0.5 })
  );

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 5.4, 10), poleMat);
  post.position.y = 2.7;
  post.castShadow = true;

  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.2, 8), poleMat);
  arm.rotation.z = Math.PI / 2;
  arm.position.set(1.5, 4.9, 0);

  const housing = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.46, 0.34), boxMat);
  housing.position.set(2.2, 4.9, 0);

  const lightSpecs: [number, string][] = [
    [1.75, '#42f59b'],
    [2.2, '#ffb733'],
    [2.65, '#ff3344']
  ];
  for (const [lx, col] of lightSpecs) {
    const lens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.13, 0.38, 12),
      disableOutline(new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.3 }))
    );
    lens.rotation.x = Math.PI / 2;
    lens.position.set(lx, 4.9, 0.02);
    g.add(lens);
  }

  // Pedestrian signal box lower on pole
  const pedBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.62, 0.24), boxMat);
  pedBox.position.set(0.24, 3.1, 0);
  const pedWalk = new THREE.Mesh(
    new THREE.PlaneGeometry(0.2, 0.2),
    disableOutline(new THREE.MeshStandardMaterial({ color: '#39e68d', emissive: '#39e68d', emissiveIntensity: 1.1 }))
  );
  pedWalk.position.set(0.24, 2.96, 0.13);

  g.add(post, arm, housing, pedBox, pedWalk);
  return g;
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
  const woodMat = createToonMaterial({ color: '#7a5438' });
  const ironMat = disableOutline(new THREE.MeshStandardMaterial({ color: '#272b33', metalness: 0.6, roughness: 0.5 }));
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
    disableOutline(new THREE.MeshStandardMaterial({ color: '#8f1b2b', roughness: 0.32, metalness: 0.3 }))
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
  const bodyMat = disableOutline(new THREE.MeshStandardMaterial({ color: '#f2f4f8', roughness: 0.35 }));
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

    // Colorful Upa capsules visible inside!
    const capColors = ['#4de382', '#ff7ec6', '#4bb6ff', '#ffd147'];
    for (let i = 0; i < 4; i++) {
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 8, 8),
        disableOutline(new THREE.MeshStandardMaterial({ color: capColors[i], roughness: 0.25 }))
      );
      cap.position.set(gx + (i % 2 === 0 ? -0.12 : 0.12), 1.15 + Math.floor(i / 2) * 0.22, (i % 2 === 0 ? 0.1 : -0.1));
      g.add(cap);
    }
  }
  return g;
}

export function createFG204Satellite(): THREE.Group {
  const sat = new THREE.Group();
  const hullMat = disableOutline(
    new THREE.MeshStandardMaterial({ color: '#424e60', metalness: 0.78, roughness: 0.35 })
  );
  const darkMetal = disableOutline(
    new THREE.MeshStandardMaterial({ color: '#242933', metalness: 0.85, roughness: 0.4 })
  );
  const glowMat = disableOutline(
    new THREE.MeshStandardMaterial({ color: '#5ce3ff', emissive: '#1ab8ff', emissiveIntensity: 1.8 })
  );

  // Armored octagonal fuselage
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 4.3, 10.5, 8), hullMat);
  hull.rotation.z = 0.72;
  hull.rotation.y = 0.25;
  hull.castShadow = true;
  sat.add(hull);

  // Radiator fins & hydraulic ribs
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.35, 6.2, 1.8), darkMetal);
    fin.position.set(Math.cos(ang) * 3.4, Math.sin(ang) * 2.2, Math.sin(ang) * 3.4);
    fin.rotation.z = 0.72;
    sat.add(fin);
  }

  // Glowing temporal singularity ring
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.7, 0.32, 10, 24), glowMat);
  ring.rotation.z = 0.72;
  ring.position.set(-1.9, 1.6, 0);
  sat.add(ring);

  // Shattered masonry & red/white barricade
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
