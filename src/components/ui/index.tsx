"use client";
import React, { useEffect } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/format";
import { STAGES } from "@/lib/types";

export function PageHeader({ title, subtitle, actions, eyebrow }: { title: string; subtitle?: string; actions?: React.ReactNode; eyebrow?: string }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <div className="label mb-1.5">{eyebrow}</div>}
        <h1 className="text-[22px] font-semibold tracking-tight text-midnight">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-steel">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ className, children, title, action, subtitle, bodyClass }: { className?: string; children: React.ReactNode; title?: React.ReactNode; subtitle?: string; action?: React.ReactNode; bodyClass?: string }) {
  return (
    <section className={cn("card", className)}>
      {title && (
        <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
          <div>
            <h2 className="text-[14px] font-semibold text-midnight">{title}</h2>
            {subtitle && <p className="text-xs text-steel">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={bodyClass ?? "p-5"}>{children}</div>
    </section>
  );
}

type Tone = "green" | "amber" | "red" | "grey" | "blue" | "navy";
const tones: Record<Tone, string> = {
  green: "bg-emerald-50 text-emerald-700 ring-emerald-600/15",
  amber: "bg-amber-50 text-amber-700 ring-amber-600/20",
  red: "bg-rose-50 text-rose-700 ring-rose-600/15",
  grey: "bg-slate-100 text-steel ring-steel/15",
  blue: "bg-sky-50 text-sky-700 ring-sky-600/15",
  navy: "bg-navy text-white ring-navy",
};

export function Badge({ tone = "grey", children, dot, className }: { tone?: Tone; children: React.ReactNode; dot?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[11.5px] font-medium ring-1 ring-inset", tones[tone], className)}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />}
      {children}
    </span>
  );
}

export function stageTone(i: number, delayed?: boolean): Tone {
  if (delayed && i < 7) return "red";
  if (i >= 6) return "green";
  if (i === 4 || i === 5) return "amber";
  if (i >= 2) return "blue";
  return "grey";
}

export function StatusBadge({ stage, delayed }: { stage: number; delayed?: boolean }) {
  return (
    <Badge tone={stageTone(stage, delayed)} dot>
      {STAGES[stage]}
      {delayed && stage < 7 ? " · Delayed" : ""}
    </Badge>
  );
}

export function Modal({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; footer?: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    if (open) window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-midnight/40 p-0 backdrop-blur-[2px] sm:items-center sm:p-4" onClick={onClose}>
      <div className={cn("w-full animate-fadeIn rounded-t-2xl bg-white shadow-pop sm:rounded-2xl", wide ? "max-w-3xl" : "max-w-lg")} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h3 className="text-[15px] font-semibold text-midnight">{title}</h3>
          <button onClick={onClose} className="rounded-md p-1 text-steel hover:bg-slate-100" aria-label="Close"><X size={18} /></button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange, className }: { tabs: { id: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void; className?: string }) {
  return (
    <div className={cn("flex gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1", className)}>
      {tabs.map((t) => (
        <button
          key={t.id}
          onClick={() => onChange(t.id)}
          className={cn(
            "flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-medium transition",
            value === t.id ? "bg-white text-midnight shadow-card" : "text-steel hover:text-navy",
          )}
        >
          {t.label}
          {t.count !== undefined && <span className={cn("rounded-full px-1.5 text-[11px]", value === t.id ? "bg-slate-100 text-navy" : "bg-white/70 text-steel")}>{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Kpi({ label, value, sub, icon, trend, tone = "default", onClick }: { label: string; value: string; sub?: string; icon: React.ReactNode; trend?: { value: string; up: boolean; good?: boolean }; tone?: "default" | "warn" | "alert"; onClick?: () => void }) {
  return (
    <button onClick={onClick} className="card group flex h-full flex-col justify-between p-4 text-left transition hover:-translate-y-px hover:shadow-pop">
      <div className="flex items-start justify-between">
        <span className="text-[12.5px] font-medium text-steel">{label}</span>
        <span className={cn("grid h-8 w-8 place-items-center rounded-lg", tone === "alert" ? "bg-rose-50 text-rose-600" : tone === "warn" ? "bg-amber-50 text-amber-600" : "bg-slate-100 text-slate")}>{icon}</span>
      </div>
      <div className="mt-3">
        <div className="text-[24px] font-semibold leading-none tracking-tight text-midnight tabular-nums">{value}</div>
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-steel">
          {trend && <span className={cn("whitespace-nowrap font-medium", (trend.good ?? trend.up) ? "text-emerald-600" : "text-rose-600")}>{trend.up ? "▲" : "▼"} {trend.value}</span>}
          {sub && <span className="truncate">{sub}</span>}
        </div>
      </div>
    </button>
  );
}

export function SearchInput({ value, onChange, placeholder, className }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string }) {
  return (
    <div className={cn("relative", className)}>
      <svg className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-silver" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></svg>
      <input className="input pl-9" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  );
}

export function Avatar({ name, size = 36, className, tone = "slate" }: { name: string; size?: number; className?: string; tone?: "slate" | "accent" | "light" }) {
  const initials = name.replace(/[^A-Za-z ]/g, "").split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
  const palette = ["#253745", "#4A5C6A", "#11212D", "#3B5566", "#2F4858"];
  const bg = tone === "accent" ? "#1F9D6B" : tone === "light" ? "#E3E7E7" : palette[name.length % palette.length];
  return (
    <span className={cn("grid shrink-0 place-items-center rounded-full font-semibold", tone === "light" ? "text-navy" : "text-white", className)} style={{ width: size, height: size, background: bg, fontSize: size * 0.36 }}>
      {initials}
    </span>
  );
}

export function DemoTag({ children = "Simulated", className }: { children?: React.ReactNode; className?: string }) {
  return <span className={cn("inline-flex items-center gap-1 rounded border border-dashed border-amber-400/70 bg-amber-50 px-1.5 py-px text-[10.5px] font-semibold uppercase tracking-wide text-amber-700", className)}>{children}</span>;
}

export function Empty({ title, body }: { title: string; body?: string }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-3 h-10 w-10 rounded-full bg-slate-100" />
      <div className="text-sm font-medium text-navy">{title}</div>
      {body && <div className="mt-1 max-w-xs text-xs text-steel">{body}</div>}
    </div>
  );
}

export function Progress({ value, tone = "navy" }: { value: number; tone?: "navy" | "accent" | "amber" | "red" }) {
  const c = { navy: "bg-slate", accent: "bg-accent", amber: "bg-amber-500", red: "bg-rose-500" }[tone];
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
      <div className={cn("h-full rounded-full transition-all duration-500", c)} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

/** Render WhatsApp-style *bold* and _italic_ formatting. */
export function WaText({ text }: { text: string }) {
  const parts = text.split(/(\*[^*\n]+\*|_[^_\n]+_)/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith("*") && p.endsWith("*") && p.length > 2 ? <strong key={i} className="font-semibold">{p.slice(1, -1)}</strong>
        : p.startsWith("_") && p.endsWith("_") && p.length > 2 ? <em key={i}>{p.slice(1, -1)}</em>
        : <React.Fragment key={i}>{p}</React.Fragment>,
      )}
    </>
  );
}
