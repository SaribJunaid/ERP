/**
 * Simulated WhatsApp AI assistant.
 *
 * IMPORTANT: this is a deterministic, rule-based intent engine for the POC.
 * It never invents facts — every answer is assembled from ERP records passed in
 * via `BotContext` (shipments, invoices, payments). In production, the intent
 * classifier can be replaced by an LLM with tool-calling, while the same
 * retrieval functions stay as the single source of truth.
 */
import type { Customer, Invoice, Payment, Shipment } from "@/lib/types";
import { STAGES } from "@/lib/types";
import { fmtDate, pkr, daysBetween, TODAY } from "@/lib/format";

export type Intent =
  | "greeting"
  | "shipment_status"
  | "container_arrival"
  | "outstanding_balance"
  | "send_invoice"
  | "customs_status"
  | "human_handoff"
  | "thanks"
  | "unknown";

export const INTENT_LABELS: Record<Intent, string> = {
  greeting: "Greeting",
  shipment_status: "Shipment tracking",
  container_arrival: "Container arrival",
  outstanding_balance: "Outstanding balance",
  send_invoice: "Invoice request",
  customs_status: "Customs clearance status",
  human_handoff: "Human handoff",
  thanks: "Acknowledgement",
  unknown: "Unrecognised",
};

export interface BotContext {
  customer: Customer;
  shipments: Shipment[];
  invoices: Invoice[];
  payments: Payment[];
  lastShipmentId?: string;
}

export interface BotReply {
  intent: Intent;
  confidence: number;
  text: string;
  sources: string[];
  shipmentId?: string;
  attachment?: { kind: "invoice"; name: string; size: string; ref: string };
  handoff?: boolean;
}

const RULES: { intent: Intent; re: RegExp; conf: number }[] = [
  { intent: "human_handoff", re: /\b(human|agent|representative|staff|person|call me|manager|baat kar|insaan|bande se)\b/i, conf: 0.93 },
  { intent: "send_invoice", re: /\b(invoice|bill|receipt)\b/i, conf: 0.95 },
  { intent: "outstanding_balance", re: /\b(balance|outstanding|dues?|payable|owe|ledger|baqaya|baqi|kitna|kitne|amount due|pending payment)\b/i, conf: 0.94 },
  { intent: "customs_status", re: /\b(customs?|clearance|clear(ed)?|gd|examination|assessment|duty|release|psw|weboc)\b/i, conf: 0.92 },
  { intent: "container_arrival", re: /\b(arriv\w*|reach\w*|pohanch\w*|pohonch\w*|landed|discharg\w*|port par|aa gaya|agaya)\b/i, conf: 0.9 },
  { intent: "shipment_status", re: /\b(where|track\w*|status|kahan|kidhar|location|eta|shipment|kab|consignment|maal|container|cargo)\b/i, conf: 0.88 },
  { intent: "greeting", re: /^(hi+|hello|hey|salam|assalam\w*|aoa|asalam\w*|good (morning|evening|afternoon))\b/i, conf: 0.97 },
  { intent: "thanks", re: /\b(thanks?|thank you|shukriya|jazak\w*|ok thanks|great)\b/i, conf: 0.9 },
];

export function classify(text: string): { intent: Intent; confidence: number } {
  for (const r of RULES) if (r.re.test(text)) return { intent: r.intent, confidence: r.conf };
  return { intent: "unknown", confidence: 0.32 };
}

const firstName = (c: Customer) => c.contact.replace(/^(Haji|Muhammad)\s+/, "").split(" ")[0];

function findReferencedShipment(text: string, list: Shipment[]) {
  const id = text.match(/MHG-?\s?(\d{5})/i);
  if (id) return list.find((s) => s.id === `MHG-${id[1]}`);
  const cont = text.match(/([A-Z]{4})\s?(\d{6,7})/i);
  if (cont) return list.find((s) => s.container.replace(/\s/g, "").toUpperCase().startsWith(`${cont[1]}${cont[2]}`.toUpperCase()));
  return undefined;
}

function pickShipments(text: string, ctx: BotContext): { focus?: Shipment; active: Shipment[] } {
  const mine = ctx.shipments.filter((s) => s.customerId === ctx.customer.id);
  const active = mine.filter((s) => s.stageIndex < 7).sort((a, b) => a.eta.localeCompare(b.eta));
  const ref = findReferencedShipment(text, mine);
  if (ref) return { focus: ref, active };
  if (active.length === 1) return { focus: active[0], active };
  const last = ctx.lastShipmentId ? mine.find((s) => s.id === ctx.lastShipmentId) : undefined;
  if (last && /\b(it|this|that|wo|woh|same)\b/i.test(text)) return { focus: last, active };
  return { focus: undefined, active };
}

function stageLine(s: Shipment) {
  return `${s.id} · ${s.commodity}\nStatus: *${STAGES[s.stageIndex]}*${s.delayDays ? ` (delayed ${s.delayDays} days)` : ""}`;
}

function trackingText(s: Shipment) {
  const eta = fmtDate(s.eta);
  const lines = [`📦 *${s.id}* — ${s.commodity}`, `Container: ${s.container}`];
  switch (s.stageIndex) {
    case 0: lines.push(`Status: *Booking confirmed* with ${s.shippingLine}.`, `Planned sailing: ${fmtDate(s.departure)} from ${s.pol}. Expected at ${s.pod}: ${eta}.`); break;
    case 1: lines.push(`Status: *Cargo received at ${s.warehouse}*.`, `${s.cartons} cartons / ${s.weightKg.toLocaleString()} kg checked in. Planned sailing ${fmtDate(s.departure)}, ETA ${s.pod} ${eta}.`); break;
    case 2:
    case 3: lines.push(`Status: *${STAGES[s.stageIndex]}* on ${s.vessel} V.${s.voyage}.`, `Current position: ${s.location}.`, `ETA ${s.pod}: *${eta}*.`); break;
    case 4: lines.push(`Status: *Arrived* at ${s.pod} on ${eta}.`, `Next step: GD filing and customs assessment.`); break;
    case 5: lines.push(`Status: *Under customs clearance* at ${s.pod}.`, `Customs stage: ${s.customs.stage}${s.customs.note ? ` — ${s.customs.note}` : ""}.`); break;
    case 6: lines.push(`Status: *Cleared* — out-of-charge issued. ${s.location}.`); break;
    default: lines.push(`Status: *Delivered*. ${s.location}.`);
  }
  if (s.delayDays) lines.push(`⚠️ Delay of ${s.delayDays} days: ${s.delayReason}. Original ETA was ${fmtDate(s.originalEta)}.`);
  return lines.join("\n");
}

function balanceFor(ctx: BotContext) {
  const open = ctx.invoices.filter((i) => i.customerId === ctx.customer.id && i.amount - i.paid > 0).sort((a, b) => a.date.localeCompare(b.date));
  const total = open.reduce((a, i) => a + (i.amount - i.paid), 0);
  const lastPay = ctx.payments.filter((p) => p.customerId === ctx.customer.id).sort((a, b) => b.date.localeCompare(a.date))[0];
  return { open, total, lastPay };
}

export function botReply(text: string, ctx: BotContext): BotReply {
  const { intent, confidence } = classify(text);
  const name = firstName(ctx.customer);
  const cid = ctx.customer.id;
  const { focus, active } = pickShipments(text, ctx);
  const shipSource = (s?: Shipment) =>
    s ? `shipments WHERE id = '${s.id}' → status '${STAGES[s.stageIndex]}', ETA ${s.eta.slice(0, 10)}` : `shipments WHERE customer_id = '${cid}' AND status <> 'Delivered' → ${active.length} rows`;

  const chooseList = (question: string): BotReply => ({
    intent, confidence,
    text: `${question}\nYou have ${active.length} active shipments:\n\n${active.map((s, i) => `${i + 1}. ${stageLine(s)}`).join("\n\n")}\n\nReply with the shipment ID (e.g. ${active[0]?.id}) for full details.`,
    sources: [shipSource()],
  });

  switch (intent) {
    case "greeting":
      return {
        intent, confidence,
        text: `Wa Alaikum Assalam ${name} Sahab! 👋 This is the MH Custom Global assistant.\n\nI can help you with:\n• Shipment tracking & ETA\n• Container arrival at Karachi / Port Qasim\n• Customs clearance status\n• Outstanding balance & invoices\n\nHow can I help you today?`,
        sources: [`customers WHERE phone = '${ctx.customer.phone}' → ${cid} (${ctx.customer.company})`],
      };

    case "thanks":
      return { intent, confidence, text: `You're welcome, ${name} Sahab. We'll keep you updated automatically on every status change. 🙏`, sources: [] };

    case "human_handoff":
      return {
        intent, confidence, handoff: true,
        text: `Sure ${name} Sahab, I'm connecting you with our team. A representative will reply shortly (office hours 9:30 AM – 6:30 PM, Mon–Sat).`,
        sources: ["routing_rules → assign to Customer Support queue"],
      };

    case "shipment_status": {
      if (!active.length) return { intent, confidence, text: `${name} Sahab, you have no active shipments with us right now. Your last consignment has been delivered.`, sources: [shipSource()] };
      if (!focus) return chooseList(`Here's the latest on your shipments, ${name} Sahab:`);
      return { intent, confidence, text: trackingText(focus), sources: [shipSource(focus), `shipment_events WHERE shipment_id = '${focus.id}' ORDER BY date DESC LIMIT 1`], shipmentId: focus.id };
    }

    case "container_arrival": {
      if (!focus) {
        if (!active.length) return { intent, confidence, text: "You have no containers currently on the way.", sources: [shipSource()] };
        const arrived = active.filter((s) => s.stageIndex >= 4);
        const sailing = active.filter((s) => s.stageIndex < 4);
        const parts = [];
        if (arrived.length) parts.push(`✅ *Arrived:*\n${arrived.map((s) => `• ${s.container} (${s.id}) at ${s.pod} — ${STAGES[s.stageIndex]}`).join("\n")}`);
        if (sailing.length) parts.push(`🚢 *Not yet arrived:*\n${sailing.map((s) => `• ${s.container} (${s.id}) — ETA ${fmtDate(s.eta)}`).join("\n")}`);
        return { intent, confidence, text: `${name} Sahab, here's your container summary:\n\n${parts.join("\n\n")}`, sources: [shipSource()] };
      }
      const s = focus;
      const t =
        s.stageIndex >= 4
          ? `✅ Yes, ${name} Sahab. Container *${s.container}* (${s.id}) arrived at *${s.pod}* on ${fmtDate(s.eta)}${s.customs.igmNo ? ` (IGM ${s.customs.igmNo}, Index ${s.customs.indexNo})` : ""}.\n\nCurrent status: *${STAGES[s.stageIndex]}*${s.stageIndex === 5 ? ` — ${s.customs.stage}` : ""}.`
          : `🚢 Not yet, ${name} Sahab. Container *${s.container}* (${s.id}) is ${s.stageIndex <= 1 ? "still in China" : `on *${s.vessel}*`}.\n\nCurrent position: ${s.location}\nExpected arrival at ${s.pod}: *${fmtDate(s.eta)}* (${Math.max(0, daysBetween(TODAY, s.eta))} days).${s.delayDays ? `\n⚠️ Revised ETA — ${s.delayReason}.` : ""}`;
      return { intent, confidence, text: t, sources: [shipSource(s)], shipmentId: s.id };
    }

    case "customs_status": {
      const inCustoms = active.filter((s) => s.stageIndex >= 4 && s.stageIndex <= 6);
      const s = focus && focus.stageIndex >= 4 ? focus : inCustoms.length === 1 ? inCustoms[0] : focus;
      if (!s) {
        if (!inCustoms.length) {
          const next = active[0];
          return { intent, confidence, text: `${name} Sahab, none of your shipments are at customs yet.${next ? ` The next arrival is *${next.id}* (ETA ${fmtDate(next.eta)}); clearance will start once it's discharged.` : ""}`, sources: [shipSource()] };
        }
        return chooseList("Which shipment do you mean?");
      }
      if (s.stageIndex < 4) {
        return { intent, confidence, text: `Customs clearance for *${s.id}* hasn't started yet — the container is ${STAGES[s.stageIndex].toLowerCase()} with ETA ${fmtDate(s.eta)}. We'll file the GD as soon as the IGM is filed.`, sources: [shipSource(s)], shipmentId: s.id };
      }
      const c = s.customs;
      const steps = ["IGM Filed", "GD Filed", "Assessment", "Examination", "Duty Paid", "Released"] as const;
      const idx = steps.indexOf(c.stage as (typeof steps)[number]);
      const progress = steps.map((st, i) => `${i < idx ? "✅" : i === idx ? "🟡" : "⚪"} ${st}`).join("\n");
      return {
        intent, confidence, shipmentId: s.id,
        text: `🛃 *Customs status — ${s.id}*\n${c.collectorate}\n${c.gdNo ? `GD No: ${c.gdNo}\n` : ""}\n${progress}\n\n${c.note ? `Note: ${c.note}` : ""}${s.delayDays && s.stageIndex === 5 ? `\n⚠️ ${s.delayReason}. Our clearing agent is following up.` : ""}`,
        sources: [shipSource(s), `customs_declarations WHERE shipment_id = '${s.id}' → stage '${c.stage}'`],
      };
    }

    case "outstanding_balance": {
      const { open, total, lastPay } = balanceFor(ctx);
      if (total <= 0) return { intent, confidence, text: `✅ ${name} Sahab, your account is fully settled. No outstanding balance. JazakAllah for timely payments!`, sources: [`invoices WHERE customer_id = '${cid}' AND balance > 0 → 0 rows`] };
      const overdue = open.filter((i) => new Date(i.due) < TODAY);
      return {
        intent, confidence,
        text: `💳 *Account summary — ${ctx.customer.company}*\n\nOutstanding balance: *${pkr(total)}*\nOpen invoices: ${open.length}${overdue.length ? ` (${overdue.length} overdue)` : ""}\n\n${open
          .slice(0, 4)
          .map((i) => `• ${i.id} (${i.shipmentId}) — ${pkr(i.amount - i.paid)}${new Date(i.due) < TODAY ? " ⚠️ overdue" : ` · due ${fmtDate(i.due, false)}`}`)
          .join("\n")}${lastPay ? `\n\nLast payment received: ${pkr(lastPay.amount)} on ${fmtDate(lastPay.date)}.` : ""}\n\nBank: Meezan Bank · A/C MH Custom Global Solution. Reply *invoice* to receive a copy.`,
        sources: [`invoices WHERE customer_id = '${cid}' AND balance > 0 → ${open.length} rows, Σ ${total}`, `payments WHERE customer_id = '${cid}' ORDER BY date DESC LIMIT 1`],
      };
    }

    case "send_invoice": {
      const mine = ctx.invoices.filter((i) => i.customerId === cid).sort((a, b) => b.date.localeCompare(a.date));
      const inv = (focus && mine.find((i) => i.shipmentId === focus.id)) || mine[0];
      if (!inv) return { intent, confidence, text: "I couldn't find any invoices on your account yet.", sources: [`invoices WHERE customer_id = '${cid}' → 0 rows`] };
      const bal = inv.amount - inv.paid;
      return {
        intent, confidence, shipmentId: inv.shipmentId,
        text: `🧾 Here is your latest invoice *${inv.id}* for shipment ${inv.shipmentId} (${inv.kind}).\n\nAmount: ${pkr(inv.amount)}\n${bal > 0 ? `Balance due: *${pkr(bal)}* by ${fmtDate(inv.due)}` : "Status: *Paid* ✅"}`,
        attachment: { kind: "invoice", name: `${inv.id}.pdf`, size: `${118 + (inv.amount % 60)} KB`, ref: inv.id },
        sources: [`invoices WHERE customer_id = '${cid}' ORDER BY date DESC LIMIT 1 → ${inv.id}`, `documents.render('invoice', '${inv.id}') → PDF (simulated)`],
      };
    }

    default:
      return {
        intent, confidence, handoff: false,
        text: `Sorry ${name} Sahab, I didn't fully understand that. You can ask me:\n• "Where is my shipment?"\n• "Has my container arrived?"\n• "Customs clearance status"\n• "Outstanding balance"\n• "Send my invoice"\n\nOr type *agent* to talk to our team.`,
        sources: ["intent_classifier → no confident match (< 0.5)"],
      };
  }
}

/** Templated proactive notification sent when an ERP shipment status changes. */
export function statusNotification(s: Shipment, c: Customer) {
  const name = firstName(c);
  const stage = STAGES[s.stageIndex];
  const extra: Record<number, string> = {
    1: `Your cargo (${s.cartons} cartons, ${s.weightKg.toLocaleString()} kg) has been received at ${s.warehouse}.`,
    2: `Your container ${s.container} has been loaded on ${s.vessel} V.${s.voyage} and departed ${s.pol}. ETA ${s.pod}: ${fmtDate(s.eta)}.`,
    3: `Your shipment is in transit. Current position: ${s.location}. ETA ${fmtDate(s.eta)}.`,
    4: `Your container ${s.container} has arrived at ${s.pod}. We are proceeding with GD filing.`,
    5: `Customs clearance has started for your shipment. GD filed with ${s.customs.collectorate}.`,
    6: `Good news! Your shipment has been cleared by customs and released from the terminal. Delivery is being arranged.`,
    7: `Your shipment has been delivered. Thank you for choosing MH Custom Global Solution.`,
  };
  return `🔔 *Shipment update — ${s.id}*\n\nDear ${name} Sahab,\nStatus changed to: *${stage}*\n\n${extra[s.stageIndex] ?? ""}\n\nReply *status* anytime for details.`;
}
