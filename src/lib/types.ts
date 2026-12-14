// Domain types. These mirror the planned FastAPI / PostgreSQL schema so the
// mock data layer can later be swapped for real API calls without UI changes.

export const STAGES = [
  "Booked",
  "At China Warehouse",
  "Departed",
  "In Transit",
  "Arrived",
  "Customs Clearance",
  "Cleared",
  "Delivered",
] as const;
export type Stage = (typeof STAGES)[number];

export type Port = "Karachi Port (KICT)" | "Karachi Port (SAPT)" | "Karachi Port (PICT)" | "Port Qasim (QICT)";

export type CustomsStage =
  | "Not started"
  | "IGM Filed"
  | "GD Filed"
  | "Assessment"
  | "Examination"
  | "Duty Paid"
  | "Released";

export interface Customer {
  id: string;
  company: string;
  contact: string;
  phone: string;
  city: string;
  address: string;
  email: string;
  ntn: string;
  since: string;
  creditLimit: number;
  segment: "Key Account" | "Regular" | "New";
  payment: "good" | "average" | "slow";
}

export interface ShipmentEvent {
  stage: Stage;
  date: string;
  location: string;
  note: string;
  done: boolean;
}

export interface Shipment {
  id: string;
  customerId: string;
  commodity: string;
  originCity: string;
  warehouse: string;
  pol: string;
  pod: Port;
  container: string;
  containerType: "40HC" | "20GP" | "LCL";
  shippingLine: string;
  vessel: string;
  voyage: string;
  blNo: string;
  departure: string;
  eta: string;
  originalEta: string;
  stageIndex: number;
  cartons: number;
  weightKg: number;
  netWeightKg: number;
  cbm: number;
  valueUsd: number;
  delayDays: number;
  delayReason?: string;
  location: string;
  customs: {
    stage: CustomsStage;
    igmNo?: string;
    indexNo?: string;
    gdNo?: string;
    collectorate: string;
    note?: string;
  };
}

export interface InvoiceLine {
  label: string;
  amount: number;
}

export interface Invoice {
  id: string;
  customerId: string;
  shipmentId: string;
  date: string;
  due: string;
  kind: "Freight" | "Customs & Port" | "Delivery";
  lines: InvoiceLine[];
  amount: number;
  paid: number;
}

export interface Payment {
  id: string;
  customerId: string;
  invoiceId: string;
  date: string;
  amount: number;
  method: string;
  reference: string;
}

export interface Expense {
  id: string;
  shipmentId?: string;
  date: string;
  category: string;
  vendor: string;
  amount: number;
}

export interface Employee {
  id: string;
  name: string;
  role: string;
  initials: string;
}

export interface Task {
  id: string;
  title: string;
  assignee: string;
  shipmentId?: string;
  due: string;
  priority: "High" | "Medium" | "Low";
  done: boolean;
}

export type MessageAuthor = "customer" | "ai" | "agent" | "system";

export interface Attachment {
  kind: "invoice" | "document";
  name: string;
  size: string;
  ref?: string;
}

export interface ChatMessage {
  id: string;
  author: MessageAuthor;
  text: string;
  time: string; // ISO
  agentName?: string;
  intent?: string;
  confidence?: number;
  sources?: string[];
  attachment?: Attachment;
  template?: string; // automated notification template name
  status?: "sent" | "delivered" | "read";
}

export interface Conversation {
  id: string;
  customerId: string;
  mode: "ai" | "human";
  assignedTo?: string;
  unread: number;
  lastShipmentId?: string;
  tags: string[];
  messages: ChatMessage[];
}

export interface ActivityItem {
  id: string;
  time: string;
  text: string;
  kind: "shipment" | "customs" | "whatsapp" | "finance" | "document";
  shipmentId?: string;
}

export interface AppNotification {
  id: string;
  time: string;
  title: string;
  body: string;
  read: boolean;
  href?: string;
}
