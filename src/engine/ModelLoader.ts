import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { disableOutline } from './AnimeMaterials';

const gltfLoader = new GLTFLoader();
const modelCache = new Map<string, Promise<THREE.Group>>();
const vrmBufferCache = new Map<string, Promise<ArrayBuffer>>();

function sanitizeAndDisableOutline(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => disableOutline(m));
      } else if (mesh.material) {
        disableOutline(mesh.material);
      }
    }
  });
}

export function loadRawModel(url: string): Promise<THREE.Group> {
  let promise = modelCache.get(url);
  if (!promise) {
    promise = gltfLoader.loadAsync(url).then((gltf) => {
      sanitizeAndDisableOutline(gltf.scene);
      return gltf.scene;
    });
    modelCache.set(url, promise);
  }
  return promise.then((scene) => scene.clone(true));
}

export async function loadNormalizedModel(
  url: string,
  targetHeight: number,
  opts: { alignBottom?: boolean; rotY?: number } = {}
): Promise<THREE.Group> {
  const clone = await loadRawModel(url);
  const wrapper = new THREE.Group();
  if (opts.rotY !== undefined) {
    clone.rotation.y = opts.rotY;
  }
  clone.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(clone);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const h = size.y > 0.001 ? size.y : Math.max(size.x, size.z, 1);
  const scale = targetHeight / h;
  clone.scale.multiplyScalar(scale);
  clone.updateMatrixWorld(true);

  const scaledBox = new THREE.Box3().setFromObject(clone);
  const scaledCenter = new THREE.Vector3();
  scaledBox.getCenter(scaledCenter);

  clone.position.x -= scaledCenter.x;
  clone.position.z -= scaledCenter.z;
  if (opts.alignBottom !== false) {
    clone.position.y -= scaledBox.min.y;
  } else {
    clone.position.y -= scaledCenter.y;
  }

  wrapper.add(clone);
  return wrapper;
}

export function fetchVrmBuffer(url: string): Promise<ArrayBuffer> {
  let promise = vrmBufferCache.get(url);
  if (!promise) {
    promise = fetch(url).then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      return res.arrayBuffer();
    });
    vrmBufferCache.set(url, promise);
  }
  return promise.then((buf) => buf.slice(0));
}
