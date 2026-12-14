"use client";
import { useState } from "react";
import { X, Sparkles } from "lucide-react";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { Toasts } from "./Toasts";
import { useStore } from "@/lib/store";
import { AssistantChat } from "@/components/assistant/AssistantChat";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [menu, setMenu] = useState(false);
  const { assistantOpen, setAssistantOpen } = useStore();
  return (
    <div className="min-h-screen">
      <Sidebar open={menu} onClose={() => setMenu(false)} />
      <div className="lg:pl-[248px]">
        <Topbar onMenu={() => setMenu(true)} />
        <main className="mx-auto w-full min-w-0 max-w-[1480px] px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
      {assistantOpen && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-midnight/30" onClick={() => setAssistantOpen(false)} />
          <aside className="absolute inset-y-0 right-0 flex w-full max-w-[460px] animate-slideIn flex-col bg-white shadow-pop">
            <div className="flex h-16 items-center gap-3 border-b border-slate-100 px-4">
              <Sparkles size={18} className="text-accent" />
              <div className="flex-1">
                <div className="text-[14px] font-semibold text-midnight">AI Assistant</div>
                <div className="text-[11px] text-steel">Management insights from ERP data</div>
              </div>
              <button onClick={() => setAssistantOpen(false)} className="rounded-md p-1.5 text-steel hover:bg-slate-100" aria-label="Close"><X size={18} /></button>
            </div>
            <div className="min-h-0 flex-1"><AssistantChat compact onNavigate={() => setAssistantOpen(false)} /></div>
          </aside>
        </div>
      )}
      <Toasts />
    </div>
  );
}
