/**
 * Management AI assistant (simulated). Deterministic query planner over the
 * in-memory ERP state — every figure is computed from mock database records.
 */
import type { State } from "@/lib/store";
import { customerBalance, shipmentPnl } from "@/lib/store";
import { STAGES } from "@/lib/types";
import { customers } from "@/data/customers";
import { fmtDate, pkr, TODAY, daysBetween } from "@/lib/format";
import { agencyRevenue, isPassThroughExpense } from "@/data/finance";

export interface AssistantAnswer {
  text: string;
  stats?: { label: string; value: string }[];
  table?: { columns: string[]; rows: string[][]; hrefs?: (string | undefined)[] };
  sources: string[];
  followUps?: string[];
}

export const SUGGESTED_QUESTIONS = [
  "Show shipments awaiting clearance",
  "Which customers have outstanding payments?",
  "Which shipments have been delayed?",
  "Show this month's operational performance",
  "What cargo is at our China warehouses?",
  "Most profitable shipments",
];

const cname = (id: string) => customers.find((c) => c.id === id)?.company ?? id;

export function answer(q: string, state: State): AssistantAnswer {
  const t = q.toLowerCase();
  const S = state.shipments;

  const idMatch = q.match(/MHG-?(\d{5})/i);
  if (idMatch) {
    const s = S.find((x) => x.id === `MHG-${idMatch[1]}`);
    if (s) {
      const p = shipmentPnl(state, s.id);
      return {
        text: `**${s.id}** for ${cname(s.customerId)} — ${s.commodity}. Currently **${STAGES[s.stageIndex]}** (${s.location}).${s.delayDays ? ` Delayed ${s.delayDays} days: ${s.delayReason}.` : ""}`,
        stats: [
          { label: "Container", value: s.container },
          { label: "ETA", value: fmtDate(s.eta) },
          { label: "Customs", value: s.customs.stage },
          { label: "Margin to date", value: pkr(p.profit, { compact: true }) },
        ],
        sources: [`shipments WHERE id='${s.id}'`, `invoices/expenses WHERE shipment_id='${s.id}'`],
        followUps: ["Which shipments have been delayed?"],
      };
    }
  }

  if (/(awaiting|pending|under)?.*(clearance|customs|gd|examination)/.test(t)) {
    const list = S.filter((s) => s.stageIndex === 4 || s.stageIndex === 5).sort((a, b) => a.eta.localeCompare(b.eta));
    return {
      text: `**${list.length} shipments** are at port awaiting or under customs clearance. ${list.filter((s) => s.customs.stage === "Examination").length} are in examination and ${list.filter((s) => s.delayDays).length} carry an active exception.`,
      table: {
        columns: ["Shipment", "Customer", "Port", "Customs stage", "Days at port"],
        rows: list.map((s) => [s.id, cname(s.customerId), s.pod, s.customs.stage, String(Math.max(0, daysBetween(s.eta, TODAY)))]),
        hrefs: list.map((s) => `/shipments/${s.id}`),
      },
      sources: ["shipments WHERE status IN ('Arrived','Customs Clearance')", "customs_declarations JOIN shipments"],
      followUps: ["Which shipments have been delayed?", "Show this month's operational performance"],
    };
  }

  if (/(outstanding|receivable|owe|dues|unpaid|balance|payment)/.test(t)) {
    const rows = customers
      .map((c) => {
        const open = state.invoices.filter((i) => i.customerId === c.id && i.amount > i.paid);
        const overdue = open.filter((i) => new Date(i.due) < TODAY).reduce((a, i) => a + i.amount - i.paid, 0);
        return { c, bal: customerBalance(state, c.id), count: open.length, overdue };
      })
      .filter((r) => r.bal > 0)
      .sort((a, b) => b.bal - a.bal);
    const total = rows.reduce((a, r) => a + r.bal, 0);
    const overdue = rows.reduce((a, r) => a + r.overdue, 0);
    return {
      text: `**${rows.length} customers** have outstanding balances totalling **${pkr(total)}**, of which ${pkr(overdue)} is overdue. ${rows[0] ? `${rows[0].c.company} has the largest exposure.` : ""}`,
      stats: [
        { label: "Total receivable", value: pkr(total, { compact: true }) },
        { label: "Overdue", value: pkr(overdue, { compact: true }) },
        { label: "Customers", value: String(rows.length) },
      ],
      table: {
        columns: ["Customer", "City", "Open invoices", "Outstanding", "Overdue"],
        rows: rows.map((r) => [r.c.company, r.c.city, String(r.count), pkr(r.bal), r.overdue ? pkr(r.overdue) : "—"]),
        hrefs: rows.map((r) => `/accounts?customer=${r.c.id}`),
      },
      sources: ["invoices WHERE amount - paid > 0 GROUP BY customer_id", "due_date < CURRENT_DATE → overdue"],
      followUps: ["Show this month's operational performance"],
    };
  }

  if (/(delay|late|behind|exception|stuck)/.test(t)) {
    const list = S.filter((s) => s.delayDays > 0 && s.stageIndex < 7);
    return {
      text: `**${list.length} shipments** are currently delayed, adding ${list.reduce((a, s) => a + s.delayDays, 0)} days in total versus original ETA.`,
      table: {
        columns: ["Shipment", "Customer", "Status", "Delay", "Reason"],
        rows: list.map((s) => [s.id, cname(s.customerId), STAGES[s.stageIndex], `${s.delayDays} days`, s.delayReason ?? ""]),
        hrefs: list.map((s) => `/shipments/${s.id}`),
      },
      sources: ["shipments WHERE eta > original_eta AND status <> 'Delivered'"],
      followUps: ["Show shipments awaiting clearance"],
    };
  }

  if (/(china|warehouse|yiwu|guangzhou)/.test(t)) {
    const list = S.filter((s) => s.stageIndex === 1);
    return {
      text: `**${list.length} consignments** are at MH China warehouses: ${list.reduce((a, s) => a + s.cartons, 0).toLocaleString()} cartons, ${list.reduce((a, s) => a + s.cbm, 0).toFixed(1)} CBM awaiting loading.`,
      table: {
        columns: ["Shipment", "Customer", "Warehouse", "Cartons", "CBM", "Planned sailing"],
        rows: list.map((s) => [s.id, cname(s.customerId), s.warehouse.replace("MH ", ""), String(s.cartons), String(s.cbm), fmtDate(s.departure)]),
        hrefs: list.map((s) => `/shipments/${s.id}`),
      },
      sources: ["shipments WHERE status = 'At China Warehouse'"],
    };
  }

  if (/(transit|at sea|vessel|on water|sailing)/.test(t)) {
    const list = S.filter((s) => s.stageIndex === 2 || s.stageIndex === 3);
    return {
      text: `**${list.length} containers** are on the water.`,
      table: {
        columns: ["Shipment", "Vessel", "Position", "ETA"],
        rows: list.map((s) => [s.id, `${s.vessel} ${s.voyage}`, s.location, fmtDate(s.eta)]),
        hrefs: list.map((s) => `/shipments/${s.id}`),
      },
      sources: ["shipments WHERE status IN ('Departed','In Transit')"],
    };
  }

  if (/(profit|margin|p&l|pnl|profitable)/.test(t)) {
    const rows = S.map((s) => ({ s, ...shipmentPnl(state, s.id) })).filter((r) => r.revenue > 0).sort((a, b) => b.profit - a.profit);
    return {
      text: `Top shipment by margin is **${rows[0]?.s.id}** (${cname(rows[0]?.s.customerId)}) at ${pkr(rows[0]?.profit ?? 0)}. Margins exclude office overheads.`,
      table: {
        columns: ["Shipment", "Customer", "Billed", "Direct cost", "Margin"],
        rows: rows.slice(0, 8).map((r) => [r.s.id, cname(r.s.customerId), pkr(r.revenue), pkr(r.cost), pkr(r.profit)]),
        hrefs: rows.slice(0, 8).map((r) => `/shipments/${r.s.id}`),
      },
      sources: ["invoices GROUP BY shipment_id", "expenses GROUP BY shipment_id"],
    };
  }

  if (/(performance|month|operational|kpi|summary|overview|revenue|how are we)/.test(t)) {
    const dec = state.invoices.filter((i) => i.date >= "2026-12-01");
    const billed = dec.reduce((a, i) => a + i.amount, 0);
    const revenue = dec.reduce((a, i) => a + agencyRevenue(i), 0);
    const collected = state.payments.filter((p) => p.date >= "2026-12-01").reduce((a, p) => a + p.amount, 0);
    const exp = state.expenses.filter((e) => e.date >= "2026-12-01" && !isPassThroughExpense(e)).reduce((a, e) => a + e.amount, 0);
    const delivered = S.filter((s) => s.stageIndex >= 6).length;
    const aiMsgs = state.conversations.flatMap((c) => c.messages).filter((m) => m.author === "ai").length;
    return {
      text: `December month-to-date: **${S.filter((s) => s.stageIndex < 7).length} active shipments**, ${S.filter((s) => s.stageIndex === 2 || s.stageIndex === 3).length} on the water and ${S.filter((s) => s.stageIndex === 4 || s.stageIndex === 5).length} at port. Agency revenue is ${pkr(revenue, { compact: true })} against ${pkr(exp, { compact: true })} operating expenses (${(((revenue - exp) / revenue) * 100).toFixed(1)}% margin); gross billing including duties paid on behalf is ${pkr(billed, { compact: true })}. WhatsApp AI handled ${aiMsgs} customer messages without staff involvement.`,
      stats: [
        { label: "Agency revenue (MTD)", value: pkr(revenue, { compact: true }) },
        { label: "Collected (MTD)", value: pkr(collected, { compact: true }) },
        { label: "Operating expenses", value: pkr(exp, { compact: true }) },
        { label: "Cleared / delivered", value: String(delivered) },
        { label: "Delayed", value: String(S.filter((s) => s.delayDays && s.stageIndex < 7).length) },
        { label: "AI-handled messages", value: String(aiMsgs) },
      ],
      sources: ["invoices/payments/expenses WHERE date >= '2026-12-01' (duties excluded)", "shipments GROUP BY status", "whatsapp_messages WHERE author = 'ai'"],
      followUps: ["Which customers have outstanding payments?", "Most profitable shipments"],
    };
  }

  const cust = customers.find((c) => t.includes(c.company.toLowerCase().split(" ")[0].replace(/[^a-z-]/g, "")));
  if (cust) {
    const list = S.filter((s) => s.customerId === cust.id);
    return {
      text: `**${cust.company}** (${cust.city}) — ${list.filter((s) => s.stageIndex < 7).length} active shipments, outstanding balance **${pkr(customerBalance(state, cust.id))}**.`,
      table: { columns: ["Shipment", "Commodity", "Status", "ETA"], rows: list.map((s) => [s.id, s.commodity, STAGES[s.stageIndex], fmtDate(s.eta)]), hrefs: list.map((s) => `/shipments/${s.id}`) },
      sources: [`customers WHERE id='${cust.id}'`, `shipments WHERE customer_id='${cust.id}'`],
    };
  }

  return {
    text: "I can answer questions using the ERP database — shipments, customs, accounts and WhatsApp activity. Try one of these:",
    sources: ["intent_planner → no matching query template"],
    followUps: SUGGESTED_QUESTIONS.slice(0, 4),
  };
}
