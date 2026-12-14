// Two open-air music boxes. The same rotational phase drives the gondolas,
// their suspension rods and the rider's eye, including an interrupted ride.
import * as T from 'three';
import { Craft, sculpture, v, brass, lapis, ivory } from './Regalia.js';
import { mat4 } from './props.js';
import { TAU } from '../utils/util.js';
import { stars } from './Botanical.js';

const pt=(a,r,y)=>[Math.sin(a)*r,y,Math.cos(a)*r];
function pavilion(c,tone,lights){
  const b=new Craft(),trim=new Craft();
  const belt=(k,r,y,w,m=1,col=brass,l=.14)=>k.ring(r,y,w,col,m,l,96);
  // A scalloped, ribbed fabric roof. Normals follow the folds down to the valance.
  const ribs=16,steps=12;
  const profile=[[10.3,8.8],[10.44,9.08],[10.53,9.28],[10.16,9.68],[9.47,10.4],
    [8.31,11.05],[6.56,11.75],[4.6,12.27],[3.55,12.72],[2.85,13.05],[2.63,13.46],[2.62,13.68]];
  const g=b.turn(profile,tone,.08,.09,ribs*steps);
  const {position,color}=g.attributes;
  for(let i=0;i<position.count;i++){
    const j=Math.floor(i/profile.length),row=i%profile.length,a=j*TAU/(ribs*steps);
    const u=j%steps/steps,bow=Math.sin(u*Math.PI),dy=-(bow**2) * Math.max(0,.49-row*.093);
    const r=profile[row][0]*(1-.016*bow);
    position.setXYZ(i,...pt(a,r,profile[row][1]+dy));
    const dye=new T.Color(Math.floor(j/steps)%2?tone:0xffe5b2);
    if((row===4||row===5)&&Math.abs(u-.5)<.09)dye.setHex(brass);
    if(row===2||row===3&&Math.abs(u-.5)<.16)dye.setHex(0xfbaf53);
    dye.multiplyScalar(.74+.26*Math.cos(2*Math.PI*u));
    color.setXYZ(i,dye.r,dye.g,dye.b);
  }
  g.computeVertexNormals();
  b.turn([[.01,0],[11.21,0],[11.21,.21],[10.93,.22],[10.93,.43],[10.51,.44],[10.47,.6],[.001,.6]],lapis,.26,0,96);
  b.turn([[9.86,.59],[9.95,.62],[9.95,1.1],[9.84,1.25],[.01,1.25]],tone,.14,.055,96);
  b.turn([[2.73,1.22],[2.73,1.64],[2.35,1.86],[2.21,2.13],[2.21,7.03],[2.65,7.39],
    [3.09,7.65],[3.09,8.41],[9.94,8.41],[10.49,8.66],[10.49,9.02]],lapis,.19,.11,64);
  b.turn([[2.7,13.56],[2.72,13.95],[2.34,14.38],[2.34,16.53],[2.57,16.68],[2.34,17.18],
    [1.94,17.89],[1.18,18.43],[.41,19.24],[.07,20.93]],tone,.38,.13,48);
  b.oval(brass,0,19.57,0,.44,1,.28);
  b.gem(0xffc85f,0,21,0,[.4,1.1,.4],.81,1.72);
  for(const [r,y] of [[11.2,.18],[10.92,.41],[9.96,.68],[9.96,1.16],[2.51,1.84],[2.41,7.07],
    [3.13,7.69],[10.43,8.62],[10.54,9.29],[2.69,13.7],[2.4,14.26],[2.4,16.46],[2.54,16.75]]){
    belt(b,r,y,.083);belt(b,r,y+.09,.026,.13,0xffba49,2.06);
  }
  for(let j=0;j<ribs;j++){
    const a=j*TAU/ribs,A=(j+.5)*TAU/ribs;
    b.wire(profile.map(([r,y])=>pt(a,r+.04,y)),.053,brass,1,.36,14);
    b.wire([pt(a,10.6,9.14),pt(a+.092,10.71,8.71),pt(A,10.66,8.48),pt(A+.1,10.71,8.71),pt(a+TAU/ribs,10.6,9.14)],.053,brass,.45,.99,12);
    b.oval(brass,...pt(A,10,8.38),[.75,.89,.12],1,.28,A);
    b.oval(tone,...pt(A,10.08,8.38),[.64,.75,.115],.43,.14,A);
    b.gem(ivory,...pt(A,10.21,8.38),[.255,.54,.08],.41,1.73,A);
    // Embroidered leaves and heart-shaped scrolls on the valance.
    for(const sign of [-1,1]){
      const P=(dx,y,r)=>pt(A+sign*dx/10,r,y);
      trim.wire([P(0,8.77,10.28),P(.26,9.04,10.28),P(.49,8.71,10.26),P(0,8.08,10.29)],.033,brass,.68,.32,12);
      trim.wire([P(.51,8.5,10.14),P(1.28,8.11,10.15),P(1.55,8.67,10.26),P(1.26,8.55,10.28)],.034,brass,.81,.45,12);
    }
    b.gem(brass,...pt(a,10.28,8.03),[.155,.537,.155],1,.5);
    b.oval(0xffc867,...pt(a,10.28,7.57),[.121,.267,.121],.17,2.3);
    lights.push([...pt(a,10.28,7.57),1.2,0xffad30,a]);
    b.oval(0xffcc70,...pt(a,2.29,15.38),[.342,.969,.152],.1,1.9,a);
    if(j%2===0){
      b.wire([pt(a,2.58,16.71),pt(a,2.13,17.67),pt(a,1.42,18.4),pt(a,.43,19.33)],.057,brass,1,.77,10);
      b.oval(0xffd797,...pt(a,2.21,4.53),[.64,2.26,.154],.24,1.48,a);
      b.turn([[.27,1.79],[.245,2.22],[.114,2.47],[.114,6.73],[.26,6.98],[.26,7.28]],brass,.88,.29,12,Math.sin(A)*2.34,Math.cos(A)*2.34);
    }
    for(let i=0;i<9;i++){
      const t=i/9,angle=a+t*TAU/ribs;
      trim.dot(ivory,...pt(angle,9.99,.93),.07,0,2.02);
      trim.dot(ivory,...pt(angle,10.61,9.49),.081,0,2.08);
      trim.dot(0xffbe8a,...pt(angle,10.68,8.14-.56*Math.sin(t*Math.PI)),.07,0,1.28);
      if(i%3===0)lights.push([...pt(angle,10.68,8.14-.56*Math.sin(t*Math.PI)),.74,0xffc685,a+i]);
    }
    trim.wire([pt(a,9.9,8.24),pt(a,5.1,7.89),pt(a,2.8,6.84)],.085,brass,.98,.35,8);
    trim.wire([pt(a,10,8.14),pt(a,4.63,7.57),pt(a,2.5,5.42)],.044,brass,.74,.32,9);
    for(let n=0;n<8;n++){
      const r=profile[n][0]+.051,y=profile[n][1];
      trim.dot(0xffdb73,...pt(a,r,y+.08),.09,0,1.78);
    }
  }
  const o=new T.Group();
  const body=sculpture(b.done()),detail=sculpture(trim.done());o.add(body,detail);
  // A simple shadow volume omits all of the bulbs and lattice.
  const shade=new T.Mesh(new T.CylinderGeometry(2.7,10.34,5.07,24),new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}));
  shade.position.y=11.12;shade.castShadow=true;shade.userData.baked=true;o.add(shade);
  stars(o,lights,c.botanical.clock);
  return {o,detail,shade};
}

export class Waltz{
  constructor(c,swans){
    this.c=c;this.sites=[];this.swans=swans;
    for(const side of [-1,1]){
      const x=side*52,z=96;
      const {o,detail,shade}=pavilion(c,side<0?0xb5184f:0x12507f,[]);
      o.name='天鹅旋舞宫';o.position.set(x,0,z);c.scene.add(o);
      const rotor=new T.Group();o.add(rotor);
      const birds=[[],[]],steel=new Craft();
      for(let j=0;j<12;j++){
        const a=j*TAU/12,r=j%2?5.6:8.23;
        birds[j%2].push(mat4(...pt(a,r,0),a,j%2?1.11:1.24));
        steel.turn([[.14,1.25],[.14,1.44],[.063,1.65],[.063,7.76],[.14,7.91],[.14,8.39]],brass,1,.31,12,Math.sin(a)*r,Math.cos(a)*r);
        for(const y of [1.54,5.33,7.42])steel.dot(ivory,...pt(a,r,y),.162,.52,1.07);
      }
      rotor.add(sculpture(steel.done()));
      const pairs=birds.map(list=>sculpture(swans.small,list));rotor.add(...pairs);
      const spawn=v(x-side*19.2,0,z),yaw=-side*Math.PI/2;
      const site={o,x,z,side,detail,shade,rotor,pairs,angle:0,spawn,yaw};
      this.sites.push(site);
      c.physics.circle(x,z,10.46,-1,7.4,'carousel');
      c.physics.surface((X,Z)=>{const r=Math.hypot(X-x,Z-z);return r<=10.94?.43:r<11.22?.21:null;},[x-12,z-12,x+12,z+12]);
      c.lighting.pool(x,z,18,side<0?[238,51,104]:[70,125,246],1);
      for(let i=0;i<8;i++){
        const a=i*TAU/8;
        c.lighting.lamp(x+9.7*Math.sin(a),1.41,z+9.7*Math.cos(a),4.8,0xff9319);
      }
      const l=new T.PointLight(0xffb364,174,16,1.81);l.position.set(0,6.8,0);o.add(l);
      c.festivalGardens.trips.push({id:side<0?'waltz':'waltzEast',title:side<0?'🦢 天鹅旋舞宫 · 西':'🦢 天鹅旋舞宫 · 东',spawn,yaw,pitch:.353});
      c.interact.add({pos:v(x-side*13.92,1.57,z),radius:6.3,icon:'🦢',label:'乘坐天鹅，开启生日圆舞曲',action:()=>this.ride(site)});
      this.place(site);
    }
  }
  place(site){
    site.rotor.rotation.y=site.angle;
    const wave=Math.sin(site.angle*4);
    site.pairs[0].position.y=2.05+wave*.58;
    site.pairs[1].position.y=2.05-wave*.58;
  }
  ride(site){
    const c=this.c;
    if(c.ceremony.running||c.player.rideState)return;
    c.audio.sfx('magic');c.progress.activity('swanWaltz');
    if(c.reduceMotion||c.atmo.get('reduceMotion')){
      c.ui.toast('🦢 白天鹅为你奏响生日旋律');c.audio.playPhrase('fountain');return;
    }
    if(!c.atmo.get('reduceFlash'))c.confetti.burst(site.o.position.clone().add(v(0,8,0)),330);
    const pos=v(),aim=v(),duration=24;
    const a=Math.round((-site.side*Math.PI/2-site.angle)/(TAU/6))*TAU/6;
    // Sixteen bars in 3/4. Schedule only the current beat, so the music
    // stops with the gondola even when the rider leaves early.
    let played=-1;
    const melody=[76,79,84,83,81,79,74,77,83,81,79,76,72,76,81,79,77,76,74,79,83,86,83,79,
      84,81,76,81,84,88,86,83,79,74,77,81,79,76,72,74,77,83,84,79,76,84,0,0];
    const bass=[48,52,55,55,57,53,50,55,57,53,55,50,48,55,48,48];
    this.rider=site;
    c.player.ride({label:'生日圆舞曲',swanWaltz:true,duration,pos:()=>pos,
      update:(dt,p)=>{
        const elapsed=p.rideState.t,delta=TAU*elapsed/duration;
        const beat=Math.floor(elapsed*2),audio=c.audio;
        if(audio.ready&&beat!==played&&beat<48){
          played=beat;
          const at=audio.ac.currentTime+.03,b=bass[Math.floor(beat/3)];
          if(melody[beat])audio.bell(melody[beat],at,.066,audio.bus.sfx,1.12);
          audio.bell(beat%3?b+7:b,at,beat%3?.033:.05,audio.bus.sfx,.73);
        }
        site.angle+=dt*(TAU/duration)*(1-.56*Math.cos(delta));
        this.place(site);
        const h=site.angle+a,si=Math.sin(h),co=Math.cos(h);
        // Seat the eye just outside the suspension pole, looking past the neck.
        pos.set(site.x+8.72*si-.29*co,site.pairs[0].position.y+3.05,site.z+8.72*co+.29*si);
        aim.set(pos.x+co*10+si*9.8,6.39,pos.z-si*10+co*9.8);
      },
      orient:camera=>camera.lookAt(aim),
      onEnd:()=>{this.rider=null;c.player.teleport(site.spawn,site.yaw);c.player.pitch=.353;}
    });
  }
  update(dt){
    const c=this.c;
    for(const site of this.sites){
      const d=c.camera.position.distanceToSquared(site.o.position);
      site.o.visible=d<278**2;
      site.detail.visible=d<76**2||c.photoMode?.active;
      site.shade.visible=d<114**2;
      site.rotor.visible=d<150**2||c.photoMode?.active;
      if(this.rider!==site&&!c.reduceMotion&&!c.atmo.get('reduceMotion')){
        site.angle+=dt*.117;this.place(site);
      }
      for(const pair of site.pairs)pair.geometry=d<24**2||c.photoMode?.active?this.swans.fine:this.swans.small;
    }
  }
}
