import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { STREET_MACHINES } from '../data/akihabaraMap';
import { SCRAP_SPAWNS } from '../data/gadgets';
import realGeo from '../data/realAkihabaraGeo.json';
import { createToonMaterial, disableOutline } from '../engine/AnimeMaterials';
import { createDetailNormalMap, loadWorldTexture } from '../engine/AssetTextures';
import { CollisionSystem } from '../engine/CollisionSystem';
import { DayNightSystem } from '../engine/DayNightSystem';
import { WorldlineConfig } from '../types/game';
import { createBuildingFacadeTexture, createSignMaterial, BillboardSet } from './ProceduralTextures';
import {
  createBench,
  createDetailedTree,
  createDkPepperVendingMachine,
  createFG204Satellite,
  createGachaponBank,
  createPedestrianGuardrail,
  createTrafficSignal
} from './PropModels';
import { createMountainBike } from './VehicleModels';

export interface WorldScrapNode {
  id: string;
  mesh: THREE.Group;
  x: number;
  z: number;
  parts: number;
  name: string;
}

interface OsmBuilding {
  id: number;
  name: string;
  kind: string;
  height: number;
  levels: number;
  center: [number, number];
  polygon: [number, number][];
}

interface OsmRoad {
  name: string;
  kind: string;
  width: number;
  points: [number, number][];
}

interface OsmPolyline {
  name: string;
  points: [number, number][];
}

export class AkihabaraWorld {
  public readonly group = new THREE.Group();
  private satelliteGroup!: THREE.Group;
  private shrineIbnMesh!: THREE.Group;
  private riverMesh!: THREE.Mesh;
  private doorBeacons: THREE.Mesh[] = [];
  private billboardSwaps: { mesh: THREE.Mesh; set: BillboardSet }[] = [];
  private scrapNodes: WorldScrapNode[] = [];
  private mayqueenSignMesh!: THREE.Mesh;
  private mayqueenAwningMat!: THREE.MeshStandardMaterial;

  private electricBuildingsMesh!: THREE.Mesh;
  private moeBuildingMat!: THREE.MeshStandardMaterial;
  private austereBuildingMat!: THREE.MeshStandardMaterial;
  private blueprintGroup = new THREE.Group();
  public blueprintEnabled = false;

  constructor(collision: CollisionSystem, dayNight: DayNightSystem) {
    collision.clearZone('akihabara');
    this.buildTerrainAndRealRoads();
    this.buildRealKandaRiverAndManseibashi(collision, dayNight);
    this.buildRealOsmBuildings(collision);
    this.buildRealOsmRailViaducts();
    this.buildOhiyamaBuilding(collision, dayNight);
    this.buildRadioKaikan(collision, dayNight);
    this.buildJRAkihabaraStation(collision, dayNight);
    this.buildAkihabaraUPX(collision, dayNight);
    this.buildMayQueenBuilding(collision, dayNight);
    this.buildYanabayashiShrine(collision, dayNight);
    this.buildUtilityPolesAndSignals(dayNight);
    this.buildStreetProps(collision);
    this.buildScrapPickups();

    this.blueprintGroup.visible = false;
    this.group.add(this.blueprintGroup);
  }

  private createRoadStrip(points: [number, number][], width: number, y: number, mat: THREE.Material): void {
    for (let i = 0; i < points.length - 1; i++) {
      const [x1, z1] = points[i];
      const [x2, z2] = points[i + 1];
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      if (len < 0.3) continue;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, len + width * 0.35), mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.rotation.z = -Math.atan2(dx, dz);
      mesh.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
      mesh.receiveShadow = true;
      this.group.add(mesh);
    }
  }

  private buildTerrainAndRealRoads(): void {
    const sidewalkTex = loadWorldTexture('tex_sidewalk.jpg', { repeatX: 46, repeatY: 56 });
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(380, 480),
      disableOutline(
        new THREE.MeshStandardMaterial({
          map: sidewalkTex,
          normalMap: createDetailNormalMap(46, 56),
          normalScale: new THREE.Vector2(0.35, 0.35),
          roughness: 0.88,
          metalness: 0.05
        })
      )
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(5, 0, 10);
    ground.receiveShadow = true;
    this.group.add(ground);

    const asphaltTex = loadWorldTexture('tex_asphalt.jpg', { repeatX: 2, repeatY: 6 });
    const majorRoadMat = disableOutline(
      new THREE.MeshStandardMaterial({
        map: asphaltTex,
        normalMap: createDetailNormalMap(3, 8),
        normalScale: new THREE.Vector2(0.45, 0.45),
        roughness: 0.65,
        metalness: 0.12
      })
    );
    const alleyMat = disableOutline(
      new THREE.MeshStandardMaterial({
        color: '#343840',
        normalMap: createDetailNormalMap(2, 4),
        roughness: 0.8,
        metalness: 0.08
      })
    );

    const roads = realGeo.roads as OsmRoad[];
    for (const r of roads) {
      if (r.kind === 'footway') continue;
      const isMajor = r.kind === 'primary' || r.kind === 'secondary' || r.kind === 'tertiary';
      const y = isMajor ? 0.028 : 0.02;
      this.createRoadStrip(r.points, r.width, y, isMajor ? majorRoadMat : alleyMat);
    }

    // Hero Chuo-dori crosswalk markings near Radio Kaikan & Kanda Myojin-dori
    const stripeMat = disableOutline(new THREE.MeshStandardMaterial({ color: '#eef0f4', roughness: 0.8 }));
    for (const [cx, cz] of [
      [-11, -36],
      [-7, 40],
      [-10, 92]
    ]) {
      for (let i = -3; i <= 3; i++) {
        const stripe = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 3.4), stripeMat);
        stripe.rotation.x = -Math.PI / 2;
        stripe.position.set(cx + i * 2.1, 0.036, cz);
        this.group.add(stripe);
      }
    }
  }

  private buildRealKandaRiverAndManseibashi(collision: CollisionSystem, dayNight: DayNightSystem): void {
    const waterWays = realGeo.water as OsmPolyline[];
    const pts: [number, number][] =
      waterWays.length > 0
        ? waterWays[0].points
        : [
            [-180, 130],
            [-14, 152],
            [180, 162]
          ];

    const waterMat = disableOutline(
      new THREE.MeshStandardMaterial({
        color: '#1f5a75',
        roughness: 0.14,
        metalness: 0.72,
        normalMap: createDetailNormalMap(16, 4)
      })
    );
    const bankMat = disableOutline(new THREE.MeshStandardMaterial({ color: '#5c544b', roughness: 0.9 }));

    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, z1] = pts[i];
      const [x2, z2] = pts[i + 1];
      if (Math.max(x1, x2) < -180 || Math.min(x1, x2) > 190) continue;
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      const ang = -Math.atan2(dx, dz);
      const midX = (x1 + x2) / 2;
      const midZ = (z1 + z2) / 2;

      const strip = new THREE.Mesh(new THREE.PlaneGeometry(20, len + 8), waterMat);
      strip.rotation.x = -Math.PI / 2;
      strip.rotation.z = ang;
      strip.position.set(midX, 0.05, midZ);
      this.group.add(strip);
      if (i === 0) this.riverMesh = strip;

      // Embankment curbs on river sides
      const curb = new THREE.Mesh(new THREE.BoxGeometry(21.6, 0.7, len + 6), bankMat);
      curb.rotation.y = ang;
      curb.position.set(midX, -0.28, midZ);
      this.group.add(curb);
    }

    // Manseibashi Bridge deck spanning across Kanda River at (-14, 150)
    const bridgeDeck = new THREE.Mesh(
      new THREE.BoxGeometry(18, 0.9, 28),
      disableOutline(new THREE.MeshStandardMaterial({ color: '#52565e', roughness: 0.78 }))
    );
    bridgeDeck.position.set(-14, 0.1, 150);
    bridgeDeck.receiveShadow = true;
    this.group.add(bridgeDeck);

    const railMat = createToonMaterial({ color: '#7a4438', outlineThickness: 0.0024 });
    for (const rx of [-22.6, -5.4]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.2, 28), railMat);
      rail.position.set(rx, 0.85, 150);
      this.group.add(rail);
      collision.addBox('akihabara', rx, 150, 0.8, 28);
    }

    const bulbMat = disableOutline(
      new THREE.MeshStandardMaterial({ color: '#ffdd99', emissive: '#ffaa44', emissiveIntensity: 0.5 })
    );
    for (const [lx, lz] of [
      [-22.2, 138],
      [-5.8, 138],
      [-22.2, 162],
      [-5.8, 162]
    ]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 3.6, 8), railMat);
      post.position.set(lx, 2.0, lz);
      this.group.add(post);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), bulbMat.clone());
      bulb.position.set(lx, 3.95, lz);
      this.group.add(bulb);
      const pt = new THREE.PointLight('#ffb76b', 0, 22);
      pt.position.set(lx, 4.0, lz);
      this.group.add(pt);
      dayNight.registerStreetLight(pt, bulb, 5.5);
    }
  }

  private buildRealOsmBuildings(collision: CollisionSystem): void {
    const buildings = realGeo.buildings as OsmBuilding[];
    const electricGeos: THREE.BufferGeometry[] = [];
    const commercialGeos: THREE.BufferGeometry[] = [];
    const midriseGeos: THREE.BufferGeometry[] = [];

    for (const b of buildings) {
      if (b.polygon.length < 3) continue;
      const shape = new THREE.Shape();
      // shape (x, -z) rotated -90° around X maps cleanly to world (x, 0..height, z)
      shape.moveTo(b.polygon[0][0], -b.polygon[0][1]);
      for (let i = 1; i < b.polygon.length; i++) {
        shape.lineTo(b.polygon[i][0], -b.polygon[i][1]);
      }
      shape.closePath();

      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: b.height,
        bevelEnabled: false,
        steps: 1
      });
      geo.rotateX(-Math.PI / 2);

      // Scale UVs cleanly to world meters so building windows repeat proportionally
      const uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, uv.getX(i) * 0.045, uv.getY(i) * 0.045);
      }

      const [cx, cz] = b.center;
      if (cx >= -34 && cx <= 42 && cz >= -120 && cz <= 110) {
        electricGeos.push(geo);
      } else if (b.height >= 24) {
        commercialGeos.push(geo);
      } else {
        midriseGeos.push(geo);
      }

      collision.addPolygon('akihabara', b.polygon);
    }

    this.moeBuildingMat = disableOutline(
      new THREE.MeshStandardMaterial({
        map: loadWorldTexture('tex_akiba_moe.jpg', { repeatX: 1, repeatY: 1 }),
        normalMap: createDetailNormalMap(2, 2),
        roughness: 0.55,
        metalness: 0.25
      })
    );
    this.austereBuildingMat = disableOutline(
      new THREE.MeshStandardMaterial({
        map: loadWorldTexture('tex_akiba_austere.jpg', { repeatX: 1, repeatY: 1 }),
        normalMap: createDetailNormalMap(2, 2),
        roughness: 0.72,
        metalness: 0.15
      })
    );

    const commercialMat = disableOutline(
      new THREE.MeshStandardMaterial({
        map: createBuildingFacadeTexture('#2b4057', '#9ad9ff', 10),
        roughness: 0.28,
        metalness: 0.65
      })
    );
    const midriseMat = disableOutline(
      new THREE.MeshStandardMaterial({
        map: createBuildingFacadeTexture('#bfb6a4', '#ffe9c2', 6),
        normalMap: createDetailNormalMap(2, 2),
        roughness: 0.75,
        metalness: 0.1
      })
    );

    const bpLineMat = disableOutline(
      new THREE.LineBasicMaterial({ color: '#3de0c8', transparent: true, opacity: 0.68 })
    );

    const addMergedBucket = (geos: THREE.BufferGeometry[], mat: THREE.Material, isElectric = false) => {
      if (geos.length === 0) return;
      const merged = mergeGeometries(geos, false);
      if (!merged) return;
      const mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.group.add(mesh);
      if (isElectric) this.electricBuildingsMesh = mesh;

      const edges = new THREE.EdgesGeometry(merged, 24);
      const wire = new THREE.LineSegments(edges, bpLineMat);
      this.blueprintGroup.add(wire);
    };

    addMergedBucket(electricGeos, this.moeBuildingMat, true);
    addMergedBucket(commercialGeos, commercialMat);
    addMergedBucket(midriseGeos, midriseMat);
  }

  private buildRealOsmRailViaducts(): void {
    const steelMat = disableOutline(
      new THREE.MeshStandardMaterial({ color: '#455461', metalness: 0.68, roughness: 0.42 })
    );
    const railways = realGeo.railways as OsmPolyline[];

    // Render select key viaduct spans & pillars from real OSM railway polylines
    let railCount = 0;
    for (const r of railways) {
      if (!r.name || railCount > 24) continue;
      railCount++;
      const pts = r.points;
      for (let i = 0; i < pts.length - 1; i++) {
        const [x1, z1] = pts[i];
        const [x2, z2] = pts[i + 1];
        if (Math.abs(x1) > 165 || Math.abs(z1) > 210) continue;
        const dx = x2 - x1;
        const dz = z2 - z1;
        const len = Math.hypot(dx, dz);
        if (len < 2) continue;
        const deck = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.35, len + 1), steelMat);
        deck.position.set((x1 + x2) / 2, 9.6, (z1 + z2) / 2);
        deck.rotation.y = Math.atan2(dx, dz);
        deck.castShadow = true;
        this.group.add(deck);

        if (i % 2 === 0 && Math.hypot(x1 - 78, z1 - 57) > 18) {
          const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 9.4, 1.4), steelMat);
          pillar.position.set(x1, 4.7, z1);
          this.group.add(pillar);
        }
      }
    }
  }

  private addHeroBox(
    collision: CollisionSystem,
    x: number,
    z: number,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    registerCollider = true
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, h / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);
    if (registerCollider) collision.addBox('akihabara', x, z, w, d);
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

  private buildOhiyamaBuilding(collision: CollisionSystem, dayNight: DayNightSystem): void {
    const x = -74;
    const z = -52;
    const w = 13;
    const h = 11.5;
    const d = 14;

    const facade = disableOutline(
      new THREE.MeshStandardMaterial({
        map: createBuildingFacadeTexture('#cfc2ab', '#ffe2b3', 3),
        normalMap: createDetailNormalMap(2, 2),
        roughness: 0.72
      })
    );
    const body = this.addHeroBox(collision, x, z, w, h, d, facade, true);
    body.name = 'ohiyama_building';

    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.5, 6.4),
      createToonMaterial({ color: '#d96f21' })
    );
    awning.position.set(x + w / 2 + 0.85, 3.1, z + 3.2);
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

    // Suzuha's detailed 3D tubular mountain bike outside Braun Workshop
    const bike = createMountainBike();
    bike.position.set(x + w / 2 + 2.4, 0, z + 6.2);
    bike.rotation.y = 0.4;
    this.group.add(bike);

    this.addDoorBeacon(-65.5, -56, '#ff7a1a', dayNight);
    this.addDoorBeacon(-65.5, -48, '#f2a65a', dayNight);
  }

  private buildRadioKaikan(collision: CollisionSystem, dayNight: DayNightSystem): void {
    const x = 33;
    const z = 92;
    const w = 22;
    const h = 30;
    const d = 22;

    const rkMat = disableOutline(
      new THREE.MeshStandardMaterial({
        map: loadWorldTexture('tex_radiokaikan.jpg'),
        normalMap: createDetailNormalMap(2, 2),
        roughness: 0.6,
        metalness: 0.2
      })
    );
    this.addHeroBox(collision, x, z, w, h, d, rkMat, true);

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

    this.satelliteGroup = createFG204Satellite();
    this.satelliteGroup.position.set(x - w / 2 + 1.5, 22, z - 2);
    this.group.add(this.satelliteGroup);

    this.addDoorBeacon(20.5, 92, '#ffd24d', dayNight);
  }

  private buildJRAkihabaraStation(collision: CollisionSystem, dayNight: DayNightSystem): void {
    const stationMat = disableOutline(
      new THREE.MeshStandardMaterial({
        map: createBuildingFacadeTexture('#cfd6de', '#d8f0ff', 2),
        roughness: 0.4,
        metalness: 0.45
      })
    );
    const stationHall = this.addHeroBox(collision, 78, 57, 14, 7.8, 28, stationMat, true);
    stationHall.name = 'jr_akihabara';

    const jrSign = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 2.8),
      createSignMaterial('#0f3822', '#64e37b', 'JR 秋葉原駅', 'ELECTRIC TOWN GATE', 0.65)
    );
    jrSign.position.set(70.8, 5.2, 57);
    jrSign.rotation.y = -Math.PI / 2;
    this.group.add(jrSign);

    const lamp = new THREE.PointLight('#9cf7b3', 0, 28);
    lamp.position.set(66, 5.5, 57);
    this.group.add(lamp);
    dayNight.registerStreetLight(lamp, undefined, 6.0);
  }

  private buildAkihabaraUPX(collision: CollisionSystem, dayNight: DayNightSystem): void {
    const upxMat = disableOutline(
      new THREE.MeshStandardMaterial({
        map: createBuildingFacadeTexture('#2a445e', '#99dcff', 10),
        roughness: 0.22,
        metalness: 0.72
      })
    );
    this.addHeroBox(collision, 62, -18, 22, 36, 26, upxMat, true);

    const upxMoe = createSignMaterial('#11284a', '#4ec6ff', 'AKIHABARA UPX', 'ELECTRIC TOWN VISION // MOE', 0.75);
    const upxAustere = createSignMaterial('#1f262e', '#6f8596', 'AKIHABARA UPX', 'SEMICONDUCTOR TRADE CENTER', 0.35);
    this.addSwappableSign(50.8, 12, -18, 15, 7.5, -Math.PI / 2, upxMoe, upxAustere);

    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(8, 0.5, 22),
      disableOutline(new THREE.MeshStandardMaterial({ color: '#8596a8', metalness: 0.6, roughness: 0.3 }))
    );
    canopy.position.set(47, 4.4, -18);
    this.group.add(canopy);

    const upxLight = new THREE.PointLight('#64c8ff', 0, 30);
    upxLight.position.set(46, 8, -18);
    this.group.add(upxLight);
    dayNight.registerStreetLight(upxLight, undefined, 7.0);
  }

  private buildMayQueenBuilding(collision: CollisionSystem, dayNight: DayNightSystem): void {
    const x = 24;
    const z = -58;
    const mqMat = disableOutline(
      new THREE.MeshStandardMaterial({
        map: createBuildingFacadeTexture('#e6d0dc', '#ffd1eb', 4),
        roughness: 0.65
      })
    );
    this.addHeroBox(collision, x, z, 16, 14, 14, mqMat, true);

    this.mayqueenAwningMat = disableOutline(new THREE.MeshStandardMaterial({ color: '#e65da2', roughness: 0.6 }));
    const awning = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.55, 8.5), this.mayqueenAwningMat);
    awning.position.set(x - 8.8, 3.2, z);
    this.group.add(awning);

    const moeSign = createSignMaterial('#4d1638', '#ff85c8', 'メイクイーン＋ニャン²', 'MAYQUEEN+NYAN2 MAID CAFE', 0.78);
    const austereSign = createSignMaterial('#222830', '#708294', '秋葉原パーツ商会', 'AKIBA PC & RESISTOR PARTS', 0.35);
    this.mayqueenSignMesh = this.addSwappableSign(x - 8.1, 6.0, z, 9.5, 2.8, -Math.PI / 2, moeSign, austereSign);

    this.addDoorBeacon(13.5, -58, '#ff85c8', dayNight);
  }

  private buildYanabayashiShrine(collision: CollisionSystem, dayNight: DayNightSystem): void {
    const sx = 14;
    const sz = 186;

    const gravel = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 34),
      disableOutline(new THREE.MeshStandardMaterial({ color: '#a89f8d', roughness: 0.95 }))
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

    const lanternWoodMat = createToonMaterial({ color: '#69402e', outlineThickness: 0.0024 });
    for (const lx of [sx - 5.0, sx + 5.0]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.1, 0.45), lanternWoodMat);
      post.position.set(lx, 1.05, sz - 5.2);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.7, 0.55, 4), roofMat);
      cap.rotation.y = Math.PI / 4;
      cap.position.set(lx, 2.65, sz - 5.2);
      const glow = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.5, 0.5),
        disableOutline(new THREE.MeshStandardMaterial({ color: '#ffd994', emissive: '#ff8e30', emissiveIntensity: 0.85 }))
      );
      glow.position.set(lx, 2.2, sz - 5.2);
      this.group.add(post, cap, glow);
      const pt = new THREE.PointLight('#ff9b45', 0, 18);
      pt.position.set(lx, 2.2, sz - 5.2);
      this.group.add(pt);
      dayNight.registerStreetLight(pt, glow, 5.0);
    }

    for (const [tx, tz] of [
      [sx - 11, sz + 2],
      [sx + 11, sz + 2],
      [sx - 12, sz - 9],
      [sx + 12, sz - 9]
    ]) {
      const tree = createDetailedTree(1.2);
      tree.position.set(tx, 0, tz);
      this.group.add(tree);
      collision.addBox('akihabara', tx, tz, 1.1, 1.1);
    }

    this.shrineIbnMesh = new THREE.Group();
    const crate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.75, 0.85), createToonMaterial({ color: '#d4ccb8' }));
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

  private buildUtilityPolesAndSignals(dayNight: DayNightSystem): void {
    // Cantilevered Japanese 3-light traffic signals & white sidewalk guardrails along Chuo-dori
    for (const [sx, sz, rot] of [
      [-15, -36, 0],
      [3, -36, Math.PI],
      [-15, 40, 0],
      [3, 40, Math.PI]
    ]) {
      const sig = createTrafficSignal();
      sig.position.set(sx, 0, sz);
      sig.rotation.y = rot;
      this.group.add(sig);
    }

    for (const gz of [-68, -16, 12, 68]) {
      const gr = createPedestrianGuardrail(10);
      gr.rotation.y = Math.PI / 2;
      gr.position.set(-16.5, 0, gz);
      this.group.add(gr);
    }

    // Streetlights along Chuo-dori
    const poleMat = disableOutline(new THREE.MeshStandardMaterial({ color: '#2b303a', metalness: 0.5 }));
    const bulbMat = disableOutline(new THREE.MeshStandardMaterial({ color: '#fff3d1', emissive: '#ffbb66', emissiveIntensity: 0.45 }));
    for (let lz = -100; lz <= 105; lz += 34) {
      for (const lx of [-18, 2]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 6.2, 8), poleMat);
        pole.position.set(lx, 3.1, lz);
        this.group.add(pole);
        const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.25, 0.45), bulbMat.clone());
        bulb.position.set(lx + (lx < -5 ? 0.5 : -0.5), 6.2, lz);
        this.group.add(bulb);
        const pt = new THREE.PointLight('#ffcf96', 0, 28);
        pt.position.set(lx, 5.8, lz);
        this.group.add(pt);
        dayNight.registerStreetLight(pt, bulb, 5.5);
      }
    }

    // Utility poles with sagging overhead power lines along Sotokanda Lab alley
    const uPoleMat = createToonMaterial({ color: '#7a7d80', outlineThickness: 0.0022 });
    const darkMat = createToonMaterial({ color: '#2a2d33', outlineThickness: 0.002 });
    const wireMat = disableOutline(new THREE.LineBasicMaterial({ color: '#1b1d22' }));
    const poleCoords: [number, number][] = [
      [-60, -82],
      [-60, -58],
      [-60, -34],
      [-60, -10]
    ];
    for (const [px, pz] of poleCoords) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 8.6, 8), uPoleMat);
      pole.position.set(px, 4.3, pz);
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
        this.group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(12)), wireMat));
      }
    }
  }

  private buildStreetProps(collision: CollisionSystem): void {
    for (const m of STREET_MACHINES) {
      const prop = m.kind === 'dk_pepper' ? createDkPepperVendingMachine() : createGachaponBank();
      prop.position.set(m.x, 0, m.z);
      prop.rotation.y = m.rotY;
      this.group.add(prop);
      collision.addBox('akihabara', m.x, m.z, 1.4, 1.2);
    }

    // UPX Plaza benches
    for (const bz of [-26, -10]) {
      const b = createBench();
      b.position.set(46, 0, bz);
      b.rotation.y = -Math.PI / 2;
      this.group.add(b);
    }
  }

  private buildScrapPickups(): void {
    const mat = createToonMaterial({ color: '#3de0c8', emissive: '#22c7af', emissiveIntensity: 1.0 });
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
      disableOutline(new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }))
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.06, z);
    this.group.add(ring);
    this.doorBeacons.push(ring);

    const pt = new THREE.PointLight(color, 0, 14);
    pt.position.set(x, 2.2, z);
    this.group.add(pt);
    dayNight.registerStreetLight(pt, undefined, 3.2);
  }

  public setBlueprintMode(enabled: boolean): void {
    this.blueprintEnabled = enabled;
    this.blueprintGroup.visible = enabled;
  }

  public applyWorldline(wl: WorldlineConfig, shrineCollected: boolean): void {
    this.satelliteGroup.visible = wl.satelliteCrashed;
    this.shrineIbnMesh.visible = wl.ibnInShrine && !shrineCollected;

    for (const item of this.billboardSwaps) {
      item.mesh.material = wl.moeErased ? item.set.austere : item.set.moe;
    }
    if (this.electricBuildingsMesh) {
      this.electricBuildingsMesh.material = wl.moeErased ? this.austereBuildingMat : this.moeBuildingMat;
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
    if (this.riverMesh) {
      const rMat = this.riverMesh.material as THREE.MeshStandardMaterial;
      rMat.roughness = 0.12 + Math.sin(elapsed * 1.8) * 0.04;
    }
  }

  public getActiveScrapNodes(collectedScraps: string[]): WorldScrapNode[] {
    return this.scrapNodes.filter((s) => !collectedScraps.includes(s.id));
  }
}
