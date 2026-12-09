import { DMailDef, EmailMessage } from '../types/game';

export const DMAIL_DEFS: DMailDef[] = [
  {
    id: 'dmail_first',
    title: 'First D-Mail — Radio Kaikan Incident',
    recipient: 'Hashida Itaru (Daru)',
    recipientId: 'daru',
    previewText: 'Makise Kurisu was stabbed?!',
    fullText: 'Makise Kurisu appears to have been stabbed by someone at Radio Kaikan 8F. Wait—why did the microwave just turn on?!',
    targetWorldline: 'alpha_0571',
    requiresLabPhoneWave: false,
    requiresCrt42On: false,
    requiredChapter: 1,
    unlockHint: 'Investigate Radio Kaikan 8F in Chapter 1, then send this accidental text from your Phone.'
  },
  {
    id: 'dmail_loto6',
    title: 'Loto 6 Winning Numbers Experiment',
    recipient: 'Okabe Rintarou (Self)',
    recipientId: 'okabe',
    previewText: 'Loto 6: 02 12 20 26 27 36',
    fullText: 'Sending Loto 6 winning numbers back one week via PhoneWave to verify D-Mail worldline retention!',
    targetWorldline: 'alpha_0571',
    requiresLabPhoneWave: true,
    requiresCrt42On: true,
    requiredChapter: 2,
    unlockHint: 'Test D-Mail precision at the Lab PhoneWave with the 42" CRT ON.'
  },
  {
    id: 'dmail_luka',
    title: 'Luka’s Pager D-Mail',
    recipient: 'Urushibara Mother (Pager)',
    recipientId: 'luka',
    previewText: '292983183182929 (Eat vegetables!)',
    fullText: 'Sending pocket-bell code to 1992 to change Luka’s mother’s diet before birth.',
    targetWorldline: 'alpha_luka',
    requiresLabPhoneWave: true,
    requiresCrt42On: true,
    requiredChapter: 4,
    unlockHint: 'Available in Chapter 4 at the Lab PhoneWave (requires 42" CRT ON).'
  },
  {
    id: 'dmail_faris',
    title: 'Faris’s Ransom D-Mail',
    recipient: 'Akiha Yukitaka (Faris’s Father)',
    recipientId: 'faris',
    previewText: 'Do not board the plane. Sell the IBN.',
    fullText: 'Ransom demand hoax to stop Faris’s father from boarding the fatal flight—butterfly effect will reshape Akihabara.',
    targetWorldline: 'alpha_faris',
    requiresLabPhoneWave: true,
    requiresCrt42On: true,
    requiredChapter: 4,
    unlockHint: 'Send after Luka’s D-Mail to observe Akihabara’s Moe-less divergence.'
  },
  {
    id: 'dmail_moeka',
    title: 'Moeka’s Phone Replacement D-Mail',
    recipient: 'Kiryu Moeka (2010/07/31)',
    recipientId: 'moeka',
    previewText: 'Keep the old phone. Check Yanabayashi.',
    fullText: 'Moeka secretly alters the message to seize the IBN 5100 for SERN—alerting the Rounders!',
    targetWorldline: 'alpha_moeka',
    requiresLabPhoneWave: true,
    requiresCrt42On: true,
    requiredChapter: 4,
    unlockHint: 'Send after Faris’s D-Mail at the Lab PhoneWave.'
  },
  {
    id: 'dmail_cancel_moeka',
    title: 'Cancel D-Mail #1 — Stop Moeka',
    recipient: 'Kiryu Moeka',
    recipientId: 'moeka',
    previewText: 'FAKE MESSAGE. Ignore FB order.',
    fullText: 'Counter-D-Mail sent from FB’s identity canceling Moeka’s seizure of the IBN 5100!',
    targetWorldline: 'alpha_faris',
    requiresLabPhoneWave: true,
    requiresCrt42On: true,
    requiredChapter: 5,
    isCancelMail: true,
    unlockHint: 'Time Leap in Chapter 5, then undo Moeka’s D-Mail from the PhoneWave.'
  },
  {
    id: 'dmail_cancel_faris',
    title: 'Cancel D-Mail #2 — Restore Akihabara Moe',
    recipient: 'Akiha Yukitaka',
    recipientId: 'faris',
    previewText: 'Disregard previous ransom text.',
    fullText: 'Cancel Faris’s D-Mail to restore MayQueen+Nyan² and Akihabara’s neon moe culture.',
    targetWorldline: 'alpha_luka',
    requiresLabPhoneWave: true,
    requiresCrt42On: true,
    requiredChapter: 5,
    isCancelMail: true,
    unlockHint: 'Send after canceling Moeka’s D-Mail.'
  },
  {
    id: 'dmail_cancel_luka',
    title: 'Cancel D-Mail #3 — Break Past 1%',
    recipient: 'Urushibara Mother (Pager)',
    recipientId: 'luka',
    previewText: '00000000 (Ignore earlier pager)',
    fullText: 'Cancel Luka’s pager D-Mail and purge SERN’s Echelon record using the restored IBN 5100—breaking into Beta!',
    targetWorldline: 'beta_return',
    requiresLabPhoneWave: true,
    requiresCrt42On: true,
    requiredChapter: 5,
    isCancelMail: true,
    unlockHint: 'Send after canceling Faris’s D-Mail to escape the Alpha Attractor Field.'
  }
];

export const INITIAL_EMAILS: EmailMessage[] = [
  {
    id: 'mail_mayuri_intro',
    from: 'Shiina Mayuri',
    fromId: 'mayuri',
    subject: 'Tutturu~ Dr. Nakabachi lecture!',
    body: 'Okarin! Don’t forget we’re at Radio Kaikan today! Also Mayushii wants a Metal Upa from the gachapon downstairs~',
    timestamp: '2010/07/28 12:15',
    read: false,
    worldlineTag: '1.130426%'
  },
  {
    id: 'mail_daru_intro',
    from: 'Hashida Itaru',
    fromId: 'daru',
    subject: 'Re: PhoneWave (name subject to change)',
    body: 'Yo Okarin, I rigged the mobile timer to the microwave in the Lab. Weirdly, it only sparks when Mr. Braun’s 42-inch CRT downstairs is turned ON.',
    timestamp: '2010/07/28 12:40',
    read: false,
    worldlineTag: '1.130426%'
  },
  {
    id: 'mail_titor_intro',
    from: 'JohnTitor_2036 (@channel)',
    fromId: 'titor',
    subject: '[THREAD] SERN & the Year 2036',
    body: 'In 2036, SERN rules the world through a time machine built from a Kerr black hole singularity. Only an IBN 5100 holds the key to stopping them.',
    timestamp: '2010/07/28 13:02',
    read: false,
    worldlineTag: '1.130426%'
  }
];

