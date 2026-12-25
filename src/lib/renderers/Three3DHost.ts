import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { AudioFeatures, CustomParamValues, PaletteColors, PointerState, SceneParams, Three3DSceneInstance } from '../types';

export class Three3DHost {
  public readonly canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private instance: Three3DSceneInstance | null = null;
  private initialized = false;
  private width = 1280;
  private height = 720;
  private unavailableReason: string | null = null;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private envMap: THREE.Texture | null = null;

  constructor(width = 1280, height = 720) {
    this.canvas = document.createElement('canvas');
    this.width = Math.max(1, Math.floor(width));
    this.height = Math.max(1, Math.floor(height));
    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        alpha: false,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      this.renderer.setSize(this.width, this.height, false);
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.15;
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      try {
        const pmrem = new THREE.PMREMGenerator(this.renderer);
        const roomEnv = new RoomEnvironment();
        this.envRT = pmrem.fromScene(roomEnv, 0.04);
        this.envMap = this.envRT.texture;
        roomEnv.dispose();
        pmrem.dispose();
      } catch {
        this.envMap = null;
      }
    } catch (err) {
      this.unavailableReason = err instanceof Error ? err.message : 'Three.js WebGL unavailable';
    }
  }

  public isAvailable(): boolean {
    return this.renderer !== null;
  }

  public getUnavailableReason(): string | null {
    return this.unavailableReason;
  }

  public resize(width: number, height: number): void {
    const w = Math.max(1, Math.floor(width));
    const h = Math.max(1, Math.floor(height));
    if (this.width === w && this.height === h) return;
    this.width = w;
    this.height = h;
    if (this.renderer) {
      this.renderer.setSize(w, h, false);
    }
    if (this.camera) {
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.instance?.resize?.(w, h, this.camera);
    }
  }

  public setScene(factory: () => Three3DSceneInstance): void {
    this.disposeScene();
    this.instance = factory();
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(58, this.width / this.height, 0.1, 400);
    this.camera.position.set(0, 3, 14);
    this.initialized = false;
  }

  public render(
    audio: AudioFeatures,
    params: SceneParams,
    palette: PaletteColors,
    sceneTime: number,
    dt: number,
    beatTriggered: boolean,
    pointer: PointerState,
    custom: CustomParamValues,
  ): void {
    if (!this.renderer || !this.instance || !this.scene || !this.camera) return;

    const ctxObj = {
      THREE,
      scene: this.scene,
      camera: this.camera,
      renderer: this.renderer,
      width: this.width,
      height: this.height,
      audio,
      params,
      palette,
      sceneTime,
      dt,
      beatTriggered,
      pointer,
      custom,
    };

    if (!this.initialized) {
      this.scene.background = new THREE.Color(palette.bg);
      if (this.envMap) this.scene.environment = this.envMap;
      this.instance.init(ctxObj);
      this.initialized = true;
    }

    this.scene.background = new THREE.Color(palette.bg);
    this.instance.update(ctxObj);
    this.renderer.render(this.scene, this.camera);
  }

  public disposeScene(): void {
    if (this.scene && this.instance) {
      this.instance.dispose?.(this.scene);
      this.scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) {
          mesh.geometry.dispose();
        }
        const mat = mesh.material;
        if (Array.isArray(mat)) {
          mat.forEach((m) => m.dispose());
        } else if (mat) {
          mat.dispose();
        }
      });
    }
    this.instance = null;
    this.scene = null;
    this.camera = null;
    this.initialized = false;
  }

  public dispose(): void {
    this.disposeScene();
    this.envRT?.dispose();
    this.envRT = null;
    this.envMap = null;
    this.renderer?.dispose();
    this.renderer = null;
  }
}
