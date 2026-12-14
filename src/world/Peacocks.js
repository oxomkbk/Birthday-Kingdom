// Art-nouveau automata in the garden. Each eye is drawn in the local UVs
// of a curved feather, so the entire articulated fan fits into one draw.
import * as THREE from 'three';
import { Kit,group } from './LawnParty.js';
import { stars } from './Botanical.js';
import { TAU } from '../utils/util.js';
import { hillHeight } from './zones.js';
const V=(...p)=>new THREE.Vector3(...p);
const gold=0xffc759,cream=0xffebba,blue=0x006cb4,turquoise=0x04b7aa,navy=0x163564;
const oval=new THREE.SphereGeometry(1,20,13),plume=new THREE.SphereGeometry(1,9,7);
function featherFan(){
  const p=[],uv=[],a=[],idx=[];
  for(let row=0;row<3;row++){
    const n=23-row*4;
    for(let j=0;j<n;j++){
      const angle=(j/(n-1)-.5)*2.91,L=8.65-row*1.69-.73*Math.abs(angle);
      for(let i=0;i<=16;i++){
        const t=i/16,w=(.11+.49*Math.pow(Math.sin(t*Math.PI*.81),1.29))*(1-.15*row);
        for(let s=-1;s<=1;s++){
          p.push(s*w*(i===16?.038:1),t*L,.61*Math.sin(t*Math.PI)-.36*t*t-.22*s*s+row*.51);
          uv.push(s,t);a.push(angle,j+row*13);
          const b=p.length/3-1;
          if(i>0&&s<1)idx.push(b-3,b-2,b,b,b-2,b+1);
        }
      }
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setAttribute('fan',new THREE.Float32BufferAttribute(a,2));g.setIndex(idx);
  g.boundingSphere=new THREE.Sphere(V(0,4,0),11);
  return g;
}
function enamel(){
  return new THREE.ShaderMaterial({
    side:THREE.DoubleSide,uniforms:{time:{value:0},open:{value:1},pulse:{value:0}},
    vertexShader:`
      uniform float open,time;attribute vec2 fan; varying vec2 q;varying float id;
      void main(){
        vec3 p=position;
        float a=fan.x*open;
        p.xy=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xy;
        p.z+=.11*sin(fan.y*.67+time*1.44)*uv.y;
        id=fan.y;q=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 q;varying float id;uniform float pulse,time;
      void main(){
        float edge=abs(q.x), mid=1.-smoothstep(.015,.054,edge);
        float vein=q.y*76.-edge*4.;
        float bristle=.5+.5*cos(6.28318*vein);
        float irid=.5+.5*sin(5.*q.y+id*.78+time*.58);
        vec3 col=mix(vec3(.014,.087,.54),vec3(.02,.89,.72),irid);
        col*=.66+bristle*.16+.22*(1.-edge);
        vec3 gild=vec3(2.43,1.22,.22);
        col=mix(col,gild,.76*max(mid,smoothstep(.87,.986,edge)));
        float eye=length(vec2(q.x*1.23,(q.y-.85)*9.1));
        col=mix(col,gild,1.-smoothstep(.86,.94,eye));
        col=mix(col,vec3(.04,1.78,1.51),1.-smoothstep(.65,.71,eye));
        col=mix(col,vec3(.18,.024,.55),1.-smoothstep(.44,.51,eye));
        col+=vec3(1.,.91,.6)*exp(-eye*eye*41.)*(3.+pulse*7.);
        col+=pulse*vec3(.19,.72,.83)*pow(max(0.,sin(q.y*9.-time*6.+id*.25)),4.);
        gl_FragColor=vec4(col*(.52+.48*q.y),1.);
      }`});
}

function sculpture(c){
  const k=new Kit(c.fair.mats),root=new THREE.Group(),lights=[];
  // Deep footing for the slope of Star Hill.
  k.add(new THREE.CylinderGeometry(3.04,3.17,1.65,56),navy,0,-.41,0);
  for(const [r,y] of [[3.1,.16],[3,.41],[2.62,.74]]){
    k.disk(navy,0,y,0,r,.29);
    k.ring(gold,0,y+.13,0,r);
  }
  for(let i=0;i<36;i++){
    const a=TAU*i/36,x=2.28*Math.sin(a),z=2.28*Math.cos(a);
    k.add(plume,i%2?turquoise:gold,x,1,z,[.21,.18,.79],1,a,-.21);
    lights.push([x*1.22,1.14,z*1.22,.87,0x8cfbff,i]);
  }
  k.add(oval,blue,0,2.54,.25,[1.14,1.22,1.58],1);
  for(const s of [-1,1]){
    k.disk(gold,.43*s,1.37,.48,.12,.94,1);
    for(let i=0;i<9;i++){
      const angle=(i-4)*.22;
      k.add(plume,[blue,turquoise,navy,gold][i%4],s*(.87+.11*Math.cos(angle)),2.54+.52*Math.cos(angle),.39+.87*Math.sin(angle),[.31,.483,1.04],1,s*.21,-.32+angle*.47);
    }
  }
  const spine=new THREE.CatmullRomCurve3([V(0,2.5,.67),V(.03,3.33,1.09),V(-.36,4.15,1.2),V(-.07,4.93,1.49),V(.17,5.21,1.55)]);
  const neck=new THREE.TubeGeometry(spine,32,1,16),attr=neck.attributes.position;
  for(let i=0;i<=32;i++){
    const t=i/32,o=spine.getPointAt(t);
    for(let j=0;j<=16;j++){
      const ix=i*17+j,p=V().fromBufferAttribute(attr,ix).sub(o).multiplyScalar(.263+.57*(1-t)**2).add(o);
      attr.setXYZ(ix,p.x,p.y,p.z);
    }
  }
  neck.computeVertexNormals();k.add(neck,blue,0,0,0,1,1);
  k.add(oval,blue,.18,5.26,1.56,[.45,.43,.54],1);
  k.add(new THREE.ConeGeometry(.202,.53,12),gold,.23,5.21,2.11,1,1,0,Math.PI*.52);
  for(const s of [-1,1]){
    k.add(oval,cream,.18+.35*s,5.31,1.77,[.117,.129,.21]);
    k.add(oval,0x10092c,.18+.42*s,5.31,1.83,.086);
    k.light(.18+.45*s,5.34,1.89,.029);
  }
  for(let j=-2;j<=2;j++){
    const curve=new THREE.LineCurve3(V(.18,5.56,1.52),V(.18+j*.25,6.22-Math.abs(j)*.081,1.4));
    k.add(new THREE.TubeGeometry(curve,3,.022,5),gold,0,0,0,1,1);
    k.add(plume,cream,...curve.v2.toArray(),[.073,.18,.074],2);
  }
  k.finish(root);stars(root,lights,c.botanical.clock);return root;
}

export class Peacocks{
  constructor(c){
    this.ctx=c;this.sites=[];
    const model=sculpture(c),fan=featherFan();
    for(const [x,z,yaw,size] of [[40,60,-1.25,.88],[-40,60,1.25,.88],[119,119,-2.34,1.38],[-145,61,2.41,1]]){
      const y=hillHeight(x,z),o=group(c.scene,x,y,z,yaw);
      o.name='孔雀花园';o.scale.setScalar(size);o.add(model.clone());
      const mat=enamel(),tail=new THREE.Mesh(fan,mat);
      tail.position.set(0,1.98,-.97);tail.rotation.x=-.21;o.add(tail);
      const site={o,u:mat.uniforms,age:20};this.sites.push(site);
      c.physics.circle(x,z,size*3.07,y-1.6,y+1.48);
      c.lighting.pool(x,z,10*size,[33,163,208],.93);
      c.engine.addCull(o,V(x,y+5*size,z),12*size);
      const front=V(Math.sin(yaw),0,Math.cos(yaw)),pos=o.position.clone().addScaledVector(front,3.72*size);
      pos.y=hillHeight(pos.x,pos.z)+1.4;
      const spawn=pos.clone().addScaledVector(front,3.52);
      spawn.y=hillHeight(spawn.x,spawn.z);
      c.interact.add({pos,radius:5.18,icon:'🦚',label:'唤醒蓝羽孔雀',action:()=>this.wake(site)});
      if(x===40)c.festivalGardens.trips.push({id:'peacock',title:'🦚 孔雀花园',spawn,yaw,pitch:.42});
    }
  }
  wake(site){
    if(site.age<6)return;
    const c=this.ctx;
    site.age=0;c.audio.sfx('bloom');c.progress.activity('peacock');
    c.ui.toast('🦚 蓝羽开屏，愿你的每一天都有惊喜。');
    if(!c.reduceMotion&&!c.atmo.get('reduceMotion')){
      c.play.butterflySwarm(site.o.position.clone().add(V(0,3,0)),1);
      if(!c.atmo.get('reduceFlash'))c.confetti.burst(site.o.position.clone().add(V(0,8,0)),370);
    }
  }
  update(dt,t){
    const c=this.ctx,calm=c.reduceMotion||c.atmo.get('reduceMotion');
    for(const site of this.sites){
      const u=site.u;
      site.age+=dt;
      const flourish=THREE.MathUtils.smoothstep(site.age,0,1)*(1-THREE.MathUtils.smoothstep(site.age,1,3.3));
      u.open.value=calm?1:.88+.061*Math.sin(t*.57)-.51*flourish+.153*THREE.MathUtils.smoothstep(site.age,2,3.5)*(1-THREE.MathUtils.smoothstep(site.age,5,8));
      u.time.value=calm?0:t;
      u.pulse.value=site.age<8?Math.min(1,8-site.age):0;
    }
  }
}
