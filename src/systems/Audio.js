// Audio Manager: fully original, procedurally synthesised score & sound design (no licensing issues).
// Generative piano/strings/bells, the public-domain "Happy Birthday" melody, spatial fountains,
// zone ambiences, interaction SFX, optional custom music / voice messages and microphone blow detection.
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const VKEY = 'bk-audio-v1';

// "Happy Birthday to You" (public domain) in F major, 3/4. [midi, beats]
const HB = [[60, .75], [60, .25], [62, 1], [60, 1], [65, 1], [64, 2], [60, .75], [60, .25], [62, 1], [60, 1], [67, 1], [65, 2], [60, .75], [60, .25], [72, 1], [69, 1], [65, 1], [64, 1], [62, 1], [70, .75], [70, .25], [69, 1], [65, 1], [67, 1], [65, 3]];
const HB_CHORDS = [[53, 57, 60], [48, 52, 58], [48, 52, 58], [53, 57, 60], [51, 57, 60], [46, 50, 53], [53, 57, 60], [53, 57, 60]]; // per bar after pickup
const PROG = {
  explore: [[53, 57, 60, 64], [50, 53, 57, 60], [46, 50, 53, 57], [48, 52, 55, 58], [45, 48, 52, 55], [46, 50, 53, 57], [53, 57, 60, 64], [48, 52, 55, 60]],
  romantic: [[51, 55, 58, 62], [48, 51, 55, 58], [44, 48, 51, 55], [46, 50, 53, 58]],
  wish: [[53, 57, 60, 64], [46, 50, 53, 57], [50, 53, 57, 60], [48, 52, 55, 58]],
  secret: [[49, 53, 56, 60], [46, 49, 53, 56], [44, 48, 51, 56], [51, 55, 58, 61]],
};
const PENTA = [65, 67, 69, 72, 74, 77, 79, 81];

export class Audio {
  constructor(ctx) {
    this.ctx = ctx;
    this.ready = false;
    this.vol = Object.assign({ master: 0.85, music: 0.7, ambience: 0.6, sfx: 0.8, voice: 1, muted: false, mic: false }, JSON.parse(localStorage.getItem(VKEY) || '{}'));
    this.spatialDefs = [];
    this.musicMode = 'explore';
    this.ambZone = 'party';
  }
  saveVol() { localStorage.setItem(VKEY, JSON.stringify(this.vol)); this._applyVol(); }
  async init() {
    if (this.ready) return;
    const A = this.ac = new (window.AudioContext || window.webkitAudioContext)();
    this.master = A.createGain();
    const comp = A.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.3;
    this.master.connect(comp).connect(A.destination);
    this.bus = {};
    for (const k of ['music', 'ambience', 'sfx']) { this.bus[k] = A.createGain(); this.bus[k].connect(this.master); }
    this.musicGain = A.createGain(); this.musicGain.connect(this.bus.music);
    this.meter = A.createAnalyser();
    this.meter.fftSize = 256;
    this.musicGain.connect(this.meter);
    // reverb
    this.reverb = A.createConvolver(); this.reverb.buffer = this._impulse(3.2, 2.2);
    this.revSend = A.createGain(); this.revSend.gain.value = 0.9;
    this.revSend.connect(this.reverb).connect(this.bus.music);
    this.sfxRev = A.createGain(); this.sfxRev.gain.value = 0.5; this.sfxRev.connect(this.reverb);
    this.noiseBuf = this._noise(4);
    this.pianoWave = this._wave([1, 0.55, 0.35, 0.22, 0.12, 0.08, 0.05, 0.03]);
    this.ready = true;
    this._applyVol();
    this._ambience();
    this.spatialDefs.forEach(d => this._makeSpatial(d));
    this.nextTime = A.currentTime + 0.2; this.step = 0; this.bar = 0;
    this.timer = setInterval(() => this._schedule(), 50);
    if (A.state === 'suspended') await A.resume();
    this.ctx.bus.on?.('visibility', () => {});
  }
  _applyVol() {
    if (!this.ready) return;
    const t = this.ac.currentTime, v = this.vol;
    this.master.gain.setTargetAtTime(v.muted ? 0 : v.master, t, 0.1);
    this.bus.music.gain.setTargetAtTime(v.music * 0.9, t, 0.1);
    this.bus.ambience.gain.setTargetAtTime(v.ambience * 0.8, t, 0.1);
    this.bus.sfx.gain.setTargetAtTime(v.sfx, t, 0.1);
    if (this.customEl) this.customEl.volume = (v.muted ? 0 : v.master * v.music);
    if (this.voiceEl) this.voiceEl.volume = (v.muted ? 0 : v.master * v.voice);
  }
  _impulse(dur, decay) {
    const A = this.ac, n = A.sampleRate * dur, b = A.createBuffer(2, n, A.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay) * (i < 200 ? i / 200 : 1); }
    return b;
  }
  _noise(dur) {
    const A = this.ac, n = A.sampleRate * dur, b = A.createBuffer(1, n, A.sampleRate), d = b.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; b0 = 0.99765 * b0 + w * 0.099; b1 = 0.963 * b1 + w * 0.2965; b2 = 0.57 * b2 + w * 1.0526; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2; }
    return b;
  }
  _wave(h) { const re = new Float32Array(h.length + 1), im = new Float32Array(h.length + 1); h.forEach((a, i) => (im[i + 1] = a)); return this.ac.createPeriodicWave(re, im); }

  // ---------------------------------------------------------------- instruments
  _env(g, t, a, peak, d, sustain = 0.0001) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(Math.max(sustain, 0.0001), t + a + d); }
  piano(m, t, dur = 1.5, vel = 0.25, out = this.musicGain, rev = 0.35) {
    const A = this.ac, o = A.createOscillator(), o2 = A.createOscillator(), g = A.createGain(), f = A.createBiquadFilter();
    o.setPeriodicWave(this.pianoWave); o2.setPeriodicWave(this.pianoWave);
    o.frequency.value = mtof(m); o2.frequency.value = mtof(m) * 1.0015;
    f.type = 'lowpass'; f.frequency.setValueAtTime(Math.min(9000, mtof(m) * 8), t); f.frequency.exponentialRampToValueAtTime(Math.max(300, mtof(m) * 1.5), t + dur);
    this._env(g, t, 0.006, vel, dur * 1.4);
    o.connect(f); o2.connect(f); f.connect(g); g.connect(out);
    if (rev) { const s = A.createGain(); s.gain.value = rev; g.connect(s).connect(out === this.musicGain ? this.revSend : this.sfxRev); }
    o.start(t); o2.start(t); o.stop(t + dur * 1.6); o2.stop(t + dur * 1.6);
  }
  bell(m, t, vel = 0.12, out = this.musicGain, dur = 2.5) {
    const A = this.ac;
    for (const [r, a] of [[1, 1], [2.756, 0.35], [5.404, 0.12]]) {
      const o = A.createOscillator(), g = A.createGain();
      o.frequency.value = mtof(m) * r; o.type = 'sine';
      this._env(g, t, 0.003, vel * a, dur / r);
      o.connect(g); g.connect(out); const s = A.createGain(); s.gain.value = 0.6; g.connect(s).connect(out === this.musicGain ? this.revSend : this.sfxRev);
      o.start(t); o.stop(t + dur + 0.1);
    }
  }
  pad(notes, t, dur, vel = 0.05, bright = 900) {
    const A = this.ac, f = A.createBiquadFilter(), g = A.createGain();
    f.type = 'lowpass'; f.frequency.value = bright; f.Q.value = 0.5;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vel, t + Math.min(1.5, dur * 0.4)); g.gain.setValueAtTime(vel, t + dur * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.8);
    f.connect(g); g.connect(this.musicGain); const s = A.createGain(); s.gain.value = 0.7; g.connect(s).connect(this.revSend);
    for (const m of notes) for (const det of [-6, 5]) {
      const o = A.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = det;
      const lfo = A.createOscillator(), lg = A.createGain(); lfo.frequency.value = 4.5 + Math.random(); lg.gain.value = 3; lfo.connect(lg).connect(o.detune);
      o.connect(f); o.start(t); o.stop(t + dur + 1); lfo.start(t); lfo.stop(t + dur + 1);
    }
  }
  pluck(m, t, vel = 0.12, out = this.musicGain) {
    const A = this.ac, o = A.createOscillator(), g = A.createGain(), f = A.createBiquadFilter();
    o.type = 'triangle'; o.frequency.value = mtof(m); f.type = 'lowpass'; f.frequency.value = 3000;
    this._env(g, t, 0.004, vel, 1.2);
    o.connect(f).connect(g).connect(out); const s = this.ac.createGain(); s.gain.value = 0.5; g.connect(s).connect(this.revSend);
    o.start(t); o.stop(t + 1.4);
  }
  bass(m, t, dur, vel = 0.12) {
    const A = this.ac, o = A.createOscillator(), g = A.createGain();
    o.type = 'sine'; o.frequency.value = mtof(m);
    this._env(g, t, 0.02, vel, dur);
    o.connect(g).connect(this.musicGain); o.start(t); o.stop(t + dur + 0.2);
  }
  noiseHit(t, { f = 6000, q = 1, dur = 0.08, vel = 0.1, type = 'highpass', out = this.musicGain, sweep = null } = {}) {
    const A = this.ac, s = A.createBufferSource(), fl = A.createBiquadFilter(), g = A.createGain();
    s.buffer = this.noiseBuf; fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
    if (sweep) fl.frequency.exponentialRampToValueAtTime(sweep, t + dur);
    this._env(g, t, 0.003, vel, dur);
    s.connect(fl).connect(g).connect(out); s.start(t, Math.random() * 3); s.stop(t + dur + 0.1);
    return g;
  }
  kick(t, vel = 0.25) {
    const A = this.ac, o = A.createOscillator(), g = A.createGain();
    o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.25);
    this._env(g, t, 0.003, vel, 0.35); o.connect(g).connect(this.musicGain); o.start(t); o.stop(t + 0.5);
  }

  // ---------------------------------------------------------------- music
  setMusic(mode) {
    if (!this.ready) { this.musicMode = mode; return; }
    if(this.switchTimer && mode===this.pendingMode)return;
    if(!this.switchTimer && mode===this.musicMode)return;
    clearTimeout(this.switchTimer);
    const A = this.ac, t = A.currentTime;
    this.musicGain.gain.cancelScheduledValues(t);
    this.musicGain.gain.setTargetAtTime(0.0001, t, 0.35);
    this.pendingMode = mode;
    this.switchTimer = setTimeout(() => {
      this.switchTimer=null;
      this.musicMode = this.pendingMode; this.step = 0; this.bar = 0; this.hbPos = 0; this.nextTime = this.ac.currentTime + 0.1;
      this.musicGain.gain.setTargetAtTime(1, this.ac.currentTime, 0.6);
    }, 1300);
    if (this.customEl) { if (['explore', 'romantic'].includes(mode)) this.customEl.play().catch(() => {}); else this.customEl.pause(); }
  }
  _schedule() {
    const A = this.ac;
    if (!A || A.state !== 'running') return;
    if (this.nextTime < A.currentTime - 0.5) this.nextTime = A.currentTime + 0.05;
    while (this.nextTime < A.currentTime + 0.25) {
      const mode = this.pendingMode && this.musicGain.gain.value < 0.05 ? null : this.musicMode;
      const dur = this._tick(mode, this.nextTime);
      this.nextTime += dur;
    }
  }
  _tick(mode, t) {
    const useCustom = this.customEl && ['explore', 'romantic'].includes(mode);
    if (!mode || useCustom) return 0.25;
    if (mode === 'celebration' || mode === 'finale') return this._hbTick(t, mode === 'finale');
    const tempo = { explore: 72, romantic: 64, wish: 56, secret: 60 }[mode] || 70;
    const eighth = 60 / tempo / 2;
    const prog = PROG[mode] || PROG.explore;
    const chord = prog[this.bar % prog.length];
    const s = this.step;
    if (s === 0) {
      this.pad(chord.map(n => n + 12), t, eighth * 8, mode === 'wish' ? 0.035 : 0.028, mode === 'secret' ? 1400 : 1000);
      this.bass(chord[0] - 12, t, eighth * 6, mode === 'wish' ? 0.05 : 0.09);
    }
    if (mode === 'explore' || mode === 'romantic') {
      const arp = [0, 1, 2, 3, 2, 1, 2, 3];
      const n = chord[arp[s]] + 12 + (s >= 4 && mode === 'romantic' ? 12 : 0);
      mode === 'romantic' ? this.pluck(n, t, 0.07) : this.piano(n, t, 1.6, 0.075 + (s === 0 ? 0.03 : 0));
      if ((s === 0 || s === 4) && Math.random() < 0.55) {
        this.melIdx = Math.max(0, Math.min(PENTA.length - 1, (this.melIdx ?? 3) + Math.floor(Math.random() * 3) - 1));
        this.piano(PENTA[this.melIdx] + (mode === 'romantic' ? 0 : 0), t + eighth * 0.02, 2.5, 0.11);
      }
      if (Math.random() < 0.06) this.bell(PENTA[Math.floor(Math.random() * PENTA.length)] + 12, t, 0.035);
    } else if (mode === 'wish' || mode === 'secret') {
      if (s % 2 === 0) this.bell(chord[(s / 2) % 4] + 24, t, 0.05, this.musicGain, 3.5);
      if (s === 3 && Math.random() < 0.5) this.piano(PENTA[Math.floor(Math.random() * 5) + 2], t, 3, 0.07);
    }
    this.step = (s + 1) % 8;
    if (this.step === 0) this.bar++;
    return eighth;
  }
  _hbTick(t, grand) {
    const tempo = grand ? 84 : 104, beat = 60 / tempo;
    if (this.hbPos === undefined) this.hbPos = 0;
    if (this.hbPos >= HB.length) { // rest bar between repeats
      this.hbPos = 0; this.hbBeat = 0;
      this.pad([53, 57, 60, 65], t, beat * 3, grand ? 0.05 : 0.03, 1600);
      return beat * 3;
    }
    const [m, d] = HB[this.hbPos];
    if (this.hbPos === 0) this.hbBeat = 0;
    const beatPos = this.hbBeat;
    // bar boundaries (pickup = first beat)
    const barIdx = Math.floor((beatPos - 1) / 3);
    const inBar = ((beatPos - 1) % 3 + 3) % 3;
    if (beatPos >= 1) {
      const chord = HB_CHORDS[Math.min(7, Math.max(0, barIdx))];
      // waltz accompaniment over the note duration
      for (let b = 0; b < d; b += 1) {
        const ib = (inBar + b) % 3, tt = t + b * beat;
        if (Number.isInteger(beatPos + b - 1) === false) continue;
        if (ib === 0) { this.bass(chord[0] - 12, tt, beat * 2, grand ? 0.16 : 0.12); if (grand) this.kick(tt, 0.12); this.pad(chord.map(n => n + 12), tt, beat * 3, grand ? 0.06 : 0.035, grand ? 2200 : 1500); }
        else { this.piano(chord[1] + 12, tt, 0.6, 0.05); this.piano(chord[2] + 12, tt, 0.6, 0.05); this.noiseHit(tt, { vel: grand ? 0.03 : 0.04, f: 7000, dur: 0.06 }); }
      }
    }
    const lead = m + 12;
    this.piano(lead, t, d * beat * 1.3, grand ? 0.2 : 0.17);
    this.bell(lead + 12, t, grand ? 0.08 : 0.06);
    if (grand) this.pad([lead - 12, lead], t, d * beat, 0.045, 2600);
    this.hbBeat = beatPos + d;
    this.hbPos++;
    return d * beat;
  }

  // ---------------------------------------------------------------- ambience & spatial
  _ambience() {
    const A = this.ac;
    // wind bed
    const src = A.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
    const f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380;
    this.windGain = A.createGain(); this.windGain.gain.value = 0.18;
    const lfo = A.createOscillator(), lg = A.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 0.08; lfo.connect(lg).connect(this.windGain.gain); lfo.start();
    src.connect(f).connect(this.windGain).connect(this.bus.ambience); src.start();
    this.cricketGain = A.createGain(); this.cricketGain.gain.value = 0; this.cricketGain.connect(this.bus.ambience);
    this.partyGain = A.createGain(); this.partyGain.gain.value = 0; this.partyGain.connect(this.bus.ambience);
    this.ambTimer = setInterval(() => this._ambEvents(), 180);
  }
  _ambEvents() {
    const A = this.ac; if (!A || A.state !== 'running') return;
    const t = A.currentTime + 0.05;
    if (this.cricketGain.gain.value > 0.01 && Math.random() < 0.55) {
      const f = 4200 + Math.random() * 900;
      for (let i = 0; i < 3; i++) {
        const o = A.createOscillator(), g = A.createGain(); o.frequency.value = f;
        this._env(g, t + i * 0.045, 0.004, 0.04, 0.03); o.connect(g).connect(this.cricketGain); o.start(t + i * 0.045); o.stop(t + i * 0.045 + 0.06);
      }
    }
    if (this.partyGain.gain.value > 0.01 && Math.random() < 0.18) this.bell(84 + [0, 2, 4, 7, 9][Math.floor(Math.random() * 5)], t, 0.025, this.partyGain, 2);
  }
  addSpatial(kind, pos) { const d = { kind, pos }; this.spatialDefs.push(d); if (this.ready) this._makeSpatial(d); }
  _makeSpatial(d) {
    const A = this.ac;
    const p = A.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = d.kind === 'waterfall' ? 5 : 3; p.rolloffFactor = 1.6; p.maxDistance = 80;
    p.positionX.value = d.pos.x; p.positionY.value = d.pos.y; p.positionZ.value = d.pos.z;
    p.connect(this.bus.ambience);
    if (d.kind === 'fountain' || d.kind === 'waterfall') {
      const s = A.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true; s.playbackRate.value = 0.9 + Math.random() * 0.2;
      const f = A.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = d.kind === 'waterfall' ? 900 : 1600; f.Q.value = 0.6;
      const h = A.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = 300;
      const g = A.createGain(); g.gain.value = d.kind === 'waterfall' ? 1.2 : 0.7;
      s.connect(f).connect(h).connect(g).connect(p); s.start(0, Math.random() * 3);
    } else if (d.kind === 'musicbox') {
      const notes = [77, 81, 84, 81, 79, 76, 77, 72];
      let i = 0;
      const tick = () => { if (this.ac.state === 'running') this.bell(notes[i++ % notes.length] + 12, this.ac.currentTime + 0.02, 0.09, p, 1.2); };
      setInterval(tick, 420);
    }
  }
  setZone(z) {
    if (!this.ready) return;
    const t = this.ac.currentTime;
    this.cricketGain.gain.setTargetAtTime(['garden', 'water', 'calm'].includes(z) ? 0.6 : 0.05, t, 1.5);
    this.partyGain.gain.setTargetAtTime(['party', 'park'].includes(z) ? 0.7 : 0, t, 1.5);
    this.windGain.gain.setTargetAtTime(z === 'secret' ? 0.05 : z === 'hall' ? 0.05 : 0.18, t, 1.5);
    if (!this.ceremonyLock) {
      const want = z === 'concert' ? 'celebration' : z === 'garden' || z === 'water' ? 'romantic' : z === 'secret' ? 'secret' : 'explore';
      this.setMusic(want);
    }
  }
  updateListener(cam) {
    if (!this.ready) return;
    const L = this.ac.listener, p = cam.position, t = this.ac.currentTime;
    const f = { x: 0, y: 0, z: -1 }; const q = cam.quaternion;
    // forward vector rotated by quaternion
    const ix = q.w * f.x + q.y * f.z - q.z * f.y, iy = q.w * f.y + q.z * f.x - q.x * f.z, iz = q.w * f.z + q.x * f.y - q.y * f.x, iw = -q.x * f.x - q.y * f.y - q.z * f.z;
    const fx = ix * q.w + iw * -q.x + iy * -q.z - iz * -q.y, fy = iy * q.w + iw * -q.y + iz * -q.x - ix * -q.z, fz = iz * q.w + iw * -q.z + ix * -q.y - iy * -q.x;
    if (L.positionX) {
      L.positionX.setTargetAtTime(p.x, t, 0.05); L.positionY.setTargetAtTime(p.y, t, 0.05); L.positionZ.setTargetAtTime(p.z, t, 0.05);
      L.forwardX.setTargetAtTime(fx, t, 0.05); L.forwardY.setTargetAtTime(fy, t, 0.05); L.forwardZ.setTargetAtTime(fz, t, 0.05);
      L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0;
    } else { L.setPosition(p.x, p.y, p.z); L.setOrientation(fx, fy, fz, 0, 1, 0); }
  }

  // ---------------------------------------------------------------- sfx
  sfx(name, o = {}) {
    if (!this.ready || this.ac.state !== 'running') return;
    const t = this.ac.currentTime + 0.01, out = this.bus.sfx;
    const arp = (notes, step = 0.07, vel = 0.12, inst = 'bell') => notes.forEach((n, i) => (inst === 'bell' ? this.bell(n, t + i * step, vel, out, 1.6) : this.piano(n, t + i * step, 1.2, vel, out)));
    switch (name) {
      case 'click': this.bell(96, t, 0.03, out, 0.3); break;
      case 'hover': this.bell(91, t, 0.012, out, 0.4); break;
      case 'key': arp([84, 91, 96], 0.05, 0.09); this.noiseHit(t, { f: 6000, dur: 0.05, vel: 0.05, out }); break;
      case 'chest': this.kick(t, 0.15); arp([67, 72, 76, 79, 84, 88, 91, 96], 0.07, 0.1, 'piano'); this.pad([60, 64, 67, 72], t + 0.3, 2.5, 0.035, 2200); break;
      case 'plant': this.noiseHit(t, { f: 700, type: 'lowpass', dur: 0.2, vel: 0.1, out }); arp([76, 81, 84], 0.08, 0.06); break;
      case 'ring': this.bell(86, t, 0.07, out, 0.9); break;
      case 'step': this.noiseHit(t, { f: o.surface === 'grass' ? 1400 : 2600, type: 'bandpass', q: 1.2, dur: 0.07, vel: 0.05, out }); break;
      case 'jump': this.noiseHit(t, { f: 800, type: 'bandpass', dur: 0.15, vel: 0.05, out, sweep: 2000 }); break;
      case 'land': this.noiseHit(t, { f: 500, type: 'lowpass', dur: 0.12, vel: 0.12, out }); break;
      case 'light': this.noiseHit(t, { f: 3000, type: 'bandpass', dur: 0.12, vel: 0.05, out }); this.bell(84 + 7 * (o.pitch - 1) * 10, t + 0.05, 0.04, out, 1); break;
      case 'blow': this.noiseHit(t, { f: 1800, type: 'bandpass', q: 0.6, dur: 1.4, vel: 0.35, out, sweep: 300 }); break;
      case 'cut': this.noiseHit(t, { f: 4000, type: 'bandpass', dur: 0.4, vel: 0.15, out, sweep: 800 }); this.kick(t + 0.3, 0.2); break;
      case 'magic': arp([72, 76, 79, 84, 88, 91, 96], 0.06, 0.08); break;
      case 'chime': arp([84, 88, 91], 0.09, 0.07); break;
      case 'gift': arp([77, 81, 84, 89, 93, 96, 101], 0.05, 0.08); this.noiseHit(t, { f: 2000, dur: 0.1, vel: 0.12, out }); break;
      case 'ribbon': this.noiseHit(t, { f: 3500, type: 'bandpass', q: 0.5, dur: 0.9, vel: 0.08, out, sweep: 6000 }); break;
      case 'door': this.pad([53, 60, 65], t, 2.0, 0.03); this.noiseHit(t, { f: 300, type: 'lowpass', dur: 1.6, vel: 0.1, out }); arp([65, 72, 77], 0.25, 0.06); break;
      case 'doorClose': this.kick(t, 0.2); break;
      case 'whoosh': this.noiseHit(t, { f: 600, type: 'bandpass', dur: 0.8, vel: 0.15, out, sweep: 3000 }); break;
      case 'splash': this.noiseHit(t, { f: 1200, type: 'bandpass', dur: 0.4, vel: 0.2, out, sweep: 400 }); break;
      case 'bloom': arp([65, 69, 72, 77, 81, 84, 89, 93], 0.05, 0.1, 'piano'); break;
      case 'coin': this.bell(96, t, 0.08, out, 1.5); this.bell(103, t + 0.12, 0.07, out, 1.5); this.noiseHit(t + 0.5, { f: 1200, type: 'bandpass', dur: 0.3, vel: 0.1, out }); break;
      case 'star': arp([79, 84, 88, 91, 96], 0.06, 0.1); this.pad([67, 72, 76], t, 1.2, 0.02); break;
      case 'whistle': [0, 0.45].forEach(d => { this.noiseHit(t + d, { f: 1400, q: 18, type: 'bandpass', dur: 0.38, vel: 0.22, out }); this.bell(83, t + d, 0.05, out, 0.5); this.bell(87, t + d, 0.04, out, 0.5); }); break;
      case 'chug': this.noiseHit(t, { f: 380, q: 2, type: 'bandpass', dur: 0.12, vel: 0.07 * (o.vol ?? 1), out }); break;
      case 'chime': arp([79, 84, 88, 91], 0.12, 0.08); break;
      case 'engine': this.noiseHit(t, { f: 120 + (o.rpm || 0) * 300, q: 3, type: 'bandpass', dur: 0.18, vel: 0.04, out }); break;
      case 'splash': this.noiseHit(t, { f: 900, type: 'lowpass', dur: 0.4, vel: 0.12, out }); break;
      case 'pop': this.noiseHit(t, { f: 1500, type: 'bandpass', dur: 0.12, vel: 0.35, out }); this.bell(88 + Math.floor(Math.random() * 8), t, 0.05, out, 0.6); break;
      case 'bubble': for (let i = 0; i < 6; i++) { const o2 = this.ac.createOscillator(), g = this.ac.createGain(); o2.frequency.setValueAtTime(400 + Math.random() * 300, t + i * 0.08); o2.frequency.exponentialRampToValueAtTime(1400, t + i * 0.08 + 0.08); this._env(g, t + i * 0.08, 0.005, 0.05, 0.08); o2.connect(g).connect(out); o2.start(t + i * 0.08); o2.stop(t + i * 0.08 + 0.15); } break;
      case 'secret': this.pad([56, 60, 63, 67], t, 2.5, 0.04, 1800); arp([75, 79, 82, 87], 0.18, 0.07); break;
      case 'beep': this.bell(81, t, 0.15, out, 0.8); break;
      case 'go': arp([77, 81, 84, 89], 0.04, 0.14); break;
      case 'wish': this.pad([65, 69, 72, 77], t, 3, 0.03, 2000); arp([84, 89, 93], 0.3, 0.06); break;
      case 'lantern': arp([72, 79, 84], 0.2, 0.06); break;
      case 'shutter': this.noiseHit(t, { f: 3000, dur: 0.05, vel: 0.2, out }); this.noiseHit(t + 0.08, { f: 2000, dur: 0.06, vel: 0.15, out }); break;
      case 'win': arp([72, 76, 79, 84, 79, 84, 88], 0.09, 0.12, 'piano'); break;
      case 'piano': this.piano(o.note, t, 2.2, 0.22, out, 0.5); break;
      case 'launch': {
        const g = this.ac.createGain(), osc = this.ac.createOscillator();
        osc.frequency.setValueAtTime(600, t); osc.frequency.exponentialRampToValueAtTime(1600 + Math.random() * 600, t + 1.1);
        this._env(g, t, 0.05, 0.012 * (o.vol ?? 1), 1.2); osc.connect(g).connect(out); osc.start(t); osc.stop(t + 1.3);
        this.noiseHit(t, { f: 2000, type: 'bandpass', dur: 0.8, vel: 0.05 * (o.vol ?? 1), out, sweep: 5000 });
        break;
      }
      case 'boom': {
        const dl = Math.min(0.6, (o.dist || 100) / 343), v = Math.min(1, 140 / (o.dist || 100)) * (o.vol ?? 1);
        const tt = t + dl;
        this.kick(tt, 0.35 * v);
        this.noiseHit(tt, { f: 900, type: 'lowpass', dur: 1.6, vel: 0.35 * v, out });
        if (o.crackle) for (let i = 0; i < 14; i++) this.noiseHit(tt + 0.5 + Math.random() * 1.2, { f: 5000, dur: 0.03, vel: 0.08 * v, out });
        break;
      }
      default: this.bell(88, t, 0.05, out, 0.6);
    }
  }
  playPhrase(name) {
    if (!this.ready) return;
    const t = this.ac.currentTime + 0.05;
    const mel = [72, 74, 76, 79, 81, 79, 76, 74, 72, 76, 79, 84];
    mel.forEach((m, i) => this.bell(m, t + i * 0.32, 0.08, this.bus.sfx, 2));
  }

  // ---------------------------------------------------------------- user media
  async setCustomMusic(blob) {
    if (this.customEl) { this.customEl.pause(); URL.revokeObjectURL(this.customEl.src); this.customEl = null; }
    if (!blob) return;
    const el = new window.Audio(URL.createObjectURL(blob)); el.loop = true;
    this.customEl = el; this._applyVol();
    if (['explore', 'romantic'].includes(this.musicMode)) el.play().catch(() => {});
  }
  playVoice(blob) {
    if (this.voiceEl) { this.voiceEl.pause(); }
    this.voiceEl = new window.Audio(URL.createObjectURL(blob)); this._applyVol();
    this.voiceEl.play().catch(() => {});
    this.musicGain.gain.setTargetAtTime(0.25, this.ac.currentTime, 0.3);
    this.voiceEl.onended = () => this.musicGain.gain.setTargetAtTime(1, this.ac.currentTime, 0.6);
  }
  async listenForBlow(onBlow) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false } });
      const src = this.ac.createMediaStreamSource(stream);
      const an = this.ac.createAnalyser(); an.fftSize = 1024; src.connect(an);
      const buf = new Float32Array(an.fftSize);
      let loud = 0, stopped = false;
      const loop = () => {
        if (stopped) return;
        an.getFloatTimeDomainData(buf);
        let s = 0; for (const v of buf) s += v * v;
        const rms = Math.sqrt(s / buf.length);
        loud = rms > 0.12 ? loud + 1 : Math.max(0, loud - 1);
        this.ctx.bus.emit('micLevel', rms);
        if (loud > 8) { stop(); onBlow(); return; }
        requestAnimationFrame(loop);
      };
      const stop = () => { stopped = true; stream.getTracks().forEach(t => t.stop()); };
      loop();
      return stop;
    } catch { return null; }
  }
}
