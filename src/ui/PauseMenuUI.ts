import { WeatherMode } from '../engine/WeatherSystem';
import { gameState } from '../systems/GameState';
import { GameSettings } from '../types/game';

type PauseTab = 'system' | 'settings' | 'controls';

export class PauseMenuUI {
  private root: HTMLElement;
  private open = false;
  private tab: PauseTab = 'system';

  constructor(
    root: HTMLElement,
    private handlers: {
      onResume: () => void;
      onApplySettings: (s: GameSettings) => void;
      onGetWeatherMode: () => WeatherMode;
      onSetWeatherMode: (m: WeatherMode) => void;
      onReturnToTitle: () => void;
    }
  ) {
    this.root = root;
  }

  public isOpen(): boolean {
    return this.open;
  }

  public toggle(force?: boolean): void {
    this.open = force !== undefined ? force : !this.open;
    if (this.open) this.render();
    else {
      this.root.innerHTML = '';
      this.handlers.onResume();
    }
  }

  public close(): void {
    if (!this.open) return;
    this.open = false;
    this.root.innerHTML = '';
    this.handlers.onResume();
  }

  private render(): void {
    const s = gameState.data.settings;
    const wMode = this.handlers.onGetWeatherMode();
    let bodyHtml = '';

    if (this.tab === 'system') {
      const slots = gameState.listSaveSlots();
      const slotsHtml = slots
        .map(
          (sl) => `
          <div class="phone-card" style="display:flex;justify-content:space-between;align-items:center;gap:12px">
            <div>
              <strong style="color:#ffd29d">SAVE SLOT ${sl.slot}</strong>
              <div style="font-size:12px;color:#cbd5e6">
                ${
                  sl.exists
                    ? `${sl.dateLabel} • Ch.${sl.chapter} • ${sl.divergence}% (${sl.worldlineName}) • Saved ${sl.savedAt}`
                    : 'Empty Worldline Record'
                }
              </div>
            </div>
            <div style="display:flex;gap:8px">
              <button class="sg-btn primary" data-save-slot="${sl.slot}">Save</button>
              <button class="sg-btn teal" data-load-slot="${sl.slot}" ${sl.exists ? '' : 'disabled'}>Load</button>
            </div>
          </div>
        `
        )
        .join('');

      bodyHtml = `
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px">
          <button class="sg-btn primary" id="pause-resume-btn">▶ Resume Game [Esc]</button>
          <button class="sg-btn teal" id="pause-quicksave-btn">💾 Quick Save</button>
          <button class="sg-btn" id="pause-title-btn" style="margin-left:auto;border-color:#ff525e">Return to Title Screen</button>
        </div>
        ${slotsHtml}
      `;
    } else if (this.tab === 'settings') {
      bodyHtml = `
        <div class="grid-2">
          <div class="phone-card">
            <strong style="color:#3de0c8">Graphics & Rendering</strong>
            <div style="display:flex;gap:6px;margin:8px 0">
              <button class="sg-btn ${s.graphicsQuality === 'high' ? 'primary' : ''}" data-preset="high">High</button>
              <button class="sg-btn ${s.graphicsQuality === 'medium' ? 'primary' : ''}" data-preset="medium">Medium</button>
              <button class="sg-btn ${s.graphicsQuality === 'low' ? 'primary' : ''}" data-preset="low">Low</button>
            </div>
            <label style="display:block;margin:6px 0"><input type="checkbox" id="set-shadows" ${s.shadows ? 'checked' : ''}/> Real-Time Shadows</label>
            <label style="display:block;margin:6px 0"><input type="checkbox" id="set-bloom" ${s.bloom ? 'checked' : ''}/> Neon & Sunlight Bloom</label>
            <label style="display:block;margin:6px 0"><input type="checkbox" id="set-outlines" ${s.outlines ? 'checked' : ''}/> White Fox Ink Outlines</label>
            <label style="display:block;margin-top:8px">Render Scale: <strong id="lbl-scale">${Math.round(s.renderScale * 100)}%</strong>
              <input type="range" id="set-scale" min="0.65" max="1.25" step="0.05" value="${s.renderScale}" style="width:100%" />
            </label>
          </div>
          <div class="phone-card">
            <strong style="color:#ffb875">Camera, Audio & Weather</strong>
            <label style="display:block;margin:6px 0">Mouse Sensitivity: <strong id="lbl-sens">${s.mouseSensitivity.toFixed(1)}x</strong>
              <input type="range" id="set-sens" min="0.4" max="2.2" step="0.1" value="${s.mouseSensitivity}" style="width:100%" />
            </label>
            <label style="display:block;margin:6px 0"><input type="checkbox" id="set-inverty" ${s.invertY ? 'checked' : ''}/> Invert Camera Y-Axis</label>
            <label style="display:block;margin:6px 0">Master Volume:
              <input type="range" id="set-vol-master" min="0" max="1" step="0.05" value="${s.masterVolume}" style="width:100%" />
            </label>
            <label style="display:block;margin:6px 0">BGM Volume:
              <input type="range" id="set-vol-bgm" min="0" max="1" step="0.05" value="${s.bgmVolume}" style="width:100%" />
            </label>
            <label style="display:block;margin:6px 0">Ambience (Cicadas & Rain):
              <input type="range" id="set-vol-amb" min="0" max="1" step="0.05" value="${s.ambienceVolume}" style="width:100%" />
            </label>
            <div style="margin-top:8px">
              <div style="font-size:12px;color:#cbd5e6;margin-bottom:4px">Tokyo Summer Weather:</div>
              <div style="display:flex;gap:5px;flex-wrap:wrap">
                ${(['auto', 'clear', 'haze', 'rain'] as WeatherMode[])
                  .map(
                    (m) =>
                      `<button class="sg-btn ${wMode === m ? 'teal' : ''}" data-weather="${m}" style="padding:4px 8px;font-size:12px">${m.toUpperCase()}</button>`
                  )
                  .join('')}
              </div>
            </div>
          </div>
        </div>
      `;
    } else {
      bodyHtml = `
        <div class="grid-2">
          <div class="phone-card">
            <strong style="color:#ffd29d">Movement & Exploration</strong>
            <div style="font-size:13px;color:#dce3ef;line-height:1.7;margin-top:6px">
              • <strong>WASD / Arrows</strong>: Walk around Akihabara & interiors<br/>
              • <strong>Shift + Move</strong>: Sprint (uses Stamina; restore with Dk Pepper / Omurice / Lab Sofa)<br/>
              • <strong>Space</strong>: Jump &nbsp; • <strong>Mouse + Scroll</strong>: Camera Orbit & Zoom<br/>
              • <strong>E</strong>: Enter buildings, talk/gift Lab Mems, shops, Gachapon, CRT & PhoneWave<br/>
              • <strong>T</strong>: Pass +2 hours &nbsp; • <strong>F9</strong>: Photo Mode + PNG Snapshot
            </div>
          </div>
          <div class="phone-card">
            <strong style="color:#3de0c8">Steins;Gate Systems & Worldline Tips</strong>
            <div style="font-size:13px;color:#dce3ef;line-height:1.7;margin-top:6px">
              • <strong>[P] / Tab</strong>: Flip Phone SG-001 (Inbox, D-Mails, Contacts, Worldline Jumper)<br/>
              • <strong>[M]</strong>: Interactive Real-World OSM Map (Drag Pan, Wheel Zoom, Click to Pin Waypoint, CAD Blueprints)<br/>
              • <strong>[J]</strong>: Lab Journal (Quests, Craft Gadgets #1-#8, Upas, Snacks & Lab Mem Affinities)<br/>
              • <strong>42" CRT TV</strong>: PhoneWave D-Mails & Time Leap require Mr. Braun’s 42" CRT in Workshop 1F to be ON!
            </div>
          </div>
        </div>
      `;
    }

    this.root.innerHTML = `
      <div class="modal-overlay">
        <div class="modal-panel">
          <div class="modal-header">
            <div>
              <h2>SYSTEM MENU — PAUSED</h2>
              <div class="mono" style="font-size:12px;color:#ffb875">
                ${gameState.getFormattedDateTime()} • Divergence ${gameState.getWorldlineConfig().divergence}%
              </div>
            </div>
            <div style="display:flex;gap:8px">
              <button class="sg-btn ${this.tab === 'system' ? 'primary' : ''}" data-ptab="system">Save / Load</button>
              <button class="sg-btn ${this.tab === 'settings' ? 'primary' : ''}" data-ptab="settings">Settings</button>
              <button class="sg-btn ${this.tab === 'controls' ? 'primary' : ''}" data-ptab="controls">Controls & Guide</button>
              <button class="sg-btn" id="pause-close-btn">Resume [Esc]</button>
            </div>
          </div>
          <div class="modal-body">${bodyHtml}</div>
        </div>
      </div>
    `;

    this.root.querySelectorAll('[data-ptab]').forEach((b) => {
      (b as HTMLButtonElement).onclick = () => {
        this.tab = (b as HTMLElement).dataset.ptab as PauseTab;
        this.render();
      };
    });
    this.root.querySelector('#pause-close-btn')?.addEventListener('click', () => this.close());
    this.root.querySelector('#pause-resume-btn')?.addEventListener('click', () => this.close());
    this.root.querySelector('#pause-quicksave-btn')?.addEventListener('click', () => {
      gameState.saveToSlot(1);
      this.render();
    });
    this.root.querySelector('#pause-title-btn')?.addEventListener('click', () => {
      this.close();
      this.handlers.onReturnToTitle();
    });

    this.root.querySelectorAll('[data-save-slot]').forEach((b) => {
      (b as HTMLButtonElement).onclick = () => {
        const slot = Number((b as HTMLElement).dataset.saveSlot) as 1 | 2 | 3;
        gameState.saveToSlot(slot);
        this.render();
      };
    });
    this.root.querySelectorAll('[data-load-slot]').forEach((b) => {
      (b as HTMLButtonElement).onclick = () => {
        const slot = Number((b as HTMLElement).dataset.loadSlot) as 1 | 2 | 3;
        if (gameState.loadFromSlot(slot)) {
          this.close();
        }
      };
    });

    const patch = (p: Partial<GameSettings>, rerender = false) => {
      gameState.updateSettings(p);
      this.handlers.onApplySettings(gameState.data.settings);
      if (rerender) this.render();
    };

    this.root.querySelectorAll('[data-preset]').forEach((b) => {
      (b as HTMLButtonElement).onclick = () => {
        const q = (b as HTMLElement).dataset.preset as GameSettings['graphicsQuality'];
        if (q === 'high') patch({ graphicsQuality: q, shadows: true, bloom: true, outlines: true, renderScale: 1.0 }, true);
        else if (q === 'medium') patch({ graphicsQuality: q, shadows: true, bloom: false, outlines: true, renderScale: 0.9 }, true);
        else patch({ graphicsQuality: q, shadows: false, bloom: false, outlines: false, renderScale: 0.75 }, true);
      };
    });

    this.root.querySelector('#set-shadows')?.addEventListener('change', (e) => patch({ shadows: (e.target as HTMLInputElement).checked }));
    this.root.querySelector('#set-bloom')?.addEventListener('change', (e) => patch({ bloom: (e.target as HTMLInputElement).checked }));
    this.root.querySelector('#set-outlines')?.addEventListener('change', (e) => patch({ outlines: (e.target as HTMLInputElement).checked }));
    this.root.querySelector('#set-inverty')?.addEventListener('change', (e) => patch({ invertY: (e.target as HTMLInputElement).checked }));

    const scaleEl = this.root.querySelector('#set-scale') as HTMLInputElement | null;
    scaleEl?.addEventListener('input', () => {
      const val = Number(scaleEl.value);
      const lbl = this.root.querySelector('#lbl-scale');
      if (lbl) lbl.textContent = `${Math.round(val * 100)}%`;
      patch({ renderScale: val });
    });

    const sensEl = this.root.querySelector('#set-sens') as HTMLInputElement | null;
    sensEl?.addEventListener('input', () => {
      const val = Number(sensEl.value);
      const lbl = this.root.querySelector('#lbl-sens');
      if (lbl) lbl.textContent = `${val.toFixed(1)}x`;
      patch({ mouseSensitivity: val });
    });

    const bindVol = (id: string, key: 'masterVolume' | 'bgmVolume' | 'ambienceVolume') => {
      const el = this.root.querySelector(id) as HTMLInputElement | null;
      el?.addEventListener('input', () => patch({ [key]: Number(el.value) } as Partial<GameSettings>));
    };
    bindVol('#set-vol-master', 'masterVolume');
    bindVol('#set-vol-bgm', 'bgmVolume');
    bindVol('#set-vol-amb', 'ambienceVolume');

    this.root.querySelectorAll('[data-weather]').forEach((b) => {
      (b as HTMLButtonElement).onclick = () => {
        this.handlers.onSetWeatherMode((b as HTMLElement).dataset.weather as WeatherMode);
        this.render();
      };
    });
  }
}
