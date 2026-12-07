import "server-only";

import { cookies } from "next/headers";

import type { Lang } from "./menu";

export async function getLang(): Promise<Lang> {
  const store = await cookies();
  return store.get("fc_lang")?.value === "en" ? "en" : "ru";
}
