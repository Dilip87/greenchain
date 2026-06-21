/**
 * GreenClaim API server.
 * Run: npm start  (or npm run dev for auto-reload)
 */
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const claimsRouter = require('./src/routes/claims');
const { aiEnabled, PROVIDER } = require('./src/services/aiService');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use(express.text({ type: 'text/csv', limit: '5mb' }));

app.use('/api', claimsRouter);

app.get('/', (req, res) => {
  res.json({ service: 'GreenClaim API', endpoints: ['/api/health', '/api/sample', '/api/score', '/api/explain', '/api/portfolio-summary'] });
});

app.listen(PORT, () => {
  console.log(`\n  GreenClaim API  →  http://localhost:${PORT}`);
  console.log(`  AI: ${aiEnabled() ? `${PROVIDER} (live)` : 'offline template fallback (set GEMINI_API_KEY to enable)'}\n`);
});
