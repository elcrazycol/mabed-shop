import type { Metadata, Viewport } from "next";
import { Onest, Unbounded } from "next/font/google";
import type { ReactNode } from "react";

import { CartDrawer } from "@/components/CartDrawer";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Providers } from "@/components/Providers";
import { getLang } from "@/lib/server-lang";

import "./globals.css";

const display = Unbounded({
  subsets: ["latin", "cyrillic"],
  weight: ["600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

const body = Onest({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "FOOD COURTY — бургеры, пицца, хот-доги",
    template: "%s · FOOD COURTY",
  },
  description:
    "Демо-магазин еды на Mabed: instant-оплата в MBD из кошелька, подписка через мандат и вебхуки.",
  applicationName: "FOOD COURTY",
  openGraph: {
    title: "FOOD COURTY",
    description: "Бургеры, пицца и хот-доги. Оплата в MBD из кошелька Mabed.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#f2ece1",
  colorScheme: "light",
};

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const lang = await getLang();

  return (
    <html lang={lang} className={`${display.variable} ${body.variable}`}>
      <body suppressHydrationWarning>
        <Providers lang={lang}>
          <Header />
          <CartDrawer />
          <div className="site-shell">{children}</div>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
