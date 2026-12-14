import { entryPorch } from './Belvedere.js';
// Goldsmiths' work is instanced independently of the building shells. All
// ornaments are modelled in the plane of a south-facing bay (+Z outwards).
import * as T from 'three';
import {Craft,sculpture,v,ivory,brass,lapis,ruby} from './Regalia.js';
import {mat4} from './props.js';
import {TAU} from '../utils/util.js';
const box=new T.BoxGeometry(),shell=0xf6cab1,honey=0xffbc53,wine=0x921740;
function slab(k,x,y,z,w,h,d,col=brass,m=1,l=.18,roll=0){
  k.add(box,col,x,y,z,[w,h,d],m,l,0,roll);
}
function rim(k,x,y,z,r,w,col=brass,intensity=.35,steps=32){
  k.add(new T.TorusGeometry(r,w,5,steps),col,x,y,z,1,1,intensity);
}
function blossom(k,x,y,z,r,col){
  for(let i=0;i<6;i++){
    const a=i*TAU/6;
    k.dot(col,x+r*.56*Math.sin(a),y+r*.56*Math.cos(a),z,[.32*r,.5*r,.23*r],.21,.14,0,-a);
  }
  k.gem(brass,x,y,z+.23*r,[.39*r,.39*r,.29*r],1,.72);
}
// A pointed surround matches the proportions of the leaded windows.
// The jamb and drip stone project by different depths to catch the moonlight.
function windowDress(){
  const k=new Craft();
  for(const s of [-1,1]){
    for(const [a,d,col,rad,shine] of [[1.32,.19,ivory,.115,.08],[1.18,.285,brass,.048,.43]]){
      const x=s*a;
      k.wire([[x,.62,d],[x,2.28,d],[x,3.59,d],[x*.89,4.09,d],[x*.35,4.62,d],[0,5.11,d]],rad,col,col===brass?1:0,shine,14,6);
    }
    k.turn([[.22,.45],[.22,.69],[.138,.85],[.102,3.38],[.186,3.47],[.186,3.62]],shell,0,.16,9,s*1.48,.13);
    k.gem(brass,s*1.48,3.74,.16,[.166,.32,.166],1,.36);
  }
  slab(k,0,.49,.21,3.56,.26,.45,shell,0,.16);
  slab(k,0,.62,.31,3.64,.065,.48,brass);
  slab(k,0,.32,.18,3.36,.09,.34,lapis,0);
  k.gem(honey,0,5.09,.22,[.19,.33,.15],1,.95);
  return k.done();
}
function corinthian(){
  const k=new Craft();
  k.turn([[.84,.34],[.84,.56],[.75,.63],[.69,.8],[.64,.86],[.62,.99],[.588,1.12],[.556,9.26],[.62,9.36],[.69,9.52],[.88,10.3],[1,10.5],[1,10.66]],ivory,.14,.1,32);
  for(const [r,y,t] of [[.79,.64,.077],[.64,1.08,.067],[.608,1.37,.041],[.58,9.17,.055],[.65,9.51,.085],[.98,10.42,.067]])
    k.ring(r,y,t,brass,1,.33,22);
  for(let j=0;j<16;j++){
    const a=j*TAU/16,si=Math.sin(a),co=Math.cos(a);
    k.add(new T.CylinderGeometry(.035,.047,7.76,5),j%2?0xf2ba74:0xe6b199,.578*si,5.25,.578*co,1,.73,.08);
    k.gem(brass,.819*si,9.94,.819*co,[.189,.48,.099],1,.43,a);
    k.dot(ivory,.938*si,10.29,.938*co,.12,.34,.43);
  }
  for(const [y,r,h,col] of [[10.78,1.08,.32,shell],[10.99,1.17,.14,brass],[11.1,1.11,.21,lapis]]){
    slab(k,0,y,0,r*2,h,r*2,col,.45,.14);
  }
  return k.done();
}
function curtain(width,height,depth){
  // A scalloped, pleated velvet swag with two rolled edges and gold tassels.
  const k=new Craft(),g=new T.PlaneGeometry(1,1,48,6),p=g.attributes.position;
  const rows=[[],[]];
  for(let i=0;i<p.count;i++){
    const u=p.getX(i)+.5,t=.5-p.getY(i),x=width*(u-.5);
    const fold=Math.sin(Math.PI*u),y=-height*(.08+t*.19+fold*(.56+.17*t))-.037*Math.sin(18*u);
    const z=depth*Math.sin(u*19*Math.PI)*(1-.27*t)+.19*fold;
    p.setXYZ(i,x,y,z);
    if((t===0||t===1)&&i%49%3===0)rows[t].push(v(x,y,z+.032));
  }
  g.computeVertexNormals();
  k.add(g,wine,0,0,0,1,.15,.18);
  for(const points of rows)k.wire(points,.05,honey,1,.86,42);
  for(const i of [4,8,12]){
    const a=rows[1][i];
    k.wire([a,a.clone().add(v(0,-.32,0))],.021,honey,1,.45,2);
    k.gem(0xffbd77,a.x,a.y-.44,a.z,[.095,.182,.095],.5,1.77);
  }
  return k.done();
}
function coffer(){
  const k=new Craft();
  slab(k,0,0,0,3.98,.15,3.97,lapis,.25,.36);
  for(const s of [-1,1]){
    slab(k,s*1.89,-.104,0,.17,.16,4);
    slab(k,0,-.104,s*1.89,3.77,.16,.17);
    for(const b of [-1,1])k.add(box,brass,s*1.27,-.122,b*1.27,[.052,.12,1.48],1,.42,-s*b*Math.PI/4);
  }
  k.ring(1.41,-.12,.044,brass,1,.56);
  k.ring(.86,-.118,.076,ivory,.4,2.1);
  for(let i=0;i<12;i++){
    const a=i*TAU/12;
    k.gem(brass,.61*Math.sin(a),-.126,.61*Math.cos(a),[.121,.17,.63],1,.62,a);
  }
  k.oval(honey,0,-.19,0,[.46,.32,.46],.31,1.47);
  return k.done();
}
function fanlight(k){
  const z=-109.05;
  k.add(new T.CircleGeometry(2.98,48,0,Math.PI),lapis,0,7.53,z,1,.38,.22);
  for(const r of [.69,2.26,2.82,3.02]){
    k.add(new T.TorusGeometry(r,.082,6,44,Math.PI),brass,0,7.53,z+.071,1,1,.45);
  }
  for(let i=0;i<11;i++){
    const a=(i+.5)*Math.PI/11,X=Math.cos(a),Y=Math.sin(a);
    k.dot(i%2?0xe83f70:0x2c99b8,1.47*X,7.53+1.47*Y,z+.061,[.192,.741,.125],.5,.91,0,a-Math.PI/2);
    k.gem(ivory,2.54*X,7.53+2.54*Y,z+.051,.139,.18,1.32);
  }
  for(const s of [-1,1]){
    slab(k,s*3.24,3.92,-109.44,.36,7.12,.9,lapis,.37,.15);
    for(const d of [3.08,3.44])slab(k,s*d,3.94,-108.97,.076,7.14,.074,brass,1,.87);
  }
  slab(k,0,7.53,z,6.99,.13,.4,brass,1,.66);
  blossom(k,0,7.88,z+.19,.57,0xff7292);
}
function lacquer(s){
  const k=new Craft();
  for(const y of [1.84,5.34]){
    for(const d of [-1,1]){
      slab(k,d*1.23,y,.198,.064,3.06,.062);
      slab(k,0,y+d*1.49,.198,2.48,.067,.066);
      for(const m of [-1,1])k.gem(ivory,m*1.03,y+d*1.27,.225,[.09,.134,.087],.2,.39);
    }
    for(const m of [-1,1]){
      const a=y<3?y:y+.29;
      k.wire([[0,a+.96,.222],[.64*m,a+.39,.24],[.69*m,a-.26,.25],[.27*m,a-.52,.23],[.24*m,a-.21,.245],[.43*m,a-.25,.245]],.044,brass,1,.34,21);
    }
    blossom(k,0,y+.15,.29,.33,y<3?0xfd5578:honey);
  }
  rim(k,s*1.01,3.39,.29,.15,.041);
  k.dot(honey,s*1.01,3.51,.29,.085,1);
  return sculpture(k.done());
}
function parterre(col){
  const k=new Craft();
  // Rose window with a bevelled blue-black recess and radial, enamel leaves.
  k.add(new T.CylinderGeometry(5.31,5.48,.74,48).rotateX(Math.PI/2),0x101332,0,0,0,1,.23,.26);
  for(const [r,w] of [[5.27,.24],[4.94,.051],[4.19,.103],[3.77,.068],[1.66,.116]])rim(k,0,0,.43,r,w,brass,.85,52);
  for(let i=0;i<16;i++){
    const a=i*TAU/16,X=Math.sin(a),Y=Math.cos(a);
    k.oval(i%2?col:0xff9a86,X*2.79,Y*2.79,.442,[.357,1.04,.18],.12,1.54,0,-a);
    k.gem(ivory,X*4.52,Y*4.52,.45,[.26,.32,.168],.5,1.67,0,-a);
    k.gem(honey,X*5.57,Y*5.57,.24,[.27,i%4?.37:.85,.315],1,.65,0,-a);
  }
  blossom(k,0,0,.45,1.57,col);
  return k.done();
}
// Cloisonné diadem at the foot of each broad dome. The narrow ribs flare
// to the same catenary profile as the lathed roof, with separate gilded fronds.
function diadem(){
  const k=new Craft();
  const band=[[13.04,-.08],[13.42,.09],[13.64,.28],[13.82,1.07],[13.93,1.27],[13.94,1.67]];
  k.turn(band,0x143756,.39,.18,72);
  for(const [R,y,t] of [[13.48,.11,.157],[13.58,.36,.062],[13.94,1.08,.089],[14.01,1.45,.081]])k.ring(R,y,t,brass,1,.58,72);
  for(let i=0;i<24;i++){
    const a=i*TAU/24;
    const pt=(b,y,d)=>v(d*Math.sin(a+b),y,d*Math.cos(a+b));
    for(const s of [-1,1]){
      k.wire([pt(.128*s,1.48,13.97),pt(.055*s,2.89,14.24),pt(0,4.93,14.04)],.081,brass,1,.83,10,4);
      k.wire([pt(.116*s,1.52,14.01),pt(.084*s,3.91,14.26),pt(.042*s,6.03,13.83),pt(0,8.17,13.2)],.061,brass,1,.41,14,4);
    }
    k.gem(i%2?0x3ccddd:0xff5187,...pt(0,2.75,14.28).toArray(),[.44,1.02,.29],.58,.86,a);
    k.gem(ivory,...pt(.132,.733,13.93).toArray(),[.18,.325,.21],.32,1.28,a);
    k.dot(honey,...pt(0,5.17,14.04).toArray(),.185,1,.78);
    if(i%3===0)k.gem(0xffd786,...pt(0,8.04,13.35).toArray(),[.31,.67,.168],1,1.21,a);
  }
  return k.done();
}
function parapet(){
  const k=new Craft();
  for(const s of [-1,1]){
    slab(k,s*15.66,15.26,-108.47,24.79,.49,1.49,lapis,.31,.08);
    slab(k,s*15.66,16.52,-107.98,24.79,.126,.16,brass,1,.53);
    for(let i=0;i<27;i++){
      const x=s*(3.76+.91*i);
      k.turn([[.175,15.44],[.153,15.62],[.06,15.68],[.146,16.07],[.078,16.3],[.166,16.47]],ivory,.35,.092,7,x,-108);
    }
    for(const x of [10.1,14.73,19.06,27.6]){
      slab(k,s*x,16.18,-108,.76,1.39,.714,ivory,.16,.14);
      slab(k,s*x,16.94,-108,.92,.162,.879,brass,1,.48);
      k.oval(0xffc65e,s*x,17.51,-108,[.44,.68,.44],.3,1.67);
      k.gem(brass,s*x,18.36,-108,[.19,.34,.19],1,.41);
    }
  }
  // A projecting loggia beneath the clock.
  for(const [y,w,h,c] of [[26.58,13.64,.73,lapis],[27.07,13.69,.16,brass],[27.32,13.97,.34,shell],[27.58,14.21,.15,brass],[28.74,13.75,.17,brass]])slab(k,0,y,-114.19,w,h,1.21,c,.62,.29);
  for(let j=-9;j<=9;j++){
    const x=j*.716;
    k.turn([[.14,27.62],[.09,27.84],[.143,28.24],[.05,28.5],[.141,28.73]],ivory,.19,.27,8,x,-113.78);
    k.gem(j%2?ruby:honey,x,26.59,-113.54,[.21,.29,.12],.8,.51);
  }
  for(const s of [-1,1]){
    k.wire([[0,17.83,-101.1],[s*.76,18.56,-101.1],[s*1.58,18.91,-101.1],[s*1.44,19.71,-101.1],[s*.64,19.78,-101.1],[0,18.95,-101.1]],.099,brass,1,.81,18);
    k.gem(ruby,s*.68,18.96,-101.11,[.339,.442,.24],.45,.8);
    k.wire([[0,17.82,-101.1],[s*2.61,17.49,-101.1],[s*5.22,16.3,-101.19],[s*6.68,16.46,-101.1],[s*6.88,17.17,-101.1],[s*6.13,17.48,-101.1],[s*5.96,16.94,-101.1]],.09,brass,1,.47,21);
  }
  return k.done();
}

function newCourt(Wing,side){
  const b=new Wing(),s=side,tile=s>0?0x154a68:0x792455;
  // Two galleries, built above the old through archways. A second arcade
  // bears the rear wall so the woodland and the key below remain accessible.
  b.wing(s*53,-138.5,47.5,10.17,17.25);
  b.wing(s*40,-139.2,18.5,27.43,10.55);
  b.tower(s*38,-139.4,27.7,5.53,19.91,22.7,0);
  b.tower(s*46.3,-140.2,26,3.34,9.3,15.4,2);
  b.tower(s*57.5,-139,20,7.03,12.2,17.12,1);
  b.tower(s*68.5,-139,25.7,3.33,10.13,14.68,2);
  b.tower(s*73.5,-137.1,23,2.32,6.92,10.44,0);
  b.tower(s*32,-132.8,11,2.47,24.22,10.57,1);
  b.block(s*57.5,22.62,-132.67,12.5,19.8,3.53,tile,0,3,3);
  for(const m of [-1,1]){
    const x=s*57.5+6.6*m;
    b.tower(x,-131.6,10.14,1.29,15.93,7.22,0);
    b.block(x,21.66,-131.6,.29,5,.44,brass,2);
  }
  for(const y of [10.78,16.09,27.37,32.69]){
    b.block(s*57.5,y,-131.38,13.85,.34,2.32,lapis,0);
    b.block(s*57.5,y+.161,-131.38,13.95,.074,2.38,brass,2);
  }
  for(let i=0;i<7;i++){
    const x=(33+7*i)*s;
    b.block(x,10.32,-138.5,7,.57,11.45,tile);
    b.block(x,10.02,-138.5,6.83,.09,10.94,brass,1);
    b.block(x,9.925,-138.5,6.42,.11,10.56,lapis);
    b.block(x,9.84,-138.5,1.86,.17,1.86,brass,2);
  }
  b.arcade(s>0?33:-75,-144.9,7);
  b.block(s*53.4,12.6,-144.08,47,.32,1.61,brass,1);
  return b;
}
function arcadePosts(){
  const k=new Craft();
  k.turn([[.652,.01],[.652,.34],[.566,.41],[.53,.71],[.371,.86],[.369,3.88],[.554,4.19],[.69,4.25],[.69,4.55]],shell,.17,.12,12);
  k.ring(.51,.63,.071,brass,1,.57,14);
  k.ring(.648,4.31,.074,brass,1,.62,14);
  k.wire([[0,.71,.412],[0,3.94,.412]],.052,brass,1,1.1,2);
  k.gem(0xffa14c,0,5.47,.12,[.466,.91,.31],1,.68);
  slab(k,0,7.02,.06,.48,.14,.52);
  k.gem(ivory,0,6.49,.29,[.19,.39,.24],.31,1.58);
  return k.done();
}
function balcony(){
  const k=new Craft();
  slab(k,0,-.23,.31,3.1,.33,1.43,shell,.13,.18);
  slab(k,0,-.38,.34,3.19,.08,1.46);
  slab(k,0,.98,1,3.17,.086,.095,brass,1,.54);
  for(let j=-2;j<=2;j++){
    const x=.57*j;
    k.turn([[.084,0],[.069,.17],[.103,.31],[.07,.48],[.029,.493],[.049,.88],[.081,.96]],shell,.12,.23,8,x,1);
    k.dot(brass,x,1.08,1,.108,1,.77);
  }
  for(let i=0;i<13;i++){
    const x=(i-6)*.217;
    k.dot(0x174c39,x,.171,.56,[.33,.267,.36],0,.12);
    k.dot(i%2?0xff9299:0xf3497b,x,.37+.05*Math.cos(4*i),.723,.163,.08,.35);
  }
  return k.done();
}
export function expandCourt(c,parent,Wing,mat,villas){
  const groups=[];
  function region(x,z,r){
    const group=new T.Group();group.name='金蔷薇装饰';groups.push({group,x,z,r});parent.add(group);return group;
  }
  const entry=region(0,-107,95),facade=region(0,-108,163);
  const crowns=[mat4(0,60.14,-131)];
  for(const s of [-1,1])crowns.push(mat4(s*57.5,37.78,-139,0,.684));
  const regalia=region(0,-128,222);
  regalia.add(sculpture(diadem(),crowns),sculpture(parapet()));
  const frames=[],posts=[],garlands=[],coffers=[],pillars=[],sidewalls=[];
  const arch=windowDress(),rail=balcony(),drape=curtain(4,1.6,.13);
  const k=new Craft();
  fanlight(k);
  for(let i=0;i<10;i++){
    const x=-18+4*i;
    for(const z of [-103.4,-107.4])coffers.push(mat4(x,11.15,z));
    if(Math.abs(x)<3)continue;
    pillars.push(mat4(x,0,-103.1));
    blossom(k,x,10.74,-101.12,.638,0xff6986);
    if(i<3||i>5&&i<9)garlands.push(mat4(x+2,11.18,-101.15));
  }
  for(const direction of [-1,1]){
    const s=direction;
    for(let j=0;j<6;j++){
      const x=(6+4*j)*s;
      for(let i=0;i<2;i++)frames.push(mat4(x,.756+5.85*i,-109.27));
    }
    const door=lacquer(s);
    door.position.x=-s*1.5;c.hall.doors[s<0?0:1].add(door);
    const wing=newCourt(Wing,s).mesh(mat);
    wing.name=s<0?'蔷薇西宫':'海蓝东宫';
    parent.add(wing);
    const trim=region(53*s,-133,138);
    const rose=sculpture(parterre(s<0?0xf3458f:0x38beee));
    rose.position.set(s*57.5,23.49,-130.39);parent.add(rose);
    for(let j=0;j<7;j++){
      const x=s*(29.5+7*j);
      c.physics.box(x,-143.9,.67,1.11,0,-1,10,'loggia');
      c.lighting.pool(x+3.5*s,-139,6.8,[252,136,81],.87);
      posts.push(mat4(x,0,-131.93),mat4(x,0,-144.95,Math.PI));
      c.lighting.lamp(x,6.55,-131.5,4.4);
    }
    c.physics.box(s*78.5,-143.9,.67,1.11,0,-1,10,'loggia');
    const rails=[];
    for(let j=0;j<13;j++){
      const x=s*(53+(j-6)*47.5/13);
      if(Math.abs(Math.abs(x)-57.5)>8.2)rails.push(mat4(x,19.04,-132.68,0,v(1.12,1.42,1.11)));
    }
    trim.add(sculpture(rail,rails));
    for(const x of [10.5,30]){
      const r=x===30?3.04:3.46;
      for(let i=0;i<12;i++){
        const a=TAU*(i+.5)/12;
        for(let j=0;j<(x===30?2:3);j++){
          const R=r*(1-.018*j);
          sidewalls.push(mat4(x*s+R*Math.sin(a),5.37*j,120+R*Math.cos(a),a,v(r*.129,.94,.63)));
        }
      }
    }
  }
  const mask=new Craft();
  for(let i=0;i<3;i++){
    const y=11.23+.14*i;
    slab(mask,0,y,-101.02,40.5,.062,.23,i===1?lapis:brass,.68,.64);
  }
  // The central bay has a deeper swag that clears the door's swing.
  facade.add(sculpture(mask.done()),sculpture(drape,garlands),sculpture(curtain(12,2.67,.16),[mat4(0,11.18,-101.15)]));
  entry.add(sculpture(k.done()),sculpture(arch,frames),sculpture(coffer(),coffers),sculpture(corinthian(),pillars));
  region(0,120,85).add(sculpture(arch,sidewalls));
  region(0,-133,145).add(sculpture(arcadePosts(),posts));
  // The same handrails, embrasures and box gardens also dress the hillside villas.
  const porch=entryPorch();
  for(const {m,h} of villas){
    const detail=region(m.position.x,m.position.z,51),a=[],b=[];
    detail.position.copy(m.position);detail.rotation.copy(m.rotation);detail.scale.copy(m.scale);
    const n=Math.round(h/4.5),H=h/n;
    for(let i=-3;i<=3;i++){
      for(let j=0;j<n;j++){
        a.push(mat4(i*22/7,H*j,5.016,0,v(.8,H/5.7,.64)));
      }
      b.push(mat4(i*3.1,h*.52+.104,5.377,0,v(.956,.96,1.1)));
    }
    detail.add(sculpture(arch,a),sculpture(rail,b));
    const front=sculpture(porch);
    if(h===13.6)front.position.x=4.7;
    if(h<10)front.scale.y=.903;
    detail.add(front);
  }
  return ()=>{
    const eye=c.camera.position;
    for(const {group,x,z,r} of groups){
      group.visible=(x-eye.x)**2+(z-eye.z)**2+(eye.y-7)**2<r*r;
    }
  };
}
