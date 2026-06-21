/**
 * REST API routes (the stretch goal: integration-ready endpoints).
 *
 *  GET  /api/sample              -> the brief's 10 mock claims (raw)
 *  POST /api/score               -> score a batch  { claims | csv }
 *  POST /api/explain             -> AI rationale + customer nudge for one claim
 *  POST /api/portfolio-summary   -> AI one-line portfolio headline
 *  GET  /api/health              -> status + whether AI is live
 */

const express = require('express');
const { scorePortfolio, scoreClaim } = require('../services/scoringEngine');
const { explainClaim, explainPortfolio, aiEnabled, PROVIDER } = require('../services/aiService');
const { normaliseInput } = require('../utils/csv');
const { SAMPLE_CLAIMS } = require('../data/sampleClaims');

const router = express.Router();

router.get('/health', (req, res) => {
  res.json({ status: 'ok', ai: { enabled: aiEnabled(), provider: PROVIDER }, ts: new Date().toISOString() });
});

router.get('/sample', (req, res) => {
  res.json({ claims: SAMPLE_CLAIMS });
});

router.post('/score', (req, res) => {
  try {
    const payload = req.body.csv ?? req.body.claims ?? req.body;
    const claims = normaliseInput(payload);
    if (!claims.length) return res.status(400).json({ error: 'No claims found in request.' });
    res.json(scorePortfolio(claims));
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/explain', async (req, res) => {
  try {
    // Accept either an already-scored claim or a raw one (score it first).
    const claim = req.body.greenScore != null ? req.body : scoreClaim(req.body);
    const explanation = await explainClaim(claim);
    res.json({ claimId: claim.claimId, ...explanation });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/portfolio-summary', async (req, res) => {
  try {
    const summary = req.body.summary || req.body;
    const result = await explainPortfolio(summary);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
