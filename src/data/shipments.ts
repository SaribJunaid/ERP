import type { CustomsStage, Port, Shipment, ShipmentEvent } from "@/lib/types";
import { STAGES } from "@/lib/types";
import { addDays, TODAY } from "@/lib/format";

type Row = [
  id: string, customerId: string, commodity: string, originCity: string, pol: string, pod: Port,
  container: string, type: Shipment["containerType"], line: string, vessel: string, voyage: string,
  departure: string, eta: string, stage: number, cartons: number, weightKg: number, cbm: number,
  valueUsd: number, location: string,
];

const KICT: Port = "Karachi Port (KICT)";
const SAPT: Port = "Karachi Port (SAPT)";
const PICT: Port = "Karachi Port (PICT)";
const QICT: Port = "Port Qasim (QICT)";

const rows: Row[] = [
  ["MHG-24101", "C-1001", "Household plasticware & kitchen goods", "Yiwu, Zhejiang", "Ningbo", KICT, "MSKU 7419082", "40HC", "Maersk", "Maersk Kensington", "451W", "2026-11-12", "2026-12-06", 5, 1240, 18460, 67.5, 48200, "KICT Yard · Block C-14"],
  ["MHG-24102", "C-1002", "Mobile accessories (chargers, cables, power banks)", "Shenzhen, Guangdong", "Shenzhen (Yantian)", KICT, "CMAU 5521873", "40HC", "CMA CGM", "CMA CGM Indus", "0XK3W", "2026-11-28", "2026-12-17", 3, 860, 9840, 58, 92500, "Arabian Sea · approx. 3 days to Karachi"],
  ["MHG-24103", "C-1003", "Polyester filament fabric (rolls)", "Shaoxing, Zhejiang", "Ningbo", QICT, "EGLV 4410276", "40HC", "Evergreen", "Ever Lyric", "1092-031W", "2026-11-20", "2026-12-10", 5, 412, 22300, 61, 64800, "QICT Terminal · Examination Bay 3"],
  ["MHG-24104", "C-1004", "Automotive brake pads & oil filters", "Guangzhou, Guangdong", "Guangzhou (Nansha)", SAPT, "OOLU 8812450", "20GP", "OOCL", "OOCL Karachi", "088W", "2026-11-30", "2026-12-24", 3, 538, 14880, 27.4, 31600, "Port Klang · awaiting transshipment vessel"],
  ["MHG-24105", "C-1005", "Blenders, kettles & air fryers", "Foshan, Guangdong", "Guangzhou (Nansha)", KICT, "CSNU 6203917", "40HC", "COSCO", "COSCO Pride", "127W", "2026-12-03", "2026-12-23", 3, 1105, 12650, 68, 71300, "Strait of Malacca"],
  ["MHG-24106", "C-1006", "Garment accessories (zippers, buttons, labels)", "Yiwu, Zhejiang", "Ningbo", KICT, "TGHU 3398210 (LCL consol)", "LCL", "MSC", "MSC Valeria", "648W", "2026-12-19", "2027-01-08", 1, 186, 3120, 14.2, 11400, "MH Yiwu Consolidation Warehouse"],
  ["MHG-24107", "C-1007", "Cosmetics & personal care products", "Guangzhou, Guangdong", "Guangzhou (Nansha)", KICT, "Pending allocation (LCL)", "LCL", "COSCO", "COSCO Shipping Gemini", "041W", "2026-12-21", "2027-01-10", 1, 240, 2860, 9.6, 18900, "MH Guangzhou Baiyun Warehouse"],
  ["MHG-24108", "C-1008", "Solar inverters & mounting structures", "Ningbo, Zhejiang", "Ningbo", QICT, "MEDU 9081734", "40HC", "MSC", "MSC Aurora", "452W", "2026-11-08", "2026-11-30", 5, 640, 19400, 66, 126000, "QICT · Held for 100% examination"],
  ["MHG-24109", "C-1009", "Office chairs & furniture fittings", "Foshan, Guangdong", "Guangzhou (Nansha)", KICT, "TCNU 7712093", "40HC", "Hapag-Lloyd", "Bremen Express", "052W", "2026-12-08", "2026-12-28", 2, 318, 8740, 71, 38900, "Departed Nansha"],
  ["MHG-24110", "C-1010", "Door locks, hinges & hand tools", "Yiwu, Zhejiang", "Ningbo", KICT, "Pending allocation (LCL)", "LCL", "Maersk", "Maersk Kowloon", "502W", "2026-12-17", "2027-01-06", 1, 214, 5870, 11.8, 16200, "MH Yiwu Consolidation Warehouse"],
  ["MHG-24111", "C-1011", "PU synthetic leather & sports materials", "Wenzhou, Zhejiang", "Ningbo", QICT, "ONEU 2290431", "40HC", "ONE", "ONE Harmony", "031W", "2026-11-22", "2026-12-12", 4, 690, 16200, 63, 54700, "QICT · discharged, awaiting GD filing"],
  ["MHG-24112", "C-1012", "Toys & gift items", "Shantou, Guangdong", "Shenzhen (Yantian)", PICT, "OOLU 6630184", "40HC", "OOCL", "OOCL Lahore", "091W", "2026-11-18", "2026-12-09", 5, 980, 7650, 66.2, 29800, "PICT Yard · Block A-07"],
  ["MHG-24113", "C-1002", "LED panel lights & smart bulbs", "Zhongshan, Guangdong", "Guangzhou (Nansha)", KICT, "Booking MAEU 26-118342", "40HC", "Maersk", "Maersk Kalmar", "603W", "2026-12-26", "2027-01-15", 0, 920, 8900, 64, 58400, "Supplier factory, Zhongshan"],
  ["MHG-24114", "C-1001", "Melamine dinner sets", "Yiwu, Zhejiang", "Ningbo", KICT, "MSKU 6620913", "40HC", "Maersk", "Maersk Kinloss", "449W", "2026-11-25", "2026-12-16", 3, 1460, 15900, 69, 36800, "Departed Colombo transshipment · 2 days to Karachi"],
  ["MHG-24115", "C-1005", "Split AC units (CKD kits)", "Ningbo, Zhejiang", "Ningbo", QICT, "MEDU 4471182", "40HC", "MSC", "MSC Rhiannon", "449W", "2026-11-21", "2026-12-13", 4, 300, 17800, 67, 118500, "QICT · discharged 13 Dec"],
  ["MHG-24116", "C-1003", "Viscose spun yarn", "Shanghai", "Shanghai", QICT, "CSNU 7745021", "40HC", "COSCO", "COSCO Shanghai", "212W", "2026-12-08", "2026-12-29", 2, 520, 21400, 58, 47200, "Departed Shanghai Yangshan"],
  ["MHG-24117", "C-1008", "Lithium (LiFePO4) batteries – DG Class 9", "Shanghai", "Shanghai", QICT, "Booking COSU 26-90812", "20GP", "COSCO", "COSCO Taicang", "118W", "2026-12-24", "2027-01-14", 0, 360, 15200, 24, 88600, "DG documentation in progress"],
  ["MHG-24118", "C-1004", "Engine oil filters & spark plugs", "Guangzhou, Guangdong", "Guangzhou (Nansha)", SAPT, "Pending allocation (LCL)", "LCL", "OOCL", "OOCL Karachi", "092W", "2026-12-20", "2027-01-11", 1, 156, 2940, 7.8, 12800, "MH Guangzhou Baiyun Warehouse"],
  ["MHG-24119", "C-1012", "Plastic toys & party supplies", "Shantou, Guangdong", "Shenzhen (Yantian)", KICT, "OOLU 5520871", "40HC", "OOCL", "OOCL Lahore", "087W", "2026-10-20", "2026-11-10", 7, 1020, 7900, 67, 27400, "Delivered to Boulton Market warehouse"],
  ["MHG-24120", "C-1006", "Cotton-blend knitted fabric", "Shaoxing, Zhejiang", "Ningbo", KICT, "MSKU 5510298", "20GP", "Maersk", "Maersk Kensington", "447W", "2026-10-15", "2026-11-05", 7, 210, 11300, 28, 21900, "Delivered to Korangi factory"],
  ["MHG-24121", "C-1009", "Sofa fabric & PU foam", "Foshan, Guangdong", "Guangzhou (Nansha)", KICT, "TCNU 4401827", "40HC", "Hapag-Lloyd", "Bremen Express", "048W", "2026-11-10", "2026-12-02", 6, 260, 6900, 70, 24300, "Released · awaiting truck to Islamabad"],
  ["MHG-24122", "C-1007", "Skin care & hair care products", "Guangzhou, Guangdong", "Guangzhou (Nansha)", KICT, "CMAU 3320914 (LCL consol)", "LCL", "CMA CGM", "CMA CGM Indus", "0XK1W", "2026-10-28", "2026-11-17", 7, 198, 2410, 8.2, 15200, "Delivered to Shah Alam Market, Lahore"],
  ["MHG-24123", "C-1010", "Padlocks & sanitary fittings", "Yiwu, Zhejiang", "Ningbo", KICT, "TGHU 2201764 (LCL consol)", "LCL", "MSC", "MSC Valeria", "644W", "2026-10-22", "2026-11-12", 7, 176, 4980, 9.9, 13900, "Delivered to Liaquat Bazar, Quetta"],
  ["MHG-24124", "C-1002", "Smart watches & wireless earbuds", "Shenzhen, Guangdong", "Shanghai", KICT, "EGLV 1129087", "20GP", "Evergreen", "Ever Lucid", "0871-018W", "2026-12-04", "2026-12-26", 3, 410, 3650, 26, 142000, "East China Sea"],
];

const delays: Record<string, { days: number; reason: string }> = {
  "MHG-24104": { days: 4, reason: "Missed connecting vessel at Port Klang transshipment" },
  "MHG-24108": { days: 6, reason: "Selected for 100% physical examination; valuation query on inverter declared value" },
  "MHG-24124": { days: 3, reason: "Rolled over at Shanghai due to vessel overbooking" },
};

const customsInfo: Record<string, Partial<Shipment["customs"]>> = {
  "MHG-24101": { stage: "Examination", igmNo: "KICT-1187/2026", indexNo: "142", gdNo: "KAPE-HC-118742-07122026", note: "Examination scheduled 14 Dec, 3:00 PM" },
  "MHG-24103": { stage: "Assessment", igmNo: "QICT-0942/2026", indexNo: "88", gdNo: "PQAE-HC-094418-11122026", note: "Assessment officer reviewing PCT 5407.5200" },
  "MHG-24108": { stage: "Examination", igmNo: "QICT-0911/2026", indexNo: "51", gdNo: "PQAE-HC-091207-01122026", note: "Valuation query raised; 100% examination ordered" },
  "MHG-24111": { stage: "IGM Filed", igmNo: "QICT-0957/2026", indexNo: "23", note: "Awaiting GD filing — documents under review" },
  "MHG-24112": { stage: "GD Filed", igmNo: "PICT-0733/2026", indexNo: "117", gdNo: "KAPW-HC-073391-10122026", note: "GD submitted, awaiting assessment" },
  "MHG-24115": { stage: "IGM Filed", igmNo: "QICT-0961/2026", indexNo: "64", note: "Discharged 13 Dec — GD to be filed today" },
  "MHG-24121": { stage: "Released", igmNo: "KICT-1166/2026", indexNo: "77", gdNo: "KAPE-HC-116612-03122026", note: "Out-of-charge issued 08 Dec" },
};

const warehouseFor = (city: string) =>
  city.startsWith("Yiwu") || city.startsWith("Shaoxing") || city.startsWith("Wenzhou") || city.startsWith("Ningbo") || city === "Shanghai"
    ? "MH Yiwu Consolidation Warehouse"
    : "MH Guangzhou Baiyun Warehouse";

export const shipments: Shipment[] = rows.map((r) => {
  const [id, customerId, commodity, originCity, pol, pod, container, containerType, shippingLine, vessel, voyage, departure, eta, stageIndex, cartons, weightKg, cbm, valueUsd, location] = r;
  const delay = delays[id];
  const c = customsInfo[id] ?? {};
  const defaultCustoms: CustomsStage = stageIndex >= 6 ? "Released" : stageIndex === 5 ? "GD Filed" : "Not started";
  return {
    id, customerId, commodity, originCity, warehouse: warehouseFor(originCity), pol, pod, container, containerType,
    shippingLine, vessel, voyage,
    blNo: `${shippingLine.replace(/[^A-Z]/g, "").slice(0, 4) || "MHBL"}${id.slice(4)}${String(cartons).slice(0, 3)}`,
    departure: new Date(`${departure}T09:00:00+05:00`).toISOString(),
    eta: new Date(`${eta}T06:00:00+05:00`).toISOString(),
    originalEta: addDays(new Date(`${eta}T06:00:00+05:00`).toISOString(), -(delay?.days ?? 0)),
    stageIndex, cartons, weightKg, netWeightKg: Math.round(weightKg * 0.92), cbm, valueUsd,
    delayDays: delay?.days ?? 0, delayReason: delay?.reason, location,
    customs: {
      stage: c.stage ?? defaultCustoms,
      igmNo: c.igmNo, indexNo: c.indexNo, gdNo: c.gdNo, note: c.note,
      collectorate: pod.startsWith("Port Qasim") ? "Collectorate of Customs Appraisement, Port Qasim" : "Collectorate of Customs Appraisement (East/West), Karachi",
    },
  };
});

/** Derive the lifecycle timeline for a shipment from its dates and current stage. */
export function buildTimeline(s: Shipment): ShipmentEvent[] {
  const dates = [
    addDays(s.departure, -12),
    addDays(s.departure, -6),
    s.departure,
    addDays(s.departure, 4),
    s.eta,
    addDays(s.eta, 1),
    addDays(s.eta, 5),
    addDays(s.eta, 7),
  ];
  const port = s.pod;
  const locations = [
    `${s.originCity} — supplier`,
    s.warehouse,
    `Port of ${s.pol}`,
    s.stageIndex === 3 ? s.location : "At sea",
    port,
    s.customs.collectorate,
    port,
    "Customer warehouse",
  ];
  const notes = [
    `Booking confirmed with ${s.shippingLine}. Supplier pickup arranged.`,
    `${s.cartons.toLocaleString()} cartons received & inspected; ${s.weightKg.toLocaleString()} kg, ${s.cbm} CBM.`,
    `Loaded on ${s.vessel} V.${s.voyage}. B/L ${s.blNo} issued.`,
    s.delayReason ? `Delay: ${s.delayReason}.` : "Vessel sailing as per schedule.",
    `Container ${s.container} discharged. IGM ${s.customs.igmNo ?? "pending"}.`,
    s.customs.note ?? "GD filing, assessment and examination.",
    "Out-of-charge issued; container released by terminal.",
    "Cargo delivered and POD signed.",
  ];
  // Future milestones can never be expected in the past (e.g. delayed shipments).
  const floor = TODAY.toISOString();
  return STAGES.map((stage, i) => {
    let date = dates[i];
    if (i > s.stageIndex && new Date(date) < TODAY) date = addDays(floor, (i - s.stageIndex) * 2);
    return { stage, date, location: locations[i], note: notes[i], done: i <= s.stageIndex };
  });
}
