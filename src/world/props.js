// Reusable, detailed procedural props. Repeated things are always instanced.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { materials } from './materials.js';
import { rng, rr, TAU, textTexture, FONT_SERIF } from '../utils/util.js';
import { tex } from '../utils/textures.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _e = new THREE.Euler();

export function mat4(x, y, z, ry = 0, s = 1, rx = 0, rz = 0) {
  _e.set(rx, ry, rz); _q.setFromEuler(_e);
  if (typeof s === 'number') _s.set(s, s, s); else _s.copy(s);
  return new THREE.Matrix4().compose(_p.set(x, y, z), _q, _s);
}

export function instanced(geo, mat, mats, { shadow = false, receive = false, colors = null } = {}) {
  const im = new THREE.InstancedMesh(geo, mat, Math.max(1, mats.length));
  mats.forEach((m, i) => im.setMatrixAt(i, m));
  im.count = mats.length;
  if (colors) colors.forEach((c, i) => im.setColorAt(i, c));
  im.castShadow = shadow; im.receiveShadow = receive;
  im.instanceMatrix.needsUpdate = true;
  im.computeBoundingSphere();
  return im;
}

export function mesh(geo, mat, x = 0, y = 0, z = 0, { shadow = false, receive = false, ry = 0 } = {}) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry;
  m.castShadow = shadow; m.receiveShadow = receive; return m;
}

export function merged(list) {
  // list of [geometry, matrix]
  return mergeGeometries(list.map(([g, m]) => { const c = g.index ? g.toNonIndexed() : g.clone(); if (m) c.applyMatrix4(m); return c; }), false);
}

// ---- organic shapes ---------------------------------------------------------
let roseGeo = null;
/** lod 0: hero rose (528 tris, cake & close-ups). lod 1: bed rose (176 tris) for mass-instanced flower beds —
 *  keeps the plaza under the Apple GPU's per-frame geometry cliff (see App.js preset notes). */
export function roseGeometry(lod = 0) {
  if (lod) return roseLow || (roseLow = buildRose(2));
  if (roseGeo) return roseGeo;
  return (roseGeo = buildRose(3));
}
let roseLow = null;
// All of the large beds are static. Use their closest edge to choose a flower
// mesh, keeping the same instance colours, scale and placement at every distance.
export function flowerDetail(ctx, gardenLevels = new Map()) {
  const pairs=new Map([[roseGeometry(1),buildRose(1)],[hydrangeaGeometry(),new THREE.IcosahedronGeometry(.365,1)]]);
  const beds=[];
  ctx.scene.updateMatrixWorld(true);
  ctx.scene.traverse(o=>{
    if(!o.isInstancedMesh||(!pairs.has(o.geometry)&&!gardenLevels.has(o.geometry)))return;
    o.computeBoundingSphere();
    const b=o.boundingSphere.clone().applyMatrix4(o.matrixWorld);
    const border=gardenLevels.has(o.geometry);
    beds.push({o,b,close:o.geometry,far:border?gardenLevels.get(o.geometry):pairs.get(o.geometry),scale:border ? .35 : o.name==='plaza-roses' ? .52 : 1});
  });
  return ()=>{
    const cam=ctx.camera;
    const range=ctx.photoMode?.active ? Infinity : 49/Math.tan(cam.fov*Math.PI/360);
    for(const bed of beds){
      const {o,b,close,far}=bed;
      const limit=b.radius+range*bed.scale+(o.geometry===close?6:0);
      o.geometry=cam.position.distanceToSquared(b.center)>limit*limit?far:close;
    }
  };
}
function buildRose(seg) {
  // The edges of each petal wrap around the bud. Curl the last row over
  // the lip so both the overhead and the side profile read as a rose.
  const pos=[],uv=[],idx=[];
  for(let layer=0;layer<4;layer++){
    const n=[4,5,6,7][layer],h=.376-layer*.05;
    const cols=seg>2?4:seg,rows=seg>2?3:seg;
    for(let j=0;j<n;j++){
      const a=(j/n+.143*layer)*TAU;
      const base=pos.length/3;
      for(let i=0;i<=rows;i++){
        const t=i/rows;
        for(let k=0;k<=cols;k++){
          const f=2*k/cols-1;
          const b=a+f*(.38+t*.85)*4.7/n+t*.33;
          const edge=f*f;
          const lip=t**4;
          const r=(.048+layer*.066)*(.38+.62*t)+(.044+.024*layer)*lip+
            .023*Math.sin(Math.PI*t)-.029*edge*t+.017*t*f;
          pos.push(Math.sin(b)*r,.008+t*h+.026*Math.sin(Math.PI*t)-t*(.048*edge+.014*f)
            -lip*.029*Math.cos(f*5+a*3),Math.cos(b)*r);
          uv.push(k/cols,t);
          if(i&&k){
            const p=base+i*(cols+1)+k;
            idx.push(p-cols-2,p-cols-1,p,p-cols-2,p,p-1);
          }
        }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();
  return g;
}

let hydGeo = null;
export function hydrangeaGeometry() {
  if (hydGeo) return hydGeo;
  const parts = [];
  const flo = new THREE.OctahedronGeometry(0.1, 0);
  for (let i = 0; i < 60; i++) {
    const v = new THREE.Vector3(rng() - 0.5, rng() * 0.8, rng() - 0.5).normalize().multiplyScalar(0.32);
    parts.push([flo, new THREE.Matrix4().compose(v, new THREE.Quaternion().random(), new THREE.Vector3(1, 0.5, 1))]);
  }
  hydGeo = merged(parts);
  return hydGeo;
}

export function strawberryGeometry() {
  const pts = [];
  for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new THREE.Vector2(Math.sin(t * Math.PI) * 0.32 * (1 - t * 0.45) + 0.001, t * 0.75)); }
  const g = new THREE.LatheGeometry(pts, 14);
  return g;
}

let balloonG = null;
export function balloonGeometry() {
  if (balloonG) return balloonG;
  const pts = [];
  for (let i = 0; i <= 18; i++) {
    const t = i / 18, a = t * Math.PI;
    const r = Math.sin(a) * (0.5 + 0.12 * Math.sin(a)) * (1 - 0.25 * Math.pow(1 - t, 3));
    pts.push(new THREE.Vector2(Math.max(r, 0.001), -Math.cos(a) * 0.62));
  }
  const body = new THREE.LatheGeometry(pts, 22);
  const knot = new THREE.CylinderGeometry(0.03, 0.06, 0.08, 8); knot.translate(0, -0.66, 0);
  balloonG = mergeGeometries([body, knot]);
  return balloonG;
}

export function skyLanternGeometry() {
  const pts = [new THREE.Vector2(0.24, 0), new THREE.Vector2(0.3, 0.2), new THREE.Vector2(0.34, 0.5), new THREE.Vector2(0.33, 0.7), new THREE.Vector2(0.26, 0.82), new THREE.Vector2(0.001, 0.86)];
  return new THREE.LatheGeometry(pts, 16);
}

// ---- architecture & furniture ------------------------------------------------
export function column(h = 6, r = 0.45, mat = null) {
  const M = materials();
  const g = new THREE.Group();
  const shaft = new THREE.CylinderGeometry(r, r * 1.08, h, 20, 1);
  // fluting via vertex displacement
  const p = shaft.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x);
    const k = 1 - 0.05 * Math.pow(Math.abs(Math.cos(a * 10)), 3);
    p.setX(i, x * k); p.setZ(i, z * k);
  }
  shaft.computeVertexNormals();
  g.add(mesh(shaft, mat || M.marble, 0, h / 2 + 0.3, 0, { shadow: true }));
  const base = new THREE.CylinderGeometry(r * 1.4, r * 1.5, 0.3, 24);
  g.add(mesh(base, M.gold, 0, 0.15, 0));
  const cap = new THREE.CylinderGeometry(r * 1.5, r * 1.1, 0.45, 24);
  g.add(mesh(cap, M.gold, 0, h + 0.5, 0));
  const ring = new THREE.TorusGeometry(r * 1.1, 0.06, 8, 32); ring.rotateX(Math.PI / 2);
  g.add(mesh(ring, M.gold, 0, h * 0.75, 0));
  return g;
}

export function lampPost(h = 4.2) {
  const M = materials();
  const g = new THREE.Group();
  const pole = new THREE.CylinderGeometry(0.07, 0.12, h, 12);
  g.add(mesh(pole, M.goldSatin, 0, h / 2, 0, { shadow: true }));
  g.add(mesh(new THREE.CylinderGeometry(0.28, 0.35, 0.35, 16), M.goldSatin, 0, 0.17, 0));
  const arm = new THREE.TorusGeometry(0.35, 0.03, 8, 20, Math.PI); arm.rotateZ(Math.PI / 2);
  g.add(mesh(arm, M.gold, 0, h - 0.1, 0));
  const globe = new THREE.SphereGeometry(0.26, 14, 10);
  g.add(mesh(globe, M.bulbWhite, 0, h + 0.3, 0));
  g.add(mesh(new THREE.ConeGeometry(0.32, 0.25, 16), M.gold, 0, h + 0.65, 0));
  return g;
}

export function bench() {
  const M = materials();
  const g = new THREE.Group();
  for (let i = 0; i < 6; i++) g.add(mesh(new THREE.BoxGeometry(1.9, 0.05, 0.09), M.woodWhite, 0, 0.48, -0.25 + i * 0.1));
  for (let i = 0; i < 4; i++) { const s = mesh(new THREE.BoxGeometry(1.9, 0.09, 0.04), M.woodWhite, 0, 0.62 + i * 0.13, -0.33); s.rotation.x = -0.15; g.add(s); }
  for (const x of [-0.85, 0.85]) {
    const leg = new THREE.TorusGeometry(0.28, 0.035, 8, 16, Math.PI); leg.rotateY(Math.PI / 2);
    g.add(mesh(leg, M.goldSatin, x, 0.2, 0));
    g.add(mesh(new THREE.BoxGeometry(0.05, 0.9, 0.05), M.goldSatin, x, 0.6, -0.34));
    g.add(mesh(new THREE.BoxGeometry(0.05, 0.05, 0.6), M.goldSatin, x, 0.7, -0.05));
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

let chairGeo = null;
export function chairGeometries() {
  if (chairGeo) return chairGeo;
  const frame = [], seat = [];
  for (const [x, z] of [[-0.22, -0.2], [0.22, -0.2], [-0.22, 0.2], [0.22, 0.2]]) frame.push([new THREE.CylinderGeometry(0.025, 0.018, 0.48, 8), mat4(x, 0.24, z)]);
  frame.push([new THREE.TorusGeometry(0.24, 0.025, 8, 20, Math.PI), mat4(0, 0.85, -0.22)]);
  frame.push([new THREE.CylinderGeometry(0.02, 0.02, 0.4, 6), mat4(-0.23, 0.68, -0.22)]);
  frame.push([new THREE.CylinderGeometry(0.02, 0.02, 0.4, 6), mat4(0.23, 0.68, -0.22)]);
  seat.push([new THREE.BoxGeometry(0.52, 0.08, 0.5, 2, 1, 2), mat4(0, 0.5, 0)]);
  seat.push([new THREE.BoxGeometry(0.4, 0.34, 0.05), mat4(0, 0.75, -0.22)]);
  seat.push([new THREE.SphereGeometry(1,12,6),mat4(0,.891,-.22,0,new THREE.Vector3(.214,.167,.032))]);
  for(const x of [-.22,.22]){
    frame.push([new THREE.CylinderGeometry(.037,.035,.056,8),mat4(x,.163,-.2)]);
    frame.push([new THREE.SphereGeometry(.038,8,4),mat4(x,.86,-.22)]);
  }
  chairGeo = { frame: merged(frame), seat: merged(seat) };
  return chairGeo;
}

export function textPlane(text, w, h, opts = {}) {
  const t = textTexture(text, { width: opts.cw || 1024, height: opts.ch || Math.round(1024 * h / w), ...opts });
  const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: opts.double ? THREE.DoubleSide : THREE.FrontSide, toneMapped: opts.toneMapped ?? true });
  if (opts.intensity) m.color.setScalar(opts.intensity);
  const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  me.userData.setText = (s, o2 = {}) => { m.map.dispose(); m.map = textTexture(s, { width: opts.cw || 1024, height: opts.ch || Math.round(1024 * h / w), ...opts, ...o2 }); m.needsUpdate = true; };
  return me;
}

/** String of warm bulbs hanging between points with sag. Returns {line, bulbs mats} to batch. */
export function stringLightCurve(a, b, sag = 1.2) {
  const mid = a.clone().lerp(b, 0.5); mid.y -= sag;
  return new THREE.QuadraticBezierCurve3(a, mid, b);
}
export function buildStringLights(curves, { spacing = 0.6, mat = null } = {}) {
  const M = materials();
  const g = new THREE.Group();
  const wires = [], bulbs = [];
  for (const c of curves) {
    wires.push([new THREE.TubeGeometry(c, 20, 0.012, 4, false), null]);
    const len = c.getLength(), n = Math.max(2, Math.floor(len / spacing));
    for (let i = 1; i < n; i++) { const p = c.getPoint(i / n); bulbs.push(mat4(p.x, p.y - 0.06, p.z)); }
  }
  if (wires.length) g.add(new THREE.Mesh(merged(wires), M.wire));
  const bulb = new THREE.IcosahedronGeometry(0.07, 0);
  g.add(instanced(bulb, mat || M.bulb, bulbs));
  return g;
}

/** Gift box with separate lid, ribbon and bow so it can be opened. */
export function giftBox(w, h, d, color, ribbonColor) {
  const box = new THREE.Group();
  const body = new THREE.Group();
  const lid = new THREE.Group();
  const cMat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.35, clearcoat: 0.6, sheen: 0.5, sheenColor: 0xffffff });
  const rMat = new THREE.MeshPhysicalMaterial({ color: ribbonColor, roughness: 0.25, metalness: 0.5, sheen: 1, sheenColor: 0xffffff, side: THREE.DoubleSide });
  const bh = h * 0.82;
  body.add(mesh(new THREE.BoxGeometry(w, bh, d), cMat, 0, bh / 2, 0, { shadow: true, receive: true }));
  body.add(mesh(new THREE.BoxGeometry(w * 0.14, bh + 0.01, d + 0.02), rMat, 0, bh / 2, 0));
  body.add(mesh(new THREE.BoxGeometry(w + 0.02, bh + 0.01, d * 0.14), rMat, 0, bh / 2, 0));
  const lh = h - bh;
  lid.add(mesh(new THREE.BoxGeometry(w * 1.06, lh, d * 1.06), cMat, 0, lh / 2, 0, { shadow: true }));
  lid.add(mesh(new THREE.BoxGeometry(w * 0.14, lh + 0.01, d * 1.08), rMat, 0, lh / 2, 0));
  lid.add(mesh(new THREE.BoxGeometry(w * 1.08, lh + 0.01, d * 0.14), rMat, 0, lh / 2, 0));
  const bow = new THREE.Group();
  const s = Math.min(w, d) * 0.28;
  for (const a of [0.6, -0.6, Math.PI + 0.6, Math.PI - 0.6]) {
    const loop = new THREE.TorusGeometry(s * 0.55, s * 0.16, 8, 20); loop.scale(1, 0.62, 0.45);
    const lm = mesh(loop, rMat); lm.rotation.set(0, a, Math.PI / 2 - 0.4); lm.position.set(Math.cos(a) * s * 0.45, s * 0.35, -Math.sin(a) * s * 0.45);
    bow.add(lm);
  }
  bow.add(mesh(new THREE.SphereGeometry(s * 0.22, 12, 8), rMat, 0, s * 0.2, 0));
  bow.position.y = lh; lid.add(bow);
  lid.position.y = bh;
  box.add(body, lid);
  box.userData = { body, lid, bow, h };
  return box;
}

/** Elegant three-tier fountain basin (water handled by GPU water jets). */
export function fountainBasin(scale = 1) {
  const M = materials();
  const g = new THREE.Group();
  const lathe = (pts, mat, y = 0) => { const l = new THREE.LatheGeometry(pts.map(([x, yy]) => new THREE.Vector2(x * scale, yy * scale)), 48); const m = mesh(l, mat, 0, y, 0, { shadow: true, receive: true }); g.add(m); return m; };
  lathe([[0.01, 0], [4.2, 0], [4.4, 0.15], [4.4, 0.7], [4.1, 0.75], [4.0, 0.3], [0.01, 0.3]], M.marble);
  lathe([[0.01, 0.3], [0.7, 0.3], [0.5, 1.2], [0.45, 2.0], [1.8, 2.2], [2.0, 2.45], [1.85, 2.5], [0.01, 2.35]], M.marble);
  lathe([[0.01, 2.4], [0.25, 2.4], [0.2, 3.4], [0.9, 3.6], [1.0, 3.75], [0.85, 3.8], [0.01, 3.7]], M.gold);
  const ringG = new THREE.TorusGeometry(4.25 * scale, 0.07 * scale, 8, 64); ringG.rotateX(Math.PI / 2);
  g.add(mesh(ringG, M.gold, 0, 0.74 * scale, 0));
  const pool = new THREE.CircleGeometry(4.0 * scale, 48); pool.rotateX(-Math.PI / 2);
  g.add(mesh(pool, M.water, 0, 0.6 * scale, 0, { receive: true }));
  const pool2 = new THREE.CircleGeometry(1.85 * scale, 32); pool2.rotateX(-Math.PI / 2);
  g.add(mesh(pool2, M.water, 0, 2.42 * scale, 0));
  return g;
}

/** Stylised cherry-blossom tree; returns trunk mesh + blossom card transforms. */
export function blossomTree(seed = 0, height = 6.5) {
  const parts = [];
  const tips = [],coarse=[];
  const branch = (start, dir, len, rad, depth) => {
    const end = start.clone().addScaledVector(dir, len);
    const mid = start.clone().lerp(end, 0.5).add(new THREE.Vector3(rr(-0.3, 0.3), rr(-0.1, 0.2), rr(-0.3, 0.3)).multiplyScalar(len * 0.3));
    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
    const sides=depth===4?16:depth>=2?9:5,steps=depth<2?4:7;
    const tg = new THREE.TubeGeometry(curve, steps, rad, sides, false);
    const p = tg.attributes.position;
    // taper
    for (let i = 0; i < p.count; i++) {
      const seg = Math.floor(i / (sides+1)) / steps;
      const c = curve.getPointAt(seg);
      const f=(1-seg*.4)*(1+.069*Math.sin(5*TAU*(i%(sides+1))/sides+seg*3)+(depth===4?.85*(1-seg)**5:0));
      p.setXYZ(i,c.x+(p.getX(i)-c.x)*f,c.y+(p.getY(i)-c.y)*f,c.z+(p.getZ(i)-c.z)*f);
    }
    tg.computeVertexNormals();
    parts.push([tg, null]);
    if(depth>0)coarse.push([new THREE.TubeGeometry(curve,3,rad*.86,5,false),null]);
    if (depth <= 0) { tips.push(end); return; }
    const n = depth > 2 ? 3 : 2 + (rng() < 0.5 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const nd = dir.clone().add(new THREE.Vector3(rr(-0.9, 0.9), rr(0.1, 0.6), rr(-0.9, 0.9))).normalize();
      branch(end, nd, len * rr(0.62, 0.8), rad * 0.62, depth - 1);
    }
    if (depth < 3) tips.push(end.clone().lerp(start, 0.3));
  };
  branch(new THREE.Vector3(0, 0, 0), new THREE.Vector3(rr(-0.1, 0.1), 1, rr(-0.1, 0.1)).normalize(), height * 0.42, 0.28, 4);
  const trunk = merged(parts);
  const cards = [];
  for (const t of tips) {
    const n = 10;
    for (let i = 0; i < n; i++) {
      const o = new THREE.Vector3(rr(-1, 1), rr(-0.6, 0.8), rr(-1, 1)).multiplyScalar(1.1);
      cards.push({ p: t.clone().add(o), r: new THREE.Euler(rng() * TAU, rng() * TAU, rng() * TAU), s: rr(0.9, 1.5) });
    }
  }
  return { trunk, cards, coarse:merged(coarse) };
}

/** Elegant flower-carpet/hedge row: returns {hedge geometry list, rose transforms}. */
export function hedgeRow(a, b, width = 0.8, height = 0.7) {
  const d = b.clone().sub(a), len = d.length(), ang = Math.atan2(d.x, d.z);
  const geo = new THREE.BoxGeometry(width, height, len, 2, 2, Math.ceil(len / 1.5));
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const n = geo.attributes.normal;
    uv.setXY(i, uv.getX(i) * (Math.abs(n.getX(i)) > 0.5 ? len : width),
      uv.getY(i) * (Math.abs(n.getY(i)) > 0.5 ? len : height));
  }
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0) { p.setX(i, p.getX(i) * 0.85); p.setY(i, y + Math.sin(p.getZ(i) * 2.1) * 0.05); } }
  geo.computeVertexNormals();
  const m = new THREE.Matrix4().compose(a.clone().lerp(b, 0.5).setY(height / 2), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ang), new THREE.Vector3(1, 1, 1));
  const roses = [];
  const n = Math.floor(len / 0.55);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const pt = a.clone().lerp(b, t);
    const off = (rng() - 0.5) * width * 0.6;
    const nx = Math.cos(ang), nz = -Math.sin(ang);
    roses.push(mat4(pt.x + nx * off, height + 0.02, pt.z + nz * off, rng() * TAU, rr(0.35, 0.5), rr(-0.3, 0.3), rr(-0.3, 0.3)));
  }
  return { geo, matrix: m, roses };
}

/** Big illuminated sign with marquee bulbs around its frame. */
export function marqueeSign(text, w, h, opts = {}) {
  const M = materials();
  const g = new THREE.Group();
  const back = mesh(new THREE.BoxGeometry(w + 0.6, h + 0.6, 0.25), M.velvetBlue, 0, 0, -0.15);
  g.add(back);
  const frame = new THREE.EdgesGeometry(new THREE.BoxGeometry(w + 0.6, h + 0.6, 0.3));
  g.add(new THREE.LineSegments(frame, new THREE.LineBasicMaterial({ color: 0xf0c983 })));
  const tp = textPlane(text, w, h, { color: '#fff1d0', glow: 'rgba(255,190,120,1)', glowBlur: 30, intensity: 1.6, ...opts });
  tp.position.z = 0.02;
  g.add(tp);
  const bulbs = [];
  const per = Math.floor((w + 0.6) / 0.45), perH = Math.floor((h + 0.6) / 0.45);
  for (let i = 0; i <= per; i++) { const x = -w / 2 - 0.3 + i * (w + 0.6) / per; bulbs.push(mat4(x, h / 2 + 0.3, 0.05), mat4(x, -h / 2 - 0.3, 0.05)); }
  for (let i = 1; i < perH; i++) { const y = -h / 2 - 0.3 + i * (h + 0.6) / perH; bulbs.push(mat4(-w / 2 - 0.3, y, 0.05), mat4(w / 2 + 0.3, y, 0.05)); }
  g.add(instanced(new THREE.IcosahedronGeometry(0.08, 0), M.bulb, bulbs));
  g.userData.text = tp;
  return g;
}

export function glowSprite(color = 0xffd08a, size = 2, opacity = 0.8) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.glow(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.set(size, size, 1);
  return s;
}

export function textBanner(text, w = 1.2, h = 3.6, color = '#f7b6cd') {
  // vertical silk banner with Chinese text, waves in the wind via shader
  const t = textTexture(text, { width: 256, height: 768, size: 150, color: '#fff3d6', glow: 'rgba(255,200,120,0.9)', font: FONT_SERIF, lines: text.split('') });
  const geo = new THREE.PlaneGeometry(w, h, 6, 18); geo.translate(0, -h / 2, 0);
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.4, sheen: 1, sheenColor: 0xffffff, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 1.2 });
  addWave(m, 0.18);
  return new THREE.Mesh(geo, m);
}

/** Make a material sway (cloth/foliage) in world space. amplitude scales with distance from local y=0 downward. */
export const windUniform = { value: 0 };
export function addWave(mat, amp = 0.2, mode = 'cloth') {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uWind = windUniform;
    sh.vertexShader = 'uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      ${mode === 'cloth'
        ? `float wk = clamp(-position.y, 0.0, 10.0); transformed.z += sin(uWind*2.0 + position.y*1.3 + position.x*2.0) * ${amp.toFixed(3)} * wk * 0.5; transformed.x += sin(uWind*1.3 + position.y*0.9) * ${amp.toFixed(3)} * wk * 0.15;`
        : `vec4 wp = vec4(transformed,1.0);
           #ifdef USE_INSTANCING
             wp = instanceMatrix * wp;
           #endif
           wp = modelMatrix * wp;
           float ph = wp.x*0.35 + wp.z*0.27;
           transformed.x += sin(uWind*1.4 + ph) * ${amp.toFixed(3)}; transformed.z += cos(uWind*1.1 + ph*1.3) * ${amp.toFixed(3)} * 0.7;`}
    `);
  };
  mat.customProgramCacheKey = () => 'wave' + mode + amp;
  return mat;
}
