import type { Expense, Invoice, Payment } from "@/lib/types";
import { shipments } from "./shipments";
import { customers } from "./customers";
import { addDays, TODAY, daysBetween } from "@/lib/format";

/**
 * ILLUSTRATIVE exchange rate used only to generate demo figures.
 * Not a live or official rate.
 */
export const DEMO_PKR_PER_USD = 280;

const transportByCity: Record<string, number> = {
  Karachi: 38_000, Lahore: 185_000, Faisalabad: 165_000, Islamabad: 210_000, Quetta: 230_000, Sialkot: 195_000,
};

const methods = ["Bank Transfer · Meezan Bank", "IBFT · HBL", "Cheque · MCB Bank", "Bank Transfer · UBL", "Cash deposit · Bank Alfalah"];

const round = (n: number) => Math.round(n / 100) * 100;

export const invoices: Invoice[] = [];
export const payments: Payment[] = [];
export const expenses: Expense[] = [];

let invSeq = 388;
let paySeq = 1204;
let expSeq = 5120;

function paidRatio(customerId: string, kind: Invoice["kind"], date: string) {
  const age = daysBetween(date, TODAY);
  const behaviour = customers.find((c) => c.id === customerId)!.payment;
  if (behaviour === "good") return age > 6 ? 1 : 0;
  if (behaviour === "average") {
    if (kind === "Freight") return age > 10 ? 1 : 0;
    return age > 20 ? 1 : age > 4 ? 0.4 : 0;
  }
  // slow payers
  if (age > 25) return 0.7;
  if (age > 12) return 0.3;
  return 0;
}

function addInvoice(inv: Omit<Invoice, "id" | "amount" | "paid" | "due">) {
  const amount = inv.lines.reduce((a, l) => a + l.amount, 0);
  const id = `INV-2026-${String(++invSeq).padStart(4, "0")}`;
  const ratio = paidRatio(inv.customerId, inv.kind, inv.date);
  const paid = round(amount * ratio);
  const invoice: Invoice = { ...inv, id, amount, paid: ratio === 1 ? amount : paid, due: addDays(inv.date, 10) };
  invoices.push(invoice);
  if (invoice.paid > 0) {
    const payDate = addDays(inv.date, 4 + (invSeq % 6));
    payments.push({
      id: `RCPT-${++paySeq}`,
      customerId: inv.customerId,
      invoiceId: id,
      date: new Date(payDate) > TODAY ? addDays(TODAY.toISOString(), -1) : payDate,
      amount: invoice.paid,
      method: methods[paySeq % methods.length],
      reference: `TXN${(paySeq * 7919).toString().slice(-8)}`,
    });
  }
}

function addExpense(e: Omit<Expense, "id">) {
  expenses.push({ ...e, id: `EXP-${++expSeq}` });
}

for (const s of [...shipments].sort((a, b) => a.departure.localeCompare(b.departure))) {
  const cust = customers.find((c) => c.id === s.customerId)!;
  if (s.stageIndex >= 2) {
    const freight = s.containerType === "40HC" ? 685_000 : s.containerType === "20GP" ? 410_000 : round(s.cbm * 18_500);
    const handling = round(s.cartons * 120);
    const date = addDays(s.departure, 1);
    addInvoice({
      customerId: s.customerId, shipmentId: s.id, date, kind: "Freight",
      lines: [
        { label: `Sea freight ${s.pol} → ${s.pod.split(" (")[0]} (${s.containerType})`, amount: freight },
        { label: `China warehouse handling & loading (${s.cartons} ctns)`, amount: handling },
        { label: "Documentation & B/L charges", amount: 12_500 },
      ],
    });
    addExpense({ shipmentId: s.id, date, category: "Ocean freight", vendor: `${s.shippingLine} (via NVOCC)`, amount: round(freight * 0.62) });
    addExpense({ shipmentId: s.id, date: addDays(s.departure, -3), category: "China warehouse", vendor: s.warehouse, amount: round(handling * 0.5) });
  }
  if (s.stageIndex >= 5) {
    const duty = round(s.valueUsd * DEMO_PKR_PER_USD * 0.34); // illustrative only
    const doThc = s.containerType === "LCL" ? 62_000 : s.containerType === "20GP" ? 96_000 : 148_000;
    const date = addDays(s.eta, 2);
    addInvoice({
      customerId: s.customerId, shipmentId: s.id, date, kind: "Customs & Port",
      lines: [
        { label: "Duty & taxes paid on behalf (reimbursable)", amount: duty },
        { label: "Delivery Order, THC & terminal charges", amount: doThc },
        { label: "Customs clearing agency fee", amount: 120_000 },
        { label: "GD filing & documentation (PSW)", amount: 18_000 },
        { label: "Examination, labour & misc. port expenses", amount: 24_000 },
      ],
    });
    addExpense({ shipmentId: s.id, date, category: "Duty & taxes (PSW)", vendor: "Pakistan Customs (via PSW)", amount: duty });
    addExpense({ shipmentId: s.id, date, category: "DO / THC / terminal", vendor: s.pod, amount: round(doThc * 0.75) });
    addExpense({ shipmentId: s.id, date: addDays(date, 1), category: "Examination & labour", vendor: "Port labour contractor", amount: 11_500 });
  }
  if (s.stageIndex >= 6) {
    const transport = transportByCity[cust.city] ?? 120_000;
    const date = addDays(s.eta, 6);
    if (new Date(date) <= TODAY) {
      addInvoice({
        customerId: s.customerId, shipmentId: s.id, date, kind: "Delivery",
        lines: [
          { label: `Transportation Karachi → ${cust.city}`, amount: transport },
          { label: "Loading / unloading & delivery coordination", amount: 9_500 },
        ],
      });
      addExpense({ shipmentId: s.id, date, category: "Transportation", vendor: "Al-Shams Goods Transport", amount: round(transport * 0.72) });
    }
  }
}

// Overheads not linked to a shipment
const overheads: Omit<Expense, "id">[] = [
  { date: "2026-12-01T10:00:00+05:00", category: "Office rent", vendor: "Business Centre, I.I. Chundrigar Rd", amount: 420_000 },
  { date: "2026-12-01T10:00:00+05:00", category: "Salaries", vendor: "Payroll — December (1st half)", amount: 780_000 },
  { date: "2026-12-05T10:00:00+05:00", category: "Utilities & internet", vendor: "K-Electric / PTCL", amount: 96_500 },
  { date: "2026-12-07T10:00:00+05:00", category: "China office", vendor: "Yiwu office running cost", amount: 140_000 },
  { date: "2026-12-10T10:00:00+05:00", category: "Vehicle & fuel", vendor: "Fleet fuel cards", amount: 118_000 },
];
overheads.forEach((o) => addExpense({ ...o, date: new Date(o.date).toISOString() }));

invoices.sort((a, b) => b.date.localeCompare(a.date));
payments.sort((a, b) => b.date.localeCompare(a.date));
expenses.sort((a, b) => b.date.localeCompare(a.date));

/** Historical months: agency revenue vs operating expenses (both excluding pass-through duties). December is computed live. */
export const monthlyHistory = [
  { month: "Jul", revenue: 9_800_000, expenses: 8_100_000 },
  { month: "Aug", revenue: 11_200_000, expenses: 9_000_000 },
  { month: "Sep", revenue: 10_600_000, expenses: 8_700_000 },
  { month: "Oct", revenue: 12_400_000, expenses: 10_000_000 },
  { month: "Nov", revenue: 13_100_000, expenses: 10_600_000 },
];

/** Agency revenue excludes duties & taxes billed back to the customer at cost. */
export const isReimbursable = (label: string) => /reimbursable/i.test(label);
export const agencyRevenue = (inv: Invoice) => inv.lines.filter((l) => !isReimbursable(l.label)).reduce((a, l) => a + l.amount, 0);
export const isPassThroughExpense = (e: Expense) => e.category.startsWith("Duty");
