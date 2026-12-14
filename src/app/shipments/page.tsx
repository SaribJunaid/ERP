"use client";
import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Download, Plus, ChevronRight } from "lucide-react";
import { useStore } from "@/lib/store";
import { customers } from "@/data/customers";
import { STAGES, type Shipment } from "@/lib/types";
import { Card, PageHeader, StatusBadge, Tabs, SearchInput, Modal, Empty } from "@/components/ui";
import { fmtDate, num, cn, demoNow, addDays } from "@/lib/format";

type Filter = "all" | "china" | "transit" | "port" | "done" | "delayed";
const filterFn: Record<Filter, (s: Shipment) => boolean> = {
  all: () => true,
  china: (s) => s.stageIndex <= 1,
  transit: (s) => s.stageIndex === 2 || s.stageIndex === 3,
  port: (s) => s.stageIndex === 4 || s.stageIndex === 5,
  done: (s) => s.stageIndex >= 6,
  delayed: (s) => s.delayDays > 0 && s.stageIndex < 7,
};

function ShipmentsInner() {
  const { state, dispatch, toast } = useStore();
  const router = useRouter();
  const params = useSearchParams();
  const initialStatus = params.get("status");
  const initialStage = params.get("stage") as Filter | null;
  const [filter, setFilter] = useState<Filter>(initialStage && initialStage in filterFn ? initialStage : "all");
  const [status, setStatus] = useState<string>(initialStatus ?? "");
  const [port, setPort] = useState("");
  const [q, setQ] = useState("");
  const [creating, setCreating] = useState(false);

  const rows = useMemo(() => {
    const t = q.toLowerCase();
    return state.shipments
      .filter(filterFn[filter])
      .filter((s) => !status || STAGES[s.stageIndex] === status)
      .filter((s) => !port || s.pod.startsWith(port))
      .filter((s) => !t || [s.id, s.container, s.vessel, s.commodity, s.blNo, s.originCity, customers.find((c) => c.id === s.customerId)?.company].join(" ").toLowerCase().includes(t))
      .sort((a, b) => b.id.localeCompare(a.id));
  }, [state.shipments, filter, status, port, q]);

  const exportCsv = () => {
    const head = ["Shipment ID", "Customer", "Commodity", "Origin", "POL", "POD", "Container", "Vessel", "Departure", "ETA", "Status", "Cartons", "Weight (kg)"];
    const lines = rows.map((s) => [s.id, customers.find((c) => c.id === s.customerId)?.company, s.commodity, s.originCity, s.pol, s.pod, s.container, `${s.vessel} ${s.voyage}`, s.departure.slice(0, 10), s.eta.slice(0, 10), STAGES[s.stageIndex], s.cartons, s.weightKg].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","));
    const blob = new Blob([[head.join(","), ...lines].join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "mh-shipments-demo.csv";
    a.click();
    toast({ title: "Export ready", body: `${rows.length} shipments exported to CSV` });
  };

  const count = (f: Filter) => state.shipments.filter(filterFn[f]).length;

  return (
    <div className="animate-fadeIn">
      <PageHeader
        title="Shipments"
        subtitle="China → Pakistan consignments across Karachi Port and Port Qasim"
        actions={
          <>
            <button onClick={exportCsv} className="btn-ghost"><Download size={16} /> Export</button>
            <button onClick={() => setCreating(true)} className="btn-primary"><Plus size={16} /> New shipment</button>
          </>
        }
      />
      <Card bodyClass="p-0">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 xl:flex-row xl:items-center">
          <Tabs<Filter>
            value={filter}
            onChange={(v) => { setFilter(v); setStatus(""); }}
            tabs={[
              { id: "all", label: "All", count: count("all") },
              { id: "china", label: "In China", count: count("china") },
              { id: "transit", label: "In transit", count: count("transit") },
              { id: "port", label: "At port / customs", count: count("port") },
              { id: "done", label: "Cleared & delivered", count: count("done") },
              { id: "delayed", label: "Delayed", count: count("delayed") },
            ]}
          />
          <div className="flex flex-1 flex-col gap-2 sm:flex-row xl:justify-end">
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="input sm:w-44">
              <option value="">All statuses</option>
              {STAGES.map((s) => <option key={s}>{s}</option>)}
            </select>
            <select value={port} onChange={(e) => setPort(e.target.value)} className="input sm:w-40">
              <option value="">All ports</option>
              <option value="Karachi">Karachi Port</option>
              <option value="Port Qasim">Port Qasim</option>
            </select>
            <SearchInput value={q} onChange={setQ} placeholder="ID, container, vessel, customer…" className="sm:w-72" />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-slate-100 bg-slate-50/60">
              <tr>
                <th className="th">Shipment</th><th className="th">Customer</th><th className="th">Route</th><th className="th">Container</th><th className="th">Vessel</th><th className="th">Departure</th><th className="th">ETA</th><th className="th">Status</th><th className="th text-right">Cargo</th><th className="th" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((s) => {
                const c = customers.find((x) => x.id === s.customerId)!;
                return (
                  <tr key={s.id} onClick={() => router.push(`/shipments/${s.id}`)} className="group cursor-pointer transition hover:bg-slate-50">
                    <td className="td"><div className="font-medium">{s.id}</div><div className="max-w-[200px] truncate text-xs text-steel">{s.commodity}</div></td>
                    <td className="td"><div>{c.company}</div><div className="text-xs text-steel">{c.city}</div></td>
                    <td className="td"><div className="text-[13px]">{s.pol}</div><div className="text-xs text-steel">→ {s.pod}</div></td>
                    <td className="td"><div className="font-mono text-[12.5px]">{s.container}</div><div className="text-xs text-steel">{s.containerType} · {s.shippingLine}</div></td>
                    <td className="td text-[13px]">{s.vessel}<div className="text-xs text-steel">V.{s.voyage}</div></td>
                    <td className="td text-[13px]">{fmtDate(s.departure)}</td>
                    <td className="td text-[13px]">{fmtDate(s.eta)}{s.delayDays > 0 && <div className="text-[11px] text-rose-600">+{s.delayDays} days</div>}</td>
                    <td className="td"><StatusBadge stage={s.stageIndex} delayed={s.delayDays > 0} /></td>
                    <td className="td text-right text-[13px] tabular-nums">{num(s.cartons)} ctns<div className="text-xs text-steel">{num(s.weightKg)} kg</div></td>
                    <td className="td"><ChevronRight size={16} className="text-silver transition group-hover:translate-x-0.5 group-hover:text-navy" /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {rows.length === 0 && <Empty title="No shipments match" body="Try clearing filters or searching by container number." />}
        </div>
        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs text-steel">
          <span>Showing {rows.length} of {state.shipments.length} shipments</span>
          <span className={cn("hidden sm:inline")}>Click a row to open the shipment profile</span>
        </div>
      </Card>

      <NewShipmentModal
        open={creating}
        onClose={() => setCreating(false)}
        onCreate={(s) => { dispatch({ type: "addShipment", shipment: s }); toast({ title: "Shipment booked", body: `${s.id} created for ${customers.find((c) => c.id === s.customerId)?.company}` }); setCreating(false); }}
        nextId={`MHG-${24101 + state.shipments.length}`}
      />
    </div>
  );
}

function NewShipmentModal({ open, onClose, onCreate, nextId }: { open: boolean; onClose: () => void; onCreate: (s: Shipment) => void; nextId: string }) {
  const [f, setF] = useState({ customerId: "C-1001", commodity: "", originCity: "Yiwu, Zhejiang", pol: "Ningbo", pod: "Karachi Port (KICT)", containerType: "40HC", cartons: "500", weightKg: "12000" });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const submit = () => {
    const dep = addDays(demoNow().toISOString(), 14);
    const isQasim = f.pod.startsWith("Port Qasim");
    onCreate({
      id: nextId, customerId: f.customerId, commodity: f.commodity || "General merchandise", originCity: f.originCity,
      warehouse: f.originCity.startsWith("Guangzhou") || f.originCity.startsWith("Foshan") ? "MH Guangzhou Baiyun Warehouse" : "MH Yiwu Consolidation Warehouse",
      pol: f.pol, pod: f.pod as Shipment["pod"], container: "Pending allocation", containerType: f.containerType as Shipment["containerType"],
      shippingLine: "TBC", vessel: "TBC", voyage: "—", blNo: "Pending", departure: dep, eta: addDays(dep, 20), originalEta: addDays(dep, 20), stageIndex: 0,
      cartons: Number(f.cartons) || 0, weightKg: Number(f.weightKg) || 0, netWeightKg: Math.round((Number(f.weightKg) || 0) * 0.92), cbm: Math.round((Number(f.cartons) || 0) * 0.065 * 10) / 10,
      valueUsd: 25000, delayDays: 0, location: "Booking received",
      customs: { stage: "Not started", collectorate: isQasim ? "Collectorate of Customs Appraisement, Port Qasim" : "Collectorate of Customs Appraisement (East/West), Karachi" },
    });
  };
  return (
    <Modal open={open} onClose={onClose} title={`New shipment · ${nextId}`} footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={submit}>Create booking</button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="sm:col-span-2"><span className="label">Customer</span><select className="input mt-1.5" value={f.customerId} onChange={set("customerId")}>{customers.map((c) => <option key={c.id} value={c.id}>{c.company} — {c.city}</option>)}</select></label>
        <label className="sm:col-span-2"><span className="label">Commodity</span><input className="input mt-1.5" placeholder="e.g. Ceramic floor tiles" value={f.commodity} onChange={set("commodity")} /></label>
        <label><span className="label">Origin</span><select className="input mt-1.5" value={f.originCity} onChange={set("originCity")}>{["Yiwu, Zhejiang", "Guangzhou, Guangdong", "Foshan, Guangdong", "Shenzhen, Guangdong", "Ningbo, Zhejiang", "Shanghai"].map((o) => <option key={o}>{o}</option>)}</select></label>
        <label><span className="label">Port of loading</span><select className="input mt-1.5" value={f.pol} onChange={set("pol")}>{["Ningbo", "Shanghai", "Shenzhen (Yantian)", "Guangzhou (Nansha)"].map((o) => <option key={o}>{o}</option>)}</select></label>
        <label><span className="label">Port of discharge</span><select className="input mt-1.5" value={f.pod} onChange={set("pod")}>{["Karachi Port (KICT)", "Karachi Port (SAPT)", "Karachi Port (PICT)", "Port Qasim (QICT)"].map((o) => <option key={o}>{o}</option>)}</select></label>
        <label><span className="label">Equipment</span><select className="input mt-1.5" value={f.containerType} onChange={set("containerType")}>{["40HC", "20GP", "LCL"].map((o) => <option key={o}>{o}</option>)}</select></label>
        <label><span className="label">Cartons</span><input className="input mt-1.5" type="number" value={f.cartons} onChange={set("cartons")} /></label>
        <label><span className="label">Gross weight (kg)</span><input className="input mt-1.5" type="number" value={f.weightKg} onChange={set("weightKg")} /></label>
      </div>
    </Modal>
  );
}

export default function ShipmentsPage() {
  return <Suspense><ShipmentsInner /></Suspense>;
}
