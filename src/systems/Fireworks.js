// Fireworks Manager: rockets with trails, nine burst types, synchronized scene lighting & sound,
// and SkyText — crisp, readable Chinese/Latin text formed by thousands of golden particles.
import * as THREE from 'three';
import { ParticlePool } from './Particles.js';
import { rng, rr, TAU, sampleTextPoints, FONT_SERIF, FONT_CALLI, ensureFont, sleep } from '../utils/util.js';

const PALETTES = {
  gold: [[1, 0.78, 0.35], [1, 0.9, 0.6]], champagne: [[1, 0.88, 0.62], [1, 0.95, 0.85]],
  pink: [[1, 0.45, 0.7], [1, 0.7, 0.85]], lavender: [[0.75, 0.55, 1], [0.9, 0.8, 1]],
  romance: [[1, 0.5, 0.75], [0.75, 0.55, 1]], ice: [[0.6, 0.8, 1], [1, 1, 1]], rose: [[1, 0.35, 0.45], [1, 0.75, 0.8]],
  mint: [[0.5, 1, 0.8], [0.9, 1, 0.95]],
};
export const TYPES = ['willow', 'chrysanthemum', 'multi', 'heart', 'star', 'flower', 'romance', 'champagne', 'ring', 'palm'];
export const TYPE_NAMES = { willow: '金色垂柳', chrysanthemum: '菊花', multi: '多层球形', heart: '爱心', star: '星形', flower: '花朵', romance: '粉紫浪漫', champagne: '香槟金', ring: '光环', palm: '棕榈' };

export class Fireworks {
  constructor(ctx, cap) {
    this.ctx = ctx;
    this.pool = new ParticlePool(ctx.scene, cap, { name: 'fireworks', sizeMul: 1 });
    this.rockets = [];
    this.light = new THREE.PointLight(0xffd0a0, 0, 400, 1.2);
    ctx.scene.add(this.light);
    this.lightCol = new THREE.Color();
    this.texts = [];
    this.flashScale = 1;
  }
  launch(type = 'chrysanthemum', from = null, to = null, opts = {}) {
    const start = from ? from.clone() : new THREE.Vector3(rr(-60, 60), 0, rr(-120, -60));
    const end = to ? to.clone() : start.clone().add(new THREE.Vector3(rr(-10, 10), rr(55, 85), rr(-10, 10)));
    const T = opts.fuse || rr(1.3, 1.8);
    const vel = end.clone().sub(start).divideScalar(T);
    vel.y += 0.5 * 9.8 * 0.35 * T;
    this.rockets.push({ p: start, v: vel, t: 0, T, type, opts, trailT: 0 });
    const d = start.distanceTo(this.ctx.camera.position);
    this.ctx.audio.sfx('launch', { vol: Math.min(1, 60 / d) });
  }
  explode(type, p, opts = {}) {
    const P = this.pool;
    const pal = PALETTES[opts.palette] || PALETTES[{ willow: 'gold', champagne: 'champagne', romance: 'romance', heart: 'pink', star: 'gold', flower: 'romance', ring: 'lavender', palm: 'gold', multi: 'ice', chrysanthemum: ['pink', 'lavender', 'gold', 'rose', 'mint', 'ice'][Math.floor(rng() * 6)] }[type]];
    const cam = this.ctx.camera;
    const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0).setY(0).normalize();
    const up = new THREE.Vector3(0, 1, 0);
    const sc = opts.scale || 1;
    const sph = (n, speed, col, life, size, drag, grav, flick = 0, trail = 0) => {
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n * 2 - 1, a = i * 2.39996, s = Math.sqrt(1 - u * u);
        const sp = speed * sc * (0.94 + rng() * 0.12);
        const c = col[i % col.length];
        P.spawn(p.x, p.y, p.z, s * Math.cos(a) * sp, u * sp, s * Math.sin(a) * sp, c[0] * 1.6, c[1] * 1.6, c[2] * 1.6, life * (0.85 + rng() * 0.3), size, drag, grav, flick, trail);
      }
    };
    const shape = (pts, speed, col, life, size) => {
      pts.forEach(([x, y], i) => {
        const v = right.clone().multiplyScalar(x * speed * sc).addScaledVector(up, y * speed * sc);
        const c = col[i % col.length];
        P.spawn(p.x, p.y, p.z, v.x, v.y, v.z, c[0] * 1.7, c[1] * 1.7, c[2] * 1.7, life, size, 1.1, 0.12, 0.05, 0);
      });
    };
    let flash = 1;
    switch (type) {
      case 'willow': sph(150, 15, pal, 4.0, 0.55, 0.9, 0.55, 0.1, 0.55); flash = 1.2; break;
      case 'chrysanthemum': sph(260, 24, pal, 2.2, 0.5, 1.6, 0.4, 0.05, 0.35); break;
      case 'multi': sph(220, 26, PALETTES.ice, 2.0, 0.5, 1.6, 0.35); sph(160, 16, PALETTES.pink, 2.3, 0.5, 1.6, 0.35); sph(90, 8, PALETTES.gold, 2.4, 0.55, 1.6, 0.3); flash = 1.4; break;
      case 'heart': {
        const pts = []; for (let i = 0; i < 160; i++) { const t = i / 160 * TAU; pts.push([16 * Math.pow(Math.sin(t), 3) / 16, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16]); }
        shape(pts, 22, PALETTES.pink, 2.6, 0.55); sph(40, 5, PALETTES.pink, 1.6, 0.4, 2, 0.3); break;
      }
      case 'star': {
        const pts = []; for (let k = 0; k < 5; k++) for (let i = 0; i < 30; i++) { const a0 = k / 5 * TAU + Math.PI / 2, a1 = (k + 0.5) / 5 * TAU + Math.PI / 2, a2 = (k + 1) / 5 * TAU + Math.PI / 2; const t = i / 30; const [ax, ay] = [Math.cos(a0), Math.sin(a0)], [bx, by] = [Math.cos(a1) * 0.42, Math.sin(a1) * 0.42], [cx, cy] = [Math.cos(a2), Math.sin(a2)]; pts.push(t < 0.5 ? [ax + (bx - ax) * t * 2, ay + (by - ay) * t * 2] : [bx + (cx - bx) * (t - 0.5) * 2, by + (cy - by) * (t - 0.5) * 2]); }
        shape(pts, 24, PALETTES.gold, 2.6, 0.55); break;
      }
      case 'flower': {
        const pts = []; for (let i = 0; i < 220; i++) { const t = i / 220 * TAU, r = Math.abs(Math.cos(2.5 * t)) * 0.85 + 0.15; pts.push([Math.cos(t) * r, Math.sin(t) * r]); }
        shape(pts, 22, pal, 2.6, 0.5); sph(50, 5, PALETTES.gold, 1.8, 0.45, 2, 0.3); flash = 1.1; break;
      }
      case 'romance': sph(200, 22, PALETTES.romance, 2.4, 0.5, 1.5, 0.35, 0.05, 0.25); break;
      case 'champagne': sph(240, 20, PALETTES.champagne, 2.8, 0.4, 1.3, 0.4, 0.55, 0.2); flash = 1.3; setTimeout(() => this._crackle(p, 120), 900); break;
      case 'ring': {
        const axis = new THREE.Vector3(rr(-0.5, 0.5), 1, rr(-0.5, 0.5)).normalize();
        const a1 = new THREE.Vector3(1, 0, 0).cross(axis).normalize(), a2 = axis.clone().cross(a1);
        for (let i = 0; i < 140; i++) { const a = i / 140 * TAU; const v = a1.clone().multiplyScalar(Math.cos(a)).addScaledVector(a2, Math.sin(a)).multiplyScalar(22 * sc); const c = pal[i % 2]; P.spawn(p.x, p.y, p.z, v.x, v.y, v.z, c[0] * 1.7, c[1] * 1.7, c[2] * 1.7, 2.4, 0.5, 1.4, 0.3, 0, 0); }
        sph(60, 6, PALETTES.gold, 1.8, 0.4, 2, 0.3); break;
      }
      case 'palm': for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; for (let i = 0; i < 18; i++) { const sp = (10 + i * 0.9) * sc; P.spawn(p.x, p.y, p.z, Math.cos(a) * sp * 0.9, sp * 0.45 + 3, Math.sin(a) * sp * 0.9, 1.7, 1.3, 0.6, 3.2, 0.55, 1.0, 0.6, 0.1, 0.4); } } flash = 1.2; break;
      default: sph(200, 20, pal, 2.2, 0.5, 1.6, 0.4);
    }
    const c = pal[0];
    const f = (opts.flash ?? 1) * flash * this.flashScale;
    this.lightCol.setRGB(c[0], c[1], c[2]);
    this.light.color.copy(this.lightCol); this.light.position.copy(p);
    this.light.intensity = Math.max(this.light.intensity, 1400 * f);
    this.ctx.sky.flash.r += c[0] * 0.08 * f; this.ctx.sky.flash.g += c[1] * 0.08 * f; this.ctx.sky.flash.b += c[2] * 0.08 * f;
    this.ctx.audio.sfx('boom', { dist: p.distanceTo(this.ctx.camera.position), crackle: type === 'champagne' || type === 'willow', vol: opts.vol ?? 1 });
  }
  _crackle(p, n) { for (let i = 0; i < n; i++) { const o = new THREE.Vector3(rr(-14, 14), rr(-16, 6), rr(-14, 14)); this.pool.spawn(p.x + o.x, p.y + o.y, p.z + o.z, 0, -1, 0, 2, 1.9, 1.6, rr(0.08, 0.25), 0.7, 0, 0, 0.5, 0); } }
  /** A salvo of `n` mixed shells above a point */
  salvo(n = 5, around = new THREE.Vector3(0, 0, -40), types = null) {
    for (let i = 0; i < n; i++) setTimeout(() => {
      const type = types ? types[i % types.length] : TYPES[Math.floor(rng() * TYPES.length)];
      const from = around.clone().add(new THREE.Vector3(rr(-30, 30), 0, rr(-20, 20)));
      this.launch(type, from, from.clone().add(new THREE.Vector3(rr(-6, 6), rr(50, 80), rr(-6, 6))));
    }, i * rr(250, 500));
  }
  /** Form text in the sky, facing the camera. Returns a promise resolved once readable. */
  async skyText(text, { center = null, width = 110, color = [1, 0.82, 0.45], hold = 7, font = FONT_SERIF, weight = 900, from = null } = {}) {
    await ensureFont(text, ['Noto Serif SC', 'Ma Shan Zheng']);
    const pr = this.ctx.quality.particleScale;
    const { points, aspect } = sampleTextPoints(text, { font, weight, step: pr < 0.6 ? 5 : 4, maxPoints: Math.round(9000 * Math.max(0.5, pr)) });
    const cam = this.ctx.camera;
    const c = center || cam.position.clone().add(cam.getWorldDirection(new THREE.Vector3()).setY(0).normalize().multiplyScalar(150)).setY(75);
    const toCam = cam.position.clone().sub(c); toCam.y = 0; toCam.normalize();
    const right = new THREE.Vector3(0, 1, 0).cross(toCam).normalize();
    const up = new THREE.Vector3(0, 1, 0);
    const scale = width / aspect;
    const N = points.length;
    const pos = new Float32Array(N * 3), start = new Float32Array(N * 3), target = new Float32Array(N * 3), seed = new Float32Array(N);
    const origin = from || c.clone().add(new THREE.Vector3(0, -10, 0));
    points.forEach(([x, y], i) => {
      const tp = c.clone().addScaledVector(right, x * scale).addScaledVector(up, y * scale);
      target.set([tp.x, tp.y, tp.z], i * 3);
      start.set([origin.x + rr(-2, 2), origin.y + rr(-2, 2), origin.z + rr(-2, 2)], i * 3);
      seed[i] = rng();
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(start.slice(), 3));
    g.setAttribute('aStart', new THREE.BufferAttribute(start, 3));
    g.setAttribute('aTarget', new THREE.BufferAttribute(target, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    const u = { uT: { value: 0 }, uHold: { value: hold }, uScale: { value: 600 }, uColor: { value: new THREE.Vector3(...color) }, uSize: { value: Math.max(0.55, scale * 0.0062) * 1.0 }, uTime: { value: 0 } };
    const m = new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: `attribute vec3 aStart; attribute vec3 aTarget; attribute float aSeed; uniform float uT,uHold,uScale,uSize,uTime; varying float vA; varying float vS;
        void main(){
          float travel = 2.2; float k = clamp((uT - aSeed*0.6)/travel, 0.0, 1.0); float e = 1.0 - pow(1.0-k, 3.0);
          vec3 mid = mix(aStart, aTarget, 0.5) + vec3(sin(aSeed*40.0)*18.0, 10.0 + cos(aSeed*30.0)*8.0, cos(aSeed*50.0)*18.0);
          vec3 p = mix(mix(aStart, mid, e), mix(mid, aTarget, e), e);
          float rel = max(0.0, uT - (travel + 0.6 + uHold));
          p.y -= rel*rel*1.6 + rel*2.0*aSeed; p.x += sin(aSeed*20.0+uT)*rel*1.2;
          p += vec3(sin(uTime*2.0+aSeed*60.0), cos(uTime*1.7+aSeed*40.0), 0.0)*0.08*k;
          vA = smoothstep(0.0,0.2,k) * (1.0 - smoothstep(0.0, 3.0, rel)); vS = aSeed;
          vec4 mv = modelViewMatrix*vec4(p,1.0); gl_Position = projectionMatrix*mv;
          gl_PointSize = uSize*uScale/max(-mv.z,1.0)*(0.85 + 0.3*sin(uTime*6.0+aSeed*80.0));
        }`,
      fragmentShader: `uniform vec3 uColor; varying float vA; varying float vS; void main(){ vec2 p = gl_PointCoord-0.5; float d = dot(p,p)*4.0; float a = exp(-d*3.5)+exp(-d*14.0)*0.8; if(a*vA<0.01) discard;
        vec3 c = mix(uColor, vec3(1.0,0.97,0.9), exp(-d*14.0)*0.7); gl_FragColor = vec4(c*a*vA*1.5,1.0); }`,
    });
    const pts = new THREE.Points(g, m);
    pts.frustumCulled = false; pts.renderOrder = 8;
    this.ctx.scene.add(pts);
    const item = { pts, u, life: 2.2 + 0.6 + hold + 3.5 };
    this.texts.push(item);
    // sparkle burst at origin + glow light
    this.pool.burst(origin, 160, { speed: 16, color: [[1, 0.85, 0.5], [1, 1, 1]], life: 1.6, size: 0.6, drag: 1.4, grav: 0.2 });
    this.light.position.copy(c); this.light.color.setRGB(...color); this.light.intensity = 1800 * this.flashScale;
    this.ctx.audio.sfx('boom', { dist: c.distanceTo(cam.position), crackle: true });
    await sleep(2600);
  }
  update(dt, t) {
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.t += dt;
      r.v.y -= 9.8 * 0.35 * dt;
      r.p.addScaledVector(r.v, dt);
      r.trailT += dt;
      while (r.trailT > 0.012) { r.trailT -= 0.012; this.pool.spawn(r.p.x + rr(-0.1, 0.1), r.p.y, r.p.z + rr(-0.1, 0.1), rr(-0.6, 0.6), rr(-2, -0.5), rr(-0.6, 0.6), 1.4, 0.95, 0.6, rr(0.4, 0.8), 0.35, 2.5, 0.4, 0.4, 0); }
      if (r.t >= r.T) { this.rockets.splice(i, 1); this.explode(r.type, r.p, r.opts); }
    }
    this.pool.update(dt, this.ctx.camera, this.ctx.renderer);
    this.light.intensity *= Math.exp(-dt * 5);
    const scale = this.pool.u.uScale.value;
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const it = this.texts[i];
      it.u.uT.value += dt; it.u.uTime.value = t; it.u.uScale.value = scale;
      if (it.u.uT.value > it.life) { this.ctx.scene.remove(it.pts); it.pts.geometry.dispose(); it.pts.material.dispose(); this.texts.splice(i, 1); }
    }
  }
  clear() { this.rockets.length = 0; this.texts.forEach(it => { this.ctx.scene.remove(it.pts); it.pts.geometry.dispose(); }); this.texts.length = 0; }
}
