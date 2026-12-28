// A photograph that can be turned. The model wears the picture, projected back through the camera that took it:
// at rest the page shows exactly the photograph, from there a finger walks round the product.
import * as T from './lib/three.js';

T.ColorManagement.enabled = false; // every colour here is a colour of the picture, nothing is converted
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), RAD = Math.PI / 180, MARGIN = 0.16;

const VERTEX = `
uniform mat4 rest, photo; varying vec3 p0, n0, n1, v1; varying vec4 q0;
void main(){ vec4 r = rest * vec4(position, 1.); p0 = r.xyz; n0 = mat3(rest) * normal; q0 = photo * r; vec4 w = modelMatrix * vec4(position, 1.); n1 = mat3(modelMatrix) * normal; v1 = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const SKIN = `
precision highp float;
uniform sampler2D skin, seen; uniform mat4 photo; uniform vec4 crop, fit; uniform vec3 eye, tone, sun; uniform vec2 axis, range, arc; uniform float turns, free, soft, tall; varying vec3 p0, n0, n1, v1; varying vec4 q0;
const float PI = 3.14159265;
vec2 pic(vec4 q){ vec2 u = q.xy / q.w * vec2(.5, -.5); u = u * fit.xy + .5 + fit.zw; return vec2((u.x - crop.x) / crop.z, 1. - (u.y - crop.y) / crop.w); }
vec3 turned(vec3 p, float a){ float c = cos(a), s = sin(a); vec2 d = p.xz - axis; return vec3(axis.x + d.x * c + d.y * s, p.y, axis.y - d.x * s + d.y * c); }
vec2 at(float a){ return pic(photo * vec4(turned(p0, a), 1.)); }
vec3 shade(vec2 u){ return max(textureLod(skin, u, soft).rgb, vec3(.02)); }
float near(vec2 k, float d){ return step(d, texture2D(seen, k).r); }
float sees(vec3 p, vec4 q){ vec2 k = q.xy / q.w * .5 + .5, o = .5 / vec2(textureSize(seen, 0)); float d = (length(eye - p) - range.x) / range.y - .012; return (near(k - o, d) + near(k + o, d) + near(k + vec2(o.x, -o.y), d) + near(k + vec2(-o.x, o.y), d)) * .25; }
// down in a hollow part: straight up the wall to the first place the camera saw
vec2 up(float a){ vec3 p = turned(p0, a), o = p; float lo = 0., hi = tall; for (int i = 1; i <= 12; i++) { hi = tall * float(i) / 12.; p.y = o.y + hi; vec4 q = photo * vec4(p, 1.); if (near(q.xy / q.w * .5 + .5, (length(eye - p) - range.x) / range.y - .012) > .5) break; lo = hi; } for (int i = 0; i < 4; i++) { float m = (lo + hi) * .5; p.y = o.y + m; vec4 q = photo * vec4(p, 1.); if (near(q.xy / q.w * .5 + .5, (length(eye - p) - range.x) / range.y - .012) > .5) hi = m; else lo = m; } p.y = o.y + hi + tall * .025; return pic(photo * vec4(p, 1.)); }
// an angle anywhere round the product becomes one the camera saw well, back and forth without a jump
float fold(float f, float L){ return L * (1. - abs(mod(f / L + 1., 4.) - 2.)); }
void main(){
  float s = dot(n1, v1) < 0. ? -1. : 1.; vec3 N = normalize(n0) * s, E = normalize(eye - p0); vec2 u0 = pic(q0); vec3 here = texture2D(skin, u0).rgb, c;
  // did the camera see this point, and how squarely
  bool hollow = turns > .5 && dot(N.xz, p0.xz - axis) < 0.; float vis = 0., square = dot(N, E); if (hollow) for (int i = 1; i < 6; i++) { vec3 p = p0 - vec3(0., tall * .035 * float(i), 0.); vis += sees(p, photo * vec4(p, 1.)) * .2; } else vis = sees(p0, q0);
  if (turns > .5) { // round parts: what the camera did not see takes its pattern from what it saw, and keeps the light of its own side
    float f = atan(N.x, N.z) - atan(eye.x - axis.x, eye.z - axis.y); f = mod(f + PI, 2. * PI) - PI; float L = PI / 2. / turns; vec2 a = hollow ? vec2(1.3) : arc;
    // two copies of the pattern, half a step apart: where one would show its mirror line, the other stands
    float A = fold(f, L) - f, B = fold(f + L, L) - f, k = smoothstep(.36, .64, abs(fold(f, L)) / L), e = f > -a.x && f < a.y ? -1. : smoothstep(0., 1., (f > 0. ? f - a.y : f + 2. * PI - a.y) / (2. * PI - a.x - a.y)); vec3 lit;
    if (hollow) { vec2 x = up(A), y = up(B); c = mix(texture2D(skin, x).rgb / shade(x), texture2D(skin, y).rgb / shade(y), k); lit = e < 0. ? shade(up(0.)) : mix(shade(up(a.y - f)), shade(up(-a.x - f)), e); }
    else { vec2 x = at(A), y = at(B); c = mix(texture2D(skin, x).rgb / shade(x), texture2D(skin, y).rgb / shade(y), k); lit = e < 0. ? shade(at(0.)) : mix(shade(at(a.y - f)), shade(at(-a.x - f)), e); }
    c *= lit; vis = hollow ? smoothstep(.1, .95, vis) * smoothstep(.20, .45, square) : vis * smoothstep(.62, .82, square);
  } else { c = tone * (.78 + .34 * max(dot(N, sun), 0.) + .09 * N.y); vis *= smoothstep(.14, .42, square); }
  gl_FragColor = vec4(mix(c, here, mix(1., vis, free)), 1.);
}`;
const FLOOR_V = `uniform mat4 photo; varying vec4 q; void main(){ q = photo * vec4(position, 1.); gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); }`;
const FLOOR = `precision highp float; uniform sampler2D shadow; uniform vec3 ground; uniform float strength; varying vec4 q;
void main(){ vec2 u = q.xy / q.w * .5 + .5; if (q.w < 0. || u.x < 0. || u.y < 0. || u.x > 1. || u.y > 1.) discard; vec3 r = mix(vec3(1.), texture2D(shadow, u).rgb, strength); float m = min(r.r, min(r.g, r.b)); gl_FragColor = vec4(ground * (r - m), 1. - m); }`;

/**
 * stage: an element with the photograph in it, as large as the picture. product: the module product.js.
 * Gives back {set(yaw), point(x, y, z), yaw, on(fn), compare(), ready}. Without WebGL it gives back null and the photograph stays.
 */
export async function tangible(stage, product, {images = 'img/', still = false} = {}) {
	const S = product.scene, picture = stage.querySelector('img'), canvas = document.createElement('canvas'); let gl;
	try { gl = new T.WebGLRenderer({canvas, antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance'}); } catch { return null; }
	gl.outputColorSpace = T.LinearSRGBColorSpace; gl.toneMapping = T.NoToneMapping; gl.setClearColor(0, 0); canvas.setAttribute('aria-hidden', 'true'); canvas.style.cssText = `position:absolute;left:${-MARGIN * 100}%;top:${-MARGIN * 100}%;width:${100 + MARGIN * 200}%;height:${100 + MARGIN * 200}%;pointer-events:none;opacity:0`;
	const texture = async (n, mip) => { const i = new Image; i.src = images + n; await i.decode(); const t = new T.Texture(i); t.colorSpace = T.NoColorSpace; t.generateMipmaps = mip; t.minFilter = mip ? T.LinearMipmapLinearFilter : T.LinearFilter; t.anisotropy = mip ? 8 : 1; t.needsUpdate = true; return t; };
	const [D, skin, shadow, thing] = await Promise.all([fetch(images + 'skin.json').then((r) => r.json()), texture('skin.webp', true), texture('shadow.webp', false), product.build(T)]);

	const [W, H] = S.picture, cam = new T.PerspectiveCamera(S.camera.fov, W / H, 5, 20000), eye = new T.Vector3(...S.camera.at), look = new T.Vector3(...S.camera.to); cam.position.copy(eye); cam.lookAt(look); cam.updateMatrixWorld();
	const photo = cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse), scene = new T.Scene; thing.updateMatrixWorld(true); scene.add(thing);
	const box = new T.Box3().setFromObject(thing, true), mid = box.getCenter(new T.Vector3), reach = box.getSize(new T.Vector3).length(), range = new T.Vector2(eye.distanceTo(mid) - reach, reach * 2), rgb = (h) => new T.Vector3(...[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255));
	const pivot = new T.Vector3(...(S.pivot || [0, 0, 0])), names = {}, parts = []; thing.traverse((o) => o.isMesh && parts.push(o));

	// how far the camera saw at every place of the picture
	const seen = new T.WebGLRenderTarget(1024, Math.round(1024 * H / W), {type: T.HalfFloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter}), far = new T.ShaderMaterial({side: T.DoubleSide, uniforms: {range: {value: range}}, vertexShader: 'varying vec3 w; void main(){ w = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }', fragmentShader: 'uniform vec2 range; varying vec3 w; void main(){ gl_FragColor = vec4((length(cameraPosition - w) - range.x) / range.y, 0., 0., 1.); }'});
	scene.overrideMaterial = far; gl.setRenderTarget(seen); gl.setClearColor(0xffffff, 1); gl.clear(); gl.render(scene, cam); gl.setRenderTarget(null); gl.setClearColor(0, 0); scene.overrideMaterial = null; far.dispose();

	const all = {photo: {value: photo}, skin: {value: skin}, seen: {value: seen.texture}, crop: {value: new T.Vector4(...D.crop)}, fit: {value: new T.Vector4(...D.fit)}, eye: {value: eye.clone()}, sun: {value: new T.Vector3(...S.light).normalize()}, range: {value: range}, free: {value: 0}, tall: {value: box.max.y - box.min.y}, soft: {value: Math.log2(skin.image.width / 22)}};
	parts.forEach((m, i) => { let n = m.name || 'part' + (i + 1); names[n] = (names[n] || 0) + 1; if (names[n] > 1) n += names[n]; const axis = new T.Vector3().setFromMatrixPosition(m.matrixWorld); m.material = new T.ShaderMaterial({vertexShader: VERTEX, fragmentShader: SKIN, side: T.DoubleSide, uniforms: {...all, rest: {value: m.matrixWorld.clone()}, tone: {value: new T.Vector3(...(D.tones[n] || [0.6, 0.6, 0.6]))}, axis: {value: new T.Vector2(axis.x, axis.z)}, arc: {value: new T.Vector2(...(D.arcs[n] || [1, 1]))}, turns: {value: D.arcs[n] ? Math.ceil(Math.PI / 2 / Math.min(Math.PI / 4, ...D.arcs[n])) : 0}}}); m.frustumCulled = false; });
	const floor = new T.Mesh(new T.PlaneGeometry(reach * 30, reach * 30).rotateX(-Math.PI / 2), new T.ShaderMaterial({vertexShader: FLOOR_V, fragmentShader: FLOOR, uniforms: {photo: all.photo, shadow: {value: shadow}, ground: {value: rgb(D.ground)}, strength: {value: 1}}, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendEquation: T.AddEquation})); floor.renderOrder = -1; floor.frustumCulled = false; scene.add(floor);
	const world = new T.Group; world.position.copy(pivot); thing.position.sub(pivot); floor.position.sub(pivot); world.add(thing, floor); scene.add(world);

	const heard = new Set, me = {ready: false, yaw: 0, pitch: 0}; let speed = 0, held = null, drawn = '', awake = true, busy = 0, last = 0;
	const LIMIT = S.turn >= 360 ? Infinity : S.turn;
	const size = () => { const r = stage.getBoundingClientRect(); gl.setPixelRatio(Math.min(devicePixelRatio || 1, innerWidth < 760 ? 2.5 : 2)); gl.setSize(Math.round(r.width * (1 + 2 * MARGIN)), Math.round(r.height * (1 + 2 * MARGIN)), false); cam.setViewOffset(W, H, -MARGIN * W, -MARGIN * H, W * (1 + 2 * MARGIN), H * (1 + 2 * MARGIN)); drawn = ''; };
	const draw = () => {
		const key = me.yaw.toFixed(3) + me.pitch.toFixed(3); if (key === drawn) return; drawn = key; world.rotation.y = me.yaw * RAD; const p = me.pitch * RAD, d = eye.clone().sub(look), r = new T.Vector3(1, 0, 0).applyQuaternion(cam.quaternion); cam.position.copy(look).add(d.applyAxisAngle(r, -p)); cam.lookAt(look); cam.updateMatrixWorld();
		const a = Math.abs((me.yaw + 180) % 360 - 180 || 0); all.free.value = clamp(Math.max(a / 9, Math.abs(me.pitch) / 6), 0, 1); floor.material.uniforms.strength.value = 1 - 0.42 * T.MathUtils.smoothstep(a, 8, 70); gl.render(scene, cam); heard.forEach((f) => f(me)); stage.setAttribute('aria-valuenow', Math.round(((me.yaw % 360) + 540) % 360 - 180));
	};
	Object.assign(me, {
		set(yaw, pitch = 0) { me.yaw = yaw; me.pitch = pitch; speed = 0; busy++; draw(); },
		/** Where a point of the product, in millimetres, is on the stage right now, in pixels from its corner. fixed: a point that does not turn along. */
		point(x, y, z, fixed) { const v = new T.Vector3(x, y, z); if (!fixed) world.localToWorld(v.sub(pivot)); v.project(cam); const r = stage.getBoundingClientRect(), k = 1 + 2 * MARGIN; return [((v.x + 1) / 2 * k - MARGIN) * r.width, ((1 - v.y) / 2 * k - MARGIN) * r.height]; },
		on(f) { heard.add(f); f(me); return () => heard.delete(f); },
		/** How far the live picture is from the photograph, in levels of 255, on the product. Used by tools/run.mjs check. */
		compare() { me.set(0); drawn = ''; draw(); const w = 800, h = Math.round(800 * H / W), c = [0, 1].map(() => Object.assign(document.createElement('canvas'), {width: w, height: h}).getContext('2d', {willReadFrequently: true})), k = 1 + 2 * MARGIN; c[0].drawImage(picture, 0, 0, w, h); c[1].fillStyle = D.ground; c[1].fillRect(0, 0, w, h); c[1].drawImage(canvas, -MARGIN * w, -MARGIN * h, w * k, h * k); const [a, b] = c.map((x) => x.getImageData(0, 0, w, h).data), [x0, y0, cw, ch] = D.crop; let s = 0, n = 0; for (let y = Math.round(y0 * h); y < (y0 + ch) * h - 1; y++) for (let x = Math.round(x0 * w); x < (x0 + cw) * w - 1; x++) { const i = (y * w + x) * 4; for (let j = 0; j < 3; j++) { s += Math.abs(a[i + j] - b[i + j]); n++; } } return s / n; },
	});

	// a finger moves it sideways, the page still scrolls up and down; arrows on a keyboard
	stage.style.touchAction = 'pan-y'; stage.tabIndex = 0; stage.setAttribute('role', 'slider'); stage.setAttribute('aria-valuemin', LIMIT < 180 ? -LIMIT : -180); stage.setAttribute('aria-valuemax', LIMIT < 180 ? LIMIT : 180);
	const turn = (v) => { const y = me.yaw + v; me.yaw = LIMIT === Infinity ? y : Math.abs(y) > LIMIT ? me.yaw + v * 0.25 : y; };
	stage.addEventListener('pointerdown', (e) => { if (e.button) return; held = {x: e.clientX, y: e.clientY, t: e.timeStamp}; speed = 0; busy++; stage.setPointerCapture(e.pointerId); stage.classList.add('held'); });
	stage.addEventListener('pointermove', (e) => { if (!held) return; const k = 190 / stage.clientWidth, dt = Math.max(1, e.timeStamp - held.t), dx = (e.clientX - held.x) * k; turn(dx); speed = speed * 0.6 + dx / dt * 1000 * 0.4; if (e.pointerType === 'mouse') me.pitch = clamp(me.pitch + (e.clientY - held.y) * k * 0.5, -4, 9); held = {x: e.clientX, y: e.clientY, t: e.timeStamp}; });
	for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) stage.addEventListener(n, (e) => { if (!held) return; if (e.timeStamp - held.t > 90) speed = 0; held = null; stage.classList.remove('held'); });
	stage.addEventListener('keydown', (e) => { const v = {ArrowLeft: -12, ArrowRight: 12}[e.key]; if (!v) return; e.preventDefault(); busy++; speed += v * 5; });
	const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
	const loop = (t) => { const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; if (awake) { if (!held) { if (Math.abs(speed) > 0.05) { turn(speed * dt); speed *= Math.exp(-4.2 * dt); } if (Math.abs(me.yaw) > LIMIT) me.yaw += (Math.sign(me.yaw) * LIMIT - me.yaw) * (1 - Math.exp(-9 * dt)); if (me.pitch) me.pitch *= Math.exp(-2.4 * dt); if (Math.abs(me.pitch) < 0.01) me.pitch = 0; } draw(); } requestAnimationFrame(loop); };
	new IntersectionObserver(([e]) => { awake = e.isIntersecting; }).observe(stage); new ResizeObserver(() => { size(); draw(); }).observe(stage); canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); picture.style.visibility = ''; canvas.style.opacity = 0; }); canvas.addEventListener('webglcontextrestored', () => location.reload());

	// the photograph is there first. The live picture takes its place when it is ready, and nobody sees the change
	size(); await gl.compileAsync(scene, cam); draw(); picture.after(canvas); await picture.decode?.().catch(() => 0); requestAnimationFrame(() => { canvas.style.opacity = 1; picture.style.visibility = 'hidden'; stage.classList.add('live'); me.ready = true; });
	if (!still && !calm) { const mine = busy, t0 = performance.now() + 1100, sway = (t) => { if (busy !== mine) return; const u = clamp((t - t0) / 3400, 0, 1); me.yaw = Math.sin(u * Math.PI * 2) * 13 * Math.sin(u * Math.PI); if (u < 1) requestAnimationFrame(sway); }; requestAnimationFrame(sway); } // one small movement says: this can be turned
	requestAnimationFrame(loop); return me;
}
