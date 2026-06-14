module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { url } = req.body || {};
  if (!url) return res.status(400).json({ error: 'URL required' });

  // Validate URL
  let parsedUrl;
  try {
    parsedUrl = new URL(url);
  } catch {
    return res.status(400).json({ error: 'Invalid URL' });
  }

  try {
    const response = await fetch(parsedUrl.toString(), {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Cache-Control': 'no-cache',
      },
      signal: AbortSignal.timeout(12000),
      redirect: 'follow',
    });

    if (!response.ok) {
      return res.status(502).json({ error: `Page returned HTTP ${response.status}` });
    }

    const html = await response.text();

    // ── Extraction helpers ────────────────────────────
    function extractTag(pattern) {
      const m = html.match(pattern);
      return m ? m[1].replace(/<[^>]+>/g, '').trim() : '';
    }

    function extractMany(pattern, maxCount = 6) {
      const results = [];
      const re = new RegExp(pattern, 'gi');
      let m;
      while ((m = re.exec(html)) !== null && results.length < maxCount) {
        const text = m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
        if (text.length >= 2) results.push(text);
      }
      return results;
    }

    // Title
    const title = extractTag(/<title[^>]*>([^<]{1,200})<\/title>/i);

    // Meta description
    const metaDesc =
      extractTag(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']{1,400})/i) ||
      extractTag(/<meta[^>]+content=["']([^"']{1,400})["'][^>]+name=["']description["']/i);

    // H1
    const h1 = extractTag(/<h1[^>]*>([\s\S]{1,300}?)<\/h1>/i);

    // H2s
    const h2s = extractMany(/<h2[^>]*>([\s\S]{2,200}?)<\/h2>/, 5);

    // Buttons and CTAs
    const rawCtas = extractMany(/<(?:button|a)[^>]*>([\s\S]{2,80}?)<\/(?:button|a)>/, 12);
    const skipWords = /^(home|about|blog|contact|login|sign in|log in|menu|close|×|×|back|skip|next|prev|previous|more)$/i;
    const ctas = rawCtas.filter(t => !skipWords.test(t)).slice(0, 8);

    // Paragraphs
    const parasRaw = extractMany(/<p[^>]*>([\s\S]{30,600}?)<\/p>/, 10);
    const bodyText = parasRaw.join(' ').replace(/\s+/g, ' ').slice(0, 1800);

    return res.status(200).json({ title, metaDesc, h1, h2s, ctas, bodyText });

  } catch (err) {
    if (err.name === 'TimeoutError' || err.name === 'AbortError') {
      return res.status(504).json({ error: 'Page took too long to respond.' });
    }
    return res.status(500).json({ error: 'Could not fetch page: ' + err.message });
  }
};
