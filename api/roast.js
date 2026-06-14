module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { scraped, url } = req.body || {};
  if (!scraped) return res.status(400).json({ error: 'Scraped data required' });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(500).json({ error: 'GEMINI_API_KEY not configured' });

  const prompt = `You are a brutally honest conversion rate expert with 15 years of experience reviewing landing pages for startups and Fortune 500 companies. You are specific, direct, occasionally funny, and never sugarcoat. You always reference the actual content you see, not generic advice.

Here is the landing page data you need to analyse:

URL: ${url}
Page title: ${scraped.title || '(not found)'}
Headline (H1): ${scraped.h1 || '(not found)'}
Subheadings (H2s): ${scraped.h2s?.join(' | ') || '(none found)'}
Meta description: ${scraped.metaDesc || '(none)'}
CTA buttons / links: ${scraped.ctas?.join(' | ') || '(none found)'}
Body copy (first 1500 chars): ${scraped.bodyText?.slice(0, 1500) || '(no copy found)'}

Return ONLY a valid JSON object — no markdown, no code fences, no explanation. Use this exact structure:

{
  "scores": {
    "headline": <integer 0–10>,
    "cta": <integer 0–10>,
    "trust": <integer 0–10>,
    "copy": <integer 0–10>,
    "clarity": <integer 0–10>,
    "overall": <integer 0–100, calculated as: headline×25 + cta×20 + trust×15 + copy×20 + clarity×20, divided by 10>
  },
  "roasts": {
    "headline": "<2–3 sentences. Be brutal, be specific, reference their actual headline. Mildly funny is perfect. No generic advice.>",
    "cta": "<2–3 sentences critiquing the CTA text, placement, and urgency. Reference what you actually see.>",
    "trust": "<2–3 sentences on trust signals — testimonials, logos, social proof, guarantees — or the alarming absence of them.>",
    "copy": "<2–3 sentences on body copy clarity, jargon, specificity, and whether it actually persuades.>",
    "clarity": "<2–3 sentences. Would a stranger understand in 5 seconds what this page offers and why it matters to them?>"
  },
  "fixes": {
    "headline": ["<rewrite 1: specific benefit-driven>", "<rewrite 2: different angle or audience>", "<rewrite 3: urgency or curiosity>"],
    "cta": "<rewritten CTA: 3–7 words, action-oriented, specific>",
    "heroCopy": "<2–3 sentence rewritten hero paragraph: crystal clear value prop, no jargon, speaks to the customer's pain>"
  },
  "verdict": "<One punchy sentence, max 15 words, naming the single biggest conversion killer on this page.>",
  "conversionEstimate": {
    "current": "<realistic current CR estimate like '0.7%' or '1.4%'>",
    "potential": "<realistic potential CR after implementing all fixes like '2.2%' or '3.5%'>"
  }
}`;

  try {
    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.75,
            maxOutputTokens: 1800,
            responseMimeType: 'application/json',
          },
        }),
        signal: AbortSignal.timeout(35000),
      }
    );

    if (!geminiRes.ok) {
      const errBody = await geminiRes.text();
      console.error('Gemini error:', errBody);
      return res.status(502).json({ error: 'AI service error. Try again.' });
    }

    const geminiData = await geminiRes.json();
    const rawText = geminiData.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!rawText) {
      return res.status(502).json({ error: 'Empty response from AI.' });
    }

    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      // Try to extract JSON from the text if it wrapped it somehow
      const match = rawText.match(/\{[\s\S]+\}/);
      if (match) {
        parsed = JSON.parse(match[0]);
      } else {
        return res.status(502).json({ error: 'Could not parse AI response.' });
      }
    }

    return res.status(200).json(parsed);

  } catch (err) {
    if (err.name === 'TimeoutError' || err.name === 'AbortError') {
      return res.status(504).json({ error: 'AI took too long. Try again.' });
    }
    console.error('Roast error:', err.message);
    return res.status(500).json({ error: 'Analysis failed: ' + err.message });
  }
};
