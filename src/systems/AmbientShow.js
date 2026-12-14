// Background celebration. Ribbons share a static buffer, evaluated on the GPU in world space.
// The scripted ceremony and player-triggered fireworks still use the separate particle system.
import * as THREE from 'three';
import { mulberry32, FONT_CALLI } from '../utils/util.js';

export const AMBIENT_MESSAGES = ['生日快乐', '愿你岁岁欢愉', '愿所有美好如期而至', '今晚的浪漫只为你'];
const COLORS = [[0xffaf42, 0xffe4a1], [0xff447c, 0xffa3cb], [0x5bddff, 0xb5abff], [0xe266ff, 0xffbd71]];
const RAYS = 184, SEGMENTS = 23;

function trails() {
  const pos = [], seeds = [], idx = [], rnd = mulberry32(614);
  for (let i = 0; i < RAYS; i++) {
    const v = rnd() * 2 - 1, a = i * 2.399963, len = Math.sqrt(1 - v * v);
    const seed = rnd(), radius = i % 4 === 0 ? 0.46 : 0.85 + 0.19 * rnd();
    for (let j = 0; j <= SEGMENTS; j++) {
      const k = pos.length / 3;
      for (const side of [-1, 1]) {
        pos.push(len * Math.cos(a), v, len * Math.sin(a));
        seeds.push(side, j / SEGMENTS, seed, radius);
      }
      if (j < SEGMENTS) idx.push(k, k+1, k+2, k+1, k+3, k+2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('data', new THREE.Float32BufferAttribute(seeds, 4));
  g.setIndex(idx);
  return g;
}

const vaporPlane=new THREE.PlaneGeometry(2.68,2.68);
function plume(geo) {
  const m = new THREE.ShaderMaterial({
    uniforms: { age: { value: 0 }, hue: { value: new THREE.Color() }, accent: { value: new THREE.Color() },
      shape: { value: 0 }, px: { value: new THREE.Vector2() }, calm: { value: false } },
    transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false,
    vertexShader: `
    uniform float age; uniform int shape; uniform bool calm; uniform vec2 px;
    attribute vec4 data; varying vec3 vTrail; varying float vFade;
    void main() {
      float seed=data.z, u=data.y;
      float life=2.35 + seed*1.16;
      float t=max(0.0,age-.08*seed-u*min(age*.96,.98+.78*seed));
      vec3 dir=position;
      if(shape==1){
        float a=atan(dir.x,dir.z);
        dir=vec3(pow(abs(sin(a)),3.0)*sign(sin(a)),
          (13.*cos(a)-5.*cos(2.*a)-2.*cos(3.*a)-cos(4.*a))/16.,dir.y*.06);
      }else if(shape>1){
        float a=atan(dir.x,dir.z);
        float f=shape==2 ? .51+.49*pow(.5+.5*cos(a*5.),2.) : .7+.3*cos(a*8.);
        dir=vec3(sin(a)*f,cos(a)*f,dir.y*.066);
      }
      float vel=exp(-1.52*t);
      vec3 d=dir*data.w;
      vec3 p=d*(1.-vel) + vec3(.017,-.054,0.)*t*t;
      vec3 tangent=d*1.52*vel + vec3(.034,-.108,0.)*t;
      vec4 clip=projectionMatrix*modelViewMatrix*vec4(p,1.);
      vec4 delta=projectionMatrix*modelViewMatrix*vec4(tangent,0.);
      vec2 axis=normalize((delta.xy*clip.w-clip.xy*delta.w)/px + vec2(.0001));
      float w=(1.32+seed*.78+1.6*exp(-u*26.)) * (1.-u*.55);
      clip.xy += vec2(-axis.y,axis.x)*px*data.x*w*clip.w;
      gl_Position=clip;
      float shimmer=calm ? 1. : .83+.17*sin(t*14.+seed*125.);
      vFade=smoothstep(.0,.22,age)*(1.-smoothstep(life*.5,life,age))*shimmer;
      vTrail=vec3(data.x,u,seed);
    }`,
    fragmentShader: `
    varying vec3 vTrail; varying float vFade; uniform vec3 hue,accent;
    void main(){
      float u=vTrail.y, seed=vTrail.z;
      float core=exp(-vTrail.x*vTrail.x*3.4);
      float grain=.34+.66*pow(.5+.5*sin(seed*197.+u*105.),2.);
      float tail=(1.-u)*(.22+.78*grain);
      float head=exp(-u*25.);
      vec3 c=mix(hue,accent,smoothstep(.42,.75,seed));
      gl_FragColor=vec4((c*(tail*4.5+head*9.)+vec3(1.,.8,.42)*head*head*1.7)*core*vFade,1.);
    }`
  });
  m.forceSinglePass = true;
  const obj = new THREE.Mesh(geo, m);
  obj.frustumCulled = false; obj.renderOrder = 6; obj.visible = false;
  // Tint a wisp of expanding smoke with the same shell colour and lifetime.
  const mist=new THREE.Mesh(vaporPlane,new THREE.ShaderMaterial({
    uniforms:m.uniforms,depthWrite:false,transparent:true,blending:THREE.AdditiveBlending,
    vertexShader:`varying vec2 p; uniform float age;
      void main(){
        p=position.xy;
        vec3 q=position*(.26+.69*(1.-exp(-age*1.4)));
        q.xy+=vec2(.074,.045)*age;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
      }`,
    fragmentShader:`varying vec2 p; uniform vec3 hue; uniform float age; uniform bool calm;
      float hash(vec2 v){return fract(52.982*fract(dot(v,vec2(.06711,.00583))));}
      float vapor(vec2 v){
        vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
      }
      void main(){
        float r=dot(p,p);
        float w=vapor(p*4.1+age*.29)*.63+vapor(p*11.4)*.37;
        float alpha=smoothstep(.01,.36,age)*(1.-smoothstep(.5,3.24,age))*(1.-smoothstep(.06,1.5,r));
        float core=calm?0.:.52*exp(-age*2.8-r*8.);
        gl_FragColor=vec4(mix(hue,vec3(.8,.72,1.),.27),alpha*(.12*w*w+core));
      }`
  }));
  mist.renderOrder=5;obj.add(mist);
  return obj;
}

export class AmbientShow {
  constructor(ctx) {
    this.ctx = ctx;
    this.rnd = mulberry32(3907);
    this.group = new THREE.Group(); this.group.name = 'festival-sky';
    const geo = trails();
    this.slots = Array.from({length: 6}, () => plume(geo));
    this.group.add(...this.slots); ctx.scene.add(this.group);
    (ctx.reflectExtra ??= []).push(this.group);
    this.serial = 0; this.cursor = 0; this.msgI = 0; this.msgT = 24;
    this.t = 0; this.fanfare = 0; this.suite = 12;
  }
  get on() {
    const c = this.ctx;
    return c.atmo.get('ambientFireworks') && !c.ceremony?.running && !c.games?.active && !c.secrets?.inRealm;
  }
  // Choose a clear part of the composition once. Bursts stay behind the scenery when the camera pans.
  site(x, y, distance) {
    const cam = this.ctx.camera;
    cam.updateMatrixWorld();
    const dir = new THREE.Vector3(x * 2 - 1, 1 - y * 2, 0).unproject(cam).sub(cam.position).normalize();
    const p = cam.position.clone().addScaledVector(dir, distance);
    p.y = Math.max(p.y, 34, cam.position.y + 10);
    return p;
  }
  bloom(x, y, radius, color, age = 0, shape = 0) {
    const c = this.ctx, cam = c.camera, obj = this.slots[this.cursor++ % this.slots.length];
    const p = this.site(x, y, 136 + this.rnd() * 42);
    obj.position.copy(p);
    obj.quaternion.copy(cam.quaternion);
    const depth = -p.clone().applyMatrix4(cam.matrixWorldInverse).z;
    obj.scale.setScalar(Math.max(8, 2 * depth * Math.tan(cam.fov * Math.PI / 360) * radius * Math.min(1,cam.aspect)));
    const u = obj.material.uniforms;
    u.age.value = age; u.shape.value = shape;
    u.hue.value.set(COLORS[color][0]); u.accent.value.set(COLORS[color][1]);
    obj.visible = true;
    obj.children[0].visible = c.quality.particleScale >= .75;
    if (c.started && age < .1 && !c.photoMode.active) c.audio.sfx('boom', {dist: 155, vol: .14});
    if (!this.calm && age < .1) {
      const l = c.fireworks.light;
      if (l.intensity < 90) {
        l.color.copy(u.hue.value); l.position.copy(p); l.intensity = 340;
        c.sky.flash.add(l.color.clone().multiplyScalar(.036));
      }
    }
  }
  celebrate() { this.fanfare = 5; this.t = 0; }
  update(dt) {
    const c = this.ctx;
    if (!this.on) {
      for (const o of this.slots) o.visible = false;
      this.t = .2; this.fanfare = 0; this.lastView = null;
      return;
    }
    const motion = c.reduceMotion || c.atmo.get('reduceMotion');
    this.calm = motion || c.atmo.get('reduceFlash') || c.fireworks.flashScale < 1;
    const view = !c.started ? 'welcome' : c.app.introRunning ? 'intro' : 'walk';
    const welcome = view === 'welcome', wide = welcome && c.app.wideWelcome;
    const canvas = c.renderer.domElement;
    if (this.lastView !== view) {
      this.lastView = view;
      for (const o of this.slots) o.visible = false;
      this.bloom(wide ? .506 : .145, wide ? .19 : .18, .176, 0, .43);
      if (!motion) this.bloom(wide ? .891 : .855, .21, .139, 1, .37);
      this.t = .86;
    }
    if(!this.calm && !c.photoMode.active && (this.suite-=dt)<=0){
      this.celebrate();
      this.suite=13+this.rnd()*6;
    }
    if(this.calm)this.fanfare=0;
    this.t -= dt;
    if (this.t <= 0) {
      const i = ++this.serial, grand = this.fanfare > 0;
      const x = (i%2 ? (wide ? .836 : .778) : (wide ? .445 : .068)) + this.rnd() * (wide ? .083 : .143);
      const y = .125 + this.rnd() * (wide ? .11 : .10);
      if(grand && !wide){
        const n=5-this.fanfare;
        this.bloom([.13,.87,.28,.72,.5][n],[.25,.25,.155,.155,.18][n],
          n===4?.19:.129,[0,0,3,3,1][n],0,[0,0,2,2,1][n]);
      }else this.bloom(x,y,.139+this.rnd()*.064,[2,0,1,3,0,1][i%6],0,[0,0,1,0,3,0,0,2][i%8]);
      if (grand) this.fanfare--;
      const slow = c.quality.particleScale < .75;
      this.t = motion ? 5.8 : this.calm ? 2.75 : grand ? .48 : (slow ? 1.9 : 1.05) + this.rnd() * (welcome ? .42 : .95);
    }
    for (const obj of this.slots) {
      if (!obj.visible) continue;
      const u = obj.material.uniforms;
      u.age.value += dt * (motion ? .55 : 1);
      if (u.age.value > 3.55) { obj.visible = false; continue; }
      u.px.value.set(2 / canvas.width, 2 / canvas.height).multiplyScalar(Math.max(.95,canvas.height/1000));
      u.calm.value = this.calm;
      obj.geometry.setDrawRange(0, SEGMENTS * 6 * (c.quality.particleScale < .75 ? 110 : RAYS));
    }
    if (view !== 'walk' || motion || c.photoMode.active || this.calm) return;
    this.msgT -= dt;
    if (this.msgT <= 0 && !c.fireworks.texts.length) {
      this.msgT = 85;
      const center = this.site(.5, .165, 162);
      c.fireworks.skyText(AMBIENT_MESSAGES[this.msgI++ % AMBIENT_MESSAGES.length],
        {center, width: Math.min(123, 105 * c.camera.aspect), color: [1,.73,.34], hold: 5, font: FONT_CALLI, weight: 400}).catch(console.warn);
    }
  }
}
