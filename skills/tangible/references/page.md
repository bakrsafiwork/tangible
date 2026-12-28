# The page

`site/` is plain HTML, CSS and JavaScript. No build step, no accounts, no tracking. What is in the folder is what visitors get.

| File | What for |
|---|---|
| `index.html`, `style.css` | words and look. Rewrite both |
| `main.js` | the one interaction. Rewrite it |
| `product.js` | the model, and what it knows |
| `tangible.js` | turns the picture. Leave it as it is |
| `img/` | written by `fit`. Only `icon.svg` is yours |
| `fonts/`, `lib/` | typeface and three.js, each with its licence |

## How the product gets on the page
```html
<div class="stage" data-tangible aria-label="The cup. Drag to turn it">
	<img src="img/photo.webp" width="1600" height="900" alt="...">
</div>
```
The stage has the shape of the picture, 16:9, and may be wider than the screen: the paper of the picture is the paper of the page, so nobody sees an edge. Keep `ground` in `product.js`, `--ground` in the CSS and `theme-color` the same.
The photograph is there first. The live product takes its place without a visible change. Without 3D the photograph stays, and the page has to make sense like that too.

```js
import {tangible} from './tangible.js';
import * as product from './product.js';
const live = await tangible(document.querySelector('.stage'), product); // null: no 3D on this device
live.set(30);                        // turn it to 30 degrees
live.point(x, y, z);                 // where a point of the product, in mm, is on the stage now: [left, top] in pixels
live.point(x, y, z, true);           // the same for a point that does not turn along
live.on((me) => { /* me.yaw */ });   // runs after every movement: draw lines and labels here
window.tangible = live;              // the tools need it
```
With `point` and an SVG over the stage, lines, dots and labels sit on the product and follow it. That is how the line on the cup is made. Work the answer out from the functions in `product.js`, do not type it in.

## What stands on the page
1. Name mark, and at most two links.
2. The headline: the question, or its answer. Under eight words.
3. One sentence that says what to do.
4. The product, as large as possible.
5. The interaction, and its answer as the largest number or word after the headline.
6. Three facts at most.
7. One button that says what happens: "Order this cup", not "Learn more".
8. A quiet foot: who, where, how to reach them.

On a phone everything up to the button is reached with one short movement of the thumb. The product is never smaller than 60 % of the width.

## Its own look
- Colours: ground from the paper, ink almost black with a trace of the product's colour, one accent taken from the product itself. That is enough.
- Typeface: one family with a licence for websites, as a file in `fonts/`, not loaded from another server. Two weights that differ clearly. The starter uses Mada (SIL Open Font License), which has Latin and Arabic. Change it unless it truly fits.
- Leave out: cards round everything, icons as decoration, gradients, stock photos, small capitals over every heading, numbers nobody measured, reviews nobody wrote.
- Movement: only the product, and what answers a finger. Nothing moves by itself except the one small sway at the start that shows it can be turned.

## Words
Short, concrete, in the customer's language. Say what the thing is and does. No "elevate", "seamless", "crafted with passion". Read each line and ask: could this stand on any other shop's page? Then change it.

## Other languages
Set `lang`, and for Arabic, Hebrew or Persian `dir="rtl"`. Use a typeface that has the script, and no letter spacing in Arabic. In CSS use `margin-inline-start` and its relatives instead of left and right. Numbers with units go into `<bdi>`. Two languages: two folders with their own `index.html` and the same files, joined by `<link rel="alternate" hreflang="...">` and a visible link.

## Keep it working
- `alt` on the photograph says what is seen.
- Everything reachable with the keyboard, focus visible. Text on the ground at least 4.5:1.
- Fields and buttons at least 44 pixels high on a phone, text in fields at least 16 pixels.
- `prefers-reduced-motion` is respected in `tangible.js`, respect it in your code as well.
