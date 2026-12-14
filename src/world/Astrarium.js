// The north clock is readable from the entrance. The dial has its own enamel
// texture so the tracery and hour markers survive minification during flyovers.
import * as THREE from 'three';
import { canvasTexture, TAU } from '../utils/util.js';

function enamel(){
  return canvasTexture(1024,1024,(c,w,h)=>{
    c.translate(w/2,h/2);
    const glow=c.createRadialGradient(0,0,0,0,0,505);
    for(const [stop,col] of [[0,'#fff5ab'],[.17,'#d16882'],[.41,'#732873'],[.62,'#1c83ab'],[.68,'#123259'],[.84,'#141335'],[1,'#573249']])glow.addColorStop(stop,col);
    c.fillStyle=glow;c.fillRect(-512,-512,1024,1024);
    const ring=(r,color,line)=>{c.strokeStyle=color;c.lineWidth=line;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();};
    const line=(x,y,X,Y,col,width)=>{c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();};
    for(let i=0;i<24;i++){
      c.rotate(TAU/24);
      c.beginPath();c.moveTo(0,-85);c.bezierCurveTo(-36,-180,-50,-222,0,-308);
      c.bezierCurveTo(50,-222,36,-180,0,-85);
      c.fillStyle=i%2?'#227bb8':'#9e5298';c.fill();
      c.strokeStyle='#ffba75';c.lineWidth=5;c.stroke();
      c.beginPath();c.ellipse(0,-222,12,42,0,0,TAU);c.fillStyle='#ffdbb0';c.fill();
    }
    for(let j=0;j<120;j++){
      line(0,-464,0,j%5?-450:-434,'#ffd588',j%5?2:6);c.rotate(TAU/120);
    }
    c.textAlign='center';c.textBaseline='middle';
    c.font='bold 73px Georgia,serif';c.fillStyle='#ffeeb2';
    for(const n of ['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']){
      c.fillText(n,0,-386);c.rotate(TAU/12);
    }
    for(const r of [60,89,313,335,429,467,485,505])ring(r,'#ffbc5c',r===313?12:5);
  },{aniso:8});
}

export function astrarium(court,group){
  const C=44,z=-117.3,gold=0xffbb55, blue=0x1c1442;
  const rim=(r,w,d,col,k)=>court.add(new THREE.TorusGeometry(r,w,7,96),col,0,C,z+d,1,0,k);
  court.block(0,36,-124,18,24,12.5,blue,0,5,4);
  court.add(new THREE.CylinderGeometry(9,9,6,48).rotateX(Math.PI/2),blue,0,C,z-3.21,1,0,1);
  for(const [r,w,d,k] of [[9,.22,0,2],[8.65,.29,.1,1],[8.25,.11,.12,2],[5.43,.055,.16,2],[1.48,.11,.27,1]])rim(r,w,d,gold,k);
  const point=new THREE.OctahedronGeometry(1);
  for(let i=0;i<60;i++){
    const a=TAU*i/60,main=i%5===0;
    court.add(point,main?0xffdf85:0xbff7ff,Math.sin(a)*9.39,C+Math.cos(a)*9.39,z,
      main?new THREE.Vector3(.51,1.05,.34):.16,0,2);
  }
  for(const s of [-1,1]){
    court.tower(s*10.8,-118,24,1.95,22,14);
    court.tower(s*18.3,-128,24,2.22,16,17,1);
    for(const dy of [0,2]){
      const path=new THREE.CubicBezierCurve3(new THREE.Vector3(10*s,36+dy,-119),new THREE.Vector3(13*s,46+dy,-119),
        new THREE.Vector3(21*s,28+dy,-116),new THREE.Vector3(23*s,40+dy,-115));
      court.add(new THREE.TubeGeometry(path,24,.24,6),gold,0,0,0,1,0,2);
    }
    for(let i=0;i<5;i++){
      const x=s*(2.3+i*1.57),H=5+Math.cos(i*.69)*2.8;
      court.drum(x,-116.6,23,.16,H,gold,1);
      court.add(point,0x78eaff,x,23+H,-116.6,new THREE.Vector3(.54,1.25,.54),0,2);
    }
  }
  const dial=new THREE.Group();dial.position.set(0,C,z+.05);group.add(dial);
  const face=new THREE.Mesh(new THREE.CircleGeometry(8.29,96),new THREE.MeshBasicMaterial({map:enamel(),color:new THREE.Color(2.4,2.05,1.75)}));
  dial.add(face);
  function hand(len,w,depth){
    const s=new THREE.Shape();
    s.moveTo(0,len);s.lineTo(-w,len*.76);s.lineTo(-.27*w,len*.65);s.lineTo(-.36*w,0);
    s.lineTo(0,-1.76);s.lineTo(.36*w,0);s.lineTo(.27*w,len*.65);s.lineTo(w,len*.76);s.closePath();
    const o=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:.095,bevelSize:.05,bevelThickness:.055,bevelSegments:2}),
      new THREE.MeshBasicMaterial({color:new THREE.Color(4,2.86,1.04)}));
    o.position.z=depth;dial.add(o);return o;
  }
  const hours=hand(5,.6,.37),minutes=hand(7.16,.34,.64);
  court.add(point,0xffc586,0,C,z+1,.82,0,2);
  return t=>{
    const turn=TAU*(.15+t/240);
    hours.rotation.z=TAU/6-turn/12;
    minutes.rotation.z=-turn;
  };
}
