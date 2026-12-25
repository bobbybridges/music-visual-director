import type { SceneDefinition } from '../types';
import { mulberry32 } from './helpers2d';

export const CAT09_THREE3D: SceneDefinition[] = [
  {
    meta: {
      id: '3d-terrain-wireframe',
      name: '3D Audio Terrain Range',
      category: 'three3d',
      engine: 'three3d',
      description: 'Endless scrolling 3D mountain wireframe landscape carved smoothly in real time by spectrum ripples.',
      tags: ['three3d', 'terrain', 'wireframe', 'horizon', 'landscape'],
      energyRange: [0.1, 0.95],
      bestFor: ['fusion groove', 'road-trip vibe', 'synth jazz', 'big builds'],
      defaultParams: { palette: 'cyber-cyan', bloom: 0.5 },
    },
    create3D: () => {
      let mesh: import('three').Mesh;
      let geo: import('three').PlaneGeometry;
      return {
        init({ THREE, scene, camera, palette }) {
          camera.position.set(0, 6.2, 13);
          camera.lookAt(0, 0.5, -8);
          geo = new THREE.PlaneGeometry(42, 42, 48, 48);
          geo.rotateX(-Math.PI / 2);
          const mat = new THREE.MeshBasicMaterial({ color: palette.primary, wireframe: true });
          mesh = new THREE.Mesh(geo, mat);
          scene.add(mesh);
          scene.fog = new THREE.FogExp2(palette.bg, 0.045);
        },
        update({ THREE, scene, audio, params, palette, sceneTime }) {
          (scene.fog as import('three').FogExp2).color.set(palette.bg);
          (mesh.material as import('three').MeshBasicMaterial).color.set(palette.primary);
          const pos = geo.attributes.position as import('three').BufferAttribute;
          const scroll = sceneTime * 3.8 * params.speed;
          for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const z = pos.getZ(i);
            const bin = Math.min(110, Math.floor((Math.abs(x) / 21) * 90));
            const sp = audio.spectrum[bin] ?? 0;
            const ridge = Math.sin(x * 0.35) * Math.cos((z - scroll) * 0.28) * 1.4;
            const valley = Math.pow(Math.min(1, Math.abs(x) / 11), 1.6);
            const y = (ridge + sp * 6.5 * params.intensity) * (0.25 + valley * 1.2) * params.scale;
            pos.setY(i, y);
          }
          pos.needsUpdate = true;
        },
      };
    },
  },

  {
    meta: {
      id: '3d-torus-knot-morph',
      name: 'Harmonic Torus Knot',
      category: 'three3d',
      engine: 'three3d',
      description: 'Sculptural iridescent 3D torus knot glowing under warm brass rim lights and pulsing with audio energy.',
      tags: ['three3d', 'torus-knot', 'sculpture', 'iridescent', 'metallic'],
      energyRange: [0.1, 0.9],
      bestFor: ['trumpet solo', 'elegant stage', 'modern quartet', 'ballads'],
      defaultParams: { palette: 'golden-brass', bloom: 0.55 },
    },
    create3D: () => {
      let mesh: import('three').Mesh;
      let wire: import('three').LineSegments;
      let light1: import('three').PointLight;
      let light2: import('three').PointLight;
      return {
        init({ THREE, scene, camera, palette }) {
          camera.position.set(0, 0.5, 9.5);
          const geo = new THREE.TorusKnotGeometry(2.2, 0.65, 160, 24, 3, 5);
          const mat = new THREE.MeshStandardMaterial({
            color: palette.primary,
            metalness: 0.72,
            roughness: 0.24,
            emissive: palette.secondary,
            emissiveIntensity: 0.18,
          });
          mesh = new THREE.Mesh(geo, mat);
          const wgeo = new THREE.WireframeGeometry(geo);
          wire = new THREE.LineSegments(wgeo, new THREE.LineBasicMaterial({ color: palette.accent, transparent: true, opacity: 0.22 }));
          mesh.add(wire);
          scene.add(mesh);

          scene.add(new THREE.AmbientLight(0xffffff, 0.35));
          light1 = new THREE.PointLight(palette.accent, 65, 40);
          light1.position.set(6, 5, 6);
          light2 = new THREE.PointLight(palette.primary, 55, 40);
          light2.position.set(-6, -4, 5);
          scene.add(light1, light2);
        },
        update({ audio, params, palette, sceneTime }) {
          const mat = mesh.material as import('three').MeshStandardMaterial;
          mat.color.set(palette.primary);
          mat.emissive.set(palette.secondary);
          mat.emissiveIntensity = 0.12 + audio.energy * 0.55;
          light1.color.set(palette.accent);
          light2.color.set(palette.primary);
          (wire.material as import('three').LineBasicMaterial).color.set(palette.accent);
          const sc = (0.88 + audio.beatPulse * 0.18 + audio.bass * 0.14) * params.scale;
          mesh.scale.set(sc, sc, sc);
          mesh.rotation.x = sceneTime * 0.35 * params.speed;
          mesh.rotation.y = sceneTime * 0.52 * params.rotation;
        },
      };
    },
  },

  {
    meta: {
      id: '3d-particle-galaxy',
      name: '15K Spiral Star Galaxy',
      category: 'three3d',
      engine: 'three3d',
      description: 'Fifteen thousand glowing star particles arranged into a swirling cosmic barred spiral galaxy.',
      tags: ['three3d', 'galaxy', 'particles', 'stars', 'cosmic', 'space'],
      energyRange: [0.05, 0.95],
      bestFor: ['space jazz', 'epic build', 'quartet climax', 'outros'],
      defaultParams: { palette: 'cosmic-violet', bloom: 0.65 },
    },
    create3D: () => {
      let points: import('three').Points;
      const COUNT = 12000;
      return {
        init({ THREE, scene, camera, palette }) {
          camera.position.set(0, 7.5, 13.5);
          camera.lookAt(0, 0, 0);
          const positions = new Float32Array(COUNT * 3);
          const colors = new Float32Array(COUNT * 3);
          const rand = mulberry32(2026);
          const c1 = new THREE.Color(palette.primary);
          const c2 = new THREE.Color(palette.accent);
          const arms = 4;
          for (let i = 0; i < COUNT; i++) {
            const r = Math.pow(rand(), 1.35) * 14;
            const armAngle = ((i % arms) / arms) * Math.PI * 2;
            const swirl = r * 0.55;
            const spread = (rand() - 0.5) * (0.4 + r * 0.18);
            positions[i * 3] = Math.cos(armAngle + swirl) * r + spread;
            positions[i * 3 + 1] = (rand() - 0.5) * (1.2 / (1 + r * 0.25));
            positions[i * 3 + 2] = Math.sin(armAngle + swirl) * r + spread;
            const mixed = c2.clone().lerp(c1, Math.min(1, r / 12));
            colors[i * 3] = mixed.r;
            colors[i * 3 + 1] = mixed.g;
            colors[i * 3 + 2] = mixed.b;
          }
          const geo = new THREE.BufferGeometry();
          geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
          geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
          const mat = new THREE.PointsMaterial({
            size: 0.11,
            vertexColors: true,
            transparent: true,
            opacity: 0.88,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          });
          points = new THREE.Points(geo, mat);
          scene.add(points);
        },
        update({ audio, params, sceneTime }) {
          points.rotation.y = sceneTime * 0.16 * (0.5 + params.rotation);
          points.rotation.z = Math.sin(sceneTime * 0.1) * 0.12;
          const sc = (0.85 + audio.bass * 0.25) * params.scale;
          points.scale.set(sc, sc, sc);
          (points.material as import('three').PointsMaterial).size = 0.08 + audio.treble * 0.11 + audio.beatPulse * 0.05;
        },
      };
    },
  },

  {
    meta: {
      id: '3d-polyhedron-shatter',
      name: 'Exploding Icosahedron Core',
      category: 'three3d',
      engine: 'three3d',
      description: 'Faceted low-poly crystal core floating over an inner energy sphere, pulsing outward with drum hits.',
      tags: ['three3d', 'icosahedron', 'crystal', 'geometric', 'core'],
      energyRange: [0.1, 0.95],
      bestFor: ['drum breaks', 'hard bop', 'energetic swing', 'brass hits'],
      defaultParams: { palette: 'velvet-crimson', bloom: 0.6 },
    },
    create3D: () => {
      let outer: import('three').Mesh;
      let inner: import('three').Mesh;
      let basePos: Float32Array;
      let light: import('three').PointLight;
      return {
        init({ THREE, scene, camera, palette }) {
          camera.position.set(0, 0, 8.5);
          const geo = new THREE.IcosahedronGeometry(2.4, 1);
          basePos = new Float32Array((geo.attributes.position as import('three').BufferAttribute).array);
          const mat = new THREE.MeshStandardMaterial({
            color: palette.primary,
            flatShading: true,
            metalness: 0.6,
            roughness: 0.25,
            wireframe: false,
          });
          outer = new THREE.Mesh(geo, mat);
          const wgeo = new THREE.WireframeGeometry(geo);
          outer.add(new THREE.LineSegments(wgeo, new THREE.LineBasicMaterial({ color: palette.accent, transparent: true, opacity: 0.5 })));
          inner = new THREE.Mesh(
            new THREE.IcosahedronGeometry(1.1, 2),
            new THREE.MeshBasicMaterial({ color: palette.accent, wireframe: true }),
          );
          scene.add(outer, inner);
          scene.add(new THREE.AmbientLight(0xffffff, 0.45));
          light = new THREE.PointLight(palette.secondary, 65, 35);
          light.position.set(5, 4, 6);
          scene.add(light);
        },
        update({ audio, params, palette, sceneTime }) {
          (outer.material as import('three').MeshStandardMaterial).color.set(palette.primary);
          (inner.material as import('three').MeshBasicMaterial).color.set(palette.accent);
          light.color.set(palette.secondary);
          const pos = outer.geometry.attributes.position as import('three').BufferAttribute;
          const explode = 1 + audio.beatPulse * 0.38 + audio.bass * 0.25;
          for (let i = 0; i < pos.count; i++) {
            const x = basePos[i * 3], y = basePos[i * 3 + 1], z = basePos[i * 3 + 2];
            const n = 1 + 0.14 * Math.sin(x * 2 + sceneTime * 3.0) * audio.mid;
            pos.setXYZ(i, x * explode * n, y * explode * n, z * explode * n);
          }
          pos.needsUpdate = true;
          outer.rotation.x = sceneTime * 0.3;
          outer.rotation.y = sceneTime * 0.45 * params.rotation;
          inner.rotation.y = -sceneTime * 0.8;
          outer.scale.setScalar(params.scale);
        },
      };
    },
  },

  {
    meta: {
      id: '3d-cube-monolith',
      name: '3D Equalizer Monolith Grid',
      category: 'three3d',
      engine: 'three3d',
      description: 'Instanced 14x14 matrix of brutalist 3D monolith columns rising and falling in crisp acoustic waves.',
      tags: ['three3d', 'monoliths', 'matrix', 'equalizer', 'architecture'],
      energyRange: [0.15, 1.0],
      bestFor: ['big band groove', 'fusion', 'funk', 'percussion showcase'],
      defaultParams: { palette: 'neon-tokyo', bloom: 0.5 },
    },
    create3D: () => {
      let inst: import('three').InstancedMesh;
      const N = 12;
      let dummy: import('three').Object3D;
      let light: import('three').PointLight;
      return {
        init({ THREE, scene, camera, palette }) {
          camera.position.set(11, 10, 12);
          camera.lookAt(0, 1.2, 0);
          const geo = new THREE.BoxGeometry(0.76, 1, 0.76);
          const mat = new THREE.MeshStandardMaterial({
            color: palette.primary,
            metalness: 0.45,
            roughness: 0.3,
          });
          inst = new THREE.InstancedMesh(geo, mat, N * N);
          dummy = new THREE.Object3D();
          scene.add(inst);
          scene.add(new THREE.AmbientLight(0xffffff, 0.4));
          light = new THREE.PointLight(palette.accent, 110, 50);
          light.position.set(0, 14, 6);
          scene.add(light);
          scene.fog = new THREE.FogExp2(palette.bg, 0.032);
        },
        update({ audio, params, palette, sceneTime }) {
          (inst.material as import('three').MeshStandardMaterial).color.set(palette.primary);
          light.color.set(palette.accent);
          const camA = sceneTime * 0.14 * params.rotation;
          let idx = 0;
          for (let z = 0; z < N; z++) {
            for (let x = 0; x < N; x++) {
              const px = (x - N / 2 + 0.5) * 1.1;
              const pz = (z - N / 2 + 0.5) * 1.1;
              const d = Math.hypot(px, pz) / 8;
              const sp = audio.spectrum[Math.min(115, Math.floor(d * 95))] ?? 0;
              const h = (0.4 + sp * 7.2 * params.intensity + 0.6 * Math.sin(d * 6 - sceneTime * 2.5)) * params.scale;
              dummy.position.set(px, Math.max(0.2, h) * 0.5, pz);
              dummy.scale.set(1, Math.max(0.2, h), 1);
              dummy.rotation.y = Math.sin(camA) * 0.05;
              dummy.updateMatrix();
              inst.setMatrixAt(idx++, dummy.matrix);
            }
          }
          inst.instanceMatrix.needsUpdate = true;
          inst.rotation.y = sceneTime * 0.16 * params.rotation;
        },
      };
    },
  },

  {
    meta: {
      id: '3d-ribbon-vortex',
      name: '3D Orbiting Silk Ribbons',
      category: 'three3d',
      engine: 'three3d',
      description: 'Intertwining curved 3D luminous tubes orbiting gracefully around a pulsating core.',
      tags: ['three3d', 'ribbons', 'tubes', 'vortex', 'flowing'],
      energyRange: [0.1, 0.9],
      bestFor: ['saxophone solo', 'flowing jazz', 'waltz', 'lyrical passages'],
      defaultParams: { palette: 'arctic-aurora', bloom: 0.55 },
    },
    create3D: () => {
      let group: import('three').Group;
      return {
        init({ THREE, scene, camera, palette }) {
          camera.position.set(0, 1.5, 11);
          group = new THREE.Group();
          for (let r = 0; r < 6; r++) {
            const pts: import('three').Vector3[] = [];
            for (let i = 0; i < 40; i++) {
              const t = (i / 39) * Math.PI * 2;
              const rad = 2.4 + r * 0.48 + Math.sin(t * 3 + r) * 0.65;
              pts.push(new THREE.Vector3(Math.cos(t) * rad, Math.sin(t * 2 + r) * 1.4, Math.sin(t) * rad));
            }
            const curve = new THREE.CatmullRomCurve3(pts, true);
            const geo = new THREE.TubeGeometry(curve, 80, 0.09, 8, true);
            const mat = new THREE.MeshBasicMaterial({
              color: r % 2 === 0 ? palette.primary : palette.secondary,
              transparent: true,
              opacity: 0.8,
            });
            group.add(new THREE.Mesh(geo, mat));
          }
          scene.add(group);
        },
        update({ audio, params, palette, sceneTime }) {
          group.children.forEach((child, idx) => {
            const mat = (child as import('three').Mesh).material as import('three').MeshBasicMaterial;
            mat.color.set(idx % 3 === 0 ? palette.accent : idx % 2 === 0 ? palette.primary : palette.secondary);
            child.rotation.x = sceneTime * (0.18 + idx * 0.05) * params.speed;
            child.rotation.y = sceneTime * (0.24 - idx * 0.03) * params.rotation;
          });
          const s = (0.86 + audio.energy * 0.28) * params.scale;
          group.scale.setScalar(s);
        },
      };
    },
  },

  {
    meta: {
      id: '3d-cyber-tunnel',
      name: '3D Geometric Ring Tunnel',
      category: 'three3d',
      engine: 'three3d',
      description: 'Flying forward through an infinite corridor of glowing hexagonal portal rings pulsing to the beat.',
      tags: ['three3d', 'tunnel', 'rings', 'portal', 'flight'],
      energyRange: [0.15, 1.0],
      bestFor: ['uptempo swing', 'fusion', 'energetic solos', 'finale'],
      defaultParams: { palette: 'blue-note', bloom: 0.6 },
    },
    create3D: () => {
      let rings: import('three').Mesh[] = [];
      return {
        init({ THREE, scene, camera, palette }) {
          camera.position.set(0, 0, 2);
          rings = [];
          for (let i = 0; i < 24; i++) {
            const geo = new THREE.TorusGeometry(3.8, 0.09, 8, 6);
            const mat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? palette.primary : palette.accent });
            const m = new THREE.Mesh(geo, mat);
            m.position.z = -i * 2.2;
            m.rotation.z = i * 0.2;
            rings.push(m);
            scene.add(m);
          }
          scene.fog = new THREE.FogExp2(palette.bg, 0.04);
        },
        update({ scene, audio, params, palette, dt }) {
          (scene.fog as import('three').FogExp2).color.set(palette.bg);
          const speed = (6.5 + audio.energy * 10) * params.speed;
          rings.forEach((m, i) => {
            m.position.z += speed * dt;
            if (m.position.z > 4) m.position.z -= 24 * 2.2;
            m.rotation.z += dt * params.rotation * 0.6 * (i % 2 === 0 ? 1 : -1);
            const mat = m.material as import('three').MeshBasicMaterial;
            mat.color.set(i % 3 === 0 ? palette.accent : i % 2 === 0 ? palette.primary : palette.secondary);
            const sc = (0.9 + audio.beatPulse * 0.16) * params.scale;
            m.scale.setScalar(sc);
          });
        },
      };
    },
  },

  {
    meta: {
      id: '3d-orbital-orrery',
      name: 'Celestial Gyroscope Orrery',
      category: 'three3d',
      engine: 'three3d',
      description: 'Nested brass astronomical gimbal rings spinning around a radiant miniature sun and orbiting spheres.',
      tags: ['three3d', 'orrery', 'gyroscope', 'astronomy', 'brass'],
      energyRange: [0.05, 0.85],
      bestFor: ['modal jazz', 'intros', 'ballads', 'waltz'],
      defaultParams: { palette: 'golden-brass', bloom: 0.5 },
    },
    create3D: () => {
      let rings: import('three').Mesh[] = [];
      let core: import('three').Mesh;
      return {
        init({ THREE, scene, camera, palette }) {
          camera.position.set(0, 2.2, 10.5);
          camera.lookAt(0, 0, 0);
          core = new THREE.Mesh(
            new THREE.SphereGeometry(1.1, 24, 24),
            new THREE.MeshBasicMaterial({ color: palette.accent }),
          );
          scene.add(core);
          rings = [];
          for (let i = 0; i < 5; i++) {
            const r = 1.9 + i * 0.72;
            const ring = new THREE.Mesh(
              new THREE.TorusGeometry(r, 0.06, 12, 64),
              new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? palette.primary : palette.secondary }),
            );
            const moon = new THREE.Mesh(
              new THREE.SphereGeometry(0.18 + i * 0.03, 14, 14),
              new THREE.MeshBasicMaterial({ color: palette.accent }),
            );
            moon.position.x = r;
            ring.add(moon);
            rings.push(ring);
            scene.add(ring);
          }
        },
        update({ audio, params, palette, sceneTime }) {
          (core.material as import('three').MeshBasicMaterial).color.set(palette.accent);
          core.scale.setScalar((0.85 + audio.bass * 0.4) * params.scale);
          rings.forEach((ring, i) => {
            (ring.material as import('three').MeshBasicMaterial).color.set(i % 2 === 0 ? palette.primary : palette.secondary);
            ring.rotation.x = sceneTime * (0.3 + i * 0.14) * params.speed;
            ring.rotation.y = sceneTime * (0.22 + (4 - i) * 0.1) * params.rotation;
            ring.scale.setScalar(params.scale);
          });
        },
      };
    },
  },

  {
    meta: {
      id: '3d-dna-helix',
      name: 'Double-Helix Spectrum Ladder',
      category: 'three3d',
      engine: 'three3d',
      description: 'Rotating 3D double helix connected by glowing spectrum frequency rungs suspended in darkness.',
      tags: ['three3d', 'helix', 'dna', 'spectrum', 'scientific'],
      energyRange: [0.1, 0.9],
      bestFor: ['quartet groove', 'bass & horns', 'modern jazz', 'duets'],
      defaultParams: { palette: 'emerald-smoke', bloom: 0.55 },
    },
    create3D: () => {
      let group: import('three').Group;
      const PAIRS = 32;
      const rungs: import('three').Mesh[] = [];
      return {
        init({ THREE, scene, camera, palette }) {
          camera.position.set(0, 0, 12);
          group = new THREE.Group();
          const sphereGeo = new THREE.SphereGeometry(0.22, 12, 12);
          const barGeo = new THREE.BoxGeometry(1, 0.08, 0.08);
          for (let i = 0; i < PAIRS; i++) {
            const y = (i - PAIRS / 2) * 0.42;
            const ang = i * 0.38;
            const r = 2.0;
            const a = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: palette.primary }));
            a.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
            const b = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: palette.secondary }));
            b.position.set(-Math.cos(ang) * r, y, -Math.sin(ang) * r);
            const rung = new THREE.Mesh(barGeo, new THREE.MeshBasicMaterial({ color: palette.accent }));
            rung.position.set(0, y, 0);
            rung.rotation.y = -ang;
            rungs.push(rung);
            group.add(a, b, rung);
          }
          scene.add(group);
        },
        update({ audio, params, palette, sceneTime }) {
          group.rotation.y = sceneTime * 0.55 * (0.4 + params.rotation);
          group.rotation.z = Math.sin(sceneTime * 0.25) * 0.25;
          group.scale.setScalar(params.scale);
          rungs.forEach((rung, i) => {
            const sp = audio.spectrum[Math.floor((i / PAIRS) * 96)] ?? 0;
            rung.scale.set(2.0 + sp * 2.8 * params.intensity, 1 + sp * 2.0, 1 + sp * 2.0);
            (rung.material as import('three').MeshBasicMaterial).color.set(sp > 0.45 ? palette.accent : palette.primary);
          });
        },
      };
    },
  },

  {
    meta: {
      id: '3d-cathedral-columns',
      name: 'Acoustic Brutalist Colonnade',
      category: 'three3d',
      engine: 'three3d',
      description: 'Monumental marching colonnade of tall stage arches passing overhead in atmospheric mist.',
      tags: ['three3d', 'architecture', 'colonnade', 'arches', 'concert'],
      energyRange: [0.05, 0.9],
      bestFor: ['cinematic jazz', 'noir', 'intro procession', 'slow builds'],
      defaultParams: { palette: 'monochrome-ink', bloom: 0.4 },
    },
    create3D: () => {
      const arches: import('three').Group[] = [];
      return {
        init({ THREE, scene, camera, palette }) {
          camera.position.set(0, 1.8, 3);
          const colGeo = new THREE.BoxGeometry(0.6, 8, 0.6);
          const beamGeo = new THREE.BoxGeometry(10.6, 0.6, 0.6);
          for (let i = 0; i < 16; i++) {
            const g = new THREE.Group();
            const mat = new THREE.MeshBasicMaterial({ color: palette.primary });
            const l = new THREE.Mesh(colGeo, mat); l.position.set(-5, 2, 0);
            const r = new THREE.Mesh(colGeo, mat); r.position.set(5, 2, 0);
            const top = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: palette.accent }));
            top.position.set(0, 6, 0);
            g.add(l, r, top);
            g.position.z = -i * 4.0;
            arches.push(g);
            scene.add(g);
          }
          scene.fog = new THREE.FogExp2(palette.bg, 0.036);
        },
        update({ scene, audio, params, palette, dt }) {
          (scene.fog as import('three').FogExp2).color.set(palette.bg);
          const spd = (4.0 + audio.energy * 6.0) * params.speed;
          arches.forEach((g, i) => {
            g.position.z += spd * dt;
            if (g.position.z > 6) g.position.z -= 16 * 4.0;
            const pulse = 1 + audio.beatPulse * 0.06;
            g.scale.set(params.scale, params.scale * pulse, 1);
            ((g.children[0] as import('three').Mesh).material as import('three').MeshBasicMaterial).color.set(i % 2 === 0 ? palette.primary : palette.secondary);
            ((g.children[2] as import('three').Mesh).material as import('three').MeshBasicMaterial).color.set(palette.accent);
          });
        },
      };
    },
  },

  {
    meta: {
      id: '3d-mobius-strip',
      name: 'Parametric 3D Möbius Band',
      category: 'three3d',
      engine: 'three3d',
      description: 'Single-sided parametric Möbius surface rendered in crisp architectural wireframe with glowing orbiting beads.',
      tags: ['three3d', 'mobius', 'topology', 'escher', 'minimal'],
      energyRange: [0.05, 0.85],
      bestFor: ['escher theme', 'ballads', 'piano trio', 'modern jazz'],
      defaultParams: { palette: 'escher-woodcut', bloom: 0.45 },
    },
    create3D: () => {
      let mesh: import('three').Mesh;
      let bead: import('three').Mesh;
      return {
        init({ THREE, scene, camera, palette }) {
          camera.position.set(0, 1.5, 9.0);
          const uSeg = 72, vSeg = 14;
          const verts: number[] = [];
          const indices: number[] = [];
          for (let iu = 0; iu <= uSeg; iu++) {
            const u = (iu / uSeg) * Math.PI * 2;
            for (let iv = 0; iv <= vSeg; iv++) {
              const v = (iv / vSeg) * 2 - 1;
              const r = 2.6 + v * 0.75 * Math.cos(u * 0.5);
              verts.push(
                r * Math.cos(u),
                v * 0.75 * Math.sin(u * 0.5),
                r * Math.sin(u),
              );
            }
          }
          for (let iu = 0; iu < uSeg; iu++) {
            for (let iv = 0; iv < vSeg; iv++) {
              const a = iu * (vSeg + 1) + iv;
              const b = a + vSeg + 1;
              indices.push(a, b, a + 1, b, b + 1, a + 1);
            }
          }
          const geo = new THREE.BufferGeometry();
          geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
          geo.setIndex(indices);
          mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: palette.primary, wireframe: true }));
          bead = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), new THREE.MeshBasicMaterial({ color: palette.accent }));
          mesh.add(bead);
          scene.add(mesh);
        },
        update({ audio, params, palette, sceneTime }) {
          (mesh.material as import('three').MeshBasicMaterial).color.set(palette.primary);
          (bead.material as import('three').MeshBasicMaterial).color.set(palette.accent);
          mesh.rotation.x = 0.5 + Math.sin(sceneTime * 0.3) * 0.35;
          mesh.rotation.y = sceneTime * 0.45 * (0.3 + params.rotation);
          mesh.scale.setScalar((0.92 + audio.beatPulse * 0.14) * params.scale);
          const u = sceneTime * 1.4;
          const r = 2.6;
          bead.position.set(r * Math.cos(u), 0, r * Math.sin(u));
        },
      };
    },
  },
];
