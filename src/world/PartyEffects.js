import * as THREE from 'three';
import { mulberry32, TAU } from '../utils/util.js';
import { mat4, instanced } from './props.js';
import { materials } from './materials.js';

// The cake stage uses two static GPU buffers. Particle animation needs no per-frame data transfers.
export class PartyEffects {
  constructor(ctx, group) {
    this.ctx = ctx;
    const rnd = mulberry32(1922);
    const u = this.u = { time:{value:0}, pixelScale:{value:0}, intensity:{value:1} };
    const attributes = (count, position) => {
      const g = new THREE.BufferGeometry(), pos = [], seeds = [];
      for (let i = 0; i < count; i++) {
        pos.push(...position(i)); seeds.push(rnd(), rnd(), rnd(), rnd());
      }
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
      g.setAttribute('seed', new THREE.Float32BufferAttribute(seeds,4));
      return g;
    };
    const pedestals = [];
    const spray = attributes(2160, i => {
      const a = ((i%8)+.5)*TAU/8;
      const p = [18.6*Math.sin(a),1.48,18.6*Math.cos(a)];
      if(i<8) pedestals.push(mat4(...p));
      return p;
    });
    group.add(instanced(new THREE.CylinderGeometry(.18,.34,.56,12), materials().gold, pedestals));
    this.gold = new THREE.Points(spray,new THREE.ShaderMaterial({
      uniforms:u, depthWrite:false, transparent:true, blending:THREE.AdditiveBlending,
      vertexShader:`
        uniform float time,pixelScale,intensity; attribute vec4 seed;
        varying vec2 direction; varying float energy;
        void main(){
          float life = 1.25+1.26*seed.z;
          float f=fract(time/life+seed.w), t=f*life;
          float wave=.5+.5*cos((time-t)*1.73+abs(position.x)*.42);
          float h=(2.+wave*6.9)*(.32+.68*seed.z);
          vec2 v=normalize(position.xz)*(.8+seed.x*1.36)+vec2(cos(seed.y*6.28),sin(seed.y*6.28))*seed.x*1.68;
          vec3 p=position+vec3(v.x*t, .25+h*4.*f*(1.-f),v.y*t);
          vec4 mv=modelViewMatrix*vec4(p,1.);
          vec2 axis=(mat3(modelViewMatrix)*vec3(v.x,4.*h*(1.-2.*f)/life,v.y)).xy;
          direction=normalize(axis+vec2(.001));
          gl_Position=projectionMatrix*mv;
          gl_PointSize=clamp((.145+.14*seed.x)*pixelScale/max(2.,-mv.z),2.,16.);
          energy=(1.-smoothstep(.43,.92,f))*(.58+.42*wave)*intensity*smoothstep(1.75,6.,-mv.z);
        }`,
      fragmentShader:`
        varying vec2 direction; varying float energy;
        void main(){
          vec2 q=gl_PointCoord*2.-1.; q.y=-q.y;
          vec2 p=vec2(dot(q,direction),dot(q,vec2(direction.y,-direction.x)));
          float k=exp(-dot(p*p,vec2(4.,68.)));
          gl_FragColor=vec4(vec3(7.,3.25,.46)*energy*(k+.075*exp(-dot(p,p)*4.)),1.);
        }`
    }));
    this.gold.renderOrder=6;
    const paper = attributes(810, i => {
      const a=rnd()*TAU, r=18+rnd()*15;
      return [Math.cos(a)*r, i%3===0?28:17, Math.sin(a)*r];
    });
    this.foil = new THREE.Points(paper,new THREE.ShaderMaterial({
      uniforms:u, depthWrite:false, transparent:true,
      vertexShader:`
        uniform float time,pixelScale; attribute vec4 seed;
        varying vec2 spin; varying vec4 color;
        void main(){
          float f=fract(seed.x+time*(.07+seed.z*.06)), a=seed.y*86.+time*(2.+seed.w*4.);
          vec3 pos=position;
          pos.y*=(1.-f); pos.y+=.64;
          pos.xz+=vec2(sin(a*.42),cos(a*.32))*1.35;
          vec4 mv=modelViewMatrix*vec4(pos,1.);
          gl_Position=projectionMatrix*mv;
          gl_PointSize=clamp((.13+.12*seed.w)*pixelScale/max(3.,-mv.z),1.,20.);
          spin=vec2(cos(a),sin(a));
          vec3 hue=seed.y<.48?vec3(1.,.52,.14):seed.y<.75?vec3(1.,.12,.36):vec3(.26,.61,1.);
          color=vec4(hue*(.57+2.3*pow(abs(sin(a*1.4)),8.)),smoothstep(.0,.09,f)*(1.-smoothstep(.81,1.,f))*smoothstep(2.,10.,-mv.z));
        }`,
      fragmentShader:`
        varying vec2 spin; varying vec4 color;
        void main(){
          vec2 q=gl_PointCoord*2.-1.;
          vec2 p=mat2(spin.x,spin.y,-spin.y,spin.x)*q;
          if(abs(p.x)>.8 || abs(p.y)>.17+.24*abs(spin.x)) discard;
          gl_FragColor=color;
        }`
    }));
    for (const o of [this.gold,this.foil]) {
      o.geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,12,0),43);
      group.add(o);
    }
  }
  update(t,scale) {
    const c=this.ctx;
    const on=!c.ceremony.running && !c.atmo.get('reduceMotion') && !c.reduceMotion && c.camera.position.length()<128;
    this.foil.visible=on && c.atmo.get('ambientEvents');
    this.gold.visible=on && c.atmo.get('ambientFireworks');
    if (!on) return;
    this.u.time.value=t; this.u.pixelScale.value=scale;
    this.u.intensity.value=c.atmo.get('reduceFlash') ? .3 : 1;
    const budget=Math.min(1,c.quality.particleScale);
    for(const o of [this.gold,this.foil]) o.geometry.setDrawRange(0,Math.floor(o.geometry.attributes.position.count*budget));
  }
}
