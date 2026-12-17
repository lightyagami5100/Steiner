import { CharacterDef, CharacterId, DialogueNode, TimePeriod, WorldlineId } from '../types/game';

export const CHARACTERS: Record<Exclude<CharacterId, 'okabe'>, CharacterDef> = {
  kurisu: {
    id: 'kurisu',
    name: 'Makise Kurisu',
    jpName: '牧瀬紅莉栖',
    labMemNo: 'Lab Mem 004',
    title: 'Genius Neuroscientist (Assistant / Christina)',
    hairColor: '#9c3c30',
    outfitColor: '#c9b38f',
    accentColor: '#b52828',
    skinColor: '#f7d8c4',
    heightScale: 0.96,
    schedules: {
      morning: { period: 'morning', zone: 'lab', x: 2.2, z: -1.5, rotY: -0.6, activity: 'Inspecting PhoneWave data' },
      afternoon: { period: 'afternoon', zone: 'akihabara', x: 43, z: -16, rotY: -1.2, activity: 'Debating at UPX Skybridge' },
      evening: { period: 'evening', zone: 'lab', x: 2.4, z: -2.0, rotY: -0.4, activity: 'Building Time Leap Headset' },
      night: { period: 'night', zone: 'lab', x: -1.8, z: -3.2, rotY: 0.3, activity: 'Reviewing Kerr black hole notes' }
    },
    overridePosition: (worldline, chapter) => {
      if (worldline === 'beta_prologue') {
        return { zone: 'radio_kaikan', x: -1.5, z: -3.5, rotY: 0.1, activity: 'Radio Kaikan 8F Lecture' };
      }
      if (worldline === 'beta_return') {
        return { zone: 'radio_kaikan', x: 0, z: -4.2, rotY: 0, activity: 'Radio Kaikan 8F — Operation Skuld' };
      }
      if (worldline === 'steins_gate') {
        return { zone: 'akihabara', x: 16, z: 86, rotY: -1.3, activity: 'Meeting Okabe in Akihabara' };
      }
      if (chapter <= 2 && worldline === 'alpha_0571') {
        return { zone: 'akihabara', x: 43, z: -16, rotY: -1.4, activity: 'Near Akihabara UPX' };
      }
      return null;
    }
  },
  mayuri: {
    id: 'mayuri',
    name: 'Shiina Mayuri',
    jpName: '椎名まゆり',
    labMemNo: 'Lab Mem 002',
    title: 'Tutturu~ Cosplay Maker',
    hairColor: '#252936',
    outfitColor: '#76c5f0',
    accentColor: '#f2f7fc',
    skinColor: '#fae0ce',
    heightScale: 0.92,
    schedules: {
      morning: { period: 'morning', zone: 'lab', x: -2.8, z: 1.5, rotY: 0.8, activity: 'Sewing cosplay on the sofa' },
      afternoon: { period: 'afternoon', zone: 'akihabara', x: 18, z: 98, rotY: -1.1, activity: 'Hunting Upa Gachapon' },
      evening: { period: 'evening', zone: 'mayqueen', x: -2.2, z: -1.5, rotY: 0.5, activity: 'Waitressing at MayQueen+Nyan²' },
      night: { period: 'night', zone: 'lab', x: -2.6, z: 1.6, rotY: 0.7, activity: 'Sharing Juicy Karaage No.1' }
    },
    overridePosition: (worldline, chapter) => {
      if (worldline === 'alpha_faris') {
        return { zone: 'lab', x: -2.8, z: 1.5, rotY: 0.8, activity: 'Resting at the Lab' };
      }
      if (worldline === 'beta_prologue' && chapter === 1) {
        return { zone: 'akihabara', x: 18, z: 98, rotY: -1.0, activity: 'Opening Metal Upa capsule' };
      }
      if (worldline === 'steins_gate') {
        return { zone: 'akihabara', x: 14, z: 89, rotY: -1.1, activity: 'Celebrating with the Lab Mems' };
      }
      return null;
    }
  },
  daru: {
    id: 'daru',
    name: 'Hashida Itaru (Daru)',
    jpName: '橋田至',
    labMemNo: 'Lab Mem 003',
    title: 'Super Hacka',
    hairColor: '#4a3525',
    outfitColor: '#5b8a42',
    accentColor: '#e8b948',
    skinColor: '#f4d3bc',
    heightScale: 0.98,
    schedules: {
      morning: { period: 'morning', zone: 'lab', x: 3.3, z: 1.5, rotY: -1.5, activity: 'Typing on dual monitors' },
      afternoon: { period: 'afternoon', zone: 'mayqueen', x: 3.0, z: -2.2, rotY: -0.5, activity: 'Ordering Omurice from Faris' },
      evening: { period: 'evening', zone: 'lab', x: 3.3, z: 1.5, rotY: -1.5, activity: 'Cracking SERN IBN 5100 terminal' },
      night: { period: 'night', zone: 'lab', x: 3.3, z: 1.5, rotY: -1.5, activity: 'Debugging @channel threads' }
    },
    overridePosition: (worldline) => {
      if (worldline === 'alpha_faris') {
        return { zone: 'lab', x: 3.3, z: 1.5, rotY: -1.5, activity: 'Browsing austere Akiba forums' };
      }
      if (worldline === 'steins_gate') {
        return { zone: 'akihabara', x: 15, z: 83, rotY: 1.2, activity: 'Outside Radio Kaikan' };
      }
      return null;
    }
  },
  suzuha: {
    id: 'suzuha',
    name: 'Amane Suzuha',
    jpName: '阿万音鈴羽',
    labMemNo: 'Lab Mem 008',
    title: 'Part-Time Warrior / John Titor',
    hairColor: '#694430',
    outfitColor: '#487556',
    accentColor: '#d45a3d',
    skinColor: '#f3cfb6',
    heightScale: 0.95,
    schedules: {
      morning: { period: 'morning', zone: 'akihabara', x: -61, z: -45, rotY: 1.3, activity: 'Polishing MTB outside Braun Workshop' },
      afternoon: { period: 'afternoon', zone: 'akihabara', x: -61, z: -45, rotY: 1.1, activity: 'Watching Radio Kaikan sky' },
      evening: { period: 'evening', zone: 'akihabara', x: -14, z: 146, rotY: 0.2, activity: 'Resting on Manseibashi Bridge' },
      night: { period: 'night', zone: 'akihabara', x: -61, z: -45, rotY: 1.2, activity: 'Guarding Ohiyama Alley' }
    },
    overridePosition: (worldline) => {
      if (worldline === 'steins_gate') {
        return { zone: 'akihabara', x: -61, z: -45, rotY: 1.1, activity: 'Part-Time Warrior (Peaceful Era)' };
      }
      return null;
    }
  },
  faris: {
    id: 'faris',
    name: 'Faris NyanNyan',
    jpName: 'フェイリス・ニャンニャン',
    labMemNo: 'Lab Mem 007',
    title: 'RaiNet Queen & Akihabara Heiress',
    hairColor: '#e87fa8',
    outfitColor: '#232433',
    accentColor: '#ff96cd',
    skinColor: '#fce3d4',
    heightScale: 0.93,
    schedules: {
      morning: { period: 'morning', zone: 'mayqueen', x: 0, z: -3.2, rotY: 0.1, activity: 'Opening MayQueen+Nyan²' },
      afternoon: { period: 'afternoon', zone: 'mayqueen', x: -2.8, z: 2.2, rotY: 0.7, activity: 'Waiting at RaiNet Duel Table' },
      evening: { period: 'evening', zone: 'mayqueen', x: 0, z: -3.2, rotY: 0.1, activity: 'Serving Moe Omurice' },
      night: { period: 'night', zone: 'akihabara', x: 10, z: -55, rotY: -1.4, activity: 'Strolling Chuo-dori East' }
    },
    overridePosition: (worldline) => {
      if (worldline === 'alpha_faris') {
        return { zone: 'akihabara', x: 10, z: -55, rotY: -1.4, activity: 'Standing before the PC Parts Store' };
      }
      if (worldline === 'steins_gate') {
        return { zone: 'mayqueen', x: -2.8, z: 2.2, rotY: 0.7, activity: 'Ready for RaiNet rematch, nyan!' };
      }
      return null;
    }
  },
  luka: {
    id: 'luka',
    name: 'Urushibara Luka',
    jpName: '漆原るか',
    labMemNo: 'Lab Mem 006',
    title: 'Yanabayashi Shrine Miko (Samidare Wielder)',
    hairColor: '#191d2b',
    outfitColor: '#f5f5f7',
    accentColor: '#d92b2b',
    skinColor: '#fce5d5',
    heightScale: 0.94,
    schedules: {
      morning: { period: 'morning', zone: 'akihabara', x: 12, z: 178, rotY: 3.1, activity: 'Sweeping Yanabayashi Shrine steps' },
      afternoon: { period: 'afternoon', zone: 'akihabara', x: 14, z: 181, rotY: 3.0, activity: 'Practicing Samidare stance' },
      evening: { period: 'evening', zone: 'akihabara', x: 12, z: 179, rotY: 3.1, activity: 'Tending shrine lanterns' },
      night: { period: 'night', zone: 'akihabara', x: 14, z: 182, rotY: 3.1, activity: 'Guarding Shrine hall' }
    }
  },
  moeka: {
    id: 'moeka',
    name: 'Kiryu Moeka',
    jpName: '桐生萌郁',
    labMemNo: 'Lab Mem 005',
    title: 'Shining Finger',
    hairColor: '#9e606b',
    outfitColor: '#2d3140',
    accentColor: '#72a3ff',
    skinColor: '#f7d8c9',
    heightScale: 0.99,
    schedules: {
      morning: { period: 'morning', zone: 'akihabara', x: -45, z: -20, rotY: 0.5, activity: 'Texting silently in Junk Street' },
      afternoon: { period: 'afternoon', zone: 'akihabara', x: 14, z: 88, rotY: -0.9, activity: 'Searching near Radio Kaikan' },
      evening: { period: 'evening', zone: 'akihabara', x: -45, z: -24, rotY: 0.4, activity: 'Checking emails near Coin Lockers' },
      night: { period: 'night', zone: 'akihabara', x: -44, z: -18, rotY: 0.7, activity: 'Waiting for FB’s command' }
    },
    overridePosition: (worldline) => {
      if (worldline === 'alpha_moeka') {
        return { zone: 'akihabara', x: -44, z: -32, rotY: 0.4, activity: 'Near Coin Lockers (SERN Alert)' };
      }
      return null;
    }
  },
  braun: {
    id: 'braun',
    name: 'Tennouji Yuugo (Mr. Braun)',
    jpName: '天王寺裕吾',
    labMemNo: 'Landlord',
    title: 'Braun Tube Workshop Owner',
    hairColor: '#2a221d',
    outfitColor: '#5c4b3b',
    accentColor: '#d98a36',
    skinColor: '#dfb08c',
    heightScale: 1.07,
    schedules: {
      morning: { period: 'morning', zone: 'braun', x: -2.2, z: -1.8, rotY: 0.8, activity: 'Polishing vintage CRTs' },
      afternoon: { period: 'afternoon', zone: 'braun', x: -2.2, z: -1.8, rotY: 0.8, activity: 'Watching the 42" CRT TV' },
      evening: { period: 'evening', zone: 'braun', x: -2.0, z: -1.2, rotY: 0.5, activity: 'Closing workshop register' },
      night: { period: 'night', zone: 'akihabara', x: -64, z: -45, rotY: 1.2, activity: 'Checking Ohiyama Bldg alley' }
    }
  }
};

export function getCharacterScheduleSlot(
  charId: Exclude<CharacterId, 'okabe'>,
  period: TimePeriod,
  worldline: WorldlineId,
  chapter: number
) {
  const def = CHARACTERS[charId];
  const base = def.schedules[period];
  const override = def.overridePosition?.(worldline, chapter);
  return override ? { ...base, ...override } : base;
}

export function buildCharacterDialogue(
  charId: Exclude<CharacterId, 'okabe'>,
  worldline: WorldlineId,
  chapter: number,
  crt42On: boolean,
  rainetWins: number
): DialogueNode {
  switch (charId) {
    case 'kurisu': {
      if (worldline === 'beta_prologue') {
        return {
          id: 'kurisu_prologue',
          lines: [
            {
              speaker: 'kurisu',
              expression: 'surprised',
              text: 'Wait—why are you staring at me like you just saw a ghost? Didn’t you try to tell me something fifteen minutes ago?'
            },
            {
              speaker: 'okabe',
              expression: 'serious',
              text: 'Makise Kurisu! Listen carefully—stay away from the 8th floor conference stairwell and Dr. Nakabachi!'
            },
            {
              speaker: 'kurisu',
              expression: 'mad',
              text: 'What?! Who even are you? And stop calling me Christina—I’m not your assistant!'
            }
          ],
          choices: [
            {
              label: 'Warn her about Nakabachi and check your Phone (Send D-Mail)',
              action: { type: 'advance_quest', target: 'ch1_find_kurisu', value: 1 }
            },
            {
              label: 'Ask about Dr. Nakabachi’s paper (+Affinity)',
              action: { type: 'give_affinity', target: 'kurisu', value: 10 }
            }
          ]
        };
      }
      if (worldline === 'beta_return') {
        return {
          id: 'kurisu_skuld',
          lines: [
            {
              speaker: 'kurisu',
              expression: 'serious',
              text: 'If you’ve come back to Radio Kaikan 8F, that means you saw the Video D-Mail from your future self.'
            },
            {
              speaker: 'okabe',
              expression: 'mad',
              text: 'Deceive the first Okabe. Deceive the world without changing the observed result—the Cyalume Saber, the Metal Upa... everything aligns!'
            },
            {
              speaker: 'kurisu',
              expression: 'blush',
              text: 'Then don’t fail, Okabe. Make sure we meet again on the Steins Gate worldline.'
            }
          ],
          choices: [
            {
              label: 'Execute Operation Skuld — Open the Steins Gate!',
              action: { type: 'skuld_climax' }
            },
            { label: 'Not yet—I still need to prepare.' }
          ]
        };
      }
      if (worldline === 'steins_gate') {
        return {
          id: 'kurisu_sg',
          lines: [
            {
              speaker: 'kurisu',
              expression: 'blush',
              text: 'Hey, Okabe. You kept your promise. Look at Akihabara—no satellite, no SERN raid, and Mayuri is smiling over there.'
            },
            {
              speaker: 'okabe',
              expression: 'happy',
              text: 'Muhahaha! That is the choice of Steins Gate, Christina! Here—a Lab Mem pin... well, metaphorically.'
            },
            {
              speaker: 'kurisu',
              expression: 'happy',
              text: 'There’s no "Christina"! ...Still, thank you for never giving up on this worldline.'
            }
          ],
          choices: [
            { label: 'Share a Dk Pepper together (+Affinity)', action: { type: 'give_affinity', target: 'kurisu', value: 15 } },
            { label: 'Keep exploring Akihabara' }
          ]
        };
      }
      if (chapter === 5) {
        return {
          id: 'kurisu_timeleap',
          lines: [
            {
              speaker: 'kurisu',
              expression: 'serious',
              text: crt42On
                ? 'The Time Leap Machine headset is calibrated and the 42" CRT downstairs is humming. We can compress your memory into 36 bytes and send it 48 hours back!'
                : 'The Time Leap Machine won’t trigger without the Kerr black hole lifter—go downstairs to Braun Tube Workshop and turn ON the 42" CRT first!'
            }
          ],
          choices: [
            {
              label: crt42On ? 'Use the Time Leap Machine now!' : 'Got it—heading to Braun Tube Workshop 1F.',
              action: crt42On ? { type: 'time_leap_prompt' } : undefined
            }
          ]
        };
      }
      return {
        id: 'kurisu_alpha',
        lines: [
          {
            speaker: 'kurisu',
            expression: 'neutral',
            text:
              chapter <= 2
                ? 'Look, a microwave shouldn’t turn bananas into green gel or send texts into the past. Come to the Lab after checking the 42" CRT downstairs—I want reproducible data!'
                : 'Every D-Mail shifts divergence further away from 1%. If we want the IBN 5100 back, we have to trace every butterfly effect carefully.'
          }
        ],
        choices: [
          {
            label: 'Discuss Kerr black holes & @channel memes (+Affinity)',
            action: { type: 'give_affinity', target: 'kurisu', value: 10 }
          },
          { label: 'Back to investigation' }
        ]
      };
    }

    case 'mayuri': {
      return {
        id: 'mayuri_talk',
        lines: [
          {
            speaker: 'mayuri',
            expression: worldline === 'alpha_moeka' ? 'surprised' : 'happy',
            text:
              worldline === 'steins_gate'
                ? 'Tutturu~♪ Okarin, look! The summer sky over Radio Kaikan is totally clear today, and Mayushii got a new Upa!'
                : worldline === 'alpha_moeka'
                  ? 'Okarin... there are scary men in black suits near Junk Street. Promise Mayushii we’ll stick together?'
                  : worldline === 'alpha_faris'
                    ? 'Huh? MayQueen+Nyan² isn’t there anymore... That’s so weird, Okarin. Mayushii feels like she forgot a really fun dream.'
                    : 'Tutturu~♪ Okarin! Have you tried spinning the Upa Gachapon machines around Radio Kaikan? Mayushii heard there’s a super rare Metal Upa!'
          }
        ],
        choices: [
          {
            label: 'Here, take a breather with Mayuri (+Stamina & Affinity)',
            action: { type: 'heal_stamina', target: 'mayuri', value: 10 }
          },
          { label: 'See you soon, Mayuri!' }
        ]
      };
    }

    case 'daru': {
      return {
        id: 'daru_talk',
        lines: [
          {
            speaker: 'daru',
            expression: 'happy',
            text:
              worldline === 'alpha_faris'
                ? 'Bro, something’s seriously broken with Akiba! All the moe shops turned into boring capacitor warehouses. Even @channel is dead!'
                : chapter >= 3
                  ? 'SERN’s mainframe uses proprietary IBN 5100 code. Bring me that retro PC from Yanabayashi Shrine and I’ll crack their Z-Program wide open!'
                  : 'Sup Okarin! Remember: the PhoneWave only fires D-Mails when Mr. Braun’s 42" CRT downstairs is turned ON. Physics—or magic, idk.'
          }
        ],
        choices: [
          {
            label: 'Ask for @channel & SERN hacking status (+Affinity)',
            action: { type: 'give_affinity', target: 'daru', value: 10 }
          },
          { label: 'Keep hacking, Super Hacka!' }
        ]
      };
    }

    case 'suzuha': {
      return {
        id: 'suzuha_talk',
        lines: [
          {
            speaker: 'suzuha',
            expression: 'serious',
            text:
              worldline === 'steins_gate'
                ? 'So this is the Steins Gate worldline. No SERN dystopia, no World War III... Looks like your crazy mad-scientist act actually worked, Okabe.'
                : worldline === 'alpha_moeka'
                  ? 'Stay out of the Rounders’ red flashlight cones! Get back to the Lab, power up the 42" CRT, and use Kurisu’s Time Leap Machine!'
                  : 'I’m watching the Braun Tube Workshop because that 42" CRT is more important than anyone realizes. Oh, and don’t trust Shining Finger.'
          }
        ],
        choices: [
          {
            label: 'Ask about John Titor and the IBN 5100 (+Affinity)',
            action: { type: 'give_affinity', target: 'suzuha', value: 10 }
          },
          { label: 'Stay sharp, Part-Time Warrior.' }
        ]
      };
    }

    case 'faris': {
      if (worldline === 'alpha_faris') {
        return {
          id: 'faris_no_moe',
          lines: [
            {
              speaker: 'faris',
              expression: 'serious',
              text: 'Huh? "Nyan"? Why are you talking like that, Okabe? My father is alive and well, and Akihabara has always been an electronics parts district.'
            },
            {
              speaker: 'okabe',
              expression: 'surprised',
              text: 'She doesn’t remember MayQueen+Nyan² or RaiNet... Her D-Mail rewrote all of Akihabara!'
            }
          ],
          choices: [{ label: 'Remember this divergence for later (+Affinity)', action: { type: 'give_affinity', target: 'faris', value: 10 } }]
        };
      }
      return {
        id: 'faris_talk',
        lines: [
          {
            speaker: 'faris',
            expression: 'happy',
            text: `Welcome back to MayQueen+Nyan², Kyouma-nyan! Care to challenge Akihabara’s reigning RaiNet Access Battlers champion? (Wins: ${rainetWins})`
          }
        ],
        choices: [
          {
            label: 'Challenge Faris to RaiNet Access Battlers!',
            action: { type: 'open_rainet' }
          },
          {
            label: 'Ask about Akihabara’s IBN 5100 legend (+Affinity)',
            action: { type: 'give_affinity', target: 'faris', value: 10 }
          },
          { label: 'Maybe later, Faris!' }
        ]
      };
    }

    case 'luka': {
      return {
        id: 'luka_talk',
        lines: [
          {
            speaker: 'luka',
            expression: worldline === 'alpha_luka' ? 'blush' : 'neutral',
            text:
              worldline === 'alpha_luka'
                ? 'U-um, Okabe-san... ever since that strange pager message, everyone at the shrine treats me differently. Did something change?'
                : 'Welcome to Yanabayashi Shrine, Okabe-san. My father told me to keep the old retro computer safe here until someone who truly needs it arrives.'
          }
        ],
        choices: [
          {
            label: 'Train with Demon Blade Samidare (+Affinity)',
            action: { type: 'give_affinity', target: 'luka', value: 12 }
          },
          { label: 'Thank you, Lukako.' }
        ]
      };
    }

    case 'moeka': {
      return {
        id: 'moeka_talk',
        lines: [
          {
            speaker: 'moeka',
            expression: worldline === 'alpha_moeka' ? 'mad' : 'serious',
            text:
              worldline === 'alpha_moeka'
                ? '...I can’t talk. FB ordered us to secure the IBN 5100 and the Time Machine. Don’t follow me.'
                : '...Okabe-kun. Have you seen an IBN 5100 computer anywhere in Akihabara? Please... text me if you find it.'
          }
        ],
        choices: [
          {
            label: 'Reply briefly by phone (+Affinity)',
            action: { type: 'give_affinity', target: 'moeka', value: 8 }
          },
          { label: 'Leave quietly' }
        ]
      };
    }

    case 'braun': {
      return {
        id: 'braun_talk',
        lines: [
          {
            speaker: 'braun',
            expression: 'mad',
            text: crt42On
              ? 'Oi, Okabe! Keep the upstairs noise down, got it? And stop eyeing my 42-inch Braun tube—I left it ON just for the afternoon broadcast.'
              : 'Workshop’s quiet right now. If you’re messing with that weird microwave upstairs again, don’t blow my fuses—and leave my 42-inch CRT alone!'
          }
        ],
        choices: [
          {
            label: 'Promise to pay rent on time (+Affinity)',
            action: { type: 'give_affinity', target: 'braun', value: 10 }
          },
          { label: 'Excuse me, Mr. Braun!' }
        ]
      };
    }
  }
}

