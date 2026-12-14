import * as T from 'three';
import { Craft, sculpture, ivory, brass, lapis, ruby } from './Regalia.js';
import { textPlane, mat4, roseGeometry, instanced } from './props.js';
import { block } from './GrandHall.js';
import { mulberry32, FONT_SERIF } from '../utils/util.js';
import { stars } from './Botanical.js';

function piano(hall){
  const k=new Craft(), stage=new Craft();
  // Castors, music rest, wires, the prop and three separate pedals.
  for(const x of [-.35,.35])for(const z of [-.874,-.63]){
    k.turn([[.052,0],[.069,.036],[.027,.17],[.053,.46]],lapis,.44,.22,10,x,z);
    k.ring(.043,.064,.012,brass,1,.46,12,x,z);
  }
  for(const [x,z] of [[-.6,.15],[.6,.15],[-.3,2.2]]){
    k.turn([[.047,0],[.085,.076],[.079,.163],[.093,.209],[.076,.289],[.113,.583],[.151,.668]],brass,.96,.32,12,x,z);
    k.ring(.093,.202,.017,lapis,.63,.15,12,x,z);
  }
  k.wire([[-.66,1.02,.34],[-.37,1.908,.34]],.024,brass,1,.54,2);
  block(k,lapis,0,1.014,.679,1.28,.017,1.218,.13,.18);
  for(let i=-10;i<=10;i++)block(k,brass,.059*i,1.027,.679,.009,.009,1.19,.94,.57);
  for(const x of [-.087,0,.087]){
    k.oval(brass,x,.087,-.092,[.032,.017,.136],.93,.53);
    block(k,lapis,x,.317,.081,.043,.57,.043,.57,.14);
  }
  for(const s of [-1,1]){
    block(k,brass,.737*s,.833,.532,.047,.36,1.13,.89,.51);
    block(k,brass,.403*s,.628,-.127,.742,.035,.305,1,.28);
    block(k,lapis,.21*s,1.143,.019,.396,.309,.052,.34,.18,s*.21);
    block(k,ivory,.21*s,1.15,-.009,.367,.28,.019,.17,.39,s*.21);
    for(let i=0;i<9;i++)block(k,lapis,.21*s,1.05+i*.024,-.024,.318,.003,.01,.1,.1,s*.21);
  }
  hall.piano.add(sculpture(k.done()));
  for(const [y,r] of [[.174,6.18],[.421,6.08],[.57,6.032],[.61,5.74],[.61,5.28]]){
    stage.add(new T.TorusGeometry(r,.035,5,70,Math.PI).rotateX(Math.PI/2),brass,-17,y,-140.5,1,1,.69);
  }
  for(let i=0;i<50;i++){
    const a=Math.PI*i/49;
    stage.gem(i%2?0xffc265:ivory,-17+6.158*Math.cos(a),.293,-140.5+6.158*Math.sin(a),[.088,.087,.106],.38,1.35,-a);
  }
  // Organ pipes rise out of carved resonator boxes behind the performers.
  for(let i=-12;i<=12;i++){
    const x=-17+i*.376,z=-142.655+.57*Math.cos(i*.23);
    const h=4.5+3.23*Math.cos(i*.489)**2+.62*Math.cos(i*.21);
    stage.turn([[.129,.68],[.174,1.19],[.127,1.32],[.161,h],[.189,h+.103],[.106,h+.101],[.106,h-.099]],i%2?ivory:brass,.95,.41,10,x,z);
    stage.ring(.162,h-.23,.027,brass,1,.38,12,x,z);
    block(stage,lapis,x,1.85,z+.146,.094,.189,.045);
    block(stage,lapis,x,.664,z,.383,1.29,.971,.31,.19);
    for(const y of [.141,1.27])block(stage,brass,x,y,z,.382,.088,1.06,.96,.71);
  }
  hall.furnishings.add(sculpture(stage.done()));
  hall.ctx.physics.box(-17,-142.71,4.66,.774,0,0,6.2,'organ');
}
function lounge(hall){
  const k=new Craft();
  for(const z of [-116,-124]){
    for(const s of [-1,1]){
      k.oval(s<0?lapis:ruby,-22.1,.941,z+s*1.014,[.161,.349,.334],.061,.16,0,-.21);
      k.gem(brass,-21.95,.977,z+s*1.014,[.047,.063,.065],.94,.41);
    }
    for(let i=-4;i<=4;i++)k.dot(brass,-22.161,1.042,z+i*.264,.034,.98,.69);
    for(const y of [.27,.33])block(k,brass,-21.396,y,z,.041,.031,3.196,.89,.42);
  }
  k.ring(.887,.528,.019,brass,1,.59,48,-19.5,-120);
  k.turn([[.12,.553],[.214,.702],[.124,.921],[.187,1.127],[.014,1.182]],lapis,.46,.32,18,-19.49,-120);
  for(let i=0;i<12;i++){
    const a=i*2.4,x=-19.49+.29*Math.sin(a),z=-120+.292*Math.cos(a);
    k.wire([[-19.49,1.08,-120],[x,1.213,z]],.013,0x159542,0,.19,3);
    k.add(roseGeometry(1),i%2?ivory:ruby,x,1.18+.14*(i%2),z,.368,0,.29,a,.644);
  }
  for(const s of [-1,1]){
    const z=-120+.55*s;
    k.turn([[.003,.53],[.16,.534],[.19,.569],[.09,.571],[.139,.737],[.125,.738],[.119,.71],[.002,.709]],ivory,.15,.25,22,-19.28,z);
    k.ring(.14,.732,.009,brass,1,.5,20,-19.28,z);
    k.add(new T.TorusGeometry(.057,.012,6,16),brass,-19.14,.679,z,1,1,.63);
  }
  hall.furnishings.add(sculpture(k.done()));
}
function fanlight(hall){
  const k=new Craft(),z=-111.318;
  block(k,lapis,0,9.47,z,11.68,3.26,.174,.26,.19);
  for(const y of [7.811,8.034,10.866,11.104])
    block(k,brass,0,y,z-.121,11.986,.069,.097,1,.72);
  for(const s of [-1,1]){
    k.gem(brass,s*4.95,9.474,z-.21,[.63,1.181,.174],.93,.67);
    k.gem(ruby,s*4.95,9.474,z-.32,[.372,.923,.162],.34,.62);
    for(let j=0;j<8;j++){
      const h=7.73-1.26*Math.sin(Math.PI*j/7);
      k.dot(ivory,s*(3.2+j*.39),h,z-.084,.089,.29,1.7);
      block(k,brass,s*(3.2+j*.39),(7.913+h)/2,z-.084,.02,7.913-h,.02,1,.55);
    }
    const door=new Craft();
    block(door,lapis,0,3.684,-.115,2.888,7.232,.044,.46,.21);
    for(const y of [1.848,5.377]){
      for(const x of [-1.31,1.31])block(door,brass,x,y,-.16,.046,3.18,.051,1,.72);
      for(const d of [-1.571,1.571])block(door,brass,0,y+d,-.16,2.618,.047,.051,1,.72);
      door.add(new T.TorusGeometry(.722,.037,5,28),brass,0,y,-.166,[.82,1.56,1],1,.67);
      door.gem(ruby,0,y,-.174,[.391,.878,.064],.57,.43);
    }
    const panel=sculpture(door.done());panel.position.x=-s*1.5;hall.doors[s<0?0:1].add(panel);
  }
  hall.furnishings.add(sculpture(k.done()));
  const text=textPlane(hall.ctx.config.data.name+' · 生日快乐',9,1.39,{font:FONT_SERIF,color:'#ffdb90',glow:'rgba(255,146,75,.8)',intensity:1.85});
  text.position.set(0,9.419,z-.29);text.rotation.y=Math.PI;
  hall.furnishings.add(text);hall.dedication=text;
}
// Light shafts wash in from the high windows. The dust uses
// the same frozen clock as the gardens when reduced motion is requested.
export function salon(c){
  const hall=c.hall;
  piano(hall);lounge(hall);fanlight(hall);
  const r=mulberry32(893),beams=[],dust=[];
  for(const sign of [-1,1])for(let i=0;i<6;i++){
    const z=-143+i*6;
    beams.push(mat4(sign*20.5,6,z,-sign*Math.PI/2));
    for(let j=0;j<80;j++){
      const t=r();
      dust.push([sign*(25-10*t)+r()*4-2,11-9*t+r()*2-1,z+3*r()-1.5,.08+.17*r(),j%4?0xffe7bf:0xf59ab3,-1-r()*6]);
    }
  }
  const geo=new T.PlaneGeometry(1,1,1,1),p=geo.attributes.position;
  for(let i=0;i<4;i++){
    const t=p.getY(i)+.5;
    p.setXYZ(i,p.getX(i)*(8.8-4.6*t),-5.8+11.15*t,5.8-12.4*t);
  }
  const tint=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 st;
    void main(){st=uv;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 st;
    void main(){
      float x=abs(st.x-.5);
      float u=(.78+.22*cos(54.*st.x))*pow(max(0.,1.-x*2.),1.77);
      gl_FragColor=vec4(vec3(.125,.072,.041)*u*sin(st.y*3.1415926),1.);
    }`});
  tint.forceSinglePass=true;
  const rays=instanced(geo,tint,beams);rays.renderOrder=2;hall.furnishings.add(rays);
  stars(hall.furnishings,dust,c.botanical.clock);
}
