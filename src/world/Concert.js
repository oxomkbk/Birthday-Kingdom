// The north station opens onto a gilded shell stage. The screen, reflection and audience
// share a single audio envelope. No video decoder or separate reflection camera.
import * as THREE from 'three';
import { Kit, group } from './LawnParty.js';
import { textPlane } from './props.js';
import { TAU, FONT_CALLI, mulberry32 } from '../utils/util.js';

const V=(...p)=>new THREE.Vector3(...p);
const gold=0xf7b950, cream=0xffde92, rose=0xff548f, ink=0x180e29, lilac=0xb7a2ff;
const songs=[['celebration','生日快乐 · 水晶钟琴'],['finale','生日快乐 · 盛典合奏'],['romantic','玫瑰夜曲'],['wish','星空心愿']];
const tube=(curve,r,n=64)=>new THREE.TubeGeometry(curve,n,r,6);
const vertexShader=`varying vec2 vUv;
 void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
function display(uniforms,reflection=false){
  return new THREE.ShaderMaterial({uniforms,vertexShader,transparent:reflection,depthWrite:!reflection,
    blending:reflection?THREE.AdditiveBlending:THREE.NormalBlending,
    fragmentShader:`varying vec2 vUv;uniform float time,pulse;
    float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.00583))));}
    void main(){
      vec2 q=vUv-.5; float t=time*.38;
      ${reflection?`float n=hash(floor(vUv*vec2(130.,870.)));
      q.x+=.012*n+.009*sin(q.y*450.); q.y=.5-vUv.y;
      float fade=smoothstep(0.,.53,vUv.y)*smoothstep(0.,.21,.5-abs(q.x))*(.06+.12*n);`:'float fade=1.;'}
      float w=sin(q.x*12.+t*3.)*.07+sin(q.x*17.-t)*.06;
      float ray=.5+.5*cos(q.x*58.+w*7.+t);
      vec3 silk=mix(vec3(.92,.09,.32),vec3(.12,.22,1.),.5+.48*sin(8.*q.x+t));
      vec3 col=vec3(.027,.005,.078)+silk*(.2+ray*.31+pulse*.33)*exp(-3.*abs(q.y-w));
      for(int i=0;i<4;i++)col+=silk*.32*exp(-116.*abs(q.y+.24+w*.72+float(i)*.029));
      vec2 st=vUv*vec2(72.,31.);float seed=hash(floor(st));
      col+=vec3(2.8,1.64,.77)*smoothstep(.9,1.,seed)*pow(max(0.,1.-2.*length(fract(st)-.5)),4.)*(.7+.4*sin(t*6.+seed*210.));
      float bar=hash(vec2(floor(abs(q.x)*74.),floor(time*6.)));
      col+=vec3(1.4,.79,.28)*step(vUv.y,.022+bar*.14*(pulse+.3))*step(.17,fract(q.x*74.));
      gl_FragColor=vec4(col,fade);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
}

export class Concert {
  constructor(c){
    this.ctx=c;
    const root=this.root=group(c.scene,0,0,-265);
    root.name='皇家露天音乐厅';
    const k=new Kit(c.fair.mats);
    this.u={time:{value:0},pulse:{value:.3}};
    this.bins=new Uint8Array(128);
    this.index=0;
    c.bus.on('zone',z=>{if(z.id==='concert')this.index=0;});
    k.box(ink,0,1.17,-4,55,2.34,17);
    c.physics.box(0,-269,27.5,8.5,0,-1,3,'stage');
    k.box(0x651541,0,1.16,7.5,7.6,2.32,6);
    c.physics.box(0,-257.5,3.8,3,0,-1,2.4,'stage');
    for(const y of [.23,1.96,2.25]){
      k.box(cream,0,y,4.53,55,.095,.11,2);
      k.box(rose,0,y,10.54,7.6,.085,.1,2);
      for(const s of [-1,1]) k.box(cream,3.82*s,y,7.5,.1,.095,6,2);
    }
    // Scalloped proscenium, chasing bulbs and fan-shaped side panels.
    for(let j=0;j<4;j++){
      const rx=16.4+j*2.53,ry=18.2+j*1.22,z=-5-j*.52;
      const pts=Array.from({length:65},(_,i)=>V(rx*Math.cos(i*Math.PI/64),2.33+ry*Math.sin(i*Math.PI/64),z));
      k.add(tube(new THREE.CatmullRomCurve3(pts),.36),gold,0,0,0,1,1);
      k.add(tube(new THREE.CatmullRomCurve3(pts),.077),j%2?rose:cream,0,0,.359,1,2);
      for(const p of pts)k.light(p.x,p.y,p.z+.38,.165,cream);
    }
    const screen=new THREE.Mesh(new THREE.PlaneGeometry(28,12.8),display(this.u));
    screen.position.set(0,10.45,-4.6); root.add(screen);
    const reflection=new THREE.Mesh(new THREE.PlaneGeometry(40,32),display(this.u,true));
    reflection.position.set(0,.048,20); reflection.rotation.x=-Math.PI/2; root.add(reflection);
    this.title=textPlane('生日快乐',21,3.45,{cw:2048,ch:336,font:FONT_CALLI,size:246,weight:400,color:'#ffeab9',glowBlur:16,intensity:3.3});
    this.title.position.set(0,12.77,-4.52); root.add(this.title);
    const sub=textPlane('H A P P Y     B I R T H D A Y',15,1.24,{size:64,color:'#fff1cd',intensity:2.5});
    sub.position.set(0,9.84,-4.51);root.add(sub);
    const ring=new THREE.TorusGeometry(1,.086,6,24),speaker=new THREE.CylinderGeometry(.87,1,.27,20).rotateX(Math.PI/2);
    for(const s of [-1,1]){
      k.box(gold,s*14.14,10.45,-4.7,.28,13.32,.48,1);
      const fill=new THREE.PointLight(s===1?0xff80ae:0x89a6ff,130,25,1.52);
      fill.position.set(s*5.7,6.2,10.9);root.add(fill);
      k.box(gold,0,10.45+s*6.52,-4.7,28,.26,.48,1);
      for(let j=0;j<6;j++){
        const x=s*(15.64+2.13*j),h=15.2-j*1.37;
        k.box(ink,x,2.34+h/2,-2.1,1.82,h,1);
        for(let i=0;i<10;i++) k.box(i%4===0?cream:j%2?rose:lilac,x,2.8+h*i/10,-1.57,1.35,h*.071,.07,2);
      }
      for(const x of [11.5,24.6]){
        k.box(0x0d0b18,x*s,5.87,2,3.05,7,2);
        for(let j=0;j<3;j++){
          const y=3.66+2.25*j;
          k.add(speaker,0x3d3054,x*s,y,3.07);
          k.add(ring,j%2?rose:lilac,x*s,y,3.15,.97,2);
          k.add(speaker,ink,x*s,y,3.19,.47,1);
        }
      }
      for(let i=0;i<=8;i++){
        const x=s*(4.4+i*.45),y=17.33+Math.sin(i/8*Math.PI)*1.54;
        k.disk(gold,x,y,-4.5,.11,(y-17)*2,1);k.light(x,2*y-17,-4.5,.15);
      }
      for(const a of [2.44,2.8]) k.box(gold,s*a,.089,20,.057,.052,31,2);
    }
    const star=new THREE.Shape();
    for(let j=0;j<10;j++){const r=j%2?1.08:2.38; star[j?'lineTo':'moveTo'](r*Math.sin(j*TAU/10),r*Math.cos(j*TAU/10));}
    k.add(new THREE.ExtrudeGeometry(star,{depth:.6,bevelSize:.09,bevelThickness:.1}),cream,0,19.78,-4.5,1,2);
    k.box(0x471131,0,.054,20.5,4.66,.064,30);
    k.box(ink,0,.55,32,2.1,1.1,.83);
    k.box(gold,0,1.14,32,2.2,.11,.91,1);
    for(let j=-4;j<=4;j++) k.light(j*.205,1.21,32,.083,j%2?lilac:rose);
    c.physics.box(0,-233,1.05,.43,0,-1,1.12,'mix');
    for(const z of [-232,-251]){
      c.interact.add({pos:V(0,1,z),radius:4.8,label:()=>'为今晚点歌 · 下一首 '+songs[(this.index+1)%4][1],icon:'🎤',action:()=>this.request()});
    }
    k.finish(root);
    this.band=c.fair.guests.map((guest,i)=>{
      const performer=guest.clone();
      performer.position.set((i-1)*6,2.39,i===1?7:1);performer.scale.setScalar(i===1?1.96:1.55);
      root.add(performer);return performer;
    });
    this.audience();
  }
  audience(){
    const rng=mulberry32(7328), count=108;
    const k=new Kit(this.ctx.fair.mats);
    const ball=new THREE.SphereGeometry(1,8,6),hat=new THREE.ConeGeometry(.17,.41,7);
    const sticks=new THREE.InstancedMesh(new THREE.CylinderGeometry(.04,.04,.73,5),new THREE.MeshBasicMaterial(),count);
    const shade=new THREE.InstancedMesh(new THREE.PlaneGeometry(1.77,1.16).rotateX(-Math.PI/2),
      new THREE.ShaderMaterial({
        transparent:true,depthWrite:false,
        vertexShader:`varying vec2 p;void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
        fragmentShader:`varying vec2 p;void main(){gl_FragColor=vec4(.034,.004,.05,.88*exp(-dot(p,p)*17.));}`
      }),count);
    for(let i=0;i<count;i++){
      const side=i%2?1:-1,x=side*(6+Math.floor(i/2)%9*1.62+rng()*.63),z=9+Math.floor(i/18)*3+rng()*1.24;
      const h=1+rng()*.45,c=[rose,cream,lilac,0x73dcfe,0xff9e90][i%5];
      const coat=[0x9d335a,0x49337a,0x286277,0xbf7743,0x744181][Math.floor(rng()*5)];
      k.add(ball,coat,x,h*.51,z,[.34,h*.32,.27]);
      for(const side of [-1,1]){
        k.add(ball,0x241438,x+side*.147,h*.185,z,[.122,h*.19,.15]);
        k.add(ball,0xffcf99,x+side*.15,.067,z-.05,[.142,.071,.182]);
        k.add(ball,coat,x+side*.345,h*(side>0?.83:.55),z,[.108,h*.301,.112],0,0,.14,side>0?-.2:.3);
      }
      k.add(ball,0xf1cbb2,x+.39,h*1.09,z,.12);
      k.add(ball,i%3?0xe1b6ad:0x956170,x,h,z,.42);
      k.add(ball,0x2b1643,x,h+.16,z+.06,[.45,.34,.432]);
      k.add(hat,c,x,h+.58,z);
      k.light(x,h+.8,z,.064,c);
      const p=V(x+.39,h+.15,z);
      sticks.setMatrixAt(i,new THREE.Matrix4().makeTranslation(...p));
      shade.setMatrixAt(i,new THREE.Matrix4().makeTranslation(x,.034,z));
      sticks.setColorAt(i,new THREE.Color(c).multiplyScalar(2.6));
    }
    const groupNear=this.crowd=group(this.root);
    k.finish(groupNear);groupNear.add(sticks,shade);
    sticks.material.onBeforeCompile=s=>{
      Object.assign(s.uniforms,this.u);
      s.vertexShader='uniform float time,pulse;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        vec3 transformed=position;
        float ph=time*3.+instanceMatrix[3].x*.38+instanceMatrix[3].z*.2;
        transformed.x+=sin(ph)*(.33+position.y)*.59;
        transformed.y+=.3+pulse*.38+sin(ph*.56)*.08;`);
    };
  }
  request(){
    const c=this.ctx;
    if(c.ceremony.running||this.delay>0)return;
    this.delay=1.65; this.index=(this.index+1)%songs.length;
    const [mode,title]=songs[this.index];
    c.audio.setMusic(mode);
    c.ui.toast('🎶 正在为你演奏「'+title+'」');
    c.progress.activity('requestConcert');
    if(!c.atmo.get('reduceFlash')&&!c.atmo.get('reduceMotion')&&!c.reduceMotion)c.ambientShow.celebrate();
  }
  update(dt){
    const c=this.ctx;
    this.delay=Math.max(0,(this.delay||0)-dt);
    const eye=c.camera.position;
    const behindPalace=eye.z>0 && eye.y<32 && Math.abs(eye.x)<30;
    this.root.visible=!behindPalace&&eye.distanceToSquared(this.root.position)<370**2;
    if(!this.root.visible)return;
    const near=this.crowd.visible=c.camera.position.distanceToSquared(this.root.position)<133**2;
    if(this.name!==c.config.data.name){
      this.name=c.config.data.name;
      this.title.userData.setText(this.name+' · 生日快乐');
    }
    const calm=c.reduceMotion||c.atmo.get('reduceMotion')||c.atmo.get('reduceFlash');
    if(calm){this.u.pulse.value=.2;return;}
    if(!near)return;
    const t=this.u.time.value+=dt;
    let energy=0;
    if(c.audio.meter){
      c.audio.meter.getByteFrequencyData(this.bins);
      for(let i=0;i<18;i++)energy+=this.bins[i]/3200;
    }
    this.u.pulse.value+=(Math.min(1,energy+.18*(1+Math.sin(t*6)))-this.u.pulse.value)*Math.min(1,dt*12);
    this.band.forEach((o,i)=>{
      o.rotation.z=.13*Math.sin(t*3+i);
      o.position.y=2.38+this.u.pulse.value*.37+.16*Math.abs(Math.sin(t*3+i));
    });
  }
}
