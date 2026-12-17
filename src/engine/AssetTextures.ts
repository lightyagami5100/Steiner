import * as THREE from 'three';

const loader = new THREE.TextureLoader();

export interface LoadedTextureOpts {
  repeatX?: number;
  repeatY?: number;
  srgb?: boolean;
}

export function loadWorldTexture(filename: string, opts: LoadedTextureOpts = {}): THREE.Texture {
  const tex = loader.load(`/assets/textures/${filename}`);
  tex.colorSpace = opts.srgb !== false ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(opts.repeatX ?? 1, opts.repeatY ?? 1);
  tex.anisotropy = 8;
  return tex;
}

let sharedDetailNormalMap: THREE.DataTexture | null = null;

export function createDetailNormalMap(repeatX = 4, repeatY = 4): THREE.Texture {
  if (!sharedDetailNormalMap) {
    const size = 128;
    const data = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        // Subtle architectural surface grit + micro-bevel normal perturbation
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

