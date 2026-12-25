import type { AudioFeatures, Canvas2DSceneInstance, CustomParamValues, FocalPoint, PaletteColors, PointerState, SceneParams } from '../types';

export class Canvas2DHost {
  public readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private instance: Canvas2DSceneInstance | null = null;
  private initialized = false;

  constructor(width = 1280, height = 720, dpr = 1) {
    this.canvas = document.createElement('canvas');
    const ctx = this.canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Canvas2D context unavailable');
    this.ctx = ctx;
    this.resize(width, height, dpr);
  }

  public resize(width: number, height: number, dpr = 1): void {
    const w = Math.max(1, Math.floor(width));
    const h = Math.max(1, Math.floor(height));
    const scale = Math.max(1, Math.min(2, dpr));
    const targetW = Math.floor(w * scale);
    const targetH = Math.floor(h * scale);
    if (this.width === w && this.height === h && this.dpr === scale && this.canvas.width === targetW && this.canvas.height === targetH) return;
    this.width = w;
    this.height = h;
    this.dpr = scale;
    this.canvas.width = targetW;
    this.canvas.height = targetH;
    this.ctx.setTransform(scale, 0, 0, scale, 0, 0);
    this.instance?.resize?.(w, h);
  }

  public setScene(factory: () => Canvas2DSceneInstance): void {
    this.disposeScene();
    this.instance = factory();
    this.initialized = false;
  }

  public clear(bg: string): void {
    this.ctx.save();
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.globalCompositeOperation = 'source-over';
    this.ctx.globalAlpha = 1;
    this.ctx.fillStyle = bg;
    this.ctx.fillRect(0, 0, this.width, this.height);
    this.ctx.restore();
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
    if (!this.instance) return;
    if (!this.initialized) {
      this.clear(palette.bg);
      this.instance.init?.(this.width, this.height);
      this.initialized = true;
    }

    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';

    // Trail fade: trail=0 clears fully; trail=0.9 leaves long phosphor trails
    const trail = Math.max(0, Math.min(0.95, params.trail));
    const fadeAlpha = 1 - trail * 0.92;
    ctx.globalAlpha = fadeAlpha;
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.globalAlpha = 1;

    this.instance.render({
      ctx,
      width: this.width,
      height: this.height,
      dpr: this.dpr,
      audio,
      params,
      palette,
      sceneTime,
      dt,
      beatTriggered,
      pointer,
      custom,
    });
    ctx.restore();
  }

  public getFocalPoint(): FocalPoint | null {
    return this.instance?.getFocalPoint?.() ?? null;
  }

  public disposeScene(): void {
    if (this.instance) {
      this.instance.dispose?.();
      this.instance = null;
    }
    this.initialized = false;
  }

  public dispose(): void {
    this.disposeScene();
  }
}
