<img src="https://raw.githubusercontent.com/PoisonOps/pageautopsy/master/assets/header.svg" width="100%" alt="PageAutopsy"/>

<p align="center">
  <img src="https://readme-typing-svg.demolab.com?font=JetBrains+Mono&weight=700&size=16&duration=3000&pause=800&color=FF4D00&center=true&vCenter=true&width=700&lines=Brutal+AI+audit+of+any+landing+page.;Free.+No+signup.+20+seconds.;Gemini+2.0+Flash+%2B+Groq+fallback.;Score%2C+roast%2C+exact+rewrites." alt="Typing"/>
</p>

<p align="center">
  <a href="https://pageautopsy.vercel.app"><img src="https://img.shields.io/badge/Live_App-pageautopsy.vercel.app-FF4D00?style=flat-square&logoColor=white"/></a>
  <img src="https://img.shields.io/badge/Cost-$0_running_costs-4ADE80?style=flat-square"/>
  <img src="https://img.shields.io/badge/Build_time-1_day-E8820C?style=flat-square"/>
  <img src="https://img.shields.io/badge/AI-Gemini_2.0_Flash-4285F4?style=flat-square&logo=google&logoColor=white"/>
  <img src="https://img.shields.io/badge/Fallback-Groq_LLaMA_70B-F55336?style=flat-square"/>
</p>

---

## The Problem

Most landing page feedback is polite and useless. "Your headline could be clearer." "Consider adding social proof." Generic advice that applies to every page and helps none of them.

PageAutopsy reads your actual content and tells you exactly what's killing conversions — with specific rewrites, not generic guidance.

---

## How It Works

```
User pastes URL
      │
      ▼
/api/scrape  ─── server-side fetch (bypasses CORS)
                  extracts: title, H1, H2s, meta desc,
                  CTAs, hero copy, trust signals
      │
      ▼
/api/roast   ─── structured prompt → AI provider chain
                  scores 5 dimensions, writes roasts,
                  generates exact rewrites
      │
      ├── Gemini 2.0 Flash (primary)
      │         │
      │         └── quota exceeded / rate limit?
      │                    │
      │                    ▼
      └── Groq LLaMA 3.3 70B (fallback)
                  │
                  └── return whichever succeeds
      │
      ▼
Frontend renders with animations
```

If one provider goes down, the other picks up. Zero downtime, zero engineering overhead.

---

## What You Get

- **Score out of 100** with an animated ring
- **5-dimension breakdown**: Headline, CTA Strength, Trust Signals, Copy Clarity, Structure
- **Specific roasts** — references your actual content, not generic advice
- **3 headline rewrites** — with one-click copy
- **New CTA + hero paragraph** written to replace yours
- **Conversion rate estimate** — current vs potential after fixes
- **Shareable result** — tweet your score with pre-filled message

---

## The Prompt Engineering

The quality of the audit lives entirely in the prompt. 60 lines in `api/roast.js`. Engineered to:

```javascript
// The prompt forces the AI to reference actual page content
// (not give generic advice that could apply to any page)
const prompt = `
  You are a conversion rate expert doing a brutal, honest audit.
  
  Page content:
  Title: ${scraped.title}
  H1: ${scraped.h1}
  CTAs found: ${scraped.ctas.join(', ')}
  Hero copy: ${scraped.heroCopy}
  Trust signals: ${scraped.trustSignals.join(', ')}
  
  Score each of these 5 dimensions 0-10:
  ...
  
  RULES:
  - Reference specific words/phrases from the actual content
  - Be specific. "Your CTA says 'Get Started' — that tells the user 
    nothing about what starts, for whom, or what they get." Not: 
    "Your CTA could be more specific."
  - Return strict JSON. No markdown. No preamble.
`;
```

The difference between "your CTA is weak" and "your CTA says 'Get Started' — started what, for whom, what happens next?" is everything.

---

## Key Technical Decisions

**Why no framework?**
The entire app loads in one HTTP request. No hydration, no bundle, no overhead. Vanilla JS + Vercel functions is the fastest possible architecture for a one-page tool.

**Why server-side scraping?**
Browsers block cross-origin requests (CORS). You can't `fetch('https://somesite.com')` from the frontend. The Vercel function runs server-side, bypasses CORS, and returns structured content.

**Why two AI providers?**
Gemini's free tier has per-minute quota limits. Groq's LLaMA 70B is a genuinely capable fallback that costs nothing to add. Both get you the same result; the user never knows which one ran.

**Why LLaMA 3.3 70B on Groq specifically?**
Best open model for structured JSON output at this task. Strong enough to write brutal, specific critiques. Groq's inference is fast enough that it doesn't feel like a fallback.

**Why not store results?**
No auth, no database, no running costs beyond Vercel's free function invocations. Every audit is stateless. The trade-off: users can't revisit old audits. Correct trade-off for a free tool at zero cost.

---

## Tech Stack

| Layer | Tech | Why |
|---|---|---|
| Frontend | Vanilla HTML/CSS/JS | One HTTP request, zero bundle |
| Functions | Vercel Serverless (Node.js) | CORS bypass, 40s timeout for AI |
| AI Primary | Gemini 2.0 Flash | Best quality, fast |
| AI Fallback | Groq LLaMA 3.3 70B | Reliable, free tier, JSON capable |
| Hosting | Vercel free tier | Zero cost |

No database. No auth. Fully stateless.

---

## File Structure

```
pageautopsy/
├── index.html      — single page, all 3 states (input / loading / results)
├── css/
│   └── style.css   — design system + all component styles
├── js/
│   └── main.js     — state machine, animations, API calls
├── api/
│   ├── scrape.js   — Vercel function: fetch + parse URL content
│   └── roast.js    — Vercel function: AI prompt + fallback chain
├── assets/
│   ├── header.svg  — animated README header
│   └── og-image.svg
└── vercel.json     — 40s function timeout (AI calls need it)
```

---

## Running Locally

```bash
git clone https://github.com/PoisonOps/pageautopsy.git
cd pageautopsy

# .env.local
echo "GEMINI_API_KEY=your_key" >> .env.local
echo "GROQ_API_KEY=your_key"   >> .env.local

npx vercel dev   # reads .env.local, serves functions locally
# → localhost:3000
```

**Gemini key:** [aistudio.google.com](https://aistudio.google.com) → API Keys
**Groq key:** [console.groq.com](https://console.groq.com) → API Keys (no credit card, 30 req/min free)

---

## Honest Limitations

- **JS-heavy SPAs fail**: the scraper fetches raw HTML — if the page renders entirely in JavaScript, it gets an empty shell. Works on ~70% of landing pages.
- **Auth-gated pages**: can't audit pages behind login
- **No history**: results don't persist — close the tab and they're gone (by design)
- **Rate limits**: Gemini free tier is 15 RPM. Heavy traffic will fallback to Groq, which is 30 RPM. Beyond that: queue or upgrade.

---

<p align="center">
  Built in 1 day by <a href="https://sahilsolankey.vercel.app">Sahil Solankey</a><br/>
  <a href="https://wa.me/917080442040?text=Hi%20Sahil%2C%20PageAutopsy%20roasted%20my%20page%20and%20I%20want%20to%20fix%20it.">
    WhatsApp me if PageAutopsy roasted your page and you want to fix it →
  </a>
</p>
