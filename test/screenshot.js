'use strict';
// Renders the real game canvas in Node with a software canvas and writes PNG screenshots.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function parseColor(c) {
  if (typeof c !== 'string') return null;
  if (c[0] === '#') {
    let h = c.slice(1);
    if (h.length === 3) h = h.split('').map((x) => x + x).join('');
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255];
  }
  const m = c.match(/rgba?\(([^)]+)\)/);
  if (m) {
    const p = m[1].split(',').map((s) => parseFloat(s));
    return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
  }
  return [0, 0, 0, 255];
}

class SoftCanvas {
  constructor(w = 300, h = 150) {
    this._width = w;
    this._height = h;
    this.data = new Uint8ClampedArray(w * h * 4);
  }
  set width(v) { this._width = v; this.data = new Uint8ClampedArray(this._width * this._height * 4); }
  get width() { return this._width; }
  set height(v) { this._height = v; this.data = new Uint8ClampedArray(this._width * this._height * 4); }
  get height() { return this._height; }
  getContext() { return makeCtx(this); }
}

function makeCtx(canvas) {
  const ctx = {
    canvas,
    fillStyle: '#000000',
    strokeStyle: '#000000',
    lineWidth: 1,
    globalAlpha: 1,
    font: '',
    textAlign: 'left',
    textBaseline: 'top',
    fillRect(x, y, w, h) {
      const col = parseColor(ctx.fillStyle);
      if (!col) return;
      const a = (col[3] / 255) * ctx.globalAlpha;
      const x0 = Math.max(0, Math.round(x)), y0 = Math.max(0, Math.round(y));
      const x1 = Math.min(canvas._width, Math.round(x + w)), y1 = Math.min(canvas._height, Math.round(y + h));
      for (let yy = y0; yy < y1; yy++) {
        for (let xx = x0; xx < x1; xx++) {
          const i = (yy * canvas._width + xx) * 4;
          const da = canvas.data[i + 3] / 255;
          const oa = a + da * (1 - a);
          if (oa <= 0) continue;
          canvas.data[i] = Math.round((col[0] * a + canvas.data[i] * da * (1 - a)) / oa);
          canvas.data[i + 1] = Math.round((col[1] * a + canvas.data[i + 1] * da * (1 - a)) / oa);
          canvas.data[i + 2] = Math.round((col[2] * a + canvas.data[i + 2] * da * (1 - a)) / oa);
          canvas.data[i + 3] = Math.round(oa * 255);
        }
      }
    },
    drawImage(img, ...args) {
      let dx, dy, dw, dh;
      if (args.length === 2) {
        [dx, dy] = args;
        dw = img._width; dh = img._height;
      } else {
        [dx, dy, dw, dh] = args;
      }
      const x0 = Math.max(0, Math.round(dx)), y0 = Math.max(0, Math.round(dy));
      const x1 = Math.min(canvas._width, Math.round(dx + dw)), y1 = Math.min(canvas._height, Math.round(dy + dh));
      for (let yy = y0; yy < y1; yy++) {
        for (let xx = x0; xx < x1; xx++) {
          const sx = Math.min(img._width - 1, Math.max(0, Math.floor((xx - dx) * img._width / dw)));
          const sy = Math.min(img._height - 1, Math.max(0, Math.floor((yy - dy) * img._height / dh)));
          const si = (sy * img._width + sx) * 4;
          const sa = (img.data[si + 3] / 255) * ctx.globalAlpha;
          if (sa <= 0) continue;
          const di = (yy * canvas._width + xx) * 4;
          const da = canvas.data[di + 3] / 255;
          const oa = sa + da * (1 - sa);
          canvas.data[di] = Math.round((img.data[si] * sa + canvas.data[di] * da * (1 - sa)) / oa);
          canvas.data[di + 1] = Math.round((img.data[si + 1] * sa + canvas.data[di + 1] * da * (1 - sa)) / oa);
          canvas.data[di + 2] = Math.round((img.data[si + 2] * sa + canvas.data[di + 2] * da * (1 - sa)) / oa);
          canvas.data[di + 3] = Math.round(oa * 255);
        }
      }
    },
    save() {}, restore() {}, translate() {}, scale() {},
    createRadialGradient() { return { addColorStop() {} }; },
    createLinearGradient() { return { addColorStop() {} }; },
    beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, arc() {}, strokeRect() {}, fillText() {},
    measureText(t) { return { width: (t || '').length * 6 }; },
  };
  return ctx;
}

const crcTable = (() => {
  const t = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xFFFFFFFF;
  for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const t = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])));
  return Buffer.concat([len, t, data, crc]);
}
function encodePNG(canvas) {
  const w = canvas._width, h = canvas._height;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    Buffer.from(canvas.data.buffer, canvas.data.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const elements = {};
for (const id of ['game', 'hud-level', 'hud-hp', 'hud-mp', 'hud-souls', 'hud-items']) {
  elements[id] = id === 'game' ? new SoftCanvas(480, 352) : { textContent: '' };
}
global.window = global;
global.document = {
  getElementById: (id) => elements[id] || null,
  createElement: () => new SoftCanvas(),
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
const P = window.PEPEL;
const G = P.G;
P.newGame();
G.hero = null;
G.toast = null;
G.drop = null;
G.shake = 0;
G.visited = new Set();
for (let y = 0; y < 30; y++) for (let x = 0; x < 40; x++) G.visited.add(x + ',' + y);

const shots = [
  { name: 'village', px: 14, py: 23, cx: 0, cy: 128 },
  { name: 'barn', px: 27, py: 26, cx: 160, cy: 128 },
  { name: 'village2', px: 29, py: 22, cx: 160, cy: 128 },
  { name: 'castle', px: 20, py: 4, cx: 88, cy: 0 },
  { name: 'forest', px: 5, py: 10, cx: 0, cy: 0 },
];
const outDir = path.join(root, 'docs', 'screenshots');
fs.mkdirSync(outDir, { recursive: true });
for (const s of shots) {
  G.player.x = s.px * 16;
  G.player.y = s.py * 16;
  G.player.dir = 'down';
  G.player.moving = false;
  G.camera.x = s.cx;
  G.camera.y = s.cy;
  P.render();
  fs.writeFileSync(path.join(outDir, s.name + '.png'), encodePNG(elements.game));
  console.log('wrote', s.name + '.png');
}
const characters = window.PEPEL_CHARACTERS;
const heroCtx = elements.game.getContext('2d');
heroCtx.fillStyle = '#8bc34a';
heroCtx.fillRect(0, 0, 480, 352);
const poses = [
  ['down', 0, false], ['up', 0, false], ['side', 0, false], ['side', 2, true],
  ['down', 1, true], ['up', 1, true], ['side', 1, true], ['down', 3, false],
];
poses.forEach((pose, i) => {
  const img = characters.makeHero(pose[0], pose[1], pose[2]);
  const x = 24 + (i % 4) * 120;
  const y = 40 + Math.floor(i / 4) * 150;
  heroCtx.fillStyle = 'rgba(0,0,0,0.18)';
  heroCtx.fillRect(x + 12, y + 94, 72, 8);
  heroCtx.drawImage(img, x, y, 96, 96);
});
fs.writeFileSync(path.join(outDir, 'hero.png'), encodePNG(elements.game));
console.log('wrote hero.png');
const roster = [
  ['hero', characters.makeHero('down', 0, false)],
  ['npc0', characters.makeNPC(0)],
  ['npc1', characters.makeNPC(1)],
  ['npc2', characters.makeNPC(2)],
  ['wretch', characters.makeEnemy('wretch')],
  ['hound', characters.makeEnemy('hound')],
  ['warden', characters.makeEnemy('warden')],
  ['slime', characters.makeEnemy('slime')],
  ['bat', characters.makeEnemy('bat')],
  ['golem', characters.makeEnemy('golem')],
];
roster.forEach((entry, i) => {
  const img = entry[1];
  const x = (i % 5) * 96 + (96 - img.width * 2) / 2;
  const y = Math.floor(i / 5) * 176 + 40;
  heroCtx.fillStyle = 'rgba(0,0,0,0.18)';
  heroCtx.fillRect(x + 8, y + img.height * 2 + 4, img.width * 2 - 16, 8);
  heroCtx.drawImage(img, x, y, img.width * 2, img.height * 2);
});
fs.writeFileSync(path.join(outDir, 'characters.png'), encodePNG(elements.game));
console.log('wrote characters.png');
