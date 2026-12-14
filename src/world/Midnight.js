// The three birthday toasts open a fourth, hidden page of the star atlas.
import * as T from 'three';
import { TAU, mulberry32 } from '../utils/util.js';
import { Craft, sculpture, brass, lapis, ruby, ivory, v } from './Regalia.js';
import { block } from './GrandHall.js';
import { mat4 } from './props.js';
import { vault } from './BallroomMaps.js';

const stops=[
  ['firstToast','烛光许愿',-10.62,-118,Math.PI/2,-.148],
  ['harpSong','月光竖琴',-13.5,-135.25,0,-.024],
  ['fruitTart','草莓茶会',22.34,-124,-Math.PI/2,-.179]
];
const vows=['愿今年有许多不期而遇的好事。','愿明天醒来，也能听见这首歌。','愿平凡的日子，也有草莓和奶油。'];
function instrument(){
  const k=new Craft();
  k.turn([[.02,.09],[.761,.09],[.82,.225],[.693,.269],[.53,.32],[.38,.429],[.21,.696],[.42,.93],[.633,1.022],[.724,1.22],[.021,1.24]],lapis,.32,.31);
  for(const [r,y] of [[.79,.22],[.56,.331],[.238,.714],[.72,1.21]])k.ring(r,y,.042,brass,1,.61);
  for(const s of [-1,1]){
    k.wire([[0,1.23,0],[s*.72,1.4,0],[s*1.13,2.09,0],[s*1.02,2.807,0]],.069,brass,1,.79);
    k.gem(ruby,s*1.02,2.8,0,[.122,.218,.122],.55,1.51);
  }
  const arm=new Craft();arm.oval(0xff9233,0,0,0,.294,.13,1.97);
  for(let i=0;i<3;i++){
    const tilt=(i-1)*1.1;
    arm.add(new T.TorusGeometry(.9,.026,6,44).rotateY(tilt).rotateX(.49+i*.32),brass,0,0,0,1,1,.84);
    const at=v(.9,0,0).applyEuler(new T.Euler(.49+i*.32,tilt,0));
    arm.oval([0x4ce1ff,0xf94862,ivory][i],at.x,at.y,at.z,.142,.38,1.08);
  }
  return [sculpture(k.done()),sculpture(arm.done())];
}
function library(hall){
  const g=hall.furnishings,k=new Craft(),r=mulberry32(803);
  const ceiling=new T.Mesh(new T.PlaneGeometry(11.7,11.22).rotateX(Math.PI/2),vault());
  ceiling.material.map.repeat.set(2,2);
  ceiling.position.set(20,5.86,-151.92);
  g.add(ceiling);
  const rows=[];
  for(const s of [-1,1])for(let j=0;j<4;j++)rows.push(mat4(20+s*5.51,0,-155.88+j*2.6,-s*Math.PI/2));
  const stacks=new Craft();
  block(stacks,lapis,0,2.88,0,2.61,5.75,.241,.19,.14);
  for(let j=0;j<7;j++){
    const y=.27+j*.785;
    block(stacks,brass,0,y,.213,2.61,.075,.452,1,.51);
    for(let i=0;i<12;i++){
      const x=(i-5.5)*.197,h=.43+r()*.25;
      block(stacks,[ruby,0x2e734b,0x204482,0x9e4735,0x752679][Math.floor(r()*5)],x,y+.028+h*.5,.246,.176,h,.286,.047,.26);
      for(const d of [.127,h-.049])block(stacks,brass,x,y+d,.396,.153,.028,.033,.94,.43);
    }
  }
  for(const x of [-1.25,1.25])block(stacks,brass,x,2.9,.336,.081,5.8,.103,1,.52);
  for(const y of [5.51,5.72])block(stacks,brass,0,y,.264,2.6,.061,.32,1,.81);
  g.add(sculpture(stacks.done(),rows));
  block(k,lapis,20,2.906,-157.122,11.33,5.86,.1,.38,.16);
  for(const y of [.23,.41,3,4.65,5.56])block(k,brass,20,y,-156.983,11.12,.072,.146,1,.68);
  for(let i=0;i<18;i++){
    const h=.65+r()*1.43,x=14.96+i*.592;
    block(k,brass,x,5.71-h*.5,-156.74,.013,h,.021,1,.61);
    k.gem(ivory,x,5.62-h,-156.74,[.079,.17,.079],.1,1.98);
  }
  for(const [d,col] of [[.697,ruby],[1.82,brass],[2.7,ivory],[3.88,brass],[4.21,ruby],[4.42,brass]])
    k.ring(d,.082,.029,col,1,.76,60,20,-152);
  for(let i=0;i<36;i++){
    const a=i*TAU/36;
    k.gem(i%2?ivory:0x56e8ff,20+3.56*Math.sin(a),.082,-152+3.56*Math.cos(a),[.086,.023,.261],.58,1.35,a);
  }
  for(let j=0;j<4;j++)for(const s of [-1,1]){
    const a=j*1.578+s*.68;
    k.add(new T.TorusGeometry(1.27,.025,5,52).rotateY(a).rotateX(.427*a),brass,20,4.58,-152,1,1,.61);
  }
  const [stand,globe]=instrument();stand.position.set(23.24,0,-153.45);globe.position.set(23.24,2.318,-153.45);
  g.add(sculpture(k.done()),stand,globe);
  const p=hall.ctx.physics;
  p.circle(23.24,-153.45,.86,0,3);
  for(const x of [14.61,25.39])p.box(x,-152,.19,5.12,0,-1,5.8);
  return globe;
}
export class Midnight {
  constructor(c){
    this.c=c;this.next=0;this.t=40;this.notes=[];
    const hall=c.hall;
    this.globe=library(hall);
    // A birthday slice rises above the stand while the pastry chef plays a flourish.
    const k=new Craft();
    for(const [d,y,col] of [[.296,0,brass],[.229,.075,0xfcca78],[.236,.153,ivory],[.231,.211,ruby],[.242,.27,ivory]])
      k.turn([[.002,y],[d,y],[d,y+.062],[.001,y+.062]],col,col===brass?1:.06,.34);
    for(let i=0;i<5;i++)k.dot(ruby,.135*Math.cos(i*1.257),.368,.135*Math.sin(i*1.257),[.056,.088,.056],.25,.34);
    this.tart=sculpture(k.done());this.tart.visible=false;hall.furnishings.add(this.tart);
    this.tart.position.set(24.38,1.34,-124);
    const harp=new Craft();
    for(let j=0;j<12;j++){
      const h=1.69-.102*j,z=.12+j*.07;
      harp.gem(j%2?0xffb14f:ivory,0,.91+h*.46-j*.03,z,.054,.23,1.4);
    }
    harp.turn([[.046,.051],[.213,.113],[.174,.309],[.129,.53],[.081,1.77],[.173,1.846],[.021,1.97]],brass,1,.55,20,0,0);
    this.strings=sculpture(harp.done());hall.harp.add(this.strings);
    this.strings.position.y=-.05;
    const names=['许下心愿，吹熄烛火','拨动月光竖琴','尝尝今日的草莓蛋糕','转动星轨仪'];
    const item=(p,r,i,n)=>c.interact.add({pos:p,radius:r,icon:['🕯️','🪕','🍓','🪐'][i],label:()=>i===0&&n===this.index&&this.t<4?'重新点亮蜡烛':names[i],action:()=>this.play(i,p,n)});
    hall.candles.forEach((a,n)=>item(a.position.clone().setY(1.35),3.68,0,n));
    item(v(-13.5,1.67,-138.49),3.6,1);
    item(v(24.64,1.38,-124),3.3,2);
    item(v(23.24,2,-153.45),2.88,3);
    for(const [id,title,x,z,yaw,pitch] of stops)
      c.festivalGardens.trips.push({id,title,chime:true,spawn:v(x,0,z),yaw,pitch});
  }
  get count(){return stops.filter(([id])=>this.c.progress.acts[id]).length;}
  route(){
    const n=this.count,done=this.c.progress.acts.orbitAtlas;
    return '<h4>星穹晚宴 <small>· 邀请函 '+n+' / 3</small></h4><div class="row wrap"><button class="btn" data-tp="hall">🏛️ 王宫正门</button>'+
      stops.map(([id,t])=>'<button class="btn" data-act="outing" data-k="'+id+'">'+(this.c.progress.acts[id]?'✓ ':'')+t+'</button>').join('')+
      '</div><p class="note">'+(done?'星轨怀表已收入珍藏展厅。':n===3?'晚宴的最后一张邀请函藏在宝座右边那本发光的书里。':'坐席旁许愿、拨响竖琴、品尝蛋糕，寻找第四封邀请函。')+'</p>';
  }
  play(i,p,index){
    if(this.t<.55||this.c.ceremony.running)return;
    const c=this.c;
    if(this.index!=null)c.hall.candles[this.index].visible=true;
    if(i===0&&this.t<4&&index===this.index){
      this.t=9;this.index=null;c.audio.sfx('chime');return;
    }
    if(index!=null)c.hall.candles[index].visible=false;
    this.t=0;this.next=0;this.index=index;
    this.notes=[[72,79,83,88],[64,67,71,76,79,83,88,91,88,83,79,76],[81,83,84,88,93],[72,79,84,88,91,95,96,95,91,88,84,79,76,79,84]][i];
    this.where=p;this.which=i;
    const calm=c.reduceMotion||c.atmo.get('reduceMotion')||c.atmo.get('reduceFlash');
    if(!calm)c.magic.burst(p,57,{speed:1.3,up:1.72,life:2.2});
    if(i<3){
      c.progress.activity(stops[i][0]);
      c.ui.toast('✦ '+this.count+' / 3　'+(this.count===3?'宝座右边有本书亮了起来，去抽出它吧。':vows[i]),4600);
    }else{
      if(this.count===3){
        c.progress.activity('orbitAtlas');c.play.give('pocketSky',true);
        if(!calm)c.confetti.burst(v(20,4.6,-152),219,{speed:2,up:1});
        c.ui.toast('🪐 指针回到生日这一秒。星轨怀表已收入珍藏展厅。',4900);
      }else c.ui.toast('星轨仪还有 '+(3-this.count)+' 颗星没亮。按 M 找到星穹晚宴的邀请函。',4400);
    }
  }
  update(dt){
    const c=this.c;
    this.t+=dt;
    if(!c.hall.furnishings.visible&&this.t>6&&this.index==null)return;
    const t=this.t,calm=c.reduceMotion||c.atmo.get('reduceMotion'),quiet=c.atmo.get('reduceFlash')||calm;
    if(!calm)this.globe.rotation.y+=dt*(this.which===3&&t<5?1.64:.34);
    if(this.next<this.notes.length && t>=this.next*.174){
      const a=c.audio,j=this.next++;
      if(a.ready)a.bell(this.notes[j],a.ac.currentTime+.013,.095,a.bus.sfx,1.84);
      if(!quiet&&this.which===1)c.magic.burst(this.where,9,{speed:.94,life:1.2,up:1.6});
    }
    this.tart.visible=this.which===2&&t<3.5;
    if(this.tart.visible&&!calm){
      this.tart.rotation.y=t*2;
      this.tart.position.y=1.35+.42*Math.sin(t*.91);
    }
    if(this.index!=null&&t>=4){
      c.hall.candles[this.index].visible=true;
      this.index=null;
    }
  }
}
