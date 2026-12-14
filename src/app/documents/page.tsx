"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { UploadCloud, FileText, CheckCircle2, Loader2, AlertTriangle, Sparkles, Check, X, RotateCcw, ScanText, FileCheck2, ArrowRight } from "lucide-react";
import { useStore } from "@/lib/store";
import { sampleInvoice, samplePackingList, findings, extractionSteps, type DocLine, type Finding } from "@/data/documents";
import { Card, PageHeader, Badge, DemoTag, Tabs, Progress } from "@/components/ui";
import { cn, num, usd } from "@/lib/format";

type Slot = { name: string; size: string; sample: boolean } | null;
type Phase = "idle" | "running" | "done";
type View = "extracted" | "compare";

export default function DocumentsPage() {
  const { state, dispatch, toast } = useStore();
  const [ci, setCi] = useState<Slot>(null);
  const [pl, setPl] = useState<Slot>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [step, setStep] = useState(0);
  const [view, setView] = useState<View>("compare");
  const [which, setWhich] = useState<"ci" | "pl">("ci");

  const loadSamples = () => {
    setCi({ name: sampleInvoice.header.fileName, size: "214 KB", sample: true });
    setPl({ name: samplePackingList.header.fileName, size: "188 KB", sample: true });
  };

  const run = () => {
    setPhase("running");
    setStep(0);
    extractionSteps.forEach((_, i) => setTimeout(() => setStep(i + 1), 700 * (i + 1)));
    setTimeout(() => {
      setPhase("done");
      dispatch({ type: "logActivity", item: { text: `AI extracted ${sampleInvoice.lines.length} line items and flagged ${findings.length} findings (MHG-24111)`, kind: "document", shipmentId: "MHG-24111" } });
      toast({ title: "Extraction complete", body: `${findings.length} findings need review`, tone: "warning" });
    }, 700 * (extractionSteps.length + 1));
  };

  const reset = () => { setCi(null); setPl(null); setPhase("idle"); setStep(0); };
  const approvals = state.docApprovals;
  const decided = findings.filter((f) => approvals[f.id]).length;
  const overall = approvals["overall"];

  return (
    <div className="animate-fadeIn">
      <PageHeader
        eyebrow="AI Workspace"
        title="Document Intelligence"
        subtitle="Extract line items from commercial invoices and packing lists, suggest HS/PCT codes and catch discrepancies before GD filing."
        actions={<><DemoTag>Simulated AI extraction</DemoTag>{phase !== "idle" && <button onClick={reset} className="btn-ghost"><RotateCcw size={15} /> New review</button>}</>}
      />

      {phase === "idle" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <div className="grid gap-4 md:grid-cols-2">
              <DropZone label="Commercial Invoice" slot={ci} onFile={setCi} />
              <DropZone label="Packing List" slot={pl} onFile={setPl} />
            </div>
            <div className="card flex flex-col items-start gap-3 p-4 sm:flex-row sm:items-center">
              <FileCheck2 size={20} className="text-slate" />
              <div className="flex-1 text-[13px] text-steel">
                <div className="font-medium text-navy">No documents handy?</div>
                Load the sample set for shipment <Link href="/shipments/MHG-24111" className="font-medium text-slate underline">MHG-24111</Link> (Sialkot Sports · PU leather & football materials).
              </div>
              <button onClick={loadSamples} className="btn-ghost">Load sample documents</button>
            </div>
            <button onClick={run} disabled={!ci || !pl} className="btn-primary h-11 w-full text-[14px]"><ScanText size={17} /> Run AI extraction & comparison</button>
            {(ci && !ci.sample) || (pl && !pl.sample) ? <p className="text-[12px] text-amber-700">Demo note: uploaded files are not parsed in this POC. Results shown use the sample dataset.</p> : null}
          </div>
          <Card title="What the AI checks">
            <ul className="space-y-3 text-[13px] text-steel">
              {["Product descriptions & specifications", "HS / PCT code suggestions with confidence", "Quantities, units and carton counts", "Gross and net weights", "Declared unit prices and totals", "Invoice ↔ packing list consistency", "Totals vs Bill of Lading"].map((x) => (
                <li key={x} className="flex gap-2"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-accent" /> {x}</li>
              ))}
            </ul>
            <p className="mt-4 rounded-lg bg-slate-50 p-3 text-[11.5px] text-steel">Production design: OCR + layout model + LLM extraction on the FastAPI backend, with every field kept editable and requiring human approval.</p>
          </Card>
        </div>
      )}

      {phase === "running" && (
        <Card className="mx-auto max-w-xl" bodyClass="p-8">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-navy text-white"><Sparkles size={20} /></span>
            <div><div className="text-[15px] font-semibold text-midnight">Analysing documents</div><div className="text-xs text-steel">{ci?.name} · {pl?.name}</div></div>
          </div>
          <div className="mt-6"><Progress value={(step / extractionSteps.length) * 100} tone="accent" /></div>
          <ul className="mt-6 space-y-3">
            {extractionSteps.map((s, i) => (
              <li key={s} className="flex items-center gap-3 text-[13.5px]">
                {i < step ? <CheckCircle2 size={18} className="text-accent" /> : i === step ? <Loader2 size={18} className="animate-spin text-slate" /> : <span className="h-[18px] w-[18px] rounded-full border-2 border-slate-150" />}
                <span className={i <= step ? "text-navy" : "text-silver"}>{s}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {phase === "done" && (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="min-w-0 space-y-6">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {[["Line items", "5"], ["Declared value", usd(sampleInvoice.lines.reduce((a, l) => a + l.amount, 0))], ["Packages (CI / PL)", `${sum(sampleInvoice.lines, "packages")} / ${sum(samplePackingList.lines, "packages")}`], ["Gross kg (CI / PL)", `${num(sum(sampleInvoice.lines, "grossKg"))} / ${num(sum(samplePackingList.lines, "grossKg"))}`]].map(([k, v]) => (
                <div key={k} className="card p-3.5"><div className="text-[11.5px] text-steel">{k}</div><div className="mt-1 text-[16px] font-semibold text-midnight tabular-nums">{v}</div></div>
              ))}
            </div>
            <Card bodyClass="p-0">
              <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
                <Tabs<View> value={view} onChange={setView} tabs={[{ id: "compare", label: "Invoice vs packing list" }, { id: "extracted", label: "Extracted data" }]} />
                {view === "extracted" && <Tabs<"ci" | "pl"> value={which} onChange={setWhich} tabs={[{ id: "ci", label: "Commercial invoice" }, { id: "pl", label: "Packing list" }]} />}
              </div>
              {view === "compare" ? <Comparison /> : <Extracted which={which} />}
            </Card>
          </div>

          <aside className="space-y-4">
            <div className="card overflow-hidden">
              <div className="bg-gradient-to-br from-midnight to-slate p-5 text-white">
                <div className="flex items-center gap-2 text-[13px] font-medium text-offwhite"><Sparkles size={15} /> AI analysis</div>
                <div className="mt-2 text-[15px] font-semibold leading-snug">{findings.filter((f) => f.severity === "high").length} high and {findings.filter((f) => f.severity === "medium").length} medium issues found</div>
                <p className="mt-1.5 text-[12.5px] text-silver">Documents are largely consistent: values match the declared total of USD 54,700 and net weights agree. Resolve the carton mismatch before filing the GD for MHG-24111.</p>
                <div className="mt-3 flex items-center gap-2 text-[11.5px] text-silver">Overall extraction confidence <span className="font-semibold text-white">93%</span></div>
              </div>
              <ul className="divide-y divide-slate-100">
                {findings.map((f) => <FindingItem key={f.id} f={f} />)}
              </ul>
              <div className="border-t border-slate-100 bg-slate-50 p-4">
                <div className="mb-2 flex items-center justify-between text-[12px] text-steel"><span>Reviewed {decided} of {findings.length}</span>{overall && <Badge tone={overall === "approved" ? "green" : overall === "rejected" ? "red" : "amber"}>{overall === "approved" ? "Approved for GD" : overall === "rejected" ? "Rejected" : "Revision requested"}</Badge>}</div>
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => { dispatch({ type: "setDocApproval", key: "overall", value: "revision" }); toast({ title: "Revision requested", body: "Supplier & warehouse notified (demo)", tone: "info" }); }} className="btn-ghost">Request revision</button>
                  <button onClick={() => { dispatch({ type: "setDocApproval", key: "overall", value: "approved" }); toast({ title: "Approved by Muhammad Hassan", body: "Data released to Customs workspace for MHG-24111" }); }} className="btn-accent"><Check size={15} /> Approve</button>
                </div>
                {overall === "approved" && <Link href="/customs?shipment=MHG-24111" className="mt-2 flex items-center justify-center gap-1 text-[12.5px] font-medium text-slate hover:text-accent">Open in Customs workspace <ArrowRight size={13} /></Link>}
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

const sum = (lines: DocLine[], k: "packages" | "grossKg" | "netKg" | "amount") => lines.reduce((a, l) => a + l[k], 0);

function DropZone({ label, slot, onFile }: { label: string; slot: Slot; onFile: (s: Slot) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const take = (f?: File) => f && onFile({ name: f.name, size: `${Math.max(1, Math.round(f.size / 1024))} KB`, sample: false });
  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => { e.preventDefault(); setDrag(false); take(e.dataTransfer.files[0]); }}
      onClick={() => ref.current?.click()}
      className={cn("card flex min-h-[190px] cursor-pointer flex-col items-center justify-center border-2 border-dashed p-6 text-center transition", drag ? "border-accent bg-accent-soft/40" : slot ? "border-accent/40 bg-white" : "border-slate-150 hover:border-silver")}
    >
      <input ref={ref} type="file" accept=".pdf,.jpg,.jpeg,.png,.xlsx,.xls" className="hidden" onChange={(e) => take(e.target.files?.[0])} />
      {slot ? (
        <>
          <span className="grid h-12 w-12 place-items-center rounded-xl bg-accent-soft text-accent-dark"><FileText size={22} /></span>
          <div className="mt-3 text-[13.5px] font-medium text-navy">{slot.name}</div>
          <div className="text-xs text-steel">{label} · {slot.size}{slot.sample ? " · sample" : ""}</div>
          <button onClick={(e) => { e.stopPropagation(); onFile(null); }} className="mt-2 text-xs text-steel hover:text-rose-600">Remove</button>
        </>
      ) : (
        <>
          <span className="grid h-12 w-12 place-items-center rounded-xl bg-slate-100 text-slate"><UploadCloud size={22} /></span>
          <div className="mt-3 text-[13.5px] font-medium text-navy">{label}</div>
          <div className="text-xs text-steel">Drop PDF / image / Excel or click to browse</div>
        </>
      )}
    </div>
  );
}

const flagged = (line: number, field: string) => findings.find((f) => f.line === line && f.field === field && f.packingList !== "—");

function Comparison() {
  const rows: { label: string; key: keyof DocLine; fmt: (v: DocLine) => string; field: string }[] = [
    { label: "Description", key: "description", fmt: (l) => l.description, field: "Description" },
    { label: "Packages", key: "packages", fmt: (l) => `${l.packages} ${l.pkgType}`, field: "Packages" },
    { label: "Quantity", key: "qty", fmt: (l) => `${num(l.qty)} ${l.unit}`, field: "Quantity" },
    { label: "Gross weight", key: "grossKg", fmt: (l) => `${num(l.grossKg)} kg`, field: "Gross weight" },
    { label: "Net weight", key: "netKg", fmt: (l) => `${num(l.netKg)} kg`, field: "Net weight" },
  ];
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead className="bg-slate-50/60"><tr><th className="th w-10">#</th><th className="th">Field</th><th className="th">Commercial invoice</th><th className="th">Packing list</th><th className="th">Result</th></tr></thead>
        <tbody>
          {sampleInvoice.lines.map((ciLine, idx) => {
            const plLine = samplePackingList.lines[idx];
            return rows.map((r, j) => {
              const diff = r.fmt(ciLine) !== r.fmt(plLine);
              const f = flagged(ciLine.no, r.field);
              return (
                <tr key={`${ciLine.no}-${r.key}`} className={cn(j === 0 && "border-t-2 border-slate-150", diff && "bg-rose-50/70")}>
                  <td className="td align-top font-semibold text-steel">{j === 0 ? ciLine.no : ""}</td>
                  <td className="td text-[12.5px] text-steel">{r.label}</td>
                  <td className={cn("td whitespace-normal text-[13px]", diff && "font-medium text-rose-800")}>{r.fmt(ciLine)}</td>
                  <td className={cn("td whitespace-normal text-[13px]", diff && "font-medium text-rose-800")}>{r.fmt(plLine)}</td>
                  <td className="td">{diff ? <Badge tone={f?.severity === "high" ? "red" : "amber"} dot>Mismatch</Badge> : <span className="flex items-center gap-1 text-[12px] text-emerald-600"><Check size={14} /> Match</span>}</td>
                </tr>
              );
            });
          })}
          <tr className="border-t-2 border-slate-150 bg-slate-50 font-semibold">
            <td className="td" /><td className="td text-[12.5px]">Totals</td>
            <td className="td text-[13px]">{sum(sampleInvoice.lines, "packages")} pkgs · {num(sum(sampleInvoice.lines, "grossKg"))} kg</td>
            <td className="td text-[13px]">{sum(samplePackingList.lines, "packages")} pkgs · {num(sum(samplePackingList.lines, "grossKg"))} kg</td>
            <td className="td"><Badge tone="amber">B/L: 690 pkgs · 16,200 kg</Badge></td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function Extracted({ which }: { which: "ci" | "pl" }) {
  const doc = which === "ci" ? sampleInvoice : samplePackingList;
  const h = doc.header;
  return (
    <div>
      <div className="grid gap-x-6 gap-y-3 border-b border-slate-100 p-4 text-[13px] sm:grid-cols-2 lg:grid-cols-4">
        {[["Document no.", h.number], ["Date", h.date], ["Supplier", h.supplier], ["Consignee", h.consignee], ["Incoterm", h.incoterm], ["Currency", h.currency], ["Port of loading", h.portOfLoading], ["Port of discharge", h.portOfDischarge]].map(([k, v]) => (
          <div key={k}><div className="text-[11px] text-steel">{k}</div><div className="font-medium text-navy">{v}</div></div>
        ))}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-50/60"><tr><th className="th">#</th><th className="th">Product description</th><th className="th">HS/PCT suggestion</th><th className="th text-right">Qty</th><th className="th text-right">Cartons</th><th className="th text-right">Gross kg</th><th className="th text-right">Net kg</th>{which === "ci" && <><th className="th text-right">Unit USD</th><th className="th text-right">Value USD</th></>}</tr></thead>
          <tbody className="divide-y divide-slate-100">
            {doc.lines.map((l) => (
              <tr key={l.no}>
                <td className="td text-steel">{l.no}</td>
                <td className="td whitespace-normal">{l.description}</td>
                <td className="td">
                  <div className="font-mono text-[12.5px]">{l.hs}</div>
                  <div className="mt-0.5 flex items-center gap-1.5"><span className={cn("text-[11px] font-medium", l.hsConfidence >= 0.85 ? "text-emerald-600" : "text-amber-600")}>{Math.round(l.hsConfidence * 100)}%</span>{l.hsAlt && <span className="text-[11px] text-steel">alt {l.hsAlt}</span>}</div>
                </td>
                <td className="td text-right tabular-nums">{num(l.qty)} <span className="text-xs text-steel">{l.unit}</span></td>
                <td className="td text-right tabular-nums">{l.packages}</td>
                <td className="td text-right tabular-nums">{num(l.grossKg)}</td>
                <td className="td text-right tabular-nums">{num(l.netKg)}</td>
                {which === "ci" && <><td className="td text-right tabular-nums">{l.unitPrice.toFixed(2)}</td><td className="td text-right font-medium tabular-nums">{num(l.amount)}</td></>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t border-slate-100 px-4 py-3 text-[11.5px] text-steel">HS/PCT codes are AI suggestions for review only. Verify against the current Pakistan Customs Tariff before filing.</p>
    </div>
  );
}

function FindingItem({ f }: { f: Finding }) {
  const { state, dispatch } = useStore();
  const status = state.docApprovals[f.id];
  return (
    <li className="p-4">
      <div className="flex items-start gap-2.5">
        <AlertTriangle size={16} className={cn("mt-0.5 shrink-0", f.severity === "high" ? "text-rose-600" : f.severity === "medium" ? "text-amber-500" : "text-steel")} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5"><span className="text-[13px] font-medium text-navy">{f.title}</span><Badge tone={f.severity === "high" ? "red" : f.severity === "medium" ? "amber" : "grey"}>{f.severity}</Badge></div>
          {f.packingList !== "—" && <div className="mt-1 text-[12px] text-steel">CI <span className="font-medium text-navy">{f.invoice}</span> vs PL <span className="font-medium text-navy">{f.packingList}</span></div>}
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-steel">{f.explanation}</p>
          <p className="mt-1.5 text-[12.5px] text-navy"><span className="font-medium">Suggested action:</span> {f.action}</p>
          {status ? (
            <div className="mt-2 flex items-center gap-2">
              <Badge tone={status === "approved" ? "green" : "red"} dot>{status === "approved" ? "Accepted by reviewer" : "Dismissed"}</Badge>
              <button onClick={() => dispatch({ type: "setDocApproval", key: f.id, value: status === "approved" ? "rejected" : "approved" })} className="text-[11.5px] text-steel hover:text-navy">Undo</button>
            </div>
          ) : (
            <div className="mt-2.5 flex gap-2">
              <button onClick={() => dispatch({ type: "setDocApproval", key: f.id, value: "approved" })} className="btn-ghost btn-sm !h-7"><Check size={13} className="text-accent" /> Accept</button>
              <button onClick={() => dispatch({ type: "setDocApproval", key: f.id, value: "rejected" })} className="btn-ghost btn-sm !h-7"><X size={13} className="text-rose-500" /> Dismiss</button>
            </div>
          )}
        </div>
      </div>
    </li>
  );
}
