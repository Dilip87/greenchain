/**
 * Lightweight self-test — no test framework needed. Run: npm test
 * Asserts the engine derives every sample category correctly and keeps
 * Green Scores inside their bands.
 */
const assert = require('assert');
const { scorePortfolio } = require('../src/services/scoringEngine');
const { SAMPLE_CLAIMS } = require('../src/data/sampleClaims');

const bands = { HIGH: [10, 30], MEDIUM: [40, 65], LOW: [70, 100] };
const { claims, summary } = scorePortfolio(SAMPLE_CLAIMS);

let pass = 0;
for (const c of claims) {
  assert.strictEqual(c.categoryMatchesDeclared, true, `${c.claimId} category mismatch (${c.category} vs ${c.declaredCategory})`);
  const [lo, hi] = bands[c.category];
  assert.ok(c.greenScore >= lo && c.greenScore <= hi, `${c.claimId} green score ${c.greenScore} out of band`);
  assert.ok(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].includes(c.triageTag), `${c.claimId} bad tag`);
  pass += 1;
}

assert.strictEqual(summary.validation.accuracyPct, 100, 'classification accuracy not 100%');
assert.ok(summary.totalCo2SaveableKgPerYear > 0, 'no CO2 savings computed');

console.log(`PASS — ${pass}/${claims.length} claims classified correctly (100%).`);
console.log(`     — avg Green Score ${summary.avgGreenScore}, ${summary.totalCo2SaveableTonnesPerYear} t CO2e/yr avoidable.`);
