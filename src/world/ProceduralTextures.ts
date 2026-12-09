import * as THREE from 'three';

export interface BillboardSet {
  moe: THREE.MeshStandardMaterial;
  austere: THREE.MeshStandardMaterial;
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

  // Decorative Akihabara corner slashes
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
): THREE.MeshStandardMaterial {
  const tex = createSignTexture(bg, border, title, subtitle, textColor, subColor);
  return new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: new THREE.Color('#ffffff'),
    emissiveIntensity,
    roughness: 0.4
  });
}

export function createAsphaltTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#252932';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2400; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  // Dashed white lane line
  ctx.fillStyle = '#e5e7eb';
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
  ctx.fillStyle = '#8b8e94';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#6f737a';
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
  const cols = 4;
  const padX = 16;
  const winW = (256 - padX * (cols + 1)) / cols;
  const rowH = 512 / floors;
  for (let r = 0; r < floors; r++) {
    for (let c = 0; c < cols; c++) {
      const lit = (r * 7 + c * 3) % 5 !== 0;
      ctx.fillStyle = lit ? windowGlow : '#1c2433';
      ctx.fillRect(padX + c * (winW + padX), r * rowH + 10, winW, rowH - 20);
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(padX + c * (winW + padX), r * rowH + 10, winW, rowH - 20);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWhiteboardTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#f2f4f0';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#9aa1a8';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 248);

  ctx.fillStyle = '#1d2b44';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('Kerr Black Hole Singularity & D-Mail', 24, 38);

  ctx.strokeStyle = '#d93838';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(40, 110);
  ctx.bezierCurveTo(150, 50, 260, 175, 450, 95);
  ctx.stroke();

  ctx.strokeStyle = '#1b7f79';
  ctx.beginPath();
  ctx.moveTo(40, 155);
  ctx.bezierCurveTo(180, 120, 320, 185, 460, 150);
  ctx.stroke();

  ctx.fillStyle = '#d93838';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('α: 0.571024%  --->  SG: 1.048596%', 40, 215);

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

