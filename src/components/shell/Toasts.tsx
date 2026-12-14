"use client";
import { CheckCircle2, Info, AlertTriangle, X } from "lucide-react";
import { useStore } from "@/lib/store";

export function Toasts() {
  const { toasts, dismissToast } = useStore();
  return (
    <div className="pointer-events-none fixed right-4 top-20 z-[60] flex w-[min(380px,calc(100vw-2rem))] flex-col gap-2">
      {toasts.map((t) => (
        <div key={t.id} className="pointer-events-auto flex animate-fadeIn gap-3 rounded-xl border border-white/10 bg-midnight p-3.5 text-white shadow-pop">
          <span className="mt-0.5">
            {t.tone === "warning" ? <AlertTriangle size={17} className="text-amber-400" /> : t.tone === "info" ? <Info size={17} className="text-sky-300" /> : <CheckCircle2 size={17} className="text-emerald-400" />}
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-[13px] font-medium">{t.title}</div>
            {t.body && <div className="mt-0.5 text-xs text-silver">{t.body}</div>}
          </div>
          <button onClick={() => dismissToast(t.id)} className="self-start text-silver hover:text-white" aria-label="Dismiss"><X size={15} /></button>
        </div>
      ))}
    </div>
  );
}
