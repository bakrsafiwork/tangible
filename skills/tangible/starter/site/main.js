import {tangible} from './tangible.js';
import * as product from './product.js';

const $ = (s) => document.querySelector(s), stage = $('.stage'), path = $('.level path'), RIM = 76;
let level = 0, goal = 0, live = null;

// the answer comes from the model: it knows how much fits in up to every height
function pick(ml, at_once) {
	goal = product.levelFor(ml); if (at_once) level = goal;
	$('#ml').textContent = ml; $('#room').textContent = `fills it to ${Math.round(goal)} mm, ${Math.round(RIM - goal)} mm stay free`;
}
/** The line runs round the front of the cup and steps aside where the handle passes before it. */
function line() {
	if (!live) return; const r = product.radiusAt(level) + 0.5, handle = ((product.HANDLE + live.yaw + 540) % 360) - 180, pen = []; let on = false;
	for (let a = -87; a <= 87; a += 3) { const gap = level > 14 && (Math.abs(a - handle) < 13 || (Math.abs(handle) > 40 && Math.abs(handle) < 95 && a * Math.sign(handle) > Math.abs(handle))), [x, y] = live.point(Math.sin(a * Math.PI / 180) * r, level, Math.cos(a * Math.PI / 180) * r, true); if (!gap) pen.push((on ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1)); on = !gap; }
	path.setAttribute('d', pen.join(''));
}
document.querySelectorAll('[name=drink]').forEach((i) => { i.addEventListener('change', () => pick(+i.value)); if (i.checked) pick(+i.value, true); });
live = await tangible(stage, product, {still: location.search.includes('still')}); window.tangible = live;
if (live) { live.on(line); const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; (function rise() { if (Math.abs(goal - level) > 0.02) { level += (goal - level) * (calm ? 1 : 0.12); line(); } requestAnimationFrame(rise); })(); }
