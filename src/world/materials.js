// Shared PBR material library (shared instances = fewer shader programs & state changes).
import * as THREE from 'three';
import { tex } from '../utils/textures.js';
import { waterMaterial } from './Water.js';

let M = null;
export function materials() {
  if (M) return M;
  const phys = o => new THREE.MeshPhysicalMaterial(o);
  const std = o => new THREE.MeshStandardMaterial(o);
  M = {
    gold: phys({ color: 0xf0c983, metalness: 1, roughness: 0.22, clearcoat: 0.4, clearcoatRoughness: 0.2 }),
    goldSatin: phys({ color: 0xe6bd78, metalness: 1, roughness: 0.38 }),
    goldPattern: phys({ color: 0xf2cc88, metalness: 1, roughness: 0.25, bumpMap: tex.gold(), bumpScale: 2.5 }),
    roseGold: phys({ color: 0xf2b8a2, metalness: 1, roughness: 0.25 }),
    silver: phys({ color: 0xe8ecf5, metalness: 1, roughness: 0.18 }),
    pearl: phys({ color: 0xfff8f0, roughness: 0.22, metalness: 0.05, iridescence: 0.9, iridescenceIOR: 1.6, iridescenceThicknessMinimum: 200, iridescenceThicknessMaximum: 600, clearcoat: 1, sheen: 0.4, sheenColor: 0xffe6f0 }),
    creamWhite: phys({ color: 0xf4e7da, roughness: 0.55, sheen: 0.6, sheenColor: 0xfff0e0, sheenRoughness: 0.5, bumpMap: tex.quilt(), bumpScale: 1.2 }),
    creamPink: phys({ color: 0xf8c6d6, roughness: 0.5, sheen: 0.6, sheenColor: 0xffe0ea, bumpMap: tex.quilt(), bumpScale: 1.2 }),
    creamLav: phys({ color: 0xd9c8f2, roughness: 0.5, sheen: 0.6, sheenColor: 0xf0e6ff, bumpMap: tex.quilt(), bumpScale: 1.2 }),
    creamChamp: phys({ color: 0xf6dfb8, roughness: 0.5, sheen: 0.6, sheenColor: 0xfff4dc, bumpMap: tex.quilt(), bumpScale: 1.2 }),
    frosting: phys({ color: 0xf8efe6, roughness: 0.45, sheen: 0.8, sheenColor: 0xffffff, clearcoat: 0.2 }),
    frostingPink: phys({ color: 0xffd3e1, roughness: 0.45, sheen: 0.8, sheenColor: 0xffffff, clearcoat: 0.2 }),
    cakeInside: std({ map: tex.cakeInterior(), roughness: 0.8 }),
    strawberry: phys({ color: 0xd8203e, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1 }),
    cherry: phys({ color: 0x8a0a1e, roughness: 0.15, clearcoat: 1 }),
    leaf: std({ color: 0x3f7a3a, roughness: 0.6, side: THREE.DoubleSide }),
    stem: std({ color: 0x4a6a2a, roughness: 0.7 }),
    chocolate: phys({ color: 0x8c5636, roughness: 0.3, clearcoat: 0.6 }),
    crystal: phys({ color: 0xe9f0ff, roughness: 0.02, metalness: 0.1, iridescence: 1, iridescenceIOR: 1.8, transparent: true, opacity: 0.55, clearcoat: 1, emissive: 0x6a7aff, emissiveIntensity: 0.15 }),
    glass: phys({ color: 0xffffff, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.22, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }),
    champagne: phys({ color: 0xf7d070, roughness: 0.1, transparent: true, opacity: 0.75, emissive: 0x8a5a10, emissiveIntensity: 0.4 }),
    marble: phys({ map: tex.marble(), roughness: 0.18, clearcoat: 0.8, clearcoatRoughness: 0.12 }),
    marbleDark: phys({ color: 0x5a4a6a, map: tex.marble(), roughness: 0.2, clearcoat: 0.8 }),
    stone: std({ color: 0xd8d0c4, roughness: 0.75, map: tex.marble() }),
    velvet: phys({ color: 0xb8305a, roughness: 0.9, sheen: 1, sheenColor: 0xff9ab8, sheenRoughness: 0.4 }),
    velvetBlue: phys({ color: 0x24306a, roughness: 0.9, sheen: 1, sheenColor: 0x8aa0ff, sheenRoughness: 0.4 }),
    cloth: std({ map: tex.fabric(), roughness: 0.85 }),
    clothPlain: phys({ color: 0xfffaf2, roughness: 0.85, sheen: 0.5, sheenColor: 0xffffff }),
    wood: std({ color: 0x6a4026, roughness: 0.55 }),
    woodWhite: std({ color: 0xf4efe6, roughness: 0.5 }),
    bark: std({ color: 0x6a5246, roughness: 0.95 }),
    ribbonPink: phys({ color: 0xf59ab8, roughness: 0.35, sheen: 1, sheenColor: 0xffffff, side: THREE.DoubleSide }),
    ribbonGold: phys({ color: 0xe8c07a, roughness: 0.3, metalness: 0.6, sheen: 1, side: THREE.DoubleSide }),
    rosePink: phys({ color: 0xf5a3bf, roughness: 0.6, sheen: 1, sheenColor: 0xffe0ea, side: THREE.DoubleSide }),
    roseWhite: phys({ color: 0xfff3f0, roughness: 0.6, sheen: 1, sheenColor: 0xffffff, side: THREE.DoubleSide }),
    roseRed: phys({ color: 0xc81e46, roughness: 0.6, sheen: 1, sheenColor: 0xff8aa8, side: THREE.DoubleSide }),
    hydrangea: phys({ color: 0xb6a8f0, roughness: 0.6, sheen: 1, sheenColor: 0xe0d8ff }),
    hedge: std({ map: tex.hedge(), roughness: 0.9 }),
    bulb: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.49, 0.14).multiplyScalar(6.2) }),
    bulbPink: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.27, 0.35).multiplyScalar(5.2) }),
    bulbWhite: new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.67, 0.30).multiplyScalar(6.7) }),
    emissiveGold: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.62, 0.24).multiplyScalar(2.5) }),
    windowGlow: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.72, 0.42).multiplyScalar(1.3) }),
    water: waterMaterial({ planar: false, depth: 1.4 }),   // raised basins: analytic sky reflection
    dark: std({ color: 0x2a2a36, roughness: 0.5 }),       // wheels, black keys (was 0x1a1a24: ~1% reflectance read as a hole)
    wire: std({ color: 0xd9bc84, roughness: 0.35, metalness: 0.75 }),   // champagne-gold fairy-light cord (was M.dark: black strips across the sky)
    white: std({ color: 0xffffff, roughness: 0.5 }),
    carpet: phys({ map: tex.carpet(), roughness: 0.9, sheen: 0.65, sheenColor: 0xff7a90 }),
  };
  M.lampMats = [M.bulb, M.bulbPink, M.bulbWhite, M.emissiveGold, M.windowGlow];
  M.lampBase = M.lampMats.map(m => m.color.clone());
  return M;
}

/** Scale all emissive "lamp" materials (used for ceremony dimming / golden wave). */
export function setLampLevel(k) {
  const m = materials();
  m.lampMats.forEach((mat, i) => mat.color.copy(m.lampBase[i]).multiplyScalar(k));
}
