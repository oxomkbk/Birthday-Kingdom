// The rose and aquamarine pavilions share the masonry, ribs and statuary.
import * as T from 'three';
import { TAU } from '../utils/util.js';
import { Craft, sculpture, brass, lapis, ruby, ivory, v } from './Regalia.js';
import { mat4, roseGeometry } from './props.js';
import { block } from './GrandHall.js';
import { stars } from './Botanical.js';

const gold=0xffb850;
function gazebo(){
  const k=new Craft();
  k.turn([[.002,.015],[7.74,.015],[7.74,.157],[7.31,.177],[7.31,.297],[6.86,.321],[6.86,.458],[.002,.458]],lapis,.24,.19,88);
  for(const [r,y] of [[7.72,.142],[7.24,.293],[6.86,.434],[6.38,.466],[5.84,.466],[3.19,.466],[3,.476]])
    k.ring(r,y,.031,brass,1,.795,80);
  k.turn([[1.93,.466],[2.08,.65],[2.09,.913],[2.24,.981],[2.26,1.14],[1.89,1.15],[1.84,.94]],ivory,.17,.21,72);
  for(const [r,y] of [[2.046,.67],[2.163,.99],[2.234,1.14],[1.95,1.159]])k.ring(r,y,.059,brass,1,.68,64);
  k.turn([[.01,1.069],[1.922,1.069],[1.922,1.087],[.01,1.087]],0x2dc9d9,.58,.8,56);
  for(let j=0;j<24;j++){
    const a=j*TAU/24,x=Math.sin(a),z=Math.cos(a);
    k.gem(j%2?0x2dc9d9:ruby,2.087*x,.836,2.087*z,[.187,.136,.066],.52,.84,a);
    k.dot(ivory,2.223*x,1.173,2.223*z,.065,.41,1.47);
    k.gem(brass,x*4.61,.468,z*4.61,[.208,.017,1.12],1,.52,a);
  }
  for(const [r,y,c] of [[6.47,7.47,lapis],[6.58,7.69,brass],[6.39,7.935,ivory],[6.21,8.12,brass],[3.41,11.98,brass],[1.14,12.52,ivory]])
    k.ring(r,y,.136,c,.81,.63,64);
  for(let i=0;i<12;i++){
    const a=(i+.5)*TAU/12,x=Math.sin(a),z=Math.cos(a),X=6.44*x,Z=6.44*z;
    k.turn([[.37,.46],[.467,.57],[.426,.83],[.338,.96],[.358,1.32],[.281,1.51],[.194,1.68],[.178,5.42],[.265,5.84],[.186,6.06],[.36,6.49],[.21,6.73],[.224,7.61]],ivory,.21,.24,18,X,Z);
    for(const [r,y] of [[.46,.75],[.389,1.39],[.292,1.55],[.279,5.86],[.344,6.48],[.275,7.23]])k.ring(r,y,.042,brass,1,.79,14,X,Z);
    for(const s of [-1,1]){
      const pts=[];
      for(let j=0;j<=10;j++){
        const f=j/10,b=a+s*f*Math.PI/12,d=6.44+.085*Math.sin(f*Math.PI);
        pts.push([d*Math.sin(b),5.89+1.42*Math.sqrt(1-(1-f)**2),d*Math.cos(b)]);
      }
      k.wire(pts,.086,brass,1,.79,16);
    }
    k.wire(Array.from({length:17},(_,j)=>[6.44*x*Math.cos(j*TAU/64),7.81+4.75*Math.sin(j*TAU/64),6.44*z*Math.cos(j*TAU/64)]),.069,brass,1,1.16,24);
    k.wire([[X,7.85,Z],[X*1.09,8.74,Z*1.09],[X*1.05,9.34,Z*1.05],[X*.914,9.9,Z*.914]],.057,brass,1,.81);
    k.gem(0xffe0ae,x*6.992,8.79,z*6.992,[.19,.398,.19],.16,2.12,a);
    k.wire([[x*4.3,11.22,z*4.3],[x*4.3,6.94,z*4.3]],.018,brass,1,.48,2);
    k.oval(0xffc66e,x*4.3,6.63,z*4.3,[.201,.377,.201],.21,2.44);
    k.gem(ruby,x*4.3,6.18,z*4.3,[.121,.23,.121],.31,.84);
  }
  k.turn([[1.24,12.43],[1.04,12.85],[.874,12.994],[.84,13.54],[1.14,13.68],[.35,14.44],[.036,15.7]],brass,1,.46,32);
  k.gem(0xffde73,0,15.44,0,[.338,.72,.338],.56,1.84);
  return k.done();
}
function posy(){
  const k=new Craft();
  k.turn([[.366,.06],[.416,.19],[.26,.39],[.26,.55],[.54,.846],[.547,.995],[.43,1.027]],lapis,.33,.21,16);
  for(const [r,y] of [[.384,.162],[.389,.726],[.543,.981]])k.ring(r,y,.041,brass,1,.64,18);
  for(let i=0;i<11;i++){
    const a=i*2.4,x=Math.sin(a),z=Math.cos(a),r=.11+.056*i;
    k.dot(0x197b5a,r*x,1.16,r*z,[.191,.245,.243],.04,.18,a);
    k.add(roseGeometry(1),[ruby,ivory,0xf888a0][i%3],x*r,1.636-r*.431,r*z,.575,.071,.213,a,.6);
  }
  return k.done();
}
export function entryPorch(){
  const k=new Craft();
  for(let i=0;i<3;i++){
    block(k,ivory,0,.5+i*.147,6.62-i*.36,5.7-i*.47,.166,3.14-i*.43,.092,.11);
    block(k,brass,0,.577+i*.147,8.21-i*.574,5.73-i*.47,.034,.032,1,.46);
  }
  block(k,lapis,0,2.36,5.33,2.56,3.12,.32,.246,.16);
  for(const s of [-1,1]){
    block(k,brass,1.19*s,2.45,5.54,.097,3.25,.24,1,.39);
    block(k,brass,.027*s,2.46,5.56,.06,3.21,.138,1,.41);
    k.dot(gold,.203*s,2.13,5.63,.096,1,.47);
    for(const x of [.6,1.86]){
      if(x>1)k.turn([[.263,.736],[.27,.96],[.189,1.1],[.166,3.63],[.251,3.81],[.235,4.12]],ivory,.17,.17,16,x*s,7.29);
      k.gem(gold,x*s,3.05,x>1?7.49:5.5,[.204,.491,.089],.55,1.65);
    }
  }
  block(k,brass,0,4.021,6.448,4.64,.17,2.95,1,.56);
  block(k,ruby,0,4.223,6.448,4.74,.231,3.01,.24,.14);
  for(let i=-6;i<=6;i++)k.dot(i%2?ivory:ruby,i*.355,4.006,7.955,[.226,.262,.108],.11,.24);
  return k.done();
}
export class Belvedere{
  constructor(c,swans){
    this.c=c;this.sites=[];
    const shared=gazebo(),urn=posy(),lights=[];
    const shell=new T.SphereGeometry(6.407,48,16,0,TAU,0,Math.PI/2).scale(1,.736,1);
    const row=[];
    for(let j=0;j<12;j++){
      const a=(j+.5)*TAU/12;
      row.push(mat4(7.95*Math.sin(a),0,7.95*Math.cos(a),a));
      lights.push([4.3*Math.sin(a),6.645,4.3*Math.cos(a),2.6,0xffb951,.591*j]);
    }
    for(const [i,s] of [-1,1].entries()){
      const x=53*s,z=-117,name=s<0?'晚霞花亭':'晨星花亭',hue=s<0?0xff6595:0x52d7ff;
      const root=new T.Group();root.name=name;root.position.set(x,0,z);
      const dome=new T.Mesh(shell,new T.MeshPhysicalMaterial({transparent:true,opacity:.47,depthWrite:false,color:hue,emissive:hue,emissiveIntensity:.34,roughness:.136,metalness:.22,side:T.DoubleSide}));
      dome.position.y=7.81;dome.material.forceSinglePass=true;
      const urns=sculpture(urn,row),flock=new T.Group();
      root.add(urns,dome,flock,sculpture(shared));c.scene.add(root);
      const birds=sculpture(swans.small,[mat4(0,1.14,-.86,0,.92),mat4(0,1.14,.86,Math.PI,.92)]);
      flock.add(birds);
      stars(root,lights,c.botanical.clock);
      const item={flock,root,urns,birds,age:40,spin:0};
      this.sites.push(item);
      c.physics.circle(x,z,2.21,0,1.36,'pavilion');
      for(const m of row){
        const a=v().setFromMatrixPosition(m);
        c.physics.circle(x+a.x*.81,z+a.z*.81,.34,0,6.19,'gazebo');
        c.physics.circle(x+a.x,z+a.z,.464,0,1.1,'planter');
      }
      c.physics.surface((u,w)=>{const r=Math.hypot(u-x,w-z);return r<6.9?.46:r<7.3?.3:r<7.75?.16:null;},[x-8,z-8,x+8,z+8]);
      c.lighting.lamp(x,4.81,z,15,hue);c.lighting.pool(x,z,15,[241,151,82],.72);
      c.festivalGardens.trips.push({id:'bowers'+i,title:name,spawn:v(x,.46,z+4.61),yaw:0,pitch:.112});
      c.interact.add({pos:v(x,1.7,z),icon:'🦢',label:'唤醒'+name+'的天鹅',radius:5.36,action:()=>{
        if(item.age<3)return;
        item.age=0;c.audio.sfx('magic');c.progress.activity('bower'+i);
        if(!c.reduceMotion&&!c.atmo.get('reduceMotion')&&!c.atmo.get('reduceFlash')){
          c.play.butterflySwarm(v(x,2.23,z));c.magic.burst(v(x,2,z),103,{speed:2,up:2.41});
        }
        c.ui.toast(i?'🦢 愿每个清晨，都能遇见新的惊喜。':'🦢 愿每个黄昏，都有灯为你亮起。',3800);
      }});
    }
  }
  update(dt){
    const c=this.c,calm=c.reduceMotion||c.atmo.get('reduceMotion');
    for(const item of this.sites){
      const d=c.camera.position.distanceToSquared(item.root.position);
      item.root.visible=d<216**2;
      item.urns.visible=d<49**2;
      item.birds.visible=d<79**2;
      item.age+=dt;
      if(calm)item.flock.position.y=0;
      if(d>79**2||calm)continue;
      const f=Math.sin(Math.PI*Math.min(1,item.age/11))**2;
      item.spin+=dt*(.14+f*1.19);
      item.flock.rotation.y=item.spin;
      item.flock.position.y=f*(2.53+.23*Math.sin(item.age*4.77));
    }
  }
}
