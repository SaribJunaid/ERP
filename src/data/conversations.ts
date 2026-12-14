import type { ChatMessage, Conversation } from "@/lib/types";
import { botReply, statusNotification } from "@/lib/ai/whatsappBot";
import { customers } from "./customers";
import { shipments } from "./shipments";
import { invoices, payments } from "./finance";
import { TODAY } from "@/lib/format";

type Seed =
  | { c: string; min: number } // customer message, minutes before "now"
  | { ai: true; min: number } // AI reply computed from ERP data for the preceding customer message
  | { agent: string; text: string; min: number }
  | { notify: string; min: number } // automated status notification for shipment id
  | { system: string; min: number };

interface ConvSeed {
  customerId: string;
  mode: "ai" | "human";
  assignedTo?: string;
  unread: number;
  tags: string[];
  seed: (Seed & { text?: string })[];
}

const at = (minAgo: number) => new Date(TODAY.getTime() - minAgo * 60_000).toISOString();

const seeds: ConvSeed[] = [
  {
    customerId: "C-1001", mode: "ai", unread: 2, tags: ["Customs"],
    seed: [
      { notify: "MHG-24101", min: 60 * 24 * 7 },
      { c: 0, min: 60 * 26, text: "Assalam o Alaikum" } as never,
      { ai: true, min: 60 * 26 - 1 },
      { c: 0, min: 14, text: "Has my container MSKU 7419082 arrived?" } as never,
      { ai: true, min: 14 },
      { c: 0, min: 6, text: "What is the customs clearance status?" } as never,
      { ai: true, min: 6 },
    ],
  },
  {
    customerId: "C-1002", mode: "ai", unread: 1, tags: ["Tracking"],
    seed: [
      { c: 0, min: 60 * 3, text: "Where is my shipment?" } as never,
      { ai: true, min: 60 * 3 },
      { c: 0, min: 60 * 2 + 50, text: "MHG-24124 ka status?" } as never,
      { ai: true, min: 60 * 2 + 50 },
      { c: 0, min: 22, text: "Ok. What is my outstanding balance?" } as never,
      { ai: true, min: 22 },
    ],
  },
  {
    customerId: "C-1008", mode: "human", assignedTo: "Imran Qureshi", unread: 3, tags: ["Escalated", "Valuation"],
    seed: [
      { c: 0, min: 60 * 5, text: "Customs status for MHG-24108?" } as never,
      { ai: true, min: 60 * 5 },
      { c: 0, min: 60 * 4 + 40, text: "Why 100% examination? This is causing demurrage. I want to talk to a manager." } as never,
      { ai: true, min: 60 * 4 + 40 },
      { system: "Conversation transferred to Imran Qureshi (Clearing Agent · KICT). AI paused.", min: 60 * 4 + 39 },
      { agent: "Imran Qureshi", text: "AoA Farhan bhai, Imran here. The appraiser raised a valuation query on the inverter unit price. I'm at QICT now with the supplier price list and will update you after the examination.", min: 60 * 4 + 20 },
      { c: 0, min: 35, text: "Any update? Container has been at port for 2 weeks." } as never,
      { c: 0, min: 34, text: "Please also send the invoice for duty" } as never,
      { c: 0, min: 33, text: "??" } as never,
    ],
  },
  {
    customerId: "C-1004", mode: "ai", unread: 0, tags: ["Delay"],
    seed: [
      { notify: "MHG-24104", min: 60 * 24 * 2 },
      { c: 0, min: 60 * 20, text: "Container kab pohanchay ga? Has my container arrived?" } as never,
      { ai: true, min: 60 * 20 },
      { c: 0, min: 60 * 19, text: "Please send my invoice" } as never,
      { ai: true, min: 60 * 19 },
      { c: 0, min: 60 * 18, text: "Thank you" } as never,
      { ai: true, min: 60 * 18 },
    ],
  },
  {
    customerId: "C-1003", mode: "ai", unread: 0, tags: ["Customs"],
    seed: [
      { c: 0, min: 60 * 30, text: "Good morning. Customs status of our fabric shipment?" } as never,
      { ai: true, min: 60 * 30 },
      { c: 0, min: 60 * 29, text: "Thanks" } as never,
      { ai: true, min: 60 * 29 },
    ],
  },
  {
    customerId: "C-1012", mode: "ai", unread: 1, tags: ["Accounts"],
    seed: [
      { c: 0, min: 60 * 6, text: "Salam, what is my outstanding balance?" } as never,
      { ai: true, min: 60 * 6 },
      { c: 0, min: 48, text: "Where is my shipment?" } as never,
      { ai: true, min: 48 },
    ],
  },
  {
    customerId: "C-1005", mode: "human", assignedTo: "Ayesha Khan", unread: 0, tags: ["New GD"],
    seed: [
      { notify: "MHG-24115", min: 60 * 22 },
      { c: 0, min: 60 * 21, text: "AC units arrived? We need them urgently for the season" } as never,
      { ai: true, min: 60 * 21 },
      { c: 0, min: 60 * 20, text: "Can a person call me regarding delivery planning?" } as never,
      { ai: true, min: 60 * 20 },
      { system: "Conversation transferred to Ayesha Khan (Customer Support). AI paused.", min: 60 * 20 - 1 },
      { agent: "Ayesha Khan", text: "Usman sahab, Ayesha from MH Custom Global. I'll call you at 3 PM today with the clearance and delivery plan for MHG-24115.", min: 60 * 19 },
      { c: 0, min: 60 * 18, text: "Ok thanks" } as never,
    ],
  },
  {
    customerId: "C-1011", mode: "ai", unread: 0, tags: [],
    seed: [
      { notify: "MHG-24111", min: 60 * 50 },
      { c: 0, min: 60 * 47, text: "Do you need any documents from us for GD?" } as never,
      { ai: true, min: 60 * 47 },
      { agent: "Faisal Memon", text: "Tariq sahab, please share the final commercial invoice and packing list signed by the supplier. Rest is complete. — Faisal (Documentation)", min: 60 * 46 },
    ],
  },
  {
    customerId: "C-1007", mode: "ai", unread: 0, tags: ["China WH"],
    seed: [
      { notify: "MHG-24107", min: 60 * 24 * 3 },
      { c: 0, min: 60 * 70, text: "Hi" } as never,
      { ai: true, min: 60 * 70 },
      { c: 0, min: 60 * 69, text: "Where is my shipment?" } as never,
      { ai: true, min: 60 * 69 },
    ],
  },
  {
    customerId: "C-1010", mode: "ai", unread: 0, tags: ["Overdue"],
    seed: [
      { c: 0, min: 60 * 24 * 4, text: "Baqaya kitna hai?" } as never,
      { ai: true, min: 60 * 24 * 4 },
    ],
  },
];

let mid = 0;
export function buildConversations(): Conversation[] {
  return seeds.map((cs, idx) => {
    const customer = customers.find((c) => c.id === cs.customerId)!;
    const messages: ChatMessage[] = [];
    let lastText = "";
    let lastShipmentId: string | undefined;
    for (const s of cs.seed as (Seed & { text?: string; c?: unknown })[]) {
      const id = `m-${++mid}`;
      if ("c" in s && s.c !== undefined) {
        lastText = s.text!;
        messages.push({ id, author: "customer", text: s.text!, time: at(s.min) });
      } else if ("ai" in s) {
        const r = botReply(lastText, { customer, shipments, invoices, payments, lastShipmentId });
        lastShipmentId = r.shipmentId ?? lastShipmentId;
        messages.push({ id, author: "ai", text: r.text, time: at(s.min - 0.5), intent: r.intent, confidence: r.confidence, sources: r.sources, attachment: r.attachment, status: "read" });
      } else if ("agent" in s) {
        messages.push({ id, author: "agent", agentName: s.agent, text: s.text, time: at(s.min), status: "read" });
      } else if ("notify" in s) {
        const sh = shipments.find((x) => x.id === s.notify)!;
        messages.push({ id, author: "ai", text: statusNotification(sh, customer), time: at(s.min), template: "shipment_status_update", status: "read" });
      } else if ("system" in s) {
        messages.push({ id, author: "system", text: s.system, time: at(s.min) });
      }
    }
    return { id: `conv-${idx + 1}`, customerId: cs.customerId, mode: cs.mode, assignedTo: cs.assignedTo, unread: cs.unread, lastShipmentId, tags: cs.tags, messages };
  });
}
