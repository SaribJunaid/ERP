/**
 * Future backend contract (FastAPI + PostgreSQL).
 *
 * The POC reads from in-memory mock data via `useStore()`. When the backend is
 * ready, implement these functions against NEXT_PUBLIC_API_BASE_URL and hydrate
 * the store from them (or move to React Query). Endpoint shapes below match the
 * TypeScript types in ./types.ts.
 */
import type { Customer, Invoice, Payment, Shipment } from "./types";

const BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`${res.status} ${path}`);
  return res.json() as Promise<T>;
}

export const api = {
  listShipments: () => get<Shipment[]>("/shipments"),
  getShipment: (id: string) => get<Shipment>(`/shipments/${id}`),
  listCustomers: () => get<Customer[]>("/customers"),
  listInvoices: (customerId?: string) => get<Invoice[]>(`/invoices${customerId ? `?customer_id=${customerId}` : ""}`),
  listPayments: (customerId?: string) => get<Payment[]>(`/payments${customerId ? `?customer_id=${customerId}` : ""}`),
  // POST /whatsapp/messages, POST /documents/extract, POST /customs/assess ... (planned)
};
