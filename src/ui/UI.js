// UI Manager: game HUD (crest, zone, objective, progress, mini-map, quick dock), the 11-tab Birthday
// Control Center — every tab with its own layout — plus modals, diagnostics and touch controls.
import * as THREE from 'three';
import { escapeHTML as E, sleep } from '../utils/util.js';
import { ZONES, zoneById, PATHS } from '../world/zones.js';
import { MODES, THEMES } from '../world/Sky.js';
import { ATMOSPHERE_LABELS } from '../core/Atmosphere.js';
import { TYPES, TYPE_NAMES } from '../systems/Fireworks.js';
import { ACTIVITIES, ACHIEVEMENTS } from '../systems/ProgressManager.js';
import { FILTERS, VIEWPOINTS, FRAMES } from '../systems/Memories.js';
import { COLLECTION, LETTER_TEXT, PARTY_THEMES, CANDLE_COLORS, FOUNTAIN_PATTERNS } from '../systems/Play.js';
import { EVENTS } from '../systems/Events.js';
import { Storage, Progress } from '../core/Storage.js';
import { DEFAULT_CONFIG } from '../core/Config.js';

const $ = (s, r = document) => r.querySelector(s);
export const TABS = [
  ['world', '生日世界', 'Birthday World', '🏰'], ['ceremony', '生日仪式', 'The Ceremony', '🎂'], ['wish', '浪漫许愿', 'Make a Wish', '🕯️'],
  ['park', '梦幻游乐园', 'Dream Park', '🎡'], ['gifts', '惊喜礼物', 'Surprise Gifts', '🎁'], ['album', '回忆相册', 'Memory Album', '🎞️'],
  ['fireworks', '星空烟花', 'Sky & Fireworks', '🎆'], ['blessings', '生日祝福', 'Blessings', '💌'], ['photo', '拍照留念', 'Photo Studio', '📷'],
  ['map', '世界地图', 'World Map', '🗺️'], ['settings', '个性化设置', 'Personalize', '🎀'],
];
const LEGACY_TAB = { home: 'world', explore: 'settings', wishes: 'wish', gallery: 'album', activities: 'park', sky: 'fireworks', audio: 'settings', graphics: 'settings', personal: 'settings' };
const PIANO_KEYS = [['A', 60], ['W', 61], ['S', 62], ['E', 63], ['D', 64], ['F', 65], ['T', 66], ['G', 67], ['Y', 68], ['H', 69], ['U', 70], ['J', 71], ['K', 72], ['O', 73], ['L', 74], ['P', 75], [';', 76], ["'", 77]];
const PALETTES = { romance: ['粉紫浪漫', '#ff8fc8', '#b48cff'], gold: ['鎏金', '#ffd27a', '#fff0c0'], pink: ['樱粉', '#ff7fb0', '#ffc8dc'], lavender: ['薰衣草', '#c08cff', '#e6d8ff'], ice: ['冰蓝', '#9ccaff', '#ffffff'], rose: ['玫瑰红', '#ff5a78', '#ffc0cc'], mint: ['薄荷', '#80ffd0', '#e8fff6'], champagne: ['香槟', '#ffe2a0', '#fff6e0'] };
const ZONE_ART = { entrance: '#f3c98b', plaza: '#ffd8a8', garden: '#f6a8c8', park: '#b8a8ff', hall: '#ffe2b0', gallery: '#c8b8e8', gifts: '#ffb8d0', sanctuary: '#a8c8ff', hill: '#b8e0b0' };

export class UI {
  constructor(ctx) {
    this.ctx = ctx;
    this.modalOpen = false;
    this.hidden = false;
    this.tab = 'world';
    this.sub = 'me';
    this.root = $('#ui');
    this._build();
    this._keys();
    this._touch();
    ctx.bus.on('progress', () => { this._hudStats(); this._objective(); if (this.panelOpen && ['world', 'park', 'gifts', 'map', 'ceremony'].includes(this.tab)) this.renderTab(); });
    ctx.bus.on('stars', () => this._hudStats());
    ctx.bus.on('flight', on => {
      $('#flightBar').hidden = !on;
      $('#hint').hidden = on;
    });
    ctx.bus.on('pointerlock', l => document.body.classList.toggle('locked', l));
    ctx.bus.on('mode', m => { document.body.dataset.mode = m; });
    ctx.bus.on('perf', () => this._diag());
    this._mmLoop();
    this._objective();
    if (Progress.get('diag', false)) this.toggleDiag(true);
    if (Progress.get('minimap', true) === false) document.body.classList.add('no-minimap');
  }

  // ------------------------------------------------------------------ skeleton
  _build() {
    const cfg = this.ctx.config.data;
    this.root.innerHTML = `
      <div id="hud">
        <div class="hud-tl">
          <div class="crest"><div class="crest-ic">♛</div><div><b>生日王国</b><small id="crestName">${E(cfg.name)} 的生日</small></div></div>
          <div class="zone-badge" id="zoneBadge"><span class="zi">🏰</span><div><b id="zoneName">生日王国</b><small id="zoneEn">Birthday Kingdom</small></div></div>
          <div class="objective" id="objective"><i>✦</i><span></span></div>
          <div class="stats" id="stats"></div>
        </div>
        <div class="hud-tr">
          <div class="dock">
            <button class="ib" data-act="panel" title="生日控制中心 (Tab)"><span>☰</span><em>控制中心</em></button>
            <button class="ib" data-act="map" title="世界地图 (M)"><span>🗺️</span><em>地图</em></button>
            <button class="ib" data-act="photo" title="拍照模式 (P)"><span>📷</span><em>拍照</em></button>
            <button class="ib" data-act="tour" title="电影漫游 (C)"><span>🎬</span><em>漫游</em></button>
            <button class="ib" data-act="view" title="切换视角 (V)"><span>👁️</span><em>视角</em></button>
            <button class="ib" data-act="mute" title="静音" id="muteBtn"><span>🔊</span><em>声音</em></button>
            <button class="ib" data-act="settings" title="设置"><span>⚙️</span><em>设置</em></button>
            <button class="ib" data-act="hide" title="隐藏界面 (H)"><span>◐</span><em>隐藏</em></button>
            <button class="ib" data-act="fullscreen" title="全屏"><span>⛶</span><em>全屏</em></button>
          </div>
          <div class="progress-pill" id="progPill" data-act="world"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.5" class="bg"/><circle cx="18" cy="18" r="15.5" class="fg" id="progRing"/></svg><b id="progPct">0%</b><small>王国探索度</small></div>
        </div>
        <div class="minimap" id="minimap" data-act="map" title="点击打开世界地图"><canvas id="mmCanvas" width="360" height="360"></canvas><i class="mm-n">N</i></div>
        <div class="crosshair"></div>
        <div class="prompt" id="prompt"></div>
        <div id="flightBar" hidden><strong id="elevation"></strong> <span>空格 上升　C 下降　Shift 加速</span>　O 降落</div>
        <div class="hint" id="hint">点击画面锁定视角 · WASD 移动 · O 飞行 · Shift 加速 · 空格 跳跃 · E 互动 · Tab 控制中心 · M 地图</div>
        <div id="gameHud" class="game-hud hidden"></div>
      </div>
      <div id="toasts"></div>
      <div id="ach" class="ach"></div>
      <div id="evBanner" class="ev-banner"></div>
      <div id="chapter" class="chapter"><small></small><h2></h2><p></p></div>
      <div id="overlay" class="overlay hidden"></div>
      <button id="skipBtn" class="skip hidden">跳过 ›</button>
      <div id="fade" class="fade"></div>
      <div id="flash" class="flash"></div>
      <div id="diag" class="diag hidden"></div>
      <div class="guides-ov"><i></i><i></i><i></i><i></i></div>
      <aside id="panel" class="panel hidden">
        <nav class="tabs"><div class="tabs-crest">♛<b>生日控制中心</b><small>Birthday Control Center</small></div>${TABS.map(([id, zh, en, ic], i) => `<button data-tab="${id}"><span>${ic}</span><b>${zh}</b><small>${en}</small>${i < 10 ? `<kbd>${(i + 1) % 10}</kbd>` : ''}</button>`).join('')}</nav>
        <section class="tab-body" id="tabBody"></section>
        <button class="close" data-act="panel">✕</button>
      </aside>
      <div id="modal" class="modal hidden"><div class="modal-card" id="modalCard"></div></div>
      <div id="photoPanel" class="photo-panel hidden"></div>
      <div id="touch" class="touch">
        <div class="joy" id="joy"><div class="knob"></div></div>
        <div class="tbtns"><button data-t="run">跑</button><button data-t="jump">跳</button><button data-t="use">互动</button></div>
      </div>
      <div id="micMeter" class="mic hidden"><i></i></div>`;
    this.root.addEventListener('click', e => this._click(e));
    this.root.addEventListener('input', e => this._input(e));
    this.root.addEventListener('change', e => this._change(e));
    $('#skipBtn').onclick = () => this.ctx.skip();
    this._hudStats();
    this.ctx.bus.on('micLevel', v => { const m = $('#micMeter'); m.classList.remove('hidden'); m.firstChild.style.width = Math.min(100, v * 600) + '%'; clearTimeout(this._micT); this._micT = setTimeout(() => m.classList.add('hidden'), 600); });
  }
  _keys() {
    addEventListener('keydown', e => {
      if (e.target.closest && e.target.closest('input,textarea,select')) { if (e.code === 'Escape') e.target.blur(); return; }
      if (!this.ctx.started) return;
      if (this.pianoOpen) { this._pianoKey(e); return; }
      if (this.panelOpen && /^Digit\d$/.test(e.code)) { const n = (+e.code.slice(5) + 9) % 10; if (TABS[n]) this.openTab(TABS[n][0]); return; }
      switch (e.code) {
        case 'Tab': e.preventDefault(); this.togglePanel(); break;
        case 'Escape': if (this.modalOpen) this.closeModal(); else if (this.ctx.photoMode.active) this.ctx.photoMode.exit(); else if (this.panelOpen) this.togglePanel(false); break;
        case 'KeyM': this.panelOpen && this.tab === 'map' ? this.togglePanel(false) : this.openTab('map'); break;
        case 'KeyH': this.setHidden(!this.hidden); break;
        case 'KeyP': this.ctx.photoMode.active ? this.ctx.photoMode.exit() : this.enterPhoto(); break;
        case 'KeyV': if (!this.ctx.photoMode.active) this.cycleView(); break;
        case 'KeyO':
          if (!e.repeat && !e.isComposing && !e.altKey && !e.metaKey && !e.ctrlKey &&
              !e.target.isContentEditable && !this.modalOpen && !this.panelOpen) this.ctx.player.toggleFlight();
          break;
        case 'KeyC': if (!e.repeat && !this.ctx.player.flying && this.ctx.player.view !== 'free' && !this.ctx.ceremony.running) { this.togglePanel(false); this.ctx.cinematicTour(); } break;
        case 'KeyF': if (e.shiftKey) this.fullscreen(); break;
        case 'KeyQ': if (this.ctx.photoMode.active) this.ctx.photoMode.capture(); break;
        case 'F3': e.preventDefault(); this.toggleDiag(); break;
        case 'KeyL': if (this.ctx.play?.lightingMode) this.ctx.play.candleMode(false); break;
      }
    });
  }
  _touch() {
    const coarse = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
    document.body.classList.toggle('is-touch', coarse);
    const joy = $('#joy'), knob = joy.firstElementChild;
    let id = null, cx = 0, cy = 0;
    joy.addEventListener('touchstart', e => { const t = e.changedTouches[0]; id = t.identifier; const r = joy.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; e.preventDefault(); }, { passive: false });
    joy.addEventListener('touchmove', e => { for (const t of e.changedTouches) if (t.identifier === id) { let dx = (t.clientX - cx) / 50, dy = (t.clientY - cy) / 50; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } this.ctx.player.joy.x = dx; this.ctx.player.joy.y = dy; knob.style.transform = `translate(${dx * 40}px,${dy * 40}px)`; } e.preventDefault(); }, { passive: false });
    const end = () => { id = null; this.ctx.player.joy.x = this.ctx.player.joy.y = 0; knob.style.transform = ''; };
    joy.addEventListener('touchend', end); joy.addEventListener('touchcancel', end);
    for (const b of document.querySelectorAll('[data-t]')) {
      b.addEventListener('touchstart', e => {
        e.preventDefault();
        const t = b.dataset.t, pl = this.ctx.player;
        if (t === 'jump' && pl.onGround && pl.mode === 'walk') { pl.vel.y = 5.2; pl.onGround = false; }
        if (t === 'use') this.ctx.interact.trigger();
        if (t === 'run') { pl.joyRun = !pl.joyRun; b.classList.toggle('on', pl.joyRun); }
      }, { passive: false });
    }
  }

  // ------------------------------------------------------------------ HUD
  _score() {
    const ctx = this.ctx, st = ctx.play?.state || {};
    const parts = [
      [ctx.secrets?.count ?? 0, 12], [(st.keys || []).length, 6], [(st.letters || []).length, 8], [(st.chests || []).length, 3],
      [(st.collection || []).length, Object.keys(COLLECTION).length], [Progress.get('giftsOpened', []).length, 12],
      [Object.keys(ctx.progress.acts).filter(k => ACTIVITIES[k]).length, Object.keys(ACTIVITIES).length],
      [ctx.progress.visited().length, ZONES.filter(z => !z.hidden).length],
    ];
    return parts.reduce((a, [v, m]) => a + Math.min(1, v / m), 0) / parts.length;
  }
  _hudStats() {
    const ctx = this.ctx, st = ctx.play?.state || {};
    const s = ctx.secrets ? ctx.secrets.count : Progress.get('stars', []).length;
    const el = $('#stats'); if (!el) return;
    el.innerHTML = `<span title="记忆之星">⭐ ${s}/12</span><span title="金色钥匙">🗝️ ${(st.keys || []).length}/6</span><span title="集字">🖋️ ${(st.letters || []).length}/8</span><span title="珍藏礼物">💎 ${(st.collection || []).length}/${Object.keys(COLLECTION).length}</span><span title="成就">🏆 ${Object.keys(Progress.get('ach', {})).length}/${Object.keys(ACHIEVEMENTS).length}</span>`;
    const p = this._score();
    const ring = $('#progRing'); if (ring) { const c = 2 * Math.PI * 15.5; ring.style.strokeDasharray = `${c * p} ${c}`; }
    const pct = $('#progPct'); if (pct) pct.textContent = Math.round(p * 100) + '%';
  }
  /** The single most useful next step, so the player always knows where to go. */
  _objective() {
    const ctx = this.ctx, a = ctx.progress.acts, el = $('#objective span'); if (!el) return;
    let o;
    if (!a.candles) o = '前往广场中央的巨型蛋糕，点亮生日蜡烛';
    else if (!a.wish) o = '在蛋糕前许下生日心愿';
    else if (!a.blow) o = '吹灭蜡烛';
    else if (!a.cut) o = '切开生日蛋糕，收集第一块切片';
    else if (!a.finale) o = '在「生日仪式」中观看烟花盛典';
    else if ((ctx.play?.state.keys || []).length < 6) o = '在花树林里寻找金色钥匙，打开宝箱';
    else if ((ctx.play?.state.letters || []).length < 8) o = '沿着各条大道收集散落的金色字符';
    else if ((ctx.secrets?.count ?? 0) < 12) o = '寻找隐藏的记忆之星';
    else o = '王国的每个角落都在为你庆祝 ✦ 尽情享受吧';
    el.textContent = o;
  }
  zone(z) {
    $('#zoneName').textContent = z.name; $('#zoneEn').textContent = z.en; $('#zoneBadge .zi').textContent = z.icon;
    const b = $('#zoneBadge'); b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse');
  }
  prompt(p) {
    const el = $('#prompt');
    if (!p) { el.classList.remove('show'); return; }
    const touch = document.body.classList.contains('is-touch');
    el.innerHTML = `<kbd>${touch ? '互动' : 'E'}</kbd><span>${p.icon || ''} ${E(p.label)}</span>`;
    el.classList.add('show');
  }
  toast(msg, ms = 3000) {
    const now = performance.now();
    if (this._lastToast === msg && now - this._lastToastT < 1500) return;
    this._lastToast = msg; this._lastToastT = now;
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
    $('#toasts').appendChild(t);
    requestAnimationFrame(() => t.classList.add('show'));
    setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 600); }, ms);
    while ($('#toasts').children.length > 4) $('#toasts').firstChild.remove();
  }
  achievement(icon, name) {
    const a = $('#ach');
    a.innerHTML = `<span>${icon}</span><div><small>成就解锁</small><b>${E(name)}</b></div>`;
    a.classList.remove('show'); void a.offsetWidth; a.classList.add('show');
    clearTimeout(this._achT); this._achT = setTimeout(() => a.classList.remove('show'), 4200);
    this._hudStats();
  }
  eventBanner(icon, title, text) {
    const b = $('#evBanner');
    b.innerHTML = `<span>${icon}</span><div><small>惊喜事件</small><b>${E(title)}</b><p>${E(text)}</p></div>`;
    b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
    clearTimeout(this._evT); this._evT = setTimeout(() => b.classList.remove('show'), 5200);
    this.ctx.audio.sfx('chime');
  }
  giftReveal(icon, name, desc) {
    this.modal(`<div class="gift-reveal treasure"><div class="rays"></div><div class="gi">${icon}</div><small>获得珍藏礼物</small><h2>${E(name)}</h2><p>${E(desc)}</p></div><div class="row center"><button class="btn gold" data-act="closeModal">收入珍藏</button><button class="btn" data-act="goto-gifts">查看展厅</button></div>`, 'gift-card');
    this._hudStats();
  }
  showChapter(title, sub) {
    const c = $('#chapter');
    const [ch, name] = title.includes('·') ? title.split('·').map(s => s.trim()) : ['', title];
    c.querySelector('small').textContent = ch; c.querySelector('h2').textContent = name; c.querySelector('p').textContent = sub || '';
    c.classList.remove('show'); void c.offsetWidth; c.classList.add('show');
    clearTimeout(this._chT); this._chT = setTimeout(() => c.classList.remove('show'), 4800);
  }
  overlay(o) {
    const el = $('#overlay');
    if (!o) { el.classList.add('hidden'); el.innerHTML = ''; return; }
    el.classList.remove('hidden');
    el.className = 'overlay' + (o.count ? ' count' : '') + (o.blessing ? ' blessing' : '') + (o.celebrate ? ' celebrate' : '');
    el.innerHTML = o.count ? `<div class="num">${o.count}</div>` :
      `<h1>${E(o.big || '')}</h1><p>${E(o.small || '')}</p>${o.blow ? `<button class="btn gold big" id="blowBtn">🌬️ 吹灭蜡烛</button>${this.ctx.audio.vol.mic ? '' : '<small class="tiny">可在「个性化设置 · 音频」开启麦克风吹蜡烛</small>'}` : ''}`;
    if (o.blow) $('#blowBtn').onclick = () => this.onBlow?.();
  }
  ceremonyMode(on) {
    $('#skipBtn').classList.toggle('hidden', !on);
    document.body.classList.toggle('ceremony', on);
    if (on) { this.togglePanel(false); this.closeModal(); }
  }
  fade(to, ms = 800, color = '#000') {
    const f = $('#fade');
    f.style.background = color; f.style.transition = `opacity ${ms}ms ease`;
    f.style.opacity = to; f.style.pointerEvents = to > 0.5 ? 'auto' : 'none';
    return sleep(ms);
  }
  flash() { const f = $('#flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
  game(o) {
    const g = $('#gameHud');
    if (o === null) { g.classList.add('hidden'); document.body.classList.remove('gaming'); this._game = null; return; }
    if (o.title) this._game = { ...o }; else this._game = Object.assign(this._game || {}, o);
    g.classList.remove('hidden'); document.body.classList.add('gaming');
    const G = this._game;
    g.innerHTML = `<b>${E(G.title)}</b><span>得分 <i>${G.score ?? 0}</i></span><span>${E(G.timeLabel || '⏱')} <i>${G.time ?? 30}</i>${G.timeLabel ? '' : 's'}</span><small>${E(G.hint || '')}</small>`;
  }
  setHidden(h, silent) {
    this.hidden = h; this.ctx.uiVisible = !h;
    document.body.classList.toggle('ui-hidden', h);
    if (!silent && h) this.toast('界面已隐藏 · 按 H 恢复', 1800);
  }
  fullscreen() { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); else document.exitFullscreen?.(); }
  flightStatus(y, run) {
    const label = (run ? '✦ 加速' : '✧ 飞行') + '　' + Math.round(y) + ' m';
    if (this.lastFlightLabel !== label) {
      this.lastFlightLabel = label;
      $('#elevation').textContent = label;
    }
  }
  cycleView() {
    const pl = this.ctx.player; if (pl.mode !== 'walk') return;
    const order = pl.flying ? ['first','third'] : ['first', 'third', 'free'];
    const v = order[(order.indexOf(pl.view) + 1) % order.length];
    pl.setView(v);
    this.toast({ first: '👁️ 第一人称视角', third: '🧚 第三人称 · 星灵伙伴', free: '🎥 自由镜头（空格上升 / C 下降）' }[v], 1800);
  }
  enterPhoto() { this.togglePanel(false); this.ctx.photoMode.enter(); this.renderPhotoPanel(); }

  // ------------------------------------------------------------------ mini-map
  _mmLoop() {
    const cv = $('#mmCanvas'), g = cv.getContext('2d');
    const W = cv.width, R = W / 2, S = 1.55; // px per metre
    const draw = () => {
      requestAnimationFrame(draw);
      if ((this._mmf = (this._mmf || 0) + 1) % 3 || this.hidden || !this.ctx.started) return;
      const ctx = this.ctx, p = ctx.player.pos, yaw = ctx.player.view === 'free' ? ctx.player.yaw : ctx.player.yaw;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, W, W);
      g.save();
      g.beginPath(); g.arc(R, R, R - 3, 0, Math.PI * 2); g.clip();
      const bg = g.createRadialGradient(R, R, 10, R, R, R); bg.addColorStop(0, 'rgba(36,30,72,0.92)'); bg.addColorStop(1, 'rgba(12,10,32,0.92)');
      g.fillStyle = bg; g.fillRect(0, 0, W, W);
      g.translate(R, R); g.rotate(yaw); g.scale(S, S); g.translate(-p.x, -p.z);
      // walkways
      g.strokeStyle = 'rgba(240,215,170,0.55)'; g.lineCap = 'round';
      for (const [a, b, w] of PATHS) { g.lineWidth = w + 1.5; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
      g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 52.5, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = 'rgba(255,200,120,0.9)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, 160); g.lineTo(0, 48); g.stroke();
      // zones
      for (const z of ZONES) {
        if (z.hidden) continue;
        const u = ctx.progress.isUnlocked(z.id);
        g.fillStyle = u ? (ZONE_ART[z.id] || '#fff') + '33' : 'rgba(255,255,255,0.05)';
        g.strokeStyle = u ? (ZONE_ART[z.id] || '#fff') + 'aa' : 'rgba(255,255,255,0.15)'; g.lineWidth = 1.2;
        g.beginPath(); g.arc(z.x, z.z, z.id === 'plaza' ? 48 : z.r * 0.7, 0, Math.PI * 2); g.fill(); g.stroke();
      }
      // cake
      g.fillStyle = '#ffd98a'; g.beginPath(); g.arc(0, 0, 6, 0, Math.PI * 2); g.fill();
      // collectibles nearby
      const pl = ctx.play;
      const dot = (x, z, c, r = 2.2) => { if (Math.hypot(x - p.x, z - p.z) > 120) return; g.fillStyle = c; g.beginPath(); g.arc(x, z, r, 0, Math.PI * 2); g.fill(); };
      pl?.keys.forEach(k => !k.got && dot(k.p.x, k.p.z, '#ffd27a'));
      pl?.letters.forEach(k => !k.got && dot(k.p.x, k.p.z, '#ff9fc8'));
      pl?.chests.forEach(c => !c.open && dot(c.p.x, c.p.z, '#c8a8ff', 3));
      g.restore();
      // labels upright
      g.save(); g.beginPath(); g.arc(R, R, R - 3, 0, Math.PI * 2); g.clip();
      g.font = '600 20px "Noto Serif SC", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      for (const station of ctx.fair.stations) {
        const dx = (station.root.position.x-p.x)*S, dz = (station.root.position.z-p.z)*S;
        if (Math.hypot(dx,dz) > R-12) continue;
        const x=R+dx*cy-dz*sy, y=R+dx*sy+dz*cy;
        g.fillStyle = ctx.fair.stamped(station.id) ? '#ffda85' : '#251d3c';
        g.beginPath(); g.arc(x,y,13,0,Math.PI*2); g.fill();
        g.fillText(station.icon,x,y);
      }
      for (const z of ZONES) {
        if (z.hidden) continue;
        const dx = (z.x - p.x) * S, dz = (z.z - p.z) * S;
        const x = R + dx * cy - dz * sy, y = R + dx * sy + dz * cy;
        const d = Math.hypot(x - R, y - R);
        if (d > R - 18) { const k = (R - 20) / d; g.globalAlpha = 0.85; g.fillText(z.icon, R + (x - R) * k, R + (y - R) * k); g.globalAlpha = 1; }
        else g.fillText(z.icon, x, y);
      }
      g.restore();
      // player arrow (always up)
      g.fillStyle = '#fff3d0'; g.strokeStyle = '#a06a20'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(R, R - 14); g.lineTo(R + 9, R + 10); g.lineTo(R, R + 5); g.lineTo(R - 9, R + 10); g.closePath(); g.fill(); g.stroke();
      // rim
      g.strokeStyle = 'rgba(232,194,122,0.85)'; g.lineWidth = 4; g.beginPath(); g.arc(R, R, R - 3, 0, Math.PI * 2); g.stroke();
      const n = $('.mm-n'); if (n) { const a = yaw; n.style.transform = `translate(${Math.sin(-a) * -(R / 2 - 6) * 0.5}px, ${-Math.cos(a) * (R / 2 - 6) * 0.5}px)`; }
    };
    draw();
  }

  // ------------------------------------------------------------------ diagnostics
  toggleDiag(v = $('#diag').classList.contains('hidden')) { $('#diag').classList.toggle('hidden', !v); Progress.set('diag', v); this._diag(); }
  _diag() {
    const d = $('#diag'); if (!d || d.classList.contains('hidden')) return;
    const ctx = this.ctx, en = ctx.engine, r = ctx.renderer, info = r.info;
    const cv = r.domElement;
    const parts = (ctx.magic?.hw ?? 0) + (ctx.fireworks?.pool?.hw ?? 0) + (ctx.confetti?.mesh?.count ?? 0);
    const mem = performance.memory ? `${(performance.memory.usedJSHeapSize / 1048576).toFixed(0)} MB` : '—';
    const fs = en.frameStats() || {}, Qc = ctx.quality || {};
    let lights = 0, shadowLights = 0, objects = 0;
    ctx.scene.traverse(o => { if (o.isLight && o.visible && o.intensity > 0 && !o.isAmbientLight && !o.isHemisphereLight) { lights++; if (o.castShadow) shadowLights++; } else if ((o.isMesh || o.isPoints || o.isSprite) && o.visible) objects++; });
    const b = ctx.batcher?.stats;
    // frame-time graph: last ~240 frames, 0–50 ms; lines at 16.7 (60 fps) and 33.3 ms (30 fps)
    const hist = fs.hist || [], W = 220, H = 46;
    const pts = hist.slice(-W).map((v, i) => `${i},${(H - Math.min(v, 50) / 50 * H).toFixed(1)}`).join(' ');
    const graph = `<svg width="${W}" height="${H}" style="display:block;margin:4px 0;background:rgba(0,0,0,.25);border-radius:4px">
      <line x1="0" x2="${W}" y1="${H - 16.7 / 50 * H}" y2="${H - 16.7 / 50 * H}" stroke="#7fd99a" stroke-opacity=".5" stroke-dasharray="3 3"/>
      <line x1="0" x2="${W}" y1="${H - 33.3 / 50 * H}" y2="${H - 33.3 / 50 * H}" stroke="#f0b86a" stroke-opacity=".5" stroke-dasharray="3 3"/>
      <polyline points="${pts}" fill="none" stroke="#ffd9f0" stroke-width="1"/></svg>`;
    const f1 = v => v == null || !isFinite(v) ? '—' : v.toFixed(1);
    d.innerHTML = `<b>性能诊断</b>${graph}<table>
      <tr><td>画质</td><td>${en.q.label}${en.adaptive ? ' · 自适应' : ''}</td></tr>
      <tr><td>FPS</td><td class="${en.fps < 45 ? 'warn' : 'ok'}">${en.fps.toFixed(0)} · 平均 ${f1(fs.avgFps)} · 1% 低 ${f1(fs.low1)}</td></tr>
      <tr><td>帧时间</td><td>平均 ${f1(fs.avgMs)} · P95 ${f1(fs.p95)} · P99 ${f1(fs.p99)} ms</td></tr>
      <tr><td>CPU / GPU</td><td>${f1(en.cpuMs)} / ${en.gpu?.ok ? f1(en.gpu.ms) : '不可用'} ms</td></tr>
      <tr><td>分辨率</td><td>${cv.width}×${cv.height} · DPR ${r.getPixelRatio().toFixed(2)} · MSAA ${en.composer?.renderTarget1?.samples ?? '—'}×</td></tr>
      <tr><td>自适应</td><td>${en.adaptive ? `第 ${en.lod} 级 · 缩放 ${(en.dyn * 100).toFixed(0)}%` : '关'}</td></tr>
      <tr><td>Draw calls</td><td>${info.render.calls}</td></tr>
      <tr><td>三角形</td><td>${(info.render.triangles / 1e6).toFixed(2)} M</td></tr>
      <tr><td>可见对象</td><td>${objects}${b ? ` · 静态合批 ${b.merged}→${b.batches}` : ''}</td></tr>
      <tr><td>光源</td><td>${lights} · 投影 ${shadowLights}</td></tr>
      <tr><td>倒影</td><td>${Qc.reflections ? `每 ${Qc.reflectEvery} 帧 · ${(Qc.reflectScale * 100).toFixed(0)}%` : '关'}</td></tr>
      <tr><td>粒子</td><td>${parts || '—'}</td></tr>
      <tr><td>几何/纹理</td><td>${info.memory.geometries} / ${info.memory.textures}</td></tr>
      <tr><td>着色器</td><td>${info.programs?.length ?? '—'}</td></tr>
      <tr><td>JS 内存</td><td>${mem}</td></tr></table><small>F3 关闭</small>`;
  }

  // ------------------------------------------------------------------ click/input routing
  async _click(e) {
    const t = e.target.closest('[data-act],[data-tab],[data-tp],[data-sub]');
    if (!t) { if (e.target.id === 'modal') this.closeModal(); return; }
    const ctx = this.ctx, a = t.dataset.act, play = ctx.play;
    if (t.dataset.tab) { this.openTab(t.dataset.tab); return; }
    if (t.dataset.sub) { this.sub = t.dataset.sub; this.renderTab(); return; }
    if (t.dataset.tp) { this.teleport(t.dataset.tp); return; }
    ctx.audio.sfx('click');
    const close = () => this.togglePanel(false);
    switch (a) {
      case 'panel': this.togglePanel(); break;
      case 'map': this.openTab('map'); break;
      case 'world': this.openTab('world'); break;
      case 'settings': this.openTab('settings'); break;
      case 'photo': this.enterPhoto(); break;
      case 'view': this.cycleView(); break;
      case 'setview': if (ctx.player.flying && t.dataset.v === 'free') ctx.player.toggleFlight(); ctx.player.setView(t.dataset.v); this.renderTab(); break;
      case 'mute': ctx.audio.vol.muted = !ctx.audio.vol.muted; ctx.audio.saveVol(); $('#muteBtn span').textContent = ctx.audio.vol.muted ? '🔇' : '🔊'; break;
      case 'hide': this.setHidden(!this.hidden); break;
      case 'fullscreen': this.fullscreen(); break;
      case 'closeModal': this.closeModal(); break;
      case 'goto-gifts': this.closeModal(); this.openTab('gifts'); break;
      case 'diag': this.toggleDiag(); this.renderTab(); break;
      case 'guides': document.body.classList.toggle('guides'); break;
      // world
      case 'tour': close(); ctx.cinematicTour(); break;
      case 'fair': ctx.fair.visit(t.dataset.k); break;
      case 'outing': ctx.festivalGardens.visit(t.dataset.k); break;
      case 'go-cake': close(); this.teleport('plaza'); break;
      case 'realm': close(); if (ctx.progress.realmUnlocked()) ctx.secrets.enter(); break;
      case 'event': close(); ctx.events.trigger(t.dataset.id); break;
      case 'events-auto': ctx.events.setEnabled(!ctx.events.enabled); this.renderTab(); break;
      // ceremony
      case 'cer-full': close(); ctx.ceremony.full(); break;
      case 'cer-intro': close(); ctx.intro(true); break;
      case 'cer-light': close(); ctx.ceremony.run(() => ctx.ceremony.stepLight()); break;
      case 'cer-wish': close(); ctx.ceremony.run(async () => { await ctx.ceremony.stepWish(); }); break;
      case 'cer-blow': close(); ctx.ceremony.run(async () => { await ctx.ceremony.stepWish(); await ctx.ceremony.stepBlow(); }); break;
      case 'cer-cut': close(); ctx.ceremony.run(() => ctx.ceremony.stepCut()); break;
      case 'cer-finale': close(); ctx.ceremony.run(() => ctx.ceremony.stepFinale()); break;
      case 'cer-mem': close(); ctx.ceremony.run(() => ctx.ceremony.stepMemories()); break;
      case 'cer-reset': ctx.cake.resetCut(); if (ctx.cake.litCount) ctx.cake.blowOut(); ctx.ceremony.blown = false; this.toast('🎂 蛋糕已恢复如初'); break;
      case 'candle-color': play.setCandleColor(t.dataset.k); this.renderTab(); break;
      case 'cake-decor': play.toggleCakeDecor(t.dataset.k); this.renderTab(); break;
      case 'candle-mode': close(); play.candleMode(true); break;
      case 'candles-all': ctx.cake.lightCandles(ctx.audio).then(() => ctx.progress.activity('candles')); this.toast('🕯️ 所有蜡烛依次点亮'); break;
      case 'slice': play.collectSlice(); this.renderTab(); break;
      // wish
      case 'wish-send': { const v = $('#wishText').value.trim(); if (!v) { this.toast('写下一个心愿吧 ✨'); break; } await ctx.wishes.add(v); $('#wishText').value = ''; this.toast('🏮 写着心愿的天灯正缓缓升向星空……'); ctx.progress.activity('wish'); this.renderTab(); break; }
      case 'wish-show': this.showWishes = !this.showWishes; this.renderTab(); break;
      case 'wish-del': await ctx.wishes.remove(t.dataset.id); this.renderTab(); break;
      case 'wish-lanterns': ctx.lanterns.release(ctx.player.pos, 30, 15); ctx.audio.sfx('lantern'); ctx.progress.activity('lantern'); this.toast('🏮 天灯一盏盏升起'); break;
      case 'wish-sky': close(); ctx.sky.setMode('lanternsky', 5); this.toast('🏮 万盏天灯 · 整片夜空都是你的心愿'); break;
      case 'constellation': this.openConstellation(); break;
      // park
      case 'ride': close(); ({ ferris: () => ctx.park.rideWheel(), carousel: () => ctx.park.rideCarousel(), train: () => ctx.park.rideTrain(), balloon: () => play.flyBalloon(), boat: () => play.rideBoat() })[t.dataset.k]?.(); break;
      case 'game': close(); ({ balloon: () => ctx.games.start('balloon'), catch: () => ctx.games.start('catch'), toss: () => play.startToss(), stars: () => { ctx.player.teleport(new THREE.Vector3(121, 0, 84), Math.PI * 0.75); play.startStars(); }, bubbles: () => { this.teleport('park'); setTimeout(() => ctx.park.bubbleBlast(), 900); } })[t.dataset.k]?.(); break;
      case 'fountain': play.setFountain({ pattern: t.dataset.k }); this.renderTab(); this.toast(`⛲ 喷泉编舞：${FOUNTAIN_PATTERNS[t.dataset.k]}`); break;
      case 'goto-fountain': close(); ctx.player.teleport(new THREE.Vector3(30, 0, 30), Math.PI * 0.75); play.setFountain({}); break;
      // gifts
      case 'gift-reset': Progress.set('giftsOpened', []); this.toast('刷新页面后礼物会重新包好 🎁'); break;
      case 'coll': { const c = COLLECTION[t.dataset.k]; if (c && play.state.collection.includes(t.dataset.k)) this.giftReveal(c[0], c[1], c[2]); break; }
      // album
      case 'slideshow': close(); this.slideshow(); break;
      case 'photo-del': await ctx.photos.remove(t.dataset.id); this.renderTab(); break;
      case 'voice-play': { const v = await Storage.get('media', t.dataset.id); if (v) ctx.audio.playVoice(v.blob); break; }
      case 'voice-del': await Storage.del('media', t.dataset.id); this.renderTab(); break;
      case 'lightbox': this.lightbox(ctx.gallery.items, +t.dataset.i); break;
      case 'feature': this.feature = +t.dataset.i; this.renderTab(); break;
      // fireworks
      case 'sky': ctx.sky.setMode(t.dataset.mode); ctx.atmo?.set('sky', t.dataset.mode); this.toast(`🌌 ${MODES[t.dataset.mode].label}`); setTimeout(() => this.renderTab(), 50); break;
      case 'shooting': ctx.sky.triggerShootingStar(); break;
      case 'lanterns': ctx.lanterns.release(new THREE.Vector3(0, 0, 0), 80, 60); ctx.audio.sfx('lantern'); this.toast('🏮 整个王国放飞天灯'); break;
      case 'fw-shape': play.fw.shape = t.dataset.k; this.renderTab(); break;
      case 'fw-pal': play.fw.palette = t.dataset.k; this.renderTab(); break;
      case 'fw-launch': play.launchCustom(); break;
      case 'fw-sync': close(); play.syncedShow(false); break;
      case 'fw-finale': close(); play.syncedShow(true); break;
      case 'fw-text': { const v = ($('#fwText')?.value || '').trim() || ctx.config.data.name; play.fw.text = v; ctx.fireworks.skyText(v, { center: ctx.player.pos.clone().add(this._ahead(110)).setY(70), width: Math.min(110, 22 * v.length + 20), font: '"Ma Shan Zheng","Noto Serif SC",serif', weight: 400 }); ctx.progress.activity('workshop'); break; }
      case 'fw-grand': close(); ctx.ceremony.run(() => ctx.ceremony.stepFinale()); break;
      // blessings
      case 'card-send': {
        const text = $('#cardText').value.trim(); if (!text) { this.toast('写几句祝福吧 💌'); break; }
        await Storage.put('cards', { id: Storage.uid(), from: $('#cardFrom').value.trim() || '我', text, public: $('#cardPublic').checked, t: Date.now() });
        ctx.progress.activity('card'); ctx.bus.emit('cards'); ctx.audio.sfx('chime'); this.toast('💌 贺卡已保存' + ($('#cardPublic').checked ? '，并贴在了回忆画廊的祝福墙上' : '')); this.renderTab(); break;
      }
      case 'card-del': await Storage.del('cards', t.dataset.id); ctx.bus.emit('cards'); this.renderTab(); break;
      case 'flowers': {
        const n = Progress.get('flowers', 0) + 1; Progress.set('flowers', n);
        ctx.confetti.rain(ctx.player.pos, 12, 260, ctx.player.pos.y + 14);
        ctx.magic.burst(ctx.player.pos.clone().setY(ctx.player.pos.y + 2), 120, { speed: 4, color: [[1, 0.6, 0.8], [1, 0.9, 0.95]], life: 2, size: 0.2, up: 2 });
        ctx.audio.sfx('bloom'); ctx.progress.activity('flowers'); this.toast(`💐 你送出了第 ${n} 束花`); this.renderTab(); break;
      }
      case 'letter': this.showLetter(ctx.config.data.letters[+t.dataset.i]); break;
      case 'bless-next': this.blessI = (this.blessI || 0) + 1; this.renderTab(); break;
      // photo
      case 'photo-enter': this.enterPhoto(); break;
      case 'photo-exit': ctx.photoMode.exit(); $('#photoPanel').classList.add('hidden'); break;
      case 'photo-cap': ctx.photoMode.capture(); break;
      case 'vp': this.gotoViewpoint(+t.dataset.i); break;
      // map
      case 'unlock-all': Progress.set('unlockAll', !Progress.get('unlockAll', false)); this.renderTab(); break;
      // settings
      case 'preset':
        if (ctx.engine.qualityName === t.dataset.q) break;
        ctx.engine.setQuality(t.dataset.q); this.renderTab(); this.toast(`💎 画质：${ctx.engine.q.label}`); break;
      case 'party': play.setParty(t.dataset.k); this.renderTab(); break;
      case 'romantic': play.romanticLighting(); break;
      case 'music': ctx.audio.setMusic(t.dataset.m); ctx.audio.ceremonyLock = t.dataset.m !== 'auto'; if (t.dataset.m === 'auto') { ctx.audio.ceremonyLock = false; ctx.audio.setZone(ctx.progress.zone?.ambience || 'party'); } this.toast('🎵 已切换音乐'); break;
      case 'bgm-del': await Storage.del('media', 'bgm'); ctx.audio.setCustomMusic(null); this.renderTab(); break;
      case 'cfg-save': this._saveConfig(); break;
      case 'cfg-export': { const b = new Blob([ctx.config.export()], { type: 'application/json' }); const l = document.createElement('a'); l.href = URL.createObjectURL(b); l.download = 'birthday.config.json'; l.click(); break; }
      case 'cfg-reset': if (confirm('恢复默认的个性化设置？')) { ctx.config.reset(); ctx.applyConfig(); this.renderTab(); } break;
      case 'data-clear': if (confirm('清除本机保存的所有照片、心愿、贺卡和进度？此操作无法撤销。')) { indexedDB.deleteDatabase('birthday-kingdom'); localStorage.clear(); location.reload(); } break;
      // modals
      case 'piano-hb': this._playHB(); break;
      case 'const-clear': this.constel = { points: [], edges: [] }; this._drawConst(); break;
      case 'const-save': Progress.set('constellation', this.constel); ctx.lanterns.setConstellation(this.constel); ctx.progress.activity('constellation'); this.closeModal(); this.toast('🔭 你的专属星座已经挂在西南方的夜空上'); ctx.audio.sfx('star'); break;
      case 'slide-end': this._endSlides(t.dataset.v); break;
      case 'lb-prev': this._lb(-1); break;
      case 'lb-next': this._lb(1); break;
      case 'wish-ok': case 'wish-silent': case 'wish-cancel': {
        const v = a === 'wish-ok' ? ($('#wishInput')?.value.trim() || '') : '';
        const cb = this._wishCb; this._wishCb = null; this.closeModal(true);
        if (a === 'wish-cancel') { cb?.(null); break; }
        if (cb) cb(v || null); else if (v) { ctx.wishes.add(v); this.toast('🏮 许愿灯缓缓升起，带着你的心愿飞向星空'); } else this.toast('✨ 你在心里默默许下了一个愿望');
        if (!cb) ctx.progress.activity('wish');
        break;
      }
    }
  }
  _ahead(d) { const f = new THREE.Vector3(); this.ctx.camera.getWorldDirection(f); f.y = 0; return f.normalize().multiplyScalar(d); }
  async _input(e) {
    const t = e.target, ctx = this.ctx;
    if (t.dataset.vol) { ctx.audio.vol[t.dataset.vol] = +t.value; ctx.audio.saveVol(); }
    if (t.dataset.fw) { ctx.play.fw[t.dataset.fw] = +t.value; }
    if (t.dataset.ft) { ctx.play.setFountain({ [t.dataset.ft]: +t.value, play: false }); }
    if (t.dataset.plant != null && t.type === 'radio') ctx.play.setPlantColor(+t.value);
    if (t.dataset.set) {
      const pl = ctx.player, k = t.dataset.set, v = t.type === 'checkbox' ? t.checked : +t.value;
      if (k in pl.settings) pl.settings[k] = v;
      if (k === 'fov') { ctx.baseFov = v; ctx.camera.fov = v; ctx.camera.updateProjectionMatrix(); }
      if (k === 'uiScale') document.documentElement.style.setProperty('--ui-scale', v);
      if (k === 'reduceMotion') { ctx.reduceMotion = v; Progress.set('reduceMotion', v); }
      if (k === 'reduceFlash') { ctx.fireworks.flashScale = v ? 0.25 : 1; Progress.set('reduceFlash', v); }
      if (k === 'minimap') { document.body.classList.toggle('no-minimap', !v); Progress.set('minimap', v); }
      if (['bloom', 'shadows'].includes(k)) ctx.engine.setAdvanced(k, v);
      if (['aurora', 'clouds', 'shooting'].includes(k)) { ctx.sky.opts[k] = v; ctx.atmo?.set(k, v); }
      if (k.startsWith('atmo:')) { const a = k.slice(5); ctx.atmo?.set(a, v); if (['aurora', 'clouds', 'shooting'].includes(a)) ctx.sky.opts[a] = v; if (a === 'reduceFlash') ctx.fireworks.flashScale = v ? 0.25 : 1; if (a === 'reduceMotion') ctx.reduceMotion = v; }
      if (k === 'resScale') t.parentElement.querySelector('output').textContent = Math.round(v * 100) + '%';
      localStorage.setItem('bk-settings', JSON.stringify({ ...pl.settings, fov: ctx.baseFov }));
    }
    if (t.dataset.ph) {
      const o = ctx.photoMode.opts, k = t.dataset.ph;
      o[k] = t.type === 'checkbox' ? t.checked : t.type === 'range' ? +t.value : t.value;
      ctx.photoMode.apply();
      const out = t.parentElement.querySelector('output'); if (out) out.textContent = t.value;
    }
    if (t.dataset.cap) { ctx.photos.update(t.dataset.cap, { [t.dataset.field]: t.value }); }
  }
  async _change(e) {
    const t = e.target, ctx = this.ctx;
    if (t.dataset.set === 'resScale') ctx.engine.setAdvanced('res', +t.value);
    if (t.id === 'photoUpload') { const n = await ctx.photos.add([...t.files]); this.toast(`🖼️ 已添加 ${n} 张照片（仅保存在本机）`); this.renderTab(); }
    if (t.id === 'voiceUpload') { for (const f of t.files) await Storage.put('media', { id: 'voice-' + Storage.uid(), kind: 'voice', name: f.name, blob: f }); this.toast('🎙️ 语音祝福已保存，可在星辰秘境和这里播放'); this.renderTab(); }
    if (t.id === 'bgmUpload') { const f = t.files[0]; if (f) { await Storage.put('media', { id: 'bgm', kind: 'bgm', name: f.name, blob: f }); ctx.audio.setCustomMusic(f); this.toast('🎵 已设置自定义背景音乐'); this.renderTab(); } }
    if (t.id === 'cfgImport') { const f = t.files[0]; if (f) { try { ctx.config.import(await f.text()); ctx.applyConfig(); this.toast('✅ 配置已导入'); this.renderTab(); } catch { this.toast('❌ 配置文件格式不正确'); } } }
    if (t.dataset.set === 'mic') { ctx.audio.vol.mic = t.checked; ctx.audio.saveVol(); if (t.checked) { const s = await ctx.audio.listenForBlow(() => {}); if (!s) { this.toast('无法使用麦克风，仍可点击按钮吹蜡烛'); ctx.audio.vol.mic = false; t.checked = false; ctx.audio.saveVol(); } else { s(); this.toast('🎙️ 麦克风吹蜡烛已开启'); } } }
  }

  // ------------------------------------------------------------------ control center
  togglePanel(force) {
    const open = force ?? !this.panelOpen;
    this.panelOpen = open;
    $('#panel').classList.toggle('hidden', !open);
    if (open) { document.exitPointerLock?.(); this.renderTab(); }
    document.body.classList.toggle('panel-open', open);
  }
  openTab(id) { this.tab = LEGACY_TAB[id] || id; this.togglePanel(true); }
  async renderTab() {
    const id = this.tab, ctx = this.ctx;
    document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === id));
    const T = TABS.find(t => t[0] === id);
    const head = `<header><span>${T[3]}</span><div><h3>${T[1]}</h3><small>${T[2]}</small></div></header>`;
    const h = await this['_tab_' + id]();
    const body = $('#tabBody');
    body.className = 'tab-body tb-' + id;
    body.innerHTML = head + `<div class="tab-content">${h}</div>`;
    body.scrollTop = 0;
    body.querySelector('.tab-content')?.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
  }
  _ring(v, m, label, icon) {
    const p = Math.min(1, v / m), c = 2 * Math.PI * 15.5;
    return `<div class="ring"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.5" class="bg"/><circle cx="18" cy="18" r="15.5" class="fg" style="stroke-dasharray:${c * p} ${c}"/></svg><span>${icon}</span><b>${v}/${m}</b><small>${label}</small></div>`;
  }

  // 生日世界 — hero + progress dashboard + quick actions + surprise events
  async _tab_world() {
    const ctx = this.ctx, cfg = ctx.config.data, st = ctx.play.state, acts = ctx.progress.acts;
    const done = Object.keys(ACTIVITIES).filter(k => acts[k]).length;
    return `<div class="hero-card"><small>${E(cfg.title)}</small><h1>${E(cfg.name)}</h1><p>${E(cfg.welcome)}</p>
        ${cfg.date || cfg.age ? `<div class="meta">${cfg.date ? `📅 ${E(cfg.date)}` : ''} ${cfg.age ? `· 🎂 ${E(cfg.age)} 岁` : ''}</div>` : ''}
        <div class="hero-pct"><b>${Math.round(this._score() * 100)}%</b><small>王国探索度</small></div></div>
      <div class="rings">${this._ring(ctx.secrets.count, 12, '记忆之星', '⭐')}${this._ring(st.keys.length, 6, '金色钥匙', '🗝️')}${this._ring(st.letters.length, 8, '集字', '🖋️')}${this._ring(st.chests.length, 3, '宝箱', '🧰')}${this._ring(st.collection.length, Object.keys(COLLECTION).length, '珍藏礼物', '💎')}${this._ring(done, Object.keys(ACTIVITIES).length, '互动体验', '✨')}</div>
      <div class="quick">
        <button class="qcard gold" data-act="cer-full"><i>🎂</i><b>开始生日仪式</b><small>17 幕电影级庆典 · 可随时跳过</small></button>
        <button class="qcard" data-act="go-cake"><i>🏰</i><b>前往巨型蛋糕</b><small>沿着金色大道</small></button>
        <button class="qcard" data-act="tour"><i>🎬</i><b>电影漫游</b><small>一镜到底看遍王国</small></button>
        <button class="qcard" data-act="slideshow"><i>🎞️</i><b>回忆幻灯片</b><small>照片与祝福</small></button>
        <button class="qcard ${ctx.progress.realmUnlocked() ? '' : 'locked'}" data-act="realm"><i>✨</i><b>星辰秘境</b><small>${ctx.progress.realmUnlocked() ? '已开启' : '8 颗星或烟花盛典后开启'}</small></button>
        <button class="qcard" data-act="cer-intro"><i>🌠</i><b>重看开场</b><small>大门开启的那一刻</small></button>
      </div>
      <h4>惊喜事件 <small>· 探索时会随机发生，也可以现在召唤</small> <label class="chk inline"><input type="checkbox" ${ctx.events.enabled ? 'checked' : ''} data-act="events-auto"> 自动发生</label></h4>
      <div class="events">${Object.entries(EVENTS).map(([k, [ic, n, d]]) => `<button class="ev ${ctx.events.seen.includes(k) ? 'seen' : ''}" data-act="event" data-id="${k}"><i>${ic}</i><b>${n}</b><small>${d}</small></button>`).join('')}</div>
      <p class="note">所有照片、心愿与贺卡都只保存在这台设备上。生日仪式无需完成任何小游戏或收集即可体验。</p>`;
  }

  // 生日仪式 — cinematic timeline + cake workshop
  async _tab_ceremony() {
    const ctx = this.ctx, acts = ctx.progress.acts, play = ctx.play, st = (k) => (acts[k] ? '<i class="ok">✓</i>' : '');
    const steps = [
      ['夜幕降临', '王国转入星夜，所有灯光渐暗'], ['灯光序曲', '金色大道的灯一盏盏亮起'], ['天灯升起', '第一批天灯飘向夜空'], ['点亮蜡烛', '88 支蜡烛一支接一支点亮 ' + st('candles')],
      ['生日乐章', '生日快乐歌响起'], ['镜头揭幕', '环绕巨型蛋糕的镜头'], ['专属寄语', '写给你的话'], ['许下心愿', '在心里或写下来 ' + st('wish')],
      ['吹灭蜡烛', '倒计时，一口气吹灭 ' + st('blow')], ['金色涟漪', '一道金光扫过王国'], ['万物绽放', '花开、喷泉、气球齐放'], ['烟花盛典', '音乐同步烟花 ' + st('finale')],
      ['名字闪耀', '你的名字写在星空'], ['生日快乐', '清晰可读的星光大字'], ['万盏天灯', '成千上万盏天灯升起'], ['最后的祝福', '只为你一人盛开'], ['回忆相册', '照片与祝福幻灯片'],
    ];
    return `<div class="cer-hero"><button class="btn gold big" data-act="cer-full">▶ 播放完整生日仪式</button><small>全程约 3 分钟 · 右下角可随时跳过 · 可无限次重播</small></div>
      <ol class="timeline">${steps.map(([n, d], i) => `<li><em>${String(i + 1).padStart(2, '0')}</em><b>${n}</b><span>${d}</span></li>`).join('')}</ol>
      <div class="row wrap"><button class="btn sm" data-act="cer-light">点蜡烛</button><button class="btn sm" data-act="cer-wish">许愿</button><button class="btn sm" data-act="cer-blow">吹蜡烛</button><button class="btn sm" data-act="cer-cut">切蛋糕</button><button class="btn sm" data-act="cer-finale">烟花盛典</button><button class="btn sm" data-act="cer-mem">回忆</button><button class="btn sm" data-act="cer-reset">↺ 重新布置蛋糕</button></div>
      <h4>蛋糕工坊 <small>· 亲手装扮你的生日蛋糕</small></h4>
      <div class="workshop">
        <div><h5>蜡烛火焰</h5><div class="swatches">${Object.entries(CANDLE_COLORS).map(([k, [n, c]]) => `<button class="sw ${play.state.candle === k ? 'on' : ''}" data-act="candle-color" data-k="${k}" style="--c:rgb(${c.map(v => Math.round(v * 255)).join(',')})"><i></i><small>${n}</small></button>`).join('')}</div></div>
        <div><h5>蛋糕装饰</h5><div class="toggles">${Object.entries(play.cakeDecor || {}).map(([k, d]) => `<button class="tg ${d.mesh.visible ? 'on' : ''}" data-act="cake-decor" data-k="${k}">${{ butterflies: '🦋', hearts: '🤍', stars: '⭐', roses: '🌹' }[k]} ${d.label}</button>`).join('')}</div></div>
        <div><h5>点亮方式</h5><div class="row"><button class="btn" data-act="candle-mode">🕯️ 逐一点亮（亲手点击每支蜡烛）</button><button class="btn" data-act="candles-all">✨ 一次全部点亮</button></div><small class="note">已点亮 ${ctx.cake.litCount}/${ctx.cake.candles.length}</small></div>
        <div><h5>蛋糕切片</h5><div class="row"><button class="btn" data-act="slice">🍰 收集一块蛋糕</button><span class="tag">已收集 ${play.state.slices} 块</span></div></div>
      </div>
      <label class="chk"><input type="checkbox" ${ctx.audio.vol.mic ? 'checked' : ''} data-set="mic"> 使用麦克风吹蜡烛（可选，不开启也能完整体验）</label>`;
  }

  // 浪漫许愿 — handwritten letter paper
  async _tab_wish() {
    const ctx = this.ctx, list = await ctx.wishes.list();
    return `<div class="letter-paper">
        <div class="lp-date">${new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' })}</div>
        <div class="lp-to">亲爱的星空：</div>
        <textarea id="wishText" rows="5" maxlength="200" placeholder="我希望……"></textarea>
        <div class="lp-sign">—— ${E(ctx.config.data.name)}</div>
        <button class="seal" data-act="wish-send" title="封缄，放飞写着心愿的天灯"><span>愿</span></button>
      </div>
      <p class="lead center">按下火漆印章，心愿会写在天灯上缓缓升空，最后变成一颗属于你的星星。</p>
      <div class="row center wrap"><button class="btn" data-act="wish-lanterns">🏮 放飞一片天灯</button><button class="btn" data-act="wish-sky">🌌 切换「万盏天灯」夜空</button><button class="btn" data-act="constellation">🔭 创作专属星座</button><button class="btn" data-tp="sanctuary">前往星愿圣所</button></div>
      <h4>我的心愿星（${list.length}） <button class="btn sm" data-act="wish-show">${this.showWishes ? '隐藏内容' : '显示内容'}</button></h4>
      <div class="wish-stars">${list.map(w => `<div class="ws"><i>✦</i><span>${this.showWishes ? E(w.text) : '🔒 私密心愿'}</span><small>${new Date(w.t).toLocaleString('zh-CN')}</small><button class="x" data-act="wish-del" data-id="${w.id}">删除</button></div>`).join('') || '<p class="empty">还没有心愿星，去许下第一个吧 ✨</p>'}</div>
      <p class="note">🔒 心愿默认私密，只保存在本机，不会公开显示。</p>`;
  }

  // 梦幻游乐园 — ticket cards + treasure board
  async _tab_park() {
    const ctx = this.ctx, acts = ctx.progress.acts, st = ctx.play.state;
    const ticket = (act, k, ic, n, d, done) => `<button class="ticket ${done ? 'done' : ''}" data-act="${act}" data-k="${k}"><i>${ic}</i><div><b>${n}</b><small>${d}</small></div><em>${done ? '✓ 已体验' : 'ADMIT ONE'}</em></button>`;
    return `${this.fairTickets()}<h4>游乐设施</h4><div class="tickets">
        ${ticket('ride', 'ferris', '🎡', '星光摩天轮', '升到最高处俯瞰整个王国', acts.ferris)}
        ${ticket('ride', 'carousel', '🎠', '旋转木马', '金色木马与八音盒旋律', acts.carousel)}
        ${ticket('ride', 'train', '🚂', '魔法小火车', '绕着游乐园慢慢开', acts.train)}
        ${ticket('ride', 'balloon', '🎈', '热气球飞行', '从星语之丘升空，飞越王国', acts.balloonRide)}
        ${ticket('ride', 'boat', '🦢', '天鹅船', '在许愿池的星光倒影中漂流', acts.boatRide)}
      </div>
      <h4>小游戏 <small>· 高分可获得珍藏礼物</small></h4><div class="tickets games">
        ${ticket('game', 'balloon', '🎯', '气球射击', '30 秒内击中 15 个气球', acts.balloonGame)}
        ${ticket('game', 'catch', '🎁', '接礼物', '接住从天而降的礼物', acts.catchGame)}
        ${ticket('game', 'toss', '⭕', '套圈乐园', '10 个圈，8 分以上有奖', acts.ringToss)}
        ${ticket('game', 'stars', '⭐', '星星挑战', '45 秒内在山丘收集 15 颗星', acts.starChallenge)}
        ${ticket('game', 'bubbles', '🫧', '泡泡魔法', '让游乐园飘满泡泡', acts.bubbles)}
      </div>
      <h4>寻宝 <small>· 完全可选，慢慢来</small></h4>
      <div class="treasure">
        <div class="tb"><b>🗝️ 金色钥匙 ${st.keys.length}/6</b><small>藏在各处花树林旁，两把钥匙开一只宝箱</small><div class="pips">${[0, 1, 2, 3, 4, 5].map(i => `<i class="${st.keys.includes(i) ? 'on' : ''}">🗝️</i>`).join('')}</div></div>
        <div class="tb"><b>🧰 宝箱 ${st.chests.length}/3</b><small>山丘上一只，花树林里两只</small><div class="pips">${[0, 1, 2].map(i => `<i class="${st.chests.includes(i) ? 'on' : ''}">🧰</i>`).join('')}</div></div>
        <div class="tb wide"><b>🖋️ 集字</b><small>沿着八条大道寻找发光的字</small><div class="calli">${LETTER_TEXT.split('').map((c, i) => `<span class="${st.letters.includes(i) ? 'on' : ''}">${st.letters.includes(i) ? c : '?'}</span>`).join('')}</div></div>
      </div>
      <h4>记忆之星 ${ctx.secrets.count}/12</h4>
      <div class="frag">${E(ctx.secrets.revealedText())}</div>
      <ul class="stars">${ctx.secrets.stars.map(s => `<li class="${s.got ? 'got' : ''}">${s.got ? '⭐ 已找到' : '☆ ' + E(s.def.hint)}</li>`).join('')}</ul>
      <h4>音乐喷泉编舞</h4>
      <div class="seg wrap">${Object.entries(FOUNTAIN_PATTERNS).map(([k, n]) => `<button class="${ctx.play.fountain.pattern === k ? 'on' : ''}" data-act="fountain" data-k="${k}">${n}</button>`).join('')}<button data-act="goto-fountain">前往观看</button></div>
      <label>喷泉强度 <input type="range" min="0.4" max="1.5" step="0.05" value="${ctx.play.fountain.intensity}" data-ft="intensity"></label>
      <label>主色调 <input type="range" min="0" max="1" step="0.01" value="${ctx.play.fountain.hue}" data-ft="hue" class="hue"></label>
      <h4>成就</h4><div class="achs">${Object.entries(ACHIEVEMENTS).map(([k, [ic, n, d]]) => `<div class="${Progress.get('ach', {})[k] ? 'on' : ''}"><span>${ic}</span><b>${n}</b><small>${d}</small></div>`).join('')}</div>`;
  }

  // 惊喜礼物 — exhibition hall with glass display cases
  async _tab_gifts() {
    const ctx = this.ctx, cfg = ctx.config.data, op = Progress.get('giftsOpened', []), col = ctx.play.state.collection;
    const icons = { letter: '💌', flower: '🌹', star: '⭐', blessing: '🕊️', photo: '🖼️', heart: '💖', achievement: '🏆', magic: '🪄' };
    return `<p class="lead">珍藏展厅 · 你在王国各处收集到的独一无二的礼物（宝箱、小游戏、甜品亭、惊喜事件、花圃……）</p>
      <div class="exhibit">${Object.entries(COLLECTION).map(([k, [ic, n, d, kind]]) => { const has = col.includes(k); return `<button class="case ${has ? 'has' : ''}" data-act="coll" data-k="${k}"><div class="pedestal"><i>${has ? ic : '?'}</i></div><b>${has ? n : '尚未发现'}</b><small>${has ? E(d) : '继续探索王国吧'}</small></button>`; }).join('')}</div>
      <h4>魔法礼物亭 · 12 份礼物 <small>${op.length}/12</small></h4>
      <div class="giftgrid">${cfg.gifts.map((g, i) => `<div class="${op.includes(i) ? 'open' : ''}"><span>${op.includes(i) ? icons[g.kind] || '🎁' : '🎁'}</span><small>${op.includes(i) ? E(g.title) : '未拆开'}</small></div>`).join('')}</div>
      <div class="row"><button class="btn gold" data-tp="gifts">前往魔法礼物亭</button><button class="btn" data-act="gift-reset">重新包装礼物</button></div>`;
  }

  // 回忆相册 — cinematic album
  async _tab_album() {
    const ctx = this.ctx;
    const photos = await ctx.photos.list();
    const voices = (await Storage.all('media')).filter(m => m.kind === 'voice');
    const items = ctx.gallery.items || [];
    const fi = Math.min(this.feature || 0, Math.max(0, items.length - 1));
    const it = items[fi];
    const src = it ? (it.texture.userData?.url || it.texture.image?.toDataURL?.()) : '';
    const thumbs = await Promise.all(photos.map(async p => ({ p, url: (await ctx.photos.texture(p))?.userData.url })));
    return `<div class="cinema">
        <div class="screen">${src ? `<img src="${src}" alt="" data-act="lightbox" data-i="${fi}">` : ''}<div class="cap"><b>${E(it?.caption || '')}</b><small>${E(it?.date || '')}</small></div></div>
        <div class="filmstrip">${items.map((x, i) => `<button class="${i === fi ? 'on' : ''}" data-act="feature" data-i="${i}"><img src="${x.texture.userData?.url || x.texture.image?.toDataURL?.() || ''}" alt=""></button>`).join('')}</div>
      </div>
      <div class="row wrap"><button class="btn gold" data-act="slideshow">🎞️ 电影式幻灯片</button><label class="btn file">➕ 添加照片<input type="file" id="photoUpload" accept="image/*" multiple></label><button class="btn" data-tp="gallery">🖼️ 前往回忆画廊</button></div>
      <p class="note">照片保留原始比例与清晰度，只保存在本机，会出现在回忆画廊、漂浮相框与星辰秘境中。</p>
      ${thumbs.length ? `<h4>我的照片（${thumbs.length}）</h4><div class="photos">${thumbs.map(({ p, url }) => `<figure><img src="${url}" alt=""><input value="${E(p.caption)}" placeholder="回忆标题" data-cap="${p.id}" data-field="caption"><input value="${E(p.date)}" placeholder="日期，如 2024.05.20" data-cap="${p.id}" data-field="date"><button class="x" data-act="photo-del" data-id="${p.id}">删除</button></figure>`).join('')}</div>` : ''}
      <h4>语音祝福</h4><label class="btn file">🎙️ 上传语音祝福<input type="file" id="voiceUpload" accept="audio/*" multiple></label>
      <ul class="list">${voices.map(v => `<li><span>🎧 ${E(v.name)}</span><button class="btn sm" data-act="voice-play" data-id="${v.id}">播放</button><button class="x" data-act="voice-del" data-id="${v.id}">删除</button></li>`).join('')}</ul>`;
  }

  // 星空烟花 — sky themes + fireworks control console
  async _tab_fireworks() {
    const ctx = this.ctx, fw = ctx.play.fw;
    const shapes = ['heart', 'star', 'flower', 'ring', 'chrysanthemum', 'willow', 'romance', 'champagne', 'palm', 'multi'];
    return `<h4>夜空主题 <small>· 平滑过渡</small></h4>
      <div class="themes">${THEMES.map(k => `<button class="theme th-${k} ${ctx.sky.mode === k ? 'on' : ''}" data-act="sky" data-mode="${k}"><i>${MODES[k].icon}</i><b>${MODES[k].label}</b></button>`).join('')}</div>
      <div class="row wrap"><label class="chk"><input type="checkbox" ${ctx.sky.opts.aurora ? 'checked' : ''} data-set="aurora"> 极光</label><label class="chk"><input type="checkbox" ${ctx.sky.opts.clouds ? 'checked' : ''} data-set="clouds"> 月光云层</label><label class="chk"><input type="checkbox" ${ctx.sky.opts.shooting ? 'checked' : ''} data-set="shooting"> 流星</label>
        <button class="btn sm" data-act="shooting">🌠 召唤流星</button><button class="btn sm" data-act="lanterns">🏮 放飞天灯</button></div>
      <h5>默认氛围 <small>· 全部默认开启，可按需关闭，选择会被记住</small></h5>
      <div class="row wrap">${Object.entries(ATMOSPHERE_LABELS).filter(([k]) => !['aurora', 'clouds', 'shooting'].includes(k)).map(([k, l]) => `<label class="chk"><input type="checkbox" ${ctx.atmo?.get(k) ? 'checked' : ''} data-set="atmo:${k}"> ${l}</label>`).join('')}</div>
      <div class="console">
        <div class="c-sec"><h5>① 形状</h5><div class="pads">${shapes.map(s => `<button class="pad ${fw.shape === s ? 'on' : ''}" data-act="fw-shape" data-k="${s}">${{ heart: '♥', star: '★', flower: '✿', ring: '◎', chrysanthemum: '✺', willow: '⸙', romance: '❋', champagne: '✧', palm: '✷', multi: '◉' }[s]}<small>${TYPE_NAMES[s]}</small></button>`).join('')}</div></div>
        <div class="c-sec"><h5>② 颜色</h5><div class="pals">${Object.entries(PALETTES).map(([k, [n, a, b]]) => `<button class="pal ${fw.palette === k ? 'on' : ''}" data-act="fw-pal" data-k="${k}" style="--a:${a};--b:${b}"><i></i><small>${n}</small></button>`).join('')}</div>
          <h5>③ 尺寸</h5><input type="range" min="0.6" max="1.6" step="0.05" value="${fw.scale}" data-fw="scale"></div>
        <div class="c-sec launch"><button class="big-red" data-act="fw-launch">发射</button><small>LAUNCH</small></div>
      </div>
      <h4>文字烟花</h4>
      <div class="row"><input id="fwText" maxlength="12" value="${E(fw.text || ctx.config.data.name)}" placeholder="名字或祝福"><button class="btn gold" data-act="fw-text">✨ 写在夜空</button></div>
      <h4>烟花秀</h4>
      <div class="row wrap"><button class="btn" data-act="fw-sync">🎵 音乐同步烟花秀</button><button class="btn gold" data-act="fw-finale">🎆 终极烟花盛典</button><button class="btn" data-act="fw-grand">🎇 仪式版烟花盛典</button></div>`;
  }

  // 生日祝福 — quote carousel, friends wall, envelopes, card writing
  async _tab_blessings() {
    const ctx = this.ctx, cfg = ctx.config.data, cards = await Storage.all('cards');
    const i = (this.blessI || 0) % cfg.blessings.length;
    return `<div class="quote-stage"><blockquote>${E(cfg.blessings[i])}</blockquote><button class="btn sm" data-act="bless-next">下一句 ›</button><small>${i + 1} / ${cfg.blessings.length}</small></div>
      <h4>亲友祝福墙</h4><div class="wall">${cfg.friendsWishes.map((w, k) => `<div class="note-card" style="--r:${((k * 37) % 9) - 4}deg"><p>${E(w.text)}</p><cite>— ${E(w.from)}</cite></div>`).join('')}${cards.filter(c => c.public).map((c, k) => `<div class="note-card mine" style="--r:${((k * 53) % 9) - 4}deg"><p>${E(c.text)}</p><cite>— ${E(c.from)}</cite></div>`).join('')}</div>
      <h4>生日信件</h4><div class="envelopes">${cfg.letters.map((l, k) => `<button class="envelope" data-act="letter" data-i="${k}"><i>💌</i><b>${E(l.title)}</b></button>`).join('')}</div>
      <h4>写一张生日贺卡</h4>
      <div class="card-writer"><input id="cardFrom" placeholder="署名（可选）" maxlength="20"><textarea id="cardText" rows="3" maxlength="160" placeholder="想对寿星说的话……"></textarea>
      <label class="chk"><input type="checkbox" id="cardPublic" checked> 贴到回忆画廊的祝福墙上</label>
      <div class="row"><button class="btn gold" data-act="card-send">保存贺卡</button><button class="btn" data-act="flowers">💐 送一束花（已送 ${Progress.get('flowers', 0)}）</button></div></div>
      <ul class="list">${cards.map(c => `<li><span><b>${E(c.from)}</b>：${E(c.text)} ${c.public ? '🖼️' : '🔒'}</span><button class="x" data-act="card-del" data-id="${c.id}">删除</button></li>`).join('')}</ul>`;
  }

  // 拍照留念 — postcards of preset spots
  async _tab_photo() {
    return `<div class="cer-hero"><button class="btn gold big" data-act="photo-enter">📷 进入拍照模式</button><small>界面自动隐藏 · 自由镜头 · 视野 / 曝光 / 景深 / 滤镜 / 文字 / 相框 · 最高 3× 分辨率</small></div>
      <h4>推荐取景点</h4>
      <div class="postcards">${VIEWPOINTS.map((p, i) => `<button class="postcard" data-act="vp" data-i="${i}"><i>${p.icon || '📍'}</i><b>${p.name}</b><small>POST CARD · No.${String(i + 1).padStart(2, '0')}</small></button>`).join('')}</div>
      <h4>相框</h4><p class="lead">${Object.values(FRAMES).join(' · ')} —— 在拍照面板中选择。</p>
      <p class="note">打卡相框：王国里有 4 座鎏金打卡相框，走过去按 E 即可自动取景。</p>`;
  }

  fairTickets() {
    const fair = this.ctx.fair;
    return `<div class="row wrap"><button class="btn" data-tp="concert">🎤 北站音乐盛典</button><button class="btn" data-tp="thrill">🎢 星光过山车</button>${this.ctx.festivalGardens.trips.filter(t=>!t.chime).map(t=>`<button class="btn" data-act="outing" data-k="${t.id}">${t.title}</button>`).join('')}</div>${this.ctx.midnight.route()}${this.ctx.starFlight.clue()}${this.ctx.chimes.route()}${this.ctx.postOffice.clue()}<h4>草坪派对 <small>· 印章 ${fair.count} / 4</small></h4>
      <p class="note">${fair.count === 4 ? '已解锁隐藏安可曲，派对之星胸针已放入珍藏展厅。' : '选一处前往，靠近后互动。集齐四枚印章，听乐队为你加演。'}</p>
      <div class="row wrap">${fair.stations.map(s => `<button class="btn" data-act="fair" data-k="${s.id}">${s.icon} ${s.title}${fair.stamped(s.id) ? ' ✓' : ''}</button>`).join('')}</div>`;
  }

  // 世界地图 — illustrated fantasy map
  async _tab_map() { return this._map(); }

  // 个性化设置 — sub-navigation
  async _tab_settings() {
    const ctx = this.ctx, cfg = ctx.config.data, s = this.sub;
    const subs = [['me', '🎀 寿星信息'], ['party', '🎉 派对布置'], ['gfx', '💎 画质'], ['audio', '🎵 音乐音效'], ['ctrl', '🎮 操作'], ['data', '🗄️ 数据']];
    let h = '';
    if (s === 'me') {
      const f = (k, l, type = 'input') => type === 'input' ? `<label class="field">${l}<input id="cfg-${k}" value="${E(cfg[k])}"></label>` : `<label class="field">${l}<textarea id="cfg-${k}" rows="${type}">${E(cfg[k])}</textarea></label>`;
      h = `<div class="form">${f('name', '寿星的名字')}${f('title', '网站标题')}${f('date', '生日日期')}${f('age', '年龄（可留空）')}${f('welcome', '欢迎语')}${f('subtitle', '副标题')}
        ${f('cakeText', '蛋糕文字')}${f('cakeSubText', '蛋糕英文')}${f('fireworksText', '烟花文字')}${f('wishPrompt', '许愿提示', 2)}${f('finalText', '最后的祝福', 3)}${f('hiddenSurprise', '秘境中的秘密', 2)}
        <label class="field">祝福语（每行一句）<textarea id="cfg-blessings" rows="5">${E(cfg.blessings.join('\n'))}</textarea></label>
        <label class="field">亲友祝福（每行：名字|祝福）<textarea id="cfg-friends" rows="4">${E(cfg.friendsWishes.map(w => w.from + '|' + w.text).join('\n'))}</textarea></label>
        <label class="field">生日信件（每行：标题|内容，内容中用 \\n 换行）<textarea id="cfg-letters" rows="4">${E(cfg.letters.map(l => l.title + '|' + l.body.replaceAll('\n', '\\n')).join('\n'))}</textarea></label>
        <label class="field">回忆标题（每行一个）<textarea id="cfg-memory" rows="3">${E(cfg.memoryTitles.join('\n'))}</textarea></label>
        <label class="field">礼物内容（每行：类型|标题|内容）<textarea id="cfg-gifts" rows="5">${E(cfg.gifts.map(g => g.kind + '|' + g.title + '|' + g.text).join('\n'))}</textarea></label>
        <div class="row"><label class="field color">主题金色<input type="color" id="cfg-accent" value="${E(cfg.accent)}"></label><label class="field color">主题粉色<input type="color" id="cfg-accent2" value="${E(cfg.accent2)}"></label></div></div>
        <div class="row wrap"><button class="btn gold" data-act="cfg-save">💾 保存并应用</button><button class="btn" data-act="cfg-export">导出配置</button><label class="btn file">导入配置<input type="file" id="cfgImport" accept=".json,application/json"></label><button class="btn" data-act="cfg-reset">恢复默认</button></div>
        <p class="note">也可以通过项目根目录的 <code>public/birthday.config.json</code> 集中配置。</p>`;
    } else if (s === 'party') {
      h = `<h5>灯光与气球配色</h5><div class="themes party">${Object.entries(PARTY_THEMES).map(([k, p]) => `<button class="theme ${ctx.play.state.party === k ? 'on' : ''}" data-act="party" data-k="${k}" style="--a:rgb(${p.bulb.map(v => v * 255).join(',')});--b:#${p.balloons[0].toString(16).padStart(6, '0')}"><i></i><b>${p.label}</b></button>`).join('')}</div>
        <div class="row wrap"><button class="btn gold" data-act="romantic">🌙 一键浪漫灯光</button><button class="btn" data-act="event" data-id="balloons">🎈 放飞广场气球</button><button class="btn" data-act="event" data-id="festival">🌸 花之祭典</button></div>
        <h5>夜空</h5><div class="seg wrap">${THEMES.map(k => `<button class="${ctx.sky.mode === k ? 'on' : ''}" data-act="sky" data-mode="${k}">${MODES[k].label}</button>`).join('')}</div>
        <h5>花圃花色（在「生日花圃」种花时使用）</h5><div class="seg wrap">${ctx.play.flowerColors.map((c, i) => `<label class="dot"><input type="radio" name="plant" value="${i}" data-plant ${ctx.play.plantColor === i ? 'checked' : ''}><i style="background:#${c.toString(16).padStart(6, '0')}"></i></label>`).join('')}</div>
        <h5>蛋糕</h5><p class="lead">蜡烛颜色与装饰在「生日仪式 · 蛋糕工坊」中设置。</p>`;
    } else if (s === 'gfx') {
      const q = ctx.engine.qualityName;
      h = `<div class="presets">${Object.entries(ctx.engine.presets).map(([k, p]) => `<button class="preset ${q === k ? 'on' : ''}" aria-pressed="${q === k}" data-act="preset" data-q="${k}"><b>${p.label}</b><small>${p.desc}</small></button>`).join('')}</div>
        <label class="chk"><input type="checkbox" ${ctx.engine.q.bloom !== false ? 'checked' : ''} data-set="bloom"> 选择性辉光</label>
        <label class="chk"><input type="checkbox" ${ctx.engine.q.shadowSize > 0 ? 'checked' : ''} data-set="shadows"> 实时阴影</label>
        <label>渲染缩放 <output>${Math.round(ctx.engine.userScale * 100)}%</output><input type="range" min="0.6" max="1.25" step="0.05" value="${ctx.engine.userScale}" data-set="resScale"></label>
        <div class="row"><button class="btn" data-act="diag">📊 ${$('#diag').classList.contains('hidden') ? '显示' : '隐藏'}性能诊断面板（F3）</button></div>
        <h5>无障碍</h5>
        <label class="chk"><input type="checkbox" ${ctx.reduceMotion ? 'checked' : ''} data-set="reduceMotion"> 减少动态效果（镜头更平稳）</label>
        <label class="chk"><input type="checkbox" ${ctx.fireworks.flashScale < 1 ? 'checked' : ''} data-set="reduceFlash"> 降低闪光强度</label>
        <label>界面大小 <input type="range" min="0.8" max="1.3" step="0.05" value="${getComputedStyle(document.documentElement).getPropertyValue('--ui-scale') || 1}" data-set="uiScale"></label>
        <p class="note">当前：${ctx.engine.stats()}</p>`;
    } else if (s === 'audio') {
      const v = ctx.audio.vol, bgm = await Storage.get('media', 'bgm');
      h = `${[['master', '总音量'], ['music', '音乐'], ['ambience', '环境音'], ['sfx', '音效'], ['voice', '语音']].map(([k, l]) => `<label>${l} <input type="range" min="0" max="1" step="0.01" value="${v[k]}" data-vol="${k}"></label>`).join('')}
        <h5>曲目（全部为原创合成音乐）</h5><div class="seg wrap">${[['auto', '随区域自动'], ['explore', '星光钢琴'], ['romantic', '花园竖琴'], ['wish', '许愿之夜'], ['celebration', '生日快乐歌'], ['finale', '盛典交响'], ['secret', '秘境']].map(([k, l]) => `<button data-act="music" data-m="${k}">${l}</button>`).join('')}</div>
        <h5>自定义背景音乐</h5><label class="btn file">🎵 选择音乐文件<input type="file" id="bgmUpload" accept="audio/*"></label>${bgm ? `<span class="tag">${E(bgm.name)}</span><button class="x" data-act="bgm-del">移除</button>` : ''}
        <label class="chk"><input type="checkbox" ${v.mic ? 'checked' : ''} data-set="mic"> 麦克风吹蜡烛</label>`;
    } else if (s === 'ctrl') {
      const pl = ctx.player, st = pl.settings;
      h = `<div class="seg">${[['first', '第一人称'], ['third', '第三人称·星灵'], ['free', '自由镜头']].map(([v, l]) => `<button class="${pl.view === v ? 'on' : ''}" data-act="setview" data-v="${v}">${l}</button>`).join('')}</div>
        <label>鼠标灵敏度 <input type="range" min="0.3" max="2.5" step="0.05" value="${st.sens}" data-set="sens"></label>
        <label>移动速度 <input type="range" min="0.5" max="2" step="0.05" value="${st.speed}" data-set="speed"></label>
        <label>视野 FOV <input type="range" min="50" max="90" step="1" value="${ctx.baseFov}" data-set="fov"></label>
        <label class="chk"><input type="checkbox" ${st.invertY ? 'checked' : ''} data-set="invertY"> 反转 Y 轴</label>
        <label class="chk"><input type="checkbox" ${st.bob ? 'checked' : ''} data-set="bob"> 行走镜头轻微起伏</label>
        <label class="chk"><input type="checkbox" ${document.body.classList.contains('no-minimap') ? '' : 'checked'} data-set="minimap"> 显示小地图</label>
        <table class="keys"><tr><td>W A S D</td><td>移动</td><td>Shift</td><td>奔跑 / 飞行加速</td></tr><tr><td>鼠标</td><td>环顾（点击画面锁定）</td><td>空格</td><td>跳跃 / 上升</td></tr>
        <tr><td>E</td><td>互动 / 起身 / 下车</td><td>V</td><td>切换视角</td></tr><tr><td>Tab</td><td>控制中心</td><td>1–0</td><td>切换标签页</td></tr><tr><td>M</td><td>世界地图</td><td>P</td><td>拍照模式</td></tr>
        <tr><td>O</td><td>起飞 / 降落</td><td>C</td><td>飞行时下降</td></tr><tr><td>C</td><td>步行时电影漫游</td><td>H</td><td>隐藏界面</td></tr><tr><td>F3</td><td>性能诊断</td><td>Esc</td><td>关闭 / 释放鼠标</td></tr></table>
        <p class="note">手机上：左下摇杆移动，右侧滑动环顾，按钮跳跃与互动。</p>`;
    } else {
      h = `<p class="lead">照片、心愿、贺卡、语音与进度都只保存在本机浏览器中（IndexedDB / localStorage），不会上传。</p>
        <button class="btn danger" data-act="data-clear">清除本机所有数据</button>`;
    }
    return `<nav class="subnav">${subs.map(([k, n]) => `<button class="${s === k ? 'on' : ''}" data-sub="${k}">${n}</button>`).join('')}</nav>${h}`;
  }
  _saveConfig() {
    const g = id => $('#cfg-' + id)?.value ?? '';
    const lines = id => g(id).split('\n').map(s => s.trim()).filter(Boolean);
    const patch = {};
    for (const k of ['name', 'title', 'date', 'age', 'welcome', 'subtitle', 'cakeText', 'cakeSubText', 'fireworksText', 'wishPrompt', 'finalText', 'hiddenSurprise', 'accent', 'accent2']) patch[k] = g(k).trim();
    if (!patch.name) patch.name = DEFAULT_CONFIG.name;
    patch.blessings = lines('blessings'); if (!patch.blessings.length) patch.blessings = DEFAULT_CONFIG.blessings;
    patch.friendsWishes = lines('friends').map(l => { const [from, ...r] = l.split('|'); return { from: from.trim(), text: r.join('|').trim() || from.trim() }; });
    patch.letters = lines('letters').map(l => { const [title, ...r] = l.split('|'); return { title: title.trim(), body: r.join('|').replaceAll('\\n', '\n').trim() }; });
    if (!patch.letters.length) patch.letters = DEFAULT_CONFIG.letters;
    while (patch.letters.length < 3) patch.letters.push(DEFAULT_CONFIG.letters[patch.letters.length]);
    patch.memoryTitles = lines('memory'); if (!patch.memoryTitles.length) patch.memoryTitles = DEFAULT_CONFIG.memoryTitles;
    patch.gifts = lines('gifts').map(l => { const [kind, title, ...r] = l.split('|'); return { kind: (kind || 'star').trim(), title: (title || '礼物').trim(), text: r.join('|').trim() }; });
    while (patch.gifts.length < 12) patch.gifts.push(DEFAULT_CONFIG.gifts[patch.gifts.length]);
    this.ctx.config.set(patch);
    this.ctx.applyConfig();
    $('#crestName').textContent = `${patch.name} 的生日`;
    this.toast('🎀 个性化设置已保存并应用到整个王国');
  }
  /** Illustrated fantasy map: parchment, painted zone islands, winding golden roads, landmarks and collectibles. */
  _map() {
    const ctx = this.ctx, S = 0.84, cx = 300, cy = 300;
    const P = (x, z) => [cx + x / S, cy + z / S];
    const p = ctx.player.pos, [px, py] = P(p.x, p.z);
    const zones = ZONES.filter(z => !z.hidden), play = ctx.play;
    const wob = (x, y, r, seed) => { let d = ''; for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2, k = r * (1 + 0.08 * Math.sin(a * 3 + seed) + 0.05 * Math.sin(a * 7 + seed * 2)); d += (i ? 'L' : 'M') + (x + Math.cos(a) * k).toFixed(1) + ',' + (y + Math.sin(a) * k).toFixed(1); } return d + 'Z'; };
    return `${this.fairTickets()}<p class="lead">点击已解锁的区域即可传送。走进新区域会自动解锁。<span class="legend"><i style="background:#ffd27a"></i>钥匙 <i style="background:#ff9fc8"></i>集字 <i style="background:#c8a8ff"></i>宝箱</span></p>
      <svg viewBox="0 0 600 600" class="map fantasy">
        <defs>
          <radialGradient id="parch" cx="50%" cy="45%" r="65%"><stop offset="0" stop-color="#3a2f5e"/><stop offset=".7" stop-color="#211a40"/><stop offset="1" stop-color="#120e26"/></radialGradient>
          <filter id="rough"><feTurbulence baseFrequency=".04" numOctaves="3" seed="4"/><feDisplacementMap in="SourceGraphic" scale="6"/></filter>
          <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><line x1="0" y1="0" x2="0" y2="6" stroke="#e8c27a" stroke-opacity=".08" stroke-width="2"/></pattern>
        </defs>
        <rect width="600" height="600" rx="24" fill="url(#parch)"/>
        <circle cx="300" cy="300" r="282" fill="url(#hatch)" stroke="#e8c27a" stroke-opacity=".35" stroke-dasharray="2 6" filter="url(#rough)"/>
        ${[...Array(40)].map((_, i) => `<circle cx="${(i * 137) % 600}" cy="${(i * 89) % 600}" r="${(i % 3) * 0.6 + 0.5}" fill="#fff" opacity="${0.2 + (i % 5) * 0.1}"/>`).join('')}
        ${PATHS.map(([a, b, w]) => { const [x1, y1] = P(...a), [x2, y2] = P(...b); const mx = (x1 + x2) / 2 + (y2 - y1) * 0.06, my = (y1 + y2) / 2 - (x2 - x1) * 0.06; return `<path d="M${x1},${y1} Q${mx},${my} ${x2},${y2}" stroke="#f3d79a" stroke-opacity=".55" stroke-width="${w * 0.7}" fill="none" stroke-linecap="round"/><path d="M${x1},${y1} Q${mx},${my} ${x2},${y2}" stroke="#7a5a2a" stroke-opacity=".6" stroke-width="1" stroke-dasharray="3 5" fill="none"/>`; }).join('')}
        <circle cx="${cx}" cy="${cy}" r="${53 / S}" fill="none" stroke="#f3d79a" stroke-opacity=".55" stroke-width="7"/>
        <path d="M${cx},${cy + 160} L${cx},${cy + 48}" stroke="#ffcf7a" stroke-width="3" stroke-dasharray="1 5" stroke-linecap="round"/>
        ${zones.map((z, i) => { const [x, y] = P(z.x, z.z); const u = ctx.progress.isUnlocked(z.id); const r = (z.id === 'plaza' ? 48 : z.r * 0.75) / S; const col = ZONE_ART[z.id] || '#fff'; return `<g class="mz ${u ? 'u' : ''}" data-tp="${u ? z.id : ''}"><path d="${wob(x, y, r, i)}" fill="${col}" fill-opacity="${u ? 0.22 : 0.06}" stroke="${col}" stroke-opacity="${u ? 0.8 : 0.25}" stroke-width="1.5"/><text x="${x}" y="${y + 7}" text-anchor="middle" font-size="${z.id === 'plaza' ? 30 : 22}">${z.icon}</text><text x="${x}" y="${y + r + 15}" text-anchor="middle" class="lbl">${u ? z.name : '？？？'}</text></g>`; }).join('')}
        ${play.keys.filter(k => !k.got).map(k => { const [x, y] = P(k.p.x, k.p.z); return `<circle cx="${x}" cy="${y}" r="3.5" fill="#ffd27a"><title>金色钥匙</title></circle>`; }).join('')}
        ${play.letters.filter(k => !k.got).map(k => { const [x, y] = P(k.p.x, k.p.z); return `<circle cx="${x}" cy="${y}" r="3.5" fill="#ff9fc8"><title>集字</title></circle>`; }).join('')}
        ${play.chests.filter(k => !k.open).map(k => { const [x, y] = P(k.p.x, k.p.z); return `<rect x="${x - 4}" y="${y - 4}" width="8" height="8" rx="2" fill="#c8a8ff"><title>宝箱</title></rect>`; }).join('')}
        <g transform="translate(${px},${py}) rotate(${-ctx.player.yaw * 180 / Math.PI})"><circle r="12" fill="#ffd98a" fill-opacity=".18"/><path d="M0,-10 L7,7 L0,3 L-7,7Z" fill="#ffd98a" stroke="#fff"/></g>
        <g transform="translate(548,60)" class="compass"><circle r="26" fill="none" stroke="#e8c27a" stroke-opacity=".6"/><path d="M0,-24 L5,0 L0,24 L-5,0Z" fill="#e8c27a" fill-opacity=".7"/><text y="-30" text-anchor="middle" font-size="12" fill="#e8c27a">N</text></g>
        <text x="300" y="584" text-anchor="middle" class="map-title">✦ ${E(ctx.config.data.name)} 的生日王国 ✦</text>
      </svg>
      <div class="row"><label class="chk"><input type="checkbox" ${Progress.get('unlockAll', false) ? 'checked' : ''} data-act="unlock-all"> 解锁全部传送点</label>
      ${ctx.progress.realmUnlocked() ? '<button class="btn gold" data-act="realm">✨ 前往星辰秘境</button>' : '<span class="note">✨ 星辰秘境：收集 8 颗记忆之星或完成烟花盛典后开启</span>'}</div>`;
  }

  teleport(id) {
    const z = zoneById(id); if (!z) return;
    if (!this.ctx.progress.isUnlocked(id)) { this.toast('这里还没有解锁，先走过去看看吧'); return; }
    if (this.ctx.ceremony.running) return;
    this.togglePanel(false);
    const [x, zz] = z.spawn;
    const yaw = id === 'thrill' ? -Math.PI/2 : Math.atan2(-(z.x - x), -(z.z - zz));
    this.fade(1, 350, '#0a0820').then(() => {
      if (this.ctx.secrets.inRealm) { this.ctx.secrets.inRealm = false; this.ctx.secrets.realm.visible = false; }
      this.ctx.player.teleport(new THREE.Vector3(x, 0, zz), id === 'plaza' ? 0 : yaw);
      if (id === 'concert' || id === 'thrill') this.ctx.player.pitch = .21;
      this.ctx.audio.sfx('magic');
      this.fade(0, 600, '#0a0820');
    });
  }
  gotoViewpoint(i) {
    const v = VIEWPOINTS[i], ctx = this.ctx;
    if (!ctx.photoMode.active) this.enterPhoto();
    const pl = ctx.player;
    pl.setView('free');
    pl.freePos.set(...v.pos); ctx.camera.position.set(...v.pos);
    ctx.camera.lookAt(new THREE.Vector3(...v.look)); pl.syncFromCamera();
  }

  // ------------------------------------------------------------------ photo panel
  renderPhotoPanel() {
    const o = this.ctx.photoMode.opts;
    const el = $('#photoPanel'); el.classList.remove('hidden');
    el.innerHTML = `<h4>📷 拍照模式</h4>
      <label>视野 <output>${o.fov}</output><input type="range" min="20" max="100" value="${o.fov}" data-ph="fov"></label>
      <label>曝光 <output>${o.exposure}</output><input type="range" min="0.5" max="1.8" step="0.05" value="${o.exposure}" data-ph="exposure"></label>
      <label>滤镜<select data-ph="filter">${Object.entries(FILTERS).map(([k, f]) => `<option value="${k}" ${o.filter === k ? 'selected' : ''}>${f.label}</option>`).join('')}</select></label>
      <label class="chk"><input type="checkbox" ${o.dof ? 'checked' : ''} data-ph="dof"> 人像景深</label>
      <label>对焦距离 <output>${o.focus}</output><input type="range" min="2" max="120" value="${o.focus}" data-ph="focus"></label>
      <label>文字<input data-ph="overlay" value="${E(o.overlay)}" placeholder="例如：生日快乐 · ${E(this.ctx.config.data.name)}"></label>
      <label>文字位置<select data-ph="overlayPos"><option value="bottom">底部</option><option value="top" ${o.overlayPos === 'top' ? 'selected' : ''}>顶部</option></select></label>
      <label>相框<select data-ph="frame">${Object.entries(FRAMES).map(([k, n]) => `<option value="${k}" ${o.frame === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label>分辨率倍数<select data-ph="scale">${[1, 2, 3].map(s => `<option value="${s}" ${+o.scale === s ? 'selected' : ''}>${s}×</option>`).join('')}</select></label>
      <div class="seg wrap">${VIEWPOINTS.map((p, i) => `<button data-act="vp" data-i="${i}">${p.icon || ''} ${p.name}</button>`).join('')}</div>
      <label class="chk"><input type="checkbox" data-act="guides" ${document.body.classList.contains('guides') ? 'checked' : ''}> 三分构图辅助线</label>
      <div class="row"><button class="btn gold" data-act="photo-cap">📸 拍摄 (Q)</button><button class="btn" data-act="photo-exit">退出</button></div>
      <small class="note">WASD/鼠标移动镜头 · 空格上升 · C 下降</small>`;
    if (!this._pmHook) { this._pmHook = true; this.ctx.bus.on('photomode', on => { if (!on) el.classList.add('hidden'); document.body.classList.toggle('photo-mode', !!on); }); }
    document.body.classList.add('photo-mode');
  }

  // ------------------------------------------------------------------ modals
  modal(html, cls = '') {
    const m = $('#modal'), c = $('#modalCard');
    c.className = 'modal-card ' + cls;
    c.innerHTML = `<button class="close" data-act="closeModal">✕</button>` + html;
    m.classList.remove('hidden');
    this.modalOpen = true;
    document.exitPointerLock?.();
    requestAnimationFrame(() => m.classList.add('show'));
  }
  closeModal(internal) {
    if (!this.modalOpen) return;
    if (!internal && this._wishCb) { const cb = this._wishCb; this._wishCb = null; cb(null); }
    if (this.slideTimer) { clearInterval(this.slideTimer); this.slideTimer = null; this._slideRes?.(); }
    this.pianoOpen = false;
    const m = $('#modal'); m.classList.remove('show'); m.classList.add('hidden');
    this.modalOpen = false;
  }
  showMessage(title, text) { this.modal(`<h2>${E(title)}</h2><p class="msg">${E(text).replaceAll('\n', '<br>')}</p><button class="btn gold" data-act="closeModal">好的</button>`, 'msg-card'); }
  showLetter(l) { if (!l) return; this.modal(`<div class="letter"><h2>${E(l.title)}</h2><p>${E(l.body).replaceAll('\n', '<br>')}</p><div class="sign">— 永远爱你的人</div></div><button class="btn gold" data-act="closeModal">收好这封信</button>`, 'letter-card'); this.ctx.audio.sfx('chime'); this.ctx.progress.discover('letter-' + l.title); }
  showGift(g, i) {
    const icons = { letter: '💌', flower: '🌹', star: '⭐', blessing: '🕊️', photo: '🖼️', heart: '💖', achievement: '🏆', magic: '🪄' };
    const it = g.kind === 'photo' ? this.ctx.gallery.items?.[i % (this.ctx.gallery.items.length || 1)] : null;
    const img = it ? `<img class="gift-photo" src="${it.texture.userData?.url || it.texture.image?.toDataURL?.() || ''}" alt="">` : '';
    this.modal(`<div class="gift-reveal"><div class="gi">${icons[g.kind] || '🎁'}</div><small>第 ${i + 1} 份礼物</small><h2>${E(g.title)}</h2>${img}<p>${E(g.text)}</p></div><button class="btn gold" data-act="closeModal">收下礼物</button>`, 'gift-card');
  }
  openWish(source, prompt, cb) {
    this._wishCb = cb || null;
    const ceremony = source === 'ceremony';
    this.modal(`<h2>${ceremony ? '🕯️ 许下生日心愿' : '🏮 写下心愿'}</h2><p class="lead">${E(prompt || '写下你的心愿，它会化作一盏许愿灯，升上夜空成为一颗星。')}</p>
      <textarea id="wishInput" rows="4" maxlength="200" placeholder="我希望……（中文或英文都可以）"></textarea>
      <p class="note">🔒 心愿只保存在这台设备上，不会公开显示。</p>
      <div class="row"><button class="btn gold" data-act="wish-ok">${ceremony ? '许下愿望' : '放飞许愿灯'}</button><button class="btn" data-act="wish-silent">${ceremony ? '在心里默默许愿' : '默默许愿'}</button>${ceremony ? '' : '<button class="btn" data-act="wish-cancel">取消</button>'}</div>`, 'wish-card');
    setTimeout(() => $('#wishInput')?.focus(), 100);
  }
  lightbox(items, i) {
    this._lbItems = items; this._lbI = i;
    this._lb(0);
  }
  _lb(d) {
    const items = this._lbItems; if (!items?.length) return;
    this._lbI = (this._lbI + d + items.length) % items.length;
    const it = items[this._lbI];
    const src = it.texture.userData?.url || it.texture.image?.toDataURL?.();
    this.modal(`<div class="lightbox"><img src="${src}" alt=""><div class="cap"><b>${E(it.caption)}</b><small>${E(it.date || '')}</small></div>
      <button class="nav l" data-act="lb-prev">‹</button><button class="nav r" data-act="lb-next">›</button></div>`, 'lb-card');
  }
  slideshow({ ending = false } = {}) {
    const items = this.ctx.gallery.items || [];
    const bl = this.ctx.config.data.blessings;
    let i = 0;
    this.modal(`<div class="slides"><div class="slide" id="slide"></div><div class="slide-text" id="slideText"></div></div>`, 'slide-card');
    const show = () => {
      if (i >= items.length) {
        clearInterval(this.slideTimer); this.slideTimer = null;
        const cfg = this.ctx.config.data;
        $('#slideText').innerHTML = `<h1>${E(cfg.name)}，生日快乐</h1><p>${E(cfg.finalText)}</p>
          <div class="row"><button class="btn gold" data-act="slide-end" data-v="explore">返回自由探索</button><button class="btn" data-act="slide-end" data-v="replay">重新播放仪式</button><button class="btn" data-act="slide-end" data-v="secrets">继续寻找惊喜</button></div>`;
        $('#slide').style.opacity = 0.25;
        return;
      }
      const it = items[i];
      const src = it.texture.userData?.url || it.texture.image?.toDataURL?.();
      const s = $('#slide'); if (!s) return;
      s.innerHTML = `<img src="${src}" class="kb${i % 2}" alt="">`;
      $('#slideText').innerHTML = `<h3>${E(it.caption)}</h3><p>${E(bl[i % bl.length])}</p>`;
      i++;
    };
    show();
    this.slideTimer = setInterval(show, 4200);
    this.ctx.progress.activity('timeline');
    return new Promise(res => (this._slideRes = res));
  }
  _endSlides(v) {
    this.closeModal();
    if (v === 'replay') setTimeout(() => this.ctx.ceremony.full(), 400);
    if (v === 'secrets') this.openTab('activities');
  }
  openPiano() {
    this.pianoOpen = true;
    this.modal(`<h2>🎹 三角钢琴</h2><p class="lead">点击琴键或使用键盘 A S D F G H J K L（黑键 W E T Y U O P）</p>
      <div class="piano">${PIANO_KEYS.map(([k, m]) => `<button class="${[1, 3, 6, 8, 10].includes(m % 12) ? 'blk' : 'wht'}" data-note="${m}"><small>${k}</small></button>`).join('')}</div>
      <div class="row"><button class="btn gold" data-act="piano-hb">▶ 自动演奏《生日快乐》</button></div>`, 'piano-card');
    document.querySelectorAll('.piano button').forEach(b => b.addEventListener('pointerdown', () => this._note(+b.dataset.note, b)));
    this.ctx.progress.activity('piano');
  }
  _note(m, b) { this.ctx.audio.sfx('piano', { note: m }); b = b || document.querySelector(`.piano [data-note="${m}"]`); if (b) { b.classList.add('down'); setTimeout(() => b.classList.remove('down'), 180); } }
  _pianoKey(e) { const k = PIANO_KEYS.find(([key]) => ('Key' + key === e.code) || (key === ';' && e.code === 'Semicolon') || (key === "'" && e.code === 'Quote')); if (k && !e.repeat) this._note(k[1]); }
  async _playHB() {
    const HB = [[60, .75], [60, .25], [62, 1], [60, 1], [65, 1], [64, 2], [60, .75], [60, .25], [62, 1], [60, 1], [67, 1], [65, 2], [60, .75], [60, .25], [72, 1], [69, 1], [65, 1], [64, 1], [62, 1], [70, .75], [70, .25], [69, 1], [65, 1], [67, 1], [65, 3]];
    for (const [m, d] of HB) { if (!this.pianoOpen) return; const key = PIANO_KEYS.find(k => k[1] === m) ? m : m; this._note(key); await sleep(d * 520); }
  }
  openConstellation() {
    this.constel = Progress.get('constellation', null) || { points: [], edges: [] };
    this.modal(`<h2>🔭 创作专属星座</h2><p class="lead">点击放置星星；按住一颗星拖到另一颗星上即可连线。保存后，它会出现在星愿圣所上方的夜空中。</p>
      <canvas id="constCanvas" width="640" height="420"></canvas>
      <div class="row"><button class="btn gold" data-act="const-save">保存到星空</button><button class="btn" data-act="const-clear">清空</button></div>`, 'const-card');
    const cv = $('#constCanvas');
    let drag = null;
    const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
    const hit = ([x, y]) => this.constel.points.findIndex(([a, b]) => Math.hypot((a - x) * 640, (b - y) * 420) < 14);
    cv.addEventListener('pointerdown', e => { const p = at(e); const h = hit(p); if (h >= 0) drag = { from: h, p }; else { this.constel.points.push(p); this.ctx.audio.sfx('click'); } this._drawConst(drag); });
    cv.addEventListener('pointermove', e => { if (drag) { drag.p = at(e); this._drawConst(drag); } });
    cv.addEventListener('pointerup', e => { if (drag) { const h = hit(at(e)); if (h >= 0 && h !== drag.from) { this.constel.edges.push([drag.from, h]); this.ctx.audio.sfx('chime'); } drag = null; this._drawConst(); } });
    this._drawConst();
  }
  _drawConst(drag) {
    const cv = $('#constCanvas'); if (!cv) return;
    const g = cv.getContext('2d'), W = cv.width, H = cv.height;
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#060a24'); gr.addColorStop(1, '#1a1848');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,255,255,${((i * 37) % 10) / 20})`; g.fillRect((i * 97) % W, (i * 57) % H, 1.2, 1.2); }
    g.strokeStyle = 'rgba(200,216,255,0.75)'; g.lineWidth = 1.5;
    for (const [a, b] of this.constel.edges) { const A = this.constel.points[a], B = this.constel.points[b]; g.beginPath(); g.moveTo(A[0] * W, A[1] * H); g.lineTo(B[0] * W, B[1] * H); g.stroke(); }
    if (drag) { const A = this.constel.points[drag.from]; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(A[0] * W, A[1] * H); g.lineTo(drag.p[0] * W, drag.p[1] * H); g.stroke(); g.setLineDash([]); }
    for (const [x, y] of this.constel.points) { const rg = g.createRadialGradient(x * W, y * H, 0, x * W, y * H, 12); rg.addColorStop(0, 'rgba(255,245,220,1)'); rg.addColorStop(1, 'rgba(255,220,160,0)'); g.fillStyle = rg; g.beginPath(); g.arc(x * W, y * H, 12, 0, Math.PI * 2); g.fill(); }
  }
}
