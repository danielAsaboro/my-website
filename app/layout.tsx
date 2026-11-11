import type { Metadata } from "next";
import { Bricolage_Grotesque, Libre_Baskerville, Libre_Franklin } from "next/font/google";
import "./globals.css";

const serif = Libre_Baskerville({ variable: "--font-libre-baskerville", subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"] });
const sans = Libre_Franklin({ variable: "--font-libre-franklin", subsets: ["latin"] });
const display = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"] });

const description = "Daniel Asaboro works in Developer Relations from Lagos. He makes developer videos, including the Bring AI Home series, writes The Daniel Post, and builds tools for developers and agents.";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.danielasaboro.com"),
  title: { default: "Daniel Asaboro — Developer Relations", template: "%s — Daniel Asaboro" },
  description,
  alternates: { canonical: "/", types: { "application/rss+xml": "/rss.xml" } },
  openGraph: { type: "website", siteName: "Daniel Asaboro", title: "Daniel Asaboro — Developer Relations", description, url: "/", locale: "en_NG" },
  twitter: { card: "summary_large_image", creator: "@DisturbedCoin", title: "Daniel Asaboro — Developer Relations", description },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className={`${serif.variable} ${sans.variable} ${display.variable} antialiased`}><body className="min-h-screen">{children}</body></html>;
}
