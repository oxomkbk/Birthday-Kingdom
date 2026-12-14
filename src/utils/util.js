import * as THREE from 'three';

export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const easeInOutCubic = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOutCubic = t => 1 - Math.pow(1 - t, 3);
export const easeOutBack = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
export const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt));
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export const nextFrame = () => new Promise(r => requestAnimationFrame(() => r()));

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const rng = mulberry32(20261211);
export const rr = (a, b) => a + (b - a) * rng();
export const pick = arr => arr[Math.floor(rng() * arr.length)];

export const FONT_SERIF = '"Noto Serif SC","Songti SC","STSong","Source Han Serif SC","SimSun",serif';
export const FONT_CALLI = '"Ma Shan Zheng","Kaiti SC","STKaiti","KaiTi","Noto Serif SC",serif';
export const FONT_LATIN = '"Cormorant Garamond","Cinzel","Times New Roman",serif';

const fontCache = new Set();
/** Make sure the web font slices needed for `text` are loaded before drawing to canvas. */
export async function ensureFont(text, families = ['Noto Serif SC', 'Ma Shan Zheng', 'Cormorant Garamond', 'Cinzel']) {
  if (!document.fonts) return;
  const jobs = [];
  for (const f of families) {
    for (const w of ['400', '700', '900']) {
      const key = f + w + text;
      if (fontCache.has(key)) continue;
      fontCache.add(key);
      jobs.push(document.fonts.load(`${w} 40px "${f}"`, text).catch(() => {}));
    }
  }
  await Promise.race([Promise.all(jobs), sleep(2500)]);
}

/** Push-pull colour fill of zero-alpha texels (alpha unchanged). O(n): a sum pyramid, then each empty texel takes
 *  the alpha-weighted mean colour of the finest pyramid level that has content around it. */
export function bleedAlpha(img) {
  const { width: W, height: H, data } = img, lv = [];
  let w = W, h = H, R = new Float32Array(w * h), G = new Float32Array(w * h), B = new Float32Array(w * h), A = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) { const a = data[i * 4 + 3] / 255; R[i] = data[i * 4] * a; G[i] = data[i * 4 + 1] * a; B[i] = data[i * 4 + 2] * a; A[i] = a; }
  lv.push({ w, h, R, G, B, A });
  while (w > 1 || h > 1) {
    const nw = Math.max(1, (w + 1) >> 1), nh = Math.max(1, (h + 1) >> 1), n = nw * nh;
    const r = new Float32Array(n), gg = new Float32Array(n), b = new Float32Array(n), a = new Float32Array(n);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, j = (y >> 1) * nw + (x >> 1); r[j] += R[i]; gg[j] += G[i]; b[j] += B[i]; a[j] += A[i]; }
    lv.push({ w: nw, h: nh, R: r, G: gg, B: b, A: a }); w = nw; h = nh; R = r; G = gg; B = b; A = a;
  }
  // pull: normalised colour per level, empty cells inherit from the parent cell
  let top = lv[lv.length - 1]; const s0 = Math.max(top.A[0], 1e-6);
  let C = [new Float32Array([top.R[0] / s0]), new Float32Array([top.G[0] / s0]), new Float32Array([top.B[0] / s0])];
  for (let l = lv.length - 2; l >= 0; l--) {
    const L = lv[l], P = lv[l + 1], n = L.w * L.h, cr = new Float32Array(n), cg = new Float32Array(n), cb = new Float32Array(n);
    for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) {
      const i = y * L.w + x, a = L.A[i];
      if (a > 1e-4) { cr[i] = L.R[i] / a; cg[i] = L.G[i] / a; cb[i] = L.B[i] / a; }
      else { const j = (y >> 1) * P.w + (x >> 1); cr[i] = C[0][j]; cg[i] = C[1][j]; cb[i] = C[2][j]; }
    }
    C = [cr, cg, cb];
  }
  for (let i = 0; i < W * H; i++) if (data[i * 4 + 3] === 0) { data[i * 4] = C[0][i]; data[i * 4 + 1] = C[1][i]; data[i * 4 + 2] = C[2][i]; }
  return img;
}

export function canvasTexture(w, h, draw, { repeat = null, srgb = true, mipmaps = true, aniso = 8 } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  draw(g, w, h);
  // Cut-out textures (transparent corner): a canvas stores fully transparent texels as RGB 0. Bilinear filtering
  // and mipmapping blend that black into every edge — the dark rims around lettering, petals and leaves (Phase 6
  // root cause). Fill transparent texels with the colour of their nearest content (push-pull) and upload the
  // unpremultiplied ImageData, so alpha is untouched and edges filter toward their own colour.
  const corner = g.getImageData(0, 0, 1, 1).data[3] < 255 || g.getImageData(w - 1, h - 1, 1, 1).data[3] < 255;
  const t = corner ? new THREE.Texture(bleedAlpha(g.getImageData(0, 0, w, h))) : new THREE.CanvasTexture(c);
  if (corner) { t.needsUpdate = true; t.userData.canvas = c; }
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  t.generateMipmaps = mipmaps;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}

/** Elegant glowing text texture (transparent background). */
export function textTexture(text, {
  width = 1024, height = 256, font = FONT_SERIF, weight = 900, size = 150,
  color = '#ffe7b0', glow = 'rgba(255,190,110,0.9)', glowBlur = 24, stroke = null,
  gradient = null, letterSpacing = 0, align = 'center', lines = null,
} = {}) {
  return canvasTexture(width, height, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.textAlign = align; g.textBaseline = 'middle';
    const rows = lines || [text];
    const lh = h / rows.length;
    rows.forEach((row, i) => {
      let s = size;
      g.font = `${weight} ${s}px ${font}`;
      if (letterSpacing) g.letterSpacing = letterSpacing + 'px';
      while (g.measureText(row).width > w * 0.94 && s > 10) { s -= 4; g.font = `${weight} ${s}px ${font}`; }
      const y = lh * (i + 0.5);
      const x = align === 'center' ? w / 2 : 20;
      if (glow) { g.shadowColor = glow; g.shadowBlur = glowBlur; }
      if (gradient) {
        const gr = g.createLinearGradient(0, y - s / 2, 0, y + s / 2);
        gradient.forEach((c, k) => gr.addColorStop(k / (gradient.length - 1), c));
        g.fillStyle = gr;
      } else g.fillStyle = color;
      g.fillText(row, x, y);
      g.shadowBlur = 0;
      if (stroke) { g.lineWidth = stroke.width; g.strokeStyle = stroke.color; g.strokeText(row, x, y); }
    });
  });
}

/** Sample filled pixels of text into normalized points (x in [-0.5,0.5]*aspect, y in [-0.5,0.5]). */
export function sampleTextPoints(text, { font = FONT_SERIF, weight = 900, step = 4, canvasW = 1600, canvasH = 380, size = 300, maxPoints = 9000 } = {}) {
  const c = document.createElement('canvas');
  c.width = canvasW; c.height = canvasH;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  let s = size;
  g.font = `${weight} ${s}px ${font}`;
  while (g.measureText(text).width > canvasW * 0.95 && s > 20) { s -= 6; g.font = `${weight} ${s}px ${font}`; }
  g.fillText(text, canvasW / 2, canvasH / 2);
  const data = g.getImageData(0, 0, canvasW, canvasH).data;
  let pts = [];
  for (let y = 0; y < canvasH; y += step) {
    for (let x = 0; x < canvasW; x += step) {
      if (data[(y * canvasW + x) * 4 + 3] > 140) pts.push([(x / canvasW - 0.5) * (canvasW / canvasH), 0.5 - y / canvasH]);
    }
  }
  if (pts.length > maxPoints) {
    const keep = maxPoints / pts.length;
    pts = pts.filter(() => Math.random() < keep);
  }
  return { points: pts, aspect: canvasW / canvasH };
}

export function hexToVec3(hex) { const c = new THREE.Color(hex); return new THREE.Vector3(c.r, c.g, c.b); }

export function disposeObject(obj) {
  obj.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) {
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      ms.forEach(m => { for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose(); m.dispose(); });
    }
  });
}

export function escapeHTML(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
