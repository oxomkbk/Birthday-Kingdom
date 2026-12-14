import { cherryBark } from './Wildflowers.js';
import { materials } from './materials.js';
// Moonlit botanical gardens. Flower sprays share one atlas. Stems, soft leaves,
// petals and pollen are drawn at boot so they have no runtime canvas cost.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTexture, mulberry32, TAU } from '../utils/util.js';
import { PATHS, hillHeight, waterSdf, railR, lakeR } from './zones.js';
import { windUniform } from './props.js';

const V=(...p)=>new THREE.Vector3(...p);
function atlas(){
  const r=mulberry32(1734);
  return canvasTexture(2048,1024,g=>{
    const oval=(x,y,w,h,a,col)=>{
      g.fillStyle=col; g.beginPath();g.ellipse(x,y,w,h,a,0,TAU);g.fill();
    };
    function flower(x,y,s,palette){
      const n=5+Math.floor(r()*4),yaw=r()*TAU;
      g.save();g.translate(x,y);g.rotate((r()-.5)*1.4);g.scale(s,s*(.48+.52*r()));
      oval(0,.12,.91,1,0,palette[0]);
      for(let i=0;i<n;i++){
        const a=yaw+i*TAU/n;
        const u=Math.cos(a),v=Math.sin(a);
        oval(u*.62,v*.62,.57,.37,a,palette[v>0?1:2]);
        oval(u*.79,v*.79,.34,.24,a,palette[v>0?2:3]);
      }
      oval(0,0,.31,.29,0,'#dc793d');oval(-.04,-.08,.22,.2,0,'#ffe696');
      g.restore();
    }
    const shades=[
      ['#8f2345','#c63163','#ff6e99','#ffbfbd'],['#423472','#6247ad','#a18afb','#ddceff'],
      ['#be5d47','#e49139','#ffcc68','#fff3aa'],['#ae7598','#e4bfd6','#fff0df','#fffef5'],
      ['#7b264c','#c4457a','#f58aa5','#ffdcbf'],['#512464','#a456ae','#eaa2ff','#ffdfec'],
      ['#4f2063','#985396','#d283cf','#fcbae4'],['#254247','#40826a','#75aa81','#9fc796']
    ];
    for(let k=0;k<8;k++){
      g.save();g.translate(k%4*512,Math.floor(k/4)*512);
      g.beginPath();g.rect(4,4,504,504);g.clip();
      if(k<4){
        for(let i=0;i<124;i++){
          const x=36+r()*440,y=125+r()*303+.0015*(x-256)**2,d=45-r()*90;
          g.lineWidth=2.9;g.strokeStyle='#45693b';
          g.beginPath();g.moveTo(x,514);g.quadraticCurveTo(x+1,407,x+d,y);g.stroke();
          for(let j=0;j<5;j++){
            const a=1-r()*.82;
            oval(x+d*a*a,y*a+512*(1-a),5+r()*9,r()*26+16,(j%2?1:-1)*(.43+r()*.97),['#194538','#33734d','#426830','#83a640'][Math.floor(r()*4)]);
          }
          if(i%3)continue;
          if(k===1){
            for(let j=0;j<12;j++)oval(x+d+Math.sin(j*3)*4,y-j*6,8-j*.32,6,d*.003,shades[k][j>8?3:1+j%2]);
          }else flower(x+d,y,7+r()**2*17,shades[k]);
        }
        for(let i=0;i<19;i++)flower(109+r()*302,50+r()*134,6+r()*13,shades[k]);
      }else if(k===6){
        for(let i=0;i<11;i++){
          let x=50+r()*412,n=17+r()**2*36;
          for(let j=0;j<n;j++){
            const y=j*8+8;
            x+=r()*7-3.5;
            oval(x+Math.sin(j*2)*16,y,(1-j/n)*14+4,13,Math.sin(j*2)*.93,shades[k][j>n-4?3:Math.floor(r()*3)]);
          }
        }
      }else{
        for(let j=0;j<55;j++){
          const a=r()*TAU,d=Math.sqrt(r())*162;
          const x=255+Math.cos(a)*d,y=256+Math.sin(a)*d*.88;
          g.strokeStyle='#553141';g.lineWidth=3;g.beginPath();g.moveTo(256,263);g.lineTo(x,y);g.stroke();
          for(let i=0;i<31;i++){
            const f=r()*TAU, r2=74*r(),xx=x+Math.cos(f)*r2,yy=y+Math.sin(f)*r2;
            if(k===7||i<8)oval(xx,yy,9,24,f,['#1c3b32','#246345','#397353','#6f9461'][Math.floor(r()*4)]);
            else if(i<26)oval(xx,yy,12,17,f,shades[k][Math.floor(r()*3)]);
            else flower(xx,yy,6+r()*12,shades[k]);
          }
        }
      }
      g.restore();
    }
  },{aniso:4});
}

// Every spray uses the same four-vertex surface. Wind is eye-independent, including in mirrors.
function petalMaterial(c){
  return new THREE.ShaderMaterial({
    uniforms:{...c.lighting.uniforms,map:{value:atlas()},time:windUniform},
    side:THREE.DoubleSide,
    vertexShader:`
      attribute vec3 dye; varying vec2 st; varying vec3 light; varying float cutoff;
      uniform float time,festivalPower;uniform sampler2D festivalMap;
      void main(){
        float tile=dye.x;
        st=(uv*.981+.0095+vec2(mod(tile,4.),1.-floor(tile/4.)))*vec2(.25,.5);
        vec3 p=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
        float field=1.-step(3.5,tile);
        float gust=sin(1.72*time+p.x*.72+p.z*.46)+.29*cos(3.1*time+p.z*1.4);
        p.x+=gust*mix(.08,.064,field)*(tile==6.?1.-uv.y:uv.y);
        vec2 q=p.xz/384.+.5;
        vec3 spill=texture2D(festivalMap,q).rgb*festivalPower;
        float d=length(p-cameraPosition);
        float fade=smoothstep(84.,220.,d);
        float leafLight=clamp((p.y-9.)*.05,0.,1.);
        float a=tile==6.?1.-uv.y:uv.y;
        light=(vec3(.38,.39,.72)+vec3(.78,.29,.15)*dye.z+spill*.83)*dye.y*mix(.31,1.24,smoothstep(.05,.95,a));
        vec3 axis=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);
        float rim=pow(1.-abs(dot(normalize(cameraPosition-p),axis)),2.);
        light*=mix(vec3(.71,.66,.7),vec3(1.16,1.18,1.29),abs(dot(axis,vec3(-.59,.76,.26))));
        light+=vec3(.37,.21,.12)*rim*(1.-field)*a;
        light=mix(light*(1.+leafLight*.54),vec3(.16,.135,.31),fade*.85);
        cutoff=mix(.34,.58,fade);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform sampler2D map; varying vec2 st; varying vec3 light; varying float cutoff;
      void main(){
        vec4 c=texture2D(map,st); if(c.a<cutoff)discard;
        gl_FragColor=vec4(c.rgb*light,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
}

export function stars(parent,all,clock){
  const geo=new THREE.BufferGeometry(),pos=[],tints=[],param=[];
  for(const [x,y,z,size,hue,phase] of all){
    pos.push(x,y,z);tints.push(...new THREE.Color(hue).toArray());param.push(size,phase);
  }
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('tint',new THREE.Float32BufferAttribute(tints,3));
  geo.setAttribute('opt',new THREE.Float32BufferAttribute(param,2));
  const mat=new THREE.ShaderMaterial({
    uniforms:clock,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`
      attribute vec2 opt; attribute vec3 tint; uniform float time,scale;
      varying vec3 rgb;
      void main(){
        vec3 p=position; float phase=opt.y;
        if(phase<0.)p+=vec3(sin(time*.86+phase),sin(time*.72+phase*7.),cos(time*.74+phase))*.33;
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;
        float size=opt.x*scale/max(1.,-v.z);
        gl_PointSize=clamp(size,2.1,74.);
        float tw=.72+.28*sin(time*2.3+phase*76.);
        rgb=tint*tw*min(1.,size*.57);
      }`,
    fragmentShader:`varying vec3 rgb;
      void main(){
        vec2 p=gl_PointCoord-.5;float d=dot(p,p);
        float a=exp(-d*17.)*.19+exp(-d*144.)*1.5+exp(-d*450.)*6.;
        gl_FragColor=vec4(rgb*a,1.);
      }`
  });
  const o=new THREE.Points(geo,mat);o.renderOrder=4;parent.add(o);
  return o;
}

export class Sprays{
  constructor(material){this.material=material;this.parts=[];this.dye=[];}
  add(id,x,y,z,w,h,yaw,tilt,roll,tone,warm){
    const rot=new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt,yaw,roll,'YXZ'));
    this.parts.push(new THREE.Matrix4().compose(V(x,y,z),rot,V(w,h,1)));
    this.dye.push(id,tone,warm);
  }
  finish(parent){
    if(!this.parts.length)return;
    const leaves=this.dye[0]>=4;
    const geo=new THREE.PlaneGeometry(1,1,leaves?4:1,leaves?4:1);
    if(leaves){
      const p=geo.attributes.position;
      for(let i=0;i<p.count;i++)p.setZ(i,(.19-.46*(p.getX(i)**2+p.getY(i)**2))+.029*Math.sin(i*12.36));
    }
    if(leaves)geo.computeVertexNormals();
    geo.setAttribute('dye',new THREE.InstancedBufferAttribute(new Float32Array(this.dye),3));
    const o=new THREE.InstancedMesh(geo,this.material,this.parts.length);
    this.parts.forEach((m,i)=>o.setMatrixAt(i,m));parent.add(o);
    o.computeBoundingSphere();o.boundingSphere.radius+=.3;
    return o;
  }
}

// Taper and bend the branches all the way down to the last visible twig.
export function limb(list,p,q,stray,r,end){
  const mid=p.clone().lerp(q,.54).add(stray);
  const curve=new THREE.QuadraticBezierCurve3(p,mid,q);
  const rings=r>.53?24:r>.21?14:6;
  const g=new THREE.TubeGeometry(curve,6,1,rings),a=g.attributes.position;
  for(let j=0;j<=6;j++){
    const t=j/6,c=curve.getPointAt(t);
    for(let i=0;i<=rings;i++){
      const n=j*(rings+1)+i;
      const v=V().fromBufferAttribute(a,n).sub(c).multiplyScalar((r*(1-t)+end*t)*(1+.063*Math.cos(i*TAU*5/rings+2*t))).add(c);
      a.setXYZ(n,v.x,v.y,v.z);
    }
  }
  g.computeVertexNormals();list.push(g);
}

// The same branch vertices support a coarser index at a distance. Retain
// the endpoints and every second ring, including the tips of slim twigs.
const coarseBark=new WeakMap();
function trunkLevel(full,parts){
  const indices=[];let offset=0;
  for(const g of parts){
    const row=g.parameters.radialSegments+1,step=row>9?2:1;
    for(let y=0;y<6;y+=2)for(let x=0;x<row-1;x+=step){
      const a=offset+y*row+x,b=a+step,c=a+row*2,d=b+row*2;
      indices.push(a,c,b,c,d,b);
    }
    offset+=row*7;
  }
  const simple=new THREE.BufferGeometry();
  for(const [name,attr] of Object.entries(full.attributes))simple.setAttribute(name,attr);
  simple.setIndex(indices);coarseBark.set(full,simple);
}
function tree(mat,clock,r,kind,bark){
  const o=new THREE.Group(),sprays=new Sprays(mat),parts=[],lights=[];
  o.userData.boughs=[];o.userData.rose=kind===4;
  const foot=V(0,-.17,0),fork=V(.35,4.82,.12);
  limb(parts,foot,fork,V(-.86,.31,.55),.87,.29);
  for(let j=0;j<8;j++){
    const a=j*TAU/8;
    limb(parts,V(0,1.34,0),V(2.1*Math.sin(a),-.11,2.1*Math.cos(a)),V(-.21,-.65,.04),.32,.07);
  }
  for(let j=0;j<13;j++){
    const a=j*2.4, extend=4.65+r()*2.5-j*.222;
    const p=fork.clone().setY(2.37+j*.18).setX(j*.038-.14);
    const q=V(Math.sin(a)*extend,6.27+j*.39+r(),Math.cos(a)*extend);
    limb(parts,p,q,V(Math.sin(a)*1.4,-2.28,Math.cos(a)*1.4),.29,.065);
    for(let k=0;k<4;k++){
      const yaw=a+r()*2.32-1.16,b=q.clone().add(V(Math.sin(yaw)*1.46,r()*1.59,Math.cos(yaw)*1.83));
      limb(parts,q,b,V(0,-.51,0),.087,.021);
      const w=3+r()*1.67,h=2.15+r()*1.25;
      const tint=kind===5?.74:1;
      sprays.add(7,b.x,b.y-.61,b.z,w,h,yaw,-1.03,.27,.74,.25);
      for(let i=0;i<3;i++)
        sprays.add(kind,b.x,b.y+.28*i,b.z,w,h,yaw+i*1.16,-.24-r()*1.04,r()*.6-.3,tint*(.88+.59*r()),r());
      if(k===0 || k===1&&j<8)o.userData.boughs.push(b.toArray());
      if(k<3){
        const h=1.66+r()*3.7;
        sprays.add(6,b.x,b.y-.35*h,b.z,1.31+r(),h,a+.64*k,0,r()*.12-.06,.89+r()*.78,r());
        for(let j=0;j<7;j++){
          const t=r();
          lights.push([b.x+.4*r(),b.y-h*t,b.z+.5*r(),.32+r()*.64,j%3?0xffca58:0xff91cc,r()*28]);
        }
      }
    }
  }
  // Suspended lanterns and brass chains.
  const lanterns=[],gems=[];
  for(let i=0;i<12;i++){
    const a=i*2.4,d=3+r()*2.91,x=d*Math.sin(a),z=d*Math.cos(a),y=3.7+r()*3.2;
    lanterns.push(new THREE.CylinderGeometry(.014,.014,9-y,5).translate(x,(y+9)/2,z));
    for(const h of [-.37,.37])lanterns.push(new THREE.CylinderGeometry(.19,.19,.097,10).translate(x,y+h,z));
    gems.push(new THREE.SphereGeometry(1,9,7).scale(.25,.39,.25).translate(x,y,z));
    lights.push([x,y,z,3,0xff9a47,r()*2]);
  }
  const trunk=new THREE.Mesh(mergeGeometries(parts),bark);
  trunkLevel(trunk.geometry,parts);
  trunk.userData.baked=true;trunk.castShadow=true;trunk.receiveShadow=true;
  o.add(trunk,new THREE.Mesh(mergeGeometries(lanterns),new THREE.MeshStandardMaterial({color:0xb8803d,metalness:.56,roughness:.33})),
    new THREE.Mesh(mergeGeometries(gems),new THREE.MeshBasicMaterial({color:new THREE.Color(3.7,1.43,.39)})));
  sprays.finish(o);stars(o,lights,clock);
  return o;
}

function clear(x,z){
  if(Math.hypot(Math.abs(x)-52,z-96)<12)return false;
  if(Math.hypot(Math.abs(x)-63,z+88)<9.5)return false;
  if(Math.hypot(Math.abs(x)-61,z-130)<15.5||Math.hypot(Math.abs(x)-108,z+55)<15.5)return false;
  const radius=Math.hypot(x,z);
  if(radius<58||radius>205||Math.abs(radius-railR(Math.atan2(z,x)))<6)return false;
  if(x< -106&&z>42&&waterSdf(x,z)<4)return false;
  if(Math.abs(x)<32&&z< -103&&z> -160 || Math.abs(x)<22&&z>110&&z<141)return false;
  if(x> -155&&x< -66&&z> -41&&z<47 || Math.hypot(x+104,z-100)<25)return false;
  if(Math.abs(x)<35&&z>=52&&z<=94 || Math.hypot(x-132,z-6)<38)return false;
  if(Math.hypot(x-78,z+32)<19 || Math.hypot(x+41,z-152)<10)return false;
  for(const [a,b,w] of PATHS){
    const u=b[0]-a[0],v=b[1]-a[1],x0=x-a[0],z0=z-a[1];
    const t=Math.max(0,Math.min(1,(u*x0+v*z0)/(u*u+v*v)));
    if((x0-t*u)**2+(z0-t*v)**2<(w/2+1.53)**2)return false;
  }
  return true;
}

export class Botanical {
  constructor(c){
    this.c=c;const r=mulberry32(75764),mat=petalMaterial(c);
    this.plantMaterial=mat;
    this.clock={time:{value:0},scale:{value:900}};
    this.field=new THREE.Group();this.field.name='四季花海';c.scene.add(this.field);
    const beds=new Map(),fireflies=[];
    const spray=(x,z,id,s)=>{
      const key=(Math.floor(x/60)+8)*24+Math.floor(z/60);
      if(!beds.has(key))beds.set(key,new Sprays(mat));
      const bed=beds.get(key),y=hillHeight(x,z),a=r()*TAU,h=s*(.49+.45*r());
      for(let j=0;j<2;j++){
        bed.add(id,x,y+.39*h,z,s*(1.2+r()*.35),h,a+j*Math.PI/2,-r()*.54-.13,r()*.3-.15,.8+r()*.58,.35+r()*.6);
      }
      if(r()<.123)fireflies.push([x,y+h+r()*1.7,z,r()*.78+.2,r()<.7?0xffc854:0x8aedff,-.1-r()*9]);
    };
    // Scroll-shaped ribbons leaving gaps for walks, props, and the railway.
    for(let j=0;j<16;j++){
      const a=(j+.5)*TAU/16, hue=[0,1,3,0,2,1,0,3][j%8];
      for(let i=0;i<1950;i++){
        const t=r(),d=62+129*t;
        const q=(r()+r()-1), w=4+10*Math.sin(t*10+j)**2;
        const b=a+(.092*Math.sin(t*8+j)+.075*Math.cos(t*14+j*.47))+w*q/d;
        const x=d*Math.sin(b),z=d*Math.cos(b);
        if(!clear(x,z))continue;
        spray(x,z,Math.abs(q)<.44?hue:q>0?(hue+1)%4:3,.61+r()*.98);
      }
    }
    // Flowers hug both banks of the entrance carpet and curve around the fair.
    for(const sign of [-1,1]){
      for(let i=0;i<610;i++){
        const z=55+r()*67;if(Math.abs(z-64)<2||Math.abs(z-83)<2)continue;
        const x=sign*(5.94+r()**2*2.58);
        spray(x,z,r()<.66?0:3,.53+r()*.75);
      }
      for(let i=0;i<620;i++){
        const a=TAU*r(),x=sign*(22+14*Math.cos(a)+r()*2.6),z=73+21*Math.sin(a);
        if(Math.abs(z-64)<2||Math.abs(z-83)<2||Math.hypot(x,z)<58||Math.abs(x)<12)continue;
        spray(x,z,r()<.5?1:2,.78+r()*.54);
      }
    }
    this.beds=[];
    // Band the valley below the roller coaster with ribbons that follow the hillside.
    const valley=mulberry32(80333);
    for(let j=0;j<10;j++){
      for(let i=0;i<730;i++){
        const u=valley(),z=-120+u*202,a=valley()-.5;
        const x=219+8.85*j+5*Math.sin(z*.083+j*.77)+a*7.8;
        if(x<217||Math.hypot(x,z)>314||x<239&&Math.abs(z+26)<10)continue;
        if(x<236&&Math.abs(x-232)<2&&Math.abs(z+26)<30)continue;
        spray(x,z,Math.abs(a)<.29?j%4:3,.97+.89*valley());
      }
    }
    // The railway loops through a narrow garden. Leave station approaches,
    // the tall bridge, the waterline and track bed clear.
    for(let j=0;j<9700;j++){
      const a=TAU*valley(),d=railR(a)+12+8*Math.sin(11*a)+(valley()-.5)*7;
      const x=Math.cos(a)*d,z=Math.sin(a)*d;
      if(Math.abs(d-railR(a))<5.6||Math.hypot(x,z+262)<55||waterSdf(x,z)<2.4)continue;
      if(PATHS.some(([p,q])=>Math.hypot(x-q[0],z-q[1])<18))continue;
      spray(x,z,Math.sin(14*a)>0?1:2,1.07+valley()*1.12);
    }
    for(let j=0;j<4500;j++){
      const a=valley()*TAU,d=lakeR(a)+valley()*7+3;
      const x=-212+d*Math.cos(a),z=118+d*Math.sin(a);
      if(waterSdf(x,z)<1.8||Math.abs(Math.hypot(x,z)-railR(Math.atan2(z,x)))<5||x> -167)continue;
      spray(x,z,valley()<.54?3:1,.75+valley()*1.08);
    }
    // Contoured lavender and primrose beds on the hill. Keep the ring toss,
    // star challenge and the line from the entrance to the summit unobstructed.
    for(let j=0;j<5400;j++){
      const a=valley()*TAU;
      const r=7+valley()*31;
      const x=112+r*Math.sin(a),z=110+r*Math.cos(a);
      if(Math.abs(x-z)<3||Math.hypot(x-95,z-91)<6||Math.hypot(x-124,z-86)<6||
         Math.hypot(x-119,z-119)<4.59||!clear(x,z))continue;
      const ribbon=Math.cos(r*.81+2.62*Math.sin(a*3));
      if(ribbon>-.13)spray(x,z,ribbon>.61?1:3,.75+valley()*.84);
    }
    for(const bed of beds.values())this.beds.push(bed.finish(this.field));
    stars(this.field,fireflies,this.clock);
    const bark=cherryBark();
    materials().bark.copy(bark);
    const variants=[tree(mat,this.clock,r,4,bark),tree(mat,this.clock,r,5,bark)];
    this.groves=[];
    for(const [x,z] of [[-264,74],[-256,144],[-226,172],[-196,173],[-185,63],[-217,51],[-241,99],
      [-163,148],[135,139],[78,157],[80,86],[128,98],[130,121],[-113,-142],[-60,-169],[62,-155],[16,-184],
      [-24,183],[24,183],[-135,-113],[104,-129],[154,-75]]){
      if(waterSdf(x,z)<1||Math.abs(Math.hypot(x,z)-railR(Math.atan2(z,x)))<6)continue;
      const t=variants[valley()<.55?0:1].clone(),scale=.81+valley()*.51,y=hillHeight(x,z);
      t.name='华灯垂樱';t.position.set(x,y,z);t.scale.setScalar(scale);t.rotation.y=TAU*valley();
      c.scene.add(t);this.groves.push(t);
      c.physics.circle(x,z,.76*scale,y-1,y+6);
      if(x< -166&&z>40)(c.reflectExtra??=[]).push(t);
    }
    for(const s of [-1,1]){
      for(const [x,z,scale,id] of [[12,101,1.09,0],[13,73,.84,1],[29,53,.94,0],
        [56,22,1.12,1],[60,-18,1.19,0],[19,-62,1.06,1],[38,-105,1.44,0],
        [32,143,1.1,0],[91,53,1.06,1],[70,111,1.25,0],[43,-68,.81,1],
        ...(s>0?[[166,-17,.87,1],[162,31,.97,0],[113,47,.92,1],[102,21,.8,0],
          [220,-43,.86,0],[221,-9,.87,1],[245,-50,1.08,0],[246,-18,1.2,1],
          [280,-28,1.65,0],[272,-78,1.62,1],[235,32,1.29,0],[289,51,1.28,1]]:[])]){
        const X=x*s;
        if(X===-32)continue;
        const t=variants[id].clone();
        const y=hillHeight(X,z);
        t.position.set(X,y,z);t.scale.setScalar(scale);t.rotation.y=r()*TAU;
        t.name='华灯垂樱';c.scene.add(t);this.groves.push(t);
        c.physics.circle(X,z,.68*scale,y-1,y+5);
        if(X<183)c.lighting.pool(X,z,12*scale,id?[171,64,239]:[254,84,105],.77);
        c.lighting.lamp(X,y+4.6*scale,z,6.5,0xffad52);
      }
    }
  }
  prepareLevels(){
    // Re-index the same curved sprays with every other vertex at a distance.
    // Share both index sets across clones. No instance buffer is rebuilt in flight.
    const cache=new Map();
    this.levels=[];this.boughs=[];
    for(const tree of this.groves){
      const [stem,chain,bulbs]=tree.children;
      const near=stem.geometry,far=coarseBark.get(near);
      if(far)this.boughs.push({tree,stem,chain,bulbs,near,far});
    }
    for(const tree of [...this.groves,...this.c.wishingTrees.twins.map(t=>t.root)]){
      const o=tree.children.find(p=>p.isInstancedMesh);
      if(!o)continue;
      const high=o.geometry;
      if(!cache.has(high)){
        const low=new THREE.BufferGeometry();
        for(const [name,attr] of Object.entries(high.attributes))low.setAttribute(name,attr);
        const idx=[];
        for(const i of [0,2,10,12])idx.push(i,i+10,i+2,i+2,i+10,i+12);
        low.setIndex(idx);
        cache.set(high,low);
      }
      this.levels.push({o,tree,high,low:cache.get(high),range:o.count>1400?84:46});
    }
  }
  update(dt,t,scale){
    const c=this.c;
    this.clock.scale.value=scale;
    this.clock.time.value=(c.reduceMotion||c.atmo.get('reduceMotion')||c.atmo.get('reduceFlash'))?0:t;
    const p=c.camera.position;
    if(!this.levels)this.prepareLevels();
    for(const {tree,stem,chain,bulbs,near,far} of this.boughs){
      const d=c.photoMode?.active?0:tree.position.distanceToSquared(p);
      stem.geometry=d<(stem.geometry===near?54:50)**2?near:far;
      chain.visible=d<77**2;
      // The tree's point sprites continue to mark every lantern in the distance.
      bulbs.visible=d<119**2;
    }
    for(const {o,tree,high,low,range} of this.levels){
      const limit=range+(o.geometry===high?4:0);
      o.geometry=c.photoMode?.active||tree.position.distanceToSquared(p)<limit*limit?high:low;
    }
    const reach=c.quality.particleScale<.75?128:190;
    for(const tree of this.groves){
      tree.visible=c.photoMode?.active||tree.position.distanceToSquared(p)<(reach+60)**2;
    }
    for(const bed of this.beds){
      const b=bed.boundingSphere;
      bed.visible=c.photoMode?.active||p.distanceToSquared(b.center)<(b.radius+reach)**2;
    }
  }
}
