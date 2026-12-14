// Open arcades on the inner bank of the railway. Hinges of each arch are
// placed on the same arc as the pylons, leaving every station road open.
import * as T from 'three';
import { Craft, sculpture, lapis, ivory, brass, ruby, v } from './Regalia.js';
import { TAU, mulberry32 } from '../utils/util.js';
import { mat4, instanced } from './props.js';
import { hillHeight,waterSdf,railR } from './zones.js';

const bay=13;
const limestone=0xeabda2;
const cube=new T.BoxGeometry();
function portico(){
  const k=new Craft();
  // Fluted pilasters, lapis base, carved capitals.
  k.turn([[1.58,-.18],[1.58,.54],[1.42,.81],[1.47,1.33],[1.22,1.52],[1.12,2.1],[.9,2.42],[.89,8.6],
    [1.18,9.13],[1.29,9.24],[1.35,9.81],[1.63,9.85],[1.63,10.45],[1.32,10.69],[1.21,15.7],[1.64,16.7],[.01,16.7]],limestone,0,.08,14);
  for(let j=0;j<10;j++){
    const a=j*TAU/10;
    k.turn([[.084,2.43],[.084,8.68]],brass,.83,.15,5,.9*Math.sin(a),.9*Math.cos(a));
    k.gem(lapis,1.23*Math.sin(a),12.98,1.23*Math.cos(a),[.33,2.31,.19],.22,.12,a);
    k.gem(brass,1.39*Math.sin(a),12.98,1.39*Math.cos(a),[.096,.79,.08],.3,1.04,a);
  }
  for(const [y,r] of [[.49,1.58],[1.45,1.42],[2.23,1.11],[8.87,1.26],[9.73,1.39],[10.41,1.67],[16.65,1.63]])
    k.ring(r,y,.098,brass,.68,.46,16);
  k.turn([[1.71,16.67],[1.72,17.19],[1.34,17.51],[1.15,17.69],[.74,18.18],[.049,21.22]],lapis,.35,.08,12);
  k.gem(0xffc476,0,21.4,0,[.24,.76,.24],.31,1.24);
  return k.done();
}
function tracery(){
  const k=new Craft();
  const arc=(r,w,z,col,m,l,n)=>k.add(new T.TorusGeometry(r,w,6,n,Math.PI),col,0,9.83,z,1,m,l);
  arc(6.47,.895,0,limestone,.1,.12,28);
  arc(5.63,.098,0,brass,.31,1.16,25);
  arc(6.53,.14,.865,brass,.94,.36,28);
  arc(6.53,.14,-.865,brass,.94,.36,28);
  for(const [w,h,y,col,l] of [[2.49,.56,16.75,limestone,.08],[2.83,.17,17.13,brass,.87],[2.61,.78,17.54,lapis,.11],[2.74,.116,17.96,brass,1.14]])
    k.add(cube,col,0,y,0,[bay,h,w],.12,l);
  for(const s of [-1,1]){
    for(const f of [-1,1]){
      k.add(new T.TorusGeometry(1.08,.116,5,18),brass,s*4.18,15.42,f*.23,1,.96,.24);
      k.gem(0xffbf7e,s*4.18,15.42,f*.23,[.49,.96,.33],.25,.98);
    }
  }
  for(let j=0;j<12;j++){
    const a=(j+.5)*Math.PI/12;
    k.gem(j%2?ruby:lapis,5.54*Math.cos(a),9.83+5.54*Math.sin(a),0,[.35,.57,.24],.7,.44,0,a-Math.PI/2);
    for(const s of [-1,1])k.gem(ivory,(j-5.5)*1.03,17.53,1.33*s,[.25,.33,.129],.1,1.15);
  }
  k.wire([[-5.42,9.85,0],[-3,8.71,0],[0,8.25,0],[3,8.71,0],[5.42,9.85,0]],.048,brass,.64,.49);
  for(let j=-12;j<=12;j++)k.gem(j%3?0xffcb71:0xff879b,j*.442,8.21+.0108*j*j,0,[.112,.213,.112],.12,1.81);
  return k.done();
}
function cupola(){
  const k=new Craft();
  k.turn([[.01,17.68],[3.61,17.7],[3.6,18.62],[2.87,19.44],[2.87,24.81],[3.7,25.14],
    [3.76,25.79],[3.49,26.3],[2.88,26.89],[2.11,27.43],[1.57,28.13],[.99,29.07],[.45,31.14],[.098,34.34]],lapis,.33,.07,24);
  for(let j=0;j<12;j++){
    const a=j*TAU/12,pt=(r,y)=>[r*Math.sin(a),y,r*Math.cos(a)];
    k.oval(j%3?0xffbd6c:0xff8d5c,...pt(2.806,21.96),[.627,2.41,.32],.16,1.84,a);
    k.add(cube,brass,...pt(3.105,21.96),[.068,4.44,.081],.75,.18,a);
    k.wire([pt(3.74,25.77),pt(2.57,27.22),pt(1.59,28.16),pt(.99,29.14),pt(.46,31.19),pt(.14,34.36)],.064,brass,.7,.54,11);
  }
  for(const [r,y] of [[3.61,18.53],[3,19.34],[3.16,22.33],[3.35,25.08],[3.73,25.81],[3,26.82],[1.04,29.31]])
    k.ring(r,y,.112,brass,.72,.62,24);
  k.gem(0xffb357,0,34.47,0,[.36,1.16,.36],.5,.94);
  return k.done();
}

// Little columns of silver-green foliage break up the spaces between walls.
// Build the silhouette from spirals of leaf sprays rather than cones.
function cypress(){
  const p=[],color=[],idx=[],rand=mulberry32(913);
  for(let i=0;i<76;i++){
    const t=i/76,theta=i*2.4,cs=Math.cos(theta),sn=Math.sin(theta);
    const r=(.71+.29*rand())*Math.pow(Math.sin(Math.PI*(.13+t*.87)),.47)*(1-.44*t);
    const first=p.length/3;
    for(const [u,v,h,lit] of [[.015,0,0,.24],[.98,-.594,.39,.58],[1.16,0,.22,.91],[.96,.594,.3,.75],[.69,.08,1.38,1.29]]){
      p.push((cs*u+sn*v)*r,.11+t*6.5+h,(sn*u-cs*v)*r);
      color.push(.036*lit,.215*lit,.137*lit);
    }
    for(const k of [0,1,2,0,2,3,2,1,4,2,4,3])idx.push(first+k);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(color,3));g.setIndex(idx);
  g.computeVertexNormals();return g;
}
export class Arcades {
  constructor(c){
    this.c=c;this.lines=[];this.pillars=[];
    const arch=tracery(),pillar=portico(),cap=cupola(),tree=cypress();
    const needles=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
    const random=mulberry32(20921);
    for(const [bearing,r,n] of [[-2.834,191,6],[-2.014,182,6],[-1.152,181,6],[-.431,186,6],[.334,185,6],[1.149,175,6],[1.967,175,6]]){
      const span=2*Math.asin(bay/(2*r));
      const piers=[],bays=[],spires=[],trees=[];
      const root=new T.Group();root.name='星灯回廊';
      const center=v(Math.cos(bearing)*r,0,Math.sin(bearing)*r);
      for(let j=0;j<=n;j++){
        const a=bearing+(j-n/2)*span,X=Math.cos(a),Z=Math.sin(a);
        const x=X*r,z=Z*r,yaw=-a-Math.PI/2;
        piers.push(mat4(x,0,z,yaw));
        this.pillars.push([x,z]);
        c.physics.circle(x,z,1.45,-1,10,'arcade');
        c.lighting.pool(x,z,7,[173,57,122],.64);
        if(j===0||j===n||j===n/2)spires.push(mat4(x,0,z,yaw,j===n/2?1:v(.72,.74,.72)).setPosition(x,j===n/2?0:4.62,z));
        if(j<n){
          const b=a+span/2,R=r*Math.cos(span/2);
          bays.push(mat4(R*Math.cos(b),0,R*Math.sin(b),-b-Math.PI/2));
          c.lighting.lamp(R*Math.cos(b),8.16,R*Math.sin(b),4.2,0xff9f41);
          c.lighting.pool(R*Math.cos(b),R*Math.sin(b),9,[245,106,31],.86);
        }
        for(const sign of [-1,1]){
          for(let i=0;i<3;i++){
            const d=r+sign*(5.46+random()*2.1),b=a+(i-1)*.0145;
            const tx=d*Math.cos(b),tz=d*Math.sin(b);
            if(Math.abs(d-railR(b))<5.15||waterSdf(tx,tz)<2.85)continue;
            trees.push(mat4(tx,hillHeight(tx,tz)-.32,tz,b,v(1.26,i===1?1.58:.97+random()*.33,1.26)));
          }
        }
      }
      const posts=sculpture(pillar,piers),roof=sculpture(cap,spires),arches=sculpture(arch,bays),shrubs=instanced(tree,needles,trees);
      root.add(posts,roof,arches,shrubs);c.scene.add(root);
      this.lines.push({root,center,posts,arches,shrubs});
      if(bearing>1.8)(c.reflectExtra??=[]).push(root);
    }
  }
  update(){
    const c=this.c;
    for(const {root,center,posts,arches,shrubs} of this.lines){
      const d=center.distanceToSquared(c.camera.position);
      root.visible=d<355**2||c.photoMode?.active;
      posts.castShadow=arches.castShadow=d<121**2;
      shrubs.visible=d<207**2||c.photoMode?.active;
    }
  }
}
