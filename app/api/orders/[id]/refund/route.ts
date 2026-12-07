import { NextResponse } from "next/server";

import { orderView, refund } from "@/lib/orders";
import { listEvents } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  try {
    const order = await refund(id);
    return NextResponse.json({
      order: orderView(order),
      events: listEvents(order.id),
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "refund failed" },
      { status: 400 },
    );
  }
}
