"use client";
import { useEffect, useRef, useState } from "react";
import { Bot, CheckCheck, Database, FileText, Download, Zap, UserRound } from "lucide-react";
import type { ChatMessage } from "@/lib/types";
import { WaText } from "@/components/ui";
import { INTENT_LABELS, type Intent } from "@/lib/ai/whatsappBot";
import { cn, fmtTime, fmtDate } from "@/lib/format";

export function ChatThread({ messages, typing, onOpenAttachment }: { messages: ChatMessage[]; typing: boolean; onOpenAttachment: (ref?: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: first.current ? "auto" : "smooth" });
    first.current = false;
  }, [messages.length, typing]);

  let lastDay = "";
  return (
    <div ref={box} className="wa-pattern flex-1 space-y-1.5 overflow-y-auto px-3 py-4 sm:px-8">
      {messages.map((m) => {
        const day = fmtDate(m.time);
        const sep = day !== lastDay;
        lastDay = day;
        return (
          <div key={m.id}>
            {sep && <div className="my-3 flex justify-center"><span className="rounded-md bg-white/90 px-2.5 py-1 text-[11.5px] font-medium text-steel shadow-sm">{day}</span></div>}
            <Bubble m={m} onOpenAttachment={onOpenAttachment} />
          </div>
        );
      })}
      {typing && (
        <div className="flex animate-fadeIn justify-end">
          <div className="flex items-center gap-2 rounded-lg rounded-tr-none bg-wa-out px-3 py-2 shadow-sm">
            <Bot size={14} className="text-accent-dark" />
            <span className="text-[12px] text-[#3b4a54]">AI is checking ERP records</span>
            <span className="flex gap-0.5">{[0, 1, 2].map((i) => <span key={i} className="h-1.5 w-1.5 animate-blink rounded-full bg-[#3b4a54]" style={{ animationDelay: `${i * 0.2}s` }} />)}</span>
          </div>
        </div>
      )}
    </div>
  );
}

function Bubble({ m, onOpenAttachment }: { m: ChatMessage; onOpenAttachment: (ref?: string) => void }) {
  const [open, setOpen] = useState(false);
  if (m.author === "system") {
    return <div className="my-2 flex justify-center"><span className="max-w-[80%] rounded-md bg-[#FFF5C4] px-3 py-1.5 text-center text-[11.5px] text-[#54656F] shadow-sm">{m.text}</span></div>;
  }
  const out = m.author !== "customer";
  return (
    <div className={cn("flex animate-fadeIn", out ? "justify-end" : "justify-start")}>
      <div className={cn("relative max-w-[86%] rounded-lg px-2.5 pb-1.5 pt-1.5 text-[13.5px] leading-[1.45] text-[#111B21] shadow-[0_1px_0.5px_rgba(11,20,26,0.13)] sm:max-w-[68%]", out ? "rounded-tr-none bg-wa-out" : "rounded-tl-none bg-white")}>
        {m.template && (
          <div className="mb-1 flex items-center gap-1.5 border-b border-black/5 pb-1 text-[11px] font-semibold text-accent-dark"><Zap size={12} /> Automated notification · {m.template}</div>
        )}
        {m.author === "ai" && !m.template && <div className="mb-0.5 flex items-center gap-1 text-[11px] font-semibold text-accent-dark"><Bot size={12} /> AI Assistant</div>}
        {m.author === "agent" && <div className="mb-0.5 flex items-center gap-1 text-[11px] font-semibold text-[#5B6CC2]"><UserRound size={12} /> {m.agentName}</div>}

        {m.attachment && (
          <button onClick={() => onOpenAttachment(m.attachment?.ref)} className="mb-1.5 flex w-full min-w-[220px] items-center gap-3 rounded-md bg-black/[0.04] p-2.5 text-left hover:bg-black/[0.07]">
            <span className="grid h-10 w-9 place-items-center rounded bg-rose-500 text-[9px] font-bold text-white"><FileText size={16} /></span>
            <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-medium">{m.attachment.name}</span><span className="text-[11px] text-[#667781]">PDF · {m.attachment.size}</span></span>
            <Download size={16} className="text-[#667781]" />
          </button>
        )}

        <div className="whitespace-pre-line break-words"><WaText text={m.text} /></div>

        <div className="mt-0.5 flex items-center justify-end gap-1.5 text-[10.5px] text-[#667781]">
          {m.sources && m.sources.length > 0 && (
            <button onClick={() => setOpen(!open)} className="mr-auto flex items-center gap-1 rounded-full bg-black/5 px-1.5 py-px font-medium text-[#3b4a54] hover:bg-black/10">
              <Database size={10} /> {INTENT_LABELS[m.intent as Intent] ?? "ERP lookup"}{m.confidence ? ` · ${Math.round(m.confidence * 100)}%` : ""}
            </button>
          )}
          {fmtTime(m.time)}
          {out && <CheckCheck size={14} className={m.status === "read" ? "text-[#53BDEB]" : "text-[#8696a0]"} />}
        </div>
        {open && m.sources && (
          <div className="mt-1.5 rounded-md bg-midnight/90 p-2 font-mono text-[10.5px] leading-relaxed text-emerald-200">
            <div className="mb-1 font-sans text-[10px] font-semibold uppercase tracking-wide text-silver">ERP records retrieved</div>
            {m.sources.map((s) => <div key={s}>› {s}</div>)}
          </div>
        )}
      </div>
    </div>
  );
}
