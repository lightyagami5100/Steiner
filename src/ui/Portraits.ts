import { CharacterId, Expression } from '../types/game';

interface Palette {
  hair: string;
  outfit: string;
  accent: string;
  skin: string;
  eyes: string;
  glasses?: boolean;
  hat?: 'mayuri' | 'daru' | 'cat';
  labCoat?: boolean;
}

const PALETTES: Record<CharacterId, Palette> = {
  okabe: { hair: '#1d1917', outfit: '#f3f5fa', accent: '#232833', skin: '#f6d6c1', eyes: '#54453d', labCoat: true },
  kurisu: { hair: '#9e3e32', outfit: '#cbb48e', accent: '#b82525', skin: '#f9dcd0', eyes: '#3e5c82' },
  mayuri: { hair: '#252936', outfit: '#73c3f0', accent: '#ffffff', skin: '#fae0d0', eyes: '#3d6ea8', hat: 'mayuri' },
  daru: { hair: '#4a3525', outfit: '#5b8a42', accent: '#e8b948', skin: '#f3d2bc', eyes: '#4a3b30', glasses: true, hat: 'daru' },
  suzuha: { hair: '#6b4530', outfit: '#487556', accent: '#d45a3d', skin: '#f3cfb6', eyes: '#4b7396' },
  faris: { hair: '#e87fa8', outfit: '#232433', accent: '#ff96cd', skin: '#fce3d4', eyes: '#c4457b', hat: 'cat' },
  luka: { hair: '#191d2b', outfit: '#f5f5f7', accent: '#d92b2b', skin: '#fce5d5', eyes: '#2d3a54' },
  moeka: { hair: '#9e606b', outfit: '#2d3140', accent: '#72a3ff', skin: '#f7d8c9', eyes: '#8c3b4a', glasses: true },
  braun: { hair: '#2a221d', outfit: '#5c4b3b', accent: '#d98a36', skin: '#dfb08c', eyes: '#332721' }
};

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
      ? '<path d="M74 86 L92 92 M126 86 L108 92" stroke="#2a1d19" stroke-width="3" stroke-linecap="round"/>'
      : expression === 'surprised'
        ? '<path d="M74 82 Q83 76 92 82 M108 82 Q117 76 126 82" stroke="#2a1d19" stroke-width="2.5" fill="none"/>'
        : '<path d="M75 87 Q83 84 91 87 M109 87 Q117 84 125 87" stroke="#2a1d19" stroke-width="2.2" fill="none"/>';

  const blush =
    expression === 'blush'
      ? '<ellipse cx="76" cy="114" rx="8" ry="4" fill="#ff738f" opacity="0.45"/><ellipse cx="124" cy="114" rx="8" ry="4" fill="#ff738f" opacity="0.45"/>'
      : '';

  const longBackHair =
    charId === 'kurisu' || charId === 'luka' || charId === 'moeka'
      ? `<path d="M56 76 Q50 155 62 195 L138 195 Q150 155 144 76 Z" fill="${p.hair}"/>`
      : charId === 'faris'
        ? `<path d="M44 82 Q30 150 44 195 L68 180 Z M156 82 Q170 150 156 195 L132 180 Z" fill="${p.hair}"/>`
        : '';

  const hatSvg =
    p.hat === 'mayuri'
      ? `<ellipse cx="100" cy="54" rx="56" ry="15" fill="${p.accent}" stroke="#89b8d9" stroke-width="2"/><path d="M68 54 Q100 22 132 54 Z" fill="${p.outfit}"/>`
      : p.hat === 'daru'
        ? `<path d="M62 64 Q100 28 138 64 Z" fill="${p.accent}"/><rect x="64" y="60" width="84" height="10" rx="4" fill="#b88421"/>`
        : p.hat === 'cat'
          ? `<polygon points="62,64 72,30 88,54" fill="#232433"/><polygon points="138,64 128,30 112,54" fill="#232433"/><polygon points="67,58 73,38 83,53" fill="#ff96cd"/><polygon points="133,58 127,38 117,53" fill="#ff96cd"/>`
          : '';

  const glassesSvg = p.glasses
    ? '<rect x="70" y="94" width="24" height="15" rx="3" fill="none" stroke="#dbe6f5" stroke-width="2.2"/><rect x="106" y="94" width="24" height="15" rx="3" fill="none" stroke="#dbe6f5" stroke-width="2.2"/><line x1="94" y1="101" x2="106" y2="101" stroke="#dbe6f5" stroke-width="2"/>'
    : '';

  return `
    <svg viewBox="0 0 200 220" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bg-${charId}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#192133" stop-opacity="0.72"/>
          <stop offset="100%" stop-color="#0b0d14" stop-opacity="0.92"/>
        </linearGradient>
      </defs>
      <rect x="6" y="6" width="188" height="208" rx="14" fill="url(#bg-${charId})" stroke="rgba(255,122,26,0.45)" stroke-width="2"/>
      ${longBackHair}
      <path d="M46 214 L58 154 Q100 140 142 154 L154 214 Z" fill="${p.outfit}"/>
      <polygon points="92,150 108,150 104,205 96,205" fill="${p.accent}"/>
      <rect x="91" y="132" width="18" height="24" rx="6" fill="${p.skin}"/>
      <path d="M64 82 Q64 46 100 46 Q136 46 136 82 L134 118 Q130 142 100 144 Q70 142 66 118 Z" fill="${p.skin}"/>
      <path d="M58 84 Q60 36 100 36 Q140 36 142 84 Q124 64 108 78 Q92 60 76 78 Z" fill="${p.hair}"/>
      ${hatSvg}
      ${brows}
      <ellipse cx="82" cy="102" rx="7" ry="8" fill="#ffffff"/>
      <ellipse cx="118" cy="102" rx="7" ry="8" fill="#ffffff"/>
      <circle cx="82" cy="102" r="4.8" fill="${p.eyes}"/>
      <circle cx="118" cy="102" r="4.8" fill="${p.eyes}"/>
      <circle cx="84" cy="100" r="1.8" fill="#ffffff"/>
      <circle cx="120" cy="100" r="1.8" fill="#ffffff"/>
      ${glassesSvg}
      ${blush}
      ${mouth}
    </svg>
  `;
}

