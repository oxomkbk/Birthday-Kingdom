// Player Controller + Camera Manager: first-person, third-person (a glowing star-sprite companion),
// free-fly camera, seated / riding states, cinematic lock. Smooth, frame-rate independent, collision-aware.
import * as THREE from 'three';
import { clamp, damp, TAU } from '../utils/util.js';
import { tex } from '../utils/textures.js';

const EYE = 1.62, RADIUS = 0.38, HEIGHT = 1.75;

export class Player {
  constructor(ctx) {
    this.ctx = ctx;
    this.camera = ctx.camera;
    this.pos = new THREE.Vector3(0, 0, 150);
    this.vel = new THREE.Vector3();
    this.yaw = Math.PI; this.pitch = 0.02;
    this.view = 'first';       // first | third | free
    this.mode = 'locked';      // walk | seat | ride | locked (cinematic)
    this.onGround = true;
    this.flying = false;
    this.keys = new Set();
    this.settings = { sens: 1, invertY: false, speed: 1, bob: false };   // head bob off by default (Phase 6: steadier first-person view; toggle in settings)
    this.eyeY = EYE; this.smoothEye = new THREE.Vector3();
    this.joy = { x: 0, y: 0 };
    this.lookDelta = { x: 0, y: 0 };
    this.stepT = 0;
    this.freePos = new THREE.Vector3();
    this.thirdDist = 5.5;
    this._avatar();
    this._input();
  }
  _avatar() {
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 16), new THREE.MeshPhysicalMaterial({ color: 0xfff6ea, emissive: 0xffd9a0, emissiveIntensity: 1.6, roughness: 0.2, iridescence: 1 }));
    g.add(core);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.glow(), color: 0xffd8a0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.scale.set(1.6, 1.6, 1); g.add(halo);
    const wingMat = new THREE.MeshPhysicalMaterial({ color: 0xf6e8ff, transparent: true, opacity: 0.55, side: THREE.DoubleSide, emissive: 0xb8a0ff, emissiveIntensity: 0.8, iridescence: 1, depthWrite: false }); wingMat.forceSinglePass = true; // flat wings: one pass looks identical and avoids two extra shader variants compiled on the first switch to third person
    const ws = new THREE.Shape(); ws.moveTo(0, 0); ws.bezierCurveTo(0.2, 0.35, 0.65, 0.45, 0.6, 0.12); ws.bezierCurveTo(0.55, -0.05, 0.25, -0.1, 0, 0);
    const wg = new THREE.ShapeGeometry(ws, 12);
    this.wings = [1, -1].map(s => { const w = new THREE.Mesh(wg, wingMat); w.scale.x = s; g.add(w); return w; });
    // the avatar's glow lives in the scene, not in the avatar group: the avatar is hidden in first person and
    // while locked, and a hidden light would change the scene's light count (→ every lit shader recompiles)
    this.glow = new THREE.PointLight(0xffd8a8, 0, 8, 2); this.glow.userData.priority = -1000; this.ctx.scene.add(this.glow); // a managed slot (switched by intensity): an extra always-on light crosses the M2 light cliff
    g.visible = false;
    this.avatar = g;
    this.ctx.scene.add(g);
    this.trailT = 0;
  }
  _input() {
    const el = this.ctx.renderer.domElement;
    addEventListener('keydown', e => {
      if (e.target.closest && e.target.closest('input,textarea,select,[contenteditable]')) return;
      this.keys.add(e.code);
      if (e.code === 'Space' && !this.flying && this.mode === 'walk' && this.view !== 'free' && this.onGround) { this.vel.y = 5.2; this.onGround = false; this.ctx.audio?.sfx('jump'); }
    });
    addEventListener('keyup', e => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === el; this.ctx.bus.emit('pointerlock', this.locked); });
    el.addEventListener('click', () => {
      if (this.ctx.ui?.modalOpen || this.ctx.games?.active === 'balloon' || matchMedia('(pointer: coarse)').matches) return;
      if (!this.locked && this.mode !== 'locked' && this.ctx.started) el.requestPointerLock?.()?.catch?.(() => {});
    });
    addEventListener('mousemove', e => {
      if (this.locked) { this.lookDelta.x += e.movementX; this.lookDelta.y += e.movementY; }
      else if (this.dragging) { this.lookDelta.x += e.movementX * 1.4; this.lookDelta.y += e.movementY * 1.4; }
    });
    el.addEventListener('mousedown', e => { if (!this.locked && e.button === 0) this.dragging = true; });
    addEventListener('mouseup', () => (this.dragging = false));
    el.addEventListener('wheel', e => { if (this.view === 'third') this.thirdDist = clamp(this.thirdDist + e.deltaY * 0.005, 2.5, 12); }, { passive: true });
    // touch: right-half drag to look
    let lookId = null, lx = 0, ly = 0;
    el.addEventListener('touchstart', e => { for (const t of e.changedTouches) if (t.clientX > innerWidth * 0.4 && lookId === null) { lookId = t.identifier; lx = t.clientX; ly = t.clientY; } }, { passive: true });
    el.addEventListener('touchmove', e => { for (const t of e.changedTouches) if (t.identifier === lookId) { this.lookDelta.x += (t.clientX - lx) * 2.2; this.lookDelta.y += (t.clientY - ly) * 2.2; lx = t.clientX; ly = t.clientY; } }, { passive: true });
    el.addEventListener('touchend', e => { for (const t of e.changedTouches) if (t.identifier === lookId) lookId = null; }, { passive: true });
  }
  setView(v) {
    this.view = v;
    if (v === 'free') this.freePos.copy(this.camera.position);
    else if (this.prevView === 'free' && this.mode === 'walk') {
      // keep the walker where they were
    }
    this.prevView = v;
    this.avatar.visible = v === 'third' && this.mode !== 'locked';
    this.ctx.bus.emit('view', v);
  }
  // Unlike the photo camera, flight carries the player, map and interactions.
  toggleFlight() {
    const c = this.ctx;
    if (this.mode !== 'walk' || c.photoMode.active || c.ceremony.running || c.app.introRunning) return;
    if (this.flying) {
      const p = this.pos;
      const at = c.physics.landing(p, RADIUS, HEIGHT) || this.takeoff;
      const offset = Math.hypot(at.x - p.x, at.z - p.z);
      const angle=this.pitch;
      this.teleport(at);
      this.pitch=angle;
      c.ui.toast(offset > 1 ? '已在附近的安全地点降落' : '已降落 · 按 O 再次起飞', 1600);
      return;
    }
    if (c.secrets.inRealm || c.games.active || c.play.game || c.play.lightingMode) {
      c.ui.toast('请回到王国自由探索后再按 O 起飞',2200);
      return;
    }
    this.takeoff = c.physics.landing(this.pos, RADIUS, HEIGHT) || new THREE.Vector3(0,0,58);
    if (this.view === 'free') {
      this.pos.copy(this.freePos); this.pos.y -= EYE;
      this.setView('first');
    }
    this.vel.set(0, 0, 0);
    this.onGround = false;
    this.flying = true;
    c.ui.flightStatus(this.pos.y+EYE, false);
    this.lift = .42;
    c.bus.emit('flight', true);
    c.audio.sfx('chime');
  }
  endFlight() {
    if (!this.flying) return;
    this.flying = false; this.vel.set(0,0,0);
    this.ctx.bus.emit('flight', false);
  }
  teleport(p, yaw = this.yaw) {
    this.endFlight();
    this.pos.copy(p);
    this.pos.y = Math.max(p.y, this.ctx.physics.groundAt(p.x, p.z, p.y + 0.5));
    this.vel.set(0, 0, 0); this.yaw = yaw; this.pitch = 0;
    this.eyeY = EYE;
    this.onGround = Math.abs(this.pos.y-this.ctx.physics.groundAt(this.pos.x,this.pos.z,this.pos.y)) < .08;
    this.mode = 'walk';
    this.seat = null; this.rideState = null;
    this._snap = true;
    if (this.view === 'free') this.freePos.copy(this.pos).add(new THREE.Vector3(0, EYE, 0));
    this.ctx.bus.emit('mode', this.mode);
  }
  sit(p, yaw, opts = {}) {
    this.endFlight();
    this.mode = 'seat';
    this.seat = { p: p.clone(), yaw, follow: opts.follow, exit: opts.exit };
    this.yaw = yaw; this.pitch = opts.pitch ?? 0;
    this.ctx.ui.toast('按 E 或点击「起身」离开座位', 2600);
    this.ctx.bus.emit('mode', 'seat');
    this.ctx.progress.activity('sit');
  }
  stand() {
    if (this.mode === 'seat') {
      const s = this.seat; this.mode = 'walk';
      const fwd = new THREE.Vector3(Math.sin(s.yaw), 0, Math.cos(s.yaw));
      const at = s.exit || (s.follow ? s.follow() : s.p).clone().addScaledVector(fwd, 1.1);
      this.pos.set(at.x, this.ctx.physics.groundAt(at.x, at.z, at.y + 1), at.z);
      this.seat = null;
    } else if (this.mode === 'ride') {
      const r = this.rideState;
      if (r.canExit && !r.canExit()) { r.onBlocked?.(); return; }
      this.rideState = null; this.mode = 'walk'; r.onEnd?.();
    }
    this.ctx.bus.emit('mode', 'walk');
  }
  ride(opts) {
    this.endFlight();
    this.mode = 'ride';
    this.rideState = { ...opts, t: 0 };
    this.ctx.bus.emit('mode', 'ride');
    this.ctx.ui.toast(`正在乘坐${opts.label} · 按 E 或「下车」随时离开`, 3200);
  }
  lock(on) {
    if (on) { this.prevMode = this.mode === 'locked' ? this.prevMode : this.mode; this.mode = 'locked'; document.exitPointerLock?.(); this.glow.intensity = 0; this.avatar.visible = false; }
    else { this.mode = this.prevMode && this.prevMode !== 'locked' ? this.prevMode : 'walk'; this.avatar.visible = this.view === 'third'; this._snap = true; }
    this.ctx.bus.emit('mode', this.mode);
  }
  forward() { return new THREE.Vector3(-Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch)); }
  /** Camera faces direction (yaw): yaw=0 looks toward -z */
  lookAt(target) {
    const d = target.clone().sub(this.camera.position);
    this.yaw = Math.atan2(-d.x, -d.z); this.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
  }
  syncFromCamera() {
    const e = new THREE.Euler().setFromQuaternion(this.camera.quaternion, 'YXZ');
    this.yaw = e.y; this.pitch = e.x;
  }

  update(dt) {
    const cam = this.camera;
    if (this.mode === 'locked') { this.lookDelta.x = this.lookDelta.y = 0; return; }
    // look
    const s = 0.0022 * this.settings.sens;
    this.yaw -= this.lookDelta.x * s;
    this.pitch -= this.lookDelta.y * s * (this.settings.invertY ? -1 : 1);
    this.lookDelta.x = this.lookDelta.y = 0;
    // keyboard look for accessibility
    if (this.keys.has('ArrowLeft')) this.yaw += dt * 1.8;
    if (this.keys.has('ArrowRight')) this.yaw -= dt * 1.8;
    if (this.keys.has('ArrowUp') && this.view === 'free') this.pitch += dt * 1.2;
    if (this.keys.has('ArrowDown') && this.view === 'free') this.pitch -= dt * 1.2;
    this.pitch = clamp(this.pitch, -1.45, 1.45);
    const inp = (this._inp || (this._inp = new THREE.Vector2())).set(
      (this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('KeyA') ? 1 : 0) + this.joy.x,
      (this.keys.has('KeyW') || (this.keys.has('ArrowUp') && this.view !== 'free') ? 1 : 0) - (this.keys.has('KeyS') || (this.keys.has('ArrowDown') && this.view !== 'free') ? 1 : 0) - this.joy.y,
    );
    if (inp.lengthSq() > 1) inp.normalize();
    const run = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.joyRun;
    const sinY = Math.sin(this.yaw), cosY = Math.cos(this.yaw);

    if (this.mode === 'seat') {
      const p = this.seat.follow ? this.seat.follow() : this.seat.p;
      cam.position.lerp(this._tv().set(p.x, p.y + 0.85, p.z), this._snap ? 1 : 1 - Math.exp(-dt * 10)); this._snap = false;
      this._applyRot(); this.avatar.visible = false;
      return;
    }
    if (this.mode === 'ride') {
      const r = this.rideState; r.t += dt;
      r.update?.(dt, this);                       // vehicles: steering, physics, view-follow
      if (this.rideState !== r) return;
      cam.position.copy(r.pos());
      if (r.orient) r.orient(cam, this); else this._applyRot();
      this.avatar.visible = false;
      if (r.duration && r.t > r.duration) this.stand();
      return;
    }
    if (this.view === 'free') {
      const sp = (run ? 30 : 12) * this.settings.speed;
      const f = this.forward(), right = this._tv().set(cosY, 0, -sinY);
      this.freePos.addScaledVector(f, inp.y * sp * dt).addScaledVector(right, inp.x * sp * dt);
      if (this.keys.has('Space')) this.freePos.y += sp * dt;
      if (this.keys.has('KeyC') || this.keys.has('ControlLeft')) this.freePos.y -= sp * dt;
      this.freePos.y = Math.max(this.freePos.y, this.ctx.physics.terrain(this.freePos.x, this.freePos.z) + 0.3);
      cam.position.lerp(this.freePos, 1 - Math.exp(-dt * 12));
      this._applyRot();
      return;
    }
    if (this.flying) {
      const p = this.pos;
      const down = this.keys.has('KeyC');
      const up = this.keys.has('Space');
      const sp = (run ? 44 : 14) * this.settings.speed;
      const d = this._tv().set(inp.x*cosY - inp.y*sinY*Math.cos(this.pitch),
        inp.y*Math.sin(this.pitch) + Number(up) - Number(down),
        -inp.x*sinY - inp.y*cosY*Math.cos(this.pitch)).clampLength(0,1).multiplyScalar(sp);
      if (this.lift > 0 && !down && !up) d.y = Math.max(d.y, 4.8);
      this.lift -= dt;
      this.vel.lerp(d, 1-Math.exp(-dt*11));
      p.addScaledVector(this.vel, dt);
      const physics = this.ctx.physics;
      const r = Math.hypot(p.x,p.z), bound = physics.worldRadius - .6;
      if (r > bound) { p.x *= bound/r; p.z *= bound/r; }
      p.y = clamp(p.y, Math.max(0, physics.terrain(p.x,p.z)), 96);
      this.ctx.ui.flightStatus(p.y + EYE, run);
    } else {
      // walking
      const maxSp = (run ? 9.5 : 4.6) * this.settings.speed;
      const wish = this._tv().set(inp.x * cosY - inp.y * sinY, 0, -inp.x * sinY - inp.y * cosY).multiplyScalar(maxSp);
      const accel = this.onGround ? 14 : 3;
      this.vel.x = damp(this.vel.x, wish.x, accel, dt);
      this.vel.z = damp(this.vel.z, wish.z, accel, dt);
      this.vel.y -= 14 * dt;
      const steps = Math.ceil(Math.max(Math.abs(this.vel.x), Math.abs(this.vel.z)) * dt / 0.25) || 1;
      for (let i = 0; i < steps; i++) {
        this.pos.x += this.vel.x * dt / steps; this.pos.z += this.vel.z * dt / steps;
        this.ctx.physics.resolve(this.pos, RADIUS, this.pos.y, HEIGHT);
      }
      this.pos.y += this.vel.y * dt;
      const gh = this.ctx.physics.groundAt(this.pos.x, this.pos.z, this.pos.y);
      if (this.pos.y <= gh) { const was = this.onGround; this.pos.y = gh; this.vel.y = 0; this.onGround = true; if (!was) this.ctx.audio?.sfx('land'); }
      else if (this.pos.y - gh < 0.08 && this.vel.y <= 0) { this.pos.y = gh; this.vel.y = 0; this.onGround = true; }
      else this.onGround = false;
      if (this.pos.y < -30) this.teleport(new THREE.Vector3(0, 0, 42), Math.PI);
      // footsteps & head bob
      const speed = Math.hypot(this.vel.x, this.vel.z);
      if (this.onGround && speed > 0.5) {
        this.stepT += dt * speed * 0.42;
        if (this.stepT > 1) { this.stepT = 0; this.ctx.audio?.sfx('step', { surface: this.ctx.surfaceType?.(this.pos) }); }
      }
    }
    const hs = Math.hypot(this.vel.x,this.vel.z);
    const bob = !this.flying && this.settings.bob && !this.ctx.reduceMotion ? Math.sin(this.stepT * Math.PI * 2) * Math.min(hs, 6) * 0.006 : 0;
    // smooth stepping up stairs
    const eyeTarget = this._tv().set(this.pos.x, this.pos.y + EYE + bob, this.pos.z);
    if (this._snap) { this.smoothEye.copy(eyeTarget); this._snap = false; }
    this.smoothEye.x = eyeTarget.x; this.smoothEye.z = eyeTarget.z;
    this.smoothEye.y = damp(this.smoothEye.y, eyeTarget.y, this.vel.y !== 0 ? 30 : 16, dt);
    if (this.view === 'third') {
      const a = this.avatar;
      a.visible = true;
      a.position.set(this.smoothEye.x, this.smoothEye.y - 0.45 + Math.sin(performance.now() * 0.003) * 0.08, this.smoothEye.z);
      a.rotation.y = this.yaw;
      this.glow.position.copy(a.position); this.glow.intensity = 8;
      const flap = Math.sin(performance.now() * 0.012) * 0.6;
      this.wings[0].rotation.y = -0.4 + flap; this.wings[1].rotation.y = 0.4 - flap;
      const back = new THREE.Vector3(Math.sin(this.yaw) * Math.cos(this.pitch), -Math.sin(this.pitch) + 0.35, Math.cos(this.yaw) * Math.cos(this.pitch)).normalize();
      const want = a.position.clone().addScaledVector(back, this.thirdDist);
      want.y = Math.max(want.y, this.ctx.physics.groundAt(want.x, want.z, want.y + 2) + 0.4);
      cam.position.lerp(want, 1 - Math.exp(-dt * 12));
      cam.lookAt(a.position.clone().add(new THREE.Vector3(0, 0.4, 0)));
      this.trailT += dt;
      if (hs > 1 && this.trailT > 0.04) { this.trailT = 0; this.ctx.magic.spawn(a.position.x, a.position.y, a.position.z, (Math.random() - 0.5) * 0.4, 0.2, (Math.random() - 0.5) * 0.4, 1, 0.8, 0.5, 0.9, 0.08, 1, -0.05, 0.3); }
    } else {
      this.avatar.visible = false; this.glow.intensity = 0;
      cam.position.copy(this.smoothEye);
      this._applyRot();
    }
  }
  /** Reusable temporary vectors (ring of 4) — no per-frame allocation in the movement path. */
  _tv() { const r = this._tvr || (this._tvr = [0, 0, 0, 0].map(() => new THREE.Vector3())); this._tvi = ((this._tvi || 0) + 1) & 3; return r[this._tvi]; }
  _applyRot() { this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ'); }
}
