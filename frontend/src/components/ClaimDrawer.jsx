import { useEffect, useState } from 'react';
import { api } from '../api.js';

const CAT_COLOR = { HIGH: 'var(--high)', MEDIUM: 'var(--medium)', LOW: 'var(--low)' };

function CopyButton({ text }) {
  const [done, setDone] = useState(false);
  return (
    <button
      className="copy-btn"
      onClick={() => { navigator.clipboard?.writeText(text); setDone(true); setTimeout(() => setDone(false), 1500); }}
    >
      {done ? 'Copied' : 'Copy'}
    </button>
  );
}

export default function ClaimDrawer({ claim, onClose }) {
  const [ai, setAi] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true); setAi(null);
    api.explain(claim)
      .then((r) => { if (alive) setAi(r); })
      .catch(() => { if (alive) setAi({ rationale: 'Explanation unavailable.', customerNudge: '', source: 'error' }); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [claim]);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const a = claim.alternative;
  const maxWeight = Math.max(...claim.factors.map((f) => f.weight), 1);

  return (
    <>
      <div className="scrim" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-label={`Claim ${claim.claimId}`}>
        <div className="drawer-head">
          <div className="row">
            <div>
              <div className="id">{claim.claimId} · £{claim.estValue.toLocaleString()} · {claim.settlementType}</div>
              <h3>{claim.assetType}</h3>
              <div className="loc">{claim.location}</div>
            </div>
            <button className="x" onClick={onClose} aria-label="Close">×</button>
          </div>
        </div>

        <div className="drawer-body">
          <div className="scorecard">
            <div className="box">
              <div className="k">Green Score</div>
              <div className="bigscore" style={{ color: CAT_COLOR[claim.category] }}>{claim.greenScore}</div>
              <span className={`tagpill cat-${claim.category}`} style={{ background: 'transparent', color: CAT_COLOR[claim.category] }}>
                {claim.category} CARBON
              </span>
            </div>
            <div className="box">
              <div className="k">Action priority</div>
              <div className="bigscore">{claim.priorityScore}</div>
              <span className={`tagpill tag-${claim.triageTag}`}>{claim.triageTag}</span>
            </div>
          </div>

          {/* Explainable AI — deterministic top-3 drivers */}
          <div className="section-title">Why this score · top 3 factors</div>
          {claim.factors.map((f) => (
            <div className="factor" key={f.factor}>
              <div className="top"><b>{f.factor}</b><span>{f.weight} pts</span></div>
              <div className="detail">{f.detail}</div>
              <div className="bar"><i style={{ width: `${(f.weight / maxWeight) * 100}%` }} /></div>
            </div>
          ))}

          {/* Greener settlement alternative */}
          {a ? (
            <>
              <div className="section-title">Greener settlement option</div>
              <div className="alt-card">
                <div className="from-to">
                  {a.fromAsset} <span className="arrow">→</span> {a.label}
                </div>
                <p className="note">{a.note}</p>
                {claim.co2SavedKgPerYear != null && (
                  <div className="saving">
                    ~{claim.co2SavedKgPerYear.toLocaleString()} kg
                    <small>CO₂e avoided / year</small>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="section-title">Settlement guidance</div>
              <div className="already-green">
                Already a low-carbon asset (Green Score {claim.greenScore}). No greener substitution needed — settle as standard.
              </div>
            </>
          )}

          {/* AI narrative + customer nudge */}
          <div className="section-title">
            Handler rationale
            <span style={{ fontSize: 10, color: 'var(--muted)', fontWeight: 500, letterSpacing: '.04em' }}>
              {ai?.source && ai.source !== 'template' ? `AI · ${ai.source}` : 'auto'}
            </span>
          </div>
          <div className="ai-block">
            {loading ? <span className="skel">Generating rationale…</span> : ai?.rationale}
          </div>

          {a && (ai?.customerNudge || loading) && (
            <>
              <div className="section-title">Suggested customer message</div>
              <div className="ai-block nudge">
                <div className="who">
                  <span>Ready to send</span>
                  {ai?.customerNudge && <CopyButton text={ai.customerNudge} />}
                </div>
                {loading ? <span className="skel">Drafting…</span> : ai.customerNudge}
              </div>
            </>
          )}
        </div>
      </aside>
    </>
  );
}
