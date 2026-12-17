import { QuestDef } from '../types/game';

export const QUEST_DEFS: QuestDef[] = [
  {
    id: 'quest_ch1',
    chapter: 1,
    isMain: true,
    title: 'Ch.1 — Prologue of the Beginning and End',
    jpTitle: '終わりと始まりのプロローグ',
    description:
      'July 28, 2010. Dr. Nakabachi is holding a lecture at Old Radio Kaikan. Investigate the 8th floor, confront Makise Kurisu, and send the text that changes the worldline.',
    objectives: [
      {
        id: 'ch1_enter_rk',
        text: 'Enter Old Radio Kaikan 8F',
        completed: false,
        beacon: { zone: 'akihabara', x: 20.5, z: 92, label: 'Old Radio Kaikan Entrance' }
      },
      {
        id: 'ch1_find_kurisu',
        text: 'Speak with Makise Kurisu on 8F',
        completed: false,
        beacon: { zone: 'radio_kaikan', x: -1.5, z: -3.5, label: 'Makise Kurisu (8F)' }
      },
      {
        id: 'ch1_send_dmail',
        text: 'Open Flip Phone [P] and send the First D-Mail to Daru',
        completed: false,
        beacon: { zone: 'akihabara', x: 16, z: 92, label: 'Send First D-Mail [P]' }
      }
    ],
    rewardText: 'Shift to Alpha Worldline (0.571024%) + FG204 Satellite Crash'
  },
  {
    id: 'quest_ch2',
    chapter: 2,
    isMain: true,
    title: 'Ch.2 — Time Travel Paranoia',
    jpTitle: '時間跳躍のパラノイア',
    description:
      'A strange satellite tore into Radio Kaikan, and Makise Kurisu is alive. Activate the 42" CRT in Braun Tube Workshop 1F and test the PhoneWave in the Lab upstairs!',
    objectives: [
      {
        id: 'ch2_turn_crt',
        text: 'Ensure the 42" CRT TV in Braun Tube Workshop (1F) is ON',
        completed: false,
        beacon: { zone: 'braun', x: 2.5, z: -2.2, label: '42" CRT TV (1F)' }
      },
      {
        id: 'ch2_test_phonewave',
        text: 'Inspect the PhoneWave in Future Gadget Lab (2F)',
        completed: false,
        beacon: { zone: 'lab', x: 0, z: -0.6, label: 'PhoneWave (2F)' }
      }
    ],
    rewardText: 'Unlock PhoneWave D-Mail Lab Terminal + Lab Mem 004 Kurisu'
  },
  {
    id: 'quest_ch3',
    chapter: 3,
    isMain: true,
    title: 'Ch.3 — Butterfly Effect’s Divergence',
    jpTitle: '蝶翼のダイバージェンス',
    description:
      'SERN’s Z-Program logs are encrypted in proprietary code. Retrieve the legendary IBN 5100 from Yanabayashi Shrine and deliver it to Daru in the Lab.',
    objectives: [
      {
        id: 'ch3_get_ibn',
        text: 'Retrieve the IBN 5100 from Yanabayashi Shrine (South across Manseibashi)',
        completed: false,
        beacon: { zone: 'akihabara', x: 14, z: 187.2, label: 'IBN 5100 (Yanabayashi Shrine)' }
      },
      {
        id: 'ch3_deliver_ibn',
        text: 'Deliver the IBN 5100 to Daru’s desk in Future Gadget Lab',
        completed: false,
        beacon: { zone: 'lab', x: 3.3, z: 1.5, label: 'Daru’s Desk (Lab 2F)' }
      }
    ],
    rewardText: 'SERN IBN 5100 Decrypted + Chapter 4 D-Mails Unlocked'
  },
  {
    id: 'quest_ch4',
    chapter: 4,
    isMain: true,
    title: 'Ch.4 — Chaos and Divergence',
    jpTitle: '混沌のダイバージェンス',
    description:
      'Use the Lab PhoneWave (with the 42" CRT ON) to send Luka’s, Faris’s, and Moeka’s D-Mails—and witness how Akihabara itself mutates across worldlines.',
    objectives: [
      {
        id: 'ch4_dmail_luka',
        text: 'Send Luka’s Pager D-Mail at the Lab PhoneWave',
        completed: false,
        beacon: { zone: 'lab', x: 0, z: -0.6, label: 'PhoneWave (Luka D-Mail)' }
      },
      {
        id: 'ch4_dmail_faris',
        text: 'Send Faris’s D-Mail (witness Moe-less Akihabara!)',
        completed: false,
        beacon: { zone: 'lab', x: 0, z: -0.6, label: 'PhoneWave (Faris D-Mail)' }
      },
      {
        id: 'ch4_dmail_moeka',
        text: 'Send Moeka’s D-Mail at the Lab PhoneWave',
        completed: false,
        beacon: { zone: 'lab', x: 0, z: -0.6, label: 'PhoneWave (Moeka D-Mail)' }
      }
    ],
    rewardText: 'Alpha Attractor Field Climax (0.337187%)'
  },
  {
    id: 'quest_ch5',
    chapter: 5,
    isMain: true,
    title: 'Ch.5 — Made in Complex: Time Leap',
    jpTitle: '無限遠点のアークライト',
    description:
      'SERN Rounders are patrolling Akihabara! Evade their red vision cones, turn ON the 42" CRT, activate Kurisu’s Time Leap Machine, and undo the 3 D-Mails to break past 1%!',
    objectives: [
      {
        id: 'ch5_time_leap',
        text: 'Activate Kurisu’s Time Leap Machine in Future Gadget Lab',
        completed: false,
        beacon: { zone: 'lab', x: 2.3, z: -2.4, label: 'Time Leap Headset (Lab 2F)' }
      },
      {
        id: 'ch5_cancel_moeka',
        text: 'Send Cancel D-Mail #1 (Stop Moeka)',
        completed: false,
        beacon: { zone: 'lab', x: 0, z: -0.6, label: 'PhoneWave (Cancel Moeka)' }
      },
      {
        id: 'ch5_cancel_faris',
        text: 'Send Cancel D-Mail #2 (Restore Akihabara Moe)',
        completed: false,
        beacon: { zone: 'lab', x: 0, z: -0.6, label: 'PhoneWave (Cancel Faris)' }
      },
      {
        id: 'ch5_cancel_luka',
        text: 'Send Cancel D-Mail #3 (Break past 1% to Beta!)',
        completed: false,
        beacon: { zone: 'lab', x: 0, z: -0.6, label: 'PhoneWave (Cancel Luka)' }
      }
    ],
    rewardText: 'Return to Beta Worldline (1.130426%)'
  },
  {
    id: 'quest_ch6',
    chapter: 6,
    isMain: true,
    title: 'Ch.6 — Open the Steins Gate: Operation Skuld',
    jpTitle: '境界面上のシュタインズ・ゲート',
    description:
      'You received the Video D-Mail from 2025. Craft or equip FG-06 Cyalume Saber (or inspect the Metal Upa clue) and meet Kurisu at Radio Kaikan 8F to reach Steins Gate!',
    objectives: [
      {
        id: 'ch6_cyalume',
        text: 'Craft FG-06 Cyalume Saber in Lab Journal [J] (or collect 4 Scrap Parts)',
        completed: false,
        beacon: { zone: 'akihabara', x: -41, z: -14, label: 'Electric Town Scrap Parts' }
      },
      {
        id: 'ch6_skuld',
        text: 'Speak with Kurisu at Radio Kaikan 8F to execute Operation Skuld',
        completed: false,
        beacon: { zone: 'radio_kaikan', x: 0, z: -4.2, label: 'Radio Kaikan 8F (Operation Skuld)' }
      }
    ],
    rewardText: 'Reach Steins Gate (1.048596%) + Unlock Worldline Jumper!'
  },
  // Side Quests
  {
    id: 'side_upa',
    chapter: 0,
    isMain: false,
    title: 'Side — Upa Gachapon Hunter',
    jpTitle: 'うーぱハンター',
    description: 'Pull Upa capsules from Akihabara’s gachapon machines to collect at least 4 unique Upas (including the legendary Metal Upa!).',
    objectives: [
      {
        id: 'side_upa_4',
        text: 'Collect 4 unique Upa capsules from Gachapon machines',
        completed: false,
        beacon: { zone: 'akihabara', x: 20.5, z: 100, label: 'Radio Kaikan Gachapon' }
      }
    ],
    rewardText: 'Mayuri Affinity +30 & ¥2,000'
  },
  {
    id: 'side_gadgets',
    chapter: 0,
    isMain: false,
    title: 'Side — Mad Scientist’s Arsenal',
    jpTitle: '未来ガジェット開発計画',
    description: 'Scavenge electronics scrap across Junk Street and craft at least 4 Future Gadgets in the Lab Journal [J].',
    objectives: [
      {
        id: 'side_craft_4',
        text: 'Craft 4 Future Gadgets from salvaged Akihabara parts',
        completed: false
      }
    ],
    rewardText: 'Lab Shelf Display & +20 Stamina Max'
  },
  {
    id: 'side_rainet',
    chapter: 0,
    isMain: false,
    title: 'Side — RaiNet Access Battlers Duel',
    jpTitle: '雷ネット・アクセスバトラーズ',
    description: 'Visit MayQueen+Nyan² and defeat Faris NyanNyan at the RaiNet duel table.',
    objectives: [
      {
        id: 'side_win_rainet',
        text: 'Defeat Faris in RaiNet Access Battlers at MayQueen+Nyan²',
        completed: false,
        beacon: { zone: 'mayqueen', x: -2.8, z: 2.2, label: 'RaiNet Duel Table (MayQueen)' }
      }
    ],
    rewardText: 'Guaranteed Metal Upa + Faris Affinity +30'
  },
  {
    id: 'side_dkpepper',
    chapter: 0,
    isMain: false,
    title: 'Side — The Intellectual Drink',
    jpTitle: '選ばれし者の知的飲料',
    description: 'Sample Dk Pepper from 3 different vending machines across Akihabara.',
    objectives: [
      {
        id: 'side_dk_3',
        text: 'Visit 3 different Dk Pepper vending machines',
        completed: false
      }
    ],
    rewardText: 'Free Dk Pepper Stash (+3 Cans) & +20 Stamina Max'
  }
];

