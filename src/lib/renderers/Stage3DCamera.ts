export interface CameraRigPose {
  yaw: number;   // radians around vertical Y axis
  pitch: number; // radians around horizontal X axis
  roll: number;  // radians around view Z axis
  panX: number;  // normalized lateral truck (-0.5..0.5)
  panY: number;  // normalized vertical pedestal (-0.5..0.5)
  zoom: number;  // dolly zoom multiplier (0.7..1.6)
}

export const NEUTRAL_CAMERA_POSE: CameraRigPose = {
  yaw: 0,
  pitch: 0,
  roll: 0,
  panX: 0,
  panY: 0,
  zoom: 1,
};

const VERT_SRC = `#version 300 es
precision highp float;

uniform mat4 u_mvp;
uniform float u_aspect;
uniform float u_overscan;

out vec2 v_uv;

void main() {
  // Fullscreen quad in triangle strip order
  vec2 corners[4] = vec2[4](
    vec2(-1.0, -1.0),
    vec2( 1.0, -1.0),
    vec2(-1.0,  1.0),
    vec2( 1.0,  1.0)
  );
  vec2 p = corners[gl_VertexID];
  v_uv = p * 0.5 + 0.5;
  // Flip Y so canvas texture matches screen coordinates upright
  vec3 pos = vec3(p.x * u_aspect * u_overscan, p.y * u_overscan, 0.0);
  gl_Position = u_mvp * vec4(pos, 1.0);
}
`;

const FRAG_SRC = `#version 300 es
precision highp float;

uniform sampler2D u_tex;
uniform float u_tiltDepth;

in vec2 v_uv;
out vec4 fragColor;

void main() {
  vec4 col = texture(u_tex, v_uv);
  // Subtle perspective atmospheric vignette proportional to camera tilt angle
  vec2 d = v_uv - 0.5;
  float edge = dot(d, d) * 1.45;
  float shade = 1.0 - edge * (0.08 + u_tiltDepth * 0.22);
  fragColor = vec4(col.rgb * shade, 1.0);
}
`;

function mat4Identity(): Float32Array {
  return new Float32Array([
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    0, 0, 0, 1,
  ]);
}

function mat4Multiply(a: Float32Array, b: Float32Array): Float32Array {
  const out = new Float32Array(16);
  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 4; row++) {
      out[col * 4 + row] =
        a[0 * 4 + row] * b[col * 4 + 0] +
        a[1 * 4 + row] * b[col * 4 + 1] +
        a[2 * 4 + row] * b[col * 4 + 2] +
        a[3 * 4 + row] * b[col * 4 + 3];
    }
  }
  return out;
}

function mat4Perspective(fovRad: number, aspect: number, near: number, far: number): Float32Array {
  const f = 1 / Math.tan(fovRad * 0.5);
  const nf = 1 / (near - far);
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, (2 * far * near) * nf, 0,
  ]);
}

function mat4Translate(x: number, y: number, z: number): Float32Array {
  const m = mat4Identity();
  m[12] = x;
  m[13] = y;
  m[14] = z;
  return m;
}

function mat4RotateX(rad: number): Float32Array {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return new Float32Array([
    1, 0, 0, 0,
    0, c, s, 0,
    0, -s, c, 0,
    0, 0, 0, 1,
  ]);
}

function mat4RotateY(rad: number): Float32Array {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return new Float32Array([
    c, 0, -s, 0,
    0, 1, 0, 0,
    s, 0, c, 0,
    0, 0, 0, 1,
  ]);
}

function mat4RotateZ(rad: number): Float32Array {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return new Float32Array([
    c, s, 0, 0,
    -s, c, 0, 0,
    0, 0, 1, 0,
    0, 0, 0, 1,
  ]);
}

/**
 * GPU-accelerated WebGL2 3D perspective stage projector that wraps any Canvas2D
 * or GLSL scene inside a smooth orbiting/tilting/panning 3D virtual camera.
 * Uses mirrored repeat wrap + adaptive overscan so tilted edges never cut to black.
 */
export class Stage3DCamera {
  public readonly canvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext | null = null;
  private fallbackCtx: CanvasRenderingContext2D | null = null;
  private program: WebGLProgram | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private texture: WebGLTexture | null = null;
  private uMvp: WebGLUniformLocation | null = null;
  private uAspect: WebGLUniformLocation | null = null;
  private uOverscan: WebGLUniformLocation | null = null;
  private uTiltDepth: WebGLUniformLocation | null = null;
  private width = 1280;
  private height = 720;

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
      antialias: true,
      depth: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    if (!gl) {
      this.fallbackCtx = this.canvas.getContext('2d', { alpha: false });
      return;
    }

    const compile = (type: number, src: string): WebGLShader | null => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.warn('[Stage3DCamera] Shader error:', gl.getShaderInfoLog(sh));
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      this.fallbackCtx = this.canvas.getContext('2d', { alpha: false });
      return;
    }

    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn('[Stage3DCamera] Link error:', gl.getProgramInfoLog(prog));
      gl.deleteProgram(prog);
      this.fallbackCtx = this.canvas.getContext('2d', { alpha: false });
      return;
    }

    this.gl = gl;
    this.program = prog;
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);

    this.texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);

    this.uMvp = gl.getUniformLocation(prog, 'u_mvp');
    this.uAspect = gl.getUniformLocation(prog, 'u_aspect');
    this.uOverscan = gl.getUniformLocation(prog, 'u_overscan');
    this.uTiltDepth = gl.getUniformLocation(prog, 'u_tiltDepth');
  }

  public resize(width: number, height: number): void {
    const w = Math.max(1, Math.floor(width));
    const h = Math.max(1, Math.floor(height));
    if (this.width === w && this.height === h && this.canvas.width === w && this.canvas.height === h) return;
    this.width = w;
    this.height = h;
    this.canvas.width = w;
    this.canvas.height = h;
  }

  public project(source: HTMLCanvasElement, pose: CameraRigPose): HTMLCanvasElement {
    const isNeutral =
      Math.abs(pose.yaw) < 0.001 &&
      Math.abs(pose.pitch) < 0.001 &&
      Math.abs(pose.roll) < 0.001 &&
      Math.abs(pose.panX) < 0.001 &&
      Math.abs(pose.panY) < 0.001 &&
      Math.abs(pose.zoom - 1) < 0.001;
    if (isNeutral) return source;

    const gl = this.gl;
    if (!gl || !this.program || !this.vao || !this.texture) {
      // Graceful Canvas2D affine fallback
      const ctx = this.fallbackCtx;
      if (!ctx) return source;
      const w = this.width;
      const h = this.height;
      const overscan = 1.18 + Math.abs(pose.roll) * 0.6 + Math.abs(pose.panX) * 0.35 + Math.abs(pose.panY) * 0.35;
      const sc = Math.max(1, pose.zoom) * overscan;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.translate(w * 0.5 + pose.panX * w * 0.12, h * 0.5 + pose.panY * h * 0.12);
      ctx.rotate(pose.roll);
      ctx.scale(sc, sc);
      ctx.drawImage(source, -w * 0.5, -h * 0.5, w, h);
      ctx.restore();
      return this.canvas;
    }

    const aspect = this.width / Math.max(1, this.height);
    const fov = (46 * Math.PI) / 180;
    const baseDist = 1 / Math.tan(fov * 0.5);
    const safeZoom = Math.max(0.7, Math.min(1.6, pose.zoom));
    const camDist = baseDist / safeZoom;

    // Adaptive overscan so rotating/panning in 3D space never reveals blank background edges
    const tiltAmt = Math.min(1.0, Math.hypot(pose.yaw, pose.pitch) * 1.35 + Math.abs(pose.roll) * 0.9);
    const overscan =
      1.0 +
      Math.abs(Math.sin(pose.yaw)) * 0.58 +
      Math.abs(Math.sin(pose.pitch)) * 0.56 +
      Math.abs(Math.sin(pose.roll)) * 0.42 +
      (Math.abs(pose.panX) + Math.abs(pose.panY)) * 0.48 +
      0.04;

    const proj = mat4Perspective(fov, aspect, 0.1, 40.0);
    const trans = mat4Translate(pose.panX * aspect * 0.38, pose.panY * 0.38, -camDist);
    const rot = mat4Multiply(
      mat4RotateZ(pose.roll),
      mat4Multiply(mat4RotateX(pose.pitch), mat4RotateY(pose.yaw)),
    );
    const mvp = mat4Multiply(proj, mat4Multiply(trans, rot));

    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);

    if (this.uMvp) gl.uniformMatrix4fv(this.uMvp, false, mvp);
    if (this.uAspect) gl.uniform1f(this.uAspect, aspect);
    if (this.uOverscan) gl.uniform1f(this.uOverscan, overscan);
    if (this.uTiltDepth) gl.uniform1f(this.uTiltDepth, tiltAmt);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return this.canvas;
  }

  public dispose(): void {
    const gl = this.gl;
    if (gl) {
      if (this.texture) gl.deleteTexture(this.texture);
      if (this.program) gl.deleteProgram(this.program);
      if (this.vao) gl.deleteVertexArray(this.vao);
    }
    this.texture = null;
    this.program = null;
    this.vao = null;
    this.gl = null;
  }
}
