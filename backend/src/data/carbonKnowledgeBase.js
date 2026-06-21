/**
 * Carbon Knowledge Base
 * ---------------------------------------------------------------------------
 * The single source of truth for how GreenClaim understands assets.
 *
 * Each archetype carries:
 *   - match:        keywords used to derive the asset's identity from free text
 *   - category:     HIGH | MEDIUM | LOW carbon intensity (DERIVED, never read
 *                   from the claim file — the "Carbon Category" column in the
 *                   sample is for validation only)
 *   - baseScore:    Green Score seed within its category band
 *                   (HIGH 10-30, MEDIUM 40-65, LOW 70-100)
 *   - annualKgCO2e: illustrative operational emissions per year for this asset
 *   - alternative:  greener settlement archetype (null when already low-carbon)
 *
 * IMPORTANT: the emission figures below are transparent, configurable
 * ASSUMPTIONS for a prototype. In production they would be replaced by DEFRA /
 * UK BEIS conversion factors, DVLA vehicle records, EPC ratings, and live grid
 * carbon intensity. Keeping them in one file is deliberate — it is the "what
 * data makes this production-ready" answer made tangible.
 */

const CATEGORY_BANDS = {
  HIGH: { min: 10, max: 30 },
  MEDIUM: { min: 40, max: 65 },
  LOW: { min: 70, max: 100 },
};

/**
 * Settlement leverage — how much opportunity each settlement route gives a
 * handler to substitute a greener outcome. A write-off replaces the whole
 * asset (max leverage); a repair keeps the carbon-heavy asset in service.
 */
const SETTLEMENT_LEVERAGE = {
  'write-off': 1.0,
  rebuild: 0.9,
  replace: 0.7,
  repair: 0.4,
};

const ARCHETYPES = [
  // ---- HIGH carbon -------------------------------------------------------
  {
    id: 'oil_boiler',
    label: 'Oil-fired heating',
    match: ['oil-fired', 'oil fired', 'oil boiler'],
    category: 'HIGH',
    baseScore: 12,
    annualKgCO2e: 3100,
    alternative: {
      label: 'Air-source heat pump',
      annualKgCO2e: 650,
      note: 'Default oil-boiler claims to a heat-pump grant + accredited installer.',
    },
  },
  {
    id: 'gas_hvac',
    label: 'Gas commercial HVAC',
    match: ['hvac', 'air handling', 'rooftop unit'],
    requiresAny: ['gas'],
    category: 'HIGH',
    baseScore: 15,
    annualKgCO2e: 8000,
    alternative: {
      label: 'Electric heat-pump HVAC',
      annualKgCO2e: 2500,
      note: 'Specify an electrified heat-pump HVAC on replacement, paired with controls upgrade.',
    },
  },
  {
    id: 'diesel_vehicle',
    label: 'Diesel vehicle',
    match: ['diesel'],
    category: 'HIGH',
    baseScore: 16,
    annualKgCO2e: 2600,
    alternative: {
      label: 'Electric van / EV',
      annualKgCO2e: 450,
      note: 'Offer an e-van equivalent with a charge-point contribution on write-off.',
    },
  },
  {
    id: 'gas_boiler',
    label: 'Gas boiler',
    match: ['gas boiler', 'combi boiler', 'condensing boiler'],
    category: 'HIGH',
    baseScore: 18,
    annualKgCO2e: 2400,
    alternative: {
      label: 'Air-source heat pump',
      annualKgCO2e: 650,
      note: 'Default boiler replacements to a heat-pump recommendation with BUS grant signposting.',
    },
  },
  {
    id: 'petrol_car',
    label: 'Petrol car',
    match: ['petrol', 'gasoline'],
    category: 'HIGH',
    baseScore: 22,
    annualKgCO2e: 2200,
    alternative: {
      label: 'Electric vehicle',
      annualKgCO2e: 350,
      note: 'Convert write-off settlement into an EV voucher towards an equivalent model.',
    },
  },

  // ---- MEDIUM carbon -----------------------------------------------------
  {
    id: 'commercial_property',
    label: 'Commercial property',
    match: ['commercial property', 'office building', 'warehouse', 'retail unit'],
    category: 'MEDIUM',
    baseScore: 52,
    annualKgCO2e: 18000,
    alternative: {
      label: 'Green retrofit rebuild',
      annualKgCO2e: 9000,
      note: 'Rebuild to a BREEAM standard: fabric-first insulation, solar PV, LED, smart controls.',
    },
  },
  {
    id: 'hybrid_car',
    label: 'Hybrid car',
    match: ['hybrid'],
    category: 'MEDIUM',
    baseScore: 48,
    annualKgCO2e: 1300,
    alternative: {
      label: 'Full battery EV',
      annualKgCO2e: 350,
      note: 'On write-off, step the customer up from hybrid to a full EV equivalent.',
    },
  },

  // ---- LOW carbon (already green — no action) ----------------------------
  {
    id: 'solar_array',
    label: 'Solar panel array',
    match: ['solar', 'photovoltaic', 'pv array'],
    category: 'LOW',
    baseScore: 96,
    annualKgCO2e: 0,
    alternative: null,
  },
  {
    id: 'electric_vehicle',
    label: 'Electric vehicle',
    match: ['electric vehicle', 'electric car', ' ev', 'battery electric'],
    category: 'LOW',
    baseScore: 85,
    annualKgCO2e: 350,
    alternative: null,
  },
  {
    id: 'heat_pump',
    label: 'Heat pump',
    match: ['heat pump'],
    category: 'LOW',
    baseScore: 82,
    annualKgCO2e: 650,
    alternative: null,
  },
];

/**
 * Fallback used when no archetype matches. Treated as MEDIUM so it surfaces
 * for a manual sustainability review rather than being silently ignored.
 */
const UNKNOWN_ARCHETYPE = {
  id: 'unclassified',
  label: 'Unclassified asset',
  match: [],
  category: 'MEDIUM',
  baseScore: 50,
  annualKgCO2e: null,
  alternative: {
    label: 'Sustainability advisory review',
    annualKgCO2e: null,
    note: 'Route to a sustainability advisor — asset type could not be auto-classified.',
  },
};

module.exports = {
  CATEGORY_BANDS,
  SETTLEMENT_LEVERAGE,
  ARCHETYPES,
  UNKNOWN_ARCHETYPE,
};
