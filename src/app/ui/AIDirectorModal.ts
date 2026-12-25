import { analyzeAudioFile, type OfflineSongAnalysis } from '../../lib';

export class AIDirectorModal {
  public readonly el: HTMLElement;
  private onLoadShowJson: (jsonText: string) => { ok: boolean; error?: string };
  private statusEl: HTMLElement;
  private analysisOutput: HTMLTextAreaElement;
  private importArea: HTMLTextAreaElement;
  private lastAnalysis: OfflineSongAnalysis | null = null;

  constructor(onLoadShowJson: (jsonText: string) => { ok: boolean; error?: string }) {
    this.onLoadShowJson = onLoadShowJson;
    this.el = document.createElement('div');
    this.el.className = 'modal-backdrop';
    this.el.innerHTML = `
      <div class="modal-card">
        <div class="drawer-header">
          <span class="drawer-title">AI Show Director — Companion Skill Workflow</span>
          <button class="btn outline" data-role="close">Close</button>
        </div>
        <div class="modal-body">
          <div style="color:var(--text-dim)">
            Use the companion <strong>jazz-visualizer-director</strong> AI skill to analyze any song and generate a cohesive multi-scene <code>.show.json</code> track across all 176 scenes, 20 palettes, transitions, parameter automations, and live-recorded keyframes.
          </div>
          <div class="code-box"># Run with the Antigravity AI skill on any audio file:
python .agents/skills/jazz-visualizer-director/scripts/analyze_song.py song.wav --out analysis.json
# Ask your LLM: "Use jazz-visualizer-director to choreograph analysis.json into a show"
python .agents/skills/jazz-visualizer-director/scripts/validate_show.py public/shows/my-song.show.json --catalog .agents/skills/jazz-visualizer-director/references/scene-catalog.json</div>

          <div>
            <strong>1. In-Browser Audio Song Analysis (Optional)</strong>
            <div style="display:flex;gap:8px;align-items:center;margin-top:8px">
              <input type="file" accept="audio/*" data-role="analyze-file" />
              <button class="btn outline" data-role="copy-prompt">Copy LLM Prompt + Analysis</button>
            </div>
            <textarea class="modal-textarea" style="margin-top:8px" data-role="analysis" placeholder="Upload an audio file above to extract BPM, energy curve, and structural sections for your LLM…"></textarea>
          </div>

          <div>
            <strong>2. Paste or Load Generated Show JSON</strong>
            <textarea class="modal-textarea" style="margin-top:8px" data-role="import" placeholder='{ "version": "1.0", "meta": { "title": "My Jazz Track", "duration": 180 }, "cues": [...] }'></textarea>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px">
              <span data-role="status" style="font-family:var(--font-mono);font-size:11px;color:var(--teal)"></span>
              <button class="btn primary" data-role="apply">Load Show into Timeline</button>
            </div>
          </div>
        </div>
      </div>
    `;

    this.statusEl = this.el.querySelector('[data-role="status"]')!;
    this.analysisOutput = this.el.querySelector('[data-role="analysis"]')!;
    this.importArea = this.el.querySelector('[data-role="import"]')!;

    this.el.addEventListener('click', (e) => {
      if (e.target === this.el) this.close();
    });
    this.el.querySelector('[data-role="close"]')!.addEventListener('click', () => this.close());

    const analyzeInput = this.el.querySelector('[data-role="analyze-file"]') as HTMLInputElement;
    analyzeInput.addEventListener('change', async () => {
      const f = analyzeInput.files?.[0];
      if (!f) return;
      this.analysisOutput.value = 'Analyzing audio structure…';
      try {
        const res = await analyzeAudioFile(f);
        this.lastAnalysis = res;
        this.analysisOutput.value = JSON.stringify(res, null, 2);
        this.statusEl.style.color = '#2dd4bf';
        this.statusEl.textContent = `Analyzed ${res.fileName}: ${res.duration}s, ~${res.estimatedBpm} BPM, ${res.sections.length} sections.`;
      } catch (err) {
        this.analysisOutput.value = `Failed to decode audio: ${err instanceof Error ? err.message : String(err)}`;
      }
    });

    this.el.querySelector('[data-role="copy-prompt"]')!.addEventListener('click', async () => {
      const payload = this.lastAnalysis
        ? `Using the jazz-visualizer-director skill, choreograph a cohesive multi-scene .show.json for this analyzed jazz song:\n\n${JSON.stringify({ ...this.lastAnalysis, timeline: undefined }, null, 2)}`
        : 'Using the jazz-visualizer-director skill, choreograph a cohesive 8-cue jazz concert .show.json track.';
      await navigator.clipboard?.writeText(payload).catch(() => {});
      this.statusEl.style.color = '#f5b951';
      this.statusEl.textContent = 'Copied LLM choreography prompt to clipboard!';
    });

    this.el.querySelector('[data-role="apply"]')!.addEventListener('click', () => {
      const res = this.onLoadShowJson(this.importArea.value);
      if (res.ok) {
        this.statusEl.style.color = '#2dd4bf';
        this.statusEl.textContent = 'Show loaded successfully!';
        setTimeout(() => this.close(), 450);
      } else {
        this.statusEl.style.color = '#f43f5e';
        this.statusEl.textContent = res.error || 'Invalid show JSON';
      }
    });
  }

  public open(): void {
    this.el.classList.add('open');
  }

  public close(): void {
    this.el.classList.remove('open');
  }
}
