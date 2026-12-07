import { NextResponse } from "next/server";

import { listEvents } from "@/lib/store";
import { refreshOrder } from "@/lib/orders";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const order = await refreshOrder(id);
  if (!order) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
  return NextResponse.json(
    { order, events: listEvents(order.id) },
    { headers: { "cache-control": "no-store" } },
  );
}
