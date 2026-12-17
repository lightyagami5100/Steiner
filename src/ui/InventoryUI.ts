import { CHARACTERS } from '../data/characters';
import { FUTURE_GADGETS, UPA_CAPSULES } from '../data/gadgets';
import { SHOP_ITEMS } from '../data/items';
import { QUEST_DEFS } from '../data/quests';
import { audioEngine } from '../engine/AudioEngine';
import { gameState } from '../systems/GameState';
import { CharacterId } from '../types/game';

type JournalTab = 'quests' | 'gadgets' | 'upas' | 'labmems';

export class InventoryUI {
  private root: HTMLElement;
  private open = false;
  private tab: JournalTab = 'quests';

  constructor(
    root: HTMLElement,
    private handlers: {
      onCraftGadget: (gadgetId: number) => void;
      onToggleMute: () => void;
      onToggleBgm: () => void;
      onResetGame: () => void;
      onClose: () => void;
    }
  ) {
    this.root = root;
  }

  public isOpen(): boolean {
    return this.open;
  }

  public toggle(forceTab?: JournalTab): void {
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

  public render(): void {
    if (!this.open) return;
    let bodyHtml = '';

    if (this.tab === 'quests') {
      bodyHtml = QUEST_DEFS.map((q) => {
        const done = gameState.data.completedQuests.includes(q.id);
        const locked = q.isMain && q.chapter > gameState.data.chapter;
        return `
          <div class="phone-card" style="opacity:${locked ? 0.5 : 1};border-left:3px solid ${done ? '#3de0c8' : q.isMain ? '#ff7a1a' : '#79d8ff'}">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <strong style="font-size:16px;color:#ffd29d">${q.title}</strong>
              <span style="font-size:12px;color:${done ? '#3de0c8' : '#ffb875'}">${done ? 'COMPLETED' : locked ? 'LOCKED' : 'ACTIVE'}</span>
            </div>
            <div style="font-size:13px;color:#c9d3e3;margin:4px 0">${q.description}</div>
            ${q.objectives
              .map((o) => {
                const od = gameState.isObjectiveDone(o.id);
                return `<div style="font-size:13px;color:${od ? '#3de0c8' : '#eef2fa'}">${od ? '✓' : '▸'} ${o.text}</div>`;
              })
              .join('')}
            <div style="font-size:12px;color:#8fa3bf;margin-top:4px">Reward: ${q.rewardText}</div>
          </div>
        `;
      }).join('');
    } else if (this.tab === 'gadgets') {
      bodyHtml = `
        <div style="margin-bottom:12px;display:flex;justify-content:space-between;align-items:center">
          <span>Available Electric Town Parts: <strong style="color:#3de0c8">${gameState.data.parts}</strong></span>
          <span style="font-size:12px;color:#9eb0cc">Crafted gadgets appear on the Future Gadget Lab 2F shelf!</span>
        </div>
        <div class="grid-2">
          ${FUTURE_GADGETS.map((fg) => {
            const crafted = gameState.data.craftedGadgets.includes(fg.id);
            const canCraft = !crafted && !fg.storyUnlockedOnly && gameState.data.parts >= fg.costParts;
            return `
              <div class="phone-card" style="border-left:3px solid ${crafted ? '#3de0c8' : '#ff7a1a'}">
                <div style="display:flex;justify-content:space-between">
                  <strong style="color:#ffb875">${fg.code}: ${fg.name}</strong>
                  <span style="font-size:12px;color:${crafted ? '#3de0c8' : '#9eb0cc'}">${crafted ? 'OWNED' : `${fg.costParts} Parts`}</span>
                </div>
                <div style="font-size:11px;color:#9eb0cc">${fg.jpName}</div>
                <div style="font-size:13px;color:#dce3ef;margin:6px 0">${fg.description}</div>
                ${
                  crafted
                    ? '<div style="font-size:12px;color:#3de0c8">✓ Displayed in Lab</div>'
                    : fg.storyUnlockedOnly
                      ? '<div style="font-size:12px;color:#9eb0cc">Already stationed in Lab</div>'
                      : `<button class="sg-btn ${canCraft ? 'primary' : ''}" data-craft-id="${fg.id}" ${canCraft ? '' : 'disabled'}>Craft (${fg.costParts} Parts)</button>`
                }
              </div>
            `;
          }).join('')}
        </div>
      `;
    } else if (this.tab === 'upas') {
      bodyHtml = `
        <div style="margin-bottom:10px;color:#cbd5e6">
          Upas Collected: <strong>${gameState.data.collectedUpas.length} / ${UPA_CAPSULES.length}</strong> — Spin Gachapon machines (¥100) across Akihabara or defeat Faris at RaiNet!
        </div>
        <div class="grid-2">
          ${UPA_CAPSULES.map((u) => {
            const owned = gameState.data.collectedUpas.includes(u.id);
            return `
              <div class="phone-card" style="border-left:4px solid ${u.color};opacity:${owned ? 1 : 0.6}">
                <div style="display:flex;justify-content:space-between">
                  <strong style="color:${u.color}">${owned ? u.name : '??? Upa'}</strong>
                  <span style="font-size:11px;color:#ffd29d">${u.rarity}</span>
                </div>
                <div style="font-size:13px;color:#dce3ef;margin:4px 0">${owned ? u.description : `Hint: ${u.locationHint}`}</div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    } else {
      const ownedItems = Object.entries(gameState.data.items).filter(([, qty]) => qty > 0);
      const bagHtml =
        ownedItems.length === 0
          ? '<div style="font-size:12px;color:#9eb0cc">No snacks or gifts in bag yet. Visit MayQueen+Nyan² or the Akiba Junk & Gift Stall!</div>'
          : ownedItems
              .map(([id, qty]) => {
                const def = SHOP_ITEMS.find((i) => i.id === id);
                if (!def) return '';
                return `
                  <div style="display:flex;justify-content:space-between;align-items:center;padding:5px 0;border-bottom:1px solid rgba(255,255,255,0.08)">
                    <span style="font-size:13px;color:#eef2fa">${def.name} ×${qty}</span>
                    ${
                      def.staminaRestore
                        ? `<button class="sg-btn" data-eat-id="${id}" style="padding:2px 8px;font-size:11px">Eat (+${def.staminaRestore} Sta)</button>`
                        : '<span style="font-size:11px;color:#ff9ad1">Talk to Lab Mem to Gift</span>'
                    }
                  </div>
                `;
              })
              .join('');

      bodyHtml = `
        <div class="phone-card" style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px">
          <div>
            <strong>Lab Stash & Quick Audio</strong>
            <div style="font-size:13px;color:#cbd5e6">Dk Pepper Cans: ${gameState.data.dkPepperCount} • RaiNet Wins: ${gameState.data.rainetWins} • Yen: ¥${gameState.data.yen.toLocaleString()}</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="sg-btn" id="btn-drink-dk" ${gameState.data.dkPepperCount > 0 ? '' : 'disabled'}>Drink Dk Pepper</button>
            <button class="sg-btn" id="btn-toggle-bgm">BGM: ${gameState.data.bgmEnabled ? 'ON' : 'OFF'}</button>
            <button class="sg-btn" id="btn-toggle-mute">Audio: ${gameState.data.soundMuted ? 'MUTED' : 'ON'}</button>
            <button class="sg-btn" id="btn-reset-save" style="border-color:#ff4c58">Reset Save</button>
          </div>
        </div>
        <div class="phone-card" style="margin-bottom:12px">
          <strong style="color:#3de0c8">Backpack (Snacks & Lab Mem Gifts)</strong>
          <div style="margin-top:6px">${bagHtml}</div>
        </div>
        <div class="grid-2">
          ${(Object.keys(CHARACTERS) as Array<Exclude<CharacterId, 'okabe'>>)
            .map((cid) => {
              const def = CHARACTERS[cid];
              const aff = gameState.data.affinity[cid] ?? 0;
              return `
                <div class="phone-card" style="display:flex;gap:10px;align-items:center">
                  <img src="/assets/characters/${cid}_full.png" alt="${def.name}" style="width:48px;height:66px;object-fit:contain;border-radius:4px;background:rgba(255,255,255,0.04)" />
                  <div style="flex:1">
                    <div style="display:flex;justify-content:space-between">
                      <strong style="color:#ffd29d">${def.name}</strong>
                      <span style="font-size:12px;color:#ff82c4">${def.labMemNo} • ${aff}%</span>
                    </div>
                    <div style="font-size:12px;color:#9eb0cc">${def.title}</div>
                    <div class="stamina-bar-bg"><div class="stamina-bar-fill" style="width:${aff}%;background:#ff82c4"></div></div>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      `;
    }

    this.root.innerHTML = `
      <div class="modal-overlay">
        <div class="modal-panel">
          <div class="modal-header">
            <h2>FUTURE GADGET LAB JOURNAL</h2>
            <div style="display:flex;gap:8px">
              <button class="sg-btn ${this.tab === 'quests' ? 'primary' : ''}" data-jtab="quests">Quests</button>
              <button class="sg-btn ${this.tab === 'gadgets' ? 'primary' : ''}" data-jtab="gadgets">Gadgets #1-#8</button>
              <button class="sg-btn ${this.tab === 'upas' ? 'primary' : ''}" data-jtab="upas">Upas</button>
              <button class="sg-btn ${this.tab === 'labmems' ? 'primary' : ''}" data-jtab="labmems">Lab Mems & Bag</button>
              <button class="sg-btn" id="journal-close">Close [J]</button>
            </div>
          </div>
          <div class="modal-body">${bodyHtml}</div>
        </div>
      </div>
    `;

    this.root.querySelectorAll('[data-jtab]').forEach((b) => {
      (b as HTMLButtonElement).onclick = () => {
        this.tab = (b as HTMLElement).dataset.jtab as JournalTab;
        this.render();
      };
    });
    this.root.querySelectorAll('[data-craft-id]').forEach((b) => {
      (b as HTMLButtonElement).onclick = () => {
        const id = Number((b as HTMLElement).dataset.craftId);
        audioEngine.playQuestComplete();
        this.handlers.onCraftGadget(id);
        this.render();
      };
    });
    this.root.querySelectorAll('[data-eat-id]').forEach((b) => {
      (b as HTMLButtonElement).onclick = () => {
        const id = (b as HTMLElement).dataset.eatId!;
        if (gameState.useFoodItem(id)) {
          audioEngine.playShopPurchase();
          this.render();
        }
      };
    });
    this.root.querySelector('#btn-drink-dk')?.addEventListener('click', () => {
      gameState.drinkDkPepper();
      this.render();
    });
    this.root.querySelector('#btn-toggle-bgm')?.addEventListener('click', () => {
      this.handlers.onToggleBgm();
      this.render();
    });
    this.root.querySelector('#btn-toggle-mute')?.addEventListener('click', () => {
      this.handlers.onToggleMute();
      this.render();
    });
    this.root.querySelector('#btn-reset-save')?.addEventListener('click', () => {
      this.close();
      this.handlers.onResetGame();
    });
    this.root.querySelector('#journal-close')?.addEventListener('click', () => this.close());
    this.root.querySelector('.modal-overlay')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) this.close();
    });
  }
}
