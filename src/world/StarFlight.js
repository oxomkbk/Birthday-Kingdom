import * as T from 'three';
import {TAU} from '../utils/util.js';
import {Craft, sculpture, brass, ivory, v} from './Regalia.js';
import {glowSprite} from './props.js';

const course=[[0,10,40],[0,23,18],[0,32,-8],[0,36,-37],[0,43,-70]];
const radius=6;
function ring(){
  const k=new Craft();
  for(const [r,t,c] of [[radius,.063,0x75eeff],[6.36,.119,brass],[6.89,.058,ivory]])
    k.add(new T.TorusGeometry(r,t,6,88),c,0,0,0,1,c===brass?.88:.16,c===brass?.58:1.91);
  for(let i=0;i<48;i++){
    const a=i*TAU/48,x=Math.sin(a),y=Math.cos(a);
    k.gem(i%3===0?0xff8b37:0xffe994,x*6.64,y*6.64,0,[.172,i%3?.22:.613,.17],.79,1.23,0,-a);
    k.dot(ivory,x*6.01,y*6.01,0,.117,.14,2.32);
  }
  for(const s of [-1,1])for(let i=0;i<5;i++){
    const x=6.89,h=2.56-.349*i,y=1.28-i*.67;
    k.loft([[s*x,y,0,.044,.037],[s*(x+h*.36),y+.121,0,.245,.092],[s*(x+h*.71),y+.29,0,.202,.082],[s*(x+h),y+.85,0,.011,.012]],i%2?brass:ivory,.42,8,12);
  }
  return k.done();
}
export class StarFlight{
  constructor(c){
    this.c=c;
    const geo=ring();
    this.rings=course.map(pos=>{
      const m=sculpture(geo);m.position.set(...pos);m.visible=false;
      for(const sign of [-1,1]){
        const glow=glowSprite(0x82daff,6,.81);glow.position.x=radius*sign;m.add(glow);
      }
      c.scene.add(m);return m;
    });
    this.last=v();
    c.bus.on('flight',on=>{
      this.active=false;
      if(!on)for(const m of this.rings)m.visible=false;
    });
  }
  get count(){return this.rings.filter((_,i)=>this.hit(i)).length;}
  hit(i){return this.c.progress.acts['skyArch'+i];}
  clue(){
    return '<h4>飞行彩蛋 <small>· 星环 '+this.count+' / 5</small></h4><p class="note">'+(this.count===5?'星羽勋章已收入珍藏展厅。':'在迎宾红毯按 O 起飞，顺着五道金环飞向王宫。空格上升，C 下降，按住 Shift 加速，再按 O 降落。')+'</p>';
  }
  update(){
    const c=this.c,p=c.player,fly=p.flying&&p.mode==='walk'&&p.view!=='free';
    if(!fly&&!this.active)return;
    const eye=p.pos;
    for(let i=0;i<this.rings.length;i++){
      const obj=this.rings[i],o=obj.position;
      obj.visible=fly&&!this.hit(i);
      if(!obj.visible)continue;
      const d0=this.last.z-o.z,d1=eye.z-o.z;
      if(!this.active||d0*d1>0||Math.abs(d0-d1)<.0001)continue;
      // Swept crossing rather than a frame-based proximity test at high speeds.
      const s=d0/(d0-d1);
      const x=T.MathUtils.lerp(this.last.x,eye.x,s),y=T.MathUtils.lerp(this.last.y,eye.y,s)+1.62;
      if(Math.hypot(x-o.x,y-o.y)>radius)continue;
      obj.visible=false;
      c.progress.activity('skyArch'+i);
      const n=this.count;
      c.audio.sfx('chime');
      if(!(c.reduceMotion||c.atmo.get('reduceMotion')||c.atmo.get('reduceFlash'))){
        c.magic.burst(o,103,{speed:4,life:1.45,up:1.03});
        if(n===5)for(const sign of [-1,1])c.fireworks.launch('heart',v(28*sign,20,-102),v(24*sign,55,-99),{vol:.32,scale:.73,fuse:.93});
      }
      if(n===5)c.play.give('skyFeather',true);
      const next=course.find((_,i)=>!this.hit(i));
      c.ui.toast(next?'星环 '+n+' / 5　下一环中心高度 '+next[1]+' m':'五道星环全部穿过！获得星羽勋章。',2300);
    }
    this.last.copy(eye);this.active=fly;
  }
}
