// Hinged enamel wings and jewelled music boxes. One rigid mesh per wing,
// pivoted at the thorax. The three motifs return in the clock tower finale.
import * as T from 'three';
import { Craft,sculpture,brass,ivory,lapis,ruby,v } from './Regalia.js';
import { TAU,mulberry32 } from '../utils/util.js';
const motifs=[
  {id:'petalSong',title:'花瓣',where:'迎宾大道',x:-9.42,z:97,tone:0xff4879,notes:[76,79,84,83,81,79,76,72]},
  {id:'brookSong',title:'露珠',where:'西侧草坪',x:-72,z:42,tone:0x22c5dc,notes:[74,77,81,84,86,84,81,77]},
  {id:'starSong',title:'星光',where:'东侧草坪',x:76,z:47,tone:0xb268ff,notes:[79,83,86,91,89,86,83,79]},
  {id:'royalSong',title:'月桂',where:'城堡前庭',x:15,z:-91,tone:0xffa944,notes:[84,83,81,79,77,76,74,72]}
];
function dial(k,x,y,z,r,w,col,l=0){
  k.add(new T.TorusGeometry(r,w,6,32),col,x,y,z,1,.84,l);
}
function casework(tone){
  const k=new Craft();
  k.turn([[.002,.02],[1.55,.02],[1.55,.158],[1.44,.239],[1.14,.244],[1.08,.306],[.002,.306]],lapis,.31,.17,64);
  k.turn([[.91,.31],[.91,.48],[.658,.52],[.48,.636],[.69,.79],[.733,.97],[.896,1.06],[.842,1.16],[.842,1.63],[.93,1.703],[.94,1.81],[.64,1.868],[.012,1.868]],tone,.32,.23,56);
  for(const [r,y,w] of [[1.492,.2,.026],[1.066,.302,.036],[.913,.389,.043],[.639,.53,.031],[.598,.725,.029],[.867,1.063,.066],[.858,1.185,.037],[.868,1.623,.052],[.941,1.818,.038]]){
    k.ring(r,y,w,brass,1,.54,46);
  }
  for(let j=0;j<24;j++){
    const a=j*TAU/24,X=Math.sin(a),Z=Math.cos(a);
    k.gem(j%2?0xffdf91:ivory,X*1.292,.251,Z*1.292,[.047,.055,.096],.4,1.25,a);
    k.dot(brass,.846*X,1.397,.846*Z,[.098,.195,.061],1,.46,a);
    k.gem(j%3?lapis:ivory,.903*X,1.397,.903*Z,[.063,.157,.048],.31,j%3?.18:1.55,a);
    if(j%2===1)k.gem(brass,.68*X,.842,.68*Z,[.097,.18,.059],1,.55,a);
  }
  // Decorative harp, crystal drops and gilded wire stem.
  for(const s of [-1,1]){
    k.wire([[s*.69,1.76,-.25],[s*1.14,2.12,-.25],[s*1.17,3.08,-.25],[s*.72,3.77,-.25],[0,4.16,-.25]],.034,brass,1,1.15,32);
    for(let i=0;i<3;i++){
      const x=s*(.21+.224*i),y=4.03-.107*i,h=.27+.12*(i%2);
      k.wire([[x,y,-.25],[x,y-h,-.25]],.011,brass,1,.12,2);
      k.gem(ivory,x,y-h-.129,-.25,[.066,.153,.066],.35,1.37);
    }
    k.wire([[.64*s,.8,0],[.97*s,.78,0],[1.116*s,1.21,0],[1.032*s,1.39,0],[.981*s,1.31,0]],.038,brass,1,.55);
  }
  k.gem(tone,0,4.145,-.25,[.156,.244,.157],.62,1.81);
  k.turn([[.19,1.85],[.19,1.95],[.076,2.044],[.034,2.11],[.034,2.657]],brass,1,.61,16);
  return k.done();
}
function key(){
  const k=new Craft();
  k.add(new T.CylinderGeometry(.078,.086,.35,14).rotateX(Math.PI/2),brass,0,0,0,1,1,.24);
  for(const s of [-1,1])dial(k,.136*s,0,.178,.132,.036,brass,.41);
  k.dot(ruby,0,0,.218,.078,.53,.6);
  return k.done();
}
function wing(tone,s){
  const k=new Craft();
  for(const upper of [false,true]){
    const edge=upper?[[.018,.074],[.208,.368],[.61,.691],[.936,.746],[.933,.563],[.845,.443],[.857,.349],[.744,.229],[.712,.106],[.383,.014],[.011,-.027]]:
      [[.034,.031],[.431,.011],[.703,-.144],[.666,-.297],[.501,-.367],[.409,-.526],[.34,-.626],[.321,-.463],[.184,-.381],[.035,-.14]];
    const curve=new T.CatmullRomCurve3(edge.map(([x,y])=>v(x*s,y,0)),true,'catmullrom',.39);
    const border=curve.getPoints(52);
    const shape=new T.Shape(border.map(p=>new T.Vector2(p.x,p.y)));
    const shell=new T.ExtrudeGeometry(shape,{depth:.031,bevelThickness:.01,bevelSize:.008,bevelSegments:1});
    k.add(shell,lapis,0,0,-.025,1,.31,.36);
    k.add(new T.TubeGeometry(curve,57,.018,5,true),brass,0,0,0,1,.91,1.04);
    const points=upper?[[.853,.674],[.841,.526],[.756,.369],[.666,.218],[.565,.114]]:
      [[.557,-.109],[.593,-.23],[.469,-.29],[.352,-.381],[.208,-.296]];
    for(let i=0;i<points.length;i++){
      const [x,y]=points[i],a=Math.atan2(y,x*s),r=Math.hypot(x,y),col=i===0&&upper?0xffecbb:tone;
      for(const d of [-1,1]){
        k.oval(col,s*x*.509,y*.509,d*.023,[r*.375,.047,.023],.37,.72,0,a);
        k.dot(i%2?0xffd16d:ivory,s*x*.908,y*.908,d*.03,.038,.61,1.08);
      }
    }
    const pos=upper?[.76,.3]:[.51,-.327];
    k.dot(tone,s*pos[0],pos[1],.026,.052,.51,1.08);
  }
  return sculpture(k.done());
}
function butterfly(tone){
  const k=new Craft(),o=new T.Group();
  k.oval(brass,0,-.048,0,[.059,.29,.06],1,.43);
  k.oval(tone,0,.088,.026,[.071,.128,.058],.55,.81);
  k.dot(brass,0,.207,0,.076,1,.31);
  for(const s of [-1,1]){
    k.wire([[0,.23,0],[s*.043,.32,0],[s*.127,.405,.04]],.012,brass,1,.42,7);
    k.dot(ivory,s*.127,.405,.04,.024,.67,1.48);
  }
  const wings=[wing(tone,-1),wing(tone,1)];
  o.add(...wings,sculpture(k.done()));
  return {o,wings};
}

// A pair of formations above the palace, drawn in two calls. Animation is
// evaluated in camera-independent space so every pin of light follows the wing.
function constellation(){
  const g=new T.BufferGeometry(),pos=[],rgb=[],r=mulberry32(4491);
  function add(x,y,col){
    const c=new T.Color(col);
    pos.push(x,y,r()-.5);rgb.push(c.r,c.g,c.b);
  }
  for(const s of [-1,1]){
    for(let i=0;i<520;i++){
      const a=i*TAU/520,u=Math.sin(a),w=Math.cos(a);
      const d=Math.exp(w)-1.64*Math.cos(4*a)+.27*Math.cos(8*a);
      const R=Math.abs(d)*3.73;
      if(u*d<=0)continue;
      add(u*d*3.73*s,w*d*3.73,0xffc75c);
      add(u*d*3.47*s,w*d*3.47,0xffefd3);
      if(i%3===0){
        const t=r()*.73+.14;
        add(R*Math.abs(u)*t*s,w*d*3.73*t,r()<.44?0xff61ac:0x5aafff);
      }
    }
    for(let i=0;i<35;i++){
      const t=i/35;add(s*t*t*2.87,2.27+t*3.67,0xffe2ae);
      add(.29*s*Math.sin(i/35*Math.PI),2.8-i*.226,0xffeb9a);
    }
    for(const [x,y] of [[11.44,7.78],[9.66,9.68],[13.89,3.6],[7.47,-6.41],[4.32,-6.08],[7.34,-3.8]]){
      for(let i=0;i<28;i++){
        const a=i*TAU/28;
        add(s*x*(.473+.314*Math.cos(a))-.45*Math.sin(a)*s,y*(.473+.314*Math.cos(a))+.61*Math.sin(a),y>0?0xff80bd:0x6dfaff);
      }
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('hue',new T.Float32BufferAttribute(rgb,3));
  g.boundingSphere=new T.Sphere(v(),27);
  return g;
}
function lightDance(c){
  const g=constellation();
  const mat=new T.ShaderMaterial({
    uniforms:{phase:{value:0},scale:{value:850},glow:{value:1}},blending:T.AdditiveBlending,
    transparent:true,depthWrite:false,
    vertexShader:`
      uniform float phase,scale,glow;attribute vec3 hue;varying vec3 tint;
      void main(){
        vec3 p=position;
        float angle=.47+.41*sin(phase*2.56-.077*p.y);
        p.z+=abs(p.x)*sin(angle);
        p.x*=cos(angle);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(scale*1.12/max(1.,-eye.z),1.,31.);
        tint=hue*(.78+.24*sin(phase*2.8+position.z*31.))*glow;
      }`,
    fragmentShader:`
      varying vec3 tint;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float d=dot(p,p);
        gl_FragColor=vec4(tint*(.48*exp(-19.*d)+4.8*exp(-134.*d)),1.);
      }`
  });
  const pair=[-1,1].map(s=>{
    const o=new T.Points(g,mat);o.renderOrder=4;o.name='星蝶灯阵';o.rotation.z=-s*.31;
    c.scene.add(o);return o;
  });
  return (clock,scale,show,calm,still)=>{
    const t=calm?5:clock;
    mat.uniforms.scale.value=scale;
    mat.uniforms.phase.value=t;
    const active=c.atmo.get('architecture')&&!c.secrets?.inRealm&&!c.ceremony.running;
    const bright=.51+.27*show;
    mat.uniforms.glow.value=still?.24:bright;
    for(let i=0;i<2;i++){
      const o=pair[i],s=i*2-1;
      o.visible=active;
      const x=T.MathUtils.lerp(57+7*Math.sin(.29*t),32+5*Math.cos(.49*t),show);
      o.position.set(s*x,T.MathUtils.lerp(58+8*Math.sin(t*.34+i),47+6*Math.sin(.83*t+i),show),
        T.MathUtils.lerp(-122+4*Math.cos(.76*t),-91,show));
      o.rotation.y=-s*(.149+.34*Math.cos(t*.6));
      o.scale.setScalar(.66+.26*show);
    }
  };
}
export class Chimes {
  constructor(c){
    this.c=c;this.time=0;this.music=[];this.show=null;this.elapsed=0;this.nextNote=0;
    this.dance=lightDance(c);
    const crank=key();
    this.stops=motifs.map(({id,title,where,x,z,tone},i)=>{
      const obs=new T.Group(),base=sculpture(casework(tone)),turn=sculpture(crank);
      const {o,wings}=butterfly(tone);
      obs.add(o,base,turn);turn.position.set(0,1.401,1.033);
      const yaw=i===3?0:Math.PI/2;
      const spawn=v(x+Math.sin(yaw)*(i===0?3.51:4.25),0,z+Math.cos(yaw)*4.25);
      obs.name='蝴蝶八音盒 · '+title;obs.position.set(x,0,z);obs.rotation.y=yaw;
      c.scene.add(obs);c.physics.circle(x,z,1.36,-1,2.24,'chimes');
      c.lighting.lamp(x,2.08,z,5.62,tone);
      const trip={id,title,where,spawn,yaw,pitch:i===0?.194:.166};
      c.festivalGardens.trips.push({...trip,chime:true});
      const item={o,wings,obs,turn,trip,age:20};
      const marker=v(x+.73*Math.sin(yaw),1.62,z+.73*Math.cos(yaw));
      c.interact.add({pos:marker,radius:4.45,icon:i===3?'👑':'🦋',label:()=>i===3?
        (this.complete?'唤起钟楼的生日庆典':'听月桂八音盒的提示 · '+this.count+' / 3'):
        (this.found(i)?'再听一次':'转动发条')+' · '+title+'之歌',action:()=>this.wind(i)});
      return item;
    });
  }
  found(i){return !!this.c.progress.acts[motifs[i].id];}
  get count(){const a=this.c.progress.acts;return motifs.slice(0,3).filter(m=>a[m.id]).length;}
  get complete(){return this.count===3;}
  route(){
    const n=this.count;
    const links=this.stops.slice(0,n===3?4:3).map(({trip},i)=>
      '<button class="btn" data-act="outing" data-k="'+trip.id+'">'+(this.found(i)?'✓ ':i===3?'👑 ':'🦋 ')+trip.where+' · '+trip.title+'</button>');
    const tip=n<3?'在花园里找到三只蝴蝶，靠近八音盒按 E 转动发条。':this.found(3)?'月桂蝶冠已放入珍藏展厅。回到城堡前庭可以重温这场演出。':'三段旋律已经集齐，去城堡前庭唤醒第四只蝴蝶。';
    return '<h4>蝴蝶八音盒 <small>· 旋律 '+n+' / 3</small></h4><div class="row wrap">'+links.join('')+'</div><p class="note">'+tip+'</p>';
  }
  wind(i){
    const c=this.c,stop=this.stops[i],m=motifs[i];
    if(stop.age<1.55||c.ceremony.running||c.player.mode!=='walk')return;
    stop.age=0;
    const still=c.atmo.get('reduceFlash'),calm=c.reduceMotion||c.atmo.get('reduceMotion');
    c.audio.sfx('chime');
    this.nextNote=0;this.music=m.notes;this.tempo=.32;this.elapsed=0;
    if(!still&&!calm){
      c.play.butterflySwarm(v(m.x,2.47,m.z));
      c.magic.burst(v(m.x,3,m.z),66,{speed:2.4,up:1.68});
    }
    if(i===3&&!this.complete){
      const hint=motifs.slice(0,3).find((_,j)=>!this.found(j));
      c.ui.toast('🎼 还差 '+(3-this.count)+' 段旋律。去'+hint.where+'找一只蝴蝶吧。',4700);
      return;
    }
    c.progress.activity(m.id);
    if(i<3){
      const n=this.count;
      c.ui.toast(n===3?'👑 三段旋律汇成了一首圆舞曲。按 M 前往「城堡前庭 · 月桂」。':'🦋 '+m.title+'之歌 · '+n+' / 3　按 M 寻找下一只蝴蝶',5200);
      return;
    }
    c.play.give('laurelButterfly',true);
    this.music=[...motifs.flatMap(m=>m.notes),76,79,84,91,89,86,83,84];
    this.tempo=.49;
    if(calm){
      c.ui.toast('👑 钟楼为你奏响祝福，月桂蝶冠已收入珍藏展厅。生日快乐！',6000);
      return;
    }
    this.finale();
  }
  finale(){
    const c=this.c,eye=v(),look=v(),duration=22;
    const camera=new T.CatmullRomCurve3([[15,2.05,-86.75],[13,13,-82],[7,28,-66],[0,31,-50],[-10,30,-44],[-13,27,-47],[0,22,-45],[12,25,-52],[16,29,-62],[12,17,-76],[15,2.05,-86.75]].map(a=>v(...a)));
    const target=new T.CatmullRomCurve3([[15,2.58,-91],[9,18,-114],[3,36,-121],[0,41,-127],[-4,43,-117],[0,45,-116],[0,41,-112],[3,41,-117],[5,43,-114],[12,22,-109],[15,2.58,-91]].map(a=>v(...a)));
    const tour={label:'月桂花车',duration,laurel:true,pos:()=>eye,orient:cam=>cam.lookAt(look),
      update:(dt,pl)=>{
        const t=Math.min(1,pl.rideState.t/duration);
        camera.getPoint(t,eye);target.getPoint(t,look);
      },
      onEnd:()=>{
        this.finish();
        const b=this.stops[3].trip;c.player.teleport(b.spawn,b.yaw);c.player.pitch=b.pitch;
        c.ui.toast('👑 月桂蝶冠已收入珍藏展厅。生日快乐！',3700);
      }};
    c.player.ride(tour);
    this.show={next:0};
  }
  finish(){this.show=null;this.music=[];this.c.palace.fanfare.value=0;}
  update(dt,t,scale){
    const c=this.c,calm=c.reduceMotion||c.atmo.get('reduceMotion'),still=c.atmo.get('reduceFlash');
    if(!calm)this.time+=dt;
    if(this.show&&!c.player.rideState?.laurel)this.finish();
    if(this.show&&calm&&c.player.mode==='ride')c.player.stand();
    const show=this.show;
    this.elapsed+=dt;
    if(this.nextNote<this.music.length&&this.nextNote*this.tempo<=this.elapsed){
      const a=c.audio,i=this.nextNote++;
      if(a.ready){
        const when=a.ac.currentTime+.021;
        a.bell(this.music[i],when,.092,a.bus.sfx,1.41);
        if(i%2===0)a.bell(this.music[i]-24,when,.046,a.bus.sfx,1.66);
      }
    }
    if(show){
      const age=c.player.rideState.t;
      const rise=Math.min(1,age/4,(22-age)/4);
      c.palace.fanfare.value=still?0:Math.max(0,rise);
      if(age>3+show.next*2.69&&age<18.15){
        const n=show.next++;
        if(!still){
          for(const s of [-1,1]){
            c.fireworks.launch(['heart','flower','star','willow','multi','heart'][n],v(s*27,13,-98),
              v(s*(18+n%3*7),48+n%2*9,-89),{scale:.61,vol:.41,fuse:1.43});
          }
          if(n%2===0)c.lanterns.release(v(0,18,-94),18,19,{stagger:2});
        }
      }
    }
    const progress=show?c.player.rideState.t:0;
    this.dance(this.time,scale,T.MathUtils.smoothstep(Math.min(progress,22-progress),0,4),calm,still);
    for(const stop of this.stops){
      stop.age+=dt;
      const d=c.camera.position.distanceToSquared(stop.obs.position);
      stop.obs.visible=d<128**2;
      if(!stop.obs.visible)continue;
      const age=stop.age,active=calm?0:Math.max(0,Math.min(1,age,5-age));
      const swing=calm?0:Math.sin(this.time*2.51+stop.obs.position.x);
      stop.turn.rotation.z=calm?0:Math.min(age,3)*TAU;
      stop.o.position.y=2.644+.079*swing+active*.63;
      stop.o.rotation.y=calm?0:.23*swing+TAU*Math.min(1,age/3.52);
      const flap=.39+.274*swing+.33*active*Math.sin(age*13);
      stop.wings[0].rotation.y=flap;stop.wings[1].rotation.y=-flap;
    }
  }
}
