/**
 * WhatsApp gateway abstraction.
 *
 * DEMO MODE: `demoWhatsAppGateway` never makes a network request. It only
 * records what *would* be sent so the UI can show an outbox/log.
 *
 * Production plan: implement `MetaCloudWhatsAppGateway` on the FastAPI backend
 * (never in the browser — the access token must stay server-side), calling
 *   POST https://graph.facebook.com/v{N}/{PHONE_NUMBER_ID}/messages
 * and receiving inbound messages via a verified webhook. The frontend would then
 * call the backend (e.g. POST /api/v1/whatsapp/messages) instead of this class.
 */

import { demoNow } from "@/lib/format";

export interface OutboundLog {
  id: string;
  at: string;
  to: string;
  type: "template" | "text" | "document";
  name?: string;
  payload: Record<string, unknown>;
  result: "SIMULATED — not sent";
}

export interface WhatsAppGateway {
  readonly connected: boolean;
  sendText(to: string, body: string): OutboundLog;
  sendTemplate(to: string, template: string, params: Record<string, string>): OutboundLog;
  sendDocument(to: string, filename: string): OutboundLog;
  outbox(): OutboundLog[];
}

class DemoWhatsAppGateway implements WhatsAppGateway {
  readonly connected = false;
  private log: OutboundLog[] = [];
  private push(entry: Omit<OutboundLog, "id" | "at" | "result">) {
    const e: OutboundLog = { ...entry, id: `wamid.DEMO${Date.now().toString(36)}${this.log.length}`, at: demoNow().toISOString(), result: "SIMULATED — not sent" };
    this.log = [e, ...this.log].slice(0, 50);
    return e;
  }
  sendText(to: string, body: string) { return this.push({ to, type: "text", payload: { body } }); }
  sendTemplate(to: string, template: string, params: Record<string, string>) { return this.push({ to, type: "template", name: template, payload: params }); }
  sendDocument(to: string, filename: string) { return this.push({ to, type: "document", name: filename, payload: { filename } }); }
  outbox() { return this.log; }
}

export const demoWhatsAppGateway = new DemoWhatsAppGateway();
