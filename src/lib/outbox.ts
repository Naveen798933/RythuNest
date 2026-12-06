export type DomainEventType =
  | "OrderCreated"
  | "InventoryReserved"
  | "OrderConfirmed"
  | "OrderCancelled"
  | "PaymentConfirmed"
  | "FarmerVerified"
  | "DeliveryCompleted"
  | "QualityIssueReported";

export interface OutboxEvent {
  id: string;
  type: DomainEventType;
  payload: Record<string, unknown>;
  idempotencyKey: string;
  attempts: number;
  status: "PENDING" | "PROCESSED" | "DEAD_LETTER";
  createdAt: string;
}

const outboxQueue: OutboxEvent[] = [];
const processedKeys = new Set<string>();

export function enqueueOutboxEvent(
  type: DomainEventType,
  payload: Record<string, unknown>,
  idempotencyKey: string
): OutboxEvent {
  const existing = outboxQueue.find((e) => e.idempotencyKey === idempotencyKey);
  if (existing) return existing;

  const event: OutboxEvent = {
    id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    type,
    payload,
    idempotencyKey,
    attempts: 0,
    status: "PENDING",
    createdAt: new Date().toISOString(),
  };
  outboxQueue.push(event);
  return event;
}

export async function processOutboxEvent(
  event: OutboxEvent,
  handler: (e: OutboxEvent) => Promise<void>,
  maxRetries = 3
): Promise<OutboxEvent> {
  if (processedKeys.has(event.idempotencyKey)) {
    event.status = "PROCESSED";
    return event;
  }

  while (event.attempts < maxRetries) {
    try {
      event.attempts += 1;
      await handler(event);
      event.status = "PROCESSED";
      processedKeys.add(event.idempotencyKey);
      return event;
    } catch {
      if (event.attempts >= maxRetries) {
        event.status = "DEAD_LETTER";
        return event;
      }
    }
  }
  return event;
}
