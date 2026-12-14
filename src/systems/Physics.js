// Lightweight character physics: 2D colliders with vertical extents, walkable surfaces, terrain height.
// Spatial hash keeps queries cheap regardless of world size.
import { clamp } from '../utils/util.js';

const CELL = 16;

export class Physics {
  constructor() {
    this.colliders = [];
    this.surfaces = [];
    this.grid = new Map();
    this.terrain = () => 0;
    this.worldRadius = 330;
  }
  _cells(minx, minz, maxx, maxz, f) {
    for (let x = Math.floor(minx / CELL); x <= Math.floor(maxx / CELL); x++)
      for (let z = Math.floor(minz / CELL); z <= Math.floor(maxz / CELL); z++) f(x + ',' + z);
  }
  _insert(c, bounds) {
    this._cells(...bounds, k => { if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push(c); });
  }
  /** Solid cylinder */
  circle(x, z, r, y0 = -10, y1 = 100, tag) {
    const c = { type: 'circle', x, z, r, y0, y1, on: true, tag };
    this.colliders.push(c); this._insert(c, [x - r, z - r, x + r, z + r]); return c;
  }
  /** Oriented box, rot = rotation around Y (radians), hw/hd half extents */
  box(x, z, hw, hd, rot = 0, y0 = -10, y1 = 100, tag) {
    const c = { type: 'box', x, z, hw, hd, rot, cos: Math.cos(rot), sin: Math.sin(rot), y0, y1, on: true, tag };
    const R = Math.hypot(hw, hd);
    this.colliders.push(c); this._insert(c, [x - R, z - R, x + R, z + R]); return c;
  }
  /** Keep the player inside an annulus while on a raised ring (rails), except at gap angles. */
  ring(x, z, rIn, rOut, y0, y1, gaps = [], tag) {
    const c = { type: 'ring', x, z, rIn, rOut, y0, y1, gaps, on: true, tag };
    this.colliders.push(c); this._insert(c, [x - rOut - 2, z - rOut - 2, x + rOut + 2, z + rOut + 2]); return c;
  }
  /** Blocks the annulus between rIn and rOut (a moat/pool around an island); gaps: [{a, w(half-width in metres)}] */
  moat(x, z, rIn, rOut, gaps = [], y0 = -10, y1 = 100) {
    const c = { type: 'moat', x, z, rIn, rOut, gaps, y0, y1, on: true };
    this.colliders.push(c); this._insert(c, [x - rOut - 1, z - rOut - 1, x + rOut + 1, z + rOut + 1]); return c;
  }
  /** Blocks everywhere fn(x,z) < 0 (signed distance, metres) — e.g. lake & canal shorelines. */
  region(fn, bounds, y0 = -10, y1 = 100) {
    const c = { type: 'region', fn, y0, y1, on: true };
    this.colliders.push(c); this._insert(c, bounds); return c;
  }
  /** Walkable surface: fn(x,z) => height | null; bounds used for hashing */
  surface(fn, bounds) {
    const s = { fn, on: true };
    this.surfaces.push(s);
    this._cells(...bounds, k => { const key = 's' + k; if (!this.grid.has(key)) this.grid.set(key, []); this.grid.get(key).push(s); });
    return s;
  }
  groundAt(x, z, footY = 1e9, step = 0.65) {
    let h = this.terrain(x, z);
    const list = this.grid.get('s' + Math.floor(x / CELL) + ',' + Math.floor(z / CELL));
    if (list) for (const s of list) {
      if (!s.on) continue;
      const v = s.fn(x, z);
      if (v != null && v > h && v <= footY + step) h = v;
    }
    return h;
  }
  // Test a landing against both walkable surfaces and the entire solid footprint.
  // Search from the point below the player outwards, even over the lake.
  landing(at, radius, height) {
    const p = at.clone();
    const trySite = (x,z) => {
      if (Math.hypot(x,z) >= this.worldRadius - radius) return false;
      if (Math.hypot(x,z) < .01) return false;
      // Don't drop through the ceiling into the locked reading room.
      if (at.y > 5 && Math.abs(x-20)<6.5 && z < -145 && z > -158) return false;
      const y=this.groundAt(x,z,at.y);
      if (y < -.01) return false;
      p.set(x,y,z);
      this.resolve(p, radius+.07, y, height);
      if (Math.hypot(p.x-x,p.z-z)>.0001) return false;
      // A circle's exact centre has no direction for the contact solver.
      const local = this.grid.get(Math.floor(x/CELL)+','+Math.floor(z/CELL));
      return !local?.some(c=>c.on && c.type==='circle' && y<c.y1 && y+height>c.y0 && Math.hypot(x-c.x,z-c.z)<c.r+radius);
    };
    if (trySite(at.x,at.z)) return p;
    for (let r=.6;r<=72;r+=r<10?.7:2) {
      for (let i=0;i<32;i++) {
        const a=i*Math.PI/16;
        if (trySite(at.x+r*Math.sin(a),at.z+r*Math.cos(a))) return p;
      }
    }
    return null;
  }
  resolve(pos, radius, footY, height) {
    const k = Math.floor(pos.x / CELL) + ',' + Math.floor(pos.z / CELL);
    const list = this.grid.get(k);
    const headY = footY + height;
    if (list) for (const c of list) {
      if (!c.on || headY < c.y0 || footY > c.y1 - 0.05) continue;
      if (c.type === 'circle') {
        const dx = pos.x - c.x, dz = pos.z - c.z, d = Math.hypot(dx, dz), m = c.r + radius;
        if (d < m && d > 1e-5) { pos.x = c.x + dx / d * m; pos.z = c.z + dz / d * m; }
      } else if (c.type === 'box') {
        const dx = pos.x - c.x, dz = pos.z - c.z;
        const lx = dx * c.cos - dz * c.sin, lz = dx * c.sin + dz * c.cos;
        const cx = clamp(lx, -c.hw, c.hw), cz = clamp(lz, -c.hd, c.hd);
        let ox = lx - cx, oz = lz - cz, d = Math.hypot(ox, oz);
        let nlx = lx, nlz = lz;
        if (d < radius) {
          if (d > 1e-5) { nlx = cx + ox / d * radius; nlz = cz + oz / d * radius; }
          else { // inside: push out along smallest axis
            const px = c.hw - Math.abs(lx), pz = c.hd - Math.abs(lz);
            if (px < pz) nlx = Math.sign(lx || 1) * (c.hw + radius); else nlz = Math.sign(lz || 1) * (c.hd + radius);
          }
          pos.x = c.x + nlx * c.cos + nlz * c.sin;
          pos.z = c.z - nlx * c.sin + nlz * c.cos;
        }
      } else if (c.type === 'moat') {
        const dx = pos.x - c.x, dz = pos.z - c.z, d = Math.hypot(dx, dz);
        if (d <= c.rIn - radius || d >= c.rOut + radius) continue;
        const ang = Math.atan2(dx, dz);
        if (c.gaps.some(g => Math.abs(Math.atan2(Math.sin(ang - g.a), Math.cos(ang - g.a))) < g.w / Math.max(d, 1))) continue;
        const nd = (d - c.rIn < c.rOut - d) ? c.rIn - radius : c.rOut + radius;
        if (d > 1e-5) { pos.x = c.x + dx / d * nd; pos.z = c.z + dz / d * nd; }
      } else if (c.type === 'region') {
        const d = c.fn(pos.x, pos.z);
        if (d < radius) {
          const e = 0.25, gx = c.fn(pos.x + e, pos.z) - c.fn(pos.x - e, pos.z), gz = c.fn(pos.x, pos.z + e) - c.fn(pos.x, pos.z - e);
          const gl = Math.hypot(gx, gz) || 1, push = radius - d;
          pos.x += gx / gl * push; pos.z += gz / gl * push;
        }
      } else if (c.type === 'ring') {
        const dx = pos.x - c.x, dz = pos.z - c.z, d = Math.hypot(dx, dz);
        if (d < c.rIn - 1.5 || d > c.rOut + 1.5) continue;
        const ang = Math.atan2(dx, dz);
        if (c.gaps.some(g => Math.abs(Math.atan2(Math.sin(ang - g.a), Math.cos(ang - g.a))) < g.w)) continue;
        const nd = clamp(d, c.rIn + radius, c.rOut - radius);
        if (nd !== d && d > 1e-5) { pos.x = c.x + dx / d * nd; pos.z = c.z + dz / d * nd; }
      }
    }
    const r = Math.hypot(pos.x, pos.z);
    if (r > this.worldRadius) { pos.x *= this.worldRadius / r; pos.z *= this.worldRadius / r; }
  }
}
