// A banked railway over the eastern hills. The track, trains and ride camera
// all sample the same arc-length frames, including across the station seam.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Kit, group, sign } from './LawnParty.js';
import { stars } from './Botanical.js';
import { hillHeight } from './zones.js';
import { TAU } from '../utils/util.js';

const V=(...p)=>new THREE.Vector3(...p);
const brass=0xfbb34b, enamel=0x15486c, rose=0xd61d58, pearl=0xffedcb;
const Y=V(0,1,0), Z=V(0,0,1), N=480;

function route(){
  const spline=new THREE.CatmullRomCurve3([
    [232,1,-26],[232,1,-36],[232,1.7,-44],[232,9,-64],[238,36,-94],[264,50,-118],
    [286,36,-104],[297,15,-69],[298,25,-31],[286,36,-5],[262,18,14],
    [259,13,40],[272,22,67],[252,31,80],[226,24,56],[224,14,20],[231.6,1.8,-8],[232,1,-16],
  ].map(p=>V(...p)),true);
  spline.arcLengthDivisions=2400;
  const frames=[];
  for(let i=0;i<N;i++){
    const u=i/N, p=spline.getPointAt(u), f=spline.getTangentAt(u);
    // Blend the tangents to a level station, holding the cross ties above its deck.
    if(p.y<1.8){
      const a=THREE.MathUtils.smoothstep(p.y,1,1.8);
      p.y=1+(p.y-1)*a;
      f.y*=a;f.normalize();
    }
    const bend=spline.getTangentAt((u+.022)%1).sub(spline.getTangentAt((u+.978)%1));
    const side=f.clone().cross(Y).normalize();
    const bank=THREE.MathUtils.clamp(-bend.dot(side)*.49,-.56,.56);
    side.applyAxisAngle(f,bank);
    const up=side.clone().cross(f), rot=new THREE.Quaternion().setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(side,up,f.clone().negate()));
    frames.push({p,side,up,rot});
  }
  return {frames,length:spline.getLength()};
}

function rails(c,frames){
  const k=new Kit(c.fair.mats), lamps=[], groupRoot=group(c.scene);
  const lines=[[],[],[]], rod=new THREE.CylinderGeometry(1,1,1,6);
  const tie=new THREE.BoxGeometry(), m=new THREE.Matrix4(), q=new THREE.Quaternion();
  function beam(a,b,r,color,kind=0){
    const dir=b.clone().sub(a),mid=a.clone().lerp(b,.5);
    const g=rod.clone().applyMatrix4(m.compose(mid,q.setFromUnitVectors(Y,dir.clone().normalize()),V(r,dir.length(),r)));
    k.add(g,color,0,0,0,1,kind);
  }
  for(let i=0;i<N;i++){
    const {p,side,up,rot}=frames[i];
    const foot=p.clone().addScaledVector(up,-.6);
    lines[2].push(foot);
    for(const s of [-1,1]){
      const a=p.clone().addScaledVector(side,.79*s);
      lines[s===1?0:1].push(a);
      if(i%3===0)lamps.push([a.x,a.y+.13,a.z,1.37,s>0?0xff96bd:0x80edff,i*.36]);
      if(i%2===0)beam(foot,a,.065,brass,1);
    }
    k.add(tie.clone().applyMatrix4(m.compose(p.clone().addScaledVector(up,-.14),rot,V(2.04,.13,.22))),enamel,0,0,0);
    // The arches share the bank of the rails. The opening clears all six carriages.
    if((i>123&&i<177||i>315&&i<356)&&i%4===0){
      const arch=new THREE.TorusGeometry(3.64,.112,6,36);
      const center=p.clone().addScaledVector(up,1.28);
      const t=m.compose(center,rot,V(1,1,1));
      k.add(arch.applyMatrix4(t),brass,0,0,0,1,1);
      const hue=[0xff7deb,0x67dfff,pearl,0xff9b74][i/4%4];
      const ring=new THREE.TorusGeometry(3.46,.074,5,32).applyMatrix4(t);
      k.add(ring,hue,0,0,0,1,2);
      for(let j=0;j<16;j++){
        const a=j*TAU/16,b=V(3.64*Math.sin(a),3.64*Math.cos(a),0).applyMatrix4(t);
        lamps.push([b.x,b.y,b.z,1.32,hue,i*.31+j*.6]);
      }
      for(const s of [-1,1])beam(p.clone().addScaledVector(side,.89*s),center.clone().addScaledVector(side,3.64*s),.08,brass,1);
    }
    if(i%12!==0||p.y<1.8)continue;
    const base=V(p.x,hillHeight(p.x,p.z)-.38,p.z);
    beam(base,foot,.31,enamel);
    k.disk(brass,base.x,base.y+.72,base.z,.62,1.17,1);
    for(const s of [-1,1]){
      const arm=frames[(i+s*5+N)%N];
      beam(base.clone().lerp(foot,.57),arm.p.clone().addScaledVector(arm.up,-.63),.154,brass,1);
    }
    c.physics.circle(p.x,p.z,.6,base.y,foot.y);
  }
  lines.forEach((points,i)=>{
    const tube=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points,true),N,i===2?.21:.124,6,true);
    k.add(tube,[0xff709c,0x68dbff,brass][i],0,0,0,1,i===2?1:2);
  });
  k.finish(groupRoot);stars(groupRoot,lamps,c.botanical.clock);
}

function station(c){
  const g=group(c.scene,232,0,-26,-Math.PI/2), k=new Kit(c.fair.mats);
  k.box(enamel,0,.36,0,16,.72,8);
  k.box(pearl,0,.76,0,16.2,.12,8.2);
  for(let i=0;i<3;i++)k.box(brass,0,.6-.2*i,4.38+i*.44,8,.2,.49,1);
  c.physics.surface((x,z)=>Math.abs(z+26)<8.1&&x>=227.9&&x<=236.1 ? .82 :
    Math.abs(z+26)<4&&x>226.5&&x<228 ? .2*Math.ceil((x-226.5)/.5):null,[226,-35,237,-17]);
  for(const x of [-7.52,0,7.52]){
    const dome=new THREE.TorusGeometry(3.88,.115,6,32,Math.PI).rotateY(Math.PI/2);
    k.add(dome,brass,x,5,0,1,1);
    if(x===0)continue;
    for(const s of [-1,1]){
      k.disk(enamel,x,3,s*3.88,.23,4.86);
      k.disk(brass,x,4.7,s*3.88,.34,.62,1);
      c.physics.circle(232-s*3.88,x-26,.27,0,5);
    }
  }
  for(let i=0;i<20;i++){
    const arc=new THREE.CylinderGeometry(3.83,3.83,.82,28,1,true,-Math.PI/2,Math.PI).rotateZ(Math.PI/2).rotateX(-Math.PI/2);
    k.add(arc,i%2?enamel:rose,(i-9.5)*.816,5,0);
    k.light((i-9.5)*.815,4.85,3.9,.129);
  }
  k.box(brass,0,5,3.88,16.4,.22,.22,1);
  // Fluted valance, enamel stars and twin lanterns flank the station clock.
  const dome=new THREE.SphereGeometry(1,12,7);
  for(const s of [-1,1]){
    k.disk(brass,s*5.4,4.48,3.91,.038,1.07,1);
    k.add(dome,pearl,s*5.4,3.73,3.91,[.23,.39,.23],2);
    for(const y of [4.06,3.4])k.disk(brass,s*5.4,y,3.91,.215,.12,1);
    for(const x of [6.8,5.3,3.8]){
      k.disk(enamel,s*x,1.12,3.63,.49,.69);
      k.ring(brass,s*x,1.46,3.63,.51);
      for(let j=0;j<13;j++){
        const a=j*2.39;
        k.add(dome,[0xca2b64,0xff8da9,pearl,0x1d8a68][j%4],s*x+.39*Math.cos(a),1.62+j%3*.107,3.63+.34*Math.sin(a),.213);
      }
    }
  }
  for(let i=-9;i<=9;i++)k.add(dome,i%2?enamel:rose,i*.82,5,3.84,[.43,.43,.118]);
  for(const [r,z,tint,kind] of [[1.28,4,brass,1],[1.15,4.07,enamel,0]]){
    k.add(new THREE.CylinderGeometry(r,r,.11,48),tint,0,5.87,z,1,kind,0,Math.PI/2);
  }
  for(let j=0;j<12;j++){
    const a=j*TAU/12;
    k.light(.957*Math.cos(a),5.87+.957*Math.sin(a),4.16,.067,pearl);
  }
  k.box(pearl,0,6.28,4.17,.056,.81,.042,2);
  k.box(pearl,.278,5.87,4.17,.56,.056,.042,2);
  sign(g,'星 光 过 山 车',6.75,4.16,3.99);
  k.finish(g);
  for(const dz of [-5.4,5.4])c.lighting.lamp(228,3.6,-26+dz,8,0xffb577);
  c.engine.addCull(g,V(232,4,-26),11);
}

function carriage(c){
  const root=new THREE.Group(),k=new Kit(c.fair.mats);
  const shell=new RoundedBoxGeometry(1,1,1,2,.17);
  k.add(shell,rose,0,.44,0,[1.94,.64,2.38]);
  k.add(shell,enamel,0,.97,.78,[1.67,1.13,.51]);
  k.add(shell,brass,0,.76,-.89,[1.83,.54,.56],1);
  for(const s of [-1,1]){
    k.add(shell,rose,s*.87,.83,0,[.22,.61,2.16]);
    k.add(shell,brass,s*.93,.84,0,[.17,.082,2.04],1);
    k.light(s*.67,.87,-1.175,.14,pearl);
    for(const z of [-.7,.68])k.add(new THREE.CylinderGeometry(.23,.23,.24,12),enamel,s*.79,.16,z,1,0,0,0,Math.PI/2);
  }
  k.finish(root);
  return root;
}

export class Coaster {
  constructor(c){
    this.ctx=c;
    const {frames,length}=route();
    this.frames=frames;this.gap=2.63/length;
    rails(c,frames);station(c);
    const model=carriage(c);
    this.train=Array.from({length:6},()=>{const car=model.clone();c.scene.add(car);return car;});
    this.eye=V();this.u=0;
    c.interact.add({pos:V(228,1.4,-26),radius:5.25,label:'乘坐星光过山车',icon:'🎢',action:()=>this.board()});
  }
  place(u){
    this.u=u;
    this.train.forEach((o,i)=>{
      const a=THREE.MathUtils.euclideanModulo(u-i*this.gap,1)*N;
      const idx=Math.floor(a)%N, f=this.frames[idx], g=this.frames[(idx+1)%N];
      o.position.lerpVectors(f.p,g.p,a-idx);
      o.quaternion.slerpQuaternions(f.rot,g.rot,a-idx);
    });
  }
  board(){
    const c=this.ctx, lead=this.train[0], calm=c.reduceMotion||c.atmo.get('reduceMotion');
    const duration=calm?56:34, target=V();
    c.progress.activity('coaster');c.audio.sfx('magic');
    for(const car of this.train)car.visible=true;
    c.player.ride({label:'星光过山车',coaster:true,duration,
      update:(dt,pl)=>{
        const t=Math.min(pl.rideState.t/duration,1);
        this.place(t-.78*Math.sin(t*TAU)/TAU);
        this.eye.set(0,1.91,.04).applyQuaternion(lead.quaternion).add(lead.position);
      },
      pos:()=>this.eye,
      orient:camera=>{
        camera.quaternion.copy(lead.quaternion);
        if(calm)camera.lookAt(target.copy(Z).negate().applyQuaternion(lead.quaternion).add(this.eye));
        camera.rotateX(-.115);
      },
      onEnd:()=>c.player.teleport(V(224,0,-26),-Math.PI/2),
    });
  }
  get riding(){return !!this.ctx.player.rideState?.coaster;}
  update(dt){
    if(!this.riding){
      this.u=(this.u+dt/37)%1;
      const visible=this.ctx.camera.position.distanceToSquared(this.frames[Math.floor(this.u*N)].p)<245**2;
      for(const car of this.train)car.visible=visible;
      if(visible)this.place(this.u);
    }
  }
}
