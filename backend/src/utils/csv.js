/**
 * Minimal CSV parser — no dependencies.
 * Handles quoted fields, embedded commas, and maps common header variants to
 * the canonical claim shape the engine expects.
 */

function parseLine(line) {
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i += 1; }
      else if (ch === '"') inQuotes = false;
      else cur += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ',') { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out.map((c) => c.trim());
}

const HEADER_MAP = {
  'claim id': 'claimId', 'claimid': 'claimId', 'id': 'claimId',
  'asset type': 'assetType', 'asset': 'assetType', 'assettype': 'assetType',
  'est. value (£)': 'estValue', 'est value': 'estValue', 'estimated value': 'estValue',
  'value': 'estValue', 'repair cost': 'estValue', 'estvalue': 'estValue', 'est. value': 'estValue',
  'settlement type': 'settlementType', 'settlement': 'settlementType', 'settlementtype': 'settlementType',
  'location': 'location', 'postcode': 'location',
  'carbon category': 'carbonCategory', 'carboncategory': 'carbonCategory',
};

function canonicalKey(header) {
  const h = header.toLowerCase().trim();
  return HEADER_MAP[h] || h;
}

function toNumber(v) {
  if (v == null) return 0;
  const n = Number(String(v).replace(/[£,\s]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

function parseCSV(text) {
  const lines = String(text).split(/\r?\n/).filter((l) => l.trim().length);
  if (!lines.length) return [];
  const headers = parseLine(lines[0]).map(canonicalKey);
  const rows = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cells = parseLine(lines[i]);
    const row = {};
    headers.forEach((h, idx) => { row[h] = cells[idx] ?? ''; });
    if (row.estValue !== undefined) row.estValue = toNumber(row.estValue);
    rows.push(row);
  }
  return rows;
}

/** Accepts a parsed JSON array OR a CSV string and returns canonical claims. */
function normaliseInput(payload) {
  if (Array.isArray(payload)) {
    return payload.map((r) => {
      const row = {};
      Object.keys(r).forEach((k) => { row[canonicalKey(k)] = r[k]; });
      if (row.estValue !== undefined) row.estValue = toNumber(row.estValue);
      return row;
    });
  }
  if (typeof payload === 'string') return parseCSV(payload);
  throw new Error('Unsupported input: provide a CSV string or a JSON array of claims.');
}

module.exports = { parseCSV, normaliseInput };
