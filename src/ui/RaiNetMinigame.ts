import { audioEngine } from '../engine/AudioEngine';

type PieceOwner = 'player' | 'faris';
type PieceKind = 'link' | 'virus';

interface RaiPiece {
  id: string;
  owner: PieceOwner;
  kind: PieceKind;
  row: number;
  col: number;
  revealed: boolean;
  boosted: boolean;
}

export class RaiNetMinigame {
  private root: HTMLElement;
  private open = false;
  private pieces: RaiPiece[] = [];
  private selectedId: string | null = null;
  private playerLinksCaptured = 0;
  private farisLinksCaptured = 0;
  private playerScoreGoal = 0; // links exited opponent's server line
  private farisScoreGoal = 0;
  private boostReady = true;
  private virusCheckReady = true;
  private statusText = 'Your turn! Select a cyan piece on Row 3 and push Links across Row 0 Server Line.';
  private onFinish?: (won: boolean) => void;

  constructor(root: HTMLElement) {
    this.root = root;
  }

  public isOpen(): boolean {
    return this.open;
  }

  public start(onFinish: (won: boolean) => void): void {
    this.open = true;
    this.onFinish = onFinish;
    this.playerLinksCaptured = 0;
    this.farisLinksCaptured = 0;
    this.playerScoreGoal = 0;
    this.farisScoreGoal = 0;
    this.boostReady = true;
    this.virusCheckReady = true;
    this.selectedId = null;
    this.statusText = 'Select your piece, move orthogonally (1 step, or 2 with Line Boost). Reach Row 0 with Links!';

    this.pieces = [
      // Player starts on bottom row (Row 3): 3 Links, 1 Virus
      { id: 'p0', owner: 'player', kind: 'link', row: 3, col: 0, revealed: true, boosted: false },
      { id: 'p1', owner: 'player', kind: 'virus', row: 3, col: 1, revealed: true, boosted: false },
      { id: 'p2', owner: 'player', kind: 'link', row: 3, col: 2, revealed: true, boosted: false },
      { id: 'p3', owner: 'player', kind: 'link', row: 3, col: 3, revealed: true, boosted: false },
      // Faris starts on top row (Row 0): 3 Links, 1 Virus (shuffled)
      { id: 'f0', owner: 'faris', kind: 'link', row: 0, col: 0, revealed: false, boosted: false },
      { id: 'f1', owner: 'faris', kind: 'link', row: 0, col: 1, revealed: false, boosted: false },
      { id: 'f2', owner: 'faris', kind: 'virus', row: 0, col: 2, revealed: false, boosted: false },
      { id: 'f3', owner: 'faris', kind: 'link', row: 0, col: 3, revealed: false, boosted: false }
    ];
    this.render();
  }

  public close(): void {
    this.open = false;
    this.root.innerHTML = '';
  }

  private render(): void {
    if (!this.open) return;
    const selected = this.pieces.find((p) => p.id === this.selectedId);

    const cells: string[] = [];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const piece = this.pieces.find((p) => p.row === r && p.col === c);
        const isValidTarget = selected ? this.canMove(selected, r, c) : false;
        let label = '';
        let bg = 'rgba(255,255,255,0.04)';
        let border = 'rgba(255,255,255,0.14)';
        if (piece) {
          if (piece.owner === 'player') {
            bg = piece.id === this.selectedId ? 'rgba(61,224,200,0.35)' : 'rgba(61,224,200,0.16)';
            border = '#3de0c8';
            label = piece.kind === 'link' ? '⚡ LINK' : '☣ VIRUS';
          } else {
            bg = 'rgba(255,130,196,0.18)';
            border = '#ff82c4';
            label = piece.revealed ? (piece.kind === 'link' ? '★ LINK' : '☣ VIRUS') : '❓ FARIS';
          }
        } else if (isValidTarget) {
          bg = 'rgba(255,122,26,0.22)';
          border = '#ff7a1a';
        }
        cells.push(`
          <button data-cell="${r},${c}" style="height:74px;border-radius:8px;border:2px solid ${border};background:${bg};color:#fff;font-family:'Share Tech Mono',monospace;font-weight:700;cursor:pointer">
            ${label || (isValidTarget ? 'MOVE' : '')}
          </button>
        `);
      }
    }

    this.root.innerHTML = `
      <div class="modal-overlay">
        <div class="modal-panel" style="width:min(560px,95vw)">
          <div class="modal-header">
            <h2>RAINET ACCESS BATTLERS — VS FARIS NYANNYAN</h2>
            <button class="sg-btn" id="rainet-forfeit">Exit</button>
          </div>
          <div class="modal-body">
            <div style="display:flex;justify-content:space-between;margin-bottom:10px;font-size:14px">
              <span style="color:#3de0c8">Your Score: <strong>${this.playerScoreGoal + this.playerLinksCaptured}/3</strong></span>
              <span style="color:#ff82c4">Faris Score: <strong>${this.farisScoreGoal + this.farisLinksCaptured}/3</strong></span>
            </div>
            <div class="phone-card" style="margin-bottom:12px;color:#ffd29d">${this.statusText}</div>
            <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:12px">${cells.join('')}</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button class="sg-btn teal" id="rn-boost" ${this.boostReady ? '' : 'disabled'}>Terminal: Line Boost (${this.boostReady ? '1 left' : 'Used'})</button>
              <button class="sg-btn" id="rn-check" ${this.virusCheckReady ? '' : 'disabled'}>Terminal: Virus Checker (${this.virusCheckReady ? '1 left' : 'Used'})</button>
            </div>
          </div>
        </div>
      </div>
    `;

    this.root.querySelector('#rainet-forfeit')?.addEventListener('click', () => {
      this.close();
      this.onFinish?.(false);
    });

    this.root.querySelector('#rn-boost')?.addEventListener('click', () => {
      const sel = this.pieces.find((p) => p.id === this.selectedId && p.owner === 'player');
      if (!sel) {
        this.statusText = 'Select one of your cyan pieces first before activating Line Boost!';
        this.render();
        return;
      }
      sel.boosted = true;
      this.boostReady = false;
      this.statusText = 'Line Boost active on selected piece! It can move up to 2 steps.';
      this.render();
    });

    this.root.querySelector('#rn-check')?.addEventListener('click', () => {
      const hidden = this.pieces.find((p) => p.owner === 'faris' && !p.revealed);
      if (hidden) {
        hidden.revealed = true;
        this.virusCheckReady = false;
        this.statusText = `Virus Checker scanned Faris’s piece at (${hidden.row},${hidden.col}): ${hidden.kind.toUpperCase()}!`;
        this.render();
      }
    });

    this.root.querySelectorAll('[data-cell]').forEach((btn) => {
      (btn as HTMLButtonElement).onclick = () => {
        const [r, c] = (btn as HTMLElement).dataset.cell!.split(',').map(Number);
        this.handleCellClick(r, c);
      };
    });
  }

  private canMove(p: RaiPiece, r: number, c: number): boolean {
    const dist = Math.abs(p.row - r) + Math.abs(p.col - c);
    const maxStep = p.boosted ? 2 : 1;
    if (dist === 0 || dist > maxStep) return false;
    if (p.row !== r && p.col !== c) return false;
    const occ = this.pieces.find((x) => x.row === r && x.col === c);
    if (occ && occ.owner === p.owner) return false;
    return true;
  }

  private handleCellClick(r: number, c: number): void {
    const clickedPiece = this.pieces.find((p) => p.row === r && p.col === c);
    if (clickedPiece && clickedPiece.owner === 'player') {
      this.selectedId = clickedPiece.id;
      this.statusText = `Selected ${clickedPiece.kind.toUpperCase()}. Click an adjacent orange cell to move.`;
      this.render();
      return;
    }

    const sel = this.pieces.find((p) => p.id === this.selectedId);
    if (!sel || !this.canMove(sel, r, c)) return;

    audioEngine.playTone(680, 0.08, 'triangle', 0.14);

    if (clickedPiece && clickedPiece.owner === 'faris') {
      this.pieces = this.pieces.filter((p) => p.id !== clickedPiece.id);
      if (clickedPiece.kind === 'link') {
        this.playerLinksCaptured++;
      } else {
        this.farisLinksCaptured++; // capturing opponent's virus hurts you
      }
    }

    sel.row = r;
    sel.col = c;
    sel.boosted = false;
    this.selectedId = null;

    // Check reaching Faris's Server Line (row 0)
    if (r === 0 && sel.kind === 'link') {
      this.pieces = this.pieces.filter((p) => p.id !== sel.id);
      this.playerScoreGoal++;
      this.statusText = 'Link packet uploaded through Faris’s Server Line!';
    }

    if (this.checkGameEnd()) return;
    this.farisTurn();
  }

  private farisTurn(): void {
    const farisPieces = this.pieces.filter((p) => p.owner === 'faris');
    if (farisPieces.length === 0) {
      this.checkGameEnd();
      return;
    }

    // Simple smart AI: advance toward row 3 or capture adjacent player piece
    let moved = false;
    for (const fp of farisPieces) {
      const dirs: [number, number][] = [
        [fp.row + 1, fp.col],
        [fp.row, fp.col + (fp.col < 2 ? 1 : -1)],
        [fp.row, fp.col - 1]
      ];
      for (const [nr, nc] of dirs) {
        if (nr < 0 || nr > 3 || nc < 0 || nc > 3) continue;
        const occ = this.pieces.find((p) => p.row === nr && p.col === nc);
        if (occ && occ.owner === 'faris') continue;
        if (occ && occ.owner === 'player') {
          this.pieces = this.pieces.filter((p) => p.id !== occ.id);
          if (occ.kind === 'link') this.farisLinksCaptured++;
          else this.playerLinksCaptured++;
        }
        fp.row = nr;
        fp.col = nc;
        if (nr === 3 && fp.kind === 'link') {
          this.pieces = this.pieces.filter((p) => p.id !== fp.id);
          this.farisScoreGoal++;
        }
        moved = true;
        break;
      }
      if (moved) break;
    }

    if (!this.checkGameEnd()) {
      this.render();
    }
  }

  private checkGameEnd(): boolean {
    const pTotal = this.playerScoreGoal + this.playerLinksCaptured;
    const fTotal = this.farisScoreGoal + this.farisLinksCaptured;
    if (pTotal >= 3 || !this.pieces.some((p) => p.owner === 'faris' && p.kind === 'link')) {
      audioEngine.playQuestComplete();
      this.close();
      this.onFinish?.(true);
      return true;
    }
    if (fTotal >= 3 || !this.pieces.some((p) => p.owner === 'player' && p.kind === 'link')) {
      this.close();
      this.onFinish?.(false);
      return true;
    }
    return false;
  }
}

