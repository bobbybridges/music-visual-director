import type { SceneDefinition } from '../types';
import { CAT01_OSCILLOSCOPE } from './cat01-oscilloscope';
import { CAT02_EUCLIDEAN } from './cat02-euclidean';
import { CAT03_ESCHER } from './cat03-escher';
import { CAT04_JAZZ } from './cat04-jazz';
import { CAT05_PHYSICS } from './cat05-physics';
import { CAT06_ORGANIC } from './cat06-organic';
import { CAT07_FRACTALS2D } from './cat07-fractals2d';
import { CAT08_FRACTALS3D } from './cat08-fractals3d';
import { CAT09_THREE3D } from './cat09-three3d';
import { CAT10_SHADERS } from './cat10-shaders';
import { CAT11_SLICE_TRANSIT } from './cat11-slice-transit';
import { CAT11_SLICE_NATURE } from './cat11-slice-nature';
import { CAT12_ARTDECO } from './cat12-artdeco';
import { CAT13_LANDMARKS } from './cat13-landmarks';
import { CAT14_DIAGNOSTICS } from './cat14-diagnostics';

export const ALL_SCENES: SceneDefinition[] = [
  ...CAT12_ARTDECO,
  ...CAT13_LANDMARKS,
  ...CAT14_DIAGNOSTICS,
  ...CAT11_SLICE_TRANSIT,
  ...CAT11_SLICE_NATURE,
  ...CAT03_ESCHER,
  ...CAT01_OSCILLOSCOPE,
  ...CAT02_EUCLIDEAN,
  ...CAT04_JAZZ,
  ...CAT05_PHYSICS,
  ...CAT06_ORGANIC,
  ...CAT07_FRACTALS2D,
  ...CAT08_FRACTALS3D,
  ...CAT09_THREE3D,
  ...CAT10_SHADERS,
];

// Runtime uniqueness guard
const seen = new Set<string>();
for (const s of ALL_SCENES) {
  if (seen.has(s.meta.id)) {
    throw new Error(`Duplicate scene ID detected in ALL_SCENES: ${s.meta.id}`);
  }
  seen.add(s.meta.id);
}
