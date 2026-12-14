// Grand Birthday Entrance: monumental flower arch, golden doors, carpet, banners, welcome lights.
import * as THREE from 'three';
import { materials } from './materials.js';
import { mat4, instanced, mesh, merged, lampPost, fountainBasin, hedgeRow, roseGeometry, textBanner, textPlane, buildStringLights, stringLightCurve, glowSprite } from './props.js';
import { waterJets } from '../systems/Particles.js';
import { rng, rr, TAU, FONT_SERIF, FONT_CALLI, easeInOutCubic } from '../utils/util.js';

export class Entrance {
  constructor(ctx) {
    this.ctx = ctx;
    const M = materials();
    const { physics } = ctx;
    const g = this.group = new THREE.Group(); g.name = 'entrance';
    ctx.scene.add(g);
    const Z = 120;
    // carpet
    const carpet = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 80).rotateX(-Math.PI / 2), M.carpet);
    carpet.position.set(0, 0.07, 88); carpet.receiveShadow = true; g.add(carpet);
    for (const x of [-2.2, 2.2]) g.add(mesh(new THREE.BoxGeometry(0.2, 0.06, 80), M.emissiveGold, x, 0.08, 88));
    // petals scattered on the carpet
    const petal = new THREE.CircleGeometry(0.06, 6); petal.scale(1, 1.6, 1); petal.rotateX(-Math.PI / 2);
    const pm = [], pc = [];
    for (let i = 0; i < 900; i++) { pm.push(mat4(rr(-2.1, 2.1), 0.085, rr(48, 128), rng() * TAU)); pc.push(new THREE.Color([0xffc4d6, 0xffffff, 0xf48fb1][i % 3])); }
    g.add(instanced(petal, new THREE.MeshStandardMaterial({ roughness: 0.7, side: THREE.DoubleSide }), pm, { colors: pc }));
    // hedges + roses
    const hedges = [], roses = [], rc = [];
    for (const x of [-3.6, 3.6]) {
      for (let z0 = 52; z0 < 116; z0 += 12) {
        const start = z0 === 64 ? 66 : z0, end = z0 === 76 ? 81 : z0+9;
        const h = hedgeRow(new THREE.Vector3(x, 0, start), new THREE.Vector3(x, 0, end));
        hedges.push([h.geo, h.matrix]);
        h.roses.forEach((m, i) => { roses.push(m); rc.push(new THREE.Color([0xff8fb3, 0xffffff, 0xffc2d4, 0xd9b8ff][i % 4])); });
        physics.box(x, (start+end)/2, 0.45, (end-start)/2, 0, -10, 1.0);
      }
    }
    const borders = new THREE.Mesh(merged(hedges), M.hedge);
    borders.receiveShadow = borders.castShadow = true;
    g.add(borders);
    // arch pylons + lintel
    for (const x of [-5.2, 5.2]) {
      g.add(mesh(new THREE.BoxGeometry(3.6, 12, 3.2), M.marble, x, 6, Z, { shadow: true, receive: true }));
      for (const y of [0.4, 8.6, 11.9]) g.add(mesh(new THREE.BoxGeometry(3.9, 0.35, 3.5), M.gold, x, y, Z));
      g.add(mesh(new THREE.SphereGeometry(1.2, 24, 16, 0, TAU, 0, Math.PI / 2), M.gold, x, 12.1, Z));
      g.add(mesh(new THREE.ConeGeometry(0.25, 1.6, 12), M.gold, x, 14.0, Z));
      const gl = glowSprite(0xffd28a, 3.5, 0.7); gl.position.set(x, 14.9, Z); g.add(gl);
      physics.box(x, Z, 1.85, 1.65);
      // relief panels
      for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(2.4, 6, 0.08), M.goldPattern, x, 4.8, Z + s * 1.62));
    }
    g.add(mesh(new THREE.BoxGeometry(14, 1.3, 3.0), M.marble, 0, 9.3, Z, { shadow: true }));
    g.add(mesh(new THREE.BoxGeometry(14.2, 0.2, 3.2), M.gold, 0, 8.6, Z));
    g.add(mesh(new THREE.BoxGeometry(14.2, 0.2, 3.2), M.gold, 0, 10.0, Z));
    // flower arch crowning the gate
    const arch = new THREE.TorusGeometry(5.6, 0.55, 14, 64, Math.PI);
    const uv = arch.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 18, uv.getY(i) * 3);
    g.add(mesh(arch, M.hedge, 0, 10.1, Z));
    for (let i = 0; i < 160; i++) {
      const a = rng() * Math.PI, rr2 = 5.6 + rr(-0.3, 0.3);
      const v = new THREE.Vector3(Math.cos(a) * rr2, 10.1 + Math.sin(a) * rr2, Z + rr(-0.5, 0.5));
      const n = new THREE.Vector3(Math.cos(a), Math.sin(a), rr(-0.6, 0.6)).normalize();
      v.addScaledVector(n, 0.45);
      roses.push(mat4(v.x, v.y, v.z, rng() * TAU, rr(0.7, 1.1), rr(-0.6, 0.6), rr(-0.6, 0.6)));
      rc.push(new THREE.Color([0xffb3c9, 0xffffff, 0xff8fb3, 0xf7d9a0][i % 4]));
    }
    g.add(instanced(roseGeometry(1), M.roseWhite, roses, { colors: rc }));
    const archCurve = [];
    for (let i = 0; i < 2; i++) {
      const pts = []; for (let k = 0; k <= 30; k++) { const a = k / 30 * Math.PI; pts.push(new THREE.Vector3(Math.cos(a) * (6.3 + i * 0.3), 10.1 + Math.sin(a) * (6.3 + i * 0.3), Z + (i ? -0.8 : 0.8))); }
      archCurve.push(new THREE.CatmullRomCurve3(pts));
    }
    g.add(buildStringLights(archCurve, { spacing: 0.4 }));
    // signs
    this.welcome = textPlane('欢迎来到你的生日王国', 12, 1.1, { font: FONT_SERIF, size: 120, color: '#fff2d2', glow: 'rgba(255,190,120,1)', intensity: 1.4, cw: 2048, ch: 190 });
    this.welcome.position.set(0, 9.3, Z + 2.17); g.add(this.welcome);
    this.welcome2 = this.welcome.clone(); this.welcome2.rotation.y = Math.PI; this.welcome2.position.z = Z - 2.17; g.add(this.welcome2);
    this.title = textPlane('生日快乐', 6, 2.2, { font: FONT_CALLI, weight: 400, size: 300, color: '#ffe6b0', glow: 'rgba(255,170,90,1)', glowBlur: 40, intensity: 1.8, double: true });
    this.title.position.set(0, 13.2, Z); g.add(this.title);
    this.setName(ctx.config.data.name);
    ctx.config.onChange(p => { if (p.name !== undefined) this.setName(ctx.config.data.name); });

    // golden doors
    this.doors = [];
    for (const s of [-1, 1]) {
      const pivot = new THREE.Group(); pivot.position.set(s * 3.4, 0, Z);
      const leaf = new THREE.Group();
      leaf.add(mesh(new THREE.BoxGeometry(3.4, 8.3, 0.25), M.goldPattern, -s * 1.7, 4.15, 0, { shadow: true }));
      for (const y of [2.0, 6.0]) for (const zz of [-0.14, 0.14]) {
        leaf.add(mesh(new THREE.BoxGeometry(2.4, 3.2, 0.05), M.gold, -s * 1.7, y, zz));
        const ring = new THREE.TorusGeometry(0.7, 0.07, 8, 32); leaf.add(mesh(ring, M.emissiveGold, -s * 1.7, y, zz * 1.2));
      }
      leaf.add(mesh(new THREE.TorusGeometry(0.22, 0.04, 8, 20), M.gold, -s * 0.35, 4.1, 0.2));
      pivot.add(leaf);
      g.add(pivot);
      this.doors.push(pivot);
    }
    this.doorCollider = physics.box(0, Z, 3.4, 0.2, 0, -10, 9);
    this.doorOpen = 0; this.doorTarget = 0;
    ctx.interact.add({ pos: new THREE.Vector3(0, 2, Z + 1.5), radius: 5, label: () => (this.doorTarget ? '关上金色大门' : '推开金色大门'), icon: '🚪', action: () => this.toggleDoors() });
    ctx.interact.add({ pos: new THREE.Vector3(0, 2, Z - 1.5), radius: 5, label: () => (this.doorTarget ? '关上金色大门' : '推开金色大门'), icon: '🚪', action: () => this.toggleDoors() });

    // low ornamental walls continuing from the gate
    for (const s of [-1, 1]) {
      g.add(mesh(new THREE.BoxGeometry(22, 1.6, 0.8), M.marble, s * 18, 0.8, Z, { shadow: true, receive: true }));
      g.add(mesh(new THREE.BoxGeometry(22.2, 0.15, 1.0), M.gold, s * 18, 1.65, Z));
      physics.box(s * 18, Z, 11, 0.5, 0, -10, 2.0);
    }
    // banners and sequential welcome lights
    this.lamps = [];
    const bannerWords = ['生日快乐', '岁岁欢愉', '万事胜意', '闪闪发光', '被爱包围'];
    let k = 0;
    for (let z = 112; z >= 56; z -= 8, k++) {
      for (const s of [-1, 1]) {
        const lp = lampPost(4.2);
        const lampZ = z === 64 ? 66.1 : z;
        lp.position.set(s * 5.2, 0, lampZ); g.add(lp);
        physics.circle(s * 5.2, lampZ, 0.3);
        // per-lamp globe material for the sequential reveal
        const globe = lp.children.find(o => o.material === M.bulbWhite);
        globe.material = M.bulbWhite.clone();
        this.lamps.push({ mat: globe.material, base: globe.material.color.clone(), delay: k * 0.35 });
        if (k % 2 === 0) {
          const b = textBanner(bannerWords[(k / 2) % bannerWords.length], 0.9, 3.0, s > 0 ? '#f4b6cd' : '#f0d8a0');
          b.position.set(s * 5.2 + s * -0.55, 4.0, lampZ); b.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2;
          g.add(b);
        }
      }
    }
    // string lights over the avenue
    const curves = [];
    const pole = (x,z) => new THREE.Vector3(x,6.19,z===64 ? 66.1 : z);
    for (let z = 112; z > 56; z -= 8) curves.push(stringLightCurve(pole(-5.2,z),pole(5.2,z-8),0.9), stringLightCurve(pole(5.2,z),pole(-5.2,z-8),0.9));
    g.add(buildStringLights(curves, { spacing: .82 }));
    // twin fountains outside the gate
    this.jets = [];
    for (const s of [-1, 1]) {
      const f = fountainBasin(0.7); f.position.set(s * 13, 0, 134); g.add(f);
      physics.circle(s * 13, 134, 3.2, -10, 3);
      const w = waterJets([{ origin: new THREE.Vector3(s * 13, 2.65, 134), dir: new THREE.Vector3(0, 1, 0), speed: 6.5, spread: 0.07, count: 300 },
        { origin: new THREE.Vector3(s * 13, 1.75, 134), dir: new THREE.Vector3(0, 1, 0), ring: 0.5, speed: 4, spread: 0.05, count: 360 }], { size: 0.12 });
      g.add(w); this.jets.push(w);
      ctx.audio?.addSpatial?.('fountain', new THREE.Vector3(s * 13, 1, 134));
    }
  }
  setName(name) {
    const txt = `欢迎来到 ${name} 的生日王国`;
    this.welcome.userData.setText(txt);
    this.welcome2.material = this.welcome.material;
  }
  toggleDoors(force) {
    this.doorTarget = force ?? (this.doorTarget ? 0 : 1);
    this.ctx.audio.sfx(this.doorTarget ? 'door' : 'doorClose');
  }
  setLampsLevel(k) { this.lamps.forEach(l => l.mat.color.copy(l.base).multiplyScalar(k)); }
  async revealLamps(dur = 4) {
    const t0 = performance.now();
    return new Promise(res => {
      const step = () => {
        const t = (performance.now() - t0) / 1000;
        this.lamps.forEach(l => l.mat.color.copy(l.base).multiplyScalar(Math.min(1, Math.max(0, (t - l.delay) * 2))));
        if (t < dur) requestAnimationFrame(step); else res();
      };
      step();
    });
  }
  update(dt, t, scale) {
    if (this.doorOpen !== this.doorTarget) {
      const dir = Math.sign(this.doorTarget - this.doorOpen);
      this.doorOpen = Math.min(1, Math.max(0, this.doorOpen + dir * dt / 2.6));
      const e = easeInOutCubic(this.doorOpen);
      this.doors[0].rotation.y = e * 1.75;
      this.doors[1].rotation.y = -e * 1.75;
      this.doorCollider.on = this.doorOpen < 0.6;
    }
    this.jets.forEach(j => j.userData.update(t, scale));
  }
}
