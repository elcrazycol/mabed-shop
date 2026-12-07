import "server-only";

import type { OrderView } from "./types";

type Listener = (order: OrderView) => void;

const globalForBus = globalThis as unknown as {
  __foodCourtyBus?: Map<string, Set<Listener>>;
};

function bus(): Map<string, Set<Listener>> {
  globalForBus.__foodCourtyBus ??= new Map();
  return globalForBus.__foodCourtyBus;
}

/** Fan out an updated order to every open SSE connection. */
export function publishOrder(order: OrderView): void {
  const listeners = bus().get(order.id);
  if (!listeners) return;
  for (const listener of listeners) {
    try {
      listener(order);
    } catch {
      // A broken stream should not break the rest.
    }
  }
}

export function subscribeOrder(
  orderId: string,
  listener: Listener,
): () => void {
  const listeners = bus().get(orderId) ?? new Set<Listener>();
  listeners.add(listener);
  bus().set(orderId, listeners);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) bus().delete(orderId);
  };
}
