import * as THREE from 'three';
import { createToonMaterial } from '../engine/AnimeMaterials';

export interface BillboardSet {
  moe: THREE.MeshToonMaterial;
  austere: THREE.MeshToonMaterial;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

export function createSignTexture(
  bg: string,
  border: string,
  title: string,
  subtitle: string,
  textColor = '#ffffff',
  subColor = '#ffd573',
  w = 512,
  h = 256
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(w, h);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = border;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  ctx.fillStyle = border;
  ctx.fillRect(16, 16, 48, 8);
  ctx.fillRect(w - 64, h - 24, 48, 8);

  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${Math.floor(h * 0.25)}px "Noto Sans JP", "Rajdhani", sans-serif`;
  ctx.fillText(title, w / 2, h * 0.42, w - 40);

  ctx.fillStyle = subColor;
  ctx.font = `700 ${Math.floor(h * 0.14)}px "Share Tech Mono", monospace`;
  ctx.fillText(subtitle, w / 2, h * 0.72, w - 40);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSignMaterial(
  bg: string,
  border: string,
  title: string,
  subtitle: string,
  emissiveIntensity = 0.45,
  textColor = '#ffffff',
  subColor = '#ffd573'
): THREE.MeshToonMaterial {
  const tex = createSignTexture(bg, border, title, subtitle, textColor, subColor);
  return createToonMaterial({
    map: tex,
    color: '#ffffff',
    emissive: '#ffffff',
    emissiveMap: tex,
    emissiveIntensity,
    noOutline: true
  });
}

export function createAsphaltTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#33363d';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  ctx.fillStyle = '#ebeae2';
  for (let y = 16; y < 512; y += 64) {
    ctx.fillRect(252, y, 8, 36);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 14);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSidewalkTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#9e9b93';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#6c6a63';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBuildingFacadeTexture(baseColor: string, windowGlow: string, floors = 8): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 512);
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 512);

  // Subtle White Fox anime concrete seam lines
  ctx.strokeStyle = 'rgba(25, 22, 24, 0.24)';
  ctx.lineWidth = 2;
  const rowH = 512 / floors;
  for (let r = 0; r < floors; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * rowH);
    ctx.lineTo(256, r * rowH);
    ctx.stroke();
  }

  const cols = 4;
  const padX = 16;
  const winW = (256 - padX * (cols + 1)) / cols;
  for (let r = 0; r < floors; r++) {
    for (let c = 0; c < cols; c++) {
      const lit = (r * 7 + c * 3) % 5 !== 0;
      const wx = padX + c * (winW + padX);
      const wy = r * rowH + 10;
      const wh = rowH - 20;
      ctx.fillStyle = lit ? windowGlow : '#2b323d';
      ctx.fillRect(wx, wy, winW, wh);

      // Anime window diagonal sky reflection slash
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.beginPath();
      ctx.moveTo(wx + 2, wy + 2);
      ctx.lineTo(wx + winW * 0.65, wy + 2);
      ctx.lineTo(wx + 2, wy + wh * 0.72);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#1b1819';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(wx, wy, winW, wh);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSaturnCalendarTexture(): THREE.CanvasTexture {
  // Matches Reference Image 1 ("Newp..." ringed Saturn calendar behind sofa)
  const [canvas, ctx] = makeCanvas(256, 360);
  ctx.fillStyle = '#d9d8cf';
  ctx.fillRect(0, 0, 256, 360);

  // Top astronomy art panel
  ctx.fillStyle = '#2b3840';
  ctx.fillRect(14, 14, 228, 175);

  // Stars
  ctx.fillStyle = '#eae8d8';
  for (const [sx, sy] of [
    [40, 42],
    [195, 50],
    [72, 132],
    [215, 118],
    [155, 36]
  ]) {
    ctx.fillRect(sx, sy, 3, 3);
  }

  // Ringed Saturn planet
  ctx.fillStyle = '#b8a978';
  ctx.beginPath();
  ctx.arc(132, 92, 34, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#dfd3a4';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(132, 92, 62, 15, -0.28, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#191c20';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillText('Newp', 22, 178);

  // Monthly calendar grid
  ctx.strokeStyle = '#474a4d';
  ctx.lineWidth = 2;
  for (let r = 0; r <= 5; r++) {
    ctx.beginPath();
    ctx.moveTo(18, 205 + r * 26);
    ctx.lineTo(238, 205 + r * 26);
    ctx.stroke();
  }
  for (let c = 0; c <= 7; c++) {
    ctx.beginPath();
    ctx.moveTo(18 + c * 31.4, 205);
    ctx.lineTo(18 + c * 31.4, 335);
    ctx.stroke();
  }

  ctx.strokeStyle = '#1f2022';
  ctx.lineWidth = 5;
  ctx.strokeRect(2, 2, 252, 356);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWhiteboardTexture(): THREE.CanvasTexture {
  // Matches Reference Image 1 whiteboard (flowcharts, sticky notes, diagrams)
  const [canvas, ctx] = makeCanvas(512, 280);
  ctx.fillStyle = '#dedfd8';
  ctx.fillRect(0, 0, 512, 280);
  ctx.strokeStyle = '#686b68';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 502, 270);

  // Sticky note & flowchart boxes
  ctx.fillStyle = '#ebd77a';
  ctx.fillRect(28, 32, 48, 38);
  ctx.strokeStyle = '#2a2e33';
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 32, 48, 38);

  ctx.strokeStyle = '#2d455e';
  ctx.lineWidth = 3;
  ctx.strokeRect(102, 32, 165, 44);
  ctx.strokeRect(295, 34, 175, 42);
  ctx.strokeRect(120, 125, 190, 65);

  ctx.fillStyle = '#263240';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('Kerr Singularity', 114, 58);
  ctx.fillText('PhoneWave (temp)', 308, 59);
  ctx.fillText('α:0.571% -> SG:1.048%', 128, 160);

  ctx.strokeStyle = '#a83434';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(45, 222);
  ctx.bezierCurveTo(150, 185, 310, 245, 470, 200);
  ctx.stroke();

  // Marker tray at bottom
  ctx.fillStyle = '#4e524f';
  ctx.fillRect(340, 260, 140, 14);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createAcousticCeilingTexture(): THREE.CanvasTexture {
  // Matches Reference Image 3 Radio Kaikan illuminated grid ceiling
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#4f554e';
  ctx.fillRect(0, 0, 512, 512);
  const step = 64;
  for (let y = 0; y < 512; y += step) {
    for (let x = 0; x < 512; x += step) {
      const isLight = (x / step + y / step) % 2 === 0 && (x / step) % 2 === 0;
      ctx.fillStyle = isLight ? '#d8e0d5' : '#636860';
      ctx.fillRect(x + 4, y + 4, step - 8, step - 8);
      ctx.strokeStyle = '#262926';
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, step, step);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createStonePillarTexture(): THREE.CanvasTexture {
  // Matches Reference Image 3 Radio Kaikan textured stone pillar
  const [canvas, ctx] = makeCanvas(256, 512);
  ctx.fillStyle = '#807067';
  ctx.fillRect(0, 0, 256, 512);
  const colors = ['#6b5d54', '#948379', '#5a4e47', '#8a7a70'];
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(Math.random() * 246, Math.random() * 500, 12 + Math.random() * 18, 8 + Math.random() * 14);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCrtScreenTexture(isOn: boolean): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 192);
  ctx.fillStyle = isOn ? '#122938' : '#0a0b0e';
  ctx.fillRect(0, 0, 256, 192);
  if (isOn) {
    for (let y = 0; y < 192; y += 4) {
      ctx.fillStyle = y % 8 === 0 ? 'rgba(90, 230, 255, 0.22)' : 'rgba(255, 160, 60, 0.08)';
      ctx.fillRect(0, y, 256, 2);
    }
    ctx.fillStyle = '#73f0ff';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('CH-042 ACTIVE', 44, 88);
    ctx.fillStyle = '#ff9838';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('KERR LIFTER READY', 46, 118);
  } else {
    ctx.fillStyle = '#252930';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('NO SIGNAL [OFF]', 48, 100);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
