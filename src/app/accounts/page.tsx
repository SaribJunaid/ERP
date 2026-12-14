"use client";
import { Suspense, useMemo, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Plus, Wallet, TrendingUp, AlertCircle, Receipt, MessageCircle } from "lucide-react";
import { useStore, customerBalance, shipmentPnl, balanceOf } from "@/lib/store";
import { customers } from "@/data/customers";
import type { Invoice } from "@/lib/types";
import { STAGES } from "@/lib/types";
import { Card, PageHeader, Badge, Tabs, SearchInput, Modal, Avatar, Progress, Kpi } from "@/components/ui";
import { InvoicePreview } from "@/components/InvoicePreview";
import { cn, fmtDate, pkr, TODAY } from "@/lib/format";

type View = "customers" | "ledger" | "invoices" | "payments" | "expenses" | "pnl";
const cname = (id: string) => customers.find((c) => c.id === id)?.company ?? id;

function AccountsInner() {
  const { state } = useStore();
  const params = useSearchParams();
  const [view, setView] = useState<View>(params.get("customer") ? "ledger" : "customers");
  const [customerId, setCustomerId] = useState(params.get("customer") ?? "C-1001");
  const [payFor, setPayFor] = useState<{ customerId: string; invoiceId?: string } | null>(null);
  const [preview, setPreview] = useState<Invoice | null>(null);

  const receivable = customers.reduce((a, c) => a + customerBalance(state, c.id), 0);
  const overdue = state.invoices.filter((i) => balanceOf(i) > 0 && new Date(i.due) < TODAY).reduce((a, i) => a + balanceOf(i), 0);
  const billed = state.invoices.filter((i) => i.date >= "2026-12-01").reduce((a, i) => a + i.amount, 0);
  const collected = state.payments.filter((p) => p.date >= "2026-12-01").reduce((a, p) => a + p.amount, 0);

  const openLedger = (id: string) => { setCustomerId(id); setView("ledger"); };

  return (
    <div className="animate-fadeIn">
      <PageHeader title="Accounts & Customers" subtitle="Customer ledgers, invoices, receipts, expenses and shipment profitability (PKR)" actions={<button onClick={() => setPayFor({ customerId })} className="btn-primary"><Plus size={16} /> Record payment</button>} />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="Total receivable" value={pkr(receivable, { compact: true })} sub={`${customers.filter((c) => customerBalance(state, c.id) > 0).length} customers`} icon={<Wallet size={16} />} />
        <Kpi label="Overdue" value={pkr(overdue, { compact: true })} sub="Past due date" icon={<AlertCircle size={16} />} tone="alert" />
        <Kpi label="Billed · December" value={pkr(billed, { compact: true })} sub={`${state.invoices.filter((i) => i.date >= "2026-12-01").length} invoices`} icon={<Receipt size={16} />} />
        <Kpi label="Collected · December" value={pkr(collected, { compact: true })} sub={`${state.payments.filter((p) => p.date >= "2026-12-01").length} receipts`} icon={<TrendingUp size={16} />} />
      </div>

      <Tabs<View> className="mb-4 w-fit max-w-full" value={view} onChange={setView} tabs={[
        { id: "customers", label: "Customers", count: customers.length }, { id: "ledger", label: "Ledger" }, { id: "invoices", label: "Invoices", count: state.invoices.length },
        { id: "payments", label: "Payments", count: state.payments.length }, { id: "expenses", label: "Expenses" }, { id: "pnl", label: "Shipment P&L" },
      ]} />

      {view === "customers" && <Customers onOpen={openLedger} />}
      {view === "ledger" && <Ledger customerId={customerId} setCustomerId={setCustomerId} onPay={(invoiceId) => setPayFor({ customerId, invoiceId })} onPreview={setPreview} />}
      {view === "invoices" && <Invoices onPreview={setPreview} />}
      {view === "payments" && <Payments />}
      {view === "expenses" && <Expenses />}
      {view === "pnl" && <Pnl />}

      {payFor && <PaymentModal init={payFor} onClose={() => setPayFor(null)} />}
      <InvoicePreview invoice={preview} onClose={() => setPreview(null)} footer={preview && balanceOf(state.invoices.find((i) => i.id === preview.id)!) > 0 && <button className="btn-accent" onClick={() => { setPayFor({ customerId: preview.customerId, invoiceId: preview.id }); setPreview(null); }}>Record payment</button>} />
    </div>
  );
}

function Customers({ onOpen }: { onOpen: (id: string) => void }) {
  const { state } = useStore();
  const [q, setQ] = useState("");
  const rows = customers.filter((c) => `${c.company} ${c.contact} ${c.city} ${c.phone}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <Card bodyClass="p-0">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 p-4"><span className="text-[14px] font-semibold text-midnight">Customer directory</span><SearchInput value={q} onChange={setQ} placeholder="Search customers…" className="w-64" /></div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-50/60"><tr><th className="th">Customer</th><th className="th">Contact</th><th className="th">City</th><th className="th">Segment</th><th className="th text-center">Active shipments</th><th className="th text-right">Outstanding</th><th className="th">Credit used</th><th className="th" /></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((c) => {
              const bal = customerBalance(state, c.id);
              const act = state.shipments.filter((s) => s.customerId === c.id && s.stageIndex < 7).length;
              const conv = state.conversations.find((x) => x.customerId === c.id);
              return (
                <tr key={c.id} onClick={() => onOpen(c.id)} className="cursor-pointer hover:bg-slate-50">
                  <td className="td"><div className="flex items-center gap-3"><Avatar name={c.company} size={34} /><div><div className="font-medium">{c.company}</div><div className="text-xs text-steel">{c.id} · NTN {c.ntn}</div></div></div></td>
                  <td className="td"><div className="text-[13px]">{c.contact}</div><div className="text-xs text-steel">{c.phone}</div></td>
                  <td className="td text-[13px]">{c.city}</td>
                  <td className="td"><Badge tone={c.segment === "Key Account" ? "navy" : c.segment === "New" ? "blue" : "grey"}>{c.segment}</Badge></td>
                  <td className="td text-center">{act}</td>
                  <td className={cn("td text-right font-medium tabular-nums", bal > 0 ? "text-navy" : "text-emerald-600")}>{pkr(bal)}</td>
                  <td className="td w-36"><Progress value={(bal / c.creditLimit) * 100} tone={bal / c.creditLimit > 0.8 ? "red" : bal / c.creditLimit > 0.5 ? "amber" : "accent"} /><div className="mt-1 text-[11px] text-steel">{Math.round((bal / c.creditLimit) * 100)}% of {pkr(c.creditLimit, { compact: true })}</div></td>
                  <td className="td">{conv && <Link onClick={(e) => e.stopPropagation()} href="/whatsapp" className="text-steel hover:text-accent" title="Open WhatsApp chat"><MessageCircle size={16} /></Link>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function Ledger({ customerId, setCustomerId, onPay, onPreview }: { customerId: string; setCustomerId: (id: string) => void; onPay: (invoiceId?: string) => void; onPreview: (i: Invoice) => void }) {
  const { state } = useStore();
  const c = customers.find((x) => x.id === customerId)!;
  const entries = useMemo(() => {
    const inv = state.invoices.filter((i) => i.customerId === customerId).map((i) => ({ date: i.date, ref: i.id, desc: `${i.kind} invoice · ${i.shipmentId}`, debit: i.amount, credit: 0, inv: i }));
    const pay = state.payments.filter((p) => p.customerId === customerId).map((p) => ({ date: p.date, ref: p.id, desc: `Receipt · ${p.method} · ${p.reference} (against ${p.invoiceId})`, debit: 0, credit: p.amount, inv: undefined as Invoice | undefined }));
    let bal = 0;
    return [...inv, ...pay].sort((a, b) => a.date.localeCompare(b.date) || b.debit - a.debit).map((e) => ({ ...e, balance: (bal += e.debit - e.credit) }));
  }, [state.invoices, state.payments, customerId]);
  const billed = entries.reduce((a, e) => a + e.debit, 0);
  const received = entries.reduce((a, e) => a + e.credit, 0);
  const overdue = state.invoices.filter((i) => i.customerId === customerId && balanceOf(i) > 0 && new Date(i.due) < TODAY).reduce((a, i) => a + balanceOf(i), 0);

  return (
    <div className="grid gap-6 xl:grid-cols-[300px_minmax(0,1fr)]">
      <Card>
        <select value={customerId} onChange={(e) => setCustomerId(e.target.value)} className="input">{customers.map((x) => <option key={x.id} value={x.id}>{x.company}</option>)}</select>
        <div className="mt-5 flex items-center gap-3"><Avatar name={c.company} size={44} /><div><div className="font-semibold text-midnight">{c.company}</div><div className="text-xs text-steel">{c.contact} · {c.city}</div></div></div>
        <dl className="mt-5 space-y-2.5 text-[13px]">
          <div className="flex justify-between"><dt className="text-steel">Total billed</dt><dd className="tabular-nums">{pkr(billed)}</dd></div>
          <div className="flex justify-between"><dt className="text-steel">Received</dt><dd className="tabular-nums text-emerald-600">{pkr(received)}</dd></div>
          <div className="flex justify-between"><dt className="text-steel">Overdue</dt><dd className="tabular-nums text-rose-600">{pkr(overdue)}</dd></div>
          <div className="flex justify-between border-t border-slate-150 pt-2.5 text-[15px] font-semibold"><dt>Balance</dt><dd className="tabular-nums">{pkr(billed - received)}</dd></div>
        </dl>
        <div className="mt-3 text-[11.5px] text-steel">Credit limit {pkr(c.creditLimit)} · Customer since {fmtDate(c.since)}</div>
        <button onClick={() => onPay()} className="btn-accent mt-5 w-full"><Plus size={15} /> Record payment</button>
        <div className="mt-4 rounded-lg bg-slate-50 p-3 text-[11.5px] text-steel">This balance is what the WhatsApp AI quotes when {c.contact.split(" ").slice(-1)[0]} asks “What is my outstanding balance?”.</div>
      </Card>
      <Card title="Customer ledger" subtitle="Chronological statement of account" bodyClass="p-0 overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-50/60"><tr><th className="th">Date</th><th className="th">Reference</th><th className="th">Description</th><th className="th text-right">Debit</th><th className="th text-right">Credit</th><th className="th text-right">Balance</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {entries.length === 0 && <tr><td colSpan={6} className="td py-10 text-center text-steel">No transactions yet.</td></tr>}
            {entries.map((e) => (
              <tr key={e.ref} className="hover:bg-slate-50">
                <td className="td text-[13px]">{fmtDate(e.date)}</td>
                <td className="td">{e.inv ? <button onClick={() => onPreview(e.inv!)} className="font-medium text-slate underline decoration-silver underline-offset-2 hover:text-accent">{e.ref}</button> : <span className="text-[13px]">{e.ref}</span>}</td>
                <td className="td max-w-[240px] truncate text-[13px] text-steel" title={e.desc}>{e.desc}</td>
                <td className="td text-right tabular-nums">{e.debit ? pkr(e.debit) : ""}</td>
                <td className="td text-right tabular-nums text-emerald-600">{e.credit ? pkr(e.credit) : ""}</td>
                <td className="td text-right font-medium tabular-nums">{pkr(e.balance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

function Invoices({ onPreview }: { onPreview: (i: Invoice) => void }) {
  const { state } = useStore();
  const [f, setF] = useState<"all" | "unpaid" | "overdue" | "paid">("all");
  const [q, setQ] = useState("");
  const rows = state.invoices.filter((i) => {
    const b = balanceOf(i);
    if (f === "unpaid" && b <= 0) return false;
    if (f === "overdue" && !(b > 0 && new Date(i.due) < TODAY)) return false;
    if (f === "paid" && b > 0) return false;
    return `${i.id} ${i.shipmentId} ${cname(i.customerId)}`.toLowerCase().includes(q.toLowerCase());
  });
  return (
    <Card bodyClass="p-0">
      <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={f} onChange={setF} tabs={[{ id: "all", label: "All" }, { id: "unpaid", label: "Unpaid" }, { id: "overdue", label: "Overdue" }, { id: "paid", label: "Paid" }]} />
        <SearchInput value={q} onChange={setQ} placeholder="Invoice, shipment, customer…" className="sm:w-72" />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-50/60"><tr><th className="th">Invoice</th><th className="th">Customer</th><th className="th">Shipment</th><th className="th">Type</th><th className="th">Date</th><th className="th">Due</th><th className="th text-right">Amount</th><th className="th text-right">Balance</th><th className="th">Status</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((i) => {
              const b = balanceOf(i);
              const od = b > 0 && new Date(i.due) < TODAY;
              return (
                <tr key={i.id} onClick={() => onPreview(i)} className="cursor-pointer hover:bg-slate-50">
                  <td className="td font-medium">{i.id}</td>
                  <td className="td text-[13px]">{cname(i.customerId)}</td>
                  <td className="td"><Link onClick={(e) => e.stopPropagation()} href={`/shipments/${i.shipmentId}`} className="text-[13px] text-slate hover:underline">{i.shipmentId}</Link></td>
                  <td className="td text-[13px] text-steel">{i.kind}</td>
                  <td className="td text-[13px]">{fmtDate(i.date)}</td>
                  <td className={cn("td text-[13px]", od && "text-rose-600")}>{fmtDate(i.due)}</td>
                  <td className="td text-right tabular-nums">{pkr(i.amount)}</td>
                  <td className="td text-right font-medium tabular-nums">{b > 0 ? pkr(b) : "—"}</td>
                  <td className="td">{b <= 0 ? <Badge tone="green" dot>Paid</Badge> : od ? <Badge tone="red" dot>Overdue</Badge> : i.paid > 0 ? <Badge tone="amber" dot>Part-paid</Badge> : <Badge dot>Unpaid</Badge>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function Payments() {
  const { state } = useStore();
  return (
    <Card title="Payments received" bodyClass="p-0 overflow-x-auto">
      <table className="w-full">
        <thead className="bg-slate-50/60"><tr><th className="th">Receipt</th><th className="th">Date</th><th className="th">Customer</th><th className="th">Against</th><th className="th">Method</th><th className="th">Reference</th><th className="th text-right">Amount</th></tr></thead>
        <tbody className="divide-y divide-slate-100">
          {state.payments.map((p) => (
            <tr key={p.id} className="hover:bg-slate-50">
              <td className="td font-medium">{p.id}</td><td className="td text-[13px]">{fmtDate(p.date)}</td><td className="td text-[13px]">{cname(p.customerId)}</td>
              <td className="td text-[13px] text-steel">{p.invoiceId}</td><td className="td text-[13px]">{p.method}</td><td className="td font-mono text-[12px] text-steel">{p.reference}</td>
              <td className="td text-right font-medium tabular-nums text-emerald-700">{pkr(p.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

function Expenses() {
  const { state } = useStore();
  const [cat, setCat] = useState("");
  const cats = Array.from(new Set(state.expenses.map((e) => e.category)));
  const byCat = cats.map((c) => ({ c, total: state.expenses.filter((e) => e.category === c).reduce((a, e) => a + e.amount, 0) })).sort((a, b) => b.total - a.total);
  const rows = state.expenses.filter((e) => !cat || e.category === cat);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button onClick={() => setCat("")} className={cn("rounded-full border px-3 py-1.5 text-[12.5px]", !cat ? "border-navy bg-navy text-white" : "border-slate-150 bg-white text-navy")}>All · {pkr(state.expenses.reduce((a, e) => a + e.amount, 0), { compact: true })}</button>
        {byCat.map(({ c, total }) => <button key={c} onClick={() => setCat(c)} className={cn("rounded-full border px-3 py-1.5 text-[12.5px]", cat === c ? "border-navy bg-navy text-white" : "border-slate-150 bg-white text-navy hover:border-silver")}>{c} · {pkr(total, { compact: true })}</button>)}
      </div>
      <Card bodyClass="p-0 overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-50/60"><tr><th className="th">Ref</th><th className="th">Date</th><th className="th">Category</th><th className="th">Vendor / payee</th><th className="th">Shipment</th><th className="th text-right">Amount</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((e) => (
              <tr key={e.id} className="hover:bg-slate-50">
                <td className="td font-medium">{e.id}</td><td className="td text-[13px]">{fmtDate(e.date)}</td><td className="td"><Badge>{e.category}</Badge></td>
                <td className="td text-[13px]">{e.vendor}</td>
                <td className="td text-[13px]">{e.shipmentId ? <Link href={`/shipments/${e.shipmentId}`} className="text-slate hover:underline">{e.shipmentId}</Link> : <span className="text-steel">Overhead</span>}</td>
                <td className="td text-right tabular-nums">{pkr(e.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

function Pnl() {
  const { state } = useStore();
  const router = useRouter();
  const rows = state.shipments.map((s) => ({ s, ...shipmentPnl(state, s.id) })).filter((r) => r.revenue > 0).sort((a, b) => b.profit - a.profit);
  const tot = rows.reduce((a, r) => ({ revenue: a.revenue + r.revenue, cost: a.cost + r.cost, profit: a.profit + r.profit }), { revenue: 0, cost: 0, profit: 0 });
  return (
    <Card title="Shipment-wise profit & loss" subtitle="Billed amounts vs direct shipment costs (excludes office overheads). Duty reimbursements pass through at cost." bodyClass="p-0 overflow-x-auto">
      <table className="w-full">
        <thead className="bg-slate-50/60"><tr><th className="th">Shipment</th><th className="th">Customer</th><th className="th">Status</th><th className="th text-right">Billed</th><th className="th text-right">Direct cost</th><th className="th text-right">Margin</th><th className="th">Margin %</th></tr></thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map(({ s, revenue, cost, profit }) => {
            const pct = (profit / revenue) * 100;
            return (
              <tr key={s.id} onClick={() => router.push(`/shipments/${s.id}`)} className="cursor-pointer hover:bg-slate-50">
                <td className="td font-medium">{s.id}</td><td className="td text-[13px]">{cname(s.customerId)}</td><td className="td text-[13px] text-steel">{STAGES[s.stageIndex]}</td>
                <td className="td text-right tabular-nums">{pkr(revenue)}</td><td className="td text-right tabular-nums">{pkr(cost)}</td>
                <td className={cn("td text-right font-medium tabular-nums", profit >= 0 ? "text-emerald-700" : "text-rose-600")}>{pkr(profit)}</td>
                <td className="td w-40"><div className="flex items-center gap-2"><div className="w-20"><Progress value={pct * 3} tone={pct > 15 ? "accent" : "amber"} /></div><span className="text-[12px] tabular-nums">{pct.toFixed(1)}%</span></div></td>
              </tr>
            );
          })}
          <tr className="bg-slate-50 font-semibold"><td className="td" colSpan={3}>Total ({rows.length} shipments)</td><td className="td text-right tabular-nums">{pkr(tot.revenue)}</td><td className="td text-right tabular-nums">{pkr(tot.cost)}</td><td className="td text-right tabular-nums text-emerald-700">{pkr(tot.profit)}</td><td className="td">{((tot.profit / tot.revenue) * 100).toFixed(1)}%</td></tr>
        </tbody>
      </table>
    </Card>
  );
}

function PaymentModal({ init, onClose }: { init: { customerId: string; invoiceId?: string }; onClose: () => void }) {
  const { state, dispatch, toast } = useStore();
  const [cid, setCid] = useState(init.customerId);
  const open = state.invoices.filter((i) => i.customerId === cid && balanceOf(i) > 0);
  const [invoiceId, setInvoiceId] = useState(init.invoiceId ?? open[0]?.id ?? "");
  const inv = state.invoices.find((i) => i.id === invoiceId);
  const [amount, setAmount] = useState(inv ? String(balanceOf(inv)) : "");
  const [method, setMethod] = useState("Bank Transfer · Meezan Bank");
  const [ref, setRef] = useState("");
  const submit = () => {
    if (!inv || !Number(amount)) return;
    dispatch({ type: "recordPayment", invoiceId: inv.id, amount: Number(amount), method, reference: ref || "—" });
    toast({ title: "Payment recorded", body: `${pkr(Math.min(Number(amount), balanceOf(inv)))} from ${cname(cid)}. WhatsApp AI balances update instantly.` });
    onClose();
  };
  return (
    <Modal open onClose={onClose} title="Record customer payment" footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-accent" disabled={!inv || !Number(amount)} onClick={submit}>Save receipt</button></>}>
      <div className="space-y-4">
        <label className="block"><span className="label">Customer</span><select className="input mt-1.5" value={cid} onChange={(e) => { setCid(e.target.value); const first = state.invoices.find((i) => i.customerId === e.target.value && balanceOf(i) > 0); setInvoiceId(first?.id ?? ""); setAmount(first ? String(balanceOf(first)) : ""); }}>{customers.map((c) => <option key={c.id} value={c.id}>{c.company} — {pkr(customerBalance(state, c.id))}</option>)}</select></label>
        <label className="block"><span className="label">Invoice</span>
          <select className="input mt-1.5" value={invoiceId} onChange={(e) => { setInvoiceId(e.target.value); const i = state.invoices.find((x) => x.id === e.target.value); if (i) setAmount(String(balanceOf(i))); }}>
            {open.length === 0 && <option value="">No open invoices</option>}
            {open.map((i) => <option key={i.id} value={i.id}>{i.id} · {i.shipmentId} · balance {pkr(balanceOf(i))}</option>)}
          </select>
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block"><span className="label">Amount (PKR)</span><input type="number" className="input mt-1.5" value={amount} onChange={(e) => setAmount(e.target.value)} /></label>
          <label className="block"><span className="label">Method</span><select className="input mt-1.5" value={method} onChange={(e) => setMethod(e.target.value)}>{["Bank Transfer · Meezan Bank", "IBFT · HBL", "Cheque · MCB Bank", "Bank Transfer · UBL", "Cash deposit · Bank Alfalah"].map((m) => <option key={m}>{m}</option>)}</select></label>
        </div>
        <label className="block"><span className="label">Reference / cheque no.</span><input className="input mt-1.5" value={ref} onChange={(e) => setRef(e.target.value)} placeholder="e.g. TXN84520193" /></label>
      </div>
    </Modal>
  );
}

export default function AccountsPage() {
  return <Suspense><AccountsInner /></Suspense>;
}
