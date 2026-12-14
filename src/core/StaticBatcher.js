// Static geometry batching (Phase 5).
// Measured: ~1,650 draw calls per frame at the plaza, ~10 ms of renderer CPU time; whole sections were built
// from hundreds of individual meshes (hall 302, plaza 356, gifts 188 draws from one viewpoint).
// This merges meshes that provably never change into one mesh per (section, material, render state, 64 m cell),
// so the GPU sees the same triangles and materials with far fewer draw calls, while culling still works per cell.
//
// A mesh is merged only if ALL hold:
//  · plain opaque Mesh (no instancing/skinning/morphs, not transparent: transparent objects must keep their own
//    back-to-front sort), frustum-culled, standard render order, no onBeforeRender hook, no userData state;
//  · neither it nor any ancestor is referenced from any system's state (that is how every animated, toggled or
//    event-driven object in this project is reached), and it is not a light/camera helper;
//  · its world matrix and visibility did not change during an observation window while the world was running.
// The merge queue is processed in short slices across frames.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const CELL = 64;

function collectReferenced(ctx) {
  const refs = new Set(), seen = new Set();
  const visit = (v, depth) => {
    if (!v || typeof v !== 'object' || seen.has(v) || depth > 5) return;
    seen.add(v);
    if (v.isObject3D) { refs.add(v); return; }
    if (v.isMaterial || v.isTexture || v.isBufferGeometry || ArrayBuffer.isView(v) || v instanceof Node) return;
    if (Array.isArray(v)) { for (const x of v) visit(x, depth + 1); return; }
    if (v instanceof Map || v instanceof Set) { for (const x of v.values()) visit(x, depth + 1); return; }
    for (const k of Object.keys(v)) { if (k === 'ctx' || k === 'parent' || k === 'children') continue; try { visit(v[k], depth + 1); } catch (_) { /* getters */ } }
  };
  for (const k of Object.keys(ctx)) { const sys = ctx[k]; if (!sys || typeof sys !== 'object' || sys.isScene || sys.isCamera || sys.isWebGLRenderer) continue; for (const p of Object.keys(sys)) { if (p === 'group' || p === 'ctx') continue; try { visit(sys[p], 1); } catch (_) {} } }
  return refs;
}

export class StaticBatcher {
  constructor(ctx) { this.ctx = ctx; this.stats = { before: 0, merged: 0, batches: 0, state: 'idle' }; }

  /** Observe motion for `observeMs` before processing the merge queue. */
  start(observeMs = 4000) {
    const ctx = this.ctx, refs = collectReferenced(ctx);
    const isDynamic = o => { for (let p = o; p && !p.isScene; p = p.parent) if (refs.has(p) && p.parent && !p.parent.isScene) return true; return false; };
    // nearest system-referenced ancestor below the section (the moving/animated "anchor" of a rigid sub-assembly)
    const anchorOf = o => { for (let p = o.parent; p && p.parent && !p.parent.isScene; p = p.parent) if (refs.has(p)) return p; return null; };
    const inv = new THREE.Matrix4();
    const cands = [], rigid = [];
    ctx.scene.children.forEach(section => {
      // Terrain and grass already have tiles with geometry in world space. Merging their
      // coincident origins would destroy the tile bounds or discard the instance attributes.
      if (section === ctx.grass?.mesh || section.name === 'ground') return;
      if (!section.isGroup && section.type !== 'Object3D') return;
      section.updateMatrixWorld(true);
      section.traverse(o => {
        if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.morphTargetInfluences || o === section || o.children.length) return;
        const m = o.material;
        if (!m || Array.isArray(m) || m.transparent || !o.frustumCulled || o.renderOrder !== 0 || o.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender) return;
        if (Object.keys(o.userData).length) return;
        if (isDynamic(o)) {
          // Phase 6: parts of moving assemblies (train cars, carts, boats, sky ornaments…) that never move RELATIVE
          // to their anchor are merged per material and re-parented to the anchor, so they still move, spin and
          // hide with it. Parts the systems reference directly (wheels, lids, doors) are never touched.
          if (refs.has(o)) return;
          const a = anchorOf(o); if (!a || a.isInstancedMesh) return;
          let vis = true; for (let p = o; p && p !== a; p = p.parent) if (!p.visible) { vis = false; break; }
          if (!vis) return;
          rigid.push({ o, section: a, rigid: true, m0: inv.copy(a.matrixWorld).invert().multiply(o.matrixWorld).clone() });
          return;
        }
        let vis = true; for (let p = o; p && p !== section; p = p.parent) if (!p.visible) { vis = false; break; }
        if (!vis) return;
        cands.push({ o, section, m0: o.matrixWorld.clone() });
      });
    });
    this.stats.state = 'observing'; this.stats.candidates = cands.length; this.stats.rigidCandidates = rigid.length;
    setTimeout(() => this._settle(cands.concat(rigid)), observeMs);
  }

  _settle(cands) {
    const rel = new THREE.Matrix4(), near = (a, b) => { for (let i = 0; i < 16; i++) if (Math.abs(a.elements[i] - b.elements[i]) > 1e-4) return false; return true; };
    const keep = cands.filter(c => {
      let vis = true; for (let p = c.o; p && p !== c.section; p = p.parent) if (!p.visible) { vis = false; break; }
      if (!vis || !c.o.parent) return false;
      if (!c.rigid) return c.o.matrixWorld.equals(c.m0);
      let attached = false; for (let p = c.o.parent; p; p = p.parent) if (p === c.section) { attached = true; break; }
      return attached && c.section.parent && near(rel.copy(c.section.matrixWorld).invert().multiply(c.o.matrixWorld), c.m0);
    });
    // bucket by section · material · render state · attribute layout · cell
    const buckets = new Map();
    for (const c of keep) {
      const o = c.o, g = o.geometry, attrs = Object.keys(g.attributes).sort().join(',');
      if (g.isInstancedBufferGeometry || !g.attributes.position || g.morphAttributes?.position?.length) continue;
      if (!g.boundingSphere) g.computeBoundingSphere();
      const p = g.boundingSphere.center.clone().applyMatrix4(o.matrixWorld);
      const key = [c.section.uuid, o.material.uuid, +o.castShadow, +o.receiveShadow, o.layers.mask, attrs, c.rigid ? 'r' : Math.floor(p.x / CELL), c.rigid ? '' : Math.floor(p.z / CELL)].join('|');
      (buckets.get(key) || buckets.set(key, []).get(key)).push(c);
    }
    this.queue = [...buckets.values()].filter(b => b.length >= 2);
    this.stats.state = 'merging';
    const step = () => {
      const t0 = performance.now();
      // Busy high-refresh displays can starve requestIdleCallback indefinitely. Make progress
      // each frame, limiting work to one small slice before yielding to the renderer.
      while (this.queue.length && performance.now() - t0 < 1.5) this._merge(this.queue.pop());
      if (this.queue.length) requestAnimationFrame(step);
      else { this.stats.state = 'done'; this.ctx.bus?.emit?.('batched', this.stats); }
    };
    step();
  }

  /** A/B or rollback: show originals instead of batches (on = false) or batches again (on = true). */
  setEnabled(on) {
    this.ctx.scene.traverse(o => { if (o.name !== 'batch') return; o.visible = on; o.userData.sources.forEach((s,i)=>{
      s.visible=!on;
      s.matrixAutoUpdate=!on&&o.userData.transforms[i].local;
      s.matrixWorldAutoUpdate=!on&&o.userData.transforms[i].world;
      if(!on)s.matrixWorldNeedsUpdate=true;
    }); });
  }

  _merge(list) {
    const section = list[0].section, inv = new THREE.Matrix4().copy(section.matrixWorld).invert();
    const anyIndexed = list.some(c => c.o.geometry.index), allIndexed = list.every(c => c.o.geometry.index);
    const geos = [];
    for (const c of list) {
      let g = c.o.geometry;
      g = (anyIndexed && !allIndexed && g.index) ? g.toNonIndexed() : g.clone();
      const rm = new THREE.Matrix4().multiplyMatrices(inv, c.o.matrixWorld);
      g.applyMatrix4(rm);
      // a mirrored part (negative determinant) would end up with reversed winding once baked — it would render
      // inside-out (dark back faces). Restore counter-clockwise winding.
      if (rm.determinant() < 0) {
        if (g.index) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t; } }
        else for (const k of Object.keys(g.attributes)) { const at = g.attributes[k], n = at.itemSize, a = at.array; for (let v = 0; v < at.count; v += 3) for (let j = 0; j < n; j++) { const t = a[(v + 1) * n + j]; a[(v + 1) * n + j] = a[(v + 2) * n + j]; a[(v + 2) * n + j] = t; } }
      }
      for (const k of Object.keys(g.attributes)) if (g.attributes[k].isInterleavedBufferAttribute) g.setAttribute(k, g.attributes[k].clone());
      g.groups = [];
      geos.push(g);
    }
    const merged = mergeGeometries(geos, false);
    geos.forEach(g => g.dispose());
    if (!merged) return;
    merged.computeBoundingSphere(); merged.computeBoundingBox();
    const src = list[0].o;
    const mesh = new THREE.Mesh(merged, src.material);
    mesh.castShadow = src.castShadow; mesh.receiveShadow = src.receiveShadow; mesh.layers.mask = src.layers.mask;
    mesh.name = 'batch'; mesh.matrixAutoUpdate = false;
    section.add(mesh); mesh.updateMatrixWorld(true);
    mesh.userData.sources = list.map(c => c.o);
    // Keep source references available for A/B switching. Invisible source
    // leaves have no children and no longer need two matrix builds per frame.
    mesh.userData.transforms=list.map(({o})=>{
      const flags={ local:o.matrixAutoUpdate, world:o.matrixWorldAutoUpdate };
      o.visible=false;o.matrixAutoUpdate=false;o.matrixWorldAutoUpdate=false;
      return flags;
    });
    this.stats.merged += list.length; this.stats.batches++; if (list[0].rigid) this.stats.rigidMerged = (this.stats.rigidMerged || 0) + list.length;
  }
}
