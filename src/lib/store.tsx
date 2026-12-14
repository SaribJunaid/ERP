"use client";

/**
 * In-memory ERP store (React context + reducer).
 * Production swap-in: replace the initial state + dispatch side-effects with calls
 * to the FastAPI service layer (see src/lib/api.ts) and WhatsApp gateway
 * (src/lib/integrations/whatsapp.ts). Components only use the hooks below.
 */
import React, { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState } from "react";
import type { ActivityItem, AppNotification, ChatMessage, Conversation, Expense, Invoice, Payment, Shipment, Task } from "./types";
import { STAGES } from "./types";
import { shipments as seedShipments } from "@/data/shipments";
import { invoices as seedInvoices, payments as seedPayments, expenses as seedExpenses } from "@/data/finance";
import { buildConversations } from "@/data/conversations";
import { tasks as seedTasks, activities as seedActivities } from "@/data/operations";
import { customers } from "@/data/customers";
import { statusNotification } from "./ai/whatsappBot";
import { uid, TODAY, demoNow } from "./format";
import { demoWhatsAppGateway } from "./integrations/whatsapp";

export interface Automations {
  statusUpdates: boolean;
  invoiceReady: boolean;
  paymentReminders: boolean;
  arrivalAlerts: boolean;
}

export interface State {
  shipments: Shipment[];
  invoices: Invoice[];
  payments: Payment[];
  expenses: Expense[];
  conversations: Conversation[];
  tasks: Task[];
  activities: ActivityItem[];
  notifications: AppNotification[];
  automations: Automations;
  docApprovals: Record<string, "approved" | "rejected" | "revision">;
}

type Action =
  | { type: "advanceShipment"; id: string }
  | { type: "addShipment"; shipment: Shipment }
  | { type: "appendMessage"; convId: string; message: ChatMessage; unread?: boolean }
  | { type: "setMode"; convId: string; mode: "ai" | "human"; assignedTo?: string; note?: string }
  | { type: "markRead"; convId: string }
  | { type: "setLastShipment"; convId: string; shipmentId?: string }
  | { type: "recordPayment"; invoiceId: string; amount: number; method: string; reference: string }
  | { type: "toggleTask"; id: string }
  | { type: "toggleAutomation"; key: keyof Automations }
  | { type: "markNotificationsRead" }
  | { type: "setDocApproval"; key: string; value: "approved" | "rejected" | "revision" }
  | { type: "logActivity"; item: Omit<ActivityItem, "id" | "time"> };

const nowIso = () => demoNow().toISOString();

function stageLocation(s: Shipment, stage: number) {
  switch (stage) {
    case 1: return s.warehouse;
    case 2: return `Departed ${s.pol}`;
    case 3: return "At sea · en route to Karachi";
    case 4: return `${s.pod} · discharged`;
    case 5: return `${s.pod} · under clearance`;
    case 6: return "Released · awaiting delivery truck";
    default: return "Delivered to customer warehouse";
  }
}

function reducer(state: State, a: Action): State {
  switch (a.type) {
    case "advanceShipment": {
      const s = state.shipments.find((x) => x.id === a.id);
      if (!s || s.stageIndex >= 7) return state;
      const next = s.stageIndex + 1;
      const customs = { ...s.customs };
      if (next === 4) Object.assign(customs, { stage: "IGM Filed", igmNo: customs.igmNo ?? `${s.pod.includes("Qasim") ? "QICT" : "KICT"}-${1200 + Math.floor(Math.random() * 90)}/2026`, indexNo: customs.indexNo ?? String(20 + Math.floor(Math.random() * 150)), note: "Discharged — GD filing in progress" });
      if (next === 5) Object.assign(customs, { stage: "GD Filed", gdNo: customs.gdNo ?? `KAPE-HC-${Math.floor(100000 + Math.random() * 899999)}-14122026`, note: "GD submitted on PSW, awaiting assessment" });
      if (next === 6) Object.assign(customs, { stage: "Released", note: "Out-of-charge issued" });
      const updated: Shipment = {
        ...s, stageIndex: next, customs, location: stageLocation(s, next),
        eta: next === 4 && new Date(s.eta) > TODAY ? nowIso() : s.eta,
      };
      const customer = customers.find((c) => c.id === s.customerId)!;
      let conversations = state.conversations;
      const wantsNotify = state.automations.statusUpdates;
      if (wantsNotify) {
        const text = statusNotification(updated, customer);
        demoWhatsAppGateway.sendTemplate(customer.phone, "shipment_status_update", { shipment: s.id, status: STAGES[next] });
        const msg: ChatMessage = { id: uid("m"), author: "ai", text, time: nowIso(), template: "shipment_status_update", status: "delivered" };
        const existing = conversations.find((c) => c.customerId === s.customerId);
        conversations = existing
          ? conversations.map((c) => (c.id === existing.id ? { ...c, messages: [...c.messages, msg], lastShipmentId: s.id } : c))
          : [{ id: uid("conv"), customerId: s.customerId, mode: "ai", unread: 0, tags: [], lastShipmentId: s.id, messages: [msg] }, ...conversations];
      }
      return {
        ...state,
        shipments: state.shipments.map((x) => (x.id === s.id ? updated : x)),
        conversations,
        activities: [{ id: uid("a"), time: nowIso(), text: `${s.id} status changed to ${STAGES[next]}${wantsNotify ? " · WhatsApp notification queued (demo)" : ""}`, kind: "shipment" as const, shipmentId: s.id }, ...state.activities],
        notifications: [{ id: uid("n"), time: nowIso(), title: `${s.id} → ${STAGES[next]}`, body: wantsNotify ? `Automated WhatsApp update prepared for ${customer.company} (demo — not sent to Meta).` : `Status updated for ${customer.company}.`, read: false, href: `/shipments/${s.id}` }, ...state.notifications],
      };
    }
    case "addShipment":
      return {
        ...state,
        shipments: [a.shipment, ...state.shipments],
        activities: [{ id: uid("a"), time: nowIso(), text: `New shipment ${a.shipment.id} booked`, kind: "shipment", shipmentId: a.shipment.id }, ...state.activities],
      };
    case "appendMessage":
      return {
        ...state,
        conversations: state.conversations.map((c) => (c.id === a.convId ? { ...c, messages: [...c.messages, a.message], unread: a.unread ? c.unread + 1 : c.unread } : c)),
      };
    case "setMode":
      return {
        ...state,
        conversations: state.conversations.map((c) =>
          c.id === a.convId
            ? { ...c, mode: a.mode, assignedTo: a.mode === "human" ? a.assignedTo ?? c.assignedTo : undefined, messages: a.note ? [...c.messages, { id: uid("m"), author: "system", text: a.note, time: nowIso() }] : c.messages }
            : c,
        ),
      };
    case "markRead":
      return { ...state, conversations: state.conversations.map((c) => (c.id === a.convId ? { ...c, unread: 0 } : c)) };
    case "setLastShipment":
      return { ...state, conversations: state.conversations.map((c) => (c.id === a.convId ? { ...c, lastShipmentId: a.shipmentId } : c)) };
    case "recordPayment": {
      const inv = state.invoices.find((i) => i.id === a.invoiceId);
      if (!inv) return state;
      const amount = Math.min(a.amount, inv.amount - inv.paid);
      const cust = customers.find((c) => c.id === inv.customerId)!;
      return {
        ...state,
        invoices: state.invoices.map((i) => (i.id === inv.id ? { ...i, paid: i.paid + amount } : i)),
        payments: [{ id: `RCPT-${1300 + state.payments.length}`, customerId: inv.customerId, invoiceId: inv.id, date: nowIso(), amount, method: a.method, reference: a.reference }, ...state.payments],
        activities: [{ id: uid("a"), time: nowIso(), text: `Payment of PKR ${amount.toLocaleString()} recorded from ${cust.company} against ${inv.id}`, kind: "finance" }, ...state.activities],
      };
    }
    case "toggleTask":
      return { ...state, tasks: state.tasks.map((t) => (t.id === a.id ? { ...t, done: !t.done } : t)) };
    case "toggleAutomation":
      return { ...state, automations: { ...state.automations, [a.key]: !state.automations[a.key] } };
    case "markNotificationsRead":
      return { ...state, notifications: state.notifications.map((n) => ({ ...n, read: true })) };
    case "setDocApproval":
      return { ...state, docApprovals: { ...state.docApprovals, [a.key]: a.value } };
    case "logActivity":
      return { ...state, activities: [{ ...a.item, id: uid("a"), time: nowIso() }, ...state.activities] };
  }
}

function initialState(): State {
  return {
    shipments: seedShipments,
    invoices: seedInvoices,
    payments: seedPayments,
    expenses: seedExpenses,
    conversations: buildConversations(),
    tasks: seedTasks,
    activities: seedActivities,
    notifications: [
      { id: "n-1", time: "2026-12-14T10:42:00+05:00", title: "Examination scheduled", body: "MHG-24101 at KICT, today 3:00 PM", read: false, href: "/shipments/MHG-24101" },
      { id: "n-2", time: "2026-12-14T09:10:00+05:00", title: "Customer escalation", body: "Pak Solar Solutions asked for a manager on WhatsApp", read: false, href: "/whatsapp" },
      { id: "n-3", time: "2026-12-13T16:40:00+05:00", title: "Document discrepancies", body: "2 mismatches between CI and packing list (MHG-24111)", read: true, href: "/documents" },
    ],
    automations: { statusUpdates: true, invoiceReady: true, paymentReminders: false, arrivalAlerts: true },
    docApprovals: {},
  };
}

export interface Toast { id: string; title: string; body?: string; tone?: "success" | "info" | "warning" }

interface Ctx {
  state: State;
  dispatch: React.Dispatch<Action>;
  toasts: Toast[];
  toast: (t: Omit<Toast, "id">) => void;
  dismissToast: (id: string) => void;
  assistantOpen: boolean;
  setAssistantOpen: (v: boolean) => void;
}

const StoreContext = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, initialState);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const dismissToast = useCallback((id: string) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const toast = useCallback((t: Omit<Toast, "id">) => {
    const id = uid("t");
    setToasts((all) => [...all, { ...t, id }]);
    setTimeout(() => setToasts((all) => all.filter((x) => x.id !== id)), 4200);
  }, []);
  const value = useMemo(() => ({ state, dispatch, toasts, toast, dismissToast, assistantOpen, setAssistantOpen }), [state, toasts, toast, dismissToast, assistantOpen]);
  // Client-only app: mock data uses a running demo clock, so skip SSR to avoid hydration drift.
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  if (!mounted)
    return (
      <div className="grid min-h-screen place-items-center bg-midnight">
        <div className="flex items-center gap-3 text-sm text-silver"><span className="h-2 w-2 animate-pulse rounded-full bg-accent" /> Loading MH Custom Global ERP…</div>
      </div>
    );
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}

// ---------- Selectors ----------
export const balanceOf = (inv: Invoice) => inv.amount - inv.paid;

export function customerBalance(state: State, customerId: string) {
  return state.invoices.filter((i) => i.customerId === customerId).reduce((a, i) => a + balanceOf(i), 0);
}

export function shipmentPnl(state: State, shipmentId: string) {
  const revenue = state.invoices.filter((i) => i.shipmentId === shipmentId).reduce((a, i) => a + i.amount, 0);
  const cost = state.expenses.filter((e) => e.shipmentId === shipmentId).reduce((a, e) => a + e.amount, 0);
  return { revenue, cost, profit: revenue - cost };
}
