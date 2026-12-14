// All 48 place settings share a single model, as do the embroidered skirts.
import * as T from 'three';
import { TAU } from '../utils/util.js';
import { mat4, roseGeometry, glowSprite } from './props.js';
import { Craft, sculpture, brass, ivory, lapis, ruby } from './Regalia.js';
import { block } from './GrandHall.js';

const shell=0xfff6ef, leaf=0x167662, red=0xe91234, sugar=0xf9ae61;
function berry(k,x,y,z,r){
  k.dot(red,x,y,z,[r,r*1.21,r],.14,.11);
  for(let i=0;i<3;i++)k.gem(leaf,x,y+r*1.09,z,[r*.31,.015,r*1.21],.1,.12,i*1.05);
}
function setting(){
  const k=new Craft();
  k.turn([[.01,.818],[.165,.82],[.245,.847],[.25,.866],[.17,.847],[.002,.847]],shell,.21,.24,32);
  for(const [r,y] of [[.244,.866],[.182,.856]])k.ring(r,y,.006,brass,1,.43,24);
  k.turn([[.11,.852],[.14,.918],[.132,.923],[.13,.937],[.008,.939]],sugar,.05,.13,28);
  for(let i=0;i<8;i++){
    const s=.099*Math.sin(i*TAU/8),c=.099*Math.cos(i*TAU/8);
    k.dot(ivory,s,.955,c,[.04,.051,.04],.11,.12);
    if(i%2)k.dot(0x43194d,s,.997,c,.025,.18,.27);
  }
  berry(k,0,.985,0,.068);
  // Blades, tines, porcelain handles and a couped glass of raspberry cordial.
  for(const s of [-1,1]){
    block(k,brass,s*.304,.817,0,.017,.014,.314,1,.66);
    k.dot(lapis,s*.304,.822,.129,[.021,.015,.101],.47,.17);
    if(s===1)k.dot(brass,s*.304,.82,-.141,[.022,.012,.121],.91,.46);
    else for(let j=-1;j<=1;j++)block(k,brass,s*.304+.014*j,.82,-.17,.009,.013,.114,1,.54,j*-.144);
  }
  const x=.322,z=-.22;
  k.turn([[.052,.811],[.062,.82],[.015,.831],[.008,.946],[.028,.969],[.073,.991],[.088,1.044],[.002,1.045]],0xd1284e,.33,.27,16,x,z);
  k.ring(.089,1.046,.005,brass,1,.68,20,x,z);
  k.dot(0xffc358,x+.084,1.042,z,[.01,.046,.044],.15,.21);
  // Bows face outwards from the back of the seat.
  for(const s of [-1,1]){
    k.add(new T.TorusGeometry(.083,.028,5,14),0xeb4876,s*.088,.728,1.436,[1.22,.7,1],.19,.12,0,s*.45);
    k.dot(ruby,s*.074,.6,1.43,[.045,.171,.024],.21,.08,0,s*.41);
  }
  k.gem(brass,0,.728,1.448,.061,1,.96);
  return k.done();
}
function cloth(){
  const k=new Craft();
  const overlay=new T.LatheGeometry([[1.98,.094],[1.89,.27],[1.83,.65],[1.77,.789],[1.7,.811],[.01,.811]].map(a=>new T.Vector2(...a)),128);
  const p=overlay.attributes.position;
  for(let i=0;i<p.count;i++){
    const a=Math.atan2(p.getZ(i),p.getX(i)),y=p.getY(i),f=1+(.814-y)*.041*Math.sin(a*32);
    p.setXYZ(i,p.getX(i)*f,y+Math.max(.31-y,0)*.35*Math.sin(a*6)**2,p.getZ(i)*f);
  }
  overlay.computeVertexNormals();k.add(overlay,0xffe1d0,0,0,0,1,.064,.135);
  k.ring(1.738,.791,.026,brass,1,.55,64);
  k.ring(.81,.815,.012,brass,1,.43);
  k.ring(1.59,.815,.008,brass,1,.56,64);
  for(let i=0;i<24;i++){
    const a=i*TAU/24,x=Math.sin(a),z=Math.cos(a);
    k.dot(i%2?ruby:0xff7c8b,1.768*x,.682,1.768*z,[.346,.175,.089],.12,.12,a);
    k.dot(brass,1.87*x,.569,1.87*z,.038,1,.74);
  }
  k.turn([[.31,.82],[.28,.88],[.08,.99],[.1,1.49],[.261,1.613],[.17,1.72],[.047,1.78]],brass,1,.39);
  for(const [y,r,n] of [[1.124,.49,10],[1.452,.339,7]]){
    k.ring(r,y,.019,brass,1,.58,32);
    for(let i=0;i<n;i++){
      const a=i*TAU/n,x=Math.sin(a)*(r-.09),z=Math.cos(a)*(r-.09);
      const col=[0xff4683,0xf6a34a,0x4dd8cb,0x835abb][i%4];
      k.dot(col,x,y+.053,z,[.089,.044,.089],.12,.14);
      k.dot(ivory,x,y+.083,z,[.082,.018,.082],.06,.07);
      k.dot(col,x,y+.117,z,[.089,.039,.089],.12,.19);
    }
  }
  for(let i=0;i<7;i++){
    const a=i*2.4,x=Math.sin(a)*.182,z=Math.cos(a)*.182,y=1.807+.05*(i%3);
    k.add(roseGeometry(1),i%3?ruby:ivory,x,y,z,.265,.024,.21,a,.48);
    k.dot(leaf,x,1.741,z,[.074,.048,.232],.11,.18,a);
  }
  return k.done();
}
function buffet(){
  const k=new Craft();
  for(const y of [.094,.214,.72,.918])block(k,brass,0,y,0,2.29,.043,14.1,.97,.35);
  for(let i=-6;i<=6;i++){
    block(k,lapis,-1.12,.468,i,.078,.459,.941,.23,.13);
    k.gem(brass,-1.17,.468,i,[.058,.181,.266],1,.68);
    if(Math.abs(i)===4){
      for(let j=0;j<3;j++){
        const r=.5-.12*j,y=[.92,1.32,1.672][j];
        k.ring(r,y,.027,brass,1,.46,40,0,i);
        for(let u=0;u<16;u++){
          const a=u*TAU/16;
          k.dot(j===1?ivory:ruby,r*Math.sin(a),y+.222,i+r*Math.cos(a),[.122,.108,.031],.11,.23,a);
          if(u%2===0)berry(k,(r-.04)*Math.sin(a),y+.302-j*.011,i+(r-.04)*Math.cos(a),.059);
        }
      }
      continue;
    }
    for(const s of [-1,1]){
      const x=s*.548,r=.35;
      k.turn([[.03,.914],[.26,.933],[r,1.01],[.01,1.024]],ivory,.17,.22,24,x,i);
      k.ring(r,1.009,.012,brass,1,.66,25,x,i);
      const col=[0xfbb33a,0xfa417b,0xbf79ff,0x40d0b7][(i+9+s)%4];
      for(let n=0;n<6;n++){
        const a=n*TAU/5,X=x+(n<5?.201*Math.cos(a):0),Z=i+(n<5?.201*Math.sin(a):0);
        k.turn([[.066,1.022],[.103,1.143],[.004,1.143]],col,.16,.24,10,X,Z);
        k.dot(ivory,X,1.156,Z,[.106,.082,.106],0,.09);
        k.dot(n%2?red:0x54205b,X,1.245,Z,.046,.19,.22);
      }
    }
  }
  return k.done();
}
export function layTable(hall,tables){
  const g=hall.furnishings,seats=[],tops=[],wicks=[];
  const flames=new Craft();
  for(let i=0;i<3;i++){
    const a=i*TAU/3+.5;
    flames.dot(0xffae39,Math.cos(a)*.9,1.198,Math.sin(a)*.9,[.038,.098,.038],0,4.1);
  }
  const fire=flames.done();
  for(const [x,z] of tables){
    tops.push(mat4(x,0,z));
    for(let i=0;i<8;i++){
      const a=TAU*i/8;
      seats.push(mat4(x+Math.sin(a)*1.25,0,z+Math.cos(a)*1.25,a));
    }
    const candle=sculpture(fire);candle.position.set(x,0,z);wicks.push(candle);g.add(candle);
    const halo=glowSprite(0xffac55,2.9,.37);halo.position.set(0,1.41,0);candle.add(halo);
    const light=new T.PointLight(0xff9541,3.91,4.64,1.74);
    light.position.set(0,2.11,0);light.userData.priority=-22;candle.add(light);
  }
  const desserts=sculpture(buffet());desserts.position.set(25.5,0,-124);
  g.add(desserts,sculpture(cloth(),tops),sculpture(setting(),seats));
  hall.candles=wicks;
  // Brass spines and blind tooling are attached to the actual sliding bookcase.
  const k=new Craft();
  for(let i=0;i<4;i++)for(let j=0;j<24;j++){
    const x=-2.35+.2*j,y=.342+i*.85;
    for(const v of [.051,.104,.426])block(k,brass,x,y+v,.286,.138,.019,.014,.95,.5);
    if(j%3===0)k.gem(ivory,x,y+.314,.283,[.053,.079,.012],.11,.22);
  }
  for(const s of [-1,1]){
    block(k,lapis,s*2.519,1.8,.081,.196,3.6,.52,.25,.25);
    for(const y of [.121,3.58])block(k,brass,s*2.519,y,.089,.338,.134,.61,.96,.51);
  }
  block(k,brass,0,3.61,.032,5.43,.127,.626,.96,.48);
  hall.shelf.add(sculpture(k.done()));
}
