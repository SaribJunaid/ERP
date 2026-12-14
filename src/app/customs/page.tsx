"use client";
import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, Calculator, FileText, ScanSearch, Tags, Info, Download, Send, CheckCircle2, ShieldAlert } from "lucide-react";
import { useStore } from "@/lib/store";
import { customers } from "@/data/customers";
import { customsItems, type CustomsItem, type Rates } from "@/data/customs";
import { STAGES, type Shipment } from "@/lib/types";
import { Card, PageHeader, Badge, Tabs, StatusBadge, DemoTag } from "@/components/ui";
import { cn, num, pkr, usd, fmtDate } from "@/lib/format";

type View = "pct" | "duty" | "gd" | "exam";

function itemsFor(s: Shipment): CustomsItem[] {
  return customsItems[s.id] ?? [{ description: s.commodity, pct: "—", confidence: 0.5, rationale: "No line-level data yet — run Document Intelligence.", cartons: s.cartons, qty: "—", weightKg: s.weightKg, valueUsd: s.valueUsd, rates: { cd: 20, acd: 2, rd: 0, st: 18, ast: 3, it: 6 }, examined: { cartons: s.cartons, weightKg: s.weightKg } }];
}

function calc(item: CustomsItem, rates: Rates, fx: number) {
  const av = item.valueUsd * fx * 1.01; // + 1% landing charges (illustrative)
  const cd = av * rates.cd / 100, acd = av * rates.acd / 100, rd = av * rates.rd / 100;
  const stBase = av + cd + acd + rd;
  const st = stBase * rates.st / 100, ast = stBase * rates.ast / 100;
  const it = (stBase + st + ast) * rates.it / 100;
  return { av, cd, acd, rd, st, ast, it, total: cd + acd + rd + st + ast + it };
}

function CustomsInner() {
  const { state, toast } = useStore();
  const params = useSearchParams();
  const candidates = state.shipments.filter((s) => s.stageIndex >= 4 && s.stageIndex <= 5 || params.get("shipment") === s.id);
  const [sid, setSid] = useState(params.get("shipment") ?? "MHG-24101");
  const [view, setView] = useState<View>("pct");
  const s = state.shipments.find((x) => x.id === sid) ?? candidates[0];
  const items = useMemo(() => itemsFor(s), [s]);
  const [fx, setFx] = useState(280);
  const [rates, setRates] = useState<Rates[]>(items.map((i) => i.rates));
  const [verified, setVerified] = useState<Record<number, boolean>>({});
  const [examDecision, setExamDecision] = useState<Record<string, "accepted" | "objected">>({});
  useEffect(() => { setRates(items.map((i) => i.rates)); setVerified({}); }, [items]);

  const c = customers.find((x) => x.id === s.customerId)!;
  const calcs = items.map((it, i) => calc(it, rates[i] ?? it.rates, fx));
  const totals = calcs.reduce((a, x) => ({ av: a.av + x.av, total: a.total + x.total, cd: a.cd + x.cd, acd: a.acd + x.acd, rd: a.rd + x.rd, st: a.st + x.st, ast: a.ast + x.ast, it: a.it + x.it }), { av: 0, total: 0, cd: 0, acd: 0, rd: 0, st: 0, ast: 0, it: 0 });
  const examIssues = items.filter((i) => i.examined.cartons !== i.cartons || Math.abs(i.examined.weightKg - i.weightKg) / i.weightKg > 0.02 || i.examined.finding);

  return (
    <div className="animate-fadeIn">
      <PageHeader
        title="Customs & Assessment"
        subtitle="Classification, duty estimate, GD draft and examination reconciliation per shipment"
        actions={
          <select value={s.id} onChange={(e) => setSid(e.target.value)} className="input w-auto min-w-[280px]">
            {candidates.map((x) => <option key={x.id} value={x.id}>{x.id} · {customers.find((c) => c.id === x.customerId)?.company} · {x.customs.stage}</option>)}
          </select>
        }
      />

      <div className="mb-5 flex items-start gap-3 rounded-xl border border-amber-300/70 bg-amber-50 px-4 py-3 text-[13px] text-amber-900">
        <ShieldAlert size={18} className="mt-0.5 shrink-0" />
        <div><strong className="font-semibold">Illustrative calculations only.</strong> Duty and tax rates, exchange rate, SRO and valuation ruling references on this screen are demo placeholders — <u>not</u> current Pakistan Customs Tariff rates. Final assessment must be verified by a licensed customs agent against official sources.</div>
      </div>

      <div className="card mb-6 grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-6">
        <div className="lg:col-span-2">
          <div className="flex items-center gap-2"><Link href={`/shipments/${s.id}`} className="text-[16px] font-semibold text-midnight hover:underline">{s.id}</Link><StatusBadge stage={s.stageIndex} delayed={s.delayDays > 0} /></div>
          <div className="mt-0.5 text-[13px] text-steel">{c.company} · NTN {c.ntn}</div>
        </div>
        <Mini k="Collectorate" v={s.customs.collectorate.replace("Collectorate of Customs Appraisement", "Appraisement")} />
        <Mini k="IGM / Index" v={s.customs.igmNo ? `${s.customs.igmNo} · ${s.customs.indexNo}` : "Pending"} />
        <Mini k="GD number" v={s.customs.gdNo ?? "Not filed"} mono />
        <Mini k="Customs stage" v={<Badge tone={s.customs.stage === "Examination" ? "amber" : "blue"}>{s.customs.stage}</Badge>} />
      </div>

      {(examIssues.length > 0 || s.delayDays > 0) && (
        <div className="mb-6 space-y-2">
          {examIssues.map((i) => (
            <div key={i.description} className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50/70 px-4 py-3 text-[13px] text-rose-900">
              <AlertTriangle size={17} className="mt-0.5 shrink-0" />
              <div className="flex-1"><strong className="font-semibold">Assessment discrepancy — {i.description}.</strong> Declared {i.cartons} ctns / {num(i.weightKg)} kg, examined {i.examined.cartons} ctns / {num(i.examined.weightKg)} kg. {i.examined.finding}</div>
              <button onClick={() => setView("exam")} className="shrink-0 text-[12px] font-medium underline">Review</button>
            </div>
          ))}
        </div>
      )}

      <Tabs<View> className="mb-4 w-fit" value={view} onChange={setView} tabs={[{ id: "pct", label: "PCT / HS codes" }, { id: "duty", label: "Duty & taxes" }, { id: "gd", label: "GD draft" }, { id: "exam", label: "Examination", count: examIssues.length || undefined }]} />

      {view === "pct" && (
        <Card title={<span className="flex items-center gap-2"><Tags size={15} /> PCT / HS classification suggestions</span>} action={<DemoTag>AI suggestion</DemoTag>} bodyClass="p-0 overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50/60"><tr><th className="th">#</th><th className="th">Description</th><th className="th">Suggested PCT</th><th className="th">Confidence</th><th className="th">Rationale</th><th className="th">SRO / Valuation ruling</th><th className="th">Agent check</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((it, i) => (
                <tr key={i}>
                  <td className="td text-steel">{i + 1}</td>
                  <td className="td whitespace-normal font-medium">{it.description}</td>
                  <td className="td"><div className="font-mono text-[13px]">{it.pct}</div>{it.pctAlt && <div className="text-[11px] text-steel">alt. {it.pctAlt}</div>}</td>
                  <td className="td"><div className="flex items-center gap-2"><div className="h-1.5 w-14 rounded-full bg-slate-100"><div className={cn("h-full rounded-full", it.confidence >= 0.85 ? "bg-accent" : "bg-amber-500")} style={{ width: `${it.confidence * 100}%` }} /></div><span className="text-[12px] tabular-nums">{Math.round(it.confidence * 100)}%</span></div></td>
                  <td className="td max-w-[260px] whitespace-normal text-[12.5px] text-steel">{it.rationale}</td>
                  <td className="td text-[12px] text-steel"><div>SRO: <span className="rounded bg-slate-100 px-1 font-mono">[placeholder]</span></div><div className="mt-1">VR No.: <span className="rounded bg-slate-100 px-1 font-mono">[to be verified]</span></div></td>
                  <td className="td">
                    <button onClick={() => setVerified({ ...verified, [i]: !verified[i] })} className={cn("btn-sm btn", verified[i] ? "bg-accent-soft text-accent-dark" : "btn-ghost")}>
                      {verified[i] ? <><CheckCircle2 size={14} /> Verified</> : "Mark verified"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {view === "duty" && (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
          <Card title={<span className="flex items-center gap-2"><Calculator size={15} /> Duty & tax breakdown</span>} action={<Badge tone="amber">Illustrative rates · editable</Badge>} bodyClass="p-0 overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50/60"><tr><th className="th">Item</th><th className="th text-right">Value</th><th className="th text-right">Assessable (PKR)</th>{(["cd", "acd", "rd", "st", "ast", "it"] as const).map((k) => <th key={k} className="th text-center">{k.toUpperCase()} %</th>)}<th className="th text-right">Total</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((it, i) => (
                  <tr key={i}>
                    <td className="td max-w-[200px] whitespace-normal"><div className="text-[13px] font-medium">{it.description}</div><div className="font-mono text-[11px] text-steel">{it.pct}</div></td>
                    <td className="td text-right text-[12.5px] tabular-nums">{usd(it.valueUsd)}</td>
                    <td className="td text-right text-[12.5px] tabular-nums">{num(Math.round(calcs[i].av))}</td>
                    {(["cd", "acd", "rd", "st", "ast", "it"] as const).map((k) => (
                      <td key={k} className="td px-1 text-center">
                        <input type="number" min={0} max={100} value={rates[i]?.[k] ?? 0} onChange={(e) => setRates(rates.map((r, j) => (j === i ? { ...r, [k]: Number(e.target.value) } : r)))} className="h-8 w-14 rounded-md border border-slate-150 bg-amber-50/40 text-center text-[12.5px] tabular-nums outline-none focus:border-steel" />
                      </td>
                    ))}
                    <td className="td text-right font-medium tabular-nums">{pkr(calcs[i].total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="border-t border-slate-100 px-4 py-3 text-[11.5px] text-steel">CD customs duty · ACD additional customs duty · RD regulatory duty · ST sales tax · AST additional sales tax · IT withholding income tax. Assessable value = CIF × exchange rate + 1% landing charges (illustrative formula).</p>
          </Card>
          <div className="space-y-4">
            <Card title="Estimate summary">
              <label className="block"><span className="label">Exchange rate (PKR / USD) — illustrative</span><input type="number" value={fx} onChange={(e) => setFx(Number(e.target.value) || 0)} className="input mt-1.5" /></label>
              <dl className="mt-4 space-y-2 text-[13px]">
                {[["Assessable value", totals.av], ["Customs duty", totals.cd], ["Additional customs duty", totals.acd], ["Regulatory duty", totals.rd], ["Sales tax", totals.st], ["Additional sales tax", totals.ast], ["Income tax (WHT)", totals.it]].map(([k, v]) => (
                  <div key={k as string} className="flex justify-between"><dt className="text-steel">{k}</dt><dd className="tabular-nums text-navy">{pkr(v as number)}</dd></div>
                ))}
                <div className="flex justify-between border-t border-slate-150 pt-2 text-[14px] font-semibold"><dt>Total estimated levies</dt><dd className="tabular-nums">{pkr(totals.total)}</dd></div>
              </dl>
              <div className="mt-3 flex gap-2 rounded-lg bg-amber-50 p-2.5 text-[11.5px] text-amber-900"><Info size={14} className="shrink-0" /> Demo estimate — not an official assessment.</div>
            </Card>
          </div>
        </div>
      )}

      {view === "gd" && (
        <Card title={<span className="flex items-center gap-2"><FileText size={15} /> Goods Declaration — draft preview</span>} action={<div className="flex gap-2"><button onClick={() => toast({ title: "Draft exported", body: "Demo: PDF generation would run on the backend", tone: "info" })} className="btn-ghost btn-sm"><Download size={14} /> Export draft</button><button disabled title="PSW integration not connected in demo" className="btn-primary btn-sm"><Send size={14} /> Submit to PSW</button></div>}>
          <div className="relative overflow-hidden rounded-xl border border-slate-150 bg-[#FCFCFB] p-6 font-mono text-[12px] text-navy">
            <div className="pointer-events-none absolute inset-0 grid place-items-center"><span className="-rotate-12 text-[64px] font-black tracking-widest text-slate/[0.05]">DRAFT · DEMO</span></div>
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-dashed border-slate-150 pb-4">
              <div><div className="text-[14px] font-bold">GOODS DECLARATION (IMPORT) — DRAFT</div><div className="text-steel">Type: HC (Home Consumption) · Illustrative layout, not filed</div></div>
              <div className="text-right"><div>Ref: {s.customs.gdNo ?? `DRAFT-${s.id}`}</div><div className="text-steel">Prepared: 14-12-2026</div></div>
            </div>
            <div className="grid gap-x-8 gap-y-2 py-4 sm:grid-cols-2">
              {[["Importer", `${c.company}`], ["NTN", c.ntn], ["Clearing agent", "MH Custom Global Solution (CHAL [placeholder])"], ["Collectorate", s.customs.collectorate], ["IGM / Index", `${s.customs.igmNo ?? "—"} / ${s.customs.indexNo ?? "—"}`], ["B/L No.", s.blNo], ["Vessel / Voyage", `${s.vessel} ${s.voyage}`], ["Port of shipment", `${s.pol}, China`], ["Country of origin", "China"], ["Container", `${s.container} (${s.containerType})`], ["Packages / Gross wt", `${num(s.cartons)} pkgs / ${num(s.weightKg)} kg`], ["Terms / Currency", "FOB / USD"]].map(([k, v]) => (
                <div key={k} className="flex gap-2"><span className="w-[140px] shrink-0 text-steel">{k}:</span><span>{v}</span></div>
              ))}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-t border-dashed border-slate-150">
                <thead><tr className="text-left text-steel"><th className="py-2 pr-3">#</th><th className="pr-3">PCT</th><th className="pr-3">Description</th><th className="pr-3 text-right">Qty</th><th className="pr-3 text-right">Value USD</th><th className="text-right">Est. levies PKR</th></tr></thead>
                <tbody>{items.map((it, i) => <tr key={i} className="border-t border-slate-100"><td className="py-1.5 pr-3">{i + 1}</td><td className="pr-3">{it.pct}</td><td className="pr-3">{it.description}</td><td className="pr-3 text-right">{it.qty}</td><td className="pr-3 text-right">{num(it.valueUsd)}</td><td className="text-right">{num(Math.round(calcs[i].total))}</td></tr>)}</tbody>
              </table>
            </div>
            <div className="mt-4 flex justify-end border-t border-dashed border-slate-150 pt-3 font-bold">Total est. levies (illustrative): {pkr(totals.total)}</div>
          </div>
        </Card>
      )}

      {view === "exam" && (
        <Card title={<span className="flex items-center gap-2"><ScanSearch size={15} /> Examination report comparison</span>} subtitle={s.customs.stage === "Examination" ? (s.customs.note ?? "") : "Examination data shown for demonstration"} bodyClass="p-0 overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50/60"><tr><th className="th">Item</th><th className="th text-right">Declared ctns</th><th className="th text-right">Examined ctns</th><th className="th text-right">Declared kg</th><th className="th text-right">Examined kg</th><th className="th text-right">Weight var.</th><th className="th">Finding</th><th className="th">Decision</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((it) => {
                const cartonDiff = it.examined.cartons - it.cartons;
                const wVar = ((it.examined.weightKg - it.weightKg) / it.weightKg) * 100;
                const issue = cartonDiff !== 0 || Math.abs(wVar) > 2 || !!it.examined.finding;
                const d = examDecision[it.description];
                return (
                  <tr key={it.description} className={cn(issue && "bg-rose-50/50")}>
                    <td className="td whitespace-normal font-medium">{it.description}</td>
                    <td className="td text-right tabular-nums">{it.cartons}</td>
                    <td className={cn("td text-right tabular-nums", cartonDiff !== 0 && "font-semibold text-rose-700")}>{it.examined.cartons}{cartonDiff ? ` (${cartonDiff > 0 ? "+" : ""}${cartonDiff})` : ""}</td>
                    <td className="td text-right tabular-nums">{num(it.weightKg)}</td>
                    <td className="td text-right tabular-nums">{num(it.examined.weightKg)}</td>
                    <td className={cn("td text-right tabular-nums", Math.abs(wVar) > 2 ? "font-semibold text-rose-700" : "text-steel")}>{wVar > 0 ? "+" : ""}{wVar.toFixed(1)}%</td>
                    <td className="td max-w-[260px] whitespace-normal text-[12.5px] text-steel">{it.examined.finding ?? (issue ? "Variance above 2% tolerance" : "Consistent with declaration")}</td>
                    <td className="td">
                      {!issue ? <Badge tone="green">Cleared</Badge> : d ? <Badge tone={d === "accepted" ? "amber" : "blue"}>{d === "accepted" ? "Amendment accepted" : "Objection raised"}</Badge> : (
                        <div className="flex gap-1.5">
                          <button onClick={() => { setExamDecision({ ...examDecision, [it.description]: "accepted" }); toast({ title: "Amendment accepted", body: "GD will be amended to examined figures" }); }} className="btn-ghost btn-sm !h-7">Amend GD</button>
                          <button onClick={() => { setExamDecision({ ...examDecision, [it.description]: "objected" }); toast({ title: "Objection drafted", body: "Assigned to Imran Qureshi", tone: "info" }); }} className="btn-ghost btn-sm !h-7">Object</button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="flex flex-wrap gap-6 border-t border-slate-100 px-4 py-3 text-[12.5px] text-steel">
            <span>Declared: <strong className="text-navy">{items.reduce((a, i) => a + i.cartons, 0)} ctns · {num(items.reduce((a, i) => a + i.weightKg, 0))} kg</strong></span>
            <span>Examined: <strong className="text-navy">{items.reduce((a, i) => a + i.examined.cartons, 0)} ctns · {num(items.reduce((a, i) => a + i.examined.weightKg, 0))} kg</strong></span>
            <span>ETA {fmtDate(s.eta)} · {STAGES[s.stageIndex]}</span>
          </div>
        </Card>
      )}
    </div>
  );
}

function Mini({ k, v, mono }: { k: string; v: React.ReactNode; mono?: boolean }) {
  return <div><div className="text-[11px] text-steel">{k}</div><div className={cn("mt-0.5 text-[13px] text-navy", mono && "font-mono text-[12px]")}>{v}</div></div>;
}

export default function CustomsPage() {
  return <Suspense><CustomsInner /></Suspense>;
}
