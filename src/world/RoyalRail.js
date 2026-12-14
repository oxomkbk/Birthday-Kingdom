// Train stations and the viaduct share cast-iron tracery and a glazed roof.
// All bridge work is sampled from the actual railway frames including its ramps.
import * as THREE from 'three';
import { Kit } from './LawnParty.js';
import { stars } from './Botanical.js';
import { TAU } from '../utils/util.js';
const V=(...v)=>new THREE.Vector3(...v);
const gold=0xe2a650, pearl=0xffdfad, cream=0xebc8af, ink=0x123650, aqua=0x69eeff;
const gem=new THREE.OctahedronGeometry(1);
function pipe(k,p,r,col,kind=1,n=14){
  k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p),n,r,5),col,0,0,0,1,kind);
}

function turret(k,x,y,z,s,lamps){
  const lantern=new THREE.CylinderGeometry(1.12,1.06,2.17,8);
  k.add(lantern,0xffbc72,x,y+s*1.19,z,s,2);
  for(const [h,r] of [[.18,1.33],[2.22,1.31],[2.52,1.45]]){
    k.disk(ink,x,y+s*h,z,r*s,.22*s);
    k.ring(gold,x,y+s*(h+.094),z,r*s);
  }
  const profile=[[1.75,2.58],[1.45,2.9],[1.18,3.17],[.54,4.3],[.4,4.96],[.056,6.3]];
  const roof=new THREE.LatheGeometry(profile.map(([r,h])=>new THREE.Vector2(r*s,h*s)),16);
  k.add(roof,ink,x,y,z);
  for(let j=0;j<8;j++){
    const a=j/8*TAU,dx=Math.sin(a)*s,dz=Math.cos(a)*s;
    k.disk(gold,x+dx*1.118,y+s*1.25,z+dz*1.118,.073*s,s*2.27,1);
    pipe(k,profile.map(([r,h])=>V(x+dx*r,y+s*h,z+dz*r)),.038*s,pearl,2,7);
  }
  k.add(gem,pearl,x,y+6.52*s,z,[.22*s,.57*s,.22*s],2);
  lamps.push([x,y+s*1.25,z,5*s,0xff9a41,2],[x,y+s*6.6,z,2.1*s,pearl,1]);
}

function platform(c){
  const g=new THREE.Group(),k=new Kit(c.fair.mats),lights=[];
  for(const side of [-1,1]){
    const x=side*2.56;
    // Cast-iron arch braces stop above the boarding line.
    for(const z of [-11,-3.7,3.7,11]){
      k.disk(ink,side*1.6,2.36,z,.181,3.39);
      for(const h of [.87,1.25,3.32,4.05])k.disk(gold,side*1.6,h,z,.233,.14,1);
      for(const sign of [-1,1]){
        const p=[V(side*1.6,2.87,z),V(side*1.6,3.6,z+.36*sign),V(side*1.6,3.98,z+1.2*sign),V(side*1.6,4.1,z+1.89*sign)];
        pipe(k,p,.078,gold,1,9);
      }
    }
    for(const y of [4.12,4.47,5.61])k.box(gold,x,y,0,.16,.14,26.56,1);
    k.box(ink,x,5.04,0,.14,1.03,26.2);
    for(let j=-10;j<=10;j++){
      const z=j*1.22;
      k.box(0xffbc73,x*1.04,5.05,z,.092,.71,1.05,2);
      k.add(gem,ink,x*1.062,5.05,z,[.094,.42,.24]);
      if(j%3===0)lights.push([x*1.084,5.09,z,1.62,0xffcf76,j+12]);
      k.light(x*1.03,4.13,z,.087,cream);
    }
    // Steep vaulted slate roof with a gilt ridge. No additional train colliders.
    const shell=new THREE.BoxGeometry(3.54,.2,26.7).rotateZ(-side*.63);
    k.add(shell,ink,side*1.38,6.55,0);
    for(let j=-8;j<=8;j++){
      const rib=new THREE.BoxGeometry(3.63,.088,.058).rotateZ(-side*.63);
      k.add(rib,gold,side*1.38,6.67,j*1.58,1,1);
    }
    for(const z of [-12.9,12.9])k.box(ink,side*1.25,6.08,z,2.7,1.16,.15);
    for(const d of [-1,1]){
      k.disk(gold,side*1.45,3.56,d*7.32,.034,1.15,1);
      k.add(gem,pearl,side*1.45,3,d*7.32,[.227,.472,.227],2);
      lights.push([side*1.45,3,d*7.32,2.6,0xffad59,1]);
    }
  }
  k.box(gold,0,7.62,0,.27,.26,26.65,1);
  for(const z of [-10.8,10.8])turret(k,0,6.62,z,.81,lights);
  turret(k,0,7.25,0,1.03,lights);
  // Clock is visible from the approaching walkway and from the train.
  for(const s of [-1,1]){
    const x=s*2.86;
    k.add(new THREE.CylinderGeometry(1.77,1.77,.33,32).rotateZ(Math.PI/2),ink,x,6.19,0);
    k.add(new THREE.TorusGeometry(1.61,.117,6,40).rotateY(Math.PI/2),gold,x*1.063,6.19,0,1,1);
    for(let i=0;i<12;i++){
      const a=i*TAU/12;
      k.light(x*1.071,6.19+Math.cos(a)*1.32,Math.sin(a)*1.32,.097,pearl);
    }
    k.add(new THREE.BoxGeometry(.076,1.17,.087).rotateX(.89),pearl,x*1.085,6.55,.44,1,2);
    k.add(new THREE.BoxGeometry(.073,.89,.107).rotateX(-.96),pearl,x*1.085,6.44,-.367,1,2);
  }
  k.finish(g);stars(g,lights,c.botanical.clock);
  return g;
}

function viaduct(c){
  const frames=c.transport.frames,root=new THREE.Group(),k=new Kit(c.fair.mats),lights=[];
  const piers=[];
  for(let i=0;i<frames.length-1;i+=24)if(frames[i].p.y>2.21)piers.push(i);
  for(const side of [-1,1]){
    for(let j=0;j<piers.length;j++){
      const i=piers[j],f=frames[i],b=f.p.clone().addScaledVector(f.side,side*2.09);
      const h=b.y;
      k.disk(ink,b.x,h*.5-.92,b.z,.66,h+1.47);
      for(const y of [.37,h-1.04,h-.5]){
        k.disk(cream,b.x,y,b.z,.914,.42);
        k.ring(gold,b.x,y+.17,b.z,.93);
      }
      if(j===2||j===piers.length-3||j===Math.floor(piers.length*.5)){
        const p=f.p.clone().addScaledVector(f.side,side*3.19);
        k.disk(ink,p.x,h*.5-.92,p.z,1.23,h+2.22);
        k.disk(cream,p.x,h-.19,p.z,1.41,.55);
        turret(k,p.x,h,p.z,1.16,lights);
      }
      if(i+24!==piers[j+1])continue;
      const arch=[],rim=[],swag=[],ledge=[];
      for(let l=0;l<=24;l++){
        const t=l/24,q=frames[i+l],p=q.p.clone().addScaledVector(q.side,side*2.08);
        const height=(p.y-1.17)*Math.sqrt(Math.max(0,1-(t*2-1)**2));
        const a=p.clone().setY(.46+height);
        arch.push(a);rim.push(a.clone().addScaledVector(q.side,side*.307));
        ledge.push(p.clone().setY(p.y-.29));swag.push(p.clone().setY(p.y+1.22+.99*(2*t-1)**2));
        if(l%2===0){
          const u=rim[l];lights.push([u.x,u.y,u.z,1.12,0xffbd63,l]);
          const v=swag[l];lights.push([v.x,v.y,v.z,.78,l%4?aqua:pearl,l]);
          k.disk(gold,p.x,p.y+.52,p.z,.041,1.03,1);
        }
        if(l%3===0&&l>0&&l<24){
          const gap=p.y-a.y;
          k.disk(cream,p.x,p.y-gap/2,p.z,.116,gap,0);
        }
      }
      pipe(k,arch,.354,cream,0,22);pipe(k,rim,.077,pearl,2,22);
      pipe(k,ledge,.14,gold,1,15);pipe(k,swag,.035,gold,1,15);
      k.disk(ink,b.x,b.y+1.14,b.z,.099,2.26);
      k.add(gem,pearl,b.x,b.y+2.37,b.z,[.173,.37,.173],2);
    }
  }
  k.finish(root);stars(root,lights,c.botanical.clock);
  root.name='月光连拱桥';c.transport.group.add(root);
}

export function royalRail(c){
  const station=platform(c);
  for(const st of c.transport.stations){
    const g=station.clone();g.name='星光车站';st.grp.add(g);
    c.engine.addCull(g,st.pos.clone().setY(6.8),16.2);
  }
  viaduct(c);
}
