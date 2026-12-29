// The site is the game. You can look around the island building by building, or fly the plane and deliver a parcel to each one.
// Either way, what a building stands for opens in a panel on top of the world. The world itself is modelled in world.js.
// Without WebGL none of this runs, and index.html is an ordinary scrolling page.
{
const $ = id => document.getElementById(id), cv = $('net'), hero = document.querySelector('.hero'), html = document.documentElement;
const still = matchMedia('(prefers-reduced-motion:reduce)').matches, touch = matchMedia('(pointer:coarse)').matches;
const links = [...$('route').children], NAMES = links.map(a => a.textContent);

let world;
try { world = createWorld(cv, NAMES, touch) } catch (e) { hero.classList.add('flat'); console.info('Showing the plain page, because 3D is not available:', e.message) }
if (world) {
const { scene, cam, island, ground, plots, polar, kit, S, birds, makePlane, balloon, islet, cloud, stormMat, animate, setNight, setSun, draw, watch, snow, sun, fx, R, N, TURN, clamp, ease, mod } = world;
const HOT = '#ff4b14', GOLD = '#ffc531', BLUE = '#2767c4', TALL = [5.2, 5, 4.5, 3.2, 3.2, 3.6, 3.5, 3], phone = () => W / H < 1, tmp = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), dummy = new THREE.Object3D();
let W = 0, H = 0, clock = 0, last = 0, raf = 0, on = !still, playing = false;

// The panel. Every section of the page moves into it, and one is shown at a time.
const panel = $('panel'), read = $('read'), rooms = links.map(a => document.querySelector(a.hash));
rooms.forEach(r => { r.hidden = true; read.append(r) }); $('content').remove(); html.classList.add('app');
let room = -1;
const show = (i, note, button) => { room = i; rooms.forEach((r, j) => r.hidden = j !== i); links.forEach((a, j) => j === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); $('cardN').textContent = note; $('keep').textContent = button; $('shut').textContent = playing ? 'Exit game' : 'Close'; panel.setAttribute('aria-label', NAMES[i]); panel.hidden = false; html.classList.add('reading'); $('got').hidden = true; read.scrollTop = 0; read.focus({ preventScroll: true }) };
const hide = () => { room = -1; panel.hidden = true; html.classList.remove('reading'); links.forEach(a => a.removeAttribute('aria-current')); if (panel.contains(document.activeElement)) document.activeElement.blur() };
const address = i => { try { history.replaceState(null, '', i < 0 ? location.pathname + location.search : links[i].hash) } catch { } };

// Camera rig: everything sets a goal, and the camera eases towards it. shift moves the subject into the space the text leaves free.
const camP = new THREE.Vector3(), camL = new THREE.Vector3(), goalP = new THREE.Vector3(), aim = new THREE.Vector3(), shift = { x: 0, y: 0 }, free = { x: 0, y: 0, w: 1, h: 1 }; let fov = 32, goalFov = 32;
const per = f => 2 * Math.tan(f * Math.PI / 360) / H, fit = (w, h, f = 32) => Math.max(w / (free.w * per(f)), h / (free.h * per(f)));
const measure = () => { const r = cv.getBoundingClientRect(), box = (x0, y0, x1, y1) => Object.assign(free, { x: (x0 + x1) / 2 - W / 2, y: (y0 + y1) / 2 - H / 2, w: Math.max(80, x1 - x0), h: Math.max(80, y1 - y0) }), top = playing ? 64 : hero.querySelector('nav').getBoundingClientRect().bottom;
  if (room >= 0 || painting) { const q = (painting ? $('paint') : panel).getBoundingClientRect(), foot = playing ? H - 10 : document.querySelector('.foot').getBoundingClientRect().top; q.width > W * .8 ? box(0, top, W, q.top) : box(0, top, q.left, foot) }
  else if (playing) box(0, 0, W, H); else { const t = $('intro').getBoundingClientRect(), foot = document.querySelector('.foot').getBoundingClientRect().top; phone() ? box(0, t.bottom, W, foot + 10) : box(W * .42, top - 10, W * .995, foot + 40) } return r };
const atBuilding = a => { const h = 1.9, d = fit(5.6, 6.4), e = .24; aim.copy(polar(a, 6.4, h + .35)); goalP.copy(polar(a + .3 * d / (d + 6), 6.4 + d * Math.cos(e), h + d * Math.sin(e))) ; goalFov = 32 };
const atHome = a => { const d = phone() ? fit(20.5, 13) : fit(22.5, 14.5), e = .34; aim.set(0, .2, 0); goalP.copy(polar(a, d * Math.cos(e), d * Math.sin(e))); goalFov = 32 };
const rig = k => { scene.fog.near = Math.max(75, camP.length() + 12); scene.fog.far = scene.fog.near + 185; camP.lerp(goalP, k); camL.lerp(aim, Math.min(1, k * 1.15)); shift.x += (free.x - shift.x) * k; shift.y += (free.y - shift.y) * k; fov += (goalFov - fov) * k; cam.fov = fov; cam.aspect = W / H; cam.setViewOffset(W, H, -shift.x, -shift.y, W, H); cam.position.copy(camP); cam.lookAt(camL) };

// Name tags stand over the buildings, or over the rings during the game.
const tags = []; const makeTags = () => NAMES.forEach((text, i) => { const c = document.createElement('canvas'), x = c.getContext('2d'), f = '600 60px Grotesk,system-ui,sans-serif'; x.font = f; c.width = Math.ceil(x.measureText(text).width) + 68; c.height = 104; x.font = f; x.fillStyle = '#111113'; x.beginPath(); x.roundRect(0, 0, c.width, 104, 52); x.fill(); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.fillText(text, 34, 55); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (tags[i]) { tags[i].material.map.dispose(); tags[i].material.map = t } else { tags[i] = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, fog: false, transparent: true })); tags[i].renderOrder = 5; tags[i].layers.set(1); scene.add(tags[i]) } tags[i].userData.r = c.width / 104 });
const setTags = () => tags.forEach((s, i) => { const h = playing ? .5 : .62; s.scale.set(h * s.userData.r, h, 1); if (playing) s.position.copy(drops[i]).setY(drops[i].y + 1.55); else s.position.set(plots[i][0], TALL[i] + .75, plots[i][1]); s.visible = playing ? !done.has(i) && state !== 'card' : room < 0 && !painting && rise <= 0 });

// Look-around mode. p is the camera's place around the island, counted in buildings. The page opens between two of them and drifts slowly.
const tour = { g: new THREE.Group() }, jet = { g: new THREE.Group() }; tour.g.scale.setScalar(.42); tour.g.rotation.order = 'YZX'; scene.add(tour.g);
let p = -.42, v = 0, goal = null, drag = null, painting = false, rise = 0, roll = 0, party = 0, erupt = 0, snowing = false;
const open = i => { if (playing) quit(); stopPaint(); let d = mod(i - p, N); if (d > N / 2) d -= N; goal = p + d; show(i, `${i + 1} of ${N}`, 'Next building'); address(i); arrange(); if (still) p = goal; wake() };
const close = () => { hide(); stopPaint(); goal = null; address(-1); arrange(); wake() };
const step = t => { clock += t; if (goal !== null) { const d = goal - p; v += (clamp(d * 3.2, -3, 3) - v) * Math.min(1, t * 7); p += v * t; if (Math.abs(d) < .002 && Math.abs(v) < .02) { p = goal; v = 0; goal = null } } else if (!drag) { const turn = room < 0 && !painting ? hold.r - hold.l : 0; v += ((turn ? turn * 1.5 : room < 0 && on ? .035 : 0) - v) * Math.min(1, t * (turn ? 6 : 2.5)); p += v * t }
  extras(t); settle(1 - Math.exp(-t * 3.6)) };
const settle = k => { animate(clock); setSun(p * TURN - .75); painting ? atPlane(p * TURN) : room >= 0 ? atBuilding(p * TURN) : atHome(p * TURN);
  if (painting) { tour.g.position.copy(polar(p * TURN, 17, 8)); tour.g.rotation.set(Math.sin(clock * .8) * .3, p * TURN + .5 + Math.sin(clock * .5) * .7, .1) } else { const q = clock * .32; tour.g.position.copy(polar(q, 10.2 + Math.sin(q * 1.7), 5.6 + Math.sin(q * 2.3) * .7)); tour.g.rotation.set(-.32 - ease(roll) * Math.PI * 4, q, Math.cos(q * 2.3) * .06) }
  tour.prop.rotation.x = clock * 34; rig(k); setTags() };
const atPlane = a => { const d = fit(2.5, 2.1); aim.copy(polar(a, 17, 8.05)); goalP.copy(polar(a, 17 + d * .8, 8 + d * .6)); goalFov = 32 };

// Snow, parties, eruptions and the island coming back after a reboot. These run in both modes.
const flakes = new THREE.InstancedMesh(new THREE.SphereGeometry(.045, 6, 5), new THREE.MeshBasicMaterial({ color: '#fff' }), 420), flake = Array.from({ length: 420 }, (_, i) => { const a = i * 2.4, r = Math.sqrt(i / 420) * 13; return [Math.sin(a) * r, (i * 7.3) % 13, Math.cos(a) * r, .8 + (i % 5) * .14] }); flakes.frustumCulled = false; flakes.visible = false; scene.add(flakes);
const extras = t => { snow.value += ((snowing ? 1 : 0) - snow.value) * Math.min(1, t * .7); flakes.visible = snowing || snow.value > .25;
  if (flakes.visible) { flake.forEach((f, i) => { const y = 11 - (f[1] + clock * f[3]) % 13; dummy.position.set(f[0] + Math.sin(clock * .8 + i) * .4, y, f[2] + Math.cos(clock * .7 + i) * .4); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(snowing ? 1 : snow.value); dummy.updateMatrix(); flakes.setMatrixAt(i, dummy.matrix) }); flakes.instanceMatrix.needsUpdate = true }
  roll = roll > 0 ? Math.max(0, roll - t * .75) : 0; rise = Math.max(0, rise - t / 1.8); island.position.y = -17 * ease(rise);
  if (erupt > 0) { erupt -= t; for (let i = 0; i < 2; i++) pop(tmp.set(0, 5.6, 0), 1, [HOT, GOLD, '#ff8a3c', '#3b3230'], 1.6, 5, 1.7, 4.5) }
  if (party > 0) { party -= t; sun.color.setHSL(clock * .35 % 1, .85, .6); if (Math.random() < .5) pop(polar(Math.random() * 7, 3 + Math.random() * 6, 7), 2, [HOT, GOLD, BLUE, '#fff', '#ff7a9c'], 1.4, 2.4, 1.2); if (party <= 0) setNight(night) }
  bit.forEach((b, i) => { if (b.t > 0) { b.t -= t; b.v.y -= b.g * t; b.p.addScaledVector(b.v, t) } dummy.position.copy(b.p); dummy.rotation.set(b.t * 8, b.t * 6, 0); dummy.scale.setScalar(clamp(b.t * 2, 0, 1) * b.s); dummy.updateMatrix(); bits.setMatrixAt(i, dummy.matrix) }); bits.instanceMatrix.needsUpdate = true };

// The game. You steer freely, fly through each building's ring to deliver its parcel, collect coins and avoid storms.
const G = new THREE.Group(); G.visible = false; island.add(G); jet.g.scale.setScalar(.27); jet.g.rotation.order = 'YZX'; G.add(jet.g);
const drops = plots.map(([x, z]) => new THREE.Vector3(x * 1.32, 2.7, z * 1.32)), hotGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(HOT).multiplyScalar(1.7) });
const gates = drops.map(d => { const g = new THREE.Mesh(new THREE.TorusGeometry(1.05, .075, 14, 56), hotGlow); g.position.copy(d); G.add(g); return g });
const coins = []; for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) { const f = Math.sin((j + .5) / 4 * Math.PI); coins.push(polar((i + .26 + j * .16) * TURN, 8.9 + (i % 2 ? 1.5 : -.3) * f, 2.6 + f * (i % 3) * .8)) } for (let j = 0; j < 6; j++) coins.push(polar(j / 6 * Math.PI * 2, 2.7, 6.6));
const far = [[.5, 17, 1.4], [2.8, 19, -.6], [5.1, 17.5, 2.4]].map(([a, r, y], n) => { const o = polar(a * TURN, r, y); islet(o, n, G); for (let j = 0; j < 2; j++) coins.push(new THREE.Vector3(o.x + (j - .5) * 2.6, o.y + (n ? 2.8 : 5), o.z)); return { o, r: 2.6, y: y + .3 } });
const balloons = [[1.5, 14, 5, HOT], [4, 15, 3.4, BLUE], [6, 16, 6.4, GOLD]].map(([a, r, y, c]) => { const m = balloon(c, G); m.position.copy(polar(a * TURN, r, y)); return { m, y } });
const coinMesh = new THREE.InstancedMesh(new THREE.LatheGeometry([[0, -.02], [.19, -.02], [.205, -.045], [.25, -.045], [.265, 0], [.25, .045], [.205, .045], [.19, .02], [0, .02]].map(q => new THREE.Vector2(...q)), 32), new THREE.MeshStandardMaterial({ color: '#ffbe38', metalness: 1, roughness: .22, emissive: '#c97800', emissiveIntensity: .45 }), coins.length); coinMesh.frustumCulled = false; coinMesh.castShadow = true; G.add(coinMesh);
const storms = [[.2, 11.6, 2.6, .13], [2.7, 11, 3.6, -.1], [4.8, 11.8, 2.2, .11], [1.4, 4.6, 6.3, .2], [5.4, 7.2, 5.6, -.16]].map(([a, r, y, w]) => { const g = cloud(new THREE.Vector3(), .62, 5, stormMat, G, .62), b = kit(1); b.box(.1, .5, .06, S.lamp, .08, -.6, 0, 0, 0, .5).box(.1, .5, .06, S.lamp, .1, -.95, 0, 0, 0, -.45).box(.1, .45, .06, S.lamp, .05, -1.25, 0, 0, 0, .5); const bolt = b.mesh(g); bolt.castShadow = false; return { g, bolt, a, r, y, w } });
const arrow = new THREE.Mesh(new THREE.ConeGeometry(.085, .42, 20), new THREE.MeshStandardMaterial({ color: HOT, emissive: HOT, emissiveIntensity: .35, roughness: .5 })); G.add(arrow);
const bits = new THREE.InstancedMesh(new THREE.BoxGeometry(.12, .12, .12), new THREE.MeshBasicMaterial(), 260), bit = Array.from({ length: 260 }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), t: 0, g: 5, s: 1 })); let bitN = 0; bits.frustumCulled = false; bits.setColorAt(0, new THREE.Color('#fff')); island.add(bits);
const pop = (o, n, colors, f = 3, g = 5, s = 1, up = 0) => { for (let i = 0; i < n; i++) { const j = bitN++ % bit.length, b = bit[j]; b.p.copy(o); b.v.set(Math.random() - .5, Math.random() - .3, Math.random() - .5).multiplyScalar(f * 2); b.v.y += up; b.t = .6 + Math.random() * .7; b.g = g; b.s = s; bits.setColorAt(j, new THREE.Color(colors[i % colors.length])) } bits.instanceColor.needsUpdate = true };
const boxes = NAMES.map(() => { const g = new THREE.Group(), k = kit(1), c = kit(1); k.box(.5, .42, .5, S.cardboard, 0, 0, 0).box(.52, .44, .1, S.hot, 0, 0, 0).mesh(g); c.add(new THREE.SphereGeometry(.8, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), S.white, 0, 1, 0); for (const [x, z] of [[-.7, 0], [.7, 0], [0, .7], [0, -.7]]) c.box(.015, 1, .015, S.dark, x / 2, .6, z / 2, z * .75, 0, -x * .75); c.mesh(g); g.scale.setScalar(.8); g.visible = false; G.add(g); return g });

const P = new THREE.Vector3(), D = new THREE.Vector3(), hold = { l: 0, r: 0, u: 0, d: 0, b: 0 }, stick = { id: null, x: 0, y: 0, ox: 0, oy: 0 };
let state = 'fly', head = 0, tilt = 0, bank = 0, ix = 0, iy = 0, speed = 0, fuel = 1, time = 0, retries = 0, got = new Set(), done = new Set(), wait = 0, safe = 0, spawnAt = null, card = 0, toastT = 0, blink = false;
const START = { p: polar(-.5 * TURN, 20, 5.2) }, facing = o => Math.atan2(o.z, -o.x); START.h = facing(START.p); // facing: the heading that points from o to the middle
const clockText = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`, put = (id, s) => { if ($(id).textContent !== s) $(id).textContent = s };
let audio = null, sound = false; const beep = (f, d = .12, type = 'triangle', to = f) => { if (!sound) return; audio = audio || new AudioContext(); const o = audio.createOscillator(), g = audio.createGain(), n = audio.currentTime; o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(to, n + d); g.gain.setValueAtTime(.12, n); g.gain.exponentialRampToValueAtTime(.001, n + d); o.connect(g).connect(audio.destination); o.start(); o.stop(n + d) };
let toastOff = 0; const toast = (t, s = 2.4) => { $('toast').textContent = t; $('toast').classList.add('on'); toastT = s; clearTimeout(toastOff); toastOff = setTimeout(() => $('toast').classList.remove('on'), s * 1000) };
if (world.software && new URLSearchParams(location.search).get('graphics') !== 'high') setTimeout(() => toast('Your browser is not using your graphics card, so this is the simple version. Turn on hardware acceleration in its settings.', 9), 1200); // a page cannot switch that setting on
world.advice.slow = () => { try { if (localStorage.getItem('island-gpu-note')) return; localStorage.setItem('island-gpu-note', 1) } catch (e) { } world.advice.slow = null; toast('Running on built-in graphics. If this laptop has a separate graphics card, set your browser to High performance in Windows Settings, Display, Graphics.', 10) }; // once, and only if it runs slowly
const hud = () => { put('hP', `${done.size}/${N}`); put('hC', `${got.size}/${coins.length}`); put('hT', clockText(time)); $('fuel').style.transform = `scaleX(${fuel.toFixed(2)})` };
const place = s => { P.copy(s.p); head = s.h; tilt = bank = ix = iy = 0; speed = 3; chase(); rig(1) };
const chase = () => { D.set(Math.cos(head) * Math.cos(tilt), Math.sin(tilt), -Math.sin(head) * Math.cos(tilt)); goalP.copy(P).addScaledVector(D, -3); goalP.y += 1.05; if (Math.hypot(goalP.x, goalP.z) < 10.4) goalP.y = Math.max(goalP.y, ground(goalP.x, goalP.z) + .5); aim.copy(P).addScaledVector(D, 2.6); aim.y += .35; goalFov = (phone() ? 72 : 56) + (speed > 5 ? 9 : 0) };
const begin = () => { if (document.activeElement) document.activeElement.blur(); window.focus(); hide(); stopPaint(); rise = 0; address(-1); playing = true; fx.stats.blur = still ? 0 : .7; html.classList.add('playing'); G.visible = true; tour.g.visible = false; birds.forEach(b => b.visible = false); gates.forEach(g => g.visible = true); boxes.forEach(b => b.visible = false); got = new Set(); done = new Set(); time = retries = 0; fuel = 1; safe = 1; blink = false; state = 'fly'; spawnAt = START; $('end').hidden = true; setSun(-.5 * TURN - .75); on = true; label(); measure(); shift.x = shift.y = 0; place(START); fov = goalFov; hud(); toast(touch ? 'Drag anywhere to steer. Fly through the orange rings.' : 'Steer with WASD or the arrow keys. Fly through the orange rings.', 5); run() };
const quit = () => { if (!playing) return; playing = false; fx.stats.blur = 0; state = 'fly'; hide(); G.visible = false; tour.g.visible = true; birds.forEach(b => b.visible = true); html.classList.remove('playing'); $('end').hidden = true; for (const k in hold) hold[k] = 0; stick.id = null; stick.x = stick.y = 0; $('knob').hidden = true; p = done.size ? card : -.42; v = 0; goal = null; if (still) { on = false; label() } arrange(); wake() };
const resume = () => { if (state !== 'card') return; hide(); measure(); if (done.size === N) { finish(); return } const a = card * TURN, o = polar(a, 9.9, 3.1); let near = 0, nd = 1e9; drops.forEach((d, i) => { const x = d.distanceTo(o) + (mod(i - card, N) > N / 2 ? .5 : 0); if (!done.has(i) && x < nd) { nd = x; near = i } });
  spawnAt = { p: o, h: mod(near - card, N) <= N / 2 ? a : a + Math.PI }; shift.x = shift.y = 0; place(spawnAt); state = 'fly'; safe = 1.2; blink = false; hold.b = 0 };
const finish = () => { state = 'end'; let best = 0; try { best = +localStorage.getItem('island-best') || 0; if (!best || time < best) localStorage.setItem('island-best', time.toFixed(1)) } catch { } const fresh = !best || time < best;
  $('endText').textContent = `${clockText(time)} on the clock, ${got.size} of ${coins.length} coins, ${retries} ${retries === 1 ? 'retry' : 'retries'}. Every parcel arrived exactly once.`; $('endBest').textContent = (fresh ? 'That is your best time so far.' : `Your best time is ${clockText(best)}.`) + (got.size < coins.length ? ` Can you find all ${coins.length} coins?` : ''); $('deck2').textContent = `See your ${owned.size} cards`; $('end').hidden = false; $('again').focus({ preventScroll: true }); for (let i = 0; i < 3; i++) pop(polar(i * 2, 4, 6), 30, [HOT, GOLD, BLUE, '#fff'], 4);[523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, .25), i * 110)) };
const crash = why => { pop(P, 26, [HOT, '#fff', '#777f95']); retries++; state = 'down'; wait = 1; toast(`${why} Retry ${retries}, and no parcel was lost.`, 2.6); beep(260, .4, 'sawtooth', 60) };
const deliver = i => { done.add(i); card = i; state = 'card'; stick.id = null; stick.x = stick.y = 0; $('knob').hidden = true; for (const k in hold) hold[k] = 0; gates[i].visible = false; boxes[i].visible = true; boxes[i].userData.t = 0; pop(drops[i], 18, [GOLD, '#fff', HOT]); beep(660, .2, 'triangle', 990); fuel = 1; $('toast').classList.remove('on'); show(i, `Parcel ${done.size} of ${N} delivered`, done.size === N ? 'Finish' : 'Keep flying'); $('got').hidden = !earn(i, false); measure() };

const flyStep = t => { clock += t; animate(clock); extras(t); toastT -= t;
  storms.forEach((s, i) => { s.g.position.copy(polar(s.a * TURN + clock * s.w, s.r, s.y + Math.sin(clock + i) * .3)); s.bolt.visible = Math.sin(clock * 5 + i * 2) > .1 });
  balloons.forEach((b, i) => b.m.position.y = b.y + Math.sin(clock * .6 + i * 2) * .4);
  for (const o of [...balloons.map(b => b.m), ...storms.map(s => s.g), coinMesh]) o.visible = state !== 'card'; // nothing drifts in front of the building you are reading about
  const mx = clamp(hold.r - hold.l + stick.x, -1, 1), my = clamp(hold.u - hold.d + stick.y, -1, 1);
  if (state === 'fly') { time += t; safe = Math.max(0, safe - t); let tx = mx;
    if (Math.hypot(P.x, P.z) > 25) { const want = facing(P), d = Math.atan2(Math.sin(want - head), Math.cos(want - head)); if (Math.abs(d) > .5) tx = -Math.sign(d); if (toastT <= 0) toast('Turning back to the island', 1.5) }
    ix += (tx - ix) * Math.min(1, t * 6); iy += (my - iy) * Math.min(1, t * 6); head -= ix * 2 * t; tilt += (iy * .62 - tilt) * Math.min(1, t * 4); bank += (ix * .85 - bank) * Math.min(1, t * 6);
    const boost = hold.b && fuel > .02; fuel = clamp(fuel + (boost ? -.42 : .07) * t, 0, 1); speed += ((boost ? 7.2 : 4) - speed) * Math.min(1, t * 3);
    D.set(Math.cos(head) * Math.cos(tilt), Math.sin(tilt), -Math.sin(head) * Math.cos(tilt)); P.addScaledVector(D, speed * t); P.y = clamp(P.y, -2.5, 10); if (boost) pop(tmp.copy(P).addScaledVector(D, -.55), 1, ['#fff'], .12, 0, .3);
    if (Math.hypot(P.x, P.z) < 10) { const g = ground(P.x, P.z); if (g - P.y > .2 && !safe) return crash('Bumpy landing.'); if (P.y < g + .4) { P.y += (g + .4 - P.y) * Math.min(1, t * 14); tilt = Math.max(tilt, .12) } }
    if (!safe) { for (let i = 0; i < N; i++) if (Math.hypot(P.x - plots[i][0], P.z - plots[i][1]) < .95 && P.y < TALL[i]) return crash('That was a building.');
      for (const s of storms) if (P.distanceTo(s.g.position) < .95) return crash('Struck by a storm.'); for (const b of balloons) if (P.distanceTo(b.m.position) < 1.35) return crash('That was a balloon.'); for (const f of far) if (Math.hypot(P.x - f.o.x, P.z - f.o.z) < f.r && P.y < f.y && P.y > f.y - 3.5) return crash('Bumpy landing.') }
    if (tmp.copy(far[0].o).setY(far[0].o.y + 4).distanceTo(P) < 2.1 && earn('light')) { pop(P, 24, [GOLD, '#fff']); beep(523, .4, 'triangle', 1047) }
    coins.forEach((c, i) => { if (!got.has(i) && P.distanceTo(c) < .8) { got.add(i); fuel = Math.min(1, fuel + .15); pop(c, 5, [GOLD], 1.5); beep(880, .1, 'triangle', 1320) } });
    for (let i = 0; i < N; i++) if (!done.has(i) && P.distanceTo(drops[i]) < 1.3) { deliver(i); break } }
  else if (state === 'down' && (wait -= t) <= 0) { place(spawnAt); safe = 1.8; blink = true; state = 'fly' }
  else if (state === 'card') { ix *= .9; bank *= .94; tilt *= .94 }
  const J = jet.g; J.visible = (state === 'fly' || state === 'end') && (safe <= 0 || !blink || Math.sin(clock * 26) > -.4); J.position.copy(P); J.rotation.set(bank, head, tilt); jet.prop.rotation.x = clock * 34;
  let near = null, nd = 1e9; gates.forEach((g, i) => { if (done.has(i)) return; g.rotation.y = Math.atan2(P.x - drops[i].x, P.z - drops[i].z); g.scale.setScalar(1 + Math.sin(clock * 4 + i) * .05); const d = P.distanceTo(drops[i]); if (d < nd) { nd = d; near = drops[i] } });
  arrow.visible = !!near && state === 'fly' && nd > 2.5; if (arrow.visible) { tmp.copy(near).sub(P).normalize(); arrow.position.copy(P).addScaledVector(tmp, .35); arrow.position.y += .75; arrow.quaternion.setFromUnitVectors(UP, tmp) }
  coins.forEach((c, i) => { dummy.position.copy(c); dummy.rotation.set(Math.PI / 2, 0, clock * 2.4 + i * .4); dummy.scale.setScalar(got.has(i) ? 0 : 1); dummy.updateMatrix(); coinMesh.setMatrixAt(i, dummy.matrix) }); coinMesh.instanceMatrix.needsUpdate = true;
  boxes.forEach((b, i) => { if (!b.visible) return; const k = (b.userData.t += t) / 1.7, x = plots[i][0] * 1.32, z = plots[i][1] * 1.32; b.position.set(x, ground(x, z) + .18 + 2.2 * Math.max(0, 1 - k), z); b.children[1].visible = k < 1 });
  if (state === 'card') atBuilding(card * TURN); else if (state === 'end') { goalP.copy(polar(clock * .12, phone() ? 38 : 27, 15)); aim.set(0, 0, 0); goalFov = 48 } else chase();
  rig(1 - Math.exp(-t * (state === 'fly' ? 6.5 : 2.6))); setTags(); hud() };

// Controls.
// Keys are matched by their place on the keyboard first, so WASD works on any layout or language.
const KEYS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'b', ShiftLeft: 'b', ShiftRight: 'b' }, LETTERS = { a: 'l', d: 'r', w: 'u', s: 'd', ' ': 'b', Shift: 'b' };
const keyOf = e => KEYS[e.code] || KEYS[e.key] || LETTERS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
addEventListener('keydown', e => { if (!e.key || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return; const k = keyOf(e), arrow = e.key.startsWith('Arrow'), at = e.target.matches ? e.target : document.body;
  if (e.key === 'Escape') { if (!playing) { if (room >= 0 || painting) close() } else state === 'card' ? resume() : quit(); return }
  if (!k) return; const flying = playing && (state === 'fly' || state === 'down');
  if (!flying && at.matches(arrow ? 'input,#wing' : 'input:not([type=radio],[type=checkbox],[type=range])')) return; // typing, not steering
  if (flying) { if (k === 'b' && at.matches('button,a')) return; e.preventDefault(); hold[k] = 1; return }
  if (playing || painting || k === 'b') return;
  if (arrow || room >= 0 || still) { if ((k === 'l' || k === 'r') && !e.repeat) { e.preventDefault(); walk(k === 'r' ? 1 : -1) } else if (k === 'd' && !arrow && room >= 0) close(); else if (k === 'u' && !arrow && room < 0) open(mod(Math.round(p), N)); return }
  if (k === 'u') { if (!e.repeat) open(mod(Math.round(p), N)) } else if (k !== 'd') { hold[k] = 1; goal = null; wake() } }); // A and D turn the island, W goes in, S comes back out
addEventListener('keyup', e => { const k = e.key && keyOf(e); if (k) hold[k] = 0 }); addEventListener('blur', () => { for (const k in hold) hold[k] = 0 });
const walk = d => open(mod(room >= 0 ? room + d : d > 0 ? Math.ceil(p) : Math.floor(p), N));

cv.addEventListener('pointerdown', e => { if (e.button) return;
  if (!playing) { if (!drag) drag = { id: e.pointerId, x: e.clientX, x0: e.clientX, y0: e.clientY, t: performance.now(), v: 0 }; return }
  if (stick.id !== null) return; if (state === 'card') resume(); if (state !== 'fly' && state !== 'down') return; Object.assign(stick, { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 }); cv.setPointerCapture(e.pointerId); const n = $('knob'); n.hidden = false; n.style.left = e.clientX + 'px'; n.style.top = e.clientY + 'px'; n.firstElementChild.style.translate = '0 0' });
cv.addEventListener('pointermove', e => {
  if (e.pointerId === stick.id) { let x = (e.clientX - stick.ox) / 52, y = (e.clientY - stick.oy) / 52; const m = Math.max(1, Math.hypot(x, y)); x /= m; y /= m; stick.x = Math.abs(x) < .1 ? 0 : x; stick.y = Math.abs(y) < .12 ? 0 : -y; $('knob').firstElementChild.style.translate = `${x * 40}px ${y * 40}px`; return }
  if (!drag) { if (!playing) cv.style.cursor = hit(e) !== -1 ? 'pointer' : ''; return } if (e.pointerId !== drag.id || Math.abs(e.clientX - drag.x0) < 8 && !drag.on) return;
  if (!drag.on) { drag.on = true; cv.setPointerCapture(drag.id); goal = null; hero.classList.add('drag') } const now = performance.now(), d = -(e.clientX - drag.x) / Math.min(W, 900) * 2.6; drag.v = d / Math.max(.008, (now - drag.t) / 1000); drag.x = e.clientX; drag.t = now; p += d; v = clamp(drag.v, -3, 3); wake() });
const letGo = e => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; $('knob').hidden = true }
  if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; hero.classList.remove('drag'); if (d.on) { if (performance.now() - d.t > 120) v = 0; if (room >= 0) open(mod(Math.round(p + v * .25), N)) } else if (e.type === 'pointerup') { const i = hit(e); if (painting) return; if (i >= 0) open(i); else if (i === -2) { roll = 1; wake() } else if (i === -3) wakeMountain() } };
cv.addEventListener('pointerup', letGo); cv.addEventListener('pointercancel', letGo);
const hit = e => { let best = -1, bd = phone() ? 46 : 70; plots.forEach(([x, z], i) => { for (const y of [1.2, TALL[i] * .7, TALL[i] + .75]) { tmp.set(x, y, z).project(cam); const d = Math.hypot((tmp.x + 1) / 2 * W - e.clientX, (1 - tmp.y) / 2 * H - e.clientY); if (d < bd) { bd = d; best = i } } }); if (room >= 0) return best;
  const to = o => { tmp.copy(o).project(cam); return Math.hypot((tmp.x + 1) / 2 * W - e.clientX, (1 - tmp.y) / 2 * H - e.clientY) }; if (to(tour.g.position) < 34) return -2; const m = Math.min(to({ x: 0, y: 3, z: 0 }), to({ x: 0, y: 4.6, z: 0 })); return m < (phone() ? 34 : 60) && m < bd ? -3 : best }; // what is under the pointer: a building, -2 the plane, -3 the mountain
$('boost').addEventListener('pointerdown', e => { e.preventDefault(); hold.b = 1; $('boost').setPointerCapture(e.pointerId) }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) $('boost').addEventListener(n, () => hold.b = 0);

$('fly').onclick = $('play').onclick = $('again').onclick = begin; $('look').onclick = () => open(0); $('exit').onclick = $('exit2').onclick = quit; $('shut').onclick = () => playing ? quit() : close(); $('keep').onclick = () => playing ? resume() : walk(1);
$('sound').onclick = () => { sound = !sound; $('sound').textContent = sound ? 'Sound on' : 'Sound off'; beep(660) };
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return; const i = links.findIndex(l => l.hash === a.hash); e.preventDefault(); if (i >= 0) open(i); else { quit(); close() } }); // links inside the site open buildings
addEventListener('hashchange', () => { const i = links.findIndex(l => l.hash === location.hash); if (i >= 0) open(i) });

// Frames and size.
const loop = t => { raf = 0; const ms = t - last, d = clamp(ms / 1000, .001, .04); last = t; if (ms > 0 && ms < 200) watch(ms); playing ? flyStep(d) : step(d); draw(); if (on || !calm()) raf = requestAnimationFrame(loop) };
const calm = () => goal === null && !drag && Math.abs(v) < .01 && camP.distanceTo(goalP) < .02; // paused: stop drawing once the camera has arrived
const run = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop) } };
const wake = () => { if (still && !playing) { settle(1); draw() } else run() };
const label = () => $('pause').textContent = on ? 'Pause' : 'Play';
const arrange = () => { if (W) measure() };
const size = () => { W = cv.clientWidth; H = cv.clientHeight; if (!W || !H) return; world.size(W, H); measure(); if (playing) { rig(1) } else settle(1); draw() };
$('pause').onclick = () => { on = !on; label(); if (on) run() };

// Day or night follows the visitor's light or dark setting, until they press the button.
const dark = matchMedia('(prefers-color-scheme:dark)'); let night = null;
const tint = () => { const n = html.dataset.theme ? html.dataset.theme === 'dark' : dark.matches; if (n === night) return; night = n; setNight(n); $('day').textContent = n ? 'Day' : 'Night'; if (W) wake() };

// Paint: visitors draw on the wings and pick a body colour. It stays in their own browser.
const art = document.createElement('canvas'); art.width = 1024; art.height = 222; const artTex = new THREE.CanvasTexture(art); artTex.colorSpace = THREE.SRGBColorSpace; artTex.anisotropy = 4;
const wing = $('wing'), pen = wing.getContext('2d', { willReadFrequently: true }), undo = []; let ink = '#111113', nib = 22, bodyColor = HOT, line = null; wing.width = art.width; wing.height = art.height;
const keepArt = () => { try { localStorage.setItem('island-plane', JSON.stringify([bodyColor, art.toDataURL()])) } catch { } }, showArt = () => { const c = art.getContext('2d'); c.clearRect(0, 0, 1024, 222); c.drawImage(wing, 0, 0); artTex.needsUpdate = true; if (!raf) wake() };
const dress = c => { bodyColor = c; for (const q of [tour, jet]) { q.g.traverse(o => o.geometry && o.geometry.dispose()); q.g.clear(); const m = makePlane(c, artTex); q.g.add(m.g); q.prop = m.prop } $('wing').style.setProperty('--tip', c) };
const pick = (box, list, set, name) => { list.forEach(([label, value], i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', label); b.setAttribute('aria-pressed', i === 0); if (name === 'dot') b.style.setProperty('--d', value / 2 + 'px'); else b.style.setProperty('--c', value); b.onclick = () => { [...box.children].forEach(x => x.setAttribute('aria-pressed', x === b)); set(value) }; box.append(b) }) };
pick($('inks'), [['Black', '#111113'], ['Orange', HOT], ['Yellow', '#ffc531'], ['Green', '#2f9a60'], ['Blue', BLUE], ['Pink', '#ff7a9c'], ['White', '#ffffff']], v => ink = v); pick($('nibs'), [['Medium brush', 22], ['Thin brush', 9], ['Thick brush', 48]], v => nib = v, 'dot');
pick($('bodies'), [['Orange body', HOT], ['Blue body', BLUE], ['Green body', '#2f7d4f'], ['Yellow body', '#ffb21f'], ['Pink body', '#f0769a'], ['Black body', '#27303f']], v => { dress(v); keepArt(); if (!raf) wake() });
const at = e => { const r = wing.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 1024, (e.clientY - r.top) / r.height * 222] };
wing.addEventListener('pointerdown', e => { if (e.button || line) return; undo.push(pen.getImageData(0, 0, 1024, 222)); if (undo.length > 15) undo.shift(); wing.setPointerCapture(e.pointerId); line = [e.pointerId, at(e)]; stroke(e) });
const stroke = e => { if (!line || e.pointerId !== line[0]) return; const q = at(e); pen.strokeStyle = ink; pen.lineWidth = nib; pen.lineCap = 'round'; pen.beginPath(); pen.moveTo(...line[1]); pen.lineTo(q[0] + .01, q[1]); pen.stroke(); line[1] = q; showArt() };
wing.addEventListener('pointermove', stroke); for (const n of ['pointerup', 'pointercancel']) wing.addEventListener(n, () => { if (line) { line = null; keepArt() } });
$('undo').onclick = () => { if (undo.length) { pen.putImageData(undo.pop(), 0, 0); showArt(); keepArt() } }; $('wipe').onclick = () => { undo.push(pen.getImageData(0, 0, 1024, 222)); pen.clearRect(0, 0, 1024, 222); showArt(); keepArt() };
const stopPaint = () => { if (!painting) return; painting = false; $('paint').hidden = true; html.classList.remove('reading') };
$('brush').onclick = () => { hide(); goal = null; v = 0; painting = true; $('paint').hidden = false; html.classList.add('reading'); $('paint').querySelector('h2').focus({ preventScroll: true }); arrange(); wake() }; $('done').onclick = close;
dress(HOT); try { const [c, src] = JSON.parse(localStorage.getItem('island-plane')) || []; if (c && src) { if (c !== HOT) { dress(c); [...$('bodies').children].forEach(b => b.setAttribute('aria-pressed', b.style.getPropertyValue('--c') === c)) } const im = new Image(); im.onload = () => { pen.drawImage(im, 0, 0); showArt() }; im.src = src } } catch { }

// Cards: one for each delivery and three hidden ones. The picture on each is taken from the island itself.
const CARDS = [
  [0, 'Experience', '#2767c4', 'Launch in the dark', 'Built the most requested visibility feature in Lightning App Builder, then shipped it behind a feature flag.', '8,280 points on Idea Exchange', 'Deliver the Experience parcel'],
  [1, 'OpsDesk', '#e4532b', 'Check-in countdown', 'The traveller closest to check-in always moves to the front.', 'Hackathon finalist', 'Deliver the OpsDesk parcel'],
  [2, 'Payments', '#c98500', 'Try again', 'Fail it four times in a row. It still charges once.', 'Same key every time', 'Deliver the Payments parcel'],
  [3, 'Meechan OS', '#3f7d5c', 'Straight from the port', 'Has no operating system to ask for help, because it is the operating system.', '32 bits', 'Deliver the Meechan OS parcel'],
  [4, 'Workshop', '#8a5a34', 'Lazy loading', 'Never touches a page until it has to. This is a feature.', 'Six side projects', 'Deliver the Projects parcel'],
  [5, 'Awards', '#a8740a', 'Good odds', 'Top 50 of 83,000 in the Amazon ML Challenge.', 'About 1 in 1,660', 'Deliver the Awards parcel'],
  [6, 'Off the clock', '#7a4fb0', 'One more rep', 'Said it was the last set. Said the same about the last chapter.', 'Lifting, music, books, films', 'Deliver the Off the clock parcel'],
  [7, 'Contact', '#c43d3d', 'Idempotent hello', 'Send it twice by accident and it still counts as one hello.', 'Go on, say it', 'Deliver the Contact parcel'],
  ['light', 'Lighthouse', '#1f8a8a', 'Service discovery', 'Found the one island that was not on the list of buildings.', 'Hidden card', 'Hidden. Something out at sea has a light on.'],
  ['lava', 'The mountain', '#b3341a', 'Stack overflow', 'Someone poked the mountain. The mountain noticed.', 'Hidden card', 'Hidden. Not everything you can click is a building.'],
  ['boot', 'Reboot', '#3b4252', 'Off and on again', 'Turned the whole island off and on again. It worked.', 'Hidden card', 'Hidden. The shell knows a way to start over.']];
let owned = new Set(); try { owned = new Set((JSON.parse(localStorage.getItem('island-cards')) || []).filter(c => CARDS.some(k => k[0] === c))) } catch { }
const count = () => { $('cards').textContent = `Cards ${owned.size}/${CARDS.length}` };
const earn = (id, say = true) => { if (owned.has(id)) return false; owned.add(id); try { localStorage.setItem('island-cards', JSON.stringify([...owned])) } catch { } count(); if (say) toast(`Hidden card found: ${CARDS.find(c => c[0] === id)[1]}`, 3.5); return true };
const shots = {}, snap = id => { if (shots[id]) return shots[id]; const c = shots[id] = document.createElement('canvas'), x = c.getContext('2d'); c.width = 480; c.height = 350;
  if (id === 'boot') { x.fillStyle = '#05070c'; x.fillRect(0, 0, 480, 350); x.fillStyle = '#7dffb0'; x.font = '40px VGA,monospace'; ['meechan++> reboot', 'Rebooting...', '', 'Island found', 'Welcome back_'].forEach((s, i) => x.fillText(s, 34, 76 + i * 54)); return c }
  const hidden = [...tags, tour.g, flakes, bits, coinMesh, arrow, jet.g, ...gates, ...storms.map(s => s.g), ...balloons.map(b => b.m)].map(o => [o, o.visible]), g = G.visible, y = island.position.y; hidden.forEach(([o]) => o.visible = false); G.visible = id === 'light'; island.position.y = 0;
  const L = far[0].o, a = typeof id === 'number' ? id * TURN : .4, h = [2.6, 2.4, 2, 1.7, 1.6, 1.9, 1.7, 1.5][id]; setSun(id === 'light' ? Math.atan2(L.x, L.z) - .7 : a - .75); cam.clearViewOffset(); cam.fov = 32; cam.aspect = W / H;
  const s = Math.min(W / 480, H / 350), zoom = d => d * H / (350 * s); if (id === 'light') { cam.position.set(L.x * 1.55 + 2, L.y + 4.2, L.z * 1.55).sub(L).setLength(zoom(11)).add(L); cam.position.y = L.y + 4; cam.lookAt(L.x, L.y + 1.3, L.z) } else if (id === 'lava') { cam.position.copy(polar(a, zoom(17), 8)); cam.lookAt(0, 3, 0) } else { cam.position.copy(polar(a + .16, 6.4 + zoom(8.6 + h), h + 2.6)); tmp.copy(polar(a, 6.4, h + .15)); cam.lookAt(tmp) }
  cam.updateProjectionMatrix(); R.setRenderTarget(null); world.shoot(); const k = cv.width / W, w = 480 * s * k, q = 350 * s * k; x.drawImage(cv, (cv.width - w) / 2, (cv.height - q) / 2, w, q, 0, 0, 480, 350); hidden.forEach(([o, was]) => o.visible = was); G.visible = g; island.position.y = y; if (!playing) setSun(p * TURN - .75); else setSun(-.5 * TURN - .75); return c };
const deck = $('deck'), showDeck = focus => { const list = $('hand'); list.replaceChildren(...CARDS.map(([id, name, color, move, text, foot, hint], n) => { const li = document.createElement('li'), b = document.createElement('div'); b.className = 'card'; b.style.setProperty('--c', color); li.append(b); const add = (tag, s, cls) => { const e = document.createElement(tag); e.textContent = s; if (cls) e.className = cls; b.append(e); return e };
    if (!owned.has(id)) { b.classList.add('none'); add('b', n + 1); add('p', hint); return li }
    add('h3', name); b.append(snap(id)); add('b', move); add('p', text); add('small', foot); b.append(Object.assign(document.createElement('i'), { className: 'foil' })); if (id === focus) b.classList.add('new'); return li }));
  $('tally').textContent = owned.size === CARDS.length ? 'You found them all. Nothing on this island got past you.' : owned.size ? `You have ${owned.size} of ${CARDS.length}. Three are hidden, and no parcel leads to them.` : 'Deliver a parcel to win its card. Three more are hidden around the island.'; draw(); if (!deck.open) deck.showModal(); const f = list.querySelector('.new'); if (f) f.scrollIntoView({ block: 'center' }); else deck.scrollTop = 0 };
$('hand').addEventListener('pointermove', e => { const c = e.target.closest('.card:not(.none)'); if (!c) return; const r = c.parentNode.getBoundingClientRect(), x = clamp((e.clientX - r.left) / r.width, 0, 1), y = clamp((e.clientY - r.top) / r.height, 0, 1); c.style.setProperty('--x', x); c.style.setProperty('--y', y); c.classList.add('held') });
$('hand').addEventListener('pointerout', e => { const c = e.target.closest('.card'); if (c && !c.contains(e.relatedTarget)) c.classList.remove('held') });
$('cards').onclick = $('deck2').onclick = () => showDeck(); $('got').onclick = () => showDeck(card); $('shutdeck').onclick = () => deck.close(); deck.addEventListener('click', e => { if (e.target === deck) deck.close() }); count();

const wakeMountain = () => { if (!still) { erupt = 2.4; wake() } if (!earn('lava')) toast('The mountain is still annoyed.') };

window.islandFilm = (name, line) => { if (name) html.dataset.film = name; else delete html.dataset.film; toast(line, 3) }; // the film looks in the Off the clock panel

// Meechan OS can reach the island. The shell in index.html passes on any command it does not know, and prints the reply.
const reboot = () => { deck.close(); quit(); close(); const b = $('boot'), lines = ['Rebooting...', '', 'Looking for an island... found one', `Counting buildings... ${N}`, 'Counting clouds... gave up', 'Waking the mountain... carefully', '', 'Welcome back']; b.textContent = ''; b.hidden = false; snowing = false; party = 0; setNight(night); const end = () => { b.hidden = true; rise = still ? 0 : 1; wake(); setTimeout(() => earn('boot'), still ? 0 : 1500) }; if (still) { b.textContent = lines.join('\n'); setTimeout(end, 1400) } else { lines.forEach((l, i) => setTimeout(() => b.textContent += l + '\n', i * 260)); setTimeout(end, 2500) } };
window.islandShell = c => { if (c === 'snow') { snowing = !snowing; if (still) snow.value = snowing ? 1 : 0; wake(); return snowing ? 'Snowing. Type snow again to stop it.' : 'The snow is melting.' } if (c === 'party') { if (still) return 'Parties need motion, and yours is turned off.'; party = 9; wake(); return 'Nine seconds. Make them count.' } if (c === 'night' || c === 'day') { html.dataset.theme = c === 'night' ? 'dark' : 'light'; return `It is ${c} now.` } if (c === 'fly') { setTimeout(begin, 500); return 'Clear for take-off.' } if (c === 'reboot') setTimeout(reboot, 700) };

$('day').onclick = () => { html.dataset.theme = night ? 'light' : 'dark' }; new MutationObserver(tint).observe(html, { attributes: true, attributeFilter: ['data-theme'] }); dark.addEventListener('change', tint);

makeTags(); tint(); label(); if (still) $('pause').hidden = true; size(); new ResizeObserver(size).observe(cv);
document.fonts && document.fonts.load('600 60px Grotesk').then(() => { makeTags(); size() });
{ const i = links.findIndex(l => l.hash === location.hash); if (i >= 0) { open(i); p = goal ?? p; settle(1) } } if (on) run();
}
}
