import * as THREE from 'three';
import { CHARACTERS, getCharacterScheduleSlot } from '../data/characters';
import { QUEST_DEFS } from '../data/quests';
import { CollisionSystem } from '../engine/CollisionSystem';
import { gameState } from '../systems/GameState';
import { CharacterId, WorldlineId, ZoneId } from '../types/game';
import {
  animateHumanoid,
  IdleStyle,
  NpcActor,
  updateNpcBark,
  updateNpcMarker
} from '../world/CharacterMeshes';
import { animateVrmCharacter } from '../world/VrmCharacterManager';
import { MinimapNpcDot } from '../ui/HUD';

interface NpcRuntime {
  x: number;
  z: number;
  rotY: number;
  targetX: number;
  targetZ: number;
  waitTimer: number;
  walkPhase: number;
  barkTimer: number;
  barkCooldown: number;
  lastZone: ZoneId;
  wpIdx: number;
}

const CONTEXT_BARKS: Record<
  Exclude<CharacterId, 'okabe'>,
  { general: string[]; rain: string[]; alert: string[] }
> = {
  kurisu: {
    general: [
      'Okabe, did you log the microwave variance?',
      'Stop staring like that—I have papers to review.',
      'Kerr black holes require insane electron injection...'
    ],
    rain: ['Tch, didn’t expect a Tokyo summer squall today.', 'Humidity is bad for Lab equipment!'],
    alert: ['Stay off the main streets—SERN is sweeping Akiba!']
  },
  mayuri: {
    general: [
      'Tutturu~♪ Look at the sky, Okarin!',
      'Mayushii wants to find the Metal Upa!',
      'Did you eat Juicy Karaage No.1 today?'
    ],
    rain: ['Pitter-patter~ Good thing Mayushii brought her umbrella!', 'Don’t catch a cold, Okarin!'],
    alert: ['Okarin... those men in black look scary...']
  },
  daru: {
    general: [
      '@channel is blowing up over John Titor’s posts!',
      'Need some more parts for the Time Leap rig, bro.',
      '2D moe girls > 3D heatstroke, tbh.'
    ],
    rain: ['Rainy Akiba slows down the Wi-Fi lag? Kinda.', 'Don’t drip water on my keyboard, Okarin!'],
    alert: ['I’m scrambling our IPs! Get back inside the Lab!']
  },
  suzuha: {
    general: [
      'Always check the exits before entering an alley.',
      'Need any bicycle tuning, Okabe?',
      'Keep your eyes on Radio Kaikan.'
    ],
    rain: ['Rain hides footsteps. Useful if anyone’s tailing you.', 'Classic Tokyo summer thunderstorm.'],
    alert: ['Heads down! Don’t cross their red scan cones!']
  },
  faris: {
    general: [
      'Welcome home, Master-nyan~!',
      'Nobody beats Faris at RaiNet Access Battlers, nyan!',
      'Chuo-dori sparkles brightest when moe thrives!'
    ],
    rain: ['Even summer rain can’t dampen MayQueen’s shine, nyan!', 'Come warm up with a café Mocha-nyan!'],
    alert: ['Be careful out there, Kyouma-nyan!']
  },
  luka: {
    general: [
      'May peace bless the shrine today...',
      'Um, Okabe-san... I’m practicing my Samidare posture.',
      'Do you think the IBN 5100 is safe inside?'
    ],
    rain: ['The cedar leaves smell so fresh in the rain...', 'Please step under the shrine roof if you’re wet!'],
    alert: ['Okabe-san, please stay safe from those men!']
  },
  moeka: {
    general: [
      '...Sending email. Don’t interrupt.',
      '...Have you seen the IBN 5100?',
      '...FB hasn’t replied yet...'
    ],
    rain: ['...Raindrops on the keypad...', '...Still waiting for mail.'],
    alert: ['...Stay back. Orders are absolute.']
  },
  braun: {
    general: [
      'Hey Okabe! Don’t rattle the floorboards upstairs!',
      'CRTs have soul—flat panels will never replace ’em.',
      'Rent’s due on the 31st, got it?!'
    ],
    rain: ['Keep wet coats out of my tube shop!', 'Humidity makes high-voltage flybacks hiss.'],
    alert: ['Get indoors, idiot! You’re drawing heat to the building!']
  }
};

// Local open patrol offsets per outdoor/indoor anchor so Lab Mems live & breathe around their spots
const LOCAL_WANDER_OFFSETS: Partial<Record<Exclude<CharacterId, 'okabe'>, [number, number][]>> = {
  kurisu: [
    [0, 0],
    [1.8, -2.2],
    [-1.4, -1.6]
  ],
  mayuri: [
    [0, 0],
    [-2.0, -2.5],
    [1.5, 1.4]
  ],
  daru: [
    [0, 0],
    [-0.4, 0.2]
  ],
  suzuha: [
    [0, 0],
    [2.6, 2.2],
    [-1.5, 3.0]
  ],
  faris: [
    [0, 0],
    [-2.2, 2.6],
    [1.2, 1.4]
  ],
  luka: [
    [0, 0],
    [2.2, -1.4],
    [-2.4, -1.2]
  ],
  moeka: [
    [0, 0],
    [1.6, -2.4],
    [-1.4, 1.8]
  ],
  braun: [
    [0, 0],
    [1.2, 0.6],
    [-0.8, 1.2]
  ]
};

export class NpcBehaviorSystem {
  private states = new Map<Exclude<CharacterId, 'okabe'>, NpcRuntime>();

  constructor(private collision: CollisionSystem) {}

  private pickIdleStyle(
    cid: Exclude<CharacterId, 'okabe'>,
    distToPlayer: number,
    isOutdoor: boolean,
    isRaining: boolean
  ): IdleStyle {
    if (isOutdoor && isRaining) return 'default';
    if (distToPlayer < 4.8 && (cid === 'mayuri' || cid === 'faris')) return 'wave';
    if (cid === 'moeka') return 'phone';
    if (cid === 'daru') return 'typing';
    if (cid === 'luka') return 'sweep';
    if (cid === 'kurisu') return 'arms_crossed';
    return 'default';
  }

  private chooseBark(
    cid: Exclude<CharacterId, 'okabe'>,
    isRaining: boolean,
    roundersActive: boolean,
    wl: WorldlineId
  ): string {
    const bank = CONTEXT_BARKS[cid];
    if (roundersActive && cid !== 'moeka') return bank.alert[Math.floor(Math.random() * bank.alert.length)];
    if (isRaining && Math.random() < 0.65) {
      return bank.rain[Math.floor(Math.random() * bank.rain.length)];
    }
    if (wl === 'steins_gate' && cid === 'kurisu') {
      return 'Akihabara looks peaceful on 1.048596%... Thank you.';
    }
    return bank.general[Math.floor(Math.random() * bank.general.length)];
  }

  public update(
    dt: number,
    elapsed: number,
    npcs: Map<Exclude<CharacterId, 'okabe'>, NpcActor>,
    playerPos: THREE.Vector3,
    isRaining: boolean
  ): MinimapNpcDot[] {
    const period = gameState.getTimePeriod();
    const curZone = gameState.data.zone;
    const wl = gameState.data.worldline;
    const ch = gameState.data.chapter;
    const wlCfg = gameState.getWorldlineConfig();
    const dots: MinimapNpcDot[] = [];
    const mainQuest = QUEST_DEFS.find((q) => q.isMain && q.chapter === ch);

    (Object.keys(CHARACTERS) as Array<Exclude<CharacterId, 'okabe'>>).forEach((cid) => {
      const def = CHARACTERS[cid];
      const slot = getCharacterScheduleSlot(cid, period, wl, ch);
      const actor = npcs.get(cid)!;
      const visible = slot.zone === curZone;
      actor.group.visible = visible;

      let st = this.states.get(cid);
      if (!st || st.lastZone !== slot.zone) {
        st = {
          x: slot.x,
          z: slot.z,
          rotY: slot.rotY ?? 0,
          targetX: slot.x,
          targetZ: slot.z,
          waitTimer: 2.5 + Math.random() * 3.0,
          walkPhase: 0,
          barkTimer: 0,
          barkCooldown: 6 + Math.random() * 8,
          lastZone: slot.zone,
          wpIdx: 0
        };
        this.states.set(cid, st);
      }

      dots.push({
        x: visible ? st.x : slot.x,
        z: visible ? st.z : slot.z,
        zone: slot.zone,
        color: '#3de0c8'
      });

      if (!visible) return;

      const isOutdoor = curZone === 'akihabara';
      const distPlayer = Math.hypot(playerPos.x - st.x, playerPos.z - st.z);

      // Update umbrella outdoors in rain
      actor.umbrella.visible = isOutdoor && isRaining;

      // Local autonomous wander state machine (pauses politely when Okabe approaches within 4.8m)
      let isMoving = false;
      if (distPlayer < 4.8) {
        // Face Okabe attentively
        const lookAngle = Math.atan2(playerPos.x - st.x, playerPos.z - st.z);
        let diff = lookAngle - st.rotY;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        st.rotY += diff * Math.min(1, dt * 7);
      } else {
        const toTarget = Math.hypot(st.targetX - st.x, st.targetZ - st.z);
        if (toTarget > 0.25) {
          isMoving = true;
          const speed = 1.65;
          const dirX = (st.targetX - st.x) / toTarget;
          const dirZ = (st.targetZ - st.z) / toTarget;
          const nextX = st.x + dirX * speed * dt;
          const nextZ = st.z + dirZ * speed * dt;
          const resolved = this.collision.resolveMove(curZone, st.x, st.z, nextX, nextZ, 0.48);
          st.x = resolved.x;
          st.z = resolved.z;

          const desiredRot = Math.atan2(dirX, dirZ);
          let diff = desiredRot - st.rotY;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          st.rotY += diff * Math.min(1, dt * 8);
          st.walkPhase += dt * 7.2;

          // Abort early if bumped into something unexpected
          if (Math.hypot(resolved.x - nextX, resolved.z - nextZ) > 0.08) {
            st.targetX = st.x;
            st.targetZ = st.z;
          }
        } else {
          st.walkPhase = 0;
          st.waitTimer -= dt;
          if (st.waitTimer <= 0) {
            st.waitTimer = 3.5 + Math.random() * 4.5;
            const offsets = LOCAL_WANDER_OFFSETS[cid] ?? [[0, 0]];
            st.wpIdx = (st.wpIdx + 1) % offsets.length;
            const [ox, oz] = offsets[st.wpIdx];
            // Keep tight indoors
            const scale = isOutdoor ? 1.0 : 0.45;
            st.targetX = slot.x + ox * scale;
            st.targetZ = slot.z + oz * scale;
          }
        }
      }

      actor.group.position.set(st.x, 0, st.z);
      actor.group.rotation.y = st.rotY;

      const idleStyle = this.pickIdleStyle(cid, distPlayer, isOutdoor, isRaining);
      if (actor.vrm) {
        animateVrmCharacter(
          actor.vrm,
          dt,
          st.walkPhase,
          isMoving,
          false,
          true,
          elapsed + slot.x * 0.2,
          idleStyle,
          isOutdoor && isRaining,
          false
        );
      } else {
        animateHumanoid(
          actor.joints,
          st.walkPhase,
          isMoving,
          false,
          true,
          elapsed + slot.x * 0.2,
          idleStyle,
          isOutdoor && isRaining
        );
      }

      // Ambient overhead speech barks when walking nearby
      st.barkCooldown = Math.max(0, st.barkCooldown - dt);
      if (st.barkTimer > 0) {
        st.barkTimer -= dt;
        if (st.barkTimer <= 0) {
          updateNpcBark(actor, null);
        }
      } else if (distPlayer < 6.4 && st.barkCooldown <= 0) {
        const line = this.chooseBark(cid, isRaining, wlCfg.roundersActive, wl);
        updateNpcBark(actor, line);
        st.barkTimer = 4.2;
        st.barkCooldown = 14 + Math.random() * 10;
      }

      let badge: '!' | '?' | '' = '';
      if (
        (cid === 'kurisu' && ((ch === 1 && wl === 'beta_prologue') || ch === 5 || wl === 'beta_return')) ||
        (cid === 'daru' && ch === 3)
      ) {
        badge = '!';
      } else if (cid === 'faris' && !gameState.isObjectiveDone('side_win_rainet')) {
        badge = '?';
      } else if (
        mainQuest &&
        mainQuest.objectives.some((o) => !gameState.isObjectiveDone(o.id) && o.text.toLowerCase().includes(cid))
      ) {
        badge = '!';
      }
      updateNpcMarker(actor, def.name.split(' ')[0], badge);
    });

    return dots;
  }
}
