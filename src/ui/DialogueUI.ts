import { CHARACTERS } from '../data/characters';
import { DialogueChoice, DialogueNode } from '../types/game';
import { renderCharacterPortraitSvg } from './Portraits';

export class DialogueUI {
  private root: HTMLElement;
  private activeNode: DialogueNode | null = null;
  private lineIndex = 0;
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
    onClose: () => void
  ): void {
    this.activeNode = node;
    this.lineIndex = 0;
    this.onChoiceCallback = onChoice;
    this.onCloseCallback = onClose;
    this.render();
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
    this.root.innerHTML = '';
    this.onCloseCallback?.();
  }

  private render(): void {
    if (!this.activeNode) return;
    const line = this.activeNode.lines[this.lineIndex];
    const isLast = this.lineIndex === this.activeNode.lines.length - 1;

    let displayName = line.speakerName ?? 'Narrator';
    let badge = '';
    let portraitHtml = '';

    if (line.speaker === 'okabe') {
      displayName = 'Okabe Rintarou (Hououin Kyouma)';
      badge = 'Lab Mem 001';
      portraitHtml = renderCharacterPortraitSvg('okabe', line.expression ?? 'neutral');
    } else if (line.speaker !== 'narrator') {
      const def = CHARACTERS[line.speaker];
      displayName = def.name;
      badge = def.labMemNo;
      portraitHtml = renderCharacterPortraitSvg(line.speaker, line.expression ?? 'neutral');
    }

    const choicesHtml =
      isLast && this.activeNode.choices && this.activeNode.choices.length > 0
        ? `<div class="vn-choices">
            ${this.activeNode.choices
              .map((c, idx) => `<button class="vn-choice-btn" data-choice-idx="${idx}">▸ ${c.label}</button>`)
              .join('')}
          </div>`
        : `<div style="text-align:right;font-size:13px;color:#ffb875;margin-top:8px">Click or press [Space]/[E] to continue ▾</div>`;

    this.root.innerHTML = `
      <div class="vn-backdrop">
        <div class="vn-stage">
          ${portraitHtml ? `<div class="vn-portrait-wrap">${portraitHtml}</div>` : ''}
          <div class="vn-box">
            <div class="vn-speaker-row">
              <span class="vn-speaker-name">${displayName}</span>
              ${badge ? `<span class="vn-speaker-tag">${badge}</span>` : ''}
            </div>
            <div class="vn-text">${line.text}</div>
            ${choicesHtml}
          </div>
        </div>
      </div>
    `;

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

