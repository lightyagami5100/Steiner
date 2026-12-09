import * as THREE from 'three';

let sharedToonGradient: THREE.DataTexture | null = null;

export function getAnimeGradientMap(): THREE.DataTexture {
  if (sharedToonGradient) return sharedToonGradient;
  // 4-step RGBA cel-shading ramp for crisp White Fox / huke anime lighting bands
  const steps = [108, 168, 228, 255];
  const data = new Uint8Array(steps.length * 4);
  for (let i = 0; i < steps.length; i++) {
    const v = steps[i];
    data[i * 4] = v;
    data[i * 4 + 1] = v;
    data[i * 4 + 2] = v;
    data[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, steps.length, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  sharedToonGradient = tex;
  return tex;
}

export interface ToonMaterialOptions {
  color?: THREE.ColorRepresentation;
  map?: THREE.Texture;
  normalMap?: THREE.Texture;
  normalScale?: THREE.Vector2;
  emissive?: THREE.ColorRepresentation;
  emissiveMap?: THREE.Texture;
  emissiveIntensity?: number;
  outlineThickness?: number;
  outlineColor?: [number, number, number];
  noOutline?: boolean;
  transparent?: boolean;
  opacity?: number;
  side?: THREE.Side;
}

export function createToonMaterial(options: ToonMaterialOptions = {}): THREE.MeshToonMaterial {
  const mat = new THREE.MeshToonMaterial({
    color: options.color ?? '#ffffff',
    map: options.map ?? null,
    normalMap: options.normalMap ?? null,
    normalScale: options.normalScale ?? new THREE.Vector2(0.45, 0.45),
    gradientMap: getAnimeGradientMap(),
    emissive: options.emissive !== undefined ? new THREE.Color(options.emissive) : new THREE.Color(0x000000),
    emissiveMap: options.emissiveMap ?? null,
    emissiveIntensity: options.emissiveIntensity ?? 1.0,
    transparent: options.transparent ?? false,
    opacity: options.opacity ?? 1.0,
    side: options.side ?? THREE.FrontSide
  });

  mat.userData.outlineParameters = {
    visible: !options.noOutline,
    thickness: options.outlineThickness ?? 0.0024,
    color: options.outlineColor ?? [0.11, 0.09, 0.1],
    alpha: 1.0
  };

  return mat;
}

export function disableOutline<T extends THREE.Material>(material: T): T {
  material.userData.outlineParameters = { visible: false };
  return material;
}

