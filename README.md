# Beauty Intelligence - L'Oreal chatbot

Beauty Intelligence is a responsive product and routine guide for L'Oreal skincare, makeup, haircare, and fragrance. It includes all three project LevelUps:

- conversation history that remembers details across turns and reloads;
- a dedicated latest-question display;
- distinct user and assistant message bubbles.

The site works in curated demo mode without credentials. When `OPENAI_API_KEY` is available on the server, `/api/chat` uses the OpenAI Responses API with a beauty-only developer prompt. The key is never sent to the browser.

## Local setup

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` only if you have a development key, and keep `.env.local` private.
3. Run `npm run dev`.

## Secure hosting

Add `OPENAI_API_KEY` as a secret environment variable in the hosting dashboard. Do not place it in client-side JavaScript or commit it to GitHub. `RESOURCE_cloudflare-worker.js` is included for the standalone classroom Cloudflare Worker workflow.

## Project resources

- [Starter Codespace](https://github.com/GCA-Classroom/08-prj-loreal-chatbot/codespaces)
- [L'Oreal brand identity study](https://www.futurebrand.com/our-work/loreal)
- [Monotype L'Oreal typography review](https://hello.monotype.com/rs/800-DWE-978/images/BrandReview_LOREAL.pdf)
- [OpenAI API keys](https://platform.openai.com/api-keys)
- [Cloudflare](https://www.cloudflare.com/)
