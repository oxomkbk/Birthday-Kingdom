// Procedural, resolution-independent textures generated at load time (no external downloads).
import * as THREE from 'three';
import { canvasTexture, mulberry32, TAU } from './util.js';

// ---- tileable value noise ------------------------------------------------
function makeNoise(seed = 1, period = 64) {
  const r = mulberry32(seed);
  const grid = new Float32Array(period * period).map(() => r());
  const at = (x, y) => grid[((y % period + period) % period) * period + ((x % period + period) % period)];
  const sm = t => t * t * (3 - 2 * t);
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = sm(x - xi), yf = sm(y - yi);
    const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  };
}
export function fbmFactory(seed = 1, period = 16) {
  const n = makeNoise(seed, period * 8);
  return (x, y, oct = 5) => {
    let s = 0, a = 0.5, f = 1;
    for (let i = 0; i < oct; i++) { s += a * n(x * f, y * f); a *= 0.5; f *= 2; }
    return s;
  };
}

function pixelTexture(size, fn, opts = {}) {
  return canvasTexture(size, size, (g) => {
    const img = g.createImageData(size, size);
    const d = img.data;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const [r, gg, b, a = 255] = fn(x / size, y / size, x, y);
      const i = (y * size + x) * 4;
      d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = a;
    }
    g.putImageData(img, 0, 0);
  }, opts);
}

const cache = {};
const once = (k, f) => cache[k] || (cache[k] = f());

export const tex = {
  // Woven runner with a fine repeating gold border. Detail is baked once and mip-filtered.
  carpet: () => once('carpet', () => canvasTexture(1024, 1024, (g, w, h) => {
    const red = g.createLinearGradient(0, 0, w, 0);
    red.addColorStop(0, '#670f32'); red.addColorStop(0.17, '#961733');
    red.addColorStop(0.5, '#ac263e'); red.addColorStop(0.83, '#961733'); red.addColorStop(1, '#670f32');
    g.fillStyle = red; g.fillRect(0, 0, w, h);
    g.lineWidth = 2;
    g.strokeStyle = '#ed829426';
    for (let x = -h; x < w; x += 128) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x + h, h); g.moveTo(x + h, 0); g.lineTo(x, h); g.stroke();
    }
    for (const side of [1, -1]) {
      g.save(); g.translate(side < 0 ? w : 0, 0); g.scale(side, 1);
      g.fillStyle = '#f4bf73'; g.strokeStyle = '#dc995a';
      for (const [x, width] of [[16, 6], [32, 2], [95, 3], [109, 1]]) g.fillRect(x, 0, width, h);
      for (let y = 64; y < h; y += 128) {
        g.beginPath(); g.moveTo(64, y - 64); g.lineTo(89, y); g.lineTo(64, y + 64); g.lineTo(39, y); g.closePath(); g.stroke();
        g.beginPath(); g.moveTo(64, y - 29); g.quadraticCurveTo(66, y, 80, y);
        g.quadraticCurveTo(66, y, 64, y + 29); g.quadraticCurveTo(62, y, 48, y);
        g.quadraticCurveTo(62, y, 64, y - 29); g.fill();
      }
      g.restore();
    }
  }, { repeat: [1, 19] })),

  hedge: () => once('hedge', () => canvasTexture(512, 512, (g, w, h) => {
    const rand = mulberry32(430);
    g.fillStyle = '#133830'; g.fillRect(0, 0, w, h);
    const leaves = ['#204d3d', '#2d6248', '#32725a', '#4c885e', '#64956c'];
    for (let i = 0; i < 3500; i++) {
      const x = rand() * w, y = rand() * h, angle = rand() * TAU;
      g.fillStyle = leaves[Math.floor(rand() * leaves.length)];
      for (const sx of [x, x < 16 ? x + w : x - w]) for (const sy of [y, y < 16 ? y + h : y - h]) {
        if (sx < -16 || sx > w + 16 || sy < -16 || sy > h + 16) continue;
        g.beginPath(); g.ellipse(sx, sy, 14, 6, angle, 0, TAU); g.fill();
      }
    }
  }, { repeat: [1, 1] })),

  marble: () => once('marble', () => {
    const f = fbmFactory(7, 8);
    return pixelTexture(1024, (u, v) => {
      const n = f(u * 8, v * 8, 6);
      const vein = Math.abs(Math.sin((u * 6 + v * 3 + n * 5.5) * Math.PI));
      const veinV = Math.pow(1 - vein, 18) * 0.55 + Math.pow(1 - vein, 4) * 0.08;
      const base = 236 + (n - 0.5) * 14;
      return [base - veinV * 120 + 4, base - veinV * 110, base - veinV * 95 + 6];
    }, { repeat: [1, 1] });
  }),
  marbleRepeat: (rx, ry) => { const t = tex.marble().clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.needsUpdate = true; return t; },

  detailNoise: () => once('detail', () => {
    const f = fbmFactory(3, 8);
    return pixelTexture(512, (u, v) => { const n = f(u * 8, v * 8, 5); const c = 128 + (n - 0.5) * 200; return [c, c, c]; }, { repeat: [1, 1], srgb: false });
  }),

  quilt: () => once('quilt', () => canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#3c3c3c'; g.lineWidth = 7; g.filter = 'blur(3px)';
    for (let i = -8; i <= 8; i++) {
      g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64 + 512, 512); g.stroke();
      g.beginPath(); g.moveTo(i * 64 + 512, 0); g.lineTo(i * 64, 512); g.stroke();
    }
    g.filter = 'none'; g.fillStyle = '#ffffff';
    for (let y = 0; y <= 512; y += 64) for (let x = (y / 64) % 2 ? 32 : 0; x <= 512; x += 64) { g.beginPath(); g.arc(x, y, 6, 0, TAU); g.fill(); }
  }, { repeat: [10, 1], srgb: false })),

  candleStripe: () => once('candle', () => canvasTexture(128, 256, (g, w, h) => {
    g.fillStyle = '#fff6ee'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#f2a7c3'; g.lineWidth = 18;
    for (let i = -4; i < 8; i++) { g.beginPath(); g.moveTo(0, i * 48); g.lineTo(w, i * 48 + 70); g.stroke(); }
    g.strokeStyle = '#e8c27c'; g.lineWidth = 5;
    for (let i = -4; i < 8; i++) { g.beginPath(); g.moveTo(0, i * 48 + 16); g.lineTo(w, i * 48 + 86); g.stroke(); }
  })),

  cakeInterior: () => once('interior', () => canvasTexture(256, 512, (g, w, h) => {
    const layers = ['#f6e2b8', '#fff7f0', '#f3b6c8', '#fff7f0', '#f6e2b8', '#c8406a', '#fff7f0', '#f6e2b8', '#fff7f0', '#f3b6c8'];
    const lh = h / layers.length;
    layers.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * lh, w, lh + 1); });
    const r = mulberry32(5);
    for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(160,110,60,${r() * 0.15})`; g.fillRect(r() * w, r() * h, 2, 2); }
    for (let i = 0; i < 40; i++) { g.fillStyle = '#d6284e'; g.beginPath(); g.ellipse(r() * w, (Math.floor(r() * 5) * 2 + 0.5) * lh * 1 + lh * 0.5, 7, 4, 0, 0, TAU); g.fill(); }
  })),

  fabric: (color = '#fffaf2', accent = '#e9c98a') => once('fabric' + color, () => canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = color; g.fillRect(0, 0, w, h);
    g.globalAlpha = 0.06; g.fillStyle = '#000';
    for (let i = 0; i < w; i += 3) g.fillRect(i, 0, 1, h);
    for (let i = 0; i < h; i += 3) g.fillRect(0, i, w, 1);
    g.globalAlpha = 1; g.fillStyle = accent;
    g.fillRect(0, h * 0.42, w, h * 0.16);
    g.fillStyle = '#fff3d0'; g.fillRect(0, h * 0.44, w, 2); g.fillRect(0, h * 0.56, w, 2);
  }, { repeat: [4, 1] })),

  glow: () => once('glow', () => canvasTexture(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.45)');
    gr.addColorStop(0.6, 'rgba(255,255,255,0.08)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  })),

  sparkle: () => once('sparkle', () => canvasTexture(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 40);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'lighter';
    for (const [rx, ry] of [[60, 3], [3, 60]]) {
      const l = g.createRadialGradient(64, 64, 0, 64, 64, 62);
      l.addColorStop(0, 'rgba(255,255,255,0.9)'); l.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = l; g.beginPath(); g.ellipse(64, 64, rx, ry, 0, 0, TAU); g.fill();
    }
  })),

  blossom: () => once('blossom', () => canvasTexture(256, 256, (g, w, h) => {
    const r = mulberry32(11);
    g.clearRect(0, 0, w, h);
    for (let k = 0; k < 9; k++) {
      const cx = 40 + r() * 176, cy = 40 + r() * 176, s = 18 + r() * 16;
      const pink = [`#ffd9e6`, `#ffc2d6`, `#ffe8f0`, `#f9b4cc`][k % 4];
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * TAU + r();
        g.save(); g.translate(cx, cy); g.rotate(a);
        const gr = g.createRadialGradient(0, -s * 0.6, 1, 0, -s * 0.6, s);
        gr.addColorStop(0, '#fff6fa'); gr.addColorStop(1, pink);
        g.fillStyle = gr; g.beginPath(); g.ellipse(0, -s * 0.62, s * 0.42, s * 0.62, 0, 0, TAU); g.fill();
        g.restore();
      }
      g.fillStyle = '#e98aa8'; g.beginPath(); g.arc(cx, cy, s * 0.22, 0, TAU); g.fill();
      g.fillStyle = '#ffe38a'; for (let d = 0; d < 6; d++) { const a = d / 6 * TAU; g.beginPath(); g.arc(cx + Math.cos(a) * s * 0.3, cy + Math.sin(a) * s * 0.3, 1.8, 0, TAU); g.fill(); }
    }
  }, { aniso: 4 })),

  leafCard: (c1 = '#e8c46a', c2 = '#fff1c2') => once('leaf' + c1, () => canvasTexture(128, 128, (g, w, h) => {
    const r = mulberry32(17);
    for (let k = 0; k < 6; k++) {
      const cx = 20 + r() * 88, cy = 20 + r() * 88, a = r() * TAU;
      g.save(); g.translate(cx, cy); g.rotate(a);
      const gr = g.createLinearGradient(0, -22, 0, 22); gr.addColorStop(0, c2); gr.addColorStop(1, c1);
      g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, 9, 22, 0, 0, TAU); g.fill(); g.restore();
    }
  })),

  petal: () => once('petal', () => canvasTexture(64, 64, (g) => {
    const gr = g.createRadialGradient(32, 26, 2, 32, 32, 30);
    gr.addColorStop(0, '#fff5f9'); gr.addColorStop(1, '#f7a8c4');
    g.fillStyle = gr; g.beginPath(); g.ellipse(32, 32, 16, 28, 0, 0, TAU); g.fill();
  })),

  lanternPaper: () => once('lantern', () => canvasTexture(256, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, h, 0, 0);
    gr.addColorStop(0, '#fff4c8'); gr.addColorStop(0.5, '#ffb45a'); gr.addColorStop(1, '#d9532c');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.globalAlpha = 0.25; g.strokeStyle = '#7a2a10'; g.lineWidth = 3;
    for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  })),

  gold: () => once('goldpattern', () => canvasTexture(512, 128, (g, w, h) => {
    g.fillStyle = '#7a5a28'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ffffff'; g.lineWidth = 6;
    for (let x = 0; x < w; x += 64) {
      g.beginPath(); g.arc(x + 32, h / 2, 22, 0, TAU); g.stroke();
      g.beginPath(); g.moveTo(x, h / 2); g.quadraticCurveTo(x + 32, 0, x + 64, h / 2); g.stroke();
      g.beginPath(); g.moveTo(x, h / 2); g.quadraticCurveTo(x + 32, h, x + 64, h / 2); g.stroke();
    }
  }, { repeat: [8, 1], srgb: false })),

  stripes: (a = '#f7d7e3', b = '#fffaf0', n = 16) => once('stripes' + a + b + n, () => canvasTexture(512, 64, (g, w, h) => {
    for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(i * w / n, 0, w / n + 1, h); }
  })),

  water: () => once('waterN', () => {
    const f = fbmFactory(21, 8);
    const s = 256;
    const hgt = (x, y) => f(x * 6, y * 6, 4);
    return pixelTexture(s, (u, v) => {
      const e = 1 / s;
      const dx = (hgt(u + e, v) - hgt(u - e, v)) * 40, dy = (hgt(u, v + e) - hgt(u, v - e)) * 40;
      const n = new THREE.Vector3(-dx, -dy, 1).normalize();
      return [(n.x * 0.5 + 0.5) * 255, (n.y * 0.5 + 0.5) * 255, (n.z * 0.5 + 0.5) * 255];
    }, { repeat: [4, 4], srgb: false });
  }),

  confettiAtlas: () => once('confetti', () => canvasTexture(64, 64, (g) => { g.fillStyle = '#fff'; g.fillRect(4, 14, 56, 36); })),
};

/** Paintings used as default memories, generated so there are never empty frames. */
export function paintMemory(i, title, sub) {
  const palettes = [
    ['#141b48', '#6c3d8f', '#f5b8d2', '#ffe2a8'], ['#0d2a3f', '#2c6f8c', '#ffd9a0', '#fff3dd'],
    ['#2a1240', '#a3487a', '#ffc6a5', '#fff0c9'], ['#10183a', '#3a4c9a', '#c8b6ff', '#fff4d6'],
    ['#3a1a2a', '#c05a7a', '#ffd1dc', '#fff7e0'], ['#0b1d2a', '#1f5d5d', '#a6f0d8', '#fff6dc'],
  ];
  const p = palettes[i % palettes.length];
  const r = mulberry32(100 + i);
  return canvasTexture(768, 1024, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, p[0]); gr.addColorStop(0.65, p[1]); gr.addColorStop(1, p[2]);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let s = 0; s < 260; s++) { g.fillStyle = `rgba(255,255,255,${r() * 0.8})`; const sz = r() * 2.2; g.fillRect(r() * w, r() * h * 0.6, sz, sz); }
    const mx = w * (0.25 + r() * 0.5), my = h * (0.18 + r() * 0.12);
    const mg = g.createRadialGradient(mx, my, 0, mx, my, 120);
    mg.addColorStop(0, 'rgba(255,248,225,1)'); mg.addColorStop(0.3, 'rgba(255,240,210,0.6)'); mg.addColorStop(1, 'rgba(255,240,210,0)');
    g.fillStyle = mg; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.beginPath(); g.moveTo(0, h * 0.8);
    for (let x = 0; x <= w; x += 20) g.lineTo(x, h * 0.78 - Math.sin(x * 0.01 + i) * 30 - r() * 8);
    g.lineTo(w, h); g.lineTo(0, h); g.fill();
    for (let b = 0; b < 40; b++) {
      const x = r() * w, y = h * 0.55 + r() * h * 0.35, rad = 6 + r() * 26;
      const bg = g.createRadialGradient(x, y, 0, x, y, rad);
      bg.addColorStop(0, p[3]); bg.addColorStop(1, 'rgba(255,230,200,0)');
      g.globalAlpha = 0.5; g.fillStyle = bg; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
    g.fillStyle = 'rgba(255,250,240,0.95)'; g.textAlign = 'center';
    g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 12;
    g.font = '700 64px "Noto Serif SC","Songti SC",serif'; g.fillText(title, w / 2, h * 0.5);
    g.font = '400 30px "Noto Serif SC","Songti SC",serif'; g.fillText(sub, w / 2, h * 0.5 + 60);
  });
}
