'use strict';
window.PEPEL_ART = (() => {
  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  function px(g, x, y, w, h, color) {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  }
  function hash(x, y, s = 0) {
    let n = (x * 374761393 + y * 668265263 + s * 1442695041) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }
  function makeGrassTile(v) {
    const c = makeCanvas(16, 16);
    const g = c.getContext('2d');
    const bases = ['#8bc34a', '#86bd47', '#90c84f', '#83b845', '#8fc44e'];
    px(g, 0, 0, 16, 16, bases[v % bases.length]);
    for (let i = 0; i < 7; i++) {
      const x = Math.floor(hash(i, v, 1) * 15);
      const y = Math.floor(hash(i, v, 2) * 15);
      px(g, x, y, 2 + (i % 2), 1, i % 2 ? '#7cb342' : '#aed581');
    }
    for (let i = 0; i < 38; i++) {
      const x = Math.floor(hash(i, v, 3) * 16);
      const y = Math.floor(hash(i, v, 4) * 14);
      const r = hash(i, v, 5);
      const color = r < 0.34 ? '#5d8f35' : (r < 0.72 ? '#689f38' : '#aed581');
      const h = r < 0.18 ? 3 : 2;
      px(g, x, y, 1, h, color);
      if (r > 0.94) px(g, x + 1, y + 1, 1, 1, '#c5e1a5');
    }
    if (v === 1) {
      for (let i = 0; i < 2; i++) {
        const x = 2 + Math.floor(hash(i, v, 6) * 12);
        const y = 2 + Math.floor(hash(i, v, 7) * 11);
        px(g, x, y + 1, 1, 2, '#4e7a31');
        px(g, x - 1, y, 1, 1, i === 0 ? '#fff3b0' : '#e1bee7');
        px(g, x + 1, y, 1, 1, i === 0 ? '#fff3b0' : '#e1bee7');
        px(g, x, y - 1, 1, 1, '#fff3b0');
      }
    }
    return c;
  }
  function makeDirtTile() {
    const c = makeCanvas(16, 16);
    const g = c.getContext('2d');
    px(g, 0, 0, 16, 16, '#d7b56d');
    for (let i = 0; i < 8; i++) {
      const x = Math.floor(hash(i, 9, 1) * 15);
      const y = Math.floor(hash(i, 9, 2) * 15);
      px(g, x, y, 2, 1, i % 2 ? '#c29b5a' : '#e6c988');
    }
    for (let i = 0; i < 38; i++) {
      const x = Math.floor(hash(i, 9, 3) * 16);
      const y = Math.floor(hash(i, 9, 4) * 16);
      const r = hash(i, 9, 5);
      px(g, x, y, 1, 1, r < 0.45 ? '#c29b5a' : (r < 0.8 ? '#e6c988' : '#b08a4a'));
    }
    for (let i = 0; i < 4; i++) {
      const x = 1 + Math.floor(hash(i, 9, 6) * 13);
      const y = 1 + Math.floor(hash(i, 9, 7) * 13);
      px(g, x, y, 2, 1, '#9e8a68');
      px(g, x, y, 1, 1, '#c9b28a');
    }
    return c;
  }
  function makeBigTree(variant) {
    const c = makeCanvas(48, 48);
    const g = c.getContext('2d');
    for (let y = 39; y < 48; y++) {
      for (let x = 3; x < 45; x++) {
        const dx = (x - 24) / 21, dy = (y - 43) / 4;
        if (dx * dx + dy * dy < 1) px(g, x, y, 1, 1, 'rgba(0,0,0,0.24)');
      }
    }
    px(g, 19, 27, 10, 18, '#3e2723');
    px(g, 21, 27, 7, 18, '#5d4037');
    px(g, 22, 27, 4, 18, '#6b4a2a');
    px(g, 22, 27, 1, 18, '#8d5a3b');
    px(g, 25, 27, 1, 18, '#4e342e');
    px(g, 15, 42, 8, 3, '#3e2723');
    px(g, 26, 42, 8, 3, '#3e2723');
    px(g, 17, 40, 5, 3, '#5d4037');
    px(g, 27, 40, 5, 3, '#5d4037');
    px(g, 16, 24, 6, 6, '#5d4037');
    px(g, 27, 23, 6, 6, '#5d4037');
    const shift = variant === 2 ? 1 : 0;
    const lobes = [
      [24, 15 + shift, 21, 14],
      [13, 19 + shift, 12, 11],
      [35, 19 + shift, 12, 11],
      [17, 9 + shift, 13, 10],
      [32, 9 + shift, 13, 10],
      [24, 24 + shift, 17, 9],
    ];
    for (let y = 0; y < 35; y++) {
      for (let x = 0; x < 48; x++) {
        let best = Infinity;
        for (const [cx, cy, rx, ry] of lobes) {
          const dx = (x - cx) / rx, dy = (y - cy) / ry;
          const d = dx * dx + dy * dy;
          if (d < best) best = d;
        }
        if (best > 1) continue;
        const n = hash(x, y, variant * 19 + 3);
        const green = variant === 3;
        const golden = variant === 2;
        let color;
        if (best > 0.78) {
          color = green ? (n < 0.55 ? '#1f2e22' : '#2e4a2c') : (golden ? (n < 0.55 ? '#8d5a00' : '#b07800') : (n < 0.55 ? '#7e2d00' : '#a83c00'));
        } else {
          const light = (47 - x) / 47 * 0.34 + (34 - y) / 34 * 0.24 + n * 0.42;
          if (green) {
            if (light > 0.72) color = '#c5e1a5';
            else if (light > 0.56) color = '#a5d6a7';
            else if (light > 0.39) color = '#81c784';
            else if (light > 0.23) color = '#4caf50';
            else color = '#2e7d32';
          } else if (golden) {
            if (light > 0.72) color = '#fff3b0';
            else if (light > 0.56) color = '#ffe0a3';
            else if (light > 0.39) color = '#f8c471';
            else if (light > 0.23) color = '#e6a23c';
            else color = '#c27a1a';
          } else {
            if (light > 0.72) color = '#ffe0a3';
            else if (light > 0.56) color = '#f8c471';
            else if (light > 0.39) color = '#f39c12';
            else if (light > 0.23) color = '#e67e22';
            else color = '#d35400';
          }
        }
        px(g, x, y, 1, 1, color);
      }
    }
    for (let i = 0; i < 34; i++) {
      const x = Math.floor(hash(i, variant, 11) * 44) + 2;
      const y = Math.floor(hash(i, variant, 12) * 27) + 3;
      const n = hash(i, variant, 13);
      const color = variant === 3
        ? (n > 0.72 ? '#c5e1a5' : (n > 0.35 ? '#81c784' : '#1f2e22'))
        : (variant === 2
          ? (n > 0.72 ? '#fff3b0' : (n > 0.35 ? '#f8c471' : '#8d5a00'))
          : (n > 0.72 ? '#ffe0a3' : (n > 0.35 ? '#f8c471' : '#a83c00')));
      px(g, x, y, n > 0.5 ? 2 : 1, 1, color);
    }
    return c;
  }
  function makeHouse(variant = 1) {
    const c = makeCanvas(96, 80);
    const g = c.getContext('2d');
    const roofDark = variant === 2 ? '#4e342e' : '#a83c3c';
    const roofMain = variant === 2 ? '#8d5a3b' : '#c0504d';
    const roofLight = variant === 2 ? '#a06a43' : '#e07a7a';
    const roofEdge = variant === 2 ? '#3e2723' : '#7e2d2d';
    px(g, 7, 72, 82, 6, 'rgba(0,0,0,0.22)');
    px(g, 8, 62, 80, 14, '#9e9e9e');
    for (let y = 64; y < 76; y += 4) {
      px(g, 8, y, 80, 1, '#7a7a7a');
      for (let x = 10 + ((y / 4) % 2) * 5; x < 86; x += 10) px(g, x, y + 1, 1, 3, '#7a7a7a');
    }
    px(g, 8, 62, 80, 2, '#b0b0b0');
    px(g, 12, 34, 72, 30, '#8d5a3b');
    for (let x = 14; x < 84; x += 6) {
      px(g, x, 34, 3, 30, '#a06a43');
      px(g, x + 3, 34, 1, 30, '#6b4226');
    }
    px(g, 12, 34, 72, 3, '#6b4226');
    px(g, 12, 60, 72, 4, '#5d3a1a');
    px(g, 12, 34, 3, 30, '#5d3a1a');
    px(g, 81, 34, 3, 30, '#5d3a1a');
    px(g, 76, 34, 8, 30, 'rgba(0,0,0,0.16)');
    px(g, 82, 34, 2, 30, 'rgba(0,0,0,0.20)');
    for (let y = 0; y < 36; y++) {
      const half = 5 + y * 1.15;
      const x0 = Math.round(48 - half), x1 = Math.round(48 + half);
      px(g, x0, y, x1 - x0, 1, y % 4 === 0 ? roofDark : roofMain);
      px(g, x0 + 2, y, 4, 1, roofLight);
      px(g, x1 - 4, y, 4, 1, roofDark);
      if (y % 4 === 0) {
        for (let x = x0 + 5 + ((y / 4) % 2) * 3; x < x1 - 3; x += 7) px(g, x, y, 1, 4, roofEdge);
      }
    }
    px(g, 2, 34, 92, 3, roofEdge);
    px(g, 4, 37, 88, 2, roofDark);
    px(g, 68, 4, 10, 20, '#6b4226');
    px(g, 70, 4, 3, 20, '#8d5a3b');
    px(g, 66, 2, 14, 4, '#4e342e');
    px(g, 68, 0, 4, 2, '#8f8a9d');
    px(g, 74, 0, 3, 2, '#8f8a9d');
    px(g, 40, 46, 16, 22, '#4e342e');
    px(g, 42, 48, 12, 20, '#8d5a3b');
    px(g, 43, 48, 2, 20, '#a06a43');
    px(g, 50, 48, 2, 20, '#6b4226');
    px(g, 52, 56, 2, 2, '#e8c95a');
    for (const wx of [20, 64]) {
      px(g, wx, 42, 12, 11, '#4e342e');
      px(g, wx + 1, 43, 10, 8, '#90caf9');
      px(g, wx + 2, 43, 3, 3, '#e3f2fd');
      px(g, wx + 5, 43, 1, 8, '#4e342e');
      px(g, wx + 1, 46, 10, 1, '#4e342e');
      px(g, wx - 1, 53, 14, 2, '#5d3a1a');
      px(g, wx, 51, 2, 2, '#4caf50');
      px(g, wx + 5, 51, 2, 2, '#a33b3b');
      px(g, wx + 9, 51, 2, 2, '#4caf50');
    }
    px(g, 34, 40, 4, 6, '#e8c95a');
    px(g, 35, 41, 2, 3, '#fff3b0');
    return c;
  }
  function makeBarn() {
    const c = makeCanvas(96, 80);
    const g = c.getContext('2d');
    px(g, 5, 72, 86, 6, 'rgba(0,0,0,0.22)');
    px(g, 4, 62, 88, 14, '#b0b0b0');
    for (let x = 6; x < 90; x += 9) {
      px(g, x, 64, 6, 5, '#8a8a8a');
      px(g, x, 64, 6, 1, '#d0d0d0');
    }
    px(g, 4, 62, 88, 2, '#d0d0d0');
    px(g, 8, 30, 80, 34, '#7a4a2a');
    for (let x = 10; x < 86; x += 5) {
      px(g, x, 30, 3, 34, '#8d5a3b');
      px(g, x + 3, 30, 1, 34, '#5d3a1a');
    }
    px(g, 8, 30, 80, 3, '#5d3a1a');
    px(g, 8, 60, 80, 4, '#4e342e');
    px(g, 76, 30, 12, 34, 'rgba(0,0,0,0.16)');
    for (let y = 0; y < 32; y++) {
      const half = 7 + y * 1.35;
      const x0 = Math.round(48 - half), x1 = Math.round(48 + half);
      px(g, x0, y, x1 - x0, 1, y % 5 === 0 ? '#4e342e' : '#6b4226');
      px(g, x0 + 2, y, 4, 1, '#8d5a3b');
      px(g, x1 - 4, y, 4, 1, '#3e2723');
    }
    px(g, 0, 30, 96, 3, '#3e2723');
    px(g, 30, 40, 36, 24, '#3e2723');
    px(g, 33, 42, 30, 22, '#8d5a3b');
    px(g, 47, 42, 3, 22, '#5d3a1a');
    px(g, 35, 44, 10, 2, '#a06a43');
    px(g, 52, 44, 10, 2, '#a06a43');
    px(g, 45, 52, 3, 3, '#e8c95a');
    px(g, 51, 52, 3, 3, '#e8c95a');
    for (const wx of [16, 72]) {
      px(g, wx, 38, 10, 9, '#3e2723');
      px(g, wx + 1, 39, 8, 7, '#ffd54f');
      px(g, wx + 4, 39, 1, 7, '#3e2723');
      px(g, wx + 1, 42, 8, 1, '#3e2723');
    }
    px(g, 12, 22, 4, 8, '#4e342e');
    px(g, 80, 22, 4, 8, '#4e342e');
    return c;
  }
  function makeStall() {
    const c = makeCanvas(72, 56);
    const g = c.getContext('2d');
    px(g, 3, 48, 66, 6, 'rgba(0,0,0,0.22)');
    px(g, 5, 28, 62, 20, '#6b4226');
    px(g, 7, 30, 58, 5, '#8d5a3b');
    px(g, 7, 39, 58, 3, '#5d3a1a');
    for (let x = 9; x < 64; x += 8) px(g, x, 34, 1, 14, '#4e342e');
    px(g, 5, 28, 62, 3, '#a06a43');
    px(g, 7, 4, 4, 26, '#5d3a1a');
    px(g, 61, 4, 4, 26, '#5d3a1a');
    for (let x = 0; x < 72; x += 9) {
      px(g, x, 0, 9, 8, (x / 9) % 2 === 0 ? '#c0504d' : '#e8c95a');
      px(g, x + 1, 1, 2, 5, (x / 9) % 2 === 0 ? '#e07a7a' : '#fff3b0');
    }
    px(g, 0, 8, 72, 2, '#7e2d2d');
    for (let x = 4; x < 72; x += 9) px(g, x, 10, 1, 3, '#7e2d2d');
    const pots = [[20, '#4caf50'], [42, '#9c27b0'], [58, '#29b6f6']];
    for (const [cx, color] of pots) {
      px(g, cx - 7, 17, 14, 11, '#37474f');
      px(g, cx - 6, 17, 12, 3, color);
      px(g, cx - 8, 16, 16, 2, '#263238');
      px(g, cx - 4, 15, 2, 2, color);
      px(g, cx + 2, 13, 2, 2, color);
      px(g, cx - 5, 20, 2, 5, '#546e7a');
    }
    px(g, 10, 31, 8, 12, '#8d5a3b');
    px(g, 11, 32, 6, 2, '#a06a43');
    px(g, 52, 31, 10, 12, '#8d5a3b');
    px(g, 53, 32, 8, 2, '#a06a43');
    px(g, 30, 31, 6, 8, '#e8c95a');
    px(g, 31, 32, 4, 5, '#fff3b0');
    px(g, 38, 32, 5, 7, '#b06ab0');
    px(g, 39, 33, 3, 4, '#e1bee7');
    px(g, 26, 12, 20, 8, '#5d3a1a');
    px(g, 28, 13, 16, 5, '#d8d2b0');
    px(g, 31, 14, 10, 1, '#8f8a9d');
    px(g, 31, 16, 7, 1, '#8f8a9d');
    return c;
  }
  function makeWell() {
    const c = makeCanvas(24, 32);
    const g = c.getContext('2d');
    px(g, 2, 27, 20, 4, 'rgba(0,0,0,0.22)');
    px(g, 3, 14, 18, 13, '#9e9e9e');
    px(g, 3, 14, 18, 2, '#b0b0b0');
    for (let y = 17; y < 26; y += 4) {
      px(g, 3, y, 18, 1, '#7a7a7a');
      px(g, 7 + ((y / 4) % 2) * 4, y + 1, 1, 3, '#7a7a7a');
      px(g, 15, y + 1, 1, 3, '#7a7a7a');
    }
    px(g, 6, 16, 12, 6, '#22334a');
    px(g, 7, 17, 8, 2, '#3a5578');
    px(g, 5, 2, 3, 14, '#5d3a1a');
    px(g, 16, 2, 3, 14, '#5d3a1a');
    px(g, 3, 0, 18, 4, '#8d5a3b');
    px(g, 4, 0, 16, 1, '#a06a43');
    px(g, 11, 4, 2, 8, '#8f8a9d');
    px(g, 9, 11, 6, 4, '#6b4a2a');
    px(g, 10, 11, 4, 1, '#8d5a3b');
    return c;
  }
  function makeClothesline() {
    const c = makeCanvas(48, 32);
    const g = c.getContext('2d');
    px(g, 2, 29, 44, 3, 'rgba(0,0,0,0.18)');
    px(g, 4, 4, 3, 25, '#5d3a1a');
    px(g, 41, 4, 3, 25, '#5d3a1a');
    px(g, 4, 4, 1, 25, '#8d5a3b');
    px(g, 41, 4, 1, 25, '#8d5a3b');
    px(g, 6, 7, 36, 1, '#8f8a9d');
    px(g, 6, 12, 36, 1, '#8f8a9d');
    const colors = ['#4caf50', '#e0653a', '#29b6f6', '#e8c95a'];
    for (let i = 0; i < 4; i++) {
      const x = 9 + i * 9;
      px(g, x, 8, 6, 9, colors[i]);
      px(g, x + 1, 8, 2, 9, i % 2 ? '#e07a7a' : '#81c784');
      px(g, x + 4, 8, 1, 9, '#37474f');
      px(g, x + 1, 6, 1, 2, '#d8d2b0');
      px(g, x + 4, 6, 1, 2, '#d8d2b0');
      px(g, x + 1, 17, 4, 1, colors[i]);
    }
    px(g, 12, 13, 5, 7, '#e0653a');
    px(g, 30, 13, 5, 7, '#4caf50');
    return c;
  }
  function makeTower() {
    const c = makeCanvas(48, 80);
    const g = c.getContext('2d');
    px(g, 4, 72, 40, 6, 'rgba(0,0,0,0.22)');
    px(g, 8, 20, 32, 54, '#9e9e9e');
    for (let y = 24; y < 72; y += 6) {
      px(g, 8, y, 32, 1, '#7a7a7a');
      for (let x = 11 + ((y / 6) % 2) * 5; x < 38; x += 9) px(g, x, y + 1, 1, 5, '#7a7a7a');
    }
    px(g, 8, 20, 3, 54, '#b0b0b0');
    px(g, 37, 20, 3, 54, '#7a7a7a');
    for (let x = 6; x < 42; x += 8) px(g, x, 14, 5, 8, '#9e9e9e');
    px(g, 6, 14, 36, 2, '#b0b0b0');
    for (let y = 0; y < 16; y++) {
      const half = 4 + y * 1.25;
      const x0 = Math.round(24 - half), x1 = Math.round(24 + half);
      px(g, x0, y, x1 - x0, 1, y % 5 === 0 ? '#a83c3c' : '#c0504d');
      px(g, x0 + 1, y, 3, 1, '#e07a7a');
      px(g, x1 - 3, y, 3, 1, '#a83c3c');
    }
    px(g, 4, 14, 40, 3, '#7e2d2d');
    px(g, 19, 52, 12, 22, '#4e342e');
    px(g, 21, 54, 8, 20, '#8d5a3b');
    px(g, 22, 54, 2, 20, '#a06a43');
    px(g, 27, 62, 2, 2, '#e8c95a');
    px(g, 18, 30, 12, 10, '#3e2723');
    px(g, 19, 31, 10, 8, '#ffd54f');
    px(g, 23, 31, 2, 8, '#3e2723');
    px(g, 19, 34, 10, 1, '#3e2723');
    px(g, 18, 46, 12, 3, '#5d3a1a');
    return c;
  }
  function makeCabin() {
    const c = makeCanvas(48, 56);
    const g = c.getContext('2d');
    px(g, 3, 49, 42, 5, 'rgba(0,0,0,0.22)');
    px(g, 6, 24, 36, 26, '#8d5a3b');
    for (let x = 8; x < 42; x += 5) {
      px(g, x, 24, 3, 26, '#a06a43');
      px(g, x + 3, 24, 1, 26, '#6b4226');
    }
    px(g, 6, 24, 36, 3, '#5d3a1a');
    px(g, 6, 47, 36, 3, '#5d3a1a');
    px(g, 36, 24, 6, 26, 'rgba(0,0,0,0.16)');
    for (let y = 2; y < 26; y++) {
      const half = 4 + (y - 2) * 1.05;
      const x0 = Math.round(24 - half), x1 = Math.round(24 + half);
      px(g, x0, y, x1 - x0, 1, y % 4 === 0 ? '#a07830' : '#c29b4a');
      px(g, x0 + 1, y, 3, 1, '#e6c988');
      px(g, x1 - 3, y, 3, 1, '#8d6a2a');
    }
    px(g, 3, 24, 42, 3, '#7a5a20');
    px(g, 18, 34, 12, 16, '#4e342e');
    px(g, 20, 36, 8, 14, '#6b4226');
    px(g, 21, 36, 2, 14, '#8d5a3b');
    px(g, 26, 42, 2, 2, '#e8c95a');
    px(g, 9, 30, 7, 6, '#3e2723');
    px(g, 10, 31, 5, 4, '#ffd54f');
    px(g, 32, 30, 7, 6, '#3e2723');
    px(g, 33, 31, 5, 4, '#ffd54f');
    px(g, 34, 4, 6, 12, '#6b4226');
    px(g, 32, 2, 10, 3, '#4e342e');
    return c;
  }
  function makeWindmillFrames() {
    const frames = [];
    for (let f = 0; f < 4; f++) {
      const c = makeCanvas(64, 80);
      const g = c.getContext('2d');
      px(g, 7, 72, 50, 6, 'rgba(0,0,0,0.22)');
      px(g, 16, 26, 32, 48, '#9e9e9e');
      px(g, 16, 26, 4, 48, '#b0b0b0');
      px(g, 44, 26, 4, 48, '#7a7a7a');
      for (let y = 32; y < 72; y += 6) {
        px(g, 16, y, 32, 1, '#7a7a7a');
        for (let x = 20 + ((y / 6) % 2) * 5; x < 46; x += 9) px(g, x, y + 1, 1, 5, '#7a7a7a');
      }
      for (let y = 8; y < 28; y++) {
        const half = 6 + (y - 8) * 1.25;
        const x0 = Math.round(32 - half), x1 = Math.round(32 + half);
        px(g, x0, y, x1 - x0, 1, y % 4 === 0 ? '#a83c3c' : '#c0504d');
        px(g, x0 + 1, y, 3, 1, '#e07a7a');
      }
      px(g, 12, 26, 40, 3, '#7e2d2d');
      px(g, 27, 54, 10, 20, '#4e342e');
      px(g, 29, 56, 6, 18, '#8d5a3b');
      px(g, 27, 36, 10, 8, '#3e2723');
      px(g, 28, 37, 8, 6, '#ffd54f');
      px(g, 29, 24, 6, 6, '#5d3a1a');
      const angle = f * Math.PI / 2;
      for (let b = 0; b < 4; b++) {
        const a = angle + b * Math.PI / 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        for (let i = 5; i <= 28; i += 2) {
          const x = Math.round(32 + ca * i), y = Math.round(26 + sa * i);
          px(g, x - 1, y - 1, 3, 3, '#8d5a3b');
          if (i > 9) {
            const ox = Math.round(-sa * 2), oy = Math.round(ca * 2);
            px(g, x + ox - 1, y + oy - 1, 3, 3, '#d8d2b0');
            px(g, x + ox, y + oy, 1, 1, '#fff3b0');
          }
        }
      }
      px(g, 29, 23, 6, 6, '#3e2723');
      px(g, 30, 24, 4, 4, '#8d5a3b');
      px(g, 31, 25, 2, 2, '#e8c95a');
      frames.push(c);
    }
    return frames;
  }
  function makeForge() {
    const c = makeCanvas(32, 32);
    const g = c.getContext('2d');
    px(g, 2, 28, 28, 4, 'rgba(0,0,0,0.22)');
    px(g, 3, 10, 14, 18, '#7a7a7a');
    px(g, 3, 10, 14, 2, '#9e9e9e');
    px(g, 4, 14, 12, 8, '#3e2723');
    px(g, 5, 16, 10, 5, '#e0653a');
    px(g, 7, 14, 6, 5, '#e8c95a');
    px(g, 9, 12, 3, 4, '#fff3b0');
    px(g, 5, 4, 8, 7, '#7a7a7a');
    px(g, 5, 4, 8, 1, '#9e9e9e');
    px(g, 20, 20, 9, 3, '#3a3a44');
    px(g, 21, 18, 7, 2, '#5d5d66');
    px(g, 23, 23, 4, 5, '#3a3a44');
    px(g, 20, 28, 10, 2, '#26232f');
    px(g, 18, 12, 3, 12, '#5d3a1a');
    px(g, 17, 10, 5, 3, '#8f8a9d');
    px(g, 27, 8, 2, 14, '#5d3a1a');
    px(g, 26, 6, 4, 3, '#8f8a9d');
    return c;
  }
  const heroCache = {};
  function makeHero(dir, frame, attack) {
    const key = dir + frame + (attack ? 'a' : '');
    if (heroCache[key]) return heroCache[key];
    const c = makeCanvas(32, 32);
    const g = c.getContext('2d');
    const px = (x, y, w, h, color) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
    const step = frame % 2;
    const bob = frame === 1 || frame === 3 ? 1 : 0;
    const center = dir === 'side' ? 15 : 16;
    if (dir === 'side') {
      px(center - 6, 23 - bob, 5, 6, '#14121c');
      px(center + 2, 23 - bob, 5, 6, '#14121c');
      px(center - 5, 23 - bob, 3, 5, '#35322c');
      px(center + 3, 23 - bob, 3, 5, '#35322c');
      if (step) {
        px(center - 7, 23 - bob, 5, 6, '#14121c');
        px(center + 4, 23 - bob, 5, 6, '#14121c');
        px(center - 6, 23 - bob, 3, 5, '#35322c');
        px(center + 5, 23 - bob, 3, 5, '#35322c');
      }
      px(center - 7, 28 - bob, 6, 3, '#14121c');
      px(center + 2, 28 - bob, 6, 3, '#14121c');
      px(center - 6, 28 - bob, 4, 2, '#4a453c');
      px(center + 3, 28 - bob, 4, 2, '#4a453c');
    } else {
      px(center - 6, 23 - bob, 5, 6, '#14121c');
      px(center + 1, 23 - bob, 5, 6, '#14121c');
      px(center - 5, 23 - bob, 3, 5, '#35322c');
      px(center + 2, 23 - bob, 3, 5, '#35322c');
      if (step) {
        px(center - 8, 23 - bob, 5, 6, '#14121c');
        px(center + 3, 23 - bob, 5, 6, '#14121c');
        px(center - 7, 23 - bob, 3, 5, '#35322c');
        px(center + 4, 23 - bob, 3, 5, '#35322c');
      }
      px(center - 7, 28 - bob, 6, 3, '#14121c');
      px(center + 1, 28 - bob, 6, 3, '#14121c');
      px(center - 6, 28 - bob, 4, 2, '#4a453c');
      px(center + 2, 28 - bob, 4, 2, '#4a453c');
    }
    if (dir === 'up') {
      px(center - 9, 12 - bob, 18, 13, '#14121c');
      px(center - 8, 12 - bob, 16, 12, '#2f425f');
      px(center - 8, 12 - bob, 2, 12, '#4f6d9e');
      px(center + 6, 12 - bob, 2, 12, '#1c2940');
      px(center - 4, 14 - bob, 1, 8, '#1c2940');
      px(center + 3, 16 - bob, 1, 7, '#1c2940');
    } else if (dir === 'side') {
      px(center - 12, 13 - bob, 6, 12, '#14121c');
      px(center - 11, 13 - bob, 4, 11, '#a33b3b');
      px(center - 11, 13 - bob, 1, 11, '#e0653a');
      px(center - 8, 15 - bob, 2, 8, '#7e2d2d');
    }
    for (let y = 12; y < 25; y++) {
      const t = (y - 12) / 13;
      const half = 7 + Math.round(t * 2);
      const x0 = center - half, x1 = center + half;
      px(x0 - 1, y - bob, x1 - x0 + 2, 1, '#14121c');
      px(x0, y - bob, x1 - x0, 1, '#4f6d9e');
      px(x0, y - bob, 2, 1, '#7fa3d1');
      px(x1 - 2, y - bob, 2, 1, '#2f425f');
      if (y % 4 === 0) px(x0 + 3, y - bob, 1, 1, '#2f425f');
    }
    px(center - 9, 20 - bob, 18, 3, '#14121c');
    px(center - 8, 20 - bob, 16, 2, '#5a4632');
    px(center - 1, 20 - bob, 3, 2, '#e8c95a');
    px(center + 5, 21 - bob, 4, 4, '#6b4a2a');
    px(center + 6, 21 - bob, 2, 2, '#8d5a3b');
    px(center - 12, 14 - bob, 4, 9, '#14121c');
    px(center + 8, 14 - bob, 4, 9, '#14121c');
    px(center - 11, 14 - bob, 2, 8, '#4f6d9e');
    px(center + 9, 14 - bob, 2, 8, '#2f425f');
    px(center - 11, 14 - bob, 1, 8, '#7fa3d1');
    px(center + 10, 14 - bob, 1, 8, '#1c2940');
    px(center - 11, 21 - bob, 3, 3, '#d8b08a');
    px(center + 9, 21 - bob, 3, 3, '#d8b08a');
    px(center - 7, 2 - bob, 14, 12, '#14121c');
    px(center - 6, 1 - bob, 12, 2, '#14121c');
    px(center - 6, 3 - bob, 12, 9, '#3a3547');
    px(center - 6, 3 - bob, 2, 9, '#4b505c');
    px(center + 4, 3 - bob, 2, 9, '#26232f');
    px(center - 5, 12 - bob, 10, 2, '#a33b3b');
    px(center - 5, 12 - bob, 10, 1, '#e0653a');
    if (dir === 'down') {
      px(center - 4, 6 - bob, 8, 6, '#d8b08a');
      px(center - 4, 6 - bob, 8, 1, '#f0d0a8');
      px(center - 3, 8 - bob, 1, 1, '#14121c');
      px(center + 2, 8 - bob, 1, 1, '#14121c');
      px(center - 1, 10 - bob, 2, 1, '#a08060');
      px(center - 8, 13 - bob, 3, 6, '#a33b3b');
      px(center - 8, 13 - bob, 1, 6, '#e0653a');
      if (!attack) {
        px(center + 10, 13 - bob, 2, 12, '#c3cad6');
        px(center + 10, 13 - bob, 1, 12, '#e8eef5');
        px(center + 9, 23 - bob, 4, 2, '#8a6a3a');
        px(center + 11, 25 - bob, 1, 3, '#5a4632');
      } else {
        px(center - 1, 11 - bob, 3, 15, '#14121c');
        px(center, 11 - bob, 1, 14, '#c3cad6');
        px(center, 11 - bob, 1, 14, '#e8eef5');
        px(center - 2, 10 - bob, 5, 2, '#8a6a3a');
      }
    } else if (dir === 'up') {
      px(center - 5, 3 - bob, 10, 8, '#26232f');
      px(center - 5, 3 - bob, 2, 8, '#4b505c');
      px(center + 3, 3 - bob, 2, 8, '#14121c');
      px(center - 4, 4 - bob, 8, 1, '#4b505c');
      px(center - 8, 13 - bob, 3, 6, '#a33b3b');
      px(center - 8, 13 - bob, 1, 6, '#e0653a');
      if (!attack) {
        px(center + 7, 7 - bob, 2, 13, '#c3cad6');
        px(center + 7, 7 - bob, 1, 13, '#e8eef5');
        px(center + 6, 18 - bob, 4, 2, '#8a6a3a');
      } else {
        px(center - 1, 1 - bob, 3, 12, '#14121c');
        px(center, 1 - bob, 1, 11, '#c3cad6');
        px(center, 1 - bob, 1, 11, '#e8eef5');
        px(center - 2, 11 - bob, 5, 2, '#8a6a3a');
      }
    } else {
      px(center - 5, 3 - bob, 11, 9, '#3a3547');
      px(center - 4, 2 - bob, 9, 2, '#3a3547');
      px(center - 5, 3 - bob, 2, 9, '#4b505c');
      px(center + 4, 2 - bob, 2, 11, '#14121c');
      px(center + 3, 6 - bob, 6, 6, '#d8b08a');
      px(center + 8, 8 - bob, 2, 2, '#d8b08a');
      px(center + 3, 6 - bob, 6, 1, '#f0d0a8');
      px(center + 4, 8 - bob, 1, 1, '#14121c');
      px(center - 9, 13 - bob, 3, 7, '#a33b3b');
      px(center - 9, 13 - bob, 1, 7, '#e0653a');
      if (!attack) {
        px(center - 9, 8 - bob, 2, 13, '#c3cad6');
        px(center - 9, 8 - bob, 1, 13, '#e8eef5');
        px(center - 10, 19 - bob, 4, 2, '#8a6a3a');
      } else {
        px(center + 7, 14 - bob, 10, 3, '#14121c');
        px(center + 7, 14 - bob, 9, 1, '#c3cad6');
        px(center + 7, 15 - bob, 9, 1, '#e8eef5');
        px(center + 6, 13 - bob, 2, 5, '#8a6a3a');
        px(center + 7, 12 - bob, 4, 3, '#d8b08a');
      }
    }
    heroCache[key] = c;
    return c;
  }
  return {
    hash,
    makeHero,
    makeGrassTile,
    makeDirtTile,
    makeBigTree,
    makeHouse,
    makeBarn,
    makeStall,
    makeWell,
    makeClothesline,
    makeTower,
    makeCabin,
    makeWindmillFrames,
    makeForge,
  };
})();
