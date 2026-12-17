import { LANDMARKS, STREET_MACHINES } from '../data/akihabaraMap';
import { CHARACTERS, getCharacterScheduleSlot } from '../data/characters';
import { SCRAP_SPAWNS } from '../data/gadgets';
import realGeo from '../data/realAkihabaraGeo.json';
import { gameState } from '../systems/GameState';
import { CharacterId, LandmarkDef } from '../types/game';

type MapTab = 'map' | 'blueprints';
type BlueprintSheet = 'akihabara_cad' | 'lab_floorplan' | 'phonewave_cad' | 'fg204_cad';

interface OsmRoad {
  name: string;
  kind: string;
  width: number;
  points: [number, number][];
}

export class WorldMapUI {
  private root: HTMLElement;
  private open = false;
  private tab: MapTab = 'map';
  private sheet: BlueprintSheet = 'akihabara_cad';
  private zoom = 1.15;
  private panX = 0;
  private panZ = 18;
  private filters = {
    landmarks: true,
    npcs: true,
    shops: true,
    scraps: true,
    streets: true
  };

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
    if (this.open) {
      this.panX = gameState.data.zone === 'akihabara' ? gameState.data.playerPos.x : 0;
      this.panZ = gameState.data.zone === 'akihabara' ? gameState.data.playerPos.z : 18;
      this.render();
    } else {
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
    const wp = gameState.data.customWaypoint;

    const lmCards = LANDMARKS.map(
      (lm) => `
      <div class="phone-card" style="border-left:3px solid ${lm.color};display:flex;justify-content:space-between;align-items:center;gap:10px">
        <div>
          <div style="font-weight:700;color:#fff">${lm.name}</div>
          <div class="mono" style="font-size:11px;color:#ffb875">${lm.jpName} • ${lm.lat.toFixed(4)}°N ${lm.lon.toFixed(4)}°E</div>
          <div style="font-size:12px;color:#a8b3c7">${lm.description}</div>
        </div>
        <div style="display:flex;flex-direction:column;gap:4px;flex-shrink:0">
          <button class="sg-btn primary" data-travel-id="${lm.id}" style="padding:4px 10px;font-size:12px">Travel</button>
          <button class="sg-btn" data-pin-id="${lm.id}" style="padding:3px 8px;font-size:11px">Pin</button>
        </div>
      </div>
    `
    ).join('');

    const contentHtml =
      this.tab === 'map'
        ? `
          <div style="display:grid;grid-template-columns:1.25fr 0.95fr;gap:16px">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;gap:8px;flex-wrap:wrap">
                <span class="mono" id="map-cursor-gps" style="font-size:11px;color:#79d8ff">35.6992°N 139.7714°E • DRAG PAN / WHEEL ZOOM</span>
                <div style="display:flex;gap:5px;align-items:center">
                  <button class="sg-btn" id="map-zoom-out" style="padding:2px 8px;font-size:12px">-</button>
                  <span class="mono" style="font-size:11px;color:#ffd29d">${this.zoom.toFixed(1)}x</span>
                  <button class="sg-btn" id="map-zoom-in" style="padding:2px 8px;font-size:12px">+</button>
                  <button class="sg-btn" id="map-reset-view" style="padding:2px 8px;font-size:11px">Center</button>
                  ${wp ? '<button class="sg-btn" id="map-clear-wp" style="padding:2px 8px;font-size:11px;border-color:#3de0c8">Clear Pin</button>' : ''}
                </div>
              </div>
              <canvas id="worldmap-canvas" width="520" height="475" style="width:100%;border-radius:8px;border:1px solid rgba(61,224,200,0.45);background:#090e17;cursor:crosshair"></canvas>
              <div style="display:flex;gap:12px;flex-wrap:wrap;font-size:12px;color:#cbd5e6;margin-top:7px;align-items:center">
                <label><input type="checkbox" data-filter="landmarks" ${this.filters.landmarks ? 'checked' : ''}/> Landmarks</label>
                <label><input type="checkbox" data-filter="npcs" ${this.filters.npcs ? 'checked' : ''}/> Lab Mems (${period})</label>
                <label><input type="checkbox" data-filter="shops" ${this.filters.shops ? 'checked' : ''}/> Vending/Shops</label>
                <label><input type="checkbox" data-filter="scraps" ${this.filters.scraps ? 'checked' : ''}/> Salvage</label>
                <label><input type="checkbox" data-filter="streets" ${this.filters.streets ? 'checked' : ''}/> Streets</label>
                <span style="color:#3de0c8;margin-left:auto">Click map to set Cyan Pin</span>
              </div>
            </div>
            <div style="max-height:520px;overflow-y:auto;padding-right:4px">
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
        <div class="modal-panel" style="width:min(1020px, 95vw)">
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

    if (this.tab === 'map') {
      this.drawRealOsmMap();
      this.bindMapInteractions();
    } else {
      this.drawBlueprintSheet();
    }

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
    this.root.querySelector('#map-zoom-in')?.addEventListener('click', () => {
      this.zoom = Math.min(3.2, this.zoom + 0.35);
      this.render();
    });
    this.root.querySelector('#map-zoom-out')?.addEventListener('click', () => {
      this.zoom = Math.max(0.75, this.zoom - 0.35);
      this.render();
    });
    this.root.querySelector('#map-reset-view')?.addEventListener('click', () => {
      this.zoom = 1.15;
      this.panX = gameState.data.zone === 'akihabara' ? gameState.data.playerPos.x : 0;
      this.panZ = gameState.data.zone === 'akihabara' ? gameState.data.playerPos.z : 18;
      this.render();
    });
    this.root.querySelector('#map-clear-wp')?.addEventListener('click', () => {
      gameState.setCustomWaypoint(null);
      this.render();
    });
    this.root.querySelectorAll('[data-filter]').forEach((cb) => {
      cb.addEventListener('change', (e) => {
        const key = (cb as HTMLElement).dataset.filter as keyof typeof this.filters;
        this.filters[key] = (e.target as HTMLInputElement).checked;
        this.drawRealOsmMap();
      });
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
    this.root.querySelectorAll('[data-pin-id]').forEach((btn) => {
      (btn as HTMLButtonElement).onclick = () => {
        const id = (btn as HTMLElement).dataset.pinId;
        const lm = LANDMARKS.find((l) => l.id === id);
        if (lm) {
          gameState.setCustomWaypoint({ x: lm.x, z: lm.z, label: lm.name.split('(')[0].trim() });
          this.panX = lm.x;
          this.panZ = lm.z;
          this.render();
        }
      };
    });
  }

  private bindMapInteractions(): void {
    const canvas = this.root.querySelector('#worldmap-canvas') as HTMLCanvasElement | null;
    const gpsLabel = this.root.querySelector('#map-cursor-gps') as HTMLElement | null;
    if (!canvas) return;

    let dragging = false;
    let movedDist = 0;
    let lastMouseX = 0;
    let lastMouseY = 0;

    const screenToWorld = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      const cx = ((clientX - rect.left) / rect.width) * canvas.width;
      const cy = ((clientY - rect.top) / rect.height) * canvas.height;
      const scale = 1.24 * this.zoom;
      const wx = this.panX + (cx - canvas.width / 2) / scale;
      const wz = this.panZ + (cy - canvas.height / 2) / scale;
      return { wx, wz };
    };

    canvas.addEventListener('mousedown', (e) => {
      if (e.button === 0) {
        dragging = true;
        movedDist = 0;
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
      }
    });

    canvas.addEventListener('mousemove', (e) => {
      const { wx, wz } = screenToWorld(e.clientX, e.clientY);
      if (gpsLabel) {
        const lat = 35.6992 - wz * 0.0000138;
        const lon = 139.7714 + wx * 0.000017;
        gpsLabel.textContent = `${lat.toFixed(5)}°N ${lon.toFixed(5)}°E • X:${Math.round(wx)} Z:${Math.round(wz)}`;
      }
      if (!dragging) return;
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      const dx = (e.clientX - lastMouseX) * scaleX;
      const dy = (e.clientY - lastMouseY) * scaleY;
      movedDist += Math.hypot(dx, dy);
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
      const mapScale = 1.24 * this.zoom;
      this.panX -= dx / mapScale;
      this.panZ -= dy / mapScale;
      this.drawRealOsmMap();
    });

    window.addEventListener(
      'mouseup',
      (e) => {
        if (!dragging) return;
        dragging = false;
        if (movedDist < 6 && e.target === canvas) {
          const { wx, wz } = screenToWorld(e.clientX, e.clientY);
          gameState.setCustomWaypoint({ x: wx, z: wz, label: 'Custom Pin' });
          this.render();
        }
      },
      { once: false }
    );

    canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      gameState.setCustomWaypoint(null);
      this.render();
    });

    canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.22 : -0.22;
        this.zoom = Math.max(0.75, Math.min(3.2, this.zoom + delta));
        this.render();
      },
      { passive: false }
    );
  }

  private drawRealOsmMap(): void {
    const canvas = this.root.querySelector('#worldmap-canvas') as HTMLCanvasElement | null;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const W = canvas.width;
    const H = canvas.height;

    const px = gameState.data.zone === 'akihabara' ? gameState.data.playerPos.x : -74;
    const pz = gameState.data.zone === 'akihabara' ? gameState.data.playerPos.z : -52;
    const scale = 1.24 * this.zoom;

    const toPt = (wx: number, wz: number) => ({
      x: W / 2 + (wx - this.panX) * scale,
      y: H / 2 + (wz - this.panZ) * scale
    });

    ctx.fillStyle = '#090f19';
    ctx.fillRect(0, 0, W, H);

    // Subtle GPS lat/lon grid
    ctx.strokeStyle = 'rgba(61, 224, 200, 0.08)';
    ctx.lineWidth = 1;
    for (let gx = -240; gx <= 240; gx += 40) {
      const p = toPt(gx, 0);
      ctx.beginPath();
      ctx.moveTo(p.x, 0);
      ctx.lineTo(p.x, H);
      ctx.stroke();
    }
    for (let gz = -240; gz <= 260; gz += 40) {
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
    for (const r of realGeo.roads as OsmRoad[]) {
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
    ctx.fillStyle = 'rgba(130, 148, 178, 0.28)';
    ctx.strokeStyle = 'rgba(170, 194, 224, 0.48)';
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

    // District & Real OSM Street labels
    if (this.filters.streets) {
      ctx.fillStyle = 'rgba(255, 204, 130, 0.72)';
      ctx.font = 'bold 11px "Share Tech Mono", monospace';
      for (const [label, lx, lz] of [
        ['CHUO-DORI (中央通り)', -28, -95] as const,
        ['SOTOKANDA 3-CHOME', -95, -75] as const,
        ['JUNK STREET', -52, -5] as const,
        ['KANDA MYOJIN-DORI', -82, -38] as const,
        ['KANDA RIVER / MANSEIBASHI', 26, 148] as const
      ]) {
        const lp = toPt(lx, lz);
        ctx.fillText(label, lp.x, lp.y);
      }
    }

    // Shops & Street Vending/Gachapon
    if (this.filters.shops) {
      for (const m of STREET_MACHINES) {
        const p = toPt(m.x, m.z);
        ctx.fillStyle = m.kind === 'dk_pepper' ? '#ff4a5a' : '#ff85c8';
        ctx.fillRect(p.x - 2.5, p.y - 2.5, 5, 5);
      }
      const stallPt = toPt(-47, -26);
      ctx.fillStyle = '#ffaa3b';
      ctx.fillRect(stallPt.x - 4, stallPt.y - 4, 8, 8);
    }

    // Salvage Scraps
    if (this.filters.scraps) {
      for (const s of SCRAP_SPAWNS) {
        if (gameState.data.collectedScraps.includes(s.id)) continue;
        const p = toPt(s.x, s.z);
        ctx.fillStyle = '#3de0c8';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Landmarks
    if (this.filters.landmarks) {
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
    }

    // NPCs
    if (this.filters.npcs) {
      const period = gameState.getTimePeriod();
      (Object.keys(CHARACTERS) as Array<Exclude<CharacterId, 'okabe'>>).forEach((cid) => {
        const slot = getCharacterScheduleSlot(cid, period, gameState.data.worldline, gameState.data.chapter);
        const lm = LANDMARKS.find((l) => l.interiorZone === slot.zone);
        const wx = slot.zone === 'akihabara' ? slot.x : lm?.x ?? -74;
        const wz = slot.zone === 'akihabara' ? slot.z : lm?.z ?? -52;
        const p = toPt(wx, wz);
        ctx.fillStyle = '#3de0c8';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#a8fff2';
        ctx.font = '10px "Rajdhani", sans-serif';
        ctx.fillText(CHARACTERS[cid].name.split(' ')[0], p.x + 6, p.y - 3);
      });
    }

    // Custom Waypoint Pin
    const wp = gameState.data.customWaypoint;
    if (wp) {
      const wpt = toPt(wp.x, wp.z);
      ctx.strokeStyle = '#3de0c8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(wpt.x, wpt.y, 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#3de0c8';
      ctx.fillText('◆ PIN', wpt.x + 10, wpt.y + 4);
    }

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
      ctx.strokeStyle = '#9ceeff';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(60, 65, 340, 290);
      ctx.strokeRect(460, 65, 340, 290);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 14px "Share Tech Mono", monospace';
      ctx.fillText('2F: FUTURE GADGET LAB (11.4m × 11.2m)', 72, 52);
      ctx.fillText('1F: BRAUN TUBE WORKSHOP (9.8m × 10.2m)', 472, 52);

      ctx.strokeStyle = '#ff9a42';
      ctx.strokeRect(185, 165, 86, 52);
      ctx.fillStyle = '#ffb875';
      ctx.font = '11px "Share Tech Mono", monospace';
      ctx.fillText('FG-08 PHONEWAVE', 178, 158);
      ctx.strokeRect(95, 180, 44, 96);
      ctx.fillText('SOFA', 102, 232);
      ctx.strokeRect(320, 185, 52, 86);
      ctx.fillText('DARU+IBN', 315, 178);
      ctx.strokeRect(275, 90, 74, 46);
      ctx.fillText('TIME LEAP', 278, 84);

      ctx.strokeStyle = '#52e685';
      ctx.strokeRect(640, 160, 88, 56);
      ctx.fillStyle = '#8ef5b2';
      ctx.fillText('42" CRT LIFTER', 632, 152);
      ctx.strokeStyle = '#5cd6ff';
      ctx.strokeRect(500, 95, 90, 50);
      ctx.fillText('CRT STACKS', 506, 88);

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
      ctx.strokeRect(110, 110, 260, 170);
      ctx.strokeRect(140, 145, 130, 100);
      ctx.fillStyle = '#a8ecff';
      ctx.font = '12px "Share Tech Mono", monospace';
      ctx.fillText('2.45 GHz CAVITY + REVERSE ROTATION', 112, 96);
      ctx.fillText('GEL-BANANA CHAMBER', 142, 200);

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
