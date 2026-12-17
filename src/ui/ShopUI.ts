import { SHOP_ITEMS } from '../data/items';
import { audioEngine } from '../engine/AudioEngine';
import { gameState } from '../systems/GameState';

export type ShopMode = 'mayqueen' | 'akiba_stall' | 'lab_sofa';

export class ShopUI {
  private root: HTMLElement;
  private open = false;
  private mode: ShopMode = 'mayqueen';

  constructor(
    root: HTMLElement,
    private handlers: {
      onTimeUpdated: () => void;
      onClose: () => void;
    }
  ) {
    this.root = root;
  }

  public isOpen(): boolean {
    return this.open;
  }

  public show(mode: ShopMode): void {
    this.mode = mode;
    this.open = true;
    this.render();
  }

  public close(): void {
    if (!this.open) return;
    this.open = false;
    this.root.innerHTML = '';
    this.handlers.onClose();
  }

  private render(): void {
    if (!this.open) return;

    if (this.mode === 'lab_sofa') {
      this.root.innerHTML = `
        <div class="modal-overlay">
          <div class="modal-panel" style="width:min(540px, 92vw)">
            <div class="modal-header">
              <h2>FUTURE GADGET LAB SOFA</h2>
              <button class="sg-btn" id="shop-close-btn">Cancel</button>
            </div>
            <div class="modal-body">
              <p style="color:#d6deeb;margin-bottom:12px">
                Take a breather on Okabe’s sage-green sofa. Resting restores <strong>100% Stamina</strong> and lets you wait for a specific Akihabara time period (which shifts Lab Mem schedules & Mr. Braun’s 42" CRT!).
              </p>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
                <button class="sg-btn primary" data-rest="plus2">Nap +2 Hours</button>
                <button class="sg-btn teal" data-rest="morning">Until Morning (08:30)</button>
                <button class="sg-btn teal" data-rest="afternoon">Until Afternoon (13:30)</button>
                <button class="sg-btn teal" data-rest="evening">Until Sunset (18:00)</button>
                <button class="sg-btn teal" data-rest="night" style="grid-column:span 2">Until Neon Night (21:00)</button>
              </div>
            </div>
          </div>
        </div>
      `;

      this.root.querySelectorAll('[data-rest]').forEach((btn) => {
        (btn as HTMLButtonElement).onclick = () => {
          const kind = (btn as HTMLElement).dataset.rest;
          if (kind === 'plus2') gameState.advanceTime(120);
          else if (kind === 'morning') gameState.setTimeOfDay(8 * 60 + 30);
          else if (kind === 'afternoon') gameState.setTimeOfDay(13 * 60 + 30);
          else if (kind === 'evening') gameState.setTimeOfDay(18 * 60);
          else gameState.setTimeOfDay(21 * 60);
          gameState.data.stamina = gameState.data.maxStamina;
          audioEngine.playTone(520, 0.14, 'sine', 0.12);
          this.handlers.onTimeUpdated();
          gameState.toast('Rested on Lab Sofa', `${gameState.getFormattedDateTime()} (${gameState.getTimePeriod()})`, 'amber');
          this.close();
        };
      });
    } else {
      const items = SHOP_ITEMS.filter((i) => i.shop === this.mode);
      const title =
        this.mode === 'mayqueen' ? 'MAYQUEEN+NYAN² CAFE COUNTER' : 'AKIHABARA JUNK & GIFT STALL';

      this.root.innerHTML = `
        <div class="modal-overlay">
          <div class="modal-panel" style="width:min(760px, 92vw)">
            <div class="modal-header">
              <div>
                <h2>${title}</h2>
                <div class="mono" style="font-size:12px;color:#ffd29d">Wallet: ¥${gameState.data.yen.toLocaleString()} • Parts: ${gameState.data.parts}</div>
              </div>
              <button class="sg-btn" id="shop-close-btn">Leave</button>
            </div>
            <div class="modal-body">
              <div class="grid-2">
                ${items
                  .map((it) => {
                    const owned = gameState.data.items[it.id] ?? 0;
                    const canBuy = gameState.data.yen >= it.priceYen;
                    return `
                      <div class="phone-card" style="border-left:3px solid ${this.mode === 'mayqueen' ? '#ff85c8' : '#ffaa3b'}">
                        <div style="display:flex;justify-content:space-between;align-items:center">
                          <strong style="color:#fff">${it.name}</strong>
                          <span class="mono" style="color:#ffd29d">¥${it.priceYen}</span>
                        </div>
                        <div style="font-size:11px;color:#9eb0cc">${it.jpName} ${owned > 0 ? `• Owned: ${owned}` : ''}</div>
                        <div style="font-size:12px;color:#d6deeb;margin:6px 0">${it.description}</div>
                        <button class="sg-btn ${canBuy ? 'primary' : ''}" data-buy-id="${it.id}" ${canBuy ? '' : 'disabled'}>Buy</button>
                      </div>
                    `;
                  })
                  .join('')}
              </div>
            </div>
          </div>
        </div>
      `;

      this.root.querySelectorAll('[data-buy-id]').forEach((btn) => {
        (btn as HTMLButtonElement).onclick = () => {
          const id = (btn as HTMLElement).dataset.buyId!;
          const res = gameState.buyItem(id);
          if (res.ok) {
            audioEngine.playShopPurchase();
            gameState.toast('Purchased!', res.message, 'teal');
            this.render();
          } else {
            gameState.toast('Purchase Failed', res.message, 'red');
          }
        };
      });
    }

    this.root.querySelector('#shop-close-btn')?.addEventListener('click', () => this.close());
    this.root.querySelector('.modal-overlay')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) this.close();
    });
  }
}
