// Phase 4 — the celebration sky: an art-directed arrangement of floating decorations in three depth bands
// (a gold celestial crown of rings directly above the cake; a middle band of crystal stars, hearts, crowns,
// giant gift balloons and a glowing celestial flower around the plaza; a far band of ringed planets, a crescent
// moon sculpture, a floating castle isle and airships on slow orbits) plus slowly sweeping searchlights from
// the plaza, the palaces, the park and the entrance. All emissive / additive: no real-time lights, no shadows.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { textPlane } from './props.js';
import { hillHeight } from './zones.js';
import { mulberry32, TAU, FONT_CALLI } from '../utils/util.js';

const R = mulberry32(99);
const glowMat = (c, k = 2.2, rough = 0.25, metal = 0.6) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k, roughness: rough, metalness: metal });

function heartShape(s = 1) {
  const h = new THREE.Shape();
  h.moveTo(0, -1.2 * s); h.bezierCurveTo(-2.2 * s, 0.2 * s, -1.2 * s, 1.8 * s, 0, 0.8 * s); h.bezierCurveTo(1.2 * s, 1.8 * s, 2.2 * s, 0.2 * s, 0, -1.2 * s);
  return h;
}
function starShape(r0 = 1, r1 = 0.45) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i / 10 * TAU, r = i % 2 ? r1 : r0; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  return s;
}

export class Celestial {
  constructor(ctx) {
    this.ctx = ctx;
    this.group = new THREE.Group(); this.group.name = 'celestial';
    ctx.scene.add(this.group);
    this.spin = [];   // {obj, axis:'x'|'y'|'z', speed}
    this.bob = [];    // {obj, y0, amp, ph, sp}
    this.orbits = []; // {obj, r, y, sp, ph, cx, cz}
    this.gold = new THREE.MeshStandardMaterial({ color: 0xffd58a, emissive: 0xc8913a, emissiveIntensity: 0.9, metalness: 0.95, roughness: 0.22 });
    this._crownOfRings();
    this._stars();
    this._hearts();
    this._crowns();
    this._flower();
    this._planets();
    this._moonSculpture();
    this._castleIsle();
    this._airships();
    this._searchlights();
    this.setEnabled(ctx.atmo?.get('celestial') ?? true);
    ctx.atmo?.on((k, v) => { if (k === 'celestial') this.setEnabled(v); if (k === 'searchlights') this.beams.visible = v; });
    this.beams.visible = ctx.atmo?.get('searchlights') ?? true;
  }
  setEnabled(v) { this.deco.visible = v; }

  // ---------- a golden armillary crown floating high above the cake
  _crownOfRings() {
    this.deco = new THREE.Group(); this.group.add(this.deco);
    const g = new THREE.Group(); g.position.set(0, 128, 0); this.deco.add(g); this.ringCrown = g;
    const rings = [[62, .37, 0.18, 0.0], [52, .28, -0.32, 0.9], [72, .24, 0.42, 2.1]];
    rings.forEach(([r, t, tilt, rot], i) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, t, 8, 220), this.gold);
      const piv = new THREE.Group(); piv.rotation.set(Math.PI / 2 + tilt, rot, 0); piv.add(ring); g.add(piv);
      // a string of light jewels set into each ring
      const pts = [], cols = [];
      for (let k = 0; k < 120; k++) { const a = k / 120 * TAU; pts.push(Math.cos(a) * r, Math.sin(a) * r, 0); const pink = k % 4 === 0; cols.push(pink ? 1.6 : 1.8, pink ? 0.9 : 1.35, pink ? 1.3 : 0.8); }
      ring.add(this._points(pts, cols, 2.2));
      this.spin.push({ obj: ring, axis: 'z', speed: (i % 2 ? -1 : 1) * (0.012 + i * 0.006) });
    });
    // small orbiting worlds on the rings
    for (let i = 0; i < 5; i++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(2.2 + R() * 1.8, 24, 16), glowMat([0xffb3d1, 0xd9c2ff, 0xfff0c8, 0xa8d8ff, 0xffd0a0][i], 0.9, 0.5, 0.1));
      const piv = new THREE.Group(); piv.rotation.set(0.3 * (R() - 0.5), 0, 0.3 * (R() - 0.5)); piv.add(p); p.position.x = 62 + i * 6; g.add(piv);
      this.spin.push({ obj: piv, axis: 'y', speed: 0.02 + R() * 0.02 });
    }
  }
  // ---------- giant crystal stars at varied heights around the kingdom
  _stars() {
    const geo = new THREE.ExtrudeGeometry(starShape(1, 0.42), { depth: 0.35, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.14, bevelSegments: 3 }).center();
    const mat = new THREE.MeshStandardMaterial({ color: 0xfff6e2, emissive: 0xffd796, emissiveIntensity: 1.6, roughness: 0.12, metalness: 0.2 });
    const spots = [[-0.4, 150, 132, 6], [0.9, 175, 96, 9], [2.0, 160, 66, 6], [2.9, 190, 104, 10], [-1.5, 170, 88, 8], [-2.4, 140, 70, 6.5], [1.45, 210, 120, 11], [-0.95, 230, 132, 12]];
    for (const [a, d, y, s] of spots) {
      const m = new THREE.Mesh(geo, mat); m.scale.setScalar(s*.63); m.position.set(Math.sin(a) * d, y, -Math.cos(a) * d);
      this.deco.add(m); this.spin.push({ obj: m, axis: 'y', speed: 0.15 + R() * 0.15 }); this.bob.push({ obj: m, y0: y, amp: 2.5, ph: R() * TAU, sp: 0.25 });
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: this._glowTex(), color: 0xffd8a0, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      halo.scale.setScalar(s * 5); m.add(halo); halo.scale.divideScalar(s);
      halo.scale.setScalar(3.2);
    }
  }
  // ---------- romantic floating hearts drifting around the plaza
  _hearts() {
    const geo = new THREE.ExtrudeGeometry(heartShape(1), { depth: 0.5, bevelEnabled: true, bevelSize: 0.25, bevelThickness: 0.25, bevelSegments: 4 }).center();
    const mats = [glowMat(0xff8fb6, 1.3, 0.3, 0.2), glowMat(0xffc2d8, 1.1, 0.3, 0.2), glowMat(0xe0a8ff, 1.2, 0.3, 0.2)];
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU + R() * 0.3, d = 58 + R() * 40, y = 58 + R() * 34;
      const m = new THREE.Mesh(geo, mats[i % 3]); m.scale.setScalar(.92 + R() * 1.16); m.position.set(Math.sin(a) * d, y, Math.cos(a) * d);
      this.deco.add(m); this.bob.push({ obj: m, y0: y, amp: 3, ph: R() * TAU, sp: 0.3 + R() * 0.2 }); this.spin.push({ obj: m, axis: 'y', speed: 0.3 + R() * 0.2 });
    }
  }
  // ---------- illuminated birthday crowns
  _crowns() {
    const parts = [new THREE.CylinderGeometry(4, 4, 2.6, 40, 1, true)];
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; const sp = new THREE.ConeGeometry(0.8, 3.4, 8); sp.translate(Math.cos(a) * 4, 2.9, Math.sin(a) * 4); parts.push(sp); const b = new THREE.SphereGeometry(0.45, 10, 8); b.translate(Math.cos(a) * 4, 4.8, Math.sin(a) * 4); parts.push(b); }
    parts.push(new THREE.TorusGeometry(4.05, 0.3, 8, 48).rotateX(Math.PI / 2));
    const geo = mergeGeometries(parts.map(p => p.toNonIndexed()));
    for (const [x, y, z] of [[-150, 96, -120], [160, 104, 120], [-40, 118, -190]]) {
      const c = new THREE.Mesh(geo, this.gold); c.position.set(x, y, z); c.scale.setScalar(2.4);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(1.4, 0), glowMat(0xff6fa8, 2.5, 0.1, 0.2)); gem.position.y = 1.3; c.add(gem);
      this.deco.add(c); this.spin.push({ obj: c, axis: 'y', speed: 0.08 }); this.bob.push({ obj: c, y0: y, amp: 3, ph: R() * TAU, sp: 0.2 });
    }
  }
  // ---------- a glowing celestial flower (petals of light) above the garden
  _flower() {
    const g = new THREE.Group(); g.position.set(-128, 92, 10); this.deco.add(g);
    const petal = new THREE.SphereGeometry(1, 20, 12); petal.scale(2.2, 0.35, 7); petal.translate(0, 0, 7);
    for (let layer = 0; layer < 2; layer++) for (let k = 0; k < 8; k++) {
      const p = new THREE.Mesh(petal, glowMat(layer ? 0xffd2e6 : 0xf4a6cc, 1.1 + layer * 0.4, 0.35, 0.1));
      p.rotation.set(-0.35 - layer * 0.35, (k + layer * 0.5) / 8 * TAU, 0); p.scale.setScalar(1 - layer * 0.35); g.add(p);
    }
    g.add(new THREE.Mesh(new THREE.SphereGeometry(3, 20, 14), glowMat(0xffe3a0, 3, 0.2, 0.3)));
    this.spin.push({ obj: g, axis: 'y', speed: 0.05 }); this.bob.push({ obj: g, y0: 92, amp: 2, ph: 0, sp: 0.18 });
  }
  // ---------- far band: ringed fantasy planets
  _planets() {
    const mk = (pos, r, c1, c2, ring) => {
      const m = new THREE.ShaderMaterial({
        uniforms: { c1: { value: new THREE.Color(c1) }, c2: { value: new THREE.Color(c2) }, uMoon: { value: this.ctx.sky.moonDir } }, fog: false,
        vertexShader: `varying vec3 vN; varying vec3 vP; void main(){ vN = normalize(mat3(modelMatrix)*normal); vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
        fragmentShader: `uniform vec3 c1,c2,uMoon; varying vec3 vN; varying vec3 vP;
          void main(){ float b = 0.5+0.5*sin(vP.y*0.35 + sin(vP.x*0.08)*2.0); vec3 c = mix(c1,c2,b);
            float l = 0.35 + 0.75*max(dot(vN, normalize(uMoon)),0.0); float rim = pow(1.0-abs(vN.z),3.0);
            gl_FragColor = vec4(c*l + c2*rim*0.35, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      });
      const p = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), m); p.position.copy(pos); this.deco.add(p);
      if (ring) {
        const rg = new THREE.RingGeometry(r * 1.4, r * 2.3, 96, 1);
        const rm = new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color(ring) } }, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false,
          vertexShader: `varying vec2 vUv; varying float vR; void main(){ vR = length(position.xy); vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
          fragmentShader: `uniform vec3 c; varying float vR; void main(){ float b = 0.55+0.45*sin(vR*0.9)*sin(vR*0.23); gl_FragColor = vec4(c*b*1.3, 0.55*b); }` });
        const ringM = new THREE.Mesh(rg, rm); ringM.rotation.set(Math.PI / 2 - 0.4, 0.3, 0); p.add(ringM);
      }
      this.spin.push({ obj: p, axis: 'y', speed: 0.01 });
      return p;
    };
    mk(new THREE.Vector3(-445, 327, -320), 26, 0xae74d4, 0xffca9b, 0xffd9a0);
    mk(new THREE.Vector3(420, 170, -150), 18, 0xb8a8ff, 0x8a9cff, null);
    mk(new THREE.Vector3(260, 260, 360), 26, 0xffd8a8, 0xf7a8b8, 0xe0c8ff);
    mk(new THREE.Vector3(-420, 150, 240), 12, 0xd8f0ff, 0xa8c8ff, null);
  }
  // ---------- a golden crescent moon sculpture over the lake, with a sitting star
  _moonSculpture() {
    const s = new THREE.Shape(); s.absarc(0, 0, 14, 0, TAU, false);
    const hole = new THREE.Path(); hole.absarc(5.5, 3, 12, 0, TAU, true); s.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 2.2, bevelEnabled: true, bevelSize: 0.6, bevelThickness: 0.6, bevelSegments: 4, curveSegments: 64 }).center();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xffe2a8, emissive: 0xffc870, emissiveIntensity: 1.25, metalness: 0.7, roughness: 0.25 }));
    m.position.set(-230, 96, 150); m.lookAt(0, 60, 0); this.deco.add(m);
    const pts = [], cols = []; for (let k = 0; k < 90; k++) { const a = k / 90 * TAU; pts.push(Math.cos(a) * 15.2, Math.sin(a) * 15.2, 0); cols.push(1.8, 1.4, 0.9); }
    m.add(this._points(pts, cols, 2.4));
    this.bob.push({ obj: m, y0: 96, amp: 2, ph: 1, sp: 0.15 });
  }
  // ---------- a floating castle isle in the far sky
  _castleIsle() {
    const g = new THREE.Group(); g.position.set(330, 190, -330); g.lookAt(0, 190, 0); this.deco.add(g);
    const rnd=mulberry32(7761);
    const citadel=this.ctx.palace.silhouette.clone();
    citadel.scale.set(.95,.82,.95); g.add(citadel);
    const cliffs=[];
    for(let j=0;j<56;j++){
      const a=j*2.4,r=36*Math.sqrt(j/56);
      const x=r*Math.cos(a),z=r*Math.sin(a);
      const rock=new THREE.IcosahedronGeometry(1,1);
      const h=(.5+rnd()*.5)*(35-r*.73);
      rock.scale(7+rnd()*4,h,7+rnd()*4);
      rock.rotateZ(.2*Math.cos(a));rock.translate(x,-h+1,z);
      const p=rock.attributes.position,col=[];
      for(let i=0;i<p.count;i++){
        const y=p.getY(i),f=.2+.6*rnd();
        const c=new THREE.Color(y>-.5?0x386352:y>-3?0x2c3940:0x4b4265);
        c.multiplyScalar(f+.37*Math.max(0,1+y*.041));
        col.push(c.r,c.g,c.b);
      }
      rock.setAttribute('color',new THREE.Float32BufferAttribute(col,3));cliffs.push(rock);
    }
    g.add(new THREE.Mesh(mergeGeometries(cliffs),new THREE.MeshLambertMaterial({vertexColors:true,emissive:0x141021})));
    const mist=new THREE.ShaderMaterial({
      uniforms:{time:this.fallTime={value:0}},transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,
      vertexShader:`varying vec2 v;void main(){v=uv;vec3 p=position;p.z-=11.*uv.y*uv.y;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader:`varying vec2 v;uniform float time;
        void main(){
          float x=v.x-.5+.023*sin(8.*v.y+time);
          float filaments=.5+.25*sin(59.*x+sin(v.y*13.+time))+.2*sin(x*149.+time*.36);
          float a=exp(-22.*x*x)*filaments*smoothstep(0.,.83,v.y)*(.78+.22*sin(34.*v.y+time*6.+x*24.));
          gl_FragColor=vec4(.34,.66,1.,a);
        }`});
    for(const [x,z,w,h] of [[-13,48,13,62],[-8,49,6,73],[17,46,9,53]]){
      const fall=new THREE.Mesh(new THREE.PlaneGeometry(w,h,1,14),mist);
      fall.position.set(x,-h/2+.45,z);g.add(fall);
    }
    const pts=[],cols=[];
    for(let i=0;i<170;i++){
      const a=TAU*rnd();pts.push(40*Math.cos(a),-(rnd()**2)*32,40*Math.sin(a));cols.push(.62,.8,1.35);
    }
    g.add(this._points(pts,cols,2.4));
    this.bob.push({ obj: g, y0: 190, amp: 4, ph: 2, sp: 0.1 });
  }
  // ---------- airships on slow orbits around the kingdom
  _airships() {
    const env = new THREE.LatheGeometry(Array.from({ length: 21 }, (_, i) => { const t = i / 20; return new THREE.Vector2(Math.max(0.001, Math.sin(t * Math.PI) * (1 - 0.25 * t) * 5), t * 26 - 13); }), 32).rotateX(Math.PI / 2);
    const names = ['生日快乐', '愿你岁岁欢愉', '今晚为你闪耀'];
    for (let i = 0; i < 3; i++) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(env, new THREE.MeshStandardMaterial({ color: [0xffe2ec, 0xf0e4ff, 0xfff0d8][i], emissive: [0xff9ec0, 0xb89aff, 0xffc890][i], emissiveIntensity: 0.25, roughness: 0.45 }));
      g.add(body);
      for (const r of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.5, 4), this.gold); f.position.set(Math.sin(r) * 2.6, Math.cos(r) * 2.6, -11); f.rotation.z = -r; g.add(f); }
      for (const z of [-6, 0, 6]) { const band = new THREE.Mesh(new THREE.TorusGeometry(z ? 4.6 : 5.05, 0.12, 6, 40), this.gold); band.position.z = z; g.add(band); }
      const gon = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.8, 8), new THREE.MeshStandardMaterial({ color: 0x3a2a5a, emissive: 0xffc880, emissiveIntensity: 0.9, roughness: 0.4 }));
      gon.position.y = -6.2; g.add(gon);
      const sign = textPlane(names[i], 14, 2.6, { font: FONT_CALLI, weight: 400, size: 150, color: '#ffe6b0', glow: 'rgba(255,170,90,0.9)', double: true });
      sign.position.set(5.3, 0, 0); sign.rotation.y = Math.PI / 2; g.add(sign);
      const pts = [], cols = []; for (let k = 0; k < 40; k++) { const z = -12 + k * 0.6; const r = Math.sin((z + 13) / 26 * Math.PI) * (1 - 0.25 * (z + 13) / 26) * 5; pts.push(0, -r - 0.05, z, 0, r + 0.05, z); cols.push(1.8, 1.3, 0.8, 1.6, 0.8, 1.2); }
      g.add(this._points(pts, cols, 1.8));
      g.scale.setScalar(1.6);
      this.deco.add(g);
      this.orbits.push({ obj: g, r: 240 + i * 70, y: 95 + i * 22, sp: (i % 2 ? -1 : 1) * (0.012 - i * 0.002), ph: i * 2.1 });
    }
  }
  // ---------- searchlights
  _searchlights() {
    this.beams = new THREE.Group(); this.beams.name = 'searchlights'; this.group.add(this.beams);
    // Volumetric-style beam (Phase 5 rebuild). The old shader shaded the cone's SURFACE by |N·V| on 24 facets
    // (bright/dark stripes, a visible cone outline) and drew both walls (two overlapping transparent layers).
    // Now only the back wall is rasterised (one layer, also correct with the camera inside the cone) and the
    // brightness is computed from the VIEW RAY: its closest distance to the beam axis gives a Gaussian radial
    // falloff that reaches exactly zero well inside the geometry, so no facet or edge can ever show; plus a soft
    // longitudinal falloff and a gentle scattering boost when looking along the beam. Additive, no depth write,
    // depth-tested so buildings still occlude it.
    const L = 300, R0 = 0.6, R1 = 13;
    const geo = new THREE.CylinderGeometry(R1, R0, L, 40, 1, false); geo.translate(0, L / 2, 0);   // capped: no open far end
    this.beamU = { uInt: { value: 1 } };
    const mk = c => new THREE.ShaderMaterial({
      uniforms: { ...this.beamU, uCol: { value: new THREE.Color(c) } }, transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: `varying vec3 vP; varying vec3 vO; varying vec3 vD;
        void main(){ vec4 wp = modelMatrix*vec4(position,1.0); vP = wp.xyz; vO = (modelMatrix*vec4(0.0,0.0,0.0,1.0)).xyz; vD = normalize(mat3(modelMatrix)*vec3(0.0,1.0,0.0));
          gl_Position = projectionMatrix*viewMatrix*wp; }`,
      // Phase 6: the light is INTEGRATED along the view ray through the cone (12 jittered samples) instead of being
      // read at the single closest-approach point. That point is ill-defined for rays nearly parallel to the axis
      // (looking up/down a beam): it was clamped to the far end where the beam has faded, so the core rendered as
      // a dark hole. Also: the far end is capped, and smoothstep is only called with edge0 < edge1 (reversed edges
      // are undefined in GLSL).
      fragmentShader: `uniform vec3 uCol; uniform float uInt; varying vec3 vP; varying vec3 vO; varying vec3 vD;
        float dens(vec3 X, vec3 O, vec3 D){
          float s = clamp(dot(X - O, D), 0.0, ${L}.0);
          float r = mix(${R0.toFixed(2)}, ${R1.toFixed(2)}, s / ${L}.0);
          float q = length(X - (O + D*s)) / r;
          float v = s / ${L}.0;
          float along = pow(1.0 - v, 1.5) * smoothstep(0.0, 0.03, v);
          return exp(-q*q*5.0) * (1.0 - smoothstep(0.8, 1.0, q)) * along / r;   // per metre, normalised by radius
        }
        void main(){
          vec3 C = cameraPosition, D = normalize(vD), O = vO; vec3 R = vP - C; float tMax = length(R); R /= tMax;
          vec3 w0 = C - O; float b = dot(R, D), d = dot(R, w0), e = dot(D, w0), den = max(1.0 - b*b, 1e-6);
          float tc = clamp((b*e - d) / den, 0.0, tMax);
          float sc = clamp(dot(C + R*tc - O, D), 0.0, ${L}.0);
          float rc = mix(${R0.toFixed(2)}, ${R1.toFixed(2)}, sc / ${L}.0);
          float half_ = rc / max(sqrt(den), 0.02);                          // chord half-length inside the cone
          float t0 = max(0.0, tc - half_), t1 = min(tMax, tc + half_), dt = (t1 - t0) / 12.0;
          float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));   // IGN jitter
          float x = 0.0;
          for (int i = 0; i < 12; i++) x += dens(C + R*(t0 + (float(i) + j)*dt), O, D);
          x *= dt / 0.79;                                                    // 1.0 = old peak for a perpendicular ray
          float scatter = 1.0 + 1.2 * pow(max(dot(-R, D), 0.0), 6.0);
          float a = 2.0 * (1.0 - exp(-0.5 * x)) * scatter * 0.16 * uInt;     // soft saturation (≤ 2×) along the axis
          gl_FragColor = vec4(uCol * a, 1.0);
        }`,
    });
    const mats = { gold: mk(0xffe2b0), pink: mk(0xffb0d8), lav: mk(0xc8b8ff) };
    this.lights = [];
    const add = (x, z, mat, ph, tilt = 0.35, y = hillHeight(x, z)) => {
      const b = new THREE.Mesh(geo, mat); b.position.set(x, y + 0.9, z); b.renderOrder = 5;
      this.beams.add(b); this.lights.push({ b, ph, tilt, sp: 0.12 + R() * 0.08 });
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 0.8, 16), this.gold); head.position.set(x, y + 0.4, z); this.beams.add(head);
      const lamp = new THREE.Sprite(this._lampMat || (this._lampMat = new THREE.SpriteMaterial({ map: this._glowTex(), color: 0xfff0d8, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })));
      lamp.position.set(x, y + 1.0, z); lamp.scale.setScalar(4.5); this.beams.add(lamp);
    };
    for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2; add(Math.sin(a) * 55, Math.cos(a) * 55, k % 2 ? mats.pink : mats.gold, k * 1.6, 0.28); }
    for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; for (const s of [-1, 1]) add(Math.sin(a + s * 0.03) * 440, -Math.cos(a + s * 0.03) * 440, k % 3 === 0 ? mats.lav : mats.gold, k + s, 0.22); }
    for (const [x, z] of [[132, -20], [132, 30], [-14, 140], [14, 140], [-170, 110]]) add(x, z, mats.pink, x * 0.1 + z, 0.3);
    for(const s of [-1,1]) for(let i=0;i<3;i++)
      add(s*(16+4.5*i),-263,[mats.lav,mats.gold,mats.pink][i],s*(.66+i),.38+i*.17,2.36);
  }

  _glowTex() {
    if (this._gt) return this._gt;
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.3)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return (this._gt = new THREE.CanvasTexture(c));
  }
  _points(pos, col, size) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const m = this._pm ??= new THREE.ShaderMaterial({
      uniforms: { uSize: { value: 1 }, uPR: { value: 1 }, uTime: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: `attribute vec3 color; uniform float uPR,uTime; varying vec3 vC; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); gl_Position = projectionMatrix*mv;
        vC = color*(0.8+0.2*sin(uTime*2.5+position.x+position.y)); gl_PointSize = clamp(900.0/-mv.z, 1.5, 7.0)*uPR; }`,
      fragmentShader: `varying vec3 vC; void main(){ float d = length(gl_PointCoord-0.5); gl_FragColor = vec4(vC*exp(-d*d*16.0), 1.0); }`,
    });
    return new THREE.Points(g, m);
  }

  update(dt, t) {
    if(this.fallTime)this.fallTime.value=t;
    if (this._pm) { this._pm.uniforms.uTime.value = t; this._pm.uniforms.uPR.value = this.ctx.renderer.getPixelRatio(); }
    const slow = this.ctx.atmo?.get('reduceMotion') ? 0.3 : 1;
    if (this.deco.visible) {
      for (const s of this.spin) s.obj.rotation[s.axis] += s.speed * dt * slow;
      for (const b of this.bob) b.obj.position.y = b.y0 + Math.sin(t * b.sp + b.ph) * b.amp * slow;
      for (const o of this.orbits) {
        const a = o.ph + t * o.sp * slow;
        o.obj.position.set(Math.cos(a) * o.r, o.y + Math.sin(t * 0.2 + o.ph) * 3, Math.sin(a) * o.r);
        o.obj.rotation.y = -a + (o.sp > 0 ? 0 : Math.PI);
      }
    }
    if (this.beams.visible) {
      const party = this.ctx.ceremony?.running ? 1 : 0;
      this.beamU.uInt.value += ((party ? 1.8 : 1) - this.beamU.uInt.value) * Math.min(1, dt);
      for (const l of this.lights) {
        const sp = l.sp * (1 + party * 2.5) * slow;
        l.b.rotation.set(Math.sin(t * sp + l.ph) * l.tilt * (1 + party * 0.6), 0, Math.cos(t * sp * 0.8 + l.ph * 1.3) * l.tilt * (1 + party * 0.6));
      }
    }
  }
}
