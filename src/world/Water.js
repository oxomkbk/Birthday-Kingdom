// Water: one shared planar reflection (mirror camera with an oblique near plane) serves every water
// surface at lake level — moonlight lake, canal, sanctuary mirror pool, reflecting pools, koi pond —
// so fireworks, searchlights, palaces and lanterns are reflected for the price of ONE extra render,
// and only while water is actually on screen. Secondary water (raised fountain basins) uses an analytic
// sky reflection. Shading: tileable wave normals (3 scrolling octaves + boat ripples), Schlick Fresnel,
// depth-based absorption so shallows reveal the pebbled bed, shoreline foam, moon glitter.
import * as THREE from 'three';
import { LAKE, CANAL, waterSdf, lakeR } from './zones.js';
import { mat4, instanced, mesh, merged, glowSprite } from './props.js';
import { materials } from './materials.js';
import { waterJets, gpuMotes } from '../systems/Particles.js';
import { mulberry32, rng, rr, TAU } from '../utils/util.js';
import { tex } from '../utils/textures.js';

export const WATER_LEVEL = LAKE.level;

// ------------------------------------------------------------------ tileable wave normal map (512²)
function waveNormals(size = 512) {
  const R = mulberry32(77);
  const waves = [];
  for (let i = 0; i < 36; i++) {
    let kx = 0, ky = 0;
    while (kx === 0 && ky === 0) { kx = Math.round((R() - 0.5) * 2 * (2 + i * 0.6)); ky = Math.round((R() - 0.5) * 2 * (2 + i * 0.6)); }
    const k = Math.hypot(kx, ky);
    waves.push({ kx: kx * TAU / size, ky: ky * TAU / size, a: 1 / Math.pow(k, 1.15), ph: R() * TAU });
  }
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let dx = 0, dy = 0;
    for (const w of waves) { const c = Math.cos(w.kx * x + w.ky * y + w.ph) * w.a; dx += c * w.kx; dy += c * w.ky; }
    const s = size * 0.9; let nx = -dx * s, ny = -dy * s; const l = Math.hypot(nx, ny, 1);
    const i = (y * size + x) * 4;
    data[i] = (nx / l * 0.5 + 0.5) * 255; data[i + 1] = (ny / l * 0.5 + 0.5) * 255; data[i + 2] = (1 / l * 0.5 + 0.5) * 255; data[i + 3] = 255;
  }
  const t = new THREE.DataTexture(data, size, size);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.anisotropy = 8; t.needsUpdate = true;
  return t;
}

const BLANK = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); BLANK.needsUpdate = true;
/** Uniforms shared by every water material (one object each → one update per frame). */
export const WU = {
  uTime: { value: 0 }, uRefl: { value: BLANK }, uTexMat: { value: new THREE.Matrix4() }, uReflOn: { value: 0 }, uNrm: { value: null },
  uZen: { value: new THREE.Color(0.02, 0.03, 0.08) }, uHor: { value: new THREE.Color(0.08, 0.06, 0.14) }, uFlash: { value: new THREE.Color() },
  uMoonDir: { value: new THREE.Vector3(-0.55, 0.42, 0.72).normalize() }, uMoonCol: { value: new THREE.Color(0.75, 0.82, 1.0) },
  uRip: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, -99, 0)) },
};

const VERT = /* glsl */`
uniform mat4 uTexMat; varying vec3 vWP; varying vec4 vRU;
#include <fog_pars_vertex>
void main(){
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWP = wp.xyz; vRU = uTexMat * wp;
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const FRAG = /* glsl */`
uniform sampler2D uRefl, uNrm; uniform float uTime, uReflOn, uPlanar, uDepth, uBed, uOpacity;
uniform vec3 uZen, uHor, uFlash, uMoonDir, uMoonCol, uDeep, uShallow; uniform vec4 uRip[4];
varying vec3 vWP; varying vec4 vRU;
#include <fog_pars_fragment>
float w_sdf(vec2 p){
  vec2 d = p - vec2(${LAKE.x.toFixed(1)}, ${LAKE.z.toFixed(1)}); float a = atan(d.y, d.x);
  float R = ${LAKE.r.toFixed(1)} + 7.0*sin(2.0*a+1.0) + 5.0*sin(3.0*a+2.0) + 2.5*sin(5.0*a+0.5);
  float s = length(d) - R;
  vec2 A = vec2(${CANAL.a[0].toFixed(1)}, ${CANAL.a[1].toFixed(1)}), B = vec2(${CANAL.b[0].toFixed(1)}, ${CANAL.b[1].toFixed(1)}); vec2 ba = B - A;
  float t = clamp(dot(p - A, ba) / dot(ba, ba), 0.0, 1.0);
  return min(s, length(p - A - ba*t) - ${CANAL.w.toFixed(1)});
}
vec2 nl(vec2 uv){ return texture2D(uNrm, uv).xy * 2.0 - 1.0; }
void main(){
  vec3 toCam = cameraPosition - vWP; float dist = length(toCam); vec3 V = toCam / dist;
  vec2 p = vWP.xz;
  float far = smoothstep(25.0, 240.0, dist);
  vec2 g = nl(p*0.031 + uTime*vec2(0.008, 0.005))*0.55 + nl(p*0.083 + uTime*vec2(-0.013, 0.010))*0.36
         + nl(p*0.23 + uTime*vec2(0.021, -0.017))*0.22*(1.0 - far);
  for (int i = 0; i < 4; i++) {
    vec4 r = uRip[i]; if (r.w <= 0.0) continue;
    float age = uTime - r.z; if (age < 0.0 || age > 6.0) continue;
    vec2 d = p - r.xy; float L = length(d) + 1e-3; float front = age * 2.4;
    g += d / L * sin((L - front) * 3.2) * exp(-abs(L - front) * 0.9) * exp(-age * 0.5) * r.w * 0.9;
  }
  g *= mix(1.0, 0.4, far);
  vec3 N = normalize(vec3(-g.x*0.5, 1.0, -g.y*0.5));
  float ndv = max(dot(N, V), 0.0);
  float fres = 0.02 + 0.98 * pow(1.0 - ndv, 5.0);
  vec3 R = reflect(-V, N);
  vec3 refl = mix(uHor, uZen, pow(max(R.y, 0.0), 0.45)) + uFlash * 0.8;
  float md = max(dot(R, uMoonDir), 0.0);
  refl += uMoonCol * (pow(md, 1200.0) * 8.0 + pow(md, 60.0) * 0.2);
  if (uPlanar * uReflOn > 0.0) {
    vec2 uv = vRU.xy / vRU.w + N.xz * 0.04 * clamp(14.0 / dist, 0.12, 1.0);
    vec2 edge = smoothstep(vec2(0.0), vec2(0.025), min(uv, 1.0 - uv));
    refl = mix(refl, texture2D(uRefl, clamp(uv, 0.001, 0.999)).rgb, edge.x * edge.y * uReflOn);
  }
  vec3 Hh = normalize(uMoonDir + V);
  float spec = pow(max(dot(N, Hh), 0.0), 600.0) * 4.0;
  float depth = uDepth;
  if (uBed > 0.5) depth = clamp(-w_sdf(p) * 0.45 - 0.15, 0.0, 3.4);
  float trans = exp(-depth * 1.1);
  vec3 body = mix(uDeep, uShallow, trans * 0.7 + 0.08);
  vec3 col = mix(body, refl, fres) + spec * uMoonCol;
  float foam = uBed > 0.5 ? smoothstep(0.35, 0.0, depth) * (0.55 + 0.45 * sin(uTime * 1.5 + p.x * 0.7 + p.y * 0.5)) * 0.22 : 0.0;
  col += foam * vec3(0.6, 0.65, 0.75) * (0.35 + 0.65 * uHor.b);
  float alpha = max(mix(1.0 - trans * 0.88, 1.0, fres), foam);
  gl_FragColor = vec4(col, alpha * uOpacity);
  #include <fog_fragment>
}`;

/** A water material. planar: read the shared mirror reflection (surface must sit at WATER_LEVEL±0.3). */
export function waterMaterial({ planar = false, depth = 2.0, bed = false, deep = [0.004, 0.012, 0.026], shallow = [0.03, 0.10, 0.12], opacity = 1 } = {}) {
  if (!WU.uNrm.value) WU.uNrm.value = waveNormals();
  const m = new THREE.ShaderMaterial({
    uniforms: { ...THREE.UniformsLib.fog, ...WU, uPlanar: { value: planar ? 1 : 0 }, uDepth: { value: depth }, uBed: { value: bed ? 1 : 0 }, uOpacity: { value: opacity }, uDeep: { value: new THREE.Color(...deep) }, uShallow: { value: new THREE.Color(...shallow) } },
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, fog: true,
  });
  m.userData.water = true;
  return m;
}

// ------------------------------------------------------------------ the water system
export class Water {
  constructor(ctx) {
    this.ctx = ctx;
    this.surfaces = [];              // planar surfaces {mesh, sphere}
    this.hide = [];                  // objects hidden while rendering the reflection
    this.rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 0 });
    this.rt.texture.generateMipmaps = false;
    this.cam = new THREE.PerspectiveCamera();
    this.plane = new THREE.Plane(); this.clip = new THREE.Vector4(); this.q4 = new THREE.Vector4();
    this.frustum = new THREE.Frustum(); this.pm = new THREE.Matrix4();
    this.lastPos = new THREE.Vector3(1e9, 0, 0); this.lastQ = new THREE.Quaternion();
    this.ripI = 0;
    this.stats = { renders: 0, skipped: 0 };
    WU.uRefl.value = this.rt.texture;
    this._lake();
  }
  /** Mark landmark groups as reflectable (layer 1). Lights are always enabled so reflections stay lit. */
  setReflectable(objs) {
    for (const o of objs) o?.traverse(c => c.layers.enable(1));
    this.ctx.scene.traverse(c => { if (c.isLight) c.layers.enable(1); });
  }
  addSurface(m) {
    m.updateWorldMatrix(true, false);
    m.geometry.computeBoundingBox();
    const bounds = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld);
    const size = bounds.getSize(new THREE.Vector3());
    this.surfaces.push({ mesh: m, bounds, area: size.x * size.z });
    this.hide.push(m);
    return m;
  }
  ripple(x, z, strength = 1) { const r = WU.uRip.value[this.ripI++ % 4]; r.set(x, z, WU.uTime.value, strength); }

  /** Called by the engine just before the main render. */
  renderReflection(frame) {
    const ctx = this.ctx, Q = ctx.quality, camera = ctx.camera, r = ctx.renderer;
    WU.uReflOn.value = 0;
    if (!Q.reflect || camera.position.y < WATER_LEVEL + 0.05) return;
    // only when a mirror surface is actually in view
    this.pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); this.frustum.setFromProjectionMatrix(this.pm);
    const maxD = Q.reflect >= 2 ? 420 : 260, tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    // A sphere around a long, narrow pool can fill the frustum even if the water occupies
    // only a line of pixels. Estimate projected area including the grazing angle.
    let cover = 0;
    for (const s of this.surfaces) {
      if (!s.mesh.visible || !s.mesh.parent.visible || !this.frustum.intersectsBox(s.bounds)) continue;
      const d = Math.max(0.1, s.bounds.distanceToPoint(camera.position));
      if (d > maxD) continue;
      const projected = s.area * Math.abs(camera.position.y - s.bounds.max.y) / (d * d * d);
      cover = Math.max(cover, projected / (4 * tanH * tanH * camera.aspect));
    }
    const threshold = Q.reflect >= 2 ? 0.00035 : 0.0012;
    if (cover <= threshold) { this.lastPos.set(1e9, 0, 0); return; }
    WU.uReflOn.value = THREE.MathUtils.smoothstep(cover, threshold, threshold * 3);
    // Reuse the matching mirror projection for small movements. Refresh immediately on cuts.
    const moved = camera.position.distanceToSquared(this.lastPos) > 0.0004 || 1 - Math.abs(camera.quaternion.dot(this.lastQ)) > 1e-7;
    const every = moved && cover > 0.03 ? Math.max(1, Q.reflectEvery - 1) : Q.reflectEvery;
    if ((frame - 1) % every && camera.position.distanceToSquared(this.lastPos) < 0.16 &&
        Math.abs(camera.quaternion.dot(this.lastQ)) > 0.99985 && this.lastFov === camera.fov &&
        this.lastAspect === camera.aspect && !ctx.fireworks?.busy?.()) { this.stats.skipped++; return; }
    this.lastFov = camera.fov; this.lastAspect = camera.aspect;
    this.lastPos.copy(camera.position); this.lastQ.copy(camera.quaternion);
    // size
    const T = (this._t || (this._t = { v2: new THREE.Vector2(), n: new THREE.Vector3(), p0: new THREE.Vector3(), view: new THREE.Vector3(), rot: new THREE.Matrix4(), look: new THREE.Vector3(), tgt: new THREE.Vector3() }));   // reusable temporaries (no per-frame garbage)
    const sz = r.getDrawingBufferSize(T.v2).multiplyScalar(Q.reflectScale || 0.5);
    const w = Math.max(64, Math.round(sz.x)), h = Math.max(64, Math.round(sz.y));
    if (this.rt.width !== w || this.rt.height !== h) this.rt.setSize(w, h);
    // mirror camera (three.js Reflector maths, plane y = WATER_LEVEL)
    const n = T.n.set(0, 1, 0), P0 = T.p0.set(0, WATER_LEVEL, 0), cp = camera.position;
    const view = T.view.set(cp.x, 2 * WATER_LEVEL - cp.y, cp.z);
    const rot = T.rot.extractRotation(camera.matrixWorld);
    const look = T.look.set(0, 0, -1).applyMatrix4(rot).add(cp);
    const target = T.tgt.set(look.x, 2 * WATER_LEVEL - look.y, look.z);
    const vc = this.cam;
    vc.position.copy(view); vc.up.set(0, 1, 0).applyMatrix4(rot).reflect(n); vc.lookAt(target);
    vc.far = camera.far; vc.layers.set(1); vc.updateMatrixWorld();
    vc.projectionMatrix.copy(camera.projectionMatrix); vc.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    WU.uTexMat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
    // oblique near plane = the water surface: nothing under the water leaks into the reflection
    this.plane.setFromNormalAndCoplanarPoint(n, P0).applyMatrix4(vc.matrixWorldInverse);
    const c = this.clip.set(this.plane.normal.x, this.plane.normal.y, this.plane.normal.z, this.plane.constant);
    const e = vc.projectionMatrix.elements;
    this.q4.set((Math.sign(c.x) + e[8]) / e[0], (Math.sign(c.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    c.multiplyScalar(2 / c.dot(this.q4));
    e[2] = c.x; e[6] = c.y; e[10] = c.z + 1 - 0.003; e[14] = c.w;
    // render
    const hidden = this._hidden ||= [];
    hidden.length = 0;
    for (const o of this.hide) if (o.visible) { o.visible = false; hidden.push(o); }
    const prevRT = r.getRenderTarget(), pendingShadow = r.shadowMap.needsUpdate;
    // The main camera owns the shadow pass. The mirror sees only layer 1 and would otherwise
    // consume the refresh with most of the shadow casters missing.
    r.shadowMap.needsUpdate = false;
    // every water material shares the uRefl sampler; any water mesh that is not on the hide list (canal, fountain
    // and pool water seen inside the reflection) would sample the texture being rendered — a GL feedback loop
    // (GL_INVALID_OPERATION, the draw is dropped). Bind a blank texture for the duration of the pass.
    const reflTex = WU.uRefl.value; WU.uRefl.value = BLANK; const reflOn = WU.uReflOn.value; WU.uReflOn.value = 0;
    try {
      r.setRenderTarget(this.rt);
      r.render(ctx.scene, vc);
    } finally {
      r.setRenderTarget(prevRT); r.shadowMap.needsUpdate = pendingShadow;
      WU.uRefl.value = reflTex; WU.uReflOn.value = reflOn;
      for (const o of hidden) o.visible = true;
    }
    this.stats.renders++;
  }

  update(dt, t) {
    WU.uTime.value = t;
    const sky = this.ctx.sky;
    if (sky?.cur) {
      WU.uZen.value.copy(sky.cur.zenith).multiplyScalar(1.1); WU.uHor.value.copy(sky.cur.horizon).multiplyScalar(1.2);
      WU.uFlash.value.copy(sky.flash); WU.uMoonDir.value.copy(sky.moonDir);
      WU.uMoonCol.value.setRGB(0.75, 0.82, 1.0).multiplyScalar(0.4 + (sky.cur.moonInt || 0));
    }
    // lotus lanterns drift and bob
    if (this.lotus && (this._lf = (this._lf || 0) + 1) % (this.ctx.quality.animStride || 1) === 0) {
      const d = this.dummy, L = this.lotus;
      for (let i = 0; i < L.items.length; i++) {
        const it = L.items[i];
        it.a += dt * it.w * (this.ctx.quality.animStride || 1);
        const r = it.r + Math.sin(t * 0.07 + i) * 1.5;
        const x = LAKE.x + Math.cos(it.a) * r, z = LAKE.z + Math.sin(it.a) * r;
        d.position.set(x, WATER_LEVEL + 0.05 + Math.sin(t * 1.3 + i) * 0.04, z); d.rotation.set(Math.sin(t + i) * 0.05, it.a * 2, 0); d.scale.setScalar(it.s); d.updateMatrix();
        L.mesh.setMatrixAt(i, d.matrix); L.glow.geometry.attributes.position.setXYZ(i, x, WATER_LEVEL + 0.45 * it.s, z);
      }
      L.mesh.instanceMatrix.needsUpdate = true; L.glow.geometry.attributes.position.needsUpdate = true;
    }
    this.fall && (this.fall.material.uniforms.uTime.value = t);
  }

  // ---------------------------------------------------------------- moonlight lake & canal
  _lake() {
    const ctx = this.ctx, M = materials(), g = this.group = new THREE.Group(); g.name = 'lake';
    ctx.scene.add(g);
    this.dummy = new THREE.Object3D();
    // water surface: a 1.6 m grid clipped to the shoreline (edges tucked under the bank lip)
    const x0 = LAKE.x - 92, x1 = CANAL.a[0] + 6, z0 = LAKE.z - 92, z1 = LAKE.z + 92, step = 1.6;
    const pos = [], idx = [], nx = Math.ceil((x1 - x0) / step), nz = Math.ceil((z1 - z0) / step);
    const vid = new Map();
    const V = (i, j) => { const k = i * 10000 + j; if (!vid.has(k)) { vid.set(k, pos.length / 3); pos.push(x0 + i * step, 0, z0 + j * step); } return vid.get(k); };
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const x = x0 + (i + 0.5) * step, z = z0 + (j + 0.5) * step;
      if (waterSdf(x, z) > 1.6) continue;
      const a = V(i, j), b = V(i + 1, j), c = V(i + 1, j + 1), d = V(i, j + 1);
      idx.push(a, d, b, b, d, c);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
    const water = new THREE.Mesh(geo, waterMaterial({ planar: true, bed: true }));
    water.position.y = WATER_LEVEL; water.renderOrder = 2; water.name = 'lake-water';
    g.add(water); this.addSurface(water);
    this.lakeMesh = water;
    // keep walkers on the shore (pier, pavilion and footbridge excepted)
    const pier = { x0: -172, x1: -156, z0: 96.6, z1: 99.4 }, pav = { x: -176.5, z: 98, r: 5.2 };
    const bridgeT = 0.42, bx = CANAL.a[0] + (CANAL.b[0] - CANAL.a[0]) * bridgeT, bz = CANAL.a[1] + (CANAL.b[1] - CANAL.a[1]) * bridgeT;
    const cdir = new THREE.Vector2(CANAL.b[0] - CANAL.a[0], CANAL.b[1] - CANAL.a[1]).normalize();
    this.footbridge = { x: bx, z: bz, dir: cdir };
    const onBridge = (x, z) => { const dx = x - bx, dz = z - bz; const along = dx * cdir.x + dz * cdir.y, across = -dx * cdir.y + dz * cdir.x; return Math.abs(along) < 1.6 && Math.abs(across) < 6.5; };
    const onPier = (x, z) => (x > pier.x0 && x < pier.x1 && z > pier.z0 && z < pier.z1) || Math.hypot(x - pav.x, z - pav.z) < pav.r;
    this.onPier = onPier;
    ctx.physics.region((x, z) => (onBridge(x, z) || onPier(x, z) ? 99 : waterSdf(x, z) - 0.5), [LAKE.x - 90, LAKE.z - 90, CANAL.a[0] + 6, LAKE.z + 90]);
    // ---- arched footbridge over the canal
    const bridgeGrp = new THREE.Group(); bridgeGrp.position.set(bx, 0, bz); bridgeGrp.rotation.y = Math.atan2(cdir.x, cdir.y) + Math.PI / 2; g.add(bridgeGrp);
    const archH = s => 1.1 * Math.cos((s / 6.5) * Math.PI / 2);
    const deck = [], rails = [];
    for (let i = -13; i < 13; i++) {
      const s0 = i * 0.5, s1 = s0 + 0.5, y0 = archH(s0), y1 = archH(s1);
      const b = new THREE.BoxGeometry(2.8, 0.16, Math.hypot(0.5, y1 - y0) + 0.02);
      deck.push([b, new THREE.Matrix4().compose(new THREE.Vector3(0, (y0 + y1) / 2 + 0.25, (s0 + s1) / 2), new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.atan2(y1 - y0, 0.5), 0, 0)), new THREE.Vector3(1, 1, 1))]);
      for (const sx of [-1.35, 1.35]) rails.push([new THREE.CylinderGeometry(0.05, 0.05, 0.9, 6), mat4(sx, (y0 + y1) / 2 + 0.7, (s0 + s1) / 2)]);
    }
    bridgeGrp.add(new THREE.Mesh(merged(deck), M.wood), new THREE.Mesh(merged(rails), M.gold));
    for (const sx of [-1.35, 1.35]) {
      const curve = new THREE.CatmullRomCurve3([...Array(14)].map((_, i) => { const s = -6.5 + i; return new THREE.Vector3(sx, archH(s) + 1.15, s); }));
      bridgeGrp.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.07, 6), M.gold));
    }
    for (const s of [-6, 6]) for (const sx of [-1.5, 1.5]) { const lp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), M.bulb); lp.position.set(sx, archH(s) + 1.45, s); bridgeGrp.add(lp); }
    ctx.physics.surface((x, z) => { if (!onBridge(x, z)) return null; const dx = x - bx, dz = z - bz; const across = -dx * cdir.y + dz * cdir.x; return archH(across) + 0.33; }, [bx - 8, bz - 8, bx + 8, bz + 8]);
    // ---- pier + moon pavilion
    const pierGrp = new THREE.Group(); g.add(pierGrp);
    const planks = [];
    for (let x = pier.x0; x < pier.x1; x += 0.55) planks.push([new THREE.BoxGeometry(0.5, 0.12, 3.0), mat4(x + 0.25, 0.62, 98)]);
    const posts = [];
    for (let x = pier.x0; x <= pier.x1; x += 3.2) for (const z of [96.7, 99.3]) posts.push([new THREE.CylinderGeometry(0.12, 0.14, 2.4, 8), mat4(x, -0.4, z)]);
    pierGrp.add(new THREE.Mesh(merged(planks), M.wood), new THREE.Mesh(merged(posts), M.wood));
    // hexagonal pavilion
    const P = new THREE.Vector3(pav.x, 0, pav.z);
    pierGrp.add(mesh(new THREE.CylinderGeometry(pav.r, pav.r + 0.2, 0.5, 6), M.marble, P.x, 0.42, P.z, { receive: true }));
    pierGrp.add(mesh(new THREE.TorusGeometry(pav.r - 0.1, 0.05, 6, 6).rotateX(Math.PI / 2), M.emissiveGold, P.x, 0.68, P.z));
    const colG = [];
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + Math.PI / 6; colG.push([new THREE.CylinderGeometry(0.16, 0.2, 3.6, 12), mat4(P.x + Math.cos(a) * (pav.r - 0.6), 2.5, P.z + Math.sin(a) * (pav.r - 0.6))]); }
    pierGrp.add(new THREE.Mesh(merged(colG), M.marble));
    const roof = new THREE.LatheGeometry([[0.05, 2.8], [1.2, 2.5], [3.0, 1.4], [5.2, 0.4], [6.0, 0.55]].map(([x, y]) => new THREE.Vector2(x, y)), 6);
    pierGrp.add(mesh(roof, M.marbleDark, P.x, 4.2, P.z, { shadow: true }));
    pierGrp.add(mesh(new THREE.SphereGeometry(0.35, 16, 12), M.emissiveGold, P.x, 7.25, P.z));
    const lan = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.7, 0.4).multiplyScalar(3) }));
    lan.position.set(P.x, 3.6, P.z); pierGrp.add(lan);
    const pl = new THREE.PointLight(0xffb070, 30, 22, 2); pl.position.set(P.x, 3.4, P.z); pierGrp.add(pl);
    ctx.physics.surface((x, z) => (onPier(x, z) ? (Math.hypot(x - pav.x, z - pav.z) < pav.r ? 0.67 : 0.68) : null), [pier.x0 - 10, pier.z0 - 6, pier.x1 + 1, pier.z1 + 6]);
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + Math.PI / 6; ctx.physics.circle(P.x + Math.cos(a) * (pav.r - 0.6), P.z + Math.sin(a) * (pav.r - 0.6), 0.25); }
    this.pavilion = P;
    ctx.interact.add({ pos: new THREE.Vector3(P.x, 1.4, P.z), radius: 4.5, label: '在月光亭赏月', icon: '🌙', action: () => { ctx.player.sit(new THREE.Vector3(P.x + 2.6, 0.75, P.z), -Math.PI / 2); ctx.progress?.activity?.('moonview'); ctx.ui.toast('🌙 湖面倒映着整座王国的灯火'); } });
    // ---- shoreline stones, reeds, lotus leaves, floating lotus lanterns
    const R = mulberry32(5);
    const stoneG = rockGeometry(0.6, 11); const stones = [], stoneC = [];
    const reedG = new THREE.CylinderGeometry(0.015, 0.03, 1.6, 4); reedG.translate(0, 0.8, 0); const reeds = [];
    for (let i = 0; i < 900; i++) {
      const a = R() * TAU, off = R() * 3.2 - 0.6;
      const rr0 = lakeR(a) + off, x = LAKE.x + Math.cos(a) * rr0, z = LAKE.z + Math.sin(a) * rr0;
      if (onPier(x, z) || Math.hypot(x - (-180), z - 98) < 10) continue;
      if (Math.abs(railAngleDelta(x, z)) < 6) continue;
      const y = ctx.physics.terrain(x, z);
      if (i % 3 === 0) { stones.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y + 0.05, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(R(), R() * 6, R())), new THREE.Vector3(0.6 + R() * 1.2, 0.3 + R() * 0.4, 0.6 + R() * 1.0))); stoneC.push(new THREE.Color().setHSL(0.07 + R() * 0.04, 0.12, 0.16 + R() * 0.14)); }
      else if (off < 0.8) for (let k = 0; k < 5; k++) reeds.push(mat4(x + (R() - 0.5) * 0.8, y, z + (R() - 0.5) * 0.8, R() * 6, 0.6 + R() * 0.8, (R() - 0.5) * 0.3, (R() - 0.5) * 0.3));
    }
    // The lake's enclosing sphere reached the palace shadow frustum. Separate
    // the arcs so the light and reflection cameras can skip the opposite bank.
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 });
    const arc = stones.map((matrix,i)=>{
      const p=matrix.elements;
      return {matrix, tint:stoneC[i], angle:Math.atan2(p[14]-LAKE.z,p[12]-LAKE.x)};
    }).sort((a,b)=>a.angle-b.angle);
    for (let i = 0; i < stones.length; i += 40)
      g.add(instanced(stoneG, stoneMat, arc.slice(i,i+40).map(s=>s.matrix), { colors: arc.slice(i,i+40).map(s=>s.tint), receive: true, shadow: true }));
    g.add(instanced(reedG, new THREE.MeshStandardMaterial({ color: 0x2f4a2a, roughness: 0.8 }), reeds));
    const leafG = new THREE.CircleGeometry(0.75, 20, 0.25, TAU - 0.5).rotateX(-Math.PI / 2); const leaves = [];
    for (let i = 0; i < 260; i++) {
      const a = R() * TAU, rr0 = lakeR(a) - 3 - R() * 10, x = LAKE.x + Math.cos(a) * rr0, z = LAKE.z + Math.sin(a) * rr0;
      if (Math.abs(railAngleDelta(x, z)) < 7 || onPier(x, z)) continue;
      leaves.push(mat4(x, WATER_LEVEL + 0.02, z, R() * TAU, 0.6 + R() * 0.9));
    }
    g.add(instanced(leafG, new THREE.MeshStandardMaterial({ color: 0x2a5a32, roughness: 0.45, side: THREE.DoubleSide }), leaves));
    // floating lotus lanterns (drift slowly round the lake)
    const petal = new THREE.LatheGeometry([[0, 0], [0.32, 0.05], [0.45, 0.2], [0.3, 0.42], [0.05, 0.5]].map(([x, y]) => new THREE.Vector2(x, y)), 10);
    const lm = new THREE.MeshStandardMaterial({ color: 0xffc4d6, emissive: 0xff7aa0, emissiveIntensity: 1.6, roughness: 0.5 });
    const items = []; for (let i = 0; i < 90; i++) items.push({ a: R() * TAU, r: 8 + R() * 40, w: (R() < 0.5 ? -1 : 1) * (0.004 + R() * 0.008), s: 0.8 + R() * 0.5 });
    const lmesh = new THREE.InstancedMesh(petal, lm, items.length); lmesh.frustumCulled = false; g.add(lmesh);
    const gpos = new Float32Array(items.length * 3);
    const glowG = new THREE.BufferGeometry(); glowG.setAttribute('position', new THREE.BufferAttribute(gpos, 3));
    const glow = new THREE.Points(glowG, new THREE.PointsMaterial({ map: tex.glow(), color: new THREE.Color(1.0, 0.6, 0.45).multiplyScalar(2), size: 2.6, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.frustumCulled = false; g.add(glow);
    this.lotus = { items, mesh: lmesh, glow };
    // ---- waterfall on the far shore: rock cliff, falling sheet, spray
    const fa = Math.PI, fr = lakeR(fa) + 5, F = new THREE.Vector3(LAKE.x + Math.cos(fa) * fr, 0, LAKE.z + Math.sin(fa) * fr);
    const rocks = [];
    for (let i = 0; i < 70; i++) { const ox = R() * 10 - 2, oz = (R() - 0.5) * 26, h = Math.max(0, 14 - Math.abs(oz) * 0.7 - ox * 0.3) * R(); rocks.push([rockGeometry(1.5 + R() * 2.5, i), mat4(F.x - ox, h, F.z + oz, R() * 6, 1, R(), R())]); }
    const rockMesh = new THREE.Mesh(merged(rocks), new THREE.MeshStandardMaterial({ color: 0x3a342f, roughness: 0.85 }));
    rockMesh.castShadow = rockMesh.receiveShadow = true; g.add(rockMesh);
    const fallU = { uTime: { value: 0 } };
    const fall = new THREE.Mesh(new THREE.PlaneGeometry(7, 13, 1, 16), new THREE.ShaderMaterial({
      uniforms: fallU, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; vec3 p = position; p.z += pow(1.0-uv.y, 2.0)*1.6; gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.0); }',
      fragmentShader: `varying vec2 vUv; uniform float uTime; float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1)))*43758.5); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
        void main(){ float s = n(vec2(vUv.x*26.0, vUv.y*5.0 + uTime*3.2))*0.6 + n(vec2(vUv.x*60.0, vUv.y*9.0 + uTime*5.0))*0.4;
          float edge = smoothstep(0.0, 0.12, vUv.x)*smoothstep(1.0, 0.88, vUv.x);
          float a = (0.35 + s*0.6) * edge * (0.6 + 0.4*vUv.y);
          gl_FragColor = vec4(vec3(0.75, 0.85, 1.0)*(0.9 + s*1.4), a); }`,
    }));
    fall.position.set(F.x - 1.5, 6.8, F.z); fall.rotation.y = Math.PI / 2; g.add(fall); this.fall = fall;
    g.add(waterJets([{ origin: new THREE.Vector3(F.x + 0.5, 0.3, F.z), dir: new THREE.Vector3(1, 0.8, 0), spread: 1.5, speed: 2.2, count: 380 }], { color: 0xe6f0ff, size: 0.45 }));
    ctx.audio?.addSpatial?.('waterfall', new THREE.Vector3(F.x, 2, F.z));
    this.waterfall = F;
    // fireflies & mist over the water
    g.add(gpuMotes({ count: 420, center: new THREE.Vector3(LAKE.x, 0, LAKE.z), radius: 60, height: 6, y0: 0.4, color: 0xd8ff9a, size: 0.12 }));
    // underwater glow orbs along the canal
    for (let i = 0; i <= 4; i++) {
      const t = i / 4, x = CANAL.a[0] + (CANAL.b[0] - CANAL.a[0]) * t, z = CANAL.a[1] + (CANAL.b[1] - CANAL.a[1]) * t;
      const o = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 0.8, 1.0).multiplyScalar(3) }));
      o.position.set(x, -0.6, z); g.add(o);
    }
  }
}

/** Distance (m) from a point to the railway centreline measured radially (for keeping props off the rails). */
export function railAngleDelta(x, z) { const a = Math.atan2(z, x); return Math.hypot(x, z) - (212 + 9 * Math.sin(2 * a + 0.6)); }

/** Natural rock: subdivided icosahedron displaced by layered noise (smooth shading, no low-poly facets). */
export function rockGeometry(r = 1, seed = 1) {
  const g = new THREE.IcosahedronGeometry(r, 3), p = g.attributes.position, R = mulberry32(seed * 7 + 3);
  const o = [R() * 10, R() * 10, R() * 10];
  const n3 = (x, y, z) => Math.sin(x * 1.7 + o[0]) * Math.sin(y * 2.1 + o[1]) * Math.sin(z * 1.9 + o[2]);
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(p, i), u = v.clone().normalize();
    const k = 1 + 0.22 * n3(u.x * 2, u.y * 2, u.z * 2) + 0.08 * n3(u.x * 6, u.y * 6, u.z * 6) + 0.03 * n3(u.x * 15, u.y * 15, u.z * 15);
    v.copy(u).multiplyScalar(r * k); v.y *= 0.72; p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}
