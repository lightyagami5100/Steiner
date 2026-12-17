import * as THREE from 'three';
import { createToonMaterial, disableOutline } from '../engine/AnimeMaterials';
import { loadFabricMicroMaps, loadPolyHavenPbr } from '../engine/AssetTextures';
import { CollisionSystem } from '../engine/CollisionSystem';
import { loadNormalizedModel } from '../engine/ModelLoader';
import { WorldlineConfig, ZoneId } from '../types/game';
import {
  createAcousticCeilingTexture,
  createCrtScreenTexture,
  createSaturnCalendarTexture,
  createSignMaterial,
  createStonePillarTexture,
  createWhiteboardTexture
} from './ProceduralTextures';

export interface InteriorInteractable {
  id: string;
  zone: ZoneId;
  x: number;
  z: number;
  radius: number;
  label: string;
}

export class InteriorsManager {
  public readonly zones: Record<Exclude<ZoneId, 'akihabara'>, THREE.Group> = {
    lab: new THREE.Group(),
    braun: new THREE.Group(),
    radio_kaikan: new THREE.Group(),
    mayqueen: new THREE.Group()
  };

  public readonly interactables: InteriorInteractable[] = [];
  private wallOccluders: Record<Exclude<ZoneId, 'akihabara'>, THREE.Object3D[]> = {
    lab: [],
    braun: [],
    radio_kaikan: [],
    mayqueen: []
  };

  private crt42ScreenMesh!: THREE.Mesh;
  private crt42OnTex!: THREE.CanvasTexture;
  private crt42OffTex!: THREE.CanvasTexture;
  private phoneWaveGlow!: THREE.PointLight;
  private labIbnMesh!: THREE.Group;
  private timeLeapMesh!: THREE.Group;
  private gadgetShelfItems: THREE.Mesh[] = [];
  private rkSatelliteMesh!: THREE.Group;
  private rkPodiumMesh!: THREE.Group;

  constructor(parentScene: THREE.Scene, collision: CollisionSystem) {
    this.buildLab(collision);
    this.buildBraunWorkshop(collision);
    this.buildRadioKaikan8F(collision);
    this.buildMayQueen(collision);

    Object.values(this.zones).forEach((g) => {
      g.visible = false;
      parentScene.add(g);
    });
  }

  public getCameraOccluders(zone: ZoneId): THREE.Object3D[] {
    if (zone === 'akihabara') return [];
    return this.wallOccluders[zone] ?? [];
  }

  private buildRoomShell(
    zone: Exclude<ZoneId, 'akihabara'>,
    w: number,
    h: number,
    d: number,
    floorPhName: string,
    wallPhName: string | null,
    floorTint: string,
    wallColor: string,
    exitZ: number
  ): void {
    const g = this.zones[zone];

    const fPbr = loadPolyHavenPbr(floorPhName, {
      repeatX: Math.round(w / 2.2),
      repeatY: Math.round(d / 2.2)
    });
    const floorMat = disableOutline(
      new THREE.MeshStandardMaterial({
        color: floorTint,
        map: fPbr.map,
        normalMap: fPbr.normalMap,
        roughnessMap: fPbr.roughnessMap,
        normalScale: new THREE.Vector2(0.6, 0.6)
      })
    );

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    g.add(floor);

    let wallMat: THREE.Material;
    if (wallPhName) {
      const wPbr = loadPolyHavenPbr(wallPhName, { repeatX: 3, repeatY: 1 });
      wallMat = disableOutline(
        new THREE.MeshStandardMaterial({
          color: wallColor,
          map: wPbr.map,
          normalMap: wPbr.normalMap,
          roughnessMap: wPbr.roughnessMap,
          normalScale: new THREE.Vector2(0.55, 0.55),
          side: THREE.DoubleSide
        })
      );
    } else {
      wallMat = disableOutline(createToonMaterial({ color: wallColor, side: THREE.DoubleSide, noOutline: true }));
    }

    const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallMat);
    back.position.set(0, h / 2, -d / 2);
    const left = new THREE.Mesh(new THREE.PlaneGeometry(d, h), wallMat);
    left.position.set(-w / 2, h / 2, 0);
    left.rotation.y = Math.PI / 2;
    const right = new THREE.Mesh(new THREE.PlaneGeometry(d, h), wallMat);
    right.position.set(w / 2, h / 2, 0);
    right.rotation.y = -Math.PI / 2;
    const front = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallMat);
    front.position.set(0, h / 2, d / 2);
    front.rotation.y = Math.PI;
    g.add(back, left, right, front);

    for (const wall of [back, left, right, front]) {
      const geo = wall.geometry as THREE.BufferGeometry & { computeBoundsTree?: () => void };
      geo.computeBoundsTree?.();
      this.wallOccluders[zone].push(wall);
    }

    const door = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.3, 0.16), createToonMaterial({ color: '#4d3221' }));
    door.position.set(0, 1.15, exitZ + 0.35);
    g.add(door);

    const exitLight = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 0.35),
      createSignMaterial('#0f3822', '#52e685', 'EXIT', 'AKIHABARA STREET', 0.8)
    );
    exitLight.position.set(0, 2.55, exitZ + 0.25);
    exitLight.rotation.y = Math.PI;
    g.add(exitLight);

    const light = new THREE.PointLight('#fff0d6', 2.5, 24);
    light.position.set(0, h - 0.6, 0);
    g.add(light);
  }

  private buildLab(collision: CollisionSystem): void {
    collision.clearZone('lab');
    this.buildRoomShell('lab', 11.4, 3.8, 11.2, 'wood_floor_worn', 'clay_plaster', '#eddcc4', '#b9bfb2', 5.2);
    const g = this.zones.lab;
    const fabric = loadFabricMicroMaps(3, 3);

    const beamMat = createToonMaterial({ color: '#262422' });
    for (const bz of [-5.3, -1.8, 1.8]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.32, 0.28), beamMat);
      beam.position.set(0, 3.65, bz);
      g.add(beam);
    }

    const curtainMat = disableOutline(
      new THREE.MeshStandardMaterial({
        color: '#473345',
        normalMap: fabric.normalMap,
        roughnessMap: fabric.roughnessMap,
        roughness: 0.85
      })
    );
    for (let i = 0; i < 6; i++) {
      const fold = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 3.5, 8), curtainMat);
      fold.position.set(-5.55, 1.75, -4.4 + i * 0.42);
      g.add(fold);
    }
    const sunbeam = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 3.4),
      disableOutline(
        new THREE.MeshBasicMaterial({
          color: '#ffe4ad',
          transparent: true,
          opacity: 0.08,
          side: THREE.DoubleSide,
          depthWrite: false
        })
      )
    );
    sunbeam.position.set(-3.2, 1.6, -2.8);
    sunbeam.rotation.y = Math.PI / 3;
    sunbeam.rotation.z = -0.35;
    g.add(sunbeam);

    // Real Poly Haven WoodenTable_01 for PhoneWave
    const tableFallback = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.78, 1.4),
      createToonMaterial({ color: '#6b4d34' })
    );
    tableFallback.position.set(0, 0.39, -0.6);
    g.add(tableFallback);
    void loadNormalizedModel('/assets/models/polyhaven/WoodenTable_01/WoodenTable_01.gltf', 0.78).then((m) => {
      tableFallback.visible = false;
      m.position.set(0, 0, -0.6);
      g.add(m);
    });
    collision.addBox('lab', 0, -0.6, 2.5, 1.5);

    const microwave = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.55, 0.6), createToonMaterial({ color: '#e6e8ec' }));
    microwave.position.set(0, 1.06, -0.6);
    const mwWindow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.45, 0.34),
      createToonMaterial({ color: '#1b3d2b', emissive: '#3cff88', emissiveIntensity: 0.85, noOutline: true })
    );
    mwWindow.position.set(-0.1, 1.06, -0.29);
    g.add(microwave, mwWindow);

    // Photogrammetry Chemistry Set + Circuit Board + Dk Pepper can on table & bench
    void loadNormalizedModel('/assets/models/polyhaven/chemistry_set/chemistry_set.gltf', 0.42).then((chem) => {
      chem.position.set(0.82, 0.78, -0.52);
      g.add(chem);
    });
    void loadNormalizedModel('/assets/models/polyhaven/circuit_board/circuit_board.gltf', 0.06).then((pcb) => {
      pcb.position.set(-0.78, 0.78, -0.5);
      g.add(pcb);
    });
    void loadNormalizedModel('/assets/models/polyhaven/desk_lamp_arm_01/desk_lamp_arm_01.gltf', 0.52).then((dl) => {
      dl.position.set(3.8, 0.78, 2.2);
      dl.rotation.y = -Math.PI * 0.6;
      g.add(dl);
    });

    this.phoneWaveGlow = new THREE.PointLight('#4bff96', 1.4, 6);
    this.phoneWaveGlow.position.set(0, 1.2, -0.2);
    g.add(this.phoneWaveGlow);

    this.interactables.push({
      id: 'lab_phonewave',
      zone: 'lab',
      x: 0,
      z: -0.6,
      radius: 2.3,
      label: 'Use PhoneWave (name subject to change)'
    });

    // Real Poly Haven Sofa_01!
    const sofaFallback = new THREE.Group();
    const sofaMat = disableOutline(
      new THREE.MeshStandardMaterial({ color: '#5b6857', normalMap: fabric.normalMap, roughnessMap: fabric.roughnessMap })
    );
    const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.48, 0.96), sofaMat);
    sofaBase.position.set(-3.4, 0.24, 1.2);
    sofaBase.rotation.y = Math.PI / 2;
    sofaFallback.add(sofaBase);
    g.add(sofaFallback);
    void loadNormalizedModel('/assets/models/polyhaven/Sofa_01/Sofa_01.gltf', 0.92, { rotY: Math.PI / 2 }).then((s) => {
      sofaFallback.visible = false;
      s.position.set(-3.55, 0, 1.2);
      g.add(s);
    });
    collision.addBox('lab', -3.4, 1.2, 1.1, 2.4);
    this.interactables.push({
      id: 'lab_sofa',
      zone: 'lab',
      x: -3.2,
      z: 1.2,
      radius: 2.0,
      label: 'Rest on Lab Sofa (Choose Time & Restore Stamina)'
    });

    const coneGadget = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.72, 10), createToonMaterial({ color: '#8f7d64' }));
    coneGadget.position.set(-2.5, 2.05, -5.36);
    const coneRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.08, 12),
      createToonMaterial({ color: '#6b5c47' })
    );
    coneRing.position.set(-2.5, 1.72, -5.36);
    g.add(coneGadget, coneRing);

    const saturnCalendar = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 1.58),
      createToonMaterial({ map: createSaturnCalendarTexture(), color: '#ffffff', noOutline: true })
    );
    saturnCalendar.position.set(-1.1, 1.75, -5.54);
    g.add(saturnCalendar);

    // Photogrammetry Alarm Clock on shelf/desk
    void loadNormalizedModel('/assets/models/polyhaven/alarm_clock_01/alarm_clock_01.gltf', 0.22).then((clk) => {
      clk.position.set(-3.5, 1.52, -4.45);
      g.add(clk);
    });

    const daruDesk = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.78, 2.2), createToonMaterial({ color: '#393e47' }));
    daruDesk.position.set(4.1, 0.39, 1.5);
    g.add(daruDesk);
    collision.addBox('lab', 4.1, 1.5, 1.5, 2.3);

    // Photogrammetry Classic Laptop on Daru's Desk!
    void loadNormalizedModel('/assets/models/polyhaven/classic_laptop/classic_laptop.gltf', 0.38, {
      rotY: -Math.PI / 2
    }).then((laptop) => {
      laptop.position.set(4.0, 0.78, 1.5);
      g.add(laptop);
    });

    this.labIbnMesh = new THREE.Group();
    const ibnBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.42, 0.55),
      createToonMaterial({ color: '#e6dfd0', emissive: '#ff8e36', emissiveIntensity: 0.35 })
    );
    ibnBody.position.set(3.9, 0.99, 0.55);
    this.labIbnMesh.add(ibnBody);
    g.add(this.labIbnMesh);

    this.interactables.push({
      id: 'lab_daru_pc',
      zone: 'lab',
      x: 3.3,
      z: 1.5,
      radius: 2.2,
      label: 'Inspect Daru’s Terminal / IBN 5100'
    });

    const leapBench = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.78, 1.2), createToonMaterial({ color: '#4c525e' }));
    leapBench.position.set(2.4, 0.39, -3.4);
    g.add(leapBench);
    collision.addBox('lab', 2.4, -3.4, 1.9, 1.3);

    this.timeLeapMesh = new THREE.Group();
    const headset = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.08, 8, 18),
      createToonMaterial({ color: '#ff7a1a', emissive: '#ff6a00', emissiveIntensity: 0.9 })
    );
    headset.rotation.x = Math.PI / 2;
    headset.position.set(2.4, 0.92, -3.4);
    this.timeLeapMesh.add(headset);
    g.add(this.timeLeapMesh);

    this.interactables.push({
      id: 'lab_timeleap',
      zone: 'lab',
      x: 2.3,
      z: -2.4,
      radius: 2.2,
      label: 'Activate Time Leap Machine'
    });

    const wb = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 1.7),
      createToonMaterial({ map: createWhiteboardTexture(), color: '#ffffff', noOutline: true })
    );
    wb.position.set(2.2, 1.95, -5.52);
    g.add(wb);

    // Photogrammetry Shelf_01 for Future Gadgets #1-#8
    const shelfFallback = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.8, 0.6), createToonMaterial({ color: '#5c4632' }));
    shelfFallback.position.set(-4.0, 0.9, -4.6);
    g.add(shelfFallback);
    void loadNormalizedModel('/assets/models/polyhaven/Shelf_01/Shelf_01.gltf', 1.85).then((sh) => {
      shelfFallback.visible = false;
      sh.position.set(-4.0, 0, -4.6);
      g.add(sh);
    });
    collision.addBox('lab', -4.0, -4.6, 2.3, 0.7);

    const colors = ['#ff5a5a', '#4be0a2', '#ffd152', '#70b8ff', '#e882ff', '#ff2e4c', '#3de0c8', '#73ff8a'];
    for (let i = 0; i < 8; i++) {
      const item = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.28, 0.28),
        createToonMaterial({ color: colors[i], emissive: colors[i], emissiveIntensity: 0.35 })
      );
      item.position.set(-4.75 + (i % 4) * 0.5, i < 4 ? 1.35 : 0.78, -4.45);
      item.visible = i === 7;
      g.add(item);
      this.gadgetShelfItems.push(item);
    }
  }

  private buildBraunWorkshop(collision: CollisionSystem): void {
    collision.clearZone('braun');
    this.buildRoomShell('braun', 9.8, 3.6, 10.2, 'old_wood_floor', 'clay_plaster', '#a69688', '#a3998e', 4.7);
    const g = this.zones.braun;

    // Stacked Real Photogrammetry Vintage Television_01 CRT TVs!
    const tvSpots: [number, number, number][] = [
      [-3.5, 0, -3.5],
      [-3.5, 0.78, -3.5],
      [-2.1, 0, -3.6],
      [3.6, 0, 1.5]
    ];
    for (const [cx, cy, cz] of tvSpots) {
      void loadNormalizedModel('/assets/models/polyhaven/Television_01/Television_01.gltf', 0.8).then((tv) => {
        tv.position.set(cx, cy, cz);
        g.add(tv);
      });
    }
    collision.addBox('braun', -2.9, -3.5, 2.6, 1.2);

    // Real CC0 Workbench + Tool Cart for Braun CRT Repair Shift
    void loadNormalizedModel('/assets/models/city/workbench.glb', 0.95, { rotY: Math.PI / 2 }).then((wb) => {
      wb.position.set(-2.9, 0, 1.5);
      g.add(wb);
    });
    void loadNormalizedModel('/assets/models/city/tool_cart.glb', 0.88).then((tc) => {
      tc.position.set(-3.8, 0, 2.9);
      g.add(tc);
    });
    collision.addBox('braun', -2.8, 1.5, 2.1, 1.2);
    this.interactables.push({
      id: 'braun_parttime',
      zone: 'braun',
      x: -2.0,
      z: 1.5,
      radius: 2.1,
      label: 'Help Mr. Braun Repair CRTs (+¥600 Shift)'
    });

    const crtStand = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.7, 1.2), createToonMaterial({ color: '#38322c' }));
    crtStand.position.set(2.6, 0.35, -3.0);
    g.add(crtStand);
    collision.addBox('braun', 2.6, -3.0, 2.2, 1.3);

    const crt42Body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.35, 1.05), createToonMaterial({ color: '#1c1e24' }));
    crt42Body.position.set(2.6, 1.38, -3.0);
    g.add(crt42Body);

    this.crt42OnTex = createCrtScreenTexture(true);
    this.crt42OffTex = createCrtScreenTexture(false);
    this.crt42ScreenMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.55, 1.05),
      createToonMaterial({
        map: this.crt42OnTex,
        color: '#ffffff',
        emissiveMap: this.crt42OnTex,
        emissive: '#ffffff',
        emissiveIntensity: 0.9,
        noOutline: true
      })
    );
    this.crt42ScreenMesh.position.set(2.6, 1.38, -2.46);
    g.add(this.crt42ScreenMesh);

    this.interactables.push({
      id: 'braun_crt42',
      zone: 'braun',
      x: 2.5,
      z: -2.0,
      radius: 2.3,
      label: 'Toggle 42" CRT TV Power (PhoneWave Lifter)'
    });
  }

  private buildRadioKaikan8F(collision: CollisionSystem): void {
    collision.clearZone('radio_kaikan');
    this.buildRoomShell('radio_kaikan', 13.4, 4.4, 14.4, 'concrete_pavers_02', null, '#99a0ad', '#b5b2a8', 6.8);
    const g = this.zones.radio_kaikan;

    const ceiling = new THREE.Mesh(
      new THREE.PlaneGeometry(13.4, 14.4),
      disableOutline(
        createToonMaterial({
          map: createAcousticCeilingTexture(),
          color: '#ffffff',
          emissive: '#d8e0d5',
          emissiveMap: createAcousticCeilingTexture(),
          emissiveIntensity: 0.25,
          noOutline: true
        })
      )
    );
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, 4.35, 0);
    g.add(ceiling);

    const pillar = new THREE.Mesh(
      new THREE.BoxGeometry(1.55, 4.4, 1.55),
      createToonMaterial({ map: createStonePillarTexture(), color: '#ffffff' })
    );
    pillar.position.set(-4.3, 2.2, -2.5);
    g.add(pillar);
    collision.addBox('radio_kaikan', -4.3, -2.5, 1.65, 1.65);

    const chairMat = createToonMaterial({ color: '#3b4e73' });
    for (const cx of [-3.4, -1.6, 1.6, 3.4]) {
      for (const cz of [0.8, 2.6]) {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.75, 0.7), chairMat);
        seat.position.set(cx, 0.38, cz);
        g.add(seat);
        collision.addBox('radio_kaikan', cx, cz, 0.95, 0.75);
      }
    }

    this.rkPodiumMesh = new THREE.Group();
    const podium = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.15, 0.9), createToonMaterial({ color: '#423026' }));
    podium.position.set(0, 0.58, -4.5);
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 1.4),
      createSignMaterial('#162442', '#ffd24d', 'タイムマシン発表記者会見', 'DR. NAKABACHI — TIME MACHINE SYMPOSIUM', 0.5)
    );
    banner.position.set(0, 2.7, -7.1);
    this.rkPodiumMesh.add(podium, banner);
    g.add(this.rkPodiumMesh);

    this.rkSatelliteMesh = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.5, 4.5, 8), createToonMaterial({ color: '#485466' }));
    hull.rotation.z = 0.7;
    hull.position.set(1.8, 1.8, -4.4);
    const glow = new THREE.Mesh(
      new THREE.TorusGeometry(2.0, 0.18, 8, 18),
      createToonMaterial({ color: '#4fe0ff', emissive: '#1ab8ff', emissiveIntensity: 1.4, noOutline: true })
    );
    glow.position.set(1.2, 2.0, -4.2);
    glow.rotation.z = 0.7;
    this.rkSatelliteMesh.add(hull, glow);
    g.add(this.rkSatelliteMesh);

    this.interactables.push({
      id: 'rk_8f_spot',
      zone: 'radio_kaikan',
      x: 0,
      z: -3.5,
      radius: 2.8,
      label: 'Inspect Radio Kaikan 8F Event Site'
    });
  }

  private buildMayQueen(collision: CollisionSystem): void {
    collision.clearZone('mayqueen');
    this.buildRoomShell('mayqueen', 11.4, 3.8, 12.2, 'checkered_pavement_tiles', null, '#ffedf6', '#faeef5', 5.6);
    const g = this.zones.mayqueen;

    const counter = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.05, 1.2), createToonMaterial({ color: '#ff8cc6' }));
    counter.position.set(0, 0.52, -4.2);
    g.add(counter);
    collision.addBox('mayqueen', 0, -4.2, 6.9, 1.3);

    this.interactables.push({
      id: 'mayqueen_shop',
      zone: 'mayqueen',
      x: 0,
      z: -2.8,
      radius: 2.4,
      label: 'Order Food & Gifts at MayQueen+Nyan² Counter'
    });

    const menu = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 1.4),
      createSignMaterial('#4d1638', '#ff99d1', 'メイクイーン＋ニャン²', 'OMURICE • NYAN PARFAIT • RAINET DUELS', 0.7)
    );
    menu.position.set(0, 2.4, -6.0);
    g.add(menu);

    const duelTable = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.78, 1.6), createToonMaterial({ color: '#1b2742' }));
    duelTable.position.set(-2.8, 0.39, 2.2);
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(1.2, 1.2),
      createSignMaterial('#0c172b', '#3de0c8', 'RAINET', 'ACCESS BATTLERS', 0.9)
    );
    board.rotation.x = -Math.PI / 2;
    board.position.set(-2.8, 0.8, 2.2);
    g.add(duelTable, board);
    collision.addBox('mayqueen', -2.8, 2.2, 1.7, 1.7);

    this.interactables.push({
      id: 'mayqueen_rainet',
      zone: 'mayqueen',
      x: -2.8,
      z: 2.2,
      radius: 2.2,
      label: 'Play RaiNet Access Battlers Duel'
    });

    // Real Poly Haven Cafe Tables & Chairs at MayQueen+Nyan²!
    void loadNormalizedModel('/assets/models/polyhaven/coffee_table_round_01/coffee_table_round_01.gltf', 0.75).then(
      (tbl) => {
        tbl.position.set(2.8, 0, -1.8);
        g.add(tbl);
      }
    );
    void loadNormalizedModel('/assets/models/polyhaven/WoodenChair_01/WoodenChair_01.gltf', 0.88).then((ch) => {
      const c1 = ch;
      c1.position.set(1.95, 0, -1.8);
      c1.rotation.y = Math.PI / 2;
      const c2 = ch.clone(true);
      c2.position.set(3.65, 0, -1.8);
      c2.rotation.y = -Math.PI / 2;
      g.add(c1, c2);
    });
    collision.addBox('mayqueen', 2.8, -1.8, 1.6, 1.6);
  }

  public syncState(wl: WorldlineConfig, crt42On: boolean, craftedGadgets: number[], chapter: number): void {
    const tex = crt42On ? this.crt42OnTex : this.crt42OffTex;
    const mat = this.crt42ScreenMesh.material as THREE.MeshToonMaterial;
    mat.map = tex;
    mat.emissiveMap = tex;
    mat.emissiveIntensity = crt42On ? 0.95 : 0.12;
    mat.needsUpdate = true;

    this.phoneWaveGlow.intensity = crt42On ? 1.5 : 0.25;
    this.labIbnMesh.visible = wl.ibnInLab;
    this.timeLeapMesh.visible = chapter >= 5 || wl.id === 'steins_gate';

    this.rkSatelliteMesh.visible = wl.satelliteCrashed;
    this.rkPodiumMesh.visible = !wl.satelliteCrashed;

    this.gadgetShelfItems.forEach((mesh, idx) => {
      mesh.visible = craftedGadgets.includes(idx + 1);
    });
  }

  public setActiveZone(zone: ZoneId): void {
    (Object.keys(this.zones) as Array<Exclude<ZoneId, 'akihabara'>>).forEach((k) => {
      this.zones[k].visible = zone === k;
    });
  }
}
