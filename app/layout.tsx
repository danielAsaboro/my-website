import type { Metadata } from "next";
import { Bricolage_Grotesque, Libre_Baskerville, Libre_Franklin } from "next/font/google";
import "./globals.css";

const serif = Libre_Baskerville({ variable: "--font-libre-baskerville", subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"] });
const sans = Libre_Franklin({ variable: "--font-libre-franklin", subsets: ["latin"] });
const display = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Asaboro Daniel — Developer & Writer", template: "%s — Asaboro Daniel" },
  description: "Notes from Asaboro Daniel on software, developer relations, technology, and the work in progress.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className={`${serif.variable} ${sans.variable} ${display.variable} antialiased`}><body className="paper-noise min-h-screen">{children}</body></html>;
}
