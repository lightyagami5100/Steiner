import { LANDMARKS } from '../data/akihabaraMap';
import { CHARACTERS, getCharacterScheduleSlot } from '../data/characters';
import realGeo from '../data/realAkihabaraGeo.json';
import { gameState } from '../systems/GameState';
import { CharacterId, LandmarkDef } from '../types/game';

type MapTab = 'map' | 'blueprints';
type BlueprintSheet = 'akihabara_cad' | 'lab_floorplan' | 'phonewave_cad' | 'fg204_cad';

export class WorldMapUI {
  private root: HTMLElement;
  private open = false;
  private tab: MapTab = 'map';
  private sheet: BlueprintSheet = 'akihabara_cad';
  private zoom = 1.0;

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

  public toggle(forceTab?: MapTab): void {
    if (forceTab) {
      this.tab = forceTab;
      this.open = true;
    } else {
      this.open = !this.open;
    }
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
          <div class="mono" style="font-size:11px;color:#ffb875">${lm.jpName} • ${lm.lat.toFixed(4)}°N ${lm.lon.toFixed(4)}°E</div>
          <div style="font-size:12px;color:#a8b3c7">${lm.description}</div>
        </div>
        <button class="sg-btn primary" data-travel-id="${lm.id}" style="flex-shrink:0">Travel</button>
      </div>
    `
    ).join('');

    const contentHtml =
      this.tab === 'map'
        ? `
          <div style="display:grid;grid-template-columns:1.15fr 1fr;gap:16px">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                <span class="mono" style="font-size:11px;color:#79d8ff">REAL AKIHABARA OSM GIS • 227 BUILDINGS • 590 ROADS</span>
                <button class="sg-btn" id="map-zoom-btn" style="padding:3px 10px;font-size:12px">Zoom: ${this.zoom === 1 ? '1.0x' : '1.6x'}</button>
              </div>
              <canvas id="worldmap-canvas" width="480" height="500" style="width:100%;border-radius:8px;border:1px solid rgba(61,224,200,0.4);background:#090e17"></canvas>
              <div style="font-size:12px;color:#9eb0cc;margin-top:6px">
                Orange: Okabe • Cyan: Lab Mems (${period.toUpperCase()}) • Green Dashed: JR Yamanote/Sobu • Click Travel to Fast Travel.
              </div>
            </div>
            <div style="max-height:515px;overflow-y:auto;padding-right:4px">
              ${lmCards}
            </div>
          </div>
        `
        : `
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
            <button class="sg-btn ${this.sheet === 'akihabara_cad' ? 'teal' : ''}" data-sheet="akihabara_cad">1. Akihabara OSM CAD Plan</button>
            <button class="sg-btn ${this.sheet === 'lab_floorplan' ? 'teal' : ''}" data-sheet="lab_floorplan">2. Ohiyama Bldg (Lab 2F / Braun 1F)</button>
            <button class="sg-btn ${this.sheet === 'phonewave_cad' ? 'teal' : ''}" data-sheet="phonewave_cad">3. FG-08 PhoneWave & Time Leap</button>
            <button class="sg-btn ${this.sheet === 'fg204_cad' ? 'teal' : ''}" data-sheet="fg204_cad">4. FG204 Time Machine Satellite</button>
          </div>
          <canvas id="blueprint-canvas" width="880" height="470" style="width:100%;border-radius:8px;border:1px solid #3de0c8;background:#071829"></canvas>
        `;

    this.root.innerHTML = `
      <div class="modal-overlay">
        <div class="modal-panel">
          <div class="modal-header">
            <div>
              <h2>AKIHABARA REAL-WORLD MAP & BLUEPRINTS</h2>
              <div class="mono" style="font-size:12px;color:#ffb875">
                Worldline: ${wl.divergence}% (${wl.attractor}) • ${wl.moeErased ? 'MOE ERASED' : 'ELECTRIC TOWN'}
              </div>
            </div>
            <div style="display:flex;gap:8px">
              <button class="sg-btn ${this.tab === 'map' ? 'primary' : ''}" data-mtab="map">Real-World Map</button>
              <button class="sg-btn ${this.tab === 'blueprints' ? 'primary' : ''}" data-mtab="blueprints">CAD Blueprints</button>
              <button class="sg-btn" id="map-close-btn">Close [M]</button>
            </div>
          </div>
          <div class="modal-body">${contentHtml}</div>
        </div>
      </div>
    `;

    if (this.tab === 'map') this.drawRealOsmMap();
    else this.drawBlueprintSheet();

    this.root.querySelectorAll('[data-mtab]').forEach((b) => {
      (b as HTMLButtonElement).onclick = () => {
        this.tab = (b as HTMLElement).dataset.mtab as MapTab;
        this.render();
      };
    });
    this.root.querySelectorAll('[data-sheet]').forEach((b) => {
      (b as HTMLButtonElement).onclick = () => {
        this.sheet = (b as HTMLElement).dataset.sheet as BlueprintSheet;
        this.render();
      };
    });
    this.root.querySelector('#map-zoom-btn')?.addEventListener('click', () => {
      this.zoom = this.zoom === 1.0 ? 1.6 : 1.0;
      this.render();
    });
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

  private drawRealOsmMap(): void {
    const canvas = this.root.querySelector('#worldmap-canvas') as HTMLCanvasElement | null;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const W = canvas.width;
    const H = canvas.height;

    const px = gameState.data.zone === 'akihabara' ? gameState.data.playerPos.x : -74;
    const pz = gameState.data.zone === 'akihabara' ? gameState.data.playerPos.z : -52;
    const centerX = this.zoom > 1 ? px : 0;
    const centerZ = this.zoom > 1 ? pz : 20;
    const scale = 1.24 * this.zoom;

    const toPt = (wx: number, wz: number) => ({
      x: W / 2 + (wx - centerX) * scale,
      y: H / 2 + (wz - centerZ) * scale
    });

    ctx.fillStyle = '#090f19';
    ctx.fillRect(0, 0, W, H);

    // Subtle GPS lat/lon grid
    ctx.strokeStyle = 'rgba(61, 224, 200, 0.08)';
    ctx.lineWidth = 1;
    for (let gx = -160; gx <= 160; gx += 40) {
      const p = toPt(gx, 0);
      ctx.beginPath();
      ctx.moveTo(p.x, 0);
      ctx.lineTo(p.x, H);
      ctx.stroke();
    }
    for (let gz = -200; gz <= 220; gz += 40) {
      const p = toPt(0, gz);
      ctx.beginPath();
      ctx.moveTo(0, p.y);
      ctx.lineTo(W, p.y);
      ctx.stroke();
    }

    // Kanda River from real OSM water polyline
    if (realGeo.water.length > 0) {
      ctx.strokeStyle = '#1b5d80';
      ctx.lineWidth = 18 * scale;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      realGeo.water[0].points.forEach(([x, z], idx) => {
        const p = toPt(x, z);
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();
    }

    // Real OSM Roads
    for (const r of realGeo.roads) {
      const isMajor = r.kind === 'primary' || r.kind === 'secondary' || r.kind === 'tertiary';
      ctx.strokeStyle = isMajor ? '#38465e' : '#212938';
      ctx.lineWidth = Math.max(1.2, r.width * 0.65 * scale);
      ctx.beginPath();
      r.points.forEach(([x, z], idx) => {
        const p = toPt(x, z);
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();
    }

    // Real OSM Buildings
    ctx.fillStyle = 'rgba(130, 148, 178, 0.25)';
    ctx.strokeStyle = 'rgba(170, 194, 224, 0.45)';
    ctx.lineWidth = 1;
    for (const b of realGeo.buildings) {
      if (b.polygon.length < 3) continue;
      ctx.beginPath();
      b.polygon.forEach(([x, z], idx) => {
        const p = toPt(x, z);
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Real OSM Railways
    ctx.strokeStyle = '#5ee078';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([6, 4]);
    for (const r of realGeo.railways) {
      if (!r.name) continue;
      ctx.beginPath();
      r.points.forEach(([x, z], idx) => {
        const p = toPt(x, z);
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // District labels
    ctx.fillStyle = 'rgba(255, 190, 120, 0.55)';
    ctx.font = 'bold 11px "Share Tech Mono", monospace';
    for (const [label, lx, lz] of [
      ['SOTOKANDA 3-CHOME', -92, -88] as const,
      ['CHUO-DORI', -18, -110] as const,
      ['KANDA RIVER', 40, 145] as const
    ]) {
      const lp = toPt(lx, lz);
      ctx.fillText(label, lp.x, lp.y);
    }

    // Landmarks
    for (const lm of LANDMARKS) {
      const p = toPt(lm.x, lm.z);
      ctx.fillStyle = lm.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f5f7fc';
      ctx.font = 'bold 11px "Rajdhani", sans-serif';
      ctx.fillText(lm.name.split('(')[0].trim(), p.x + 7, p.y + 3);
    }

    // NPCs
    const period = gameState.getTimePeriod();
    (Object.keys(CHARACTERS) as Array<Exclude<CharacterId, 'okabe'>>).forEach((cid) => {
      const slot = getCharacterScheduleSlot(cid, period, gameState.data.worldline, gameState.data.chapter);
      const lm = LANDMARKS.find((l) => l.interiorZone === slot.zone);
      const wx = slot.zone === 'akihabara' ? slot.x : lm?.x ?? -74;
      const wz = slot.zone === 'akihabara' ? slot.z : lm?.z ?? -52;
      const p = toPt(wx, wz);
      ctx.fillStyle = '#3de0c8';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fill();
    });

    // Player
    const pp = toPt(px, pz);
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath();
    ctx.arc(pp.x, pp.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  private drawBlueprintSheet(): void {
    const canvas = this.root.querySelector('#blueprint-canvas') as HTMLCanvasElement | null;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const W = canvas.width;
    const H = canvas.height;

    // Classic architectural cyanotype CAD grid
    ctx.fillStyle = '#071b30';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(72, 198, 255, 0.12)';
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y < H; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // CAD Title Block Border
    ctx.strokeStyle = '#5cd6ff';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 14, W - 28, H - 28);
    ctx.fillStyle = 'rgba(10, 32, 56, 0.9)';
    ctx.fillRect(W - 295, H - 82, 275, 62);
    ctx.strokeRect(W - 295, H - 82, 275, 62);

    ctx.fillStyle = '#a8ecff';
    ctx.font = 'bold 13px "Share Tech Mono", monospace';
    const titles: Record<BlueprintSheet, [string, string]> = {
      akihabara_cad: ['SHEET A-01 // AKIHABARA OSM CAD', 'SCALE 1:1500 • SOTOKANDA 3-CHOME'],
      lab_floorplan: ['SHEET A-02 // OHIYAMA BLDG PLAN', '2F LAB + 1F BRAUN TUBE WORKSHOP'],
      phonewave_cad: ['SHEET E-08 // PHONEWAVE & TIME LEAP', 'KERR BLACK HOLE LIFTER SCHEMATIC'],
      fg204_cad: ['SHEET S-204 // FG204 TIME MACHINE', 'RADIO KAIKAN 8F IMPACT GEOMETRY']
    };
    ctx.fillText(titles[this.sheet][0], W - 283, H - 56);
    ctx.font = '11px "Share Tech Mono", monospace';
    ctx.fillStyle = '#6ec8eb';
    ctx.fillText(titles[this.sheet][1], W - 283, H - 34);

    if (this.sheet === 'akihabara_cad') {
      const toPt = (wx: number, wz: number) => ({
        x: W * 0.45 + wx * 1.9,
        y: H * 0.48 + wz * 1.05
      });
      ctx.strokeStyle = 'rgba(92, 214, 255, 0.35)';
      ctx.lineWidth = 1;
      for (const r of realGeo.roads) {
        ctx.beginPath();
        r.points.forEach(([x, z], idx) => {
          const p = toPt(x, z);
          if (idx === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.stroke();
      }
      ctx.strokeStyle = '#9ceeff';
      for (const b of realGeo.buildings) {
        ctx.beginPath();
        b.polygon.forEach(([x, z], idx) => {
          const p = toPt(x, z);
          if (idx === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.closePath();
        ctx.stroke();
      }
      for (const lm of LANDMARKS) {
        const p = toPt(lm.x, lm.z);
        ctx.strokeStyle = '#ffb875';
        ctx.strokeRect(p.x - 5, p.y - 5, 10, 10);
        ctx.fillStyle = '#ffe5c4';
        ctx.font = '11px "Share Tech Mono", monospace';
        ctx.fillText(lm.id.toUpperCase(), p.x + 8, p.y + 4);
      }
    } else if (this.sheet === 'lab_floorplan') {
      // Split side-by-side 2F Lab + 1F Braun Workshop CAD diagram
      ctx.strokeStyle = '#9ceeff';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(60, 65, 340, 290); // 2F Lab
      ctx.strokeRect(460, 65, 340, 290); // 1F Braun

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 14px "Share Tech Mono", monospace';
      ctx.fillText('2F: FUTURE GADGET LAB (11.4m × 11.2m)', 72, 52);
      ctx.fillText('1F: BRAUN TUBE WORKSHOP (9.8m × 10.2m)', 472, 52);

      // 2F furniture
      ctx.strokeStyle = '#ff9a42';
      ctx.strokeRect(185, 165, 86, 52); // PhoneWave table
      ctx.fillStyle = '#ffb875';
      ctx.font = '11px "Share Tech Mono", monospace';
      ctx.fillText('FG-08 PHONEWAVE', 178, 158);
      ctx.strokeRect(95, 180, 44, 96); // Sofa
      ctx.fillText('SOFA', 102, 232);
      ctx.strokeRect(320, 185, 52, 86); // Daru PC + IBN
      ctx.fillText('DARU+IBN', 315, 178);
      ctx.strokeRect(275, 90, 74, 46); // Time Leap bench
      ctx.fillText('TIME LEAP', 278, 84);

      // 1F 42" CRT directly beneath PhoneWave!
      ctx.strokeStyle = '#52e685';
      ctx.strokeRect(640, 160, 88, 56);
      ctx.fillStyle = '#8ef5b2';
      ctx.fillText('42" CRT LIFTER', 632, 152);
      ctx.strokeStyle = '#5cd6ff';
      ctx.strokeRect(500, 95, 90, 50);
      ctx.fillText('CRT STACKS', 506, 88);

      // Vertical Kerr link arrow
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = '#ff7a1a';
      ctx.beginPath();
      ctx.moveTo(271, 191);
      ctx.lineTo(640, 191);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#ffb875';
      ctx.fillText('VERTICAL KERR LIFTER COUPLING', 360, 182);
    } else if (this.sheet === 'phonewave_cad') {
      ctx.strokeStyle = '#9ceeff';
      ctx.lineWidth = 2;
      // Microwave + Mobile Phone + Kerr Singularity diagram
      ctx.strokeRect(110, 110, 260, 170);
      ctx.strokeRect(140, 145, 130, 100);
      ctx.fillStyle = '#a8ecff';
      ctx.font = '12px "Share Tech Mono", monospace';
      ctx.fillText('2.45 GHz CAVITY + REVERSE ROTATION', 112, 96);
      ctx.fillText('GEL-BANANA CHAMBER', 142, 200);

      // Kerr Black Hole Singularity ring
      ctx.strokeStyle = '#ff9a42';
      ctx.beginPath();
      ctx.arc(540, 195, 68, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(540, 195, 115, 30, -0.25, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffb875';
      ctx.fillText('KERR BLACK HOLE INJECTION (36 BYTES)', 420, 105);

      ctx.strokeStyle = '#5cd6ff';
      ctx.beginPath();
      ctx.moveTo(370, 195);
      ctx.lineTo(470, 195);
      ctx.stroke();
      ctx.fillStyle = '#9ceeff';
      ctx.fillText('42" CRT ELECTRON LIFTER -> +48h NEURAL TIME LEAP / D-MAIL', 110, 350);
    } else {
      // FG204 Time Machine Satellite Blueprint
      ctx.strokeStyle = '#9ceeff';
      ctx.lineWidth = 2.2;
      ctx.save();
      ctx.translate(420, 225);
      ctx.rotate(-0.48);
      ctx.strokeRect(-140, -68, 280, 136);
      ctx.beginPath();
      ctx.moveTo(-140, -68);
      ctx.lineTo(-190, 0);
      ctx.lineTo(-140, 68);
      ctx.stroke();
      ctx.strokeStyle = '#ff9a42';
      ctx.strokeRect(-40, -45, 90, 90);
      ctx.restore();

      ctx.fillStyle = '#a8ecff';
      ctx.font = 'bold 13px "Share Tech Mono", monospace';
      ctx.fillText('FG204 C204 — KERR SINGULARITY TIME MACHINE (YEAR 2036)', 90, 72);
      ctx.fillStyle = '#ffb875';
      ctx.fillText('IMPACT ANGLE: 42° INTO OLD RADIO KAIKAN 8F ROOF', 90, 365);
    }
  }
}
