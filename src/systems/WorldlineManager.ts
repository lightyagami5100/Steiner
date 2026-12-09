import { WORLDLINES } from '../data/worldlines';
import { audioEngine } from '../engine/AudioEngine';
import { AkihabaraWorld } from '../world/AkihabaraWorld';
import { InteriorsManager } from '../world/Interiors';
import { WorldlineId } from '../types/game';
import { gameState } from './GameState';

export class WorldlineManager {
  private fxEl: HTMLElement;

  constructor(
    private world: AkihabaraWorld,
    private interiors: InteriorsManager
  ) {
    this.fxEl = document.getElementById('reading-steiner-fx')!;
  }

  public syncVisuals(): void {
    const wl = gameState.getWorldlineConfig();
    this.world.applyWorldline(wl, Boolean(gameState.data.flags.shrineIbnTaken));
    this.interiors.syncState(
      wl,
      gameState.data.crt42On,
      gameState.data.craftedGadgets,
      gameState.data.chapter
    );
  }

  public shiftTo(targetWorldline: WorldlineId, reasonTitle?: string): void {
    const prev = gameState.data.worldline;
    audioEngine.playReadingSteiner();

    this.fxEl.classList.remove('active');
    void this.fxEl.offsetWidth;
    this.fxEl.classList.add('active');

    gameState.setWorldline(targetWorldline);
    const wl = WORLDLINES[targetWorldline];

    // If Faris erased MayQueen while player was inside MayQueen, relocate player to street
    if (!wl.mayqueenOpen && gameState.data.zone === 'mayqueen') {
      gameState.setZone('akihabara', 38.5, -54, -Math.PI * 0.5);
    }

    this.syncVisuals();

    const accent =
      wl.attractor === 'Steins Gate'
        ? 'teal'
        : wl.roundersActive
          ? 'red'
          : 'amber';

    gameState.toast(
      reasonTitle ?? 'READING STEINER ACTIVATED',
      `${WORLDLINES[prev].divergence}% → ${wl.divergence}% (${wl.name})`,
      accent
    );
  }
}

