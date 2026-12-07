import type {
  MandateChargeInfo,
  MandateInfo,
  Order,
  WebhookDelivery,
} from "./types";

export interface AdminMandate {
  mandate: MandateInfo;
  charges: MandateChargeInfo[];
}

export interface AdminDelivery {
  id: string;
  eventType: string;
  status: string;
  attempts: number;
  responseCode: number;
  lastError?: string;
  createdAt: string;
}

export interface AdminHook {
  id: string;
  url: string;
  secretHint: string;
  events: string[];
}

export interface AdminData {
  orders: Order[];
  mandates: AdminMandate[];
  deliveries: AdminDelivery[];
  hook?: AdminHook;
  localEvents: WebhookDelivery[];
  chainDown: boolean;
  indexerDown: boolean;
}
