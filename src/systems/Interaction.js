// Interaction Manager: proximity + view-cone targeting, contextual prompts, navigation markers.
import * as THREE from 'three';
import { tex } from '../utils/textures.js';

export class Interaction {
  constructor(ctx) {
    this.ctx = ctx;
    this.items = [];
    this.current = null;
    this.markers = new THREE.Group();
    ctx.scene.add(this.markers);
    this.markerMat = new THREE.SpriteMaterial({ map: tex.sparkle(), color: 0xffe2a8, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9 });
    // focus highlight: a soft golden halo on the ground under whatever "E" would activate
    const ringMat = new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: 'uniform float uT; varying vec2 vUv; void main(){ vec2 p = vUv*2.0-1.0; float r = length(p); float ring = exp(-pow((r-0.82)*14.0,2.0)); float pulse = exp(-pow((r - fract(uT*0.6))*10.0,2.0))*(1.0-r); float dash = 0.6+0.4*step(0.5, fract(atan(p.y,p.x)*3.183 + uT*0.4)); gl_FragColor = vec4(vec3(1.0,0.78,0.45)*(ring*dash*1.4 + pulse*0.8), 1.0); }',
    });
    this.halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), ringMat);
    this.halo.visible = false; this.halo.renderOrder = 5;
    ctx.scene.add(this.halo);
    addEventListener('keydown', e => {
      if (e.target.closest && e.target.closest('input,textarea,select')) return;
      if (e.code === 'KeyE' || e.code === 'Enter') this.trigger();
    });
  }
  add(item) {
    item.radius = item.radius || 3;
    const m = new THREE.Sprite(this.markerMat);
    m.position.copy(item.pos).add(new THREE.Vector3(0, 0.9, 0));
    m.scale.setScalar(0.55);
    m.visible = false;
    this.markers.add(m);
    item.marker = m;
    this.items.push(item);
    return item;
  }
  label(it) { return typeof it.label === 'function' ? it.label() : it.label; }
  trigger() {
    const pl = this.ctx.player;
    if (this.ctx.ui?.modalOpen || pl.mode === 'locked') return;
    if (pl.mode === 'seat' || pl.mode === 'ride') { pl.stand(); return; }
    if (this.current) {
      this.ctx.audio?.sfx('click');
      try { this.current.action(); } catch (e) { console.error(e); }
    }
  }
  update(dt, t) {
    const pl = this.ctx.player;
    const cam = this.ctx.camera;
    const eye = pl.view === 'third' ? pl.avatar.position : cam.position;
    const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd);
    let best = null, bestScore = 1e9;
    const showMarkers = pl.mode !== 'locked' && !this.ctx.photoMode?.active && this.ctx.uiVisible !== false;
    const tmp = new THREE.Vector3();
    for (const it of this.items) {
      const en = !it.enabled || it.enabled();
      const d = tmp.copy(it.pos).sub(eye);
      const dist = d.length();
      it.marker.visible = showMarkers && en && dist < 28 && dist > 1.2;
      if (it.marker.visible) { const s = 0.4 + 0.12 * Math.sin(t * 3 + it.pos.x); it.marker.scale.setScalar(s * Math.min(1, dist / 6 + 0.3)); it.marker.position.y = it.pos.y + 0.9 + Math.sin(t * 2 + it.pos.z) * 0.08; }
      if (!en || pl.mode !== 'walk' || dist > it.radius + 1.0) continue;
      const flat = Math.hypot(it.pos.x - pl.pos.x, it.pos.z - pl.pos.z);
      if (flat > it.radius) continue;
      const facing = d.normalize().dot(fwd);
      if (facing < 0.1 && flat > 1.6) continue;
      const score = flat * (1.6 - facing);
      if (score < bestScore) { bestScore = score; best = it; }
    }
    if (pl.mode === 'seat' || pl.mode === 'ride') {
      this._virt = this._virt || { icon: '↩️', action: () => pl.stand(), virtual: true };
      this._virt.label = pl.mode === 'seat' ? '起身' : '下车 / 离开';
      best = this._virt;
    }
    const h = this.halo;
    h.visible = !!best && !best.virtual && showMarkers;
    if (h.visible) {
      const r = Math.min(3.2, Math.max(1.1, (best.radius || 3) * 0.45));
      h.position.set(best.pos.x, this.ctx.physics.groundAt(best.pos.x, best.pos.z, best.pos.y + 0.5) + 0.06, best.pos.z);
      h.scale.setScalar(r * 2 * (1 + 0.04 * Math.sin(t * 4)));
      h.material.uniforms.uT.value = t;
    }
    if (best !== this.current || (best && this._lastLabel !== this.label(best))) {
      if (best && !best.virtual && best !== this.current) this.ctx.audio?.sfx?.('hover');
      this.current = best;
      this._lastLabel = best ? this.label(best) : null;
      this.ctx.ui?.prompt(best ? { label: this._lastLabel, icon: best.icon } : null);
    }
  }
}
