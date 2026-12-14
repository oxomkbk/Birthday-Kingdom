// Transport network: the luxury birthday sightseeing train on a real looped railway (8 stations, a bridge
// across the moonlight lake, curved track followed by arc length — no teleporting), drivable golf carts &
// flower carriages (steering, braking, reverse, collisions, headlights, chase/driver cameras), swan boats on
// the lake, and the scenic cable car up to the floating Celestial Isle.
import * as THREE from 'three';
import { materials } from '../world/materials.js';
import { mat4, instanced, mesh, merged, glowSprite, textPlane, lampPost } from '../world/props.js';
import { railR, waterSdf, hillHeight, LAKE } from '../world/zones.js';
import { WATER_LEVEL, rockGeometry } from '../world/Water.js';
import { clamp, damp, TAU, rr, mulberry32, FONT_SERIF, FONT_CALLI } from '../utils/util.js';
import { tex } from '../utils/textures.js';

export const STATIONS = [
  { a: -Math.PI * 0.75, name: '回忆画廊站', en: 'Memory Gallery', icon: '🖼️' },
  { a: -Math.PI / 2, name: '音乐盛典站', en: 'Concert Festival', icon: '🎤' },
  { a: -0.79, name: '烟花观景台站', en: 'Fireworks Terrace', icon: '🎆' },
  { a: -0.12, name: '梦幻游乐园站', en: 'Amusement Park', icon: '🎡' },
  { a: Math.PI / 4, name: '天空之城站', en: 'Celestial Isle', icon: '🪐' },
  { a: Math.PI / 2, name: '蛋糕广场站', en: 'Birthday Cake Plaza', icon: '🎂' },
  { a: 2.25, name: '月光湖站', en: 'Moonlight Lake', icon: '🌙' },
  { a: Math.PI - 0.02, name: '浪漫花园站', en: 'Romantic Garden', icon: '🌸' },
];
const RAIL_Y = 0.32, BRIDGE_Y = 4.6, CRUISE = 11, DWELL = 14;
const ISLE = new THREE.Vector3(214, 62, 214), ISLE_R = 24;

export class Transport {
  constructor(ctx) {
    this.ctx = ctx;
    this.M = materials();
    const g = this.group = new THREE.Group(); g.name = 'transport';
    this._headlight(null);
    ctx.scene.add(g);
    this.tmp = new THREE.Vector3(); this.tmp2 = new THREE.Vector3();
    this._track();
    this._stations();
    this._train();
    this._carts();
    this._boats();
    this._cableCar();
    this.view = 'inside';
    addEventListener('keydown', e => {
      if (e.code !== 'KeyT' || e.target.closest?.('input,textarea')) return;
      const r = ctx.player.rideState; if (!r?.vehicle) return;
      r.vehicle.cam = r.vehicle.cam === 'chase' ? 'inside' : 'chase';
      ctx.ui.toast(r.vehicle.cam === 'chase' ? '🎥 车外追随视角' : '🪑 车内视角', 1400);
    });
  }

  // ================================================================== railway
  railPoint(a, out = new THREE.Vector3()) { const r = railR(a); return out.set(Math.cos(a) * r, 0, Math.sin(a) * r); }
  _track() {
    const N = 1600, pts = [];
    for (let i = 0; i < N; i++) {
      const a = -Math.PI + i / N * TAU, p = this.railPoint(a);
      const w = waterSdf(p.x, p.z);
      p.y = Math.max(RAIL_Y, hillHeight(p.x, p.z) + RAIL_Y);
      p.userData = w; pts.push(p);
    }
    // bridge elevation with smooth ramps (over the lake + 30 m approach each side)
    const over = pts.map(p => (p.userData < 6 ? 1 : 0));
    const ramp = over.map((_, i) => { let m = 0; for (let k = -40; k <= 40; k++) if (over[(i + k + N) % N]) m = Math.max(m, 1 - Math.abs(k) / 40); return m; });
    pts.forEach((p, i) => { const k = ramp[i]; p.y = p.y * (1 - k) + (BRIDGE_Y + RAIL_Y) * k * k * (3 - 2 * k) + p.y * k * (1 - k * k * (3 - 2 * k)); });
    this.bridgeMask = ramp;
    const curve = this.curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
    curve.arcLengthDivisions = 4000;
    this.L = curve.getLength();
    const M = this.M, g = this.group;
    // ballast bed + rails (ribbons following the curve)
    const S = 2600, frames = [];
    for (let i = 0; i <= S; i++) {
      const u = i / S, p = curve.getPointAt(u % 1), t = curve.getTangentAt(u % 1);
      const side = new THREE.Vector3(-t.z, 0, t.x).normalize();
      frames.push({ p, t, side });
    }
    this.frames = frames;
    const ribbon = (half, yOff, inset = 0) => {
      const pos = [], idx = [], uv = [];
      frames.forEach((f, i) => {
        for (const s of [-1, 1]) { const q = f.p.clone().addScaledVector(f.side, s * half + inset); pos.push(q.x, q.y + yOff, q.z); uv.push(s * 0.5 + 0.5, i * 0.25); }
        if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      });
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
      return geo;
    };
    const bed = new THREE.Mesh(ribbon(1.7, -0.16), new THREE.MeshStandardMaterial({ color: 0x3a3438, roughness: 0.95 }));
    bed.receiveShadow = true; g.add(bed);
    const railMat = new THREE.MeshStandardMaterial({ color: 0xd8c08a, metalness: 0.95, roughness: 0.22 });
    for (const s of [-0.72, 0.72]) { const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(frames.filter((_, i) => i % 2 === 0).map(f => f.p.clone().addScaledVector(f.side, s).setY(f.p.y + 0.12)), true), 2600, 0.06, 5, true); g.add(new THREE.Mesh(tube, railMat)); }
    // sleepers
    const sl = new THREE.BoxGeometry(2.5, 0.12, 0.34), sm = [];
    const dz = new THREE.Object3D();
    for (let d = 0; d < this.L; d += 0.75) {
      const u = d / this.L, p = curve.getPointAt(u), t = curve.getTangentAt(u);
      dz.position.set(p.x, p.y, p.z); dz.rotation.set(0, Math.atan2(t.x, t.z), 0); dz.updateMatrix(); sm.push(dz.matrix.clone());
    }
    g.add(instanced(sl, M.wood, sm, { receive: true }));
    // bridge across the lake: deck, golden arches, piers, lamps
    const deck = [], arches = [], piers = [], lamps = [];
    for (let i = 0; i < S; i += 4) {
      const f = frames[i], k = ramp[Math.floor(i / S * N) % N];
      if (k < 0.02) continue;
      const yaw = Math.atan2(f.t.x, f.t.z);
      deck.push([new THREE.BoxGeometry(4.2, 0.35, this.L / S * 4 + 0.05), mat4(f.p.x, f.p.y - 0.3, f.p.z, yaw)]);
      if (i % 24 === 0 && f.p.y > 1.2) for (const s of [-1.6, 1.6]) { const q = f.p.clone().addScaledVector(f.side, s); piers.push([new THREE.CylinderGeometry(0.35, 0.45, f.p.y + 3, 10), mat4(q.x, (f.p.y - 3) / 2 - 0.5, q.z)]); }
      if (i % 48 === 0 && f.p.y > 1.5) for (const s of [-2.2, 2.2]) { const q = f.p.clone().addScaledVector(f.side, s); lamps.push(q.setY(f.p.y + 1.6)); }
    }
    if (deck.length) {
      g.add(new THREE.Mesh(merged(deck), M.marble), new THREE.Mesh(merged(piers), M.marble));
      // railing tops in gold along both sides of the elevated part
      for (const s of [-2.05, 2.05]) {
        const segs = []; let cur = [];
        frames.forEach((f, i) => { const k = ramp[Math.floor(i / S * N) % N]; if (k > 0.3 && f.p.y > 1.0) cur.push(f.p.clone().addScaledVector(f.side, s).setY(f.p.y + 0.9)); else if (cur.length) { segs.push(cur); cur = []; } });
        if (cur.length) segs.push(cur);
        for (const c of segs) if (c.length > 4) g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c.filter((_, i) => i % 3 === 0)), c.length, 0.06, 6), M.gold));
      }
      const bulb = new THREE.SphereGeometry(0.22, 12, 8), lm = [], pm = [];
      for (const q of lamps) { lm.push(mat4(q.x, q.y + 0.95, q.z)); pm.push([new THREE.CylinderGeometry(0.06, 0.08, 1.7, 8), mat4(q.x, q.y, q.z)]); }
      g.add(instanced(bulb, new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.75, 0.45).multiplyScalar(4) }), lm), new THREE.Mesh(merged(pm), M.gold));
    }
    // trackside lamp posts (emissive — no extra real-time lights)
    const posts = [], bulbs = [];
    for (let d = 7; d < this.L; d += 26) {
      const u = d / this.L, p = curve.getPointAt(u), t = curve.getTangentAt(u), side = new THREE.Vector3(-t.z, 0, t.x).normalize();
      if (ramp[Math.floor(u * N) % N] > 0.2) continue;
      const q = p.clone().addScaledVector(side, -2.6); q.y = hillHeight(q.x, q.z);
      posts.push([new THREE.CylinderGeometry(0.07, 0.1, 3.4, 8), mat4(q.x, q.y + 1.7, q.z)]);
      bulbs.push(mat4(q.x, q.y + 3.5, q.z));
    }
    g.add(new THREE.Mesh(merged(posts), M.gold), instanced(new THREE.SphereGeometry(0.2, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.8, 0.5).multiplyScalar(3.5) }), bulbs));
    // the player can cross at level crossings but never stands inside a passing train (handled per frame)
  }
  /** arc-length position u (0..1) of the rail closest to angle a */
  uAtAngle(a) {
    let best = 0, bd = 1e9;
    for (let i = 0; i < this.frames.length; i += 2) { const p = this.frames[i].p; let d = Math.atan2(p.z, p.x) - a; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) < bd) { bd = Math.abs(d); best = i / (this.frames.length - 1); } }
    return best;
  }

  // ================================================================== stations
  _stations() {
    const M = this.M;
    this.stations = STATIONS.map((S, i) => {
      const u = this.uAtAngle(S.a), p = this.curve.getPointAt(u), t = this.curve.getTangentAt(u);
      const inward = new THREE.Vector3(-p.x, 0, -p.z).normalize();
      const side = new THREE.Vector3(-t.z, 0, t.x).normalize(); if (side.dot(inward) < 0) side.negate();
      const c = p.clone().addScaledVector(side, 4.2); c.y = 0;
      const yaw = Math.atan2(t.x, t.z);
      const grp = new THREE.Group(); grp.position.copy(c); grp.rotation.y = yaw; this.group.add(grp);
      // platform: raised marble deck with gold edge, canopy on slender columns, benches, sign
      grp.add(mesh(new THREE.BoxGeometry(4.6, 0.62, 28), M.marble, 0, 0.31, 0, { receive: true }));
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 28), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.8, 0.45).multiplyScalar(2.2) }));
      edge.position.set(-2.2 * Math.sign(1), 0.64, 0); grp.add(edge);
      const cols = [];
      for (const z of [-11, -3.7, 3.7, 11]) for (const x of [-1.6, 1.6]) cols.push([new THREE.CylinderGeometry(0.11, 0.13, 3.6, 12), mat4(x, 2.42, z)]);
      grp.add(new THREE.Mesh(merged(cols), M.gold));
      const roofShape = new THREE.Shape(); roofShape.moveTo(-2.9, 0); roofShape.quadraticCurveTo(0, 1.3, 2.9, 0); roofShape.lineTo(2.9, -0.12); roofShape.quadraticCurveTo(0, 1.16, -2.9, -0.12); roofShape.lineTo(-2.9, 0);
      const roof = new THREE.ExtrudeGeometry(roofShape, { depth: 26, bevelEnabled: false }); roof.translate(0, 0, -13);
      grp.add(mesh(roof, M.marbleDark || M.marble, 0, 4.25, 0, { shadow: true }));
      // warm light strip under the canopy + hanging lanterns
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.05, 25), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.78, 0.5).multiplyScalar(3) }));
      strip.position.set(0, 4.2, 0); grp.add(strip);
      const benches = []; for (const z of [-7, 0, 7]) benches.push([new THREE.BoxGeometry(0.6, 0.1, 2.2), mat4(1.5, 1.05, z)], [new THREE.BoxGeometry(0.1, 0.55, 2.2), mat4(1.8, 1.3, z)]);
      grp.add(new THREE.Mesh(merged(benches), M.wood));
      // sign
      for (const f of [1, -1]) {   // back-to-back signs so neither side reads mirrored
        const sign = textPlane(`${S.icon} ${S.name}`, 5.6, 1.0, { font: FONT_CALLI, weight: 400, size: 120, color: '#ffe2a8', glow: 'rgba(255,170,90,0.9)' });
        sign.position.set(f * 0.03, 3.55, 0); sign.rotation.y = f * Math.PI / 2; grp.add(sign);
        const en = textPlane(S.en.toUpperCase(), 5.6, 0.4, { font: FONT_SERIF, weight: 600, size: 70, color: '#f6e4c8' });
        en.position.set(f * 0.03, 2.95, 0); en.rotation.y = f * Math.PI / 2; grp.add(en);
      }
      grp.add(mesh(new THREE.BoxGeometry(0.05, 1.7, 5.8), M.gold, 0, 3.3, 0));
      // physics: walkable platform with steps, canopy columns
      const ph = this.ctx.physics;
      const toLocal = (x, z) => { const dx = x - c.x, dz = z - c.z, cs = Math.cos(-yaw), sn = Math.sin(-yaw); return [dx * cs + dz * sn, -dx * sn + dz * cs]; };
      ph.surface((x, z) => { const [lx, lz] = toLocal(x, z); if (Math.abs(lz) > 14) return null; if (Math.abs(lx) <= 2.3) return 0.62; if (lx > 2.3 && lx < 3.4) return 0.31; return null; }, [c.x - 16, c.z - 16, c.x + 16, c.z + 16]);
      grp.add(mesh(new THREE.BoxGeometry(1.1, 0.31, 28), M.marble, 2.85, 0.155, 0, { receive: true }));
      const st = { ...S, i, u, pos: c.clone().setY(0.62), yaw, side, grp, board: c.clone().addScaledVector(side, 1.4) };
      this.ctx.interact.add({ pos: c.clone().setY(1.4), radius: 9, icon: '🚂', label: () => this._stationLabel(st), action: () => this.callTrain(st), enabled: () => this.ctx.player.mode === 'walk' });
      return st;
    });
  }
  _stationLabel(st) {
    const tr = this.train;
    if (this.waiting === st) return `候车中 · 列车约 ${Math.ceil(this.eta(st))} 秒后到站`;
    if (tr.state === 'dwell' && tr.station === st) return `登上生日观光列车（${STATIONS[(st.i + 1) % STATIONS.length].name}方向）`;
    return `${st.name} · 呼叫观光列车（约 ${Math.ceil(this.eta(st))} 秒）`;
  }

  // ================================================================== the train
  _train() {
    const M = this.M;
    const tr = this.train = { u: this.stations[5].u, speed: 0, state: 'dwell', dwell: 6, station: this.stations[5], cars: [], len: 0, wheelRot: 0, chug: 0 };
    const gold = M.gold, body = new THREE.MeshPhysicalMaterial({ color: 0xf7eee8, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08, metalness: 0.1 });
    const pink = new THREE.MeshPhysicalMaterial({ color: 0xe8a2b8, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 });
    const navy = new THREE.MeshPhysicalMaterial({ color: 0x2d3c82, roughness: 0.35, clearcoat: 1, metalness: 0.2 });
    const glowWarm = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.78, 0.52).multiplyScalar(2.6) });
    const wheelGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.16, 24).rotateZ(Math.PI / 2);
    const spokeGeo = new THREE.BoxGeometry(0.06, 1.0, 0.1);
    const mkWheels = (grp, zs, r = 0.55) => {
      const ws = [];
      for (const z of zs) for (const x of [-0.82, 0.82]) {
        const w = new THREE.Group(); w.position.set(x, r, z);
        w.add(new THREE.Mesh(wheelGeo, navy)); const sp = new THREE.Mesh(merged([[spokeGeo, mat4(0, 0, 0)], [spokeGeo, mat4(0, 0, 0, 0, 1, Math.PI / 2)]]), gold); sp.rotation.y = Math.PI / 2; w.add(sp);
        w.scale.setScalar(r / 0.55); grp.add(w); ws.push(w);
      }
      return ws;
    };
    // --- locomotive
    const loco = new THREE.Group(); loco.name = 'locomotive';
    loco.add(mesh(new THREE.BoxGeometry(2.3, 0.5, 8.6), navy, 0, 0.95, 0, { shadow: true }));
    const boiler = new THREE.CylinderGeometry(0.95, 0.95, 5.2, 32).rotateX(Math.PI / 2);
    loco.add(mesh(boiler, pink, 0, 2.15, 1.2, { shadow: true }));
    for (const z of [-0.8, 0.6, 2.0, 3.4]) loco.add(mesh(new THREE.TorusGeometry(0.97, 0.05, 8, 40), gold, 0, 2.15, z));
    loco.add(mesh(new THREE.CylinderGeometry(0.98, 0.98, 0.2, 32).rotateX(Math.PI / 2), gold, 0, 2.15, 3.85));
    const chimney = new THREE.LatheGeometry([[0.22, 0], [0.25, 0.9], [0.45, 1.3], [0.5, 1.45], [0.32, 1.5]].map(([x, y]) => new THREE.Vector2(x, y)), 24);
    loco.add(mesh(chimney, navy, 0, 3.0, 2.9), mesh(new THREE.TorusGeometry(0.48, 0.05, 8, 24).rotateX(Math.PI / 2), gold, 0, 4.45, 2.9));
    loco.add(mesh(new THREE.SphereGeometry(0.42, 20, 14, 0, TAU, 0, Math.PI / 2), gold, 0, 3.05, 1.2));
    // cab with arched windows
    loco.add(mesh(new THREE.BoxGeometry(2.3, 2.3, 2.4), body, 0, 2.35, -2.6, { shadow: true }));
    loco.add(mesh(new THREE.CylinderGeometry(1.5, 1.5, 2.7, 24, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), navy, 0, 3.15, -2.6));
    for (const x of [-1.16, 1.16]) loco.add(mesh(new THREE.PlaneGeometry(1.4, 0.9), glowWarm, x, 2.75, -2.6, { ry: x > 0 ? Math.PI / 2 : -Math.PI / 2 }));
    // headlamp & cowcatcher
    loco.add(mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.4, 20).rotateX(Math.PI / 2), gold, 0, 3.1, 3.95));
    const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.24, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.92, 0.75).multiplyScalar(8) }));
    lamp.position.set(0, 3.1, 4.16); loco.add(lamp);
    const beam = glowSprite(0xfff0c8, 4, 0.55); beam.position.set(0, 3.1, 4.6); loco.add(beam);
    const cc = new THREE.Shape(); cc.moveTo(-1.1, 0); cc.lineTo(1.1, 0); cc.lineTo(0, 1.0); cc.lineTo(-1.1, 0);
    loco.add(mesh(new THREE.ExtrudeGeometry(cc, { depth: 0.8, bevelEnabled: false }).rotateX(-Math.PI / 2), gold, 0, 0.35, 4.3));
    const star = textPlane('生日快乐', 2.0, 0.5, { font: FONT_CALLI, weight: 400, size: 110, color: '#ffe0a0', double: true });
    star.position.set(0, 2.15, 3.97); loco.add(star);
    tr.locoWheels = mkWheels(loco, [-2.6, 0.2, 2.6], 0.62);
    tr.cars.push({ obj: loco, len: 9.0, wheels: tr.locoWheels });
    // --- three carriages with real window openings, warm interiors and seats
    const ws = new THREE.Shape(); ws.moveTo(-5, 0); ws.lineTo(5, 0); ws.lineTo(5, 2.2); ws.lineTo(-5, 2.2); ws.lineTo(-5, 0);
    for (let k = 0; k < 4; k++) { const x = -3.9 + k * 2.6, h = new THREE.Path(); h.moveTo(x - 0.85, 0.85); h.lineTo(x + 0.85, 0.85); h.lineTo(x + 0.85, 1.65); h.absarc(x, 1.65, 0.85, 0, Math.PI, false); h.lineTo(x - 0.85, 0.85); ws.holes.push(h); }
    const wall = new THREE.ExtrudeGeometry(ws, { depth: 0.1, bevelEnabled: false, curveSegments: 10 }); wall.rotateY(Math.PI / 2);
    const frame = []; for (let k = 0; k < 4; k++) frame.push([new THREE.TorusGeometry(0.86, 0.05, 6, 24, Math.PI), mat4(0, 1.65, -3.9 + k * 2.6, Math.PI / 2)]);
    const frameGeo = merged(frame);
    const roofS = new THREE.Shape(); roofS.moveTo(-1.3, 0); roofS.quadraticCurveTo(0, 0.9, 1.3, 0); roofS.lineTo(1.3, -0.1); roofS.quadraticCurveTo(0, 0.78, -1.3, -0.1); roofS.lineTo(-1.3, 0);
    const roofG = new THREE.ExtrudeGeometry(roofS, { depth: 10.2, bevelEnabled: false }); roofG.translate(0, 0, -5.1);
    const seatG = new THREE.BoxGeometry(0.85, 0.12, 0.8), backG = new THREE.BoxGeometry(0.85, 0.8, 0.1);
    const velvet = M.velvet;
    for (let c = 0; c < 3; c++) {
      const car = new THREE.Group(); car.name = 'carriage' + c;
      car.add(mesh(new THREE.BoxGeometry(2.5, 0.35, 10.2), navy, 0, 0.95, 0, { shadow: true, receive: true }));
      car.add(mesh(new THREE.BoxGeometry(2.4, 0.05, 10.0), M.carpet || velvet, 0, 1.15, 0));
      for (const x of [-1.22, 1.12]) { const w = new THREE.Mesh(wall, c === 1 ? pink : body); w.position.set(x, 1.12, 0); w.castShadow = true; car.add(w); const f = new THREE.Mesh(frameGeo, gold); f.position.set(x + (x < 0 ? -0.02 : 0.12), 1.12, 0); car.add(f); }
      for (const z of [-5.05, 5.05]) car.add(mesh(new THREE.BoxGeometry(2.5, 2.2, 0.1), body, 0, 2.22, z));
      car.add(mesh(roofG, navy, 0, 3.33, 0, { shadow: true }));
      car.add(mesh(new THREE.BoxGeometry(2.62, 0.08, 10.3), gold, 0, 3.3, 0));
      const ceil = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.04, 9.4), glowWarm); ceil.position.set(0, 3.25, 0); car.add(ceil);
      const seats = [];
      for (let k = 0; k < 4; k++) for (const x of [-0.7, 0.7]) { const z = -3.9 + k * 2.6; seats.push([seatG, mat4(x, 1.6, z)], [backG, mat4(x, 2.0, z - 0.38)]); }
      car.add(new THREE.Mesh(merged(seats), velvet));
      // a ribbon bow on each side
      for (const x of [-1.3, 1.3]) { const b = textPlane('🎀', 0.8, 0.8, { size: 600 }); b.position.set(x, 2.9, 0); b.rotation.y = x > 0 ? Math.PI / 2 : -Math.PI / 2; car.add(b); }
      const wheels = mkWheels(car, [-3.6, 3.6]);
      tr.cars.push({ obj: car, len: 11.0, wheels, seat: new THREE.Vector3(-0.7, 2.25, -1.3) });
    }
    tr.cars.forEach(cr => this.group.add(cr.obj));
    tr.total = tr.cars.reduce((s, c) => s + c.len, 0);
    // interior lights: one real light on the passenger carriage the player rides (inside the 5-light budget)
    tr.cabinLight = new THREE.PointLight(0xffc890, 0, 9, 2); tr.cabinLight.userData.priority = -1000; this.group.add(tr.cabinLight); // managed by the engine; switched by intensity
  }
  /** seconds until the train reaches station st (approx.) */
  eta(st) {
    const tr = this.train;
    let d = (st.u - tr.u) * this.L; if (d < -1) d += this.L;
    let stops = 0; for (const s of this.stations) { let ds = (s.u - tr.u) * this.L; if (ds < 0) ds += this.L; if (ds > 1 && ds < d - 1) stops++; }
    return d / CRUISE + stops * (DWELL + 3) + (tr.state === 'dwell' ? tr.dwell : 0);
  }
  callTrain(st) {
    const tr = this.train, pl = this.ctx.player;
    if (tr.state === 'dwell' && tr.station === st) return this.board(st);
    this.waiting = st;
    this.ctx.ui.toast(`🚂 已呼叫观光列车 · 约 ${Math.ceil(this.eta(st))} 秒后到达${st.name}，可在站台稍候`, 3800);
    this.ctx.audio.sfx('chime');
  }
  board(st) {
    const tr = this.train, pl = this.ctx.player, car = tr.cars[2];
    this.waiting = null;
    this.ctx.audio.sfx('chime');
    const vehicle = { cam: 'inside', kind: 'train' };
    this.riding = { vehicle };
    this._lastHeading = this._heading(car);
    pl.ride({
      label: '生日观光列车', vehicle,
      pos: () => this._trainCam(vehicle),
      update: (dt, P) => { const h = this._heading(car); let d = h - this._lastHeading; d = Math.atan2(Math.sin(d), Math.cos(d)); this._lastHeading = h; if (vehicle.cam === 'inside') P.yaw += d; },
      orient: (cam, P) => { if (vehicle.cam === 'chase') { const o = tr.cars[1].obj.position; cam.lookAt(o.x, o.y + 2.5, o.z); } else cam.rotation.set(P.pitch, P.yaw, 0, 'YXZ'); },
      canExit: () => tr.state === 'dwell',
      onBlocked: () => this.ctx.ui.toast(`列车行驶中 · 将在${tr.next?.name || '下一站'}停靠后下车`, 2200),
      onEnd: () => { this.riding = null; const s = tr.station; const p = s.pos.clone().addScaledVector(s.side, 0.6); pl.teleport(p, pl.yaw); this.ctx.ui.toast(`🚉 ${s.name} 到了`, 2000); },
    });
    pl.yaw = this._heading(car) + Math.PI * 0.5 * (Math.random() < 0.5 ? 1 : -1) * 0.6; pl.pitch = 0;
    this.ctx.progress?.activity?.('train');
    this.ctx.ui.toast('🚂 欢迎乘坐生日观光列车 · 按 T 切换车内/车外视角，到站后按 E 下车', 4200);
  }
  _heading(car) { return car.obj.rotation.y + Math.PI; }
  _trainCam(vehicle) {
    const tr = this.train, car = tr.cars[2].obj;
    if (vehicle.cam === 'chase') {
      const back = this.tmp.set(0, 9, -26).applyQuaternion(tr.cars[3].obj.quaternion).add(tr.cars[3].obj.position);
      back.y = Math.max(back.y, hillHeight(back.x, back.z) + 2);
      return back;
    }
    return this.tmp.copy(tr.cars[2].seat).applyMatrix4(car.matrixWorld);
  }
  _updateTrain(dt) {
    const tr = this.train, L = this.L;
    if (tr.state === 'dwell') {
      tr.dwell -= dt; tr.speed = 0;
      if (this.waiting === tr.station) this.board(tr.station);
      if (tr.dwell <= 0) { tr.state = 'run'; tr.next = this.stations[(this.stations.indexOf(tr.station) + 1) % this.stations.length]; this._near() && this.ctx.audio.sfx('whistle'); }
    } else {
      let d = (tr.next.u - tr.u) * L; if (d < 0) d += L;
      const want = d < 60 ? Math.max(1.2, CRUISE * Math.sqrt(d / 60)) : CRUISE;
      tr.speed = damp(tr.speed, want, tr.speed < want ? 0.6 : 3, dt);
      tr.u = (tr.u + tr.speed * dt / L) % 1;
      if (d < 0.25) { tr.u = tr.next.u; tr.state = 'dwell'; tr.dwell = DWELL; tr.station = tr.next; this._near() && this.ctx.audio.sfx('chime'); }
    }
    // place cars by arc length behind the locomotive
    let off = 0;
    tr.wheelRot += tr.speed * dt / 0.55;
    for (const c of tr.cars) {
      const uF = ((tr.u - (off + 0.5) / L) % 1 + 1) % 1, uB = ((tr.u - (off + c.len - 0.5) / L) % 1 + 1) % 1;
      const a = this.curve.getPointAt(uF, this.tmp), b = this.curve.getPointAt(uB, this.tmp2);
      c.obj.position.copy(a).add(b).multiplyScalar(0.5); c.obj.position.y -= 0.0;
      c.obj.rotation.set(0, Math.atan2(a.x - b.x, a.z - b.z), 0);
      c.obj.rotateX(-Math.asin(clamp((a.y - b.y) / Math.max(0.01, a.distanceTo(b)), -1, 1)));
      c.obj.updateMatrixWorld();
      for (const w of c.wheels) w.rotation.x = tr.wheelRot;
      off += c.len;
    }
    // steam & chuffing
    if (tr.speed > 0.5 || tr.state === 'dwell') {
      tr.chug += dt * (1.2 + tr.speed * 0.4);
      if (tr.chug > 1) {
        tr.chug = 0;
        const top = this.tmp.set(0, 4.6, 2.9).applyMatrix4(tr.cars[0].obj.matrixWorld);
        this.ctx.magic.burst(top, 14, { speed: 1.4, color: [[0.95, 0.92, 1.0], [1.0, 0.85, 0.95]], life: 2.4, size: 0.9, up: 2.5, drag: 1.5, grav: -0.15 });
        if (tr.speed > 0.5 && this._near(60)) this.ctx.audio.sfx('chug', { vol: Math.min(1, tr.speed / CRUISE) });
      }
    }
    // cabin light follows the passenger carriage when someone rides
    tr.cabinLight.intensity = this.riding?.vehicle.kind === 'train' ? 6 : 0;
    if (this.riding) tr.cabinLight.position.set(0, 3.0, 0).applyMatrix4(tr.cars[2].obj.matrixWorld);
    // keep walkers out of the train's way (gentle push)
    const pl = this.ctx.player;
    if (pl.mode === 'walk' && tr.speed > 0.3) for (const c of tr.cars) {
      const lp = this.tmp.copy(pl.pos).sub(c.obj.position); const yaw = c.obj.rotation.y;
      const lx = lp.x * Math.cos(-yaw) - lp.z * Math.sin(-yaw), lz = lp.x * Math.sin(-yaw) + lp.z * Math.cos(-yaw);
      if (Math.abs(lz) < c.len / 2 && Math.abs(lx) < 1.9 && Math.abs(lp.y) < 3) { const s = Math.sign(lx || 1); const nx = s * 1.95; pl.pos.x = c.obj.position.x + nx * Math.cos(yaw) + lz * Math.sin(yaw); pl.pos.z = c.obj.position.z - nx * Math.sin(yaw) + lz * Math.cos(yaw); }
    }
  }
  _near(d = 120) { return this.ctx.camera.position.distanceTo(this.train.cars[0].obj.position) < d; }

  // ================================================================== drivable vehicles
  _carts() {
    const M = this.M;
    const kinds = [
      { kind: 'cart', label: '豪华观光电瓶车', color: 0xf6f0ea, trim: 0xe7b3c3, seats: 4 },
      { kind: 'duo', label: '浪漫双人小车', color: 0xe98fae, trim: 0xffffff, seats: 2 },
      { kind: 'mini', label: '生日主题迷你车', color: 0x8fb8ff, trim: 0xffd27a, seats: 2 },
      { kind: 'flower', label: '魔法花车', color: 0xfff4f8, trim: 0xf29cbc, seats: 2 },
    ];
    const spots = [[56, 66, 0], [-56, 66, 1], [60, -62, 2], [-60, -60, 3], [8, 196, 0], [-150, 104, 1], [-196, 14, 3], [196, -14, 2], [6, -200, 0], [150, 146, 1]];
    this.carts = spots.map(([x, z, k], i) => this._makeCart({ ...kinds[k] }, x, z, Math.atan2(-x, -z) + Math.PI, i));
  }
  _makeCart(spec, x, z, yaw, i) {
    const M = this.M, g = new THREE.Group(); g.name = 'vehicle-' + spec.kind;
    const paint = new THREE.MeshPhysicalMaterial({ color: spec.color, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05, metalness: 0.15 });
    const trim = new THREE.MeshPhysicalMaterial({ color: spec.trim, roughness: 0.3, clearcoat: 1 });
    const L = spec.seats === 4 ? 3.6 : 2.7;
    // rounded body from an extruded side profile
    const sp = new THREE.Shape(); sp.moveTo(-L / 2, 0.35); sp.lineTo(L / 2 - 0.3, 0.35); sp.quadraticCurveTo(L / 2 + 0.15, 0.4, L / 2, 0.9); sp.lineTo(L / 2 - 0.6, 1.0); sp.lineTo(-L / 2 + 0.2, 1.0); sp.quadraticCurveTo(-L / 2 - 0.1, 0.9, -L / 2, 0.35);
    const bodyG = new THREE.ExtrudeGeometry(sp, { depth: 1.4, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 3 }); bodyG.translate(0, 0, -0.7); bodyG.rotateY(Math.PI / 2);
    g.add(mesh(bodyG, paint, 0, 0, 0, { shadow: true }));
    // seats, canopy, posts
    const seat = []; const rows = spec.seats === 4 ? [-0.55, 0.55] : [0];
    for (const z of rows) seat.push([new THREE.BoxGeometry(1.3, 0.18, 0.6), mat4(0, 1.12, z - 0.1)], [new THREE.BoxGeometry(1.3, 0.6, 0.12), mat4(0, 1.45, z - 0.42)]);
    g.add(new THREE.Mesh(merged(seat), M.velvet));
    if (spec.kind === 'flower') {
      // a carriage of roses: flower canopy & garlands
      const fl = [], fc = []; const R = mulberry32(i + 9);
      for (let k = 0; k < 160; k++) { const a = R() * TAU, h = R(); fl.push(mat4(Math.cos(a) * (0.9 - h * 0.5), 2.0 + h * 0.9, Math.sin(a) * (0.9 - h * 0.5) * L / 2.4, R() * 6, 0.12 + R() * 0.06)); fc.push(new THREE.Color([0xffc2d4, 0xffffff, 0xf38bb0, 0xffe2a0][k % 4])); }
      g.add(instanced(new THREE.IcosahedronGeometry(1, 1), M.rosePink, fl, { colors: fc }));
    } else {
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, L * 0.85), trim); roof.position.y = 2.25; g.add(roof);
      const fr = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.12, L * 0.85 + 0.04), M.gold); fr.position.y = 2.2; g.add(fr);
    }
    const posts = []; for (const sx of [-0.72, 0.72]) for (const sz of [-L * 0.38, L * 0.38]) posts.push([new THREE.CylinderGeometry(0.035, 0.035, 1.3, 8), mat4(sx, 1.6, sz)]);
    g.add(new THREE.Mesh(merged(posts), M.gold));
    // steering wheel
    const sw = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 8, 24), M.dark); sw.position.set(-0.32, 1.42, L * 0.22); sw.rotation.x = -0.9; g.add(sw);
    // wheels
    const wg = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 24).rotateZ(Math.PI / 2), hub = new THREE.CylinderGeometry(0.16, 0.16, 0.24, 16).rotateZ(Math.PI / 2);
    const wheels = [];
    for (const sx of [-0.78, 0.78]) for (const sz of [-L * 0.32, L * 0.32]) { const w = new THREE.Group(); w.position.set(sx, 0.32, sz); w.add(new THREE.Mesh(wg, M.dark), new THREE.Mesh(hub, M.gold)); g.add(w); wheels.push(w); }
    // head & tail lights (emissive) + a beam sprite
    const head = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.95, 0.8).multiplyScalar(6) }), tail = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.2, 0.3).multiplyScalar(3) });
    for (const sx of [-0.5, 0.5]) { g.add(mesh(new THREE.SphereGeometry(0.1, 12, 8), head, sx, 0.75, L / 2 + 0.05)); g.add(mesh(new THREE.BoxGeometry(0.2, 0.08, 0.04), tail, sx, 0.75, -L / 2 - 0.08)); }
    const beam = glowSprite(0xfff4d0, 3, 0.35); beam.position.set(0, 0.75, L / 2 + 1.2); g.add(beam);
    g.position.set(x, hillHeight(x, z), z); g.rotation.y = yaw;
    this.group.add(g);
    const v = { spec, g, wheels, L, yaw, speed: 0, steer: 0, cam: 'chase', collider: this.ctx.physics.circle(x, z, L * 0.45, -10, 2.2, 'vehicle'), home: [x, z, yaw] };
    this.ctx.interact.add({ pos: g.position, radius: 3.6, icon: spec.kind === 'flower' ? '🌸' : '🚗', label: `驾驶${spec.label}`, action: () => this.drive(v), enabled: () => this.ctx.player.mode === 'walk' });
    return v;
  }
  /** One shared headlight, attached to whichever vehicle is driven. Lights that exist (even at intensity 0)
   *  are compiled into every lit shader, so idle vehicles carry none. */
  _headlight(v) {
    // always in the scene graph (the engine keeps the spot-light count constant, so no shader recompiles);
    // switched by intensity and re-parented to the driven vehicle, with top priority for a spot slot
    if (!this.head) { this.head = new THREE.SpotLight(0xfff0d0, 0, 28, 0.55, 0.6, 1.4); this.head.userData.priority = -1000; this.group.add(this.head, this.head.target); }
    if (v) { v.g.add(this.head, this.head.target); this.head.position.set(0, 0.8, v.L / 2); this.head.target.position.set(0, 0, v.L / 2 + 10); this.head.intensity = 30; }
    else { this.group.add(this.head, this.head.target); this.head.intensity = 0; }
    this.ctx.engine?.updateLights(true);
  }
  drive(v) {
    const pl = this.ctx.player;
    v.collider.on = false;
    this._headlight(v);
    this.riding = { vehicle: v };
    v.cam = 'chase'; v.camPos = v.g.position.clone().add(new THREE.Vector3(0, 4, 0));
    pl.ride({
      label: v.spec.label, vehicle: v,
      pos: () => this._vehCam(v),
      update: (dt, P) => this._driveStep(v, dt, P),
      orient: (cam, P) => { if (v.cam === 'chase') { const t = v.g.position; cam.lookAt(t.x, t.y + 1.4, t.z); } else cam.rotation.set(P.pitch, P.yaw, 0, 'YXZ'); },
      canExit: () => Math.abs(v.speed) < 2,
      onBlocked: () => this.ctx.ui.toast('先松开油门、按 S 刹车减速再下车', 1600),
      onEnd: () => this._park(v),
    });
    pl.yaw = v.yaw + Math.PI; pl.pitch = -0.08;
    this.ctx.progress?.activity?.('drive');
    this.ctx.ui.toast(`🚗 ${v.spec.label} · W 加速 · S 刹车/倒车 · A/D 转向 · 空格 手刹 · T 切换视角 · E 下车`, 5000);
  }
  _park(v) {
    const pl = this.ctx.player; this.riding = null;
    v.speed = 0; this._headlight(null);
    v.collider.on = false; v.collider = this.ctx.physics.circle(v.g.position.x, v.g.position.z, v.L * 0.45, -10, 2.2, 'vehicle');
    const side = new THREE.Vector3(Math.cos(v.yaw), 0, -Math.sin(v.yaw)).multiplyScalar(1.6 + 0.4);
    pl.teleport(v.g.position.clone().add(side), v.yaw + Math.PI);
  }
  _driveStep(v, dt, P) {
    const k = P.keys, joy = P.joy;
    const thr = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) - (joy?.y || 0);
    const st = (k.has('KeyA') ? 1 : 0) - (k.has('KeyD') ? 1 : 0) - (joy?.x || 0);
    const hand = k.has('Space');
    const max = v.spec.kind === 'flower' ? 9 : 14;
    if (thr > 0) v.speed += (v.speed < 0 ? 18 : 7) * thr * dt;
    else if (thr < 0) v.speed += (v.speed > 0.3 ? -16 : -5) * -thr * dt;
    else v.speed = damp(v.speed, 0, 0.9, dt);
    if (hand) v.speed = damp(v.speed, 0, 5, dt);
    v.speed = clamp(v.speed, -5, max);
    v.steer = damp(v.steer, st * 0.55, 6, dt);
    const turn = v.steer * v.speed / v.L * 1.1;
    v.yaw += turn * dt;
    const fwd = new THREE.Vector3(Math.sin(v.yaw), 0, Math.cos(v.yaw));
    const p = v.g.position, before = p.clone();
    p.addScaledVector(fwd, v.speed * dt);
    this.ctx.physics.resolve(p, v.L * 0.42, p.y, 1.8);
    if (waterSdf(p.x, p.z) < 0.8) p.copy(before);   // no driving into the lake
    const moved = p.distanceTo(before), expected = Math.abs(v.speed * dt);
    if (expected > 0.05 && moved < expected * 0.4) { if (Math.abs(v.speed) > 5) { this.ctx.audio.sfx('pop'); this.ctx.ui.toast('💥 轻轻碰了一下', 900); } v.speed *= 0.3; }
    const gy = this.ctx.physics.groundAt(p.x, p.z, p.y + 0.7);
    p.y = damp(p.y, gy, 12, dt);
    // pitch/roll from the ground slope
    const hf = this.ctx.physics.groundAt(p.x + fwd.x, p.z + fwd.z, p.y + 0.7), hb = this.ctx.physics.groundAt(p.x - fwd.x, p.z - fwd.z, p.y + 0.7);
    v.g.rotation.set(0, v.yaw, 0); v.g.rotateX(-Math.atan2(hf - hb, 2));
    for (const w of v.wheels) w.children.forEach(c => (c.rotation.x += v.speed * dt / 0.32));
    if (P) { if (v.cam === 'inside') P.yaw += turn * dt; }
    if ((this._eng = (this._eng || 0) + dt * (2 + Math.abs(v.speed))) > 1) { this._eng = 0; if (Math.abs(v.speed) > 0.5) this.ctx.audio.sfx('engine', { rpm: Math.abs(v.speed) / max }); }
    this.ctx.bus.emit('vehicle', { speed: v.speed, label: v.spec.label });
  }
  _vehCam(v) {
    const g = v.g;
    if (v.cam === 'inside') return this.tmp.set(-0.32, 1.85, v.L * 0.05).applyMatrix4(g.matrixWorld);
    const back = this.tmp2.set(0, 3.0, -7.5 - Math.abs(v.speed) * 0.15).applyAxisAngle(new THREE.Vector3(0, 1, 0), v.yaw).add(g.position);
    back.y = Math.max(back.y, this.ctx.physics.groundAt(back.x, back.z, back.y + 2) + 1.2);
    v.camPos.lerp(back, 1 - Math.exp(-0.016 * 8 * 60 / 60 * 6));
    return this.tmp.copy(v.camPos);
  }

  // ================================================================== swan boats on the moonlight lake
  _boats() {
    const M = this.M;
    const swanBody = new THREE.LatheGeometry([[0, 0], [0.9, 0.05], [1.2, 0.35], [1.25, 0.7], [1.15, 0.85]].map(([x, y]) => new THREE.Vector2(x, y)), 32);
    swanBody.scale(1, 1, 1.5);
    const neck = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.7, 1.3), new THREE.Vector3(0, 1.6, 1.7), new THREE.Vector3(0, 2.6, 1.5), new THREE.Vector3(0, 2.9, 1.9)]), 24, 0.16, 10);
    const head = new THREE.SphereGeometry(0.24, 16, 12), beak = new THREE.ConeGeometry(0.08, 0.35, 10).rotateX(Math.PI / 2);
    const wing = new THREE.SphereGeometry(1, 20, 12, 0, Math.PI); wing.scale(0.25, 0.55, 1.1);
    const white = new THREE.MeshPhysicalMaterial({ color: 0xfffaf6, roughness: 0.35, clearcoat: 0.8, sheen: 1, sheenColor: new THREE.Color(0xffe8f0) });
    const docks = [[-183, 103], [-183, 93], [-187, 98]];
    this.boats = docks.map(([x, z], i) => {
      const g = new THREE.Group(); g.name = 'swan-boat';
      g.add(mesh(swanBody, white, 0, 0, 0, { shadow: true }), mesh(neck, white), mesh(head, white, 0, 2.95, 1.95), mesh(beak, M.gold, 0, 2.92, 2.25));
      for (const s of [-1, 1]) { const w = new THREE.Mesh(wing, white); w.position.set(s * 1.05, 0.85, -0.2); w.rotation.z = s * 0.3; g.add(w); }
      g.add(mesh(new THREE.BoxGeometry(1.4, 0.12, 0.7), M.velvet, 0, 0.75, -0.4), mesh(new THREE.TorusGeometry(1.22, 0.04, 6, 40).rotateX(Math.PI / 2), M.gold, 0, 0.86, 0));
      const lan = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.6, 0.7).multiplyScalar(4) })); lan.position.set(0, 1.9, -1.4); g.add(lan);
      g.position.set(x, WATER_LEVEL, z); g.rotation.y = -Math.PI / 2 + (i - 1) * 0.3;
      this.ctx.water?.group?.add(g) || this.group.add(g);
      const b = { g, yaw: g.rotation.y, speed: 0, steer: 0, cam: 'chase', home: [x, z], L: 3.2, spec: { label: '天鹅船', kind: 'boat' }, wheels: [] };
      this.ctx.interact.add({ pos: new THREE.Vector3(-170.5, 1.2, 98), radius: 3.2, icon: '🦢', label: '乘坐天鹅船游湖', action: () => this.sail(this.boats.find(q => !q.busy) || this.boats[0]), enabled: () => this.ctx.player.mode === 'walk' && i === 0 });
      return b;
    });
  }
  sail(b) {
    const pl = this.ctx.player;
    b.busy = true; this.riding = { vehicle: b };
    b.camPos = b.g.position.clone().add(new THREE.Vector3(0, 4, 0));
    pl.ride({
      label: '天鹅船', vehicle: b,
      pos: () => (b.cam === 'inside' ? this.tmp.set(0, 1.85, -0.5).applyMatrix4(b.g.matrixWorld) : this._boatCam(b)),
      update: (dt, P) => this._sailStep(b, dt, P),
      orient: (cam, P) => { if (b.cam === 'chase') { const t = b.g.position; cam.lookAt(t.x, t.y + 1.5, t.z); } else cam.rotation.set(P.pitch, P.yaw, 0, 'YXZ'); },
      canExit: () => this.water?.onPier ? true : true,
      onEnd: () => { b.busy = false; this.riding = null; const p = new THREE.Vector3(-168, 0, 98); pl.teleport(p, -Math.PI / 2); this._returnBoat(b); },
    });
    pl.yaw = b.yaw + Math.PI; pl.pitch = -0.05;
    this.ctx.progress?.activity?.('boatRide');
    this.ctx.ui.toast('🦢 天鹅船 · W/S 划行 · A/D 转向 · T 切换视角 · E 靠岸下船', 4500);
  }
  _returnBoat(b) { b.g.position.set(b.home[0], WATER_LEVEL, b.home[1]); b.speed = 0; }
  _sailStep(b, dt, P) {
    const k = P.keys;
    const thr = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) - (P.joy?.y || 0);
    const st = (k.has('KeyA') ? 1 : 0) - (k.has('KeyD') ? 1 : 0) - (P.joy?.x || 0);
    b.speed = damp(b.speed, thr * 4.5, 1.2, dt);
    b.steer = damp(b.steer, st, 3, dt);
    const turn = b.steer * 0.6 * (0.3 + Math.min(1, Math.abs(b.speed) / 3));
    b.yaw += turn * dt;
    const fwd = new THREE.Vector3(Math.sin(b.yaw), 0, Math.cos(b.yaw)), p = b.g.position, before = p.clone();
    p.addScaledVector(fwd, b.speed * dt);
    if (waterSdf(p.x, p.z) > -1.8 || Math.hypot(p.x + 176.5, p.z - 98) < 6.6) { p.copy(before); b.speed *= -0.3; }   // shore & pavilion (boats glide under the rail bridge)
    const t = performance.now() / 1000;
    p.y = WATER_LEVEL + Math.sin(t * 1.4) * 0.05;
    b.g.rotation.set(Math.sin(t * 1.1) * 0.03, b.yaw, Math.sin(t * 0.9) * 0.04);
    if (b.cam === 'inside') P.yaw += turn * dt;
    if ((this._rip = (this._rip || 0) + dt) > 0.6 && Math.abs(b.speed) > 0.5) { this._rip = 0; this.ctx.water?.ripple(p.x - fwd.x * 1.6, p.z - fwd.z * 1.6, Math.min(1, Math.abs(b.speed) / 4)); }
  }
  _boatCam(b) {
    const back = this.tmp2.set(0, 3.2, -8).applyAxisAngle(new THREE.Vector3(0, 1, 0), b.yaw).add(b.g.position);
    b.camPos.lerp(back, 0.1);
    return this.tmp.copy(b.camPos);
  }

  // ================================================================== cable car & the Celestial Isle
  _cableCar() {
    const M = this.M, st = this.stations[4];
    const base = st.pos.clone().add(new THREE.Vector3(10, 0, 10)); base.y = hillHeight(base.x, base.z);
    const dir = new THREE.Vector3(base.x - ISLE.x, 0, base.z - ISLE.z).normalize();
    const top = ISLE.clone().addScaledVector(dir, ISLE_R - 3);
    this.cable = { base, top };
    // towers
    const tg = [];
    const tower = (p, h) => { tg.push([new THREE.CylinderGeometry(0.35, 0.6, h, 10), mat4(p.x, p.y + h / 2, p.z)], [new THREE.BoxGeometry(3.2, 0.3, 0.6), mat4(p.x, p.y + h, p.z, Math.PI / 4)]); };
    const s0 = base.clone().setY(base.y + 8), s1 = top.clone().setY(top.y + 5.5);
    // control point above the island rim: the cable arrives level with the deck and never cuts the rock
    const mid = s0.clone().lerp(s1, 0.62); mid.y = s1.y + 3;
    this.cableCurve = new THREE.QuadraticBezierCurve3(s0, mid, s1);
    tower(base, 8);
    const mp = this.cableCurve.getPoint(0.45), mg = hillHeight(mp.x, mp.z); tower(new THREE.Vector3(mp.x, mg, mp.z), mp.y - mg + 0.3);
    this.group.add(new THREE.Mesh(merged(tg), M.gold));
    for (const off of [-0.9, 0.9]) {
      const o = new THREE.Vector3(off, 0, -off);
      const c = new THREE.QuadraticBezierCurve3(s0.clone().add(o), mid.clone().add(o), s1.clone().add(o));
      this.group.add(new THREE.Mesh(new THREE.TubeGeometry(c, 80, 0.05, 5), M.wire));
    }
    // base station kiosk
    this.group.add(mesh(new THREE.CylinderGeometry(4.2, 4.4, 0.6, 32), M.marble, base.x, base.y + 0.3, base.z, { receive: true }));
    this.ctx.physics.surface((x, z) => (Math.hypot(x - base.x, z - base.z) < 4.2 ? base.y + 0.6 : null), [base.x - 5, base.z - 5, base.x + 5, base.z + 5]);
    // gondolas: glass spheres with gold frames
    const gon = new THREE.Group();
    const glass = new THREE.MeshPhysicalMaterial({ color: 0xffe8f4, transmission: 0.0, transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
    gon.add(mesh(new THREE.SphereGeometry(1.6, 32, 20), glass), mesh(new THREE.TorusGeometry(1.62, 0.06, 8, 48).rotateX(Math.PI / 2), M.gold), mesh(new THREE.TorusGeometry(1.62, 0.05, 8, 48), M.gold));
    gon.add(mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.12, 32), M.velvet, 0, -0.9, 0), mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 8), M.gold, 0, 2.2, 0));
    const gl = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.8, 0.6).multiplyScalar(4) })); gl.position.y = 1.2; gon.add(gl);
    this.gondolas = [0, 1, 2].map(i => { const q = gon.clone(); this.group.add(q); return { obj: q, u: i / 3 }; });
    this.ctx.interact.add({ pos: base.clone().setY(base.y + 1.4), radius: 5, icon: '🚡', label: '乘坐观光缆车 · 前往天空之城', action: () => this.rideCable(true), enabled: () => this.ctx.player.mode === 'walk' });
    this._isle();
    this.ctx.interact.add({ pos: top.clone().setY(ISLE.y + 1.4), radius: 4, icon: '🚡', label: '乘坐观光缆车返回地面', action: () => this.rideCable(false), enabled: () => this.ctx.player.mode === 'walk' });
  }
  rideCable(up) {
    const pl = this.ctx.player, D = 38, top = this.cable.top;
    let t = 0;
    const gon = this.gondolas[0];
    gon.riding = true;
    pl.ride({
      label: '观光缆车', duration: D,
      pos: () => { const k = clamp(t / D, 0, 1), e = k * k * (3 - 2 * k), u = up ? e : 1 - e; gon.u = u; const p = this.cableCurve.getPoint(u); gon.obj.position.copy(p).y -= 2.4; return this.tmp.copy(p).setY(p.y - 2.3); },
      update: dt => { t += dt; },
      onEnd: () => { gon.riding = false; if (up) pl.teleport(top.clone().addScaledVector(new THREE.Vector3(ISLE.x - top.x, 0, ISLE.z - top.z).normalize(), 3).setY(ISLE.y), Math.atan2(-(ISLE.x - top.x), -(ISLE.z - top.z))); else pl.teleport(this.cable.base.clone().add(new THREE.Vector3(-3, 0, -3)), Math.PI * 0.25 + Math.PI); },
    });
    pl.lookAt(up ? ISLE : this.cable.base);
    this.ctx.progress?.activity?.('cable');
    this.ctx.ui.toast(up ? '🚡 缆车缓缓升起 · 整个王国在脚下展开' : '🚡 缆车正在返回地面', 3500);
  }
  _isle() {
    const M = this.M, g = new THREE.Group(); g.name = 'celestial-isle'; g.position.copy(ISLE); this.group.add(g); this.isle = g;
    // floating rock underside (displaced lathe) + lawn + marble rim
    const prof = []; for (let i = 0; i <= 24; i++) { const k = i / 24; prof.push(new THREE.Vector2(ISLE_R * (1 - Math.pow(k, 1.6)) + 0.01, -k * 30)); }
    const under = new THREE.LatheGeometry(prof.reverse(), 64);
    const p = under.attributes.position, R = mulberry32(42);
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < -0.5) { const a = Math.atan2(p.getZ(i), p.getX(i)); const n = 1 + 0.18 * Math.sin(a * 5 + y * 0.3) + 0.1 * Math.sin(a * 13 - y * 0.7); p.setX(i, p.getX(i) * n); p.setZ(i, p.getZ(i) * n); } }
    under.computeVertexNormals();
    g.add(mesh(under, new THREE.MeshStandardMaterial({ color: 0x3a2f3c, roughness: 0.9 }), 0, 0, 0, { shadow: true }));
    g.add(mesh(new THREE.CylinderGeometry(ISLE_R, ISLE_R, 0.4, 96), new THREE.MeshStandardMaterial({ color: 0x2f5a3a, roughness: 0.95 }), 0, -0.2, 0, { receive: true }));
    g.add(mesh(new THREE.CylinderGeometry(9, 9, 0.12, 64), M.marble, 0, 0.06, 0, { receive: true }));
    g.add(mesh(new THREE.TorusGeometry(9, 0.08, 8, 96).rotateX(Math.PI / 2), M.emissiveGold, 0, 0.13, 0));
    // golden balustrade around the edge (instanced balusters + rail)
    const bal = new THREE.LatheGeometry([[0.07, 0], [0.11, 0.1], [0.06, 0.3], [0.1, 0.55], [0.05, 0.85], [0.08, 1.0]].map(([x, y]) => new THREE.Vector2(x, y)), 8), bm = [];
    for (let k = 0; k < 180; k++) { const a = k / 180 * TAU; if (Math.abs(Math.atan2(Math.sin(a - Math.PI * 1.25), Math.cos(a - Math.PI * 1.25))) < 0.12) continue; bm.push(mat4(Math.cos(a) * (ISLE_R - 0.6), 0, Math.sin(a) * (ISLE_R - 0.6))); }
    g.add(instanced(bal, M.gold, bm), mesh(new THREE.TorusGeometry(ISLE_R - 0.6, 0.06, 6, 180).rotateX(Math.PI / 2), M.gold, 0, 1.02, 0));
    // a giant golden armillary sphere with a glowing heart
    const arm = new THREE.Group(); arm.position.y = 7.5; g.add(arm);
    for (let k = 0; k < 3; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(5.5 - k * 0.6, 0.12, 10, 96), M.gold); r.rotation.set(k * 0.9, k * 1.3, k * 0.5); arm.add(r); }
    const heart = new THREE.Shape(); heart.moveTo(0, -1.2); heart.bezierCurveTo(-2.2, 0.2, -1.2, 1.8, 0, 0.8); heart.bezierCurveTo(1.2, 1.8, 2.2, 0.2, 0, -1.2);
    const hm = new THREE.Mesh(new THREE.ExtrudeGeometry(heart, { depth: 0.5, bevelEnabled: true, bevelSize: 0.2, bevelThickness: 0.2, bevelSegments: 4 }).center(), new THREE.MeshStandardMaterial({ color: 0xff8fb0, emissive: 0xff5a8a, emissiveIntensity: 2.2, roughness: 0.3 }));
    arm.add(hm); this.armillary = arm; this.heart = hm;
    g.add(mesh(new THREE.CylinderGeometry(0.3, 0.5, 2.2, 16), M.gold, 0, 1.1, 0));
    // crystal clusters
    const cr = [], R2 = mulberry32(7);
    for (let k = 0; k < 40; k++) { const a = R2() * TAU, r = 11 + R2() * 10; cr.push(mat4(Math.cos(a) * r, 0, Math.sin(a) * r, R2() * 6, 0.6 + R2() * 1.4, (R2() - 0.5) * 0.5, (R2() - 0.5) * 0.5)); }
    const crystal = new THREE.OctahedronGeometry(1, 0); crystal.scale(0.5, 1.6, 0.5); crystal.translate(0, 1.2, 0);
    g.add(instanced(crystal, new THREE.MeshPhysicalMaterial({ color: 0xc8b8ff, emissive: 0x8a70ff, emissiveIntensity: 0.9, roughness: 0.08, metalness: 0.1, clearcoat: 1, transparent: true, opacity: 0.85 }), cr));
    // blossom trees & benches
    const R3 = mulberry32(11);
    for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + 0.3, r = 16 + R3() * 3; const tree = this.ctx.decor?.blossom?.(k) || null; if (tree) { tree.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); g.add(tree); } }
    // walkable surface & edge
    this.ctx.physics.surface((x, z) => (Math.hypot(x - ISLE.x, z - ISLE.z) < ISLE_R ? ISLE.y : null), [ISLE.x - ISLE_R, ISLE.z - ISLE_R, ISLE.x + ISLE_R, ISLE.z + ISLE_R]);
    this.ctx.physics.ring(ISLE.x, ISLE.z, 0, ISLE_R - 1.1, ISLE.y - 1, ISLE.y + 3, [{ a: Math.atan2(-1, -1), w: 0.12 }]);
    this.ctx.physics.circle(ISLE.x, ISLE.z, 0.7, ISLE.y - 1, ISLE.y + 3);
    // panorama point
    this.ctx.interact.add({ pos: ISLE.clone().add(new THREE.Vector3(14, 1.4, 14)), radius: 4, icon: '🔭', label: '俯瞰整个生日王国', action: () => { this.ctx.player.lookAt(new THREE.Vector3(0, 10, 0)); this.ctx.ui.toast('✨ 从天空之城望去，整座王国都在为你闪耀', 3000); this.ctx.progress?.activity?.('panorama'); } });
  }

  // ================================================================== frame
  update(dt, t) {
    this._updateTrain(dt);
    const anyRide = this.gondolas.some(q => q.riding);
    for (const gnd of this.gondolas) gnd.obj.visible = !anyRide || gnd.riding;
    for (const gnd of this.gondolas) if (!gnd.riding) { gnd.u = (gnd.u + dt / 80) % 1; const p = this.cableCurve.getPoint(gnd.u < 0.5 ? gnd.u * 2 : 2 - gnd.u * 2); gnd.obj.position.copy(p).y -= 2.4; }
    if (this.armillary) { this.armillary.rotation.y = t * 0.15; this.armillary.children.forEach((r, i) => r.isMesh && i < 3 && (r.rotation.x += dt * (0.1 + i * 0.05))); this.heart.rotation.y = t * 0.6; this.heart.scale.setScalar(1 + Math.sin(t * 2.4) * 0.06); }
    if (this.isle) this.isle.position.y = ISLE.y + Math.sin(t * 0.4) * 0.0;
    // HUD state for the transport panel / ride HUD
    const r = this.riding?.vehicle;
    this.status = r ? (r.kind === 'train' ? { kind: 'train', state: this.train.state, next: this.train.next?.name, station: this.train.station?.name, speed: this.train.speed } : { kind: r.spec.kind, label: r.spec.label, speed: r.speed }) : null;
  }
}
