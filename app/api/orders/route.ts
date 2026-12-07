import { NextResponse } from "next/server";

import { createOrder } from "@/lib/orders";
import type { Fulfilment } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface Body {
  fulfilment?: Fulfilment;
  customer?: {
    name?: string;
    phone?: string;
    address?: string;
    comment?: string;
  };
  items?: { itemId?: string; qty?: number; extras?: string[] }[];
}

export async function POST(request: Request) {
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }

  if (body.fulfilment !== "delivery" && body.fulfilment !== "pickup") {
    return NextResponse.json({ error: "invalid fulfilment" }, { status: 400 });
  }
  if (!Array.isArray(body.items) || !body.customer) {
    return NextResponse.json({ error: "invalid order" }, { status: 400 });
  }

  try {
    const order = await createOrder({
      fulfilment: body.fulfilment,
      customer: {
        name: body.customer.name ?? "",
        phone: body.customer.phone ?? "",
        address: body.customer.address,
        comment: body.customer.comment,
      },
      items: body.items.map((item) => ({
        itemId: item.itemId ?? "",
        qty: Number(item.qty ?? 0),
        extras: Array.isArray(item.extras) ? item.extras : [],
      })),
    });
    return NextResponse.json({ id: order.id }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "could not create order";
    console.error("[orders] create failed:", error);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
