// Close-up table settings for the celebration plaza. All four long tables
// reuse one baked model, as do the two patisserie stands.
import * as THREE from 'three';
import { Kit } from './LawnParty.js';
import { roseGeometry } from './props.js';
import { TAU } from '../utils/util.js';
const V=(...p)=>new THREE.Vector3(...p);
const gold=0xffba45,white=0xffebda,rose=0xd62b56,berry=0xee1235;
const sphere=new THREE.SphereGeometry(1,9,6),bead=new THREE.SphereGeometry(1,7,4);
const bow=new THREE.TorusGeometry(.071,.021,6,13);

function flounce(k,r,y,c){
  const g=new THREE.LatheGeometry([[r+.054,.08],[r+.013,.26],[r,y-.05],[r-.035,y]].map(v=>new THREE.Vector2(...v)),144);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const a=Math.atan2(p.getX(i),p.getZ(i));
    const f=1+.026*Math.sin(a*32)*(1-p.getY(i));
    p.setXYZ(i,p.getX(i)*f,p.getY(i)+Math.max(0,.18-p.getY(i))*.69*Math.sin(a*8)**2,p.getZ(i)*f);
  }
  g.computeVertexNormals();
  k.add(g,c,0,0,0);
  for(let j=0;j<24;j++){
    const a=j*TAU/24;
    k.add(sphere,j%2?0xff9db8:0xf44675,r*Math.sin(a),y-.114,r*Math.cos(a),[.207,.151,.048],0,a);
    k.light((r+.016)*Math.sin(a),y-.249,(r+.016)*Math.cos(a),.024,white);
  }
  k.ring(gold,0,y-.014,0,r,1);
}
function cakeCart(c){
  const root=new THREE.Group(),k=new Kit(c.fair.mats);
  flounce(k,1.485,.948,white);
  // Ruffled piped cream, fruit, gold leaf and a birthday candle.
  for(const [r,y,col] of [[.42,1.3,0xed5480],[.32,1.6,0xffad87],[.22,1.86,0xda255a]]){
    k.disk(col,.6,y-.054,0,r+.006,.092);
    k.ring(gold,.6,y-.106,0,r+.011,1);
    k.disk(white,.6,y+.011,0,r+.025,.047);
    const n=Math.floor(68*r);
    for(let i=0;i<n;i++){
      const a=TAU*i/n,x=Math.sin(a),z=Math.cos(a);
      k.add(bead,white,.6+r*x,y+.012,r*z,[.057,.052+(i%3)*.033,.057]);
      if(i%2===0)k.add(sphere,berry,.6+(r-.028)*x,y+.081,(r-.028)*z,[.043,.056,.044]);
    }
  }
  k.disk(rose,.6,2.04,0,.039,.36);
  k.add(sphere,0xffbd4a,.6,2.304,0,[.041,.102,.041],2);
  k.add(roseGeometry(),rose,-.4,2.21,0,.237);
  for(let i=0;i<18;i++){
    const a=i*TAU/18;
    const x=1.28*Math.sin(a),z=1.28*Math.cos(a);
    k.add(roseGeometry(1),[white,rose,0xf9808f][i%3],x,.988,z,.22,0,a);
    k.add(sphere,0x146754,x,.964,z,[.194,.034,.12],0,a);
  }
  k.finish(root);return root;
}

function dinner(c){
  const root=new THREE.Group(),k=new Kit(c.fair.mats);
  for(const s of [-1,1]){
    for(const d of [.294,1.16])k.box(gold,0,.819,s*d,13.3,.015,.036,1);
    for(let i=0;i<11;i++){
      const x=-6.5+(i+.5)*13/11,z=s*.72;
      k.ring(gold,x,.834,z,.197,1);
      k.disk(0xe9915a,x,.87,z,.125,.061);
      for(let j=0;j<6;j++){
        const a=j*TAU/6;
        k.add(bead,j%2?0xe61047:0xffe7c0,x+.073*Math.sin(a),.918,z+.073*Math.cos(a),.042);
      }
      k.add(bead,0x6c2542,x,.949,z,.048);
      k.disk(0xf0627a,x+.32,1.07,s*.55,.046,.101);
      k.ring(gold,x+.32,1.15,s*.55,.055,1);
      for(const dx of [-.283,.278]){
        k.box(gold,x+dx,.818,z,.022,.018,.29,1);
        k.add(bead,gold,x+dx,.825,z-.173*s,[.044,.011,.054],1);
      }
      // Pleated chair bows face the path.
      for(const side of [-1,1]){
        k.add(bow,0xffbfb6,x+side*.088,.786,s*1.816,[1.34,.66,1],0,0,0,side*.41);
        k.add(sphere,rose,x+side*.054,.654,s*1.806,[.036,.17,.021],0,0,0,side*.33);
      }
      k.add(bead,gold,x,.785,s*1.846,.039,1);
      for(let j=0;j<4;j++){
        const a=x+13/11*((j+.5)/4-.5);
        k.add(bead,0xfeb3c8,a,.673,1.25*s,[.181,.186,.078]);
      }
      if(i===0||i===10)continue;
      if(i%2===0){
        k.add(roseGeometry(1),rose,x+.24,.892,.12*s,.196,0,x,.51);
      }else{
        k.add(sphere,berry,x-.2*s,1.096,.15*s,[.052,.06,.052]);
      }
    }
  }
  k.finish(root);return root;
}
export class Banquet{
  constructor(c){
    this.ctx=c;this.tables=[];
    const sweets=cakeCart(c),place=dinner(c);
    const add=(model,x,z,d)=>{
      const detail=model.clone();detail.position.set(x,0,z);detail.name='庆典餐具';
      c.plaza.group.add(detail);this.tables.push({detail,d});
    };
    for(const s of [-1,1]){
      add(sweets,s*11,33,29);
      add(place,s*15,-38,36);add(place,s*15,-43,36);
    }
  }
  update(){
    for(const {detail,d} of this.tables){
      detail.visible=this.ctx.camera.position.distanceToSquared(detail.position)<d*d*(this.ctx.photoMode?.active?4:1);
    }
  }
}
