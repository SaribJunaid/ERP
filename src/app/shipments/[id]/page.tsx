"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Check, MessageCircle, Landmark, FastForward, FileText, MapPin, Ship, Package, Bell, AlertTriangle, Phone } from "lucide-react";
import { useStore, shipmentPnl } from "@/lib/store";
import { buildTimeline } from "@/data/shipments";
import { customers } from "@/data/customers";
import { STAGES } from "@/lib/types";
import { Card, StatusBadge, Badge, Empty, DemoTag, WaText, Modal } from "@/components/ui";
import { fmtDate, fmtDateTime, num, pkr, usd, cn } from "@/lib/format";
import { statusNotification } from "@/lib/ai/whatsappBot";

export default function ShipmentDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { state, dispatch, toast } = useStore();
  const s = state.shipments.find((x) => x.id === id);
  const [confirm, setConfirm] = useState(false);
  if (!s) return <Card><Empty title="Shipment not found" body={`No shipment with ID ${id}.`} /><div className="pb-6 text-center"><Link href="/shipments" className="btn-ghost">Back to shipments</Link></div></Card>;

  const c = customers.find((x) => x.id === s.customerId)!;
  const timeline = buildTimeline(s);
  const invs = state.invoices.filter((i) => i.shipmentId === s.id);
  const pnl = shipmentPnl(state, s.id);
  const conv = state.conversations.find((x) => x.customerId === s.customerId);
  const notifs = conv?.messages.filter((m) => m.template && m.text.includes(s.id)) ?? [];
  const nextStage = s.stageIndex < 7 ? STAGES[s.stageIndex + 1] : null;
  const preview = nextStage ? statusNotification({ ...s, stageIndex: s.stageIndex + 1 }, c) : "";

  const advance = () => {
    dispatch({ type: "advanceShipment", id: s.id });
    setConfirm(false);
    toast({ title: `Status updated → ${nextStage}`, body: state.automations.statusUpdates ? `WhatsApp notification prepared for ${c.contact} (demo — not sent)` : "Automation is off; no customer notification" });
  };

  const docs = [
    { name: "Commercial Invoice", ok: s.stageIndex >= 1 },
    { name: "Packing List", ok: s.stageIndex >= 1 },
    { name: `Bill of Lading ${s.blNo}`, ok: s.stageIndex >= 2 },
    { name: "Certificate of Origin (Form-A / CPFTA)", ok: s.stageIndex >= 2 },
    { name: `IGM ${s.customs.igmNo ?? ""}`.trim(), ok: !!s.customs.igmNo },
    { name: `Goods Declaration ${s.customs.gdNo ?? ""}`.trim(), ok: !!s.customs.gdNo },
  ];

  return (
    <div className="animate-fadeIn">
      <button onClick={() => router.back()} className="mb-4 inline-flex items-center gap-1.5 text-[13px] text-steel hover:text-navy"><ArrowLeft size={15} /> Back</button>

      <div className="card mb-6 overflow-hidden">
        <div className="flex flex-col gap-4 bg-gradient-to-r from-midnight via-navy to-slate px-6 py-5 text-white lg:flex-row lg:items-center">
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[22px] font-semibold tracking-tight">{s.id}</h1>
              <StatusBadge stage={s.stageIndex} delayed={s.delayDays > 0} />
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11.5px] text-offwhite">{s.containerType}</span>
            </div>
            <p className="mt-1 text-sm text-offwhite">{s.commodity}</p>
            <p className="mt-0.5 text-[13px] text-silver">
              <Link href={`/accounts?customer=${c.id}`} className="hover:text-white hover:underline">{c.company}</Link> · {c.contact} · {c.phone}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/whatsapp" onClick={() => conv && dispatch({ type: "markRead", convId: conv.id })} className="btn border border-white/15 bg-white/5 text-white hover:bg-white/10"><MessageCircle size={16} /> WhatsApp</Link>
            {s.stageIndex >= 4 && s.stageIndex <= 5 && <Link href={`/customs?shipment=${s.id}`} className="btn border border-white/15 bg-white/5 text-white hover:bg-white/10"><Landmark size={16} /> Customs workspace</Link>}
            {nextStage && <button onClick={() => setConfirm(true)} className="btn-accent"><FastForward size={16} /> Mark as {nextStage}</button>}
          </div>
        </div>

        {/* Lifecycle stepper */}
        <div className="overflow-x-auto px-6 py-6">
          <ol className="flex min-w-[760px] items-start">
            {timeline.map((e, i) => {
              const current = i === s.stageIndex;
              return (
                <li key={e.stage} className="relative flex flex-1 flex-col items-center text-center">
                  {i > 0 && <span className={cn("absolute right-1/2 top-[15px] h-[2px] w-full", e.done ? "bg-accent" : "bg-slate-150")} />}
                  <span className={cn("relative z-10 grid h-8 w-8 place-items-center rounded-full border-2 text-xs font-semibold transition",
                    current ? (s.delayDays ? "border-rose-500 bg-rose-500 text-white ring-4 ring-rose-100" : "border-accent bg-accent text-white ring-4 ring-accent-soft")
                    : e.done ? "border-accent bg-accent text-white" : "border-slate-150 bg-white text-silver")}>
                    {e.done && !current ? <Check size={15} strokeWidth={3} /> : i + 1}
                  </span>
                  <span className={cn("mt-2 px-1 text-[12px] font-medium leading-tight", e.done ? "text-navy" : "text-silver")}>{e.stage}</span>
                  <span className="mt-0.5 text-[11px] text-steel">{e.done ? fmtDate(e.date, false) : `exp. ${fmtDate(e.date, false)}`}</span>
                </li>
              );
            })}
          </ol>
          {s.delayDays > 0 && (
            <div className="mt-5 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[13px] text-rose-800">
              <AlertTriangle size={16} className="mt-0.5 shrink-0" />
              <span><strong className="font-semibold">Delayed {s.delayDays} days.</strong> {s.delayReason}. Original ETA {fmtDate(s.originalEta)}, revised {fmtDate(s.eta)}.</span>
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <div className="grid gap-6 md:grid-cols-2">
            <Card title={<span className="flex items-center gap-2"><MapPin size={15} className="text-steel" /> Route</span>}>
              <dl className="space-y-3 text-sm">
                <Row k="Origin" v={s.originCity} />
                <Row k="China warehouse" v={s.warehouse} />
                <Row k="Port of loading" v={s.pol} />
                <Row k="Port of discharge" v={s.pod} />
                <Row k="Current location" v={<span className="font-medium">{s.location}</span>} />
              </dl>
            </Card>
            <Card title={<span className="flex items-center gap-2"><Ship size={15} className="text-steel" /> Vessel & container</span>}>
              <dl className="space-y-3 text-sm">
                <Row k="Container" v={<span className="font-mono">{s.container}</span>} />
                <Row k="Shipping line" v={s.shippingLine} />
                <Row k="Vessel / voyage" v={`${s.vessel} · ${s.voyage}`} />
                <Row k="B/L number" v={<span className="font-mono">{s.blNo}</span>} />
                <Row k="Departure → ETA" v={`${fmtDate(s.departure)} → ${fmtDate(s.eta)}`} />
              </dl>
            </Card>
          </div>

          <Card title={<span className="flex items-center gap-2"><Package size={15} className="text-steel" /> Cargo</span>}>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
              {[["Cartons", num(s.cartons)], ["Gross weight", `${num(s.weightKg)} kg`], ["Net weight", `${num(s.netWeightKg)} kg`], ["Volume", `${s.cbm} CBM`], ["Declared value", usd(s.valueUsd)]].map(([k, v]) => (
                <div key={k} className="rounded-lg bg-slate-50 px-3 py-2.5"><div className="text-[11px] text-steel">{k}</div><div className="mt-0.5 text-[15px] font-semibold text-midnight tabular-nums">{v}</div></div>
              ))}
            </div>
          </Card>

          <Card title="Shipment event log" bodyClass="px-5 py-4">
            <ol className="relative space-y-5 border-l border-slate-150 pl-6">
              {[...timeline].reverse().map((e) => (
                <li key={e.stage} className={cn("relative", !e.done && "opacity-50")}>
                  <span className={cn("absolute -left-[31px] top-1 h-3 w-3 rounded-full border-2 border-white", e.done ? "bg-accent" : "bg-offwhite")} />
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-[13.5px] font-medium text-navy">{e.stage}</span>
                    <span className="text-xs text-steel">{e.done ? fmtDateTime(e.date) : `Expected ${fmtDate(e.date)}`}</span>
                  </div>
                  <div className="text-xs text-steel">{e.location}</div>
                  <div className="mt-1 text-[13px] text-navy/80">{e.note}</div>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Customs" action={<Badge tone={s.customs.stage === "Released" ? "green" : s.customs.stage === "Not started" ? "grey" : "amber"}>{s.customs.stage}</Badge>}>
            <dl className="space-y-3 text-sm">
              <Row k="Collectorate" v={s.customs.collectorate} />
              <Row k="IGM / Index" v={s.customs.igmNo ? `${s.customs.igmNo} · ${s.customs.indexNo}` : "—"} />
              <Row k="GD number" v={<span className="font-mono text-[12.5px]">{s.customs.gdNo ?? "—"}</span>} />
              {s.customs.note && <Row k="Note" v={s.customs.note} />}
            </dl>
          </Card>

          <Card title="Documents" bodyClass="p-0">
            <ul className="divide-y divide-slate-100">
              {docs.map((d) => (
                <li key={d.name} className="flex items-center gap-3 px-5 py-2.5 text-[13px]">
                  <FileText size={15} className={d.ok ? "text-slate" : "text-offwhite"} />
                  <span className={cn("flex-1", d.ok ? "text-navy" : "text-silver")}>{d.name}</span>
                  {d.ok ? <Badge tone="green">On file</Badge> : <Badge>Pending</Badge>}
                </li>
              ))}
            </ul>
          </Card>

          <Card title="Shipment P&L" subtitle="Billed vs direct costs">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div><div className="text-[11px] text-steel">Billed</div><div className="text-sm font-semibold text-midnight">{pkr(pnl.revenue, { compact: true })}</div></div>
              <div><div className="text-[11px] text-steel">Cost</div><div className="text-sm font-semibold text-midnight">{pkr(pnl.cost, { compact: true })}</div></div>
              <div><div className="text-[11px] text-steel">Margin</div><div className={cn("text-sm font-semibold", pnl.profit >= 0 ? "text-emerald-600" : "text-rose-600")}>{pkr(pnl.profit, { compact: true })}</div></div>
            </div>
            <ul className="mt-4 space-y-2 border-t border-slate-100 pt-3">
              {invs.length === 0 && <li className="text-xs text-steel">No invoices raised yet.</li>}
              {invs.map((i) => (
                <li key={i.id} className="flex items-center justify-between text-[13px]">
                  <span><span className="font-medium text-navy">{i.id}</span> <span className="text-xs text-steel">· {i.kind}</span></span>
                  <span className="tabular-nums">{pkr(i.amount)} {i.paid >= i.amount ? <Badge tone="green" className="ml-1">Paid</Badge> : <Badge tone="amber" className="ml-1">Due</Badge>}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card title={<span className="flex items-center gap-2"><Bell size={15} className="text-steel" /> Customer notifications</span>} action={<DemoTag>WhatsApp demo</DemoTag>}>
            {notifs.length === 0 ? <p className="text-xs text-steel">No automated updates sent for this shipment yet. Advance the status to trigger one.</p> : (
              <ul className="space-y-2">
                {notifs.slice(-3).reverse().map((m) => (
                  <li key={m.id} className="rounded-lg bg-wa-out/60 px-3 py-2 text-[12.5px] text-navy">
                    <div className="line-clamp-3 whitespace-pre-line"><WaText text={m.text} /></div>
                    <div className="mt-1 text-[10.5px] text-steel">{fmtDateTime(m.time)} · template: {m.template}</div>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-3 flex items-center gap-2 text-xs text-steel"><Phone size={13} /> {c.phone}</div>
          </Card>
        </div>
      </div>

      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        title={`Update status to “${nextStage}”`}
        footer={<><button className="btn-ghost" onClick={() => setConfirm(false)}>Cancel</button><button className="btn-accent" onClick={advance}><Check size={16} /> Confirm update</button></>}
      >
        <p className="text-sm text-steel">The ERP status of <strong className="text-navy">{s.id}</strong> will change from <strong className="text-navy">{STAGES[s.stageIndex]}</strong> to <strong className="text-navy">{nextStage}</strong>.</p>
        <div className="mt-4">
          <div className="mb-2 flex items-center gap-2"><span className="label">Automated WhatsApp notification</span>{state.automations.statusUpdates ? <Badge tone="green" dot>Automation on</Badge> : <Badge dot>Automation off</Badge>}</div>
          <div className="wa-pattern rounded-xl p-3">
            <div className="ml-auto max-w-[90%] whitespace-pre-line rounded-lg rounded-tr-none bg-wa-out px-3 py-2 text-[13px] text-[#111B21] shadow-sm"><WaText text={preview} /></div>
          </div>
          <p className="mt-2 text-[11.5px] text-steel">Demo mode: the message is added to the customer&apos;s conversation in the WhatsApp workspace. Nothing is sent to Meta.</p>
        </div>
      </Modal>
    </div>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="shrink-0 text-steel">{k}</dt>
      <dd className="text-right text-navy">{v}</dd>
    </div>
  );
}
