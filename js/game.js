'use strict';
(() => {
  const D = window.PEPEL_DATA;
  const TILE = 16;
  const VIEW_W = 30, VIEW_H = 22;
  const W = VIEW_W * TILE, H = VIEW_H * TILE;
  const MAP_W = 40, MAP_H = 30;
  const SAVE_KEY = 'pepel_save_v3';
  const MAX_LEVEL = 20;

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const hud = {
    level: document.getElementById('hud-level'),
    hp: document.getElementById('hud-hp'),
    mp: document.getElementById('hud-mp'),
    souls: document.getElementById('hud-souls'),
    items: document.getElementById('hud-items'),
  };

  const randInt = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  const center = (t) => t * TILE + TILE / 2;

  const Sound = {
    ctx: null,
    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try { this.ctx = new AC(); } catch (e) { this.ctx = null; }
    },
    beep(freq, dur, type = 'square', vol = 0.04, slideTo = 0) {
      if (!this.ctx) return;
      try {
        const t = this.ctx.currentTime;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = type;
        o.frequency.setValueAtTime(freq, t);
        if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
        g.gain.setValueAtTime(vol, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + dur);
        o.connect(g);
        g.connect(this.ctx.destination);
        o.start(t);
        o.stop(t + dur);
      } catch (e) { /* звук необязателен */ }
    },
    cursor() { this.beep(520, 0.05); },
    confirm() { this.beep(780, 0.09); },
    hit() { this.beep(180, 0.12, 'sawtooth', 0.05, 60); },
    hurt() { this.beep(110, 0.18, 'sawtooth', 0.06, 50); },
    fire() { this.beep(300, 0.25, 'sawtooth', 0.05, 500); },
    heal() { this.beep(440, 0.1); this.beep(660, 0.15); },
    death() { this.beep(220, 0.6, 'sawtooth', 0.06, 55); },
    level() { this.beep(523, 0.1); this.beep(659, 0.1); this.beep(784, 0.2); },
  };

  // ---------- input ----------
  const keys = new Set();
  function normalizeKey(e) {
    return e.key.length === 1 ? e.key.toLowerCase() : e.key;
  }
  function onKeyDown(e) {
    const k = normalizeKey(e);
    if (k.startsWith('Arrow') || k === ' ' || k === 'Tab') e.preventDefault();
    Sound.init();
    if (!e.repeat && !keys.has(k)) handlePress(k);
    keys.add(k);
  }
  function onKeyUp(e) { keys.delete(normalizeKey(e)); }

  // ---------- sprites ----------
  const spriteCache = {};
  function prepareSprite(name) {
    const s = D.sprites[name];
    const c = document.createElement('canvas');
    c.width = s.w;
    c.height = s.h;
    const g = c.getContext('2d');
    for (let y = 0; y < s.h; y++) {
      for (let x = 0; x < s.w; x++) {
        const col = D.PAL[s.rows[y][x]];
        if (col) {
          g.fillStyle = col;
          g.fillRect(x, y, 1, 1);
        }
      }
    }
    spriteCache[name] = c;
  }
  function drawSprite(name, x, y, scale = 1, flip = false) {
    const c = spriteCache[name];
    if (!c) return;
    if (flip) {
      ctx.save();
      ctx.translate(Math.round(x) + c.width * scale, Math.round(y));
      ctx.scale(-1, 1);
      ctx.drawImage(c, 0, 0, c.width * scale, c.height * scale);
      ctx.restore();
    } else {
      ctx.drawImage(c, Math.round(x), Math.round(y), c.width * scale, c.height * scale);
    }
  }

  // ---------- tiles ----------
  const tileCache = {};
  function makeTile(draw) {
    const c = document.createElement('canvas');
    c.width = TILE;
    c.height = TILE;
    const g = c.getContext('2d');
    draw(g);
    return c;
  }
  function drawWallBase(g) {
    g.fillStyle = '#4a4a52';
    g.fillRect(0, 0, TILE, TILE);
    g.fillStyle = '#5d5d66';
    g.fillRect(0, 0, TILE, 2);
    g.fillStyle = '#33333a';
    g.fillRect(0, 7, TILE, 1);
    g.fillRect(0, 15, TILE, 1);
    g.fillRect(7, 2, 1, 5);
    g.fillRect(3, 8, 1, 7);
    g.fillRect(12, 8, 1, 7);
  }
  const treeCache = [];
  function makeBigTree(variant) {
    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 32;
    const g = c.getContext('2d');
    let seed = variant * 131 + 7;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    g.fillStyle = 'rgba(0,0,0,0.22)';
    for (let y = 26; y < 32; y++) {
      for (let x = 4; x < 28; x++) {
        const dx = (x - 16) / 12, dy = (y - 29) / 3;
        if (dx * dx + dy * dy < 1) g.fillRect(x, y, 1, 1);
      }
    }
    g.fillStyle = '#5d4037';
    g.fillRect(13, 20, 6, 12);
    g.fillStyle = '#6b4a2a';
    g.fillRect(14, 20, 4, 12);
    g.fillStyle = '#3e2723';
    g.fillRect(13, 20, 1, 12);
    g.fillRect(18, 20, 1, 12);
    g.fillRect(11, 29, 4, 2);
    g.fillRect(17, 29, 4, 2);
    const cx = 16, cy = 13 + (variant === 2 ? 1 : 0);
    const rx = variant === 2 ? 15 : 14, ry = variant === 2 ? 11 : 12;
    for (let y = 0; y < 26; y++) {
      for (let x = 0; x < 32; x++) {
        const dx = (x - cx) / rx, dy = (y - cy) / ry;
        const d = dx * dx + dy * dy;
        if (d > 1) continue;
        const h = (((x >> 1) * 73 + (y >> 1) * 151 + variant * 997) % 100) / 100;
        let color;
        if (d > 0.82) color = '#7e2d00';
        else if (h < 0.16) color = '#f8c471';
        else if (h < 0.48) color = '#f39c12';
        else if (h < 0.8) color = '#e67e22';
        else color = '#d35400';
        if (d <= 0.82 && rnd() < 0.06) color = '#ffe0a3';
        g.fillStyle = color;
        g.fillRect(x, y, 1, 1);
      }
    }
    return c;
  }
  const shadowCache = {};
  function getShadow(w, h) {
    const key = w + 'x' + h;
    if (shadowCache[key]) return shadowCache[key];
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(0,0,0,0.28)';
    const cx = w / 2, cy = h / 2;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = (x + 0.5 - cx) / (w / 2), dy = (y + 0.5 - cy) / (h / 2);
        if (dx * dx + dy * dy <= 1) g.fillRect(x, y, 1, 1);
      }
    }
    shadowCache[key] = c;
    return c;
  }
  function drawShadow(x, y, w, h) {
    ctx.drawImage(getShadow(w, h), Math.round(x), Math.round(y));
  }
  const buildingCache = {};
  function makeHouse(variant = 1) {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 56;
    const g = c.getContext('2d');
    const roofDark = variant === 2 ? '#4e342e' : '#a83c3c';
    const roofMain = variant === 2 ? '#8d5a3b' : '#c0504d';
    const roofLight = variant === 2 ? '#a06a43' : '#e07a7a';
    const roofEdge = variant === 2 ? '#3e2723' : '#7e2d2d';
    g.fillStyle = 'rgba(0,0,0,0.20)';
    g.fillRect(4, 50, 56, 6);
    g.fillStyle = '#8d5a3b';
    g.fillRect(6, 22, 52, 30);
    for (let x = 8; x < 58; x += 6) {
      g.fillStyle = '#a06a43';
      g.fillRect(x, 22, 3, 30);
      g.fillStyle = '#6b4226';
      g.fillRect(x + 3, 22, 1, 30);
    }
    g.fillStyle = '#9e9e9e';
    g.fillRect(4, 46, 56, 8);
    g.fillStyle = '#7a7a7a';
    for (let x = 6; x < 58; x += 8) g.fillRect(x, 48, 4, 4);
    for (let y = 0; y < 24; y++) {
      const half = 4 + y * 1.2;
      const x0 = Math.round(32 - half), x1 = Math.round(32 + half);
      g.fillStyle = y % 6 === 0 ? roofDark : roofMain;
      g.fillRect(x0, y, x1 - x0, 1);
      g.fillStyle = roofLight;
      g.fillRect(x0 + 2, y, 3, 1);
    }
    g.fillStyle = roofEdge;
    g.fillRect(2, 22, 60, 3);
    g.fillStyle = '#3a2e22';
    g.fillRect(29, 8, 6, 6);
    g.fillStyle = '#d8d2b0';
    g.fillRect(31, 10, 2, 2);
    g.fillStyle = '#4e342e';
    g.fillRect(27, 34, 10, 18);
    g.fillStyle = '#8d5a3b';
    g.fillRect(28, 35, 8, 16);
    g.fillStyle = '#e8c95a';
    g.fillRect(34, 42, 2, 2);
    for (const wx of [12, 44]) {
      g.fillStyle = '#4e342e';
      g.fillRect(wx, 30, 8, 8);
      g.fillStyle = '#90caf9';
      g.fillRect(wx + 1, 31, 6, 6);
      g.fillStyle = '#4e342e';
      g.fillRect(wx + 3, 31, 1, 6);
      g.fillRect(wx + 1, 33, 6, 1);
    }
    return c;
  }
  function makeBarn() {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 56;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(0,0,0,0.20)';
    g.fillRect(4, 50, 56, 6);
    g.fillStyle = '#b0b0b0';
    g.fillRect(2, 44, 60, 10);
    g.fillStyle = '#8a8a8a';
    for (let x = 4; x < 60; x += 8) g.fillRect(x, 46, 5, 5);
    g.fillStyle = '#7a4a2a';
    g.fillRect(4, 14, 56, 32);
    for (let x = 6; x < 58; x += 5) {
      g.fillStyle = '#8d5a3b';
      g.fillRect(x, 14, 3, 32);
      g.fillStyle = '#5d3a1a';
      g.fillRect(x + 3, 14, 1, 32);
    }
    for (let y = 0; y < 16; y++) {
      const half = 6 + y * 1.8;
      const x0 = Math.round(32 - half), x1 = Math.round(32 + half);
      g.fillStyle = y % 5 === 0 ? '#4e342e' : '#6b4226';
      g.fillRect(x0, y, x1 - x0, 1);
    }
    g.fillStyle = '#3e2723';
    g.fillRect(0, 14, 64, 3);
    g.fillStyle = '#3e2723';
    g.fillRect(22, 26, 20, 20);
    g.fillStyle = '#8d5a3b';
    g.fillRect(24, 28, 16, 16);
    g.fillStyle = '#5d3a1a';
    g.fillRect(31, 28, 2, 16);
    for (const wx of [10, 46]) {
      g.fillStyle = '#3e2723';
      g.fillRect(wx, 22, 8, 7);
      g.fillStyle = '#ffd54f';
      g.fillRect(wx + 1, 23, 6, 5);
    }
    return c;
  }
  function makeStall() {
    const c = document.createElement('canvas');
    c.width = 48; c.height = 40;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(0,0,0,0.20)';
    g.fillRect(2, 34, 44, 5);
    g.fillStyle = '#6b4226';
    g.fillRect(2, 20, 44, 16);
    g.fillStyle = '#8d5a3b';
    g.fillRect(4, 22, 40, 4);
    g.fillStyle = '#4e342e';
    for (let x = 6; x < 44; x += 8) g.fillRect(x, 26, 1, 10);
    g.fillStyle = '#5d3a1a';
    g.fillRect(2, 4, 3, 18);
    g.fillRect(43, 4, 3, 18);
    for (let x = 0; x < 48; x += 8) {
      g.fillStyle = (x / 8) % 2 === 0 ? '#c0504d' : '#e8c95a';
      g.fillRect(x, 0, 8, 6);
    }
    g.fillStyle = '#7e2d2d';
    g.fillRect(0, 6, 48, 2);
    const pots = [[12, '#4caf50'], [28, '#9c27b0']];
    for (const [cx, color] of pots) {
      g.fillStyle = '#37474f';
      g.fillRect(cx - 5, 12, 10, 8);
      g.fillStyle = color;
      g.fillRect(cx - 4, 12, 8, 2);
      g.fillStyle = '#263238';
      g.fillRect(cx - 6, 11, 12, 2);
    }
    g.fillStyle = '#29b6f6';
    g.fillRect(38, 14, 3, 6);
    g.fillRect(39, 12, 1, 2);
    return c;
  }
  function makeWell() {
    const c = document.createElement('canvas');
    c.width = 16; c.height = 24;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(0,0,0,0.20)';
    g.fillRect(2, 20, 12, 3);
    g.fillStyle = '#9e9e9e';
    g.fillRect(2, 10, 12, 10);
    g.fillStyle = '#7a7a7a';
    g.fillRect(2, 10, 12, 2);
    g.fillStyle = '#22334a';
    g.fillRect(4, 12, 8, 5);
    g.fillStyle = '#5d3a1a';
    g.fillRect(3, 0, 2, 12);
    g.fillRect(11, 0, 2, 12);
    g.fillStyle = '#8d5a3b';
    g.fillRect(2, 0, 12, 3);
    return c;
  }
  function makeClothesline() {
    const c = document.createElement('canvas');
    c.width = 32; c.height = 24;
    const g = c.getContext('2d');
    g.fillStyle = '#5d3a1a';
    g.fillRect(2, 4, 2, 18);
    g.fillRect(28, 4, 2, 18);
    g.fillStyle = '#8f8a9d';
    g.fillRect(4, 6, 24, 1);
    const colors = ['#4caf50', '#e0653a', '#29b6f6'];
    for (let i = 0; i < 3; i++) {
      g.fillStyle = colors[i];
      g.fillRect(7 + i * 8, 7, 5, 7);
    }
    return c;
  }
  function makeTower() {
    const c = document.createElement('canvas');
    c.width = 32; c.height = 56;
    const g = c.getContext('2d');
    const px = (x, y, w, h, color) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
    px(2, 50, 28, 6, 'rgba(0,0,0,0.20)');
    px(4, 16, 24, 36, '#9e9e9e');
    for (let y = 18; y < 50; y += 6) {
      px(4, y, 24, 1, '#7a7a7a');
      for (let x = 6 + ((y / 6) % 2) * 4; x < 28; x += 8) px(x, y + 1, 1, 5, '#7a7a7a');
    }
    px(4, 16, 2, 36, '#b0b0b0');
    px(26, 16, 2, 36, '#7a7a7a');
    for (let y = 0; y < 18; y++) {
      const half = 2 + y * 0.8;
      const x0 = Math.round(16 - half), x1 = Math.round(16 + half);
      px(x0, y, x1 - x0, 1, y % 5 === 0 ? '#a83c3c' : '#c0504d');
      px(x0 + 1, y, 2, 1, '#e07a7a');
    }
    px(2, 16, 28, 2, '#7e2d2d');
    px(12, 34, 8, 18, '#4e342e');
    px(13, 35, 6, 16, '#8d5a3b');
    px(13, 22, 6, 6, '#3e2723');
    px(14, 23, 4, 4, '#ffd54f');
    return c;
  }
  const heroCache = {};
  function getHeroSprite(dir, frame, attack) {
    const key = dir + frame + (attack ? 'a' : '');
    if (heroCache[key]) return heroCache[key];
    const c = document.createElement('canvas');
    c.width = 28; c.height = 28;
    const g = c.getContext('2d');
    const px = (x, y, w, h, color) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
    const step = frame % 2;
    const bob = frame === 1 || frame === 3 ? 1 : 0;
    if (dir === 'side') {
      px(9, 20 - bob, 4, 5, '#35322c');
      px(15, 20 - bob, 4, 5, '#35322c');
      if (step) { px(8, 20 - bob, 4, 5, '#35322c'); px(16, 20 - bob, 4, 5, '#35322c'); }
      px(8, 25 - bob, 5, 2, '#14121c');
      px(15, 25 - bob, 5, 2, '#14121c');
      px(8, 25 - bob, 5, 1, '#4a453c');
      px(15, 25 - bob, 5, 1, '#4a453c');
    } else {
      px(9, 20 - bob, 4, 5, '#35322c');
      px(15, 20 - bob, 4, 5, '#35322c');
      if (step) { px(8, 20 - bob, 4, 5, '#35322c'); px(16, 20 - bob, 4, 5, '#35322c'); }
      px(7, 25 - bob, 5, 2, '#14121c');
      px(16, 25 - bob, 5, 2, '#14121c');
      px(7, 25 - bob, 5, 1, '#4a453c');
      px(16, 25 - bob, 5, 1, '#4a453c');
    }
    const center = dir === 'side' ? 13 : 14;
    for (let y = 10; y < 21; y++) {
      const t = (y - 10) / 11;
      const half = 6 + Math.round(t * 2);
      const x0 = center - half, x1 = center + half;
      px(x0, y - bob, x1 - x0, 1, '#7a7f8c');
      px(x0, y - bob, 2, 1, '#aab0bd');
      px(x1 - 2, y - bob, 2, 1, '#4b505c');
      if (y % 4 === 0) px(x0 + 3, y - bob, 1, 1, '#4b505c');
    }
    px(center - 7, 17 - bob, 14, 2, '#5a4632');
    px(center - 1, 17 - bob, 2, 2, '#8a6a3a');
    px(center + 4, 18 - bob, 3, 3, '#6b4a2a');
    px(center - 9, 12 - bob, 3, 7, '#7a7f8c');
    px(center + 6, 12 - bob, 3, 7, '#7a7f8c');
    px(center - 9, 12 - bob, 1, 7, '#aab0bd');
    px(center + 8, 12 - bob, 1, 7, '#4b505c');
    px(center - 9, 18 - bob, 3, 2, '#c9a27e');
    px(center + 6, 18 - bob, 3, 2, '#c9a27e');
    px(center - 6, 2 - bob, 12, 9, '#26232f');
    px(center - 5, 1 - bob, 10, 2, '#26232f');
    px(center - 5, 3 - bob, 10, 6, '#3a3547');
    px(center - 6, 2 - bob, 2, 9, '#3a3547');
    px(center + 4, 2 - bob, 2, 9, '#14121c');
    if (dir === 'down') {
      px(center - 4, 6 - bob, 8, 5, '#c9a27e');
      px(center - 4, 6 - bob, 8, 1, '#e0bd97');
      px(center - 3, 8 - bob, 1, 1, '#14121c');
      px(center + 2, 8 - bob, 1, 1, '#14121c');
      px(center - 1, 9 - bob, 2, 1, '#a08060');
      px(center - 2, 11 - bob, 4, 2, '#8a6a3a');
      px(center + 9, 12 - bob, 2, 10, '#c3cad6');
      px(center + 9, 12 - bob, 1, 10, '#e8eef5');
      px(center + 8, 20 - bob, 4, 2, '#8a6a3a');
      px(center + 10, 22 - bob, 1, 3, '#5a4632');
      if (attack) {
        px(center - 1, 12 - bob, 2, 12, '#c3cad6');
        px(center - 1, 12 - bob, 1, 12, '#e8eef5');
        px(center - 2, 11 - bob, 4, 2, '#8a6a3a');
      }
    } else if (dir === 'up') {
      px(center - 5, 3 - bob, 10, 7, '#26232f');
      px(center - 5, 3 - bob, 2, 7, '#3a3547');
      px(center + 3, 3 - bob, 2, 7, '#14121c');
      px(center - 4, 4 - bob, 8, 1, '#3a3547');
      px(center - 4, 13 - bob, 1, 2, '#4b505c');
      px(center + 2, 16 - bob, 1, 2, '#4b505c');
      px(center + 6, 6 - bob, 2, 12, '#c3cad6');
      px(center + 6, 6 - bob, 1, 12, '#e8eef5');
      px(center + 5, 16 - bob, 4, 2, '#8a6a3a');
      if (attack) {
        px(center - 1, 2 - bob, 2, 10, '#c3cad6');
        px(center - 1, 2 - bob, 1, 10, '#e8eef5');
      }
    } else {
      px(center - 4, 3 - bob, 9, 7, '#26232f');
      px(center - 3, 2 - bob, 8, 2, '#26232f');
      px(center - 4, 3 - bob, 2, 7, '#3a3547');
      px(center + 3, 2 - bob, 2, 9, '#14121c');
      px(center + 3, 6 - bob, 5, 5, '#c9a27e');
      px(center + 7, 8 - bob, 2, 2, '#c9a27e');
      px(center + 3, 6 - bob, 5, 1, '#e0bd97');
      px(center + 4, 7 - bob, 1, 1, '#14121c');
      px(center - 9, 12 - bob, 3, 8, '#4b505c');
      px(center - 9, 12 - bob, 1, 8, '#7a7f8c');
      px(center - 8, 8 - bob, 2, 12, '#c3cad6');
      px(center - 8, 8 - bob, 1, 12, '#e8eef5');
      px(center - 9, 18 - bob, 4, 2, '#8a6a3a');
      if (attack) {
        px(center + 6, 14 - bob, 8, 2, '#c3cad6');
        px(center + 6, 14 - bob, 8, 1, '#e8eef5');
        px(center + 5, 13 - bob, 2, 4, '#8a6a3a');
        px(center + 6, 12 - bob, 4, 3, '#c9a27e');
      }
    }
    heroCache[key] = c;
    return c;
  }
  function makeWretch() {
    const c = document.createElement('canvas');
    c.width = 24; c.height = 24;
    const g = c.getContext('2d');
    const px = (x, y, w, h, color) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
    px(7, 19, 4, 5, '#4c5a42');
    px(13, 19, 4, 5, '#4c5a42');
    px(6, 23, 5, 1, '#14121c');
    px(13, 23, 5, 1, '#14121c');
    for (let y = 9; y < 20; y++) {
      const half = 4 + Math.round((y - 9) / 11 * 2);
      const x0 = 12 - half, x1 = 12 + half;
      px(x0, y, x1 - x0, 1, '#6a7a5a');
      px(x0, y, 2, 1, '#8a9a72');
      px(x1 - 2, y, 2, 1, '#4c5a42');
    }
    px(3, 11, 3, 10, '#6a7a5a');
    px(18, 11, 3, 10, '#6a7a5a');
    px(3, 11, 1, 10, '#8a9a72');
    px(20, 11, 1, 10, '#4c5a42');
    px(2, 20, 4, 2, '#4c5a42');
    px(18, 20, 4, 2, '#4c5a42');
    px(7, 2, 10, 8, '#6a7a5a');
    px(8, 1, 8, 2, '#6a7a5a');
    px(8, 3, 8, 5, '#4c5a42');
    px(9, 5, 6, 4, '#6a7a5a');
    px(10, 6, 1, 1, '#a33b3b');
    px(13, 6, 1, 1, '#a33b3b');
    px(9, 5, 6, 1, '#8a9a72');
    return c;
  }
  function makeHound() {
    const c = document.createElement('canvas');
    c.width = 24; c.height = 24;
    const g = c.getContext('2d');
    const px = (x, y, w, h, color) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
    px(6, 18, 3, 6, '#2b2b33');
    px(15, 18, 3, 6, '#2b2b33');
    px(5, 23, 4, 1, '#14121c');
    px(15, 23, 4, 1, '#14121c');
    px(5, 10, 15, 9, '#2b2b33');
    px(6, 10, 13, 2, '#43434f');
    px(6, 16, 13, 2, '#1c1c26');
    px(2, 8, 7, 7, '#2b2b33');
    px(3, 9, 5, 2, '#43434f');
    px(2, 12, 4, 2, '#43434f');
    px(4, 10, 1, 1, '#e0653a');
    px(6, 5, 2, 4, '#2b2b33');
    px(20, 9, 3, 2, '#2b2b33');
    px(22, 7, 2, 3, '#43434f');
    px(7, 9, 10, 1, '#43434f');
    return c;
  }
  function makeWarden() {
    const c = document.createElement('canvas');
    c.width = 32; c.height = 32;
    const g = c.getContext('2d');
    const px = (x, y, w, h, color) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
    px(9, 25, 5, 7, '#3a3a44');
    px(18, 25, 5, 7, '#3a3a44');
    px(8, 31, 6, 1, '#14121c');
    px(18, 31, 6, 1, '#14121c');
    for (let y = 12; y < 26; y++) {
      const half = 7 + Math.round((y - 12) / 14 * 2);
      const x0 = 16 - half, x1 = 16 + half;
      px(x0, y, x1 - x0, 1, '#5d5d66');
      px(x0, y, 2, 1, '#8a8a96');
      px(x1 - 2, y, 2, 1, '#3a3a44');
    }
    px(8, 21, 16, 2, '#5a4632');
    px(4, 12, 6, 5, '#5d5d66');
    px(22, 12, 6, 5, '#5d5d66');
    px(4, 12, 6, 1, '#8a8a96');
    px(22, 12, 6, 1, '#8a8a96');
    px(10, 2, 12, 10, '#5d5d66');
    px(11, 1, 10, 2, '#5d5d66');
    px(11, 4, 10, 5, '#3a3a44');
    px(12, 5, 2, 2, '#a33b3b');
    px(18, 5, 2, 2, '#a33b3b');
    px(10, 2, 2, 10, '#8a8a96');
    px(27, 8, 3, 18, '#c3cad6');
    px(27, 8, 1, 18, '#e8eef5');
    px(26, 24, 5, 2, '#8a6a3a');
    return c;
  }
  function makeSlime() {
    const c = document.createElement('canvas');
    c.width = 24; c.height = 24;
    const g = c.getContext('2d');
    const px = (x, y, w, h, color) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
    for (let y = 8; y < 22; y++) {
      const t = (y - 8) / 14;
      const half = Math.round(4 + Math.sin(t * Math.PI) * 6);
      const x0 = 12 - half, x1 = 12 + half;
      px(x0, y, x1 - x0, 1, '#4caf50');
      px(x0, y, 2, 1, '#81c784');
      px(x1 - 2, y, 2, 1, '#2e7d32');
    }
    px(9, 12, 2, 2, '#14121c');
    px(14, 12, 2, 2, '#14121c');
    px(9, 12, 1, 1, '#ffffff');
    px(14, 12, 1, 1, '#ffffff');
    px(11, 16, 3, 1, '#2e7d32');
    px(8, 9, 3, 2, '#a5d6a7');
    return c;
  }
  function makeBat() {
    const c = document.createElement('canvas');
    c.width = 24; c.height = 24;
    const g = c.getContext('2d');
    const px = (x, y, w, h, color) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
    px(1, 8, 7, 3, '#3a3547');
    px(16, 8, 7, 3, '#3a3547');
    px(2, 11, 5, 3, '#26232f');
    px(17, 11, 5, 3, '#26232f');
    px(3, 14, 3, 2, '#26232f');
    px(18, 14, 3, 2, '#26232f');
    px(1, 8, 7, 1, '#4b505c');
    px(16, 8, 7, 1, '#4b505c');
    px(9, 8, 6, 10, '#26232f');
    px(10, 8, 4, 2, '#3a3547');
    px(9, 5, 6, 5, '#26232f');
    px(9, 3, 2, 3, '#26232f');
    px(13, 3, 2, 3, '#26232f');
    px(10, 7, 1, 1, '#e0653a');
    px(13, 7, 1, 1, '#e0653a');
    px(10, 11, 1, 2, '#d8d2b0');
    px(13, 11, 1, 2, '#d8d2b0');
    return c;
  }
  function makeGolem() {
    const c = document.createElement('canvas');
    c.width = 32; c.height = 32;
    const g = c.getContext('2d');
    const px = (x, y, w, h, color) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
    px(8, 25, 6, 7, '#4a4a52');
    px(18, 25, 6, 7, '#4a4a52');
    px(7, 31, 7, 1, '#14121c');
    px(18, 31, 7, 1, '#14121c');
    for (let y = 10; y < 26; y++) {
      const half = 8 + Math.round((y - 10) / 16 * 2);
      const x0 = 16 - half, x1 = 16 + half;
      px(x0, y, x1 - x0, 1, '#6a6a72');
      px(x0, y, 2, 1, '#8a8a96');
      px(x1 - 2, y, 2, 1, '#4a4a52');
    }
    px(12, 14, 1, 6, '#4a4a52');
    px(19, 18, 1, 5, '#4a4a52');
    px(2, 12, 5, 12, '#6a6a72');
    px(25, 12, 5, 12, '#6a6a72');
    px(2, 12, 2, 12, '#8a8a96');
    px(29, 12, 2, 12, '#4a4a52');
    px(1, 22, 6, 4, '#4a4a52');
    px(25, 22, 6, 4, '#4a4a52');
    px(11, 2, 10, 8, '#6a6a72');
    px(12, 1, 8, 2, '#6a6a72');
    px(12, 4, 8, 4, '#4a4a52');
    px(13, 5, 2, 2, '#29b6f6');
    px(17, 5, 2, 2, '#29b6f6');
    px(11, 2, 2, 8, '#8a8a96');
    return c;
  }
  const enemyCache = {};
  function getEnemySprite(e) {
    const key = e.def.key;
    if (!enemyCache[key]) {
      if (key === 'wretch') enemyCache[key] = makeWretch();
      else if (key === 'hound') enemyCache[key] = makeHound();
      else if (key === 'slime') enemyCache[key] = makeSlime();
      else if (key === 'bat') enemyCache[key] = makeBat();
      else if (key === 'golem') enemyCache[key] = makeGolem();
      else enemyCache[key] = makeWarden();
    }
    return enemyCache[key];
  }
  const npcCache = {};
  function getNPCSprite(variant) {
    if (npcCache[variant]) return npcCache[variant];
    const c = document.createElement('canvas');
    c.width = 24; c.height = 24;
    const g = c.getContext('2d');
    const px = (x, y, w, h, color) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
    const hair = variant === 1 ? '#e0653a' : '#4caf50';
    const hairDark = variant === 1 ? '#a33b3b' : '#2e7d32';
    const shirt = variant === 1 ? '#4caf50' : '#2196f3';
    const shirtLight = variant === 1 ? '#81c784' : '#64b5f6';
    const shirtDark = variant === 1 ? '#2e7d32' : '#1565c0';
    px(8, 19, 4, 5, '#35322c');
    px(13, 19, 4, 5, '#35322c');
    px(7, 23, 5, 1, '#14121c');
    px(13, 23, 5, 1, '#14121c');
    for (let y = 10; y < 20; y++) {
      const half = 4 + Math.round((y - 10) / 10 * 2);
      const x0 = 12 - half, x1 = 12 + half;
      px(x0, y, x1 - x0, 1, shirt);
      px(x0, y, 2, 1, shirtLight);
      px(x1 - 2, y, 2, 1, shirtDark);
    }
    px(5, 12, 3, 7, shirt);
    px(16, 12, 3, 7, shirt);
    px(5, 12, 1, 7, shirtLight);
    px(18, 12, 1, 7, shirtDark);
    px(5, 18, 3, 2, '#c9a27e');
    px(16, 18, 3, 2, '#c9a27e');
    px(7, 17, 10, 2, '#5a4632');
    px(8, 3, 8, 7, hair);
    px(9, 2, 6, 2, hair);
    px(9, 5, 6, 4, '#c9a27e');
    px(9, 5, 6, 1, '#e0bd97');
    px(10, 6, 1, 1, '#14121c');
    px(13, 6, 1, 1, '#14121c');
    px(8, 3, 2, 7, hairDark);
    px(9, 2, 6, 1, hairDark);
    npcCache[variant] = c;
    return c;
  }
  const propCache = {};
  function makeWindmillFrames() {
    const frames = [];
    for (let f = 0; f < 4; f++) {
      const c = document.createElement('canvas');
      c.width = 48; c.height = 56;
      const g = c.getContext('2d');
      const px = (x, y, w, h, color) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
      px(4, 50, 40, 6, 'rgba(0,0,0,0.20)');
      px(10, 18, 28, 34, '#9e9e9e');
      px(10, 18, 3, 34, '#b0b0b0');
      px(35, 18, 3, 34, '#7a7a7a');
      for (let y = 22; y < 50; y += 6) px(10, y, 28, 1, '#7a7a7a');
      for (let y = 8; y < 20; y++) {
        const half = 4 + (y - 8) * 1.4;
        const x0 = Math.round(24 - half), x1 = Math.round(24 + half);
        px(x0, y, x1 - x0, 1, y % 4 === 0 ? '#a83c3c' : '#c0504d');
      }
      px(8, 18, 32, 2, '#7e2d2d');
      px(20, 36, 8, 16, '#4e342e');
      px(21, 37, 6, 14, '#8d5a3b');
      px(20, 24, 8, 6, '#3e2723');
      px(21, 25, 6, 4, '#ffd54f');
      px(21, 17, 6, 6, '#5d3a1a');
      const angle = f * Math.PI / 2;
      const drawBlade = (a) => {
        const x1 = 24 + Math.cos(a) * 20, y1 = 20 + Math.sin(a) * 20;
        for (let i = 0; i <= 24; i++) {
          const t = i / 24;
          const x = Math.round(24 + (x1 - 24) * t), y = Math.round(20 + (y1 - 20) * t);
          px(x - 1, y - 1, 3, 3, '#8d5a3b');
          px(x, y, 2, 2, '#d8d2b0');
        }
      };
      drawBlade(angle);
      drawBlade(angle + Math.PI);
      drawBlade(angle + Math.PI / 2);
      drawBlade(angle + Math.PI * 1.5);
      px(22, 18, 4, 4, '#3e2723');
      frames.push(c);
    }
    return frames;
  }
  function preparePropArt() {
    const c1 = document.createElement('canvas');
    c1.width = 16; c1.height = 24;
    const g1 = c1.getContext('2d');
    const p1 = (x, y, w, h, color) => { g1.fillStyle = color; g1.fillRect(x, y, w, h); };
    p1(7, 8, 2, 15, '#5d3a1a');
    p1(5, 22, 6, 2, '#3e2723');
    p1(4, 2, 8, 8, '#3e2723');
    p1(6, 4, 4, 4, '#e8c95a');
    p1(7, 5, 2, 2, '#fff3b0');
    p1(3, 0, 10, 2, '#3e2723');
    propCache.lantern = c1;
    const c2 = document.createElement('canvas');
    c2.width = 16; c2.height = 16;
    const g2 = c2.getContext('2d');
    const p2 = (x, y, w, h, color) => { g2.fillStyle = color; g2.fillRect(x, y, w, h); };
    p2(3, 12, 10, 3, '#6b4a2a');
    p2(4, 10, 8, 2, '#8d5a3b');
    p2(5, 6, 6, 5, '#e0653a');
    p2(6, 3, 4, 4, '#e8c95a');
    p2(7, 1, 2, 3, '#fff3b0');
    p2(2, 13, 2, 2, '#55555e');
    p2(12, 13, 2, 2, '#55555e');
    propCache.campfire = c2;
    const c3 = document.createElement('canvas');
    c3.width = 16; c3.height = 16;
    const g3 = c3.getContext('2d');
    const p3 = (x, y, w, h, color) => { g3.fillStyle = color; g3.fillRect(x, y, w, h); };
    p3(3, 8, 10, 7, '#d7b56d');
    p3(4, 5, 8, 4, '#e6c988');
    p3(6, 3, 4, 3, '#f0d89a');
    p3(3, 11, 10, 1, '#c29b5a');
    p3(5, 8, 1, 5, '#c29b5a');
    p3(10, 8, 1, 5, '#c29b5a');
    propCache.haystack = c3;
    const c4 = document.createElement('canvas');
    c4.width = 16; c4.height = 16;
    const g4 = c4.getContext('2d');
    const p4 = (x, y, w, h, color) => { g4.fillStyle = color; g4.fillRect(x, y, w, h); };
    p4(2, 10, 12, 5, '#5d3a1a');
    p4(3, 6, 10, 4, '#6b4a2a');
    p4(4, 3, 8, 3, '#8d5a3b');
    p4(4, 11, 3, 3, '#3e2723');
    p4(9, 11, 3, 3, '#3e2723');
    p4(5, 7, 3, 2, '#3e2723');
    p4(10, 7, 2, 2, '#3e2723');
    propCache.woodpile = c4;
    const c5 = document.createElement('canvas');
    c5.width = 16; c5.height = 16;
    const g5 = c5.getContext('2d');
    const p5 = (x, y, w, h, color) => { g5.fillStyle = color; g5.fillRect(x, y, w, h); };
    p5(3, 1, 10, 2, '#5d3a1a');
    p5(4, 3, 8, 10, '#a33b3b');
    p5(4, 3, 2, 10, '#c0504d');
    p5(10, 3, 2, 10, '#7e2d2d');
    p5(6, 13, 4, 2, '#a33b3b');
    p5(7, 6, 2, 4, '#e8c95a');
    propCache.banner = c5;
    const c6 = document.createElement('canvas');
    c6.width = 16; c6.height = 16;
    const g6 = c6.getContext('2d');
    const p6 = (x, y, w, h, color) => { g6.fillStyle = color; g6.fillRect(x, y, w, h); };
    p6(0, 0, 16, 16, '#7e2d2d');
    p6(1, 0, 14, 16, '#a33b3b');
    p6(3, 0, 1, 16, '#e8c95a');
    p6(12, 0, 1, 16, '#e8c95a');
    p6(7, 0, 2, 16, '#c0504d');
    propCache.carpet = c6;
    const c7 = document.createElement('canvas');
    c7.width = 16; c7.height = 16;
    const g7 = c7.getContext('2d');
    const p7 = (x, y, w, h, color) => { g7.fillStyle = color; g7.fillRect(x, y, w, h); };
    for (let y = 1; y < 15; y += 4) {
      p7(7, y, 2, 3, '#8f8a9d');
      p7(7, y + 1, 2, 1, '#55555e');
    }
    propCache.chain = c7;
    const c8 = document.createElement('canvas');
    c8.width = 16; c8.height = 16;
    const g8 = c8.getContext('2d');
    const p8 = (x, y, w, h, color) => { g8.fillStyle = color; g8.fillRect(x, y, w, h); };
    p8(4, 8, 8, 6, '#4caf50');
    p8(3, 10, 10, 4, '#4caf50');
    p8(5, 6, 6, 3, '#66bb6a');
    p8(4, 8, 2, 6, '#81c784');
    p8(12, 10, 2, 4, '#2e7d32');
    p8(6, 9, 1, 1, '#a33b3b');
    p8(10, 11, 1, 1, '#a33b3b');
    p8(8, 13, 1, 1, '#a33b3b');
    p8(4, 14, 8, 1, '#2e7d32');
    propCache.bush = c8;
    const c9 = document.createElement('canvas');
    c9.width = 16; c9.height = 16;
    const g9 = c9.getContext('2d');
    const p9 = (x, y, w, h, color) => { g9.fillStyle = color; g9.fillRect(x, y, w, h); };
    p9(4, 10, 8, 4, '#55555e');
    p9(3, 9, 10, 2, '#8f8a9d');
    p9(5, 12, 6, 2, '#3a3a44');
    p9(5, 14, 2, 2, '#3a3a44');
    p9(9, 14, 2, 2, '#3a3a44');
    p9(6, 4, 4, 6, '#e0653a');
    p9(7, 2, 2, 4, '#e8c95a');
    p9(7, 5, 2, 2, '#fff3b0');
    propCache.brazier = c9;
    const c10 = document.createElement('canvas');
    c10.width = 16; c10.height = 24;
    const g10 = c10.getContext('2d');
    const p10 = (x, y, w, h, color) => { g10.fillStyle = color; g10.fillRect(x, y, w, h); };
    p10(5, 2, 6, 18, '#3a3a44');
    p10(6, 2, 4, 18, '#5d5d66');
    p10(5, 2, 1, 18, '#8a8a96');
    p10(10, 2, 1, 18, '#26232f');
    p10(6, 0, 4, 2, '#5d5d66');
    p10(7, 5, 2, 1, '#b06ab0');
    p10(7, 9, 2, 1, '#b06ab0');
    p10(7, 13, 2, 1, '#b06ab0');
    p10(3, 20, 10, 4, '#4a4a52');
    p10(3, 20, 10, 1, '#5d5d66');
    propCache.obelisk = c10;
    const c11 = document.createElement('canvas');
    c11.width = 16; c11.height = 24;
    const g11 = c11.getContext('2d');
    const p11 = (x, y, w, h, color) => { g11.fillStyle = color; g11.fillRect(x, y, w, h); };
    p11(4, 4, 8, 18, '#9e9e9e');
    p11(4, 4, 2, 18, '#b0b0b0');
    p11(10, 4, 2, 18, '#7a7a7a');
    p11(4, 4, 5, 2, '#9e9e9e');
    p11(11, 4, 1, 4, '#9e9e9e');
    p11(6, 8, 1, 6, '#7a7a7a');
    p11(9, 12, 1, 5, '#7a7a7a');
    p11(2, 20, 12, 4, '#7a7a7a');
    p11(2, 20, 12, 1, '#9e9e9e');
    propCache.ruin = c11;
    propCache.windmill = makeWindmillFrames();
    const c12 = document.createElement('canvas');
    c12.width = 24; c12.height = 24;
    const g12 = c12.getContext('2d');
    const p12 = (x, y, w, h, color) => { g12.fillStyle = color; g12.fillRect(x, y, w, h); };
    p12(2, 20, 20, 4, 'rgba(0,0,0,0.20)');
    p12(2, 6, 12, 16, '#7a7a7a');
    p12(2, 6, 3, 16, '#9e9e9e');
    p12(11, 6, 3, 16, '#5d5d66');
    p12(4, 10, 8, 8, '#3e2723');
    p12(5, 12, 6, 5, '#e0653a');
    p12(6, 13, 4, 3, '#e8c95a');
    p12(7, 14, 2, 2, '#fff3b0');
    p12(4, 0, 8, 6, '#7a7a7a');
    p12(4, 0, 8, 1, '#9e9e9e');
    p12(15, 14, 8, 3, '#3a3a44');
    p12(16, 13, 6, 2, '#5d5d66');
    p12(17, 17, 4, 4, '#3a3a44');
    p12(15, 21, 8, 2, '#26232f');
    propCache.forge = c12;
  }
  function makeCabin() {
    const c = document.createElement('canvas');
    c.width = 32; c.height = 40;
    const g = c.getContext('2d');
    const px = (x, y, w, h, color) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
    px(2, 34, 28, 5, 'rgba(0,0,0,0.20)');
    px(4, 16, 24, 20, '#8d5a3b');
    for (let x = 6; x < 28; x += 5) {
      px(x, 16, 3, 20, '#a06a43');
      px(x + 3, 16, 1, 20, '#6b4226');
    }
    for (let y = 2; y < 18; y++) {
      const half = 3 + (y - 2) * 1.1;
      const x0 = Math.round(16 - half), x1 = Math.round(16 + half);
      px(x0, y, x1 - x0, 1, y % 4 === 0 ? '#a07830' : '#c29b4a');
      px(x0 + 1, y, 2, 1, '#e6c988');
    }
    px(2, 16, 28, 2, '#7a5a20');
    px(12, 24, 8, 12, '#4e342e');
    px(13, 25, 6, 10, '#6b4226');
    px(6, 20, 6, 5, '#3e2723');
    px(7, 21, 4, 3, '#ffd54f');
    return c;
  }
  function prepareBuildings() {
    buildingCache.house = makeHouse(1);
    buildingCache.house2 = makeHouse(2);
    buildingCache.barn = makeBarn();
    buildingCache.stall = makeStall();
    buildingCache.well = makeWell();
    buildingCache.clothesline = makeClothesline();
    buildingCache.tower = makeTower();
    buildingCache.cabin = makeCabin();
  }
  function buildTiles() {
    for (let v = 0; v < 5; v++) {
      tileCache['grass' + v] = makeTile((g) => {
        g.fillStyle = '#8bc34a';
        g.fillRect(0, 0, TILE, TILE);
        let seed = v * 97 + 13;
        const rnd = () => {
          seed = (seed * 16807) % 2147483647;
          return seed / 2147483647;
        };
        for (let i = 0; i < 26; i++) {
          const x = Math.floor(rnd() * TILE);
          const y = Math.floor(rnd() * TILE);
          const r = rnd();
          g.fillStyle = r < 0.45 ? '#aed581' : (r < 0.8 ? '#689f38' : '#7cb342');
          g.fillRect(x, y, 1, r < 0.45 ? 2 : 1);
        }
      });
    }
    tileCache.dirt = makeTile((g) => {
      g.fillStyle = '#d7b56d';
      g.fillRect(0, 0, TILE, TILE);
      let seed = 41;
      const rnd = () => {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
      };
      for (let i = 0; i < 22; i++) {
        const x = Math.floor(rnd() * TILE);
        const y = Math.floor(rnd() * TILE);
        g.fillStyle = rnd() < 0.5 ? '#e6c988' : '#c29b5a';
        g.fillRect(x, y, 1, 1);
      }
    });
    tileCache.wall = makeTile(drawWallBase);
    tileCache.wallMoss = makeTile((g) => {
      drawWallBase(g);
      g.fillStyle = '#2e3b32';
      g.fillRect(0, 12, TILE, 4);
      g.fillRect(2, 9, 3, 3);
      g.fillRect(11, 13, 4, 3);
    });
    tileCache.cracked = makeTile((g) => {
      drawWallBase(g);
      g.strokeStyle = '#14121c';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(4, 2); g.lineTo(7, 7); g.lineTo(5, 12); g.lineTo(9, 15);
      g.moveTo(12, 3); g.lineTo(9, 8); g.lineTo(13, 12);
      g.stroke();
    });
    tileCache.gap = makeTile((g) => {
      g.fillStyle = '#0a0a0f';
      g.fillRect(0, 0, TILE, TILE);
      g.fillStyle = '#3a2e22';
      g.fillRect(0, 0, 2, TILE);
      g.fillRect(14, 0, 2, TILE);
      g.fillRect(2, 3, 4, 2);
      g.fillRect(10, 11, 4, 2);
    });
    const floorBase = (g) => {
      g.fillStyle = '#3a3a42';
      g.fillRect(0, 0, TILE, TILE);
      g.fillStyle = '#45454e';
      g.fillRect(0, 0, TILE, 1);
      g.fillRect(0, 0, 1, TILE);
      g.fillStyle = '#33333a';
      g.fillRect(0, 15, TILE, 1);
      g.fillRect(15, 0, 1, TILE);
    };
    tileCache.floor = makeTile(floorBase);
    tileCache.floor1 = makeTile((g) => {
      floorBase(g);
      g.strokeStyle = '#33333a';
      g.beginPath();
      g.moveTo(3, 4); g.lineTo(8, 9); g.lineTo(6, 14);
      g.moveTo(11, 2); g.lineTo(13, 7);
      g.stroke();
    });
    tileCache.floor2 = makeTile((g) => {
      floorBase(g);
      g.fillStyle = '#2e3b32';
      g.fillRect(2, 12, 5, 3);
      g.fillRect(10, 3, 4, 2);
      g.fillRect(12, 10, 3, 4);
    });
    for (let f = 0; f < 2; f++) {
      tileCache['water' + f] = makeTile((g) => {
        g.fillStyle = '#22334a';
        g.fillRect(0, 0, TILE, TILE);
        g.fillStyle = '#2c4260';
        for (let y = 2; y < TILE; y += 5) {
          const off = ((Math.floor(y / 5) + f) % 2) ? 4 : 0;
          g.fillRect(off, y, 6, 1);
          g.fillRect((off + 9) % TILE, y, 4, 1);
        }
      });
    }
    tileCache.void = makeTile((g) => {
      g.fillStyle = '#0a0a0f';
      g.fillRect(0, 0, TILE, TILE);
    });
    treeCache.push(makeBigTree(1), makeBigTree(2));
  }

  // ---------- map ----------
  const SOLID = new Set(['#', 'T', '~', ' ', '%', '_']);
  let grid = [];
  let enemySpawns = [];
  let spawnPoint = { x: 20, y: 24 };
  let fountainTiles = [];
  function parseMap() {
    grid = [];
    enemySpawns = [];
    fountainTiles = [];
    D.MAP_RAW.forEach((row, y) => {
      const clean = row.replace(/ /g, '');
      const line = [];
      for (let x = 0; x < clean.length; x++) {
        let ch = clean[x];
        if (ch === 'S') { spawnPoint = { x, y }; ch = '.'; }
        else if (ch === 'F') { fountainTiles.push({ x, y }); ch = '.'; }
        else if (D.ENEMY_DEFS[ch]) { enemySpawns.push({ x, y, code: ch }); ch = '.'; }
        line.push(ch);
      }
      grid.push(line);
    });
    enemySpawns = enemySpawns.concat(D.EXTRA_ENEMIES || []);
  }
  function isSolidTile(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) return true;
    return SOLID.has(grid[ty][tx]);
  }
  function boxSolid(x, y, ignoreGaps = false) {
    const bx = x + 3, by = y + 3, bw = 10, bh = 10;
    const x0 = Math.floor(bx / TILE), y0 = Math.floor(by / TILE);
    const x1 = Math.floor((bx + bw - 1) / TILE), y1 = Math.floor((by + bh - 1) / TILE);
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) return true;
        const ch = grid[ty][tx];
        if (SOLID.has(ch) && !(ignoreGaps && ch === '_')) return true;
        if (G.solidProps.has(tx + ',' + ty)) return true;
      }
    }
    return false;
  }

  // ---------- state ----------
  const G = {
    mode: 'title',
    time: 0,
    titleCursor: 0,
    hero: null,
    player: { x: 0, y: 0, dir: 'down', fx: 0, fy: 1, moving: false, walkPhase: 0,
      attackAnim: 0, spinAnim: 0, iframe: 0, hurtFlash: 0,
      dashTime: 0, dashFX: 0, dashFY: 1, dashStartX: 0, dashStartY: 0 },
    cd: { attack: 0, fire: 0, spin: 0, heal: 0, elixir: 0, dash: 0 },
    camera: { x: 0, y: 0 },
    enemies: [],
    chests: [],
    projectiles: [],
    floats: [],
    drop: null,
    fountains: [],
    lastFountain: { x: 20, y: 22 },
    props: [],
    solidProps: new Set(),
    bossDefeated: false,
    abilities: { dash: false, hammer: false },
    brokenRocks: [],
    shake: 0,
    toast: null,
    menu: null,
    invCursor: 0,
    visited: new Set(),
  };

  function freshHero() {
    return {
      level: 1, maxHp: 24, hp: 24, maxMp: 8, mp: 8, atk: 5, def: 2,
      souls: 0,
      inventory: freshInventory(),
    };
  }
  function freshInventory() {
    const inv = [{ id: 'elixir', count: 2 }, { id: 'ether', count: 1 }, { id: 'rusty', equipped: true }];
    while (inv.length < 12) inv.push(null);
    return inv;
  }
  function toast(text) { G.toast = { text, until: G.time + 4 }; }
  function addFloat(x, y, text, color) {
    G.floats.push({ x, y, text, color, t0: G.time });
  }
  function spawnEnemies() {
    G.enemies = enemySpawns.map((s) => {
      const def = D.ENEMY_DEFS[s.code];
      return {
        code: s.code, def, name: def.name,
        x: s.x * TILE, y: s.y * TILE,
        hp: def.hp, maxHp: def.hp,
        attackCd: randInt(0, 500) / 1000,
        windup: 0, slam: false, bossTurn: 0, hurtFlash: 0,
        wanderTimer: 0, wanderFX: 0, wanderFY: 0,
      };
    });
    if (G.bossDefeated) G.enemies = G.enemies.filter((e) => !e.def.boss);
  }
  function spawnChests() {
    G.chests = D.CHESTS.map((c) => ({ ...c, opened: false }));
  }
  function setupFountains() {
    G.fountains = fountainTiles.map((t) => ({ ...t }));
    if (!G.lastFountain && G.fountains.length) {
      let best = G.fountains[0];
      let bd = Infinity;
      for (const f of G.fountains) {
        const d = dist(f.x, f.y, spawnPoint.x, spawnPoint.y);
        if (d < bd) { bd = d; best = f; }
      }
      G.lastFountain = { ...best };
    }
  }
  function spawnProps() {
    G.props = D.PROPS.map((p) => ({ ...p }));
    const solid = new Set(['barrel', 'crate', 'pillar', 'fence', 'house', 'house2', 'barn', 'stall', 'well', 'statue', 'tower', 'obelisk', 'ruin', 'windmill', 'forge', 'cabin']);
    G.solidProps = new Set();
    for (const p of D.PROPS) {
      if (!solid.has(p.type)) continue;
      const w = p.w || 1, h = p.h || 1;
      for (let yy = 0; yy < h; yy++) {
        for (let xx = 0; xx < w; xx++) G.solidProps.add((p.x + xx) + ',' + (p.y + yy));
      }
    }
  }
  function resetCd() {
    for (const k of Object.keys(G.cd)) G.cd[k] = 0;
  }
  function newGame() {
    G.hero = freshHero();
    G.bossDefeated = false;
    G.abilities = { dash: false, hammer: false };
    G.brokenRocks = [];
    G.drop = null;
    G.projectiles = [];
    G.floats = [];
    G.visited = new Set();
    parseMap();
    G.lastFountain = null;
    setupFountains();
    spawnProps();
    spawnEnemies();
    spawnChests();
    resetCd();
    G.player.x = spawnPoint.x * TILE;
    G.player.y = spawnPoint.y * TILE;
    G.player.dir = 'down';
    G.player.fx = 0;
    G.player.fy = 1;
    G.player.dashTime = 0;
    G.player.iframe = 0;
    G.mode = 'explore';
    toast('Замок на севере заперт треснувшими скалами. Исследуй окрестности.');
    updateHUD();
  }

  // ---------- save / load ----------
  function save() {
    if (!G.hero) return;
    const data = {
      hero: G.hero,
      lastFountain: G.lastFountain,
      bossDefeated: G.bossDefeated,
      drop: G.drop,
      player: { x: G.player.x, y: G.player.y },
      abilities: G.abilities,
      brokenRocks: G.brokenRocks,
      openedChests: G.chests.filter((c) => c.opened).map((c) => c.id),
      visited: [...G.visited],
    };
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch (e) { /* нет хранилища */ }
  }
  function hasSave() {
    try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; }
  }
  function loadGame() {
    let data = null;
    try { data = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { data = null; }
    if (!data) { newGame(); return; }
    G.hero = data.hero;
    G.lastFountain = data.lastFountain || null;
    G.bossDefeated = !!data.bossDefeated;
    G.drop = data.drop || null;
    if (G.drop) G.drop.t0 = G.time;
    G.abilities = data.abilities || { dash: false, hammer: false };
    G.brokenRocks = data.brokenRocks || [];
    G.visited = new Set(data.visited || []);
    parseMap();
    for (const [x, y] of G.brokenRocks) grid[y][x] = '.';
    setupFountains();
    spawnProps();
    spawnEnemies();
    spawnChests();
    const opened = data.openedChests || [];
    for (const c of G.chests) c.opened = opened.includes(c.id);
    G.projectiles = [];
    G.floats = [];
    resetCd();
    G.player.x = data.player.x;
    G.player.y = data.player.y;
    G.player.dir = 'down';
    G.player.fx = 0;
    G.player.fy = 1;
    G.player.dashTime = 0;
    G.player.iframe = 0;
    G.mode = 'explore';
    toast('Путь вспомнен. Фонтан ждёт.');
    updateHUD();
  }
  function titleItems() {
    const items = [{ label: 'Новая игра', action: newGame }];
    if (hasSave()) items.push({ label: 'Продолжить', action: loadGame });
    return items;
  }

  function countItem(id) {
    const slot = G.hero.inventory.find((s) => s && s.id === id);
    return slot ? (slot.count || 1) : 0;
  }
  function canAddItem(id) {
    const def = D.ITEM_DEFS[id];
    if (def.type === 'weapon') return G.hero.inventory.some((s) => !s);
    return G.hero.inventory.some((s) => s && s.id === id) || G.hero.inventory.some((s) => !s);
  }
  function addItem(id, n = 1) {
    if (!canAddItem(id)) return false;
    const def = D.ITEM_DEFS[id];
    if (def.type === 'weapon') {
      const idx = G.hero.inventory.findIndex((s) => !s);
      G.hero.inventory[idx] = { id };
    } else {
      const slot = G.hero.inventory.find((s) => s && s.id === id);
      if (slot) slot.count = (slot.count || 1) + n;
      else {
        const idx = G.hero.inventory.findIndex((s) => !s);
        G.hero.inventory[idx] = { id, count: n };
      }
    }
    updateHUD();
    return true;
  }
  function equippedWeapon() {
    const slot = G.hero.inventory.find((s) => s && s.equipped);
    return slot ? D.ITEM_DEFS[slot.id] : null;
  }
  function heroAtk() {
    const w = equippedWeapon();
    return G.hero.atk + (w && w.atk ? w.atk : 0);
  }
  function updateHUD() {
    const h = G.hero;
    if (!h) {
      hud.level.textContent = '';
      hud.hp.textContent = '';
      hud.mp.textContent = '';
      hud.souls.textContent = '';
      hud.items.textContent = '';
      return;
    }
    hud.level.textContent = `Ур. ${h.level}`;
    hud.hp.textContent = `❤ ${h.hp}/${h.maxHp}`;
    hud.mp.textContent = `MP ${h.mp}/${h.maxMp}`;
    hud.souls.textContent = `Души: ${h.souls}`;
    hud.items.textContent = `Эликсир ×${countItem('elixir')} · Эфир ×${countItem('ether')}`;
  }

  // ---------- player ----------
  function movePlayer(dt) {
    const p = G.player;
    let dx = 0, dy = 0;
    if (keys.has('ArrowLeft') || keys.has('a')) dx--;
    if (keys.has('ArrowRight') || keys.has('d')) dx++;
    if (keys.has('ArrowUp') || keys.has('w')) dy--;
    if (keys.has('ArrowDown') || keys.has('s')) dy++;
    p.moving = !!(dx || dy);
    if (p.moving) p.walkPhase += dt;
    else p.walkPhase = 0;
    if (dx && dy) { dx *= 0.7071; dy *= 0.7071; }
    if (dx || dy) {
      const len = Math.hypot(dx, dy) || 1;
      p.fx = dx / len;
      p.fy = dy / len;
      if (dx < 0) p.dir = 'left';
      else if (dx > 0) p.dir = 'right';
      else if (dy < 0) p.dir = 'up';
      else if (dy > 0) p.dir = 'down';
    }
    const speed = 64;
    const nx = p.x + dx * speed * dt;
    if (!boxSolid(nx, p.y)) p.x = nx;
    const ny = p.y + dy * speed * dt;
    if (!boxSolid(p.x, ny)) p.y = ny;
    p.x = clamp(p.x, 0, MAP_W * TILE - TILE);
    p.y = clamp(p.y, 0, MAP_H * TILE - TILE);
  }
  function startDash() {
    const p = G.player;
    if (!G.abilities.dash) { toast('Навык рывка ещё не найден.'); return; }
    if (G.cd.dash > 0 || p.dashTime > 0) return;
    p.dashFX = p.fx;
    p.dashFY = p.fy;
    p.dashTime = 0.18;
    p.dashStartX = p.x;
    p.dashStartY = p.y;
    p.iframe = Math.max(p.iframe, 0.3);
    G.cd.dash = 0.9;
    Sound.beep(300, 0.15, 'square', 0.04, 300);
  }
  function updateDash(dt) {
    const p = G.player;
    const step = 400 * dt;
    const nx = p.x + p.dashFX * step;
    if (!boxSolid(nx, p.y, true)) p.x = nx;
    const ny = p.y + p.dashFY * step;
    if (!boxSolid(p.x, ny, true)) p.y = ny;
    p.dashTime -= dt;
    if (p.dashTime <= 0) {
      const cx = Math.floor((p.x + 8) / TILE);
      const cy = Math.floor((p.y + 8) / TILE);
      if (grid[cy] && grid[cy][cx] === '_') {
        p.x = p.dashStartX;
        p.y = p.dashStartY;
        addFloat(p.x + 8, p.y, 'Не хватило размаха!', '#e0653a');
        damagePlayer(3);
      }
    }
  }
  function damagePlayer(dmg) {
    const p = G.player, h = G.hero;
    if (p.iframe > 0 || p.dashTime > 0) return false;
    h.hp = Math.max(0, h.hp - dmg);
    p.iframe = 0.6;
    p.hurtFlash = 0.2;
    G.shake = 0.25;
    addFloat(p.x + 8, p.y - 4, `-${dmg}`, '#a33b3b');
    Sound.hurt();
    updateHUD();
    if (h.hp <= 0) doDeath();
    return true;
  }

  // ---------- combat ----------
  function damageEnemy(e, dmg) {
    e.hp -= dmg;
    e.hurtFlash = 0.15;
    addFloat(e.x + 8, e.y - 2, String(dmg), '#e8c95a');
    Sound.hit();
    if (e.hp <= 0) {
      G.enemies = G.enemies.filter((o) => o !== e);
      G.hero.souls += e.def.souls;
      addFloat(e.x + 8, e.y - 12, `+${e.def.souls} душ`, '#e0653a');
      if (e.def.boss) {
        G.bossDefeated = true;
        G.mode = 'victory';
        addItem('axe');
        addFloat(e.x + 8, e.y - 20, 'Эпическое: Топор стража!', D.RARITIES.epic.color);
        Sound.level();
      }
      updateHUD();
    }
  }
  function doAttack() {
    const p = G.player;
    if (G.cd.attack > 0 || p.dashTime > 0) return;
    G.cd.attack = 0.35;
    p.attackAnim = 0.15;
    Sound.beep(240, 0.07, 'square', 0.03, 120);
    const pcx = p.x + 8, pcy = p.y + 8;
    for (const e of [...G.enemies]) {
      const d = dist(pcx, pcy, e.x + 8, e.y + 8);
      if (d < 28) {
        const dot = ((e.x + 8 - pcx) * p.fx + (e.y + 8 - pcy) * p.fy) / (d || 1);
        if (dot > 0.1) {
          let dmg = Math.max(1, heroAtk() + randInt(0, 2) - e.def.def);
          if (G.abilities.hammer) dmg += 2;
          damageEnemy(e, dmg);
        }
      }
    }
    if (G.abilities.hammer) {
      const tx = Math.floor((pcx + p.fx * 20) / TILE);
      const ty = Math.floor((pcy + p.fy * 20) / TILE);
      if (grid[ty] && grid[ty][tx] === '%') breakRock(tx, ty);
    }
  }
  function breakRock(x, y) {
    grid[y][x] = '.';
    G.brokenRocks.push([x, y]);
    addFloat(center(x), center(y), 'Скала разрушена', '#c9a27e');
    Sound.beep(90, 0.2, 'sawtooth', 0.05, 40);
    save();
  }
  function castFire() {
    if (G.cd.fire > 0) return;
    const p = G.player;
    if (G.hero.mp < 3) { addFloat(p.x + 8, p.y, 'Нет маны', '#8f8a9d'); return; }
    G.hero.mp -= 3;
    G.cd.fire = 1.2;
    G.projectiles.push({
      x: p.x + 8 + p.fx * 10, y: p.y + 8 + p.fy * 10,
      vx: p.fx * 220, vy: p.fy * 220, life: 1.2,
    });
    Sound.fire();
    updateHUD();
  }
  function updateProjectiles(dt) {
    for (const pr of [...G.projectiles]) {
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.life -= dt;
      let dead = pr.life <= 0 || isSolidTile(Math.floor(pr.x / TILE), Math.floor(pr.y / TILE));
      if (!dead) {
        for (const e of [...G.enemies]) {
          if (dist(pr.x, pr.y, e.x + 8, e.y + 8) < 10) {
            damageEnemy(e, 6 + 2 * G.hero.level);
            dead = true;
            break;
          }
        }
      }
      if (dead) G.projectiles = G.projectiles.filter((o) => o !== pr);
    }
  }
  function castSpin() {
    if (G.cd.spin > 0) return;
    const p = G.player;
    if (G.hero.mp < 5) { addFloat(p.x + 8, p.y, 'Нет маны', '#8f8a9d'); return; }
    G.hero.mp -= 5;
    G.cd.spin = 3;
    p.spinAnim = 0.3;
    const pcx = p.x + 8, pcy = p.y + 8;
    for (const e of [...G.enemies]) {
      if (dist(pcx, pcy, e.x + 8, e.y + 8) < 32) {
        damageEnemy(e, Math.max(1, heroAtk() + randInt(0, 2) - e.def.def));
      }
    }
    Sound.beep(300, 0.2, 'square', 0.04, 200);
    updateHUD();
  }
  function castHeal() {
    if (G.cd.heal > 0) return;
    const p = G.player, h = G.hero;
    if (h.mp < 4) { addFloat(p.x + 8, p.y, 'Нет маны', '#8f8a9d'); return; }
    h.mp -= 4;
    G.cd.heal = 6;
    h.hp = Math.min(h.maxHp, h.hp + 10);
    addFloat(p.x + 8, p.y - 4, '+10 HP', '#7aa56a');
    Sound.heal();
    updateHUD();
  }
  function removeOne(id) {
    const idx = G.hero.inventory.findIndex((s) => s && s.id === id);
    if (idx < 0) return false;
    const slot = G.hero.inventory[idx];
    slot.count = (slot.count || 1) - 1;
    if (slot.count <= 0) G.hero.inventory[idx] = null;
    return true;
  }
  function useElixir() {
    if (G.cd.elixir > 0) return;
    const p = G.player, h = G.hero;
    if (countItem('elixir') <= 0) { addFloat(p.x + 8, p.y, 'Эликсиров нет', '#8f8a9d'); return; }
    if (!removeOne('elixir')) return;
    G.cd.elixir = 2;
    h.hp = Math.min(h.maxHp, h.hp + 12);
    addFloat(p.x + 8, p.y - 4, '+12 HP', '#7aa56a');
    Sound.heal();
    updateHUD();
  }

  function useEther() {
    if (G.cd.elixir > 0) return;
    const p = G.player, h = G.hero;
    if (countItem('ether') <= 0) { addFloat(p.x + 8, p.y, 'Эфиров нет', '#8f8a9d'); return; }
    if (!removeOne('ether')) return;
    G.cd.elixir = 2;
    h.mp = Math.min(h.maxMp, h.mp + 5);
    addFloat(p.x + 8, p.y - 4, '+5 MP', '#6a8ab0');
    Sound.heal();
    updateHUD();
  }

  // ---------- enemies ----------
  function moveEnemyDir(e, fx, fy, dt) {
    const sp = e.def.speed * dt;
    const nx = e.x + fx * sp;
    if (!boxSolid(nx, e.y)) e.x = nx;
    const ny = e.y + fy * sp;
    if (!boxSolid(e.x, ny)) e.y = ny;
  }
  function startEnemyAttack(e) {
    e.bossTurn++;
    if (e.def.boss && e.bossTurn % 3 === 0) {
      e.slam = true;
      e.slamX = G.player.x + 8;
      e.slamY = G.player.y + 8;
      e.slamR = 36;
      e.windup = 0.8;
    } else {
      e.slam = false;
      e.windup = e.def.windup;
    }
    Sound.beep(140, 0.08, 'square', 0.03);
  }
  function enemyStrike(e) {
    const pcx = G.player.x + 8, pcy = G.player.y + 8;
    if (e.slam) {
      if (dist(pcx, pcy, e.slamX, e.slamY) < e.slamR) {
        const dmg = Math.max(1, Math.round((e.def.atk + randInt(0, 2) - G.hero.def) * 1.6));
        damagePlayer(dmg);
      }
      e.attackCd = 2.2;
      Sound.beep(80, 0.25, 'sawtooth', 0.06, 40);
    } else {
      if (dist(pcx, pcy, e.x + 8, e.y + 8) < e.def.range + 10) {
        const dmg = Math.max(1, e.def.atk + randInt(0, 2) - G.hero.def);
        damagePlayer(dmg);
      }
      e.attackCd = e.def.cd;
    }
    e.slam = false;
  }
  function updateEnemies(dt) {
    const pcx = G.player.x + 8, pcy = G.player.y + 8;
    for (const e of G.enemies) {
      e.hurtFlash = Math.max(0, e.hurtFlash - dt);
      e.attackCd = Math.max(0, e.attackCd - dt);
      const d = dist(e.x + 8, e.y + 8, pcx, pcy);
      if (e.windup > 0) {
        e.windup -= dt;
        if (e.windup <= 0) enemyStrike(e);
        continue;
      }
      if (d < e.def.chase * TILE) {
        if (d > e.def.range * 0.8) {
          const dx = pcx - (e.x + 8), dy = pcy - (e.y + 8);
          const len = Math.hypot(dx, dy) || 1;
          moveEnemyDir(e, dx / len, dy / len, dt);
        } else if (e.attackCd <= 0) {
          startEnemyAttack(e);
        }
      } else {
        e.wanderTimer -= dt;
        if (e.wanderTimer <= 0) {
          e.wanderTimer = randInt(800, 2000) / 1000;
          const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]];
          const [wx, wy] = dirs[randInt(0, 4)];
          e.wanderFX = wx;
          e.wanderFY = wy;
        }
        if (e.wanderFX || e.wanderFY) moveEnemyDir(e, e.wanderFX, e.wanderFY, dt * 0.4);
      }
      if (e.def.boss) {
        e.x = clamp(e.x, 16 * TILE, 24 * TILE);
        e.y = clamp(e.y, 2 * TILE, 6 * TILE);
      }
    }
  }

  // ---------- interaction ----------
  function nearFountain() {
    const p = G.player;
    return G.fountains.find((f) => dist(p.x + 8, p.y + 8, center(f.x), center(f.y)) < 24) || null;
  }
  function nearSign() {
    const p = G.player;
    return G.props.find((pr) => pr.type === 'sign' && dist(p.x + 8, p.y + 8, center(pr.x), center(pr.y)) < 20) || null;
  }
  function nearNPC() {
    const p = G.player;
    return G.props.find((pr) => pr.type === 'npc' && dist(p.x + 8, p.y + 8, center(pr.x), center(pr.y)) < 20) || null;
  }
  function nearChest() {
    const p = G.player;
    return G.chests.find((c) => !c.opened && dist(p.x + 8, p.y + 8, center(c.x), center(c.y)) < 20);
  }
  function openChest(c) {
    const ct = c.contents;
    if (ct.item && !canAddItem(ct.item)) { toast('Инвентарь полон! Освободи ячейку.'); return; }
    c.opened = true;
    if (ct.ability === 'dash') {
      G.abilities.dash = true;
      toast('Навык: Рывок! Shift — рывок, уклонение и прыжок через пропасть.');
    } else if (ct.ability === 'hammer') {
      G.abilities.hammer = true;
      toast('Молот пепла! Атака разрушает треснувшие скалы.');
    }
    if (ct.souls) {
      G.hero.souls += ct.souls;
      addFloat(center(c.x), center(c.y), `+${ct.souls} душ`, '#e0653a');
    }
    if (ct.item) {
      addItem(ct.item, ct.n || 1);
      const def = D.ITEM_DEFS[ct.item];
      if (def.type === 'weapon') {
        const r = D.RARITIES[def.rarity];
        addFloat(center(c.x), center(c.y) - 10, `${r.name}: ${def.name}`, r.color);
      }
    }
    Sound.confirm();
    save();
    updateHUD();
  }
  function interact() {
    const f = nearFountain();
    if (f) {
      G.mode = 'fountain';
      G.menu = { cursor: 0, msg: '', fountain: f };
      Sound.confirm();
      return;
    }
    const sign = nearSign();
    if (sign) {
      toast(sign.text);
      Sound.confirm();
      return;
    }
    const npc = nearNPC();
    if (npc) {
      toast(npc.text);
      Sound.confirm();
      return;
    }
    const chest = nearChest();
    if (chest) openChest(chest);
  }
  function fountainSelect() {
    const h = G.hero, m = G.menu;
    if (m.cursor === 0) {
      h.hp = h.maxHp;
      h.mp = h.maxMp;
      G.lastFountain = { ...m.fountain };
      spawnEnemies();
      save();
      G.mode = 'explore';
      G.menu = null;
      toast('Отдых. HP/MP восстановлены, прогресс сохранён. Враги восстали.');
      Sound.heal();
    } else if (m.cursor === 1) {
      if (h.level >= MAX_LEVEL) {
        m.msg = 'Предел могущества.';
      } else {
        const cost = 15 * h.level;
        if (h.souls < cost) {
          m.msg = `Нужно душ: ${cost} (у тебя ${h.souls}).`;
        } else {
          h.souls -= cost;
          h.level++;
          h.maxHp += 5;
          h.maxMp += 2;
          h.atk += 2;
          h.def += 1;
          h.hp = h.maxHp;
          h.mp = h.maxMp;
          m.msg = `Уровень ${h.level}. Тело закаляется.`;
          Sound.level();
          save();
        }
      }
    } else {
      G.mode = 'explore';
      G.menu = null;
    }
    updateHUD();
  }

  // ---------- death ----------
  function doDeath() {
    const h = G.hero;
    G.drop = h.souls > 0 ? { x: G.player.x, y: G.player.y, amount: h.souls, t0: G.time } : null;
    h.souls = 0;
    G.projectiles = [];
    G.mode = 'dead';
    Sound.death();
    updateHUD();
  }
  function respawn() {
    const h = G.hero;
    h.hp = h.maxHp;
    h.mp = h.maxMp;
    G.player.x = G.lastFountain.x * TILE;
    G.player.y = G.lastFountain.y * TILE;
    G.player.dashTime = 0;
    G.player.iframe = 0;
    spawnEnemies();
    resetCd();
    G.mode = 'explore';
    toast('Ты очнулся у фонтана. Души остались на месте смерти.');
    updateHUD();
  }
  function checkDrop() {
    if (!G.drop || G.mode !== 'explore' || G.time - G.drop.t0 < 0.5) return;
    if (dist(G.player.x + 8, G.player.y + 8, G.drop.x + 8, G.drop.y + 8) < 10) {
      G.hero.souls += G.drop.amount;
      toast(`Души возвращены: +${G.drop.amount}`);
      Sound.confirm();
      G.drop = null;
      updateHUD();
    }
  }

  function markVisited() {
    const x0 = Math.max(0, Math.floor(G.camera.x / TILE));
    const y0 = Math.max(0, Math.floor(G.camera.y / TILE));
    for (let ty = y0; ty <= y0 + VIEW_H && ty < MAP_H; ty++) {
      for (let tx = x0; tx <= x0 + VIEW_W && tx < MAP_W; tx++) {
        G.visited.add(tx + ',' + ty);
      }
    }
  }

  // ---------- inventory ----------
  function inventoryPress(k) {
    if (k === 'Escape' || k === 'i' || k === 'Tab') { G.mode = 'explore'; return; }
    if (k === 'ArrowLeft' || k === 'a') G.invCursor = (G.invCursor + 11) % 12;
    else if (k === 'ArrowRight' || k === 'd') G.invCursor = (G.invCursor + 1) % 12;
    else if (k === 'ArrowUp' || k === 'w') G.invCursor = (G.invCursor + 8) % 12;
    else if (k === 'ArrowDown' || k === 's') G.invCursor = (G.invCursor + 4) % 12;
    else if (k === 'Enter') { activateSlot(); return; }
    else return;
    Sound.cursor();
  }
  function activateSlot() {
    const slot = G.hero.inventory[G.invCursor];
    if (!slot) return;
    const def = D.ITEM_DEFS[slot.id];
    if (def.type === 'weapon') {
      if (slot.equipped) slot.equipped = false;
      else {
        for (const s of G.hero.inventory) if (s) s.equipped = false;
        slot.equipped = true;
      }
      Sound.confirm();
      updateHUD();
    } else if (slot.id === 'elixir') useElixir();
    else if (slot.id === 'ether') useEther();
  }

  // ---------- input dispatch ----------
  function handlePress(k) {
    if (G.mode === 'title') {
      const items = titleItems();
      if (k === 'ArrowUp' || k === 'w') { G.titleCursor = (G.titleCursor + items.length - 1) % items.length; Sound.cursor(); }
      else if (k === 'ArrowDown' || k === 's') { G.titleCursor = (G.titleCursor + 1) % items.length; Sound.cursor(); }
      else if (k === 'Enter') { Sound.confirm(); items[G.titleCursor].action(); }
    } else if (G.mode === 'explore') {
      if (k === 'Enter') interact();
      else if (k === ' ' || k === 'j') doAttack();
      else if (k === '1') castFire();
      else if (k === '2') castSpin();
      else if (k === '3') castHeal();
      else if (k === '4') useElixir();
      else if (k === '5') useEther();
      else if (k === 'Shift') startDash();
      else if (k === 'i' || k === 'Tab') { G.mode = 'inventory'; G.invCursor = 0; Sound.confirm(); }
    } else if (G.mode === 'fountain') {
      if (k === 'Escape') { G.mode = 'explore'; G.menu = null; }
      else if (k === 'ArrowUp' || k === 'w') { G.menu.cursor = (G.menu.cursor + 2) % 3; G.menu.msg = ''; Sound.cursor(); }
      else if (k === 'ArrowDown' || k === 's') { G.menu.cursor = (G.menu.cursor + 1) % 3; G.menu.msg = ''; Sound.cursor(); }
      else if (k === 'Enter') fountainSelect();
    } else if (G.mode === 'inventory') {
      inventoryPress(k);
    } else if (G.mode === 'dead') {
      if (k === 'Enter') respawn();
    } else if (G.mode === 'victory') {
      if (k === 'Enter') { G.mode = 'explore'; save(); }
    }
  }

  // ---------- update ----------
  function updateCamera() {
    G.camera.x = clamp(G.player.x + 8 - W / 2, 0, MAP_W * TILE - W);
    G.camera.y = clamp(G.player.y + 8 - H / 2, 0, MAP_H * TILE - H);
  }
  function update(dt) {
    G.time += dt;
    if (G.toast && G.time > G.toast.until) G.toast = null;
    G.shake = Math.max(0, G.shake - dt);
    for (const k of Object.keys(G.cd)) G.cd[k] = Math.max(0, G.cd[k] - dt);
    const p = G.player;
    p.attackAnim = Math.max(0, p.attackAnim - dt);
    p.spinAnim = Math.max(0, p.spinAnim - dt);
    p.iframe = Math.max(0, p.iframe - dt);
    p.hurtFlash = Math.max(0, p.hurtFlash - dt);
    G.floats = G.floats.filter((f) => G.time - f.t0 < 1);
    if (G.mode === 'explore') {
      if (p.dashTime > 0) updateDash(dt);
      else movePlayer(dt);
      markVisited();
      updateProjectiles(dt);
      updateEnemies(dt);
      checkDrop();
    }
    updateCamera();
    updateHUD();
  }

  // ---------- render ----------
  function text(str, x, y, opts = {}) {
    const size = opts.size || 10;
    ctx.font = `${size}px "Courier New", monospace`;
    ctx.fillStyle = opts.color || '#b9b3c7';
    ctx.textAlign = opts.align || 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(str, x, y);
  }
  function drawTile(ch, tx, ty, sx, sy) {
    if (ch === '#') ctx.drawImage((tx * 3 + ty * 7) % 5 === 0 ? tileCache.wallMoss : tileCache.wall, sx, sy);
    else if (ch === '%') ctx.drawImage(tileCache.cracked, sx, sy);
    else if (ch === '_') ctx.drawImage(tileCache.gap, sx, sy);
    else if (ch === '~') ctx.drawImage(tileCache['water' + (Math.floor(G.time * 2 + tx + ty) % 2)], sx, sy);
    else if (ch === '=') ctx.drawImage(tileCache[['floor', 'floor1', 'floor2'][(tx * 3 + ty * 5) % 3]], sx, sy);
    else if (ch === ' ') ctx.drawImage(tileCache.void, sx, sy);
    else if (ch === ',') {
      ctx.drawImage(tileCache.dirt, sx, sy);
      const dirs = [[0, -1, 0, 0, TILE, 2], [0, 1, 0, TILE - 2, TILE, 2], [-1, 0, 0, 0, 2, TILE], [1, 0, TILE - 2, 0, 2, TILE]];
      for (const [ox, oy, fx, fy, fw, fh] of dirs) {
        const nx = tx + ox, ny = ty + oy;
        if (nx < 0 || ny < 0 || nx >= MAP_W || ny >= MAP_H) continue;
        if (grid[ny][nx] === ',' || grid[ny][nx] === ' ') continue;
        ctx.fillStyle = '#8bc34a';
        ctx.fillRect(sx + fx, sy + fy, fw, fh);
        ctx.fillStyle = '#689f38';
        for (let i = 0; i < fw; i += 3) ctx.fillRect(sx + fx + i, sy + fy, 1, 1);
      }
    } else {
      ctx.drawImage(tileCache['grass' + ((tx * 7 + ty * 13) % 5)], sx, sy);
      if (ch === 'T') ctx.drawImage(treeCache[(tx + ty) % 2], sx - 8, sy - 16);
    }
  }
  function renderMinimap() {
    const s = 2, mw = MAP_W * s, mh = MAP_H * s;
    const mx = W - mw - 6, my = 6;
    ctx.fillStyle = 'rgba(10,10,15,0.8)';
    ctx.fillRect(mx - 2, my - 2, mw + 4, mh + 4);
    for (let ty = 0; ty < MAP_H; ty++) {
      for (let tx = 0; tx < MAP_W; tx++) {
        if (!G.visited.has(tx + ',' + ty)) continue;
        const ch = grid[ty][tx];
        let color = '#323e33';
        if (ch === '#' || ch === '%') color = '#4a4a52';
        else if (ch === 'T') color = '#1f2e22';
        else if (ch === '~') color = '#22334a';
        else if (ch === '_') color = '#0a0a0f';
        else if (ch === '=') color = '#3a3a42';
        ctx.fillStyle = color;
        ctx.fillRect(mx + tx * s, my + ty * s, s, s);
      }
    }
    for (const c of G.chests) {
      if (c.opened || !G.visited.has(c.x + ',' + c.y)) continue;
      ctx.fillStyle = '#e8c95a';
      ctx.fillRect(mx + c.x * s, my + c.y * s, s, s);
    }
    ctx.fillStyle = '#e0653a';
    for (const f of G.fountains) ctx.fillRect(mx + f.x * s, my + f.y * s, s, s);
    for (const e of G.enemies) {
      const ex = Math.floor(e.x / TILE), ey = Math.floor(e.y / TILE);
      if (!G.visited.has(ex + ',' + ey)) continue;
      ctx.fillStyle = e.def.boss ? '#e0653a' : '#a33b3b';
      const es = e.def.boss ? 3 : 2;
      ctx.fillRect(mx + ex * s, my + ey * s, es, es);
    }
    if (G.drop) {
      ctx.fillStyle = '#e8c95a';
      ctx.fillRect(mx + Math.floor(G.drop.x / TILE) * s, my + Math.floor(G.drop.y / TILE) * s, s, s);
    }
    ctx.fillStyle = '#f0ecff';
    ctx.fillRect(mx + Math.floor((G.player.x + 8) / TILE) * s - 1, my + Math.floor((G.player.y + 8) / TILE) * s - 1, 3, 3);
    ctx.strokeStyle = '#3a3547';
    ctx.strokeRect(mx - 2.5, my - 2.5, mw + 5, mh + 5);
  }
  function renderInventory() {
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(0, 0, W, H);
    const pw = 280, ph = 282, px = (W - pw) / 2, py = (H - ph) / 2;
    ctx.fillStyle = '#14121c';
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = '#3a3547';
    ctx.strokeRect(px + 0.5, py + 0.5, pw - 1, ph - 1);
    text('Инвентарь', W / 2, py + 10, { size: 14, align: 'center', color: '#e0653a' });
    const slot = 48, gap = 8, gx = px + 32, gy = py + 34;
    for (let i = 0; i < 12; i++) {
      const sx = gx + (i % 4) * (slot + gap);
      const sy = gy + Math.floor(i / 4) * (slot + gap);
      ctx.fillStyle = '#1c1a26';
      ctx.fillRect(sx, sy, slot, slot);
      ctx.strokeStyle = i === G.invCursor ? '#e8c95a' : '#3a3547';
      ctx.strokeRect(sx + 0.5, sy + 0.5, slot - 1, slot - 1);
      const it = G.hero.inventory[i];
      if (it) {
        const def = D.ITEM_DEFS[it.id];
        const rColor = def.rarity ? D.RARITIES[def.rarity].color : '#c9c2d6';
        text(def.short, sx + slot / 2, sy + slot / 2 - 6, { size: 9, align: 'center', color: rColor });
        if (it.count > 1) text(`×${it.count}`, sx + slot - 6, sy + slot - 12, { size: 9, align: 'right', color: '#8f8a9d' });
        if (it.equipped) text('*', sx + 4, sy + 3, { size: 9, color: '#e8c95a' });
      }
    }
    const cur = G.hero.inventory[G.invCursor];
    if (cur) {
      const def = D.ITEM_DEFS[cur.id];
      const rName = def.rarity ? D.RARITIES[def.rarity].name + ' · ' : '';
      const extra = def.type === 'weapon' ? ` · АТК +${def.atk}` : (cur.count > 1 ? ` · ×${cur.count}` : '');
      const rColor = def.rarity ? D.RARITIES[def.rarity].color : '#c9a27e';
      text(`${rName}${def.name}${extra}`, W / 2, gy + 168, { size: 11, align: 'center', color: rColor });
      text(def.desc, W / 2, gy + 186, { size: 10, align: 'center' });
    } else {
      text('Пустая ячейка', W / 2, gy + 168, { size: 11, align: 'center', color: '#55505f' });
    }
    const w = equippedWeapon();
    text(`АТК: ${heroAtk()} · Оружие: ${w ? w.name : '—'}`, W / 2, py + ph - 40, { size: 10, align: 'center', color: '#8f8a9d' });
    text('Enter — использовать/экипировать · Esc — закрыть', W / 2, py + ph - 20, { size: 9, align: 'center', color: '#55505f' });
  }
  function renderSkillBar() {
    const h = G.hero;
    const items = [
      { k: '1', name: 'Пламя', cd: G.cd.fire, ok: h.mp >= 3 },
      { k: '2', name: 'Вихрь', cd: G.cd.spin, ok: h.mp >= 5 },
      { k: '3', name: 'Лечение', cd: G.cd.heal, ok: h.mp >= 4 },
      { k: '4', name: `Эликсир ×${countItem('elixir')}`, cd: G.cd.elixir, ok: countItem('elixir') > 0 },
      { k: '5', name: `Эфир ×${countItem('ether')}`, cd: G.cd.elixir, ok: countItem('ether') > 0 },
    ];
    if (G.abilities.dash) items.push({ k: 'Shift', name: 'Рывок', cd: G.cd.dash, ok: true });
    ctx.fillStyle = 'rgba(10,10,15,0.85)';
    ctx.fillRect(0, H - 18, W, 18);
    let x = 8;
    ctx.font = '10px "Courier New", monospace';
    for (const it of items) {
      const label = `${it.k} ${it.name}`;
      const color = (!it.ok || it.cd > 0) ? '#55505f' : '#c9c2d6';
      text(label, x, H - 14, { size: 10, color });
      x += ctx.measureText(label).width + 16;
    }
  }
  function renderWorld() {
    const cam = G.camera, p = G.player;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    if (G.shake > 0) ctx.translate(randInt(-2, 2), randInt(-2, 2));
    const x0 = Math.floor(cam.x / TILE), y0 = Math.floor(cam.y / TILE);
    for (let ty = y0; ty <= y0 + VIEW_H; ty++) {
      for (let tx = x0; tx <= x0 + VIEW_W; tx++) {
        const ch = (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) ? ' ' : grid[ty][tx];
        drawTile(ch, tx, ty, tx * TILE - cam.x, ty * TILE - cam.y);
      }
    }
    for (const pr of G.props) {
      if (!['torch', 'candle', 'crystal', 'lantern', 'campfire', 'brazier', 'obelisk', 'forge'].includes(pr.type)) continue;
      const cx = pr.x * TILE + 8 - cam.x, cy = pr.y * TILE + 8 - cam.y - (['lantern', 'obelisk'].includes(pr.type) ? 8 : 0);
      const r = pr.type === 'torch' ? 48 : (pr.type === 'lantern' ? 40 : 32);
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      if (pr.type === 'crystal' || pr.type === 'obelisk') {
        grad.addColorStop(0, 'rgba(176,106,176,0.20)');
        grad.addColorStop(1, 'rgba(176,106,176,0)');
      } else {
        grad.addColorStop(0, 'rgba(232,170,90,0.16)');
        grad.addColorStop(1, 'rgba(232,170,90,0)');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    for (const f of G.fountains) {
      const cx = f.x * TILE + 8 - cam.x, cy = f.y * TILE + 8 - cam.y;
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, 40);
      grad.addColorStop(0, 'rgba(120,170,220,0.10)');
      grad.addColorStop(1, 'rgba(120,170,220,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(cx - 40, cy - 40, 80, 80);
    }
    for (const pr of G.props) {
      if (['barrel', 'crate', 'grave', 'bones', 'sign', 'pillar', 'fence', 'mushroom', 'rubble', 'statue', 'brazier', 'obelisk', 'ruin', 'forge'].includes(pr.type)) {
        drawShadow(pr.x * TILE - cam.x + 1, pr.y * TILE - cam.y + 12, 14, 5);
      }
      if (pr.type === 'npc') drawShadow(pr.x * TILE - cam.x - 2, pr.y * TILE - cam.y + 14, 20, 6);
    }
    for (const c of G.chests) drawShadow(c.x * TILE - cam.x + 1, c.y * TILE - cam.y + 12, 14, 5);
    for (const f of G.fountains) drawShadow(f.x * TILE - cam.x, f.y * TILE - cam.y + 12, 16, 6);
    for (const e of G.enemies) {
      const bob = Math.round(Math.sin(G.time * 3 + e.x * 0.1));
      drawShadow(e.x - cam.x - 2, e.y - cam.y + 14 + bob, 20, 6);
    }
    drawShadow(G.player.x - cam.x - 2, G.player.y - cam.y + 14, 20, 6);
    if (G.drop) {
      const pulse = 0.5 + 0.5 * Math.sin(G.time * 4);
      ctx.fillStyle = `rgba(224,101,58,${(0.3 + pulse * 0.5).toFixed(2)})`;
      ctx.fillRect(G.drop.x - cam.x + 5, G.drop.y - cam.y + 5, 6, 6);
      ctx.fillStyle = '#e8c95a';
      ctx.fillRect(G.drop.x - cam.x + 7, G.drop.y - cam.y + 7, 2, 2);
    }
    for (const c of G.chests) {
      ctx.globalAlpha = c.opened ? 0.35 : 1;
      drawSprite('chest', c.x * TILE - cam.x, c.y * TILE - cam.y);
      ctx.globalAlpha = 1;
    }
    for (const f of G.fountains) {
      drawSprite(Math.floor(G.time * 3) % 2 ? 'fountainB' : 'fountainA', f.x * TILE - cam.x, f.y * TILE - cam.y);
    }
    for (const pr of G.props) {
      if (propCache[pr.type]) {
        const lift = ['lantern', 'obelisk', 'ruin', 'windmill', 'forge'].includes(pr.type) ? 8 : 0;
        let img = propCache[pr.type];
        if (Array.isArray(img)) img = img[Math.floor(G.time * 4) % img.length];
        ctx.drawImage(img, pr.x * TILE - cam.x, pr.y * TILE - cam.y - lift);
        continue;
      }
      if (buildingCache[pr.type]) {
        ctx.drawImage(buildingCache[pr.type], pr.x * TILE - cam.x, pr.y * TILE - cam.y - 8);
        continue;
      }
      if (pr.type === 'npc') {
        const img = getNPCSprite(pr.variant === 1 ? 1 : 0);
        const nox = (img.width - 16) / 2, noy = img.height - 16;
        const bob = Math.round(Math.sin(G.time * 2 + pr.x));
        ctx.drawImage(img, Math.round(pr.x * TILE - cam.x - nox), Math.round(pr.y * TILE - cam.y - noy + bob));
        continue;
      }
      let name = pr.type;
      if (pr.type === 'torch') name = Math.floor(G.time * 6) % 2 ? 'torchB' : 'torchA';
      drawSprite(name, pr.x * TILE - cam.x, pr.y * TILE - cam.y);
    }
    for (const e of G.enemies) {
      const img = getEnemySprite(e);
      const eox = (img.width - 16) / 2, eoy = img.height - 16;
      if (e.hurtFlash > 0) ctx.globalAlpha = 0.5;
      const bob = Math.round(Math.sin(G.time * 3 + e.x * 0.1));
      ctx.drawImage(img, Math.round(e.x - cam.x - eox), Math.round(e.y - cam.y - eoy + bob));
      ctx.globalAlpha = 1;
      if (e.hp < e.maxHp) {
        ctx.fillStyle = '#3a2430';
        ctx.fillRect(e.x - cam.x + 2, e.y - cam.y - eoy - 4, 12, 2);
        ctx.fillStyle = '#a33b3b';
        ctx.fillRect(e.x - cam.x + 2, e.y - cam.y - eoy - 4, 12 * Math.max(0, e.hp) / e.maxHp, 2);
      }
      if (e.windup > 0) {
        if (e.slam) {
          ctx.fillStyle = 'rgba(163,59,59,0.15)';
          ctx.strokeStyle = 'rgba(163,59,59,0.8)';
          ctx.beginPath();
          ctx.arc(e.slamX - cam.x, e.slamY - cam.y, e.slamR, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          text('!', e.x - cam.x + 8, e.y - cam.y - eoy - 12, { size: 12, align: 'center', color: '#a33b3b' });
        }
      }
    }
    for (const pr of G.projectiles) {
      ctx.fillStyle = '#e0653a';
      ctx.fillRect(pr.x - cam.x - 2, pr.y - cam.y - 2, 4, 4);
      ctx.fillStyle = '#e8c95a';
      ctx.fillRect(pr.x - cam.x - 1, pr.y - cam.y - 1, 2, 2);
    }
    ctx.globalAlpha = p.iframe > 0 && Math.sin(G.time * 40) > 0 ? 0.4 : 1;
    const heroDir = p.dir === 'up' ? 'up' : (p.dir === 'left' || p.dir === 'right' ? 'side' : 'down');
    const heroFrame = p.moving ? Math.floor(p.walkPhase / 0.12) % 4 : 0;
    const heroImg = getHeroSprite(heroDir, heroFrame, p.attackAnim > 0);
    const heroOX = (heroImg.width - 16) / 2, heroOY = heroImg.height - 16;
    const heroDX = Math.round(p.x - cam.x - heroOX), heroDY = Math.round(p.y - cam.y - heroOY);
    if (p.dir === 'left') {
      ctx.save();
      ctx.translate(heroDX + heroImg.width, heroDY);
      ctx.scale(-1, 1);
      ctx.drawImage(heroImg, 0, 0);
      ctx.restore();
    } else {
      ctx.drawImage(heroImg, heroDX, heroDY);
    }
    ctx.globalAlpha = 1;
    if (p.attackAnim > 0) {
      const ang = Math.atan2(p.fy, p.fx);
      ctx.strokeStyle = 'rgba(201,194,214,0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x + 8 - cam.x, p.y + 8 - cam.y, 20, ang - 0.7, ang + 0.7);
      ctx.stroke();
    }
    if (p.spinAnim > 0) {
      ctx.strokeStyle = 'rgba(232,201,90,0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x + 8 - cam.x, p.y + 8 - cam.y, 26, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const f of G.floats) {
      const age = G.time - f.t0;
      ctx.globalAlpha = Math.max(0, 1 - age);
      text(f.text, f.x - cam.x, f.y - cam.y - age * 16, { size: 10, align: 'center', color: f.color });
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    for (let i = 0; i < 24; i++) {
      const dx = (i * 97 + G.time * (6 + (i % 3) * 4)) % W;
      const dy = (i * 53 + Math.sin(G.time * 0.7 + i) * 12 + G.time * 4) % H;
      ctx.fillStyle = 'rgba(180,170,150,0.18)';
      ctx.fillRect(dx, dy, 1, 1);
    }
    const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 0.95);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.25)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
    if (G.mode === 'explore') renderMinimap();
    if (G.mode === 'explore') {
      if (nearFountain()) text('Enter — фонтан', W / 2, 8, { size: 10, align: 'center', color: '#e8c95a' });
      else if (nearSign()) text('Enter — прочитать', W / 2, 8, { size: 10, align: 'center', color: '#e8c95a' });
      else if (nearNPC()) text('Enter — поговорить', W / 2, 8, { size: 10, align: 'center', color: '#e8c95a' });
      else if (nearChest()) text('Enter — сундук', W / 2, 8, { size: 10, align: 'center', color: '#e8c95a' });
    }
    if (G.toast) {
      ctx.fillStyle = 'rgba(10,10,15,0.85)';
      ctx.fillRect(8, H - 48, W - 16, 22);
      text(G.toast.text, W / 2, H - 43, { size: 10, align: 'center', color: '#c9c2d6' });
    }
    if (G.hero) renderSkillBar();
  }
  function renderTitle() {
    ctx.fillStyle = '#0a0a0f';
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) {
      const x = (i * 53 + Math.sin(G.time * 0.5 + i) * 20 + W) % W;
      const y = H - ((G.time * 20 + i * 37) % (H + 40));
      const a = 0.3 + 0.7 * Math.abs(Math.sin(G.time + i));
      ctx.fillStyle = `rgba(224,101,58,${a.toFixed(2)})`;
      ctx.fillRect(x, y, 2, 2);
    }
    text('П Е П Е Л', W / 2, 90, { size: 36, align: 'center', color: '#a33b3b' });
    text('экшен-RPG · метroidvania-прототип', W / 2, 140, { size: 11, align: 'center', color: '#55505f' });
    titleItems().forEach((it, i) => text(it.label, W / 2, 200 + i * 24, { size: 14, align: 'center', color: i === G.titleCursor ? '#e8c95a' : '#8f8a9d' }));
    text('WSAD · Space атака · 1-3 скиллы · Shift рывок', W / 2, H - 24, { size: 10, align: 'center', color: '#55505f' });
  }
  function renderFountainMenu() {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0, 0, W, H);
    const px = W / 2 - 130, py = 90, pw = 260, ph = 170;
    ctx.fillStyle = '#14121c';
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = '#3a3547';
    ctx.strokeRect(px + 0.5, py + 0.5, pw - 1, ph - 1);
    text('Фонтан', W / 2, py + 12, { size: 14, align: 'center', color: '#e0653a' });
    const opts = ['Отдохнуть у фонтана', 'Повысить уровень', 'Уйти'];
    opts.forEach((o, i) => text(o, px + 24, py + 44 + i * 24, { size: 12, color: i === G.menu.cursor ? '#e8c95a' : '#8f8a9d' }));
    text(`Души: ${G.hero.souls} · уровень: ${15 * G.hero.level}`, W / 2, py + 124, { size: 10, align: 'center' });
    if (G.menu.msg) text(G.menu.msg, W / 2, py + 144, { size: 10, align: 'center', color: '#c9a27e' });
  }
  function renderDead() {
    ctx.fillStyle = 'rgba(20,0,0,0.85)';
    ctx.fillRect(0, 0, W, H);
    text('Ты пал.', W / 2, H / 2 - 30, { size: 28, align: 'center', color: '#a33b3b' });
    text('Твои души остались там, где ты упал.', W / 2, H / 2 + 14, { size: 11, align: 'center' });
    text('Enter — очнуться у фонтана', W / 2, H / 2 + 40, { size: 11, align: 'center', color: '#55505f' });
  }
  function renderVictory() {
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillRect(0, 0, W, H);
    text('Страж Пепла повержен', W / 2, H / 2 - 40, { size: 22, align: 'center', color: '#e8c95a' });
    text('Пелена над Лорном рассеялась... пока.', W / 2, H / 2, { size: 12, align: 'center' });
    text(`Души: ${G.hero.souls} · Уровень: ${G.hero.level}`, W / 2, H / 2 + 26, { size: 11, align: 'center' });
    text('Enter — продолжить путь', W / 2, H / 2 + 52, { size: 11, align: 'center', color: '#55505f' });
  }
  function render() {
    if (G.mode === 'title') renderTitle();
    else {
      renderWorld();
      if (G.mode === 'fountain') renderFountainMenu();
      else if (G.mode === 'inventory') renderInventory();
      else if (G.mode === 'dead') renderDead();
      else if (G.mode === 'victory') renderVictory();
    }
  }

  let last = 0;
  function frame(ts) {
    const dt = Math.min(0.05, (ts - last) / 1000 || 0);
    last = ts;
    update(dt);
    render();
    requestAnimationFrame(frame);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', () => keys.clear());

  parseMap();
  Object.keys(D.sprites).forEach(prepareSprite);
  buildTiles();
  prepareBuildings();
  preparePropArt();
  updateHUD();
  requestAnimationFrame(frame);

  window.PEPEL = {
    G, update, render, onKeyDown, onKeyUp,
    newGame, loadGame, save, spawnEnemies, spawnChests, parseMap,
    setupFountains, spawnProps,
    heroAtk, countItem,
  };
})();
