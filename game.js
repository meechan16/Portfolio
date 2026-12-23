// 3D wire game. The visitor is a payment riding between stops. Each stop is a part of the portfolio.
// A snapped wire sends the payment back to its last stop to retry. Without WebGL the stop links still work as normal links.
{
const $ = id => document.getElementById(id), cv = $('net'), hero = document.querySelector('.hero');
const still = matchMedia('(prefers-reduced-motion:reduce)').matches, touch = matchMedia('(pointer:coarse)').matches;
const HOT = '#ff4b14', LEG = 110, NAMES = ['Salesforce', 'OpsDesk', 'Payments', 'Meechan OS', 'Awards', 'Contact'], END = LEG * NAMES.length;
const LANES = 5, MID = 2, GAP = 2.4, MAX = 24;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t) }, rnd = (a, b) => a + Math.random() * (b - a);

let R;
try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }) } catch { hero.classList.add('flat') }
if (R) {
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(58, 1, .1, 400), V = (x, y, z) => new THREE.Vector3(x, y, z);
scene.fog = new THREE.Fog('#fff', 45, 190); scene.background = new THREE.Color('#fff');
scene.add(new THREE.AmbientLight('#fff', 2)); const sun = new THREE.DirectionalLight('#fff', 1.7); sun.position.set(-5, 9, 6); scene.add(sun);

// Path: s runs from 0 to END. Wires meet at every stop and fan out between them.
const hubAt = i => i * LEG, px = s => 9 * Math.sin(s / 70) + 4 * Math.sin(s / 31), py = s => 5 * Math.sin(s / 83) + 2 * Math.sin(s / 37);
const spread = s => { const d = Math.abs(s - Math.round(s / LEG) * LEG); return ease((d - 2) / 15) };
const wire = (s, l, out = V()) => { const o = (l - MID) * spread(s); return out.set(px(s) + o * 1.75, py(s) + o * o * .16, -s) };

// Materials follow the page theme.
const paper = new THREE.MeshLambertMaterial({ color: '#fff' }), ink = new THREE.MeshBasicMaterial({ color: '#111' }), edge = new THREE.MeshBasicMaterial({ color: '#111', side: THREE.BackSide });
const hot = new THREE.MeshLambertMaterial({ color: HOT, emissive: HOT, emissiveIntensity: .35 }), flat = new THREE.MeshBasicMaterial({ color: HOT });
const add = (p, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); p.add(m); return m };
const T = .07;
const box = (p, w, h, d, x, y, z, mat = paper) => { const m = add(p, new THREE.BoxGeometry(w, h, d), mat, x, y, z); if (mat !== ink) add(m, new THREE.BoxGeometry(w + T * 2, h + T * 2, d + T * 2), edge); return m };
const rod = (p, r1, r2, h, x, y, z, mat = paper) => { const m = add(p, new THREE.CylinderGeometry(r1, r2, h, 40), mat, x, y, z); add(m, new THREE.CylinderGeometry(r1 + T, r2 + T, h + T * 2, 40), edge); return m };
const ring = (p, r, t, x, y, z, mat = paper) => { const m = add(p, new THREE.TorusGeometry(r, t, 14, 72), mat, x, y, z); add(m, new THREE.TorusGeometry(r, t + T, 14, 72), edge); return m };

// Wires are one mesh. The shader opens gaps, so nothing is rebuilt when a wire snaps.
const cuts = Array.from({ length: MAX }, () => new THREE.Vector4(-1, 0, 0, 0)); // lane, s, open, shake
const wireMat = new THREE.ShaderMaterial({
  uniforms: { cuts: { value: cuts }, time: { value: 0 }, ink: { value: new THREE.Color() }, bg: { value: new THREE.Color() } },
  vertexShader: `attribute vec2 at;uniform vec4 cuts[${MAX}];uniform float time;varying vec2 v;varying float z;
    void main(){v=at;vec3 p=position;for(int i=0;i<${MAX};i++){vec4 c=cuts[i];if(abs(c.x-at.x)<.5){float d=abs(at.y-c.y);
      if(d<6.)p.y+=sin(time*75.+at.y*3.)*.22*c.w*(1.-d/6.);if(d<11.)p.y-=c.z*2.4*pow(1.-d/11.,3.);}}
      vec4 m=modelViewMatrix*vec4(p,1.);z=-m.z;gl_Position=projectionMatrix*m;}`,
  fragmentShader: `uniform vec4 cuts[${MAX}];uniform vec3 ink,bg;varying vec2 v;varying float z;
    void main(){for(int i=0;i<${MAX};i++){vec4 c=cuts[i];if(abs(c.x-v.x)<.5&&abs(v.y-c.y)<${GAP.toFixed(1)}*c.z)discard;}
      gl_FragColor=vec4(mix(ink,bg,smoothstep(45.,190.,z)),1.);
      #include <colorspace_fragment>
    }` });
{ const pos = [], at = [], idx = [], n = 5, r = .055, p = V();
  for (let l = 0; l < LANES; l++) for (let s = 0; s <= END; s++) { wire(s, l, p); const k = pos.length / 3;
    for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2; pos.push(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, p.z); at.push(l, s); if (s < END) { const q = (j + 1) % n; idx.push(k + j, k + n + j, k + q, k + q, k + n + j, k + n + q) } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('at', new THREE.Float32BufferAttribute(at, 2)); g.setIndex(idx);
  wireMat.side = THREE.DoubleSide; const m = new THREE.Mesh(g, wireMat); m.frustumCulled = false; scene.add(m) }

const dummy = new THREE.Object3D(), many = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; scene.add(m); return m };
const put = (m, i, x, y, z, sx = 1, sy = sx, sz = sx, rz = 0, rx = 0) => { dummy.position.set(x, y, z); dummy.rotation.set(rx, 0, rz); dummy.scale.set(sx, sy, sz); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); m.instanceMatrix.needsUpdate = true };
{ const list = []; for (let s = 18; s < END; s += 18.4) if (spread(s) > .95) list.push(s); // pylons that carry the wires
  const posts = many(new THREE.BoxGeometry(1, 1, 1), ink, list.length * 3);
  list.forEach((s, i) => { const x = px(s), y = py(s); put(posts, i * 3, x - 4.6, y - 16.4, -s, .22, 32, .22); put(posts, i * 3 + 1, x + 4.6, y - 16.4, -s, .22, 32, .22); put(posts, i * 3 + 2, x, y - .5, -s, 9.2, .16, .16) }) }

// Stops: a platform each, and a landmark for what happened there.
const tick = [], at0 = new THREE.Group(); scene.add(at0);
const site = i => { const s = hubAt(i), g = new THREE.Group(); g.position.set(px(s), py(s), -s); scene.add(g); rod(g, 2.3, 2.3, .35, 0, -.35, 0); rod(g, .35, .35, 34, 0, -17.5, 0); return g };
const land = i => { const g = new THREE.Group(); g.position.set(6.6, 0, -8); g.rotation.y = -.32; site(i).add(g); return g };
site(0);
{ const g = land(1), tiles = []; // Salesforce: page blocks that show and hide, like the visibility rules
  box(g, 7.2, 5.6, .4, 0, 2.4, 0); box(g, 6.4, .5, .3, 0, 4.6, .3, ink);
  [[-1.65, 3.2, 3, 1.3], [1.65, 3.2, 3, 1.3], [-2.2, 1.1, 1.9, 2.1], [0, 1.1, 1.9, 2.1], [2.2, 1.1, 1.9, 2.1]].forEach(([x, y, w, h]) => tiles.push(box(g, w, h, .5, x, y, .6)));
  tick.push(t => tiles.forEach((m, k) => { const on = Math.sin(t * .9 + k * 2.1) > -.35 ? 1 : 0, z = m.scale.x + (on - m.scale.x) * .12; m.scale.setScalar(Math.max(.001, z)) })) }
{ const g = land(2), cards = [0, 1, 2, 3, 4].map(k => { const m = box(g, 5.4 - k * .25, .95, 2.4, 0, 0, 0); box(m, .5, .5, .2, -2, 0, 1.25, ink); box(m, 2.2, .16, .1, 0, 0, 1.22, ink); return m }); // OpsDesk: tickets re-ranking themselves
  const slot = cards.map((_, k) => k); let next = 1.5;
  tick.push(t => { if (t > next) { next = t + 1.7; const a = Math.random() * 4 | 0;[slot[a], slot[a + 1]] = [slot[a + 1], slot[a]] }
    cards.forEach((m, k) => { const y = slot[k] * 1.3; m.position.y += (y - m.position.y) * .09; m.position.z = Math.sin(clamp(Math.abs(y - m.position.y) / 1.3, 0, 1) * Math.PI) * (k % 2 ? 1.6 : -1.6) }) }) }
{ const g = land(3), a = ring(g, 3.3, .3, 0, 2.6, 0), b = ring(g, 2.4, .26, 0, 2.6, 0), c = ring(g, 1.55, .22, 0, 2.6, 0), coin = rod(g, .8, .8, .22, 0, 2.6, 0); // Payments: one coin, many retries around it
  coin.rotation.order = 'YXZ'; coin.rotation.x = Math.PI / 2; tick.push(t => { a.rotation.y = t * .35; b.rotation.x = t * .5; c.rotation.y = -t * .8; coin.rotation.y = t * 1.2 }) }
const screen = document.createElement('canvas'); screen.width = 512; screen.height = 384; const screenTex = new THREE.CanvasTexture(screen); screenTex.colorSpace = THREE.SRGBColorSpace;
{ const g = land(4); // Meechan OS: its text-mode screen
  box(g, 6.6, 5.2, 2.6, 0, 3, 0); box(g, 2, .8, 1.6, 0, 0, 0); box(g, 4, .35, 2.6, 0, -.5, 0); add(g, new THREE.PlaneGeometry(5.6, 4.2), new THREE.MeshBasicMaterial({ map: screenTex }), 0, 3, 1.4);
  const keys = box(g, 5.6, .3, 1.7, 0, -.5, 3.2); keys.rotation.x = .12; const line = 'help'; let was = '';
  tick.push(t => { const n = Math.floor(t * 3) % 16, s = line.slice(0, clamp(n - 2, 0, 4)) + (Math.floor(t * 2) % 2 ? '_' : ''); if (s + (n > 8) === was) return; was = s + (n > 8);
    const c = screen.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, 512, 384); c.fillStyle = '#fff'; c.font = '38px VGA,monospace';
    ['Welcome to meechan++', 'kernel shell!', '', 'meechan++> ' + (n > 8 ? 'help' : s), ...(n > 8 ? ['  help  clear', '  echo  reboot'] : [])].forEach((x, k) => c.fillText(x, 26, 56 + k * 46)); screenTex.needsUpdate = true }) }
{ const g = land(5), cup = new THREE.Group(), pts = [[0, 0], [.9, 0], [.9, .25], [.25, .5], [.25, 1.3], [1, 1.8], [1.45, 2.7], [1.5, 3.5], [1.3, 3.5], [.9, 2.7], [0, 2.2]].map(p => new THREE.Vector2(...p)); // Awards
  box(g, 2.6, 3, 2.4, 0, .4, 0); box(g, 2.4, 1.9, 2.4, -2.6, -.15, 0); box(g, 2.4, 1.2, 2.4, 2.6, -.5, 0);
  add(cup, new THREE.LatheGeometry(pts.slice(0, 8), 40), ink); add(cup, new THREE.TorusGeometry(1.45, .07, 8, 48), ink, 0, 3.5, 0).rotation.x = Math.PI / 2;
  for (const x of [-1, 1]) { const h = ring(cup, .62, .11, x * 1.55, 2.6, 0); h.scale.x = .8 } cup.position.y = 1.95; g.add(cup); tick.push(t => cup.rotation.y = t * .7) }
{ const g = land(6), e = new THREE.Group(); box(e, 6, 3.9, .5, 0, 0, 0); // Contact: a letter
  for (const x of [-1, 1]) { const m = box(e, 3.55, .1, .1, x * 1.5, .85, .32, ink); m.rotation.z = x * .6 } e.position.y = 2.8; g.add(e); tick.push(t => { e.position.y = 2.8 + Math.sin(t * 1.3) * .25; e.rotation.y = Math.sin(t * .7) * .16 }) }

// The payment, failure marks, sparks and other traffic.
const ball = new THREE.Group(), spin = new THREE.Group(); scene.add(ball); ball.add(spin); const RAD = .62;
add(spin, new THREE.SphereGeometry(RAD, 32, 20), hot); add(ball, new THREE.SphereGeometry(RAD + .06, 32, 20), edge); 
for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) add(spin, new THREE.SphereGeometry(.16, 14, 10), new THREE.MeshBasicMaterial({ color: '#fff' }), x * .29, y * .29, z * .29); // spots, so you can see it roll
const wait = add(scene, new THREE.TorusGeometry(1.5, .1, 8, 48), flat); wait.visible = false;
const marks = many(new THREE.BoxGeometry(1.7, .3, .3), flat, MAX * 2), bits = many(new THREE.BoxGeometry(.24, .24, .24), flat, 48), others = many(new THREE.SphereGeometry(.26, 14, 10), ink, 26);
const sparks = Array.from({ length: 48 }, () => ({ p: V(), v: V(), t: 0 })), traffic = Array.from({ length: 26 }, () => ({ s: Math.random() * END, l: Math.random() * LANES | 0, v: rnd(3, 8) })); let spark = 0;
const burst = (p, n) => { for (let i = 0; i < n; i++) { const k = sparks[spark++ % 48]; k.p.copy(p); k.v.set(rnd(-7, 7), rnd(1, 10), rnd(-9, 5)); k.t = rnd(.5, .9) } };

// State. mode: dock (at a stop), ride (playing), fly (taken straight to a stop), fail (waiting to retry)
const panels = [...$('stage').children], links = [...$('route').children], seen = new Set();
let mode = 'dock', here = 0, s = 0, v = 0, lane = MID, pos = MID, retries = 0, tries = 0, rows = [], left = 0, full = 1, fly = null, clock = 0, on = true, vis = false, last = 0, raf = 0, W = 0, H = 0, shift = 0, taught = false;
const tell = t => { $('msg').textContent = t || `${seen.size} of 6 stops, ${retries} ${retries === 1 ? 'retry' : 'retries'}` };
const name = i => i ? NAMES[i - 1] : 'the start';
const setMode = m => { mode = m; hero.classList.toggle('riding', m !== 'dock') };
const dock = i => { here = i; s = hubAt(i); v = 0; lane = pos = MID; rows = []; tries = 0; fly = null; if (i) seen.add(i); setMode('dock');
  panels.forEach((p, k) => p.classList.toggle('on', k === i));
  links.forEach((a, k) => { a.classList.toggle('seen', seen.has(k + 1)); k + 1 === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current') });
  tell(seen.size === 6 ? `${retries} ${retries === 1 ? 'retry' : 'retries'}, and still charged once` : '') };
// Every row leaves one wire whole, and that wire is never more than two away from the last one.
const plan = leg => { const out = [], step = 23 - leg; let free = MID; for (let q = hubAt(leg) + (leg ? 32 : 40); q < hubAt(leg + 1) - 20; q += step) {
  const was = free; free = clamp(was + (Math.random() * 5 | 0) - 2, 0, LANES - 1); const rest = [0, 1, 2, 3, 4].filter(l => l !== free).sort((a, b) => (b === was) - (a === was) || Math.random() - .5);
  rest.slice(0, clamp(2 + (leg + Math.random() * 2 >> 1), 2, 4)).forEach(l => out.push({ l, s: q, open: 0, ov: 0, state: 0 })) } return out };
const ride = () => { if (mode !== 'dock') return; wake(); if (here === 6) { go(0, true); return } rows = plan(here); v = 0; setMode('ride');
  tell(taught ? `Next stop: ${name(here + 1)}` : touch ? 'Swipe sideways to change wires' : 'Left and right arrow keys change wires'); taught = true };
const go = (i, again) => { const a = s, b = hubAt(i); wait.visible = false; rows = [];
  if (still || !on) { dock(i); snap(); draw(); return }
  if (a === b) { dock(i); return } fly = { a, b, i, again, t: 0, T: clamp(Math.abs(b - a) / 190, .9, 2.2) }; lane = MID; setMode('fly'); tell(`On the way to ${name(i)}`); wake() };
const hop = d => { if (mode === 'ride') lane = clamp(lane + d, 0, LANES - 1) };
const fail = () => { burst(ball.position, 30); retries++; full = left = Math.min(1.5, .7 * 1.35 ** tries++); s = hubAt(here); v = 0; lane = pos = MID; rows = []; setMode('fail'); tell(`Wire snapped. Retry ${retries} from ${name(here)}`) };

const step = t => { clock += t; tick.forEach((f, i) => Math.abs(hubAt(i + 1) - s) < 130 && f(clock));
  if (mode === 'ride') { const goal = hubAt(here + 1), top = 22 + here * 1.6, was = s;
    v += (Math.max(4, top * Math.min(1, (goal - s) / 13)) - v) * Math.min(1, t * 4); s += v * t;
    const d = lane - pos; pos += Math.sign(d) * Math.min(Math.abs(d), t / .125);
    for (const r of rows) { const far = r.s - s; if (!r.state && far < 66) r.state = 1; if (r.state === 1 && far < 48) { r.state = 2; burst(wire(r.s, r.l), 4) }
      if (r.state === 2) { r.ov += ((1 - r.open) * 160 - r.ov * 13) * t; r.open = Math.max(0, r.open + r.ov * t);
        if (Math.round(pos) === r.l && s > r.s - GAP * .75 && was < r.s + GAP * .75) { fail(); break } } }
    rows = rows.filter(r => r.s > s - 14); if (mode === 'ride' && s >= goal - .15) { dock(here + 1); burst(ball.position, 14) } }
  else if (mode === 'fly') { fly.t += t; const k = clamp(fly.t / fly.T, 0, 1), was = s; s = fly.a + (fly.b - fly.a) * ease(k); v = (s - was) / t; pos += (MID - pos) * Math.min(1, t * 6); if (k === 1) { const again = fly.again; dock(fly.i); if (again) ride() } }
  else if (mode === 'fail' && (left -= t) <= 0) { const k = tries; setMode('dock'); ride(); tries = k; tell(`Retry ${retries} from ${name(here)}, still charged once`) }
  for (const o of traffic) { o.s += o.v * t; if (o.s > END) o.s = 0 }
  for (const k of sparks) if (k.t > 0) { k.t -= t; k.v.y -= 20 * t; k.p.addScaledVector(k.v, t) }
  place(t); look(1 - Math.exp(-t * (mode === 'dock' || mode === 'fail' ? 4 : 8))) };

const tmp = V();
const place = t => { wire(s, pos, ball.position); ball.position.y += RAD + (mode === 'ride' ? Math.sin(Math.abs(pos % 1) * Math.PI) * .7 : 0) + (spread(s) < .05 ? .12 : 0); ball.visible = mode !== 'fail'; spin.rotation.x -= v * t / RAD;
  wait.visible = mode === 'fail'; if (wait.visible) { wait.position.copy(ball.position); wait.quaternion.copy(cam.quaternion); wait.scale.setScalar(.35 + .75 * left / full) }
  wireMat.uniforms.time.value = clock; cuts.forEach((c, i) => { const r = rows[i];
    if (!r || !r.state) { c.set(-1, 0, 0, 0); put(marks, i * 2, 0, -999, 0, 0); put(marks, i * 2 + 1, 0, -999, 0, 0); return }
    c.set(r.l, r.s, Math.min(1.2, r.open), r.state === 1 ? 1 : 0); wire(r.s, r.l, tmp); const k = Math.min(1.25, r.open); for (const j of [0, 1]) put(marks, i * 2 + j, tmp.x, tmp.y + .75, tmp.z, k, k, k, j ? -.785 : .785) });
  sparks.forEach((k, i) => put(bits, i, k.p.x, k.p.y, k.p.z, k.t > 0 ? Math.min(1, k.t * 2) : 0, undefined, undefined, k.t * 9, k.t * 7));
  traffic.forEach((o, i) => { wire(o.s, o.l, tmp); put(others, i, tmp.x, tmp.y + .26, tmp.z, Math.abs(o.s - s) < 5 && mode !== 'dock' ? 0 : 1) }) };

// Camera: behind the payment on the move, turned towards the landmark at a stop.
const eye = V(), aim = V(), eyeTo = V(), aimTo = V(); let fov = 58;
const look = k => { const tall = W / H < 1.1, moving = mode === 'ride' || mode === 'fly', h = hubAt(here);
  if (moving) { const c = wire(s, pos, tmp); eyeTo.set(px(s - 9) * .45 + c.x * .55, py(s - 9) + 5.2, -s + (tall ? 11 : 9.5)); aimTo.set(px(s + 12) * .6 + c.x * .4, py(s + 12) + .4, -s - 12) }
  else if (here === 0) { eyeTo.set(px(0) - (tall ? 2 : 4), 4.2, tall ? 14 : 9.5); aimTo.set(px(0) + (tall ? 1 : -3.5), 1, -14) }
  else { const x = px(h), y = py(h); tall ? (eyeTo.set(x + .6, y + 4.6, -h + 13), aimTo.set(x + 3.6, y + 1.9, -h - 6)) : (eyeTo.set(x - 1.5, y + 4.3, -h + 10.5), aimTo.set(x + 1.2, y + 2.3, -h - 6)) }
  // The camera moves with the payment and only eases its offset, so speed never leaves it behind.
  const base = tmp.set(0, 0, -s); eyeTo.sub(base); aimTo.sub(base); eye.lerp(eyeTo, k); aim.lerp(aimTo, k); cam.position.copy(eye).add(base); cam.lookAt(aim.x, aim.y, aim.z + base.z);
  const f = (tall ? 70 : 56) + (moving ? clamp(Math.abs(v) * .22, 0, 16) : 0); fov += (f - fov) * k; cam.fov = fov;
  shift += ((moving || mode === 'fail' ? rideShift : dockShift) - shift) * k; cam.setViewOffset(W, H, 0, -shift, W, H); cam.updateProjectionMatrix() };
const snap = () => { place(.001); look(1) };
let rideShift = 0, dockShift = 0;
const draw = () => R.render(scene, cam);
const size = () => { hero.style.setProperty('--foot', document.querySelector('.foot').offsetHeight + 'px'); const r = cv.getBoundingClientRect(); W = r.width; H = r.height; if (!W) return; R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setSize(W, H, false);
  const y = q => document.querySelector(q).getBoundingClientRect(), a = y('#stage').bottom - r.top, b = H; // keep the scene inside the space the text leaves free
  rideShift = (y('.hero nav').bottom - r.top + b) / 2 - H / 2 - 10; dockShift = W / H < 1.1 ? (a + b) / 2 - H / 2 - 40 : H * .1; snap(); draw() };

const loop = t => { raf = 0; if (!on || !vis) return; step(clamp((t - last) / 1000, .001, .04)); last = t; draw(); raf = requestAnimationFrame(loop) };
const run = () => { if (!raf && on && vis) { last = performance.now(); raf = requestAnimationFrame(loop) } };
const label = () => $('pause').textContent = on ? 'Pause' : 'Play';
const wake = () => { if (!on) { on = true; label() } run() };

document.querySelectorAll('.go').forEach(b => b.addEventListener('click', ride));
addEventListener('keydown', e => { const k = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: 0, a: -1, d: 1, w: 0 }[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  if (k === undefined || !vis || e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input,textarea') || !on && mode !== 'dock') return; e.preventDefault(); if (e.repeat) return; mode === 'dock' ? ride() : k && hop(k) });
let from = null; // swipe sideways, or tap a side; vertical swipes still scroll the page
cv.addEventListener('pointerdown', e => { if (!e.button) from = { x: e.clientX, y: e.clientY, used: false } });
cv.addEventListener('pointermove', e => { if (!from) return; const d = e.clientX - from.x; if (Math.abs(d) > 34) { hop(Math.sign(d)); from.x = e.clientX; from.used = true } });
addEventListener('pointerup', e => { if (from && !from.used && e.target === cv && Math.abs(e.clientY - from.y) < 14) mode === 'dock' ? ride() : hop(e.clientX - cv.getBoundingClientRect().left < W / 2 ? -1 : 1); from = null });
cv.addEventListener('pointercancel', () => from = null);
links.forEach((a, i) => a.addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); go(i + 1) }));
$('pause').onclick = () => { on = !on; label(); run() };

const tint = () => { const c = getComputedStyle(cv), bg = c.backgroundColor, fg = c.color, dark = new THREE.Color(bg).r < .5; scene.background.set(bg); scene.fog.color.set(bg); wireMat.uniforms.bg.value.set(bg); wireMat.uniforms.ink.value.set(fg); ink.color.set(fg); edge.color.set(fg); paper.color.set(dark ? '#2b2b30' : '#fff'); if (W) draw() };
new MutationObserver(tint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', tint);
tint(); size(); tick.forEach(f => f(0)); { const o = new ResizeObserver(size); o.observe(hero); o.observe(document.querySelector('.foot')) } document.fonts && document.fonts.ready.then(size);
const back = $('map'); let heroSeen = true, endSeen = false; const pill = () => back.classList.toggle('off', heroSeen || endSeen);
new IntersectionObserver(([e]) => { vis = e.intersectionRatio > .4; heroSeen = e.isIntersecting; pill(); run() }, { threshold: [0, .4] }).observe(cv);
new IntersectionObserver(([e]) => { endSeen = e.isIntersecting; pill() }).observe(document.querySelector('.end'));
if (still) { on = false; label() }
}
}
