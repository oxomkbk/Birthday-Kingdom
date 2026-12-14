// Illuminated palace overlooking the plaza. The central wing surrounds the existing hall.
// Project stained glass in each bay's own UV space, so distant windows keep their proportions.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { expandCourt } from './Courtyard.js';
import { astrarium } from './Astrarium.js';
import { hillHeight } from './zones.js';
import { mat4 } from './props.js';
import { TAU, canvasTexture } from '../utils/util.js';

const V=(x,y,z)=>new THREE.Vector3(x,y,z);
function lancets() {
  return canvasTexture(2048,1024,(c,w,h)=>{
    const W=w/8;
    c.fillStyle='#000'; c.fillRect(0,0,w,h);
    for(let i=0;i<8;i++){
      c.save(); c.translate(i*W,0); c.scale(W/256,h/448);
      const shape=new Path2D();
      shape.moveTo(39,396); shape.lineTo(39,156); shape.bezierCurveTo(39,92,93,83,128,34);
      shape.bezierCurveTo(163,83,217,92,217,156); shape.lineTo(217,396); shape.closePath();
      c.strokeStyle='#c87b42'; c.lineWidth=11; c.stroke(shape);
      c.strokeStyle='#291328'; c.lineWidth=6; c.stroke(shape);
      c.clip(shape);
      const g=c.createLinearGradient(0,20,0,402);
      g.addColorStop(0,i%3?'#c13d6c':'#2466b9');g.addColorStop(.42,i%3?'#ffbc58':'#63dbfc');
      g.addColorStop(.9,'#ffaf44');g.addColorStop(1,'#602532');
      c.fillStyle=g;c.fillRect(0,0,256,448);
      c.lineWidth=7;c.strokeStyle='#3c1934';
      c.fillStyle='#452343';
      for(let j=0;j<14;j++){
        c.beginPath();c.moveTo(28,40+j*32);c.lineTo(240,116+j*32);
        c.moveTo(240,40+j*32);c.lineTo(28,116+j*32);
        c.lineWidth=2;c.stroke();
      }
      c.lineWidth=6;
      for(let j=0;j<3;j++) {
        const x=70+j*58;
        c.beginPath();c.moveTo(x-29,400);c.lineTo(x-29,188);
        c.bezierCurveTo(x-29,159,x-12,145,x,125);
        c.bezierCurveTo(x+12,145,x+29,159,x+29,188);c.lineTo(x+29,401);c.stroke();
      }
      for(const y of [219,286,357]) c.fillRect(39,y,178,3);
      for(const y of [219,286,357]) {c.beginPath();c.moveTo(40,y);c.lineTo(217,y);c.stroke();}
      c.translate(128,93);
      for(let j=0;j<8;j++){c.rotate(TAU/8);c.beginPath();c.ellipse(0,15,6,15,0,0,TAU);c.lineWidth=3;c.stroke();}
      c.restore();
    }
  },{repeat:[1,1],aniso:16});
}
const stone=0xe6c5b8, gold=0xf4b555, slate=0x342258, pink=0x9a2d5b;
const cuboid=new THREE.BoxGeometry(), orb=new THREE.SphereGeometry(1,10,7);

// Packs non-identical towers into a single opaque draw, including inlaid lighting and slate shingles.
class Wing {
  constructor(){ this.parts=[]; }
  add(shape,color,x,y,z,s=1,yaw=0,kind=0,bays=0,levels=1) {
    const g=shape.index ? shape.toNonIndexed() : shape.clone();
    g.applyMatrix4(mat4(x,y,z,yaw,s));
    const n=g.attributes.position.count, base=new THREE.Color(color), a=new Float32Array(n*3), b=new Float32Array(n*3);
    for(let i=0;i<n;i++){base.toArray(a,i*3);b[i*3]=kind;b[i*3+1]=bays;b[i*3+2]=levels;}
    g.setAttribute('color',new THREE.BufferAttribute(a,3));
    g.setAttribute('facade',new THREE.BufferAttribute(b,3));
    this.parts.push(g);
  }
  block(x,y,z,w,h,d,col,kind=0,bays=0,levels=1){
    this.add(cuboid,col,x,y,z,V(w,h,d),0,kind,bays,levels);
  }
  drum(x,z,y,r,h,col,kind=0,bays=0,levels=1,top=1){
    this.add(new THREE.CylinderGeometry(r*top,r,h,r<.5?7:r<1.5?12:24,1,false),col,x,y+h*.5,z,1,0,kind,bays,levels);
  }
  tower(x,z,base,r,h,roof,variant=0) {
    const level=Math.max(2,Math.round(h/5.5)), y=base+h;
    this.drum(x,z,base,r,h,stone,0,12,level,.95);
    for(let i=0;i<=level;i++){
      const Y=base+i*h/level, R=r*(1.04-i/level*.05);
      this.drum(x,z,Y-.2,R,.26,slate);
      this.drum(x,z,Y+.02,R,.1,gold,i%2===0 ? 2:1);
    }
    this.drum(x,z,y,r,.82,stone,0,0,1,1.24);
    this.drum(x,z,y+.8,r*1.24,.22,gold,2);
    this.drum(x,z,y+1,r,4.1,stone,0,12);
    for(let i=0;i<12;i++){
      const a=TAU*(i+.5)/12;
      this.drum(x+Math.sin(a)*r,z+Math.cos(a)*r,y+.95,r*.045,4.2,gold,1);
    }
    const cap=y+5;
    this.drum(x,z,cap,r*1.22,.55,slate);
    this.drum(x,z,cap+.46,r*1.24,.17,gold,2);
    const profile=variant===1 ? [[1.28,0],[1.38,.14],[1.26,.33],[.9,.47],[.35,.61],[.24,.72],[.22,.8],[.02,1]]
      : [[1.34,0],[1,.1],[.79,.26],[.43,.63],[.27,.69],[.3,.76],[.13,.86],[.01,1]];
    const pts=profile.map(([a,b])=>new THREE.Vector2(a*r,b*roof));
    this.add(new THREE.LatheGeometry(pts,28),variant===2?pink:slate,x,cap+.58,z,1,0,3,0,1);
    for(let i=0;i<8;i++){
      const a=i*TAU/8;
      const line=pts.map(p=>V((p.x+.085)*Math.sin(a),p.y,(p.x+.085)*Math.cos(a)));
      this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line,false,"catmullrom",.08),21,.087,4),gold,x,cap+.58,z,1,0,2);
    }
    this.drum(x,z,cap+roof-.6,.086,3,gold,2);
    this.add(orb,0xffc765,x,cap+roof+.54,z,.44,0,2);
    const pennant=new THREE.PlaneGeometry(3.6,1.3,8,1);
    const p=pennant.attributes.position;
    for(let i=0;i<p.count;i++){
      const u=p.getX(i)+1.8;
      p.setXYZ(i,u,p.getY(i)*(1.-.12*u)+.32*Math.sin(1.62*u),.65*Math.sin(u*2));
    }
    this.add(pennant,0xff3059,x,cap+roof+1.79,z,1,0,4);
  }
  wing(cx,z,w,y,h) {
    this.block(cx,y+h*.5,z,w,h,11,stone,0,Math.round(w/3.6),Math.max(1,Math.round(h/5.7)));
    for(const dy of [0,h*.5,h]){
      this.block(cx,y+dy,z,w+.56,.5,11.76,slate);
      this.block(cx,y+dy+.21,z,w+.83,.12,11.89,gold,2);
    }
    const roof=new THREE.CylinderGeometry(.53,1,1,4).rotateY(Math.PI/4);
    this.add(roof,slate,cx,y+h+2.84,z,V((w+2)*.707,5.4,9.28),0,3);
    this.block(cx,y+h+5.5,z,w*.54,.16,7,gold,2);
    const n=Math.round(w/3.6);
    for(let i=0;i<=n;i++) this.block(cx-w/2+i*w/n,y+h*.5,z+5.54,.36,h,.54,stone);
  }
  arcade(x,z,n) {
    const arch=new THREE.Shape();
    arch.moveTo(-3.5,0);arch.lineTo(-3.5,10);arch.lineTo(3.5,10);arch.lineTo(3.5,0);
    arch.lineTo(2.85,0);arch.lineTo(2.85,4.1);
    arch.absarc(0,4.1,2.85,0,Math.PI,false);arch.lineTo(-2.85,0);arch.closePath();
    const g=new THREE.ExtrudeGeometry(arch,{depth:2,curveSegments:8,bevelEnabled:false});
    const rim=new THREE.TorusGeometry(2.97,.095,4,24,Math.PI);
    for(let i=0;i<n;i++){
      const xx=x+i*7;
      this.add(g,stone,xx,0,z);
      this.add(rim,gold,xx,4.1,z+2.05,1,0,2);
      this.block(xx,8.08,z+2.12,6.75,1.17,.25,slate,0,8);
      this.add(orb,gold,xx+3.5,10.54,z+1,.45,0,2);
    }
    this.block(x+(n-1)*3.5,10,z+1,n*7,.22,2.52,gold,1);
  }
  mesh(material){
    const geo=mergeGeometries(this.parts);
    const m=new THREE.Mesh(geo,material);
    m.userData.baked=true;
    this.parts.length=0;
    return m;
  }
}

// Hillside villas read at train speed. One mesh per silhouette with deep
// foundations, lantern windows, balconies, dormers and cast-metal ridging.
function villas(c,parent,mat){
  const models=[],homes=[];
  for(let variant=0;variant<3;variant++){
    const w=new Wing(),h=[10.7,13.6,9.1][variant],tile=[0x233b65,0x722956,0x175661][variant];
    w.block(0,-1.76,0,21.91,4.05,9.94,slate);
    w.block(0,h*.5,0,22,h,10,stone,0,7,Math.round(h/4.5));
    for(const y of [.7,h*.52,h]){
      w.block(0,y,0,22.68,.37,10.66,tile);
      w.block(0,y+.25,0,22.88,.082,10.87,gold,2);
    }
    const hip=new THREE.CylinderGeometry(.57,1,1,4).rotateY(Math.PI/4);
    w.add(hip,tile,0,h+2.7,0,V(17.08,5.4,8.82),0,3);
    w.block(0,h+5.52,0,14.04,.16,7.25,gold,2);
    for(let j=-3;j<=3;j++){
      const x=j*3.1;
      w.block(x,h+1.44,4.87,1.95,2.4,1.74,stone,0,1);
      w.add(hip,tile,x,h+3.17,4.87,V(1.83,1.04,1.66),0,3);
      w.block(x,h*.52,5.72,3.06,.24,1.52,stone);
      for(let q=-2;q<=2;q++)w.block(x+q*.57,h*.52+.53,6.35,.079,.99,.079,gold,1);
      w.block(x,h*.52+.97,6.35,3.09,.085,.088,gold,2);
    }
    for(const side of [-1,1]){
      w.block(side*9.57,h+2.81,-.7,1.11,6.98,1.1,stone);
      w.block(side*9.57,h+6.21,-.7,1.49,.35,1.49,tile);
    }
    if(variant===1)w.tower(0,5,-1,3.08,h+3,9,2);
    else w.tower(variant===0?-9.66:9.66,3,-1.64,2.82,h+2.6,6,variant);
    models.push(w.mesh(mat));
  }
  const sites=[[-291,107],[-278,148],[-251,184],[-226,207],[-195,234],[-263,46],
    [-263,6],[-250,-52],[-237,-99],[-191,-154],[-153,-196],[-112,-226],[-73,-244],
    [89,-239],[134,-215],[180,-181],[217,-148],[222,134],[177,182],[138,211],[81,243],
    [42,258],[0,266],[-49,256],[-93,245],[-147,226],[-98,166],[96,164],[144,88],[-155,-82],[134,-96]];
  sites.forEach(([x,z],i)=>{
    const m=models[i%3].clone(),yaw=Math.atan2(-x,-z),s=i>25?.73:.88+(i*7%5)*.081;
    const y=hillHeight(x,z);
    m.position.set(x,y-.48,z);m.rotation.y=yaw;m.scale.setScalar(s);
    homes.push({m,h:[10.7,13.6,9.1][i%3]});m.name='山麓灯火';parent.add(m);
    c.physics.box(x,z,11.14*s,5.13*s,yaw,y-6,y+16,'villa');
    const X=x+Math.sin(yaw)*6.3*s,Z=z+Math.cos(yaw)*6.3*s;
    if(i>25)c.lighting.pool(X,Z,15,[255,108,45],.79);
  });
  return homes;
}

export function buildPalace(ctx) {
  const uniforms={fanfare:{value:0},glass:{value:lancets()},clock:{value:0},power:{value:1}};
  const mat=new THREE.ShaderMaterial({
    uniforms,vertexColors:true,side:THREE.DoubleSide,
    vertexShader:`
      attribute vec3 facade; varying vec3 F,N,C,W; varying vec2 UV; uniform float clock;
      void main(){
        vec3 p=position;
        if(facade.x==4.) p.z+=sin(clock*2.8+p.x*2.)*uv.x*.52;
        vec4 world=modelMatrix*vec4(p,1.);
        F=facade;N=normalize(mat3(modelMatrix)*normal);W=world.xyz;C=color;UV=uv;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`
      varying vec3 F,N,C,W; varying vec2 UV; uniform sampler2D glass; uniform float power,clock,fanfare;
      float ashlar(vec2 p){
        vec3 a=fract(p.xyx*.1031);
        a+=dot(a,a.yzx+33.3);return fract((a.x+a.y)*a.z);
      }
      void main(){
        vec3 n=normalize(N);
        float sweep=1.-abs(fract(.004*abs(W.x)+.008*W.y-.21*clock)-.5)*2.;
        float royal=(.43+.57*sweep*sweep)*smoothstep(96.,125.,-W.z)*(1.-smoothstep(148.,166.,-W.z))*(1.-smoothstep(80.,103.,abs(W.x)));
        float height=smoothstep(0.,38.,W.y);
        float farFade=1.-smoothstep(62.,205.,length(cameraPosition-W));
        float incidence=max(0.,dot(n,normalize(vec3(-.66,.51,.36))));
        float halo=pow(max(0.,1.-abs(dot(n,normalize(cameraPosition-W)))),3.);
        vec3 col=C*(vec3(.075,.046,.137)+incidence*vec3(.24,.24,.49));
        if(F.x<.5){
          vec2 tile=vec2(UV.x*F.y,UV.y*F.z);
          float wash=exp(-fract(tile.y)*3.5)*(.51+.49*cos(tile.x*6.28318));
          col+=C*vec3(.56,.22,.075)*(.21+.79*wash)*power;
          if(farFade>.002){
            vec2 q=vec2(dot(W.xz,normalize(vec2(n.z+.0001,-n.x))),W.y)*vec2(.83,1.87);
            vec2 blur=fwidth(q);
            q.x+=mod(floor(q.y),2.)*.5;
            vec2 b=abs(fract(q)-.5);
            float edge=max(b.x,b.y);
            float aa=.5*max(blur.x,blur.y);
            float cut=(1.-smoothstep(.02,.35,aa))*smoothstep(.447-aa,.49+aa,edge);
            float grain=ashlar(floor(q));
            float fleck=ashlar(floor(q*38.))-.5;
            float bevel=(1.-smoothstep(.0,.05,abs(edge-.442)))*sign(.5-fract(q.y))*(1.-smoothstep(.01,.12,aa));
            col*=1.+farFade*((grain-.5)*.151-.48*cut+.16*bevel+.195*fleck*(1.-smoothstep(.005,.026,aa)));
          }
          if(F.y>0. && abs(n.y)<.25){
            vec3 pane=texture2D(glass,tile*vec2(.125,1.)).rgb;
            float dim=.54+.27*sin(floor(tile.x)*4.13+floor(tile.y)*7.);
            dim*=1.+.082*sin(clock*.82+floor(tile.x)*3.1+floor(tile.y)*2.56);
            float split=abs(fract(tile.x)-.5);
            float recess=smoothstep(.31,.366,split);
            float bevel=exp(-abs(split-.36)*86.);
            col=col*(.56+.44*recess)+vec3(.39,.17,.068)*power*bevel*(1.-smoothstep(.15,.27,abs(fract(tile.y)-.41)))*farFade;
            vec2 reveal=abs(fract(tile)-.5);
            col*=.69+.31*smoothstep(.25,.445,max(reveal.x,reveal.y));
            col+=vec3(.33,.132,.056)*power*dim*exp(-dot(reveal,reveal)*6.);
            col+=pane*vec3(3.65,2.87,2.14)*power*dim;
            col+=pane*power*vec3(1.26,1.54,2.75)*royal*fanfare;
          }
        }else if(F.x<1.5) {
          float catchLight=pow(max(0.,dot(normalize(cameraPosition-W),reflect(normalize(vec3(.48,-.74,-.8)),n))),14.);
          col+=C*(.13+.76*incidence+1.46*catchLight+halo*.47);
        }
        else if(F.x<2.5){
          float horizontal=smoothstep(.51,.96,abs(n.y));
          col=C*(vec3(2.54,2.06,1.65)*power*(1.-.84*horizontal)+.16+.46*incidence);
        }
        else if(F.x<3.5){
          vec2 q=UV*vec2(68.,35.);
          float fade=1.-smoothstep(.18,.66,max(fwidth(q.x),fwidth(q.y)));
          q.x+=.5*floor(q.y);
          vec2 f=fract(q)-.5;
          float lip=f.y+.48-.62*f.x*f.x;
          float seam=1.-smoothstep(.009,.089,min(abs(lip),.5-abs(f.x)));
          float spec=pow(max(0.,dot(n,normalize(normalize(cameraPosition-W)+vec3(-.45,.83,.46)))),14.);
          col=col*(1.41+fade*(.38*ashlar(floor(q))-.71*seam-.31*f.y));
          col+=vec3(.14,.23,.43)*(.13*height+.36*spec)+halo*vec3(.19,.089,.19);
          col+=power*vec3(.21,.068,.026)*exp(-UV.y*7.);
          col+=royal*fanfare*vec3(.34,.097,.29);
          // Fired enamel with a chevron border and fleurons at the panel seams.
          float pitch=abs(fract(UV.x*16.)-.5);
          float course=abs(UV.y-.12-.075*pitch);
          float band=1.-smoothstep(.005,.012+min(.024,fwidth(course)),course);
          float fleuron=1.-smoothstep(.014,.026,abs(UV.y-.18)+pitch*.109);
          vec3 patina=mix(vec3(.78,.38,.072),vec3(.065,.289,.39),step(.144,UV.y));
          col+=power*farFade*(band*.57+fleuron*.93)*patina;
          col+=vec3(.031,.063,.105)*max(0.,cos(50.2655*UV.x))*height;
        }else col=C*(.6+incidence);
        float haze=1.-exp(-.0000051*dot(cameraPosition-W,cameraPosition-W));
        col*=1.-.56*smoothstep(192.,360.,length(W.xz));
        gl_FragColor=vec4(mix(col,vec3(.072,.048,.19),haze),1.);
      }`
  });
  const group=new THREE.Group(); group.name='royal-palace';
  const court=new Wing();
  court.wing(0,-128,53,14.82,9.7);
  court.tower(0,-131,24.56,10.3,30,25,1);
  court.tower(0,-131,63,3.1,8.44,21);
  // Recessed lancets in front of the original hall roof.
  court.block(0,21.41,-116.43,12.6,11.5,2.91,slate,0,3,1);
  for(const y of [16.8,26.62,27.21]){
    court.block(0,y,-116.12,13,.19,3.73,gold,2);
  }
  for(const x of [-6.08,-2.1,2.1,6.08]){
    court.drum(x,-114.81,16.3,.216,10.48,gold,1);
    court.add(orb,gold,x,26.9,-114.81,.39,0,2);
  }
  // North elevation and reading room. Keep this skin outside the actual rooms
  // so the player can still pass through the bookcase from the south.
  court.block(-5.43,7.06,-146.57,45.14,14.17,.3,stone,0,11,3);
  court.block(22.56,10.22,-146.57,10.98,7.82,.3,stone,0,3,2);
  for(let j=0;j<15;j++) {
    const x=(j-7)*3.96;
    if(x>17&&x<23)continue;
    court.block(x,7.09,-146.8,.371,14.20,.41,slate);
    court.block(x,7.09,-147.026,.106,14.20,.092,gold,2);
    if(j<11&&j%2===1)ctx.lighting.lamp(x,3.13,-147.18,6.5);
  }
  for(const y of [4.71,9.47,13.96]){
    court.block(0,y,-146.66,56.71,.37,.94,slate);
    court.block(0,y+.177,-146.81,56.86,.088,.93,gold,2);
  }
  court.block(20,3.09,-157.945,12.8,6.32,.26,stone,0,4,1);
  for(const x of [13.53,26.47])court.block(x,3.09,-152.14,.36,6.32,11.82,stone,0,3);
  court.block(20,6.31,-152,13.4,.42,12.61,slate);
  court.block(20,6.52,-152,13.68,.114,12.71,gold,2);
  court.add(new THREE.CylinderGeometry(.42,1,1,4).rotateY(Math.PI/4),slate,20,8.59,-152,V(9.61,4.3,8.99),0,3);
  court.tower(20,-152,10.38,2.49,4.75,8.46,1);
  for(const s of [-1,1]) {
    court.tower(26.54*s,-144.68,12.66,2.58,10.76,11.39,2);
    for(const z of [-118,-138])court.block(28.48*s,7.08,z,.69,14,16,stone,0,4,2);
    for(const z of [-115,-121,-135,-141])ctx.lighting.lamp(29.1*s,4.63,z,5.04);
  }
  const tick=astrarium(court,group);
  for(const s of [-1,1]){
    court.tower(s*24,-115,14.8,4.9,18,16,2);
    court.tower(s*15,-139,15,4,28,22);
    court.tower(s*7.8,-119,14,2.55,12,11);
    court.tower(s*32.46,-128,0,4.25,18,13,1);
    ctx.physics.circle(s*32.46,-128,4.19,-1,26);
    for(const x of [6,10,14,18,22,26]){
      court.block(x*s,6.6,-109.51,3.74,11.7,.42,stone,0,1,2);
      ctx.lighting.pool(x*s,-108,5,[248,116,44]);
    }
    for(const x of [4,8,12,16,20,24]){
      court.block(x*s,6.5,-109.13,.44,12.6,.69,gold,1);
      court.block(x*s,6.5,-108.74,.085,12.6,.08,gold,2);
    }
    court.arcade(s>0?33:-75,-134,7);
    court.tower(77.6*s,-133,0,5.25,24,16);
    ctx.physics.circle(77.6*s,-133,5.35,-1,38);
    for(let j=0;j<7;j++){
      ctx.physics.box((29.5+j*7)*s,-133,.64,1.1,0,-2,10);
      ctx.lighting.pool((33+j*7)*s,-131,5,[244,108,38]);
    }
  }
  court.block(0,14.96,-109.5,57,.25,1.66,gold,2);
  group.add(court.mesh(mat));
  // South gate. Preserve the working doors and align the two arcades with the old walls.
  const gate=new Wing();
  for(const s of [-1,1]){
    gate.tower(10.5*s,120,0,3.46,16.32,13.6,2);
    gate.tower(30*s,120,0,3.04,10.62,9.3,1);
    gate.arcade(s>0?17:-24,119,2);
    ctx.physics.circle(10.5*s,120,3.48,-1,24,'gate');
    ctx.physics.circle(30*s,120,3.13,-1,17,'gate');
    for(const x of [14,17,20.5,24,27])ctx.lighting.lamp(x*s,8.5,121.1,5.2);
    for(const side of [-1,1]){
      gate.block(5.2*s,4.76,120+1.68*side,2.85,7.22,.149,slate,0,1);
      for(const x of [3.78,6.61]){
        gate.block(x*s,4.75,120+1.84*side,.275,7.76,.26,gold,1);
        gate.block(x*s,4.75,120+2.03*side,.071,7.51,.11,gold,2);
      }
      if(s>0)gate.block(0,9.29,120+1.84*side,13.7,1.23,.11,slate,3);
    }
    gate.block(5.2*s,10.3,120+1.68,3.14,1.38,.21,stone,0,5);
    ctx.lighting.pool(s*8,124,11,[246,119,47],.88);
  }
  const lace=new THREE.TorusGeometry(6.33,.086,6,56,Math.PI);
  gate.add(lace,gold,0,10.25,121,1,0,2);
  for(let i=0;i<19;i++){
    const a=(i+1)*Math.PI/20,x=6.43*Math.cos(a),h=10.25+6.43*Math.sin(a);
    const height=.62+.83*Math.sin(a)**3+(i%2?.78:0);
    gate.drum(x,120,h,.072,height,gold,1);
    gate.add(orb,gold,x,h+height,120,.17,0,2);
  }
  gate.add(new THREE.OctahedronGeometry(1),0xff5b9a,0,19.2,120,V(.8,1.41,.61),0,2);
  group.add(gate.mesh(mat));
  const spires=new Wing();
  spires.wing(0,-8,60,0,24);
  for(const s of [-1,1]){
    spires.tower(s*23,-4,0,5.8,36,19,1);
    spires.tower(s*32,1,0,3.4,22,14);
    spires.tower(s*11,-12,23,3.85,24,15,2);
  }
  spires.tower(0,-10,25,7.4,36,26);
  const silhouette=spires.mesh(mat);
  for (const [x,z,scale] of [[-123,-365,1.24],[131,-368,1.08],[-372,164,1.15],[355,167,.94],[111,376,1.07],[-264,310,.8]]){
    const m=silhouette.clone(); m.position.set(x,(Math.hypot(x,z)-338)*.35-3,z);
    m.scale.setScalar(scale); m.rotation.y=Math.atan2(-x,-z); group.add(m);
  }
  const ornament=expandCourt(ctx,group,Wing,mat,villas(ctx,group,mat));
  ctx.scene.add(group); (ctx.reflectExtra ??= []).push(group);
  return {group, silhouette, fanfare:uniforms.fanfare, update(dt,t){
    ornament();
    uniforms.clock.value=t;tick(t);
    uniforms.power.value=ctx.atmo.get('architecture') ? Math.max(.16,ctx.lighting.uniforms.festivalPower.value) : .1;
  }};
}
