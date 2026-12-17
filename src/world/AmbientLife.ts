import * as THREE from 'three';
import { createToonMaterial, disableOutline } from '../engine/AnimeMaterials';
import { SignalLightState } from './PropModels';
import { createUmbrella } from './PropModels';
import { createCityBus, createJdmCoupe, createJRTrain, createKeiVan, createTokyoTaxi, VehicleRig } from './VehicleModels';

interface MovingVehicle {
  rig: VehicleRig;
  waypoints: [number, number][];
  segIndex: number;
  t: number;
  maxSpeed: number;
  curSpeed: number;
  yaw: number;
  axis: 'ns' | 'ew';
  hornCooldown: number;
}

type PedArchetype = 'salaryman' | 'otaku' | 'maid' | 'student' | 'shopper';

interface Pedestrian {
  mesh: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  umbrella: THREE.Group;
  waypoints: [number, number][];
  segIndex: number;
  t: number;
  x: number;
  z: number;
  dir: 1 | -1;
  speed: number;
  phase: number;
  archetype: PedArchetype;
}

export type RounderState = 'patrol' | 'suspicious' | 'chase' | 'search';

export interface RounderAgent {
  mesh: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  cone: THREE.Mesh;
  coneMat: THREE.MeshBasicMaterial;
  points: [number, number][];
  segIndex: number;
  t: number;
  x: number;
  z: number;
  speed: number;
  yaw: number;
  state: RounderState;
  suspicionTimer: number;
  searchTimer: number;
  lastSeenX: number;
  lastSeenZ: number;
  phase: number;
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
  private signalTimer = 0;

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

    const configs: Array<{
      rig: VehicleRig;
      path: [number, number][];
      seg: number;
      t: number;
      speed: number;
      axis: 'ns' | 'ew';
    }> = [
      { rig: createTokyoTaxi(), path: northboundPath, seg: 0, t: 0.2, speed: 10.5, axis: 'ns' },
      { rig: createCityBus(), path: northboundPath, seg: 2, t: 0.35, speed: 8.6, axis: 'ns' },
      { rig: createJdmCoupe('#d1343e'), path: southboundPath, seg: 1, t: 0.5, speed: 12.8, axis: 'ns' },
      { rig: createTokyoTaxi(), path: southboundPath, seg: 3, t: 0.1, speed: 10.2, axis: 'ns' },
      { rig: createJdmCoupe('#264e86'), path: crossEastPath, seg: 0, t: 0.6, speed: 11.4, axis: 'ew' },
      { rig: createKeiVan(), path: crossEastPath, seg: 1, t: 0.8, speed: 8.8, axis: 'ew' }
    ];

    for (const cfg of configs) {
      this.group.add(cfg.rig.group);
      this.vehicles.push({
        rig: cfg.rig,
        waypoints: cfg.path,
        segIndex: cfg.seg,
        t: cfg.t,
        maxSpeed: cfg.speed,
        curSpeed: cfg.speed,
        yaw: 0,
        axis: cfg.axis,
        hornCooldown: 0
      });
    }
  }

  private buildPedestrians(): void {
    const archetypes: PedArchetype[] = ['salaryman', 'otaku', 'maid', 'student', 'shopper'];
    const outfitColors: Record<PedArchetype, string[]> = {
      salaryman: ['#232836', '#2e3545', '#1d222c'],
      otaku: ['#4f6d9a', '#55876b', '#d9a448', '#7d63a8'],
      maid: ['#f28ac4', '#262838'],
      student: ['#243757', '#35496e'],
      shopper: ['#d4637a', '#64a6bd', '#e3e6ed']
    };
    const umbrellaCols = ['#dff2ff', '#3a6eb5', '#d94862', '#3a8f6b', '#232630'];

    const sidewalkRoutes: [number, number][][] = [
      [
        [3.2, -98],
        [3.5, -38],
        [3.2, 38],
        [3.6, 98]
      ],
      [
        [-20.5, 98],
        [-20.0, 38],
        [-19.5, -38],
        [-20.2, -98]
      ],
      [
        [-43, -64],
        [-43, -36],
        [-24, -35],
        [14, -33]
      ],
      [
        [14, 96],
        [24, 92],
        [52, 68],
        [58, 48]
      ]
    ];

    for (let i = 0; i < 24; i++) {
      const archetype = archetypes[i % archetypes.length];
      const shirtPool = outfitColors[archetype];
      const shirtCol = shirtPool[i % shirtPool.length];
      const ped = new THREE.Group();

      const torso = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.16, 0.42, 4, 8),
        createToonMaterial({ color: shirtCol, outlineThickness: 0.0024 })
      );
      torso.position.y = 1.02;
      torso.castShadow = true;

      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.145, 10, 8),
        createToonMaterial({ color: '#f3d3be', outlineThickness: 0.0024 })
      );
      head.position.y = 1.56;

      const hair = new THREE.Mesh(
        new THREE.SphereGeometry(0.155, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
        createToonMaterial({ color: i % 5 === 2 ? '#8f4c36' : '#1f1e24', outlineThickness: 0.0024 })
      );
      hair.position.set(0, 1.58, -0.01);

      const legMat = createToonMaterial({
        color: archetype === 'maid' || archetype === 'student' ? '#f3d3be' : '#222630',
        outlineThickness: 0.0024
      });
      const leftLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.46, 4, 8), legMat);
      leftLeg.position.set(-0.09, 0.36, 0);
      const rightLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.46, 4, 8), legMat);
      rightLeg.position.set(0.09, 0.36, 0);

      const armMat = createToonMaterial({ color: shirtCol, outlineThickness: 0.0022 });
      const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.36, 4, 8), armMat);
      leftArm.position.set(-0.22, 0.98, 0);
      const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.36, 4, 8), armMat);
      rightArm.position.set(0.22, 0.98, 0);

      ped.add(torso, head, hair, leftLeg, rightLeg, leftArm, rightArm);

      // Archetype accessories
      if (archetype === 'salaryman') {
        const bag = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 0.26, 0.36),
          createToonMaterial({ color: '#1b1d22', outlineThickness: 0.002 })
        );
        bag.position.set(0.26, 0.56, 0);
        ped.add(bag);
      } else if (archetype === 'otaku') {
        const pack = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.38, 0.16),
          createToonMaterial({ color: '#2b3242', outlineThickness: 0.002 })
        );
        pack.position.set(0, 1.06, -0.2);
        ped.add(pack);
      } else if (archetype === 'maid') {
        const skirt = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.28, 0.34, 12),
          createToonMaterial({ color: '#1b1d26', outlineThickness: 0.0022 })
        );
        skirt.position.set(0, 0.68, 0);
        const frill = new THREE.Mesh(
          new THREE.TorusGeometry(0.15, 0.025, 6, 12, Math.PI),
          createToonMaterial({ color: '#ffffff', outlineThickness: 0.0018 })
        );
        frill.position.set(0, 1.66, 0.04);
        ped.add(skirt, frill);
      }

      const umbrella = createUmbrella(umbrellaCols[i % umbrellaCols.length]);
      umbrella.position.set(0.24, 1.15, 0.16);
      umbrella.visible = false;
      ped.add(umbrella);

      const route = sidewalkRoutes[i % sidewalkRoutes.length];
      const segIndex = i % (route.length - 1);
      const t = ((i * 0.31) % 0.85) + 0.05;
      const a = route[segIndex];
      const b = route[segIndex + 1];
      const x = a[0] + (b[0] - a[0]) * t;
      const z = a[1] + (b[1] - a[1]) * t;

      ped.position.set(x, 0, z);
      this.group.add(ped);
      this.pedestrians.push({
        mesh: ped,
        leftLeg,
        rightLeg,
        leftArm,
        rightArm,
        umbrella,
        waypoints: route,
        segIndex,
        t,
        x,
        z,
        dir: i % 2 === 0 ? 1 : -1,
        speed: 1.45 + (i % 4) * 0.28,
        phase: i * 0.7,
        archetype
      });
    }
  }

  private buildRounders(): void {
    const suitMat = createToonMaterial({ color: '#14171f', outlineThickness: 0.003 });
    const visorMat = disableOutline(
      new THREE.MeshStandardMaterial({ color: '#ff3b3b', emissive: '#ff1c1c', emissiveIntensity: 1.4 })
    );

    const routes: [number, number][][] = [
      [
        [-52, -52],
        [-38, -52],
        [-38, -22],
        [-52, -22]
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
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.46, 4, 8), suitMat);
      torso.position.y = 1.02;
      torso.castShadow = true;

      const leftLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.48, 4, 8), suitMat);
      leftLeg.position.set(-0.1, 0.36, 0);
      const rightLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.48, 4, 8), suitMat);
      rightLeg.position.set(0.1, 0.36, 0);
      const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.38, 4, 8), suitMat);
      leftArm.position.set(-0.24, 0.98, 0);
      const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.38, 4, 8), suitMat);
      rightArm.position.set(0.24, 0.98, 0);

      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.165, 10, 8),
        createToonMaterial({ color: '#e8c4b0', outlineThickness: 0.003 })
      );
      head.position.y = 1.62;
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.14), visorMat);
      visor.position.set(0, 1.64, 0.12);

      const coneMat = disableOutline(
        new THREE.MeshBasicMaterial({
          color: '#ff2b2b',
          transparent: true,
          opacity: 0.24,
          side: THREE.DoubleSide
        })
      );
      const coneGeo = new THREE.ConeGeometry(3.4, 9.2, 16, 1, true);
      coneGeo.translate(0, -4.6, 0);
      coneGeo.rotateX(-Math.PI / 2);
      const cone = new THREE.Mesh(coneGeo, coneMat);
      cone.position.y = 0.08;
      cone.scale.y = 0.02;

      agent.add(torso, leftLeg, rightLeg, leftArm, rightArm, head, visor, cone);
      agent.position.set(pts[0][0], 0, pts[0][1]);
      this.roundersGroup.add(agent);

      this.rounders.push({
        mesh: agent,
        leftLeg,
        rightLeg,
        leftArm,
        rightArm,
        cone,
        coneMat,
        points: pts,
        segIndex: 0,
        t: 0,
        x: pts[0][0],
        z: pts[0][1],
        speed: 3.1,
        yaw: 0,
        state: 'patrol',
        suspicionTimer: 0,
        searchTimer: 0,
        lastSeenX: pts[0][0],
        lastSeenZ: pts[0][1],
        phase: 0
      });
    }
  }

  private getTrafficPhases(): { ns: SignalLightState; ew: SignalLightState } {
    // 22s total cycle: 0-9 NS green, 9-11.5 NS yellow, 11.5-19.5 EW green, 19.5-22 EW yellow
    const c = this.signalTimer % 22;
    if (c < 9) return { ns: 'green', ew: 'red' };
    if (c < 11.5) return { ns: 'yellow', ew: 'red' };
    if (c < 19.5) return { ns: 'red', ew: 'green' };
    return { ns: 'red', ew: 'yellow' };
  }

  public update(
    dt: number,
    playerPos: THREE.Vector3,
    isOutdoor: boolean,
    roundersActive: boolean,
    isDarkOrWet = false,
    isRaining = false,
    visibilityFactor = 1.0,
    onHorn?: () => void
  ): {
    rounderAlertRate: number;
    highestRounderState: RounderState;
    trafficNsState: SignalLightState;
    trafficEwState: SignalLightState;
  } {
    this.group.visible = isOutdoor;
    this.roundersGroup.visible = isOutdoor && roundersActive;
    this.signalTimer += dt;
    const phases = this.getTrafficPhases();

    // Yamanote Line (N-S viaduct) & Sobu Line (E-W viaduct)
    this.yamanoteZ += dt * 30;
    if (this.yamanoteZ > 180) this.yamanoteZ = -195;
    this.yamanoteTrain.position.set(99 - this.yamanoteZ * 0.08, 12.1, this.yamanoteZ);

    this.sobuX += dt * 26;
    if (this.sobuX > 185) this.sobuX = -205;
    this.sobuTrain.position.set(this.sobuX, 12.1, 48 + this.sobuX * 0.1);

    if (!isOutdoor) {
      return {
        rounderAlertRate: 0,
        highestRounderState: 'patrol',
        trafficNsState: phases.ns,
        trafficEwState: phases.ew
      };
    }

    // Smart Vehicles obeying Red/Yellow Traffic Lights, Spacing, and Player Proximity
    const stopLinesZ = [-36, 40];
    const stopLinesX = [-12];

    for (let vi = 0; vi < this.vehicles.length; vi++) {
      const v = this.vehicles[vi];
      v.hornCooldown = Math.max(0, v.hornCooldown - dt);
      v.rig.headlightBeams.visible = isDarkOrWet;

      const a = v.waypoints[v.segIndex];
      const b = v.waypoints[(v.segIndex + 1) % v.waypoints.length];
      const dx = b[0] - a[0];
      const dz = b[1] - a[1];
      const segLen = Math.hypot(dx, dz) || 1;
      const curX = a[0] + dx * v.t;
      const curZ = a[1] + dz * v.t;
      v.yaw = Math.atan2(dx, dz);
      const fwdX = dx / segLen;
      const fwdZ = dz / segLen;

      let shouldStop = false;

      // 1. Check Okabe ahead
      const toPX = playerPos.x - curX;
      const toPZ = playerPos.z - curZ;
      const distPlayer = Math.hypot(toPX, toPZ);
      if (distPlayer < 6.2 && (toPX * fwdX + toPZ * fwdZ) / (distPlayer || 1) > 0.45) {
        shouldStop = true;
        if (v.hornCooldown <= 0 && distPlayer < 5.0) {
          v.hornCooldown = 5.5;
          onHorn?.();
        }
      }

      // 2. Check Traffic Signal stop lines ahead
      if (!shouldStop) {
        const light = v.axis === 'ns' ? phases.ns : phases.ew;
        if (light !== 'green') {
          if (v.axis === 'ns') {
            for (const sz of stopLinesZ) {
              const aheadDist = (sz - curZ) * Math.sign(fwdZ);
              if (aheadDist > 3.0 && aheadDist < 9.5) {
                shouldStop = true;
                break;
              }
            }
          } else {
            for (const sx of stopLinesX) {
              const aheadDist = (sx - curX) * Math.sign(fwdX);
              if (aheadDist > 3.0 && aheadDist < 9.5) {
                shouldStop = true;
                break;
              }
            }
          }
        }
      }

      // 3. Vehicle spacing ahead on same axis
      if (!shouldStop) {
        for (let oi = 0; oi < this.vehicles.length; oi++) {
          if (oi === vi) continue;
          const ov = this.vehicles[oi];
          const ox = ov.rig.group.position.x - curX;
          const oz = ov.rig.group.position.z - curZ;
          const od = Math.hypot(ox, oz);
          if (od < 8.5 && (ox * fwdX + oz * fwdZ) / (od || 1) > 0.78) {
            shouldStop = true;
            break;
          }
        }
      }

      const targetSpeed = shouldStop ? 0 : v.maxSpeed;
      v.curSpeed += (targetSpeed - v.curSpeed) * Math.min(1, dt * (shouldStop ? 7.5 : 3.2));

      if (v.curSpeed > 0.05) {
        v.t += (v.curSpeed * dt) / segLen;
        if (v.t >= 1) {
          v.t = 0;
          v.segIndex = (v.segIndex + 1) % v.waypoints.length;
        }
      }

      const na = v.waypoints[v.segIndex];
      const nb = v.waypoints[(v.segIndex + 1) % v.waypoints.length];
      const nx = na[0] + (nb[0] - na[0]) * v.t;
      const nz = na[1] + (nb[1] - na[1]) * v.t;
      v.rig.group.position.set(nx, 0, nz);
      v.rig.group.rotation.y = v.yaw;
      for (const w of v.rig.wheels) {
        w.rotation.x += v.curSpeed * dt * 2.5;
      }
    }

    // Living Akihabara Pedestrians along sidewalks & crosswalks
    for (const p of this.pedestrians) {
      p.umbrella.visible = isRaining;
      const a = p.waypoints[p.segIndex];
      const b = p.waypoints[p.segIndex + 1];
      const dx = b[0] - a[0];
      const dz = b[1] - a[1];
      const segLen = Math.hypot(dx, dz) || 1;

      const dp = Math.hypot(playerPos.x - p.x, playerPos.z - p.z);
      const stepSpeed = dp < 1.8 ? 0.25 : p.speed;

      p.t += ((p.dir * stepSpeed) / segLen) * dt;
      if (p.t >= 1) {
        if (p.segIndex < p.waypoints.length - 2) {
          p.segIndex += 1;
          p.t = 0;
        } else {
          p.t = 1;
          p.dir = -1;
        }
      } else if (p.t <= 0) {
        if (p.segIndex > 0) {
          p.segIndex -= 1;
          p.t = 1;
        } else {
          p.t = 0;
          p.dir = 1;
        }
      }

      const na = p.waypoints[p.segIndex];
      const nb = p.waypoints[p.segIndex + 1];
      p.x = na[0] + (nb[0] - na[0]) * p.t;
      p.z = na[1] + (nb[1] - na[1]) * p.t;
      const moveX = (nb[0] - na[0]) * p.dir;
      const moveZ = (nb[1] - na[1]) * p.dir;
      const yaw = Math.atan2(moveX, moveZ);

      p.phase += dt * stepSpeed * 4.2;
      p.mesh.position.set(p.x, 0, p.z);
      p.mesh.rotation.y = yaw;
      p.leftLeg.rotation.x = Math.sin(p.phase) * 0.45;
      p.rightLeg.rotation.x = -Math.sin(p.phase) * 0.45;
      p.leftArm.rotation.x = -Math.sin(p.phase) * 0.35;
      p.rightArm.rotation.x = isRaining ? -0.9 : Math.sin(p.phase) * 0.35;
    }

    // SERN Rounders 4-State Tactical FSM
    let rounderAlertRate = 0;
    let highestRounderState: RounderState = 'patrol';
    const rank = { patrol: 0, suspicious: 1, search: 2, chase: 3 };

    if (roundersActive) {
      const detectRange = 10.2 * visibilityFactor;
      for (const r of this.rounders) {
        const toPX = playerPos.x - r.x;
        const toPZ = playerPos.z - r.z;
        const dist = Math.hypot(toPX, toPZ);
        const fwdX = Math.sin(r.yaw);
        const fwdZ = Math.cos(r.yaw);
        const dot = (toPX * fwdX + toPZ * fwdZ) / (dist || 1);
        const canSeePlayer = dist < detectRange && (dot > 0.58 || dist < 2.6);

        if (canSeePlayer) {
          r.lastSeenX = playerPos.x;
          r.lastSeenZ = playerPos.z;
          r.searchTimer = 4.0;
          if (r.state === 'patrol' || r.state === 'search') {
            r.state = 'suspicious';
            r.suspicionTimer = 0.55;
          } else if (r.state === 'suspicious') {
            r.suspicionTimer -= dt;
            if (r.suspicionTimer <= 0 || dist < 4.5) {
              r.state = 'chase';
            }
          }
        } else if (r.state === 'chase') {
          r.state = 'search';
          r.searchTimer = 4.0;
        } else if (r.state === 'suspicious') {
          r.state = 'search';
          r.searchTimer = 2.0;
        }

        if (r.state === 'patrol') {
          r.coneMat.color.set('#ff3838');
          r.coneMat.opacity = 0.22;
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
          const na = r.points[r.segIndex];
          const nb = r.points[(r.segIndex + 1) % r.points.length];
          r.x = na[0] + (nb[0] - na[0]) * r.t;
          r.z = na[1] + (nb[1] - na[1]) * r.t;
          r.yaw = Math.atan2(dx, dz);
          r.phase += dt * 7.5;
        } else if (r.state === 'suspicious') {
          r.coneMat.color.set('#ffbb2b');
          r.coneMat.opacity = 0.34;
          r.yaw = Math.atan2(toPX, toPZ);
          rounderAlertRate = Math.max(rounderAlertRate, 20);
        } else if (r.state === 'chase') {
          r.coneMat.color.set('#ff1c2b');
          r.coneMat.opacity = 0.42;
          const chaseSpeed = 6.2;
          if (dist > 0.8) {
            r.x += (toPX / dist) * chaseSpeed * dt;
            r.z += (toPZ / dist) * chaseSpeed * dt;
            r.yaw = Math.atan2(toPX, toPZ);
          }
          r.phase += dt * 13.5;
          rounderAlertRate = Math.max(rounderAlertRate, dist < 3.5 ? 68 : 44);
        } else if (r.state === 'search') {
          r.coneMat.color.set('#ff8e2b');
          r.coneMat.opacity = 0.28;
          r.searchTimer -= dt;
          const sdx = r.lastSeenX - r.x;
          const sdz = r.lastSeenZ - r.z;
          const sd = Math.hypot(sdx, sdz);
          if (sd > 0.6) {
            r.x += (sdx / sd) * 3.8 * dt;
            r.z += (sdz / sd) * 3.8 * dt;
            r.yaw = Math.atan2(sdx, sdz);
            r.phase += dt * 8.5;
          } else {
            r.yaw += Math.sin(r.searchTimer * 3.2) * dt * 2.4;
          }
          if (r.searchTimer <= 0) {
            r.state = 'patrol';
            // Snap gently toward nearest patrol vertex
            const wp = r.points[r.segIndex];
            r.x = wp[0];
            r.z = wp[1];
            r.t = 0;
          }
        }

        if (rank[r.state] > rank[highestRounderState]) {
          highestRounderState = r.state;
        }

        r.mesh.position.set(r.x, 0, r.z);
        r.mesh.rotation.y = r.yaw;
        const moving = r.state !== 'suspicious';
        r.leftLeg.rotation.x = moving ? Math.sin(r.phase) * 0.55 : 0;
        r.rightLeg.rotation.x = moving ? -Math.sin(r.phase) * 0.55 : 0;
        r.leftArm.rotation.x = moving ? -Math.sin(r.phase) * 0.42 : -0.3;
        r.rightArm.rotation.x = moving ? Math.sin(r.phase) * 0.42 : -0.3;
      }
    }

    return {
      rounderAlertRate,
      highestRounderState,
      trafficNsState: phases.ns,
      trafficEwState: phases.ew
    };
  }
}
