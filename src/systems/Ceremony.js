// Birthday Ceremony Manager: the cinematic six-chapter journey + individually callable steps.
import * as THREE from 'three';
import { setLampLevel } from '../world/materials.js';
import { sleep, easeInOutCubic, rr, TAU } from '../utils/util.js';
import { TYPES } from './Fireworks.js';

const CAKE_VIEW = new THREE.Vector3(0, 6.5, 40);
const CAKE_LOOK = new THREE.Vector3(0, 12, 0);

export class Ceremony {
  constructor(ctx) {
    this.ctx = ctx;
    this.running = false;
    this.abort = false;
    this.lamp = 1;
    // golden wave ring
    this.waveU = { uR: { value: 0 }, uA: { value: 0 } };
    const m = new THREE.ShaderMaterial({
      uniforms: this.waveU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `varying vec3 vP; uniform float uR,uA; void main(){ float r = length(vP.xy); float d = abs(r-uR); float a = exp(-d*d*0.08)*uA + exp(-d*d*2.0)*uA; if(r>uR+8.0) discard; gl_FragColor = vec4(vec3(1.0,0.78,0.4)*a*1.4,1.0); }`,
    });
    this.wave = new THREE.Mesh(new THREE.CircleGeometry(260, 128), m);
    this.wave.rotation.x = -Math.PI / 2; this.wave.position.y = 0.3; this.wave.visible = false;
    ctx.scene.add(this.wave);
    this.candleHook = ctx.interact.add({ pos: new THREE.Vector3(0, 2, 21), radius: 6, label: () => this.cakeLabel(), icon: '🎂', action: () => this.cakeAction(), enabled: () => !this.running });
  }
  cakeLabel() {
    const cake = this.ctx.cake;
    if (cake.litCount === 0 && !this.blown) return '点亮生日蜡烛';
    if (cake.litCount > 0) return '许愿并吹灭蜡烛';
    if (!cake.cutDone) return '切生日蛋糕';
    return '开启烟花盛典';
  }
  cakeAction() {
    const cake = this.ctx.cake;
    if (cake.litCount === 0 && !this.blown) return this.run(() => this.stepLight());
    if (cake.litCount > 0) return this.run(async () => { await this.stepWish(); await this.stepBlow(); });
    if (!cake.cutDone) return this.run(() => this.stepCut());
    return this.run(() => this.stepFinale());
  }
  async run(fn) {
    if (this.running) return;
    this.running = true; this.abort = false;
    const { player, ui, audio } = this.ctx;
    player.lock(true);
    audio.ceremonyLock = true;
    ui.ceremonyMode(true);
    try { await fn(); } catch (e) { if (e !== 'abort') console.error(e); }
    this.ctx.director.cancel();
    ui.ceremonyMode(false);
    ui.overlay(null);
    // return control
    const cam = this.ctx.camera;
    if (!this.ctx.secrets.inRealm) {
      const p = cam.position.clone();
      const back = new THREE.Vector3(p.x, 0, p.z);
      if (Math.hypot(back.x, back.z) < 23) back.set(0, 0, 30);
      player.pos.copy(back); player.pos.y = this.ctx.physics.groundAt(back.x, back.z, 50);
      player.syncFromCamera();
      if (player.pitch > 0.4) player.pitch = 0.2;
    }
    player.lock(false);
    if (player.view === 'free') player.freePos.copy(cam.position);
    audio.ceremonyLock = false;
    audio.setZone(this.ctx.progress.zone?.ambience || 'party');
    this.running = false;
  }
  skip() { this.abort = true; this.ctx.director.cancel(); this._blowResolve?.(); this._wishResolve?.(null); }
  check() { if (this.abort) throw 'abort'; }
  async wait(ms) { const end = performance.now() + ms; while (performance.now() < end) { this.check(); await sleep(Math.min(100, end - performance.now())); } this.check(); }
  fadeLamps(to, dur = 2) {
    const from = this.lamp, t0 = performance.now();
    return new Promise(res => { const step = () => { const k = Math.min(1, (performance.now() - t0) / (dur * 1000)); this.lamp = from + (to - from) * easeInOutCubic(k); setLampLevel(this.lamp * (this.ctx.lampBoost ?? 1)); k < 1 ? requestAnimationFrame(step) : res(); }; step(); });
  }
  spots(mul) { this.ctx.cake.spots.forEach((s, i) => (s.intensity = this.ctx.cake.baseSpot[i] * mul)); }

  beat(n, name, sub) { this.ctx.ui.showChapter(`第 ${n} 幕 · ${name}`, sub); }
  tween(dur, f) { const t0 = performance.now(); return new Promise(res => { const step = () => { if (this.abort) return res(); const k = Math.min(1, (performance.now() - t0) / (dur * 1000)); f(easeInOutCubic(k)); k < 1 ? requestAnimationFrame(step) : res(); }; step(); }); }
  // ---------------- Beats 1–3: nightfall, the lighting overture, first lanterns
  async stepPrelude() {
    const { director, ui, audio, sky, lanterns, groundUniforms: gu } = this.ctx;
    this.prevSky = sky.mode;
    this.beat(1, '夜幕降临', '王国缓缓沉入星夜');
    audio.setMusic('wish');
    sky.setMode('galaxy', 6);
    this.fadeLamps(0.08, 4); this.spots(0.25);
    if (gu) gu.uAve.value = 0;
    await director.flyTo(new THREE.Vector3(0, 9, 176), new THREE.Vector3(0, 6, 120), 3.5); this.check();
    await this.wait(1800);
    this.beat(2, '灯光序曲', '金色大道一盏一盏为你亮起');
    audio.sfx('magic');
    director.path([new THREE.Vector3(0, 9, 176), new THREE.Vector3(0, 6, 120), new THREE.Vector3(0, 5, 70), CAKE_VIEW], [new THREE.Vector3(0, 6, 120), new THREE.Vector3(0, 5, 60), new THREE.Vector3(0, 9, 10), CAKE_LOOK], 9);
    await this.tween(6.5, k => { if (gu) gu.uAve.value = k; });
    this.fadeLamps(0.5, 3);
    this.check();
    this.beat(3, '天灯升起', '第一批天灯，带着祝福飞向夜空');
    lanterns.release(new THREE.Vector3(0, 0, 30), 36, 26, { stagger: 4 });
    audio.sfx('lantern');
    await this.wait(3200);
  }
  // ---------------- Beats 5 & 7: the birthday music begins, a personal message
  async stepMessage() {
    const { director, ui, audio, config } = this.ctx;
    this.beat(7, '专属寄语', '写给今天的你');
    director.orbit(new THREE.Vector3(0, 0, 0), 34, 10, 0.2, 0.7, 11, 14);
    ui.overlay({ big: config.fmt(config.data.subtitle || '一座只为你而存在的生日王国'), small: config.fmt(config.data.welcome) });
    await this.wait(5200);
    ui.overlay(null);
  }
  // ---------------- Chapter 3: The birthday wish
  async stepLight() {
    const { director, cake, ui, audio, sky } = this.ctx;
    this.beat(4, '点亮蜡烛', '八十八支蜡烛，一支接一支为你点亮');
    audio.setMusic('wish');
    if (!this.inFull) sky.setMode(this.ctx.atmo?.get('sky') || 'celebration', 5);
    this.fadeLamps(0.45, 3); this.spots(1.25);
    await director.flyTo(CAKE_VIEW, CAKE_LOOK, 4); this.check();
    await director.flyTo(new THREE.Vector3(0, 13, 24), new THREE.Vector3(0, 11, 0), 3); this.check();
    director.orbit(new THREE.Vector3(0, 0, 0), 26, 15, 0.0, 0.9, 9, 12);
    await cake.lightCandles(audio);
    this.ctx.progress.activity('candles');
    await this.wait(1200);
    this.beat(5, '生日乐章', '生日快乐歌轻轻响起');
    audio.setMusic('celebration');
    this.beat(6, '镜头揭幕', '这座蛋糕，只为你一个人而做');
    await director.flyTo(new THREE.Vector3(40, 32, 40), new THREE.Vector3(0, 15, 0), 4); this.check();
    director.orbit(new THREE.Vector3(0, 0, 0), 56.6, 32, Math.PI / 4, Math.PI * 0.62, 7, 15);
    await this.wait(6500);
    await director.flyTo(CAKE_VIEW, CAKE_LOOK, 3);
  }
  async stepWish() {
    const { director, ui, audio, cake, config } = this.ctx;
    if (cake.litCount === 0) await this.stepLight();
    this.check();
    this.beat(8, '许下心愿', '闭上眼睛之前，先想好那个愿望');
    audio.setMusic('wish');
    this.fadeLamps(0.4, 2); this.spots(1.3);
    await director.flyTo(new THREE.Vector3(0, 4.5, 31), new THREE.Vector3(0, 9, 0), 3); this.check();
    const wish = await new Promise(res => { this._wishResolve = res; ui.openWish('ceremony', config.fmt(config.data.wishPrompt), res); });
    this._wishResolve = null; this.check();
    if (wish) await this.ctx.wishes.add(wish, { silent: true });
    this.ctx.progress.activity('wish');
    // close your eyes
    await ui.fade(0.92, 1500, '#05030c');
    ui.overlay({ big: '闭上眼睛……', small: '在心里，认真地许下这个愿望' });
    audio.sfx('wish');
    await this.wait(3800);
    ui.overlay(null);
    await ui.fade(0, 1500, '#05030c');
    this.ctx.progress.unlock('wishMaker');
  }
  // ---------------- Chapter 4: Happy birthday
  async stepBlow() {
    const { director, ui, audio, cake } = this.ctx;
    if (cake.litCount === 0) await this.stepLight();
    this.beat(9, '吹灭蜡烛', '准备好了吗？');
    await director.flyTo(new THREE.Vector3(0, 7, 30), new THREE.Vector3(0, 10, 0), 2); this.check();
    for (const n of ['3', '2', '1']) { ui.overlay({ count: n }); audio.sfx('beep'); await this.wait(1000); }
    ui.overlay({ big: '吹灭蜡烛吧！', small: audio.vol.mic ? '对着麦克风轻轻一吹，或点击下方按钮' : '点击下方按钮，或按空格键', blow: true });
    let stopMic = null;
    await new Promise(async res => {
      this._blowResolve = res;
      ui.onBlow = res;
      if (audio.vol.mic) stopMic = await audio.listenForBlow(res);
      const key = e => { if (e.code === 'Space') { removeEventListener('keydown', key); res(); } };
      addEventListener('keydown', key);
      this._blowKey = key;
    });
    removeEventListener('keydown', this._blowKey); stopMic?.();
    ui.onBlow = null; this.check();
    ui.overlay(null);
    await cake.blowOut(audio);
    this.blown = true;
    this.ctx.progress.activity('blow');
    await this.wait(700);
    await this.celebrate();
  }
  async celebrate() {
    const { ui, audio, sky, confetti, director, magic, config } = this.ctx;
    audio.sfx('go');
    audio.setMusic('celebration');
    this.beat(10, '金色涟漪', '一道金光，从蛋糕出发，掠过整个王国');
    // golden wave of light
    this.wave.visible = true;
    const t0 = performance.now();
    const waveAnim = () => new Promise(res => { const step = () => { const k = Math.min(1, (performance.now() - t0) / 4500); this.waveU.uR.value = 15 + easeInOutCubic(k) * 240; this.waveU.uA.value = (1 - k) * 1.2; this.lamp = 0.4 + Math.min(1, k * 1.6) * 1.2 - Math.max(0, k - 0.6) * 0.5; setLampLevel(this.lamp * (this.ctx.lampBoost ?? 1)); k < 1 ? requestAnimationFrame(step) : (this.wave.visible = false, res()); }; step(); });
    const wa = waveAnim();
    magic.burst(new THREE.Vector3(0, 22, 0), 500, { speed: 22, color: [[1, 0.82, 0.4], [1, 0.95, 0.7], [1, 0.6, 0.8]], life: 3, size: 0.4, drag: 1, grav: 0.25 });
    confetti.burst(new THREE.Vector3(0, 20, 0), 900, { speed: 18, up: 10, spread: 1.4 });
    confetti.rain(new THREE.Vector3(0, 0, 20), 40, 700, 22);
    sky.setMode('dreamaurora', 6);
    ui.overlay({ big: `生日快乐，${config.data.name}！`, small: config.data.welcome, celebrate: true });
    // beat 11: everything blooms — flowers, fountains, balloons, butterflies
    setTimeout(() => {
      if (this.abort) return;
      this.beat(11, '万物绽放', '花开、喷泉起舞、气球飞向星空');
      const { garden, plaza, play } = this.ctx;
      garden?.bloom?.();
      play?.setFountain?.({ pattern: 'fireworks', intensity: 1.3 });
      for (let i = 0; i < 8; i++) plaza?.releaseBalloons?.(i);
      play?.butterflySwarm?.(new THREE.Vector3(0, 0, 20), 1);
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; magic.burst(new THREE.Vector3(Math.sin(a) * 50, 1.5, Math.cos(a) * 50), 30, { speed: 3, color: [[1, 0.6, 0.8], [1, 0.95, 0.95], [0.85, 0.7, 1]], life: 2, size: 0.25, up: 3 }); }
    }, 2600);
    this.spots(1.0);
    director.orbit(new THREE.Vector3(0, 0, 0), 46, 18, 0, Math.PI * 0.5, 12, 10);
    await wa; this.check();
    await this.wait(3500);
    ui.overlay(null);
    this.fadeLamps(1, 2);
  }
  async stepCut() {
    const { director, cake, ui, audio, confetti } = this.ctx;
    if (cake.cutDone) return;
    ui.showChapter('甜蜜时刻', '切下这一刀，分享所有的幸福');
    await director.flyTo(new THREE.Vector3(14, 12, 34), new THREE.Vector3(0, 5, 10), 3); this.check();
    await cake.cut(audio); this.check();
    confetti.burst(new THREE.Vector3(0, 8, 15), 300, { speed: 8, up: 7 });
    ui.toast('🍰 蛋糕切好啦，第一块永远属于你');
    this.ctx.progress.activity('cut');
    await this.wait(1800);
  }
  // ---------------- Chapter 5: A sky full of blessings
  async stepFinale() {
    const { director, ui, audio, sky, fireworks: fw, lanterns, config, gallery } = this.ctx;
    this.beat(12, '烟花盛典', '整个王国，都在为你庆祝');
    sky.setMode('grandfireworks', 4);
    this.fadeLamps(0.3, 4); this.spots(1.7);
    audio.setMusic('finale');
    const view = new THREE.Vector3(0, 16, 72), look = new THREE.Vector3(0, 40, -60);
    await director.flyTo(view, look, 4); this.check();
    for (const n of ['5', '4', '3', '2', '1']) { ui.overlay({ count: n }); audio.sfx('beep'); await this.wait(900); }
    ui.overlay(null); audio.sfx('go');
    const back = z => new THREE.Vector3(0, 0, z);
    // wave A: golden willows in a line
    for (let i = 0; i < 7; i++) fw.launch('willow', new THREE.Vector3(-60 + i * 20, 0, -90), new THREE.Vector3(-60 + i * 20, 72, -90), { fuse: 1.6 });
    await this.wait(2600);
    // wave B: alternating chrysanthemum & multi-layer
    for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1; fw.launch(i % 3 ? 'chrysanthemum' : 'multi', new THREE.Vector3(s * rr(20, 70), 0, rr(-120, -70)), null); await this.wait(420); }
    await this.wait(900);
    // the name in golden particles
    this.beat(13, '名字闪耀', '你的名字，被写进今晚的星空');
    const textCenter = new THREE.Vector3(0, 78, -95);
    await fw.skyText(config.data.name, { center: textCenter, width: Math.min(120, 30 + Array.from(config.data.name).length * 18), color: [1, 0.8, 0.42], hold: 5.5, font: '"Ma Shan Zheng","Noto Serif SC","Kaiti SC",serif', weight: 400, from: new THREE.Vector3(0, 30, -60) });
    this.check();
    for (let i = 0; i < 4; i++) { fw.launch(['heart', 'star'][i % 2], new THREE.Vector3(i < 2 ? -70 : 70, 0, -80), new THREE.Vector3(i < 2 ? -62 : 62, 64 + i * 3, -80)); await this.wait(300); }
    await this.wait(5200);
    // camera tour while romance & champagne bloom
    director.path(
      [view, new THREE.Vector3(40, 26, 40), new THREE.Vector3(60, 30, -20), new THREE.Vector3(20, 22, 60), view],
      [look, new THREE.Vector3(0, 14, 0), new THREE.Vector3(0, 30, -120), new THREE.Vector3(-100, 10, 0), look], 16);
    for (let i = 0; i < 12; i++) { fw.launch(['romance', 'champagne', 'ring', 'palm'][i % 4], new THREE.Vector3(rr(-90, 90), 0, rr(-130, -40)), null); await this.wait(650); }
    await this.wait(3000);
    await director.flyTo(view, look, 2.5); this.check();
    // 生日快乐 — large and clearly readable
    this.beat(14, '生日快乐', '');
    await fw.skyText(config.data.fireworksText || '生日快乐', { center: new THREE.Vector3(0, 74, -80), width: 115, color: [1, 0.74, 0.84], hold: 7, font: '"Ma Shan Zheng","Noto Serif SC","Kaiti SC",serif', weight: 400, from: new THREE.Vector3(0, 30, -70) });
    this.check();
    await this.wait(3000);
    // grand synchronized finale
    for (let k = 0; k < 4; k++) {
      for (let i = 0; i < 9; i++) fw.launch(TYPES[(i + k) % TYPES.length], new THREE.Vector3(-80 + i * 20, 0, -100 + (k % 2) * 25), new THREE.Vector3(-80 + i * 20, 60 + (i % 3) * 8, -100 + (k % 2) * 25), { fuse: 1.5 });
      await this.wait(1300);
    }
    await this.wait(2600);
    // beat 15: thousands of lanterns rise over the whole kingdom
    this.beat(15, '万盏天灯', '成千上万盏天灯，带着所有人的祝福升起');
    sky.setMode('lanternsky', 6);
    const L = [[0, 0, 0, 260, 70], [-128, 0, 6, 160, 45], [132, 0, 6, 160, 45], [-104, 0, 100, 120, 30], [0, 0, -128, 110, 35], [0, 0, 128, 120, 35], [106, 0, 104, 100, 35]];
    for (const [x, y, z, n, r] of L) lanterns.release(new THREE.Vector3(x, y, z), n, r, { stagger: 8 });
    audio.sfx('lantern');
    director.path([view, new THREE.Vector3(0, 30, 90), new THREE.Vector3(-70, 45, 40), new THREE.Vector3(0, 55, -40)], [look, new THREE.Vector3(0, 40, 0), new THREE.Vector3(0, 50, 0), new THREE.Vector3(0, 70, 60)], 14);
    await this.wait(13000);
    this.ctx.progress.activity('finale');
    this.ctx.progress.unlock('grandFinale');
    this.ctx.progress.checkUnlocks();
    // beat 16: the final blessing beneath the stars
    this.beat(16, '最后的祝福', '');
    ui.overlay({ big: config.data.fireworksText || '生日快乐', small: config.fmt(config.data.finalText), blessing: true });
    director.orbit(new THREE.Vector3(0, 0, 0), 70, 24, 0, 0.6, 14, 20);
    await this.wait(9000);
    ui.overlay(null);
  }
  // ---------------- Chapter 6: An unforgettable memory
  async stepMemories() {
    const { ui, sky } = this.ctx;
    this.beat(17, '回忆相册', '把今晚，珍藏一辈子');
    sky.setMode(this.prevSky && !['night', 'aurora', 'fireworks', 'galaxy', 'lanternsky', 'grandfireworks'].includes(this.prevSky) ? this.prevSky : (this.ctx.atmo?.get('sky') || 'celebration'), 6);
    this.fadeLamps(1, 3); this.spots(1);
    await ui.slideshow({ ending: true });
  }
  async full() {
    await this.run(async () => {
      const cake = this.ctx.cake;
      if (cake.cutDone) cake.resetCut();
      if (cake.litCount) await cake.blowOut();
      this.blown = false;
      this.inFull = true;
      try {
        await this.stepPrelude(); await this.stepLight(); await this.stepMessage(); await this.stepWish(); await this.stepBlow();
        await this.stepCut(); await this.stepFinale(); await this.stepMemories();
      } finally {
        this.inFull = false;
        if (this.ctx.groundUniforms) this.ctx.groundUniforms.uAve.value = 1;
        if (this.abort) { this.fadeLamps(1, 1.5); this.spots(1); this.ctx.sky.setMode(this.prevSky || 'celebration', 3); }
      }
    });
  }
}
