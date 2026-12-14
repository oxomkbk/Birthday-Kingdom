// Hidden surprises: 12 collectible memory stars (each reveals part of a secret message), hidden blessing
// stones, the Starlight Hill viewpoint, and the floating Secret Starlit Realm.
import * as THREE from 'three';
import { materials } from './materials.js';
import { mat4, instanced, mesh, merged, glowSprite, textPlane, roseGeometry, bench, blossomTree, column } from './props.js';
import { gpuMotes } from '../systems/Particles.js';
import { hillHeight } from './zones.js';
import { canvasTexture, rng, rr, TAU, FONT_SERIF, FONT_CALLI, ensureFont, sleep } from '../utils/util.js';
import { Progress } from '../core/Storage.js';
import { tex } from '../utils/textures.js';
import { GAL } from './Gallery.js';
import { SANC } from './Sanctuary.js';

export const REALM = new THREE.Vector3(0, 120, -300);

export class Secrets {
  constructor(ctx) {
    this.ctx = ctx;
    const M = materials();
    const g = this.group = new THREE.Group(); g.name = 'secrets';
    ctx.scene.add(g);
    const galBehind = new THREE.Vector3(0, 0, -18.5).applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(-GAL.x, -GAL.z)).add(GAL);
    this.starDefs = [
      { p: [0, 12.6, -31.8], hint: '水镜花环北侧，金色灯柱的星星旁' },
      { p: [15, 1.2, 140], hint: '盛典之门外的喷泉旁' },
      { p: [-146, 1.2, 6], hint: '浪漫花园的凉亭里' },
      { p: [-148, 1.2, -13], hint: '瀑布的背后' },
      { p: [122, 1.6, -11], hint: '旋转木马的平台边' },
      { p: [127, 1.2, 41], hint: '游乐园摊位的后面' },
      { p: [0, 1.2, -144.9], hint: '寿星宝座的后方' },
      { p: [20, 1.2, -155], hint: '一间秘密的房间' },
      { p: [galBehind.x, 1.2, galBehind.z], hint: '回忆画廊的背后' },
      { p: [100, 1.7, -81.5], hint: '礼物亭的角落' },
      { p: [SANC.x + 1.8, 2.0, SANC.z + 1.2], hint: '许愿树下' },
      { p: [112, hillHeight(112, 110) + 1.3, 110], hint: '星语之丘的山顶' },
    ];
    const got = Progress.get('stars', []);
    this.stars = this.starDefs.map((d, i) => {
      const grp = new THREE.Group(); grp.position.set(...d.p);
      const s = new THREE.Mesh(ctx.cake.starGeo, new THREE.MeshPhysicalMaterial({ color: 0xffe9a8, emissive: 0xffc24a, emissiveIntensity: 2.2, metalness: 0.6, roughness: 0.2 }));
      s.scale.setScalar(0.55); grp.add(s);
      grp.add(glowSprite(0xffd890, 2.6, 0.75));
      g.add(grp);
      const st = { i, grp, mesh: s, got: got.includes(i), def: d };
      grp.visible = !st.got;
      return st;
    });
    // hidden blessing stones
    const cfg = ctx.config.data;
    this.stones = [
      [-120, -24], [-140, 30], [-108, 32], [-155, -2], [104, 120], [88, -110], [-66, 60], [30, 75],
    ].map(([x, z], i) => {
      const grp = new THREE.Group(); grp.position.set(x, hillHeight(x, z), z);
      grp.add(mesh(new THREE.DodecahedronGeometry(0.45, 0), new THREE.MeshPhysicalMaterial({ color: 0xcfc4ff, roughness: 0.15, emissive: 0x7a6aff, emissiveIntensity: 0.6, iridescence: 1 }), 0, 0.35, 0));
      grp.add((s => (s.position.set(0, 0.5, 0), s))(glowSprite(0xb8a8ff, 1.8, 0.5)));
      g.add(grp);
      ctx.interact.add({ pos: grp.position.clone().setY(grp.position.y + 0.8), radius: 2.4, label: '这里藏着一句祝福', icon: '💎', action: () => this.readStone(i) });
      return grp;
    });

    this._hill();
    this._realm();
  }
  fragments() {
    const chars = Array.from(this.ctx.config.data.finalText);
    const n = this.stars.length, out = [];
    for (let i = 0; i < n; i++) out.push(chars.slice(Math.floor(i * chars.length / n), Math.floor((i + 1) * chars.length / n)).join(''));
    return out;
  }
  revealedText() {
    const f = this.fragments();
    return f.map((s, i) => (this.stars[i].got ? s : '✦'.repeat(Math.max(1, Array.from(s).length)))).join('');
  }
  get count() { return this.stars.filter(s => s.got).length; }
  readStone(i) {
    const b = this.ctx.config.data.blessings;
    this.ctx.ui.showMessage('藏在石头里的祝福', b[i % b.length]);
    this.ctx.audio.sfx('magic');
    this.ctx.progress.discover('stone' + i);
  }
  collect(st) {
    st.got = true;
    const got = Progress.get('stars', []); if (!got.includes(st.i)) got.push(st.i); Progress.set('stars', got);
    this.ctx.magic.burst(st.grp.position, 150, { speed: 5, color: [[1, 0.9, 0.5], [1, 1, 1], [1, 0.7, 0.85]], life: 1.8, size: 0.2, up: 2 });
    this.ctx.audio.sfx('star');
    const frag = this.fragments()[st.i];
    this.ctx.ui.toast(`⭐ 收集到记忆之星 ${this.count}/12 ·「${frag}」`, 4200);
    this.ctx.bus.emit('stars', this.count);
    this.ctx.progress.checkUnlocks();
    const t0 = performance.now();
    const step = () => { const k = (performance.now() - t0) / 800; st.grp.scale.setScalar(Math.max(0.001, 1 + k * 0.8) * (1 - Math.min(1, k))); st.grp.position.y += 0.03; if (k < 1) requestAnimationFrame(step); else st.grp.visible = false; };
    step();
  }

  _hill() {
    const M = materials();
    const top = new THREE.Vector3(112, hillHeight(112, 110), 110);
    const b = bench(); b.position.set(top.x - 2.2, top.y - 0.05, top.z - 3); b.rotation.y = Math.atan2(-top.x, -top.z); this.group.add(b);
    this.ctx.interact.add({ pos: b.position.clone().setY(top.y + 1), radius: 2.5, label: '坐在山顶看整个王国', icon: '🌄', action: () => { this.ctx.player.sit(b.position.clone().setY(top.y + 0.45), b.rotation.y); this.ctx.progress.discover('viewpoint'); } });
    const trees = [], cards = [];
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * TAU + 0.4, r = rr(12, 22);
      const x = top.x + Math.cos(a) * r, z = top.z + Math.sin(a) * r;
      const t = blossomTree(200 + i, rr(5, 7));
      const m = mat4(x, hillHeight(x, z) - 0.2, z, rng() * TAU);
      trees.push([t.trunk, m]);
      t.cards.forEach(c => { const v = c.p.clone().applyMatrix4(m); cards.push(mat4(v.x, v.y, v.z, c.r.y, c.s, c.r.x, c.r.z)); });
      this.ctx.physics.circle(x, z, 0.4);
    }
    this.group.add(new THREE.Mesh(merged(trees), M.bark));
    this.group.add(instanced(new THREE.PlaneGeometry(1.3, 1.3), new THREE.MeshStandardMaterial({ map: tex.blossom(), alphaTest: 0.4, side: THREE.DoubleSide, emissive: 0x3a1a28, emissiveIntensity: 0.6 }), cards));
    const fl = [], fc = [];
    for (let i = 0; i < 400; i++) { const a = rng() * TAU, r = Math.sqrt(rng()) * 34; const x = top.x + Math.cos(a) * r, z = top.z + Math.sin(a) * r; fl.push(mat4(x, hillHeight(x, z) + 0.15, z, rng() * TAU, rr(0.3, 0.5))); fc.push(new THREE.Color([0xffffff, 0xffd0e0, 0xd8c8ff, 0xfff0b0][i % 4])); }
    this.group.add(instanced(roseGeometry(1), M.roseWhite, fl, { colors: fc }));
    this.group.add(gpuMotes({ count: 220, center: top.clone(), radius: 30, height: 5, y0: 0.5, color: 0xd8ff8a, size: 0.12, mode: 'firefly' }));
    this.hillMotes = this.group.children[this.group.children.length - 1];
    const sign = textPlane('星语之丘 · 最美观景点', 5, 0.7, { font: FONT_SERIF, size: 100, color: '#fff2d6', glow: 'rgba(200,170,255,1)', intensity: 1.3, double: true });
    sign.position.set(top.x + 3, top.y + 2.3, top.z - 2); sign.rotation.y = Math.atan2(-top.x, -top.z); this.group.add(sign);
    this.group.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 8), M.gold, top.x + 3, top.y + 1.1, top.z - 2));
  }

  _realm() {
    const M = materials();
    const R = REALM;
    const g = this.realm = new THREE.Group(); g.name = 'realm'; g.visible = false;
    this.group.add(g);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(16, 96).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x302c6c, roughness: 0.05, metalness: 0.3, clearcoat: 1, iridescence: 0.6, emissive: 0x1a1050 }));
    floor.position.copy(R); g.add(floor);
    const under = new THREE.Mesh(new THREE.ConeGeometry(16, 22, 48, 1, true), new THREE.MeshPhysicalMaterial({ color: 0x6a5aa8, roughness: 0.3, emissive: 0x2a1a60, side: THREE.DoubleSide }));
    under.rotation.x = Math.PI; under.position.set(R.x, R.y - 11, R.z); g.add(under);
    g.add(mesh(new THREE.TorusGeometry(16, 0.15, 8, 128).rotateX(Math.PI / 2), M.emissiveGold, R.x, R.y + 0.05, R.z));
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; const c = column(5, 0.3); c.position.set(R.x + Math.sin(a) * 14.5, R.y, R.z + Math.cos(a) * 14.5); g.add(c); }
    this.ctx.physics.surface((x, z) => (Math.hypot(x - R.x, z - R.z) < 16 ? R.y : null), [R.x - 17, R.z - 17, R.x + 17, R.z + 17]);
    this.ctx.physics.ring(R.x, R.z, 0, 15.3, R.y - 2, R.y + 3);
    // personal star dome
    const N = 2500, pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { const v = new THREE.Vector3(rr(-1, 1), rr(-0.2, 1), rr(-1, 1)).normalize().multiplyScalar(rr(40, 60)); pos.set([R.x + v.x, R.y + v.y, R.z + v.z], i * 3); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.add(new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.5, color: 0xfff0d0, map: tex.glow(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
    g.add(gpuMotes({ count: 400, center: R.clone(), radius: 15, height: 12, y0: 0, color: 0xffd8a0, size: 0.14, mode: 'rise' }));
    this.realmMotes = g.children[g.children.length - 1];
    // final message monument
    this.msg = new THREE.Mesh(new THREE.PlaneGeometry(22, 8), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    this.msg.position.set(R.x, R.y + 8, R.z - 10); g.add(this.msg);
    this.photoRing = new THREE.Group(); this.photoRing.position.set(R.x, R.y + 3.2, R.z); g.add(this.photoRing);
    const heart = new THREE.Mesh(this.ctx.cake.starGeo, M.emissiveGold); heart.scale.setScalar(2); heart.position.set(R.x, R.y + 3, R.z); g.add(heart); this.realmStar = heart;
    // return portal
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.12, 12, 64), M.emissiveGold); ring.position.set(R.x, R.y + 1.8, R.z + 12); g.add(ring);
    g.add((s => (s.position.set(R.x, R.y + 1.8, R.z + 12), s))(glowSprite(0xc8b8ff, 4, 0.7)));
    this.ctx.interact.add({ pos: new THREE.Vector3(R.x, R.y + 1.5, R.z + 11), radius: 3, label: '返回生日王国', icon: '🌙', action: () => this.exit(), enabled: () => this.inRealm });
    this.ctx.interact.add({ pos: new THREE.Vector3(R.x, R.y + 1.5, R.z), radius: 3.5, label: '聆听最后的秘密', icon: '💫', action: () => this.ctx.ui.showMessage('星辰秘境的秘密', this.ctx.config.data.hiddenSurprise), enabled: () => this.inRealm });
  }
  async drawRealm() {
    const cfg = this.ctx.config.data;
    await ensureFont(cfg.finalText + cfg.name + '生日快乐');
    const t = canvasTexture(2200, 800, (c, w, h) => {
      c.textAlign = 'center'; c.shadowColor = 'rgba(255,190,120,0.9)'; c.shadowBlur = 30;
      c.fillStyle = '#ffe8b8'; c.font = `400 140px ${FONT_CALLI}`; c.fillText(`${cfg.name}，生日快乐`, w / 2, 170);
      c.shadowBlur = 16; c.font = `400 58px ${FONT_SERIF}`; c.fillStyle = '#fff6e6';
      const chars = Array.from(cfg.finalText); let line = '', y = 320;
      for (const ch of chars) { if (c.measureText(line + ch).width > w * 0.86) { c.fillText(line, w / 2, y); line = ''; y += 86; } line += ch; }
      c.fillText(line, w / 2, y);
    });
    this.msg.material.map?.dispose(); this.msg.material.map = t; this.msg.material.needsUpdate = true;
    // photos
    this.photoRing.clear();
    const items = this.ctx.gallery.items || [];
    items.slice(0, 8).forEach((it, i) => {
      const a = i / Math.min(8, items.length) * TAU;
      let w = 3.2, hh = w / (it.aspect || 0.75); if (hh > 3.6) { hh = 3.6; w = hh * (it.aspect || 0.75); }
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), new THREE.MeshBasicMaterial({ map: it.texture, side: THREE.DoubleSide, toneMapped: false }));
      m.position.set(Math.sin(a) * 9, 0, Math.cos(a) * 9); m.rotation.y = a + Math.PI;
      this.photoRing.add(m);
    });
  }
  async enter() {
    const ui = this.ctx.ui;
    await ui.fade(1, 900, '#fff8ea');
    this.realm.visible = true; this.inRealm = true;
    await this.drawRealm();
    this.ctx.player.teleport(new THREE.Vector3(REALM.x, REALM.y, REALM.z + 9), 0);
    this.ctx.audio.setMusic('secret');
    this.ctx.progress.discover('realm');
    this.ctx.progress.unlock('realm');
    await ui.fade(0, 1400, '#fff8ea');
    ui.showChapter('星辰秘境', '只属于你的，最后的惊喜');
    this.ctx.lanterns.release(REALM.clone().setY(REALM.y - 4), 60, 18);
  }
  async exit() {
    await this.ctx.ui.fade(1, 700, '#fff8ea');
    this.inRealm = false; this.realm.visible = false;
    this.ctx.player.teleport(SANC.clone().add(new THREE.Vector3(10, 0, -10)).setY(0.8), Math.PI * 0.75);
    this.ctx.audio.setMusic('explore');
    await this.ctx.ui.fade(0, 900, '#fff8ea');
  }
  update(dt, t, scale) {
    const p = this.ctx.player.pos;
    for (const st of this.stars) {
      if (st.got) continue;
      st.mesh.rotation.y = t * 1.6; st.mesh.position.y = Math.sin(t * 2 + st.i) * 0.12;
      if (p.distanceToSquared(st.grp.position) < 1.6 * 1.6 + 1.2) this.collect(st);
    }
    this.stones.forEach((s, i) => (s.children[0].rotation.y = t * 0.5 + i));
    this.hillMotes.userData.update(t, scale);
    if (this.inRealm) {
      this.realmMotes.userData.update(t, scale);
      this.photoRing.rotation.y = t * 0.08;
      this.realmStar.rotation.y = t * 0.7;
      if (p.y < REALM.y - 20) this.ctx.player.teleport(new THREE.Vector3(REALM.x, REALM.y, REALM.z + 9), 0);
    }
  }
}
