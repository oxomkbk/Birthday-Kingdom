// Individually folded petals and leaves at eye level. A single indexed plant
// is scattered in cells, with no per-blade CPU animation or transparent sorting.
import * as T from 'three';
import { TAU,mulberry32 } from '../utils/util.js';
import { hillHeight,PATHS,waterSdf } from './zones.js';
import { windUniform,mat4,instanced } from './props.js';
import { v } from './Regalia.js';

export class Frond {
  pos=[];col=[];idx=[];
  pt(p,c,g){
    this.pos.push(p.x,p.y,p.z);
    this.col.push(c.r*g,c.g*g,c.b*g);
  }
  // Curved keel and bright rolled edge. Open petals use a wider cupped tip.
  leaf(p,a,l,w,h,arch,c,light,bloom=false){
    const n=this.pos.length/3,X=Math.sin(a),Z=Math.cos(a);
    const tint=new T.Color(c);
    const add=(d,s,r,g)=>this.pt(v(p.x+X*l*d+Z*w*s,p.y+h*d+arch*r,p.z+Z*l*d-X*w*s),tint,g*light);
    add(0,0,0,.4);
    add(.54,-1,.98,.76);add(.5,0,1.38,1.08);add(.54,1,.89,.91);
    this.idx.push(n,n+2,n+1,n,n+3,n+2);
    if(bloom){
      add(.97,-.69,.26,1.39);add(1,.61,.16,1.17);
      this.idx.push(n+1,n+2,n+4,n+4,n+2,n+5,n+5,n+2,n+3);
    }else{
      add(1,0,0,1.42);
      this.idx.push(n+2,n+4,n+1,n+3,n+4,n+2);
    }
  }
  twig(p,q,r,col){
    const n=this.pos.length/3,c=new T.Color(col);
    for(let i=0;i<3;i++){
      const a=i*TAU/3,d=v(r*Math.cos(a),0,r*Math.sin(a));
      this.pt(p.clone().add(d),c,.58);this.pt(q.clone().addScaledVector(d,.82),c,.93);
      const j=n+2*i,k=n+2*((i+1)%3);
      this.idx.push(j,k,j+1,j+1,k,k+1);
    }
  }
  done(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(this.col,3));
    g.setIndex(this.idx);g.computeVertexNormals();return g;
  }
}
function bellCluster(){
  const k=new Frond(),r=mulberry32(813);
  let p=v();
  for(let j=0;j<33;j++){
    const t=j/33,a=2.4*j;
    const q=v(.079*Math.sin(t*5),-3.22*t-.012,.135*Math.sin(t*7));
    k.twig(p,q,.018-.011*t,0x766331);
    const d=.119-.047*t;
    if(j<11)k.leaf(q,a+2,.28,.097,-.32,.09,0x36906a,.93);
    const b=q.clone().add(v(d*Math.sin(a),-.046,d*Math.cos(a)));
    for(let i=0;i<5;i++){
      k.leaf(b,a+i*TAU/5,d*1.57,d*.78,-d*(1.12+r()*.62),d*.7,0xffd1ff,.64+t*.54+r()*.28,true);
    }
    k.leaf(b,a,d*.63,d*.48,-d*1.3,d*.19,0xffebb8,2,true);
    p=q;
  }
  return k.done();
}
function flowers(){
  const k=new Frond();
  for(let j=0;j<19;j++){
    const a=2.4*j,d=.6-.022*j;
    k.leaf(v(),a,d,.108,.146+j*.023,.223,j%3?0x47945c:0x97ad55,1);
  }
  for(let j=0;j<3;j++){
    const a=j*2.4,l=.096+j*.11,h=.78+j*.19;
    const axis=t=>v(l*Math.cos(a)*t*t,h*t,l*Math.sin(a)*t);
    let p=v();
    for(let i=1;i<=7;i++){
      const q=axis(i/7);
      k.twig(p,q,.013,0x64a844);p=q;
      if(i<=4)k.leaf(q,i*2.4+a,.21,.059,.082,.117,0x6c9950,.8);
    }
    for(let i=0;i<11;i++){
      const q=axis(1-i*.044),b=i*2.4+a,R=.059+i*.006;
      for(let m=-1;m<=1;m++)
        k.leaf(q,b+m*.68,R,.061,-.012-m*m*.033,.039,m===0?0xffa5c3:0xda689c,.95,true);
      k.leaf(q,b,R*.84,.032,.034,.018,0xffdf7c,1.51,true);
    }
  }
  return k.done();
}
function fern(){
  const k=new Frond();
  for(let i=0;i<8;i++){
    const a=i*2.4,h=.39+i*.067,b=1-i*.072;
    let p=v();
    for(let j=1;j<=9;j++){
      const t=j/9,q=v(Math.cos(a)*b*t,h*(t+.39*Math.sin(t*3.6)),Math.sin(a)*b*t);
      k.twig(p,q,.014,0x68a350);
      for(const s of [-1,1]){
        const d=Math.sin(t*2.81);
        k.leaf(q,Math.PI/2-a+s*(.42+.75*d),.24*d,.045*d,.048+.1*(1-t),.06*d,i%3?0x46a277:0xadc663,.52+.71*t);
      }
      p=q;
    }
  }
  return k.done();
}
export function plants(c,vines=false){
  const m=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
  m.customProgramCacheKey=()=>vines?'tassel':'fern';
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,c.lighting.uniforms,{breeze:windUniform});
    s.vertexShader='uniform float breeze,festivalPower;uniform sampler2D festivalMap;varying vec3 bounce;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      vec3 transformed=position;
      vec3 center=(modelMatrix*instanceMatrix[3]).xyz;
      float r=distance(cameraPosition,center);
      float t=abs(position.y);
      float bend=sin(1.1*breeze+center.x*1.71+center.z+.76*t)+.33*sin(2.4*breeze+center.z*4.);
      transformed.x+=bend*t*t*${vines?'.015':'.059'};
      transformed.z+=.013*t*sin(center.x-breeze);
      ${vines?'':'transformed*=1.-smoothstep(23.,34.,r);'}
      vec4 lum=texture2D(festivalMap,center.xz/384.+.5);
      bounce=(vec3(.27,.19,.29)+.78*lum.rgb*festivalPower)*(.66+.34*lum.a);
    `);
    s.fragmentShader='varying vec3 bounce;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*bounce;');
  };
  return m;
}
export class Understory{
  constructor(c){
    this.c=c;this.cells=[];this.vines=[];
    const bells=bellCluster(),vine=plants(c,true),plant=plants(c),rosette=flowers(),green=fern();
    const r=mulberry32(2038),grid=new Map();
    function scatter(x,z,size,k){
      const X=Math.abs(x),d=Math.hypot(x,z);
      if(d<58||waterSdf(x,z)<1||Math.hypot(X-52,z-96)<11.7||Math.hypot(X-63,z+88)<10||
         Math.hypot(X-108,z+55)<15||Math.hypot(X-61,z-130)<15||Math.hypot(x-132,z-6)<30||
         X<31&&z< -101&&z> -159||Math.hypot(x+104,z-100)<23||X<20&&z>110&&z<132)return;
      for(const [[a,b],[u,w],width] of PATHS){
        const dx=u-a,dz=w-b,t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
        if((x-a-t*dx)**2+(z-b-t*dz)**2<(width*.5+1.31)**2)return;
      }
      const key=(Math.floor(x/32)+13)*37+Math.floor(z/32);
      if(!grid.has(key))grid.set(key,[[],[]]);
      grid.get(key)[k].push(mat4(x,hillHeight(x,z)-.057,z,r()*TAU,size));
    }
    for(const tree of c.botanical.groves){
      const points=tree.userData.boughs,loc=[],colors=[];
      for(const [x,y,z] of points){
        const s=.5+r()*.97;
        loc.push(mat4(x,y,z,r()*TAU,v(.78+r()*.55,s,.79+r()*.56),r()*.22-.11,r()*.18-.09));
        colors.push(new T.Color(tree.userData.rose?(r()<.5?0xff78ad:0xffc3dc):(r()<.5?0x9f73ff:0xffa6ef)));
      }
      const b=instanced(bells,vine,loc,{colors,receive:true});
      b.name='紫藤花穗';tree.add(b);this.vines.push({tree,b});
      const {x,z}=tree.position;
      for(let j=0;j<26;j++){
        const a=j*2.4,d=(1.58+3.8*r())*tree.scale.x;
        scatter(x+d*Math.sin(a),z+d*Math.cos(a),.46+r()*.91,j%4===0?1:0);
      }
    }
    // Make banks of foliage rather than uniformly filling the paths.
    for(const [[x,z],[u,w],width] of PATHS){
      const dx=u-x,dz=w-z,L=Math.hypot(dx,dz);
      for(const sign of [-1,1])for(let j=4+r()*4;j<L-2;j+=4.1+r()*7.6){
        const d=sign*(width/2+3+r()*4.38);
        const X=x+(dx*j+dz*d)/L,Z=z+(dz*j-dx*d)/L;
        if(Math.abs(X)<14&&Z>53||Math.hypot(X-78,Z+32)<26||Math.abs(Z+26)<6&&X>145||Z< -146)continue;
        for(let i=0;i<8;i++)scatter(X+r()*3.2-1.6,Z+r()*3.2-1.6,.49+r()*.61,i%3===0?1:0);
      }
    }
    for(const [a,b] of grid.values())for(const [loc,g] of [[a,green],[b,rosette]]){
      if(!loc.length)continue;
      const m=instanced(g,plant,loc,{receive:true});m.name='林下蕨与花穗';
      m.matrixAutoUpdate=false;m.matrixWorldAutoUpdate=false;
      c.scene.add(m);this.cells.push(m);
    }
  }
  update(){
    const p=this.c.camera.position;
    for(const {tree,b} of this.vines)b.visible=tree.position.distanceToSquared(p)<(this.c.engine.lod>=5?29:46)**2;
    for(const m of this.cells){
      const b=m.boundingSphere;
      m.visible=b.center.distanceToSquared(p)<(34+b.radius)**2;
    }
  }
}
