"use client";
import { Database, ShieldCheck, Sparkles, Workflow } from "lucide-react";
import { AssistantChat } from "@/components/assistant/AssistantChat";
import { Card, PageHeader, DemoTag } from "@/components/ui";

export default function AssistantPage() {
  return (
    <div className="animate-fadeIn">
      <PageHeader eyebrow="AI Workspace" title="AI Assistant" subtitle="Ask management questions in plain language. Answers are computed from ERP records, with the queries shown." actions={<DemoTag>Simulated AI</DemoTag>} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="card h-[calc(100vh-220px)] min-h-[560px] overflow-hidden"><AssistantChat /></div>
        <div className="space-y-4">
          <Card bodyClass="p-5">
            <div className="flex gap-3"><Database size={18} className="mt-0.5 shrink-0 text-accent" /><div className="text-[13px] text-steel"><div className="mb-1 font-medium text-navy">Grounded in ERP data</div>Every number comes from shipments, customs, invoices, payments and expenses in the mock database — expand “data sources” under any answer.</div></div>
          </Card>
          <Card bodyClass="p-5">
            <div className="flex gap-3"><Workflow size={18} className="mt-0.5 shrink-0 text-slate" /><div className="text-[13px] text-steel"><div className="mb-1 font-medium text-navy">Production design</div>An LLM translates questions into calls to read-only FastAPI endpoints (text-to-query with an allow-list), then summarises the results.</div></div>
          </Card>
          <Card bodyClass="p-5">
            <div className="flex gap-3"><ShieldCheck size={18} className="mt-0.5 shrink-0 text-slate" /><div className="text-[13px] text-steel"><div className="mb-1 font-medium text-navy">Role-based access</div>Management sees company-wide figures; staff only see their assigned shipments and customers.</div></div>
          </Card>
          <Card bodyClass="p-5">
            <div className="flex gap-3"><Sparkles size={18} className="mt-0.5 shrink-0 text-slate" /><div className="text-[13px] text-steel"><div className="mb-1 font-medium text-navy">Also try</div>“MHG-24108”, “Pak Solar”, “containers in transit”, “most profitable shipments”.</div></div>
          </Card>
        </div>
      </div>
    </div>
  );
}
