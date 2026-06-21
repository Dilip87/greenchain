/**
 * AI Service
 * ---------------------------------------------------------------------------
 * Turns the engine's deterministic numbers into (a) a plain-English rationale
 * a claims handler can read at a glance and (b) a ready-to-send customer nudge.
 *
 * Provider: Google Gemini 2.5 Flash by default (best free frontier tier in
 * 2026 — 1,500 req/day, no credit card). Swap to Groq (Llama 3.3 70B) by
 * setting AI_PROVIDER=groq. If no key is configured the service falls back to
 * a deterministic template so the live demo NEVER breaks (Tech Execution).
 *
 * The AI only ever writes prose. It is never trusted with the scores.
 */

const PROVIDER = (process.env.AI_PROVIDER || 'gemini').toLowerCase();
const GEMINI_KEY = process.env.GEMINI_API_KEY || '';
const GROQ_KEY = process.env.GROQ_API_KEY || '';
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const GROQ_MODEL = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';

function aiEnabled() {
  if (PROVIDER === 'groq') return Boolean(GROQ_KEY);
  return Boolean(GEMINI_KEY);
}

/* ----------------------------- prompt building --------------------------- */

function buildPrompt(claim) {
  const alt = claim.alternative
    ? `Greener option already identified: ${claim.alternative.label} (${claim.alternative.note}). Estimated saving: ${claim.co2SavedKgPerYear ?? 'n/a'} kg CO2e/year.`
    : 'This asset is already low-carbon; no greener substitution is needed.';

  return `You are a sustainability assistant embedded in an insurance claims desk.
Write output a busy claims handler can act on in seconds. British English. No markdown.

CLAIM
- ID: ${claim.claimId}
- Asset: ${claim.assetType}
- Settlement: ${claim.settlementType}
- Location: ${claim.location}
- Value: GBP ${claim.estValue}
- Derived carbon category: ${claim.category}
- Green Score (0-100, higher=greener): ${claim.greenScore}
- Action priority: ${claim.triageTag} (${claim.priorityScore}/100)
- ${alt}
- Top factors: ${claim.factors.map((f) => `${f.factor} (${f.weight})`).join('; ')}

Return ONLY a JSON object, no preamble, no code fences:
{
  "rationale": "<=40 words explaining why this claim scored as it did and what to do",
  "customerNudge": "<=45 words, warm, ready-to-send message offering the greener option without pressure or extra cost framing. Empty string if asset is already low-carbon."
}`;
}

/* ------------------------------ providers -------------------------------- */

async function callGemini(prompt) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_KEY}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.4, responseMimeType: 'application/json' },
    }),
  });
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
}

async function callGroq(prompt) {
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${GROQ_KEY}` },
    body: JSON.stringify({
      model: GROQ_MODEL,
      temperature: 0.4,
      response_format: { type: 'json_object' },
      messages: [{ role: 'user', content: prompt }],
    }),
  });
  if (!res.ok) throw new Error(`Groq ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return data?.choices?.[0]?.message?.content || '';
}

function safeParse(text) {
  if (!text) return null;
  const cleaned = text.replace(/```json|```/g, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const m = cleaned.match(/\{[\s\S]*\}/);
    if (m) {
      try { return JSON.parse(m[0]); } catch { /* fall through */ }
    }
    return null;
  }
}

/* --------------------------- offline fallback ---------------------------- */

function templateExplanation(claim) {
  const top = claim.factors[0];
  if (!claim.alternative) {
    return {
      rationale: `Already low-carbon (${claim.category}). Green Score ${claim.greenScore}. No substitution needed — settle as standard.`,
      customerNudge: '',
      source: 'template',
    };
  }
  const saving = claim.co2SavedKgPerYear
    ? ` Switching could avoid ~${claim.co2SavedKgPerYear} kg CO2e/year.`
    : '';
  return {
    rationale: `${claim.category}-carbon ${claim.assetType.toLowerCase()} on a ${String(claim.settlementType).toLowerCase()}. Priority ${claim.triageTag} — chiefly ${top.factor.toLowerCase()}. Offer the ${claim.alternative.label.toLowerCase()}.`,
    customerNudge: `As part of settling your claim, we can move you to a ${claim.alternative.label.toLowerCase()} at no extra cost to you — a lower-running-cost, lower-carbon option.${saving} Happy to walk you through it.`,
    source: 'template',
  };
}

/* ------------------------------- public ---------------------------------- */

async function explainClaim(claim) {
  if (!aiEnabled()) return templateExplanation(claim);
  try {
    const raw = PROVIDER === 'groq'
      ? await callGroq(buildPrompt(claim))
      : await callGemini(buildPrompt(claim));
    const parsed = safeParse(raw);
    if (!parsed || typeof parsed.rationale !== 'string') return templateExplanation(claim);
    return {
      rationale: parsed.rationale,
      customerNudge: parsed.customerNudge || '',
      source: PROVIDER,
    };
  } catch (err) {
    console.warn(`[ai] ${PROVIDER} failed, using template fallback:`, err.message);
    return templateExplanation(claim);
  }
}

async function explainPortfolio(summary) {
  if (!aiEnabled()) {
    return {
      headline: `${summary.highCarbonCount} of ${summary.totalClaims} claims are high-carbon, with ~${summary.totalCo2SaveableTonnesPerYear} t CO2e/year avoidable through greener settlements.`,
      source: 'template',
    };
  }
  const prompt = `Summarise this insurance claims sustainability portfolio in ONE sentence (<=35 words) for a team lead. British English, no markdown, plain text only.
Total claims: ${summary.totalClaims}. High-carbon: ${summary.highCarbonCount}. Critical priority: ${summary.byTag.CRITICAL}. Average Green Score: ${summary.avgGreenScore}. Avoidable emissions: ${summary.totalCo2SaveableTonnesPerYear} tonnes CO2e/year. High-carbon claim value: GBP ${summary.highCarbonValue}.`;
  try {
    const raw = PROVIDER === 'groq' ? await callGroq(prompt) : await callGemini(prompt);
    const text = (safeParse(raw)?.text) || raw.replace(/```/g, '').trim();
    return { headline: text || 'Portfolio summary unavailable.', source: PROVIDER };
  } catch (err) {
    console.warn('[ai] portfolio summary failed:', err.message);
    return {
      headline: `${summary.highCarbonCount} of ${summary.totalClaims} claims are high-carbon, with ~${summary.totalCo2SaveableTonnesPerYear} t CO2e/year avoidable through greener settlements.`,
      source: 'template',
    };
  }
}

module.exports = { explainClaim, explainPortfolio, aiEnabled, PROVIDER };
