// Shared indexed sculpture builder. Pack finish with the vertex colours so
// porcelain, gilding and luminous enamel can coexist in a single instanced draw.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TAU } from '../utils/util.js';
import { mat4,instanced } from './props.js';

export const v=(...a)=>new T.Vector3(...a);
export const brass=0xf9b447, ivory=0xffefd8, lapis=0x19265e, ruby=0xc12157;
const bead=new T.SphereGeometry(1,14,10);
const pearl=new T.SphereGeometry(1,8,5);
const jewel=new T.OctahedronGeometry(1);
export const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.28,metalness:.08});
paint.onBeforeCompile=sh=>{
  sh.vertexShader='attribute vec2 finish; varying vec2 vFinish;\n'+sh.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\nvFinish=finish;');
  sh.fragmentShader='varying vec2 vFinish;\n'+sh.fragmentShader
    .replace('#include <metalnessmap_fragment>','float metalnessFactor=.035+.83*vFinish.x;')
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=.345-.129*vFinish.x;')
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      float edge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      totalEmissiveRadiance+=diffuseColor.rgb*(vFinish.y+.055+vFinish.x*.125+edge*edge*.27);`);
};
paint.customProgramCacheKey=()=> 'regalia-10';
export class Craft{
  parts=[];
  add(geo,col,x=0,y=0,z=0,s=1,metal=0,light=0,yaw=0,roll=0){
    const g=geo.clone();
    g.applyMatrix4(mat4(x,y,z,yaw,Array.isArray(s)?v(...s):s,0,roll));
    if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i));
    g.deleteAttribute('uv');
    const n=g.attributes.position.count;
    const c=new T.Color(col),colors=new Float32Array(n*3),finish=new Float32Array(n*2);
    for(let i=0;i<n;i++){c.toArray(colors,3*i);finish[2*i]=metal;finish[2*i+1]=light;}
    g.setAttribute('color',new T.BufferAttribute(colors,3));
    g.setAttribute('finish',new T.BufferAttribute(finish,2));
    this.parts.push(g);return g;
  }
  oval(...a){return this.add(bead,...a);}
  dot(...a){return this.add(pearl,...a);}
  gem(...a){return this.add(jewel,...a);}
  // Profile in (radius, height).
  turn(points,col,metal=0,light=0,segments=32,x=0,z=0){
    return this.add(new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),segments),col,x,0,z,1,metal,light);
  }
  ring(r,y,w,col=brass,metal=1,light=0,n=44,x=0,z=0){
    return this.add(new T.TorusGeometry(r,w,6,n).rotateX(Math.PI/2),col,x,y,z,1,metal,light);
  }
  wire(path,r,col=brass,metal=1,light=0,segments=18,sides=5){
    const curve=new T.CatmullRomCurve3(path.map(p=>p.isVector3?p:v(...p)));
    return this.add(new T.TubeGeometry(curve,segments,r,sides),col,0,0,0,1,metal,light);
  }
  // Loft a sequence of elliptical sections, bending each section with the spine.
  loft(rows,col,metal=0,n=16,steps=24){
    const spine=new T.CatmullRomCurve3(rows.map(([x,y,z])=>v(x,y,z)),false,'catmullrom',.44);
    const section=new T.CatmullRomCurve3(rows.map(([,,,a,b])=>v(a,b,0)),false,'catmullrom',.44);
    const pos=[],idx=[];
    for(let j=0;j<=steps;j++){
      const u=j/steps,p=spine.getPoint(u),d=spine.getTangent(u),rad=section.getPoint(u);
      const axis=v(-d.y,d.x,0).normalize(),side=d.clone().cross(axis);
      for(let i=0;i<n;i++){
        const a=i*TAU/n;
        const q=p.clone().addScaledVector(axis,Math.cos(a)*rad.x).addScaledVector(side,Math.sin(a)*rad.y);
        pos.push(q.x,q.y,q.z);
        const h=j*n+i,k=j*n+(i+1)%n;
        if(j<steps)idx.push(h,k,h+n,k,k+n,h+n);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
    return this.add(g,col,0,0,0,1,metal);
  }
  done(){return mergeGeometries(this.parts);}
}
export function sculpture(geometry,placements,cast=false){
  const m=placements?instanced(geometry,paint,placements):new T.Mesh(geometry,paint);
  m.castShadow=cast;m.receiveShadow=true;m.userData.baked=true;
  return m;
}

// A mute swan in porcelain and gold leaf. +X is forward. Both the large
// heralds and the miniature carousel birds are cast from this same design.
export function porcelainSwan(fine=true){
  const k=new Craft(),q=fine?1:.5;
  k.loft([[-1.8,.73,0,.01,.01],[-1.28,.49,0,.22,.31],[-.76,.43,0,.398,.538],
    [0,.49,0,.49,.61],[.54,.54,0,.449,.533],[.85,.67,0,.33,.395],[.9,.79,0,.22,.26],
    [.79,1.08,0,.157,.188],[.599,1.46,0,.121,.14],[.57,1.76,0,.115,.125],
    [.704,2.048,0,.126,.119],[.898,2.152,0,.157,.134],[1.054,2.12,0,.171,.142],
    [1.188,2.066,0,.10,.104],[1.217,2.05,0,.019,.019]],0xfff5f2,0,24*q,68*q);
  k.loft([[1.11,2.11,0,.027,.065],[1.204,2.061,0,.093,.102],[1.34,1.942,0,.061,.076],[1.463,1.868,0,.036,.055],[1.48,1.857,0,.004,.006]],0xff922a,.64,12,12);
  k.oval(0x191722,1.20,2.066,0,[.081,.084,.106],.4,0,0,-.43);
  k.dot(0x172036,1.46,1.866,0,[.044,.03,.054],.48);
  for(const s of [-1,1]){
    k.oval(lapis,1.124,2.111,.10*s,[.099,.044,.029],.32,0,0,-.39);
    k.dot(brass,1.056,2.146,.134*s,[.046,.046,.013],1);
    k.dot(0x0f0c22,1.056,2.146,.142*s,[.035,.035,.017],.2);
    k.dot(0xffffff,1.068,2.158,.158*s,.009,0,2);
    k.wire([[.884,1.16,0],[.86,1.198,s*.134],[.743,1.202,s*.162],[.59,1.245,0]],.024,brass,1,.25,14);
    // Individually curved primaries and coverts with recessed shaded roots.
    for(let row=0;row<(fine?3:2);row++){
      const count=(fine?13:9)-row*2, lengths=[1,.78,.56];
      for(let i=0;i<count;i++){
        const t=i/(count-1),w=.169+row*.006,layer=lengths[row];
        const x=.49-.81*t-.07*row,y=.62-.092*row,z=s*(.34+.112*row+.04*t);
        const dx=-layer*(.57+t*1.09),dy=layer*(.68+Math.sin(t*3.53)*.62-.57*t);
        const p=(u,r)=>[x+u*dx-u*(1-u)*.37,y+dy*u+u*u*.22-.084*Math.sin(u*Math.PI),
          z+s*(u*.186+.078*Math.sin(u*Math.PI)),w*r,.078*r];
        const n=fine?8:6,steps=fine?10:6;
        const feather=k.loft([p(0,.07),p(.21,.87),p(.56,1),p(.87,.7),p(1,.035)],ivory,0,n,steps);
        const {color,finish}=feather.attributes;
        for(let j=0;j<=steps;j++){
          const f=j/steps,m= row===1&&j>steps-2 || row===0&&i%4===1&&j===steps-1;
          const tint=new T.Color(m?brass:0xafa5de).lerp(new T.Color(0xfff7e2),m?.01:Math.min(1,f*1.25+.09*row));
          for(let h=0;h<n;h++){
            const o=j*n+h;
            color.setXYZ(o,tint.r,tint.g,tint.b);
            if(m)finish.setXY(o,.94,.28);
            else finish.setXY(o,.145,.039+f*.24);
          }
        }
        if(fine&&row!==1){
          const path=[.22,.46,.65,.85,.96].map(u=>{const a=p(u,.5);return v(a[0],a[1],a[2]+s*.065*(1-u*u));});
          k.wire(path,.009,brass,1,.22,8,4);
        }
      }
    }
    for(let j=0;j<11;j++){
      const f=j/10;
      if(fine)k.dot(0xffdb92,-1.22+f*1.9,.32+.13*f*f,s*(.56-.34*(f-.53)**2*3.1),.026,0,.95);
    }
  }
  k.gem(0x159fab,.94,1.118,0,[.067,.124,.081],.45,.63);
  for(const s of [-1,1]){
    k.wire([[1.072,.845,s*.043],[.987,.78,s*.29],[.62,.554,s*.541],[.03,.312,s*.63],[-.74,.378,s*.553],[-1.33,.61,s*.293]],.021,brass,1,.39,18);
    k.gem(brass,.743,.61,s*.489,[.142,.117,.049],.86,.36,s*.49);
    k.gem(0xec3464,.772,.61,s*.531,[.088,.083,.03],.35,.64,s*.49);
  }
  k.ring(.123,2.27,.021,brass,1,.24,22,.923);
  for(let j=0;j<7;j++){
    const a=j*TAU/7,x=.923+.14*Math.cos(a),z=.14*Math.sin(a);
    k.gem(brass,x,2.331,z,[.056,.113,.056],1,.47);
    k.dot(0xffcc77,x,2.44,z,.025,0,1.75);
  }
  return k.done();
}
