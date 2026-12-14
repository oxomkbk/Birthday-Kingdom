// Long racemes of golden rain, draped over the palace lawns. Each spray
// has its own taper and wind phase but all the pendants share one mesh.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Sprays, limb, stars } from './Botanical.js';
import { Frond,plants } from './Understory.js';
import { cherryBark } from './Wildflowers.js';
import { mat4,instanced } from './props.js';
import { TAU,mulberry32 } from '../utils/util.js';
import { hillHeight } from './zones.js';
import { v } from './Regalia.js';

function cascade(){
  const k=new Frond(),rng=mulberry32(184);
  let last=v();
  for(let j=0;j<29;j++){
    const t=(j+1)/29,a=j*2.4,r=.31*(1-t*.69);
    const next=v(.14*Math.sin(t*5),-t*2.66,t*.41);
    k.twig(last,next,.021*(1-.61*t),0x456035);
    if(j<14||j%3===0) k.leaf(next,a,.54-t*.22,.076,.11-.68*t,.071,0x79bb79,.65+t*.33);
    for(let u=0;u<3;u++){
      const b=a+u*2.1;
      k.leaf(next,b,r*(.49+rng()*.51),r*.274,-.182,.062,[0xffb222,0xffda66,0xffedab][j%3],.81+t*.45,true);
    }
    last=next;
  }
  return k.done();
}
function bowerTree(c){
  const rng=mulberry32(1112),wood=[],tip=v(.74,5.76,-.21),twigs=[],lights=[];
  const crown=new Sprays(c.botanical.plantMaterial);
  limb(wood,v(0,-.27,0),tip,v(-1.79,.13,.557),.84,.39);
  for(let j=0;j<12;j++){
    const a=j*2.4,x=Math.cos(a),z=Math.sin(a);
    limb(wood,v(-.16,.68,0),v(x*2.34,-.106,z*2.34),v(x*.013,-.382,z*.061),.37,.063);
    const height=5.68+j*.351,d=5.45-j*.172;
    const fork=v(.102,2.39+.248*j,0),b=v(x*d*.7,height-.2,z*d*.7);
    limb(wood,fork,b,v(x*1.18,.87,z*.44),.35-j*.014,.129);
    for(const dir of [-1,1]){
      const yaw=a+dir*.296;
      const q=v(d*Math.cos(yaw),height+rng()*1.213,d*Math.sin(yaw));
      limb(wood,b,q,v(.052,.64,.14),.153,.031);
      for(let i=0;i<4;i++){
        const t=i/3,m=b.clone().lerp(q,t);
        m.y+=t*(1-t)*1.28;
        const s=.716+rng()*.87;
        twigs.push(mat4(m.x,m.y+.014,m.z,yaw+rng()*TAU,s,.079,-.06));
        if(i%2===0){
          crown.add(7,m.x,m.y+.323,m.z,4.186,3.45,yaw+1.55,-.35-rng(),rng()*.39-.166,.87+rng()*.46,.63);
          crown.add(7,m.x,m.y-.066,m.z,3.59,2.26,a,-.41,rng()*.41,.87,.62);
          crown.add(2,m.x,m.y-.681,m.z,2.06,1.65,yaw+.91,-.36,.04,1.32,.87);
        }
        if(i===1)lights.push([m.x,m.y-1.66,m.z,.748,0xffbe38,-rng()*5]);
      }
    }
  }
  const trunk=new T.Mesh(mergeGeometries(wood),cherryBark());trunk.receiveShadow=true;trunk.userData.baked=true;
  const group=new T.Group();group.name='金链花树';group.add(trunk);
  crown.finish(group);stars(group,lights,c.botanical.clock);
  const detail=instanced(cascade(),plants(c,true),twigs);
  detail.name='垂金花串';group.add(detail);
  return group;
}
function oat(){
  const k=new Frond();
  for(let j=0;j<5;j++){
    const a=j*TAU/5,x=Math.sin(a),z=Math.cos(a),h=.52+j*.055;
    k.leaf(v(),a,.31,.034,.17,.11,0x76b54e,.72);
    k.leaf(v(),a+1,.271,.021,.48,.092,0x80b466,.64);
    const b=v(x*.21,h*.79,z*.21);
    k.twig(v(),b,.009,0x8ea750);
    k.twig(b,v(x*.37,h,z*.37),.006,0xf8d29a);
    for(let i=0;i<9;i++){
      const d=.21+.16*i/9;
      k.leaf(v(x*d,h*(.79+.21*i/9),z*d),a+(i%2?1:-1)*.67,.072,.019,.059,.007,0xffdf91,1.01);
    }
  }
  return k.done();
}
export class MoonGarden{
  constructor(c){
    this.c=c;this.trees=[];this.drifts=[];
    const tree=bowerTree(c),r=mulberry32(3728),plantsNear=plants(c),seed=oat();
    const beds=new Sprays(c.botanical.plantMaterial),glints=[];
    // Clusters leave a cross-shaped aisle to each belvedere.
    const gardens=[];
    for(const s of [-1,1]){
      for(const [x,z,size] of [[73,-119,.81],[41,-124,.73],[31,-161,1.16],[85,-156,1.36],[84,64,1.12],[121,-67,.9],[172,-94,1.15],[71,174,1.085]]){
        const X=x*s,h=hillHeight(X,z);
        const root=tree.clone();root.position.set(X,h,z);root.scale.setScalar(size);
        root.rotation.y=r()*TAU;c.scene.add(root);
        this.trees.push({root,bunch:root.getObjectByName('垂金花串')});
        c.physics.circle(X,z,.92*size,h-1,h+5,'laburnum');
        c.lighting.lamp(X,h+2.37,z,5.3,0xffb444);
        gardens.push([X,z,2.86,3.23]);
      }
      gardens.push([53*s,-117,9.86,2.54],[63*s,-88,11.69,2.48],[66*s,30,9.65,2.16],[79*s,41,5.88,1.37]);
    }
    for(const [x,z,rad,thick] of gardens){
      const loc=[];
      for(let i=0;i<214;i++){
        const a=r()*TAU,hue=Math.sin(a*4+x);
        if(Math.abs(Math.sin(a*2))<.28&&rad>4)continue;
        const d=rad+1.32*Math.sin(a*5+x)+(r()-.31)*thick;
        const X=x+Math.sin(a)*d,Z=z+Math.cos(a)*d,H=hillHeight(X,Z);
        if(Math.hypot(Math.abs(X)-53,Z+117)<8.46||Math.hypot(Math.abs(X)-63,Z+88)<9.75||
           Math.hypot(X,Z)<58||Math.hypot(Math.abs(X)-69,Z-30.5)<5.1||Z< -131&&Z> -147)continue;
        if(i%2)loc.push(mat4(X,H-.041,Z,r()*TAU,.49+r()*.68));
        if(i%5!==0){
          const w=1.07+r()*.952;
          beds.add(hue>.46?0:hue<-.44?1:i%4?3:2,X,H+w*.185,Z,w,w*.57,a,-.4+r()*.48,r()*.2,.98+r()*.24,.71);
        }
        if(i%9===0)glints.push([X,H+.31+r()*.966,Z,.377,0xffcc69,-r()*20]);
      }
      const m=instanced(seed,plantsNear,loc);m.name='金穗草';c.scene.add(m);this.drifts.push(m);
    }
    const flowers=new T.Group();flowers.name='琉璃花径';c.scene.add(flowers);beds.finish(flowers);stars(flowers,glints,c.botanical.clock);
    // The star trees are old and knotted. Grow a low collar of ferns and flowers
    // over the exposed joins between the main trunk and the buttress roots.
    const roots=new Sprays(c.botanical.plantMaterial);
    for(let j=0;j<380;j++){
      const a=r()*TAU,h=r(),d=2.87+Math.sin(a*7)*.27+1.98*(1-h);
      const X=Math.sin(a)*d-.58*h,Z=Math.cos(a)*d+.27*h;
      roots.add(7,X,.79+h*.99,Z,1.83,1.48,a,-.61,r()*.46,1.16,.51);
      if(j%3===0)roots.add(j%2?0:3,X,1.3+h*1.24,Z,1.03,.95,a+.13,-.53,.15,1.26,.87);
    }
    const under=new T.Group();roots.finish(under);
    for(const {root} of c.wishingTrees.twins)root.add(under.clone());
  }
  update(){
    const eye=this.c.camera.position,fine=this.c.photoMode.active||this.c.quality.detail>=1;
    for(const {root,bunch} of this.trees){
      const d=root.position.distanceToSquared(eye);
      root.visible=d<(fine?173:115)**2;
      bunch.visible=d<(fine?43:26)**2;
    }
    for(const m of this.drifts)m.visible=eye.distanceToSquared(m.boundingSphere.center)<(35+m.boundingSphere.radius)**2;
  }
}
