// Birthday Wish Sanctuary: mirror pool beneath the moon, an island with a glowing wishing tree,
// floating candles, a wishing fountain, a writing lectern, a star telescope and the secret portal.
import * as THREE from 'three';
import { waterMaterial } from './Water.js';
import { materials } from './materials.js';
import { mat4, instanced, mesh, merged, blossomTree, glowSprite, textPlane, roseGeometry, buildStringLights, stringLightCurve, skyLanternGeometry, addWave, column, fountainBasin } from './props.js';
import { gpuMotes, waterJets } from '../systems/Particles.js';
import { rng, rr, TAU, FONT_SERIF } from '../utils/util.js';
import { tex } from '../utils/textures.js';

export const SANC = new THREE.Vector3(-104, 0, 100);
const POOL_R = 21, ISLAND_R = 8;

export class Sanctuary {
  constructor(ctx) {
    this.ctx = ctx;
    const M = materials();
    const { physics } = ctx;
    const g = this.group = new THREE.Group(); g.name = 'sanctuary';
    ctx.scene.add(g);
    const toPlaza = new THREE.Vector3(-SANC.x, 0, -SANC.z).normalize();
    this.bridgeA = Math.atan2(toPlaza.x, toPlaza.z);

    // mirror pool
    const rim = new THREE.LatheGeometry([[POOL_R + 1.2, 0], [POOL_R + 1.2, 0.5], [POOL_R + 0.4, 0.55], [POOL_R, 0.2]].map(([x, y]) => new THREE.Vector2(x, y)), 128);
    g.add(mesh(rim, M.marble, SANC.x, 0, SANC.z, { receive: true }));
    g.add(mesh(new THREE.TorusGeometry(POOL_R + 0.8, 0.06, 6, 160).rotateX(Math.PI / 2), M.emissiveGold, SANC.x, 0.56, SANC.z));
    const poolGeo = new THREE.RingGeometry(ISLAND_R - 0.2, POOL_R + 0.1, 128, 1); poolGeo.rotateX(-Math.PI / 2);
    // mirror pool: shares the kingdom's single planar reflection (see Water.js)
    this.mirror = new THREE.Mesh(poolGeo, waterMaterial({ planar: true, depth: 3.0, deep: [0.006, 0.01, 0.03], shallow: [0.05, 0.06, 0.14] }));
    this.mirror.position.set(SANC.x, 0.1, SANC.z); this.mirror.renderOrder = 2;
    g.add(this.mirror);
    ctx.water?.addSurface(this.mirror);
    physics.moat(SANC.x, SANC.z, ISLAND_R, POOL_R, [{ a: this.bridgeA, w: 1.5 }]);
    physics.surface((x, z) => { const d = Math.hypot(x - SANC.x, z - SANC.z); return d > POOL_R && d < POOL_R + 1.2 ? 0.5 : null; }, [SANC.x - 23, SANC.z - 23, SANC.x + 23, SANC.z + 23]);

    // island
    g.add(mesh(new THREE.CylinderGeometry(ISLAND_R, ISLAND_R + 0.3, 0.8, 64), M.marble, SANC.x, 0.4, SANC.z, { receive: true }));
    g.add(mesh(new THREE.TorusGeometry(ISLAND_R, 0.08, 6, 96).rotateX(Math.PI / 2), M.emissiveGold, SANC.x, 0.8, SANC.z));
    physics.surface((x, z) => (Math.hypot(x - SANC.x, z - SANC.z) < ISLAND_R ? 0.8 : null), [SANC.x - 9, SANC.z - 9, SANC.x + 9, SANC.z + 9]);
    // arched bridge
    const bridge = new THREE.Group(); bridge.position.copy(SANC); bridge.rotation.y = this.bridgeA; g.add(bridge);
    const span = POOL_R + 1.4 - ISLAND_R + 0.6;
    const archH = (d) => 0.8 + Math.sin(Math.PI * Math.min(1, Math.max(0, (d - ISLAND_R + 0.4) / span))) * 1.4 - Math.max(0, d - POOL_R) * 0.6;
    const deck = [];
    const nSeg = 30;
    for (let i = 0; i < nSeg; i++) {
      const d = ISLAND_R - 0.4 + (i + 0.5) / nSeg * span;
      deck.push([new THREE.BoxGeometry(2.8, 0.25, span / nSeg + 0.02), mat4(0, archH(d) - 0.12, d)]);
    }
    bridge.add(new THREE.Mesh(merged(deck), new THREE.MeshStandardMaterial({ color: 0x9c8a74, roughness: 0.5, map: M.stone.map })));
    for (const x of [-1.45, 1.45]) {
      const pts = []; for (let i = 0; i <= 20; i++) { const d = ISLAND_R - 0.4 + i / 20 * span; pts.push(new THREE.Vector3(x, archH(d) + 0.95, d)); }
      bridge.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.06, 8), M.gold));
      const posts = []; for (let i = 0; i <= 10; i++) { const d = ISLAND_R - 0.4 + i / 10 * span; posts.push(mat4(x, archH(d) + 0.45, d)); }
      bridge.add(instanced(new THREE.CylinderGeometry(0.05, 0.05, 0.95, 8), M.gold, posts));
      const bl = []; for (let i = 0; i <= 20; i++) { const d = ISLAND_R - 0.4 + i / 20 * span; bl.push(mat4(x, archH(d) + 1.05, d)); }
      bridge.add(instanced(new THREE.SphereGeometry(0.07, 8, 6), M.bulb, bl));
    }
    physics.surface((x, z) => {
      const dx = x - SANC.x, dz = z - SANC.z;
      const along = dx * Math.sin(this.bridgeA) + dz * Math.cos(this.bridgeA);
      const across = dx * Math.cos(this.bridgeA) - dz * Math.sin(this.bridgeA);
      if (Math.abs(across) < 1.35 && along > ISLAND_R - 0.4 && along < ISLAND_R - 0.4 + span) return archH(along);
      return null;
    }, [SANC.x - 25, SANC.z - 25, SANC.x + 25, SANC.z + 25]);

    // wishing tree
    const T = SANC.clone().setY(0.8);
    const tree = blossomTree(77, 12);
    g.add(mesh(tree.trunk, M.bark, T.x, T.y, T.z, { shadow: true }));
    const leafMat = new THREE.MeshBasicMaterial({ map: tex.leafCard('#e8b85a', '#fff4c8'), alphaTest: 0.35, side: THREE.DoubleSide, toneMapped: true });
    leafMat.color.setRGB(1.25, 1.1, 0.95);
    addWave(leafMat, 0.06, 'foliage');
    const leaves = [], lc = [];
    tree.cards.forEach((c, i) => { leaves.push(mat4(T.x + c.p.x * 1.1, T.y + c.p.y, T.z + c.p.z * 1.1, c.r.y, c.s * 1.25, c.r.x, c.r.z)); lc.push(new THREE.Color(i % 3 ? 0xffffff : 0xd8c0ff)); });
    g.add(instanced(new THREE.PlaneGeometry(1.2, 1.2), leafMat, leaves, { colors: lc }));
    physics.circle(T.x, T.z, 0.8);
    // hanging wish cards & little lanterns on the tree
    const cards = [], lanterns = [], strings = [];
    tree.cards.filter((_, i) => i % 7 === 0).forEach((c, i) => {
      const p = new THREE.Vector3(T.x + c.p.x * 1.05, T.y + c.p.y - 0.9, T.z + c.p.z * 1.05);
      if (p.y < 2.2) return;
      strings.push([new THREE.CylinderGeometry(0.006, 0.006, 0.8, 3), mat4(p.x, p.y + 0.45, p.z)]);
      if (i % 2) cards.push(mat4(p.x, p.y, p.z, rng() * TAU)); else lanterns.push(mat4(p.x, p.y, p.z, 0, 0.55));
    });
    if (strings.length) g.add(new THREE.Mesh(merged(strings), M.gold));
    const cardMat = new THREE.MeshStandardMaterial({ color: 0xffd6e4, emissive: 0x804050, emissiveIntensity: 0.5, side: THREE.DoubleSide });
    g.add(instanced(new THREE.PlaneGeometry(0.22, 0.36), cardMat, cards));
    const lanternMat = new THREE.MeshBasicMaterial({ map: tex.lanternPaper() }); lanternMat.color.setScalar(1.6);
    g.add(instanced(skyLanternGeometry(), lanternMat, lanterns));
    const tl = new THREE.PointLight(0xffd090, 160, 26, 1.6); tl.position.set(T.x, 6, T.z); g.add(tl);
    g.add((s => (s.position.set(T.x, 7, T.z), s))(glowSprite(0xffd8a0, 16, 0.25)));

    // floating candles on the mirror
    const fc = [], fflame = [];
    for (let i = 0; i < 70; i++) {
      const a = rng() * TAU, d = rr(ISLAND_R + 1.2, POOL_R - 1);
      if (Math.abs(Math.atan2(Math.sin(a - (Math.PI / 2 - this.bridgeA)), Math.cos(a - (Math.PI / 2 - this.bridgeA)))) < 0.0) continue;
      const x = SANC.x + Math.cos(a) * d, z = SANC.z + Math.sin(a) * d;
      fc.push(mat4(x, 0.18, z, 0, rr(0.8, 1.2)));
      fflame.push(new THREE.Vector3(x, 0.42, z));
    }
    g.add(instanced(new THREE.CylinderGeometry(0.12, 0.13, 0.2, 14), M.pearl, fc));
    g.add(instanced(roseGeometry(), M.rosePink, fc.map(m => m.clone().multiply(new THREE.Matrix4().makeScale(0.6, 0.3, 0.6)))));
    const fg = new THREE.BufferGeometry().setFromPoints(fflame);
    this.candleFlames = new THREE.Points(fg, new THREE.PointsMaterial({ size: 0.6, map: tex.glow(), color: 0xffb860, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    g.add(this.candleFlames);
    // fireflies & rising sparks
    this.motes = gpuMotes({ count: 300, center: SANC.clone(), radius: POOL_R + 4, height: 6, y0: 0.5, color: 0xffe0a0, size: 0.13, mode: 'firefly' });
    g.add(this.motes);
    this.rise = gpuMotes({ count: 200, center: SANC.clone(), radius: 6, height: 18, y0: 1, color: 0xffc8f0, size: 0.12, mode: 'rise' });
    g.add(this.rise);

    // wishing fountain at the bridge foot
    const fPos = SANC.clone().add(toPlaza.clone().multiplyScalar(POOL_R + 6.5)).add(new THREE.Vector3(toPlaza.z, 0, -toPlaza.x).multiplyScalar(5));
    const fb = fountainBasin(0.55); fb.position.copy(fPos); g.add(fb);
    physics.circle(fPos.x, fPos.z, 2.6, -10, 3);
    this.fountainJets = waterJets([{ origin: fPos.clone().setY(2.1), dir: new THREE.Vector3(0, 1, 0), speed: 4.8, spread: 0.08, count: 260 }], { size: 0.12, color: 0xffe6c8 });
    g.add(this.fountainJets);
    this.fountainPos = fPos;
    ctx.interact.add({ pos: fPos.clone().setY(1.4), radius: 4, label: '向许愿池投下一枚星光硬币', icon: '🪙', action: () => this.tossCoin() });

    // lectern for writing wishes (on the island)
    const lp = SANC.clone().add(toPlaza.clone().multiplyScalar(4.5)).setY(0.8);
    const lect = new THREE.Group(); lect.position.copy(lp); lect.rotation.y = this.bridgeA + Math.PI;
    lect.add(mesh(new THREE.CylinderGeometry(0.12, 0.3, 1.1, 12), M.gold, 0, 0.55, 0));
    const top = mesh(new THREE.BoxGeometry(0.9, 0.06, 0.6), M.woodWhite, 0, 1.15, 0); top.rotation.x = -0.35; lect.add(top);
    const paper = mesh(new THREE.PlaneGeometry(0.6, 0.4), new THREE.MeshBasicMaterial({ color: 0xfff6e8 }), 0, 1.19, 0.01); paper.rotation.x = -Math.PI / 2 - 0.35; lect.add(paper);
    g.add(lect);
    physics.circle(lp.x, lp.z, 0.4);
    ctx.interact.add({ pos: lp.clone().setY(1.6), radius: 3, label: '写下心愿，放飞许愿灯', icon: '🏮', action: () => ctx.ui.openWish('lantern') });

    // telescope for constellation making (on the shore)
    const tp = SANC.clone().add(new THREE.Vector3(-toPlaza.z, 0, toPlaza.x).multiplyScalar(POOL_R + 4));
    const tele = new THREE.Group(); tele.position.copy(tp);
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; const leg = mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.6, 6), M.gold, Math.cos(a) * 0.35, 0.75, Math.sin(a) * 0.35); leg.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25); tele.add(leg); }
    const tube = mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.6, 20), M.gold, 0, 1.7, 0); tube.rotation.x = -0.9; tele.add(tube);
    g.add(tele);
    physics.circle(tp.x, tp.z, 0.6);
    ctx.interact.add({ pos: tp.clone().setY(1.5), radius: 3, label: '用星空望远镜创作专属星座', icon: '🔭', action: () => ctx.ui.openConstellation() });

    // secret portal (appears when unlocked)
    const pp = SANC.clone().add(toPlaza.clone().multiplyScalar(-5)).setY(0.8);
    this.portal = new THREE.Group(); this.portal.position.copy(pp); this.portal.rotation.y = this.bridgeA;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.12, 12, 64), M.emissiveGold); ring.position.y = 1.9; this.portal.add(ring);
    this.portalU = { uTime: { value: 0 } };
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1.55, 64), new THREE.ShaderMaterial({
      uniforms: this.portalU, transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `varying vec2 vUv; uniform float uTime; void main(){ vec2 p = vUv-0.5; float r = length(p)*2.0; float a = atan(p.y,p.x);
        float sw = sin(a*5.0 - r*12.0 + uTime*3.0)*0.5+0.5; vec3 c = mix(vec3(0.5,0.35,1.0), vec3(1.0,0.8,0.5), sw);
        gl_FragColor = vec4(c*max(0.0,1.0-r)*1.6 + vec3(1.0)*pow(max(0.0,1.0-r),6.0), 1.0); }`,
    }));
    disc.position.y = 1.9; this.portal.add(disc);
    this.portal.visible = false;
    g.add(this.portal);
    ctx.interact.add({ pos: pp.clone().setY(1.8), radius: 3, label: '踏入星辰秘境之门', icon: '✨', action: () => ctx.secrets.enter(), enabled: () => this.portal.visible });

    // lantern posts around the pool
    const posts = [];
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * TAU;
      if (Math.abs(Math.atan2(Math.sin(a - this.bridgeA), Math.cos(a - this.bridgeA))) < 0.2) continue;
      const x = SANC.x + Math.sin(a) * (POOL_R + 2.4), z = SANC.z + Math.cos(a) * (POOL_R + 2.4);
      posts.push(mat4(x, 0, z));
      physics.circle(x, z, 0.2);
    }
    const postG = merged([[new THREE.CylinderGeometry(0.05, 0.07, 2.4, 8), mat4(0, 1.2, 0)], [new THREE.TorusGeometry(0.25, 0.03, 6, 16, Math.PI), mat4(0.25, 2.4, 0, 0, 1)]]);
    g.add(instanced(postG, M.gold, posts));
    g.add(instanced(skyLanternGeometry(), lanternMat, posts.map(m => m.clone().multiply(new THREE.Matrix4().makeTranslation(0.5, 1.75, 0)).multiply(new THREE.Matrix4().makeScale(0.7, 0.7, 0.7)))));
    const title = textPlane('星愿圣所', 6, 1.2, { font: FONT_SERIF, size: 150, color: '#fff2d6', glow: 'rgba(200,170,255,1)', intensity: 1.5, double: true });
    title.position.copy(SANC.clone().add(toPlaza.clone().multiplyScalar(POOL_R + 3)).setY(4.2)); title.rotation.y = this.bridgeA; g.add(title);
    for (const s of [-1, 1]) { const side = new THREE.Vector3(toPlaza.z, 0, -toPlaza.x).multiplyScalar(s * 3.5); const c = column(3.6, 0.3); c.position.copy(SANC.clone().add(toPlaza.clone().multiplyScalar(POOL_R + 3)).add(side)); g.add(c); physics.circle(c.position.x, c.position.z, 0.45); }
    ctx.audio?.addSpatial?.('fountain', fPos.clone().setY(1));
  }
  tossCoin() {
    const p = this.fountainPos.clone().setY(1.2);
    this.ctx.magic.burst(p, 80, { speed: 3, color: [[1, 0.85, 0.5], [1, 1, 1]], life: 1.6, size: 0.14, up: 2 });
    this.ctx.audio.sfx('coin');
    const b = this.ctx.config.data.blessings;
    this.ctx.ui.toast('🪙 ' + b[Math.floor(Math.random() * b.length)], 4200);
    this.ctx.progress.activity('coin');
  }
  showPortal(v) { this.portal.visible = v; }
  update(dt, t, scale) {
    this.motes.userData.update(t, scale); this.rise.userData.update(t, scale);
    this.fountainJets.userData.update(t, scale);
    this.portalU.uTime.value = t;
    this.candleFlames.material.size = 0.55 + Math.sin(t * 9) * 0.04;
  }
}
