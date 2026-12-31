'use strict';
// Headless smoke test for the real-time version: browser stubs + data validation + gameplay.
const fs = require('fs');
const path = require('path');

const ctxHandler = {
  get(target, prop) {
    if (prop === 'measureText') return () => ({ width: 10 });
    if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => ({ addColorStop() {} });
    if (prop in target) return target[prop];
    return () => undefined;
  },
  set(target, prop, value) { target[prop] = value; return true; },
};
function fakeCanvas() {
  return { width: 0, height: 0, style: {}, getContext: () => new Proxy({}, ctxHandler) };
}
const elements = {};
for (const id of ['game', 'hud-level', 'hud-hp', 'hud-mp', 'hud-souls', 'hud-items']) {
  elements[id] = id === 'game' ? fakeCanvas() : { textContent: '' };
}
global.window = global;
global.document = {
  getElementById: (id) => elements[id] || null,
  createElement: () => fakeCanvas(),
};
global.localStorage = {
  store: {},
  getItem(k) { return Object.prototype.hasOwnProperty.call(this.store, k) ? this.store[k] : null; },
  setItem(k, v) { this.store[k] = String(v); },
  removeItem(k) { delete this.store[k]; },
};
global.addEventListener = () => {};
global.requestAnimationFrame = () => 0;

const root = path.join(__dirname, '..');
eval(fs.readFileSync(path.join(root, 'js', 'data.js'), 'utf8'));
eval(fs.readFileSync(path.join(root, 'js', 'art.js'), 'utf8'));
eval(fs.readFileSync(path.join(root, 'js', 'characters.js'), 'utf8'));
eval(fs.readFileSync(path.join(root, 'js', 'game.js'), 'utf8'));

const D = window.PEPEL_DATA;
const P = window.PEPEL;
const G = P.G;

let passed = 0, failed = 0;
function check(name, cond) {
  if (cond) { passed++; console.log('ok   -', name); }
  else { failed++; console.log('FAIL -', name); }
}
function key(k) {
  P.onKeyDown({ key: k, repeat: false, preventDefault() {} });
  P.onKeyUp({ key: k });
}
function hold(k) { P.onKeyDown({ key: k, repeat: false, preventDefault() {} }); }
function release(k) { P.onKeyUp({ key: k }); }
function tick(seconds, step = 0.016) {
  let t = 0;
  while (t < seconds) { P.update(step); P.render(); t += step; }
}
function resetWorld() {
  P.parseMap();
  G.lastFountain = null;
  P.setupFountains();
  P.spawnProps();
  P.spawnEnemies();
  P.spawnChests();
  G.projectiles = [];
  G.floats = [];
  G.drop = null;
  G.mode = 'explore';
  G.menu = null;
  G.abilities = { dash: false, hammer: false };
  G.brokenRocks = [];
  G.bossDefeated = false;
  G.player.x = 20 * 16;
  G.player.y = 24 * 16;
  G.player.fx = 0;
  G.player.fy = 1;
  G.player.dashTime = 0;
  G.player.iframe = 0;
  G.player.attackAnim = 0;
  G.player.spinAnim = 0;
  for (const k of Object.keys(G.cd)) G.cd[k] = 0;
  G.hero.hp = G.hero.maxHp;
  G.hero.mp = G.hero.maxMp;
  G.hero.inventory = [
    { id: 'elixir', count: 2 }, { id: 'ether', count: 1 }, { id: 'rusty', equipped: true },
    null, null, null, null, null, null, null, null, null, null,
  ];
  G.visited = new Set();
  G.invCursor = 0;
}
function countOf(id) {
  const s = G.hero.inventory.find((sl) => sl && sl.id === id);
  return s ? (s.count || 1) : 0;
}
function mapChar(x, y) {
  return D.MAP_RAW[y].replace(/ /g, '')[x];
}

// ---------- data validation ----------
for (const [name, s] of Object.entries(D.sprites)) {
  check(`sprite ${name}: 16x16`, s.h === 16 && s.w === 16 && s.rows.every((r) => r.length === 16));
  const unknown = [...new Set(s.rows.join('').split(''))].filter((c) => !(c in D.PAL));
  check(`sprite ${name}: палитра полная`, unknown.length === 0);
}
check('map: 30 rows', D.MAP_RAW.length === 30);
check('map: 40 cols each', D.MAP_RAW.every((r) => r.replace(/ /g, '').length === 40));
const allowed = new Set(['.', ',', '#', '%', 'T', '~', '_', '=', 'S', 'F', '1', '2', '3']);
const mapChars = new Set(D.MAP_RAW.join('').replace(/ /g, '').split(''));
check('map: only known chars', [...mapChars].every((c) => allowed.has(c)));
check('map: one S and three F', D.MAP_RAW.join('').split('S').length - 1 === 1 && D.MAP_RAW.join('').split('F').length - 1 === 3);
check('map: cracked rock at castle door', mapChar(20, 6) === '%');
check('map: gap on the bridge', mapChar(33, 20) === '_' && mapChar(34, 20) === '_');
check('chests: 7, on walkable tiles', D.CHESTS.length === 7 && D.CHESTS.every((c) => mapChar(c.x, c.y) === '.'));
check('extra enemies on walkable tiles', D.EXTRA_ENEMIES.every((e) => ['.', '='].includes(mapChar(e.x, e.y))));
check('props: wall props on walls, rest on floor', D.PROPS.every((p) => ['torch', 'banner', 'chain'].includes(p.type) ? mapChar(p.x, p.y) === '#' : ['.', '=', '1', '2', '3', '4', '5', '6'].includes(mapChar(p.x, p.y))));
check('props: at least 40 decorations', D.PROPS.length >= 40);
check('building footprints walkable', D.PROPS.filter((p) => p.w && p.w > 1).every((p) => {
  for (let yy = 0; yy < (p.h || 1); yy++) {
    for (let xx = 0; xx < p.w; xx++) {
      if (!['.', '='].includes(mapChar(p.x + xx, p.y + yy))) return false;
    }
  }
  return true;
}));
check('weapon rarities assigned', D.ITEM_DEFS.rusty.rarity === 'common' && D.ITEM_DEFS.blade.rarity === 'rare' && D.ITEM_DEFS.axe.rarity === 'epic');
check('rarity names and colors', D.RARITIES.common.name === 'Обычное' && D.RARITIES.rare.name === 'Редкое' && D.RARITIES.epic.name === 'Эпическое' && !!D.RARITIES.epic.color);

// ---------- title -> new game ----------
check('start: title', G.mode === 'title');
P.render();
key('Enter');
check('new game: explore', G.mode === 'explore');
check('new game: no abilities', !G.abilities.dash && !G.abilities.hammer);
check('new game: 18 enemies, 7 chests', G.enemies.length === 18 && G.chests.length === 7);
check('slime enemy present', G.enemies.some((e) => e.def.key === 'slime'));
check('bat enemy present', G.enemies.some((e) => e.def.key === 'bat'));
check('golem enemy present', G.enemies.some((e) => e.def.key === 'golem'));
tick(0.2);
check('minimap: visited fog fills', G.visited.size > 0);

// ---------- real-time basic attack ----------
resetWorld();
G.hero.souls = 0;
const w = G.enemies.find((e) => e.code === '1');
G.player.x = w.x - 20;
G.player.y = w.y;
G.player.fx = 1;
G.player.fy = 0;
let guard = 0;
while (G.enemies.includes(w) && guard++ < 20) {
  G.cd.attack = 0;
  key(' ');
  tick(0.4);
}
check('wretch slain in real-time', !G.enemies.includes(w));
check('souls +10', G.hero.souls === 10);

// ---------- enemies fight back ----------
resetWorld();
const w2 = G.enemies.find((e) => e.code === '1');
G.player.x = w2.x - 14;
G.player.y = w2.y;
const hp0 = G.hero.hp;
tick(3);
check('enemy damages player', G.hero.hp < hp0);
check('still exploring', G.mode === 'explore');

// ---------- skills ----------
resetWorld();
G.hero.mp = 8;
G.hero.hp = 10;
const w3 = G.enemies.find((e) => e.code === '1');
G.enemies = [w3];
w3.x = G.player.x + 100;
w3.y = G.player.y;
G.player.fx = 1;
G.player.fy = 0;
key('1');
check('fire costs 3 MP', G.hero.mp === 5);
tick(0.8);
check('fire bolt hits', w3.hp < w3.maxHp);
G.cd.heal = 0;
const hpBefore = G.hero.hp;
key('3');
check('heal +10 HP for 4 MP', G.hero.hp === Math.min(G.hero.maxHp, hpBefore + 10) && G.hero.mp === 1);
G.cd.elixir = 0;
const ex0 = countOf('elixir');
key('4');
check('elixir consumed', countOf('elixir') === ex0 - 1);
G.hero.mp = 8;
G.cd.spin = 0;
w3.x = G.player.x + 20;
w3.y = G.player.y;
const hpW = w3.hp;
key('2');
check('spin costs 5 MP', G.hero.mp === 3);
check('spin hits nearby enemy', !G.enemies.includes(w3) || w3.hp < hpW);

// ---------- metroidvania: gap ----------
resetWorld();
G.player.x = 32 * 16;
G.player.y = 20 * 16;
G.player.fx = 1;
G.player.fy = 0;
hold('ArrowRight');
tick(0.6);
release('ArrowRight');
check('gap blocks walking without dash', G.player.x < 33 * 16);
const xBeforeDash = G.player.x;
key('Shift');
tick(0.2);
check('dash locked without ability', !G.abilities.dash && G.player.x === xBeforeDash);
const dashChest = G.chests.find((c) => c.id === 'dash');
G.player.x = dashChest.x * 16;
G.player.y = dashChest.y * 16;
key('Enter');
check('dash ability from chest', G.abilities.dash && dashChest.opened);
G.player.x = 32 * 16;
G.player.y = 20 * 16;
G.player.fx = 1;
G.player.fy = 0;
G.cd.dash = 0;
key('Shift');
tick(0.4);
check('dash crosses the gap', G.player.x >= 35 * 16);
check('no fall damage on successful dash', G.hero.hp === G.hero.maxHp);

// ---------- metroidvania: hammer and castle door ----------
resetWorld();
G.player.x = 20 * 16;
G.player.y = 7 * 16;
G.player.fx = 0;
G.player.fy = -1;
G.cd.attack = 0;
key(' '); // атака без молота не ломает скалу
hold('ArrowUp');
tick(0.5);
release('ArrowUp');
check('cracked rock blocks castle without hammer', G.player.y + 3 >= 7 * 16);
const hammerChest = G.chests.find((c) => c.id === 'hammer');
G.player.x = hammerChest.x * 16;
G.player.y = hammerChest.y * 16;
key('Enter');
check('hammer ability from chest', G.abilities.hammer && hammerChest.opened);
G.player.x = 20 * 16;
G.player.y = 7 * 16;
G.player.fx = 0;
G.player.fy = -1;
G.cd.attack = 0;
key(' ');
check('hammer breaks the rock', G.brokenRocks.some(([x, y]) => x === 20 && y === 6));
hold('ArrowUp');
tick(0.8);
release('ArrowUp');
check('castle entrance open after break', G.player.y + 3 < 7 * 16);

// ---------- boss in real-time ----------
resetWorld();
const boss = G.enemies.find((e) => e.def.boss);
G.player.x = boss.x - 24;
G.player.y = boss.y;
G.player.fx = 1;
G.player.fy = 0;
boss.hp = 2;
G.cd.attack = 0;
key(' ');
check('boss slain -> victory', G.mode === 'victory' && G.bossDefeated);
check('boss drops war axe', countOf('axe') === 1);
P.render();
key('Enter');
check('victory closes to explore', G.mode === 'explore');
P.spawnEnemies();
check('boss stays dead after rest', !G.enemies.some((e) => e.def.boss));

// ---------- death, souls, pickup ----------
resetWorld();
G.hero.hp = 1;
G.hero.souls = 50;
const hound = G.enemies.find((e) => e.code === '2');
G.player.x = hound.x - 14;
G.player.y = hound.y;
let t = 0;
while (G.mode !== 'dead' && t < 10) { P.update(0.1); P.render(); t += 0.1; }
check('death in real-time', G.mode === 'dead');
check('souls dropped: 50', G.drop && G.drop.amount === 50);
check('souls cleared', G.hero.souls === 0);
key('Enter');
check('respawn at fountain', G.mode === 'explore' && G.player.x === G.lastFountain.x * 16 && G.player.y === G.lastFountain.y * 16);
check('hp restored on respawn', G.hero.hp === G.hero.maxHp);
G.enemies = [];
tick(0.6); // подбор душ имеет задержку после смерти
G.player.x = G.drop.x;
G.player.y = G.drop.y;
P.update(0.016);
check('souls picked up', G.hero.souls === 50 && G.drop === null);

// ---------- fountain, save, load ----------
resetWorld();
G.hero.level = 1;
G.hero.maxHp = 24;
G.hero.hp = 24;
G.hero.maxMp = 8;
G.hero.atk = 5;
G.hero.def = 2;
G.hero.souls = 100;
G.player.x = G.lastFountain.x * 16;
G.player.y = G.lastFountain.y * 16;
key('Enter');
check('fountain menu opened', G.mode === 'fountain');
P.render();
key('ArrowDown');
key('Enter');
check('level up: 2, souls 85, maxHp 29', G.hero.level === 2 && G.hero.souls === 85 && G.hero.maxHp === 29);
key('ArrowUp');
G.hero.hp = 3;
G.abilities.dash = true;
G.brokenRocks = [[20, 6]];
key('Enter');
check('rest heals and saves', G.mode === 'explore' && G.hero.hp === G.hero.maxHp && !!localStorage.getItem('pepel_save_v3'));
P.loadGame();
check('load: level and abilities restored', G.mode === 'explore' && G.hero.level === 2 && G.abilities.dash === true);
G.player.x = 20 * 16;
G.player.y = 7 * 16;
G.player.fx = 0;
G.player.fy = -1;
hold('ArrowUp');
tick(0.5);
release('ArrowUp');
check('load: broken rock stays broken', G.player.y + 3 < 7 * 16);

// ---------- cache chest loot ----------
resetWorld();
const souls0 = G.hero.souls;
const ex1 = countOf('elixir');
const cache = G.chests.find((c) => c.id === 'cache');
G.player.x = cache.x * 16;
G.player.y = cache.y * 16;
key('Enter');
check('cache chest loot', G.hero.souls === souls0 + 30 && countOf('elixir') === ex1 + 2 && cache.opened);

// ---------- inventory ----------
resetWorld();
G.hero.atk = 5;
key('i');
check('inventory opens', G.mode === 'inventory');
P.render();
key('Escape');
check('inventory closes', G.mode === 'explore');
const bladeChest = G.chests.find((c) => c.id === 'blade');
G.player.x = bladeChest.x * 16;
G.player.y = bladeChest.y * 16;
key('Enter');
check('blade looted from chest', countOf('blade') === 1);
key('i');
const bladeIdx = G.hero.inventory.findIndex((s) => s && s.id === 'blade');
G.invCursor = bladeIdx;
key('Enter');
check('blade equipped via inventory', G.hero.inventory[bladeIdx].equipped === true);
check('weapon raises atk to 8', P.heroAtk() === 8);
P.render();
key('Escape');
resetWorld();
G.hero.inventory[0] = { id: 'elixir', count: 1 };
G.cd.elixir = 0;
key('4');
check('elixir slot cleared at zero', countOf('elixir') === 0 && G.hero.inventory[0] === null);
resetWorld();
G.hero.atk = 5;
const bc2 = G.chests.find((c) => c.id === 'blade');
G.player.x = bc2.x * 16;
G.player.y = bc2.y * 16;
key('Enter');
tick(0.1);
const bi = G.hero.inventory.findIndex((s) => s && s.id === 'blade');
G.hero.inventory.forEach((s) => { if (s) s.equipped = false; });
G.hero.inventory[bi].equipped = true;
P.save();
P.loadGame();
check('inventory and equipment persist', P.heroAtk() === 8 && countOf('blade') === 1);

// ---------- world content ----------
resetWorld();
check('props spawned', G.props.length >= D.PROPS.length && G.props.length >= 40);
check('three fountains', G.fountains.length === 3);
const sign = G.props.find((p) => p.type === 'sign');
G.player.x = sign.x * 16;
G.player.y = sign.y * 16;
key('Enter');
check('sign shows lore', G.mode === 'explore' && !!G.toast);
hold('ArrowRight');
tick(0.2);
release('ArrowRight');
check('walk animation phase', G.player.walkPhase > 0);
resetWorld();
const north = G.fountains.find((f) => f.y === 8);
G.player.x = north.x * 16;
G.player.y = north.y * 16;
key('Enter');
key('Enter');
check('north fountain becomes checkpoint', G.lastFountain.x === 20 && G.lastFountain.y === 8);
resetWorld();
check('village buildings are solid', G.solidProps.has('5,21') && G.solidProps.has('27,25') && G.solidProps.has('12,21') && G.solidProps.has('27,21') && G.solidProps.has('36,21'));
check('obelisk is solid', G.solidProps.has('9,9'));
check('windmill is solid', G.solidProps.has('6,26'));
check('cabin is solid', G.solidProps.has('1,21'));
const npc = G.props.find((p) => p.type === 'npc');
G.player.x = npc.x * 16;
G.player.y = npc.y * 16;
key('Enter');
check('npc dialogue', G.mode === 'explore' && G.toast && G.toast.text.includes('путник'));

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
