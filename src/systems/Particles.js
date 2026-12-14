// Particle Manager: CPU spark pool (fireworks/magic), GPU ambient motes (fireflies, petals, golden dust),
// GPU water jets, and instanced confetti.
import * as THREE from 'three';
import { rng, rr, TAU } from '../utils/util.js';
import { tex } from '../utils/textures.js';

function uploadPrefix(attr, count) {
  attr.clearUpdateRanges();
  attr.addUpdateRange(0, count * attr.itemSize);
  attr.needsUpdate = true;
}

export class ParticlePool {
  constructor(scene, cap = 20000, { name = 'sparks', sizeMul = 1 } = {}) {
    this.cap = cap; this.hw = 0; this.next = 0;
    this.p = new Float32Array(cap * 3); this.v = new Float32Array(cap * 3); this.c = new Float32Array(cap * 3);
    this.life = new Float32Array(cap); this.max = new Float32Array(cap); this.size = new Float32Array(cap);
    this.drag = new Float32Array(cap); this.grav = new Float32Array(cap); this.flick = new Float32Array(cap); this.trail = new Float32Array(cap);
    this.oc = new Float32Array(cap * 3); this.os = new Float32Array(cap);
    const g = new THREE.BufferGeometry();
    this.aPos = new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage);
    this.aCol = new THREE.BufferAttribute(this.oc, 3).setUsage(THREE.DynamicDrawUsage);
    this.aSize = new THREE.BufferAttribute(this.os, 1).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.aPos); g.setAttribute('color', this.aCol); g.setAttribute('size', this.aSize);
    g.setDrawRange(0, 0);
    this.u = { uScale: { value: 600 }, uMul: { value: sizeMul } };
    const m = new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: `attribute float size; attribute vec3 color; uniform float uScale,uMul; varying vec3 vC;
        void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); gl_Position = projectionMatrix*mv; vC = color;
          gl_PointSize = clamp(size*uMul*uScale/max(-mv.z,0.1), 0.0, 64.0); if(size<=0.0) gl_PointSize=0.0; }`,
      fragmentShader: `varying vec3 vC; void main(){ vec2 p = gl_PointCoord-0.5; float d2 = dot(p,p)*4.0; float a = exp(-d2*4.0) + exp(-d2*16.0)*0.8; if(a<0.01) discard; gl_FragColor = vec4(vC*a,1.0); }`,
    });
    this.points = new THREE.Points(g, m);
    this.points.frustumCulled = false; this.points.name = name;
    this.points.renderOrder = 5;
    scene.add(this.points);
  }
  spawn(x, y, z, vx, vy, vz, r, g, b, life, size, drag = 0.4, grav = 1, flick = 0, trail = 0) {
    const i = this.hw < this.cap ? this.hw++ : this.next;
    this.next = (i + 1) % this.cap;
    const i3 = i * 3;
    this.p[i3] = x; this.p[i3 + 1] = y; this.p[i3 + 2] = z;
    this.v[i3] = vx; this.v[i3 + 1] = vy; this.v[i3 + 2] = vz;
    this.c[i3] = r; this.c[i3 + 1] = g; this.c[i3 + 2] = b;
    this.life[i] = life; this.max[i] = life; this.size[i] = size;
    this.drag[i] = drag; this.grav[i] = grav; this.flick[i] = flick; this.trail[i] = trail;
    return i;
  }
  burst(pos, n, { speed = 6, color = [1, 0.8, 0.4], life = 1.5, size = 0.25, drag = 1.5, grav = 0.3, up = 0, spread = 1, flick = 0.3 } = {}) {
    for (let k = 0; k < n; k++) {
      const u = rng() * 2 - 1, a = rng() * TAU, s = Math.sqrt(1 - u * u);
      const sp = speed * (0.4 + rng() * 0.6);
      const c = Array.isArray(color[0]) ? color[k % color.length] : color;
      this.spawn(pos.x, pos.y, pos.z, s * Math.cos(a) * sp * spread, u * sp + up, s * Math.sin(a) * sp * spread, c[0], c[1], c[2], life * (0.6 + rng() * 0.6), size * (0.6 + rng() * 0.8), drag, grav, flick);
    }
  }
  update(dt, camera, renderer) {
    this.u.uScale.value = renderer.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
    if (!this.hw) return;
    const p = this.p, v = this.v, c = this.c, oc = this.oc, os = this.os;
    for (let i = 0; i < this.hw; i++) {
      const l = this.life[i] -= dt;
      if (l <= 0) {
        // Sparks use additive blending, so the last live slot can fill a hole without sorting.
        const j = --this.hw;
        if (i === j) break;
        this.life[i] = this.life[j]; this.max[i] = this.max[j]; this.size[i] = this.size[j];
        this.drag[i] = this.drag[j]; this.grav[i] = this.grav[j]; this.flick[i] = this.flick[j]; this.trail[i] = this.trail[j];
        for (let a = 0; a < 3; a++) {
          const dst = i * 3 + a, src = j * 3 + a;
          p[dst] = p[src]; v[dst] = v[src]; c[dst] = c[src];
        }
        i--;
        continue;
      }
      const i3 = i * 3, dr = Math.exp(-this.drag[i] * dt);
      v[i3] *= dr; v[i3 + 1] = v[i3 + 1] * dr - 9.8 * this.grav[i] * dt; v[i3 + 2] *= dr;
      p[i3] += v[i3] * dt; p[i3 + 1] += v[i3 + 1] * dt; p[i3 + 2] += v[i3 + 2] * dt;
      const k = l / this.max[i];
      let a = k < 0.3 ? k / 0.3 : 1;
      a *= Math.min(1, (1 - k) * 12 + 0.2);
      if (this.flick[i] > 0 && k < 0.7) a *= rng() < this.flick[i] ? 0.15 : 1.25;
      oc[i3] = c[i3] * a; oc[i3 + 1] = c[i3 + 1] * a; oc[i3 + 2] = c[i3 + 2] * a;
      os[i] = this.size[i] * (0.6 + 0.4 * k);
      if (this.trail[i] > 0 && rng() < this.trail[i] * dt * 60) {
        this.spawn(p[i3], p[i3 + 1], p[i3 + 2], v[i3] * 0.1, v[i3 + 1] * 0.1, v[i3 + 2] * 0.1, c[i3] * 0.7, c[i3 + 1] * 0.55, c[i3 + 2] * 0.4, 0.5 + rng() * 0.7, this.size[i] * 0.55, 2.5, 0.35, 0.25, 0);
      }
    }
    this.points.geometry.setDrawRange(0, this.hw);
    if (!this.hw) return;
    uploadPrefix(this.aPos, this.hw); uploadPrefix(this.aCol, this.hw); uploadPrefix(this.aSize, this.hw);
  }
}

/** GPU ambient particles: no per-frame CPU work. */
export function gpuMotes({ count = 300, center = new THREE.Vector3(), radius = 20, height = 6, y0 = 0.3, color = 0xffd27a, size = 0.18, mode = 'float', speed = 1, map = null }) {
  const seeds = new Float32Array(count * 4), base = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = rng() * TAU, r = Math.sqrt(rng()) * radius;
    base.set([center.x + Math.cos(a) * r, center.y + y0 + rng() * height, center.z + Math.sin(a) * r], i * 3);
    seeds.set([rng(), rng(), rng(), rng()], i * 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(base, 3));
  g.setAttribute('seed', new THREE.BufferAttribute(seeds, 4));
  const u = { uTime: { value: 0 }, uColor: { value: new THREE.Color(color) }, uSize: { value: size }, uScale: { value: 600 }, uH: { value: height }, uSpeed: { value: speed }, uMap: { value: map }, uInt: { value: 1 } };
  const modes = {
    float: `vec3 p = position + vec3(sin(t*0.3+s.x*20.0)*1.5, sin(t*0.5+s.y*30.0)*0.8, cos(t*0.35+s.z*20.0)*1.5); a = 0.5+0.5*sin(t*1.5+s.w*40.0);`,
    firefly: `vec3 p = position + vec3(sin(t*0.6+s.x*20.0)*2.0+sin(t*1.7+s.y*9.0)*0.4, sin(t*0.8+s.y*30.0)*0.9, cos(t*0.5+s.z*20.0)*2.0); a = pow(max(0.0,sin(t*(1.2+s.w)+s.x*50.0)),3.0);`,
    petal: `float fall = mod(t*0.6*(0.6+s.x) + s.y*uH, uH); vec3 p = position; p.y = position.y + uH*0.5 - fall; p.x += sin(t*0.7+s.z*30.0)*1.2 + fall*0.4; p.z += cos(t*0.5+s.w*30.0)*1.0; a = smoothstep(0.0,0.08,fall/uH)*smoothstep(1.0,0.85,fall/uH); vRot = t*(s.z-0.5)*3.0;`,
    rise: `float up = mod(t*0.35*(0.5+s.x) + s.y*uH, uH); vec3 p = position; p.y = position.y - uH*0.5 + up; p.x += sin(t*0.4+s.z*20.0)*0.6; p.z += cos(t*0.3+s.w*20.0)*0.6; a = smoothstep(0.0,0.15,up/uH)*smoothstep(1.0,0.6,up/uH)*(0.6+0.4*sin(t*3.0+s.x*40.0));`,
  };
  const m = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: map ? THREE.NormalBlending : THREE.AdditiveBlending,
    vertexShader: `attribute vec4 seed; uniform float uTime,uSize,uScale,uH,uSpeed; varying float vA; varying float vRot;
      void main(){ vec4 s = seed; float t = uTime*uSpeed + s.x*100.0; float a = 1.0; vRot = 0.0; ${modes[mode]}
        vec4 mv = modelViewMatrix*vec4(p,1.0); gl_Position = projectionMatrix*mv; vA = a;
        gl_PointSize = uSize*(0.6+s.w*0.8)*uScale/max(-mv.z,0.5); }`,
    fragmentShader: map
      ? `uniform sampler2D uMap; uniform float uInt; uniform vec3 uColor; varying float vA; varying float vRot; void main(){ vec2 p = gl_PointCoord-0.5; float c=cos(vRot),s=sin(vRot); p = mat2(c,-s,s,c)*p; vec4 tx = texture2D(uMap,p+0.5); if(tx.a<0.05) discard; gl_FragColor = vec4(tx.rgb*uColor, tx.a*vA*uInt); }`
      : `uniform vec3 uColor; uniform float uInt; varying float vA; void main(){ vec2 p = gl_PointCoord-0.5; float d = dot(p,p)*4.0; float a = exp(-d*5.0)*vA*uInt; if(a<0.01) discard; gl_FragColor = vec4(uColor*a,1.0); }`,
  });
  const pts = new THREE.Points(g, m);
  pts.frustumCulled = false;
  pts.userData.update = (t, scale) => { u.uTime.value = t; u.uScale.value = scale; };
  pts.userData.u = u;
  return pts;
}

/** GPU fountain water. jets: [{origin, dir, speed, spread, count}] */
export function waterJets(jets, { color = 0xcfe6ff, size = 0.16 } = {}) {
  let total = 0; jets.forEach(j => (total += j.count));
  const org = new Float32Array(total * 3), vel = new Float32Array(total * 4);
  let i = 0;
  for (const j of jets) {
    for (let k = 0; k < j.count; k++, i++) {
      org.set([j.origin.x, j.origin.y, j.origin.z], i * 3);
      const d = j.dir.clone();
      if (j.ring) { const a = rng() * TAU; d.set(Math.cos(a) * j.ring, 1, Math.sin(a) * j.ring).normalize(); }
      d.x += (rng() - 0.5) * j.spread; d.z += (rng() - 0.5) * j.spread; d.y += (rng() - 0.5) * j.spread * 0.5;
      d.normalize().multiplyScalar(j.speed * (0.92 + rng() * 0.16));
      vel.set([d.x, d.y, d.z, rng()], i * 4);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(org, 3));
  g.setAttribute('vel', new THREE.BufferAttribute(vel, 4));
  const u = { uTime: { value: 0 }, uScale: { value: 600 }, uSize: { value: size }, uColor: { value: new THREE.Color(color) }, uH: { value: 1 }, uLife: { value: 1.6 } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 vel; uniform float uTime,uScale,uSize,uH,uLife; varying float vA;
      void main(){ float t = fract(uTime/uLife + vel.w)*uLife; vec3 v = vel.xyz*vec3(1.0,uH,1.0);
        vec3 p = position + v*t + vec3(0.0,-4.9*t*t,0.0);
        if(p.y < position.y-0.05){ p.y = position.y-0.05; }
        vA = smoothstep(0.0,0.1,t)*(1.0-smoothstep(uLife*0.7,uLife,t));
        vec4 mv = modelViewMatrix*vec4(p,1.0); gl_Position = projectionMatrix*mv;
        gl_PointSize = uSize*(0.7+t*0.8)*uScale/max(-mv.z,0.5); }`,
    fragmentShader: `uniform vec3 uColor; varying float vA; void main(){ vec2 p = gl_PointCoord-0.5; float d = dot(p,p)*4.0; float a = exp(-d*4.0)*vA*0.55; if(a<0.01) discard; gl_FragColor = vec4(uColor*a,1.0); }`,
  });
  const pts = new THREE.Points(g, m);
  pts.frustumCulled = false;
  pts.userData.u = u;
  pts.userData.update = (t, scale) => { u.uTime.value = t; u.uScale.value = scale; };
  return pts;
}

export class Confetti {
  constructor(scene, cap = 2400) {
    this.cap = cap;
    const geo = new THREE.PlaneGeometry(0.16, 0.09);
    const mat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.35, metalness: 0.6, emissive: 0x332211 });
    this.mesh = new THREE.InstancedMesh(geo, mat, cap);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    scene.add(this.mesh);
    this.items = [];
    this.palette = [0xf7d488, 0xf4a7c3, 0xffffff, 0xc9b6ff, 0xffe9b0, 0x9fd8ff].map(c => new THREE.Color(c));
    this.dummy = new THREE.Object3D();
  }
  burst(pos, n = 300, { speed = 10, up = 8, spread = 1 } = {}) {
    for (let i = 0; i < n; i++) {
      if (this.items.length >= this.cap) this.items.shift();
      const a = rng() * TAU;
      this.items.push({
        p: pos.clone().add(new THREE.Vector3(rr(-1, 1), 0, rr(-1, 1))),
        v: new THREE.Vector3(Math.cos(a) * speed * rng() * spread, up * (0.5 + rng()), Math.sin(a) * speed * rng() * spread),
        r: new THREE.Euler(rng() * TAU, rng() * TAU, 0), w: new THREE.Vector3(rr(-8, 8), rr(-8, 8), rr(-8, 8)),
        c: this.palette[Math.floor(rng() * this.palette.length)], life: 7 + rng() * 5, ph: rng() * TAU,
      });
    }
  }
  rain(center, radius, n = 200, height = 25) {
    for (let i = 0; i < n; i++) {
      if (this.items.length >= this.cap) this.items.shift();
      const a = rng() * TAU, r = Math.sqrt(rng()) * radius;
      this.items.push({
        p: new THREE.Vector3(center.x + Math.cos(a) * r, height + rng() * 12, center.z + Math.sin(a) * r), v: new THREE.Vector3(0, -1, 0),
        r: new THREE.Euler(rng() * TAU, rng() * TAU, 0), w: new THREE.Vector3(rr(-6, 6), rr(-6, 6), rr(-6, 6)),
        c: this.palette[Math.floor(rng() * this.palette.length)], life: 14, ph: rng() * TAU,
      });
    }
  }
  update(dt, t, groundAt) {
    if (!this.items.length) return;
    const d = this.dummy;
    let n = 0;
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.life -= dt;
      if (it.life <= 0) { this.items.splice(i, 1); continue; }
      it.v.multiplyScalar(Math.exp(-2.2 * dt));
      it.v.y -= 2.2 * dt;
      if (it.v.y < -1.6) it.v.y = -1.6;
      it.p.addScaledVector(it.v, dt);
      it.p.x += Math.sin(t * 2 + it.ph) * dt * 0.6;
      const gh = groundAt ? groundAt(it.p.x, it.p.z) + 0.02 : 0.02;
      if (it.p.y <= gh) { it.p.y = gh; it.v.set(0, 0, 0); it.w.set(0, 0, 0); it.r.x = -Math.PI / 2; it.life = Math.min(it.life, 4); }
      else { it.r.x += it.w.x * dt; it.r.y += it.w.y * dt; it.r.z += it.w.z * dt; }
      d.position.copy(it.p); d.rotation.copy(it.r); d.scale.setScalar(Math.min(1, it.life));
      d.updateMatrix();
      this.mesh.setMatrixAt(n, d.matrix); this.mesh.setColorAt(n, it.c); n++;
    }
    this.mesh.count = n;
    if (n) {
      uploadPrefix(this.mesh.instanceMatrix, n);
      uploadPrefix(this.mesh.instanceColor, n);
    }
  }
}

export const petalMap = () => tex.petal();
