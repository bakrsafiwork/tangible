# Check and publish

## Before
1. `node tools/run.mjs check` says "all good".
2. No sample text left: search the folder for `example`, `kob`, `hello@`.
3. Title and description are about this product. Add `img/share.jpg`, 1200 x 630, and in the head:
   `<meta property="og:title" ...>`, `<meta property="og:description" ...>`, `<meta property="og:image" content="https://THE-ADDRESS/img/share.jpg">`.
4. The button leads to where orders arrive. Press it.
5. The person has opened the page on their own phone and turned the product. On the same Wi-Fi a computer's address usually works; otherwise publish first to an address nobody knows.
6. What is not real yet says so on the page: a sample price, a product that cannot be ordered.

## Where
The folder `site` is the website. Any host for static files will do, all of these have a free plan. Ask which account the person has, and let them sign in themselves.

| Host | How |
|---|---|
| Netlify | Drag the folder `site` onto app.netlify.com/drop, or `npx netlify-cli deploy --prod --dir site` |
| Cloudflare Pages | Workers and Pages, Create, Upload assets, or `npx wrangler pages deploy site` |
| GitHub Pages | Push the content of `site` to a repository, Settings, Pages, Deploy from a branch |
| Their own server | Copy `site` into the web folder |

Publishing makes the page public. Ask before you do it, and say the address it will have.

## After
Open the public address on a phone that is not on the Wi-Fi: it loads, it turns, the button works. Send the link to one person who does not know the project, and ask what the page is about. If they need more than one sentence, go back to the headline.
