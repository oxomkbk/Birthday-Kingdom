// Dynamic surprise events: while the birthday person explores, the world occasionally does something
// wonderful on its own — a meteor shower, a balloon release, a glowing gift that appears nearby, a moonlit
// letter drifting down, a lantern procession, a constellation over the cake… Every event can also be summoned
// from the 生日世界 tab. Events never block anything and are never needed for the main celebration.
import * as THREE from 'three';
import { glowSprite, giftBox } from '../world/props.js';
import { rr, rng, TAU, FONT_CALLI } from '../utils/util.js';
import { Progress } from '../core/Storage.js';

export const EVENTS = {
  meteor: ['🌠', '流星雨', '抬头看，整片夜空下起了流星雨'],
  festival: ['🌸', '花之祭典', '花瓣从天而降，花园里的花一起盛开'],
  migration: ['🦋', '蝴蝶迁徙', '成群的蝴蝶正从你的头顶飞过'],
  balloons: ['🎈', '气球放飞', '广场上的气球一起飞向星空'],
  secretFireworks: ['🎆', '神秘烟花', '远处不知是谁，为你放起了烟花'],
  glowingGift: ['🎁', '发光的礼物', '附近出现了一份闪闪发光的神秘礼物'],
  moonLetter: ['✉️', '月光信笺', '一封被月光托着的信，正缓缓落向你'],
  fountain: ['⛲', '喷泉表演', '音乐喷泉开始了一场即兴表演'],
  lanternParade: ['🏮', '天灯游行', '一列天灯从盛典之门缓缓升起'],
  constellation: ['✨', '蛋糕上空的星座', '星星在蛋糕上空连成了一颗心'],
  music: ['🎻', '星光音乐会', '王国的乐手们为你奏响了生日之歌'],
  panorama: ['🌄', '观景台开放', '星语之丘的观景台亮起来了，去看看整个王国吧'],
};

export class Events {
  constructor(ctx) {
    this.ctx = ctx;
    this.timer = 32 + rng() * 15;
    this.enabled = Progress.get('eventsOn', true);
    this.active = [];
    this.seen = Progress.get('eventsSeen', []);
    this.order = Object.keys(EVENTS);
  }
  setEnabled(v) { this.enabled = v; Progress.set('eventsOn', v); }
  trigger(id) {
    const ctx = this.ctx, E = EVENTS[id]; if (!E) return;
    const pl = ctx.player.pos.clone();
    const ahead = d => { const f = new THREE.Vector3(); ctx.camera.getWorldDirection(f); f.y = 0; return f.normalize().multiplyScalar(d); };
    ctx.ui.eventBanner ? ctx.ui.eventBanner(E[0], E[1], E[2]) : ctx.ui.toast(`${E[0]} ${E[1]} · ${E[2]}`, 4200);
    if (!this.seen.includes(id)) { this.seen.push(id); Progress.set('eventsSeen', this.seen); }
    ctx.progress.activity('event');
    switch (id) {
      case 'meteor': for (let i = 0; i < 18; i++) setTimeout(() => ctx.sky.triggerShootingStar(), i * 380 + rng() * 300); ctx.audio.sfx('star'); break;
      case 'festival': ctx.confetti.rain(pl, 26, 420, pl.y + 22); ctx.garden?.bloom?.(); ctx.audio.sfx('bloom'); break;
      case 'migration': ctx.play?.butterflySwarm(pl, 2); ctx.audio.sfx('magic'); break;
      case 'balloons': for (let i = 0; i < 8; i++) ctx.plaza?.releaseBalloons?.(i); ctx.audio.sfx('pop'); break;
      case 'secretFireworks': ctx.fireworks.salvo(10, pl.clone().add(ahead(120)).setY(0)); break;
      case 'glowingGift': this._gift(pl.clone().add(ahead(7))); break;
      case 'moonLetter': this._letter(pl.clone().add(ahead(5))); break;
      case 'fountain': ctx.play?.setFountain({ pattern: ['wave', 'spiral', 'pulse', 'rainbow'][Math.floor(rng() * 4)] }); break;
      case 'lanternParade': this._parade(); break;
      case 'constellation': this._heart(); break;
      case 'music': ctx.audio.setMusic('celebration'); this.musicDuration=32; break;
      case 'panorama': { const top = new THREE.Vector3(112, 0, 110); const g = glowSprite(0xffd890, 30, 0.6); g.position.set(top.x, 14, top.z); ctx.scene.add(g); this.active.push({ obj: g, life: 60 }); break; }
    }
  }
  _gift(p) {
    const ctx = this.ctx;
    p.y = ctx.physics.groundAt(p.x, p.z, 50);
    const g = giftBox(0.9, 0.8, 0.9, 0xf7c6d6, 0xf2cc88);
    g.position.copy(p); ctx.scene.add(g);
    const glow = glowSprite(0xffd0f0, 4, 0.8); glow.position.copy(p).setY(p.y + 0.6); ctx.scene.add(glow);
    const ev = { obj: g, glow, life: 120, spin: true };
    this.active.push(ev);
    ev.item = ctx.interact.add({ pos: p.clone().setY(p.y + 0.6), radius: 2.6, label: '打开这份发光的礼物', icon: '🎁', enabled: () => !ev.done, action: () => {
      ev.done = true; ev.life = 0.01;
      ctx.magic.burst(p.clone().setY(p.y + 0.8), 200, { speed: 5, color: [[1, 0.8, 0.9], [1, 0.9, 0.5]], life: 1.6, size: 0.2, up: 3 });
      const id = ctx.play?.nextGift('fawn');
      if (id) ctx.play.give(id); else ctx.ui.showMessage('🎁 一份小小的心意', '你已经收集了所有礼物——那这一份，就是整个王国的拥抱。');
    } });
  }
  _letter(p) {
    const ctx = this.ctx;
    const g = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.55), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.5, 1.35), side: THREE.DoubleSide }));
    const y0 = ctx.physics.groundAt(p.x, p.z, 50);
    g.position.set(p.x, y0 + 14, p.z); ctx.scene.add(g);
    const glow = glowSprite(0xb8c8ff, 3, 0.7); ctx.scene.add(glow);
    const ev = { obj: g, glow, life: 150, fall: y0 + 1.4 };
    this.active.push(ev);
    ctx.interact.add({ pos: new THREE.Vector3(p.x, y0 + 1.4, p.z), radius: 2.6, label: '读一读月光信笺', icon: '✉️', enabled: () => !ev.done && g.position.y < y0 + 3, action: () => {
      ev.done = true; ev.life = 0.01;
      const L = ctx.config.data.letters; ctx.ui.showLetter(L[Math.floor(rng() * L.length)]);
    } });
  }
  _parade() {
    const ctx = this.ctx;
    for (let i = 0; i < 12; i++) setTimeout(() => ctx.lanterns.release(new THREE.Vector3(0, 0, 150 - i * 9), 6, 4, { stagger: 0.5 }), i * 600);
    ctx.audio.sfx('lantern');
  }
  _heart() {
    const ctx = this.ctx;
    const pts = [];
    for (let i = 0; i < 60; i++) { const t = i / 60 * TAU; pts.push(new THREE.Vector3(16 * Math.pow(Math.sin(t), 3), 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t), 0).multiplyScalar(0.9)); }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.PointsMaterial({ color: new THREE.Color(1.8, 1.6, 2.2), size: 0.9, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
    const star = new THREE.Points(geo, mat);
    const line = new THREE.LineLoop(geo, new THREE.LineBasicMaterial({ color: new THREE.Color(0.9, 0.8, 1.4), transparent: true, opacity: 0 }));
    const g = new THREE.Group(); g.add(star, line); g.position.set(0, 52, 0);
    ctx.scene.add(g);
    this.active.push({ obj: g, life: 40, fadeMats: [mat, line.material], face: true });
    ctx.audio.sfx('secret');
  }
  update(dt, t) {
    const ctx = this.ctx;
    for (let i = this.active.length - 1; i >= 0; i--) {
      const e = this.active[i];
      e.life -= dt;
      if (e.spin && e.obj) { e.obj.rotation.y += dt; if (e.glow) e.glow.material.opacity = 0.5 + 0.3 * Math.sin(t * 3); }
      if (e.fall != null) { e.obj.position.y = Math.max(e.fall, e.obj.position.y - dt * 1.4); e.obj.rotation.set(Math.sin(t * 1.3) * 0.5, t * 0.6, Math.cos(t) * 0.3); e.glow.position.copy(e.obj.position); }
      if (e.fadeMats) { const a = Math.min(1, (40 - e.life) / 3, e.life / 4); e.fadeMats[0].opacity = a; e.fadeMats[1].opacity = a * 0.5; e.obj.quaternion.copy(ctx.camera.quaternion); }
      if (e.life <= 0) { ctx.scene.remove(e.obj); if (e.glow) ctx.scene.remove(e.glow); this.active.splice(i, 1); }
    }
    if(this.musicDuration>0 && (this.musicDuration-=dt)<=0 && !ctx.audio.ceremonyLock && ctx.audio.musicMode==='celebration' && ctx.progress.zone?.id!=='concert')
      ctx.audio.setZone(ctx.progress.zone?.ambience || 'party');
    if (!this.enabled || !ctx.started || ctx.ceremony?.running || ctx.play?.game || ctx.games?.active || ctx.ui.modalOpen || ctx.photoMode?.active ||
        ctx.app.introRunning || !ctx.atmo.get('ambientEvents') || ctx.reduceMotion || ctx.atmo.get('reduceMotion') || ctx.atmo.get('reduceFlash')) return;
    if(ctx.transport?.riding?.vehicle.kind==='train'){
      this.trainTime=(this.trainTime||0)+dt;
      if(this.trainTime>=6&&!this.surprise){
        this.surprise=true;
        ctx.ui.eventBanner('🚂','生日特别列车','下一站，愿你的每一个心愿都成真');
        ctx.audio.sfx('magic');
        ctx.ambientShow.celebrate();
        ctx.progress.activity('birthdayTrain');
        ctx.lanterns.release(ctx.player.pos.clone().add(new THREE.Vector3(0,4,0)),26,8,{stagger:3.3});
      }
      return;
    }
    this.surprise=false;this.trainTime=0;
    this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = 38 + rng() * 17;
      // prefer events not seen yet, then anything
      const allowed = this.order.filter(k => (k!=='secretFireworks'||ctx.ambientShow.on) && (k!=='music'||ctx.progress.zone?.id!=='concert'));
      const fresh = allowed.filter(k => !this.seen.includes(k));
      const pool = fresh.length ? fresh : allowed;
      this.trigger(pool[Math.floor(rng() * pool.length)]);
    }
  }
}
