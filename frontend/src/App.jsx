import { useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import TriageBoard from './components/TriageBoard.jsx';
import ClaimDrawer from './components/ClaimDrawer.jsx';

export default function App() {
  const [data, setData] = useState(null);      // { summary, claims }
  const [headline, setHeadline] = useState(null);
  const [active, setActive] = useState(null);   // open claim
  const [busy, setBusy] = useState(false);
  const [aiLive, setAiLive] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef(null);

  useEffect(() => { api.health().then((h) => setAiLive(h?.ai?.enabled)).catch(() => {}); }, []);

  async function runScore(payload) {
    setBusy(true); setError(''); setHeadline(null);
    try {
      const result = await api.score(payload);
      setData(result);
      api.portfolioSummary(result.summary).then(setHeadline).catch(() => {});
    } catch (e) {
      setError(e.message || 'Scoring failed.');
    } finally {
      setBusy(false);
    }
  }

  async function loadSample() {
    const { claims } = await api.sample();
    runScore({ claims });
  }

  function onFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result);
      const payload = file.name.endsWith('.json')
        ? { claims: JSON.parse(text) }
        : { csv: text };
      runScore(payload);
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  const s = data?.summary;

  return (
    <div className="app">
      <header className="masthead">
        <div className="brand">
          <span className="brand-mark" aria-hidden>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
              <path d="M2 21c0-3 1.85-5.36 5.08-6" />
            </svg>
          </span>
          <div>
            <h1>GreenClaim</h1>
            <p className="tag">Carbon triage for claims</p>
          </div>
        </div>
        <span className={`ai-pill ${aiLive ? 'live' : ''}`}>
          <span className="dot" />
          {aiLive ? 'AI explanations live' : 'AI offline · template mode'}
        </span>
      </header>

      {!data && (
        <section className="intro">
          <h2>Settle claims that nudge customers towards lower-carbon replacements.</h2>
          <p>
            GreenClaim scans a batch of claims, derives each asset's carbon intensity, scores it 0–100,
            and ranks every claim by how much greener-settlement leverage it carries — so a handler knows
            where a low-carbon swap is both possible and worthwhile, without increasing cost or friction.
          </p>
          <div className="actions">
            <button className="btn primary" onClick={loadSample} disabled={busy}>
              {busy ? 'Scoring…' : 'Score the sample dataset'}
            </button>
            <button className="btn" onClick={() => fileRef.current?.click()} disabled={busy}>
              Upload CSV / JSON
            </button>
            <input ref={fileRef} type="file" accept=".csv,.json" hidden onChange={onFile} />
            <span className="file-hint">10 mock claims from the brief, or bring your own.</span>
          </div>
          {error && <p style={{ color: 'var(--high)', marginTop: 16 }}>{error}</p>}
        </section>
      )}

      {data && (
        <>
          <section className="portfolio">
            {headline && (
              <p className="headline">
                {headline.headline}{' '}
                <span className="src">{headline.source !== 'template' ? `— AI summary (${headline.source})` : ''}</span>
              </p>
            )}
            <div className="stat-row">
              <div className="stat accent">
                <div className="label">High-carbon claims</div>
                <div className="value">{s.highCarbonCount}<small> / {s.totalClaims}</small></div>
                <div className="sub">£{s.highCarbonValue.toLocaleString()} of claim value</div>
              </div>
              <div className="stat">
                <div className="label">Critical priority</div>
                <div className="value">{s.byTag.CRITICAL}</div>
                <div className="sub">need a green-settlement decision now</div>
              </div>
              <div className="stat green-accent">
                <div className="label">Avoidable emissions</div>
                <div className="value">{s.totalCo2SaveableTonnesPerYear}<small> t/yr</small></div>
                <div className="sub">CO₂e if greener options are taken</div>
              </div>
              <div className="stat">
                <div className="label">Avg Green Score</div>
                <div className="value">{s.avgGreenScore}</div>
                <div className="sub">
                  {s.validation ? `${s.validation.accuracyPct}% classification match` : 'portfolio average'}
                </div>
              </div>
            </div>
            <div className="actions" style={{ marginTop: 18 }}>
              <button className="btn" onClick={() => { setData(null); setHeadline(null); }}>← New batch</button>
              <button className="btn" onClick={() => fileRef.current?.click()}>Upload another file</button>
              <input ref={fileRef} type="file" accept=".csv,.json" hidden onChange={onFile} />
            </div>
          </section>

          <TriageBoard claims={data.claims} onOpen={setActive} />
        </>
      )}

      {active && <ClaimDrawer claim={active} onClose={() => setActive(null)} />}

      <footer style={{ marginTop: 48, color: 'var(--muted)', fontSize: 12.5, textAlign: 'center' }}>
        GreenClaim · scoring engine is deterministic; AI writes only the prose. Emission factors are
        transparent prototype assumptions — production would use DEFRA factors, DVLA + EPC records, and live grid intensity.
      </footer>
    </div>
  );
}
