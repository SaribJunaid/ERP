"use client";
import { useState } from "react";
import { Copy, PlugZap, CircleDashed, CheckCircle2, Lock, Server, Database, ScanText, Landmark, Ship, MessageCircle, ExternalLink, AlertTriangle } from "lucide-react";
import { useStore } from "@/lib/store";
import { Card, PageHeader, Badge } from "@/components/ui";
import { cn } from "@/lib/format";

const TEMPLATES = [
  { name: "shipment_status_update", category: "UTILITY", lang: "en", body: "Dear {{1}}, your shipment {{2}} status is now {{3}}. {{4}}" },
  { name: "container_arrived", category: "UTILITY", lang: "en", body: "Container {{1}} has arrived at {{2}}. IGM {{3}}." },
  { name: "invoice_ready", category: "UTILITY", lang: "en", body: "Invoice {{1}} of PKR {{2}} is attached. Due {{3}}." },
  { name: "payment_reminder", category: "UTILITY", lang: "en", body: "Reminder: PKR {{1}} is overdue on your account." },
  { name: "shipment_status_update_ur", category: "UTILITY", lang: "ur", body: "محترم {{1}}، آپ کی شپمنٹ {{2}} کی حیثیت: {{3}}" },
];

const CHECKLIST = [
  "Meta Business Manager verified for MH Custom Global Solution",
  "WhatsApp Business Account (WABA) created",
  "Dedicated business phone number registered & display name approved",
  "Permanent System User access token generated (stored server-side only)",
  "FastAPI backend deployed with HTTPS webhook endpoint",
  "Webhook subscribed to messages & message status fields",
  "Message templates submitted and approved by Meta",
  "Customer opt-in recorded for proactive notifications",
];

export default function IntegrationsPage() {
  const { toast } = useStore();
  const [form, setForm] = useState({ phoneId: "", wabaId: "", token: "", verify: "mh-demo-verify-token" });
  const webhook = "https://api.your-domain.com/api/v1/whatsapp/webhook";

  return (
    <div className="animate-fadeIn">
      <PageHeader title="Integrations" subtitle="Connection settings for external services. In this POC every integration is simulated." />

      <div className="mb-6 overflow-hidden rounded-xl border-2 border-dashed border-amber-400 bg-amber-50">
        <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-white text-amber-600 ring-1 ring-amber-200"><MessageCircle size={22} /></span>
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[16px] font-semibold text-amber-950">Meta WhatsApp Cloud API</h2>
              <span className="rounded-md bg-amber-500 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">Demo</span>
              <span className="rounded-md bg-rose-600 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">Not connected</span>
            </div>
            <p className="mt-1 text-[13px] text-amber-900">No real WhatsApp messages are sent or received. Conversations in the WhatsApp workspace are simulated locally in the browser to demonstrate the workflow.</p>
          </div>
          <button onClick={() => toast({ title: "Demo mode — no request sent", body: "Connection tests run from the backend once credentials are configured.", tone: "warning" })} className="btn-ghost shrink-0"><PlugZap size={15} /> Test connection</button>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card title="Cloud API credentials" subtitle="Will be stored encrypted on the FastAPI backend — never in the browser" action={<Badge tone="red" dot>Not configured</Badge>}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Phone Number ID" value={form.phoneId} onChange={(v) => setForm({ ...form, phoneId: v })} placeholder="e.g. 1098xxxxxxxxxxx" />
              <Field label="WhatsApp Business Account ID" value={form.wabaId} onChange={(v) => setForm({ ...form, wabaId: v })} placeholder="e.g. 2231xxxxxxxxxxx" />
              <div className="sm:col-span-2"><Field label="Permanent access token" value={form.token} onChange={(v) => setForm({ ...form, token: v })} placeholder="Configured on server (env: WHATSAPP_ACCESS_TOKEN)" type="password" disabled hint={<span className="flex items-center gap-1"><Lock size={11} /> Disabled in demo: tokens must never be entered into a public frontend.</span>} /></div>
              <Field label="Graph API version" value="v2x.0 (set at deploy)" onChange={() => {}} disabled />
              <Field label="Business display name" value="MH Custom Global Solution" onChange={() => {}} disabled />
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <button disabled className="btn-primary" title="Not available in demo">Save & connect</button>
              <span className="self-center text-[12px] text-steel">Connecting requires the production backend.</span>
            </div>
          </Card>

          <Card title="Webhook" subtitle="Inbound messages and delivery statuses from Meta">
            <div className="space-y-4">
              <div>
                <span className="label">Callback URL</span>
                <div className="mt-1.5 flex gap-2"><input readOnly value={webhook} className="input font-mono text-[12.5px]" /><button onClick={() => { navigator.clipboard?.writeText(webhook); toast({ title: "Copied", body: "Callback URL copied", tone: "info" }); }} className="btn-ghost shrink-0"><Copy size={14} /></button></div>
              </div>
              <Field label="Verify token" value={form.verify} onChange={(v) => setForm({ ...form, verify: v })} />
              <div className="flex flex-wrap gap-2 text-[12px]">{["messages", "message_status", "message_template_status_update"].map((f) => <span key={f} className="rounded-md bg-slate-100 px-2 py-1 font-mono text-steel">{f}</span>)}</div>
              <div className="flex items-center gap-2 rounded-lg bg-slate-50 p-3 text-[12.5px] text-steel"><CircleDashed size={15} /> Last webhook event: <strong className="text-navy">none — not connected</strong></div>
            </div>
          </Card>

          <Card title="Message templates" subtitle="Required by Meta for business-initiated notifications" bodyClass="p-0 overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50/60"><tr><th className="th">Template</th><th className="th">Category</th><th className="th">Lang</th><th className="th">Body</th><th className="th">Meta status</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {TEMPLATES.map((t) => (
                  <tr key={t.name}><td className="td font-mono text-[12.5px]">{t.name}</td><td className="td text-[12.5px]">{t.category}</td><td className="td text-[12.5px] uppercase">{t.lang}</td><td className="td max-w-[320px] truncate text-[12.5px] text-steel" dir="auto">{t.body}</td><td className="td"><Badge>Draft · not submitted</Badge></td></tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Go-live checklist">
            <ul className="space-y-3">
              {CHECKLIST.map((c) => <li key={c} className="flex gap-2.5 text-[13px] text-steel"><CircleDashed size={16} className="mt-0.5 shrink-0 text-silver" /> {c}</li>)}
            </ul>
            <a href="https://developers.facebook.com/docs/whatsapp/cloud-api" target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1 text-[12.5px] font-medium text-slate hover:text-accent">Meta Cloud API documentation <ExternalLink size={12} /></a>
          </Card>

          <Card title="Other integrations" bodyClass="p-0">
            <ul className="divide-y divide-slate-100">
              {[
                { icon: Server, name: "FastAPI backend", desc: "REST API, auth, business logic", status: "Planned" },
                { icon: Database, name: "PostgreSQL", desc: "Shipments, customs, accounts", status: "Planned" },
                { icon: ScanText, name: "OCR / LLM extraction", desc: "Invoice & packing list parsing", status: "Simulated" },
                { icon: Landmark, name: "Pakistan Single Window (PSW)", desc: "GD filing & duty payment", status: "Not integrated" },
                { icon: Ship, name: "Carrier tracking APIs", desc: "Vessel & container events", status: "Planned" },
              ].map((x) => {
                const Icon = x.icon;
                return (
                  <li key={x.name} className="flex items-center gap-3 px-5 py-3">
                    <span className="grid h-9 w-9 place-items-center rounded-lg bg-slate-100 text-slate"><Icon size={16} /></span>
                    <div className="min-w-0 flex-1"><div className="text-[13px] font-medium text-navy">{x.name}</div><div className="text-[11.5px] text-steel">{x.desc}</div></div>
                    <Badge tone={x.status === "Simulated" ? "amber" : "grey"}>{x.status}</Badge>
                  </li>
                );
              })}
            </ul>
          </Card>

          <div className="flex gap-2.5 rounded-xl border border-slate-150 bg-white p-4 text-[12.5px] text-steel">
            <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-500" />
            Customer data shown across this demo is fictional. Phone numbers are sample values and are never contacted.
          </div>
          <div className="flex items-center gap-2 text-[12px] text-steel"><CheckCircle2 size={14} className="text-accent" /> Frontend architecture is ready: see <code className="rounded bg-slate-100 px-1">src/lib/integrations/whatsapp.ts</code></div>
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, placeholder, type = "text", disabled, hint }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; type?: string; disabled?: boolean; hint?: React.ReactNode }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <input type={type} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={cn("input mt-1.5", disabled && "cursor-not-allowed bg-slate-50 text-steel")} />
      {hint && <span className="mt-1 block text-[11px] text-steel">{hint}</span>}
    </label>
  );
}
