import { NextResponse } from "next/server";

import { advance } from "@/lib/orders";
import type { OrderStatus } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  let status: OrderStatus | undefined;
  try {
    const body = (await request.json()) as { status?: OrderStatus };
    status = body.status;
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }
  if (!status) {
    return NextResponse.json({ error: "status is required" }, { status: 400 });
  }
  try {
    const order = advance(id, status);
    return NextResponse.json({ order });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "update failed" },
      { status: 400 },
    );
  }
}
