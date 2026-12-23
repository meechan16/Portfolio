// The island. A plane flies around it, and each building is a part of the portfolio.
// Everything is modelled here in code. Without WebGL the building names still work as normal links.
{
const $ = id => document.getElementById(id), cv = $('net'), hero = document.querySelector('.hero');
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const NAMES = ['Salesforce', 'OpsDesk', 'Payments', 'Meechan OS', 'Awards', 'Contact'], N = NAMES.length, TURN = Math.PI * 2 / N, RING = 6.5;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t) }, mod = (a, n) => ((a % n) + n) % n;
let seed = 7; const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647 }; // seeded, so the island is always the same

let R;
try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }) } catch { hero.classList.add('flat') }
if (R) {
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 1, 300), island = new THREE.Group(); scene.add(island);
const sky = new THREE.HemisphereLight('#dff1ff', '#c9a77f', 2.1), sun = new THREE.DirectionalLight('#fff1d6', 2.6); scene.add(sky, sun);
sun.position.set(-13, 20, 15); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.002; sun.shadow.normalBias = .14; sun.shadow.radius = 3; Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 4, far: 60 });

const C = { hot: '#ff4b14', white: '#fffaf0', cream: '#f4e3c1', grass: '#86c95a', grass2: '#6fb84e', sand: '#f3dca3', rock: '#9b8878', rock2: '#7d6a5c', dirt: '#a5744f', dirt2: '#865a3e', snow: '#ffffff', wood: '#8a5a3a', leaf: '#2f9a60', leaf2: '#49b368', leaf3: '#f2a93b', glass: '#5cc3e8', dark: '#26324a', gold: '#ffc531', stone: '#e6ddd0', road: '#5b6478' };

// Kit: many small shapes baked into one coloured mesh, so a building costs one draw call.
const kit = () => { const pos = [], col = [], q = new THREE.Quaternion(), e = new THREE.Euler(), m = new THREE.Matrix4(), c = new THREE.Color();
  const k = { base: new THREE.Matrix4(),
    add(g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) { g = g.index ? g.toNonIndexed() : g; m.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s)).premultiply(k.base); g.applyMatrix4(m); c.set(color); const a = g.attributes.position.array; for (let i = 0; i < a.length; i += 3) { pos.push(a[i], a[i + 1], a[i + 2]); col.push(c.r, c.g, c.b) } return k },
    box: (w, h, d, color, x, y, z, rx, ry, rz) => k.add(new THREE.BoxGeometry(w, h, d), color, x, y, z, rx, ry, rz),
    cyl: (a, b, h, color, x, y, z, n = 10, rx, ry, rz) => k.add(new THREE.CylinderGeometry(a, b, h, n), color, x, y, z, rx, ry, rz),
    ico: (r, color, x, y, z, s, d = 1) => k.add(new THREE.IcosahedronGeometry(r, d), color, x, y, z, 0, 0, 0, s),
    tri(a, b, d, color) { c.set(color); pos.push(...a, ...b, ...d); for (let i = 0; i < 3; i++) col.push(c.r, c.g, c.b) },
    mesh(parent, mat = land, cast = true) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); const o = new THREE.Mesh(g, mat); o.castShadow = cast; o.receiveShadow = cast; parent.add(o); return o } }; return k };
const land = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), glow = new THREE.MeshBasicMaterial({ color: C.glass });
const solid = (geo, color, parent, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color, flatShading: true })); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o };

// Ground: a mountain in the middle and a flat plot for each building.
const wob = (x, z) => Math.sin(x * 1.3 + z * .7) * .5 + Math.sin(z * 1.9 - x * .8) * .3 + Math.sin(x * 3.1 + z * 2.3) * .2;
const plots = NAMES.map((_, i) => [Math.sin(i * TURN) * RING, Math.cos(i * TURN) * RING]), PAD = .5;
const ground = (x, z) => { const r = Math.hypot(x, z); let h = PAD + wob(x, z) * .22 + 4.6 * Math.exp(-((r / 2.5) ** 2)) * (1 + wob(x * 1.4, z * 1.4) * .3); for (const p of plots) h += (PAD - h) * ease(1 - (Math.hypot(x - p[0], z - p[1]) - 1.7) / 1.1); return h - ease((r - 8.7) / 1.8) * .75 };
const base = kit();
{ const seg = 60, rs = [0, .7, 1.4, 2.1, 2.8, 3.5, 4.3, 5.2, 6.1, 7, 7.9, 8.7, 9.4, 10], rim = a => 1 + .05 * Math.sin(a * 3 + 1) + .035 * Math.sin(a * 7), pt = (i, j) => { const a = (j % seg) / seg * Math.PI * 2 + (i % 2) * .05, r = rs[i] * (i > 9 ? rim(a) : 1), x = Math.sin(a) * r, z = Math.cos(a) * r; return [x, ground(x, z), z] };
  const paint = (a, b, c) => { const y = (a[1] + b[1] + c[1]) / 3, r = Math.hypot(a[0] + b[0] + c[0], a[2] + b[2] + c[2]) / 3, n = wob(a[0] * 2, b[2] * 2), edge = Math.sin(Math.atan2(b[0], b[2]) * 5) * .35; base.tri(a, b, c, y > 3.3 + edge ? C.snow : y > 1.7 + edge * .6 ? (edge > 0 ? C.rock : C.rock2) : r > 9.1 ? C.sand : n > 0 ? C.grass : C.grass2) };
  for (let i = 0; i < rs.length - 1; i++) for (let j = 0; j < seg; j++) { const a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1); paint(a, b, c); if (i) paint(a, c, d) }
  const deep = [0, .1, .24, .42, .62, .82, 1], lo = (i, j) => { const a = (j % seg) / seg * Math.PI * 2 + .05, t = deep[i], r = 10 * rim(a) * (1 - t) ** .62 * (1 + (i ? .1 * Math.sin(a * 5 + i * 2) + .06 * Math.sin(a * 11 + i) : 0)), x = Math.sin(a) * r, z = Math.cos(a) * r; return i ? [x, -.5 - 7.5 * t ** 1.25 + .3 * Math.sin(a * 6 + i), z] : pt(rs.length - 1, j) };
  for (let i = 0; i < deep.length - 1; i++) for (let j = 0; j < seg; j++) { const a = lo(i, j), b = lo(i + 1, j), c = lo(i + 1, j + 1), d = lo(i, j + 1), k = [C.dirt, C.dirt2, C.rock2, C.rock, C.rock2, C.rock][i], k2 = i ? k : C.dirt2; base.tri(a, b, c, k); base.tri(a, c, d, k2) } }
for (let i = 0; i < 46; i++) { const a = i / 46 * Math.PI * 2, r = 8.45 + Math.sin(a * 5) * .12; base.cyl(.23, .23, .1, C.cream, Math.sin(a) * r, ground(Math.sin(a) * r, Math.cos(a) * r) + .03, Math.cos(a) * r, 7) }
const pine = (k, x, y, z, s) => { k.cyl(.07 * s, .1 * s, .5 * s, C.wood, x, y + .2 * s, z, 6); const c = rnd() > .5 ? C.leaf : C.leaf2;[[.52, .75, .75], [.4, .65, 1.15], [.26, .55, 1.5]].forEach(([r, h, u]) => k.cyl(0, r * s, h * s, c, x, y + u * s, z, 7, 0, rnd(0, 3))) };
const round = (k, x, y, z, s) => { k.cyl(.07 * s, .1 * s, .7 * s, C.wood, x, y + .3 * s, z, 6); const c = rnd() > .82 ? C.leaf3 : rnd() > .5 ? C.leaf : C.leaf2; k.ico(.48 * s, c, x, y + .95 * s, z); k.ico(.32 * s, c, x + .3 * s, y + .75 * s, z + .1 * s) };
for (let i = 0, n = 0; i < 900 && n < 74; i++) { const a = rnd(0, 6.283), r = rnd(3, 9), x = Math.sin(a) * r, z = Math.cos(a) * r, da = Math.abs(mod(a / TURN + .5, 1) - .5) * TURN; if (da * r < 2.05 && r > 4.3 || Math.abs(r - 8.45) < .5) continue; n++; (rnd() > .45 ? pine : round)(base, x, ground(x, z) - .05, z, rnd(.7, 1.15)) }
for (let i = 0; i < 26; i++) { const a = rnd(0, 6.283), r = rnd(8.9, 9.7), x = Math.sin(a) * r, z = Math.cos(a) * r; base.ico(rnd(.1, .26), rnd() > .5 ? C.rock : C.stone, x, ground(x, z), z, [1.2, .8, 1], 0) }
base.cyl(.04, .04, 1.3, C.wood, 0, 5.7, 0, 6);
const flag = solid(new THREE.BoxGeometry(.75, .42, .04), C.hot, island, .4, 6.1, 0);

// Buildings. In each plot +z faces outwards, towards the viewer.
const tick = [], plot = i => { const g = new THREE.Group(); g.position.set(plots[i][0], PAD, plots[i][1]); g.rotation.y = i * TURN; island.add(g); return g };
{ const g = plot(0), k = kit(), wins = []; // Salesforce: an office whose windows show and hide, like the visibility rules built there
  k.box(2.7, .16, 2.2, C.stone, 0, .06, 0).box(1.9, 1.5, 1.5, C.white, 0, .85, 0).box(1.6, 1.3, 1.3, '#2b7de0', .12, 2.25, 0).box(1.25, 1.1, 1.1, C.white, -.05, 3.45, 0).box(1.4, .1, 1.25, C.dark, -.05, 4.05, 0).box(.5, .7, .1, C.dark, 0, .5, .76).box(.9, .08, .4, C.hot, 0, .95, .9).cyl(.03, .03, .8, C.dark, .3, 4.4, 0, 5);
  pine(k, -1.35, 0, .7, .7); round(k, 1.4, 0, .6, .7); k.mesh(g);
  for (const [y, n, w, x0, z] of [[1.3, 3, .36, 0, .76], [2, 3, .32, .12, .66], [2.55, 3, .32, .12, .66], [3.3, 2, .3, -.05, .56], [3.7, 2, .3, -.05, .56]]) for (let j = 0; j < n; j++) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, .32, .05), glow); m.position.set(x0 + (j - (n - 1) / 2) * w * 1.4, y, z); g.add(m); wins.push(m) }
  tick.push(t => wins.forEach((m, j) => { const on = Math.sin(t * .8 + j * 2.4) > -.45 ? 1 : .02; m.scale.y += (on - m.scale.y) * .14 })) }
{ const g = plot(1), k = kit(); // OpsDesk: a control tower for travel support, with luggage waiting
  k.box(3.3, .08, .95, C.road, 0, .05, 1.35); for (let j = -3; j < 4; j++) k.box(.24, .02, .07, C.white, j * .45, .1, 1.35);
  k.cyl(.42, .62, 2.5, C.white, 0, 1.25, -.1, 8).cyl(.47, .5, .3, C.hot, 0, 1.7, -.1, 8).cyl(.95, .55, .45, C.stone, 0, 2.65, -.1, 8).cyl(.95, 1.02, .12, C.dark, 0, 3.5, -.1, 8).cyl(.35, .9, .35, C.hot, 0, 3.72, -.1, 8).cyl(.03, .03, .7, C.dark, 0, 4.2, -.1, 5).box(1.5, .7, 1, C.cream, 1.05, .4, -.2).box(1.7, .12, 1.2, C.hot, 1.05, .8, -.2).box(.35, .45, .06, C.dark, 1.05, .3, .32);
  k.box(.36, .3, .2, '#2b7de0', -.95, .2, .55).box(.3, .4, .2, C.gold, -1.3, .25, .4, 0, .4).box(.26, .22, .18, C.hot, -.95, .46, .55, 0, .3); k.mesh(g);
  const cab = new THREE.Mesh(new THREE.CylinderGeometry(1, .88, .58, 8), glow); cab.position.set(0, 3.15, -.1); g.add(cab);
  const dish = solid(new THREE.BoxGeometry(.9, .22, .08), C.white, g, 0, 4.55, -.1); tick.push(t => dish.rotation.y = t * 1.6) }
{ const g = plot(2), k = kit(); // Payments: a bank with one coin
  k.box(3, .16, 2.3, C.stone, 0, .06, 0).box(2.7, .16, 2, C.white, 0, .22, 0).box(2, 1.35, 1.2, C.cream, 0, .95, -.25).box(2.6, .22, 1.9, C.white, 0, 1.75, 0).box(.5, .85, .06, C.dark, 0, .7, .38);
  for (let j = 0; j < 4; j++) k.cyl(.13, .15, 1.36, C.white, (j - 1.5) * .72, .98, .72, 10); for (const s of [.95, -.95]) k.tri([-1.4, 1.86, s], [1.4, 1.86, s], [0, 2.65, s], C.hot); 
  { const a = [-1.45, 1.86, 1], b = [-1.45, 1.86, -1], c = [0, 2.7, -1], d = [0, 2.7, 1], m = p => [-p[0], p[1], p[2]]; k.tri(a, d, c, C.dark); k.tri(a, c, b, C.dark); k.tri(m(a), m(c), m(d), C.dark); k.tri(m(a), m(b), m(c), C.dark) } round(k, -1.55, 0, .5, .6); round(k, 1.6, 0, .4, .6); k.mesh(g);
  const coin = new THREE.Group(); solid(new THREE.CylinderGeometry(.58, .58, .14, 24), C.gold, coin).rotation.x = Math.PI / 2; solid(new THREE.BoxGeometry(.12, .56, .18), '#d99a12', coin); g.add(coin); tick.push(t => { coin.rotation.y = t * 1.5; coin.position.y = 3.6 + Math.sin(t * 1.7) * .1 }) }
const crt = document.createElement('canvas'); crt.width = 512; crt.height = 384; const crtTex = new THREE.CanvasTexture(crt); crtTex.colorSpace = THREE.SRGBColorSpace;
{ const g = plot(3), k = kit(); // Meechan OS: a computer the size of a house
  k.box(3.1, .16, 2.6, C.stone, 0, .06, .1).box(2.6, .5, 1.5, C.cream, 0, .4, -.3).box(.7, .3, .7, C.stone, 0, .75, -.3).box(2.8, 2.2, 1.5, C.cream, 0, 1.95, -.35).box(2.5, 1.9, .1, C.dark, 0, 1.98, .42).box(1.2, .06, .04, C.dark, .5, .42, .46).box(.14, .1, .06, C.hot, -1.05, .42, .46);
  k.box(2.3, .14, .75, C.white, 0, .22, 1.05, .1); for (let y = 0; y < 3; y++) for (let x = 0; x < 9; x++) k.box(.18, .07, .15, x === 8 && !y ? C.hot : C.stone, (x - 4) * .235, .32 - y * .02, .84 + y * .2, .1); k.mesh(g);
  const s = new THREE.Mesh(new THREE.PlaneGeometry(2.28, 1.71), new THREE.MeshBasicMaterial({ map: crtTex })); s.position.set(0, 1.98, .48); g.add(s); let was = '';
  tick.push(t => { const n = Math.floor(t * 3) % 16, s = 'help'.slice(0, clamp(n - 2, 0, 4)) + (Math.floor(t * 2) % 2 ? '_' : ''), id = n > 8 ? 'x' : s; if (id === was) return; was = id;
    const c = crt.getContext('2d'); c.fillStyle = '#05070c'; c.fillRect(0, 0, 512, 384); c.fillStyle = '#fff'; c.font = '46px VGA,monospace';
    ['Welcome to meechan++', 'kernel shell!', '', 'meechan++> ' + (n > 8 ? 'help' : s), ...(n > 8 ? ['  help  clear', '  echo  reboot'] : [])].forEach((x, j) => c.fillText(x, 26, 62 + j * 52)); crtTex.needsUpdate = true }) }
{ const g = plot(4), k = kit(); // Awards: a podium
  k.cyl(1.7, 1.8, .16, C.stone, 0, .06, 0, 16).box(.95, 1.15, 1, C.white, 0, .7, 0).box(.95, .75, 1, C.cream, -.96, .5, 0).box(.95, .45, 1, C.cream, .96, .35, 0).box(.5, .5, .04, C.hot, 0, .8, .51).box(.4, .3, .04, C.dark, -.96, .55, .51).box(.4, .2, .04, C.dark, .96, .35, .51);
  for (const x of [-1.5, 1.5]) k.cyl(.03, .03, 1.9, C.wood, x, .95, -.6, 5).tri([x, 1.9, -.6], [x, 1.4, -.6], [x + .7, 1.65, -.6], C.hot);
  k.ico(.2, C.stone, -.96, 1.1, 0).ico(.18, C.wood, .96, .78, 0); k.mesh(g);
  const cup = new THREE.Group(), pts = [[0, 0], [.42, 0], [.42, .12], [.12, .24], [.12, .62], [.46, .85], [.66, 1.25], [.7, 1.65], [.6, 1.65], [.4, 1.2], [0, 1.05]].map(p => new THREE.Vector2(...p)); solid(new THREE.LatheGeometry(pts, 18), C.gold, cup).material.side = THREE.DoubleSide;
  for (const x of [-1, 1]) solid(new THREE.TorusGeometry(.28, .06, 6, 16), C.gold, cup, x * .72, 1.25, 0); cup.position.y = 1.28; g.add(cup); tick.push(t => cup.rotation.y = t * .8) }
{ const g = plot(5), k = kit(); // Contact: a post office and a letterbox
  k.box(3, .12, 2.3, C.stone, 0, .05, 0).box(1.7, 1.25, 1.4, C.white, -.5, .7, -.25).box(.42, .78, .06, C.wood, -.5, .5, .47).box(.26, .3, .06, C.glass, -1.05, .85, .47).box(.26, .3, .06, C.glass, .05, .85, .47).box(.3, .8, .3, C.stone, -.95, 2.05, -.5);
  { const a = [-1.55, 1.3, .65], b = [-1.55, 1.3, -1.15], c = [-.5, 2.25, -1.15], d = [-.5, 2.25, .65], m = p => [-1 - p[0], p[1], p[2]]; k.tri(a, d, c, C.hot); k.tri(a, c, b, C.hot); k.tri(m(a), m(c), m(d), C.hot); k.tri(m(a), m(b), m(c), C.hot); for (const z of [.46, -.95]) k.tri([-1.35, 1.32, z], [.35, 1.32, z], [-.5, 2.2, z], C.white) }
  k.cyl(.07, .07, .8, C.wood, 1.15, .4, .55, 6).box(.55, .4, .8, '#2b7de0', 1.15, 1, .55).cyl(.275, .275, .8, '#2b7de0', 1.15, 1.2, .55, 12, Math.PI / 2).box(.05, .5, .08, C.hot, 1.47, 1.35, .4); k.mesh(g);
  const letter = new THREE.Group(), l = kit(); l.box(1.15, .76, .08, C.white, 0, 0, 0).box(.7, .05, .02, C.hot, -.25, .12, .05, 0, 0, -.62).box(.7, .05, .02, C.hot, .25, .12, .05, 0, 0, .62); l.mesh(letter); letter.position.set(1.15, 2.4, .55); g.add(letter); tick.push(t => { letter.position.y = 2.35 + Math.sin(t * 1.6) * .16; letter.rotation.y = Math.sin(t * .9) * .4 }) }
base.mesh(island);

// Sky: clouds, birds, stars and two small islets.
const puff = (x, y, z, s) => { const k = kit(); for (let i = 0; i < 6; i++) k.ico(rnd(.6, 1.1) * s, '#ffffff', x + (i - 2.5) * .85 * s, y + rnd(-.15, .3) * s, z + rnd(-.4, .4) * s, [1, .72, .9]); const m = k.mesh(scene, cloud, false); m.userData = { x, v: rnd(.12, .3) }; return m };
const cloud = new THREE.MeshLambertMaterial({ color: '#fff', emissive: '#bcd9ee', emissiveIntensity: .35 }), clouds = [[-15, -5, -18, 1.5], [17, .5, -20, 1.8], [-10, -7, -7, 1.7], [11, -6.5, -4, 1.9], [22, -3, -14, 2.2], [0, -9, -10, 2.4]].map(c => puff(...c));
for (const [a, r, y, s] of [[.5, 13.2, -1.2, .17], [3.6, 13.6, -2.6, .14]]) { const k = kit(), x = Math.sin(a * TURN) * r, z = Math.cos(a * TURN) * r; k.cyl(1.4, 1.3, .3, C.grass, x, y, z, 9).cyl(1.3, .2, 1.7, C.dirt, x, y - 1, z, 9); pine(k, x - .4, y + .1, z, 1); round(k, x + .5, y + .1, z + .2, .8); const m = k.mesh(island); tick.push(t => m.position.y = Math.sin(t * .7 + a) * .2) }
const birds = Array.from({ length: 5 }, (_, i) => { const g = new THREE.Group(), w = [-1, 1].map(s => { const k = kit(); k.tri([0, 0, .12], [0, 0, -.16], [s * .55, 0, -.1], '#ffffff'); return k.mesh(g, land, false) }); scene.add(g); return { g, w, a: i * .22 + (i % 2) * .1, r: 11 + (i % 3) * .6, y: 4.6 + (i % 2) * .5 } });
const stars = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.09, 0), new THREE.MeshBasicMaterial({ color: '#fff' }), 130), dummy = new THREE.Object3D(); for (let i = 0; i < 130; i++) { dummy.position.set(rnd(-60, 60), rnd(-14, 40), -58); dummy.scale.setScalar(rnd(.5, 1.3)); dummy.updateMatrix(); stars.setMatrixAt(i, dummy.matrix) } scene.add(stars);

// Plane, nose along +x, and the parcel it drops once at each building.
const plane = new THREE.Group(), body = new THREE.Group(); scene.add(plane); plane.add(body); let prop;
{ const k = kit(), z = Math.PI / 2; k.cyl(.36, .42, 1.1, C.hot, .45, 0, 0, 10, 0, 0, z).cyl(.42, .16, 1.7, C.hot, -.95, .02, 0, 10, 0, 0, -z).cyl(.38, .38, .3, C.white, 1.12, 0, 0, 10, 0, 0, z).box(.75, .1, 4.1, C.white, .35, .5, 0).box(.77, .11, .5, C.hot, .35, .5, 1.6).box(.77, .11, .5, C.hot, .35, .5, -1.6).box(.6, .36, .52, C.dark, .2, .33, 0).box(.42, .07, 1.4, C.white, -1.65, .08, 0).box(.45, .62, .08, C.hot, -1.68, .38, 0);
  for (const s of [-1, 1]) k.box(.07, .5, .07, C.dark, .5, -.45, s * .35, s * .3).cyl(.18, .18, .12, C.dark, .5, -.68, s * .45, 10, Math.PI / 2).box(.06, .5, .06, C.dark, .35, .25, s * .9, s * -.9); k.mesh(body);
  const p = kit(); p.box(.05, 1.6, .14, C.dark, 0, 0, 0).cyl(.1, .02, .2, C.gold, .08, 0, 0, 8, 0, 0, -z); prop = p.mesh(body); prop.position.x = 1.32 }
const parcel = new THREE.Group(), chute = new THREE.Group(); { const k = kit(); k.box(.55, .45, .55, '#c98d55', 0, 0, 0).box(.57, .47, .12, C.hot, 0, 0, 0); k.mesh(parcel); const c = kit(); c.add(new THREE.SphereGeometry(.85, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), C.white, 0, 1.1, 0); for (const [x, z] of [[-.75, 0], [.75, 0], [0, .75], [0, -.75]]) c.box(.02, 1.05, .02, C.dark, x / 2, .65, z / 2, z * .75, 0, -x * .75); c.mesh(chute); parcel.add(chute); parcel.visible = false; island.add(parcel) }

// State: p is the position around the island, counted in buildings. It opens halfway between two of them.
const panels = [...$('stage').children], links = [...$('route').children], seen = new Set();
let p = -.5, v = 0, goal = null, here = -1, moving = false, face = 1, yaw = 0, drop = null, clock = 0, on = true, vis = false, last = 0, raf = 0, W = 0, H = 0, drag = null, sx = 0, sy = 0, dist = 30, key = 0, placed = false;
const tell = t => $('msg').textContent = t;
const setMoving = m => { moving = m; hero.classList.toggle('riding', m) };
const arrive = i => { here = i; setMoving(false); panels.forEach((q, j) => q.classList.toggle('on', j === i + 1)); links.forEach((a, j) => j === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  if (seen.has(i)) tell('Already delivered, repeat ignored'); else { seen.add(i); links[i].classList.add('seen'); drop = { i, t: 0 }; tell(seen.size === N ? 'All 6 delivered, each exactly once' : `${seen.size} of 6 parcels delivered`) } };
const fly = to => { goal = to; if (still) { p = to; goal = null; v = 0; arrive(mod(to, N)); drop = null; look(1); draw(); return } setMoving(true); wake() };
const next = d => fly(goal !== null ? goal + d : d > 0 ? Math.floor(p + .01) + 1 : Math.ceil(p - .01) - 1);

const step = t => { clock += t;
  if (key) { goal = null; v += (key * 1.5 - v) * Math.min(1, t * 5); p += v * t; setMoving(true) }
  else if (goal !== null) { const d = goal - p, a = clamp(d * 3.4, -3.2, 3.2); v += (a - v) * Math.min(1, t * 7); p += v * t; if (Math.abs(d) < .012 && Math.abs(v) < .15) { p = goal; v = 0; goal = null; const i = mod(p, N); if (i !== here || moving) arrive(i) } }
  if (Math.abs(v) > .12) face = Math.sign(v);
  pose(t) };
const pose = t => { island.rotation.y = -p * TURN; island.position.y = Math.sin(clock * .8) * .12; tick.forEach(f => f(clock)); flag.rotation.y = Math.sin(clock * 3) * .25;
  yaw += ((face > 0 ? 0 : Math.PI) - yaw) * Math.min(1, t * 5); const tall = W / H < 1.1, rest = moving ? 0 : 1;
  plane.position.lerp(tmp.set((tall ? 6.6 : 4.6) * face * rest, (moving ? 1.6 : tall ? 5.2 : .7) + Math.sin(clock * 1.7) * .18, tall && rest ? 5 : 11.6), placed ? Math.min(1, t * 3) : 1); placed = true; plane.rotation.y = yaw; body.rotation.z = clamp(Math.abs(v) * .07, 0, .2) + Math.sin(clock * 1.7) * .03; body.rotation.x = .22 + Math.sin(clock * 1.1) * .06 + clamp(Math.abs(v) * .12, 0, .35); prop.rotation.x = clock * 34;
  if (drop) { drop.t += t; const k = drop.t / 1.9, q = plots[drop.i], out = 1.32; parcel.visible = true; parcel.position.set(q[0] * out, ground(q[0] * out, q[1] * out) + .24 + 5.5 * Math.max(0, 1 - k) ** 1.15, q[1] * out); parcel.rotation.set(0, drop.i * TURN, k < 1 ? Math.sin(clock * 3) * .16 : 0); chute.scale.setScalar(k < 1 ? 1 : Math.max(.001, 1 - (k - 1) * 5)); if (k > 1.25) { const m = parcel.clone(); m.children[1].visible = false; island.add(m); parcel.visible = false; drop = null } }
  clouds.forEach(m => { const u = m.userData; m.position.x = Math.sin(clock * u.v * .4 + u.x) * 2.2 });
  birds.forEach(b => { const a = b.a + clock * .22; b.g.position.set(Math.sin(a) * b.r, b.y + Math.sin(clock + b.a * 9) * .3, Math.cos(a) * b.r); b.g.rotation.y = a + Math.PI / 2; const f = Math.sin(clock * 9 + b.a * 20) * .6; b.w[0].rotation.z = -f; b.w[1].rotation.z = f }) };
const tmp = new THREE.Vector3();

// Camera: fits the island into the space the text leaves free.
let spots = { rest: [0, 0, 40], move: [0, 0, 40] };
const look = k => { const [x, y, d] = moving ? spots.move : spots.rest; sx += (x - sx) * k; sy += (y - sy) * k; dist += (d - dist) * k; cam.position.set(0, dist * .3, dist * .955); cam.lookAt(0, .6, 0); cam.setViewOffset(W, H, -sx, -sy, W, H) };
const draw = () => R.render(scene, cam);
const size = () => { const foot = document.querySelector('.foot'); hero.style.setProperty('--foot', foot.offsetHeight + 'px'); const r = cv.getBoundingClientRect(); W = r.width; H = r.height; if (!W) return; R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setSize(W, H, false); cam.aspect = W / H;
  const nav = hero.querySelector('nav').getBoundingClientRect().bottom - r.top, text = $('stage').getBoundingClientRect().bottom - r.top, tall = W / H < 1.1, per = 2 * Math.tan(cam.fov * Math.PI / 360) / H; // world units per pixel at distance 1
  const fit = (w, h) => Math.max(24 / (w * per), 14.5 / (h * per)), at = (x0, y0, x1, y1) => [(x0 + x1) / 2 - W / 2, (y0 + y1) / 2 - H / 2, fit(x1 - x0, y1 - y0)];
  spots = { rest: tall ? at(0, text - 14, W, H + 46) : at(W * .43, nav, W * .99, H + 40), move: tall ? at(-20, nav + 30, W + 20, H) : at(W * .1, nav - 10, W * .9, H + 40) }; pose(.001); look(1); draw() };

const loop = t => { raf = 0; if (!on || !vis) return; const d = clamp((t - last) / 1000, .001, .04); last = t; step(d); look(1 - Math.exp(-d * 4)); draw(); raf = requestAnimationFrame(loop) };
const run = () => { if (!raf && on && vis) { last = performance.now(); raf = requestAnimationFrame(loop) } };
const label = () => $('pause').textContent = on ? 'Pause' : 'Play';
const wake = () => { if (!on) { on = true; label() } run() };
const settle = () => { const f = v || face; fly(Math.abs(v) < .25 ? Math.round(p) : f > 0 ? Math.ceil(p - .1) : Math.floor(p + .1)) };

document.querySelectorAll('.go').forEach(b => b.addEventListener('click', () => next(1)));
const dirs = { ArrowLeft: -1, ArrowRight: 1, a: -1, d: 1 }, dir = e => dirs[e.key.length === 1 ? e.key.toLowerCase() : e.key];
addEventListener('keydown', e => { const d = dir(e); if (!d || !vis || e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input,textarea')) return; e.preventDefault(); if (still) { if (!e.repeat) next(d); return } if (e.repeat) { key = d; return } next(d) }); // a tap flies to the next building, holding keeps flying
addEventListener('keyup', e => { if (dir(e) && key) { key = 0; settle() } });
addEventListener('blur', () => { if (key) { key = 0; settle() } });
cv.addEventListener('pointerdown', e => { if (e.button) return; drag = { x: e.clientX, x0: e.clientX, y0: e.clientY, t: performance.now(), v: 0, id: e.pointerId } }); // drag spins the island; vertical swipes still scroll the page
cv.addEventListener('pointermove', e => { if (!drag || Math.abs(e.clientX - drag.x0) < 8 && !drag.on) return; if (!drag.on) { drag.on = true; cv.setPointerCapture(drag.id); goal = null; if (!still) { setMoving(true); wake() } hero.classList.add('drag') } const now = performance.now(), d = -(e.clientX - drag.x) / Math.min(W, 900) * 2.6; drag.v = d / Math.max(.008, (now - drag.t) / 1000); drag.x = e.clientX; drag.t = now; p += d; v = clamp(drag.v, -3, 3); if (d) face = Math.sign(d); if (still) { pose(.001); draw() } });
const drop_ = e => { if (!drag) return; const d = drag; drag = null; hero.classList.remove('drag'); if (d.on) { if (performance.now() - d.t > 120) v = 0; settle() } else if (e.type === 'pointerup' && Math.abs(e.clientY - d.y0) < 12) next(e.clientX - cv.getBoundingClientRect().left < W / 2 ? -1 : 1) };
cv.addEventListener('pointerup', drop_); cv.addEventListener('pointercancel', drop_);
links.forEach((a, i) => a.addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); let d = mod(i - p, N); if (d > N / 2) d -= N; fly(Math.round(p + d)) }));
$('pause').onclick = () => { on = !on; label(); run() };

// Day or night follows the visitor's light or dark setting.
const tint = () => { const night = new THREE.Color(getComputedStyle(cv).color).r > .5; stars.visible = night; sky.intensity = night ? 1.35 : 2.1; sky.color.set(night ? '#8fa8ff' : '#dff1ff'); sky.groundColor.set(night ? '#2b2a4a' : '#c9a77f'); sun.color.set(night ? '#b9c8ff' : '#fff1d6'); sun.intensity = night ? 1.1 : 2.6; glow.color.set(night ? '#ffd97a' : C.glass); cloud.emissiveIntensity = night ? .05 : .35; cloud.color.set(night ? '#7f8bb8' : '#fff'); if (W) draw() };
new MutationObserver(tint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', tint);
if (matchMedia('(pointer:coarse)').matches) tell('Drag to spin the island');
tint(); size(); { const o = new ResizeObserver(size); o.observe(hero); o.observe(document.querySelector('.foot')) } document.fonts && document.fonts.ready.then(size);
const back = $('map'); let heroSeen = true, endSeen = false; const pill = () => back.classList.toggle('off', heroSeen || endSeen);
new IntersectionObserver(([e]) => { vis = e.intersectionRatio > .3; heroSeen = e.isIntersecting; pill(); run() }, { threshold: [0, .3] }).observe(cv);
new IntersectionObserver(([e]) => { endSeen = e.isIntersecting; pill() }).observe(document.querySelector('.end'));
if (still) { on = false; label() }
}
}
