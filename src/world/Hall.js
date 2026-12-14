// Luxury Birthday Banquet Hall (palace interior) + hidden passage to a secret celebration room.
import * as THREE from 'three';
import { materials } from './materials.js';
import { mat4, instanced, mesh, merged, column, chairGeometries, textPlane, glowSprite, giftBox } from './props.js';
import { canvasTexture, rng, rr, TAU, FONT_SERIF, FONT_CALLI, easeInOutCubic } from '../utils/util.js';
import { tex } from '../utils/textures.js';

import { lancet, marbleFloor, vault, damask } from './BallroomMaps.js';
import { layTable } from './Supper.js';
import { dressHall } from './GrandHall.js';

const tables = [[-14, -118], [-14, -128], [14, -118], [14, -128], [-8, -136], [8, -136]];
const X0 = -28, X1 = 28, Z0 = -146, Z1 = -110, H = 14;

export class Hall {
  constructor(ctx) {
    this.ctx = ctx;
    const M = materials();
    const { physics } = ctx;
    const g = this.group = new THREE.Group(); g.name = 'hall';
    ctx.scene.add(g);
    const cx = 0, cz = (Z0 + Z1) / 2, W = X1 - X0, D = Z1 - Z0;
    const stained = lancet();
    const floor = mesh(new THREE.PlaneGeometry(W,D).rotateX(-Math.PI/2),marbleFloor(stained,tables),0,.05,cz,{receive:true});
    const heaven = mesh(new THREE.PlaneGeometry(W,D).rotateX(Math.PI/2),vault(),0,13.32,cz);
    const wallMat = new THREE.MeshStandardMaterial({color:0x34204e,roughness:.51});
    const outer = new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.6, map: tex.marble() });
    const wall = (x, z, w, h, d, y = h / 2) => {
      const geo = new THREE.BoxGeometry(w, h, d);
      const inPos = z < cz; // inner face is +z for the back wall, -z for the front wall
      const m = new THREE.Mesh(geo, [outer, outer, outer, outer, inPos ? wallMat : outer, inPos ? outer : wallMat]);
      m.position.set(x, y, z); m.receiveShadow = true; m.castShadow = true; g.add(m);
      physics.box(x, z, w / 2, d / 2, 0, y - h / 2 < 0.5 ? -10 : y - h / 2, y + h / 2);
      return m;
    };
    // front wall with grand door
    wall(-15.5, Z1, 25, H, 0.8); wall(15.5, Z1, 25, H, 0.8);
    wall(0, Z1, 6, H - 7.5, 0.8, 7.5 + (H - 7.5) / 2);
    // back wall with hidden doorway at x=20
    wall(-5.4, Z0, 45.2, H, 0.8); wall(25.4, Z0, 5.2, H, 0.8); wall(20, Z0, 5.6, H - 3.6, 0.8, 3.6 + (H - 3.6) / 2);
    // side walls: pillars & tall glass windows
    const glass = new THREE.MeshPhysicalMaterial({ color: 0xffe2b0, roughness: 0.05, transparent: true, opacity: 0.3, emissive: 0x5a3a18, emissiveIntensity: 0.6, side: THREE.DoubleSide, depthWrite: false });
    const panes=[];
    for (const x of [X0, X1]) {
      for (let i = 0; i <= 6; i++) {
        const z = Z0 + i * D / 6;
        g.add(mesh(new THREE.BoxGeometry(1.0, H, 1.6), outer, x, H / 2, z, { shadow: true }));
        g.add(mesh(new THREE.BoxGeometry(1.1, 0.4, 1.7), M.gold, x, H - 0.4, z));
        if (i < 6) {
          const gz = z + D / 12;
          panes.push([new THREE.PlaneGeometry(D / 6 - 1.6, H - 1.6).rotateY(Math.PI / 2),mat4(x,(H-1.6)/2+.4,gz)]);
          // arched mullions
          g.add(mesh(new THREE.BoxGeometry(0.12, H - 1.6, 0.12), M.gold, x, (H - 1.6) / 2 + 0.4, gz));
          g.add(mesh(new THREE.BoxGeometry(0.12, 0.12, D / 6 - 1.6), M.gold, x, H * 0.62, gz));
          g.add(mesh(new THREE.TorusGeometry((D / 6 - 1.6) / 2, 0.08, 6, 20, Math.PI).rotateY(Math.PI / 2), M.gold, x, H - 3.2, gz));
        }
      }
      physics.box(x, cz, 0.5, D / 2, 0, -10, H);
    }
    // The panes do not overlap within each wall. Keep one draw per side for sorting.
    glass.forceSinglePass=true;
    for(const i of [0,6])g.add(new THREE.Mesh(merged(panes.slice(i,i+6)),glass));
    // facade: portico, pediment, dome
    const front = Z1 + 0.4;
    g.add(mesh(new THREE.BoxGeometry(40, 0.35, 8), M.marble, 0, 0.17, front + 4, { receive: true }));
    physics.surface((x, z) => (Math.abs(x) < 20 && z > front && z < front + 8 ? 0.35 : null), [-21, front - 1, 21, front + 9]);
    for (let i = 0; i < 10; i++) {
      const x = -18 + i * 4; if (Math.abs(x) < 3) continue;
      const c = column(10.5, 0.55); c.position.set(x, 0.35, front + 6.5); g.add(c);
      physics.circle(x, front + 6.5, 0.75);
    }
    g.add(mesh(new THREE.BoxGeometry(40, 1.2, 8.6), outer, 0, 11.9, front + 4.2));
    g.add(mesh(new THREE.BoxGeometry(40.4, 0.25, 8.8), M.gold, 0, 11.3, front + 4.2));
    const ped = new THREE.Shape(); ped.moveTo(-20.5, 0); ped.lineTo(20.5, 0); ped.lineTo(0, 5); ped.lineTo(-20.5, 0);
    const pedG = new THREE.ExtrudeGeometry(ped, { depth: 8.4, bevelEnabled: false }); pedG.translate(0, 12.5, front);
    g.add(mesh(pedG, outer, 0, 0, 0, { shadow: true }));
    const pedTitle = textPlane('星光宴会厅', 11, 2.0, { font: FONT_SERIF, size: 150, color: '#fff0c8', glow: 'rgba(255,190,110,1)', intensity: 1.5 });
    pedTitle.position.set(0, 14.2, front + 8.45); g.add(pedTitle);
    const gilt=[],pearls=[],bead=new THREE.SphereGeometry(.087,8,6);
    for(const s of [-1,1]){
      const molding=new THREE.BoxGeometry(21.3,.18,.28);
      molding.rotateZ(-s*Math.atan2(5,20.5));
      gilt.push([molding,mat4(10.25*s,17.50-2.5,front+8.43)]);
      for(let i=1;i<=32;i++){
        const x=i*.586;
        pearls.push([bead,mat4(x*s,17.13-x*5/20.5,front+8.53)]);
        gilt.push([new THREE.BoxGeometry(.24,.42,.18),mat4(x*s,12.11,front+8.55)]);
      }
      for(let i=0;i<=8;i++){
        const x=5.77+i*.92,r=.46-i*.04;
        gilt.push([new THREE.OctahedronGeometry(1,0),mat4(x*s,13.94-i*.095,front+8.46,0,new THREE.Vector3(.36,r*1.5,.18))]);
      }
    }
    gilt.push([new THREE.BoxGeometry(41,.15,.29),mat4(0,12.48,front+8.45)]);
    g.add(new THREE.Mesh(merged(gilt),M.gold),new THREE.Mesh(merged(pearls),M.emissiveGold));
    const dome = new THREE.SphereGeometry(10, 48, 20, 0, TAU, 0, Math.PI / 2);
    g.add(mesh(dome, new THREE.MeshPhysicalMaterial({ color: 0xf0d6a0, metalness: 0.9, roughness: 0.3 }), 0, H, cz, { shadow: true }));
    g.add(mesh(new THREE.CylinderGeometry(10.3, 10.3, 1.2, 48), outer, 0, H + 0.3, cz));
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 2.4, 16), M.windowGlow); lantern.position.set(0, H + 11, cz); g.add(lantern);
    g.add(mesh(new THREE.ConeGeometry(1.5, 2, 16), M.gold, 0, H + 13.2, cz));
    g.add(mesh(new THREE.BoxGeometry(W + 1, 0.8, D + 1), outer, 0, H + 0.4, cz));
    g.add(mesh(new THREE.BoxGeometry(W + 1.4, 0.25, D + 1.4), M.gold, 0, H + 0.85, cz));
    // grand doors
    this.doors = [];
    for (const s of [-1, 1]) {
      const pivot = new THREE.Group(); pivot.position.set(s * 3, 0, Z1 + 0.1);
      const leaf = mesh(new THREE.BoxGeometry(3, 7.4, 0.2), M.goldPattern, -s * 1.5, 3.7, 0);
      pivot.add(leaf);
        const panels=[];
        for(const y of [1.84,5.34]){
          panels.push([new THREE.BoxGeometry(2.52,3.14,.071),mat4(-s*1.5,y,.114)]);
        }
        pivot.add(new THREE.Mesh(merged(panels),M.velvetBlue));
        pivot.add(mesh(new THREE.OctahedronGeometry(.33,0),M.gold,-s*1.5,4.5,.21));
      pivot.add(mesh(new THREE.TorusGeometry(0.6, 0.06, 8, 24), M.emissiveGold, -s * 1.5, 4.5, 0.15));
      g.add(pivot); this.doors.push(pivot);
    }
    this.doorCollider = physics.box(0, Z1, 3, 0.3, 0, -10, 8);
    this.doorT = 0; this.doorTarget = 0;
    ctx.interact.add({ pos: new THREE.Vector3(0, 1.5, Z1 + 2), radius: 4.5, label: () => (this.doorTarget ? '关上宫殿大门' : '推开宫殿大门'), icon: '🏛️', action: () => this.toggleDoors() });
    ctx.interact.add({ pos: new THREE.Vector3(0, 1.5, Z1 - 2), radius: 4.5, label: () => (this.doorTarget ? '关上宫殿大门' : '推开宫殿大门'), icon: '🏛️', action: () => this.toggleDoors() });

    this.furnishings = new THREE.Group();
    this.furnishings.name = 'hall-interior';
    g.add(this.furnishings);
    this.furnishings.add(floor, heaven);
    this._interior();
    dressHall(this,stained);
    layTable(this,tables);
    this._secretRoom();
  }

  _interior() {
    const M = materials();
    const { physics } = this.ctx;
    const g = this.furnishings;
    // carpet to the throne
    g.add(mesh(new THREE.PlaneGeometry(4, 30).rotateX(-Math.PI / 2), damask(), 0, 0.07, -126));
    for (const x of [-2.05, 2.05]) g.add(mesh(new THREE.BoxGeometry(0.15, 0.03, 30), M.gold, x, 0.08, -126));
    // throne on a dais
    const T = new THREE.Vector3(0, 0, -142);
    for (let i = 0; i < 3; i++) g.add(mesh(new THREE.BoxGeometry(10 - i * 2, 0.3, 5 - i * 1), M.marble, T.x, 0.15 + i * 0.3, T.z + 0.5 - i * 0.3, { receive: true }));
    this.ctx.physics.surface((x, z) => {
      const dx = Math.abs(x - T.x), dz = z - (T.z + 0.5);
      for (let i = 2; i >= 0; i--) if (dx < (10 - i * 2) / 2 && Math.abs(dz + i * 0.3) < (5 - i) / 2) return 0.3 + i * 0.3;
      return null;
    }, [T.x - 6, T.z - 4, T.x + 6, T.z + 4]);
    const throne = new THREE.Group(); throne.position.set(T.x, 0.9, T.z - 0.6);
    throne.add(mesh(new THREE.BoxGeometry(1.8, 0.5, 1.4), M.velvet, 0, 0.55, 0));
    throne.add(mesh(new THREE.BoxGeometry(1.9, 0.3, 1.5), M.gold, 0, 0.2, 0));
    const back = new THREE.Shape(); back.moveTo(-0.9, 0); back.lineTo(0.9, 0); back.lineTo(0.9, 2.2); back.quadraticCurveTo(0.9, 3.4, 0, 3.6); back.quadraticCurveTo(-0.9, 3.4, -0.9, 2.2); back.lineTo(-0.9, 0);
    const bg = new THREE.ExtrudeGeometry(back, { depth: 0.3, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.1, bevelSegments: 3 });
    throne.add(mesh(bg, M.gold, 0, 0.6, -0.75));
    const inner = new THREE.Shape(); inner.moveTo(-0.7, 0); inner.lineTo(0.7, 0); inner.lineTo(0.7, 2.0); inner.quadraticCurveTo(0.7, 3.0, 0, 3.2); inner.quadraticCurveTo(-0.7, 3.0, -0.7, 2.0); inner.lineTo(-0.7, 0);
    throne.add(mesh(new THREE.ExtrudeGeometry(inner, { depth: 0.1, bevelEnabled: false }), M.velvet, 0, 0.8, -0.38));
    for (const x of [-0.95, 0.95]) { throne.add(mesh(new THREE.BoxGeometry(0.25, 0.6, 1.3), M.gold, x, 1.0, 0)); throne.add(mesh(new THREE.SphereGeometry(0.2, 12, 8), M.pearl, x, 1.35, 0.55)); }
    const crown = new THREE.Mesh(this.ctx.cake.starGeo, M.emissiveGold); crown.scale.setScalar(0.9); crown.position.set(0, 4.5, -0.6); throne.add(crown);
    g.add(throne);
    physics.box(T.x, T.z - 0.6, 1.0, 0.8, 0, -10, 4);
    this.ctx.interact.add({ pos: new THREE.Vector3(T.x, 1.5, T.z + 1.0), radius: 2.8, label: '坐上寿星宝座', icon: '👑', action: () => { this.ctx.player.sit(new THREE.Vector3(T.x, 1.55, T.z - 0.36), Math.PI, { exit: new THREE.Vector3(0,.9,-140.74), pitch: .133 }); this.ctx.progress.activity('throne'); this.ctx.ui.toast('👑 今天，你是整个王国的主角'); } });
    this.chandeliers = [];
    for (const z of [-121, -137]) { const l = new THREE.PointLight(0xffd9a8, 45, 32, 1.5); l.position.set(0, H - 4, z); g.add(l); }

    // round banquet tables
    const cg = chairGeometries();
    const chairs = [];

    for (const [x, z] of tables) {
      g.add(mesh(new THREE.CylinderGeometry(1.7, 1.9, 0.78, 32), M.clothPlain, x, 0.39, z, { receive: true, shadow: true }));
      g.add(mesh(new THREE.CylinderGeometry(1.72, 1.72, 0.03, 32), M.ribbonGold, x, 0.79, z));
      physics.circle(x, z, 2.0, -10, 1);
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * TAU;
        chairs.push(mat4(x + Math.sin(a) * 2.4, 0, z + Math.cos(a) * 2.4, a + Math.PI));
      }
    }
    g.add(instanced(cg.frame, M.gold, chairs));
    g.add(instanced(cg.seat, M.velvetBlue, chairs));
    const ccandles=[];
    for (const [x,z] of tables) for(let i=0;i<3;i++) {
      const a=i*TAU/3+.5; ccandles.push(mat4(x+.9*Math.cos(a),.96,z+.9*Math.sin(a)));
    }
    g.add(instanced(new THREE.CylinderGeometry(0.04, 0.04, 0.3, 12), M.white, ccandles));

    // dessert buffet along the east wall
    g.add(mesh(new THREE.BoxGeometry(2.2, 0.9, 14), M.cloth, 25.5, 0.45, -124, { receive: true }));
    physics.box(25.5, -124, 1.2, 7, 0, -10, 1.2);
    for (const z of [-128, -120]) {
      for (const [r, y, h] of [[0.5, 0.9, 0.4], [0.38, 1.3, 0.35], [0.26, 1.65, 0.3]]) g.add(mesh(new THREE.CylinderGeometry(r, r, h, 32), M.creamWhite, 25.5, y + h / 2, z));
      g.add(mesh(new THREE.SphereGeometry(0.1, 12, 8), M.strawberry, 25.5, 2.05, z));
    }
    // sofa lounge
    for (const [x, z, ry] of [[-22, -116, Math.PI / 2], [-22, -124, Math.PI / 2]]) {
      const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = ry;
      s.add(mesh(new THREE.BoxGeometry(3.2, 0.5, 1.2), M.velvet, 0, 0.45, 0));
      s.add(mesh(new THREE.CapsuleGeometry(0.3, 2.6, 4, 12).rotateZ(Math.PI / 2), M.velvet, 0, 0.95, -0.45));
      for (const xx of [-1.5, 1.5]) s.add(mesh(new THREE.CapsuleGeometry(0.25, 0.6, 4, 10).rotateX(Math.PI / 2), M.velvet, xx, 0.8, 0));
      s.add(mesh(new THREE.BoxGeometry(3.3, 0.15, 1.3), M.gold, 0, 0.15, 0));
      g.add(s);
      physics.box(x, z, 0.65, 1.65, 0, -10, 1.2);
      this.ctx.interact.add({ pos: new THREE.Vector3(x + 1.2, 1, z), radius: 2.2, label: '坐在丝绒沙发上', icon: '🛋️', action: () => this.ctx.player.sit(new THREE.Vector3(x + 0.1, 0.75, z), -ry, {exit:new THREE.Vector3(x+1.35,0,z)}) });
    }
    g.add(mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.06, 32), M.marble, -19.5, 0.5, -120));
    g.add(mesh(new THREE.CylinderGeometry(0.1, 0.3, 0.5, 12), M.gold, -19.5, 0.25, -120));

    // music stage with grand piano
    const P = this.pianoPos = new THREE.Vector3(-17, 0, -139);
    g.add(mesh(new THREE.CylinderGeometry(6, 6.2, 0.6, 48, 1, false, -Math.PI/2, Math.PI), M.marbleDark, P.x, 0.3, P.z - 1.5));
    this.ctx.physics.surface((x, z) => { const dx = x - P.x, dz = z - (P.z - 1.5); return Math.hypot(dx, dz) < 6 && dz > 0 ? 0.6 : null; }, [P.x - 7, P.z - 2, P.x + 7, P.z + 6]);
    const piano = new THREE.Group(); piano.position.set(P.x, 0.6, P.z + 1.2); piano.rotation.y = 0.5;
    const ps = new THREE.Shape();
    ps.moveTo(-0.75, 0); ps.lineTo(0.75, 0); ps.lineTo(0.75, 1.0); ps.bezierCurveTo(0.75, 1.9, 0.2, 1.6, 0.1, 2.3); ps.bezierCurveTo(0.0, 2.6, -0.75, 2.6, -0.75, 2.2); ps.lineTo(-0.75, 0);
    const pb = new THREE.ExtrudeGeometry(ps, { depth: 0.35, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03 });
    pb.rotateX(Math.PI / 2); pb.translate(0, 1.0, 0);
    const lacquer = new THREE.MeshPhysicalMaterial({ color: 0xf3edf0, roughness: 0.12, clearcoat: 1, metalness: 0.05 });
    this.piano=piano;
    piano.add(mesh(pb, lacquer, 0, 0, 0, { shadow: true }));
    const lid = new THREE.ExtrudeGeometry(ps, { depth: 0.03, bevelEnabled: false }); lid.rotateX(Math.PI / 2);
    const lidM = mesh(lid, lacquer, 0.75, 1.02, 0); lidM.rotation.z = -0.7; lidM.position.x = 0.75; lidM.geometry.translate(-0.75, 0, 0); piano.add(lidM);
    for (const [x, z] of [[-0.6, 0.15], [0.6, 0.15], [-0.3, 2.2]]) piano.add(mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.65, 10), lacquer, x, 0.33, z));
    const keysW = [], keysB = [];
    for (let i = 0; i < 26; i++) keysW.push(mat4(-0.72 + i * 0.0575, 0.66, -0.12));
    for (let i = 0; i < 25; i++) if ([0, 1, 3, 4, 5].includes(i % 7)) keysB.push(mat4(-0.69 + i * 0.0575, 0.69, -0.07));
    piano.add(instanced(new THREE.BoxGeometry(0.052, 0.03, 0.26), M.white, keysW));
    piano.add(instanced(new THREE.BoxGeometry(0.03, 0.04, 0.15), M.dark, keysB));
    piano.add(mesh(new THREE.BoxGeometry(0.9, 0.08, 0.4), M.velvet, 0, 0.5, -0.75));
    g.add(piano);
    physics.circle(P.x + 0.4, P.z + 2.2, 1.3, -10, 2.5);
    this.ctx.interact.add({ pos: new THREE.Vector3(P.x + 0.2, 1.3, P.z + 0.1), radius: 3, label: '弹奏三角钢琴', icon: '🎹', action: () => this.ctx.ui.openPiano() });
    // harp & music stands as stage dressing
    const harp = new THREE.Group(); harp.position.set(P.x + 3, 0.6, P.z+.69); harp.rotation.y=Math.PI/2;
    const hc = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1.8, 0.1), new THREE.Vector3(0.3, 2.0, 0.9), new THREE.Vector3(0, 0.3, 1.0)]);
    harp.add(new THREE.Mesh(new THREE.TubeGeometry(hc, 30, 0.06, 8), M.gold));
    for (let i = 0; i < 12; i++) harp.add(mesh(new THREE.CylinderGeometry(0.005, 0.005, 1.6 - i * 0.1, 4), M.bulbWhite, 0, 0.9 - i * 0.03, 0.12 + i * 0.07));
    this.harp = harp; g.add(harp);

    // hidden bookshelf with glowing book (secret passage trigger)
    const B = this.shelfPos = new THREE.Vector3(20, 0, Z0 + 0.7);
    const shelf = new THREE.Group(); shelf.position.copy(B);
    shelf.add(mesh(new THREE.BoxGeometry(5.2, 3.6, 0.16), M.wood, 0, 1.8, -0.19, { shadow: true }));
    for (let r = 0; r < 4; r++) shelf.add(mesh(new THREE.BoxGeometry(5, 0.06, 0.55), M.gold, 0, 0.3 + r * 0.85, 0.05));
    const books = [], bc = [];
    for (let r = 0; r < 4; r++) for (let i = 0; i < 24; i++) { const h = rr(0.5, 0.75); books.push(mat4(-2.35 + i * 0.2, 0.33 + r * 0.85 + h / 2, 0.08, 0, new THREE.Vector3(1, h / 0.7, 1))); bc.push(new THREE.Color([0x6a1f36, 0x1f2f6a, 0x2a5a3a, 0x8a6a2a, 0x4a2a6a][(i * 7 + r) % 5])); }
    shelf.add(instanced(new THREE.BoxGeometry(0.17, 0.7, 0.4), new THREE.MeshStandardMaterial({ roughness: 0.6 }), books, { colors: bc }));
    const magicBook = mesh(new THREE.BoxGeometry(0.2, 0.7, 0.42), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.75, 0.4).multiplyScalar(2) }), 1.15, 1.2 + 0.35, 0.181);
    shelf.add(magicBook);
    const bg2 = glowSprite(0xffc070, 1.2, 0.6); bg2.position.set(1.15, 1.55, 0.4); shelf.add(bg2);
    g.add(shelf);
    this.shelf = shelf; this.shelfT = 0; this.shelfTarget = 0;
    this.shelfCollider = physics.box(B.x, B.z, 2.6, 0.35, 0, -10, 4);
    this.ctx.interact.add({ pos: new THREE.Vector3(B.x + 1.1, 1.5, B.z + 1.2), radius: 2.5, label: () => (this.shelfTarget ? '书架已经打开' : '抽出那本发光的书'), icon: '📖', action: () => this.openShelf() });
  }

  _secretRoom() {
    const M = materials();
    const { physics } = this.ctx;
    let g = this.group;
    const cx = 20, cz = Z0 - 6, w = 12, d = 11, h = 6;
    g.add(mesh(new THREE.PlaneGeometry(w, d+.55).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x3e2e66, roughness: 0.15, clearcoat: 1 }), cx, 0.05, cz+.274));
    g.add(mesh(new THREE.PlaneGeometry(w, d).rotateX(Math.PI / 2), M.velvetBlue, cx, h, cz));
    const wm = new THREE.MeshStandardMaterial({ color: 0x5e4486, roughness: 0.8 });
    const wl = (x, z, ww, dd) => { g.add(mesh(new THREE.BoxGeometry(ww, h, dd), wm, x, h / 2, z)); physics.box(x, z, ww / 2, dd / 2, 0, -10, h); };
    wl(cx - w / 2, cz, 0.6, d); wl(cx + w / 2, cz, 0.6, d); wl(cx, cz - d / 2, w, 0.6);
    // roof cap from outside
    g.add(mesh(new THREE.BoxGeometry(w + 0.6, 0.4, d + 0.6), new THREE.MeshStandardMaterial({ color: 0xf4efe6, map: tex.marble() }), cx, h + 0.2, cz));
    // disco ball & neon sign
    g=this.furnishings;
    this.disco = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 2), new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: 0.05, flatShading: true }));
    this.disco.position.set(cx, h - 1.2, cz); g.add(this.disco);
    const neon = textPlane('SURPRISE!  生日快乐', 9, 1.2, { font: FONT_SERIF, size: 120, color: '#ffd1ec', glow: 'rgba(255,80,200,1)', glowBlur: 40, intensity: 2 });
    neon.position.set(cx, 3.8, cz - d / 2 + 0.81); g.add(neon);
    this.discoLight = new THREE.PointLight(0xff66cc, 90, 14, 1.5); this.discoLight.position.set(cx, h - 2, cz); g.add(this.discoLight);
    // spots on the walls (moving reflections)
    const spotsG = new THREE.BufferGeometry();
    const sp = new Float32Array(120 * 3); spotsG.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    this.spotDirs = Array.from({ length: 120 }, () => new THREE.Vector3(rr(-1, 1), rr(-0.7, 0.3), rr(-1, 1)).normalize());
    this.spots = new THREE.Points(spotsG, new THREE.PointsMaterial({ size: 0.25, color: 0xffd0f0, map: tex.glow(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.spots.frustumCulled = false; g.add(this.spots);
    this.roomCenter = new THREE.Vector3(cx, 0, cz);
    // treasure chest with the secret letter
    const chest = giftBox(1.4, 1.0, 1.0, 0x7a1f3a, 0xf0c983);
    chest.position.set(cx, 0, cz - 2.5); g.add(chest);
    this.chest = chest;
    physics.box(cx, cz - 2.5, 0.8, 0.6, 0, -10, 1.2);
    this.ctx.interact.add({ pos: new THREE.Vector3(cx, 1, cz - 1.2), radius: 2.5, label: '打开秘密宝箱', icon: '💌', action: () => this.openChest() });
    // confetti cannon
    g.add(mesh(new THREE.CylinderGeometry(0.3, 0.45, 1.4, 20).rotateX(-0.6), M.roseGold, cx - 4, 0.8, cz + 2));
    this.ctx.interact.add({ pos: new THREE.Vector3(cx - 4, 1, cz + 2), radius: 2.5, label: '点燃彩带礼炮', icon: '🎉', action: () => { this.ctx.confetti.burst(new THREE.Vector3(cx - 4, 1.5, cz + 2), 400, { speed: 6, up: 9 }); this.ctx.audio.sfx('pop'); this.ctx.progress.activity('cannon'); } });
  }

  toggleDoors() { this.doorTarget = this.doorTarget ? 0 : 1; this.ctx.audio.sfx(this.doorTarget ? 'door' : 'doorClose'); if (this.doorTarget) this.ctx.progress.activity('hallDoor'); }
  openShelf() {
    if (this.shelfTarget) return;
    this.shelfTarget = 1;
    this.ctx.audio.sfx('secret');
    this.ctx.ui.toast('📖 书架缓缓移开……一条秘密通道出现了！');
    this.ctx.progress.discover('passage');
  }
  openChest() {
    if (this.chestOpen) { this.ctx.ui.showLetter(this.ctx.config.data.letters[2] || this.ctx.config.data.letters[0]); return; }
    this.chestOpen = true;
    this.ctx.audio.sfx('gift');
    const lid = this.chest.userData.lid;
    const t0 = performance.now();
    const step = () => { const k = Math.min(1, (performance.now() - t0) / 1200); lid.rotation.x = -easeInOutCubic(k) * 1.9; lid.position.z = -easeInOutCubic(k) * 0.4; if (k < 1) requestAnimationFrame(step); };
    step();
    this.ctx.magic.burst(this.chest.position.clone().setY(1.4), 160, { speed: 4, color: [[1, 0.85, 0.5], [1, 0.6, 0.85]], life: 2, size: 0.18, up: 3 });
    this.ctx.progress.discover('secretRoom');
    setTimeout(() => this.ctx.ui.showLetter(this.ctx.config.data.letters[2] || this.ctx.config.data.letters[0]), 900);
  }
  update(dt, t) {
    // Keep the exterior and doors on the skyline, skip the dining room behind opaque walls.
    const eye = this.ctx.camera.position;
    this.furnishings.visible = eye.y < 16 && Math.abs(eye.x) < 37 && eye.z > -167 && eye.z < (this.doorT > 0 ? -53 : -99);
    if (this.doorT !== this.doorTarget) {
      this.doorT = Math.min(1, Math.max(0, this.doorT + Math.sign(this.doorTarget - this.doorT) * dt / 2));
      const e = easeInOutCubic(this.doorT);
      this.doors[0].rotation.y = -e * 1.6; this.doors[1].rotation.y = e * 1.6;
      this.doorCollider.on = this.doorT < 0.6;
    }
    if (this.shelfT < this.shelfTarget) {
      this.shelfT = Math.min(1, this.shelfT + dt / 3);
      this.shelf.position.x = this.shelfPos.x - easeInOutCubic(this.shelfT) * 5.4;
      this.shelfCollider.on = this.shelfT < 0.7;
      if (this.shelfT >= 1) this.ctx.physics.box(this.shelf.position.x, this.shelf.position.z, 2.6, 0.35, 0, -10, 4);
    }
    this.chandeliers.forEach((c, i) => (c.rotation.y = (this.ctx.reduceMotion || this.ctx.atmo.get('reduceMotion') ? 0 : t) * 0.05 * (i % 2 ? 1 : -1)));
    // secret room vibes, only when nearby
    if (this.ctx.player.pos.distanceTo(this.roomCenter) < 30) {
      this.disco.rotation.y = t * 0.8;
      this.discoLight.color.setHSL((t * 0.15) % 1, 0.8, 0.6);
      const p = this.spots.geometry.attributes.position;
      const ry = t * 0.8, c = Math.cos(ry), s = Math.sin(ry);
      this.spotDirs.forEach((d, i) => {
        const x = d.x * c - d.z * s, z = d.x * s + d.z * c;
        const k = Math.min(5.7 / Math.max(Math.abs(x), 1e-3), 5.2 / Math.max(Math.abs(z), 1e-3), 4.6 / Math.max(Math.abs(d.y), 1e-3));
        p.setXYZ(i, this.disco.position.x + x * k * 0.98, Math.max(0.1, this.disco.position.y + d.y * k * 0.98), this.disco.position.z + z * k * 0.98);
      });
      p.needsUpdate = true;
    }
  }
}
