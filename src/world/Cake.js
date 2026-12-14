import { piping, crownJewels } from './Sugar.js';
// The monumental five-tier birthday cake (~25 m), with candles, crown, text, and a cut-able slice.
import * as THREE from 'three';
import { materials } from './materials.js';
import { mat4, instanced, mesh, merged, roseGeometry, strawberryGeometry, glowSprite } from './props.js';
import { rng, rr, TAU, canvasTexture, FONT_CALLI, FONT_LATIN, FONT_SERIF, easeInOutCubic, sleep, ensureFont } from '../utils/util.js';
import { tex } from '../utils/textures.js';

export const TIERS = [
  { r: 14.0, h: 4.4, mat: 'creamWhite', rim: 'frosting', band: 0.45 },
  { r: 11.4, h: 3.8, mat: 'creamPink', rim: 'frosting', band: 0.4 },
  { r: 9.0, h: 3.4, mat: 'creamChamp', rim: 'frostingPink', band: 0.36 },
  { r: 6.8, h: 3.0, mat: 'creamLav', rim: 'frosting', band: 0.32 },
  { r: 4.8, h: 2.6, mat: 'creamWhite', rim: 'frostingPink', band: 0.3 },
];
const BASE_Y = 1.6;
const CANDLES = [28,22,16,12,10];
const WEDGE = 0.5; // radians of the slice cut from the bottom tier (facing +z / entrance)

function inWedge(phi) { const a = Math.atan2(Math.sin(phi), Math.cos(phi)); return Math.abs(a) < WEDGE / 2; }

export class Cake {
  constructor(ctx) {
    this.ctx = ctx;
    this.group = new THREE.Group(); this.group.name = 'cake';
    this.wedge = new THREE.Group(); this.wedge.name = 'cake-slice';
    this.group.add(this.wedge);
    this.inst = {}; // key -> {geo, mat, main:[], wedge:[], colors}
    this.candles = [];
    this.lit = 0;
    const n=CANDLES.reduce((a,b)=>a+b,0);
    this.wicks=new THREE.DataTexture(new Uint8Array(n),n,1,THREE.RedFormat);
    this.wicks.needsUpdate=true;
    this.cutDone = false;
    const M = materials();

    let y = BASE_Y;
    this.tierTop = [];
    // cake board
    const board = new THREE.CylinderGeometry(15.2, 15.4, 0.4, 96);
    this.group.add(mesh(board, M.gold, 0, 1.4, 0, { receive: true, shadow: true }));
    const boardEdge = new THREE.TorusGeometry(15.3, 0.12, 8, 128); boardEdge.rotateX(Math.PI / 2);
    this.group.add(mesh(boardEdge, M.emissiveGold, 0, 1.6, 0));

    TIERS.forEach((T, i) => {
      this._tier(T, i, y);
      y += T.h;
      this.tierTop.push(y);
    });
    this._ledges();
    this._crown(y);
    this._cascade();
    this._luxe();
    piping(this);
    this._flushInstances();
    this.group.traverse(o => { if (o.material?.isMeshPhysicalMaterial) o.material.userData.hero = true; });
    this._flames();
    this._lights();
    this._knife();
    this.textMeshes = {};
    this.setTexts(ctx.config.data);

    // orbiting star ornaments
    this.orbit = new THREE.Group();
    const starShape = new THREE.Shape();
    for (let k = 0; k < 10; k++) { const a = k / 10 * TAU + Math.PI / 2, r = k % 2 ? 0.22 : 0.55; k ? starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.12, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 });
    starGeo.center();
    const sm = [];
    for (let k = 0; k < 36; k++) {
      const a = k / 36 * TAU, ring = k % 3;
      const r = [17.5, 13.8, 10.5][ring], yy = [7.5, 12.5, 17.5][ring] + Math.sin(a * 3) * 0.6;
      sm.push(mat4(Math.sin(a) * r, yy, Math.cos(a) * r, a, 0.9 + (k % 2) * 0.4));
    }
    // Let the orbit taper to pinpricks as it crosses the two inscriptions.
    const stars = M.emissiveGold.clone();
    stars.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        vec3 center = (modelMatrix * instanceMatrix[3]).xyz;
        transformed *= mix(0.035, 1.0, smoothstep(0.46, 0.78, abs(normalize(center.xz).x)));
      `);
    };
    this.orbit.add(instanced(starGeo, stars, sm));
    this.group.add(this.orbit);
    this.starGeo = starGeo;
  }

  _add(key, geo, mat, matrix, phi, color, tierIdx) {
    if (!this.inst[key]) this.inst[key] = { geo, mat, main: [], wedge: [], cm: [], cw: [] };
    const I = this.inst[key];
    const w = tierIdx === 0 && phi != null && inWedge(phi);
    (w ? I.wedge : I.main).push(matrix);
    if (color) (w ? I.cw : I.cm).push(color);
  }
  _flushInstances() {
    this.detailMeshes = [];
    const shells = new THREE.LatheGeometry(this._shellGeo.parameters.points.filter((_,i)=>i%2===0), 6).rotateX(-0.9);
    const pearl = new THREE.IcosahedronGeometry(.13,0), tiny = new THREE.IcosahedronGeometry(.06,0);
    const mac=new THREE.LatheGeometry([[0,-.212],[.254,-.18],[.34,-.122],[.35,-.061],[.324,0],[.35,.061],[.34,.122],[.254,.18],[0,.212]].map(a=>new THREE.Vector2(...a)),10);
    for (const k in this.inst) {
      const I = this.inst[k];
      if (I.main.length) {
        const part = instanced(I.geo, I.mat, I.main, { shadow: k === 'rose', colors: I.cm.length ? I.cm : null });
        const far = k==='mac' ? mac : k.startsWith('shell') ? shells : k === 'pearl' ? pearl : k === 'swagBulb' ? tiny : k === 'rose' ? roseGeometry(1) : null;
        if (far) this.detailMeshes.push({part, near:I.geo, far});
        this.group.add(part);
      }
      if (I.wedge.length) this.wedge.add(instanced(I.geo, I.mat, I.wedge, { colors: I.cw.length ? I.cw : null }));
    }
  }

  _tier(T, i, y0) {
    const M = materials();
    const { r, h } = T;
    const side = [[r * 0.99, 0], [r, 0.12], [r, 0.6], [r, 0.94], [r, 1.28], [r, h - 0.7], [r, h - 0.3], [r - 0.06, h - 0.1], [r - 0.25, h]].map(([x, y]) => new THREE.Vector2(x, y));
    const top = [new THREE.Vector2(r - 0.25, h), new THREE.Vector2(0.001, h)];
    const mat = M[T.mat].clone();
    mat.vertexColors = true;
    const bump = tex.quilt().clone(); bump.needsUpdate = true;
    bump.repeat.set(Math.round(TAU * r / 2.4), Math.max(1, Math.round(h / 2.4)));
    mat.bumpMap = bump;
    // Contribution of the two closest wicks in the ring immediately below
    // this tier. Work in arc length, independent of UV tiling and slice motion.
    if(i>0){
      const info=new THREE.Vector4(CANDLES[i-1],CANDLES.slice(0,i-1).reduce((a,b)=>a+b,0),r,h);
      mat.onBeforeCompile=sh=>{
        Object.assign(sh.uniforms,{wicks:{value:this.wicks},ringInfo:{value:info},
          preview:this.flameU.uFestival,candleTime:this.flameU.uTime});
        sh.vertexShader='varying vec2 sugarUV;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsugarUV=uv;');
        sh.fragmentShader=`
          varying vec2 sugarUV;
          uniform sampler2D wicks;uniform vec4 ringInfo;
          uniform float preview,candleTime;
          float lightAt(float i,float x,float y){
            float idx=ringInfo.y+mod(i,ringInfo.x);
            float on=max(preview,texture2D(wicks,vec2((idx+.5)/float(textureSize(wicks,0).x),.5)).x);
            float d2=x*x+y*y;
            return on*(.96+.04*sin(idx*13.7+candleTime*4.)) / (1.+d2*(1.54+.14*d2));
          }
        `+sh.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
          float m=sugarUV.x*ringInfo.x-.5;
          float gap=6.283185*ringInfo.z/ringInfo.x;
          float height=sugarUV.y*ringInfo.w-1.452;
          float wax=lightAt(floor(m),fract(m)*gap,height)+lightAt(floor(m)+1.,(1.-fract(m))*gap,height);
          totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.57,.537,.107)*wax;
        `);
      };
      mat.customProgramCacheKey=()=> 'candle-bounce';
    }
    const make = (phiStart, phiLen, parent) => {
      const segs = Math.max(8, Math.round(128 * phiLen / TAU));
      // Bake warm contact shade under the piping and pearl rows. Use physical UVs so the
      // quilt stays the same size on the removable slice and across the curved shoulders.
      const wall = new THREE.LatheGeometry(side, segs, phiStart, phiLen);
      const { position, uv } = wall.attributes;
      const colors = new Float32Array(position.count * 3);
      const shade = [0.57, 0.7, 0.86, 0.68, 1, 1, 0.74, 0.83, 1];
      for (let k = 0; k < position.count; k++) {
        const a = shade[k % side.length];
        colors.set([0.22 + a * 0.78, a, 0.08 + a * 0.92], k * 3);
        uv.setXY(k, (phiStart + uv.getX(k) * phiLen) / TAU, position.getY(k) / h);
      }
      wall.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      parent.add(mesh(wall, mat, 0, y0, 0, { shadow: true, receive: true }));
      parent.add(mesh(new THREE.LatheGeometry(top, segs, phiStart, phiLen), M.frosting, 0, y0, 0, { receive: true }));
      // golden band with embossed pattern
      const band = new THREE.CylinderGeometry(r + 0.04, r + 0.04, T.band, segs, 1, true, phiStart, phiLen);
      parent.add(mesh(band, M.goldPattern, 0, y0 + 0.55, 0));
    };
    if (i === 0) {
      make(WEDGE / 2, TAU - WEDGE, this.group);
      make(-WEDGE / 2, WEDGE, this.wedge);
      // interior faces
      for (const a of [WEDGE / 2, -WEDGE / 2]) {
        const g = new THREE.PlaneGeometry(r, h - 0.02); g.translate(r / 2, h / 2, 0);
        const f1 = mesh(g, M.cakeInside, 0, y0, 0); f1.rotation.y = a - Math.PI / 2; f1.material = M.cakeInside;
        const mm = M.cakeInside.clone(); mm.side = THREE.DoubleSide; f1.material = mm;
        this.group.add(f1);
        const f2 = f1.clone(); this.wedge.add(f2);
      }
    } else make(0, TAU, this.group);

    // piped shell border along top edge, pearls along the base
    const shell = this._shellGeo || (this._shellGeo = (() => {
      const pts = []; for (let k = 0; k <= 10; k++) { const t = k / 10; pts.push(new THREE.Vector2(Math.sin(t * Math.PI * 0.95) * 0.3 * (1 - t * 0.55) + 0.001, t * 0.42)); }
      const g = new THREE.LatheGeometry(pts, 18), p=g.attributes.position;
      for(let n=0;n<p.count;n++){
        const u=p.getY(n);
        const h=1+.166*Math.cos(6*Math.atan2(p.getX(n),p.getZ(n))+u*10);
        p.setXYZ(n,p.getX(n)*h,u,p.getZ(n)*h);
      }
      g.computeVertexNormals();g.rotateX(-0.9);return g;
    })());
    const nS = Math.round(TAU * r / 0.48);
    for (let k = 0; k < nS; k++) {
      const a = k / nS * TAU;
      this._add('shell' + T.rim, shell, M[T.rim], mat4(Math.sin(a) * (r - 0.12), y0 + h - 0.12, Math.cos(a) * (r - 0.12), a, 1.05), a, null, i);
      this._add('shellB' + T.rim, shell, M[T.rim], mat4(Math.sin(a) * (r + 0.05), y0 + 0.06, Math.cos(a) * (r + 0.05), a + Math.PI, 0.8, 0.5), a, null, i);
    }
    const pearl = this._pearlGeo || (this._pearlGeo = new THREE.SphereGeometry(0.13, 8, 6));
    const nP = Math.round(TAU * r / 0.3);
    for (let k = 0; k < nP; k++) {
      const a = k / nP * TAU;
      this._add('pearl', pearl, M.pearl, mat4(Math.sin(a) * (r + 0.1), y0 + 0.92, Math.cos(a) * (r + 0.1), 0, 1), a, null, i);
      this._add('pearl', pearl, M.pearl, mat4(Math.sin(a + 0.5 / nP * TAU) * (r + 0.1), y0 + 0.18, Math.cos(a + 0.5 / nP * TAU) * (r + 0.1), 0, 0.7), a, null, i);
    }
    // crystals set into the band
    const gem = this._gemGeo || (this._gemGeo = new THREE.OctahedronGeometry(0.2, 0));
    const nG = Math.round(TAU * r / 1.6);
    for (let k = 0; k < nG; k++) {
      const a = (k + 0.5) / nG * TAU;
      this._add('gem', gem, M.crystal, mat4(Math.sin(a) * (r + 0.12), y0 + 0.55, Math.cos(a) * (r + 0.12), a, 1, 0, Math.PI / 4), a, null, i);
      const setting=this._setting || (this._setting=new THREE.TorusGeometry(.196,.023,4,8));
      for(const s of [-1,1]){
        const phi=a+s*.377/r;
        this._add('inlay',setting,M.gold,mat4(Math.sin(phi)*(r+.067),y0+.55,Math.cos(phi)*(r+.067),
          phi,new THREE.Vector3(1.26,.51,.78),0,s*.26),phi,null,i);
      }
    }
    // ribbon swags with bulbs and roses at joints
    const nSw = Math.max(8, Math.round(TAU * r / 3.2));
    const swagsMain = [], swagsWedge = [];
    const bulbM = [];
    for (let k = 0; k < nSw; k++) {
      const a0 = k / nSw * TAU, a1 = (k + 1) / nSw * TAU, am = (a0 + a1) / 2;
      const yy = y0 + h - 0.45, rr2 = r + 0.12;
      const p0 = new THREE.Vector3(Math.sin(a0) * rr2, yy, Math.cos(a0) * rr2);
      const p1 = new THREE.Vector3(Math.sin(a1) * rr2, yy, Math.cos(a1) * rr2);
      const pm = new THREE.Vector3(Math.sin(am) * (rr2 + 0.25), yy - Math.min(1.2, h * 0.28), Math.cos(am) * (rr2 + 0.25));
      const c = new THREE.QuadraticBezierCurve3(p0, pm, p1);
      const tube = new THREE.TubeGeometry(c, 16, 0.07, 6, false);
      ((i === 0 && inWedge(am)) ? swagsWedge : swagsMain).push([tube, null]);
      for (let b = 1; b < 8; b++) { const p = c.getPoint(b / 8); this._add('swagBulb', this._bulbGeo || (this._bulbGeo = new THREE.SphereGeometry(0.06, 8, 6)), M.bulb, mat4(p.x, p.y - 0.06, p.z), am, null, i); }
      const col = [new THREE.Color(0xffb6cc), new THREE.Color(0xffffff), new THREE.Color(0xf7d9a0)][k % 3];
      this._add('rose', roseGeometry(), M.roseWhite, mat4(p0.x * 1.01, yy + 0.05, p0.z * 1.01, a0, 0.7, -1.2), a0, col, i);
    }
    const swagMat = i % 2 ? M.ribbonGold : M.ribbonPink;
    if (swagsMain.length) this.group.add(new THREE.Mesh(merged(swagsMain), swagMat));
    if (swagsWedge.length) this.wedge.add(new THREE.Mesh(merged(swagsWedge), swagMat));
  }

  _ledges() {
    const M = materials();
    const candleGeo = new THREE.CylinderGeometry(0.13, 0.13, 1.15, 14);
    candleGeo.translate(0, 0.575, 0);
    const candleMat = new THREE.MeshPhysicalMaterial({ map: tex.candleStripe(), roughness: 0.4, sheen: 0.5, emissive: 0xffaa66, emissiveIntensity: 0 });
    this.candleMat = candleMat;
    const holder = new THREE.CylinderGeometry(0.22, 0.16, 0.16, 14);
    const straw = strawberryGeometry(); straw.rotateX(Math.PI); straw.translate(0, 0.75, 0);
    const cherry = new THREE.SphereGeometry(0.2, 14, 10);
    const shard = new THREE.BoxGeometry(0.5, 0.9, 0.04); shard.translate(0, 0.4, 0);
    const counts = CANDLES;
    for (let i = 0; i < 4; i++) {
      const rOut = TIERS[i].r, rIn = TIERS[i + 1].r, y = this.tierTop[i];
      const rc = (rOut + rIn) / 2 + 0.15;
      const n = counts[i];
      for (let k = 0; k < n; k++) {
        const a = (k + 0.5) / n * TAU;
        const x = Math.sin(a) * rc, z = Math.cos(a) * rc;
        this._add('holder', holder, M.gold, mat4(x, y + 0.08, z), a, null, i);
        this._add('candle', candleGeo, candleMat, mat4(x, y + 0.16, z, a), a, null, i);
        this.candles.push({ pos: new THREE.Vector3(x, y + 1.45, z), wedge: i === 0 && inWedge(a), tier: i });
        // fruits between candles
        const a2 = (k + 1) / n * TAU, r2 = rc + rr(-0.3, 0.3);
        if (i === 2) this._add('shard', shard, M.chocolate, mat4(Math.sin(a2) * r2, y, Math.cos(a2) * r2, a2 + rr(-0.4, 0.4), rr(0.8, 1.2), rr(-0.25, 0.25)), a2, null, i);
        else if (k % 2) this._add('straw', straw, M.strawberry, mat4(Math.sin(a2) * r2, y - 0.02, Math.cos(a2) * r2, rng() * TAU, rr(0.9, 1.15), rr(-0.4, 0.4)), a2, null, i);
        else this._add('cherry', cherry, M.cherry, mat4(Math.sin(a2) * r2, y + 0.19, Math.cos(a2) * r2), a2, null, i);
        // inner rose ring hugging the next tier
        const a3 = (k + 0.25) / n * TAU, r3 = rIn + 0.45;
        this._add('rose', roseGeometry(), M.roseWhite, mat4(Math.sin(a3) * r3, y + 0.05, Math.cos(a3) * r3, rng() * TAU, rr(0.8, 1.1)), a3, new THREE.Color([0xffc2d4, 0xffffff, 0xf5a0bb][k % 3]), i);
      }
    }
    // top tier candles around the crown
    const yTop = this.tierTop[4];
    for (let k = 0; k < 10; k++) {
      const a = (k + 0.5) / 10 * TAU, rc = 3.9;
      const x = Math.sin(a) * rc, z = Math.cos(a) * rc;
      this._add('holder', holder, M.gold, mat4(x, yTop + 0.08, z), a, null, 4);
      this._add('candle', candleGeo, candleMat, mat4(x, yTop + 0.16, z, a, 1.15), a, null, 4);
      this.candles.push({ pos: new THREE.Vector3(x, yTop + 1.62, z), wedge: false, tier: 4 });
    }
    // strawberry stem leaves
    const leafG = new THREE.ConeGeometry(0.22, 0.1, 6); leafG.translate(0, 0.78, 0);
    if (this.inst.straw) { this.inst.leaf = { geo: leafG, mat: M.leaf, main: this.inst.straw.main.slice(), wedge: this.inst.straw.wedge.slice(), cm: [], cw: [] }; }
  }

  /** Phase 4 couture details: glossy drip glaze on two tiers, macarons on every ledge and the board, glowing
   *  heart medallions, chocolate truffles, crystal sugar spires, a spiralling gold ribbon and a ring of light. */
  _luxe() {
    const M = materials();
    // drip glaze: an open band whose lower edge falls in drips of varied length, with a bead at each tip
    const glaze = [new THREE.MeshPhysicalMaterial({ color: 0xf7a6c4, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04, sheen: 0.3 }),
      new THREE.MeshPhysicalMaterial({ color: 0xfff3e2, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.05 })];
    const bead = new THREE.SphereGeometry(1, 12, 8);
    [[1, 0], [3, 1]].forEach(([ti, gi]) => {
      const T = TIERS[ti], top = this.tierTop[ti], r = T.r + 0.035, N = 320;
      const g = new THREE.CylinderGeometry(r, r, 1, N, 1, true);
      const p = g.attributes.position, len = a => 0.18 + 0.85 * Math.pow(Math.max(0, Math.sin(a * 11) * 0.5 + Math.sin(a * 23 + 1.3) * 0.35 + Math.sin(a * 5 + 2) * 0.25), 1.6);
      for (let k = 0; k < p.count; k++) { const a = Math.atan2(p.getX(k), p.getZ(k)); p.setY(k, p.getY(k) > 0 ? top - 0.05 : top - 0.08 - len(a)); }
      g.computeVertexNormals();
      this.group.add(mesh(g, glaze[gi], 0, 0, 0, { shadow: false }));
      for (let k = 0; k < 90; k++) { const a = k / 90 * TAU, L = len(a); if (L < 0.5) continue; this._add('drip' + gi, bead, glaze[gi], mat4(Math.sin(a) * (r + 0.02), top - 0.08 - L, Math.cos(a) * (r + 0.02), 0, 0.075, 0.1), a, null, ti); }
    });
    // macarons: two domed shells and a cream filling, pastel colours, on the board and every ledge
    const shellG = new THREE.SphereGeometry(0.36, 18, 8, 0, TAU, 0, Math.PI / 2); shellG.scale(1, 0.42, 1);
    const shellB = shellG.clone(); shellB.rotateX(Math.PI); shellB.translate(0, -0.06, 0); shellG.translate(0, 0.06, 0);
    const shellGeo = merged([[shellG, mat4(0, 0, 0)], [shellB, mat4(0, 0, 0)]]);
    const fill = new THREE.CylinderGeometry(0.33, 0.33, 0.1, 18);
    const macMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 });
    const macCols = [0xffb6c8, 0xd9c6ff, 0xfff0c2, 0xb8f0d8, 0xffd0a8, 0xf7a8c8].map(c => new THREE.Color(c));
    const placeMac = (x, y, z, a, tier, k, s = 1) => { this._add('mac', shellGeo, macMat, mat4(x, y + 0.2 * s, z, a, s, 0.25), a, macCols[k % macCols.length], tier); this._add('macFill', fill, M.creamWhite, mat4(x, y + 0.2 * s, z, a, s, 0.25), a, null, tier); };
    for (let k = 0; k < 64; k++) { const a = (k + 0.5) / 64 * TAU; placeMac(Math.sin(a) * 14.75, 1.6, Math.cos(a) * 14.75, a, 0, k, 1.05); }
    for (let i = 0; i < 4; i++) { const rr2 = TIERS[i].r - 0.45, n = [40, 32, 26, 20][i]; for (let k = 0; k < n; k++) { const a = (k + 0.15) / n * TAU; placeMac(Math.sin(a) * rr2, this.tierTop[i], Math.cos(a) * rr2, a, i, k + i, 0.8); } }
    // glowing heart medallions between the swags of tiers 0 and 2
    const hs = new THREE.Shape(); hs.moveTo(0, -0.35); hs.bezierCurveTo(-0.62, 0.05, -0.34, 0.5, 0, 0.22); hs.bezierCurveTo(0.34, 0.5, 0.62, 0.05, 0, -0.35);
    const heart = new THREE.ExtrudeGeometry(hs, { depth: 0.08, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3 }).center();
    const heartMat = new THREE.MeshStandardMaterial({ color: 0xfb5581, emissive: 0xff224e, emissiveIntensity: .67, roughness: 0.25, metalness: 0.3 });
    for (const ti of [0, 2]) {
      const T = TIERS[ti], y0 = this.tierTop[ti] - T.h, n = ti===0 ? 24 : Math.round(T.r * 1.6);
      for (let k = 0; k < n; k++) {
        const a = (k + 0.5) / n * TAU;
        if (ti === 2 && Math.cos(a) > Math.cos(0.84)) continue;
        this._add('heart', heart, heartMat, mat4(Math.sin(a) * (T.r + 0.15), y0 + T.h * .602, Math.cos(a) * (T.r + 0.15), a, 1.066), a, null, ti);
      }
    }
    // truffles with gold leaf on the board
    const truf = new THREE.SphereGeometry(0.22, 14, 10);
    for (let k = 0; k < 64; k++) { const a = k / 64 * TAU; this._add('truffle', truf, M.chocolate, mat4(Math.sin(a) * 14.35, 1.82, Math.cos(a) * 14.35), a, null, 0); }
    // crystal sugar spires in clusters on the board
    const spire = new THREE.OctahedronGeometry(1, 0); spire.scale(0.16, 0.9, 0.16); spire.translate(0, 0.7, 0);
    const sugar = new THREE.MeshPhysicalMaterial({ color: 0xfff6ff, emissive: 0xffd8f0, emissiveIntensity: 0.55, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.85 });
    const shards=[];
    for(let j=0;j<10;j++){
      const a0=j/10*TAU+.31;
      if(inWedge(a0))continue;
      for(let k=0;k<5;k++){
        const a=a0+(k-2)*.018;
        shards.push(mat4(Math.sin(a)*14.9,1.6,Math.cos(a)*14.9,k,k===2?1.6:.8+k*.1,0,(k-2)*.18));
      }
    }
    sugar.depthWrite=false;
    this.group.add(instanced(spire,sugar,shards));
    // a spiralling satin-gold ribbon drifting around the cake, and a ring of light above the crown
    const pts = [];
    for (let k = 0; k <= 400; k++) { const t = k / 400, a = t * TAU * 2.6; const r = 17.5 - t * 11, y = 7 + t * 18.5; pts.push(new THREE.Vector3(Math.sin(a) * r, y + Math.sin(a * 3) * 0.6, Math.cos(a) * r)); }
    const pos = [], idx = [];
    pts.forEach((p, k) => { const w = 0.08 + 0.07 * Math.sin(k / 400 * Math.PI); pos.push(p.x, p.y - w, p.z, p.x, p.y + w, p.z); if (k) { const b = (k - 1) * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } });
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.setIndex(idx); rg.computeVertexNormals();
    const satin = new THREE.MeshStandardMaterial({ color: 0xffe0a0, emissive: 0xffb860, emissiveIntensity: 0.65, metalness: 0.8, roughness: 0.25, side: THREE.DoubleSide, transparent: true, depthWrite: false });
    satin.forceSinglePass = true;
    satin.onBeforeCompile = shader => {
      shader.vertexShader = 'varying float vRibbon;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        vec3 world = (modelMatrix * vec4(position, 1.0)).xyz;
        vRibbon = 0.06 + 0.94 * smoothstep(0.34, 0.76, abs(normalize(world.xz).x));
      `);
      shader.fragmentShader = 'varying float vRibbon;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', 'diffuseColor.a *= vRibbon;\n#include <opaque_fragment>');
    };
    this.ribbon = new THREE.Mesh(rg, satin);
    this.group.add(this.ribbon);
    this.lightRing = new THREE.Mesh(new THREE.TorusGeometry(7.5, 0.06, 6, 160), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.85, 0.6).multiplyScalar(3) }));
    this.lightRing.rotation.x = Math.PI / 2; this.lightRing.position.y = this.tierTop[4] + 9.5; this.group.add(this.lightRing);
  }

  _cascade() {
    // Keep the diagonal waterfall of roses on the shoulder of the cake.
    const cols = [0xffb3c9, 0xffffff, 0xf48fb1, 0xffd6e2, 0xe6c3ff].map(c => new THREE.Color(c));
    for (let i = 0; i < 5; i++) {
      const T = TIERS[i], y0 = this.tierTop[i] - T.h;
      const center = 1.06 + i * 0.22; // frame the inscription without covering it
      for (let k = 0; k < 26; k++) {
        const a = center + rr(-0.32, 0.32) * (6 / T.r) * 1.6;
        const yy = y0 + rr(0.9, T.h - 0.3);
        const rr2 = T.r + 0.18;
        this._add('rose', roseGeometry(), materials().roseWhite, mat4(Math.sin(a) * rr2, yy, Math.cos(a) * rr2, a, rr(0.7, 1.25), Math.PI / 2 - 0.2, 0), a, cols[k % cols.length], i);
      }
    }
  }

  _crown(y) {
    const M = materials();
    const g = new THREE.Group(); g.position.y = y;
    g.add(mesh(new THREE.CylinderGeometry(3.0, 3.1, 1.3, 64, 1, true), M.goldPattern, 0, 0.65, 0, { shadow: true }));
    g.add(mesh(new THREE.TorusGeometry(3.05, 0.12, 10, 96).rotateX(Math.PI / 2), M.gold, 0, 1.3, 0));
    g.add(mesh(new THREE.TorusGeometry(3.12, 0.15, 10, 96).rotateX(Math.PI / 2), M.gold, 0, 0.05, 0));
    // inner glow
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 2.95, 1.25, 48, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.7, 0.4).multiplyScalar(1.5), side: THREE.BackSide }));
    inner.position.y = 0.65; g.add(inner);
    crownJewels(g);
    // fleur spikes
    const spike = new THREE.Shape();
    spike.moveTo(-0.55, 0); spike.quadraticCurveTo(-0.5, 0.9, -0.12, 1.4); spike.quadraticCurveTo(-0.35, 1.8, 0, 2.4);
    spike.quadraticCurveTo(0.35, 1.8, 0.12, 1.4); spike.quadraticCurveTo(0.5, 0.9, 0.55, 0); spike.lineTo(-0.55, 0);
    const sg = new THREE.ExtrudeGeometry(spike, { depth: 0.12, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 });
    sg.translate(0, 0, -0.06);
    const sm = [], pm = [], jm = [], jc = [];
    for (let k = 0; k < 12; k++) {
      const a = k / 12 * TAU, tall = k % 2 === 0 ? 1.2 : 0.85;
      sm.push(mat4(Math.sin(a) * 3.0, 1.25, Math.cos(a) * 3.0, a, new THREE.Vector3(1, tall, 1)));
      pm.push(mat4(Math.sin(a) * 3.0, 1.25 + 2.45 * tall, Math.cos(a) * 3.0, 0, 0.26));
      jm.push(mat4(Math.sin(a + 0.26) * 3.13, 0.65, Math.cos(a + 0.26) * 3.13, a + 0.26, 1.6, 0, Math.PI / 4));
      jc.push(new THREE.Color(k % 2 ? 0xff7fae : 0x9fc8ff));
    }
    g.add(instanced(sg, M.gold, sm, { shadow: true }));
    g.add(instanced(new THREE.SphereGeometry(1, 10, 8), M.pearl, pm));
    const jewel = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, iridescence: 1, emissive: 0xffffff, emissiveIntensity: 0.25, clearcoat: 1 });
    g.add(instanced(new THREE.OctahedronGeometry(0.2, 0), jewel, jm, { colors: jc }));
    // arches meeting at the top + glowing orb + star topper
    for (let k = 0; k < 4; k++) {
      const arch = new THREE.TorusGeometry(2.9, 0.1, 8, 48, Math.PI);
      const am = mesh(arch, M.gold, 0, 1.3, 0); am.rotation.y = k * Math.PI / 4; am.scale.y = 1.25; g.add(am);
    }
    g.add(mesh(new THREE.SphereGeometry(0.6, 24, 16), M.gold, 0, 5.0, 0));
    const shape = new THREE.Shape();
    for (let k = 0; k < 10; k++) { const a = k / 10 * TAU + Math.PI / 2, r = k % 2 ? 0.55 : 1.4; k ? shape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : shape.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const starG = new THREE.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 3 }); starG.center();
    this.topStar = new THREE.Mesh(starG, new THREE.MeshPhysicalMaterial({ color: 0xffe3a0, metalness: 1, roughness: 0.15, emissive: 0xffb84a, emissiveIntensity: 1.6 }));
    this.topStar.position.y = 6.9; g.add(this.topStar);
    const halo = glowSprite(0xffcf80, 9, 0.6); halo.position.y = 6.9; g.add(halo);
    this.halo = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.05, 6, 128), M.emissiveGold);
    this.halo.rotation.x = Math.PI / 2; this.halo.position.y = 2.5; g.add(this.halo);
    this.crown = g;
    this.group.add(g);
    this.crownTop = y + 6.9;
  }

  _flames() {
    const n = this.candles.length;
    const pos = new Float32Array(n * 3), lit = new Float32Array(n), ph = new Float32Array(n);
    this.candles.forEach((c, i) => { pos.set([c.pos.x, c.pos.y, c.pos.z], i * 3); ph[i] = rng() * 100; });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('lit', new THREE.BufferAttribute(lit, 1));
    g.setAttribute('phase', new THREE.BufferAttribute(ph, 1));
    this.flameU = { uFestival:{value:.87}, uTime: { value: 0 }, uScale: { value: 600 }, uTint: { value: new THREE.Color(1.0, 0.45, 0.1) } };
    const m = new THREE.ShaderMaterial({
      uniforms: this.flameU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute float lit; attribute float phase; uniform float uTime,uScale,uFestival; varying float vL; varying float vF;
        void main(){ vec3 p = position; float f = sin(uTime*11.0+phase)*0.5+sin(uTime*17.3+phase*2.1)*0.3+sin(uTime*5.1+phase)*0.2;
          p.x += f*0.025; vF = f; vL = max(lit,uFestival); vec4 mv = modelViewMatrix*vec4(p,1.0); gl_Position = projectionMatrix*mv;
          gl_PointSize = vL*(1.25+f*0.06)*uScale/max(-mv.z,0.5); }`,
      fragmentShader: `uniform vec3 uTint; varying float vL; varying float vF; void main(){ if(vL<0.01) discard; vec2 p = gl_PointCoord-0.5; p.y = -p.y;
          vec2 q = vec2(p.x*(3.2+p.y*4.0 + vF*0.3), (p.y+0.08)*1.6);
          float body = exp(-dot(q,q)*26.0);
          float core = exp(-dot(q*vec2(1.6,1.2)+vec2(0.0,0.06),q*vec2(1.6,1.2)+vec2(0.0,0.06))*90.0);
          float glow = exp(-dot(p,p)*14.0)*0.35;
          vec3 c = uTint*body*1.6 + mix(vec3(1.0,0.92,0.75), uTint*0.4+0.6, 0.3)*core*2.4 + (uTint*0.6+vec3(0.4,0.3,0.15))*glow;
          gl_FragColor = vec4(c*vL*1.72,1.0); }`,
    });
    this.flames = new THREE.Points(g, m);
    this.flames.frustumCulled = false; this.flames.renderOrder = 6;
    this.group.add(this.flames);
    this.litArr = lit;
  }

  _lights() {
    this.candleLight = new THREE.PointLight(0xffa860, 0, 60, 1.6);
    this.candleLight.position.set(0, 14, 0);
    this.group.add(this.candleLight);
    this.crownLight = new THREE.PointLight(0xffd08a, 50, 30, 1.8);
    this.crownLight.position.set(0, this.crownTop - 3, 0);
    this.group.add(this.crownLight);
    // warm key lights washing the cake
    const mk = (x, z) => {
      const s = new THREE.SpotLight(0xffc086, 3050, 76, 0.4, 0.64, 1.8);
      s.position.set(x, 30, z); s.target.position.set(0, 9, 0);
      this.group.add(s, s.target); return s;
    };
    this.spots = [mk(-26, 34), mk(28, 30), mk(0, -40)];
    this.spots[0].userData.priority = -14;
    this.spots[2].intensity = 2200; this.spots[2].color.set(0xd8b8ff);
    this.baseSpot = this.spots.map(s => s.intensity);
  }

  _knife() {
    const M = materials();
    const g = new THREE.Group();
    const blade = new THREE.Shape();
    blade.moveTo(0, 0); blade.lineTo(9, 0); blade.quadraticCurveTo(10.5, 0.6, 9.6, 1.6); blade.lineTo(0, 1.6); blade.lineTo(0, 0);
    const bg = new THREE.ExtrudeGeometry(blade, { depth: 0.08, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04 });
    g.add(mesh(bg, M.silver, 0, 0, -0.04));
    g.add(mesh(new THREE.BoxGeometry(3.4, 0.7, 0.4), M.gold, -1.8, 0.8, 0));
    g.add(mesh(new THREE.SphereGeometry(0.45, 16, 12), M.gold, -3.6, 0.8, 0));
    const rib = new THREE.TorusGeometry(0.4, 0.12, 8, 20); g.add(mesh(rib, M.ribbonPink, -0.3, 0.8, 0.3));
    g.rotation.z = -Math.PI / 2; // blade pointing down
    g.visible = false;
    this.knife = g;
    this.group.add(g);
  }

  async setTexts(cfg) {
    const text = cfg.cakeText || '生日快乐';
    await ensureFont(text + cfg.name + (cfg.cakeSubText || ''));
    const M = materials();
    const make = (key, str, tier, yOff, arc, font, weight, color, height, size = 300) => {
      const prev = this.textMeshes[key];
      if (prev) {
        this.group.remove(prev); prev.geometry.dispose(); prev.material.map?.dispose(); prev.material.dispose();
        delete this.textMeshes[key];
      }
      if (!str) return;
      const T = TIERS[tier], y0 = this.tierTop[tier] - T.h;
      const t = canvasTexture(2048, 420, (g, w, h) => {
        g.textAlign = 'center'; g.textBaseline = 'middle';
        let s = size; g.font = `${weight} ${s}px ${font}`;
        while (g.measureText(str).width > w * 0.92 && s > 40) { s -= 10; g.font = `${weight} ${s}px ${font}`; }
        g.shadowColor = 'rgba(86,31,42,0.85)'; g.shadowBlur = 12; g.shadowOffsetY = 8;
        const gr = g.createLinearGradient(0, h * 0.2, 0, h * 0.8);
        gr.addColorStop(0, '#fff4cf'); gr.addColorStop(0.38, color); gr.addColorStop(0.64, '#af5a19'); gr.addColorStop(1, '#ffce69');
        g.lineJoin = 'round'; g.lineWidth = 12; g.strokeStyle = '#93421e'; g.strokeText(str, w / 2, h / 2);
        g.fillStyle = gr; g.fillText(str, w / 2, h / 2);
        g.shadowBlur = 0; g.shadowOffsetY = 0; g.lineWidth = 2; g.strokeStyle = 'rgba(255,250,230,0.72)'; g.strokeText(str, w / 2, h / 2);
      });
      const mat = new THREE.MeshPhysicalMaterial({ map: t, transparent: true, alphaTest: 0.05, metalness: 0.6, roughness: 0.3, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
      const geo = new THREE.CylinderGeometry(T.r + 0.09, T.r + 0.09, height, 64, 1, true, -arc / 2, arc);
      const m = new THREE.Mesh(geo, mat);
      m.position.y = y0 + yOff; m.renderOrder = 2;
      this.group.add(m);
      this.textMeshes[key] = m;
    };
    make('main', text, 1, 2.1, 1.25, FONT_CALLI, 400, '#f3c56d', 2.6, 330);
    make('back', text, 1, 2.1, 1.25, FONT_CALLI, 400, '#f3c56d', 2.6, 330);
    if (this.textMeshes.back) this.textMeshes.back.rotation.y = Math.PI;
    make('sub', cfg.cakeSubText || 'Happy Birthday', 2, 1.95, 1.6, FONT_LATIN, 700, '#f0c57a', 1.6, 260);
    make('name', cfg.name, 3, 1.7, Math.min(2.6, 0.75 + cfg.name.length * 0.3), FONT_SERIF, 900, '#f6cf86', 1.5, 280);
    make('age', cfg.age ? String(cfg.age) : '', 4, 1.35, 1.2, FONT_LATIN, 700, '#ffe1a0', 1.6, 330);
    if (this.textMeshes.age) this.textMeshes.age.rotation.y = 0;
  }

  setLit(idx, v) {
    this.previewEnded=true;this.litArr[idx]=v;
    this.flames.geometry.attributes.lit.needsUpdate=true;
    this.wicks.image.data[idx]=Math.round(255*v);this.wicks.needsUpdate=true;
  }
  get litCount() { let n = 0; for (const v of this.litArr) if (v > 0.5) n++; return n; }

  async lightCandles(audio) {
    const order = this.candles.map((c, i) => i).sort((a, b) => this.candles[b].tier - this.candles[a].tier || Math.atan2(this.candles[a].pos.x, this.candles[a].pos.z) - Math.atan2(this.candles[b].pos.x, this.candles[b].pos.z));
    let k = 0;
    for (const i of order) {
      if (this.litArr[i] > 0.5) continue;
      this.setLit(i, 1);
      this.ctx.magic.burst(this.candles[i].pos, 6, { speed: 1.5, color: [1, 0.75, 0.35], life: 0.7, size: 0.12, grav: -0.1 });
      if (k++ % 4 === 0) { audio?.sfx('light', { pitch: 1 + (k % 12) * 0.03 }); await sleep(55); }
    }
  }
  async blowOut(audio) {
    const order = this.candles.map((c, i) => i).sort((a, b) => this.candles[b].tier - this.candles[a].tier);
    audio?.sfx('blow');
    let k = 0;
    for (const i of order) {
      if (this.litArr[i] < 0.5) continue;
      this.setLit(i, 0);
      const p = this.candles[i].pos;
      for (let s = 0; s < 5; s++) this.ctx.magic.spawn(p.x, p.y + 0.1, p.z, rr(-0.2, 0.2), rr(0.4, 0.9), rr(-0.2, 0.2), 0.25, 0.23, 0.22, rr(1.2, 2.2), 0.22, 0.6, -0.05, 0, 0);
      if (k++ % 6 === 0) await sleep(30);
    }
  }
  async cut(audio) {
    if (this.cutDone) return;
    const r0 = TIERS[0].r, y0 = BASE_Y, h = TIERS[0].h;
    this.knife.visible = true;
    for (const a of [-WEDGE / 2, WEDGE / 2]) {
      // align the blade with the cut plane (radial)
      this.knife.rotation.set(0, a - Math.PI / 2, -Math.PI / 2);
      const dir = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
      const start = dir.clone().multiplyScalar(r0 * 0.86).setY(y0 + 14.5);
      const end = dir.clone().multiplyScalar(r0 * 0.86).setY(y0 + 9.1);
      await this._tween(0.9, t => this.knife.position.lerpVectors(start, end, easeInOutCubic(t)));
      audio?.sfx('cut');
      this.ctx.magic.burst(end.clone().setY(y0 + h + 0.2), 40, { speed: 4, color: [[1, 0.85, 0.5], [1, 0.7, 0.8]], life: 1.2, size: 0.2 });
      await this._tween(0.6, t => this.knife.position.lerpVectors(end, start, easeInOutCubic(t)));
    }
    this.knife.visible = false;
    audio?.sfx('magic');
    await this._tween(2.2, t => { this.wedge.position.z = easeInOutCubic(t) * 3.2; this._syncWedgeFlames(); });
    this.cutDone = true;
    if (this.sliceCollider) this.sliceCollider.on = true;
    this.ctx.magic.burst(new THREE.Vector3(0, y0 + h + 1, 12), 160, { speed: 8, color: [[1, 0.85, 0.45], [1, 0.6, 0.8], [1, 1, 1]], life: 2, size: 0.25, up: 3 });
  }
  resetCut() {
    this.wedge.position.z = 0; this.cutDone = false; this._syncWedgeFlames();
    if (this.sliceCollider) this.sliceCollider.on = false;
  }
  _syncWedgeFlames() {
    const pos = this.flames.geometry.attributes.position;
    this.candles.forEach((c, i) => { if (c.wedge) pos.setZ(i, c.pos.z + this.wedge.position.z); });
    pos.needsUpdate = true;
  }
  _tween(dur, f) {
    return new Promise(res => {
      const t0 = performance.now();
      const step = () => { const t = Math.min(1, (performance.now() - t0) / (dur * 1000)); f(t); t < 1 ? requestAnimationFrame(step) : res(); };
      step();
    });
  }
  update(dt, t, scale) {
    // Keep full-detail frosting for close views, zoom lenses and photos. Hysteresis prevents flicker.
    const cam = this.ctx.camera;
    const distance = cam.position.length() * Math.tan(cam.fov*Math.PI/360) / .67;
    const far = !this.ctx.photoMode?.active && distance > (this.far ? 39 : 44);
    if (far !== this.far) {
      this.far = far;
      for (const o of this.detailMeshes) o.part.geometry = far ? o.far : o.near;
    }
    this.flameU.uTime.value = t; this.flameU.uScale.value = scale;
    // The welcome flames never count as candles lit by the guest.
    if(this.ctx.ceremony?.running)this.previewEnded=true;
    this.flameU.uFestival.value=this.previewEnded?0:.87;
    const lc = this.litCount;
    this.candleLight.intensity = lc ? (lc / Math.max(1, this.candles.length) * 90) * (0.9 + 0.1 * Math.sin(t * 13) * Math.sin(t * 7.3)) : 0;
    this.candleMat.emissiveIntensity = lc ? 0.08 : this.previewEnded?0:.074;
    if(!this.previewEnded)this.candleLight.intensity=43+Math.sin(t*4.2)*2;
    this.topStar.rotation.y = t * 0.6;
    this.halo.rotation.z = t * 0.2; this.halo.position.y = 2.5 + Math.sin(t * 0.8) * 0.4;
    this.orbit.rotation.y = t * 0.05;
    if (this.ribbon) { this.ribbon.rotation.y = -t * 0.04; this.lightRing.position.y = this.tierTop[4] + 9.5 + Math.sin(t * 0.6) * 0.6; this.lightRing.scale.setScalar(1 + Math.sin(t * 0.9) * 0.04); }
  }
}
