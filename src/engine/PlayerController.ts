import * as THREE from 'three';
import { ZoneId } from '../types/game';
import { animateHumanoid, HumanoidJoints } from '../world/CharacterMeshes';
import { CollisionSystem } from './CollisionSystem';
import { InputManager } from './InputManager';

export interface PlayerRig {
  group: THREE.Group;
  joints: HumanoidJoints;
}

export class PlayerController {
  public readonly position = new THREE.Vector3(-8, 0, 65);
  public rotY = -0.4;
  public camYaw = -0.4;
  public camPitch = 0.25;
  public camDist = 5.8;
  public mouseSensitivity = 1.0;
  public invertY = false;

  private velY = 0;
  private onGround = true;
  private walkPhase = 0;
  private prevStepSign = 1;
  private elapsed = 0;

  constructor(
    public readonly rig: PlayerRig,
    private readonly camera: THREE.PerspectiveCamera,
    private readonly input: InputManager,
    private readonly collision: CollisionSystem
  ) {}

  public teleport(x: number, z: number, rotY: number): void {
    this.position.set(x, 0, z);
    this.rotY = rotY;
    this.camYaw = rotY;
    this.velY = 0;
    this.onGround = true;
    this.rig.group.position.copy(this.position);
    this.rig.group.rotation.y = this.rotY;
  }

  public updatePhotoCamera(dt: number): void {
    const mouse = this.input.consumeMouse();
    const ySign = this.invertY ? -1 : 1;
    this.camYaw -= mouse.dx * 0.0042 * this.mouseSensitivity;
    this.camPitch = Math.max(-0.28, Math.min(1.15, this.camPitch + mouse.dy * 0.0038 * this.mouseSensitivity * ySign));
    this.camDist = Math.max(2.0, Math.min(18.0, this.camDist + mouse.wheel * 0.0045));

    const targetLook = new THREE.Vector3(this.position.x, this.position.y + 1.35, this.position.z);
    const camX = targetLook.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * this.camDist;
    const camY = Math.max(0.45, targetLook.y + Math.sin(this.camPitch) * this.camDist);
    const camZ = targetLook.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * this.camDist;
    this.camera.position.lerp(new THREE.Vector3(camX, camY, camZ), Math.min(1, dt * 16));
    this.camera.lookAt(targetLook);
  }

  public update(
    dt: number,
    zone: ZoneId,
    stamina: number,
    maxStamina: number
  ): { stamina: number; isMoving: boolean; isSprinting: boolean; stepTriggered: boolean } {
    this.elapsed += dt;
    const mouse = this.input.consumeMouse();
    const ySign = this.invertY ? -1 : 1;
    this.camYaw -= mouse.dx * 0.0042 * this.mouseSensitivity;
    this.camPitch = Math.max(-0.22, Math.min(1.05, this.camPitch + mouse.dy * 0.0038 * this.mouseSensitivity * ySign));
    this.camDist = Math.max(3.2, Math.min(11.5, this.camDist + mouse.wheel * 0.0045));

    let moveForward = 0;
    let moveRight = 0;
    if (this.input.isDown('KeyW') || this.input.isDown('ArrowUp')) moveForward += 1;
    if (this.input.isDown('KeyS') || this.input.isDown('ArrowDown')) moveForward -= 1;
    if (this.input.isDown('KeyD') || this.input.isDown('ArrowRight')) moveRight += 1;
    if (this.input.isDown('KeyA') || this.input.isDown('ArrowLeft')) moveRight -= 1;

    const isMoving = moveForward !== 0 || moveRight !== 0;
    const wantsSprint = this.input.isDown('ShiftLeft') || this.input.isDown('ShiftRight');
    const isSprinting = isMoving && wantsSprint && stamina > 3;

    let nextStamina = stamina;
    if (isSprinting) {
      nextStamina = Math.max(0, stamina - dt * 22);
    } else {
      nextStamina = Math.min(maxStamina, stamina + dt * 14);
    }

    let stepTriggered = false;
    if (isMoving) {
      const sin = Math.sin(this.camYaw);
      const cos = Math.cos(this.camYaw);
      const fwdX = -sin;
      const fwdZ = -cos;
      const rightX = cos;
      const rightZ = -sin;

      let dirX = fwdX * moveForward + rightX * moveRight;
      let dirZ = fwdZ * moveForward + rightZ * moveRight;
      const len = Math.hypot(dirX, dirZ) || 1;
      dirX /= len;
      dirZ /= len;

      const speed = zone === 'akihabara' ? (isSprinting ? 13.5 : 7.2) : isSprinting ? 6.2 : 4.2;
      const targetX = this.position.x + dirX * speed * dt;
      const targetZ = this.position.z + dirZ * speed * dt;

      const resolved = this.collision.resolveMove(zone, this.position.x, this.position.z, targetX, targetZ, 0.55);
      this.position.x = resolved.x;
      this.position.z = resolved.z;

      const desiredRot = Math.atan2(dirX, dirZ);
      let diff = desiredRot - this.rotY;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.rotY += diff * Math.min(1, dt * 13);

      this.walkPhase += dt * (isSprinting ? 13.5 : 8.8);
      const sign = Math.sin(this.walkPhase) >= 0 ? 1 : -1;
      if (this.onGround && sign !== this.prevStepSign) {
        stepTriggered = true;
      }
      this.prevStepSign = sign;
    } else {
      this.walkPhase = 0;
    }

    if (this.onGround && this.input.consumePress('Space')) {
      this.velY = 6.5;
      this.onGround = false;
    }
    if (!this.onGround) {
      this.velY -= 19.5 * dt;
      this.position.y += this.velY * dt;
      if (this.position.y <= 0) {
        this.position.y = 0;
        this.velY = 0;
        this.onGround = true;
        stepTriggered = true;
      }
    }

    this.rig.group.position.copy(this.position);
    this.rig.group.rotation.y = this.rotY;
    animateHumanoid(this.rig.joints, this.walkPhase, isMoving, isSprinting, this.onGround, this.elapsed);

    const targetFov = isSprinting ? 63 : 58;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 8);
      this.camera.updateProjectionMatrix();
    }

    const effectiveDist = zone === 'akihabara' ? this.camDist : Math.min(this.camDist, 4.4);
    const targetLook = new THREE.Vector3(this.position.x, this.position.y + 1.42, this.position.z);
    const camX = targetLook.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * effectiveDist;
    const camY = Math.max(0.55, targetLook.y + Math.sin(this.camPitch) * effectiveDist);
    const camZ = targetLook.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * effectiveDist;

    this.camera.position.lerp(new THREE.Vector3(camX, camY, camZ), Math.min(1, dt * 14));
    this.camera.lookAt(targetLook);

    return { stamina: nextStamina, isMoving, isSprinting, stepTriggered };
  }
}
