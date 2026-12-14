// Twin trees and their lantern flights. Branches fork at real joints; flower
// sprays, vines and suspended lights share the wind and the garden timebase.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit,group } from './LawnParty.js';
import { Sprays,limb,stars } from './Botanical.js';
import { TAU,canvasTexture,mulberry32 } from '../utils/util.js';

const V=(...v)=>new THREE.Vector3(...v);
const polar=(a,h,d)=>V(Math.sin(a)*d,h,Math.cos(a)*d);
const amber=0xffb338,cream=0xffeab8,teal=0x163756;
const crystal=new THREE.OctahedronGeometry(1);

function bronzeBark(){
  const noise=mulberry32(490);
  const tex=canvasTexture(512,1024,(g,w,h)=>{
    g.fillStyle='#784339';g.fillRect(0,0,w,h);
    for(let i=0;i<930;i++){
      const x=noise()*w,y=noise()*1.2*h-.2*h,r=1+noise()**2*6;
      g.strokeStyle=noise()<.59?'#3218337a':'#ffbb723d';
      g.lineWidth=r;g.beginPath();
      for(let j=0;j<=60;j++){
        const v=y+j*5;
        const u=x+11*Math.sin(v*.021+x*.035)+2*Math.sin(v*.084)+noise()*2;
        g.lineTo(u,v);
      }
      g.stroke();
    }
  },{aniso:4});
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  tex.repeat.set(2.1,3.92);
  tex.rotation=Math.PI/2;
  const mat=new THREE.MeshStandardMaterial({map:tex,bumpMap:tex,bumpScale:.081,roughness:.68,emissive:0x1f0b17});
  return mat;
}

function tree(c,side,bark){
  const x=63*side,z=-88,root=group(c.scene,x,0,z);
  root.name='星愿神树';
  const rnd=mulberry32(1337+side),branches=[],lights=[], leaves=new Sprays(c.botanical.plantMaterial);
  const k=new Kit(c.fair.mats),tint=side===1?0xff7e9d:0x7ecaff;
  const addTube=(pts,w,col,kind=1)=>k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),pts.length*2,w,5),col,0,0,0,1,kind);
  const tip=V(.4,15,-.18);
  limb(branches,V(0,-.58,0),tip,V(-1.8,.5,.82),3.17,1.09);
  for(let i=0;i<18;i++){
    const a=i*TAU/18;
    const start=polar(a,1.8,1.8),knee=polar(a+.19,.55,3.4);
    limb(branches,start,knee,polar(a+.4,-.8,.24),1.41,.71);
    limb(branches,knee,polar(a,-.05,5.1+rnd()*.91),polar(a-.5,-.24,.85),.75,.055);
    const vine=[];
    for(let j=0;j<15;j++)vine.push(polar(a+.69*Math.sin(j*.38),.35+j*.79,3.32-j*.135+.11*Math.sin(j*.94)).add(V(-j*.093,0,.36)));
    if(i%3===1)addTube(vine,.049,amber,2);
  }
  const lantern=new THREE.LatheGeometry([[.03,-.8],[.31,-.55],[.48,-.12],[.48,.21],[.27,.61],[.035,.78]].map(p=>new THREE.Vector2(...p)),10);
  for(let i=0;i<19;i++){
    const a=i*2.4,h=17.2+i*.81+rnd()*2.6,d=16.2-i*.52+rnd()*1.6;
    const start=tip.clone().setY(Math.min(14.55,6+i*.59));
    const elbow=polar(a+.13,start.y+(h-start.y)*.54,d*.47);
    const end=polar(a,h,d);
    limb(branches,start,elbow,polar(a-1.1,-1.5,1.6),1.24,.63);
    limb(branches,elbow,end,polar(a+.86,.85,1.87),.69,.17);
    for(let j=0;j<6;j++){
      const b=a+(j-2.5)*.199;
      const p=polar(b,h+rnd()*4-2,d+rnd()*5-2);
      const origin=elbow.clone().lerp(end,j/6);
      limb(branches,origin,p,polar(a+.43,1.35,1),.28,.038);
      for(let t=0;t<6;t++){
        const loc=p.clone().add(polar(t*2.4,rnd()*2.9-1.35,1.25+rnd()*1.44));
        const yaw=b+t*.92,w=4.1+2.33*rnd(),id=side<0?(i%4?5:4):(i%5?4:5);
        leaves.add(7,loc.x,loc.y-.96,loc.z,w,4.4,yaw,-1,.16,.77,.28);
        for(let u=0;u<3;u++)leaves.add(id,loc.x,loc.y+u*.33,loc.z,w,4.6,yaw+u*1.12,-.29-rnd()*.93,.26,rnd()*.75+1.06,rnd());
        if(t<3){
          const length=rnd()*5+3;
          leaves.add(6,loc.x,loc.y-length*.42,loc.z,3.67,length,yaw,-.08,0,1.9,.47);
        }
      }
      if(j%2)continue;
      const bottom=Math.max(4.8,p.y-4-rnd()*10),L=p.y-bottom;
      k.disk(amber,p.x,bottom+L/2,p.z,.022,L,1);
      k.add(lantern,j===2?cream:tint,p.x,bottom,p.z,.82,2);
      for(const offset of [.47,-.47])k.disk(amber,p.x,bottom+offset,p.z,.275,.16,1);
      k.add(crystal,amber,p.x,bottom-1.07,p.z,[.141,.5,.141],2);
      lights.push([p.x,bottom,p.z,5.42,tint,i+j]);
      for(let n=0;n<11;n++)lights.push([p.x,bottom+n/11*L,p.z,.84,cream,4*n+i]);
    }
  }
  const trunk=new THREE.Mesh(mergeGeometries(branches),bark);
  trunk.castShadow=trunk.receiveShadow=true;
  root.add(trunk);leaves.finish(root);
  // Low lotus terrace and a constellation inlaid into the stone.
  for(const [r,y,col] of [[9.55,.1,teal],[9.24,.29,0x824568],[8.88,.47,teal]]){
    k.add(new THREE.CylinderGeometry(r,r+.1,.21,96),col,0,y,0);
    k.add(new THREE.TorusGeometry(r,.046,5,96).rotateX(Math.PI/2),amber,0,y+.11,0,1,2);
  }
  for(let i=0;i<24;i++){
    const a=i*TAU/24,petal=[];
    for(let j=0;j<15;j++)petal.push(polar(a+.104*Math.sin(j*TAU/14),.58,6.94+1.65*Math.cos(j*TAU/14)));
    addTube(petal,.026,amber);
    const v=polar(a,.608,7.66);
    k.add(crystal,i%2?tint:cream,v.x,v.y,v.z,[.16,.033,.42],2,a);
    if(i%6===0)continue;
    const p=polar(a,0,8.55);
    k.disk(amber,p.x,.85,p.z,.154,.61,1);
    k.add(lantern,cream,p.x,1.49,p.z,.58,2);
    lights.push([p.x,1.48,p.z,2.75,tint,i]);
    c.physics.circle(x+p.x,z+p.z,.2,.51,1.82);
  }
  k.finish(root);
  for(let i=0;i<1450;i++){
    const a=rnd()*TAU,d=4+rnd()*15;
    const v=polar(a,1.3+((i%4)?rnd()*22:rnd()*5),d);
    lights.push([v.x,v.y,v.z,.23+rnd()*.95,i%3?tint:0xffd269,-rnd()*190]);
  }
  stars(root,lights,c.botanical.clock);
  c.physics.circle(x,z,4.22,-1,16);
  c.physics.surface((X,Z)=>{
    const d=Math.hypot(X-x,Z-z);
    return d<8.9?.58:d<9.24?.4:d<9.6?.21:null;
  },[x-10,z-10,x+10,z+10]);
  c.lighting.pool(x,z,22,side===1?[242,67,113]:[100,109,251],1.15);
  const light=new THREE.PointLight(tint,263,32,1.77);
  light.position.set(0,7,3);root.add(light);
  c.engine.addCull(root,V(x,17,z),32);
  return {root,x,z,side};
}

export class WishingTree {
  constructor(c){
    this.ctx=c;
    const bark=bronzeBark();
    this.twins=[-1,1].map(side=>tree(c,side,bark));
    for(const {x,z,side} of this.twins){
      const p=V(x-side*7,1.66,z);
      c.interact.add({pos:p,radius:4.8,icon:'🌠',label:'点亮神树，乘星风巡游',action:()=>this.fly(side)});
    }
    c.festivalGardens.trips.unshift(
      {id:'wishes',title:'🌠 星愿神树 · 西',spawn:V(-54.86,.58,-88),yaw:Math.PI/2,pitch:.47},
      {id:'wishesEast',title:'🌸 星愿神树 · 东',spawn:V(54.86,.58,-88),yaw:-Math.PI/2,pitch:.47}
    );
  }
  fly(side){
    const c=this.ctx,x=side*63,origin=V(x-side*7,1.5,-88);
    if(this.cooldown>0||c.ceremony.running)return;
    this.cooldown=3;c.audio.sfx('magic');c.progress.activity('starflight');
    c.play.butterflySwarm(origin.clone().add(V(side*2,.4,0)));
    const calm=c.reduceMotion||c.atmo.get('reduceMotion');
    if(calm){c.ui.toast('✨ 愿星光伴你一路前行，生日快乐！');return;}
    if(!c.atmo.get('reduceFlash'))c.ambientShow.celebrate();
    c.lanterns.release(origin.clone().setY(14),28,8,{stagger:3});
    // Clear the canopy through the opening on the palace side, then turn
    // toward the cake. Reversing X gives a second route on the other bank.
    const curve=points=>new THREE.CatmullRomCurve3(points.map(([a,b,d])=>V(a*side,b,d)));
    const path=curve([[55,2.2,-88],[44,5,-92],[35,19,-91],[29,36,-92],[10,51,-85],[-18,46,-72],[-29,42,-38],[1,45,11],[45,48,-6],[65,48,-54],[39,32,-79],[36,13,-89],[46,5,-91],[55,2.2,-88]]);
    const aim=curve([[63,12,-88],[63,18,-88],[58,24,-95],[24,37,-127],[0,43,-120],[-41,29,-90],[-54,23,-65],[-12,12,-4],[0,11,0],[0,16,2],[4,13,-5],[63,13,-88],[63,11,-88],[63,10,-88]]);
    const eye=V(),target=V();
    c.player.ride({label:'星风巡游',duration:37,starflight:true,
      update:(dt,p)=>{
        const t=Math.min(1,p.rideState.t/37);
        const u=t-.65*Math.sin(TAU*t)/TAU;
        path.getPoint(u,eye);aim.getPoint(u,target);
      },
      pos:()=>eye,orient:cam=>cam.lookAt(target),
      onEnd:()=>{this.cooldown=0;c.player.teleport(V(x-side*8.14,.58,-88),-side*Math.PI/2);c.player.pitch=.47;}
    });
  }
  update(dt){this.cooldown=Math.max(0,(this.cooldown||0)-dt);}
}
