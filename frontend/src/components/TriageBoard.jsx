import ScoreGauge from './ScoreGauge.jsx';

const LANES = [
  { tag: 'CRITICAL', label: 'Critical priority', swatch: 'var(--critical)' },
  { tag: 'HIGH', label: 'High priority', swatch: 'var(--high)' },
  { tag: 'MEDIUM', label: 'Medium priority', swatch: 'var(--medium)' },
  { tag: 'LOW', label: 'Low priority', swatch: 'var(--low)' },
];

function ClaimCard({ claim, onOpen }) {
  return (
    <button className={`claim-card t-${claim.triageTag.toLowerCase()}`} onClick={() => onOpen(claim)}>
      <ScoreGauge value={claim.greenScore} category={claim.category} />
      <div>
        <div className="cc-asset">{claim.assetType}</div>
        <div className="cc-meta">
          <span className="cc-id">{claim.claimId}</span> · {claim.location}
        </div>
      </div>
      <div className="cc-col">
        <div className="k">Category</div>
        <div className="v"><span className={`cat-chip cat-${claim.category}`}>{claim.category}</span></div>
      </div>
      <div className="cc-col">
        <div className="k">Settlement</div>
        <div className="v">{claim.settlementType}</div>
      </div>
      <div className="cc-col" style={{ textAlign: 'right' }}>
        <div className="k">CO₂e / yr saveable</div>
        <div className="v">{claim.co2SavedKgPerYear ? `${claim.co2SavedKgPerYear.toLocaleString()} kg` : '—'}</div>
      </div>
    </button>
  );
}

export default function TriageBoard({ claims, onOpen }) {
  return (
    <div>
      <div className="board-head">
        <h3>Carbon triage board</h3>
        <span className="count">{claims.length} claims · sorted by intervention priority</span>
      </div>
      {LANES.map((lane) => {
        const items = claims
          .filter((c) => c.triageTag === lane.tag)
          .sort((a, b) => b.priorityScore - a.priorityScore);
        if (!items.length) return null;
        return (
          <div className="lane" key={lane.tag}>
            <div className="lane-label" style={{ color: lane.swatch }}>
              <span className="swatch" style={{ background: lane.swatch }} />
              {lane.label} · {items.length}
            </div>
            {items.map((c) => <ClaimCard key={c.claimId} claim={c} onOpen={onOpen} />)}
          </div>
        );
      })}
    </div>
  );
}
