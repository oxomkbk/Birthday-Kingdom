import * as THREE from 'three';
import { roseGeometry } from './props.js';
import { Kit,group } from './LawnParty.js';
import { stars } from './Botanical.js';
import { TAU, mulberry32 } from '../utils/util.js';
import { waterJets } from '../systems/Particles.js';
import { hillHeight } from './zones.js';

const V=(...p)=>new THREE.Vector3(...p);
const gold=0xe3a33e,pearl=0xffebbb,indigo=0x232440,cream=0xffd7ac;
const jewel=new THREE.OctahedronGeometry(1),ball=new THREE.SphereGeometry(1,12,8);
const arch=new THREE.TorusGeometry(1,.045,5,24,Math.PI);
function arc(k,points,radius,color,kind=1,n=18){
  k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),n,radius,5),color,0,0,0,1,kind);
}
function hoop(k,r,y,d,c=gold,kind=1){
  k.add(new THREE.TorusGeometry(r,d,5,80).rotateX(Math.PI/2),c,0,y,0,1,kind);
}
function canopy(rosette,uniforms){
  // Stained glass meridians, leading, narrow lozenges and a pearlescent sheen.
  const pts=[[12.86,9.94],[12.73,11.23],[12,13.21],[10.48,15.42],[8.74,17.16],[6.2,18.5],[4,19.39],[2.96,20.61],[2.6,22]];
  const g=new THREE.LatheGeometry(pts.map(a=>new THREE.Vector2(...a)),120);
  const m=new THREE.ShaderMaterial({uniforms:{...uniforms,dye:{value:new THREE.Color(rosette)}},
    transparent:true,side:THREE.DoubleSide,depthWrite:false,
    vertexShader:`varying vec2 q;varying vec3 N,D;
      void main(){q=uv;N=normalMatrix*normal;vec4 v=modelViewMatrix*vec4(position,1.);D=-v.xyz;
      gl_Position=projectionMatrix*v;}`,
    fragmentShader:`varying vec2 q;varying vec3 N,D;uniform vec3 dye;uniform float time;
      void main(){
        vec2 p=q*vec2(36.,9.);
        float x=abs(fract(p.x)-.5),y=abs(fract(p.y)-.5);
        float d=abs(x+y-.5);
        float aa=clamp(fwidth(d),.001,.18);
        float trim=1.-smoothstep(.014,.014+aa,d);
        float rim=pow(1.-clamp(abs(dot(normalize(N),normalize(D))),0.,1.),2.);
        float cut=.5+.5*sin(floor(p.x)*172.+floor(p.y)*67.);
        float pane=.14+.36*cut+rim*.75;
        vec3 tint=dye*pane+vec3(.09,.076,.23)+vec3(.72,.33,.12)*rim;
        tint+=vec3(1.22,.76,.27)*trim*.68;
        tint+=.26*dye*pow(.5+.5*sin(q.x*37.699+time*.63+q.y*4.),6.);
        gl_FragColor=vec4(tint,min(1.,.51+.08*cut+rim*.3+trim*.35));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  m.forceSinglePass=true;return new THREE.Mesh(g,m);
}

function conservatory(c,tone,clock){
  const g=new THREE.Group(),k=new Kit(c.fair.mats),lights=[];
  // Raised marble terrace and gold radial mosaic.
  for(const [r,y,h,col] of [[15,.095,.19,indigo],[14.3,.25,.18,cream],[13.6,.427,.193,indigo]])k.disk(col,0,y,0,r,h);
  for(const [r,y] of [[15,.16],[14.3,.3],[13.6,.475],[12.9,.545],[11,.54],[6.62,.54],[5.33,.51]])
    hoop(k,r,y,.046,pearl,2);
  for(let i=0;i<36;i++){
    const a=i*TAU/36;
    const pos=(r,y,s=0)=>V(Math.sin(a+s)*r,y,Math.cos(a+s)*r);
    const p=pos(10,.542);
    k.add(jewel,i%2?tone:gold,p.x,p.y,p.z,[.44,.015,1.63],1,a);
    k.light(p.x,.56,p.z,.084);
  }
  const cornice=[[13.23,9.58,.35],[13.08,10.42,.28],[12.1,13.16,.077],[8.81,17.16,.08],[4,19.41,.09],[2.77,21.98,.23]];
  for(const [r,y,d] of cornice)hoop(k,r,y,d);
  for(let i=0;i<12;i++){
    const a=(i+.5)*TAU/12,s=Math.sin(a),d=Math.cos(a),x=s*12.48,z=d*12.48;
    k.disk(cream,x,5,z,.29,9.1);
    for(const [y,r,h] of [[1,.61,.9],[1.64,.43,.34],[8.8,.54,.56],[9.23,.72,.42]])k.disk(gold,x,y,z,r,h,1);
    k.disk(pearl,x,5,z,.306,.19,2);
    const b=a+Math.PI/12;
    k.add(arch,gold,Math.sin(b)*12.06,6.24,Math.cos(b)*12.06,[3.26,3.38,2.54],1,b);
    k.add(arch,pearl,Math.sin(b)*12.06,6.24,Math.cos(b)*12.06,[3.05,3.16,1.3],2,b);
    const ends=[V(x,9.8,z),V(12.76*s,11.5,12.76*d),V(10.64*s,15.45,10.64*d),V(8.8*s,17.16,8.8*d),V(3.82*s,19.58,3.82*d),V(2.69*s,22,2.69*d)];
    arc(k,ends,.114,gold);arc(k,ends.map(p=>V(p.x*1.008,p.y+.09,p.z*1.008)),.036,pearl,2);
    k.disk(gold,x,11.22,z,.044,3.52,1);
    k.add(jewel,tone,x,13.13,z,[.33,.83,.33],2);lights.push([x,13.13,z,2.46,tone,i]);
    for(let j=0;j<20;j++){
      const theta=(j+.5)*TAU/20/12+a;
      const h=9.56+.82*Math.cos(Math.PI*2*j/20);
      lights.push([13.25*Math.sin(theta),h,13.25*Math.cos(theta),.44,0xffbe46,i+j*.29]);
    }
    // A curl of golden leaves around the central fountain.
    k.add(ball,gold,s*3.96,1.6,d*3.96,[.89,1.6,.29],1,a,.27);
    k.add(ball,tone,s*4.09,1.67,d*4.09,[.64,1.24,.21],2,a,.27);
    k.add(ball,pearl,s*2.5,2.16,d*2.5,[.73,1.88,.28],1,a,.48);
  }
  k.disk(indigo,0,22.15,0,2.76,.61);
  k.add(new THREE.SphereGeometry(2.46,30,22),tone,0,23.99,0,[.94,1.13,.94],2);
  for(let i=0;i<8;i++)k.add(new THREE.TorusGeometry(2.42,.071,6,28),gold,0,23.94,0,[1,1.24,1],1,i*Math.PI/8);
  k.add(new THREE.ConeGeometry(.78,6.42,18),gold,0,29,0,1,1);
  for(const y of [26.58,27.68,32.4])k.add(ball,pearl,0,y,0,.41,2);
  lights.push([0,24,0,14,tone,1],[0,32.44,0,4.2,pearl,8]);
  k.disk(indigo,0,.87,0,5.22,.88);
  k.disk(0x428bb2,0,1.33,0,5.12,.08,1);
  hoop(k,5.2,1.315,.137);
  for(const [y,r] of [[1.51,3.27],[2.24,2.63],[3.2,1.91]]){
    k.disk(cream,0,y,0,r,.34);hoop(k,r,y+.19,.083);hoop(k,r,y-.11,.058,tone,2);
  }
  k.finish(g);
  g.add(canopy(tone,clock));stars(g,lights,clock);
  return g;
}

function promenade(c){
  const g=group(c.scene);g.name='繁花长廊';
  const k=new Kit(c.fair.mats),sparks=[],r=mulberry32(123674);
  // Repeating elliptical arches. The long central opening remains above the
  // player's horizontal sightline, with the smaller pendants kept to the sides.
  for(const z of [59.8,70,78.4,89.5,99.1,109.4]){
    const span=5.41,h=4.15;
    for(const s of [-1,1]){
      k.disk(gold,s*span,2.76,z,.108,5.52,1);
      k.disk(indigo,s*span,.591,z,.362,1.18);
      k.disk(gold,s*span,1.19,z,.437,.151,1);
      k.disk(gold,s*span,5.45,z,.302,.18,1);
      c.physics.circle(s*span,z,.22,-1,5.72);
      c.lighting.lamp(s*span,4,z,6.3);
    }
    for(const d of [-.24,.24])k.add(arch,gold,0,5.4,z+d,[span,h,1.16],1);
    for(let i=0;i<=36;i++){
      const a=i*Math.PI/36,x=span*Math.cos(a),y=5.4+h*Math.sin(a);
      const s=Math.sin(3*a);
      k.add(ball,i%4===2?0xffd4ad:i%3===0?0xff80a4:0x409462,x,y,z,[.362,.25,.31]);
      k.add(ball,i%2?0xffb9cb:0xbc3856,x+.131,y-.14,z+.24,[.194,.214,.229]);
      sparks.push([x,y-.31,z,.78,0xffc159,r()]);
      if(i%3===0){
        const l=i===18?.61:.41+Math.abs(s)*.97;
        k.disk(gold,x,y-l*.5,z,.012,l,1);
        k.add(jewel,pearl,x,y-l,z,[.119,.29,.119],2);
        sparks.push([x,y-l,z,1.42,0xffdc8a,i]);
      }
    }
    for(const s of [-1,1])for(const j of [0,1,2]){
      const x=s*(span-.23-j*.67),path=[];
      if(z>105)continue;
      for(let i=0;i<=16;i++){
        const a=i/16,y=5.45+j*.962-(1.12+j*.224)*Math.sin(Math.PI*a);
        const p=V(x,y,z+a*9.22);path.push(p);
        sparks.push([x,y-.055,p.z,.48,0xffefab,r()*24]);
      }
      arc(k,path,.016,gold,1,16);
    }
  }
  // Separate the flowers at the plaza from the long canopy behind the player.
  k.finish(g);stars(g,sparks,c.botanical.clock);
  c.engine.addCull(g,V(0,5,84),33);
  roseBuckets(c,r);
}

function roseBuckets(c,r){
  const g=group(c.scene),k=new Kit(c.fair.mats),sparks=[];g.name='迎宾玫瑰';
  for(const s of [-1,1])for(let j=0;j<6;j++){
    const x=s*(4.92+r()*1.16),z=48+r()*3,y=r()*1.2;
    k.disk(indigo,x,y/2,z,.318,y+.55);
    k.disk(gold,x,y+.28,z,.338,.09,1);
    k.disk(0x215d41,x,y+.34,z,.33,.105);
    for(let i=0;i<11;i++){
      const a=i*2.4,h=.39+.19*r(),dx=Math.cos(a),dz=Math.sin(a),px=x+.28*dx,pz=z+.28*dz;
      k.add(ball,0x428440,px,y+.375,pz,[.16,.064,.24],0,Math.PI/2-a,-.38);
      k.add(roseGeometry(1),[0xe52160,0xff6d8e,cream,0xff879f][i%4],px,y+h,pz,.39,0,Math.PI/2-a,.89);
    }
    k.add(roseGeometry(),cream,x,y+.69,z,.56);
    sparks.push([x,y+.9,z,1.22,0xffac74,j]);
  }
  k.finish(g);stars(g,sparks,c.botanical.clock);
  c.engine.addCull(g,V(0,1,49),7.5);
}

// A gondola carved like a gilded barge. The deck follows the curve of the bow.
function flowerBarge(k,hue,lights){
  const hull=new THREE.Shape();
  hull.moveTo(-9,2.4);hull.quadraticCurveTo(-1,-1.8,9,2.4);
  hull.quadraticCurveTo(7,-3,0,-3.1);hull.quadraticCurveTo(-7,-3,-9,2.4);
  k.add(new THREE.ExtrudeGeometry(hull,{depth:3,bevelThickness:.32,bevelSize:.33,bevelSegments:2}),hue,0,-15.1,-1.5);
  for(const s of [-1,1]){
    const trim=[];
    for(let i=-12;i<=12;i++){
      const x=i*.75,y=-14.82+2.08*(i/12)**2;
      trim.push(V(x,y,1.89*s));
      if(i%2===0){
        k.add(ball,i%4?0x157463:0x339790,x,y+.26,s*1.5,[.98,.75,.72]);
        k.add(ball,i%4?0xff7792:cream,x,y+.71,s*1.8,[.64,.58,.62]);
        lights.push([x,y,s*2.1,1.87,0xffbd36,i+14]);
      }
      if(i%4===0)k.light(x,y-.72,1.94*s,.284,pearl);
    }
    arc(k,trim,.17,gold,1,24);
    arc(k,[V(-9,-13,1.88*s),V(-6,-17,s*1.88),V(0,-18.09,s*1.88),V(6,-17,s*1.88),V(9,-13,s*1.88)],.14,gold,1,24);
    for(const side of [-1,1]){
      arc(k,[V(side*5.92,-6.23,s*2.06),V(side*6.33,-10,s*1.89),V(side*7,-13.4,s*1.61)],.09,gold,1,6);
    }
    k.disk(gold,s*8.91,-11.25,0,.11,4.86,1);
    k.add(jewel,pearl,s*8.91,-9,0,[.56,1,.56],2);
    k.add(new THREE.ConeGeometry(.61,3.7,4),hue,s*10.79,-10.32,0,1,0,0,0,-s*Math.PI*.5);
    lights.push([s*8.91,-9,0,4.1,0xffcb63,2]);
  }
}

function fairground(c){
  const root=group(c.park.group,128,0,14),k=new Kit(c.fair.mats),lights=[];
  const rim=0xfd6499;
  // The ten festoon strings meet at the tip of an open crystal pavilion.
  for(const [r,y] of [[3.7,6.45],[3.7,6.78],[2.7,5.84],[1.46,5.03],[.65,4.41]]){
    hoop(k,r,y,.082,gold);
    for(let i=0;i<36;i++){
      const a=i/36*TAU,x=Math.sin(a)*r,z=Math.cos(a)*r;
      const l=.14+.29*Math.sin(a*6)**2;
      k.add(jewel,i%2?pearl:0xffb8dd,x,y-l,z,[.093,l,.093],2,a);
      lights.push([x,y,z,.53,i%2?0xffb64a:0xffadfd,a]);
    }
  }
  for(let i=0;i<12;i++){
    const a=i*TAU/12,x=Math.sin(a),z=Math.cos(a);
    arc(k,[V(0,9,0),V(x*1.24,8.27,z*1.24),V(x*3.1,7.77,z*3.1),V(x*3.7,6.78,z*3.7)],.061,gold);
    arc(k,[V(x*3.7,6.45,z*3.7),V(x*2.7,5.84,z*2.7),V(x*1.46,5.03,z*1.46),V(x*.65,4.41,z*.65)],.045,gold);
    if(i%3!==1)continue;
    const sx=x*3.7,sz=z*3.7;
    k.disk(indigo,sx,3.34,sz,.138,6.68);
    for(const y of [.35,5.95,6.44])k.disk(gold,sx,y,sz,.228,.41,1);
    c.physics.circle(sx+128,sz+14,.244);
  }
  k.disk(gold,0,8.41,0,.123,2.52,1);
  k.add(jewel,pearl,0,9.8,0,[.41,.8,.41],2);
  k.add(ball,rim,0,5.76,0,[.9,1.43,.9],2);
  lights.push([0,5.8,0,6,0xff70b8,7]);
  k.finish(root);stars(root,lights,c.botanical.clock);
  c.engine.addCull(root,V(128,5,14),7);
  // Stock each carnival counter with different miniature prizes.
  for(const [n,x,z] of [[0,112,30],[1,126,36],[2,140,32]]){
    const stall=group(c.park.group,x,0,z,Math.atan2(132-x,6-z)),kit=new Kit(c.fair.mats);
    const tint=[rim,0x9565e0,0x369bc6][n];
    kit.box(tint,0,.59,1.225,4.06,.83,.058);
    kit.box(indigo,0,4.56,.49,3.8,.89,.15);
    for(const y of [.19,.94,4.12,5])kit.box(gold,0,y,y>4?.54:1.26,3.93,.057,.062,1);
    for(let i=-6;i<=6;i++){
      kit.add(ball,i%2?tint:cream,i*.344,2.965,1.59,[.193,.206,.124]);
      kit.light(i*.29,4.99,.615,.061);
      kit.add(jewel,pearl,i*.29,.55,1.29,[.09,.245,.07],2);
    }
    for(const y of [1.24,1.99,2.74]){
      kit.box(gold,0,y,-.16,3.94,.074,.52,1);
      for(let i=-3;i<=3;i++){
        const col=[rim,0x98f5f2,0xffc971,0xf4b1fc][(i+3+n+Math.floor(y*2))%4];
        if(n===1){
          kit.box(col,i*.55,y+.256,-.14,.46,.442,.41);
          kit.box(gold,i*.55,y+.26,-.14,.086,.477,.425,1);
          kit.box(cream,i*.55,y+.29,-.14,.47,.085,.431);
        }else{
          kit.add(ball,col,i*.55,y+.34,-.12,[.217,.267,.23],n===2?2:0);
          kit.light(i*.55+.065,y+.46,.063,.039,pearl);
          kit.disk(gold,i*.55,y+.071,-.12,.093,.135,1);
        }
      }
    }
    kit.finish(stall);c.engine.addCull(stall,V(x,2.2,z),4);
  }
}

function balloon(c,hue,ship=false){
  const root=new THREE.Group(),k=new Kit(c.fair.mats);
  const profile=[[2.5,-11],[3.12,-8.42],[6.5,-4.53],[8.16,-1.58],[8.73,1.77],[8.35,5.05],[7.24,7.67],[4.9,9.5],[1.8,10.7],[0,10.94]];
  const seg=16,lights=[];
  for(let i=0;i<seg;i++){
    const a=i*TAU/seg,x=Math.sin(a),z=Math.cos(a);
    const fabric=new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),6,a,TAU/seg);
    const p=fabric.attributes.position;
    for(let n=0;n<p.count;n++){
      const f=1+.037*Math.sin(Math.floor(n/profile.length)*Math.PI/6);
      p.setXYZ(n,p.getX(n)*f,p.getY(n),p.getZ(n)*f);
    }
    fabric.computeVertexNormals();k.add(fabric,i%2?hue:cream,0,0,0);
    arc(k,profile.map(([r,y])=>V(x*r,y,z*r)),.075,gold);
    const path=[];
    for(let j=0;j<=8;j++){
      const t=j/8,b=a+t*TAU/seg,y=.51-1.66*Math.sin(t*Math.PI),r=8.79+.46*y;
      const p=V(Math.sin(b)*r,y,Math.cos(b)*r);path.push(p);
      lights.push([p.x,p.y,p.z,.61,0xffbf58,t]);
    }
    arc(k,path,.074,pearl,2,8);
    k.add(jewel,pearl,x*8.9,2.68,z*8.9,[.59,1.26,.63],2,a);
    if(i%2===0&&!ship){
      arc(k,[V(x*2.47,-10.41,z*2.47),V(x*1.88,-14.1,z*1.88),V(x*1.66,-16,z*1.66)],.063,gold,1,4);
    }
  }
  for(const [r,y] of [[8.78,5.05],[7.08,-4.01],[2.72,-10.6]])hoop(k,r,y,.12,gold);
  if(ship)flowerBarge(k,hue,lights);
  else{
    hoop(k,2.02,-15.62,.12,gold);hoop(k,1.79,-18.15,.12,gold);
    k.add(new THREE.CylinderGeometry(2,1.58,2.52,16),0x782543,0,-16.88,0);
  }
  k.add(ball,0xffad38,0,-13,0,[.91,1.69,.84],2);
  lights.push([0,-13,0,10,0xff9736,3]);
  k.finish(root);stars(root,lights,c.botanical.clock);
  return root;
}

export class Exposition {
  constructor(c){
    this.ctx=c;this.sites=[];
    promenade(c);fairground(c);
    const hues=[0x72cfff,0xff8eb5];
    const models=hues.map(t=>conservatory(c,t,c.botanical.clock));
    const jets=[];
    for(const [x,z,id] of [[-61,130,0],[61,130,1],[-108,-55,1],[108,-55,0]]){
      const m=models[id].clone(),y=hillHeight(x,z);
      m.position.set(x,y,z);m.name='星蝶花宫';c.scene.add(m);
      this.sites.push(m);
      c.physics.circle(x,z,5.2,-1,3.64,'blossom');
      c.physics.surface((X,Z)=>{
        const r=Math.hypot(x-X,z-Z);
        return r<13.6?y+.524:r<14.3?y+.34:r<15?y+.19:null;
      },[x-15,z-15,x+15,z+15]);
      for(let j=0;j<12;j++){
        const a=(j+.5)*TAU/12,s=Math.sin(a),d=Math.cos(a);
        c.physics.circle(x+s*12.48,z+d*12.48,.5,-1,9);
        c.lighting.lamp(x+s*12.48,6,z+d*12.48,6.2,hues[id]);
        jets.push({origin:V(x+s*4.73,y+1.36,z+d*4.73),dir:V(-s*.263,1,-d*.263),speed:9.72,spread:.028,count:51});
      }
      jets.push({origin:V(x,y+3.46,z),dir:V(0,1,0),speed:12.6,spread:.046,count:420});
      const lamp=new THREE.PointLight(hues[id],245,24,1.62);lamp.position.set(0,7,0);m.add(lamp);
      const side=-Math.sign(x),p=V(x+side*7.12,y+1,z);
      c.interact.add({pos:p,radius:4.43,icon:'🦋',label:'唤醒星蝶花宫',action:()=>{
        if(this.cooldown>0)return;
        this.cooldown=4;
        if(!c.reduceMotion&&!c.atmo.get('reduceMotion')){
          c.play.butterflySwarm(p,1);
          c.confetti.rain(p,10,190,12);
          c.lanterns.release(p.clone().setY(17),29,11,{stagger:2.5});
          c.ambientShow.celebrate();
        }
        c.audio.sfx('bloom');
        c.progress.activity('glasshouse');c.ui.toast('🦋 '+c.config.data.name+'，愿每一次破茧，都迎来一片花海。');
      }});
      if(x===-61)c.festivalGardens.trips.push({id:'glasshouse',title:'🦋 星蝶花宫',spawn:V(x+10.26,y+.54,z),yaw:Math.PI/2,pitch:.35});
    }
    this.jets=waterJets(jets,{color:0x98dcff,size:.116});c.scene.add(this.jets);
    const fleet=[balloon(c,0xc73258,true),balloon(c,0x376bb7,true),balloon(c,0x237875)];
    for(let i=0;i<9;i++){
      const a=(i+.33)*TAU/9,r=139+(i%3)*38,y=61+(i*17)%48;
      const o=fleet[i%3].clone();o.position.set(Math.sin(a)*r,y,Math.cos(a)*r);
      o.rotation.y=a;o.rotation.z=.075*Math.sin(i*16);o.scale.setScalar(.89+.41*((i*5)%7)/6);
      c.celestial.deco.add(o);c.celestial.bob.push({obj:o,y0:y,amp:2.7,ph:i,sp:.19});c.celestial.spin.push({obj:o,axis:'y',speed:.015});
    }
  }
  update(dt,t,scale){
    this.cooldown=Math.max(0,(this.cooldown||0)-dt);
    this.jets.userData.update(t,scale);
  }
}
