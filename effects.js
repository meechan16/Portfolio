// Screen effects: ambient occlusion, volumetric light, motion blur, glow and a gentle grade, plus the mirrored view for the ocean.
// world.js draws the scene, and this file turns that picture and its depth into the final frame.
const NOISE_GLSL = `float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n2(p);p=p*2.03+vec2(17.,5.);a*=.5;}return s;}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec2 vogel(int i,int n,float a){float r=sqrt((float(i)+.5)/float(n)),t=float(i)*2.3999632+a;return vec2(cos(t),sin(t))*r;}`;

// Soft shadows: first measure how far away the thing casting the shadow is, then blur more the further it is.
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace(/float depth = textureLod\( shadowMap, shadowCoord\.xy, 0\.0 \)\.r;[\s\S]*?#endif/, `
  float turn = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) * 6.2831853, found = 0., near = 0.;
  vec3 sx = dFdx( shadowCoord.xyz ), sy = dFdy( shadowCoord.xyz ); float det = sx.x * sy.y - sx.y * sy.x; // the slope of the surface, so it never shades itself
  vec2 slope = abs( det ) > 1e-12 ? clamp( vec2( sy.y * sx.z - sx.y * sy.z, sx.x * sy.z - sy.x * sx.z ) / det, -1.6, 1.6 ) : vec2( 0. );
  for ( int i = 0; i < 9; i ++ ) { float r = sqrt( ( float( i ) + .5 ) / 9. ) * .026, a = float( i ) * 2.3999632 + turn; vec2 o = vec2( cos( a ), sin( a ) ) * r; float d = textureLod( shadowMap, shadowCoord.xy + o, 0. ).r; if ( d < shadowCoord.z + dot( slope, o ) - r * .08 - .0006 ) { near += d; found ++; } }
  if ( found > 0. ) { float wide = clamp( ( shadowCoord.z - near / found ) * .26, .0011, .024 ); shadow = 0.;
    for ( int i = 0; i < 14; i ++ ) { float r = sqrt( ( float( i ) + .5 ) / 14. ) * wide, a = float( i ) * 2.3999632 + turn; vec2 o = vec2( cos( a ), sin( a ) ) * r; shadow += step( shadowCoord.z + dot( slope, o ) - r * .08 - .0006, textureLod( shadowMap, shadowCoord.xy + o, 0. ).r ) / 14.; } }`);

// Procedural noise baked into a tile. Red, green and blue hold the normal map and alpha holds the height, which also drives roughness.
const bakeNoise = (size, cells, octaves, bump, ridged) => {
  const h = new Float32Array(size * size), rand = (x, y, o) => { const s = Math.sin(x * 127.1 + y * 311.7 + o * 74.7) * 43758.5453; return s - Math.floor(s) }, ease = t => t * t * (3 - 2 * t);
  for (let o = 0, c = cells, a = 1; o < octaves; o++, c *= 2, a *= .55) for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const u = x / size * c, v = y / size * c, i = Math.floor(u), j = Math.floor(v), f = ease(u - i), g = ease(v - j), i1 = (i + 1) % c, j1 = (j + 1) % c, n = (rand(i, j, o) * (1 - f) + rand(i1, j, o) * f) * (1 - g) + (rand(i, j1, o) * (1 - f) + rand(i1, j1, o) * f) * g; h[y * size + x] += a * (ridged ? 1 - Math.abs(2 * n - 1) : n) }
  let lo = 1e9, hi = -1e9; for (const v of h) { lo = Math.min(lo, v); hi = Math.max(hi, v) } const at = (x, y) => (h[(y + size) % size * size + (x + size) % size] - lo) / (hi - lo), d = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const nx = (at(x - 1, y) - at(x + 1, y)) * bump, ny = (at(x, y - 1) - at(x, y + 1)) * bump, l = Math.hypot(nx, ny, 1), k = (y * size + x) * 4; d[k] = (nx / l * .5 + .5) * 255; d[k + 1] = (ny / l * .5 + .5) * 255; d[k + 2] = (1 / l * .5 + .5) * 255; d[k + 3] = at(x, y) * 255 }
  const t = new THREE.DataTexture(d, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t };

// A small block of three-dimensional noise, puffy like a cumulus cloud. It tiles in every direction.
const bakePuffs = n => { const d = new Uint8Array(n * n * n), rand = (x, y, z, o) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + o * 53.3) * 43758.5453; return s - Math.floor(s) }, layers = [[4, .58], [8, .28], [16, .14]].map(([c, a]) => { const p = new Float32Array(c * c * c * 3); for (let i = 0; i < c * c * c; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = rand(i % c, i / c % c | 0, i / c / c | 0, k + c); return { c, a, p } });
  for (let z = 0, i = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, i++) { let v = 0; for (const { c, a, p } of layers) { const u = x / n * c, w = y / n * c, t = z / n * c, X = Math.floor(u), Y = Math.floor(w), Z = Math.floor(t); let m = 9; for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let h = -1; h < 2; h++) { const q = (((Z + k + c) % c) * c + (Y + j + c) % c) * c + (X + h + c) % c, dx = X + h + p[q * 3] - u, dy = Y + j + p[q * 3 + 1] - w, dz = Z + k + p[q * 3 + 2] - t, e = dx * dx + dy * dy + dz * dz; if (e < m) m = e } v += a * Math.max(0, 1 - Math.sqrt(m)) } d[i] = Math.min(255, v * 330) }
  const t = new THREE.Data3DTexture(d, n, n, n); t.format = THREE.RedFormat; t.unpackAlignment = 1; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t };

const createEffects = ({ R, scene, cam, sun, sea, seaU, skyU, U, strong, cells }) => {
const VERT = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', quad = new THREE.FullScreenQuad();
const mat = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader, depthTest: false, depthWrite: false });
const target = (depth, samples = 0) => { const t = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples, depthBuffer: depth }); if (depth && samples) t.depthTexture = new THREE.DepthTexture(4, 4); return t };
const shot = target(true, 4), half = target(false), soft = target(false), mirror = target(true);
const V = { tDepth: { value: shot.depthTexture }, inv: { value: new THREE.Matrix4() }, proj: { value: new THREE.Matrix4() }, world: { value: new THREE.Matrix4() } };
const VIEW = 'uniform sampler2D tDepth;uniform mat4 inv,proj,world;vec3 at(vec2 u){vec4 p=inv*vec4(vec3(u,textureLod(tDepth,u,0.).r)*2.-1.,1.);return p.xyz/p.w;}';

// Clouds with real volume. Each ray walks through the layer, and each step looks towards the sun to see how much light gets in.
const puffs = target(false), cloudM = mat({ inv: V.inv, world: V.world, tPuff: { value: bakePuffs(48) }, eye: { value: new THREE.Vector3() }, ...skyU }, `precision highp sampler3D;varying vec2 u;uniform sampler3D tPuff;uniform mat4 inv,world;uniform vec3 eye,sunDir,sunCol,top,hor;uniform float time,night;${NOISE_GLSL}
float thick(vec3 p,bool fine){float h=(p.y-24.)/20.;vec3 w=vec3(time*.35,0.,time*.12);float field=texture(tPuff,vec3((p.xz+w.xz)*.0035,.37)).r,d=texture(tPuff,(p+w)*vec3(.013,.019,.013)).r;d=d*.75+field*.62-.8-h*.22;d*=smoothstep(0.,.12,h)*smoothstep(1.,.6,h);if(fine&&d>0.)d-=(1.-texture(tPuff,(p+w*1.4)*.061).r)*.13;return max(d,0.);}
void main(){vec4 q=inv*vec4(u*2.-1.,1.,1.);vec3 ray=normalize((world*vec4(q.xyz/q.w,0.)).xyz);vec4 o=vec4(0.);if(ray.y>.012){float a=max(0.,(24.-eye.y)/ray.y),b=min((44.-eye.y)/ray.y,a+130.),st=(b-a)/float(${strong ? 44 : 28}),t=a+st*ign(gl_FragCoord.xy),through=1.,s=dot(ray,sunDir);
  float glow=mix(.55+.45*s*s,1.6*pow(max(s,0.),8.)+.6,.6),away=1.-smoothstep(150.,520.,a);if(away>0.)for(int i=0;i<${strong ? 44 : 28};i++){vec3 p=eye+ray*t;float d=thick(p,true);if(d>.002){float shade=0.;for(int j=1;j<5;j++)shade+=thick(p+sunDir*float(j*j)*.62,false)*float(j)*.62;float lit=exp(-shade*2.6)*(1.-exp(-d*14.))*1.25+exp(-shade*.6)*.16;vec3 c=sunCol*lit*glow*mix(3.1,.55,night)+mix(top,hor,.6)*mix(.55,.5,night)*(.55+.45*(p.y-24.)/20.);float k=1.-exp(-d*st*1.5);o.rgb+=c*k*through;through*=1.-k;if(through<.02)break;}t+=st;}
  o.a=1.-through;o*=away*smoothstep(.012,.06,ray.y);}gl_FragColor=o;}`);

// Half-size pass. Red is ambient occlusion, green is light scattered in the air, blue is distance.
const airM = mat({ ...V, tShadow: { value: null }, shadowM: { value: new THREE.Matrix4() }, eye: { value: new THREE.Vector3() }, sunDir: U.sunDir, time: U.time, px: { value: new THREE.Vector2() } }, `varying vec2 u;uniform sampler2D tShadow;uniform mat4 shadowM;uniform vec3 eye,sunDir;uniform vec2 px;uniform float time;${VIEW}${NOISE_GLSL}
void main(){float d=textureLod(tDepth,u,0.).r,ao=1.,turn=ign(gl_FragCoord.xy);vec3 p=at(u);
  if(d<1.){vec3 a=at(u+vec2(px.x,0.))-p,b=p-at(u-vec2(px.x,0.)),c=at(u+vec2(0.,px.y))-p,e=p-at(u-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
    float R=.75,s=0.;vec2 r=min(vec2(proj[0][0],proj[1][1])*R*.5/-p.z,vec2(.14));for(int i=0;i<12;i++){vec3 v=at(u+vogel(i,12,turn*6.2831853)*r)-p;float l=dot(v,v);s+=max(0.,dot(v,n)-.012-.0016*-p.z)/(l+.02)*step(l,R*R*1.6);}
    ao=clamp(1.-s*R*.17,0.,1.);ao=mix(ao,1.,smoothstep(60.,130.,-p.z));}
  vec3 w=(world*vec4(p,1.)).xyz,ray=w-eye;float len=length(ray),air=0.;ray/=len;float bq=dot(eye,ray),q=bq*bq-dot(eye,eye)+196.;
  if(q>0.){q=sqrt(q);float t0=max(0.,-bq-q),t1=min(len,q-bq);if(t1>t0){float st=(t1-t0)/16.;for(int i=0;i<16;i++){vec3 o=eye+ray*(t0+(float(i)+turn)*st);vec4 k=shadowM*vec4(o,1.);k.xyz/=k.w;float lit=step(k.z-.002,textureLod(tShadow,k.xy,0.).r);air+=lit*exp(-max(0.,o.y)*.16)*smoothstep(-6.,0.,o.y)*(.55+.9*n2(o.xz*.55+vec2(time*.12,o.y*.6)));}
    float m=max(dot(ray,sunDir),0.);air*=st*(.0009+.011*pow(m,6.)+.0035*pow(m,2.));}}
  gl_FragColor=vec4(ao,min(air,1.2),min(-p.z,600.),1.);}`);
// Smooth that pass without letting it leak across edges.
const softM = mat({ t: { value: half.texture }, px: { value: new THREE.Vector2() } }, `varying vec2 u;uniform sampler2D t;uniform vec2 px;void main(){vec4 c=texture2D(t,u);vec2 s=vec2(0.);float w=0.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec4 k=texture2D(t,u+vec2(x,y)*px);float g=exp(-abs(k.b-c.b)/(.05+c.b*.02));s+=k.rg*g;w+=g;}gl_FragColor=vec4(s/w,c.b,1.);}`);
// Put it together. Motion blur follows how the camera moved since the last frame, and leaves the plane you are flying sharp.
const joinM = mat({ ...V, t: { value: shot.texture }, tAir: { value: soft.texture }, sunCol: { value: new THREE.Color() }, before: { value: new THREE.Matrix4() }, blur: { value: 0 }, rich: { value: 1 } }, `varying vec2 u;uniform sampler2D t,tAir;uniform vec3 sunCol;uniform mat4 before;uniform float blur,rich;${VIEW}${NOISE_GLSL}
void main(){vec3 p=at(u);vec2 v=vec2(0.);if(blur>0.){vec4 q=before*world*vec4(p,1.);v=(u-(q.xy/q.w*.5+.5))*blur*smoothstep(3.8,7.,-p.z);v*=min(1.,.035/max(length(v),1e-5));}
  vec3 c=vec3(0.);float j=ign(gl_FragCoord.xy)-.5;if(dot(v,v)>1e-8){for(int i=0;i<9;i++)c+=min(texture2D(t,u+v*((float(i)+j+.5)/9.-.5)).rgb,vec3(20.))/9.;}else c=texture2D(t,u).rgb;
  if(rich>.5){vec2 a=texture2D(tAir,u).rg;c*=mix(vec3(.1,.11,.15),vec3(1.),a.r);c+=sunCol*a.g;}gl_FragColor=vec4(c,1.);}`);

const before = new THREE.Matrix4(), now = new THREE.Matrix4(), last = new THREE.Vector3(1e9, 0, 0), stats = { blur: 0, rich: true, mirror: true, clouds: true };
const run = (m, to) => { quad.material = m; R.setRenderTarget(to); quad.render(R) };
const frame = { enabled: true, needsSwap: true, clear: false, renderToScreen: false, setSize() { }, dispose() { }, render(_, write) {
  cam.updateMatrixWorld(); V.inv.value.copy(cam.projectionMatrixInverse); V.proj.value.copy(cam.projectionMatrix); V.world.value.copy(cam.matrixWorld);
  if (stats.clouds) { cloudM.uniforms.eye.value.copy(cam.position); run(cloudM, puffs); skyU.tCloud.value = puffs.texture; skyU.clouds.value = 1 } R.setRenderTarget(shot); R.clear(); cells.hide(cam); R.render(scene, cam); cells.show(); skyU.clouds.value = 0; now.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  const jump = last.distanceTo(cam.position) > 1.2; joinM.uniforms.before.value.copy(jump ? now : before); joinM.uniforms.blur.value = jump ? 0 : stats.blur; before.copy(now); last.copy(cam.position);
  const rich = stats.rich && sun.shadow.map; joinM.uniforms.rich.value = rich ? 1 : 0; if (rich) { airM.uniforms.tShadow.value = sun.shadow.map.depthTexture; airM.uniforms.shadowM.value.copy(sun.shadow.matrix); airM.uniforms.eye.value.copy(cam.position); joinM.uniforms.sunCol.value.copy(sun.color).multiplyScalar(sun.intensity); run(airM, half); run(softM, soft) } run(joinM, write) } };
const composer = new THREE.EffectComposer(R, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType })), bloom = new THREE.UnrealBloomPass(new THREE.Vector2(4, 4), .3, .55, 1.05);
composer.addPass(frame); composer.addPass(bloom); composer.addPass(new THREE.OutputPass());
composer.addPass(new THREE.ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: VERT, fragmentShader: 'uniform sampler2D tDiffuse;varying vec2 u;void main(){vec3 c=texture2D(tDiffuse,u).rgb;float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.16);c=mix(c,c*c*(3.-2.*c),.42);c*=mix(vec3(.97,.99,1.04),vec3(1.03,1.,.96),l);vec2 q=u-.5;c*=1.-dot(q,q)*.18;gl_FragColor=vec4(c,1.);}' }));

// Shadows get their own pass with everything in it, so a hidden building still casts one. This camera looks away and draws nothing itself.
const blind = new THREE.PerspectiveCamera(1, 1, .1, .2), speck = target(false); blind.position.y = 5000; blind.lookAt(0, 9000, 0);
const shade = () => { sea.visible = false; R.shadowMap.autoUpdate = true; R.setRenderTarget(speck); R.render(scene, blind); R.shadowMap.autoUpdate = false; sea.visible = true };

// The ocean's mirror: draw the scene again from below the surface, looking up. Layer 1 holds what the water leaves out.
const eye = new THREE.PerspectiveCamera(), aim = new THREE.Vector3(), flip = v => { v.y = 2 * sea.position.y - v.y; return v };
const reflect = () => { cam.updateMatrixWorld(); eye.position.copy(cam.position); flip(eye.position); aim.set(0, 0, -1).applyQuaternion(cam.quaternion).add(cam.position); flip(aim); eye.up.set(0, 1, 0).applyQuaternion(cam.quaternion); eye.up.y *= -1; eye.up.negate(); eye.lookAt(aim); eye.updateMatrixWorld(); eye.projectionMatrix.copy(cam.projectionMatrix); eye.projectionMatrix.elements[9] *= -1; eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert(); // the mirrored picture is upside down, so an off-centre view flips too
  seaU.mirrorM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse); sea.visible = false; R.setRenderTarget(mirror); R.clear(); R.render(scene, eye); R.setRenderTarget(null); sea.visible = true; seaU.tMirror.value = mirror.texture };
return { bloom, stats, seaU, plain() { seaU.mirrored.value = 0; R.shadowMap.autoUpdate = true; R.setRenderTarget(null); R.render(scene, cam) },
  render() { seaU.mirrored.value = stats.mirror ? 1 : 0; shade(); if (stats.mirror) reflect(); composer.render() },
  size(w, h, dpr, sharp) { const x = Math.round(w * dpr), y = Math.round(h * dpr), hx = Math.ceil(x / 2), hy = Math.ceil(y / 2); composer.setPixelRatio(dpr); composer.setSize(w, h); shot.setSize(x, y); half.setSize(hx, hy); soft.setSize(hx, hy); puffs.setSize(hx, hy); skyU.screen.value.set(x, y); mirror.setSize(Math.ceil(x * sharp), Math.ceil(y * sharp)); airM.uniforms.px.value.set(1 / x, 1 / y); softM.uniforms.px.value.set(1 / hx, 1 / hy) } };
};
