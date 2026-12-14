// Parabolic sheets of water in the eight mirror pools. One indexed ribbon
// and one spray pass share the same choreography and world-space trajectory.
import * as THREE from 'three';
import { TAU, mulberry32 } from '../utils/util.js';
const vertex=`
  attribute vec4 jet;
  uniform float t,show,scale;
  varying vec3 hue;
  varying vec2 ribbon;
  void main(){
    float angle=jet.x, offset=jet.y, index=jet.z, signDir=jet.w;
    float envelope=1.-abs(offset)*.71;
    float swell=.5+.5*sin(1.82*t-angle*4.+signDir*.5);
    float phase=.5+.5*cos(2.3*t+offset*3.4+angle*2.);
    float pulse=mix(.64+1.77*swell,2.6+4.35*phase,show);
    float h=.55+envelope*pulse*(signDir<0.?.62:1.);
    float duration=sqrt(h*8./9.81);
    float u=position.x;
    #ifdef FOAM
      u=fract(t/duration+u);
    #endif
    float radial=27.41+signDir*(u-.5)*3.56;
    float a=angle+signDir*(u-.5)*(.079+.012*sin(t+index));
    vec3 p=vec3(radial*sin(a),.226+4.*h*u*(1.-u),radial*cos(a));
    vec3 axis=vec3(sin(a),0.,cos(a));
    vec3 tangent=signDir*(3.56*axis+vec3(axis.z,0.,-axis.x)*2.16);
    tangent.y=4.*h*(1.-2.*u);
    vec3 side=normalize(cross(tangent,normalize(p-cameraPosition)));
    float spread=pow(u,3.);
    float w=.045+.052*spread+.019*show;
    #ifdef FOAM
      p+=position.y*(w+.245*spread)*side;
      p.y+=position.z*.26*spread;
    #else
      p+=w*position.y*side;
    #endif
    vec4 mv=viewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*mv;
    float k=.5+.5*sin(a*3.+t*.68+offset*.9);
    hue=mix(vec3(.24,1.27,1.92),vec3(1.96,.34,.94),k);
    hue=mix(hue,vec3(2.,1.12,.42),.61*phase*phase);
    ribbon=vec2(u*duration-t+index*.7,position.y);
    #ifdef FOAM
      gl_PointSize=clamp(scale*(.039+abs(position.y)*.045)/max(1.,-mv.z),1.05,9.);
    #endif
  }`;
function layer(uniforms,spray){
  const random=mulberry32(17519),geo=new THREE.BufferGeometry(),p=[],config=[],index=[];
  const steps=spray?39:27;
  for(let part=0;part<8;part++)for(let j=-5;j<=5;j++)for(const side of [-1,1]){
    if(side===-1&&j%2)continue;
    const angle=(part+.5)*TAU/8+j*.044;
    for(let n=0;n<=steps;n++){
      const i=p.length/3;
      for(let s=0;s<(spray?1:2);s++){
        config.push(angle,j*.2,j+part*11,side);
        if(spray)p.push(random(),random()*2-1,random()*2-1);
        else p.push(n/steps,s*2-1,0);
      }
      if(!spray&&n>0)index.push(i-2,i-1,i,i-1,i+1,i);
    }
  }
  geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  geo.setAttribute('jet',new THREE.Float32BufferAttribute(config,4));
  if(!spray)geo.setIndex(index);
  geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(),32);
  const mat=new THREE.ShaderMaterial({
    uniforms,defines:spray?{FOAM:1}:{},vertexShader:vertex,transparent:true,depthWrite:false,
    side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
    fragmentShader:`varying vec2 ribbon; varying vec3 hue;
      void main(){
        #ifdef FOAM
          float d=length(gl_PointCoord-.5);
          gl_FragColor=vec4(hue+.72,(1.-smoothstep(.04,.47,d))*.68);
        #else
          float f=fract(ribbon.x*9.);
          float speed=.71+.29*sin(6.28318*f);
          float edge=abs(ribbon.y);
          vec3 tint=hue+vec3(.72,.85,.89)*exp(-18.*edge);
          gl_FragColor=vec4(tint,speed*(1.-smoothstep(.22,.99,edge))*.84);
        #endif
      }`
  });
  mat.forceSinglePass=true;
  const o=spray?new THREE.Points(geo,mat):new THREE.Mesh(geo,mat);o.renderOrder=3;
  return o;
}
export class WaterBallet{
  constructor(c){
    this.c=c;this.u={scale:{value:900},t:{value:0},show:{value:0}};
    this.spray=layer(this.u,true);this.water=layer(this.u,false);
    c.plaza.group.add(this.water,this.spray);
  }
  update(dt,t,scale){
    const c=this.c,q=this.u,calm=c.reduceMotion||c.atmo.get('reduceMotion');
    const full=c.plaza.showT>0||(c.ambientShow.fanfare>0&&!c.ambientShow.calm);
    q.t.value+=dt*(calm?.22:1);
    q.scale.value=scale;
    q.show.value=THREE.MathUtils.damp(q.show.value,full&&!calm?.97:.08,1.45,dt);
    this.water.visible=c.camera.position.lengthSq()<180**2;
    this.spray.visible=this.water.visible&&c.quality.particleScale>.48;
  }
}
