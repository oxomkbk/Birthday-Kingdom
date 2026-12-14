// Resolution-independent ground: every stone, grout line, gold inlay, embedded light and flower speck is
// evaluated per pixel in world space (analytic anti-aliasing via screen derivatives), so the ground stays
// razor sharp at any distance or DPR — no stretched textures. Plus a GPU grass field that follows the camera.
import * as THREE from 'three';
import { PATHS } from './zones.js';
import { windUniform } from './props.js';
import { canvasTexture, mulberry32 } from '../utils/util.js';

// zone pads: x, z, radius, kind (0 stone plaza, 1 warm park stone, 2 exclusion only)
// kind 3 = dark wet granite (concert plaza: mirrors the stage lights)
export const PADS = [
  [0, 128, 15, 0], [-100, -92, 20, 0], [100, -92, 17, 0], [132, 6, 30, 1], [0, -128, 25, 0], [-104, 100, 9, 2], [-128, 6, 9, 0], [0, 172, 9, 0],
  [0, -250, 34, 3], [160, -162, 14, 0], [162, 162, 8, 0], [-160, 93, 9, 0],
];
const NSEG = 16, NPAD = 12;

export const GLSL_COMMON = /* glsl */`
uniform vec4 uSeg[16]; uniform float uSegW[16]; uniform vec4 uPad[12];
float g_hash(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*0.1031); p3 += dot(p3, p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
vec2 g_hash2(vec2 p){ return vec2(g_hash(p), g_hash(p+17.31)); }
float g_noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(g_hash(i), g_hash(i+vec2(1,0)), f.x), mix(g_hash(i+vec2(0,1)), g_hash(i+vec2(1,1)), f.x), f.y); }
float g_fbm(vec2 p){ float s=0.0, a=0.5; for(int i=0;i<4;i++){ s+=a*g_noise(p); p=p*2.07+vec2(3.1,1.7); a*=0.5; } return s; }
// returns (signed distance to walkway edge, along, across, kind). Two-phase: cheap distance search,
// then trig/projection only for the winning feature (this function runs for every ground pixel).
vec4 g_path(vec2 p){
  float bd = 1e5; int bi = 0; int bk = 0;
  for(int i=0;i<16;i++){
    vec2 a = uSeg[i].xy, ba = uSeg[i].zw - a, pa = p - a;
    float h = clamp(dot(pa,ba)/dot(ba,ba), 0.0, 1.0); float d = length(pa - ba*h) - uSegW[i]*0.5;
    if(d < bd){ bd = d; bi = i; }
  }
  float r = length(p); float dr = abs(r-52.5)-4.6;
  if(dr < bd){ bd = dr; bk = 1; }
  for(int i=0;i<12;i++){ vec4 pd = uPad[i]; if(abs(pd.w-2.0) < 0.5) continue; float d = length(p-pd.xy)-pd.z; if(d < bd){ bd = d; bk = 2; bi = i; } }
  if(bd > 4.0) return vec4(bd, 0.0, 0.0, -1.0);
  if(bk == 1) return vec4(bd, atan(p.y,p.x)*r, r-52.5, 10.0);
  if(bk == 2){ vec4 pd = uPad[bi]; vec2 q = p-pd.xy; float rr = length(q); return vec4(bd, atan(q.y,q.x)*rr, rr, 20.0+pd.w); }
  vec2 a = uSeg[bi].xy, ba = uSeg[bi].zw - a; vec2 dir = normalize(ba); vec2 pa = p - a;
  return vec4(bd, dot(pa,dir), dot(pa, vec2(-dir.y, dir.x)), float(bi));
}
// lake + canal shoreline (mirrors waterSdf() in zones.js): negative = under water
float g_water(vec2 p){
  vec2 d = p - vec2(-212.0,118.0); float a = atan(d.y,d.x);
  float R = 54.0 + 7.0*sin(2.0*a+1.0) + 5.0*sin(3.0*a+2.0) + 2.5*sin(5.0*a+0.5);
  float s = length(d) - R;
  vec2 A = vec2(-127.0,109.0), B = vec2(-160.0,114.0); vec2 ba = B-A; float t = clamp(dot(p-A,ba)/dot(ba,ba),0.0,1.0);
  return min(s, length(p-A-ba*t) - 3.6);
}
`;

function pathUniforms() {
  const seg = [], w = [];
  for (let i = 0; i < NSEG; i++) { const P = PATHS[i]; seg.push(new THREE.Vector4(P[0][0], P[0][1], P[1][0], P[1][1])); w.push(P[2] + 1.5); }
  return { uSeg: { value: seg }, uSegW: { value: w }, uPad: { value: PADS.map(p => new THREE.Vector4(...p)) } };
}

const BUMP = /* glsl */`
vec3 g_bump(vec3 pos, vec3 n, float h){ vec3 dpx = dFdx(pos), dpy = dFdy(pos); float dhx = dFdx(h), dhy = dFdy(h);
  vec3 r1 = cross(dpy, n), r2 = cross(n, dpx); float det = dot(dpx, r1); vec3 grad = sign(det)*(dhx*r1 + dhy*r2);
  return normalize(abs(det)*n - grad); }
`;

/** Hook a standard/physical material so its colour, roughness, metalness, bump and emissive come from `body`. */
function hook(mat, uniforms, body, key) {
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix*vec4(transformed,1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;\n' + GLSL_COMMON + BUMP + (uniforms.uTime ? 'uniform float uTime;\n' : '') + (uniforms.uAve ? 'uniform float uAve; uniform sampler2D turf;\n' : ''))
      .replace('#include <map_fragment>', `float gRough = 0.8, gMetal = 0.0, gH = 0.0; vec3 gEmit = vec3(0.0);\n${body}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;')
      .replace('varying vec3 vWP;', 'varying vec3 vWP; uniform sampler2D festivalMap; uniform float festivalPower;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gMetal;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = g_bump(-vViewPosition, normal, gH);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        vec2 lightUV = vWP.xz/384. + .5;
        vec4 lightSample = texture2D(festivalMap,lightUV);
        vec3 spill = lightSample.rgb * lightSample.a * festivalPower;
        diffuseColor.rgb *= .18+.82*lightSample.a;
        spill *= 1.-smoothstep(.485,.5,max(abs(lightUV.x-.5),abs(lightUV.y-.5)));
        totalEmissiveRadiance += gEmit + spill*(.075+.74*diffuseColor.rgb);
      `);
  };
  mat.customProgramCacheKey = () => key;
  return mat;
}

// ----------------------------------------------------------------------------------- landscape ground
// A tile of bent blades fills the spaces visible between tufts at grazing angles.
// Wrap the brush strokes themselves so the tile edges do not appear in the lawn.
function meadow(){
  const random=mulberry32(143849);
  return canvasTexture(512,512,(g,w,h)=>{
    g.fillStyle='#36583a';g.fillRect(0,0,w,h);
    const colors=['#50865a','#256252','#446c43','#3f714f','#699754','#91aa57','#244b36'];
    for(let i=0;i<18560;i++){
      const x=random()*w,y=random()*h,a=random()*6.283;
      const dx=Math.cos(a),dy=Math.sin(a),length=9+random()*18;
      const tint=colors[Math.floor(random()*colors.length)];
      const draw=(X,Y)=>{
        g.fillStyle=tint;g.beginPath();g.moveTo(X,Y);
        g.quadraticCurveTo(X+dx*7+dy*2,Y+dy*7-dx*2,X+dx*length,Y+dy*length);
        g.quadraticCurveTo(X+dx*7-dy*2,Y+dy*7+dx*2,X,Y);g.fill();
      };
      draw(x,y);
      if(x<27||x>w-27)draw(x+(x<27?w:-w),y);
      if(y<27||y>h-27)draw(x,y+(y<27?h:-h));
    }
  },{aniso:4,repeat:[1,1]});
}
export function groundMaterial(lights) {
  const u = { ...lights, ...pathUniforms(), turf:{value:meadow()}, uTime: { value: 0 }, uAve: { value: 1 } };
  const body = /* glsl */`
    vec2 P = vWP.xz;
    float px = length(fwidth(P));                     // metres per pixel -> analytic AA + detail fade
    vec4 pf = g_path(P);
    float aa = max(fwidth(pf.x), 0.002);
    float inPath = 1.0 - smoothstep(-aa, aa, pf.x);
    // ---------- grass (skipped where fully paved)
    vec3 grass = vec3(0.0); float n3 = 0.5, fl = 0.0, turfRelief=0.;
    if (inPath < 0.999) {
    float n1 = g_fbm(P*0.045), n2 = g_fbm(P*0.37+7.0); n3 = g_noise(P*2.7);
    grass = mix(vec3(0.040,0.115,0.065), vec3(0.105,0.235,0.115), smoothstep(0.25,0.75,n1));
    grass = mix(grass, vec3(0.13,0.17,0.09), smoothstep(0.62,0.85,n2)*0.45);
    grass *= .65 + .64*n2;
    float fibre=g_noise(P*vec2(49.,16.)+n3*4.);
    grass*=mix(1.,.52+.97*fibre,1.-smoothstep(.018,.085,px));
    grass=mix(grass,vec3(.024,.175,.146)*(.7+n3*.66),.42*smoothstep(.26,.76,n2));
    // A grazing view can cover a long strip of ground vertically, but only
    // centimetres across. Retain the horizontal detail beyond the last tufts.
    float span = min(length(dFdx(P)),length(dFdy(P)));
    vec3 moss=texture2D(turf,P*.314).rgb;
    vec3 sward=texture2D(turf,mat2(.061,.047,-.047,.061)*P+.037*n2).rgb;
    float clumps=g_noise(P*1.33+1.45*n2);
    grass=mix(grass,moss*vec3(.76,.79,.85)*(.68+.54*n2),.74*(1.-smoothstep(.025,.13,span)));
    turfRelief=(sward.g-.13)*.068 + (moss.g-.13)*.021;
    float grain=clamp(.38+3.7*sward.g+.83*(clumps-.5)+.81*(n3-.5),.37,1.62);
    grass*=mix(vec3(1.),vec3(.92,.96,.91)*grain,1.-smoothstep(.055,.29,span));
    float edgeW = smoothstep(0.0, 1.6, pf.x);
    grass = mix(vec3(0.05,0.045,0.04), grass, 0.4+0.6*edgeW);   // soil border along walkways
    vec2 fc = floor(P*2.3); vec2 fo = g_hash2(fc); float fh = g_hash(fc+3.7);
    float fd = length(fract(P*2.3) - (0.2+fo*0.6)) / 2.3;
    fl = (1.0 - smoothstep(0.035, 0.035+px*1.5, fd)) * step(0.86, fh) * clamp(1.0 - px*14.0, 0.0, 1.0) * edgeW;
    vec3 fcol = fh > 0.95 ? vec3(1.0,0.86,0.92) : (fh > 0.905 ? vec3(0.95,0.55,0.72) : vec3(0.75,0.68,1.0));
    grass = mix(grass, fcol*0.75, fl);
    }
    vec3 stone = vec3(0.0); float gold = 0.0, curb = 0.0, gd = 1.0, grout = 0.0; vec3 emit = vec3(0.0); float kind = pf.w;
    if (inPath > 0.001) {
    // ---------- stone pavers in the walkway's own coordinates (running bond / concentric for plazas)
    vec2 sz = kind > 19.0 ? vec2(0.95, 0.48) : vec2(0.82, 0.41);
    vec2 cell = pf.yz / sz; cell.x += step(1.0, mod(floor(cell.y), 2.0)) * 0.5;
    vec2 ci = floor(cell), cf = fract(cell);
    gd = min(min(cf.x, 1.0-cf.x)*sz.x, min(cf.y, 1.0-cf.y)*sz.y);
    float gw = max(fwidth(gd), 0.0005);
    grout = 1.0 - smoothstep(0.010, 0.010 + gw*1.5, gd);
    float ph = g_hash(ci + kind*7.13);
    stone = kind == 21.0 ? mix(vec3(0.70,0.55,0.50), vec3(0.82,0.68,0.60), ph) : mix(vec3(0.74,0.69,0.62), vec3(0.88,0.83,0.75), ph);
    if (kind == 23.0) stone = mix(vec3(0.10,0.095,0.12), vec3(0.17,0.16,0.20), ph);
    // Aggregate and hairline inclusions sit below the polished surface.
    float grit=g_noise(P*29.3);
    float inclusion=1.-smoothstep(.016,.076,abs(g_noise(P*4.+grit*.094)-.32));
    stone *= .68+.26*g_noise(P*5.0+ph*20.0)+.18*grit-.085*inclusion;
    stone=mix(stone,stone*vec3(.47,.59,.86),.41*smoothstep(.61,.96,ph));
    stone = mix(stone, vec3(0.16,0.14,0.15), grout*0.85);
    float dIn = -pf.x;
    curb = 1.0 - smoothstep(0.30, 0.30+aa, dIn);
    float inlay = smoothstep(0.40-aa, 0.40, dIn) * (1.0 - smoothstep(0.52, 0.52+aa, dIn));
    stone = mix(stone, vec3(0.52,0.47,0.44)*(0.9+0.2*n3), curb);
    gold = inlay;
    // ---------- the golden avenue to the cake: diamond inlays + embedded path lights
    if (kind == 0.0) {
      float v = pf.z, uu = pf.y;
      float dm = abs(fract(uu/3.2) - 0.5)*3.2*0.55 + abs(v);
      float dmw = fwidth(dm);
      gold = max(gold, (1.0 - smoothstep(0.05, 0.05+dmw, abs(dm - 0.75))) );
      gold = max(gold, (1.0 - smoothstep(0.03, 0.03+dmw, abs(dm - 0.45))) * 0.8);
      vec2 lp = vec2(fract(uu/4.0)*4.0 - 2.0, abs(v) - (uSegW[0]*0.5 - 0.75));
      float ld = length(lp);
      float on = smoothstep(uu - 3.0, uu, uAve * 118.0);   // ceremony: lights run from the gate to the cake
      emit += vec3(1.0,0.72,0.42) * 5.0 * (1.0 - smoothstep(0.10, 0.10 + px, ld)) * on;
      emit += vec3(1.0,0.62,0.38) * 0.10 * exp(-ld*ld*3.0) * on;
    } else if (kind == 10.0) {
      float v = pf.z;
      gold = max(gold, 1.0 - smoothstep(0.04, 0.04+fwidth(v), abs(v)));
      float la = fract(pf.y/5.0)*5.0 - 2.5; float ld = length(vec2(la, abs(v) - 3.2));
      emit += vec3(1.0,0.75,0.5) * 4.0 * (1.0 - smoothstep(0.09, 0.09+px, ld));
    } else if (kind > 19.0) {
      float rr = pf.z;
      // Brass seams and a compass rose in place of solid metal discs.
      float theta=pf.y/max(rr,.001);
      float ring=abs(fract(rr/3.)-.5)*3.;
      float star=abs(rr-7.2-3.33*pow(abs(cos(theta*6.)),8.));
      gold=max(gold,1.-smoothstep(.044,.044+px,min(ring,star)));
      float motif=cos(theta*24.)*.5+.5;
      stone=mix(stone,vec3(.24,.155,.255),.47*smoothstep(.06,.92,motif));
      stone=mix(stone,vec3(.76,.27,.37),.41*(1.-smoothstep(.1,2.4,star)));
      float led=length(vec2(ring,(fract(theta*18./3.14159265+.5)-.5)*rr*.17453));
      emit+=vec3(1.,.62,.23)*(1.-smoothstep(.046,.064+px,led))*2.1;
    } else if (kind>=0.0) {
      float la = fract(pf.y/6.0)*6.0 - 3.0; float ld = length(vec2(la, abs(pf.z) - (uSegW[int(kind)]*0.5 - 0.6)));
      emit += vec3(1.0,0.78,0.55) * 3.0 * (1.0 - smoothstep(0.08, 0.08+px, ld));
    }
    }
    gold *= inPath;
    vec3 col = mix(grass, stone, inPath);
    if(kind==23.0)col=mix(col,stone*vec3(.23,.23,.43),inPath);
    col = mix(col, vec3(0.95,0.72,0.38), gold);
    diffuseColor.rgb = col;
    gRough = mix(.84+.11*n3, mix(0.48, 0.165, g_noise(P*0.8)), inPath);
    if (kind == 23.0) gRough = mix(gRough, mix(0.06, 0.2, g_noise(P*0.6)) + grout*0.3, inPath);   // wet granite
    gRough = mix(gRough, 0.26, gold);
    gMetal = gold;
    float bevel = smoothstep(0.0, 0.06, gd);
    gH = inPath * (bevel*0.006 - curb*0.004) + (1.0-inPath)*(n3*0.027 + fl*0.01+turfRelief);
    gH *= clamp(1.0 - px*8.0, 0.0, 1.0);
    gEmit = emit * inPath + (1.-inPath)*grass*vec3(.18,.19,.07);
    // Clear varnish at the promenade edge picks up the strings of path lights.
    if(inPath>.001){
      vec3 toEye=normalize(cameraPosition-vWP);
      vec2 q=P-toEye.xz*4.45/max(.065,toEye.y);
      float rail=length(vec2(abs(q.x)-5.2,mod(q.y+4.,8.)-4.));
      float edge=length(vec2(length(q)-50.,(fract(atan(q.x,q.y)*3.8197)-.5)*12.96));
      float wet=mix(.33,1.13,g_noise(P*1.32));
      float reflection=min(edge,rail+max(0.,max(54.-q.y,q.y-116.)))*wet;
      gEmit+=vec3(1.,.423,.127)*festivalPower*inPath*(1.-grout*.88)*
         (.53*exp(-reflection*reflection)+.31*exp(-reflection*reflection*7.))*(1.-smoothstep(.12,.78,toEye.y));
    }
    // ---------- lake shore: wet sand band, then a pebbled bed that shows through the shallows
    if (P.x < -110.0 && P.y > 40.0 && P.y < 190.0) {
      float ws = g_water(P);
      if (ws < 3.5) {
        vec2 pc = floor(P*3.1); vec2 pf2 = fract(P*3.1) - 0.5 - (g_hash2(pc)-0.5)*0.5; float peb = 1.0 - smoothstep(0.22, 0.32, length(pf2));
        vec3 sand = mix(vec3(0.30,0.25,0.19), vec3(0.42,0.36,0.27), g_noise(P*1.7));
        vec3 bed = mix(vec3(0.07,0.065,0.055), vec3(0.20,0.18,0.15)*(0.7+0.6*g_hash(pc)), peb);
        float wet = 1.0 - smoothstep(0.0, 3.5, ws);
        vec3 shore = mix(sand, sand*0.55, smoothstep(1.6, 0.0, ws));
        shore = mix(shore, bed, smoothstep(0.2, -0.6, ws));
        diffuseColor.rgb = mix(diffuseColor.rgb, shore, wet * (1.0 - inPath));
        gRough = mix(gRough, mix(0.9, 0.18, smoothstep(2.0, 0.0, ws)), wet * (1.0 - inPath));
        gH += peb * 0.01 * step(ws, 0.5);
      }
    }
  `;
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
  return { mat: hook(mat, u, body, 'ground-v5'), uniforms: u };
}

// ----------------------------------------------------------------------------------- plaza marble floor
export function plazaFloorMaterial(lights) {
  const u = { ...lights, ...pathUniforms() };
  const body = /* glsl */`
    vec2 P = vWP.xz; float r = length(P); float a = atan(P.y, P.x);
    float px = length(fwidth(P));
    // marble: large slabs, warm veins
    vec2 tile = P / 2.4; vec2 ti = floor(tile), tf = fract(tile);
    float td = min(min(tf.x,1.0-tf.x), min(tf.y,1.0-tf.y))*2.4; float tw = max(fwidth(td), 0.0004);
    float seam = 1.0 - smoothstep(0.006, 0.006+tw*1.5, td);
    float th = g_hash(ti);
    vec2 q = P*0.32 + th*13.0;
    float v1 = g_fbm(q*1.3); float vein = abs(sin((q.x*1.4 + q.y*0.7 + v1*5.0)));
    float veins = pow(1.0-vein, 22.0)*0.55 + pow(1.0-vein, 5.0)*0.08;
    vec3 marble = mix(vec3(0.93,0.90,0.88), vec3(0.97,0.93,0.92), th) * (0.96 + 0.06*g_fbm(P*1.7));
    marble -= veins * vec3(0.30,0.32,0.26) * clamp(1.0 - px*3.0, 0.3, 1.0);
    // rose-marble sectors outside the pedestal
    float sector = step(0.5, fract(a/6.28318*24.0));
    marble = mix(marble, marble*vec3(1.0,0.86,0.89), sector * smoothstep(23.5,24.0,r) * (1.0-smoothstep(46.5,47.0,r)) * 0.8);
    // midnight-blue band
    float band = smoothstep(23.6, 23.6+px, r) * (1.0 - smoothstep(29.8, 29.8+px, r));
    marble = mix(marble, vec3(0.10,0.11,0.24) + veins*0.15, band);
    marble = mix(marble, marble*0.55, seam*(1.0-band));
    // gold: concentric rings, 16-point compass rays, starlets
    float gold = 0.0;
    float rings[6]; rings[0]=47.6; rings[1]=46.3; rings[2]=30.0; rings[3]=23.6; rings[4]=36.0; rings[5]=41.5;
    for (int i=0;i<6;i++){ float w = (i<2||i==2||i==3) ? 0.16 : 0.06; gold = max(gold, 1.0 - smoothstep(w, w+px, abs(r-rings[i]))); }
    float sa = a*16.0/6.28318; float si = floor(sa+0.5); float da = abs(sa-si)*6.28318/16.0*r;
    float longRay = mod(si,2.0) < 0.5 ? 1.0 : 0.0;
    float rayLen = mix(40.0, 46.0, longRay);
    float rayW = mix(0.55, 1.0, longRay) * clamp(1.0 - (r-30.0)/(rayLen-30.0), 0.0, 1.0) * step(30.0, r);
    gold = max(gold, 1.0 - smoothstep(rayW*0.5, rayW*0.5+px, da));
    float s48 = a*48.0/6.28318; float sd = length(vec2((s48-floor(s48+0.5))*6.28318/48.0*26.7, r-26.7));
    float star = 1.0 - smoothstep(0.18, 0.18+px, sd);
    vec3 emit = vec3(0.65,0.72,1.0)*3.0*star;
    // embedded floor lights around the outer ring
    float s90 = a*90.0/6.28318; float ld = length(vec2((s90-floor(s90+0.5))*6.28318/90.0*44.0, r-44.0));
    emit += vec3(1.0,0.76,0.5)*4.0*(1.0-smoothstep(0.09, 0.09+px, ld));
    diffuseColor.rgb = mix(marble, vec3(0.96,0.74,0.40), gold);
    gRough = mix(mix(0.09, 0.16, g_noise(P*0.5)), 0.24, gold);
    gRough = mix(gRough, 0.5, seam);
    gMetal = gold;
    gH = (gold*0.003 - seam*0.003) * clamp(1.0 - px*8.0, 0.0, 1.0);
    // Reflected bulbs on polished stone. Trace the view ray to the ring of lamp globes.
    vec3 ray = normalize(vWP - cameraPosition);
    vec2 mirror = P + ray.xz * (4.65 / max(.02,-ray.y));
    float angle = atan(mirror.y,mirror.x)*24./6.283185;
    vec2 delta = vec2((fract(angle)-.5)*13.09,length(mirror)-50.);
    delta /= 1.+min(4.,.05*length(vWP-cameraPosition));
    float streak = exp(-dot(delta,delta)*.68) + .44*exp(-dot(delta,delta)*9.);
    gEmit = emit + vec3(1.,.42,.085)*festivalPower*streak*1.7*(1.-seam*.8);
  `;
  const mat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, clearcoat: 0.8, clearcoatRoughness: 0.06, envMapIntensity: 1.2 });
  return hook(mat, u, body, 'plaza-floor-v3');
}

// ----------------------------------------------------------------------------------- GPU grass field
/** Recycle a grid of patches outside the fade radius. All patches share the same geometry and
 *  material. Frustum culling now skips the expensive path/shore tests for off-screen grass. */
// Grass roots share a static exclusion mask. Projecting all 28 paths and pads
// for every vertex of every tuft was the most expensive part of this shader.
function lawnMask() {
  const sheet=document.createElement('canvas');
  sheet.width=sheet.height=2048;
  const g=sheet.getContext('2d');
  g.fillStyle='white';g.fillRect(0,0,2048,2048);
  g.translate(1024,1024);g.scale(3,3);
  g.lineCap='round';
  for(const [pad,value] of [[.83,208],[.66,139],[.47,39],[.31,0]]){
    g.strokeStyle=g.fillStyle='rgb('+[value,value,value]+')';
    for(const [a,b,w] of PATHS){
      g.lineWidth=w+1.5+2*pad;g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke();
    }
    for(const [x,z] of [[-9.42,97],[-72,42],[76,47],[15,-91]]){
      g.beginPath();g.arc(x,z,1.26+.64*pad,0,Math.PI*2);g.fill();
    }
    for(const x of [-53,53]){
      g.beginPath();g.arc(x,-117,7.75+.49*pad,0,Math.PI*2);g.fill();
    }
    for(const [x,z,r,k] of PADS)if(k!==2){
      g.beginPath();g.arc(x,z,r+pad,0,Math.PI*2);g.fill();
    }
  }
  const tex=new THREE.CanvasTexture(sheet);
  tex.generateMipmaps=false;tex.minFilter=THREE.LinearFilter;tex.flipY=false;
  return {value:tex};
}
// Close blades have their own tapered, curved silhouette and normals. The
// root phase is tied to the world cell and stays still as the grid recentres.
function grassBlades(){
  const g=new THREE.InstancedBufferGeometry(),p=[],uv=[],norm=[],idx=[];
  for(let i=0;i<5;i++){
    const a=i*2.4,h=.71+.27*Math.cos(7*i+.24),sn=Math.sin(a),cs=Math.cos(a);
    const start=p.length/3;
    for(let j=0;j<5;j++){
      const t=j<2?0:j<4?.61:1;
      const w=(j%2?1:-1)*(.021-.013*t)*(j===4?0:1);
      const d=.036+(.133+.041*Math.cos(i*1.9))*t*t;
      p.push(cs*d+sn*w,t*h,sn*d-cs*w);
      norm.push(cs*(.64-.37*t),.74+.23*t,sn*(.64-.37*t));uv.push(j===4?.5:j%2?1:0,t);
    }
    for(const k of [0,1,2,2,1,3,2,3,4])idx.push(start+k);
  }
  g.setIndex(idx);
  for(const [key,values,n] of [['position',p,3],['normal',norm,3],['uv',uv,2]])
    g.setAttribute(key,new THREE.Float32BufferAttribute(values,n));
  return g;
}
export class GrassField {
  constructor(ctx, { count = 40000, size = 60 } = {}) {
    this.ctx = ctx; this.size = size; this.max = count;
    const blade = new THREE.BufferGeometry();
    // Two crossed fans replace five isolated spikes. Store the blade coverage
    // and the shading along each curved leaf in a mipmapped texture.
    const blades=canvasTexture(512,256,g=>{
      const r=mulberry32(1098);
      for(let i=0;i<190;i++){
        const x=11+r()*490, y=63+r()*167-31*Math.sin(x*.00614);
        const bend=r()*89-44,wind=.2+Math.sin(i)*.26;
        const v=159+r()*87;
        const grad=g.createLinearGradient(x,256,x+bend,y);
        grad.addColorStop(0,'#a6a6a6');grad.addColorStop(.7,'rgb('+[v,v,v]+')');grad.addColorStop(1,'#ffffff');
        // Separate the roots into clusters to break up the base of each fan.
        g.fillStyle=grad;g.beginPath();g.moveTo(x-3,258);
        g.quadraticCurveTo(x+wind*bend,y+27,x+bend,y);
        g.quadraticCurveTo(x+wind*bend+5,y+33,x+3,258);g.fill();
      }
    },{aniso:2});
    const pos=[],uvs=[],idx=[];
    for(let i=0;i<2;i++){
      const n=pos.length/3;
      for(let j=0;j<=2;j++)for(const s of [-1,1]){
        const t=j*.5,w=s*.435;
        pos.push(i?w:.08*t*t,t,i?-.04*t*t:w);
        uvs.push(s*.5+.5,t);
      }
      for(let j=0;j<2;j++){
        const a=n+j*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);
      }
    }
    blade.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    blade.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    blade.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((v, i) => (i % 3 === 1 ? 1 : 0)), 3));
    blade.setIndex(idx);
    const geo = new THREE.InstancedBufferGeometry().copy(blade);
    this.patchSize = size / 6;
    this.max = Math.ceil(count / 36);
    const off = new Float32Array(this.max * 4), rand = mulberry32(718);
    // A low-discrepancy sequence keeps continuous coverage even when the GPU
    // budget changes the number of instances. Jitter the roots to avoid rows.
    for(let i=0;i<this.max;i++){
      off[i*4]=(i*.754877666+rand()*.017)%1;
      off[i*4+1]=(i*.569840296+rand()*.017)%1;
      off[i*4+2]=rand();off[i*4+3]=rand();
    }
    geo.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 4));
    geo.instanceCount = this.max;
    // Include the full hill height and wind excursion in the local bounds.
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 4.5, 0), Math.hypot(this.patchSize * 0.71 + 0.4, 5));
    // An extra layer of short, narrow blades only in the nine patches nearest
    // the viewer. Fade the layer out before the next patch changes detail.
    const fill=new Float32Array(this.max*4*3);
    fill.set(off);
    for(let i=off.length;i<fill.length;i+=4){
      fill[i]=rand();fill[i+1]=rand();fill[i+2]=rand()+1;fill[i+3]=rand();
    }
    this.inner=grassBlades();
    this.inner.boundingSphere=geo.boundingSphere;
    this.inner.setAttribute('aOff',new THREE.InstancedBufferAttribute(fill.subarray(off.length),4));
    this.inner.instanceCount=(fill.length-off.length)/4;
    this.geo = geo;
    this.u = { ...ctx.lighting.uniforms, uLawn:lawnMask(), uCam: { value: new THREE.Vector3() }, uSize: { value: size }, uWind: windUniform };
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide, map:blades,alphaTest:.23,alphaToCoverage:true });
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, this.u);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
        attribute vec4 aOff; uniform sampler2D uLawn; uniform vec3 uCam; uniform float uSize; uniform float uWind; varying float vT; varying vec3 vTint;
        ${GLSL_COMMON}
        float hillH(vec2 p){ float d = length(p - vec2(112.0,110.0)); float h = d < 40.0 ? 8.5*(0.5+0.5*cos(3.14159*d/40.0)) : 0.0; float r = length(p); if (r > 338.0) h += (r-338.0)*0.35;
          if (r>234. && r<338.){
            float edge=smoothstep(54.,90.,length(p+vec2(0.,262.)))*smoothstep(90.,127.,length(p+vec2(212.,-118.)));
            float hills=6.+3.*sin(p.x*.046+p.y*.029)+2.7*cos(p.y*.055-p.x*.023);
            float w=sin(3.14159265*(r-234.)/104.);
            h+=edge*hills*w*w;
          }
          if (p.x < -110.0 && p.y > 40.0 && p.y < 190.0) { float s = g_water(p); if (s < 2.5) h += s > 0.0 ? 0.25*(1.0 - s/2.5) : 0.25 - min(3.4, -s*0.45); } return h; }`)
        .replace('#include <begin_vertex>', `
          vec2 org = modelMatrix[3].xz;
          vec2 local = (fract(aOff.xy + g_hash2(org)) - 0.5) * (uSize / 6.0);
          vec2 wp = org + local;
          float keep = 1.0;
          vec2 lawn = abs(wp-vec2(-16.5,64.));
          vec2 folded=abs(wp);
          float tableDist=min(min(length(folded-vec2(33.5,77.5)),length(folded-vec2(69.,30.5))),
             min(length(folded-vec2(31.,77.5)),min(length(wp-vec2(-33.,119.)),length(wp-vec2(39.,122.)))));
          keep*=smoothstep(4.35,4.88,tableDist);
          keep*=smoothstep(9.44,9.9,length(vec2(folded.x-63.,wp.y+88.)));
          keep*=smoothstep(11.19,11.64,length(vec2(folded.x-52.,wp.y-96.)));
          keep*=smoothstep(0.,.43,max(abs(wp.y+26.)-3.63,max(213.9-wp.x,wp.x-236.1)));
          keep*=smoothstep(14.93,15.48,min(length(vec2(folded.x-61.,wp.y-130.)),length(vec2(folded.x-108.,wp.y+55.))));
          keep *= smoothstep(0.,.3,max(lawn.x-2.55,lawn.y-5.06));
          keep *= smoothstep(0.,.24,max(abs(wp.x)-13.8,min(abs(wp.y-64.),abs(wp.y-83.))-1.33));
          keep *= smoothstep(4.99,5.35,length(wp-vec2(21.,64.)));
          keep *= texture2D(uLawn,wp*(3./2048.)+.5).r;
          float pr = length(wp); keep *= smoothstep(57.0, 58.0, pr);
          keep *= 1.0 - step(abs(wp.x), 29.0)*step(-147.0, wp.y)*step(wp.y, -109.0);      // banquet hall
          keep *= step(1.,max(abs(wp.x-20.)/6.44,abs(wp.y+152.)/6.)); // hidden library
          keep *= smoothstep(22.5, 23.5, length(wp - vec2(-104.0,100.0)));                   // sanctuary pool
          keep *= smoothstep(9.0, 10.0, length(wp - vec2(-134.0,-20.0)));                    // koi pond
          keep *= step(pr, 330.0);
          if (wp.x < -100.0 && wp.y > 40.0 && wp.y < 195.0) keep *= smoothstep(2.6, 3.6, g_water(wp));   // lake & canal
          keep *= 1.0 - step(length(wp - vec2(0.0,-262.0)), 52.0);                            // concert district
          keep *= 1.0 - (1.0 - smoothstep(0.0, 2.2, abs(length(wp) - 212.0 - 9.0*sin(2.0*atan(wp.y,wp.x)+0.6)) - 3.0)); // railway bed
          float edge = length(wp - uCam.xz) / (uSize*0.5);
          float fine=step(1.,aOff.z);
          float variation=fract(aOff.z);
          // Overlap irregular patches of decreasing width. Shortening every
          // tuft at the same radius leaves a dark circle around the camera.
          float horizon=1.-smoothstep(.28+.34*aOff.w,.81+.19*variation,edge);
          keep *= horizon;
          keep*=1.-fine*smoothstep(.20,.33,edge);
          float h=(.105+variation*.134)*(1.+.37*fine)*(.97+.27*sin(wp.x*1.82+sin(wp.y)*1.65)+.19*cos(wp.y*1.27-wp.x*.64))*keep;
          if(length(wp-vec2(82.,-32.))<22. || length(wp-vec2(-41.,152.))<6.5)h*=.34;
          lawn=abs(wp);
          if (length(lawn-vec2(29.,102.))<4.3||length(lawn-vec2(36.,66.))<4.3||
            length(wp-vec2(-84.,36.))<4.3||length(wp-vec2(-80.,-34.))<4.3)h*=.31;
          vec3 transformed = vec3(position.x, position.y*h, position.z) * step(0.02, keep);   // masked tufts vanish completely
          float rot = aOff.w*6.2831; float cr = cos(rot), sr = sin(rot);
          float breadth=mix((.65+.43*variation)*(.3+.7*horizon),.64,fine);
          transformed.xz = mat2(cr, -sr, sr, cr) * transformed.xz * breadth;
          float foot=hillH(wp+transformed.xz);
          float sway = sin(uWind*1.7 + wp.x*0.35 + wp.y*0.27) * 0.5 + sin(uWind*3.1 + wp.x*1.3)*0.18;
          transformed.x += (sway * .14 + (aOff.w-.5)*.46)*position.y*position.y * h * 2.1;
          transformed.z += cos(uWind*1.3 + wp.y*0.4) * 0.06 * position.y*position.y * h * 3.0;
          transformed.xz += local; transformed.y += foot - .018;
          vT = position.y; vTint = vec3(variation, aOff.w, fine);
          vLightUV = wp/384. + .5;
        `);
      sh.vertexShader = 'varying vec2 vLightUV;\n' + sh.vertexShader;
      sh.fragmentShader = 'varying vec2 vLightUV; uniform sampler2D festivalMap; uniform float festivalPower;\n' + sh.fragmentShader;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vT; varying vec3 vTint;')
        .replace('#include <map_fragment>', `vec4 blade=texture2D(map,vMapUv);
          diffuseColor*=mix(blade,vec4(1.),vTint.z);`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec3 root=vec3(.036,.105,.058),tip=mix(vec3(.064,.405,.291),vec3(.413,.66,.157),vTint.x);
          float fold=abs(vMapUv.x-.5)*2.;
          float vein=exp(-17.*fold);
          tip*=1.+vTint.z*(.39*vein-.23*fold+.15*sin(12.*vTint.y));
          float gleam=smoothstep(.48,1.,vT)*max(0.,dot(normalize(cameraPosition.xz-(vLightUV-.5)*384.+vec2(.0001)),vec2(.6,-.8)));
          float bloom = step(.976,vTint.y)*smoothstep(.63,.82,vT);              // ~4% of tufts carry a luminous flower
          vec3 fcol = vTint.x < 0.33 ? vec3(1.0,0.55,0.75) : vTint.x < 0.66 ? vec3(1.0,0.82,0.45) : vec3(0.78,0.62,1.0);
          diffuseColor.rgb *= mix(mix(root,tip,smoothstep(.0,.74,vT)),fcol,bloom);
          vec4 scatter=texture2D(festivalMap,vLightUV);
          diffuseColor.rgb*=.34+.66*scatter.a;
          vec3 gEmit = fcol*bloom*.87 + (.15+gleam*.53+scatter.rgb*festivalPower)*diffuseColor.rgb;`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          totalEmissiveRadiance += gEmit;`);
    };
    mat.customProgramCacheKey = () => 'grass-v10';
    this.mesh = new THREE.Group();
    this.mesh.name = 'grass';
    for (let i = 0; i < 58; i++) {
      const patch = new THREE.Mesh(i<49?geo:this.inner, mat);
      patch.receiveShadow = true;
      patch.matrixAutoUpdate = false;
      this.mesh.add(patch);
    }
    ctx.scene.add(this.mesh);
  }
  setDensity(k) {
    this.geo.instanceCount=Math.ceil(this.max*Math.min(1,.35+k/1.8));
    this.inner.instanceCount=Math.ceil(this.max*Math.min(2,1.51*k));
  }
  update() {
    const c = this.ctx.camera.position, s = this.patchSize;
    this.u.uCam.value.copy(c);
    this.mesh.visible = c.y < 70 && !this.ctx.secrets?.inRealm && Math.hypot(c.x, c.z) > 57 - this.size / 2;
    if (!this.mesh.visible) return;
    const x = Math.round(c.x / s), z = Math.round(c.z / s);
    const close=c.y<17;
    if (x === this.cellX && z === this.cellZ&&this.close===close) return;
    this.close=close;
    this.cellX = x; this.cellZ = z;
    let index = 0, inner = 49;
    for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) {
      const patch = this.mesh.children[index++], px = (x + i) * s, pz = (z + j) * s;
      const r = Math.hypot(px, pz), pad = s * Math.SQRT1_2;
      patch.visible = r + pad > 57 && r - pad < 330;
      if(Math.abs(i)<=1&&Math.abs(j)<=1){
        const near=this.mesh.children[inner++];
        near.visible=patch.visible&&close;
        near.position.set(px,0,pz);near.updateMatrix();
      }
      patch.position.set(px, 0, pz);
      patch.updateMatrix();
    }
  }
}
