import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { AudioFeatures, CustomParamValues, PaletteColors, PointerState, SceneParams, Three3DSceneInstance } from '../types';
import type { CameraRigPose } from './Stage3DCamera';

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
  private savedPos = new THREE.Vector3();
  private savedQuat = new THREE.Quaternion();
  private lookTarget = new THREE.Vector3();
  private relOffset = new THREE.Vector3();
  private spherical = new THREE.Spherical();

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
    cameraPose?: CameraRigPose,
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

    const hasRig = Boolean(
      cameraPose && (
        Math.abs(cameraPose.yaw) > 0.001 ||
        Math.abs(cameraPose.pitch) > 0.001 ||
        Math.abs(cameraPose.roll) > 0.001 ||
        Math.abs(cameraPose.panX) > 0.001 ||
        Math.abs(cameraPose.panY) > 0.001 ||
        Math.abs(cameraPose.zoom - 1) > 0.001
      ),
    );

    if (hasRig && cameraPose) {
      this.savedPos.copy(this.camera.position);
      this.savedQuat.copy(this.camera.quaternion);

      const ty = Math.min(2.6, Math.max(0, this.camera.position.y * 0.45));
      this.lookTarget.set(0, ty, 0);
      this.relOffset.copy(this.camera.position).sub(this.lookTarget);
      if (this.relOffset.lengthSq() < 0.01) {
        this.relOffset.set(0, 1.5, 10);
      }

      this.spherical.setFromVector3(this.relOffset);
      this.spherical.theta += cameraPose.yaw * 2.8;
      this.spherical.phi = Math.max(0.22, Math.min(Math.PI * 0.49, this.spherical.phi + cameraPose.pitch * 1.15));
      this.spherical.radius /= Math.max(0.65, Math.min(1.55, cameraPose.zoom));
      this.relOffset.setFromSpherical(this.spherical);

      const panWorldX = cameraPose.panX * this.spherical.radius * 0.28;
      const panWorldY = cameraPose.panY * this.spherical.radius * 0.2;
      this.camera.position.copy(this.lookTarget).add(this.relOffset);
      this.camera.position.x += panWorldX;
      this.camera.position.y += panWorldY;
      this.camera.lookAt(
        this.lookTarget.x + cameraPose.panX * 1.2,
        this.lookTarget.y + cameraPose.panY * 0.8,
        this.lookTarget.z,
      );
      this.camera.rotateZ(cameraPose.roll * 0.7);

      this.renderer.render(this.scene, this.camera);

      // Restore scene's own camera pose so next frame's update() never accumulates drift
      this.camera.position.copy(this.savedPos);
      this.camera.quaternion.copy(this.savedQuat);
    } else {
      this.renderer.render(this.scene, this.camera);
    }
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
