import { WorldlineConfig, WorldlineId } from '../types/game';

export const WORLDLINES: Record<WorldlineId, WorldlineConfig> = {
  beta_prologue: {
    id: 'beta_prologue',
    divergence: '1.130426',
    attractor: 'Beta',
    name: 'Beta Attractor Field — July 28',
    jpName: 'β世界線・終わりと始まりのプロローグ',
    summary:
      'Dr. Nakabachi holds his time machine lecture at Radio Kaikan. Akihabara is bustling with summer heat.',
    satelliteCrashed: false,
    kurisuAliveInLab: false,
    moeErased: false,
    ibnInShrine: false,
    ibnInLab: false,
    roundersActive: false,
    mayqueenOpen: true,
    skuldCleared: false,
    tintColor: '#ffb357'
  },
  alpha_0571: {
    id: 'alpha_0571',
    divergence: '0.571024',
    attractor: 'Alpha',
    name: 'Alpha Attractor Field — Satellite Crash',
    jpName: 'α世界線・タイムトラベルのパラノイア',
    summary:
      'An unknown satellite (FG204) tore into Radio Kaikan 8F. Makise Kurisu is alive and intrigued by the PhoneWave.',
    satelliteCrashed: true,
    kurisuAliveInLab: true,
    moeErased: false,
    ibnInShrine: true,
    ibnInLab: false,
    roundersActive: false,
    mayqueenOpen: true,
    skuldCleared: false,
    tintColor: '#ff7a1a'
  },
  alpha_luka: {
    id: 'alpha_luka',
    divergence: '0.456903',
    attractor: 'Alpha',
    name: 'Alpha Attractor Field — Pager Butterfly',
    jpName: 'α世界線・ルカ子の願い',
    summary:
      'A pocket-bell D-Mail altered the past at Yanabayashi Shrine. Subtle shifts echo through Akihabara.',
    satelliteCrashed: true,
    kurisuAliveInLab: true,
    moeErased: false,
    ibnInShrine: true,
    ibnInLab: true,
    roundersActive: false,
    mayqueenOpen: true,
    skuldCleared: false,
    tintColor: '#ff6c38'
  },
  alpha_faris: {
    id: 'alpha_faris',
    divergence: '0.409420',
    attractor: 'Alpha',
    name: 'Alpha Attractor Field — Moe Culture Erased',
    jpName: 'α世界線・萌え消滅のアキバ',
    summary:
      'Faris’s D-Mail saved her father’s life—and erased Akihabara’s entire maid & anime subculture overnight.',
    satelliteCrashed: true,
    kurisuAliveInLab: true,
    moeErased: true,
    ibnInShrine: false,
    ibnInLab: false,
    roundersActive: false,
    mayqueenOpen: false,
    skuldCleared: false,
    tintColor: '#7ca2bd'
  },
  alpha_moeka: {
    id: 'alpha_moeka',
    divergence: '0.337187',
    attractor: 'Alpha',
    name: 'Alpha Attractor Field — SERN Rounders',
    jpName: 'α世界線・ラウンダー包囲網',
    summary:
      'Moeka’s D-Mail led SERN directly to the IBN 5100. Armed Rounder agents now patrol Akihabara’s streets.',
    satelliteCrashed: true,
    kurisuAliveInLab: true,
    moeErased: false,
    ibnInShrine: false,
    ibnInLab: false,
    roundersActive: true,
    mayqueenOpen: true,
    skuldCleared: false,
    tintColor: '#e84142'
  },
  beta_return: {
    id: 'beta_return',
    divergence: '1.130426',
    attractor: 'Beta',
    name: 'Beta Attractor Field — Return Above 1%',
    jpName: 'β世界線・境界面上のシュタインズ・ゲート',
    summary:
      'Every Alpha D-Mail has been undone. The satellite is gone, Mayuri is safe—now only Operation Skuld remains.',
    satelliteCrashed: false,
    kurisuAliveInLab: false,
    moeErased: false,
    ibnInShrine: false,
    ibnInLab: false,
    roundersActive: false,
    mayqueenOpen: true,
    skuldCleared: false,
    tintColor: '#66d9ff'
  },
  steins_gate: {
    id: 'steins_gate',
    divergence: '1.048596',
    attractor: 'Steins Gate',
    name: 'Steins Gate Worldline — Open the Gate',
    jpName: 'シュタインズ・ゲート世界線',
    summary:
      'Deceive the world, deceive yourself. Both Makise Kurisu and Shiina Mayuri live under an open Akihabara sky.',
    satelliteCrashed: false,
    kurisuAliveInLab: true,
    moeErased: false,
    ibnInShrine: false,
    ibnInLab: true,
    roundersActive: false,
    mayqueenOpen: true,
    skuldCleared: true,
    tintColor: '#3de0c8'
  }
};

export const WORLDLINE_ORDER: WorldlineId[] = [
  'beta_prologue',
  'alpha_0571',
  'alpha_luka',
  'alpha_faris',
  'alpha_moeka',
  'beta_return',
  'steins_gate'
];

