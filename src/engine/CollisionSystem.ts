import { ZoneId } from '../types/game';

export interface BoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface PolyCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  pts: [number, number][];
}

export interface ZoneBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

function pointInPoly(x: number, z: number, pts: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0];
    const zi = pts[i][1];
    const xj = pts[j][0];
    const zj = pts[j][1];
    const intersect = zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function distSqPointToSegment(px: number, pz: number, ax: number, az: number, bx: number, bz: number): number {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-6) return (px - ax) ** 2 + (pz - az) ** 2;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq));
  const cx = ax + t * dx;
  const cz = az + t * dz;
  return (px - cx) ** 2 + (pz - cz) ** 2;
}

export class CollisionSystem {
  private colliders = new Map<ZoneId, BoxCollider[]>();
  private polyColliders = new Map<ZoneId, PolyCollider[]>();
  private bounds = new Map<ZoneId, ZoneBounds>();

  constructor() {
    this.bounds.set('akihabara', { minX: -165, maxX: 175, minZ: -215, maxZ: 235 });
    this.bounds.set('lab', { minX: -5.4, maxX: 5.4, minZ: -4.8, maxZ: 5.8 });
    this.bounds.set('braun', { minX: -4.6, maxX: 4.6, minZ: -4.5, maxZ: 5.4 });
    this.bounds.set('radio_kaikan', { minX: -6.4, maxX: 6.4, minZ: -6.4, maxZ: 7.6 });
    this.bounds.set('mayqueen', { minX: -5.4, maxX: 5.4, minZ: -5.4, maxZ: 6.4 });
  }

  public clearZone(zone: ZoneId): void {
    this.colliders.set(zone, []);
    this.polyColliders.set(zone, []);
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

  public addPolygon(zone: ZoneId, pts: [number, number][]): void {
    if (pts.length < 3) return;
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const [x, z] of pts) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }
    const list = this.polyColliders.get(zone) ?? [];
    list.push({ minX, maxX, minZ, maxZ, pts });
    this.polyColliders.set(zone, list);
  }

  private hitsAny(zone: ZoneId, x: number, z: number, radius: number): boolean {
    const boxes = this.colliders.get(zone) ?? [];
    for (const box of boxes) {
      if (x + radius > box.minX && x - radius < box.maxX && z + radius > box.minZ && z - radius < box.maxZ) {
        return true;
      }
    }

    const polys = this.polyColliders.get(zone) ?? [];
    const rSq = radius * radius;
    for (const poly of polys) {
      if (x + radius < poly.minX || x - radius > poly.maxX || z + radius < poly.minZ || z - radius > poly.maxZ) {
        continue;
      }
      if (pointInPoly(x, z, poly.pts)) return true;
      for (let i = 0; i < poly.pts.length; i++) {
        const a = poly.pts[i];
        const b = poly.pts[(i + 1) % poly.pts.length];
        if (distSqPointToSegment(x, z, a[0], a[1], b[0], b[1]) < rSq) {
          return true;
        }
      }
    }
    return false;
  }

  public resolveMove(
    zone: ZoneId,
    oldX: number,
    oldZ: number,
    targetX: number,
    targetZ: number,
    radius = 0.55
  ): { x: number; z: number } {
    const b = this.bounds.get(zone) ?? { minX: -100, maxX: 100, minZ: -100, maxZ: 100 };

    let x = Math.max(b.minX + radius, Math.min(b.maxX - radius, targetX));
    if (this.hitsAny(zone, x, oldZ, radius)) {
      x = oldX;
    }

    let z = Math.max(b.minZ + radius, Math.min(b.maxZ - radius, targetZ));
    if (this.hitsAny(zone, x, z, radius)) {
      z = oldZ;
    }

    return { x, z };
  }
}
