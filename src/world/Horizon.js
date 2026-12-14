// Phase 4 — the distant world, rebuilt as a composed, layered landscape:
//   · three mountain ridgelines with aerial perspective, moonlit rims, snow and distant waterfalls
//   · a forest of shaped pines and pink/lavender blossom trees (instead of flat dark cones)
//   · a fairy-tale palace skyline in pearl & champagne with uplit façades, warm windows, bulb-lit rooflines
//     and gold crowns; glowing distant city districts; a far Ferris wheel; crown towers; an observatory;
//     an illuminated viaduct. Everything is merged/instanced into a handful of draw calls, unlit-cheap,
//     and never casts shadows.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hillHeight } from './zones.js';
import { canvasTexture, mulberry32, TAU, clamp } from '../utils/util.js';
import { fbmFactory } from '../utils/textures.js';

const R = mulberry32(4242);
const rr = (a, b) => a + (b - a) * R();

// ---------------------------------------------------------------- helpers
/** geometry → world transform + per-vertex 'aH' (0 at the building's foot … 1 at its top) and 'aK' (part kind) */
function part(geo, m, base, height, kind = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.applyMatrix4(m);
  const p = g.attributes.position, n = p.count;
  const h = new Float32Array(n), k = new Float32Array(n).fill(kind);
  for (let i = 0; i < n; i++) h[i] = clamp((p.getY(i) - base) / height, 0, 1);
  g.setAttribute('aH', new THREE.BufferAttribute(h, 1));
  g.setAttribute('aK', new THREE.BufferAttribute(k, 1));
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'aH', 'aK'].includes(a)) g.deleteAttribute(a);
  return g;
}
const M4 = (x, y, z, ry = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(sx, sy, sz));

function windowTexture() {
  return canvasTexture(256, 256, (c, w, h) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
    const r = mulberry32(7);
    for (let y = 14; y < h - 8; y += 32) for (let x = 10; x < w - 8; x += 26) {
      if (r() < 0.22) continue;
      const warm = r() < 0.8;
      const gr = c.createLinearGradient(0, y, 0, y + 20);
      gr.addColorStop(0, warm ? '#ffe6b8' : '#ffd0e4'); gr.addColorStop(1, warm ? '#ffad66' : '#ff9cc4');
      c.fillStyle = gr; c.beginPath(); c.moveTo(x, y + 20); c.lineTo(x, y + 7); c.quadraticCurveTo(x + 5, y, x + 10, y + 7); c.lineTo(x + 10, y + 20); c.fill();
    }
  }, { repeat: [1, 1] });
}

/** Lit architecture: pearl walls lit by the sky, warm champagne uplight fading upward, emissive windows on
 *  walls (aK 0), gold-trimmed violet roofs (aK 1), glowing gold crowns/finials (aK 2). */
function archMaterial(winTex) {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveMap: winTex });
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aH; attribute float aK; varying float vH; varying float vK;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = aH; vK = aK;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH; varying float vK;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 wall = mix(vec3(0.21,0.14,0.31), vec3(0.45,0.39,0.63), vH);
        vec3 roof = vec3(0.30,0.26,0.56);
        diffuseColor.rgb = vK < 0.5 ? wall : vK < 1.5 ? roof : vec3(1.0,0.85,0.5);`)
      .replace('#include <emissivemap_fragment>', `
        vec3 win = texture2D(emissiveMap, vEmissiveMapUv).rgb;
        float up = pow(1.0 - vH, 2.2);
        totalEmissiveRadiance = vK < 0.5 ? win * vec3(4.0,2.45,1.18) + vec3(1.0,0.42,0.22) * up * 0.22
                              : vK < 1.5 ? vec3(0.18,0.12,0.30) * 0.4 + vec3(1.0,0.75,0.4) * smoothstep(0.96,1.0,vH) * 0.0
                              : vec3(1.0,0.78,0.42) * 2.6;`);
  };
  m.customProgramCacheKey = () => 'arch-v1';
  return m;
}

// ---------------------------------------------------------------- horizon
export class Horizon {
  constructor(ctx) {
    this.ctx = ctx;
    this.group = new THREE.Group(); this.group.name = 'horizon';
    ctx.scene.add(this.group);
    this.u = { uHor: { value: new THREE.Color() }, uFog: { value: new THREE.Color() }, uMoon: { value: new THREE.Vector3() }, uTime: { value: 0 } };
    this.bulbs = []; this.bulbCol = [];
    this._mountains();
    this._forest();
    this.winTex = windowTexture();
    this.arch = archMaterial(this.winTex);
    this.parts = [];
    this._palaces();
    this._city();
    this._landmarks();
    this.group.add(new THREE.Mesh(mergeGeometries(this.parts), this.arch));
    this._bulbPoints();
  }

  // -------------------------------------------------------------- mountains
  _mountains() {
    const f = fbmFactory(31, 8);
    const layers = [
      { r: 608, lo: 56, hi: 158, seed: 0, tint: 0 },
      { r: 770, lo: 94, hi: 235, seed: 3, tint: 0.45 },
      { r: 962, lo: 110, hi: 348, seed: 7, tint: 0.8 },
    ];
    this.mtnMat = new THREE.ShaderMaterial({
      uniforms: { ...this.u, uLayer: { value: 0 } }, side: THREE.BackSide, transparent: false, depthWrite: true, fog: false,
      vertexShader: `attribute float aTop; varying float vTop; varying vec3 vW; varying float vY;
        void main(){ vTop = aTop; vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; vY = position.y; gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `uniform vec3 uHor,uFog,uMoon; uniform float uLayer,uTime; varying float vTop; varying vec3 vW; varying float vY;
        float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        void main(){
          float a = atan(vW.z, vW.x);
          float rock = n(vec2(a*180.0, vY*0.08))*0.6 + n(vec2(a*600.0, vY*0.3))*0.4;
          float topK = smoothstep(0.0, 1.0, vTop);
          // aerial perspective: farther ridges dissolve into the horizon glow, lower parts more than peaks
          float haze = clamp(0.16 + uLayer*0.30 + (1.0-topK)*0.14, 0.0, 0.85);
          vec3 nrm=normalize(cross(dFdx(vW),dFdy(vW)));
          float moon=clamp(dot(nrm,uMoon),0.,1.);
          float rim=clamp(dot(nrm,normalize(vec3(-.76,.16,-.6))),0.,1.);
          float fissure=n(vec2(a*235.+vY*.064,vY*.042));
          float ice=smoothstep(135.,210.,vY+36.*(rock-.6))*smoothstep(.35,.93,nrm.y+rock*.45);
          vec3 alpine=mix(vec3(.012,.019,.059),vec3(.27,.33,.55),ice);
          alpine*=.36+moon*(1.+.87*fissure);
          alpine+=vec3(.16,.072,.11)*rim*rim*topK*rock;
          vec3 col = mix(alpine, mix(uFog, uHor, 0.66), haze*(1.-.41*ice));
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.mountains = [];
    layers.forEach((L, li) => {
      const seg = 1152, g = new THREE.CylinderGeometry(L.r, L.r, 1, seg, 14, true);
      const p = g.attributes.position, top = new Float32Array(p.count);
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i), y = p.getY(i) + 0.5;     // 0..1 up the strip
        const a = Math.atan2(z,x), u=x/L.r, v=z/L.r;
        const noise=(k,t=0)=>f(u*k+L.seed*23+t,v*k+17+L.seed,4);
        const peak= L.lo+(L.hi-L.lo)*(.36*noise(6)+.34*noise(20)+.17*noise(49)+.13*noise(112));
        const saddle=.79+.28*Math.sin(a*5+L.seed)*Math.sin(a*3-L.seed)+.13*Math.cos(17*a+li);
        const ridge=1.-Math.abs(noise(19,y*1.6)*2.-1.);
        const r=L.r-104*(1-y)+ridge*49+noise(58,y*2.7)*14;
        p.setXYZ(i,u*r,-24+y*(24+peak*saddle)+14*y*(noise(88,y*1.15)-.5),v*r);
        top[i]=y;
      }
      g.setAttribute('aTop', new THREE.BufferAttribute(top, 1));
      const mat = this.mtnMat.clone(); mat.uniforms = { ...this.u, uLayer: { value: L.tint } };
      const m = new THREE.Mesh(g, mat); m.renderOrder = -1 - li; m.frustumCulled = false;
      this.group.add(m); this.mountains.push(m);
    });
    this.ctx.mountains = this.mountains[0];
    // distant waterfalls on the first ridge: moonlit ribbons with drifting streaks and a mist glow at the foot
    const wf = new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `uniform float uTime; varying vec2 vUv;
        float h(float x){ return fract(sin(x*91.7)*4375.5); }
        void main(){ float x = vUv.x; float edge = smoothstep(0.0,0.25,x)*smoothstep(1.0,0.75,x);
          float s = 0.0; for(int i=0;i<3;i++){ float fi=float(i); float col = floor(x*14.0+fi*3.3); s += smoothstep(0.55,1.0, fract(vUv.y*3.0*(1.0+h(col)*0.6) + uTime*(0.5+h(col+fi)*0.4))) ; }
          float a = edge * (0.25 + s*0.22) * smoothstep(0.0,0.12,vUv.y);
          gl_FragColor = vec4(vec3(0.75,0.82,1.0)*a, a); }`,
    });
    for (const a of [-2.55, -1.05, 0.55, 2.0, 2.9]) {
      const r = 600, x = Math.cos(a) * r, z = Math.sin(a) * r;
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(9, 70), wf);
      pl.position.set(x, 55, z); pl.lookAt(0, 55, 0); this.group.add(pl);
      const mist = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex ??= this._glowTex(), color: 0xb8c8ff, transparent: true, opacity: 0.38, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      mist.position.set(x * 0.985, 22, z * 0.985); mist.scale.set(40, 22, 1); this.group.add(mist);
    }
  }

  // -------------------------------------------------------------- forest
  _forest() {
    // Crossed foliage cards preserve the branching silhouette instead of tessellating every leaf.
    const rnd = mulberry32(1807);
    const atlas=canvasTexture(2048,1024,(c,w,h)=>{
      for(let j=0;j<6;j++){
        c.save(); c.translate(170+j*341,1014);
        c.fillStyle='#39253e'; c.fillRect(-6,-815,12,815);
        if(j<3){
          for(let k=0;k<95;k++){
            const f=k/95, y=230+f*740, width=(1-f)*129+11;
            const shade=Math.floor(38+f*54+rnd()*16);
            c.fillStyle='rgb(17,'+shade+','+(shade+10)+')';
            for(const side of [-1,1]){
              const end=side*width*(.7+rnd()*.48);
              c.beginPath();c.moveTo(-side*14,-y-56);
              for(let i=0;i<12;i++) c.lineTo(end*i/11,-y+i*5-rnd()*43);
              c.lineTo(end*1.12,-y+45);
              for(let i=11;i>=0;i--)c.lineTo(end*i/11,-y+32+i*3+rnd()*46);
              c.fill();
            }
          }
        } else {
          for(let i=0;i<39;i++){
            const a=i*2.4,x=110*Math.sin(a)*(1-i*.011),y=-525-10*i;
            c.strokeStyle='#382438';c.lineWidth=6*(1-.018*i);
            c.beginPath();c.moveTo(0,y*.52);c.quadraticCurveTo(x*.72,y*.74,x,y);c.stroke();
            for(let n=0;n<117;n++){
              const d=rnd()*52,b=n*2.4;
              c.fillStyle=j===5?(n%3?'#653461':'#bf5487'):(n%3?'#174b50':'#2c6b55');
              c.beginPath();c.ellipse(x+d*Math.cos(b),y+d*Math.sin(b),3+rnd()*7,6+rnd()*10,b,0,TAU);c.fill();
            }
          }
          for(let i=0;i<820;i++){
            const a=rnd()*TAU, r=Math.sqrt(rnd()), x=116*Math.cos(a)*r, y=-630+265*Math.sin(a)*r;
            const lit=(1-r)*.24+(1-y/(-630))*(-.6)+rnd()*.3;
            c.fillStyle=j===5 ? (lit>.34?'#ef93bd':lit>.1?'#ba638d':'#713573') :
              (lit>.34?'#56a68c':lit>.1?'#216758':'#103f43');
            c.beginPath();c.ellipse(x,y,9+rnd()*21,17+rnd()*47,0,0,TAU);c.fill();
            for(let n=0;n<4;n++){
              const b=i*3.9+n*1.6;
              c.beginPath();c.ellipse(x+19*Math.sin(b),y-37*Math.cos(b),5,13,b,0,TAU);c.fill();
            }
          }
        }
        c.restore();
      }
    },{aniso:4});
    const mat=new THREE.MeshBasicMaterial({map:atlas, side:THREE.DoubleSide, alphaTest:.37, fog:true});
    for(let j=0;j<6;j++){
      const halves=[0,Math.PI/2].map(a=>{
        const g=new THREE.PlaneGeometry(j<3?.52:.85,1).translate(0,.5,0).rotateY(a);
        const uv=g.attributes.uv;
        for(let i=0;i<4;i++) uv.setX(i,(j+.014+.97*uv.getX(i))/6);
        return g;
      });
      const n=j<3?1060:690;
      const trees=new THREE.InstancedMesh(mergeGeometries(halves),mat,n);
      trees.name='forest-canopy';
      for(let i=0;i<n;i++){
        const a=rnd()*TAU, r=334+Math.pow(rnd(),1.2)*192;
        const height=(6+rnd()*14)*(j<3?1.08:.74)*(1+.34*Math.sin(14*a+1));
        const x=Math.cos(a)*r,z=Math.sin(a)*r;
        trees.setMatrixAt(i,M4(x,hillHeight(x,z)-.8,z,a+rnd(),height*(.8+.4*rnd()),height,height));
        const c=.3+rnd()*.66;
        trees.setColorAt(i,new THREE.Color(c*.76,c*.8,c));
      }
      this.group.add(trees);
      // Deep clumps set back from the playable hills and train route.
      const cluster=new THREE.InstancedMesh(trees.geometry,mat,264);
      let index=0;
      for(let i=0;i<530&&index<264;i++){
        const a=rnd()*TAU,r=261+66*rnd()+12*Math.sin(11*a),x=r*Math.cos(a),z=r*Math.sin(a);
        if((x>192&&z>-141&&z<107)||(z< -192&&Math.abs(x)<81)||Math.hypot(x+212,z-118)<79)continue;
        const h=(3+rnd()*10)*(j<3?1.18:.82),v=.44+.31*rnd();
        cluster.setMatrixAt(index,M4(x,hillHeight(x,z)-.38,z,a+rnd(),h,h,h));
        cluster.setColorAt(index,new THREE.Color(v*.76,v,v*1.23));index++;
      }
      cluster.count=index;cluster.name='forest-hills';this.group.add(cluster);
    }
  }

  // -------------------------------------------------------------- palaces
  _tower(x, z, base, r, h, roofH, P, s = 1) {
    const total = h + roofH;
    P.push(part(new THREE.CylinderGeometry(r, r * 1.06, h, 20, 1, false), M4(x, base + h / 2, z), base, total, 0));
    // cornice ring and crenellated crown
    P.push(part(new THREE.CylinderGeometry(r * 1.14, r * 1.14, 0.9 * s, 20), M4(x, base + h, z), base, total, 1));
    P.push(part(new THREE.ConeGeometry(r * 1.22, roofH, 20), M4(x, base + h + roofH / 2 + 0.45 * s, z), base, total, 1));
    P.push(part(new THREE.TorusGeometry(r * 1.16, 0.18 * s, 6, 24).rotateX(Math.PI / 2), M4(x, base + h + 0.5 * s, z), base, total, 2));
    P.push(part(new THREE.SphereGeometry(0.55 * s, 10, 8), M4(x, base + h + roofH + 0.7 * s, z), base, total, 2));
    P.push(part(new THREE.CylinderGeometry(0.06 * s, 0.06 * s, 3 * s, 6), M4(x, base + h + roofH + 2 * s, z), base, total, 2));
    // roofline bulbs: a ring at the cornice and lines up the cone
    for (let k = 0; k < 18; k++) { const a = k / 18 * TAU; this._bulb(x + Math.cos(a) * r * 1.16, base + h + 0.9 * s, z + Math.sin(a) * r * 1.16, 0); }
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; for (let j = 1; j < 6; j++) { const t = j / 6; this._bulb(x + Math.cos(a) * r * 1.22 * (1 - t), base + h + 0.45 * s + roofH * t, z + Math.sin(a) * r * 1.22 * (1 - t), 0); } }
  }
  _bulb(x, y, z, kind) { this.bulbs.push(x, y, z); const c = kind === 1 ? [1.0, 0.62, 0.85] : kind === 2 ? [0.85, 0.75, 1.0] : [1.0, 0.82, 0.52]; this.bulbCol.push(...c); }
  _palace(cx, cz, face, s, variant) {
    const base = hillHeight(cx, cz) - 3, P = this.parts;
    const L = (ox, oz) => [cx + (Math.cos(face) * ox + Math.sin(face) * oz) * s, cz + (-Math.sin(face) * ox + Math.cos(face) * oz) * s];
    const H = 64 * s;
    // main hall with a mansard roof and central dome
    const hall = new THREE.BoxGeometry(44 * s, 18 * s, 14 * s);
    { const uv = hall.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 7, uv.getY(i) * 2); }
    P.push(part(hall, M4(cx, base + 9 * s, cz, face), base, H, 0));
    const mans = new THREE.CylinderGeometry(0.72, 1, 1, 4, 1); mans.rotateY(Math.PI / 4);
    P.push(part(mans, M4(cx, base + 18 * s + 2.5 * s, cz, face, 31 * s, 5 * s, 10 * s), base, H, 1));
    P.push(part(new THREE.SphereGeometry(7 * s, 24, 12, 0, TAU, 0, Math.PI / 2), M4(cx, base + 22 * s, cz, 0, 1, 1.25), base, H, 1));
    P.push(part(new THREE.CylinderGeometry(6.6 * s, 7 * s, 4 * s, 24), M4(cx, base + 20.5 * s, cz), base, H, 0));
    P.push(part(new THREE.SphereGeometry(0.9 * s, 12, 8), M4(cx, base + 31.5 * s, cz), base, H, 2));
    for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; this._bulb(cx + Math.cos(a) * 7.1 * s, base + 22.3 * s, cz + Math.sin(a) * 7.1 * s, 1); }
    // façade roofline bulbs
    for (let k = 0; k <= 30; k++) { const [x, z] = L(-22 + k * 44 / 30, -7.2); this._bulb(x, base + 18.2 * s, z, 0); const [x2, z2] = L(-22 + k * 44 / 30, 7.2); this._bulb(x2, base + 18.2 * s, z2, 0); }
    // towers: a tall central keep behind, flanking towers, corner turrets
    const tw = variant % 2
      ? [[0, -12, 6, 44, 18], [-20, 2, 4.5, 30, 12], [20, 2, 4.5, 30, 12], [-28, 8, 3.2, 22, 9], [28, 8, 3.2, 22, 9], [-10, -10, 3.4, 34, 11], [10, -10, 3.4, 34, 11]]
      : [[0, -10, 5.2, 50, 20], [-17, -4, 4.0, 36, 13], [17, -4, 4.0, 36, 13], [-26, 6, 3.6, 24, 10], [26, 6, 3.6, 24, 10]];
    for (const [ox, oz, r, h, rh] of tw) { const [x, z] = L(ox, oz); this._tower(x, z, base, r * s, h * s, rh * s, P, s); }
    // grand stair of light and a forecourt glow
    const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex ??= this._glowTex(), color: 0xffb88a, transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending, fog: true }));
    const [gx, gz] = L(0, 14); g.position.set(gx, base + 14 * s, gz); g.scale.set(110 * s, 60 * s, 1); this.group.add(g);
  }
  _glowTex() { return canvasTexture(128, 128, (c, w) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); }); }
  _palaces() {
    // one palace roughly every 36°, alternating designs and distances so the skyline reads as layered
    const list = [];
    for (let i = 0; i < 10; i++) list.push([i / 10 * TAU + rr(-0.12, 0.12), i % 2 ? 505 : 470, i % 3 === 0 ? 1.45 : 1.15, i]);
    for (const [a, d, s, v] of list) { const x = Math.sin(a) * d, z = -Math.cos(a) * d; this._palace(x, z, Math.atan2(-x, -z), s, v); }
    this.palaceAngles = list.map(l => l[0]);
  }
  // -------------------------------------------------------------- city districts between the palaces
  _city() {
    const P = this.parts;
    for (let i = 0; i < 520; i++) {
      const a = R() * TAU, d = 440 + R() * 110;
      if (this.palaceAngles.some(pa => Math.abs(Math.atan2(Math.sin(a - pa), Math.cos(a - pa))) < 0.055)) continue;
      const x = Math.sin(a) * d, z = -Math.cos(a) * d, base = hillHeight(x, z) - 2;
      const w = rr(5, 10), h = rr(8, 22) * (R() < 0.1 ? 1.8 : 1), dd = rr(5, 9), yaw = Math.atan2(-x, -z) + rr(-0.3, 0.3);
      const b = new THREE.BoxGeometry(w, h, dd);
      const uv = b.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * w / 9 + R() * 0, uv.getY(k) * h / 9);
      P.push(part(b, M4(x, base + h / 2, z, yaw), base, h + 6, 0));
      const roof = new THREE.ConeGeometry(Math.max(w, dd) * 0.72, rr(3, 6), 4); roof.rotateY(Math.PI / 4);
      P.push(part(roof, M4(x, base + h + 2, z, yaw, 1, 1, dd / w), base, h + 6, 1));
      if (R() < 0.35) this._bulb(x, base + h + 4.5, z, R() < 0.5 ? 1 : 0);
    }
  }
  // -------------------------------------------------------------- landmark silhouettes
  _landmarks() {
    const P = this.parts;
    // crown towers: slender, very tall, a glowing crown at the top
    for (const a of [0.62, 2.55, -1.95, -0.3 + Math.PI]) {
      const d = 525, x = Math.sin(a) * d, z = -Math.cos(a) * d, base = hillHeight(x, z) - 2, H = 95;
      P.push(part(new THREE.CylinderGeometry(2.2, 4.5, H, 16), M4(x, base + H / 2, z), base, H + 14, 0));
      for (let k = 0; k < 8; k++) { const ca = k / 8 * TAU; P.push(part(new THREE.ConeGeometry(0.9, 6, 8), M4(x + Math.cos(ca) * 4, base + H + 3, z + Math.sin(ca) * 4), base, H + 14, 2)); }
      P.push(part(new THREE.TorusGeometry(4.2, 0.5, 8, 32).rotateX(Math.PI / 2), M4(x, base + H, z), base, H + 14, 2));
      for (let k = 0; k < 40; k++) this._bulb(x + Math.cos(k * 0.6) * 2.6, base + k / 40 * H, z + Math.sin(k * 0.6) * 2.6, 2);
    }
    // a far Ferris wheel (rotating ring of lights)
    const fa = 2.2 + Math.PI / 2, fd = 560, fx = Math.sin(fa) * fd, fz = -Math.cos(fa) * fd, fb = hillHeight(fx, fz) - 2;
    this.wheel = new THREE.Group(); this.wheel.position.set(fx, fb + 52, fz); this.wheel.lookAt(0, fb + 52, 0); this.group.add(this.wheel);
    const wp = [], wc = [];
    for (let k = 0; k < 160; k++) { const a = k / 160 * TAU; wp.push(Math.cos(a) * 44, Math.sin(a) * 44, 0); const c = new THREE.Color().setHSL((k / 160 + 0.85) % 1, 0.6, 0.72); wc.push(c.r * 2, c.g * 2, c.b * 2); }
    for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; for (let j = 1; j < 10; j++) { wp.push(Math.cos(a) * 44 * j / 10, Math.sin(a) * 44 * j / 10, 0); wc.push(2, 1.6, 1.0); } }
    this.wheel.add(this._points(wp, wc, 3.2));
    P.push(part(new THREE.CylinderGeometry(1.2, 2.5, 54, 8), M4(fx, fb + 25, fz), fb, 60, 1));
    // a celestial observatory dome on a hill
    { const a = -0.62 + Math.PI, d = 515, x = Math.sin(a) * d, z = -Math.cos(a) * d, base = hillHeight(x, z) - 2;
      P.push(part(new THREE.CylinderGeometry(16, 18, 18, 28), M4(x, base + 9, z), base, 40, 0));
      P.push(part(new THREE.SphereGeometry(16, 28, 14, 0, TAU, 0, Math.PI / 2), M4(x, base + 18, z), base, 40, 1));
      P.push(part(new THREE.CylinderGeometry(1.6, 2.4, 22, 10).rotateZ(0.8), M4(x, base + 30, z), base, 40, 2));
      for (let k = 0; k < 30; k++) { const ca = k / 30 * TAU; this._bulb(x + Math.cos(ca) * 16.2, base + 18.3, z + Math.sin(ca) * 16.2, 2); } }
    // an illuminated viaduct of arches crossing a valley
    { const a0 = 1.45, a1 = 1.85, d = 545;
      for (let k = 0; k <= 14; k++) { const a = a0 + (a1 - a0) * k / 14, x = Math.sin(a) * d, z = -Math.cos(a) * d, base = hillHeight(x, z) - 6;
        P.push(part(new THREE.BoxGeometry(4, 40, 6), M4(x, base + 20, z, Math.atan2(-x, -z)), base, 46, 0));
        for (let j = 0; j < 4; j++) this._bulb(x + Math.cos(a) * 0, base + 41 + j * 0.01, z, 0);
        if (k < 14) { const a2 = a + (a1 - a0) / 14 / 2, x2 = Math.sin(a2) * d, z2 = -Math.cos(a2) * d; this._bulb(x2, base + 34, z2, 0); this._bulb(x2, base + 41, z2, 0); } } }
  }
  _points(pos, col, size) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const m = new THREE.ShaderMaterial({
      uniforms: { uTime: this.u.uTime, uSize: { value: size }, uPR: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: `attribute vec3 color; uniform float uTime,uSize,uPR; varying vec3 vC; varying float vA;
        void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); gl_Position = projectionMatrix*mv;
          float tw = 0.75 + 0.25*sin(uTime*2.0 + position.x*0.37 + position.y*0.21);
          vC = color*tw; float d = -mv.z; vA = clamp(1.4 - d/900.0, 0.35, 1.0);
          gl_PointSize = clamp(uSize * 420.0 / d, 1.4, 6.0) * uPR; }`,
      fragmentShader: `varying vec3 vC; varying float vA; void main(){ float d = length(gl_PointCoord-0.5); float a = exp(-d*d*16.0); gl_FragColor = vec4(vC*a*vA, 1.0); }`,
    });
    this.pointMats = (this.pointMats || []).concat(m);
    const p = new THREE.Points(g, m); p.frustumCulled = false; return p;
  }
  _bulbPoints() { this.group.add(this._points(this.bulbs, this.bulbCol, 1.6)); }

  update(dt, t) {
    const sky = this.ctx.sky?.cur;
    if (sky) { this.u.uHor.value.copy(sky.horizon); this.u.uFog.value.copy(sky.fog); }
    this.u.uMoon.value.copy(this.ctx.sky?.moonDir || this.u.uMoon.value);
    this.u.uTime.value = t;
    const pr = this.ctx.renderer.getPixelRatio();
    for (const m of this.pointMats) m.uniforms.uPR.value = pr;
    if (this.wheel) this.wheel.rotation.z = t * 0.04;
  }
}
