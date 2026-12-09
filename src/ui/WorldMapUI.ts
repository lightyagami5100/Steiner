import { LANDMARKS } from '../data/akihabaraMap';
import { CHARACTERS, getCharacterScheduleSlot } from '../data/characters';
import { gameState } from '../systems/GameState';
import { CharacterId, LandmarkDef } from '../types/game';

export class WorldMapUI {
  private root: HTMLElement;
  private open = false;

  constructor(
    root: HTMLElement,
    private handlers: {
      onFastTravel: (lm: LandmarkDef) => void;
      onClose: () => void;
    }
  ) {
    this.root = root;
  }

  public isOpen(): boolean {
    return this.open;
  }

  public toggle(): void {
    this.open = !this.open;
    if (this.open) this.render();
    else {
      this.root.innerHTML = '';
      this.handlers.onClose();
    }
  }

  public close(): void {
    if (!this.open) return;
    this.open = false;
    this.root.innerHTML = '';
    this.handlers.onClose();
  }

  private render(): void {
    const wl = gameState.getWorldlineConfig();
    const period = gameState.getTimePeriod();

    const lmCards = LANDMARKS.map(
      (lm) => `
      <div class="phone-card" style="border-left:3px solid ${lm.color};display:flex;justify-content:space-between;align-items:center;gap:12px">
        <div>
          <div style="font-weight:700;color:#fff">${lm.name}</div>
          <div style="font-size:11px;color:#ffb875">${lm.jpName}</div>
          <div style="font-size:12px;color:#a8b3c7">${lm.description}</div>
        </div>
        <button class="sg-btn primary" data-travel-id="${lm.id}" style="flex-shrink:0">Travel</button>
      </div>
    `
    ).join('');

    this.root.innerHTML = `
      <div class="modal-overlay">
        <div class="modal-panel">
          <div class="modal-header">
            <div>
              <h2>AKIHABARA STEINS;GATE MAP</h2>
              <div class="mono" style="font-size:12px;color:#ffb875">
                Worldline: ${wl.divergence}% (${wl.attractor}) • ${wl.moeErased ? 'MOE ERASED' : 'ELECTRIC TOWN'}
              </div>
            </div>
            <button class="sg-btn" id="map-close-btn">Close [M]</button>
          </div>
          <div class="modal-body">
            <div style="display:grid;grid-template-columns:1.1fr 1fr;gap:16px">
              <div>
                <canvas id="worldmap-canvas" width="460" height="500" style="width:100%;border-radius:8px;border:1px solid rgba(255,122,26,0.35);background:#0c111c"></canvas>
                <div style="font-size:12px;color:#9eb0cc;margin-top:6px">
                  Orange Arrow: Okabe • Cyan Dots: Lab Mems (${period.toUpperCase()}) • Click any Landmark on the right to Fast Travel.
                </div>
              </div>
              <div style="max-height:510px;overflow-y:auto;padding-right:4px">
                ${lmCards}
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    this.drawFullMap();

    this.root.querySelector('#map-close-btn')?.addEventListener('click', () => this.close());
    this.root.querySelector('.modal-overlay')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) this.close();
    });
    this.root.querySelectorAll('[data-travel-id]').forEach((btn) => {
      (btn as HTMLButtonElement).onclick = () => {
        const id = (btn as HTMLElement).dataset.travelId;
        const lm = LANDMARKS.find((l) => l.id === id);
        if (lm) {
          this.close();
          this.handlers.onFastTravel(lm);
        }
      };
    });
  }

  private drawFullMap(): void {
    const canvas = this.root.querySelector('#worldmap-canvas') as HTMLCanvasElement | null;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const W = canvas.width;
    const H = canvas.height;

    const toPt = (wx: number, wz: number) => ({
      x: ((wx + 110) / 220) * W,
      y: ((wz + 115) / 260) * H
    });

    ctx.fillStyle = '#0c111c';
    ctx.fillRect(0, 0, W, H);

    // Kanda River
    const r1 = toPt(-110, 79);
    const r2 = toPt(110, 101);
    ctx.fillStyle = '#184b69';
    ctx.fillRect(0, r1.y, W, r2.y - r1.y);

    // Chuo-dori
    const c1 = toPt(-15, -110);
    const c2 = toPt(5, 140);
    ctx.fillStyle = '#293245';
    ctx.fillRect(c1.x, 0, c2.x - c1.x, H);

    // Cross Avenue
    const x1 = toPt(-110, 14);
    const x2 = toPt(110, 30);
    ctx.fillRect(0, x1.y, W, x2.y - x1.y);

    // Junk Street
    const j1 = toPt(-51, -95);
    const j2 = toPt(-41, 25);
    ctx.fillRect(j1.x, j1.y, j2.x - j1.x, j2.y - j1.y);

    // Viaduct line
    const v1 = toPt(84, -110);
    ctx.strokeStyle = '#64cc6d';
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(v1.x, 0);
    ctx.lineTo(v1.x, H);
    ctx.stroke();
    ctx.setLineDash([]);

    // Landmarks
    for (const lm of LANDMARKS) {
      const p = toPt(lm.x, lm.z);
      ctx.fillStyle = lm.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#eef2fa';
      ctx.font = 'bold 11px "Rajdhani", sans-serif';
      ctx.fillText(lm.name.split('(')[0].trim(), p.x + 8, p.y + 4);
    }

    // NPCs
    const period = gameState.getTimePeriod();
    (Object.keys(CHARACTERS) as Array<Exclude<CharacterId, 'okabe'>>).forEach((cid) => {
      const slot = getCharacterScheduleSlot(cid, period, gameState.data.worldline, gameState.data.chapter);
      const lm = LANDMARKS.find((l) => l.interiorZone === slot.zone);
      const wx = slot.zone === 'akihabara' ? slot.x : lm?.x ?? -72;
      const wz = slot.zone === 'akihabara' ? slot.z : lm?.z ?? -62;
      const p = toPt(wx, wz);
      ctx.fillStyle = '#3de0c8';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fill();
    });

    // Player
    const px = gameState.data.zone === 'akihabara' ? gameState.data.playerPos.x : -72;
    const pz = gameState.data.zone === 'akihabara' ? gameState.data.playerPos.z : -62;
    const pp = toPt(px, pz);
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath();
    ctx.arc(pp.x, pp.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

