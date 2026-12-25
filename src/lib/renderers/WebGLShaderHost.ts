import type { AudioFeatures, PaletteColors, PointerState, SceneParams } from '../types';
import { GLSL_COMMON_HEADER } from '../scenes/glslCommon';

const VERT_SHADER = `#version 300 es
precision highp float;
const vec2 POS[3] = vec2[3](
  vec2(-1.0, -1.0),
  vec2(3.0, -1.0),
  vec2(-1.0, 3.0)
);
out vec2 v_uv;
void main() {
  vec2 p = POS[gl_VertexID];
  v_uv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}
`;

const FALLBACK_FRAG = `
void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  vec3 c = palette3(uv.x + u_time * 0.1) * (0.25 + 0.5 * u_bands2.z);
  fragColor = vec4(c, 1.0);
}
`;

interface ProgramEntry {
  program: WebGLProgram;
  uniforms: Record<string, WebGLUniformLocation | null>;
}

const UNIFORM_NAMES = [
  'u_resolution', 'u_time', 'u_dt',
  'u_bands1', 'u_bands2', 'u_audio2',
  'u_params1', 'u_params2', 'u_params3',
  'u_bg', 'u_col1', 'u_col2', 'u_col3',
  'u_mouse', 'u_custom1', 'u_custom2',
  'u_audioTex',
];

export class WebGLShaderHost {
  public readonly canvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private audioTex: WebGLTexture | null = null;
  private audioTexData = new Uint8Array(128 * 2 * 4);
  private programs = new Map<string, ProgramEntry>();
  private compileErrors = new Map<string, string>();
  private activeId: string | null = null;
  private activeScale = 1.0;
  private width = 1280;
  private height = 720;
  private fallbackEntry: ProgramEntry | null = null;
  private unavailableReason: string | null = null;

  constructor(width = 1280, height = 720) {
    this.canvas = document.createElement('canvas');
    this.width = Math.max(1, Math.floor(width));
    this.height = Math.max(1, Math.floor(height));
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    this.initGL();
  }

  private initGL(): void {
    const gl = this.canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    if (!gl) {
      this.unavailableReason = 'WebGL2 context unavailable';
      return;
    }
    this.gl = gl;
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);

    // 128x2 RGBA audio texture: row 0 = spectrum, row 1 = waveform
    this.audioTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.audioTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 128, 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, this.audioTexData);

    const fb = this.compileProgram('__fallback__', FALLBACK_FRAG);
    if (fb) this.fallbackEntry = fb;
  }

  public isAvailable(): boolean {
    return this.gl !== null;
  }

  public getUnavailableReason(): string | null {
    return this.unavailableReason;
  }

  public getCompileErrors(): Map<string, string> {
    return new Map(this.compileErrors);
  }

  public clearCompileError(sceneId: string): void {
    this.compileErrors.delete(sceneId);
  }

  public resize(width: number, height: number): void {
    this.width = Math.max(1, Math.floor(width));
    this.height = Math.max(1, Math.floor(height));
    this.applyCanvasSize();
  }

  private applyCanvasSize(): void {
    const rw = Math.max(1, Math.floor(this.width * this.activeScale));
    const rh = Math.max(1, Math.floor(this.height * this.activeScale));
    if (this.canvas.width !== rw || this.canvas.height !== rh) {
      this.canvas.width = rw;
      this.canvas.height = rh;
    }
  }

  private compileShader(type: number, source: string): { shader: WebGLShader | null; error: string | null } {
    const gl = this.gl!;
    const shader = gl.createShader(type);
    if (!shader) return { shader: null, error: 'Failed to create shader object' };
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(shader) || 'Unknown shader compile error';
      gl.deleteShader(shader);
      return { shader: null, error: log };
    }
    return { shader, error: null };
  }

  private compileProgram(id: string, bodySource: string): ProgramEntry | null {
    const gl = this.gl;
    if (!gl) return null;

    const fullFrag = `${GLSL_COMMON_HEADER}\n${bodySource}`;
    const vs = this.compileShader(gl.VERTEX_SHADER, VERT_SHADER);
    if (!vs.shader) {
      this.compileErrors.set(id, `VS: ${vs.error}`);
      console.error(`[WebGLShaderHost] Vertex shader error for ${id}:`, vs.error);
      return null;
    }
    const fs = this.compileShader(gl.FRAGMENT_SHADER, fullFrag);
    if (!fs.shader) {
      gl.deleteShader(vs.shader);
      this.compileErrors.set(id, `FS: ${fs.error}`);
      console.error(`[WebGLShaderHost] Fragment shader error for ${id}:`, fs.error);
      return null;
    }

    const program = gl.createProgram()!;
    gl.attachShader(program, vs.shader);
    gl.attachShader(program, fs.shader);
    gl.linkProgram(program);
    gl.deleteShader(vs.shader);
    gl.deleteShader(fs.shader);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const log = gl.getProgramInfoLog(program) || 'Unknown link error';
      gl.deleteProgram(program);
      this.compileErrors.set(id, `LINK: ${log}`);
      console.error(`[WebGLShaderHost] Link error for ${id}:`, log);
      return null;
    }

    const uniforms: Record<string, WebGLUniformLocation | null> = {};
    for (const name of UNIFORM_NAMES) {
      uniforms[name] = gl.getUniformLocation(program, name);
    }
    this.compileErrors.delete(id);
    return { program, uniforms };
  }

  public setScene(id: string, fragmentShader: string, resolutionScale = 1.0): boolean {
    this.activeId = id;
    this.activeScale = Math.max(0.35, Math.min(1.0, resolutionScale));
    this.applyCanvasSize();
    if (!this.gl) return false;
    if (!this.programs.has(id)) {
      const entry = this.compileProgram(id, fragmentShader);
      if (entry) {
        this.programs.set(id, entry);
        return true;
      }
      return false;
    }
    return true;
  }

  public render(
    audio: AudioFeatures,
    params: SceneParams,
    palette: PaletteColors,
    sceneTime: number,
    dt: number,
    pointer: PointerState,
    customVec: Float32Array,
  ): void {
    const gl = this.gl;
    if (!gl || !this.vao || !this.audioTex) return;

    const entry = (this.activeId ? this.programs.get(this.activeId) : null) ?? this.fallbackEntry;
    if (!entry) return;

    // Update audio texture: row 0 = spectrum (0..1), row 1 = waveform (-1..1 mapped to 0..1)
    const d = this.audioTexData;
    for (let i = 0; i < 128; i++) {
      const sp = Math.max(0, Math.min(255, Math.round((audio.spectrum[i] ?? 0) * 255)));
      const i0 = i * 4;
      d[i0] = sp; d[i0 + 1] = sp; d[i0 + 2] = sp; d[i0 + 3] = 255;

      const wfRaw = audio.waveform[i * 2] ?? 0;
      const wf = Math.max(0, Math.min(255, Math.round((wfRaw * 0.5 + 0.5) * 255)));
      const i1 = (128 + i) * 4;
      d[i1] = wf; d[i1 + 1] = wf; d[i1 + 2] = wf; d[i1 + 3] = 255;
    }

    gl.bindTexture(gl.TEXTURE_2D, this.audioTex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 128, 2, gl.RGBA, gl.UNSIGNED_BYTE, d);

    this.applyCanvasSize();
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.useProgram(entry.program);
    gl.bindVertexArray(this.vao);

    const u = entry.uniforms;
    if (u.u_resolution) gl.uniform2f(u.u_resolution, this.canvas.width, this.canvas.height);
    if (u.u_time) gl.uniform1f(u.u_time, sceneTime);
    if (u.u_dt) gl.uniform1f(u.u_dt, dt);
    if (u.u_bands1) gl.uniform4f(u.u_bands1, audio.sub, audio.bass, audio.lowMid, audio.mid);
    if (u.u_bands2) gl.uniform4f(u.u_bands2, audio.highMid, audio.treble, audio.energy, audio.beatPulse);
    if (u.u_audio2) gl.uniform4f(u.u_audio2, audio.spectralCentroid, audio.spectralFlux, audio.spectralFlatness, audio.focusedEnergy);
    if (u.u_params1) gl.uniform4f(u.u_params1, params.intensity, params.speed, params.complexity, params.scale);
    if (u.u_params2) gl.uniform4f(u.u_params2, params.symmetry, params.reactivity, params.bloom, params.rotation);
    if (u.u_params3) gl.uniform4f(u.u_params3, params.trail, params.hueShift, audio.beatPhase, audio.dominantPitch);
    if (u.u_bg) gl.uniform3fv(u.u_bg, palette.bgRgb);
    if (u.u_col1) gl.uniform3fv(u.u_col1, palette.primaryRgb);
    if (u.u_col2) gl.uniform3fv(u.u_col2, palette.secondaryRgb);
    if (u.u_col3) gl.uniform3fv(u.u_col3, palette.accentRgb);
    if (u.u_mouse) gl.uniform4f(u.u_mouse, pointer.x, 1.0 - pointer.y, pointer.isDown ? 1.0 : 0.0, pointer.clickPulse);
    if (u.u_custom1) gl.uniform4f(u.u_custom1, customVec[0] || 0, customVec[1] || 0, customVec[2] || 0, customVec[3] || 0);
    if (u.u_custom2) gl.uniform4f(u.u_custom2, customVec[4] || 0, customVec[5] || 0, customVec[6] || 0, customVec[7] || 0);
    if (u.u_audioTex) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.audioTex);
      gl.uniform1i(u.u_audioTex, 0);
    }

    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  public dispose(): void {
    const gl = this.gl;
    if (!gl) return;
    for (const e of this.programs.values()) {
      gl.deleteProgram(e.program);
    }
    this.programs.clear();
    if (this.fallbackEntry) gl.deleteProgram(this.fallbackEntry.program);
    if (this.audioTex) gl.deleteTexture(this.audioTex);
    if (this.vao) gl.deleteVertexArray(this.vao);
    this.gl = null;
  }
}
