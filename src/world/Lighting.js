import * as THREE from 'three';
import { materials } from './materials.js';

// A shared world-space irradiance map. Static lamps don't each need a runtime point light.
// RGB stores local light, with the same projection for grass, paving and plaza marble.
export class Lighting {
  constructor(ctx) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1536;
    const g = this.brush = canvas.getContext('2d');
    g.fillStyle='#000'; g.fillRect(0,0,1536,1536);
    g.translate(768, 768); g.scale(4, 4); g.globalCompositeOperation = 'lighter';
    const tex = new THREE.CanvasTexture(canvas); tex.flipY = false;
    this.uniforms = { festivalMap: { value: tex }, festivalPower: { value: 1 } };
    this.lamps = [];
    this.ctx = ctx;
  }
  pool(x, z, r, rgb, power = 1) {
    const g = this.brush, gr = g.createRadialGradient(x,z,0,x,z,r);
    for (const [d,a] of [[0,1],[.25,.7],[.55,.23],[.86,.028],[1,0]]) {
      gr.addColorStop(d, 'rgba(' + rgb + ',' + power*a + ')');
    }
    g.fillStyle = gr; g.fillRect(x-r,z-r,2*r,2*r);
  }
  lamp(x,y,z,r = 6,color = 0xffa03d) {
    const c = new THREE.Color(color);
    this.lamps.push([x,y,z,c,r]);
    this.pool(x,z,r, [c.r*235,c.g*235,c.b*235],.86);
  }
  build() {
    const c = this.ctx;
    for (let i=0; i<16; i++) {
      const a=(i+.5)*Math.PI/8, x=Math.sin(a), z=Math.cos(a);
      this.pool(x*32,z*32,8,i%2 ? [212,44,91] : [65,103,245],.78);
      this.lamps.push([x*31.8,11.2,z*31.8,new THREE.Color(0xffb94c),5]);
    }
    // Store contact visibility in the same texture's alpha, once after all lamps.
    // Penumbra widths depend on the object's footprint, independent of shadow settings.
    const shade=(x,z,w,d,opacity,angle=0)=>{
      const b=this.brush;
      b.save(); b.translate(x,z);b.rotate(-angle);b.scale(w,d);
      const gradient=b.createRadialGradient(0,0,0,0,0,1);
      for(const [r,v] of [[0,1],[.51,.94],[.7,.48],[.86,.12],[1,0]])
        gradient.addColorStop(r,'rgba(0,0,0,'+opacity*v+')');
      b.globalCompositeOperation='destination-out';
      b.fillStyle=gradient;b.fillRect(-1,-1,2,2);b.restore();
    };
    for(const o of c.scene.children){
      const {x,z}=o.position;
      if(o.name==='garden-party')shade(x,z,5.7,5.7,.77);
      if(o.name==='暮色野餐')shade(x,z,5.3,4.7,.66,o.rotation.y);
      if(o.name==='香槟集市')shade(x,z,21,9,.79,o.rotation.y);
    }
    for(const [x,z,w,d] of [[-21,64,5.3,10],[21,64,7.7,7.7],[-18,83,4.42,4.42],[22,83,3.16,5.9],[-41,152,9,9],[53,31,5,5],[0,-128,43,33]])
      shade(x,z,w,d,.86);
    for(const sign of [-1,1]){
      for(let j=0;j<7;j++)shade((29.5+j*7)*sign,-133,3.3,4.6,.85);
      shade(sign*77.6,-133,10,10,.84);
    }
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4+Math.PI/8;
      shade(37*Math.sin(a),37*Math.cos(a),4.8,4.8,.58);
    }
    for(const p of c.physics.colliders){
      if(p.tag==='villa')shade(p.x,p.z,p.hw*1.55,p.hd*1.81,.88,p.rot);
      if(p.tag==='laburnum')shade(p.x,p.z,7.3*p.r,6.6*p.r,.78);
      if(p.tag==='pavilion')shade(p.x,p.z,11,11,.85);
      if(p.tag==='planter')shade(p.x,p.z,1.16,1.16,.82);
      if(p.tag==='chimes')shade(p.x,p.z,2.9,2.9,.79);
      if(p.tag==='loggia')shade(p.x,p.z,3,4,.75);
      if(p.type==='circle'&&p.r===.4&&p.y1===6)shade(p.x,p.z,5.1,4.67,.67,p.x);
    }
    for(const s of [-1,1])shade(53*s,-137,39,14.5,.71);
    for(const [x,z] of c.arcades.pillars)shade(x,z,3.98,3.69,.85);
    for(const tree of c.botanical?.groves||[]){
      const {x,z}=tree.position,d=tree.scale.x;
      // Soft directional break-up of the canopy shadow, baked only once.
      shade(x,z,7*d,6*d,.47,tree.rotation.y);
      for(let i=0;i<22;i++){
        const a=2.4*i+tree.rotation.y,h=d*(1.9+.23*i);
        shade(x+h*Math.sin(a)+1.5*d,z+h*Math.cos(a)-d,2.63*d,1.61*d,.29+.11*Math.sin(i),a);
      }
      shade(x,z,2.84*d,2.7*d,.88);
    }
    for(const {x,z} of c.wishingTrees?.twins||[])shade(x,z,14,14,.82);
    for(const x of [-1,1]){
      shade(x*4.94,49.84,1.76,1.76,.91);
      shade(x*52,96,14.61,14.61,.82);
      for(const z of [59.8,70,78.4,89.5,99.1,109.4])shade(x*5.41,z,.96,.8,.77);
      shade(x*10.5,120,6,6,.82);
      shade(x*30,120,6,6,.82);
    }
    this.uniforms.festivalMap.value.needsUpdate=true;
    const g = new THREE.BufferGeometry();
    const pos=[], tint=[], size=[];
    for (const [x,y,z,col,r] of this.lamps) {
      pos.push(x,y,z); tint.push(col.r,col.g,col.b); size.push(r*.85);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('tint', new THREE.Float32BufferAttribute(tint,3));
    g.setAttribute('size', new THREE.Float32BufferAttribute(size,1));
    this.uScale = { value: 600 };
    const shader = new THREE.ShaderMaterial({
      uniforms: { uScale: this.uScale, power: this.uniforms.festivalPower },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec3 tint; attribute float size; varying vec3 hue; uniform float uScale,power;
        void main(){
          vec4 eye = modelViewMatrix*vec4(position,1.);
          hue=tint*power*smoothstep(1.1,3.8,-eye.z);
          gl_PointSize=clamp(size*uScale/max(1.,-eye.z),2.,360.);
          eye.z+=.28;
          gl_Position=projectionMatrix*eye;
        }`,
      fragmentShader: `varying vec3 hue;
        void main(){
          vec2 q=gl_PointCoord*2.-1.;
          float r=dot(q,q);
          float halo=exp(-7.*r)*.48 + exp(-66.*r)*1.78;
          float glare=exp(-1800.*q.y*q.y-7.*q.x*q.x);
          gl_FragColor=vec4(hue*(halo+.45*glare),1.);
        }`
    });
    const lights = new THREE.Points(g,shader);
    lights.name = 'festival-lamps'; lights.renderOrder = 4;
    c.scene.add(lights);
    // Near-field bounce under the balloon arch and warm key for the crown. Reuse the light budget.
    for (const s of [-1,1]) {
      const l = new THREE.PointLight(s===1 ? 0xff5795 : 0xff9a38, 46, 11, 1.75);
      l.position.set(4.7*s,1.55,49); l.userData.priority = -6; c.scene.add(l);
    }
  }
  update(scale) {
    this.uScale.value = scale;
    const m = materials();
    this.uniforms.festivalPower.value = this.ctx.atmo.get('architecture') ? m.bulb.color.r / m.lampBase[0].r : 0;
  }
}
