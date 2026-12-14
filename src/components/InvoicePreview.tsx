"use client";
import { Anchor } from "lucide-react";
import type { Invoice } from "@/lib/types";
import { customers } from "@/data/customers";
import { fmtDate, pkr } from "@/lib/format";
import { Modal, DemoTag } from "@/components/ui";

export function InvoicePreview({ invoice, onClose, footer }: { invoice: Invoice | null; onClose: () => void; footer?: React.ReactNode }) {
  if (!invoice) return null;
  const c = customers.find((x) => x.id === invoice.customerId)!;
  const bal = invoice.amount - invoice.paid;
  return (
    <Modal open={!!invoice} onClose={onClose} title={`Invoice ${invoice.id}`} wide footer={footer}>
      <div className="rounded-xl border border-slate-150 p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-lg bg-midnight text-white"><Anchor size={18} /></span>
            <div>
              <div className="font-semibold text-midnight">MH Custom Global Solution</div>
              <div className="text-xs text-steel">Customs Clearing & Forwarding · Karachi</div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-lg font-semibold tracking-tight text-midnight">INVOICE</div>
            <div className="text-xs text-steel">{invoice.id}</div>
            <DemoTag className="mt-1">Demo document</DemoTag>
          </div>
        </div>
        <div className="mt-6 grid gap-4 text-[13px] sm:grid-cols-3">
          <div><div className="label">Bill to</div><div className="mt-1 font-medium text-navy">{c.company}</div><div className="text-steel">{c.address}</div><div className="text-steel">NTN {c.ntn}</div></div>
          <div><div className="label">Shipment</div><div className="mt-1 text-navy">{invoice.shipmentId}</div><div className="text-steel">{invoice.kind}</div></div>
          <div className="sm:text-right"><div className="label">Dates</div><div className="mt-1 text-navy">Issued {fmtDate(invoice.date)}</div><div className="text-steel">Due {fmtDate(invoice.due)}</div></div>
        </div>
        <table className="mt-6 w-full text-[13px]">
          <thead><tr className="border-b border-slate-150"><th className="py-2 text-left font-medium text-steel">Description</th><th className="py-2 text-right font-medium text-steel">Amount</th></tr></thead>
          <tbody>
            {invoice.lines.map((l) => <tr key={l.label} className="border-b border-slate-100"><td className="py-2.5 text-navy">{l.label}</td><td className="py-2.5 text-right tabular-nums">{pkr(l.amount)}</td></tr>)}
          </tbody>
        </table>
        <div className="ml-auto mt-4 w-full max-w-xs space-y-1.5 text-[13px]">
          <div className="flex justify-between"><span className="text-steel">Total</span><span className="font-semibold tabular-nums">{pkr(invoice.amount)}</span></div>
          <div className="flex justify-between"><span className="text-steel">Received</span><span className="tabular-nums">{pkr(invoice.paid)}</span></div>
          <div className="flex justify-between border-t border-slate-150 pt-1.5"><span className="font-medium text-navy">Balance due</span><span className={bal > 0 ? "font-semibold text-rose-600" : "font-semibold text-emerald-600"}>{pkr(bal)}</span></div>
        </div>
        <p className="mt-6 text-[11px] text-silver">Duty & taxes shown are illustrative demo values and do not reflect actual Pakistan Customs assessments.</p>
      </div>
    </Modal>
  );
}
