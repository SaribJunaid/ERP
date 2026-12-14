"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Bot, Pause, Play, Send, UserRoundCog, PanelRightOpen, PanelRightClose, Sparkles, Info, Smartphone, Headset, Search, Zap, FastForward, FileText, Wand2, Plug } from "lucide-react";
import { useStore, customerBalance } from "@/lib/store";
import { customers, employees } from "@/data/customers";
import { botReply, classify } from "@/lib/ai/whatsappBot";
import { demoWhatsAppGateway } from "@/lib/integrations/whatsapp";
import { STAGES, type ChatMessage, type Conversation, type Invoice } from "@/lib/types";
import { Avatar, Badge, DemoTag, Modal, StatusBadge, Tabs, Progress, WaText } from "@/components/ui";
import { ChatThread } from "@/components/whatsapp/ChatThread";
import { InvoicePreview } from "@/components/InvoicePreview";
import { AutomationsPanel, OutboxPanel } from "@/components/whatsapp/Panels";
import { cn, fmtTime, fmtDate, pkr, relative, uid, demoNow, TODAY } from "@/lib/format";

const QUICK = ["Where is my shipment?", "Has my container arrived?", "What is my outstanding balance?", "Please send my invoice", "What is the customs clearance status?", "I want to talk to an agent"];

type View = "inbox" | "automations" | "outbox";

export default function WhatsAppPage() {
  const { state } = useStore();
  const [view, setView] = useState<View>("inbox");
  const aiCount = state.conversations.flatMap((c) => c.messages).filter((m) => m.author === "ai").length;
  const human = state.conversations.filter((c) => c.mode === "human").length;
  return (
    <div className="animate-fadeIn">
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[22px] font-semibold tracking-tight text-midnight">WhatsApp AI Workspace</h1>
            <Link href="/integrations" className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-amber-400 bg-amber-50 px-2.5 py-0.5 text-[11.5px] font-semibold text-amber-700 hover:bg-amber-100">
              <Plug size={12} /> Meta Cloud API · DEMO / NOT CONNECTED
            </Link>
          </div>
          <p className="mt-1 text-sm text-steel">Customer conversations answered from live ERP shipment, customs and accounts data.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Stat icon={<Bot size={14} />} label="AI replies" value={aiCount} />
          <Stat icon={<Headset size={14} />} label="With staff" value={human} />
          <Stat icon={<Zap size={14} />} label="Avg. response" value="1.2s" />
          <Tabs<View> value={view} onChange={setView} tabs={[{ id: "inbox", label: "Inbox" }, { id: "automations", label: "Automations" }, { id: "outbox", label: "Message log" }]} />
        </div>
      </div>
      {view === "inbox" && <Inbox />}
      {view === "automations" && <AutomationsPanel />}
      {view === "outbox" && <OutboxPanel />}
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className="hidden items-center gap-2 rounded-lg border border-slate-150 bg-white px-2.5 py-1.5 sm:flex">
      <span className="text-accent">{icon}</span><span className="text-[12px] text-steel">{label}</span><span className="text-[13px] font-semibold text-midnight">{value}</span>
    </div>
  );
}

type Filter = "all" | "unread" | "ai" | "human";

function Inbox() {
  const { state, dispatch, toast } = useStore();
  const [activeId, setActiveId] = useState(state.conversations[0]?.id);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [mobileChat, setMobileChat] = useState(false);
  const [showInfo, setShowInfo] = useState(() => typeof window === "undefined" || window.innerWidth >= 1380);
  const [typing, setTyping] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [as, setAs] = useState<"customer" | "agent">("customer");
  const [transfer, setTransfer] = useState(false);
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const conv = state.conversations.find((c) => c.id === activeId);
  const customer = conv ? customers.find((c) => c.id === conv.customerId)! : undefined;

  useEffect(() => { if (conv && conv.unread) dispatch({ type: "markRead", convId: conv.id }); }, [conv, dispatch]);
  useEffect(() => { if (conv) setAs(conv.mode === "human" ? "agent" : "customer"); }, [conv?.id, conv?.mode]); // eslint-disable-line react-hooks/exhaustive-deps

  const list = useMemo(() => {
    const t = q.toLowerCase();
    return state.conversations
      .filter((c) => {
        const cu = customers.find((x) => x.id === c.customerId)!;
        if (t && !`${cu.company} ${cu.contact} ${cu.phone.replace(/\s/g, "")} ${cu.phone}`.toLowerCase().includes(t)) return false;
        if (filter === "unread") return c.unread > 0;
        if (filter === "ai") return c.mode === "ai";
        if (filter === "human") return c.mode === "human";
        return true;
      })
      .sort((a, b) => (b.messages.at(-1)?.time ?? "").localeCompare(a.messages.at(-1)?.time ?? ""));
  }, [state.conversations, q, filter]);

  const lastCustomerMsg = conv ? [...conv.messages].reverse().find((m) => m.author === "customer" && !["unknown", "human_handoff", "thanks", "greeting"].includes(classify(m.text).intent)) : undefined;
  const suggestion = useMemo(() => {
    if (!conv || conv.mode !== "human" || !lastCustomerMsg || !customer) return null;
    return botReply(lastCustomerMsg.text, { customer, shipments: state.shipments, invoices: state.invoices, payments: state.payments, lastShipmentId: conv.lastShipmentId });
  }, [conv, lastCustomerMsg, customer, state.shipments, state.invoices, state.payments]);

  const append = (convId: string, message: ChatMessage, unread = false) => dispatch({ type: "appendMessage", convId, message, unread });

  const runAi = (convId: string, text: string) => {
    setTyping(convId);
    setTimeout(() => {
      const st = stateRef.current;
      const c = st.conversations.find((x) => x.id === convId)!;
      if (c.mode !== "ai") { setTyping(null); return; }
      const cu = customers.find((x) => x.id === c.customerId)!;
      const r = botReply(text, { customer: cu, shipments: st.shipments, invoices: st.invoices, payments: st.payments, lastShipmentId: c.lastShipmentId });
      demoWhatsAppGateway[r.attachment ? "sendDocument" : "sendText"](cu.phone, r.attachment ? r.attachment.name : r.text.slice(0, 60));
      append(convId, { id: uid("m"), author: "ai", text: r.text, time: demoNow().toISOString(), intent: r.intent, confidence: r.confidence, sources: r.sources, attachment: r.attachment, status: "delivered" }, convId !== stateRef.current.conversations.find((x) => x.id === activeIdRef.current)?.id);
      if (r.shipmentId) dispatch({ type: "setLastShipment", convId, shipmentId: r.shipmentId });
      setTyping(null);
      if (r.handoff) {
        setTimeout(() => {
          dispatch({ type: "setMode", convId, mode: "human", assignedTo: "Ayesha Khan", note: "AI transferred this conversation to Ayesha Khan (Customer Support). AI paused." });
          toast({ title: "Handoff to human agent", body: `${cu.company} requested a person — assigned to Ayesha Khan`, tone: "info" });
        }, 600);
      }
    }, 1100 + Math.random() * 500);
  };
  const activeIdRef = useRef(activeId);
  activeIdRef.current = activeId;

  const send = (text: string) => {
    if (!conv || !text.trim()) return;
    if (as === "customer") {
      append(conv.id, { id: uid("m"), author: "customer", text, time: demoNow().toISOString() });
      if (conv.mode === "ai") runAi(conv.id, text);
    } else {
      demoWhatsAppGateway.sendText(customer!.phone, text);
      append(conv.id, { id: uid("m"), author: "agent", agentName: conv.assignedTo ?? "Muhammad Hassan", text, time: demoNow().toISOString(), status: "delivered" });
    }
    setInput("");
  };

  const toggleAi = () => {
    if (!conv) return;
    if (conv.mode === "ai") {
      dispatch({ type: "setMode", convId: conv.id, mode: "human", assignedTo: "Muhammad Hassan", note: "AI paused by Muhammad Hassan. Replies now handled manually." });
      toast({ title: "AI paused", body: "You are now handling this conversation", tone: "info" });
    } else {
      dispatch({ type: "setMode", convId: conv.id, mode: "ai", note: "AI assistant resumed. Automatic replies are active." });
      toast({ title: "AI resumed", body: `${customer?.company} will receive automatic replies` });
    }
  };

  const sendInvoice = (inv: Invoice) => {
    if (!conv || !customer) return;
    demoWhatsAppGateway.sendDocument(customer.phone, `${inv.id}.pdf`);
    append(conv.id, {
      id: uid("m"), author: conv.mode === "ai" ? "ai" : "agent", agentName: conv.assignedTo ?? "Muhammad Hassan",
      text: `Please find attached invoice *${inv.id}* for ${inv.shipmentId}.\nBalance due: *${pkr(inv.amount - inv.paid)}*`,
      time: demoNow().toISOString(), attachment: { kind: "invoice", name: `${inv.id}.pdf`, size: "136 KB", ref: inv.id }, status: "delivered",
    });
    toast({ title: "Invoice shared in chat", body: `${inv.id}.pdf (demo — not sent via Meta)` });
  };

  const open = (id: string) => { setActiveId(id); setMobileChat(true); };

  return (
    <div className="card flex h-[calc(100vh-190px)] min-h-[620px] overflow-hidden">
      {/* LEFT: conversation list */}
      <aside className={cn("flex w-full shrink-0 flex-col border-r border-slate-150 bg-white md:w-[290px] 2xl:w-[330px]", mobileChat && "hidden md:flex")}>
        <div className="space-y-3 border-b border-slate-100 p-3">
          <div className="relative">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-silver" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or phone" className="input bg-slate-50 pl-9" />
          </div>
          <div className="flex gap-1.5">
            {(["all", "unread", "ai", "human"] as Filter[]).map((f) => (
              <button key={f} onClick={() => setFilter(f)} className={cn("rounded-full px-2.5 py-1 text-[12px] font-medium transition", filter === f ? "bg-navy text-white" : "bg-slate-100 text-steel hover:text-navy")}>
                {{ all: "All", unread: `Unread${state.conversations.some((c) => c.unread) ? ` · ${state.conversations.filter((c) => c.unread).length}` : ""}`, ai: "AI", human: "Human" }[f]}
              </button>
            ))}
          </div>
        </div>
        <ul className="flex-1 overflow-y-auto">
          {list.map((c) => {
            const cu = customers.find((x) => x.id === c.customerId)!;
            const last = c.messages.at(-1);
            const active = c.id === activeId;
            return (
              <li key={c.id}>
                <button onClick={() => open(c.id)} className={cn("flex w-full gap-3 border-b border-slate-100 px-3.5 py-3 text-left transition", active ? "bg-slate-100" : "hover:bg-slate-50")}>
                  <div className="relative">
                    <Avatar name={cu.company} size={42} />
                    {c.mode === "ai" && <span className="absolute -bottom-0.5 -right-0.5 grid h-[18px] w-[18px] place-items-center rounded-full bg-accent ring-2 ring-white"><Bot size={10} className="text-white" /></span>}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-[13.5px] font-semibold text-midnight">{cu.company}</span>
                      <span className={cn("shrink-0 text-[11px]", c.unread ? "font-semibold text-accent" : "text-silver")}>{last ? relative(last.time) : ""}</span>
                    </div>
                    <div className="truncate text-[11.5px] text-steel">{cu.contact} · {cu.phone}</div>
                    <div className="mt-1 flex items-center gap-2">
                      <span className="min-w-0 flex-1 truncate text-[12.5px] text-steel">
                        {typing === c.id ? <span className="italic text-accent">AI typing…</span> : <>{last?.author !== "customer" && last?.author !== "system" && <span className="text-[#53BDEB]">✓✓ </span>}{last?.text.replace(/[*_]/g, "").split("\n")[0]}</>}
                      </span>
                      {c.unread > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1.5 text-[11px] font-semibold text-white">{c.unread}</span>}
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {c.mode === "ai" ? <Badge tone="green" className="!py-0 !text-[10.5px]">AI handling</Badge> : <Badge tone="blue" className="!py-0 !text-[10.5px]">Human · {c.assignedTo?.split(" ")[0]}</Badge>}
                      {c.tags.map((t) => <Badge key={t} className="!py-0 !text-[10.5px]" tone={t === "Escalated" || t === "Overdue" ? "red" : "grey"}>{t}</Badge>)}
                    </div>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </aside>

      {/* MIDDLE: chat */}
      {conv && customer ? (
        <section className={cn("flex min-w-0 flex-1 flex-col", !mobileChat && "hidden md:flex")}>
          <header className="flex items-center gap-3 border-b border-slate-150 bg-white px-3 py-2.5 sm:px-4">
            <button className="rounded p-1 text-steel md:hidden" onClick={() => setMobileChat(false)} aria-label="Back"><ArrowLeft size={18} /></button>
            <Avatar name={customer.company} size={38} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[14px] font-semibold text-midnight">{customer.company}</div>
              <div className="flex items-center gap-2 text-[11.5px] text-steel">
                <span className="hidden truncate xl:inline">{customer.phone}</span>
                {conv.mode === "ai"
                  ? <span className="flex items-center gap-1 font-medium text-accent"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" /> AI assistant active</span>
                  : <span className="flex items-center gap-1 font-medium text-sky-700"><Headset size={12} /> {conv.assignedTo}</span>}
              </div>
            </div>
            <button onClick={toggleAi} className={cn("btn-sm btn", conv.mode === "ai" ? "border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100" : "bg-accent text-white hover:bg-accent-dark")}>
              {conv.mode === "ai" ? <><Pause size={14} /> <span className="hidden sm:inline">Pause AI</span></> : <><Play size={14} /> <span className="hidden sm:inline">Resume AI</span></>}
            </button>
            <button onClick={() => setTransfer(true)} className="btn-ghost btn-sm"><UserRoundCog size={14} /> <span className="hidden sm:inline">Transfer</span></button>
            <button onClick={() => setShowInfo(!showInfo)} className="hidden rounded-lg p-2 text-steel hover:bg-slate-100 lg:block" aria-label="Toggle customer panel">{showInfo ? <PanelRightClose size={18} /> : <PanelRightOpen size={18} />}</button>
          </header>

          <ChatThread key={conv.id} messages={conv.messages} typing={typing === conv.id} onOpenAttachment={(ref) => setInvoice(state.invoices.find((i) => i.id === ref) ?? null)} />

          <div className="border-t border-slate-150 bg-[#F0F2F5] px-3 py-2.5">
            {as === "agent" && suggestion && suggestion.intent !== "unknown" && (
              <div className="mb-2 flex items-start gap-2 rounded-lg border border-accent/25 bg-white p-2.5">
                <Wand2 size={15} className="mt-0.5 shrink-0 text-accent" />
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-accent-dark">AI suggested reply · from ERP data</div>
                  <div className="line-clamp-2 whitespace-pre-line text-[12.5px] text-navy"><WaText text={suggestion.text} /></div>
                </div>
                <button onClick={() => setInput(suggestion.text)} className="btn-ghost btn-sm shrink-0">Use</button>
              </div>
            )}
            {as === "customer" && (
              <div className="mb-2 flex gap-1.5 overflow-x-auto pb-0.5">
                {QUICK.map((qq) => <button key={qq} onClick={() => send(qq)} className="shrink-0 rounded-full border border-slate-150 bg-white px-2.5 py-1 text-[12px] text-navy transition hover:border-accent hover:text-accent-dark">{qq}</button>)}
              </div>
            )}
            <div className="flex items-center gap-2">
              <div className="flex shrink-0 rounded-lg bg-white p-0.5 ring-1 ring-slate-150">
                <button onClick={() => setAs("customer")} title="Simulate a message from the customer's phone" className={cn("flex items-center gap-1 rounded-md px-2 py-1.5 text-[11.5px] font-medium", as === "customer" ? "bg-navy text-white" : "text-steel")}><Smartphone size={13} /><span className="hidden xl:inline">Customer</span></button>
                <button onClick={() => setAs("agent")} title="Reply as staff" className={cn("flex items-center gap-1 rounded-md px-2 py-1.5 text-[11.5px] font-medium", as === "agent" ? "bg-navy text-white" : "text-steel")}><Headset size={13} /><span className="hidden xl:inline">Agent</span></button>
              </div>
              <form className="flex flex-1 items-center gap-2" onSubmit={(e) => { e.preventDefault(); send(input); }}>
                <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={as === "customer" ? `Type as ${customer.contact.split(" ").slice(-2).join(" ")} (customer simulator)…` : conv.mode === "ai" ? "Reply as staff (AI stays active)…" : "Type a reply…"} className="h-10 flex-1 rounded-lg border-0 bg-white px-3.5 text-[13.5px] outline-none ring-1 ring-slate-150 focus:ring-steel" />
                <button type="submit" disabled={!input.trim()} className="grid h-10 w-10 place-items-center rounded-full bg-accent text-white transition hover:bg-accent-dark disabled:opacity-40" aria-label="Send"><Send size={17} /></button>
              </form>
            </div>
            <div className="mt-1.5 flex items-center gap-1.5 text-[10.5px] text-steel">
              <Info size={11} />
              {as === "customer" ? "Customer simulator: messages appear as incoming WhatsApp messages. The AI replies using ERP data only." : "Staff reply. In demo mode replies are stored locally, not delivered to WhatsApp."}
            </div>
          </div>
        </section>
      ) : (
        <section className="hidden flex-1 place-items-center bg-slate-50 md:grid"><span className="text-sm text-steel">Select a conversation</span></section>
      )}

      {/* RIGHT: customer context */}
      {conv && customer && showInfo && <CustomerPanel conv={conv} onInvoice={setInvoice} onSendInvoice={sendInvoice} />}

      <Modal open={transfer} onClose={() => setTransfer(false)} title="Transfer conversation to employee">
        <p className="mb-3 text-sm text-steel">AI will pause and the selected employee will be notified to take over <strong className="text-navy">{customer?.company}</strong>.</p>
        <ul className="space-y-1.5">
          {employees.map((e) => (
            <li key={e.id}>
              <button
                onClick={() => {
                  if (!conv) return;
                  dispatch({ type: "setMode", convId: conv.id, mode: "human", assignedTo: e.name, note: `Conversation transferred to ${e.name} (${e.role}). AI paused.` });
                  toast({ title: `Transferred to ${e.name}`, body: e.role });
                  setTransfer(false);
                }}
                className={cn("flex w-full items-center gap-3 rounded-lg border border-slate-150 px-3 py-2.5 text-left hover:border-silver hover:bg-slate-50", conv?.assignedTo === e.name && "border-accent bg-accent-soft")}
              >
                <Avatar name={e.name} size={34} />
                <span className="flex-1"><span className="block text-sm font-medium text-navy">{e.name}</span><span className="text-xs text-steel">{e.role}</span></span>
                <Badge tone="green" dot>Online</Badge>
              </button>
            </li>
          ))}
        </ul>
      </Modal>

      <InvoicePreview invoice={invoice} onClose={() => setInvoice(null)} footer={invoice && <button className="btn-accent" onClick={() => { sendInvoice(invoice); setInvoice(null); }}><Send size={15} /> Send in chat</button>} />
    </div>
  );
}

function CustomerPanel({ conv, onInvoice, onSendInvoice }: { conv: Conversation; onInvoice: (i: Invoice) => void; onSendInvoice: (i: Invoice) => void }) {
  const { state, dispatch, toast } = useStore();
  const c = customers.find((x) => x.id === conv.customerId)!;
  const ships = state.shipments.filter((s) => s.customerId === c.id).sort((a, b) => a.stageIndex - b.stageIndex);
  const activeShips = ships.filter((s) => s.stageIndex < 7);
  const invs = state.invoices.filter((i) => i.customerId === c.id).slice(0, 4);
  const bal = customerBalance(state, c.id);
  const overdue = state.invoices.filter((i) => i.customerId === c.id && i.amount > i.paid && new Date(i.due) < TODAY).reduce((a, i) => a + i.amount - i.paid, 0);

  return (
    <aside className="hidden w-[290px] shrink-0 flex-col overflow-y-auto border-l border-slate-150 bg-white lg:flex 2xl:w-[330px]">
      <div className="border-b border-slate-100 p-5 text-center">
        <Avatar name={c.company} size={60} className="mx-auto" />
        <div className="mt-3 text-[15px] font-semibold text-midnight">{c.company}</div>
        <div className="text-[12.5px] text-steel">{c.contact} · {c.city}</div>
        <div className="mt-1 text-[12.5px] text-navy">{c.phone}</div>
        <div className="mt-3 flex justify-center gap-1.5"><Badge tone={c.segment === "Key Account" ? "navy" : "grey"}>{c.segment}</Badge><Badge>NTN {c.ntn}</Badge></div>
      </div>

      <div className="border-b border-slate-100 p-4">
        <div className="label">Outstanding balance</div>
        <div className={cn("mt-1 text-[22px] font-semibold tracking-tight tabular-nums", bal > 0 ? "text-midnight" : "text-emerald-600")}>{pkr(bal)}</div>
        <div className="mt-1 flex items-center justify-between text-xs text-steel">
          <span>{overdue > 0 ? <span className="font-medium text-rose-600">{pkr(overdue)} overdue</span> : "Nothing overdue"}</span>
          <span>Limit {pkr(c.creditLimit, { compact: true })}</span>
        </div>
        <div className="mt-2"><Progress value={(bal / c.creditLimit) * 100} tone={bal / c.creditLimit > 0.8 ? "red" : bal / c.creditLimit > 0.5 ? "amber" : "accent"} /></div>
      </div>

      <div className="border-b border-slate-100 p-4">
        <div className="mb-2.5 flex items-center justify-between"><span className="label">Linked shipments</span><span className="text-[11px] text-steel">{activeShips.length} active</span></div>
        <ul className="space-y-2.5">
          {ships.slice(0, 5).map((s) => (
            <li key={s.id} className={cn("rounded-lg border p-2.5", conv.lastShipmentId === s.id ? "border-accent/40 bg-accent-soft/40" : "border-slate-150")}>
              <div className="flex items-center justify-between gap-2">
                <Link href={`/shipments/${s.id}`} className="text-[13px] font-semibold text-navy hover:underline">{s.id}</Link>
                <StatusBadge stage={s.stageIndex} delayed={s.delayDays > 0} />
              </div>
              <div className="mt-0.5 truncate text-[11.5px] text-steel">{s.commodity}</div>
              <div className="mt-2"><Progress value={((s.stageIndex + 1) / 8) * 100} tone={s.delayDays ? "red" : s.stageIndex >= 6 ? "accent" : "navy"} /></div>
              <div className="mt-1.5 flex items-center justify-between text-[11px] text-steel">
                <span className="truncate font-mono">{s.container}</span>
                <span>ETA {fmtDate(s.eta, false)}</span>
              </div>
              {s.stageIndex < 7 && (
                <button
                  onClick={() => { dispatch({ type: "advanceShipment", id: s.id }); toast({ title: `${s.id} → ${STAGES[s.stageIndex + 1]}`, body: state.automations.statusUpdates ? "Automated WhatsApp notification added to this chat" : "Automation off — no notification" }); }}
                  className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-md bg-slate-50 py-1.5 text-[11.5px] font-medium text-slate hover:bg-slate-100"
                >
                  <FastForward size={12} /> Simulate status change → {STAGES[s.stageIndex + 1]}
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>

      <div className="p-4">
        <div className="mb-2.5 label">Recent invoices</div>
        <ul className="space-y-1.5">
          {invs.map((i) => {
            const due = i.amount - i.paid;
            return (
              <li key={i.id} className="flex items-center gap-2 rounded-lg px-1.5 py-1.5 hover:bg-slate-50">
                <FileText size={15} className="text-steel" />
                <button onClick={() => onInvoice(i)} className="min-w-0 flex-1 text-left">
                  <div className="text-[12.5px] font-medium text-navy">{i.id}</div>
                  <div className="text-[11px] text-steel">{i.kind} · {fmtDate(i.date, false)}</div>
                </button>
                <div className="text-right">
                  <div className="text-[12px] tabular-nums text-navy">{pkr(i.amount, { compact: true })}</div>
                  {due > 0 ? <div className="text-[10.5px] text-amber-700">Due {pkr(due, { compact: true })}</div> : <div className="text-[10.5px] text-emerald-600">Paid</div>}
                </div>
                <button onClick={() => onSendInvoice(i)} className="rounded p-1 text-steel hover:bg-white hover:text-accent" title="Send in chat"><Send size={13} /></button>
              </li>
            );
          })}
        </ul>
        <div className="mt-4 flex items-center gap-2 rounded-lg bg-slate-50 p-2.5 text-[11px] text-steel">
          <Sparkles size={13} className="shrink-0 text-accent" /> AI answers for this customer are limited to records linked to {c.id}.
        </div>
        <div className="mt-2 text-center"><DemoTag>Last activity {fmtTime(conv.messages.at(-1)?.time ?? new Date().toISOString())}</DemoTag></div>
      </div>
    </aside>
  );
}
