/**
 * The 10 mock claims supplied in the hackathon brief.
 * `carbonCategory` is included ONLY so the engine can self-validate its
 * derivation — it is never used as a scoring input.
 */
const SAMPLE_CLAIMS = [
  { claimId: 'C001', assetType: 'Petrol Car (2.0L)', estValue: 12500, settlementType: 'Write-off', location: 'London, SE1', carbonCategory: 'HIGH' },
  { claimId: 'C002', assetType: 'Electric Vehicle', estValue: 18200, settlementType: 'Write-off', location: 'Manchester', carbonCategory: 'LOW' },
  { claimId: 'C003', assetType: 'Gas Boiler (24kW)', estValue: 3400, settlementType: 'Repair', location: 'Bristol', carbonCategory: 'HIGH' },
  { claimId: 'C004', assetType: 'Heat Pump', estValue: 5100, settlementType: 'Replace', location: 'Edinburgh', carbonCategory: 'LOW' },
  { claimId: 'C005', assetType: 'Commercial Property', estValue: 220000, settlementType: 'Rebuild', location: 'Leeds', carbonCategory: 'MEDIUM' },
  { claimId: 'C006', assetType: 'Diesel Van', estValue: 9800, settlementType: 'Repair', location: 'Birmingham', carbonCategory: 'HIGH' },
  { claimId: 'C007', assetType: 'Solar Panel Array', estValue: 14000, settlementType: 'Replace', location: 'Exeter', carbonCategory: 'LOW' },
  { claimId: 'C008', assetType: 'Oil-fired Boiler', estValue: 2900, settlementType: 'Repair', location: 'Cardiff', carbonCategory: 'HIGH' },
  { claimId: 'C009', assetType: 'Hybrid Car (1.5L)', estValue: 15600, settlementType: 'Write-off', location: 'Glasgow', carbonCategory: 'MEDIUM' },
  { claimId: 'C010', assetType: 'Office HVAC (gas)', estValue: 38000, settlementType: 'Repair', location: 'London, EC2', carbonCategory: 'HIGH' },
];

module.exports = { SAMPLE_CLAIMS };
