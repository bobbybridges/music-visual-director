export const GLSL_COMMON_HEADER = `#version 300 es
precision highp float;

out vec4 fragColor;

uniform vec2 u_resolution;
uniform float u_time;
uniform float u_dt;
uniform vec4 u_bands1;   // sub, bass, lowMid, mid
uniform vec4 u_bands2;   // highMid, treble, energy, beatPulse
uniform vec4 u_audio2;   // centroid, flux, flatness, focusedEnergy
uniform vec4 u_params1;  // intensity, speed, complexity, scale
uniform vec4 u_params2;  // symmetry, reactivity, bloom, rotation
uniform vec4 u_params3;  // trail, hueShift, beatPhase, dominantPitch
uniform vec3 u_bg;
uniform vec3 u_col1;
uniform vec3 u_col2;
uniform vec3 u_col3;
uniform vec4 u_mouse;    // x, y (0..1), isDown, clickPulse
uniform vec4 u_custom1;  // custom params slots 0..3
uniform vec4 u_custom2;  // custom params slots 4..7
uniform sampler2D u_audioTex;

const float PI = 3.14159265359;
const float TAU = 6.28318530718;

#define A_SUB      u_bands1.x
#define A_BASS     u_bands1.y
#define A_LOWMID   u_bands1.z
#define A_MID      u_bands1.w
#define A_HIGHMID  u_bands2.x
#define A_TREBLE   u_bands2.y
#define A_ENERGY   u_bands2.z
#define A_BEAT     u_bands2.w
#define A_CENTROID u_audio2.x
#define A_FLUX     u_audio2.y
#define A_FLAT     u_audio2.z
#define A_FOCUS    u_audio2.w
#define P_INTENSITY  u_params1.x
#define P_SPEED      u_params1.y
#define P_COMPLEXITY u_params1.z
#define P_SCALE      u_params1.w
#define P_SYMMETRY   u_params2.x
#define P_REACT      u_params2.y
#define P_BLOOM      u_params2.z
#define P_ROT        u_params2.w
#define P_TRAIL      u_params3.x
#define P_HUE        u_params3.y
#define M_POS        u_mouse.xy
#define M_DOWN       u_mouse.z
#define M_CLICK      u_mouse.w
#define C0           u_custom1.x
#define C1           u_custom1.y
#define C2           u_custom1.z
#define C3           u_custom1.w
#define C4           u_custom2.x
#define C5           u_custom2.y
#define C6           u_custom2.z
#define C7           u_custom2.w
#define P_PHASE      u_params3.z
#define P_PITCH      u_params3.w

mat2 rot2D(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

vec3 palette3(float t) {
  float k = fract(t);
  if (k < 0.333333) {
    return mix(u_col1, u_col2, k * 3.0);
  } else if (k < 0.666666) {
    return mix(u_col2, u_col3, (k - 0.333333) * 3.0);
  }
  return mix(u_col3, u_col1, (k - 0.666666) * 3.0);
}

vec3 paletteSoft(float t) {
  float k = 0.5 + 0.5 * cos(TAU * t);
  vec3 ab = mix(u_col1, u_col2, k);
  return mix(ab, u_col3, pow(0.5 + 0.5 * sin(TAU * t * 0.5 + 0.8), 2.0));
}

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float hash31(vec3 p) {
  p = fract(p * vec3(443.897, 441.423, 437.195));
  p += dot(p, p.yzx + 19.19);
  return fract((p.x + p.y) * p.z);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float noise3(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
  float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
  float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
  float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
  float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
  float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
  float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
  float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
  return mix(
    mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
    mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y),
    f.z
  );
}

float fbm2(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 m = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 5; i++) {
    v += a * noise2(p);
    p = m * p * 2.03;
    a *= 0.5;
  }
  return v;
}

float fbm3(vec3 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise3(p);
    p *= 2.04;
    a *= 0.5;
  }
  return v;
}

float sampleSpectrum(float x) {
  return texture(u_audioTex, vec2(clamp(x, 0.0, 1.0), 0.25)).r;
}

float sampleWave(float x) {
  return texture(u_audioTex, vec2(clamp(x, 0.0, 1.0), 0.75)).r * 2.0 - 1.0;
}

float sdSphere(vec3 p, float r) {
  return length(p) - r;
}

float sdBox(vec3 p, vec3 b) {
  vec3 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
}

float sdTorus(vec3 p, vec2 t) {
  vec2 q = vec2(length(p.xz) - t.x, p.y);
  return length(q) - t.y;
}

float sdOctahedron(vec3 p, float s) {
  p = abs(p);
  return (p.x + p.y + p.z - s) * 0.57735027;
}

float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / max(k, 0.0001);
  return min(a, b) - h * h * k * 0.25;
}

vec2 fragUV() {
  return (gl_FragCoord.xy - 0.5 * u_resolution) / min(u_resolution.x, u_resolution.y);
}

vec3 toneMap(vec3 col) {
  col *= max(0.25, P_INTENSITY);
  col = col / (1.0 + col * 0.45);
  return pow(max(col, vec3(0.0)), vec3(0.95));
}
`;
