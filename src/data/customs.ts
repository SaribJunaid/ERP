// Customs line items per shipment for the assessment workspace.
// ALL tax rates are ILLUSTRATIVE placeholders for demonstration and are NOT
// current Pakistan Customs Tariff rates. They are editable in the UI.

export interface Rates { cd: number; acd: number; rd: number; st: number; ast: number; it: number }

export interface CustomsItem {
  description: string;
  pct: string;
  pctAlt?: string;
  confidence: number;
  rationale: string;
  cartons: number;
  qty: string;
  weightKg: number;
  valueUsd: number;
  rates: Rates;
  examined: { cartons: number; weightKg: number; finding?: string };
}

const R = (cd: number, rd = 0, acd = 2): Rates => ({ cd, acd, rd, st: 18, ast: 3, it: 6 });

export const customsItems: Record<string, CustomsItem[]> = {
  "MHG-24101": [
    { description: "Plastic food storage containers (household)", pct: "3924.1000", confidence: 0.94, rationale: "Tableware & kitchenware of plastics, heading 39.24.", cartons: 520, qty: "62,400 pcs", weightKg: 7800, valueUsd: 19500, rates: R(20, 5), examined: { cartons: 520, weightKg: 7790 } },
    { description: "Plastic buckets & basins", pct: "3924.9000", confidence: 0.9, rationale: "Other household articles of plastics.", cartons: 300, qty: "18,000 pcs", weightKg: 4900, valueUsd: 9800, rates: R(20, 5), examined: { cartons: 300, weightKg: 4920 } },
    { description: "Stainless steel cutlery sets (24 pcs)", pct: "8215.2000", pctAlt: "8215.9900", confidence: 0.87, rationale: "Sets of assorted spoons/forks; set composition decides subheading.", cartons: 180, qty: "7,200 sets", weightKg: 2960, valueUsd: 11200, rates: R(20, 10), examined: { cartons: 196, weightKg: 3210, finding: "16 extra cartons found; some sets contain knives (possible subheading change)" } },
    { description: "Plastic clothes hangers", pct: "3926.9099", confidence: 0.83, rationale: "Other articles of plastics.", cartons: 240, qty: "96,000 pcs", weightKg: 2800, valueUsd: 7700, rates: R(20), examined: { cartons: 240, weightKg: 2810 } },
  ],
  "MHG-24103": [
    { description: "Woven fabric of synthetic filament yarn, dyed", pct: "5407.5200", confidence: 0.92, rationale: "≥85% textured polyester filaments, dyed.", cartons: 300, qty: "96,000 m", weightKg: 16400, valueUsd: 47600, rates: R(16, 0), examined: { cartons: 300, weightKg: 16380 } },
    { description: "Woven fabric of synthetic filament yarn, printed", pct: "5407.5400", confidence: 0.9, rationale: "Same, printed.", cartons: 112, qty: "34,000 m", weightKg: 5900, valueUsd: 17200, rates: R(16, 0), examined: { cartons: 112, weightKg: 5930 } },
  ],
  "MHG-24108": [
    { description: "Solar grid-tie inverters 6 kW", pct: "8504.4090", confidence: 0.89, rationale: "Static converters, other.", cartons: 420, qty: "420 units", weightKg: 9800, valueUsd: 98000, rates: R(0, 0, 0), examined: { cartons: 420, weightKg: 10340, finding: "Name-plate shows 10 kW models on 60 units — declared as 6 kW; valuation query raised" } },
    { description: "Aluminium PV mounting structures", pct: "7610.9000", confidence: 0.85, rationale: "Aluminium structures and parts.", cartons: 220, qty: "220 sets", weightKg: 9600, valueUsd: 28000, rates: R(20, 0), examined: { cartons: 220, weightKg: 9580 } },
  ],
  "MHG-24111": [
    { description: "PU synthetic leather 1.2mm", pct: "5903.2090", pctAlt: "3921.1390", confidence: 0.91, rationale: "Textile fabric coated with polyurethane.", cartons: 240, qty: "24,000 m", weightKg: 9480, valueUsd: 28320, rates: R(11), examined: { cartons: 240, weightKg: 9480 } },
    { description: "PVC coated fabric 0.9mm", pct: "5903.1090", confidence: 0.88, rationale: "Textile fabric coated with PVC.", cartons: 90, qty: "9,000 m", weightKg: 3290, valueUsd: 8280, rates: R(11), examined: { cartons: 90, weightKg: 3290 } },
    { description: "Latex football bladders", pct: "4016.9990", pctAlt: "9506.6200", confidence: 0.74, rationale: "Article of vulcanised rubber vs parts of balls — agent to confirm.", cartons: 150, qty: "30,000 pcs", weightKg: 2100, valueUsd: 8100, rates: R(20), examined: { cartons: 158, weightKg: 2100, finding: "Packing list shows 158 cartons" } },
    { description: "Polyester sewing thread", pct: "5401.1000", confidence: 0.95, rationale: "Sewing thread of synthetic filaments.", cartons: 120, qty: "4,800 cones", weightKg: 760, valueUsd: 6960, rates: R(11), examined: { cartons: 120, weightKg: 810 } },
    { description: "EVA foam sheets", pct: "3921.1900", confidence: 0.86, rationale: "Cellular plates/sheets of other plastics.", cartons: 82, qty: "2,000 sheets", weightKg: 570, valueUsd: 3040, rates: R(20), examined: { cartons: 82, weightKg: 570 } },
  ],
  "MHG-24112": [
    { description: "Plastic toys (assorted)", pct: "9503.0090", confidence: 0.93, rationale: "Other toys.", cartons: 760, qty: "45,600 pcs", weightKg: 5700, valueUsd: 22600, rates: R(20, 10), examined: { cartons: 760, weightKg: 5700 } },
    { description: "Party supplies & balloons", pct: "9505.9000", confidence: 0.84, rationale: "Festive articles, other.", cartons: 220, qty: "88,000 pcs", weightKg: 1950, valueUsd: 7200, rates: R(20, 5), examined: { cartons: 220, weightKg: 1950 } },
  ],
  "MHG-24115": [
    { description: "Split AC indoor units (CKD)", pct: "8415.9000", pctAlt: "8415.1010", confidence: 0.8, rationale: "Parts of air-conditioning machines when imported as CKD kits.", cartons: 150, qty: "150 units", weightKg: 5400, valueUsd: 41000, rates: R(10, 0), examined: { cartons: 150, weightKg: 5400 } },
    { description: "Outdoor units with rotary compressors (CKD)", pct: "8415.9000", confidence: 0.78, rationale: "Parts of air-conditioning machines.", cartons: 150, qty: "150 units", weightKg: 12400, valueUsd: 77500, rates: R(10, 0), examined: { cartons: 150, weightKg: 12400 } },
  ],
};
