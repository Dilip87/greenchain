# GreenClaim — Carbon Triage for Insurance Claims

> Sustainability Impact Scorer · IP&I Sustainability Hackathon, Challenge 1

A claims-desk tool that scans a batch of claims, **derives each asset's carbon
intensity**, assigns a **Green Score (0–100)**, and ranks every claim by how much
**greener-settlement leverage** it carries — so a handler knows where a low-carbon
swap is both possible and worthwhile, **without increasing cost or friction**.

The brief calls this a _"Carbon Triage System"_, so that is exactly the interface:
claims sort into **Critical / High / Medium / Low** priority lanes, each with an
instrument-style score gauge.

```
ReactJS (Vite)  ──/api──►  Node.js + Express  ──►  Deterministic scoring engine
                                              └──►  AI layer (Gemini 2.5 Flash)
```

---

## Quick start

Two terminals. No API key needed to run — it falls back to deterministic
explanations so the **live demo never breaks**.

```bash
# 1) Backend  (http://localhost:4000)
cd backend
npm install
cp .env.example .env      # optional: add a key to turn AI on
npm start

# 2) Frontend (http://localhost:5173)
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 and click **"Score the sample dataset"**.

### Turning the AI on (optional, free)

Get a free **Gemini** key at <https://aistudio.google.com/apikey> (1,500 requests/day,
no credit card), put it in `backend/.env` as `GEMINI_API_KEY=...`, restart. To use
**Groq** (Llama 3.3 70B) instead, set `AI_PROVIDER=groq` and `GROQ_API_KEY=...`.

---

## How the scoring works

The engine is **deterministic and dependency-free** — it scores the sample
dataset identically every run. The AI never touches the numbers; it only writes
the prose explanation and the customer message.

**1. Classification (derived, not read).** The `carbonCategory` column in the
sample is for validation only. The engine derives HIGH / MEDIUM / LOW from the
asset type using a keyword knowledge base (`src/data/carbonKnowledgeBase.js`).
On the sample dataset it matches the validation column **10/10 (100%)**.

**2. Green Score (0–100, higher = greener).** Pure asset carbon intensity, in the
brief's bands: HIGH 10–30, MEDIUM 40–65, LOW 70–100.

**3. Action Priority (the triage signal).** A separate 0–100 score for _where to
act first_, because settlement type and claim value change the **opportunity**,
not the asset's carbon:

```
priority = 0.5·carbonIntensity + 0.3·settlementLeverage + 0.2·claimValue
           write-off > rebuild > replace > repair      (substitution opportunity)
           higher value  ⇒  more leverage              (log-scaled)
```

Splitting "how green is the asset" from "how much can we change it" is the core
design decision — a £220k commercial rebuild and a £12.5k petrol write-off both
surface as Critical for different, explainable reasons.

**4. Greener alternative + CO₂ saved.** Each high/medium-carbon archetype maps to
a greener settlement (petrol write-off → EV voucher, gas boiler → heat pump,
gas HVAC → electric heat-pump HVAC, commercial rebuild → BREEAM green retrofit),
with an estimated `kg CO₂e/year avoided`.

**5. Explainable AI.** Every claim exposes its **top-3 weighted drivers**, shown
as bars in the detail drawer.

---

## API (stretch goal: integration-ready)

| Method | Endpoint                 | Purpose                                               |
| ------ | ------------------------ | ----------------------------------------------------- |
| GET    | `/api/health`            | status + whether AI is live                           |
| GET    | `/api/sample`            | the brief's 10 mock claims                            |
| POST   | `/api/score`             | score a batch — body `{ csv }` or `{ claims: [...] }` |
| POST   | `/api/explain`           | AI rationale + customer nudge for one claim           |
| POST   | `/api/portfolio-summary` | one-line AI portfolio headline                        |

```bash
curl -X POST localhost:4000/api/score \
  -H "Content-Type: application/json" \
  -d '{"claims":[{"claimId":"C001","assetType":"Petrol Car (2.0L)","estValue":12500,"settlementType":"Write-off","location":"London, SE1"}]}'
```

Run the engine self-test: `cd backend && npm test`.

---

## Mapping to the judging criteria

- **Impact (40%)** — derives carbon category at 100% accuracy on the sample,
  flags the 5 high-carbon claims, and quantifies **~23.7 t CO₂e/year** avoidable
  across the portfolio with per-claim savings.
- **Innovation (25%)** — two-axis scoring (Green Score _vs_ Action Priority),
  the carbon-triage board, and AI-drafted no-cost customer nudges.
- **User Experience (20%)** — a handler reads the board top-down; red lanes are
  the queue. The drawer gives the why, the option, and a ready-to-send message.
- **Tech Execution (15%)** — deterministic engine, passing tests, graceful AI
  fallback so it runs on the sample dataset with zero errors and zero keys.

## The three demo questions

- **The Problem** — high-carbon motor + heating claims, where a write-off or
  replacement is the single best moment to substitute a low-carbon asset.
- **The Tool** — scores all 10 sample claims live and ranks them by triage tag.
- **The Future** — swap the prototype emission assumptions for **DEFRA/BEIS
  conversion factors, DVLA vehicle records, EPC ratings, and live grid carbon
  intensity**; add postcode-level heatmaps and write-back into the claims platform.

---

## Project layout

```
greenclaim/
├── backend/
│   ├── server.js
│   ├── src/
│   │   ├── data/        carbonKnowledgeBase.js · sampleClaims.js
│   │   ├── services/    scoringEngine.js · aiService.js
│   │   ├── routes/      claims.js
│   │   └── utils/       csv.js
│   └── test/engine.test.js
├── frontend/
│   └── src/  App.jsx · api.js · styles.css · components/
└── sample-data/claims.csv
```
