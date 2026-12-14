import { giftFinish,wrapPile } from './Bonbons.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rosette } from './FestivalGardens.js';
// Environment dressing: turns the empty fields between attractions into a dense, layered celebration —
// lantern-lit avenues with floral arches, planters and balloon clusters, blossom groves with fairy lights,
// giant gift installations, dessert kiosks, photo frames, reflecting pools, banners, benches, and a lit
// fairy-tale palace skyline on the horizon. Everything repeated is batched into InstancedMeshes per region
// (a handful of draw calls per region), and each region is distance-culled by the engine.
import * as THREE from 'three';
import { waterMaterial } from './Water.js';
import { materials } from './materials.js';
import { PATHS, ZONES, hillHeight } from './zones.js';
import { mat4, instanced, merged, mesh, roseGeometry, hydrangeaGeometry, balloonGeometry, blossomTree, bench, addWave, textPlane, glowSprite, textBanner } from './props.js';
import { waterJets } from '../systems/Particles.js';
import { tex } from '../utils/textures.js';
import { mulberry32, TAU, canvasTexture, FONT_CALLI, FONT_SERIF } from '../utils/util.js';

const R = mulberry32(4242);
const rr = (a, b) => a + (b - a) * R();
const pick = a => a[Math.floor(R() * a.length)];

/** Collects instances per (geometry, material) and emits one InstancedMesh each. */
class Batch {
  constructor() { this.map = new Map(); }
  add(geo, mat, m, color, opts = {}) {
    const k = geo.uuid + mat.uuid;
    if (!this.map.has(k)) this.map.set(k, { geo, mat, mats: [], cols: [], opts });
    const e = this.map.get(k); e.mats.push(m); e.cols.push(color || null);
  }
  build(group) {
    for (const e of this.map.values()) {
      const hasCol = e.cols.some(Boolean);
      const im = instanced(e.geo, e.mat, e.mats, { colors: hasCol ? e.cols.map(c => c || new THREE.Color(1, 1, 1)) : null, ...e.opts });
      group.add(im);
    }
  }
}

let G = null;
function geos() {
  if (G) return G;
  const M = materials();
  // lantern post: fluted pole + scrolled arm + cage lantern
  const pole = merged([
    [new THREE.CylinderGeometry(0.06, 0.1, 3.6, 10), mat4(0, 1.8, 0)],
    [new THREE.CylinderGeometry(0.22, 0.3, 0.3, 12), mat4(0, 0.15, 0)],
    [new THREE.TorusGeometry(0.11, 0.025, 6, 16), mat4(0, 2.9, 0, 0, 1, Math.PI / 2)],
    [new THREE.CylinderGeometry(0.2, 0.14, 0.08, 6), mat4(0, 3.62, 0)],
    [new THREE.ConeGeometry(0.24, 0.3, 6), mat4(0, 4.22, 0)],
    [new THREE.SphereGeometry(0.05, 8, 6), mat4(0, 4.42, 0)],
    ...[0, 1, 2, 3, 4, 5].map(i => [new THREE.CylinderGeometry(0.012, 0.012, 0.5, 4), mat4(Math.cos(i / 6 * TAU) * 0.18, 3.9, Math.sin(i / 6 * TAU) * 0.18)]),
  ]);
  const lanternGlass = new THREE.CylinderGeometry(0.15, 0.12, 0.46, 12); lanternGlass.translate(0, 3.9, 0);
  // planter: urn + topiary ball
  const urn = new THREE.LatheGeometry([[0.01, 0], [0.42, 0], [0.48, 0.12], [0.32, 0.3], [0.36, 0.7], [0.58, 0.95], [0.6, 1.05], [0.01, 1.0]].map(([x, y]) => new THREE.Vector2(x, y)), 24);
  const ball=rosette(62);
  // floral arch (spans 2*r)
  const archCache = {}; const archRail = r => (archCache[r.toFixed(2)] ||= new THREE.TorusGeometry(r, 0.09, 8, 40, Math.PI));
  // balloon string
  const string = new THREE.CylinderGeometry(0.006, 0.006, 1, 3); string.translate(0, 0.5, 0);
  // gift
  const box = new RoundedBoxGeometry(1,1,1,2,.045); box.translate(0, 0.5, 0);
  const band=new THREE.BoxGeometry(1,1,1);band.translate(0,.5,0);
  // bench merged by material
  const b = bench(); const wood = [], metal = [];
  b.updateMatrixWorld(true);
  b.traverse(o => { if (o.isMesh) (o.material === M.woodWhite ? wood : metal).push([o.geometry, o.matrixWorld.clone()]); });
  // macaron tower
  const mac = new THREE.SphereGeometry(0.09, 10, 6); mac.scale(1, 0.55, 1);
  const macTower = [];
  for (let l = 0; l < 7; l++) { const r = 0.38 - l * 0.05, n = Math.max(1, Math.round(r * 2 * Math.PI / 0.2)); for (let i = 0; i < n; i++) { const a = i / n * TAU + l; macTower.push([mac, mat4(Math.cos(a) * r, 0.05 + l * 0.11, Math.sin(a) * r)]); } }
  G = {
    pole, lanternGlass, urn, ball, archRail, string, box, band,
    benchWood: merged(wood), benchMetal: merged(metal),
    macTower: merged(macTower),
    bulb: new THREE.OctahedronGeometry(0.07, 0), // pixel-sized glow: 8 tris instead of 48 (×33k bulbs)
    rose: roseGeometry(1), hyd: hydrangeaGeometry(), balloon: balloonGeometry(),
    canopy: new THREE.ConeGeometry(1.9, 1.1, 16, 1, true),
    counter: new THREE.BoxGeometry(2.6, 1.0, 1.2),
    kpost: new THREE.CylinderGeometry(0.05, 0.05, 2.4, 8),
    cake: new THREE.CylinderGeometry(0.32, 0.34, 0.28, 24),
    border: new THREE.BoxGeometry(1, 0.22, 0.22),
    card: new THREE.PlaneGeometry(1.3, 1.3),
  };
  return G;
}

export class Decor {
  constructor(ctx) {
    this.ctx = ctx;
    this.M = materials();
    this.cullables = [];
    this.animated = [];
    const M = this.M;
    // shared extra materials
    this.mats = {
      foliage: new THREE.MeshStandardMaterial({ color: 0x529859, vertexColors:true, side:THREE.DoubleSide, roughness: 0.78 }),
      balloon: addWave(new THREE.MeshPhysicalMaterial({ roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.1, sheen: 0.3 }), 0.12, 'foliage'),
      string: new THREE.MeshBasicMaterial({ color: 0xe8dcc8, transparent: true, opacity: 0.5 }),
      glass: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.78, 0.5).multiplyScalar(2.6) }),
      gift: new THREE.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 0.8, sheen: 0.6, sheenColor: 0xffffff }),
      ribbon: new THREE.MeshPhysicalMaterial({ color: 0xf2cc88, metalness: 0.9, roughness: 0.25 }),
      canopy: new THREE.MeshStandardMaterial({ map: tex.stripes('#f6c1d3', '#fff7ec', 16), side: THREE.DoubleSide, roughness: 0.6 }),
      blossom: (() => { const m = new THREE.MeshStandardMaterial({ map: tex.blossom(), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.7, emissive: 0x3a1a28, emissiveIntensity: 0.6 }); return addWave(m, 0.08, 'foliage'); })(),
      blossomLav: (() => { const m = new THREE.MeshStandardMaterial({ map: tex.blossom(), color: 0xc9b8ff, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.7, emissive: 0x241a3a, emissiveIntensity: 0.6 }); return addWave(m, 0.08, 'foliage'); })(),
      soil: new THREE.MeshStandardMaterial({ color: 0x2a1d16, roughness: 1 }),
    };
    this.avenues();
    this.groves();
    this.installations();
    this.reflectingPools();
    this.ambientLife();
  }
  region(name, center, radius) {
    const g = new THREE.Group(); g.name = 'decor-' + name;
    this.ctx.scene.add(g);
    this.cullables.push({ group: g, center, radius });
    return g;
  }
  /** Is a point free for decoration? (outside zones' cores, plaza, and existing walkways) */
  free(x, z, margin = 2) {
    if(Math.hypot(Math.abs(x)-63,z+88)<12+margin||Math.hypot(Math.abs(x)-40,z-60)<8+margin||Math.hypot(x+145,z-61)<9+margin)return false;
    if (Math.hypot(Math.abs(x)-61,z-130)<16+margin||Math.hypot(Math.abs(x)-108,z+55)<16+margin)return false;
    if (Math.abs(x)<42+margin && z>52-margin && z<98+margin) return false;
    if(Math.hypot(x+41,z-152)<12+margin || Math.hypot(x-82,z+32)<19+margin ||
       Math.hypot(Math.abs(x)-29,z-102)<6+margin || Math.hypot(Math.abs(x)-36,z+66)<6+margin ||
       Math.hypot(x+84,z-36)<6+margin || Math.hypot(x+80,z+34)<6+margin || Math.hypot(x-53,z-31)<5+margin)return false;
    const r = Math.hypot(x, z);
    if (r < 60 || r > 228) return false;
    for (const Z of ZONES) if (!Z.hidden && Math.hypot(x - Z.x, z - Z.z) < Z.r * 0.9 + margin) return false;
    for (const [a, b, w] of PATHS) {
      const ax = a[0], az = a[1], bx = b[0], bz = b[1];
      const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
      if (Math.hypot(x - ax - dx * t, z - az - dz * t) < w / 2 + 1.2 + margin) return false;
    }
    return true;
  }

  // ------------------------------------------------------------------ avenues (every path, both sides)
  avenues() {
    const g = geos(), M = this.M, mt = this.mats, physics = this.ctx.physics;
    PATHS.forEach(([a, b, w], pi) => {
      const A = new THREE.Vector2(...a), B = new THREE.Vector2(...b);
      const dir = B.clone().sub(A); const L = dir.length(); dir.normalize();
      const nrm = new THREE.Vector2(-dir.y, dir.x);
      const ang = Math.atan2(dir.x, dir.y);
      const mid = A.clone().add(B).multiplyScalar(0.5);
      const grp = this.region('avenue' + pi, new THREE.Vector3(mid.x, 0, mid.y), L / 2 + 10);
      const bt = new Batch();
      const half = (w + 1.5) / 2;
      const inZone = (x, z) => { for (const Z of ZONES) if (!Z.hidden && Math.hypot(x - Z.x, z - Z.z) < Z.r * 0.85) return true; return Math.hypot(x, z) < 59; };
      let k = 0;
      for (let s = 6; s < L - 4; s += 9, k++) {
        const c = A.clone().addScaledVector(dir, s);
        for (const side of [-1, 1]) {
          const off = half + 1.3;
          const x = c.x + nrm.x * off * side, z = c.y + nrm.y * off * side;
          if (inZone(x, z) || (pi===0 && (Math.abs(z-64)<3 || Math.abs(z-83)<3))) continue;
          const y = hillHeight(x, z);
          const kind = k % 3;
          if (kind === 0) {               // lantern post with glowing glass
            this.ctx.lighting.lamp(x, y+3.8, z, 7);
            bt.add(g.pole, M.goldSatin, mat4(x, y, z, ang));
            bt.add(g.lanternGlass, mt.glass, mat4(x, y, z, ang));
            physics.circle(x, z, 0.3, -10, 4);
          } else if (kind === 1) {        // topiary urn with roses
            bt.add(g.urn, M.marble, mat4(x, y, z, 0, 0.9));
            const by = y + 1.44;
            bt.add(g.ball, mt.foliage, mat4(x, by, z, R() * TAU, 0.9));
            for (let i = 0; i < 16; i++) {
              const v = new THREE.Vector3(rr(-1, 1), rr(0, 1), rr(-1, 1)).normalize().multiplyScalar(.72);
              bt.add(g.rose, M.roseWhite, mat4(x + v.x, by + v.y, z + v.z, R() * TAU, rr(.51,.76), rr(-0.4, 0.4), rr(-0.4, 0.4)), new THREE.Color(pick([0xff9fbf, 0xffffff, 0xffc7d8, 0xd9c2ff])));
            }
            physics.circle(x, z, 0.6, -10, 3);
          } else {                        // balloon cluster
            const cols = [0xf7c6d6, 0xf3dca6, 0xe8e2f6, 0xc9b6ee, 0xffffff, 0xf0b8c8];
            for (let i = 0; i < 7; i++) {
              const hh = 2.6 + rr(0, 1.4), bx = x + rr(-0.5, 0.5), bz = z + rr(-0.5, 0.5);
              bt.add(g.balloon, mt.balloon, mat4(bx, y + hh, bz, R() * TAU, rr(0.55, 0.75)), new THREE.Color(pick(cols)));
              bt.add(g.string, mt.string, mat4(bx, y, bz, 0, new THREE.Vector3(1, hh - 0.45, 1)));
            }
            bt.add(g.cake, M.gold, mat4(x, y, z, 0, 0.9));
          }
          // flower border strip between walkway and dressing
          for (let f = -3; f <= 3; f++) {
            const fx = c.x + dir.x * f * 1.15 + nrm.x * (half + 0.35) * side, fz = c.y + dir.y * f * 1.15 + nrm.y * (half + 0.35) * side;
            if (inZone(fx, fz)) continue;
            const fy = hillHeight(fx, fz);
            if (f % 2) bt.add(g.hyd, M.hydrangea, mat4(fx, fy + 0.15, fz, R() * TAU, rr(0.7, 0.95)), new THREE.Color(pick([0xb6a8f0, 0xf0b8d8, 0xffffff])));
            else bt.add(g.rose, M.roseWhite, mat4(fx, fy + 0.25, fz, R() * TAU, rr(0.4, 0.55)), new THREE.Color(pick([0xff8fb3, 0xffffff, 0xffc2d4, 0xd9b8ff])));
          }
        }
        // floral arch across the walkway every 4th step
        if (pi!==0 && k % 4 === 2 && !inZone(c.x, c.y)) {
          const y = hillHeight(c.x, c.y);
          const span = half + 0.6;
          bt.add(g.archRail(span), M.gold, mat4(c.x, y, c.y, ang));
          for (let i = 0; i <= 30; i++) {
            const t = i / 30 * Math.PI;
            const lx = Math.cos(t) * span, ly = Math.sin(t) * span;
            const px = c.x + nrm.x * lx, pz = c.y + nrm.y * lx;
            bt.add(g.rose, M.roseWhite, mat4(px + rr(-0.1, 0.1), y + ly + rr(-0.12, 0.12), pz, R() * TAU, rr(0.38, 0.5), rr(-1, 1), rr(-1, 1)), new THREE.Color(pick([0xff9fbf, 0xffffff, 0xffd3df])));
            if (i % 2 === 0) bt.add(g.bulb, M.bulb, mat4(px, y + ly - 0.16, pz));
          }
          for (const sd of [-1, 1]) physics.circle(c.x + nrm.x * span * sd, c.y + nrm.y * span * sd, 0.15, -10, 3);
        }
      }
      bt.build(grp);
    });
  }

  // ------------------------------------------------------------------ blossom groves with fairy lights
  groves() {
    const M = this.M, mt = this.mats, physics = this.ctx.physics, g = geos();
    const variants = [0, 1, 2, 3, 4].map(i => blossomTree(100 + i, rr(6.5, 9)));
    // cluster centres placed in the large empty fields between avenues
    const centers = [];
    for (let i = 0; i < 60 && centers.length < 22; i++) {
      const a = R() * TAU, r = rr(75, 200);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (this.free(x, z, 8) && centers.every(c => Math.hypot(c[0] - x, c[1] - z) > 34)) centers.push([x, z]);
    }
    this.groveCenters = centers;
    this.trunks=[];
    centers.forEach(([cx, cz], ci) => {
      const grp = this.region('grove' + ci, new THREE.Vector3(cx, 0, cz), 16);
      const bt = new Batch();
      const trunks = [], distant=[];
      const lav = ci % 3 === 2;
      const n = 4 + Math.floor(R() * 4);
      for (let i = 0; i < n; i++) {
        const x = cx + rr(-12, 12), z = cz + rr(-12, 12);
        if (!this.free(x, z, 1)) continue;
        const y = hillHeight(x, z);
        const v = pick(variants), m = mat4(x, y, z, R() * TAU, rr(0.85, 1.15));
        trunks.push([v.trunk, m]);distant.push([v.coarse,m]);
        v.cards.forEach((c, j) => {
          const p = c.p.clone().applyMatrix4(m);
          bt.add(g.card, lav ? mt.blossomLav : mt.blossom, mat4(p.x, p.y, p.z, c.r.y, c.s, c.r.x, c.r.z));
          if (j % 3 === 0) bt.add(g.bulb, ci % 2 ? M.bulb : M.bulbWhite, mat4(p.x + rr(-0.5, 0.5), p.y - 0.3, p.z + rr(-0.5, 0.5), 0, 0.8));
        });
        physics.circle(x, z, 0.4, -10, 6);
      }
      // flower carpet under the grove
      for (let i = 0; i < 70; i++) {
        const x = cx + rr(-13, 13), z = cz + rr(-13, 13);
        if (!this.free(x, z, 0)) continue;
        const y = hillHeight(x, z);
        if (i % 3) bt.add(g.rose, M.roseWhite, mat4(x, y + 0.12, z, R() * TAU, rr(0.3, 0.45), rr(-0.3, 0.3), rr(-0.3, 0.3)), new THREE.Color(pick(lav ? [0xd9c2ff, 0xffffff, 0xb6a8f0] : [0xff9fbf, 0xffffff, 0xffc7d8])));
        else bt.add(g.hyd, M.hydrangea, mat4(x, y + 0.1, z, R() * TAU, rr(0.6, 0.9)), new THREE.Color(pick([0xb6a8f0, 0xf0b8d8, 0xe8e0ff])));
      }
      // a bench facing the trees, sometimes
      if (ci % 2 === 0) {
        const x = cx + 13, z = cz, y = hillHeight(x, z);
        if (this.free(x, z, 0)) { bt.add(g.benchWood, M.woodWhite, mat4(x, y, z, -Math.PI / 2)); bt.add(g.benchMetal, M.goldSatin, mat4(x, y, z, -Math.PI / 2)); this.seats = (this.seats || []).concat([[x, y, z, -Math.PI / 2]]); }
      }
      if(trunks.length){
        const close=merged(trunks),far=merged(distant),mesh=new THREE.Mesh(close,M.bark);
        mesh.userData.baked=true;grp.add(mesh);this.trunks.push({mesh,close,far,cx,cz});
      }
      bt.build(grp);
    });
    // benches get sit interactions
    for (const [x, y, z, ry] of this.seats || []) {
      this.ctx.interact.add({ pos: new THREE.Vector3(x, y + 1, z), radius: 2.4, label: '坐在花树下的长椅上', icon: '🪑', action: () => this.ctx.player.sit(new THREE.Vector3(x, y + 0.5, z), ry) });
      this.ctx.physics.box(x, z, 0.4, 1.0, ry, -10, 1.0);
    }
  }

  // ------------------------------------------------------------------ gift installations, kiosks, photo frames, banners
  installations() {
    const M = this.M, mt = this.mats, g = geos(), ctx = this.ctx, physics = ctx.physics;
    const grp = this.region('install', new THREE.Vector3(0, 0, 0), 120);
    const bt = new Batch();
    const giftCols = [0xf7c6d6, 0xffffff, 0xe7d7f7, 0xf3dca6, 0xc8b4ee, 0xf6a8c0];
    // giant gift piles at the 4 diagonal path junctions just outside the promenade
    const piles = [[44, 44], [-44, 44], [44, -44], [-44, -44]].map(([x, z]) => [x * 1.32, z * 1.32]);
    const pattern=giftFinish();this.bows=[];
    piles.forEach(([px, pz], pi) => {
      const bows=[];
      const sizes = [[2.4, 2.0], [1.7, 1.5], [1.3, 1.1], [1.0, 0.9], [1.9, 1.6]];
      const spots = [[0, 0, 0], [2.1, 0, 0.6], [-1.8, 0, 1.2], [0.3, 2.0, 0.1], [-0.6, 0, -2.0]];
      spots.forEach(([ox, oy, oz], i) => {
        const [s, h] = sizes[i];
        const x = px + ox, z = pz + oz, ry = rr(-0.5, 0.5);
        if(i===3)return; // The top parcel is the moving lid of the rabbit postbox.
        bt.add(g.box, mt.gift, mat4(x, oy, z, ry, new THREE.Vector3(s, h, s)), new THREE.Color(giftCols[(i + pi) % giftCols.length]));
        bt.add(g.band, mt.ribbon, mat4(x, oy, z, ry, new THREE.Vector3(s * 0.16, h + 0.02, s + 0.02)));
        bt.add(g.band, mt.ribbon, mat4(x, oy, z, ry, new THREE.Vector3(s + 0.02, h + 0.02, s * 0.16)));
        if(i!==0)bows.push([x,oy,z,ry,s,h]);
        else bt.add(g.band,mt.ribbon,mat4(x,oy+h*.85,z,ry,new THREE.Vector3(s+.04,.038,s+.04)));
      });
      this.bows.push({o:wrapPile(ctx,pattern,bows),px,pz});
      physics.circle(px, pz, 3.0, -10, 4);
      // bulbs spiralling around the pile
      for (let i = 0; i < 40; i++) { const a = i / 40 * TAU * 2, r = 3.4, y = 0.3 + i * 0.07; bt.add(g.bulb, i % 2 ? M.bulbPink : M.bulb, mat4(px + Math.cos(a) * r, y, pz + Math.sin(a) * r)); }
    });
    // dessert kiosks beside the east/west avenues
    const kiosks = [[-74, -9, 0], [-74, 13, Math.PI], [74, -9, 0], [74, 13, Math.PI]];
    this.kiosks = kiosks;
    kiosks.forEach(([x, z, ry], i) => {
      bt.add(g.counter, M.woodWhite, mat4(x, 0.5, z, ry));
      bt.add(g.border, M.gold, mat4(x, 1.02, z, ry, new THREE.Vector3(2.7, 0.3, 5.6)));
      for (const sx of [-1.15, 1.15]) bt.add(g.kpost, M.goldSatin, mat4(x + Math.cos(ry) * sx, 1.2 + 1.0, z - Math.sin(ry) * sx));
      bt.add(g.canopy, mt.canopy, mat4(x, 3.85, z, ry));
      for (const sx of [-0.8, 0, 0.8]) bt.add(g.macTower, M.frostingPink, mat4(x + Math.cos(ry) * sx, 1.02, z - Math.sin(ry) * sx, 0, 1), new THREE.Color(pick([0xffc7d8, 0xd8c8ff, 0xfff0c8, 0xc8f0e0])));
      for (let b = 0; b < 12; b++) { const a = b / 12 * TAU; bt.add(g.bulb, M.bulb, mat4(x + Math.cos(a) * 1.85, 3.3, z + Math.sin(a) * 1.85)); }
      physics.box(x, z, 1.3, 0.6, ry, -10, 1.1);
      const front = new THREE.Vector3(x - Math.sin(ry) * 1.6, 1.2, z - Math.cos(ry) * 1.6);
      ctx.interact.add({ pos: front, radius: 2.6, label: '品尝甜点，收集一块蛋糕', icon: '🍰', action: () => ctx.play?.tasteDessert(i, front) });
    });
    // photo installations: ornate golden frames that frame a beautiful view
    const frames = [
      { p: [12, 0, 74], label: '蛋糕正面', look: [0, 12, 0] },
      { p: [-60, 0, 12], label: '樱花花园', look: [-128, 4, 6] },
      { p: [62, 0, -14], label: '摩天轮', look: [156, 22, 6] },
      { p: [-62, 0, 82], label: '许愿圣所', look: [-104, 6, 100] },
    ];
    frames.forEach(f => (f.ry = Math.atan2(f.look[0] - f.p[0], f.look[2] - f.p[2])));
    this.photoFrames = frames;
    const frameGeo = merged([
      [new THREE.BoxGeometry(3.4, 0.16, 0.16), mat4(0, 4.4, 0)], [new THREE.BoxGeometry(3.4, 0.16, 0.16), mat4(0, 1.0, 0)],
      [new THREE.BoxGeometry(0.16, 3.56, 0.16), mat4(-1.7, 2.7, 0)], [new THREE.BoxGeometry(0.16, 3.56, 0.16), mat4(1.7, 2.7, 0)],
      [new THREE.CylinderGeometry(0.05, 0.05, 1.0, 8), mat4(-1.7, 0.5, 0)], [new THREE.CylinderGeometry(0.05, 0.05, 1.0, 8), mat4(1.7, 0.5, 0)],
      [new THREE.TorusGeometry(0.5, 0.06, 8, 24, Math.PI), mat4(0, 4.45, 0)],
      [new THREE.SphereGeometry(0.12, 10, 8), mat4(0, 5.1, 0)],
    ]);
    frames.forEach((f, i) => {
      const [x, , z] = f.p;
      bt.add(frameGeo, M.gold, mat4(x, 0, z, f.ry));
      for (let k = 0; k < 26; k++) { const t = k / 26; const per = t < 0.5 ? [-1.7 + t * 2 * 3.4, 4.55] : [1.7 - (t - 0.5) * 2 * 3.4, 0.86]; bt.add(g.rose, M.roseWhite, mat4(x + Math.cos(f.ry) * per[0], per[1], z - Math.sin(f.ry) * per[0], R() * TAU, 0.42, R(), R()), new THREE.Color(pick([0xff9fbf, 0xffffff, 0xffd3df]))); }
      const sign = textPlane('拍照打卡 · ' + f.label, 3.0, 0.5, { color: '#fff1d0', font: FONT_CALLI, size: 120, glow: 'rgba(255,190,120,0.9)', double: true });
      sign.position.set(x, 5.55, z); sign.rotation.y = f.ry; grp.add(sign);
      physics.circle(x + Math.cos(f.ry) * 1.7, z - Math.sin(f.ry) * 1.7, 0.15); physics.circle(x - Math.cos(f.ry) * 1.7, z + Math.sin(f.ry) * 1.7, 0.15);
      ctx.interact.add({ pos: new THREE.Vector3(x, 1.5, z), radius: 3, label: '在打卡相框拍一张纪念照', icon: '📸', action: () => ctx.play?.photoSpot(f) });
    });
    // celebration banners on golden poles around the promenade
    for (let i = 0; i < 12; i++) {
      const a = (i + 0.5) / 12 * TAU, r = 58.5;
      const x = Math.sin(a) * r, z = Math.cos(a) * r;
      if (Math.abs(x) < 7 || Math.abs(z) < 7) continue;
      bt.add(g.kpost, M.goldSatin, mat4(x, 2.4, z, 0, new THREE.Vector3(1, 2.2, 1)));
      const words = ['生日快乐', '万事胜意', '岁岁平安', '星光为你', '心想事成', '前程似锦', '永远可爱', '幸福满满'];
      const bn = textBanner(words[i % words.length], 1.1, 3.4, i % 2 ? '#f3d8a2' : '#f6b8cf');
      bn.position.set(x, 5.0, z); bn.rotation.y = a + Math.PI; grp.add(bn);
      physics.circle(x, z, 0.2);
    }
    bt.build(grp);
  }

  // ------------------------------------------------------------------ hall avenue reflecting pools with arching jets
  reflectingPools() {
    const M = this.M, physics = this.ctx.physics;
    const grp = this.region('pools', new THREE.Vector3(0, 0, -80), 30);
    this.poolJets = [];
    for (const sx of [-9.5, 9.5]) {
      const z0 = -60, z1 = -100, cz = (z0 + z1) / 2, len = z0 - z1;
      const rim = merged([
        [new THREE.BoxGeometry(4.4, 0.45, 0.35), mat4(sx, 0.22, z0)], [new THREE.BoxGeometry(4.4, 0.45, 0.35), mat4(sx, 0.22, z1)],
        [new THREE.BoxGeometry(0.35, 0.45, len), mat4(sx - 2.2, 0.22, cz)], [new THREE.BoxGeometry(0.35, 0.45, len), mat4(sx + 2.2, 0.22, cz)],
      ]);
      grp.add(mesh(rim, M.marble, 0, 0, 0, { receive: true }));
      const trim = merged([[new THREE.BoxGeometry(0.06, 0.04, len), mat4(sx - 2.2, 0.47, cz)], [new THREE.BoxGeometry(0.06, 0.04, len), mat4(sx + 2.2, 0.47, cz)]]);
      grp.add(new THREE.Mesh(trim, M.gold));
      const water = new THREE.Mesh(new THREE.PlaneGeometry(4.1, len - 0.3).rotateX(-Math.PI / 2), this.poolMat ||= waterMaterial({ planar: true, depth: 1.2, shallow: [0.04, 0.09, 0.16] }));
      water.position.set(sx, 0.12, cz); water.renderOrder = 2; grp.add(water); this.ctx.water?.addSurface(water);
      physics.box(sx, cz, 2.3, len / 2, 0, -10, 0.5);
      const jets = [];
      for (let i = 0; i < 10; i++) {
        const z = z0 - 2 - i * (len - 4) / 9;
        jets.push({ origin: new THREE.Vector3(sx - 1.8 * Math.sign(sx), 0.35, z), dir: new THREE.Vector3(Math.sign(sx) * 0.55, 1, 0).normalize(), speed: 5.2, spread: 0.04, count: 90 });
        jets.push({ origin: new THREE.Vector3(sx + 1.8 * Math.sign(sx), 0.35, z), dir: new THREE.Vector3(-Math.sign(sx) * 0.55, 1, 0).normalize(), speed: 5.2, spread: 0.04, count: 90 });
      }
      const w = waterJets(jets, { size: 0.1, color: 0xd8e8ff });
      grp.add(w); this.poolJets.push(w);
      // underwater lights
      for (let i = 0; i < 8; i++) grp.add(mesh(new THREE.CircleGeometry(0.16, 12).rotateX(-Math.PI / 2), this.mats.glass, sx, 0.31, z0 - 2.5 - i * 5));
    }
  }

  // ------------------------------------------------------------------ living world: drifting balloons, wisps
  ambientLife() {
    const ctx = this.ctx;
    // free-floating balloons drifting slowly across the kingdom
    const N = 90;
    const geo = balloonGeometry();
    const im = new THREE.InstancedMesh(geo, this.mats.balloon, N);
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false;
    const cols = [0xf7c6d6, 0xf3dca6, 0xe8e2f6, 0xc9b6ee, 0xffffff];
    this.drift = [];
    for (let i = 0; i < N; i++) {
      im.setColorAt(i, new THREE.Color(pick(cols)));
      this.drift.push({ x: rr(-200, 200), z: rr(-200, 200), y: rr(12, 60), vx: rr(-0.6, 0.6), vz: rr(-0.6, 0.6), ph: R() * TAU, s: rr(0.8, 1.3) });
    }
    ctx.scene.add(im); this.driftMesh = im;
  }

  update(dt, t, scale) {
    const eye=this.ctx.camera.position;
    for(const {mesh,close,far,cx,cz} of this.trunks){
      const d=(cx-eye.x)**2+(cz-eye.z)**2+(eye.y-6)**2;
      mesh.geometry=d<((mesh.geometry===close?68:62)**2)||this.ctx.photoMode?.active?close:far;
    }
    for(const {o,px,pz} of this.bows)o.visible=(px-eye.x)**2+(pz-eye.z)**2+eye.y**2<79**2;
    this.poolJets?.forEach(j => j.userData.update(t, scale));
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
    if (this.driftMesh) {
      this.drift.forEach((d, i) => {
        d.x += d.vx * dt; d.z += d.vz * dt; d.y += Math.sin(t * 0.3 + d.ph) * 0.02;
        if (Math.abs(d.x) > 220) d.vx *= -1; if (Math.abs(d.z) > 220) d.vz *= -1;
        e.set(Math.sin(t * 0.7 + d.ph) * 0.12, t * 0.1 + d.ph, Math.cos(t * 0.6 + d.ph) * 0.12);
        // Carry low balloons over the crown, clear of the inscriptions and the welcome camera.
        const lift=1-THREE.MathUtils.smoothstep(d.x*d.x+d.z*d.z,55*55,78*78);
        const height=d.y+lift*Math.max(0,43-d.y);
        m.compose(p.set(d.x,height+Math.sin(t*.8+d.ph)*.6,d.z),q.setFromEuler(e),s.setScalar(d.s));
        this.driftMesh.setMatrixAt(i, m);
      });
      this.driftMesh.instanceMatrix.needsUpdate = true;
    }
  }
}
