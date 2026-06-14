module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { scraped, url } = req.body || {};
  if (!scraped) return res.status(400).json({ error: 'Scraped data required' });

  const prompt = `You are a brutally honest conversion rate expert with 15 years of experience reviewing landing pages for startups and Fortune 500 companies. You are specific, direct, occasionally funny, and never sugarcoat. You always reference the actual content you see, not generic advice.

Here is the landing page data you need to analyse:

URL: ${url}
Page title: ${scraped.title || '(not found)'}
Headline (H1): ${scraped.h1 || '(not found)'}
Subheadings (H2s): ${scraped.h2s?.join(' | ') || '(none found)'}
Meta description: ${scraped.metaDesc || '(none)'}
CTA buttons / links: ${scraped.ctas?.join(' | ') || '(none found)'}
Body copy (first 1000 chars): ${scraped.bodyText?.slice(0, 1000) || '(no copy found)'}

Return ONLY a valid JSON object — no markdown, no code fences, no explanation. Use this exact structure:

{
  "scores": {
    "headline": <integer 0-10>,
    "cta": <integer 0-10>,
    "trust": <integer 0-10>,
    "copy": <integer 0-10>,
    "clarity": <integer 0-10>,
    "overall": <integer 0-100, calculated as: headline x25 + cta x20 + trust x15 + copy x20 + clarity x20, divided by 10>
  },
  "roasts": {
    "headline": "<2-3 sentences. Be brutal, be specific, reference their actual headline. Mildly funny is perfect.>",
    "cta": "<2-3 sentences critiquing the CTA text, placement, and urgency.>",
    "trust": "<2-3 sentences on trust signals or the alarming absence of them.>",
    "copy": "<2-3 sentences on body copy clarity, jargon, specificity, and whether it actually persuades.>",
    "clarity": "<2-3 sentences. Would a stranger understand in 5 seconds what this page offers?>"
  },
  "fixes": {
    "headline": ["<rewrite 1: specific benefit-driven>", "<rewrite 2: different angle>", "<rewrite 3: urgency or curiosity>"],
    "cta": "<rewritten CTA: 3-7 words, action-oriented, specific>",
    "heroCopy": "<2-3 sentence rewritten hero paragraph: clear value prop, no jargon>"
  },
  "verdict": "<One punchy sentence, max 15 words, naming the single biggest conversion killer.>",
  "conversionEstimate": {
    "current": "<realistic current CR estimate like 0.7% or 1.4%>",
    "potential": "<realistic potential CR after fixes like 2.2% or 3.5%>"
  }
}`;

  /* ── Provider 1: Gemini ─────────────────────────── */
  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey) {
    try {
      const r = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': geminiKey,
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.75, maxOutputTokens: 1800 },
          }),
          signal: AbortSignal.timeout(30000),
        }
      );

      if (r.ok) {
        const data = await r.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          const parsed = parseJSON(text);
          if (parsed) {
            console.log('Served by: Gemini');
            return res.status(200).json(parsed);
          }
        }
      } else {
        const errText = await r.text();
        console.warn('Gemini failed:', r.status, errText.slice(0, 200));
      }
    } catch (err) {
      console.warn('Gemini error:', err.message);
    }
  }

  /* ── Provider 2: Groq (fallback) ────────────────── */
  const groqKey = process.env.GROQ_API_KEY;
  if (groqKey) {
    try {
      const r = await fetch(
        'https://api.groq.com/openai/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${groqKey}`,
          },
          body: JSON.stringify({
            model: 'llama-3.3-70b-versatile',
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.75,
            max_tokens: 1800,
            response_format: { type: 'json_object' },
          }),
          signal: AbortSignal.timeout(30000),
        }
      );

      if (r.ok) {
        const data = await r.json();
        const text = data.choices?.[0]?.message?.content;
        if (text) {
          const parsed = parseJSON(text);
          if (parsed) {
            console.log('Served by: Groq');
            return res.status(200).json(parsed);
          }
        }
      } else {
        const errText = await r.text();
        console.error('Groq failed:', r.status, errText.slice(0, 200));
      }
    } catch (err) {
      console.error('Groq error:', err.message);
    }
  }

  return res.status(502).json({ error: 'All AI providers failed. Try again in a moment.' });
};

/* ── JSON parser with fallback extraction ────────── */
function parseJSON(text) {
  try {
    return JSON.parse(text);
  } catch {
    const match = text.match(/\{[\s\S]+\}/);
    if (match) {
      try { return JSON.parse(match[0]); } catch { return null; }
    }
    return null;
  }
}
