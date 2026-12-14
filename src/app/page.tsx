"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Ship, Waves, Warehouse, Landmark, Wallet, TrendingUp, Receipt, MessageCircle, AlertTriangle, ArrowRight, FileSearch, Anchor, CheckCircle2, Circle } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";
import { useStore, customerBalance } from "@/lib/store";
import { Card, Kpi, PageHeader, StatusBadge, Badge, Avatar } from "@/components/ui";
import { monthlyHistory, agencyRevenue, isPassThroughExpense } from "@/data/finance";
import { customers } from "@/data/customers";
import { STAGES } from "@/lib/types";
import { pkr, relative, fmtDate, cn, TODAY, fmtTime } from "@/lib/format";

const kindIcon = { shipment: Ship, customs: Landmark, whatsapp: MessageCircle, finance: Wallet, document: FileSearch };

export default function Dashboard() {
  const { state, dispatch, toast } = useStore();
  const router = useRouter();
  const S = state.shipments;
  const active = S.filter((s) => s.stageIndex < 7);
  const transit = S.filter((s) => s.stageIndex === 2 || s.stageIndex === 3);
  const china = S.filter((s) => s.stageIndex === 1);
  const customs = S.filter((s) => s.stageIndex === 4 || s.stageIndex === 5);
  const receivable = customers.reduce((a, c) => a + customerBalance(state, c.id), 0);
  const overdue = state.invoices.filter((i) => i.amount > i.paid && new Date(i.due) < TODAY).reduce((a, i) => a + i.amount - i.paid, 0);
  const dec = {
    month: "Dec*",
    revenue: state.invoices.filter((i) => i.date >= "2026-12-01").reduce((a, i) => a + agencyRevenue(i), 0),
    expenses: state.expenses.filter((e) => e.date >= "2026-12-01" && !isPassThroughExpense(e)).reduce((a, e) => a + e.amount, 0),
  };
  const monthlyFinance = [...monthlyHistory, dec];
  const nov = monthlyHistory[monthlyHistory.length - 1];
  const aiMsgs = state.conversations.flatMap((c) => c.messages).filter((m) => m.author === "ai").length;
  const humanConvs = state.conversations.filter((c) => c.mode === "human").length;
  const pending = state.tasks.filter((t) => !t.done);
  const delayed = S.filter((s) => s.delayDays && s.stageIndex < 7);
  const maxStage = Math.max(...STAGES.map((_, i) => S.filter((s) => s.stageIndex === i).length));

  return (
    <div className="animate-fadeIn">
      <PageHeader
        eyebrow="Monday, 14 December 2026"
        title="Good morning, Hassan"
        subtitle={`${active.length} active shipments · ${customs.length} at port · ${delayed.length} need attention`}
        actions={
          <>
            <Link href="/whatsapp" className="btn-ghost"><MessageCircle size={16} /> WhatsApp inbox</Link>
            <Link href="/shipments" className="btn-primary"><Ship size={16} /> View shipments</Link>
          </>
        }
      />

      {delayed.length > 0 && (
        <div className="mb-6 flex flex-col gap-3 rounded-xl border border-rose-200/70 bg-rose-50/60 px-4 py-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 text-sm font-medium text-rose-800"><AlertTriangle size={16} /> {delayed.length} shipments with active exceptions</div>
          <div className="flex flex-1 flex-wrap gap-2">
            {delayed.map((s) => (
              <Link key={s.id} href={`/shipments/${s.id}`} className="rounded-full border border-rose-200 bg-white px-2.5 py-1 text-xs text-rose-800 hover:border-rose-300">
                {s.id} · +{s.delayDays}d · {s.delayReason?.split(";")[0].slice(0, 42)}
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="Active shipments" value={String(active.length)} sub={`${S.length} total this quarter`} icon={<Ship size={16} />} trend={{ value: "12%", up: true }} onClick={() => router.push("/shipments")} />
        <Kpi label="Containers in transit" value={String(transit.length)} sub="On the water to Karachi" icon={<Waves size={16} />} onClick={() => router.push("/shipments?stage=transit")} />
        <Kpi label="Cargo at China warehouses" value={String(china.length)} sub={`${china.reduce((a, s) => a + s.cartons, 0).toLocaleString()} ctns · ${china.reduce((a, s) => a + s.cbm, 0).toFixed(1)} CBM`} icon={<Warehouse size={16} />} onClick={() => router.push("/shipments?stage=china")} />
        <Kpi label="Awaiting customs clearance" value={String(customs.length)} sub={`${customs.filter((s) => s.customs.stage === "Examination").length} in examination`} icon={<Landmark size={16} />} tone="warn" onClick={() => router.push("/customs")} />
        <Kpi label="Outstanding receivables" value={pkr(receivable, { compact: true })} sub={`${pkr(overdue, { compact: true })} overdue`} icon={<Wallet size={16} />} tone="alert" onClick={() => router.push("/accounts")} />
        <Kpi label="Agency revenue · Dec (MTD)" value={pkr(dec.revenue, { compact: true })} sub={`Nov: ${pkr(nov.revenue, { compact: true })}`} icon={<TrendingUp size={16} />} onClick={() => router.push("/accounts")} />
        <Kpi label="Expenses · Dec (MTD)" value={pkr(dec.expenses, { compact: true })} sub={`Margin ${(((dec.revenue - dec.expenses) / dec.revenue) * 100).toFixed(1)}%`} icon={<Receipt size={16} />} onClick={() => router.push("/accounts")} />
        <Kpi label="WhatsApp AI replies" value={String(aiMsgs)} sub={`${humanConvs} chats with staff`} icon={<MessageCircle size={16} />} trend={{ value: "84% auto-resolved", up: true }} onClick={() => router.push("/whatsapp")} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2 min-w-0" title="Agency revenue vs operating expenses" subtitle="PKR millions · excludes duties & taxes paid on behalf of customers · Dec month-to-date" action={<Badge>FY 2026-27</Badge>}>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyFinance.map((m) => ({ ...m, revenue: m.revenue / 1e6, expenses: m.expenses / 1e6 }))} barGap={4} margin={{ left: -18, right: 8, top: 8 }}>
                <CartesianGrid vertical={false} stroke="#ECEFEF" />
                <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#4A5C6A" }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#4A5C6A" }} />
                <Tooltip cursor={{ fill: "#F3F5F5" }} contentStyle={{ borderRadius: 10, border: "1px solid #E3E7E7", fontSize: 12 }} formatter={(v) => [`PKR ${Number(v).toFixed(1)}M`]} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, color: "#4A5C6A" }} />
                <Bar dataKey="revenue" name="Revenue" fill="#253745" radius={[4, 4, 0, 0]} maxBarSize={28} />
                <Bar dataKey="expenses" name="Expenses" fill="#9BA8AB" radius={[4, 4, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Shipment pipeline" subtitle="Live count by lifecycle stage">
          <ul className="space-y-2.5">
            {STAGES.map((st, i) => {
              const n = S.filter((s) => s.stageIndex === i).length;
              return (
                <li key={st}>
                  <Link href={`/shipments?status=${encodeURIComponent(st)}`} className="group flex items-center gap-3">
                    <span className="w-[128px] shrink-0 truncate text-[12.5px] text-steel group-hover:text-navy">{st}</span>
                    <span className="h-6 flex-1 overflow-hidden rounded-md bg-slate-50">
                      <span className={cn("flex h-full items-center rounded-md px-2 text-[11px] font-semibold text-white transition-all", i >= 6 ? "bg-accent" : i >= 4 ? "bg-amber-500" : "bg-slate")} style={{ width: `${Math.max(10, (n / maxStage) * 100)}%` }}>{n}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-4 text-center">
            <div><div className="text-lg font-semibold text-midnight">{S.filter((s) => s.pod.startsWith("Karachi") && s.stageIndex < 7).length}</div><div className="text-[11px] text-steel">Karachi Port</div></div>
            <div><div className="text-lg font-semibold text-midnight">{S.filter((s) => s.pod.startsWith("Port Qasim") && s.stageIndex < 7).length}</div><div className="text-[11px] text-steel">Port Qasim</div></div>
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card title="Arriving next" subtitle="Vessels due at Karachi & Port Qasim" bodyClass="p-0" className="xl:col-span-1">
          <ul className="divide-y divide-slate-100">
            {S.filter((s) => s.stageIndex >= 2 && s.stageIndex <= 3).sort((a, b) => a.eta.localeCompare(b.eta)).map((s) => (
              <li key={s.id}>
                <Link href={`/shipments/${s.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-slate-100 text-slate"><Anchor size={16} /></span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-medium text-navy">{s.vessel} <span className="text-steel">· {s.id}</span></div>
                    <div className="truncate text-xs text-steel">{s.pod}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[13px] font-medium text-navy">{fmtDate(s.eta, false)}</div>
                    {s.delayDays ? <div className="text-[11px] text-rose-600">+{s.delayDays}d</div> : <div className="text-[11px] text-emerald-600">On time</div>}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Recent activity" bodyClass="p-0">
          <ul className="max-h-[360px] divide-y divide-slate-100 overflow-y-auto">
            {state.activities.slice(0, 9).map((a) => {
              const Icon = kindIcon[a.kind];
              return (
                <li key={a.id} className="flex gap-3 px-5 py-3">
                  <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-slate-100 text-slate"><Icon size={14} /></span>
                  <div className="min-w-0">
                    <div className="text-[13px] leading-snug text-navy">{a.shipmentId ? <Link className="hover:underline" href={`/shipments/${a.shipmentId}`}>{a.text}</Link> : a.text}</div>
                    <div className="mt-0.5 text-[11px] text-silver">{relative(a.time)}</div>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card title="Pending tasks" subtitle={`${pending.length} open · ${pending.filter((t) => t.priority === "High").length} high priority`} bodyClass="p-0">
          <ul className="max-h-[360px] divide-y divide-slate-100 overflow-y-auto">
            {state.tasks.map((t) => (
              <li key={t.id} className="flex items-start gap-3 px-5 py-3">
                <button
                  onClick={() => { dispatch({ type: "toggleTask", id: t.id }); if (!t.done) toast({ title: "Task completed", body: t.title }); }}
                  className="mt-0.5 text-silver hover:text-accent"
                  aria-label="Toggle task"
                >
                  {t.done ? <CheckCircle2 size={18} className="text-accent" /> : <Circle size={18} />}
                </button>
                <div className="min-w-0 flex-1">
                  <div className={cn("text-[13px] leading-snug", t.done ? "text-silver line-through" : "text-navy")}>{t.title}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-steel">
                    <Avatar name={t.assignee} size={16} />
                    {t.assignee} · {fmtDate(t.due, false)} {fmtTime(t.due)}
                    {t.shipmentId && <Link href={`/shipments/${t.shipmentId}`} className="text-slate hover:underline">{t.shipmentId}</Link>}
                  </div>
                </div>
                {!t.done && <Badge tone={t.priority === "High" ? "red" : t.priority === "Medium" ? "amber" : "grey"}>{t.priority}</Badge>}
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card className="mt-6" title="Shipments needing action" action={<Link href="/shipments" className="flex items-center gap-1 text-[13px] font-medium text-slate hover:text-accent">All shipments <ArrowRight size={14} /></Link>} bodyClass="p-0 overflow-x-auto">
        <table className="w-full">
          <thead className="border-b border-slate-100 bg-slate-50/60"><tr><th className="th">Shipment</th><th className="th">Customer</th><th className="th">Container</th><th className="th">Port</th><th className="th">Status</th><th className="th">Customs</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {S.filter((s) => s.stageIndex >= 4 && s.stageIndex <= 6).map((s) => (
              <tr key={s.id} onClick={() => router.push(`/shipments/${s.id}`)} className="cursor-pointer transition hover:bg-slate-50">
                <td className="td font-medium">{s.id}</td>
                <td className="td">{customers.find((c) => c.id === s.customerId)?.company}</td>
                <td className="td font-mono text-[12.5px]">{s.container}</td>
                <td className="td text-steel">{s.pod}</td>
                <td className="td"><StatusBadge stage={s.stageIndex} delayed={!!s.delayDays} /></td>
                <td className="td text-steel">{s.customs.stage}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
