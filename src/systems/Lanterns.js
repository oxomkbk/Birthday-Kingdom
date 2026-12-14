// Sky lanterns (instanced, glowing) + Wish stars that join a personal constellation in the sky.
import * as THREE from 'three';
import { skyLanternGeometry } from '../world/props.js';
import { rng, rr, TAU, textTexture, FONT_CALLI } from '../utils/util.js';
import { tex } from '../utils/textures.js';

export class Lanterns {
  constructor(ctx, cap = 420) {
    this.ctx = ctx;
    this.cap = cap;
    const geo = skyLanternGeometry();
    const mat = new THREE.MeshBasicMaterial({ map: tex.lanternPaper(), side: THREE.DoubleSide, transparent: true, depthWrite: false });
    mat.color.setRGB(2.0, 1.6, 1.2);
    this.mesh = new THREE.InstancedMesh(geo, mat, cap);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false; this.mesh.count = 0;
    ctx.scene.add(this.mesh);
    // glow sprites as points
    this.glowPos = new Float32Array(cap * 3);
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(this.glowPos, 3).setUsage(THREE.DynamicDrawUsage));
    this.glow = new THREE.Points(gg, new THREE.PointsMaterial({ size: 2.4, map: tex.glow(), color: 0xff9a4a, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.glow.frustumCulled = false; ctx.scene.add(this.glow);
    this.items = [];
    this.d = new THREE.Object3D();
    // ambient lanterns drifting far away
    for (let i = 0; i < 40; i++) {
      const a = rng() * TAU, r = rr(150, 260);
      this.items.push({ p: new THREE.Vector3(Math.cos(a) * r, rr(30, 120), Math.sin(a) * r), v: rr(0.25, 0.6), ph: rng() * TAU, s: rr(1.6, 2.6), ambient: true, life: 1e9 });
    }
    // wish stars
    this.starPos = [];
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(600 * 3), 3));
    sg.setDrawRange(0, 0);
    this.wishStars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 7, sizeAttenuation: false, map: tex.sparkle(), color: 0xffe6b0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.wishStars.frustumCulled = false; this.wishStars.renderOrder = -5;
    ctx.sky.group.add(this.wishStars);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(1200 * 3), 3)); lg.setDrawRange(0, 0);
    this.wishLines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.wishLines.frustumCulled = false; this.wishLines.renderOrder = -5;
    ctx.sky.group.add(this.wishLines);
    this.constel = new THREE.Group(); ctx.sky.group.add(this.constel);
  }
  release(center, n = 50, radius = 30, opts = {}) {
    for (let i = 0; i < n; i++) {
      const a = rng() * TAU, r = Math.sqrt(rng()) * radius;
      this.items.push({ p: new THREE.Vector3(center.x + Math.cos(a) * r, (center.y || 0) + rr(0.5, 2), center.z + Math.sin(a) * r), v: rr(1.2, 2.4), ph: rng() * TAU, s: rr(0.8, 1.3), life: rr(40, 60), delay: (opts.stagger ?? 6) * rng() });
    }
    while (this.items.length > this.cap) { const k = this.items.findIndex(it => !it.ambient && !it.wish); if (k < 0) break; this.items.splice(k, 1); }
  }
  /** A single wish lantern that becomes a star in the sky constellation */
  wish(from, onStar, text = '') {
    const it = { p: from.clone(), v: 2.6, ph: rng() * TAU, s: 1.2, life: 26, wish: true, onStar };
    this.items.push(it);
    if (text) {
      // the wish, written in calligraphy on a glowing ribbon beneath the lantern
      const tx = Array.from(text); const label = tx.length > 16 ? tx.slice(0, 15).join('') + '…' : text;
      const tex = textTexture(label, { width: 1024, height: 160, size: 96, font: FONT_CALLI, weight: 400, color: '#fff0d0', glow: 'rgba(255,170,90,1)', glowBlur: 20 });
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, color: new THREE.Color(1.4, 1.3, 1.15) }));
      sp.scale.set(Math.min(6.4, 0.42 * Array.from(label).length + 0.8) * 1.0, 0.95, 1);
      this.ctx.scene.add(sp);
      it.label = sp;
    }
    return it;
  }
  setWishStars(n) {
    // deterministic positions forming a gentle arc in the south-west sky (above the sanctuary)
    const pos = this.wishStars.geometry.attributes.position;
    this.starPos = [];
    for (let i = 0; i < n; i++) {
      const t = i * 0.6180339 % 1, k = i / Math.max(1, n);
      const az = -2.25 + (t - 0.5) * 1.3, el = 0.42 + Math.sin(i * 1.7) * 0.12 + k * 0.05;
      const v = new THREE.Vector3(Math.cos(az) * Math.cos(el), Math.sin(el), -Math.sin(az) * Math.cos(el)).multiplyScalar(820);
      this.starPos.push(v); pos.setXYZ(i, v.x, v.y, v.z);
    }
    pos.needsUpdate = true; this.wishStars.geometry.setDrawRange(0, n);
    const lp = this.wishLines.geometry.attributes.position; let k = 0;
    for (let i = 1; i < n; i++) { const a = this.starPos[i - 1], b = this.starPos[i]; lp.setXYZ(k++, a.x, a.y, a.z); lp.setXYZ(k++, b.x, b.y, b.z); }
    lp.needsUpdate = true; this.wishLines.geometry.setDrawRange(0, k);
  }
  /** Draw a user-made constellation (normalized 0..1 points + edges) in the sky */
  setConstellation(data) {
    this.constel.clear();
    if (!data || !data.points?.length) return;
    const center = new THREE.Vector3(-0.45, 0.62, 0.62).normalize().multiplyScalar(800);
    const toC = center.clone().normalize().negate();
    const right = new THREE.Vector3(0, 1, 0).cross(toC).normalize(), up = toC.clone().cross(right).normalize().negate();
    const P = data.points.map(([x, y]) => center.clone().addScaledVector(right, (x - 0.5) * 260).addScaledVector(up, (0.5 - y) * 200));
    const sg = new THREE.BufferGeometry().setFromPoints(P);
    const stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 9, sizeAttenuation: false, map: tex.sparkle(), color: 0xfff0d0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    const lp = []; (data.edges || []).forEach(([a, b]) => { if (P[a] && P[b]) lp.push(P[a], P[b]); });
    const lines = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(lp), new THREE.LineBasicMaterial({ color: 0xc8d8ff, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
    [stars, lines].forEach(o => { o.frustumCulled = false; o.renderOrder = -5; this.constel.add(o); });
  }
  /** Sky-theme lanterns (万盏天灯): keeps roughly `k * 260` lanterns drifting over the kingdom. */
  setThemeDensity(k) { this.themeTarget = Math.round(k * 260); }
  _themeTick() {
    const want = this.themeTarget || 0;
    let have = 0; for (const it of this.items) if (it.theme) have++;
    if (have < want && this.items.length < this.cap) {
      for (let i = 0; i < Math.min(4, want - have); i++) {
        const a = rng() * TAU, r = rr(30, 210);
        this.items.push({ p: new THREE.Vector3(Math.cos(a) * r, rr(14, 120), Math.sin(a) * r), v: rr(0.8, 1.6), ph: rng() * TAU, s: rr(0.8, 1.4), life: 1e9, delay: rng() * 2, ambient: true, theme: true });
      }
    } else if (have > want) {
      const k = this.items.findIndex(it => it.theme); if (k >= 0) this.items.splice(k, 1);
    }
  }
  update(dt, t) {
    if ((this._tk = (this._tk || 0) + 1) % 6 === 0) this._themeTick();
    const d = this.d;
    let n = 0;
    const gp = this.glowPos;
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      if (it.delay > 0) { it.delay -= dt; continue; }
      it.life -= dt;
      if (it.label) { it.label.position.set(it.p.x, it.p.y - 1.0, it.p.z); it.label.material.opacity = Math.min(1, it.life / 5); }
      if (it.life <= 0 && !it.ambient) {
        if (it.label) { this.ctx.scene.remove(it.label); it.label.material.map.dispose(); it.label.material.dispose(); }
        if (it.wish && it.onStar) it.onStar(it.p.clone());
        this.items.splice(i, 1); continue;
      }
      if (it.ambient) { it.p.y += it.v * dt * 0.3; if (it.p.y > 150) it.p.y = 25; }
      else { it.p.y += it.v * dt; it.v = Math.min(it.v + dt * 0.05, 3.5); }
      it.p.x += Math.sin(t * 0.3 + it.ph) * dt * 0.6; it.p.z += Math.cos(t * 0.25 + it.ph) * dt * 0.6;
      const fade = it.ambient ? 1 : Math.min(1, it.life / 4);
      d.position.copy(it.p); d.rotation.set(Math.sin(t + it.ph) * 0.08, it.ph + t * 0.1, Math.cos(t * 0.8 + it.ph) * 0.08); d.scale.setScalar(it.s * fade);
      d.updateMatrix();
      if (n < this.cap) { this.mesh.setMatrixAt(n, d.matrix); gp[n * 3] = it.p.x; gp[n * 3 + 1] = it.p.y + 0.35 * it.s; gp[n * 3 + 2] = it.p.z; n++; }
    }
    this.mesh.count = n; this.mesh.instanceMatrix.needsUpdate = true;
    this.glow.geometry.setDrawRange(0, n); this.glow.geometry.attributes.position.needsUpdate = true;
    this.wishStars.material.size = 6 + Math.sin(t * 2) * 1.2;
  }
}
