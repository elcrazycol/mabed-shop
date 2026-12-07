import { NextResponse } from "next/server";

import { connectIndexer } from "@mabed/sdk";

import { ensureWebhook } from "@/lib/chain";
import { config } from "@/lib/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const hook = await ensureWebhook();
  if (!hook) {
    return NextResponse.json(
      { error: "indexer is not reachable" },
      { status: 503 },
    );
  }
  try {
    const delivery = await connectIndexer(config.indexer).testWebhook(hook.id);
    return NextResponse.json({ delivery });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "test failed" },
      { status: 502 },
    );
  }
}
