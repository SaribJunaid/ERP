// Records a short trailer-style walkthrough of the running ERP POC.
// Usage: start the app (npm run build && npm start in the parent folder), then `npm run record`.
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const W = 1600, H = 900;
const OUT = path.resolve("out");
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: W, height: H }, recordVideo: { dir: OUT, size: { width: W, height: H } } });
const page = await context.newPage();
const t0 = Date.now();
const marks = [];

// Overlay helpers (caption lower-third, title cards, fake cursor) injected on every load.
await page.addInitScript(() => {
  const css = `
  #tv-cap{position:fixed;left:280px;bottom:28px;z-index:99999;display:flex;align-items:center;gap:14px;background:rgba(6,20,27,.94);color:#fff;padding:14px 20px 14px 14px;border-radius:14px;box-shadow:0 20px 50px -10px rgba(6,20,27,.5);font-family:Inter,system-ui,sans-serif;transition:opacity .35s, transform .35s;opacity:0;transform:translateY(10px)}
  #tv-cap.on{opacity:1;transform:none}
  #tv-cap .n{background:#1F9D6B;border-radius:9px;padding:8px 10px;font-weight:700;font-size:13px;letter-spacing:.04em}
  #tv-cap .t{font-size:19px;font-weight:600;letter-spacing:-.01em}
  #tv-cap .s{font-size:13px;color:#9BA8AB;margin-top:2px}
  #tv-card{position:fixed;inset:0;z-index:100000;display:flex;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(ellipse at top,#253745,#06141B 65%);color:#fff;font-family:Inter,system-ui,sans-serif;text-align:center;transition:opacity .5s;opacity:0;pointer-events:none}
  #tv-card.on{opacity:1}
  #tv-card .k{font-size:14px;letter-spacing:.3em;text-transform:uppercase;color:#1F9D6B;font-weight:700}
  #tv-card .h{font-size:58px;font-weight:700;letter-spacing:-.03em;margin-top:18px;line-height:1.05}
  #tv-card .p{font-size:21px;color:#CCD0CF;margin-top:18px;max-width:900px}
  #tv-card .chips{display:flex;gap:10px;margin-top:30px;flex-wrap:wrap;justify-content:center}
  #tv-card .chips span{border:1px solid rgba(255,255,255,.15);border-radius:999px;padding:8px 14px;font-size:14px;color:#CCD0CF}
  #tv-cur{position:fixed;z-index:100001;left:0;top:0;width:24px;height:24px;pointer-events:none;transition:transform .55s cubic-bezier(.2,.8,.2,1);transform:translate(${0}px,${0}px)}
  #tv-rip{position:fixed;z-index:100000;width:36px;height:36px;margin:-18px 0 0 -18px;border-radius:50%;border:3px solid #1F9D6B;pointer-events:none;opacity:0}
  #tv-rip.go{animation:tvrip .5s ease-out}
  @keyframes tvrip{from{opacity:1;transform:scale(.3)}to{opacity:0;transform:scale(1.6)}}`;
  const boot = () => {
    if (document.getElementById("tv-style")) return;
    const st = document.createElement("style"); st.id = "tv-style"; st.textContent = css; document.head.appendChild(st);
    const cap = document.createElement("div"); cap.id = "tv-cap"; cap.innerHTML = '<div class="n"></div><div><div class="t"></div><div class="s"></div></div>'; document.body.appendChild(cap);
    const card = document.createElement("div"); card.id = "tv-card"; document.body.appendChild(card);
    const cur = document.createElement("div"); cur.id = "tv-cur";
    cur.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24"><path d="M4 2l15 9-7 1.5L8.5 20z" fill="#06141B" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    cur.style.transform = "translate(800px,450px)"; document.body.appendChild(cur);
    const rip = document.createElement("div"); rip.id = "tv-rip"; document.body.appendChild(rip);
  };
  window.__boot = boot;
  window.__cap = (n, t, s) => { boot(); const c = document.getElementById("tv-cap"); c.querySelector(".n").textContent = n; c.querySelector(".t").textContent = t; c.querySelector(".s").textContent = s || ""; c.classList.add("on"); };
  window.__card = (html) => { boot(); const c = document.getElementById("tv-card"); if (html) { c.innerHTML = html; c.classList.add("on"); } else c.classList.remove("on"); };
  window.__cur = (x, y) => { boot(); document.getElementById("tv-cur").style.transform = `translate(${x - 4}px,${y - 3}px)`; };
  window.__rip = (x, y) => { const r = document.getElementById("tv-rip"); r.style.left = x + "px"; r.style.top = y + "px"; r.classList.remove("go"); void r.offsetWidth; r.classList.add("go"); };
});

const wait = (ms) => page.waitForTimeout(ms);
const cap = async (n, t, s) => { marks.push({ at: (Date.now() - t0) / 1000, t }); await page.evaluate(([a, b, c]) => window.__cap(a, b, c), [n, t, s]); };
const card = (html) => page.evaluate((h) => window.__card(h), html);

async function click(target, { pause = 450 } = {}) {
  const loc = typeof target === "string" ? page.locator(target).first() : target.first();
  await loc.scrollIntoViewIfNeeded();
  const b = await loc.boundingBox();
  if (b) {
    const x = b.x + b.width / 2, y = b.y + b.height / 2;
    await page.evaluate(([x, y]) => window.__cur(x, y), [x, y]);
    await wait(pause);
    await page.evaluate(([x, y]) => window.__rip(x, y), [x, y]);
  }
  await loc.click();
}
const nav = (label) => click(page.locator("aside nav a", { hasText: label }));
const smoothScroll = (y) => page.evaluate((y) => window.scrollTo({ top: y, behavior: "smooth" }), y);

// ---------- Intro ----------
await page.goto(BASE);
await page.waitForSelector("text=Good morning");
await page.evaluate(() => window.__boot());
const introAt = (Date.now() - t0) / 1000;
await card(`<div class="k">MH Custom Global Solution</div><div class="h">AI-Powered Customs Clearance<br/>& Logistics ERP</div><div class="p">China → Karachi · Port Qasim. One platform for shipments, customs, accounts and WhatsApp automation.</div>`);
await wait(2600);
await card(null);
await wait(400);

// ---------- 1. Dashboard ----------
await cap("01", "Operations dashboard", "Live KPIs, exceptions, pipeline and team tasks");
await wait(1600);
await smoothScroll(420); await wait(1300);
await smoothScroll(0); await wait(400);

// ---------- 2. Shipments ----------
await nav("Shipments");
await page.waitForSelector("text=China → Pakistan consignments");
await cap("02", "Shipment management", "Search & filter every container across ports");
await click(page.locator("button", { hasText: "In transit" }));
await wait(700);
await click(page.locator("button", { hasText: /^All/ }));
await page.locator('input[placeholder*="ID, container"]').fill("MHG-24108");
await wait(600);
await click(page.locator("tbody tr").first());
await page.waitForSelector("text=Shipment event log");
await cap("03", "Shipment lifecycle", "Booking → China warehouse → vessel → customs → delivery");
await wait(2200);

// ---------- 3. WhatsApp AI (hero) ----------
await nav("WhatsApp AI");
await page.waitForSelector("text=WhatsApp AI Workspace");
await cap("04", "WhatsApp AI workspace", "Customers get instant answers from live ERP data");
await wait(900);
await click(page.locator("button", { hasText: "Where is my shipment?" }));
await page.waitForSelector("text=You have 2 active shipments", { timeout: 6000 }).catch(() => {});
await wait(900);
await click(page.locator("button", { hasText: "What is my outstanding balance?" }));
await page.waitForSelector("text=Account summary — Al-Madina", { timeout: 6000 }).catch(() => {});
await wait(700);
await cap("05", "Grounded, not guessed", "Every AI reply shows the ERP records it used");
await click(page.locator("button", { hasText: /Outstanding balance · \d+%/ }).last());
await wait(1400);
await click(page.locator("button", { hasText: "Please send my invoice" }));
await page.waitForSelector("text=Here is your latest invoice", { timeout: 6000 }).catch(() => {});
await wait(900);
await cap("06", "Automatic status notifications", "ERP status change → WhatsApp update to the customer");
await click(page.locator("button", { hasText: "Simulate status change → Arrived" }));
await wait(1700);
await cap("07", "Seamless human handoff", "AI pauses, staff get AI-suggested replies");
await click(page.locator("button", { hasText: "I want to talk to an agent" }));
await page.waitForSelector("text=AI SUGGESTED REPLY", { timeout: 7000 }).catch(() => {});
await wait(1500);
await click(page.locator("button", { hasText: "Automations" }));
await cap("08", "Automations & Meta Cloud API ready", "Templates, reminders, webhook — demo mode, not connected");
await wait(1700);

// ---------- 4. Document Intelligence ----------
await nav("Document Intelligence");
await page.waitForSelector("text=Load sample documents");
await cap("09", "AI document intelligence", "Invoice & packing list extraction with HS/PCT suggestions");
await click(page.locator("button", { hasText: "Load sample documents" }), { pause: 300 });
await click(page.locator("button", { hasText: "Run AI extraction" }), { pause: 300 });
await page.waitForSelector("text=AI analysis", { timeout: 9000 });
await cap("10", "Discrepancies caught before filing", "Carton, weight & spec mismatches with human approval");
await wait(1300);
await click(page.getByRole("button", { name: "Approve", exact: true }));
await wait(1100);

// ---------- 5. Customs ----------
await nav("Customs & Assessment");
await page.waitForSelector("text=Illustrative calculations only");
await cap("11", "Customs & assessment", "PCT codes, duty breakdown, GD draft, examination alerts");
await wait(900);
await click(page.locator("button", { hasText: "Duty & taxes" }));
await wait(1200);
await click(page.locator("button", { hasText: "GD draft" }));
await wait(1200);
await click(page.locator("button", { hasText: "Examination" }));
await wait(1200);

// ---------- 6. Accounts ----------
await nav("Accounts & Customers");
await page.waitForSelector("text=Customer directory");
await cap("12", "Accounts & customer ledgers", "Invoices, payments, expenses & shipment-wise P&L");
await wait(900);
await click(page.locator("tbody tr").first());
await wait(1200);
await click(page.locator("button", { hasText: "Shipment P&L" }));
await wait(1200);

// ---------- 7. AI Assistant ----------
await nav("AI Assistant");
await page.waitForSelector("text=Ask the ERP");
await cap("13", "Management AI assistant", "Ask in plain language, answered from the database");
await click(page.locator("button", { hasText: "Which customers have outstanding payments?" }));
await wait(2200);

// ---------- Outro ----------
await card(`<div class="k">Proof of Concept</div><div class="h">MH Custom Global Solution</div><div class="p">Faster clearance. Fewer calls. Every customer answered on WhatsApp.</div><div class="chips"><span>Dashboard</span><span>Shipments</span><span>WhatsApp AI</span><span>Document AI</span><span>Customs</span><span>Accounts</span><span>AI Assistant</span></div>`);
await wait(3000);

const video = page.video();
await context.close();
await browser.close();
const raw = await video.path();
fs.writeFileSync(path.join(OUT, "chapters.json"), JSON.stringify(marks, null, 2));
console.log("RAW_VIDEO", raw, "INTRO_AT", introAt.toFixed(2), "SECONDS", ((Date.now() - t0) / 1000).toFixed(1));
