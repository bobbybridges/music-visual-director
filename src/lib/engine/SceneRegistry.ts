import { CATEGORY_LABELS, type SceneCategory, type SceneDefinition, type SceneMetadata } from '../types';
import { PALETTE_LIST } from '../palettes';

export class SceneRegistry {
  private scenes = new Map<string, SceneDefinition>();
  private ordered: SceneDefinition[] = [];

  constructor(defs: SceneDefinition[] = []) {
    for (const def of defs) this.register(def);
  }

  public register(def: SceneDefinition): void {
    if (this.scenes.has(def.meta.id)) {
      throw new Error(`Duplicate scene id: ${def.meta.id}`);
    }
    this.scenes.set(def.meta.id, def);
    this.ordered.push(def);
  }

  public get(id: string): SceneDefinition | undefined {
    return this.scenes.get(id);
  }

  public list(): SceneDefinition[] {
    return this.ordered.slice();
  }

  public listMeta(): SceneMetadata[] {
    return this.ordered.map((d) => d.meta);
  }

  public count(): number {
    return this.ordered.length;
  }

  public byCategory(category: SceneCategory): SceneDefinition[] {
    return this.ordered.filter((d) => d.meta.category === category);
  }

  public getCategories(): Array<{ id: SceneCategory; label: string; count: number }> {
    const counts = new Map<SceneCategory, number>();
    for (const d of this.ordered) {
      counts.set(d.meta.category, (counts.get(d.meta.category) ?? 0) + 1);
    }
    return (Object.keys(CATEGORY_LABELS) as SceneCategory[])
      .filter((id) => (counts.get(id) ?? 0) > 0)
      .map((id) => ({ id, label: CATEGORY_LABELS[id], count: counts.get(id) ?? 0 }));
  }

  public search(query: string, category?: SceneCategory | 'all'): SceneDefinition[] {
    const q = query.trim().toLowerCase();
    return this.ordered.filter((d) => {
      if (category && category !== 'all' && d.meta.category !== category) return false;
      if (!q) return true;
      return (
        d.meta.id.toLowerCase().includes(q) ||
        d.meta.name.toLowerCase().includes(q) ||
        d.meta.description.toLowerCase().includes(q) ||
        d.meta.engine.toLowerCase().includes(q) ||
        d.meta.tags.some((t) => t.toLowerCase().includes(q)) ||
        d.meta.bestFor.some((b) => b.toLowerCase().includes(q))
      );
    });
  }

  public exportCatalogMetadata() {
    return {
      version: '1.0',
      sceneCount: this.ordered.length,
      categories: this.getCategories(),
      palettes: PALETTE_LIST.map((p) => ({
        id: p.id,
        name: p.name,
        colors: [p.bg, p.primary, p.secondary, p.accent],
      })),
      paramRanges: {
        intensity: [0, 2],
        speed: [0, 3],
        complexity: [0, 1],
        scale: [0.25, 3],
        symmetry: [0, 1],
        reactivity: [0, 2],
        bloom: [0, 1],
        trail: [0, 0.95],
        rotation: [-2, 2],
        hueShift: [-180, 180],
      },
      audioFocusOptions: ['full', 'bass', 'lowMid', 'mid', 'highMid', 'treble', 'beat'],
      decoFrameOptions: ['none', 'proscenium', 'chrysler-arch', 'ziggurat-corner', 'marquee-double', 'diamond-keyline'],
      decoMotifOptions: ['none', 'sunburst-rays', 'fan-scales', 'chevron-weave', 'diamond-lattice', 'compass-halo'],
      surfaceFinishOptions: ['studio', 'archival-crisp', 'plotter-paper', 'film-celluloid', 'winter-snowfall', 'holiday-garland'],
      cameraMotionOptions: ['off', 'orbit', 'pan', 'cinema'],
      transitionTypes: [
        'shape-morph', 'deco-fan-unfold', 'diamond-tile-morph', 'kaleido-shard-morph',
        'chevron-louver-wipe', 'ziggurat-iris', 'ribbon-weave-morph',
        'crossfade', 'dissolve-black', 'iris-wipe', 'flash-cut', 'zoom-blend',
        'follow-zoom', 'door-slide', 'water-morph', 'pan-dolly', 'curtain-iris',
      ],
      easingTypes: ['linear', 'easeInQuad', 'easeOutQuad', 'easeInOutCubic', 'sinePulse'],
      scenes: this.ordered.map((d) => ({
        id: d.meta.id,
        name: d.meta.name,
        category: d.meta.category,
        engine: d.meta.engine,
        description: d.meta.description,
        tags: d.meta.tags,
        energyRange: d.meta.energyRange,
        bestFor: d.meta.bestFor,
        defaultParams: d.meta.defaultParams ?? {},
        ...(d.meta.interactionHint ? { interactionHint: d.meta.interactionHint } : {}),
        ...(d.meta.customParams ? { customParams: d.meta.customParams } : {}),
      })),
    };
  }
}
