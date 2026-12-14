// Gameplay layer: treasure hunt (keys, calligraphy letters, chests), a gift collection, hill mini-games
// (ring toss, star challenge), hot-air balloon flight, swan-boat ride, the planting garden with butterflies,
// cake customisation (candle colours, decorations, light candles one by one, slices), a fireworks workshop,
// musical-fountain choreography and party themes. Nothing here is required for the main celebration.
import * as THREE from 'three';
import { Progress } from '../core/Storage.js';
import { materials } from '../world/materials.js';
import { hillHeight, PATHS } from '../world/zones.js';
import { mat4, mesh, merged, instanced, roseGeometry, glowSprite, textPlane, balloonGeometry } from '../world/props.js';
import { tex } from '../utils/textures.js';
import { TAU, rng, rr, canvasTexture, FONT_CALLI, FONT_SERIF, easeInOutCubic, clamp, lerp } from '../utils/util.js';

export const LETTER_TEXT = '愿你岁岁平安喜乐';
/** Unique gifts that can be collected anywhere in the world (shown in the 惊喜礼物 exhibition). */
export const COLLECTION = {
  pocketSky: ['🪐', '星轨怀表', '晚宴散场后，星辰在这块小小的表盘里继续转动。', 'accessory'],
  skyFeather: ['🪽', '星羽勋章', '从红毯到钟楼，五道星环串起了你的第一次生日飞行。', 'accessory'],
  waxSeal: ['🐇', '月兔火漆印', '四封手写生日信，一枚带着兔耳的火漆印。愿所有的祝福都能如期抵达。', 'accessory'],
  laurelButterfly: ['👑', '月桂蝶冠', '三段旋律敲响城堡的钟声，金色蝴蝶为你衔来一顶月桂花冠。', 'accessory'],
  festivalPin: ['🎪', '派对之星胸针', '集齐四枚草坪派对印章后，兔兔乐队送给你的纪念品。', 'accessory'],
  roseBouquet: ['💐', '永恒玫瑰花束', '花园里亲手扎的花束，每一朵都开得正好。', 'flowers'],
  moonCharm: ['🌙', '新月吊坠', '在月牙花园的金色礼盒中，找到一弯只属于你的月亮。', 'flowers'],
  moonPearl: ['🦪', '月光珍珠', '在月光下成形的珍珠，会轻轻发光。', 'jewelry'],
  starNecklace: ['📿', '星辰项链', '串起十二颗小星星的项链，戴上它，夜空就跟着你走。', 'jewelry'],
  crown: ['👑', '生日小皇冠', '今天你是整个王国的主角。', 'accessory'],
  fawn: ['🦌', '星光小鹿', '一只由星光组成的小鹿，会在你身边轻轻跳跃。', 'creature'],
  fox: ['🦊', '月影小狐', '据说它只在生日这天出现。', 'creature'],
  musicBox: ['🎼', '旋转音乐盒', '打开它，就会响起只属于你的生日旋律。', 'music'],
  letterSeal: ['💌', '火漆情书', '「谢谢你来到这个世界。」', 'letter'],
  blessingScroll: ['📜', '万福卷轴', '写满了来自四面八方的祝福。', 'blessing'],
  fallingStar: ['🌠', '一颗流星', '被你接住的流星，可以再许一个愿。', 'star'],
  fireworkShell: ['🎆', '专属烟花弹', '在烟花工坊里可以用它放出你的名字。', 'fireworks'],
  secretMap: ['🗺️', '秘境地图', '标记着星辰秘境入口的古老地图。', 'secret'],
  photoLocket: ['🔐', '相片吊坠', '里面放着你最喜欢的一张照片。', 'photo'],
  sliceGold: ['🍰', '金箔蛋糕切片', '巨型蛋糕最中间、最甜的那一块。', 'dessert'],
  macaronBox: ['🧁', '马卡龙礼盒', '甜品亭为你准备的七色马卡龙。', 'dessert'],
  lanternCharm: ['🏮', '天灯挂坠', '万盏天灯中最亮的那一盏化成的挂坠。', 'blessing'],
};
const PARTY = {
  champagne: { label: '香槟金', bulb: [1.0, 0.78, 0.45], pink: [1.0, 0.6, 0.7], balloons: [0xf3dca6, 0xfff3e0, 0xe8d0a8, 0xf7c6d6, 0xffffff] },
  rose: { label: '玫瑰粉', bulb: [1.0, 0.6, 0.7], pink: [1.0, 0.45, 0.65], balloons: [0xf7a8c0, 0xffc7d8, 0xff8fb3, 0xffffff, 0xf3dca6] },
  lavender: { label: '薰衣草紫', bulb: [0.85, 0.7, 1.0], pink: [0.8, 0.55, 1.0], balloons: [0xc9b6ee, 0xe8e2f6, 0xb6a8f0, 0xffffff, 0xf0b8d8] },
  moonlight: { label: '月光银蓝', bulb: [0.75, 0.85, 1.0], pink: [0.7, 0.75, 1.0], balloons: [0xd8e4ff, 0xffffff, 0xb8c8f0, 0xe8e2f6, 0xc0d0ff] },
  amber: { label: '琥珀暖光', bulb: [1.0, 0.62, 0.3], pink: [1.0, 0.5, 0.4], balloons: [0xffc890, 0xf3dca6, 0xffa878, 0xfff0d8, 0xf7c6d6] },
};
export const PARTY_THEMES = PARTY;
export const CANDLE_COLORS = { classic: ['经典暖焰', [1.0, 0.45, 0.1]], rose: ['玫瑰粉焰', [1.0, 0.3, 0.55]], violet: ['梦幻紫焰', [0.6, 0.35, 1.0]], ice: ['星光蓝焰', [0.3, 0.6, 1.0]], gold: ['鎏金焰', [1.0, 0.7, 0.2]], jade: ['翡翠焰', [0.3, 1.0, 0.55]] };
export const FOUNTAIN_PATTERNS = { wave: '波浪', pulse: '心跳', spiral: '螺旋', rainbow: '彩虹', calm: '静谧', fireworks: '礼花' };

const SANC = new THREE.Vector3(-104, 0, 100);

export class Play {
  constructor(ctx) {
    this.ctx = ctx;
    this.M = materials();
    this.group = new THREE.Group(); this.group.name = 'play';
    ctx.scene.add(this.group);
    this.state = Object.assign({ keys: [], letters: [], chests: [], collection: [], slices: 0, planted: {}, candle: 'classic', party: 'champagne', decor: [] }, Progress.get('play', {}));
    this.anim = [];
    this.ray = new THREE.Raycaster();
    this._treasure();
    this._hill();
    this._balloonRide();
    this._boat();
    this._gardenBeds();
    this._butterflies();
    this._cakeDecor();
    this.fountain = { pattern: 'wave', hue: 0.08, intensity: 1, music: true };
    this.fw = { shape: 'heart', palette: 'romance', scale: 1, text: '' };
    this.setCandleColor(this.state.candle, true);
    this.setParty(this.state.party, true);
    ctx.renderer.domElement.addEventListener('pointerdown', e => this._pointer(e));
  }
  save() { Progress.set('play', this.state); this.ctx.bus.emit('progress'); }
  give(id, silent) {
    if (!COLLECTION[id]) return false;
    if (this.state.collection.includes(id)) { if (!silent) this.ctx.ui.toast(`${COLLECTION[id][0]} ${COLLECTION[id][1]} 已在你的收藏中`); return false; }
    this.state.collection.push(id); this.save();
    const [ic, name, desc] = COLLECTION[id];
    if (!silent) { this.ctx.ui.giftReveal ? this.ctx.ui.giftReveal(ic, name, desc) : this.ctx.ui.showMessage(`${ic} ${name}`, desc); this.ctx.audio.sfx('gift'); }
    if (this.state.collection.length >= 8) this.ctx.progress.unlock?.('collector');
    return true;
  }
  nextGift(prefer) {
    const order = prefer ? [prefer, ...Object.keys(COLLECTION)] : Object.keys(COLLECTION);
    return order.find(k => k !== 'festivalPin' && k !== 'laurelButterfly' && k !== 'waxSeal' && k !== 'skyFeather' && k !== 'pocketSky' && !this.state.collection.includes(k));
  }

  // ------------------------------------------------------------------ treasure hunt
  _treasure() {
    const ctx = this.ctx, M = this.M;
    const groves = ctx.decor?.groveCenters || [];
    // golden keys: one near six different flower groves (always in the open, glowing)
    const keyGeo = merged([
      [new THREE.TorusGeometry(0.16, 0.045, 8, 20), mat4(0, 0.32, 0)],
      [new THREE.CylinderGeometry(0.035, 0.035, 0.5, 8), mat4(0, -0.02, 0)],
      [new THREE.BoxGeometry(0.16, 0.06, 0.04), mat4(0.07, -0.18, 0)], [new THREE.BoxGeometry(0.12, 0.06, 0.04), mat4(0.06, -0.06, 0)],
    ]);
    this.keys = [];
    for (let i = 0; i < 6; i++) {
      const g = groves[(i * 3) % Math.max(1, groves.length)] || [70 + i * 10, 70];
      const x = g[0] + 4, z = g[1] - 3, y = hillHeight(x, z) + 1.3;
      const m = mesh(keyGeo, M.gold, x, y, z); m.scale.setScalar(1.6);
      const glow = glowSprite(0xffd890, 2.2, 0.55); glow.position.set(x, y, z);
      this.group.add(m, glow);
      const k = { i, m, glow, p: new THREE.Vector3(x, y, z) };
      k.got = this.state.keys.includes(i); m.visible = glow.visible = !k.got;
      this.keys.push(k);
      this.anim.push(t => { if (m.visible) { m.rotation.y = t * 1.6 + i; m.position.y = y + Math.sin(t * 2 + i) * 0.15; } });
      ctx.interact.add({ pos: k.p, radius: 2.4, label: '拾起金色钥匙', icon: '🗝️', enabled: () => !k.got, action: () => this.takeKey(k) });
    }
    // calligraphy letters beside each avenue
    this.letters = [];
    PATHS.forEach(([a, b, w], i) => {
      if (i >= LETTER_TEXT.length) return;
      const t = 0.62, x0 = a[0] + (b[0] - a[0]) * t, z0 = a[1] + (b[1] - a[1]) * t;
      const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
      const side = i % 2 ? 1 : -1, off = w / 2 + 3.6;
      const x = x0 - dz / L * off * side, z = z0 + dx / L * off * side, y = hillHeight(x, z) + 1.6;
      const tile = textPlane(LETTER_TEXT[i], 1.1, 1.1, { font: FONT_CALLI, size: 380, color: '#ffe8b0', glow: 'rgba(255,170,90,1)', intensity: 1.6, double: true });
      tile.position.set(x, y, z);
      const glow = glowSprite(0xffb070, 3, 0.45); glow.position.copy(tile.position);
      this.group.add(tile, glow);
      const L1 = { i, m: tile, glow, p: tile.position.clone() };
      L1.got = this.state.letters.includes(i); tile.visible = glow.visible = !L1.got;
      this.letters.push(L1);
      this.anim.push(tt => { if (tile.visible) { tile.rotation.y = Math.sin(tt * 0.8 + i) * 0.6; tile.position.y = y + Math.sin(tt * 1.6 + i) * 0.12; } });
      ctx.interact.add({ pos: L1.p, radius: 2.6, label: `收集字符「${LETTER_TEXT[i]}」`, icon: '🖋️', enabled: () => !L1.got, action: () => this.takeLetter(L1) });
    });
    // treasure chests: open with two golden keys each
    const chestSpots = [[118, 88], [groves[1]?.[0] ?? -150, (groves[1]?.[1] ?? 60) + 6], [groves[4]?.[0] ?? 160, (groves[4]?.[1] ?? -60) + 6]];
    const body = new THREE.BoxGeometry(1.4, 0.8, 0.9); body.translate(0, 0.4, 0);
    const lid = new THREE.CylinderGeometry(0.45, 0.45, 1.4, 16, 1, false, 0, Math.PI); lid.rotateZ(Math.PI / 2); lid.translate(0, 0, 0);
    const bands = merged([[new THREE.BoxGeometry(0.12, 0.84, 0.94), mat4(-0.45, 0.42, 0)], [new THREE.BoxGeometry(0.12, 0.84, 0.94), mat4(0.45, 0.42, 0)], [new THREE.BoxGeometry(0.2, 0.25, 0.06), mat4(0, 0.7, 0.47)]]);
    const wood = new THREE.MeshPhysicalMaterial({ color: 0x7a3a4a, roughness: 0.45, clearcoat: 0.6 });
    this.chests = chestSpots.map(([x, z], i) => {
      const y = hillHeight(x, z);
      const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = Math.atan2(-x, -z);
      g.add(new THREE.Mesh(body, wood), new THREE.Mesh(bands, M.gold));
      const lidG = new THREE.Group(); lidG.position.set(0, 0.8, -0.45);
      const lm = new THREE.Mesh(lid, wood); lm.position.set(0, 0, 0.45); lidG.add(lm);
      g.add(lidG);
      const glow = glowSprite(0xffcc80, 4, 0.0); glow.position.set(0, 1.2, 0); g.add(glow);
      this.group.add(g);
      ctx.physics.circle(x, z, 0.9, -10, y + 1.2);
      const c = { i, g, lidG, glow, p: new THREE.Vector3(x, y + 0.8, z), open: this.state.chests.includes(i) };
      if (c.open) lidG.rotation.x = -1.9;
      ctx.interact.add({ pos: c.p, radius: 2.8, enabled: () => !c.open, icon: '🧰', label: () => this.keysAvail() >= 2 ? '用两把金钥匙打开宝箱' : `宝箱上了锁（需要 2 把金钥匙，已有 ${this.keysAvail()}）`, action: () => this.openChest(c) });
      return c;
    });
  }
  keysAvail() { return this.state.keys.length - this.state.chests.length * 2; }
  takeKey(k) {
    k.got = true; k.m.visible = k.glow.visible = false;
    this.state.keys.push(k.i); this.save();
    this.ctx.audio.sfx('key');
    this.ctx.magic.burst(k.p, 60, { speed: 3, color: [1, 0.85, 0.4], life: 1.2, size: 0.16, up: 1 });
    this.ctx.ui.toast(`🗝️ 找到金色钥匙 ${this.state.keys.length}/6 · 两把钥匙可以打开一只宝箱`);
  }
  takeLetter(L) {
    L.got = true; L.m.visible = L.glow.visible = false;
    this.state.letters.push(L.i); this.save();
    this.ctx.audio.sfx('star');
    this.ctx.magic.burst(L.p, 80, { speed: 3, color: [[1, 0.8, 0.4], [1, 0.6, 0.7]], life: 1.4, size: 0.18, up: 1 });
    const s = LETTER_TEXT.split('').map((c, i) => (this.state.letters.includes(i) ? c : '·')).join('');
    this.ctx.ui.toast(`🖋️ 集字：${s}`, 3600);
    if (this.state.letters.length === LETTER_TEXT.length) {
      setTimeout(() => {
        this.ctx.ui.showMessage('集字完成 · 愿你岁岁平安喜乐', '八个散落在王国各处的字终于连成了一句话。\n这是整个王国送给你的祝福。');
        this.ctx.fireworks.skyText(LETTER_TEXT, { center: this.ctx.player.pos.clone().add(this._ahead(110)).setY(64), width: 90, font: FONT_CALLI, weight: 400 });
        this.give('blessingScroll', true); this.ctx.progress.activity('event');
      }, 900);
    }
  }
  async openChest(c) {
    if (this.keysAvail() < 2) { this.ctx.ui.toast('🔒 还需要更多金色钥匙，去花树林里找找吧'); return; }
    c.open = true; this.state.chests.push(c.i); this.save();
    this.ctx.audio.sfx('chest');
    const t0 = performance.now();
    await new Promise(res => { const step = () => { const k = Math.min(1, (performance.now() - t0) / 1200); c.lidG.rotation.x = -1.9 * easeInOutCubic(k); c.glow.material.opacity = k * 0.9; k < 1 ? requestAnimationFrame(step) : res(); }; step(); });
    this.ctx.magic.burst(c.p.clone().setY(c.p.y + 0.6), 220, { speed: 6, color: [[1, 0.85, 0.4], [1, 0.6, 0.8], [0.8, 0.7, 1]], life: 2, size: 0.2, up: 4 });
    this.ctx.confetti.burst(c.p.clone().setY(c.p.y + 1), 160, { speed: 4, up: 6 });
    const prize = ['starNecklace', 'crown', 'secretMap'][c.i] || this.nextGift();
    this.give(prize);
    this.ctx.progress.activity('event');
  }

  // ------------------------------------------------------------------ hill: ring toss + star challenge
  _hill() {
    const ctx = this.ctx, M = this.M;
    // ring toss stand
    const T = new THREE.Vector3(92, 0, 90); T.y = hillHeight(T.x, T.z);
    const f = new THREE.Vector3(1, 0, 0.35).normalize(), sd = new THREE.Vector3(-f.z, 0, f.x);
    this.toss = { T, f, sd, pegs: [] };
    const counter = merged([[new THREE.BoxGeometry(2.6, 1, 0.7), mat4(0, 0.5, 0)], [new THREE.BoxGeometry(2.8, 0.08, 0.9), mat4(0, 1.02, 0)]]);
    const st = mesh(counter, M.woodWhite, T.x, T.y, T.z); st.rotation.y = Math.atan2(f.x, f.z); this.group.add(st);
    const pegGeo = new THREE.CylinderGeometry(0.06, 0.08, 0.8, 10); pegGeo.translate(0, 0.4, 0);
    const baseGeo = new THREE.CylinderGeometry(0.35, 0.4, 0.12, 16);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      const p = T.clone().addScaledVector(f, 5 + r * 1.5).addScaledVector(sd, (c - 1) * 1.5);
      p.y = hillHeight(p.x, p.z);
      this.group.add(mesh(pegGeo, M.gold, p.x, p.y, p.z), mesh(baseGeo, M.velvet, p.x, p.y + 0.06, p.z));
      this.toss.pegs.push({ p, pts: 1 + r });
    }
    const sign = textPlane('套圈乐园 · Ring Toss', 2.6, 0.45, { font: FONT_SERIF, size: 90, color: '#fff2d6', glow: 'rgba(255,170,200,1)', double: true });
    sign.position.copy(T).add(new THREE.Vector3(0, 2.2, 0)); sign.rotation.y = Math.atan2(f.x, f.z) + Math.PI; this.group.add(sign);
    ctx.interact.add({ pos: T.clone().setY(T.y + 1), radius: 3, label: '玩套圈游戏（10 个圈）', icon: '⭕', action: () => this.startToss() });
    this.ringMesh = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.04, 8, 24).rotateX(Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xff8fb3, roughness: 0.3, clearcoat: 1, emissive: 0x401020 }));
    this.ringMesh.visible = false; this.group.add(this.ringMesh);
    this.aim = new THREE.Mesh(new THREE.RingGeometry(0.26, 0.34, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.85, 0.5).multiplyScalar(2), transparent: true, opacity: 0.8, depthWrite: false }));
    this.aim.visible = false; this.group.add(this.aim);
    this.landed = new THREE.InstancedMesh(this.ringMesh.geometry, this.ringMesh.material, 12); this.landed.count = 0; this.group.add(this.landed);
    // star challenge
    const S = new THREE.Vector3(124, 0, 86); S.y = hillHeight(S.x, S.z);
    this.group.add(mesh(new THREE.CylinderGeometry(0.5, 0.65, 1.1, 16), M.marble, S.x, S.y + 0.55, S.z));
    const ss = glowSprite(0xfff0a0, 2.4, 0.7); ss.position.set(S.x, S.y + 1.6, S.z); this.group.add(ss);
    ctx.interact.add({ pos: S.clone().setY(S.y + 1), radius: 2.8, label: '星星挑战：45 秒内收集 15 颗星', icon: '⭐', action: () => this.startStars() });
    this.starMesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.3, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.85, 0.4).multiplyScalar(2.2) }), 20);
    this.starMesh.count = 0; this.starMesh.frustumCulled = false; this.group.add(this.starMesh);
  }
  startToss() {
    if (this.game) return;
    const { T, f } = this.toss;
    this.ctx.player.teleport(T.clone().addScaledVector(f, -0.8), Math.atan2(-f.x, -f.z));
    this.ctx.player.pitch = -0.12;
    this.game = { kind: 'toss', rings: 10, score: 0, fly: null };
    this.landed.count = 0;
    this.ctx.ui.game({ title: '⭕ 套圈乐园', score: 0, time: 10, timeLabel: '剩余圈数', hint: '抬高或压低视线调整落点（金色光圈），点击抛出；越远的柱子分数越高' });
    this.ctx.audio.sfx('go');
  }
  startStars() {
    if (this.game) return;
    const items = [];
    const C = new THREE.Vector3(108, 0, 104);
    for (let i = 0; i < 15; i++) {
      const a = i / 15 * TAU + rr(-0.2, 0.2), r = rr(8, 30);
      const x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r;
      items.push({ p: new THREE.Vector3(x, hillHeight(x, z) + rr(1.0, 2.2), z), got: false });
    }
    this.game = { kind: 'stars', time: 45, score: 0, items };
    this.ctx.ui.game({ title: '⭐ 星星挑战', score: 0, time: 45, hint: '奔跑（Shift）穿过山丘，收集所有发光的星星！' });
    this.ctx.audio.sfx('go');
  }
  endGame() {
    const g = this.game; if (!g) return;
    this.game = null; this.ctx.ui.game(null);
    this.starMesh.count = 0; this.ringMesh.visible = false; this.aim.visible = false;
    let msg, good;
    if (g.kind === 'toss') { good = g.score >= 8; msg = `你的得分：${g.score}\n${good ? '神准！获得一份奖励 🎁' : '8 分以上就有奖励哦，再试一次吧！'}`; this.ctx.progress.activity?.('ringToss'); }
    else { good = g.score >= 15; msg = `收集到 ${g.score}/15 颗星\n${good ? '全部收集！获得一份奖励 🎁' : '差一点点，再试一次吧！'}`; this.ctx.progress.activity?.('starChallenge'); }
    this.ctx.ui.showMessage(good ? '太棒了！' : '挑战结束', msg);
    if (good) { this.ctx.audio.sfx('win'); this.ctx.confetti.burst(this.ctx.player.pos.clone().setY(this.ctx.player.pos.y + 3), 220, { speed: 5, up: 6 }); setTimeout(() => this.give(this.nextGift(g.kind === 'toss' ? 'moonPearl' : 'fallingStar')), 1600); }
  }
  _throw() {
    const g = this.game; if (!g || g.kind !== 'toss' || g.fly || g.rings <= 0) return;
    const cam = this.ctx.camera, fwd = new THREE.Vector3(); cam.getWorldDirection(fwd);
    const { p, v } = this._tossLaunch();
    g.fly = { p, v };
    g.rings--; this.ctx.ui.game({ time: g.rings });
    this.ringMesh.visible = true;
    this.ctx.audio.sfx('whoosh');
  }

  _tossLaunch() {
    const cam = this.ctx.camera, fwd = new THREE.Vector3(); cam.getWorldDirection(fwd);
    const pitch = Math.asin(clamp(fwd.y, -1, 1));
    const speed = 9.0 + (pitch + 0.12) * 8;
    const v = new THREE.Vector3(fwd.x, 0, fwd.z).normalize().multiplyScalar(speed * 0.85).setY(3.2 + pitch * 4);
    return { p: cam.position.clone().add(new THREE.Vector3(0, -0.3, 0)).addScaledVector(fwd, 0.6), v };
  }
  /** Predicted landing spot for the aim marker. */
  _tossPredict() {
    const { p, v } = this._tossLaunch();
    for (let i = 0; i < 200; i++) { v.y -= 9.8 / 60; p.addScaledVector(v, 1 / 60); if (v.y < 0 && p.y < hillHeight(p.x, p.z) + 0.8) break; }
    return p;
  }

  // ------------------------------------------------------------------ hot-air balloon flight
  _balloonRide() {
    const ctx = this.ctx, M = this.M;
    const B = new THREE.Vector3(84, 0, 118); B.y = hillHeight(B.x, B.z);
    this.balloonBase = B.clone();
    const g = new THREE.Group(); g.position.copy(B);
    const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24, a = t * Math.PI; pts.push(new THREE.Vector2(Math.max(0.3, Math.sin(a) * 4.2 * (1 - 0.35 * Math.pow(1 - t, 2))), -Math.cos(a) * 4.8 + 0.6 * t)); }
    const env = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), new THREE.MeshPhysicalMaterial({ map: tex.stripes('#f6b8cf', '#fff3dc', 12), roughness: 0.55, sheen: 0.6, sheenColor: 0xffffff, side: THREE.DoubleSide, emissive: 0x3a2018, emissiveIntensity: 0.5 }));
    env.position.y = 10.5;
    const basket = mesh(new THREE.CylinderGeometry(0.95, 0.8, 1.0, 16), M.wood, 0, 0.5, 0);
    const rim = mesh(new THREE.TorusGeometry(0.95, 0.07, 6, 24).rotateX(Math.PI / 2), M.gold, 0, 1.0, 0);
    const ropes = merged([0, 1, 2, 3].map(i => [new THREE.CylinderGeometry(0.02, 0.02, 4.8, 4), mat4(Math.cos(i * TAU / 4) * 0.95, 3.4, Math.sin(i * TAU / 4) * 0.95, 0, 1, 0, 0)]));
    const flame = glowSprite(0xffa040, 2.2, 0.0); flame.position.y = 5.4;
    g.add(env, basket, rim, new THREE.Mesh(ropes, M.goldSatin), flame);
    this.group.add(g);
    this.balloon = { g, flame };
    ctx.physics.circle(B.x, B.z, 1.1, -10, B.y + 1.2);
    ctx.interact.add({ pos: B.clone().setY(B.y + 1.2), radius: 3.2, label: '乘坐热气球，飞越整个王国', icon: '🎈', enabled: () => !this.flying, action: () => this.flyBalloon() });
  }
  flyBalloon() {
    const B = this.balloonBase, g = this.balloon.g;
    this.flying = true;
    const D = 80;
    const path = t => {
      const k = t / D;
      const climb = k < 0.15 ? easeInOutCubic(k / 0.15) : k > 0.85 ? easeInOutCubic((1 - k) / 0.15) : 1;
      const a0 = Math.atan2(B.z, B.x);
      const orbit = k < 0.15 ? 0 : k > 0.85 ? 1 : (k - 0.15) / 0.7;
      const a = a0 + orbit * TAU;
      const R = lerp(Math.hypot(B.x, B.z), 95, Math.min(1, climb * 1.2));
      return new THREE.Vector3(Math.cos(a) * R, B.y + climb * 62, Math.sin(a) * R);
    };
    this._flyT = 0; this._flyPath = path; this._flyD = D;
    this.ctx.player.ride({
      label: '热气球', duration: D,
      pos: () => g.position.clone().add(new THREE.Vector3(0, 1.75, 0)),
      onEnd: () => { this.flying = false; g.position.copy(B); this.balloon.flame.material.opacity = 0; this.ctx.player.teleport(B.clone().add(new THREE.Vector3(-2.5, 0, 0)), Math.PI / 2); },
    });
    this.ctx.player.pitch = -0.25;
    this.ctx.audio.sfx('whoosh');
    this.ctx.progress.activity?.('balloonRide');
    this.ctx.ui.toast('🎈 热气球缓缓升空 · 看，整个生日王国都在为你亮灯');
  }

  // ------------------------------------------------------------------ swan boat on the sanctuary's mirror pool
  _boat() {
    const ctx = this.ctx, M = this.M;
    const hull = new THREE.LatheGeometry([[0.01, -0.3], [0.9, -0.2], [1.2, 0.2], [1.25, 0.45]].map(([x, y]) => new THREE.Vector2(x, y)), 24);
    hull.scale(1, 1, 1.6);
    const neck = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.3, 1.6), new THREE.Vector3(0, 1.2, 2.0), new THREE.Vector3(0, 2.0, 1.75), new THREE.Vector3(0, 2.1, 2.15)]), 16, 0.13, 8);
    const g = new THREE.Group();
    g.add(new THREE.Mesh(hull, this.M.pearl), new THREE.Mesh(neck, this.M.pearl), mesh(new THREE.TorusGeometry(1.25, 0.05, 6, 32).rotateX(Math.PI / 2).scale(1, 1, 1.6), M.gold, 0, 0.45, 0));
    const lamp = glowSprite(0xffd090, 1.4, 0.8); lamp.position.set(0, 1.0, -1.6); g.add(lamp);
    this.boatR = 14.5;
    this.boatA = Math.atan2(-SANC.z, -SANC.x) + Math.PI / 2;
    g.position.set(SANC.x + Math.cos(this.boatA) * this.boatR, 0.3, SANC.z + Math.sin(this.boatA) * this.boatR);
    this.group.add(g); this.boat = g;
    const dock = new THREE.Vector3(SANC.x + Math.cos(this.boatA) * 23, 0, SANC.z + Math.sin(this.boatA) * 23);
    this.group.add(mesh(new THREE.BoxGeometry(2.2, 0.2, 2.2), M.wood, dock.x, 0.1, dock.z));
    ctx.interact.add({ pos: dock.clone().setY(1), radius: 3, label: '乘坐天鹅船，环游许愿池', icon: '🦢', enabled: () => !this.boating, action: () => this.rideBoat() });
    this.boatDock = dock;
  }
  rideBoat() {
    this.boating = true;
    const D = 60;
    this.ctx.player.ride({
      label: '天鹅船', duration: D,
      pos: () => this.boat.position.clone().add(new THREE.Vector3(0, 1.3, 0)),
      onEnd: () => { this.boating = false; this.ctx.player.teleport(this.boatDock.clone().add(new THREE.Vector3(0, 0, 0)), this.ctx.player.yaw); },
    });
    this.ctx.audio.sfx('splash');
    this.ctx.progress.activity?.('boatRide');
    this.ctx.ui.toast('🦢 天鹅船载着你在星光倒影里缓缓前行');
  }

  // ------------------------------------------------------------------ planting garden + bouquet + bloom wave
  _gardenBeds() {
    const ctx = this.ctx, M = this.M;
    let C = new THREE.Vector3(-80, 0, -24);
    for (let i = 0; i < 40; i++) { const a = i * 2.4, r = i * 0.8; const x = -80 + Math.cos(a) * r, z = -24 + Math.sin(a) * r; if (!ctx.decor || ctx.decor.free(x, z, 6)) { C = new THREE.Vector3(x, 0, z); break; } }
    this.bedCenter = C;
    const sign = textPlane('生日花圃 · 亲手种下一片花海', 4.2, 0.6, { font: FONT_SERIF, size: 90, color: '#fff2d6', glow: 'rgba(255,160,200,1)', double: true });
    sign.position.set(C.x, 3.4, C.z - 6); this.group.add(sign);
    this.group.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.2, 8), M.gold, C.x - 2, 1.6, C.z - 6), mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.2, 8), M.gold, C.x + 2, 1.6, C.z - 6));
    const soil = new THREE.MeshStandardMaterial({ color: 0x6a4a34, roughness: 1 });
    const bed = new THREE.BoxGeometry(2.2, 0.3, 2.2); bed.translate(0, 0.15, 0);
    const edge = merged([[new THREE.BoxGeometry(2.4, 0.36, 0.12), mat4(0, 0.18, 1.14)], [new THREE.BoxGeometry(2.4, 0.36, 0.12), mat4(0, 0.18, -1.14)], [new THREE.BoxGeometry(0.12, 0.36, 2.4), mat4(1.14, 0.18, 0)], [new THREE.BoxGeometry(0.12, 0.36, 2.4), mat4(-1.14, 0.18, 0)]]);
    this.beds = [];
    const COLS = [0xff8fb3, 0xffffff, 0xc9a8ff, 0xffd27a, 0xe0244e];
    this.flowerColors = COLS;
    this.plantColor = 0;
    const rose = roseGeometry();
    this.flowerMesh = new THREE.InstancedMesh(rose, M.roseWhite, 9 * 12); this.flowerMesh.count = 9 * 12;
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < 9 * 12; i++) this.flowerMesh.setMatrixAt(i, zero);
    this.flowerMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(9 * 12 * 3).fill(1), 3);
    this.flowerMesh.frustumCulled = false;
    this.group.add(this.flowerMesh);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      const i = r * 3 + c;
      const p = new THREE.Vector3(C.x + (c - 1) * 3.4, 0, C.z + (r - 1) * 3.4);
      this.group.add(mesh(bed, soil, p.x, 0, p.z, { receive: true }), mesh(edge, M.marble, p.x, 0, p.z));
      const b = { i, p, grow: this.state.planted[i] != null ? 1 : 0, col: this.state.planted[i] };
      this.beds.push(b);
      ctx.interact.add({ pos: p.clone().setY(0.8), radius: 1.9, icon: '🌱', label: () => b.col != null ? '这片花已经盛开了' : '在这里种下一株花', enabled: () => b.col == null, action: () => this.plant(b) });
    }
    this.beds.forEach(b => this._placeFlowers(b));
    ctx.interact.add({ pos: C.clone().add(new THREE.Vector3(0, 1, -5)), radius: 2.6, icon: '💐', label: () => `扎一束花（已种 ${this.plantedCount()}/9）`, action: () => this.bouquet() });
  }
  plantedCount() { return this.beds.filter(b => b.col != null).length; }
  setPlantColor(i) { this.plantColor = i; }
  plant(b) {
    b.col = this.plantColor; b.grow = 0.001;
    this.state.planted[b.i] = b.col; this.save();
    this.ctx.audio.sfx('plant');
    this.ctx.magic.burst(b.p.clone().setY(0.6), 50, { speed: 2, color: [[0.6, 1, 0.6], [1, 0.9, 0.6]], life: 1.2, size: 0.15, up: 1.5 });
    this.butterflyTarget = b.p.clone();
    const msgs = { 2: '「把今天写进最温柔的春天。」', 5: '「你笑起来的时候，花都会开。」', 8: '「愿你被这个世界温柔以待。」' };
    if (msgs[b.i]) setTimeout(() => this.ctx.ui.toast('🌷 泥土里藏着一张小纸条：' + msgs[b.i], 4200), 1400);
    if (this.plantedCount() === 9) setTimeout(() => this.bloomWave(), 2600);
  }
  _placeFlowers(b) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
    const R = mulberry(b.i + 7);
    const col = new THREE.Color(b.col != null ? this.flowerColors[b.col] : 0xffffff);
    for (let k = 0; k < 12; k++) {
      const idx = b.i * 12 + k;
      const g = clamp(b.grow * 1.4 - k * 0.03, 0, 1);
      p.set(b.p.x + (R() - 0.5) * 1.7, 0.3 + 0.32 * g, b.p.z + (R() - 0.5) * 1.7);
      e.set((R() - 0.5) * 0.5, R() * TAU, (R() - 0.5) * 0.5);
      m.compose(p, q.setFromEuler(e), s.setScalar(0.55 * easeOutBackSafe(g) + 0.0001));
      this.flowerMesh.setMatrixAt(idx, m);
      this.flowerMesh.setColorAt(idx, col);
    }
    this.flowerMesh.instanceMatrix.needsUpdate = true; this.flowerMesh.instanceColor.needsUpdate = true;
  }
  bouquet() {
    const n = this.plantedCount();
    if (n < 3) { this.ctx.ui.toast('🌱 先种下至少 3 片花，才能扎成一束花哦'); return; }
    this.ctx.progress.activity?.('bouquet');
    if (!this.give('roseBouquet')) { this.ctx.confetti.rain(this.ctx.player.pos, 6, 120, this.ctx.player.pos.y + 8); this.ctx.ui.toast('💐 又扎了一束花，送给最可爱的你'); }
  }
  bloomWave() {
    const ctx = this.ctx;
    ctx.ui.toast('🌸 花海之波：整座王国的花一起为你绽放', 4200);
    ctx.garden?.bloom?.();
    ctx.audio.sfx('bloom');
    const C = this.bedCenter;
    for (let k = 0; k < 6; k++) setTimeout(() => {
      const r = 8 + k * 14;
      for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; ctx.magic.burst(new THREE.Vector3(C.x + Math.cos(a) * r, 1, C.z + Math.sin(a) * r), 8, { speed: 2, color: [[1, 0.6, 0.8], [1, 0.95, 0.95], [0.85, 0.7, 1]], life: 1.8, size: 0.2, up: 2 }); }
    }, k * 380);
    ctx.confetti.rain(C, 30, 400, 20);
    this.butterflySwarm(C, 1);
    ctx.progress.activity?.('bloomWave');
  }

  // ------------------------------------------------------------------ butterflies
  _butterflies() {
    const N = 160;
    const wing = canvasTexture(128, 128, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      const grd = g.createRadialGradient(w * 0.3, h * 0.45, 4, w * 0.35, h * 0.5, w * 0.6);
      grd.addColorStop(0, '#ffffff'); grd.addColorStop(0.5, '#ffe2ef'); grd.addColorStop(1, 'rgba(255,200,230,0)');
      g.fillStyle = grd;
      g.beginPath(); g.ellipse(w * 0.32, h * 0.36, w * 0.3, h * 0.26, -0.5, 0, TAU); g.fill();
      g.beginPath(); g.ellipse(w * 0.3, h * 0.7, w * 0.22, h * 0.18, 0.4, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(120,60,90,0.6)'; g.lineWidth = 2; g.beginPath(); g.ellipse(w * 0.32, h * 0.36, w * 0.3, h * 0.26, -0.5, 0, TAU); g.stroke();
    }, { mipmaps: true });
    const geo = new THREE.BufferGeometry();
    // two wings: x<0 left, x>0 right; uv mirrors
    geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, -0.35, 0, 0, -0.35, 0, 0, 0.35, -0.5, 0, 0.35, 0, 0, -0.35, 0.5, 0, -0.35, 0.5, 0, 0.35, 0, 0, 0.35], 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1, 1, 0, 0, 0, 0, 1, 1, 1], 2));
    geo.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
    const ph = new Float32Array(N); for (let i = 0; i < N; i++) ph[i] = rng() * 100;
    geo.setAttribute('aPh', new THREE.InstancedBufferAttribute(ph, 1));
    this.bfU = { uTime: { value: 0 } };
    const mat = new THREE.MeshBasicMaterial({ map: wing, transparent: true, side: THREE.DoubleSide, depthWrite: false, alphaTest: 0.05 });
    mat.onBeforeCompile = sh => {
      sh.uniforms.uTime = this.bfU.uTime;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aPh; uniform float uTime;')
        .replace('#include <begin_vertex>', 'vec3 transformed = position; float fl = sin(uTime*16.0 + aPh)*0.9 + 0.2; float ax = abs(position.x); transformed.y = ax*sin(fl); transformed.x = sign(position.x)*ax*cos(fl);');
    };
    const im = new THREE.InstancedMesh(geo, mat, N);
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false;
    const cols = [0xfff0f6, 0xffc0dc, 0xd8c8ff, 0xfff0b8, 0xb8e8ff];
    this.bf = [];
    const home = [this.bedCenter || new THREE.Vector3(-80, 0, -24), new THREE.Vector3(-128, 0, 6), new THREE.Vector3(106, 0, 104), new THREE.Vector3(-30, 0, 70)];
    for (let i = 0; i < N; i++) {
      im.setColorAt(i, new THREE.Color(cols[i % cols.length]).multiplyScalar(1.4));
      const h = i < 100 ? home[i % home.length] : null;
      this.bf.push({ p: h ? h.clone().add(new THREE.Vector3(rr(-8, 8), rr(0.8, 2.5), rr(-8, 8))) : new THREE.Vector3(0, -50, 0), v: new THREE.Vector3(), home: h, s: rr(0.18, 0.3), swarm: false });
    }
    this.group.add(im); this.bfMesh = im;
  }
  /** Butterfly migration / swarm: the idle 60 + home butterflies stream toward `c`. */
  butterflySwarm(c, mode = 0) {
    const n = mode === 2 ? 160 : 60;
    for (let i = 0; i < n; i++) {
      const b = this.bf[(100 + i) % this.bf.length];
      if (mode === 2) { const a = rng() * TAU; b.p.set(c.x + Math.cos(a) * 90, rr(6, 20), c.z + Math.sin(a) * 90); b.target = new THREE.Vector3(c.x - Math.cos(a) * 90, rr(6, 20), c.z - Math.sin(a) * 90); b.life = 45; }
      else { b.p.set(c.x + rr(-20, 20), rr(1, 6), c.z + rr(-20, 20)); b.target = c.clone().add(new THREE.Vector3(rr(-6, 6), rr(1, 3), rr(-6, 6))); b.life = 30; }
      b.swarm = true;
    }
  }

  // ------------------------------------------------------------------ cake: decorations, candle colours, one-by-one lighting
  _cakeDecor() {
    const cake = this.ctx.cake; if (!cake) return;
    // tier rings derived from the candles
    const tiers = new Map();
    cake.candles.forEach(c => { const r = Math.hypot(c.pos.x, c.pos.z); const t = tiers.get(c.tier) || { r: 0, y: c.pos.y, n: 0 }; t.r = Math.max(t.r, r); t.y = Math.min(t.y, c.pos.y); t.n++; tiers.set(c.tier, t); });
    this.tiers = [...tiers.values()];
    const sets = {
      butterflies: { label: '金色蝴蝶', geo: (() => { const g = new THREE.PlaneGeometry(0.5, 0.32); return g; })(), mat: new THREE.MeshPhysicalMaterial({ color: 0xf2cc88, metalness: 1, roughness: 0.25, side: THREE.DoubleSide, emissive: 0x2a1a08 }) },
      hearts: { label: '珍珠爱心', geo: (() => { const s = new THREE.Shape(); s.moveTo(0, -0.18); s.bezierCurveTo(0.28, 0.05, 0.18, 0.3, 0, 0.14); s.bezierCurveTo(-0.18, 0.3, -0.28, 0.05, 0, -0.18); return new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }); })(), mat: this.M.pearl },
      stars: { label: '星星挂饰', geo: new THREE.OctahedronGeometry(0.22, 0), mat: new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.85, 0.5).multiplyScalar(2) }) },
      roses: { label: '玫瑰花环', geo: roseGeometry(), mat: this.M.roseRed },
    };
    this.cakeDecor = {};
    for (const [k, d] of Object.entries(sets)) {
      const ms = [];
      this.tiers.forEach((t, ti) => {
        const n = Math.round(t.r * 2.2);
        for (let i = 0; i < n; i++) {
          const a = i / n * TAU + ti * 0.3;
          const r = t.r + (k === 'roses' ? 0.25 : 0.6), y = t.y - (k === 'roses' ? 0.2 : 1.2 + (i % 2) * 0.5);
          ms.push(mat4(Math.sin(a) * r, y, Math.cos(a) * r, a, k === 'roses' ? 0.6 : 1, k === 'butterflies' ? -0.4 : 0, 0));
        }
      });
      const im = instanced(d.geo, d.mat, ms);
      im.visible = this.state.decor.includes(k);
      cake.group.add(im);
      this.cakeDecor[k] = { label: d.label, mesh: im };
    }
  }
  toggleCakeDecor(k) {
    const d = this.cakeDecor?.[k]; if (!d) return;
    d.mesh.visible = !d.mesh.visible;
    this.state.decor = Object.keys(this.cakeDecor).filter(x => this.cakeDecor[x].mesh.visible); this.save();
    if (d.mesh.visible) { this.ctx.magic.burst(new THREE.Vector3(0, 12, 0), 160, { speed: 7, color: [[1, 0.85, 0.5], [1, 0.7, 0.85]], life: 1.6, size: 0.2 }); this.ctx.audio.sfx('magic'); }
    this.ctx.progress.activity?.('decorate');
  }
  setCandleColor(k, silent) {
    const c = CANDLE_COLORS[k]; if (!c || !this.ctx.cake) return;
    this.state.candle = k; if (!silent) this.save();
    this.ctx.cake.flameU.uTint.value.setRGB(...c[1]);
    this.ctx.cake.candleLight.color.setRGB(c[1][0] * 0.5 + 0.5, c[1][1] * 0.5 + 0.4, c[1][2] * 0.5 + 0.25);
    if (!silent) this.ctx.ui.toast(`🕯️ 蜡烛火焰：${c[0]}`);
  }
  /** Click-to-light mode: walk up to the cake and light each candle yourself. */
  candleMode(on = !this.lightingMode) {
    this.lightingMode = on;
    if (on) {
      const pl = this.ctx.player;
      if (Math.hypot(pl.pos.x, pl.pos.z) > 40) pl.teleport(new THREE.Vector3(0, 0, 30), 0);
      this.ctx.ui.toast('🕯️ 对准一根蜡烛点击即可点亮（锁定视角时对准准星）· 再次选择「逐一点亮」退出', 5200);
    }
  }
  lightAt(ndc) {
    const cake = this.ctx.cake, cam = this.ctx.camera;
    let best = -1, bd = 0.05;
    const v = new THREE.Vector3();
    cake.candles.forEach((c, i) => {
      if (cake.litArr[i] > 0.5) return;
      v.copy(c.pos); if (c.wedge) v.z += cake.wedge.position.z;
      cake.group.localToWorld(v);
      if (v.distanceTo(cam.position) > 60) return;
      v.project(cam); if (v.z > 1) return;
      const d = Math.hypot(v.x - ndc.x, (v.y - ndc.y) * cam.aspect ** -1 * 1);
      if (d < bd) { bd = d; best = i; }
    });
    if (best < 0) return false;
    cake.setLit(best, 1);
    const p = cake.candles[best].pos.clone(); cake.group.localToWorld(p);
    this.ctx.magic.burst(p, 18, { speed: 1.5, color: [1, 0.8, 0.4], life: 0.9, size: 0.14, grav: -0.1 });
    this.ctx.audio.sfx('light', { pitch: 1 + (cake.litCount % 12) * 0.03 });
    if (cake.litCount === cake.candles.length) { this.ctx.ui.toast('🎂 所有蜡烛都被你亲手点亮了！现在可以许愿了'); this.ctx.progress.activity('candles'); this.lightingMode = false; }
    return true;
  }
  collectSlice() {
    const cake = this.ctx.cake;
    if (!cake.cutDone) { this.ctx.ui.toast('🔪 先切开蛋糕，才能拿到第一块切片'); return; }
    this.state.slices++; this.save();
    this.ctx.audio.sfx('coin');
    this.ctx.magic.burst(new THREE.Vector3(0, 10, 14), 80, { speed: 4, color: [[1, 0.85, 0.5], [1, 0.7, 0.8]], life: 1.4, size: 0.2, up: 2 });
    this.ctx.ui.toast(`🍰 你收集了第 ${this.state.slices} 块生日蛋糕`);
    if (this.state.slices === 1) this.give('sliceGold');
  }
  tasteDessert(i, pos) {
    this.state.slices++; this.save();
    this.ctx.audio.sfx('coin');
    this.ctx.magic.burst(pos.clone().setY(pos.y + 0.6), 50, { speed: 2.5, color: [[1, 0.8, 0.9], [1, 0.95, 0.7]], life: 1.2, size: 0.15, up: 1.5 });
    const names = ['草莓马卡龙', '玫瑰慕斯', '香槟布丁', '星空芝士蛋糕'];
    this.ctx.ui.toast(`🧁 品尝了一份${names[i % names.length]} · 已收集甜点 ${this.state.slices}`);
    if (!this.state.collection.includes('macaronBox')) this.give('macaronBox');
  }
  photoSpot(f) {
    const pl = this.ctx.player;
    const back = new THREE.Vector3(Math.sin(f.ry), 0, Math.cos(f.ry));
    pl.teleport(new THREE.Vector3(f.p[0], 0, f.p[2]).addScaledVector(back, -4.5), f.ry + Math.PI);
    pl.lookAt(new THREE.Vector3(...f.look));
    this.ctx.progress.activity?.('photoSpot');
    setTimeout(() => this.ctx.ui.enterPhoto(), 400);
  }

  // ------------------------------------------------------------------ fireworks workshop
  launchCustom(opts = {}) {
    const o = { ...this.fw, ...opts };
    const fw = this.ctx.fireworks;
    const at = this.ctx.player.pos.clone().add(this._ahead(70)).setY(0);
    fw.launch(o.shape, at, at.clone().add(new THREE.Vector3(rr(-8, 8), 60 + rr(0, 15), rr(-8, 8))), { palette: o.palette, scale: o.scale });
    this.ctx.progress.activity?.('workshop');
  }
  async syncedShow(finale = false) {
    const fw = this.ctx.fireworks, audio = this.ctx.audio;
    audio.setMusic(finale ? 'finale' : 'celebration'); audio.ceremonyLock = true;
    const at = this.ctx.player.pos.clone().add(this._ahead(85)).setY(0);
    const beat = 60 / 112;
    const seq = finale ? 48 : 24;
    const shapes = ['heart', 'star', 'flower', 'ring', 'chrysanthemum', 'willow', 'romance', 'champagne', 'palm', 'multi'];
    this.ctx.ui.toast(finale ? '🎆 终极烟花盛典开始' : '🎇 音乐同步烟花秀开始');
    for (let i = 0; i < seq; i++) {
      const s = i % 8 === 7 ? 3 : 1;
      for (let k = 0; k < s; k++) {
        const off = new THREE.Vector3((k - (s - 1) / 2) * 22 + Math.sin(i * 1.7) * 18, 0, Math.cos(i * 1.3) * 10);
        fw.launch(shapes[(i + k) % shapes.length], at.clone().add(off), at.clone().add(off).add(new THREE.Vector3(0, 58 + (i % 4) * 7, 0)), { palette: i % 3 ? this.fw.palette : undefined, fuse: 1.4 });
      }
      await new Promise(r => setTimeout(r, beat * 1000 * (i % 2 ? 1 : 1.0)));
    }
    if (finale) {
      fw.salvo(18, at);
      await new Promise(r => setTimeout(r, 2500));
      fw.skyText(this.fw.text || this.ctx.config.data.name, { center: at.clone().setY(76), width: 80, font: FONT_CALLI, weight: 400 });
    }
    setTimeout(() => { audio.ceremonyLock = false; audio.setZone?.(this.ctx.progress.zone?.ambience || 'party'); }, 8000);
    this.ctx.progress.activity?.('fwShow');
  }

  // ------------------------------------------------------------------ fountain & party
  setFountain(patch) {
    Object.assign(this.fountain, patch);
    const pz = this.ctx.plaza; if (!pz) return;
    pz.fountainCfg = this.fountain;
    if (patch.play !== false) pz.fountainShow();
  }
  setParty(name, silent) {
    const P = PARTY[name]; if (!P) return;
    this.state.party = name; if (!silent) this.save();
    const M = this.M;
    M.bulb.color.setRGB(...P.bulb).multiplyScalar(5.1);
    M.bulbPink.color.setRGB(...P.pink).multiplyScalar(4.6);
    M.emissiveGold.color.setRGB(...P.bulb).multiplyScalar(2.5);
    for (const mat of [M.bulb, M.bulbPink, M.emissiveGold]) M.lampBase[M.lampMats.indexOf(mat)].copy(mat.color);
    const d = this.ctx.decor;
    if (d?.driftMesh) { for (let i = 0; i < d.driftMesh.count; i++) d.driftMesh.setColorAt(i, new THREE.Color(P.balloons[i % P.balloons.length])); d.driftMesh.instanceColor.needsUpdate = true; }
    if (!silent) { this.ctx.ui.toast(`🎉 派对主题：${P.label}`); this.ctx.audio.sfx('magic'); this.ctx.progress.activity?.('party'); }
  }
  romanticLighting() {
    this.setParty('rose');
    this.ctx.sky.setMode('moongarden', 4);
    this.ctx.lanterns.release(this.ctx.player.pos, 40, 25);
    this.ctx.ui.toast('🌙 浪漫灯光：月光、玫瑰色的灯与缓缓升起的天灯');
  }

  // ------------------------------------------------------------------ input & update
  _pointer(e) {
    if (e.button !== 0 || this.ctx.ui.modalOpen || this.ctx.ui.panelOpen) return;
    const locked = !!document.pointerLockElement;
    if (this.game?.kind === 'toss') { if (locked || e.pointerType !== 'mouse') this._throw(); return; }
    if (this.lightingMode) {
      const ndc = locked ? new THREE.Vector2(0, 0) : new THREE.Vector2(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
      this.lightAt(ndc);
    }
  }
  _ahead(d) { const f = new THREE.Vector3(); this.ctx.camera.getWorldDirection(f); f.y = 0; return f.normalize().multiplyScalar(d); }
  update(dt, t) {
    for (const a of this.anim) a(t);
    // games
    const g = this.game;
    if (g?.kind === 'stars') {
      g.time -= dt;
      const pp = this.ctx.player.pos, m = new THREE.Matrix4(), q = new THREE.Quaternion();
      let n = 0;
      g.items.forEach(it => {
        if (it.got) return;
        if (Math.hypot(pp.x - it.p.x, pp.z - it.p.z) < 1.8 && Math.abs(pp.y + 1 - it.p.y) < 2.5) {
          it.got = true; g.score++; this.ctx.audio.sfx('star'); this.ctx.magic.burst(it.p, 40, { speed: 3, color: [1, 0.85, 0.4], life: 1, size: 0.15 }); this.ctx.ui.game({ score: g.score }); return;
        }
        q.setFromEuler(new THREE.Euler(0, t * 2 + it.p.x, 0));
        m.compose(it.p.clone().setY(it.p.y + Math.sin(t * 2 + it.p.z) * 0.2), q, new THREE.Vector3(1, 1.4, 1));
        this.starMesh.setMatrixAt(n++, m);
      });
      this.starMesh.count = n; this.starMesh.instanceMatrix.needsUpdate = true;
      this.ctx.ui.game({ time: Math.max(0, Math.ceil(g.time)) });
      if (g.time <= 0 || g.score >= 15) this.endGame();
    }
    this.aim.visible = g?.kind === 'toss' && !g.fly && g.rings > 0;
    if (this.aim.visible) { const q = this._tossPredict(); this.aim.position.set(q.x, hillHeight(q.x, q.z) + 0.05, q.z); }
    if (g?.kind === 'toss' && g.fly) {
      const f = g.fly;
      f.v.y -= 9.8 * dt; f.p.addScaledVector(f.v, dt);
      this.ringMesh.position.copy(f.p); this.ringMesh.rotation.set(Math.sin(t * 9) * 0.3, t * 8, 0);
      const ground = hillHeight(f.p.x, f.p.z);
      if (f.v.y < 0 && f.p.y < ground + 0.85) {
        let hit = null;
        for (const pg of this.toss.pegs) if (Math.hypot(pg.p.x - f.p.x, pg.p.z - f.p.z) < 0.4 && f.p.y > pg.p.y + 0.15) { hit = pg; break; }
        if (hit || f.p.y < ground + 0.05) {
          const pos = hit ? hit.p.clone().setY(hit.p.y + 0.1 + this.landed.count * 0.02) : f.p.clone().setY(ground + 0.04);
          if (this.landed.count < 12) { this.landed.setMatrixAt(this.landed.count++, new THREE.Matrix4().makeTranslation(pos.x, pos.y, pos.z)); this.landed.instanceMatrix.needsUpdate = true; }
          this.ringMesh.visible = false; g.fly = null;
          if (hit) { g.score += hit.pts; this.ctx.audio.sfx('ring'); this.ctx.magic.burst(hit.p.clone().setY(hit.p.y + 0.8), 30, { speed: 2, color: [1, 0.8, 0.5], life: 1, size: 0.14 }); this.ctx.ui.game({ score: g.score }); }
          else this.ctx.audio.sfx('land');
          if (g.rings <= 0) setTimeout(() => this.endGame(), 900);
        }
      }
    }
    // balloon ride motion
    if (this.flying) {
      this._flyT += dt;
      const p = this._flyPath(Math.min(this._flyT, this._flyD));
      this.balloon.g.position.lerp(p, Math.min(1, dt * 2));
      this.balloon.flame.material.opacity = 0.5 + 0.4 * Math.sin(t * 13) * Math.sin(t * 7);
    }
    // boat
    if (this.boating) {
      this.boatA += dt * 0.11;
      const a = this.boatA;
      this.boat.position.set(SANC.x + Math.cos(a) * this.boatR, 0.3 + Math.sin(t * 1.5) * 0.04, SANC.z + Math.sin(a) * this.boatR);
      this.boat.rotation.y = -a;
    } else this.boat.position.y = 0.3 + Math.sin(t * 1.2) * 0.04;
    // flowers growing
    for (const b of this.beds) if (b.grow > 0 && b.grow < 1) { b.grow = Math.min(1, b.grow + dt / 2.5); this._placeFlowers(b); }
    // butterflies
    const bm = this.bfMesh, bt = this.bfU; bt.uTime.value = t;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), tgt = new THREE.Vector3();
    const pp = this.ctx.player.pos;
    this.bf.forEach((b, i) => {
      if (b.swarm) { b.life -= dt; if (b.life <= 0) { b.swarm = false; if (!b.home) b.p.y = -50; } }
      if (!b.home && !b.swarm) { m.makeScale(0, 0, 0); bm.setMatrixAt(i, m); return; }
      if (b.swarm) tgt.copy(b.target);
      else {
        const h = b.home;
        tgt.set(h.x + Math.sin(t * 0.3 + i) * 9, 1.2 + Math.sin(t * 0.7 + i * 1.3) * 0.8 + 0.8, h.z + Math.cos(t * 0.27 + i * 0.7) * 9);
        if (this.butterflyTarget && i % 4 === 0) tgt.lerp(this.butterflyTarget.clone().setY(1.2), 0.6);
        // flutter around the player when close
        if (Math.hypot(pp.x - b.p.x, pp.z - b.p.z) < 5) tgt.lerp(pp.clone().setY(pp.y + 1.8), 0.3);
      }
      b.v.lerp(tgt.sub(b.p).clampLength(0, 4).multiplyScalar(0.8), Math.min(1, dt * 1.5));
      b.v.x += Math.sin(t * 3 + i) * 0.05; b.v.y += Math.cos(t * 4.3 + i) * 0.08;
      b.p.addScaledVector(b.v, dt);
      e.set(0.4, Math.atan2(b.v.x, b.v.z), 0);
      m.compose(b.p, q.setFromEuler(e), s.setScalar(b.s));
      bm.setMatrixAt(i, m);
    });
    bm.instanceMatrix.needsUpdate = true;
  }
}

function mulberry(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function easeOutBackSafe(t) { if (t <= 0) return 0; const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
