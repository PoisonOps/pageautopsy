'use strict';

/* ══════════════════════════════════════════════
   Constants
══════════════════════════════════════════════ */
const TEASER_LINES = [
  'Your headline might be doing too much work...',
  'Most CTAs lose 40% of clicks to vague copy...',
  'A visitor decides in 0.05 seconds. Clock is ticking...',
  'Trust signals are often the silent conversion killer...',
  'Clarity beats cleverness on landing pages. Always...',
  'Generic value props are the #1 conversion killer...',
  'Most pages lose 60% of visitors in the first 5 seconds...',
];

const SECTION_CONFIG = [
  { key: 'headline', label: 'Headline',      fixKey: 'headline',  fixType: 'list' },
  { key: 'cta',      label: 'CTA Strength',  fixKey: 'cta',       fixType: 'single' },
  { key: 'trust',    label: 'Trust Signals', fixKey: null,        fixType: null },
  { key: 'copy',     label: 'Body Copy',     fixKey: 'heroCopy',  fixType: 'single' },
  { key: 'clarity',  label: 'Clarity',       fixKey: null,        fixType: null },
];

/* ══════════════════════════════════════════════
   DOM helpers
══════════════════════════════════════════════ */
const $ = id => document.getElementById(id);

function showState(id) {
  document.querySelectorAll('.state').forEach(s => s.classList.remove('active'));
  $(id).classList.add('active');
}

function showToast(msg, duration = 3000) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), duration);
}

/* ══════════════════════════════════════════════
   Progress helpers
══════════════════════════════════════════════ */
function setProgress(pct) {
  $('progress-fill').style.width = pct + '%';
  $('progress-pct').textContent = Math.round(pct) + '%';
}

function setStep(n, status) {
  const el = $('step-' + n);
  if (!el) return;
  el.classList.remove('active', 'done');
  const icon = el.querySelector('.step-icon');

  if (status === 'running') {
    el.classList.add('active');
    icon.textContent = '▶';
  } else if (status === 'done') {
    el.classList.add('done');
    icon.textContent = '✓';
  } else {
    icon.textContent = '·';
  }
}

/* ══════════════════════════════════════════════
   Teaser rotation
══════════════════════════════════════════════ */
let _teaserTimer = null;

function startTeaser() {
  let i = 0;
  const el = $('teaser-text');
  _teaserTimer = setInterval(() => {
    el.style.opacity = '0';
    setTimeout(() => {
      i = (i + 1) % TEASER_LINES.length;
      el.textContent = TEASER_LINES[i];
      el.style.opacity = '1';
    }, 350);
  }, 3500);
}

function stopTeaser() {
  clearInterval(_teaserTimer);
}

/* ══════════════════════════════════════════════
   Typewriter
══════════════════════════════════════════════ */
function typewrite(el, text, speed = 14) {
  return new Promise(resolve => {
    el.textContent = '';
    let i = 0;
    const tick = () => {
      if (i < text.length) {
        el.textContent += text[i++];
        setTimeout(tick, speed);
      } else {
        resolve();
      }
    };
    tick();
  });
}

/* ══════════════════════════════════════════════
   URL validation
══════════════════════════════════════════════ */
function parseUrl(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false, msg: 'Please enter a URL.' };
  let u = trimmed;
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
  try {
    new URL(u);
    return { ok: true, url: u };
  } catch {
    return { ok: false, msg: 'That doesn\'t look like a valid URL.' };
  }
}

/* ══════════════════════════════════════════════
   Score helpers
══════════════════════════════════════════════ */
function scoreColor(s10) {
  if (s10 >= 7) return 'var(--pass)';
  if (s10 >= 4) return 'var(--warn)';
  return 'var(--fail)';
}

function verdictFromScore(s100) {
  if (s100 >= 70) return { label: 'SOLID WORK',           cls: 'temp-pass' };
  if (s100 >= 50) return { label: 'NEEDS IMPROVEMENT',    cls: 'temp-warn' };
  if (s100 >= 30) return { label: 'NEEDS SERIOUS WORK',   cls: 'temp-fail' };
  return               { label: 'CRITICAL CONDITION',     cls: 'temp-fail' };
}

/* ══════════════════════════════════════════════
   Score count-up
══════════════════════════════════════════════ */
function animateScore(target, color) {
  const el = $('score-number');
  const step = target / 70;
  let cur = 0;
  const t = setInterval(() => {
    cur = Math.min(cur + step, target);
    el.textContent = Math.round(cur);
    if (cur >= target) {
      clearInterval(t);
      el.textContent = target;
      setTimeout(() => { el.style.color = color; }, 100);
    }
  }, 16);
}

/* ══════════════════════════════════════════════
   Build roast card HTML
══════════════════════════════════════════════ */
function buildFixHTML(section, fixes) {
  if (!section.fixKey || !fixes) return '';
  const color = 'var(--pass)';

  if (section.fixType === 'list') {
    const arr = fixes[section.fixKey];
    if (!Array.isArray(arr) || !arr.length) return '';
    const items = arr.map(o => `<div class="fix-option">"${o}"</div>`).join('');
    return `<div class="fix-block">
      <div class="fix-box-label fix-block-label">TRY INSTEAD →</div>
      <div class="fix-options">${items}</div>
    </div>`;
  }

  if (section.fixType === 'single') {
    const text = fixes[section.fixKey];
    if (!text) return '';
    return `<div class="fix-block">
      <div class="fix-box-label fix-block-label">REWRITE →</div>
      <div class="fix-options"><div class="fix-option">${text}</div></div>
    </div>`;
  }

  return '';
}

/* ══════════════════════════════════════════════
   Render results
══════════════════════════════════════════════ */
function renderResults(url, data) {
  showState('state-results');

  // URL label
  $('results-url-label').textContent = url.replace(/^https?:\/\//, '').replace(/\/$/, '');

  const score = typeof data.scores?.overall === 'number' ? data.scores.overall : 0;
  const verdict = verdictFromScore(score);

  // Temperature tint
  document.body.classList.remove('temp-fail', 'temp-warn', 'temp-pass');
  document.body.classList.add(verdict.cls);

  // Animate score
  const scoreColor100 = scoreColor(score / 10);
  animateScore(score, scoreColor100);

  // Verdict
  $('score-verdict').textContent = verdict.label;
  $('score-verdict').style.color = scoreColor100;
  $('score-tagline').textContent = data.verdict || '';

  // Build roast cards
  const container = $('roast-cards');
  container.innerHTML = '';

  SECTION_CONFIG.forEach((section, idx) => {
    const s10 = data.scores?.[section.key] ?? 5;
    const roast = data.roasts?.[section.key] ?? '';
    const col = scoreColor(s10);

    const card = document.createElement('div');
    card.className = 'roast-card';
    card.innerHTML = `
      <div class="roast-card-top">
        <span class="roast-card-name">${section.label}</span>
        <span class="roast-card-score" style="color:${col}">${s10}/10</span>
      </div>
      <div class="score-bar">
        <div class="score-bar-fill" style="background:${col}"></div>
      </div>
      <div class="roast-text" id="rtext-${idx}"></div>
      ${buildFixHTML(section, data.fixes)}
    `;
    container.appendChild(card);

    // Stagger in
    setTimeout(() => {
      card.classList.add('in');
      // Bar fill
      setTimeout(() => {
        card.querySelector('.score-bar-fill').style.width = (s10 * 10) + '%';
      }, 80);
      // Typewrite roast
      const textEl = card.querySelector('.roast-text');
      setTimeout(() => typewrite(textEl, roast, 11), 200);
    }, idx * 200);
  });

  // Conversion panel
  if (data.conversionEstimate) {
    const panel = $('conv-panel');
    $('conv-current').textContent   = data.conversionEstimate.current   || '—';
    $('conv-potential').textContent = data.conversionEstimate.potential || '—';
    setTimeout(() => { panel.style.display = 'flex'; }, SECTION_CONFIG.length * 200 + 300);
  }

  // Save for share
  window._autopsy = { url, data };
}

/* ══════════════════════════════════════════════
   Main flow
══════════════════════════════════════════════ */
async function runAutopsy(rawUrl) {
  const parsed = parseUrl(rawUrl);
  if (!parsed.ok) {
    const errEl = $('url-error');
    const fieldWrap = $('url-field-wrap');
    errEl.textContent = parsed.msg;
    errEl.classList.add('show');
    fieldWrap.classList.add('error');
    setTimeout(() => {
      errEl.classList.remove('show');
      fieldWrap.classList.remove('error');
    }, 3500);
    return;
  }

  const { url } = parsed;

  // Show loading
  $('loading-title').textContent = 'Scanning ' + url.replace(/^https?:\/\//, '').replace(/\/$/, '') + '...';
  showState('state-loading');
  $('btn-roast').disabled = true;

  setProgress(4);
  setStep(1, 'running');
  startTeaser();

  // STEP 1 — Scrape
  let scraped;
  try {
    const res = await fetch('/api/scrape', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });
    if (!res.ok) throw new Error('Status ' + res.status);
    scraped = await res.json();
    if (scraped.error) throw new Error(scraped.error);
  } catch (err) {
    stopTeaser();
    $('btn-roast').disabled = false;
    showState('state-input');
    showToast('Could not fetch that page. Check the URL and try again.');
    return;
  }

  setStep(1, 'done');
  setStep(2, 'done');
  setStep(3, 'running');
  setProgress(45);

  // STEP 2 — Roast
  let roast;
  try {
    const res = await fetch('/api/roast', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scraped, url }),
    });
    if (!res.ok) throw new Error('Status ' + res.status);
    roast = await res.json();
    if (roast.error) throw new Error(roast.error);
  } catch (err) {
    stopTeaser();
    $('btn-roast').disabled = false;
    showState('state-input');
    showToast('AI analysis failed. Please try again.');
    return;
  }

  setStep(3, 'done');
  setStep(4, 'running');
  setProgress(95);

  await new Promise(r => setTimeout(r, 500));
  setStep(4, 'done');
  setProgress(100);
  await new Promise(r => setTimeout(r, 400));

  stopTeaser();
  $('btn-roast').disabled = false;
  renderResults(url, roast);
}

/* ══════════════════════════════════════════════
   Share
══════════════════════════════════════════════ */
function handleShare() {
  const d = window._autopsy;
  if (!d) return;
  const score = d.data.scores?.overall ?? '?';
  const verdict = d.data.verdict ?? '';
  const text = `My landing page scored ${score}/100 on PageAutopsy ☠\n\n"${verdict}"\n\nRoast yours free → https://pageroast.vercel.app`;

  if (navigator.share) {
    navigator.share({ title: 'PageAutopsy Results', text }).catch(() => {});
  } else {
    navigator.clipboard.writeText(text)
      .then(() => showToast('Copied to clipboard!'))
      .catch(() => showToast('Share text ready — copy from console.'));
  }
}

/* ══════════════════════════════════════════════
   Events
══════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  const input = $('url-input');
  const btn   = $('btn-roast');

  btn.addEventListener('click', () => runAutopsy(input.value));
  input.addEventListener('keydown', e => { if (e.key === 'Enter') runAutopsy(input.value); });

  $('btn-share')?.addEventListener('click', handleShare);
  $('btn-new')?.addEventListener('click', () => {
    document.body.classList.remove('temp-fail', 'temp-warn', 'temp-pass');
    showState('state-input');
    input.value = '';
    input.focus();
    // reset steps
    for (let i = 1; i <= 4; i++) setStep(i, 'pending');
    setProgress(0);
  });
});
