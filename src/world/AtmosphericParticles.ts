import * as THREE from 'three';
import { disableOutline } from '../engine/AnimeMaterials';

export class AtmosphericParticles {
  public readonly group = new THREE.Group();
  private dustPoints: THREE.Points;
  private satelliteSparks: THREE.Points;
  private shrineFireflies: THREE.Points;
  private rainLines: THREE.LineSegments;
  private dustPositions: Float32Array;
  private sparkPositions: Float32Array;
  private fireflyPositions: Float32Array;
  private rainPositions: Float32Array;
  private rainMat: THREE.LineBasicMaterial;

  private stepPuffGroup = new THREE.Group();
  private puffs: Array<{ mesh: THREE.Mesh; life: number; maxLife: number; vy: number }> = [];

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
          opacity: 0.55,
          depthWrite: false
        })
      )
    );
    this.group.add(this.dustPoints);

    // 2. FG204 Satellite temporal sparks near Radio Kaikan (33, 22, 92)
    const sparkCount = 95;
    this.sparkPositions = new Float32Array(sparkCount * 3);
    for (let i = 0; i < sparkCount; i++) {
      this.sparkPositions[i * 3] = 22.5 + (Math.random() - 0.5) * 10;
      this.sparkPositions[i * 3 + 1] = 17.5 + Math.random() * 9;
      this.sparkPositions[i * 3 + 2] = 90 + (Math.random() - 0.5) * 10;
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

    // 3. Yanabayashi Shrine glowing lantern fireflies (around X=14, Z=186)
    const ffCount = 70;
    this.fireflyPositions = new Float32Array(ffCount * 3);
    for (let i = 0; i < ffCount; i++) {
      this.fireflyPositions[i * 3] = 14 + (Math.random() - 0.5) * 26;
      this.fireflyPositions[i * 3 + 1] = 0.8 + Math.random() * 5.2;
      this.fireflyPositions[i * 3 + 2] = 186 + (Math.random() - 0.5) * 24;
    }
    const ffGeo = new THREE.BufferGeometry();
    ffGeo.setAttribute('position', new THREE.BufferAttribute(this.fireflyPositions, 3));
    this.shrineFireflies = new THREE.Points(
      ffGeo,
      disableOutline(
        new THREE.PointsMaterial({
          color: '#ffbe63',
          size: 0.24,
          transparent: true,
          opacity: 0.82,
          depthWrite: false
        })
      )
    );
    this.group.add(this.shrineFireflies);

    // 4. 3D Falling Tokyo Summer Rain Streaks centered on player
    const rainCount = 460;
    this.rainPositions = new Float32Array(rainCount * 6);
    for (let i = 0; i < rainCount; i++) {
      const rx = (Math.random() - 0.5) * 54;
      const ry = Math.random() * 22;
      const rz = (Math.random() - 0.5) * 54;
      this.rainPositions[i * 6] = rx;
      this.rainPositions[i * 6 + 1] = ry;
      this.rainPositions[i * 6 + 2] = rz;
      this.rainPositions[i * 6 + 3] = rx - 0.14;
      this.rainPositions[i * 6 + 4] = ry - 0.95;
      this.rainPositions[i * 6 + 5] = rz - 0.08;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    this.rainMat = disableOutline(
      new THREE.LineBasicMaterial({
        color: '#b8d7f5',
        transparent: true,
        opacity: 0.0,
        depthWrite: false
      })
    );
    this.rainLines = new THREE.LineSegments(rainGeo, this.rainMat);
    this.rainLines.visible = false;
    this.group.add(this.rainLines);
    this.group.add(this.stepPuffGroup);
  }

  public spawnStepPuff(x: number, z: number, isWet: boolean): void {
    if (this.puffs.length > 24) return;
    const mesh = new THREE.Mesh(
      isWet ? new THREE.RingGeometry(0.08, 0.18, 12) : new THREE.SphereGeometry(0.11, 6, 5),
      disableOutline(
        new THREE.MeshBasicMaterial({
          color: isWet ? '#b5deff' : '#d8ceb8',
          transparent: true,
          opacity: isWet ? 0.55 : 0.35,
          side: THREE.DoubleSide,
          depthWrite: false
        })
      )
    );
    if (isWet) {
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(x, 0.06, z);
    } else {
      mesh.position.set(x, 0.12, z);
    }
    this.stepPuffGroup.add(mesh);
    this.puffs.push({ mesh, life: 0, maxLife: isWet ? 0.36 : 0.42, vy: isWet ? 0 : 0.55 });
  }

  public update(
    dt: number,
    elapsed: number,
    playerPos: THREE.Vector3,
    isOutdoor: boolean,
    satelliteCrashed: boolean,
    isDaytime: boolean,
    rainIntensity = 0
  ): void {
    this.group.visible = isOutdoor;
    if (!isOutdoor) return;

    this.dustPoints.visible = rainIntensity < 0.35;
    if (this.dustPoints.visible) {
      this.dustPoints.position.set(playerPos.x, 0, playerPos.z);
      for (let i = 0; i < this.dustPositions.length; i += 3) {
        this.dustPositions[i + 1] += dt * 0.22;
        this.dustPositions[i] += Math.sin(elapsed + i) * dt * 0.25;
        if (this.dustPositions[i + 1] > 11) this.dustPositions[i + 1] = 0.6;
      }
      this.dustPoints.geometry.attributes.position.needsUpdate = true;
    }

    this.satelliteSparks.visible = satelliteCrashed;
    if (satelliteCrashed) {
      for (let i = 0; i < this.sparkPositions.length; i += 3) {
        this.sparkPositions[i + 1] += dt * 1.4;
        this.sparkPositions[i] += Math.cos(elapsed * 2 + i) * dt * 0.6;
        if (this.sparkPositions[i + 1] > 27) {
          this.sparkPositions[i] = 22.5 + (Math.random() - 0.5) * 8;
          this.sparkPositions[i + 1] = 17.5;
          this.sparkPositions[i + 2] = 90 + (Math.random() - 0.5) * 8;
        }
      }
      this.satelliteSparks.geometry.attributes.position.needsUpdate = true;
    }

    this.shrineFireflies.visible = !isDaytime && rainIntensity < 0.4;
    if (this.shrineFireflies.visible) {
      for (let i = 0; i < this.fireflyPositions.length; i += 3) {
        this.fireflyPositions[i] += Math.sin(elapsed * 1.2 + i) * dt * 0.4;
        this.fireflyPositions[i + 1] += Math.cos(elapsed * 1.6 + i) * dt * 0.25;
      }
      this.shrineFireflies.geometry.attributes.position.needsUpdate = true;
    }

    // 3D Rain fall animation
    if (rainIntensity > 0.05) {
      this.rainLines.visible = true;
      this.rainMat.opacity = Math.min(0.62, rainIntensity * 0.6);
      this.rainLines.position.set(playerPos.x, 0, playerPos.z);
      const speedY = 26 + rainIntensity * 12;
      for (let i = 0; i < this.rainPositions.length; i += 6) {
        this.rainPositions[i] -= dt * 3.8;
        this.rainPositions[i + 1] -= dt * speedY;
        this.rainPositions[i + 2] -= dt * 2.0;
        if (this.rainPositions[i + 1] < 0) {
          const rx = (Math.random() - 0.5) * 54;
          const ry = 18 + Math.random() * 5;
          const rz = (Math.random() - 0.5) * 54;
          this.rainPositions[i] = rx;
          this.rainPositions[i + 1] = ry;
          this.rainPositions[i + 2] = rz;
        }
        this.rainPositions[i + 3] = this.rainPositions[i] - 0.16;
        this.rainPositions[i + 4] = this.rainPositions[i + 1] - 1.05;
        this.rainPositions[i + 5] = this.rainPositions[i + 2] - 0.08;
      }
      this.rainLines.geometry.attributes.position.needsUpdate = true;
    } else {
      this.rainLines.visible = false;
    }

    // Footstep dust / water ripple fade
    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const p = this.puffs[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.stepPuffGroup.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        p.mesh.geometry.dispose();
        this.puffs.splice(i, 1);
      } else {
        const t = p.life / p.maxLife;
        p.mesh.position.y += p.vy * dt;
        const s = 1 + t * 1.4;
        p.mesh.scale.set(s, s, s);
        (p.mesh.material as THREE.MeshBasicMaterial).opacity = (p.vy === 0 ? 0.55 : 0.35) * (1 - t);
      }
    }
  }
}
