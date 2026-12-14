// Environment + Lighting Manager: procedural sky dome (gradient, Milky Way, aurora, sun/twilight glow),
// thousands of twinkling stars, a detailed moon, drifting moonlit clouds, shooting stars,
// and five atmosphere presets blended seamlessly.
import * as THREE from 'three';
import { lerp, rng, TAU, clamp, mulberry32 } from '../utils/util.js';

// Value noise from a 64³ tiling texture: the lattice is sampled at i + smoothstep(f), so hardware trilinear
// filtering reproduces smoothed value noise with ONE fetch instead of 8 hashes + 7 mixes. This alone cut the
// sky dome's cost by more than half at 2560×1600 (it shades every visible sky pixel with up to nine fbm calls).
const NOISE = /* glsl */`
uniform highp sampler3D uNoise3;
float noise(vec3 x){ vec3 i=floor(x); vec3 f=fract(x); f=f*f*(3.0-2.0*f); return texture(uNoise3, (i+f+0.5)/64.0).r; }
float fbm(vec3 p){ float s=0.0,a=0.5; for(int i=0;i<5;i++){ s+=a*noise(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=0.5;} return s; }
`;
let noise3 = null;
function noiseTexture() {
  if (noise3) return noise3;
  const N = 64, d = new Uint16Array(N * N * N), r = mulberry32(20261211);
  for (let i = 0; i < d.length; i++) d[i] = THREE.DataUtils.toHalfFloat(r());
  noise3 = new THREE.Data3DTexture(d, N, N, N);
  noise3.format = THREE.RedFormat; noise3.type = THREE.HalfFloatType;
  noise3.minFilter = noise3.magFilter = THREE.LinearFilter;
  noise3.wrapS = noise3.wrapT = noise3.wrapR = THREE.RepeatWrapping;
  noise3.unpackAlignment = 1; noise3.needsUpdate = true;
  return noise3;
}
const noiseU = () => ({ uNoise3: { value: noiseTexture() } });

export const MODES = {
  // Keep the sky several stops below the lamps, with a cool backlight on the rooftops.
  celebration: {
    label: '生日庆典之夜', icon: '🎆', zenith: '#020735', horizon: '#142870', glow: '#c72c63', sunCol: '#ff7c70', sunInt: 0.1, sunElev: -0.075,
    milky: 0.57, stars: 1.2, aurora: 0.48, cloud: 0.58, cloudCol: '#5146a5', fog: '#332564', fogD: 0.00302,
    hemiSky: '#869eff', hemiGround: '#532344', hemiInt: 0.32, moonInt: 2.11, sunLight: 1.17, sunLightCol: '#ff8059', exposure: 0.92, lampBoost: 1.1,
    nebula: 0.48, nebCol: '#965af7', lanterns: 0.85, indirect: 0.205,
  },
  sunset: {
    label: '浪漫日落', zenith: '#26346e', horizon: '#ff9a7a', glow: '#ff7b6b', sunCol: '#ffb070', sunInt: 1.0, sunElev: 0.05,
    milky: 0.0, stars: 0.05, aurora: 0.0, cloud: 0.55, cloudCol: '#ffb6a0', fog: '#6b4a6e', fogD: 0.0035,
    hemiSky: '#ffc6a8', hemiGround: '#5a3a5a', hemiInt: 1.1, moonInt: 0.0, sunLight: 2.2, sunLightCol: '#ffb37a', exposure: 1.0, lampBoost: 0.6, nebula: 0.0, nebCol: '#ff8fb8', lanterns: 0.0,
  },
  twilight: {
    label: '金色暮光', zenith: '#141e55', horizon: '#e9a86e', glow: '#d4836e', sunCol: '#ffcf8a', sunInt: 0.55, sunElev: -0.03,
    milky: 0.25, stars: 0.45, aurora: 0.0, cloud: 0.45, cloudCol: '#c99aa8', fog: '#3a3260', fogD: 0.003,
    hemiSky: '#c9a6c8', hemiGround: '#3a2a48', hemiInt: 0.85, moonInt: 0.25, sunLight: 0.9, sunLightCol: '#ffbf8a', exposure: 1.05, lampBoost: 0.85, nebula: 0.1, nebCol: '#ff8fb8', lanterns: 0.0,
  },
  night: {
    label: '梦幻星夜', zenith: '#03061a', horizon: '#1d2154', glow: '#3d2a66', sunCol: '#000000', sunInt: 0.0, sunElev: -0.3,
    milky: 1.0, stars: 1.0, aurora: 0.12, cloud: 0.3, cloudCol: '#5865a8', fog: '#0c1030', fogD: 0.0026,
    hemiSky: '#6f7fcf', hemiGround: '#2a1d40', hemiInt: 0.55, moonInt: 1.0, sunLight: 0.0, sunLightCol: '#ffffff', exposure: 0.95, lampBoost: 1.0, nebula: 0.25, nebCol: '#a070ff', lanterns: 0.2,
  },
  aurora: {
    label: '魔法极光', zenith: '#020a1c', horizon: '#123a4e', glow: '#1f5a6a', sunCol: '#000000', sunInt: 0.0, sunElev: -0.3,
    milky: 0.8, stars: 1.0, aurora: 1.0, cloud: 0.15, cloudCol: '#3b6a8a', fog: '#0a1a2c', fogD: 0.0024,
    hemiSky: '#6fd0c8', hemiGround: '#2a1d48', hemiInt: 0.6, moonInt: 0.8, sunLight: 0.0, sunLightCol: '#ffffff', exposure: 0.95, lampBoost: 1.0, nebula: 0.1, nebCol: '#50e0c0', lanterns: 0.0,
  },
  fireworks: {
    label: '烟花盛典', zenith: '#010210', horizon: '#100c2c', glow: '#1a1030', sunCol: '#000000', sunInt: 0.0, sunElev: -0.3,
    milky: 0.7, stars: 0.9, aurora: 0.08, cloud: 0.12, cloudCol: '#2a2a50', fog: '#05061a', fogD: 0.0022,
    hemiSky: '#4a4f90', hemiGround: '#1a1230', hemiInt: 0.3, moonInt: 0.45, sunLight: 0.0, sunLightCol: '#ffffff', exposure: 0.95, lampBoost: 0.55, nebula: 0.15, nebCol: '#ff70a0', lanterns: 0.1,
  },

  // ---- Phase 2 themes (shown in the UI); the five above remain for the ceremony script
  starry: {
    label: '浪漫星空', icon: '💫', zenith: '#050822', horizon: '#2a2160', glow: '#6a3a7a', sunCol: '#000000', sunInt: 0.0, sunElev: -0.3,
    milky: 0.85, stars: 1.0, aurora: 0.0, cloud: 0.25, cloudCol: '#7a6ab0', fog: '#120f34', fogD: 0.0018,
    hemiSky: '#8a84e0', hemiGround: '#3a2448', hemiInt: 0.62, moonInt: 1.0, sunLight: 0.0, sunLightCol: '#ffffff', exposure: 1.0, lampBoost: 1.0,
    nebula: 0.55, nebCol: '#ff7fb6', lanterns: 0.15,
  },
  dreamaurora: {
    label: '梦幻极光', icon: '🌌', zenith: '#020c22', horizon: '#14405a', glow: '#2a6a7a', sunCol: '#000000', sunInt: 0.0, sunElev: -0.3,
    milky: 0.6, stars: 1.0, aurora: 1.25, cloud: 0.1, cloudCol: '#3b6a8a', fog: '#0a1d2e', fogD: 0.0017,
    hemiSky: '#7ae0d0', hemiGround: '#2a1d48', hemiInt: 0.66, moonInt: 0.8, sunLight: 0.0, sunLightCol: '#ffffff', exposure: 1.0, lampBoost: 0.95,
    nebula: 0.2, nebCol: '#60ffd0', lanterns: 0.0,
  },
  galaxy: {
    label: '银河之夜', icon: '🌠', zenith: '#010314', horizon: '#141a46', glow: '#2a2058', sunCol: '#000000', sunInt: 0.0, sunElev: -0.3,
    milky: 1.6, stars: 1.25, aurora: 0.0, cloud: 0.0, cloudCol: '#40407a', fog: '#080a24', fogD: 0.0015,
    hemiSky: '#6a74d0', hemiGround: '#221838', hemiInt: 0.5, moonInt: 0.55, sunLight: 0.0, sunLightCol: '#ffffff', exposure: 1.0, lampBoost: 1.0,
    nebula: 0.9, nebCol: '#9a6aff', lanterns: 0.0,
  },
  pinkdusk: {
    label: '粉色黄昏', icon: '🌸', zenith: '#2a2a70', horizon: '#ff9cb8', glow: '#ff8aa8', sunCol: '#ffb6a0', sunInt: 0.75, sunElev: 0.02,
    milky: 0.0, stars: 0.18, aurora: 0.0, cloud: 0.7, cloudCol: '#ffb6cc', fog: '#7a4a7e', fogD: 0.0022,
    hemiSky: '#ffc0d4', hemiGround: '#5a3a5a', hemiInt: 1.0, moonInt: 0.1, sunLight: 1.6, sunLightCol: '#ffb0a8', exposure: 1.0, lampBoost: 0.65,
    nebula: 0.0, nebCol: '#ff8fb8', lanterns: 0.0,
  },
  moongarden: {
    label: '月光花园', icon: '🌙', zenith: '#06102e', horizon: '#3a4a86', glow: '#5a6aa8', sunCol: '#000000', sunInt: 0.0, sunElev: -0.3,
    milky: 0.45, stars: 0.8, aurora: 0.0, cloud: 0.45, cloudCol: '#a8b4e8', fog: '#1a2248', fogD: 0.0018,
    hemiSky: '#a8b8ff', hemiGround: '#2a2a4a', hemiInt: 0.85, moonInt: 1.7, sunLight: 0.0, sunLightCol: '#ffffff', exposure: 1.05, lampBoost: 0.8,
    nebula: 0.1, nebCol: '#a0b8ff', lanterns: 0.0,
  },
  grandfireworks: {
    label: '盛世烟花', icon: '🎆', zenith: '#020212', horizon: '#1a1030', glow: '#3a1a40', sunCol: '#000000', sunInt: 0.0, sunElev: -0.3,
    milky: 0.5, stars: 0.8, aurora: 0.0, cloud: 0.1, cloudCol: '#2a2a50', fog: '#08061a', fogD: 0.0016,
    hemiSky: '#5a5aa0', hemiGround: '#1a1230', hemiInt: 0.42, moonInt: 0.5, sunLight: 0.0, sunLightCol: '#ffffff', exposure: 1.0, lampBoost: 0.8,
    nebula: 0.25, nebCol: '#ff6aa0', lanterns: 0.0,
  },
  lanternsky: {
    label: '万盏天灯', icon: '🏮', zenith: '#08061e', horizon: '#3a2238', glow: '#7a3a2a', sunCol: '#000000', sunInt: 0.0, sunElev: -0.3,
    milky: 0.5, stars: 0.75, aurora: 0.0, cloud: 0.2, cloudCol: '#a06a5a', fog: '#1e1222', fogD: 0.0017,
    hemiSky: '#e0a080', hemiGround: '#3a2030', hemiInt: 0.66, moonInt: 0.6, sunLight: 0.0, sunLightCol: '#ffffff', exposure: 1.0, lampBoost: 1.0,
    nebula: 0.15, nebCol: '#ffa060', lanterns: 1.0,
  },
};
export const THEMES = ['celebration', 'starry', 'dreamaurora', 'galaxy', 'pinkdusk', 'moongarden', 'grandfireworks', 'lanternsky'];
const COLOR_KEYS = ['zenith', 'horizon', 'glow', 'sunCol', 'cloudCol', 'fog', 'hemiSky', 'hemiGround', 'sunLightCol', 'nebCol'];
const NUM_KEYS = ['sunInt', 'sunElev', 'milky', 'stars', 'aurora', 'cloud', 'fogD', 'hemiInt', 'moonInt', 'sunLight', 'exposure', 'lampBoost', 'nebula', 'lanterns'];

export class Sky {
  constructor(ctx) {
    this.ctx = ctx;
    const { scene } = ctx;
    this.group = new THREE.Group();
    this.group.name = 'sky';
    scene.add(this.group);
    const atmo = ctx.atmo, start = MODES[atmo?.get('sky')] ? atmo.get('sky') : 'celebration';
    this.cur = this._clone(MODES[start]);
    this.from = null; this.to = null; this.tt = 1; this.mode = start;
    this.flash = new THREE.Color(0, 0, 0);
    this.moonDir = new THREE.Vector3(-0.55, 0.42, 0.72).normalize(); // over the wish sanctuary when seen from the plaza
    this.mwNormal = new THREE.Vector3(0.35, 0.5, -0.8).normalize();
    this.opts = { aurora: atmo?.get('aurora') ?? true, clouds: atmo?.get('clouds') ?? true, shooting: atmo?.get('shooting') ?? true };

    this._dome();
    this._stars();
    this._moon();
    this._clouds();
    this._shooting();
    this._lights();
    this.apply();
  }
  _clone(m) {
    const o = { indirect: m.indirect ?? 0.55 };
    COLOR_KEYS.forEach(k => (o[k] = new THREE.Color(m[k])));
    NUM_KEYS.forEach(k => (o[k] = m[k]));
    return o;
  }
  _dome() {
    this.domeU = { ...noiseU(),
      uTime: { value: 0 }, uZenith: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() },
      uSunDir: { value: new THREE.Vector3() }, uSunCol: { value: new THREE.Color() }, uSunInt: { value: 0 },
      uMilky: { value: 1 }, uMW: { value: this.mwNormal }, uAurora: { value: 0 }, uNebula: { value: 0 }, uNebCol: { value: new THREE.Color() }, uFlash: { value: this.flash }, uMoonDir: { value: this.moonDir },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.domeU, side: THREE.BackSide, depthWrite: false, depthTest: true, depthFunc: THREE.LessEqualDepth, fog: false,
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix*vec4(position,1.0); gl_Position = projectionMatrix*p; gl_Position.z = gl_Position.w * 0.99999; }`,
      fragmentShader: NOISE + /* glsl */`
        varying vec3 vDir; uniform float uTime,uSunInt,uMilky,uAurora,uNebula; uniform vec3 uNebCol,uZenith,uHorizon,uGlow,uSunDir,uSunCol,uMW,uFlash,uMoonDir;
        void main(){
          vec3 d = normalize(vDir); float h = d.y;
          float t = pow(clamp((h+0.02)/0.65,0.0,1.0),0.55);
          vec3 col = mix(uHorizon, uZenith, t);
          col = mix(col, uHorizon*0.25, smoothstep(0.0,-0.25,h));
          col += uGlow * exp(-abs(h)*9.0) * 0.55;
          col += vec3(1.0,0.72,0.5) * exp(-max(h,0.0)*28.0) * smoothstep(-0.05,0.0,h) * 0.10;   // warm festival glow on the horizon
          float sd = max(dot(d,uSunDir),0.0);
          col += uSunCol * (pow(sd,6.0)*0.35 + pow(sd,60.0)*0.6 + pow(sd,900.0)*4.0) * uSunInt;
          // moon halo in the atmosphere
          float md = max(dot(d,uMoonDir),0.0);
          col += vec3(0.55,0.6,0.85) * (pow(md,24.0)*0.12 + pow(md,300.0)*0.35) * (1.0-uSunInt);
          // Milky Way
          // (each layer is skipped where its contribution is zero or below one 8-bit step: same image, far less noise)
          float g = dot(d,uMW);
          float band = exp(-g*g*14.0);
          float mwK = uMilky * smoothstep(-0.05,0.25,h);
          if (band * mwK > 0.002) {
            vec3 q = d*3.0;
            float n = fbm(q*1.6 + vec3(0.0,0.0,1.3));
            float n2 = fbm(q*5.0);
            float dust = smoothstep(0.42,0.7,fbm(q*3.2+vec3(4.0)));
            float core = exp(-g*g*60.0) * smoothstep(0.3,0.9,n);
            vec3 mw = mix(vec3(0.32,0.34,0.62), vec3(0.95,0.78,0.72), core) * band * (0.25 + 0.75*n*n2*1.6);
            mw *= 1.0 - dust*0.75*band;
            col += mw * mwK * 0.55;
          }
          // nebula clouds: two coloured fbm layers drifting very slowly
          if (uNebula > 0.001 && h > 0.05) {
            vec3 nq = d*2.2 + vec3(uTime*0.002, 0.0, 0.0);
            float nb = fbm(nq*1.3 + fbm(nq*2.6)*1.5);
            float nb2 = fbm(nq*2.9 + vec3(7.0));
            float neb = smoothstep(0.48, 0.85, nb) * smoothstep(0.05, 0.4, h);
            vec3 nc = mix(uNebCol, vec3(0.45,0.55,1.0), smoothstep(0.4,0.7,nb2));
            col += nc * neb * neb * uNebula * 0.32;
          }
          // Aurora: two slowly folding curtain layers, domain-warped so the folds drift and breathe; mint at the
          // hem, lavender and rose higher up. Strongest to the north (behind the palace from the plaza) but
          // reaching softly around the sky so it is visible from most viewpoints.
          if(uAurora > 0.001 && h > 0.0){
            float az = atan(d.x, -d.z);
            float reach = mix(0.35, 1.0, smoothstep(2.6, 0.4, abs(az)));
            float A = 0.0; vec3 C = vec3(0.0);
            for (int L = 0; L < 2; L++) {
              float fl = float(L);
              float w = fbm(vec3(az*1.3 + fl*3.1, uTime*0.018 + fl, 0.0));
              float base = 0.07 + fl*0.05 + (w-0.5)*0.09;                              // wavering hem height
              float hh = h - base;
              float hem = smoothstep(-0.012, 0.03, hh) * exp(-max(hh,0.0) * (5.5 - fl*1.6));
              if (hem * uAurora < 0.003) continue;
              float fold = fbm(vec3(az*(3.0+fl) + w*2.5 + uTime*(0.022+fl*0.01), hh*2.0, fl*5.0 + uTime*0.012));
              float rays = 0.6 + 0.4*sin(az*(70.0+fl*30.0) + fold*9.0 + uTime*0.15);
              float a = smoothstep(0.38, 0.72, fold) * hem * mix(0.75, 1.0, rays);
              vec3 c = mix(vec3(0.35,1.0,0.78), vec3(0.72,0.55,1.0), smoothstep(0.0, 0.10, hh));
              c = mix(c, vec3(1.0,0.55,0.82), smoothstep(0.08, 0.24, hh));
              A += a * (1.0 - fl*0.35); C += c * a * (1.0 - fl*0.35);
            }
            col += C * reach * uAurora * 0.75;
          }
          col += uFlash * (0.25 + 0.75*smoothstep(-0.1,0.5,h));
          // subtle dithering to prevent banding
          col += (fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-0.5)/255.0;
          gl_FragColor = vec4(col,1.0);
        }`,
    });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(900, 64, 32), mat);
    this.dome.renderOrder = 1e6; this.dome.frustumCulled = false;
    this.group.add(this.dome);
  }
  _stars() {
    const N = 9000;
    const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), size = new Float32Array(N), ph = new Float32Array(N);
    const v = new THREE.Vector3(), mw = this.mwNormal;
    const tmpA = new THREE.Vector3(1, 0, 0).cross(mw).normalize(), tmpB = mw.clone().cross(tmpA).normalize();
    const temps = [[0.7, 0.8, 1.0], [0.85, 0.9, 1.0], [1, 1, 1], [1, 0.95, 0.85], [1, 0.85, 0.7], [1, 0.75, 0.65]];
    for (let i = 0; i < N; i++) {
      if (i < N * 0.42) { // concentrate along the galactic plane
        const a = rng() * TAU, off = (rng() + rng() + rng() - 1.5) * 0.18;
        v.copy(tmpA).multiplyScalar(Math.cos(a)).addScaledVector(tmpB, Math.sin(a)).addScaledVector(mw, off).normalize();
      } else {
        v.set(rng() * 2 - 1, rng() * 2 - 1, rng() * 2 - 1);
        if (v.lengthSq() > 1 || v.lengthSq() < 0.01) { i--; continue; }
        v.normalize();
      }
      if (v.y < -0.08) v.y = -v.y;
      pos.set([v.x * 850, v.y * 850, v.z * 850], i * 3);
      const mag = Math.pow(rng(), 7); // few bright, many faint
      size[i] = 1.0 + mag * 5.5;
      const tc = temps[Math.floor(rng() * temps.length)];
      const b = 0.35 + mag * 1.6 + rng() * 0.25;
      col.set([tc[0] * b, tc[1] * b, tc[2] * b], i * 3);
      ph[i] = rng() * 100;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('size', new THREE.BufferAttribute(size, 1));
    g.setAttribute('phase', new THREE.BufferAttribute(ph, 1));
    this.starU = { uTime: { value: 0 }, uVis: { value: 1 }, uPR: { value: 1 } };
    const m = new THREE.ShaderMaterial({
      uniforms: this.starU, transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: `attribute float size; attribute float phase; attribute vec3 color; uniform float uTime,uVis,uPR; varying vec3 vC; varying float vA;
        void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); gl_Position = projectionMatrix*mv; gl_Position.z = gl_Position.w*0.9999;
          float tw = 0.72 + 0.28*sin(uTime*(1.3+fract(phase)*2.5)+phase);
          vec3 n = normalize(position); vA = uVis * smoothstep(-0.02,0.12,n.y) * tw; vC = color;
          gl_PointSize = size * uPR; }`,
      fragmentShader: `varying vec3 vC; varying float vA; void main(){ vec2 p = gl_PointCoord-0.5; float d = length(p);
        float core = exp(-d*d*38.0); float spike = max(0.0,1.0-abs(p.x)*24.0)*max(0.0,1.0-abs(p.y)*2.2)+max(0.0,1.0-abs(p.y)*24.0)*max(0.0,1.0-abs(p.x)*2.2);
        float a = core + spike*0.12*step(1.2,length(vC)); gl_FragColor = vec4(vC*a*vA, 1.0); }`,
    });
    this.stars = new THREE.Points(g, m);
    this.stars.renderOrder = -9; this.stars.frustumCulled = false;
    this.group.add(this.stars);
  }
  _moon() {
    const u = { ...noiseU(), uTime: { value: 0 }, uInt: { value: 1 } };
    this.moonU = u;
    const m = new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, depthTest: true, fog: false,
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position = p; gl_Position.z = gl_Position.w*0.99985; }`,
      fragmentShader: NOISE + `varying vec2 vUv; uniform float uInt; void main(){
        vec2 p = (vUv-0.5)*2.0; float r = length(p);
        float halo = exp(-r*r*2.2)*0.35 + exp(-r*3.5)*0.25;
        float disc = smoothstep(0.405,0.395,r);
        vec3 n = vec3(p/0.4, sqrt(max(0.0,1.0-dot(p/0.4,p/0.4))));
        float maria = smoothstep(0.45,0.7,fbm(n*2.2+vec3(3.0)));
        float crater = fbm(n*9.0);
        float limb = pow(max(n.z,0.0),0.35);
        vec3 c = vec3(1.0,0.97,0.9)*(0.95 - maria*0.32 - crater*0.12)*limb*1.8;
        vec3 col = c*disc + vec3(0.75,0.8,1.0)*halo*(1.0-disc);
        float a = max(disc, halo);
        gl_FragColor = vec4(col*uInt, a*uInt); }`,
    });
    this.moon = new THREE.Mesh(new THREE.PlaneGeometry(150, 150), m);
    this.moon.renderOrder = -8; this.moon.frustumCulled = false;
    this.group.add(this.moon);
  }
  _clouds() {
    this.cloudU = { ...noiseU(), uTime: { value: 0 }, uCol: { value: new THREE.Color() }, uAmt: { value: 0.3 }, uMoonDir: { value: this.moonDir }, uFlash: { value: this.flash } };
    const m = new THREE.ShaderMaterial({
      uniforms: this.cloudU, side: THREE.BackSide, transparent: true, depthWrite: false, depthTest: true, fog: false,
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position=p; gl_Position.z = gl_Position.w*0.9999; }`,
      fragmentShader: NOISE + `varying vec3 vDir; uniform float uTime,uAmt; uniform vec3 uCol,uMoonDir,uFlash; void main(){
        vec3 d = normalize(vDir); if(d.y<0.0){ discard; }
        vec2 uv = d.xz/(d.y+0.12)*0.9 + vec2(uTime*0.006, uTime*0.002);
        float n = fbm(vec3(uv*1.3, uTime*0.004));
        float n2 = fbm(vec3(uv*4.0, 1.0));
        // Trace a second sample towards the lit rim. Broad banks retain a
        // purple core and pick up peach light only on the exposed edge.
        float field=n*.84+n2*.33;
        float dens=smoothstep(.67-.21*uAmt,.829,field);
        float hb=smoothstep(.04,.16,d.y)*(1.-smoothstep(.34,.8,d.y));
        float lit=pow(max(dot(d,uMoonDir),0.),6.);
        float ahead=noise(vec3(uv*1.3+vec2(-.057,.142),uTime*.004));
        float rim=smoothstep(.008,.281,field-.104-ahead)*(1.-smoothstep(.74,.97,field));
        vec3 c=mix(uCol*(.22+.74*n2),vec3(1.,.31,.254)*.67+uCol*.32,rim*.68)
               +vec3(.47,.76,1.)*lit*(.48+.84*rim)+uFlash*.8;
        float a=dens*hb*min(1.,uAmt*1.38);
        gl_FragColor = vec4(c*a, a); }`,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    this.clouds = new THREE.Mesh(new THREE.SphereGeometry(800, 48, 24), m);
    this.clouds.renderOrder = -7; this.clouds.frustumCulled = false;
    this.group.add(this.clouds);
  }
  _shooting() {
    const m = new THREE.ShaderMaterial({
      uniforms: { uA: { value: 0 } }, transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position=p; gl_Position.z=gl_Position.w*0.9998; }`,
      fragmentShader: `varying vec2 vUv; uniform float uA; void main(){ float a = pow(vUv.x,3.0)*exp(-pow((vUv.y-0.5)*6.0,2.0)); gl_FragColor = vec4(vec3(1.0,0.95,0.85)*a*uA*2.0,1.0); }`,
    });
    this.shoot = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m);
    this.shoot.visible = false; this.shoot.frustumCulled = false; this.shoot.renderOrder = -6;
    this.group.add(this.shoot);
    this.shootT = 4; this.shootState = null;
  }
  triggerShootingStar() {
    const az = rng() * TAU, el = 0.35 + rng() * 0.4;
    const start = new THREE.Vector3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)).multiplyScalar(700);
    const dir = new THREE.Vector3(rng() - 0.5, -0.35 - rng() * 0.3, rng() - 0.5).normalize();
    this.shootState = { start, dir, t: 0, dur: 0.9 + rng() * 0.6, len: 90 + rng() * 60 };
    this.shoot.visible = true;
  }
  _lights() {
    const { scene } = this.ctx;
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x222222, 0.5);
    scene.add(this.hemi);
    this.moonLight = new THREE.DirectionalLight(0xb8c6ff, 1);
    this.moonLight.position.copy(this.moonDir).multiplyScalar(120);
    this.moonLight.castShadow = true;
    const sc = this.moonLight.shadow.camera;
    sc.left = -70; sc.right = 70; sc.top = 70; sc.bottom = -70; sc.near = 10; sc.far = 320;
    this.moonLight.shadow.mapSize.set(2048, 2048);
    this.moonLight.shadow.bias = -0.0004; this.moonLight.shadow.normalBias = 0.04;
    this.moonLight.shadow.radius = 4;
    scene.add(this.moonLight); scene.add(this.moonLight.target);
    this.sunLight = new THREE.DirectionalLight(0xffb070, 0);
    scene.add(this.sunLight);
    scene.fog = new THREE.FogExp2(0x0c1030, 0.0026);
  }
  setMode(name, dur = 4) {
    if (!MODES[name]) return;
    this.mode = name;
    this.from = this._snapshot(); this.to = this._clone(MODES[name]); this.tt = 0; this.dur = dur;
    this.ctx.bus?.emit('sky', name);
  }
  _snapshot() { const o = { indirect: this.cur.indirect }; COLOR_KEYS.forEach(k => (o[k] = this.cur[k].clone())); NUM_KEYS.forEach(k => (o[k] = this.cur[k])); return o; }
  apply() {
    const c = this.cur, u = this.domeU;
    u.uZenith.value.copy(c.zenith); u.uHorizon.value.copy(c.horizon); u.uGlow.value.copy(c.glow);
    u.uSunCol.value.copy(c.sunCol); u.uSunInt.value = c.sunInt; u.uMilky.value = c.milky;
    u.uAurora.value = this.opts.aurora ? c.aurora : 0;
    u.uNebula.value = c.nebula; u.uNebCol.value.copy(c.nebCol);
    this.ctx.lanterns?.setThemeDensity(this.ctx.atmo?.get('lanterns') === false ? 0 : c.lanterns);
    const sunAz = -2.2;
    u.uSunDir.value.set(Math.cos(sunAz) * Math.cos(c.sunElev), Math.sin(c.sunElev), Math.sin(sunAz) * Math.cos(c.sunElev)).normalize();
    this.starU.uVis.value = c.stars;
    this.moonU.uInt.value = clamp(0.25 + c.moonInt * 0.75, 0, 1) * (c.sunInt > 0.8 ? 0.35 : 1);
    this.cloudU.uCol.value.copy(c.cloudCol); this.cloudU.uAmt.value = this.opts.clouds ? c.cloud : 0;
    this.ctx.scene.fog.color.copy(c.fog); this.ctx.scene.fog.density = c.fogD;
    this.ctx.scene.environmentIntensity = c.indirect;
    this.hemi.color.copy(c.hemiSky); this.hemi.groundColor.copy(c.hemiGround); this.hemi.intensity = c.hemiInt;
    this.moonLight.intensity = c.moonInt * 0.9;
    this.sunLight.intensity = c.sunLight; this.sunLight.color.copy(c.sunLightCol);
    this.sunLight.position.copy(u.uSunDir.value).multiplyScalar(150);
    this.ctx.renderer.toneMappingExposure = c.exposure * 1.22 * (this.ctx.exposureMul ?? 1);
    this.ctx.lampBoost = c.lampBoost;
  }
  update(dt, t, camera) {
    this.group.position.copy(camera.position);
    if (this.tt < 1) {
      this.tt = Math.min(1, this.tt + dt / this.dur);
      const e = this.tt * this.tt * (3 - 2 * this.tt);
      COLOR_KEYS.forEach(k => this.cur[k].copy(this.from[k]).lerp(this.to[k], e));
      NUM_KEYS.forEach(k => (this.cur[k] = lerp(this.from[k], this.to[k], e)));
      this.cur.indirect = lerp(this.from.indirect, this.to.indirect, e);
    }
    this.apply();
    // fireworks flash decays
    this.flash.multiplyScalar(Math.exp(-dt * 6));
    this.flash.r = Math.min(this.flash.r, 0.28); this.flash.g = Math.min(this.flash.g, 0.28); this.flash.b = Math.min(this.flash.b, 0.28);
    this.hemi.color.r += this.flash.r * 0.5; this.hemi.color.g += this.flash.g * 0.5; this.hemi.color.b += this.flash.b * 0.5;
    this.domeU.uTime.value = t; this.starU.uTime.value = t; this.cloudU.uTime.value = t;
    this.starU.uPR.value = this.ctx.renderer.getPixelRatio();
    // moon billboard
    this.moon.position.copy(this.moonDir).multiplyScalar(780);
    this.moon.quaternion.copy(camera.quaternion);
    // shooting stars
    if (this.opts.shooting && this.cur.stars > 0.5) {
      this.shootT -= dt;
      if (this.shootT < 0 && !this.shootState) { this.triggerShootingStar(); this.burst = (this.burst || 0) > 0 ? this.burst - 1 : (rng() < 0.12 ? 4 : 0); this.shootT = this.burst > 0 ? 0.25 + rng() * 0.5 : 4 + rng() * 8; }
    }
    if (this.shootState) {
      const s = this.shootState; s.t += dt;
      const k = s.t / s.dur;
      if (k >= 1) { this.shootState = null; this.shoot.visible = false; }
      else {
        const head = s.start.clone().addScaledVector(s.dir, k * 260);
        const len = s.len * Math.sin(k * Math.PI);
        this.shoot.position.copy(head).addScaledVector(s.dir, -len / 2);
        this.shoot.scale.set(len, 1.4, 1);
        // orient: x axis along dir, face camera
        const toCam = this.shoot.position.clone().negate().normalize();
        const y = new THREE.Vector3().crossVectors(toCam, s.dir).normalize();
        const z = new THREE.Vector3().crossVectors(s.dir, y).normalize();
        this.shoot.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(s.dir, y, z));
        this.shoot.material.uniforms.uA.value = Math.sin(k * Math.PI);
      }
    }
    // moon light shadow follows the player for crisp nearby shadows
    // Snapped to whole shadow-map texels in LIGHT space (Phase 6). The old 8 m world-space snap moved the oblique
    // shadow frustum by a fractional number of texels, so every shadow edge re-rasterised at a new sub-texel phase
    // each step — edges crawled and flickered while walking.
    const p = this.ctx.player?.pos || camera.position, L = this.moonLight, sc = L.shadow.camera, d = this.moonDir;
    const B = this._lb || (this._lb = { x: new THREE.Vector3(), y: new THREE.Vector3(), d: new THREE.Vector3(), m: new THREE.Matrix4(), t: new THREE.Vector3() });
    if (!B.d.equals(d)) { B.d.copy(d); B.m.lookAt(d, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)); B.x.setFromMatrixColumn(B.m, 0); B.y.setFromMatrixColumn(B.m, 1); }
    const texel = (sc.right - sc.left) / L.shadow.mapSize.x;
    const u = Math.round(p.dot(B.x) / texel) * texel, v = Math.round(p.dot(B.y) / texel) * texel, w = p.dot(d);
    B.t.copy(B.x).multiplyScalar(u).addScaledVector(B.y, v).addScaledVector(d, w);
    L.target.position.copy(B.t);
    L.position.copy(B.t).addScaledVector(d, 160);
  }
}
