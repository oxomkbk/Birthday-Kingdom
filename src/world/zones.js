// World layout: single source of truth for zone positions (map, teleport, audio, unlocks).
export const ZONES = [
  { id: 'entrance', name: '盛典之门', en: 'Grand Entrance', x: 0, z: 128, r: 32, spawn: [0, 150, Math.PI], icon: '🚪', ambience: 'water' },
  { id: 'plaza', name: '皇家庆典广场', en: 'Royal Plaza', x: 0, z: 0, r: 56, spawn: [0, 42, Math.PI], icon: '🎂', ambience: 'party' },
  { id: 'garden', name: '浪漫花园', en: 'Romantic Garden', x: -128, z: 6, r: 50, spawn: [-92, 0, -Math.PI / 2], icon: '🌸', ambience: 'garden' },
  { id: 'park', name: '生日游乐园', en: 'Amusement Park', x: 132, z: 6, r: 55, spawn: [92, 0, Math.PI / 2], icon: '🎡', ambience: 'park' },
  { id: 'hall', name: '星光宴会厅', en: 'Banquet Hall', x: 0, z: -128, r: 34, spawn: [0, -96, 0], icon: '🏛️', ambience: 'hall' },
  { id: 'gallery', name: '回忆画廊', en: 'Memory Gallery', x: -100, z: -92, r: 30, spawn: [-78, -70, -Math.PI * 0.75], icon: '🖼️', ambience: 'calm' },
  { id: 'gifts', name: '魔法礼物亭', en: 'Gift Pavilion', x: 100, z: -92, r: 28, spawn: [80, -72, Math.PI * 0.75], icon: '🎁', ambience: 'calm' },
  { id: 'sanctuary', name: '星愿圣所', en: 'Wish Sanctuary', x: -104, z: 100, r: 34, spawn: [-78, 76, -Math.PI * 0.25], icon: '🏮', ambience: 'water' },
  { id: 'hill', name: '星语之丘', en: 'Starlight Hill', x: 106, z: 104, r: 36, spawn: [80, 80, Math.PI * 0.25], icon: '⛰️', ambience: 'garden' },
  { id: 'lake', name: '月光湖', en: 'Moonlight Lake', x: -212, z: 118, r: 66, spawn: [-150, 92, Math.PI / 2 + 0.35], icon: '🌙', ambience: 'water' },
  { id: 'concert', name: '音乐盛典', en: 'Concert Festival', x: 0, z: -262, r: 58, spawn: [0, -230, 0], icon: '🎤', ambience: 'concert' },
  { id: 'terrace', name: '烟花观景台', en: 'Fireworks Terrace', x: 160, z: -162, r: 26, spawn: [150, -150, 2.0], icon: '🎆', ambience: 'calm' },
  { id: 'thrill', name: '星光过山车', en: 'Starlight Coaster', x: 252, z: -58, r: 44, spawn: [224, -26, -Math.PI / 2], icon: '🎢', ambience: 'park' },
  { id: 'celestial', name: '天空之城', en: 'Celestial Isle', x: 214, z: 214, r: 30, spawn: [206, 206, Math.PI * 0.75], y: 62, icon: '🪐', ambience: 'secret' },
  { id: 'secret', name: '星辰秘境', en: 'Secret Starlit Realm', x: 0, z: -300, r: 30, spawn: [0, -285, 0], y: 120, icon: '✨', ambience: 'secret', hidden: true },
];
export const zoneById = id => ZONES.find(z => z.id === id);
// Local stops have tickets of their own. They do not alter discovery progress.
const STOPS = [
  ...[-52,52].map(x=>['waltz','天鹅旋舞宫','Swan Waltz','🦢',x,96,17,'party']),
  ...[[-61,130],[61,130],[-108,-55],[108,-55]].map(([x,z])=>['glasshouse','星蝶花宫','Glass Garden','🦋',x,z,17,'garden']),
  ...[-63,63].map(x=>['wishes','星愿神树','Wishing Tree','🌳',x,-88,13,'garden']),
  ['market','生日集市','Birthday Market','💌',80,-32,22,'party'],
  ['moon','月牙花园','Moon Garden','🌙',-41,152,18,'garden'],
  ['rug','星空野餐','Starlight Picnic','🍰',-29,102,11,'garden'],
  ['rug','星空野餐','Starlight Picnic','🍰',29,102,11,'garden'],
  ['jump','星光蹦床','Star Trampoline','🌟',53,31,8,'park'],
  ['fair','草坪派对','Garden Party','🎈',-20,73,23,'party'],
  ['fair','草坪派对','Garden Party','🎈',20,73,23,'party']
].map(([id,name,en,icon,x,z,r,ambience])=>({id,name,en,icon,x,z,r,ambience,stop:true}));
export function zoneAt(x, z, y = 0) {
  if (y > 100) return zoneById('secret');
  for(const t of STOPS)if((t.x-x)**2+(t.z-z)**2<t.r**2)return t;
  let best = null, bd = 1e9;
  for (const Z of ZONES) {
    if (Z.hidden) continue;
    const d = Math.hypot(x - Z.x, z - Z.z) / Z.r;
    if (d < 1 && d < bd) { bd = d; best = Z; }
  }
  return best;
}
export const PATHS = [
  [[0, 160], [0, 48], 8], [[-52, 0], [-100, 2], 6], [[52, 0], [100, 2], 6], [[0, -52], [0, -108], 7],
  [[-36, -36], [-84, -78], 5], [[36, -36], [84, -78], 5], [[-36, 36], [-82, 82], 5], [[36, 36], [86, 86], 5],
  // outer festival districts (Phase 3)
  [[0, -162], [0, -224], 9], [[-104, -104], [-150, -150], 5], [[104, -104], [150, -152], 5], [[-124, 92], [-156, 94], 5],
  [[0, 160], [0, 204], 8], [[150, -24], [214, -26], 6], [[128, 128], [160, 160], 5], [[-178, 6], [-214, 6], 6],
];
// --------------------------------------------------------------------------------- water bodies
export const LAKE = { x: -212, z: 118, r: 54, level: 0.1 };
export const CANAL = { a: [-127, 109], b: [-160, 114], w: 3.6 };
export function lakeR(a) { return LAKE.r + 7 * Math.sin(2 * a + 1) + 5 * Math.sin(3 * a + 2) + 2.5 * Math.sin(5 * a + 0.5); }
/** Signed distance (m) to the lake + canal shoreline: negative = in the water. */
export function waterSdf(x, z) {
  let d = 1e9;
  const dx = x - LAKE.x, dz = z - LAKE.z;
  if (Math.abs(dx) < 90 && Math.abs(dz) < 90) d = Math.hypot(dx, dz) - lakeR(Math.atan2(dz, dx));
  const ax = CANAL.b[0] - CANAL.a[0], az = CANAL.b[1] - CANAL.a[1], L2 = ax * ax + az * az;
  const t = Math.max(0, Math.min(1, ((x - CANAL.a[0]) * ax + (z - CANAL.a[1]) * az) / L2));
  d = Math.min(d, Math.hypot(x - CANAL.a[0] - ax * t, z - CANAL.a[1] - az * t) - CANAL.w);
  return d;
}
export const WORLD_R = 330;
// Sightseeing railway: a closed loop through every outer district (bridge over the moonlight lake)
// the line bows out over the middle of the moonlight lake (a long bridge) instead of grazing the pier
export const railR = a => { const d = Math.atan2(Math.sin(a - 2.62), Math.cos(a - 2.62)); return 212 + 9 * Math.sin(2 * a + 0.6) + 15 * Math.exp(-((d / 0.13) ** 2)); };
export function hillHeight(x, z) {
  const d = Math.hypot(x - 112, z - 110);
  let h = d < 40 ? 8.5 * (0.5 + 0.5 * Math.cos(Math.PI * d / 40)) : 0;
  const r = Math.hypot(x, z);
  if (r > WORLD_R + 8) h += (r - WORLD_R - 8) * 0.35;
  // Low hills behind the rail line. Ease back to grade at the tracks, the
  // festival stage and the shoreline. Keep the grass vertex shader in sync.
  if (r>234 && r<338) {
    const ease=d=>{const u=Math.min(1,Math.max(0,d));return u*u*(3-2*u);};
    const edge=ease((Math.hypot(x,z+262)-54)/36)*ease((Math.hypot(x+212,z-118)-90)/37);
    const hills=6+3*Math.sin(x*.046+z*.029)+2.7*Math.cos(z*.055-x*.023);
    h+=edge*hills*Math.sin(Math.PI*(r-234)/104)**2;
  }
  // lake & canal basin: a low bank lip at the shore, then shelving down to ~3.4 m
  if (x < -110 && z > 40 && z < 190) {
    const s = waterSdf(x, z);
    if (s < 2.5) h += s > 0 ? 0.25 * (1 - s / 2.5) : 0.25 - Math.min(3.4, -s * 0.45);
  }
  return h;
}
