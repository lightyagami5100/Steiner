import { LANDMARKS } from '../data/akihabaraMap';
import { QUEST_DEFS } from '../data/quests';
import realGeo from '../data/realAkihabaraGeo.json';
import { WeatherType } from '../engine/WeatherSystem';
import { gameState, ToastEvent } from '../systems/GameState';
import { ZoneId } from '../types/game';
import { DivergenceMeterWidget } from './DivergenceMeter';

export interface MinimapNpcDot {
  x: number;
  z: number;
  zone: ZoneId;
  color: string;
}

export class GameHUD {
  private root: HTMLElement;
  private dateBadge: HTMLElement;
  private divergenceMeter: DivergenceMeterWidget;
  private compassCanvas: HTMLCanvasElement;
  private compassCtx: CanvasRenderingContext2D;
  private metaCard: HTMLElement;
  private sernAlertCard: HTMLElement;
  private questCard: HTMLElement;
  private promptPill: HTMLElement;
  private minimapCanvas: HTMLCanvasElement;
  private minimapCtx: CanvasRenderingContext2D;
  private phoneBtnBadge: HTMLElement;
  private gfxBtn: HTMLButtonElement;
  private bpBtn: HTMLButtonElement;
  private weatherLabel: WeatherType = 'clear';
  private toastStack: HTMLElement;
  public sernAlertLevel = 0;

  constructor(
    root: HTMLElement,
    private handlers: {
      onOpenPhone: () => void;
      onOpenMap: () => void;
      onOpenJournal: () => void;
      onDrinkDkPepper: () => void;
      onToggleGraphics: () => string;
      onToggleBlueprint: () => boolean;
      onOpenPause: () => void;
      onTogglePhotoMode: () => void;
    }
  ) {
    this.root = root;
    this.root.innerHTML = '';

    const topLeft = document.createElement('div');
    topLeft.className = 'hud-top-left';
    this.dateBadge = document.createElement('div');
    this.dateBadge.className = 'sg-date-badge';
    topLeft.appendChild(this.dateBadge);
    this.divergenceMeter = new DivergenceMeterWidget(topLeft);

    this.metaCard = document.createElement('div');
    this.metaCard.className = 'hud-card';
    topLeft.appendChild(this.metaCard);

    this.sernAlertCard = document.createElement('div');
    this.sernAlertCard.className = 'sern-alert-box';
    this.sernAlertCard.style.display = 'none';
    topLeft.appendChild(this.sernAlertCard);

    this.root.appendChild(topLeft);

    // Top-center Open-World Compass Bar
    const topCenter = document.createElement('div');
    topCenter.className = 'hud-compass-wrap';
    this.compassCanvas = document.createElement('canvas');
    this.compassCanvas.width = 400;
    this.compassCanvas.height = 40;
    this.compassCtx = this.compassCanvas.getContext('2d')!;
    topCenter.appendChild(this.compassCanvas);
    this.root.appendChild(topCenter);

    // Top-right minimap + quick action buttons
    const topRight = document.createElement('div');
    topRight.className = 'hud-top-right';

    const frame = document.createElement('div');
    frame.className = 'minimap-frame';
    this.minimapCanvas = document.createElement('canvas');
    this.minimapCanvas.width = 166;
    this.minimapCanvas.height = 166;
    this.minimapCtx = this.minimapCanvas.getContext('2d')!;
    frame.appendChild(this.minimapCanvas);
    topRight.appendChild(frame);

    const btnRow = document.createElement('div');
    btnRow.className = 'hud-quick-buttons';

    const phoneBtn = document.createElement('button');
    phoneBtn.className = 'hud-btn';
    phoneBtn.innerHTML = '📱 Phone [P] <span class="badge" style="display:none">0</span>';
    this.phoneBtnBadge = phoneBtn.querySelector('.badge')!;
    phoneBtn.onclick = () => this.handlers.onOpenPhone();

    const mapBtn = document.createElement('button');
    mapBtn.className = 'hud-btn';
    mapBtn.textContent = '🗺 Map [M]';
    mapBtn.onclick = () => this.handlers.onOpenMap();

    const journalBtn = document.createElement('button');
    journalBtn.className = 'hud-btn';
    journalBtn.textContent = '📓 Lab [J]';
    journalBtn.onclick = () => this.handlers.onOpenJournal();

    const dkBtn = document.createElement('button');
    dkBtn.className = 'hud-btn';
    dkBtn.textContent = '🥤 Dk';
    dkBtn.title = 'Drink Dk Pepper (Restore Stamina)';
    dkBtn.onclick = () => this.handlers.onDrinkDkPepper();

    this.gfxBtn = document.createElement('button');
    this.gfxBtn.className = 'hud-btn';
    this.gfxBtn.textContent = '🎨 [G] Clean';
    this.gfxBtn.title = 'Toggle Clean Anime vs Vintage huke Film Grain';
    this.gfxBtn.onclick = () => {
      const style = this.handlers.onToggleGraphics();
      this.gfxBtn.textContent = style === 'huke_vn' ? '🎨 [G] huke FX' : '🎨 [G] Clean';
    };

    this.bpBtn = document.createElement('button');
    this.bpBtn.className = 'hud-btn';
    this.bpBtn.textContent = '📐 [B] CAD';
    this.bpBtn.title = 'Toggle 3D Architectural Blueprint Overlay';
    this.bpBtn.onclick = () => {
      const on = this.handlers.onToggleBlueprint();
      this.bpBtn.style.borderColor = on ? '#3de0c8' : '';
    };

    const photoBtn = document.createElement('button');
    photoBtn.className = 'hud-btn';
    photoBtn.textContent = '📷 [F9]';
    photoBtn.title = 'Enter Photo Mode';
    photoBtn.onclick = () => this.handlers.onTogglePhotoMode();

    const pauseBtn = document.createElement('button');
    pauseBtn.className = 'hud-btn';
    pauseBtn.textContent = '⚙ [Esc]';
    pauseBtn.title = 'Pause Menu, Save/Load & Settings';
    pauseBtn.onclick = () => this.handlers.onOpenPause();

    btnRow.append(phoneBtn, mapBtn, journalBtn, dkBtn, this.gfxBtn, this.bpBtn, photoBtn, pauseBtn);
    topRight.appendChild(btnRow);
    this.root.appendChild(topRight);

    // Bottom-left quest tracker
    const bottomLeft = document.createElement('div');
    bottomLeft.className = 'hud-bottom-left';
    this.questCard = document.createElement('div');
    this.questCard.className = 'hud-card';
    bottomLeft.appendChild(this.questCard);
    this.root.appendChild(bottomLeft);

    // Bottom-center prompt + controls
    const bottomCenter = document.createElement('div');
    bottomCenter.className = 'hud-bottom-center';
    this.promptPill = document.createElement('div');
    this.promptPill.className = 'interact-prompt';
    this.promptPill.style.display = 'none';
    const hint = document.createElement('div');
    hint.className = 'controls-hint';
    hint.innerHTML =
      '<kbd>WASD</kbd> Move &nbsp; <kbd>Shift</kbd> Sprint &nbsp; <kbd>Space</kbd> Jump &nbsp; <kbd>E</kbd> Interact &nbsp; <kbd>F9</kbd> Photo &nbsp; <kbd>Esc</kbd> Menu';
    bottomCenter.append(this.promptPill, hint);
    this.root.appendChild(bottomCenter);

    // Toast stack
    this.toastStack = document.createElement('div');
    this.toastStack.className = 'toast-stack';
    this.root.appendChild(this.toastStack);

    gameState.on<ToastEvent>('toast', (t) => this.showToast(t));
    gameState.on('worldlineChanged', () => {
      this.divergenceMeter.setDivergence(gameState.getWorldlineConfig().divergence, true);
      this.refresh();
    });
    gameState.on('questUpdated', () => this.refresh());
    gameState.on('emailReceived', () => this.refresh());
    gameState.on('crtChanged', () => this.refresh());
    gameState.on('zoneChanged', () => this.refresh());
    gameState.on('inventoryUpdated', () => this.refresh());
    gameState.on<{ periodChanged: boolean }>('timeChanged', (info) => {
      if (info.periodChanged) this.refresh();
    });
    gameState.on('stateLoaded', () => {
      this.divergenceMeter.setDivergence(gameState.getWorldlineConfig().divergence, false);
      this.refresh();
    });
  }

  public setVisible(visible: boolean): void {
    this.root.style.display = visible ? 'block' : 'none';
  }

  public showToast(toast: ToastEvent): void {
    const el = document.createElement('div');
    el.className = `toast-item ${toast.accent ?? 'amber'}`;
    el.innerHTML = `<div style="font-weight:700;font-size:14px;color:#fff">${toast.title}</div><div style="font-size:13px;color:#d6dde8">${toast.body}</div>`;
    this.toastStack.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 4000);
  }

  public setPrompt(label: string | null): void {
    if (!label) {
      this.promptPill.style.display = 'none';
      return;
    }
    this.promptPill.style.display = 'block';
    this.promptPill.innerHTML = `<kbd>E</kbd> ${label}`;
  }

  public setWeather(w: WeatherType): void {
    if (this.weatherLabel !== w) {
      this.weatherLabel = w;
      this.refresh();
    }
  }

  public getActiveBeacon(): { zone: ZoneId; x: number; z: number; label: string } | null {
    const mainQuest = QUEST_DEFS.find((q) => q.isMain && q.chapter === gameState.data.chapter);
    if (!mainQuest) return null;
    const nextObj = mainQuest.objectives.find((o) => !gameState.isObjectiveDone(o.id));
    return nextObj?.beacon ?? null;
  }

  public getOutdoorBeaconPos(): { x: number; z: number } | null {
    const b = this.getActiveBeacon();
    if (!b) return null;
    if (b.zone === 'akihabara') return { x: b.x, z: b.z };
    const lm = LANDMARKS.find((l) => l.interiorZone === b.zone);
    return lm ? { x: lm.x, z: lm.z } : null;
  }

  public refresh(): void {
    const d = new Date(2010, 6, 28 + gameState.data.dayOffset);
    const dowNames = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
    const dateStr = `${d.getMonth() + 1}.${String(d.getDate()).padStart(2, '0')}`;
    const dowStr = `(${dowNames[d.getDay()]})`;
    this.dateBadge.innerHTML = `<span class="sg-date-num">${dateStr}</span><span class="sg-date-dow">${dowStr}</span>`;

    const wl = gameState.getWorldlineConfig();
    const pillClass =
      wl.attractor === 'Steins Gate' ? 'pill-sg' : wl.attractor === 'Beta' ? 'pill-beta' : 'pill-alpha';
    const zoneNames: Record<ZoneId, string> = {
      akihabara: 'Akihabara Electric Town',
      lab: 'Future Gadget Lab (2F)',
      braun: 'Braun Tube Workshop (1F)',
      radio_kaikan: 'Old Radio Kaikan (8F)',
      mayqueen: 'MayQueen+Nyan²'
    };

    const weatherText =
      this.weatherLabel === 'rain' ? '🌧 Rain' : this.weatherLabel === 'haze' ? '🌤 Haze' : '☀ Clear';

    const unread = gameState.getUnreadEmailCount();
    this.phoneBtnBadge.style.display = unread > 0 ? 'inline-block' : 'none';
    this.phoneBtnBadge.textContent = String(unread);

    const crtText = gameState.data.crt42On
      ? '<span style="color:#52e685">42" CRT: ON</span>'
      : '<span style="color:#ff7878">42" CRT: OFF</span>';

    const pct = Math.round((gameState.data.stamina / gameState.data.maxStamina) * 100);
    this.metaCard.innerHTML = `
      <div class="hud-meta-row">
        <span class="mono" id="hud-clock-text" style="color:#ffd29d;font-size:13px">${gameState.getFormattedDateTime()}</span>
        <span class="mono" style="font-size:11px;color:#9ed8ff">${weatherText}</span>
        <span class="hud-pill ${pillClass}">${wl.attractor}</span>
      </div>
      <div style="font-weight:700;font-size:15px;margin-top:3px">${zoneNames[gameState.data.zone]}</div>
      <div class="hud-meta-row" style="font-size:12px;color:#aeb8c9;margin-top:3px">
        <span>¥${gameState.data.yen.toLocaleString()} • Parts: ${gameState.data.parts} • Upas: ${gameState.data.collectedUpas.length}/6</span>
        ${crtText}
      </div>
      <div class="stamina-bar-bg"><div class="stamina-bar-fill" style="width:${pct}%"></div></div>
    `;

    if (wl.roundersActive && gameState.data.zone === 'akihabara') {
      this.sernAlertCard.style.display = 'block';
      this.sernAlertCard.innerHTML = `
        <div style="font-weight:700;font-size:13px">⚠ SERN ROUNDERS ACTIVE — Alert ${Math.round(this.sernAlertLevel)}%</div>
        <div class="stamina-bar-bg"><div class="stamina-bar-fill" style="width:${Math.min(100, this.sernAlertLevel)}%;background:#ff3b4a"></div></div>
      `;
    } else {
      this.sernAlertCard.style.display = 'none';
    }

    const mainQuest = QUEST_DEFS.find((q) => q.isMain && q.chapter === gameState.data.chapter);
    if (gameState.data.worldline === 'steins_gate') {
      this.questCard.innerHTML = `
        <div class="quest-title" style="color:#3de0c8">★ STEINS GATE REACHED (1.048596%)</div>
        <div class="quest-obj">Free-roam Akihabara unlocked! Use Worldline Jumper in Phone [P], duel at MayQueen, or collect all Upas & Gadgets.</div>
      `;
    } else if (mainQuest) {
      const objsHtml = mainQuest.objectives
        .map((o) => {
          const done = gameState.isObjectiveDone(o.id);
          return `<div class="quest-obj ${done ? 'done' : ''}"><span>${done ? '✓' : '▸'}</span><span>${o.text}</span></div>`;
        })
        .join('');
      this.questCard.innerHTML = `
        <div class="quest-title">${mainQuest.title}</div>
        ${objsHtml}
      `;
    }
  }

  public updateFrame(
    playerX: number,
    playerZ: number,
    playerRotY: number,
    camYaw: number,
    npcs: MinimapNpcDot[]
  ): void {
    const fill = this.metaCard.querySelector('.stamina-bar-fill') as HTMLElement | null;
    if (fill) {
      fill.style.width = `${Math.round((gameState.data.stamina / gameState.data.maxStamina) * 100)}%`;
    }
    const timeEl = this.metaCard.querySelector('#hud-clock-text') as HTMLElement | null;
    if (timeEl) timeEl.textContent = gameState.getFormattedDateTime();

    if (this.sernAlertCard.style.display === 'block') {
      const bar = this.sernAlertCard.querySelector('.stamina-bar-fill') as HTMLElement | null;
      if (bar) bar.style.width = `${Math.min(100, this.sernAlertLevel)}%`;
    }

    this.drawCompass(playerX, playerZ, camYaw);

    // Draw Minimap
    const ctx = this.minimapCtx;
    const size = 166;
    const cx = size / 2;
    const cy = size / 2;
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#0d121d';
    ctx.fillRect(0, 0, size, size);

    const zone = gameState.data.zone;
    if (zone !== 'akihabara') {
      ctx.strokeStyle = '#ff7a1a';
      ctx.lineWidth = 2;
      ctx.strokeRect(24, 24, size - 48, size - 48);
      const scale = 8.5;
      const px = cx + playerX * scale;
      const pz = cy + playerZ * scale;

      for (const n of npcs) {
        if (n.zone !== zone) continue;
        ctx.fillStyle = n.color;
        ctx.beginPath();
        ctx.arc(cx + n.x * scale, cy + n.z * scale, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      const beacon = this.getActiveBeacon();
      if (beacon && beacon.zone === zone) {
        ctx.strokeStyle = '#ffd24d';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx + beacon.x * scale, cy + beacon.z * scale, 7, 0, Math.PI * 2);
        ctx.stroke();
      }

      this.drawPlayerArrow(ctx, px, pz, playerRotY);
      return;
    }

    const scale = 1.1;
    const toScreen = (wx: number, wz: number) => ({
      sx: cx + (wx - playerX) * scale,
      sy: cy + (wz - playerZ) * scale
    });

    if (realGeo.water.length > 0) {
      ctx.strokeStyle = '#1b4f6e';
      ctx.lineWidth = 18 * scale;
      ctx.beginPath();
      realGeo.water[0].points.forEach(([x, z], idx) => {
        const p = toScreen(x, z);
        if (idx === 0) ctx.moveTo(p.sx, p.sy);
        else ctx.lineTo(p.sx, p.sy);
      });
      ctx.stroke();
    }

    for (const r of realGeo.roads) {
      if (r.kind === 'footway') continue;
      const isMajor = r.kind === 'primary' || r.kind === 'secondary' || r.kind === 'tertiary';
      ctx.strokeStyle = isMajor ? '#384359' : '#232b3b';
      ctx.lineWidth = Math.max(1.5, r.width * 0.68 * scale);
      ctx.beginPath();
      r.points.forEach(([x, z], idx) => {
        const p = toScreen(x, z);
        if (idx === 0) ctx.moveTo(p.sx, p.sy);
        else ctx.lineTo(p.sx, p.sy);
      });
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(130, 146, 174, 0.28)';
    for (const b of realGeo.buildings) {
      if (Math.abs(b.center[0] - playerX) > 105 || Math.abs(b.center[1] - playerZ) > 105) continue;
      ctx.beginPath();
      b.polygon.forEach(([x, z], idx) => {
        const p = toScreen(x, z);
        if (idx === 0) ctx.moveTo(p.sx, p.sy);
        else ctx.lineTo(p.sx, p.sy);
      });
      ctx.closePath();
      ctx.fill();
    }

    for (const lm of LANDMARKS) {
      const p = toScreen(lm.x, lm.z);
      ctx.fillStyle = lm.color;
      ctx.fillRect(p.sx - 3, p.sy - 3, 6, 6);
    }

    for (const n of npcs) {
      if (n.zone !== 'akihabara') continue;
      const p = toScreen(n.x, n.z);
      ctx.fillStyle = '#3de0c8';
      ctx.beginPath();
      ctx.arc(p.sx, p.sy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    const qPos = this.getOutdoorBeaconPos();
    if (qPos) {
      const bp = toScreen(qPos.x, qPos.z);
      const clampedX = Math.max(10, Math.min(size - 10, bp.sx));
      const clampedY = Math.max(10, Math.min(size - 10, bp.sy));
      ctx.strokeStyle = '#ffd24d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(clampedX, clampedY, 6, 0, Math.PI * 2);
      ctx.stroke();
    }

    const wp = gameState.data.customWaypoint;
    if (wp) {
      const wpt = toScreen(wp.x, wp.z);
      const clampedX = Math.max(10, Math.min(size - 10, wpt.sx));
      const clampedY = Math.max(10, Math.min(size - 10, wpt.sy));
      ctx.strokeStyle = '#3de0c8';
      ctx.lineWidth = 2;
      ctx.strokeRect(clampedX - 4, clampedY - 4, 8, 8);
    }

    this.drawPlayerArrow(ctx, cx, cy, playerRotY);
  }

  private drawCompass(playerX: number, playerZ: number, camYaw: number): void {
    const ctx = this.compassCtx;
    const W = 400;
    const H = 40;
    ctx.clearRect(0, 0, W, H);

    // Camera forward vector: (-sin(camYaw), -cos(camYaw))
    const fwdX = -Math.sin(camYaw);
    const fwdZ = -Math.cos(camYaw);
    // Heading degrees clockwise from North (-Z): atan2(fwdX, -fwdZ)
    const heading = Math.atan2(fwdX, -fwdZ);
    const pxPerRad = 155;

    const wrapAngle = (a: number) => {
      let d = a;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      return d;
    };

    // Cardinal ticks
    const cardinals: Array<[string, number]> = [
      ['N', 0],
      ['NE', Math.PI * 0.25],
      ['E', Math.PI * 0.5],
      ['SE', Math.PI * 0.75],
      ['S', Math.PI],
      ['SW', -Math.PI * 0.75],
      ['W', -Math.PI * 0.5],
      ['NW', -Math.PI * 0.25]
    ];

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const [label, ang] of cardinals) {
      const diff = wrapAngle(ang - heading);
      if (Math.abs(diff) > 1.25) continue;
      const x = W / 2 + diff * pxPerRad;
      ctx.fillStyle = label === 'N' ? '#ff7a1a' : 'rgba(235, 240, 248, 0.78)';
      ctx.font = label.length === 1 ? 'bold 12px "Share Tech Mono", monospace' : '10px "Share Tech Mono", monospace';
      ctx.fillText(label, x, 12);
    }

    // Center tick
    ctx.fillStyle = '#ff7a1a';
    ctx.fillRect(W / 2 - 1, 0, 2, 6);

    if (gameState.data.zone !== 'akihabara') {
      ctx.fillStyle = '#ffd29d';
      ctx.font = '11px "Share Tech Mono", monospace';
      ctx.fillText('INDOORS', W / 2, 29);
      return;
    }

    const drawMarker = (tx: number, tz: number, symbol: string, col: string) => {
      const dx = tx - playerX;
      const dz = tz - playerZ;
      const dist = Math.hypot(dx, dz);
      const bearing = Math.atan2(dx, -dz);
      const diff = wrapAngle(bearing - heading);
      if (Math.abs(diff) > 1.22) return;
      const x = W / 2 + diff * pxPerRad;
      ctx.fillStyle = col;
      ctx.font = 'bold 11px "Share Tech Mono", monospace';
      ctx.fillText(`${symbol} ${Math.round(dist)}m`, x, 29);
    };

    const qPos = this.getOutdoorBeaconPos();
    if (qPos) drawMarker(qPos.x, qPos.z, '★', '#ffd24d');

    const wp = gameState.data.customWaypoint;
    if (wp) drawMarker(wp.x, wp.z, '◆', '#3de0c8');
  }

  private drawPlayerArrow(ctx: CanvasRenderingContext2D, x: number, y: number, rotY: number): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-rotY + Math.PI);
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 6);
    ctx.lineTo(0, 3);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
