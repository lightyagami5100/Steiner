import { CharacterId } from '../types/game';

export interface ShopItemDef {
  id: string;
  name: string;
  jpName: string;
  category: 'food' | 'gift' | 'parts';
  priceYen: number;
  shop: 'mayqueen' | 'akiba_stall';
  description: string;
  staminaRestore?: number;
  partsGain?: number;
  lovedBy?: Array<Exclude<CharacterId, 'okabe'>>;
}

export const SHOP_ITEMS: ShopItemDef[] = [
  {
    id: 'moe_omurice',
    name: 'MayQueen Moe Omurice',
    jpName: '萌えオムライス',
    category: 'food',
    priceYen: 800,
    shop: 'mayqueen',
    description: 'Hand-drawn ketchup cat art by Faris. Restores 100% Stamina or makes an unforgettable gift.',
    staminaRestore: 100,
    lovedBy: ['faris', 'daru']
  },
  {
    id: 'nyan_parfait',
    name: 'Berry Nyan² Parfait',
    jpName: 'ニャン²パフェ',
    category: 'food',
    priceYen: 650,
    shop: 'mayqueen',
    description: 'Sweet summer strawberry parfait. Restores 80% Stamina or delights Mayuri & Faris.',
    staminaRestore: 80,
    lovedBy: ['mayuri', 'faris']
  },
  {
    id: 'maid_coffee',
    name: 'Maid Blend Iced Coffee',
    jpName: 'メイド特製アイスコーヒー',
    category: 'food',
    priceYen: 400,
    shop: 'mayqueen',
    description: 'Chilled Akihabara roast. Restores 60% Stamina. Kurisu & Mr. Braun love a cup.',
    staminaRestore: 60,
    lovedBy: ['kurisu', 'braun']
  },
  {
    id: 'juicy_karaage',
    name: 'Juicy Karaage No.1 Pack',
    jpName: 'ジューシーからあげナンバーワン',
    category: 'food',
    priceYen: 320,
    shop: 'akiba_stall',
    description: 'Crisp fried chicken—Mayuri’s absolute favorite! Restores 65% Stamina.',
    staminaRestore: 65,
    lovedBy: ['mayuri']
  },
  {
    id: 'physics_journal',
    name: 'Science Paper Reprints',
    jpName: '論文別刷集',
    category: 'gift',
    priceYen: 600,
    shop: 'akiba_stall',
    description: 'Hardbound neuroscience & Kerr black-hole papers. Makise Kurisu will treasure this.',
    lovedBy: ['kurisu']
  },
  {
    id: 'retro_cart',
    name: 'Vintage 8-Bit Cartridge',
    jpName: 'レトロゲームカセット',
    category: 'gift',
    priceYen: 700,
    shop: 'akiba_stall',
    description: 'Mint Akihabara collector cartridge. Super Hacka Daru’s dream loot.',
    lovedBy: ['daru']
  },
  {
    id: 'matcha_wagashi',
    name: 'Kyoto Matcha Sweets',
    jpName: '抹茶和菓子',
    category: 'food',
    priceYen: 450,
    shop: 'akiba_stall',
    description: 'Traditional green-tea wagashi (+55% Stamina). Ideal gift for Urushibara Luka.',
    staminaRestore: 55,
    lovedBy: ['luka']
  },
  {
    id: 'phone_strap',
    name: 'Chrome Kei-tai Strap',
    jpName: 'メタル携帯ストラップ',
    category: 'gift',
    priceYen: 500,
    shop: 'akiba_stall',
    description: 'Sleek flip-phone charm that Kiryu Moeka quietly appreciates.',
    lovedBy: ['moeka']
  },
  {
    id: 'bicycle_oil',
    name: 'Pro MTB Chain Oil & Bell',
    jpName: 'MTBメンテナンスセット',
    category: 'gift',
    priceYen: 480,
    shop: 'akiba_stall',
    description: 'High-grade bike lube crafted for Suzuha’s green mountain bike.',
    lovedBy: ['suzuha']
  },
  {
    id: 'scrap_bundle',
    name: 'Junk Vacuum Tube Bundle',
    jpName: 'ジャンク真空管セット',
    category: 'parts',
    priceYen: 450,
    shop: 'akiba_stall',
    description: 'Spare Akiba resistors, nixie sockets & capacitors (+3 Parts immediately on purchase).',
    partsGain: 3
  }
];

export function getGiftReaction(
  itemId: string,
  charId: Exclude<CharacterId, 'okabe'>
): { affinity: number; line: string } {
  const item = SHOP_ITEMS.find((i) => i.id === itemId);
  if (!item) return { affinity: 10, line: 'Oh, thank you, Okabe!' };
  const isLoved = item.lovedBy?.includes(charId);
  if (!isLoved) {
    return {
      affinity: 10,
      line: `Wait—is this ${item.name} for me? Thanks, Okabe!`
    };
  }
  const customLines: Record<Exclude<CharacterId, 'okabe'>, string> = {
    kurisu: `H-how did you know I wanted ${item.name}? ...D-don’t get the wrong idea, it’s purely for research! Thank you.`,
    mayuri: `Wah! ${item.name}!! Tutturu~♪ Okarin, you’re the best Lab Mem 001 ever!`,
    daru: `No way, bro! Mint ${item.name}?! Okarin, you just leveled up to SSS-rank Lab Mem!`,
    suzuha: `Whoa, ${item.name}? This will keep my rig running smoothly. Appreciate it, Okabe.`,
    faris: `Nyan-tastic!! ${item.name} is an S-tier offering, Master Kyouma-nyan~♡`,
    luka: `Ah... ${item.name}... It’s so thoughtful of you, Okabe-san. I’ll cherish it!`,
    moeka: `...Thank you. (${item.name}... I’ll... keep it safe.)`,
    braun: `Hah! Look at you bringing ${item.name} instead of excuses for rent. Not bad, Okabe.`
  };
  return { affinity: 22, line: customLines[charId] };
}
