import type { SceneCategory, SceneDefinition, SceneRegistry, TransitionType } from '../../lib';

export class SceneBrowser {
  public readonly el: HTMLElement;
  private registry: SceneRegistry;
  private onSelect: (scene: SceneDefinition, transitionType: TransitionType) => void;
  private onShuffle: (transitionType: TransitionType) => void;
  private listEl: HTMLElement;
  private countEl: HTMLElement;
  private searchInput: HTMLInputElement;
  private transSelect: HTMLSelectElement;
  private catEl: HTMLElement;
  private activeCat: SceneCategory | 'all' = 'all';
  private activeId = '';

  constructor(
    registry: SceneRegistry,
    onSelect: (scene: SceneDefinition, transitionType: TransitionType) => void,
    onShuffle: (transitionType: TransitionType) => void,
  ) {
    this.registry = registry;
    this.onSelect = onSelect;
    this.onShuffle = onShuffle;

    this.el = document.createElement('aside');
    this.el.className = 'drawer left glass-panel';
    this.el.innerHTML = `
      <div class="drawer-header">
        <span class="drawer-title">Scene Library (<span data-role="count">0</span>)</span>
        <button class="btn outline" style="padding:4px 8px;font-size:10px" data-role="shuffle">Shuffle</button>
      </div>
      <div class="drawer-body">
        <input class="search-input" type="search" placeholder="Search subway, koi, sushi, escher…" data-role="search" />
        <div style="display:flex;align-items:center;gap:6px;margin-bottom:10px">
          <span style="font-family:var(--font-mono);font-size:9.5px;color:var(--text-dim);text-transform:uppercase;letter-spacing:0.08em">Transition</span>
          <select class="select" style="flex:1;max-width:none" data-role="trans">
            <option value="follow-zoom">Follow Zoom (Character)</option>
            <option value="door-slide">Door Slide (Subway)</option>
            <option value="water-morph">Water Morph (Liquid)</option>
            <option value="pan-dolly">Wes Dolly Pan (Lateral)</option>
            <option value="curtain-iris">Curtain Iris (Cinema)</option>
            <option value="crossfade">Crossfade</option>
            <option value="zoom-blend">Zoom Blend</option>
            <option value="dissolve-black">Dissolve Black</option>
          </select>
        </div>
        <div class="cat-pills" data-role="cats"></div>
        <div data-role="list"></div>
      </div>
    `;

    this.listEl = this.el.querySelector('[data-role="list"]')!;
    this.countEl = this.el.querySelector('[data-role="count"]')!;
    this.searchInput = this.el.querySelector('[data-role="search"]')!;
    this.transSelect = this.el.querySelector('[data-role="trans"]')!;
    this.catEl = this.el.querySelector('[data-role="cats"]')!;

    this.el.querySelector('[data-role="shuffle"]')!.addEventListener('click', () => {
      this.onShuffle(this.transSelect.value as TransitionType);
    });
    this.searchInput.addEventListener('input', () => this.renderList());

    this.renderCategories();
    this.renderList();
  }

  public setActiveScene(sceneId: string): void {
    this.activeId = sceneId;
    this.listEl.querySelectorAll('.scene-item').forEach((node) => {
      node.classList.toggle('active', (node as HTMLElement).dataset.id === sceneId);
    });
  }

  private renderCategories(): void {
    const cats = this.registry.getCategories();
    this.catEl.innerHTML = '';
    const addPill = (id: SceneCategory | 'all', label: string, count: number) => {
      const btn = document.createElement('button');
      btn.className = `cat-pill ${this.activeCat === id ? 'active' : ''}`;
      btn.textContent = `${label} (${count})`;
      btn.addEventListener('click', () => {
        this.activeCat = id;
        this.renderCategories();
        this.renderList();
      });
      this.catEl.appendChild(btn);
    };
    addPill('all', 'All', this.registry.count());
    for (const c of cats) addPill(c.id, c.label, c.count);
  }

  private renderList(): void {
    const matches = this.registry.search(this.searchInput.value, this.activeCat);
    this.countEl.textContent = String(matches.length);
    this.listEl.innerHTML = '';
    for (const def of matches) {
      const item = document.createElement('div');
      item.className = `scene-item ${def.meta.id === this.activeId ? 'active' : ''}`;
      item.dataset.id = def.meta.id;
      const eng = def.meta.engine === 'canvas2d' ? '2D' : def.meta.engine === 'webgl2' ? 'GLSL' : '3D';
      const star = def.meta.customParams && def.meta.customParams.length > 0 ? '<span class="star-badge" title="Interactive scene with bespoke controls">✦</span>' : '';
      item.innerHTML = `
        <div class="scene-item-top">
          <span class="scene-item-name">${star}${def.meta.name}</span>
          <span class="pill engine-${def.meta.engine}">${eng}</span>
        </div>
        <div class="scene-item-desc">${def.meta.description}</div>
      `;
      item.addEventListener('click', () => this.onSelect(def, this.transSelect.value as TransitionType));
      this.listEl.appendChild(item);
    }
  }
}
