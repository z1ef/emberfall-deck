// Emberfall Deck — input wiring. Mouse: click rooms, cards, enemies.
// Keyboard: 1-9 play/select a card, E ends the turn, D views the deck.

import { makeRng, seedFromUrl } from './rng.js';
import { Game } from './game.js';
import { renderAll } from './render.js';

const seed = seedFromUrl();
const g = new Game(makeRng(seed), seed);

const shot = new URLSearchParams(location.search).get('shot');
if (shot) g.stageShot(shot);

function refresh() { renderAll(g, ui); }

const ui = {
  onNode(id) { g.enterNode(id); refresh(); },
  onCard(i) {
    const c = g.combat;
    if (!c || g.screen !== 'combat') return;
    const inst = c.hand[i];
    if (!inst || !g.playable(inst)) return;
    if (g.needsTarget(inst) && c.enemies.filter((e) => e.hp > 0).length > 1) {
      c.selected = c.selected === i ? -1 : i;
      g.say('Choose a target for the glowing card.');
      refresh();
      return;
    }
    g.playCard(i, 0);
    refresh();
  },
  onEnemy(i) {
    const c = g.combat;
    if (!c || c.selected < 0) return;
    g.playCard(c.selected, i);
    refresh();
  },
  onReward(i) { g.takeReward(i); refresh(); },
  onBuyCard(i) { g.buyCard(i); refresh(); },
  onBuyRelic() { g.buyRelic(); refresh(); },
  onBuyHeal() { g.buyHeal(); refresh(); },
  onBuyRemove() { g.buyRemove(); refresh(); },
  onLeaveShop() { g.leaveShop(); refresh(); },
  onRestHeal() { g.restHeal(); refresh(); },
  onRestUpgrade() { g.restUpgrade(); refresh(); },
  onEvent(i) { g.resolveEvent(i); refresh(); },
  onLeaveEvent() { g.leaveEvent(); refresh(); },
  onBack() { g.screen = g.combat ? 'combat' : 'map'; refresh(); },
  onRestart() {
    const next = seed + 1 + Math.floor(performance.now() % 997);
    location.search = `?seed=${next}`;
  },
};

document.getElementById('endturn').addEventListener('click', () => {
  if (g.screen === 'combat' && g.combat && !g.combat.over) { g.enemyPhase(); refresh(); }
});
document.getElementById('viewdeck').addEventListener('click', () => {
  if (g.screen !== 'deck') { g.screen = 'deck'; refresh(); }
});

window.addEventListener('keydown', (ev) => {
  if (ev.key >= '1' && ev.key <= '9') { ui.onCard(Number(ev.key) - 1); return; }
  const k = ev.key.toLowerCase();
  if (k === 'e' && g.screen === 'combat' && g.combat && !g.combat.over) { g.enemyPhase(); refresh(); }
  else if (k === 'd') { g.screen = g.screen === 'deck' ? (g.combat ? 'combat' : 'map') : 'deck'; refresh(); }
  else if (k === 'escape' && g.combat) { g.combat.selected = -1; refresh(); }
});

window.addEventListener('resize', refresh);
refresh();
