import type { Metadata } from "next";
import { Instrument_Sans } from "next/font/google";
import { Sky } from "@/components/sky";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const instrument = Instrument_Sans({ variable: "--font-instrument", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "keytoheavensgate",
  description: "Short videos that play inline in Discord.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${instrument.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <Sky />
        {children}
        <Toaster />
      </body>
    </html>
  );
}
