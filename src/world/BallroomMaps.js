// Radial enamel motifs shared by the lancets, ceiling and woven runner.
import * as T from 'three';
import { canvasTexture, mulberry32, TAU } from '../utils/util.js';
import { tex } from '../utils/textures.js';

const cream='#fff1c4', gold='#d9a05d', ink='#141737';
function circle(g,x,y,r,c,d=1){
  g.lineWidth=d;g.strokeStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.stroke();
}
function star(g,x,y,r,col,n=4){
  g.fillStyle=col;g.beginPath();
  for(let i=0;i<n*2;i++){
    const a=i*Math.PI/n,s=i%2?r*.27:r;
    g.lineTo(x+s*Math.cos(a),y+s*Math.sin(a));
  }
  g.closePath();g.fill();
}
function iris(g,x,y,r,n,base,glint){
  g.save();g.translate(x,y);g.scale(r/100,r/100);
  for(const [rad,c,d] of [[100,ink,6],[97,gold,2],[92,cream,1],[81,gold,1],[28,cream,1]])
    circle(g,0,0,rad,c,d);
  for(let i=0;i<n;i++){
    g.rotate(TAU/n);
    const h=100/n;
    g.beginPath();g.moveTo(0,-14);g.bezierCurveTo(-h*1.9,-44,-h*1.7,-69,0,-88);
    g.bezierCurveTo(h*1.7,-69,h*1.9,-44,0,-14);
    const f=g.createLinearGradient(0,-85,0,-18);
    f.addColorStop(0,i%2?base:glint);f.addColorStop(1,cream);
    g.fillStyle=f;g.fill();g.strokeStyle=ink;g.lineWidth=2.3;g.stroke();
    g.strokeStyle=gold;g.lineWidth=1;g.stroke();star(g,0,-74,5,cream);
    g.rotate(Math.PI/n);star(g,0,-85,7,cream);g.rotate(-Math.PI/n);
  }
  star(g,0,0,36,cream,8);circle(g,0,0,16,gold,3);g.restore();
}
export function lancet(){
  return canvasTexture(512,1536,(g,w,h)=>{
    g.fillStyle=ink;g.fillRect(0,0,w,h);
    const rnd=mulberry32(719);
    g.save();
    g.beginPath();g.moveTo(20,1470);g.lineTo(20,249);g.arc(256,249,236,Math.PI,TAU);
    g.lineTo(492,1470);g.closePath();g.lineWidth=23;g.strokeStyle=gold;g.stroke();
    g.lineWidth=6;g.strokeStyle=cream;g.stroke();g.clip();
    const wash=g.createLinearGradient(0,0,0,h);
    for(const [t,c] of [[0,'#373b95'],[.26,'#be6897'],[.53,'#5965b8'],[.82,'#ffb997'],[1,'#d55269']])wash.addColorStop(t,c);
    g.fillStyle=wash;g.fillRect(0,0,w,h);
    for(let i=-1;i<=11;i++)for(let j=0;j<21;j++){
      const x=i*52+(j%2)*26,y=j*79;
      g.beginPath();g.moveTo(x,y-79);g.lineTo(x+26,y);g.lineTo(x,y+79);g.lineTo(x-26,y);g.closePath();
      g.fillStyle='rgba(255,241,209,'+(rnd()**2*.46)+')';g.fill();
      g.strokeStyle='#481f4b';g.lineWidth=3;g.stroke();
    }
    for(const x of [102,256,410]){
      for(const [s,l] of [[ink,18],[gold,8],[cream,2]]){
        g.beginPath();g.moveTo(x-72,1490);g.lineTo(x-72,641);g.quadraticCurveTo(x-72,545,x,489);
        g.quadraticCurveTo(x+72,545,x+72,641);g.lineTo(x+72,1490);
        g.strokeStyle=s;g.lineWidth=l;g.stroke();
      }
      for(const y of [677,1120,1344])iris(g,x,y,64,8,'#f58783','#5650aa');
    }
    iris(g,256,255,220,16,'#ff8b83','#72ffff');
    iris(g,256,888,138,12,'#ffbc43','#b42d77');
    for(const x of [46,466])for(let i=0;i<17;i++)star(g,x,265+i*72,17,cream);
    g.restore();
  },{aniso:8});
}
export function vault(){
  const sky=canvasTexture(1536,1536,(g,w,h)=>{
    const r=mulberry32(207),dark=g.createRadialGradient(768,768,24,768,768,860);
    dark.addColorStop(0,'#fca467');dark.addColorStop(.24,'#7e4468');dark.addColorStop(.58,'#2e386f');dark.addColorStop(1,'#0b1232');
    g.fillStyle=dark;g.fillRect(0,0,w,w);
    for(let i=0;i<860;i++)star(g,w*r(),h*r(),1+r()**6*8,cream);
    for(const d of [14,23,50,58]){
      g.strokeStyle=d===23?cream:gold;g.lineWidth=d===14?10:3;g.strokeRect(d,d,w-2*d,h-2*d);
    }
    g.save();g.translate(768,768);
    for(let i=0;i<24;i++){
      g.rotate(TAU/24);
      g.beginPath();g.ellipse(0,0,122,700,0,0,TAU);
      g.lineWidth=2;g.strokeStyle=gold;g.stroke();
      star(g,0,616,i%3?22:43,cream,8);
    }
    g.restore();
    iris(g,768,768,498,24,'#466aa4','#933c66');
    iris(g,768,768,244,16,'#b83062','#ffac43');
    for(const x of [235,1301])for(const y of [235,1301])iris(g,x,y,151,12,'#e88e56','#245994');
  },{repeat:[5,3]});
  return new T.MeshBasicMaterial({map:sky,color:new T.Color(.96,.84,.81)});
}
export function damask(){
  const rug=canvasTexture(768,768,(g,w,h)=>{
    const r=mulberry32(517),grad=g.createLinearGradient(0,0,w,0);
    for(const [t,s] of [[0,'#661037'],[.25,'#a00e3b'],[.5,'#c31743'],[.75,'#a00e3b'],[1,'#661037']])grad.addColorStop(t,s);
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    for(const s of [-1,1])for(const d of [244,256,346,356,376]){
      g.fillStyle=gold;g.fillRect(w/2+s*d,0,4,h);
    }
    for(let i=0;i<8;i++){
      for(const x of [84,684])iris(g,x,i*96+48,39,8,'#c73543','#fe9942');
      for(const x of [173,595])star(g,x,i*96+48,23,'#d55555');
    }
    g.globalAlpha=.38;iris(g,384,384,180,16,'#ff981c','#a42345');
    for(let i=0;i<27000;i++){
      g.globalAlpha=r()*.2;g.fillStyle=i%2?ink:cream;g.fillRect(w*r(),h*r(),1,3);
    }
  },{repeat:[1,7.5],aniso:16});
  return new T.MeshStandardMaterial({map:rug,roughness:.8,emissive:0x390613});
}

// Bake table, pedestal and chair contact shadows separately from the tile UV.
// Project the reflected sightline onto the window bays and chandelier planes.
// This doesn't render a second view of the kingdom for every frame.
export function marbleFloor(glass,tables){
  const occ=canvasTexture(1536,1024,(g,w,h)=>{
    g.fillStyle='#ffffff';g.fillRect(0,0,w,h);
    g.scale(w/56,h/36);g.translate(28,146);
    function shadow(x,z,rx,rz,a){
      g.save();g.translate(x,z);g.scale(rx,rz);
      const t=g.createRadialGradient(0,0,0,0,0,1);
      t.addColorStop(0,'rgba(0,0,0,'+a+')');t.addColorStop(.55,'rgba(0,0,0,'+a*.76+')');t.addColorStop(1,'rgba(0,0,0,0)');
      g.fillStyle=t;g.fillRect(-1,-1,2,2);g.restore();
    }
    for(const [x,z] of tables){
      shadow(x,z,3.6,3.6,.82);
      for(let i=0;i<8;i++)shadow(x+2.41*Math.sin(i*TAU/8),z+2.41*Math.cos(i*TAU/8),.64,.64,.77);
    }
    for(const s of [-1,1]){
      for(const z of [-117.5,-127,-138.8])shadow(s*4.11,z,1.32,1.32,.89);
      for(const z of [-112,-121,-130,-142])shadow(s*5.6,z,2.18,2.18,.9);
      shadow(s*28,-128,3,31,.74);
    }
    for(const a of [[0,-142,8,4,.8],[25,-124,2.6,11,.84],[-22,-120,2.4,9,.76],[-17,-138,7,4,.77],[20,-145,4,2,.87]])shadow(...a);
  },{srgb:false});
  const mat=new T.MeshStandardMaterial({map:tex.marble(),roughness:.19,metalness:.22,envMapIntensity:.57});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.bay={value:glass};shader.uniforms.contact={value:occ};
    shader.vertexShader='varying vec3 hallP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nhallP=(modelMatrix*vec4(position,1.)).xyz;');
    shader.fragmentShader='varying vec3 hallP; uniform sampler2D bay,contact;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 st=hallP.xz+vec2(28.,146.);
      vec2 tile=vec2(st.x+st.y,st.x-st.y)/2.56;
      vec2 ds=abs(fract(tile)-.5);
      float line=smoothstep(.481,.495,max(ds.x,ds.y));
      float k=mod(floor(tile.x)+floor(tile.y),2.);
      float ao=texture2D(contact,vec2(st.x/56.,1.-st.y/36.)).r;
      vec3 mar=texture2D(map,st*.21).rgb;
      vec3 tint=mix(vec3(.2,.125,.235),vec3(.047,.044,.104),k);
      diffuseColor.rgb=mix(tint*(.46+.79*mar),vec3(.53,.29,.076),line)*ao;
    `).replace('#include <emissivemap_fragment>',`
      vec3 D=reflect(normalize(hallP-cameraPosition),vec3(0.,1.,0.));
      vec3 B=hallP+D*((sign(D.x)*27.3-hallP.x)/(abs(D.x)<.001?.001:D.x));
      vec2 bp=vec2((mod(B.z+146.,6.)-3.)/4.7+.5,(B.y-1.08)/11.4);
      vec3 glow=texture2D(bay,clamp(bp,0.,1.),2.2).rgb;
      glow*=step(.0,min(bp.x,bp.y))*step(max(bp.x,bp.y),1.)*step(abs(B.z+128.),18.);
      vec2 L=hallP.xz+D.xz*(9.4/max(D.y,.004));
      float ring=length(vec2(L.x,mod(L.y+125.5,10.)-5.));
      float candle=(.25*exp(-.4*ring*ring)+.36*exp(-5.*abs(ring-2.)))*step(abs(L.y+130.),15.);
      vec2 pane=vec2((mod(st.y,6.)-3.)/4.8+.5,(28.-abs(hallP.x))/12.);
      vec3 pool=texture2D(bay,clamp(pane,0.,1.),.7).rgb;
      pool*=smoothstep(.0,.17,pane.y)*(1.-smoothstep(.59,1.,pane.y));
      vec2 flame=hallP.xz+D.xz*(3.34/max(.001,D.y));
      vec2 pair=vec2(abs(flame.x)-4.11,mod(flame.y+132.,10.2)-5.1);
      float fire=exp(-1.57*dot(pair,pair))*step(abs(flame.y+128.),15.);
      totalEmissiveRadiance+=ao*(vec3(.91,.38,.142)*fire+.36*glow+candle*vec3(1.,.57,.23)+pool*.28);
    `);
  };
  return mat;
}
