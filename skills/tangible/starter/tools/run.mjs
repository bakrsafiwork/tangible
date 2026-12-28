#!/usr/bin/env node
// node tools/run.mjs draft            draws the model as a simple photograph: work/draft.png
// node tools/run.mjs fit [picture]    lays the finished picture (work/picture.png, .jpg or .webp) over the model and writes site/img. Without a picture it takes the draft, so the page can be tried at once
// node tools/run.mjs look             the page on a phone and a desktop, and the product turned: work/look.png
// node tools/run.mjs check            measures the page: still picture against photograph, widths, errors, weight
// node tools/run.mjs serve [port]     opens the page for you on http://127.0.0.1:4700
import {existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync} from 'node:fs';
import {extname, isAbsolute, join, relative} from 'node:path';
import {pathToFileURL} from 'node:url';
import {open} from './browser.mjs';
import {ROOT, serve} from './serve.mjs';

const [what = 'help', arg] = process.argv.slice(2), at = (...p) => join(ROOT, ...p), short = (p) => relative(process.cwd(), p) || '.', bytes = (u) => Buffer.from(u.slice(u.indexOf(',') + 1), 'base64'), pct = (v) => Math.round(v * 100) + ' %';
const MIME = {'.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif'}, url = (p) => `data:${MIME[extname(p).toLowerCase()] || 'image/png'};base64,${readFileSync(p).toString('base64')}`;
const studio = async (job) => { const s = await serve(), b = await open(null, {width: 1000, height: 600}); try { await b.go(s.url + '/~/tools/studio.html'); await b.until('window.ready', 30); return await job(b); } catch (e) { throw new Error(e.message + (b.heard.length ? '\n' + b.heard.slice(0, 4).join('\n') : '')); } finally { await b.close(); s.close(); } };
const page = async (job) => { const s = await serve(), b = await open(null); try { return await job(b, s.url); } finally { await b.close(); s.close(); } };
const seconds = Date.now(); mkdirSync(at('work'), {recursive: true}); mkdirSync(at('site/img'), {recursive: true});

const jobs = {
	async draft() {
		const r = await studio((b) => b.js('draft()')); writeFileSync(at('work/draft.png'), bytes(r.url)); const {box: k} = r;
		console.log(`${short(at('work/draft.png'))}   ${r.parts.length} parts (${r.parts.join(', ')}), ${Math.round(r.faces)} faces, ${r.size.join(' x ')} mm`);
		console.log(`in the picture: ${pct(k.left)} to ${pct(k.right)} from the left, ${pct(k.top)} to ${pct(k.bottom)} from the top`);
		if (Math.abs(r.stands) > 0.5) console.log(`! it stands ${r.stands} mm above or below the paper; its lowest point should be y = 0`);
		if (k.left < 0.08 || k.right > 0.92 || k.top < 0.08 || k.bottom > 0.92) console.log('! too close to an edge: leave at least 8 % of paper on every side, the shadow needs room');
		if (k.right - k.left < 0.3 && k.bottom - k.top < 0.45) console.log('! small in the picture: move the camera closer or make fov smaller');
	},
	async fit() {
		if (!existsSync(at('work/draft.png'))) await jobs.draft(); const mine = arg ? (isAbsolute(arg) ? arg : join(process.cwd(), arg)) : ['png', 'jpg', 'jpeg', 'webp', 'avif'].map((e) => at('work/picture.' + e)).find(existsSync), p = mine || at('work/draft.png'); if (!existsSync(p)) throw new Error(`There is no picture at ${p}`);
		const r = await studio(async (b) => { await b.js(`window.A=${JSON.stringify(url(p))};window.B=${JSON.stringify(url(at('work/draft.png')))};1`); return b.js(`fit(A,B,${!mine})`); });
		for (const [n, u] of Object.entries(r.files)) writeFileSync(at('site/img', n), bytes(u)); writeFileSync(at('site/img/skin.json'), JSON.stringify(r.data, null, 1)); writeFileSync(at('work/fit.jpg'), bytes(r.see));
		const [kx, ky, dx, dy] = r.data.fit; console.log(`${mine ? short(p) + `, ${r.size.join(' x ')}` : 'no picture yet, the draft is used'}   match ${r.match.toFixed(2)}, size ${kx.toFixed(3)} x ${ky.toFixed(3)}, moved ${(dx * 100).toFixed(1)} % and ${(dy * 100).toFixed(1)} %`);
		console.log(`look at ${short(at('work/fit.jpg'))}: the red outline must lie on the edges of the product`);
		if (mine && r.match < 0.45) console.log('! the picture does not keep the draft. Ask the image tool again: same position, same size, same angle'); else if (mine && r.match < 0.6) console.log('! not a close match, look at the outline before you go on'); if (Math.min(...r.size) < 700) console.log('! small picture: ask for at least 1600 pixels in width');
		const none = Object.entries(r.seen).filter(([, n]) => n < 40).map(([n]) => n); if (none.length) console.log(`! not visible in the picture, they get a plain colour when it turns: ${none.join(', ')}`);
	},
	async look() {
		const {scene} = await import(pathToFileURL(at('site/product.js'))), far = Math.min(scene.turn, 110), views = [['desktop', 1440, 810, 1, false, 0], ['desktop', 1440, 810, 1, false, Math.min(far, 40)], ['desktop', 1440, 810, 1, false, -far], ['phone', 390, 844, 2, true, 0], ['phone', 390, 844, 2, true, Math.min(far, 35)]];
		const shots = await page(async (b, u) => { const o = []; let last = ''; for (const [n, w, h, s, m, yaw] of views) { if (n !== last) { await b.size(w, h, s, m); await b.go(u + '/?still'); await b.until('window.tangible&&tangible.ready'); last = n; } await b.js(`tangible.set(${yaw});document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))`); o.push((await b.shot()).toString('base64')); }
			await b.size(1000, 600); await b.go(u + '/?still'); const sheet = await b.js(`(async()=>{const I=await Promise.all(${JSON.stringify(o)}.map(async s=>{const i=new Image;i.src='data:image/png;base64,'+s;await i.decode();return i}));const h=520,x=[];let w=8;for(const i of I){x.push(w);w+=Math.round(i.width*h/i.height)+8}const c=document.createElement('canvas');c.width=w;c.height=h+16;const g=c.getContext('2d');g.fillStyle='#777';g.fillRect(0,0,w,h+16);g.imageSmoothingQuality='high';I.forEach((i,k)=>g.drawImage(i,x[k],8,Math.round(i.width*h/i.height),h));return c.toDataURL('image/png')})()`); return sheet; });
		writeFileSync(at('work/look.png'), bytes(shots)); console.log(short(at('work/look.png')) + '   desktop ' + views.slice(0, 3).map((v) => v[5]).join(', ') + ' degrees; phone ' + views.slice(3).map((v) => v[5]).join(', ') + ' degrees');
	},
	async check() {
		let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FIX  ') + t); };
		await page(async (b, u) => {
			await b.size(1440, 810, 1); await b.go(u + '/?still'); await b.until('window.tangible&&tangible.ready'); const d = await b.js('tangible.compare()'); say(d < 4, `at rest the live product is the photograph: ${d.toFixed(2)} of 255 levels apart`);
			for (const [w, h, m] of [[320, 568, 1], [360, 740, 1], [390, 844, 1], [430, 932, 1], [768, 1024, 1], [1024, 768, 0], [1440, 900, 0], [1920, 1080, 0]]) { await b.size(w, h, 1, !!m); await b.go(u + '/?still'); await b.until('window.tangible&&tangible.ready'); const r = await b.js(`(()=>{const out=[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width&&s.position!='fixed'&&!e.closest('[data-tangible],svg,[aria-hidden=true]')&&(r.right>innerWidth+1||r.left<-1)}).slice(0,3).map(e=>e.tagName.toLowerCase()+(e.className?'.'+String(e.className).split(' ')[0]:''));const small=${m ? `[...document.querySelectorAll('a,button,input,select')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.height<40)&&getComputedStyle(e).display!='inline'}).slice(0,3).map(e=>e.textContent.trim().slice(0,24)||e.name||e.tagName)` : '[]'};return{scroll:document.documentElement.scrollWidth-innerWidth,out,small,h1:document.querySelectorAll('h1').length}})()`); say(r.scroll <= 0 && !r.out.length && !r.small.length && r.h1 === 1, `${w} x ${h}` + (r.scroll > 0 ? `, scrolls sideways by ${r.scroll}` : '') + (r.out.length ? `, outside: ${r.out}` : '') + (r.small.length ? `, too low for a finger: ${r.small}` : '') + (r.h1 !== 1 ? `, ${r.h1} main headings` : '')); }
			const w = await b.js(`(()=>{const r=[...document.images].filter(i=>!i.hasAttribute('alt')).length;return{alt:r,lang:document.documentElement.lang,title:document.title,desc:!!document.querySelector('meta[name=description]')?.content}})()`); say(!w.alt && w.lang && w.title && w.desc, `language ${w.lang || 'missing'}, title "${w.title}"` + (w.desc ? '' : ', description missing') + (w.alt ? `, ${w.alt} pictures without alt text` : ''));
			say(!b.heard.length, b.heard.length ? 'errors: ' + [...new Set(b.heard)].slice(0, 4).join(' | ') : 'no errors in the browser');
		});
		const size = (d) => readdirSync(d, {withFileTypes: true}).reduce((n, f) => n + (f.isDirectory() ? size(join(d, f.name)) : statSync(join(d, f.name)).size), 0), kb = Math.round(size(at('site')) / 1024); say(kb < 2600, `the whole site weighs ${kb} KB (about ${Math.round((statSync(at('site/lib/three.js')).size) / 1024 * 0.74)} KB less when the host packs it)`);
		console.log(bad ? `${bad} to fix` : 'all good'); process.exitCode = bad ? 1 : 0;
	},
	async serve() { const s = await serve(+arg || 4700); console.log(`${s.url}   stop with Ctrl + C`); await new Promise(() => {}); },
	async help() { console.log(readFileSync(at('tools/run.mjs'), 'utf8').split('\n').slice(1, 6).map((l) => l.slice(3)).join('\n')); },
};
try { if (!jobs[what]) { await jobs.help(); process.exit(1); } await jobs[what](); if (what !== 'help' && what !== 'serve') console.log(((Date.now() - seconds) / 1000).toFixed(1) + ' s'); } catch (e) { console.error('! ' + e.message); process.exit(1); }
