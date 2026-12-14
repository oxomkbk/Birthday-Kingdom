// Magical Gift Pavilion: twelve interactive presents with satisfying unwrapping animations.
import * as THREE from 'three';
import { materials } from './materials.js';
import { mat4, instanced, mesh, merged, column, giftBox, textPlane, glowSprite, roseGeometry, buildStringLights, stringLightCurve } from './props.js';
import { rng, rr, TAU, FONT_SERIF, easeOutBack, easeInOutCubic, clamp } from '../utils/util.js';
import { Progress } from '../core/Storage.js';

export const GIFT_C = new THREE.Vector3(100, 0, -92);

function heartGeo() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.5); s.bezierCurveTo(-0.6, -0.05, -0.65, 0.45, -0.3, 0.5); s.bezierCurveTo(-0.1, 0.52, 0, 0.35, 0, 0.25);
  s.bezierCurveTo(0, 0.35, 0.1, 0.52, 0.3, 0.5); s.bezierCurveTo(0.65, 0.45, 0.6, -0.05, 0, -0.5);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 4 });
  g.center(); return g;
}

export class Gifts {
  constructor(ctx) {
    this.ctx = ctx;
    const M = materials();
    const { physics } = ctx;
    const g = this.group = new THREE.Group(); g.name = 'gifts';
    g.position.copy(GIFT_C); ctx.scene.add(g);
    // pavilion
    g.add(mesh(new THREE.CylinderGeometry(13, 13.4, 0.5, 64), M.marble, 0, 0.25, 0, { receive: true }));
    physics.surface((x, z) => (Math.hypot(x - GIFT_C.x, z - GIFT_C.z) < 13 ? 0.5 : null), [GIFT_C.x - 14, GIFT_C.z - 14, GIFT_C.x + 14, GIFT_C.z + 14]);
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * TAU;
      const c = column(7.5, 0.4, M.woodWhite); c.position.set(Math.sin(a) * 12, 0.5, Math.cos(a) * 12); g.add(c);
      physics.circle(GIFT_C.x + Math.sin(a) * 12, GIFT_C.z + Math.cos(a) * 12, 0.6);
    }
    g.add(mesh(new THREE.TorusGeometry(12, 0.35, 10, 96).rotateX(Math.PI / 2), M.gold, 0, 8.7, 0));
    // lattice dome
    const ribs = [];
    for (let i = 0; i < 20; i++) {
      const a = i / 20 * TAU;
      const pts = []; for (let k = 0; k <= 16; k++) { const t = k / 16 * Math.PI / 2; pts.push(new THREE.Vector3(Math.sin(a) * Math.cos(t) * 12, 8.7 + Math.sin(t) * 7, Math.cos(a) * Math.cos(t) * 12)); }
      ribs.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.09, 6), null]);
    }
    for (let k = 1; k < 5; k++) { const t = k / 5 * Math.PI / 2; ribs.push([new THREE.TorusGeometry(12 * Math.cos(t), 0.07, 6, 80).rotateX(Math.PI / 2), mat4(0, 8.7 + Math.sin(t) * 7, 0)]); }
    g.add(new THREE.Mesh(merged(ribs), M.gold));
    const domeGlass = new THREE.Mesh(new THREE.SphereGeometry(12, 48, 16, 0, TAU, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xffd8e8, transparent: true, opacity: 0.12, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false, emissive: 0x402030 }));
    domeGlass.scale.y = 7 / 12; domeGlass.position.y = 8.7; g.add(domeGlass);
    const topStar = new THREE.Mesh(ctx.cake.starGeo, M.emissiveGold); topStar.scale.setScalar(2.2); topStar.position.y = 16.6; g.add(topStar); this.topStar = topStar;
    const curves = [];
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; curves.push(stringLightCurve(new THREE.Vector3(0, 14.5, 0), new THREE.Vector3(Math.sin(a) * 11.8, 8.4, Math.cos(a) * 11.8), 1.0)); }
    g.add(buildStringLights(curves, { spacing: 0.45, mat: M.bulbPink }));
    const title = textPlane('魔法礼物亭', 7, 1.3, { font: FONT_SERIF, size: 140, color: '#fff2d6', glow: 'rgba(255,160,200,1)', intensity: 1.6, double: true });
    title.position.set(0, 10.2, 0); title.rotation.y = Math.atan2(-GIFT_C.x, -GIFT_C.z); g.add(title);
    const l = new THREE.PointLight(0xffc8e0, 80, 30, 1.6); l.position.set(0, 7, 0); g.add(l);
    // central tiered display
    for (const [r, y, h] of [[4.2, 0.5, 0.5], [3.0, 1.0, 0.5], [1.8, 1.5, 0.5]]) {
      g.add(mesh(new THREE.CylinderGeometry(r, r + 0.1, h, 48), M.marble, 0, y + h / 2, 0, { receive: true }));
      g.add(mesh(new THREE.TorusGeometry(r + 0.05, 0.05, 6, 64).rotateX(Math.PI / 2), M.emissiveGold, 0, y + h, 0));
    }
    physics.circle(GIFT_C.x, GIFT_C.z, 4.3, -10, 2.5);
    // gifts
    const palette = [[0xf7c3d4, 0xf0c983], [0xffffff, 0xf59ab8], [0xd7c8ff, 0xffffff], [0xf6dca8, 0xd8203e], [0x9fc8ff, 0xf0c983], [0xffe2ec, 0xc9a2ff]];
    const spots = [];
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5; spots.push([Math.sin(a) * 0.9, 2.0, Math.cos(a) * 0.9, 1.1]); }
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.2; spots.push([Math.sin(a) * 7.6, 0.5, Math.cos(a) * 7.6, rr(1.2, 1.9)]); }
    this.gifts = [];
    const opened = Progress.get('giftsOpened', []);
    spots.forEach(([x, y, z, s], i) => {
      const [c, r] = palette[i % palette.length];
      const gb = giftBox(s * rr(0.85, 1.15), s, s * rr(0.85, 1.15), c, r);
      gb.position.set(x, y, z); gb.rotation.y = rng() * TAU;
      g.add(gb);
      const wp = gb.getWorldPosition(new THREE.Vector3());
      const gift = { i, box: gb, world: wp, opened: false, t: 0, reveal: null, size: s };
      this.gifts.push(gift);
      if (y < 1) physics.circle(wp.x, wp.z, s * 0.75, -10, 2);
      ctx.interact.add({ pos: wp.clone().setY(wp.y + s), radius: i < 3 ? 5.5 : 3.2, label: () => (gift.opened ? '再看一次礼物' : '打开神秘礼物'), icon: '🎁', action: () => this.open(i) });
      if (opened.includes(i)) this._setOpened(gift, true);
    });
    this.heart = heartGeo();
  }
  _revealMesh(kind) {
    const M = materials();
    const map = {
      star: () => new THREE.Mesh(this.ctx.cake.starGeo, M.emissiveGold),
      heart: () => new THREE.Mesh(this.heart, new THREE.MeshPhysicalMaterial({ color: 0xff6a9a, emissive: 0xff2a6a, emissiveIntensity: 0.8, roughness: 0.2, clearcoat: 1 })),
      flower: () => { const m = new THREE.Mesh(roseGeometry(), new THREE.MeshPhysicalMaterial({ color: 0xff8fb3, emissive: 0xff4a8a, emissiveIntensity: 0.4, sheen: 1, side: THREE.DoubleSide })); m.scale.setScalar(1.6); return m; },
      letter: () => { const gg = new THREE.Group(); gg.add(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.6, 0.04), new THREE.MeshStandardMaterial({ color: 0xfff4e0, emissive: 0x403020 }))); const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 16).rotateX(Math.PI / 2), M.strawberry); seal.position.z = 0.03; gg.add(seal); return gg; },
      photo: () => new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.7), new THREE.MeshBasicMaterial({ map: this.ctx.gallery?.items?.[0]?.texture || null, side: THREE.DoubleSide })),
      magic: () => new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 1), M.crystal),
      blessing: () => new THREE.Mesh(new THREE.TorusKnotGeometry(0.28, 0.08, 80, 10), M.emissiveGold),
      achievement: () => new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.1, 12, 40), M.gold),
    };
    return (map[kind] || map.star)();
  }
  _setOpened(gift, instant) {
    gift.opened = true;
    const { lid, bow } = gift.box.userData;
    if (instant) { lid.position.set(gift.size * 0.6, -gift.size * 0.55, 0.2); lid.rotation.set(0.3, 0, -1.3); bow.scale.setScalar(0.001); }
    const kind = (this.ctx.config.data.gifts[gift.i] || {}).kind || 'star';
    const r = this._revealMesh(kind);
    r.position.set(0, gift.size * 1.2, 0);
    gift.box.add(r);
    gift.reveal = r;
    gift.revealT = instant ? 1 : 0;
    if (instant) r.scale.multiplyScalar(1);
  }
  open(i) {
    const gift = this.gifts[i];
    const data = this.ctx.config.data.gifts[i] || { kind: 'star', title: '礼物', text: '生日快乐！' };
    if (gift.opened) { this.ctx.ui.showGift(data, i); return; }
    gift.anim = 0;
    this.ctx.audio.sfx('ribbon');
    const opened = Progress.get('giftsOpened', []);
    if (!opened.includes(i)) { opened.push(i); Progress.set('giftsOpened', opened); }
    this.ctx.progress.activity('gift');
    if (opened.length === this.gifts.length) this.ctx.progress.unlock('allGifts');
    setTimeout(() => {
      this.ctx.audio.sfx('gift');
      this.ctx.magic.burst(gift.world.clone().setY(gift.world.y + gift.size), 220, { speed: 5, color: [[1, 0.85, 0.45], [1, 0.95, 0.75], [1, 0.6, 0.8]], life: 2.2, size: 0.18, up: 4, grav: 0.15 });
      this._setOpened(gift, false);
      if (data.kind === 'magic') this.ctx.fireworks?.salvo(3, GIFT_C.clone().setY(0));
      if (data.kind === 'flower') this.ctx.confetti.rain(GIFT_C, 10, 150, 14);
      if (data.kind === 'achievement') this.ctx.progress.unlock('giftAchievement');
      if (data.kind === 'star') this.ctx.progress.bonusStar();
    }, 1100);
    setTimeout(() => this.ctx.ui.showGift(data, i), 2400);
  }
  update(dt, t) {
    this.topStar.rotation.y = t * 0.6;
    for (const gift of this.gifts) {
      const { lid, bow } = gift.box.userData;
      if (gift.anim !== undefined && gift.anim < 1) {
        gift.anim = Math.min(1, gift.anim + dt / 2.2);
        const a = gift.anim;
        const kb = clamp(a / 0.45, 0, 1);
        bow.rotation.y = kb * 6; bow.scale.setScalar(Math.max(0.001, 1 - easeInOutCubic(kb)));
        const kl = clamp((a - 0.4) / 0.6, 0, 1), e = easeInOutCubic(kl);
        lid.position.set(e * gift.size * 0.6, gift.box.userData.body.children[0].geometry.parameters.height + Math.sin(e * Math.PI) * gift.size * 0.9 - e * gift.size * 0.55 - (1 - 1) * 0, e * 0.2);
        lid.rotation.set(e * 0.3, 0, -e * 1.3);
        if (gift.anim >= 1) gift.anim = undefined;
      }
      if (gift.reveal) {
        gift.revealT = Math.min(1, gift.revealT + dt / 1.2);
        const s = easeOutBack(gift.revealT);
        gift.reveal.scale.setScalar(Math.max(0.001, s) * (gift.reveal.userData.s0 || (gift.reveal.userData.s0 = gift.reveal.scale.x || 1)));
        gift.reveal.position.y = gift.size * (1.15 + gift.revealT * 0.5) + Math.sin(t * 1.5 + gift.i) * 0.1;
        gift.reveal.rotation.y = t * 0.8;
      }
    }
  }
}
