import { DoorTrigger, LandmarkDef, WorldlineConfig } from '../types/game';

export const LANDMARKS: LandmarkDef[] = [
  {
    id: 'lab',
    name: 'Future Gadget Lab (Ohiyama Bldg 2F)',
    jpName: '未来ガジェット研究所',
    description: 'Sotokanda 3-chome home base of Lab Mem 001 Hououin Kyouma. Houses the PhoneWave and Time Leap Machine.',
    x: -74,
    z: -52,
    lat: 35.6999,
    lon: 139.7701,
    spawnX: -62,
    spawnZ: -56,
    spawnRotY: -Math.PI * 0.5,
    interiorZone: 'lab',
    color: '#ff7a1a'
  },
  {
    id: 'braun',
    name: 'Braun Tube Workshop (1F)',
    jpName: 'ブラウン管工房',
    description: 'Mr. Braun’s CRT repair shop beneath the Lab. The 42" CRT acts as the PhoneWave’s lifter.',
    x: -74,
    z: -48,
    lat: 35.6999,
    lon: 139.7701,
    spawnX: -62,
    spawnZ: -48,
    spawnRotY: -Math.PI * 0.5,
    interiorZone: 'braun',
    color: '#f2a65a'
  },
  {
    id: 'junk_street',
    name: 'Akihabara Junk Street & Coin Lockers',
    jpName: 'ジャンク通り・コインロッカー',
    description: 'Sotokanda back-alley packed with spare components, CRT tubes, and hidden coin lockers.',
    x: -44,
    z: -24,
    lat: 35.6995,
    lon: 139.7706,
    spawnX: -44,
    spawnZ: -24,
    spawnRotY: 0,
    color: '#96b7d4'
  },
  {
    id: 'chuo_dori',
    name: 'Chuo-dori Electric Town',
    jpName: '中央通り・電気街',
    description: 'Akihabara’s neon main boulevard of anime billboards, electronics megastores, and summer crowds.',
    x: -8,
    z: 10,
    lat: 35.6991,
    lon: 139.7713,
    spawnX: -8,
    spawnZ: 10,
    spawnRotY: Math.PI,
    color: '#ff4f8b'
  },
  {
    id: 'mayqueen',
    name: 'MayQueen+Nyan² Maid Cafe',
    jpName: 'メイクイーン＋ニャン²',
    description: 'Akihabara’s #1 maid cafe where Mayuri and Faris work—and where RaiNet duels are waged.',
    x: 24,
    z: -58,
    lat: 35.7000,
    lon: 139.7718,
    spawnX: 10,
    spawnZ: -58,
    spawnRotY: Math.PI * 0.5,
    interiorZone: 'mayqueen',
    color: '#ff85c8'
  },
  {
    id: 'upx',
    name: 'Akihabara UPX & Skybridge',
    jpName: '秋葉原UPXビル',
    description: 'Towering glass plaza with giant outdoor LED screen where Okabe and Kurisu clash.',
    x: 62,
    z: -18,
    lat: 35.6994,
    lon: 139.7725,
    spawnX: 42,
    spawnZ: -22,
    spawnRotY: Math.PI * 0.5,
    color: '#4ec6ff'
  },
  {
    id: 'radio_kaikan',
    name: 'Old Radio Kaikan',
    jpName: '旧ラジオ会館',
    description: 'Iconic Akihabara landmark beside the station. Site of Dr. Nakabachi’s lecture and FG204.',
    x: 33,
    z: 92,
    lat: 35.6979,
    lon: 139.7720,
    spawnX: 17,
    spawnZ: 92,
    spawnRotY: Math.PI * 0.5,
    interiorZone: 'radio_kaikan',
    color: '#ffd24d'
  },
  {
    id: 'station',
    name: 'JR Akihabara Station (Electric Town Gate)',
    jpName: 'JR秋葉原駅・電気街口',
    description: 'Bustling transit hub beneath the elevated Yamanote & Sobu Line steel viaducts.',
    x: 78,
    z: 57,
    lat: 35.6984,
    lon: 139.7727,
    spawnX: 60,
    spawnZ: 57,
    spawnRotY: Math.PI * 0.5,
    color: '#7ee081'
  },
  {
    id: 'manseibashi',
    name: 'Manseibashi Bridge & Kanda River',
    jpName: '万世橋・神田川',
    description: 'Historic brick bridge overlooking the Kanda River connecting Electric Town to Yanabayashi Shrine.',
    x: -14,
    z: 148,
    lat: 35.6971,
    lon: 139.7712,
    spawnX: -14,
    spawnZ: 128,
    spawnRotY: 0,
    color: '#5ec8f2'
  },
  {
    id: 'shrine',
    name: 'Yanabayashi Shrine',
    jpName: '柳林神社',
    description: 'Quiet cedar-shaded shrine south of Manseibashi where Luka tends the grounds and an IBN 5100 was entrusted.',
    x: 14,
    z: 186,
    lat: 35.6966,
    lon: 139.7716,
    spawnX: 14,
    spawnZ: 168,
    spawnRotY: 0,
    color: '#ff5247'
  }
];

export const DOOR_TRIGGERS: DoorTrigger[] = [
  {
    id: 'enter_lab',
    fromZone: 'akihabara',
    toZone: 'lab',
    x: -65.5,
    z: -56,
    radius: 2.8,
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
    spawnX: -62.5,
    spawnZ: -56,
    spawnRotY: Math.PI * 0.5,
    label: 'Exit to Akihabara Street'
  },
  {
    id: 'enter_braun',
    fromZone: 'akihabara',
    toZone: 'braun',
    x: -65.5,
    z: -48,
    radius: 2.8,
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
    spawnX: -62.5,
    spawnZ: -48,
    spawnRotY: Math.PI * 0.5,
    label: 'Exit to Akihabara Street'
  },
  {
    id: 'enter_radio_kaikan',
    fromZone: 'akihabara',
    toZone: 'radio_kaikan',
    x: 20.5,
    z: 92,
    radius: 3.2,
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
    spawnX: 16.5,
    spawnZ: 92,
    spawnRotY: -Math.PI * 0.5,
    label: 'Return to Radio Kaikan Plaza'
  },
  {
    id: 'enter_mayqueen',
    fromZone: 'akihabara',
    toZone: 'mayqueen',
    x: 13.5,
    z: -58,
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
    spawnX: 10,
    spawnZ: -58,
    spawnRotY: -Math.PI * 0.5,
    label: 'Exit to Akihabara Street'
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
    x: -63,
    z: -41,
    rotY: Math.PI * 0.5
  },
  {
    id: 'vending_upx',
    kind: 'dk_pepper',
    label: 'Dk Pepper Vending Machine (UPX Plaza)',
    x: 47,
    z: -10,
    rotY: -Math.PI * 0.5
  },
  {
    id: 'vending_station',
    kind: 'dk_pepper',
    label: 'Dk Pepper Vending Machine (Station Gate)',
    x: 61,
    z: 66,
    rotY: -Math.PI * 0.5
  },
  {
    id: 'vending_shrine',
    kind: 'dk_pepper',
    label: 'Dk Pepper Vending Machine (Shrine Path)',
    x: -4,
    z: 162,
    rotY: 0
  },
  {
    id: 'gacha_radiokaikan',
    kind: 'gachapon',
    label: 'Radio Kaikan Upa Gachapon (¥100)',
    x: 20.5,
    z: 100,
    rotY: -Math.PI * 0.5,
    upaRewardPool: ['upa_green', 'upa_metal']
  },
  {
    id: 'gacha_upx',
    kind: 'gachapon',
    label: 'UPX Plaza Upa Gachapon (¥100)',
    x: 47,
    z: -28,
    rotY: -Math.PI * 0.5,
    upaRewardPool: ['upa_blue', 'upa_green']
  },
  {
    id: 'gacha_mayqueen',
    kind: 'gachapon',
    label: 'MayQueen+Nyan² Upa Gachapon (¥100)',
    x: 13.5,
    z: -50,
    rotY: -Math.PI * 0.5,
    upaRewardPool: ['upa_pink', 'upa_blue']
  },
  {
    id: 'gacha_junk',
    kind: 'gachapon',
    label: 'Junk Street Upa Gachapon (¥100)',
    x: -42,
    z: -32,
    rotY: Math.PI * 0.5,
    upaRewardPool: ['upa_red', 'upa_green']
  },
  {
    id: 'gacha_station',
    kind: 'gachapon',
    label: 'Station Gate Upa Gachapon (¥100)',
    x: 61,
    z: 48,
    rotY: -Math.PI * 0.5,
    upaRewardPool: ['upa_gold', 'upa_metal']
  }
];
