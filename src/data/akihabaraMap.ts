import { DoorTrigger, LandmarkDef, WorldlineConfig } from '../types/game';

export const LANDMARKS: LandmarkDef[] = [
  {
    id: 'lab',
    name: 'Future Gadget Lab (Ohiyama Bldg 2F)',
    jpName: '未来ガジェット研究所',
    description: 'Home base of Lab Mem 001 Hououin Kyouma. Houses the PhoneWave and Time Leap Machine.',
    x: -72,
    z: -62,
    spawnX: -62,
    spawnZ: -56,
    spawnRotY: -Math.PI * 0.6,
    interiorZone: 'lab',
    color: '#ff7a1a'
  },
  {
    id: 'braun',
    name: 'Braun Tube Workshop (1F)',
    jpName: 'ブラウン管工房',
    description: 'Mr. Braun’s CRT repair shop beneath the Lab. The 42" CRT acts as the PhoneWave’s lifter.',
    x: -72,
    z: -56,
    spawnX: -64,
    spawnZ: -50,
    spawnRotY: -Math.PI * 0.5,
    interiorZone: 'braun',
    color: '#f2a65a'
  },
  {
    id: 'junk_street',
    name: 'Akihabara Junk Street & Coin Lockers',
    jpName: 'ジャンク通り・コインロッカー',
    description: 'Narrow electronics alleys packed with spare components, CRT tubes, and hidden lockers.',
    x: -42,
    z: -32,
    spawnX: -40,
    spawnZ: -32,
    spawnRotY: 0,
    color: '#96b7d4'
  },
  {
    id: 'chuo_dori',
    name: 'Chuo-dori Electric Town',
    jpName: '中央通り・電気街',
    description: 'Akihabara’s neon heartland of anime billboards, electronics megastores, and summer crowds.',
    x: -5,
    z: -10,
    spawnX: -5,
    spawnZ: -10,
    spawnRotY: Math.PI,
    color: '#ff4f8b'
  },
  {
    id: 'mayqueen',
    name: 'MayQueen+Nyan² Maid Cafe',
    jpName: 'メイクイーン＋ニャン²',
    description: 'Akihabara’s #1 maid cafe where Mayuri and Faris work—and where RaiNet duels are waged.',
    x: 52,
    z: -54,
    spawnX: 40,
    spawnZ: -52,
    spawnRotY: Math.PI * 0.5,
    interiorZone: 'mayqueen',
    color: '#ff85c8'
  },
  {
    id: 'upx',
    name: 'Akihabara UPX & Skybridge',
    jpName: '秋葉原UPXビル',
    description: 'Towering glass plaza with giant outdoor LED screen where Okabe and Kurisu clash.',
    x: 66,
    z: -6,
    spawnX: 46,
    spawnZ: -6,
    spawnRotY: Math.PI * 0.5,
    color: '#4ec6ff'
  },
  {
    id: 'radio_kaikan',
    name: 'Old Radio Kaikan',
    jpName: '旧ラジオ会館',
    description: 'Iconic Akihabara landmark beside the station. Site of Dr. Nakabachi’s lecture and FG204.',
    x: 36,
    z: 40,
    spawnX: 20,
    spawnZ: 40,
    spawnRotY: Math.PI * 0.5,
    interiorZone: 'radio_kaikan',
    color: '#ffd24d'
  },
  {
    id: 'station',
    name: 'JR Akihabara Station (Electric Town Gate)',
    jpName: 'JR秋葉原駅・電気街口',
    description: 'Bustling transit hub beneath the elevated Yamanote Line viaduct.',
    x: 88,
    z: 32,
    spawnX: 66,
    spawnZ: 32,
    spawnRotY: Math.PI * 0.5,
    color: '#7ee081'
  },
  {
    id: 'manseibashi',
    name: 'Manseibashi Bridge & Kanda River',
    jpName: '万世橋・神田川',
    description: 'Historic brick bridge overlooking the Kanda River connecting Electric Town to Yanabayashi Shrine.',
    x: -5,
    z: 88,
    spawnX: -5,
    spawnZ: 76,
    spawnRotY: 0,
    color: '#5ec8f2'
  },
  {
    id: 'shrine',
    name: 'Yanabayashi Shrine',
    jpName: '柳林神社',
    description: 'Quiet cedar-shaded shrine where Luka tends the grounds and an IBN 5100 was entrusted.',
    x: 10,
    z: 128,
    spawnX: 10,
    spawnZ: 112,
    spawnRotY: 0,
    color: '#ff5247'
  }
];

export const DOOR_TRIGGERS: DoorTrigger[] = [
  {
    id: 'enter_lab',
    fromZone: 'akihabara',
    toZone: 'lab',
    x: -63.5,
    z: -64,
    radius: 2.6,
    spawnX: 0,
    spawnZ: 4.4,
    spawnRotY: Math.PI,
    label: 'Enter Future Gadget Lab (2F Stairs)'
  },
  {
    id: 'exit_lab',
    fromZone: 'lab',
    toZone: 'akihabara',
    x: 0,
    z: 5.5,
    radius: 2.2,
    spawnX: -62,
    spawnZ: -61,
    spawnRotY: 0,
    label: 'Exit to Akihabara Street'
  },
  {
    id: 'enter_braun',
    fromZone: 'akihabara',
    toZone: 'braun',
    x: -63.5,
    z: -56,
    radius: 2.6,
    spawnX: 0,
    spawnZ: 4.2,
    spawnRotY: Math.PI,
    label: 'Enter Braun Tube Workshop (1F)'
  },
  {
    id: 'exit_braun',
    fromZone: 'braun',
    toZone: 'akihabara',
    x: 0,
    z: 5.2,
    radius: 2.2,
    spawnX: -61,
    spawnZ: -55,
    spawnRotY: Math.PI * 0.5,
    label: 'Exit to Akihabara Street'
  },
  {
    id: 'enter_radio_kaikan',
    fromZone: 'akihabara',
    toZone: 'radio_kaikan',
    x: 24,
    z: 40,
    radius: 3.0,
    spawnX: 0,
    spawnZ: 6.2,
    spawnRotY: Math.PI,
    label: 'Take Elevator to Radio Kaikan 8F'
  },
  {
    id: 'exit_radio_kaikan',
    fromZone: 'radio_kaikan',
    toZone: 'akihabara',
    x: 0,
    z: 7.4,
    radius: 2.3,
    spawnX: 20.5,
    spawnZ: 40,
    spawnRotY: -Math.PI * 0.5,
    label: 'Return to Radio Kaikan Plaza'
  },
  {
    id: 'enter_mayqueen',
    fromZone: 'akihabara',
    toZone: 'mayqueen',
    x: 41.5,
    z: -54,
    radius: 2.8,
    spawnX: 0,
    spawnZ: 5.2,
    spawnRotY: Math.PI,
    label: 'Enter MayQueen+Nyan²',
    blockedMessage: (wl: WorldlineConfig) =>
      wl.mayqueenOpen
        ? null
        : 'In this worldline, MayQueen+Nyan² never existed—only an austere PC Parts Store stands behind locked shutters.'
  },
  {
    id: 'exit_mayqueen',
    fromZone: 'mayqueen',
    toZone: 'akihabara',
    x: 0,
    z: 6.2,
    radius: 2.2,
    spawnX: 38.5,
    spawnZ: -54,
    spawnRotY: -Math.PI * 0.5,
    label: 'Exit to Chuo-dori East'
  }
];

export interface StreetMachine {
  id: string;
  kind: 'dk_pepper' | 'gachapon';
  label: string;
  x: number;
  z: number;
  rotY: number;
  upaRewardPool?: string[];
}

export const STREET_MACHINES: StreetMachine[] = [
  {
    id: 'vending_lab',
    kind: 'dk_pepper',
    label: 'Dk Pepper Vending Machine (Lab Corner)',
    x: -60,
    z: -48,
    rotY: Math.PI * 0.5
  },
  {
    id: 'vending_upx',
    kind: 'dk_pepper',
    label: 'Dk Pepper Vending Machine (UPX Plaza)',
    x: 48,
    z: 6,
    rotY: -Math.PI * 0.5
  },
  {
    id: 'vending_station',
    kind: 'dk_pepper',
    label: 'Dk Pepper Vending Machine (Station Gate)',
    x: 68,
    z: 42,
    rotY: -Math.PI * 0.5
  },
  {
    id: 'vending_shrine',
    kind: 'dk_pepper',
    label: 'Dk Pepper Vending Machine (Shrine Path)',
    x: -16,
    z: 106,
    rotY: 0
  },
  {
    id: 'gacha_radiokaikan',
    kind: 'gachapon',
    label: 'Radio Kaikan Upa Gachapon (¥100)',
    x: 24,
    z: 48,
    rotY: -Math.PI * 0.5,
    upaRewardPool: ['upa_green', 'upa_metal']
  },
  {
    id: 'gacha_upx',
    kind: 'gachapon',
    label: 'UPX Plaza Upa Gachapon (¥100)',
    x: 48,
    z: -16,
    rotY: -Math.PI * 0.5,
    upaRewardPool: ['upa_blue', 'upa_green']
  },
  {
    id: 'gacha_mayqueen',
    kind: 'gachapon',
    label: 'East Akiba Upa Gachapon (¥100)',
    x: 41,
    z: -46,
    rotY: -Math.PI * 0.5,
    upaRewardPool: ['upa_pink', 'upa_blue']
  },
  {
    id: 'gacha_junk',
    kind: 'gachapon',
    label: 'Junk Street Upa Gachapon (¥100)',
    x: -28,
    z: -40,
    rotY: Math.PI * 0.5,
    upaRewardPool: ['upa_red', 'upa_green']
  },
  {
    id: 'gacha_station',
    kind: 'gachapon',
    label: 'Station Gate Upa Gachapon (¥100)',
    x: 68,
    z: 22,
    rotY: -Math.PI * 0.5,
    upaRewardPool: ['upa_gold', 'upa_metal']
  }
];

