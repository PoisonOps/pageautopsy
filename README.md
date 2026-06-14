# ☠ PageAutopsy

> **We'll dissect your landing page. Brutally.**

AI-powered landing page audit tool. Paste a URL, get a brutal honest breakdown of what's killing your conversions — scores, roasts, and exact rewrites — in 20 seconds. Free.

**Live → [pageautopsy.vercel.app](https://pageautopsy.vercel.app)**

---

![PageAutopsy Screenshot](assets/og-image.svg)

---

## What It Does

Most landing page feedback is polite and useless. PageAutopsy is neither.

You paste a URL. The AI scrapes the page, analyses it across 5 conversion dimensions, then gives you:

- **A score out of 100** — with a visual ring that fills to your score
- **A roast for each section** — specific, brutal, references your actual content
- **Exact rewrites** — 3 headline options, a new CTA, a rewritten hero paragraph
- **Conversion rate estimate** — current vs potential after fixes
- **One-click copy** on every rewrite suggestion
- **Tweet your score** — shareable result with pre-filled message

---

## How It Works

```
User pastes URL
      ↓
/api/scrape  — server-side fetch (bypasses CORS)
              extracts: title, H1, H2s, meta, CTAs, body copy
      ↓
/api/roast   — sends structured prompt to AI
              returns: scores, roasts, fixes, verdict, CR estimate
      ↓
Frontend renders results with animations
```

### AI Provider Fallback Chain

```
Try Gemini 2.0 Flash (primary)
      ↓ fails? (quota / rate limit)
Try Groq — LLaMA 3.3 70B (fallback)
      ↓ 
Return result from whoever succeeds
```

If one provider goes down or hits rate limits, the other picks up automatically. Zero downtime for the user.

---

## Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | Vanilla HTML, CSS, JS — no framework, no build step |
| Backend | Vercel Serverless Functions (Node.js 18+) |
| AI (primary) | Google Gemini 2.0 Flash |
| AI (fallback) | Groq — LLaMA 3.3 70B Versatile |
| Hosting | Vercel (free tier) |
| Fonts | Syne, Inter, JetBrains Mono (Google Fonts) |

No database. No auth. Fully stateless.

---

## Running Locally

No npm. No build step. Just serve the files.

```bash
git clone https://github.com/PoisonOps/pageautopsy.git
cd pageautopsy

# Create .env.local with your keys
echo "GEMINI_API_KEY=your_key_here" >> .env.local
echo "GROQ_API_KEY=your_key_here" >> .env.local

# Serve with Vercel CLI (reads .env.local automatically)
npx vercel dev
```

Then open `http://localhost:3000`.

### Getting API Keys

**Gemini (primary):** [aistudio.google.com](https://aistudio.google.com) → API Keys → Create API Key
*Note: Requires Google Cloud billing to be set up for free tier quota to activate.*

**Groq (fallback):** [console.groq.com](https://console.groq.com) → API Keys → Create API Key
*Truly free. No credit card. 30 requests/minute.*

---

## Deploying to Vercel

```bash
npm i -g vercel

vercel                          # set up project
vercel env add GEMINI_API_KEY   # add Gemini key
vercel env add GROQ_API_KEY     # add Groq key
vercel --prod                   # deploy to production
```

---

## File Structure

```
pageautopsy/
├── index.html          # Single-page app — all 3 states
├── css/
│   └── style.css       # Design system + all component styles
├── js/
│   └── main.js         # State machine, animations, API calls
├── api/
│   ├── scrape.js       # Vercel function: fetches + parses URL
│   └── roast.js        # Vercel function: AI prompt + fallback chain
├── assets/
│   └── og-image.svg    # OG image for social sharing
├── vercel.json         # Function timeout config (40s for AI calls)
└── package.json        # Node 18+ engine spec
```

---

## The AI Prompt

The quality of the roast comes entirely from the prompt. It's engineered to:

- Reference the **actual content** it sees (not generic advice)
- Score 5 dimensions: Headline, CTA Strength, Trust Signals, Copy, Clarity
- Return **strict JSON** so the frontend can render it reliably
- Give 3 headline rewrites, a CTA rewrite, and a hero paragraph rewrite
- Estimate current vs potential conversion rate

The prompt is in `api/roast.js` — the most important 60 lines of code in the project.

---

## Design Decisions

**Why no framework?** Speed. The whole thing loads in one HTTP request. No hydration, no bundle, no overhead. Static HTML + vanilla JS is the fastest possible frontend.

**Why Vercel functions for scraping?** Browsers block cross-origin requests (CORS). You can't `fetch('https://somesite.com')` from the frontend. The serverless function runs server-side, bypasses CORS, and returns the parsed content.

**Why two AI providers?** Gemini's free tier has quota limits. Groq is a fallback that's more reliable for low-volume usage. When Gemini's billing activates, it becomes the primary. The fallback costs nothing to maintain.

**Why LLaMA 3.3 70B?** It's the best open model for structured JSON output. Strong enough to write genuinely brutal, specific critiques rather than generic advice.

---

## Screenshots

| Input | Loading | Results |
|-------|---------|---------|
| Dark hero, URL input, example pills | Terminal-style progress steps | Score ring, roasts, copy buttons |

---

## Built By

**Sahil Solankey** — Full-Stack Developer & AI Engineer

- Portfolio: [sahilsolankey.vercel.app](https://sahilsolankey.vercel.app)
- WhatsApp: [+91 70804 42040](https://wa.me/917080442040)
- GitHub: [@PoisonOps](https://github.com/PoisonOps)

Want your landing page fixed after the autopsy? [Let's talk.](https://wa.me/917080442040?text=Hi%20Sahil%2C%20PageAutopsy%20roasted%20my%20landing%20page%20and%20I%20want%20to%20fix%20it.)

---

*Built in one day. Zero dollars in running costs.*
