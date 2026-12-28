<p align="right"><a href="README.ar.md">العربية</a></p>

# tangible

**A skill for Claude Code. You bring one product and one idea, and leave with a page where people turn the product with a finger.**

<table>
<tr>
<td width="300"><img src="media/hadaqa.webp" width="280" alt="A pair of glasses: first as lines, then as a simple draft, then as a realistic picture, then turning, then worn by a marble bust, and at the end a finished shop page"></td>
<td>

What turns is not a 3D render. It is a picture, worn by a simple model.

1. A simple 3D draft fixes shape, angle and light.
2. An image tool makes a realistic picture of exactly that draft.
3. The picture goes back over the model, through the same camera.
4. Now the picture turns, and a page is built round it.

We made our concept shop for glasses this way. Turn it yourself: **[hadaqa.netlify.app](https://hadaqa.netlify.app)**

</td>
</tr>
</table>

## Install

In Claude Code:

```
/plugin marketplace add bakrsafiwork/tangible
/plugin install tangible@safistack
```

Or for any agent that reads skills:

```
npx skills add bakrsafiwork/tangible
```

You need [Node](https://nodejs.org) 18 or newer, a Chrome, Edge or Brave on the computer, and an image tool that accepts a reference picture. The skill installs nothing else.

## Start

Open an empty folder and say what you sell:

> I sell handmade cups. I want a page like hadaqa.netlify.app.

First it asks what makes your customers hesitate, and finds the idea with you. Then it goes through the stages one by one and tells you at each what happens and why.

| Stage | Who |
|---|---|
| 1. The idea: one question the page answers | you and Claude |
| 2. The draft in simple 3D | Claude |
| 3. The realistic picture | you, with the prompt it writes |
| 4. The fitting: the picture goes onto the model | Claude |
| 5. The page round it | Claude, you decide |
| 6. Check on eight screen sizes, publish | Claude, then you |

## The example inside

The skill starts from a small finished page about a cup. The question: does your coffee fit? The model works out the answer, and a line on the cup shows it.

<img src="media/cup.webp" width="100%" alt="The example page: a speckled stoneware cup turns once round, and a line on it moves to show how far each drink fills it">

To look at it without Claude:

```
git clone https://github.com/bakrsafiwork/tangible
node tangible/skills/tangible/starter/tools/run.mjs serve
```

## What to expect

- Works well for firm things with a clear outline: cups, bottles, boxes, glasses, watches, lamps, speakers, shoes, bags that keep their shape.
- Difficult: clear glass, chains, fur. Not for clothes, food or people. The skill says so before you start.
- The first result is a good start, not the last word. Hadaqa took many rounds. Give it your eye.
- The picture is made with an image tool. If you really sell the product, the picture has to match what the customer receives. The skill checks that with you.

## Inside

```
skills/tangible/
  SKILL.md              the six stages
  references/           idea, model, picture, page, publishing
  starter/site/         the finished example, plain HTML, CSS and JavaScript
  starter/tools/        draft, fit, look, check. No dependencies
```

## Want it done for you?

We build pages like this for shops. [safistack.netlify.app](https://safistack.netlify.app), or write to [@safi.stack](https://instagram.com/safi.stack) on Instagram and say what you sell.

## Licence

[MIT](LICENSE), also for the pages you build with it. three.js is MIT, the typeface Mada is under the SIL Open Font License, both licences lie beside the files. Hadaqa itself, its name and its pictures are not part of this.
