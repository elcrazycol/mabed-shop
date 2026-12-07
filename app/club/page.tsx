import { ClubClient } from "@/components/ClubClient";
import { activeMandates, clubLinks } from "@/lib/chain";
import { t } from "@/lib/i18n";
import { getLang } from "@/lib/server-lang";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const lang = await getLang();
  return { title: t(lang, "nav.club") };
}

export default async function ClubPage() {
  const lang = await getLang();
  let links: { web: string; uri: string } | undefined;
  let members = 0;

  try {
    const orderId = `club-${Math.floor(Date.now() / 1000)}`;
    const [created, mandates] = await Promise.all([
      clubLinks(lang, orderId),
      activeMandates(),
    ]);
    links = created;
    members = mandates.filter((mandate) =>
      mandate.memo.toLowerCase().includes("food courty"),
    ).length;
  } catch (error) {
    console.warn("[club] unavailable:", error);
  }

  return (
    <main className="page club-page">
      <ClubClient web={links?.web} uri={links?.uri} members={members} />
    </main>
  );
}
