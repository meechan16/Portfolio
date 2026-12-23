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
const { scene, cam, island, ground, plots, polar, kit, S, birds, makePlane, balloon, islet, cloud, stormMat, animate, setNight, setSun, draw, watch, N, TURN, clamp, ease, mod } = world;
const HOT = '#ff4b14', GOLD = '#ffc531', BLUE = '#2767c4', TALL = [5.2, 5, 4.5, 3.2, 3.2, 3.6, 3], phone = () => W / H < 1, tmp = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), dummy = new THREE.Object3D();
let W = 0, H = 0, clock = 0, last = 0, raf = 0, on = !still, playing = false;

// The panel. Every section of the page moves into it, and one is shown at a time.
const panel = $('panel'), read = $('read'), rooms = links.map(a => document.querySelector(a.hash));
rooms.forEach(r => { r.hidden = true; read.append(r) }); $('content').remove(); html.classList.add('app');
let room = -1;
const show = (i, note, button) => { room = i; rooms.forEach((r, j) => r.hidden = j !== i); links.forEach((a, j) => j === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); $('cardN').textContent = note; $('keep').textContent = button; $('shut').textContent = playing ? 'Exit game' : 'Close'; panel.setAttribute('aria-label', NAMES[i]); panel.hidden = false; html.classList.add('reading'); read.scrollTop = 0; read.focus({ preventScroll: true }) };
const hide = () => { room = -1; panel.hidden = true; html.classList.remove('reading'); links.forEach(a => a.removeAttribute('aria-current')); if (panel.contains(document.activeElement)) document.activeElement.blur() };
const address = i => { try { history.replaceState(null, '', i < 0 ? location.pathname + location.search : links[i].hash) } catch { } };

// Camera rig: everything sets a goal, and the camera eases towards it. shift moves the subject into the space the text leaves free.
const camP = new THREE.Vector3(), camL = new THREE.Vector3(), goalP = new THREE.Vector3(), aim = new THREE.Vector3(), shift = { x: 0, y: 0 }, free = { x: 0, y: 0, w: 1, h: 1 }; let fov = 32, goalFov = 32;
const per = f => 2 * Math.tan(f * Math.PI / 360) / H, fit = (w, h, f = 32) => Math.max(w / (free.w * per(f)), h / (free.h * per(f)));
const measure = () => { const r = cv.getBoundingClientRect(), box = (x0, y0, x1, y1) => Object.assign(free, { x: (x0 + x1) / 2 - W / 2, y: (y0 + y1) / 2 - H / 2, w: Math.max(80, x1 - x0), h: Math.max(80, y1 - y0) }), top = playing ? 64 : hero.querySelector('nav').getBoundingClientRect().bottom;
  if (room >= 0) { const q = panel.getBoundingClientRect(), foot = playing ? H - 10 : document.querySelector('.foot').getBoundingClientRect().top; q.width > W * .8 ? box(0, top, W, q.top) : box(0, top, q.left, foot) }
  else if (playing) box(0, 0, W, H); else { const t = $('intro').getBoundingClientRect(), foot = document.querySelector('.foot').getBoundingClientRect().top; phone() ? box(0, t.bottom, W, foot + 10) : box(W * .42, top - 10, W * .995, foot + 40) } return r };
const atBuilding = a => { const h = 1.9, d = fit(5.6, 6.4), e = .24; aim.copy(polar(a, 6.4, h + .35)); goalP.copy(polar(a + .3 * d / (d + 6), 6.4 + d * Math.cos(e), h + d * Math.sin(e))) ; goalFov = 32 };
const atHome = a => { const d = phone() ? fit(20.5, 13) : fit(22.5, 14.5), e = .34; aim.set(0, .2, 0); goalP.copy(polar(a, d * Math.cos(e), d * Math.sin(e))); goalFov = 32 };
const rig = k => { scene.fog.near = Math.max(75, camP.length() + 12); scene.fog.far = scene.fog.near + 185; camP.lerp(goalP, k); camL.lerp(aim, Math.min(1, k * 1.15)); shift.x += (free.x - shift.x) * k; shift.y += (free.y - shift.y) * k; fov += (goalFov - fov) * k; cam.fov = fov; cam.aspect = W / H; cam.setViewOffset(W, H, -shift.x, -shift.y, W, H); cam.position.copy(camP); cam.lookAt(camL) };

// Name tags stand over the buildings, or over the rings during the game.
const tags = []; const makeTags = () => NAMES.forEach((text, i) => { const c = document.createElement('canvas'), x = c.getContext('2d'), f = '600 60px Grotesk,system-ui,sans-serif'; x.font = f; c.width = Math.ceil(x.measureText(text).width) + 68; c.height = 104; x.font = f; x.fillStyle = '#111113'; x.beginPath(); x.roundRect(0, 0, c.width, 104, 52); x.fill(); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.fillText(text, 34, 55); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (tags[i]) { tags[i].material.map.dispose(); tags[i].material.map = t } else { tags[i] = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, fog: false, transparent: true })); tags[i].renderOrder = 5; scene.add(tags[i]) } tags[i].userData.r = c.width / 104 });
const setTags = () => tags.forEach((s, i) => { const h = playing ? .5 : .62; s.scale.set(h * s.userData.r, h, 1); if (playing) s.position.copy(drops[i]).setY(drops[i].y + 1.55); else s.position.set(plots[i][0], TALL[i] + .75, plots[i][1]); s.visible = playing ? !done.has(i) && state !== 'card' : room < 0 });

// Look-around mode. p is the camera's place around the island, counted in buildings. The page opens between two of them and drifts slowly.
const tour = makePlane(); tour.g.scale.setScalar(.42); tour.g.rotation.order = 'YZX'; scene.add(tour.g);
let p = -.42, v = 0, goal = null, drag = null;
const open = i => { if (playing) quit(); let d = mod(i - p, N); if (d > N / 2) d -= N; goal = p + d; show(i, `${i + 1} of ${N}`, 'Next building'); address(i); arrange(); if (still) p = goal; wake() };
const close = () => { hide(); goal = null; address(-1); arrange(); wake() };
const step = t => { clock += t; if (goal !== null) { const d = goal - p; v += (clamp(d * 3.2, -3, 3) - v) * Math.min(1, t * 7); p += v * t; if (Math.abs(d) < .002 && Math.abs(v) < .02) { p = goal; v = 0; goal = null } } else if (!drag) { v += ((room < 0 && on ? .035 : 0) - v) * Math.min(1, t * 2.5); p += v * t }
  const q = clock * .32, r = 10.2 + Math.sin(q * 1.7); tour.g.position.copy(polar(q, r, 5.6 + Math.sin(q * 2.3) * .7)); tour.g.rotation.set(-.32, q, Math.cos(q * 2.3) * .06); tour.prop.rotation.x = clock * 34; settle(1 - Math.exp(-t * 3.6)) };
const settle = k => { animate(clock); setSun(p * TURN - .75); room >= 0 ? atBuilding(p * TURN) : atHome(p * TURN); rig(k); setTags() };

// The game. You steer freely, fly through each building's ring to deliver its parcel, collect coins and avoid storms.
const G = new THREE.Group(), jet = makePlane(); G.visible = false; island.add(G); jet.g.scale.setScalar(.27); jet.g.rotation.order = 'YZX'; G.add(jet.g);
const drops = plots.map(([x, z]) => new THREE.Vector3(x * 1.32, 2.7, z * 1.32)), hotGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(HOT).multiplyScalar(1.7) });
const gates = drops.map(d => { const g = new THREE.Mesh(new THREE.TorusGeometry(1.05, .075, 14, 56), hotGlow); g.position.copy(d); G.add(g); return g });
const coins = []; for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) { const f = Math.sin((j + .5) / 4 * Math.PI); coins.push(polar((i + .26 + j * .16) * TURN, 8.9 + (i % 2 ? 1.5 : -.3) * f, 2.6 + f * (i % 3) * .8)) } for (let j = 0; j < 6; j++) coins.push(polar(j / 6 * Math.PI * 2, 2.7, 6.6));
const far = [[.5, 17, 1.4], [2.8, 19, -.6], [5.1, 17.5, 2.4]].map(([a, r, y], n) => { const o = polar(a * TURN, r, y); islet(o, n, G); for (let j = 0; j < 2; j++) coins.push(new THREE.Vector3(o.x + (j - .5) * 2.6, o.y + (n ? 2.8 : 5), o.z)); return { o, r: 2.6, y: y + .3 } });
const balloons = [[1.5, 14, 5, HOT], [4, 15, 3.4, BLUE], [6, 16, 6.4, GOLD]].map(([a, r, y, c]) => { const m = balloon(c, G); m.position.copy(polar(a * TURN, r, y)); return { m, y } });
const coinMesh = new THREE.InstancedMesh(new THREE.LatheGeometry([[0, -.02], [.19, -.02], [.205, -.045], [.25, -.045], [.265, 0], [.25, .045], [.205, .045], [.19, .02], [0, .02]].map(q => new THREE.Vector2(...q)), 32), new THREE.MeshStandardMaterial({ color: '#ffbe38', metalness: 1, roughness: .22, emissive: '#c97800', emissiveIntensity: .45 }), coins.length); coinMesh.frustumCulled = false; coinMesh.castShadow = true; G.add(coinMesh);
const storms = [[.2, 11.6, 2.6, .13], [2.7, 11, 3.6, -.1], [4.8, 11.8, 2.2, .11], [1.4, 4.6, 6.3, .2], [5.4, 7.2, 5.6, -.16]].map(([a, r, y, w]) => { const g = cloud(new THREE.Vector3(), .62, 5, stormMat, G, .62), b = kit(1); b.box(.1, .5, .06, S.lamp, .08, -.6, 0, 0, 0, .5).box(.1, .5, .06, S.lamp, .1, -.95, 0, 0, 0, -.45).box(.1, .45, .06, S.lamp, .05, -1.25, 0, 0, 0, .5); const bolt = b.mesh(g); bolt.castShadow = false; return { g, bolt, a, r, y, w } });
const arrow = new THREE.Mesh(new THREE.ConeGeometry(.085, .42, 20), new THREE.MeshStandardMaterial({ color: HOT, emissive: HOT, emissiveIntensity: .35, roughness: .5 })); G.add(arrow);
const bits = new THREE.InstancedMesh(new THREE.BoxGeometry(.12, .12, .12), new THREE.MeshBasicMaterial(), 140), bit = Array.from({ length: 140 }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), t: 0, g: 5, s: 1 })); let bitN = 0; bits.frustumCulled = false; bits.setColorAt(0, new THREE.Color('#fff')); G.add(bits);
const pop = (o, n, colors, f = 3, g = 5, s = 1) => { for (let i = 0; i < n; i++) { const j = bitN++ % bit.length, b = bit[j]; b.p.copy(o); b.v.set(Math.random() - .5, Math.random() - .3, Math.random() - .5).multiplyScalar(f * 2); b.t = .6 + Math.random() * .7; b.g = g; b.s = s; bits.setColorAt(j, new THREE.Color(colors[i % colors.length])) } bits.instanceColor.needsUpdate = true };
const boxes = NAMES.map(() => { const g = new THREE.Group(), k = kit(1), c = kit(1); k.box(.5, .42, .5, S.cardboard, 0, 0, 0).box(.52, .44, .1, S.hot, 0, 0, 0).mesh(g); c.add(new THREE.SphereGeometry(.8, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), S.white, 0, 1, 0); for (const [x, z] of [[-.7, 0], [.7, 0], [0, .7], [0, -.7]]) c.box(.015, 1, .015, S.dark, x / 2, .6, z / 2, z * .75, 0, -x * .75); c.mesh(g); g.scale.setScalar(.8); g.visible = false; G.add(g); return g });

const P = new THREE.Vector3(), D = new THREE.Vector3(), hold = { l: 0, r: 0, u: 0, d: 0, b: 0 }, stick = { id: null, x: 0, y: 0, ox: 0, oy: 0 };
let state = 'fly', head = 0, tilt = 0, bank = 0, ix = 0, iy = 0, speed = 0, fuel = 1, time = 0, retries = 0, got = new Set(), done = new Set(), wait = 0, safe = 0, spawnAt = null, card = 0, toastT = 0, blink = false;
const START = { p: polar(-.5 * TURN, 20, 5.2) }, facing = o => Math.atan2(o.z, -o.x); START.h = facing(START.p); // facing: the heading that points from o to the middle
const clockText = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`, put = (id, s) => { if ($(id).textContent !== s) $(id).textContent = s };
let audio = null, sound = false; const beep = (f, d = .12, type = 'triangle', to = f) => { if (!sound) return; audio = audio || new AudioContext(); const o = audio.createOscillator(), g = audio.createGain(), n = audio.currentTime; o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(to, n + d); g.gain.setValueAtTime(.12, n); g.gain.exponentialRampToValueAtTime(.001, n + d); o.connect(g).connect(audio.destination); o.start(); o.stop(n + d) };
const toast = (t, s = 2.4) => { $('toast').textContent = t; $('toast').classList.add('on'); toastT = s };
const hud = () => { put('hP', `${done.size}/${N}`); put('hC', `${got.size}/${coins.length}`); put('hT', clockText(time)); $('fuel').style.transform = `scaleX(${fuel.toFixed(2)})` };
const place = s => { P.copy(s.p); head = s.h; tilt = bank = ix = iy = 0; speed = 3; chase(); rig(1) };
const chase = () => { D.set(Math.cos(head) * Math.cos(tilt), Math.sin(tilt), -Math.sin(head) * Math.cos(tilt)); goalP.copy(P).addScaledVector(D, -3); goalP.y += 1.05; if (Math.hypot(goalP.x, goalP.z) < 10.4) goalP.y = Math.max(goalP.y, ground(goalP.x, goalP.z) + .5); aim.copy(P).addScaledVector(D, 2.6); aim.y += .35; goalFov = (phone() ? 72 : 56) + (speed > 5 ? 9 : 0) };
const begin = () => { hide(); address(-1); playing = true; html.classList.add('playing'); G.visible = true; tour.g.visible = false; birds.forEach(b => b.visible = false); gates.forEach(g => g.visible = true); boxes.forEach(b => b.visible = false); got = new Set(); done = new Set(); time = retries = 0; fuel = 1; safe = 1; blink = false; state = 'fly'; spawnAt = START; $('end').hidden = true; setSun(-.5 * TURN - .75); on = true; label(); measure(); shift.x = shift.y = 0; place(START); fov = goalFov; hud(); toast(touch ? 'Drag anywhere to steer. Fly through the orange rings.' : 'Steer with the arrow keys. Fly through the orange rings.', 5); run() };
const quit = () => { if (!playing) return; playing = false; state = 'fly'; hide(); G.visible = false; tour.g.visible = true; birds.forEach(b => b.visible = true); html.classList.remove('playing'); $('end').hidden = true; for (const k in hold) hold[k] = 0; stick.id = null; stick.x = stick.y = 0; $('knob').hidden = true; p = done.size ? card : -.42; v = 0; goal = null; if (still) { on = false; label() } arrange(); wake() };
const resume = () => { if (state !== 'card') return; hide(); measure(); if (done.size === N) { finish(); return } const a = card * TURN, o = polar(a, 9.9, 3.1); let near = 0, nd = 1e9; drops.forEach((d, i) => { const x = d.distanceTo(o) + (mod(i - card, N) > N / 2 ? .5 : 0); if (!done.has(i) && x < nd) { nd = x; near = i } });
  spawnAt = { p: o, h: mod(near - card, N) <= N / 2 ? a : a + Math.PI }; shift.x = shift.y = 0; place(spawnAt); state = 'fly'; safe = 1.2; blink = false; hold.b = 0 };
const finish = () => { state = 'end'; let best = 0; try { best = +localStorage.getItem('island-best') || 0; if (!best || time < best) localStorage.setItem('island-best', time.toFixed(1)) } catch { } const fresh = !best || time < best;
  $('endText').textContent = `${clockText(time)} on the clock, ${got.size} of ${coins.length} coins, ${retries} ${retries === 1 ? 'retry' : 'retries'}. Every parcel arrived exactly once.`; $('endBest').textContent = (fresh ? 'That is your best time so far.' : `Your best time is ${clockText(best)}.`) + (got.size < coins.length ? ` Can you find all ${coins.length} coins?` : ''); $('end').hidden = false; $('again').focus({ preventScroll: true }); for (let i = 0; i < 3; i++) pop(polar(i * 2, 4, 6), 30, [HOT, GOLD, BLUE, '#fff'], 4);[523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, .25), i * 110)) };
const crash = why => { pop(P, 26, [HOT, '#fff', '#777f95']); retries++; state = 'down'; wait = 1; toast(`${why} Retry ${retries}, and no parcel was lost.`, 2.6); beep(260, .4, 'sawtooth', 60) };
const deliver = i => { done.add(i); card = i; state = 'card'; stick.id = null; stick.x = stick.y = 0; $('knob').hidden = true; for (const k in hold) hold[k] = 0; gates[i].visible = false; boxes[i].visible = true; boxes[i].userData.t = 0; pop(drops[i], 18, [GOLD, '#fff', HOT]); beep(660, .2, 'triangle', 990); fuel = 1; $('toast').classList.remove('on'); show(i, `Parcel ${done.size} of ${N} delivered`, done.size === N ? 'Finish' : 'Keep flying'); measure() };

const flyStep = t => { clock += t; animate(clock);
  if (toastT > 0 && (toastT -= t) <= 0) $('toast').classList.remove('on');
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
    coins.forEach((c, i) => { if (!got.has(i) && P.distanceTo(c) < .8) { got.add(i); fuel = Math.min(1, fuel + .15); pop(c, 5, [GOLD], 1.5); beep(880, .1, 'triangle', 1320) } });
    for (let i = 0; i < N; i++) if (!done.has(i) && P.distanceTo(drops[i]) < 1.3) { deliver(i); break } }
  else if (state === 'down' && (wait -= t) <= 0) { place(spawnAt); safe = 1.8; blink = true; state = 'fly' }
  else if (state === 'card') { ix *= .9; bank *= .94; tilt *= .94 }
  const J = jet.g; J.visible = (state === 'fly' || state === 'end') && (safe <= 0 || !blink || Math.sin(clock * 26) > -.4); J.position.copy(P); J.rotation.set(bank, head, tilt); jet.prop.rotation.x = clock * 34;
  let near = null, nd = 1e9; gates.forEach((g, i) => { if (done.has(i)) return; g.rotation.y = Math.atan2(P.x - drops[i].x, P.z - drops[i].z); g.scale.setScalar(1 + Math.sin(clock * 4 + i) * .05); const d = P.distanceTo(drops[i]); if (d < nd) { nd = d; near = drops[i] } });
  arrow.visible = !!near && state === 'fly' && nd > 2.5; if (arrow.visible) { tmp.copy(near).sub(P).normalize(); arrow.position.copy(P).addScaledVector(tmp, .35); arrow.position.y += .75; arrow.quaternion.setFromUnitVectors(UP, tmp) }
  coins.forEach((c, i) => { dummy.position.copy(c); dummy.rotation.set(Math.PI / 2, 0, clock * 2.4 + i * .4); dummy.scale.setScalar(got.has(i) ? 0 : 1); dummy.updateMatrix(); coinMesh.setMatrixAt(i, dummy.matrix) }); coinMesh.instanceMatrix.needsUpdate = true;
  boxes.forEach((b, i) => { if (!b.visible) return; const k = (b.userData.t += t) / 1.7, x = plots[i][0] * 1.32, z = plots[i][1] * 1.32; b.position.set(x, ground(x, z) + .18 + 2.2 * Math.max(0, 1 - k), z); b.children[1].visible = k < 1 });
  bit.forEach((b, i) => { if (b.t > 0) { b.t -= t; b.v.y -= b.g * t; b.p.addScaledVector(b.v, t) } dummy.position.copy(b.p); dummy.rotation.set(b.t * 8, b.t * 6, 0); dummy.scale.setScalar(clamp(b.t * 2, 0, 1) * b.s); dummy.updateMatrix(); bits.setMatrixAt(i, dummy.matrix) }); bits.instanceMatrix.needsUpdate = true;
  if (state === 'card') atBuilding(card * TURN); else if (state === 'end') { goalP.copy(polar(clock * .12, phone() ? 38 : 27, 15)); aim.set(0, 0, 0); goalFov = 48 } else chase();
  rig(1 - Math.exp(-t * (state === 'fly' ? 6.5 : 2.6))); setTags(); hud() };

// Controls.
const KEYS = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 'u', w: 'u', ArrowDown: 'd', s: 'd', ' ': 'b', Shift: 'b' }, keyOf = e => KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const typing = e.target.matches && e.target.matches('input'), k = keyOf(e);
  if (e.key === 'Escape') { if (!playing) { if (room >= 0) close() } else state === 'card' ? resume() : quit(); return }
  if (typing || !k) return;
  if (!playing) { if ((k === 'l' || k === 'r') && !e.repeat) { e.preventDefault(); walk(k === 'r' ? 1 : -1) } return }
  if (state === 'card' || state === 'end' || k === 'b' && e.target.matches('button,a')) return; e.preventDefault(); hold[k] = 1 });
addEventListener('keyup', e => { const k = keyOf(e); if (k) hold[k] = 0 }); addEventListener('blur', () => { for (const k in hold) hold[k] = 0 });
const walk = d => open(mod(room >= 0 ? room + d : d > 0 ? Math.ceil(p) : Math.floor(p), N));

cv.addEventListener('pointerdown', e => { if (e.button) return;
  if (!playing) { if (!drag) drag = { id: e.pointerId, x: e.clientX, x0: e.clientX, y0: e.clientY, t: performance.now(), v: 0 }; return }
  if (stick.id !== null) return; if (state === 'card') resume(); if (state !== 'fly' && state !== 'down') return; Object.assign(stick, { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 }); cv.setPointerCapture(e.pointerId); const n = $('knob'); n.hidden = false; n.style.left = e.clientX + 'px'; n.style.top = e.clientY + 'px'; n.firstElementChild.style.translate = '0 0' });
cv.addEventListener('pointermove', e => {
  if (e.pointerId === stick.id) { let x = (e.clientX - stick.ox) / 52, y = (e.clientY - stick.oy) / 52; const m = Math.max(1, Math.hypot(x, y)); x /= m; y /= m; stick.x = Math.abs(x) < .1 ? 0 : x; stick.y = Math.abs(y) < .12 ? 0 : -y; $('knob').firstElementChild.style.translate = `${x * 40}px ${y * 40}px`; return }
  if (!drag) { if (!playing) cv.style.cursor = hit(e) >= 0 ? 'pointer' : ''; return } if (e.pointerId !== drag.id || Math.abs(e.clientX - drag.x0) < 8 && !drag.on) return;
  if (!drag.on) { drag.on = true; cv.setPointerCapture(drag.id); goal = null; hero.classList.add('drag') } const now = performance.now(), d = -(e.clientX - drag.x) / Math.min(W, 900) * 2.6; drag.v = d / Math.max(.008, (now - drag.t) / 1000); drag.x = e.clientX; drag.t = now; p += d; v = clamp(drag.v, -3, 3); wake() });
const letGo = e => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; $('knob').hidden = true }
  if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; hero.classList.remove('drag'); if (d.on) { if (performance.now() - d.t > 120) v = 0; if (room >= 0) open(mod(Math.round(p + v * .25), N)) } else if (e.type === 'pointerup') { const i = hit(e); if (i >= 0) open(i) } };
cv.addEventListener('pointerup', letGo); cv.addEventListener('pointercancel', letGo);
const hit = e => { let best = -1, bd = phone() ? 46 : 70; plots.forEach(([x, z], i) => { for (const y of [1.2, TALL[i] * .7, TALL[i] + .75]) { tmp.set(x, y, z).project(cam); const d = Math.hypot((tmp.x + 1) / 2 * W - e.clientX, (1 - tmp.y) / 2 * H - e.clientY); if (d < bd) { bd = d; best = i } } }); return best }; // which building is under the pointer
$('boost').addEventListener('pointerdown', e => { e.preventDefault(); hold.b = 1; $('boost').setPointerCapture(e.pointerId) }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) $('boost').addEventListener(n, () => hold.b = 0);

$('play').onclick = $('again').onclick = begin; $('look').onclick = () => open(0); $('exit').onclick = $('exit2').onclick = quit; $('shut').onclick = () => playing ? quit() : close(); $('keep').onclick = () => playing ? resume() : walk(1);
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
$('day').onclick = () => { html.dataset.theme = night ? 'light' : 'dark' }; new MutationObserver(tint).observe(html, { attributes: true, attributeFilter: ['data-theme'] }); dark.addEventListener('change', tint);

makeTags(); tint(); label(); if (still) $('pause').hidden = true; size(); new ResizeObserver(size).observe(cv);
document.fonts && document.fonts.load('600 60px Grotesk').then(() => { makeTags(); size() });
{ const i = links.findIndex(l => l.hash === location.hash); if (i >= 0) { open(i); p = goal ?? p; settle(1) } } if (on) run();
}
}
