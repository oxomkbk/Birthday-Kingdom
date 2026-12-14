// Memory Gallery: illuminated photo walls with golden frames, floating photographs, a memory timeline,
// a wall of wishes from friends & family, and a cinematic slideshow pedestal. Photos stay local.
import * as THREE from 'three';
import { materials } from './materials.js';
import { mat4, instanced, mesh, merged, column, textPlane, glowSprite, roseGeometry } from './props.js';
import { paintMemory } from '../utils/textures.js';
import { canvasTexture, rng, rr, TAU, FONT_SERIF, FONT_CALLI, escapeHTML } from '../utils/util.js';

export const GAL = new THREE.Vector3(-100, 0, -92);

export async function loadPhotoTexture(blob) {
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const t = new THREE.Texture(img);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true;
    t.userData = { w: img.naturalWidth, h: img.naturalHeight, url };
    return t;
  } catch { URL.revokeObjectURL(url); return null; }
}

export class Gallery {
  constructor(ctx) {
    this.ctx = ctx;
    const M = materials();
    const { physics } = ctx;
    const g = this.group = new THREE.Group(); g.name = 'gallery';
    g.position.copy(GAL);
    ctx.scene.add(g);
    // face the plaza
    this.face = Math.atan2(-GAL.x, -GAL.z);
    g.rotation.y = this.face;
    const toWorld = (x, z) => new THREE.Vector3(x, 0, z).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.face).add(GAL);

    // floor
    const floorTex = canvasTexture(1024, 1024, (c, w) => {
      c.fillStyle = '#efe7dc'; c.fillRect(0, 0, w, w);
      c.strokeStyle = '#c99b52'; c.lineWidth = 6;
      for (let r = 60; r < 520; r += 70) { c.beginPath(); c.arc(w / 2, w / 2, r, 0, TAU); c.stroke(); }
      c.fillStyle = 'rgba(180,140,200,0.25)';
      for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(w / 2, w / 2); c.arc(w / 2, w / 2, 500, i / 12 * TAU, (i + 0.5) / 12 * TAU); c.fill(); }
    });
    g.add(mesh(new THREE.CircleGeometry(19, 96).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ map: floorTex, color: 0x9a90a8, roughness: 0.2, clearcoat: 1 }), 0, 0.06, 0, { receive: true }));
    // curved back colonnade (photo wall) — an arc behind, open towards +z (plaza)
    const R = 15;
    const A0 = Math.PI * 0.7; // arc half-angle measured from -z
    this.slots = [];
    const N = 9;
    for (let i = 0; i < N; i++) {
      const a = -A0 + (i + 0.5) / N * 2 * A0;
      const x = Math.sin(a) * R, z = -Math.cos(a) * R;
      // wall panel
      const panel = mesh(new THREE.BoxGeometry(5.0, 6.2, 0.5), M.velvetBlue, x, 3.6, z, { shadow: true });
      panel.rotation.y = -a; g.add(panel);
      const cap = mesh(new THREE.BoxGeometry(5.2, 0.3, 0.7), M.gold, x, 6.8, z); cap.rotation.y = -a; g.add(cap);
      const pl = mesh(new THREE.BoxGeometry(1.6, 0.08, 0.25), M.bulbWhite, 0, 0, 0); pl.position.set(x + Math.sin(a) * -0.5, 6.4, z - Math.cos(a) * -0.5); pl.rotation.y = -a; g.add(pl);
      const wp = toWorld(x, z);
      physics.box(wp.x, wp.z, 2.5, 0.3, this.face - a, -10, 7);
      this.slots.push({ x, z, a, kind: 'wall' });
      if (i < N - 1) {
        const ca = -A0 + (i + 1) / N * 2 * A0;
        const c = column(6.4, 0.32); c.position.set(Math.sin(ca) * R, 0, -Math.cos(ca) * R); g.add(c);
      }
    }
    const title = textPlane('回忆画廊 · Memory Gallery', 12, 1.3, { font: FONT_SERIF, size: 110, color: '#fff2d6', glow: 'rgba(255,190,120,1)', intensity: 1.5, cw: 2048, ch: 222 });
    title.position.set(0, 8.2, -R - 0.2); g.add(title);
    // floating photographs (ring)
    this.floatGroup = new THREE.Group(); this.floatGroup.position.y = 5.5; g.add(this.floatGroup);
    for (let i = 0; i < 6; i++) this.slots.push({ kind: 'float', i });
    // central slideshow pedestal
    g.add(mesh(new THREE.CylinderGeometry(1.2, 1.5, 1.1, 32), M.marble, 0, 0.55, 0));
    g.add(mesh(new THREE.TorusGeometry(1.25, 0.06, 8, 40).rotateX(Math.PI / 2), M.emissiveGold, 0, 1.1, 0));
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.45, 24, 16), M.crystal); orb.position.y = 1.7; g.add(orb); this.orb = orb;
    g.add((s => (s.position.set(0, 1.7, 0), s))(glowSprite(0xc8b8ff, 3, 0.6)));
    physics.circle(GAL.x, GAL.z, 1.5, -10, 2);
    ctx.interact.add({ pos: GAL.clone().setY(1.5), radius: 3.2, label: '播放回忆幻灯片', icon: '🎞️', action: () => ctx.ui.slideshow() });
    // timeline walkway: memory cards on brass stands leading in
    this.timeline = [];
    for (let i = 0; i < 6; i++) {
      const z = 17 - i * 2.4, x = (i % 2 ? 1 : -1) * 2.6;
      const st = new THREE.Group(); st.position.set(x, 0, z); st.rotation.y = (i % 2 ? -1 : 1) * 0.6;
      st.add(mesh(new THREE.CylinderGeometry(0.04, 0.12, 1.1, 10), M.gold, 0, 0.55, 0));
      st.add(mesh(new THREE.BoxGeometry(1.2, 0.85, 0.04), M.gold, 0, 1.4, 0));
      const card = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.75), new THREE.MeshBasicMaterial({ color: 0xc8c0b4 }));
      card.position.set(0, 1.4, 0.025); st.add(card);
      g.add(st);
      this.timeline.push({ card, group: st });
      const wp = toWorld(x, z);
      ctx.interact.add({ pos: wp.clone().setY(1.4), radius: 1.8, label: '翻阅回忆卡片', icon: '📜', action: () => this.openTimeline(i) });
    }
    // wall of wishes from friends & family (free-standing board)
    const board = new THREE.Group(); board.position.set(10.5, 0, 6); board.rotation.y = -1.0;
    board.add(mesh(new THREE.BoxGeometry(5.6, 3.6, 0.2), M.woodWhite, 0, 2.4, 0));
    board.add(mesh(new THREE.BoxGeometry(5.8, 0.15, 0.3), M.gold, 0, 4.25, 0));
    for (const x of [-2.6, 2.6]) board.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.3, 8), M.gold, x, 2.15, 0));
    this.wishBoard = new THREE.Mesh(new THREE.PlaneGeometry(5.3, 3.3), new THREE.MeshBasicMaterial({ color: 0xc8c0b4 }));
    this.wishBoard.position.set(0, 2.4, 0.11); board.add(this.wishBoard);
    g.add(board);
    const bw = toWorld(10.5, 6);
    physics.box(bw.x, bw.z, 2.9, 0.3, this.face - 1.0, -10, 4.5);
    ctx.interact.add({ pos: bw.clone().setY(2), radius: 3.5, label: '阅读亲友祝福墙', icon: '💌', action: () => ctx.ui.openTab('blessings') });
    // flowers & warm light
    const fl = [], fc = [];
    for (let i = 0; i < 120; i++) { const a = -A0 + rng() * 2 * A0, r = R - 1.2 + rr(-0.3, 0.3); fl.push(mat4(Math.sin(a) * r, 0.3, -Math.cos(a) * r, rng() * TAU, rr(0.5, 0.75))); fc.push(new THREE.Color([0xffffff, 0xffc2d4, 0xd9c8ff][i % 3])); }
    g.add(instanced(roseGeometry(1), M.roseWhite, fl, { colors: fc }));
    const light = new THREE.PointLight(0xffe0b8, 70, 34, 1.5); light.position.set(0, 9, -3); g.add(light);

    this._refreshVersion = 0;
    this.generatedTextures = [];
    this.photoMeshes = [];
    this.refresh();
    this.drawWishBoard();
    ctx.bus.on('photos', () => this.refresh());
    ctx.bus.on('cards', () => this.drawWishBoard());
  }

  async refresh() {
    const version = ++this._refreshVersion;
    const photos = await this.ctx.photos.list();
    if (version !== this._refreshVersion) return;
    // Keep the existing frames visible during decoding. Only the latest refresh can replace them.
    const N = this.slots.length, loaded = [];
    for (const photo of photos.slice(0, N)) {
      loaded.push(await this.ctx.photos.texture(photo));
      if (version !== this._refreshVersion) return;
    }
    const cfg = this.ctx.config.data;
    const M = materials();
    for (const group of this.photoMeshes) {
      group.removeFromParent();
      for (const mesh of group.children) {
        mesh.geometry.dispose();
        if (mesh.material !== M.gold) mesh.material.dispose();
      }
    }
    // The photo manager owns uploaded images, the gallery owns only its painted cards.
    for (const texture of this.generatedTextures) texture.dispose();
    this.generatedTextures.length = 0;
    this.photoMeshes = [];
    this.items = [];
    for (let i = 0; i < N; i++) {
      let texr, caption, date, aspect;
      const p = photos.length ? photos[i % photos.length] : null;
      if (p) {
        texr = loaded[i % loaded.length];
        caption = p.caption || cfg.memoryTitles[i % cfg.memoryTitles.length]; date = p.date || '';
        aspect = texr ? texr.userData.w / texr.userData.h : 0.75;
      }
      if (!texr) {
        const t = cfg.memoryTitles[i % cfg.memoryTitles.length];
        texr = paintMemory(i, t, cfg.blessings[i % cfg.blessings.length]); caption = t; date = ''; aspect = 0.75;
        this.generatedTextures.push(texr);
      }
      this.items.push({ texture: texr, caption, date, photo: p, aspect });
      const s = this.slots[i];
      const maxW = s.kind === 'wall' ? 3.9 : 2.4, maxH = s.kind === 'wall' ? 4.6 : 2.6;
      let w = maxW, h = w / aspect; if (h > maxH) { h = maxH; w = h * aspect; }
      const grp = new THREE.Group();
      const frameG = merged([
        [new THREE.BoxGeometry(w + 0.3, 0.15, 0.12), mat4(0, h / 2 + 0.075, 0)], [new THREE.BoxGeometry(w + 0.3, 0.15, 0.12), mat4(0, -h / 2 - 0.075, 0)],
        [new THREE.BoxGeometry(0.15, h, 0.12), mat4(w / 2 + 0.075, 0, 0)], [new THREE.BoxGeometry(0.15, h, 0.12), mat4(-w / 2 - 0.075, 0, 0)],
      ]);
      grp.add(new THREE.Mesh(frameG, M.gold));
      const pm = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texr, color: 0xd6d6d6, toneMapped: false, side: s.kind === 'float' ? THREE.DoubleSide : THREE.FrontSide }));
      pm.material.color.setScalar(0.92);
      grp.add(pm);
      if (s.kind === 'wall') {
        grp.position.set(s.x + Math.sin(s.a) * 0.0, 3.6, s.z);
        grp.rotation.y = -s.a;
        // step slightly toward the center so it sits in front of the panel
        grp.position.add(new THREE.Vector3(-Math.sin(s.a) * 0.32, 0, Math.cos(s.a) * 0.32).multiplyScalar(1));
        this.group.add(grp);
        const wp = grp.getWorldPosition(new THREE.Vector3());
        if (!this._registered) this.ctx.interact.add({ pos: wp.clone().setY(1.8), radius: 3.2, label: '欣赏这张回忆', icon: '🖼️', action: () => this.ctx.ui.lightbox(this.items, i) });
      } else {
        const a = s.i / 6 * TAU;
        grp.position.set(Math.sin(a) * 6.5, Math.sin(a * 2) * 0.4, Math.cos(a) * 6.5);
        grp.rotation.y = a;
        this.floatGroup.add(grp);
      }
      this.photoMeshes.push(grp);
    }
    this._registered = true;
    this.drawTimeline();
  }
  drawTimeline() {
    this.timeline.forEach((tl, i) => {
      const it = this.items[i % this.items.length];
      const img = it.texture.image;
      const t = canvasTexture(512, 350, (c, w, h) => {
        c.fillStyle = '#fffaf0'; c.fillRect(0, 0, w, h);
        c.strokeStyle = '#c99b52'; c.lineWidth = 6; c.strokeRect(8, 8, w - 16, h - 16);
        if (img) { const ar = (img.width || 1) / (img.height || 1); let ih = 200, iw = ih * ar; if (iw > 220) { iw = 220; ih = iw / ar; } c.drawImage(img, 30, (h - ih) / 2, iw, ih); }
        c.fillStyle = '#5a3a2a'; c.font = `700 30px ${FONT_SERIF}`; c.fillText(String(it.caption).slice(0, 8), 270, 140);
        c.font = `400 22px ${FONT_SERIF}`; c.fillStyle = '#8a6a4a'; c.fillText(it.date || `回忆 No.${i + 1}`, 270, 185);
        c.fillStyle = '#c99b52'; c.font = `400 34px serif`; c.fillText('❦', 270, 240);
      });
      tl.card.material.map?.dispose(); tl.card.material.map = t; tl.card.material.needsUpdate = true;
    });
  }
  openTimeline(i) { this.ctx.ui.lightbox(this.items, i); this.ctx.progress.activity('timeline'); }
  async drawWishBoard() {
    const cfg = this.ctx.config.data;
    const cards = await this.ctx.storage.all('cards');
    const list = [...cfg.friendsWishes.map(w => ({ from: w.from, text: w.text })), ...cards.filter(c => c.public).map(c => ({ from: c.from || '我', text: c.text }))];
    const t = canvasTexture(1060, 660, (c, w, h) => {
      c.fillStyle = '#fbf3e8'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#7a4a3a'; c.textAlign = 'center'; c.font = `700 44px ${FONT_SERIF}`; c.fillText('来自大家的祝福', w / 2, 60);
      const cols = 3, cw = (w - 60) / cols, ch = 170;
      list.slice(0, 9).forEach((it, i) => {
        const x = 30 + (i % cols) * cw, y = 90 + Math.floor(i / cols) * (ch + 10);
        c.save(); c.translate(x + cw / 2, y + ch / 2); c.rotate((((i * 37) % 7) - 3) * 0.012);
        c.fillStyle = ['#ffe3ec', '#fff6d6', '#ece4ff', '#e3f6ff'][i % 4]; c.fillRect(-cw / 2 + 8, -ch / 2, cw - 16, ch);
        c.fillStyle = '#5a3a2a'; c.textAlign = 'left'; c.font = `400 24px ${FONT_SERIF}`;
        const chars = [...it.text]; let line = '', ly = -ch / 2 + 40;
        for (const ch2 of chars) { if (c.measureText(line + ch2).width > cw - 50) { c.fillText(line, -cw / 2 + 24, ly); line = ''; ly += 32; if (ly > ch / 2 - 30) break; } line += ch2; }
        if (ly <= ch / 2 - 30) c.fillText(line, -cw / 2 + 24, ly);
        c.textAlign = 'right'; c.fillStyle = '#b07a4a'; c.font = `700 22px ${FONT_SERIF}`; c.fillText('— ' + it.from, cw / 2 - 24, ch / 2 - 16);
        c.restore();
      });
    });
    this.wishBoard.material.map?.dispose(); this.wishBoard.material.map = t; this.wishBoard.material.needsUpdate = true;
  }
  update(dt, t) {
    this.floatGroup.rotation.y = t * 0.06;
    this.floatGroup.children.forEach((c, i) => { c.position.y = Math.sin(t * 0.6 + i) * 0.4; });
    this.orb.rotation.y = t * 0.5;
  }
}
