// Camera Director: cinematic moves (fly-to, orbit, spline tours) used by the intro, ceremony and cinematic mode.
import * as THREE from 'three';
import { easeInOutCubic, clamp } from '../utils/util.js';

export class Director {
  constructor(ctx) { this.ctx = ctx; this.job = null; this.lookTarget = new THREE.Vector3(); }
  get busy() { return !!this.job; }
  cancel() { if (this.job) { const j = this.job; this.job = null; j.resolve(); } }
  _run(update, dur) {
    this.cancel();
    return new Promise(resolve => { this.job = { update, dur: Math.max(0.01, dur), t: 0, resolve }; });
  }
  flyTo(pos, target, dur = 3, ease = easeInOutCubic) {
    const cam = this.ctx.camera;
    const p0 = cam.position.clone();
    const q0 = cam.quaternion.clone();
    const m = new THREE.Matrix4().lookAt(pos, target, new THREE.Vector3(0, 1, 0));
    const q1 = new THREE.Quaternion().setFromRotationMatrix(m);
    return this._run(k => { const e = ease(k); cam.position.lerpVectors(p0, pos, e); cam.quaternion.slerpQuaternions(q0, q1, e); }, dur);
  }
  /** Spline tour: points & look targets */
  path(points, targets, dur = 10) {
    const cam = this.ctx.camera;
    const cp = new THREE.CatmullRomCurve3(points.map(p => p.clone()), false, 'centripetal');
    const ct = new THREE.CatmullRomCurve3(targets.map(p => p.clone()), false, 'centripetal');
    const q0 = cam.quaternion.clone();
    return this._run(k => {
      const e = easeInOutCubic(k);
      cam.position.copy(cp.getPoint(e));
      cam.lookAt(ct.getPoint(e));
      if (k < 0.08) { const q = cam.quaternion.clone(); cam.quaternion.slerpQuaternions(q0, q, k / 0.08); }
    }, dur);
  }
  orbit(center, radius, height, a0, a1, dur = 10, lookY = null) {
    const cam = this.ctx.camera;
    const tgt = center.clone(); if (lookY != null) tgt.y = lookY;
    return this._run(k => {
      const e = easeInOutCubic(k), a = a0 + (a1 - a0) * e;
      cam.position.set(center.x + Math.sin(a) * radius, height, center.z + Math.cos(a) * radius);
      cam.lookAt(tgt);
    }, dur);
  }
  hold(dur) { return this._run(() => {}, dur); }
  update(dt) {
    const j = this.job; if (!j) return;
    const slow = this.ctx.reduceMotion ? 0.7 : 1;
    j.t += dt * slow;
    const k = clamp(j.t / j.dur, 0, 1);
    j.update(k);
    if (k >= 1) { this.job = null; j.resolve(); }
  }
}
