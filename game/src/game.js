// Emberfall Deck — run state and rules. Pure logic: no DOM here.
// render.js draws whatever this state says; main.js wires input.

import { CARDS, REWARD_POOL, RELICS, ENEMIES, EVENTS, starterDeck } from './cards.js';

export const FLOORS = 8;

export class Game {
  constructor(rng, seed) {
    this.rng = rng;
    this.seed = seed;
    this.maxHp = 70;
    this.hp = 70;
    this.gold = 50;
    this.deck = starterDeck();
    this.relics = [];
    this.floor = 0;              // index into map rows; 0 = not started
    this.map = this.buildMap();
    this.at = null;              // current node id
    this.screen = 'map';         // map | combat | reward | shop | rest | event | victory | defeat | deck
    this.stats = { fights: 0, kills: 0, cardsPlayed: 0, goldEarned: 0, damageDealt: 0 };
    this.combat = null;
    this.pending = null;         // reward/shop/event payload
    this.log = [];
  }

  // ---------- map ----------
  buildMap() {
    const rng = this.rng;
    const rows = [];
    for (let f = 1; f <= FLOORS; f++) {
      if (f === FLOORS) { rows.push([{ id: `f${f}n0`, floor: f, type: 'boss', x: 0.5, next: [] }]); continue; }
      const n = f === 1 ? 2 : rng.range(2, 3);
      const row = [];
      for (let i = 0; i < n; i++) {
        let type = 'fight';
        const r = rng.next();
        if (f === 1) { row.push({ id: `f${f}n${i}`, floor: f, type, x: (i + 1) / (n + 1), next: [] }); continue; }
        if (f >= 3 && r < 0.18) type = 'elite';
        else if (r < 0.33) type = 'rest';
        else if (r < 0.46) type = 'shop';
        else if (r < 0.60) type = 'event';
        row.push({ id: `f${f}n${i}`, floor: f, type, x: (i + 1) / (n + 1), next: [] });
      }
      rows.push(row);
    }
    // guarantee at least one rest and one shop before the boss
    rows[3][0].type = 'rest';
    rows[5][rows[5].length - 1].type = 'shop';
    // link each node to 1-2 nodes on the next floor
    for (let f = 0; f < rows.length - 1; f++) {
      for (const node of rows[f]) {
        const targets = rows[f + 1].slice().sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
        node.next.push(targets[0].id);
        if (targets[1] && this.rng.chance(0.55)) node.next.push(targets[1].id);
      }
      // every node on the next floor must be reachable
      for (const t of rows[f + 1]) {
        if (!rows[f].some((n) => n.next.includes(t.id))) {
          const src = rows[f].slice().sort((a, b) => Math.abs(a.x - t.x) - Math.abs(b.x - t.x))[0];
          src.next.push(t.id);
        }
      }
    }
    return rows;
  }

  nodeById(id) { return this.map.flat().find((n) => n.id === id); }

  availableNodes() {
    if (!this.at) return this.map[0];
    return this.nodeById(this.at).next.map((id) => this.nodeById(id));
  }

  enterNode(id) {
    const node = this.nodeById(id);
    this.at = id;
    this.floor = node.floor;
    node.done = true;
    if (node.type === 'fight' || node.type === 'elite' || node.type === 'boss') this.startCombat(node.type);
    else if (node.type === 'rest') { this.screen = 'rest'; }
    else if (node.type === 'shop') this.openShop();
    else if (node.type === 'event') { this.pending = this.rng.pick(EVENTS); this.screen = 'event'; }
  }

  // ---------- helpers used by events ----------
  heal(n) { this.hp = Math.min(this.maxHp, this.hp + n); }
  hurt(n) { this.hp -= n; if (this.hp <= 0) { this.hp = 0; this.screen = 'defeat'; } }
  gainRelic() {
    const pool = Object.keys(RELICS).filter((r) => !this.relics.includes(r));
    if (!pool.length) { this.gold += 40; return '40 gold (no relics left)'; }
    const r = this.rng.pick(pool);
    this.relics.push(r);
    return RELICS[r].name;
  }
  addRandomCard() {
    const id = this.rng.pick(REWARD_POOL);
    this.deck.push({ id, up: false });
    return CARDS[id].name;
  }
  upgradeRandom() {
    const pool = this.deck.filter((c) => !c.up);
    if (!pool.length) return 'nothing (all upgraded)';
    const c = this.rng.pick(pool);
    c.up = true;
    return CARDS[c.id].name + '+';
  }
  removeBasic() {
    const i = this.deck.findIndex((c) => c.id === 'strike' || c.id === 'guard');
    if (i < 0) return 'nothing';
    const [c] = this.deck.splice(i, 1);
    return CARDS[c.id].name;
  }

  // ---------- combat ----------
  startCombat(kind) {
    const rng = this.rng;
    const scale = 1 + (this.floor - 1) * 0.06;
    let specs;
    if (kind === 'boss') specs = ['boss'];
    else if (kind === 'elite') specs = [rng.pick(['elite1', 'elite2'])];
    else {
      const pool = this.floor <= 2 ? ['imp', 'cultist'] : this.floor <= 5 ? ['imp', 'cultist', 'brute', 'wraith'] : ['brute', 'wraith', 'golem', 'cultist'];
      specs = rng.chance(0.35) && this.floor >= 3 ? [rng.pick(pool), rng.pick(pool)] : [rng.pick(pool)];
    }
    const enemies = specs.map((id) => {
      const e = ENEMIES[id];
      const hp = Math.round(rng.range(e.hp[0], e.hp[1]) * scale);
      return { id, name: e.name, art: e.art, hp, maxHp: hp, block: 0, vuln: 0, weak: 0, str: 0, moveIdx: rng.int(e.moves.length), intent: null, elite: !!e.elite, boss: !!e.boss };
    });
    this.combat = {
      kind, enemies,
      drawPile: rng.shuffle(this.deck.map((c) => ({ ...c }))),
      hand: [], discard: [], exhaust: [],
      energy: 3, maxEnergy: 3, turn: 0,
      pBlock: 0, pVuln: 0, pWeak: 0, pStr: 0, drawPerTurn: 5,
      selected: -1, over: false,
    };
    if (this.relics.includes('ironhide')) this.combat.pBlock = 8;
    if (this.relics.includes('whetstone')) this.combat.pStr = 1;
    this.screen = 'combat';
    this.stats.fights++;
    this.beginTurn(true);
    this.say(`<b>${enemies.map((e) => e.name).join(' and ')}</b> blocks your path!`);
  }

  say(html) { this.log.push(html); if (this.log.length > 40) this.log.shift(); }

  rollIntents() {
    for (const e of this.combat.enemies) {
      if (e.hp <= 0) { e.intent = null; continue; }
      const moves = ENEMIES[e.id].moves;
      e.moveIdx = (e.moveIdx + 1) % moves.length;
      const [kind, val] = moves[e.moveIdx];
      e.intent = { kind, val: kind === 'atk' ? val + e.str : val };
    }
  }

  drawCards(n) {
    const c = this.combat;
    for (let i = 0; i < n; i++) {
      if (!c.drawPile.length) {
        if (!c.discard.length) return;
        c.drawPile = this.rng.shuffle(c.discard);
        c.discard = [];
      }
      c.hand.push(c.drawPile.pop());
    }
  }

  beginTurn(first = false) {
    const c = this.combat;
    c.turn++;
    c.pBlock = first ? c.pBlock : 0;
    c.energy = c.maxEnergy + (first && this.relics.includes('emberheart') ? 1 : 0);
    this.drawCards(c.drawPerTurn + (first && this.relics.includes('bigpocket') ? 1 : 0));
    this.rollIntents();
    c.selected = -1;
  }

  cardDef(inst) { return CARDS[inst.id]; }
  cardVal(inst, key, upKey) { const d = CARDS[inst.id]; return inst.up && d[upKey] !== undefined ? d[upKey] : d[key]; }
  needsTarget(inst) { const d = CARDS[inst.id]; return (d.dmg !== undefined && !d.all) || d.vuln !== undefined || d.weak !== undefined; }
  playable(inst) { return this.combat && !this.combat.over && CARDS[inst.id].cost <= this.combat.energy; }

  playCard(handIdx, targetIdx = 0) {
    const c = this.combat;
    const inst = c.hand[handIdx];
    if (!inst || !this.playable(inst)) return false;
    const d = CARDS[inst.id];
    c.energy -= d.cost;
    c.hand.splice(handIdx, 1);
    this.stats.cardsPlayed++;
    const alive = c.enemies.filter((e) => e.hp > 0);
    const target = c.enemies[targetIdx] && c.enemies[targetIdx].hp > 0 ? c.enemies[targetIdx] : alive[0];

    if (d.dmg !== undefined) {
      const hits = d.hits || 1;
      const targets = d.all ? alive : [target];
      for (const t of targets) {
        for (let h = 0; h < hits; h++) this.dealDamage(t, this.cardVal(inst, 'dmg', 'upDmg') + c.pStr);
      }
    }
    if (d.vuln !== undefined && target) { target.vuln += this.cardVal(inst, 'vuln', 'upVuln'); this.say(`${target.name} is <b>Vulnerable</b>.`); }
    if (d.weak !== undefined && target) { target.weak += this.cardVal(inst, 'weak', 'upWeak'); this.say(`${target.name} is <b>Weakened</b>.`); }
    if (d.block !== undefined) { c.pBlock += this.cardVal(inst, 'block', 'upBlock'); this.say(`You gain <b>${this.cardVal(inst, 'block', 'upBlock')} Block</b>.`); }
    if (d.draw !== undefined) this.drawCards(this.cardVal(inst, 'draw', 'upDraw'));
    if (d.energy !== undefined) c.energy += this.cardVal(inst, 'energy', 'upEnergy');
    if (d.heal !== undefined) { const h = this.cardVal(inst, 'heal', 'upHeal'); this.heal(h); this.say(`You heal <b>${h} HP</b>.`); }
    if (d.str !== undefined) { c.pStr += this.cardVal(inst, 'str', 'upStr'); this.say(`You gain <b>${this.cardVal(inst, 'str', 'upStr')} Strength</b>.`); }
    if (d.drawPerTurn !== undefined) { c.drawPerTurn += d.drawPerTurn; this.say('You will draw <b>1 extra card</b> each turn.'); }

    if (d.type === 'pwr') c.exhaust.push(inst); else c.discard.push(inst);
    c.selected = -1;
    this.checkCombatEnd();
    return true;
  }

  dealDamage(enemy, raw) {
    let dmg = raw;
    if (this.combat.pWeak > 0) dmg = Math.floor(dmg * 0.75);
    if (enemy.vuln > 0) dmg = Math.floor(dmg * 1.5);
    const blocked = Math.min(enemy.block, dmg);
    enemy.block -= blocked;
    const dealt = dmg - blocked;
    enemy.hp -= dealt;
    this.stats.damageDealt += dealt;
    this.say(`You hit <b>${enemy.name}</b> for <b>${dealt}</b>${blocked ? ` (${blocked} blocked)` : ''}.`);
    if (enemy.hp <= 0) { enemy.hp = 0; this.stats.kills++; this.say(`<b>${enemy.name}</b> crumbles to ash!`); }
  }

  enemyPhase() {
    const c = this.combat;
    for (const e of c.enemies) {
      if (e.hp <= 0 || !e.intent) continue;
      const { kind, val } = e.intent;
      if (kind === 'atk') {
        let dmg = val + e.str;
        if (e.weak > 0) dmg = Math.floor(dmg * 0.75);
        if (c.pVuln > 0) dmg = Math.floor(dmg * 1.5);
        const blocked = Math.min(c.pBlock, dmg);
        c.pBlock -= blocked;
        const dealt = dmg - blocked;
        this.hp -= dealt;
        this.say(`<b>${e.name}</b> attacks for <b>${dealt}</b>${blocked ? ` (${blocked} blocked)` : ''}.`);
      } else if (kind === 'def') { e.block += val; this.say(`<b>${e.name}</b> gains <b>${val} Block</b>.`); }
      else if (kind === 'buff') { e.str += val; this.say(`<b>${e.name}</b> gains <b>${val} Strength</b>.`); }
      else if (kind === 'debuff') { c.pWeak += val; this.say(`<b>${e.name}</b> weakens you (${val} Weak).`); }
      if (e.vuln > 0) e.vuln--;
      if (e.weak > 0) e.weak--;
    }
    if (c.pVuln > 0) c.pVuln--;
    if (c.pWeak > 0) c.pWeak--;
    if (this.hp <= 0) { this.hp = 0; c.over = true; this.screen = 'defeat'; return; }
    c.discard.push(...c.hand);
    c.hand = [];
    this.beginTurn();
  }

  checkCombatEnd() {
    const c = this.combat;
    if (!c.enemies.every((e) => e.hp <= 0)) return;
    c.over = true;
    let gold = c.kind === 'boss' ? 100 : c.kind === 'elite' ? this.rng.range(30, 45) : this.rng.range(12, 24);
    if (this.relics.includes('goldtooth')) gold = Math.floor(gold * 1.25);
    this.gold += gold;
    this.stats.goldEarned += gold;
    if (this.relics.includes('secondwind')) this.heal(4);
    if (c.kind === 'boss') { this.screen = 'victory'; this.pending = { gold }; return; }
    const cards = this.rng.shuffle(REWARD_POOL).slice(0, 3).map((id) => ({ id, up: false }));
    this.pending = { gold, cards, relic: c.kind === 'elite' ? this.gainRelic() : null, kind: c.kind };
    this.screen = 'reward';
  }

  takeReward(idx) {
    if (idx >= 0 && this.pending.cards[idx]) this.deck.push(this.pending.cards[idx]);
    this.pending = null;
    this.combat = null;
    this.screen = 'map';
  }

  // ---------- shop / rest ----------
  openShop() {
    const rng = this.rng;
    const cards = rng.shuffle(REWARD_POOL).slice(0, 3).map((id) => ({ id, up: rng.chance(0.25), price: rng.range(45, 75), sold: false }));
    const relicPool = Object.keys(RELICS).filter((r) => !this.relics.includes(r));
    this.pending = {
      cards,
      relic: relicPool.length ? { id: rng.pick(relicPool), price: 150, sold: false } : null,
      healPrice: 40, removePrice: 60,
    };
    this.screen = 'shop';
  }

  buyCard(i) {
    const it = this.pending.cards[i];
    if (!it || it.sold || this.gold < it.price) return false;
    this.gold -= it.price; it.sold = true;
    this.deck.push({ id: it.id, up: it.up });
    return true;
  }
  buyRelic() {
    const r = this.pending.relic;
    if (!r || r.sold || this.gold < r.price) return false;
    this.gold -= r.price; r.sold = true;
    this.relics.push(r.id);
    return true;
  }
  buyHeal() { if (this.gold < this.pending.healPrice) return false; this.gold -= this.pending.healPrice; this.heal(20); return true; }
  buyRemove() {
    if (this.gold < this.pending.removePrice) return false;
    const before = this.deck.length;
    this.removeBasic();
    if (this.deck.length === before) return false;
    this.gold -= this.pending.removePrice;
    return true;
  }
  leaveShop() { this.pending = null; this.screen = 'map'; }

  restHeal() { this.heal(Math.floor(this.maxHp * 0.3)); this.screen = 'map'; }
  restUpgrade() { this.upgradeRandom(); this.screen = 'map'; }

  resolveEvent(i) {
    const ev = this.pending;
    let choice = ev.choices[i];
    // If the picked choice's requirement is unmet (the UI disables it,
    // but never trust a caller), fall back to the first choice that is.
    if (!choice || (choice.need && !choice.need(this))) {
      choice = ev.choices.find((c) => !c.need || c.need(this)) || ev.choices[0];
    }
    const result = choice.apply(this);
    this.pending = { eventResult: result, title: ev.title };
    if (this.screen !== 'defeat') this.screen = 'event-result';
    return result;
  }
  leaveEvent() { this.pending = null; if (this.screen !== 'defeat') this.screen = 'map'; }

  // ---------- screenshot staging ----------
  stageShot(kind) {
    if (kind === 'map') { this.enterNode(this.map[0][0].id); if (this.screen === 'combat') { this.takeReward(-1); } this.screen = 'map'; }
    else if (kind === 'combat') {
      this.enterNode(this.map[0][0].id);
      if (this.screen !== 'combat') this.startCombat('fight');
      // show a mid-fight state: some block, a vulnerable enemy about to
      // attack, and a hand that shows off the card types
      this.combat.pBlock = 8;
      this.combat.enemies[0].vuln = 2;
      this.combat.enemies[0].hp = Math.max(6, this.combat.enemies[0].hp - 12);
      this.combat.enemies[0].intent = { kind: 'atk', val: 7 };
      this.combat.hand = [
        { id: 'strike', up: false }, { id: 'bash', up: false }, { id: 'cleave', up: true },
        { id: 'guard', up: false }, { id: 'insight', up: false },
      ];
      this.say('You hit <b>' + this.combat.enemies[0].name + '</b> for <b>9</b>. It is <b>Vulnerable</b>.');
    } else if (kind === 'reward') {
      this.enterNode(this.map[0][0].id);
      if (this.screen !== 'combat') this.startCombat('elite');
      for (const e of this.combat.enemies) e.hp = 0;
      this.checkCombatEnd();
    } else if (kind === 'victory') {
      this.enterNode(this.map[FLOORS - 1][0].id);
      for (const e of this.combat.enemies) e.hp = 0;
      this.stats.kills = 11; this.stats.fights = 9; this.stats.cardsPlayed = 64; this.stats.goldEarned = 212; this.stats.damageDealt = 480;
      this.checkCombatEnd();
    }
  }
}
