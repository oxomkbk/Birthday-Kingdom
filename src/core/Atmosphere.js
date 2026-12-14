// Central default-atmosphere configuration (Phase 4). Every ambient system is ON by default; only what the
// user explicitly changes is stored, so a later improvement to a default still reaches returning visitors,
// while a user's "off" (or reduced motion / reduced flashing) is never reset on the next visit.
const KEY = 'bk-atmosphere-v1';

export const ATMOSPHERE_DEFAULTS = {
  sky: 'celebration',      // romantic twilight sky (see Sky.MODES)
  aurora: true,
  clouds: true,
  shooting: true,          // shooting stars + occasional meteor showers
  lanterns: true,          // floating sky lanterns
  ambientFireworks: true,  // birthday sky show
  celestial: true,         // floating celestial decorations (rings, planets, crystal stars, airships…)
  architecture: true,      // architectural & skyline lighting
  searchlights: true,
  petals: true,            // flower petals, butterflies, fireflies
  balloons: true,
  ambientEvents: true,     // small scheduled celebration moments
  reduceFlash: false,
  reduceMotion: false,
};

export const ATMOSPHERE_LABELS = {
  aurora: '浪漫极光', clouds: '星云云层', shooting: '流星', lanterns: '漂浮天灯', ambientFireworks: '庆典烟花',
  celestial: '天空装饰', architecture: '建筑灯光', searchlights: '探照灯', petals: '花瓣·蝴蝶·萤火', balloons: '漂浮气球',
  ambientEvents: '氛围小惊喜', reduceFlash: '减少闪烁', reduceMotion: '减少动态',
};

export class Atmosphere {
  constructor(ctx) {
    this.ctx = ctx;
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* ignore */ }
    this.overrides = saved;
    if (matchMedia?.('(prefers-reduced-motion: reduce)').matches && saved.reduceMotion === undefined) this.overrides.reduceMotion = true;
    this.listeners = [];
  }
  get(k) { return k in this.overrides ? this.overrides[k] : ATMOSPHERE_DEFAULTS[k]; }
  set(k, v) {
    if (v === ATMOSPHERE_DEFAULTS[k]) delete this.overrides[k]; else this.overrides[k] = v;
    try { localStorage.setItem(KEY, JSON.stringify(this.overrides)); } catch { /* ignore */ }
    this.listeners.forEach(f => f(k, v));
  }
  on(f) { this.listeners.push(f); }
  reset() { this.overrides = {}; try { localStorage.removeItem(KEY); } catch { /* ignore */ } Object.keys(ATMOSPHERE_DEFAULTS).forEach(k => this.listeners.forEach(f => f(k, this.get(k)))); }
}
