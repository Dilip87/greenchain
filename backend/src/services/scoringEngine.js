/**
 * Scoring Engine
 * ---------------------------------------------------------------------------
 * Pure, deterministic, dependency-free. Given a raw claim it produces:
 *   - greenScore        0-100, asset carbon intensity (higher = greener)
 *   - category          HIGH | MEDIUM | LOW (derived, not read from file)
 *   - priorityScore     0-100 substitution leverage (the triage signal)
 *   - triageTag         CRITICAL | HIGH | MEDIUM | LOW
 *   - alternative       greener settlement option (or null)
 *   - co2SavedKgPerYear estimated kg CO2e/yr avoided if the alternative is taken
 *   - factors           top-3 explainable drivers (powers Explainable AI)
 *
 * Determinism matters: the live demo must score the sample dataset identically
 * every run (Tech Execution). The AI layer only narrates these numbers.
 */

const {
  CATEGORY_BANDS,
  SETTLEMENT_LEVERAGE,
  ARCHETYPES,
  UNKNOWN_ARCHETYPE,
} = require('../data/carbonKnowledgeBase');

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const round = (n) => Math.round(n);

function normaliseSettlement(raw) {
  return String(raw || '').trim().toLowerCase().replace(/\s+/g, '-');
}

/**
 * Derive the asset archetype from free-text asset type. We match the most
 * specific keyword first (longest match wins) so "oil-fired boiler" doesn't
 * get caught by a generic "boiler" rule.
 */
function classify(assetType) {
  const text = ` ${String(assetType || '').toLowerCase()} `;
  let best = null;
  let bestLen = 0;

  for (const arc of ARCHETYPES) {
    // optional gating keyword (e.g. HVAC only counts as high-carbon if "gas")
    if (arc.requiresAny && !arc.requiresAny.some((k) => text.includes(k))) continue;
    for (const kw of arc.match) {
      if (text.includes(kw) && kw.trim().length > bestLen) {
        best = arc;
        bestLen = kw.trim().length;
      }
    }
  }
  return best || UNKNOWN_ARCHETYPE;
}

/** Higher-value claims carry more sustainability leverage. Log-scaled 0..1. */
function valueFactor(estValue) {
  const v = Number(estValue) || 0;
  if (v <= 0) return 0;
  // £2k -> ~0.1, £20k -> ~0.5, £220k -> ~1.0
  const f = (Math.log10(v) - 3) / 2.35;
  return clamp(f, 0, 1);
}

const CATEGORY_LEVERAGE = { HIGH: 1.0, MEDIUM: 0.5, LOW: 0.1 };

function triageTagFromScore(score) {
  if (score >= 70) return 'CRITICAL';
  if (score >= 50) return 'HIGH';
  if (score >= 30) return 'MEDIUM';
  return 'LOW';
}

function scoreClaim(rawClaim) {
  const claimId = rawClaim.claimId || rawClaim.claimID || rawClaim.id || '—';
  const assetType = rawClaim.assetType || rawClaim.asset || '';
  const estValue = Number(rawClaim.estValue ?? rawClaim.value ?? rawClaim.repairCost ?? 0) || 0;
  const settlementRaw = rawClaim.settlementType || rawClaim.settlement || '';
  const location = rawClaim.location || '—';

  const arc = classify(assetType);
  const settlement = normaliseSettlement(settlementRaw);
  const band = CATEGORY_BANDS[arc.category];

  // --- Green Score: pure asset carbon intensity, clamped to its band -------
  const greenScore = clamp(arc.baseScore, band.min, band.max);

  // --- Priority (substitution leverage) ------------------------------------
  const cFactor = CATEGORY_LEVERAGE[arc.category];
  const sFactor = SETTLEMENT_LEVERAGE[settlement] ?? 0.4;
  const vFactor = valueFactor(estValue);
  const priorityScore = round(100 * (0.5 * cFactor + 0.3 * sFactor + 0.2 * vFactor));
  const triageTag = triageTagFromScore(priorityScore);

  // --- Greener alternative + CO2 avoided -----------------------------------
  const alternative = arc.alternative
    ? { ...arc.alternative, fromAsset: arc.label }
    : null;

  let co2SavedKgPerYear = null;
  if (alternative && arc.annualKgCO2e != null && alternative.annualKgCO2e != null) {
    co2SavedKgPerYear = Math.max(0, arc.annualKgCO2e - alternative.annualKgCO2e);
  }

  // --- Explainable AI: top-3 weighted drivers ------------------------------
  const drivers = [
    {
      factor: 'Asset carbon intensity',
      detail: `${arc.label} classified ${arc.category} carbon`,
      weight: round(100 * 0.5 * cFactor),
    },
    {
      factor: 'Settlement leverage',
      detail: `${settlementRaw || 'Unknown'} — ${
        sFactor >= 0.9 ? 'whole-asset substitution opportunity' :
        sFactor >= 0.7 ? 'asset replaced, good substitution opportunity' :
        'asset retained, limited substitution opportunity'
      }`,
      weight: round(100 * 0.3 * sFactor),
    },
    {
      factor: 'Claim value',
      detail: `£${estValue.toLocaleString('en-GB')} — ${
        vFactor >= 0.66 ? 'high financial leverage' :
        vFactor >= 0.33 ? 'moderate financial leverage' :
        'lower financial leverage'
      }`,
      weight: round(100 * 0.2 * vFactor),
    },
  ].sort((a, b) => b.weight - a.weight);

  return {
    claimId,
    assetType,
    location,
    estValue,
    settlementType: settlementRaw,
    // derived
    category: arc.category,
    archetype: arc.id,
    greenScore,
    priorityScore,
    triageTag,
    isHighCarbon: arc.category === 'HIGH',
    alternative,
    co2SavedKgPerYear,
    factors: drivers,
    // validation only — present when the upload included a Carbon Category column
    declaredCategory: rawClaim.carbonCategory || null,
    categoryMatchesDeclared: rawClaim.carbonCategory
      ? rawClaim.carbonCategory.toUpperCase() === arc.category
      : null,
  };
}

/** Score a batch and compute a portfolio roll-up for the dashboard. */
function scorePortfolio(rawClaims) {
  const claims = rawClaims.map(scoreClaim);

  const byTag = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
  let highCarbon = 0;
  let highCarbonValue = 0;
  let greenSum = 0;
  let totalCo2Saveable = 0;
  let validated = 0;
  let validatedCorrect = 0;

  for (const c of claims) {
    byTag[c.triageTag] += 1;
    greenSum += c.greenScore;
    if (c.category === 'HIGH') {
      highCarbon += 1;
      highCarbonValue += c.estValue;
    }
    if (c.co2SavedKgPerYear) totalCo2Saveable += c.co2SavedKgPerYear;
    if (c.categoryMatchesDeclared !== null) {
      validated += 1;
      if (c.categoryMatchesDeclared) validatedCorrect += 1;
    }
  }

  const topPriority = [...claims]
    .sort((a, b) => b.priorityScore - a.priorityScore)
    .slice(0, 3)
    .map((c) => ({ claimId: c.claimId, assetType: c.assetType, priorityScore: c.priorityScore, triageTag: c.triageTag }));

  return {
    summary: {
      totalClaims: claims.length,
      byTag,
      highCarbonCount: highCarbon,
      highCarbonValue,
      avgGreenScore: claims.length ? round(greenSum / claims.length) : 0,
      totalCo2SaveableKgPerYear: round(totalCo2Saveable),
      totalCo2SaveableTonnesPerYear: Math.round((totalCo2Saveable / 1000) * 10) / 10,
      topPriority,
      validation: validated
        ? { checked: validated, correct: validatedCorrect, accuracyPct: round((validatedCorrect / validated) * 100) }
        : null,
    },
    claims,
  };
}

module.exports = { classify, scoreClaim, scorePortfolio, valueFactor, triageTagFromScore };
