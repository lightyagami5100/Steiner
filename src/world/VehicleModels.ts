import * as THREE from 'three';
import { disableOutline } from '../engine/AnimeMaterials';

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
  const hubMat = disableOutline(
    new THREE.MeshStandardMaterial({ color: '#2b313d', roughness: 0.4, metalness: 0.7 })
  );

  const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 18), tireMat);
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, width + 0.015, 14), rimMat);
  rim.rotation.z = Math.PI / 2;

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.24, radius * 0.24, width + 0.03, 10), hubMat);
  hub.rotation.z = Math.PI / 2;

  wheel.add(tire, rim, hub);
  return wheel;
}

function addCarLightsAndBumpers(
  car: THREE.Group,
  halfW: number,
  halfL: number,
  yLight = 0.56,
  yBumper = 0.34
): THREE.Group {
  const chromeMat = disableOutline(
    new THREE.MeshStandardMaterial({ color: '#dde3ec', metalness: 0.9, roughness: 0.2 })
  );
  const headMat = disableOutline(
    new THREE.MeshStandardMaterial({
      color: '#fff9e6',
      emissive: '#ffe9b0',
      emissiveIntensity: 1.4,
      roughness: 0.15
    })
  );
  const tailMat = disableOutline(
    new THREE.MeshStandardMaterial({
      color: '#ff2b3a',
      emissive: '#ff1f2d',
      emissiveIntensity: 1.2,
      roughness: 0.2
    })
  );
  const mirrorMat = disableOutline(
    new THREE.MeshStandardMaterial({ color: '#232833', metalness: 0.5, roughness: 0.4 })
  );

  // Front & rear bumpers
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2.02, 0.22, 0.18), chromeMat);
  frontBumper.position.set(0, yBumper, halfL + 0.04);
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2.02, 0.22, 0.18), chromeMat);
  rearBumper.position.set(0, yBumper, -halfL - 0.04);

  // Front grille
  const grille = new THREE.Mesh(new THREE.BoxGeometry(halfW * 1.1, 0.24, 0.08), chromeMat);
  grille.position.set(0, yLight - 0.02, halfL + 0.02);

  // License plates
  const plateMat = disableOutline(new THREE.MeshStandardMaterial({ color: '#edf5e6', roughness: 0.5 }));
  const fPlate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.04), plateMat);
  fPlate.position.set(0, yBumper + 0.04, halfL + 0.14);
  const rPlate = fPlate.clone();
  rPlate.position.set(0, yBumper + 0.06, -halfL - 0.14);

  car.add(frontBumper, rearBumper, grille, fPlate, rPlate);

  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.17, 0.08), headMat);
    hl.position.set(sx * (halfW - 0.26), yLight, halfL + 0.02);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.08), tailMat);
    tl.position.set(sx * (halfW - 0.26), yLight + 0.04, -halfL - 0.02);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.12), mirrorMat);
    mirror.position.set(sx * (halfW + 0.08), 0.96, 0.52);
    car.add(hl, tl, mirror);
  }

  // Forward ground headlight projection cones for dusk/night/rain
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
    cone.scale.y = 1.0;
    cone.scale.z = 0.22;
    beams.add(cone);
  }
  beams.visible = false;
  car.add(beams);
  return beams;
}

export function createTokyoTaxi(): VehicleRig {
  const car = new THREE.Group();
  const wheels: THREE.Object3D[] = [];

  // Beveled Japanese Crown Comfort sedan side profile
  const shape = new THREE.Shape();
  shape.moveTo(-2.15, 0.28);
  shape.lineTo(2.15, 0.28);
  shape.lineTo(2.18, 0.72);
  shape.lineTo(1.22, 0.84);
  shape.lineTo(0.72, 1.38);
  shape.lineTo(-0.88, 1.38);
  shape.lineTo(-1.42, 0.86);
  shape.lineTo(-2.12, 0.78);
  shape.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.72,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2
  });
  bodyGeo.center();
  // Orient length along +Z
  bodyGeo.rotateY(Math.PI / 2);

  const paintMat = disableOutline(
    new THREE.MeshStandardMaterial({
      color: '#f2c12e',
      roughness: 0.22,
      metalness: 0.35
    })
  );
  const body = new THREE.Mesh(bodyGeo, paintMat);
  body.position.y = 0.83;
  body.castShadow = true;
  body.receiveShadow = true;
  car.add(body);

  // Iconic Tokyo green waist stripe
  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(1.88, 0.14, 4.34),
    disableOutline(new THREE.MeshStandardMaterial({ color: '#1b6e44', roughness: 0.35 }))
  );
  stripe.position.set(0, 0.68, 0);
  car.add(stripe);

  // Glossy tinted cabin windows
  const glassMat = disableOutline(
    new THREE.MeshStandardMaterial({
      color: '#111a26',
      roughness: 0.08,
      metalness: 0.85
    })
  );
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.48, 0.1), glassMat);
  frontGlass.position.set(0, 1.13, 0.96);
  frontGlass.rotation.x = -0.68;
  const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.48, 0.1), glassMat);
  rearGlass.position.set(0, 1.13, -1.12);
  rearGlass.rotation.x = 0.68;
  const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.89, 0.4, 1.56), glassMat);
  sideGlass.position.set(0, 1.12, -0.08);
  car.add(frontGlass, rearGlass, sideGlass);

  // Glowing rooftop TAXI lantern
  const lantern = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.18, 0.28),
    disableOutline(
      new THREE.MeshStandardMaterial({
        color: '#ffe894',
        emissive: '#ffaa24',
        emissiveIntensity: 1.5
      })
    )
  );
  lantern.position.set(0, 1.48, 0.05);
  car.add(lantern);

  const headlightBeams = addCarLightsAndBumpers(car, 0.92, 2.18, 0.58, 0.34);

  for (const [wx, wz] of [
    [-0.86, 1.32],
    [0.86, 1.32],
    [-0.86, -1.32],
    [0.86, -1.32]
  ]) {
    const w = createWheel(0.32, 0.22);
    w.position.set(wx, 0.32, wz);
    car.add(w);
    wheels.push(w);
  }

  return { group: car, wheels, headlightBeams };
}

export function createKeiVan(): VehicleRig {
  const van = new THREE.Group();
  const wheels: THREE.Object3D[] = [];

  const bodyMat = disableOutline(
    new THREE.MeshStandardMaterial({ color: '#eef2f7', roughness: 0.28, metalness: 0.25 })
  );
  const accentMat = disableOutline(
    new THREE.MeshStandardMaterial({ color: '#2b67b5', roughness: 0.35, metalness: 0.3 })
  );
  const glassMat = disableOutline(
    new THREE.MeshStandardMaterial({ color: '#141e2b', roughness: 0.08, metalness: 0.85 })
  );

  const shape = new THREE.Shape();
  shape.moveTo(-1.85, 0.28);
  shape.lineTo(1.85, 0.28);
  shape.lineTo(1.9, 0.92);
  shape.lineTo(1.55, 1.65);
  shape.lineTo(-1.78, 1.65);
  shape.lineTo(-1.86, 1.25);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.54,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.05,
    bevelSegments: 2
  });
  geo.center();
  geo.rotateY(Math.PI / 2);

  const body = new THREE.Mesh(geo, bodyMat);
  body.position.y = 0.96;
  body.castShadow = true;
  body.receiveShadow = true;
  van.add(body);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.22, 3.74), accentMat);
  stripe.position.set(0, 0.82, 0);
  van.add(stripe);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.56, 0.1), glassMat);
  windshield.position.set(0, 1.32, 1.72);
  windshield.rotation.x = -0.35;
  const sideWins = new THREE.Mesh(new THREE.BoxGeometry(1.71, 0.48, 2.8), glassMat);
  sideWins.position.set(0, 1.32, -0.1);
  van.add(windshield, sideWins);

  const headlightBeams = addCarLightsAndBumpers(van, 0.84, 1.88, 0.6, 0.34);

  for (const [wx, wz] of [
    [-0.78, 1.15],
    [0.78, 1.15],
    [-0.78, -1.15],
    [0.78, -1.15]
  ]) {
    const w = createWheel(0.28, 0.2);
    w.position.set(wx, 0.28, wz);
    van.add(w);
    wheels.push(w);
  }

  return { group: van, wheels, headlightBeams };
}

export function createJdmCoupe(color = '#d1343e'): VehicleRig {
  const car = new THREE.Group();
  const wheels: THREE.Object3D[] = [];

  const shape = new THREE.Shape();
  shape.moveTo(-2.15, 0.24);
  shape.lineTo(2.15, 0.24);
  shape.lineTo(2.22, 0.58);
  shape.lineTo(1.05, 0.82);
  shape.lineTo(0.35, 1.24);
  shape.lineTo(-0.85, 1.24);
  shape.lineTo(-1.75, 0.84);
  shape.lineTo(-2.16, 0.72);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.76,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2
  });
  geo.center();
  geo.rotateY(Math.PI / 2);

  const body = new THREE.Mesh(
    geo,
    disableOutline(new THREE.MeshStandardMaterial({ color, roughness: 0.16, metalness: 0.68 }))
  );
  body.position.y = 0.74;
  body.castShadow = true;
  body.receiveShadow = true;
  car.add(body);

  const glassMat = disableOutline(
    new THREE.MeshStandardMaterial({ color: '#0f1621', roughness: 0.06, metalness: 0.9 })
  );
  const fw = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.46, 0.1), glassMat);
  fw.position.set(0, 1.03, 0.74);
  fw.rotation.x = -0.82;
  const rw = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.52, 0.1), glassMat);
  rw.position.set(0, 1.02, -1.25);
  rw.rotation.x = 0.88;
  const sw = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.34, 1.25), glassMat);
  sw.position.set(0, 1.01, -0.22);
  car.add(fw, rw, sw);

  // Rear GT spoiler
  const wingMat = disableOutline(
    new THREE.MeshStandardMaterial({ color: '#1b1f29', roughness: 0.3, metalness: 0.6 })
  );
  const wing = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.08, 0.32), wingMat);
  wing.position.set(0, 1.08, -1.96);
  const sL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.16), wingMat);
  sL.position.set(-0.55, 0.94, -1.96);
  const sR = sL.clone();
  sR.position.x = 0.55;
  car.add(wing, sL, sR);

  const headlightBeams = addCarLightsAndBumpers(car, 0.94, 2.2, 0.5, 0.28);

  for (const [wx, wz] of [
    [-0.88, 1.35],
    [0.88, 1.35],
    [-0.88, -1.35],
    [0.88, -1.35]
  ]) {
    const w = createWheel(0.32, 0.24);
    w.position.set(wx, 0.32, wz);
    car.add(w);
    wheels.push(w);
  }

  return { group: car, wheels, headlightBeams };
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

    // Individual recessed passenger windows along sides
    for (let w = -5; w <= 5; w += 2) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(2.95, 0.92, 1.35), winMat);
      win.position.set(0, 0.45, cz + w * 1.12);
      train.add(win);
    }

    // Rooftop HVAC pods
    for (const az of [-3.8, 3.8]) {
      const hvac = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.42, 2.8), steelMat);
      hvac.position.set(0, 1.8, cz + az);
      train.add(hvac);
    }

    // Bogies underneath
    for (const bz of [-4.5, 4.5]) {
      const bogie = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.55, 2.4), darkMat);
      bogie.position.set(0, -1.75, cz + bz);
      train.add(bogie);
    }

    // Front/Rear cab windshield & headlights on end cars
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
  const frameMat = disableOutline(
    new THREE.MeshStandardMaterial({ color: '#2ea86f', metalness: 0.65, roughness: 0.28 })
  );
  const darkMat = disableOutline(
    new THREE.MeshStandardMaterial({ color: '#1d2026', metalness: 0.4, roughness: 0.65 })
  );
  const chromeMat = disableOutline(
    new THREE.MeshStandardMaterial({ color: '#d8dfe8', metalness: 0.85, roughness: 0.2 })
  );

  // Two spoked wheels
  for (const wx of [-0.52, 0.52]) {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.055, 8, 20), darkMat);
    tire.position.set(wx, 0.35, 0);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 6, 18), chromeMat);
    rim.position.set(wx, 0.35, 0);
    bike.add(tire, rim);
  }

  // Tubular diamond frame
  const addTube = (p1: THREE.Vector3, p2: THREE.Vector3, r: number, mat: THREE.Material) => {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), mat);
    mesh.position.copy(p1).addScaledVector(dir, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    bike.add(mesh);
  };

  const bb = new THREE.Vector3(-0.06, 0.34, 0);
  const seatTop = new THREE.Vector3(-0.24, 0.86, 0);
  const headTop = new THREE.Vector3(0.32, 0.84, 0);
  const rearAxle = new THREE.Vector3(-0.52, 0.35, 0);
  const frontAxle = new THREE.Vector3(0.52, 0.35, 0);

  addTube(bb, seatTop, 0.026, frameMat);
  addTube(seatTop, headTop, 0.024, frameMat);
  addTube(bb, headTop, 0.028, frameMat);
  addTube(rearAxle, seatTop, 0.018, frameMat);
  addTube(rearAxle, bb, 0.018, frameMat);
  addTube(frontAxle, headTop, 0.024, chromeMat);

  // Handlebars & Saddle
  const bars = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.56, 8), darkMat);
  bars.rotation.x = Math.PI / 2;
  bars.position.set(0.3, 0.92, 0);
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.13), darkMat);
  saddle.position.set(-0.26, 0.92, 0);
  bike.add(bars, saddle);

  return bike;
}
