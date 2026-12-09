import { CHARACTERS, getCharacterScheduleSlot } from '../data/characters';
import { DMAIL_DEFS } from '../data/dmails';
import { WORLDLINE_ORDER, WORLDLINES } from '../data/worldlines';
import { audioEngine } from '../engine/AudioEngine';
import { gameState } from '../systems/GameState';
import { CharacterId, DMailDef, WorldlineId } from '../types/game';

type PhoneTab = 'inbox' | 'dmail' | 'contacts' | 'lore';

const LORE_ENTRIES = [
  {
    term: 'Reading Steiner',
    desc: 'Okabe Rintarou’s unexplained ability to retain memories across worldline shifts while everyone else’s past is rewritten.'
  },
  {
    term: 'D-Mail (DeLorean Mail)',
    desc: 'A 36-byte text sent backward through time via the PhoneWave (name subject to change) when the 42" CRT downstairs is powered ON.'
  },
  {
    term: 'Attractor Field (Alpha vs Beta)',
    desc: 'Convergent bundles of worldlines. Alpha (<1%) converges on SERN’s dystopia; Beta (>1%) converges on Nakabachi’s thesis; Steins Gate (1.048596%) sits in between.'
  },
  {
    term: 'IBN 5100',
    desc: 'A 1975 portable computer containing a proprietary programming language required to decode SERN’s hidden Echelon database.'
  },
  {
    term: 'Operation Skuld',
    desc: 'Deceive your past self without altering the observed event: save Makise Kurisu on July 28 using the Cyalume Saber and Metal Upa.'
  }
];

export class FlipPhoneUI {
  private root: HTMLElement;
  private open = false;
  private tab: PhoneTab = 'inbox';
  private selectedMailId: string | null = null;

  constructor(
    root: HTMLElement,
    private handlers: {
      onSendDMail: (dmail: DMailDef) => void;
      onJumpWorldline: (worldline: WorldlineId) => void;
      onClose: () => void;
    }
  ) {
    this.root = root;
    gameState.on('emailReceived', () => {
      if (this.open) this.render();
    });
    gameState.on('worldlineChanged', () => {
      if (this.open) this.render();
    });
  }

  public isOpen(): boolean {
    return this.open;
  }

  public toggle(forceTab?: PhoneTab): void {
    if (forceTab) {
      this.tab = forceTab;
      this.open = true;
    } else {
      this.open = !this.open;
    }
    if (this.open) {
      audioEngine.playPhoneOpen();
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
    if (!this.open) return;
    const wl = gameState.getWorldlineConfig();
    const unread = gameState.getUnreadEmailCount();

    let bodyHtml = '';
    if (this.tab === 'inbox') {
      if (this.selectedMailId) {
        const m = gameState.data.emails.find((e) => e.id === this.selectedMailId);
        if (m) {
          gameState.markEmailRead(m.id);
          bodyHtml = `
            <button class="sg-btn" id="mail-back" style="margin-bottom:8px">← Back to Inbox</button>
            <div class="phone-card">
              <div style="font-weight:700;color:#ffb875">${m.subject}</div>
              <div style="font-size:11px;color:#8fa0bd;margin-bottom:6px">From: ${m.from} • ${m.timestamp}</div>
              <div style="line-height:1.45;color:#eef2fa">${m.body}</div>
            </div>
          `;
        }
      } else {
        bodyHtml = gameState.data.emails
          .map(
            (m) => `
          <div class="phone-card ${m.read ? '' : 'unread'}" data-mail-id="${m.id}" style="cursor:pointer">
            <div style="display:flex;justify-content:space-between;font-size:11px;color:#8fa0bd">
              <span>${m.from}</span>
              <span>${m.worldlineTag ?? ''}</span>
            </div>
            <div style="font-weight:700;color:${m.read ? '#d4dbe8' : '#ffd29d'}">${m.read ? '' : '● '}${m.subject}</div>
          </div>
        `
          )
          .join('');
      }
    } else if (this.tab === 'dmail') {
      const inLab = gameState.data.zone === 'lab';
      const crtOn = gameState.data.crt42On;
      const canJumpFree = gameState.data.freeRoamMode || gameState.data.worldline === 'steins_gate';

      const statusBanner = `
        <div class="phone-card" style="border-left:3px solid ${crtOn ? '#3de0c8' : '#ff4c58'}">
          <div style="font-weight:700">PhoneWave Status</div>
          <div style="font-size:12px;color:#cbd5e6">
            Location: ${inLab ? 'Future Gadget Lab 2F ✓' : 'Akihabara / Outside Lab'}<br/>
            42" CRT (1F): ${crtOn ? '<span style="color:#52e685">ON (Kerr Lifter Ready)</span>' : '<span style="color:#ff7878">OFF — Flip ON in Braun Workshop 1F!</span>'}
          </div>
        </div>
      `;

      const availableDmails = DMAIL_DEFS.filter((d) => {
        if (d.requiredChapter > gameState.data.chapter && !gameState.data.freeRoamMode) return false;
        if (d.id === 'dmail_first' && !gameState.isObjectiveDone('ch1_find_kurisu') && !gameState.data.freeRoamMode) return false;
        return true;
      });

      const dmailCards = availableDmails
        .map((d) => {
          const sent = gameState.data.sentDmails.includes(d.id);
          const needsLab = d.requiresLabPhoneWave && !inLab && !gameState.data.freeRoamMode;
          const needsCrt = d.requiresCrt42On && !crtOn;
          const disabled = needsLab || needsCrt;
          return `
            <div class="phone-card">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <strong style="color:#ffb875">${d.title}</strong>
                ${sent ? '<span style="font-size:11px;color:#3de0c8">SENT</span>' : ''}
              </div>
              <div style="font-size:11px;color:#93a3bd">To: ${d.recipient}</div>
              <div style="font-size:12px;margin:4px 0;color:#e6ecf5">"${d.previewText}"</div>
              <button class="sg-btn ${disabled ? '' : 'primary'}" data-send-dmail="${d.id}" ${disabled ? 'disabled' : ''} style="width:100%;margin-top:4px">
                ${
                  needsLab
                    ? 'Go to Lab 2F PhoneWave'
                    : needsCrt
                      ? 'Turn ON 42" CRT (1F) First'
                      : 'Send D-Mail via PhoneWave'
                }
              </button>
            </div>
          `;
        })
        .join('');

      const jumperHtml = canJumpFree
        ? `<div class="phone-card" style="border-left:3px solid #3de0c8">
            <div style="font-weight:700;color:#3de0c8;margin-bottom:6px">Worldline Jumper (Free Roam)</div>
            ${WORLDLINE_ORDER.map((wid) => {
              const w = WORLDLINES[wid];
              const isCur = wid === gameState.data.worldline;
              return `<button class="sg-btn ${isCur ? 'teal' : ''}" data-jump-wl="${wid}" style="width:100%;margin-bottom:5px;text-align:left">
                ${isCur ? '★ ' : ''}${w.divergence}% — ${w.name.split('—')[1]?.trim() ?? w.name}
              </button>`;
            }).join('')}
          </div>`
        : '';

      bodyHtml = statusBanner + dmailCards + jumperHtml;
    } else if (this.tab === 'contacts') {
      const period = gameState.getTimePeriod();
      bodyHtml = (Object.keys(CHARACTERS) as Array<Exclude<CharacterId, 'okabe'>>)
        .map((cid) => {
          const def = CHARACTERS[cid];
          const slot = getCharacterScheduleSlot(cid, period, gameState.data.worldline, gameState.data.chapter);
          const aff = gameState.data.affinity[cid] ?? 0;
          return `
            <div class="phone-card">
              <div style="display:flex;justify-content:space-between">
                <strong style="color:#ffd29d">${def.name}</strong>
                <span style="font-size:11px;color:#ff82c4">${def.labMemNo} • ${aff}%</span>
              </div>
              <div style="font-size:12px;color:#9eb0cc">Now: ${slot.zone.toUpperCase()} — ${slot.activity}</div>
            </div>
          `;
        })
        .join('');
    } else {
      bodyHtml = LORE_ENTRIES.map(
        (l) => `
        <div class="phone-card">
          <div style="font-weight:700;color:#ff9d4f">${l.term}</div>
          <div style="font-size:12px;color:#d6deeb;line-height:1.4">${l.desc}</div>
        </div>
      `
      ).join('');
    }

    this.root.innerHTML = `
      <div class="flip-phone">
        <div class="phone-speaker"></div>
        <div class="phone-screen">
          <div class="phone-statusbar mono">
            <span>SG-001 • ${wl.divergence}%</span>
            <span>${gameState.getFormattedDateTime().slice(11)}</span>
          </div>
          <div class="phone-tabs">
            <button class="phone-tab ${this.tab === 'inbox' ? 'active' : ''}" data-tab="inbox">Mail${unread > 0 ? ` (${unread})` : ''}</button>
            <button class="phone-tab ${this.tab === 'dmail' ? 'active' : ''}" data-tab="dmail">D-Mail</button>
            <button class="phone-tab ${this.tab === 'contacts' ? 'active' : ''}" data-tab="contacts">LabMems</button>
            <button class="phone-tab ${this.tab === 'lore' ? 'active' : ''}" data-tab="lore">Lore</button>
          </div>
          <div class="phone-body">${bodyHtml}</div>
        </div>
        <div class="phone-footer">
          <span class="mono" style="font-size:11px;color:#93a3bd">EL PSY KONGROO</span>
          <button class="sg-btn" id="phone-close-btn">Close [P]</button>
        </div>
      </div>
    `;

    this.root.querySelectorAll('.phone-tab').forEach((b) => {
      (b as HTMLButtonElement).onclick = () => {
        this.tab = (b as HTMLElement).dataset.tab as PhoneTab;
        this.selectedMailId = null;
        this.render();
      };
    });

    this.root.querySelector('#mail-back')?.addEventListener('click', () => {
      this.selectedMailId = null;
      this.render();
    });

    this.root.querySelectorAll('[data-mail-id]').forEach((el) => {
      (el as HTMLElement).onclick = () => {
        this.selectedMailId = (el as HTMLElement).dataset.mailId ?? null;
        this.render();
      };
    });

    this.root.querySelectorAll('[data-send-dmail]').forEach((btn) => {
      (btn as HTMLButtonElement).onclick = () => {
        const id = (btn as HTMLElement).dataset.sendDmail;
        const dmail = DMAIL_DEFS.find((d) => d.id === id);
        if (dmail) {
          this.close();
          this.handlers.onSendDMail(dmail);
        }
      };
    });

    this.root.querySelectorAll('[data-jump-wl]').forEach((btn) => {
      (btn as HTMLButtonElement).onclick = () => {
        const wid = (btn as HTMLElement).dataset.jumpWl as WorldlineId;
        this.close();
        this.handlers.onJumpWorldline(wid);
      };
    });

    this.root.querySelector('#phone-close-btn')?.addEventListener('click', () => this.close());
  }
}

