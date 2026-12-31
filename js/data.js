'use strict';
window.PEPEL_DATA = (() => {
  const PAL = {
    '.': null,
    o: '#14121c',
    h: '#26232f',
    s: '#c9a27e',
    c: '#7a7f8c',
    d: '#4b505c',
    b: '#5a4632',
    p: '#35322c',
    m: '#6a7a5a',
    M: '#4c5a42',
    n: '#2b2b33',
    N: '#43434f',
    a: '#5d5d66',
    A: '#3a3a44',
    r: '#a33b3b',
    R: '#e0653a',
    y: '#e8c95a',
    w: '#c3cad6',
    g: '#8a6a3a',
    l: '#27402c',
    L: '#1f2e22',
    t: '#3a2e22',
    x: '#55555e',
    f: '#6b4a2a',
    q: '#2c4260',
    Q: '#3a5578',
  };

  function spr(rows) {
    const clean = rows.map((r) => r.replace(/ /g, ''));
    return { rows: clean, w: clean[0].length, h: clean.length };
  }

  const heroDown = spr([
    '.... .... .... ....',
    '.... ..oo oo.. ....',
    '.... .ohh hhho ....',
    '...o hhhh hhho ....',
    '...o hsss sssh o...',
    '...o hsos sosh o...',
    '...o hsss sssh o...',
    '.... osss ssso ....',
    '...o cccc ccco ....',
    '..oc cccc cccc co..',
    '..oc ccdc ccdc co..',
    '..oc ccdc ccdc co..',
    '..ob bbbb bbbb bo..',
    '...o pppp pppo ....',
    '...o pp.. ..pp po..',
    '...o oo.. ..oo o...',
  ]);

  const heroUp = spr([
    '.... .... .... ....',
    '.... ..oo oo.. ....',
    '.... .ohh hhho ....',
    '...o hhhh hhho ....',
    '...o hhhh hhhh o...',
    '...o hhhh hhhh o...',
    '...o hhhh hhhh o...',
    '.... ohhh hhho ....',
    '...o cccc ccco ....',
    '..oc cccc cccc co..',
    '..oc ccdc ccdc co..',
    '..oc ccdc ccdc co..',
    '..ob bbbb bbbb bo..',
    '...o pppp pppo ....',
    '...o pp.. ..pp po..',
    '...o oo.. ..oo o...',
  ]);

  const wretch = spr([
    '.... .... .... ....',
    '.... ..oo oo.. ....',
    '.... ommm mmmo ....',
    '.... omrm mrmo ....',
    '.... ommm mmmo ....',
    '.... .omm mmmo ....',
    '...o mMMm mMMm o...',
    '..om mMMm mMMm mo..',
    '..om mMMm mMMm mo..',
    '..om mMMm mMMm mo..',
    '..om mMMm mMMm mo..',
    '...o mMMm mMMm o...',
    '.... .mMM MMm. ....',
    '.... .mM. ..mM ....',
    '.... .mM. ..mM ....',
    '.... omo. ..om o...',
  ]);

  const hound = spr([
    '.... .... .... ....',
    '..o. .... .... ....',
    '.onN .... .... ....',
    'onrN .... .... ....',
    'onNN ooo. .... ....',
    '.onN NNNo o... ....',
    '.... .ooo onNN Nonn',
    '.... onNN NNNN Noo.',
    '.... onNN NNNN NNo.',
    '.... .ooo oooo oo..',
    '.... ..o. ...o ....',
    '.... .on. ..on ....',
    '.... .on. ..on ....',
    '.... .oo. ..oo ....',
    '.... .... .... ....',
    '.... .... .... ....',
  ]);

  const warden = spr([
    '.... .... .... ....',
    '...o oooo ooo. ....',
    '..oa aaaa aaao ....',
    '..oa araa arao ....',
    '..oa aaaa aaao ....',
    '...o aaaa aaao ....',
    '..oA AAAA AAAo ....',
    '..oA AaaA AaaA Ao..',
    '..oA AaaA AaaA Ao..',
    '..oA AAAA AAAA Ao..',
    '..ob bbbb bbbb bo..',
    '..oA AAAA AAAA Ao..',
    '...o AA.. ..AA o...',
    '...o AA.. ..AA o...',
    '...o aa.. ..aa o...',
    '...o oo.. ..oo o...',
  ]);

  const tree = spr([
    '.... .... .... ....',
    '.... ..ll ll.. ....',
    '.... .lll llll l...',
    '.... llll llll lL..',
    '.... llll llll LL..',
    '.... llll llll LL..',
    '.... .lll llll LL..',
    '.... .lll llLL L...',
    '.... ..ll lLLL ....',
    '.... .... ...t t...',
    '.... .... ...t t...',
    '.... .... ...t t...',
    '.... .... ...t t...',
    '.... .... ...t t...',
    '.... .... ...t t...',
    '.... .... ..tt tt..',
  ]);

  const fountainA = spr([
    '.... .... .... ....',
    '.... .... .... ....',
    '.... .... .... ....',
    '.... .... .... ....',
    '.... .... .... ....',
    '.... .xxx xxx. ....',
    '.... xqqq qqqx ....',
    '.... xqQq qQqx ....',
    '.... xqqq qqqx ....',
    '.... xqqQ qqQx ....',
    '.... xqqq qqqx ....',
    '.... xxxx xxxx ....',
    '.... .... .... ....',
    '.... .... .... ....',
    '.... .... .... ....',
    '.... .... .... ....',
  ]);

  const fountainB = spr([
    '.... .... .... ....',
    '.... .... .... ....',
    '.... .... .... ....',
    '.... .... .... ....',
    '.... .... .... ....',
    '.... .xxx xxx. ....',
    '.... xqqq qqqx ....',
    '.... xqqQ qqQx ....',
    '.... xqqq qqqx ....',
    '.... xqQq qQqx ....',
    '.... xqqq qqqx ....',
    '.... xxxx xxxx ....',
    '.... .... .... ....',
    '.... .... .... ....',
    '.... .... .... ....',
    '.... .... .... ....',
  ]);

  const chest = spr([
    '.... .... .... ....',
    '.... .... .... ....',
    '.... .... .... ....',
    '.... .... .... ....',
    '.... .... .... ....',
    '.... ..oo oo.. ....',
    '.... .obb bbbo ....',
    '.... obbb bbbo ....',
    '.... obgg ggbo ....',
    '.... obbb bbbo ....',
    '.... obbb bbbo ....',
    '.... oooo oooo ....',
    '.... .... .... ....',
    '.... .... .... ....',
    '.... .... .... ....',
    '.... .... .... ....',
  ]);

  // Легенда: . трава, # скала, % треснувшая скала (нужен молот),
  // T дерево, ~ вода, _ пропасть (нужен рывок), = пол замка/мост,
  // S спавн, F фонтан-чекпоинт, 1 тлень, 2 пёс пепла, 3 Страж Пепла.
  const MAP_RAW = [
    'TTTTTTTTTT TTTTTTTTTT TTTTTTTTTT TT~~~TTTTT',
    'TTTTTTTTTT TTTTT##### ######TTTT .T~~~T....',
    'TTTTTTTTTT TTTTT#==== =====#TTTT .T~~~T....',
    'TTTTTTTTTT TTTTT#===3 =====#TTTT .T~~~T....',
    'TTTTTTTTTT TTTTT#==== =====#TTTT .T~~~T....',
    'TTTTTTTTTT TTTTT#==== =====#TTTT .T~~~T....',
    'TTTTTTTTTT TTTTT##### %#####TTTT .T~~~T....',
    'TTTTT..... .....T.... .......... .T~~~T....',
    'TTT....... .......... .....T.... .T~~~T....',
    'TT........ ...T...... .......... .T~~~T....',
    'T....##... .......... .......... .T~~~T.2..',
    'T....##... .......... .......... .T~~~T....',
    '.....##... ..1....... .......... .T~~~T....',
    '.......... .......... ....T..... .T~~~T....',
    '...T...... .......... .......... .T~~~T....',
    '.......... .1........ .......... .T~~~T....',
    '.......... ......T... .......... .T~~~T....',
    '......##.. .......... .......... .T~~~T....',
    '.......... .....2.... ......1... .T~~~T....',
    '...T...... .......... .......... .T~~~T....',
    '.......... ........1. .......2.. ..=__.....',
    '.......... .......... .......... .T~~~T....',
    '.......... .......... F......... .T~~~T....',
    '.......... .......... .......... .T~~~T....',
    '.....T.... .......... S......... .T~~~T....',
    '.......... ....T..... .......... .T~~~T....',
    '.......... .......... ...##..... .T~~~T....',
    '..T....... .......... .......... .T~~~T....',
    '.......... ...T...... .......... .T~~~T....',
    'TTTTTTTTTT TTTTTTTTTT TTTTTTTTTT TT~~~TTTTT',
  ];

  const ENEMY_DEFS = {
    '1': { key: 'wretch', name: 'Тлень', hp: 14, atk: 4, def: 0, souls: 10, speed: 26, chase: 5, range: 16, windup: 0.5, cd: 1.6, sprite: 'wretch' },
    '2': { key: 'hound', name: 'Пёс пепла', hp: 10, atk: 5, def: 1, souls: 15, speed: 46, chase: 6, range: 14, windup: 0.3, cd: 1.1, sprite: 'hound' },
    '3': { key: 'warden', name: 'Страж Пепла', hp: 60, atk: 8, def: 3, souls: 80, speed: 24, chase: 5, range: 20, windup: 0.6, cd: 1.8, sprite: 'warden', boss: true },
  };

  const RARITIES = {
    common: { name: 'Обычное', color: '#8f8a9d' },
    rare: { name: 'Редкое', color: '#6a8ab0' },
    epic: { name: 'Эпическое', color: '#b06ab0' },
  };

  const ITEM_DEFS = {
    elixir: { name: 'Эликсир', short: 'Эликсир', type: 'consumable', desc: 'Восстанавливает 12 HP' },
    ether: { name: 'Эфир', short: 'Эфир', type: 'consumable', desc: 'Восстанавливает 5 MP' },
    rusty: { name: 'Тусклый меч', short: 'Меч', type: 'weapon', atk: 0, rarity: 'common', desc: 'Старое оружие. АТК +0' },
    blade: { name: 'Клинок пепла', short: 'Клинок', type: 'weapon', atk: 3, rarity: 'rare', desc: 'Легкое оружие. АТК +3' },
    axe: { name: 'Топор стража', short: 'Топор', type: 'weapon', atk: 5, rarity: 'epic', desc: 'Награда Стража. АТК +5' },
  };

  const CHESTS = [
    { id: 'dash', x: 5, y: 14, contents: { ability: 'dash' } },
    { id: 'blade', x: 3, y: 8, contents: { item: 'blade' } },
    { id: 'hammer', x: 37, y: 14, contents: { ability: 'hammer' } },
    { id: 'cache', x: 38, y: 24, contents: { souls: 30, item: 'elixir', n: 2 } },
  ];

  return {
    PAL,
    sprites: { heroDown, heroUp, wretch, hound, warden, tree, fountainA, fountainB, chest },
    MAP_RAW,
    ENEMY_DEFS,
    CHESTS,
    ITEM_DEFS,
    RARITIES,
  };
})();
