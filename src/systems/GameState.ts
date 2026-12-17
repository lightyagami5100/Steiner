import { INITIAL_EMAILS } from '../data/dmails';
import { getGiftReaction, SHOP_ITEMS } from '../data/items';
import { QUEST_DEFS } from '../data/quests';
import { WORLDLINES } from '../data/worldlines';
import {
  CharacterId,
  CustomWaypoint,
  EmailMessage,
  GameSettings,
  GameStateData,
  TimePeriod,
  WorldlineId,
  ZoneId
} from '../types/game';

const SAVE_KEY = 'steins_gate_akihabara_save_v1';
const SLOT_PREFIX = 'steins_gate_akihabara_slot_';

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
  | 'settingsChanged'
  | 'waypointChanged'
  | 'toast';

export interface ToastEvent {
  title: string;
  body: string;
  accent?: 'amber' | 'teal' | 'red' | 'pink';
}

export interface SaveSlotSummary {
  slot: 1 | 2 | 3;
  exists: boolean;
  savedAt?: string;
  divergence?: string;
  worldlineName?: string;
  chapter?: number;
  dateLabel?: string;
}

type Listener<T = unknown> = (payload: T) => void;

export function createDefaultSettings(): GameSettings {
  return {
    graphicsQuality: 'high',
    shadows: true,
    bloom: true,
    outlines: true,
    renderScale: 1.0,
    mouseSensitivity: 1.0,
    invertY: false,
    masterVolume: 0.7,
    bgmVolume: 0.65,
    sfxVolume: 0.85,
    ambienceVolume: 0.7
  };
}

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
    timeMinutes: 13 * 60 + 30,
    dayOffset: 0,
    stamina: 100,
    maxStamina: 100,
    dkPepperCount: 2,
    yen: 1500,
    parts: freeRoam ? 12 : 4,
    items: {},
    customWaypoint: null,
    lastBraunShiftDay: -1,
    crt42On: true,
    crt42ManualOverride: false,
    chapter: freeRoam ? 6 : 1,
    completedObjectives: [],
    completedQuests: [],
    sentDmails: [],
    collectedUpas: [],
    collectedScraps: [],
    craftedGadgets: [8],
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
    bgmEnabled: true,
    settings: createDefaultSettings()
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
    const prevSettings = this.data.settings;
    this.data = createInitialState(freeRoam);
    this.data.settings = { ...createDefaultSettings(), ...prevSettings };
    this.save();
    this.emit('stateLoaded');
    this.emit('settingsChanged', this.data.settings);
    this.emit('worldlineChanged', this.data.worldline);
    this.emit('questUpdated');
    this.emit('inventoryUpdated');
    this.emit('emailReceived');
  }

  private hydrateLoaded(parsed: Partial<GameStateData>): void {
    const def = createInitialState(Boolean(parsed.freeRoamMode));
    this.data = {
      ...def,
      ...parsed,
      items: { ...(parsed.items ?? {}) },
      settings: { ...createDefaultSettings(), ...(parsed.settings ?? {}) },
      started: true
    };
    this.emit('stateLoaded');
    this.emit('settingsChanged', this.data.settings);
    this.emit('worldlineChanged', this.data.worldline);
    this.emit('questUpdated');
    this.emit('inventoryUpdated');
    this.emit('emailReceived');
  }

  public loadGame(): boolean {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      this.hydrateLoaded(JSON.parse(raw) as Partial<GameStateData>);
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

  public saveToSlot(slot: 1 | 2 | 3): void {
    try {
      if (!this.data.started) return;
      const payload = {
        savedAt: new Date().toLocaleTimeString(),
        dateLabel: this.getFormattedDateTime(),
        data: this.data
      };
      localStorage.setItem(`${SLOT_PREFIX}${slot}`, JSON.stringify(payload));
      this.save();
      this.toast(`Saved to Slot ${slot}`, `${this.getFormattedDateTime()} • ${this.getWorldlineConfig().divergence}%`, 'teal');
    } catch {
      this.toast('Save Failed', 'Browser storage quota unavailable.', 'red');
    }
  }

  public loadFromSlot(slot: 1 | 2 | 3): boolean {
    try {
      const raw = localStorage.getItem(`${SLOT_PREFIX}${slot}`);
      if (!raw) return false;
      const parsed = JSON.parse(raw) as { data?: GameStateData };
      if (!parsed.data) return false;
      this.hydrateLoaded(parsed.data);
      this.save();
      this.toast(`Loaded Slot ${slot}`, `${this.getFormattedDateTime()} • ${this.getWorldlineConfig().divergence}%`, 'teal');
      return true;
    } catch {
      return false;
    }
  }

  public listSaveSlots(): SaveSlotSummary[] {
    return ([1, 2, 3] as const).map((slot) => {
      try {
        const raw = localStorage.getItem(`${SLOT_PREFIX}${slot}`);
        if (!raw) return { slot, exists: false };
        const parsed = JSON.parse(raw) as { savedAt?: string; dateLabel?: string; data?: GameStateData };
        const wl = parsed.data ? WORLDLINES[parsed.data.worldline] : undefined;
        return {
          slot,
          exists: Boolean(parsed.data),
          savedAt: parsed.savedAt,
          dateLabel: parsed.dateLabel,
          divergence: wl?.divergence,
          worldlineName: wl?.name,
          chapter: parsed.data?.chapter
        };
      } catch {
        return { slot, exists: false };
      }
    });
  }

  public updateSettings(patch: Partial<GameSettings>): void {
    this.data.settings = { ...this.data.settings, ...patch };
    this.emit('settingsChanged', this.data.settings);
    this.save();
  }

  public setCustomWaypoint(wp: CustomWaypoint | null): void {
    this.data.customWaypoint = wp;
    this.emit('waypointChanged', wp);
    this.save();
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
    let total = this.data.timeMinutes + minutesDelta;
    if (total < 0) {
      total += 24 * 60;
    }
    if (total >= 24 * 60) {
      this.data.dayOffset += Math.floor(total / (24 * 60));
      this.data.timeMinutes = total % (24 * 60);
      this.data.crt42ManualOverride = false;
    } else {
      this.data.timeMinutes = total;
    }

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

  public setTimeOfDay(targetMinutes: number): void {
    if (targetMinutes <= this.data.timeMinutes) {
      this.data.dayOffset += 1;
    }
    this.data.timeMinutes = targetMinutes;
    this.data.crt42ManualOverride = false;
    const hour = targetMinutes / 60;
    this.data.crt42On = hour >= 12 && hour < 18;
    this.emit('crtChanged', this.data.crt42On);
    this.emit('timeChanged', { periodChanged: true, period: this.getTimePeriod() });
    this.save();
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

    for (const q of QUEST_DEFS) {
      if (this.data.completedQuests.includes(q.id)) continue;
      const allDone = q.objectives.every((o) => this.data.completedObjectives.includes(o.id));
      if (allDone) {
        this.data.completedQuests.push(q.id);
        this.data.yen += 500;
        this.toast('Quest Completed (+¥500)', q.title, 'teal');
        if (q.isMain && q.chapter >= this.data.chapter && this.data.chapter < 6) {
          this.data.chapter = q.chapter + 1;
        }
      }
    }

    this.emit('questUpdated');
    this.emit('inventoryUpdated');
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

  public buyItem(itemId: string): { ok: boolean; message: string } {
    const def = SHOP_ITEMS.find((i) => i.id === itemId);
    if (!def) return { ok: false, message: 'Unknown item.' };
    if (this.data.yen < def.priceYen) {
      return { ok: false, message: `Need ¥${def.priceYen} (you have ¥${this.data.yen}).` };
    }
    this.data.yen -= def.priceYen;
    if (def.partsGain) {
      this.data.parts += def.partsGain;
      this.emit('inventoryUpdated');
      this.save();
      return { ok: true, message: `Bought ${def.name} (+${def.partsGain} Parts)!` };
    }
    this.data.items[itemId] = (this.data.items[itemId] ?? 0) + 1;
    this.emit('inventoryUpdated');
    this.save();
    return { ok: true, message: `Purchased ${def.name}!` };
  }

  public useFoodItem(itemId: string): boolean {
    const count = this.data.items[itemId] ?? 0;
    const def = SHOP_ITEMS.find((i) => i.id === itemId);
    if (count <= 0 || !def?.staminaRestore) return false;
    this.data.items[itemId] = count - 1;
    if (this.data.items[itemId] <= 0) delete this.data.items[itemId];
    this.data.stamina = Math.min(this.data.maxStamina, this.data.stamina + def.staminaRestore);
    this.emit('inventoryUpdated');
    this.toast(`Ate ${def.name}`, `Restored +${def.staminaRestore} Stamina!`, 'amber');
    this.save();
    return true;
  }

  public giveGiftToNpc(itemId: string, charId: Exclude<CharacterId, 'okabe'>): string | null {
    const count = this.data.items[itemId] ?? 0;
    if (count <= 0) return null;
    this.data.items[itemId] = count - 1;
    if (this.data.items[itemId] <= 0) delete this.data.items[itemId];
    const reaction = getGiftReaction(itemId, charId);
    this.addAffinity(charId, reaction.affinity);
    this.emit('inventoryUpdated');
    this.save();
    return reaction.line;
  }

  public workBraunShift(): { ok: boolean; message: string } {
    if (this.data.lastBraunShiftDay === this.data.dayOffset) {
      return { ok: false, message: 'Already finished today’s CRT repair shift! Rest until tomorrow or check back later.' };
    }
    this.data.lastBraunShiftDay = this.data.dayOffset;
    this.data.yen += 600;
    this.data.parts += 1;
    this.advanceTime(90);
    this.addAffinity('braun', 10);
    this.emit('inventoryUpdated');
    this.save();
    return {
      ok: true,
      message: 'Recapped three 29" Trinitron CRTs (+¥600, +1 Part, Affinity +10, +1.5h).'
    };
  }
}

export const gameState = new GameStateStore();
