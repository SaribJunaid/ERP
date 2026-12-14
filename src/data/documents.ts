// Sample document set for the Document Intelligence demo (linked to MHG-24111).
// Values are mock; HS/PCT codes are suggestions that must be verified by a licensed agent.

export interface DocLine {
  no: number;
  description: string;
  hs: string;
  hsAlt?: string;
  hsConfidence: number;
  qty: number;
  unit: string;
  packages: number;
  pkgType: string;
  grossKg: number;
  netKg: number;
  unitPrice: number;
  amount: number;
}

export interface DocHeader {
  docType: "Commercial Invoice" | "Packing List";
  fileName: string;
  number: string;
  date: string;
  supplier: string;
  consignee: string;
  incoterm: string;
  currency: string;
  portOfLoading: string;
  portOfDischarge: string;
}

export const sampleInvoice: { header: DocHeader; lines: DocLine[] } = {
  header: {
    docType: "Commercial Invoice", fileName: "CI_WZHD-2026-1182.pdf", number: "WZHD-2026-1182", date: "18 Nov 2026",
    supplier: "Wenzhou Hongda Synthetic Leather Co., Ltd.", consignee: "Sialkot Sports Industries, Sialkot", incoterm: "FOB Ningbo", currency: "USD",
    portOfLoading: "Ningbo, China", portOfDischarge: "Port Qasim, Karachi",
  },
  lines: [
    { no: 1, description: "PU synthetic leather 1.2mm, assorted colours", hs: "5903.2090", hsAlt: "3921.1390", hsConfidence: 0.91, qty: 24000, unit: "MTR", packages: 240, pkgType: "rolls", grossKg: 9480, netKg: 9120, unitPrice: 1.18, amount: 28320 },
    { no: 2, description: "PVC coated fabric 0.9mm for footballs", hs: "5903.1090", hsAlt: "3921.9090", hsConfidence: 0.88, qty: 9000, unit: "MTR", packages: 90, pkgType: "rolls", grossKg: 3290, netKg: 3150, unitPrice: 0.92, amount: 8280 },
    { no: 3, description: "Latex football bladders, size 5", hs: "4016.9990", hsAlt: "9506.6200", hsConfidence: 0.74, qty: 30000, unit: "PCS", packages: 150, pkgType: "ctns", grossKg: 2100, netKg: 1950, unitPrice: 0.27, amount: 8100 },
    { no: 4, description: "Polyester sewing thread 210D/3", hs: "5401.1000", hsConfidence: 0.95, qty: 4800, unit: "CONES", packages: 120, pkgType: "ctns", grossKg: 760, netKg: 720, unitPrice: 1.45, amount: 6960 },
    { no: 5, description: "EVA foam sheets 3mm", hs: "3921.1900", hsConfidence: 0.86, qty: 2000, unit: "SHEETS", packages: 82, pkgType: "ctns", grossKg: 570, netKg: 520, unitPrice: 1.52, amount: 3040 },
  ],
};

export const samplePackingList: { header: DocHeader; lines: DocLine[] } = {
  header: { ...sampleInvoice.header, docType: "Packing List", fileName: "PL_WZHD-2026-1182.pdf" },
  lines: sampleInvoice.lines.map((l) => {
    if (l.no === 3) return { ...l, packages: 158 };
    if (l.no === 4) return { ...l, grossKg: 810 };
    if (l.no === 5) return { ...l, description: "EVA foam sheets 5mm" };
    return { ...l };
  }),
};

export interface Finding {
  id: string;
  severity: "high" | "medium" | "low";
  line?: number;
  field: string;
  invoice: string;
  packingList: string;
  title: string;
  explanation: string;
  action: string;
}

export const findings: Finding[] = [
  {
    id: "F1", severity: "high", line: 3, field: "Packages", invoice: "150 ctns", packingList: "158 ctns",
    title: "Carton count mismatch on football bladders",
    explanation: "Packing list shows 8 more cartons than the commercial invoice for line 3. Total packages on the packing list (690) match the B/L, so the invoice is likely understated. Customs examination would flag excess packages.",
    action: "Request a corrected commercial invoice from the supplier before GD filing.",
  },
  {
    id: "F2", severity: "medium", line: 4, field: "Gross weight", invoice: "760 kg", packingList: "810 kg",
    title: "Gross weight variance on sewing thread (+6.6%)",
    explanation: "A 50 kg difference exceeds the typical 2–3% tolerance used internally. Net weight is consistent (720 kg), so the variance is probably packaging weight.",
    action: "Confirm carton tare weight with the warehouse; declare the weighed figure.",
  },
  {
    id: "F3", severity: "medium", line: 5, field: "Description", invoice: "EVA foam sheets 3mm", packingList: "EVA foam sheets 5mm",
    title: "Specification mismatch on EVA foam sheets",
    explanation: "Thickness differs between documents. Thickness affects unit value and may draw a valuation query. Classification is unaffected.",
    action: "Verify physical spec with China warehouse photos (Li Wei) and align both documents.",
  },
  {
    id: "F4", severity: "low", line: 3, field: "HS/PCT", invoice: "4016.9990", packingList: "—",
    title: "Lower confidence classification for bladders",
    explanation: "Inflatable bladders can be classified as articles of rubber (40.16) or as parts of sports balls (95.06). Model confidence is 74%.",
    action: "Clearing agent to confirm heading against the current PCT and any applicable ruling.",
  },
];

export const extractionSteps = [
  "Reading document & OCR",
  "Detecting tables and layout",
  "Extracting header fields & line items",
  "Suggesting HS / PCT codes",
  "Cross-checking invoice vs packing list",
];
