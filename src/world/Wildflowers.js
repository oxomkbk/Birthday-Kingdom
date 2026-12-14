// Near layer for the wider painted flower fields. Flowers, petals and leaves
// are a single indexed plant. Only cells near the camera submit this layer.
import * as T from 'three';
import { mat4,instanced,windUniform } from './props.js';
import { mulberry32,TAU,canvasTexture } from '../utils/util.js';
import { hillHeight,PATHS,waterSdf } from './zones.js';

export function cherryBark(){
  const r=mulberry32(4481);
  const tex=canvasTexture(1024,512,(g,w,h)=>{
    g.fillStyle='#754541';g.fillRect(0,0,w,h);
    for(let i=0;i<3300;i++){
      const x=r()*w,y=r()*h,len=12+Math.pow(r(),3)*323;
      const offset=r()*24,wide=r()**4*6+.75;
      for(const sign of [0,1]){
        g.strokeStyle=sign?'rgba(250,162,109,.25)':'rgba(30,8,33,.46)';
        g.lineWidth=wide*(sign?.53:1);
        g.beginPath();
        for(let j=0;j<=20;j++){
          const u=x+len*j/20;
          g.lineTo(u,y+sign*wide+offset*Math.sin(u*.021+Math.sin(y*.055))*.17+Math.sin(u*.114+y)*1.17+r());
        }g.stroke();
      }
    }
    for(let i=0;i<2000;i++){
      const x=r()*w,y=r()*h;
      g.fillStyle=r()<.44?'#ffbd814d':'#23142369';
      g.beginPath();g.ellipse(x,y,.55+1.86*r(),2+12*r()**2,r()*.61-.33,0,TAU);g.fill();
    }
  },{aniso:4,repeat:[1,1]});
  return new T.MeshStandardMaterial({map:tex,bumpMap:tex,bumpScale:.086,roughness:.77,emissive:0x180917});
}

function cosmos(){
  const p=[],idx=[],color=[],v=(x,y,z,r,g,b)=>{p.push(x,y,z);color.push(r,g,b);};
  const patch=(a,y,x0,z0,len,w,h,petal)=>{
    const base=p.length/3,s=Math.sin(a),c=Math.cos(a);
    for(const [d,j,l,shade] of [[0,0,0,.14],[.54,-1,.54,.71],[.47,0,.28,.61],[.54,1,.54,.78],[1,-.59,1.1,1.42],[1,.59,1,1.17]]){
      const x=x0+c*d*len-s*j*w,z=z0+s*d*len+c*j*w;
      if(petal)v(x,y+l*h,z,shade,shade*.87,shade*.97);
      else v(x,y+(l+.45*Math.sin(d*3))*h,z,.043*shade,.36*shade,.116*shade);
    }
    for(const j of [0,1,2,0,2,3,1,4,2,2,4,5,2,5,3])idx.push(base+j);
  };
  for(let j=0;j<3;j++){
    const a=j*TAU/3,x=.009*Math.cos(a),z=.009*Math.sin(a);
    v(x,0,z,.018,.104,.033);v(x+.062,.44,z,.14,.39,.081);
    const b=j*2,n=(b+2)%6;
    idx.push(b,n,b+1,b+1,n,n+1);
  }
  for(let i=0;i<6;i++)patch(i*2.4,.029+i*.042,.005+i*.006,0,.224-i*.016,.049,.12,false);
  for(let i=0;i<9;i++)patch(i*TAU/9,.43,.062,0,.125,.036,.046+.041*Math.sin(i*2.44),true);
  const b=p.length/3;
  v(.062,.469,0,1.88,.83,.093);
  for(let i=0;i<8;i++){
    const a=i*TAU/8;v(.062+.043*Math.sin(a),.437,.043*Math.cos(a),1.46,.37,.026);
    idx.push(b,b+i+1,b+(i+1)%8+1);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(color,3));
  g.setIndex(idx);g.computeVertexNormals();return g;
}
export class Wildflowers{
  constructor(c){
    this.c=c;this.cells=[];
    const m=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
    m.onBeforeCompile=sh=>{
      Object.assign(sh.uniforms,c.lighting.uniforms,{breeze:windUniform,limit:this.limit});
      sh.vertexShader='uniform sampler2D festivalMap;uniform float festivalPower,breeze,limit; varying vec3 bounce;\n'+sh.vertexShader
        .replace('#include <color_vertex>',`#include <color_vertex>
          if(color.b<.13)vColor.rgb=color;`)
        .replace('#include <begin_vertex>',`#include <begin_vertex>
          vec3 at=instanceMatrix[3].xyz;
          float h=position.y;
          float dist=length(at-cameraPosition);
          float w=sin(dot(at.xz,vec2(.41,.94))+breeze*1.68);
          transformed.x+=h*h*(w*.33+.1*sin(at.z*5.1+breeze*3.3));
          transformed*=1.-smoothstep(.67*limit,limit,dist);
          vec4 pool=texture2D(festivalMap,at.xz/384.+.5);
          bounce=vColor.rgb*(pool.rgb*.71*festivalPower+.22+h*.31)*(.54+.46*pool.a);`);
      sh.fragmentShader='varying vec3 bounce;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=bounce;');
    };
    m.customProgramCacheKey=()=> 'cosmos-meadows';
    const grid=new Map(),rnd=mulberry32(24681),g=cosmos();
    const hues=[0xff6193,0xffdee1,0xd0b6ff,0xffb239,0xed4e66,0xfffbed];
    this.limit={value:38};
    const add=(x,y,z,size,tone)=>{
      const key=Math.floor(x/15)+Math.floor(z/15)*100;
      if(!grid.has(key))grid.set(key,{loc:[],colors:[]});
      const cell=grid.get(key);
      cell.loc.push(mat4(x,y,z,rnd()*TAU,size,(rnd()-.5)*.6,(rnd()-.5)*.6));
      cell.colors.push(new T.Color(hues[tone]));
    };
    const band=(x,z,r,n,hue)=>{
      for(let j=0;j<n;j++){
        const a=rnd()*TAU,b=Math.sqrt(rnd())*r;
        const X=x+b*Math.cos(a),Z=z+b*Math.sin(a);
        if(Math.hypot(Math.abs(X)-52,Z-96)<12.2||Math.hypot(X,Z)<57.53||waterSdf(X,Z)<1.7)continue;
        add(X,hillHeight(X,Z)-.026,Z,.51+1.12*rnd(),rnd()<.73?hue:5);
      }
    };
    for(const s of [-1,1]){
      for(let i=0;i<6;i++){
        const t=52+12*i,lo=t===64?66:t,hi=t===76?81:t+9;
        for(let j=0;j<120;j++)add(s*(3.62+.78*(rnd()-.5)),.592,lo+rnd()*(hi-lo),.54+.66*rnd(),j%8<4?0:j%6);
      }
      for(let j=0;j<64;j++){
        const a=j*TAU/64+.032*s;
        if(Math.abs(Math.sin(a*4))<.19)continue;
        const r=59+rnd()*5;
        band(r*Math.cos(a),r*Math.sin(a),1.38,21,j%6);
      }
      for(const [[x,z],[X,Z],w] of PATHS){
        const l=Math.hypot(X-x,Z-z),dx=(X-x)/l,dz=(Z-z)/l;
        for(let i=0;i<l-2;i+=2+rnd()*2.9){
          const u=s*(w*.5+2.75+rnd()*1.53);
          const px=x+dx*i+u*dz,pz=z+dz*i-u*dx;
          if(Math.abs(px)<15&&pz>47&&pz<121||Math.hypot(px,pz+262)<56||Math.hypot(px-132,pz-6)<31||
             Math.hypot(px,pz+128)<32||Math.hypot(px+104,pz-100)<26||Math.hypot(px+160,pz-93)<10||
             Math.hypot(px-160,pz+162)<16||Math.hypot(px,pz-172)<11||Math.hypot(px+100,pz+92)<23||Math.hypot(px-100,pz+92)<20)continue;
          band(px,pz,1.55,31,Math.floor(rnd()*5));
        }
      }
      for(let j=0;j<55;j++){
        const a=j*TAU/55;
        if(Math.abs(Math.sin(a))<.32)continue;
        band(s*52+13.33*Math.cos(a),96+13.33*Math.sin(a),1.25,36,j%5<3?0:2);
      }
    }
    for(const tree of c.botanical.groves){
      const {x,z}=tree.position;
      for(let j=0;j<80;j++){
        const r=.86+rnd()*1.92,a=j*2.41,X=x+r*Math.cos(a),Z=z+r*Math.sin(a);
        add(X,hillHeight(X,Z)-.031,Z,.4+rnd()*.81,j%3?2:5);
      }
    }
    for(const {loc,colors} of grid.values()){
      const o=instanced(g,m,loc,{colors,receive:true});
      o.boundingSphere.radius+=.29;o.name='波斯菊与细叶草';
      this.cells.push(o);c.scene.add(o);
    }
  }
  update(){
    const cam=this.c.camera.position;
    const reach=this.limit.value=this.c.photoMode?.active?57:this.c.quality.detail<1?26:39;
    for(const o of this.cells){
      const b=o.boundingSphere;
      o.visible=cam.distanceToSquared(b.center)<(reach+b.radius)**2;
    }
  }
}
