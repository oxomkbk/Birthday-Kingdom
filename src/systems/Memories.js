// Photo Gallery Manager (local photo storage), Wish Manager (private wishes → lanterns → stars),
// and the cinematic Photo Mode (FOV, exposure, filters, depth of field, text overlays, hi-res capture).
import * as THREE from 'three';
import { Storage, Progress } from '../core/Storage.js';
import { loadPhotoTexture } from '../world/Gallery.js';
import { FONT_SERIF, FONT_CALLI } from '../utils/util.js';

export class PhotoManager {
  constructor(ctx) { this.ctx = ctx; this.cache = new Map(); }
  async list() { const all = await Storage.all('photos'); return all.sort((a, b) => (a.order ?? a.t) - (b.order ?? b.t)); }
  async add(files) {
    let n = 0;
    for (const f of files) {
      if (!f.type.startsWith('image/')) continue;
      await Storage.put('photos', { id: Storage.uid(), blob: f, name: f.name, caption: '', date: '', t: Date.now() + n++ });
    }
    this.ctx.bus.emit('photos');
    return n;
  }
  async update(id, patch) { const p = await Storage.get('photos', id); if (!p) return; Object.assign(p, patch); await Storage.put('photos', p); this.ctx.bus.emit('photos'); }
  async remove(id) { await Storage.del('photos', id); const t = this.cache.get(id); if (t) { t.dispose(); URL.revokeObjectURL(t.userData.url); this.cache.delete(id); } this.ctx.bus.emit('photos'); }
  async texture(p) {
    if (this.cache.has(p.id)) return this.cache.get(p.id);
    const t = await loadPhotoTexture(p.blob);
    if (t) this.cache.set(p.id, t);
    return t;
  }
}

export class WishManager {
  constructor(ctx) { this.ctx = ctx; }
  async list() { return (await Storage.all('wishes')).sort((a, b) => a.t - b.t); }
  async add(text, { silent = false, lantern = true } = {}) {
    const w = { id: Storage.uid(), text, t: Date.now(), private: true };
    await Storage.put('wishes', w);
    this.ctx.progress.activity('wish');
    const n = (await this.list()).length;
    if (lantern) {
      const pl = this.ctx.player;
      const from = (this.ctx.ceremony.running ? new THREE.Vector3(0, 23, 0) : pl.pos.clone().add(new THREE.Vector3(-Math.sin(pl.yaw) * 1.5, 1.4, -Math.cos(pl.yaw) * 1.5)));
      this.ctx.lanterns.wish(from, () => {
        this.ctx.lanterns.setWishStars(n);
        if (!silent) this.ctx.ui.toast('🌟 你的心愿化作一颗星，永远留在了星空里', 4200);
        this.ctx.audio.sfx('star');
      }, silent ? '' : text);
      this.ctx.audio.sfx('lantern');
      this.ctx.progress.activity('lantern');
    }
    this.ctx.bus.emit('wishes');
    return w;
  }
  async remove(id) { await Storage.del('wishes', id); this.ctx.lanterns.setWishStars((await this.list()).length); this.ctx.bus.emit('wishes'); }
  async restore() { this.ctx.lanterns.setWishStars((await this.list()).length); this.ctx.lanterns.setConstellation(Progress.get('constellation', null)); }
}

export const FILTERS = {
  none: { label: '原片', css: '' },
  warm: { label: '暖金', css: 'sepia(0.25) saturate(1.2) hue-rotate(-8deg)' },
  dream: { label: '梦幻', css: 'saturate(1.25) contrast(0.95) brightness(1.05) hue-rotate(-12deg)' },
  film: { label: '胶片', css: 'contrast(1.1) saturate(0.85) sepia(0.15)' },
  mono: { label: '黑白', css: 'grayscale(1) contrast(1.15)' },
  rose: { label: '玫瑰', css: 'saturate(1.15) hue-rotate(-20deg) brightness(1.04)' },
};

export class PhotoMode {
  constructor(ctx) {
    this.ctx = ctx; this.active = false;
    this.opts = { fov: 60, exposure: 1, filter: 'none', dof: false, focus: 20, aperture: 0.6, overlay: '', overlayPos: 'bottom', scale: 2, frame: 'none' };
  }
  enter() {
    if (this.active) return;
    this.active = true;
    const pl = this.ctx.player;
    this.prevView = pl.view;
    this.prevMode = pl.mode;
    if (pl.mode === 'walk') pl.setView('free');
    this.ctx.ui.setHidden(true, true);
    this.apply();
    this.ctx.bus.emit('photomode', true);
  }
  exit() {
    if (!this.active) return;
    this.active = false;
    const pl = this.ctx.player;
    if (this.prevMode === 'walk' && this.prevView !== 'free') {
      pl.setView(this.prevView);
    }
    this.ctx.camera.fov = this.ctx.baseFov; this.ctx.camera.updateProjectionMatrix();
    this.ctx.exposureMul = 1;
    this.ctx.engine.setDOF(false);
    this.ctx.renderer.domElement.style.filter = '';
    this.ctx.ui.setHidden(false, true);
    this.ctx.bus.emit('photomode', false);
  }
  apply() {
    const o = this.opts, cam = this.ctx.camera;
    cam.fov = o.fov; cam.updateProjectionMatrix();
    this.ctx.exposureMul = o.exposure;
    this.ctx.renderer.domElement.style.filter = FILTERS[o.filter]?.css || '';
    this.ctx.engine.setDOF(o.dof, o.focus, o.aperture);
  }
  async capture() {
    const { engine, renderer } = this.ctx;
    this.ctx.audio.sfx('shutter');
    this.ctx.ui.flash();
    const url = await engine.capture(this.opts.scale);
    const img = await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = url; });
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d');
    g.filter = FILTERS[this.opts.filter]?.css || 'none';
    g.drawImage(img, 0, 0);
    g.filter = 'none';
    const text = this.opts.overlay.trim();
    if (text) {
      const s = c.height / 1080;
      g.textAlign = 'center'; g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 24 * s;
      g.fillStyle = '#fff4dc'; g.font = `400 ${86 * s}px ${FONT_CALLI}`;
      const y = this.opts.overlayPos === 'top' ? 140 * s : c.height - 150 * s;
      g.fillText(text, c.width / 2, y);
      g.font = `400 ${30 * s}px ${FONT_SERIF}`; g.fillStyle = 'rgba(255,240,215,0.85)';
      g.fillText(`${this.ctx.config.data.name} · 生日王国 · ${new Date().toLocaleDateString('zh-CN')}`, c.width / 2, y + 60 * s);
    }
    drawFrame(g, c.width, c.height, this.opts.frame);
    const blob = await new Promise(r => c.toBlob(r, 'image/png'));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `生日王国-${Date.now()}.png`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    this.ctx.progress.activity('photo');
    this.ctx.ui.toast(`📸 已保存 ${c.width}×${c.height} 高清照片到本地`);
    return blob;
  }
}

export const VIEWPOINTS = [
  { name: '巨型蛋糕', pos: [0, 7, 38], look: [0, 12, 0], icon: '🎂' },
  { name: '樱花花园', pos: [-100, 4, 24], look: [-140, 4, -10], icon: '🌸' },
  { name: '摩天轮之巅', pos: [140, 50, 6], look: [0, 10, 0], icon: '🎡' },
  { name: '宫殿入口', pos: [0, 3, 160], look: [0, 10, 100], icon: '🏰' },
  { name: '烟花观景台', pos: [18, 11.7, 18], look: [0, 40, -90], icon: '🎆' },
  { name: '许愿树下', pos: [-96, 3, 92], look: [-104, 9, 100], icon: '🌳' },
  { name: '月光湖畔', pos: [-118, 2.5, -2], look: [-134, 1, -20], icon: '🌙' },
  { name: '天灯圣所', pos: [-78, 3, 70], look: [-110, 14, 108], icon: '🏮' },
  { name: '王国全景', pos: [60, 45, 110], look: [0, 8, -20], icon: '🗺️' },
  { name: '星语之丘', pos: [106, 12, 98], look: [0, 12, 0], icon: '⛰️' },
  { name: '宴会厅内', pos: [0, 4, -113], look: [0, 4, -140], icon: '🏛️' },
];
export const FRAMES = { none: '无边框', gold: '鎏金画框', polaroid: '拍立得', floral: '花环', film: '电影宽幅', stars: '星光' };

/** Decorative photo frames painted over the captured image. */
function drawFrame(g, W, H, kind) {
  if (!kind || kind === 'none') return;
  const s = H / 1080;
  g.save();
  if (kind === 'gold') {
    const lw = 34 * s;
    const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#f6e0a6'); gr.addColorStop(0.5, '#b8873e'); gr.addColorStop(1, '#f2d38a');
    g.strokeStyle = gr; g.lineWidth = lw; g.strokeRect(lw / 2, lw / 2, W - lw, H - lw);
    g.strokeStyle = 'rgba(255,240,200,0.8)'; g.lineWidth = 3 * s; g.strokeRect(lw + 14 * s, lw + 14 * s, W - 2 * lw - 28 * s, H - 2 * lw - 28 * s);
    g.fillStyle = '#f6e0a6'; g.font = `${60 * s}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const [x, y] of [[lw * 1.6, lw * 1.6], [W - lw * 1.6, lw * 1.6], [lw * 1.6, H - lw * 1.6], [W - lw * 1.6, H - lw * 1.6]]) g.fillText('❦', x, y);
  } else if (kind === 'polaroid') {
    const m = 40 * s, b = 200 * s;
    g.fillStyle = '#fbf8f2'; g.beginPath(); g.rect(0, 0, W, H); g.rect(m, m, W - 2 * m, H - m - b); g.fill('evenodd');
    g.fillStyle = '#5a4a5a'; g.font = `${64 * s}px "Ma Shan Zheng", serif`; g.textAlign = 'center'; g.fillText('生日快乐 ♡', W / 2, H - b / 2 + 10 * s);
  } else if (kind === 'film') {
    const bar = (H - W / 2.39) / 2;
    if (bar > 0) { g.fillStyle = '#000'; g.fillRect(0, 0, W, bar); g.fillRect(0, H - bar, W, bar); }
  } else if (kind === 'floral' || kind === 'stars') {
    const glyphs = kind === 'floral' ? ['🌸', '🌷', '🌹', '💮', '🌼'] : ['✦', '✧', '⋆', '✩'];
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const n = 34;
    for (let i = 0; i < n; i++) {
      const t = i / n, per = 2 * (W + H), d = t * per;
      let x, y;
      if (d < W) { x = d; y = 0; } else if (d < W + H) { x = W; y = d - W; } else if (d < 2 * W + H) { x = W - (d - W - H); y = H; } else { x = 0; y = H - (d - 2 * W - H); }
      const sz = (kind === 'floral' ? 90 : 60) * s * (0.7 + 0.5 * ((i * 37) % 10) / 10);
      g.font = `${sz}px serif`; g.fillStyle = kind === 'stars' ? 'rgba(255,236,190,0.95)' : '#fff';
      g.shadowColor = kind === 'stars' ? 'rgba(255,200,120,0.9)' : 'rgba(0,0,0,0.3)'; g.shadowBlur = 20 * s;
      g.fillText(glyphs[i % glyphs.length], x + (x === 0 ? sz * 0.3 : x === W ? -sz * 0.3 : 0), y + (y === 0 ? sz * 0.3 : y === H ? -sz * 0.3 : 0));
    }
  }
  g.restore();
}
