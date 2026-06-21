// Thin API client. Uses the Vite proxy in dev, so paths are relative.
const BASE = import.meta.env.VITE_API_BASE || '';

async function post(path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `Request failed (${res.status})`);
  return res.json();
}

export const api = {
  health: () => fetch(`${BASE}/api/health`).then((r) => r.json()),
  sample: () => fetch(`${BASE}/api/sample`).then((r) => r.json()),
  score: (payload) => post('/api/score', payload),
  explain: (claim) => post('/api/explain', claim),
  portfolioSummary: (summary) => post('/api/portfolio-summary', { summary }),
};
