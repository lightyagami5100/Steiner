import { FutureGadgetDef, ScrapSpawn, UpaDef } from '../types/game';

export const FUTURE_GADGETS: FutureGadgetDef[] = [
  {
    id: 1,
    code: 'FG-01',
    name: 'Bit Particle Gun',
    jpName: 'ビット粒子砲',
    description: 'A toy raygun fitted with a TV remote emitter. Can only change channels at short range.',
    costParts: 2
  },
  {
    id: 2,
    code: 'FG-02',
    name: 'Bamboo Helicam',
    jpName: 'タケコプター・カメラ',
    description: 'CCD camera strapped to a bamboo-copter rotor. Produces nauseatingly blurry footage.',
    costParts: 2
  },
  {
    id: 3,
    code: 'FG-03',
    name: 'Ora-Jari',
    jpName: 'もしかしてオラオラですかーッ！？',
    description: 'Lie detector disguised as a handheld massager. Reacts wildly to perspiration.',
    costParts: 3
  },
  {
    id: 4,
    code: 'FG-04',
    name: 'Moad Snake',
    jpName: 'モアッドスネーク',
    description: 'Instantaneous humidifier built from an old vacuum coil. Produces an ominous white fog.',
    costParts: 3
  },
  {
    id: 5,
    code: 'FG-05',
    name: 'Yet Again, I Made a Useless Object',
    jpName: 'またつまらぬ物を造ってしまった',
    description: 'Miniaturized Goemon-style dryer coupled with a vacuum motor. Mayuri loves it anyway.',
    costParts: 3
  },
  {
    id: 6,
    code: 'FG-06',
    name: 'Cyalume Saber',
    jpName: 'サイリウム・セーバー',
    description: 'High-luminance crimson LED sword filled with theatrical blood-red dye. Crucial for Operation Skuld.',
    costParts: 4
  },
  {
    id: 7,
    code: 'FG-07',
    name: 'Iso-Rizer',
    jpName: '攻殻機動迷彩',
    description: 'Optical camouflage screen prototype using rear-projected Akihabara street textures.',
    costParts: 4
  },
  {
    id: 8,
    code: 'FG-08',
    name: 'PhoneWave (name subject to change)',
    jpName: '電話レンジ（仮）',
    description: 'Microwave + mobile phone + 42" CRT lifter. Sends D-Mails backward across Kerr black holes.',
    costParts: 0,
    storyUnlockedOnly: true
  }
];

export const UPA_CAPSULES: UpaDef[] = [
  {
    id: 'upa_green',
    name: 'Classic Green Upa',
    rarity: 'Common',
    color: '#4de382',
    description: 'The beloved RaiNet mascot! Soft squishy vinyl from Radio Kaikan’s gachapon bank.',
    locationHint: 'Gachapon machine beside Old Radio Kaikan'
  },
  {
    id: 'upa_blue',
    name: 'Cyber Blue Upa',
    rarity: 'Common',
    color: '#4bb6ff',
    description: 'Limited Akihabara Electric Town edition with translucent blue glaze.',
    locationHint: 'Gachapon machine near Akihabara UPX Plaza'
  },
  {
    id: 'upa_pink',
    name: 'MayQueen Pink Upa',
    rarity: 'Rare',
    color: '#ff7ec6',
    description: 'Mayuri’s personal favorite! Comes with a tiny bow charm.',
    locationHint: 'Gachapon machine outside MayQueen+Nyan²'
  },
  {
    id: 'upa_red',
    name: 'Crimson Gel-Upa',
    rarity: 'Rare',
    color: '#ff5252',
    description: 'Suspiciously glossy red Upa—looks slightly microwave-tested.',
    locationHint: 'Gachapon machine in Junk Street Alley'
  },
  {
    id: 'upa_gold',
    name: 'Golden Hououin Upa',
    rarity: 'Rare',
    color: '#ffd147',
    description: 'Shiny metallic paint finish awarded to frequent Electric Town capsule pullers.',
    locationHint: 'Gachapon machine near JR Akihabara Station'
  },
  {
    id: 'upa_metal',
    name: 'Metal Upa',
    rarity: 'Ultra Rare',
    color: '#d8e3ee',
    description:
      'An ultra-rare die-cast Metal Upa. Its mass sets off airport metal detectors—altering Nakabachi’s thesis flight!',
    locationHint: 'Rare pull at Radio Kaikan Gachapon (especially Beta worldlines) or after winning RaiNet'
  }
];

export const SCRAP_SPAWNS: ScrapSpawn[] = [
  { id: 'scrap_1', name: 'CRT Deflection Yoke', x: -60, z: -38, parts: 2 },
  { id: 'scrap_2', name: 'Nixie Tube Array', x: -45, z: -56, parts: 2 },
  { id: 'scrap_3', name: 'Stepper Motor Bundle', x: -41, z: -14, parts: 2 },
  { id: 'scrap_4', name: 'Salvaged FPGA Board', x: -24, z: 22, parts: 2 },
  { id: 'scrap_5', name: 'High-Voltage Capacitor', x: 42, z: -30, parts: 2 },
  { id: 'scrap_6', name: 'Fiber Optic Spool', x: 56, z: 32, parts: 2 },
  { id: 'scrap_7', name: 'Microwave Magnetron', x: -70, z: -26, parts: 2 },
  { id: 'scrap_8', name: 'Shrine Copper Wire', x: 24, z: 176, parts: 2 },
  { id: 'scrap_9', name: 'Manseibashi Relay Box', x: -24, z: 120, parts: 2 },
  { id: 'scrap_10', name: 'Akiba LED Strip Pack', x: 8, z: -72, parts: 2 }
];

