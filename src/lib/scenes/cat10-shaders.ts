import type { SceneDefinition } from '../types';

export const CAT10_SHADERS: SceneDefinition[] = [
  {
    meta: {
      id: 'shd-plasma-interference',
      name: 'Harmonic Plasma Waves',
      category: 'shaders',
      engine: 'webgl2',
      description: 'Silky multi-frequency sinusoidal interference plasma sweeping seamlessly across the concert canvas.',
      tags: ['plasma', 'waves', 'interference', 'shader', 'psychedelic'],
      energyRange: [0.1, 0.95],
      bestFor: ['groove bed', 'organ solo', 'psychedelic jazz', 'transitions'],
      defaultParams: { palette: 'neon-tokyo', bloom: 0.45 },
    },
    fragmentShader: `
      void main() {
        vec2 uv = fragUV() * (3.2 / max(0.3, P_SCALE));
        float t = u_time * 0.6 * P_SPEED;
        float v = 0.0;
        v += sin(uv.x * 2.2 + t);
        v += sin((uv.y * 2.4 + t) * 0.8);
        v += sin((uv.x + uv.y + t) * 0.9);
        vec2 c = uv + vec2(sin(t * 0.5), cos(t * 0.4));
        v += sin(length(c) * (3.5 + A_BASS * 2.0) - t * 1.6);
        vec3 col = paletteSoft(v * 0.25 + u_time * 0.08 + A_CENTROID * 0.2);
        col *= (0.4 + 0.65 * (0.5 + 0.5 * sin(v * 1.6)) + A_ENERGY * 0.4);
        fragColor = vec4(toneMap(col), 1.0);
      }
    `,
  },

  {
    meta: {
      id: 'shd-voronoi-caustics',
      name: 'Underwater Voronoi Caustics',
      category: 'shaders',
      engine: 'webgl2',
      description: 'Refracted sunlight caustics shimmering continuously across deep turquoise acoustic water.',
      tags: ['caustics', 'water', 'voronoi', 'shader', 'ambient'],
      energyRange: [0.05, 0.8],
      bestFor: ['bossa nova', 'ballads', 'cool jazz', 'flute solo'],
      defaultParams: { palette: 'deep-ocean', bloom: 0.5 },
    },
    fragmentShader: `
      float voronoiCaustic(vec2 p) {
        vec2 n = floor(p);
        vec2 f = fract(p);
        float md = 8.0;
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = vec2(hash21(n + g), hash21(n + g + vec2(17.1, 31.7)));
            o = 0.5 + 0.45 * sin(u_time * 0.75 * P_SPEED + TAU * o);
            float d = length(g + o - f);
            md = min(md, d);
          }
        }
        return md;
      }
      void main() {
        vec2 uv = fragUV() * (4.0 / max(0.3, P_SCALE));
        float c1 = voronoiCaustic(uv + vec2(u_time * 0.1, 0.0));
        float c2 = voronoiCaustic(uv * 1.3 - vec2(0.0, u_time * 0.08) + A_MID * 0.25);
        float web = pow(clamp(c1 * c2 * 2.1, 0.0, 1.0), 1.8);
        vec3 col = mix(u_bg, u_col1, clamp(c1, 0.0, 1.0) * 0.55);
        col += mix(u_col2, u_col3, web) * web * (1.1 + A_ENERGY * 0.8);
        fragColor = vec4(toneMap(col), 1.0);
      }
    `,
  },

  {
    meta: {
      id: 'shd-nebula-volumetric',
      name: 'Cosmic Volumetric Nebula',
      category: 'shaders',
      engine: 'webgl2',
      description: 'Multi-layered glowing interstellar gas clouds drifting serenely past sparkling distant star clusters.',
      tags: ['nebula', 'space', 'cosmic', 'clouds', 'shader'],
      energyRange: [0.05, 0.9],
      bestFor: ['space jazz', 'ambient intros', 'outros', 'slow builds'],
      defaultParams: { palette: 'cosmic-violet', bloom: 0.6 },
    },
    fragmentShader: `
      void main() {
        vec2 uv = fragUV() / max(0.3, P_SCALE);
        float t = u_time * 0.12 * P_SPEED;
        float n1 = fbm2(uv * 2.2 + vec2(t, -t * 0.6));
        float n2 = fbm2(uv * 3.8 + vec2(-t * 0.8, n1 * 1.6));
        float cloud = smoothstep(0.22, 0.88, n1 * 0.6 + n2 * 0.6);
        vec3 col = u_bg * 0.5;
        col += mix(u_col1, u_col2, n2) * cloud * (0.65 + A_ENERGY * 0.7);
        col += u_col3 * pow(cloud, 3.0) * (0.5 + A_BEAT * 0.6);
        vec2 sg = floor(gl_FragCoord.xy / 3.0);
        float star = pow(hash21(sg), 38.0) * (0.6 + 0.4 * sin(u_time * 2.8 + sg.x));
        col += u_col3 * star * (0.7 + A_TREBLE * 0.9);
        fragColor = vec4(toneMap(col), 1.0);
      }
    `,
  },

  {
    meta: {
      id: 'shd-tunnel-warp',
      name: 'Hyperspace Wormhole Warp',
      category: 'shaders',
      engine: 'webgl2',
      description: 'High-speed polar light streaks racing past the viewer inside a glowing hyperspace wormhole.',
      tags: ['wormhole', 'warp', 'tunnel', 'speed', 'shader'],
      energyRange: [0.25, 1.0],
      bestFor: ['climaxes', 'big band shout chorus', 'fast fusion', 'transitions'],
      defaultParams: { palette: 'cyber-cyan', bloom: 0.65 },
    },
    fragmentShader: `
      void main() {
        vec2 uv = fragUV() / max(0.3, P_SCALE);
        float r = max(length(uv), 0.015);
        float a = atan(uv.y, uv.x) + u_time * 0.25 * P_ROT;
        float z = 0.65 / r - u_time * (1.2 + A_ENERGY * 0.8) * P_SPEED;
        float bands = sin(a * (10.0 + floor(P_SYMMETRY * 10.0)) + z * 0.35);
        float streaks = pow(0.5 + 0.5 * sin(z * 6.0 + bands * 2.0), 4.0);
        float edge = smoothstep(0.02, 0.28, r);
        vec3 col = u_bg * 0.4 + palette3(z * 0.08 + a / TAU) * streaks * edge * (0.7 + A_ENERGY * 0.9);
        col += u_col3 * exp(-r * 6.5) * (0.55 + A_BEAT * 0.9);
        fragColor = vec4(toneMap(col), 1.0);
      }
    `,
  },

  {
    meta: {
      id: 'shd-iridescent-silk',
      name: 'Thin-Film Iridescent Silk',
      category: 'shaders',
      engine: 'webgl2',
      description: 'Luminous soap-bubble thin-film interference contours billowing effortlessly like liquid satin curtains.',
      tags: ['iridescent', 'silk', 'soap-bubble', 'smooth', 'shader'],
      energyRange: [0.05, 0.85],
      bestFor: ['smooth jazz', 'vocal ballads', 'lounge vibe', 'rhodes'],
      defaultParams: { palette: 'arctic-aurora', bloom: 0.4 },
    },
    fragmentShader: `
      void main() {
        vec2 uv = fragUV() * (2.6 / max(0.3, P_SCALE));
        float t = u_time * 0.35 * P_SPEED;
        for (int i = 1; i < 6; i++) {
          float fi = float(i);
          uv.x += (0.45 / fi) * sin(fi * 1.9 * uv.y + t + A_BASS * 0.5);
          uv.y += (0.45 / fi) * cos(fi * 1.7 * uv.x - t * 0.8 + A_MID * 0.5);
        }
        float band = 0.5 + 0.5 * sin(uv.x + uv.y);
        vec3 col = paletteSoft(band * 0.8 + u_time * 0.08 + A_CENTROID * 0.25);
        col *= 0.32 + 0.85 * pow(band, 1.3);
        fragColor = vec4(toneMap(col), 1.0);
      }
    `,
  },

  {
    meta: {
      id: 'shd-chromatic-prism',
      name: 'Chromatic Glass Prism Beams',
      category: 'shaders',
      engine: 'webgl2',
      description: 'Spectral light beams split through rotating glass dispersion planes glowing across a dark stage.',
      tags: ['prism', 'chromatic', 'beams', 'glass', 'shader'],
      energyRange: [0.1, 0.9],
      bestFor: ['modern jazz', 'piano trio', 'clean stage', 'spotlight moments'],
      defaultParams: { palette: 'acid-prism', bloom: 0.55 },
    },
    fragmentShader: `
      void main() {
        vec2 uv = fragUV() / max(0.3, P_SCALE);
        uv *= rot2D(u_time * 0.14 * P_ROT);
        vec3 col = u_bg * 0.55;
        for (int i = 0; i < 5; i++) {
          float fi = float(i);
          vec2 p = uv * rot2D(fi * 0.6283 + sin(u_time * 0.3 + fi) * 0.18);
          float shift = (fi - 2.0) * 0.06 * (1.0 + A_MID * 1.2);
          float beam = exp(-abs(p.y + shift) * (12.0 - A_BASS * 4.0));
          float pulse = 0.6 + 0.4 * sin(p.x * 4.0 - u_time * 1.6 + fi);
          col += palette3(fi * 0.2 + u_time * 0.06) * beam * pulse * (0.35 + A_ENERGY * 0.55);
        }
        fragColor = vec4(toneMap(col), 1.0);
      }
    `,
  },

  {
    meta: {
      id: 'shd-starfield-warp',
      name: 'Parallax Deep Starfield',
      category: 'shaders',
      engine: 'webgl2',
      description: 'Multi-layer parallax flight through sparkling star clusters drifting peacefully into infinity.',
      tags: ['stars', 'starfield', 'parallax', 'space', 'minimal', 'shader'],
      energyRange: [0.02, 0.85],
      bestFor: ['quiet intros', 'ballads', 'outros', 'ambient jazz'],
      defaultParams: { palette: 'midnight-jazz', bloom: 0.55 },
    },
    fragmentShader: `
      float starLayer(vec2 uv) {
        vec2 gv = fract(uv) - 0.5;
        vec2 id = floor(uv);
        float c = 0.0;
        for (int y = -1; y <= 1; y++) {
          for (int x = -1; x <= 1; x++) {
            vec2 offs = vec2(float(x), float(y));
            float n = hash21(id + offs);
            float sz = fract(n * 345.32);
            vec2 p = offs + vec2(n, fract(n * 34.0)) - 0.5;
            float d = length(gv - p);
            float m = 0.015 / max(d, 0.002);
            m *= smoothstep(0.95, 0.15, d);
            c += m * sz * (0.6 + 0.4 * sin(u_time * 3.0 + n * TAU));
          }
        }
        return c;
      }
      void main() {
        vec2 uv = fragUV() / max(0.35, P_SCALE);
        uv *= rot2D(u_time * 0.04 * P_ROT);
        vec3 col = u_bg * 0.6;
        for (int i = 0; i < 4; i++) {
          float fi = float(i);
          float depth = fract(fi * 0.25 + u_time * 0.08 * P_SPEED);
          float sc = mix(12.0, 1.2, depth);
          float fade = smoothstep(0.0, 0.2, depth) * smoothstep(1.0, 0.8, depth);
          vec3 scCol = mix(u_col1, u_col3, fi / 3.0);
          col += scCol * starLayer(uv * sc + fi * 12.7) * fade * (0.55 + A_TREBLE * 0.8);
        }
        fragColor = vec4(toneMap(col), 1.0);
      }
    `,
  },

  {
    meta: {
      id: 'shd-lava-lamp',
      name: 'Retro Thermal Lava Lamp',
      category: 'shaders',
      engine: 'webgl2',
      description: 'Warm nostalgic 1960s molten wax blobs rising and merging softly inside a glowing lounge lamp.',
      tags: ['lava-lamp', 'retro', 'warm', 'lounge', 'blobs', 'shader'],
      energyRange: [0.05, 0.8],
      bestFor: ['soul jazz', 'organ trio', 'cocktail lounge', 'warm ballad'],
      defaultParams: { palette: 'velvet-crimson', bloom: 0.5 },
    },
    fragmentShader: `
      void main() {
        vec2 uv = fragUV() / max(0.3, P_SCALE);
        float t = u_time * 0.45 * P_SPEED;
        float field = 0.0;
        for (int i = 0; i < 7; i++) {
          float fi = float(i);
          vec2 pos = vec2(
            sin(t * (0.55 + fi * 0.11) + fi * 2.1) * 0.42,
            cos(t * (0.38 + fi * 0.09) + fi * 1.3) * 0.52
          );
          float r = 0.16 + 0.05 * sin(fi * 3.0 + t) + A_BASS * 0.04;
          field += (r * r) / max(dot(uv - pos, uv - pos), 0.008);
        }
        float blob = smoothstep(0.95, 1.35, field);
        vec3 inner = mix(u_col2, u_col3, clamp((field - 1.0) * 0.45, 0.0, 1.0));
        vec3 col = mix(u_bg, mix(u_col1, inner, smoothstep(0.95, 2.2, field)), blob);
        col += u_col1 * exp(-abs(field - 1.0) * 3.0) * 0.25 * (0.5 + A_ENERGY);
        fragColor = vec4(toneMap(col), 1.0);
      }
    `,
  },

  {
    meta: {
      id: 'shd-kaleido-tunnel',
      name: 'Mirrored Kaleidoscope Chamber',
      category: 'shaders',
      engine: 'webgl2',
      description: 'Infinite N-sided mirror chamber folding live spectral rings into crystalline kaleidoscope symmetry.',
      tags: ['kaleidoscope', 'mirror', 'chamber', 'symmetry', 'shader'],
      energyRange: [0.15, 0.95],
      bestFor: ['fusion', 'drum break', 'psychedelic solo', 'festival'],
      defaultParams: { palette: 'acid-prism', bloom: 0.5 },
    },
    fragmentShader: `
      void main() {
        vec2 uv = fragUV() / max(0.3, P_SCALE);
        float n = 4.0 + floor(P_SYMMETRY * 6.0) * 2.0;
        float a = atan(uv.y, uv.x) + u_time * 0.2 * P_ROT;
        float sector = TAU / n;
        a = abs(mod(a, sector) - sector * 0.5);
        float r = length(uv);
        vec2 p = vec2(cos(a), sin(a)) * r;
        float sp = sampleSpectrum(clamp(r * 0.7, 0.0, 1.0));
        float wave = sin(p.x * 16.0 - u_time * 2.2 * P_SPEED + sp * 4.0) * cos(p.y * 16.0 + u_time * 1.4);
        float lines = smoothstep(0.18, 0.02, abs(wave));
        vec3 col = u_bg * 0.45 + palette3(r * 1.4 - u_time * 0.12 + sp * 0.5) * lines * (0.65 + A_ENERGY * 0.85);
        col += u_col3 * exp(-r * 5.0) * (0.3 + A_BEAT * 0.7);
        fragColor = vec4(toneMap(col), 1.0);
      }
    `,
  },

  {
    meta: {
      id: 'shd-ferrofluid-spikes',
      name: 'Metallic Ferrofluid Spikes',
      category: 'shaders',
      engine: 'webgl2',
      description: 'Magnetic liquid-metal ferrofluid surface erupting into crisp glossy geometric crests with the bass.',
      tags: ['ferrofluid', 'metallic', 'magnetic', 'bass', 'shader'],
      energyRange: [0.15, 0.95],
      bestFor: ['bass solo', 'heavy groove', 'modern jazz-hop', 'synth bass'],
      defaultParams: { palette: 'monochrome-ink', bloom: 0.5 },
    },
    fragmentShader: `
      void main() {
        vec2 uv = fragUV() / max(0.3, P_SCALE);
        float r = length(uv);
        float a = atan(uv.y, uv.x);
        float spikes = abs(sin(a * (7.0 + floor(P_SYMMETRY * 7.0)) + u_time * 0.6 * P_ROT))
                     * abs(cos(r * 10.0 - u_time * 1.8 * P_SPEED));
        float h = spikes * (0.38 + A_BASS * 0.85);
        float ridge = smoothstep(0.12, 0.0, abs(r - 0.35 - h * 0.25));
        float spec = pow(clamp(spikes, 0.0, 1.0), 4.0) * (0.5 + 0.5 * sin(r * 22.0 - u_time * 3.0));
        vec3 col = u_bg * 0.5 + mix(u_col1, u_col3, spec) * (ridge + spec * 0.55) * (0.55 + A_ENERGY * 0.85);
        col += u_col2 * smoothstep(0.45, 0.1, r) * (0.25 + A_BEAT * 0.5);
        fragColor = vec4(toneMap(col), 1.0);
      }
    `,
  },

  {
    meta: {
      id: 'shd-synth-horizon',
      name: 'Dual-Sun Liquid Horizon',
      category: 'shaders',
      engine: 'webgl2',
      description: 'Warm nostalgic retro sun setting over a shimmering liquid perspective grid ocean.',
      tags: ['horizon', 'sun', 'retro', 'ocean', 'synthwave', 'shader'],
      energyRange: [0.1, 0.9],
      bestFor: ['sunset set', 'encore', 'fusion ballad', 'outro'],
      defaultParams: { palette: 'solar-flare', bloom: 0.65 },
    },
    fragmentShader: `
      void main() {
        vec2 uv = gl_FragCoord.xy / u_resolution;
        float aspect = u_resolution.x / max(u_resolution.y, 1.0);
        vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.44);
        vec3 col = mix(u_bg, u_col2 * 0.42, smoothstep(0.55, 0.0, abs(p.y)));
        if (p.y >= 0.0) {
          // Retro sliced sun
          float d = length(p - vec2(0.0, 0.14));
          float sun = smoothstep(0.24, 0.232, d);
          float stripes = smoothstep(-0.15, 0.15, sin(p.y * 95.0 - u_time * 2.0));
          float cut = mix(1.0, stripes, smoothstep(0.22, 0.04, p.y));
          vec3 sc = mix(u_col1, u_col3, clamp(p.y * 3.5, 0.0, 1.0));
          col += sc * sun * cut * (0.9 + A_ENERGY * 0.4);
          col += u_col2 * exp(-d * 5.0) * 0.55;
        } else {
          // Perspective water grid reflection
          float py = max(-p.y, 0.008);
          float z = 0.24 / py;
          float x = p.x * z;
          float grid = smoothstep(0.92, 0.99, abs(sin((z - u_time * 2.2 * P_SPEED) * 3.2)))
                     + smoothstep(0.93, 0.99, abs(sin(x * 3.0)));
          float refl = exp(-abs(p.x) * 4.5) * (0.5 + 0.5 * sin(z * 14.0 - u_time * 4.0));
          col += u_col1 * grid * smoothstep(0.0, 0.12, py) * (0.55 + A_BASS * 0.65);
          col += u_col3 * refl * 0.48 * (0.6 + A_MID * 0.5);
        }
        fragColor = vec4(toneMap(col), 1.0);
      }
    `,
  },
];
