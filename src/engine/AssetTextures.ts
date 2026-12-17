import * as THREE from 'three';

const loader = new THREE.TextureLoader();
const textureCache = new Map<string, THREE.Texture>();

export interface LoadedTextureOpts {
  repeatX?: number;
  repeatY?: number;
  srgb?: boolean;
}

export interface PbrMapSuite {
  map: THREE.Texture;
  normalMap: THREE.Texture;
  roughnessMap: THREE.Texture;
  emissiveMap?: THREE.Texture;
}

function loadCached(url: string, srgb: boolean, repeatX: number, repeatY: number): THREE.Texture {
  const key = `${url}|${srgb}|${repeatX}|${repeatY}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const tex = loader.load(url);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  textureCache.set(key, tex);
  return tex;
}

export function loadWorldTexture(filename: string, opts: LoadedTextureOpts = {}): THREE.Texture {
  return loadCached(
    `/assets/textures/${filename}`,
    opts.srgb !== false,
    opts.repeatX ?? 1,
    opts.repeatY ?? 1
  );
}

export function loadPbrMaps(
  baseName: string,
  opts: { repeatX?: number; repeatY?: number; hasEmissive?: boolean } = {}
): PbrMapSuite {
  const rx = opts.repeatX ?? 1;
  const ry = opts.repeatY ?? 1;
  const suite: PbrMapSuite = {
    map: loadCached(`/assets/textures/pbr/${baseName}_albedo.jpg`, true, rx, ry),
    normalMap: loadCached(`/assets/textures/pbr/${baseName}_normal.png`, false, rx, ry),
    roughnessMap: loadCached(`/assets/textures/pbr/${baseName}_roughness.jpg`, false, rx, ry)
  };
  if (opts.hasEmissive) {
    suite.emissiveMap = loadCached(`/assets/textures/pbr/${baseName}_emissive.jpg`, true, rx, ry);
  }
  return suite;
}

export function loadPolyHavenPbr(
  assetId: string,
  opts: { repeatX?: number; repeatY?: number } = {}
): PbrMapSuite {
  const rx = opts.repeatX ?? 1;
  const ry = opts.repeatY ?? 1;
  return {
    map: loadCached(`/assets/textures/polyhaven/${assetId}/diff.jpg`, true, rx, ry),
    normalMap: loadCached(`/assets/textures/polyhaven/${assetId}/nor_gl.jpg`, false, rx, ry),
    roughnessMap: loadCached(`/assets/textures/polyhaven/${assetId}/rough.jpg`, false, rx, ry)
  };
}

export function loadWaterNormalMap(repeatX = 12, repeatY = 3): THREE.Texture {
  return loadCached('/assets/textures/pbr/water_normal.png', false, repeatX, repeatY);
}

export function loadFabricMicroMaps(repeatX = 6, repeatY = 6): {
  normalMap: THREE.Texture;
  roughnessMap: THREE.Texture;
} {
  return {
    normalMap: loadCached('/assets/textures/pbr/fabric_weave_normal.png', false, repeatX, repeatY),
    roughnessMap: loadCached('/assets/textures/pbr/fabric_weave_roughness.jpg', false, repeatX, repeatY)
  };
}

let sharedDetailNormalMap: THREE.DataTexture | null = null;

export function createDetailNormalMap(repeatX = 4, repeatY = 4): THREE.Texture {
  if (!sharedDetailNormalMap) {
    const size = 128;
    const data = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const n1 = Math.sin(x * 0.45) * Math.cos(y * 0.45);
        const n2 = (((x * 73856093) ^ (y * 19349663)) & 255) / 255 - 0.5;
        const nx = Math.max(0, Math.min(255, Math.round(128 + (n1 * 12 + n2 * 22))));
        const ny = Math.max(0, Math.min(255, Math.round(128 + (n1 * 10 - n2 * 22))));
        const idx = (y * size + x) * 4;
        data[idx] = nx;
        data[idx + 1] = ny;
        data[idx + 2] = 250;
        data[idx + 3] = 255;
      }
    }
    const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.needsUpdate = true;
    sharedDetailNormalMap = tex;
  }
  const cloned = sharedDetailNormalMap.clone();
  cloned.repeat.set(repeatX, repeatY);
  cloned.needsUpdate = true;
  return cloned;
}
