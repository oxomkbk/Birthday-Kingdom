import { dressTable } from './Bonbons.js';
// A walkable fair on the two lawns flanking the entrance. Local +Z points toward the avenue.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mat4, mesh, textPlane, stringLightCurve, balloonGeometry, giftBox, skyLanternGeometry } from './props.js';
import { materials } from './materials.js';
import { TAU, FONT_CALLI, mulberry32 } from '../utils/util.js';

export { Kit, group, sign, bunting, canopy };
const V = (x,y,z) => new THREE.Vector3(x,y,z);
const GOLD = 0xf8b643, CREAM = 0xffecd0, PINK = 0xff406e, BLUE = 0x4ddff2, NAVY = 0x211440;
const palette = [PINK, GOLD, BLUE, 0xab78ff, 0xff93bf, 0x71edbd];
const TICKETS = [
  ['band','兔兔音乐台','🥁','点歌，和兔兔乐队一起跳舞',-21,64,4.5],
  ['cups','旋转茶杯','☕','坐上星光旋转茶杯',21,64,5.6],
  ['box','惊喜礼盒','🎁','拆开会唱歌的礼物',-18,83,2.8],
  ['lights','心愿灯铺','🏮','放飞一片心愿灯',22,83,2.6],
];
const MELODY = [[60,3],[60,1],[62,4],[60,4],[65,4],[64,8],[60,3],[60,1],[62,4],[60,4],[67,4],[65,8],
  [60,3],[60,1],[72,4],[69,4],[65,4],[64,4],[62,8],[70,3],[70,1],[69,4],[65,4],[67,4],[65,8]];
const cube = new THREE.BoxGeometry(), globe = new THREE.SphereGeometry(1,14,10);
const bulb = new THREE.IcosahedronGeometry(1,0);
const cylinder = new THREE.CylinderGeometry(1,1,1,20);
const trim = new THREE.TorusGeometry(1,.033,6,38).rotateX(Math.PI/2);
const heart = new THREE.Shape();
heart.moveTo(0,-.82); heart.bezierCurveTo(-2.1,.56,-.44,1.26,0,.53);
heart.bezierCurveTo(.44,1.26,2.1,.56,0,-.82);
const heartGeo = new THREE.ExtrudeGeometry(heart,{depth:.12,bevelSize:.035,bevelThickness:.03,bevelSegments:1,curveSegments:10});
function group(parent,x=0,y=0,z=0,ry=0) {
  const o = new THREE.Group(); parent.add(o); o.position.set(x,y,z); o.rotation.y=ry; return o;
}

// Bake each rigid assembly into at most three draws. Decorations retain per-vertex colours.
class Kit {
  constructor(materials) { this.mats=materials; this.parts=[[],[],[]]; }
  add(geo,c,x,y,z,s=1,kind=0,ry=0,rx=0,rz=0) {
    const g = geo.clone();
    g.applyMatrix4(mat4(x,y,z,ry,Array.isArray(s) ? V(...s) : s,rx,rz));
    const col=new THREE.Color(c), colors=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<colors.length;i+=3) col.toArray(colors,i);
    g.setAttribute('color',new THREE.BufferAttribute(colors,3));
    this.parts[kind].push(g);
  }
  box(c,x,y,z,w,h,d,kind=0) { this.add(cube,c,x,y,z,[w,h,d],kind); }
  disk(c,x,y,z,r,h,kind=0) { this.add(cylinder,c,x,y,z,[r,h,r],kind); }
  ring(c,x,y,z,r,kind=1) { this.add(trim,c,x,y,z,r,kind); }
  light(x,y,z,r=.075,c=0xffb451) { this.add(bulb,c,x,y,z,r,2); }
  finish(parent) {
    this.parts.forEach((list,k)=>{
      if (!list.length) return;
      const g=mergeGeometries(list.map(o=>o.index ? o.toNonIndexed() : o));
      const obj=new THREE.Mesh(g,this.mats[k]);
      obj.castShadow=k===0; obj.receiveShadow=k!==2;
      obj.userData.baked=true; parent.add(obj);
    });
  }
}

function sign(parent,label,w,height,z=0) {
  const frame=mesh(new THREE.BoxGeometry(w+.22,1.12,.16),materials().gold,0,height,z);
  parent.add(frame,mesh(new THREE.BoxGeometry(w,.96,.18),materials().velvetBlue,0,height,z));
  const lettering=textPlane(label,w-.34,.86,{font:FONT_CALLI,size:144,weight:400,color:'#ffe2a0',intensity:2.8,glowBlur:10});
  lettering.position.set(0,height,z+.103); parent.add(lettering);
}

function bunting(kit,from,to,sag) {
  const curve=stringLightCurve(from,to,sag);
  kit.add(new THREE.TubeGeometry(curve,18,.022,4),GOLD,0,0,0,1,1);
  const n=Math.max(4,Math.round(curve.getLength()/.84));
  for(let i=1;i<n;i++){
    const p=curve.getPoint(i/n), tangent=curve.getTangent(i/n);
    kit.light(p.x,p.y-.06,p.z,.105);
    const w=V(tangent.x,0,tangent.z).normalize().multiplyScalar(.34);
    const a=p.clone().sub(w), b=p.clone().add(w), tip=p.clone().add(V(.08,-.78,.14));
    const flag=new THREE.BufferGeometry().setFromPoints([a,tip,b,b,tip,a]);
    flag.computeVertexNormals();
    flag.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(12),2));
    kit.add(flag,palette[i%6],0,-.14,0);
  }
}

function canopy(k,r,y,c) {
  const shape=[[r,y],[r*.89,y+.31],[r*.51,y+.73],[r*.15,y+1.55],[.08,y+2.1]];
  for(let i=0;i<20;i++){
    const a=i*TAU/20;
    const g=new THREE.LatheGeometry(shape.map(p=>new THREE.Vector2(...p)),3,a,TAU/20);
    const color=i%2 ? c : CREAM;
    k.add(g,color,0,0,0);
    const b=a+TAU/40, x=Math.sin(b)*r,z=Math.cos(b)*r;
    k.add(globe,color,x,y-.1,z,[r*.161,.33,.095],0,b);
    k.light(x*1.03,y-.25,z*1.03,.112);
  }
  k.ring(GOLD,0,y,0,r);
  const arch=new THREE.TorusGeometry(1,.038,4,14,Math.PI);
  for(let j=0;j<20;j++){
    const a=(j+.5)*TAU/20,x=r*Math.sin(a),z=r*Math.cos(a);
    k.add(arch,GOLD,x,y-.02,z,[r*.154,.42,.16],1,a,0,Math.PI);
    k.add(new THREE.OctahedronGeometry(1,0),0xffe4ac,x,y-.51,z,[.057,.145,.057],2);
  }
  k.disk(GOLD,0,y+2.53,0,.057,1.22,1);
  k.add(heartGeo,GOLD,0,y+3.22,0,.52,2);
}

export class LawnParty {
  constructor(ctx){
    this.ctx=ctx;
    this.rng=mulberry32(7436);
    const paint = new THREE.MeshStandardMaterial({vertexColors:true,roughness:.39,side:THREE.DoubleSide});
    const metal = new THREE.MeshStandardMaterial({vertexColors:true,roughness:.24,metalness:.72});
    const neon = new THREE.MeshBasicMaterial({vertexColors:true});
    this.mats=[paint,metal,neon];
    this.pastry=[];
    this.stations=[]; this.guests=[]; this.clock=0; this.cooldown=0;
    for (const [id,title,icon,action,x,z,reach] of TICKETS) {
      const side=-Math.sign(x), yaw=side*Math.PI/2;
      const root=group(ctx.scene,x,0,z,yaw); root.name='fair-'+id;
      ctx.engine.addCull(root,V(x,3,z),14);
      const front=V(x+side*reach,1.45,z);
      const station={id,title,icon,action,root,front,side,spawn:V(front.x+side*3.75,0,z)};
      this.stations.push(station);
      const k=new Kit(this.mats);
      this[id](root,k);
      k.finish(root);
      ctx.interact.add({pos:front,radius:4.4,icon,label:()=>action+(this.stamped(id)?'  ✓':''),action:()=>this.play(station)});
      const lamp=new THREE.PointLight(id==='cups'?0xffadcd:0xffc67d,105,14,1.85);
      lamp.position.set(0,3.65,reach*.68); root.add(lamp);
      ctx.lighting.lamp(front.x,3.5,z+3.4,7,id==='band'?0xf851a1:0xff9851);
      ctx.lighting.pool(x,z,11,[103,64,244],.78);
    }
    this.picnics();
    this.garlands();
  }
  stamped(id){return this.ctx.progress.acts['fair_'+id];}
  get count(){return this.stations.filter(s=>this.stamped(s.id)).length;}
  async visit(id){
    const c=this.ctx, s=this.stations.find(o=>o.id===id);
    if(!s || c.ceremony.running || c.app.introRunning) return;
    c.ui.togglePanel(false);
    await c.ui.fade(1,270);
    if(c.secrets.inRealm){c.secrets.inRealm=false;c.secrets.realm.visible=false;}
    c.player.teleport(s.spawn,s.side*Math.PI/2);
    c.player.pitch=.17;
    c.ui.fade(0,400);
  }

  band(root,k) {
    const c=this.ctx;
    c.physics.box(-21,64,5.5,1.9,root.rotation.y,-1,2,'band');
    k.box(NAVY,0,.56,0,11.5,1.12,4);
    k.box(GOLD,0,1.11,0,11.55,.1,4.08,1);
    k.box(0x651648,0,3.52,-1.96,10.9,4.7,.2);
    for(let i=-14;i<=14;i++){
      k.add(cylinder,i%2?0xa91248:0xc41654,i*.369,3.49,-1.79,[.245,4.76,.26]);
      k.light(i*.39,.89,2.04);
    }
    for(const side of [-1,1]){
      k.disk(GOLD,side*5.53,3.35,0,.11,6.7,1);
      k.light(side*5.53,6.78,0,.27);
      k.box(NAVY,side*4.35,2.46,1,1.65,2.65,1.2);
      for (const [y,r] of [[1.97,.61],[3.19,.39]]) {
        k.add(cylinder,0x100f28,side*4.35,y,1.64,[r,.16,r],0,0,Math.PI/2);
        k.add(trim,side===1?PINK:BLUE,side*4.35,y,1.75,r,2,0,Math.PI/2);
        k.add(globe,0x57456f,side*4.35,y,1.75,[r*.46,r*.46,.10],1);
      }
    }
    bunting(k,V(-5.53,6.7,0),V(5.53,6.7,0),1.14);
    sign(root,'兔 兔 音 乐 台',5.8,5.16,-1.2);
    for (let i=-1;i<=1;i++){
      const dancer=group(root,i*2.28,1.16,.63);
      this.guests.push(dancer);
      const d=new Kit(this.mats), color=i===0?PINK:i===-1?BLUE:0xffa623;
      for(const s of [-1,1]){
        d.add(globe,CREAM,.32*s,2.1,0,[.22,.64,.22],0,0,0,-s*.19);
        d.add(globe,0xff8c96,.32*s,2.1,.12,[.14,.51,.12],0,0,0,-s*.19);
        d.add(globe,CREAM,.29*s,.19,.14,[.28,.19,.34]);
        d.add(globe,CREAM,.54*s,.89,.12,[.23,.37,.22],0,0,0,-s*.64);
        d.add(globe,NAVY,.255*s,1.52,.57,.079);
        d.add(globe,0xff808c,.414*s,1.34,.479,[.123,.075,.065]);
      }
      d.add(globe,color,0,.67,0,[.55,.63,.47]);
      d.add(globe,CREAM,0,1.47,0,[.75,.65,.61]);
      d.add(globe,0x762736,0,1.38,.612,[.078,.054,.047]);
      d.add(new THREE.ConeGeometry(.34,.8,18),color,0,2.4,.16);
      d.light(0,2.82,.16,.12);
      d.add(heartGeo,0xffd36b,0,.83,.472,.23,2);
      if (i) {
        d.disk(color,0,.7,.84,.58,.61);
        d.disk(CREAM,0,1.03,.84,.58,.06);
        d.ring(GOLD,0,1.05,.84,.59); d.ring(GOLD,0,.41,.84,.59);
      } else {
        d.disk(0x3f295d,.37,.64,.72,.045,1.28);
        d.add(globe,GOLD,.37,1.28,.72,.155,1);
      }
      d.finish(dancer);
    }
    this.floor=new THREE.ShaderMaterial({
      uniforms:{beat:{value:0},level:{value:0}},
      vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform float beat,level;varying vec2 v;
        void main(){vec2 uv=v*vec2(10.,5.), id=floor(uv);vec2 p=abs(fract(uv)-.5);
        float d=length(id-vec2(4.5,2.));
        vec3 c=.5+.5*cos(vec3(.2,2.4,4.7)+d*1.45-beat);
        gl_FragColor=vec4(vec3(.028,.012,.06)+c*c*(.63+level)*(1.-smoothstep(.43,.481,max(p.x,p.y))),1.);}`
    });
    root.add(mesh(new THREE.PlaneGeometry(10,5).rotateX(-Math.PI/2),this.floor,0,.18,4.56));
    k.box(NAVY,0,.079,4.56,10.12,.18,5.13);
    c.physics.surface((x,z)=>x>=-19 && x<=-13.88 && Math.abs(z-64)<=5.06 ? .18 : null,[-19,58.94,-13.88,69.06]);
  }

  cups(root,k) {
    this.ctx.physics.circle(21,64,5,-1,2,'cups');
    k.disk(NAVY,0,.27,0,5.2,.54); k.ring(GOLD,0,.47,0,5.18);
    k.disk(0xb24679,0,.55,0,5.05,.14);
    k.disk(GOLD,0,2.87,0,.28,4.8,1);
    for(let i=0;i<60;i++) k.light(5.24*Math.cos(i*TAU/60),.24,5.24*Math.sin(i*TAU/60),.077,i%2?BLUE:PINK);
    canopy(k,5.34,5.23,0xc73571);
    sign(root,'星 光 茶 杯',4,4.32,4.36);
    this.wheel=group(root);
    const ride=new Kit(this.mats);
    const cupGeo=new THREE.LatheGeometry([[0,.03],[.57,.03],[.72,.22],[.91,.59],[1,.99],[1,1.17],[.92,1.17],[.85,.7],[.57,.34],[0,.34]].map(p=>new THREE.Vector2(...p)),30);
    for(let i=0;i<6;i++){
      const a=i*TAU/6,x=Math.sin(a)*3.21,z=Math.cos(a)*3.21;
      ride.disk(CREAM,x,.71,z,1.36,.12);
      ride.ring(GOLD,x,.78,z,1.31);
      ride.add(cupGeo,palette[i],x,.78,z);
      ride.add(new THREE.TorusGeometry(.36,.092,8,22),GOLD,x+Math.cos(a)*1.09,1.48,z-Math.sin(a)*1.09,1,1,a);
      ride.ring(GOLD,x,1.96,z,1.01);
      ride.ring(GOLD,x,1.834,z,1.002);ride.ring(GOLD,x,.968,z,.712);
      for(let n=0;n<28;n++){
        const a0=n*TAU/28;
        ride.add(bulb,CREAM,x+Math.sin(a0)*.998,1.737+.056*Math.cos(a0*6),z+Math.cos(a0)*.998,.032);
      }
      ride.add(heartGeo,CREAM,x+Math.sin(a)*.977,1.57,z+Math.cos(a)*.977,.32,0,a);
      for(let j=0;j<9;j++) ride.light(x*.5,.78+j*.495,z*.5,.071);
      ride.disk(GOLD,x*.5,2.93,z*.5,.033,4.66,1);
    }
    ride.finish(this.wheel);
  }
  box(root,k) {
    this.ctx.physics.circle(-18,83,2,-1,2.8,'gift');
    k.disk(NAVY,0,.21,0,2.65,.42);
    k.ring(GOLD,0,.43,0,2.62);
    const surprise=giftBox(2.95,2.4,2.95,0xd82259,GOLD);
    surprise.position.y=.44; root.add(surprise);
    this.lid=surprise.userData.lid; this.lidY=this.lid.position.y;
    this.prize=mesh(heartGeo,materials().bulbPink,0,2,0); this.prize.visible=false;
    root.add(this.prize);
    for(const s of [-1,1]) k.disk(GOLD,s*2.3,2.7,-1.5,.088,5.4,1);
    sign(root,'惊 喜 礼 盒',5,5.3,-1.5);
    for(let i=0;i<26;i++) k.light(Math.sin(i*TAU/26)*2.67,.2,Math.cos(i*TAU/26)*2.67);
  }
  lights(root,k) {
    this.ctx.physics.box(22,83,3,1.05,root.rotation.y,-1,1.2,'wishes');
    k.box(0x75234b,0,.6,0,6,1.2,2);
    k.box(GOLD,0,1.23,0,6.25,.13,2.24,1);
    for(const s of [-1,1]) k.disk(GOLD,s*2.83,2.04,0,.09,4.08,1);
    k.box(0x683656,0,4,0,6.5,.17,1.8);
    sign(root,'心 愿 灯 铺',4.9,4.33,.98);
    const g=skyLanternGeometry();
    for(let i=0;i<7;i++) {
      const x=(i-3)*.792, y=2.63-.21*(i%2);
      k.disk(GOLD,x,3.52,0,.018,1.04,1);
      k.add(g,i%2?0xff6a28:0xffb451,x,y,0,.86,2);
      for(const dy of [.015,.66]) k.disk(GOLD,x,y+dy,0,.25,.065,1);
      k.add(g,i%2?0xfc4481:0xff953b,x,1.32,.52,.65);
      k.light(x,1.71,.51,.12);
    }
    bunting(k,V(-3,1.13,1.07),V(3,1.13,1.07),.44);
  }

  garlands(){
    for(const side of [-1,1]){
      const root=group(this.ctx.scene); root.name='lawn-garlands';
      const k=new Kit(this.mats);
      const points=[[8,54],[25,54],[32,66],[33,80],[24,92],[8,92]];
      for(const z of [64,83]){
        for(let i=0; i<8; i++){
          const x=side*(3.22+i*1.41);
          k.box(i%2?0xb1999b:0xf4c6a0,x,.027,z,1.3,.12,2.68);
          for(const dz of [-1.21,1.21]) k.light(x,.09,z+dz,.063);
        }
      }
      let last;
      for(const [x,z] of points){
        const p=V(side*x,6.7,z);
        k.disk(GOLD,p.x,3.32,z,.069,6.64,1);
        k.light(p.x,6.7,z,.19);
        if(last) bunting(k,last,p,2.26);
        this.ctx.physics.circle(p.x,z,.12,-1,7);
        this.ctx.lighting.lamp(p.x,6.7,z,7);
        last=p;
      }
      k.finish(root);
    }
  }

  picnics(){
    const c=this.ctx;
    // Small clusters at walking distance from the surrounding radial paths.
    for(const [x,z] of [[-33,77],[34,78],[-70,30],[69,29],[-68,-32],[68,-32],[-31,-77],[31,-78],[-33,119],[39,122]]){
      const root=group(c.scene,x,0,z,Math.atan2(-x,-z)); root.name='garden-party';
      c.engine.addCull(root,V(x,2,z),11);
      const k=new Kit(this.mats), accent=palette[Math.floor(this.rng()*palette.length)];
      canopy(k,3.72,3.88,accent);
      k.disk(GOLD,0,2,0,.067,4,1);
      // Scalloped damask, fluted stem and spun sugar trim.
      const linen=new THREE.LatheGeometry([[1.92,.08],[1.85,.19],[1.82,.95],[1.76,1.04]].map(p=>new THREE.Vector2(...p)),100);
      const pts=linen.attributes.position;
      for(let n=0;n<pts.count;n++){
        const a=Math.atan2(pts.getX(n),pts.getZ(n)),f=1+.028*Math.cos(20*a)*(1-pts.getY(n));
        pts.setXYZ(n,pts.getX(n)*f,pts.getY(n)+.11*(1-pts.getY(n))*Math.sin(10*a)**2,pts.getZ(n)*f);
      }
      linen.computeVertexNormals();k.add(linen,CREAM,0,0,0);
      k.ring(GOLD,0,1.06,0,1.87);
      k.disk(0xa77357,0,.04,0,3.37,.066);
      k.ring(GOLD,0,.055,0,3.25);
      const trim=new Kit(this.mats);
      for(let j=0;j<16;j++){
        const a=TAU*j/16;
        trim.add(globe,accent,1.825*Math.sin(a),.92,1.825*Math.cos(a),[.371,.23,.082],0,a);
      }
      for(const [R,y] of [[.687,1.89],[.46,2.19]]){
        trim.ring(GOLD,0,y-.15,0,R+.031);
        for(let j=0;j<26;j++){
          const a=j*TAU/26,b=Math.sin(a)*R,d=Math.cos(a)*R;
          trim.add(globe,CREAM,b,y,d,[.091,.093,.091]);
          if(j%3===0)trim.add(globe,0xf72151,b*.91,y+.086,d*.91,[.071,.094,.071]);
        }
      }
      k.disk(accent,0,1.05,0,1.86,.12);
      k.ring(GOLD,0,1.12,0,1.84);
      k.disk(0xffb691,0,1.45,0,.72,.64);
      k.disk(CREAM,0,1.82,0,.75,.14);
      k.disk(0xef557f,0,2.02,0,.49,.35);
      c.physics.circle(x,z,1.81,-1,1.4);
      for(let j=0;j<6;j++){
        const a=j*TAU/6, sx=Math.sin(a),sz=Math.cos(a);
        k.disk(CREAM,1.36*sx,1.14,1.36*sz,.3,.04);
        const px=1.36*sx,pz=1.36*sz;
        trim.ring(GOLD,px,1.156,pz,.294);
        const paper=new THREE.CylinderGeometry(.178,.139,.216,24);
        const v=paper.attributes.position;
        for(let i=0;i<v.count;i++){
          const f=i%2?.908:1;
          v.setXYZ(i,v.getX(i)*f,v.getY(i),v.getZ(i)*f);
        }
        paper.computeVertexNormals();trim.add(paper,0x913d51,px,1.268,pz);
        const path=[];
        for(let i=0;i<42;i++){
          const a=i*TAU/13,r=.16*(1-i/42);
          path.push(V(px+Math.cos(a)*r,1.388+i*.0058,pz+Math.sin(a)*r));
        }
        trim.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path),42,.044,6),j%2?0xffbdc7:CREAM,0,0,0);
        trim.add(globe,0xf71a4f,px,1.679,pz,[.08,.105,.08]);
        for(const s of [-1,1])trim.add(globe,0x608c3b,px+s*.043,1.758,pz,[.064,.013,.035]);
        const bx=1.18*Math.sin(a+.49),bz=1.18*Math.cos(a+.49);
        trim.disk(CREAM,bx,1.17,bz,.188,.044);
        trim.disk(CREAM,bx,1.311,bz,.129,.245);
        trim.disk(0x571f15,bx,1.439,bz,.113,.008);
        trim.ring(GOLD,bx,1.442,bz,.131);
        trim.add(new THREE.TorusGeometry(.081,.016,5,14),GOLD,bx+.123,1.321,bz,1,1);
        k.light(.51*sx,2.18,.51*sz,.112);
        k.disk(GOLD,2.64*sx,.23,2.64*sz,.31,.46,1);
        k.disk(accent,2.64*sx,.53,2.64*sz,.45,.2);
      }
      for(const s of [-1,1]){
        for(let i=0;i<3;i++){
          const b=3.65*s+.61*(i-1), h=3.42+Math.sin(i*2.7);
          k.add(balloonGeometry(),palette[(i+(s>0?3:0))%6],b,h,-1,.78);
          k.disk(GOLD,b,h/2-.2,-1,.013,h-.4,1);
          k.add(new RoundedBoxGeometry(.7,.73,.7,2,.043),palette[(i+2)%6],s*3.7,.37,.62+i*.8);
          k.box(palette[(i+2)%6],s*3.7,.69,.62+i*.8,.72,.132,.72);
          for(const side of [-1,1]){
            trim.add(new THREE.TorusGeometry(.098,.029,5,14),GOLD,s*3.7+side*.116,.86,.62+i*.8,[1.42,.7,1],1,0,0,side*.54);
          }
          k.box(CREAM,s*3.7,.37,.62+i*.8,.134,.78,.72);
          k.box(GOLD,s*3.7,.38,.62+i*.8,.73,.76,.13,1);
        }
      }
      k.finish(root);
      const detail=group(root);
      trim.finish(detail);dressTable(detail);
      for(const obj of detail.children)obj.castShadow=false;
      this.pastry.push({detail,root});
      const bulb=new THREE.PointLight(0xffcc85,7.4,6.4,1.5);
      bulb.position.set(.23,3.34,.12);root.add(bulb);
      c.lighting.lamp(x,3.18,z,7);
      const pos=V(x,1.45,z);
      c.interact.add({pos,radius:4.1,label:'拿一份草莓小蛋糕',icon:'🧁',action:()=>{
        if(this.cooldown>0) return;
        this.cooldown=1.3; c.audio.sfx('chime'); c.magic.burst(pos,65,{speed:3,up:1.8});
        c.ui.toast('🧁  奶油沾到鼻尖了！愿你新的一岁，天天有甜头。');
        c.play.give('macaronBox',true);
      }});
    }
  }

  play(station) {
    if(station.readyAt>this.ctx.time) return;
    const c=this.ctx, {id,front,icon,title}=station;
    const calm=c.reduceMotion || c.atmo.get('reduceMotion');
    station.readyAt=c.time+(id==='box' ? 3.9 : 1);
    if(id==='band'){
      this.song={note:0, remaining:0};
    } else if(id==='cups'){
      const speed=calm ? .17:.52;
      const p=V(0,0,0), a=()=>this.wheel.rotation.y-Math.PI/2;
      c.player.ride({
        label:'星光茶杯',duration:TAU/speed,
        pos:()=>p.set(21+Math.sin(a())*3.21,2.57,64+Math.cos(a())*3.21),
        update:(dt,pl)=>{ this.wheel.rotation.y+=dt*speed; pl.yaw+=dt*speed; },
        onEnd:()=>c.player.teleport(station.spawn, -Math.PI/2)
      });
      c.audio.sfx('magic');
    } else if(id==='box'){
      this.openTime=0;
      c.audio.sfx('gift');
      this.song={note:19,remaining:0};
    } else {
      c.lanterns.release(V(22,2,83),24,3.6,{stagger:2.4});
      c.lanterns.wish(V(21,2.4,83),null,'愿你岁岁欢喜');
      c.audio.sfx('chime');
    }
    const fresh=!this.stamped(id);
    c.progress.activity('fair_'+id);
    if(!calm && id!=='lights') c.confetti.burst(front,125,{speed:5,up:5});
    if(fresh && this.count===4) {
      c.progress.unlock('birthdayFair');
      c.play.give('festivalPin',true);
      this.encore=true;
    } else if(fresh) c.ui.toast(icon+'  '+title+'  ·  草坪派对印章  '+this.count+' / 4',3800);
  }

  update(dt,t) {
    const c=this.ctx, motion=c.reduceMotion || c.atmo.get('reduceMotion');
    const calm=motion || c.atmo.get('reduceFlash');
    this.cooldown-=dt;
    const riding=c.player.rideState?.label==='星光茶杯';
    if(!riding && !motion) this.wheel.rotation.y+=dt*.22;
    if (this.encore && c.player.mode==='walk' && !c.ceremony.running && !c.photoMode.active) {
      this.encore=false;
      c.ui.showChapter('四枚印章 · 隐藏的安可曲', c.config.data.name+'，这是属于你的生日之夜！');
      c.audio.sfx('win');
      if(!motion) c.confetti.rain(c.player.pos,6,240,9);
      c.ambientShow.celebrate();
      c.lanterns.release(c.player.pos,36,10,{stagger:4});
      this.song={note:0,remaining:.55};
    }
    if (this.song) {
      const song=this.song;
      song.remaining-=dt;
      if (c.ceremony.running || c.app.introRunning) this.song=null;
      else if(song.remaining<=0){
        const [note,beats]=MELODY[song.note++];
        song.remaining+=beats*.108;
        c.audio.sfx('piano',{note:note+12});
        if(song.note>=MELODY.length) this.song=null;
      }
    }
    if(this.openTime!=null){
      this.openTime+=dt;
      const h=Math.min(1,this.openTime*2.3,Math.max(0,(3.8-this.openTime)*2));
      this.lid.position.y=this.lidY+h*1.58; this.lid.position.z=-1.65*h; this.lid.rotation.x=-h*.78;
      this.prize.visible=h>.18; this.prize.position.y=2.17+h*1.4; this.prize.rotation.y=motion?0:t*2;
      if(this.openTime>=3.8) this.openTime=null;
    }
    for(const p of this.pastry)
      p.detail.visible=c.camera.position.distanceToSquared(p.root.position)<42**2||c.photoMode.active;
    const active=!!this.song;
    this.clock+=motion?0:dt*(active?TAU/.432:2.75);
    this.floor.uniforms.beat.value=this.clock*(calm ? .09:.48);
    this.floor.uniforms.level.value=active&&!calm ? .86:0;
    this.guests.forEach((b,i)=>{
      const cycle=this.clock+i*1.7;
      b.position.y=1.16+Math.max(0,Math.sin(cycle))*(active ? .28:.08);
      b.rotation.z=Math.sin(cycle*.5)*(active ? .18:.085);
      b.rotation.y=Math.cos(cycle*.5)*.26;
    });
  }
}
