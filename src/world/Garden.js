// Romantic Birthday Garden: cherry blossoms, roses & hydrangeas, pond with koi, waterfall, gazebo,
// swing, benches, fairy lights, fireflies, butterflies, crystal path, hidden messages, magic flower bed.
import * as THREE from 'three';
import { waterMaterial } from './Water.js';
import { materials } from './materials.js';
import { mat4, instanced, mesh, merged, blossomTree, roseGeometry, hydrangeaGeometry, bench, buildStringLights, stringLightCurve, addWave, column, glowSprite, lampPost } from './props.js';
import { gpuMotes, waterJets } from '../systems/Particles.js';
import { rng, rr, TAU, clamp } from '../utils/util.js';
import { tex } from '../utils/textures.js';

const C = new THREE.Vector3(-128, 0, 6);

export class Garden {
  constructor(ctx) {
    this.ctx = ctx;
    const M = materials();
    const { physics } = ctx;
    const g = this.group = new THREE.Group(); g.name = 'garden';
    ctx.scene.add(g);
    this.updaters = [];

    // --- cherry trees ------------------------------------------------------
    const grove=Array.from({length:4},()=>({trunks:[],cards:[]}));
    const treeSpots = [];
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * TAU + rr(-0.1, 0.1), r = rr(30, 44);
      const x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r;
      if (Math.abs(z - 2) < 5 && x > C.x + 20) continue; // keep path clear
      treeSpots.push([x, z]);
    }
    treeSpots.push([C.x + 14, C.z - 18], [C.x - 12, C.z + 20], [C.x + 18, C.z + 16], [C.x - 22, C.z - 12]);
    this.treeSpots = treeSpots;
    treeSpots.forEach(([x, z], i) => {
      const t = blossomTree(i, rr(6, 8.5));
      const m = mat4(x, 0, z, rng() * TAU);
      const {trunks,cards}=grove[Number(x>C.x)+2*Number(z>C.z)];
      trunks.push([t.trunk, m]);
      t.cards.forEach(c => { const v = c.p.clone().applyMatrix4(m); cards.push(mat4(v.x, v.y, v.z, c.r.y, c.s, c.r.x, c.r.z)); });
      physics.circle(x, z, 0.45);
    });

    const blossomMat = new THREE.MeshStandardMaterial({ map: tex.blossom(), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.7, emissive: 0x3a1a28, emissiveIntensity: 0.6 });
    addWave(blossomMat, 0.08, 'foliage');
    const card = new THREE.PlaneGeometry(1.3, 1.3);
    for(const {trunks,cards} of grove){
      if(!trunks.length)continue;
      const wood=new THREE.Mesh(merged(trunks),M.bark);
      wood.receiveShadow=true;wood.userData.baked=true;
      g.add(wood,instanced(card,blossomMat,cards));
    }
    // fallen petals ring under trees
    this.petals = gpuMotes({ count: 900, center: C.clone(), radius: 46, height: 9, y0: 0, color: 0xffffff, size: 0.18, mode: 'petal', map: tex.petal() });
    g.add(this.petals);

    // --- flower beds ----------------------------------------------------------
    const roses = [], rc = [], hyd = [], hc = [], stems = [];
    const roseCols = [0xff7aa2, 0xffffff, 0xffc2d4, 0xc81e46, 0xf7d9a0].map(c => new THREE.Color(c));
    const hydCols = [0xb6a8f0, 0x9fc0ff, 0xe8b8ff, 0xffc8e0].map(c => new THREE.Color(c));
    const bed = (cx, cz, r, n, kind) => {
      for (let i = 0; i < n; i++) {
        const a = rng() * TAU, d = Math.sqrt(rng()) * r;
        const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
        if (kind === 'rose') { const h = rr(0.35, 0.7); roses.push(mat4(x, h, z, rng() * TAU, rr(0.4, 0.6), rr(-0.3, 0.3))); rc.push(roseCols[i % roseCols.length]); stems.push(mat4(x, 0, z, 0, new THREE.Vector3(1, h, 1))); }
        else { hyd.push(mat4(x, rr(0.3, 0.6), z, rng() * TAU, rr(0.9, 1.4))); hc.push(hydCols[i % hydCols.length]); }
      }
    };
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * TAU + 0.3, r = 22;
      const x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r;
      if (Math.abs(z - 2) < 5 && x > C.x) continue;
      bed(x, z, 3.2, 70, i % 2 ? 'rose' : 'hyd');
      g.add(mesh(new THREE.TorusGeometry(3.4, 0.15, 6, 40).rotateX(Math.PI / 2), M.stone, x, 0.1, z));
      physics.circle(x, z, 3.3, -10, 0.8);
    }
    const stemG = new THREE.CylinderGeometry(0.015, 0.02, 1, 5); stemG.translate(0, 0.5, 0);
    g.add(instanced(stemG, M.stem, stems));
    g.add(instanced(roseGeometry(1), M.roseWhite, roses, { colors: rc }));
    g.add(instanced(hydrangeaGeometry(), M.hydrangea, hyd, { colors: hc }));
    const bush = new THREE.IcosahedronGeometry(0.5, 1);
    const bushes = []; hyd.forEach(m => { const p = new THREE.Vector3().setFromMatrixPosition(m); bushes.push(mat4(p.x, 0.25, p.z, rng() * 3, 0.8)); });
    g.add(instanced(bush, M.hedge, bushes));

    // --- crystal pathway (glowing hex tiles) -----------------------------------
    const tile = new THREE.CylinderGeometry(0.55, 0.55, 0.08, 6);
    const tiles = [], tc = [];
    const pathPts = [];
    for (let i = 0; i <= 60; i++) { const t = i / 60; pathPts.push(new THREE.Vector3(C.x + 30 - t * 56, 0, C.z - 4 + Math.sin(t * 5) * 9)); }
    pathPts.forEach((p, i) => { for (const o of [-0.6, 0.6]) { tiles.push(mat4(p.x + rr(-0.1, 0.1), 0.05, p.z + o, rng())); tc.push(new THREE.Color().setHSL(0.72 + rng() * 0.2, 0.6, 0.75)); } });
    const crystalMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0, transparent: true, opacity: 0.85, iridescence: 1, emissive: 0x8a7aff, emissiveIntensity: 0.55, clearcoat: 1 });
    this.crystalMat = crystalMat;
    g.add(instanced(tile, crystalMat, tiles, { colors: tc }));

    // --- pond with koi and waterfall --------------------------------------------
    const P = new THREE.Vector3(C.x - 6, 0, C.z - 26);
    this.pond = P;
    const pondRim = new THREE.LatheGeometry([[8.6, 0], [8.8, 0.35], [8.4, 0.45], [8.1, 0.2]].map(([x, y]) => new THREE.Vector2(x, y)), 64);
    g.add(mesh(pondRim, M.stone, P.x, 0, P.z, { receive: true }));
    const water = new THREE.Mesh(new THREE.CircleGeometry(8.3, 64).rotateX(-Math.PI / 2), waterMaterial({ planar: true, depth: 1.0, shallow: [0.05, 0.12, 0.12] }));
    water.position.set(P.x, 0.12, P.z); water.renderOrder = 2; g.add(water); ctx.water?.addSurface(water);
    const lily = new THREE.CircleGeometry(0.5, 16, 0.3, TAU - 0.3); lily.rotateX(-Math.PI / 2);
    const lilies = []; for (let i = 0; i < 26; i++) { const a = rng() * TAU, d = rr(2, 7.5); lilies.push(mat4(P.x + Math.cos(a) * d, 0.14, P.z + Math.sin(a) * d, rng() * TAU, rr(0.6, 1.2))); }
    g.add(instanced(lily, new THREE.MeshStandardMaterial({ color: 0x2f6a3a, roughness: 0.6 }), lilies));
    const lotus = []; lilies.slice(0, 10).forEach(m => { const p = new THREE.Vector3().setFromMatrixPosition(m); lotus.push(mat4(p.x, 0.2, p.z, rng() * 3, 0.45)); });
    g.add(instanced(roseGeometry(), M.rosePink, lotus));
    physics.circle(P.x, P.z, 8.6, -10, 0.6);
    // koi
    const fishG = new THREE.ConeGeometry(0.12, 0.55, 8); fishG.rotateX(Math.PI / 2); fishG.scale(1, 0.55, 1);
    this.fish = [];
    const fishMat = new THREE.MeshStandardMaterial({ roughness: 0.3, emissive: 0x331000, emissiveIntensity: 0.3 });
    this.fishMesh = new THREE.InstancedMesh(fishG, fishMat, 18);
    for (let i = 0; i < 18; i++) {
      this.fish.push({ a: rng() * TAU, r: rr(2, 7), sp: rr(0.15, 0.35) * (rng() < 0.5 ? -1 : 1), y: 0.02, ph: rng() * TAU, target: null });
      this.fishMesh.setColorAt(i, new THREE.Color([0xff7a2a, 0xffffff, 0xffb070, 0xff4a3a][i % 4]));
    }
    this.fishMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    g.add(this.fishMesh);
    this.food = [];
    ctx.interact.add({ pos: new THREE.Vector3(P.x + 8.5, 1, P.z + 1), radius: 5, label: '给锦鲤喂食', icon: '🐟', action: () => this.feedFish() });
    // waterfall rock pile
    const rocks = [];
    for (let i = 0; i < 26; i++) { const a = rr(-0.8, 0.8) + Math.PI, d = rr(8.6, 11); rocks.push(mat4(P.x + Math.cos(a) * d, rr(0, 3.5), P.z + Math.sin(a) * d * 0.6, rng() * 3, rr(1.0, 2.2))); }
    g.add(instanced(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x4a4a5a, roughness: 0.9 }), rocks, { shadow: true }));
    physics.circle(P.x - 9.5, P.z, 3.2);
    const fallMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } }, transparent: true, depthWrite: false,
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `varying vec2 vUv; uniform float uTime; float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        void main(){ float s = 0.0; for(int i=0;i<3;i++){ float fi=float(i); vec2 q = vec2(vUv.x*30.0+fi*7.0, vUv.y*6.0 + uTime*(2.5+fi*0.7)); s += smoothstep(0.55,1.0,h(floor(q)))*0.5; }
          float edge = smoothstep(0.0,0.15,vUv.x)*smoothstep(1.0,0.85,vUv.x);
          vec3 c = mix(vec3(0.55,0.7,1.0), vec3(1.0), s); gl_FragColor = vec4(c*1.2, (0.35+s*0.6)*edge); }`,
    });
    this.fallMat = fallMat;
    const fall = new THREE.Mesh(new THREE.PlaneGeometry(3, 4.2, 1, 8), fallMat);
    const fp = fall.geometry.attributes.position; for (let i = 0; i < fp.count; i++) { const y = fp.getY(i); fp.setZ(i, -Math.pow((2.1 - y) / 4.2, 2) * 1.2); }
    fall.position.set(P.x - 8.3, 2.1, P.z); fall.rotation.y = Math.PI / 2; g.add(fall);
    g.add(waterJets([{ origin: new THREE.Vector3(P.x - 7.4, 0.2, P.z), dir: new THREE.Vector3(1, 0.6, 0), spread: 1.2, speed: 1.4, count: 260 }], { color: 0xe6f0ff, size: 0.35 }));
    this.mist = g.children[g.children.length - 1];
    ctx.audio?.addSpatial?.('waterfall', new THREE.Vector3(P.x - 8, 1.5, P.z));

    // --- gazebo -----------------------------------------------------------------
    const GZ = new THREE.Vector3(C.x - 18, 0, C.z + 4);
    g.add(mesh(new THREE.CylinderGeometry(5.2, 5.5, 0.4, 6), M.marble, GZ.x, 0.2, GZ.z, { receive: true }));
    physics.surface((x, z) => (Math.hypot(x - GZ.x, z - GZ.z) < 5.1 ? 0.4 : null), [GZ.x - 6, GZ.z - 6, GZ.x + 6, GZ.z + 6]);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * TAU + Math.PI / 6;
      const cc = column(4.2, 0.22, M.woodWhite);
      cc.position.set(GZ.x + Math.cos(a) * 4.6, 0.4, GZ.z + Math.sin(a) * 4.6); g.add(cc);
      physics.circle(cc.position.x, cc.position.z, 0.3);
    }
    const roof = new THREE.ConeGeometry(6.0, 3.0, 6, 1, true); roof.rotateY(Math.PI / 6);
    g.add(mesh(roof, M.woodWhite, GZ.x, 6.8, GZ.z, { shadow: true }));
    g.add(mesh(new THREE.ConeGeometry(6.0, 3.0, 6, 1, true).rotateY(Math.PI / 6), new THREE.MeshStandardMaterial({ color: 0xf2e6d8, side: THREE.BackSide }), GZ.x, 6.79, GZ.z));
    g.add(mesh(new THREE.SphereGeometry(0.35, 16, 12), M.gold, GZ.x, 8.5, GZ.z));
    // vines & roses spiralling the gazebo
    const vineRoses = [], vrc = [];
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * TAU + Math.PI / 6;
      for (let k = 0; k < 14; k++) { const y = 0.6 + k * 0.32, aa = a + Math.sin(k) * 0.05; vineRoses.push(mat4(GZ.x + Math.cos(aa) * 4.85, y, GZ.z + Math.sin(aa) * 4.85, rng() * TAU, 0.45, rng(), rng())); vrc.push(roseCols[(i + k) % roseCols.length]); }
    }
    g.add(instanced(roseGeometry(1), M.roseWhite, vineRoses, { colors: vrc }));
    const gcurves = [];
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + Math.PI / 6, b = (i + 1) / 6 * TAU + Math.PI / 6; gcurves.push(stringLightCurve(new THREE.Vector3(GZ.x + Math.cos(a) * 4.7, 4.9, GZ.z + Math.sin(a) * 4.7), new THREE.Vector3(GZ.x + Math.cos(b) * 4.7, 4.9, GZ.z + Math.sin(b) * 4.7), 0.6)); gcurves.push(stringLightCurve(new THREE.Vector3(GZ.x, 7.5, GZ.z), new THREE.Vector3(GZ.x + Math.cos(a) * 4.7, 5.0, GZ.z + Math.sin(a) * 4.7), 0.3)); }
    g.add(buildStringLights(gcurves, { spacing: 0.35 }));
    const gzLight = new THREE.PointLight(0xffc88a, 60, 16, 1.8); gzLight.position.set(GZ.x, 5, GZ.z); g.add(gzLight);
    const gb = bench(); gb.position.set(GZ.x, 0.4, GZ.z - 1.8); g.add(gb);
    ctx.interact.add({ pos: new THREE.Vector3(GZ.x, 1.2, GZ.z - 1.6), radius: 3, label: '在凉亭里坐一会儿', icon: '🪑', action: () => ctx.player.sit(new THREE.Vector3(GZ.x, 0.4 + 0.5, GZ.z - 1.8), 0) });

    // --- benches ------------------------------------------------------------------
    for (const [x, z, ry] of [[C.x + 8, C.z + 12, Math.PI], [C.x - 4, C.z - 14, 0.4], [C.x + 20, C.z - 10, -0.6]]) {
      const b = bench(); b.position.set(x, 0, z); b.rotation.y = ry; g.add(b);
      physics.box(x, z, 1.0, 0.4, ry, -10, 0.9);
      const fwd = new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry));
      ctx.interact.add({ pos: new THREE.Vector3(x, 1, z).addScaledVector(fwd, 0.6), radius: 2.6, label: '坐在长椅上', icon: '🪑', action: () => ctx.player.sit(new THREE.Vector3(x, 0.5, z), ry) });
    }

    // --- swing ---------------------------------------------------------------------
    const SW = new THREE.Vector3(C.x + 4, 0, C.z + 26);
    for (const s of [-1, 1]) {
      const leg = new THREE.CylinderGeometry(0.1, 0.12, 5.2, 10);
      const l1 = mesh(leg, M.woodWhite, SW.x + s * 1.5, 2.5, SW.z - 0.9); l1.rotation.x = 0.18; g.add(l1);
      const l2 = mesh(leg, M.woodWhite, SW.x + s * 1.5, 2.5, SW.z + 0.9); l2.rotation.x = -0.18; g.add(l2);
      physics.circle(SW.x + s * 1.5, SW.z, 0.6);
    }
    g.add(mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.6, 10).rotateZ(Math.PI / 2), M.woodWhite, SW.x, 5.0, SW.z));
    const swingPivot = new THREE.Group(); swingPivot.position.set(SW.x, 5.0, SW.z); g.add(swingPivot);
    for (const s of [-1, 1]) {
      swingPivot.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 3.8, 6), M.gold, s * 0.6, -1.9, 0));
      for (let k = 0; k < 9; k++) swingPivot.add(mesh(new THREE.SphereGeometry(0.09, 8, 6), k % 2 ? M.rosePink : M.roseWhite, s * 0.6, -0.4 - k * 0.4, 0.03));
    }
    swingPivot.add(mesh(new THREE.BoxGeometry(1.5, 0.08, 0.55), M.woodWhite, 0, -3.8, 0));
    this.swing = { pivot: swingPivot, amp: 0.15, riding: false };
    ctx.interact.add({ pos: new THREE.Vector3(SW.x, 1.2, SW.z + 1), radius: 3, label: () => (ctx.player.mode === 'seat' ? '离开秋千' : '荡秋千'), icon: '🌙', action: () => this.ride() });

    // --- fairy lights between trees ---------------------------------------------------
    const fl = [];
    for (let i = 0; i < treeSpots.length; i++) {
      const [x1, z1] = treeSpots[i], [x2, z2] = treeSpots[(i + 1) % treeSpots.length];
      if (Math.hypot(x1 - x2, z1 - z2) < 26) fl.push(stringLightCurve(new THREE.Vector3(x1, 4.2, z1), new THREE.Vector3(x2, 4.2, z2), 1.4));
    }
    g.add(buildStringLights(fl, { spacing: 0.5 }));
    for (const [x, z] of [[C.x + 26, C.z - 6], [C.x + 26, C.z + 10], [C.x - 34, C.z]]) { const lp = lampPost(3.6); lp.position.set(x, 0, z); g.add(lp); physics.circle(x, z, 0.3); }
    const moonL = new THREE.PointLight(0xb8c4ff, 90, 50, 1.4); moonL.position.set(C.x, 12, C.z); g.add(moonL);

    // --- fireflies & butterflies ----------------------------------------------------------
    this.fireflies = gpuMotes({ count: 450, center: C.clone(), radius: 44, height: 4, y0: 0.4, color: 0xd8ff8a, size: 0.12, mode: 'firefly' });
    g.add(this.fireflies);
    const wing = new THREE.BufferGeometry();
    wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.32, 0.05, 0.22, 0.28, 0.04, -0.2, 0, 0, 0, -0.32, 0.05, 0.22, -0.28, 0.04, -0.2], 3));
    wing.setAttribute('side', new THREE.Float32BufferAttribute([0, 1, 1, 0, -1, -1], 1));
    wing.computeVertexNormals();
    const N = 40;
    const bOff = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) { const a = rng() * TAU, r = rr(5, 40); bOff.set([C.x + Math.cos(a) * r, rr(1, 4), C.z + Math.sin(a) * r, rng() * 100], i * 4); }
    const ig = new THREE.InstancedBufferGeometry().copy(wing);
    ig.instanceCount = N;
    ig.setAttribute('off', new THREE.InstancedBufferAttribute(bOff, 4));
    this.butterflyU = { uTime: { value: 0 } };
    const bmat = new THREE.ShaderMaterial({
      uniforms: this.butterflyU, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute float side; attribute vec4 off; uniform float uTime; varying float vS;
        void main(){ float t = uTime*0.4 + off.w; vec3 c = off.xyz + vec3(sin(t)*3.0 + sin(t*2.3)*0.8, sin(t*1.7)*0.6, cos(t*0.9)*3.0);
          float flap = sin(uTime*14.0 + off.w*10.0)*0.9; vec3 p = position;
          float ang = side*flap; p.y += abs(p.x)*sin(ang)*1.2; p.x *= cos(ang);
          float hd = atan(cos(t)*3.0, -sin(t*0.9)*2.7); float cs=cos(hd), sn=sin(hd); p.xz = mat2(cs,-sn,sn,cs)*p.xz;
          vS = abs(side); gl_Position = projectionMatrix*viewMatrix*vec4(c+p,1.0); }`,
      fragmentShader: `varying float vS; void main(){ vec3 c = mix(vec3(1.0,0.85,0.6), vec3(0.75,0.6,1.0), vS); gl_FragColor = vec4(c*(0.6+vS*0.9), 0.85); }`,
    });
    const bflies = new THREE.Mesh(ig, bmat); bflies.frustumCulled = false; g.add(bflies);

    // --- magic flower bed ----------------------------------------------------------------
    const MB = new THREE.Vector3(C.x + 10, 0, C.z - 4);
    g.add(mesh(new THREE.CylinderGeometry(3.2, 3.4, 0.4, 48), M.marble, MB.x, 0.2, MB.z));
    g.add(mesh(new THREE.TorusGeometry(3.3, 0.08, 6, 48).rotateX(Math.PI / 2), M.emissiveGold, MB.x, 0.42, MB.z));
    physics.circle(MB.x, MB.z, 3.3, -10, 0.5);
    this.magicBed = { pos: MB, t: 0, mats: [] };
    const mf = [], mfc = [];
    for (let i = 0; i < 90; i++) { const a = rng() * TAU, d = Math.sqrt(rng()) * 2.9; mf.push({ x: MB.x + Math.cos(a) * d, z: MB.z + Math.sin(a) * d, s: rr(0.6, 1.1), ph: rng(), ry: rng() * TAU }); mfc.push(new THREE.Color().setHSL(rr(0.8, 1.05) % 1, 0.75, 0.75)); }
    this.magicFlowers = mf;
    const mfMat = new THREE.MeshPhysicalMaterial({ roughness: 0.5, sheen: 1, sheenColor: 0xffffff, side: THREE.DoubleSide, emissive: 0xff6aa0, emissiveIntensity: 0.0 });
    this.magicMat = mfMat;
    this.magicMesh = instanced(roseGeometry(), mfMat, mf.map(() => new THREE.Matrix4().makeScale(0, 0, 0)), { colors: mfc });
    this.magicMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    g.add(this.magicMesh);
    ctx.interact.add({ pos: MB.clone().setY(1), radius: 4.5, label: '唤醒魔法花圃', icon: '🌷', action: () => this.bloom() });
    this.bloomT = -1;
  }

  ride() {
    const pl = this.ctx.player;
    if (pl.mode === 'seat' && this.swing.riding) { pl.stand(); this.swing.riding = false; return; }
    this.swing.riding = true;
    pl.sit(new THREE.Vector3(), Math.PI, { follow: () => { const p = new THREE.Vector3(0, -3.3, 0); this.swing.pivot.localToWorld(p); return p; } });
    this.ctx.progress.activity('swing');
  }
  feedFish() {
    const P = this.pond;
    const pp = this.ctx.player.pos;
    const dir = new THREE.Vector3(P.x - pp.x, 0, P.z - pp.z).normalize();
    const target = new THREE.Vector3(pp.x, 0.15, pp.z).addScaledVector(dir, 3.5);
    if (target.distanceTo(P) > 7) target.copy(P).addScaledVector(dir, -5).setY(0.15);
    this.food.push({ p: target, t: 8 });
    this.ctx.magic.burst(target.clone().setY(0.4), 30, { speed: 1.5, color: [1, 0.85, 0.5], life: 1, size: 0.08, grav: 0.6 });
    this.ctx.audio.sfx('splash');
    this.fish.forEach(f => (f.target = target));
    this.ctx.progress.activity('fish');
    this.ctx.ui.toast('🐟 锦鲤们欢快地游了过来');
  }
  bloom() {
    this.bloomT = 0;
    this.ctx.audio.sfx('bloom');
    this.ctx.magic.burst(this.magicBed.pos.clone().setY(1.2), 120, { speed: 4, color: [[1, 0.6, 0.8], [1, 0.9, 0.6], [0.8, 0.7, 1]], life: 2, size: 0.18, up: 2 });
    this.ctx.progress.activity('bloom');
    this.ctx.ui.toast('🌸 花儿们为你盛开');
  }
  update(dt, t, scale) {
    this.petals.userData.update(t, scale);
    this.fireflies.userData.update(t, scale);
    this.mist.userData.update(t, scale);
    this.butterflyU.uTime.value = t;
    this.fallMat.uniforms.uTime.value = t;
    this.crystalMat.emissiveIntensity = 0.45 + 0.2 * Math.sin(t * 1.3);
    // swing
    const sw = this.swing;
    sw.amp += ((sw.riding ? 0.55 : 0.12) - sw.amp) * dt * 0.5;
    sw.pivot.rotation.x = Math.sin(t * 1.6) * sw.amp;
    // fish
    const d = new THREE.Object3D(), P = this.pond;
    this.food = this.food.filter(f => (f.t -= dt) > 0);
    if (!this.food.length) this.fish.forEach(f => (f.target = null));
    this.fish.forEach((f, i) => {
      let x, z, yaw;
      if (f.target) {
        f.cur = f.cur || new THREE.Vector3(P.x + Math.cos(f.a) * f.r, 0, P.z + Math.sin(f.a) * f.r);
        const goal = f.target.clone().add(new THREE.Vector3(Math.cos(i * 2.4 + t) * 0.8, 0, Math.sin(i * 2.4 + t) * 0.8));
        const dv = goal.sub(f.cur); const dist = dv.length();
        if (dist > 0.05) f.cur.addScaledVector(dv.normalize(), Math.min(dist, dt * 2.2));
        x = f.cur.x; z = f.cur.z; yaw = Math.atan2(dv.x, dv.z);
        f.a = Math.atan2(z - P.z, x - P.x); f.r = clamp(Math.hypot(x - P.x, z - P.z), 1.5, 7.5);
      } else {
        f.a += f.sp * dt; f.cur = null;
        x = P.x + Math.cos(f.a) * (f.r + Math.sin(t * 0.3 + f.ph)); z = P.z + Math.sin(f.a) * (f.r + Math.sin(t * 0.3 + f.ph));
        yaw = Math.atan2(-Math.sin(f.a) * Math.sign(f.sp), Math.cos(f.a) * Math.sign(f.sp)) ;
        yaw = Math.atan2(-Math.sin(f.a), Math.cos(f.a)) * 0 + (f.sp > 0 ? -f.a : -f.a + Math.PI);
      }
      d.position.set(x, 0.06, z); d.rotation.set(0, yaw + Math.sin(t * 6 + f.ph) * 0.2, 0); d.updateMatrix();
      this.fishMesh.setMatrixAt(i, d.matrix);
    });
    this.fishMesh.instanceMatrix.needsUpdate = true;
    // magic bloom
    if (this.bloomT >= 0) {
      this.bloomT += dt;
      this.magicFlowers.forEach((f, i) => {
        const k = clamp((this.bloomT - f.ph * 1.5) / 1.2, 0, 1);
        const e = k < 1 ? 1 - Math.pow(1 - k, 3) * Math.cos(k * 8) : 1;
        d.position.set(f.x, 0.4 + k * 0.25, f.z); d.rotation.set(0, f.ry + t * 0.2, 0); d.scale.setScalar(Math.max(0.0001, f.s * 0.7 * e));
        d.updateMatrix(); this.magicMesh.setMatrixAt(i, d.matrix);
      });
      this.magicMesh.instanceMatrix.needsUpdate = true;
      this.magicMat.emissiveIntensity = 0.25 + 0.2 * Math.sin(t * 2);
    }
  }
}
