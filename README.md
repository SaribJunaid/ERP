# MH Custom Global Solution: AI-Powered Customs Clearance & Logistics ERP (POC)

A clickable, frontend-only proof of concept for a Karachi customs clearing and China–Pakistan logistics company. It shows the proposed ERP running on realistic mock data, with **WhatsApp AI automation** as the main module.

> **Demo only.** All customers, shipments, invoices and phone numbers are fictional. AI features are simulated with deterministic rules over mock data. The Meta WhatsApp Cloud API is **not connected**, so no real messages are sent or received. Duty and tax rates are **illustrative placeholders, not current Pakistan Customs Tariff rates.**

## Modules

| Route | Module | Highlights |
|---|---|---|
| `/` | ERP Dashboard | KPIs (active shipments, in transit, China warehouse cargo, awaiting clearance, receivables, revenue/expenses, WhatsApp AI), revenue vs expense chart, pipeline, arrivals, activity feed, tickable tasks |
| `/shipments` | Shipment Management | Search, status/port filters, CSV export, new-shipment modal |
| `/shipments/[id]` | Shipment profile | Lifecycle stepper, event log, cargo, customs, documents, P&L, status update with WhatsApp notification preview |
| `/whatsapp` | **WhatsApp AI Workspace** | 3-panel inbox (conversations / chat / customer + ERP context), customer simulator, AI replies built from ERP data with visible data sources, pause/resume AI, transfer to employee, AI-suggested replies for staff, invoice PDF sharing, simulated status-change notifications, automations, outbound message log |
| `/documents` | AI Document Intelligence | Upload or load the sample commercial invoice + packing list, simulated extraction, HS/PCT suggestions, discrepancy comparison, AI analysis with accept/dismiss and approval buttons |
| `/customs` | Customs & Assessment | PCT suggestions, editable illustrative duty/tax calculator, SRO/valuation-ruling placeholders, GD draft preview, declared vs examined comparison, discrepancy alerts |
| `/accounts` | Accounts & Customers | Customer directory, ledger with running balance, invoices, payments (record payment), expenses, shipment-wise P&L |
| `/assistant` + "Ask AI" | Management AI Assistant | Plain-language questions answered from the mock database, with tables, stats and the queries used |
| `/integrations` | Meta WhatsApp Cloud API settings | Clearly marked **DEMO / NOT CONNECTED**, credentials, webhook, templates, go-live checklist |

### Suggested live-demo script (about 5 minutes)

1. **Dashboard:** point out the exception banner, then click *Awaiting customs clearance*.
2. **WhatsApp AI → Al-Madina Traders:** click the quick questions *Where is my shipment?*, *Has my container arrived?*, *What is my outstanding balance?*, *Please send my invoice*. Expand the "ERP lookup" chip under an AI reply to show the records it used.
3. In the right panel, click **Simulate status change → Arrived** on MHG-24114. The automated notification appears in the chat.
4. Send *I want to talk to an agent*. The AI hands off and pauses, and the staff composer shows an **AI suggested reply**.
5. **Accounts → Ledger (Al-Madina):** record a payment, go back to WhatsApp and ask for the balance again. The answer reflects the payment.
6. **Document Intelligence:** load the samples, run the extraction, review the carton mismatch, then approve.
7. **Customs:** examination tab and discrepancy alerts, the duty calculator with editable illustrative rates, the GD draft.
8. **Ask AI:** *Which customers have outstanding payments?*

## Tech stack

- Next.js 15 (App Router) + React 19 + TypeScript
- Tailwind CSS 3 (brand palette in `tailwind.config.ts`)
- lucide-react icons, Recharts
- State: React context + reducer (`src/lib/store.tsx`), seeded from typed mock data. No backend, API keys or paid services.

## Local development

Requirements: Node.js 18.18+ (20 LTS or newer recommended).

```bash
npm install
npm run dev
# open http://localhost:3000
```

Production build check:

```bash
npm run build
npm start
```

The app runs client-side with a fixed demo date of **14 Dec 2026**, so the mock timeline stays consistent whenever it is opened. State resets on a full page reload.

## Deploy to Vercel

**Option A: Git + Vercel dashboard**
1. Push this folder to a GitHub/GitLab/Bitbucket repository.
2. In Vercel choose **Add New → Project**, then import the repository.
3. Framework preset: **Next.js** (auto-detected). Leave build command (`next build`) and output settings at their defaults.
4. No environment variables are required. Click **Deploy**.

**Option B: Vercel CLI**
```bash
npm i -g vercel
vercel          # first deploy (preview)
vercel --prod   # production
```

## Project structure

```
src/
  app/                    # routes (dashboard, shipments, whatsapp, documents, customs, accounts, assistant, integrations)
  components/
    shell/                # sidebar, top bar, toasts, app shell + AI drawer
    whatsapp/             # chat thread, automations & outbox panels
    assistant/            # management AI chat
    ui/                   # cards, badges, tabs, modal, KPI, etc.
  data/                   # mock ERP database (customers, shipments, finance, conversations, documents, customs)
  lib/
    types.ts              # domain types (mirror the planned PostgreSQL schema)
    store.tsx             # in-memory store, actions and selectors
    ai/whatsappBot.ts     # WhatsApp intent engine + notification templates (ERP lookups only)
    ai/assistant.ts       # management query planner
    integrations/whatsapp.ts  # WhatsApp gateway interface + demo implementation (no network)
    api.ts                # planned FastAPI endpoint contract
```

## Path to production

| Concern | POC | Production plan |
|---|---|---|
| Data | `src/data/*` mock arrays | FastAPI + PostgreSQL. Implement `src/lib/api.ts` and hydrate the store (or React Query) |
| WhatsApp | `DemoWhatsAppGateway` logs locally | FastAPI service calling Meta Graph API `/{PHONE_NUMBER_ID}/messages`, verified webhook at `/api/v1/whatsapp/webhook`, approved templates. Tokens stay server-side only |
| WhatsApp AI | Regex intent classifier (English + Roman Urdu) | LLM with tool calling over the same read-only ERP lookups; confidence thresholds and human handoff kept |
| Document AI | Pre-baked sample extraction | OCR + layout model + LLM extraction on the backend, human approval required |
| Customs | Illustrative rates | Rates and SROs from a maintained tariff source, verified by a licensed agent; PSW integration where permitted |
| Auth | None | Role-based access (management, clearing agents, accounts, support) |

Environment variable placeholders for the future build are listed in `.env.example`. The demo does not read them.
