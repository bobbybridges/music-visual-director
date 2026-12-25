import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALL_SCENES } from '../src/lib/scenes/index.ts';
import { SceneRegistry } from '../src/lib/engine/SceneRegistry.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const outPath = resolve(root, '.agents/skills/jazz-visualizer-director/references/scene-catalog.json');

mkdirSync(dirname(outPath), { recursive: true });
const registry = new SceneRegistry(ALL_SCENES);
const catalog = registry.exportCatalogMetadata();
writeFileSync(outPath, JSON.stringify(catalog, null, 2), 'utf8');
console.log(`Exported ${catalog.sceneCount} scenes and ${catalog.palettes.length} palettes to ${outPath}`);
