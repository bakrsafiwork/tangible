# The model: site/product.js

One file with two things in it: `scene` and `build(T)`. `T` is three.js, already there. Look at the cup in the starter first, it uses everything below.

```js
export const scene = {
	name: 'cup',
	ground: '#DAD5CC',        // paper, and colour of the page. Light, calm, a little warm or cool
	picture: [1600, 900],     // always 16:9
	camera: {fov: 13, at: [0, 214, 640], to: [6, 28, 0]},
	light: [-0.62, 0.62, 0.48], // direction of the window, seen from the product
	turn: 360,                // degrees to each side, 360 = all the way round
	// pivot: [0, 0, 0],      // the point it turns about, on the paper
};
export function build(T) { const g = new T.Group(); /* meshes */ return g; }
```

## Rules
- Millimetres. y is up. The lowest point stands on y = 0. The front looks at +z.
- Give every mesh a `name`. A mesh is one material: body, lid, label, handle.
- `mesh.userData.round = true` for parts turned round their own upright axis (made with `LatheGeometry` and not moved sideways inside the geometry). They can be seen from all sides: what the camera missed takes its pattern from what it saw.
- Other parts show the picture where the camera saw them, and a plain shaded colour where it did not. So: products made of round parts can have `turn: 360`. Boxes, shoes, glasses: 30 to 55.
- Do not scale a mesh, build it in its real size. Moving and rotating is fine.
- Round every edge that is round in reality, even 0.6 mm. The light catches it, and the picture needs it.
- 20,000 to 150,000 faces in all.
- Numbers the page needs (volume, width at a height) are functions in this file, worked out from the same points as the shape. See `millilitres` in the starter.

## Shapes
| Part | How |
|---|---|
| Bottle, cup, jar, lamp, candle, bowl | points of the outline through `SplineCurve`, then `LatheGeometry(points, 160)` |
| Wall with thickness | outside, lip and inside as separate point lists |
| Handle, strap, arm, wire | a cross-section moved along a `CatmullRomCurve3`, thicker where it joins (the handle in the starter), or `TubeGeometry` |
| Flat plate with an outline, sole, frame | `Shape` and `ExtrudeGeometry` with `bevelEnabled`, three bevel segments |
| Box, book, phone | the same with a rounded rectangle |
| Pressed or bent plate | build it flat, then move the vertices by a formula and call `computeVertexNormals()` |
| Soft body, shoe, bag | cross-sections every few millimetres, joined to a surface |

Vertices that should look smooth have to be shared. After joining or moving, call `computeVertexNormals()`.

## A ready 3D file
Use one only if the person owns it or its licence allows it, and write the source and licence into the project.
Copy `extra/GLTFLoader.js` to `site/lib/`, put the file in `site/`, and:

```js
import {GLTFLoader} from './lib/GLTFLoader.js';
export async function build(T) { const {scene: g} = await new GLTFLoader().loadAsync(new URL('shoe.glb', import.meta.url).href); /* turn, move, name */ return g; }
```
Bring it to millimetres by changing the geometry (`geometry.scale`), not the mesh.

## The camera
It is the lens of the later photograph.
- `fov` 9 to 16, and far away: products look natural through a long lens.
- From the height a person sees it on a table: for most things 10 to 20 degrees above. Show the top a little if there is something in it.
- Turned a little, so that two sides show. A front seen dead straight looks like a stamp.
- The product fills 35 to 62 % of the width and stands slightly above the middle. At least 8 % of empty paper on every side, more where the shadow falls. `draft` prints the numbers.

## Is the draft good?
Look at it beside a photo of the real thing:
1. The outline is the same, also the small steps in it.
2. The proportions agree: measure height to width in both.
3. Joints are clean: no gap, no part cutting through another.
4. It stands on the paper, the shadow touches it.
5. Nothing flickers or shows black: then the faces are the wrong way round, or two surfaces lie in the same place.
