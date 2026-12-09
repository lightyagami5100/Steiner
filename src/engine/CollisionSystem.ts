import { ZoneId } from '../types/game';

export interface BoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface ZoneBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export class CollisionSystem {
  private colliders = new Map<ZoneId, BoxCollider[]>();
  private bounds = new Map<ZoneId, ZoneBounds>();

  constructor() {
    this.bounds.set('akihabara', { minX: -112, maxX: 112, minZ: -120, maxZ: 145 });
    this.bounds.set('lab', { minX: -5.4, maxX: 5.4, minZ: -4.8, maxZ: 5.8 });
    this.bounds.set('braun', { minX: -4.6, maxX: 4.6, minZ: -4.5, maxZ: 5.4 });
    this.bounds.set('radio_kaikan', { minX: -6.4, maxX: 6.4, minZ: -6.4, maxZ: 7.6 });
    this.bounds.set('mayqueen', { minX: -5.4, maxX: 5.4, minZ: -5.4, maxZ: 6.4 });
  }

  public clearZone(zone: ZoneId): void {
    this.colliders.set(zone, []);
  }

  public addBox(zone: ZoneId, centerX: number, centerZ: number, width: number, depth: number): void {
    const list = this.colliders.get(zone) ?? [];
    list.push({
      minX: centerX - width / 2,
      maxX: centerX + width / 2,
      minZ: centerZ - depth / 2,
      maxZ: centerZ + depth / 2
    });
    this.colliders.set(zone, list);
  }

  public resolveMove(
    zone: ZoneId,
    oldX: number,
    oldZ: number,
    targetX: number,
    targetZ: number,
    radius = 0.55
  ): { x: number; z: number } {
    const boxes = this.colliders.get(zone) ?? [];
    const b = this.bounds.get(zone) ?? { minX: -100, maxX: 100, minZ: -100, maxZ: 100 };

    // Resolve X independently then Z for smooth wall sliding
    let x = Math.max(b.minX + radius, Math.min(b.maxX - radius, targetX));
    for (const box of boxes) {
      if (
        x + radius > box.minX &&
        x - radius < box.maxX &&
        oldZ + radius > box.minZ &&
        oldZ - radius < box.maxZ
      ) {
        x = oldX;
        break;
      }
    }

    let z = Math.max(b.minZ + radius, Math.min(b.maxZ - radius, targetZ));
    for (const box of boxes) {
      if (
        x + radius > box.minX &&
        x - radius < box.maxX &&
        z + radius > box.minZ &&
        z - radius < box.maxZ
      ) {
        z = oldZ;
        break;
      }
    }

    return { x, z };
  }
}

