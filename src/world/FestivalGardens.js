import * as THREE from 'three';
import { group, Kit, sign, bunting } from './LawnParty.js';
import { mat4, roseGeometry, balloonGeometry, giftBox } from './props.js';
import { TAU, mulberry32 } from '../utils/util.js';

const V=(...p)=>new THREE.Vector3(...p);
const gold=0xe8ae51, pearl=0xffead0, wine=0xa31849, navy=0x281844, blush=0xff638f, aqua=0x50e1dd;
const jewel=[0xff354e,0xff7799,0xffd4ac,0xbd93ff,0xffbb39];
const ball=new THREE.SphereGeometry(1,10,8), cube=new THREE.BoxGeometry();
const cord=(a,b,r)=>new THREE.TubeGeometry(new THREE.LineCurve3(a,b),1,r,6);
const calm=c=>c.reduceMotion||c.atmo.get('reduceMotion')||c.atmo.get('reduceFlash');
const local=(o,x,y,z)=>o.localToWorld(V(x,y,z));

// Curving flower borders echo the eight radial avenues. Group by sector so off-screen
// beds can be culled together. Flowers use one instanced, two-sided petal cup per bloom.
function petals(){
  const positions=[],index=[],col=[];
  for(let j=0;j<10;j++){
    const a=j*2.4,base=positions.length/3;
    for(let row=0;row<3;row++)for(let i=-1;i<=1;i++){
      const r=[.04,.51,.84][row]*(1-.044*j)*(1-i*i*.18),q=a+i*.63;
      positions.push(r*Math.sin(q),[-.38,-.07,.23][row]+row*j*.023-.11*i*i,r*Math.cos(q));
      col.push(...[[.41,.12,.19],[.96,.62,.58],[1.38,1.47,1.21]][row]);
    }
    for(let y=0;y<2;y++)for(let i=0;i<2;i++){
      const n=base+i+y*3;index.push(n,n+3,n+1,n+1,n+3,n+4);
    }
  }
  const g=new THREE.BufferGeometry();g.setIndex(index);
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  g.computeVertexNormals();return g;
}
// The small blooms become five lobes at a distance. Preserve their diameter,
// tint and shadowed centres so a change of detail does not change the flower bed.
function distantPetals(){
  const p=[0,-.34,0],col=[.44,.14,.18],idx=[];
  for(let i=0;i<10;i++){
    const a=i*TAU/10,r=i%2?.66:.84;
    p.push(r*Math.sin(a),i%2?.09:.33,r*Math.cos(a));
    col.push(1.38,1.47,1.21);
    idx.push(0,i+1,(i+1)%10+1);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  g.setIndex(idx);g.computeVertexNormals();
  return g;
}
const flower=petals();
const flowerMat=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.74,emissive:0x3d0d1b});
// A rosette of folded leaves, with a darker base and a ridge catching moonlight.
export function rosette(count){
  const pos=[],color=[],index=[];
  for(let j=0;j<count;j++){
    const a=j*2.39996,u=j/count,ca=Math.cos(a),sa=Math.sin(a),idx=pos.length/3;
    const len=1.39-u*.71,h=.34+u*1.07,y=u*.51-.72;
    const w=.29+.09*Math.sin(j*3.4);
    for(const [d,x,v,b] of [[0,0,0,.13],[.56,-w,.59,.68],[.54,0,.78,1],[.56,w,.59,.59],[1,0,1,1.45]]){
      pos.push(ca*len*d-sa*x,y+h*v,sa*len*d+ca*x);
      color.push(b*(.69+.49*u),b*(.64+.48*u),b*.79);
    }
    for(const n of [0,1,2,0,2,3,2,1,4,2,4,3])index.push(idx+n);
  }
  const g=new THREE.BufferGeometry();g.setIndex(index);
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(color,3));
  g.computeVertexNormals();return g;
}
const leafMat=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.63});
const shrub=rosette(22);
function flowerBed(c,root,k,paths,rng){
  const blossoms=[],leaves=[];
  for(const [points,tone] of paths){
    const curve=new THREE.CatmullRomCurve3(points);
    const length=curve.getLength(),count=Math.floor(length*3);
    const edging=new THREE.TubeGeometry(curve,count,.68,9);
    k.add(edging,0x164535,0,-.16,0,[1,.9,1]);
    for(let i=0;i<count;i++){
      const p=curve.getPointAt(i/count);
      const d=curve.getTangentAt(i/count),lateral=V(-d.z,0,d.x);
      for(const side of [-1,1]){
        const b=p.clone().addScaledVector(lateral,side*(.36+rng()*.42));
        leaves.push([mat4(b.x,.36,b.z,rng()*TAU,V(.39,.36+rng()*.22,.43)),rng()<.55?0x348747:0x1d6952]);
        if(i%7===0) k.light(b.x,.76,b.z,.062);
      }
      for(let j=0;j<4;j++){
        const s=(rng()-.5)*1.54,b=p.clone().addScaledVector(lateral,s);
        const r=.17+rng()*.124;
        blossoms.push([mat4(b.x+rng()*.24,.72+rng()*.21-s*s*.38,b.z+rng()*.24,rng()*TAU,r,rng()-.5,rng()-.5),
          rng()<.64?tone:jewel[Math.floor(rng()*5)]]);
      }
      if(i%32===0){
        const q=local(root,p.x,1.47,p.z);
        k.disk(gold,p.x,.86,p.z,.057,1.22,1);k.disk(gold,p.x,1.19,p.z,.22,.09,1);
        k.add(ball,0xffbc50,p.x,1.47,p.z,[.19,.3,.19],2);
        k.disk(gold,p.x,1.79,p.z,.22,.09,1);
        c.lighting.lamp(q.x,q.y,q.z,4.2);
      }
    }
  }
  for(const [list,g,m] of [[blossoms,flower,flowerMat],[leaves,shrub,leafMat]]){
    const obj=new THREE.InstancedMesh(g,m,list.length);
    list.forEach(([matrix,col],i)=>{obj.setMatrixAt(i,matrix);obj.setColorAt(i,new THREE.Color(col));});
    obj.receiveShadow=true;root.add(obj);
  }
}

export class FestivalGardens{
  constructor(c){
    this.ctx=c;this.rng=mulberry32(73839);this.trips=[];
    this.bedLevels=new Map([[flower,distantPetals()],[shrub,rosette(6)]]);
    for(let i=0;i<8;i++){
      const a=(i+.5)*TAU/8;
      const o=group(c.scene,0,0,0,a),k=new Kit(c.fair.mats);
      o.name='锦绣花径';
      const paths=[];
      for(const side of [-1,1]){
        const row=arr=>arr.map(([x,z])=>V(side*x,0,z));
        // Leave the shorter walkways on either side of the red carpet open.
        if((i===0&&side===-1)||(i===7&&side===1))continue;
        const end=i===2?68:i===3||i===4?79:95;
        const arr=[[4,57.8],[10,58.2],[15,61],[17,67]];
        if(end>68)arr.push([17.8,73],[15.2,79]);
        if(end>79)arr.push([14,84],[18,90],[23,91],[24,87],[21.2,86.5]);
        paths.push([row(arr),jewel[(i+(side===1?0:2))%5]]);
      }
      flowerBed(c,o,k,paths,this.rng);k.finish(o);
      c.engine.addCull(o,local(o,0,1,76),30);
    }
    this.market();this.moon();this.picnics();this.trampoline();
  }
  async visit(id){
    const c=this.ctx,trip=this.trips.find(t=>t.id===id);
    if(!trip||c.ceremony.running||c.app.introRunning)return;
    c.ui.togglePanel(false);await c.ui.fade(1,260);
    if(c.secrets.inRealm){c.secrets.inRealm=false;c.secrets.realm.visible=false;}
    c.player.teleport(trip.spawn,trip.yaw);c.player.pitch=trip.pitch;
    c.ui.fade(0,400);
  }
  market(){
    const c=this.ctx,k=new Kit(c.fair.mats);
    const root=group(c.scene,82,0,-32,-1.16);
    root.name='香槟集市';
    c.engine.addCull(root,V(82,2,-32),24);
    const stalls=[
      ['花语工坊',0x427866,'💐','扎一束玫瑰，唤来蝴蝶'],
      ['星光邮局',wine,'💌','拆开一封给你的信'],
      ['云朵气球',0x4867ad,'🎈','放飞彩色气球'],
      ['甜心糖屋',0xe94a72,'🍓','领取糖果礼盒']
    ];
    for(let i=0;i<4;i++){
      const x=(i-1.5)*6.85,z=Math.abs(x)*.22;
      const stall=group(root,x,0,z,-x*.044),[label,tone,icon,act]=stalls[i];
      const center=local(stall,0,0,0),p=local(stall,0,1,2.75);
      const f=new Kit(c.fair.mats);
      c.physics.box(center.x,center.z,2.65,1.27,root.rotation.y+stall.rotation.y,-1,1.1,'shop');
      f.box(tone,0,.54,.42,5.3,1.05,1.72);
      f.box(navy,0,1.81,-1.03,5.16,2.8,.13);
      f.box(pearl,0,1.12,.4,5.6,.16,1.9);
      for(const y of [.16,.91,1.22]) f.box(gold,0,y,1.3,5.38,.074,.11,1);
      for(const s of [-1,1]){
        for(const d of [-1,1]){
          f.disk(gold,s*2.54,1.6,d*1.06,.077,3.2,1);
          f.light(s*2.54,2.67,d*1.06,.18);
        }
        f.box(gold,0,1.87+s*.44,-.8,5.1,.066,.61,1);
      }
      for(let j=0;j<12;j++){
        const xj=(j-5.5)*.515,col=j%2?pearl:tone;
        for(const s of [-1,1])f.add(cube,col,xj,3.45,s*.98,[.516,.126,2.19],0,0,s*.42);
        f.add(ball,col,xj,2.994,1.971,[.263,.24,.075]);
        f.light(xj,2.78,1.94,.056);
      }
      sign(stall,label,4,4.18,.4);
      const bounce=new THREE.PointLight(0xffc876,6,6.5,1.55);
      bounce.position.set(0,2.68,1.94);stall.add(bounce);
      for(let j=-3;j<=3;j++){
        const xj=j*.72;
        f.add(cube,gold,xj,.54,1.32,[.319,.319,.026],1,0,0,Math.PI/4);
        f.add(cube,tone,xj,.54,1.34,[.253,.253,.026],0,0,0,Math.PI/4);
        f.light(xj,.54,1.37,.052);
      }
      for(let j=0;j<5;j++){
        const xj=(j-2)*1.01;
        for(const y of [1.44,2.04,2.5]){
          f.disk(jewel[j],xj,y,-.71,.22,.32);
          f.disk(gold,xj,y+.18,-.71,.23,.046,1);
        }
        if(i===0){
          f.disk(pearl,xj,1.42,.57,.32,.44);
          for(let r=0;r<5;r++)f.add(roseGeometry(1),jewel[j],xj+.21*Math.sin(r*2.4),1.7+.135*(r%3),.6+.21*Math.cos(r*2.4),.254,0,j,0,.26);
        }else if(i===1){
          f.box(pearl,xj,1.37,.65,.71,.34,.52);
          f.box(wine,xj,1.55,.65,.15,.035,.53);f.light(xj,1.55,.65,.08);
          f.add(cube,jewel[j],xj,1.79,.16,[.63,.45,.08],0,.16,-.28);
          for(const s of [-1,1])f.add(cord(V(xj,1.78,.238),V(xj+.304*s,2.008,.16-.053*s),.011),pearl,0,0,0);
          f.add(ball,wine,xj,1.78,.23,.083);
        }else if(i===2){
          for(let h=0;h<2;h++){
            const a=V(xj,1.21,.76),b=V(xj+.33*h,1.76+.59*h+.077*Math.sin(j),.83-.4*h);
            f.add(cord(a,b,.012),pearl,0,0,0);
            f.add(balloonGeometry(),jewel[(j+h)%5],b.x,b.y,b.z,.37,1);
          }
        }else{
          f.disk(pearl,xj,1.22,.66,.391,.055);
          for(let h=0;h<=3;h++){
            f.disk(jewel[(j+h)%5],xj,1.33+h*.18,.66,.279,.171);
            f.disk(pearl,xj,1.34+h*.18,.66,.288,.047);
          }
          f.add(ball,wine,xj,2.02,.66,.14);
        }
      }
      f.finish(stall);
      c.lighting.lamp(p.x,2.82,p.z,7);
      c.interact.add({pos:p,radius:3.35,icon,label:act,action:()=>{
        if(i===0){
          if(!calm(c))c.play.butterflySwarm(p,1);
          c.play.give('roseBouquet',true);c.ui.toast('💐 永恒玫瑰花束已放入珍藏展厅');
        }else if(i===1){
          c.ui.showMessage('写给'+c.config.data.name,'愿你永远有勇气许下心愿，也有闲暇数一数今晚的星星。\n\n沿红毯走回城门，向西寻找那一弯落在花丛里的月亮。那里还藏着一份礼物。');
        }else if(i===2){this.flight=0;this.balloons.visible=true;}
        else{c.play.give('macaronBox',true);c.ui.toast('🍓 收到了手作马卡龙！');}
        c.progress.activity('stall_'+i);c.audio.sfx('gift');
        if(!calm(c)&&i!==1)c.confetti.burst(p,85,{speed:3,up:4});
      }});
      if(i===1)this.trips.push({id:'market',title:'💌 生日集市',spawn:local(stall,0,0,5.73),yaw:root.rotation.y+stall.rotation.y,pitch:.12});
    }
    for(const x of [-14,0,14]){
      k.disk(gold,x,3,9,.09,6,1);k.light(x,6,9,.24);
      if(x!==14)bunting(k,V(x,6,9),V(x+14,6,9),1.67);
    }
    for(let i=-7;i<=7;i++){
      k.box(i%2?0xb97c71:0xc69078,i*1.76,.074,5.77,1.74,.168,4.5);
      for(const z of [3.66,7.88])k.box(gold,i*1.76,.168,z,1.7,.028,.063,1);
    }
    k.finish(root);
    this.balloons=group(root,3.4,0,4);this.balloons.visible=false;
    const b=new Kit(c.fair.mats);
    for(let i=0;i<33;i++){
      const x=this.rng()*6-3,y=this.rng()*8+3,z=this.rng()*3;
      b.add(balloonGeometry(),jewel[i%5],x,y,z,.55,1);
      b.disk(pearl,x,y-.89,z,.011,1.72);
    }
    b.finish(this.balloons);
  }

  moon(){
    const c=this.ctx,root=group(c.scene,-41,0,152,1.36),k=new Kit(c.fair.mats);
    root.name='月牙花园';c.engine.addCull(root,V(-41,4,152),20);
    const shape=new THREE.Shape();
    shape.moveTo(2.65,4.48);
    shape.bezierCurveTo(-6.8,6.06,-7.21,-7.64,3.16,-4.12);
    shape.bezierCurveTo(-3.69,-3.72,-3.66,3.14,2.65,4.48);
    const moon=new THREE.ExtrudeGeometry(shape,{depth:.48,bevelSize:.21,bevelThickness:.23,bevelSegments:4,curveSegments:46});
    k.add(moon,gold,0,5.06,-.42,1,1);
    const opal=new THREE.Mesh(moon,new THREE.MeshPhysicalMaterial({color:0xffd475,emissive:0xff9f35,
      emissiveIntensity:.68,roughness:.24,metalness:.39,clearcoat:.8}));
    opal.position.set(0,5.06,-.28);opal.scale.setScalar(.958);root.add(opal);
    const bounce=new THREE.PointLight(0xffaf52,39,12,1.61);bounce.position.set(-.6,3.66,3.3);root.add(bounce);
    for(let j=0;j<=29;j++){
      const a=(j/29-.5)*Math.PI*1.11;
      k.add(ball,pearl,1.18-4.77*Math.cos(a),5.29+4.02*Math.sin(a),.55,.061,1);
    }
    for(const [x,y,h] of [[.48,9.33,6.8],[1.46,9.24,5.15],[2.31,9.34,7.79]]){
      k.disk(gold,x,(y+h)/2,.52,.016,y-h,1);
      k.add(new THREE.OctahedronGeometry(1,0),pearl,x,h,.52,[.26,.58,.26],2);
      k.add(new THREE.OctahedronGeometry(1,0),pearl,x,h,.52,[.44,.18,.17],2);
    }
    k.disk(navy,0,.13,0,6.39,.26);
    for(const r of [5.7,6.19])k.ring(gold,0,.21,0,r);
    const arch=new THREE.CatmullRomCurve3(Array.from({length:42},(_,j)=>V(6.2*Math.cos(j*Math.PI/41),.17+10.33*Math.sin(j*Math.PI/41),-.78)));
    for(const d of [0,.25])k.add(new THREE.TubeGeometry(arch,64,.082,7),gold,0,0,d,1,1);
    for(let i=0;i<=72;i++){
      const p=arch.getPointAt(i/72);
      k.add(roseGeometry(1),jewel[i%4],p.x,p.y,-.56,.31,0,i,.8,.51);
      k.light(p.x,p.y,-.16,.082);
    }
    for(let i=0;i<110;i++){
      const a=i*2.4,r=5+this.rng()*5;
      k.light(Math.sin(a)*r,.31+this.rng()**2*9,Math.cos(a)*r,.043+this.rng()*.04);
    }
    const paths=[-1,1].map(s=>[[2,-7],[7,-5],[9,0],[8.5,5],[5,8],[3.6,6],[5,5]].map(([x,z])=>V(s*x,0,z)));
    flowerBed(c,root,k,paths.map(points=>[points,blush]),this.rng);k.finish(root);
    const surprise=giftBox(1.26,1.22,1.26,0xffae16,0xb51b38);
    surprise.position.set(1.14,.28,1.1);root.add(surprise);
    this.lid=surprise.userData.lid;
    this.lidStart=this.lid.position.y;
    c.physics.surface((x,z)=>Math.hypot(x+41,z-152)<6.4?.26:null,[-47.4,145.6,-34.6,158.4]);
    c.lighting.lamp(-41,5,152,14,0xffb556);
    const p=local(root,1.12,1,2);
    c.interact.add({pos:p,radius:4.8,label:'打开新月下的金色礼物',icon:'🌙',action:()=>{
      c.ui.showMessage(c.config.data.name+'，生日快乐','今夜，整座梦幻王国因你而璀璨。\n星河、鲜花、烟火、音乐与所有浪漫，都为你一人盛开。\n\n愿这一弯月亮，照亮你去往下一个愿望的路。');
      c.progress.activity('moonGift');c.play.give('moonCharm',true);this.giftTime=0;
      if(!calm(c)){c.ambientShow.celebrate();c.lanterns.release(p,22,6,{stagger:3.8});}
      c.audio.sfx('magic');
    }});
    this.trips.push({id:'moon',title:'🌙 月牙花园',yaw:root.rotation.y,spawn:local(root,0,.3,6),pitch:.39});
  }

  picnics(){
    const c=this.ctx;
    for(const [x,z] of [[-29,102],[29,102],[-84,36],[-80,-34],[36,-66],[-36,-66]]){
      const yaw=Math.atan2(x,z),o=group(c.scene,x,0,z,yaw),k=new Kit(c.fair.mats);
      o.name='暮色野餐';c.engine.addCull(o,V(x,2,z),10);
      k.box(wine,0,.077,0,6.1,.145,5.14);
      for(let i=-6;i<=6;i++)k.box(i%2?0xd24c61:0xe9867c,.43*i,.159,0,.39,.026,4.56);
      for(const s of [-1,1]){
        k.box(gold,s*2.88,.17,0,.059,.018,4.91,1);
        k.box(gold,0,.17,s*2.42,5.81,.018,.059,1);
        for(let j=-1;j<=1;j++)k.add(ball,j===0?pearl:blush,1.44*j,.341,s*1.67,[.69,.22,.49],0,j*.15);
      }
      k.box(0xbe7540,0,.43,0,3.69,.42,1.38);
      k.box(pearl,0,.688,0,3.74,.112,1.42);
      for(let j=-2;j<=2;j++){
        const x=j*.72;
        k.disk(gold,x,.78,0,.31,.055,1);
        k.disk(pearl,x,.96,0,j%2?.245:.18,.329);
        if(j%2) k.add(ball,blush,x,1.17,0,.11);
        else k.add(new THREE.TorusGeometry(.124,.027,5,12),gold,x+.17,.97,0,1,1);
      }
      for(const s of [-1,1]){
        k.disk(gold,s*2.56,.76,0,.063,1.32,1);k.add(ball,0xffbc61,s*2.56,1.44,0,[.24,.35,.24],2);
      }
      k.finish(o);c.lighting.lamp(x,1.44,z,7);
      const p=local(o,0,.45,1.66);
      c.interact.add({pos:p,radius:3.6,label:'坐上软垫，看看远处的烟花',icon:'🍰',action:()=>{
        c.player.sit(p,yaw);c.player.pitch=.25;
      }});
      if(x===-29)this.trips.push({id:'rug',title:'🍰 星空野餐',yaw,spawn:local(o,0,0,4.28),pitch:-.15});
    }
  }
  trampoline(){
    const c=this.ctx,o=group(c.scene,53,0,31),k=new Kit(c.fair.mats);
    k.disk(navy,0,.146,0,3.12,.266);
    for(const r of [1.1,2.72,3.03])k.ring(r===2.72?aqua:gold,0,.287,0,r,2);
    for(let i=0;i<32;i++){
      const a=i/32*TAU;
      k.add(ball,i%2?aqua:blush,3.11*Math.cos(a),.26,3.11*Math.sin(a),[.29,.16,.29]);
    }
    k.finish(o);c.lighting.pool(53,31,6,[69,138,221]);
    c.physics.surface((x,z)=>Math.hypot(x-53,z-31)<3.25?.28:null,[49.75,27.75,56.25,34.25]);
    c.interact.add({pos:V(53,.65,31),radius:4.4,label:'跳上星光蹦床',icon:'🌟',action:()=>{
      if(!c.player.onGround)return;
      c.player.vel.y=calm(c)?7:15;c.player.onGround=false;c.audio.sfx('jump');c.progress.activity('jumpStar');
      if(!calm(c))c.confetti.burst(V(53,1,31),93,{speed:4,up:8});
    }});
    this.trips.push({id:'jump',title:'🌟 星光蹦床',yaw:1.04,spawn:V(55.8,0,32.6),pitch:-.32});
  }
  update(dt){
    if(this.giftTime!=null){
      this.giftTime+=dt;
      const a=Math.min(1,this.giftTime*2,Math.max(0,(6-this.giftTime)*2));
      this.lid.position.y=this.lidStart+a*.82;
      this.lid.rotation.x=a*-.87;
      if(!a)this.giftTime=null;
    }
    if(!this.balloons.visible)return;
    this.flight+=dt;
    this.balloons.position.set(3.4+Math.sin(this.flight*.74)*1.47,this.flight*2.35,4+this.flight*.46);
    this.balloons.visible=this.flight<23;
  }
}
