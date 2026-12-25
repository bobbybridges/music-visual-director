import type { SceneDefinition } from '../types';

const RM_HELPERS = `
  vec3 rmCameraDir(vec2 uv, vec3 ro, vec3 target, float fov) {
    vec3 f = normalize(target - ro);
    vec3 r = normalize(cross(vec3(0.0, 1.0, 0.0), f));
    vec3 u = cross(f, r);
    return normalize(f * fov + r * uv.x + u * uv.y);
  }
`;

export const CAT08_FRACTALS3D: SceneDefinition[] = [
  {
    meta: {
      id: 'frac3d-mandelbulb',
      name: '3D Raymarched Mandelbulb',
      category: 'fractals3d',
      engine: 'webgl2',
      description: 'Full 3D raymarched trigonometric Mandelbulb with orbit-trap coloring, surface normals, ambient occlusion, and pulsing power exponent.',
      tags: ['mandelbulb', '3d-fractal', 'raymarching', 'volumetric', 'epic'],
      energyRange: [0.15, 1.0],
      bestFor: ['climaxes', 'epic solos', 'fusion peak', 'headline visual'],
      defaultParams: { palette: 'cosmic-violet', bloom: 0.6 },
    },
    resolutionScale: 0.72,
    fragmentShader: `${RM_HELPERS}
      float gTrap = 0.0;
      float mapBulb(vec3 pos) {
        float power = 6.5 + sin(u_time * 0.25) * 1.6 + A_BASS * 1.8;
        vec3 z = pos;
        float dr = 1.0;
        float r = 0.0;
        float trap = 1e6;
        for (int i = 0; i < 8; i++) {
          r = length(z);
          if (r > 2.2) break;
          float theta = acos(clamp(z.z / max(r, 0.0001), -1.0, 1.0));
          float phi = atan(z.y, z.x);
          dr = pow(max(r, 0.0001), power - 1.0) * power * dr + 1.0;
          float zr = pow(max(r, 0.0001), power);
          theta *= power;
          phi *= power;
          z = zr * vec3(sin(theta) * cos(phi), sin(phi) * sin(theta), cos(theta)) + pos;
          trap = min(trap, length(z.xz));
        }
        gTrap = trap;
        return 0.5 * log(max(r, 1.0001)) * r / max(dr, 0.0001);
      }
      vec3 calcNormal(vec3 p) {
        vec2 e = vec2(0.0025, 0.0);
        return normalize(vec3(
          mapBulb(p + e.xyy) - mapBulb(p - e.xyy),
          mapBulb(p + e.yxy) - mapBulb(p - e.yxy),
          mapBulb(p + e.yyx) - mapBulb(p - e.yyx)
        ));
      }
      void main() {
        vec2 uv = fragUV() / max(0.35, P_SCALE);
        float a = u_time * 0.24 * P_ROT;
        vec3 ro = vec3(cos(a) * 2.55, sin(u_time * 0.17) * 0.7, sin(a) * 2.55);
        vec3 rd = rmCameraDir(uv, ro, vec3(0.0), 1.45);
        float t = 0.0;
        float steps = 0.0;
        for (int i = 0; i < 64; i++) {
          float d = mapBulb(ro + rd * t);
          if (d < 0.002 || t > 6.5) break;
          t += d * 0.9;
          steps += 1.0;
        }
        vec3 col = u_bg * (0.65 + 0.35 * (1.0 - length(uv)));
        if (t < 6.5) {
          vec3 p = ro + rd * t;
          vec3 n = calcNormal(p);
          vec3 l = normalize(vec3(0.6, 0.8, 0.5));
          float diff = max(dot(n, l), 0.0);
          float spec = pow(max(dot(reflect(-l, n), -rd), 0.0), 18.0);
          float ao = clamp(1.0 - steps / 64.0, 0.1, 1.0);
          vec3 base = paletteSoft(gTrap * 0.55 + u_time * 0.08 + A_CENTROID * 0.3);
          col = base * (0.18 + 0.85 * diff) * ao + u_col3 * spec * (0.55 + A_BEAT * 0.9);
        } else {
          float glow = pow(steps / 64.0, 1.6);
          col += mix(u_col1, u_col2, 0.5) * glow * (0.45 + A_ENERGY * 0.65);
        }
        fragColor = vec4(toneMap(col), 1.0);
      }
    `,
  },

  {
    meta: {
      id: 'frac3d-menger-sponge',
      name: 'Infinite Menger Sponge',
      category: 'fractals3d',
      engine: 'webgl2',
      description: 'Architectural flythrough inside an endless repeating 3D Menger Sponge fractal citadel lit with volumetric fog.',
      tags: ['menger', '3d-fractal', 'architecture', 'flythrough', 'raymarching'],
      energyRange: [0.15, 0.95],
      bestFor: ['structural solos', 'fusion', 'big band drive', 'journeys'],
      defaultParams: { palette: 'golden-brass', bloom: 0.45 },
    },
    resolutionScale: 0.72,
    fragmentShader: `${RM_HELPERS}
      float mapMenger(vec3 p) {
        vec3 q = mod(p + 1.5, 3.0) - 1.5;
        float d = sdBox(q, vec3(1.15));
        float s = 1.0;
        for (int i = 0; i < 4; i++) {
          vec3 a = mod(q * s, 2.0) - 1.0;
          s *= 3.0;
          vec3 r = abs(1.0 - 3.0 * abs(a));
          float da = max(r.x, r.y);
          float db = max(r.y, r.z);
          float dc = max(r.z, r.x);
          float c = (min(da, min(db, dc)) - 1.0) / s;
          d = max(d, c);
        }
        return d;
      }
      vec3 normM(vec3 p) {
        vec2 e = vec2(0.004, 0.0);
        return normalize(vec3(
          mapMenger(p + e.xyy) - mapMenger(p - e.xyy),
          mapMenger(p + e.yxy) - mapMenger(p - e.yxy),
          mapMenger(p + e.yyx) - mapMenger(p - e.yyx)
        ));
      }
      void main() {
        vec2 uv = fragUV() / max(0.35, P_SCALE);
        uv *= rot2D(sin(u_time * 0.25) * 0.35 + u_time * P_ROT * 0.12);
        vec3 ro = vec3(sin(u_time * 0.22) * 0.45, cos(u_time * 0.19) * 0.35, u_time * 0.85 * P_SPEED);
        vec3 rd = normalize(vec3(uv, 1.25));
        float t = 0.0;
        float st = 0.0;
        for (int i = 0; i < 64; i++) {
          float d = mapMenger(ro + rd * t);
          if (d < 0.004 || t > 14.0) break;
          t += d;
          st += 1.0;
        }
        vec3 col = u_bg;
        if (t < 14.0) {
          vec3 p = ro + rd * t;
          vec3 n = normM(p);
          float ao = 1.0 - st / 64.0;
          float lit = 0.3 + 0.7 * max(dot(n, normalize(vec3(0.4, 0.8, -0.5))), 0.0);
          col = mix(u_col1, u_col2, 0.5 + 0.5 * sin(p.z * 0.4 + A_MID * 2.0)) * lit * ao;
          col += u_col3 * pow(max(0.0, n.y), 4.0) * (0.25 + A_BEAT * 0.4);
          col = mix(col, u_bg, 1.0 - exp(-t * 0.18));
        }
        fragColor = vec4(toneMap(col), 1.0);
      }
    `,
  },

  {
    meta: {
      id: 'frac3d-apollonian-3d',
      name: '3D Apollonian Vaults',
      category: 'fractals3d',
      engine: 'webgl2',
      description: 'Soaring infinite 3D Apollonian sphere-inversion cathedral vaults glowing with harmonic rim light.',
      tags: ['apollonian', '3d-fractal', 'raymarching', 'vaults', 'sacred'],
      energyRange: [0.1, 0.95],
      bestFor: ['spiritual jazz', 'organ solo', 'epic builds', 'cathedral vibe'],
      defaultParams: { palette: 'blue-note', bloom: 0.5 },
    },
    resolutionScale: 0.72,
    fragmentShader: `${RM_HELPERS}
      float mapApol(vec3 p) {
        float scale = 1.0;
        for (int i = 0; i < 6; i++) {
          p = -1.0 + 2.0 * fract(0.5 * p + 0.5);
          float r2 = dot(p, p);
          float k = (1.18 + 0.08 * sin(u_time * 0.3) + A_BASS * 0.08) / max(r2, 0.12);
          p *= k;
          scale *= k;
        }
        return 0.25 * abs(p.y) / max(scale, 0.001);
      }
      void main() {
        vec2 uv = fragUV() / max(0.35, P_SCALE);
        uv *= rot2D(u_time * P_ROT * 0.1);
        vec3 ro = vec3(sin(u_time * 0.16) * 0.4, 0.2 + cos(u_time * 0.14) * 0.2, u_time * 0.55 * P_SPEED);
        vec3 rd = normalize(vec3(uv, 1.3));
        float t = 0.0;
        float glow = 0.0;
        float hit = 0.0;
        for (int i = 0; i < 60; i++) {
          vec3 p = ro + rd * t;
          float d = mapApol(p);
          glow += exp(-d * 35.0) * 0.035;
          if (d < 0.0025) { hit = 1.0 - float(i) / 60.0; break; }
          if (t > 8.0) break;
          t += d * 0.85;
        }
        vec3 col = u_bg * 0.5 + palette3(t * 0.25 + u_time * 0.08) * hit * (0.6 + A_ENERGY * 0.6);
        col += mix(u_col2, u_col3, A_CENTROID) * glow * (0.6 + A_BEAT * 0.7);
        col = mix(u_bg, col, exp(-t * 0.2));
        fragColor = vec4(toneMap(col), 1.0);
      }
    `,
  },

  {
    meta: {
      id: 'frac3d-sierpinski-tetra',
      name: '3D Sierpinski Tetrahedron',
      category: 'fractals3d',
      engine: 'webgl2',
      description: 'Crystalline rotating 3D Sierpinski tetrahedron fractal illuminated by dual specular stage lights.',
      tags: ['sierpinski', 'tetrahedron', '3d-fractal', 'crystal', 'raymarching'],
      energyRange: [0.1, 0.9],
      bestFor: ['trumpet solo', 'vibraphone', 'modern jazz', 'clean geometric peak'],
      defaultParams: { palette: 'arctic-aurora', bloom: 0.5 },
    },
    resolutionScale: 0.75,
    fragmentShader: `${RM_HELPERS}
      float mapTet(vec3 p) {
        p.xz *= rot2D(u_time * 0.38 * P_ROT);
        p.xy *= rot2D(u_time * 0.22);
        float scale = 2.0;
        vec3 a1 = vec3(1.0, 1.0, 1.0);
        vec3 a2 = vec3(-1.0, -1.0, 1.0);
        vec3 a3 = vec3(1.0, -1.0, -1.0);
        vec3 a4 = vec3(-1.0, 1.0, -1.0);
        float dist;
        for (int i = 0; i < 8; i++) {
          vec3 c = a1; dist = length(p - a1);
          float d = length(p - a2); if (d < dist) { c = a2; dist = d; }
          d = length(p - a3); if (d < dist) { c = a3; dist = d; }
          d = length(p - a4); if (d < dist) { c = a4; dist = d; }
          p = scale * p - c * (scale - 1.0 + A_BASS * 0.14);
        }
        return (length(p) - 1.2) * pow(scale, -8.0);
      }
      vec3 normT(vec3 p) {
        vec2 e = vec2(0.0025, 0.0);
        return normalize(vec3(
          mapTet(p + e.xyy) - mapTet(p - e.xyy),
          mapTet(p + e.yxy) - mapTet(p - e.yxy),
          mapTet(p + e.yyx) - mapTet(p - e.yyx)
        ));
      }
      void main() {
        vec2 uv = fragUV() / max(0.35, P_SCALE);
        vec3 ro = vec3(0.0, 0.3, 4.2);
        vec3 rd = rmCameraDir(uv, ro, vec3(0.0), 1.5);
        float t = 0.0, st = 0.0;
        for (int i = 0; i < 64; i++) {
          float d = mapTet(ro + rd * t);
          if (d < 0.002 || t > 9.0) break;
          t += d; st += 1.0;
        }
        vec3 col = u_bg * (0.7 + 0.3 * (1.0 - length(uv)));
        if (t < 9.0) {
          vec3 p = ro + rd * t;
          vec3 n = normT(p);
          float diff = max(dot(n, normalize(vec3(0.7, 0.9, 0.6))), 0.0);
          float rim = pow(1.0 - max(dot(n, -rd), 0.0), 3.0);
          float ao = 1.0 - st / 64.0;
          col = mix(u_col1, u_col2, diff) * (0.2 + 0.9 * diff) * ao + u_col3 * rim * (0.7 + A_BEAT * 0.8);
        } else {
          col += u_col1 * pow(st / 64.0, 1.8) * (0.4 + A_ENERGY * 0.6);
        }
        fragColor = vec4(toneMap(col), 1.0);
      }
    `,
  },

  {
    meta: {
      id: 'frac3d-mandelbox',
      name: 'Mandelbox Sci-Fi Citadel',
      category: 'fractals3d',
      engine: 'webgl2',
      description: 'Box-folded, sphere-inverted Mandelbox mega-structure glowing along intricate geometric seams.',
      tags: ['mandelbox', '3d-fractal', 'citadel', 'sci-fi', 'raymarching'],
      energyRange: [0.2, 1.0],
      bestFor: ['electric fusion', 'synth solo', 'big band peak', 'space jazz'],
      defaultParams: { palette: 'cyber-cyan', bloom: 0.55 },
    },
    resolutionScale: 0.68,
    fragmentShader: `${RM_HELPERS}
      float mapBox(vec3 pos) {
        vec3 p = pos;
        float dr = 1.0;
        float s = 2.6 + sin(u_time * 0.16) * 0.25 + A_BASS * 0.18;
        for (int i = 0; i < 8; i++) {
          p = clamp(p, -1.0, 1.0) * 2.0 - p;
          float r2 = dot(p, p);
          if (r2 < 0.25) { p *= 4.0; dr *= 4.0; }
          else if (r2 < 1.0) { p /= r2; dr /= r2; }
          p = p * s + pos;
          dr = dr * abs(s) + 1.0;
        }
        return length(p) / max(abs(dr), 0.0001);
      }
      void main() {
        vec2 uv = fragUV() / max(0.35, P_SCALE);
        float a = u_time * 0.16 * P_ROT;
        vec3 ro = vec3(cos(a) * 5.2, sin(u_time * 0.12) * 1.4, sin(a) * 5.2);
        vec3 rd = rmCameraDir(uv, ro, vec3(0.0), 1.4);
        float t = 0.0;
        float trap = 0.0;
        for (int i = 0; i < 64; i++) {
          float d = mapBox(ro + rd * t);
          if (d < 0.006 || t > 12.0) { trap = float(i) / 64.0; break; }
          t += d * 0.9;
          trap = float(i) / 64.0;
        }
        vec3 col = mix(u_bg, palette3(trap * 2.0 + u_time * 0.07), clamp(1.0 - t / 11.0, 0.0, 1.0));
        col *= (0.35 + 1.15 * (1.0 - trap));
        col += u_col3 * pow(trap, 2.2) * (0.55 + A_ENERGY * 0.85);
        fragColor = vec4(toneMap(col), 1.0);
      }
    `,
  },

  {
    meta: {
      id: 'frac3d-quaternion-julia',
      name: '4D Quaternion Julia Coral',
      category: 'fractals3d',
      engine: 'webgl2',
      description: '3D cross-section slice of a 4D Quaternion Julia set breathing organically like pearlescent ivory coral.',
      tags: ['quaternion', '4d', 'julia', '3d-fractal', 'organic'],
      energyRange: [0.1, 0.9],
      bestFor: ['dreamy solos', 'modern jazz', 'ambient fusion', 'piano'],
      defaultParams: { palette: 'velvet-crimson', bloom: 0.45 },
    },
    resolutionScale: 0.72,
    fragmentShader: `${RM_HELPERS}
      vec4 qmul(vec4 a, vec4 b) {
        return vec4(
          a.x*b.x - a.y*b.y - a.z*b.z - a.w*b.w,
          a.x*b.y + a.y*b.x + a.z*b.w - a.w*b.z,
          a.x*b.z - a.y*b.w + a.z*b.x + a.w*b.y,
          a.x*b.w + a.y*b.z - a.z*b.y + a.w*b.x
        );
      }
      float mapQ(vec3 p) {
        float t = u_time * 0.25 * P_SPEED;
        vec4 c = vec4(-0.2 + sin(t) * 0.2, 0.6 + cos(t * 0.8) * 0.14, 0.2, -0.2 + A_MID * 0.15);
        vec4 z = vec4(p, 0.0);
        float dz2 = 1.0;
        float r2 = dot(z, z);
        for (int i = 0; i < 8; i++) {
          if (r2 > 16.0) break;
          dz2 *= 4.0 * r2;
          z = qmul(z, z) + c;
          r2 = dot(z, z);
        }
        return 0.5 * sqrt(r2 / max(dz2, 0.0001)) * log(max(r2, 1.0001));
      }
      vec3 normQ(vec3 p) {
        vec2 e = vec2(0.003, 0.0);
        return normalize(vec3(
          mapQ(p + e.xyy) - mapQ(p - e.xyy),
          mapQ(p + e.yxy) - mapQ(p - e.yxy),
          mapQ(p + e.yyx) - mapQ(p - e.yyx)
        ));
      }
      void main() {
        vec2 uv = fragUV() / max(0.35, P_SCALE);
        float a = u_time * 0.22 * P_ROT;
        vec3 ro = vec3(cos(a) * 2.8, 0.5, sin(a) * 2.8);
        vec3 rd = rmCameraDir(uv, ro, vec3(0.0), 1.45);
        float t = 0.0, st = 0.0;
        for (int i = 0; i < 58; i++) {
          float d = mapQ(ro + rd * t);
          if (d < 0.003 || t > 6.5) break;
          t += d; st += 1.0;
        }
        vec3 col = u_bg * 0.65;
        if (t < 6.5) {
          vec3 p = ro + rd * t;
          vec3 n = normQ(p);
          float diff = max(dot(n, normalize(vec3(0.7, 0.9, 0.4))), 0.0);
          float fres = pow(1.0 - max(dot(n, -rd), 0.0), 2.8);
          col = mix(u_col1, u_col2, 0.5 + 0.5 * n.y) * (0.2 + 0.85 * diff) + u_col3 * fres * (0.7 + A_ENERGY * 0.6);
        } else {
          col += u_col2 * pow(st / 58.0, 2.0) * 0.45;
        }
        fragColor = vec4(toneMap(col), 1.0);
      }
    `,
  },

  {
    meta: {
      id: 'frac3d-kleinian-arches',
      name: 'Pseudo-Kleinian Arches',
      category: 'fractals3d',
      engine: 'webgl2',
      description: 'Gothic pseudo-Kleinian limit-set fractal arches receding infinitely through atmospheric light haze.',
      tags: ['kleinian', 'gothic', 'arches', '3d-fractal', 'raymarching'],
      energyRange: [0.1, 0.95],
      bestFor: ['chamber jazz', 'organ', 'sacred mood', 'cinematic builds'],
      defaultParams: { palette: 'escher-woodcut', bloom: 0.45 },
    },
    resolutionScale: 0.72,
    fragmentShader: `${RM_HELPERS}
      float mapKlein(vec3 p) {
        float scale = 1.0;
        for (int i = 0; i < 6; i++) {
          p = -1.0 + 2.0 * fract(0.5 * p + 0.5);
          p -= sign(p) * 0.04;
          float r2 = dot(p, p);
          float k = max(1.0 / max(r2, 0.05), 1.0);
          p *= k;
          scale *= k;
        }
        return (length(p.xz) - 0.16 - A_BASS * 0.05) / max(scale, 0.001);
      }
      void main() {
        vec2 uv = fragUV() / max(0.35, P_SCALE);
        vec3 ro = vec3(sin(u_time * 0.2) * 0.2, 0.1, u_time * 0.4 * P_SPEED);
        vec3 rd = normalize(vec3(uv * rot2D(u_time * P_ROT * 0.08), 1.3));
        float t = 0.0, acc = 0.0;
        for (int i = 0; i < 58; i++) {
          float d = mapKlein(ro + rd * t);
          acc += exp(-d * 32.0) * 0.03;
          if (d < 0.002 || t > 7.5) break;
          t += d * 0.75;
        }
        vec3 col = u_bg * 0.5 + mix(u_col1, u_col3, clamp(t * 0.18, 0.0, 1.0)) * acc * (0.85 + A_ENERGY * 0.65);
        col += u_col2 * (1.0 - smoothstep(0.0, 6.0, t)) * 0.18;
        fragColor = vec4(toneMap(col), 1.0);
      }
    `,
  },

  {
    meta: {
      id: 'frac3d-gyroid-cavern',
      name: 'Bioluminescent Gyroid Cavern',
      category: 'fractals3d',
      engine: 'webgl2',
      description: 'Infinite triply-periodic gyroid minimal surface tunnel drifting gracefully through glowing subterranean light.',
      tags: ['gyroid', 'minimal-surface', 'cavern', '3d-shader', 'raymarching'],
      energyRange: [0.08, 0.9],
      bestFor: ['midnight quartet', 'deep bass solo', 'ambient jazz', 'late night'],
      defaultParams: { palette: 'bioluminescent', bloom: 0.55 },
    },
    resolutionScale: 0.75,
    fragmentShader: `${RM_HELPERS}
      float gyroid(vec3 p) { return dot(sin(p), cos(p.yzx)); }
      float mapGyroid(vec3 p) {
        float g1 = abs(gyroid(p * 1.45)) - 0.12 - A_BASS * 0.04;
        float g2 = gyroid(p * 3.1 + vec3(u_time * 0.25));
        return max(g1 * 0.45, -(g2 + 1.25));
      }
      vec3 normG(vec3 p) {
        vec2 e = vec2(0.008, 0.0);
        return normalize(vec3(
          mapGyroid(p + e.xyy) - mapGyroid(p - e.xyy),
          mapGyroid(p + e.yxy) - mapGyroid(p - e.yxy),
          mapGyroid(p + e.yyx) - mapGyroid(p - e.yyx)
        ));
      }
      void main() {
        vec2 uv = fragUV() / max(0.35, P_SCALE);
        vec3 ro = vec3(sin(u_time * 0.18) * 0.4, cos(u_time * 0.15) * 0.4, u_time * 0.65 * P_SPEED);
        vec3 rd = normalize(vec3(uv * rot2D(u_time * P_ROT * 0.08), 1.35));
        float t = 0.0;
        for (int i = 0; i < 64; i++) {
          float d = mapGyroid(ro + rd * t);
          if (d < 0.005 || t > 11.0) break;
          t += d * 0.78;
        }
        vec3 col = u_bg;
        if (t < 11.0) {
          vec3 p = ro + rd * t;
          vec3 n = normG(p);
          float fres = pow(1.0 - max(dot(n, -rd), 0.0), 2.5);
          float veins = smoothstep(0.4, 0.9, abs(sin(p.z * 2.5 - u_time * 1.4)));
          vec3 base = mix(u_col1, u_col2, 0.5 + 0.5 * sin(p.x + p.y));
          col = base * (0.28 + 0.72 * fres) + u_col3 * veins * (0.25 + A_ENERGY * 0.55);
          col = mix(col, u_bg, 1.0 - exp(-t * 0.22));
        }
        fragColor = vec4(toneMap(col), 1.0);
      }
    `,
  },

  {
    meta: {
      id: 'frac3d-octahedral-kifs',
      name: 'Octahedral KIFS Chandelier',
      category: 'fractals3d',
      engine: 'webgl2',
      description: 'Mirror-folded 3D octahedral fractal chandelier spinning like faceted concert hall crystal prisms.',
      tags: ['kifs', 'octahedron', 'crystal', '3d-fractal', 'raymarching'],
      energyRange: [0.15, 0.95],
      bestFor: ['piano cascade', 'vibraphone', 'big band bridge', 'sparkle'],
      defaultParams: { palette: 'champagne-noir', bloom: 0.6 },
    },
    resolutionScale: 0.75,
    fragmentShader: `${RM_HELPERS}
      float mapKifs(vec3 p) {
        p.xz *= rot2D(u_time * 0.3 * P_ROT);
        p.xy *= rot2D(u_time * 0.19);
        float s = 1.0;
        for (int i = 0; i < 6; i++) {
          p = abs(p) - vec3(0.42 + A_MID * 0.08, 0.32, 0.38);
          p.xy *= rot2D(0.55 + u_time * 0.05);
          p.yz *= rot2D(0.42 - u_time * 0.04);
          p *= 1.18;
          s *= 1.18;
        }
        return sdOctahedron(p, 0.9) / max(s, 0.001);
      }
      void main() {
        vec2 uv = fragUV() / max(0.35, P_SCALE);
        vec3 ro = vec3(0.0, 0.0, 4.4);
        vec3 rd = rmCameraDir(uv, ro, vec3(0.0), 1.5);
        float t = 0.0, glow = 0.0;
        for (int i = 0; i < 58; i++) {
          float d = mapKifs(ro + rd * t);
          glow += exp(-abs(d) * 28.0) * 0.025;
          if (d < 0.003 || t > 9.0) break;
          t += max(d * 0.85, 0.005);
        }
        vec3 col = u_bg * 0.6 + paletteSoft(glow * 1.4 + u_time * 0.06 + A_CENTROID * 0.3) * glow * (1.2 + A_ENERGY * 1.1);
        col += u_col3 * smoothstep(9.0, 2.5, t) * 0.45 * (0.5 + A_BEAT * 0.8);
        fragColor = vec4(toneMap(col), 1.0);
      }
    `,
  },

  {
    meta: {
      id: 'frac3d-metaball-sculpture',
      name: 'Iridescent Liquid Metaballs',
      category: 'fractals3d',
      engine: 'webgl2',
      description: 'Raymarched smooth-min liquid chrome metaballs merging and dividing effortlessly to bass and drum hits.',
      tags: ['metaballs', 'liquid', 'chrome', '3d-shader', 'raymarching'],
      energyRange: [0.1, 0.9],
      bestFor: ['neo-soul jazz', 'rhodes groove', 'funky fusion', 'bassline'],
      defaultParams: { palette: 'neon-tokyo', bloom: 0.5 },
    },
    resolutionScale: 0.75,
    fragmentShader: `${RM_HELPERS}
      float mapMeta(vec3 p) {
        float t = u_time * 0.8 * P_SPEED;
        float d = sdSphere(p - vec3(sin(t) * 1.1, cos(t * 0.7) * 0.6, sin(t * 0.5) * 0.5), 0.72 + A_BASS * 0.16);
        d = smin(d, sdSphere(p - vec3(cos(t * 0.9) * 1.1, sin(t * 1.1) * 0.65, cos(t * 0.6) * 0.5), 0.62 + A_MID * 0.12), 0.7);
        d = smin(d, sdSphere(p - vec3(sin(t * 0.6 + 2.0) * 0.8, cos(t * 1.2) * 0.9, sin(t) * 0.6), 0.55 + A_TREBLE * 0.15), 0.65);
        d = smin(d, sdSphere(p - vec3(0.0, sin(t * 0.5) * 0.4, 0.0), 0.58 + A_BEAT * 0.18), 0.75);
        return d;
      }
      vec3 normMeta(vec3 p) {
        vec2 e = vec2(0.005, 0.0);
        return normalize(vec3(
          mapMeta(p + e.xyy) - mapMeta(p - e.xyy),
          mapMeta(p + e.yxy) - mapMeta(p - e.yxy),
          mapMeta(p + e.yyx) - mapMeta(p - e.yyx)
        ));
      }
      void main() {
        vec2 uv = fragUV() / max(0.35, P_SCALE);
        vec3 ro = vec3(0.0, 0.0, 4.2);
        vec3 rd = rmCameraDir(uv, ro, vec3(0.0), 1.45);
        float t = 0.0;
        for (int i = 0; i < 60; i++) {
          float d = mapMeta(ro + rd * t);
          if (d < 0.003 || t > 9.0) break;
          t += d;
        }
        vec3 col = u_bg * (0.7 + 0.3 * (1.0 - length(uv)));
        if (t < 9.0) {
          vec3 p = ro + rd * t;
          vec3 n = normMeta(p);
          vec3 r = reflect(rd, n);
          float fres = pow(1.0 - max(dot(n, -rd), 0.0), 2.4);
          vec3 irid = paletteSoft(dot(n, vec3(0.4, 0.7, 0.5)) * 0.6 + fres * 0.8 + u_time * 0.12);
          float spec = pow(max(dot(r, normalize(vec3(0.6, 0.8, 0.5))), 0.0), 24.0);
          col = irid * (0.3 + 0.85 * fres) + u_col3 * spec * (0.85 + A_BEAT * 0.7);
        }
        fragColor = vec4(toneMap(col), 1.0);
      }
    `,
  },

  {
    meta: {
      id: 'frac3d-blackhole-accretion',
      name: 'Relativistic Black Hole',
      category: 'fractals3d',
      engine: 'webgl2',
      description: 'Gravitationally bent light rays warping a blazing swirling accretion disk around a velvet event horizon.',
      tags: ['black-hole', 'space', 'accretion', 'relativity', 'epic', 'raymarching'],
      energyRange: [0.15, 1.0],
      bestFor: ['cosmic jazz', 'big band finale', 'sun-ra tribute', 'space climax'],
      defaultParams: { palette: 'solar-flare', bloom: 0.75 },
    },
    resolutionScale: 0.75,
    fragmentShader: `${RM_HELPERS}
      void main() {
        vec2 uv = fragUV() / max(0.35, P_SCALE);
        uv *= rot2D(-0.18 + sin(u_time * 0.14) * 0.06);
        float yaw = u_time * 0.08 * P_ROT;
        vec3 ro = vec3(sin(yaw) * 1.4, 2.5 + sin(u_time * 0.18) * 0.4, -18.5 * cos(yaw * 0.2));
        vec3 rd = rmCameraDir(uv, ro, vec3(0.0), 1.15);
        vec3 p = ro;
        vec3 v = rd;
        vec3 col = vec3(0.0);
        float hitHole = 0.0;
        float minR = 100.0;
        float prevY = p.y;
        float diskAlpha = 0.0;
        for (int i = 0; i < 96; i++) {
          float r = length(p);
          minR = min(minR, r);
          if (r < 1.05) { hitHole = 1.0; break; }
          if (r > 26.0) break;
          float h = clamp(r * 0.095, 0.075, 0.42);
          // Smooth gravitational deflection forming true top & bottom Einstein arcs
          vec3 acc = -p * (2.6 / max(r * r * r, 0.15));
          v = normalize(v + acc * h);
          vec3 nextP = p + v * h;
          // Exact equatorial accretion disk crossing
          if ((prevY > 0.0 && nextP.y <= 0.0) || (prevY < 0.0 && nextP.y >= 0.0)) {
            float frac = abs(prevY) / max(abs(prevY - nextP.y), 0.0001);
            vec3 hit = mix(p, nextP, frac);
            float hr = length(hit.xz);
            if (hr > 1.45 && hr < 4.7) {
              float ang = atan(hit.z, hit.x) + hr * 1.8 - u_time * (1.2 + A_ENERGY * 0.8) * P_SPEED;
              float bands = 0.55 + 0.45 * sin(hr * 8.5 - u_time * 1.6);
              float n = fbm2(vec2(ang * 1.6, hr * 2.2));
              float doppler = 0.65 + 0.55 * clamp(-hit.x / max(hr, 0.1), -1.0, 1.0);
              float radial = smoothstep(4.7, 1.75, hr) * smoothstep(1.42, 1.72, hr);
              float heat = radial * bands * (0.4 + n * 0.9) * doppler;
              vec3 dc = mix(u_col2, mix(u_col1, u_col3, smoothstep(3.4, 1.55, hr)), clamp(heat * 1.15, 0.0, 1.0));
              col += dc * heat * (1.0 - diskAlpha * 0.45) * (1.0 + A_BASS * 0.5);
              diskAlpha = min(1.0, diskAlpha + radial * 0.75);
            }
          }
          // Subtle inner volumetric glow hugging the disk plane
          if (abs(nextP.y) < 0.18 && r > 1.4 && r < 4.3) {
            float haze = smoothstep(4.3, 1.6, r) * smoothstep(0.18, 0.0, abs(nextP.y));
            col += mix(u_col2, u_col1, 0.45) * haze * 0.028 * (0.7 + A_ENERGY * 0.6);
          }
          prevY = nextP.y;
          p = nextP;
        }
        // Razor-crisp bright photon ring around the event horizon silhouette
        float photon = exp(-abs(minR - 1.38) * 14.0) * (1.0 - hitHole * 0.35);
        col += mix(u_col1, u_col3, 0.8) * photon * (0.9 + A_BEAT * 0.75);
        // Starfield warped by gravitational lens
        if (hitHole < 0.5) {
          vec2 sg = floor(v.xy * 110.0 / max(0.35, abs(v.z) + 0.35));
          float st = pow(hash21(sg), 30.0);
          col += (u_bg * 0.25 + u_col3 * st * (0.75 + A_TREBLE * 0.6)) * (1.0 - diskAlpha * 0.8);
        }
        fragColor = vec4(toneMap(col), 1.0);
      }
    `,
  },
];
