import { CHARACTERS } from '../data/characters';
import { CharacterId, DialogueChoice, DialogueNode, Expression } from '../types/game';
import { loadCutoutSprite, renderCharacterPortraitSvg } from './Portraits';

const SG_LORE_KEYWORDS = [
  'PhoneWave',
  'D-Mails',
  'D-Mail',
  'IBN 5100',
  'SERN',
  'Reading Steiner',
  'Steins Gate',
  'Time Leap Machine',
  'Time Leap',
  'Operation Skuld',
  'Cyalume Saber',
  'Metal Upa',
  '42" CRT',
  'Christina',
  'Tutturu',
  'Dr. Nakabachi',
  'Rounders',
  'MayQueen+Nyan²'
];

function highlightLoreTerms(text: string): string {
  let out = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  for (const kw of SG_LORE_KEYWORDS) {
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(
      new RegExp(`(${escaped})`, 'g'),
      '<span class="vn-lore-tip">$1</span>'
    );
  }
  return out;
}

export class DialogueUI {
  private root: HTMLElement;
  private activeNode: DialogueNode | null = null;
  private lineIndex = 0;
  private partnerId: Exclude<CharacterId, 'okabe'> | null = null;
  private onChoiceCallback?: (choice: DialogueChoice) => void;
  private onCloseCallback?: () => void;

  constructor(root: HTMLElement) {
    this.root = root;
  }

  public isOpen(): boolean {
    return this.activeNode !== null;
  }

  public show(
    node: DialogueNode,
    onChoice: (choice: DialogueChoice) => void,
    onClose: () => void,
    partnerHint?: Exclude<CharacterId, 'okabe'>
  ): void {
    this.activeNode = node;
    this.lineIndex = 0;
    this.partnerId = partnerHint ?? this.detectPartner(node);
    this.onChoiceCallback = onChoice;
    this.onCloseCallback = onClose;

    // Preload chroma-keyed sprites for smooth rendering
    if (this.partnerId) void loadCutoutSprite(this.partnerId);
    void loadCutoutSprite('okabe');

    this.render();
  }

  private detectPartner(node: DialogueNode): Exclude<CharacterId, 'okabe'> | null {
    for (const line of node.lines) {
      if (line.speaker !== 'okabe' && line.speaker !== 'narrator') {
        return line.speaker;
      }
    }
    return null;
  }

  public advanceOrClose(): void {
    if (!this.activeNode) return;
    if (this.lineIndex < this.activeNode.lines.length - 1) {
      this.lineIndex++;
      this.render();
    } else if (!this.activeNode.choices || this.activeNode.choices.length === 0) {
      this.close();
    }
  }

  public close(): void {
    this.activeNode = null;
    this.partnerId = null;
    this.root.innerHTML = '';
    this.onCloseCallback?.();
  }

  private mountCutout(slotEl: HTMLElement, charId: CharacterId, expression: Expression, isActive: boolean): void {
    slotEl.className = `vn-sprite-slot ${isActive ? 'active' : 'dimmed'}`;
    slotEl.innerHTML = renderCharacterPortraitSvg(charId, expression);
    void loadCutoutSprite(charId).then((url) => {
      if (!url || !this.activeNode || !slotEl.isConnected) return;
      slotEl.innerHTML = `<img src="${url}" alt="${charId}" class="vn-cutout-img" />`;
    });
  }

  private render(): void {
    if (!this.activeNode) return;
    const line = this.activeNode.lines[this.lineIndex];
    const isLast = this.lineIndex === this.activeNode.lines.length - 1;

    let displayName = line.speakerName ?? 'Narrator';
    let jpTag = '';
    if (line.speaker === 'okabe') {
      displayName = '岡部倫太郎 • Okabe';
      jpTag = 'Lab Mem 001';
    } else if (line.speaker !== 'narrator') {
      const def = CHARACTERS[line.speaker];
      displayName = `${def.jpName} • ${def.name.split(' ')[0]}`;
      jpTag = def.labMemNo;
    }

    const choicesHtml =
      isLast && this.activeNode.choices && this.activeNode.choices.length > 0
        ? `<div class="vn-choices">
            ${this.activeNode.choices
              .map((c, idx) => `<button class="vn-choice-btn" data-choice-idx="${idx}">▸ ${c.label}</button>`)
              .join('')}
          </div>`
        : `<div class="vn-continue-hint">Click or press [Space] / [E] ▾</div>`;

    const hasOkabeInScene = this.activeNode.lines.some((l) => l.speaker === 'okabe');
    const partner = this.partnerId;

    this.root.innerHTML = `
      <div class="vn-backdrop">
        <div class="vn-sprites-stage">
          <div id="vn-slot-left" class="vn-sprite-slot"></div>
          <div id="vn-slot-right" class="vn-sprite-slot"></div>
        </div>
        <div class="vn-window-wrap">
          <div class="vn-hex-nameplate">
            <span class="vn-hex-name">${displayName}</span>
            ${jpTag ? `<span class="vn-hex-tag">${jpTag}</span>` : ''}
          </div>
          <div class="vn-window">
            <div class="vn-text">${highlightLoreTerms(line.text)}</div>
            ${choicesHtml}
            <div class="vn-bottom-vector"></div>
          </div>
        </div>
      </div>
    `;

    const leftSlot = this.root.querySelector('#vn-slot-left') as HTMLElement;
    const rightSlot = this.root.querySelector('#vn-slot-right') as HTMLElement;

    if (hasOkabeInScene && partner) {
      this.mountCutout(leftSlot, 'okabe', line.speaker === 'okabe' ? line.expression ?? 'neutral' : 'neutral', line.speaker === 'okabe');
      this.mountCutout(rightSlot, partner, line.speaker === partner ? line.expression ?? 'neutral' : 'neutral', line.speaker === partner);
    } else if (partner) {
      leftSlot.style.display = 'none';
      this.mountCutout(rightSlot, partner, line.expression ?? 'neutral', true);
    } else if (line.speaker === 'okabe') {
      rightSlot.style.display = 'none';
      this.mountCutout(leftSlot, 'okabe', line.expression ?? 'neutral', true);
    }

    const backdrop = this.root.querySelector('.vn-backdrop') as HTMLElement;
    backdrop.onclick = (e) => {
      const target = e.target as HTMLElement;
      if (target.closest('.vn-choice-btn')) return;
      this.advanceOrClose();
    };

    this.root.querySelectorAll('.vn-choice-btn').forEach((btn) => {
      (btn as HTMLButtonElement).onclick = () => {
        const idx = Number((btn as HTMLElement).dataset.choiceIdx);
        const choice = this.activeNode?.choices?.[idx];
        this.close();
        if (choice) this.onChoiceCallback?.(choice);
      };
    });
  }
}
