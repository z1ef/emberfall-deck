// Rendering: draws the Game state into the DOM. No rules live here —
// every click is forwarded to main.js, which calls the engine.

import { CARDS, RELICS } from './cards.js';

const $ = (id) => document.getElementById(id);
const NODE_ART = { fight: ['⚔️', 'Fight'], elite: ['💀', 'Elite'], rest: ['🔥', 'Rest'], shop: ['🛒', 'Shop'], event: ['❓', 'Event'], boss: ['👑', 'Boss'] };

export function cardHtml(inst, extra = '') {
  const d = CARDS[inst.id];
  const name = d.name + (inst.up ? '+' : '');
  const text = inst.up && d.upText ? d.upText : d.text;
  return `<div class="cost">${d.cost}</div><div class="cname">${name}</div><div class="ctype">${d.type === 'atk' ? 'Attack' : d.type === 'skl' ? 'Skill' : 'Power'}</div><div class="cart">${d.art}</div><div class="ctext">${text}</div>${extra}`;
}

export function renderAll(g, ui) {
  $('tb-hp').textContent = `${g.hp}/${g.maxHp}`;
  $('tb-gold').textContent = g.gold;
  $('tb-floor').textContent = g.floor || 1;
  $('tb-seed').textContent = g.seed;
  $('deckinfo').textContent = `Deck: ${g.deck.length} cards`;
  $('relics').innerHTML = g.relics.map((r) => `<div class="relic" title="${RELICS[r].name}: ${RELICS[r].text}">${RELICS[r].art}</div>`).join('');

  for (const s of ['scr-map', 'scr-combat', 'scr-panel']) $(s).classList.remove('on');
  if (g.screen === 'map') { $('scr-map').classList.add('on'); renderMap(g, ui); }
  else if (g.screen === 'combat') { $('scr-combat').classList.add('on'); renderCombat(g, ui); }
  else { $('scr-panel').classList.add('on'); renderPanel(g, ui); }

  renderHand(g, ui);
  $('endturn').disabled = g.screen !== 'combat' || !g.combat || g.combat.over;
  const st = $('status');
  st.textContent = g.screen === 'combat' && g.combat
    ? `Turn ${g.combat.turn}. HP ${g.hp}. Energy ${g.combat.energy}. Hand: ${g.combat.hand.map((c) => CARDS[c.id].name).join(', ')}.`
    : `Screen: ${g.screen}. HP ${g.hp}. Gold ${g.gold}.`;
}

function renderMap(g, ui) {
  const wrap = $('mapwrap');
  wrap.querySelectorAll('.node').forEach((n) => n.remove());
  const svg = $('mapsvg');
  const W = wrap.clientWidth || 1100, H = wrap.clientHeight || 420;
  const avail = new Set(g.availableNodes().map((n) => n.id));
  // Floors run left -> right (start on the left, boss on the right):
  // a wide, short stage reads far better than a tall tower of rooms.
  const pos = (n) => ({ x: ((n.floor - 0.5) / 8) * W, y: n.x * H });
  let lines = '';
  for (const row of g.map) for (const n of row) {
    const p = pos(n);
    for (const t of n.next) {
      const q = pos(g.nodeById(t));
      const hot = n.id === g.at || (!g.at && n.floor === 1);
      lines += `<line x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}" stroke="${hot ? '#f2b33d' : '#5a3d63'}" stroke-width="${hot ? 3 : 2}" stroke-dasharray="6 5"/>`;
    }
  }
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = lines;
  for (const row of g.map) for (const n of row) {
    const p = pos(n);
    const el = document.createElement('div');
    el.className = 'node' + (n.type === 'boss' ? ' boss' : '') + (avail.has(n.id) ? ' avail' : '') + (n.done && n.id !== g.at ? ' done' : '');
    el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
    el.innerHTML = `${NODE_ART[n.type][0]}<div class="nlabel">${NODE_ART[n.type][1]}</div>`;
    if (avail.has(n.id)) el.addEventListener('click', () => ui.onNode(n.id));
    wrap.appendChild(el);
  }
}

function intentHtml(e) {
  if (!e.intent) return '';
  const { kind, val } = e.intent;
  if (kind === 'atk') return `<span class="intent">⚔️ Attack ${val}</span>`;
  if (kind === 'def') return `<span class="intent def">🛡️ Block ${val}</span>`;
  if (kind === 'buff') return `<span class="intent buff">💪 +${val} Strength</span>`;
  return `<span class="intent debuff">🌀 Weaken you</span>`;
}

function badgesHtml(block, vuln, weak, str) {
  let h = '';
  if (block > 0) h += `<span class="badge block">🛡️ ${block} Block</span>`;
  if (vuln > 0) h += `<span class="badge vuln">Vulnerable ${vuln}</span>`;
  if (weak > 0) h += `<span class="badge weak">Weak ${weak}</span>`;
  if (str > 0) h += `<span class="badge str">💪 +${str} Str</span>`;
  return h;
}

function renderCombat(g, ui) {
  const c = g.combat;
  $('hero-hpfill').style.width = (g.hp / g.maxHp * 100) + '%';
  $('hero-hptext').textContent = `${g.hp} / ${g.maxHp}`;
  $('hero-badges').innerHTML = badgesHtml(c.pBlock, c.pVuln, c.pWeak, c.pStr);
  const targeting = c.selected >= 0;
  $('enemies').innerHTML = c.enemies.map((e, i) => `
    <div class="enemy${targeting && e.hp > 0 ? ' targetable' : ''}" data-enemy="${i}" style="${e.hp <= 0 ? 'opacity:.25' : ''}">
      ${intentHtml(e)}
      <div class="sprite">${e.hp <= 0 ? '💨' : e.art}</div>
      <div class="nameplate">${e.name}${e.boss ? ' 👑' : e.elite ? ' 💀' : ''}</div>
      <div class="hpbar"><div class="hpfill" style="width:${e.hp / e.maxHp * 100}%"></div><div class="hptext">${e.hp} / ${e.maxHp}</div></div>
      <div class="badges">${badgesHtml(e.block, e.vuln, e.weak, e.str)}</div>
    </div>`).join('');
  document.querySelectorAll('[data-enemy]').forEach((el) => el.addEventListener('click', () => ui.onEnemy(Number(el.dataset.enemy))));
  $('log').innerHTML = g.log.slice(-3).map((l) => `<div>${l}</div>`).join('');
}

function renderHand(g, ui) {
  const c = g.combat;
  const pips = $('pips');
  if (g.screen !== 'combat' || !c) {
    pips.innerHTML = '';
    $('hand').innerHTML = '<div class="hint" style="align-self:center">Your hand appears in combat. Draw pile, discard and exhaust reset every fight.</div>';
    return;
  }
  pips.innerHTML = Array.from({ length: Math.max(c.maxEnergy, c.energy) }, (_, i) => `<div class="pip${i < c.energy ? ' on' : ''}"></div>`).join('');
  $('hand').innerHTML = c.hand.map((inst, i) => {
    const d = CARDS[inst.id];
    const ok = g.playable(inst);
    return `<div class="card ${d.type}${ok ? '' : ' unplayable'}${c.selected === i ? ' selected' : ''}" data-card="${i}">${cardHtml(inst, `<span class="key">${i + 1}</span>`)}</div>`;
  }).join('') || '<div class="hint" style="align-self:center">No cards in hand — end your turn.</div>';
  document.querySelectorAll('[data-card]').forEach((el) => el.addEventListener('click', () => ui.onCard(Number(el.dataset.card))));
}

function renderPanel(g, ui) {
  const p = $('panel');
  const deckCounts = () => {
    const m = new Map();
    for (const c of g.deck) { const k = CARDS[c.id].name + (c.up ? '+' : ''); m.set(k, (m.get(k) || 0) + 1); }
    return [...m.entries()].sort().map(([k, v]) => `${v}× ${k}`).join(' · ');
  };
  if (g.screen === 'deck') {
    p.innerHTML = `<h2 class="screen-title center">Your deck (${g.deck.length} cards)</h2><p class="center" style="font-size:16px;line-height:1.7">${deckCounts()}</p><div class="center"><button class="act" id="p-back">Back</button></div>`;
    $('p-back').addEventListener('click', () => ui.onBack());
    return;
  }
  if (g.screen === 'reward') {
    const r = g.pending;
    p.innerHTML = `<h2 class="screen-title center">Victory! +${r.gold} gold${r.relic ? ` · Relic: ${r.relic}` : ''}</h2>
      <p class="center hint">Choose a card to add to your deck — or skip to keep it lean.</p>
      <div class="choices">${r.cards.map((inst, i) => `<div class="card ${CARDS[inst.id].type}" data-reward="${i}">${cardHtml(inst)}</div>`).join('')}</div>
      <div class="center" style="margin-top:16px"><button class="ghost" id="p-skip">Skip card</button></div>`;
    document.querySelectorAll('[data-reward]').forEach((el) => el.addEventListener('click', () => ui.onReward(Number(el.dataset.reward))));
    $('p-skip').addEventListener('click', () => ui.onReward(-1));
    return;
  }
  if (g.screen === 'shop') {
    const s = g.pending;
    p.innerHTML = `<h2 class="screen-title center">🛒 The Ember Shop — you have ${g.gold} gold</h2>
      <div class="shoprow">${s.cards.map((it, i) => `<div class="card ${CARDS[it.id].type}${it.sold || g.gold < it.price ? ' unplayable' : ''}" data-buy="${i}">${cardHtml(it, `<span class="price">${it.sold ? 'SOLD' : it.price + 'g'}</span>`)}</div>`).join('')}</div>
      <div class="choices" style="margin-top:26px">
        ${s.relic ? `<button class="ghost" id="p-relic" ${s.relic.sold || g.gold < s.relic.price ? 'disabled' : ''}>${RELICS[s.relic.id].art} ${RELICS[s.relic.id].name} — ${s.relic.sold ? 'SOLD' : s.relic.price + 'g'}<br><small>${RELICS[s.relic.id].text}</small></button>` : ''}
        <button class="ghost" id="p-heal" ${g.gold < s.healPrice ? 'disabled' : ''}>❤️ Heal 20 HP — ${s.healPrice}g</button>
        <button class="ghost" id="p-remove" ${g.gold < s.removePrice ? 'disabled' : ''}>✂️ Remove a basic card — ${s.removePrice}g</button>
      </div>
      <div class="center" style="margin-top:16px"><button class="act" id="p-leave">Leave shop</button></div>`;
    document.querySelectorAll('[data-buy]').forEach((el) => el.addEventListener('click', () => ui.onBuyCard(Number(el.dataset.buy))));
    if (s.relic) $('p-relic').addEventListener('click', () => ui.onBuyRelic());
    $('p-heal').addEventListener('click', () => ui.onBuyHeal());
    $('p-remove').addEventListener('click', () => ui.onBuyRemove());
    $('p-leave').addEventListener('click', () => ui.onLeaveShop());
    return;
  }
  if (g.screen === 'rest') {
    p.innerHTML = `<div class="big">🔥</div><h2 class="screen-title center">Rest at the ember campfire</h2>
      <p class="center hint">The fire is warm. Choose one:</p>
      <div class="choices">
        <button class="act" id="p-restheal">Rest — heal ${Math.floor(g.maxHp * 0.3)} HP</button>
        <button class="ghost" id="p-restup">Sharpen — upgrade a random card</button>
      </div>`;
    $('p-restheal').addEventListener('click', () => ui.onRestHeal());
    $('p-restup').addEventListener('click', () => ui.onRestUpgrade());
    return;
  }
  if (g.screen === 'event') {
    const ev = g.pending;
    p.innerHTML = `<div class="big">${ev.art}</div><h2 class="screen-title center">${ev.title}</h2><p class="center" style="font-size:16px">${ev.text}</p>
      <div class="choices">${ev.choices.map((ch, i) => `<button class="ghost" data-ev="${i}" ${ch.need && !ch.need(g) ? 'disabled' : ''}>${ch.label}<br><small>${ch.detail}</small></button>`).join('')}</div>`;
    document.querySelectorAll('[data-ev]').forEach((el) => el.addEventListener('click', () => ui.onEvent(Number(el.dataset.ev))));
    return;
  }
  if (g.screen === 'event-result') {
    p.innerHTML = `<h2 class="screen-title center">${g.pending.title}</h2><p class="center" style="font-size:17px">${g.pending.eventResult}</p><div class="center"><button class="act" id="p-evleave">Continue</button></div>`;
    $('p-evleave').addEventListener('click', () => ui.onLeaveEvent());
    return;
  }
  if (g.screen === 'victory') {
    p.innerHTML = `<div class="big">🏆</div><h2 class="screen-title center">The Emberfall King has fallen!</h2>
      <p class="center" style="font-size:17px">You climbed all 8 floors and claimed the crown of cinders. Run complete!</p>
      <div class="stats"><span>Fights<br><b>${g.stats.fights}</b></span><span>Kills<br><b>${g.stats.kills}</b></span><span>Cards played<br><b>${g.stats.cardsPlayed}</b></span><span>Damage dealt<br><b>${g.stats.damageDealt}</b></span><span>Gold earned<br><b>${g.stats.goldEarned}</b></span><span>HP left<br><b>${g.hp}</b></span></div>
      <p class="center hint">Deck (${g.deck.length}): ${deckCounts()}</p>
      <div class="center"><button class="act" id="p-again">New run (new seed)</button></div>`;
    $('p-again').addEventListener('click', () => ui.onRestart());
    return;
  }
  if (g.screen === 'defeat') {
    p.innerHTML = `<div class="big">💀</div><h2 class="screen-title center">You fell on floor ${g.floor}</h2>
      <p class="center" style="font-size:17px">The Emberfall claims another knight. The deck reshuffles; the mountain remains.</p>
      <div class="stats"><span>Fights<br><b>${g.stats.fights}</b></span><span>Kills<br><b>${g.stats.kills}</b></span><span>Cards played<br><b>${g.stats.cardsPlayed}</b></span><span>Damage dealt<br><b>${g.stats.damageDealt}</b></span></div>
      <div class="center"><button class="act" id="p-again">Try again (new seed)</button></div>`;
    $('p-again').addEventListener('click', () => ui.onRestart());
    return;
  }
  p.innerHTML = '<p class="center">…</p>';
}
