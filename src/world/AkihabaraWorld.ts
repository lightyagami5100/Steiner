import * as THREE from 'three';
import { STREET_MACHINES } from '../data/akihabaraMap';
import { SCRAP_SPAWNS } from '../data/gadgets';
import { createToonMaterial, disableOutline } from '../engine/AnimeMaterials';
import { createDetailNormalMap, loadWorldTexture } from '../engine/AssetTextures';
import { CollisionSystem } from '../engine/CollisionSystem';
import { DayNightSystem } from '../engine/DayNightSystem';
import { WorldlineConfig } from '../types/game';
import {
  BillboardSet,
  createBuildingFacadeTexture,
  createSignMaterial
} from './ProceduralTextures';

export interface WorldScrapNode {
  id: string;
  mesh: THREE.Group;
  x: number;
  z: number;
  parts: number;
  name: string;
}

export class AkihabaraWorld {
  public readonly group = new THREE.Group();
  private satelliteGroup = new THREE.Group();
  private shrineIbnMesh!: THREE.Group;
  private riverMesh!: THREE.Mesh;
  private doorBeacons: THREE.Mesh[] = [];
  private billboardSwaps: { mesh: THREE.Mesh; set: BillboardSet }[] = [];
  private scrapNodes: WorldScrapNode[] = [];
  private mayqueenSignMesh!: THREE.Mesh;
  private mayqueenAwningMat!: THREE.MeshToonMaterial;
  private facadeSwaps: { mesh: THREE.Mesh; moeMat: THREE.MeshToonMaterial; austereMat: THREE.MeshToonMaterial; roofMat: THREE.MeshToonMaterial }[] = [];

  constructor(collision: CollisionSystem, dayNight: DayNightSystem) {
    collision.clearZone('akihabara');
    this.buildTerrainAndRoads(collision);
    this.buildManseibashiAndRiver(collision, dayNight);
    this.buildOhiyamaBuilding(collision, dayNight);
    this.buildRadioKaikan(collision, dayNight);
    this.buildJRAkihabaraViaduct(collision, dayNight);
    this.buildAkihabaraUPX(collision, dayNight);
    this.buildMayQueenBuilding(collision, dayNight);
    this.buildChuoDoriAndJunkBlocks(collision, dayNight);
    this.buildUtilityPolesAndLines();
    this.buildYanabayashiShrine(collision, dayNight);
    this.buildStreetProps(collision, dayNight);
    this.buildScrapPickups();
  }

  private addBuildingBox(
    collision: CollisionSystem,
    x: number,
    z: number,
    w: number,
    h: number,
    d: number,
    facadeColor: string,
    windowGlow: string,
    floors = 8,
    registerCollider = true
  ): THREE.Mesh {
    const tex = createBuildingFacadeTexture(facadeColor, windowGlow, floors);
    const sideMat = createToonMaterial({ map: tex, color: '#ffffff', outlineThickness: 0.0022 });
    const roofMat = createToonMaterial({ color: '#333842', outlineThickness: 0.0022 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [
      sideMat,
      sideMat,
      roofMat,
      roofMat,
      sideMat,
      sideMat
    ]);
    mesh.position.set(x, h / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);

    // Anime rooftop AC condenser & parapet accent
    const acBox = new THREE.Mesh(
      new THREE.BoxGeometry(Math.min(2.6, w * 0.28), 1.1, Math.min(2.2, d * 0.25)),
      createToonMaterial({ color: '#9ba1a6', outlineThickness: 0.002 })
    );
    acBox.position.set(x - w * 0.18, h + 0.55, z + d * 0.15);
    this.group.add(acBox);

    if (registerCollider) {
      collision.addBox('akihabara', x, z, w, d);
    }
    return mesh;
  }

  private addSwappableSign(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    rotY: number,
    moeMat: THREE.MeshToonMaterial,
    austereMat: THREE.MeshToonMaterial
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), moeMat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    this.group.add(mesh);
    this.billboardSwaps.push({ mesh, set: { moe: moeMat, austere: austereMat } });
    return mesh;
  }

  private buildTerrainAndRoads(collision: CollisionSystem): void {
    const sidewalkTex = loadWorldTexture('tex_sidewalk.jpg', { repeatX: 28, repeatY: 30 });
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(280, 320),
      createToonMaterial({
        map: sidewalkTex,
        normalMap: createDetailNormalMap(28, 30),
        normalScale: new THREE.Vector2(0.35, 0.35),
        color: '#ffffff',
        noOutline: true
      })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, 12);
    ground.receiveShadow = true;
    this.group.add(ground);

    const asphaltTex = loadWorldTexture('tex_asphalt.jpg', { repeatX: 2, repeatY: 18 });
    const roadMat = createToonMaterial({
      map: asphaltTex,
      normalMap: createDetailNormalMap(4, 24),
      normalScale: new THREE.Vector2(0.55, 0.55),
      color: '#ffffff',
      noOutline: true
    });

    const chuoNorth = new THREE.Mesh(new THREE.PlaneGeometry(20, 198), roadMat);
    chuoNorth.rotation.x = -Math.PI / 2;
    chuoNorth.position.set(-5, 0.02, -16);
    chuoNorth.receiveShadow = true;
    this.group.add(chuoNorth);

    // Chuo-dori center dashed lane markings
    const laneMat = createToonMaterial({ color: '#edece4', noOutline: true });
    for (let lz = -108; lz <= 74; lz += 6.5) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 3.2), laneMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(-5, 0.03, lz);
      this.group.add(dash);
    }

    const chuoSouth = new THREE.Mesh(new THREE.PlaneGeometry(18, 60), roadMat);
    chuoSouth.rotation.x = -Math.PI / 2;
    chuoSouth.position.set(-5, 0.02, 128);
    chuoSouth.receiveShadow = true;
    this.group.add(chuoSouth);

    const crossRoadTex = loadWorldTexture('tex_asphalt.jpg', { repeatX: 2, repeatY: 14 });
    const crossRoad = new THREE.Mesh(
      new THREE.PlaneGeometry(15, 220),
      createToonMaterial({
        map: crossRoadTex,
        normalMap: createDetailNormalMap(4, 18),
        color: '#ffffff',
        noOutline: true
      })
    );
    crossRoad.rotation.x = -Math.PI / 2;
    crossRoad.rotation.z = Math.PI / 2;
    crossRoad.position.set(0, 0.025, 22);
    crossRoad.receiveShadow = true;
    this.group.add(crossRoad);

    const junkTex = loadWorldTexture('tex_asphalt.jpg', { repeatX: 1, repeatY: 12 });
    const junkRoad = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 130),
      createToonMaterial({
        map: junkTex,
        normalMap: createDetailNormalMap(2, 14),
        color: '#ffffff',
        noOutline: true
      })
    );
    junkRoad.rotation.x = -Math.PI / 2;
    junkRoad.position.set(-46, 0.02, -32);
    junkRoad.receiveShadow = true;
    this.group.add(junkRoad);

    const stripeMat = createToonMaterial({ color: '#eceff4', noOutline: true });
    const crosswalkZs = [12, 32, -35];
    for (const cz of crosswalkZs) {
      for (let i = -3; i <= 3; i++) {
        const stripe = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 3.6), stripeMat);
        stripe.rotation.x = -Math.PI / 2;
        stripe.position.set(-5 + i * 2.3, 0.035, cz);
        this.group.add(stripe);
      }
    }

    const park = new THREE.Mesh(
      new THREE.PlaneGeometry(54, 42),
      createToonMaterial({ color: '#4f7a4e', noOutline: true })
    );
    park.rotation.x = -Math.PI / 2;
    park.position.set(-64, 0.03, 55);
    park.receiveShadow = true;
    this.group.add(park);

    const trunkMat = createToonMaterial({ color: '#593e2c', outlineThickness: 0.0025 });
    const leafMat = createToonMaterial({ color: '#457343', outlineThickness: 0.0028 });
    for (const [tx, tz] of [
      [-82, 42],
      [-74, 66],
      [-52, 46],
      [-48, 66]
    ]) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 3.2, 8), trunkMat);
      trunk.position.set(tx, 1.6, tz);
      trunk.castShadow = true;
      this.group.add(trunk);
      const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(2.3, 1), leafMat);
      canopy.position.set(tx, 4.1, tz);
      canopy.castShadow = true;
      this.group.add(canopy);
      collision.addBox('akihabara', tx, tz, 1.1, 1.1);
    }
  }

  private buildManseibashiAndRiver(collision: CollisionSystem, dayNight: DayNightSystem): void {
    this.riverMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(280, 22),
      disableOutline(
        new THREE.MeshStandardMaterial({
          color: '#205570',
          roughness: 0.18,
          metalness: 0.45
        })
      )
    );
    this.riverMesh.rotation.x = -Math.PI / 2;
    this.riverMesh.position.set(0, -0.35, 90);
    this.group.add(this.riverMesh);

    const wallMat = createToonMaterial({ color: '#78483c', outlineThickness: 0.0024 });
    for (const sideZ of [79, 101]) {
      const wLeft = new THREE.Mesh(new THREE.BoxGeometry(97, 1.1, 0.8), wallMat);
      wLeft.position.set(-63.5, 0.55, sideZ);
      this.group.add(wLeft);
      collision.addBox('akihabara', -63.5, sideZ, 97, 1.2);

      const wRight = new THREE.Mesh(new THREE.BoxGeometry(107, 1.1, 0.8), wallMat);
      wRight.position.set(58.5, 0.55, sideZ);
      this.group.add(wRight);
      collision.addBox('akihabara', 58.5, sideZ, 107, 1.2);
    }

    const bridgeDeck = new THREE.Mesh(
      new THREE.BoxGeometry(20, 0.7, 24),
      createToonMaterial({ color: '#52565e', noOutline: true })
    );
    bridgeDeck.position.set(-5, -0.25, 90);
    bridgeDeck.receiveShadow = true;
    this.group.add(bridgeDeck);

    const railMat = createToonMaterial({ color: '#82463a', outlineThickness: 0.0025 });
    for (const rx of [-14.8, 4.8]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.2, 24), railMat);
      rail.position.set(rx, 0.6, 90);
      rail.castShadow = true;
      this.group.add(rail);
      collision.addBox('akihabara', rx, 90, 0.8, 24);
    }

    const bulbMat = createToonMaterial({
      color: '#ffdd99',
      emissive: '#ffaa44',
      emissiveIntensity: 0.4,
      noOutline: true
    });
    for (const [lx, lz] of [
      [-14.5, 81],
      [4.5, 81],
      [-14.5, 99],
      [4.5, 99]
    ]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 3.6, 8), railMat);
      post.position.set(lx, 1.8, lz);
      this.group.add(post);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), bulbMat.clone());
      bulb.position.set(lx, 3.75, lz);
      this.group.add(bulb);
      const pt = new THREE.PointLight('#ffb76b', 0, 20);
      pt.position.set(lx, 3.8, lz);
      this.group.add(pt);
      dayNight.registerStreetLight(pt, bulb, 5.5);
    }
  }

  private buildOhiyamaBuilding(collision: CollisionSystem, dayNight: DayNightSystem): void {
    const x = -72;
    const z = -60;
    const w = 13;
    const h = 11.5;
    const d = 14;

    const body = this.addBuildingBox(collision, x, z, w, h, d, '#cfc2ab', '#ffe2b3', 3, true);
    body.name = 'ohiyama_building';

    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.5, 6.4),
      createToonMaterial({ color: '#d96f21' })
    );
    awning.position.set(x + w / 2 + 0.85, 3.1, z + 3.2);
    awning.castShadow = true;
    this.group.add(awning);

    const braunSign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.8, 1.3),
      createSignMaterial('#2a1c12', '#ff8c2b', 'ブラウン管工房', 'BRAUN TUBE WORKSHOP 1F', 0.55)
    );
    braunSign.position.set(x + w / 2 + 0.08, 3.9, z + 3.2);
    braunSign.rotation.y = Math.PI / 2;
    this.group.add(braunSign);

    const labSign = new THREE.Mesh(
      new THREE.PlaneGeometry(6.8, 1.5),
      createSignMaterial('#161b24', '#ff7a1a', '未来ガジェット研究所', 'FUTURE GADGET LAB 2F', 0.65)
    );
    labSign.position.set(x + w / 2 + 0.08, 7.6, z - 2.6);
    labSign.rotation.y = Math.PI / 2;
    this.group.add(labSign);

    const stairMat = createToonMaterial({ color: '#616873' });
    for (let i = 0; i < 6; i++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.35, 1.0), stairMat);
      step.position.set(x + w / 2 + 0.85, 0.25 + i * 0.45, z - 4.5 + i * 0.5);
      this.group.add(step);
    }

    const frameMat = createToonMaterial({ color: '#2ea86f' });
    const tireMat = createToonMaterial({ color: '#1b1d22' });
    const bike = new THREE.Group();
    const w1 = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 8, 16), tireMat);
    w1.position.set(-0.45, 0.35, 0);
    const w2 = w1.clone();
    w2.position.set(0.45, 0.35, 0);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.08), frameMat);
    bar.position.set(0, 0.62, 0);
    bike.add(w1, w2, bar);
    bike.position.set(x + w / 2 + 2.2, 0, z + 5.8);
    bike.rotation.y = 0.35;
    this.group.add(bike);

    this.addDoorBeacon(-63.5, -64, '#ff7a1a', dayNight);
    this.addDoorBeacon(-63.5, -56, '#f2a65a', dayNight);
  }

  private buildRadioKaikan(collision: CollisionSystem, dayNight: DayNightSystem): void {
    const x = 36;
    const z = 40;
    const w = 22;
    const h = 30;
    const d = 22;
    const rkSideMat = createToonMaterial({
      map: loadWorldTexture('tex_radiokaikan.jpg'),
      normalMap: createDetailNormalMap(2, 2),
      color: '#ffffff',
      outlineThickness: 0.0024
    });
    const rkRoofMat = createToonMaterial({ color: '#45484f', outlineThickness: 0.0024 });
    const rkMesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [
      rkSideMat,
      rkSideMat,
      rkRoofMat,
      rkRoofMat,
      rkSideMat,
      rkSideMat
    ]);
    rkMesh.position.set(x, h / 2, z);
    rkMesh.castShadow = true;
    rkMesh.receiveShadow = true;
    this.group.add(rkMesh);
    collision.addBox('akihabara', x, z, w, d);

    const rkSign = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 4.2),
      createSignMaterial('#0f3878', '#ffd24d', 'ラジオ会館', 'RADIO KAIKAN — AKIHABARA', 0.65)
    );
    rkSign.position.set(x - w / 2 - 0.1, 21, z);
    rkSign.rotation.y = -Math.PI / 2;
    this.group.add(rkSign);

    const rkBanner = new THREE.Mesh(
      new THREE.PlaneGeometry(11, 2.8),
      createSignMaterial('#202838', '#4ec6ff', '中山バチ博士 特別講演', 'DR. NAKABACHI LECTURE 8F', 0.5)
    );
    rkBanner.position.set(x - w / 2 - 0.1, 6.2, z);
    rkBanner.rotation.y = -Math.PI / 2;
    this.group.add(rkBanner);

    this.satelliteGroup.position.set(x - w / 2 + 1.5, 22, z - 2);
    const hullMat = createToonMaterial({ color: '#455163', outlineThickness: 0.003 });
    const glowMat = createToonMaterial({
      color: '#52e0ff',
      emissive: '#1db7ff',
      emissiveIntensity: 1.4,
      noOutline: true
    });
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.4, 11, 8), hullMat);
    hull.rotation.z = 0.72;
    hull.rotation.y = 0.25;
    hull.castShadow = true;
    this.satelliteGroup.add(hull);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.35, 8, 20), glowMat);
    ring.rotation.z = 0.72;
    ring.position.set(-1.8, 1.5, 0);
    this.satelliteGroup.add(ring);

    const debris = new THREE.Mesh(
      new THREE.BoxGeometry(4, 1.2, 8),
      createToonMaterial({ color: '#8a826c' })
    );
    debris.position.set(-3.2, -3.5, 0);
    debris.rotation.z = -0.3;
    this.satelliteGroup.add(debris);

    const beaconPt = new THREE.PointLight('#ff4b3a', 4, 24);
    beaconPt.position.set(-4, 2, 0);
    this.satelliteGroup.add(beaconPt);

    this.group.add(this.satelliteGroup);
    this.addDoorBeacon(24, 40, '#ffd24d', dayNight);
  }

  private buildJRAkihabaraViaduct(collision: CollisionSystem, dayNight: DayNightSystem): void {
    const steelMat = createToonMaterial({ color: '#485966', outlineThickness: 0.0022 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(9.5, 1.6, 250), steelMat);
    deck.position.set(84, 9.8, 10);
    deck.castShadow = true;
    this.group.add(deck);

    for (let pz = -90; pz <= 110; pz += 25) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 9.5, 2.2), steelMat);
      pillar.position.set(84, 4.75, pz);
      pillar.castShadow = true;
      this.group.add(pillar);
      collision.addBox('akihabara', 84, pz, 2.4, 2.4);
    }

    const stationHall = this.addBuildingBox(collision, 74, 32, 10, 7.5, 26, '#cfd6de', '#d8f0ff', 2, true);
    stationHall.name = 'jr_akihabara';

    const jrSign = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 2.8),
      createSignMaterial('#0f3822', '#64e37b', 'JR 秋葉原駅', 'ELECTRIC TOWN GATE', 0.6)
    );
    jrSign.position.set(68.8, 5.2, 32);
    jrSign.rotation.y = -Math.PI / 2;
    this.group.add(jrSign);

    const lamp = new THREE.PointLight('#9cf7b3', 0, 26);
    lamp.position.set(66, 5.5, 32);
    this.group.add(lamp);
    dayNight.registerStreetLight(lamp, undefined, 6.0);
  }

  private buildAkihabaraUPX(collision: CollisionSystem, dayNight: DayNightSystem): void {
    this.addBuildingBox(collision, 64, -6, 22, 36, 26, '#2a445e', '#99dcff', 10, true);

    const upxMoe = createSignMaterial('#11284a', '#4ec6ff', 'AKIHABARA UPX', 'ELECTRIC TOWN VISION // MOE', 0.75);
    const upxAustere = createSignMaterial('#1f262e', '#6f8596', 'AKIHABARA UPX', 'SEMICONDUCTOR TRADE CENTER', 0.35);
    this.addSwappableSign(52.8, 12, -6, 15, 7.5, -Math.PI / 2, upxMoe, upxAustere);

    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(8, 0.5, 22),
      createToonMaterial({ color: '#8596a8' })
    );
    canopy.position.set(49, 4.4, -6);
    this.group.add(canopy);

    const upxLight = new THREE.PointLight('#64c8ff', 0, 30);
    upxLight.position.set(48, 8, -6);
    this.group.add(upxLight);
    dayNight.registerStreetLight(upxLight, undefined, 7.0);
  }

  private buildMayQueenBuilding(collision: CollisionSystem, dayNight: DayNightSystem): void {
    const x = 52;
    const z = -54;
    this.addBuildingBox(collision, x, z, 16, 14, 14, '#e6d0dc', '#ffd1eb', 4, true);

    this.mayqueenAwningMat = createToonMaterial({ color: '#e65da2' });
    const awning = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.55, 8.5), this.mayqueenAwningMat);
    awning.position.set(x - 8.8, 3.2, z);
    this.group.add(awning);

    const moeSign = createSignMaterial('#4d1638', '#ff85c8', 'メイクイーン＋ニャン²', 'MAYQUEEN+NYAN2 MAID CAFE', 0.78);
    const austereSign = createSignMaterial('#222830', '#708294', '秋葉原パーツ商会', 'AKIBA PC & RESISTOR PARTS', 0.35);
    this.mayqueenSignMesh = this.addSwappableSign(x - 8.1, 6.0, z, 9.5, 2.8, -Math.PI / 2, moeSign, austereSign);

    this.addDoorBeacon(41.5, -54, '#ff85c8', dayNight);
  }

  private buildChuoDoriAndJunkBlocks(collision: CollisionSystem, dayNight: DayNightSystem): void {
    const eastBlocks: Array<{
      z: number;
      h: number;
      c: string;
      g: string;
      moe: [string, string, string, string];
      austere: [string, string];
    }> = [
      {
        z: -86,
        h: 22,
        c: '#2d3b54',
        g: '#ffe18c',
        moe: ['#24113d', '#ff61b6', 'G@MERS 本店', 'ANIME & MANGA GOODS'],
        austere: ['秋葉原電子部品', 'ELECTRONIC COMPONENTS']
      },
      {
        z: -54,
        h: 24,
        c: '#353e52',
        g: '#8ce6ff',
        moe: ['#11254d', '#47b8ff', 'SOFUMAP', 'PC / GAMES / FIGURES'],
        austere: ['東京計測器販売', 'OSCILLOSCOPES & TESTERS']
      },
      {
        z: -24,
        h: 19,
        c: '#4d2b3a',
        g: '#ffb3d6',
        moe: ['#421327', '#ff7096', 'とらのあな', 'DOUJIN & CHARACTER SHOP'],
        austere: ['神田半導体ビル', 'INDUSTRIAL SILICON CORP']
      }
    ];

    const moeFacadeMat = createToonMaterial({
      map: loadWorldTexture('tex_akiba_moe.jpg'),
      normalMap: createDetailNormalMap(2, 2),
      color: '#ffffff',
      outlineThickness: 0.0022
    });
    const austereFacadeMat = createToonMaterial({
      map: loadWorldTexture('tex_akiba_austere.jpg'),
      normalMap: createDetailNormalMap(2, 2),
      color: '#ffffff',
      outlineThickness: 0.0022
    });
    const roofCapMat = createToonMaterial({ color: '#333842', outlineThickness: 0.0022 });

    for (const b of eastBlocks) {
      const bMesh = this.addBuildingBox(collision, 16, b.z, 18, b.h, 22, b.c, b.g, 6, true);
      bMesh.material = [moeFacadeMat, moeFacadeMat, roofCapMat, roofCapMat, moeFacadeMat, moeFacadeMat];
      this.facadeSwaps.push({ mesh: bMesh, moeMat: moeFacadeMat, austereMat: austereFacadeMat, roofMat: roofCapMat });

      const moeMat = createSignMaterial(b.moe[0], b.moe[1], b.moe[2], b.moe[3], 0.68);
      const austMat = createSignMaterial('#232830', '#788694', b.austere[0], b.austere[1], 0.32);
      this.addSwappableSign(6.8, 9.5, b.z, 12, 4.2, -Math.PI / 2, moeMat, austMat);

      // Projecting 3D Akihabara vertical neon blade sign
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 9.5, 0.55),
        createToonMaterial({ color: b.moe[1], emissive: b.moe[1], emissiveIntensity: 0.38 })
      );
      blade.position.set(5.9, 11.5, b.z + 6.5);
      this.group.add(blade);
    }

    const westBlocks = [
      { x: -24, z: -84, h: 20, c: '#363b47', g: '#ffd38c', title: 'TUKUMO 99', sub: 'CUSTOM PC & PARTS' },
      { x: -24, z: -52, h: 18, c: '#293d47', g: '#94f2ff', title: 'LAOX ELECTRIC', sub: 'DUTY FREE ELECTRONICS' },
      { x: -24, z: -16, h: 22, c: '#473038', g: '#ffba94', title: '@channel CAFE', sub: 'INTERNET & COMICS' },
      { x: -24, z: 46, h: 21, c: '#2b3d35', g: '#b8ffbd', title: 'AKIBA MART', sub: '24H CONVENIENCE' }
    ];

    for (const wb of westBlocks) {
      const wMesh = this.addBuildingBox(collision, wb.x, wb.z, 14, wb.h, 22, wb.c, wb.g, 6, true);
      wMesh.material = [moeFacadeMat, moeFacadeMat, roofCapMat, roofCapMat, moeFacadeMat, moeFacadeMat];
      this.facadeSwaps.push({ mesh: wMesh, moeMat: moeFacadeMat, austereMat: austereFacadeMat, roofMat: roofCapMat });

      const moeMat = createSignMaterial('#1a2234', '#ff7a1a', wb.title, wb.sub, 0.58);
      const austMat = createSignMaterial('#25282e', '#6f7c8a', 'WHOLESALE PARTS', 'DIODES & TRANSISTORS', 0.3);
      this.addSwappableSign(wb.x + 7.15, 7.5, wb.z, 11, 3.6, Math.PI / 2, moeMat, austMat);
    }

    this.addBuildingBox(collision, -66, -22, 16, 13, 24, '#5a534a', '#ffe3b3', 4, true);
    const lockerBank = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 2.4, 6.2),
      createToonMaterial({ color: '#4c759e' })
    );
    lockerBank.position.set(-57.2, 1.2, -22);
    this.group.add(lockerBank);
    collision.addBox('akihabara', -57.2, -22, 1.8, 6.4);

    const poleMat = createToonMaterial({ color: '#2b303a' });
    const bulbMat = createToonMaterial({ color: '#fff3d1', emissive: '#ffbb66', emissiveIntensity: 0.4, noOutline: true });
    for (let lz = -90; lz <= 65; lz += 30) {
      for (const lx of [-15.5, 5.5]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 6.2, 8), poleMat);
        pole.position.set(lx, 3.1, lz);
        this.group.add(pole);
        const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.25, 0.45), bulbMat.clone());
        bulb.position.set(lx + (lx < 0 ? 0.5 : -0.5), 6.2, lz);
        this.group.add(bulb);
        const pt = new THREE.PointLight('#ffcf96', 0, 26);
        pt.position.set(lx, 5.8, lz);
        this.group.add(pt);
        dayNight.registerStreetLight(pt, bulb, 5.5);
      }
    }
  }

  private buildUtilityPolesAndLines(): void {
    // Classic Japanese concrete utility poles with transformers & sagging power wires along Junk Street
    const poleMat = createToonMaterial({ color: '#7a7d80', outlineThickness: 0.0022 });
    const darkMat = createToonMaterial({ color: '#2a2d33', outlineThickness: 0.002 });
    const wireMat = disableOutline(new THREE.LineBasicMaterial({ color: '#1b1d22' }));

    const poleCoords: [number, number][] = [
      [-51, -80],
      [-51, -55],
      [-51, -30],
      [-51, -5],
      [-51, 20]
    ];

    for (const [px, pz] of poleCoords) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 8.6, 8), poleMat);
      pole.position.set(px, 4.3, pz);
      pole.castShadow = true;
      const crossarm = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 0.12), darkMat);
      crossarm.position.set(px, 7.9, pz);
      const transformer = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.72, 10), darkMat);
      transformer.position.set(px + 0.36, 6.6, pz);
      this.group.add(pole, crossarm, transformer);
    }

    for (let i = 0; i < poleCoords.length - 1; i++) {
      const [x1, z1] = poleCoords[i];
      const [x2, z2] = poleCoords[i + 1];
      for (const offsetX of [-0.7, 0.7]) {
        const curve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(x1 + offsetX, 7.9, z1),
          new THREE.Vector3((x1 + x2) / 2 + offsetX, 7.15, (z1 + z2) / 2),
          new THREE.Vector3(x2 + offsetX, 7.9, z2)
        );
        const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(12)), wireMat);
        this.group.add(line);
      }
    }
  }

  private buildKitsuneStatue(x: number, z: number, facing: number): void {
    // Reference Image 2: Stone Kitsune Fox guardian statue on stepped pedestal
    const stoneMat = createToonMaterial({ color: '#8f8980', outlineThickness: 0.0028 });
    const g = new THREE.Group();
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.05, 1.1), stoneMat);
    plinth.position.y = 0.525;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.25, 0.72, 8), stoneMat);
    body.position.y = 1.4;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), stoneMat);
    head.position.set(0, 1.85, 0.05);
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 6), stoneMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 1.82, 0.22);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.55, 6), stoneMat);
    tail.position.set(0, 1.5, -0.25);
    tail.rotation.x = -0.35;
    for (const ex of [-0.09, 0.09]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 4), stoneMat);
      ear.position.set(ex, 2.04, 0.02);
      g.add(ear);
    }
    g.add(plinth, body, head, snout, tail);
    g.position.set(x, 0, z);
    g.rotation.y = facing;
    this.group.add(g);
  }

  private buildYanabayashiShrine(collision: CollisionSystem, dayNight: DayNightSystem): void {
    const sx = 10;
    const sz = 128;

    const gravel = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 34),
      createToonMaterial({ color: '#a89f8d', noOutline: true })
    );
    gravel.rotation.x = -Math.PI / 2;
    gravel.position.set(sx, 0.035, sz);
    gravel.receiveShadow = true;
    this.group.add(gravel);

    const toriiMat = createToonMaterial({ color: '#cf2d24', outlineThickness: 0.0026 });
    const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 5.8, 10), toriiMat);
    p1.position.set(sx - 2.6, 2.9, sz - 15);
    const p2 = p1.clone();
    p2.position.set(sx + 2.6, 2.9, sz - 15);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.55, 0.7), toriiMat);
    topBar.position.set(sx, 5.7, sz - 15);
    const subBar = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.35, 0.45), toriiMat);
    subBar.position.set(sx, 4.7, sz - 15);
    this.group.add(p1, p2, topBar, subBar);
    collision.addBox('akihabara', sx - 2.6, sz - 15, 0.9, 0.9);
    collision.addBox('akihabara', sx + 2.6, sz - 15, 0.9, 0.9);

    // Main Shrine Hall with layered temple eaves (Image 2)
    const woodMat = createToonMaterial({ color: '#6b4732', outlineThickness: 0.0025 });
    const roofMat = createToonMaterial({ color: '#333b42', outlineThickness: 0.0028 });
    const hall = new THREE.Mesh(new THREE.BoxGeometry(10, 4.5, 7), woodMat);
    hall.position.set(sx, 2.25, sz + 6);
    hall.castShadow = true;
    this.group.add(hall);
    collision.addBox('akihabara', sx, sz + 6, 10, 7);

    const eaveLower = new THREE.Mesh(new THREE.ConeGeometry(8.5, 1.8, 4), roofMat);
    eaveLower.position.set(sx, 5.1, sz + 6);
    eaveLower.rotation.y = Math.PI / 4;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(7.6, 2.9, 4), roofMat);
    roof.position.set(sx, 6.2, sz + 6);
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    this.group.add(eaveLower, roof);

    const shrineSign = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 1.1),
      createSignMaterial('#2b1710', '#e3553b', '柳林神社', 'YANABAYASHI SHRINE', 0.4)
    );
    shrineSign.position.set(sx, 3.7, sz + 2.4);
    shrineSign.rotation.y = Math.PI;
    this.group.add(shrineSign);

    // Twin Stone Kitsune Fox Statues flanking the shrine steps (Image 2)
    this.buildKitsuneStatue(sx - 2.9, sz - 0.5, Math.PI);
    this.buildKitsuneStatue(sx + 2.9, sz - 0.5, Math.PI);

    // Wooden shrine lanterns (Image 2)
    const lanternWoodMat = createToonMaterial({ color: '#69402e', outlineThickness: 0.0024 });
    for (const lx of [sx - 5.0, sx + 5.0]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.1, 0.45), lanternWoodMat);
      post.position.set(lx, 1.05, sz - 5.2);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.7, 0.55, 4), roofMat);
      cap.rotation.y = Math.PI / 4;
      cap.position.set(lx, 2.65, sz - 5.2);
      const glow = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.5, 0.5),
        createToonMaterial({ color: '#ffd994', emissive: '#ff8e30', emissiveIntensity: 0.85, noOutline: true })
      );
      glow.position.set(lx, 2.2, sz - 5.2);
      this.group.add(post, cap, glow);
      const pt = new THREE.PointLight('#ff9b45', 0, 18);
      pt.position.set(lx, 2.2, sz - 5.2);
      this.group.add(pt);
      dayNight.registerStreetLight(pt, glow, 5.0);
    }

    // Lush cel-shaded shrine cedar trees flanking Yanabayashi Shrine (Image 2)
    const cedarMat = createToonMaterial({ color: '#395e3a', outlineThickness: 0.0028 });
    const trunkMat = createToonMaterial({ color: '#4f3626', outlineThickness: 0.0024 });
    for (const [tx, tz] of [
      [sx - 11, sz + 2],
      [sx + 11, sz + 2],
      [sx - 12, sz - 9],
      [sx + 12, sz - 9]
    ]) {
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 4.2, 8), trunkMat);
      tr.position.set(tx, 2.1, tz);
      const can = new THREE.Mesh(new THREE.DodecahedronGeometry(2.8, 1), cedarMat);
      can.position.set(tx, 5.2, tz);
      this.group.add(tr, can);
      collision.addBox('akihabara', tx, tz, 1.1, 1.1);
    }

    // IBN 5100 Retro Computer Crate inside Shrine Porch (sx, sz + 1.2)
    this.shrineIbnMesh = new THREE.Group();
    const crate = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.75, 0.85),
      createToonMaterial({ color: '#d4ccb8' })
    );
    crate.position.set(0, 0.38, 0);
    const crtTop = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.45, 0.55),
      createToonMaterial({ color: '#e6dfd0', emissive: '#ff8a24', emissiveIntensity: 0.35 })
    );
    crtTop.position.set(0, 0.95, 0);
    this.shrineIbnMesh.add(crate, crtTop);
    this.shrineIbnMesh.position.set(sx, 0, sz + 1.2);
    this.group.add(this.shrineIbnMesh);
  }

  private buildStreetProps(collision: CollisionSystem, dayNight: DayNightSystem): void {
    for (const m of STREET_MACHINES) {
      const meshGroup = new THREE.Group();
      if (m.kind === 'dk_pepper') {
        const body = new THREE.Mesh(
          new THREE.BoxGeometry(1.3, 2.2, 0.95),
          createToonMaterial({ color: '#8f1d2c' })
        );
        body.position.y = 1.1;
        body.castShadow = true;
        const front = new THREE.Mesh(
          new THREE.PlaneGeometry(1.05, 1.5),
          createSignMaterial('#520d18', '#ffd9e0', 'Dk Pepper', 'INTELLECTUAL DRINK ¥120', 0.8)
        );
        front.position.set(0, 1.25, 0.49);
        meshGroup.add(body, front);
      } else {
        const body = new THREE.Mesh(
          new THREE.BoxGeometry(1.2, 1.75, 0.85),
          createToonMaterial({ color: '#f2f4f8' })
        );
        body.position.y = 0.88;
        body.castShadow = true;
        const globe = new THREE.Mesh(
          new THREE.BoxGeometry(1.05, 0.75, 0.75),
          createToonMaterial({
            color: '#a8e6ff',
            emissive: '#38b6ff',
            emissiveIntensity: 0.45,
            transparent: true,
            opacity: 0.88,
            noOutline: true
          })
        );
        globe.position.set(0, 1.32, 0.06);
        meshGroup.add(body, globe);
      }
      meshGroup.position.set(m.x, 0, m.z);
      meshGroup.rotation.y = m.rotY;
      this.group.add(meshGroup);
      collision.addBox('akihabara', m.x, m.z, 1.4, 1.2);
    }

    const archMat = createToonMaterial({ color: '#242b38' });
    const archL = new THREE.Mesh(new THREE.BoxGeometry(0.6, 8.2, 0.6), archMat);
    archL.position.set(-15.5, 4.1, -35);
    const archR = archL.clone();
    archR.position.set(5.5, 4.1, -35);
    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(21.5, 2.2, 0.6),
      createSignMaterial('#141a29', '#ff7a1a', 'ようこそ秋葉原電気街へ', 'WELCOME TO AKIHABARA — JULY 2010', 0.7)
    );
    banner.position.set(-5, 7.6, -35);
    this.group.add(archL, archR, banner);

    const archPt = new THREE.PointLight('#ff9a42', 0, 28);
    archPt.position.set(-5, 6.2, -35);
    this.group.add(archPt);
    dayNight.registerStreetLight(archPt, undefined, 6.0);
  }

  private buildScrapPickups(): void {
    const mat = createToonMaterial({
      color: '#3de0c8',
      emissive: '#22c7af',
      emissiveIntensity: 1.0
    });
    const ringMat = disableOutline(new THREE.MeshBasicMaterial({ color: '#3de0c8', transparent: true, opacity: 0.55 }));

    for (const s of SCRAP_SPAWNS) {
      const g = new THREE.Group();
      const box = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), mat);
      box.position.y = 0.55;
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.58, 16), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.06;
      g.add(box, ring);
      g.position.set(s.x, 0, s.z);
      this.group.add(g);
      this.scrapNodes.push({ id: s.id, mesh: g, x: s.x, z: s.z, parts: s.parts, name: s.name });
    }
  }

  private addDoorBeacon(x: number, z: number, color: string, dayNight: DayNightSystem): void {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 0.9, 24),
      disableOutline(new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.8 }))
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.06, z);
    this.group.add(ring);
    this.doorBeacons.push(ring);

    const pt = new THREE.PointLight(color, 0, 12);
    pt.position.set(x, 2.2, z);
    this.group.add(pt);
    dayNight.registerStreetLight(pt, undefined, 3.2);
  }

  public applyWorldline(wl: WorldlineConfig, shrineCollected: boolean): void {
    this.satelliteGroup.visible = wl.satelliteCrashed;
    this.shrineIbnMesh.visible = wl.ibnInShrine && !shrineCollected;

    for (const item of this.billboardSwaps) {
      item.mesh.material = wl.moeErased ? item.set.austere : item.set.moe;
    }
    for (const f of this.facadeSwaps) {
      const m = wl.moeErased ? f.austereMat : f.moeMat;
      f.mesh.material = [m, m, f.roofMat, f.roofMat, m, m];
    }
    this.mayqueenAwningMat.color.set(wl.moeErased ? '#46525e' : '#e65da2');
    this.mayqueenSignMesh.visible = true;
  }

  public update(elapsed: number, collectedScraps: string[]): void {
    for (const s of this.scrapNodes) {
      const taken = collectedScraps.includes(s.id);
      s.mesh.visible = !taken;
      if (!taken) {
        s.mesh.children[0].rotation.y = elapsed * 2.1;
        s.mesh.children[0].position.y = 0.55 + Math.sin(elapsed * 3.2 + s.x) * 0.12;
      }
    }
    for (const ring of this.doorBeacons) {
      const pulse = 1 + Math.sin(elapsed * 3) * 0.09;
      ring.scale.set(pulse, pulse, 1);
    }
    const rMat = this.riverMesh.material as THREE.MeshStandardMaterial;
    rMat.roughness = 0.16 + Math.sin(elapsed * 1.8) * 0.04;
  }

  public getActiveScrapNodes(collectedScraps: string[]): WorldScrapNode[] {
    return this.scrapNodes.filter((s) => !collectedScraps.includes(s.id));
  }
}
