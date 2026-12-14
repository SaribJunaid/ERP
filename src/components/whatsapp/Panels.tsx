"use client";
import { useState } from "react";
import { Bell, Ship, Receipt, AlarmClock, Anchor, Play, Bot, ShieldCheck } from "lucide-react";
import { useStore, type Automations } from "@/lib/store";
import { customers } from "@/data/customers";
import { demoWhatsAppGateway } from "@/lib/integrations/whatsapp";
import { INTENT_LABELS, type Intent } from "@/lib/ai/whatsappBot";
import { Card, Badge, DemoTag, Empty } from "@/components/ui";
import { cn, fmtDateTime, pkr, uid, demoNow, TODAY } from "@/lib/format";

function Toggle({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} role="switch" aria-checked={on} className={cn("relative h-6 w-11 shrink-0 rounded-full transition", on ? "bg-accent" : "bg-offwhite")}>
      <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", on ? "left-[22px]" : "left-0.5")} />
    </button>
  );
}

const RULES: { key: keyof Automations; icon: typeof Bell; title: string; trigger: string; template: string; body: string }[] = [
  { key: "statusUpdates", icon: Ship, title: "Shipment status updates", trigger: "ERP shipment status changes (any stage)", template: "shipment_status_update", body: "Sends the new status, vessel/ETA or customs stage to the customer’s registered WhatsApp number." },
  { key: "arrivalAlerts", icon: Anchor, title: "Vessel arrival alerts", trigger: "Container discharged at Karachi / Port Qasim", template: "container_arrived", body: "Notifies arrival with IGM & index number and next clearance steps." },
  { key: "invoiceReady", icon: Receipt, title: "Invoice ready", trigger: "Invoice posted in Accounts", template: "invoice_ready", body: "Shares the invoice PDF with balance and due date." },
  { key: "paymentReminders", icon: AlarmClock, title: "Payment reminders", trigger: "Invoice overdue (weekly, Mondays 10:00)", template: "payment_reminder", body: "Polite reminder with outstanding amount and bank details." },
];

const INTENTS: { intent: Intent; examples: string; source: string }[] = [
  { intent: "shipment_status", examples: "“Where is my shipment?”, “MHG-24124 ka status?”", source: "shipments, shipment_events" },
  { intent: "container_arrival", examples: "“Has my container arrived?”, “container kab pohanchay ga”", source: "shipments (vessel, ETA, IGM)" },
  { intent: "customs_status", examples: "“Customs clearance status?”, “GD file hua?”", source: "customs_declarations" },
  { intent: "outstanding_balance", examples: "“What is my outstanding balance?”, “baqaya kitna hai”", source: "invoices, payments" },
  { intent: "send_invoice", examples: "“Please send my invoice”, “bill send karein”", source: "invoices → PDF renderer" },
  { intent: "human_handoff", examples: "“I want to talk to an agent”, “manager se baat karni hai”", source: "routing rules → staff queue" },
];

export function AutomationsPanel() {
  const { state, dispatch, toast } = useStore();
  const [ran, setRan] = useState<string[] | null>(null);

  const runReminders = () => {
    const overdueByCustomer = new Map<string, number>();
    state.invoices.filter((i) => i.amount > i.paid && new Date(i.due) < TODAY).forEach((i) => overdueByCustomer.set(i.customerId, (overdueByCustomer.get(i.customerId) ?? 0) + i.amount - i.paid));
    const sent: string[] = [];
    overdueByCustomer.forEach((amt, cid) => {
      const conv = state.conversations.find((c) => c.customerId === cid);
      const cu = customers.find((c) => c.id === cid)!;
      demoWhatsAppGateway.sendTemplate(cu.phone, "payment_reminder", { amount: String(amt) });
      sent.push(`${cu.company} — ${pkr(amt)}`);
      if (conv) dispatch({ type: "appendMessage", convId: conv.id, message: { id: uid("m"), author: "ai", template: "payment_reminder", time: demoNow().toISOString(), status: "delivered", text: `🔔 *Payment reminder*\n\nDear ${cu.contact.split(" ").slice(-2).join(" ")} Sahab,\nAn amount of *${pkr(amt)}* is overdue on your account with MH Custom Global Solution.\n\nKindly arrange payment to Meezan Bank A/C MH Custom Global Solution. Reply *balance* for invoice-wise details.` } });
    });
    setRan(sent);
    toast({ title: `${sent.length} payment reminders prepared`, body: "Added to customer chats · demo, not sent to Meta" });
  };

  return (
    <div className="grid gap-6 xl:grid-cols-3">
      <div className="space-y-4 xl:col-span-2">
        <Card title="Automated notifications" subtitle="Event-driven WhatsApp templates triggered from ERP changes" action={<DemoTag>Demo mode</DemoTag>} bodyClass="p-0">
          <ul className="divide-y divide-slate-100">
            {RULES.map((r) => {
              const Icon = r.icon;
              const on = state.automations[r.key];
              return (
                <li key={r.key} className="flex items-start gap-4 px-5 py-4">
                  <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-lg", on ? "bg-accent-soft text-accent-dark" : "bg-slate-100 text-steel")}><Icon size={18} /></span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2"><span className="text-[14px] font-medium text-navy">{r.title}</span><code className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-steel">{r.template}</code></div>
                    <div className="mt-0.5 text-[12.5px] text-steel">{r.body}</div>
                    <div className="mt-1.5 text-[11.5px] text-silver">Trigger: {r.trigger}</div>
                    {r.key === "paymentReminders" && (
                      <button onClick={runReminders} className="btn-ghost btn-sm mt-2.5"><Play size={13} /> Run now (preview)</button>
                    )}
                  </div>
                  <Toggle on={on} onClick={() => { dispatch({ type: "toggleAutomation", key: r.key }); toast({ title: `${r.title} ${on ? "disabled" : "enabled"}`, tone: "info" }); }} />
                </li>
              );
            })}
          </ul>
          {ran && (
            <div className="border-t border-slate-100 bg-slate-50 px-5 py-3 text-[12.5px] text-steel">
              <div className="mb-1 font-medium text-navy">Reminders prepared ({ran.length}):</div>
              {ran.map((r) => <div key={r}>• {r}</div>)}
            </div>
          )}
        </Card>

        <Card title="AI intent library" subtitle="What the WhatsApp assistant understands and which ERP tables it reads" bodyClass="p-0 overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50/60"><tr><th className="th">Intent</th><th className="th">Example customer messages</th><th className="th">ERP data source</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {INTENTS.map((i) => (
                <tr key={i.intent}><td className="td font-medium">{INTENT_LABELS[i.intent]}</td><td className="td whitespace-normal text-[12.5px] text-steel">{i.examples}</td><td className="td font-mono text-[11.5px] text-slate">{i.source}</td></tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>

      <div className="space-y-4">
        <Card title="How the AI answers" bodyClass="p-5">
          <ol className="space-y-4 text-[13px]">
            {[
              ["Identify customer", "Incoming phone number is matched to the customer record."],
              ["Classify intent", "Rule-based classifier (English + Roman Urdu keywords). Production: LLM with tool calling."],
              ["Retrieve ERP data", "Only records linked to that customer: shipments, customs, invoices, payments."],
              ["Compose reply", "Templated answer filled with retrieved values — no free-form invention."],
              ["Escalate when needed", "Low confidence or a request for a person → handoff to staff."],
            ].map(([t, d], i) => (
              <li key={t} className="flex gap-3">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-navy text-[11px] font-semibold text-white">{i + 1}</span>
                <div><div className="font-medium text-navy">{t}</div><div className="text-[12.5px] text-steel">{d}</div></div>
              </li>
            ))}
          </ol>
        </Card>
        <Card bodyClass="p-5">
          <div className="flex items-start gap-3">
            <ShieldCheck size={20} className="mt-0.5 shrink-0 text-accent" />
            <div className="text-[12.5px] text-steel"><div className="mb-1 font-medium text-navy">Guardrails</div>The assistant never discloses another customer’s data, never quotes duty rates as official, and hands customs disputes to a licensed clearing agent.</div>
          </div>
        </Card>
        <Card bodyClass="p-5">
          <div className="flex items-start gap-3">
            <Bot size={20} className="mt-0.5 shrink-0 text-slate" />
            <div className="text-[12.5px] text-steel"><div className="mb-1 font-medium text-navy">Today</div>{state.conversations.flatMap((c) => c.messages).filter((m) => m.author === "ai").length} AI messages · {state.conversations.filter((c) => c.mode === "human").length} conversations with staff · {state.conversations.flatMap((c) => c.messages).filter((m) => m.template).length} automated notifications</div>
          </div>
        </Card>
      </div>
    </div>
  );
}

export function OutboxPanel() {
  useStore(); // re-render on state changes
  const log = demoWhatsAppGateway.outbox();
  return (
    <Card title="Outbound message log" subtitle="Everything the gateway would have sent via Meta Cloud API this session" action={<Badge tone="amber" dot>Simulated — nothing delivered</Badge>} bodyClass="p-0 overflow-x-auto">
      {log.length === 0 ? (
        <Empty title="No outbound messages yet" body="Ask a question in the customer simulator, send an invoice, or change a shipment status to populate this log." />
      ) : (
        <table className="w-full">
          <thead className="bg-slate-50/60"><tr><th className="th">Time</th><th className="th">To</th><th className="th">Type</th><th className="th">Template / content</th><th className="th">Message ID</th><th className="th">Result</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {log.map((l) => (
              <tr key={l.id}>
                <td className="td text-[12.5px]">{fmtDateTime(l.at)}</td>
                <td className="td text-[12.5px]">{l.to}</td>
                <td className="td"><Badge>{l.type}</Badge></td>
                <td className="td max-w-[360px] truncate text-[12.5px] text-steel">{l.name ?? String(l.payload.body ?? "")}</td>
                <td className="td font-mono text-[11px] text-steel">{l.id}</td>
                <td className="td"><Badge tone="amber">{l.result}</Badge></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  );
}
