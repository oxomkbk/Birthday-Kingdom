// Ground, path network, distant forests and mountains.
import * as THREE from 'three';
import { PATHS, hillHeight } from './zones.js';
import { canvasTexture, rng, rr, TAU, mulberry32 } from '../utils/util.js';
import { tex, fbmFactory } from '../utils/textures.js';
import { instanced, mat4 } from './props.js';
import { groundMaterial } from './Ground.js';

const SIZE = 1100;
export function buildTerrain(ctx) {
  const { scene, physics } = ctx;
  physics.terrain = hillHeight;
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, 440, 440);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, hillHeight(p.getX(i), p.getZ(i)));
  geo.computeVertexNormals();
  const { mat, uniforms } = groundMaterial(ctx.lighting.uniforms);
  ctx.groundUniforms = uniforms;
  // Split the 440×440 grid into 8×8 tiles cut from the same vertices (identical heights, normals and UVs, no
  // seams) so the renderer culls tiles outside the view: about half the 387k triangles are behind the camera.
  const ground = new THREE.Group(); ground.name = 'ground';
  const N = 440, T = 8, S = N / T, P = geo.attributes.position.array, Nn = geo.attributes.normal.array, U = geo.attributes.uv.array;
  for (let tz = 0; tz < T; tz++) for (let tx = 0; tx < T; tx++) {
    const pos = new Float32Array((S + 1) ** 2 * 3), nor = new Float32Array((S + 1) ** 2 * 3), uv = new Float32Array((S + 1) ** 2 * 2), idx = [];
    for (let r = 0; r <= S; r++) for (let q = 0; q <= S; q++) {
      const src = (tz * S + r) * (N + 1) + tx * S + q, dst = r * (S + 1) + q;
      pos.set(P.subarray(src * 3, src * 3 + 3), dst * 3); nor.set(Nn.subarray(src * 3, src * 3 + 3), dst * 3); uv.set(U.subarray(src * 2, src * 2 + 2), dst * 2);
      if (r < S && q < S) { const a = dst, b = dst + S + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeBoundingSphere(); g.computeBoundingBox();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; ground.add(m);
  }
  geo.dispose();
  scene.add(ground);

  // ring promenade curb (gold inlay) and distant scenery

  // the distant world (forest, mountains, skyline) lives in Horizon.js
  return ground;
}
