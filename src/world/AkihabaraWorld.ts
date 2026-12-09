import * as THREE from 'three';
import { STREET_MACHINES } from '../data/akihabaraMap';
import { SCRAP_SPAWNS } from '../data/gadgets';
import { CollisionSystem } from '../engine/CollisionSystem';
import { DayNightSystem } from '../engine/DayNightSystem';
import { WorldlineConfig } from '../types/game';
import {
  BillboardSet,
  createAsphaltTexture,
  createBuildingFacadeTexture,
  createSidewalkTexture,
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
  private mayqueenAwningMat!: THREE.MeshStandardMaterial;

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
    const sideMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72 });
    const roofMat = new THREE.MeshStandardMaterial({ color: '#2b303a', roughness: 0.88 });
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
    moeMat: THREE.MeshStandardMaterial,
    austereMat: THREE.MeshStandardMaterial
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), moeMat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    this.group.add(mesh);
    this.billboardSwaps.push({ mesh, set: { moe: moeMat, austere: austereMat } });
    return mesh;
  }

  private buildTerrainAndRoads(collision: CollisionSystem): void {
    const sidewalkTex = createSidewalkTexture();
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(280, 320),
      new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.92 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, 12);
    ground.receiveShadow = true;
    this.group.add(ground);

    const asphaltTex = createAsphaltTexture();
    const roadMat = new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.85 });

    // Chuo-dori North-South 4-lane boulevard (X = -5)
    const chuoNorth = new THREE.Mesh(new THREE.PlaneGeometry(20, 198), roadMat);
    chuoNorth.rotation.x = -Math.PI / 2;
    chuoNorth.position.set(-5, 0.02, -16);
    chuoNorth.receiveShadow = true;
    this.group.add(chuoNorth);

    // Chuo-dori South of bridge (toward Yanabayashi Shrine)
    const chuoSouth = new THREE.Mesh(new THREE.PlaneGeometry(18, 60), roadMat);
    chuoSouth.rotation.x = -Math.PI / 2;
    chuoSouth.position.set(-5, 0.02, 128);
    chuoSouth.receiveShadow = true;
    this.group.add(chuoSouth);

    // East-West Kanda Myojin-dori / Station avenue (Z = 22)
    const crossRoadTex = createAsphaltTexture();
    crossRoadTex.repeat.set(1, 10);
    const crossRoad = new THREE.Mesh(
      new THREE.PlaneGeometry(15, 220),
      new THREE.MeshStandardMaterial({ map: crossRoadTex, roughness: 0.85 })
    );
    crossRoad.rotation.x = -Math.PI / 2;
    crossRoad.rotation.z = Math.PI / 2;
    crossRoad.position.set(0, 0.025, 22);
    crossRoad.receiveShadow = true;
    this.group.add(crossRoad);

    // West Junk Street alley (X = -46)
    const junkTex = createAsphaltTexture();
    junkTex.repeat.set(1, 8);
    const junkRoad = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 130),
      new THREE.MeshStandardMaterial({ map: junkTex, roughness: 0.88 })
    );
    junkRoad.rotation.x = -Math.PI / 2;
    junkRoad.position.set(-46, 0.02, -32);
    junkRoad.receiveShadow = true;
    this.group.add(junkRoad);

    // Zebra Crosswalks at main intersections
    const stripeMat = new THREE.MeshStandardMaterial({ color: '#eceff4', roughness: 0.8 });
    const crosswalkZs = [12, 32, -35];
    for (const cz of crosswalkZs) {
      for (let i = -3; i <= 3; i++) {
        const stripe = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 3.6), stripeMat);
        stripe.rotation.x = -Math.PI / 2;
        stripe.position.set(-5 + i * 2.3, 0.035, cz);
        this.group.add(stripe);
      }
    }

    // River Park green turf (West of Chuo-dori near river)
    const park = new THREE.Mesh(
      new THREE.PlaneGeometry(54, 42),
      new THREE.MeshStandardMaterial({ color: '#457548', roughness: 0.95 })
    );
    park.rotation.x = -Math.PI / 2;
    park.position.set(-64, 0.03, 55);
    park.receiveShadow = true;
    this.group.add(park);

    // Park trees
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#4f3828', roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: '#396b3d', roughness: 0.85 });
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
      const canopy = new THREE.Mesh(new THREE.SphereGeometry(2.3, 10, 8), leafMat);
      canopy.position.set(tx, 4.1, tz);
      canopy.castShadow = true;
      this.group.add(canopy);
      collision.addBox('akihabara', tx, tz, 1.1, 1.1);
    }
  }

  private buildManseibashiAndRiver(collision: CollisionSystem, dayNight: DayNightSystem): void {
    // Kanda River channel running East-West at Z = 90
    this.riverMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(280, 22),
      new THREE.MeshStandardMaterial({
        color: '#205570',
        roughness: 0.18,
        metalness: 0.45
      })
    );
    this.riverMesh.rotation.x = -Math.PI / 2;
    this.riverMesh.position.set(0, -0.35, 90);
    this.group.add(this.riverMesh);

    // River guardrails blocking walking straight into water (except across bridge X: -15..5)
    const wallMat = new THREE.MeshStandardMaterial({ color: '#6b3e33', roughness: 0.82 });
    for (const sideZ of [79, 101]) {
      // Left bank wall
      const wLeft = new THREE.Mesh(new THREE.BoxGeometry(97, 1.1, 0.8), wallMat);
      wLeft.position.set(-63.5, 0.55, sideZ);
      this.group.add(wLeft);
      collision.addBox('akihabara', -63.5, sideZ, 97, 1.2);

      // Right bank wall
      const wRight = new THREE.Mesh(new THREE.BoxGeometry(107, 1.1, 0.8), wallMat);
      wRight.position.set(58.5, 0.55, sideZ);
      this.group.add(wRight);
      collision.addBox('akihabara', 58.5, sideZ, 107, 1.2);
    }

    // Manseibashi Bridge deck spanning X = -15..5 across Z = 79..101
    const bridgeDeck = new THREE.Mesh(
      new THREE.BoxGeometry(20, 0.7, 24),
      new THREE.MeshStandardMaterial({ color: '#454952', roughness: 0.85 })
    );
    bridgeDeck.position.set(-5, -0.25, 90);
    bridgeDeck.receiveShadow = true;
    this.group.add(bridgeDeck);

    const railMat = new THREE.MeshStandardMaterial({ color: '#783c32', roughness: 0.75 });
    for (const rx of [-14.8, 4.8]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.2, 24), railMat);
      rail.position.set(rx, 0.6, 90);
      rail.castShadow = true;
      this.group.add(rail);
      collision.addBox('akihabara', rx, 90, 0.8, 24);
    }

    // Bridge lantern posts
    const bulbMat = new THREE.MeshStandardMaterial({
      color: '#ffdd99',
      emissive: '#ffaa44',
      emissiveIntensity: 0.4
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
    // Future Gadget Lab (2F) + Braun Tube Workshop (1F) at X = -72, Z = -60
    const x = -72;
    const z = -60;
    const w = 13;
    const h = 11.5;
    const d = 14;

    const body = this.addBuildingBox(collision, x, z, w, h, d, '#c7b89f', '#ffdba8', 3, true);
    body.name = 'ohiyama_building';

    // Braun Tube Workshop orange awning (1F)
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.5, 6.4),
      new THREE.MeshStandardMaterial({ color: '#d96f21', roughness: 0.7 })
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

    // Exterior stairs on North-East side leading to Lab 2F door
    const stairMat = new THREE.MeshStandardMaterial({ color: '#616873', roughness: 0.8 });
    for (let i = 0; i < 6; i++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.35, 1.0), stairMat);
      step.position.set(x + w / 2 + 0.85, 0.25 + i * 0.45, z - 4.5 + i * 0.5);
      this.group.add(step);
    }

    // Suzuha's parked MTB bike outside Ohiyama Bldg
    const frameMat = new THREE.MeshStandardMaterial({ color: '#2ea86f', roughness: 0.4 });
    const tireMat = new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.85 });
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

    // Warm door lights
    this.addDoorBeacon(-63.5, -64, '#ff7a1a', dayNight);
    this.addDoorBeacon(-63.5, -56, '#f2a65a', dayNight);
  }

  private buildRadioKaikan(collision: CollisionSystem, dayNight: DayNightSystem): void {
    // Old Radio Kaikan at X = 36, Z = 40
    const x = 36;
    const z = 40;
    const w = 22;
    const h = 30;
    const d = 22;
    this.addBuildingBox(collision, x, z, w, h, d, '#d1c89d', '#ffeaa7', 8, true);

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

    // FG204 Time Machine Satellite embedded in Radio Kaikan 8F (toggled per worldline!)
    this.satelliteGroup.position.set(x - w / 2 + 1.5, 22, z - 2);
    const hullMat = new THREE.MeshStandardMaterial({ color: '#455163', metalness: 0.65, roughness: 0.38 });
    const glowMat = new THREE.MeshStandardMaterial({
      color: '#52e0ff',
      emissive: '#1db7ff',
      emissiveIntensity: 1.5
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
      new THREE.MeshStandardMaterial({ color: '#8a826c', roughness: 0.9 })
    );
    debris.position.set(-3.2, -3.5, 0);
    debris.rotation.z = -0.3;
    this.satelliteGroup.add(debris);

    // Caution beacon light on crashed satellite
    const beaconPt = new THREE.PointLight('#ff4b3a', 4, 24);
    beaconPt.position.set(-4, 2, 0);
    this.satelliteGroup.add(beaconPt);

    this.group.add(this.satelliteGroup);
    this.addDoorBeacon(24, 40, '#ffd24d', dayNight);
  }

  private buildJRAkihabaraViaduct(collision: CollisionSystem, dayNight: DayNightSystem): void {
    // Elevated JR Yamanote steel viaduct along X = 82 (spanning Z = -110..130 at Y = 9.5)
    const steelMat = new THREE.MeshStandardMaterial({ color: '#42525e', metalness: 0.45, roughness: 0.6 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(9.5, 1.6, 250), steelMat);
    deck.position.set(84, 9.8, 10);
    deck.castShadow = true;
    this.group.add(deck);

    // Support pillars
    for (let pz = -90; pz <= 110; pz += 25) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 9.5, 2.2), steelMat);
      pillar.position.set(84, 4.75, pz);
      pillar.castShadow = true;
      this.group.add(pillar);
      collision.addBox('akihabara', 84, pz, 2.4, 2.4);
    }

    // JR Akihabara Station Electric Town Entrance at X = 73, Z = 32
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
    // Akihabara UPX Glass Skyscraper at X = 64, Z = -6
    this.addBuildingBox(collision, 64, -6, 22, 36, 26, '#263f59', '#99dcff', 10, true);

    const upxMoe = createSignMaterial('#11284a', '#4ec6ff', 'AKIHABARA UPX', 'ELECTRIC TOWN VISION // MOE', 0.75);
    const upxAustere = createSignMaterial('#1f262e', '#6f8596', 'AKIHABARA UPX', 'SEMICONDUCTOR TRADE CENTER', 0.35);
    this.addSwappableSign(52.8, 12, -6, 15, 7.5, -Math.PI / 2, upxMoe, upxAustere);

    // Pedestrian plaza deck canopy in front of UPX
    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(8, 0.5, 22),
      new THREE.MeshStandardMaterial({ color: '#8596a8', metalness: 0.4, roughness: 0.4 })
    );
    canopy.position.set(49, 4.4, -6);
    this.group.add(canopy);

    const upxLight = new THREE.PointLight('#64c8ff', 0, 30);
    upxLight.position.set(48, 8, -6);
    this.group.add(upxLight);
    dayNight.registerStreetLight(upxLight, undefined, 7.0);
  }

  private buildMayQueenBuilding(collision: CollisionSystem, dayNight: DayNightSystem): void {
    // MayQueen+Nyan² at X = 52, Z = -54
    const x = 52;
    const z = -54;
    this.addBuildingBox(collision, x, z, 16, 14, 14, '#e6d0dc', '#ffd1eb', 4, true);

    this.mayqueenAwningMat = new THREE.MeshStandardMaterial({ color: '#e65da2', roughness: 0.6 });
    const awning = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.55, 8.5), this.mayqueenAwningMat);
    awning.position.set(x - 8.8, 3.2, z);
    this.group.add(awning);

    const moeSign = createSignMaterial('#4d1638', '#ff85c8', 'メイクイーン＋ニャン²', 'MAYQUEEN+NYAN2 MAID CAFE', 0.78);
    const austereSign = createSignMaterial('#222830', '#708294', '秋葉原パーツ商会', 'AKIBA PC & RESISTOR PARTS', 0.35);
    this.mayqueenSignMesh = this.addSwappableSign(x - 8.1, 6.0, z, 9.5, 2.8, -Math.PI / 2, moeSign, austereSign);

    this.addDoorBeacon(41.5, -54, '#ff85c8', dayNight);
  }

  private buildChuoDoriAndJunkBlocks(collision: CollisionSystem, dayNight: DayNightSystem): void {
    // East Chuo-dori colorful electronics & anime storefronts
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

    for (const b of eastBlocks) {
      this.addBuildingBox(collision, 16, b.z, 18, b.h, 22, b.c, b.g, 6, true);
      const moeMat = createSignMaterial(b.moe[0], b.moe[1], b.moe[2], b.moe[3], 0.68);
      const austMat = createSignMaterial('#232830', '#788694', b.austere[0], b.austere[1], 0.32);
      this.addSwappableSign(6.8, 9.5, b.z, 12, 4.2, -Math.PI / 2, moeMat, austMat);
    }

    // West Chuo-dori storefronts (between Chuo-dori and Junk Street)
    const westBlocks = [
      { x: -24, z: -84, h: 20, c: '#363b47', g: '#ffd38c', title: 'TUKUMO 99', sub: 'CUSTOM PC & PARTS' },
      { x: -24, z: -52, h: 18, c: '#293d47', g: '#94f2ff', title: 'LAOX ELECTRIC', sub: 'DUTY FREE ELECTRONICS' },
      { x: -24, z: -16, h: 22, c: '#473038', g: '#ffba94', title: '@channel CAFE', sub: 'INTERNET & COMICS' },
      { x: -24, z: 46, h: 21, c: '#2b3d35', g: '#b8ffbd', title: 'AKIBA MART', sub: '24H CONVENIENCE' }
    ];

    for (const wb of westBlocks) {
      this.addBuildingBox(collision, wb.x, wb.z, 14, wb.h, 22, wb.c, wb.g, 6, true);
      const moeMat = createSignMaterial('#1a2234', '#ff7a1a', wb.title, wb.sub, 0.58);
      const austMat = createSignMaterial('#25282e', '#6f7c8a', 'WHOLESALE PARTS', 'DIODES & TRANSISTORS', 0.3);
      this.addSwappableSign(wb.x + 7.15, 7.5, wb.z, 11, 3.6, Math.PI / 2, moeMat, austMat);
    }

    // Junk Street west block + Coin Lockers at (-46, -24)
    this.addBuildingBox(collision, -66, -22, 16, 13, 24, '#5a534a', '#ffe3b3', 4, true);
    const lockerBank = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 2.4, 6.2),
      new THREE.MeshStandardMaterial({ color: '#4c759e', metalness: 0.35, roughness: 0.5 })
    );
    lockerBank.position.set(-57.2, 1.2, -22);
    this.group.add(lockerBank);
    collision.addBox('akihabara', -57.2, -22, 1.8, 6.4);

    // Chuo-dori streetlights
    const poleMat = new THREE.MeshStandardMaterial({ color: '#2b303a', metalness: 0.5, roughness: 0.5 });
    const bulbMat = new THREE.MeshStandardMaterial({ color: '#fff3d1', emissive: '#ffbb66', emissiveIntensity: 0.4 });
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

  private buildYanabayashiShrine(collision: CollisionSystem, dayNight: DayNightSystem): void {
    // Located south across Manseibashi Bridge around X = 10, Z = 128
    const sx = 10;
    const sz = 128;

    // Gravel sacred courtyard
    const gravel = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 34),
      new THREE.MeshStandardMaterial({ color: '#a89f8d', roughness: 0.96 })
    );
    gravel.rotation.x = -Math.PI / 2;
    gravel.position.set(sx, 0.035, sz);
    gravel.receiveShadow = true;
    this.group.add(gravel);

    // Vermilion Torii Gate at Z = 113
    const toriiMat = new THREE.MeshStandardMaterial({ color: '#cf2d24', roughness: 0.55 });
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

    // Main Shrine Hall
    const woodMat = new THREE.MeshStandardMaterial({ color: '#5c3b28', roughness: 0.85 });
    const roofMat = new THREE.MeshStandardMaterial({ color: '#273036', roughness: 0.7 });
    const hall = new THREE.Mesh(new THREE.BoxGeometry(10, 4.5, 7), woodMat);
    hall.position.set(sx, 2.25, sz + 6);
    hall.castShadow = true;
    this.group.add(hall);
    collision.addBox('akihabara', sx, sz + 6, 10, 7);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(8.2, 3.2, 4), roofMat);
    roof.position.set(sx, 5.9, sz + 6);
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    this.group.add(roof);

    const shrineSign = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 1.1),
      createSignMaterial('#2b1710', '#e3553b', '柳林神社', 'YANABAYASHI SHRINE', 0.4)
    );
    shrineSign.position.set(sx, 3.7, sz + 2.4);
    shrineSign.rotation.y = Math.PI;
    this.group.add(shrineSign);

    // Stone lanterns
    const stoneMat = new THREE.MeshStandardMaterial({ color: '#8a8d8e', roughness: 0.9 });
    for (const lx of [sx - 4.2, sx + 4.2]) {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.8, 0.7), stoneMat);
      base.position.set(lx, 0.9, sz - 4);
      this.group.add(base);
      const glow = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.45, 0.45),
        new THREE.MeshStandardMaterial({ color: '#ffd994', emissive: '#ff8e30', emissiveIntensity: 0.8 })
      );
      glow.position.set(lx, 2.0, sz - 4);
      this.group.add(glow);
      const pt = new THREE.PointLight('#ff9b45', 0, 18);
      pt.position.set(lx, 2.1, sz - 4);
      this.group.add(pt);
      dayNight.registerStreetLight(pt, glow, 5.0);
    }

    // IBN 5100 Retro Computer Crate inside Shrine Porch (sx, sz + 1.2)
    this.shrineIbnMesh = new THREE.Group();
    const crate = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.75, 0.85),
      new THREE.MeshStandardMaterial({ color: '#d4ccb8', roughness: 0.65 })
    );
    crate.position.set(0, 0.38, 0);
    const crtTop = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.45, 0.55),
      new THREE.MeshStandardMaterial({ color: '#e6dfd0', emissive: '#ff8a24', emissiveIntensity: 0.35 })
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
          new THREE.MeshStandardMaterial({ color: '#8f1d2c', roughness: 0.4 })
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
          new THREE.MeshStandardMaterial({ color: '#f2f4f8', roughness: 0.45 })
        );
        body.position.y = 0.88;
        body.castShadow = true;
        const globe = new THREE.Mesh(
          new THREE.BoxGeometry(1.05, 0.75, 0.75),
          new THREE.MeshStandardMaterial({
            color: '#a8e6ff',
            emissive: '#38b6ff',
            emissiveIntensity: 0.45,
            transparent: true,
            opacity: 0.88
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

    // Overhead Akihabara Chuo-dori sign arch
    const archMat = new THREE.MeshStandardMaterial({ color: '#242b38', metalness: 0.5, roughness: 0.5 });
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
    const mat = new THREE.MeshStandardMaterial({
      color: '#3de0c8',
      emissive: '#22c7af',
      emissiveIntensity: 1.1,
      roughness: 0.3
    });
    const ringMat = new THREE.MeshBasicMaterial({ color: '#3de0c8', transparent: true, opacity: 0.55 });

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
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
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
    this.mayqueenAwningMat.color.set(wl.moeErased ? '#46525e' : '#e65da2');
    this.mayqueenSignMesh.visible = true;
  }

  public update(elapsed: number, collectedScraps: string[]): void {
    // Animate scrap pickups & door rings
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
    // Gentle Kanda River shimmer
    const rMat = this.riverMesh.material as THREE.MeshStandardMaterial;
    rMat.roughness = 0.16 + Math.sin(elapsed * 1.8) * 0.04;
  }

  public getActiveScrapNodes(collectedScraps: string[]): WorldScrapNode[] {
    return this.scrapNodes.filter((s) => !collectedScraps.includes(s.id));
  }
}

