export type WorldlineId =
  | 'beta_prologue'
  | 'alpha_0571'
  | 'alpha_luka'
  | 'alpha_faris'
  | 'alpha_moeka'
  | 'beta_return'
  | 'steins_gate';

export type ZoneId =
  | 'akihabara'
  | 'lab'
  | 'braun'
  | 'radio_kaikan'
  | 'mayqueen';

export type CharacterId =
  | 'okabe'
  | 'kurisu'
  | 'mayuri'
  | 'daru'
  | 'suzuha'
  | 'faris'
  | 'luka'
  | 'moeka'
  | 'braun';

export type Expression =
  | 'neutral'
  | 'happy'
  | 'surprised'
  | 'serious'
  | 'mad'
  | 'blush';

export type TimePeriod = 'morning' | 'afternoon' | 'evening' | 'night';

export type AttractorField = 'Beta' | 'Alpha' | 'Steins Gate';

export interface WorldlineConfig {
  id: WorldlineId;
  divergence: string;
  attractor: AttractorField;
  name: string;
  jpName: string;
  summary: string;
  satelliteCrashed: boolean;
  kurisuAliveInLab: boolean;
  moeErased: boolean;
  ibnInShrine: boolean;
  ibnInLab: boolean;
  roundersActive: boolean;
  mayqueenOpen: boolean;
  skuldCleared: boolean;
  tintColor: string;
}

export interface ScheduleSlot {
  period: TimePeriod;
  zone: ZoneId;
  x: number;
  z: number;
  rotY?: number;
  activity: string;
}

export interface DialogueChoice {
  label: string;
  nextId?: string;
  action?: {
    type:
      | 'give_affinity'
      | 'advance_quest'
      | 'open_rainet'
      | 'trigger_dmail_hint'
      | 'give_dk_pepper'
      | 'heal_stamina'
      | 'time_leap_prompt'
      | 'skuld_climax'
      | 'give_gift'
      | 'braun_shift';
    target?: string;
    value?: number;
  };
}

export interface DialogueLine {
  speaker: CharacterId | 'narrator';
  speakerName?: string;
  expression?: Expression;
  text: string;
}

export interface DialogueNode {
  id: string;
  lines: DialogueLine[];
  choices?: DialogueChoice[];
}

export interface CharacterDef {
  id: CharacterId;
  name: string;
  jpName: string;
  labMemNo: string;
  title: string;
  hairColor: string;
  outfitColor: string;
  accentColor: string;
  skinColor: string;
  heightScale: number;
  schedules: Record<TimePeriod, ScheduleSlot>;
  overridePosition?: (
    worldline: WorldlineId,
    chapter: number
  ) => Partial<ScheduleSlot> | null;
}

export interface DMailDef {
  id: string;
  title: string;
  recipient: string;
  recipientId: CharacterId;
  previewText: string;
  fullText: string;
  targetWorldline: WorldlineId;
  requiresLabPhoneWave: boolean;
  requiresCrt42On: boolean;
  requiredChapter: number;
  isCancelMail?: boolean;
  unlockHint: string;
}

export interface EmailMessage {
  id: string;
  from: string;
  fromId: CharacterId | 'system' | 'titor' | 'sern';
  subject: string;
  body: string;
  timestamp: string;
  read: boolean;
  worldlineTag?: string;
}

export interface QuestObjective {
  id: string;
  text: string;
  completed: boolean;
  beacon?: {
    zone: ZoneId;
    x: number;
    z: number;
    label: string;
  };
}

export interface QuestDef {
  id: string;
  chapter: number;
  isMain: boolean;
  title: string;
  jpTitle: string;
  description: string;
  objectives: QuestObjective[];
  rewardText: string;
}

export interface FutureGadgetDef {
  id: number;
  code: string;
  name: string;
  jpName: string;
  description: string;
  costParts: number;
  storyUnlockedOnly?: boolean;
}

export interface UpaDef {
  id: string;
  name: string;
  rarity: 'Common' | 'Rare' | 'Ultra Rare';
  color: string;
  description: string;
  locationHint: string;
}

export interface ScrapSpawn {
  id: string;
  name: string;
  x: number;
  z: number;
  parts: number;
}

export interface LandmarkDef {
  id: string;
  name: string;
  jpName: string;
  description: string;
  x: number;
  z: number;
  lat: number;
  lon: number;
  spawnX: number;
  spawnZ: number;
  spawnRotY: number;
  interiorZone?: ZoneId;
  color: string;
}

export interface DoorTrigger {
  id: string;
  fromZone: ZoneId;
  toZone: ZoneId;
  x: number;
  z: number;
  radius: number;
  spawnX: number;
  spawnZ: number;
  spawnRotY: number;
  label: string;
  blockedMessage?: (worldline: WorldlineConfig) => string | null;
}

export interface GameSettings {
  graphicsQuality: 'high' | 'medium' | 'low';
  shadows: boolean;
  bloom: boolean;
  outlines: boolean;
  renderScale: number; // 0.65..1.5
  mouseSensitivity: number; // 0.4..2.2
  invertY: boolean;
  masterVolume: number; // 0..1
  bgmVolume: number; // 0..1
  sfxVolume: number; // 0..1
  ambienceVolume: number; // 0..1
}

export interface CustomWaypoint {
  x: number;
  z: number;
  label: string;
}

export interface GameStateData {
  started: boolean;
  freeRoamMode: boolean;
  worldline: WorldlineId;
  discoveredWorldlines: WorldlineId[];
  zone: ZoneId;
  playerPos: { x: number; y: number; z: number; rotY: number };
  timeMinutes: number; // minutes since 00:00 of day
  dayOffset: number; // 0 = July 28, 2010
  stamina: number;
  maxStamina: number;
  dkPepperCount: number;
  yen: number;
  parts: number;
  items: Record<string, number>;
  customWaypoint: CustomWaypoint | null;
  lastBraunShiftDay: number;
  crt42On: boolean;
  crt42ManualOverride: boolean;
  chapter: number;
  completedObjectives: string[];
  completedQuests: string[];
  sentDmails: string[];
  collectedUpas: string[];
  collectedScraps: string[];
  craftedGadgets: number[];
  vendingVisited: string[];
  rainetWins: number;
  affinity: Record<CharacterId, number>;
  emails: EmailMessage[];
  flags: Record<string, boolean>;
  soundMuted: boolean;
  bgmEnabled: boolean;
  settings: GameSettings;
}

