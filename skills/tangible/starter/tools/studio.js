// Runs inside the browser. draft() draws the product as a simple photograph, fit() lays the finished picture over the model.
import * as T from '../site/lib/three.js';
import {build, scene as S} from '../site/product.js';

const [W, H] = S.picture, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), step = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const paint = new T.WebGLRenderer({antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance'}); paint.setPixelRatio(1); document.body.append(paint.domElement);
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export const camera = () => { const c = new T.PerspectiveCamera(S.camera.fov, W / H, 5, 20000); c.position.set(...S.camera.at); c.lookAt(...S.camera.to); c.updateMatrixWorld(); c.updateProjectionMatrix(); return c; };
const meshes = (g) => { const m = []; g.updateMatrixWorld(true); g.traverse((o) => o.isMesh && m.push(o)); return m; };
const names = (list) => { const seen = {}; return list.map((m, i) => { const n = m.name || 'part' + (i + 1); seen[n] = (seen[n] || 0) + 1; return seen[n] > 1 ? n + seen[n] : n; }); };

function room() { // what a shiny surface mirrors: a tall window on one side, a pale wall on the other, a white ceiling
	const s = new T.Scene, l = new T.Vector3(...S.light), wall = (w, h, x, y, z, c, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({color: new T.Color(c).multiplyScalar(k), side: 2})); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
	s.background = new T.Color('#8d8983').multiplyScalar(0.55); const x = Math.sign(l.x) || -1; for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) wall(23, 20, x * (62 - i * 17), 18 + j * 22, 46 + i * 17, '#fff8ee', 8);
	wall(90, 60, -x * 80, 30, -10, '#efe9e0', 0.9); wall(160, 160, 0, -60, 0, '#cfcac3', 0.8); wall(160, 40, 0, 95, 0, '#ffffff', 1.1); return s;
}
window.draft = async (N = 72) => {
	const g = await build(T), list = meshes(g), box = new T.Box3().setFromObject(g, true), mid = box.getCenter(new T.Vector3), size = box.getSize(new T.Vector3).length(), s = new T.Scene;
	for (const m of list) { m.castShadow = m.receiveShadow = true; } s.add(g);
	paint.setSize(W, H); paint.toneMapping = T.NoToneMapping; paint.shadowMap.enabled = true; paint.shadowMap.type = T.PCFShadowMap; paint.setClearColor(0, 1);
	const pm = new T.PMREMGenerator(paint); s.environment = pm.fromScene(room(), 0.012, 1, 400).texture; s.environmentIntensity = 0.9; paint.setSize(W, H);
	const floor = new T.Mesh(new T.PlaneGeometry(size * 40, size * 40), new T.MeshStandardMaterial({color: '#c9c9c9', roughness: 1, envMapIntensity: 0})); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; s.add(floor);
	const dir = new T.Vector3(...S.light).normalize(), far = size * 4, light = (c, k) => { const l = new T.DirectionalLight(c, k); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); Object.assign(l.shadow.camera, {left: -size, right: size, top: size, bottom: -size, near: size * 0.5, far: size * 8}); l.shadow.bias = -0.0004; l.shadow.normalBias = size * 0.0015; l.target.position.copy(mid); s.add(l, l.target); return l; };
	const key = light('#fff6ea', 1.05), dome = light('#f3f5f8', 1.25), c = camera();
	const one = new T.WebGLRenderTarget(W, H, {type: T.HalfFloatType, samples: 4}), sum = new T.WebGLRenderTarget(W, H, {type: T.FloatType, depthBuffer: false});
	const quad = (fragment, uniforms, o = {}) => { const q = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({uniforms, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: fragment, depthTest: false, depthWrite: false, ...o})); q.frustumCulled = false; const z = new T.Scene; z.add(q); return z; };
	const add = quad('uniform sampler2D t;uniform float k;varying vec2 u;void main(){gl_FragColor=vec4(texture2D(t,u).rgb*k,k);}', {t: {value: one.texture}, k: {value: 1 / N}}, {blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendEquation: T.AddEquation, transparent: true}), flat = new T.Camera;
	paint.setRenderTarget(sum); paint.setClearColor(0, 0); paint.clear(); const h = (i, b) => { let f = 1, x = 0; i++; while (i) { f /= b; x += f * (i % b); i = Math.floor(i / b); } return x; };
	const side = new T.Vector3().crossVectors(dir, new T.Vector3(0, 1, 0)).normalize(), up = new T.Vector3().crossVectors(side, dir);
	for (let i = 0; i < N; i++) { // the window is large and the sky larger: many small lights, averaged
		key.position.copy(mid).addScaledVector(dir, far).addScaledVector(side, (h(i, 2) - 0.5) * far * 0.42).addScaledVector(up, (h(i, 3) - 0.5) * far * 0.42); const e = Math.asin(Math.sqrt(0.06 + 0.94 * h(i, 5))), a = h(i, 7) * 6.2832; dome.position.copy(mid).add(new T.Vector3(Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a)).multiplyScalar(far));
		c.setViewOffset(W, H, h(i, 2) - 0.5, h(i, 3) - 0.5, W, H); paint.setRenderTarget(one); paint.setClearColor(0, 1); paint.clear(); paint.render(s, c); paint.autoClear = false; paint.setRenderTarget(sum); paint.render(add, flat); paint.autoClear = true;
	}
	const G = new T.Color(S.ground), lum = 0.2126 * G.r + 0.7152 * G.g + 0.0722 * G.b, probe = new Float32Array(4); paint.readRenderTargetPixels(sum, Math.round(W * 0.03), Math.round(H * 0.04), 1, 1, probe);
	const show = quad('uniform sampler2D t;uniform vec3 g;varying vec2 u;void main(){vec3 x=texture2D(t,u).rgb*g;x*=1.-.10*dot(u-.5,u-.5);x=mix(x,vec3(.74)+.26*(1.-exp(-(x-.74)/.26)),step(.74,x));gl_FragColor=vec4(mix(12.92*x,1.055*pow(max(x,1e-6),vec3(1./2.4))-.055,step(.0031308,x)),1.);}', {t: {value: sum.texture}, g: {value: new T.Vector3(G.r, G.g, G.b).multiplyScalar(1 / probe[1]).lerp(new T.Vector3(1, 1, 1).multiplyScalar(lum / probe[1]), 0.5)}});
	paint.setRenderTarget(null); paint.render(show, flat); const url = paint.domElement.toDataURL('image/png'); s.environment.dispose(); one.dispose(); sum.dispose();
	const p = new T.Vector3, b = [9, 9, -9, -9]; for (const m of list) { const q = m.geometry.attributes.position; for (let i = 0; i < q.count; i += 3) { p.fromBufferAttribute(q, i).applyMatrix4(m.matrixWorld).project(camera()); b[0] = Math.min(b[0], p.x); b[1] = Math.min(b[1], p.y); b[2] = Math.max(b[2], p.x); b[3] = Math.max(b[3], p.y); } }
	return {url, parts: names(list), faces: list.reduce((n, m) => n + (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3, 0), box: {left: (b[0] + 1) / 2, right: (b[2] + 1) / 2, top: (1 - b[3]) / 2, bottom: (1 - b[1]) / 2}, size: box.getSize(new T.Vector3).toArray().map((v) => +v.toFixed(1)), stands: +box.min.y.toFixed(2)};
};

// ---------------------------------------------------------------- the finished picture on the model
const load = async (u) => { const i = new Image; i.src = u; await i.decode(); return i; };
const pixels = (i, w, h) => { const c = canvas(w, h), x = c.getContext('2d', {willReadFrequently: true}); const k = Math.max(w / i.width, h / i.height); x.imageSmoothingQuality = 'high'; x.drawImage(i, (w - i.width * k) / 2, (h - i.height * k) / 2, i.width * k, i.height * k); return x.getImageData(0, 0, w, h).data; };
const grey = (d) => { const o = new Float32Array(d.length / 4); for (let i = 0; i < o.length; i++) o[i] = (0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2]) / 255; return o; };
const blur = (a, w, h, s, n = 1) => { // three passes of a box are close to a soft blur
	const r = Math.max(1, Math.round(s * 0.95)); let q = a; const o = new Float32Array(a.length), t = new Float32Array(a.length), k = 1 / (2 * r + 1);
	for (let p = 0; p < 3; p++) { for (let y = 0; y < h; y++) for (let c = 0; c < n; c++) { let v = 0; for (let x = -r; x <= r; x++) v += q[(y * w + clamp(x, 0, w - 1)) * n + c]; for (let x = 0; x < w; x++) { t[(y * w + x) * n + c] = v * k; v += q[(y * w + Math.min(w - 1, x + r + 1)) * n + c] - q[(y * w + Math.max(0, x - r)) * n + c]; } }
		for (let x = 0; x < w; x++) for (let c = 0; c < n; c++) { let v = 0; for (let y = -r; y <= r; y++) v += t[(clamp(y, 0, h - 1) * w + x) * n + c]; for (let y = 0; y < h; y++) { o[(y * w + x) * n + c] = v * k; v += t[(Math.min(h - 1, y + r + 1) * w + x) * n + c] - t[(Math.max(0, y - r) * w + x) * n + c]; } } q = o.slice(); }
	return q;
};
const edges = (a, w, h, s) => { const o = new Float32Array(a.length); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; o[i] = Math.min(0.25, Math.hypot(a[i + 1] - a[i - 1], a[i + w] - a[i - w])); } return blur(o, w, h, s); };
/** Where the picture sits against the draft: size and place. Image tools like to move things a little. */
function place(real, draft) {
	const at = (w, h, s) => [edges(grey(pixels(real, w, h)), w, h, s), edges(grey(pixels(draft, w, h)), w, h, s)];
	const score = (R, D, w, h, kx, ky, dx, dy) => { let a = 0, b = 0, c = 0, m = 0, n = 0, k = 0; for (let y = 4; y < h - 4; y += 1) { const Y = (y - h / 2 - dy) / ky + h / 2; if (Y < 0 || Y >= h - 1) continue; const y0 = Y | 0, v = Y - y0; for (let x = 4; x < w - 4; x += 1) { const X = (x - w / 2 - dx) / kx + w / 2; if (X < 0 || X >= w - 1) continue; const x0 = X | 0, u = X - x0, i = y0 * w + x0, d = (D[i] * (1 - u) + D[i + 1] * u) * (1 - v) + (D[i + w] * (1 - u) + D[i + w + 1] * u) * v, r = R[y * w + x]; a += r * d; b += r * r; c += d * d; m += r; n += d; k++; } } return (a - m * n / k) / Math.sqrt(Math.max(1e-9, (b - m * m / k) * (c - n * n / k))); };
	let w = 200, h = Math.round(200 * H / W), [R, D] = at(w, h, 1.6), best = [-1, 1, 1, 0, 0]; const seek = (ks, as, ds) => { const [, kx0, ky0, dx0, dy0] = best; for (const k of ks) for (const a of as) for (const dx of ds) for (const dy of ds) { const t = [0, kx0 + k, ky0 + k + a, dx0 + dx, dy0 + dy]; t[0] = score(R, D, w, h, t[1], t[2], t[3], t[4]); if (t[0] > best[0]) best = t; } };
	const span = (r, s) => { const o = []; for (let v = -r; v <= r + 1e-9; v += s) o.push(v); return o; };
	seek(span(0.09, 0.03), [0], span(12, 2)); seek(span(0.03, 0.015), [0], span(2, 1)); w = 480; h = Math.round(480 * H / W); [R, D] = at(w, h, 1.3); best = [-1, best[1], best[2], best[3] * 2.4, best[4] * 2.4]; seek(span(0.012, 0.006), [-0.008, 0, 0.008], span(2, 1)); seek(span(0.004, 0.002), [-0.004, 0, 0.004], span(0.75, 0.25)); seek(span(0.001, 0.001), [-0.001, 0, 0.001], span(0.25, 0.125));
	return {match: best[0], fit: [best[1], best[2], best[3] / w, best[4] / h]};
}
/** Fills what is missing from what lies round it, coarse to fine. */
function fill(rgb, ok, w, h) {
	const L = [[rgb, ok, w, h]]; while (Math.min(w, h) > 2) { const [a, b, W0, H0] = L.at(-1), w1 = Math.ceil(W0 / 2), h1 = Math.ceil(H0 / 2), A = new Float32Array(w1 * h1 * 3), B = new Float32Array(w1 * h1); for (let y = 0; y < H0; y++) for (let x = 0; x < W0; x++) { const i = y * W0 + x, j = (y >> 1) * w1 + (x >> 1), k = b[i]; B[j] += k; for (let c = 0; c < 3; c++) A[j * 3 + c] += a[i * 3 + c] * k; } for (let j = 0; j < B.length; j++) if (B[j] > 0) { for (let c = 0; c < 3; c++) A[j * 3 + c] /= B[j]; B[j] = Math.min(1, B[j]); } L.push([A, B, w1, h1]); w = w1; h = h1; }
	let cur = L.at(-1)[0]; for (let n = L.length - 2; n >= 0; n--) { const [a, b, W0, H0] = L[n], w1 = L[n + 1][2], h1 = L[n + 1][3], o = new Float32Array(W0 * H0 * 3); for (let y = 0; y < H0; y++) { const Y = clamp((y + 0.5) / 2 - 0.5, 0, h1 - 1), y0 = Y | 0, y1 = Math.min(h1 - 1, y0 + 1), v = Y - y0; for (let x = 0; x < W0; x++) { const X = clamp((x + 0.5) / 2 - 0.5, 0, w1 - 1), x0 = X | 0, x1 = Math.min(w1 - 1, x0 + 1), u = X - x0, i = y * W0 + x, k = b[i]; for (let c = 0; c < 3; c++) o[i * 3 + c] = k * a[i * 3 + c] + (1 - k) * ((cur[(y0 * w1 + x0) * 3 + c] * (1 - u) + cur[(y0 * w1 + x1) * 3 + c] * u) * (1 - v) + (cur[(y1 * w1 + x0) * 3 + c] * (1 - u) + cur[(y1 * w1 + x1) * 3 + c] * u) * v); } } cur = o; }
	return cur;
}
/** The picture seen through the model: which part every pixel shows, and how much it faces the camera. fit moves the model onto the picture. */
function maps(g, list, fit) {
	const c = camera(), P = new T.Matrix4().set(fit[0], 0, 0, 2 * fit[2], 0, fit[1], 0, -2 * fit[3], 0, 0, 1, 0, 0, 0, 0, 1); c.projectionMatrix.premultiply(P); c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
	const t = new T.WebGLRenderTarget(W, H, {type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter}), s = new T.Scene, keep = list.map((m) => m.material); s.add(g);
	list.forEach((m, i) => { m.material = new T.ShaderMaterial({side: T.DoubleSide, uniforms: {id: {value: i + 1}}, vertexShader: 'varying vec3 n,v;void main(){vec4 w=modelMatrix*vec4(position,1.);n=mat3(modelMatrix)*normal;v=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'uniform float id;varying vec3 n,v;void main(){gl_FragColor=vec4(id,abs(dot(normalize(n),normalize(v))),0.,1.);}'}); });
	paint.setRenderTarget(t); paint.setClearColor(0, 0); paint.clear(); paint.render(s, c); const d = new Float32Array(W * H * 4); paint.readRenderTargetPixels(t, 0, 0, W, H, d); paint.setRenderTarget(null); t.dispose(); list.forEach((m, i) => { m.material = keep[i]; });
	const id = new Uint8Array(W * H), face = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = ((H - 1 - y) * W + x) * 4, i = y * W + x; id[i] = Math.round(d[a]); face[i] = d[a + 1]; } return {id, face};
}
const webp = (rgb, w, h, q, crop = [0, 0, w, h]) => { const [x0, y0, cw, ch] = crop, c = canvas(cw, ch), x = c.getContext('2d'), o = x.createImageData(cw, ch); for (let y = 0; y < ch; y++) for (let i = 0; i < cw; i++) { const a = ((y + y0) * w + i + x0) * 3, b = (y * cw + i) * 4; for (let k = 0; k < 3; k++) o.data[b + k] = clamp(rgb[a + k]) * 255 + 0.5; o.data[b + 3] = 255; } x.putImageData(o, 0, 0); return c.toDataURL('image/webp', q); };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

window.fit = async (picture, drawn, own) => {
	const real = await load(picture), draft = await load(drawn), {match, fit} = own ? {match: 1, fit: [1, 1, 0, 0]} : place(real, draft), g = await build(T), list = meshes(g), N = names(list), {id, face} = maps(g, list, fit), n = W * H, d = pixels(real, W, H), G = hex(S.ground), rgb = new Float32Array(n * 3);
	for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) rgb[i * 3 + c] = d[i * 4 + c] / 255;
	// how far every pixel is from the product, coarse: enough to stay away from it
	const solid = new Float32Array(n); for (let i = 0; i < n; i++) solid[i] = id[i] ? 1 : 0; const near = blur(solid, W, H, 10), inner = blur(solid, W, H, 1.4);
	// the ground: one smooth surface through all pixels that are neither product nor shadow
	const F = (x, y) => [1, x, y, x * x, y * y, x * y, x * x * x, y * y * y, x * x * y, x * y * y], pts = []; for (let y = 6; y < H; y += 12) for (let x = 6; x < W; x += 12) { const i = y * W + x; if (near[i] < 0.002) pts.push([F(x / W * 2 - 1, y / H * 2 - 1), rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]]); }
	const solve = (use, c) => { const A = Array.from({length: 10}, () => new Float64Array(11)); for (const p of use) for (let r = 0; r < 10; r++) { for (let k = 0; k < 10; k++) A[r][k] += p[0][r] * p[0][k]; A[r][10] += p[0][r] * p[c]; } for (let r = 0; r < 10; r++) A[r][r] += 1e-3; for (let r = 0; r < 10; r++) { let b = r; for (let k = r + 1; k < 10; k++) if (Math.abs(A[k][r]) > Math.abs(A[b][r])) b = k; [A[r], A[b]] = [A[b], A[r]]; for (let k = 0; k < 10; k++) if (k !== r) { const f = A[k][r] / A[r][r]; for (let j = r; j < 11; j++) A[k][j] -= f * A[r][j]; } } return A.map((r, k) => r[10] / r[k]); };
	const wall = [1, 2, 3].map((c) => { let use = pts, w; for (let k = 0; k < 6; k++) { w = solve(use, c); const next = pts.filter((p) => { const e = p[c] - p[0].reduce((s, v, j) => s + v * w[j], 0); return e > -0.012 && e < 0.03; }); if (next.length < 60) break; use = next; } return w; }), clean = new Float32Array(n * 3), rest = [];
	for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const f = F(x / W * 2 - 1, y / H * 2 - 1), i = y * W + x; for (let c = 0; c < 3; c++) { let v = 0; for (let k = 0; k < 10; k++) v += f[k] * wall[c][k]; clean[i * 3 + c] = clamp(rgb[i * 3 + c] / Math.max(0.05, v) * G[c]); } }
	// the shadow: how much darker the paper is than plain paper. Under the product it is filled in from the sides
	const free = new Float32Array(n), dark = new Float32Array(n * 3); for (let i = 0; i < n; i++) { free[i] = inner[i] < 0.012 ? 1 : 0; for (let c = 0; c < 3; c++) dark[i * 3 + c] = clamp(clean[i * 3 + c] / G[c], 0, 1); }
	let shadow = blur(fill(dark, free, W, H), W, H, 1.6, 3); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = step(0, 0.09, Math.min(x, W - 1 - x) / W) * step(0, 0.09, Math.min(y, H - 1 - y) / H); for (let c = 0; c < 3; c++) { const i = (y * W + x) * 3 + c; shadow[i] = 1 - clamp(1 - shadow[i] - 0.006) * k; } }
	// the skin: the picture on the product only, its last pixels run on outwards, so that no paper sticks to an edge
	const good = new Float32Array(n); for (let i = 0; i < n; i++) good[i] = id[i] && inner[i] > 0.86 ? 1 : 0; const skin = fill(clean, good, W, H);
	const tones = {}, seen = {}; N.forEach((name, k) => { const v = [0, 0, 0]; let w = 0, all = 0; for (let i = 0; i < n; i++) if (id[i] === k + 1) { all++; if (good[i] && face[i] > 0.35) { w++; for (let c = 0; c < 3; c++) v[c] += clean[i * 3 + c]; } } seen[name] = all; const m = list[k].material, own = (Array.isArray(m) ? m[0] : m).color?.clone().convertLinearToSRGB(); tones[name] = w > 40 ? v.map((q) => +(q / w).toFixed(4)) : own ? [own.r, own.g, own.b].map((q) => +q.toFixed(4)) : [0.6, 0.6, 0.6]; });
	// round parts: how far to the left and to the right of its middle the camera saw them freely, in radians
	const arcs = {}, cam = camera(), px = (v) => { const q = v.clone().project(cam); return [((q.x * fit[0] + 1) / 2 + fit[2]) * W, ((1 - q.y * fit[1]) / 2 + fit[3]) * H].map(Math.round); };
	list.forEach((m, k) => { if (!m.userData.round) return; const P = m.geometry.attributes.position, Q = m.geometry.attributes.normal, o = new T.Vector3().setFromMatrixPosition(m.matrixWorld), az = Math.atan2(cam.position.x - o.x, cam.position.z - o.z), mine = (v, e) => { const [x, y] = px(v); return [-e, 0, e].every((d) => id[clamp(y, 0, H - 1) * W + clamp(x + d, 0, W - 1)] === k + 1); }, start = [], v = new T.Vector3, q = new T.Vector3;
		for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); q.fromBufferAttribute(Q, i).transformDirection(m.matrixWorld); if (q.dot(cam.position.clone().sub(v)) < 0) q.negate(); if (Math.hypot(q.x, q.z) > 0.3 && Math.abs(Math.atan2(q.x, q.z) - az) < 0.05 && mine(v, 8)) start.push(v.clone()); }
		const reach = (s) => { let a = 0; for (; a < 1.2; a += 0.04) { const c = Math.cos((a + 0.04) * s), d = Math.sin((a + 0.04) * s), n = start.filter((p) => mine(v.set(o.x + (p.x - o.x) * c + (p.z - o.z) * d, p.y, o.z - (p.x - o.x) * d + (p.z - o.z) * c), 14)).length; if (n < start.length * 0.92) break; } return +Math.max(0.2, a).toFixed(2); }; if (start.length > 2) arcs[N[k]] = [reach(-1), reach(1)]; });
	let x0 = W, y0 = H, x1 = 0, y1 = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (id[y * W + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const pad = 24, crop = [Math.max(0, x0 - pad), Math.max(0, y0 - pad)]; crop.push(Math.min(W, x1 + pad) - crop[0], Math.min(H, y1 + pad) - crop[1]);
	const photo = new Float32Array(n * 3); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, k = Math.max(step(0, 0.09, Math.min(x, W - 1 - x) / W) * step(0, 0.09, Math.min(y, H - 1 - y) / H), id[i] ? 1 : 0); for (let c = 0; c < 3; c++) { const j = i * 3 + c; photo[j] = id[i] || inner[i] > 0.012 ? clean[j] : G[c] * shadow[j] * k + G[c] * (1 - k); } }
	// for the eye: the outline of the model drawn over the picture
	const see = canvas(W, H), z = see.getContext('2d'); z.putImageData(new ImageData(new Uint8ClampedArray(d), W, H), 0, 0); const o = z.getImageData(0, 0, W, H); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (id[i] !== id[i + 1] || id[i] !== id[i + W] || id[i] !== id[i - 1] || id[i] !== id[i - W]) { o.data[i * 4] = 236; o.data[i * 4 + 1] = 70; o.data[i * 4 + 2] = 40; } } z.putImageData(o, 0, 0);
	const small = async (rgbs, q, w2) => { const i = await load(webp(rgbs, W, H, 0.98)), c = canvas(w2, Math.round(w2 * H / W)), k = c.getContext('2d'); k.imageSmoothingQuality = 'high'; k.drawImage(i, 0, 0, c.width, c.height); return c.toDataURL('image/webp', q); };
	return {match, files: {'photo.webp': webp(photo, W, H, 0.9), 'photo-s.webp': await small(photo, 0.88, 900), 'skin.webp': webp(skin, W, H, 0.92, crop), 'shadow.webp': await small(shadow, 0.92, 800)}, see: see.toDataURL('image/jpeg', 0.88), seen, size: [real.width, real.height],
		data: {made: 'by tools/run.mjs fit, do not edit', picture: [W, H], fit: fit.map((v) => +v.toFixed(5)), crop: crop.map((v, i) => +(v / (i % 2 ? H : W)).toFixed(6)), ground: S.ground, tones, arcs}};
};
window.ready = true;
