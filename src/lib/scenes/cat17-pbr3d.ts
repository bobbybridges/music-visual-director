import type { SceneDefinition } from '../types';
import { CustomModelStore } from '../renderers/CustomModelStore';

export const CAT17_PBR3D: SceneDefinition[] = [
  // 1. Brutalist Concrete Sunbeam Hall
  {
    meta: {
      id: 'pbr-brutalist-concert-hall',
      name: 'Brutalist Concrete Sunbeam Hall',
      category: 'pbr3d',
      engine: 'three3d',
      description: 'Tadao Ando inspired raw concrete hall with stepped monoliths, dark reflective pool floor, and a sweeping directional sun casting soft real-time architectural shadows.',
      tags: ['pbr', '3d', 'brutalist', 'concrete', 'shadows', 'realistic', 'lighting'],
      energyRange: [0.05, 0.95],
      bestFor: ['concert intro', 'dramatic ballad', 'acoustic trio', 'cinematic climax'],
      defaultParams: { palette: 'champagne-noir', bloom: 0.25 },
      customParams: [
        { type: 'range', key: 'sunAngle', label: 'Sun Sweep', min: -1, max: 1, step: 0.05, default: 0.35 },
        { type: 'range', key: 'waterReflect', label: 'Floor Sheen', min: 0.05, max: 1.0, step: 0.05, default: 0.78 },
        { type: 'range', key: 'pillarBounce', label: 'Arch Breathing', min: 0, max: 1.0, step: 0.05, default: 0.35 },
      ],
    },
    create3D: () => {
      let sunLight: import('three').DirectionalLight | null = null;
      let arches: import('three').Mesh[] = [];
      let floorMat: import('three').MeshStandardMaterial | null = null;
      let centerOrb: import('three').Mesh | null = null;
      let haloRing: import('three').Mesh | null = null;
      const waveHist = [0, 0, 0, 0, 0, 0];
      let histAccum = 0;
      return {
        init({ THREE, scene, camera, palette }) {
          camera.position.set(0, 3.2, 16);
          camera.lookAt(0, 2.6, 0);
          scene.fog = new THREE.FogExp2(palette.bg, 0.025);

          // Dramatic raking sun + cool ambient fill
          scene.add(new THREE.AmbientLight(0x283044, 0.55));
          sunLight = new THREE.DirectionalLight(0xfff1d6, 3.2);
          sunLight.position.set(9, 14, 6);
          sunLight.castShadow = true;
          sunLight.shadow.mapSize.set(1024, 1024);
          sunLight.shadow.camera.near = 1;
          sunLight.shadow.camera.far = 45;
          sunLight.shadow.camera.left = -16;
          sunLight.shadow.camera.right = 16;
          sunLight.shadow.camera.top = 16;
          sunLight.shadow.camera.bottom = -16;
          scene.add(sunLight);

          // Dark still water floor
          floorMat = new THREE.MeshStandardMaterial({
            color: 0x0b0d12,
            roughness: 0.14,
            metalness: 0.85,
          });
          const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), floorMat);
          floor.rotation.x = -Math.PI * 0.5;
          floor.receiveShadow = true;
          scene.add(floor);

          // Raw concrete colonnade arches
          const concreteMat = new THREE.MeshStandardMaterial({
            color: 0x6f7278,
            roughness: 0.88,
            metalness: 0.05,
          });
          arches = [];
          for (let i = 0; i < 6; i++) {
            const z = -12 + i * 4.5;
            for (const side of [-1, 1]) {
              const col = new THREE.Mesh(new THREE.BoxGeometry(1.4, 9.5, 2.2), concreteMat);
              col.position.set(side * 5.8, 4.75, z);
              col.castShadow = true;
              col.receiveShadow = true;
              scene.add(col);
              arches.push(col);
            }
            const lintel = new THREE.Mesh(new THREE.BoxGeometry(13.0, 1.3, 2.0), concreteMat);
            lintel.position.set(0, 9.8, z);
            lintel.castShadow = true;
            lintel.receiveShadow = true;
            scene.add(lintel);
          }

          // Floating brushed-brass acoustic monolith sphere + rotating halo ring
          centerOrb = new THREE.Mesh(
            new THREE.SphereGeometry(1.65, 48, 32),
            new THREE.MeshStandardMaterial({ color: palette.primary, metalness: 0.92, roughness: 0.18 }),
          );
          centerOrb.position.set(0, 3.2, -3);
          centerOrb.castShadow = true;
          scene.add(centerOrb);

          haloRing = new THREE.Mesh(
            new THREE.TorusGeometry(2.55, 0.09, 20, 64),
            new THREE.MeshStandardMaterial({ color: palette.accent, metalness: 0.96, roughness: 0.16 }),
          );
          haloRing.position.set(0, 3.2, -3);
          scene.add(haloRing);
        },
        update({ camera, audio, palette, sceneTime, dt, pointer, custom }) {
          const sunAngle = Number(custom.sunAngle ?? 0.35);
          const refl = Number(custom.waterReflect ?? 0.78);
          const bounce = Number(custom.pillarBounce ?? 0.35);
          if (sunLight) {
            const a = sunAngle * 1.4 + Math.sin(sceneTime * 0.25) * 0.45 + (pointer.x - 0.5) * 0.6;
            sunLight.position.set(Math.sin(a) * 14, 12 + Math.cos(a) * 4, 8);
          }
          if (floorMat) {
            floorMat.roughness = Math.max(0.05, 1.0 - refl * 0.9);
          }
          // Rolling acoustic wave propagating smoothly front-to-back down the 6 colonnade arches
          histAccum += dt;
          if (histAccum >= 0.085) {
            histAccum = 0;
            waveHist.pop();
            waveHist.unshift(audio.energy);
          }
          arches.forEach((col, i) => {
            const archIdx = Math.floor(i / 2);
            const echo = waveHist[archIdx] ?? 0;
            const sp = audio.spectrum[(archIdx * 12) % 80] ?? 0;
            col.scale.y = 0.88 + (echo * 0.38 + sp * 0.28) * Math.max(0.5, bounce);
            col.position.y = (9.5 * col.scale.y) * 0.5;
          });
          if (centerOrb) {
            centerOrb.position.y = 3.2 + Math.sin(sceneTime * 0.95) * 0.42 + audio.bass * 0.45;
            centerOrb.scale.setScalar(0.95 + audio.bass * 0.14);
            const om = centerOrb.material as import('three').MeshStandardMaterial;
            om.color.set(palette.primary);
            om.emissive.set(palette.accent);
            om.emissiveIntensity = 0.1 + audio.mid * 0.35;
          }
          if (haloRing && centerOrb) {
            haloRing.position.y = centerOrb.position.y;
            haloRing.rotation.x = Math.PI * 0.38 + Math.sin(sceneTime * 0.55) * 0.35;
            haloRing.rotation.y = sceneTime * 0.65;
            haloRing.scale.setScalar(0.96 + audio.mid * 0.22);
            (haloRing.material as import('three').MeshStandardMaterial).color.set(palette.accent);
          }
          // Silky continuous museum dolly sweep (zero jerky camera kicks!)
          const orbitT = sceneTime * 0.28;
          camera.position.x = Math.sin(orbitT) * 3.4;
          camera.position.y = 2.8 + Math.cos(orbitT * 0.7) * 0.85;
          camera.position.z = 14.8 - Math.sin(orbitT * 0.5) * 3.2;
          camera.lookAt(Math.sin(orbitT * 0.4) * 0.8, 3.2, -3.5);
        },
      };
    },
  },

  // 2. Marble & Kintsugi Gallery
  {
    meta: {
      id: 'pbr-kintsugi-marble-gallery',
      name: 'Marble & Kintsugi Gallery',
      category: 'pbr3d',
      engine: 'three3d',
      description: 'Museum sculpture sitting on a fluted plinth under dramatic chiaroscuro gallery lighting with golden Kintsugi fracture wireframe seams glowing on bass swells.',
      tags: ['pbr', '3d', 'marble', 'kintsugi', 'museum', 'realistic', 'gold'],
      energyRange: [0.05, 0.9],
      bestFor: ['chamber jazz', 'solo piano', 'museum atmosphere'],
      defaultParams: { palette: 'golden-brass', bloom: 0.32 },
      customParams: [
        { type: 'range', key: 'goldGlow', label: 'Kintsugi Glow', min: 0.1, max: 2.0, step: 0.05, default: 1.0 },
        { type: 'range', key: 'spinSpeed', label: 'Turntable Speed', min: 0, max: 2.0, step: 0.05, default: 0.5 },
      ],
    },
    create3D: () => {
      let sculpture: import('three').Group | null = null;
      let goldMat: import('three').MeshStandardMaterial | null = null;
      let spot: import('three').SpotLight | null = null;
      return {
        init({ THREE, scene, camera, palette }) {
          camera.position.set(0, 2.8, 10.5);
          camera.lookAt(0, 2.0, 0);

          scene.add(new THREE.AmbientLight(0x1f222a, 0.4));
          spot = new THREE.SpotLight(0xfff4dc, 80, 35, Math.PI * 0.24, 0.65, 1.4);
          spot.position.set(6, 10, 6);
          spot.castShadow = true;
          scene.add(spot);

          const floor = new THREE.Mesh(
            new THREE.PlaneGeometry(40, 40),
            new THREE.MeshStandardMaterial({ color: 0x0f1014, roughness: 0.72, metalness: 0.12 }),
          );
          floor.rotation.x = -Math.PI * 0.5;
          floor.receiveShadow = true;
          scene.add(floor);

          // Fluted museum pedestal
          const ped = new THREE.Mesh(
            new THREE.CylinderGeometry(1.5, 1.75, 1.8, 16),
            new THREE.MeshStandardMaterial({ color: 0xd6d3cd, roughness: 0.55, metalness: 0.04 }),
          );
          ped.position.y = 0.9;
          ped.castShadow = true;
          ped.receiveShadow = true;
          scene.add(ped);

          sculpture = new THREE.Group();
          sculpture.position.y = 3.3;
          const marbleGeo = new THREE.TorusKnotGeometry(1.15, 0.36, 128, 24);
          const marble = new THREE.Mesh(
            marbleGeo,
            new THREE.MeshStandardMaterial({ color: 0xebe6de, roughness: 0.28, metalness: 0.06 }),
          );
          marble.castShadow = true;
          sculpture.add(marble);

          goldMat = new THREE.MeshStandardMaterial({
            color: 0xf5b951,
            emissive: new THREE.Color(palette.primary),
            emissiveIntensity: 0.45,
            metalness: 1.0,
            roughness: 0.15,
            wireframe: true,
          });
          const seams = new THREE.Mesh(marbleGeo.clone(), goldMat);
          seams.scale.setScalar(1.015);
          sculpture.add(seams);
          scene.add(sculpture);
        },
        update({ camera, audio, palette, sceneTime, dt, pointer, custom }) {
          const glow = Number(custom.goldGlow ?? 1.0);
          const spin = Number(custom.spinSpeed ?? 0.5);
          if (sculpture) {
            sculpture.rotation.y += dt * (0.48 + audio.energy * 0.42) * Math.max(0.3, spin);
            sculpture.rotation.x = Math.sin(sceneTime * 0.45) * 0.28 + (pointer.y - 0.5) * 0.2;
            sculpture.scale.setScalar(0.96 + audio.bass * 0.12);
          }
          if (goldMat) {
            goldMat.emissive.set(palette.primary);
            goldMat.emissiveIntensity = (0.3 + audio.bass * 0.85 + audio.mid * 0.55) * glow;
          }
          if (spot) {
            spot.position.x = Math.sin(sceneTime * 0.35) * 6.5;
            spot.intensity = 70 + audio.energy * 48;
          }
          // Smooth graceful museum turntable orbit
          camera.position.x = Math.sin(sceneTime * 0.3) * 4.8;
          camera.position.z = Math.cos(sceneTime * 0.3) * 9.5;
          camera.position.y = 2.7 + Math.sin(sceneTime * 0.4) * 0.65;
          camera.lookAt(0, 2.6, 0);
        },
      };
    },
  },

  // 3. Optical Glass & Dispersion Bench
  {
    meta: {
      id: 'pbr-optical-prism-bench',
      name: 'Optical Glass Prism Bench',
      category: 'pbr3d',
      engine: 'three3d',
      description: 'Physical transmissive crystal prisms, iridescent glass lenses, and colorful studio light beams resting on a matte slate bench.',
      tags: ['pbr', '3d', 'glass', 'prism', 'refraction', 'realistic'],
      energyRange: [0.05, 0.95],
      bestFor: ['ambient jazz', 'vibraphone', 'modern fusion'],
      defaultParams: { palette: 'cyber-cyan', bloom: 0.38 },
      customParams: [
        { type: 'range', key: 'iridescence', label: 'Dispersion', min: 0, max: 1, step: 0.05, default: 0.85 },
        { type: 'range', key: 'rotationSpeed', label: 'Prism Orbit', min: 0, max: 2.0, step: 0.05, default: 0.6 },
      ],
    },
    create3D: () => {
      const prisms: Array<import('three').Mesh> = [];
      const rays: Array<import('three').Mesh> = [];
      let beamMat: import('three').MeshBasicMaterial | null = null;
      return {
        init({ THREE, scene, camera, palette }) {
          camera.position.set(0, 3.6, 11);
          camera.lookAt(0, 1.4, 0);

          scene.add(new THREE.AmbientLight(0x1e293b, 0.6));
          const key = new THREE.DirectionalLight(0xffffff, 2.8);
          key.position.set(8, 12, 6);
          key.castShadow = true;
          scene.add(key);

          const rim = new THREE.PointLight(palette.secondary, 40, 25);
          rim.position.set(-7, 4, -4);
          scene.add(rim);

          const table = new THREE.Mesh(
            new THREE.CylinderGeometry(8.5, 9, 0.6, 64),
            new THREE.MeshStandardMaterial({ color: 0x0f1219, roughness: 0.62, metalness: 0.18 }),
          );
          table.position.y = -0.3;
          table.receiveShadow = true;
          scene.add(table);

          const glassMat = new THREE.MeshPhysicalMaterial({
            color: 0xffffff,
            metalness: 0.0,
            roughness: 0.04,
            transmission: 0.92,
            thickness: 1.8,
            ior: 1.54,
            iridescence: 0.85,
            clearcoat: 1.0,
          });

          const geos = [
            new THREE.CylinderGeometry(1.4, 1.4, 2.8, 3),
            new THREE.OctahedronGeometry(1.35, 0),
            new THREE.IcosahedronGeometry(1.1, 0),
          ];
          const positions = [[0, 1.45, 0], [-3.4, 1.35, -1.2], [3.4, 1.25, -0.8]];
          prisms.length = 0;
          geos.forEach((geo, idx) => {
            const m = new THREE.Mesh(geo, glassMat.clone());
            m.position.set(positions[idx][0], positions[idx][1], positions[idx][2]);
            m.castShadow = true;
            scene.add(m);
            prisms.push(m);
          });

          beamMat = new THREE.MeshBasicMaterial({ color: 0xfff8e7, transparent: true, opacity: 0.42 });
          const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 9, 12), beamMat);
          beam.rotation.z = Math.PI * 0.5;
          beam.position.set(-4.5, 1.5, 0);
          scene.add(beam);

          // 5-ray dispersive rainbow spectrum fan exiting the central prism
          rays.length = 0;
          const specCols = [0xff4d4d, 0xffa62b, 0xffe047, 0x2dd4bf, 0x60a5fa];
          specCols.forEach((hex) => {
            const mat = new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.46 });
            const rMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.24, 9.5, 12), mat);
            rMesh.geometry.translate(0, 4.75, 0);
            rMesh.rotation.z = -Math.PI * 0.5;
            rMesh.position.set(0.3, 1.5, 0);
            scene.add(rMesh);
            rays.push(rMesh);
          });
        },
        update({ camera, audio, sceneTime, dt, custom }) {
          const iri = Number(custom.iridescence ?? 0.85);
          const spd = Number(custom.rotationSpeed ?? 0.6);
          prisms.forEach((p, idx) => {
            p.rotation.y += dt * (0.42 + idx * 0.12) * Math.max(0.4, spd);
            p.rotation.x += dt * 0.14 * (idx % 2 === 0 ? 1 : -1);
            p.position.y = 1.45 + Math.sin(sceneTime * 1.1 + idx * 2) * 0.25 + audio.bass * 0.22;
            p.scale.setScalar(0.96 + audio.mid * 0.1);
            (p.material as import('three').MeshPhysicalMaterial).iridescence = Math.min(1, iri * (0.75 + audio.energy * 0.35));
          });
          if (beamMat) {
            beamMat.opacity = 0.28 + audio.energy * 0.45;
          }
          // Open and sweep the 5-ray rainbow refraction fan smoothly with pitch & mid energy
          const fanSpread = 0.16 + audio.mid * 0.22;
          const tiltBias = (audio.dominantPitch - 0.5) * 0.22;
          rays.forEach((r, i) => {
            const offset = i - 2;
            const bandVal = audio.spectrum[16 + i * 18] ?? 0.25;
            r.rotation.z = -Math.PI * 0.5 + offset * fanSpread * 0.45 + tiltBias;
            r.rotation.y = offset * fanSpread * 0.72 + Math.sin(sceneTime * 0.45) * 0.12;
            const mat = r.material as import('three').MeshBasicMaterial;
            mat.opacity = 0.22 + bandVal * 0.68;
          });
          camera.position.x = Math.sin(sceneTime * 0.28) * 5.8;
          camera.position.z = Math.cos(sceneTime * 0.28) * 10.2;
          camera.position.y = 3.2 + Math.sin(sceneTime * 0.35) * 0.65;
          camera.lookAt(0.4, 1.5, 0);
        },
      };
    },
  },

  // 4. Brass Clockwork & Music-Box
  {
    meta: {
      id: 'pbr-brass-music-box',
      name: 'Brass Music-Box Automaton',
      category: 'pbr3d',
      engine: 'three3d',
      description: 'Physically lit brushed-brass rotating pinned cylinder plucking 24 gleaming steel comb tines in live lockstep with frequency bands.',
      tags: ['pbr', '3d', 'brass', 'music-box', 'clockwork', 'realistic'],
      energyRange: [0.05, 0.9],
      bestFor: ['celesta', 'vibraphone', 'ballads', 'waltz'],
      defaultParams: { palette: 'amber-vinyl', bloom: 0.22 },
      customParams: [
        { type: 'range', key: 'drumSpeed', label: 'Cylinder Speed', min: 0.2, max: 2.5, step: 0.1, default: 1.0 },
        { type: 'range', key: 'tineBounce', label: 'Comb Deflection', min: 0.2, max: 2.0, step: 0.1, default: 1.0 },
      ],
    },
    create3D: () => {
      let drum: import('three').Group | null = null;
      const tines: Array<import('three').Mesh> = [];
      return {
        init({ THREE, scene, camera }) {
          camera.position.set(0, 4.4, 9.8);
          camera.lookAt(0, 0.8, 0);

          scene.add(new THREE.AmbientLight(0x2a2015, 0.55));
          const key = new THREE.DirectionalLight(0xffe6b8, 3.2);
          key.position.set(7, 10, 8);
          key.castShadow = true;
          scene.add(key);

          // Mahogany base plinth
          const base = new THREE.Mesh(
            new THREE.BoxGeometry(11, 0.7, 6.2),
            new THREE.MeshStandardMaterial({ color: 0x3b1f14, roughness: 0.42, metalness: 0.08 }),
          );
          base.position.y = -0.35;
          base.receiveShadow = true;
          scene.add(base);

          // Rotating brushed-brass cylinder drum with pins
          drum = new THREE.Group();
          drum.position.set(0, 1.35, -0.7);
          const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a359, metalness: 0.94, roughness: 0.22 });
          const cyl = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 7.6, 36), brassMat);
          cyl.rotation.z = Math.PI * 0.5;
          cyl.castShadow = true;
          drum.add(cyl);

          const pinGeo = new THREE.BoxGeometry(0.06, 0.18, 0.06);
          for (let i = 0; i < 64; i++) {
            const a = (i / 64) * Math.PI * 2 * 3;
            const px = -3.4 + (i / 63) * 6.8;
            const pin = new THREE.Mesh(pinGeo, brassMat);
            pin.position.set(px, Math.cos(a) * 1.22, Math.sin(a) * 1.22);
            pin.rotation.x = a;
            drum.add(pin);
          }
          scene.add(drum);

          // 24 Steel comb tines
          tines.length = 0;
          const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.96, roughness: 0.18 });
          for (let t = 0; t < 24; t++) {
            const u = t / 23;
            const len = 1.65 + (1 - u) * 0.75;
            const tine = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, len), steelMat);
            tine.position.set(-3.45 + u * 6.9, 0.65, 1.45);
            tine.castShadow = true;
            scene.add(tine);
            tines.push(tine);
          }
        },
        update({ camera, audio, sceneTime, dt, custom }) {
          const spd = Number(custom.drumSpeed ?? 1.0);
          const bounce = Number(custom.tineBounce ?? 1.0);
          if (drum) drum.rotation.x += dt * 0.55 * spd * (0.7 + audio.energy * 0.5);
          tines.forEach((tine, idx) => {
            const sp = audio.spectrum[Math.floor((idx / 24) * 96)] ?? 0;
            tine.rotation.x = -sp * 0.28 * bounce;
            tine.position.y = 0.65 + sp * 0.14 * bounce;
          });
          // Gentle macro glide panning across the plucked steel comb
          camera.position.x = Math.sin(sceneTime * 0.38) * 3.8;
          camera.position.y = 3.8 + Math.cos(sceneTime * 0.3) * 0.6;
          camera.position.z = 8.4 + Math.sin(sceneTime * 0.25) * 1.2;
          camera.lookAt(Math.sin(sceneTime * 0.38) * 1.4, 0.9, 0.4);
        },
      };
    },
  },

  // 5. 3D Raking-Light Chladni Brass Plate
  {
    meta: {
      id: 'pbr-chladni-brass-plate',
      name: 'Raking-Light Chladni Plate',
      category: 'pbr3d',
      engine: 'three3d',
      description: 'Brushed-brass acoustic plate under grazing studio light with 1,200 instanced sand grains physically migrating into crisp Chladni nodal geometry.',
      tags: ['pbr', '3d', 'chladni', 'brass', 'physics', 'grains', 'realistic'],
      energyRange: [0.05, 1.0],
      bestFor: ['upright bass', 'acoustic solo', 'resonance study'],
      defaultParams: { palette: 'golden-brass', bloom: 0.18 },
      customParams: [
        { type: 'range', key: 'modeM', label: 'Nodal M', min: 1, max: 6, step: 1, default: 3 },
        { type: 'range', key: 'modeN', label: 'Nodal N', min: 2, max: 7, step: 1, default: 5 },
      ],
    },
    create3D: () => {
      const COUNT = 1200;
      let inst: import('three').InstancedMesh | null = null;
      const gx = new Float32Array(COUNT);
      const gz = new Float32Array(COUNT);
      let dummy: import('three').Object3D | null = null;
      return {
        init({ THREE, scene, camera }) {
          camera.position.set(0, 7.6, 8.2);
          camera.lookAt(0, 0, 0);

          scene.add(new THREE.AmbientLight(0x1b1812, 0.45));
          const rake = new THREE.DirectionalLight(0xfff1cc, 3.6);
          rake.position.set(12, 4.2, 5);
          rake.castShadow = true;
          scene.add(rake);

          const plate = new THREE.Mesh(
            new THREE.BoxGeometry(8.2, 0.25, 8.2),
            new THREE.MeshStandardMaterial({ color: 0xb88a44, metalness: 0.88, roughness: 0.34 }),
          );
          plate.position.y = -0.14;
          plate.receiveShadow = true;
          scene.add(plate);

          dummy = new THREE.Object3D();
          inst = new THREE.InstancedMesh(
            new THREE.BoxGeometry(0.085, 0.085, 0.085),
            new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85, metalness: 0.02 }),
            COUNT,
          );
          inst.castShadow = true;
          for (let i = 0; i < COUNT; i++) {
            gx[i] = (Math.random() * 2 - 1) * 3.85;
            gz[i] = (Math.random() * 2 - 1) * 3.85;
          }
          scene.add(inst);
        },
        update({ camera, audio, sceneTime, dt, custom }) {
          if (!inst || !dummy) return;
          const m = Math.max(1, Math.round(Number(custom.modeM ?? 3)));
          const n = Math.max(1, Math.round(Number(custom.modeN ?? 5))) + (Math.sin(sceneTime * 0.22) > 0 ? 1 : 0);
          const amp = 0.04 + audio.energy * 0.18;

          for (let i = 0; i < COUNT; i++) {
            const nx = gx[i] / 3.9;
            const nz = gz[i] / 3.9;
            const val = Math.cos(n * Math.PI * nx * 0.5) * Math.cos(m * Math.PI * nz * 0.5)
              - Math.cos(m * Math.PI * nx * 0.5) * Math.cos(n * Math.PI * nz * 0.5);
            const energy = Math.abs(val);
            if (energy > 0.12) {
              gx[i] += (Math.sin(i * 12.7 + sceneTime * 16) * energy * 1.25) * dt * (1 + audio.bass * 2.2);
              gz[i] += (Math.cos(i * 9.3 + sceneTime * 15) * energy * 1.25) * dt * (1 + audio.bass * 2.2);
              if (gx[i] > 3.85) gx[i] = -3.85;
              if (gx[i] < -3.85) gx[i] = 3.85;
              if (gz[i] > 3.85) gz[i] = -3.85;
              if (gz[i] < -3.85) gz[i] = 3.85;
            }
            dummy.position.set(gx[i], 0.04 + energy * amp, gz[i]);
            dummy.updateMatrix();
            inst.setMatrixAt(i, dummy.matrix);
          }
          inst.instanceMatrix.needsUpdate = true;
          camera.position.x = Math.sin(sceneTime * 0.24) * 5.2;
          camera.position.z = Math.cos(sceneTime * 0.24) * 8.6;
          camera.position.y = 6.8 + Math.sin(sceneTime * 0.3) * 0.8;
          camera.lookAt(0, 0, 0);
        },
      };
    },
  },

  // 6. Drop-In 3D Model PBR Stage
  {
    meta: {
      id: 'pbr-glb-model-stage',
      name: 'Drop-In 3D Model PBR Stage',
      category: 'pbr3d',
      engine: 'three3d',
      description: 'Drag-and-drop any free .glb/.gltf 3D model (Poly Pizza, Smithsonian 3D, Kenney) directly onto the stage for instant PBR studio lighting, material overrides, and audio motion.',
      tags: ['pbr', 'glb', 'gltf', 'model', 'custom', 'realistic', 'studio'],
      energyRange: [0.05, 1.0],
      bestFor: ['custom concert props', 'brand logo', 'museum bust', 'album sculpture'],
      interactionHint: 'Drag & drop any .glb/.gltf file onto the canvas (or use Load .glb in Parameters) to replace the centerpiece.',
      defaultParams: { palette: 'golden-brass', bloom: 0.25 },
      customParams: [
        {
          type: 'select',
          key: 'materialMode',
          label: 'Material',
          default: 'brass',
          options: [
            { value: 'original', label: 'Original' },
            { value: 'brass', label: 'Brass' },
            { value: 'clay', label: 'Clay' },
            { value: 'glass', label: 'Glass' },
            { value: 'wireframe', label: 'CAD Wire' },
          ],
        },
        { type: 'range', key: 'spin', label: 'Turntable', min: 0, max: 2.0, step: 0.05, default: 0.65 },
        { type: 'range', key: 'audioPulse', label: 'Audio Bounce', min: 0, max: 1.5, step: 0.05, default: 0.65 },
      ],
    },
    create3D: () => {
      let holder: import('three').Group | null = null;
      let loadedVersion = -1;
      let prevMatMode = '';

      const buildFallbackSculpture = (THREE: typeof import('three')) => {
        const g = new THREE.Group();
        const torus = new THREE.Mesh(
          new THREE.TorusKnotGeometry(1.1, 0.34, 96, 18),
          new THREE.MeshStandardMaterial({ color: 0xd4a359, metalness: 0.9, roughness: 0.22 }),
        );
        torus.position.y = 1.9;
        torus.castShadow = true;
        g.add(torus);
        const halo = new THREE.Mesh(
          new THREE.TorusGeometry(1.9, 0.06, 16, 64),
          new THREE.MeshStandardMaterial({ color: 0xfef3c7, metalness: 0.95, roughness: 0.14 }),
        );
        halo.position.y = 1.9;
        halo.rotation.x = Math.PI * 0.32;
        g.add(halo);
        return g;
      };

      const applyMaterialMode = (THREE: typeof import('three'), root: import('three').Group, mode: string) => {
        if (mode === 'original') return;
        root.traverse((obj) => {
          const mesh = obj as import('three').Mesh;
          if (!mesh.isMesh) return;
          if (mode === 'brass') {
            mesh.material = new THREE.MeshStandardMaterial({ color: 0xd4a359, metalness: 0.95, roughness: 0.2 });
          } else if (mode === 'clay') {
            mesh.material = new THREE.MeshStandardMaterial({ color: 0xe6e0d4, metalness: 0.02, roughness: 0.88 });
          } else if (mode === 'glass') {
            mesh.material = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 0.9, roughness: 0.05, ior: 1.5, thickness: 1.4 });
          } else if (mode === 'wireframe') {
            mesh.material = new THREE.MeshBasicMaterial({ color: 0xf5b951, wireframe: true });
          }
        });
      };

      return {
        init({ THREE, scene, camera }) {
          camera.position.set(0, 2.8, 8.8);
          camera.lookAt(0, 1.8, 0);

          scene.add(new THREE.AmbientLight(0x283044, 0.65));
          const key = new THREE.DirectionalLight(0xfff4df, 3.0);
          key.position.set(6, 10, 7);
          key.castShadow = true;
          scene.add(key);

          const floor = new THREE.Mesh(
            new THREE.CylinderGeometry(3.2, 3.4, 0.24, 64),
            new THREE.MeshStandardMaterial({ color: 0x161922, roughness: 0.45, metalness: 0.35 }),
          );
          floor.position.y = -0.12;
          floor.receiveShadow = true;
          scene.add(floor);

          holder = new THREE.Group();
          const model = CustomModelStore.cloneCurrentModel() ?? buildFallbackSculpture(THREE);
          holder.add(model);
          scene.add(holder);
          loadedVersion = CustomModelStore.getVersion();
          prevMatMode = '';
        },
        update({ THREE, audio, dt, pointer, custom }) {
          if (!holder) return;
          const mode = String(custom.materialMode ?? 'brass');
          const spin = Number(custom.spin ?? 0.65);
          const bounce = Number(custom.audioPulse ?? 0.65);

          if (CustomModelStore.getVersion() !== loadedVersion || mode !== prevMatMode) {
            holder.clear();
            const next = CustomModelStore.cloneCurrentModel() ?? buildFallbackSculpture(THREE);
            applyMaterialMode(THREE, next, mode);
            holder.add(next);
            loadedVersion = CustomModelStore.getVersion();
            prevMatMode = mode;
          }

          holder.rotation.y += dt * 0.55 * spin;
          holder.scale.setScalar(1 + audio.beatPulse * 0.14 * bounce);
          holder.position.y = (pointer.y - 0.5) * -0.4 + audio.cues.bassPulse * 0.18 * bounce;
        },
      };
    },
  },
];
