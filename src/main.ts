import './styles/main.css';
import * as THREE from 'three';
import { DOOR_TRIGGERS, STREET_MACHINES } from './data/akihabaraMap';
import { buildCharacterDialogue, CHARACTERS, getCharacterScheduleSlot } from './data/characters';
import { QUEST_DEFS } from './data/quests';
import { audioEngine } from './engine/AudioEngine';
import { CollisionSystem } from './engine/CollisionSystem';
import { DayNightSystem } from './engine/DayNightSystem';
import { InputManager } from './engine/InputManager';
import { PlayerController } from './engine/PlayerController';
import { GameRenderer } from './engine/Renderer';
import { gameState } from './systems/GameState';
import { QuestManager } from './systems/QuestManager';
import { WorldlineManager } from './systems/WorldlineManager';
import { CharacterId, DialogueChoice, ZoneId } from './types/game';
import { DialogueUI } from './ui/DialogueUI';
import { FlipPhoneUI } from './ui/FlipPhoneUI';
import { GameHUD, MinimapNpcDot } from './ui/HUD';
import { InventoryUI } from './ui/InventoryUI';
import { RaiNetMinigame } from './ui/RaiNetMinigame';
import { WorldMapUI } from './ui/WorldMapUI';
import { AkihabaraWorld } from './world/AkihabaraWorld';
import { AmbientLife } from './world/AmbientLife';
import { AtmosphericParticles } from './world/AtmosphericParticles';
import { animateHumanoid, createNpcActor, createOkabeRig, NpcActor, updateNpcMarker } from './world/CharacterMeshes';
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
  private input: InputManager;
  private world: AkihabaraWorld;
  private interiors: InteriorsManager;
  private ambient: AmbientLife;
  private particles: AtmosphericParticles;
  private player: PlayerController;
  private npcs = new Map<Exclude<CharacterId, 'okabe'>, NpcActor>();
  private worldlineMgr: WorldlineManager;
  private questMgr: QuestManager;

  private hud: GameHUD;
  private phoneUI: FlipPhoneUI;
  private dialogueUI: DialogueUI;
  private mapUI: WorldMapUI;
  private journalUI: InventoryUI;
  private rainetUI: RaiNetMinigame;
  private titleRoot = document.getElementById('title-root')!;

  private lastTime = performance.now();
  private activeInteract: InteractTarget | null = null;
  private titleOrbitAngle = 0;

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

    // Spawn NPCs
    (Object.keys(CHARACTERS) as Array<Exclude<CharacterId, 'okabe'>>).forEach((cid) => {
      const actor = createNpcActor(cid);
      this.scene.add(actor.group);
      this.npcs.set(cid, actor);
    });

    this.worldlineMgr = new WorldlineManager(this.world, this.interiors);
    this.questMgr = new QuestManager(this.worldlineMgr);

    // UI Setup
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
      onToggleBlueprint: () => this.toggleBlueprintMode()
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

    this.hud.setVisible(false);
    this.worldlineMgr.syncVisuals();
    this.renderTitleScreen();
    this.bindDebugHook();

    requestAnimationFrame((t) => this.loop(t));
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
          Phone Trigger D-Mails, Time Leaps, and the battle to open the Steins Gate.
        </p>
        <div class="title-actions">
          <button class="sg-btn primary" id="btn-new-story">NEW STORY (BETA 1.130426%)</button>
          ${hasSave ? '<button class="sg-btn" id="btn-continue">CONTINUE SAVED WORLDLINE</button>' : ''}
          <button class="sg-btn teal" id="btn-free-roam">OPEN WORLD FREE ROAM (ALL WORLDLINES)</button>
        </div>
        <div class="title-features">
          <div class="title-feat-card"><strong>Explorable Akihabara</strong><br/>Chuo-dori, Radio Kaikan, Future Gadget Lab, Braun Workshop, MayQueen+Nyan², UPX & Yanabayashi Shrine</div>
          <div class="title-feat-card"><strong>Live Worldline Shifts</strong><br/>Reading Steiner effects, FG204 satellite crash, Moe-erased Akihabara & SERN Rounder patrols</div>
          <div class="title-feat-card"><strong>9 Lab Mems & Schedules</strong><br/>Okabe, Kurisu, Mayuri, Daru, Suzuha, Faris, Luka, Moeka & Mr. Braun with VN portraits</div>
          <div class="title-feat-card"><strong>Gadgets, Upas & RaiNet</strong><br/>Craft Future Gadgets #1–#8, pull Metal Upas & duel Faris in RaiNet Access Battlers</div>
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
        'Head east to Old Radio Kaikan 8F for Dr. Nakabachi’s lecture!',
        'amber'
      );
    }
  }

  private enterZone(zone: ZoneId, x: number, z: number, rotY: number): void {
    gameState.setZone(zone, x, z, rotY);
    this.world.group.visible = zone === 'akihabara';
    this.interiors.setActiveZone(zone);
    this.player.teleport(x, z, rotY);
    this.questMgr.onZoneEntered(zone);
    this.worldlineMgr.syncVisuals();
  }

  private isAnyOverlayOpen(): boolean {
    return (
      !gameState.data.started ||
      this.phoneUI.isOpen() ||
      this.dialogueUI.isOpen() ||
      this.mapUI.isOpen() ||
      this.journalUI.isOpen() ||
      this.rainetUI.isOpen()
    );
  }

  private syncModalState(): void {
    this.input.setModalOpen(this.isAnyOverlayOpen());
  }

  private togglePhone(tab?: 'inbox' | 'dmail' | 'contacts' | 'lore'): void {
    if (!gameState.data.started) return;
    this.mapUI.close();
    this.journalUI.close();
    this.phoneUI.toggle(tab);
    this.syncModalState();
  }

  private toggleMap(): void {
    if (!gameState.data.started || this.dialogueUI.isOpen() || this.rainetUI.isOpen()) return;
    this.phoneUI.close();
    this.journalUI.close();
    this.mapUI.toggle();
    this.syncModalState();
  }

  private toggleJournal(): void {
    if (!gameState.data.started || this.dialogueUI.isOpen() || this.rainetUI.isOpen()) return;
    this.phoneUI.close();
    this.mapUI.close();
    this.journalUI.toggle();
    this.syncModalState();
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
    const node = buildCharacterDialogue(
      charId,
      gameState.data.worldline,
      gameState.data.chapter,
      gameState.data.crt42On,
      gameState.data.rainetWins
    );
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

  private updateNpcs(elapsed: number): MinimapNpcDot[] {
    const period = gameState.getTimePeriod();
    const curZone = gameState.data.zone;
    const wl = gameState.data.worldline;
    const ch = gameState.data.chapter;
    const dots: MinimapNpcDot[] = [];
    const mainQuest = QUEST_DEFS.find((q) => q.isMain && q.chapter === ch);

    (Object.keys(CHARACTERS) as Array<Exclude<CharacterId, 'okabe'>>).forEach((cid) => {
      const def = CHARACTERS[cid];
      const slot = getCharacterScheduleSlot(cid, period, wl, ch);
      const actor = this.npcs.get(cid)!;
      const visible = slot.zone === curZone;
      actor.group.visible = visible;

      dots.push({ x: slot.x, z: slot.z, zone: slot.zone, color: '#3de0c8' });

      if (visible) {
        actor.group.position.set(slot.x, 0, slot.z);
        // Subtle idle breathing & face Okabe when nearby
        const dist = Math.hypot(this.player.position.x - slot.x, this.player.position.z - slot.z);
        if (dist < 4.5) {
          const lookAngle = Math.atan2(this.player.position.x - slot.x, this.player.position.z - slot.z);
          actor.group.rotation.y = lookAngle;
        } else {
          actor.group.rotation.y = slot.rotY ?? 0;
        }
        animateHumanoid(actor.joints, 0, false, false, true, elapsed + slot.x * 0.2);

        let badge: '!' | '?' | '' = '';
        if (
          (cid === 'kurisu' && ((ch === 1 && wl === 'beta_prologue') || ch === 5 || wl === 'beta_return')) ||
          (cid === 'daru' && ch === 3)
        ) {
          badge = '!';
        } else if (cid === 'faris' && !gameState.isObjectiveDone('side_win_rainet')) {
          badge = '?';
        } else if (mainQuest && mainQuest.objectives.some((o) => !gameState.isObjectiveDone(o.id) && o.text.toLowerCase().includes(cid))) {
          badge = '!';
        }
        updateNpcMarker(actor, def.name.split(' ')[0], badge);
      }
    });
    return dots;
  }

  private findClosestInteraction(): InteractTarget | null {
    const px = this.player.position.x;
    const pz = this.player.position.z;
    const curZone = gameState.data.zone;
    const wl = gameState.getWorldlineConfig();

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

    // 2. NPCs in current zone
    for (const [cid, actor] of this.npcs.entries()) {
      if (!actor.group.visible) continue;
      const dist = Math.hypot(px - actor.group.position.x, pz - actor.group.position.z);
      if (dist <= 2.9) {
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
            } else if (item.id === 'lab_phonewave') {
              const res = this.questMgr.onUsePhoneWave();
              gameState.toast('PhoneWave (name subject to change)', res.message, res.needsPhoneOpen ? 'teal' : 'amber');
              if (res.needsPhoneOpen) this.togglePhone('dmail');
            } else if (item.id === 'lab_sofa') {
              gameState.advanceTime(120);
              gameState.data.stamina = gameState.data.maxStamina;
              this.worldlineMgr.syncVisuals();
              gameState.toast('Rested on Lab Sofa', `Time advanced +2 hours (${gameState.getFormattedDateTime()}).`, 'amber');
            } else if (item.id === 'lab_daru_pc') {
              const msg = this.questMgr.onInspectDaruPc();
              gameState.toast('Daru’s Terminal', msg, 'teal');
            } else if (item.id === 'lab_timeleap') {
              const msg = this.questMgr.onUseTimeLeap();
              gameState.toast('Time Leap Machine', msg, 'teal');
            } else if (item.id === 'mayqueen_rainet') {
              this.openRaiNetDuel();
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

    // 4. Outdoor Shrine IBN 5100, Scrap Parts, Vending & Gachapon
    if (curZone === 'akihabara') {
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

  private handleGlobalHotkeys(): void {
    if (this.input.consumePress('Escape')) {
      if (this.dialogueUI.isOpen()) this.dialogueUI.close();
      else if (this.phoneUI.isOpen()) this.phoneUI.close();
      else if (this.mapUI.isOpen()) this.mapUI.close();
      else if (this.journalUI.isOpen()) this.journalUI.close();
      else if (this.rainetUI.isOpen()) this.rainetUI.close();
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

    if (this.input.consumePress('KeyE') && this.activeInteract) {
      this.activeInteract.action();
    }
  }

  private loop(now: number): void {
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    const elapsed = now / 1000;

    this.handleGlobalHotkeys();

    if (!gameState.data.started) {
      // Orbit camera gracefully over real-world Akihabara Chuo-dori & Radio Kaikan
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
      this.dayNight.update(17.6 * 60, new THREE.Vector3(-5, 0, 10), false);
      this.world.update(elapsed, []);
      this.ambient.update(dt, new THREE.Vector3(0, 0, 0), true, false);
      this.renderer.render(this.scene, this.camera, elapsed);
      requestAnimationFrame((t) => this.loop(t));
      return;
    }

    this.player.rig.group.visible = true;
    const curZone = gameState.data.zone;
    const isOutdoor = curZone === 'akihabara';
    const wl = gameState.getWorldlineConfig();

    if (!this.isAnyOverlayOpen()) {
      // 1 in-game minute per 1.5 real seconds
      gameState.advanceTime(dt * 0.65);

      const moveRes = this.player.update(dt, curZone, gameState.data.stamina, gameState.data.maxStamina);
      gameState.data.stamina = moveRes.stamina;
      gameState.data.playerPos = {
        x: this.player.position.x,
        y: this.player.position.y,
        z: this.player.position.z,
        rotY: this.player.rotY
      };
    }

    const isDay = this.dayNight.update(gameState.data.timeMinutes, this.player.position, !isOutdoor);
    audioEngine.updateAmbience(isDay, !isOutdoor);
    this.particles.update(dt, elapsed, this.player.position, isOutdoor, wl.satelliteCrashed, isDay);

    if (isOutdoor) {
      this.world.update(elapsed, gameState.data.collectedScraps);
    }

    const { rounderAlertRate } = this.ambient.update(dt, this.player.position, isOutdoor, wl.roundersActive);
    if (wl.roundersActive && isOutdoor && !this.isAnyOverlayOpen()) {
      if (rounderAlertRate > 0) {
        this.hud.sernAlertLevel = Math.min(100, this.hud.sernAlertLevel + rounderAlertRate * dt);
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

    const npcDots = this.updateNpcs(elapsed);
    this.activeInteract = this.isAnyOverlayOpen() ? null : this.findClosestInteraction();
    this.hud.setPrompt(this.activeInteract?.label ?? null);
    this.hud.updateFrame(this.player.position.x, this.player.position.z, this.player.rotY, npcDots);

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
        pos: gameState.data.playerPos
      })
    };
  }
}

new SteinsGateGame();
