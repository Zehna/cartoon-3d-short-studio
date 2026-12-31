import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { snapToGround } from "./grounding.js";

/**
 * Loads CC0 / CC-BY low-poly .glb models (from Polyfork or Poly Pizza) with caching,
 * uniform height normalization, shadow setup, and Box3 grounding.
 */
export class AssetLoaderGLB {
  constructor() {
    this.loader = new GLTFLoader();
    this.cache = new Map();
  }

  async loadModel(url, { targetHeight = 1.5, pos = [0, 0, 0], rotY = 0 } = {}) {
    if (!this.cache.has(url)) {
      const gltf = await this.loader.loadAsync(url);
      this.cache.set(url, gltf.scene);
    }
    const clone = this.cache.get(url).clone(true);
    clone.traverse((node) => {
      if (node.isMesh) {
        node.castShadow = false; // shadow map off (SwiftShader CPU guardrail)
        node.receiveShadow = false;
      }
    });

    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    box.getSize(size);
    if (size.y > 0.0001) {
      const scale = targetHeight / size.y;
      clone.scale.setScalar(scale);
    }
    clone.rotation.y = rotY;
    clone.position.set(pos[0], pos[1], pos[2]);
    snapToGround(clone, pos[1]);
    return clone;
  }
}
