import { FUTURE_GADGETS, UPA_CAPSULES } from '../data/gadgets';
import { audioEngine } from '../engine/AudioEngine';
import { DMailDef, ZoneId } from '../types/game';
import { gameState } from './GameState';
import { WorldlineManager } from './WorldlineManager';

export class QuestManager {
  constructor(private worldlines: WorldlineManager) {}

  public onZoneEntered(zone: ZoneId): void {
    if (zone === 'radio_kaikan' && gameState.data.chapter === 1) {
      if (gameState.completeObjective('ch1_enter_rk')) {
        gameState.toast('Radio Kaikan 8F', 'Find Makise Kurisu near the conference podium.', 'amber');
      }
    }
    if (zone === 'braun' && gameState.data.chapter === 2 && gameState.data.crt42On) {
      gameState.completeObjective('ch2_turn_crt');
    }
  }

  public onTalkedToCharacter(charId: string): void {
    if (charId === 'kurisu' && gameState.data.worldline === 'beta_prologue' && gameState.data.chapter === 1) {
      if (gameState.completeObjective('ch1_find_kurisu')) {
        gameState.toast(
          'Phone Trigger Ready',
          'Open your Flip Phone [P] -> D-Mail tab and send the First D-Mail to Daru!',
          'amber'
        );
      }
    }
  }

  public onToggleCrt42(): void {
    const next = gameState.toggleCrt42();
    audioEngine.playCrtClick();
    this.worldlines.syncVisuals();
    gameState.toast(
      `42" CRT TV ${next ? 'POWERED ON' : 'POWERED OFF'}`,
      next
        ? 'Kerr black hole lifter is active! PhoneWave upstairs can now send D-Mails & Time Leaps.'
        : 'PhoneWave upstairs has lost its Kerr lifter.',
      next ? 'teal' : 'amber'
    );
    if (next && gameState.data.chapter === 2) {
      gameState.completeObjective('ch2_turn_crt');
    }
  }

  public onUsePhoneWave(): { needsPhoneOpen: boolean; message: string } {
    if (!gameState.data.crt42On) {
      return {
        needsPhoneOpen: false,
        message: 'The PhoneWave hums weakly and shuts off—Mr. Braun’s 42" CRT downstairs (1F) must be turned ON!'
      };
    }

    if (gameState.data.chapter === 2 && !gameState.isObjectiveDone('ch2_test_phonewave')) {
      gameState.completeObjective('ch2_turn_crt');
      gameState.completeObjective('ch2_test_phonewave');
      audioEngine.playQuestComplete();
      gameState.addEmail({
        id: 'mail_kurisu_ch2',
        from: 'Makise Kurisu',
        fromId: 'kurisu',
        subject: 'Gel-Bananas & IBN 5100',
        body: 'Fine, I admit it—the PhoneWave creates miniature Kerr black holes when the 42" CRT is on. Next we need an IBN 5100 to read SERN’s logs. Try asking Luka at Yanabayashi Shrine!',
        worldlineTag: `${gameState.getWorldlineConfig().divergence}%`
      });
      return {
        needsPhoneOpen: false,
        message: 'Gel-Banana test complete! Makise Kurisu joined as Lab Mem 004. Check your Inbox & Chapter 3!'
      };
    }

    return {
      needsPhoneOpen: true,
      message: 'PhoneWave (name subject to change) primed! Opening Flip Phone D-Mail composer...'
    };
  }

  public onCollectShrineIbn(): boolean {
    const wl = gameState.getWorldlineConfig();
    if (!wl.ibnInShrine || gameState.data.flags.shrineIbnTaken) return false;
    gameState.data.flags.shrineIbnTaken = true;
    gameState.completeObjective('ch3_get_ibn');
    audioEngine.playQuestComplete();
    this.worldlines.syncVisuals();
    gameState.toast('IBN 5100 Acquired!', 'Bring the retro IBN 5100 back to Daru’s desk in Future Gadget Lab (2F).', 'teal');
    return true;
  }

  public onInspectDaruPc(): string {
    if (gameState.data.chapter === 3 && gameState.data.flags.shrineIbnTaken && !gameState.isObjectiveDone('ch3_deliver_ibn')) {
      gameState.completeObjective('ch3_deliver_ibn');
      audioEngine.playQuestComplete();
      gameState.setWorldline(gameState.data.worldline); // refresh
      this.worldlines.syncVisuals();
      gameState.addEmail({
        id: 'mail_sern_hack',
        from: 'Hashida Itaru',
        fromId: 'daru',
        subject: 'SERN Z-Program Decrypted!!',
        body: 'WHOA Okarin, I hooked up the IBN 5100! SERN has been running human time experiments ("Jellyman Reports"). Also Luka, Faris, and Moeka are asking to test D-Mails on the PhoneWave...',
        worldlineTag: `${gameState.getWorldlineConfig().divergence}%`
      });
      return 'Daru connected the IBN 5100 and breached SERN’s Z-Program! Chapter 4 D-Mails are now unlocked at the PhoneWave.';
    }

    if (gameState.getWorldlineConfig().ibnInLab) {
      return 'Daru’s dual monitors hum alongside the retro IBN 5100. Echelon decryption logs are streaming cleanly.';
    }
    return 'Daru’s PC is idling on @channel. Bring him an IBN 5100 from Yanabayashi Shrine to decode SERN’s database.';
  }

  public onSendDMail(dmail: DMailDef): void {
    if (!gameState.data.sentDmails.includes(dmail.id)) {
      gameState.data.sentDmails.push(dmail.id);
    }

    if (dmail.id === 'dmail_first') {
      gameState.completeObjective('ch1_send_dmail');
      this.worldlines.shiftTo('alpha_0571', 'FIRST D-MAIL — READING STEINER');
      gameState.addEmail({
        id: 'mail_kurisu_alpha',
        from: 'Makise Kurisu',
        fromId: 'kurisu',
        subject: 'Why did you look at me like that?',
        body: 'A satellite crashed into Radio Kaikan and cancelled Nakabachi’s lecture! Meet me or head back to your "Future Gadget Lab"—and check if the 42" CRT downstairs is on.',
        worldlineTag: '0.571024%'
      });
      return;
    }

    if (dmail.id === 'dmail_loto6') {
      gameState.data.yen += 1200;
      gameState.addAffinity('daru', 10);
      this.worldlines.shiftTo(gameState.data.worldline, 'LOTO 6 D-MAIL SENT');
      gameState.toast('Loto 6 Butterfly Effect', 'Won ¥1,200 (missed a digit, just like in the anime!).', 'amber');
      return;
    }

    if (dmail.id === 'dmail_luka') {
      gameState.completeObjective('ch4_dmail_luka');
      this.worldlines.shiftTo('alpha_luka', 'LUKA D-MAIL — WORLDLINE SHIFT');
      return;
    }

    if (dmail.id === 'dmail_faris') {
      gameState.completeObjective('ch4_dmail_faris');
      this.worldlines.shiftTo('alpha_faris', 'FARIS D-MAIL — AKIHABARA MOE ERASED!');
      return;
    }

    if (dmail.id === 'dmail_moeka') {
      gameState.completeObjective('ch4_dmail_moeka');
      this.worldlines.shiftTo('alpha_moeka', 'MOEKA D-MAIL — SERN ROUNDERS DEPLOYED!');
      gameState.addEmail({
        id: 'mail_moeka_alert',
        from: 'Kiryu Moeka',
        fromId: 'moeka',
        subject: 'Sorry...',
        body: 'The IBN 5100 belongs to FB and SERN now. Do not come to Junk Street.',
        worldlineTag: '0.337187%'
      });
      return;
    }

    if (dmail.id === 'dmail_cancel_moeka') {
      gameState.completeObjective('ch5_cancel_moeka');
      this.worldlines.shiftTo('alpha_faris', 'CANCEL D-MAIL #1 — ROUNDERS HALTED');
      return;
    }

    if (dmail.id === 'dmail_cancel_faris') {
      gameState.completeObjective('ch5_cancel_faris');
      this.worldlines.shiftTo('alpha_luka', 'CANCEL D-MAIL #2 — AKIHABARA MOE RESTORED');
      return;
    }

    if (dmail.id === 'dmail_cancel_luka') {
      gameState.completeObjective('ch5_cancel_luka');
      this.worldlines.shiftTo('beta_return', 'CANCEL D-MAIL #3 — RETURN TO BETA (1.130426%)');
      gameState.addEmail({
        id: 'mail_skuld_video',
        from: 'Okabe Rintarou (2025)',
        fromId: 'okabe',
        subject: 'OPERATION SKULD — VIDEO D-MAIL',
        body: 'Open your eyes, past me. To reach Steins Gate (1.048596%), you cannot change the observed fact—deceive yourself! Craft FG-06 Cyalume Saber [J], then meet Kurisu at Radio Kaikan 8F.',
        worldlineTag: '1.130426%'
      });
    }
  }

  public onUseTimeLeap(): string {
    if (!gameState.data.crt42On) {
      return 'The Time Leap Machine requires the 42" CRT downstairs in Braun Tube Workshop (1F) to be ON!';
    }
    if (gameState.data.chapter < 5 && !gameState.data.freeRoamMode) {
      return 'Kurisu is still calibrating the neural compression headset. Advance the main story to Chapter 5 first!';
    }
    gameState.completeObjective('ch5_time_leap');
    gameState.advanceTime(-120);
    audioEngine.playReadingSteiner();
    this.worldlines.syncVisuals();
    return 'Time Leap Complete! Your memories leaped back 2 hours—now open the PhoneWave [P] and send the 3 Cancel D-Mails!';
  }

  public onExecuteSkuld(): void {
    if (!gameState.data.craftedGadgets.includes(6) && !gameState.data.freeRoamMode) {
      // Auto-help if player has parts or give Cyalume Saber via Lab Mem spirit if missing
      gameState.data.craftedGadgets.push(6);
      gameState.completeObjective('ch6_cyalume');
    }
    gameState.completeObjective('ch6_cyalume');
    gameState.completeObjective('ch6_skuld');
    this.worldlines.shiftTo('steins_gate', 'OPERATION SKULD SUCCEEDED — STEINS GATE');
    audioEngine.playQuestComplete();
    gameState.addEmail({
      id: 'mail_steins_gate',
      from: 'Makise Kurisu',
      fromId: 'kurisu',
      subject: 'Welcome to 1.048596%',
      body: 'Thank you, Okabe. Worldline Jumper is now unlocked in your Flip Phone [P] -> D-Mail tab so you can revisit any Akihabara worldline anytime!',
      worldlineTag: '1.048596%'
    });
  }

  public onSpinGachapon(pool: string[]): void {
    if (gameState.data.yen < 100) {
      gameState.toast('Not Enough Yen', 'Gachapon costs ¥100. Win RaiNet or test Loto 6 D-Mail for ¥!', 'red');
      return;
    }
    gameState.data.yen -= 100;
    audioEngine.playGachapon();

    const wl = gameState.data.worldline;
    const metalOdds = wl === 'beta_prologue' || wl === 'beta_return' || wl === 'steins_gate' ? 0.45 : 0.25;
    let chosenId = pool[0];
    if (pool.includes('upa_metal') && Math.random() < metalOdds) {
      chosenId = 'upa_metal';
    } else {
      const unowned = pool.filter((id) => !gameState.data.collectedUpas.includes(id));
      chosenId = unowned.length > 0 ? unowned[0] : pool[Math.floor(Math.random() * pool.length)];
    }

    const def = UPA_CAPSULES.find((u) => u.id === chosenId)!;
    const isNew = !gameState.data.collectedUpas.includes(chosenId);
    if (isNew) {
      gameState.data.collectedUpas.push(chosenId);
    }

    gameState.toast(
      isNew ? `New Upa: ${def.name}!` : `Pulled ${def.name}`,
      def.description,
      chosenId === 'upa_metal' ? 'teal' : 'pink'
    );

    if (gameState.data.collectedUpas.length >= 4 && !gameState.isObjectiveDone('side_upa_4')) {
      gameState.completeObjective('side_upa_4');
      gameState.data.yen += 2000;
      gameState.addAffinity('mayuri', 30);
    }
    gameState.emit('inventoryUpdated');
    gameState.save();
  }

  public onDrinkVending(vendingId: string): void {
    if (gameState.data.yen < 120) {
      gameState.toast('Not Enough Yen', 'Dk Pepper costs ¥120.', 'red');
      return;
    }
    gameState.data.yen -= 120;
    gameState.data.dkPepperCount += 1;
    gameState.data.stamina = gameState.data.maxStamina;
    audioEngine.playGachapon();

    if (!gameState.data.vendingVisited.includes(vendingId)) {
      gameState.data.vendingVisited.push(vendingId);
    }
    gameState.toast('Dk Pepper Purchased!', 'Intellectual drink acquired (+1 Can & Stamina full).', 'amber');

    if (gameState.data.vendingVisited.length >= 3 && !gameState.isObjectiveDone('side_dk_3')) {
      gameState.completeObjective('side_dk_3');
      gameState.data.dkPepperCount += 3;
      gameState.data.maxStamina += 20;
      gameState.data.stamina = gameState.data.maxStamina;
      audioEngine.playQuestComplete();
    }
    gameState.emit('inventoryUpdated');
    gameState.save();
  }

  public onCollectScrap(scrapId: string, name: string, parts: number): void {
    if (gameState.data.collectedScraps.includes(scrapId)) return;
    gameState.data.collectedScraps.push(scrapId);
    gameState.data.parts += parts;
    audioEngine.playEmailChime();
    gameState.toast('Salvaged Electric Town Parts', `${name} (+${parts} Parts)`, 'teal');
    gameState.emit('inventoryUpdated');
    gameState.save();
  }

  public onCraftGadget(gadgetId: number): void {
    const fg = FUTURE_GADGETS.find((g) => g.id === gadgetId);
    if (!fg || gameState.data.craftedGadgets.includes(gadgetId)) return;
    if (gameState.data.parts < fg.costParts) return;

    gameState.data.parts -= fg.costParts;
    gameState.data.craftedGadgets.push(gadgetId);
    this.worldlines.syncVisuals();
    gameState.toast(`Crafted ${fg.code}!`, `${fg.name} is now displayed in Future Gadget Lab 2F.`, 'teal');

    if (gadgetId === 6) {
      gameState.completeObjective('ch6_cyalume');
    }
    if (gameState.data.craftedGadgets.length >= 5 && !gameState.isObjectiveDone('side_craft_4')) {
      gameState.completeObjective('side_craft_4');
      gameState.data.maxStamina += 20;
      gameState.data.stamina = gameState.data.maxStamina;
    }
    gameState.emit('inventoryUpdated');
    gameState.save();
  }

  public onWinRaiNet(): void {
    gameState.data.rainetWins += 1;
    gameState.data.yen += 1000;
    if (!gameState.data.collectedUpas.includes('upa_metal')) {
      gameState.data.collectedUpas.push('upa_metal');
      gameState.toast('RaiNet Victory + Metal Upa!', 'Faris awarded you ¥1,000 and an ultra-rare Metal Upa!', 'teal');
    } else {
      gameState.toast('RaiNet Victory!', 'Defeated Faris NyanNyan (+¥1,000 & Affinity +30)!', 'pink');
    }
    if (!gameState.isObjectiveDone('side_win_rainet')) {
      gameState.completeObjective('side_win_rainet');
      gameState.addAffinity('faris', 30);
    } else {
      gameState.addAffinity('faris', 10);
    }
    if (gameState.data.collectedUpas.length >= 4) {
      gameState.completeObjective('side_upa_4');
    }
    gameState.emit('inventoryUpdated');
    gameState.save();
  }
}

