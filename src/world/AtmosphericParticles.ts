import * as THREE from 'three';
import { disableOutline } from '../engine/AnimeMaterials';

export class AtmosphericParticles {
  public readonly group = new THREE.Group();
  private dustPoints: THREE.Points;
  private satelliteSparks: THREE.Points;
  private shrineFireflies: THREE.Points;
  private dustPositions: Float32Array;
  private sparkPositions: Float32Array;
  private fireflyPositions: Float32Array;

  constructor() {
    // 1. Golden summer dust motes / heat-shimmer drifting around player
    const dustCount = 140;
    this.dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      this.dustPositions[i * 3] = (Math.random() - 0.5) * 48;
      this.dustPositions[i * 3 + 1] = 0.6 + Math.random() * 10;
      this.dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 48;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(this.dustPositions, 3));
    this.dustPoints = new THREE.Points(
      dustGeo,
      disableOutline(
        new THREE.PointsMaterial({
          color: '#ffe3a8',
          size: 0.16,
          transparent: true,
          opacity: 0.6,
          depthWrite: false
        })
      )
    );
    this.group.add(this.dustPoints);

    // 2. FG204 Satellite temporal sparks & smoke wisps near Radio Kaikan (36, 22, 38)
    const sparkCount = 90;
    this.sparkPositions = new Float32Array(sparkCount * 3);
    for (let i = 0; i < sparkCount; i++) {
      this.sparkPositions[i * 3] = 24 + (Math.random() - 0.5) * 10;
      this.sparkPositions[i * 3 + 1] = 17 + Math.random() * 9;
      this.sparkPositions[i * 3 + 2] = 38 + (Math.random() - 0.5) * 10;
    }
    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(this.sparkPositions, 3));
    this.satelliteSparks = new THREE.Points(
      sparkGeo,
      disableOutline(
        new THREE.PointsMaterial({
          color: '#63e8ff',
          size: 0.28,
          transparent: true,
          opacity: 0.85,
          depthWrite: false
        })
      )
    );
    this.group.add(this.satelliteSparks);

    // 3. Yanabayashi Shrine glowing lantern fireflies (around X=10, Z=125)
    const ffCount = 65;
    this.fireflyPositions = new Float32Array(ffCount * 3);
    for (let i = 0; i < ffCount; i++) {
      this.fireflyPositions[i * 3] = 10 + (Math.random() - 0.5) * 24;
      this.fireflyPositions[i * 3 + 1] = 0.8 + Math.random() * 5.2;
      this.fireflyPositions[i * 3 + 2] = 122 + (Math.random() - 0.5) * 22;
    }
    const ffGeo = new THREE.BufferGeometry();
    ffGeo.setAttribute('position', new THREE.BufferAttribute(this.fireflyPositions, 3));
    this.shrineFireflies = new THREE.Points(
      ffGeo,
      disableOutline(
        new THREE.PointsMaterial({
          color: '#ffbe63',
          size: 0.22,
          transparent: true,
          opacity: 0.8,
          depthWrite: false
        })
      )
    );
    this.group.add(this.shrineFireflies);
  }

  public update(
    dt: number,
    elapsed: number,
    playerPos: THREE.Vector3,
    isOutdoor: boolean,
    satelliteCrashed: boolean,
    isDaytime: boolean
  ): void {
    this.group.visible = isOutdoor;
    if (!isOutdoor) return;

    this.dustPoints.position.set(playerPos.x, 0, playerPos.z);
    for (let i = 0; i < this.dustPositions.length; i += 3) {
      this.dustPositions[i + 1] += dt * 0.22;
      this.dustPositions[i] += Math.sin(elapsed + i) * dt * 0.25;
      if (this.dustPositions[i + 1] > 11) this.dustPositions[i + 1] = 0.6;
    }
    this.dustPoints.geometry.attributes.position.needsUpdate = true;

    this.satelliteSparks.visible = satelliteCrashed;
    if (satelliteCrashed) {
      for (let i = 0; i < this.sparkPositions.length; i += 3) {
        this.sparkPositions[i + 1] += dt * 1.4;
        this.sparkPositions[i] += Math.cos(elapsed * 2 + i) * dt * 0.6;
        if (this.sparkPositions[i + 1] > 27) {
          this.sparkPositions[i] = 24 + (Math.random() - 0.5) * 8;
          this.sparkPositions[i + 1] = 17.5;
          this.sparkPositions[i + 2] = 38 + (Math.random() - 0.5) * 8;
        }
      }
      this.satelliteSparks.geometry.attributes.position.needsUpdate = true;
    }

    this.shrineFireflies.visible = !isDaytime;
    if (!isDaytime) {
      for (let i = 0; i < this.fireflyPositions.length; i += 3) {
        this.fireflyPositions[i] += Math.sin(elapsed * 1.2 + i) * dt * 0.4;
        this.fireflyPositions[i + 1] += Math.cos(elapsed * 1.6 + i) * dt * 0.25;
      }
      this.shrineFireflies.geometry.attributes.position.needsUpdate = true;
    }
  }
}

