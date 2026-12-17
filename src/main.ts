import './styles/main.css';
import * as THREE from 'three';
import { DOOR_TRIGGERS, STREET_MACHINES } from './data/akihabaraMap';
import { buildCharacterDialogue, CHARACTERS } from './data/characters';
import { SHOP_ITEMS } from './data/items';
import { audioEngine } from './engine/AudioEngine';
import { CollisionSystem } from './engine/CollisionSystem';
import { DayNightSystem } from './engine/DayNightSystem';
import { InputManager } from './engine/InputManager';
import { PlayerController } from './engine/PlayerController';
import { GameRenderer } from './engine/Renderer';
import { WeatherSystem } from './engine/WeatherSystem';
import { gameState } from './systems/GameState';
import { NpcBehaviorSystem } from './systems/NpcBehaviorSystem';
import { QuestManager } from './systems/QuestManager';
import { WorldlineManager } from './systems/WorldlineManager';
import { CharacterId, DialogueChoice, ZoneId } from './types/game';
import { DialogueUI } from './ui/DialogueUI';
import { FlipPhoneUI } from './ui/FlipPhoneUI';
import { GameHUD } from './ui/HUD';
import { InventoryUI } from './ui/InventoryUI';
import { PauseMenuUI } from './ui/PauseMenuUI';
import { RaiNetMinigame } from './ui/RaiNetMinigame';
import { ShopUI } from './ui/ShopUI';
import { WorldMapUI } from './ui/WorldMapUI';
import { AkihabaraWorld } from './world/AkihabaraWorld';
import { AmbientLife } from './world/AmbientLife';
import { AtmosphericParticles } from './world/AtmosphericParticles';
import { createNpcActor, createOkabeRig, NpcActor, updateNpcBark } from './world/CharacterMeshes';
import { createMountainBike } from './world/VehicleModels';
import { InteriorsManager } from './world/Interiors';

interface InteractTarget {
  label: string;
  action: () => void;
}

class SteinsGateGame {
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 450);
  private renderer: GameRenderer;
  private collision = new CollisionSystem();
  private dayNight: DayNightSystem;
  private weather = new WeatherSystem();
  private input: InputManager;
  private world: AkihabaraWorld;
  private interiors: InteriorsManager;
  private ambient: AmbientLife;
  private particles: AtmosphericParticles;
  private player: PlayerController;
  private npcs = new Map<Exclude<CharacterId, 'okabe'>, NpcActor>();
  private npcAI: NpcBehaviorSystem;
  private worldlineMgr: WorldlineManager;
  private questMgr: QuestManager;

  private hud: GameHUD;
  private phoneUI: FlipPhoneUI;
  private dialogueUI: DialogueUI;
  private mapUI: WorldMapUI;
  private journalUI: InventoryUI;
  private rainetUI: RaiNetMinigame;
  private pauseUI: PauseMenuUI;
  private shopUI: ShopUI;
  private titleRoot = document.getElementById('title-root')!;
  private photoBarEl: HTMLElement | null = null;

  private lastTime = performance.now();
  private activeInteract: InteractTarget | null = null;
  private titleOrbitAngle = 0;
  private photoMode = false;
  private parkedBikeGroup: THREE.Group;
  private bikePos = new THREE.Vector3(-65.1, 0, -45.8);

  constructor() {
    const canvasWrap = document.getElementById('game-canvas-wrap')!;
    this.renderer = new GameRenderer(canvasWrap);
    this.input = new InputManager(this.renderer.renderer.domElement);
    this.dayNight = new DayNightSystem(this.scene);

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
    });

    this.world = new AkihabaraWorld(this.collision, this.dayNight);
    this.scene.add(this.world.group);

    this.interiors = new InteriorsManager(this.scene, this.collision);
    this.ambient = new AmbientLife();
    this.scene.add(this.ambient.group);
    this.particles = new AtmosphericParticles();
    this.scene.add(this.particles.group);

    const okabeRig = createOkabeRig();
    this.scene.add(okabeRig.group);
    this.player = new PlayerController(okabeRig, this.camera, this.input, this.collision);
    this.npcAI = new NpcBehaviorSystem(this.collision);

    this.parkedBikeGroup = createMountainBike();
    this.parkedBikeGroup.position.copy(this.bikePos);
    this.parkedBikeGroup.rotation.y = 0.4;
    this.world.group.add(this.parkedBikeGroup);

    (Object.keys(CHARACTERS) as Array<Exclude<CharacterId, 'okabe'>>).forEach((cid) => {
      const actor = createNpcActor(cid);
      this.scene.add(actor.group);
      this.npcs.set(cid, actor);
    });

    this.worldlineMgr = new WorldlineManager(this.world, this.interiors);
    this.questMgr = new QuestManager(this.worldlineMgr);

    this.hud = new GameHUD(document.getElementById('hud-root')!, {
      onOpenPhone: () => this.togglePhone(),
      onOpenMap: () => this.toggleMap(),
      onOpenJournal: () => this.toggleJournal(),
      onDrinkDkPepper: () => {
        if (!gameState.drinkDkPepper()) {
          gameState.toast('Out of Dk Pepper', 'Buy more at any red Dk Pepper vending machine (¥120).', 'amber');
        }
      },
      onToggleGraphics: () => this.toggleGraphicsStyle(),
      onToggleBlueprint: () => this.toggleBlueprintMode(),
      onOpenPause: () => this.togglePause(),
      onTogglePhotoMode: () => this.togglePhotoMode()
    });

    this.phoneUI = new FlipPhoneUI(document.getElementById('phone-root')!, {
      onSendDMail: (dmail) => {
        this.questMgr.onSendDMail(dmail);
        this.syncModalState();
      },
      onJumpWorldline: (wid) => {
        this.worldlineMgr.shiftTo(wid, 'WORLDLINE JUMPER');
        this.syncModalState();
      },
      onClose: () => this.syncModalState()
    });

    this.dialogueUI = new DialogueUI(document.getElementById('dialogue-root')!);

    this.mapUI = new WorldMapUI(document.getElementById('modal-root')!, {
      onFastTravel: (lm) => {
        this.enterZone('akihabara', lm.spawnX, lm.spawnZ, lm.spawnRotY);
        gameState.toast('Fast Traveled', lm.name, 'teal');
        this.syncModalState();
      },
      onClose: () => this.syncModalState()
    });

    this.journalUI = new InventoryUI(document.getElementById('modal-root')!, {
      onCraftGadget: (id) => this.questMgr.onCraftGadget(id),
      onToggleMute: () => {
        gameState.data.soundMuted = !gameState.data.soundMuted;
        audioEngine.setMuted(gameState.data.soundMuted);
        gameState.save();
      },
      onToggleBgm: () => {
        gameState.data.bgmEnabled = !gameState.data.bgmEnabled;
        audioEngine.setBgmEnabled(gameState.data.bgmEnabled);
        gameState.save();
      },
      onResetGame: () => {
        localStorage.removeItem('steins_gate_akihabara_save_v1');
        window.location.reload();
      },
      onClose: () => this.syncModalState()
    });

    this.rainetUI = new RaiNetMinigame(document.getElementById('modal-root')!);

    this.shopUI = new ShopUI(document.getElementById('modal-root')!, {
      onTimeUpdated: () => this.worldlineMgr.syncVisuals(),
      onClose: () => this.syncModalState()
    });

    this.pauseUI = new PauseMenuUI(document.getElementById('modal-root')!, {
      onResume: () => this.syncModalState(),
      onApplySettings: (s) => this.applySettings(s),
      onGetWeatherMode: () => this.weather.getMode(),
      onSetWeatherMode: (m) => {
        this.weather.setMode(m);
        gameState.toast('Weather Mode', `Tokyo weather set to ${m.toUpperCase()}`, 'teal');
      },
      onReturnToTitle: () => {
        gameState.save();
        gameState.data.started = false;
        this.hud.setVisible(false);
        this.renderTitleScreen();
      }
    });

    gameState.on('settingsChanged', () => this.applySettings(gameState.data.settings));

    this.hud.setVisible(false);
    this.worldlineMgr.syncVisuals();
    this.renderTitleScreen();
    this.bindDebugHook();

    requestAnimationFrame((t) => this.loop(t));
  }

  private applySettings(s = gameState.data.settings): void {
    this.renderer.applySettings(s);
    audioEngine.applySettings(s);
    this.player.mouseSensitivity = s.mouseSensitivity;
    this.player.invertY = s.invertY;
  }

  private renderTitleScreen(): void {
    const hasSave = gameState.hasSave();
    this.input.setModalOpen(true);
    this.titleRoot.innerHTML = `
      <div class="title-screen">
        <div class="title-kicker">EL PSY KONGROO // JULY 28, 2010 — AKIHABARA</div>
        <h1 class="title-logo">STEINS;<span>GATE</span></h1>
        <p class="title-sub">
          Akihabara Divergence — A 3D third-person open-world recreation of Electric Town, the Future Gadget Lab,
          Phone Trigger D-Mails, living Lab Mem schedules, dynamic summer weather, and the battle for Steins Gate.
        </p>
        <div class="title-actions">
          <button class="sg-btn primary" id="btn-new-story">NEW STORY (BETA 1.130426%)</button>
          ${hasSave ? '<button class="sg-btn" id="btn-continue">CONTINUE SAVED WORLDLINE</button>' : ''}
          <button class="sg-btn teal" id="btn-free-roam">OPEN WORLD FREE ROAM (ALL WORLDLINES)</button>
        </div>
        <div class="title-features">
          <div class="title-feat-card"><strong>Textured Real OSM Akihabara</strong><br/>Multi-channel PBR brick, glass towers, glowing night windows, rooftop tanks, Chuo-dori & Kanda River</div>
          <div class="title-feat-card"><strong>Living NPCs, Traffic & Rounders</strong><br/>Cycling traffic signals, pedestrian umbrellas, speech barks, and tactical SERN Rounder pursuit AI</div>
          <div class="title-feat-card"><strong>Shops, Gifts & Weather</strong><br/>Dynamic Tokyo summer storms, wet streets, MayQueen Omurice, Junk Stall gifts & Braun CRT shifts</div>
          <div class="title-feat-card"><strong>Interactive Map, Compass & Pause</strong><br/>Pan/zoom real-world GIS map, cyan pins, 3D beacons, compass bar, 3 save slots & Photo Mode</div>
        </div>
      </div>
    `;

    this.titleRoot.querySelector('#btn-new-story')?.addEventListener('click', () => {
      audioEngine.unlock();
      gameState.startNewGame(false);
      this.beginPlay();
    });
    this.titleRoot.querySelector('#btn-continue')?.addEventListener('click', () => {
      audioEngine.unlock();
      if (gameState.loadGame()) {
        this.beginPlay();
      }
    });
    this.titleRoot.querySelector('#btn-free-roam')?.addEventListener('click', () => {
      audioEngine.unlock();
      gameState.startNewGame(true);
      this.beginPlay();
    });
  }

  private beginPlay(): void {
    this.titleRoot.innerHTML = '';
    this.hud.setVisible(true);
    this.applySettings(gameState.data.settings);
    this.enterZone(
      gameState.data.zone,
      gameState.data.playerPos.x,
      gameState.data.playerPos.z,
      gameState.data.playerPos.rotY
    );
    this.worldlineMgr.syncVisuals();
    this.hud.refresh();
    this.syncModalState();

    audioEngine.setMuted(gameState.data.soundMuted);
    audioEngine.setBgmEnabled(gameState.data.bgmEnabled);

    if (gameState.data.chapter === 1 && !gameState.data.freeRoamMode && !gameState.isObjectiveDone('ch1_enter_rk')) {
      gameState.toast(
        'Welcome to Akihabara, July 28',
        'Follow the gold ★ Compass / 3D Beacon east to Old Radio Kaikan 8F!',
        'amber'
      );
    }
  }

  private enterZone(zone: ZoneId, x: number, z: number, rotY: number): void {
    if (zone !== 'akihabara' && this.player.isRidingBike) {
      this.dismountBike();
    }
    gameState.setZone(zone, x, z, rotY);
    this.world.group.visible = zone === 'akihabara';
    this.interiors.setActiveZone(zone);
    this.player.teleport(x, z, rotY);
    this.questMgr.onZoneEntered(zone);
    this.worldlineMgr.syncVisuals();
  }

  private mountBike(): void {
    this.player.setRidingBike(true);
    this.parkedBikeGroup.visible = false;
    audioEngine.playBikeBell();
    gameState.toast('Riding Suzuha’s MTB', 'Fast cruise across Akihabara! Press [F] for Bell, [E] to Dismount.', 'teal');
  }

  private dismountBike(): void {
    if (!this.player.isRidingBike) return;
    this.player.setRidingBike(false);
    this.bikePos.set(this.player.position.x + 0.9, 0, this.player.position.z + 0.4);
    this.parkedBikeGroup.position.copy(this.bikePos);
    this.parkedBikeGroup.rotation.y = this.player.rotY + 0.35;
    this.parkedBikeGroup.visible = true;
    audioEngine.playTone(320, 0.08, 'triangle', 0.12);
  }

  private isAnyOverlayOpen(): boolean {
    return (
      !gameState.data.started ||
      this.phoneUI.isOpen() ||
      this.dialogueUI.isOpen() ||
      this.mapUI.isOpen() ||
      this.journalUI.isOpen() ||
      this.rainetUI.isOpen() ||
      this.pauseUI.isOpen() ||
      this.shopUI.isOpen()
    );
  }

  private closeAllModals(): void {
    this.phoneUI.close();
    this.mapUI.close();
    this.journalUI.close();
    this.pauseUI.close();
    this.shopUI.close();
  }

  private syncModalState(): void {
    this.input.setModalOpen(this.isAnyOverlayOpen());
  }

  private togglePhone(tab?: 'inbox' | 'dmail' | 'contacts' | 'lore'): void {
    if (!gameState.data.started || this.photoMode) return;
    const wasOpen = this.phoneUI.isOpen();
    this.closeAllModals();
    if (!wasOpen || tab) this.phoneUI.toggle(tab);
    this.syncModalState();
  }

  private toggleMap(): void {
    if (!gameState.data.started || this.dialogueUI.isOpen() || this.rainetUI.isOpen() || this.photoMode) return;
    const wasOpen = this.mapUI.isOpen();
    this.closeAllModals();
    if (!wasOpen) this.mapUI.toggle();
    this.syncModalState();
  }

  private toggleJournal(): void {
    if (!gameState.data.started || this.dialogueUI.isOpen() || this.rainetUI.isOpen() || this.photoMode) return;
    const wasOpen = this.journalUI.isOpen();
    this.closeAllModals();
    if (!wasOpen) this.journalUI.toggle();
    this.syncModalState();
  }

  private togglePause(): void {
    if (!gameState.data.started || this.dialogueUI.isOpen() || this.rainetUI.isOpen()) return;
    if (this.photoMode) {
      this.setPhotoMode(false);
      return;
    }
    const wasOpen = this.pauseUI.isOpen();
    this.closeAllModals();
    if (!wasOpen) this.pauseUI.toggle(true);
    this.syncModalState();
  }

  private togglePhotoMode(): void {
    if (!gameState.data.started || this.isAnyOverlayOpen()) return;
    this.setPhotoMode(!this.photoMode);
  }

  private setPhotoMode(on: boolean): void {
    this.photoMode = on;
    this.hud.setVisible(!on && gameState.data.started);
    if (this.photoBarEl) {
      this.photoBarEl.remove();
      this.photoBarEl = null;
    }
    if (on) {
      const bar = document.createElement('div');
      bar.className = 'photo-mode-bar';
      bar.innerHTML = `
        <span class="mono" style="color:#3de0c8;font-size:12px">PHOTO MODE (Drag Mouse + Scroll)</span>
        <button class="sg-btn" id="pm-time">Time +2h</button>
        <button class="sg-btn" id="pm-weather">Weather</button>
        <button class="sg-btn" id="pm-style">Style [G]</button>
        <button class="sg-btn primary" id="pm-snap">📸 Save PNG</button>
        <button class="sg-btn" id="pm-exit">Exit [F9/Esc]</button>
      `;
      document.body.appendChild(bar);
      this.photoBarEl = bar;

      bar.querySelector('#pm-time')?.addEventListener('click', () => {
        gameState.advanceTime(120);
        this.worldlineMgr.syncVisuals();
      });
      bar.querySelector('#pm-weather')?.addEventListener('click', () => {
        this.weather.cycleWeather();
      });
      bar.querySelector('#pm-style')?.addEventListener('click', () => this.toggleGraphicsStyle());
      bar.querySelector('#pm-snap')?.addEventListener('click', () => {
        bar.style.display = 'none';
        requestAnimationFrame(() => {
          this.renderer.render(this.scene, this.camera, performance.now() / 1000);
          const url = this.renderer.captureScreenshot();
          const a = document.createElement('a');
          a.href = url;
          a.download = `steins_gate_akiba_${Date.now()}.png`;
          a.click();
          bar.style.display = 'flex';
          audioEngine.playShopPurchase();
        });
      });
      bar.querySelector('#pm-exit')?.addEventListener('click', () => this.setPhotoMode(false));
    }
  }

  private toggleBlueprintMode(): boolean {
    const next = !this.world.blueprintEnabled;
    this.world.setBlueprintMode(next);
    gameState.toast(
      '3D Architectural CAD Blueprints',
      next ? 'OSM Structural Wireframe Overlay ON (Press [M] -> CAD Blueprints for schematics)' : 'Blueprint Overlay OFF',
      'teal'
    );
    return next;
  }

  private toggleGraphicsStyle(): string {
    const next = this.renderer.toggleGraphicsStyle();
    gameState.toast(
      'Graphics Style Updated',
      next === 'huke_vn' ? 'White Fox / huke Anime Film Grading + Grain ON' : 'Clean Cel-Shaded Anime Mode',
      'teal'
    );
    return next;
  }

  private startNpcConversation(charId: Exclude<CharacterId, 'okabe'>): void {
    this.questMgr.onTalkedToCharacter(charId);
    const baseNode = buildCharacterDialogue(
      charId,
      gameState.data.worldline,
      gameState.data.chapter,
      gameState.data.crt42On,
      gameState.data.rainetWins
    );
    const choices: DialogueChoice[] = [...(baseNode.choices ?? [])];

    // Append Braun part-time CRT repair option
    if (charId === 'braun' && gameState.data.lastBraunShiftDay !== gameState.data.dayOffset) {
      choices.unshift({
        label: 'Work Part-Time CRT Repair Shift (+¥600 & +1 Part)',
        action: { type: 'braun_shift', target: 'braun' }
      });
    }

    // Dynamically append gift choices for owned items
    const ownedGiftEntries = Object.entries(gameState.data.items).filter(([, qty]) => qty > 0);
    if (ownedGiftEntries.length > 0) {
      const [firstGiftId] = ownedGiftEntries[0];
      const def = SHOP_ITEMS.find((i) => i.id === firstGiftId);
      if (def) {
        choices.splice(Math.max(0, choices.length - 1), 0, {
          label: `Give Gift: ${def.name} (×${ownedGiftEntries[0][1]})`,
          action: { type: 'give_gift', target: `${charId}|${firstGiftId}` }
        });
      }
    }

    const node = { ...baseNode, choices };
    audioEngine.playTone(720, 0.08, 'sine', 0.12);
    this.dialogueUI.show(
      node,
      (choice) => this.handleDialogueChoice(choice),
      () => this.syncModalState(),
      charId
    );
    this.syncModalState();
  }

  private handleDialogueChoice(choice: DialogueChoice): void {
    if (!choice.action) return;
    const { type, target, value } = choice.action;
    if (type === 'give_affinity' && target) {
      gameState.addAffinity(target as CharacterId, value ?? 10);
    } else if (type === 'heal_stamina') {
      gameState.data.stamina = gameState.data.maxStamina;
      if (target) gameState.addAffinity(target as CharacterId, value ?? 10);
    } else if (type === 'advance_quest' && target) {
      gameState.completeObjective(target);
      if (target === 'ch1_find_kurisu') {
        this.togglePhone('dmail');
      }
    } else if (type === 'open_rainet') {
      this.openRaiNetDuel();
    } else if (type === 'time_leap_prompt') {
      const msg = this.questMgr.onUseTimeLeap();
      gameState.toast('Time Leap Machine', msg, 'teal');
    } else if (type === 'skuld_climax') {
      this.questMgr.onExecuteSkuld();
    } else if (type === 'braun_shift') {
      const res = gameState.workBraunShift();
      if (res.ok) {
        audioEngine.playShopPurchase();
        this.worldlineMgr.syncVisuals();
      }
      gameState.toast('Braun Tube Workshop', res.message, res.ok ? 'teal' : 'amber');
    } else if (type === 'give_gift' && target) {
      const [cidStr, itemId] = target.split('|');
      const cid = cidStr as Exclude<CharacterId, 'okabe'>;
      const reaction = gameState.giveGiftToNpc(itemId, cid);
      if (reaction) {
        audioEngine.playEmailChime();
        const actor = this.npcs.get(cid);
        if (actor) updateNpcBark(actor, reaction.slice(0, 48));
        this.dialogueUI.show(
          {
            id: `gift_${cid}_${itemId}`,
            lines: [{ speaker: cid, expression: 'happy', text: reaction }]
          },
          () => {},
          () => this.syncModalState(),
          cid
        );
        this.syncModalState();
      }
    }
  }

  private openRaiNetDuel(): void {
    this.rainetUI.start((won) => {
      if (won) {
        this.questMgr.onWinRaiNet();
      } else {
        gameState.toast('RaiNet Match Ended', 'Challenge Faris again anytime at MayQueen+Nyan²!', 'pink');
      }
      this.syncModalState();
    });
    this.syncModalState();
  }

  private findClosestInteraction(): InteractTarget | null {
    const px = this.player.position.x;
    const pz = this.player.position.z;
    const curZone = gameState.data.zone;
    const wl = gameState.getWorldlineConfig();

    // 0. If riding Suzuha's bicycle and near a door, dismount; otherwise prioritize doors/NPCs/bike
    // 1. Doors
    for (const door of DOOR_TRIGGERS) {
      if (door.fromZone !== curZone) continue;
      if (Math.hypot(px - door.x, pz - door.z) <= door.radius) {
        return {
          label: door.label,
          action: () => {
            const blocked = door.blockedMessage?.(wl);
            if (blocked) {
              gameState.toast('Worldline Alteration', blocked, 'red');
              return;
            }
            audioEngine.playTone(420, 0.1, 'triangle', 0.12);
            this.enterZone(door.toZone, door.spawnX, door.spawnZ, door.spawnRotY);
          }
        };
      }
    }

    if (curZone === 'akihabara' && !this.player.isRidingBike) {
      if (Math.hypot(px - this.bikePos.x, pz - this.bikePos.z) <= 2.6) {
        return {
          label: 'Ride Suzuha’s Mountain Bike [F Bell]',
          action: () => this.mountBike()
        };
      }
    }

    // 2. NPCs in current zone
    for (const [cid, actor] of this.npcs.entries()) {
      if (!actor.group.visible) continue;
      const dist = Math.hypot(px - actor.group.position.x, pz - actor.group.position.z);
      if (dist <= 3.0) {
        return {
          label: `Talk to ${CHARACTERS[cid].name}`,
          action: () => this.startNpcConversation(cid)
        };
      }
    }

    // 3. Interior props
    for (const item of this.interiors.interactables) {
      if (item.zone !== curZone) continue;
      if (Math.hypot(px - item.x, pz - item.z) <= item.radius) {
        return {
          label: item.label,
          action: () => {
            if (item.id === 'braun_crt42') {
              this.questMgr.onToggleCrt42();
            } else if (item.id === 'braun_parttime') {
              const res = gameState.workBraunShift();
              if (res.ok) {
                audioEngine.playShopPurchase();
                this.worldlineMgr.syncVisuals();
              }
              gameState.toast('Braun Tube Workshop', res.message, res.ok ? 'teal' : 'amber');
            } else if (item.id === 'lab_phonewave') {
              const res = this.questMgr.onUsePhoneWave();
              gameState.toast('PhoneWave (name subject to change)', res.message, res.needsPhoneOpen ? 'teal' : 'amber');
              if (res.needsPhoneOpen) this.togglePhone('dmail');
            } else if (item.id === 'lab_sofa') {
              this.shopUI.show('lab_sofa');
              this.syncModalState();
            } else if (item.id === 'lab_daru_pc') {
              const msg = this.questMgr.onInspectDaruPc();
              gameState.toast('Daru’s Terminal', msg, 'teal');
            } else if (item.id === 'lab_timeleap') {
              const msg = this.questMgr.onUseTimeLeap();
              gameState.toast('Time Leap Machine', msg, 'teal');
            } else if (item.id === 'mayqueen_rainet') {
              this.openRaiNetDuel();
            } else if (item.id === 'mayqueen_shop') {
              this.shopUI.show('mayqueen');
              this.syncModalState();
            } else if (item.id === 'rk_8f_spot') {
              if (wl.id === 'beta_return') {
                this.questMgr.onExecuteSkuld();
              } else if (wl.satelliteCrashed) {
                gameState.toast('FG204 Time Machine', 'A massive satellite from 2036 tore straight into Radio Kaikan 8F.', 'amber');
              } else {
                gameState.toast('Radio Kaikan 8F', 'Dr. Nakabachi’s time machine conference stage. Speak to Makise Kurisu nearby.', 'amber');
              }
            }
          }
        };
      }
    }

    // 4. Outdoor Shrine IBN 5100, Akiba Gift Stall, Scrap Parts, Vending & Gachapon
    if (curZone === 'akihabara') {
      if (Math.hypot(px - -47, pz - -26) <= 3.3) {
        return {
          label: 'Browse Akiba Junk & Gift Stall',
          action: () => {
            this.shopUI.show('akiba_stall');
            this.syncModalState();
          }
        };
      }

      if (wl.ibnInShrine && !gameState.data.flags.shrineIbnTaken) {
        if (Math.hypot(px - 14, pz - 187.2) <= 3.2) {
          return {
            label: 'Take IBN 5100 Retro Computer',
            action: () => this.questMgr.onCollectShrineIbn()
          };
        }
      }

      for (const scrap of this.world.getActiveScrapNodes(gameState.data.collectedScraps)) {
        if (Math.hypot(px - scrap.x, pz - scrap.z) <= 2.3) {
          return {
            label: `Salvage ${scrap.name} (+${scrap.parts} Parts)`,
            action: () => this.questMgr.onCollectScrap(scrap.id, scrap.name, scrap.parts)
          };
        }
      }

      for (const m of STREET_MACHINES) {
        if (Math.hypot(px - m.x, pz - m.z) <= 2.6) {
          return {
            label: m.label,
            action: () => {
              if (m.kind === 'dk_pepper') this.questMgr.onDrinkVending(m.id);
              else this.questMgr.onSpinGachapon(m.upaRewardPool ?? ['upa_green']);
            }
          };
        }
      }
    }

    return null;
  }

  private getSurfaceType(zone: ZoneId, x: number, z: number, wetness: number): 'asphalt' | 'wet' | 'wood' | 'gravel' {
    if (zone === 'lab' || zone === 'braun') return 'wood';
    if (zone === 'mayqueen' || zone === 'radio_kaikan') return 'asphalt';
    if (wetness > 0.4) return 'wet';
    if (Math.abs(x - 14) < 18 && Math.abs(z - 186) < 18) return 'gravel';
    return 'asphalt';
  }

  private handleGlobalHotkeys(): void {
    if (this.input.consumePress('Escape')) {
      if (this.photoMode) {
        this.setPhotoMode(false);
        return;
      }
      if (this.dialogueUI.isOpen()) this.dialogueUI.close();
      else if (this.phoneUI.isOpen()) this.phoneUI.close();
      else if (this.mapUI.isOpen()) this.mapUI.close();
      else if (this.journalUI.isOpen()) this.journalUI.close();
      else if (this.rainetUI.isOpen()) this.rainetUI.close();
      else if (this.shopUI.isOpen()) this.shopUI.close();
      else if (this.pauseUI.isOpen()) this.pauseUI.close();
      else if (gameState.data.started) {
        this.pauseUI.toggle(true);
      }
      this.syncModalState();
      return;
    }

    if (!gameState.data.started) return;

    if (this.dialogueUI.isOpen()) {
      if (this.input.consumePress('Space') || this.input.consumePress('KeyE') || this.input.consumePress('Enter')) {
        this.dialogueUI.advanceOrClose();
      }
      return;
    }

    if (this.input.consumePress('F9')) {
      this.togglePhotoMode();
      return;
    }

    if (this.input.consumePress('KeyP') || this.input.consumePress('Tab')) {
      this.togglePhone();
      return;
    }
    if (this.input.consumePress('KeyM')) {
      this.toggleMap();
      return;
    }
    if (this.input.consumePress('KeyJ') || this.input.consumePress('KeyI')) {
      this.toggleJournal();
      return;
    }
    if (this.input.consumePress('KeyG')) {
      this.toggleGraphicsStyle();
      return;
    }
    if (this.input.consumePress('KeyB')) {
      this.toggleBlueprintMode();
      return;
    }

    if (this.isAnyOverlayOpen()) {
      this.input.clearPresses();
      return;
    }

    if (this.input.consumePress('KeyT')) {
      gameState.advanceTime(120);
      this.worldlineMgr.syncVisuals();
      gameState.toast('Time Passed (+2h)', `${gameState.getFormattedDateTime()} (${gameState.getTimePeriod()})`, 'amber');
    }

    if (this.input.consumePress('KeyF') && this.player.isRidingBike) {
      audioEngine.playBikeBell();
    }

    if (this.input.consumePress('KeyE') && !this.photoMode) {
      if (this.activeInteract) {
        this.activeInteract.action();
      } else if (this.player.isRidingBike) {
        this.dismountBike();
      }
    }
  }

  private loop(now: number): void {
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    const elapsed = now / 1000;

    this.handleGlobalHotkeys();

    if (!gameState.data.started) {
      this.titleOrbitAngle += dt * 0.14;
      this.world.group.visible = true;
      this.ambient.group.visible = true;
      this.player.rig.group.visible = false;
      this.camera.position.set(
        8 + Math.cos(this.titleOrbitAngle) * 48,
        24,
        46 + Math.sin(this.titleOrbitAngle) * 48
      );
      this.camera.lookAt(12, 8, 52);
      const dn = this.dayNight.update(17.6 * 60, new THREE.Vector3(-5, 0, 10), false);
      this.renderer.setNightHdri(this.scene, dn.isNight);
      this.world.updateNightGlow(dn.neonFactor);
      this.world.update(elapsed, dt, [], this.dayNight.sunDirection);
      this.ambient.update(dt, new THREE.Vector3(0, 0, 0), true, false, false, false, 1);
      this.renderer.render(this.scene, this.camera, elapsed);
      requestAnimationFrame((t) => this.loop(t));
      return;
    }

    this.player.rig.group.visible = true;
    const curZone = gameState.data.zone;
    const isOutdoor = curZone === 'akihabara';
    const wl = gameState.getWorldlineConfig();
    const paused = this.isAnyOverlayOpen();

    const weatherState = paused
      ? this.weather.getState()
      : this.weather.update(dt, isOutdoor);

    if (weatherState.thunderTriggered) {
      audioEngine.playThunder();
    }

    const occluders = isOutdoor
      ? this.world.getCameraOccluders()
      : this.interiors.getCameraOccluders(curZone);

    if (!paused) {
      if (this.photoMode) {
        this.player.updatePhotoCamera(dt, occluders);
      } else {
        gameState.advanceTime(dt * 0.65);
        const moveRes = this.player.update(dt, curZone, gameState.data.stamina, gameState.data.maxStamina, occluders);
        gameState.data.stamina = moveRes.stamina;
        gameState.data.playerPos = {
          x: this.player.position.x,
          y: this.player.position.y,
          z: this.player.position.z,
          rotY: this.player.rotY
        };
        if (moveRes.stepTriggered) {
          const surface = this.getSurfaceType(
            curZone,
            this.player.position.x,
            this.player.position.z,
            weatherState.wetness
          );
          audioEngine.playFootstep(surface, moveRes.isSprinting);
          if (isOutdoor && (moveRes.isSprinting || weatherState.wetness > 0.35)) {
            this.particles.spawnStepPuff(this.player.position.x, this.player.position.z, weatherState.wetness > 0.35);
          }
        }
      }
    }

    const { isDay, neonFactor, isNight } = this.dayNight.update(
      gameState.data.timeMinutes,
      this.player.position,
      !isOutdoor,
      weatherState
    );
    this.renderer.setNightHdri(this.scene, isNight && isOutdoor);
    audioEngine.updateAmbience(isDay, !isOutdoor, weatherState.rainIntensity);
    this.hud.setWeather(weatherState.current);
    this.particles.update(
      dt,
      elapsed,
      this.player.position,
      isOutdoor,
      wl.satelliteCrashed,
      isDay,
      weatherState.rainIntensity
    );

    if (isOutdoor) {
      this.world.setWetness(weatherState.wetness);
      this.world.updateNightGlow(neonFactor);
      this.world.updateBeacons(
        elapsed,
        this.player.position,
        this.hud.getOutdoorBeaconPos(),
        gameState.data.customWaypoint
      );
      this.world.update(elapsed, dt, gameState.data.collectedScraps, this.dayNight.sunDirection);
    }

    const isRaining = weatherState.rainIntensity > 0.38;
    const isDarkOrWet = !isDay || weatherState.overcast > 0.35;
    const visFactor = 1.0 - weatherState.rainIntensity * 0.25;

    const ambientRes = paused
      ? {
          rounderAlertRate: 0,
          highestRounderState: 'patrol' as const,
          trafficNsState: 'green' as const,
          trafficEwState: 'red' as const
        }
      : this.ambient.update(
          dt,
          this.player.position,
          isOutdoor,
          wl.roundersActive,
          isDarkOrWet,
          isRaining,
          visFactor,
          () => audioEngine.playCarHorn()
        );

    if (isOutdoor) {
      this.world.setTrafficPhase(ambientRes.trafficNsState, ambientRes.trafficEwState);
    }

    if (wl.roundersActive && isOutdoor && !paused && !this.photoMode) {
      if (ambientRes.rounderAlertRate > 0) {
        this.hud.sernAlertLevel = Math.min(100, this.hud.sernAlertLevel + ambientRes.rounderAlertRate * dt);
        if (this.hud.sernAlertLevel >= 100) {
          this.hud.sernAlertLevel = 0;
          audioEngine.playReadingSteiner();
          this.enterZone('lab', 0, 3.2, Math.PI);
          gameState.toast(
            'Cornered by SERN Rounders!',
            'You escaped back to Future Gadget Lab 2F! Turn ON the 42" CRT (1F) and use the Time Leap Machine!',
            'red'
          );
        }
      } else {
        this.hud.sernAlertLevel = Math.max(0, this.hud.sernAlertLevel - 26 * dt);
      }
    } else {
      this.hud.sernAlertLevel = 0;
    }

    const npcDots = paused
      ? []
      : this.npcAI.update(dt, elapsed, this.npcs, this.player.position, isRaining);

    if (!paused) {
      this.activeInteract = this.photoMode ? null : this.findClosestInteraction();
      if (!this.activeInteract && this.player.isRidingBike && !this.photoMode) {
        this.activeInteract = {
          label: 'Dismount Suzuha’s Bike [E] • Bell [F]',
          action: () => this.dismountBike()
        };
      }
      this.hud.setPrompt(this.activeInteract?.label ?? null);
      this.hud.updateFrame(
        this.player.position.x,
        this.player.position.z,
        this.player.rotY,
        this.player.camYaw,
        npcDots
      );
    }

    this.renderer.render(this.scene, this.camera, elapsed);
    requestAnimationFrame((t) => this.loop(t));
  }

  private bindDebugHook(): void {
    (window as unknown as { __SG_GAME__: unknown }).__SG_GAME__ = {
      getState: () => ({
        started: gameState.data.started,
        worldline: gameState.data.worldline,
        divergence: gameState.getWorldlineConfig().divergence,
        zone: gameState.data.zone,
        chapter: gameState.data.chapter,
        crt42On: gameState.data.crt42On,
        weather: this.weather.getMode(),
        pos: gameState.data.playerPos
      })
    };
  }
}

new SteinsGateGame();
