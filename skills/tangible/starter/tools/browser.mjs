// Opens the Chrome, Edge, Brave or Chromium that is already on the computer, without a window, and talks to it. No npm install.
import {spawn} from 'node:child_process';
import {existsSync, mkdtempSync, rmSync} from 'node:fs';
import {homedir, tmpdir} from 'node:os';
import {join} from 'node:path';

const E = process.env, WIN = [E['PROGRAMFILES'], E['PROGRAMFILES(X86)'], E['LOCALAPPDATA']].filter(Boolean);
const PLACES = {
	win32: WIN.flatMap((p) => ['Google/Chrome/Application/chrome.exe', 'Microsoft/Edge/Application/msedge.exe', 'BraveSoftware/Brave-Browser/Application/brave.exe', 'Chromium/Application/chrome.exe'].map((q) => join(p, q))),
	darwin: ['Google Chrome', 'Microsoft Edge', 'Brave Browser', 'Chromium'].flatMap((n) => ['/Applications', join(homedir(), 'Applications')].map((d) => `${d}/${n}.app/Contents/MacOS/${n}`)),
	linux: ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'brave-browser'].flatMap((n) => ['/usr/bin', '/usr/local/bin', '/snap/bin', '/opt/google/chrome'].map((d) => `${d}/${n}`)),
};
export const findBrowser = () => {
	const own = E.TANGIBLE_BROWSER; if (own) { if (existsSync(own)) return own; throw new Error(`TANGIBLE_BROWSER points to ${own}, there is no file.`); }
	const found = (PLACES[process.platform] || PLACES.linux).find((p) => existsSync(p));
	if (!found) throw new Error('No Chrome, Edge, Brave or Chromium found. Install one, or set TANGIBLE_BROWSER to the full path of the program.');
	return found;
};

export async function open(url, {width = 1280, height = 800, scale = 1, phone = false} = {}) {
	const home = mkdtempSync(join(tmpdir(), 'tangible-'));
	const child = spawn(findBrowser(), ['--headless=new', '--remote-debugging-pipe', `--user-data-dir=${home}`, '--no-first-run', '--no-default-browser-check', '--mute-audio', '--hide-scrollbars', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', ...(process.platform === 'linux' && process.getuid?.() === 0 ? ['--no-sandbox'] : []), 'about:blank'], {stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe']});
	let id = 0, rest = '', session, gone = null; const waiting = new Map, heard = [];
	child.on('error', (e) => { gone = e; }); child.on('exit', () => { gone ??= new Error('The browser closed.'); waiting.forEach(({no}) => no(gone)); waiting.clear(); });
	child.stdio[3].on('error', () => {}); child.stdio[4].on('data', (d) => {
		rest += d; let i; while ((i = rest.indexOf('\0')) >= 0) {
			const m = JSON.parse(rest.slice(0, i)); rest = rest.slice(i + 1);
			if (m.id && waiting.has(m.id)) { const w = waiting.get(m.id); waiting.delete(m.id); m.error ? w.no(new Error(m.error.message)) : w.ok(m.result); }
			if (m.method === 'Runtime.exceptionThrown') heard.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
			if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') heard.push(m.params.args.map((a) => a.value ?? a.description).join(' '));
			if (m.method === 'Network.responseReceived' && m.params.response.status >= 400) heard.push(`${m.params.response.status} ${m.params.response.url}`);
		}
	});
	const raw = (method, params = {}, s) => new Promise((ok, no) => { if (gone) return no(gone); waiting.set(++id, {ok, no}); child.stdio[3].write(JSON.stringify({id, method, params, ...(s ? {sessionId: s} : {})}) + '\0'); });
	const call = (method, params) => raw(method, params, session);
	const {targetInfos} = await raw('Target.getTargets'), page = targetInfos.find((t) => t.type === 'page') || {targetId: (await raw('Target.createTarget', {url: 'about:blank'})).targetId};
	session = (await raw('Target.attachToTarget', {targetId: page.targetId, flatten: true})).sessionId; await Promise.all([call('Page.enable'), call('Runtime.enable'), call('Network.enable')]);
	const me = {
		heard, call,
		size: (w, h, s = 1, mobile = false) => Promise.all([call('Emulation.setDeviceMetricsOverride', {width: w, height: h, deviceScaleFactor: s, mobile}), call('Emulation.setTouchEmulationEnabled', {enabled: mobile, maxTouchPoints: 5})]),
		go: async (to) => { await call('Page.navigate', {url: to}); await me.until('document.readyState==="complete"'); },
		js: async (expression) => { const r = await call('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true}); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; },
		until: async (test, seconds = 40) => { const end = Date.now() + seconds * 1000; for (;;) { try { if (await me.js(`!!(${test})`)) return; } catch (e) { if (gone) throw e; } if (Date.now() > end) throw new Error(`Waited ${seconds} s for ${test}. ${heard.slice(0, 3).join(' | ')}`); await new Promise((r) => setTimeout(r, 60)); } },
		shot: async (o = {}) => Buffer.from((await call('Page.captureScreenshot', {format: 'png', ...o})).data, 'base64'),
		close: async () => { const over = new Promise((r) => child.once('exit', r)); try { await Promise.race([raw('Browser.close'), new Promise((r) => setTimeout(r, 1500))]); } catch {} await Promise.race([over, new Promise((r) => setTimeout(r, 2500))]); if (child.exitCode === null) child.kill(); try { rmSync(home, {recursive: true, force: true, maxRetries: 8, retryDelay: 150}); } catch {} },
	};
	await me.size(width, height, scale, phone); if (url) await me.go(url); return me;
}
