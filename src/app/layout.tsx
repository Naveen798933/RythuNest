import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "RythuNest — Fresh from Farms. Fair Prices. No Middlemen.",
  description:
    "Direct farmer-to-consumer agricultural marketplace connecting verified farmers with retail consumers, restaurants, and wholesale buyers.",
  manifest: "/manifest.json",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className="antialiased bg-stone-50 text-stone-900 min-h-screen pb-20 md:pb-0 font-sans"
      >
        <Navbar />
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </main>
      </body>
    </html>
  );
}
