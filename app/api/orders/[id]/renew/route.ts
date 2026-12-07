import { NextResponse } from "next/server";

import { renew } from "@/lib/orders";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  try {
    const order = await renew(id);
    return NextResponse.json({ id: order.id });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "renew failed" },
      { status: 400 },
    );
  }
}
