// Formas 3D de la landing. Cada <div class="s3d" data-scene="..."> trae un SVG de
// respaldo; si hay WebGL se reemplaza por un canvas. Un solo renderer dibuja todas
// las escenas visibles, para no abrir un contexto WebGL por recurso.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const C = { violet: '#7c3aed', deep: '#4c1d95', lav: '#c4b5fd', soft: '#a78bfa', paper: '#f2f0f6', silver: '#cccccc', gray: '#777777', dark: '#3a3a3a', ink: '#0a0a0a' };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
const TAU = Math.PI * 2;

/* ---------- Formas: funciones de distancia proyectadas desde el centro ----------
   Todas comparten los mismos vértices, así que cambiar de forma es interpolar. */
const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };
const SDF = {
  sphere: (x, y, z) => Math.hypot(x, y, z) - 1,
  cube: (x, y, z) => {
    const qx = Math.abs(x) - 0.6, qy = Math.abs(y) - 0.6, qz = Math.abs(z) - 0.6;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - 0.2;
  },
  half: (x, y, z) => smax(Math.hypot(x, y - 0.42, z) - 1, y - 0.42, 0.16),   // cuenco: cara plana arriba
  puck: (x, y, z) => smax(Math.hypot(x, z) - 1, Math.abs(y) - 0.45, 0.16),
};
const SHAPES = Object.keys(SDF);
function radius(shape, x, y, z) {
  let a = 0, b = 2;
  for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (SDF[shape](x * m, y * m, z * m) < 0) a = m; else b = m; }
  return a;
}
const N = 96;
const OUTLINE = {};
for (const s of SHAPES) OUTLINE[s] = Float32Array.from({ length: N }, (_, i) => radius(s, Math.cos(i / N * TAU), Math.sin(i / N * TAU), 0));

function buildGeometry() {
  const g = new THREE.SphereGeometry(1, 128, 80);
  const p = g.attributes.position, pos = [], nor = [];
  for (const s of SHAPES) {
    if (s === 'sphere') continue;
    const P = new Float32Array(p.count * 3), M = new Float32Array(p.count * 3), f = SDF[s], e = 1e-3;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = radius(s, x, y, z), X = x * r, Y = y * r, Z = z * r;
      const n = [f(X + e, Y, Z) - f(X - e, Y, Z), f(X, Y + e, Z) - f(X, Y - e, Z), f(X, Y, Z + e) - f(X, Y, Z - e)];
      const l = Math.hypot(...n) || 1;
      P.set([X, Y, Z], i * 3); M.set(n.map((v) => v / l), i * 3);
    }
    pos.push(new THREE.BufferAttribute(P, 3)); nor.push(new THREE.BufferAttribute(M, 3));
  }
  g.morphAttributes.position = pos; g.morphAttributes.normal = nor;
  return g;
}

/* ---------- Materiales con textura procedural (sin imágenes ni costuras) ---------- */
const NOISE = `
varying vec3 vP; float mh = 0.0;
float h31(vec3 p){ p = fract(p * vec3(.1031,.1030,.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
vec3 h33(vec3 p){ return vec3(h31(p), h31(p + 17.3), h31(p + 41.7)); }
float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return vn(p)*.5 + vn(p*2.1)*.27 + vn(p*4.3)*.15 + vn(p*8.7)*.08; }
`;
const FINISH = {
  concrete: { p: { roughness: 0.95 }, amp: 0.035, color: `
    float n = fbm(vP*3.); float pit = smoothstep(.70,.78, vn(vP*17.));
    diffuseColor.rgb *= .72 + n*.62; diffuseColor.rgb *= 1. - pit*.45; mh = fbm(vP*14.) - pit*1.4;` },
  terrazzo: { p: { roughness: 0.32, clearcoat: 0.5, clearcoatRoughness: 0.25 }, amp: 0, color: `
    vec3 q = vP*4.6, id = floor(q); float d1 = 9., d2 = 9.; vec3 c = vec3(0.);
    for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) for(int z=-1;z<=1;z++){ vec3 o = id+vec3(x,y,z); float d = length(o + h33(o) - q);
      if(d<d1){ d2=d1; d1=d; c=o; } else if(d<d2) d2=d; }
    float k = h31(c+5.); float chip = smoothstep(.10,.15,d2-d1) * step(.35,k);
    vec3 tint = k<.55 ? vec3(.20,.045,.85) : k<.75 ? vec3(.88,.86,.93) : k<.88 ? vec3(.02) : vec3(.55,.46,.98);
    diffuseColor.rgb = mix(diffuseColor.rgb, tint, chip);` },
  metal: { p: { roughness: 0.34, metalness: 1 }, amp: 0.006, color: `
    float b = vn(vec3(vP.x*3., vP.y*110., vP.z*3.)); diffuseColor.rgb *= .84 + b*.24; mh = b;` },
  lacquer: { p: { roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06 }, amp: 0, color: '' },
  felt: { p: { roughness: 1, sheen: 1, sheenRoughness: 0.45 }, amp: 0.03, color: `
    float w = vn(vP*42.)*.6 + vn(vP*90.)*.4; diffuseColor.rgb *= .74 + w*.5; mh = w;` },
  frost: { p: { roughness: 0.52, transmission: 1, thickness: 1.0, ior: 1.28, clearcoat: 0.3, clearcoatRoughness: 0.45 }, amp: 0.004, color: `
    mh = vn(vP*32.);` },
};
function material(kind, color) {
  const f = FINISH[kind], m = new THREE.MeshPhysicalMaterial({ color, ...f.p });
  if (kind === 'felt') m.sheenColor = new THREE.Color(color).lerp(new THREE.Color('#fff'), 0.4);
  if (kind === 'frost') { m.attenuationColor = new THREE.Color(color); m.attenuationDistance = 2.2; }
  m.onBeforeCompile = (s) => {
    s.vertexShader = 'varying vec3 vP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + NOISE)
      .replace('#include <color_fragment>', '#include <color_fragment>\n{' + f.color + '}');
    if (f.amp) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1);
        normal = normalize(abs(det)*normal - sign(det)*${f.amp.toFixed(4)}*(dFdx(mh)*r1 + dFdy(mh)*r2)); }`);
  };
  m.customProgramCacheKey = () => kind;
  return m;
}

/* ---------- Cuerpo: malla + silueta 2D para resolver el contacto ---------- */
let GEO;
class Body {
  constructor(scene, kind, color, core) {
    this.outer = new THREE.Group(); this.mesh = new THREE.Mesh(GEO, material(kind, color));
    this.mesh.castShadow = kind !== 'frost'; this.mesh.receiveShadow = kind !== 'frost';
    this.outer.add(this.mesh); scene.add(this.outer);
    // Un núcleo de color dentro del vidrio: es lo que deja ver que está esmerilado.
    if (core) { const c = new THREE.Mesh(GEO, material('lacquer', core)); c.scale.setScalar(0.42); this.mesh.add(c); this.core = c; }
    this.o = new Float32Array(N * 2);
  }
  // pose: forma a→b (k), x, giro z, tamaño, aplastamiento vertical q, giros en el aire
  set({ a = 'sphere', b = a, k = 0, x = 0, z = 0, rot = 0, s = 1, sc = [1, 1, 1], q = 1, ry = 0, rx = 0 }) {
    const w = this.mesh.morphTargetInfluences; w.fill(0);
    const ia = SHAPES.indexOf(a) - 1, ib = SHAPES.indexOf(b) - 1;
    if (ia >= 0) w[ia] += 1 - k; if (ib >= 0) w[ib] += k;
    const g = 1 / Math.sqrt(q);
    this.outer.scale.set(g, q, g); this.outer.position.x = x; this.outer.position.z = z;
    this.mesh.scale.set(s * sc[0], s * sc[1], s * sc[2]); this.mesh.rotation.set(rx, ry, rot, 'ZYX');
    const c = Math.cos(rot), n = Math.sin(rot), A = OUTLINE[a], B = OUTLINE[b];
    for (let i = 0; i < N; i++) {
      const r = lerp(A[i], B[i], k) * s, t = i / N * TAU, X = Math.cos(t) * r * sc[0], Y = Math.sin(t) * r * sc[1];
      this.o[i * 2] = (X * c - Y * n) * g + x; this.o[i * 2 + 1] = (X * n + Y * c) * q;
    }
    return this;
  }
  edge(X, top) { // borde superior o inferior de la silueta en X
    let best = top ? -Infinity : Infinity;
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N, x0 = this.o[i * 2], x1 = this.o[j * 2];
      if ((x0 <= X) === (x1 <= X)) continue;
      const y = lerp(this.o[i * 2 + 1], this.o[j * 2 + 1], (X - x0) / (x1 - x0));
      best = top ? Math.max(best, y) : Math.min(best, y);
    }
    return best;
  }
  range(k) { let a = Infinity, b = -Infinity; for (let i = k; i < N * 2; i += 2) { a = Math.min(a, this.o[i]); b = Math.max(b, this.o[i]); } return [a, b]; }
  // Baja la pieza hasta tocar la de abajo (o el piso) y suma la altura del salto.
  rest(under, lift = 0) {
    let y = -this.range(1)[0];
    if (under) {
      const [a0, a1] = this.range(0), [b0, b1] = under.range(0), l = Math.max(a0, b0), r = Math.min(a1, b1);
      if (r > l) { y = -Infinity; for (let i = 1; i < 60; i++) { const X = lerp(l, r, i / 60); y = Math.max(y, under.edge(X, true) + under.ground - this.edge(X, false)); } }
    }
    this.ground = y; this.outer.position.y = y + lift;
    return this;
  }
}

/* ---------- Movimientos ---------- */
const landing = (d) => d > 0 ? 1 - 0.2 * Math.exp(-6 * d) * Math.cos(17 * d) : 1;
const bounce = (k) => { k = clamp(k); const n = 7.5625, d = 2.75; if (k < 1 / d) return n * k * k; if (k < 2 / d) return n * (k -= 1.5 / d) * k + .75; if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + .9375; return n * (k -= 2.625 / d) * k + .984375; };

// Torre: se balancea, se agacha, salta, cambia de forma en el aire y vuelve a apilarse.
function tower(parts, states, { period = 7, sway = 1, jump = 1 } = {}) {
  return (scene) => {
    const B = parts.map((p) => new Body(scene, ...p));
    return (t) => {
      const n = Math.floor(t / period), u = t - n * period, S0 = states[n % states.length], S1 = states[(n + 1) % states.length], go = period - 1.95;
      B.forEach((b, i) => {
        const A = S0[i], Z = S1[i], t0 = go - 0.03 * i, dur = 0.72 + 0.13 * i, k = clamp((u - t0) / dur), m = smooth(k);
        const lift = 4 * k * (1 - k) * (0.45 + 0.5 * i) * jump;
        const crouch = 0.15 * smooth((u - t0 + 0.45) / 0.35) * (1 - smooth((u - t0) / 0.12));
        const q = (1 - crouch) * (1 + 0.1 * Math.sin(Math.PI * k)) * landing(u - t0 - dur);
        const w = sway * (0.55 + 0.45 * Math.sin(t * 0.41)), r = lerp(A.k ?? 1, Z.k ?? 1, m);
        b.set({ a: A.f, b: Z.f, k: m, s: lerp(A.s, Z.s, m), q,
          x: lerp(A.x || 0, Z.x || 0, m) + 0.065 * i * w * Math.sin(1.7 * t - 0.55 * i),
          rot: lerp(A.r || 0, Z.r || 0, m) + 0.085 * r * w * Math.sin(1.7 * t - 0.55 * i + 0.6),
          ry: i % 2 ? TAU * m : 0, rx: i && i % 2 === 0 ? TAU * m : 0 }).rest(B[i - 1], lift);
      });
    };
  };
}
const TOWER = [
  [{ f: 'sphere', s: 1.67 }, { f: 'half', s: 1.95 }, { f: 'half', s: 1.6, x: 0.1, r: 0.62 }, { f: 'sphere', s: 0.99, x: -0.12 }, { f: 'cube', s: 0.86, x: 0.02, r: 0.785 }],
  [{ f: 'cube', s: 1.75, k: 0 }, { f: 'sphere', s: 1.3 }, { f: 'puck', s: 1.7 }, { f: 'half', s: 1.2, r: Math.PI, k: 0.3 }, { f: 'sphere', s: 0.8 }],
  [{ f: 'half', s: 2, r: Math.PI, k: 0 }, { f: 'cube', s: 1.35, r: 0.785 }, { f: 'sphere', s: 1.35 }, { f: 'puck', s: 1.15 }, { f: 'half', s: 1, x: 0.05, r: 0.2 }],
];

// Torre derrumbada: caen al entrar y cada pieza intenta levantarse por su cuenta.
function fallen(scene) {
  const P = [['concrete', C.dark, -3.85, 1.6, 'sphere', 'cube', 0], ['metal', C.silver, -0.75, 1.3, 'half', 'puck', -0.42], ['frost', C.lav, 1.62, 1.05, 'sphere', 'half', 0.3], ['terrazzo', C.paper, 4.1, 1.4, 'half', 'half', Math.PI], ['lacquer', C.violet, 4.15, 0.78, 'cube', 'sphere', 0.16]];
  const B = P.map((p) => new Body(scene, p[0], p[1], p[0] === 'frost' ? C.violet : 0));
  return (t) => B.forEach((b, i) => {
    const [, , x, s, f, g, r] = P[i], T = 5.2, v = Math.max(0, t - 2 - i * 0.55), n = Math.floor(v / T), u = v - n * T;
    const k = clamp((u - 0.4) / 0.85), m = smooth(k), odd = n % 2, e = t - i * 0.12, drop = 2.2 * (1 - bounce(e / 0.9)), pop = Math.max(0.001, smooth(e / 0.3));
    const still = f === g, air = u > 0.4 && u < 1.25 ? 4 * k * (1 - k) : 0;
    b.set({ a: odd ? g : f, b: odd ? f : g, k: m, s: s * pop, x: x + (still ? 0 : 0.12 * Math.sin(t * 1.3 + i)),
      rot: r + (still ? 0 : 0.13 * Math.sin(t * 1.3 + i)), ry: still ? 0 : TAU * m,
      q: still ? 1 : (1 - 0.18 * Math.sin(Math.PI * clamp(u / 0.4))) * landing(u - 1.25) }).rest(i === 4 ? B[3] : null, (still ? 0 : air * 1.5) + drop);
  });
}

// Tiempo perdido: esfera de reloj de vidrio; la bolita marca los segundos por detrás.
function time(scene) {
  const disc = new Body(scene, 'frost', C.paper), ball = new Body(scene, 'lacquer', C.violet), hub = new Body(scene, 'metal', C.silver);
  return (t) => {
    const n = Math.floor(t / 0.9), a = -(n + smooth((t / 0.9 - n) * 2.4)) * TAU / 12 + Math.PI / 2, tilt = 0.35 * Math.sin(t * 0.7);
    disc.set({ a: 'puck', s: 1.45, sc: [1, 0.55, 1], rx: Math.PI / 2, ry: tilt }); disc.outer.position.y = 1.6;
    ball.set({ s: 0.5, q: 1 + 0.08 * Math.sin(t * 7), z: -0.85 }); ball.outer.position.set(Math.cos(a) * 1.05, 1.6 + Math.sin(a) * 1.05, -0.85);
    hub.set({ s: 0.24 }); hub.outer.position.set(Math.sin(tilt) * 0.5, 1.6, 0.5);
  };
}
// Complejidad innecesaria: cuatro piezas que no paran de cambiar de lugar y de forma.
function complex(scene) {
  const B = [['metal', C.silver], ['lacquer', C.violet], ['concrete', C.gray], ['frost', C.lav, C.violet]].map((p) => new Body(scene, ...p));
  const at = (j) => { const a = (j % 4) * TAU / 4 + TAU / 8; return [Math.cos(a) * 1.13, 1.6 + Math.sin(a) * 1.13]; };
  return (t) => B.forEach((b, i) => {
    const T = 2.2, n = Math.floor(t / T), k = smooth((t / T - n) * 1.9 - 0.08 * i), p = at(i + n), z = at(i + n + 1);
    b.set({ a: SHAPES[(i + n) % 4], b: SHAPES[(i + n + 1) % 4], k, s: 0.72, rot: 0.2 * Math.sin(t * 2 + i), ry: k * Math.PI, z: Math.sin(k * Math.PI) * (i % 2 ? 0.9 : -0.9) });
    b.outer.position.x = lerp(p[0], z[0], k); b.outer.position.y = lerp(p[1], z[1], k);
  });
}
// Alcance desbordado: la burbuja de vidrio crece hasta tragarse al cubo.
function scope(scene) {
  const cube = new Body(scene, 'terrazzo', C.paper), glass = new Body(scene, 'frost', '#ddd6fe');
  glass.mesh.material.thickness = 0.3; // menos refracción: el cubo se reconoce adentro
  return (t) => {
    const g = (1 - Math.cos(t * 0.9)) / 2, w = 0.05 * g * Math.sin(t * 9);
    cube.set({ a: 'cube', s: 0.95, x: -0.3, ry: 0.5 + g, q: 1 - 0.12 * g }).rest(null, 0.62 * smooth(g));
    glass.set({ s: lerp(0.45, 1.5, smooth(g)), x: lerp(1.05, -0.2, g), z: 0.35 * (1 - g), q: 1 + w }).rest(null);
  };
}
// BUILD: pila firme, aterriza derecha.
const build = tower([['lacquer', '#065f46'], ['felt', '#6ee7b7'], ['frost', '#d1fae5', '#065f46']],
  [[{ f: 'cube', s: 1.45, k: 0 }, { f: 'puck', s: 1.2, k: 0.3 }, { f: 'sphere', s: 0.85 }], [{ f: 'puck', s: 1.6, k: 0 }, { f: 'cube', s: 1.15, k: 0.3 }, { f: 'half', s: 0.95, r: Math.PI, k: 0.3 }]], { period: 5.5, sway: 0.35, jump: 0.5 });
// RETHINK: sube y baja sin decidirse, y la pieza de arriba no se define.
function rethink(scene) {
  const ball = new Body(scene, 'concrete', '#92400e'), board = new Body(scene, 'lacquer', '#fcd34d'), top = new Body(scene, 'frost', '#fff3cf', '#92400e');
  return (t) => {
    const a = 0.2 * Math.sin(t * 1.4), n = Math.floor(t / 2.4), k = smooth((t / 2.4 - n) * 2);
    ball.set({ s: 0.95, x: -a, rot: a }).rest(null);
    board.set({ a: 'cube', s: 2.5, sc: [1, 0.13, 0.5], rot: a, x: -a * 0.6 }).rest(ball);
    top.set({ a: SHAPES[n % 4], b: SHAPES[(n + 1) % 4], k, s: 0.9, x: -1.9 * Math.sin(t * 1.4 - 0.9) * 0.42, rot: a }).rest(board);
  };
}
// Kaja: cajas de inventario que se reacomodan.
const kaja = tower([['felt', C.deep], ['lacquer', C.soft], ['frost', C.paper, C.deep]],
  [[{ f: 'cube', s: 1.45, k: 0 }, { f: 'cube', s: 1.15, x: 0.25, k: 0.2 }, { f: 'cube', s: 0.85, x: -0.1, k: 0.3 }], [{ f: 'cube', s: 1.35, x: 0.1, k: 0 }, { f: 'puck', s: 1.25, k: 0.2 }, { f: 'cube', s: 1, x: 0.15, k: 0.3 }]], { period: 5, sway: 0.4, jump: 0.5 });
// Invok: la visita pasa por detrás de una puerta de vidrio esmerilado.
function invok(scene) {
  const door = new Body(scene, 'frost', '#ddd6fe'), guest = new Body(scene, 'lacquer', C.violet), step = new Body(scene, 'terrazzo', '#d6cfe6');
  return (t) => {
    const T = 5, n = Math.floor(t / T), u = t / T - n, dir = n % 2 ? -1 : 1, x = dir * lerp(-2.1, 2.1, smooth(u * 1.15)), hop = Math.abs(Math.sin(u * 1.15 * Math.PI * 3)) * (u < 0.87 ? 1 : 0);
    step.set({ a: 'cube', s: 3.2, sc: [1, 0.1, 0.5] }).rest(null);
    door.set({ a: 'cube', s: 1.55, sc: [0.85, 1.2, 0.12], z: 0.5, ry: 0.12 * Math.sin(t) }).rest(step);
    guest.set({ s: 0.68, x, z: -0.75, rot: -x / 0.68, q: 1 - 0.14 * (1 - hop) * (u < 0.87 ? 1 : 0) }).rest(step, hop * 0.75);
  };
}
// Textifika: libros apilados; el de arriba salta y da vuelta la página.
function textifika(scene) {
  const B = [['felt', C.deep], ['terrazzo', C.paper], ['lacquer', C.violet], ['frost', C.paper, C.violet]].map((p) => new Body(scene, ...p));
  return (t) => {
    const T = 3.6, n = Math.floor(t / T), u = t - n * T;
    B.forEach((b, i) => {
      const k = clamp((u - 1.6 - 0.05 * (3 - i)) / (0.6 + 0.12 * i)), m = smooth(k);
      b.set({ a: 'cube', s: 1.9 - i * 0.12, sc: [1, 0.2, 0.72], x: 0.12 * Math.sin(i * 2.1), ry: [0.1, -0.22, 0.25, -0.1][i] + 0.07 * Math.sin(t + i), rot: i === 3 ? m * TAU : 0, q: 1 }).rest(B[i - 1], 4 * k * (1 - k) * 0.32 * i);
      if (b.core) b.core.scale.set(0.5, 0.7, 0.5);
    });
  };
}

// Candado armado con las mismas piezas: cubo, arco de metal y ojo de cerradura.
class Arc extends THREE.Curve {
  getPoint(t, v = new THREE.Vector3()) {
    const r = 0.56, leg = 0.75, len = 2 * leg + Math.PI * r, d = t * len;
    if (d < leg) return v.set(-r, d, 0);
    if (d > len - leg) return v.set(r, len - d, 0);
    const a = Math.PI - (d - leg) / r; return v.set(Math.cos(a) * r, leg + Math.sin(a) * r, 0);
  }
}
let ARC;
class Lock {
  constructor(scene, kind, color, arc, hole, core) {
    this.g = new THREE.Group(); scene.add(this.g);
    const add = (geo, mat, cube) => { const m = new THREE.Mesh(geo, mat); if (cube) m.morphTargetInfluences[SHAPES.indexOf(cube) - 1] = 1; m.castShadow = kind !== 'frost' || geo === ARC; this.g.add(m); return m; };
    this.body = add(GEO, material(kind, color), 'cube'); if (kind === 'frost') this.body.material.thickness = 0.25; this.body.scale.set(1.3, 1.1, 0.72); this.body.position.y = 0.88;
    ARC = ARC || new THREE.TubeGeometry(new Arc(), 72, 0.15, 20); this.arc = add(ARC, material(arc[0], arc[1]));
    const k = add(GEO, material('lacquer', hole), 'puck'); k.scale.set(0.2, 0.12, 0.2); k.rotation.x = Math.PI / 2; k.position.set(0, 0.98, 0.58);
    const l = add(GEO, material('lacquer', hole), 'cube'); l.scale.set(0.09, 0.26, 0.07); l.position.set(0, 0.74, 0.58);
    if (core) { this.core = add(GEO, material('lacquer', core)); this.core.scale.setScalar(0.4); this.core.position.set(0, 0.88, -0.05); }
    this.open(0);
  }
  open(k) { this.arc.position.set(0.56 * (1 - Math.cos(k * 1.1)), 1.45 + 0.34 * k, -0.56 * Math.sin(k * 1.1)); this.arc.rotation.y = -k * 1.1; }
}
// DON'T BUILD: tres candados idénticos que hacen exactamente lo mismo.
function generic(scene) {
  const L = [-2.35, 0, 2.35].map((x) => { const l = new Lock(scene, 'concrete', '#6b6b6b', ['concrete', '#8a8a8a'], C.ink); l.g.position.x = x; return l; });
  return (t) => {
    const u = t % 3.2, k = clamp((u - 0.5) / 0.6), q = (1 - 0.14 * Math.sin(Math.PI * clamp(u / 0.5))) * landing(u - 1.1);
    for (const l of L) { l.g.position.y = 4 * k * (1 - k) * 0.6; l.g.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q)); l.g.rotation.y = 0.25 * Math.sin(t * 0.8); }
  };
}
// BUILD: uno solo, de vidrio esmerilado; guarda una pieza, se abre y se cierra de golpe.
function vault(scene) {
  const l = new Lock(scene, 'frost', '#f0fff8', ['metal', '#e5e5e5'], C.ink, C.violet), w = l.core.morphTargetInfluences;
  return (t) => {
    const T = 5, n = Math.floor(t / T), u = t - n * T, o = smooth((u - 1) / 0.6) * (1 - smooth((u - 3) / 0.16)), k = clamp((u - 3.2) / 0.55), q = landing(u - 3.75) * (1 - 0.1 * Math.sin(Math.PI * clamp((u - 2.9) / 0.3)));
    l.open(o); l.g.position.y = 4 * k * (1 - k) * 0.35; l.g.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q)); l.g.rotation.y = 0.35 * Math.sin(t * 0.7);
    w.fill(0); const m = smooth((u - 1.6) / 0.8), a = SHAPES.indexOf(SHAPES[n % 4]) - 1, b = SHAPES.indexOf(SHAPES[(n + 1) % 4]) - 1;
    if (a >= 0) w[a] += 1 - m; if (b >= 0) w[b] += m;
    l.core.rotation.set(0, t * 0.9, 0); l.core.position.y = 0.88 + 0.07 * Math.sin(t * 2);
  };
}

// [construcción, alto visible, centro y, ancho mínimo visible]
const SCENES = {
  hero: [tower([['concrete', '#4a4a4a'], ['metal', '#d8d8d8'], ['frost', '#ede9fe', C.violet], ['terrazzo', '#8a8a8a'], ['lacquer', C.violet]], TOWER, { jump: 0.42 }), 15, 6.9, 6],
  cta: [tower([['concrete', C.deep], ['terrazzo', C.paper], ['frost', '#ede9fe', C.ink], ['felt', C.lav], ['lacquer', '#141218']], [TOWER[2], TOWER[0], TOWER[1]], { jump: 0.42 }), 15.4, 6.95, 6],
  fallen: [fallen, 6.6, 1.95, 11.8],
  time: [time, 4, 1.6, 4], complex: [complex, 4.4, 1.6, 4.4], scope: [scope, 4, 1.55, 4],
  build: [build, 8, 3.35, 4.6], rethink: [rethink, 5.4, 2.1, 5.8],
  generic: [generic, 4.6, 1.6, 8], vault: [vault, 4.1, 1.7, 4.4],
  kaja: [kaja, 8.2, 3.45, 4.6], invok: [invok, 5, 1.65, 6.2], textifika: [textifika, 7, 2.55, 4.8],
};

/* ---------- Escenario ---------- */
function start() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.setScissorTest(true);
  GEO = buildGeometry();

  // Estudio de luz: paneles blancos y un contraluz violeta que se reflejan en los materiales.
  const room = new THREE.Scene(); room.background = new THREE.Color(0.1, 0.095, 0.12);
  for (const [x, y, z, w, h, r, g, b] of [[0, 9, 2, 9, 6, 9, 9, 9], [-9, 2, 3, 3, 9, 5, 5, 5.4], [9, 1, -1, 2.5, 10, 4.5, 2.6, 9], [2, 2, 10, 5, 3, 2.2, 2.2, 2.2]]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); p.material.color.setRGB(r, g, b);
    p.position.set(x, y, z); p.lookAt(0, 0, 0); room.add(p);
  }
  const env = new THREE.PMREMGenerator(renderer).fromScene(room, 0.02).texture;

  const stages = [...document.querySelectorAll('.s3d')].map((el) => ({ el, on: false, t: 0, def: SCENES[el.dataset.scene] })).filter((s) => s.def);
  const boot = (s) => {
    const [make, , cy] = s.def; s.scene = new THREE.Scene(); s.scene.environment = env;
    const sun = new THREE.DirectionalLight('#ffffff', 1.9); sun.position.set(-5, cy + 10, 8); sun.target.position.set(0, cy, 0); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 6; sun.shadow.normalBias = 0.05; Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 9, bottom: -9, far: 40 });
    s.scene.add(sun, sun.target);
    s.cam = new THREE.PerspectiveCamera(20, 1, 1, 120); s.update = make(s.scene);
    s.canvas = document.createElement('canvas'); s.canvas.setAttribute('aria-hidden', 'true'); s.ctx = s.canvas.getContext('2d'); s.el.appendChild(s.canvas);
  };
  let quality = 1, slow = 0, last = 0, W = 0, H = 0;
  const draw = (s) => {
    if (!s.scene) boot(s);
    const dpr = Math.min(devicePixelRatio || 1, innerWidth < 861 ? 1.5 : 1.75) * quality, w = Math.round(s.canvas.clientWidth * dpr), h = Math.round(s.canvas.clientHeight * dpr);
    if (!w || !h) return;
    if (s.canvas.width !== w || s.canvas.height !== h) { s.canvas.width = w; s.canvas.height = h; }
    if (w > W || h > H) renderer.setSize(W = Math.max(w, W), H = Math.max(h, H), false);
    const [, vh, cy, vw] = s.def, tall = Math.max(vh, vw / (w / h)), d = tall / 2 / Math.tan(Math.PI / 18), a = 0.28 + 0.14 * Math.sin(s.t * 0.35);
    // Si la escena se aleja por falta de ancho, el piso queda igual abajo.
    const y = cy + (tall - vh) / 2;
    s.cam.aspect = w / h; s.cam.far = d + 40; s.cam.position.set(Math.sin(a) * d, y + d * 0.2, Math.cos(a) * d); s.cam.lookAt(0, y, 0); s.cam.updateProjectionMatrix();
    s.update(s.t);
    renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, w, h); renderer.render(s.scene, s.cam);
    s.ctx.clearRect(0, 0, w, h); s.ctx.drawImage(renderer.domElement, 0, H - h, w, h, 0, 0, w, h);
    s.el.classList.add('on');
  };
  const still = () => stages.forEach((s) => { if (s.on) { s.t = 3; draw(s); } });
  let raf = 0;
  const loop = (now) => {
    raf = 0;
    const ms = Math.max(0, now - last); last = now; // el primer cuadro puede venir con hora anterior
    const live = stages.filter((s) => s.on);
    if (!live.length) return;
    const dt = Math.min(ms, 50) / 1000;
    for (const s of live) { s.t += dt; draw(s); }
    // Si el equipo no llega a ~40 fps sostenidos, baja la resolución en vez de trabarse.
    slow = ms < 200 ? lerp(slow, ms, 0.05) : slow;
    if (slow > 25 && quality > 0.55) { quality *= 0.8; slow = 0; }
    raf = requestAnimationFrame(loop);
  };
  const io = new IntersectionObserver((es) => {
    for (const e of es) stages.find((s) => s.el === e.target).on = e.isIntersecting;
    if (reduced) still(); else if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
  }, { rootMargin: '80px' });
  stages.forEach((s) => io.observe(s.el));
  if (reduced) addEventListener('resize', still);
}
start();
