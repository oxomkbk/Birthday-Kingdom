import * as T from 'three';
import { Craft, sculpture, v, brass, lapis, ivory, ruby } from './Regalia.js';
import { instanced, mat4, roseGeometry } from './props.js';
import { materials } from './materials.js';
import { TAU, canvasTexture, mulberry32 } from '../utils/util.js';

function silk(){
  const banner=canvasTexture(1536,256,(g,w,h)=>{
    const dye=g.createLinearGradient(0,0,0,h);
    for(const [u,tone] of [[0,'#410e36'],[.13,'#a82252'],[.32,'#89183f'],[.83,'#570c35'],[1,'#ce4263']])dye.addColorStop(u,tone);
    g.fillStyle=dye;g.fillRect(0,0,w,h);
    g.fillStyle='#ffbb55';
    for(const y of [0,19,234,247])g.fillRect(0,y,w,y%2?5:9);
    g.fillStyle='#ffebaf';
    g.font='italic 182px "Palatino Linotype",Georgia,serif';
    g.textAlign='center';g.textBaseline='middle';
    g.shadowColor='#28052f';g.shadowBlur=8;g.shadowOffsetY=6;
    g.fillText('Happy Birthday',768,122,1192);
    g.shadowBlur=0;
    for(let i=0;i<2;i++){
      g.save();g.translate(i?1437:99,126);
      for(let j=0;j<4;j++){
        g.beginPath();g.ellipse(0,30,5,26,0,0,TAU);g.fill();g.rotate(Math.PI/2);
      }
      g.restore();
    }
  });
  const g=new T.PlaneGeometry(1,1,64,6),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const t=p.getX(i)*2,y=p.getY(i);
    p.setXYZ(i,t*3.25,8.37-.81*t*t+y*1.12,48.67-.27*t*t+.068*Math.cos(t*4.7)+.087*y);
  }
  g.computeVertexNormals();
  const m=new T.MeshStandardMaterial({map:banner,emissiveMap:banner,emissive:0xffffff,emissiveIntensity:.94,roughness:.47});
  const ribbon=new T.Mesh(g,m);ribbon.userData.baked=true;
  return ribbon;
}

export function buildGate(c,swans){
  const gate=new T.Group(),k=new Craft(),random=mulberry32(10134);
  gate.name='天鹅花门';c.scene.add(gate);
  const blooms=[],colors=[],placements=[],bases=[];
  const seat=new Craft();
  seat.turn([[1.09,0],[1.09,.22],[.93,.32],[.91,.47],[.78,.65],[.73,1.39],[.96,1.6],[1.14,1.68],[1.15,1.93],[.001,1.93]],lapis,0,.03,52);
  for(const [y,r,d] of [[.13,1.09,.06],[.41,.932,.048],[.66,.788,.072],[1.44,.81,.06],[1.69,1.12,.08],[1.89,1.15,.054]])seat.ring(r,y,d);
  for(let j=0;j<20;j++){
    const a=j*TAU/20;
    seat.gem(j%2?brass:0x4db6da,.788*Math.sin(a),1.05,.788*Math.cos(a),[.106,.346,.101],.83,.46,a);
    seat.dot(ivory,1.15*Math.sin(a),1.8,1.15*Math.cos(a),.062,0,1.36);
  }
  for(const s of [-1,1]){
    const x=s*4.94,z=49.84;
    bases.push(mat4(x,0,z));placements.push(mat4(x,1.93,z,-Math.PI*(s>0?.89:.11),1.38));
    c.physics.circle(x,z,1.1,-1,3,'herald');
    c.lighting.lamp(x,1.72,z,4.2,0xffc67a);
    c.lighting.pool(x,z,4.8,[221,56,103],.9);
    // Gilt stems, cut glass drops and floral clusters wrap the arch.
    for(let row=0;row<2;row++){
      const path=[];
      for(let j=0;j<=35;j++){
        const u=j/35,a=u*Math.PI*.5,twist=u*14+row*Math.PI;
        const p=v(s*(5.16+.34*Math.sin(twist))*Math.cos(a),
          .84+Math.sin(a)*(7.64+.29*Math.sin(twist)),48.13+.24*Math.cos(twist)-.49*Math.max(0,(j-22)/6));
        path.push(p);
        if(j>3&&j<32){
          k.dot(j%2?0xffbe66:0xffedc5,p.x,p.y,p.z,.053,0,2.3);
          if(j<25&&(j%6===0||j===16||j===17||j===22)){
            for(let f=0;f<4;f++){
              blooms.push(mat4(p.x+(random()-.5)*.71,p.y+(random()-.5)*.62,p.z-.07+random()*.08,
                random()*.33,.53+random()*.52,1.48+(random()-.5)*.44,(random()-.5)*.72));
              colors.push(new T.Color([0xff6374,0xffbac5,0xfff2d2,0xe52463][f]));
            }
          }
        }
      }
      k.wire(path,.032,brass,1,.42,58);
    }
    for(let j=0;j<5;j++){
      const x=s*(3.24+j*.24),y=7.43-j*.3,h=.57+1.08*(1-j/5);
      k.wire([[x,y,48.44],[x,y-h,48.44]],.012,brass,1,.65,2);
      k.gem(j%2?0xfdb358:0xffcecc,x,y-h,48.44,[.078,.211,.078],.28,1.17);
      k.dot(ivory,x,y-h+.22,48.44,.044,0,1.7);
    }
    k.wire([[s*2.88,7.35,48.34],[s*3.48,7.6,48.23],[s*3.81,8.31,48.19],[s*3.46,8.26,48.17],[s*3.8,7.76,48.14],[s*4.68,7.74,48.1]],.059,brass,1,.28,36);
    k.wire([[0,8.85,48.77],[s*.65,9.38,48.53],[s*1.12,9.07,48.37],[s*1.42,9.17,48.25],[s*1.64,8.62,48.42]],.06,brass,1,.35,24);
    for(let j=0;j<13;j++)k.dot(0xffdd86,s*j*.242,8.987-.77*(j/13)**2,48.65,.044,0,1.44);
  }
  k.gem(brass,0,9.343,48.54,[.32,.6,.14],1,.65);
  k.gem(0xd4204e,0,9.343,48.661,[.196,.389,.1],.32,.93);
  const birds=sculpture(swans.fine,placements,true);
  gate.add(silk(),sculpture(k.done()),sculpture(seat.done(),bases,true),
    birds,instanced(roseGeometry(1),materials().roseWhite,blooms,{colors,receive:true}));
  // Use one physical sculpture per pool. Towers of water rise behind the wings.
  const fleet=[];
  for(let j=0;j<8;j++){
    const a=(j+.5)*TAU/8;
    fleet.push(mat4(Math.sin(a)*27.33,.236,Math.cos(a)*27.33,a+(j%2?0:Math.PI),1.57));
  }
  const corps=sculpture(swans.small,fleet);
  corps.name='镜池天鹅';c.scene.add(corps);
  return (t)=>{
    const p=c.camera.position;
    birds.geometry=c.photoMode?.active||p.x**2+p.y**2+(p.z-50)**2<43**2?swans.fine:swans.small;
    gate.visible=p.x**2+(p.z-50)**2<212**2;
    corps.visible=p.lengthSq()<176**2;
    corps.position.y=.056*Math.sin(t*.81);
  };
}
