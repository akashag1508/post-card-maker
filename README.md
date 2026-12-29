# Post Card Maker

Paste a post and get a clean card, a carousel or a LinkedIn PDF. **Try it: https://cards.agakash.com**

![Post Card Maker](public/og.png)

## Features
- One card or a carousel that splits long posts into readable slides
- PNG per slide, or one PDF for a LinkedIn document post
- Light, dim and dark; 4:5, 1:1 and 9:16
- Optional blue tick (use it only for your own name)
- Character counts for X, Threads, Instagram and LinkedIn; copy post text and alt text
- Private: your text and photo stay in your browser

## How to use
A blank line starts a paragraph. A line with only `---` starts a new slide.

## Run it
One static file, no build step: open `public/index.html`. Deploy with `npx wrangler deploy` (Cloudflare) or host `public/` anywhere.

Built by [Akash Agrawal](https://www.agakash.com). MIT licence.

## Sign ups and feedback
The app is free to use with no sign up. Optional forms save to a Cloudflare D1 database (`src/worker.js`, `migrations/`).

First deploy: `npx wrangler d1 create post-card-maker`, put the id in `wrangler.jsonc`, then `npx wrangler d1 migrations apply post-card-maker --remote` and `npx wrangler deploy`.

Export: `npx wrangler d1 execute post-card-maker --remote --json --command "SELECT email, name, phone, city, country, contact_ok, created_at FROM leads ORDER BY created_at DESC"`

Message only people with `contact_ok = 1`. Delete rows older than 2 years, and on request.
