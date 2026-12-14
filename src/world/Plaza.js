// Royal Birthday Celebration Plaza: marble floor, pedestal, open water-mirror ring with eight bridges,
// musical fountains, banquet, champagne towers, desserts, balloons, lights and signage.
import * as THREE from 'three';
import { plazaFloorMaterial } from './Ground.js';
import { materials } from './materials.js';
import {
  mat4, instanced, mesh, merged, column, lampPost, fountainBasin, chairGeometries, buildStringLights, stringLightCurve,
  balloonGeometry, marqueeSign, textBanner, glowSprite, roseGeometry, addWave, giftBox,
} from './props.js';
import { waterJets, gpuMotes } from '../systems/Particles.js';
import { waterMaterial } from './Water.js';
import { canvasTexture, rng, rr, TAU, FONT_SERIF, FONT_LATIN } from '../utils/util.js';
import { tex } from '../utils/textures.js';
import { PartyEffects } from './PartyEffects.js';

export const BALCONY_Y = 10;

export class Plaza {
  constructor(ctx) {
    this.ctx = ctx;
    this.group = new THREE.Group(); this.group.name = 'plaza';
    ctx.scene.add(this.group);
    this.updaters = [];
    this._floor();
    this._pedestal();
    this._balcony();
    this._fountains();
    this._banquet();
    this._lights();
    this._balloons();
    this._sculptures();
    this.partyEffects = new PartyEffects(ctx, this.group);
    this.motes = gpuMotes({ count: 500, center: new THREE.Vector3(0, 0, 0), radius: 46, height: 22, y0: 1, color: 0xffd58a, size: 0.12 });
    this.group.add(this.motes);
  }

  _floor() {
    const M = materials();
    const mat = plazaFloorMaterial(this.ctx.lighting.uniforms);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(48, 192).rotateX(-Math.PI / 2), mat);
    floor.position.y = 0.04; floor.receiveShadow = true;
    this.group.add(floor);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(48, 0.25, 8, 200).rotateX(Math.PI / 2), M.gold);
    rim.position.y = 0.05; this.group.add(rim);
  }

  _pedestal() {
    const M = materials();
    const prof = [[22, 0], [22, 0.4], [21, 0.4], [21, 0.8], [20, 0.8], [20, 1.2], [0.01, 1.2]].map(([x, y]) => new THREE.Vector2(x, y));
    this.group.add(mesh(new THREE.LatheGeometry(prof, 160), M.marble, 0, 0, 0, { receive: true }));
    const shade=new THREE.RingGeometry(15.26,18.7,144,12).rotateX(-Math.PI/2);
    const colors=[],p=shade.attributes.position;
    for(let i=0;i<p.count;i++){
      const radius=Math.hypot(p.getX(i),p.getZ(i));
      const v=Math.exp(-Math.max(0,radius-15.39)*1.42);
      colors.push(.021,.007,.028,v*.84);
    }
    shade.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));
    this.group.add(mesh(shade,new THREE.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false}),0,1.212,0));
    for (const [r, y] of [[22, 0.4], [21, 0.8], [20, 1.2]]) {
      const t = new THREE.TorusGeometry(r, 0.06, 6, 200).rotateX(Math.PI / 2);
      this.group.add(mesh(t, M.emissiveGold, 0, y, 0));
    }
    const { physics } = this.ctx;
    physics.surface((x, z) => { const r = Math.hypot(x, z); return r < 20 ? 1.2 : r < 21 ? 0.8 : r < 22 ? 0.4 : null; }, [-23, -23, 23, 23]);
    physics.surface((x, z) => (Math.hypot(x, z) < 15.3 ? 1.6 : null), [-16, -16, 16, 16]);
    physics.circle(0, 0, 14.3, -10, 40, 'cake');
    this.ctx.cake.sliceCollider = physics.box(0, 15.9, 1.9, 1.6, 0, 1.0, 6.5, 'slice');
    this.ctx.cake.sliceCollider.on = false;
  }

  /** Phase 4: the raised balcony ring and its two 16 m staircases are gone. The cake now stands in an open,
   *  flower-shaped "water mirror" ring: a shallow reflecting pool crossed by eight radial bridges, arcing jets,
   *  sixteen slender gold light masts that carry the string lights, rose beds, gifts and crystal sculptures. */
  _balcony() {
    const M = materials();
    const { physics } = this.ctx;
    const R0 = 24.6, R1 = 30.2, GAP = 2.5;                       // pool radii, bridge half-width (m)
    const bridges = Array.from({ length: 8 }, (_, k) => k * Math.PI / 4);
    const gh = GAP / ((R0 + R1) / 2);                           // angular half-gap
    const basin = [[R0, 0], [R0, 0.42], [R0 + 0.45, 0.42], [R0 + 0.45, -0.5], [R1 - 0.45, -0.5], [R1 - 0.45, 0.42], [R1, 0.42], [R1, 0]].map(([x, y]) => new THREE.Vector2(x, y));
    const water = waterMaterial({ planar: false, depth: 0.9, opacity: 0.86, deep: [0.03, 0.05, 0.16], shallow: [0.14, 0.26, 0.48] });
    const segs = [], wsegs = [];
    for (const g of bridges) {
      const start = g + gh, len = Math.PI / 4 - 2 * gh;
      segs.push([new THREE.LatheGeometry(basin, 24, start, len), mat4(0, 0, 0)]);
      wsegs.push([new THREE.RingGeometry(R0 + 0.45, R1 - 0.45, 28, 1, 0, len).rotateX(-Math.PI / 2).rotateY(start - Math.PI / 2), mat4(0, 0, 0)]);
    }
    const wm = new THREE.Mesh(merged(wsegs), water); wm.position.y = 0.22; wm.renderOrder = 2; this.group.add(wm);
    this.group.add(new THREE.Mesh(merged(segs), M.marble));
    // light lines: gold on the inner curb, rose-pink under the water along the outer wall
    for (const [list, m] of [[[[R0 + 0.22, 0.45], [R0 + 0.55, -0.1]], M.emissiveGold], [[[R1 - 0.55, -0.1]], M.bulbPink]]) {
      const arcs = [];
      for (const [r, y] of list) for (const g of bridges) arcs.push([new THREE.TorusGeometry(r, 0.045, 6, 40, Math.PI / 4 - 2 * gh).rotateX(Math.PI / 2), mat4(0, y, 0, g + gh + (Math.PI / 4 - 2 * gh) - Math.PI / 2)]);
      this.group.add(new THREE.Mesh(merged(arcs), m));
    }
    physics.moat(0, 0, R0, R1, bridges.map(a => ({ a, w: GAP - 0.2 })));
    // bridges: polished marble decks with gold edges and paired crystal lanterns
    const deck = [], edge = [], lanternM = [];
    for (const g of bridges) {
      const sx = Math.sin(g), sz = Math.cos(g), r = (R0 + R1) / 2;
      deck.push([new THREE.BoxGeometry(GAP * 2, 0.16, R1 - R0 + 1.2), mat4(sx * r, 0.12, sz * r, g)]);
      for (const s of [-1, 1]) {
        const ox = Math.cos(g) * s * GAP, oz = -Math.sin(g) * s * GAP;
        edge.push([new THREE.BoxGeometry(0.14, 0.1, R1 - R0 + 1.2), mat4(sx * r + ox, 0.24, sz * r + oz, g)]);
        for (const rr2 of [R0 - 0.2, R1 + 0.2]) lanternM.push(mat4(sx * rr2 + ox * 1.06, 0, sz * rr2 + oz * 1.06, g));
      }
    }
    this.group.add(new THREE.Mesh(merged(deck), M.marble), new THREE.Mesh(merged(edge), M.gold));
    const lp = new THREE.LatheGeometry([[0.16, 0], [0.16, 0.08], [0.05, 0.12], [0.04, 0.9], [0.12, 0.95], [0.12, 1.25], [0.02, 1.4]].map(([x, y]) => new THREE.Vector2(x, y)), 12);
    this.group.add(instanced(lp, M.gold, lanternM));
    this.group.add(instanced(new THREE.SphereGeometry(0.11, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.82, 0.55).multiplyScalar(4) }), lanternM.map(m => m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 1.08, 0)))));
    // arcing jets from the outer wall into the pool (choreographed with the plaza fountains)
    const jets = [];
    for (const g of bridges) for (let k = 1; k <= 3; k++) {
      const a = g + gh + (Math.PI / 4 - 2 * gh) * k / 4;
      jets.push({ origin: new THREE.Vector3(Math.sin(a) * (R1 - 0.4), 0.42, Math.cos(a) * (R1 - 0.4)), dir: new THREE.Vector3(-Math.sin(a) * 0.55, 1, -Math.cos(a) * 0.55), speed: 4.6, spread: 0.025, count: 70 });
    }
    this.poolJets = waterJets(jets, { size: 0.1 });
    this.group.add(this.poolJets);
    this.updaters.push((dt, t) => { this.poolJets.userData.update(t, 1); this.poolJets.userData.u.uH.value = 0.85 + 0.2 * Math.sin(t * 0.9); });
    
    // sixteen slender gold light masts with crystal stars, carrying the radiating string lights
    const masts = [], tops = [], curves = [];
    for (let j = 0; j < 16; j++) {
      const a = (j + 0.5) * Math.PI / 8, x = Math.sin(a) * (R1 + 1.6), z = Math.cos(a) * (R1 + 1.6);
      masts.push([new THREE.CylinderGeometry(0.07, 0.11, 11, 10), mat4(x, 5.5, z)], [new THREE.CylinderGeometry(0.35, 0.45, 0.35, 16), mat4(x, 0.17, z)], [new THREE.TorusGeometry(0.28, 0.03, 6, 20), mat4(x, 9.2, z, a, 1, Math.PI / 2)]);
      tops.push(new THREE.Vector3(x, 11.4, z));
      physics.circle(x, z, 0.4);
      curves.push(stringLightCurve(new THREE.Vector3(Math.sin(a) * 3.2, this.ctx.cake.crownTop - 4.5, Math.cos(a) * 3.2), new THREE.Vector3(x, 11.2, z), 2.6));
      if (j % 2 === 0) { const b = tops[j]; const a2 = (j + 1.5) * Math.PI / 8; curves.push(stringLightCurve(b, new THREE.Vector3(Math.sin(a2) * (R1 + 1.6), 11.2, Math.cos(a2) * (R1 + 1.6)), 1.6)); }
    }
    this.group.add(new THREE.Mesh(merged(masts), M.gold));
    const star = this.ctx.cake.starGeo;
    this.mastStars = instanced(star, new THREE.MeshStandardMaterial({ color: 0xfff2d8, emissive: 0xffd28a, emissiveIntensity: 2.4, roughness: 0.2, metalness: 0.3 }), tops.map(p => mat4(p.x, p.y, p.z, 0, 0.55)));
    this.group.add(this.mastStars);
    this.group.add(buildStringLights(curves, { spacing: 0.9 }));
    // rose beds in the eight sectors outside the pool, with gift clusters and crystal sculptures
    const hedge = [], gifts = [];
    const pal = [0xffc0d3, 0xffffff, 0xf7a1bc, 0xffe0b0, 0xe8b4ff].map(c => new THREE.Color(c));
    for (const g of bridges) {
      const rm=[],rc=[];
      const mid = g + Math.PI / 8;
      for (let k = 0; k < 150; k++) {
        const a = mid + (rng() - 0.5) * (Math.PI / 4 - 2 * gh - 0.18), r = R1 + 2.4 + rng() * 2.6;
        rm.push(mat4(Math.sin(a) * r, 0.25 + rng() * 0.25, Math.cos(a) * r, rng() * TAU, rr(0.5, 0.75))); rc.push(pal[(k * 7 + Math.floor(g * 3)) % pal.length]);
      }
      // rose garland on the inner curb
      for (let k = 0; k < 26; k++) { const a = g + gh + 0.04 + k / 25 * (Math.PI / 4 - 2 * gh - 0.08); rm.push(mat4(Math.sin(a) * (R0 + 0.22), 0.5, Math.cos(a) * (R0 + 0.22), rng() * TAU, 0.42)); rc.push(pal[k % 3]); }
      hedge.push([new THREE.TorusGeometry(R1 + 5.3, 0.28, 6, 24, Math.PI / 4 - 2 * gh - 0.1).rotateX(Math.PI / 2).rotateY(g + gh + 0.05 + (Math.PI / 4 - 2 * gh - 0.1) - Math.PI / 2), mat4(0, 0.28, 0)]);
      const bed=instanced(roseGeometry(1),M.roseWhite,rm,{colors:rc});
      bed.name='plaza-roses';this.group.add(bed);
    }
    const shrubbery = merged(hedge), uv = shrubbery.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 18, uv.getY(i) * 2);
    this.group.add(new THREE.Mesh(shrubbery, M.hedge));
    // crystal obelisks at every other sector, softly glowing
    const cr = [];
    for (let k = 0; k < 8; k += 2) { const a = k * Math.PI / 4 + Math.PI / 8; for (const d of [-0.12, 0, 0.12]) { const r = R1 + 4 + Math.abs(d) * 4; cr.push(mat4(Math.sin(a + d) * r, 0, Math.cos(a + d) * r, rng() * TAU, d ? 0.9 : 1.5)); } }
    const crystal = new THREE.OctahedronGeometry(1, 0); crystal.scale(0.45, 1.9, 0.45); crystal.translate(0, 1.7, 0);
    this.group.add(instanced(crystal, new THREE.MeshPhysicalMaterial({ color: 0x92cdec, emissive: 0x70a0db, emissiveIntensity: 0.41, roughness: 0.12, metalness:.33, clearcoat: 1, transparent: true, opacity: 0.62, depthWrite:false }), cr));
    for (let k = 1; k < 8; k += 2) {
      const a = k * Math.PI / 4 + Math.PI / 8, r = R1 + 4.2;
      [[0, 0, 1.3, 0xf7c9d9], [0.95, 0.4, 0.9, 0xf3d8a0], [-0.8, 0.5, 0.75, 0xffffff]].forEach(([dx, dz, s, c], i) => {
        const gb = giftBox(s, s, s, c, i === 1 ? 0xffffff : 0xe6b25a);
        const x = Math.sin(a) * r + Math.cos(a) * dx, z = Math.cos(a) * r - Math.sin(a) * dx + dz * 0.3;
        gb.position.set(x, 0, z); gb.rotation.y = a + i; this.group.add(gb);
      });
    }
  }

  _fountains() {
    const { physics } = this.ctx;
    this.fountains = [];
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + i * Math.PI / 2;
      const x = Math.sin(a) * 37, z = Math.cos(a) * 37;
      const f = fountainBasin(1);
      f.position.set(x, 0, z);
      this.group.add(f);
      physics.circle(x, z, 4.6, -10, 4);
      const jets = [
        { origin: new THREE.Vector3(x, 3.8, z), dir: new THREE.Vector3(0, 1, 0), speed: 8.5, spread: 0.08, count: 380 },
        { origin: new THREE.Vector3(x, 2.5, z), dir: new THREE.Vector3(0, 1, 0), ring: 0.55, speed: 5.0, spread: 0.05, count: 520 },
        { origin: new THREE.Vector3(x, 0.75, z), dir: new THREE.Vector3(0, 1, 0), ring: 0.38, speed: 6.5, spread: 0.04, count: 640 },
      ];
      // ring jets start at the basin edge pointing inward
      const ringJets = [];
      for (let k = 0; k < 12; k++) {
        const b = k / 12 * TAU;
        ringJets.push({ origin: new THREE.Vector3(x + Math.cos(b) * 3.8, 0.75, z + Math.sin(b) * 3.8), dir: new THREE.Vector3(-Math.cos(b) * 0.45, 1, -Math.sin(b) * 0.45), speed: 6, spread: 0.03, count: 60 });
      }
      const w = waterJets([jets[0], jets[1], ...ringJets], { size: 0.14 });
      this.group.add(w);
      const light = new THREE.PointLight(0x9fc8ff, 0, 14, 2);
      light.position.set(x, 1.2, z);
      this.group.add(light);
      this.fountains.push({ x, z, jets: w, light, show: 0 });
      this.ctx.audio?.addSpatial?.('fountain', new THREE.Vector3(x, 1, z));
      this.ctx.interact.add({
        pos: new THREE.Vector3(x, 1.5, z), radius: 7.5, label: '启动音乐喷泉', icon: '⛲',
        action: () => this.fountainShow(),
      });
    }
  }
  fountainShow() {
    this.showT = 18;
    this.ctx.audio.playPhrase('fountain');
    this.ctx.progress.activity('fountain');
  }

  _banquet() {
    const M = materials();
    const { physics } = this.ctx;
    const cg = chairGeometries();
    const chairsF = [], chairsS = [];
    const plates = [], glasses = [], candles = [], cupcakes = [], macarons = [], macCol = [];
    const tableGroup = new THREE.Group();
    const longTable = (cx, cz, len) => {
      tableGroup.add(mesh(new THREE.BoxGeometry(len, 0.08, 2.2), M.wood, cx, 0.73, cz));
      const cloth = new THREE.BoxGeometry(len + 0.3, 0.74, 2.5, 8, 1, 1);
      tableGroup.add(mesh(cloth, M.cloth, cx, 0.43, cz, { receive: true, shadow: true }));
      const runner = new THREE.BoxGeometry(len + 0.32, 0.01, 0.6);
      tableGroup.add(mesh(runner, M.ribbonGold, cx, 0.805, cz));
      physics.box(cx, cz, len / 2 + 0.3, 1.35, 0, -10, 1.0);
      const n = Math.floor(len / 1.1);
      for (let i = 0; i < n; i++) {
        const x = cx - len / 2 + (i + 0.5) * len / n;
        for (const s of [-1, 1]) {
          const m = mat4(x, 0, cz + s * 1.55, s > 0 ? Math.PI : 0);
          chairsF.push(m); chairsS.push(m);
          plates.push(mat4(x, 0.81, cz + s * 0.72));
          glasses.push(mat4(x + 0.32, 0.81, cz + s * 0.55));
        }
        if (i % 2 === 0) { candles.push(mat4(x, 0.81, cz)); }
        else { cupcakes.push(mat4(x - 0.2, 0.81, cz + 0.15), mat4(x + 0.2, 0.81, cz - 0.15)); }
      }
    };
    longTable(-15, -38, 13);
    longTable(15, -38, 13);
    longTable(-15, -43, 13);
    longTable(15, -43, 13);
    this.group.add(tableGroup);
    this.group.add(instanced(cg.frame, M.gold, chairsF));
    this.group.add(instanced(cg.seat, M.velvet, chairsS));
    const plate = new THREE.CylinderGeometry(0.2, 0.15, 0.025, 24);
    this.placeSettings=new THREE.Group();this.group.add(this.placeSettings);
    this.placeSettings.add(instanced(plate, M.pearl, plates));
    const glassG = new THREE.LatheGeometry([[0.08, 0], [0.08, 0.01], [0.012, 0.03], [0.012, 0.16], [0.045, 0.2], [0.06, 0.3], [0.055, 0.34]].map(([x, y]) => new THREE.Vector2(x, y)), 16);
    this.placeSettings.add(instanced(glassG, M.glass, glasses));
    // candelabras
    const candGold = merged([
      [new THREE.CylinderGeometry(0.03, 0.12, 0.5, 10), mat4(0, 0.25, 0)],
      [new THREE.TorusGeometry(0.22, 0.02, 6, 16, Math.PI), mat4(0, 0.5, 0)],
    ]);
    const sticks = [], flames = [];
    for (const x of [-0.22, 0, 0.22]) { sticks.push([new THREE.CylinderGeometry(0.025, 0.025, 0.25, 8), mat4(x, x ? 0.62 : 0.85, 0)]); flames.push([new THREE.SphereGeometry(0.035, 8, 6), mat4(x, x ? 0.78 : 1.01, 0)]); }
    this.placeSettings.add(instanced(candGold, M.gold, candles));
    this.placeSettings.add(instanced(merged(sticks), M.white, candles));
    this.group.add(instanced(merged(flames), M.bulb, candles));
    // cupcakes
    const cup = merged([
      [new THREE.CylinderGeometry(0.11, 0.08, 0.12, 14), mat4(0, 0.06, 0)],
    ]);
    const swirl=Array.from({length:41},(_,i)=>{
      const a=i*.445,r=.086*(1-i/41);
      return new THREE.Vector3(Math.cos(a)*r,.123+i*.00363,Math.sin(a)*r);
    });
    const frost=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(swirl),34,.036,6);
    this.placeSettings.add(instanced(cup, M.goldSatin, cupcakes));
    this.placeSettings.add(instanced(frost, M.frostingPink, cupcakes));
    // champagne towers
    this.champagne=[];
    const coupe = new THREE.LatheGeometry([[0.07, 0], [0.012, 0.02], [0.012, 0.1], [0.06, 0.12], [0.13, 0.16], [0.14, 0.18]].map(([x, y]) => new THREE.Vector2(x, y)), 16);
    const liquid = new THREE.CylinderGeometry(0.125, 0.06, 0.05, 16); liquid.translate(0, 0.15, 0);
    for (const cx of [-5.6, 5.6]) {
      const cz = -37;
      const t = new THREE.Group();
      t.add(mesh(new THREE.CylinderGeometry(1.2, 1.3, 0.9, 32), M.cloth, 0, 0.45, 0));
      const cm = [];
      for (let lvl = 0; lvl < 6; lvl++) {
        const n = 6 - lvl;
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
          cm.push(mat4((i - (n - 1) / 2) * 0.27, 0.9 + lvl * 0.19, (j - (n - 1) / 2) * 0.27));
        }
      }
      const glasses=instanced(coupe,M.glass,cm),drinks=instanced(liquid,M.champagne,cm);
      t.add(glasses,drinks);
      this.champagne.push({glasses,drinks,cx,cz});
      t.position.set(cx, 0, cz);
      this.group.add(t);
      physics.circle(cx, cz, 1.4, -10, 2);
      const g = glowSprite(0xffd890, 3, 0.35); g.position.set(cx, 1.6, cz); this.group.add(g);
    }
    // dessert pyramids (macarons) and cake stands near the carpet
    const macG = new THREE.LatheGeometry([[0,-.053],[.064,-.05],[.094,-.03],[.097,-.013],[.078,0],[.097,.013],[.094,.03],[.064,.05],[0,.053]].map(v=>new THREE.Vector2(...v)),12);
    const filling=new THREE.CylinderGeometry(.094,.094,.022,12);
    const macColors = [0xffb6c8, 0xd9c6ff, 0xfff0c2, 0xb8f0d8, 0xffd0a8].map(c => new THREE.Color(c));
    for (const cx of [-11, 11]) {
      const cz = 33;
      this.group.add(mesh(new THREE.CylinderGeometry(1.4, 1.5, 0.95, 32), M.cloth, cx, 0.475, cz, { shadow: true }));
      physics.circle(cx, cz, 1.6, -10, 1.2);
      for (let lvl = 0; lvl < 12; lvl++) {
        const r = 0.6 - lvl * 0.045, n = Math.max(4, Math.round(TAU * r / 0.2));
        for (let k = 0; k < n; k++) { const a = k / n * TAU + lvl * 0.3; macarons.push(mat4(cx + Math.sin(a) * r - 0.4, 1.0 + lvl * 0.1, cz + Math.cos(a) * r)); macCol.push(macColors[(k + lvl) % 5]); }
      }
      // mini three-tier cake
      for (const [r, y, h] of [[0.42, 0.95, 0.35], [0.32, 1.3, 0.3], [0.22, 1.6, 0.26]]) this.group.add(mesh(new THREE.CylinderGeometry(r, r, h, 32), M.creamPink, cx + 0.6, y + h / 2, cz));
      this.group.add(mesh(new THREE.CylinderGeometry(0.5, 0.06, 0.03, 32), M.gold, cx + 0.6, 0.96, cz));
    }
    const macMat = new THREE.MeshPhysicalMaterial({ roughness: 0.5, sheen: 0.6, sheenColor: 0xffffff });
    this.group.add(instanced(macG, macMat, macarons, { colors: macCol }),instanced(filling,M.frosting,macarons));
  }

  _lights() {
    const { physics } = this.ctx;
    const posts = [];
    const n = 24;
    for (let i = 0; i < n; i++) {
      const a = (i + 0.5) / n * TAU;
      const x = Math.sin(a) * 50, z = Math.cos(a) * 50;
      if (Math.abs(x) < 6 && z > 0) continue; // entrance
      const lp = lampPost(4.4);
      this.ctx.lighting.lamp(x, 4.7, z, 8.8);
      lp.position.set(x, 0, z); this.group.add(lp);
      physics.circle(x, z, 0.35);
      posts.push(new THREE.Vector3(x, 4.5, z));
    }
    const curves = [];
    for (let i = 0; i < posts.length; i++) {
      const a = posts[i], b = posts[(i + 1) % posts.length];
      if (a.distanceTo(b) < 20) curves.push(stringLightCurve(a, b, 1.3));
    }
    this.group.add(buildStringLights(curves, { spacing: 0.55, mat: materials().bulbPink }));
    // illuminated arch sign over the north path to the palace
    const name = this.ctx.config.data.name;
    const sign = marqueeSign(`${name} · 生日快乐`, 14, 2.4, { font: FONT_SERIF, size: 160 });
    sign.position.set(0, 8.4, -52);
    this.group.add(sign);
    this.sign = sign;
    for (const x of [-8.2, 8.2]) { const c = column(7.0, 0.5); c.position.set(x, 0, -52); this.group.add(c); physics.circle(x, -52, 0.75); }
    this.ctx.config.onChange(p => { if (p.name !== undefined) sign.userData.text.userData.setText(`${this.ctx.config.data.name} · 生日快乐`); });
  }

  _balloons() {
    const M = materials();
    const cols = [0xf6a4bf, 0xeaa448, 0xffedce, 0xbab3fc, 0xde3262, 0xffc056].map(c => new THREE.Color(c));
    const geo = balloonGeometry();
    const mat = new THREE.MeshPhysicalMaterial({ roughness: 0.22, metalness: 0.16, clearcoat: 1, clearcoatRoughness: 0.09, iridescence: 0.16, sheen: 0.35 });
    mat.userData.hero = true;
    this.balloons = [];
    const clusters = [[-6, 47], [6, 47], [-44, 18], [44, 18], [-44, -18], [44, -18], [-30, -30], [30, -30], [0, 22]];
    clusters.forEach(([cx, cz], ci) => {
      const n = ci === 8 ? 0 : 14;
      for (let i = 0; i < n; i++) {
        const angle = i * 2.4 + ci, radius = 1.14 + rr(-0.08, 0.08);
        const off = new THREE.Vector3(Math.cos(angle) * radius, 4.55 + i * 0.29 + rr(-0.04, 0.04), Math.sin(angle) * radius + rr(-0.05, 0.05));
        this.balloons.push({ anchor: new THREE.Vector3(cx, 0.3, cz), off, base: off.clone(), ph: rng() * TAU, c: cols[i % cols.length], cluster: ci, rel: 0, vy: 0, s: rr(0.85, 1.08) });
      }
    });
    // balloon arch over the carpet (z = 47)
    for (let i = 0; i <= 26; i++) {
      for (let k = 0; k < 2; k++) {
        const a = (i + k * 0.42) / 26.42 * Math.PI;
        const x = Math.cos(a) * (5.2 + k * 0.57), y = Math.sin(a) * (7.94 + k * 0.67);
        const off = new THREE.Vector3(x, y, k * 0.48 - 0.24);
        this.balloons.push({ anchor: new THREE.Vector3(0, 0, 47.5), off, base: off.clone(), ph: i * 0.42 + k * 0.3, c: cols[(i + k * 3) % cols.length], cluster: -1, rel: 0, vy: 0, s: (0.59 + Math.abs(Math.cos(a)) * 0.14 + k * 0.05), fixed: true });
      }
    }
    this.balloonMesh = new THREE.InstancedMesh(geo, mat, this.balloons.length);
    this.balloonMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.balloonMesh.castShadow = true;
    this.balloonMesh.receiveShadow = true;
    this.balloonDetail = geo;
    this.balloonDistant = new THREE.LatheGeometry(Array.from({length:11},(_,i)=>{
      const s = Math.sin(i*Math.PI/10);
      return new THREE.Vector2(Math.max(.001,s*(.5+.12*s)*(1-.25*(1-i/10)**3)),-.62*Math.cos(i*Math.PI/10));
    }),14);
    this.balloons.forEach((b, i) => this.balloonMesh.setColorAt(i, b.c));
    this.balloonMesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 4.5, 0), 51);
    this.group.add(this.balloonMesh);
    const strings = this.balloons.filter(b => !b.fixed).length;
    this.stringGeo = new THREE.BufferGeometry();
    this.stringGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(strings * 6), 3).setUsage(THREE.DynamicDrawUsage));
    const lines = new THREE.LineSegments(this.stringGeo, new THREE.LineBasicMaterial({ color: 0xf6e6c8, transparent: true, opacity: 0.55 }));
    lines.frustumCulled = false; this.group.add(lines);
    clusters.slice(0, 8).forEach(([cx, cz], ci) => {
      this.group.add(mesh(new THREE.CylinderGeometry(0.25, 0.35, 0.35, 16), M.gold, cx, 0.17, cz));
      this.ctx.interact.add({ pos: new THREE.Vector3(cx, 1.5, cz), radius: 4.5, label: '放飞气球', icon: '🎈', action: () => this.releaseBalloons(ci) });
    });
    this.dummy = new THREE.Object3D();
  }
  releaseBalloons(ci) {
    let any = false;
    this.balloons.forEach(b => { if (b.cluster === ci && b.rel === 0) { b.rel = 1; b.vy = rr(1.2, 2.4); any = true; } });
    if (any) { this.ctx.audio.sfx('whoosh'); this.ctx.audio.sfx('chime'); this.ctx.progress.activity('balloons'); this.ctx.ui.toast('🎈 气球带着你的笑容飞向星空'); }
  }

  _sculptures() {
    const M = materials();
    const { physics } = this.ctx;
    // golden gift-box sculptures and a golden star on plinths, flanking the stairs
    const plinth = new THREE.CylinderGeometry(1.6, 1.8, 1.4, 32);
    for (const [x, z, kind] of [[-47, 10, 'gift'], [47, 10, 'gift'], [-47, -10, 'star'], [47, -10, 'star']]) {
      this.group.add(mesh(plinth, M.marble, x, 0.7, z, { shadow: true }));
      physics.circle(x, z, 1.9, -10, 6);
      if (kind === 'gift') {
        const gb = giftBox(1.8, 1.8, 1.8, 0xe8c07a, 0xfff1d0);
        gb.traverse(o => { if (o.isMesh) { o.material = M.gold; } });
        gb.position.set(x, 1.4, z); gb.rotation.y = 0.4; this.group.add(gb);
      } else {
        const st = new THREE.Mesh(this.ctx.cake.starGeo, M.gold); st.scale.setScalar(2.6);
        st.position.set(x, 3.2, z); this.group.add(st);
        this.updaters.push((dt, t) => { st.rotation.y = t * 0.5; st.position.y = 3.2 + Math.sin(t) * 0.15; });
      }
    }
  }

  update(dt, t, scale) {
    const p=this.ctx.camera.position;
    for(const {glasses,drinks,cx,cz} of this.champagne){
      // Preserve the lit champagne pyramid from afar. Clear, centimetre-thin
      // rims are subpixel by 60 metres and otherwise require two alpha passes.
      glasses.visible=this.ctx.photoMode?.active||(p.x-cx)**2+(p.z-cz)**2+p.y**2<60**2;
      drinks.visible=this.ctx.photoMode?.active||(p.x-cx)**2+(p.z-cz)**2+p.y**2<124**2;
    }
    this.placeSettings.visible=this.ctx.photoMode?.active||p.x*p.x+p.y*p.y+(p.z+40)**2<68**2;
    this.partyEffects.update(t,scale);
    this.motes.userData.update(t, scale);
    // fountains
    const show = this.showT > 0 || (this.ctx.ambientShow?.fanfare>0 && !this.ctx.ambientShow.calm);
    if (this.showT>0) this.showT -= dt;
    this.fountains.forEach((f, i) => {
      f.jets.userData.update(t, scale);
      const u = f.jets.userData.u;
      if (show) {
        const cfg = this.fountainCfg || { pattern: 'rainbow', hue: 0.9, intensity: 1 };
        const k = cfg.intensity ?? 1, bpm = 0.9;
        let h = 1, hue = cfg.hue ?? 0.9, sat = 0.7, beat;
        switch (cfg.pattern) {
          case 'wave': beat = Math.sin(t * TAU * 0.45 - i * Math.PI / 2); h = 0.8 + 0.5 * (0.5 + 0.5 * beat); break;
          case 'pulse': { const ph = (t * bpm * 1.3) % 1; beat = Math.exp(-ph * 7) * 2 - 1; h = 0.65 + 0.7 * Math.exp(-ph * 6); break; }
          case 'spiral': beat = Math.sin(t * 3 + i * TAU / 4); h = 0.7 + 0.55 * (0.5 + 0.5 * beat); hue = (hue + i * 0.06 + t * 0.02) % 1; break;
          case 'calm': beat = Math.sin(t * 0.8 + i); h = 0.85 + 0.12 * beat; sat = 0.35; break;
          case 'fireworks': { const ph = (t * 0.6 + i * 0.25) % 1; beat = ph < 0.1 ? 1 : -1; h = 0.6 + (ph < 0.15 ? 1.0 : 0.1); hue = (Math.floor(t * 0.6 + i * 0.25) * 0.17) % 1; break; }
          default: beat = Math.sin(t * Math.PI * 2 * bpm + i * 0.8); h = 0.75 + 0.45 * (0.5 + 0.5 * beat) + 0.25 * Math.sin(t * 5.3 + i); hue = (t * 0.08 + i * 0.25) % 1;
        }
        u.uH.value = 0.4 + (h - 0.4) * k;
        u.uColor.value.setHSL(hue, sat, 0.75);
        f.light.color.copy(u.uColor.value); f.light.intensity = (60 + 40 * beat) * k;
      } else {
        u.uH.value += (1 - u.uH.value) * Math.min(1, dt * 2);
        u.uColor.value.lerp(new THREE.Color(0xcfe6ff), Math.min(1, dt * 2));
        f.light.intensity += ((this.ctx.lampBoost ?? 1) * 18 - f.light.intensity) * Math.min(1, dt * 2);
        f.light.color.lerp(new THREE.Color(0x9fc8ff), Math.min(1, dt * 2));
      }
    });
    // balloons
    const d = this.dummy, sp = this.stringGeo.attributes.position;
    let si = 0;
    let releasing = false;
    this.balloons.forEach((b, i) => {
      if (b.rel) {
        releasing = true;
        b.off.y += b.vy * dt; b.vy += dt * 0.25; b.off.x += Math.sin(t + b.ph) * dt * 0.5; b.rel += dt;
        if (b.rel > 40) { b.rel = 0; b.off.copy(b.base); b.vy = 0; }
      }
      const sway = b.fixed ? 0.05 : 0.11;
      d.position.set(b.anchor.x + b.off.x + Math.sin(t * 0.7 + b.ph) * sway, b.anchor.y + b.off.y + Math.sin(t * 1.1 + b.ph) * 0.12, b.anchor.z + b.off.z + Math.cos(t * 0.6 + b.ph) * sway);
      d.rotation.set(Math.sin(t * 0.8 + b.ph) * 0.1, b.ph, Math.cos(t * 0.7 + b.ph) * 0.1);
      d.scale.setScalar(b.s * (b.rel > 30 ? Math.max(0, 1 - (b.rel - 30) / 3) : 1) * (b.rel > 0 && b.rel < 0.01 ? 0 : 1));
      if (b.rel > 33 && b.rel < 39) d.scale.setScalar(0);
      if (b.rel >= 39) d.scale.setScalar(b.s * (b.rel - 39));
      d.updateMatrix();
      this.balloonMesh.setMatrixAt(i, d.matrix);
      if (!b.fixed) {
        const top = d.position;
        const anchorY = b.rel ? top.y - 2.5 : b.anchor.y;
        sp.setXYZ(si * 2, top.x, top.y - 0.7 * b.s, top.z);
        sp.setXYZ(si * 2 + 1, b.rel ? top.x : b.anchor.x, anchorY, b.rel ? top.z : b.anchor.z);
        if (b.rel > 30) { sp.setXYZ(si * 2, 0, -50, 0); sp.setXYZ(si * 2 + 1, 0, -50, 0); }
        si++;
      }
    });
    sp.needsUpdate = true;
    this.balloonMesh.frustumCulled = !releasing;
    const eye=this.ctx.camera.position;
    this.balloonMesh.geometry=this.ctx.photoMode?.active || this.balloons.some(b=>{
      const dx=b.anchor.x+b.off.x-eye.x,dz=b.anchor.z+b.off.z-eye.z,dy=b.off.y-eye.y;
      return dx*dx+dz*dz+dy*dy<324;
    })?this.balloonDetail:this.balloonDistant;
    this.balloonMesh.instanceMatrix.needsUpdate = true;
    for (const u of this.updaters) u(dt, t);
  }
}
