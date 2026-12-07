import { NextResponse } from "next/server";

import { chargeClub } from "@/lib/chain";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let mandateId: string | undefined;
  try {
    const body = (await request.json()) as { mandateId?: string };
    mandateId = body.mandateId;
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }
  if (!mandateId) {
    return NextResponse.json(
      { error: "mandateId is required" },
      { status: 400 },
    );
  }
  try {
    const result = await chargeClub(mandateId);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "charge failed" },
      { status: 400 },
    );
  }
}
