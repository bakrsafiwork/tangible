# The picture

The image tool turns the draft into a photograph and must not move anything. Everything depends on that sentence, so it stands first and last.

Fill the brackets, cut what does not apply, and hand it over as one block. Write it in English, image tools follow it best.

```text
Use the first attached image as the exact layout reference. Turn this simple 3D draft into a real photograph of one real [PRODUCT] standing on a sheet of paper.

Keep exactly: the position, size and angle of the [PRODUCT], its outline and every part of it, the camera view from slightly above, and the wide empty paper around it. Do not move, turn, crop or resize anything. [If photos are attached: The other images show the real product. Take its material, colour and finish from them, not its position.]

Material: [WHAT IT IS MADE OF, in the words of someone who makes it. Colour with its small changes. Where it is thin, thick, rough, polished. How the edges look.]

Natural signs of a real object: [THREE OR FOUR, small: uneven glaze at the edge, fine scratches where it is touched, a few grains of dust, a fingerprint on the metal, a seam that is not perfectly straight].

Surface: one sheet of matte, uncoated paper, colour close to [GROUND], even in tone from edge to edge, with barely visible fibre. No horizon, no folds, no props.

Light: soft daylight from a tall window on the [LEFT / RIGHT], slightly brighter on that side. A real soft shadow on the paper, falling to the other side, touching the product where it stands.

Full frame camera, 100 mm macro lens, f/11, tripod, the whole product in sharp focus. Unretouched photograph, true colours, no CGI look, no plastic look. No text, no logo, no numbers, no hands, no people. Aspect ratio 16:9, highest resolution, PNG.

Again: same position, same size, same angle as the first image.
```

`ground` and `light` come from `scene` in `product.js`. A logo or label that is really on the product: leave it out here and lay it on the model later, image tools misspell.

## If the result is not right
| What | Say to the tool |
|---|---|
| It was moved, turned or made larger | "Keep the exact position, size and angle of the reference image. Only the material changes." |
| It looks like a render | "Real photograph of a used object. Uneven, slightly imperfect surface, less shine." |
| Paper too dark, yellow or spotted | "The paper is one even tone, colour close to [GROUND]." |
| Parts invented or missing | "Do not add or remove any part. The outline is identical to the reference." |

After three tries that all differ in the same place, the tool is usually right about how the thing looks: change the model there.

## Honest pictures
The customer must receive what they saw. For a product that is really sold, attach photos of it and compare the result with the real thing, part by part, before it goes online. Colours too. If the person has a photographer, a real photograph is better: take it with a long lens on plain paper, set `camera` in `product.js` until the draft lies over it, and use it as `work/picture.png`.
