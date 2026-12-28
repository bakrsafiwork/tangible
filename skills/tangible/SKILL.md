---
name: tangible
description: Builds a product page whose product can be turned with a finger, starting from one idea. Finds the question that makes customers hesitate, models the product as simple 3D, writes the prompt for a realistic picture, lays that picture back over the model so the photograph itself turns, and builds, checks and publishes the page round it. Use when someone wants a website like hadaqa.netlify.app, an interactive or 3D product page, a product customers can turn, a shop page that lets people try or see the size before they buy, or a landing page for one product that should stand out. Also for Arabic requests such as "بدي موقع مثل حدقة", "صفحة منتج تفاعلية", "منتج ثلاثي الأبعاد يلف", "اعمل موقع لمنتجي".
license: MIT
compatibility: Needs Node 18 or newer and an installed Chrome, Edge, Brave or Chromium. Nothing else is installed. The person needs any image tool that accepts a reference picture.
---

# Tangible

One product, one page, and the product can be turned with a finger. What people see is a photograph, not a 3D render: a simple model wears the picture and carries it round.

You build. The person decides, makes one picture, and learns how it is done. Speak their language. Before each stage say in one or two sentences what happens now and why. After each stage show what came out. No jargon without a plain word beside it.

| Stage | Who | Result |
|---|---|---|
| 1. The idea | together | one question the page answers |
| 2. The draft | you | `site/product.js`, `work/draft.png` |
| 3. The picture | the person, with an image tool | `work/picture.png` |
| 4. The fitting | you | the picture turns |
| 5. The page | you | `site/` |
| 6. Check and publish | you, then the person | a link |

Do the stages in this order. Stop for the person after 1 (they choose), at 3 (they make the picture) and before publishing.

## 1. The idea

Ask three things, in one message:
1. What do you sell? One product, not the range.
2. What makes people hesitate before they buy it? What do they ask in messages again and again?
3. Do you already have an idea for the page?

They have an idea: say it back in one sentence, "The visitor can ___, so they know ___ before they buy." If the sentence does not work, say why and offer a better one.
They have none: offer three, each in that sentence, and say which one you would take.

A good idea answers the hesitation by **doing** something with the product, not by describing it. Best of all, the model knows the answer: how much fits in, how wide it is, whether it fits. Examples for many trades, and products this method does not suit: [references/idea.md](references/idea.md). Read it before you offer ideas.

Go on when the person has chosen one sentence.

## 2. The draft

Copy the starter, it is a small finished site about a cup, and it runs at once:

```bash
cp -r "${CLAUDE_SKILL_DIR}/starter" ./my-product && cd my-product
node tools/run.mjs draft
```

(If `CLAUDE_SKILL_DIR` is not set, use the folder this file lies in.)

Read [references/model.md](references/model.md), then rewrite `site/product.js` for their product. Ask for the real measurements, or read them off their own product page, and build in millimetres. Shape and position have to be right. Colour only roughly, beauty not at all: that comes from the picture.

Run `draft` and **look at `work/draft.png`**. Compare it with a photo of the real product. Correct the shape until someone who knows the product would recognise it by the outline alone. Take the time here. A wrong outline cannot be repaired later.

## 3. The picture

Write the prompt from [references/picture.md](references/picture.md) and give it to the person in one copyable block, with these steps:
1. Open an image tool that accepts a reference picture.
2. Attach `work/draft.png`, and one or two photos of the real product if there are any.
3. Paste the prompt. Take the best result and save it as `work/picture.png`.

Say plainly that this is their part and that two or three tries are normal. Wait for the picture. Never put a found picture, or a picture of somebody else's product, in its place.

Meanwhile the page already works with the draft: `node tools/run.mjs fit` without a picture uses it.

## 4. The fitting

```bash
node tools/run.mjs fit
node tools/run.mjs look
```

`fit` finds where the picture sits against the model, takes the shadow off the paper, and writes `site/img`. **Look at `work/fit.jpg`**: the red outline has to lie on the edges of the product.
- Match 0.60 or more and the outline fits: go on.
- Outline off everywhere by the same amount: the image tool moved the product. Ask for the picture again with the sentence from picture.md.
- Outline off in one place: the shape in `product.js` is wrong there. Change the model to follow the picture, run `draft` and `fit` again.

**Look at `work/look.png`**: still, turned, and on a phone. If a side the camera never saw looks poor, limit `turn` in `product.js` to where it still looks good. An honest 40 degrees beat a full circle with a bad back.

## 5. The page

Read [references/page.md](references/page.md). Then make the page theirs:
- The headline asks or answers the one question from stage 1. The interaction under it gives the answer.
- Its own colours, typeface and name mark. Take them from the product and its material. **Do not keep the look of the cup**: a visitor who knows the starter must not recognise it.
- Real facts only. Prices, sizes, delivery and reviews come from the person. What you do not know, you ask or leave out.
- One main button, to where they really take orders: a shop link, WhatsApp, a phone number, mail.

Show it: `node tools/run.mjs serve`, and give them the address.

## 6. Check and publish

```bash
node tools/run.mjs check
```

Fix everything that says FIX. Then ask the person to open the page on their own phone and turn the product. Publish only after they agree: [references/publish.md](references/publish.md). The folder `site` is the whole website.

At the end give them the link, and three lines: what the page does for the customer, what they can change themselves and where, and what you could not check.

## Always

- Look at the pictures the tools make. Numbers do not show an ugly handle.
- Say what is not real. A picture made with an image tool is not a photo of their product: it has to match what the customer receives, in shape, colour and material. If it does not, do not publish it.
- Never copy another shop's page, name, photos or product.
- Do not promise a day or a number of sales. Say what is finished and what is open.
- If something fails, read the message of the tool first. `TANGIBLE_BROWSER` sets the browser by hand.
