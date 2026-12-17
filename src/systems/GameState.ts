import { INITIAL_EMAILS } from '../data/dmails';
import { QUEST_DEFS } from '../data/quests';
import { WORLDLINES } from '../data/worldlines';
import { CharacterId, EmailMessage, GameStateData, TimePeriod, WorldlineId, ZoneId } from '../types/game';

const SAVE_KEY = 'steins_gate_akihabara_save_v1';

export type GameEventType =
  | 'stateLoaded'
  | 'worldlineChanged'
  | 'zoneChanged'
  | 'questUpdated'
  | 'inventoryUpdated'
  | 'emailReceived'
  | 'timeChanged'
  | 'affinityChanged'
  | 'crtChanged'
  | 'toast';

export interface ToastEvent {
  title: string;
  body: string;
  accent?: 'amber' | 'teal' | 'red' | 'pink';
}

type Listener<T = unknown> = (payload: T) => void;

function createInitialState(freeRoam = false): GameStateData {
  return {
    started: true,
    freeRoamMode: freeRoam,
    worldline: freeRoam ? 'alpha_0571' : 'beta_prologue',
    discoveredWorldlines: freeRoam
      ? ['beta_prologue', 'alpha_0571', 'alpha_luka', 'alpha_faris', 'alpha_moeka', 'beta_return', 'steins_gate']
      : ['beta_prologue'],
    zone: 'akihabara',
    playerPos: { x: -8, y: 0, z: 65, rotY: -0.4 },
    timeMinutes: 13 * 60 + 30, // 13:30 July 28, 2010
    dayOffset: 0,
    stamina: 100,
    maxStamina: 100,
    dkPepperCount: 2,
    yen: 1500,
    parts: freeRoam ? 12 : 4,
    crt42On: true, // Afternoon workshop hours (12:00-18:00) start ON
    crt42ManualOverride: false,
    chapter: freeRoam ? 6 : 1,
    completedObjectives: [],
    completedQuests: [],
    sentDmails: [],
    collectedUpas: [],
    collectedScraps: [],
    craftedGadgets: [8], // PhoneWave (FG-08) is in the lab from the start
    vendingVisited: [],
    rainetWins: 0,
    affinity: {
      okabe: 100,
      kurisu: 20,
      mayuri: 55,
      daru: 45,
      suzuha: 25,
      faris: 30,
      luka: 35,
      moeka: 15,
      braun: 20
    },
    emails: INITIAL_EMAILS.map((m) => ({ ...m })),
    flags: {},
    soundMuted: false,
    bgmEnabled: true
  };
}

export class GameStateStore {
  public data: GameStateData;
  private listeners = new Map<GameEventType, Set<Listener>>();

  constructor() {
    this.data = createInitialState(false);
    this.data.started = false;
  }

  public on<T = unknown>(event: GameEventType, fn: Listener<T>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(fn as Listener);
    return () => set?.delete(fn as Listener);
  }

  public emit<T = unknown>(event: GameEventType, payload?: T): void {
    const set = this.listeners.get(event);
    if (!set) return;
    set.forEach((fn) => fn(payload));
  }

  public toast(title: string, body: string, accent: ToastEvent['accent'] = 'amber'): void {
    this.emit<ToastEvent>('toast', { title, body, accent });
  }

  public hasSave(): boolean {
    try {
      return Boolean(localStorage.getItem(SAVE_KEY));
    } catch {
      return false;
    }
  }

  public startNewGame(freeRoam = false): void {
    this.data = createInitialState(freeRoam);
    this.save();
    this.emit('stateLoaded');
    this.emit('worldlineChanged', this.data.worldline);
    this.emit('questUpdated');
    this.emit('inventoryUpdated');
    this.emit('emailReceived');
  }

  public loadGame(): boolean {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw) as GameStateData;
      this.data = {
        ...createInitialState(Boolean(parsed.freeRoamMode)),
        ...parsed,
        started: true
      };
      this.emit('stateLoaded');
      this.emit('worldlineChanged', this.data.worldline);
      this.emit('questUpdated');
      this.emit('inventoryUpdated');
      this.emit('emailReceived');
      return true;
    } catch {
      return false;
    }
  }

  public save(): void {
    try {
      if (!this.data.started) return;
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.data));
    } catch {
      // ignore storage quota failures
    }
  }

  public getWorldlineConfig() {
    return WORLDLINES[this.data.worldline];
  }

  public getTimePeriod(): TimePeriod {
    const h = Math.floor(this.data.timeMinutes / 60) % 24;
    if (h >= 7 && h < 12) return 'morning';
    if (h >= 12 && h < 17) return 'afternoon';
    if (h >= 17 && h < 21) return 'evening';
    return 'night';
  }

  public getFormattedDateTime(): string {
    const baseDate = new Date(2010, 6, 28 + this.data.dayOffset);
    const yyyy = baseDate.getFullYear();
    const mm = String(baseDate.getMonth() + 1).padStart(2, '0');
    const dd = String(baseDate.getDate()).padStart(2, '0');
    const mins = Math.floor(this.data.timeMinutes) % (24 * 60);
    const hh = String(Math.floor(mins / 60)).padStart(2, '0');
    const mi = String(mins % 60).padStart(2, '0');
    return `${yyyy}/${mm}/${dd} ${hh}:${mi}`;
  }

  public advanceTime(minutesDelta: number): void {
    const prevPeriod = this.getTimePeriod();
    const total = this.data.timeMinutes + minutesDelta;
    if (total >= 24 * 60) {
      this.data.dayOffset += Math.floor(total / (24 * 60));
      this.data.timeMinutes = total % (24 * 60);
      this.data.crt42ManualOverride = false;
    } else {
      this.data.timeMinutes = total;
    }

    // Mr. Braun turns the 42" CRT on between 12:00 and 18:00 unless manually flipped
    if (!this.data.crt42ManualOverride) {
      const hour = this.data.timeMinutes / 60;
      const shouldAutoOn = hour >= 12 && hour < 18;
      if (this.data.crt42On !== shouldAutoOn) {
        this.data.crt42On = shouldAutoOn;
        this.emit('crtChanged', shouldAutoOn);
      }
    }

    const nextPeriod = this.getTimePeriod();
    if (prevPeriod !== nextPeriod) {
      this.emit('timeChanged', { periodChanged: true, period: nextPeriod });
    } else {
      this.emit('timeChanged', { periodChanged: false, period: nextPeriod });
    }
  }

  public toggleCrt42(force?: boolean): boolean {
    this.data.crt42ManualOverride = true;
    this.data.crt42On = force !== undefined ? force : !this.data.crt42On;
    this.emit('crtChanged', this.data.crt42On);
    this.save();
    return this.data.crt42On;
  }

  public setZone(zone: ZoneId, x: number, z: number, rotY: number): void {
    this.data.zone = zone;
    this.data.playerPos = { x, y: 0, z, rotY };
    this.emit('zoneChanged', zone);
    this.save();
  }

  public setWorldline(id: WorldlineId): void {
    this.data.worldline = id;
    if (!this.data.discoveredWorldlines.includes(id)) {
      this.data.discoveredWorldlines.push(id);
    }
    this.emit('worldlineChanged', id);
    this.save();
  }

  public completeObjective(objId: string): boolean {
    if (this.data.completedObjectives.includes(objId)) return false;
    this.data.completedObjectives.push(objId);

    // Check if any quest just finished
    for (const q of QUEST_DEFS) {
      if (this.data.completedQuests.includes(q.id)) continue;
      const allDone = q.objectives.every((o) => this.data.completedObjectives.includes(o.id));
      if (allDone) {
        this.data.completedQuests.push(q.id);
        this.toast('Quest Completed', q.title, 'teal');
        if (q.isMain && q.chapter >= this.data.chapter && this.data.chapter < 6) {
          this.data.chapter = q.chapter + 1;
        }
      }
    }

    this.emit('questUpdated');
    this.save();
    return true;
  }

  public isObjectiveDone(objId: string): boolean {
    return this.data.completedObjectives.includes(objId);
  }

  public addEmail(msg: Omit<EmailMessage, 'read' | 'timestamp'>): void {
    if (this.data.emails.some((e) => e.id === msg.id)) return;
    const full: EmailMessage = {
      ...msg,
      timestamp: this.getFormattedDateTime(),
      read: false,
      worldlineTag: `${WORLDLINES[this.data.worldline].divergence}%`
    };
    this.data.emails.unshift(full);
    this.emit('emailReceived', full);
    this.toast('New Mail Received', `${msg.from}: ${msg.subject}`, 'amber');
    this.save();
  }

  public markEmailRead(id: string): void {
    const mail = this.data.emails.find((e) => e.id === id);
    if (mail && !mail.read) {
      mail.read = true;
      this.emit('emailReceived');
      this.save();
    }
  }

  public getUnreadEmailCount(): number {
    return this.data.emails.filter((e) => !e.read).length;
  }

  public addAffinity(charId: CharacterId, delta: number): void {
    const cur = this.data.affinity[charId] ?? 0;
    this.data.affinity[charId] = Math.max(0, Math.min(100, cur + delta));
    this.emit('affinityChanged', { charId, value: this.data.affinity[charId] });
    this.toast('Lab Mem Affinity +', `${charId.toUpperCase()} +${delta} (${this.data.affinity[charId]}%)`, 'pink');
    this.save();
  }

  public drinkDkPepper(): boolean {
    if (this.data.dkPepperCount <= 0) return false;
    this.data.dkPepperCount -= 1;
    this.data.stamina = this.data.maxStamina;
    this.emit('inventoryUpdated');
    this.toast('El Psy Kongroo!', 'Drank Dk Pepper — Stamina fully restored!', 'amber');
    this.save();
    return true;
  }
}

export const gameState = new GameStateStore();

