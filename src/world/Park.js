// Birthday Amusement Park: rideable Ferris wheel, carousel and toy train, carnival booths, bubble machines.
import * as THREE from 'three';
import { materials } from './materials.js';
import { mat4, instanced, mesh, merged, lampPost, buildStringLights, stringLightCurve, textPlane, glowSprite, balloonGeometry } from './props.js';
import { rng, rr, TAU, FONT_SERIF, canvasTexture } from '../utils/util.js';
import { tex } from '../utils/textures.js';

export const PARK = new THREE.Vector3(132, 0, 6);

export class Park {
  constructor(ctx) {
    this.ctx = ctx;
    const M = materials();
    const g = this.group = new THREE.Group(); g.name = 'park';
    ctx.scene.add(g);
    this._ferris();
    this._carousel();
    this._booths();
    this._train();
    this._bubbles();
    // lights
    const posts = [];
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * TAU, x = PARK.x + Math.cos(a) * 30, z = PARK.z + Math.sin(a) * 30;
      if (Math.hypot(x - 152, z - 6) < 10) continue;
      const lp = lampPost(4.4); lp.position.set(x, 0, z); g.add(lp); ctx.physics.circle(x, z, 0.3);
      posts.push(new THREE.Vector3(x, 4.5, z));
    }
    const curves = [];
    posts.forEach((p, i) => { curves.push(stringLightCurve(p, new THREE.Vector3(PARK.x - 4, 9, PARK.z + 8), 1.5)); });
    g.add(buildStringLights(curves, { spacing: 0.55, mat: M.bulbPink }));
    const gate = textPlane('生日游乐园', 9, 1.6, { font: FONT_SERIF, size: 150, color: '#fff0d0', glow: 'rgba(255,140,190,1)', intensity: 1.6, double: true });
    gate.position.set(96, 6.2, 2); gate.rotation.y = -Math.PI / 2; g.add(gate);
    for (const z of [-3.5, 7.5]) { const p = mesh(new THREE.CylinderGeometry(0.25, 0.3, 6.2, 16), M.gold, 96, 3.1, z); g.add(p); ctx.physics.circle(96, z, 0.4); g.add(mesh(new THREE.SphereGeometry(0.5, 16, 12), M.bulbPink, 96, 6.6, z)); }
  }

  // ---------------------------------------------------------------- Ferris wheel
  _ferris() {
    const M = materials();
    const W = this.wheelPos = new THREE.Vector3(156, 27, 6);
    const R = 22;
    this.wheelR = R;
    const g = this.group;
    // A-frame supports
    const legs = [];
    for (const sx of [-3.2, 3.2]) for (const sz of [-1, 1]) {
      const a = new THREE.Vector3(W.x + sx, 0, W.z + sz * 13), b = new THREE.Vector3(W.x + sx * 0.4, W.y, W.z);
      const len = a.distanceTo(b);
      const cg = new THREE.CylinderGeometry(0.35, 0.55, len, 12); cg.translate(0, len / 2, 0);
      const m = new THREE.Matrix4().lookAt(b, a, new THREE.Vector3(1, 0, 0)).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));
      m.setPosition(a); legs.push([cg, m]);
      this.ctx.physics.circle(a.x, a.z, 0.8);
    }
    g.add(new THREE.Mesh(merged(legs), M.woodWhite));
    g.add(mesh(new THREE.CylinderGeometry(0.9, 0.9, 7.4, 24).rotateZ(Math.PI / 2), M.gold, W.x, W.y, W.z));
    // rotating rim
    const rim = new THREE.Group(); rim.position.copy(W); g.add(rim);
    this.rim = rim;
    const parts = [];
    for (const x of [-1.6, 1.6]) {
      parts.push([new THREE.TorusGeometry(R, 0.22, 8, 160).rotateY(Math.PI / 2), mat4(x, 0, 0)]);
      parts.push([new THREE.TorusGeometry(R * 0.72, 0.12, 6, 120).rotateY(Math.PI / 2), mat4(x, 0, 0)]);
      for (let i = 0; i < 32; i++) {
        const a = i / 32 * TAU;
        const sp = new THREE.CylinderGeometry(0.07, 0.07, R, 6); sp.translate(0, R / 2, 0);
        parts.push([sp, mat4(x, 0, 0, 0, 1, a)]);
      }
    }
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; parts.push([new THREE.CylinderGeometry(0.08, 0.08, 3.2, 6).rotateZ(Math.PI / 2), mat4(0, Math.cos(a) * R, Math.sin(a) * R)]); }
    rim.add(new THREE.Mesh(merged(parts), M.woodWhite));
    // bulbs (chasing colours)
    const bm = [];
    for (const x of [-1.6, 1.6]) {
      for (let i = 0; i < 160; i++) { const a = i / 160 * TAU; bm.push(mat4(x * 1.08, Math.cos(a) * (R + 0.3), Math.sin(a) * (R + 0.3))); }
      for (let i = 0; i < 32; i++) { const a = i / 32 * TAU; for (let k = 2; k < 11; k++) { const r = k / 11 * R; bm.push(mat4(x * 1.1, Math.cos(a) * r, Math.sin(a) * r)); } }
    }
    this.wheelBulbs = instanced(new THREE.SphereGeometry(0.1, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff }), bm, { colors: bm.map(() => new THREE.Color(2, 1.6, 1)) });
    this.wheelBulbN = bm.length;
    rim.add(this.wheelBulbs);
    rim.add(mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.3, 32).rotateZ(Math.PI / 2), M.gold, 1.8, 0, 0));
    const hubStar = new THREE.Mesh(this.ctx.cake.starGeo, M.emissiveGold); hubStar.scale.setScalar(3.4); hubStar.rotation.y = Math.PI / 2; hubStar.position.x = -4.02; rim.add(hubStar);
    // Twin layers of enamel petals rotate with the spokes.
    const tracery=[], jewelBand=[];
    for(let i=0;i<16;i++){
      const a=TAU*i/16, path=[];
      for(let j=0;j<=32;j++){
        const angle=TAU*j/32,r=10.2-6.3*Math.cos(angle);
        const d=a+.148*Math.sin(angle);
        path.push(new THREE.Vector3(-2,Math.cos(d)*r,Math.sin(d)*r));
      }
      tracery.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path),32,.076,5),null]);
      jewelBand.push([new THREE.OctahedronGeometry(.59).scale(1,2,1),mat4(-1.98,18.24*Math.cos(a),18.24*Math.sin(a),0,1,a)]);
    }
    for(const r of [4.9,16.7,19.82,21.37]){
      tracery.push([new THREE.TorusGeometry(r,.117,5,96).rotateY(Math.PI/2),mat4(-1.94,0,0)]);
    }
    rim.add(new THREE.Mesh(merged(tracery),M.emissiveGold),new THREE.Mesh(merged(jewelBand),M.bulbPink));
    rim.add(mesh(new THREE.CylinderGeometry(3.86,3.86,.34,48).rotateZ(Math.PI/2),M.velvetBlue,-3.68,0,0));
    rim.add(mesh(new THREE.TorusGeometry(3.79,.165,8,64).rotateY(Math.PI/2),M.emissiveGold,-3.9,0,0));
    // gondolas
    const cabin = merged([
      [new THREE.LatheGeometry([[0.01, -1.2], [1.0, -1.15], [1.15, -0.6], [1.15, 0.0], [0.01, 0.0]].map(([x, y]) => new THREE.Vector2(x, y)), 20), null],
      [new THREE.SphereGeometry(1.2, 20, 10, 0, TAU, 0, Math.PI / 2), mat4(0, 0.9, 0, 0, new THREE.Vector3(1, 0.65, 1))],
    ]);
    const posts = merged(Array.from({ length: 6 }, (_, i) => [new THREE.CylinderGeometry(0.04, 0.04, 0.95, 6), mat4(Math.cos(i / 6 * TAU + 0.78) * 1.05, 0.47, Math.sin(i / 6 * TAU + 0.78) * 1.05)]).concat([
      [new THREE.CylinderGeometry(0.05, 0.05, 1.3, 6), mat4(0, 2.0, 0)],
      ...[[-.98,1.08],[0,1.16],[.94,1.21],[1.46,.87]].map(([h,r])=>[new THREE.TorusGeometry(r,.057,5,24).rotateX(Math.PI/2),mat4(0,h,0)]),
    ]));
    const cols = [0xf7c3d4, 0xf6dca8, 0xd7c8ff, 0xbfe8ff].map(c => new THREE.Color(c));
    this.gondolaN = 16;
    const gm = Array.from({ length: 16 }, () => new THREE.Matrix4());
    this.cabins = instanced(cabin, new THREE.MeshPhysicalMaterial({ roughness: 0.35, clearcoat: 1, sheen: 0.5 }), gm, { colors: gm.map((_, i) => cols[i % 4]) });
    this.cabinPosts = instanced(posts, M.gold, gm);
    this.cabinLights = instanced(new THREE.SphereGeometry(0.18, 10, 8), M.bulbWhite, gm);
    [this.cabins, this.cabinPosts, this.cabinLights].forEach(m => { m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; g.add(m); });
    // boarding platform
    g.add(mesh(new THREE.BoxGeometry(5, 0.6, 6), M.marble, W.x - 4.6, 0.3, W.z));
    this.ctx.physics.surface((x, z) => (Math.abs(x - (W.x - 4.6)) < 2.5 && Math.abs(z - W.z) < 3 ? 0.6 : null), [W.x - 8, W.z - 4, W.x, W.z + 4]);
    this.ctx.interact.add({ pos: new THREE.Vector3(W.x - 4.5, 1.2, W.z), radius: 4.5, label: '乘坐摩天轮', icon: '🎡', action: () => this.rideWheel() });
    this.wheelAngle = 0;
    const wl = new THREE.PointLight(0xff9ad0, 300, 60, 1.6); wl.position.set(W.x - 8, 18, W.z); this.group.add(wl);
  }
  gondolaPos(i, out = new THREE.Vector3()) {
    const a = this.wheelAngle + i / this.gondolaN * TAU;
    return out.set(this.wheelPos.x, this.wheelPos.y + Math.cos(a) * this.wheelR - 2.1, this.wheelPos.z + Math.sin(a) * this.wheelR);
  }
  rideWheel() {
    // board the gondola nearest the bottom
    let best = 0, by = 1e9;
    for (let i = 0; i < this.gondolaN; i++) { const p = this.gondolaPos(i); if (p.y < by) { by = p.y; best = i; } }
    this.ctx.player.ride({
      label: '摩天轮', duration: 75,
      pos: () => this.gondolaPos(best).add(new THREE.Vector3(-0.2, 0.4, 0)),
      onEnd: () => this.ctx.player.teleport(new THREE.Vector3(this.wheelPos.x - 8.5, 0, this.wheelPos.z), -Math.PI / 2),
    });
    this.rideBoost = 1;
    this.ctx.progress.activity('ferris');
    this.ctx.ui.toast('🎡 摩天轮缓缓升起，整个王国在你脚下');
  }

  // ---------------------------------------------------------------- Carousel
  _carousel() {
    const M = materials();
    const C = this.carPos = new THREE.Vector3(122, 0, -20);
    const g = this.group;
    g.add(mesh(new THREE.CylinderGeometry(8, 8.2, 0.5, 64), M.marble, C.x, 0.25, C.z, { receive: true }));
    this.ctx.physics.circle(C.x, C.z, 8.1, -10, 0.45);
    const top = new THREE.Group(); top.position.copy(C); g.add(top);
    this.carTop = top;
    top.add(mesh(new THREE.CylinderGeometry(7.6, 7.6, 0.3, 64), M.woodWhite, 0, 0.6, 0));
    top.add(mesh(new THREE.CylinderGeometry(0.6, 0.6, 7, 24), M.gold, 0, 4, 0));
    const canopyTex = tex.stripes('#f6b7cc', '#fff6ea', 24);
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(8.6, 3.4, 48, 1, true), new THREE.MeshPhysicalMaterial({ map: canopyTex, side: THREE.DoubleSide, roughness: 0.5, sheen: 0.6 }));
    canopy.position.y = 8.7; top.add(canopy);
    top.add(mesh(new THREE.CylinderGeometry(8.6, 8.6, 1.0, 48, 1, true), M.goldPattern, 0, 6.5, 0));
    top.add(mesh(new THREE.SphereGeometry(0.6, 16, 12), M.gold, 0, 10.6, 0));
    const flag = new THREE.Mesh(new THREE.ConeGeometry(0.15, 1.4, 8), M.gold); flag.position.y = 11.5; top.add(flag);
    const bulbs = []; for (let i = 0; i < 64; i++) { const a = i / 64 * TAU; bulbs.push(mat4(Math.sin(a) * 8.65, 6.0, Math.cos(a) * 8.65), mat4(Math.sin(a) * 8.65, 7.0, Math.cos(a) * 8.65)); }
    top.add(instanced(new THREE.SphereGeometry(0.1, 6, 4), M.bulb, bulbs));
    // stylised carousel horses (merged, smooth)
    const horse = merged([
      [new THREE.CapsuleGeometry(0.42, 1.2, 6, 14).rotateZ(Math.PI / 2), mat4(0, 0, 0)],
      [new THREE.CylinderGeometry(0.22, 0.32, 0.9, 12), mat4(0.75, 0.5, 0, 0, 1, 0, -0.6)],
      [new THREE.CapsuleGeometry(0.2, 0.55, 6, 12).rotateZ(Math.PI / 2), mat4(1.15, 0.85, 0, 0, 1, 0, -0.5)],
      [new THREE.ConeGeometry(0.07, 0.2, 6), mat4(1.0, 1.15, 0.1)], [new THREE.ConeGeometry(0.07, 0.2, 6), mat4(1.0, 1.15, -0.1)],
      ...[[0.5, 0.15], [0.5, -0.15], [-0.5, 0.15], [-0.5, -0.15]].map(([x, z], i) => [new THREE.CylinderGeometry(0.08, 0.06, 0.95, 8), mat4(x, -0.6, z, 0, 1, 0, (i < 2 ? 0.6 : -0.5))]),
      [new THREE.ConeGeometry(0.16, 0.9, 8), mat4(-0.95, -0.1, 0, 0, 1, 0, 2.3)],
    ]);
    const saddle = merged([[new THREE.BoxGeometry(0.6, 0.12, 0.9), mat4(0, 0.42, 0)], [new THREE.TorusGeometry(0.25, 0.05, 6, 16, Math.PI), mat4(0.4, 0.75, 0, 0, 1, 0, -0.6)], [new THREE.CylinderGeometry(0.05, 0.05, 6.0, 8), mat4(0, 2.3, 0)]]);
    this.horseN = 12;
    const hm = Array.from({ length: 12 }, () => new THREE.Matrix4());
    this.horses = instanced(horse, M.pearl, hm, { colors: hm.map((_, i) => new THREE.Color(i % 2 ? 0xffffff : 0xffe4ee)) });
    this.saddles = instanced(saddle, M.gold, hm);
    [this.horses, this.saddles].forEach(m => { m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; top.add(m); });
    this.carAngle = 0; this.carSpeed = 0.25;
    this.ctx.interact.add({ pos: new THREE.Vector3(C.x + 8.5, 1, C.z), radius: 4, label: '乘坐旋转木马', icon: '🎠', action: () => this.rideCarousel() });
    const cl = new THREE.PointLight(0xffc0a0, 120, 22, 1.7); cl.position.set(C.x, 5, C.z); g.add(cl);
    this.ctx.audio?.addSpatial?.('musicbox', new THREE.Vector3(C.x, 3, C.z));
  }
  horseLocal(i, t, out = new THREE.Vector3()) { const a = i / this.horseN * TAU, r = i % 2 ? 5.0 : 6.4; return out.set(Math.sin(a) * r, 2.0 + Math.sin(t * 2 + i) * 0.45, Math.cos(a) * r); }
  rideCarousel() {
    this.ctx.player.ride({
      label: '旋转木马', duration: 60,
      pos: () => { const p = this.horseLocal(0, this.ctx.time); p.y += 1.4; return this.carTop.localToWorld(p); },
      onEnd: () => this.ctx.player.teleport(new THREE.Vector3(this.carPos.x + 10, 0, this.carPos.z), Math.PI / 2),
    });
    this.ctx.progress.activity('carousel');
    this.ctx.ui.toast('🎠 旋转木马转起来啦');
  }

  // ---------------------------------------------------------------- Booths
  _booths() {
    const M = materials();
    this.booths = {};
    const defs = [
      { id: 'balloon', x: 112, z: 30, title: '气球射击', icon: '🎯', col: '#f6b7cc' },
      { id: 'catch', x: 126, z: 36, title: '接礼物', icon: '🎁', col: '#c9b8ff' },
      { id: 'bubble', x: 140, z: 32, title: '泡泡魔法', icon: '🫧', col: '#a8e0ff' },
    ];
    for (const d of defs) {
      const b = new THREE.Group(); b.position.set(d.x, 0, d.z);
      const ry = Math.atan2(PARK.x - d.x, PARK.z - d.z); b.rotation.y = ry;
      b.add(mesh(new THREE.BoxGeometry(4.2, 1.1, 1.2), M.woodWhite, 0, 0.55, 0.6, { shadow: true }));
      b.add(mesh(new THREE.BoxGeometry(4.4, 0.08, 1.4), M.gold, 0, 1.12, 0.6));
      for (const x of [-2.0, 2.0]) for (const z of [0.1, 1.1]) b.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.2, 8), M.gold, x, 1.6, z));
      b.add(mesh(new THREE.BoxGeometry(4.2, 2.6, 0.1), M.velvetBlue, 0, 1.6, -0.6));
      const st = tex.stripes(d.col, '#fff8ee', 12);
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 4.6, 24, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), new THREE.MeshPhysicalMaterial({ map: st, roughness: 0.5, side: THREE.DoubleSide }));
      roof.position.set(0, 3.2, 0.5); b.add(roof);
      const sign = textPlane(`${d.title}`, 3.2, 0.8, { font: FONT_SERIF, size: 120, color: '#fff3d8', glow: 'rgba(255,170,200,1)', intensity: 1.5 });
      sign.position.set(0, 4.6, 0.6); b.add(sign);
      const bulbs = []; for (let i = 0; i < 16; i++) bulbs.push(mat4(-2.2 + i * 4.4 / 15, 2.15, 1.25));
      b.add(instanced(new THREE.SphereGeometry(0.07, 6, 4), M.bulb, bulbs));
      this.group.add(b);
      this.ctx.physics.box(d.x, d.z, 2.3, 1.0, ry, -10, 3);
      const front = new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry));
      const pos = new THREE.Vector3(d.x, 0, d.z).addScaledVector(front, 2.6);
      this.booths[d.id] = { pos, front, ry, group: b };
      // prizes: plush stars & mini balloons on the back wall
      const pz = [];
      for (let i = 0; i < 8; i++) pz.push(mat4(-1.7 + i * 0.48, 2.2 + (i % 2) * 0.5, -0.5, 0, 0.35));
      b.add(instanced(this.ctx.cake.starGeo, M.emissiveGold, pz));
    }
    this.ctx.interact.add({ pos: this.booths.balloon.pos.clone().setY(1.2), radius: 3.5, label: '开始：气球射击（30秒）', icon: '🎯', action: () => this.ctx.games.start('balloon'), enabled: () => !this.ctx.games.active });
    this.ctx.interact.add({ pos: this.booths.catch.pos.clone().setY(1.2), radius: 3.5, label: '开始：接礼物（30秒）', icon: '🎁', action: () => this.ctx.games.start('catch'), enabled: () => !this.ctx.games.active });
    this.ctx.interact.add({ pos: this.booths.bubble.pos.clone().setY(1.2), radius: 3.5, label: '启动泡泡机', icon: '🫧', action: () => this.bubbleBlast() });
  }

  // ---------------------------------------------------------------- Train
  _train() {
    const M = materials();
    const pts = [];
    for (let i = 0; i < 64; i++) { const a = i / 64 * TAU; pts.push(new THREE.Vector3(PARK.x + Math.cos(a) * 44 + 4, 0.25, PARK.z + Math.sin(a) * 38)); }
    this.track = new THREE.CatmullRomCurve3(pts, true);
    const len = this.track.getLength();
    const rails = [];
    for (const o of [-0.55, 0.55]) {
      const rp = this.track.getSpacedPoints(400).map((p, i, arr) => { const tng = this.track.getTangentAt(i / 400); const n = new THREE.Vector3(-tng.z, 0, tng.x); return p.clone().addScaledVector(n, o).setY(0.12); });
      rails.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rp, true), 400, 0.05, 4, true), null]);
    }
    this.group.add(new THREE.Mesh(merged(rails), M.gold));
    const ties = [];
    const nT = Math.floor(len / 0.9);
    for (let i = 0; i < nT; i++) { const p = this.track.getPointAt(i / nT), tng = this.track.getTangentAt(i / nT); ties.push(mat4(p.x, 0.06, p.z, Math.atan2(tng.x, tng.z))); }
    this.group.add(instanced(new THREE.BoxGeometry(1.6, 0.1, 0.3), M.wood, ties));
    const mkCar = (engine, color) => {
      const car = new THREE.Group();
      const cm = new THREE.MeshPhysicalMaterial({ color, roughness: 0.3, clearcoat: 1 });
      car.add(mesh(new THREE.BoxGeometry(1.5, 0.5, 2.6), cm, 0, 0.7, 0, { shadow: true }));
      for (const z of [-0.85, 0.85]) for (const x of [-0.78, 0.78]) car.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.12, 16).rotateZ(Math.PI / 2), M.gold, x, 0.35, z));
      if (engine) {
        car.add(mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.6, 20).rotateX(Math.PI / 2), cm, 0, 1.4, 0.4));
        car.add(mesh(new THREE.CylinderGeometry(0.2, 0.32, 0.9, 12), M.gold, 0, 2.3, 0.9));
        car.add(mesh(new THREE.BoxGeometry(1.4, 1.4, 1.0), cm, 0, 1.6, -0.75));
        car.add(mesh(new THREE.ConeGeometry(0.6, 0.4, 4).rotateY(Math.PI / 4), M.gold, 0, 2.5, -0.75));
        car.add(mesh(new THREE.SphereGeometry(0.18, 12, 8), M.bulbWhite, 0, 1.4, 1.25));
      } else {
        for (const x of [-0.7, 0.7]) car.add(mesh(new THREE.BoxGeometry(0.08, 0.5, 2.6), M.gold, x, 1.15, 0));
        car.add(mesh(new THREE.BoxGeometry(1.2, 0.25, 0.9), M.velvet, 0, 1.05, 0));
        for (const x of [-0.7, 0.7]) for (const z of [-1.2, 1.2]) car.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 6), M.gold, x, 1.7, z));
        car.add(mesh(new THREE.BoxGeometry(1.6, 0.08, 2.7), cm, 0, 2.5, 0));
      }
      this.group.add(car);
      return car;
    };
    this.cars = [mkCar(true, 0xf4a3bf), mkCar(false, 0xf6dca8), mkCar(false, 0xcfc0ff), mkCar(false, 0xbfe8ff)];
    this.trainU = 0; this.trainLen = len;
    const stationT = 0.5; // west side of the loop near the park gate
    this.stationPos = this.track.getPointAt(stationT);
    this.ctx.interact.add({ pos: this.stationPos.clone().setY(1.2).add(new THREE.Vector3(3, 0, 0)), radius: 5, label: '乘坐魔法小火车', icon: '🚂', action: () => this.rideTrain() });
    const st = textPlane('魔法小火车站', 3.4, 0.7, { font: FONT_SERIF, size: 110, color: '#fff3d8', glow: 'rgba(255,170,200,1)', intensity: 1.4, double: true });
    st.position.copy(this.stationPos).add(new THREE.Vector3(3.5, 3.2, 0)); st.rotation.y = Math.PI / 2; this.group.add(st);
    const pole = mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.2, 8), M.gold, this.stationPos.x + 3.5, 1.6, this.stationPos.z); this.group.add(pole);
  }
  carTransform(i, out) {
    const u = ((this.trainU - i * 3.2 / this.trainLen) % 1 + 1) % 1;
    const p = this.track.getPointAt(u), t = this.track.getTangentAt(u);
    out.position.copy(p); out.rotation.set(0, Math.atan2(t.x, t.z), 0);
  }
  rideTrain() {
    this.ctx.player.ride({
      label: '魔法小火车', duration: 70,
      pos: () => this.cars[1].localToWorld(new THREE.Vector3(0, 2.1, 0)),
      onEnd: () => { const p = this.cars[1].position; this.ctx.player.teleport(new THREE.Vector3(p.x - 3, 0, p.z), 0); },
    });
    this.ctx.progress.activity('train');
    this.ctx.ui.toast('🚂 呜呜——小火车出发啦');
  }

  // ---------------------------------------------------------------- Bubbles
  _bubbles() {
    const N = 220;
    this.bubbles = [];
    this.bubbleU = { uTime: { value: 0 } };
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.bubbleU,
      vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vW; void main(){ vec4 wp = modelMatrix*instanceMatrix*vec4(position,1.0); vW = wp.xyz; vN = normalize(mat3(modelMatrix*instanceMatrix)*normal); vV = normalize(cameraPosition-wp.xyz); gl_Position = projectionMatrix*viewMatrix*wp; }`,
      fragmentShader: `varying vec3 vN; varying vec3 vV; varying vec3 vW; uniform float uTime; void main(){ float f = pow(clamp(1.0-abs(dot(vN,vV)),0.0,1.0),2.5);
        vec3 ir = 0.5+0.5*cos(6.2831*(vec3(0.0,0.33,0.67)+f*1.5+vW.y*0.3+uTime*0.2)); gl_FragColor = vec4(ir*f*1.4 + vec3(1.0)*pow(f,8.0)*0.5, 1.0); }`,
    });
    this.bubbleMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 14), mat, N);
    this.bubbleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.bubbleMesh.frustumCulled = false; this.bubbleMesh.count = 0;
    this.group.add(this.bubbleMesh);
    this.bubbleN = N;
    this.bubbleTimer = 0;
    const M = materials();
    this.machines = [new THREE.Vector3(140, 0, 26), new THREE.Vector3(108, 0, -2)];
    for (const m of this.machines) {
      this.group.add(mesh(new THREE.CylinderGeometry(0.5, 0.6, 1.4, 20), M.roseGold, m.x, 0.7, m.z));
      this.group.add(mesh(new THREE.TorusGeometry(0.4, 0.06, 8, 24), M.gold, m.x, 1.6, m.z));
      this.ctx.physics.circle(m.x, m.z, 0.7);
    }
    this.blast = 0;
  }
  bubbleBlast() { this.blast = 8; this.ctx.audio.sfx('bubble'); this.ctx.progress.activity('bubbles'); }
  _spawnBubble(origin, strong) {
    if (this.bubbles.length >= this.bubbleN) this.bubbles.shift();
    this.bubbles.push({ p: origin.clone().add(new THREE.Vector3(rr(-0.3, 0.3), 1.6, rr(-0.3, 0.3))), v: new THREE.Vector3(rr(-1, 1) * (strong ? 2 : 0.8), rr(0.4, 1.2), rr(-1, 1) * (strong ? 2 : 0.8)), r: rr(0.12, strong ? 0.45 : 0.3), life: rr(5, 10), ph: rng() * TAU });
  }

  update(dt, t, scale) {
    // Ferris wheel
    this.wheelAngle += dt * (TAU / 75);
    this.rim.rotation.x = this.wheelAngle;
    const d = new THREE.Object3D(), p = new THREE.Vector3();
    for (let i = 0; i < this.gondolaN; i++) {
      this.gondolaPos(i, p);
      d.position.copy(p); d.rotation.set(0, 0, Math.sin(t * 0.8 + i) * 0.04); d.scale.setScalar(1); d.updateMatrix();
      this.cabins.setMatrixAt(i, d.matrix); this.cabinPosts.setMatrixAt(i, d.matrix);
      d.position.y += 2.3; d.updateMatrix(); this.cabinLights.setMatrixAt(i, d.matrix);
    }
    [this.cabins, this.cabinPosts, this.cabinLights].forEach(m => (m.instanceMatrix.needsUpdate = true));
    this._bulbT = (this._bulbT || 0) + dt;
    if (this._bulbT > 0.12) {
      this._bulbT = 0;
      const c = new THREE.Color();
      const phase = t * 1.5;
      for (let i = 0; i < this.wheelBulbN; i++) {
        const h = ((i / 40 + phase * 0.1) % 1 + 1) % 1;
        const on = Math.sin(i * 0.35 - phase * 4) > -0.2;
        c.setHSL(0.08 + h * 0.85, 0.7, on ? 0.7 : 0.25).multiplyScalar(on ? 2.2 : 0.6);
        this.wheelBulbs.setColorAt(i, c);
      }
      this.wheelBulbs.instanceColor.needsUpdate = true;
    }
    // Carousel
    this.carAngle += dt * this.carSpeed;
    this.carTop.rotation.y = this.carAngle;
    for (let i = 0; i < this.horseN; i++) {
      this.horseLocal(i, t, p);
      d.position.copy(p); d.rotation.set(0, i / this.horseN * TAU + Math.PI, Math.sin(t * 2 + i) * 0.08); d.updateMatrix();
      this.horses.setMatrixAt(i, d.matrix);
      d.position.y -= 0; this.saddles.setMatrixAt(i, d.matrix);
    }
    this.horses.instanceMatrix.needsUpdate = true; this.saddles.instanceMatrix.needsUpdate = true;
    // Train
    this.trainU = (this.trainU + dt * 4.2 / this.trainLen) % 1;
    this.cars.forEach((c, i) => this.carTransform(i, c));
    // Bubbles
    this.bubbleTimer -= dt;
    if (this.blast > 0) this.blast -= dt;
    if (this.bubbleTimer < 0) {
      this.bubbleTimer = this.blast > 0 ? 0.03 : 0.35;
      this.machines.forEach(m => this._spawnBubble(m, this.blast > 0));
    }
    let n = 0;
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.life -= dt;
      if (b.life <= 0 || b.popped) { this.bubbles.splice(i, 1); continue; }
      b.v.y += (0.15 - b.v.y) * dt * 0.5; b.v.x += Math.sin(t + b.ph) * dt * 0.3;
      b.p.addScaledVector(b.v, dt);
      d.position.copy(b.p); d.rotation.set(0, 0, 0); d.scale.setScalar(b.r * Math.min(1, b.life, (10 - b.life) * 3 + 0.2)); d.updateMatrix();
      this.bubbleMesh.setMatrixAt(n++, d.matrix);
    }
    this.bubbleMesh.count = n; this.bubbleMesh.instanceMatrix.needsUpdate = true;
    this.bubbleU.uTime.value = t;
  }
}
