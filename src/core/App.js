import { salon } from '../world/Salon.js';
import { MoonGarden } from '../world/MoonGarden.js';
import { Belvedere } from '../world/Belvedere.js';
import { Midnight } from '../world/Midnight.js';
import { StarFlight } from '../world/StarFlight.js';
import { RabbitPost } from '../world/RabbitPost.js';
import { Arcades } from '../world/Arcades.js';
import { Chimes } from '../world/Chimes.js';
import { Understory } from '../world/Understory.js';
import { Wildflowers } from '../world/Wildflowers.js';
import { Waltz } from '../world/Waltz.js';
import { porcelainSwan } from '../world/Regalia.js';
import { buildGate } from '../world/SwanGate.js';
// Engine (renderer, post-processing, quality & performance) + World Manager (progressive build, main loop,
// intro cinematic, cinematic tour). Every system shares one `ctx` object.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FastBloomPass, GpuTimer } from './Post.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';

import { Config, DEFAULT_CONFIG } from './Config.js';
import { Storage, Progress } from './Storage.js';
import { nextFrame, sleep, clamp } from '../utils/util.js';
import { Physics } from '../systems/Physics.js';
import { Sky } from '../world/Sky.js';
import { Lighting } from '../world/Lighting.js';
import { LawnParty } from '../world/LawnParty.js';
import { Concert } from '../world/Concert.js';
import { FestivalGardens } from '../world/FestivalGardens.js';
import { royalRail } from '../world/RoyalRail.js';
import { WaterBallet } from '../world/WaterBallet.js';
import { Banquet } from '../world/Banquet.js';
import { Peacocks } from '../world/Peacocks.js';
import { WishingTree } from '../world/WishingTree.js';
import { Botanical } from '../world/Botanical.js';
import { Coaster } from '../world/Coaster.js';
import { Exposition } from '../world/Exposition.js';
import { flowerDetail } from '../world/props.js';
import { buildPalace } from '../world/Palace.js';
import { ParticlePool, Confetti } from '../systems/Particles.js';
import { Interaction } from '../systems/Interaction.js';
import { Audio } from '../systems/Audio.js';
import { Player } from '../systems/Player.js';
import { Director } from '../systems/Director.js';
import { Cake } from '../world/Cake.js';
import { buildTerrain } from '../world/Terrain.js';
import { StaticBatcher } from './StaticBatcher.js';
import { Plaza } from '../world/Plaza.js';
import { Entrance } from '../world/Entrance.js';
import { Garden } from '../world/Garden.js';
import { Park } from '../world/Park.js';
import { Hall } from '../world/Hall.js';
import { Gallery } from '../world/Gallery.js';
import { Gifts } from '../world/Gifts.js';
import { Sanctuary } from '../world/Sanctuary.js';
import { Secrets } from '../world/Secret.js';
import { Lanterns } from '../systems/Lanterns.js';
import { Fireworks } from '../systems/Fireworks.js';
import { MiniGames } from '../systems/MiniGames.js';
import { PhotoManager, WishManager, PhotoMode } from '../systems/Memories.js';
import { Ceremony } from '../systems/Ceremony.js';
import { ProgressManager } from '../systems/ProgressManager.js';
import { UI } from '../ui/UI.js';
import { windUniform } from '../world/props.js';
import { GrassField } from '../world/Ground.js';
import { Decor } from '../world/Decor.js';
import { Water } from '../world/Water.js';
import { Atmosphere } from './Atmosphere.js';
import { Horizon } from '../world/Horizon.js';
import { Celestial } from '../world/Celestial.js';
import { AmbientShow } from '../systems/AmbientShow.js';
import { Transport } from '../systems/Transport.js';
import { Play } from '../systems/Play.js';
import { Events } from '../systems/Events.js';
import { setLampLevel } from '../world/materials.js';

// pr limits display density. ss adds supersampling for stills.
const QUALITY = {
  smooth: { label: '极致流畅', desc: '帧率优先 · 镜头最跟手', pr: 1.25, ss: 1, msaa: 2, shadowSize: 1024, bloomLevels: 4, bloomStrength: 0.42, particleScale: 0.7, reflect: 0, reflectScale: 0.4, reflectEvery: 3, viewDist: 210, grass: 0.5, ao: false, lights: 2, aniso: 8, atmosphere: 0.6 },
  hd: { label: '超清画质', desc: '原生分辨率 · 清晰稳定', pr: 2, ss: 1, msaa: 4, shadowSize: 2048, bloomLevels: 5, bloomStrength: 0.48, particleScale: 1, reflect: 1, reflectScale: 0.5, reflectEvery: 2, viewDist: 270, grass: 1, ao: false, lights: 4, aniso: 16, atmosphere: 1 },
  ultra: { label: '极致画质', desc: '实时倒影 · 4K 阴影 · 更多粒子', pr: 2, ss: 1, msaa: 4, shadowSize: 4096, bloomLevels: 5, bloomStrength: 0.5, particleScale: 1.3, reflect: 2, reflectScale: 0.7, reflectEvery: 1, viewDist: 360, grass: 1.4, ao: false, lights: 4, aniso: 16, atmosphere: 1 },
  cinematic: { label: '电影级画质', coat: true, desc: '超采样 · 环境光遮蔽 · 拍照首选', pr: 2.5, ss: 1.25, msaa: 8, shadowSize: 4096, bloomLevels: 6, bloomStrength: 0.52, particleScale: 1.5, reflect: 2, reflectScale: 1, reflectEvery: 1, viewDist: 520, grass: 1.8, ao: true, lights: 4, aniso: 16, atmosphere: 1.2 },
};
// 智能画质 = 超清 settings + adaptive feature scaling driven by measured GPU/CPU frame time
const PRESETS = ['smart', 'smooth', 'hd', 'ultra', 'cinematic'];
const PRESET_INFO = { smart: { label: '智能超清', desc: '推荐 · 以 60 帧为目标自动调节，性能充足时启用超采样' }, ...Object.fromEntries(Object.entries(QUALITY).map(([k, v]) => [k, { label: v.label, desc: v.desc }])) };
const LEGACY = { low: 'smooth', medium: 'smooth', high: 'hd', fluid: 'smooth' };
// Only smart mode adjusts detail while playing. Keep the full atmosphere at every level.
const LADDER = ['远处装饰动画降频', '倒影降频', '阴影更新降频', '背景粒子减量', '远景细节简化', '次要后期精简', '抗锯齿 4×→2×', '分辨率 92%', '分辨率 85%', '分辨率 75%'];
const STEP = { stride: 1, refl: 2, shadow: 3, particles: 4, detail: 5, post: 6, msaa: 7, res92: 8, res85: 9, res75: 10 };

// ------------------------------------------------------------------------------------------- Engine
class Engine {
  constructor(ctx, canvas) {
    this.ctx = ctx;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    r.toneMapping = THREE.AgXToneMapping;      // filmic, keeps saturated golds/pinks from clipping to white
    r.toneMappingExposure = 1.1;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.info.autoReset = false;
    this.maxAniso = r.capabilities.getMaxAnisotropy();
    this.gpu = new GpuTimer(r);
    const gl = r.getContext();
    this.sampleCounts = Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES) || []);
    this.presets = PRESET_INFO;
    this.lod = 0;              // adaptive ladder position (see LADDER)
    this.dyn = 1;
    this.frameHist = [];       // last 240 frame intervals (ms) for the diagnostics graph & 1% lows
    this.cpuMs = 0; this.fps = 60;
    this.win = []; this.cpuWin = [];
    this.adv = JSON.parse(localStorage.getItem('bk-adv') || '{}');
    let saved = localStorage.getItem('bk-quality'); saved = LEGACY[saved] || saved;
    this.qualityName = PRESETS.includes(saved) ? saved : 'smart';
    this._resolveQ();
    this.cullGroups = [];
    this.sections = [];
  }
  _resolveQ() {
    this.adaptive = this.qualityName === 'smart';
    const base = this.adaptive ? { ...QUALITY.hd, shadowSize: 3072, pixBudget: 4.2e6 } : QUALITY[this.qualityName];
    this.q = { ...base, ...this.adv, label: PRESET_INFO[this.qualityName].label };
    if (this.adv.shadows === false) this.q.shadowSize = 0;
    this.userScale = this.adv.res ?? 1;
    this.fpsCap = this.adv.fpsCap ?? 0;
  }
  setup(scene, camera) {
    this.scene = scene; this.camera = camera;
    const r = this.renderer;
    const pm = new THREE.PMREMGenerator(r);
    scene.environment = pm.fromScene(this._envScene(), 0.02).texture;
    scene.environmentIntensity = 0.55;
    pm.dispose();
    this._buildComposer();
    addEventListener('resize', () => {
      cancelAnimationFrame(this.resizeFrame);
      this.resizeFrame = requestAnimationFrame(() => this.resize());
    });
  }
  /** Reflection/ambient environment matching the romantic twilight (Phase 5). The previous one was a near-black
   *  night dome (≈0.05 brightness): every metallic trim (gold bands, rails, frames, 57 materials) reflected
   *  almost black, and every surface's grazing-angle Fresnel reflection darkened its silhouette — the
   *  "black edges" on models. Now: lavender-blue sky, rose-peach horizon glow, warm pearl ground (what a surface
   *  sees below the horizon), a ring of warm and pink festival lights and the moon, so gold reads as gold. */
  _envScene() {
    const s = new THREE.Scene();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(50, 48, 24), new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `varying vec3 vD; void main(){ float h = vD.y;
        vec3 zen = vec3(0.20,0.20,0.42), hor = vec3(0.78,0.52,0.66), ground = vec3(0.42,0.34,0.40);
        vec3 c = mix(hor, zen, smoothstep(0.0, 0.7, h));
        c += vec3(0.55,0.32,0.36) * exp(-abs(h)*9.0);                 // warm afterglow band at the horizon
        c = mix(c, ground, 1.-smoothstep(-0.25,0.02,h));
        // A ring of recessed windows and upright soft lights reflected in glazed objects.
        float a=atan(vD.x,vD.z);
        vec2 cell=vec2(fract(a*25.465),fract(h*19.));
        float frame=smoothstep(.04,.21,min(cell.x,1.-cell.x))*smoothstep(.08,.2,min(cell.y,1.-cell.y));
        float skyline=smoothstep(-.091,-.021,h)*(1.-smoothstep(.12,.22,h-.08*cos(a*16.)));
        c=mix(c,vec3(.078,.04,.12)+vec3(4.15,1.68,.47)*frame*pow(max(0.,cos(ceil(a*25.465)*8.)),4.),skyline*.81);
        c+=vec3(8.4,5.1,2.5)*pow(abs(cos(6.*a)),139.)*smoothstep(.02,.05,h)*(1.-smoothstep(.19,.42,h));
        c+=vec3(2.2,2.8,5.6)*pow(max(0.,dot(vD,normalize(vec3(-.21,.83,-.28)))),16.);                // pearl paving / lit ground below
        gl_FragColor = vec4(c,1.0); }`,
    }));
    s.add(dome);
    const warm = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.74, 0.46).multiplyScalar(4) });
    const pink = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.58, 0.74).multiplyScalar(3) });
    const moon = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.75, 0.8, 1.0).multiplyScalar(5) });
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.1), i % 3 === 0 ? pink : warm);
      m.position.set(Math.sin(a) * 30, 2.5 + (i % 2) * 4.5, Math.cos(a) * 30); m.lookAt(0, 0, 0); s.add(m);
    }
    const mm = new THREE.Mesh(new THREE.CircleGeometry(4, 24), moon); mm.position.set(-20, 22, 30); mm.lookAt(0, 0, 0); s.add(mm);
    return s;
  }
  _buildComposer() {
    const r = this.renderer, q = this.q;
    const dof = this.bokeh?.enabled;
    const focus = this.bokeh?.uniforms.focus.value, aperture = this.bokeh?.uniforms.aperture.value;
    if (this.composer) {
      for (const pass of this.composer.passes) pass.dispose?.();
      this.composer.dispose();
    }
    const wanted = this.lod >= STEP.msaa ? Math.min(q.msaa, 2) : q.msaa;
    const available = this.sampleCounts.filter(n => n > 1);
    const samples = wanted > 1 && available.length ? Math.max(Math.min(...available), ...available.filter(n => n <= wanted)) : 0;
    const contactCamera=!q.ao && this.adv.ao!==false && this.lod<STEP.post && this.qualityName!=='smooth' ? this.camera : null;
    const depthTexture=contactCamera ? new THREE.DepthTexture(2,2,THREE.UnsignedIntType) : null;
    const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples, depthTexture });
    const c = this.composer = new EffectComposer(r, rt);
    // Use integer drawing-buffer sizes, including at fractional Windows display scaling.
    c.setPixelRatio(1);
    c.addPass(new RenderPass(this.scene, this.camera));
    const ao = q.ao && this.lod < STEP.post;
    if (ao) {
      this.gtao = new GTAOPass(this.scene, this.camera, 2, 2, undefined, { radius: 0.5, distanceExponent: 1.5, thickness: 1, scale: 1, samples: 12 });
      this.gtao.blendIntensity = 0.7;
      c.addPass(this.gtao);
    } else this.gtao = null;
    // selective bloom: only genuinely emissive HDR pixels (> 1.0) glow; lit surfaces stay crisp.
    // Also sanitises NaN/Inf (no separate full-screen pass any more).
    this.bloom = new FastBloomPass({ contactCamera, strength: q.bloomStrength, threshold: 1.0, knee: 0.4, radius: 1.0, levels: this.lod >= STEP.post ? 4 : q.bloomLevels });
    this.bloom.bloomOn = q.bloom !== false;
    c.addPass(this.bloom);
    this.bokeh = new BokehPass(this.scene, this.camera, { focus: 20, aperture: 0.0006, maxblur: 0.012 });
    this.bokeh.enabled = false;
    c.addPass(this.bokeh);
    this.outputPass = new OutputPass();
    this.outputPass.enabled = false;   // bloom composite tone-maps directly to the screen
    c.addPass(this.outputPass);
    this.setDOF(dof, focus, aperture === undefined ? undefined : aperture / 0.0012);
    this.resize();
  }
  basePR() {
    let pr = Math.min(devicePixelRatio, this.q.pr) * this.q.ss;
    if (this.adaptive) {
      // Extra samples help fine gold wires on 1x displays. Release them before scaling below native.
      if (devicePixelRatio === 1 && this.lod < STEP.refl && this.userScale === 1) pr *= 1.125;
      pr = Math.min(pr, Math.sqrt(this.q.pixBudget / Math.max(1, innerWidth * innerHeight)));
    }
    return pr * this.userScale;
  }
  pixelRatio() { return this.basePR() * this.dyn; }
  resize(pr = this.pixelRatio()) {
    if (!this.composer) return;
    const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight);
    const r = this.renderer;
    if (r.getPixelRatio() !== pr || r.domElement.width !== Math.floor(w * pr) || r.domElement.height !== Math.floor(h * pr)) {
      r.setDrawingBufferSize(w, h, pr);
    }
    const rt = this.composer.renderTarget1;
    if (rt.width !== r.domElement.width || rt.height !== r.domElement.height) {
      this.composer.setSize(r.domElement.width, r.domElement.height);
    }
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.ctx.bus?.emit('resize');
  }
  setQuality(name, auto = false) {
    name = LEGACY[name] || name;
    if (!PRESETS.includes(name)) return;
    this.qualityName = name; this.lod = 0; this.dyn = 1;
    this._slow = this._fast = 0;
    this.win.length = this.cpuWin.length = 0;
    if (!auto) localStorage.setItem('bk-quality', name);
    this._resolveQ();
    this.applyAll();
    this._buildComposer();
    this.ctx.bus.emit('quality', name);
  }
  /** Advanced overrides on top of the preset (分辨率/抗锯齿/阴影/倒影/粒子/光照/视距/帧率上限…). */
  setAdvanced(k, v) {
    if (v === null || v === undefined) delete this.adv[k]; else this.adv[k] = v;
    localStorage.setItem('bk-adv', JSON.stringify(this.adv));
    this._resolveQ();
    if (k === 'bloom') this.bloom.bloomOn = this.q.bloom !== false;
    else if (k === 'res') this.resize();
    else {
      this.applyAll();
      if (['msaa', 'bloomLevels', 'ao'].includes(k)) this._buildComposer(); else this.resize();
    }
    this.ctx.bus.emit('quality', this.qualityName);
  }
  resetAdvanced() { this.adv = {}; localStorage.removeItem('bk-adv'); this.setQuality(this.qualityName); }
  /** Push the effective (preset + advanced + adaptive) settings into every system. */
  applyAll(adjusting = false) {
    const q = this.q, L = this.lod, Qc = this.ctx.quality;
    Qc.animStride = L >= STEP.stride ? 2 : 1;
    Qc.particleScale = q.particleScale * (L >= STEP.particles ? 0.65 : 1);
    Qc.reflect = q.reflect; Qc.reflectScale = q.reflectScale; Qc.reflectEvery = Math.max(q.reflectEvery, L >= STEP.refl ? 3 : 1);
    Qc.reflections = q.reflect > 0;
    Qc.shadowEvery = L >= STEP.shadow ? 4 : 2;
    Qc.detail = L >= STEP.detail ? 0.78 : 1;
    Qc.atmosphere = q.atmosphere;
    Qc.grass = q.grass * Qc.detail;
    Qc.lights = q.lights;
    this.ctx.grass?.setDensity(Qc.grass);
    if (adjusting) return;
    this.budget = q.lights;
    this.applyShadows();
    this.applyCoats();
    this.sharpenTextures();
    this.ctx.bus?.emit('qualityApplied');
  }
  /** Clearcoat doubles the lighting work of every pixel it covers (measured ≈25 ms at the plaza on M2 at
   *  2560×1600). Below the cinematic preset it is kept only on hero materials (userData.hero, e.g. the cake);
   *  elsewhere the coat's gloss is approximated by a lower base roughness. Reversible: originals are kept. */
  applyCoats() {
    const on = !!this.q.coat;
    this.scene.traverse(o => {
      const m = o.material; if (!m?.isMeshPhysicalMaterial || m.userData.hero) return;
      const u = m.userData;
      if (u.cc0 === undefined) { if (!(m.clearcoat > 0)) return; u.cc0 = m.clearcoat; u.r0 = m.roughness; }
      const cc = on ? u.cc0 : 0, r = on ? u.r0 : THREE.MathUtils.lerp(u.r0, Math.max(0.06, m.clearcoatRoughness), 0.6 * u.cc0);
      if (m.clearcoat !== cc) { m.clearcoat = cc; m.roughness = r; m.needsUpdate = true; }
    });
  }
  applyShadows() {
    const r = this.renderer, q = this.q, ml = this.ctx.sky?.moonLight;
    const on = q.shadowSize > 0;
    const changed = r.shadowMap.enabled !== on;
    r.shadowMap.enabled = on;
    if (ml) {
      ml.castShadow = on;
      if (on) r.shadowMap.needsUpdate = true;
      if (on && ml.shadow.mapSize.x !== q.shadowSize) { ml.shadow.mapSize.set(q.shadowSize, q.shadowSize); ml.shadow.map?.dispose(); ml.shadow.map = null; }
    }
    if (changed) this.scene.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => (m.needsUpdate = true)); });
  }
  /** Sharpen every texture: anisotropic filtering + trilinear mipmaps (oblique ground stays crisp). */
  sharpenTextures() {
    if (!this.scene) return 0;
    const seen = new Set(), an = Math.min(this.maxAniso, this.q.aniso || 16);
    this.scene.traverse(o => {
      const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const m of mats) for (const k of ['map', 'emissiveMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'bumpMap', 'alphaMap']) {
        const t = m[k]; if (!t || seen.has(t)) continue; seen.add(t);
        if (t.generateMipmaps !== false && !t.isRenderTargetTexture && t.anisotropy !== an) { t.anisotropy = an; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; }
      }
    });
    return seen.size;
  }
  setDOF(on, focus = 20, aperture = 0.6) {
    this.bokeh.enabled = !!on; this.outputPass.enabled = !!on;
    // When bloom writes directly to screen, keep using the same MSAA target.
    this.bloom.needsSwap = !!on;
    this.outputPass.needsSwap = false;
    if (on) { const u = this.bokeh.uniforms; u.focus.value = focus; u.aperture.value = aperture * 0.0012; u.maxblur.value = 0.014; }
  }
  stats() { return `${this.q.label} · ${Math.round(this.fps)} FPS · 渲染倍率 ${this.renderer.getPixelRatio().toFixed(2)} · ${this.renderer.info.render.calls} draw calls`; }
  /** World sections: groups hidden (and their updates paused) when far from the camera. */
  addCull(group, center, radius, owner) { const s = { group, center: center.clone(), radius, owner, active: true, name: group.name }; this.cullGroups.push(s); if (owner) owner.__section = s; return s; }
  updateCulling() {
    // Update on teleports too. Waiting eight frames made entire districts pop into view.
    const cam = this.camera.position;
    const vd = this.q.viewDist * (this.ctx.quality.detail ?? 1);
    let n = 0;
    for (const c of this.cullGroups) {
      const d = Math.hypot(cam.x - c.center.x, cam.z - c.center.z) - c.radius;
      c.active = d < vd || cam.y > 60 || c.pin;
      c.group.visible = c.active;
      if (c.active) n++;
    }
    this.activeSections = n;
  }
  /** Adaptive performance (智能画质): driven by the real GPU time (timer query) and CPU time, so a
   *  background/throttled tab or vsync never fools it. Sheds the least visible features first. */
  perf(dt, cpuMs) {
    const ms = dt * 1000;
    this.frameHist.push(ms); if (this.frameHist.length > 240) this.frameHist.shift();
    this.win.push(ms); this.cpuWin.push(cpuMs);
    if (this.win.length < 45) return;
    const sorted = [...this.win].sort((a, b) => a - b);
    const med = sorted[sorted.length >> 1];
    this.cpuMs = this.cpuWin.reduce((a, b) => a + b, 0) / this.cpuWin.length;
    this.win.length = 0; this.cpuWin.length = 0;
    this.fps = 1000 / med;
    this.ctx.bus.emit('perf');
    if (!this.adaptive || document.hidden || !this.ctx.started) return;
    const target = this.fpsCap || 60, budget = 1000 / target;
    const measured = this.gpu.ok && this.gpu.samples.length >= 10 && this.gpu.ms > 0;
    // Vsync alone produces a 16.7 ms median on 60 Hz displays. In the fallback path, only
    // count missed frames as overload, and allow recovery after sustained smooth playback.
    const cost = measured ? Math.max(this.gpu.ms, this.cpuMs) : Math.max(med, this.cpuMs);
    this.lastCost = cost;
    if (cost > budget * (measured ? 0.98 : 1.13)) this._slow = (this._slow || 0) + 1; else this._slow = 0;
    if (cost < budget * (measured ? 0.72 : 1.04)) this._fast = (this._fast || 0) + 1; else this._fast = 0;
    // far over budget: take several steps at once (converges in seconds instead of ~15 s); hysteresis unchanged
    if (this._slow >= 2 && this.lod < LADDER.length) { this._slow = 0; const k = cost > budget * 1.6 ? 3 : cost > budget * 1.25 ? 2 : 1; this.setLod(Math.min(LADDER.length, this.lod + k)); }
    else if (this._fast >= 5 && this.lod > 0) { this._fast = 0; this.setLod(this.lod - 1); }
  }
  setLod(l) {
    const prev = this.lod; this.lod = l;
    this.dyn = l >= STEP.res75 ? 0.75 : l >= STEP.res85 ? 0.85 : l >= STEP.res92 ? 0.92 : 1;
    this.applyAll(true);
    if ((prev >= STEP.post) !== (l >= STEP.post) || (prev >= STEP.msaa) !== (l >= STEP.msaa)) this._buildComposer(); else this.resize();
  }
  /** Frame statistics for the diagnostics panel. */
  frameStats() {
    const h = this.frameHist; if (!h.length) return null;
    const s = [...h].sort((a, b) => a - b);
    const avg = h.reduce((a, b) => a + b, 0) / h.length;
    const p99 = s[Math.min(s.length - 1, Math.floor(s.length * 0.99))], p95 = s[Math.min(s.length - 1, Math.floor(s.length * 0.95))];
    return { avgFps: 1000 / avg, low1: 1000 / p99, avgMs: avg, p95, p99, hist: h, gpuMs: this.gpu.ok ? this.gpu.ms : null, cpuMs: this.cpuMs };
  }
  render() {
    const r = this.renderer;
    r.info.reset();
    this._sf = (this._sf || 0) + 1;
    r.shadowMap.autoUpdate = false;
    if (this._sf % (this.ctx.quality.shadowEvery || 2) === 0 || this.ctx.ceremony?.running) r.shadowMap.needsUpdate = true;
    // Share current transforms across the mirror, main and optional depth passes.
    this.camera.updateMatrixWorld();
    this.scene.updateMatrixWorld();
    this.scene.matrixWorldAutoUpdate = false;
    this.gpu.begin();
    try {
      this.ctx.water?.renderReflection(this._sf);
      this.composer.render();
    } finally {
      this.gpu.end();
      this.scene.matrixWorldAutoUpdate = true;
    }
  }
  /** Light budget: keep a constant number of point lights visible (the most relevant ones) so shader
   *  programs never need recompiling, while dozens of decorative lights exist in the world. */
  /** Real-time light manager. three.js compiles the NUMBER of point and spot lights into every lit shader, so
   *  any change in those counts recompiles every visible material (measured: 33 programs, ~5 s freeze on the
   *  east side, where fewer lamps were near than the budget). The counts are therefore held constant: exactly
   *  `budget` lights (one spot slot, the rest point lights) are visible at all times — the nearest eligible ones, padded
   *  with dark placeholder lights when too few are near. Owners switch their lights by intensity, never by
   *  visibility (see Transport). Lights in hidden sections are not eligible. */
  initLights(budget) {
    this.budget = budget;
    this.pointLights = []; this.spotLights = [];
    this.scene.traverse(o => { if (o.userData.always || o.userData.pad) return; if (o.isSpotLight) this.spotLights.push(o); else if (o.isPointLight) this.pointLights.push(o); });
    // one budget for both kinds, as before (M2 cost grows with the TOTAL light count): 1 spot slot, the rest points
    this.spotBudget = Math.min(1, this.spotLights.length);
    this._pads = this._pads || { point: [], spot: [] };
    const pad = (kind, n) => { const list = this._pads[kind]; while (list.length < n) { const l = kind === 'spot' ? new THREE.SpotLight(0, 0, 1) : new THREE.PointLight(0, 0, 1); l.userData.pad = true; l.layers.enable(1); l.position.set(0, -500, 0); this.scene.add(l); if (l.target) this.scene.add(l.target); list.push(l); } };
    pad('point', 8); pad('spot', 3);
    this._w = new THREE.Vector3();
    this.updateLights(true);
  }
  updateLights(force) {
    if (!this.pointLights) return;
    // runs every frame (≈40 lights, negligible): culling or an effect switch may hide a lamp's section at any
    // time, and the rendered count must never change between frames
    const cam = this.camera.position, w = this._w;
    // allocation-free (Phase 6: this ran every frame and fed the GC): reusable score slots, insertion sort
    const pool = this._lp || (this._lp = []), order = this._lo || (this._lo = []);
    const assign = (lights, n, pads) => {
      let k = 0;
      for (const l of lights) {
        let vis = true; for (let o = l.parent; o; o = o.parent) if (!o.visible) { vis = false; break; }
        if (!l.parent || !vis || !((l.userData.baseI ?? l.intensity) > 0.01)) { l.visible = false; continue; }
        l.getWorldPosition(w);
        const e = pool[k] || (pool[k] = { l: null, s: 0 }); e.l = l; e.s = w.distanceTo(cam) - (l.distance || 40) + (l.userData.priority || 0);
        let j = k++; while (j > 0 && order[j - 1].s > e.s) { order[j] = order[j - 1]; j--; } order[j] = e;
      }
      for (let i = 0; i < k; i++) order[i].l.visible = i < n;
      const used = Math.min(n, k);
      for (let i = 0; i < pads.length; i++) pads[i].visible = i < n - used;
      return used;
    };
    this.activeLights = assign(this.pointLights, Math.max(1, this.budget - this.spotBudget), this._pads.point);
    this.activeSpots = assign(this.spotLights, this.spotBudget, this._pads.spot);
  }
  /** High resolution still capture (UI already hidden by photo mode). */
  async capture(scale = 2) {
    const r = this.renderer;
    const maxW = Math.min(r.capabilities.maxTextureSize, 8192);
    const base = Math.min(devicePixelRatio, 2);
    const pr = Math.min(base * scale, maxW / Math.max(innerWidth, innerHeight));
    try {
      this.resize(pr);
      this.render();
      return r.domElement.toDataURL('image/png');
    } finally {
      this.resize();
    }
  }
}

// ------------------------------------------------------------------------------------------- App
export class App {
  constructor() {
    const listeners = new Map();
    const bus = {
      on: (e, f) => { if (!listeners.has(e)) listeners.set(e, new Set()); listeners.get(e).add(f); return () => listeners.get(e).delete(f); },
      emit: (e, ...a) => listeners.get(e)?.forEach(f => { try { f(...a); } catch (err) { console.error(err); } }),
    };
    this.ctx = {
      bus, storage: Storage, time: 0, started: false, uiVisible: true,
      lampBoost: 1, exposureMul: 1, baseFov: 68,
      reduceMotion: Progress.get('reduceMotion', matchMedia('(prefers-reduced-motion: reduce)').matches),
      quality: { reflections: true, particleScale: 1 },
    };
  }
  progress(p, label) {
    const bar = document.querySelector('#loader .bar i'), lab = document.querySelector('#loader .lbl');
    if (bar) bar.style.width = Math.round(p * 100) + '%';
    if (lab && label) lab.textContent = label;
  }
  async step(p, label, fn) {
    this.progress(p, label);
    await nextFrame(); await nextFrame();
    try { return await fn(); } catch (e) { console.error(`[build] ${label}`, e); this.errors = (this.errors || 0) + 1; }
  }

  async boot() {
    const ctx = this.ctx;
    ctx.app = this;
    ctx.config = await new Config().load();
    document.title = ctx.config.data.title || document.title;
    this._applyAccent();
    const canvas = document.getElementById('scene');
    const engine = ctx.engine = new Engine(ctx, canvas);
    ctx.renderer = engine.renderer;
    Object.assign(ctx.quality, { particleScale: engine.q.particleScale, reflections: engine.q.reflect > 0, reflect: engine.q.reflect, reflectScale: engine.q.reflectScale, reflectEvery: engine.q.reflectEvery, animStride: 1, shadowEvery: 2, detail: 1, atmosphere: engine.q.atmosphere, grass: engine.q.grass });
    const saved = JSON.parse(localStorage.getItem('bk-settings') || '{}');
    if (saved.fov) ctx.baseFov = saved.fov;
    const scene = ctx.scene = new THREE.Scene();
    const camera = ctx.camera = new THREE.PerspectiveCamera(ctx.baseFov, innerWidth / innerHeight, 0.1, 2400);
    camera.position.set(0, 3.2, 172);
    camera.lookAt(0, 6, 120);
    engine.setup(scene, camera);
    ctx.physics = new Physics();
    ctx.surfaceType = p => (Math.hypot(p.x, p.z) < 56 || (Math.abs(p.x) < 28 && p.z < -108 && p.z > -148) ? 'stone' : 'grass');

    await this.step(0.04, '正在点亮星空…', () => { ctx.atmo = new Atmosphere(ctx); ctx.sky = new Sky(ctx); engine.applyShadows(); });
    await this.step(0.08, '正在准备魔法粒子…', () => {
      ctx.magic = new ParticlePool(scene, 14000, { name: 'magic' });
      ctx.confetti = new Confetti(scene, 2400);
      ctx.interact = new Interaction(ctx);
      ctx.audio = new Audio(ctx);
      ctx.player = new Player(ctx);
      Object.assign(ctx.player.settings, saved);
      ctx.director = new Director(ctx);
      ctx.photos = new PhotoManager(ctx);
      ctx.wishes = new WishManager(ctx);
      ctx.progress = new ProgressManager(ctx);
    });
    await this.step(0.14, '正在烘焙巨型生日蛋糕…', () => { ctx.cake = new Cake(ctx); scene.add(ctx.cake.group); });
    ctx.lighting = new Lighting(ctx);
    await this.step(0.26, '正在铺设王国大地…', () => buildTerrain(ctx));
    await this.step(0.27, '远方的城堡正在亮灯…', () => { ctx.horizon = new Horizon(ctx); });
    await this.step(0.29, '月光湖正在注满湖水…', () => { ctx.water = new Water(ctx); engine.addCull(ctx.water.group, new THREE.Vector3(-212, 0, 118), 95, ctx.water).pin = false; });
    await this.step(0.32, '正在搭建皇家广场…', () => { ctx.plaza = new Plaza(ctx); });
    await this.step(0.42, '正在推开盛典之门…', () => { ctx.entrance = new Entrance(ctx); });
    await this.step(0.50, '樱花正在盛开…', () => { ctx.garden = new Garden(ctx); });
    await this.step(0.58, '摩天轮正在亮灯…', () => { ctx.park = new Park(ctx); });
    await this.step(0.66, '水晶吊灯正在点亮…', () => { ctx.hall = new Hall(ctx); });
    ctx.palace = buildPalace(ctx);
    await this.step(0.72, '正在挂起回忆相框…', () => { ctx.gallery = new Gallery(ctx); });
    await this.step(0.77, '正在包装神秘礼物…', () => { ctx.gifts = new Gifts(ctx); });
    await this.step(0.82, '许愿池正在泛起星光…', () => { ctx.sanctuary = new Sanctuary(ctx); });
    await this.step(0.84, '正在布置花拱、灯柱与甜品亭…', () => { ctx.decor = new Decor(ctx); });
    await this.step(0.85, '观光列车正在驶入站台…', () => { ctx.transport = new Transport(ctx); });
    await this.step(0.86, '正在藏好记忆之星…', () => { ctx.secrets = ctx.secret = new Secrets(ctx); });
    await this.step(0.90, '正在准备烟花与天灯…', () => {
      ctx.lanterns = new Lanterns(ctx, 1400);
      ctx.fireworks = new Fireworks(ctx, 60000);
      ctx.fireworks.flashScale = Progress.get('reduceFlash', false) ? 0.25 : 1;
      ctx.games = new MiniGames(ctx);
      ctx.photoMode = new PhotoMode(ctx);
      ctx.ceremony = new Ceremony(ctx);
      ctx.celestial = new Celestial(ctx);
      ctx.ambientShow = new AmbientShow(ctx);
    });
    await this.step(0.92, '正在准备寻宝、热气球与花圃…', () => { ctx.play = new Play(ctx); ctx.events = new Events(ctx); });
    await this.step(0.94, '正在为草坪派对试音…', () => { ctx.fair = new LawnParty(ctx); });
    ctx.concert = new Concert(ctx);
    ctx.festivalGardens = new FestivalGardens(ctx);
    await this.step(.945, '为花海和垂樱挂上星灯…', () => {ctx.botanical=new Botanical(ctx);});
    ctx.wishingTrees=new WishingTree(ctx);
    ctx.peacocks=new Peacocks(ctx);
    royalRail(ctx);
    ctx.ballet=new WaterBallet(ctx);
    ctx.banquet=new Banquet(ctx);
    ctx.exposition=new Exposition(ctx);
    ctx.coaster=new Coaster(ctx);
    const swans={fine:porcelainSwan(true),small:porcelainSwan(false)};
    ctx.swanGate=buildGate(ctx,swans);
    ctx.waltz=new Waltz(ctx,swans);
    ctx.bowers=new Belvedere(ctx,swans);
    ctx.moonGarden=new MoonGarden(ctx);
    ctx.arcades=new Arcades(ctx);
    ctx.meadows=new Wildflowers(ctx);
    ctx.understory=new Understory(ctx);
    ctx.chimes=new Chimes(ctx);
    ctx.postOffice=new RabbitPost(ctx);
    ctx.midnight=new Midnight(ctx);
    salon(ctx);
    ctx.starFlight=new StarFlight(ctx);
    ctx.lighting.build();
    ctx.flowerDetail = flowerDetail(ctx,ctx.festivalGardens.bedLevels);
    await this.step(0.95, '正在布置生日控制中心…', () => {
      ctx.ui = new UI(ctx);
      ctx.wishes.restore?.();
      ctx.progress.checkUnlocks();
    });
    ctx.applyConfig = () => this.applyConfig();
    ctx.intro = replay => this.intro(replay);
    ctx.cinematicTour = () => this.cinematicTour();
    ctx.skip = () => { if (ctx.ceremony.running) ctx.ceremony.skip(); else { this.introAbort = true; ctx.director.cancel(); } };

    await this.step(0.965, '青草正在生长…', () => {
      ctx.grass = new GrassField(ctx);
      ctx.grass.setDensity(engine.q.grass);
      const Z = (o, x, z, r) => o?.group && engine.addCull(o.group, new THREE.Vector3(x, 0, z), r, o);
      Z(ctx.entrance, 0, 128, 40); Z(ctx.garden, -128, 6, 60); Z(ctx.park, 132, 6, 62); Z(ctx.hall, 0, -128, 40);
      Z(ctx.gallery, -100, -92, 30); Z(ctx.gifts, 100, -92, 28); Z(ctx.sanctuary, -104, 100, 36);
      for (const d of ctx.decor?.cullables || []) engine.addCull(d.group, d.center, d.radius);
      this.texCount = engine.sharpenTextures();
      // what the shared water mirror renders: landmarks, sky, lights & effects — not small clutter
      ctx.water.setReflectable([ctx.sky.group, ctx.cake.group, ctx.entrance.group, ctx.hall.group, ctx.sanctuary.group, ctx.garden.group, ctx.water.group, ctx.horizon.group, ...ctx.scene.children.filter(o => o.isPoints || o.type === 'InstancedMesh' && /tree|forest/i.test(o.name)),
        ctx.lanterns?.mesh, ctx.lanterns?.glow, ctx.fireworks?.pool?.points, ctx.magic?.points, ...(ctx.reflectExtra || [])]);
      // the reflection is a small rippled image: the cake's fine instanced details (pearls, roses, macarons, bulbs)
      // are invisible there but cost ~0.6M triangles per reflection frame, which pushed spawn over the GPU's
      // geometry cliff on every other frame. Tiers, crown, candles and large ornaments still reflect.
      ctx.cake.group.traverse(o => { if (!o.isInstancedMesh) return; o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere.radius < 0.9) o.layers.disable(1); });
      // moon shadow map: 140 m over 2048 texels (≈7 cm) with a 4-texel PCF blur (≈27 cm). Instanced details
      // smaller than ~12 cm in radius (pearls, beads, bulbs, sprinkles) cannot leave a visible shadow, so they skip
      // the shadow pass. Larger shapes (roses, balloons, tiers) are untouched.
      { const m = new THREE.Matrix4(), sc = new THREE.Vector3();
        scene.traverse(o => { if (!o.isInstancedMesh || !o.castShadow || !o.count) return; o.geometry.computeBoundingSphere(); o.getMatrixAt(0, m); sc.setFromMatrixScale(m);
          if (o.geometry.boundingSphere.radius * Math.max(sc.x, sc.y, sc.z) < 0.12) o.castShadow = false; }); }
      // default-atmosphere switches (ON unless the user turned them off; see core/Atmosphere.js)
      const atmoApply = (k, v) => {
        if (k === 'balloons' && ctx.decor?.driftMesh) ctx.decor.driftMesh.visible = v;
        if (k === 'petals') [ctx.garden?.petals, ctx.garden?.fireflies, ctx.entrance?.petals, ctx.water?.fireflies].forEach(o => o && (o.visible = v));
        if (k === 'architecture') ctx.horizon?.group.children.forEach(o => { if (o.isPoints) o.visible = v; });
      };
      for (const k of ['balloons', 'petals', 'architecture']) atmoApply(k, ctx.atmo.get(k));
      ctx.atmo.on(atmoApply);
      engine.applyAll();
    });
    ctx.fireworks.light.userData.always = true;
    engine.initLights(engine.q.lights);
    // warm up: compile shaders, upload textures while the loader is still visible
    // Every object is made visible for the compile: sections beyond the view distance (and toggled effects)
    // are hidden at this point, and renderer.compile skips hidden objects — their shaders then compiled on first
    // sight, freezing the page for up to 7.6 s on the first walk into the garden. compileAsync uses parallel
    // shader compilation where available, so the loading screen keeps animating.
    await this.step(0.97, '正在调校光影…', async () => {
      engine.updateLights(true); // lights keep their real on/off state so programs are built for the exact runtime light counts
      const hidden = []; scene.traverse(o => { if (!o.visible && !o.isLight) { hidden.push(o); o.visible = true; } });
      // compile against an offscreen target: the scene really renders into the bloom/composite chain (linear
      // colour, tone mapping in the final pass), and three.js keys programs on that — compiling for the screen
      // built sRGB + tone-mapped variants that were never used, so the real ones still compiled on first sight
      const r = engine.renderer, prev = r.getRenderTarget(), rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
      try { r.setRenderTarget(rt); const job = r.compileAsync ? r.compileAsync(scene, camera) : r.compile(scene, camera); r.setRenderTarget(prev); await job; }
      finally { r.setRenderTarget(prev); rt.dispose(); hidden.forEach(o => (o.visible = false)); }
      engine.render();
    });
    this.progress(1, '生日王国已经准备好了');
    this.timer = new THREE.Timer(); this.timer.connect?.(document);
    engine.renderer.setAnimationLoop(() => this.loop());
    // Observe live motion before incrementally merging static meshes.
    ctx.batcher = new StaticBatcher(ctx); ctx.batcher.start(1000);
    if (location.hash === '#debug') window.ctx = ctx;
    window.__kingdom = ctx;
    this.showWelcome();
  }

  _applyAccent() {
    const d = this.ctx.config.data, s = document.documentElement.style;
    if (d.accent) s.setProperty('--gold', d.accent);
    if (d.accent2) s.setProperty('--pink', d.accent2);
  }
  applyConfig() {
    const ctx = this.ctx, cfg = ctx.config.data;
    document.title = cfg.title || '生日王国';
    this._applyAccent();
    ctx.cake.setTexts(cfg); ctx.hall.dedication.userData.setText(cfg.name+' · 生日快乐');
    ctx.gallery.refresh();
    ctx.gallery.drawWishBoard?.();
    ctx.ui._hudStats();
    const w = document.getElementById('welcomeName'); if (w) w.textContent = cfg.name;
  }

  // --------------------------------------------------------------------------------- welcome & intro
  showWelcome() {
    const ctx = this.ctx, cfg = ctx.config.data;
    const loader = document.getElementById('loader'), wel = document.getElementById('welcome');
    wel.querySelector('.w-title').textContent = cfg.title;
    wel.querySelector('.w-sub').textContent = cfg.subtitle;
    const input = wel.querySelector('#nameInput');
    input.value = cfg.name === DEFAULT_CONFIG.name ? '' : cfg.name;
    input.placeholder = '输入寿星的名字（可选）';
    const updateName = () => {
      const name = wel.querySelector('#welcomeName');
      name.textContent = input.value.trim() || cfg.name;
      name.classList.toggle('long-name', name.textContent.length > 6);
    };
    updateName();
    input.addEventListener('input', updateName);
    loader.classList.add('done');
    setTimeout(() => loader.remove(), 1200);
    wel.classList.remove('hidden');
    // Put the cake beside the invitation on landscape screens. Restore the original camera
    // projection before control passes to either the opening sequence or the player.
    const layout = matchMedia('(min-width: 960px) and (min-aspect-ratio: 6/5)');
    const frameWelcome = () => {
      this.wideWelcome = layout.matches;
      const cam = ctx.camera;
      cam.fov = this.wideWelcome ? 52 : ctx.baseFov;
      if (this.wideWelcome) cam.setViewOffset(innerWidth, innerHeight, -innerWidth * 0.2, 0, innerWidth, innerHeight);
      else cam.clearViewOffset();
    };
    const offResize = ctx.bus.on('resize', frameWelcome);
    frameWelcome();
    this.welcomeOrbit = true;
    const go = async (skipIntro) => {
      if (this.entering) return;
      this.entering = true;
      const n = input.value.trim();
      if (n && n !== cfg.name) { ctx.config.set({ name: n }); ctx.cake.setTexts(cfg); ctx.hall.dedication.userData.setText(cfg.name+' · 生日快乐'); }
      await ctx.audio.init().catch(e => console.warn('audio', e));
      ctx.audio.sfx('magic');
      wel.classList.add('out');
      setTimeout(() => wel.remove(), 1200);
      this.welcomeOrbit = false;
      offResize();
      ctx.camera.fov = ctx.baseFov;
      ctx.camera.clearViewOffset();
      ctx.started = true;
      document.body.classList.add('started');
      if (skipIntro) this.finishIntro(); else this.intro();
    };
    wel.querySelector('#enterBtn').onclick = () => go(false);
    wel.querySelector('#quickBtn').onclick = () => go(true);
    input.addEventListener('keydown', e => { if (e.key === 'Enter') go(false); });
  }

  async intro(replay = false) {
    const ctx = this.ctx, { director: D, ui, player, entrance } = ctx;
    if (ctx.ceremony.running || this.introRunning) return;
    this.introRunning = true; this.introAbort = false;
    player.lock(true);
    ui.ceremonyMode(true);
    ctx.audio.ceremonyLock = true;
    ctx.audio.setMusic('wish');
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    try {
      if (replay) { await ui.fade(1, 600); entrance.toggleDoors(false); entrance.doorOpen = 0; }
      ctx.camera.position.set(-14, 20, 179); ctx.camera.lookAt(0, 11, 118);
      entrance.setLampsLevel(0);
      await ui.fade(0, 1800);
      ui.showChapter('第一章 · 为你而生的世界', ctx.config.fmt(ctx.config.data.welcome));
      await D.flyTo(V(0, 3.1, 149), V(0, 9.6, 118), 5.5);
      if (this.introAbort) throw 'abort';
      entrance.toggleDoors(true);
      entrance.revealLamps(4);
      await D.flyTo(V(0, 2.4, 134), V(0, 9, 60), 3.2);
      if (this.introAbort) throw 'abort';
      ctx.audio.setMusic('celebration');
      ctx.magic.burst(V(0, 8, 118), 400, { speed: 6, color: [[1, 0.85, 0.5], [1, 0.7, 0.8]], life: 2.6, size: 0.3, up: 2 });
      await D.path([V(0,2.4,134),V(0,2.94,109),V(-.58,2.5,82),V(.34,2.61,59),V(0,3.1,47),V(0,13,44)],
        [V(0,9,60),V(0,9,20),V(0,12,0),V(0,10,0),V(0,11,0),V(0,14,0)],11);
      if (this.introAbort) throw 'abort';
      ctx.confetti.rain(V(0, 0, 20), 30, 600, 30);
      await D.orbit(V(0, 0, 0), 44, 13, 0, Math.PI * 0.55, 8, 14);
      if (this.introAbort) throw 'abort';
      await D.flyTo(V(0, 1.62, 58), V(0, 10, 0), 4);
    } catch (e) { if (e !== 'abort') console.error(e); }
    D.cancel();
    if (this.introAbort) { await ui.fade(1, 300); }
    this.finishIntro(true);
    if (this.introAbort) await ui.fade(0, 600);
    this.introRunning = false;
  }
  finishIntro(fromIntro) {
    const ctx = this.ctx, { player, ui, entrance } = ctx;
    if (!entrance.doorTarget) entrance.toggleDoors(true);
    entrance.setLampsLevel(1);
    ui.ceremonyMode(false);
    ui.fade(0, 400);
    player.teleport(new THREE.Vector3(0, 0, 58), 0);
    player.yaw = 0; player.pitch = 0.14;
    player.lock(false);
    player.mode = 'walk';
    ctx.audio.ceremonyLock = false;
    ctx.audio.setZone('party');
    ctx.progress.unlock('firstSteps');
    const touch = document.body.classList.contains('is-touch');
    setTimeout(() => ui.showChapter('第二章 · 探索你的王国', touch ? '向前去点亮蜡烛，左右两侧是草坪派对 · 点地图选摊位' : '向前去点亮蜡烛，左右两侧是草坪派对 · 按 M 选摊位'), fromIntro ? 300 : 900);
    ui.toast(touch ? '左下摇杆移动 · 右侧滑动环顾 · 「互动」按钮与物品互动' : '点击画面即可用鼠标环顾 · WASD 移动 · E 互动', 5000);
  }

  async cinematicTour() {
    const ctx = this.ctx, { director: D, ui, player } = ctx;
    if (ctx.ceremony.running || this.introRunning) return;
    this.introRunning = true; this.introAbort = false;
    const back = player.pos.clone(), yaw = player.yaw;
    player.lock(true); ui.ceremonyMode(true);
    ui.showChapter('电影漫游', '跟随镜头，俯瞰整个生日王国');
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const shots = [
      [[0, 30, 150], [0, 12, 0], 5], [[60, 26, 60], [0, 12, 0], 6], [[150, 30, 50], [156, 27, 6], 6], [[120, 6, -40], [122, 4, -20], 5],
      [[80, 10, -70], [100, 5, -92], 5], [[30, 8, -100], [0, 8, -128], 5], [[-60, 8, -80], [-100, 4, -92], 6], [[-100, 12, -10], [-130, 4, 0], 6],
      [[-80, 10, 70], [-104, 6, 100], 6], [[0, 60, 120], [0, 0, 0], 7], [[0, 8, 44], [0, 14, 0], 5],
    ];
    try {
      for (const [p, l, d] of shots) { await D.flyTo(V(...p), V(...l), d); if (this.introAbort) break; }
    } catch (e) { console.error(e); }
    D.cancel();
    ui.ceremonyMode(false);
    player.teleport(back, yaw);
    player.lock(false); player.mode = 'walk';
    this.introRunning = false;
  }

  // --------------------------------------------------------------------------------- loop
  loop() {
    const ctx = this.ctx, engine = ctx.engine, cam = ctx.camera;
    const t0 = performance.now();
    // optional frame-rate cap (帧率上限); 0 = follow the display (60/90/120/144 Hz)
    if (engine.fpsCap) { if (this._lastF && t0 - this._lastF < 1000 / engine.fpsCap - 1.5) return; this._lastF = t0; }
    this.timer.update();
    const elapsed = this.timer.getDelta();
    const dt = Math.min(elapsed, 0.05);
    this.frameNo = (this.frameNo || 0) + 1;
    const stride = ctx.quality.animStride || 1, fno = this.frameNo;
    const t = this.timer.getElapsed();
    ctx.time = t;
    windUniform.value = t;
    if (this.welcomeOrbit) {
      const a = ctx.reduceMotion ? 0 : this.wideWelcome ? -.154 + .128 * Math.sin(t * .12 - .65) : .38 * Math.sin(t * .16 + .4);
      const radius = 70;
      cam.position.set(Math.sin(a) * radius, this.wideWelcome ? 24.1 : 22, Math.cos(a) * radius);
      cam.lookAt(0, this.wideWelcome ? 18.72 : 14.6, 0);
    }
    if (ctx.started) ctx.player.update(dt);
    ctx.director.update(dt);
    const scale = engine.renderer.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2));
    ctx.sky.update(dt, t, cam);
    ctx.lighting.update(scale);
    ctx.swanGate(ctx.reduceMotion||ctx.atmo.get('reduceMotion')?0:t);
    ctx.meadows.update();
    ctx.understory.update();
    ctx.waltz.update(dt);
    ctx.bowers.update(dt);
    ctx.moonGarden.update();
    ctx.arcades.update();
    ctx.flowerDetail();
    ctx.chimes.update(dt,t,scale);
    ctx.postOffice.update(dt);
    ctx.midnight.update(dt);
    ctx.starFlight.update();
    ctx.palace.update(dt,t);
    const u = (o, ...a) => {
      if (!o?.update) return;
      const sec = o.__section;
      if (sec) {
        if (!sec.active) return;   // distant section: hidden and paused
        if (stride > 1 && Math.hypot(cam.position.x - sec.center.x, cam.position.z - sec.center.z) > sec.radius + 40) {
          if ((fno + (sec.center.x | 0)) % stride) return;  // distant decorative animation at half rate
          if (typeof a[0] === 'number') a[0] *= stride;
        }
      }
      try { o.update(...a); } catch (e) { if (!o._err) { o._err = 1; console.error(e); } }
    };
    u(ctx.cake, dt, t, scale); u(ctx.plaza, dt, t, scale); u(ctx.entrance, dt, t, scale); u(ctx.garden, dt, t, scale);
    u(ctx.park, dt, t, scale); u(ctx.hall, dt, t); u(ctx.gallery, dt, t); u(ctx.gifts, dt, t);
    u(ctx.sanctuary, dt, t, scale); u(ctx.secrets, dt, t, scale); u(ctx.decor, dt, t, scale); u(ctx.play, dt, t); u(ctx.events, dt, t); ctx.water?.update(dt, t); ctx.transport?.update(dt, t); ctx.horizon?.update(dt, t); ctx.celestial?.update(dt, t); ctx.ambientShow?.update(dt);
    u(ctx.fair,dt,t);
    u(ctx.concert,dt,t);
    u(ctx.festivalGardens,dt,t);
    u(ctx.botanical,dt,t,scale);
    u(ctx.wishingTrees,dt);
    u(ctx.peacocks,dt,t);
    u(ctx.ballet,dt,t,scale);
    u(ctx.banquet);
    u(ctx.exposition,dt,t,scale);
    u(ctx.coaster,dt);
    ctx.magic.update(dt, cam, engine.renderer);
    ctx.confetti.update(dt, t, (x, z) => ctx.physics.groundAt(x, z, 60));
    u(ctx.fireworks, dt, t); u(ctx.lanterns, dt, t); u(ctx.games, dt, t);
    if (ctx.started) { u(ctx.interact, dt, t); ctx.progress.update(); }
    if (ctx.audio.ready) ctx.audio.updateListener(cam);
    ctx.grass?.update();
    engine.updateCulling();
    engine.updateLights();
    engine.render();
    const cpu = performance.now() - t0;     // includes the WebGL command submission
    if (elapsed > 0 && elapsed < 1 && !document.hidden) engine.perf(elapsed, cpu);
  }
}

export { QUALITY, PRESETS, PRESET_INFO, LADDER, setLampLevel, clamp, sleep };
