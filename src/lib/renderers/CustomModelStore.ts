import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/**
 * Singleton store holding an optional user-dropped .glb / .gltf 3D model
 * normalized to fit comfortably on the PBR 3D stage.
 */
class CustomModelStoreImpl {
  private loader = new GLTFLoader();
  private currentGroup: THREE.Group | null = null;
  private fileName: string | null = null;
  private version = 0;
  private listeners = new Set<(name: string | null, version: number) => void>();

  public subscribe(fn: (name: string | null, version: number) => void): () => void {
    this.listeners.add(fn);
    return () => { this.listeners.delete(fn); };
  }

  public getVersion(): number {
    return this.version;
  }

  public getFileName(): string | null {
    return this.fileName;
  }

  public hasModel(): boolean {
    return this.currentGroup !== null;
  }

  public cloneCurrentModel(): THREE.Group | null {
    if (!this.currentGroup) return null;
    return this.currentGroup.clone(true);
  }

  public clear(): void {
    this.currentGroup = null;
    this.fileName = null;
    this.version++;
    this.listeners.forEach((fn) => fn(null, this.version));
  }

  public async loadGlbFromFile(file: File): Promise<string> {
    const buffer = await file.arrayBuffer();
    return new Promise((resolve, reject) => {
      this.loader.parse(
        buffer,
        '',
        (gltf) => {
          const root = gltf.scene || new THREE.Group();
          const box = new THREE.Box3().setFromObject(root);
          const size = new THREE.Vector3();
          const center = new THREE.Vector3();
          box.getSize(size);
          box.getCenter(center);

          const maxDim = Math.max(size.x, size.y, size.z, 0.001);
          const scale = 3.2 / maxDim;

          const wrapper = new THREE.Group();
          root.position.sub(center);
          root.scale.setScalar(scale);
          root.position.y += (size.y * scale) * 0.5;

          root.traverse((obj) => {
            const mesh = obj as THREE.Mesh;
            if (mesh.isMesh) {
              mesh.castShadow = true;
              mesh.receiveShadow = true;
            }
          });
          wrapper.add(root);

          this.currentGroup = wrapper;
          this.fileName = file.name;
          this.version++;
          this.listeners.forEach((fn) => fn(this.fileName, this.version));
          resolve(file.name);
        },
        (err) => reject(err instanceof Error ? err : new Error(String(err))),
      );
    });
  }
}

export const CustomModelStore = new CustomModelStoreImpl();
