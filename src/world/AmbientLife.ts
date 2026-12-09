import * as THREE from 'three';
import { createToonMaterial, disableOutline } from '../engine/AnimeMaterials';

interface MovingCar {
  mesh: THREE.Group;
  x: number;
  z: number;
  dirZ: number;
  speed: number;
}

interface Pedestrian {
  mesh: THREE.Group;
  x: number;
  z: number;
  minZ: number;
  maxZ: number;
  dirZ: number;
  speed: number;
}

export interface RounderAgent {
  mesh: THREE.Group;
  cone: THREE.Mesh;
  points: [number, number][];
  segIndex: number;
  t: number;
  speed: number;
  yaw: number;
}

export class AmbientLife {
  public readonly group = new THREE.Group();
  private train: THREE.Group;
  private trainZ = -125;
  private cars: MovingCar[] = [];
  private pedestrians: Pedestrian[] = [];
  private rounders: RounderAgent[] = [];
  private roundersGroup = new THREE.Group();

  constructor() {
    this.train = this.buildYamanoteTrain();
    this.group.add(this.train);
    this.buildCars();
    this.buildPedestrians();
    this.buildRounders();
    this.group.add(this.roundersGroup);
  }

  private buildYamanoteTrain(): THREE.Group {
    const train = new THREE.Group();
    const steelMat = createToonMaterial({ color: '#c4cbd4', outlineThickness: 0.0022 });
    const greenMat = createToonMaterial({ color: '#7bc242', emissive: '#3e7319', emissiveIntensity: 0.25, noOutline: true });
    const winMat = createToonMaterial({ color: '#27384d', emissive: '#b8e8ff', emissiveIntensity: 0.4, noOutline: true });

    for (let i = 0; i < 4; i++) {
      const car = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.1, 13.5), steelMat);
      car.position.set(0, 0, i * 14.5);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.55, 13.5), greenMat);
      stripe.position.set(0, -0.35, i * 14.5);
      const wins = new THREE.Mesh(new THREE.BoxGeometry(2.88, 0.9, 11.8), winMat);
      wins.position.set(0, 0.55, i * 14.5);
      train.add(car, stripe, wins);
    }
    train.position.set(84, 12.2, -120);
    return train;
  }

  private buildCars(): void {
    const colors = ['#ffd438', '#f2f5fa', '#26344a', '#d64545', '#3e6285'];
    for (let i = 0; i < 6; i++) {
      const dirZ = i % 2 === 0 ? 1 : -1;
      const laneX = dirZ > 0 ? -9.5 : -0.5;
      const z = -95 + i * 30;
      const car = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 0.85, 4.1),
        createToonMaterial({ color: colors[i % colors.length], outlineThickness: 0.0024 })
      );
      body.position.y = 0.58;
      body.castShadow = true;
      const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(1.65, 0.65, 2.2),
        createToonMaterial({ color: '#1b2433', outlineThickness: 0.0024 })
      );
      cabin.position.y = 1.25;
      car.add(body, cabin);
      car.position.set(laneX, 0, z);
      car.rotation.y = dirZ > 0 ? 0 : Math.PI;
      this.group.add(car);
      this.cars.push({ mesh: car, x: laneX, z, dirZ, speed: 9.5 + (i % 3) * 1.6 });
    }
  }

  private buildPedestrians(): void {
    const shirtColors = ['#4f6d9a', '#d4637a', '#55876b', '#d9a448', '#7d63a8', '#e3e6ed'];
    for (let i = 0; i < 12; i++) {
      const ped = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.18, 0.46, 4, 8),
        createToonMaterial({ color: shirtColors[i % shirtColors.length], outlineThickness: 0.0026 })
      );
      body.position.y = 0.95;
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.15, 10, 8),
        createToonMaterial({ color: '#f3d3be', outlineThickness: 0.0026 })
      );
      head.position.y = 1.54;
      const legs = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 0.16, 0.6, 8),
        createToonMaterial({ color: '#222630', outlineThickness: 0.0026 })
      );
      legs.position.y = 0.32;
      ped.add(body, head, legs);

      const onEast = i % 2 === 0;
      const x = onEast ? 4.6 + (i % 3) * 1.1 : -16.2 - (i % 3) * 1.1;
      const z = -85 + i * 13;
      ped.position.set(x, 0, z);
      this.group.add(ped);
      this.pedestrians.push({
        mesh: ped,
        x,
        z,
        minZ: -95,
        maxZ: 70,
        dirZ: i % 3 === 0 ? -1 : 1,
        speed: 1.7 + (i % 4) * 0.3
      });
    }
  }

  private buildRounders(): void {
    const suitMat = createToonMaterial({ color: '#14171f', outlineThickness: 0.003 });
    const visorMat = createToonMaterial({ color: '#ff3b3b', emissive: '#ff1c1c', emissiveIntensity: 1.2, noOutline: true });
    const coneMat = disableOutline(
      new THREE.MeshBasicMaterial({
        color: '#ff2b2b',
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide
      })
    );

    const routes: [number, number][][] = [
      [
        [-50, -52],
        [-38, -52],
        [-38, -28],
        [-50, -28]
      ],
      [
        [-16, -24],
        [4, -24],
        [4, 8],
        [-16, 8]
      ],
      [
        [14, 24],
        [34, 24],
        [34, 52],
        [14, 52]
      ]
    ];

    for (const pts of routes) {
      const agent = new THREE.Group();
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.9, 0.28), suitMat);
      torso.position.y = 0.98;
      const legs = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.65, 0.24), suitMat);
      legs.position.y = 0.35;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), createToonMaterial({ color: '#e8c4b0', outlineThickness: 0.003 }));
      head.position.y = 1.65;
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.14), visorMat);
      visor.position.set(0, 1.67, 0.12);

      // Vision cone flat on ground in front of agent (+Z local)
      const coneGeo = new THREE.ConeGeometry(3.2, 8.5, 16, 1, true);
      coneGeo.translate(0, -4.25, 0);
      coneGeo.rotateX(-Math.PI / 2);
      const cone = new THREE.Mesh(coneGeo, coneMat);
      cone.position.y = 0.08;
      cone.scale.y = 0.02;

      agent.add(torso, legs, head, visor, cone);
      agent.position.set(pts[0][0], 0, pts[0][1]);
      this.roundersGroup.add(agent);

      this.rounders.push({
        mesh: agent,
        cone,
        points: pts,
        segIndex: 0,
        t: 0,
        speed: 3.1,
        yaw: 0
      });
    }
  }

  public update(
    dt: number,
    playerPos: THREE.Vector3,
    isOutdoor: boolean,
    roundersActive: boolean
  ): { rounderAlertRate: number } {
    this.group.visible = isOutdoor;
    this.roundersGroup.visible = isOutdoor && roundersActive;

    // Yamanote train glide
    this.trainZ += dt * 28;
    if (this.trainZ > 135) this.trainZ = -165;
    this.train.position.z = this.trainZ;

    if (!isOutdoor) return { rounderAlertRate: 0 };

    // Cars on Chuo-dori
    for (const c of this.cars) {
      const distPlayer = Math.hypot(playerPos.x - c.x, playerPos.z - c.z);
      if (distPlayer > 5.5) {
        c.z += c.dirZ * c.speed * dt;
        if (c.z > 76) c.z = -105;
        if (c.z < -105) c.z = 76;
        c.mesh.position.z = c.z;
      }
    }

    // Pedestrians
    for (const p of this.pedestrians) {
      p.z += p.dirZ * p.speed * dt;
      if (p.z > p.maxZ) p.dirZ = -1;
      if (p.z < p.minZ) p.dirZ = 1;
      p.mesh.position.z = p.z;
      p.mesh.rotation.y = p.dirZ > 0 ? 0 : Math.PI;
    }

    // SERN Rounders
    let rounderAlertRate = 0;
    if (roundersActive) {
      for (const r of this.rounders) {
        const a = r.points[r.segIndex];
        const b = r.points[(r.segIndex + 1) % r.points.length];
        const dx = b[0] - a[0];
        const dz = b[1] - a[1];
        const segLen = Math.hypot(dx, dz) || 1;
        r.t += (r.speed * dt) / segLen;
        if (r.t >= 1) {
          r.t = 0;
          r.segIndex = (r.segIndex + 1) % r.points.length;
        }
        const curX = a[0] + dx * r.t;
        const curZ = a[1] + dz * r.t;
        r.yaw = Math.atan2(dx, dz);
        r.mesh.position.set(curX, 0, curZ);
        r.mesh.rotation.y = r.yaw;

        // Check if player is inside 8.5m forward cone
        const toPlayerX = playerPos.x - curX;
        const toPlayerZ = playerPos.z - curZ;
        const dist = Math.hypot(toPlayerX, toPlayerZ);
        if (dist < 8.5) {
          const fwdX = Math.sin(r.yaw);
          const fwdZ = Math.cos(r.yaw);
          const dot = (toPlayerX * fwdX + toPlayerZ * fwdZ) / (dist || 1);
          if (dot > 0.72 || dist < 2.2) {
            rounderAlertRate = Math.max(rounderAlertRate, 46);
          }
        }
      }
    }

    return { rounderAlertRate };
  }
}

