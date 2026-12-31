'use strict';
window.PEPEL_CHARACTERS = (() => {
  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  function px(g, x, y, w, h, color) {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  }
  const heroCache = {};
  function makeHero(dir, frame, attack) {
    const key = dir + frame + (attack ? 'a' : '');
    if (heroCache[key]) return heroCache[key];
    const c = canvas(36, 36);
    const g = c.getContext('2d');
    const p = (x, y, w, h, color) => px(g, x, y, w, h, color);
    const step = frame % 2;
    const bob = frame === 1 || frame === 3 ? 1 : 0;
    const center = dir === 'side' ? 17 : 18;
    if (dir === 'side') {
      p(center - 7, 26 - bob, 6, 7, '#14121c');
      p(center + 2, 26 - bob, 6, 7, '#14121c');
      p(center - 6, 26 - bob, 4, 6, '#35322c');
      p(center + 3, 26 - bob, 4, 6, '#35322c');
      if (step) {
        p(center - 9, 26 - bob, 6, 7, '#14121c');
        p(center + 4, 26 - bob, 6, 7, '#14121c');
        p(center - 8, 26 - bob, 4, 6, '#35322c');
        p(center + 5, 26 - bob, 4, 6, '#35322c');
      }
      p(center - 8, 32 - bob, 7, 4, '#14121c');
      p(center + 2, 32 - bob, 7, 4, '#14121c');
      p(center - 7, 32 - bob, 5, 3, '#4a453c');
      p(center + 3, 32 - bob, 5, 3, '#4a453c');
    } else {
      p(center - 7, 26 - bob, 6, 7, '#14121c');
      p(center + 1, 26 - bob, 6, 7, '#14121c');
      p(center - 6, 26 - bob, 4, 6, '#35322c');
      p(center + 2, 26 - bob, 4, 6, '#35322c');
      if (step) {
        p(center - 9, 26 - bob, 6, 7, '#14121c');
        p(center + 3, 26 - bob, 6, 7, '#14121c');
        p(center - 8, 26 - bob, 4, 6, '#35322c');
        p(center + 4, 26 - bob, 4, 6, '#35322c');
      }
      p(center - 8, 32 - bob, 7, 4, '#14121c');
      p(center + 1, 32 - bob, 7, 4, '#14121c');
      p(center - 7, 32 - bob, 5, 3, '#4a453c');
      p(center + 2, 32 - bob, 5, 3, '#4a453c');
    }
    if (dir === 'up') {
      p(center - 10, 14 - bob, 20, 14, '#14121c');
      p(center - 9, 14 - bob, 18, 13, '#7e2d2d');
      p(center - 9, 14 - bob, 3, 13, '#a33b3b');
      p(center + 6, 14 - bob, 3, 13, '#4e1f1f');
      p(center - 3, 16 - bob, 1, 9, '#4e1f1f');
      p(center + 3, 18 - bob, 1, 7, '#4e1f1f');
    } else if (dir === 'side') {
      p(center - 14, 15 - bob, 7, 13, '#14121c');
      p(center - 13, 15 - bob, 5, 12, '#a33b3b');
      p(center - 13, 15 - bob, 2, 12, '#e0653a');
      p(center - 9, 17 - bob, 2, 9, '#7e2d2d');
    }
    for (let y = 14; y < 28; y++) {
      const t = (y - 14) / 14;
      const half = 8 + Math.round(t * 2);
      const x0 = center - half, x1 = center + half;
      p(x0 - 1, y - bob, x1 - x0 + 2, 1, '#14121c');
      p(x0, y - bob, x1 - x0, 1, '#4f6d9e');
      p(x0, y - bob, 2, 1, '#7fa3d1');
      p(x1 - 2, y - bob, 2, 1, '#2f425f');
      if (y % 4 === 0) p(x0 + 3, y - bob, 1, 1, '#2f425f');
    }
    p(center - 13, 14 - bob, 6, 6, '#14121c');
    p(center - 12, 14 - bob, 4, 4, '#8a8a96');
    p(center - 12, 14 - bob, 2, 2, '#c3cad6');
    p(center + 7, 14 - bob, 6, 6, '#14121c');
    p(center + 8, 14 - bob, 4, 4, '#5d5d66');
    p(center + 8, 14 - bob, 2, 2, '#8a8a96');
    p(center - 10, 23 - bob, 20, 4, '#14121c');
    p(center - 9, 23 - bob, 18, 2, '#5a4632');
    p(center - 2, 23 - bob, 4, 3, '#e8c95a');
    p(center + 6, 24 - bob, 5, 5, '#6b4a2a');
    p(center + 7, 24 - bob, 3, 2, '#8d5a3b');
    p(center - 15, 16 - bob, 5, 11, '#14121c');
    p(center - 14, 16 - bob, 3, 9, '#4f6d9e');
    p(center - 14, 16 - bob, 1, 9, '#7fa3d1');
    p(center - 14, 24 - bob, 4, 4, '#d8b08a');
    p(center + 10, 16 - bob, 5, 11, '#14121c');
    p(center + 11, 16 - bob, 3, 9, '#2f425f');
    p(center + 11, 24 - bob, 4, 4, '#d8b08a');
    p(center - 17, 18 - bob, 7, 11, '#14121c');
    p(center - 16, 18 - bob, 5, 9, '#6b4a2a');
    p(center - 16, 18 - bob, 1, 9, '#8a8a96');
    p(center - 15, 20 - bob, 3, 3, '#e8c95a');
    p(center - 14, 21 - bob, 1, 1, '#fff3b0');
    p(center - 8, 3 - bob, 16, 13, '#14121c');
    p(center - 7, 2 - bob, 14, 2, '#14121c');
    p(center - 7, 4 - bob, 14, 10, '#3a3547');
    p(center - 7, 4 - bob, 2, 10, '#4b505c');
    p(center + 5, 4 - bob, 2, 10, '#26232f');
    p(center - 6, 14 - bob, 12, 3, '#a33b3b');
    p(center - 6, 14 - bob, 12, 1, '#e0653a');
    p(center - 9, 15 - bob, 3, 7, '#a33b3b');
    p(center - 9, 15 - bob, 1, 7, '#e0653a');
    if (dir === 'down') {
      p(center - 5, 7 - bob, 10, 7, '#d8b08a');
      p(center - 5, 7 - bob, 10, 1, '#f0d0a8');
      p(center - 4, 9 - bob, 1, 1, '#14121c');
      p(center + 3, 9 - bob, 1, 1, '#14121c');
      p(center - 1, 11 - bob, 2, 1, '#a08060');
      p(center - 2, 13 - bob, 4, 1, '#8a6a5a');
      if (!attack) {
        p(center + 12, 15 - bob, 2, 14, '#c3cad6');
        p(center + 12, 15 - bob, 1, 14, '#e8eef5');
        p(center + 11, 27 - bob, 4, 2, '#8a6a3a');
        p(center + 13, 29 - bob, 1, 4, '#5a4632');
      } else {
        p(center - 1, 12 - bob, 3, 18, '#14121c');
        p(center, 12 - bob, 1, 17, '#c3cad6');
        p(center, 12 - bob, 1, 17, '#e8eef5');
        p(center - 2, 11 - bob, 5, 2, '#8a6a3a');
      }
    } else if (dir === 'up') {
      p(center - 6, 4 - bob, 12, 9, '#26232f');
      p(center - 6, 4 - bob, 2, 9, '#4b505c');
      p(center + 4, 4 - bob, 2, 9, '#14121c');
      p(center - 5, 5 - bob, 10, 1, '#4b505c');
      p(center - 3, 8 - bob, 6, 1, '#1c1a26');
      if (!attack) {
        p(center + 8, 8 - bob, 2, 15, '#c3cad6');
        p(center + 8, 8 - bob, 1, 15, '#e8eef5');
        p(center + 7, 21 - bob, 4, 2, '#8a6a3a');
      } else {
        p(center - 1, 1 - bob, 3, 14, '#14121c');
        p(center, 1 - bob, 1, 13, '#c3cad6');
        p(center, 1 - bob, 1, 13, '#e8eef5');
        p(center - 2, 13 - bob, 5, 2, '#8a6a3a');
      }
    } else {
      p(center - 6, 4 - bob, 12, 10, '#3a3547');
      p(center - 5, 3 - bob, 10, 2, '#3a3547');
      p(center - 6, 4 - bob, 2, 10, '#4b505c');
      p(center + 5, 3 - bob, 2, 12, '#14121c');
      p(center + 4, 7 - bob, 7, 7, '#d8b08a');
      p(center + 10, 9 - bob, 2, 2, '#d8b08a');
      p(center + 4, 7 - bob, 7, 1, '#f0d0a8');
      p(center + 5, 9 - bob, 1, 1, '#14121c');
      p(center + 5, 12 - bob, 4, 1, '#a08060');
      if (!attack) {
        p(center - 11, 9 - bob, 2, 15, '#c3cad6');
        p(center - 11, 9 - bob, 1, 15, '#e8eef5');
        p(center - 12, 22 - bob, 4, 2, '#8a6a3a');
      } else {
        p(center + 8, 17 - bob, 11, 3, '#14121c');
        p(center + 8, 17 - bob, 10, 1, '#c3cad6');
        p(center + 8, 18 - bob, 10, 1, '#e8eef5');
        p(center + 7, 16 - bob, 2, 5, '#8a6a3a');
        p(center + 8, 15 - bob, 4, 3, '#d8b08a');
      }
    }
    heroCache[key] = c;
    return c;
  }
  const npcCache = {};
  function makeNPC(variant) {
    if (npcCache[variant]) return npcCache[variant];
    const c = canvas(32, 32);
    const g = c.getContext('2d');
    const p = (x, y, w, h, color) => px(g, x, y, w, h, color);
    const cfg = variant === 1
      ? { hair: '#e0653a', hairDark: '#a33b3b', shirt: '#a33b3b', light: '#c0504d', dark: '#7e2d2d' }
      : variant === 2
        ? { hair: '#8a8a96', hairDark: '#4a4a52', shirt: '#5d5d66', light: '#8a8a96', dark: '#3a3a44' }
        : { hair: '#4caf50', hairDark: '#2e7d32', shirt: '#2196f3', light: '#64b5f6', dark: '#1565c0' };
    p(9, 24, 5, 7, '#14121c');
    p(18, 24, 5, 7, '#14121c');
    p(10, 24, 3, 6, '#35322c');
    p(19, 24, 3, 6, '#35322c');
    p(8, 29, 7, 3, '#14121c');
    p(17, 29, 7, 3, '#14121c');
    p(9, 29, 5, 2, '#4a453c');
    p(18, 29, 5, 2, '#4a453c');
    for (let y = 12; y < 25; y++) {
      const half = 6 + Math.round((y - 12) / 13 * 2);
      const x0 = 16 - half, x1 = 16 + half;
      p(x0 - 1, y, x1 - x0 + 2, 1, '#14121c');
      p(x0, y, x1 - x0, 1, cfg.shirt);
      p(x0, y, 2, 1, cfg.light);
      p(x1 - 2, y, 2, 1, cfg.dark);
    }
    if (variant === 1) {
      p(11, 15, 10, 11, '#6b4a2a');
      p(12, 15, 2, 11, '#8d5a3b');
      p(14, 12, 2, 5, '#5d3a1a');
      p(20, 12, 2, 5, '#5d3a1a');
    }
    p(9, 21, 14, 3, '#14121c');
    p(10, 21, 12, 2, '#5a4632');
    p(15, 21, 3, 2, '#e8c95a');
    p(5, 14, 4, 10, '#14121c');
    p(23, 14, 4, 10, '#14121c');
    p(6, 14, 2, 8, cfg.shirt);
    p(24, 14, 2, 8, cfg.dark);
    p(6, 21, 3, 3, '#d8b08a');
    p(23, 21, 3, 3, '#d8b08a');
    p(9, 3, 14, 11, '#14121c');
    p(10, 2, 12, 2, cfg.hair);
    p(10, 4, 12, 8, cfg.hair);
    p(10, 4, 2, 8, cfg.hairDark);
    p(20, 4, 2, 8, cfg.hairDark);
    p(11, 7, 10, 6, '#d8b08a');
    p(11, 7, 10, 1, '#f0d0a8');
    p(13, 9, 1, 1, '#14121c');
    p(18, 9, 1, 1, '#14121c');
    p(15, 11, 2, 1, '#a08060');
    if (variant === 2) {
      p(9, 3, 14, 5, '#8a8a96');
      p(10, 3, 12, 1, '#c3cad6');
      p(15, 5, 2, 9, '#5d5d66');
      p(4, 16, 7, 10, '#14121c');
      p(5, 16, 5, 8, '#5d5d66');
      p(6, 18, 3, 3, '#e8c95a');
      p(26, 4, 2, 25, '#5d3a1a');
      p(25, 2, 4, 4, '#c3cad6');
      p(26, 2, 2, 2, '#e8eef5');
    } else if (variant === 1) {
      p(25, 12, 2, 15, '#5d3a1a');
      p(22, 9, 8, 5, '#8a8a96');
      p(23, 9, 6, 2, '#c3cad6');
      p(24, 13, 4, 2, '#4a4a52');
    } else {
      p(25, 19, 3, 6, '#29b6f6');
      p(26, 17, 1, 2, '#8d5a3b');
      p(25, 20, 1, 3, '#e1f5fe');
      p(24, 23, 5, 2, '#6b4a2a');
    }
    npcCache[variant] = c;
    return c;
  }
  function makeWretch() {
    const c = canvas(32, 32);
    const g = c.getContext('2d');
    const p = (x, y, w, h, color) => px(g, x, y, w, h, color);
    p(9, 25, 5, 7, '#14121c');
    p(18, 25, 5, 7, '#14121c');
    p(10, 25, 3, 6, '#4c5a42');
    p(19, 25, 3, 6, '#4c5a42');
    p(8, 30, 7, 2, '#14121c');
    p(17, 30, 7, 2, '#14121c');
    for (let y = 11; y < 26; y++) {
      const half = 6 + Math.round((y - 11) / 15 * 2);
      const x0 = 16 - half, x1 = 16 + half;
      p(x0 - 1, y, x1 - x0 + 2, 1, '#14121c');
      p(x0, y, x1 - x0, 1, '#6a7a5a');
      p(x0, y, 2, 1, '#8a9a72');
      p(x1 - 2, y, 2, 1, '#4c5a42');
      if (y % 5 === 0) p(x0 + 2, y, x1 - x0 - 4, 2, '#5d3a1a');
    }
    p(3, 13, 6, 12, '#14121c');
    p(23, 13, 6, 12, '#14121c');
    p(4, 13, 4, 10, '#6a7a5a');
    p(24, 13, 4, 10, '#4c5a42');
    p(3, 24, 4, 3, '#d8d2b0');
    p(25, 24, 4, 3, '#d8d2b0');
    p(4, 25, 1, 2, '#ffffff');
    p(6, 25, 1, 2, '#ffffff');
    p(26, 25, 1, 2, '#ffffff');
    p(28, 25, 1, 2, '#ffffff');
    p(10, 3, 12, 10, '#14121c');
    p(11, 4, 10, 8, '#6a7a5a');
    p(11, 4, 2, 8, '#8a9a72');
    p(20, 4, 1, 8, '#4c5a42');
    p(8, 1, 4, 5, '#4c5a42');
    p(20, 1, 4, 5, '#4c5a42');
    p(9, 0, 2, 3, '#d8d2b0');
    p(21, 0, 2, 3, '#d8d2b0');
    p(13, 6, 2, 2, '#a33b3b');
    p(18, 6, 2, 2, '#a33b3b');
    p(13, 6, 1, 1, '#ff8a65');
    p(18, 6, 1, 1, '#ff8a65');
    p(14, 10, 5, 2, '#14121c');
    p(15, 10, 1, 1, '#d8d2b0');
    p(18, 10, 1, 1, '#d8d2b0');
    p(10, 20, 12, 3, '#5a4632');
    p(15, 20, 3, 3, '#8a6a3a');
    return c;
  }
  function makeHound() {
    const c = canvas(32, 24);
    const g = c.getContext('2d');
    const p = (x, y, w, h, color) => px(g, x, y, w, h, color);
    p(26, 5, 5, 3, '#2b2b33');
    p(29, 3, 3, 4, '#43434f');
    p(30, 2, 2, 2, '#2b2b33');
    for (let y = 8; y < 18; y++) {
      const half = 8 + Math.round(Math.sin((y - 8) / 10 * Math.PI) * 2);
      p(16 - half, y, half * 2, 1, '#2b2b33');
      p(16 - half, y, 3, 1, '#43434f');
      p(16 + half - 3, y, 3, 1, '#1c1c26');
    }
    p(8, 17, 4, 7, '#14121c');
    p(21, 17, 4, 7, '#14121c');
    p(9, 17, 2, 6, '#2b2b33');
    p(22, 17, 2, 6, '#2b2b33');
    p(7, 22, 6, 2, '#14121c');
    p(20, 22, 6, 2, '#14121c');
    p(2, 6, 10, 9, '#14121c');
    p(3, 7, 8, 7, '#2b2b33');
    p(3, 7, 8, 2, '#43434f');
    p(4, 3, 3, 5, '#2b2b33');
    p(9, 3, 3, 5, '#2b2b33');
    p(1, 11, 5, 4, '#43434f');
    p(1, 13, 4, 2, '#14121c');
    p(2, 11, 1, 1, '#e0653a');
    p(6, 9, 2, 2, '#e0653a');
    p(6, 9, 1, 1, '#fff3b0');
    p(2, 14, 1, 2, '#ffffff');
    p(4, 14, 1, 2, '#ffffff');
    p(7, 7, 8, 2, '#43434f');
    p(11, 5, 2, 3, '#2b2b33');
    p(15, 6, 2, 3, '#2b2b33');
    p(19, 5, 2, 3, '#2b2b33');
    p(23, 7, 2, 3, '#2b2b33');
    return c;
  }
  function makeWarden() {
    const c = canvas(40, 40);
    const g = c.getContext('2d');
    const p = (x, y, w, h, color) => px(g, x, y, w, h, color);
    p(8, 14, 24, 22, '#14121c');
    p(9, 14, 22, 20, '#7e2d2d');
    p(9, 14, 3, 20, '#a33b3b');
    p(28, 14, 3, 20, '#4e1f1f');
    p(10, 30, 7, 10, '#14121c');
    p(23, 30, 7, 10, '#14121c');
    p(11, 30, 5, 9, '#3a3a44');
    p(24, 30, 5, 9, '#3a3a44');
    p(8, 38, 10, 2, '#14121c');
    p(22, 38, 10, 2, '#14121c');
    for (let y = 14; y < 31; y++) {
      const half = 10 + Math.round((y - 14) / 17 * 2);
      const x0 = 20 - half, x1 = 20 + half;
      p(x0 - 1, y, x1 - x0 + 2, 1, '#14121c');
      p(x0, y, x1 - x0, 1, '#5d5d66');
      p(x0, y, 3, 1, '#8a8a96');
      p(x1 - 3, y, 3, 1, '#3a3a44');
      if (y % 6 === 0) p(x0 + 4, y, x1 - x0 - 8, 1, '#3a3a44');
    }
    p(4, 14, 9, 7, '#14121c');
    p(27, 14, 9, 7, '#14121c');
    p(5, 14, 7, 5, '#8a8a96');
    p(28, 14, 7, 5, '#5d5d66');
    p(5, 14, 7, 1, '#c3cad6');
    p(28, 14, 7, 1, '#8a8a96');
    p(9, 20, 22, 4, '#5a4632');
    p(18, 20, 4, 4, '#e8c95a');
    p(15, 24, 3, 3, '#a33b3b');
    p(22, 24, 3, 3, '#a33b3b');
    p(2, 19, 8, 12, '#14121c');
    p(3, 19, 6, 10, '#5d5d66');
    p(3, 19, 2, 10, '#8a8a96');
    p(5, 22, 3, 3, '#a33b3b');
    p(34, 10, 4, 24, '#14121c');
    p(35, 10, 2, 22, '#c3cad6');
    p(35, 10, 1, 22, '#e8eef5');
    p(33, 30, 6, 3, '#8a6a3a');
    p(36, 33, 2, 5, '#5a4632');
    p(13, 3, 14, 12, '#14121c');
    p(14, 4, 12, 10, '#5d5d66');
    p(14, 4, 3, 10, '#8a8a96');
    p(24, 4, 2, 10, '#3a3a44');
    p(9, 1, 5, 6, '#3a3a44');
    p(26, 1, 5, 6, '#3a3a44');
    p(8, 0, 3, 4, '#8a8a96');
    p(29, 0, 3, 4, '#8a8a96');
    p(16, 7, 3, 2, '#a33b3b');
    p(21, 7, 3, 2, '#a33b3b');
    p(16, 7, 1, 1, '#ff8a65');
    p(21, 7, 1, 1, '#ff8a65');
    p(17, 12, 6, 2, '#14121c');
    p(18, 12, 1, 1, '#8a8a96');
    p(21, 12, 1, 1, '#8a8a96');
    return c;
  }
  function makeSlime() {
    const c = canvas(28, 24);
    const g = c.getContext('2d');
    const p = (x, y, w, h, color) => px(g, x, y, w, h, color);
    for (let y = 7; y < 22; y++) {
      const t = (y - 7) / 15;
      const half = Math.round(5 + Math.sin(t * Math.PI) * 8);
      const x0 = 14 - half, x1 = 14 + half;
      p(x0 - 1, y, x1 - x0 + 2, 1, '#14121c');
      p(x0, y, x1 - x0, 1, '#4caf50');
      p(x0, y, 2, 1, '#81c784');
      p(x1 - 2, y, 2, 1, '#2e7d32');
    }
    p(9, 11, 3, 3, '#14121c');
    p(16, 11, 3, 3, '#14121c');
    p(10, 11, 1, 1, '#ffffff');
    p(17, 11, 1, 1, '#ffffff');
    p(12, 16, 4, 1, '#2e7d32');
    p(7, 8, 4, 2, '#a5d6a7');
    p(18, 9, 2, 2, '#a5d6a7');
    p(5, 14, 2, 2, '#81c784');
    p(21, 15, 2, 2, '#2e7d32');
    p(10, 21, 3, 3, '#4caf50');
    p(16, 21, 2, 2, '#2e7d32');
    return c;
  }
  function makeBat() {
    const c = canvas(32, 24);
    const g = c.getContext('2d');
    const p = (x, y, w, h, color) => px(g, x, y, w, h, color);
    p(1, 7, 10, 3, '#26232f');
    p(2, 10, 9, 3, '#3a3547');
    p(3, 13, 7, 3, '#26232f');
    p(5, 16, 4, 2, '#3a3547');
    p(21, 7, 10, 3, '#26232f');
    p(21, 10, 9, 3, '#3a3547');
    p(22, 13, 7, 3, '#26232f');
    p(23, 16, 4, 2, '#3a3547');
    p(2, 7, 8, 1, '#8f8a9d');
    p(22, 7, 8, 1, '#8f8a9d');
    p(5, 10, 1, 5, '#8f8a9d');
    p(26, 10, 1, 5, '#8f8a9d');
    p(13, 8, 6, 11, '#14121c');
    p(14, 8, 4, 10, '#3a3547');
    p(14, 8, 1, 10, '#4b505c');
    p(12, 4, 8, 7, '#14121c');
    p(13, 5, 6, 5, '#3a3547');
    p(12, 1, 2, 4, '#26232f');
    p(18, 1, 2, 4, '#26232f');
    p(14, 6, 1, 1, '#e0653a');
    p(17, 6, 1, 1, '#e0653a');
    p(14, 9, 1, 2, '#d8d2b0');
    p(17, 9, 1, 2, '#d8d2b0');
    p(12, 18, 2, 3, '#26232f');
    p(18, 18, 2, 3, '#26232f');
    return c;
  }
  function makeGolem() {
    const c = canvas(40, 40);
    const g = c.getContext('2d');
    const p = (x, y, w, h, color) => px(g, x, y, w, h, color);
    p(9, 29, 8, 11, '#14121c');
    p(23, 29, 8, 11, '#14121c');
    p(10, 29, 6, 10, '#4a4a52');
    p(24, 29, 6, 10, '#4a4a52');
    p(7, 38, 11, 2, '#14121c');
    p(22, 38, 11, 2, '#14121c');
    for (let y = 12; y < 30; y++) {
      const half = 10 + Math.round((y - 12) / 18 * 2);
      const x0 = 20 - half, x1 = 20 + half;
      p(x0 - 1, y, x1 - x0 + 2, 1, '#14121c');
      p(x0, y, x1 - x0, 1, '#6a6a72');
      p(x0, y, 3, 1, '#8a8a96');
      p(x1 - 3, y, 3, 1, '#4a4a52');
    }
    p(1, 15, 9, 15, '#14121c');
    p(30, 15, 9, 15, '#14121c');
    p(2, 15, 7, 13, '#6a6a72');
    p(31, 15, 7, 13, '#4a4a52');
    p(2, 15, 7, 2, '#8a8a96');
    p(31, 15, 7, 2, '#6a6a72');
    p(0, 27, 10, 6, '#14121c');
    p(30, 27, 10, 6, '#14121c');
    p(1, 27, 8, 4, '#4a4a52');
    p(31, 27, 8, 4, '#3a3a44');
    p(13, 3, 14, 10, '#14121c');
    p(14, 4, 12, 8, '#6a6a72');
    p(14, 4, 3, 8, '#8a8a96');
    p(24, 4, 2, 8, '#4a4a52');
    p(16, 7, 3, 2, '#29b6f6');
    p(21, 7, 3, 2, '#29b6f6');
    p(16, 7, 1, 1, '#e1f5fe');
    p(21, 7, 1, 1, '#e1f5fe');
    p(12, 16, 2, 7, '#3a3a44');
    p(26, 20, 2, 6, '#3a3a44');
    p(17, 13, 2, 5, '#3a3a44');
    p(18, 19, 5, 6, '#14121c');
    p(19, 20, 3, 4, '#29b6f6');
    p(20, 20, 1, 3, '#e1f5fe');
    p(7, 18, 3, 2, '#2e7d32');
    p(30, 12, 3, 2, '#2e7d32');
    p(15, 4, 4, 2, '#2e7d32');
    return c;
  }
  const enemyCache = {};
  function makeEnemy(key) {
    if (enemyCache[key]) return enemyCache[key];
    let c;
    if (key === 'wretch') c = makeWretch();
    else if (key === 'hound') c = makeHound();
    else if (key === 'warden') c = makeWarden();
    else if (key === 'slime') c = makeSlime();
    else if (key === 'bat') c = makeBat();
    else c = makeGolem();
    enemyCache[key] = c;
    return c;
  }
  return { makeHero, makeNPC, makeEnemy };
})();
