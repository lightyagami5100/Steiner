import * as THREE from 'three';
import { CollisionSystem } from '../engine/CollisionSystem';
import { WorldlineConfig, ZoneId } from '../types/game';
import { createCrtScreenTexture, createSignMaterial, createWhiteboardTexture } from './ProceduralTextures';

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

  private buildRoomShell(
    zone: Exclude<ZoneId, 'akihabara'>,
    w: number,
    h: number,
    d: number,
    floorColor: string,
    wallColor: string,
    exitZ: number
  ): void {
    const g = this.zones[zone];
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshStandardMaterial({ color: floorColor, roughness: 0.85 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    g.add(floor);

    const wallMat = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.82, side: THREE.DoubleSide });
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

    // Exit door visual
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 2.3, 0.16),
      new THREE.MeshStandardMaterial({ color: '#4d3221', roughness: 0.7 })
    );
    door.position.set(0, 1.15, exitZ + 0.35);
    g.add(door);

    const exitLight = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 0.35),
      createSignMaterial('#0f3822', '#52e685', 'EXIT', 'AKIHABARA STREET', 0.8)
    );
    exitLight.position.set(0, 2.55, exitZ + 0.25);
    exitLight.rotation.y = Math.PI;
    g.add(exitLight);

    // Overhead warm room light
    const light = new THREE.PointLight('#fff0d6', 2.4, 24);
    light.position.set(0, h - 0.6, 0);
    g.add(light);
  }

  private buildLab(collision: CollisionSystem): void {
    collision.clearZone('lab');
    this.buildRoomShell('lab', 11.4, 3.8, 11.2, '#b89e76', '#d9d0be', 5.2);
    const g = this.zones.lab;

    // Central table + PhoneWave (name subject to change)
    const table = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.78, 1.4),
      new THREE.MeshStandardMaterial({ color: '#5c422c', roughness: 0.75 })
    );
    table.position.set(0, 0.39, -0.6);
    g.add(table);
    collision.addBox('lab', 0, -0.6, 2.5, 1.5);

    const microwave = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.55, 0.6),
      new THREE.MeshStandardMaterial({ color: '#e6e8ec', roughness: 0.4 })
    );
    microwave.position.set(0, 1.06, -0.6);
    const mwWindow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.45, 0.34),
      new THREE.MeshStandardMaterial({ color: '#1b3d2b', emissive: '#3cff88', emissiveIntensity: 0.85 })
    );
    mwWindow.position.set(-0.1, 1.06, -0.29);
    g.add(microwave, mwWindow);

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

    // Green Sofa (rest / advance time)
    const sofa = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 0.75, 1.0),
      new THREE.MeshStandardMaterial({ color: '#3b7352', roughness: 0.8 })
    );
    sofa.position.set(-3.4, 0.38, 1.2);
    sofa.rotation.y = Math.PI / 2;
    g.add(sofa);
    collision.addBox('lab', -3.4, 1.2, 1.1, 2.4);
    this.interactables.push({
      id: 'lab_sofa',
      zone: 'lab',
      x: -3.2,
      z: 1.2,
      radius: 2.0,
      label: 'Rest on Lab Sofa (+2 Hours & Restore Stamina)'
    });

    // Daru's Dual-Monitor Desk + IBN 5100 spot
    const daruDesk = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.78, 2.2),
      new THREE.MeshStandardMaterial({ color: '#393e47', roughness: 0.7 })
    );
    daruDesk.position.set(4.1, 0.39, 1.5);
    g.add(daruDesk);
    collision.addBox('lab', 4.1, 1.5, 1.5, 2.3);

    for (const mz of [1.0, 2.0]) {
      const mon = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.55, 0.75),
        new THREE.MeshStandardMaterial({ color: '#1a2333', emissive: '#3aa8ff', emissiveIntensity: 0.75 })
      );
      mon.position.set(4.3, 1.08, mz);
      g.add(mon);
    }

    // IBN 5100 in Lab (appears once retrieved from shrine)
    this.labIbnMesh = new THREE.Group();
    const ibnBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.42, 0.55),
      new THREE.MeshStandardMaterial({ color: '#e6dfd0', emissive: '#ff8e36', emissiveIntensity: 0.35 })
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

    // Kurisu's Time Leap Machine Bench (North-East corner)
    const leapBench = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.78, 1.2),
      new THREE.MeshStandardMaterial({ color: '#4c525e', roughness: 0.7 })
    );
    leapBench.position.set(2.4, 0.39, -3.4);
    g.add(leapBench);
    collision.addBox('lab', 2.4, -3.4, 1.9, 1.3);

    this.timeLeapMesh = new THREE.Group();
    const headset = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.08, 8, 18),
      new THREE.MeshStandardMaterial({ color: '#ff7a1a', emissive: '#ff6a00', emissiveIntensity: 0.9 })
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

    // Whiteboard on North Wall
    const wb = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 1.7),
      new THREE.MeshStandardMaterial({ map: createWhiteboardTexture(), roughness: 0.45 })
    );
    wb.position.set(-1.5, 1.9, -5.52);
    g.add(wb);

    // Future Gadget Display Shelf (North-West corner)
    const shelf = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 1.8, 0.6),
      new THREE.MeshStandardMaterial({ color: '#5c4632', roughness: 0.8 })
    );
    shelf.position.set(-4.0, 0.9, -4.6);
    g.add(shelf);
    collision.addBox('lab', -4.0, -4.6, 2.3, 0.7);

    const colors = ['#ff5a5a', '#4be0a2', '#ffd152', '#70b8ff', '#e882ff', '#ff2e4c', '#3de0c8', '#73ff8a'];
    for (let i = 0; i < 8; i++) {
      const item = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.28, 0.28),
        new THREE.MeshStandardMaterial({ color: colors[i], emissive: colors[i], emissiveIntensity: 0.4 })
      );
      item.position.set(-4.75 + (i % 4) * 0.5, i < 4 ? 1.35 : 0.78, -4.45);
      item.visible = i === 7; // FG-08 starts present
      g.add(item);
      this.gadgetShelfItems.push(item);
    }
  }

  private buildBraunWorkshop(collision: CollisionSystem): void {
    collision.clearZone('braun');
    this.buildRoomShell('braun', 9.8, 3.6, 10.2, '#695b4e', '#9e9284', 4.7);
    const g = this.zones.braun;

    // Stacks of vintage CRT TVs
    const crtCaseMat = new THREE.MeshStandardMaterial({ color: '#2b2824', roughness: 0.7 });
    const crtGlowMat = new THREE.MeshStandardMaterial({
      color: '#6ec8d6',
      emissive: '#3aa8bd',
      emissiveIntensity: 0.45
    });
    for (const [cx, cy, cz] of [
      [-3.5, 0.5, -3.5],
      [-3.5, 1.4, -3.5],
      [-2.2, 0.5, -3.6],
      [3.6, 0.5, 1.5]
    ]) {
      const tv = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.85, 0.85), crtCaseMat);
      tv.position.set(cx, cy, cz);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.62), crtGlowMat);
      scr.position.set(cx, cy, cz + 0.44);
      g.add(tv, scr);
    }
    collision.addBox('braun', -2.9, -3.5, 2.6, 1.2);

    // THE Iconic 42" CRT Television
    const crtStand = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.7, 1.2),
      new THREE.MeshStandardMaterial({ color: '#38322c', roughness: 0.75 })
    );
    crtStand.position.set(2.6, 0.35, -3.0);
    g.add(crtStand);
    collision.addBox('braun', 2.6, -3.0, 2.2, 1.3);

    const crt42Body = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 1.35, 1.05),
      new THREE.MeshStandardMaterial({ color: '#1c1e24', roughness: 0.55 })
    );
    crt42Body.position.set(2.6, 1.38, -3.0);
    g.add(crt42Body);

    this.crt42OnTex = createCrtScreenTexture(true);
    this.crt42OffTex = createCrtScreenTexture(false);
    this.crt42ScreenMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.55, 1.05),
      new THREE.MeshStandardMaterial({
        map: this.crt42OnTex,
        emissiveMap: this.crt42OnTex,
        emissive: new THREE.Color('#ffffff'),
        emissiveIntensity: 0.9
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
    this.buildRoomShell('radio_kaikan', 13.4, 4.4, 14.4, '#4e545e', '#c9c4b8', 6.8);
    const g = this.zones.radio_kaikan;

    // Conference seating rows
    const chairMat = new THREE.MeshStandardMaterial({ color: '#3b4e73', roughness: 0.7 });
    for (const cx of [-3.4, -1.6, 1.6, 3.4]) {
      for (const cz of [0.8, 2.6]) {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.75, 0.7), chairMat);
        seat.position.set(cx, 0.38, cz);
        g.add(seat);
        collision.addBox('radio_kaikan', cx, cz, 0.95, 0.75);
      }
    }

    // Dr. Nakabachi Lecture Podium (Beta worldline)
    this.rkPodiumMesh = new THREE.Group();
    const podium = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 1.15, 0.9),
      new THREE.MeshStandardMaterial({ color: '#423026', roughness: 0.7 })
    );
    podium.position.set(0, 0.58, -4.5);
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 1.4),
      createSignMaterial('#162442', '#ffd24d', 'タイムマシン発表記者会見', 'DR. NAKABACHI — TIME MACHINE SYMPOSIUM', 0.5)
    );
    banner.position.set(0, 2.7, -7.1);
    this.rkPodiumMesh.add(podium, banner);
    g.add(this.rkPodiumMesh);

    // Crashed FG204 Satellite Breach (Alpha worldlines)
    this.rkSatelliteMesh = new THREE.Group();
    const hull = new THREE.Mesh(
      new THREE.CylinderGeometry(1.9, 2.5, 4.5, 8),
      new THREE.MeshStandardMaterial({ color: '#485466', metalness: 0.6, roughness: 0.4 })
    );
    hull.rotation.z = 0.7;
    hull.position.set(1.8, 1.8, -4.4);
    const glow = new THREE.Mesh(
      new THREE.TorusGeometry(2.0, 0.18, 8, 18),
      new THREE.MeshStandardMaterial({ color: '#4fe0ff', emissive: '#1ab8ff', emissiveIntensity: 1.5 })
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
    this.buildRoomShell('mayqueen', 11.4, 3.8, 12.2, '#f2d9e6', '#faeef5', 5.6);
    const g = this.zones.mayqueen;

    // Maid Cafe Counter at North
    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 1.05, 1.2),
      new THREE.MeshStandardMaterial({ color: '#ff8cc6', roughness: 0.5 })
    );
    counter.position.set(0, 0.52, -4.2);
    g.add(counter);
    collision.addBox('mayqueen', 0, -4.2, 6.9, 1.3);

    const menu = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 1.4),
      createSignMaterial('#4d1638', '#ff99d1', 'メイクイーン＋ニャン²', 'OMURICE • NYAN PARFAIT • RAINET DUELS', 0.7)
    );
    menu.position.set(0, 2.4, -6.0);
    g.add(menu);

    // RaiNet Access Battlers Duel Table
    const duelTable = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.78, 1.6),
      new THREE.MeshStandardMaterial({ color: '#1b2742', roughness: 0.45 })
    );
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

    // Dining Table East
    const tableE = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.75, 1.5),
      new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 })
    );
    tableE.position.set(2.8, 0.38, -1.8);
    g.add(tableE);
    collision.addBox('mayqueen', 2.8, -1.8, 1.6, 1.6);
  }

  public syncState(wl: WorldlineConfig, crt42On: boolean, craftedGadgets: number[], chapter: number): void {
    const tex = crt42On ? this.crt42OnTex : this.crt42OffTex;
    const mat = this.crt42ScreenMesh.material as THREE.MeshStandardMaterial;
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

