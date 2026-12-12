// Card, enemy, relic and event definitions for Emberfall Deck.
// A card instance is { id, up } — `up` marks the upgraded (+) version.
// Effects are data: the combat engine in game.js interprets them, so
// adding a card is adding a row here, never new engine code.

export const CARDS = {
  strike:   { name: 'Strike',        type: 'atk', cost: 1, art: '⚔️', text: 'Deal 6 damage.',                 upText: 'Deal 9 damage.',                  dmg: 6,  upDmg: 9 },
  guard:    { name: 'Guard',         type: 'skl', cost: 1, art: '🛡️', text: 'Gain 5 Block.',                  upText: 'Gain 8 Block.',                   block: 5, upBlock: 8 },
  bash:     { name: 'Ember Bash',    type: 'atk', cost: 2, art: '🔨', text: 'Deal 8 damage. Apply 2 Vulnerable.', upText: 'Deal 10 damage. Apply 3 Vulnerable.', dmg: 8, upDmg: 10, vuln: 2, upVuln: 3 },
  cleave:   { name: 'Cleave',        type: 'atk', cost: 1, art: '🪓', text: 'Deal 4 damage to ALL enemies.',  upText: 'Deal 7 damage to ALL enemies.',   dmg: 4,  upDmg: 7, all: true },
  twin:     { name: 'Twin Fang',     type: 'atk', cost: 1, art: '🗡️', text: 'Deal 4 damage twice.',           upText: 'Deal 6 damage twice.',            dmg: 4,  upDmg: 6, hits: 2 },
  heavy:    { name: 'Avalanche',     type: 'atk', cost: 2, art: '🏔️', text: 'Deal 14 damage.',                upText: 'Deal 19 damage.',                 dmg: 14, upDmg: 19 },
  shrug:    { name: 'Shrug It Off',  type: 'skl', cost: 1, art: '🧱', text: 'Gain 8 Block. Draw 1 card.',     upText: 'Gain 11 Block. Draw 1 card.',     block: 8, upBlock: 11, draw: 1 },
  insight:  { name: 'Battle Insight',type: 'skl', cost: 0, art: '👁️', text: 'Draw 2 cards.',                  upText: 'Draw 3 cards.',                   draw: 2, upDraw: 3 },
  surge:    { name: 'Surge',         type: 'skl', cost: 0, art: '⚡', text: 'Gain 1 Energy.',                 upText: 'Gain 2 Energy.',                  energy: 1, upEnergy: 2 },
  trip:     { name: 'Trip',          type: 'skl', cost: 0, art: '🦵', text: 'Apply 2 Weak.',                  upText: 'Apply 3 Weak.',                   weak: 2, upWeak: 3 },
  drain:    { name: 'Soul Drain',    type: 'atk', cost: 1, art: '🩸', text: 'Deal 5 damage. Heal 3 HP.',      upText: 'Deal 7 damage. Heal 5 HP.',       dmg: 5, upDmg: 7, heal: 3, upHeal: 5 },
  whirl:    { name: 'Whirlwind',     type: 'atk', cost: 2, art: '🌪️', text: 'Deal 6 damage to ALL enemies. Draw 1.', upText: 'Deal 9 damage to ALL enemies. Draw 1.', dmg: 6, upDmg: 9, all: true, draw: 1 },
  fortify:  { name: 'Fortify',       type: 'skl', cost: 2, art: '🏰', text: 'Gain 14 Block.',                 upText: 'Gain 19 Block.',                  block: 14, upBlock: 19 },
  rage:     { name: 'Ember Rage',    type: 'pwr', cost: 1, art: '🔥', text: 'Gain 2 Strength.',               upText: 'Gain 3 Strength.',                str: 2, upStr: 3 },
  focus:    { name: 'Deep Focus',    type: 'pwr', cost: 1, art: '🧘', text: 'Draw 1 extra card each turn.',   upText: 'Draw 1 extra card each turn. Gain 1 Energy now.', drawPerTurn: 1, upEnergy: 1 },
  venom:    { name: 'Venom Edge',    type: 'atk', cost: 1, art: '☠️', text: 'Deal 3 damage. Apply 2 Vulnerable and 1 Weak.', upText: 'Deal 5 damage. Apply 3 Vulnerable and 2 Weak.', dmg: 3, upDmg: 5, vuln: 2, upVuln: 3, weak: 1, upWeak: 2 },
};

export const REWARD_POOL = ['bash', 'cleave', 'twin', 'heavy', 'shrug', 'insight', 'surge', 'trip', 'drain', 'whirl', 'fortify', 'rage', 'focus', 'venom'];

export function starterDeck() {
  return [
    { id: 'strike', up: false }, { id: 'strike', up: false }, { id: 'strike', up: false }, { id: 'strike', up: false },
    { id: 'guard', up: false }, { id: 'guard', up: false }, { id: 'guard', up: false }, { id: 'guard', up: false },
    { id: 'bash', up: false }, { id: 'insight', up: false },
  ];
}

export const RELICS = {
  emberheart: { name: 'Ember Heart',   art: '❤️‍🔥', text: 'Start each combat with 1 extra Energy on turn 1.' },
  ironhide:   { name: 'Ironhide Charm',art: '🐗',   text: 'Start each combat with 8 Block.' },
  goldtooth:  { name: 'Gold Tooth',    art: '🦷',   text: 'Gain 25% more gold from fights.' },
  whetstone:  { name: 'Whetstone',     art: '🪨',   text: 'Start each combat with 1 Strength.' },
  secondwind: { name: 'Second Wind',   art: '🌬️',   text: 'Heal 4 HP after each fight.' },
  bigpocket:  { name: 'Big Pocket',    art: '🎒',   text: 'Draw 1 extra card on turn 1 of each combat.' },
};

export const ENEMIES = {
  imp:     { name: 'Cinder Imp',   art: '👺', hp: [24, 30], moves: [['atk', 6], ['atk', 7], ['buff', 2]] },
  cultist: { name: 'Ash Cultist',  art: '🧟', hp: [28, 34], moves: [['atk', 5], ['debuff', 1], ['atk', 8]] },
  brute:   { name: 'Magma Brute',  art: '👹', hp: [40, 48], moves: [['atk', 9], ['def', 8], ['atk', 11]] },
  wraith:  { name: 'Smoke Wraith', art: '👻', hp: [26, 32], moves: [['atk', 7], ['atk', 7], ['debuff', 1]] },
  golem:   { name: 'Basalt Golem', art: '🗿', hp: [52, 60], moves: [['def', 12], ['atk', 12], ['atk', 10]] },
  elite1:  { name: 'Pyre Knight',  art: '♞', hp: [66, 74], moves: [['atk', 12], ['buff', 2], ['atk', 14], ['def', 10]], elite: true },
  elite2:  { name: 'Cinder Witch', art: '🧙‍♀️', hp: [58, 66], moves: [['debuff', 2], ['atk', 10], ['atk', 13]], elite: true },
  boss:    { name: 'The Emberfall King', art: '👑', hp: [112, 112], moves: [['atk', 12], ['buff', 2], ['atk', 15], ['def', 12], ['atk', 10]], boss: true },
};

export const EVENTS = [
  {
    title: 'A Shrine of Embers', art: '⛩️',
    text: 'An old shrine smoulders beside the path. Its coals still glow.',
    choices: [
      { label: 'Pray at the shrine', detail: 'Heal 12 HP', apply: (g) => { g.heal(12); return 'Warmth spreads through you. +12 HP.'; } },
      { label: 'Take the ember', detail: 'Gain a relic, lose 6 HP', apply: (g) => { g.hurt(6); const r = g.gainRelic(); return `The ember burns your palm. -6 HP. Gained relic: ${r}.`; } },
    ],
  },
  {
    title: 'A Wandering Peddler', art: '🧳',
    text: 'A peddler with a soot-blackened cart waves you over. "Cards! Potions! No refunds!"',
    choices: [
      { label: 'Buy a mystery card (40 gold)', detail: 'Add a random card to your deck', need: (g) => g.gold >= 40, apply: (g) => { g.gold -= 40; const c = g.addRandomCard(); return `You bought: ${c}.`; } },
      { label: 'Walk away', detail: 'Nothing happens', apply: () => 'You keep your gold and your dignity.' },
    ],
  },
  {
    title: 'The Collapsed Forge', art: '⚒️',
    text: 'A forge lies half-buried in ash. The anvil is still warm.',
    choices: [
      { label: 'Sharpen a card', detail: 'Upgrade a random card', apply: (g) => `Upgraded: ${g.upgradeRandom()}.` },
      { label: 'Melt down a card', detail: 'Remove a random Strike or Guard', apply: (g) => `Removed: ${g.removeBasic()}.` },
    ],
  },
];
