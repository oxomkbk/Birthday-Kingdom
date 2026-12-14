// Fast selective bloom (dual-filter / "Call of Duty" style): a soft-threshold prefilter at half
// resolution, a 13-tap downsample chain and a 9-tap tent upsample chain. Only pixels brighter than
// the threshold (HDR emissives: lamps, flames, fireworks) contribute, so lit surfaces stay razor sharp.
// The composite also sanitises NaN/Inf pixels (replacing the former full-screen NaN pass).
// Measured on this project: ~8x cheaper on the GPU than UnrealBloomPass at the same output size.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

const PREFILTER = `
uniform sampler2D tDiffuse; uniform vec2 uTexel; uniform float uThreshold, uKnee; varying vec2 vUv;
vec3 safe(vec3 c){ return (c.r == c.r && c.g == c.g && c.b == c.b) ? min(c, vec3(64.0)) : vec3(0.0); }
float luma(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 karis(vec3 c){ return c / (1.0 + luma(c) * 0.25); }
void main(){
  vec2 o = uTexel;
  vec3 a = safe(texture2D(tDiffuse, vUv + o * vec2(-1.0,-1.0)).rgb);
  vec3 b = safe(texture2D(tDiffuse, vUv + o * vec2( 1.0,-1.0)).rgb);
  vec3 c = safe(texture2D(tDiffuse, vUv + o * vec2(-1.0, 1.0)).rgb);
  vec3 d = safe(texture2D(tDiffuse, vUv + o * vec2( 1.0, 1.0)).rgb);
  vec3 e = safe(texture2D(tDiffuse, vUv).rgb);
  // Karis average kills single-pixel fireflies (sparkles would otherwise flicker in the bloom)
  vec3 col = (karis(a) + karis(b) + karis(c) + karis(d)) * 0.125 + karis(e) * 0.5;
  float br = max(col.r, max(col.g, col.b));
  float rq = clamp(br - uThreshold + uKnee, 0.0, 2.0 * uKnee);
  rq = rq * rq / (4.0 * uKnee + 1e-4);
  float w = max(rq, br - uThreshold) / max(br, 1e-4);
  gl_FragColor = vec4(col * w, 1.0);
}`;

const DOWN = `
uniform sampler2D tDiffuse; uniform vec2 uTexel; varying vec2 vUv;
void main(){
  vec2 o = uTexel;
  vec3 A = texture2D(tDiffuse, vUv + o*vec2(-2.0,-2.0)).rgb, B = texture2D(tDiffuse, vUv + o*vec2(0.0,-2.0)).rgb, C = texture2D(tDiffuse, vUv + o*vec2(2.0,-2.0)).rgb;
  vec3 D = texture2D(tDiffuse, vUv + o*vec2(-1.0,-1.0)).rgb, E = texture2D(tDiffuse, vUv + o*vec2(1.0,-1.0)).rgb;
  vec3 F = texture2D(tDiffuse, vUv + o*vec2(-2.0,0.0)).rgb, G = texture2D(tDiffuse, vUv).rgb, H = texture2D(tDiffuse, vUv + o*vec2(2.0,0.0)).rgb;
  vec3 I = texture2D(tDiffuse, vUv + o*vec2(-1.0,1.0)).rgb, J = texture2D(tDiffuse, vUv + o*vec2(1.0,1.0)).rgb;
  vec3 K = texture2D(tDiffuse, vUv + o*vec2(-2.0,2.0)).rgb, L = texture2D(tDiffuse, vUv + o*vec2(0.0,2.0)).rgb, M = texture2D(tDiffuse, vUv + o*vec2(2.0,2.0)).rgb;
  vec3 c = (D+E+I+J)*0.125 + (A+B+F+G)*0.03125 + (B+C+G+H)*0.03125 + (F+G+K+L)*0.03125 + (G+H+L+M)*0.03125;
  gl_FragColor = vec4(c, 1.0);
}`;

const UP = `
uniform sampler2D tDiffuse; uniform sampler2D tPrev; uniform vec2 uTexel; uniform float uRadius; varying vec2 vUv;
void main(){
  vec2 o = uTexel * uRadius;
  vec3 c = texture2D(tDiffuse, vUv).rgb * 4.0;
  c += (texture2D(tDiffuse, vUv + vec2(-o.x,0.0)).rgb + texture2D(tDiffuse, vUv + vec2(o.x,0.0)).rgb + texture2D(tDiffuse, vUv + vec2(0.0,-o.y)).rgb + texture2D(tDiffuse, vUv + vec2(0.0,o.y)).rgb) * 2.0;
  c += texture2D(tDiffuse, vUv - o).rgb + texture2D(tDiffuse, vUv + o).rgb + texture2D(tDiffuse, vUv + vec2(o.x,-o.y)).rgb + texture2D(tDiffuse, vUv + vec2(-o.x,o.y)).rgb;
  gl_FragColor = vec4(c / 16.0 + texture2D(tPrev, vUv).rgb, 1.0);
}`;

// Recover the front-facing surface from the neighbour on the same side of
// a depth edge. A half-resolution spiral estimates short-range occlusion.
// Keep the eye-space distance for bilateral reconstruction in the composite.
const CONTACT = `
varying vec2 vUv;
uniform sampler2D zMap;
uniform mat4 inverseProjection;
uniform vec2 uTexel;
vec3 pointAt(vec2 st){
  vec4 h=inverseProjection*vec4(st*2.-1.,textureLod(zMap,st,0.).x*2.-1.,1.);
  return h.xyz/h.w;
}
vec3 tangent(vec3 p,vec2 s,vec2 dx){
  vec3 l=p-pointAt(s-dx), r=pointAt(s+dx)-p;
  return abs(l.z)<abs(r.z)?l:r;
}
void main(){
  vec2 s=(floor(vUv/uTexel)+.5)*uTexel;
  vec3 p=pointAt(s);
  float z=-p.z;
  if(z>106.){gl_FragColor=vec4(0.,z,0.,1.);return;}
  vec3 n=cross(tangent(p,s,vec2(uTexel.x,0.)),tangent(p,s,vec2(0.,uTexel.y)));
  n*=inversesqrt(max(1.e-22,dot(n,n)));
  float radius=clamp(z*.041,.26,1.84);
  vec2 span=.5*radius/(vec2(inverseProjection[0][0],inverseProjection[1][1])*z);
  float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec2 d=vec2(cos(6.283*seed),sin(6.283*seed));
  float a=0.;
  for(int i=0;i<12;i++){
    float r=(float(i)+.62)/12.;
    vec2 q=s+span*d*r*(.53+.47*r);
    q=(floor(q/uTexel)+.5)*uTexel;
    vec3 v=pointAt(q)-p;
    float h2=dot(v,v);
    float w=max(0.,1.-h2/(radius*radius));
    a+=max(0.,(dot(n,v)-.003*radius)*inversesqrt(h2+.00001)-.086)*w*w;
    d=mat2(-.73737,.67549,-.67549,-.73737)*d;
  }
  gl_FragColor=vec4(min(.72,a*.28)*(1.-smoothstep(56.,106.,z)),z,0.,1.);
}`;

const CONTACT_READ = `
uniform sampler2D zMap, contactMap;
uniform mat4 inverseProjection;
vec3 visibility(vec3 c,vec2 uv,vec2 px){
  float z=1./(inverseProjection[2][3]*(texture2D(zMap,uv).x*2.-1.)+inverseProjection[3][3]);
  if(z>=106.)return c;
  vec2 a=texture2D(contactMap,uv-px).rg;
  vec2 b=texture2D(contactMap,uv+px).rg;
  vec2 d=texture2D(contactMap,uv+vec2(px.x,-px.y)).rg;
  vec2 e=texture2D(contactMap,uv+vec2(-px.x,px.y)).rg;
  vec4 dz=(vec4(a.y,b.y,d.y,e.y)-z)/(.052+.014*z);
  vec4 w=1./(1.+dz*dz);
  float occlusion=dot(w,vec4(a.x,b.x,d.x,e.x))/(.12+dot(w,vec4(1.)));
  // Keep flame cores and fairy lights luminous. Shadowed surfaces retain some blue skylight.
  return c*(1.-vec3(1.,.96,.83)*occlusion*(1.-smoothstep(.6,2.6,max(c.r,max(c.g,c.b)))));
}`;

const COMPOSITE = `
#ifdef CONTACT
${CONTACT_READ}
#endif
uniform sampler2D tDiffuse; uniform sampler2D tBloom; uniform float uStrength; uniform vec2 uTexel; varying vec2 vUv;
vec3 sceneColor(vec2 uv){
  vec3 c = texture2D(tDiffuse, uv).rgb;
  return all(equal(c,c)) ? clamp(c, 0.0, 48.0) : vec3(0.0);
}
void main(){
  vec3 c = sceneColor(vUv);
  // Recover small details lost in the MSAA resolve. Limit the correction around silhouettes,
  // emissive points and very dark texels to avoid outlines.
  vec2 dx = vec2(uTexel.x, 0.0), dy = vec2(0.0, uTexel.y);
  vec3 avg = 0.25 * (sceneColor(vUv-dx) + sceneColor(vUv+dx) + sceneColor(vUv-dy) + sceneColor(vUv+dy));
  c += clamp((c - avg) * 0.32, -c * 0.065, c * 0.12);
  #ifdef CONTACT
    c=visibility(c,vUv,uTexel);
  #endif
  // Gentle contrast and chroma before AgX. Keep the bloom soft and independent of sharpening.
  float y = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = max(vec3(0.0), mix(vec3(y), c, 1.32));
  c *= mix(0.72, 1.14, smoothstep(0.0, 1.4, y));
  c += texture2D(tBloom, vUv).rgb * uStrength;
  vec2 p = vUv - 0.5;
  gl_FragColor = vec4(c * (1.0 - 0.32 * dot(p,p)), 1.0);
  // when this is the final pass (no DOF) tone mapping + sRGB happen here, saving a full-screen pass
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #ifdef TONE_MAPPING
    // Static sub-LSB dither for the sky gradient on 8-bit displays.
    float d = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    gl_FragColor.rgb += (d - 0.5) / 255.0;
  #endif
}`;

export class FastBloomPass extends Pass {
  constructor({ contactCamera, strength = 0.5, threshold = 1.0, knee = 0.35, radius = 1.0, levels = 6 } = {}) {
    super();
    this.strength = strength; this.threshold = threshold; this.knee = knee; this.radius = radius; this.levels = levels;
    this.bloomOnly = false; // when disabled via .bloomOn=false the pass still sanitises the image
    this.bloomOn = true;
    const rtOpt = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.down = []; this.up = [];
    for (let i = 0; i < levels; i++) { this.down.push(new THREE.WebGLRenderTarget(1, 1, rtOpt)); this.up.push(new THREE.WebGLRenderTarget(1, 1, rtOpt)); }
    this.black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); this.black.needsUpdate = true;
    const M = frag => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, depthTest: false, depthWrite: false, uniforms: { tDiffuse: { value: null }, tPrev: { value: null }, tBloom: { value: null }, uTexel: { value: new THREE.Vector2() }, uThreshold: { value: threshold }, uKnee: { value: knee }, uRadius: { value: radius }, uStrength: { value: strength } } });
    this.mPre = M(PREFILTER); this.mDown = M(DOWN); this.mUp = M(UP); this.mComp = M(COMPOSITE);
    if(contactCamera){
      this.contact=new THREE.WebGLRenderTarget(1,1,{...rtOpt,format:THREE.RGFormat,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});
      this.mContact=M(CONTACT);
      const depth={zMap:{value:null},inverseProjection:{value:contactCamera.projectionMatrixInverse}};
      Object.assign(this.mContact.uniforms,depth);
      Object.assign(this.mComp.uniforms,depth,{contactMap:{value:this.contact.texture}});
      this.mComp.defines.CONTACT=1;
    }
    this.quad = new FullScreenQuad(this.mPre);
  }
  setSize(w, h) {
    let cw = Math.max(1, Math.floor(w / 2)), ch = Math.max(1, Math.floor(h / 2));
    this.contact?.setSize(cw,ch);
    // tiny targets (< 64 px) are pathologically slow on some tile GPUs (measured ~10 ms for a 40x25
    // level on Apple/ANGLE) and add nothing visible — stop the chain before them
    this.levels = this.maxLevels ??= this.levels;
    for (let i = 0, cw2 = cw, ch2 = ch; i < this.maxLevels; i++) { if (Math.min(cw2, ch2) < 64 && i >= 3) { this.levels = i; break; } cw2 >>= 1; ch2 >>= 1; }
    for (let i = 0; i < this.levels; i++) {
      this.down[i].setSize(cw, ch); this.up[i].setSize(cw, ch);
      cw = Math.max(1, cw >> 1); ch = Math.max(1, ch >> 1);
    }
  }
  _draw(renderer, mat, target) { this.quad.material = mat; renderer.setRenderTarget(target); this.quad.render(renderer); }
  render(renderer, writeBuffer, readBuffer) {
    const D = this.down, U = this.up, n = this.levels;
    if(this.contact){
      this.mContact.uniforms.zMap.value=readBuffer.depthTexture;
      this.mContact.uniforms.uTexel.value.set(1/readBuffer.width,1/readBuffer.height);
      this._draw(renderer,this.mContact,this.contact);
    }
    if (this.bloomOn && this.strength > 0) {
      // prefilter (full -> 1/2)
      this.mPre.uniforms.tDiffuse.value = readBuffer.texture;
      this.mPre.uniforms.uTexel.value.set(1 / readBuffer.width, 1 / readBuffer.height);
      this.mPre.uniforms.uThreshold.value = this.threshold; this.mPre.uniforms.uKnee.value = this.knee;
      this._draw(renderer, this.mPre, D[0]);
      for (let i = 1; i < n; i++) {
        this.mDown.uniforms.tDiffuse.value = D[i - 1].texture;
        this.mDown.uniforms.uTexel.value.set(1 / D[i - 1].width, 1 / D[i - 1].height);
        this._draw(renderer, this.mDown, D[i]);
      }
      // upsample with tent filter, accumulating each level
      let prev = D[n - 1];
      for (let i = n - 2; i >= 0; i--) {
        this.mUp.uniforms.tDiffuse.value = prev.texture;
        this.mUp.uniforms.tPrev.value = D[i].texture;
        this.mUp.uniforms.uTexel.value.set(1 / prev.width, 1 / prev.height);
        this.mUp.uniforms.uRadius.value = this.radius * (i >= n - 2 ? 1.6 : 1);
        this._draw(renderer, this.mUp, U[i]);
        prev = U[i];
      }
      this.mComp.uniforms.tBloom.value = prev.texture;
      this.mComp.uniforms.uStrength.value = this.strength / n;
    } else { this.mComp.uniforms.tBloom.value = this.black; this.mComp.uniforms.uStrength.value = 0; }
    this.mComp.uniforms.tDiffuse.value = readBuffer.texture;
    this.mComp.uniforms.uTexel.value.set(1 / readBuffer.width, 1 / readBuffer.height);
    this._draw(renderer, this.mComp, this.renderToScreen ? null : writeBuffer);
  }
  dispose() { [...this.down, ...this.up].forEach(r => r.dispose()); [this.mPre, this.mDown, this.mUp, this.mComp].forEach(m => m.dispose()); this.contact?.dispose(); this.mContact?.dispose(); this.black.dispose(); this.quad.dispose(); }
}

/** GPU frame timing via EXT_disjoint_timer_query_webgl2: true GPU cost, unaffected by vsync or a
 *  throttled/background tab. Results arrive a few frames late; we keep a ring of pending queries. */
export class GpuTimer {
  constructor(renderer) {
    this.gl = renderer.getContext();
    this.ext = this.gl.getExtension('EXT_disjoint_timer_query_webgl2');
    this.pending = []; this.ms = 0; this.samples = [];
  }
  get ok() { return !!this.ext; }
  begin() {
    if (!this.ext || this.active) return;
    this.poll();
    if (this.pending.length > 6) return;
    const q = this.gl.createQuery(); this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT, q); this.active = q;
  }
  end() {
    if (!this.active) return;
    this.gl.endQuery(this.ext.TIME_ELAPSED_EXT); this.pending.push(this.active); this.active = null;
    this.poll();
  }
  poll() {
    const gl = this.gl;
    while (this.pending.length) {
      const q = this.pending[0];
      if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) break;
      const disjoint = gl.getParameter(this.ext.GPU_DISJOINT_EXT);
      const v = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6;
      gl.deleteQuery(q); this.pending.shift();
      if (!disjoint) { this.samples.push(v); if (this.samples.length > 120) this.samples.shift(); this.ms = this.ms ? this.ms * 0.9 + v * 0.1 : v; }
    }
  }
}
