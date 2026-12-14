import * as T from 'three';
import { TAU } from '../utils/util.js';
import { mat4, instanced, glowSprite } from './props.js';
import { Craft, sculpture, brass, lapis, ivory, ruby, v } from './Regalia.js';

const glow=0xffcb74, deep=0x251539, peach=0xffc28a;
const cube=new T.BoxGeometry(), bud=new T.SphereGeometry(1,7,5);
export function block(k,col,x,y,z,w,h,d,m=0,l=0,a=0){
  k.add(cube,col,x,y,z,[w,h,d],m,l,a);
}
function molding(k,x,y,z,r,w,col=brass,s=1,lum=.41){
  k.add(new T.TorusGeometry(r,w,6,40),col,x,y,z,[1,s,1],1,lum);
}
function pier(){
  const k=new Craft();
  for(const [w,h,y,tint] of [[1.55,.22,.12,lapis],[1.42,.13,.3,brass],[1.26,.85,.77,deep],[1.42,.13,1.19,brass],[1.29,.22,8.44,brass],[1.55,.19,8.62,lapis]])
    block(k,tint,0,y,0,w,h,w,tint===brass?1:.18,.21);
  k.turn([[.64,1.23],[.64,1.35],[.52,1.45],[.56,1.65],[.474,1.88],[.421,6.85],[.46,7.24],[.54,7.33],[.45,7.54],[.705,8.25],[.66,8.46]],ivory,.26,.13,48);
  for(const [r,y,c] of [[.64,1.39],[.56,1.65],[.483,1.97],[.46,6.85],[.53,7.26],[.514,7.49],[.69,8.23],[.72,8.36]])
    k.ring(r,y,.049,c||brass,1,.7,32);
  for(let i=0;i<16;i++){
    const a=i*TAU/16,x=Math.sin(a),z=Math.cos(a);
    k.add(new T.CylinderGeometry(.035,.054,4.89,5),i%2?0xb9794c:brass,.464*x,4.4,.464*z,1,.91,.34,a);
    k.dot(i%2?glow:brass,.57*x,7.898,.57*z,[.119,.427,.189],.92,.65,a);
    k.gem(i%2?lapis:ruby,.699*x,8.05,.699*z,[.129,.211,.09],.32,.4,a);
    if(i%4===0){
      k.gem(brass,.626*x,.791,.626*z,[.262,.37,.071],1,.43,a);
      k.gem(0x54d6ff,.689*x,.79,.689*z,[.154,.241,.078],.68,.72,a);
    }
  }
  return k.done();
}
function rib(w,h){
  const k=new Craft();
  const path=(y,z,rad)=>Array.from({length:23},(_,i)=>{
    const a=(i-11)*Math.PI/22;
    return [(w+rad)*Math.sin(a),y+(h+rad)*Math.cos(a),z];
  });
  k.wire(path(0,0,0),.355,lapis,.45,.19,46,10);
  for(const s of [-1,1]){
    for(const r of [-.225,.225])k.wire(path(0,s*.27,r),.057,brass,1,.55,38);
    k.wire(path(0,s*.352,0),.026,glow,.45,1.99,40);
    for(let i=0;i<23;i++){
      const a=(i-11)*Math.PI/22;
      k.dot(ivory,w*Math.sin(a),h*Math.cos(a),s*.365,.073,.37,1.32);
    }
  }
  k.gem(brass,0,h-.2,0,[.41,.71,.51],1,.45);
  for(const s of [-1,1])k.gem(ruby,0,h-.2,s*.405,[.21,.38,.105],.49,1.1);
  return k.done();
}
function windowCase(){
  const k=new Craft();
  for(const s of [-1,1]) {
    block(k,lapis,2.55*s,6.5,0,.74,13,.39,.18,.18);
    for(const d of [2.25,2.79])block(k,brass,d*s,5.71,.228,.109,10,.12,1,.58);
    for(const y of [1.45,2.46,8.5,9.46,10.44])block(k,brass,2.58*s,y,.24,.68,.124,.26,1,.54);
    k.gem(glow,2.56*s,5.33,.31,[.243,.711,.242],.3,2.15);
    k.gem(brass,2.55*s,4.386,.28,[.18,.47,.152],1,.54);
  }
  for(const [r,w] of [[2.29,.08],[2.409,.043],[2.526,.08]])
    k.add(new T.TorusGeometry(r,w,6,32,Math.PI),brass,0,10.098,.245,1,1,.58);
  block(k,deep,0,.648,0,6,1.27,.59,.21,.18);
  for(const y of [.26,.99,1.22])block(k,brass,0,y,.21,6,.083,.36,1,.55);
  for(let i=-2;i<=2;i++) k.gem(peach,i,.631,.32,[.366,.21,.094],.92,.74);
  return k.done();
}
// Hang the fabric by its edges. Vary both the gathers and the fold depth
// with height, then trace the two free hems with narrow gilded cords.
function canopy(k,x,y,z,w,h,color,side=0){
  const geo=new T.PlaneGeometry(1,1,60,22),p=geo.attributes.position;
  const at=(u,t)=>{
    const a=TAU*u,pleat=Math.sin(8*a+.35*t)*.12+Math.cos(14*a)*.042;
    const f=side?1-.68*Math.sin(t**1.65*Math.PI):1;
    return v(x+(u-.5)*w*f+side*(1-f)*.78,y-t*h-(side?0:Math.sin(Math.PI*u)*(1.6+.58*t))+.14*t*Math.sin(5*a),
      z+pleat*(.85+f)+.19*Math.sin(Math.PI*t)+.089*Math.cos(a));
  };
  for(let i=0;i<p.count;i++){
    const q=at(p.getX(i)+.5,.5-p.getY(i));p.setXYZ(i,q.x,q.y,q.z);
  }
  geo.computeVertexNormals();
  const silk=k.add(geo,color,0,0,0,1,.042,.062);
  const c=silk.attributes.color;
  for(let i=0;i<p.count;i++){
    const val=.55+1.25*(p.getZ(i)-z);
    c.setXYZ(i,c.getX(i)*val,c.getY(i)*val,c.getZ(i)*val);
  }
  for(const end of [1,.934])k.wire(Array.from({length:65},(_,i)=>at(i/64,end).add(v(0,0,.054))),.032,brass,1,.6,64);
  if(side){
    const edge=side===1?0:1;
    k.wire(Array.from({length:23},(_,i)=>at(edge,i/22).add(v(0,0,.053))),.056,brass,1,.38,32);
    for(const u of [.632,.66,.69])k.wire(Array.from({length:37},(_,i)=>at(i/36,u).add(v(0,0,.08))),.064,brass,1,.48,34);
  }
}
function candelabrum(){
  const k=new Craft();
  k.turn([[.53,.1],[.62,.19],[.53,.29],[.34,.32],[.24,.6],[.16,1.75],[.37,1.96],[.15,2.13],[.23,2.52],[.089,2.69],[.079,3.47]],brass,1,.34,22);
  for(let i=0;i<7;i++){
    const a=i*TAU/6,x=i===6?0:Math.sin(a)*.67,z=i===6?0:Math.cos(a)*.67,y=i===6?3.3:2.72;
    if(i<6)k.wire([[0,2.46,0],[x*.62,2.34,z*.62],[x,2.11,z],[x*1.08,2.47,z*1.08],[x,2.72,z]],.05,brass,1,.53,12);
    k.turn([[.063,y-.1],[.17,y],[.16,y+.07],[.04,y+.091]],brass,1,.71,12,x,z);
    k.turn([[.097,y+.08],[.097,y+.63],[.01,y+.61]],ivory,0,.76,12,x,z);
    k.dot(0xffc363,x,y+.76,z,[.077,.167,.077],0,4.3);
  }
  return k.done();
}
function diadem(){
  const k=new Craft();
  // Sunburst behind the throne. The alternating rays are cut metal, not a flat sign.
  for(let i=0;i<56;i++){
    const a=i*TAU/56,x=Math.sin(a),y=Math.cos(a),h=i%2?1.09:1.46;
    k.gem(i%2?0xff9b51:glow,x*2.14,y*2.14,0,[.107,h,.089],1,.62,0,-a);
    if(!(i%2))k.dot(ivory,x*3.76,y*3.76,.05,.069,.14,1.63);
  }
  k.add(new T.CylinderGeometry(2.39,2.36,.142,60).rotateX(Math.PI/2),lapis,0,0,.103,1,.46,.18);
  for(const r of [1.76,2.11,2.29,2.42,3.96])molding(k,0,0,.21,r,.041,brass,1,.82);
  for(let i=0;i<16;i++){
    const a=i*TAU/16,x=Math.sin(a),y=Math.cos(a);
    k.add(new T.TorusGeometry(.499,.039,5,26),brass,1.13*x,1.13*y,.24,[.76,1.77,1],1,.55,0,-a);
    k.gem(i%2?ruby:0x16cfff,x*1.33,y*1.33,.25,[.121,.391,.11],.44,.85,0,-a);
    k.dot(glow,x*2.21,y*2.21,.22,.066,0,1.6);
  }
  return k.done();
}
function pendant(){
  const k=new Craft();
  k.turn([[.001,-5.61],[.23,-5.36],[.11,-5],[.35,-4.8],[.72,-4.41],[.77,-4.35],[.24,-3.6],[.35,-3.37],[.081,-2.02],[.32,-1.86],[.09,-1.53],[.087,0]],brass,1,.63,32);
  for(const [r,y,n] of [[2.17,-3.54,24],[1.55,-2.35,18],[1.04,-1.5,12],[1.05,-4.48,16]]){
    k.ring(r,y,.094,brass,1,.6);
    k.ring(r,y+.21,.038,glow,.4,2.22);
    for(let i=0;i<n;i++){
      const a=i*TAU/n,s=Math.sin(a),c=Math.cos(a);
      const x=s*r,z=c*r;
      k.dot(ivory,x,y+.029,z,[.125,.228,.125],.34,2.51,a);
      k.gem(i%3?0xc7faff:0xffb280,x,y-.418,z,[.121,.331,.121],.41,1.54,a);
      k.dot(glow,x,y-.793,z,.068,.27,2.33);
      if(i%2===0&&r>1.1){
        k.wire([[0,y+.11,0],[.54*x,y+.289,.54*z],[x*.82,y-.198,z*.82],[x*1.22,y-.096,z*1.22],[x*1.21,y+.33,z*1.21]],.046,brass,1,.61,16);
        k.dot(glow,x*1.21,y+.475,z*1.21,[.095,.197,.095],0,3.41);
        for(let j=1;j<13;j++){
          const u=j/13,d=1-(1-u)**.55;
          k.add(bud,j%3?0xffcb87:0xffffff,x*d,y*(1-(1-u)**1.42)-.48,z*d,.072,.45,1.45);
        }
      }
    }
  }
  k.gem(0x47bbff,0,-5.39,0,[.246,.516,.246],.31,1.57);
  return k.done();
}
function embellishThrone(hall,k){
  const d=hall.furnishings,baseZ=-145.02;
  block(k,deep,0,6.75,baseZ-.14,15,13.5,.16,.11,.13);
  canopy(k,0,13.33,-144.46,13.55,1.22,0x981336);
  for(const s of [-1,1]){
    canopy(k,s*5.12,13.19,-144.58,3.95,12.83,ruby,s);
    for(let i=0;i<2;i++){
      const x=s*(3.35+.53*i),h=10.36-1.14*i;
      k.wire([[x,h,-144.19],[x,6.41,-144.19]],.02,brass,1,.72,2);
      k.gem(glow,x,6.27,-144.19,[.154,.281,.135],.43,1.9);
    }
    for(let j=0;j<4;j++){
      const x=s*(1.44+j*.439),h=6.82-j*.59;
      block(k,brass,x,h*.5,-144.21,.23,h,.31,.94,.57);
      k.gem(ivory,x,h,-144.21,[.106,.396,.109],.35,1.87);
    }
    for(const [x,y] of [[1.1,2],[.879,4.29]]){
      k.turn([[.062,.89],[.091,y+.17],[.172,y+.39],[.131,y+.46],[.056,y+.69]],brass,1,.67,14,s*x,-142.93);
      k.gem(ruby,s*x,y+.69,-142.93,[.177,.32,.177],.54,.77);
    }
  }
  for(const [y,w,z] of [[.28,10,-138.97],[.59,8,-139.78],[.89,6,-140.57]])block(k,brass,0,y,z,w,.058,.072,1,.53);
  for(let i=-2;i<=2;i++)for(let j=0;j<5;j++){
    const x=.286*i+.076*(j%2),y=2.06+.473*j;
    k.oval(0xbb194b,x,y,-142.805,[.213,.303,.138],.04,.07);
    k.dot(brass,x,y,-142.675,.037,.88,.54);
  }
  const emblem=sculpture(diadem());emblem.position.set(0,6.72,-144.445);d.add(emblem);
}
export function dressHall(hall,glass){
  const {ctx:c,furnishings:g}=hall,k=new Craft(),piers=[],cross=[],arches=[],east=[],north=[],lights=[];
  const aisle=[-112,-121,-130,-142];
  for(const z of aisle)cross.push(mat4(0,8.59,z));
  for(const s of [-1,1]){
    for(const z of aisle){
      piers.push(mat4(s*5.6,0,z));
      c.physics.circle(s*5.6,z,.81,0,9,'nave');
    }
    for(const [z,w] of [[-116.5,9],[-125.5,9],[-136,12]])
      arches.push(mat4(s*5.6,8.59,z,Math.PI/2,v(w/9,1,1)));
    for(let i=0;i<6;i++)east.push(mat4(27.27*s,0,-143+6*i,-s*Math.PI/2));
    for(const z of [-117.5,-127,-138.8]){
      const x=s*4.11;
      lights.push(mat4(x,0,z));
      c.physics.circle(x,z,.43,0,3.8,'candleStand');
    }
    for(const z of [-145.18,-110.89]){
      const back=z<-120;
      for(const [y,h,d,col] of [[.83,1.5,.45,deep],[1.6,.11,.47,brass],[12.63,1.43,.52,lapis],[12.06,.083,.59,brass],[13.18,.094,.72,brass]])
        if(back && s>0 && y<3.61) block(k,col,7.1,y,z,7.13,h,d,col===brass?1:.28,.33);
        else block(k,col,s*15.5,y,z,24.4,h,d,col===brass?1:.28,.33);
      for(let i=0;i<3;i++){
        const x=s*(10+6.78*i);
        const above=back&&s>0&&i>0;
        north.push(mat4(x,above?3.79:0,z,back?0:Math.PI,v(.98,above?.66:.958,1)));
      }
    }
  }
  // Clear the full sweep of the sliding bookcase and leave its passage open.
  for(const [y,h] of [[.85,1.67],[1.6,.18]])block(k,deep,0,y,-145.18,6.56,h,.45);
  embellishThrone(hall,k);
  for(const x of [-22,22,-11.2,11.2,0])for(const z of [-122,-134]){
    block(k,lapis,x,13.24,z,11.24,.548,.36,.31,.35);
    block(k,brass,x,12.951,z,11.24,.067,.389,1,.84);
  }
  for(const x of [-27.75,-16.8,-5.6,5.6,16.8,27.75]){
    block(k,lapis,x,13.27,-128,.418,.62,35.2,.49,.32);
    block(k,brass,x,12.93,-128,.466,.058,35.2,1,.7);
  }
  const bay=windowCase();
  g.add(sculpture(k.done()),sculpture(bay,east.concat(north)),sculpture(pier(),piers),sculpture(candelabrum(),lights),
    sculpture(rib(5.6,4.11),cross),sculpture(rib(4.5,4.05),arches));
  const pane=new T.PlaneGeometry(4.61,11.46).translate(0,6.78,.063);
  const stained=new T.MeshBasicMaterial({map:glass,color:new T.Color(1.79,1.52,1.61)});
  g.add(instanced(pane,stained,east.concat(north)));
  // Frame the inside of the entrance.
  const detail=new Craft();
  for(const x of [-6.23,-3.12,3.12,6.23])block(detail,brass,x,6.25,-111.22,.131,12.51,.29,1,.57);
  canopy(detail,0,13,-111.24,12.6,1.2,ruby);
  g.add(sculpture(detail.done()));
  const chandelier=pendant();
  for(const [z,r] of [[-116.6,.76],[-125.54,1.04],[-136,.85]]){
    const o=sculpture(chandelier);o.position.set(0,13.38,z);o.scale.setScalar(r);
    const halo=glowSprite(0xffc781,7,.49);halo.position.y=-3.36;o.add(halo);
    g.add(o);hall.chandeliers.push(o);
  }

  for(const vec of lights){
    const p=v().setFromMatrixPosition(vec);
    const glow=glowSprite(0xff9537,3.11,.54);glow.position.copy(p);glow.position.y=3.56;g.add(glow);
    const lamp=new T.PointLight(0xffae57,11,7.5,1.64);lamp.position.copy(p);lamp.position.y=3.11;g.add(lamp);
  }
}
