// Mini-Game Manager: Balloon Pop (aim & click) and Gift Catch (walk under falling presents).
import * as THREE from 'three';
import { balloonGeometry, giftBox } from '../world/props.js';
import { rng, rr, TAU } from '../utils/util.js';

export class MiniGames {
  constructor(ctx) {
    this.ctx = ctx;
    this.active = null;
    const cols = [0xff7aa2, 0xffd36a, 0x9fd0ff, 0xc9a2ff, 0xffffff, 0x8af0c0].map(c => new THREE.Color(c));
    this.cols = cols;
    this.bMesh = new THREE.InstancedMesh(balloonGeometry(), new THREE.MeshPhysicalMaterial({ roughness: 0.2, clearcoat: 1, emissive: 0x221122 }), 40);
    this.bMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.bMesh.count = 0; this.bMesh.frustumCulled = false;
    ctx.scene.add(this.bMesh);
    const box = new THREE.BoxGeometry(0.6, 0.6, 0.6);
    this.gMesh = new THREE.InstancedMesh(box, new THREE.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 1, emissive: 0x332211, emissiveIntensity: 0.6 }), 40);
    this.gMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.gMesh.count = 0; this.gMesh.frustumCulled = false;
    ctx.scene.add(this.gMesh);
    this.ray = new THREE.Raycaster();
    ctx.renderer.domElement.addEventListener('pointerdown', e => this._shoot(e));
    this.d = new THREE.Object3D();
  }
  start(kind) {
    if (this.active) return;
    const booth = this.ctx.park.booths[kind === 'balloon' ? 'balloon' : 'catch'];
    this.active = kind; this.time = 30; this.score = 0; this.items = []; this.spawnT = 0;
    this.area = booth.pos.clone().addScaledVector(booth.front, kind === 'balloon' ? 9 : 5);
    this.booth = booth;
    const pl = this.ctx.player;
    pl.teleport(booth.pos.clone(), Math.atan2(-booth.front.x, -booth.front.z));
    if (kind === 'balloon') { pl.lookAt(this.area.clone().setY(3)); }
    this.ctx.ui.game({ title: kind === 'balloon' ? '🎯 气球射击' : '🎁 接礼物', score: 0, time: 30, hint: kind === 'balloon' ? '用准星瞄准气球，点击射击！' : '移动到礼物下方接住它们！' });
    this.ctx.audio.sfx('go');
  }
  stop() {
    if (!this.active) return;
    const kind = this.active, s = this.score;
    this.active = null; this.bMesh.count = 0; this.gMesh.count = 0;
    const good = kind === 'balloon' ? s >= 15 : s >= 10;
    this.ctx.ui.game(null);
    this.ctx.ui.showMessage(good ? '太棒了！' : '游戏结束', `${kind === 'balloon' ? '击中气球' : '接到礼物'}：${s} 个\n${good ? '你获得了一颗奖励星星 ⭐' : '再试一次，冲击更高分吧！'}`);
    this.ctx.progress.activity(kind === 'balloon' ? 'balloonGame' : 'catchGame');
    if (good) { this.ctx.progress.unlock('gamer'); this.ctx.progress.bonusStar(); this.ctx.audio.sfx('win'); this.ctx.confetti.burst(this.ctx.player.pos.clone().setY(3), 250, { speed: 5, up: 6 }); }
  }
  _shoot(e) {
    if (this.active !== 'balloon') return;
    const cam = this.ctx.camera;
    const ndc = this.ctx.player.locked ? new THREE.Vector2(0, 0) : new THREE.Vector2(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    this.ray.setFromCamera(ndc, cam);
    let best = null, bd = 1e9;
    for (const b of this.items) {
      if (b.popped) continue;
      const c = b.p.clone().add(new THREE.Vector3(0, 0.1, 0));
      const oc = this.ray.ray.origin.clone().sub(c);
      const bb = oc.dot(this.ray.ray.direction), cc = oc.lengthSq() - 0.75 * 0.75;
      const h = bb * bb - cc;
      if (h > 0) { const t = -bb - Math.sqrt(h); if (t > 0 && t < bd) { bd = t; best = b; } }
    }
    if (best) {
      best.popped = true; this.score++;
      this.ctx.magic.burst(best.p, 50, { speed: 5, color: [best.c.r, best.c.g, best.c.b], life: 0.9, size: 0.18, grav: 0.5 });
      this.ctx.audio.sfx('pop');
      this.ctx.ui.game({ score: this.score });
    }
  }
  update(dt, t) {
    if (!this.active) return;
    this.time -= dt;
    this.ctx.ui.game({ time: Math.max(0, Math.ceil(this.time)) });
    if (this.time <= 0) { this.stop(); return; }
    if (this.ctx.player.pos.distanceTo(this.booth.pos) > 25) { this.stop(); return; }
    const d = this.d;
    this.spawnT -= dt;
    if (this.active === 'balloon') {
      if (this.spawnT < 0) {
        this.spawnT = rr(0.35, 0.7);
        const side = new THREE.Vector3(this.booth.front.z, 0, -this.booth.front.x);
        this.items.push({ p: this.area.clone().addScaledVector(side, rr(-6, 6)).addScaledVector(this.booth.front, rr(-2, 4)).setY(0.5), v: rr(1.2, 2.4), c: this.cols[Math.floor(rng() * this.cols.length)], ph: rng() * TAU });
      }
      let n = 0;
      this.items = this.items.filter(b => !b.popped && b.p.y < 14);
      for (const b of this.items) {
        b.p.y += b.v * dt; b.p.x += Math.sin(t * 1.5 + b.ph) * dt * 0.6;
        d.position.copy(b.p); d.rotation.set(0, 0, Math.sin(t + b.ph) * 0.15); d.scale.setScalar(1.1); d.updateMatrix();
        this.bMesh.setMatrixAt(n, d.matrix); this.bMesh.setColorAt(n, b.c); n++;
      }
      this.bMesh.count = n; this.bMesh.instanceMatrix.needsUpdate = true; if (this.bMesh.instanceColor) this.bMesh.instanceColor.needsUpdate = true;
    } else {
      if (this.spawnT < 0) {
        this.spawnT = rr(0.6, 1.1);
        const a = rng() * TAU, r = Math.sqrt(rng()) * 7;
        this.items.push({ p: this.area.clone().add(new THREE.Vector3(Math.cos(a) * r, 16, Math.sin(a) * r)), v: rr(2.5, 4), c: this.cols[Math.floor(rng() * this.cols.length)], rot: rng() * TAU });
      }
      const pp = this.ctx.player.pos;
      let n = 0;
      this.items = this.items.filter(g => {
        g.p.y -= g.v * dt; g.rot += dt * 2;
        if (!g.caught && g.p.y < pp.y + 2.4 && g.p.y > pp.y && Math.hypot(g.p.x - pp.x, g.p.z - pp.z) < 1.5) {
          g.caught = true; this.score++; this.ctx.audio.sfx('chime');
          this.ctx.magic.burst(g.p, 40, { speed: 3, color: [1, 0.85, 0.5], life: 0.8, size: 0.15 });
          this.ctx.ui.game({ score: this.score });
          return false;
        }
        if (g.p.y < 0.3) { this.ctx.magic.burst(g.p, 10, { speed: 1, color: [0.6, 0.6, 0.8], life: 0.5, size: 0.1 }); return false; }
        return true;
      });
      for (const g of this.items) {
        d.position.copy(g.p); d.rotation.set(g.rot, g.rot * 0.7, 0); d.scale.setScalar(1); d.updateMatrix();
        this.gMesh.setMatrixAt(n, d.matrix); this.gMesh.setColorAt(n, g.c); n++;
      }
      this.gMesh.count = n; this.gMesh.instanceMatrix.needsUpdate = true; if (this.gMesh.instanceColor) this.gMesh.instanceColor.needsUpdate = true;
    }
  }
}
