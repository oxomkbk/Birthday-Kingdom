// Garden cake stands share a turned brass service, pendant lights, embroidered
// stool covers and a dessert tray. Only the nearest tables submit the filigree.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { TAU } from '../utils/util.js';
import { Craft,v,sculpture,brass,lapis,ruby,ivory } from './Regalia.js';
import { mat4 } from './props.js';
const pt=(a,r,y)=>v(Math.sin(a)*r,y,Math.cos(a)*r);
function teaRoom(){
  const k=new Craft();
  for(let i=0;i<20;i++){
    const a=i*TAU/20;
    const line=[pt(a,.09,5.83),pt(a,.58,5.37),pt(a,1.9,4.56),pt(a,3.31,4.13),pt(a,3.72,3.81)];
    k.wire(line,.038,brass,1,.27,16);
    k.wire([pt(a,.07,3.5),pt(a,1.31,4.12),line[2]],.027,brass,1,.19,8);
    k.dot(0xffc76c,...pt(a,2.73,4.188).toArray(),.069,.1,1.66);
  }
  k.ring(1.88,4.55,.064,brass,1,.41,48);
  k.ring(.66,3.44,.057,brass,1,.36,32);
  k.turn([[.077,2.3],[.196,2.484],[.081,2.74],[.08,2.82],[.246,3.14],[.096,3.4],[.1,3.68]],brass,1,.29,24);
  for(let i=0;i<12;i++){
    const a=i*TAU/12;
    k.wire([pt(a,.13,3.13),pt(a,.56,3.06),pt(a,.75,3.29),pt(a,.65,3.47)],.031,brass,1,.22,10);
    k.gem(i%2?0xffd176:0xff9aa8,...pt(a,.56,2.92).toArray(),[.068,.169,.068],.25,1.21);
    k.dot(ivory,...pt(a,.69,3.54).toArray(),[.076,.144,.076],.32,2.19);
    const x=1.84*Math.sin(a),z=1.84*Math.cos(a);
    k.gem(brass,x,.736,z,[.06,.142,.084],1,.55,a);
  }
  for(let i=0;i<6;i++){
    const a=i*TAU/6,{x,z}=pt(a,2.64,0);
    k.turn([[.337,.081],[.342,.137],[.29,.15],[.235,.194],[.286,.34],[.337,.42],[.36,.448]],lapis,.32,.23,20,x,z);
    for(const [h,r] of [[.122,.344],[.414,.349],[.571,.448]])k.ring(r,h,.022,brass,1,.47,18,x,z);
    // Seat backs, shaped like a pair of small heart-shaped scrolls.
    for(const s of [-1,1]){
      const path=[[.25,.37],[.36,.95],[.296,1.23],[.14,1.26],[0,1.09],[.093,.989],[.17,1.05]];
      k.wire(path.map(([u,y])=>pt(a,.34+.12*y,y).add(pt(a+Math.PI/2,u*s,0)).add(v(x,0,z))),.034,brass,1,.27,19);
    }
    k.dot(ruby,...pt(a,3.1,.912).toArray(),[.287,.263,.076],.15,.18,a);
    k.gem(honey,...pt(a,3,.89).toArray(),[.064,.093,.067],1,.5,a);
    const b=a-.4,X=1.215*Math.sin(b),Z=1.215*Math.cos(b);
    k.turn([[.25,1.108],[.244,1.155],[.199,1.161],[.051,1.179],[.047,1.294],[.218,1.308],[.238,1.338],[0,1.349]],ivory,.07,.17,22,X,Z);
    k.ring(.237,1.341,.011,brass,1,.41,22,X,Z);
    for(let j=0;j<2;j++){
      const y=1.41+j*.114;
      for(const s of [-1,1])k.oval([0xf5849a,0xffbf43,0x73dfa7][(j+i)%3],X,y+.025*s,Z,[.128,.04,.128],.06,.11);
      k.ring(.103,y,.016,ivory,0,.21,18,X,Z);
    }
    k.oval(ruby,X,1.617,Z,[.053,.063,.053],.13,.24);
  }
  // Pearl and enamel badge set in the pastry stand.
  for(let j=0;j<28;j++){
    const a=j*TAU/28;
    k.dot(j%2?honey:ivory,...pt(a,.717,1.42).toArray(),.064,.31,.16);
  }
  k.ring(.714,1.29,.02,brass,1,.42);
  k.ring(.714,1.56,.02,brass,1,.42);
  return k.done();
}
const honey=0xffcb62;
let service;
export function dressTable(detail){
  service??=teaRoom();
  detail.add(sculpture(service));
}

// Looped satin bows are swept ribbons with two distinct rolled faces.
export function giftFinish(){
  const k=new Craft();
  for(let i=0;i<6;i++){
    const a=TAU*i/6+.23;
    const axes=[pt(a,1,0),pt(a+Math.PI/2,1,0)];
    const g=new T.PlaneGeometry(1,1,22,4),p=g.attributes.position;
    for(let j=0;j<p.count;j++){
      const u=(p.getX(j)+.5)*TAU,t=p.getY(j),w=.134+.043*Math.sin(u*.5);
      const d=.031+(.19+(i%2)*.042)*(1.-Math.cos(u))-.035*t*t;
      const P=axes[0].clone().multiplyScalar(d).addScaledVector(axes[1],w*t);
      p.setXYZ(j,P.x,.084+.111*Math.sin(u)+.34*d+.021*t*t,P.z);
    }
    g.computeVertexNormals();g.translate(0,1,0);k.add(g,brass,0,0,0,1,.69,.32);
    const back=g.clone();back.index.array.reverse();back.computeVertexNormals();
    k.add(back,0xd56337,0,0,0,1,.63,.24);
  }
  k.oval(ruby,0,1.129,0,[.093,.09,.093],.61,.27);
  k.ring(.093,1.146,.012,brass,1,.47,20);
  for(const y of [.076,.85,.925])k.add(new RoundedBoxGeometry(1.021,.017,1.021,1,.007),brass,0,y,0,1,.9,.35);
  for(let i=0;i<4;i++){
    const a=TAU*i/4;
    for(const s of [-1,1]){
      const X=pt(a,.505,.485).add(pt(a+Math.PI/2,.295*s,0));
      k.gem(brass,...X.toArray(),[.108,.201,.017],1,.25,a);
      k.gem(ivory,...X.add(pt(a,.011,0)).toArray(),[.083,.143,.016],.63,.41,a);
    }
  }
  return k.done();
}
export function wrapPile(c,pattern,items){
  const bows=sculpture(pattern,items.map(([X,Y,Z,a,s,h])=>mat4(X,Y,Z,a,v(s,h,s))));
  bows.name="锦缎礼物";c.scene.add(bows);
  return bows;
}
