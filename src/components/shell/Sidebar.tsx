"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Ship, MessageCircle, FileSearch, Landmark, Wallet, Sparkles, PlugZap, X, Anchor } from "lucide-react";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/format";

const groups = [
  {
    label: "Operations",
    items: [
      { href: "/", label: "Dashboard", icon: LayoutDashboard },
      { href: "/shipments", label: "Shipments", icon: Ship },
      { href: "/customs", label: "Customs & Assessment", icon: Landmark },
    ],
  },
  {
    label: "AI Workspace",
    items: [
      { href: "/whatsapp", label: "WhatsApp AI", icon: MessageCircle, badge: "wa" },
      { href: "/documents", label: "Document Intelligence", icon: FileSearch },
      { href: "/assistant", label: "AI Assistant", icon: Sparkles },
    ],
  },
  {
    label: "Finance",
    items: [{ href: "/accounts", label: "Accounts & Customers", icon: Wallet }],
  },
  {
    label: "Settings",
    items: [{ href: "/integrations", label: "Integrations", icon: PlugZap, badge: "demo" }],
  },
];

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const path = usePathname();
  const { state } = useStore();
  const unread = state.conversations.reduce((a, c) => a + c.unread, 0);
  const isActive = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  return (
    <>
      <div className={cn("fixed inset-0 z-30 bg-midnight/50 lg:hidden", open ? "block" : "hidden")} onClick={onClose} />
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col bg-midnight text-offwhite transition-transform duration-300 lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-16 items-center gap-3 px-5">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-to-br from-slate to-navy ring-1 ring-white/10">
            <Anchor size={18} className="text-offwhite" />
          </div>
          <div className="min-w-0 leading-tight">
            <div className="truncate text-[14px] font-semibold text-white">MH Custom Global</div>
            <div className="text-[11px] text-silver">Clearance & Logistics ERP</div>
          </div>
          <button className="ml-auto rounded p-1 text-silver hover:bg-white/5 lg:hidden" onClick={onClose} aria-label="Close menu"><X size={18} /></button>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
          {groups.map((g) => (
            <div key={g.label}>
              <div className="mb-2 px-3 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-steel">{g.label}</div>
              <ul className="space-y-0.5">
                {g.items.map((it) => {
                  const active = isActive(it.href);
                  const Icon = it.icon;
                  return (
                    <li key={it.href}>
                      <Link
                        href={it.href}
                        onClick={onClose}
                        className={cn(
                          "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-[13.5px] transition",
                          active ? "bg-slate text-white" : "text-silver hover:bg-navy hover:text-offwhite",
                        )}
                      >
                        {active && <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r bg-accent" />}
                        <Icon size={17} strokeWidth={1.8} className={active ? "text-white" : "text-silver group-hover:text-offwhite"} />
                        <span className="flex-1 truncate">{it.label}</span>
                        {it.badge === "wa" && unread > 0 && <span className="rounded-full bg-accent px-1.5 text-[11px] font-semibold text-white">{unread}</span>}
                        {it.badge === "demo" && <span className="rounded border border-amber-400/40 px-1 text-[9.5px] font-semibold uppercase tracking-wide text-amber-300">Demo</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="m-3 rounded-xl border border-white/5 bg-navy p-3.5">
          <div className="flex items-center gap-2 text-[12px] font-medium text-offwhite">
            <span className="h-2 w-2 rounded-full bg-amber-400" /> Proof of Concept
          </div>
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-silver">All data is mock. AI and WhatsApp are simulated; no external services are connected.</p>
        </div>
      </aside>
    </>
  );
}
