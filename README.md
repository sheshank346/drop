# Drop

Paste a YouTube link. Drop turns it into a release page and ready-to-post announcements for Discord, Telegram and X, and can send the Discord post for you.

**Live:** https://drop-nine-liard.vercel.app

## Why I built it

A studio that publishes video and music keeps repeating the same work after every upload: write the announcement, reshape it for each platform, share a link. I wanted to turn that into one step. You paste the finished upload and get everything you need to announce it, in a few seconds.

## What it does

- Reads the title, channel and cover of any public YouTube video
- Gives each release its own look: the page picks the strongest color in the cover and builds its paper and ink colors from it
- Writes a Discord, Telegram and X post with an AI model, each in the shape that platform needs
- Copy buttons on every post, and a button that sends the Discord post straight to a channel
- If the AI call fails or no key is set, it falls back to plain template posts, so the page never breaks

## How it works

| File | What it does |
| --- | --- |
| `app/api/drop/route.js` | Takes the link, gets the title and channel from YouTube's oEmbed endpoint (no API key needed), downloads the cover, and asks Groq for the three posts as JSON. Returns `copy: null` if anything goes wrong. |
| `app/api/send/route.js` | Receives the text of a post and forwards it to a Discord webhook. The webhook URL stays on the server. The route limits how often one visitor can send, rejects empty or oversized text, and turns off mentions so nobody can ping a server. |
| `app/page.js` | The interface. It samples the cover on a 48 by 27 canvas, ignores black, white and gray pixels, finds the strongest hue, and sets the page colors through CSS variables. It also builds the posts and handles loading and error states. |
| `app/globals.css` | The poster-style layout: two colors, flat rules instead of cards, large uppercase type. |

The cover is fetched on the server and sent to the browser as a data URL, so the browser can read its pixels without cross-origin problems.

## Run it locally

Requires Node.js 18 or newer.

    npm install
    npm run dev

Then open http://localhost:3000.

Create a `.env.local` file in the project folder:

    GROQ_API_KEY=your-groq-key
    DISCORD_WEBHOOK_URL=your-discord-webhook-url

Both are optional:

- Without `GROQ_API_KEY`, the posts come from simple templates.
- Without `DISCORD_WEBHOOK_URL`, the send button reports that Discord is not set up.

You can change the AI model with `GROQ_MODEL`. The default is `openai/gpt-oss-120b`.

`.env.local` is ignored by Git, so your keys are never committed.

## Deploy

Import the repository on Vercel and add `GROQ_API_KEY` and `DISCORD_WEBHOOK_URL` as environment variables. Variables only take effect on a new deployment, so redeploy after adding or changing them.

## Known limits

- The AI sometimes adds details that are not in the title, such as calling a video a "movie clip". The prompt tells it not to invent facts, but it still slips. Posts need a quick human read before they go out.
- Rate limiting is kept in memory, so it resets whenever the server restarts and is not shared between server instances. It is enough for a demo, not for heavy use.
- The send button posts to a single channel, and anyone who opens the live site can use it, within the rate limit. Delete the webhook when you are finished testing.
- Only public videos are supported, and the color logic assumes YouTube's standard 16:9 cover.
- Only the Discord post can be sent. Telegram and X are copy-only for now.

## What I would add next

- Tighten the prompt so the AI only uses facts found in the title and channel name
- A studio style guide (voice, words to avoid, standard credits) that feeds the prompt, so every release sounds the same
- Send to Telegram, and a link-based X post
- Watch a channel and drop new uploads automatically, so nobody has to paste a link at all

## Built with

Next.js 14, React 18, the Groq API (`openai/gpt-oss-120b`), YouTube's oEmbed endpoint and Vercel. I used AI coding tools while building it and wrote the structure, layout, color logic and prompt myself.