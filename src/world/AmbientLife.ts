import * as THREE from 'three';
import { createToonMaterial, disableOutline } from '../engine/AnimeMaterials';
import { createJdmCoupe, createJRTrain, createKeiVan, createTokyoTaxi, VehicleRig } from './VehicleModels';

interface MovingVehicle {
  rig: VehicleRig;
  waypoints: [number, number][];
  segIndex: number;
  t: number;
  speed: number;
  yaw: number;
}

interface Pedestrian {
  mesh: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  x: number;
  z: number;
  minZ: number;
  maxZ: number;
  dirZ: number;
  speed: number;
  phase: number;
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
  private yamanoteTrain: THREE.Group;
  private sobuTrain: THREE.Group;
  private yamanoteZ = -180;
  private sobuX = -190;
  private vehicles: MovingVehicle[] = [];
  private pedestrians: Pedestrian[] = [];
  private rounders: RounderAgent[] = [];
  private roundersGroup = new THREE.Group();

  constructor() {
    this.yamanoteTrain = createJRTrain('yamanote');
    this.yamanoteTrain.position.set(99, 12.1, -180);
    this.yamanoteTrain.rotation.y = 0.08;
    this.group.add(this.yamanoteTrain);

    this.sobuTrain = createJRTrain('sobu');
    this.sobuTrain.position.set(-190, 12.1, 48);
    this.sobuTrain.rotation.y = Math.PI / 2 - 0.1;
    this.group.add(this.sobuTrain);

    this.buildVehicles();
    this.buildPedestrians();
    this.buildRounders();
    this.group.add(this.roundersGroup);
  }

  private buildVehicles(): void {
    // Real Chuo-dori N-S lanes (follows real OSM Chuo-dori alignment from Z=-160 to Z=+120)
    const northboundPath: [number, number][] = [
      [-14, 125],
      [-11, 55],
      [-8, -10],
      [-4, -85],
      [2, -165]
    ];
    const southboundPath: [number, number][] = [
      [-3, -165],
      [-10, -85],
      [-14, -10],
      [-17, 55],
      [-19, 125]
    ];
    const crossEastPath: [number, number][] = [
      [-135, -44],
      [-60, -40],
      [15, -34],
      [75, -24]
    ];

    const configs: Array<{ rig: VehicleRig; path: [number, number][]; seg: number; t: number; speed: number }> = [
      { rig: createTokyoTaxi(), path: northboundPath, seg: 0, t: 0.2, speed: 10.5 },
      { rig: createKeiVan(), path: northboundPath, seg: 2, t: 0.4, speed: 9.2 },
      { rig: createJdmCoupe('#d1343e'), path: southboundPath, seg: 1, t: 0.5, speed: 12.8 },
      { rig: createTokyoTaxi(), path: southboundPath, seg: 3, t: 0.1, speed: 10.2 },
      { rig: createJdmCoupe('#264e86'), path: crossEastPath, seg: 0, t: 0.6, speed: 11.4 },
      { rig: createKeiVan(), path: crossEastPath, seg: 1, t: 0.8, speed: 8.8 }
    ];

    for (const cfg of configs) {
      this.group.add(cfg.rig.group);
      this.vehicles.push({
        rig: cfg.rig,
        waypoints: cfg.path,
        segIndex: cfg.seg,
        t: cfg.t,
        speed: cfg.speed,
        yaw: 0
      });
    }
  }

  private buildPedestrians(): void {
    const shirtColors = ['#4f6d9a', '#d4637a', '#55876b', '#d9a448', '#7d63a8', '#e3e6ed'];
    for (let i = 0; i < 14; i++) {
      const ped = new THREE.Group();
      const torso = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.16, 0.42, 4, 8),
        createToonMaterial({ color: shirtColors[i % shirtColors.length], outlineThickness: 0.0026 })
      );
      torso.position.y = 1.02;
      torso.castShadow = true;
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.145, 10, 8),
        createToonMaterial({ color: '#f3d3be', outlineThickness: 0.0026 })
      );
      head.position.y = 1.56;
      const hair = new THREE.Mesh(
        new THREE.SphereGeometry(0.155, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
        createToonMaterial({ color: '#211f24', outlineThickness: 0.0026 })
      );
      hair.position.set(0, 1.58, -0.01);
      const legMat = createToonMaterial({ color: '#222630', outlineThickness: 0.0026 });
      const leftLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.48, 4, 8), legMat);
      leftLeg.position.set(-0.09, 0.36, 0);
      const rightLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.48, 4, 8), legMat);
      rightLeg.position.set(0.09, 0.36, 0);
      ped.add(torso, head, hair, leftLeg, rightLeg);

      const onEast = i % 2 === 0;
      const x = onEast ? 2.5 + (i % 3) * 1.1 : -20.0 - (i % 3) * 1.1;
      const z = -95 + i * 14;
      ped.position.set(x, 0, z);
      this.group.add(ped);
      this.pedestrians.push({
        mesh: ped,
        leftLeg,
        rightLeg,
        x,
        z,
        minZ: -105,
        maxZ: 105,
        dirZ: i % 3 === 0 ? -1 : 1,
        speed: 1.7 + (i % 4) * 0.3,
        phase: i * 0.8
      });
    }
  }

  private buildRounders(): void {
    const suitMat = createToonMaterial({ color: '#14171f', outlineThickness: 0.003 });
    const visorMat = disableOutline(
      new THREE.MeshStandardMaterial({ color: '#ff3b3b', emissive: '#ff1c1c', emissiveIntensity: 1.4 })
    );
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
        [-52, -52],
        [-40, -52],
        [-40, -24],
        [-52, -24]
      ],
      [
        [-16, -24],
        [4, -24],
        [4, 24],
        [-16, 24]
      ],
      [
        [8, 66],
        [24, 66],
        [24, 102],
        [8, 102]
      ]
    ];

    for (const pts of routes) {
      const agent = new THREE.Group();
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.48, 4, 8), suitMat);
      torso.position.y = 1.02;
      const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.16, 0.65, 8), suitMat);
      legs.position.y = 0.35;
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.165, 10, 8),
        createToonMaterial({ color: '#e8c4b0', outlineThickness: 0.003 })
      );
      head.position.y = 1.62;
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.14), visorMat);
      visor.position.set(0, 1.64, 0.12);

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

    // Yamanote Line (N-S viaduct) & Sobu Line (E-W viaduct)
    this.yamanoteZ += dt * 30;
    if (this.yamanoteZ > 180) this.yamanoteZ = -195;
    this.yamanoteTrain.position.set(99 - this.yamanoteZ * 0.08, 12.1, this.yamanoteZ);

    this.sobuX += dt * 26;
    if (this.sobuX > 185) this.sobuX = -205;
    this.sobuTrain.position.set(this.sobuX, 12.1, 48 + this.sobuX * 0.1);

    if (!isOutdoor) return { rounderAlertRate: 0 };

    // Detailed Japanese Vehicles following real OSM road paths
    for (const v of this.vehicles) {
      const a = v.waypoints[v.segIndex];
      const b = v.waypoints[(v.segIndex + 1) % v.waypoints.length];
      const dx = b[0] - a[0];
      const dz = b[1] - a[1];
      const segLen = Math.hypot(dx, dz) || 1;
      const curX = a[0] + dx * v.t;
      const curZ = a[1] + dz * v.t;

      const distPlayer = Math.hypot(playerPos.x - curX, playerPos.z - curZ);
      if (distPlayer > 5.5) {
        v.t += (v.speed * dt) / segLen;
        if (v.t >= 1) {
          v.t = 0;
          v.segIndex = (v.segIndex + 1) % v.waypoints.length;
        }
        v.yaw = Math.atan2(dx, dz);
        v.rig.group.position.set(curX, 0, curZ);
        v.rig.group.rotation.y = v.yaw;
        for (const w of v.rig.wheels) {
          w.rotation.x += v.speed * dt * 2.5;
        }
      }
    }

    // Articulated Pedestrians
    for (const p of this.pedestrians) {
      p.z += p.dirZ * p.speed * dt;
      if (p.z > p.maxZ) p.dirZ = -1;
      if (p.z < p.minZ) p.dirZ = 1;
      p.phase += dt * p.speed * 4.2;
      p.mesh.position.z = p.z;
      p.mesh.rotation.y = p.dirZ > 0 ? 0 : Math.PI;
      p.leftLeg.rotation.x = Math.sin(p.phase) * 0.45;
      p.rightLeg.rotation.x = -Math.sin(p.phase) * 0.45;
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
