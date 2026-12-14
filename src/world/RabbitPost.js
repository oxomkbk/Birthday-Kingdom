// A secret correspondence in the four stacks by the diagonal walks.
// Local +Z points to the centre of the kingdom. The parcel behind the bow
// has four real walls so the hinged lid can swing out of the rabbit's way.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Craft,brass,ruby,lapis,ivory,sculpture,v } from './Regalia.js';

const letters=[
  ['东南',0xe63867,'愿你许下的愿望，都有一个悄悄发芽的春天。'],
  ['西南',0x596cd8,'愿你晚归的时候，永远有人为你留一盏灯。'],
  ['东北',0x27887f,'愿你长大以后，依然有把花戴在头上的兴致。'],
  ['西北',0xe57433,'愿每一个普通的明天，都有今天这样被爱着的感觉。']
];
const round=new RoundedBoxGeometry(1,1,1,2,.055);
const cube=new T.BoxGeometry();
const fur=0xfff0d9;
function rabbit(accent){
  const k=new Craft();
  k.oval(fur,0,.404,0,[.326,.392,.267],0,.1);
  k.oval(fur,0,.946,0,[.429,.367,.372],0,.13);
  for(const s of [-1,1]){
    k.oval(fur,.221*s,.174,.151,[.134,.109,.191],0,.09);
    k.oval(fur,.188*s,1.494,0,[.121,.379,.123],0,.13,0,-s*.216);
    k.oval(0xff94a6,.189*s,1.505,.055,[.079,.306,.083],0,.18,0,-s*.216);
    k.oval(0x2f1633,.151*s,.982,.342,[.046,.061,.043],.28,.12);
    k.dot(0xfffcf0,.147*s-.011,1.006,.382,.014,.1,1);
    k.oval(0xf07684,.249*s,.884,.307,[.058,.029,.024],.1,.2);
    k.oval(0xfff7e5,.061*s,.898,.352,[.086,.064,.054],0,.13);
    k.wire([[s*.002,.878,.409],[s*.036,.849,.399],[s*.065,.872,.408]],.008,0x64363f,0,.1,7);
    k.oval(fur,s*.284,.434,.312,[.101,.168,.082],0,.1,0,-s*.51);
    k.oval(accent,.108*s,.696,.294,[.12,.091,.079],.19,.21,0,s*.31);
  }
  k.oval(0x80433c,0,.93,.421,[.033,.023,.018]);
  k.gem(brass,0,.704,.366,.067,1,.54);
  k.add(round,ivory,0,.437,.292,[.523,.284,.051],.09,.16);
  for(const d of [-1,1])k.wire([[.24*d,.562,.325],[0,.418,.326]],.008,brass,1,.23,3);
  k.dot(ruby,0,.428,.331,[.049,.048,.014],.48,.24);
  return sculpture(k.done());
}
function stationery(accent){
  const box=new Craft(),cap=new Craft();
  box.add(round,lapis,0,.102,0,[.997,.211,.997],.15,.12);
  for(const s of [-1,1]){
    for(const [x,z,w,d] of [[s*.465,0,.074,1],[0,s*.465,.94,.074]]){
      box.add(round,accent,x,.422,z,[w,.67,d],.12,.22);
      box.add(cube,brass,x*1.015,.404,z*1.015,[w===.074?.09:.148,.776,d===.074?.09:.148],.81,.29);
    }
    box.add(cube,brass,0,s*.292+.433,0,[1.01,.033,1.01],1,.42);
  }
  cap.add(round,accent,0,.064,.526,[1.059,.16,1.059],.22,.28);
  cap.add(cube,brass,0,.154,.526,[.153,.028,1.05],1,.42);
  cap.add(cube,brass,0,.154,.526,[1.05,.026,.153],1,.42);
  for(const s of [-1,1]){
    cap.add(new T.TorusGeometry(.146,.032,6,24),brass,s*.182,.274,.526,[1.28,.8,1],1,.38,0,s*.51);
    cap.oval(ivory,s*.083,.382,.525,[.049,.196,.074],.24,.16,0,s*-.325);
  }
  cap.oval(ivory,0,.267,.548,.117,.18,.33);
  for(const s of [-1,1])cap.dot(lapis,s*.039,.269,.651,.014,.36);
  const root=new T.Group(),lid=sculpture(cap.done()),hare=rabbit(accent);
  lid.position.set(0,.755,-.526);hare.visible=false;
  root.add(sculpture(box.done()),lid,hare);
  return {root,lid,hare};
}
export class RabbitPost{
  constructor(c){
    this.c=c;
    this.stacks=c.decor.bows.map(({px,pz},i)=>{
      const {root,lid,hare}=stationery(letters[i][1]);
      const x=px+.3,z=pz+.1,angle=Math.atan2(-x,-z);
      root.position.set(x,2,z);root.rotation.y=angle;root.name='月兔来信';c.scene.add(root);
      const item={root,lid,hare,angle,time:100};
      c.interact.add({pos:v(px,2,pz),icon:'🐇',radius:5.77,label:()=>this.found(i)?'重读月兔来信 · '+letters[i][0]:'咦，蝴蝶结里藏着兔耳朵？',action:()=>this.open(i)});
      return item;
    });
  }
  found(i){return !!this.c.progress.acts['rabbitPost'+i];}
  get count(){const a=this.c.progress.acts;return letters.filter((_,i)=>a['rabbitPost'+i]).length;}
  clue(){
    const n=this.count;
    if(!n)return '';
    const left=letters.filter((_,i)=>!this.found(i)).map(x=>x[0]).join('、');
    return '<h4>月兔邮局 <small>· 信件 '+n+' / 4</small></h4><p class="note">'+(n===4?'月兔火漆印已收入珍藏展厅。点开高处的礼盒，还能重读来信。':'沿广场斜向的花径走，寻找'+left+'方向的缎带礼盒。')+'</p>';
  }
  open(i){
    const c=this.c,stack=this.stacks[i];
    if(stack.time<2.1||c.ceremony.running)return;
    stack.time=0;
    const was=this.found(i);
    c.progress.activity('rabbitPost'+i);c.audio.sfx('gift');
    const n=this.count;
    if(!c.atmo.get('reduceFlash')&&!c.atmo.get('reduceMotion')&&!c.reduceMotion)
      c.confetti.burst(stack.root.position.clone().add(v(0,1.08,0)),112,{speed:3,up:4});
    if(n===4)c.play.give('waxSeal',true);
    const line=n===4&&!was?'收齐四封来信，获得月兔火漆印！':'月兔来信 '+n+' / 4';
    c.ui.toast('🐇 '+line+'　'+letters[i][2],6200);
  }
  update(dt){
    const c=this.c,p=c.camera.position,calm=c.reduceMotion||c.atmo.get('reduceMotion');
    for(const s of this.stacks){
      s.time+=dt;
      const {root,hare,lid,time:t}=s,d=root.position.distanceToSquared(p);
      root.visible=d<126**2;
      if(!root.visible)continue;
      const ramp=k=>{k=T.MathUtils.clamp(k,0,1);return k*k*(3-2*k);};
      const f=calm?+(t<7):ramp((t-.29)*1.95)*ramp((7-t)*2);
      lid.rotation.x=calm?(t<7?-1.93:0):-1.93*ramp(t*3.38)*ramp((7.45-t)*2.6);
      hare.visible=f>0;
      if(!hare.visible)continue;
      hare.scale.setScalar(f*.89);
      hare.rotation.y=Math.atan2(p.x-root.position.x,p.z-root.position.z)-s.angle;
      hare.rotation.z=calm?0:.103*Math.sin(t*4.5);
      hare.position.y=.38+.32*f+(calm?0:.074*Math.sin(t*6));
    }
  }
}
