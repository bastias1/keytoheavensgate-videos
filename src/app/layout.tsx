import type { Metadata } from "next";
import { Sky } from "@/components/sky";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: "Heavensgate",
  description: "Short videos that play inline in Discord.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <Sky />
        {children}
        <Toaster />
      </body>
    </html>
  );
}
