"use client";
import { useMemo, useRef, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Bell, Menu, Search, Sparkles, Ship, User } from "lucide-react";
import { useStore } from "@/lib/store";
import { customers } from "@/data/customers";
import { cn, relative } from "@/lib/format";
import { STAGES } from "@/lib/types";

export function Topbar({ onMenu }: { onMenu: () => void }) {
  const { state, dispatch, setAssistantOpen } = useStore();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [focus, setFocus] = useState(false);
  const [bell, setBell] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);
  const unread = state.notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const h = (e: MouseEvent) => { if (bellRef.current && !bellRef.current.contains(e.target as Node)) setBell(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const results = useMemo(() => {
    if (q.trim().length < 2) return [];
    const t = q.toLowerCase();
    const ships = state.shipments
      .filter((s) => [s.id, s.container, s.vessel, s.commodity, customers.find((c) => c.id === s.customerId)?.company].join(" ").toLowerCase().includes(t))
      .slice(0, 5)
      .map((s) => ({ href: `/shipments/${s.id}`, title: `${s.id} · ${s.container}`, sub: `${customers.find((c) => c.id === s.customerId)?.company} — ${STAGES[s.stageIndex]}`, kind: "ship" as const }));
    const custs = customers
      .filter((c) => `${c.company} ${c.contact} ${c.phone}`.toLowerCase().includes(t))
      .slice(0, 3)
      .map((c) => ({ href: `/accounts?customer=${c.id}`, title: c.company, sub: `${c.contact} · ${c.city}`, kind: "cust" as const }));
    return [...ships, ...custs];
  }, [q, state.shipments]);

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-150 bg-white/85 px-4 backdrop-blur-md sm:px-6">
      <button className="rounded-lg p-2 text-steel hover:bg-slate-100 lg:hidden" onClick={onMenu} aria-label="Open menu"><Menu size={20} /></button>

      <div className="relative max-w-md flex-1">
        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-silver" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => setFocus(true)}
          onBlur={() => setTimeout(() => setFocus(false), 150)}
          placeholder="Search shipment, container, customer…"
          className="h-9 w-full rounded-lg border border-transparent bg-slate-100 pl-9 pr-3 text-sm outline-none transition placeholder:text-silver focus:border-slate-150 focus:bg-white focus:ring-2 focus:ring-slate/10"
        />
        {focus && results.length > 0 && (
          <div className="absolute left-0 right-0 top-11 z-30 animate-fadeIn overflow-hidden rounded-xl border border-slate-150 bg-white shadow-pop">
            {results.map((r) => (
              <button key={r.href} onMouseDown={() => { router.push(r.href); setQ(""); }} className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left hover:bg-slate-50">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-slate-100 text-slate">{r.kind === "ship" ? <Ship size={15} /> : <User size={15} />}</span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-navy">{r.title}</span>
                  <span className="block truncate text-xs text-steel">{r.sub}</span>
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="ml-auto flex items-center gap-2">
        <span className="hidden items-center gap-1.5 rounded-full border border-amber-300/60 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-amber-700 md:inline-flex">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" /> Demo mode
        </span>
        <button onClick={() => setAssistantOpen(true)} className="btn-primary btn-sm h-9">
          <Sparkles size={15} /> <span className="hidden sm:inline">Ask AI</span>
        </button>
        <div className="relative" ref={bellRef}>
          <button onClick={() => setBell((b) => !b)} className="relative rounded-lg p-2 text-steel hover:bg-slate-100" aria-label="Notifications">
            <Bell size={19} />
            {unread > 0 && <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-semibold text-white">{unread}</span>}
          </button>
          {bell && (
            <div className="absolute right-0 top-11 z-30 w-[340px] animate-fadeIn overflow-hidden rounded-xl border border-slate-150 bg-white shadow-pop">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <span className="text-sm font-semibold text-midnight">Notifications</span>
                <button className="text-xs font-medium text-steel hover:text-navy" onClick={() => dispatch({ type: "markNotificationsRead" })}>Mark all read</button>
              </div>
              <div className="max-h-[360px] overflow-y-auto">
                {state.notifications.map((n) => (
                  <button key={n.id} onClick={() => { if (n.href) router.push(n.href); setBell(false); }} className={cn("flex w-full gap-3 border-b border-slate-100 px-4 py-3 text-left last:border-0 hover:bg-slate-50", !n.read && "bg-slate-50/70")}>
                    <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", n.read ? "bg-offwhite" : "bg-accent")} />
                    <span className="min-w-0">
                      <span className="block text-[13px] font-medium text-navy">{n.title}</span>
                      <span className="block text-xs text-steel">{n.body}</span>
                      <span className="mt-0.5 block text-[11px] text-silver">{relative(n.time)}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="hidden items-center gap-2.5 border-l border-slate-150 pl-3 sm:flex">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-slate text-[12px] font-semibold text-white">MH</span>
          <div className="leading-tight">
            <div className="text-[13px] font-medium text-navy">Muhammad Hassan</div>
            <div className="text-[11px] text-steel">Director · Admin</div>
          </div>
        </div>
      </div>
    </header>
  );
}
