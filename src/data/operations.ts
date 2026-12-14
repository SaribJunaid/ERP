import type { ActivityItem, Task } from "@/lib/types";

export const tasks: Task[] = [
  { id: "T-301", title: "Attend examination for MSKU 7419082 at KICT", assignee: "Imran Qureshi", shipmentId: "MHG-24101", due: "2026-12-14T15:00:00+05:00", priority: "High", done: false },
  { id: "T-302", title: "Submit price evidence for valuation query (inverters)", assignee: "Imran Qureshi", shipmentId: "MHG-24108", due: "2026-12-14T17:00:00+05:00", priority: "High", done: false },
  { id: "T-303", title: "File GD for split AC CKD kits", assignee: "Waqar Ahmed", shipmentId: "MHG-24115", due: "2026-12-14T18:00:00+05:00", priority: "High", done: false },
  { id: "T-304", title: "Collect signed CI & PL from Sialkot Sports", assignee: "Faisal Memon", shipmentId: "MHG-24111", due: "2026-12-15T12:00:00+05:00", priority: "Medium", done: false },
  { id: "T-305", title: "Payment follow-up: Bilal Auto Parts (overdue)", assignee: "Sana Iqbal", due: "2026-12-15T13:00:00+05:00", priority: "Medium", done: false },
  { id: "T-306", title: "Arrange truck Karachi → Islamabad (sofa fabric)", assignee: "Waqar Ahmed", shipmentId: "MHG-24121", due: "2026-12-15T10:00:00+05:00", priority: "Medium", done: false },
  { id: "T-307", title: "Consolidate LCL cargo for Rehman & Quetta Hardware", assignee: "Li Wei", shipmentId: "MHG-24106", due: "2026-12-16T10:00:00+05:00", priority: "Low", done: false },
  { id: "T-308", title: "Prepare DG declaration for LiFePO4 batteries", assignee: "Faisal Memon", shipmentId: "MHG-24117", due: "2026-12-18T12:00:00+05:00", priority: "Medium", done: false },
  { id: "T-309", title: "Reconcile December duty payments (PSW)", assignee: "Sana Iqbal", due: "2026-12-13T17:00:00+05:00", priority: "Low", done: true },
];

export const activities: ActivityItem[] = [
  { id: "A-1", time: "2026-12-14T11:16:00+05:00", text: "AI answered Al-Madina Traders: container arrival (MSKU 7419082)", kind: "whatsapp", shipmentId: "MHG-24101" },
  { id: "A-2", time: "2026-12-14T10:42:00+05:00", text: "Examination slot confirmed for MHG-24101 at KICT, 3:00 PM", kind: "customs", shipmentId: "MHG-24101" },
  { id: "A-3", time: "2026-12-14T09:55:00+05:00", text: "Payment received from Noor Textiles — Meezan Bank", kind: "finance" },
  { id: "A-4", time: "2026-12-14T09:20:00+05:00", text: "MHG-24102 vessel CMA CGM Indus position updated: Arabian Sea", kind: "shipment", shipmentId: "MHG-24102" },
  { id: "A-5", time: "2026-12-13T18:05:00+05:00", text: "MSC Rhiannon discharged MEDU 4471182 at QICT", kind: "shipment", shipmentId: "MHG-24115" },
  { id: "A-6", time: "2026-12-13T16:40:00+05:00", text: "AI flagged 2 discrepancies in CI vs packing list (MHG-24111)", kind: "document", shipmentId: "MHG-24111" },
  { id: "A-7", time: "2026-12-13T14:10:00+05:00", text: "Valuation query raised on GD PQAE-HC-091207 (inverters)", kind: "customs", shipmentId: "MHG-24108" },
  { id: "A-8", time: "2026-12-13T11:00:00+05:00", text: "1,105 cartons loaded — MHG-24105 now in transit", kind: "shipment", shipmentId: "MHG-24105" },
];
