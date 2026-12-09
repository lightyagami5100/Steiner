import { CharacterId, Expression } from '../types/game';

interface Palette {
  hair: string;
  outfit: string;
  accent: string;
  skin: string;
  eyes: string;
  glasses?: boolean;
  hat?: 'mayuri' | 'daru' | 'cat';
}

const PALETTES: Record<CharacterId, Palette> = {
  okabe: { hair: '#1b1a1f', outfit: '#edf0f5', accent: '#7d8287', skin: '#f2d3be', eyes: '#785038' },
  kurisu: { hair: '#8c3128', outfit: '#c9b38f', accent: '#b82525', skin: '#f7d9c6', eyes: '#485999' },
  mayuri: { hair: '#1f2b30', outfit: '#73c3f0', accent: '#f2bfd1', skin: '#fae1cf', eyes: '#489cd6', hat: 'mayuri' },
  daru: { hair: '#4d3728', outfit: '#5b8a42', accent: '#e8b648', skin: '#f0ceba', eyes: '#4d3a2f', glasses: true, hat: 'daru' },
  suzuha: { hair: '#6b4d3b', outfit: '#334663', accent: '#d45a3d', skin: '#f0cdb6', eyes: '#4673a3' },
  faris: { hair: '#e67da8', outfit: '#232433', accent: '#ff96cd', skin: '#fbe1d3', eyes: '#cf4885', hat: 'cat' },
  luka: { hair: '#1d2d2a', outfit: '#f5f5f7', accent: '#c92a2a', skin: '#fae2d2', eyes: '#755373' },
  moeka: { hair: '#8f5963', outfit: '#2d3140', accent: '#72a3ff', skin: '#f2d3c4', eyes: '#824658', glasses: true },
  braun: { hair: '#26201c', outfit: '#5c4b3b', accent: '#d98a36', skin: '#dbae8c', eyes: '#3a2b22' }
};

const spriteCache = new Map<CharacterId, string>();
const spritePending = new Map<CharacterId, Promise<string | null>>();

export function loadCutoutSprite(charId: CharacterId): Promise<string | null> {
  const cached = spriteCache.get(charId);
  if (cached) return Promise.resolve(cached);

  const existing = spritePending.get(charId);
  if (existing) return existing;

  const task = new Promise<string | null>((resolve) => {
    const url = `/assets/sprites/${charId}.png`;
    const img = new Image();
    img.onload = () => {
      spriteCache.set(charId, url);
      resolve(url);
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });

  spritePending.set(charId, task);
  return task;
}

export function renderCharacterPortraitSvg(charId: CharacterId, expression: Expression = 'neutral'): string {
  const p = PALETTES[charId];
  const mouth =
    expression === 'happy'
      ? '<path d="M88 124 Q100 136 112 124" stroke="#7a3232" stroke-width="3" fill="none" stroke-linecap="round"/>'
      : expression === 'surprised'
        ? '<ellipse cx="100" cy="126" rx="6" ry="7" fill="#7a3232"/>'
        : expression === 'mad'
          ? '<path d="M88 128 Q100 120 112 128" stroke="#7a3232" stroke-width="3" fill="none" stroke-linecap="round"/>'
          : '<path d="M90 126 Q100 129 110 126" stroke="#7a3232" stroke-width="2.5" fill="none" stroke-linecap="round"/>';

  const brows =
    expression === 'mad' || expression === 'serious'
      ? '<path d="M74 86 L92 92 M126 86 L108 92" stroke="#1e1715" stroke-width="3" stroke-linecap="round"/>'
      : expression === 'surprised'
        ? '<path d="M74 82 Q83 76 92 82 M108 82 Q117 76 126 82" stroke="#1e1715" stroke-width="2.5" fill="none"/>'
        : '<path d="M75 87 Q83 84 91 87 M109 87 Q117 84 125 87" stroke="#1e1715" stroke-width="2.2" fill="none"/>';

  const blush =
    expression === 'blush'
      ? '<ellipse cx="76" cy="114" rx="8" ry="4" fill="#ff738f" opacity="0.45"/><ellipse cx="124" cy="114" rx="8" ry="4" fill="#ff738f" opacity="0.45"/>'
      : '';

  const longBackHair =
    charId === 'kurisu' || charId === 'luka' || charId === 'moeka'
      ? `<path d="M56 76 Q50 155 62 195 L138 195 Q150 155 144 76 Z" fill="${p.hair}" stroke="#191618" stroke-width="2"/>`
      : charId === 'faris'
        ? `<path d="M44 82 Q30 150 44 195 L68 180 Z M156 82 Q170 150 156 195 L132 180 Z" fill="${p.hair}" stroke="#191618" stroke-width="2"/>`
        : '';

  const hatSvg =
    p.hat === 'mayuri'
      ? `<ellipse cx="100" cy="54" rx="56" ry="15" fill="#8abce0" stroke="#191618" stroke-width="2"/><path d="M68 54 Q100 22 132 54 Z" fill="#8abce0" stroke="#191618" stroke-width="2"/><path d="M70 50 Q100 56 130 50" stroke="#f2bfd1" stroke-width="5" fill="none"/>`
      : p.hat === 'daru'
        ? `<path d="M62 64 Q100 28 138 64 Z" fill="${p.accent}" stroke="#191618" stroke-width="2"/><rect x="64" y="60" width="84" height="10" rx="4" fill="#b88421" stroke="#191618" stroke-width="1.5"/>`
        : p.hat === 'cat'
          ? `<polygon points="62,64 72,30 88,54" fill="#232433" stroke="#191618" stroke-width="2"/><polygon points="138,64 128,30 112,54" fill="#232433" stroke="#191618" stroke-width="2"/><polygon points="67,58 73,38 83,53" fill="#ff96cd"/><polygon points="133,58 127,38 117,53" fill="#ff96cd"/>`
          : '';

  const glassesSvg = p.glasses
    ? '<rect x="70" y="94" width="24" height="15" rx="3" fill="none" stroke="#dbe6f5" stroke-width="2.2"/><rect x="106" y="94" width="24" height="15" rx="3" fill="none" stroke="#dbe6f5" stroke-width="2.2"/><line x1="94" y1="101" x2="106" y2="101" stroke="#dbe6f5" stroke-width="2"/>'
    : '';

  return `
    <svg viewBox="0 0 200 220" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
      ${longBackHair}
      <path d="M46 214 L58 154 Q100 140 142 154 L154 214 Z" fill="${p.outfit}" stroke="#191618" stroke-width="2.5"/>
      <polygon points="92,150 108,150 104,205 96,205" fill="${p.accent}"/>
      <rect x="91" y="132" width="18" height="24" rx="6" fill="${p.skin}" stroke="#191618" stroke-width="1.8"/>
      <path d="M64 82 Q64 46 100 46 Q136 46 136 82 L134 118 Q130 142 100 144 Q70 142 66 118 Z" fill="${p.skin}" stroke="#191618" stroke-width="2.2"/>
      <path d="M58 84 Q60 36 100 36 Q140 36 142 84 Q124 64 108 78 Q92 60 76 78 Z" fill="${p.hair}" stroke="#191618" stroke-width="2"/>
      ${hatSvg}
      ${brows}
      <ellipse cx="82" cy="102" rx="7.5" ry="8.5" fill="#ffffff" stroke="#191618" stroke-width="1.6"/>
      <ellipse cx="118" cy="102" rx="7.5" ry="8.5" fill="#ffffff" stroke="#191618" stroke-width="1.6"/>
      <circle cx="82" cy="102" r="5" fill="${p.eyes}"/>
      <circle cx="118" cy="102" r="5" fill="${p.eyes}"/>
      <circle cx="82" cy="102" r="3.4" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="1"/>
      <circle cx="118" cy="102" r="3.4" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="1"/>
      <circle cx="84" cy="100" r="1.8" fill="#ffffff"/>
      <circle cx="120" cy="100" r="1.8" fill="#ffffff"/>
      ${glassesSvg}
      ${blush}
      ${mouth}
    </svg>
  `;
}
