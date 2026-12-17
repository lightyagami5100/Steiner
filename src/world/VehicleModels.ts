import * as THREE from 'three';
import { disableOutline } from '../engine/AnimeMaterials';
import { loadNormalizedModel } from '../engine/ModelLoader';

export interface VehicleRig {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  headlightBeams: THREE.Group;
}

function createWheel(radius = 0.32, width = 0.22): THREE.Group {
  const wheel = new THREE.Group();
  const tireMat = disableOutline(
    new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.85, metalness: 0.1 })
  );
  const rimMat = disableOutline(
    new THREE.MeshStandardMaterial({ color: '#d4dbe6', roughness: 0.22, metalness: 0.88 })
  );
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 16), tireMat);
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, width + 0.015, 12), rimMat);
  rim.rotation.z = Math.PI / 2;
  wheel.add(tire, rim);
  return wheel;
}

function createHeadlightBeams(halfW: number, halfL: number): THREE.Group {
  const beams = new THREE.Group();
  const beamMat = disableOutline(
    new THREE.MeshBasicMaterial({
      color: '#fff4cc',
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  for (const sx of [-1, 1]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.1, 6.2, 12, 1, true), beamMat);
    cone.rotation.x = -Math.PI / 2;
    cone.position.set(sx * (halfW - 0.28), 0.36, halfL + 3.15);
    cone.scale.z = 0.22;
    beams.add(cone);
  }
  beams.visible = false;
  return beams;
}

function attachRealVehicleGlb(car: THREE.Group, fallbackGroup: THREE.Group, url: string, height: number): void {
  void loadNormalizedModel(url, height)
    .then((glb) => {
      // Ensure longest dimension is along Z (+Z forward)
      const box = new THREE.Box3().setFromObject(glb);
      const sz = new THREE.Vector3();
      box.getSize(sz);
      if (sz.x > sz.z) {
        glb.rotation.y = Math.PI / 2;
      }
      fallbackGroup.visible = false;
      car.add(glb);
    })
    .catch(() => {
      // Keep fallback procedural car if GLB fails
    });
}

export function createTokyoTaxi(): VehicleRig {
  const car = new THREE.Group();
  const fallback = new THREE.Group();
  const wheels: THREE.Object3D[] = [];

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.85, 4.2),
    disableOutline(new THREE.MeshStandardMaterial({ color: '#f2c12e', roughness: 0.24, metalness: 0.35 }))
  );
  body.position.y = 0.72;
  body.castShadow = true;
  fallback.add(body);
  for (const [wx, wz] of [
    [-0.86, 1.32],
    [0.86, 1.32],
    [-0.86, -1.32],
    [0.86, -1.32]
  ]) {
    const w = createWheel(0.32, 0.22);
    w.position.set(wx, 0.32, wz);
    fallback.add(w);
    wheels.push(w);
  }
  car.add(fallback);

  const headlightBeams = createHeadlightBeams(0.92, 2.15);
  car.add(headlightBeams);
  attachRealVehicleGlb(car, fallback, '/assets/models/city/taxi.glb', 1.55);

  return { group: car, wheels, headlightBeams };
}

export function createKeiVan(): VehicleRig {
  const van = new THREE.Group();
  const fallback = new THREE.Group();
  const wheels: THREE.Object3D[] = [];

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.62, 1.25, 3.65),
    disableOutline(new THREE.MeshStandardMaterial({ color: '#eef2f7', roughness: 0.28, metalness: 0.25 }))
  );
  body.position.y = 0.92;
  body.castShadow = true;
  fallback.add(body);
  for (const [wx, wz] of [
    [-0.78, 1.15],
    [0.78, 1.15],
    [-0.78, -1.15],
    [0.78, -1.15]
  ]) {
    const w = createWheel(0.28, 0.2);
    w.position.set(wx, 0.28, wz);
    fallback.add(w);
    wheels.push(w);
  }
  van.add(fallback);

  const headlightBeams = createHeadlightBeams(0.84, 1.88);
  van.add(headlightBeams);
  attachRealVehicleGlb(van, fallback, '/assets/models/city/sedan.glb', 1.52);

  return { group: van, wheels, headlightBeams };
}

export function createJdmCoupe(color = '#d1343e'): VehicleRig {
  const car = new THREE.Group();
  const fallback = new THREE.Group();
  const wheels: THREE.Object3D[] = [];

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.78, 0.88, 4.15),
    disableOutline(new THREE.MeshStandardMaterial({ color, roughness: 0.16, metalness: 0.68 }))
  );
  body.position.y = 0.72;
  body.castShadow = true;
  fallback.add(body);
  for (const [wx, wz] of [
    [-0.88, 1.35],
    [0.88, 1.35],
    [-0.88, -1.35],
    [0.88, -1.35]
  ]) {
    const w = createWheel(0.32, 0.24);
    w.position.set(wx, 0.32, wz);
    fallback.add(w);
    wheels.push(w);
  }
  car.add(fallback);

  const headlightBeams = createHeadlightBeams(0.94, 2.2);
  car.add(headlightBeams);
  attachRealVehicleGlb(car, fallback, '/assets/models/city/coupe.glb', 1.46);

  return { group: car, wheels, headlightBeams };
}

export function createCityBus(): VehicleRig {
  const bus = new THREE.Group();
  const fallback = new THREE.Group();
  const wheels: THREE.Object3D[] = [];

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(2.35, 2.6, 8.2),
    disableOutline(new THREE.MeshStandardMaterial({ color: '#4da362', roughness: 0.35 }))
  );
  body.position.y = 1.6;
  body.castShadow = true;
  fallback.add(body);
  bus.add(fallback);

  const headlightBeams = createHeadlightBeams(1.1, 4.1);
  bus.add(headlightBeams);
  attachRealVehicleGlb(bus, fallback, '/assets/models/city/bus.glb', 2.95);

  return { group: bus, wheels, headlightBeams };
}

export function createJRTrain(line: 'yamanote' | 'sobu' = 'yamanote'): THREE.Group {
  const train = new THREE.Group();
  const steelMat = disableOutline(
    new THREE.MeshStandardMaterial({ color: '#cfd6df', metalness: 0.72, roughness: 0.26 })
  );
  const liveryColor = line === 'yamanote' ? '#7bc242' : '#f0c424';
  const stripeMat = disableOutline(
    new THREE.MeshStandardMaterial({ color: liveryColor, roughness: 0.35 })
  );
  const winMat = disableOutline(
    new THREE.MeshStandardMaterial({ color: '#1a2738', emissive: '#a6dcff', emissiveIntensity: 0.35, roughness: 0.1 })
  );
  const darkMat = disableOutline(
    new THREE.MeshStandardMaterial({ color: '#272c36', metalness: 0.5, roughness: 0.6 })
  );
  const headLightMat = disableOutline(
    new THREE.MeshStandardMaterial({ color: '#fff8db', emissive: '#ffe494', emissiveIntensity: 1.5 })
  );

  for (let i = 0; i < 4; i++) {
    const cz = i * 14.8;
    const car = new THREE.Mesh(new THREE.BoxGeometry(2.9, 3.2, 14.0), steelMat);
    car.position.set(0, 0, cz);
    car.castShadow = true;

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.52, 14.02), stripeMat);
    stripe.position.set(0, -0.45, cz);

    for (let w = -5; w <= 5; w += 2) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(2.95, 0.92, 1.35), winMat);
      win.position.set(0, 0.45, cz + w * 1.12);
      train.add(win);
    }

    for (const az of [-3.8, 3.8]) {
      const hvac = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.42, 2.8), steelMat);
      hvac.position.set(0, 1.8, cz + az);
      train.add(hvac);
    }

    for (const bz of [-4.5, 4.5]) {
      const bogie = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.55, 2.4), darkMat);
      bogie.position.set(0, -1.75, cz + bz);
      train.add(bogie);
    }

    if (i === 0 || i === 3) {
      const endZ = i === 0 ? cz - 7.04 : cz + 7.04;
      const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.1, 0.12), winMat);
      cabGlass.position.set(0, 0.45, endZ);
      const ledSign = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 0.28, 0.14),
        disableOutline(new THREE.MeshStandardMaterial({ color: '#111', emissive: '#ff9633', emissiveIntensity: 1.4 }))
      );
      ledSign.position.set(0, 1.25, endZ);
      const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.14), headLightMat);
      hlL.position.set(-0.92, -0.75, endZ);
      const hlR = hlL.clone();
      hlR.position.x = 0.92;
      train.add(cabGlass, ledSign, hlL, hlR);
    }

    train.add(car, stripe);
  }
  return train;
}

export function createMountainBike(): THREE.Group {
  const bike = new THREE.Group();
  const fallback = new THREE.Group();
  const frameMat = disableOutline(
    new THREE.MeshStandardMaterial({ color: '#2ea86f', metalness: 0.65, roughness: 0.28 })
  );
  const darkMat = disableOutline(
    new THREE.MeshStandardMaterial({ color: '#1d2026', metalness: 0.4, roughness: 0.65 })
  );

  for (const wz of [-0.52, 0.52]) {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.055, 8, 20), darkMat);
    tire.rotation.y = Math.PI / 2;
    tire.position.set(0, 0.35, wz);
    fallback.add(tire);
  }
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 1.05), frameMat);
  bar.position.set(0, 0.62, 0);
  fallback.add(bar);
  bike.add(fallback);

  void loadNormalizedModel('/assets/models/city/bicycle.glb', 1.05)
    .then((glb) => {
      const box = new THREE.Box3().setFromObject(glb);
      const sz = new THREE.Vector3();
      box.getSize(sz);
      if (sz.x > sz.z) glb.rotation.y = Math.PI / 2;
      fallback.visible = false;
      bike.add(glb);
    })
    .catch(() => {
      // keep fallback bike
    });

  return bike;
}
