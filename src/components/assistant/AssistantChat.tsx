"use client";
import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUp, Database, Sparkles } from "lucide-react";
import { useStore } from "@/lib/store";
import { answer, SUGGESTED_QUESTIONS, type AssistantAnswer } from "@/lib/ai/assistant";
import { cn } from "@/lib/format";
import { DemoTag } from "@/components/ui";

interface Turn { id: number; q: string; a?: AssistantAnswer }

function Md({ text }: { text: string }) {
  return <>{text.split(/(\*\*[^*]+\*\*)/g).map((p, i) => (p.startsWith("**") ? <strong key={i} className="font-semibold text-midnight">{p.slice(2, -2)}</strong> : <React.Fragment key={i}>{p}</React.Fragment>))}</>;
}

export function AssistantChat({ compact, onNavigate }: { compact?: boolean; onNavigate?: () => void }) {
  const { state } = useStore();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const boxRef = useRef<HTMLDivElement>(null);
  const seq = useRef(0);

  useEffect(() => { const el = boxRef.current; if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" }); }, [turns]);

  const ask = (q: string) => {
    if (!q.trim()) return;
    const id = ++seq.current;
    setTurns((t) => [...t, { id, q }]);
    setInput("");
    setTimeout(() => setTurns((t) => t.map((x) => (x.id === id ? { ...x, a: answer(q, state) } : x))), 650);
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div ref={boxRef} className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
        {turns.length === 0 && (
          <div className="animate-fadeIn">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-navy text-white"><Sparkles size={18} /></span>
              <div>
                <div className="text-[15px] font-semibold text-midnight">Ask the ERP</div>
                <div className="text-xs text-steel">Answers are computed from the live mock database.</div>
              </div>
            </div>
            <div className={cn("mt-5 grid gap-2", compact ? "grid-cols-1" : "sm:grid-cols-2")}>
              {SUGGESTED_QUESTIONS.map((s) => (
                <button key={s} onClick={() => ask(s)} className="rounded-xl border border-slate-150 bg-white px-3.5 py-3 text-left text-[13px] text-navy transition hover:border-silver hover:bg-slate-50">
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {turns.map((t) => (
          <div key={t.id} className="space-y-3">
            <div className="flex justify-end"><div className="max-w-[85%] rounded-2xl rounded-br-md bg-navy px-3.5 py-2 text-[13.5px] text-white">{t.q}</div></div>
            {!t.a ? (
              <div className="flex items-center gap-2 text-xs text-steel">
                <Database size={14} className="animate-pulse" /> Querying ERP database
                <span className="flex gap-0.5">{[0, 1, 2].map((i) => <span key={i} className="h-1 w-1 animate-blink rounded-full bg-steel" style={{ animationDelay: `${i * 0.2}s` }} />)}</span>
              </div>
            ) : (
              <div className="animate-fadeIn space-y-3">
                <p className="text-[13.5px] leading-relaxed text-navy"><Md text={t.a.text} /></p>
                {t.a.stats && (
                  <div className={cn("grid gap-2", compact ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-3")}>
                    {t.a.stats.map((s) => (
                      <div key={s.label} className="rounded-lg border border-slate-150 bg-slate-50 px-3 py-2">
                        <div className="text-[11px] text-steel">{s.label}</div>
                        <div className="truncate text-[14px] font-semibold text-midnight tabular-nums">{s.value}</div>
                      </div>
                    ))}
                  </div>
                )}
                {t.a.table && (
                  <div className="overflow-x-auto rounded-lg border border-slate-150">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50"><tr>{t.a.table.columns.map((c) => <th key={c} className="whitespace-nowrap px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-steel">{c}</th>)}</tr></thead>
                      <tbody>
                        {t.a.table.rows.map((r, i) => (
                          <tr key={i} className="border-t border-slate-100">
                            {r.map((cell, j) => (
                              <td key={j} className="whitespace-nowrap px-3 py-2 text-[12.5px] text-navy">
                                {j === 0 && t.a!.table!.hrefs?.[i] ? <Link href={t.a!.table!.hrefs[i]!} onClick={onNavigate} className="font-medium text-slate underline decoration-silver underline-offset-2 hover:text-accent">{cell}</Link> : cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                <details className="group text-[11.5px] text-steel">
                  <summary className="flex cursor-pointer list-none items-center gap-1.5 hover:text-navy"><Database size={12} /> {t.a.sources.length} data source{t.a.sources.length === 1 ? "" : "s"} queried</summary>
                  <ul className="mt-1.5 space-y-1 rounded-lg bg-slate-50 p-2.5 font-mono text-[11px]">{t.a.sources.map((s) => <li key={s}>→ {s}</li>)}</ul>
                </details>
                {t.a.followUps && (
                  <div className="flex flex-wrap gap-1.5">
                    {t.a.followUps.map((f) => <button key={f} onClick={() => ask(f)} className="rounded-full border border-slate-150 bg-white px-2.5 py-1 text-[12px] text-navy hover:bg-slate-50">{f}</button>)}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); ask(input); }} className="border-t border-slate-100 p-3">
        <div className="flex items-center gap-2 rounded-xl border border-slate-150 bg-white p-1.5 pl-3 focus-within:border-steel">
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about shipments, customs, payments…" className="flex-1 bg-transparent text-sm outline-none placeholder:text-silver" />
          <button type="submit" disabled={!input.trim()} className="grid h-8 w-8 place-items-center rounded-lg bg-navy text-white transition hover:bg-slate disabled:opacity-40" aria-label="Send"><ArrowUp size={16} /></button>
        </div>
        <div className="mt-2 flex items-center gap-2 text-[11px] text-silver"><DemoTag>Simulated AI</DemoTag> Rule-based query planner over mock data · no LLM API calls</div>
      </form>
    </div>
  );
}
